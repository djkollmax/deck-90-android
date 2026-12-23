package com.djkollmax.deck90

import android.content.Context
import android.content.SharedPreferences
import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.BaseAudioProcessor
import androidx.media3.common.util.UnstableApi
import org.json.JSONArray
import org.json.JSONObject
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

// ═══════════════════════════════════════
//  0.1.28: THE EQUALIZER, the PC's DE-90 on the phone (deck-90's src/core/eq.js): ten bands, 31 Hz … 16 kHz, ±12 dB,
//  a low and a high shelf at the ends and peaks between (Q 1.1), half the highest boost taken off before them and a
//  limiter after, so a boost doesn't clip. The same presets as the PC's, and three USER curves of the person's own.
//  It goes into the player's sound (EqProcessor, before the meters' tap: the VU and the spectrum see it), so it's
//  in everything Deck 90 plays: the radio, USB, the CD, SERVER, TEL, and in the car. Not AUX: that's another app's
//  sound, which Android doesn't hand over.
// ═══════════════════════════════════════
object Eq {
    val BANDS = intArrayOf(31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000)
    val PRESETS: Map<String, FloatArray> = linkedMapOf(
        "FLAT" to floatArrayOf(0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f, 0f),
        "ROCK" to floatArrayOf(5f, 4f, 3f, 1f, -1f, -1f, 1f, 3f, 4f, 5f),
        "POP" to floatArrayOf(-1f, 1f, 3f, 4f, 3f, 0f, -1f, -1f, 1f, 2f),
        "JAZZ" to floatArrayOf(3f, 2f, 1f, 2f, -1f, -1f, 0f, 1f, 2f, 3f),
        "CLASSIC" to floatArrayOf(4f, 3f, 2f, 1f, -1f, -1f, 0f, 2f, 3f, 4f),
        "VOCAL" to floatArrayOf(-2f, -1f, 0f, 2f, 4f, 4f, 3f, 1f, 0f, -1f),
        "BASS" to floatArrayOf(7f, 6f, 5f, 3f, 1f, 0f, 0f, 0f, 0f, 0f),
        "LOUD" to floatArrayOf(6f, 4f, 1f, 0f, -1f, -1f, 0f, 1f, 4f, 6f),
    )
    const val USERS = 3
    fun clamp(g: Float): Float = if (g.isNaN()) 0f else (Math.round(g.coerceIn(-12f, 12f) * 2f) / 2f)

    // what plays now: on or off, the curve's name (a preset, USER 1–3, or USER: changed by hand) and its gains
    @Volatile var on = false; private set
    @Volatile var preset = "FLAT"; private set
    @Volatile var gains = FloatArray(10); private set
    private val users = Array(USERS) { FloatArray(10) }
    @Volatile var version = 0; private set                        // the audio thread follows it
    private var prefs: SharedPreferences? = null

    fun load(context: Context) {
        if (prefs != null) return
        val p = context.getSharedPreferences("deck90", Context.MODE_PRIVATE); prefs = p
        runCatching { fromJson(JSONObject(p.getString("eq", "{}") ?: "{}")) }
    }
    internal fun fromJson(o: JSONObject) {
        fun arr(a: JSONArray?) = a?.takeIf { it.length() == 10 }?.let { FloatArray(10) { i -> clamp(it.optDouble(i, 0.0).toFloat()) } }
        o.optJSONArray("users")?.let { u -> for (i in 0 until minOf(USERS, u.length())) arr(u.optJSONArray(i))?.copyInto(users[i]) }
        on = o.optBoolean("on", false)
        val name = o.optString("preset", "FLAT")
        preset = if (name in PRESETS || name == "USER" || userIndex(name) >= 0) name else "FLAT"
        gains = arr(o.optJSONArray("gains")) ?: PRESETS[preset]?.copyOf() ?: users.getOrNull(userIndex(preset))?.copyOf() ?: FloatArray(10)
        version++
    }
    fun json(): JSONObject = JSONObject().put("on", on).put("preset", preset)
        .put("gains", JSONArray(gains.map { it.toDouble() }))
        .put("users", JSONArray(users.map { u -> JSONArray(u.map { it.toDouble() }) }))
        .put("presets", JSONArray(PRESETS.keys.toList()))
        .put("bands", JSONArray(BANDS.toList()))
    private fun save() { version++; prefs?.edit()?.putString("eq", json().toString())?.apply() }
    private fun userIndex(name: String) = Regex("^USER ([1-9])$").find(name)?.groupValues?.get(1)?.toInt()?.minus(1)?.takeIf { it in 0 until USERS } ?: -1

    fun setOn(v: Boolean) { on = v; save() }
    // a preset or a USER curve; a band moved by hand makes it USER (as on the PC)
    fun use(name: String): Boolean {
        val g = PRESETS[name] ?: users.getOrNull(userIndex(name)) ?: return false
        gains = g.copyOf(); preset = name; save(); return true
    }
    fun band(i: Int, db: Float) {
        if (i !in 0..9) return
        val g = gains.copyOf(); g[i] = clamp(db); gains = g; preset = "USER"; save()
    }
    // the curve playing kept as USER 1–3
    fun keep(slot: Int): Boolean {
        if (slot !in 1..USERS) return false
        gains.copyInto(users[slot - 1]); preset = "USER $slot"; save(); return true
    }
    internal fun resetForTest() { on = false; preset = "FLAT"; gains = FloatArray(10); users.forEach { it.fill(0f) }; prefs = null; version++ }
}

// the sound itself: biquads (the Web Audio ones, as the PC's chain), the gain before them and the limiter after, on
// interleaved float samples; on and off and a change of curve glide (no click)
class EqDsp {
    private var rate = 44100
    private var channels = 2
    private val b0 = DoubleArray(10); private val b1 = DoubleArray(10); private val b2 = DoubleArray(10)
    private val a1 = DoubleArray(10); private val a2 = DoubleArray(10)
    private var z1 = Array(2) { DoubleArray(10) }; private var z2 = Array(2) { DoubleArray(10) }
    private val now = DoubleArray(10)                               // the gains as they glide to the curve's
    private var pre = 1.0
    private var mix = 0.0                                           // 0: the sound as it came, 1: equalized
    private var env = 0.0                                           // the limiter's reduction
    private val limit = 10.0.pow(-1.5 / 20)
    private var fresh = true

    fun configure(sampleRate: Int, channelCount: Int) {
        rate = sampleRate; channels = channelCount
        z1 = Array(channelCount) { DoubleArray(10) }; z2 = Array(channelCount) { DoubleArray(10) }
        fresh = true
    }
    fun reset() { z1.forEach { it.fill(0.0) }; z2.forEach { it.fill(0.0) }; env = 0.0 }

    // the coefficients for gains g (dB): Web Audio's lowshelf, peaking (Q 1.1) and highshelf
    private fun design(g: DoubleArray) {
        for (i in 0 until 10) {
            val f = Eq.BANDS[i].toDouble().coerceAtMost(rate * 0.45)
            val a = 10.0.pow(g[i] / 40); val w = 2 * PI * f / rate; val cs = cos(w); val sn = sin(w)
            var nb0: Double; var nb1: Double; var nb2: Double; val na0: Double; var na1: Double; var na2: Double
            when (i) {
                0, 9 -> {                                             // shelves, slope 1
                    val alpha = sn / 2 * sqrt(2.0); val k = 2 * sqrt(a) * alpha
                    if (i == 0) {
                        nb0 = a * ((a + 1) - (a - 1) * cs + k); nb1 = 2 * a * ((a - 1) - (a + 1) * cs); nb2 = a * ((a + 1) - (a - 1) * cs - k)
                        na0 = (a + 1) + (a - 1) * cs + k; na1 = -2 * ((a - 1) + (a + 1) * cs); na2 = (a + 1) + (a - 1) * cs - k
                    } else {
                        nb0 = a * ((a + 1) + (a - 1) * cs + k); nb1 = -2 * a * ((a - 1) + (a + 1) * cs); nb2 = a * ((a + 1) + (a - 1) * cs - k)
                        na0 = (a + 1) - (a - 1) * cs + k; na1 = 2 * ((a - 1) - (a + 1) * cs); na2 = (a + 1) - (a - 1) * cs - k
                    }
                }
                else -> {
                    val alpha = sn / (2 * 1.1)
                    nb0 = 1 + alpha * a; nb1 = -2 * cs; nb2 = 1 - alpha * a; na0 = 1 + alpha / a; na1 = -2 * cs; na2 = 1 - alpha / a
                }
            }
            b0[i] = nb0 / na0; b1[i] = nb1 / na0; b2[i] = nb2 / na0; a1[i] = na1 / na0; a2[i] = na2 / na0
        }
    }

    // a block in place: frames × channels interleaved, -1…1
    fun process(x: FloatArray, frames: Int, on: Boolean, target: FloatArray) {
        val ms = frames * 1000.0 / rate
        val k = if (fresh) 1.0 else 1 - exp(-ms / 30)               // ~30 ms to the new curve
        var moved = fresh
        for (i in 0 until 10) { val t = target[i].toDouble(); if (abs(now[i] - t) > 1e-4) { now[i] += (t - now[i]) * k; if (abs(now[i] - t) < 0.01) now[i] = t; moved = true } }
        if (moved) { design(now); pre = 10.0.pow(-max(0.0, now.max()) * 0.5 / 20) }
        val goal = if (on) 1.0 else 0.0
        if (fresh) mix = goal
        fresh = false
        if (mix == 0.0 && goal == 0.0) { reset(); return }          // off: the sound as it came, untouched
        val step = 1.0 / (rate * 0.04)                              // 40 ms between on and off
        val release = exp(-1.0 / (rate * 0.12))
        val ch = channels
        for (n in 0 until frames) {
            if (mix != goal) mix = if (goal > mix) minOf(goal, mix + step) else max(goal, mix - step)
            var peak = 0.0
            val base = n * ch
            for (c in 0 until ch) {
                var v = x[base + c] * pre
                val s1 = z1[c]; val s2 = z2[c]
                for (i in 0 until 10) {
                    val y = b0[i] * v + s1[i]
                    s1[i] = b1[i] * v - a1[i] * y + s2[i]
                    s2[i] = b2[i] * v - a2[i] * y
                    v = y
                }
                tmp[c] = v; peak = max(peak, abs(v))
            }
            // the limiter: down at once to the ceiling, back up in 120 ms
            val need = if (peak > limit) 1 - limit / peak else 0.0
            env = if (need > env) need else env * release
            val g = 1 - env
            for (c in 0 until ch) {
                val dry = x[base + c].toDouble()
                x[base + c] = (dry + (tmp[c] * g - dry) * mix).toFloat()
            }
        }
    }
    private var tmp = DoubleArray(8)
        get() { if (field.size < channels) field = DoubleArray(channels); return field }
}

// the player's sound through EqDsp: 16-bit or float PCM, the same format out
@UnstableApi
class EqProcessor : BaseAudioProcessor() {
    private val dsp = EqDsp()
    private var buf = FloatArray(0)
    private var seen = -1

    override fun onConfigure(inputAudioFormat: AudioProcessor.AudioFormat): AudioProcessor.AudioFormat {
        val e = inputAudioFormat.encoding
        if (e != C.ENCODING_PCM_16BIT && e != C.ENCODING_PCM_FLOAT) throw AudioProcessor.UnhandledAudioFormatException(inputAudioFormat)
        dsp.configure(inputAudioFormat.sampleRate, inputAudioFormat.channelCount)
        return inputAudioFormat
    }

    override fun queueInput(inputBuffer: ByteBuffer) {
        val float = inputAudioFormat.encoding == C.ENCODING_PCM_FLOAT
        val bytes = inputBuffer.remaining()
        val n = bytes / if (float) 4 else 2
        val out = replaceOutputBuffer(bytes)
        if (n == 0) { inputBuffer.position(inputBuffer.limit()); out.flip(); return }
        if (buf.size < n) buf = FloatArray(n)
        val src = inputBuffer.order(ByteOrder.nativeOrder())
        if (float) for (i in 0 until n) buf[i] = src.float else for (i in 0 until n) buf[i] = src.short / 32768f
        dsp.process(buf, n / inputAudioFormat.channelCount, Eq.on, Eq.gains)
        if (float) for (i in 0 until n) out.putFloat(buf[i])
        else for (i in 0 until n) out.putShort((buf[i] * 32768f).toInt().coerceIn(-32768, 32767).toShort())
        out.flip()
    }

    override fun onFlush(streamMetadata: androidx.media3.common.audio.AudioProcessor.StreamMetadata) { dsp.reset() }   // 0.1.81: media3 1.11's form
    override fun onReset() { dsp.reset() }
}

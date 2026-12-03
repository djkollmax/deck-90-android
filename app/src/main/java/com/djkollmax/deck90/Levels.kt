package com.djkollmax.deck90

import androidx.media3.common.C
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.audio.TeeAudioProcessor
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

// The sound as the player sends it to the speakers, measured for the phone's meters: each channel's peak and RMS
// (0–1, the stereo's meters and the VU) and a spectrum of SPECTRUM_BANDS bands (dB, 40 Hz – 16 kHz, log-spaced, from
// a 2048-point FFT of the mix with a Hann window). The tap sees the sound when it goes into the audio buffer, a
// quarter of a second or more before it is heard (lead, from the renderer: TimedAudioRenderer), so it measures in
// blocks of ~12 ms, stamps each block with when it will be heard, and the page gets the block being heard now: the
// needles and bars move with the sound, not ahead of it. Buffers are reused: nothing to collect on the audio thread.
@UnstableApi
object Levels : TeeAudioProcessor.AudioBufferSink {
    const val SPECTRUM_BANDS = 28
    private const val N = 4096                                      // 0.1.59: as the PC's analyser (10.8 Hz a bin: the bass bands apart)
    private const val BLOCK = 512                                    // frames per measured block (~12 ms at 44.1 kHz)
    private const val RING = 256                                     // blocks kept: ~3 s, more than any lead
    private var encoding = C.ENCODING_INVALID
    private var channels = 2
    private var rate = 44100

    // when the sound handed over now will be heard, in ms (the renderer's measure, smoothed)
    @Volatile var leadMs = 0.0; private set
    private var leadSeen = false
    fun lead(ms: Double) {
        val v = ms.coerceIn(0.0, 3000.0)
        leadMs = if (!leadSeen) v else leadMs + (v - leadMs) * 0.05
        leadSeen = true
    }

    // the blocks: when each is heard (wall clock, ms), its peaks and RMS, and its spectrum
    private val heardAt = LongArray(RING)
    private val vals = FloatArray(RING * 4)
    private val bandsRing = FloatArray(RING * SPECTRUM_BANDS) { -90f }
    @Volatile private var written = 0L                               // blocks written so far (the next goes at written % RING)

    // the block being filled
    private var bl = 0f; private var br = 0f; private var sl = 0.0; private var sr = 0.0; private var bf = 0
    private val sample = FloatArray(N); private var sampleAt = 0     // the last N samples of the mix, for the FFT
    private var sinceFft = 0
    private var lastBands = FloatArray(SPECTRUM_BANDS) { -90f }
    private val re = DoubleArray(N); private val im = DoubleArray(N)
    private val window = DoubleArray(N) { 0.5 - 0.5 * cos(2 * PI * it / (N - 1)) }

    // 0.1.57: the loudness of what plays, for EVEN LEVEL (RadioService): BS.1770's K-weighting (a shelf up from 1.7 kHz,
    // a high-pass at 38 Hz) on each channel, their energy added up here and taken every half second (loudness())
    private val kb = DoubleArray(10)                                  // b0 b1 b2 a1 a2, the shelf then the high-pass
    private val kz = DoubleArray(8)                                   // two channels × two stages × two states
    private var kRate = 0
    private var kE = 0.0; private var kF = 0L
    private val kLock = Any()
    private var outE = 0.0; private var outF = 0L
    private fun kSet(fs: Int) {
        if (fs == kRate) return
        kRate = fs; kz.fill(0.0)
        var w = 2 * PI * 1681.9744509555319 / fs; var a = 10.0.pow(3.99984385397 / 40); var al = sin(w) / (2 * 0.7071752369554193)
        val c = cos(w); val sa = 2 * sqrt(a) * al
        var a0 = (a + 1) - (a - 1) * c + sa
        kb[0] = a * ((a + 1) + (a - 1) * c + sa) / a0; kb[1] = -2 * a * ((a - 1) + (a + 1) * c) / a0; kb[2] = a * ((a + 1) + (a - 1) * c - sa) / a0
        kb[3] = 2 * ((a - 1) - (a + 1) * c) / a0; kb[4] = ((a + 1) - (a - 1) * c - sa) / a0
        w = 2 * PI * 38.13547087613982 / fs; al = sin(w) / (2 * 0.5003270373253953); val c2 = cos(w); a0 = 1 + al
        kb[5] = (1 + c2) / 2 / a0; kb[6] = -(1 + c2) / a0; kb[7] = (1 + c2) / 2 / a0; kb[8] = -2 * c2 / a0; kb[9] = (1 - al) / a0
    }
    private fun kWeigh(ch: Int, x: Double): Double {
        val z = ch * 4
        val y1 = kb[0] * x + kz[z]; kz[z] = kb[1] * x - kb[3] * y1 + kz[z + 1]; kz[z + 1] = kb[2] * x - kb[4] * y1
        val y2 = kb[5] * y1 + kz[z + 2]; kz[z + 2] = kb[6] * y1 - kb[8] * y2 + kz[z + 3]; kz[z + 3] = kb[7] * y1 - kb[9] * y2
        return y2
    }
    // LUFS of what played since the last call (NaN: nothing played)
    fun loudness(): Double {
        val e: Double; val f: Long
        synchronized(kLock) { e = outE; f = outF; outE = 0.0; outF = 0 }
        return if (f == 0L) Double.NaN else -0.691 + 10 * log10(max(e / f, 1e-12))
    }

    override fun flush(sampleRateHz: Int, channelCount: Int, encoding: Int) {
        this.encoding = encoding; channels = channelCount.coerceAtLeast(1); rate = sampleRateHz.coerceAtLeast(8000)
        kSet(rate); kE = 0.0; kF = 0
        bl = 0f; br = 0f; sl = 0.0; sr = 0.0; bf = 0
        // a new station or a seek: the sound still waiting in the buffer is thrown away, and so are its blocks
        val now = System.currentTimeMillis()
        for (i in 0 until RING) if (heardAt[i] > now) heardAt[i] = Long.MAX_VALUE
    }

    override fun handleBuffer(buffer: ByteBuffer) {
        val b = buffer.duplicate().order(ByteOrder.nativeOrder())
        val bytes = when (encoding) { C.ENCODING_PCM_16BIT -> 2; C.ENCODING_PCM_FLOAT -> 4; else -> return }
        val now = System.currentTimeMillis()
        val frameMs = 1000.0 / rate
        var frame = 0
        while (b.remaining() >= bytes * channels) {
            var mix = 0f
            for (c in 0 until channels) {
                val v = if (bytes == 2) b.short / 32768f else b.float
                val a = abs(v)
                if (c == 0) { bl = max(bl, a); sl += v * v } else if (c == 1) { br = max(br, a); sr += v * v }
                if (c < 2) { mix += v; if (loudOn) { val k = kWeigh(c, v.toDouble()); kE += k * k } }
            }
            sample[sampleAt] = mix / minOf(2, channels); sampleAt = (sampleAt + 1) % N
            frame++; bf++; if (loudOn) kF++
            if (bf == BLOCK) close((now + leadMs + frame * frameMs).toLong())
        }
    }

    // a block done: kept with when it is heard (its end)
    private fun close(heard: Long) {
        synchronized(kLock) { outE += kE; outF += kF }; kE = 0.0; kF = 0
        if (channels < 2) { br = bl; sr = sl }
        val i = (written % RING).toInt()
        vals[i * 4] = bl.coerceAtMost(1f); vals[i * 4 + 1] = br.coerceAtMost(1f)
        vals[i * 4 + 2] = sqrt(sl / bf).toFloat().coerceAtMost(1f); vals[i * 4 + 3] = sqrt(sr / bf).toFloat().coerceAtMost(1f)
        // ~43 a second, 0.1.58: only while someone looks at it (the face asked in the last 2 s): with the screen off or
        // the app closed nothing is computed for nobody (the meters' peaks and RMS go on: they cost nothing)
        if ((++sinceFft >= 2 || written == 0L) && heard - askedAt < 2_000 + leadMs) { sinceFft = 0; spectrum(lastBands) }
        System.arraycopy(lastBands, 0, bandsRing, i * SPECTRUM_BANDS, SPECTRUM_BANDS)
        heardAt[i] = heard
        written++
        bl = 0f; br = 0f; sl = 0.0; sr = 0.0; bf = 0
    }

    // the last N samples' spectrum, in bands
    private fun spectrum(out: FloatArray) {
        for (i in 0 until N) { re[i] = sample[(sampleAt + i) % N] * window[i]; im[i] = 0.0 }
        fft(re, im)
        val lo = 40.0; val hi = minOf(16000.0, rate / 2.0)
        for (k in 0 until SPECTRUM_BANDS) {
            val f0 = lo * (hi / lo).pow(k.toDouble() / SPECTRUM_BANDS); val f1 = lo * (hi / lo).pow((k + 1.0) / SPECTRUM_BANDS)
            // 0.1.59: the bins whose middle is in the band (a band narrower than a bin: the bin nearest its middle); the
            // bins counted were the ones under its edges, one below it included
            val bw = rate.toDouble() / N
            var i0 = ceil(f0 / bw).toInt(); var i1 = floor(f1 / bw).toInt()
            if (i1 < i0) { i0 = Math.round(sqrt(f0 * f1) / bw).toInt(); i1 = i0 }
            i0 = i0.coerceIn(1, N / 2 - 1); i1 = i1.coerceIn(i0, N / 2 - 1)
            var e = 0.0
            for (i in i0..i1) e = max(e, re[i] * re[i] + im[i] * im[i])
            out[k] = (10 * log10(e / (N * N / 16.0) + 1e-12)).toFloat()   // ≈ dBFS of a sine in that band
        }
    }

    internal fun fft(re: DoubleArray, im: DoubleArray) {   // any power of two (AuxMeter's too)
        val n = re.size
        var j = 0
        for (i in 1 until n) {
            var bit = n shr 1
            while (j and bit != 0) { j = j xor bit; bit = bit shr 1 }
            j = j xor bit
            if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t }
        }
        var len = 2
        while (len <= n) {
            val ang = -2 * PI / len; val wr = cos(ang); val wi = sin(ang)
            var i = 0
            while (i < n) {
                var cr = 1.0; var ci = 0.0
                for (k in 0 until len / 2) {
                    val ur = re[i + k]; val ui = im[i + k]
                    val vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci
                    val vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr
                    re[i + k] = ur + vr; im[i + k] = ui + vi
                    re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi
                    val nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr
                }
                i += len
            }
            len = len shl 1
        }
    }

    // the block being heard at `now`: the newest whose time has come; -1 when nothing has been heard for 400 ms
    private fun heard(now: Long): Int {
        val w = written
        var k = w - 1
        val oldest = maxOf(0L, w - RING + 8)                          // leave room for the writer
        while (k >= oldest) {
            val i = (k % RING).toInt()
            val t = heardAt[i]
            if (t <= now) return if (now - t <= 400) i else -1
            k--
        }
        return -1
    }

    // peaks then RMS: "pl,pr,rl,rr"
    // 0.1.59: the RMS over the last 8 blocks (4096 frames, ~93 ms: the PC's VU window; one block of 12 ms made the needles
    // shiver), the peaks of the block heard
    fun now(at: Long = System.currentTimeMillis()): String {
        val i = heard(at); if (i < 0) return "0,0,0,0"
        var l = 0.0; var r = 0.0; var n = 0
        for (k in 0 until VU_BLOCKS) {
            val j = ((i - k) % RING + RING) % RING
            if (heardAt[j] == Long.MAX_VALUE || heardAt[j] > heardAt[i]) break
            l += vals[j * 4 + 2].toDouble().let { it * it }; r += vals[j * 4 + 3].toDouble().let { it * it }; n++
        }
        return "${vals[i * 4]},${vals[i * 4 + 1]},${sqrt(l / n).toFloat()},${sqrt(r / n).toFloat()}"
    }
    private const val VU_BLOCKS = 8
    @Volatile private var askedAt = 0L
    // 0.1.58: EVEN LEVEL's measure only while it's wanted (the radio playing with it on: RadioService says)
    @Volatile var loudOn = false
    fun spectrumNow(at: Long = System.currentTimeMillis()): String {
        askedAt = at
        val i = heard(at); if (i < 0) return ""
        val sb = StringBuilder(SPECTRUM_BANDS * 6)
        for (k in 0 until SPECTRUM_BANDS) { if (k > 0) sb.append(','); sb.append(Math.round(bandsRing[i * SPECTRUM_BANDS + k] * 10) / 10f) }
        return sb.toString()
    }

    // for the tests: a block of samples straight in, heard right away
    internal fun feedForTest(samples: FloatArray, sampleRate: Int, channelCount: Int, lead: Double = 0.0, newStream: Boolean = true) {
        leadSeen = false; lead(lead)
        if (newStream) flush(sampleRate, channelCount, C.ENCODING_PCM_FLOAT)
        val bb = ByteBuffer.allocate(samples.size * 4).order(ByteOrder.nativeOrder())
        samples.forEach { bb.putFloat(it) }; bb.flip()
        sinceFft = 1; askedAt = System.currentTimeMillis(); loudOn = true; handleBuffer(bb)
    }
    internal fun bandsForTest(): FloatArray { val i = ((written - 1) % RING).toInt(); return bandsRing.copyOfRange(i * SPECTRUM_BANDS, (i + 1) * SPECTRUM_BANDS) }
}

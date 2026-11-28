package com.djkollmax.deck90

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFormat
import android.media.AudioManager
import android.os.Build
import androidx.media3.common.C
import androidx.media3.common.Format
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.DecoderReuseEvaluation
import androidx.media3.exoplayer.analytics.AnalyticsListener
import androidx.media3.exoplayer.audio.AudioSink

// ═══════════════════════════════════════
//  0.1.30: THE SOUND'S PATH, in a line under the station: which decoder Android gave the player (its own name, and
//  whether it's Android's software one or the phone's own chip), the PCM it hands on (bits and rate), and where it
//  comes out (the speaker, headphones, a USB DAC, a Bluetooth one and its name).
//  The player says the first two as they happen (the listener below); where it comes out is asked when the face asks.
//  0.1.32: the Bluetooth codec (SBC, AAC, aptX, aptX HD, LDAC…) too, when the phone lets it be read: Android has no
//  public way (getCodecStatus is a system API), so it's asked through HiddenApiBypass, and with the "Dispositivos
//  cercanos" permission, asked only when the person touches the line. Where it can't (the permission said no, or the
//  phone's Bluetooth refuses), the line says so once and stops asking.
// ═══════════════════════════════════════
@UnstableApi
object AudioPath : AnalyticsListener {
    @Volatile var decoder = ""; private set
    @Volatile var mime = ""; private set
    @Volatile var inRate = 0; private set
    @Volatile var inBits = 0; private set
    @Volatile var outEncoding = 0; private set
    @Volatile var outRate = 0; private set
    @Volatile var offload = false; private set

    override fun onAudioDecoderInitialized(eventTime: AnalyticsListener.EventTime, decoderName: String, initializedTimestampMs: Long, initializationDurationMs: Long) { decoder = decoderName; Now.changed() }
    override fun onAudioInputFormatChanged(eventTime: AnalyticsListener.EventTime, format: Format, decoderReuseEvaluation: DecoderReuseEvaluation?) {
        mime = format.sampleMimeType ?: ""; inRate = maxOf(0, format.sampleRate)
        inBits = bitsOf(format.pcmEncoding)
        if (mime == "audio/raw") decoder = ""                         // a CD's or a WAV's PCM: no decoder
        Now.changed()
    }
    override fun onAudioTrackInitialized(eventTime: AnalyticsListener.EventTime, audioTrackConfig: AudioSink.AudioTrackConfig) {
        outEncoding = audioTrackConfig.encoding; outRate = audioTrackConfig.sampleRate; offload = audioTrackConfig.offload; Now.changed()
    }
    override fun onAudioDisabled(eventTime: AnalyticsListener.EventTime, decoderCounters: androidx.media3.exoplayer.DecoderCounters) { decoder = ""; mime = "" }

    // the format's name as the display says it
    fun codecOf(mime: String): String = when (mime.lowercase()) {
        "audio/mp4a-latm", "audio/aac" -> "AAC"; "audio/mpeg" -> "MP3"; "audio/flac" -> "FLAC"; "audio/opus" -> "OPUS"
        "audio/vorbis" -> "VORBIS"; "audio/alac" -> "ALAC"; "audio/raw" -> "PCM"; "audio/x-wav", "audio/wav" -> "WAV"
        "audio/ac3" -> "AC3"; "audio/eac3" -> "E-AC3"; "audio/x-ms-wma" -> "WMA"; "" -> ""
        else -> mime.removePrefix("audio/").uppercase()
    }
    // Android's own decoders (c2.android.*, OMX.google.*: software) or the chip maker's (hardware)
    fun kindOf(decoder: String): String = when {
        decoder.isEmpty() -> ""
        decoder.startsWith("c2.android.") || decoder.startsWith("OMX.google.") || decoder.contains(".sw.") -> "SOFTWARE"
        decoder.startsWith("c2.") || decoder.startsWith("OMX.") -> "HARDWARE"
        else -> "APP"                                                 // a decoder of the player's own (an extension)
    }
    fun bitsOf(encoding: Int): Int = when (encoding) {
        C.ENCODING_PCM_8BIT -> 8; C.ENCODING_PCM_16BIT, C.ENCODING_PCM_16BIT_BIG_ENDIAN -> 16
        C.ENCODING_PCM_24BIT, C.ENCODING_PCM_24BIT_BIG_ENDIAN -> 24; C.ENCODING_PCM_32BIT, C.ENCODING_PCM_32BIT_BIG_ENDIAN, C.ENCODING_PCM_FLOAT -> 32
        else -> 0
    }
    fun rate(hz: Int): String = if (hz <= 0) "" else if (hz % 1000 == 0) (hz / 1000).toString() else "%.1f".format(java.util.Locale.ROOT, hz / 1000.0)

    // "AAC · c2.android.aac.decoder · SOFTWARE → PCM 16/44.1 → BLUETOOTH FiiO BTR3"
    fun line(codec: String, decoder: String, outBits: Int, outRate: Int, offload: Boolean, out: String): String {
        val parts = ArrayList<String>()
        val dec = if (decoder.isEmpty()) (if (codec == "PCM") "SIN COMPRIMIR" else "") else decoder + " · " + kindOf(decoder)   // a CD: nothing to decode
        parts += listOf(codec, dec).filter { it.isNotEmpty() }.joinToString(" · ")
        if (offload) parts += "OFFLOAD"
        else if (outRate > 0) parts += "PCM " + (if (outBits == 32) "32F" else outBits.toString()) + "/" + rate(outRate)
        if (out.isNotEmpty()) parts += out
        return parts.filter { it.isNotEmpty() }.joinToString(" → ")
    }

    // where the media sound goes now: Android 13 says it; before, the likeliest of the outputs plugged in
    fun output(context: Context): String = runCatching {
        val am = context.getSystemService(AudioManager::class.java) ?: return ""
        val dev: AudioDeviceInfo? = if (Build.VERSION.SDK_INT >= 33)
            am.getAudioDevicesForAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()).firstOrNull()
        else am.getDevices(AudioManager.GET_DEVICES_OUTPUTS).maxByOrNull { rank(it.type) }
        dev?.let { d ->
            val kind = typeName(d.type)
            val name = d.productName?.toString()?.trim().orEmpty()
            if (name.isEmpty() || d.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER || name.equals(Build.MODEL, true)) kind else "$kind $name"
        } ?: ""
    }.getOrDefault("")
    private fun rank(t: Int) = when (t) {
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, 26, 27 -> 5                // 26, 27: BLE headset and speaker (Android 12)
        AudioDeviceInfo.TYPE_USB_HEADSET, AudioDeviceInfo.TYPE_USB_DEVICE, AudioDeviceInfo.TYPE_USB_ACCESSORY -> 4
        AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_WIRED_HEADSET -> 3
        AudioDeviceInfo.TYPE_HDMI, AudioDeviceInfo.TYPE_LINE_ANALOG, AudioDeviceInfo.TYPE_LINE_DIGITAL -> 2
        AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> 1
        else -> 0
    }
    fun typeName(t: Int): String = when (t) {
        AudioDeviceInfo.TYPE_BLUETOOTH_A2DP -> "BLUETOOTH"; 26, 27 -> "BLUETOOTH LE"
        AudioDeviceInfo.TYPE_USB_HEADSET, AudioDeviceInfo.TYPE_USB_DEVICE, AudioDeviceInfo.TYPE_USB_ACCESSORY -> "USB"
        AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_WIRED_HEADSET -> "AURICULARES"
        AudioDeviceInfo.TYPE_HDMI -> "HDMI"; AudioDeviceInfo.TYPE_LINE_ANALOG, AudioDeviceInfo.TYPE_LINE_DIGITAL -> "LÍNEA"
        AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> "PARLANTE"; AudioDeviceInfo.TYPE_BUS -> "AUTO"
        else -> "SALIDA"
    }

    // what the face shows now (nothing while nothing plays); on Bluetooth, its codec after the device's name
    fun now(context: Context, playing: Boolean): String {
        if (!playing || (mime.isEmpty() && outRate == 0)) return ""
        var out = output(context)
        if (out.startsWith("BLUETOOTH")) out += BtCodec.say(context).let { if (it.isEmpty()) "" else " · $it" }
        return line(codecOf(mime), decoder, bitsOf(outEncoding), outRate, offload, out)
    }
}

// the codec of the Bluetooth device playing, through the A2DP profile (hidden API, best effort)
object BtCodec {
    @Volatile private var a2dp: android.bluetooth.BluetoothA2dp? = null
    @Volatile private var asking = false
    @Volatile var refused = false                                    // the phone said no: not asked again
    private var cached = ""; private var cachedAt = 0L

    fun allowed(context: Context) = Build.VERSION.SDK_INT < 31 ||
        context.checkSelfPermission(android.Manifest.permission.BLUETOOTH_CONNECT) == android.content.pm.PackageManager.PERMISSION_GRANTED

    // "LDAC 96/24 990K", "APTX HD 48/24", "AAC 44.1/16"; "" when not known yet; a hint while the permission's missing
    fun say(context: Context): String {
        if (!allowed(context)) return "TOCÁ PARA VER EL CÓDEC"
        if (refused) return ""
        val now = System.currentTimeMillis()
        if (now - cachedAt < 3000) return cached
        cachedAt = now
        cached = runCatching { read(context) }.getOrElse { "" }
        return cached
    }

    @android.annotation.SuppressLint("MissingPermission")
    private fun read(context: Context): String {
        val p = a2dp
        if (p == null) {
            if (!asking) {
                asking = true
                val bt = context.getSystemService(android.bluetooth.BluetoothManager::class.java)?.adapter ?: return ""
                bt.getProfileProxy(context.applicationContext, object : android.bluetooth.BluetoothProfile.ServiceListener {
                    override fun onServiceConnected(profile: Int, proxy: android.bluetooth.BluetoothProfile) { a2dp = proxy as android.bluetooth.BluetoothA2dp; cachedAt = 0; Now.changed() }
                    override fun onServiceDisconnected(profile: Int) { a2dp = null; asking = false }
                }, android.bluetooth.BluetoothProfile.A2DP)
            }
            return ""
        }
        val dev = p.connectedDevices.firstOrNull() ?: return ""
        if (Build.VERSION.SDK_INT >= 28) org.lsposed.hiddenapibypass.HiddenApiBypass.addHiddenApiExemptions("Landroid/bluetooth/")
        val status = try { p.javaClass.getMethod("getCodecStatus", android.bluetooth.BluetoothDevice::class.java).invoke(p, dev) }
            catch (e: Exception) { refused = true; return "CÓDEC: ANDROID NO LO DICE" }
            ?: return ""
        val cfg = status.javaClass.getMethod("getCodecConfig").invoke(status) ?: return ""
        fun int(name: String) = runCatching { cfg.javaClass.getMethod(name).invoke(cfg) as Number }.getOrNull()?.toLong() ?: 0L
        val type = int("getCodecType").toInt()
        val ext = if (Build.VERSION.SDK_INT >= 34) runCatching { (cfg.javaClass.getMethod("getExtendedCodecType").invoke(cfg))?.let { it.javaClass.getMethod("getCodecName").invoke(it) as? String } }.getOrNull() else null
        return describe(type, ext, int("getSampleRate").toInt(), int("getBitsPerSample").toInt(), int("getCodecSpecific1"))
    }

    // the codec's name, its rate and bits (Android's flags), LDAC's quality (its first specific value)
    fun describe(type: Int, ext: String?, rateFlag: Int, bitsFlag: Int, specific1: Long): String {
        val name = when (type) { 0 -> "SBC"; 1 -> "AAC"; 2 -> "APTX"; 3 -> "APTX HD"; 4 -> "LDAC"; 5 -> "LC3"; 6 -> "OPUS"
            else -> ext?.uppercase()?.takeIf { it.isNotBlank() } ?: return "" }
        val rate = when (rateFlag) { 0x1 -> "44.1"; 0x2 -> "48"; 0x4 -> "88.2"; 0x8 -> "96"; 0x10 -> "176.4"; 0x20 -> "192"; else -> "" }
        val bits = when (bitsFlag) { 0x1 -> "16"; 0x2 -> "24"; 0x4 -> "32"; else -> "" }
        val ldac = if (type == 4) when (specific1) { 1000L -> " 990K"; 1001L -> " 660K"; 1002L -> " 330K"; 1003L -> " ABR"; else -> "" } else ""
        return name + (if (rate.isNotEmpty() && bits.isNotEmpty()) " $rate/$bits" else "") + ldac
    }
}

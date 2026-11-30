package com.djkollmax.deck90

import java.io.File
import java.io.OutputStream
import java.security.MessageDigest

// ═══════════════════════════════════════
//  0.1.40: FLAC, written here (no library): the CD's sound as it is (16-bit stereo at 44.1 kHz) in frames of 4096
//  samples, each channel with the fixed predictor that leaves the least behind (or constant, for silence) and the
//  stereo pair that costs least (left and right, or mid and side); the remainder in Rice codes. Lossless: what's
//  decoded is the disc's every sample, and STREAMINFO carries their MD5 so any player or `flac -t` can prove it.
//  The tags (Vorbis comments) and the cover (a PICTURE block) go in front.
//  Frames are written as the sound comes (into a file of the app's), the header last, when the MD5 is known: then
//  both go out to where the person chose (Ripper.kt).
// ═══════════════════════════════════════
class FlacEncoder(private val frames: OutputStream) {
    companion object {
        const val BLOCK = 4096
        const val RATE = 44100
    }
    private val md5 = MessageDigest.getInstance("MD5")
    private var frameNo = 0L
    var samples = 0L; private set                                     // per channel
    private var minFrame = Int.MAX_VALUE; private var maxFrame = 0
    private val pending = ShortArray(BLOCK * 2); private var have = 0  // interleaved, waiting to fill a block

    // the disc's bytes: 16-bit little-endian, left and right interleaved (as READ CD gives them)
    fun write(pcm: ByteArray, off: Int = 0, len: Int = pcm.size) {
        md5.update(pcm, off, len)
        var i = off
        while (i + 1 < off + len) {
            pending[have++] = ((pcm[i].toInt() and 0xFF) or (pcm[i + 1].toInt() shl 8)).toShort(); i += 2
            if (have == pending.size) { frame(BLOCK); have = 0 }
        }
    }
    fun finish() { if (have >= 2) frame(have / 2); have = 0; frames.flush() }

    // the stream's header: STREAMINFO, the tags, the cover, room to spare
    fun header(out: OutputStream, tags: List<Pair<String, String>>, cover: ByteArray?, coverMime: String = "image/jpeg", coverW: Int = 0, coverH: Int = 0) {
        out.write("fLaC".toByteArray())
        val info = BitWriter().apply {
            bits(BLOCK.toLong(), 16); bits(BLOCK.toLong(), 16)
            bits(if (minFrame == Int.MAX_VALUE) 0 else minFrame.toLong(), 24); bits(maxFrame.toLong(), 24)
            bits(RATE.toLong(), 20); bits(1, 3); bits(15, 5); bits(samples, 36)
        }.bytes() + md5.digest()
        block(out, 0, info, false)
        val vc = java.io.ByteArrayOutputStream()
        fun le(n: Int) { vc.write(n and 0xFF); vc.write(n shr 8 and 0xFF); vc.write(n shr 16 and 0xFF); vc.write(n ushr 24) }
        val vendor = "Deck 90".toByteArray(); le(vendor.size); vc.write(vendor)
        val kept = tags.filter { it.second.isNotBlank() }
        le(kept.size); kept.forEach { (k, v) -> val b = (k.uppercase() + "=" + v).toByteArray(); le(b.size); vc.write(b) }
        block(out, 4, vc.toByteArray(), false)
        if (cover != null && cover.isNotEmpty()) {
            val p = java.io.ByteArrayOutputStream()
            fun be(n: Int) { p.write(n ushr 24); p.write(n shr 16 and 0xFF); p.write(n shr 8 and 0xFF); p.write(n and 0xFF) }
            val mime = coverMime.toByteArray()
            be(3); be(mime.size); p.write(mime); be(0); be(coverW); be(coverH); be(24); be(0); be(cover.size); p.write(cover)
            block(out, 6, p.toByteArray(), false)
        }
        block(out, 1, ByteArray(4096), true)                         // padding: room to retag without rewriting
    }
    private fun block(out: OutputStream, type: Int, body: ByteArray, last: Boolean) {
        out.write((if (last) 0x80 else 0) or type); out.write(body.size shr 16); out.write(body.size shr 8 and 0xFF); out.write(body.size and 0xFF)
        out.write(body)
    }

    private fun frame(n: Int) {
        val l = IntArray(n) { pending[it * 2].toInt() }; val r = IntArray(n) { pending[it * 2 + 1].toInt() }
        val m = IntArray(n) { (l[it] + r[it]) shr 1 }; val s = IntArray(n) { l[it] - r[it] }
        val cl = Sub.best(l, 16); val cr = Sub.best(r, 16); val cm = Sub.best(m, 16); val cs = Sub.best(s, 17)
        // 1: left and right; 8: left and side; 9: side and right; 10: mid and side
        val (mode, a, b) = listOf(Triple(1, cl, cr), Triple(8, cl, cs), Triple(9, cs, cr), Triple(10, cm, cs)).minByOrNull { it.second.cost + it.third.cost }!!
        val w = BitWriter()
        w.bits(0xFFF8, 16)                                            // sync, fixed block size
        val sizeCode = if (n == BLOCK) 12 else 7
        w.bits(sizeCode.toLong(), 4); w.bits(9, 4)                    // 44.1 kHz
        w.bits(mode.toLong(), 4); w.bits(4, 3); w.bits(0, 1)          // 16 bits
        utf8(w, frameNo)
        if (sizeCode == 7) w.bits((n - 1).toLong(), 16)
        w.bits(Crc.crc8(w.bytes()).toLong(), 8)
        a.write(w); b.write(w)
        w.align()
        val body = w.bytes()
        val crc = Crc.crc16(body)
        frames.write(body); frames.write(crc shr 8); frames.write(crc and 0xFF)
        val size = body.size + 2; if (size < minFrame) minFrame = size; if (size > maxFrame) maxFrame = size
        frameNo++; samples += n
    }
    private fun utf8(w: BitWriter, v: Long) {
        if (v < 0x80) { w.bits(v, 8); return }
        var bytes = 2; while (v >= (1L shl (5 * bytes + 1))) bytes++
        val lead = (0xFF00 shr bytes) and 0xFF
        w.bits(lead.toLong() or (v ushr (6 * (bytes - 1))), 8)
        for (i in bytes - 2 downTo 0) w.bits(0x80L or ((v ushr (6 * i)) and 0x3F), 8)
    }
}

// one channel's subframe: constant, or a fixed predictor of order 0 to 4 and its remainder in Rice codes
internal class Sub(private val x: IntArray, private val bps: Int, private val order: Int, private val res: IntArray?, private val parts: IntArray, private val partOrder: Int, val cost: Long) {
    companion object {
        // the order whose remainder is smallest (summed: cheap, as flac's own fixed estimate), then its Rice codes
        fun best(x: IntArray, bps: Int): Sub {
            if (x.all { it == x[0] }) return Sub(x, bps, -1, null, IntArray(0), 0, 8L + bps)
            val maxOrder = minOf(4, x.size - 1)
            var o = 0; var least = Long.MAX_VALUE
            for (k in 0..maxOrder) { val t = absSum(x, k); if (t < least) { least = t; o = k } }
            val res = residual(x, o)
            val (po, ks, bits) = rice(res, o, x.size)
            val cost = 8L + o * bps + 2 + 4 + bits
            val verbatim = 8L + x.size.toLong() * bps
            return if (cost < verbatim) Sub(x, bps, o, res, ks, po, cost) else Sub(x, bps, -2, null, IntArray(0), 0, verbatim)
        }
        private fun absSum(x: IntArray, o: Int): Long { var t = 0L
            for (i in o until x.size) t += kotlin.math.abs(when (o) { 0 -> x[i]; 1 -> x[i] - x[i - 1]; 2 -> x[i] - 2 * x[i - 1] + x[i - 2]
                3 -> x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]; else -> x[i] - 4 * x[i - 1] + 6 * x[i - 2] - 4 * x[i - 3] + x[i - 4] })
            return t }
        fun residual(x: IntArray, o: Int): IntArray = IntArray(x.size - o) { j -> val i = j + o
            when (o) { 0 -> x[i]; 1 -> x[i] - x[i - 1]; 2 -> x[i] - 2 * x[i - 1] + x[i - 2]
                3 -> x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]; else -> x[i] - 4 * x[i - 1] + 6 * x[i - 2] - 4 * x[i - 3] + x[i - 4] } }
        private fun zig(v: Int) = (v shl 1) xor (v shr 31)
        // the partition order and each partition's parameter that cost least, and about the bits it takes (5 a
        // parameter: RICE2). Each partition's sum is added up once at the finest order and merged going coarser; a
        // parameter's cost is estimated from the sum (len·(k+1) + sum/2^k), close enough to choose by
        fun rice(res: IntArray, o: Int, n: Int): Triple<Int, IntArray, Long> {
            var top = 0; while (top < 8 && (n shr (top + 1)) > o && n % (1 shl (top + 1)) == 0) top++
            var sums = LongArray(1 shl top); val per0 = n shr top
            run { var i = 0; for (p in sums.indices) { val len = if (p == 0) per0 - o else per0; var t = 0L; repeat(len) { t += zig(res[i++]) }; sums[p] = t } }
            var best: Triple<Int, IntArray, Long>? = null
            for (po in top downTo 0) {
                val per = n shr po; val ks = IntArray(1 shl po); var bits = 0L
                for (p in ks.indices) {
                    val len = (if (p == 0) per - o else per).toLong(); val sum = sums[p]
                    var bk = 0; var b = Long.MAX_VALUE
                    if (len > 0) { var k0 = 0; val mean = sum / len; while (k0 < 30 && (1L shl (k0 + 1)) <= mean) k0++
                        for (k in maxOf(0, k0 - 1)..minOf(30, k0 + 1)) { val t = len * (k + 1) + (sum ushr k); if (t < b) { b = t; bk = k } } } else b = 0
                    ks[p] = bk; bits += b + 5
                }
                if (best == null || bits < best.third) best = Triple(po, ks, bits)
                if (po > 0) sums = LongArray(sums.size / 2) { sums[it * 2] + sums[it * 2 + 1] }
            }
            return best!!
        }
    }
    fun write(w: BitWriter) {
        when (order) {
            -1 -> { w.bits(0, 8); w.signed(x[0], bps) }               // constant
            -2 -> { w.bits(2, 8); x.forEach { w.signed(it, bps) } }  // verbatim
            else -> {
                w.bits((0x08 or order).toLong() shl 1, 8)             // 0 001ooo 0
                for (i in 0 until order) w.signed(x[i], bps)
                w.bits(1, 2); w.bits(partOrder.toLong(), 4)           // RICE2
                val per = x.size shr partOrder; var start = 0
                for (p in parts.indices) {
                    val len = if (p == 0) per - order else per; val k = parts[p]
                    w.bits(k.toLong(), 5)
                    for (i in start until start + len) { val u = zig(res!![i]); w.unary(u ushr k); if (k > 0) w.bits((u and ((1 shl k) - 1)).toLong(), k) }
                    start += len
                }
            }
        }
    }
}

class BitWriter {
    private val out = java.io.ByteArrayOutputStream(); private var acc = 0L; private var n = 0
    fun bits(v: Long, count: Int) {
        var c = count
        while (c > 0) { val take = minOf(c, 32); acc = (acc shl take) or ((v ushr (c - take)) and ((1L shl take) - 1)); n += take; c -= take; flush() }
    }
    fun signed(v: Int, count: Int) = bits(v.toLong() and ((1L shl count) - 1), count)
    fun unary(q: Int) { var z = q; while (z >= 32) { bits(0, 32); z -= 32 }; bits(1, z + 1) }
    private fun flush() { while (n >= 8) { out.write((acc ushr (n - 8)).toInt() and 0xFF); n -= 8 }; acc = acc and ((1L shl n) - 1) }
    fun align() { if (n > 0) bits(0, 8 - n) }
    fun bytes(): ByteArray = out.toByteArray()
}

object Crc {
    fun crc8(b: ByteArray): Int { var c = 0; for (x in b) { c = c xor (x.toInt() and 0xFF); repeat(8) { c = if (c and 0x80 != 0) (c shl 1) xor 0x07 else c shl 1 }; c = c and 0xFF }; return c }
    fun crc16(b: ByteArray): Int { var c = 0; for (x in b) { c = c xor ((x.toInt() and 0xFF) shl 8); repeat(8) { c = if (c and 0x8000 != 0) (c shl 1) xor 0x8005 else c shl 1 }; c = c and 0xFFFF }; return c }
}

// a temporary frames file and its header put together: what Ripper sends to the chosen folder
object FlacFile {
    fun copy(header: ByteArray, frames: File, out: OutputStream) { out.write(header); frames.inputStream().use { it.copyTo(out, 1 shl 16) } }
}

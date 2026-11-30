package com.djkollmax.deck90

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.security.MessageDigest
import kotlin.math.PI
import kotlin.math.sin

// The encoder against a small decoder of what it writes (constant, verbatim, fixed; Rice and RICE2): every sample comes
// back, the MD5 in STREAMINFO is the sound's, the tags and the cover are where a player looks for them.
class FlacTest {
    private fun pcm(frames: Int, f: (Int) -> Pair<Int, Int>): ByteArray {
        val b = ByteArray(frames * 4)
        for (i in 0 until frames) { val (l, r) = f(i)
            b[i * 4] = l.toByte(); b[i * 4 + 1] = (l shr 8).toByte(); b[i * 4 + 2] = r.toByte(); b[i * 4 + 3] = (r shr 8).toByte() }
        return b
    }
    private fun encode(raw: ByteArray, chunk: Int = 2352 * 24): Pair<ByteArray, FlacEncoder> {
        val frames = ByteArrayOutputStream(); val e = FlacEncoder(frames)
        var i = 0; while (i < raw.size) { val n = minOf(chunk, raw.size - i); e.write(raw, i, n); i += n }
        e.finish()
        val out = ByteArrayOutputStream()
        e.header(out, listOf("TITLE" to "Somewhere Only We Know", "ARTIST" to "Keane", "TRACKNUMBER" to "1", "COMMENT" to ""), byteArrayOf(1, 2, 3, 4), "image/jpeg", 500, 500)
        out.write(frames.toByteArray())
        return out.toByteArray() to e
    }

    @Test fun `music, silence, noise and a short last frame come back sample for sample`() {
        val rnd = java.util.Random(7)
        val n = 4096 * 5 + 1234                                       // not a whole number of blocks
        val raw = pcm(n) { i -> when {
            i < 4096 -> 0 to 0                                         // silence: constant
            i < 8192 -> (12000 * sin(2 * PI * 440 * i / 44100)).toInt() to (9000 * sin(2 * PI * 660 * i / 44100)).toInt()
            i < 12288 -> rnd.nextInt(65536) - 32768 to rnd.nextInt(65536) - 32768   // full-scale noise: verbatim or RICE2
            i < 16384 -> 32767 to -32768                               // the extremes
            else -> { val v = (20000 * sin(2 * PI * 100 * i / 44100)).toInt(); v to v }   // mono: side is 0
        } }
        val (flac, e) = encode(raw)
        System.getenv("DECK90_FLAC_OUT")?.let { java.io.File(it).writeBytes(flac); java.io.File("$it.raw").writeBytes(raw) }   // to check with flac or ffmpeg
        assertEquals(n.toLong(), e.samples)
        val d = Decoder(flac)
        assertArrayEquals(raw, d.pcm)
        assertArrayEquals(MessageDigest.getInstance("MD5").digest(raw), d.md5)
        assertEquals(n.toLong(), d.total)
        assertEquals(listOf("TITLE=Somewhere Only We Know", "ARTIST=Keane", "TRACKNUMBER=1"), d.tags)   // an empty one is left out
        assertEquals(4, d.cover)
        assertTrue("it compresses music", flac.size < raw.size)
    }

    @Test fun `a minute of music encodes in a few seconds`() {
        val rnd = java.util.Random(3); val n = 44100 * 60
        val raw = pcm(n) { i -> val v = (9000 * sin(2 * PI * 220 * i / 44100) + 5000 * sin(2 * PI * 1375 * i / 44100)).toInt() + rnd.nextInt(400) - 200; v to (v * 0.8).toInt() + rnd.nextInt(200) }
        val t = System.nanoTime(); val (flac, _) = encode(raw)
        val secs = (System.nanoTime() - t) / 1e9
        println("FLAC: a minute in %.2f s, %d%% of the PCM".format(secs, flac.size * 100 / raw.size))
        assertTrue("took $secs s", secs < 10)
        assertArrayEquals(raw, Decoder(flac).pcm)
    }

    @Test fun `the frame number past 127 takes the long form`() {
        val n = 4096 * 200 + 5
        val raw = pcm(n) { i -> val v = (8000 * sin(2 * PI * 330 * i / 44100)).toInt(); v to -v }
        assertArrayEquals(raw, Decoder(encode(raw, 1000).first).pcm)
    }

    // ── what the encoder writes, read back
    class Decoder(private val b: ByteArray) {
        var pos = 0; var bit = 0
        val tags = ArrayList<String>(); var cover = -1; var md5 = ByteArray(0); var total = 0L
        val pcm: ByteArray
        private fun u(n: Int): Long { var v = 0L; repeat(n) { v = (v shl 1) or ((b[pos].toInt() shr (7 - bit)) and 1).toLong(); if (++bit == 8) { bit = 0; pos++ } }; return v }
        private fun s(n: Int): Int { val v = u(n); return if (v and (1L shl (n - 1)) != 0L) (v - (1L shl n)).toInt() else v.toInt() }
        private fun le(p: Int) = (b[p].toInt() and 0xFF) or ((b[p + 1].toInt() and 0xFF) shl 8) or ((b[p + 2].toInt() and 0xFF) shl 16) or ((b[p + 3].toInt() and 0xFF) shl 24)
        init {
            assertEquals("fLaC", String(b, 0, 4)); pos = 4
            var last = false
            while (!last) {
                last = b[pos].toInt() and 0x80 != 0; val type = b[pos].toInt() and 0x7F
                val len = ((b[pos + 1].toInt() and 0xFF) shl 16) or ((b[pos + 2].toInt() and 0xFF) shl 8) or (b[pos + 3].toInt() and 0xFF)
                val at = pos + 4
                when (type) {
                    0 -> { pos = at + 10; bit = 0; u(20); u(3); u(5); total = u(36); md5 = b.copyOfRange(at + 18, at + 34) }
                    4 -> { var p = at; p += 4 + le(p); val count = le(p); p += 4; repeat(count) { val l = le(p); tags += String(b, p + 4, l); p += 4 + l } }
                    6 -> { var p = at + 4; p += 4 + ((b[p].toInt() and 0xFF) shl 24 or ((b[p + 1].toInt() and 0xFF) shl 16) or ((b[p + 2].toInt() and 0xFF) shl 8) or (b[p + 3].toInt() and 0xFF))
                        p += 4 + 0; p += 16; cover = ((b[p].toInt() and 0xFF) shl 24) or ((b[p + 1].toInt() and 0xFF) shl 16) or ((b[p + 2].toInt() and 0xFF) shl 8) or (b[p + 3].toInt() and 0xFF) }
                }
                pos = at + len; bit = 0
            }
            val out = ByteArrayOutputStream()
            while (pos < b.size) {
                val start = pos
                assertEquals(0xFFF8L, u(16))
                val sizeCode = u(4).toInt(); u(4); val mode = u(4).toInt(); u(3); u(1)
                var c = u(8).toInt(); var more = 0; while (c and 0x80 != 0 && more < 7) { c = c shl 1; more++ }; if (more > 0) more--
                repeat(more) { u(8) }
                val n = if (sizeCode == 12) 4096 else u(16).toInt() + 1
                val crc8 = u(8).toInt(); assertEquals(Crc.crc8(b.copyOfRange(start, pos - 1)), crc8)
                val a = sub(n, if (mode == 9) 17 else 16); val c2 = sub(n, if (mode == 8 || mode == 10) 17 else 16)
                if (bit != 0) { bit = 0; pos++ }
                val crc = ((b[pos].toInt() and 0xFF) shl 8) or (b[pos + 1].toInt() and 0xFF); assertEquals(Crc.crc16(b.copyOfRange(start, pos)), crc); pos += 2
                for (i in 0 until n) {
                    val (l, r) = when (mode) { 1 -> a[i] to c2[i]; 8 -> a[i] to a[i] - c2[i]; 9 -> a[i] + c2[i] to c2[i]
                        else -> { val m = (a[i] shl 1) or (c2[i] and 1); ((m + c2[i]) shr 1) to ((m - c2[i]) shr 1) } }
                    out.write(l and 0xFF); out.write(l shr 8 and 0xFF); out.write(r and 0xFF); out.write(r shr 8 and 0xFF)
                }
            }
            pcm = out.toByteArray()
        }
        private fun sub(n: Int, bps: Int): IntArray {
            assertEquals(0L, u(1)); val type = u(6).toInt(); assertEquals(0L, u(1))
            return when {
                type == 0 -> { val v = s(bps); IntArray(n) { v } }
                type == 1 -> IntArray(n) { s(bps) }
                type in 8..12 -> {
                    val o = type - 8; val x = IntArray(n); for (i in 0 until o) x[i] = s(bps)
                    val method = u(2).toInt(); val po = u(4).toInt(); val kb = if (method == 1) 5 else 4
                    var i = o
                    for (p in 0 until (1 shl po)) {
                        val len = (n shr po) - (if (p == 0) o else 0); val k = u(kb).toInt()
                        repeat(len) { var q = 0; while (u(1) == 0L) q++; val z = (q.toLong() shl k) or (if (k > 0) u(k) else 0L)
                            val r = ((z ushr 1) xor -(z and 1)).toInt()
                            x[i] = r + when (o) { 0 -> 0; 1 -> x[i - 1]; 2 -> 2 * x[i - 1] - x[i - 2]; 3 -> 3 * x[i - 1] - 3 * x[i - 2] + x[i - 3]
                                else -> 4 * x[i - 1] - 6 * x[i - 2] + 4 * x[i - 3] - x[i - 4] }; i++ }
                    }
                    x
                }
                else -> throw AssertionError("subframe type $type")
            }
        }
    }
}

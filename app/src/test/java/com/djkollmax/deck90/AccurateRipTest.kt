package com.djkollmax.deck90

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.math.BigInteger

class AccurateRipTest {
    // a four-track disc whose AccurateRip id is known: dBAR-004-0002189a-00087f33-1f02e004
    private val audio = listOf(CdTrack(1, 0, 11413), CdTrack(2, 11413, 13611), CdTrack(3, 25024, 20689), CdTrack(4, 45713, 9507))
    private val toc = audio.map { CdDrive.TocEntry(it.n, it.lba, true) }

    @Test fun `the disc's ids and its address`() {
        val ids = AccurateRip.ids(audio, toc, 55220)
        assertEquals(0x0002189aL, ids.id1); assertEquals(0x00087f33L, ids.id2); assertEquals(0x1f02e004L, ids.cddb)
        assertEquals("http://www.accuraterip.com/accuraterip/a/9/8/dBAR-004-0002189a-00087f33-1f02e004.bin", ids.url)
    }

    @Test fun `the answer, two pressings, gathered per track`() {
        val ids = AccurateRip.ids(audio, toc, 55220)
        val b = java.io.ByteArrayOutputStream()
        fun u32(v: Long) { for (k in 0 until 4) b.write((v shr (8 * k)).toInt() and 0xFF) }
        repeat(2) { s -> b.write(4); u32(ids.id1); u32(ids.id2); u32(ids.cddb)
            for (t in 0 until 4) { b.write(10 + s); u32(0x1000L * (t + 1) + s); u32(0x2000L + t) } }
        val got = AccurateRip.parse(b.toByteArray(), ids)
        assertEquals(4, got.size); assertEquals(2, got[0].size)
        assertEquals(AccurateRip.Entry(11, 0x3001, 0x2002), got[2][1])
    }

    private fun bytes(samples: LongArray): ByteArray = ByteArray(samples.size * 4).also { b ->
        samples.forEachIndexed { i, v -> for (k in 0 until 4) b[i * 4 + k] = (v shr (8 * k)).toByte() } }

    @Test fun `v1 and v2 as AccurateRip adds them, the first track's first and the last track's last 5 sectors left out`() {
        val rnd = java.util.Random(5); val n = 588 * 40 + 100
        val s = LongArray(n) { rnd.nextLong() and 0xFFFFFFFFL }
        for ((first, last) in listOf(true to false, false to true, false to false, true to true)) {
            val c = AccurateRip.Crc(n.toLong(), first, last)
            val b = bytes(s); var p = 0; while (p < b.size) { val len = minOf(9996, b.size - p); c.update(b, p, len); p += len }
            var v1 = BigInteger.ZERO; var v2 = BigInteger.ZERO; val m32 = BigInteger.ONE.shiftLeft(32)
            for (i in 0 until n) { val m = i + 1L
                if (first && m < 2940 || last && m > n - 2940) continue
                val prod = BigInteger.valueOf(s[i]).multiply(BigInteger.valueOf(m))
                v1 = v1.add(prod); v2 = v2.add(prod.mod(m32)).add(prod.shiftRight(32)) }
            assertEquals("v1 $first $last", v1.mod(m32).toLong(), c.v1); assertEquals("v2 $first $last", v2.mod(m32).toLong(), c.v2)
        }
    }

    @Test fun `the drive's offset found from frame 450`() {
        val rnd = java.util.Random(9)
        val disc = LongArray(588 * 470) { rnd.nextLong() and 0xFFFFFFFFL }   // the track as it really is
        var want = 0L; for (j in 0 until 588) want += disc[450 * 588 + j] * (j + 1); want = want and 0xFFFFFFFFL
        for (offset in listOf(0, 6, 667, -1164, 48, 2939, -2939)) {
            // a drive reading `offset` samples early: what it gives at k is the disc's k - offset; frames 445 to 455
            val raw = LongArray(11 * 588) { k -> disc.getOrElse(445 * 588 + k - offset) { 0L } }
            assertEquals(offset to 7, AccurateRip.findShift(raw, listOf(AccurateRip.Entry(7, 1, want), AccurateRip.Entry(2, 2, 12345))))
        }
        assertNull(AccurateRip.findShift(LongArray(11 * 588), listOf(AccurateRip.Entry(3, 1, 0))))
    }
}

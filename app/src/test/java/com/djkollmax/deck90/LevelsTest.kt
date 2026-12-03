package com.djkollmax.deck90

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.PI
import kotlin.math.sin

class LevelsTest {
    private val rate = 44100
    private fun tone(n: Int, left: Double, right: Double) =
        FloatArray(n * 2) { i -> ((if (i % 2 == 0) left else right) * sin(2 * PI * 1000 * (i / 2) / rate)).toFloat() }

    @Test fun `a 1 kHz tone on the left gives its peak and RMS, and the spectrum peaks at 1 kHz`() {
        val t0 = System.currentTimeMillis()
        Levels.feedForTest(tone(4096, 0.5, 0.0), rate, 2)
        val (pl, pr, rl, rr) = Levels.now(t0 + 150).split(",").map { it.toFloat() }
        assertEquals(0.5f, pl, 0.01f); assertEquals(0f, pr, 0.001f)
        assertEquals(0.354f, rl, 0.01f); assertEquals(0f, rr, 0.001f)
        val b = Levels.bandsForTest()
        val top = b.indices.maxByOrNull { b[it] }!!
        val lo = 40.0; val hi = 16000.0; val k = Levels.SPECTRUM_BANDS
        val f0 = lo * Math.pow(hi / lo, top.toDouble() / k); val f1 = lo * Math.pow(hi / lo, (top + 1.0) / k)
        assertTrue("the loudest band holds 1 kHz: $f0–$f1", 1000.0 in f0 * 0.97..f1 * 1.03)
        assertTrue("about −12 dB (half the full scale, mixed with silence): ${b[top]}", b[top] in -20f..-6f)
        assertTrue("far bands quiet", b[0] < b[top] - 30)
    }

    // 0.1.59: every band reads a tone in it at its level (a sine at half the scale in both channels: −6 dBFS), within
    // the window's 1.5 dB (between two bins), and its neighbours lower; from 50 Hz up the bands are apart
    @Test fun `the spectrum reads each band's tone at its level`() {
        val lo = 40.0; val hi = 16000.0; val k = Levels.SPECTRUM_BANDS
        for (b in 1 until k) {
            val f = lo * Math.pow(hi / lo, (b + .5) / k)                   // the band's middle
            Levels.feedForTest(FloatArray(8192 * 2) { i -> (0.5 * sin(2 * PI * f * (i / 2) / rate)).toFloat() }, rate, 2)
            val bands = Levels.bandsForTest()
            val top = bands.indices.maxByOrNull { bands[it] }!!
            assertEquals("${f.toInt()} Hz lights its band", b, top)
            assertEquals("${f.toInt()} Hz at −6 dBFS", -6.0, bands[b].toDouble(), 1.6)
        }
    }

    // 0.1.59: the VU's RMS is over ~93 ms (8 blocks), as the PC's: a sine at half the scale reads 0.354 steady
    @Test fun `the VU's RMS is steady over the PC's window`() {
        val t0 = System.currentTimeMillis()
        Levels.feedForTest(tone(8192, 0.5, 0.5), rate, 2)
        val (_, _, rl, rr) = Levels.now(t0 + 190).split(",").map { it.toFloat() }
        assertEquals(0.354f, rl, 0.005f); assertEquals(0.354f, rr, 0.005f)
    }

    // 0.1.57: EVEN LEVEL's loudness, as BS.1770: a 1 kHz sine at −20 dBFS in both channels is −20 LUFS, in one −23
    @Test fun `the loudness is measured as BS_1770 (LUFS)`() {
        Levels.loudness()
        Levels.feedForTest(tone(rate, 0.1, 0.1), rate, 2)
        assertEquals(-20.0, Levels.loudness(), 0.3)
        Levels.feedForTest(tone(rate, 0.1, 0.0), rate, 2)
        assertEquals(-23.0, Levels.loudness(), 0.3)
        assertTrue(Levels.loudness().isNaN())
    }

    @Test fun `the meters show the sound when it is heard, not when it goes into the buffer`() {
        val t0 = System.currentTimeMillis()
        Levels.feedForTest(tone(1024, 0.0, 0.0), rate, 2)            // silence first, heard now
        Levels.feedForTest(tone(1024, 0.8, 0.8), rate, 2, lead = 300.0, newStream = false)   // the same stream: heard 300 ms on
        val before = Levels.now(t0 + 100).split(",")[0].toFloat()
        val after = Levels.now(t0 + 380).split(",")[0].toFloat()
        assertEquals("before it is heard: still the silence", 0f, before, 0.001f)
        assertEquals("once it is heard: the tone", 0.8f, after, 0.01f)
        assertEquals("long after: nothing", "0,0,0,0", Levels.now(t0 + 2000))
    }

    @Test fun `a new station drops the old one's blocks that were still to be heard`() {
        val t0 = System.currentTimeMillis()
        Levels.feedForTest(tone(1024, 0.2, 0.2), rate, 2)            // heard now (its ~23 ms)
        Thread.sleep(40)
        Levels.feedForTest(tone(1024, 0.9, 0.9), rate, 2, lead = 300.0, newStream = false)   // queued for later, then the station changes:
        Levels.feedForTest(FloatArray(0), rate, 2)                   // flush, nothing new yet
        assertEquals("the queued loud blocks never show", 0.2f, Levels.now(t0 + 380).split(",")[0].toFloat(), 0.01f)
    }
}

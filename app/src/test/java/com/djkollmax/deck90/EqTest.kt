package com.djkollmax.deck90

import org.json.JSONObject
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.log10
import kotlin.math.sin
import kotlin.math.sqrt

class EqTest {
    @Before fun clean() = Eq.resetForTest()

    private fun sine(f: Double, amp: Double, rate: Int = 44100, frames: Int = 44100) =
        FloatArray(frames * 2) { i -> (amp * sin(2 * PI * f * (i / 2) / rate)).toFloat() }
    // the level of the last half (the filters settled), in dB
    private fun rms(x: FloatArray): Double { val h = x.size / 2; var s = 0.0; for (i in h until x.size) s += x[i] * x[i].toDouble(); return 20 * log10(sqrt(s / (x.size - h))) }
    private fun run(x: FloatArray, on: Boolean, g: FloatArray): FloatArray {
        val d = EqDsp(); d.configure(44100, 2)
        for (o in x.indices step 2048) { val n = minOf(2048, x.size - o); val b = x.copyOfRange(o, o + n); d.process(b, n / 2, on, g); b.copyInto(x, o) }
        return x
    }

    @Test fun `off, the sound passes exactly as it came`() {
        val x = sine(1000.0, 0.5); val y = run(x.copyOf(), false, Eq.PRESETS.getValue("ROCK"))
        assertArrayEquals(x, y, 0f)
    }

    @Test fun `flat and on, the sound is the same level`() {
        val x = sine(1000.0, 0.5)
        assertEquals(rms(x), rms(run(x.copyOf(), true, FloatArray(10))), 0.1)
    }

    @Test fun `a band raised raises its frequency and not a far one, half the boost taken off before`() {
        val g = FloatArray(10).also { it[5] = 12f }                    // +12 dB at 1 kHz
        val at1k = rms(run(sine(1000.0, 0.1), true, g)) - rms(sine(1000.0, 0.1))
        val at62 = rms(run(sine(62.0, 0.1), true, g)) - rms(sine(62.0, 0.1))
        assertEquals(6.0, at1k, 0.6)                                   // +12 in the band, -6 before it
        assertEquals(-6.0, at62, 0.6)
    }

    @Test fun `the limiter keeps a boost on a loud sound from clipping`() {
        val y = run(sine(62.0, 0.95), true, Eq.PRESETS.getValue("BASS"))
        val tail = y.copyOfRange(y.size / 2, y.size)
        assertTrue(tail.maxOf { abs(it) } <= 0.9f)
    }

    @Test fun `a preset, a band by hand (USER), a USER curve kept and used again`() {
        assertTrue(Eq.use("ROCK")); assertEquals("ROCK", Eq.preset)
        assertArrayEquals(Eq.PRESETS.getValue("ROCK"), Eq.gains, 0f)
        Eq.band(0, 7.3f); assertEquals("USER", Eq.preset); assertEquals(7.5f, Eq.gains[0], 0f)
        Eq.band(1, 40f); assertEquals(12f, Eq.gains[1], 0f)
        assertTrue(Eq.keep(2)); assertEquals("USER 2", Eq.preset)
        Eq.use("FLAT"); assertTrue(Eq.use("USER 2")); assertEquals(7.5f, Eq.gains[0], 0f)
        assertFalse(Eq.use("NADA")); assertFalse(Eq.keep(4))
    }

    @Test fun `what's kept comes back`() {
        Eq.setOn(true); Eq.use("JAZZ"); Eq.keep(3)
        val saved = Eq.json().toString()
        Eq.resetForTest(); Eq.fromJson(JSONObject(saved))
        assertTrue(Eq.on); assertEquals("USER 3", Eq.preset)
        assertArrayEquals(Eq.PRESETS.getValue("JAZZ"), Eq.gains, 0f)
    }
}

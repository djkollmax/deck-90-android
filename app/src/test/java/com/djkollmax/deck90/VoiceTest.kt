package com.djkollmax.deck90

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class VoiceTest {
    private val mems = listOf(
        Triple("FM1", 1, "Aspen"), Triple("FM1", 3, "Metro"), Triple("FM1", 4, "Rock & Pop"), Triple("FM1", 5, "La 100"),
        Triple("FM2", 2, "Radio Mitre"), Triple("HIFI", 1, "Paradise"), Triple("HIFI", 2, "RP Mellow"), Triple("AM", 1, "AM 750"))

    @Test fun `Google's words around the name go`() {
        assertEquals("Metro", Voice.strip("poné Metro en Deck 90"))
        assertEquals("Depeche Mode", Voice.strip("Depeche Mode on Deck Nineties"))
        assertEquals("la 100", Voice.strip("ponéme la 100 en deck noventa"))
        assertEquals("Aspen", Voice.strip("Aspen"))
    }

    @Test fun `a memory by its name, in any band`() {
        assertEquals("FM1" to 3, Voice.memory("Metro", mems))
        assertEquals("FM1" to 3, Voice.memory("la radio Metro", mems))
        assertEquals("FM1" to 5, Voice.memory("La 100", mems))
        assertEquals("FM1" to 4, Voice.memory("rock and pop", mems))
        assertEquals("FM1" to 4, Voice.memory("Rock & Pop", mems))
        assertEquals("FM2" to 2, Voice.memory("Mitre", mems))
        assertEquals("HIFI" to 2, Voice.memory("rp mellow", mems))
        assertEquals("HIFI" to 1, Voice.memory("Paradise", mems))
        assertNull(Voice.memory("Depeche Mode", mems))
        assertNull(Voice.memory("", mems))
    }

    @Test fun `a band, when that's all that was said`() {
        assertEquals("FM2", Voice.band("FM2"))
        assertEquals("FM2", Voice.band("la FM dos"))
        assertEquals("FM5", Voice.band("fm 5"))
        assertEquals("HIFI", Voice.band("hi fi"))
        assertEquals("AM", Voice.band("AM"))
        assertEquals(Bands.LOCAL, Voice.band("las locales"))
        assertNull(Voice.band("Metro"))
        assertNull(Voice.band("AM 750"))
    }

    @Test fun `an artist or an album named, accents and case aside`() {
        assertTrue(Voice.same("depeche mode", "Depeche Mode"))
        assertTrue(Voice.same("Soda Stereo", "SODA STÉREO"))
        assertFalse(Voice.same("Depeche", "Depeche Mode"))
    }
}

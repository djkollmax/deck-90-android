package com.djkollmax.deck90

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class LastFmTest {
    @Test fun `the signature is md5 of the names and values in order, then the secret`() {
        assertEquals(SIG, LastFm.sign(mapOf("method" to "auth.getSession", "api_key" to "k", "token" to "t"), "s"))
    }

    @Test fun `a radio's artist and song, and what isn't a song`() {
        assertEquals("Soda Stereo" to "De Música Ligera", Scrobbler.split("Soda Stereo - De Música Ligera"))
        assertEquals("a-ha" to "Take On Me", Scrobbler.split("a-ha – Take On Me"))
        assertNull(Scrobbler.split("80s80s Digital Web"))
        assertNull(Scrobbler.split(""))
    }

    @Test fun `enough is half or four minutes, a radio song 90 s, never under 30 s`() {
        assertTrue(Scrobbler.enough(200, 100_000)); assertFalse(Scrobbler.enough(200, 99_000))
        assertTrue(Scrobbler.enough(1200, 240_000))
        assertTrue(Scrobbler.enough(0, 90_000)); assertFalse(Scrobbler.enough(0, 89_000))
        assertFalse(Scrobbler.enough(20, 20_000))
    }

    @Test fun `now playing after 5 s, the scrobble when the next song comes, with when it started`() {
        val told = mutableListOf<LastFm.Track>(); val sent = mutableListOf<LastFm.Track>()
        val s = Scrobbler({ told += it }, { sent += it })
        val a = LastFm.Track("Virus", "Wadu Wadu", dur = 180)
        s.tick(a, 0, 1_000)
        s.tick(a, 3_000, 4_000); assertTrue(told.isEmpty())
        s.tick(a, 3_000, 7_000); assertEquals(1, told.size)
        repeat(30) { s.tick(a, 3_000, 10_000L + it * 3_000) }           // 96 s: more than half of 180
        s.tick(LastFm.Track("Sumo", "Next Week", dur = 300), 3_000, 200_000)
        assertEquals(1, sent.size); assertEquals("Wadu Wadu", sent[0].title); assertEquals(1_000L, sent[0].at)
    }

    @Test fun `a song skipped early isn't scrobbled, nor nothing playing`() {
        val sent = mutableListOf<LastFm.Track>()
        val s = Scrobbler({}, { sent += it })
        s.tick(LastFm.Track("A", "B", dur = 200), 0, 0)
        s.tick(LastFm.Track("A", "B", dur = 200), 20_000, 20_000)
        s.tick(null, 3_000, 23_000)
        assertTrue(sent.isEmpty())
    }

    private companion object { const val SIG = "4b1fe62eb056c03672443be528ff2633" }

    // 0.1.60: Last.fm asks a Pro account for track.getInfo now: MusicBrainz's recordings each way say which way round
    @Test fun `which way round a song goes, by MusicBrainz`() {
        LastFm.resetForTest()
        LastFm.mbGapMs = 0
        LastFm.mbCount = { artist, _ -> if (artist == "The Cure") 164 else 0 }
        assertEquals(true, LastFm.flipped("Lullaby", "The Cure"))
        assertEquals(false, LastFm.flipped("The Cure", "Lullaby"))
        LastFm.mbCount = { _, _ -> throw java.io.IOException("HTTP 503") }
        assertEquals(null, LastFm.flipped("The Cure", "Lullaby"))
        assertTrue(LastFm.pro(LastFm.LfmError(26, "Pro Required - The owner of this API key must have an active Pro subscription to call this method")))
        assertFalse(LastFm.pro(LastFm.LfmError(6, "Track not found")))
    }
}

package com.djkollmax.deck90

import org.json.JSONObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

// 0.1.61: ListenBrainz: the token checked and kept, playing now, listens kept while offline and sent together, and a
// token ListenBrainz stops taking signs out without losing them
class ListenBrainzTest {
    private val tok = "0123abcd-4567-89ab-cdef-0123456789ab"
    private val asked = mutableListOf<Triple<String, String, JSONObject?>>()
    private var online = true
    private var valid = true

    private fun fake() {
        ListenBrainz.resetForTest(); asked.clear()
        ListenBrainz.http = { _, url, token, body ->
            asked += Triple(url, token, body?.let { JSONObject(it) })
            if (!online) throw java.io.IOException("offline")
            if (!valid) 401 to """{"code":401,"error":"Invalid authorization token."}"""
            else if (url.endsWith("validate-token")) 200 to """{"valid":true,"user_name":"damian"}"""
            else 200 to """{"status":"ok"}"""
        }
    }
    @After fun done() { ListenBrainz.resetForTest() }

    @Test fun `the token, playing now, listens kept offline and sent together`() {
        fake()
        assertTrue(ListenBrainz.connect("no es un token").contains("36 letras"))
        assertEquals("", ListenBrainz.connect(tok))
        assertEquals(tok, asked.last().second)
        assertTrue(ListenBrainz.signedIn)
        assertEquals("damian", ListenBrainz.status().getString("user"))

        ListenBrainz.nowPlaying(LastFm.Track("Soda Stereo", "Persiana americana", "Signos", 290)); ListenBrainz.waitForTest()
        val now = asked.last().third!!
        assertEquals("playing_now", now.getString("listen_type"))
        val m = now.getJSONArray("payload").getJSONObject(0).getJSONObject("track_metadata")
        assertEquals("Soda Stereo", m.getString("artist_name")); assertEquals("Persiana americana", m.getString("track_name"))
        assertEquals("Signos", m.getString("release_name")); assertEquals(290_000L, m.getJSONObject("additional_info").getLong("duration_ms"))

        online = false
        ListenBrainz.scrobble(LastFm.Track("A", "Uno", at = 1_700_000_000_000)); ListenBrainz.scrobble(LastFm.Track("A", "Dos", at = 1_700_000_200_000))
        ListenBrainz.waitForTest()
        assertEquals(2, ListenBrainz.status().getInt("queued"))
        online = true
        ListenBrainz.scrobble(LastFm.Track("A", "Tres", at = 1_700_000_400_000)); ListenBrainz.waitForTest()
        val sent = asked.last().third!!
        assertEquals("import", sent.getString("listen_type"))
        val p = sent.getJSONArray("payload")
        assertEquals(listOf("Uno" to 1_700_000_000L, "Dos" to 1_700_000_200L, "Tres" to 1_700_000_400L),
            (0 until p.length()).map { p.getJSONObject(it).getJSONObject("track_metadata").getString("track_name") to p.getJSONObject(it).getLong("listened_at") })
        assertEquals(0, ListenBrainz.status().getInt("queued")); assertEquals(3, ListenBrainz.status().getInt("sent"))

        valid = false
        ListenBrainz.scrobble(LastFm.Track("A", "Cuatro", at = 1_700_000_600_000)); ListenBrainz.waitForTest()
        assertFalse(ListenBrainz.signedIn)
        assertEquals(1, ListenBrainz.status().getInt("queued"))
    }

    @Test fun `one listen alone goes as single`() {
        fake(); valid = true; online = true
        assertEquals("", ListenBrainz.connect(tok)); ListenBrainz.waitForTest()
        ListenBrainz.scrobble(LastFm.Track("B", "Solo", at = 1_700_000_000_000)); ListenBrainz.waitForTest()
        assertEquals("single", asked.last().third!!.getString("listen_type"))
    }
}

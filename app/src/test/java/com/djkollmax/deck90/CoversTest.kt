package com.djkollmax.deck90

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

// 0.1.66: the radio's covers: iTunes' answer taken only when it is the song the station said
class CoversTest {
    private fun r(artist: String, track: String, album: String, art: String = "https://is1-ssl.mzstatic.com/image/thumb/x/$album.jpg/100x100bb.jpg", year: String = "1986") =
        JSONObject().put("artistName", artist).put("trackName", track).put("collectionName", album).put("artworkUrl100", art).put("releaseDate", "$year-11-10T08:00:00Z")
    private fun answer(vararg rs: JSONObject) = JSONObject().put("results", JSONArray(rs.toList())).toString()

    @Test fun `the studio take, at 600 px, either way round`() {
        val a = answer(r("Soda Stereo", "Persiana Americana (En Vivo)", "El Último Concierto"), r("Soda Stereo", "Persiana Americana", "Signos"))
        val c = Covers.pick(a, "Soda Stereo", "Persiana Americana", "Soda Stereo - Persiana Americana")!!
        assertEquals("Signos", c.album); assertEquals("1986", c.year)
        assertEquals("https://is1-ssl.mzstatic.com/image/thumb/x/Signos.jpg/600x600bb.jpg", c.url)
        assertEquals("Signos", Covers.pick(a, "Persiana Americana", "Soda Stereo", "Persiana Americana - Soda Stereo")!!.album)
    }

    @Test fun `the live one when the station said live, and accents or feat not counting`() {
        val a = answer(r("Soda Stereo", "Persiana Americana", "Signos"), r("Soda Stereo", "Persiana Americana (En Vivo)", "El Último Concierto"))
        assertEquals("El Último Concierto", Covers.pick(a, "Soda Stereo", "Persiana Americana (En Vivo)", "Soda Stereo - Persiana Americana (En Vivo)")!!.album)
        val b = answer(r("Diego Torres", "Andando", "Andando"))
        assertEquals("Andando", Covers.pick(b, "DIEGO TORRES", "ANDANDO", "DIEGO TORRES - ANDANDO")!!.album)
        val c = answer(r("Bad Bunny", "Tití Me Preguntó", "Un Verano Sin Ti"))
        assertEquals("Un Verano Sin Ti", Covers.pick(c, "Bad Bunny feat. Nadie", "Titi Me Pregunto", "Bad Bunny feat. Nadie - Titi Me Pregunto")!!.album)
    }

    @Test fun `nothing for another song, a station's own name, or no "A - B"`() {
        assertNull(Covers.pick(answer(r("Soda Stereo", "De Música Ligera", "Canción Animal")), "Soda Stereo", "Persiana Americana", "Soda Stereo - Persiana Americana"))
        assertNull(Covers.pick(answer(r("Flux", "Live", "x")), "FluxFM", "Livestream", "FluxFM - Livestream"))
        Covers.clearForTest(); Covers.fetch = { error("not asked") }
        assertNull(Covers.find("Aspen 102.3", "AR"))
    }

    @Test fun `asked once per song, the country store first, then the US`() {
        Covers.clearForTest()
        val asked = mutableListOf<String>()
        Covers.fetch = { u -> asked += u; if ("country=AR" in u) answer() else answer(r("Keane", "Somewhere Only We Know", "Hopes and Fears")) }
        assertEquals("Hopes and Fears", Covers.find("Keane - Somewhere Only We Know", "AR")!!.album)
        assertEquals("Hopes and Fears", Covers.find("Keane - Somewhere Only We Know", "AR")!!.album)
        assertEquals(2, asked.size)
        Covers.fetch = { null }                                       // offline: not kept, asked again
        assertNull(Covers.find("Keane - Bedshaped", "GB")); Covers.fetch = { answer(r("Keane", "Bedshaped", "Hopes and Fears")) }
        assertEquals("Hopes and Fears", Covers.find("Keane - Bedshaped", "GB")!!.album)
    }

    // Aspen, December 2026: "Talk Talk - It's My Life" came back as the Extended Mix of a remix album
    @Test fun `no extended mix or remix the station did not say, and on a tie the oldest record`() {
        val a = answer(r("Talk Talk", "It's My Life (Extended Mix) [1998 Remastered Version]", "Remixed", year = "1984"),
            r("Talk Talk", "It's My Life", "Natural", year = "1990"), r("Talk Talk", "It's My Life", "It's My Life", year = "1984"))
        assertEquals("It's My Life", Covers.pick(a, "Talk Talk", "It's My Life", "Talk Talk - It's My Life")!!.album)
    }

    // Metro, December 2026: "OLIVIA RODRIGO/CHAPPELL ROA - Expectations" (the names cut short): the first artist alone
    @Test fun `several artists, asked again with the first one`() {
        assertEquals("OLIVIA RODRIGO Expectations", Covers.terms("OLIVIA RODRIGO/CHAPPELL ROA", "Expectations").second)
        assertEquals("", Covers.terms("Rockford, Inc.", "Kinda (feat. Desney Bailey - DJ Jauche Rework)").second)
        Covers.clearForTest()
        val asked = mutableListOf<String>()
        Covers.fetch = { u -> asked += u; if ("CHAPPELL" in u) answer() else answer(r("Olivia Rodrigo", "Expectations", "Guts")) }
        assertEquals("Guts", Covers.find("OLIVIA RODRIGO/CHAPPELL ROA - Expectations", "AR")!!.album)
        assertEquals(3, asked.size)
    }

    // 0.1.72: COPIAR from the notification copies what the face's does
    @Test fun `COPIAR copies artist and song, clean, the cover's names first`() {
        assertEquals("a-ha Touchy!", Covers.query(null, "a-ha - Touchy! (Remastered 2015)"))
        assertEquals("Genesis Invisible Touch", Covers.query(null, "Genesis - Invisible Touch - 2007 Remaster"))
        assertEquals("Dua Lipa Levitating", Covers.query(null, "Dua Lipa - Levitating feat. DaBaby"))
        assertEquals("Talk Talk It's My Life", Covers.query(Cover("u", "Talk Talk", "It's My Life", "It's My Life", "1984"), "TALK TALK - ITS MY LIFE"))
        assertEquals("Programa de la tarde", Covers.query(null, "Programa de la tarde"))
    }
}

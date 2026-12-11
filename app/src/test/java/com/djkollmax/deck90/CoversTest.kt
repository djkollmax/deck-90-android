package com.djkollmax.deck90

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

// 0.1.66: the radio's covers: iTunes' answer taken only when it is the song the station said
class CoversTest {
    private fun r(artist: String, track: String, album: String, art: String = "https://is1-ssl.mzstatic.com/image/thumb/x/$album.jpg/100x100bb.jpg") =
        JSONObject().put("artistName", artist).put("trackName", track).put("collectionName", album).put("artworkUrl100", art).put("releaseDate", "1986-11-10T08:00:00Z")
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
}

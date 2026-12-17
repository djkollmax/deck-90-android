package com.djkollmax.deck90

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.assertNull
import org.junit.Test

class RadioBrowserTest {
    @Test fun `the same station in its best quality first, the others after`() {
        val found = RadioBrowser.parse("""[
          {"name":"Jazz Uno 128k","url":"http://a/mp3","codec":"MP3","bitrate":128},
          {"name":"Otra radio","url":"http://b","codec":"FLAC","bitrate":0},
          {"name":"Jazz Uno FLAC","url_resolved":"http://a/flac","url":"http://x/play.pls","codec":"FLAC","bitrate":0},
          {"name":"Jazz Uno","url":"http://a/aac","codec":"AAC","bitrate":192},
          {"name":"","url":"http://nope"},{"name":"Sin dirección","url":"ftp://x"}]""")
        assertEquals(listOf("http://a/mp3", "http://b", "http://a/flac", "http://a/aac"), found.map { it.url })
        assertEquals(listOf("http://a/flac", "http://a/aac", "http://a/mp3", "http://b"), RadioBrowser.best(found).map { it.url })
    }

    @Test fun `the world search keeps the country and the place, and only real country codes`() {
        val found = RadioBrowser.parse("""[
          {"name":"Jazz Uno","url":"http://a","codec":"MP3","bitrate":128,"countrycode":"AR","state":"Buenos Aires"},
          {"name":"Otra","url":"http://b","codec":"AAC","bitrate":64,"countrycode":"xx1","state":"  "}]""")
        assertEquals(listOf("AR" to "Buenos Aires", "" to ""), found.map { it.cc to it.place })
        assertEquals("AR", org.json.JSONObject(found[0].toJson().toString()).getString("cc"))
    }

    @Test fun `a name without what only tells its quality`() {
        assertEquals("radioparadise", RadioBrowser.base("Radio Paradise (FLAC lossless)"))
        assertEquals("clasica", RadioBrowser.base("Clásica 128 kbps MP3"))
    }

    @Test fun `memory ids`() {
        assertEquals("FM2" to 3, Store.parse("st:FM2:3"))
        assertEquals("HIFI" to 12, Store.parse(Store.mediaId("HIFI", 12)))
        assertNull(Store.parse("st:FM9:1")); assertNull(Store.parse("st:FM1:13")); assertNull(Store.parse("band:FM1"))
    }

    @Test fun `every band has six memories to start (FM2 eight), twelve places`() {
        for (b in Bands.order) {
            assertEquals(if (b == "FM2") 8 else 6, Bands.defaults[b]!!.size)
            assertEquals(12, Bands.fresh(b).size)
        }
    }

    @Test fun `the place's radios are the lists merged, each station once with its best stream, the most heard first`() {
        val geo = listOf(Found("LU6 Atlantica", "http://a", "AAC+", 32, "AR", "", 2), Found("Fresh FM 102.9", "http://b", "MP3", 128, "AR", "", 0))
        val byState = listOf(Found("Rock and Pop 89.7", "http://c", "MP3", 128, "AR", "", 9), Found("LU6 Atlantica", "http://a2", "MP3", 128, "AR", "", 2))
        val byName = listOf(Found("Aspen Mar del Plata 89", "http://d", "MP3", 64, "AR", "", 30))
        val all = RadioBrowser.merge(listOf(geo, byState, byName))
        assertEquals(listOf("Aspen Mar del Plata 89", "Rock and Pop 89.7", "LU6 Atlantica", "Fresh FM 102.9"), all.map { it.name })
        assertEquals("the better of LU6's two streams", "http://a2", all.first { it.name == "LU6 Atlantica" }.url)
    }

    @Test fun `video is left out, HLS plays now (0_1_26) marked as such`() {
        val found = RadioBrowser.parse("""[
          {"name":"Radio buena","url":"http://a","codec":"MP3","bitrate":128,"hls":0},
          {"name":"Segmentos","url":"http://b/x.m3u8","codec":"AAC","bitrate":64,"hls":1},
          {"name":"BBC News HD (720P)","url":"http://c","codec":"UNKNOWN","bitrate":0},
          {"name":"Canal","url":"http://d","codec":"AAC,H.264","bitrate":0}]""")
        assertEquals(listOf("Radio buena", "Segmentos"), found.map { it.name })
        assertEquals(listOf(false, true), found.map { it.hls })
        assertTrue(RadioBrowser.isHls("https://live-ar1.cdnrad.com/hls/radio-1781/live.m3u8"))
        assertTrue(RadioBrowser.isHls("http://b/x.m3u8?session=1"))
        assertFalse(RadioBrowser.isHls("https://streams.fluxfm.de/live/mp3-320/audio/"))
    }

    @Test fun `a memory looked up by name plays only that station ("Radio 10" found a radio of Chaco)`() {
        assertFalse(RadioBrowser.fits("Radio 10", "La Radio 104.7 FM. Resistencia Chaco"))
        assertTrue(RadioBrowser.fits("AM750", "Radio AM 750"))
        assertTrue(RadioBrowser.fits("AM750", "AM750"))
        assertTrue(RadioBrowser.fits("Nacional Clasica", "Radio Nacional Clásica 96.7 FM"))
        assertTrue(RadioBrowser.fits("Rock & Pop", "Rock And Pop FM 95.9 (Rock & Pop)"))
        assertTrue(RadioBrowser.fits("La 100", "La 100 - 99.9 FM - Grupo Clarín"))
        assertTrue(RadioBrowser.fits("Blue FM 100.7", "Blue FM 100.7. Ciudad de Buenos Aires"))
        assertFalse(RadioBrowser.fits("Blue FM 100.7", "FM BLUE 92.1"))
    }

    @Test fun `the stations that stopped become their replacements, one kept by hand stays`() {
        assertEquals("Urbana", Bands.renewed(Station("Con Vos", "89.9", "Con Vos", "AR", "https://x/old"))?.name)
        assertEquals("AM 750", Bands.renewed(Station("Radio 10", "710", "Radio 10", "AR"))?.name)
        assertEquals("FluxFM", Bands.renewed(Station("Mother Earth", "", "Mother Earth Radio", "DE", "https://x"))?.name)
        assertEquals("Continental 590", Bands.renewed(Station("Continental", "590", "Radio Continental", "AR"))?.q)
        val delta = Bands.renewed(Station("Delta", "90.3", "Delta 90.3", "AR", "https://cdn.instream.audio/:9069/stream"))!!
        assertTrue(RadioBrowser.isHls(delta.url))
        assertEquals(delta, Bands.renewed(delta))                     // once
        val mine = Station("Con Vos", "", "Radio Con Vos 89.9", "AR", "https://y")
        assertEquals(mine, Bands.renewed(mine))
        assertEquals(listOf("FluxFM", "Jazzradio", "VeniceClassic", "ChillHop"), Bands.defaults.getValue("FM5").take(4).map { it.name })
    }

    // 0.1.70: FM2 becomes the world's classical, country and rock, on a phone that kept Buenos Aires' FM2: the eight
    // first places, a station kept there by hand moved after them, one kept after them stays
    @Test fun `FM2's new stations take its first places, what was kept by hand stays`() {
        val mine = Station("Radio con Vos", "", "Radio Con Vos 89.9", "AR", "https://y")
        val later = Station("Mitre", "790", "Radio Mitre", "AR")
        val kept = MutableList<Station?>(12) { null }.also { Bands.fm2Before.forEachIndexed { i, s -> it[i] = s }; it[2] = mine; it[9] = later }
        val out = Bands.fm2Renew(kept)
        assertEquals(Bands.defaults.getValue("FM2"), out.take(8))
        assertEquals(mine, out[8]); assertEquals(later, out[9]); assertNull(out[10])
        assertEquals(listOf("CRo D-dur", "WFMT Chicago", "WSM 650", "Boot Liquor", "1.FM Country", "Radio BOB!", "ROKS Classic", "Left Coast"),
            Bands.defaults.getValue("FM2").map { it.name })
        assertEquals("Urbana", Bands.renewed(Station("Con Vos", "89.9", "Con Vos", "AR", "https://x/old"))?.name)   // the old one's own replacement
        assertTrue(Bands.defaults.getValue("FM2").all { it.name.length <= 12 })                     // whole on the display
        // 0.1.71: 0.1.70's two longer names
        val v170 = Bands.defaults.getValue("FM2").toMutableList<Station?>().also { it[2] = it[2]!!.copy(name = "WSM Nashville"); it[7] = it[7]!!.copy(name = "Left Coast 70s") }
        assertEquals(Bands.defaults.getValue("FM2"), Bands.fm2Names(v170))
    }

    // 0.1.57: Radio Browser's own list of its servers (nl1 and at1 are gone), only its own names
    @Test fun `the servers come from Radio Browser's list`() {
        val t = """[{"ip":"91.98.4.78","name":"de1.api.radio-browser.info"},{"ip":"2a01::1","name":"de1.api.radio-browser.info"},
            {"name":"FI1.api.radio-browser.info"},{"name":"evil.example.com"},{"name":""}]"""
        assertEquals(listOf("de1.api.radio-browser.info", "fi1.api.radio-browser.info"), RadioBrowser.servers(t))
        assertEquals(emptyList<String>(), RadioBrowser.servers("not json"))
    }

    // 0.1.57: Naim Radio's FLAC is "OGG 160" in Radio Browser: its address says FLAC, and it wins over the AAC 320
    @Test fun `a FLAC stream is known by its address`() {
        assertEquals("FLAC", RadioBrowser.codecOf("OGG", "https://mscp3.live-streams.nl:8362/flac.flac", "Naim Radio"))
        assertEquals("FLAC", RadioBrowser.codecOf("", "http://stream.radioparadise.com/rock-flac", "RP"))
        assertEquals("OGG", RadioBrowser.codecOf("OGG", "http://x/vorbis.ogg", "Jazz"))
        assertEquals("MP3", RadioBrowser.codecOf("MP3", "http://x/flac.mp3", "x"))
        val found = RadioBrowser.best(RadioBrowser.parse("""[
            {"name":"Naim Radio [320k aac]","url_resolved":"https://mscp3.live-streams.nl:8362/high.aac","codec":"AAC","bitrate":320},
            {"name":"Naim Radio","url_resolved":"https://mscp3.live-streams.nl:8362/flac.flac","codec":"OGG","bitrate":160}]"""))
        assertEquals("https://mscp3.live-streams.nl:8362/flac.flac", found[0].url)
    }

    // 0.1.57: Radio Paradise's FLAC mixes and the song its page says
    @Test fun `Radio Paradise's FLAC mixes and their song`() {
        assertEquals(0, RadioBrowser.rpChannel("http://stream.radioparadise.com/flac"))
        assertEquals(1, RadioBrowser.rpChannel("http://stream.radioparadise.com/mellow-flac"))
        assertEquals(2, RadioBrowser.rpChannel("https://stream.radioparadise.com/rock-flac"))
        assertEquals(3, RadioBrowser.rpChannel("http://stream.radioparadise.com/global-flac"))
        assertEquals(-1, RadioBrowser.rpChannel("http://stream.radioparadise.com/aac-320"))
        assertEquals(-1, RadioBrowser.rpChannel("http://radioparadise.com.evil.net/flac"))
        assertEquals("Nine Inch Nails - Down In It", RadioBrowser.rpSong("""{"time":129,"artist":"Nine Inch Nails","title":" Down  In It","album":"x"}"""))
        assertEquals(null, RadioBrowser.rpSong("""{"artist":"","title":"x"}"""))
    }

    // 0.1.79 (as deck-90 7.10.51)
    @Test fun `the own address of a station is kept, not one StreamTheWorld server or an address with a token`() {
        val found = RadioBrowser.parse("""[
          {"name":"FM ASPEN","url":"http://playerservices.streamtheworld.com/api/livestream-redirect/ASPENAAC","url_resolved":"http://24503.live.streamtheworld.com/ASPENAAC.aac","codec":"AAC","bitrate":64},
          {"name":"80s80s Radio","url":"http://streams.80s80s.de/web/mp3-192/play.m3u","url_resolved":"http://regiocast.streamabc.net/regc-80s80smweb2517500-mp3-192-1672667?sABC=6o21%230%23&amsparams=playerid:","codec":"MP3","bitrate":192}]""")
        assertEquals(listOf("http://playerservices.streamtheworld.com/api/livestream-redirect/ASPENAAC", "http://regiocast.streamabc.net/regc-80s80smweb2517500-mp3-192-1672667"), found.map { it.url })
        assertEquals("https://playerservices.streamtheworld.com/api/livestream-redirect/ASPENAAC.aac", RadioBrowser.stable("http://24503.live.streamtheworld.com/ASPENAAC.aac"))
        assertEquals("http://stream.srg-ssr.ch/m/rsj/aacp_96", RadioBrowser.stable("http://stream.srg-ssr.ch/m/rsj/aacp_96"))
    }

    @Test fun `ads, the site of a station and its slogans are not songs, the songs are`() {
        for ((t, st) in listOf("AD 4" to "Absolute Radio 80s", "STOP ADBREAK 1" to "Absolute Radio 80s", "Radio Swiss Jazz - www.radioswissjazz.ch" to "Swiss Jazz",
                "www.radioswissclassic.ch" to "SwissClassic", "Intense Radio - We love Dance" to "Intense", "80s80s Digital Web" to "80s80s",
                "Du hörst HIT RADIO FFH" to "HIT RADIO FFH", "Aspen" to "Aspen", "" to "Aspen"))
            assertTrue(t, RadioBrowser.notSong(t, st))
        for ((t, st) in listOf("AC/DC - Back In Black" to "Aspen", "will.i.am - Scream & Shout" to "Metro", "Metro Station - Shake It" to "Metro",
                "Kiss - I Was Made For Lovin' You" to "Kiss FM", "Queen - Radio Ga Ga" to "80s80s", "Commodores - Easy" to "La 100", "Soda Stereo - Ella usó mi cabeza como un revólver" to null))
            assertFalse(t, RadioBrowser.notSong(t, st))
    }
}

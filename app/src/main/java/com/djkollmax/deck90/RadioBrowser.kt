package com.djkollmax.deck90

import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.text.Normalizer

// A station's stream address from Radio Browser (radio-browser.info: free, no key), as Deck 90 on the PC finds it
// (electron/main.js radioBrowser, src/core/radio.js radioBest): the host that answered last is asked first, 7 s
// each; of the answers with the same name, the best quality first (FLAC, then Opus/AAC, then MP3, by bitrate)
data class Found(val name: String, val url: String, val codec: String, val bitrate: Int, val cc: String = "", val place: String = "", val clicks: Int = 0, val hls: Boolean = false) {
    fun toJson(): org.json.JSONObject = org.json.JSONObject().put("name", name).put("url", url).put("codec", codec)
        .put("bitrate", bitrate).put("cc", cc).put("place", place)
    fun station(): Station = Station(name, "", name.take(60), cc, url)
}

object RadioBrowser {
    // 0.1.57: its servers change (nl1 and at1 are gone): its own list (all.api…/json/servers), asked once a day, first;
    // then the ones known to be there
    private val known = listOf("de1", "de2", "all").map { "https://$it.api.radio-browser.info" }
    @Volatile var hosts = known; private set
    @Volatile private var listAt = 0L
    @Volatile private var good = 0
    fun servers(text: String): List<String> {
        val a = runCatching { JSONArray(text) }.getOrNull() ?: return emptyList()
        return (0 until a.length()).mapNotNull { a.optJSONObject(it)?.optString("name")?.lowercase() }
            .filter { Regex("^[a-z0-9-]+\\.api\\.radio-browser\\.info$").matches(it) }.distinct()
    }
    private fun refreshHosts() {
        if (System.currentTimeMillis() - listAt < 86_400_000L) return
        listAt = System.currentTimeMillis()
        runCatching {
            val c = URL("https://all.api.radio-browser.info/json/servers").openConnection() as HttpURLConnection
            c.connectTimeout = 5000; c.readTimeout = 5000
            c.setRequestProperty("User-Agent", "Deck90-Android/" + BuildConfigInfo.version)
            val names = servers(c.inputStream.bufferedReader().use { it.readText() })
            if (names.isNotEmpty()) { hosts = (names.map { "https://$it" } + known).distinct(); good = 0 }
        }
    }
    private val worth = mapOf("FLAC" to 20.0, "OPUS" to 1.7, "AAC+" to 1.6, "AAC" to 1.5, "OGG" to 1.3, "MP3" to 1.0)

    fun score(codec: String, kbps: Int) = (if (kbps > 0) kbps else 64) * (worth[codec.uppercase()] ?: 1.0)

    // a name without what only tells its quality ("Jazz 128k AAC" and "Jazz FLAC" are the same station)
    fun base(n: String): String = Normalizer.normalize(n.lowercase(), Normalizer.Form.NFD).replace(Regex("\\p{Mn}+"), "")
        .replace(Regex("\\b(\\d+\\s*k(bps)?|aac\\+?|mp3|flac|ogg|opus|hq|hd|hi-?fi|lossless|stream|low|high|quality)\\b"), "")
        .replace(Regex("[^a-z0-9]+"), "")

    // 0.1.26: a memory looked up by name is that station: every word searched is a word of the name found ("Radio 10"
    // found "La Radio 104.7" of Chaco and played it; radio, FM, AM and the articles don't count), or the search is some
    // of its words written together ("AM750" is "AM 750"). As deck-90's radioFits
    private fun tokens(s: String) = Normalizer.normalize(s.lowercase(), Normalizer.Form.NFD).replace(Regex("\\p{Mn}+"), "")
        .split(Regex("[^a-z0-9]+")).filter { it.isNotEmpty() }
    private val small = setOf("radio", "fm", "am", "the", "la", "el", "los", "las", "de", "del")
    fun fits(q: String, name: String): Boolean {
        val ws = tokens(q).filter { it !in small }; if (ws.isEmpty()) return true
        val nw = tokens(name)
        if (ws.all { it in nw }) return true
        val glued = tokens(q).joinToString("")
        for (i in nw.indices) { var run = ""; for (j in i until nw.size) { run += nw[j]; if (run == glued) return true; if (run.length >= glued.length) break } }
        return false
    }

    // an address of an HLS station (it goes to the player as such)
    fun isHls(url: String) = Regex("\\.m3u8(\\?|$)", RegexOption.IGNORE_CASE).containsMatchIn(url)

    fun best(found: List<Found>): List<Found> {
        if (found.isEmpty()) return found
        val first = base(found[0].name)
        val (same, rest) = found.partition { base(it.name) == first }
        return same.sortedByDescending { score(it.codec, it.bitrate) } + rest
    }

    // 0.1.79 (as deck-90 7.10.51): the address kept is the station's own. Radio Browser's url_resolved is where the
    // station sent its checker the day it checked: one of StreamTheWorld's servers, which come and go (Aspen failed
    // for days at 24503.live…), or an address with that listener's token (80s80s' ?sABC=…). url_resolved only for a
    // playlist the player can't open (.pls, .m3u); an address kept from before is made lasting the same way
    private val STW = Regex("^https?://\\d+\\.live\\.streamtheworld\\.com(?::\\d+)?/([A-Za-z0-9_]+?)(?:_SC)?(\\.(?:aac|mp3))?(?:[?#].*)?$", RegexOption.IGNORE_CASE)
    private val ABC = Regex("^(https?://[^/?#]*streamabc\\.net/[^?#]+)\\?.*\\bsABC=", RegexOption.IGNORE_CASE)
    fun stable(u: String): String {
        STW.find(u)?.let { return "https://playerservices.streamtheworld.com/api/livestream-redirect/" + it.groupValues[1] + it.groupValues[2] }
        ABC.find(u)?.let { return it.groupValues[1] }
        return u
    }
    fun addr(url: String, resolved: String): String {
        val list = Regex("\\.(pls|m3u|asx|xspf)(\\?|$)", RegexOption.IGNORE_CASE).containsMatchIn(url) && !Regex("\\.m3u8(\\?|$)", RegexOption.IGNORE_CASE).containsMatchIn(url)
        return stable(if (url.isEmpty() || list && resolved.isNotEmpty()) resolved else url)
    }

    // 0.1.79 (as deck-90 7.10.51): what a station sends between its songs isn't a song: its name, an ad's mark ("AD 4",
    // "STOP ADBREAK 1"), its site ("Radio Swiss Jazz - www.radioswissjazz.ch"), a slogan under its name ("Intense Radio -
    // We love Dance", "80s80s Digital Web"), "you're listening to…" ("Du hörst HIT RADIO FFH"). They showed as the song
    // and went to Last.fm. Kiss FM playing Kiss stays a song
    private fun bare(s: String?): String = java.text.Normalizer.normalize((s ?: "").lowercase(), java.text.Normalizer.Form.NFD)
        .replace(Regex("\\p{M}+"), "").replace(Regex("\\b(radio|fm|am|the|la|el)\\b"), "").replace(Regex("[^a-z0-9]"), "")
    private val AD = Regex("^(stop\\s*)?ad\\s*-?\\s*break\\b|^ads?\\b\\s*\\d*\\s*$|^advert|^commercials?\\b|^(publicidad|tanda|comerciales)\\b|^spot\\s*\\d*\\s*$", RegexOption.IGNORE_CASE)
    private val HEAR = Regex("^(du h(ö|oe|o)rst|you('| a)?re listening|now on air|est[aá]s escuchando|escuch[aá]s)\\b", RegexOption.IGNORE_CASE)
    private val SITE = Regex("^(https?://|www\\.)\\S+$", RegexOption.IGNORE_CASE)
    private val DOMAIN = Regex("^[a-z0-9-]{2,}(\\.[a-z0-9-]{2,})*\\.(com|net|org|info|radio|live|online|stream|fm|de|ch|at|ar|uy|cl|mx|br|es|it|fr|nl|be|uk|co\\.uk|us|ca|au)(/\\S*)?$", RegexOption.IGNORE_CASE)
    fun notSong(said: String, station: String?): Boolean {
        val t = said.trim(); if (t.isEmpty()) return true
        val name = bare(station); val b = bare(t)
        if (b.isEmpty() || name.isNotEmpty() && b == name) return true
        if (AD.containsMatchIn(t) || HEAR.containsMatchIn(t)) return true
        val parts = t.split(Regex("\\s+[-–—|]\\s+")).map { it.trim() }
        if (parts.any { SITE.matches(it) || DOMAIN.matches(it) }) return true
        val head = parts[0]
        return name.length >= 3 && (if (parts.size > 1) bare(head) == name && (Regex("\\b(radio|fm)\\b", RegexOption.IGNORE_CASE).containsMatchIn(head) ||
            head.equals((station ?: "").trim(), ignoreCase = true)) else b.startsWith(name))
    }

    // 0.1.57: a FLAC stream Radio Browser calls OGG (Naim Radio's flac.flac): its address or its name says so
    fun codecOf(codec: String, url: String, name: String): String =
        if (Regex("^(OGG|UNKNOWN|)$", RegexOption.IGNORE_CASE).matches(codec) &&
            (Regex("[./-]flac(\\?|/?$)", RegexOption.IGNORE_CASE).containsMatchIn(url) || Regex("\\bflac\\b", RegexOption.IGNORE_CASE).containsMatchIn(name))) "FLAC" else codec

    fun parse(text: String): List<Found> {
        val a = JSONArray(text)
        return (0 until a.length()).mapNotNull { i ->
            val o = a.optJSONObject(i) ?: return@mapNotNull null
            val url = addr(o.optString("url"), o.optString("url_resolved"))
            val name = o.optString("name").trim()
            val codec = codecOf(o.optString("codec"), url, name)
            // what the player can't play: video, TV. 0.1.26: HLS (playlists of short pieces) plays now
            val unplayable = Regex("H\\.?26[45]|VIDEO|MP4V", RegexOption.IGNORE_CASE).containsMatchIn(codec) ||
                Regex("\\b(720p|1080p|tv)\\b", RegexOption.IGNORE_CASE).containsMatchIn(name)
            if (name.isEmpty() || unplayable || !Regex("^https?://", RegexOption.IGNORE_CASE).containsMatchIn(url) || url.length >= 600) null
            else Found(name.take(80), url, codec.take(12), o.optInt("bitrate", 0),
                o.optString("countrycode").takeIf { Regex("^[A-Z]{2}$").matches(it) } ?: "", o.optString("state").trim().take(40),
                o.optInt("clickcount", 0), o.optInt("hls", 0) == 1)
        }
    }

    // 0.1.57: Radio Paradise's FLAC mixes (their channel: 0 main, 1 mellow, 2 rock, 3 global; -1 not one of them) and the
    // song its page says plays on one, "Artist - Song" (as deck-90's radioproxy.js rpChannel)
    fun rpChannel(url: String): Int {
        val u = runCatching { java.net.URI(url) }.getOrNull() ?: return -1
        if (!Regex("(^|\\.)radioparadise\\.com$", RegexOption.IGNORE_CASE).containsMatchIn(u.host ?: "")) return -1
        val m = Regex("^/(?:(mellow|rock|global|world)-)?flac(?:$|[/?.-])", RegexOption.IGNORE_CASE).find(u.path ?: "") ?: return -1
        return when (m.groupValues[1].lowercase()) { "mellow" -> 1; "rock" -> 2; "global", "world" -> 3; else -> 0 }
    }
    fun rpSong(json: String): String? {
        val o = runCatching { org.json.JSONObject(json) }.getOrNull() ?: return null
        val t = listOf(o.optString("artist"), o.optString("title")).map { it.replace(Regex("\\s+"), " ").trim() }.filter { it.isNotEmpty() }
        return if (t.size == 2) t.joinToString(" - ").take(200) else null
    }
    fun rpNow(chan: Int): String? {
        val c = URL("https://api.radioparadise.com/api/now_playing?chan=$chan").openConnection() as HttpURLConnection
        c.connectTimeout = 7000; c.readTimeout = 7000
        c.setRequestProperty("User-Agent", "Deck90-Android/" + BuildConfigInfo.version)
        return rpSong(c.inputStream.bufferedReader().use { it.readText() })
    }

    // blocking: called from the player's loading thread (ResolvingDataSource) or a coroutine
    fun find(q: String, cc: String): List<Found> = best(ask("name=" + URLEncoder.encode(q.take(60), "UTF-8") +
        (if (Regex("^[A-Z]{2}$").matches(cc)) "&countrycode=$cc" else "") + "&hidebroken=true&order=clickcount&reverse=true&limit=10"))

    // any station in the world, by name and/or country, the most heard first, 60 at most (the PC's radio-search)
    fun search(q: String, cc: String): List<Found> {
        val name = q.trim().take(60); val country = cc.takeIf { Regex("^[A-Z]{2}$").matches(it) } ?: ""
        if (name.isEmpty() && country.isEmpty()) return emptyList()
        return ask((if (name.isNotEmpty()) "name=" + URLEncoder.encode(name, "UTF-8") + "&" else "") +
            (if (country.isNotEmpty()) "countrycode=$country&" else "") + "hidebroken=true&order=clickcount&reverse=true&limit=60")
    }

    // the stations near a place: those Radio Browser knows within 40 km, and those whose region or name says the
    // town (most stations have no coordinates, only a region): together, the most heard first, each name once
    fun near(lat: Double, lon: Double, town: String, cc: String): List<Found> {
        val country = cc.takeIf { Regex("^[A-Z]{2}$").matches(it) }?.let { "countrycode=$it&" } ?: ""
        val tail = "hidebroken=true&order=clickcount&reverse=true&limit=60"
        val asks = mutableListOf("geo_lat=${"%.3f".format(java.util.Locale.ROOT, lat)}&geo_long=${"%.3f".format(java.util.Locale.ROOT, lon)}&geo_distance=40000&$tail")
        val t = town.trim().take(40)
        if (t.isNotEmpty()) {
            val q = URLEncoder.encode(t, "UTF-8")
            asks += "state=$q&$country$tail"; asks += "name=$q&$country$tail"
        }
        return merge(asks.map { q -> runCatching { ask(q) }.getOrDefault(emptyList()) })
    }

    // several answers as one list: the most heard first, a station (by its name without what it says of its
    // quality) once, the best of its streams kept
    fun merge(lists: List<List<Found>>): List<Found> {
        val byName = LinkedHashMap<String, Found>()
        for (f in lists.flatten()) {
            val k = base(f.name).lowercase()
            val was = byName[k]
            if (was == null || score(f.codec, f.bitrate) > score(was.codec, was.bitrate)) byName[k] = f.copy(clicks = maxOf(f.clicks, was?.clicks ?: 0))
        }
        return byName.values.sortedByDescending { it.clicks }.take(60)
    }

    private fun ask(query: String): List<Found> {
        refreshHosts()
        val hosts = hosts
        var last: Exception? = null
        for (i in hosts.indices) {
            val k = (good + i) % hosts.size
            try {
                val c = URL(hosts[k] + "/json/stations/search?" + query).openConnection() as HttpURLConnection
                c.connectTimeout = 7000; c.readTimeout = 7000
                c.setRequestProperty("User-Agent", "Deck90-Android/" + BuildConfigInfo.version)
                val text = c.inputStream.bufferedReader().use { it.readText() }
                good = k
                return parse(text)
            } catch (e: Exception) { last = e }
        }
        throw last ?: IllegalStateException("sin respuesta")
    }
}

// the app's version for the User-Agent, set by the service when it starts
object BuildConfigInfo { @Volatile var version = "0" }

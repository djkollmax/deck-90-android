package com.djkollmax.deck90

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.text.Normalizer

// ═══════════════════════════════════════
//  0.1.66: THE RADIO'S COVERS. A station only says "Artist - Song" (ICY, or Radio Paradise's page); the cover of that
//  song's record comes from Apple's iTunes Search (free, no key, no sign-in), its picture at 600 px. It shows in the
//  face (the cover beside the song, the light of its colour, the big cover on a touch), in the notification, on the
//  lock screen and in Android Auto (RadioService's ArtPlayer, through ArtProvider's web/). A result counts only when
//  its artist and its song are the two halves of what the station said (either way round: stations swap them), and a
//  live take, a karaoke or a remix only when the station said so. Each song asked once (200 kept)
// ═══════════════════════════════════════
data class Cover(val url: String, val artist: String, val title: String, val album: String, val year: String) {
    fun json(): JSONObject = JSONObject().put("url", url).put("artist", artist).put("title", title).put("album", album).put("year", year)
}

object Covers {
    // 0.1.72: COPIAR's text (the face's songClean and songQueryPaint, in face.js): "artist song" as Spotify's search
    // takes it best, without "(Remastered)", "[Live]", " - 2009 Remaster" or "feat. …"
    fun clean(x: String): String = x.replace(Regex("[(\\[][^)\\]]*[)\\]]"), " ")
        .replace(Regex("\\s+-\\s+(\\d{4}\\s+)?(remaster|remastered|re-?master|mono|stereo|single|radio edit|version)\\b.*$", RegexOption.IGNORE_CASE), "")
        .replace(Regex("\\s+(feat|ft|featuring)\\.?\\s.*$", RegexOption.IGNORE_CASE), "").replace(Regex("\\s+"), " ").trim()
    fun query(artist: String, title: String): String = listOf(clean(artist), clean(title)).filter { it.isNotEmpty() }.joinToString(" ")
    fun query(cover: Cover?, said: String): String {
        if (cover != null) return query(cover.artist, cover.title)
        val m = Regex("^(.+?)\\s+[-–—]\\s+(.+)$").find(said.trim()) ?: return clean(said)
        return query(m.groupValues[1], m.groupValues[2])
    }

    private val cache = object : LinkedHashMap<String, Cover?>(64, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Cover?>?) = size > 200
    }

    // a name to compare: no accents, no "(Remastered)" or "[Live]", no "feat. …", letters and numbers only
    fun norm(s: String): String = Normalizer.normalize(s.lowercase(), Normalizer.Form.NFD).replace(Regex("\\p{Mn}+"), "")
        .replace(Regex("[(\\[][^)\\]]*[)\\]]"), " ").replace(Regex("\\b(feat|ft|featuring)\\b.*$"), " ")
        .replace("&", " y ").replace(Regex("[^a-z0-9]+"), " ").trim()
    private fun words(s: String) = s.split(' ').filter { it.isNotEmpty() }
    // the shorter's words all in the longer
    private fun within(x: String, y: String): Boolean {
        val (a, b) = if (words(x).size <= words(y).size) x to y else y to x
        val wb = words(b).toSet(); val wa = words(a)
        return wa.isNotEmpty() && wa.all { it in wb }
    }
    private val ODD = Regex("\\b(live|en vivo|ao vivo|en directo|karaoke|remix|remixed|rework|extended|club mix|dub mix|demo|acoustic|acustico|unplugged|instrumental|tribute|cover|version karaoke|8 bit)\\b", RegexOption.IGNORE_CASE)

    // the best of iTunes' answers for "a - b" (or "b - a"); null when none is that song
    fun pick(json: String, a: String, b: String, said: String): Cover? {
        val list = runCatching { JSONObject(json).optJSONArray("results") }.getOrNull() ?: return null
        val na = norm(a); val nb = norm(b); val odd = ODD.containsMatchIn(said)
        var best: Cover? = null; var top = Int.MIN_VALUE; var topYear = ""
        for (i in 0 until list.length()) {
            val r = list.optJSONObject(i) ?: continue
            val art = r.optString("artworkUrl100"); if (art.isEmpty()) continue
            val ar = norm(r.optString("artistName")); val tr = norm(r.optString("trackName"))
            if (ar.isEmpty() || tr.isEmpty()) continue
            fun fits(artist: String, song: String) = artist.isNotEmpty() && song.isNotEmpty() && within(ar, artist) &&
                (tr == song || tr.startsWith("$song ") || song.startsWith("$tr ") || within(tr, song) && words(tr).size >= 2)
            if (!fits(na, nb) && !fits(nb, na)) continue
            var score = 0
            if (tr == nb || tr == na) score += 3
            if (ar == na || ar == nb) score += 2
            val extra = r.optString("trackName") + " " + r.optString("collectionName")
            if (ODD.containsMatchIn(extra)) score += if (odd) 2 else -5     // live when the station said live, studio otherwise
            if (Regex("\\b(greatest hits|grandes exitos|best of|lo mejor|hits)\\b", RegexOption.IGNORE_CASE).containsMatchIn(r.optString("collectionName"))) score -= 1
            val year = r.optString("releaseDate").take(4)
            if (score > top || score == top && year.isNotEmpty() && year < topYear) {   // a tie: the oldest, the record it came out on
                top = score; topYear = year
                best = Cover(art.replace(Regex("/\\d+x\\d+bb\\."), "/600x600bb."), r.optString("artistName"), r.optString("trackName"),
                    r.optString("collectionName"), year)
            }
        }
        return best
    }

    // blocking: what's asked; replaced in the tests
    @Volatile var fetch: (String) -> String? = { url ->
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 6000; c.readTimeout = 8000
        c.setRequestProperty("User-Agent", "Deck90-Android/" + BuildConfigInfo.version)
        try { if (c.responseCode == 200) c.inputStream.bufferedReader().use { it.readText() } else null } finally { c.disconnect() }
    }

    // what's asked: both halves without brackets; and, when a half names several artists, only the first of them
    fun terms(a: String, b: String): Pair<String, String> {
        fun clean(s: String) = s.replace(Regex("[(\\[][^)\\]]*[)\\]]"), " ").replace(Regex("\\s+"), " ").trim()
        fun first(s: String) = clean(s).split(Regex("\\s*(?:/|;|\\s&\\s|\\s(?:feat|ft|featuring)\\.?\\s)\\s*", RegexOption.IGNORE_CASE))[0]
        val t0 = (clean(a) + " " + clean(b)).take(120); val t1 = (first(a) + " " + first(b)).take(120)
        return t0 to (if (t1 != t0) t1 else "")
    }

    // the cover of what a station says now (its country's store first, then the US one); null: none, or not a song
    fun find(said: String, cc: String): Cover? {
        val (a, b) = Scrobbler.split(said) ?: return null
        val key = norm(said)
        synchronized(cache) { if (cache.containsKey(key)) return cache[key] }
        val (t0, t1) = terms(a, b)
        val cs = listOf(cc.uppercase().takeIf { Regex("^[A-Z]{2}$").matches(it) }, "US").filterNotNull().distinct()
        var found: Cover? = null; var asked = false
        // the whole names in the station's store, then in the US one; then the first artist alone ("A/B", "A & B", "A feat. B")
        for ((term, country) in listOf(t0 to cs.getOrNull(0), t0 to cs.getOrNull(1), t1 to cs.getOrNull(0))) {
            if (term.isEmpty() || country == null) continue
            val text = runCatching { fetch("https://itunes.apple.com/search?term=" + URLEncoder.encode(term, "UTF-8") + "&entity=song&limit=15&country=$country") }.getOrNull() ?: continue
            asked = true
            found = pick(text, a, b, said); if (found != null) break
        }
        if (asked) synchronized(cache) { cache[key] = found }        // no answer at all (offline): asked again next time
        return found
    }
    internal fun clearForTest() = synchronized(cache) { cache.clear() }
}

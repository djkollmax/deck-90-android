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
    private val ODD = Regex("\\b(live|en vivo|ao vivo|karaoke|remix|instrumental|tribute|cover|version karaoke|8 bit)\\b", RegexOption.IGNORE_CASE)

    // the best of iTunes' answers for "a - b" (or "b - a"); null when none is that song
    fun pick(json: String, a: String, b: String, said: String): Cover? {
        val list = runCatching { JSONObject(json).optJSONArray("results") }.getOrNull() ?: return null
        val na = norm(a); val nb = norm(b); val odd = ODD.containsMatchIn(said)
        var best: Cover? = null; var top = Int.MIN_VALUE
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
            if (score > top) {
                top = score
                best = Cover(art.replace(Regex("/\\d+x\\d+bb\\."), "/600x600bb."), r.optString("artistName"), r.optString("trackName"),
                    r.optString("collectionName"), r.optString("releaseDate").take(4))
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

    // the cover of what a station says now (its country's store first, then the US one); null: none, or not a song
    fun find(said: String, cc: String): Cover? {
        val (a, b) = Scrobbler.split(said) ?: return null
        val key = norm(said)
        synchronized(cache) { if (cache.containsKey(key)) return cache[key] }
        val term = URLEncoder.encode((a + " " + b).replace(Regex("[(\\[][^)\\]]*[)\\]]"), " ").take(120), "UTF-8")
        var found: Cover? = null; var asked = false
        for (country in listOf(cc.uppercase().takeIf { Regex("^[A-Z]{2}$").matches(it) }, "US").filterNotNull().distinct()) {
            val text = runCatching { fetch("https://itunes.apple.com/search?term=$term&entity=song&limit=15&country=$country") }.getOrNull() ?: continue
            asked = true
            found = pick(text, a, b, said); if (found != null) break
        }
        if (asked) synchronized(cache) { cache[key] = found }        // no answer at all (offline): asked again next time
        return found
    }
    internal fun clearForTest() = synchronized(cache) { cache.clear() }
}

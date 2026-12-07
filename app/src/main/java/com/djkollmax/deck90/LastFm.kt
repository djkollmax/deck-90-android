package com.djkollmax.deck90

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.security.MessageDigest
import java.util.concurrent.Executors

// ═══════════════════════════════════════
//  0.1.29: LAST.FM, as on the PC (deck-90's electron/lastfm.js and src/ui/app/lastfm.js): what Deck 90 plays (the
//  radio, the CD, USB, SERVER, TEL; not AUX, whose apps scrobble on their own) on the person's Last.fm profile: "now
//  playing" once a song has played 5 s, a scrobble when it ends having been heard half of it or 4 minutes (a radio's
//  song, whose length nobody says: 90 s).
//  Last.fm wants an API account of the person's own (an API key and its secret, free at last.fm/api/account/create):
//  typed (or pasted) in MENÚ → LAST.FM and kept in the app's own storage, never in the code. Signing in is Last.fm's
//  desktop flow: a token, the person allows Deck 90 on last.fm in the browser, and the session key that follows is
//  what's kept; no Last.fm password passes through Deck 90. Scrobbles that can't go (no internet) wait and go with
//  the next one.
// ═══════════════════════════════════════
object LastFm {
    private const val API = "https://ws.audioscrobbler.com/2.0/"
    private val HEX32 = Regex("^[0-9a-fA-F]{32}$")
    private var prefs: SharedPreferences? = null
    private val io = Executors.newSingleThreadExecutor()
    private var cfg = JSONObject()

    data class Track(val artist: String, val title: String, val album: String = "", val dur: Int = 0, val at: Long = 0)

    fun load(context: Context) {
        if (prefs != null) return
        val p = context.getSharedPreferences("deck90", Context.MODE_PRIVATE); prefs = p
        cfg = runCatching { JSONObject(p.getString("lastfm", "{}") ?: "{}") }.getOrDefault(JSONObject())
        if (cfg.optJSONArray("queue") == null) cfg.put("queue", JSONArray())
    }
    @Synchronized private fun save() { prefs?.edit()?.putString("lastfm", cfg.toString())?.apply() }
    private fun s(k: String) = cfg.optString(k, "")
    val signedIn get() = s("session").isNotEmpty()

    @Synchronized fun status(): JSONObject = JSONObject().put("hasKey", s("key").isNotEmpty() && s("secret").isNotEmpty())
        .put("signedIn", signedIn).put("user", s("user")).put("waiting", s("token").isNotEmpty())
        .put("sent", cfg.optInt("sent", 0)).put("queued", cfg.optJSONArray("queue")?.length() ?: 0)

    // the signature Last.fm asks: md5 of every name and value in order, then the secret
    internal fun sign(p: Map<String, String>, secret: String): String =
        MessageDigest.getInstance("MD5").digest((p.toSortedMap().entries.joinToString("") { it.key + it.value } + secret).toByteArray(Charsets.UTF_8))
            .joinToString("") { "%02x".format(it) }

    class LfmError(val code: Int, message: String) : Exception(message)

    // a call, signed; blocking (the callers are off the main thread)
    private fun call(method: String, params: Map<String, String>, post: Boolean, signed: Boolean = true): JSONObject {
        val p = LinkedHashMap<String, String>(); p["method"] = method; p["api_key"] = s("key")
        params.forEach { (k, v) -> if (v.isNotEmpty()) p[k] = v }
        if (signed) p["api_sig"] = sign(p, s("secret"))
        p["format"] = "json"
        val body = p.entries.joinToString("&") { URLEncoder.encode(it.key, "UTF-8") + "=" + URLEncoder.encode(it.value, "UTF-8") }
        val c = URL(if (post) API else "$API?$body").openConnection() as HttpURLConnection
        c.connectTimeout = 10_000; c.readTimeout = 15_000
        c.setRequestProperty("User-Agent", "Deck90-Android/" + BuildConfigInfo.version)
        try {
            if (post) { c.requestMethod = "POST"; c.doOutput = true; c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded"); c.outputStream.use { it.write(body.toByteArray()) } }
            val code = c.responseCode
            val text = (if (code < 400) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
            val j = runCatching { JSONObject(text) }.getOrDefault(JSONObject())
            if (j.has("error")) throw LfmError(j.optInt("error"), j.optString("message", "error"))
            if (code >= 400) throw LfmError(0, "HTTP $code")
            return j
        } finally { c.disconnect() }
    }
    // the session gone at Last.fm's end (revoked, a key that changed): signed out
    @Synchronized private fun lost(e: Throwable) { if (e is LfmError && e.code in setOf(4, 9, 10, 26)) { cfg.remove("session"); save() } }

    // the person's key and secret kept, then a token: the page where they allow Deck 90 (null and why when not)
    fun begin(key: String, secret: String): Pair<String?, String> {
        val k = key.trim(); val sc = secret.trim()
        if (k.isNotEmpty() || sc.isNotEmpty()) {
            if (!HEX32.matches(k) || !HEX32.matches(sc)) return null to "La API key y el secret son de 32 letras y números (los da Last.fm al crear la cuenta de API)"
            synchronized(this) { if (k != s("key") || sc != s("secret")) { cfg.put("key", k).put("secret", sc); cfg.remove("session"); cfg.remove("user") }; save() }
        }
        if (s("key").isEmpty() || s("secret").isEmpty()) return null to "Falta la API key y el secret"
        return try {
            val token = call("auth.getToken", emptyMap(), post = false).optString("token")
            synchronized(this) { cfg.put("token", token); save() }
            "https://www.last.fm/api/auth/?api_key=" + URLEncoder.encode(s("key"), "UTF-8") + "&token=" + URLEncoder.encode(token, "UTF-8") to ""
        } catch (e: LfmError) { null to if (e.code == 10 || e.code == 26) "Last.fm no reconoce esa API key" else "No contesta Last.fm (" + e.message + ")" }
        catch (e: Exception) { null to "No contesta Last.fm (" + e.message + ")" }
    }
    // after allowing Deck 90 on last.fm: the session ("" when done, else why not)
    fun finish(): String {
        if (s("token").isEmpty()) return "Primero CONECTAR"
        return try {
            val r = call("auth.getSession", mapOf("token" to s("token")), post = false).getJSONObject("session")
            synchronized(this) { cfg.put("session", r.getString("key")).put("user", r.optString("name")); cfg.remove("token"); save() }
            io.submit { flush() }
            ""
        } catch (e: LfmError) { if (e.code == 14) "Todavía no autorizaste a Deck 90 en la página de Last.fm" else e.message ?: "error" }
        catch (e: Exception) { "No contesta Last.fm (" + e.message + ")" }
    }
    @Synchronized fun signOut() { cfg.remove("session"); cfg.remove("user"); cfg.remove("token"); save() }

    private fun fields(t: Track, i: Int? = null): Map<String, String> {
        val n = if (i == null) "" else "[$i]"
        return listOfNotNull("artist$n" to t.artist.take(200), "track$n" to t.title.take(200),
            if (t.album.isNotEmpty()) "album$n" to t.album.take(200) else null,
            if (t.dur in 1..35999) "duration$n" to t.dur.toString() else null,
            if (i != null) "timestamp$n" to (t.at / 1000).toString() else null).toMap()
    }
    fun nowPlaying(t: Track) {
        if (!signedIn || t.artist.isEmpty() || t.title.isEmpty()) return
        io.submit { try { call("track.updateNowPlaying", fields(t) + ("sk" to s("session")), post = true) } catch (e: Exception) { lost(e) } }
    }
    @Volatile var sentAt = 0L; private set                         // the last one sent (the face's light)
    fun scrobble(t: Track) {
        if (!signedIn || t.artist.isEmpty() || t.title.isEmpty() || t.at <= 0) return
        synchronized(this) {
            val q = cfg.getJSONArray("queue")
            q.put(JSONObject().put("artist", t.artist).put("title", t.title).put("album", t.album).put("dur", t.dur).put("at", t.at))
            while (q.length() > 1000) q.remove(0)
            save()
        }
        io.submit { flush() }
    }
    // what waits, 50 at a time; what went taken out of the queue
    private fun flush() {
        while (signedIn) {
            val batch = synchronized(this) { val q = cfg.getJSONArray("queue"); (0 until minOf(50, q.length())).map { q.getJSONObject(it) } }
            if (batch.isEmpty()) return
            val p = HashMap<String, String>(); p["sk"] = s("session")
            batch.forEachIndexed { i, o -> p.putAll(fields(Track(o.optString("artist"), o.optString("title"), o.optString("album"), o.optInt("dur"), o.optLong("at")), i)) }
            try { call("track.scrobble", p, post = true) } catch (e: Exception) { lost(e); return }
            synchronized(this) {
                val q = cfg.getJSONArray("queue"); repeat(batch.size) { if (q.length() > 0) q.remove(0) }
                cfg.put("sent", cfg.optInt("sent", 0) + batch.size); save()
            }
            sentAt = System.currentTimeMillis()
        }
    }
    // which way round a radio's "A - B" goes: Last.fm's listeners for A as the artist and B the song, and the other way
    // (some stations send "Song - Artist"); null when it can't say. Blocking
    // 0.1.60: since December 2026 Last.fm answers track.getInfo with "Pro Required" (a paid account): it isn't asked
    // again for a day, and MusicBrainz (free, no account; a question a second) counts its recordings each way instead,
    // on Last.fm's scale (× 100), as deck-90's electron/lastfm.js
    @Volatile private var proUntil = 0L
    @Volatile var mbGapMs = 1100L
    @Volatile var mbCount: (String, String) -> Int = { artist, title -> mbAsk(artist, title) }
    fun flipped(a: String, b: String): Boolean? {
        if (s("key").isNotEmpty() && System.currentTimeMillis() > proUntil) {
            fun listeners(artist: String, track: String): Long = try {
                call("track.getInfo", mapOf("artist" to artist, "track" to track, "autocorrect" to "1"), post = false, signed = false).optJSONObject("track")?.optString("listeners")?.toLongOrNull() ?: 0
            } catch (e: LfmError) { if (e.code == 6) 0 else throw e }
            try { val asIs = listeners(a, b); val flip = listeners(b, a); return flip > asIs * 3 && flip > 50 }
            catch (e: LfmError) { if (!pro(e)) return null; proUntil = System.currentTimeMillis() + 86_400_000L }
            catch (_: Exception) { return null }
        }
        return try {
            val asIs = mbCount(a, b) * 100L; Thread.sleep(mbGapMs); val flip = mbCount(b, a) * 100L
            flip > asIs * 3 && flip > 50
        } catch (_: Exception) { null }
    }
    fun pro(e: Exception) = Regex("pro required", RegexOption.IGNORE_CASE).containsMatchIn(e.message ?: "")
    private fun mbAsk(artist: String, title: String): Int {
        fun clean(t: String) = t.replace(Regex("[\"\\\\]"), " ").trim()
        val q = java.net.URLEncoder.encode("artist:\"" + clean(artist) + "\" AND recording:\"" + clean(title) + "\"", "UTF-8")
        val c = java.net.URL("https://musicbrainz.org/ws/2/recording?query=$q&limit=1&fmt=json").openConnection() as java.net.HttpURLConnection
        c.connectTimeout = 8000; c.readTimeout = 8000
        c.setRequestProperty("User-Agent", "Deck90-Android/" + BuildConfigInfo.version + " ( https://github.com/djkollmax/deck-90-android )")
        c.setRequestProperty("Accept", "application/json")
        if (c.responseCode != 200) throw java.io.IOException("HTTP " + c.responseCode)
        return JSONObject(c.inputStream.bufferedReader().use { it.readText() }).getInt("count")
    }
    fun run(task: () -> Unit) { io.submit(task) }
    internal fun resetForTest() { cfg = JSONObject().put("queue", JSONArray()); prefs = null }
}

// what's playing, followed every few seconds (RadioService): when a song has been heard enough, said and scrobbled.
// Pure (no Android), so it's tested
class Scrobbler(private val now: (LastFm.Track) -> Unit, private val scrobble: (LastFm.Track) -> Unit) {
    private var cur: LastFm.Track? = null
    private var heard = 0L
    private var told = false
    // a radio's "A - B" (or "A – B"): artist and song; anything else (the station's own name, an ad) isn't a song
    companion object {
        fun split(icy: String): Pair<String, String>? {
            val t = icy.trim()
            val m = Regex("^(.+?)\\s+[-–—]\\s+(.+)$").find(t) ?: return null
            val a = m.groupValues[1].trim(); val b = m.groupValues[2].trim()
            return if (a.length < 2 || b.length < 2) null else a to b
        }
        fun enough(dur: Int, heardMs: Long): Boolean = if (dur > 30) heardMs >= minOf(dur * 500L, 240_000L) else dur == 0 && heardMs >= 90_000
    }
    // every tick: the track playing (null: nothing, AUX, off) and how long since the last tick it played
    fun tick(t: LastFm.Track?, playedMs: Long, at: Long) {
        val same = t != null && cur != null && t.artist == cur!!.artist && t.title == cur!!.title
        if (!same) {
            cur?.let { if (enough(it.dur, heard)) scrobble(it) }
            cur = t?.copy(at = at); heard = 0; told = false
            return
        }
        heard += playedMs
        if (!told && heard >= 5_000) { told = true; now(cur!!) }
    }
}

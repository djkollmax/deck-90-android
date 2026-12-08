package com.djkollmax.deck90

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

// ═══════════════════════════════════════
//  0.1.61: LISTENBRAINZ, beside Last.fm or instead of it (as deck-90 7.10.48's electron/listenbrainz.js, and Spotless
//  2.3.0): the same songs at the same moments (the Scrobbler says when) on the person's ListenBrainz profile: "playing
//  now", then a listen. ListenBrainz (MetaBrainz's, free and open) needs no API account: the person's user token, from
//  listenbrainz.org/settings, pasted in MENÚ → LISTENBRAINZ and kept in the app's own storage, never in the code.
//  Listens that can't go (no internet) wait and go together with the next one.
// ═══════════════════════════════════════
object ListenBrainz {
    private const val API = "https://api.listenbrainz.org/1/"
    private val TOKEN = Regex("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")
    private var prefs: SharedPreferences? = null
    private val io = Executors.newSingleThreadExecutor()
    private var cfg = JSONObject().put("queue", JSONArray())

    fun load(context: Context) {
        if (prefs != null) return
        val p = context.getSharedPreferences("deck90", Context.MODE_PRIVATE); prefs = p
        cfg = runCatching { JSONObject(p.getString("listenbrainz", "{}") ?: "{}") }.getOrDefault(JSONObject())
        if (cfg.optJSONArray("queue") == null) cfg.put("queue", JSONArray())
    }
    @Synchronized private fun save() { prefs?.edit()?.putString("listenbrainz", cfg.toString())?.apply() }
    private fun s(k: String) = cfg.optString(k, "")
    val signedIn get() = s("token").isNotEmpty()

    @Synchronized fun status(): JSONObject = JSONObject().put("signedIn", signedIn).put("user", s("user"))
        .put("sent", cfg.optInt("sent", 0)).put("queued", cfg.optJSONArray("queue")?.length() ?: 0)

    class LbError(val status: Int, message: String) : Exception(message)
    // a call: its answer's status and text; replaced in the tests. Blocking (the callers are off the main thread)
    @Volatile var http: (method: String, url: String, token: String, body: String?) -> Pair<Int, String> = { method, url, token, body ->
        val c = URL(url).openConnection() as HttpURLConnection
        c.requestMethod = method; c.connectTimeout = 10_000; c.readTimeout = 15_000
        c.setRequestProperty("Authorization", "Token $token")
        c.setRequestProperty("User-Agent", "Deck90-Android/" + BuildConfigInfo.version + " ( https://github.com/djkollmax/deck-90-android )")
        if (body != null) { c.doOutput = true; c.setRequestProperty("Content-Type", "application/json"); c.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) } }
        val code = c.responseCode
        code to ((if (code < 400) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: "")
    }
    private fun call(method: String, endpoint: String, body: JSONObject? = null, token: String = s("token")): JSONObject {
        val (code, text) = http(method, API + endpoint, token, body?.toString())
        val j = runCatching { JSONObject(text) }.getOrDefault(JSONObject())
        if (code !in 200..299) throw LbError(code, j.optString("error").ifEmpty { "HTTP $code" })
        return j
    }
    // a token ListenBrainz no longer takes (the person made a new one): signed out, the listens kept for the new one
    @Synchronized private fun lost(e: Throwable) { if (e is LbError && e.status == 401) { cfg.remove("token"); save() } }

    // the person's token: ListenBrainz says whose it is; "" when connected, or what went wrong. Blocking
    fun connect(token: String): String {
        val t = token.trim()
        if (!TOKEN.matches(t)) return "El token tiene 36 letras, números y guiones (está en listenbrainz.org/settings)"
        return try {
            val r = call("GET", "validate-token", token = t)
            if (!r.optBoolean("valid") || r.optString("user_name").isEmpty()) return "ListenBrainz no reconoce ese token"
            synchronized(this) { cfg.put("token", t).put("user", r.optString("user_name").take(64)); save() }
            io.submit { flush() }
            ""
        } catch (e: LbError) { if (e.status == 401) "ListenBrainz no reconoce ese token" else "No contesta ListenBrainz (" + e.message + ")" }
        catch (e: Exception) { "No contesta ListenBrainz (" + e.message + ")" }
    }
    @Synchronized fun signOut() { cfg.remove("token"); cfg.remove("user"); save() }

    fun meta(t: LastFm.Track): JSONObject {
        val info = JSONObject().put("media_player", "Deck 90 for Android").put("submission_client", "Deck 90 for Android")
            .put("submission_client_version", BuildConfigInfo.version)
        if (t.dur in 1..35999) info.put("duration_ms", t.dur * 1000L)
        val m = JSONObject().put("artist_name", t.artist.take(200)).put("track_name", t.title.take(200))
        if (t.album.isNotEmpty()) m.put("release_name", t.album.take(200))
        return m.put("additional_info", info)
    }
    fun nowPlaying(t: LastFm.Track) {
        if (!signedIn || t.artist.isEmpty() || t.title.isEmpty()) return
        io.submit { try { call("POST", "submit-listens", JSONObject().put("listen_type", "playing_now").put("payload", JSONArray().put(JSONObject().put("track_metadata", meta(t))))) } catch (e: Exception) { lost(e) } }
    }
    @Volatile var sentAt = 0L; private set                         // the last one sent (the face's light)
    fun scrobble(t: LastFm.Track) {
        if (!signedIn || t.artist.isEmpty() || t.title.isEmpty() || t.at <= 0) return
        synchronized(this) {
            val q = cfg.getJSONArray("queue")
            q.put(JSONObject().put("listened_at", t.at / 1000).put("track_metadata", meta(t)))
            while (q.length() > 1000) q.remove(0)
            save()
        }
        io.submit { flush() }
    }
    // what waits, 100 at a time ("single" for one, "import" for more); what went taken out of the queue
    internal fun flush() {
        while (signedIn) {
            val batch = synchronized(this) { val q = cfg.getJSONArray("queue"); (0 until minOf(100, q.length())).map { q.getJSONObject(it) } }
            if (batch.isEmpty()) return
            val body = JSONObject().put("listen_type", if (batch.size == 1) "single" else "import").put("payload", JSONArray(batch))
            try { call("POST", "submit-listens", body) } catch (e: Exception) { lost(e); return }
            synchronized(this) {
                val q = cfg.getJSONArray("queue"); repeat(batch.size) { if (q.length() > 0) q.remove(0) }
                cfg.put("sent", cfg.optInt("sent", 0) + batch.size); save()
            }
            sentAt = System.currentTimeMillis()
        }
    }
    fun run(task: () -> Unit) { io.submit(task) }
    internal fun resetForTest() { cfg = JSONObject().put("queue", JSONArray()); prefs = null }
    internal fun waitForTest() { io.submit { }.get() }
}

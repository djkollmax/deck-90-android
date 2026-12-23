@file:androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)   // media3's APIs marked unstable, used knowingly

package com.djkollmax.deck90

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

// ═══════════════════════════════════════
//  0.1.40: RIP. The audio CD in the drive, track by track, to FLAC (Flac.kt) in the folder the person chose (the SD
//  card, Música, anywhere: Android's folder picker, kept): Artist/Year - Album/NN - Title.flac and cover.jpg, as the
//  music server keeps its discs. Each file carries its tags (MusicBrainz's names, as the display shows them: title,
//  artist, album, album artist, year, track and total, the release and disc ids) and the front cover, the big one.
//  The sound is read as it is on the disc (READ CD), each block tried again when it fails, then sector by sector;
//  a sector that never reads is left silent and counted, and the end says how many.
//  It runs in RipService, a foreground service with its notification, so it goes on with the screen off.
// ═══════════════════════════════════════
object Ripper {
    private const val PREFS = "rip"
    @Volatile var busy = false; private set
    @Volatile private var stop = false
    @Volatile var track = 0; private set                             // the track being read (its number on the disc)
    @Volatile var index = 0; private set                             // 1.. of total
    @Volatile var total = 0; private set
    @Volatile var percent = 0; private set                           // of the whole disc
    @Volatile var title = ""; private set
    @Volatile var result = ""; private set                           // what the end said (shown a while)
    @Volatile var resultAt = 0L; private set
    @Volatile var bad = 0; private set                               // sectors that never read
    @Volatile var verified = ""; private set                          // 0.1.44: AccurateRip's word on the last rip: ok, fail, or none
    private const val BLOCK = 75                                     // sectors a read: a second of sound

    fun folder(ctx: Context): Uri? = ctx.getSharedPreferences(PREFS, 0).getString("tree", null)?.let(Uri::parse)
        ?.takeIf { t -> ctx.contentResolver.persistedUriPermissions.any { it.uri == t && it.isWritePermission } }
    fun keep(ctx: Context, tree: Uri) {
        runCatching { ctx.contentResolver.takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION) }
        ctx.getSharedPreferences(PREFS, 0).edit().putString("tree", tree.toString()).apply()
    }
    // the folder's name as the person knows it ("Música", "SD · Música")
    fun folderName(ctx: Context): String = folder(ctx)?.let { t ->
        val id = runCatching { DocumentsContract.getTreeDocumentId(t) }.getOrDefault("")
        val (vol, path) = id.substringBefore(':') to id.substringAfter(':', "")
        (if (vol == "primary") "" else "SD · ") + path.ifEmpty { if (vol == "primary") "Memoria interna" else "SD" }
    } ?: ""

    fun cancel() { stop = true }
    fun json(): JSONObject = JSONObject().put("busy", busy).put("track", track).put("index", index).put("total", total).put("pct", percent)
        .put("title", title).put("result", if (System.currentTimeMillis() - resultAt < 20_000) result else "").put("bad", bad)
        .put("verified", verified).put("ripped", if (Cd.status == "audio" && checked.startsWith(Cd.id + "|") && Cd.id.isNotEmpty()) ripped else "")

    private fun clean(s: String): String = s.replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), " ").replace(Regex("\\s+"), " ").trim().trim('.').take(120).ifEmpty { "_" }

    // the whole disc; blocking (RipService's thread)
    fun run(ctx: Context) {
        if (busy) return
        busy = true; stop = false; bad = 0; percent = 0; result = ""; Now.changed()
        try { result = rip(ctx) } catch (e: Exception) { result = "ERROR: " + (e.message ?: e.javaClass.simpleName) }
        finally { busy = false; resultAt = System.currentTimeMillis(); track = 0; Now.changed() }
    }

    private fun artistOf(names: CdNames?) = names?.artist?.ifBlank { null } ?: "Artista desconocido"
    private fun albumOf(names: CdNames?, disc: String) = names?.album?.ifBlank { null } ?: ("CD " + disc.take(8).ifEmpty { "sin nombre" })
    private fun albumDir(names: CdNames?, disc: String) = clean(names?.year?.take(4).orEmpty().let { if (it.isNotEmpty()) "$it - " else "" } + albumOf(names, disc))
    private fun trackFile(n: Int, name: String) = clean("%02d - %s".format(n, name)) + ".flac"

    // ── 0.1.42: is the disc in the drive already ripped? Its folder in the chosen one holding a file for each track
    // ("yes"), some ("part") or none (""): looked at once a disc (and again when its names come, and after a rip),
    // off the main thread. Where it went last time is kept too, by the disc's id, in case the folder changed
    @Volatile var ripped = ""; private set
    @Volatile private var checked = ""
    fun check(ctx: Context) {
        val disc = Cd.id; val names = Cd.names
        val key = disc + "|" + names?.album + "|" + folder(ctx)
        if (disc.isEmpty() || Cd.status != "audio" || key == checked || busy) return
        checked = key
        Thread {
            ripped = runCatching {
                val tree = folder(ctx) ?: return@runCatching ""
                val cr = ctx.contentResolver; val root = DocumentsContract.getTreeDocumentId(tree)
                val a = Saf.find(cr, tree, root, clean(artistOf(names))) ?: return@runCatching ""
                val d = Saf.find(cr, tree, a, albumDir(names, disc)) ?: return@runCatching ""
                val have = Saf.names(cr, tree, d)
                val want = Cd.tracks.map { t -> trackFile(t.n, names?.titles?.get(t.n)?.first ?: "Track %02d".format(t.n)) }
                val n = want.count { w -> have.any { it.equals(w, true) } }
                if (n == want.size && n > 0) "yes" else if (n > 0) "part" else ""
            }.getOrDefault("")
            Now.changed()
        }.start()
    }
    fun rippedWhen(ctx: Context): String = ctx.getSharedPreferences(PREFS, 0).getString("disc:" + Cd.id, "") ?: ""
    fun rippedFolder(): String = clean(artistOf(Cd.names)) + "/" + albumDir(Cd.names, Cd.id)

    private fun rip(ctx: Context): String {
        val tree = folder(ctx) ?: return "ELEGÍ UNA CARPETA"
        val d = Cd.drive ?: return "NO HAY LECTORA"
        val tracks = Cd.tracks.takeIf { Cd.status == "audio" && it.isNotEmpty() } ?: return "NO HAY UN CD DE AUDIO"
        val names = Cd.names; val disc = Cd.id
        val cr = ctx.contentResolver
        val albumArtist = artistOf(names); val album = albumOf(names, disc); val year = names?.year?.take(4).orEmpty()
        val root = DocumentsContract.getTreeDocumentId(tree)
        val dir = Saf.dir(cr, tree, Saf.dir(cr, tree, root, clean(albumArtist)), albumDir(names, disc))
        val (cover, mime) = cover(names?.release.orEmpty())
        val size = cover?.let { c -> BitmapFactory.Options().apply { inJustDecodeBounds = true }.also { BitmapFactory.decodeByteArray(c, 0, c.size, it) } }
        if (cover != null) runCatching { cr.openOutputStream(Saf.file(cr, tree, dir, "cover." + (if (mime == "image/png") "png" else "jpg"), mime), "wt")?.use { it.write(cover) } }
        total = tracks.size
        val all = tracks.sumOf { it.sectors.toLong() }.coerceAtLeast(1); var done = 0L
        val tmp = File(ctx.cacheDir, "rip.frames")
        runCatching { d.speed() }                                     // 0.1.41: the drive at its fastest (it may have slowed down to play)
        // 0.1.44: AccurateRip: what the database knows of this disc, and the read offset. 0.1.45: the shift found with
        // a disc is the drive's offset plus that pressing's (a reissue can sit a few thousand samples off), so it's used
        // for that disc only; the drive's own offset is the shift two different discs agree on, kept by the drive
        val drive = runCatching { d.name() }.getOrDefault("")
        val ids = AccurateRip.ids(tracks, Cd.toc, Cd.leadout)
        title = "AccurateRip…"; Now.changed()
        val ar = AccurateRip.fetch(ids)                                // null: no answer; empty: a disc it doesn't know
        val prefs = ctx.getSharedPreferences(PREFS, 0)
        prefs.edit().remove("offset:$drive").apply()                  // 0.1.44 kept a disc's shift as the drive's
        val seen = (prefs.getString("shifts:$drive", "") ?: "").split(";").filter { it.contains(':') }
            .associate { it.substringBefore(':') to (it.substringAfter(':').toIntOrNull() ?: 0) }.toMutableMap()
        fun driveOffset(): Int? = seen.filterKeys { it != disc }.values.groupingBy { it }.eachCount().filterValues { it >= 2 }.maxByOrNull { it.value }?.key
        var offset = driveOffset() ?: 0
        var offsetHow = if (driveOffset() != null) "el de la lectora, calibrado con otros discos" else "sin calibrar (0)"
        if (ar != null && ar.any { it.isNotEmpty() }) {
            val votes = HashMap<Int, Int>()
            tracks.withIndex().filter { (i, t) -> t.sectors >= 460 && ar[i].isNotEmpty() }.take(3).forEach { (i, t) ->
                val b = ByteArray(11 * CdDrive.RAW)
                if (runCatching { d.readAudio(t.lba + 445, 11, b) }.isSuccess)
                    AccurateRip.findShift(LongArray(11 * AccurateRip.FRAME) { AccurateRip.sample(b, it * 4) }, ar[i])?.let { (sh, c) -> votes[sh] = (votes[sh] ?: 0) + c }
            }
            votes.maxByOrNull { it.value }?.let { (sh, _) ->
                offset = sh
                seen[disc] = sh
                prefs.edit().putString("shifts:$drive", seen.entries.toList().takeLast(20).joinToString(";") { it.key + ":" + it.value }).apply()
                val dOff = driveOffset()
                offsetHow = "detectado con este disco" + when { dOff == null -> ""; dOff == sh -> ", igual al de la lectora"
                    else -> "; la lectora es " + (if (dOff > 0) "+$dOff" else "$dOff") + ", este prensado está corrido " + (sh - dOff) }
            }
        }
        val audioEnd = tracks.last().lba + tracks.last().sectors

        val written = LinkedHashSet<String>()                         // 0.1.46: the files' document ids, for the refresh
        // one track, read and encoded into the frames file: its checksums, and the encoder to write its header (null:
        // cancelled). `count` adds its sectors to the progress (not when it's read a second time)
        fun once(i: Int, t: CdTrack, count: Boolean): Pair<FlacEncoder, AccurateRip.Crc>? {
            // 0.1.41: the drive reads the next second of sound while the last one is encoded (two threads, a few
            // blocks between them), a second of sound (75 sectors) a command. 0.1.44: the track's samples as they
            // are on the disc: shifted by the offset (a few sectors more, from the next track or the one before;
            // before the disc's start or past its audio, silence)
            val samples = t.sectors.toLong() * AccurateRip.FRAME
            val start = t.lba.toLong() * AccurateRip.FRAME + offset
            val first = Math.floorDiv(start, AccurateRip.FRAME.toLong()).toInt()
            val last = Math.floorDiv(start + samples - 1, AccurateRip.FRAME.toLong()).toInt()
            val q = java.util.concurrent.ArrayBlockingQueue<ByteArray>(6)
            val reader = Thread {
                try { var s = first
                    while (s <= last && !stop) { val n = minOf(BLOCK, last - s + 1); val b = ByteArray(n * CdDrive.RAW)
                        val lo = maxOf(s, 0); val hi = minOf(s + n, audioEnd)             // the readable part; the rest silent
                        if (hi > lo) read(d, lo, hi - lo, b, (lo - s) * CdDrive.RAW)
                        q.put(b); s += n }
                    q.put(ByteArray(0))
                } catch (_: InterruptedException) {}
            }.apply { start() }
            val crc = AccurateRip.Crc(samples, i == 0, i == tracks.size - 1)
            val enc = try { tmp.outputStream().buffered(1 shl 16).use { out ->
                val e = FlacEncoder(out)
                var skip = ((start - first.toLong() * AccurateRip.FRAME) * 4).toInt(); var left = samples * 4
                while (true) {
                    val b = q.take(); if (b.isEmpty()) break
                    val from = minOf(skip, b.size); skip -= from
                    val len = minOf((b.size - from).toLong(), left).toInt()
                    if (len > 0) { e.write(b, from, len); crc.update(b, from, len); left -= len }
                    if (count) { done += b.size / CdDrive.RAW; percent = (done * 100 / all).toInt().coerceAtMost(99) }
                }
                e.finish(); e
            } } finally { reader.interrupt(); reader.join(2000) }
            return if (stop) null else enc to crc
        }
        fun put(t: CdTrack, enc: FlacEncoder) {
            val (name, artist) = names?.titles?.get(t.n) ?: ("Track %02d".format(t.n) to albumArtist)
            val tags = listOf("TITLE" to name, "ARTIST" to artist.ifBlank { albumArtist }, "ALBUM" to album, "ALBUMARTIST" to albumArtist,
                "DATE" to (names?.year ?: ""), "TRACKNUMBER" to t.n.toString(), "TRACKTOTAL" to tracks.size.toString(), "TOTALTRACKS" to tracks.size.toString(),
                "MUSICBRAINZ_ALBUMID" to (names?.release ?: ""), "MUSICBRAINZ_DISCID" to disc, "ENCODEDBY" to "Deck 90")
            val head = ByteArrayOutputStream().also { enc.header(it, tags, cover, mime, size?.outWidth ?: 0, size?.outHeight ?: 0) }.toByteArray()
            val file = Saf.file(cr, tree, dir, trackFile(t.n, name), "audio/flac")
            (cr.openOutputStream(file, "wt") ?: throw IOException("no se pudo escribir")).use { FlacFile.copy(head, tmp, it) }
            written += DocumentsContract.getDocumentId(file)
        }

        val crcs = ArrayList<AccurateRip.Crc>()
        tracks.forEachIndexed { i, t ->
            if (stop) return "CANCELADO · ${i} DE ${tracks.size}"
            track = t.n; index = i + 1
            title = names?.titles?.get(t.n)?.first ?: "Track %02d".format(t.n); Now.changed()
            val (enc, crc) = once(i, t, true) ?: return "CANCELADO · ${i} DE ${tracks.size}"
            crcs += crc; put(t, enc)
        }
        val known = ar != null && ar.any { it.isNotEmpty() }
        val confs = tracks.indices.map { i -> if (ar == null || ar[i].isEmpty()) -1 else AccurateRip.confidence(ar[i], crcs[i]) }.toMutableList()
        // 0.1.45: a track AccurateRip doesn't confirm is read once more, slower (4×, the way careful rippers do with a
        // scratched disc): matching now, its file is replaced; else the two reads say whether the drive reads it the
        // same each time (the disc is like that) or not (a scratch: the readings change)
        val second = HashMap<Int, String>()
        if (known && confs.any { it == 0 }) {
            runCatching { d.speed(706) }
            for (i in tracks.indices) {
                if (confs[i] != 0 || stop) continue
                val t = tracks[i]; track = t.n; index = i + 1
                title = "RELECTURA · " + (names?.titles?.get(t.n)?.first ?: "Track %02d".format(t.n)); Now.changed()
                val (enc, crc) = once(i, t, false) ?: break
                val c = AccurateRip.confidence(ar!![i], crc)
                second[i] = when {
                    c > 0 -> { put(t, enc); confs[i] = c; crcs[i] = crc; "OK en la 2ª lectura, más lenta (confianza $c)" }
                    crc.v1 == crcs[i].v1 -> "NO COINCIDE · igual en dos lecturas: la lectora lo lee siempre así (otro prensado, o un defecto parejo del disco)"
                    else -> "NO COINCIDE · distinto en cada lectura (v1 %08X): el disco tiene problemas ahí (rayas o suciedad)".format(crc.v1)
                }
            }
            runCatching { d.speed() }
        }
        tmp.delete()
        // 0.1.44: the check, and a log beside the files (as EAC leaves one)
        val ok = confs.count { it > 0 }
        val verdict = when {
            ar == null -> "ACCURATERIP NO RESPONDIÓ"
            !known -> "SIN DATOS EN ACCURATERIP"
            ok == tracks.size -> "VERIFICADO ✓ (CONFIANZA ${confs.minOrNull() ?: 0})"
            else -> "VERIFICADOS $ok DE ${tracks.size} · NO COINCIDEN: " + tracks.indices.filter { confs[it] == 0 }.joinToString(", ") { tracks[it].n.toString() }
        }
        verified = if (!known) "" else if (ok == tracks.size) "ok" else "fail"
        runCatching {
            val log = StringBuilder().append("Deck 90 · ripeo\n\n").append("$albumArtist · $album").append(if (year.isNotEmpty()) " ($year)" else "").append("\n")
                .append("Fecha: ").append(java.text.SimpleDateFormat("d/M/yyyy HH:mm", java.util.Locale.ROOT).format(java.util.Date())).append("\n")
                .append("Lectora: ").append(drive.ifEmpty { "?" }).append("\nOffset de lectura: ").append(if (offset > 0) "+$offset" else "$offset").append(" muestras (").append(offsetHow).append(")\n")
                .append("MusicBrainz disc id: $disc\nAccurateRip: dBAR-%03d-%08x-%08x-%08x\n\n".format(ids.count, ids.id1, ids.id2, ids.cddb))
            tracks.forEachIndexed { i, t ->
                log.append("%02d  CRC v1 %08X  v2 %08X  ".format(t.n, crcs[i].v1, crcs[i].v2))
                    .append(second[i] ?: when { confs[i] > 0 -> "OK (confianza ${confs[i]})"; confs[i] == 0 -> "NO COINCIDE"; else -> "sin datos" }).append("\n")
            }
            log.append("\n").append(verdict).append(if (bad > 0) "\nSectores ilegibles (quedaron en silencio): $bad" else "").append("\n")
            cr.openOutputStream(Saf.file(cr, tree, dir, "Deck 90 - ripeo.txt", "text/plain"), "wt")?.use { it.write(log.toString().toByteArray()) }
        }
        val where = clean(albumArtist) + "/" + albumDir(names, disc)
        prefs.edit().putString("disc:$disc", java.text.SimpleDateFormat("d/M/yyyy", java.util.Locale.ROOT).format(java.util.Date()) + " · " + folderName(ctx)).apply()
        ripped = "yes"; checked = disc + "|" + names?.album + "|" + tree
        val shown = refresh(ctx, tree, dir, written.toList())
        return "LISTO · ${tracks.size} TEMAS EN $where · $verdict" + shown + (if (bad > 0) " · $bad SECTORES ILEGIBLES" else "")
    }

    // ── 0.1.46: the new disc where the rest are. USB: when its folder holds the rip's folder, read again (in the
    // background: the disc is there when it ends); USB not chosen yet: the rip's folder becomes USB's. TEL: Android's
    // music library is told of the new files (MediaScanner, by their paths on the phone or the card), and read again
    private fun refresh(ctx: Context, tree: Uri, dir: String, files: List<String>): String {
        Usb.load(ctx)
        val ripRoot = DocumentsContract.getTreeDocumentId(tree)
        val usbRoot = Usb.root.takeIf { it.isNotEmpty() }?.let { runCatching { DocumentsContract.getTreeDocumentId(Uri.parse(it)) }.getOrNull() }
        val inUsb = usbRoot != null && (ripRoot == usbRoot || ripRoot.startsWith(usbRoot.trimEnd('/') + "/") || usbRoot.endsWith(":") && ripRoot.startsWith(usbRoot))
        val note = when {
            usbRoot == null -> { Usb.pick(ctx, tree); " · YA ESTÁ EN USB" }
            inUsb -> " · YA ESTÁ EN USB"
            else -> ""
        }
        if (usbRoot == null || inUsb) Thread { runCatching { Usb.scan(ctx) }; Now.changed() }.start()
        val paths = (files + dir).mapNotNull { path(it) }
        if (paths.isNotEmpty()) runCatching {
            android.media.MediaScannerConnection.scanFile(ctx.applicationContext, paths.toTypedArray(), null) { _, _ -> Tel.stale() }
        }
        return note
    }
    // a document of the phone's storage or a card as a path ("primary:Música/x.flac" → /storage/emulated/0/Música/x.flac)
    fun path(docId: String): String? {
        val vol = docId.substringBefore(':', ""); val rest = docId.substringAfter(':', "")
        if (vol.isEmpty()) return null
        return (if (vol == "primary") "/storage/emulated/0" else "/storage/$vol") + "/" + rest
    }

    // a block of sectors, tried again; then one by one, and a sector that never reads left silent
    private fun read(d: CdDrive, lba: Int, n: Int, buf: ByteArray, at: Int = 0) {
        repeat(3) { runCatching { d.readAudio(lba, n, buf, at); return } }
        for (k in 0 until n) {
            var ok = false
            repeat(5) { if (!ok) ok = runCatching { d.readAudio(lba + k, 1, buf, at + k * CdDrive.RAW) }.isSuccess }
            if (!ok) { java.util.Arrays.fill(buf, at + k * CdDrive.RAW, at + (k + 1) * CdDrive.RAW, 0); bad++ }
        }
    }

    // the front cover, big (1200, else 500, else the one the display has), and its kind
    private fun cover(release: String): Pair<ByteArray?, String> {
        if (Regex("^[0-9a-f-]{36}$").matches(release)) for (size in listOf("front-1200", "front-500")) {
            val b = runCatching { get("https://coverartarchive.org/release/$release/$size") }.getOrNull()
            if (b != null && b.size in 1..8_000_000) return b to (if (b.size > 3 && b[1] == 'P'.code.toByte()) "image/png" else "image/jpeg")
        }
        return Cd.art to "image/jpeg"
    }
    private fun get(url: String): ByteArray? {
        var u = url
        repeat(5) {
            val c = (URL(u).openConnection() as HttpURLConnection).apply { connectTimeout = 10_000; readTimeout = 20_000; instanceFollowRedirects = false
                setRequestProperty("User-Agent", "Deck90-Android (github.com/djkollmax/deck-90-android)") }
            when (c.responseCode) {
                200 -> return c.inputStream.use { it.readBytes() }
                301, 302, 303, 307, 308 -> u = c.getHeaderField("Location") ?: return null   // the archive sends it on (to another host)
                else -> return null
            }
        }
        return null
    }
}

// the chosen folder, through Android's documents: a folder found or made, a file made afresh
object Saf {
    fun find(cr: ContentResolver, tree: Uri, parent: String, name: String): String? = child(cr, tree, parent, name)
    fun names(cr: ContentResolver, tree: Uri, parent: String): List<String> =
        cr.query(DocumentsContract.buildChildDocumentsUriUsingTree(tree, parent), arrayOf(Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { c ->
            val out = ArrayList<String>(); while (c.moveToNext()) out += c.getString(0); out } ?: emptyList()
    private fun child(cr: ContentResolver, tree: Uri, parent: String, name: String): String? =
        cr.query(DocumentsContract.buildChildDocumentsUriUsingTree(tree, parent), arrayOf(Document.COLUMN_DOCUMENT_ID, Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { c ->
            while (c.moveToNext()) if (c.getString(1).equals(name, ignoreCase = true)) return c.getString(0); null }
    fun dir(cr: ContentResolver, tree: Uri, parent: String, name: String): String = child(cr, tree, parent, name)
        ?: DocumentsContract.createDocument(cr, DocumentsContract.buildDocumentUriUsingTree(tree, parent), Document.MIME_TYPE_DIR, name)
            ?.let { DocumentsContract.getDocumentId(it) } ?: throw IOException("no se pudo crear la carpeta $name")
    fun file(cr: ContentResolver, tree: Uri, parent: String, name: String, mime: String): Uri {
        child(cr, tree, parent, name)?.let { return DocumentsContract.buildDocumentUriUsingTree(tree, it) }   // written over ("wt")
        return DocumentsContract.createDocument(cr, DocumentsContract.buildDocumentUriUsingTree(tree, parent), mime, name) ?: throw IOException("no se pudo crear $name")
    }
}

// the rip, kept alive with the screen off, its progress in the notification
class RipService : Service() {
    private var lock: android.os.PowerManager.WakeLock? = null
    override fun onBind(intent: Intent?): IBinder? = null
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == "stop") { Ripper.cancel(); return START_NOT_STICKY }
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("rip", "Ripeo de CD", NotificationManager.IMPORTANCE_LOW))
        val n = note("Preparando…", 0)
        if (Build.VERSION.SDK_INT >= 29) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC) else startForeground(7, n)
        lock = getSystemService(android.os.PowerManager::class.java).newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, "deck90:rip").apply { acquire(3 * 60 * 60_000L) }
        Thread {
            val ticker = Thread { try { while (true) { Thread.sleep(1000); if (Ripper.busy) nm.notify(7, note("${Ripper.index}/${Ripper.total} · ${Ripper.title}", Ripper.percent)) } } catch (_: InterruptedException) {} }
            ticker.start()
            Ripper.run(this)
            ticker.interrupt()
            runCatching { lock?.release() }
            stopForeground(STOP_FOREGROUND_REMOVE)
            nm.notify(8, Notification.Builder(this, "rip").setSmallIcon(R.drawable.ic_stat_rip).setContentTitle("Ripeo de CD").setContentText(Ripper.result)
                .setStyle(Notification.BigTextStyle().bigText(Ripper.result)).setAutoCancel(true).setContentIntent(open()).build())
            stopSelf()
        }.start()
        return START_NOT_STICKY
    }
    private fun open() = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
    private fun note(text: String, pct: Int): Notification = Notification.Builder(this, "rip").setSmallIcon(R.drawable.ic_stat_rip)
        .setContentTitle("Ripeando el CD · $pct%").setContentText(text).setProgress(100, pct, false).setOngoing(true).setContentIntent(open())
        .addAction(Notification.Action.Builder(null, "Cancelar", PendingIntent.getService(this, 1, Intent(this, RipService::class.java).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)).build())
        .build()
}

package com.djkollmax.deck90

import java.net.HttpURLConnection
import java.net.URL

// ═══════════════════════════════════════
//  0.1.44: ACCURATERIP, the check the PC's careful rippers (EAC, dBpoweramp) make: each track's checksum compared
//  with what other people ripped from the same disc (accuraterip.com, by the disc's three ids). A match says the rip
//  is exactly the disc, bit for bit. Two things make that possible:
//  · the drive's read offset: every model reads a few samples early or late. Found here from the disc itself when
//    AccurateRip knows it (its "frame 450" checksum, tried at every shift within ±5 sectors), kept for the drive
//    (by its name) for discs it doesn't know, and corrected while ripping;
//  · the checksums, v1 and v2, of each track's samples (the first track's first 5 sectors and the last track's last 5
//    left out, as AccurateRip does).
// ═══════════════════════════════════════
object AccurateRip {
    data class Entry(val confidence: Int, val crc: Long, val crc450: Long)
    data class Ids(val count: Int, val id1: Long, val id2: Long, val cddb: Long) {
        val url get() = "http://www.accuraterip.com/accuraterip/%x/%x/%x/dBAR-%03d-%08x-%08x-%08x.bin"
            .format(id1 and 0xF, id1 shr 4 and 0xF, id1 shr 8 and 0xF, count, id1, id2, cddb)
    }
    const val FRAME = 588                                             // samples a sector
    const val MAX_SHIFT = 5 * FRAME - 1

    // the disc's ids: the audio tracks' starts (sectors, from 0) and the lead-out; the FreeDB id over every track
    fun ids(audio: List<CdTrack>, all: List<CdDrive.TocEntry>, leadout: Int): Ids {
        var id1 = 0L; var id2 = 0L
        audio.forEachIndexed { i, t -> id1 += t.lba; id2 += maxOf(t.lba, 1).toLong() * (i + 1) }
        id1 += leadout; id2 += maxOf(leadout, 1).toLong() * (audio.size + 1)
        val starts = all.filter { it.n in 1..99 }.map { it.lba }.ifEmpty { audio.map { it.lba } }
        fun digits(n: Int): Int { var x = n; var s = 0; while (x > 0) { s += x % 10; x /= 10 }; return s }
        val n = starts.sumOf { digits((it + 150) / 75) }
        val secs = (leadout + 150) / 75 - (starts.first() + 150) / 75
        val cddb = ((n % 255).toLong() shl 24) or (secs.toLong() shl 8) or starts.size.toLong()
        return Ids(audio.size, id1 and 0xFFFFFFFFL, id2 and 0xFFFFFFFFL, cddb and 0xFFFFFFFFL)
    }

    // the database's answer: one or more submissions (pressings), each with every track's confidence and checksums;
    // gathered per track (index 0 = the first audio track)
    fun parse(b: ByteArray, ids: Ids): List<List<Entry>> {
        val out = List(ids.count) { ArrayList<Entry>() }
        fun u32(p: Int) = (b[p].toLong() and 0xFF) or ((b[p + 1].toLong() and 0xFF) shl 8) or ((b[p + 2].toLong() and 0xFF) shl 16) or ((b[p + 3].toLong() and 0xFF) shl 24)
        var p = 0
        while (p + 13 <= b.size) {
            val n = b[p].toInt() and 0xFF
            if (n != ids.count || u32(p + 1) != ids.id1 || u32(p + 5) != ids.id2 || u32(p + 9) != ids.cddb) break
            p += 13
            for (t in 0 until n) { if (p + 9 > b.size) return out
                out[t] += Entry(b[p].toInt() and 0xFF, u32(p + 1), u32(p + 5)); p += 9 }
        }
        return out
    }
    fun fetch(ids: Ids): List<List<Entry>>? = runCatching {
        val c = (URL(ids.url).openConnection() as HttpURLConnection).apply { connectTimeout = 10_000; readTimeout = 15_000 }
        when (c.responseCode) { 200 -> parse(c.inputStream.use { it.readBytes() }, ids); 404 -> emptyList(); else -> null }
    }.getOrNull()

    // a stereo sample as AccurateRip adds it: left in the low half, right in the high, unsigned
    fun sample(b: ByteArray, p: Int): Long = (b[p].toLong() and 0xFF) or ((b[p + 1].toLong() and 0xFF) shl 8) or ((b[p + 2].toLong() and 0xFF) shl 16) or ((b[p + 3].toLong() and 0xFF) shl 24)

    // the frame-450 checksum of the sound shifted by `shift` samples: raw holds the samples from frame 445 of the
    // track (5 frames before 450) on
    fun crc450(raw: LongArray, shift: Int): Long {
        var c = 0L; val base = 5 * FRAME + shift
        for (j in 0 until FRAME) c += raw[base + j] * (j + 1)
        return c and 0xFFFFFFFFL
    }
    // the shift (the drive's read offset, as EAC counts it) at which these frames match a submission, or null.
    // raw: frames 445 to 455 of a track as the drive read them (11 × 588 samples)
    fun findShift(raw: LongArray, entries: List<Entry>): Pair<Int, Int>? {
        val want = entries.filter { it.crc450 != 0L }.groupBy { it.crc450 }.mapValues { e -> e.value.sumOf { it.confidence } }
        if (want.isEmpty()) return null
        var best: Pair<Int, Int>? = null
        for (s in -MAX_SHIFT..MAX_SHIFT) {
            val conf = want[crc450(raw, s)] ?: continue
            if (best == null || conf > best.second || conf == best.second && kotlin.math.abs(s) < kotlin.math.abs(best.first)) best = s to conf
        }
        return best
    }

    // a track's checksums, v1 and v2, fed its samples in order
    class Crc(private val total: Long, first: Boolean, last: Boolean) {
        private val from = if (first) 5L * FRAME else 1L                 // 1-based: the first track's first 5 sectors out
        private val to = if (last) total - 5L * FRAME else total         // the last's last 5
        private var i = 0L
        var v1 = 0L; private set
        var v2 = 0L; private set
        fun update(b: ByteArray, off: Int, len: Int) {
            var p = off
            while (p + 3 < off + len) {
                val m = ++i
                if (m in from..to) { val v = sample(b, p); val prod = v * m
                    v1 = (v1 + prod) and 0xFFFFFFFFL; v2 = (v2 + (prod and 0xFFFFFFFFL) + (prod ushr 32)) and 0xFFFFFFFFL }
                p += 4
            }
        }
    }
    // what a track's checksums say: the confidence of the submissions they match (0: none)
    fun confidence(entries: List<Entry>, c: Crc): Int = entries.filter { it.crc == c.v1 || it.crc == c.v2 }.sumOf { it.confidence }
}

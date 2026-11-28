package com.djkollmax.deck90

import java.text.Normalizer

// ═══════════════════════════════════════
//  0.1.37: WHAT'S SAID TO GOOGLE. "Ok Google, poné Metro en Deck 90" reaches the session as a search query (from the
//  Assistant on the phone or the tablet, or the car's microphone); RadioService asks this what it means, in order:
//    · a memory by its name (Metro, La 100, Aspen…), in any band
//    · a band (FM2, HI-FI, AM, LOCAL: "la FM dos" too), from its memory 1
//    · the music of SOURCE (SERVER or TEL): an artist, an album, or the songs found
//    · else a radio of the world by its name (Radio Browser), tuned as SCAN held tunes one
//  Nothing said at all ("Ok Google, poné Deck 90"): what played last.
// ═══════════════════════════════════════
object Voice {
    // the words around the name that say nothing of what to play
    private val FILLER = setOf("pone", "pon", "poneme", "ponme", "pongan", "play", "reproduci", "reproducir", "escuchar", "quiero",
        "la", "el", "los", "las", "lo", "un", "una", "de", "del", "en", "a", "al", "por", "favor", "radio", "emisora", "estacion",
        "deck", "90", "noventa", "nineties", "app", "aplicacion", "musica", "tema", "temas", "cancion", "canciones", "algo")
    private val NUMBERS = mapOf("uno" to "1", "dos" to "2", "tres" to "3", "cuatro" to "4", "cinco" to "5", "one" to "1", "two" to "2",
        "three" to "3", "four" to "4", "five" to "5")

    // lower case, no accents, words of letters and figures only
    fun key(s: String): String = Normalizer.normalize(s.lowercase(), Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "")
        .replace(Regex("[^a-z0-9]+"), " ").trim()
    fun clean(s: String): String = key(s).split(" ").filter { it.isNotEmpty() && it !in FILLER }.joinToString(" ")

    // the words Google may leave around the name: "poné …", "… en Deck 90"
    fun strip(q: String): String = q.trim()
        .replace(Regex("(?i)\\s*(en|on|in)?\\s*(el |la )?(deck|dec|dek)\\s*(90|noventa|nineties|ninety)\\b.*$"), "")
        .replace(Regex("(?i)^(pon[eé]me|pon[eé]|pon|reproduc[ií]|play|escuchar|quiero escuchar)\\s+"), "").trim()

    // a band, when that's all that was said: "fm2", "fm 2", "la fm dos", "hifi", "hi fi", "am", "locales"
    fun band(q: String): String? {
        val k = key(q).split(" ").filter { it.isNotEmpty() && it !in FILLER }.map { NUMBERS[it] ?: it }.joinToString(" ")
        return when {
            Regex("^fm ?([1-5])$").matches(k) -> "FM" + Regex("([1-5])").find(k)!!.value
            Regex("^(hi ?fi|hifi|alta fidelidad)$").matches(k) -> "HIFI"
            k == "am" -> "AM"
            Regex("^(locales?|cerca|aca)$").matches(k) -> Bands.LOCAL
            else -> null
        }
    }

    // the memory whose name is what was said: the same name first, then a name holding those words, then the words
    // holding the name (each word whole); the band and slot, or null
    fun memory(q: String, memories: List<Triple<String, Int, String>>): Pair<String, Int>? {
        val c = clean(q).ifEmpty { return null }
        val words = c.split(" ")
        var best: Pair<String, Int>? = null; var score = 0
        for ((band, slot, name) in memories) {
            val n = clean(name).ifEmpty { key(name) }
            if (n.isEmpty()) continue
            val nw = n.split(" ")
            val s = when {
                n == c || n.replace(" ", "") == c.replace(" ", "") -> 4
                nw.containsAll(words) -> 3
                words.containsAll(nw) && n.length >= 3 -> 2
                else -> 0
            }
            if (s > score) { score = s; best = band to slot }
        }
        return best
    }

    // a name said is this one (an artist's, an album's): the same words, accents and case aside
    fun same(q: String, name: String): Boolean = clean(q).isNotEmpty() && (clean(q) == clean(name) || key(q) == key(name))
}

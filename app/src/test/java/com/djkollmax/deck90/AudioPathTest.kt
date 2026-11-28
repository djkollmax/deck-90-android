package com.djkollmax.deck90

import androidx.media3.common.C
import org.junit.Assert.assertEquals
import org.junit.Test

class AudioPathTest {
    @Test fun `the format's name`() {
        assertEquals("AAC", AudioPath.codecOf("audio/mp4a-latm"))
        assertEquals("FLAC", AudioPath.codecOf("audio/flac"))
        assertEquals("MP3", AudioPath.codecOf("audio/mpeg"))
        assertEquals("PCM", AudioPath.codecOf("audio/raw"))
    }

    @Test fun `Android's own decoders are software, the chip maker's hardware`() {
        assertEquals("SOFTWARE", AudioPath.kindOf("c2.android.aac.decoder"))
        assertEquals("SOFTWARE", AudioPath.kindOf("OMX.google.mp3.decoder"))
        assertEquals("HARDWARE", AudioPath.kindOf("c2.qti.aac.hw.decoder"))
        assertEquals("", AudioPath.kindOf(""))
    }

    @Test fun `the line, from the decoder to where it comes out`() {
        assertEquals("AAC · c2.android.aac.decoder · SOFTWARE → PCM 16/44.1 → BLUETOOTH FiiO BTR3",
            AudioPath.line("AAC", "c2.android.aac.decoder", AudioPath.bitsOf(C.ENCODING_PCM_16BIT), 44100, false, "BLUETOOTH FiiO BTR3"))
        assertEquals("PCM · SIN COMPRIMIR → PCM 16/44.1 → USB", AudioPath.line("PCM", "", 16, 44100, false, "USB"))
        assertEquals("FLAC · c2.android.flac.decoder · SOFTWARE → PCM 32F/96 → PARLANTE", AudioPath.line("FLAC", "c2.android.flac.decoder", 32, 96000, false, "PARLANTE"))
        assertEquals("MP3 · c2.qti.mp3.decoder · HARDWARE → OFFLOAD → AURICULARES", AudioPath.line("MP3", "c2.qti.mp3.decoder", 16, 44100, true, "AURICULARES"))
    }

    @Test fun `the Bluetooth codec as the line says it`() {
        assertEquals("LDAC 96/24 990K", BtCodec.describe(4, null, 0x8, 0x2, 1000))
        assertEquals("APTX HD 48/24", BtCodec.describe(3, null, 0x2, 0x2, 0))
        assertEquals("AAC 44.1/16", BtCodec.describe(1, null, 0x1, 0x1, 0))
        assertEquals("LHDC 96/24", BtCodec.describe(1000, "LHDC", 0x8, 0x2, 0))
        assertEquals("", BtCodec.describe(1000, null, 0, 0, 0))
    }
}

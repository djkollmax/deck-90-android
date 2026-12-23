package com.djkollmax.deck90

import android.media.AudioFormat
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.test.utils.FakeClock
import androidx.media3.test.utils.robolectric.RobolectricUtil
import androidx.media3.test.utils.robolectric.ShadowMediaCodecConfig
import androidx.media3.test.utils.robolectric.TestPlayerRunHelper
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowAudioTrack
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

// 0.1.83: the player as RadioService builds it (MeterRenderers: the equalizer and the meters' tap in the sink, the
// renderer that times the meters), on Robolectric. 0.1.81 (media3 1.11.2) was silent on Damián's devices. Here:
// PCM (a WAV) goes through the sink to Android's AudioTrack as sound, and an MP3 goes through the decoder renderer
// to its end without an error. (Robolectric's codecs are stand-ins: their output isn't sound, so the MP3 isn't heard)
// Android's image comes from -ProbolectricJars (offline) or is downloaded by Robolectric
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class PlaybackTest {
    @get:Rule val codecs: ShadowMediaCodecConfig = ShadowMediaCodecConfig.withAllDefaultSupportedCodecs()

    private class Heard { var bytes = 0L; var peak = 0; var encoding = 0; var rate = 0; var channels = 0 }

    private fun player(ctx: android.content.Context): ExoPlayer {
        val factory: DefaultRenderersFactory = RadioService.MeterRenderers(ctx).forceDisableMediaCodecAsynchronousQueueing()
        return ExoPlayer.Builder(ctx, factory).setClock(FakeClock(true)).build().also { it.addAnalyticsListener(AudioPath) }
    }
    private fun file(ctx: android.content.Context, name: String) =
        File(ctx.cacheDir, name).apply { writeBytes(File("src/test/resources/audio/$name").readBytes()) }   // the test runs in app/

    @Test fun `PCM goes through the app's sink (equalizer, meters) to Android's AudioTrack as sound`() {
        val ctx = ApplicationProvider.getApplicationContext<android.content.Context>()
        val heard = Heard()
        val listener = ShadowAudioTrack.OnAudioDataWrittenListener { _, data, format ->
            heard.bytes += data.size; heard.encoding = format.encoding; heard.rate = format.sampleRate; heard.channels = format.channelCount
            if (format.encoding == AudioFormat.ENCODING_PCM_16BIT) {
                val b = ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN)
                while (b.remaining() >= 2) heard.peak = maxOf(heard.peak, Math.abs(b.short.toInt()))
            }
        }
        ShadowAudioTrack.addAudioDataListener(listener)
        val p = player(ctx)
        try {
            p.setMediaItem(MediaItem.fromUri(android.net.Uri.fromFile(file(ctx, "tone.wav")))); p.prepare(); p.play()
            RobolectricUtil.runMainLooperUntil({ heard.bytes > 44100 * 4 || p.playerError != null })
            assertNull(p.playerError)
            assertEquals(AudioFormat.ENCODING_PCM_16BIT, heard.encoding); assertEquals(44100, heard.rate); assertEquals(2, heard.channels)
            assertTrue("peak " + heard.peak, heard.peak > 1000)          // the tone (-18 dBFS), not silence
        } finally { p.release(); ShadowAudioTrack.removeAudioDataListener(listener) }
    }

    @Test fun `an MP3 goes through the app's decoder renderer to its end without an error`() {
        val ctx = ApplicationProvider.getApplicationContext<android.content.Context>()
        val p = player(ctx)
        try {
            p.setMediaItem(MediaItem.fromUri(android.net.Uri.fromFile(file(ctx, "tone.mp3")))); p.prepare(); p.play()
            TestPlayerRunHelper.advance(p).untilState(Player.STATE_ENDED)
            assertNull(p.playerError)
            assertEquals("audio/mpeg", AudioPath.mime)
            assertTrue(p.currentPosition >= 3900)
        } finally { p.release() }
    }
}

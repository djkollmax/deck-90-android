package com.djkollmax.deck90

import android.app.Application
import android.content.ComponentName
import android.content.Intent
import android.media.AudioFormat
import androidx.media3.common.MediaItem
import androidx.media3.session.MediaController
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.SessionToken
import androidx.media3.test.utils.robolectric.RobolectricUtil
import androidx.media3.test.utils.robolectric.ShadowMediaCodecConfig
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowAudioTrack
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

// 0.1.83: the whole way a memory plays, as the face plays it: RadioService as Android starts it (its player, the
// session, the resolver, the data sources, VOLUMEN PAREJO, the sleep), a MediaController as MainActivity's asking for
// FM1's memory 1 by its id (the session's onSetMediaItems makes the band's list), and the sound that reaches Android's
// AudioTrack. The memory's address is a WAV in the test's files, so nothing goes to the network
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class ServiceTest {
    @get:Rule val codecs: ShadowMediaCodecConfig = ShadowMediaCodecConfig.withAllDefaultSupportedCodecs()

    private class Heard { var bytes = 0L; var peak = 0; var encoding = 0; var rate = 0 }

    @Test fun `a memory asked for by the app's controller is heard`() {
        val app = ApplicationProvider.getApplicationContext<Application>()
        val wav = File(app.cacheDir, "tone.wav").apply { writeBytes(File("src/test/resources/audio/tone.wav").readBytes()) }
        Store(app).apply {
            keep("FM1", 1, Station("Prueba", "95.1", "Prueba", "AR", android.net.Uri.fromFile(wav).toString()))
            band = "FM1"; slot = 1; mode = "radio"
        }
        val heard = Heard()
        val listener = ShadowAudioTrack.OnAudioDataWrittenListener { _, data, format ->
            heard.bytes += data.size; heard.encoding = format.encoding; heard.rate = format.sampleRate
            if (format.encoding == AudioFormat.ENCODING_PCM_16BIT) {
                val b = ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN)
                while (b.remaining() >= 2) heard.peak = maxOf(heard.peak, Math.abs(b.short.toInt()))
            }
        }
        ShadowAudioTrack.addAudioDataListener(listener)
        val sc = Robolectric.buildService(RadioService::class.java).create()
        val name = ComponentName(app, RadioService::class.java)
        shadowOf(app).setComponentNameAndServiceForBindService(name, sc.get().onBind(Intent(MediaLibraryService.SERVICE_INTERFACE).setComponent(name)))
        val future = MediaController.Builder(app, SessionToken(app, name)).buildAsync()
        RobolectricUtil.runMainLooperUntil({ future.isDone }, 10_000, androidx.media3.common.util.Clock.DEFAULT)
        val c = future.get()
        try {
            c.setMediaItem(MediaItem.Builder().setMediaId(Store.mediaId("FM1", 1)).build()); c.prepare(); c.play()
            RobolectricUtil.runMainLooperUntil({ heard.bytes > 44100 * 4 || c.playerError != null }, 20_000, androidx.media3.common.util.Clock.DEFAULT)
            assertNull(c.playerError)
            assertEquals(Store.mediaId("FM1", 1), c.currentMediaItem?.mediaId)
            assertEquals(AudioFormat.ENCODING_PCM_16BIT, heard.encoding); assertEquals(44100, heard.rate)
            assertTrue("peak " + heard.peak, heard.peak > 1000)          // the tone, not silence
        } finally { c.release(); sc.destroy(); ShadowAudioTrack.removeAudioDataListener(listener) }
    }
}

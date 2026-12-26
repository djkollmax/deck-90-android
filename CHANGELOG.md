# Changelog

## 0.1.83

- media3 1.11.2 again, with 0.1.81's build (AGP 8.10.1, Kotlin 2.2.10, compileSdk 36), now that the cause of
  0.1.81's silence is found and fixed (below) and the Beta played on Damián's tablet and phone.
- Deck 90 Beta: the same app built with `-Pbeta` as its own (com.djkollmax.deck90.beta, "Deck 90 Beta", an amber mark:
  `resValue` deck90_mark), so what's tried goes there first. The manifest's label and the car pictures' provider
  authority come from the build (`${appLabel}`, `${applicationId}.art`; CarArt.AUTH from BuildConfig.APPLICATION_ID),
  so both install side by side; the beta's versionCode is its own count. `.github/workflows/beta.yml` publishes every
  push to the beta branch as a prerelease "Deck 90 Beta …" (tag beta-N, BETA.md as its notes). BETA.md says how to
  add it to Obtainium (prereleases on, release title `Beta`, APK `beta`).
- In the Beta only: when the player should sound and nothing is heard for 6 s, a toast says its state, the input
  format, the decoder, the output, the level, the volume and the error (every 30 s at most).
  Also the sink's and the decoder's errors the player recovers from, the underruns, and whether Android plays any
  music (AudioPath). MENÚ → REPRODUCTOR · BETA picks the player's chain (MeterRenderers: all of it, without the
  equalizer, without the meters' tap, media3's own) to find a piece that silences media3 1.11; the Beta closes to
  build it.
- The silence of media3 1.11 (0.1.81 and the first betas): since 1.11, `MediaSession.Callback.onConnect()`'s
  default is an empty mark ("not overridden", no command at all) that the session swaps for its defaults. Library's
  onConnect built its result on it, so every controller (the face's MediaController, Android Auto, the notification)
  was accepted with no player command: setMediaItem, prepare and play were dropped and nothing ever started. It's
  built on `AcceptedResultBuilder(session, controller)` now: trusted controllers (Deck 90 itself, the system, Android
  Auto) get every command plus BAND and COPIAR; others only read, as media3's own default.
- media3 1.11 updates the notification from `onUpdateNotificationAsync` with its own `startInForegroundRequired`, so
  0.1.12's "reconnecting counts as playing" (passed on by the old `onUpdateNotification`) was lost: it overrides the
  async one now.
- ServiceTest (Robolectric): RadioService as Android starts it, a MediaController connected through its binder asking
  for FM1's memory 1 by its id as MainActivity does, and the memory's sound (a WAV) reaching Android's AudioTrack. It
  failed on 0.1.81's onConnect ("Controller isn't allowed to call command 31").
- MENÚ → REPRODUCTOR · BETA and its chains are gone (the silence's cause was the connection, not a piece of the
  chain): the Beta always builds the whole one, whatever was chosen before.
- The big keys: under a memory's name, the quality it was last heard at (`ends`, as the DM-90's list), with its
  country when it isn't AR and the key is wide; under a song, its length. Only on keys tall enough (a container
  query); the names stay at one height. Lying down, the playing light sits in the key's corner, clear of a long name.
  MENÚ's keys keep their name on one line, what they say beside it wraps.
- PlaybackTest (Robolectric 4.16, media3's helpers): the player as RadioService builds it plays a WAV through the
  sink to Android's AudioTrack as sound, and an MP3 through the decoder renderer to its end. Android's image for it
  can be given offline (`-ProbolectricJars=<dir>`).

## 0.1.82

- Back to media3 1.5.1 with 0.1.80's build (AGP 8.7.3, Kotlin 2.0.21, compileSdk 35): with 0.1.81's media3 1.11.2 the
  app played nothing on Damián's tablet and phone. The cause isn't found yet (it built, the unit tests and lint
  passed; nothing here plays sound on a device); 1.11 waits until it can be tried on one. 0.1.81's themed icon and
  lint in CI stay.

## 0.1.81

- media3 1.5.1 → 1.11.2 (a year of its fixes: Android Auto no longer shows a position on a live stream, several
  ForegroundServiceStartNotAllowedException and notification crashes fixed, HLS fixes). It needs compileSdk 36 and
  Kotlin 2.2: AGP 8.7.3 → 8.10.1, Kotlin 2.0.21 → 2.2.10, compileSdk 35 → 36 (targetSdk stays 35, so Android treats
  the app as before). Checked against its release notes: device volume through a MediaController is gone in 1.10,
  but VOL uses AudioManager; the deprecated forms moved to the new ones (`AudioProcessor.onFlush(StreamMetadata)`,
  `onPlaybackResumption(…, isForPlayback)`, `AcceptedResultBuilder(session, controller)`), whose defaults still
  called the old ones.
- The launcher icon has a monochrome layer (Android 13's themed icons): the cassette in one color.
- CI runs Android's lint: an error stops the release.

## 0.1.80

An audit of the Android app (Android lint, the unit tests, the manifest, the WebView, the threads, the car's provider).
- versionCode had room for 99 in each part (major·10000 + minor·100 + patch): 0.1.100 would have been 200, the same as
  0.2.0, and from then on a new version could be lower than the installed one, which Android refuses to install (and
  Obtainium with it). Now major·1000000 + minor·1000 + patch (0.1.80 is 1080, above 0.1.79's 179), and the build
  stops if a part passes 999.
- When Android ends the WebView's renderer (short of memory on a long session), the face is made again
  (`onRenderProcessGone`): unanswered, Android ends the whole app with it, and the radio stopped.
- CI: Playwright pinned to 1.66.0 for the web tests. 1.66.1 (17 Dec) brought Chromium 161, which doesn't start an MP3
  stream arriving at a station's pace (no content length, ~16 KB/s): it stays at readyState 0 for 40 s and more, where
  Chromium 159-160 plays in about 2 s. Safari and ExoPlayer aren't affected; Deck 90 for the PC will be when Electron
  takes that Chromium, unless it's fixed by then.
- Lint's errors, none of them felt in use: media3's unstable APIs opted in at file level (RadioService, Aux, Ripper),
  and onGetItem's error is `SessionError.ERROR_BAD_VALUE` (the same value; the constant it replaces is deprecated).

## 0.1.79

- Android and iPhone (as deck-90 7.10.51, from Damián's PC log): what a radio station sends between its songs is no
  longer a song (`RadioBrowser.notSong`, `RB.notSong`): its name, an ad's mark ("AD 4", "STOP ADBREAK 1"), its site
  ("Radio Swiss Jazz - www.radioswissjazz.ch"), a slogan under its name ("Intense Radio - We love Dance", "80s80s
  Digital Web"), "you're listening to…" ("Du hörst HIT RADIO FFH"). They showed as the song, on the lock screen and
  in the car, and the ones with an artist went to Last.fm and ListenBrainz. Kiss FM playing Kiss stays a song.
- A station keeps its own address, not Radio Browser's url_resolved (where it sent the checker the day it checked:
  one of StreamTheWorld's servers, which come and go, or an address with a listener's token, 80s80s' `?sABC=…`).
  url_resolved only for a playlist (.pls, .m3u). Addresses kept from before are made lasting when they're used
  (`stable`: a StreamTheWorld server → its livestream-redirect; streamabc.net without its token).

## 0.1.78

- iPhone (web): SONIDO DECK 90 went quiet some seconds after the screen turned itself off (Damián's iPhone): the iPhone
  stops the page when it locks, nothing of it runs to hand the sound back to the <audio>, and the context played only
  what was already decoded. While Deck 90 sounds, the screen is kept on (Screen Wake Lock), the menu says to turn it
  off for listening locked, and if the iPhone paused the <audio> meanwhile it's played again on the hand-off.
  DIAGNÓSTICO's log now says when the page went out of sight and back, and how long the iPhone kept it stopped.

## 0.1.77

- iPhone (web): MENÚ → SONIDO DECK 90 (off at first). With it on and the face in sight, the radio sounds from Deck 90's
  own player: the station's stream read by the page, its MP3 or ADTS AAC frames (HE-AAC too) decoded by WebCodecs'
  AudioDecoder (Safari 26), resampled to the context's rate by a 32-tap windowed sinc that carries on across pieces
  (no clicks at the joins; 99 dB SNR at 1 kHz, 76 dB at 15 kHz) and played on the context's clock through the graph:
  VOL, ATT, the EQ, EVEN LEVEL and SLEEP's fade work there, and the meters read what's heard. The <audio> keeps
  playing the same station muted underneath: out of sight (iOS stops a page's work), by AirPlay, paused, or when this
  player fails (an unsupported codec, 4 s without sound, no start in 8 s), it sounds again at once, so the lock
  screen and AirPlay go on as before, with the iPhone's own volume. Tuned with it on, both start together at the
  same place of the stream. HLS stations and SERVER songs still play straight. Checked on real stations (Aspen,
  80s80s, Metro, Rock & Pop, La 100, Vorterix, WFMT): sounding in about 2 s, no gaps.

## 0.1.76

- iPhone (web): VOL did nothing there but a toast: Safari keeps a page's audio element at full volume on the iPhone
  (its :volume-locked), and the iPhone's sound all plays on that element. VOL now says so on the display (VOL iPHONE)
  and in the toast, and ATT really silences and sounds again (the element's muted, which the iPhone does honour).
  Where the browser lets a page set the volume (an iPad with iPadOS 26, a computer) the plain element follows VOL and
  SLEEP's fade too. ATT no longer outlives a restart. README: the iPhone has neither the equalizer nor EVEN LEVEL.
- iPhone (web): the meters' sync, measured again on 16 real stations: two more causes fixed.
  - The worker's /api/where gave up on StreamTheWorld when the edge was slow to answer its own stream (1-3 s), and the
    sound and the copy went to different edges again (Rock & Pop: 3.4 s off). Past the first hop, a slow answer is
    taken as the server found.
  - When the copy got its first bytes before the player did, its start was clamped at 0 and the meters ran late
    (1.FM Country: 3.5 s). The copy's place counts from the first bytes either way now, also when the player's arrive
    after the copy's.
  After: every station measured within 0.2 s (Aspen, 80s80s, Metro, Rock & Pop, La 100, Vorterix, 1.FM Country,
  RADIO BOB!, Left Coast, Radio Swiss Classic and Jazz).

## 0.1.75

- iPhone (web): the VU and the spectrum in time on every station, measured against real stations (the player's sound
  through an analyser in Chromium, cross-correlated with the meters): before, the same station came out right on one
  tuning and a second or several off on the next. Three causes, three fixes:
  - StreamTheWorld (Aspen, Metro, La 100) sends each listener to one of its servers, and the sound and the copy landed
    on different ones. The worker's new /api/where follows the redirects by hand, and both go to the same server.
  - Stations that send a burst of what they played (Vorterix: some 20 s) start it at steps: a copy asked for a second or
    two after the sound could start a step apart (4.4 s, measured). The copy is now asked for with the sound (Tap.early),
    and waits while the sound starts.
  - The 0.1.65 corrector moved the copy at the start, while the player was still in the burst; it waits now until the
    player is 6 s into the copy. And when the copy does start later, its place counts from each one's first bytes.
  After: 0.0–0.2 s on Aspen, Metro, La 100, Vorterix, 80s80s, RADIO BOB! and Radio Swiss Classic, with an odd ~1 s
  now and then on StreamTheWorld (VU · SINCRONÍA is there for it).

## 0.1.74

- iPhone (web): MENÚ → AIRPLAY opens the iPhone's list of devices from the playing element
  (webkitShowPlaybackTargetPicker; only where Safari has it), to send the sound to the Volumio, a speaker or the TV
  without Bluetooth's second compression. The meters wait for the sound: the Tap's time minus a lag, after the copy is
  kept in time. AUTO waits 2 s while the sound goes by AirPlay (the elements' webkitcurrentplaybacktargetiswireless,
  with a word when it changes) and nothing otherwise; MENÚ → VU · SINCRONÍA cycles AUTO, +0.2 s (Bluetooth), +0.4,
  +0.7, +1, +1.5, +2 (AirPlay) and +2.5 s, kept. DIAGNÓSTICO says the wait. Android's meters already wait for the
  output, Bluetooth included (Levels' lead, from the renderer).

## 0.1.73

- iPhone (web): the home-screen app on iOS 26 and later gets a frosted veil over its top from the system (WebKit bug
  301994), and the front under it looked blurred. Standing, the stereo now starts 34 px lower there (web.css
  `html.home-app`, set by web.js when `navigator.standalone`), so the veil lies over the page's black. Checked that the
  whole face still fits on 375×812, 393×852 and 440×956, both fronts. The VU and the spectrum checked against real
  stations (Aspen, 80s80s, WFMT, RADIO BOB!, ROKS), the usual way and the iPhone's (the stream's copy): both move.

## 0.1.72

- The notification, the lock screen's player and the car (media3's media button preferences): ◀◀ ▶▶ in their slots
  (the band's memories, or the songs), and in the other two places BAND (the next band from its first memory, on the
  radio) and COPIAR (Covers.query, the face's text: the found cover's names, or the station's halves, cleaned; the
  song's own on the other sources), as session commands every controller gets. What it says while the radio plays
  (RadioService.looks through ArtPlayer.look): the song big (the cover's names when there is one), "artist · station"
  under it; with no song, the station and "FM1 · 2 · MP3 192". ArtPlayer tells the session again, as shown, right after
  the stream's own words change, and when the quality becomes known. Touching it opens Deck 90 (the session's
  activity), and its status bar icon is a small car stereo (media3_notification_small_icon) instead of media3's.

## 0.1.71

- FM2's names whole on the display (twelve letters): WSM 650 and Left Coast instead of 0.1.70's WSM Nashville and Left
  Coast 70s, renamed once on a phone that has them (Bands.fm2Names, `fm2v` 3).
- The iPhone (web.js) gets the same FM2, D-dur in AAC 256 there (Safari plays no Ogg FLAC), once where Buenos Aires'
  was kept, as on Android. The PC too (deck-90 7.10.50).

## 0.1.70

- FM2 is the world's music now (Damián's choice), eight memories: classical at its best, Czech Radio's D-dur lossless
  (FLAC, CESNET's relay) and WFMT Chicago (AAC 256); country, WSM 650 Nashville (the Grand Ole Opry's), SomaFM Boot
  Liquor (MP3 320) and 1.FM Classic Country (MP3 256); rock, RADIO BOB! (Germany), Radio ROKS Classic Rock (Kyiv, MP3
  320) and SomaFM Left Coast 70s (MP3 320). Each keeps its Radio Browser name, for when its address stops answering.
  On a phone that kept FM2's memories, once (Store's `fm2v`): the first eight places get them, and a station kept
  there by hand moves to the first free place after them (Bands.fm2Renew). Buenos Aires' FM2 is `fm2Before`, still
  what the 0.1.26 replacements point to. Android only: the PC and the iPhone keep theirs.

## 0.1.69

- The cover in the now panel is placed by face.js (artPlace): centred in the band between the top line and the level
  strip, its right edge on the tags' right edge; the panel grows when it's too short for it (the double DIN's bigger
  cover overlapped the strip on Damián's tablet). Again whenever the panel, its top line or the cover change size.
- COPIAR: a tag beside the quality (only its icon on a narrow phone) and a button under the big cover copy the song as
  Spotify's search takes it best, "artist song": the found cover's names when there is one (Apple's spelling), else
  the station's halves, without brackets ("(Remastered)", "[Live]"), " - 2009 Remaster" or "feat. …". Android's
  clipboard through the bridge (`copy`); on the iPhone the page's clipboard, in the touch itself. Server, CD and USB
  songs too. The web test checks the copied text and the cover's place.

## 0.1.68

- The face: a new song or station comes into the glass without a blur (only rising and fading in), and the class goes
  once it's in; the cover fades in without turning; no brightness flash. On the iPhone (Damián's, standing, both
  fronts) the panel's text stayed a little blurred after the blurred entrance.

## 0.1.67

- Covers, checked against real stations (Aspen, Metro, Blue, Heart 80s, Swiss Jazz, Groove Salad, Jazzradio) and the
  real iTunes, on Android (Covers.kt) and on the iPhone (web.js): Aspen's "Talk Talk - It's My Life" came as the
  Extended Mix of a remix album. Extended, remixed, club and dub mixes, reworks, demos, acoustic and unplugged takes
  count only when the station says so, and on a tie the oldest record wins. Metro's "OLIVIA RODRIGO/CHAPPELL ROA -
  Expectations" (names cut short) found nothing: when a half names several artists ("A/B", "A & B", "A feat. B") the
  first one alone is asked too, in the station's store.

## 0.1.66

- The radio's covers: the song a station says ("Artist - Song", ICY or Radio Paradise) is looked up in Apple's iTunes
  Search (no key; the station's country store, then the US one), and a result counts only when its artist and song are
  the two halves of what was said, either way round (a live take, karaoke or remix only when the station said so; a
  greatest-hits collection loses to the album). Covers.kt (each song asked once, 200 kept), fed by RadioService's
  watch; the picture at 600 px goes to the notification, the lock screen and Android Auto through ArtPlayer (a
  ForwardingPlayer giving the media item its artwork) and ArtProvider's web/ (mzstatic only, cached).
- The face: the cover on the now panel's right (the radio's, or the server's, CD's and USB's own), fading in; the glass
  lit in its colour (the lively pixels of a 24 px copy weigh more); a new song or station comes into the glass from
  below, out of a blur; touching the cover opens it big over a blurred copy of itself, with the song, the artist, the
  album, the year and the station. A cover that goes waits 3 s for the next one, so the panel doesn't jump.
- iPhone (web): the same lookup in web.js (iTunes answers a page directly), the cover on the lock screen (Media Session
  artwork), and the server's album covers in the face. A test with a pretend iTunes.

## 0.1.65

- iPhone (web): Aspen's VU (FM1 102.3) was still: StreamTheWorld sends a 10 s burst, and lining the copy up by the
  burst put the player's time past everything decoded. The copy is lined up by the wall clock now (when the player
  asked for the stream and when the copy did: both get the same burst), and when the player's time still falls out of
  what's measured (it stalled a while) the copy's time moves to the nearest end and follows from there. The copy starts
  again when the player reconnects.
- iPhone: the page as tall as the window (--app-h from innerHeight, measured again on turning, coming back from another
  app or closing the keyboard): the home-screen app sometimes kept a shorter 100dvh and the face came out smaller,
  with black under it.

## 0.1.64

- iPhone (web): the meters, really. Damián's DIAGNÓSTICO (iOS 18.7, AudioContext running, Web Audio silent 8 s) is
  WebKit bug 180696: Safari never routes a stream's sound into Web Audio (analysers read zeros, the sound goes mute).
  On the iPhone (and iPad) everything now plays on the plain element from the start, and the meters come from the Tap:
  while the face is in sight a second copy of the stream (a server song: Jellyfin's MP3 of it) is read, its MP3 or
  ADTS AAC frames decoded in half-second pieces with decodeAudioData (never played) and measured as Levels.kt does
  (peaks, RMS over 8 blocks, 28 bands from a 4096-point Hann FFT), each measure kept at its time in the stream; a live
  stream is lined up by the player's download end less the server's first burst. Radio Paradise's Ogg FLAC is measured
  from its AAC 320. MENÚ → DIAGNÓSTICO turns it off (it costs the radio's data twice while the screen is on). The
  equalizer, EVEN LEVEL and the page's volume say why they can't on the iPhone.
- The site's files carry the version in their address (`?v=`), and the service worker keeps them by it: a new
  version is never served from the phone's old copy.

## 0.1.63

- iPhone (web): a watchdog for Web Audio that gives nothing (an AudioContext kept stopped, or meters at zero or frozen
  for 8 s while a station plays): the station goes on through the plain element (it sounds, without the VU), and so does
  the rest of the session. MENÚ → DIAGNÓSTICO shows how the sound goes, live (the context's state, which element, its
  time and ready state, the meters, what Safari can play), probes the page's own server for the station (status,
  kind, bytes) and lists the last events; COPIAR, and PROBAR CON VU to go back through Web Audio.

## 0.1.62

- Deck 90 for iPhone: the same face as a web app (web/), at deck-90.pages.dev behind Cloudflare Access (an email code).
  `web/src/web.js` is the Kotlin side in the page (window.Deck90Android before face.js): the radio and its memories,
  Radio Browser, SCAN, LOC, A.MEM, SERVER (Jellyfin, https), the meters (Web Audio analysers: peaks, RMS, 28 bands),
  the equalizer (biquads), EVEN LEVEL (K-weighted loudness), SLEEP, the weather, Last.fm (md5 in the page) and
  ListenBrainz, the lock screen (Media Session). `_worker.js` (Pages advanced mode) passes streams through
  (/api/stream: http stations on the https page, readable by Web Audio), reads ICY titles (/api/icy) and asks a few
  services without CORS (/api/get). `web/build.mjs` builds the site and its zip from the app's face; the tests run it
  with the worker in Node, a pretend station and a pretend Jellyfin (Chromium at an iPhone's size). CI attaches
  deck-90-web-<version>.zip to the release.

## 0.1.61

- ListenBrainz, beside Last.fm or instead of it (as deck-90 7.10.48 and Spotless 2.3.0): the same songs at the same
  moments (`Scrobbler`) go to the person's ListenBrainz profile, playing now and then a listen. MENÚ → LISTENBRAINZ
  takes the user token (VER MI TOKEN opens listenbrainz.org/settings), checked with `validate-token`; listens wait
  while offline and go together (`import`, `single` for one); a token ListenBrainz stops taking signs out and keeps
  them (`ListenBrainz.kt`). The tag over the song reads LAST.FM, LISTENBRAINZ or SCROBBLE (both).

## 0.1.60

- The radio's "Artist - Song" order: Last.fm's `track.getInfo` answers "Pro Required" since 2026-12-02, so a title
  sent the other way round ("Song - Artist") wasn't turned any more. MusicBrainz says which way round now (its count of
  recordings for each order, a second apart, with Deck 90's User-Agent); Last.fm is asked again a day later
  (`LastFm.flipped`, `mbCount`), as deck-90 7.10.47.
- The line over the song goes to two rows when it doesn't fit: on a tablet standing up "USB · 3/11 · TEMA 8/18 · RAND"
  and "HI-FI · FLAC 16/44.1" were cut with an ellipsis.

## 0.1.59

- The meters as precise as the PC's. The VU: its RMS over ~93 ms (`Levels.now`, the last 8 blocks: one block of 12 ms
  made the needles shiver and read low), the PC's needle (a damped spring, ωn 17 rad/s, ζ 0.8: ~300 ms to rise, a
  moving coil's slight overshoot; it was an exponential in dB, 440 ms), its AUTO (0 VU following the music over 6 s,
  the needles around −4 VU) and its PEAK lamp (+1 VU, or a peak within 3 dB of full scale). The spectrum: a 4096-point
  FFT as the PC's analyser (10.8 Hz a bin: the bass bands apart, they shared bins), each band the bins whose middle is
  in it (one under its lower edge was counted); a test reads a tone in every band at its level, within 1.6 dB.

## 0.1.58

- A memory is checked once for a better stream of itself, as the PC does: after half a minute playing, with its format
  and bitrate known (the decoder's, or icy-br), Radio Browser's best of that name; 1.2× better and it plays from the next
  tuning (`RadioService.hqTick`, `Store.hqChecked`). FLAC isn't checked.
- Less work for nobody, nothing seen or heard changes: the spectrum's FFT only while the face asks for it (screen off,
  app closed, a view without it: none); EVEN LEVEL's K-weighting only for the radio playing with it on
  (`Levels.loudOn`), its tick every 3 s while nothing plays; the meters' canvas not drawn again 4 s after the sound
  stopped, until it plays or changes.

## 0.1.57

- Radio Browser: nl1 and at1 are gone; its own server list (`all.api…/json/servers`) is asked once a day and tried
  first, de1, de2 and `all` after (`RadioBrowser.servers`, as deck-90 7.10.45).
- A memory whose own address died tried it first every time it was tuned (seconds of silence before the lookup): the
  address that played last (`Store.resolved`) goes first now.
- Back on the network (`registerDefaultNetworkCallback`, out of a tunnel, Wi-Fi to data): a retry that was waiting
  (up to a minute) goes at once, and a station or song that gave up (SIN SEÑAL, NO SERVER) is tried again.
- A FLAC stream Radio Browser labels OGG or not at all is known by its address or name (`RadioBrowser.codecOf`): Naim
  Radio plays in FLAC.
- Radio Paradise's FLAC mixes name their songs (its page, every 15 s, `RadioBrowser.rpChannel`/`rpNow`), so they show
  and go to Last.fm.
- EVEN LEVEL, as the PC's: the radio's stations brought down to about −16 LUFS by the player's volume, followed slowly,
  each station's level kept (`Store.gain`); BS.1770 loudness measured in `Levels` (K-weighting, `loudness()`). MENÚ →
  VOLUMEN PAREJO turns it off. SLEEP's fade goes on top of it (`Sleep.base`, `Sleep.fade`).

## 0.1.56

- FUENTE: MODE held (the DP940's and the double DIN's), the big keys' source tab touched again or held, and the new
  FUENTE key (in place of RADIO in USB, CD and SERVER) open a sheet with the six sources (`app.sources()`: RADIO, USB,
  CD, SERVER, TEL, AUX), each with how it is, the one playing lit and one not set up quieter; USB's OTRA CARPETA
  (`usbpick`) and SERVER's SERVIDOR (the sign-in) in their corner. A source touched (`src:<id>`) plays, or asks for what
  it needs (the folder, the sign-in, the permission). MODE goes through the ready ones in that order (`modeNext`), TEL
  and AUX now among them. Switching SERVER ↔ TEL doesn't play the other one's kept queue.
- SERVER with Tailscale off: an address in 100.64.0.0/10 isn't waited for when no VPN is up (`Jf.tailscaleOff`,
  ACCESS_NETWORK_STATE); the home address is tried, then the server looked for on the Wi-Fi with Jellyfin's discovery
  (UDP 7359, "who is JellyfinServer?", the one with its id, `Jf.serverId` from /System/Info/Public; its address taken
  from where the answer came). The one that answers is kept and the Tailscale one becomes the other. Not found: "NO
  TAILSCALE" (TAILSCALE OFF on the display) and a plain message instead of a connection error.

## 0.1.55

- The DM-90 front set aside for now, at Damián's request: HDB held goes DP940 ↔ double DIN again, and a face left on
  the DM-90 opens on the DP940. Its code stays (`'dm90'` out of `FRONTS`), for when it comes back.

## 0.1.54

- A tablet standing up: the DM-90's list with letters twice as big (the component's new `rowScale`, synced from
  deck-90's dm90.js: up to 18 rows of about 39 letters, `dm.cols()`, `dm.rowHeight()`; its header 1.45×). The path and
  the state wrap to two rows each if they need them (`dmWrap`; the decoder's name shortened, "android.flac"), and the
  songs' ends lose the rate ("3:10 FLAC").
- The tall keys' long words drawn narrower (`textLength`, down to 70 %) so they can be as big as the short ones.
- The VU meters side by side meet in the middle of the strip instead of sitting at its ends (a tablet lying down).

## 0.1.53

- A tablet standing up gives the DM-90 about four fifths of the height (`dmRowsFor`: up to 36 rows) and its keys a
  taller panel (`keyRoom` 160); the meters keep the strip above.
- DISP on the DM-90, in COLOR's place (COLOR is DIMMER held): the time digits show what's left, what's gone or the
  clock (`look.dmDisp`); on the radio the clock or the time on the station (`look.dmDispR`, `dmTuned`). Held: MENÚ.
- Standing up, the face asks the app for the weather once, for the state row's temperature.

## 0.1.52

- A tablet standing up: the DM-90's keys fill a taller panel (the component's new `keyRoom` option, 100 units, and
  `keysArea()`, synced from deck-90's dm90.js): two rows of about 88 units, the left column and the knob scaled to
  match. The list gives its last three rows to a blank, the sound's path (`PATH:`) and a state line (LAST.FM ON,
  SLEEP n MIN, EQ ON, the clock, the temperature and place).
- Each row's end (`state.ends`, `rowEnds` in MainActivity): the server's length and quality, the CD's mm:ss and
  CD 16/44, USB's file type, and on the radio each memory's quality and country as last heard (`Store.heard`, kept
  when it plays); the rate's decimals go so they fit the component's 15 letters. The header's right says
  `NEXT: …`, its left the place in the list.

## 0.1.51

- The DM-90 front's keys for a finger (`dmBigKeys`): the component's 29-unit keys made 42 (26–31 on the left
  column), taking the gaps between the rows; letters up to 13 and the symbols ×1.4.
- A tablet standing up: the DM-90 alone (the big keys' pad hidden), its list as long as about two thirds of the
  height allows (`dmRowsFor`: 10–30 rows, through the component's new `rows` option, synced from deck-90's
  dm90.js), the meters' strip the rest; turned, the unit is built again for its new size.
- The song's time counts on the face between the app's states (`dmL.posAt`): the app tells the position only when
  something changes, so the countdown moved every ten seconds or so.
- On the radio the digits are headed PRESET, not TRACK (`setTrackWord`, also new in the component).

## 0.1.50

- The DM-90 front's list: a row is cut to the display's width (78 letters, less the quality at its right) with "…";
  without a quality at its right the component allowed 88 and long file names ran past the glass. A lead most names
  share ("Gorillaz - "), the artist's or the first name's, goes when 70 % of the list starts with it (`dmLead`).

## 0.1.49

- A third front, the DM-90 (`look.front = 'dm90'`; HDB held cycles DP940 → double DIN → DM-90, its FRONT key goes on):
  the PC's `dm90.js` mounted in `#dmFace` with the photo, hotspots and display hidden. `dmPaint` fills it from the
  state: radio (the clock in the time digits, the memories in the list, the quality on the playing row), USB, CD
  (CD 16/44 · 1411 KBPS), SERVER/TEL and AUX (the other fronts' `*Track` states for NO DISC, READING, RIP…).
  `dmLabels` rewrites and hides its keys per source; `dmKey` maps them onto the app's keys (SOURCE: mode, SERVER →
  aux; rows: `mem`/`keep`; MUSIC… open the lists' sheet at that list). The list follows the song playing unless
  scrolled in the last 6 s; a finger drag scrolls it (`dmTouch`), a row held 1 s on the radio keeps the station there.
  DIMMER and COLOR (seven VFD colours) kept in `look`. The meters' canvas moves into `#dmStrip` above the unit:
  ESPECTRO and VU by a touch, the skin held.
- `Bridge.tick()`: the knob's and the drag's steps as a haptic tick. `Bridge.cover()`: the playing album's cover
  (SERVER/TEL through `CarArt.cover`, the CD's `Cd.art`), JPEG only, as a data: URL; `coverKey` in the state says when
  it's ready, and the DM-90 draws it in dots.
- `Store.faceLook` (`lookKeep`/`lookKept`): the face's `look` kept by the app as well as in localStorage, which could
  lose a change made just before the app closed or updated; the app's copy wins.

## 0.1.48

- USB RAND three ways (`store.usbAll`): folder shuffle, then RAND TODO (`Usb.everything`: up to 500 songs drawn from
  every disc, the one playing first, played as a queue), then in order from the song playing. Choosing a folder leaves
  RAND TODO for the folder's shuffle.
- `Disc.by`: the folder above an album (two above for "CD1"), kept in usb.json (`b`; an older file is read again once);
  shown in CARPETAS with the song count and the files' kind, in the panel and the display, and as the car's artist.
- The face's toasts last 3 s at least, 60 ms more a character, 10 s at most.

## 0.1.47

- The pad: CARPETAS held, and the view switch's USB/SERVER tab held (`.held`), send MODE held (USB: the folder
  picker; SERVER: the next source). The hold mark styles cover `.pad-views` too.

## 0.1.46

- After a rip, `Ripper.refresh`: USB is read again when its tree holds the rip's (or takes the rip's tree when none was
  chosen), the new files are handed to MediaScanner by their paths (document ids of the phone's storage or a card),
  and `Tel.stale()` makes TEL read Android's library again. The result says "YA ESTÁ EN USB".

## 0.1.45

- The first real rip (an 18-track reissue, LG GP65NB60) verified 15 tracks with confidence ~346 at a shift of +1739,
  which is the drive's offset plus the pressing's: 0.1.44 kept that as the drive's offset. Now each disc's shift is
  kept by disc id (`shifts:<drive>`), the drive's offset is the shift two other discs agree on (used for discs
  AccurateRip doesn't know), and 0.1.44's `offset:<drive>` is dropped.
- Tracks AccurateRip doesn't confirm are read again at 4× (SET CD SPEED 706 KB/s): a match replaces the file; else
  the log says whether both reads agreed (the disc reads that way) or not (damage). The per-track rip is now `once()`
  and `put()`.

## 0.1.44

- `AccurateRip.kt`: the disc's ids (id1, id2, FreeDB) and the dBAR address, the database's answer parsed per track,
  the v1 and v2 checksums (first track's first and last track's last 5 sectors left out), and the read offset found
  from the frame-450 checksum at every shift within ±2939 samples. `AccurateRipTest` (a known disc's ids, the sums
  against a BigInteger reference, offsets found from synthetic frames).
- Ripper: the offset found with the disc (votes of up to 3 tracks, weighted by confidence), else the one kept for the
  drive (INQUIRY's "VENDOR - MODEL"), else 0; each track read sample-accurate with it (sectors before the disc or past
  its audio silent); the checksums while encoding; the verdict in the result, the display (VERIFIED / AR FAIL) and
  `Deck 90 - ripeo.txt`. Cd keeps the whole TOC and the lead-out.

## 0.1.43

- RIP knows a disc already ripped: `Ripper.check` looks (once a disc, again when its names come, off the main thread)
  for its Artist/Year - Album folder in the chosen tree holding a file for every track ("yes", "part", ""); the state's
  `rip.ripped` shows RIP ✓, and RIP says it's done (with the date and folder kept by disc id) unless pressed again
  within 6 s. The folder and file names come from one place (`albumDir`, `trackFile`).

## 0.1.42

- RIP stops the player (pause and stop) instead of pausing it: a paused ExoPlayer keeps buffering from the disc, and
  the drive seeking between that and the rip read slowly. The CD's SEL prepares an idle player before playing.

## 0.1.41

- RIP faster: SET CD SPEED to the drive's maximum at the start; 75 sectors a READ CD; bulk transfers of 128 KB on
  Android 9+ (16 KB before); a reader thread a few blocks ahead of the encoder (ArrayBlockingQueue); the CD poll's TEST
  UNIT READY skipped while ripping.

## 0.1.40

- RIP: `Flac.kt`, a FLAC encoder of its own (fixed predictors 0–4 or constant, the cheapest stereo pair, partitioned
  Rice/RICE2, STREAMINFO with the MD5, VORBIS_COMMENT, PICTURE, padding), frames to a cache file and the header last;
  `FlacTest` decodes it back sample for sample (and `flac -t` / ffmpeg agree).
- `Ripper.kt`: the audio tracks read with READ CD in blocks of 24 sectors (3 tries, then sector by sector, 5 tries,
  else silence counted), MusicBrainz's tags, the Cover Art Archive's front-1200/500 cover embedded and as cover.jpg,
  written through the Storage Access Framework to the tree the person chose (`Artist/Year - Album/NN - Title.flac`).
  `RipService`, a dataSync foreground service with a wake lock and a progress notification (Cancel).
- The face: RIP in the CD's top row (held: the folder), lit with its percentage; the display and the song panel show
  the track and the progress, then the result.

## 0.1.39

- The pad reordered (index.html): `#padViews` moved above the bands as a slim segmented switch (cyan when chosen,
  no longer amber); the bottom row is SCAN, ◀◀, ▶❚❚, ▶▶, DISP, EQ, the transport bigger (`.sel` lit cyan), the
  functions `.fn` smaller; `.fn.lit` amber (EQ with `s.loud`, SCAN with `s.scan` or the source's RAND); `.held` keys
  (SCAN, DISP, SEL) carry a short line; empty memories are sunk and say "—".

## 0.1.38

- Memory keys: the number in its own grid row and the name in the rest (no more absolute number plus 0.1.33's fixed top
  padding), each key a size container, the number and the name sized with `cqh` as well as the viewport. A short key
  (the CD's, below a taller song panel) no longer cuts a two-line name; lying down the two sit side by side as before.
- CD: `CdDrive.ready()` is three-way (true, false, null while still becoming ready after its 6 s) and calls `onSpin`
  the moment the drive says "becoming ready" (ASC 04 or not ready), so `Cd.refresh` sets READING at once instead of
  keeping NO DISC through the spin-up; a drive still spinning stays READING and is asked again on the next poll, up to
  60 s before it's NO DISC.

## 0.1.37

- Voice: `Voice.kt` reads a search query (strip Google's words around it; a band said alone; a memory by its name,
  same name first, then name holding the words, then words holding the name; an artist or album named, accents and case
  aside). RadioService's `said()` answers an item with no media id and a search query in onSetMediaItems and
  onAddMediaItems: band, memory, SOURCE's music (artist: its albums' songs mixed; album; songs found), Radio Browser
  (AR first) as a tuned station, else a failed future; nothing said resumes (`resume()`, also onPlaybackResumption).
- The Assistant's `MEDIA_PLAY_FROM_SEARCH` opens MainActivity, which hands the query to the session.
- Android Auto search: the root says SEARCH_SUPPORTED; onSearch / onGetSearchResult list the band, the memories whose
  words start with those said, and SOURCE's artists, albums and songs. Test: VoiceTest.

## 0.1.36

- Face synced from deck-90 7.10.43: `setLoud(on)` on both displays. The state's `loud` (Eq on, any band not 0) feeds it,
  so LOUD lights red with a curve and is unlit on FLAT or off.

## 0.1.35

- DISP on the temperature: the day's high and low were written with ↑ and ↓, which neither the 16-segment font nor the
  dot letters have (they came out as ?): now `MAX 31° · MIN 21°`, on the double DIN's second line (`line2`, which the
  clock and temperature views also set now instead of keeping the last one), taking turns every 4 s with the place on
  the DP940's single line.
- The weather asks Open-Meteo for `weather_code` too (`wx.code`); the place is followed by the sky in words, the PC
  clock's `WX_TEXT`.

## 0.1.34

- Face synced from deck-90 87768a9: the double DIN's bottom row is laid out from its words' measured widths
  (`getComputedTextLength`), a little bigger, the clock and temperature right-aligned at the end, RAND then LOUD dropped
  when there's no room; a long quality (FLAC 16/44.1) no longer runs into LIVE.
- Landscape: the memory keys put the number beside the name (0.1.33's top padding left a short key no room for it).
  On a tablet with the double DIN in RADIO, `.stereo` becomes a grid: the face (up to 52vh × 1.8, leaving 380 px)
  and `.now` side by side, the pad under both; VU, ESPECTRO and ESTÉREO keep their layout, and so does the DP940 front.

## 0.1.33

- Removed 0.1.32's Bluetooth codec readout: `BtCodec`, the HiddenApiBypass dependency, the BLUETOOTH_CONNECT and
  BLUETOOTH permissions, `btAsk` (request 5) and the face's touch-to-ask line. Damián's tablet refused the hidden API,
  so the line only ever said "ANDROID NO LO DICE".
- Memory keys: more top padding (`clamp(26px, 7vw, 34px)`, tablets `clamp(46px, 5.2vmax, 58px)`) so the lit number
  sits above the station's name instead of over it.

## 0.1.32

- The path line wraps (up to three lines) instead of ending in an ellipsis.
- `BtCodec` (AudioPath.kt): on Bluetooth, the A2DP codec after the device's name: `BluetoothA2dp.getCodecStatus` (a
  system API) through `HiddenApiBypass` (org.lsposed.hiddenapibypass 4.3, Apache-2.0), its type (or the extended
  codec's name on Android 14+), rate and bits flags, and LDAC's quality from codec-specific 1. It needs
  BLUETOOTH_CONNECT, asked only when the line is touched (`btAsk`, request 5); a phone whose Bluetooth refuses gets
  "CÓDEC: ANDROID NO LO DICE" once and isn't asked again. Read at most every 3 s. Test: `BtCodec.describe`.
- Gradle reads Maven Central from Google's mirror first (Central answered CI with 429 twice today).

## 0.1.31

- DISP held on the face opened nothing: `key()` turned DISP's display before it reached the held check, so the hold
  only cycled the display. The held check now comes first (the pad's DISP was right).

## 0.1.30

- `AudioPath.kt`: the sound's path in a line under the song (`path` in the state): the decoder (`AnalyticsListener`:
  its name from `onAudioDecoderInitialized`, software for Android's own `c2.android.*`/`OMX.google.*`, hardware for
  the chip maker's), the format from `onAudioInputFormatChanged` ("SIN COMPRIMIR" for a CD's PCM), the PCM to the
  `AudioTrack` from `onAudioTrackInitialized` (or OFFLOAD), and where media comes out (`getAudioDevicesForAttributes`
  on Android 13+, else the likeliest output): its type and product name. The Bluetooth codec isn't public API
  (`BluetoothA2dp.getCodecStatus` is a system API), so it isn't shown. Tests: `AudioPathTest`.
- The memory keys' numbers bigger and lit (a layered glow, brighter on the one playing).

## 0.1.29

- The keys and the station under the face: the face's own fonts (`assets/face/fonts/`, SIL OFL, THIRD_PARTY.md):
  Share Tech Mono for labels and numbers (`--mono`; Android mapped "Courier New" to a typewriter face) and Barlow Semi
  Condensed for names (`--sans`), the meters' canvas letters too (redrawn once the fonts are in). The station panel:
  glass with a shine, the quality as a tag (HI-FI lit amber), ♪ before the song, and a level strip of both channels
  along its bottom (`lvL`, `lvR`, from the display's levels in the frame loop). The memory keys: the number in the
  corner, the name big and up to two lines, a light on the one playing, Vacía on an empty one. The band playing: a
  lit bar. The transport arrows bigger.
- The spectrum: ten bars (each the loudest of its share of the 28 bands) unless the meter is much wider than tall
  (lying down: fourteen), and thinner gaps.
- Last.fm (`LastFm.kt`), as on the PC (deck-90's electron/lastfm.js): the person's own API key and secret, the
  desktop auth flow (`auth.getToken`, Last.fm's page in the browser, `auth.getSession` on coming back to the app or with
  LISTO), signed calls (md5), `track.updateNowPlaying` after 5 s, `track.scrobble` from a queue (kept in the
  preferences, 50 at a time, waiting while offline). `Scrobbler` (pure, tested) follows what plays from
  `RadioService`'s 3 s watch, so it scrobbles with the screen off and in the car: a radio's "A - B" (flipped when
  Last.fm knows it the other way round, `track.getInfo` listeners as on the PC), the player's names for the rest; not
  AUX. Enough: half or 4 minutes, a radio's song 90 s. The face: MENÚ (DISP held) with the equalizer and LAST.FM; a
  LAST.FM tag beside the quality, lit red when a song goes (`lfm`, `lfmAt` in the state). Tests: `LastFmTest`.

## 0.1.28

- The equalizer (`Eq.kt`), deck-90's DE-90 (src/core/eq.js): ten bands (31 Hz … 16 kHz, ±12 dB, a low and a high
  shelf at the ends and Q 1.1 peaks between, Web Audio's biquads), half the highest boost taken off before them and a
  limiter after (-1.5 dBFS, 120 ms release), the PC's eight presets and three USER curves (`Eq.keep`). `EqProcessor`
  (a Media3 `BaseAudioProcessor`, 16-bit or float PCM) goes before the meters' tap in the player's audio sink, so
  everything the player plays is equalized (the radio, USB, CD, SERVER, TEL, Android Auto) and the meters see it; AUX
  is another app's sound and isn't. On and off cross over in 40 ms and a new curve glides in 30 ms. Kept in the
  preferences (`eq`). The face's panel (SEL held, or the new EQ key standing up): the faders (half-dB steps, two taps
  to 0), the presets, USER 1–3 (held 1 s to keep); a band moved or a curve chosen turns it on. Bridge: `eq`, `eqOn`,
  `eqUse`, `eqBand`, `eqKeep`.
- The spectrum's looks: seven more (AZUL FL, LED 3 COLORES, LED ROJO, SHOWROOM, DP940, ZAFIRO, HIELO), each with its
  own glass behind the bars and its letters' color.
- Tests: `EqTest` (off is bit-exact, flat keeps the level, a band raises its frequency and not a far one, the limiter,
  presets and USER curves, what's kept comes back).

## 0.1.27

- Android Auto: the root is three tabs, RADIO (the bands as folders, each with its first stations as subtitle), LOCALES
  and MÚSICA (USB, CD, SERVER, TEL). Android Auto shows at most four root tabs (`BROWSER_ROOT_HINTS_KEY_ROOT_CHILDREN_LIMIT`,
  usually 4) and the root had up to twelve children, so FM5, HI-FI, AM, LOCALES and the music could be dropped.
- Content style hints (`MediaConstants.EXTRAS_KEY_CONTENT_STYLE_*`): memories, LOCALES, albums and DISCOS' letters as a
  grid, the rest as lists; the root's own defaults on the `LibraryParams` returned with it (keeping `isRecent`).
- `CarArt.kt`: the car's pictures through `ArtProvider` (content://com.djkollmax.deck90.art), since Android Auto reads
  artwork only from content URIs and a picture sent as data in a list of twelve goes over the binder's limit. A memory,
  a band, a letter of DISCOS and a list without its own picture get a little DP940 display drawn with the face's own
  16-segment font (`FONT_DATA`, read from `assets/face/dp940-display.js`); the tabs and folders get Tabler icons
  (MIT, `res/drawable-nodpi/car_*.png`, see THIRD_PARTY.md); Jellyfin's and Android's album covers, a list's picture
  and the CD's cover are fetched once and kept in the cache. The memories' and the tuned station's items carry their
  display as artwork (the playing screen, the notification), the songs and albums their cover's content URI
  (`Jf.cover` stays the http address for the rest). The CD's tracks in the browse tree no longer carry the cover as
  data (twelve covers decoded to bitmaps went over the binder's limit).
- LISTAS in the car's SERVER (`jflists`, `jfplist:<id>`): the lists with how far each went (`EXTRAS_KEY_COMPLETION_*`,
  from `Jf.places()`, one call), and in each SEGUIR (`jflgo:<id>`) and its songs (`jfl:<id>:<i>`), played as the whole
  list (`listQueue`) from the place kept, not the song's album.
- Where a list is (`Jf.placeSet`) is sent by `RadioService` (every 15 s while playing, on a pause and on a new song),
  from `Store.jfList`, which the phone's lists and the car's set and any other queue clears; the activity's own sender
  is gone, so it's kept with the screen off and from the car too.
- `RadioService.menus()`, every 3 s: `notifyChildrenChanged` for MÚSICA and its folders when the USB, the CD (its
  names and cover too), the server's sign-in or TEL's permission change, and for RADIO and the bands when a memory
  changes.
- Tests: `CarArtTest` (what a display says, and that the face's script still has the font).

## 0.1.26

- The bands' stations as in deck-90 7.10.39: FM5 1–4 FluxFM, Jazzradio, Venice Classic Radio, FluxFM ChillHop (Mother
  Earth closed); FM2 1 Urbana Play 104.3 (Con Vos answers only its site's player), Delta's HLS address, "Blue FM
  100.7"; AM 2 AM 750 (Radio 10, same), "Continental 590". `Bands.renewed` replaces the kept ones that came with the
  app (by name and search), in `listFromJson`.
- HLS: `media3-exoplayer-hls`; `RadioBrowser.parse` keeps HLS (`Found.hls`); a station whose address (or last played
  one) is `.m3u8` goes to the player as `APPLICATION_M3U8` (`Store.mime`). The playlist is read through the Resolver,
  and its pieces are asked at the real address (Media3's ParsingLoadable uses the resolved URI).
- `RadioBrowser.fits`: a memory looked up by name plays only an answer with every word searched in its name (or the
  search's words together), as deck-90's `radioFits`. Tests for the three.

## 0.1.25

- The pad's song keys (more than 12: CD, USB, SERVER) are sized by `padFit`, run by a ResizeObserver on the pad as
  well as on a new song: their height was worked out only when the display's text changed, so turning the tablet
  while the room was small left the rows squashed and overlapping until the next song. Never shorter than what a key
  holds; at most 120 px, so a tall tablet shows more songs at once.

## 0.1.24

- CD names: `Cd.lookup` asks MusicBrainz again while the same disc is in (after 4, 12, 30 and 60 s) when there's no
  answer; `get` and `bytes` throw on anything but 200 and 404 (503 when MusicBrainz is busy), and the cover is asked
  three times. A disc MusicBrainz didn't know is asked again after a day (`at`), as on the PC. The first insert used
  to stay on TRACK nn until the disc was put in again.
- `Cd.onNames`: the service replaces the CD's media items when the names or the cover arrive (`replaceMediaItems`,
  same URIs, so playback goes on), for the notification and Android Auto.
- The pad's keys in CD mode are the places in the disc's list (`Cd.at`, `cd.at` in the state, `mem` by place): a
  disc whose audio starts at track 2 lit and played one key off. Test: `Cd.at`.

## 0.1.23

- The face synced from Deck 90 7.10.38: `Deck90DotText` (dot-glyphs.js) turns characters with no glyph into what
  they stand for (½ → 1/2, ² → 2, Ø → O) before the DP940 and the double DIN draw them; glyphs for ¿ and ¡.

## 0.1.22

- AUX's meters (`AuxMeter` in `Aux.kt`): Android's `Visualizer` on session 0 (the output mix), 1024-sample 8-bit
  snapshots at its max capture rate, `SCALING_MODE_AS_PLAYED`; each gives peak, RMS and Levels' 28 bands (same dB),
  served by the bridge's `levels()` and `spectrum()` while it's on. RECORD_AUDIO (asked once, on AUX) and
  MODIFY_AUDIO_SETTINGS; on only in AUX with the stereo on and the face on screen. A tablet that gives no engine, or
  silence for 6 s while the other app plays, is told once. `Levels.fft` is shared. Tests: a sine's levels and band.

## 0.1.21

- AUX works: `Store.mode` read `aux` back as `radio`, so the mode never held and the keys and the display stayed on
  the radio. The modes are `Store.MODES` now (`modeOf`, with a test). AUX also switches the stereo on when it's off.

## 0.1.20

- AUX (`Aux.kt`): a `NotificationListenerService` (`AuxListener`, switched on by the person) lets
  `MediaSessionManager.getActiveSessions` show the other apps' players; mode `aux` shows the playing one (or the last)
  on the display and in `aux` of the state, SEL/◀◀/▶▶ go to its transport controls, PWR pauses it. The face has an
  AUX hotspot on both fronts (as Deck 90 7.10.34); in AUX no band or memory is marked, and the DISC mark stays off.
- LISTAS: `Jf.lists`, `Jf.listSongs`, `Jf.place`, `Jf.placeSet` (Jellyfin playlists and the user's DisplayPreferences
  for client `deck90`, `list:<id>`, as Deck 90 7.10.36). A list plays from the song touched, the one it was left on
  from its second; while it plays, the place is sent every 15 s and on pause.
- Tests: the lists and the place both ways against the pretend Jellyfin.

## 0.1.19

- Face synced from deck-90 7.10.34: the double-DIN photo with the DP940-style buttons (same size and key places).

## 0.1.18

- Face synced from deck-90 7.10.33: the redrawn double-DIN photo (`img/front-ddin.jpg`, same size and key places).

## 0.1.17

- The lists' home took its counts from the last state, which could still be the other source's right after SOURCE
  changed (TEL showed the server's 1415 albums). `jfServer()` now gives the shown source's albums, artists and
  reading, and `jfHome` uses them.

## 0.1.16

- SERVER: `Jf.alt`, the server's other address, learnt from `/System/Info/Public`'s `LocalAddress` after signing in
  and after each library reading (kept with the token). A request whose connection is never made (refused, no route,
  connect timeout: `Jf.unreached`) is tried at `alt`, and when that answers the two swap (`swap`), so the player's
  addresses follow. The player's no-answer path asks `Jf.reach()` before it retries. Connect timeout 6 s.
- `jfList` no longer blocks on `lib.read()` when a library is kept: it reads again in the background; only an empty
  list carries an error. `Jf.why()` tells a connection that never came (Tailscale asleep, not home) from a server
  that answered too slowly.
- Face: `body[data-front]` mirrors the stereo's front; a tablet lying down with the double DIN, in VU or ESPECTRO, hides
  the song line and gives the face 38vh, doubling the meters' height.
- Tests: the home address taken over when the one in use stops answering.

## 0.1.15

- SERVER: the token goes in the `Authorization: MediaBrowser … Token=` header only (no `X-Emby-Authorization`), and
  a song's address carries it as `ApiKey` plus the same header through the resolver (`Jf.streamHeaders`): Jellyfin 12
  turns `api_key` off. A GET that gets no answer, and a POST that never connected, is asked once more after 1.5 s.
- Errors are per list: `MusicLib.fails` counts failures and `jfList` reports `error` only when it grew during that
  request (a stale `Jf.error` used to show "No contesta el servidor" on later, unrelated lists, even an empty queue);
  any answer from the server clears it. `Jf.why()` turns exceptions into the person's words; the face shows them with
  PROBAR DE NUEVO, and ENTRAR AL SERVIDOR when signed out.
- A song answering 401 no longer signs out by itself: `Jf.check()` asks `/Users/{id}`; only a 401 there does.
- Sign-in answers as soon as the token is in; the library is read afterwards and the face told (`faceJf('read')`).
  A reading waited for gives up after 3 minutes, not 1.
- `JfAlbum.artistId` holds every album artist ("id1,id2"), `by()` matches any.
- TEL: the not-music folders match whole names (`call` dropped Callejeros and Calle 13); songs under 20 s are kept
  when their album has a longer one (`Tel.shortOut`); albums get their year.
- CD: a data disc reads the last data track's file system (multisession), falling back to the first; the disc id and
  the TOC sent to MusicBrainz start at the first audio track; an MP3 CD's files get their tags as USB's do.
- Tests: `JellyfinServerTest` against a small pretend Jellyfin (sign-in, the library, a dropped connection, per-list
  errors, the 401 check, where the token goes); TEL's folders and short songs; a mixed-mode CD's disc id.

## 0.1.14

- The double-DIN front from deck-90 7.10.30 (HDB held; held again, the DP940; kept as `front` in the face's look):
  sync-face.sh copies `ddin-display.js`, `dot-glyphs.js` and `img/front-ddin.jpg`; face.js lays its keys from the
  photo's pixels (`DDIN`, the PC's `STEREO_DDIN` plus the display as `view`), builds `Deck90DoubleDin` in place of
  the DP940's display, and feeds it the second dot line (`line2`: the station, town and country; `album`: the album,
  year and place in the list), the clock and temperature, and a 20-band spectrum from Levels' 28 (`ddSpectrum`).
  The face's width follows its ratio (`--face-ratio`); a tablet lying down gives it 44vh.

## 0.1.13

- Face synced from deck-90 7.10.29: the sharper front (img/front.jpg, 4002×1078, registered onto the old one) and
  dp940-display.js's "blank cells" (a space shows its cell's unlit segments).

## 0.1.12

- A station whose stream ends by itself (its server closes the connection; ExoPlayer sees the end of the item) went
  on to the band's next memory (MEDIA_ITEM_TRANSITION_REASON_AUTO) or to STATE_ENDED: the same station is tuned
  again, at once the first time.
- While waiting to retry the player holds no wake or Wi-Fi lock (it's idle), so with the screen off the CPU slept, the
  Handler's retry never ran and the Wi-Fi could switch off: the service holds a partial wake lock and a Wi-Fi lock
  from the drop until it plays again or the person stops it, and keeps the service in the foreground meanwhile
  (onUpdateNotification with startInForegroundRequired while reconnecting): Media3 let the stopped player's service go
  to the background, where Android froze or closed it with the screen off.
- Retries go on once a minute after the 2–60 s steps, for half an hour (MAX_TRIES), instead of stopping after ~2 min.
- SERVER: an error with no HTTP answer (Wi-Fi gone, server restarting) retries the same way and resumes the song at
  its position, instead of NO SERVER at once.

## 0.1.11

- Big keys: in USB, CD and SERVER one key per song (state's memories up to 999), scrolling three rows at a time with the
  top of a fourth showing; the song playing is scrolled into view. The radio keeps its twelve memories.
- Radio drops: after the first retry (a new address from Radio Browser), tries again after 2, 4, 8, 15, 30 and 60 s with
  Now.error "RECONNECT" (RECONNECTING… on the display); half a minute playing well starts the count over. `retried`
  was never reset, so a second drop of the same station stopped on NO SIGNAL for good.
- USB: discnext/discprev with no folders computed `% 0` (ArithmeticException, the app closed).
- MÚSICA → LO QUE SUENA asked the MediaController from the list's thread (it threw; the list came empty): asked on the
  main thread (onMain). Jf.read/Tel.read asked while a reading runs wait for it instead of answering empty.
- CD EJECT runs off the main thread (CdDrive's commands are synchronized with the reads playing).
- RadioService's background executor has three threads (a slow server held LOCALES and the rest of the car's lists).
- The kept SERVER queue is parsed once, not at every refresh (four times a second).

## 0.1.10

- TEL (Tel.kt): SERVER's second source, the phone's music from MediaStore (IS_MUSIC, apps' and voice folders and
  clips under 20 s left out), grouped by ALBUM_ID with ALBUM_ARTIST, TRACK as disc×1000+n, BITRATE and (Android 14)
  samplerate/bits_per_sample. Both sources implement MusicLib, so the face's lists, the car's (root "tel") and the
  player are shared; TEL ids are "t<n>" inside the same jf: media ids, and Jf.stream/Jf.cover send them to content://
  (the song, its album art). Music.source ("srv"/"tel") is kept; MODE held in SERVER and the face's tabs switch it,
  USB going to the USB mode. READ_MEDIA_AUDIO (READ_EXTERNAL_STORAGE up to Android 12) is asked when TEL is chosen.
- USB: only what the phone plays is listed (no playlists, WMA, MIDI); the phone's own non-music folders (Android,
  WhatsApp, ringtones, recordings…) are skipped; a file the player can't parse or decode is skipped (up to three in a
  row) instead of stopping on NO USB; the picker's toast names the folders Android lets be chosen.
- SERVER: a song's artist is its performers (Artists), the album artist only without them (a compilation said
  "Various Artists"). A song the server answers with an error status is skipped (up to three in a row); a 401 signs
  out (Jf.expired) and asks to sign in again; no answer at all is still NO SERVER.
- The sign-in sheet keeps the user's name; MÚSICA's home reads the library again when it is older than 30 minutes.
- Android backup (backup_rules.xml, data_rules.xml) leaves out the jellyfin preferences, so the token stays on the phone.

## 0.1.9

- SERVER mode (Jellyfin.kt), as deck-90's DM-90 (electron/jellyfin.js): sign-in by user and password
  (/Users/AuthenticateByName); the token is kept in the app's private settings, never the password. Music libraries
  only, read in pages of 2,000 without images and cached (jellyfin-library.json, 6 h). Songs play from
  deck90://jf/<id>, which RadioService.Resolver turns into /Audio/<id>/universal with the token, so the token never
  reaches the car or the notification; the server sends the file as it is or FLAC when the phone can't play it.
- MODE: RADIO → USB → CD → SERVER. Keys as on USB; BAND steps albums in the library's order. The queue, its index
  and position are kept for the car's resumption (Store.jfQueue).
- The face: a sign-in sheet and a MÚSICA window (AL AZAR, RECIENTES, DISCOS, ARTISTAS, LO QUE SUENA, SERVIDOR, live
  search), the display's source SRV, the big keys show the songs playing.
- Android Auto: SERVER · MÚSICA with AL AZAR, RECIENTES, DISCOS and ARTISTAS by letter, an artist's albums, an
  album's songs (asked off the main thread).

## 0.1.8

- CD: a short packet ends a command's data stage (READ TOC answers fewer bytes than the 804 asked). Reading on took
  the drive's status as data, waited 10 s for a status that never came and reset the drive, over and over: the face
  stayed on READING and drives ejected the disc. After a failure the drive is left alone 15 s (Cd.resting).

## 0.1.7

- USB mode (Usb.kt): a pendrive or any folder picked with Android's folder picker (MODE held); folders with music are
  discs (songs in natural name order); the files' tags (ID3, Vorbis, MP4: title, artist, album, cover) replace the
  names once the player reads them (`replaceMediaItem`). Keys: ◀◀ ▶▶, 1–6/7–12, BAND (held: back), SCAN = RAND,
  LOC = REP (disc, song, off), EJECT reads the folder again. Android Auto: a USB folder with the discs.
- CD mode (CdDrive.kt, Cd.kt): a CD/DVD drive on USB OTG, spoken to directly (bulk-only mass storage, SCSI MMC: INQUIRY,
  TEST UNIT READY / REQUEST SENSE, READ TOC, READ CD, READ 10, START STOP UNIT). Audio tracks play as seekable WAV
  streams (cdda://track/N, CdDataSource); MusicBrainz names by disc id (the same as deck-90's cdnames.js) and the Cover
  Art Archive's cover; data discs as ISO 9660/Joliet (cdda://file/N). The drive is polled every 3 s while CD is
  chosen; a disc put in plays. Android Auto: a CD folder.
- MODE: RADIO → USB → CD; the face's slot goes to the CD. The display names the source under PLAY (Deck 90 7.10.22's
  display, patch "source").
- Power: PWR off (or SLEEP's end) shows GOOD BYE, then dims the front (a veil over the photo); HELLO on power on;
  off, only PWR, SEL, BAND and the memories act (Now.power, shared with the service).

## 0.1.6

- The display's LOCAL lights only in the LOCAL band (setRadio({ local }), from Deck 90 7.10.21's display, patch
  "local"), centred under the STEREO/MONO box; dark otherwise.

## 0.1.5

- SCAN and LOC are two keys on the stereo's face (the rocker's halves): SCAN as before, LOC new.
- LOC: a LOCAL band with the 12 most-heard stations near the phone (Radio Browser: within 40 km by coordinates, plus
  the town as region and in the name, merged by name, the best stream of each kept). Refreshed when it is more than
  12 hours old or the phone is more than 25 km away. LOC tapped goes to LOCAL and back to the band before it; held,
  the search opens with the whole area's list (also its CERCA key).
- Android Auto's root gets RADIOS LOCALES (band:LOCAL), refreshed in the background when stale.
- The WebView keeps localStorage (domStorageEnabled): the face's looks, brightness and DISP survive a restart or an
  update.
- Search results skip what the player can't play: HLS, video codecs and TV streams.

## 0.1.4

- DISP's weather where the phone is: its approximate location (ACCESS_COARSE_LOCATION, asked for the first time DISP
  shows the temperature), rounded to about a kilometre before it goes to Open-Meteo, every 15 minutes so it follows a
  trip; the place's name from Android's geocoder; the last place kept for when location is off. No fixed place left.
- The release job writes every published version's notes from NOVEDADES.md (the first four had none).
- The display synced from Deck 90 7.10.19 (patch "steady").

## 0.1.3

- The stereo's meters no longer drop for an instant when the line under the tuning changes (every 4 s, between the
  song and the station): the face called setPlayback(false) before every update, which zeroes the meters, and
  setRadio, which redraws the whole display. It now sets the mode once and tells the display only what changed: a
  new line rewrites that line, a new quality or SLEEP the footer, and only a new station or band the whole display.
- A new station drops the meter readings still queued for the old one's discarded sound.
- Out of sight (another app, the screen off) the face stops drawing and polling; the radio plays on in the service.
- The build's actions on their Node 24 versions (checkout v5, setup-java v5, upload-artifact v6, download-artifact v7).

## 0.1.2

- The meters move with the sound that is heard, not ahead of it: the tap sees the sound when it goes into the audio
  buffer (a quarter of a second or more early; more over Bluetooth), so Levels measures in ~12 ms blocks, stamps each
  with when it is heard (the renderer's buffer time minus its playing position, TimedAudioRenderer) and the page gets
  the block being heard. The audio thread reuses its buffers (no garbage 40 times a second).
- The spectrum at 60 frames a second on a mid-range phone (it dropped to 23 full screen): its peaks glow with a halo
  instead of a canvas blur, and the meters' canvas is drawn at most at 2× the screen's pixels.

## 0.1.1

- SLEEP: PWR held steps 15 → 30 → 60 → 90 minutes → off; the radio fades out over its last 10 seconds and pauses.
  It runs with the player in the service (screen off or app closed too); the minutes left take turns with the
  quality in the display's corner and show under the station. PWR off cancels it.
- SCAN held on the bottom keys (standing up, and the tablet) opens the world radio search too, as SCAN held on the
  stereo's face does.

## 0.1.0

- The radio of Deck 90 (its seven bands and twelve memories each, the PC's stations) as a Media3 library service:
  the phone and Android Auto browse and play the same player. A memory plays with its band as the list (◀◀ ▶▶
  change stations); its stream is found when played (a known address, the last one that played, or Radio
  Browser's best by codec and bitrate) and looked up again once when it fails. ICY titles are the song.
- The phone: the car stereo's front from Deck 90 (the photo, the DP940 display component, the hotspots) in a
  WebView, its keys working the radio; the meters from the player's own sound (a tee before the speakers).
- Standing up the screen is used whole: the station and song, the bands and the twelve memories as big keys (held
  keeps the playing station there), and the transport keys.
- VU and spectrum views (RADIO · VU · ESPECTRO standing up; the display touched lying down, full screen): two VU
  needles from each channel's RMS around the station's own level, with PEAK, and a 28-band analyzer (2048-point
  FFT in Levels.kt, +3 dB per octave, peaks held).
- The phone's screen redesigned as 90s hi-fi gear: brushed metal, molded keys, a recessed glass for the station;
  three VU faces and three spectrum colours, chosen by touching the meter standing up. The spectrum shows 14 wide
  bars (each the louder of two measured bands) with taller segments. The faces and scales are
  drawn once to a cached canvas, each frame only the needles and bars.
- Tablets: the stacked screen either way up (only a phone lying down shows the face alone), the face at most 30% of
  the height when wide, the memories in two rows of six, bigger letters and keys. Lying down a tablet adds
  ESTÉREO, the face alone as big as it fits (the display's tap goes RADIO → VU → ESPECTRO → ESTÉREO).
- The stereo's keys as on the PC (src/ui/stereo/stereo.js): SDM through the PC's 6 lights and 30 looks (the three
  that change the whole front too; held, the one before), HDB its four brightnesses, DISP NORMAL · HORA ·
  TEMPERATURA · HORA Y TEMPERATURA · TIEMPO (the weather from Open-Meteo), the radio line taking turns
  between the song and the station, VOL ▲ one step and ▼ three with the volume big on the display, PWR off and on,
  the PC's toasts. SCAN held opens the world radio search (Radio Browser, by name and country); a station found
  plays as a tuned station and the numbers keep it in the band.

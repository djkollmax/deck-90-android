# Deck 90 for Android

The radio of Deck 90 (github.com/djkollmax/deck-90, an Electron hi-fi rack for the PC) on the phone and in Android
Auto. Damián (djkollmax) owns it and writes in Rioplatense Spanish: what the user reads (the app's texts, toasts,
README.md) is in that Spanish (README.en.md is its English twin: change both); code, comments, commits and CHANGELOG.md are in English.

## Layout

- `app/src/main/java/com/djkollmax/deck90/`: `RadioService.kt` (the Media3 library service: the browse tree of bands
  and memories for Android Auto and the phone, the player, `Resolver` finding a memory's stream when it plays,
  `Now` for the song and problems), `Stations.kt` (the bands and their first memories, as in deck-90's
  src/core/radio.js), `RadioBrowser.kt` (the lookup and the best-stream choice, as in deck-90's main.js and
  radio.js), `Store.kt` (what's kept: memories, band and slot, resolved addresses; media ids `st:FM2:3`),
  `Levels.kt` (the meters' tap: peaks, RMS and the spectrum), `Aux.kt` (AUX: the other apps' players, through a
  notification listener; `AuxMeter`, its meters from Android's Visualizer of the mix), `CarArt.kt` (the car's pictures:
  the DP940 displays drawn with the face's font, the icons, the covers, served as content:// by `ArtProvider`), `Eq.kt` (the equalizer, the PC's DE-90: its state, `EqDsp`, and
  `EqProcessor` in the player's sound before the meters' tap), `LastFm.kt` (Last.fm: the person's API account, the
  sign-in, the scrobble queue, and `Scrobbler`, fed by RadioService's watch), `AudioPath.kt` (the line under the song: decoder, PCM, output), `Voice.kt` (what's said to Google: a memory, a band, the music, a radio of the world; RadioService's `said()` plays it), `Flac.kt` (a FLAC encoder), `Ripper.kt` (RIP: the CD to tagged FLAC in a chosen folder; `RipService`) and `AccurateRip.kt` (the rip's check and the drive's read offset),
  `MainActivity.kt` (the WebView with the face and its keys).
- `app/src/main/assets/face/`: the stereo's face. `stereo-face.css`, `dp940-display.js` and `img/front.jpg` are
  deck-90's own, copied by `scripts/sync-face.sh` (don't edit them here); `index.html`, `face.css`, `face.js` are
  this app's (the hotspots as in deck-90's src/remote/stereo.js; the portrait keys; the VU and ESPECTRO views drawn
  on a canvas).

- `web/`: Deck 90 for iPhone, the same face as a web app (deck-90.pages.dev, behind Cloudflare Access). `src/web.js` is the
  Kotlin side in the page (window.Deck90Android), `src/_worker.js` the site's worker (streams, ICY titles), `build.mjs`
  builds `web/dist` and the zip uploaded to Cloudflare Pages (dashboard upload, from Damián's Chrome).

## Checks

`./gradlew testDebugUnitTest lintDebug assembleDebug` (CI runs the same: a lint error stops the release; needs an Android SDK: `local.properties` with `sdk.dir`). The web version:
`node web/build.mjs && node --test web/test/web.test.mjs` (Playwright; PW_DIR at a folder with node_modules/playwright). The face can
be looked at in a browser (face.js stands in for the app when `Deck90Android` isn't there).

## Releases

`version.txt` holds the version. Every push to main runs the tests and builds the APK; when the version has no
release yet, the APK is signed with the app's key (the secrets DECK90_KEYSTORE_B64, DECK90_KEYSTORE_PASSWORD,
DECK90_KEY_ALIAS, DECK90_KEY_PASSWORD) and published, where Obtainium finds it. Without the key nothing is
published: a release signed with another key couldn't update the installed app. Damián lets Claude push and publish
on its own (said 2026-11-28): commit, push, and watch the run until the release is out.

Deck 90 Beta (since 0.1.83, Damián asked for it 2026-12-23): big or experimental changes go first to the `beta` branch,
which `.github/workflows/beta.yml` builds with `-Pbeta` (com.djkollmax.deck90.beta, beside Deck 90) and publishes as a
prerelease "Deck 90 Beta <version>-beta.N" (tag beta-N), with BETA.md's "Qué trae esta beta" as its notes. Damián tries
it on his tablet and phone (Claude can't hear a device); what works is merged into main and released as Deck 90. Keep
the beta branch main plus its experiments: merge main into it before each beta.

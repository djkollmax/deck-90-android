# Deck 90 for Android

[Español](README.md) · **English**

The '90s car stereo of [Deck 90](https://github.com/djkollmax/deck-90), on the phone, the tablet and in the car
(Android Auto). Free and open source.

- **The radio** with the same bands and memories as on the PC (FM1 to FM5, HI-FI and AM, twelve memories per band),
  **LOCAL** with the stations where you are, and a search of stations from all over the world.
- **Your music:** a pendrive (**USB**), **CDs** in a USB drive, the phone's own music and your **Jellyfin** server
  (**SERVER**), with the same lists as on the PC.
- **AUX:** what another app is playing, like Spotify or YouTube Music, on the display and under the stereo's keys.
- **The stereo's face**, DP940, double DIN or DM-90, with its display, its keys and its 36 looks, plus needle **VU meters**
  and a **spectrum** that measure what's playing.

To install it, see [Installing](#installing): it installs and updates with Obtainium.

The app itself speaks Rioplatense Spanish, like Deck 90 on the PC; this page explains it in English.

![The phone standing: RADIO, VU and ESPECTRO](docs/celular.jpg)

## On the phone

**Lying down**, the stereo's face fills the screen. Touching the display goes to the VU meters, then the spectrum and
back to the face.

![The phone lying down](docs/acostado.jpg)

![The VU meters, full screen](docs/acostado-vu.jpg)

![The double DIN lying down, with a song from the server](docs/doble-din.jpg)

**Standing**, the face is on top, with the station and the song in big letters below it. Further down, a switch
chooses what the screen shows, and at the foot is the usual bar: ◀◀ ▶ ❚❚ ▶▶ big in the middle, SCAN, DISP and EQ at
its ends (amber when they're on; a short line under the keys that do more when held). The switch has:

- **RADIO:** the bands and the twelve memories as big keys, with each station's name. A memory held keeps the station
  playing there.
- **VU:** two needle VU meters. Touching them changes their face: ÁMBAR, CREMA or HI-FI 90.
- **ESPECTRO:** an analyzer with thick bars (10 standing, 14 lying down). Touching it changes its colour, ten of them from '90s gear: FL 90, CIAN, ÁMBAR,
  AZUL FL, LED 3 COLORES, LED ROJO, SHOWROOM, DP940, ZAFIRO and HIELO.

The VU meters and the spectrum measure the sound coming out of the speaker, at the moment it's heard. Under the song, a
small line says the sound's path: the decoder Android uses, the audio it hands on (for example PCM 16/44.1) and where
it comes out (speaker, headphones, USB or Bluetooth, with the device's name). The Bluetooth codec (aptX HD, LDAC…)
isn't shown because Android doesn't give it to apps: it's in the Bluetooth settings or in Developer options.

### The stereo's keys

They're the same as on the PC:

- **SEL** pauses or plays again. **Held**, it opens the [equalizer](#the-equalizer).
- **BAND** changes band. Held, it keeps the station playing: A.MEM, then a number.
- **1 to 6** are the memories; held, 7 to 12.
- **◀◀ ▶▶** go to the previous or next station in the band. **SCAN** tries each for 8 seconds.
- **SCAN held** opens the world station search, by name and country. The one you touch plays, and the numbers below
  keep it in the band.
- **LOC** (next to SCAN) goes to the **LOCAL** band: the twelve most listened-to stations where you are, updated when
  you travel. LOC again goes back to the band before. **Held**, it opens the search with all the stations around (also
  **CERCA** in the search). The first time it asks for your approximate location.
- **VOL ▲** goes up one step and **▼** three. **ATT** mutes. The volume shows big on the display.
- **DISP** changes what it shows (**held**, it opens the **MENÚ**: the equalizer and [Last.fm](#lastfm)): NORMAL, the time, the temperature (where you are; the first time it asks for your
  approximate location), time and temperature, and the weather.
- **SDM** goes through the PC's 36 display colours and looks, including those that change the whole face (TOKIO,
  ESTUDIO, TITANIO). Held, it goes back to the one before.
- **HDB** changes between four brightness levels. **HDB held** switches to the **double DIN stereo**, the PC's: twice
  as tall, with a big display (the station or the song in big letters, two dot-matrix lines with the song and the
  station or the artist and the album, a spectrum analyzer, the song's progress, the time and the temperature). Held
  again, the **DM-90**, and then back to the DP940.
- **The DM-90 face** is the PC rack's music unit made a stereo: a big display with what's playing, the album cover in
  dots, the time of day (on the radio) or the song's time, and a list with the band's memories or every song of the
  disc, the folder or the queue. Touch a row and it plays; sliding a finger along the list, or turning the knob, moves
  through it, with a click you can feel. On the radio, a row held 1 second keeps the station playing there. The keys
  change with the source: on the radio FM1 to FM5, HI-FI, AM, LOCAL, WORLD (any station in the world) and MEMO; on
  the CD EJECT and RIP; on USB the folders; on the server MUSIC, ARTISTS, ALBUMS, RECENT, LISTS, QUEUE and SEARCH.
  **SOURCE** goes through RADIO, USB, CD, SERVER and AUX (held, the same as MODE held). **EQ** opens the equalizer,
  **DIMMER** and **COLOR** change the display's brightness and colour, and **FRONT** goes to the next face (held: the
  menu). Above it a strip with the spectrum: a touch switches to the VU meters and back; held, it changes their look.
  With the tablet standing up it's the DM-90 alone, taller, with a longer list and big VU meters or spectrum above;
  on a phone standing up, the big keys stay below. On the radio the digits say PRESET.
- **With the tablet standing up**, the DM-90's keys are really big and the display says more: on each row the length
  and quality (on the radio, each memory's quality and country, from the last time it played), above what comes next
  (NEXT), and below the sound's path and how everything is: Last.fm, SLEEP, the time and the temperature. The DM-90
  takes most of the screen, the spectrum or VU meters a strip above it. The list's letters are twice as big, to read it
  from afar.
- **DISP** on the DM-90 changes what the big digits say: what's left of the song, what's gone or the time (on the radio,
  the time or how long you've been on that station); held, it opens the menu. **COLOR** moved to **DIMMER** held.
- How you left the face (which one, its colours, brightness and views) is kept by the app too, so it isn't lost.
- **PWR** switches off (GOOD BYE) and on (HELLO). Held, it sets the sleep timer (**SLEEP**): 15, 30, 60 or 90
  minutes, and again to clear it. At the end the radio fades out over 10 seconds and switches off, even with the screen
  off.
- **MODE** goes from the radio to **USB**, **CD** and **SERVER**, and back to the radio.
- **AUX** (the round key on the right) goes to another app's music: see [AUX](#aux-other-apps-music).

## The equalizer

The PC's DE-90: ten bands from 31 Hz to 16 kHz, from −12 to +12 dB. **SEL held** or the **EQ** key below opens it.

- The PC's curves: **FLAT**, **ROCK**, **POP**, **JAZZ**, **CLASSIC**, **VOCAL**, **BASS** and **LOUD**.
- Three of your own: **USER 1**, **2** and **3**. Move the bands and hold a USER key to keep the curve playing there.
  Two taps on a band put it back to 0.
- It works on everything Deck 90 plays: the radio, USB, CD, SERVER, TEL and the car. Not on AUX, which is another
  app's sound. The VU meters and the spectrum measure the equalized sound, and a big boost doesn't clip.

## By voice (Google)

Tell Google **"Ok Google, play Metro on Deck 90"**, on the phone, the tablet or in the car, and Deck 90 looks for it:

- **a memory** by its name (Metro, La 100, Paradise), in any band;
- **a band**: "play FM2 on Deck 90", "HI-FI", "the local ones";
- **your music** from SERVER or TEL: an artist ("play Depeche Mode on Deck 90", their albums mixed), an album or a song;
- and if it isn't anywhere, **a radio of the world** by that name, tuned as SCAN held tunes one.

"Ok Google, play Deck 90" goes on with what played last. Pausing, skipping and the volume already worked by voice. In
the car, Android Auto's search looks for the same.

## Last.fm

As on the PC: what Deck 90 plays goes to your Last.fm profile (the radio, the CD, USB, SERVER and TEL; not AUX,
because Spotify and the other apps already do it), with the screen off and in the car too.

1. Make a Last.fm API account (free): **DISP held** → MENÚ → LAST.FM → CREAR LA CUENTA DE API.
2. Paste the **API key** and the **secret** and tap **CONECTAR**. Last.fm opens: allow Deck 90 and come back to the app.

Beside the quality, **LAST.FM** shows, lit red when a song goes. Your Last.fm password never passes through Deck 90.

## USB and CD

- **USB:** the music on a pendrive plugged in with an OTG adapter, or in a folder of the phone or its card. **MODE held
  for a second** chooses it. Each folder with music is an album. ◀◀ ▶▶ change song, 1 to 6 (and 7 to 12 held) go to a
  song, **BAND** changes folder, **SCAN** is RAND and **LOC** is REP. The display shows each file's song, artist and
  album, and its quality (FLAC 24/96, MP3 320).
- **CD:** a USB CD or DVD drive (OTG). The first time, Android asks whether Deck 90 may use it. Audio CDs play exactly
  as they are on the disc, with the song names and the cover from MusicBrainz (if there's no internet when the disc goes
  in, it asks again by itself); discs with MP3 or FLAC files play too. Below, one key per song. **EJECT** opens the
  drive. If the drive doesn't spin up, it needs more power: use a Y cable or a powered hub.

![A CD on the tablet standing: the song playing and one key per song on the disc](docs/cd.jpg)

### RIP: the CD to FLAC

With an audio CD in, **RIP** shows at the top. It copies the whole disc to **FLAC** files (lossless, exactly CD
quality) in the folder you choose: the SD card, the phone's Music or any other. The first time Android shows its folders
to choose from; then it's remembered, and **RIP held for a second** changes it.

- Each disc is kept as on the server: `Artist/Year - Album/01 - Song.flac`, with its `cover.jpg`. When it ends it shows
  up by itself in **USB** with the rest of your discs (when the rip's folder is inside USB's) and in **TEL**. When it's already
  ripped there, the key says **RIP ✓** and tells you; pressing it again rips it again.
- Each file is tagged with MusicBrainz's names (song, artist, album, album artist, year, track number and total) and
  carries the big cover inside, so Jellyfin, TEL and any player know it.
- The display and the notification show how far it's got (RIP 03/12 · 47%). It goes on with the screen off; **RIP**
  again, or Cancel in the notification, stops it. While it rips the CD doesn't play: the drive can't do both.
- The audio is read as it is on the disc and each part is tried again if it fails; a sector that can't be read (a badly
  scratched disc) is left silent, and the end says how many there were.
- **Checked with AccurateRip**, as EAC or dBpoweramp do: each track is compared with what other people ripped from the
  same disc, and the end says **VERIFICADO ✓**, which tracks don't match, or that the disc isn't in the database. A
  track that doesn't match is read again more slowly, and replaced if it matches then. The drive's read offset (the few
  samples each model reads off) is corrected by itself: measured on each disc AccurateRip knows, and calibrated for the
  rest once two discs agree. The disc's folder keeps `Deck 90 - ripeo.txt` with the drive, the offset and each
  track's result.

## SERVER: your Jellyfin music

Like the DM-90 on the PC. The first time you choose SERVER with MODE, it asks for the server's address (for example
`192.168.0.199:8096`), your user and your password. Deck 90 keeps the permission Jellyfin gives it, never the
password. To sign in again, MÚSICA → SERVIDOR.

- **SOURCE:** in SERVER, **MODE held for a second** (or the tabs at the top of MÚSICA) goes through **SERVIDOR** (your
  Jellyfin), **TELÉFONO** (TEL: all the music in the phone's or tablet's memory and SD card, from the library Android
  already keeps, with artists, albums and covers; the first time Android asks for permission to read it) and **USB**.
  What you copy to the phone shows up by itself. In the car, TEL is **TEL · MÚSICA DEL TELÉFONO**.
- **MÚSICA** (above the numbers, or EJECT) opens the lists: **AL AZAR** (shuffle), **RECIENTES** (recent),
  **DISCOS** (albums), **ARTISTAS** (artists), **LO QUE SUENA** (now playing), **LISTAS** (playlists) and the search,
  which finds artists, albums and songs as you type.
- **LISTAS** are your Jellyfin playlists, the same ones you make in the PC's DM-90 (LISTS): each goes on from the song
  and the second where you left it, on the PC or on the phone.
- ◀◀ ▶▶ change song, 1 to 6 (and 7 to 12 held) go to a song, **BAND** changes album, **SCAN** is RAND and **LOC** is
  REP.
- It plays in the file's own quality; what the phone can't play, the server sends as FLAC. A song that can't be played
  is skipped.
- **Away from home**, with [Tailscale](https://tailscale.com) on in the phone and the PC: use the PC's Tailscale
  address as the server (`100.x.x.x:8096`), which works at home and away. If Tailscale is down while you're at home,
  Deck 90 tries the home address by itself (it learns it the first time it connects). In FLAC, an hour of music is
  about 400 MB of data.

![A server playlist left on song 4, AUX with Spotify and the VU meters, and the double DIN standing](docs/musica-aux.jpg)

## AUX: other apps' music

The **AUX** key, the round one on the right of the face, works like a real stereo's auxiliary input: it shows the
music another app on the phone is playing (Spotify, YouTube Music, a podcast) and controls it from the stereo.

- The display shows the song, the artist and the app.
- **SEL** pauses or plays it, **◀◀ ▶▶** change song and **PWR** pauses it.
- **MODE** goes back to the radio.

The first time, Android asks for two permissions:

- **Notification access**, to see the other app's player. Switch Deck 90 on in that list: it only looks at what's
  playing.
- **Microphone**, so the VU meters and the spectrum follow that music. Nothing is recorded: it measures what the phone
  is playing. It's coarser than with the radio, and after the volume. Without it, or if the phone doesn't give that
  sound, the VU meters and the spectrum stay still.

## On the tablet

The same as on the phone standing, in any position and with bigger letters and keys. Lying down, the memories go in
two rows of six, each number beside its name, and **ESTÉREO** is added: the face alone, as big as it fits. Touching
the display goes back to the radio. With the double DIN, the song goes beside the face instead of under it, so the
face grows.

![The tablet lying down](docs/tablet.jpg)

## In the car (Android Auto)

Three tabs on the car's screen:

- **RADIO:** the bands, and in each its memories as a grid, every station with its own DP940 display (the band, the
  memory and the frequency).
- **LOCALES:** the stations around wherever the car is.
- **MÚSICA:** **USB**, **CD**, **SERVER** and **TEL** when they're there, with the album covers. SERVER also has the
  **LISTAS**: each shows how much of it you've heard, and **SEGUIR** goes on from the song and the second where you left
  it, in the car, on the phone or on the PC.

◀◀ ▶▶ go to the previous or next station in the band (or song), and the song the station is playing shows. Put in a CD
or a pendrive and the menu updates by itself. Android Auto runs from the phone: tablets don't have it.

## The stations

They come from [Radio Browser](https://www.radio-browser.info), as on the PC. For each station the best quality it
broadcasts is chosen: FLAC, then AAC or Opus, then MP3. HLS stations (sent in short pieces) play too, and a memory
plays only its own station: if it isn't found, it says so instead of playing another.

## Installing

With [Obtainium](https://github.com/ImranR98/Obtainium), which also keeps it up to date:

1. In Obtainium, tap **Add app** and paste `https://github.com/djkollmax/deck-90-android`.
2. Tap **Add** and then **Install**. If Play Protect warns you, choose to install anyway.

To just try it, you can also download the APK from the
[latest release](https://github.com/djkollmax/deck-90-android/releases/latest) and install it (it won't update by
itself then).

It needs Android 8 or newer. What's new in each version is in [CHANGELOG.md](CHANGELOG.md) and in each
[release](https://github.com/djkollmax/deck-90-android/releases).

### Android Auto

Android Auto only shows apps from the Play Store, unless you allow others once on the phone:

1. Settings → Android Auto (on Samsung, Settings → Connected devices → Android Auto) → scroll down to **Version** and
   tap it 10 times. Accept turning on developer settings.
2. Menu ⋮ at the top right → **Developer settings** → turn on **Unknown sources**.
3. Unplug the car and plug it in again: Deck 90 shows up among the music apps.

## Coming next

- Bringing the radio memories from the PC to the phone.
- Searching and choosing stations by voice in Android Auto.
- A better station search.
- Showing the radio on the TV from the tablet, with the tablet off.
- The song history.

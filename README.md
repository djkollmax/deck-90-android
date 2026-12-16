# Deck 90 para Android

**Español** · [English](README.en.md)

El estéreo de auto de los 90 de [Deck 90](https://github.com/djkollmax/deck-90), en el celular, la tablet y el auto
(Android Auto). Gratis y de código abierto.

- **La radio** con las mismas bandas y memorias que en la PC (FM1 a FM5, HI-FI y AM, doce memorias por banda; FM2:
  clásica, country y rock del mundo), **LOCAL**
  con las radios de donde estés y la búsqueda de radios de todo el mundo. Como en la PC, cada radio suena con su
  mejor calidad (FLAC cuando la hay; las memorias que ya tenías se revisan una vez por si hay una mejor), todas a un **volumen parejo**, con el nombre del tema (también en los FLAC de
  Radio Paradise), y si se corta la señal vuelve sola: apenas vuelve internet, o probando media hora.
- **Tu música:** un pendrive (**USB**), los **CD** de una lectora por USB, la memoria del teléfono y tu servidor
  **Jellyfin** (**SERVER**), con las mismas listas que en la PC.
- **AUX:** lo que suena en otra app, como Spotify o YouTube Music, en el display y con las teclas del estéreo.
- **El frente del estéreo**, DP940 o doble DIN, con su display, sus teclas y sus 36 looks, más **VU** de aguja y un
  **espectro** que miden lo que suena.

Para instalarla, mirá [Instalarla](#instalarla): se instala y se actualiza con Obtainium.

![El celular parado: RADIO, VU y ESPECTRO](docs/celular.jpg)

## En el celular

**Acostado**, el frente del estéreo ocupa toda la pantalla. Tocando el display pasás a los VU, después al espectro y
de vuelta al frente.

![El celular acostado](docs/acostado.jpg)

![Los VU a pantalla completa](docs/acostado-vu.jpg)

![El doble DIN acostado, con un tema del servidor](docs/doble-din.jpg)

**Parado**, arriba queda el frente y debajo la radio y el tema en grande. Más abajo, un selector elige lo que muestra
la pantalla, y al pie está la barra de siempre: ◀◀ ▶ ❚❚ ▶▶ grandes en el medio, y SCAN, DISP y EQ a los costados (en
ámbar cuando están prendidos; una rayita abajo marca las teclas que hacen algo más si las mantenés). El selector tiene:

- **RADIO:** las bandas y las doce memorias como teclas grandes, con el nombre de cada radio. Una memoria mantenida
  guarda ahí la que suena.
- **VU:** dos VU de aguja. Tocándolos cambian de cara: ÁMBAR, CREMA o HI-FI 90.
- **ESPECTRO:** un analizador de barras bien gruesas (10 parado, 14 acostado). Tocándolo cambia de color, con diez de equipos de los 90: FL 90, CIAN,
  ÁMBAR, AZUL FL, LED 3 COLORES, LED ROJO, SHOWROOM, DP940, ZAFIRO y HIELO.

Los VU y el espectro miden el sonido que sale por el parlante, en el momento en que se escucha. Debajo del tema, una
línea chica dice por dónde pasa el sonido: el decodificador que usa Android, el audio que sale de ahí (por ejemplo
PCM 16/44.1) y por dónde sale (parlante, auriculares, USB o Bluetooth, con el nombre del equipo). El códec del
Bluetooth (aptX HD, LDAC…) no aparece porque Android no se lo da a las apps: se ve en los ajustes del Bluetooth o en
Opciones de desarrollador.

**La tapa del tema.** Cuando la radio dice qué tema pasa, Deck 90 busca la tapa de ese disco (en el catálogo de Apple,
sin cuenta) y la pone al lado del tema, con el vidrio iluminado del color de la tapa. Tocándola se ve grande, con el
tema, el artista, el disco y el año; otro toque la cierra. **COPIAR** (al lado de la calidad, y abajo de la tapa grande)
copia "artista tema", limpio para pegarlo en el buscador de Spotify. En el iPhone, MENÚ → **AIRPLAY** manda el sonido
al Volumio, un parlante o la tele, y el VU y el espectro lo esperan (**VU · SINCRONÍA**). Solo aparece cuando el artista y el tema coinciden con lo que
dijo la radio, así que una tapa equivocada no sale (si la radio no dice el tema, o es un programa, no hay tapa). La
misma tapa va a la notificación, a la pantalla bloqueada y a Android Auto. En SERVER, CD y USB se ve la tapa del disco.

**El control chico** (la notificación y la pantalla bloqueada, con la pantalla apagada o la app minimizada): el tema
grande, y abajo el artista y la radio; sin tema, la radio con su banda, memoria y calidad. ◀◀ ▶▶ pasan de memoria (o de
tema), **BAND** cambia de banda y **COPIAR** copia el tema para Spotify. Tocándolo se abre Deck 90.

### Las teclas del estéreo

Son las mismas que en la PC:

- **SEL** pone pausa o vuelve a sonar. **Mantenido** abre el [ecualizador](#el-ecualizador).
- **BAND** pasa de banda. Mantenida, guarda la que suena: A.MEM y después un número.
- **1 a 6** son las memorias; mantenidos, de la 7 a la 12.
- **◀◀ ▶▶** pasan de radio dentro de la banda. **SCAN** prueba cada una 8 segundos.
- **SCAN mantenido** abre la búsqueda de radios del mundo, por nombre y país. La que tocás suena, y los números de
  abajo la guardan en la banda.
- **LOC** (al lado de SCAN) pasa a la banda **LOCAL**: las doce radios más escuchadas de donde estés, que se ponen al
  día si viajás. LOC otra vez vuelve a la banda de antes. **Mantenida**, abre la búsqueda con todas las de la zona
  (también **CERCA** en la búsqueda). La primera vez pide la ubicación aproximada.
- **VOL ▲** sube de a un paso y **▼** de a tres. **ATT** silencia. El volumen se ve grande en el display.
- **DISP** cambia lo que muestra (**mantenido** abre el **MENÚ**: el ecualizador, el **volumen parejo** de las radios, [Last.fm](#lastfm) y ListenBrainz): NORMAL, HORA, TEMPERATURA (la de donde estés; la primera vez pide la ubicación
  aproximada), HORA Y TEMPERATURA y TIEMPO.
- **SDM** recorre los 36 colores y looks del display de la PC, incluidos los que cambian el frente entero (TOKIO,
  ESTUDIO, TITANIO). Mantenido, vuelve al anterior.
- **HDB** cambia entre cuatro brillos. **HDB apretado** pasa al **estéreo doble DIN**, el de la PC: el doble de alto,
  con un display grande (la radio o el tema en letras grandes, dos líneas de puntitos con el tema y la radio o el
  artista y el disco, un analizador de espectro, el avance del tema, la hora y la temperatura). Apretado otra vez, vuelve al
  DP940.
- Cómo dejaste el frente (cuál es, sus colores, brillos y vistas) lo guarda también la app, así no se pierde.
- **PWR** apaga (GOOD BYE) y prende (HELLO). Mantenido, programa el apagado automático (**SLEEP**): 15, 30, 60 o 90
  minutos, y otra vez para sacarlo. Al final la radio baja sola en 10 segundos y se apaga, aunque la pantalla esté
  apagada.
- **MODE** pasa por las fuentes que están listas: **RADIO**, **USB**, **CD**, **SERVER**, **TEL** y **AUX** (saltea
  la que falta armar: sin carpeta, sin lectora, sin entrar al servidor o sin permiso). **MODE apretado un segundo** abre
  **FUENTE**: las seis, cómo está cada una (la carpeta, el disco, el servidor y si Tailscale está apagado), y tocando
  una pasa a esa o pide lo que le falta. Desde ahí también **OTRA CARPETA** para USB y **SERVIDOR** para entrar a
  otro. En las teclas grandes, la pestaña de la fuente (USB ▾, SERVER ▾…) tocada otra vez, o apretada, y la tecla
  **FUENTE** abren el mismo menú.
- **AUX** (el botón redondo de la derecha) pasa a la música de otra app: ver [AUX](#aux-la-música-de-otras-apps).

## El ecualizador

El DE-90 de la PC: diez bandas de 31 Hz a 16 kHz, de −12 a +12 dB. Se abre con **SEL mantenido** o con la tecla
**EQ** de abajo.

- Las curvas de la PC: **FLAT**, **ROCK**, **POP**, **JAZZ**, **CLASSIC**, **VOCAL**, **BASS** y **LOUD**.
- Tres tuyas: **USER 1**, **2** y **3**. Mové las bandas y mantené apretada una USER para guardar ahí la curva que
  suena. Dos toques en una banda la vuelven a 0.
- Vale para todo lo que suena en Deck 90: la radio, USB, CD, SERVER, TEL y el auto. No para AUX, que es el sonido de
  otra app. Los VU y el espectro miden el sonido ya ecualizado, y un refuerzo grande no satura.

## Con la voz (Google)

Decile a Google **"Ok Google, poné Metro en Deck 90"**, en el celular, en la tablet o en el auto, y Deck 90 lo busca:

- **una memoria** por su nombre (Metro, La 100, Paradise), en cualquier banda;
- **una banda**: "poné FM2 en Deck 90", "la HI-FI", "las locales";
- **tu música** de SERVER o TEL: un artista ("poné Depeche Mode en Deck 90", sus discos mezclados), un disco o un tema;
- y si no está en ninguna parte, **una radio del mundo** con ese nombre, que se sintoniza como con SCAN mantenido.

"Ok Google, poné Deck 90" sigue con lo último que sonaba. Pausar, pasar de tema y el volumen ya andaban con la voz. En
el auto, la lupa de Android Auto busca lo mismo.

## Last.fm

Como en la PC: manda a tu perfil de Last.fm lo que suena en Deck 90 (la radio, el CD, USB, SERVER y TEL; AUX no,
porque Spotify y las otras apps ya lo hacen solas), también con la pantalla apagada y en el auto.

1. Creá una cuenta de API en Last.fm (gratis): **DISP mantenido** → MENÚ → LAST.FM → CREAR LA CUENTA DE API.
2. Pegá la **API key** y el **secret** y tocá **CONECTAR**. Se abre Last.fm: autorizá a Deck 90 y volvé a la app.

Al lado de la calidad aparece **LAST.FM**, que se prende en rojo cuando manda un tema. Tu contraseña de Last.fm nunca
pasa por Deck 90.

### ListenBrainz

Lo mismo, en los mismos momentos, en tu perfil de [ListenBrainz](https://listenbrainz.org) (gratis, de los de
MusicBrainz), solo o junto con Last.fm. No pide cuenta de API: **DISP mantenido** → MENÚ → LISTENBRAINZ → **VER MI
TOKEN**, copiá el *User token*, pegalo y tocá **CONECTAR**. Arriba dice **LISTENBRAINZ** (o **SCROBBLE** si están los dos).

## USB y CD

- **USB:** la música de un pendrive enchufado con un adaptador OTG, o de una carpeta del celular o de la tarjeta.
  **FUENTE → USB** (MODE apretado) la elige, y **OTRA CARPETA** la cambia. Cada carpeta con música es un disco. ◀◀ ▶▶ pasan de tema, 1 a 6 (y 7 a 12
  manteniendo) van a un tema, **BAND** pasa de carpeta, **SCAN** es RAND y **LOC** es REP. El display muestra el tema,
  el artista y el disco de cada archivo, y la calidad (FLAC 24/96, MP3 320).
- **CD:** una lectora de CD o DVD por USB (OTG). La primera vez Android pregunta si Deck 90 puede usarla. Los CD de
  música suenan tal cual están en el disco, con los nombres de los temas y la tapa de MusicBrainz (si no hay internet
  cuando entra el disco, los vuelve a buscar solo); los discos con MP3 o FLAC también. Abajo, una tecla por tema.
  **EJECT** abre la lectora. Si la lectora no arranca, le falta corriente: usá un cable en Y o un hub con fuente.

![Un CD en la tablet parada: el tema que suena y una tecla por cada tema del disco](docs/cd.jpg)

### RIP: el CD a FLAC

Con un CD de audio puesto, arriba aparece **RIP**. Lo copia entero a archivos **FLAC** (sin pérdida, calidad CD exacta)
en la carpeta que elijas: la tarjeta SD, Música del teléfono o la que quieras. La primera vez Android te muestra sus
carpetas para elegirla; después la recuerda, y **RIP apretado un segundo** la cambia.

- Cada disco queda como en el servidor: `Artista/Año - Disco/01 - Tema.flac`, con su `cover.jpg`. Al terminar aparece
  solo en **USB** con el resto de tus discos (si la carpeta del ripeo está dentro de la de USB) y en **TEL**. Si ya está ripeado
  en esa carpeta, la tecla dice **RIP ✓** y te avisa; tocándola otra vez lo hace de nuevo.
- Cada archivo va tagueado con los nombres de MusicBrainz (tema, artista, disco, artista del disco, año, número de tema
  y total) y con la tapa grande adentro, así lo reconocen Jellyfin, TEL y cualquier reproductor.
- El display y la notificación muestran por dónde va (RIP 03/12 · 47%). Sigue con la pantalla apagada; **RIP** de
  nuevo, o Cancelar en la notificación, lo corta. Mientras ripea el CD no suena: la lectora no puede las dos cosas.
- El audio se lee tal como está en el disco y cada parte se reintenta si falla; si un sector no se puede leer (un disco
  muy rayado), queda en silencio y al final te dice cuántos fueron.
- **Verificado con AccurateRip**, como en EAC o dBpoweramp: cada tema se compara con lo que ripearon otras personas del
  mismo disco y al final te dice **VERIFICADO ✓**, qué temas no coinciden, o que el disco no está en la base. Un tema
  que no coincide se vuelve a leer más despacio, y si coincide se reemplaza. El corrimiento de la lectora (las pocas
  muestras que cada modelo lee corrido) se corrige solo: con los discos que AccurateRip conoce se mide en cada uno, y
  queda calibrado para los demás cuando dos discos coinciden. En la carpeta del disco queda `Deck 90 - ripeo.txt` con la lectora,
  el offset y el resultado de cada tema.

## SERVER: tu música de Jellyfin

Como el DM-90 de la PC. La primera vez que elegís SERVER con MODE, pide la dirección del servidor (por ejemplo
`192.168.0.199:8096`), el usuario y la contraseña. Deck 90 guarda el permiso que le da Jellyfin, nunca la contraseña.
Para entrar de nuevo, MÚSICA → SERVIDOR.

- **Fuera de casa, con Tailscale:** si Tailscale está apagado en el celular, Deck 90 no se queda esperando esa
  dirección: prueba la de casa y busca el servidor en el Wi-Fi solo (Jellyfin contesta quién es), y sigue con la que
  contesta. Si no lo encuentra, el display dice **TAILSCALE OFF**: prendelo, o conectate al Wi-Fi de casa.

- **TEL:** en **FUENTE** (MODE apretado), o con las pestañas de arriba de MÚSICA, se elige **SERVIDOR** (tu
  Jellyfin), **TELÉFONO** (TEL: toda la música de la memoria del celular o la tablet y de la tarjeta SD, de la
  biblioteca que Android ya tiene armada, con artistas, discos y tapas; la primera vez Android pide permiso para leerla)
  y **USB**. Lo que copies al teléfono aparece solo. En el auto, TEL está como **TEL · MÚSICA DEL TELÉFONO**.
- **MÚSICA** (arriba de los números, o EJECT) abre las listas: **AL AZAR**, **RECIENTES**, **DISCOS**, **ARTISTAS**,
  **LO QUE SUENA**, **LISTAS** y la búsqueda, que encuentra artistas, discos y temas mientras escribís.
- **LISTAS** son las listas de tu Jellyfin, las mismas que hacés en el DM-90 de la PC (LISTS): cada una sigue en el tema
  y el segundo donde la dejaste, en la PC o en el celular.
- ◀◀ ▶▶ pasan de tema, 1 a 6 (y 7 a 12 manteniendo) van a un tema, **BAND** pasa de disco, **SCAN** es RAND y **LOC**
  es REP.
- Suena en la calidad del archivo; lo que el celular no reproduce, el servidor lo manda como FLAC. Un tema que no se
  puede tocar se saltea.
- **Fuera de casa**, con [Tailscale](https://tailscale.com) prendido en el celular y en la PC: poné como servidor la
  dirección de Tailscale de la PC (`100.x.x.x:8096`), que anda en casa y afuera. Si Tailscale se cae estando en casa, Deck 90
  prueba sola la dirección de la casa (la aprende la primera vez que se conecta). En FLAC, una hora de música son unos 400 MB de datos.

![Una lista del servidor que quedó en el tema 4, AUX con Spotify y el VU, y el doble DIN parado](docs/musica-aux.jpg)

## AUX: la música de otras apps

El botón **AUX**, el redondo de la derecha del frente, es como la entrada auxiliar de un estéreo de verdad: muestra la
música que suena en otra app del teléfono (Spotify, YouTube Music, un podcast) y la maneja desde el estéreo.

- El display muestra el tema, el artista y la app.
- **SEL** la pausa o la sigue, **◀◀ ▶▶** pasan de tema y **PWR** la pausa.
- **MODE** pasa a la fuente siguiente.

La primera vez Android pide dos permisos:

- **Acceso a notificaciones**, para ver el reproductor de la otra app. Prendé Deck 90 en esa lista: solo mira qué suena.
- **Micrófono**, para que el VU y el espectro sigan esa música. No graba nada: mide lo que suena en el teléfono. La
  medida es más gruesa que con la radio y va después del volumen. Si no lo das, o el teléfono no entrega ese sonido, el
  VU y el espectro quedan quietos.

## En la tablet

Lo mismo que en el celular parado, en cualquier posición y con letras y teclas más grandes. Acostada, las memorias van
en dos filas de seis, con el número al lado del nombre, y se suma **ESTÉREO**: el frente solo, lo más grande que entra.
Tocando el display volvés a la radio. Con el doble DIN, el tema va al costado del frente en vez de abajo, así el frente
se agranda.

![La tablet acostada](docs/tablet.jpg)

## En el auto (Android Auto)

Tres pestañas en la pantalla del auto:

- **RADIO:** las bandas, y en cada una sus memorias en grilla, cada radio con su display del DP940 (la banda, la
  memoria y la frecuencia).
- **LOCALES:** las radios de la zona por donde va el auto.
- **MÚSICA:** **USB**, **CD**, **SERVER** y **TEL** cuando están, con las tapas de los discos. En SERVER están también
  las **LISTAS**: cada una muestra cuánto escuchaste, y **SEGUIR** sigue en el tema y el segundo donde la dejaste, en el
  auto, en el celular o en la PC.

◀◀ ▶▶ pasan de radio dentro de la banda (o de tema), y se ve el tema que pasa la radio, con la tapa de su disco. Si metés un CD o un pendrive,
el menú se actualiza solo. Android Auto funciona desde el celular: las tablets no lo tienen.

## Las radios

Salen de [Radio Browser](https://www.radio-browser.info), como en la PC. De cada radio se elige la mejor calidad que
transmite: FLAC, después AAC u Opus, después MP3. Suenan también las que transmiten en HLS (de a pedacitos), y una
memoria solo toca su radio: si no la encuentra, avisa en vez de poner otra.

## Instalarla

Con [Obtainium](https://github.com/ImranR98/Obtainium), que además la mantiene actualizada:

1. En Obtainium, tocá **Agregar app** y pegá `https://github.com/djkollmax/deck-90-android`.
2. Tocá **Agregar** y después **Instalar**. Si Play Protect avisa, elegí instalar de todas formas.

Si solo querés probarla, también podés bajar el APK de la
[última versión](https://github.com/djkollmax/deck-90-android/releases/latest) e instalarlo (así no se actualiza
sola).

Pide Android 8 o más nuevo. Las novedades de cada versión están en [NOVEDADES.md](NOVEDADES.md) y en cada
[versión publicada](https://github.com/djkollmax/deck-90-android/releases).

### Android Auto

Android Auto muestra solo las apps de Play Store, salvo que lo habilites una vez en el celular:

1. Ajustes → Android Auto (en Samsung, Ajustes → Dispositivos conectados → Android Auto) → bajá hasta **Versión** y
   tocala 10 veces. Aceptá activar los ajustes de desarrollador.
2. Menú ⋮ arriba a la derecha → **Ajustes de desarrollador** → activá **Fuentes desconocidas**.
3. Desconectá y volvé a conectar el auto: Deck 90 aparece entre las apps de música.

## En el iPhone (versión web)

El mismo frente, en el iPhone o el iPad, como una página que se agrega a la pantalla de inicio y queda con su ícono:
**https://deck-90.pages.dev**. Está protegida: entra solo el mail habilitado, con un código que manda Cloudflare (dura
un mes por equipo).

1. Abrila en **Safari**, poné tu mail, tocá *Send login code* y escribí el código que te llega.
2. **Compartir → Agregar a inicio**. Abrila siempre desde ese ícono (puede pedirte el código una vez más).
3. La primera vez, tocá cualquier tecla: el iPhone deja sonar una página recién después de un toque.

Tiene la radio (memorias, bandas, SCAN, la búsqueda del mundo, LOC), SERVER, el VU y el espectro, ATT, AIRPLAY,
SLEEP, el clima, Last.fm y ListenBrainz, las tapas de los temas (también en la pantalla bloqueada), y los frentes y looks del display. Las radios pasan por el
servidor de la página, así suenan también las que no tienen https y se ven en el VU; las HLS suenan directo, sin VU ni
ecualizador. **SERVER** necesita que tu Jellyfin tenga https: en la PC, `tailscale serve --bg 8096` (una vez) y en el
iPhone la dirección `https://max-3090.<tu red>.ts.net`, con Tailscale prendido.

Lo que el iPhone no deja: que una página cambie el volumen (VOL lo avisa: se usan los botones del costado; ATT sí silencia), el ecualizador y VOLUMEN PAREJO, USB, el CD, TEL (la app Música), AUX, CarPlay y Siri. En un iPad con iPadOS 26 VOL sí anda. **MENÚ → SONIDO DECK 90** (apagado de entrada) hace sonar la radio por Deck 90 mientras la pantalla está prendida, y ahí andan VOL, el ecualizador, VOLUMEN PAREJO y el VU justo; mientras suena así la pantalla queda prendida; por AirPlay vuelve a sonar directo, con el volumen del iPhone, y para escucharla con el iPhone bloqueado hay que apagarlo (bloqueado, el iPhone frena la página). Necesita iOS 26. Todo lo que guarda (memorias, el
permiso del servidor, Last.fm y ListenBrainz) queda solo en ese iPhone. El código está en `web/`: `node web/build.mjs`
arma el sitio desde el mismo frente de la app y `node --test web/test/web.test.mjs` lo prueba.

## Lo que viene

- Pasar las memorias de radio de la PC al celular.
- Buscar y elegir radios por voz en Android Auto.
- Una búsqueda de radios mejor.
- Ver la radio en la tele desde la tablet, con la tablet apagada.
- El historial de temas.

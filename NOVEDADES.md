# Novedades

## 0.1.83 — 2026-12-26

### Corregido
- **El reproductor nuevo, ahora sí con sonido.** Lo que en la 0.1.81 dejaba la app muda no era el sonido: con la
  versión nueva del reproductor (Media3 1.11), Google cambió cómo se conecta la pantalla con el reproductor, y Deck 90
  quedaba sin permiso para elegir y poner una radio, desde la cara, el auto o la notificación. Ya está arreglado y
  probado en la Deck 90 Beta. Vuelven las mejoras de la 0.1.81: un año de arreglos de Google para la música en segundo
  plano, la notificación y Android Auto (en el auto, sin barra de avance en las radios en vivo).
- **La notificación sigue prendida mientras una radio se reconecta**, también con el reproductor nuevo.

### Mejorado
- **Las teclas grandes dicen más:** debajo del nombre de cada memoria, la calidad con la que se escuchó la última vez
  (*AAC 64*, *MP3 128*), y el país cuando no es de Argentina y la tecla es ancha; debajo de un tema del CD o del
  servidor, lo que dura.
- **La luz del que suena** va en el rincón de la tecla, sin pisar un nombre largo. En MENÚ, los nombres quedan en una
  sola línea.
- **Deck 90 Beta:** una app aparte, al lado de Deck 90, para probar primero lo nuevo (ver BETA.md).

## 0.1.82 — 2026-12-23

### Corregido
- **Vuelve a sonar.** La 0.1.81 traía una versión nueva del reproductor (Media3) con la que la app no se escuchaba.
  Volví al reproductor de antes, el que andaba. El ícono con los colores del tema queda.

## 0.1.81 — 2026-12-23

### Mejorado
- **El reproductor de la app, actualizado** (Media3, de la versión 1.5 a la 1.11): un año de arreglos de Google para la
  música en segundo plano, la notificación y Android Auto. En el auto ya no aparece una barra de avance en las radios
  en vivo.
- **Ícono con los colores del tema:** en Android 13 o más nuevo, si usás íconos temáticos, el de Deck 90 toma el color
  de tu fondo de pantalla como los demás.

## 0.1.80 — 2026-12-23

### Corregido
- **Las actualizaciones van a seguir instalándose.** La forma en que la app numeraba sus versiones para Android se
  iba a trabar en unas semanas (al pasar de la 0.1.99): desde ahí Android podía rechazar la actualización y Obtainium
  no iba a poder instalarla. Ya está arreglado.
- **Si Android cierra la pantalla de Deck 90 por falta de memoria** (puede pasar en sesiones muy largas), ahora se
  vuelve a abrir sola y la radio sigue sonando. Antes se cerraba la app entera y se cortaba la música.

## 0.1.75 — 2026-12-15

### Corregido
- **iPhone: el VU y el espectro van con la música en todas las radios.** Antes, la misma radio a veces iba justo y a
  veces adelantada o atrasada, según cómo se conectara. Era por tres cosas, y las tres se arreglaron:
  - Aspen, Metro y La 100 mandan a cada oyente a uno de sus servidores, y el sonido y la copia que mueve el VU podían
    caer en servidores distintos. Ahora van los dos al mismo.
  - Algunas radios (como Vorterix) mandan de entrada varios segundos ya pasados, y la copia, al pedirse más tarde,
    podía arrancar en otro punto. Ahora se piden juntos.
  - Un ajuste automático corría el VU sin razón al arrancar.

## 0.1.74 — 2026-12-15

### Nuevo
- **iPhone · AIRPLAY** en el MENÚ: abre la lista de equipos del iPhone para mandar el sonido al Volumio, a un parlante
  o a la tele, sin la compresión extra del Bluetooth.
- **VU · SINCRONÍA** en el MENÚ: el VU y el espectro esperan al sonido. En AUTO esperan 2 segundos cuando suena por
  AirPlay y nada en el iPhone. Si con Bluetooth o AirPlay ves que van adelantados o atrasados, tocalo para elegir otra
  espera (+0,2 s Bluetooth … +2,5 s).

## 0.1.73 — 2026-12-14

### Corregido
- **iPhone:** la parte de arriba del frente se veía borrosa. Es un velo que iOS pone arriba de las apps web de la
  pantalla de inicio (no es de Deck 90). Ahora, con el celular parado, el estéreo empieza un poco más abajo y el velo
  queda sobre negro.

## 0.1.72 — 2026-12-13

### Nuevo
- **El control chico** (la notificación y la pantalla bloqueada) está más completo:
  - Muestra el tema grande, y abajo el artista y la radio. Sin tema, la radio con su banda, memoria y calidad
    ("FM1 · 2 · MP3 192").
  - ◀◀ ▶▶ pasan de memoria (o de tema). **BAND** cambia de banda y **COPIAR** copia el tema para buscarlo en Spotify.
  - Tocándolo se abre Deck 90, y arriba, en la barra, aparece un estéreo chiquito en vez del ▶ de siempre.

## 0.1.71 — 2026-12-12

### Cambios
- FM2 también en el **iPhone** (y en la PC). En el iPhone, D-dur suena en AAC 256, porque Safari no reproduce ese FLAC.
- Dos nombres más cortos para que entren enteros en el display: **WSM 650** y **Left Coast**.

## 0.1.70 — 2026-12-12

### Nuevo
- **FM2, música del mundo:**
  1. **ČRo D-dur** (Radio Checa, clásica, en FLAC sin pérdida)
  2. **WFMT Chicago** (clásica, AAC 256)
  3. **WSM 650 Nashville** (la radio del Grand Ole Opry, country)
  4. **Boot Liquor** (SomaFM, country y americana, MP3 320)
  5. **1.FM Classic Country** (MP3 256)
  6. **RADIO BOB!** (rock de Alemania)
  7. **ROKS Classic Rock** (Kiev, MP3 320)
  8. **Left Coast 70s** (SomaFM, rock de los 70, MP3 320)
- Si ya tenías memorias en FM2, se reemplazan una sola vez. Si en esos lugares había una radio que guardaste vos, pasa
  al primer lugar libre del 9 al 12.

## 0.1.69 — 2026-12-11

### Nuevo
- **COPIAR:** al lado de la calidad hay un botón que copia el tema para buscarlo en Spotify (o donde quieras): copia
  "artista tema", sin agregados como "(Remastered)", "[Live]" o "feat.", que confunden al buscador. Si encontró la tapa,
  usa los nombres bien escritos del disco. También está abajo de la tapa grande, y anda con los temas del servidor, el
  CD y el USB.

### Corregido
- La tapa queda centrada en el panel, alineada con las etiquetas de arriba, sin pisar las barritas de nivel (en la
  tablet y en DOBLE DIN se montaba).

## 0.1.68 — 2026-12-11

### Corregido
- **iPhone:** con el celular parado, el texto del panel (la radio y el tema) quedaba apenas borroso después de que
  entraba un tema nuevo. Ahora entra sin desenfoque y queda nítido.

## 0.1.67 — 2026-12-11

### Corregido
- **Tapas más certeras**, probadas con radios de verdad: ya no aparece la tapa de un remix o una versión extendida
  cuando la radio pasa el tema original, y aparecen también cuando la radio nombra varios artistas cortados (como
  Metro: "OLIVIA RODRIGO/CHAPPELL ROA").

## 0.1.66 — 2026-12-11

### Nuevo
- **La tapa del tema que pasa la radio.** Cuando la radio dice qué tema suena, aparece la tapa de su disco al lado del
  tema, y el vidrio se ilumina del color de la tapa. Tocándola se ve grande, con el tema, el artista, el disco y el año.
  Solo sale cuando coincide con lo que dijo la radio, así que no aparecen tapas equivocadas.
- La tapa va también a la notificación, a la pantalla bloqueada y a **Android Auto**. En el **iPhone**, a la pantalla
  bloqueada.
- Cada tema nuevo entra al vidrio con una animación suave. En SERVER, CD y USB se ve la tapa del disco.

## 0.1.65 — 2026-12-10

### Corregido
- **iPhone:** el VU de Aspen (FM1 102.3) no se movía: esa radio manda de golpe los primeros 10 segundos y la copia
  quedaba fuera de tiempo. Ahora se acomoda sola, también si la radio se traba un rato.
- **iPhone:** a veces la pantalla quedaba más chica, con negro abajo. Ahora ocupa siempre todo el alto, también al
  girar el iPhone o al volver de otra app.

## 0.1.64 — 2026-12-10

### Corregido
- **iPhone: el VU y el espectro andan.** Safari no deja que una página mida el sonido de una radio (y si lo intenta, la
  deja muda), así que ahora la radio suena directo y el VU sale de una copia del stream que se lee aparte mientras la
  pantalla está prendida. Lo mismo con los temas del SERVER. Se puede apagar en MENÚ → DIAGNÓSTICO (usa el doble de
  datos con la pantalla prendida). En el iPhone no hay ecualizador ni volumen parejo: Safari no deja tocar el sonido.

## 0.1.63 — 2026-12-10

### Corregido
- **iPhone:** si el iPhone no deja pasar el sonido de la radio por la parte que mide el VU, la radio sigue sonando
  igual (sin VU) en vez de quedarse muda. En MENÚ hay un **DIAGNÓSTICO** que muestra cómo está sonando, para mandárselo
  a Claude y corregirlo.

## 0.1.62 — 2026-12-10

### Nuevo
- **Deck 90 en el iPhone:** el mismo frente como página web para agregar a la pantalla de inicio del iPhone o el iPad,
  en deck-90.pages.dev, protegida con un código al mail. Tiene la radio, SERVER, VU, espectro, ecualizador, SLEEP,
  LOC, el clima, Last.fm y ListenBrainz. USB, el CD, TEL y AUX no, porque el iPhone no los deja usar desde una página.

## 0.1.48 — 2026-12-01

### Nuevo
- **RAND TODO en USB:** RAND ahora tiene tres pasos. El primero mezcla los temas de la carpeta, el segundo (RAND TODO)
  mezcla temas de todas las carpetas y el tercero vuelve al orden, en la carpeta del tema que está sonando. Si elegís
  una carpeta mientras está RAND TODO, vuelve a mezclar solo esa.
- **La banda de cada disco:** en CARPETAS, abajo del nombre del disco, aparece la banda (la carpeta de arriba, como
  queda con RIP: Artista/Año - Disco), cuántos temas tiene y el tipo de archivo (FLAC, MP3…). La banda también se ve en
  el panel y en el display mientras suena.

### Cambiado
- **Los mensajes de abajo duran más:** por lo menos 3 segundos, y más cuanto más largos (hasta 10).

## 0.1.47 — 2026-12-01

### Nuevo
- **CARPETAS apretado un segundo**, o la tecla **USB** de arriba apretada, hace lo mismo que MODE apretado en USB:
  abre el selector de carpetas de Android para elegir otra carpeta de música. En SERVER, la tecla SERVER apretada
  pasa a la otra fuente, igual que MODE. Las dos llevan la rayita de "se puede mantener".

## 0.1.46 — 2026-11-30

### Nuevo
- **El disco ripeado aparece solo con los demás:** al terminar, si la carpeta del ripeo está dentro de la de USB, USB se
  vuelve a leer y el disco nuevo queda en la lista con el resto. Si todavía no elegiste carpeta de USB, la del ripeo
  pasa a ser la de USB. También se le avisa a Android, así aparece en TEL sin esperar.

## 0.1.45 — 2026-11-30

### Cambiado
- **RIP: los temas que AccurateRip no confirma se leen otra vez, más despacio** (a 4×, como hacen los programas de PC
  con un disco rayado). Si en la segunda lectura coinciden, se reemplaza el archivo. Si no, el ripeo.txt te dice si la
  lectora lo leyó igual las dos veces (el disco es así, otro prensado) o distinto (rayas o suciedad en esa parte).
- **El offset de la lectora se calibra bien:** el corrimiento que se encuentra con un disco incluye el de su prensado
  (una reedición puede estar corrida miles de muestras), así que ahora se usa solo para ese disco. El de la lectora
  queda calibrado cuando dos discos distintos coinciden, y es el que se usa con los discos que AccurateRip no conoce.

## 0.1.44 — 2026-11-30

### Nuevo
- **RIP verificado con AccurateRip**, como en EAC o dBpoweramp: cada tema se compara con lo que ripearon otras personas
  del mismo disco y al final el display dice **VERIFIED** (o qué temas no coinciden, o que el disco no está en la base).
- **El offset de la lectora** se detecta solo con el primer disco que AccurateRip conozca, queda guardado para tu
  lectora y se corrige al ripear, así los archivos son idénticos bit a bit a los de cualquier otra lectora.
- En la carpeta de cada disco queda **Deck 90 - ripeo.txt**, con la lectora, el offset y el resultado de cada tema.

## 0.1.43 — 2026-11-30

### Nuevo
- **RIP sabe si ya ripeaste el disco:** si en la carpeta elegida ya están todos sus temas, la tecla dice **RIP ✓** y al
  tocarla te avisa "este disco ya está ripeado" (con la fecha y la carpeta). Si igual lo querés hacer de nuevo, tocá RIP
  otra vez antes de 6 segundos.

## 0.1.42 — 2026-11-30

### Arreglado
- **RIP lento si estaba sonando el CD:** al apretar RIP la música se pausaba, pero el reproductor seguía leyendo del
  disco por adelantado, y la lectora iba y venía entre lo que sonaba y lo que se ripeaba. Ahora RIP para la música del
  todo, y después SEL la vuelve a tocar desde donde estaba.

## 0.1.41 — 2026-11-30

### Cambiado
- **RIP más rápido:** al empezar le pide a la lectora su velocidad máxima, lee un segundo de sonido por vez en tramos
  más grandes (en Android 9 o más nuevo) y lee el próximo pedazo mientras comprime el anterior. Mientras ripea, Deck 90
  tampoco le pregunta a la lectora cada 3 segundos si sigue el disco.

## 0.1.40 — 2026-11-30

### Nuevo
- **RIP: el CD a FLAC.** Con un CD de audio puesto, arriba aparece RIP. Copia el disco entero a FLAC (sin pérdida) en la
  carpeta que elijas (la tarjeta SD, Música o la que quieras), como `Artista/Año - Disco/01 - Tema.flac` con su
  `cover.jpg`. Cada archivo va tagueado con los nombres de MusicBrainz y con la tapa grande adentro. El display y la
  notificación muestran por dónde va, sigue con la pantalla apagada, RIP de nuevo lo cancela y RIP apretado un segundo
  cambia la carpeta.

## 0.1.39 — 2026-11-30

### Cambiado
- **Las teclas, ordenadas:** RADIO / VU / ESPECTRO (y ESTÉREO acostada) pasa a ser un selector finito arriba de las
  bandas, porque elige qué muestra la pantalla. Abajo quedan solo los controles.
- **La barra de abajo:** ◀◀ ▶ ❚❚ ▶▶ grandes en el centro, con play/pausa resaltado, y SCAN, DISP y EQ más chicos a los
  costados.
- **Un color por idea:** celeste es lo elegido (la vista, la banda, la memoria) y ámbar lo prendido: EQ cuando el
  ecualizador tiene una curva, SCAN mientras recorre las radios (RAND en CD, USB y SERVER).
- **Las memorias vacías** quedan hundidas y apagadas, con un "—", así las que tienen radio resaltan solas.
- **Una rayita** abajo de SCAN, DISP y play/pausa marca las teclas que hacen algo más si las mantenés apretadas.

## 0.1.38 — 2026-11-29

### Arreglado
- **Las teclas con nombres largos:** en el CD (y en SERVER, USB o TEL), cuando las teclas son más bajas, un nombre de dos
  líneas como "House Lights" o "Stop for a Minute" quedaba cortado por abajo. Ahora el número y el nombre se acomodan
  al alto de cada tecla y el nombre entra entero, en el teléfono y en la tablet, parada o acostada.
- **El CD mientras carga:** al poner un disco, el display decía NO DISC hasta que la lectora terminaba de arrancar.
  Ahora dice READING apenas la lectora avisa que hay un disco girando, y sigue así hasta que lee la lista de temas.

## 0.1.37 — 2026-11-28

### Nuevo
- **Con la voz:** "Ok Google, poné Metro en Deck 90" pone esa memoria, en cualquier banda. También funciona con una
  banda ("poné FM2"), con tu música de SERVER o TEL (un artista, un disco o un tema) y, si no lo encuentra, con una
  radio del mundo con ese nombre. "Poné Deck 90" sigue con lo último. Anda en el celular, en la tablet y en el auto, y
  en Android Auto la lupa busca lo mismo.

## 0.1.36 — 2026-11-28

### Cambiado
- **LOUD en rojo con el ecualizador:** en el display del estéreo, LOUD se prende en rojo cuando el ecualizador está
  prendido con una curva (ROCK, POP, la tuya…) y queda apagado en FLAT o con el ecualizador apagado. Igual en la PC.

## 0.1.35 — 2026-11-28

### Arreglado
- **DISP en TEMPERATURA:** la máxima y la mínima salían como "?31° ?21°", porque el display no tiene flechas. Ahora
  dicen MAX 31° · MIN 21°. En el doble DIN van en la línea de abajo; en el DP940 se turnan cada 4 segundos con el lugar.

### Nuevo
- **El clima en palabras** al lado del lugar: QUILMES · DESPEJADO (o NUBLADO, LLUVIA, TORMENTA…), igual que el reloj
  de la PC.

## 0.1.34 — 2026-11-28

### Cambiado
- **La tablet acostada con el doble DIN:** el tema, la calidad y la línea del sonido van al costado del estéreo en vez
  de abajo, así el frente queda más grande y las teclas conservan su alto.
- **Las memorias acostadas:** el número va al lado del nombre (en la 0.1.33 el nombre no entraba).
- **La fila de abajo del display del doble DIN:** letras un poco más grandes, repartidas según lo que mide cada una,
  con la hora y la temperatura a la derecha. Si no entra todo, se va primero RAND y después LOUD.

### Arreglado
- **FLAC 16/44.1 y LIVE** ya no se pegan en el display del doble DIN.

## 0.1.33 — 2026-11-28

### Cambiado
- **Sin el códec del Bluetooth:** Android no se lo da a las apps (en la tablet decía ANDROID NO LO DICE), así que esa
  parte se fue, y con ella el permiso de Dispositivos cercanos. El códec se ve en los ajustes del Bluetooth del equipo
  o en Opciones de desarrollador → Códec de audio Bluetooth.

### Arreglado
- **Las memorias:** el número grande ya no se monta sobre el nombre de la radio; el nombre va debajo.

## 0.1.32 — 2026-11-28

### Cambiado
- **La línea del sonido, entera:** ya no se corta; si no entra, sigue en el renglón de abajo.

### Nuevo
- **El códec del Bluetooth** (SBC, AAC, aptX, aptX HD, LDAC…) al final de esa línea, encendido en ámbar, con su
  frecuencia y bits (y en LDAC, su calidad: 990K, 660K, 330K o ABR). Android no lo da por la vía normal, así que se
  lee por otro camino: la primera vez la línea dice TOCÁ PARA VER EL CÓDEC y, al tocarla, Android pide el permiso de
  Dispositivos cercanos. Si el teléfono no lo deja leer igual, la línea dice ANDROID NO LO DICE.

## 0.1.31 — 2026-11-28

### Arreglado
- **DISP mantenido en el frente del estéreo** abre el MENÚ, igual que la tecla DISP de abajo (antes solo cambiaba lo
  que muestra el display).

## 0.1.30 — 2026-11-28

### Nuevo
- **Por dónde pasa el sonido:** debajo del tema, una línea chica con el decodificador que Android le dio a Deck 90
  (su nombre, y si es el de Android, por software, o el del chip del teléfono, por hardware), el audio que sale de
  ahí (por ejemplo PCM 16/44.1) y por dónde sale: el parlante, auriculares, un DAC por USB o un equipo Bluetooth con
  su nombre. El códec del Bluetooth (SBC, AAC, aptX, LDAC) no aparece: Android no se lo dice a las apps, solo en las
  opciones de desarrollador.

### Cambiado
- Los números de las memorias, más grandes y encendidos como en un display.

## 0.1.29 — 2026-11-28

### Cambiado
- **La parte de abajo del estéreo, renovada:** letras nuevas, de equipo de audio, en vez de la de máquina de escribir
  que ponía Android. La radio que suena va en grande, el tema con su ♪ y la calidad como etiqueta (HI-FI en ámbar), y
  abajo una tira con el nivel de los dos canales. Las memorias tienen el número en la esquina, el nombre de la radio
  grande y en dos renglones si hace falta, y una luz en la que suena; las vacías dicen Vacía. La banda que suena tiene
  su rayita encendida.
- **El espectro con barras bien gruesas:** diez en vez de catorce, con el celular o la tablet parados (acostados, con
  el espectro bien ancho, siguen siendo catorce), y menos espacio entre barra y barra.

### Nuevo
- **Last.fm:** manda a tu perfil lo que suena en Deck 90, como en la PC: la radio, el CD, USB, SERVER y TEL (AUX no:
  Spotify y las otras apps ya lo hacen solas). Se configura en **MENÚ**, que se abre con **DISP mantenido**: pegás la
  API key y el secret de tu cuenta de API de Last.fm (gratis), tocás CONECTAR, autorizás a Deck 90 en Last.fm y al
  volver queda conectado. Al lado de la calidad aparece LAST.FM, que se prende en rojo cuando manda un tema. Sigue
  mandando con la pantalla apagada y en el auto; sin internet, los temas esperan y se mandan después.
- **MENÚ** (DISP mantenido) también abre el ecualizador.

## 0.1.28 — 2026-11-28

### Nuevo
- **Ecualizador DE-90, el de la PC:** diez bandas de 31 Hz a 16 kHz, ±12 dB, con las curvas de la PC (FLAT, ROCK,
  POP, JAZZ, CLASSIC, VOCAL, BASS, LOUD) y tres tuyas, USER 1, 2 y 3 (mantenelas apretadas para guardar la curva que
  suena). Se abre con **SEL mantenido** o con la tecla **EQ** de abajo. Vale para todo lo que suena en Deck 90: la
  radio, USB, CD, SERVER, TEL y el auto; no para AUX, que es el sonido de otra app. Los VU y el espectro miden el
  sonido ya ecualizado, y un refuerzo grande no satura.
- **Siete colores nuevos para el espectro**, de equipos de los 90: AZUL FL, LED 3 COLORES, LED ROJO, SHOWROOM, DP940
  (el film magenta del estéreo), ZAFIRO y HIELO. Se cambian tocando el espectro, como antes.

## 0.1.27 — 2026-11-27

### Cambiado
- **Android Auto, reordenado en tres pestañas: RADIO, LOCALES y MÚSICA.** El auto muestra cuatro pestañas como mucho
  y Deck 90 le mandaba hasta doce, así que FM5, HI-FI, AM, LOCALES y toda la música podían no aparecer. Ahora las bandas
  están adentro de RADIO, y USB, CD, SERVER y TEL adentro de MÚSICA.
- **Cada radio tiene su display:** en el auto las memorias van en grilla, cada una con un display del DP940 (el film
  magenta y las letras de 16 segmentos) con la banda, la memoria y la frecuencia. Lo mismo en la pantalla de lo que
  suena, en la notificación y en la pantalla bloqueada. Las bandas, las letras de DISCOS y las listas también tienen el
  suyo, y las carpetas sus íconos.
- **Las tapas de los discos se ven en el auto:** las del servidor, las del teléfono y la del CD, también en las listas.

### Nuevo
- **LISTAS en el auto:** en MÚSICA → SERVER están tus listas de Jellyfin, con cuánto escuchaste de cada una. Adentro,
  **SEGUIR** sigue en el tema y el segundo donde la dejaste (en el auto, en el celular o en la PC), y tocando un tema
  suena la lista desde ahí, no el disco.
- Dónde quedó una lista se guarda aunque la pantalla esté apagada o la pongas desde el auto.

### Arreglado
- **El menú del auto se actualiza solo:** si metés un CD o un pendrive, entrás al servidor, llegan los nombres del CD
  o guardás una radio en el celular, el auto lo muestra sin tener que salir y volver a entrar.

## 0.1.26 — 2026-11-26

### Cambiado
- **Revisé una por una las radios que vienen con la app.** Mother Earth cerró: en FM5 1 a 4 ahora están FluxFM,
  Jazzradio, Venice Classic Radio y FluxFM ChillHop, todas a 320 kbps. Con Vos y Radio 10 ya solo se escuchan desde
  sus páginas: en su lugar van Urbana Play 104.3 (FM2 1) y AM 750 (AM 2). Delta, Blue y Continental vuelven a sonar.
  Si las tenías guardadas, se cambian solas; las que guardaste vos buscándolas quedan como están (como en Deck 90
  7.10.39).

### Nuevo
- **Radios en HLS:** suenan también las que transmiten de a pedacitos, como Delta y Urbana.

### Arreglado
- **Una memoria ya no toca otra radio:** "Radio 10" ponía una radio de Chaco. Ahora, si la radio que busca no aparece,
  avisa en vez de poner cualquier otra.

## 0.1.25 — 2026-11-25

### Arreglado
- **Las teclas de temas de abajo ya no quedan aplastadas al girar la tablet:** con un disco o una carpeta de más de
  12 temas, girar la pantalla podía dejarlas chicas y encimadas, con el resto de la pantalla vacía, hasta el tema
  siguiente. Ahora se acomodan solas cada vez que cambia el espacio, y en una tablet parada entran más temas a la
  vista.

## 0.1.24 — 2026-11-25

### Arreglado
- **Los nombres de los temas de un CD** ya no dependen de la primera vez: si la tablet todavía no tenía internet o
  MusicBrainz tardaba en contestar, el disco quedaba en TRACK 01, TRACK 02… hasta sacarlo y volverlo a meter. Ahora
  los pide de nuevo solo, mientras el disco esté puesto. Un disco que MusicBrainz no conocía se vuelve a buscar al
  día siguiente.
- **Los temas que ya están sonando toman los nombres** cuando llegan: la notificación, la pantalla bloqueada y el auto
  dejan de decir TRACK 03.
- **Las teclas de temas de abajo** con un CD que empieza en la pista 2 (los que traen una parte de datos primero)
  estaban corridas en uno: la marcada no era la que sonaba y cada tecla tocaba la de al lado. Ahora coinciden.

## 0.1.23 — 2026-11-24

### Arreglado
- **El display ya no pone "?" en lugar de un signo que no tiene:** "½ Full" se lee 1/2 FULL, ² es 2, Ø es O, y en el
  doble DIN se ven bien ¿ y ¡ (como en Deck 90 7.10.38).

## 0.1.22 — 2026-11-23

### Nuevo
- **El VU y el espectro en AUX:** ahora siguen la música de Spotify o de la app que suene. La primera vez que entrás
  a AUX, Android pide el permiso del micrófono: no graba nada, Deck 90 mide lo que suena en la tablet. La medida es
  más gruesa que la de la radio y va después del volumen de la tablet (con el volumen bajo, la aguja se mueve
  menos). Si no das el permiso quedan quietos, como antes; si la tablet no entrega ese sonido, Deck 90 te avisa una
  vez.

## 0.1.21 — 2026-11-23

### Arreglado
- **AUX** no hacía nada: la app se olvidaba al instante de que estaba en AUX y volvía a la radio, así que el display
  no mostraba la música de la otra app y SEL y ◀◀ ▶▶ no la manejaban. Ahora sí. Además AUX prende el estéreo si
  estaba apagado.

## 0.1.20 — 2026-11-23

### Nuevo
- **AUX:** el botón redondo de la derecha del frente pasa a la música de otra app del teléfono (Spotify, YouTube
  Music, un podcast). El display muestra el tema y la app, **SEL** la pausa o la sigue y ◀◀ ▶▶ pasan de tema. La
  primera vez Android pide permiso: prendé Deck 90 en la lista (solo mira qué suena). El VU y el espectro no se
  mueven con esa música: Android no deja que una app escuche el sonido de otra.
- **LISTAS en MÚSICA (servidor):** las listas de tu Jellyfin, las mismas del DM-90 de la PC. Cada una sigue en el tema
  y el segundo donde la dejaste, en la PC o en el celular.

## 0.1.19 — 2026-11-22

### Mejor
- **El doble DIN con los botones del single DIN** (el de la PC 7.10.34): lentes de acrílico lisas con borde fino
  oscuro y teclas negras abajo. Todo en el mismo lugar.

## 0.1.18 — 2026-11-22

### Mejor
- **El frente del doble DIN, redibujado** (el de la PC 7.10.33): botones con más profundidad y brillo, letras nítidas.
  Las teclas quedan en el mismo lugar.

## 0.1.17 — 2026-11-22

### Arreglado
- **TELÉFONO mostraba los números del servidor** (cuántos discos y artistas) justo al cambiar de pestaña. Las listas ya
  eran las del teléfono; ahora los números también.

## 0.1.16 — 2026-11-22

### Arreglado
- **SERVER sin Tailscale:** la app aprende la dirección de casa de tu Jellyfin (se la da el mismo servidor) y, si la de
  Tailscale no contesta (por ejemplo, porque la tablet se reinició y Tailscale no arrancó), prueba sola por la de casa
  y se queda con la que ande. Lo mismo al revés, fuera de casa. También los temas que estaban sonando.
- **Los temas de un disco ya no esperan a que se relea toda la biblioteca:** las listas salen de lo guardado y la
  biblioteca se actualiza atrás. El aviso dice si el servidor no contesta (¿Tailscale está prendido?) o si contesta
  pero tarda demasiado.

### Mejor
- **Doble DIN con la tablet acostada:** en VU y ESPECTRO los medidores tienen el doble de alto. Como el display ya dice
  el tema, el renglón de abajo se va y el frente se achica un poco.

## 0.1.15 — 2026-11-22

### Arreglado
- **SERVER ya no dice "no contesta" por algo viejo:** cada lista dice lo que le pasó a ella; si el servidor no contestó
  una vez y después sí, las listas que siguen andan sin el cartel. Y lo dice en castellano (¿está prendido?, ¿el celular
  está en la misma red o en Tailscale?), con **PROBAR DE NUEVO** para pedirla otra vez.
- **Una pregunta al servidor que se cae se hace de nuevo** (el Wi-Fi que se despierta, una conexión vieja que la red
  cortó), en vez de dejar la lista vacía.
- **Un tema que el servidor no manda ya no te saca del servidor:** antes, con eso solo, había que entrar de nuevo con la
  contraseña. Ahora se pregunta si el servidor te sigue reconociendo, y si sí, pasa al tema siguiente.
- **Listo para Jellyfin 12:** la clave va como Jellyfin pide ahora (la forma vieja, que la 12 apaga, dejaba los temas sin
  sonar y pedía entrar de nuevo).
- **Entrar al servidor es al toque:** las listas se abren enseguida y la biblioteca se lee atrás ("Leyendo la
  biblioteca…"); antes "Entrando…" esperaba a que se leyera toda.
- **Un disco de dos artistas aparece en los dos** dentro de ARTISTAS.
- **TEL:** Callejeros, Calle 13 y toda carpeta que empezara con "call" quedaban afuera (se las confundía con las
  grabaciones de llamadas). Las intros cortas de un disco (menos de 20 segundos) ahora están. Los discos muestran su año.
- **CD de MP3:** un disco grabado en varias sesiones muestra todos sus archivos (antes, solo los de la primera); los
  temas dicen su nombre, artista y disco de sus etiquetas, como en USB. Un CD que empieza con una pista de datos
  encuentra su nombre en MusicBrainz.

## 0.1.14 — 2026-11-22

### Nuevo
- **El estéreo doble DIN, el de la PC** (**HDB apretado** un segundo; otra vez, el DP940): el doble de alto, con un
  display grande que muestra la radio o el tema en letras grandes y, abajo, dos líneas de puntitos (el tema y la radio
  con su ciudad; o el artista y el disco, su año y el lugar en la lista), un analizador de espectro, el avance del tema,
  y siempre la hora y la temperatura. Todos los colores de SDM le quedan. En el celular parado queda arriba, más grande;
  en la tablet acostada, con ESTÉREO, ocupa toda la pantalla.

## 0.1.13 — 2026-11-21

### Mejor
- **El frente del estéreo, más nítido:** la foto nueva de la PC, al doble de definición. Las teclas quedan en el mismo
  lugar.
- **El display muestra los espacios entre palabras** con sus segmentos apagados, como las demás letras (antes quedaban
  vacíos).

## 0.1.12 — 2026-11-20

### Arreglos
- **La radio ya no se queda callada después de un rato.** Algunas radios cortan la transmisión cada tanto: antes el
  estéreo pasaba solo a la memoria siguiente o se quedaba quieto. Ahora vuelve a sintonizar la misma radio al toque.
- **Con la pantalla apagada, la reconexión funciona:** mientras espera para volver a probar, la tablet o el celular no
  se duermen, no apagan el Wi‑Fi y Android no cierra la app (antes, si se cortaba con la pantalla apagada, no volvía
  nunca). Y sigue probando una
  vez por minuto durante media hora, no solo dos minutos.
- **El servidor también se reconecta:** si se corta el Wi‑Fi o el servidor tarda, sigue el mismo tema desde donde
  estaba, en vez de quedar en NO SERVER.

## 0.1.11 — 2026-11-20

### Nuevo
- **Las teclas grandes de los temas muestran todos los temas**, no solo 12: deslizás hacia abajo y aparecen el 13, el
  14… (asoma la fila de abajo para que se note que hay más). Vale para el pendrive, el CD, el servidor y el teléfono,
  y el tema que suena se acomoda solo a la vista. En la radio siguen las 12 memorias.

### Arreglos
- **La radio que se corta se vuelve a sintonizar sola**, cada vez más espaciado (como el RECONECTANDO de la PC), y el
  display dice RECONNECTING… Antes, si una radio se cortaba dos veces, quedaba en NO SIGNAL hasta tocarla.
- USB: ◀ CARPETA y CARPETA ▶ sin pendrive cerraban la app. Ahora te piden elegirlo.
- MÚSICA → LO QUE SUENA salía vacío: ahora muestra los temas que suenan.
- La primera vez que abrís DISCOS o ARTISTAS, mientras se lee la biblioteca, ya no sale vacío: espera y los muestra.
- CD: EJECT ya no congela la pantalla mientras la lectora termina de leer.
- En el auto, un servidor lento ya no traba las otras listas (radios locales, el teléfono).
- MODE a USB mientras lee la carpeta queda en USB.

## 0.1.10 — 2026-11-19

### Nuevo
- **TEL: la música del teléfono, la tablet y la tarjeta SD.** En SERVER, **MODE apretado un segundo** (o las pestañas
  **SERVIDOR · TELÉFONO · USB** arriba de MÚSICA) cambia de fuente. TELÉFONO usa la biblioteca de música que Android ya
  tiene armada: toda la música de la memoria y de la SD, con **AL AZAR, RECIENTES, DISCOS, ARTISTAS** y la búsqueda,
  igual que tu Jellyfin. No hay que elegir carpetas y lo que copies aparece solo. La primera vez Android pide permiso
  para leer la música. En el auto aparece como **TEL · MÚSICA DEL TELÉFONO**, y el display dice **TEL** abajo de PLAY.
- Sin servidor: en la pantalla para entrar a Jellyfin, **¿SIN SERVIDOR? LA MÚSICA DEL TELÉFONO**.

### Arreglos en USB
- Un archivo que el celular no puede tocar (o dañado) se saltea, en vez de parar todo con NO USB.
- Ya no aparecen como temas las listas (.m3u, .pls), los .wma ni los MIDI, ni las carpetas del teléfono que no son
  música (las notas de voz de WhatsApp, los tonos, las alarmas, las grabaciones).
- Al elegir la carpeta dice cuál: Android no deja elegir la memoria del teléfono entera, así que es la carpeta **Music**
  (o el pendrive, o la tarjeta SD entera).

### Arreglos en SERVER
- Un tema de un compilado ahora dice **quién lo canta**, no "Various Artists".
- Si el servidor no puede mandar un tema (un archivo dañado o que no puede convertir), **pasa al siguiente** en vez de
  quedarse en NO SERVER. Si el servidor ya no te reconoce, pide entrar de nuevo.
- Para entrar de nuevo ya está puesto tu usuario: solo falta la contraseña.
- Los discos nuevos que agregás al servidor aparecen solos (la biblioteca se lee otra vez cada media hora al abrir
  MÚSICA; antes tardaba hasta 6 horas).
- La copia de seguridad de Android ya no guarda el permiso del servidor: en un celular nuevo se entra otra vez.

## 0.1.9 — 2026-11-18

### Nuevo
- **SERVER: tu música de Jellyfin, como el DM-90 de la PC.** MODE pasa ahora de RADIO a USB, CD y **SERVER**. La
  primera vez pide la dirección del servidor, el usuario y la contraseña; Deck 90 guarda el permiso que da Jellyfin,
  nunca la contraseña.
- **MÚSICA** (la tecla de arriba, o EJECT) abre las listas: **AL AZAR** (100 temas de toda la biblioteca),
  **RECIENTES**, **DISCOS**, **ARTISTAS**, **LO QUE SUENA** y una búsqueda que encuentra artistas, discos y temas
  mientras escribís.
- Suena en la calidad del archivo (FLAC 24/96, MP3 320); lo que el celular no reproduce (ALAC, WMA) el servidor lo
  manda como FLAC.
- Las teclas como en USB: ◀◀ ▶▶ pasan de tema, 1 a 6 (y 7 a 12 manteniendo) van a un tema, **BAND** pasa al disco
  siguiente (mantenida, al anterior), **SCAN** es RAND y **LOC** es REP.
- **En Android Auto**, la carpeta **SERVER · MÚSICA**: al azar, recientes, discos y artistas por letra.
- Fuera de casa anda con **Tailscale** prendido en el celular: poné como servidor la dirección de Tailscale de la PC.

## 0.1.8 — 2026-11-14

### Arreglos
- **El CD se quedaba en LEYENDO y la lectora expulsaba el disco.** Al leer la lista de temas, la app esperaba más
  datos de los que manda la lectora, y después de esperar la reiniciaba, una y otra vez. Ahora lee la lista entera y
  sigue. Si algo falla, deja tranquila a la lectora unos segundos antes de volver a probar.

## 0.1.7 — 2026-11-14

### Nuevo
- **USB: la música de un pendrive.** Enchufalo al celular o a la tablet (con un adaptador OTG) y apretá **MODE**
  un segundo para elegirlo; también sirve una carpeta del celular o de la tarjeta de memoria. Cada carpeta con música
  es un disco: ◀◀ ▶▶ pasan de tema, 1 a 6 (y 7 a 12 manteniendo) van a un tema, BAND pasa de carpeta (mantenido, a la
  anterior), SCAN es RAND y LOC es REP. En el display se ven el tema, el artista y el disco (los de cada archivo) y la
  calidad, como FLAC 24/96. Parado, las teclas de arriba pasan de carpeta y **CARPETAS** las muestra todas.
- **CD: una lectora de CD o DVD por USB.** Enchufala con un adaptador OTG y elegí CD con MODE (o tocá la ranura del
  CD). La primera vez Android pregunta si Deck 90 puede usar la lectora. Los CD de música suenan tal cual están en el
  disco, con los nombres de los temas y la tapa (de MusicBrainz, como el DC-90 de la PC); los discos con MP3 o FLAC
  también. EJECT abre la lectora. Muchas lectoras piden más corriente de la que da un celular: si no arranca, usá un
  cable en Y o un hub USB con fuente.
- **MODE pasa de RADIO a USB, a CD y de vuelta a la radio.** En Android Auto aparecen las carpetas **USB** y **CD**.
- **Apagado de verdad:** PWR dice **GOOD BYE** y el frente queda en penumbra; al final del SLEEP, lo mismo. Al prender
  dice **HELLO**. Apagado, solo prenden PWR, SEL, BAND y las memorias.

## 0.1.6 — 2026-11-14

### Cambios
- **LOCAL en el display se prende solo en la banda LOCAL:** en rojo con las radios de donde estás; en las demás bandas
  queda apagado (antes estaba siempre prendido). Además está un poco más a la derecha, debajo del recuadro de STEREO
  y MONO.

## 0.1.5 — 2026-11-13

### Nuevo
- **SCAN y LOC son dos teclas:** en el frente del estéreo, la mitad izquierda es SCAN (tocada prueba cada radio 8
  segundos; mantenida, la búsqueda del mundo) y la derecha es LOC.
- **LOC, las radios de donde estés:** tocada, pasa a la banda **LOCAL**, con las doce radios más escuchadas cerca del
  celular (la primera vez pide la ubicación aproximada); LOC otra vez vuelve a la banda de antes. Mantenida, abre la
  búsqueda con todas las radios de la zona. Si viajás, LOCAL se pone al día sola: en Mar del Plata, las de Mar del
  Plata; en Londres, las de Londres.
- **RADIOS LOCALES en Android Auto:** una carpeta más, con las de la zona donde va el auto.
- **CERCA en la búsqueda:** la misma lista de la zona, desde la búsqueda.

### Arreglos
- **El display recuerda cómo lo dejaste** (SDM, HDB, DISP, la cara de los VU y el color del espectro) aunque se
  actualice o cierres la app.
- **La búsqueda ya no muestra radios que no suenan:** las de video y las listas por segmentos (HLS) quedan afuera.

## 0.1.4 — 2026-11-13

### Cambios
- **La temperatura de donde estés:** DISP en TEMPERATURA (o HORA Y TEMPERATURA) muestra el clima de donde está el
  celular, con el nombre del lugar, y lo sigue si viajás. La primera vez pide la ubicación aproximada: alcanza con la
  ciudad. Si no la das, DISP dice NO WEATHER.
- **Las notas de cada versión en GitHub** dicen qué cambió, también las de las versiones anteriores.

## 0.1.3 — 2026-11-13

### Arreglos
- **Los vúmetros del estéreo ya no se cortan cada unos segundos.** Cuando cambiaba la línea de abajo de la sintonía
  (el tema y la radio se alternan), bajaban a cero un instante y volvían a subir. Ahora se quedan firmes, y el
  display redibuja solo lo que cambió.
- **Al cambiar de radio** ya no aparece por un instante en los vúmetros el sonido de la radio anterior.

### Cambios
- **Menos batería:** con otra app adelante o la pantalla apagada, la pantalla de la radio deja de dibujarse. La radio
  sigue sonando igual.

## 0.1.2 — 2026-11-12

### Arreglos
- **Los vúmetros y el espectro van con el sonido que escuchás**, no un cuarto de segundo antes (más con Bluetooth):
  cada medición espera el momento en que ese sonido sale por el parlante.
- **El espectro fluido:** a pantalla completa, acostado, se trababa en celulares de gama media. Ahora va a 60 cuadros
  por segundo.

## 0.1.1 — 2026-11-12

### Nuevo
- **Apagado automático (SLEEP):** mantené PWR un segundo y elegís 15, 30, 60 o 90 minutos, o sin apagado. Al final
  la radio baja sola en 10 segundos y se apaga, aunque la pantalla esté apagada. Los minutos que faltan se ven en el
  display.

### Arreglos
- **SCAN mantenido en las teclas de abajo** (celular parado y tablet) abre la búsqueda de radios del mundo, como en
  el frente del estéreo.

## 0.1.0 — 2026-11-12

### Nuevo
- **La radio de Deck 90 en el celular, la tablet y el auto:** las mismas bandas y memorias que en la PC (FM1 a FM5,
  HI-FI y AM, doce memorias por banda), con la mejor calidad que transmite cada radio.
- **El frente del estéreo del auto con su display,** con las mismas teclas que en la PC: SDM con sus 36 colores y
  looks, HDB, DISP (hora, temperatura, tiempo), A.MEM, SCAN, VOL, ATT y PWR.
- **Buscar cualquier radio del mundo:** SCAN mantenido, por nombre y país.
- **VU y espectro** del sonido que sale por el parlante: dos VU de aguja con tres caras y un espectro con tres
  colores.
- **Celular parado:** la radio y el tema en grande, y las bandas y memorias como teclas grandes.
- **Tablet:** todo más grande en cualquier posición; acostada suma ESTÉREO, el frente solo a pantalla completa.
- **Android Auto:** las bandas y las memorias en la pantalla del auto, con el tema que pasa la radio.

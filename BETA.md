# Deck 90 Beta

Una segunda app, **Deck 90 Beta** (ícono ámbar), que se instala al lado de Deck 90 sin tocarla: tiene sus propias
memorias y su propia configuración. Ahí van primero los cambios grandes o experimentales; si andan bien, pasan a Deck 90.

## Instalarla con Obtainium (una sola vez)

1. En Obtainium, **Agregar app** (el **+**).
2. En la dirección poné `https://github.com/djkollmax/deck-90-android` (la misma de Deck 90).
3. Antes de agregarla, en las opciones:
   - prendé **Incluir versiones preliminares** (*Include prereleases*);
   - en **Filtrar títulos de versiones por expresión regular** (*Filter release titles by regular expression*) poné `Beta`;
   - en **Filtrar APKs por expresión regular** (*Filter APKs by regular expression*) poné `beta`.
4. **Agregar** e **Instalar**. Aparece como *Deck 90 Beta*.

En la entrada de **Deck 90** (la de siempre), **Incluir versiones preliminares** tiene que quedar apagado (viene así):
así Deck 90 nunca toma una beta.

## Qué trae esta beta

**Encontré por qué no se escuchaba.** Con el reproductor nuevo (Media3 1.11), Google cambió cómo se conecta la pantalla
de Deck 90 con el reproductor: lo que Deck 90 le pedía de arriba le llegaba vacío, sin ningún permiso. Entonces los
botones de la cara, del auto y de la notificación no podían elegir ni poner una radio: nada arrancaba. Ahora Deck 90
le da los permisos completos a sí misma, a Android Auto y al sistema (las demás apps solo pueden mirar qué suena, como
pide Google ahora). Lo probé con la app entera en la computadora: una memoria elegida como la elige la cara suena.

También vuelve a andar lo de mantener la notificación prendida mientras una radio se reconecta (con 1.11 se perdía).

**Lo que te pido probar:** poné una radio y fijate que suene, en la tablet y en el teléfono. Si querés, también en el
auto. Ya no hace falta probar los cuatro armados de **REPRODUCTOR · BETA** (en MENÚ): dejalo en el que está. Si aun así
no sonara, a los 6 segundos aparece un cartel que empieza con *BETA · sin sonido*: mandame una captura.

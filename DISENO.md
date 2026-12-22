# Nahu&Gavi — El robo de la siesta

Plataformas 3D de coleccionar, con las formas y la paleta de un juego de N64 y los medios de ahora: malla fina,
texturas con relieve, prado de briznas, sombras reales y tela simulada. El modo «retro» conserva la imagen de 1998
(288 líneas, filtro de 3 puntos). El arte, las melodías y el código son propios; los instrumentos salen de
una librería libre (VSCO 2 CE) y las dos tipografías son OFL.

## La idea
Modorra es un valle donde la siesta es sagrada. A las cuatro de la tarde se duerme hasta la montaña.
**Doña Ojeriza**, una búho real que lleva trescientos años sin pegar ojo, no soporta oírlos roncar:
clava el sol en el cielo a las cuatro en punto y, montada en su aspiradora (**la Sorbona**), se traga
todas las siestas. La bolsa tenía un agujero: las siestas (almohadas) quedan repartidas por ahí.
**Nahu**, jaguar, campeón comarcal de siesta, se despierta por primera vez en años.
**Gavi**, gavilán, no ha echado una siesta en su vida: le da miedo perderse algo.

Todo sale de ahí: los enemigos son cosas que no te dejan dormir, los mundos se abren haciendo la cama,
las puertas son caras de piedra que bostezan, y el premio final es que por fin se haga de noche.

## Objetos
- **Siesta** (almohada que respira): el objeto grande. Al cogerla se despliega una hamaca y Nahu cae frito.
- **Zeta** (Z de tela): repartidas por los mundos. Se echan en la boca de las Puertas Bostezonas.
- **Ovejas de contar**: 5 por mundo, numeradas. Al juntarlas saltan la valla en orden y dejan una siesta.
- **Galletas**: la vida. **Pipas**: munición de Gavi (de los girasoles).

## Reparto
- Nahu: antifaz de dormir en la frente, mantita de cuadros a modo de capa, pantalón de pijama.
- Gavi: va subido a la espalda, corbata; lleva a Nahu por el pellejo cuando aletea.
- Don Pausa: perezoso, maestro de movimientos, cuelga boca abajo y habla despacísimo.
- La Nana: tortuga abuela con caparazón de ganchillo; con su nana Nahu anda sonámbulo por el mundo soñado.
- El Abuelo: la montaña. Lleva mil años durmiendo y ahora no puede.
- La marmota, el lirón y el tronco: los vecinos de las casas. Asoman por el ventanillo cuando se les llama a la puerta.
- Izquierdo y Derecha: un par de calcetines separados por una lavadora.
- Doña Ojeriza y la Sorbona.

## Movimientos
Correr · salto · aleteo (segundo salto) · planeo · zarpazo (combo de 3) · salto felino (corriendo) ·
picado (en el aire) · a cuatro patas (galope, trepa cuestas) · salto de tigre (agachado + salto) ·
metralleta de pipas (agachado + ataque) · nadar · trepar troncos · sonámbulo.

## Cómo se mueve y cómo pega
- **El dúo**: dos esqueletos. Gavi cambia de sitio según lo que haga Nahu (`src/duo.js`) y va cogido con un muelle:
  se retrasa, se pasa y vuelve. Las poses están en `src/chars/`; las patas buscan el suelo y la cola, las orejas y la
  corbata llevan inercia (`src/hueso.js`). La mantita es tela de verdad (`src/capa.js`).
- **Zarpazo**: tres golpes distintos: de lado, de abajo arriba y un mazazo con las dos patas que abre el suelo. Cada uno
  busca al enemigo de delante y guarda la pulsación siguiente. Los números están en `ATQ`, en `src/player.js`.
- **En el aire**: zarpazo si hay alguien a tiro, y rebota; si no, picado.
- **Salto felino**: al rebotar en un enemigo, otra pulsación salta al siguiente si queda alguno cerca.
- **Molinete**: sin soltar el botón, coge a Gavi por las patas y gira. Al soltar, Gavi sale volando, golpea, recoge lo
  que pilla y vuelve. Si se pasa de vueltas, Nahu se marea. Gavi lo explica después de las primeras peleas.
- **El golpe**: parón breve, empujón de cámara, y el enemigo se aplasta y sale despedido. Las paredes guardan la marca
  de las garras y cada material suelta lo suyo: astillas, algodón, hojas, chispas.
- **La cámara** (`src/camera.js`): si algo estrecho se cruza detrás, lo rodea en vez de pegarse a la nuca; sigue la altura
  al planear, se levanta si una loma tapa las piernas y baja si el techo no la deja ver. Se arrima con arranque suave,
  sin tirones, y si de verdad no cabe, el dúo se transparenta en vez de llenar la pantalla.
- **El mundo contesta**: la hierba se aparta, la arena guarda pisadas, los cojines botan, los vecinos se quejan. Del agua
  se sale chorreando y, si te quedas quieto, Nahu se sacude y empapa a Gavi.

## Cómo actúan los vecinos
- **El cuerpo** (`src/actua.js`): las posturas solo dicen adónde llegar; cada hueso la persigue con su muelle, así que la
  cabeza sale antes que las orejas. Los ojos van antes que la cabeza. Cada vecino tiene su ficha (`src/chars/fichas.js`):
  genio, respiración, cuánto gira el cuello, qué boca tiene y qué le cuelga.
- **La frase manda** (`src/habla.js`): de la puntuación salen las pausas, los golpes de voz, las cejas y los cabeceos. En el
  texto, `*palabra*` es un golpe y `{sad}` cambia de gesto a media frase.
- **La boca** (`src/boca.js`): se pinta en marcha con la vocal que suena. Los picos, mandíbulas y dentaduras se abren con ella.
- **Mientras nadie les habla** (`src/vida.js`): cada cual tiene sus manías, saluda si te acercas, se despide, se sobresalta
  con los golpes y se contagia los bostezos.
- **Los planos** (`src/scene.js`): caben la cabeza y las manos, el globo va al lado sin tapar caras y nadie cambia de sitio
  al cortar. Quien no habla escucha: mira, asiente o ladea la cabeza.
- **Las puertas**: las Bostezonas son personajes, y tres casas tienen a alguien dentro (`src/ents/vecinos.js`). Espían,
  protestan por el ruido y de noche duermen medio fuera.
- **El reencuentro de los calcetines** (`src/ents/cala2.js`): se miden de arriba abajo, se abrazan y se enroscan hasta ser
  una bola con dos caras.

## La portada, la pausa y los carteles
Todo es tela del mismo mundo y se dibuja con el motor del juego: no hay capa de interfaz aparte (`src/tela.js`).
- **La portada** (`src/title.js`): Nahu duerme en una cama entre nubes. Las letras del título son cojines que le caen
  encima (`src/rotulo.js`), Gavi aterriza y cuelga una escalera de cuerda con las opciones (`src/escalera.js`). Opciones y
  Mandos son sábanas tendidas (`src/tendal.js`). Con el ratón se toca todo: las letras, las nubes, el sol.
- **La pausa** (`src/bajomanta.js`): la mantita sube y tapa el juego. Debajo están los dos, y Gavi alumbra con una linterna
  la opción elegida. Las siestas recuperadas son remiendos; las que faltan, agujeros por los que entra la luz de fuera.
  Si no la tocas, Nahu se duerme. Al seguir, alguien tira de la manta.
- **Los paños** (`src/pano.js`): cada página va bordada, subraya una aguja, el volumen es una cremallera y las opciones de
  dos valores, un botón que cambia de ojal. En Mandos, un teatro de sombras enseña cada movimiento (`src/teatro.js`).
- **Las pancartas** (`src/pancarta.js`): la de cada mundo cuelga de un palo; la de los jefes la suben entre dos.
- **Caer** (`src/escenas/frito.js`): tres ovejas de contar, se le cierran los ojos y al abrirlos se ve lo que ve Nahu:
  a Gavi en su barriga, de mal humor. Cualquier botón lo salta.
- En pantallas estrechas el dúo encoge para no tapar lo que se lee.

## Mundos
1. **Modorra** (valle central y aprendizaje)
2. **Huerta Duermevela** — campos como una colcha de retales, molino, girasoles, gallo con megáfono
3. **Cala Legaña** — una playa dentro de una bañera: tumbonas reservadas, cangrejos de fiesta, el tapón y un pulpo
   con ocho despertadores
4. **Faro Desvelado** — se entra por la boca del Abuelo y se sale por la coronilla: cafetería, relojería, biblioteca,
   dormitorio sin estrenar y azotea, con Doña Ojeriza junto al sol clavado

## Cuentas
28 siestas (Modorra 8, huerta 10, cala 10). La cama de la huerta pide 2; la de la cala, 7; la boca del Abuelo, 16.
Puertas Bostezonas: gallinero, 40 zetas; jabonera, 50.

## El final
A Ojeriza le dijeron que aguantara hasta que llegara el relevo, al anochecer. Clavó el sol porque sin noche no hay
guardia. Se le quita el clavo, se hace de noche, y duerme. Después del final se puede seguir jugando: es de noche en
el valle, el faro está apagado y ella habla en sueños.

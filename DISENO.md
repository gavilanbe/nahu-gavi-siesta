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

## Cómo se cuenta
Es un cuento para dormir. Alguien lo lee y alguien interrumpe; quiénes son no se sabe hasta la última página.
- **El libro** (`src/cuento.js`, `src/capitulos.js`): cada mundo empieza con un capítulo en un desplegable de tela, sobre
  una manta y a la luz de una linterna. Lo bordado es lo que dice el libro; lo que va en globo se habla en la habitación.
- **Ojeriza lleva la cuenta** (`src/escenas/ojeriza.js`): se asoma cuando oye roncar de más, a la 1.ª, 4.ª, 8.ª y 13.ª siesta.
- **Cada mundo que se duerme es un ruido menos ahí arriba** (`src/escenas/cierres.js`): sin gallo y sin despertadores, a
  ella le va quedando menos con qué no dormirse. Al faro se le van cayendo los párpados.
- **La última página** (`src/escenas/buenasnoches.js`), detrás de los créditos: quién leía, a quién y quién se durmió primero.
- **Al volver a una partida** (`src/escenas/sigue.js`): Nahu está intentando dormirse, Gavi no le deja y dice qué toca.

## Por dónde se va
- **Gavi vigila, así que él sabe** (`src/guia.js`, `src/rumbo.js`): con «usar» y nadie delante, otea, lo dice con una frase y
  clava plumas por el camino a pie. Si se insiste, da la segunda opción. Si algo no se puede hacer todavía, no lo manda.
- **La pausa lo cuenta por escrito**: el mapa del mundo lleva cosido el hilo hasta lo siguiente, con una línea del cuento
  (`src/narra.js`) debajo.
- **Los movimientos se aprenden** (`src/poderes.js`, `src/escenas/lecciones.js`). Antes de aprenderlos, intentarlo da una
  pista, y delante de lo que los pide se dice qué falta y quién lo sabe.

| Movimiento | Quién lo enseña | Dónde |
|---|---|---|
| Aleteo y planeo | Don Pausa, de su rama | Modorra, junto a la hamaca |
| Salto del tigre | Don Pausa, en otro árbol | Modorra |
| Galope | Don Pausa, haciendo de juez | Huerta, en la salida de la carrera |
| Picado | Don Pausa | Huerta |
| Pipas | las tres girasoles | Huerta |
| Molinete | Don Pausa, flotando | Cala |

El saludo de Don Pausa empieza en un mundo y termina en el siguiente.

## Objetos
- **Siesta** (almohada que respira): el objeto grande. Al cogerla bosteza y el bostezo se contagia: baja una persiana sobre
  el valle, todo el mundo cierra los ojos y Nahu cae en la hamaca. Gavi vela y lo despierta, cada vez de una manera. La
  almohada se desinfla y va a coserse al contador (`src/escenas/siesta.js`). A la 1.ª, 2.ª, 7.ª, 16.ª y 28.ª, y con la última de
  cada mundo, comentan lo que cambia (`src/hitos.js`).
- **Zeta** (Z de tela): repartidas por los mundos. Se echan en la boca de las Puertas Bostezonas.
- **Ovejas de contar**: 5 por mundo, numeradas. Al juntarlas saltan la valla en orden y dejan una siesta.
- **Galletas**: la vida. **Pipas**: munición de Gavi (de los girasoles).
- **La primera vez que se coge algo, ese algo se presenta** (`src/escenas/primera.js`), cada cosa según es: la zeta se
  planta contra los dientes, la galleta negocia el mordisco, las gafas se las prueba quien no tiene orejas y la oveja
  pasa lista. Nada de rayos ni de una fanfarria igual para todo.

## Reparto
- Nahu: antifaz de dormir en la frente, mantita de cuadros a modo de capa, pantalón de pijama.
- Gavi: va subido a la espalda, corbata; lleva a Nahu por el pellejo cuando aletea.
- Don Pausa: perezoso, maestro de movimientos, cuelga de una rama y habla despacísimo. Sombrero de paja con margarita, atado con
  un lazo bajo la barbilla para que no se le caiga (`tools/m/pausa.mjs`). Al gesticular, la mano nunca pasa por las gafas.
- La Nana: tortuga abuela con caparazón de ganchillo; con su nana Nahu anda sonámbulo por el mundo soñado.
- El Abuelo: la montaña. Lleva mil años durmiendo y ahora no puede.
- La marmota, el lirón y el tronco: los vecinos de las casas. Asoman por el ventanillo cuando se les llama a la puerta.
- Izquierdo y Derecha: un par de calcetines separados por una lavadora.
- Doña Ojeriza y la Sorbona.

## Movimientos
Los seis de la tabla se aprenden; los demás se saben de entrada.
Correr · salto · aleteo (segundo salto) · planeo · zarpazo (combo de 3) · salto felino (corriendo) ·
picado (en el aire) · a cuatro patas (galope, trepa cuestas) · salto de tigre (agachado + salto) ·
pipas (agachado + ataque) · nadar · trepar troncos · sonámbulo.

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
- **Las pipas se apuntan** (`src/punteria.js`): la cámara se pone al hombro y sale un bastidor de bordar. A lo que quede
  dentro del aro, la pipa se le va sola. Se apunta con el ratón, con cualquiera de las dos palancas o con las teclas de andar.
- **El golpe**: parón breve, empujón de cámara, y el enemigo se aplasta y sale despedido. Las paredes guardan la marca
  de las garras y cada material suelta lo suyo: astillas, algodón, hojas, chispas.
- **La cámara** (`src/camera.js`): va siempre con muelle, nunca a saltos. Gira sola despacio y solo si hace falta; si se la
  mueve a mano, espera antes de volver a opinar. Farolas, postes y troncos no la empujan: se mira quién tapa de verdad al
  dúo (`src/vista.js`) y a eso, y solo a eso, se le abre un hueco con su forma. Las paredes sí la acercan, pero las ve venir.
  En el maíz se mira más desde arriba, y en la pelea final da la vuelta por fuera de la linterna.
- **El mundo contesta**: la hierba se aparta, la arena guarda pisadas, los cojines botan, los vecinos se quejan. Del agua
  se sale chorreando y, si te quedas quieto, Nahu se sacude y empapa a Gavi.

## Cómo están hechos Nahu y Gavi
- **La piel** (`tools/piel.mjs`, `src/piel.js`): cada uno lleva la suya, pintada a su medida al cocinar el modelo. El pelo de Nahu
  son capas finas que salen hacia donde cae: se eriza con un susto, se tumba con el viento y la carrera, y mojado se apelmaza y
  se oscurece. De lejos lleva menos capas. Las plumas de Gavi van una a una, y las del ala se abren y se pliegan con ella.
- **Los ojos** son globos con la córnea por delante del iris. Cada párpado va por su cuenta (`lid` y `lid2`), y a Nahu uno se le
  cae siempre un poco más.
- **La cara** (`src/expresa.js`) va por encima de cualquier postura: cejas, comisuras, mofletes, orejas, dedos y cresta siguen al
  ánimo, y lo que cuelga llega después. La misma carrera se corre contento, enfadado o muerto de sueño.
- **Las alas hacen de manos** (`brazo` y `alaCara`, en `src/chars/gavi.js`). Una postura no gira huesos: dice hacia dónde van
  hombro, antebrazo y mano, y hacia dónde mira el lomo. De frente, el envés claro por delante: si el ala queda de canto se ve
  como un palo. Para tocarse la cara se da el punto donde va la muñeca y el codo se calcula solo, así que sigue a la cabeza.
- **Hablan con todo el cuerpo** (`habla`, en `src/duo.js`): cada sílaba fuerte trae su golpe de cabeza, de cejas y de manos, y la
  boca pone la vocal que suena. Nahu lo arrastra; Gavi lo clava.
- **Las manías** (`src/manias.js`): si se les deja quietos, se vuelven hacia la cámara y hacen de las suyas, casi siempre uno a costa
  del otro. Se alternan para que no se repitan, y cualquier botón las corta. Las que piden algo antes (mojarse, correr mucho)
  solo salen si ha pasado.
- **El despertar** (`despierta`, en `src/escenas/intro.js`) se cuenta en primer plano. Antes de rodar algo del dúo de lejos,
  comprobar si el chiste está en la cara.
- **Al tocar los modelos**: `LADO=1024 node tools/models.mjs nahu gavi` para ir probando y, al acabar, lo mismo sin `LADO`.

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
- **Lo que se cuenta, se enseña**: si alguien habla de un sitio, la cámara va a verlo (`corte` y `vista`, en `src/scene.js`).
- **Las novedades** (`src/noticias.js`): lo que pasa en un mundo se comenta en los otros. Una por visita y una sola vez.
- **De paso** (`src/depaso.js`): al pisar un sitio por primera vez, el dúo suelta algo andando, sin parar el juego.
- **Cuentas**: los números se dicen en letra (`src/letras.js`) y todos los relojes marcan las cuatro.
- **Las puertas**: las Bostezonas son personajes, y tres casas tienen a alguien dentro (`src/ents/vecinos.js`). Espían,
  protestan por el ruido y de noche duermen medio fuera.
- **El reencuentro de los calcetines** (`src/ents/cala2.js`): se miden de arriba abajo, se abrazan y se enroscan hasta ser
  una bola con dos caras.

## La portada, la pausa y los carteles
Todo es tela del mismo mundo y se dibuja con el motor del juego: no hay capa de interfaz aparte (`src/tela.js`).
- **La portada** (`src/title.js`): Nahu duerme en una cama entre nubes. Las letras del título son cojines que le caen
  encima (`src/rotulo.js`), Gavi aterriza y cuelga una escalera de cuerda con las opciones (`src/escalera.js`). Opciones y
  Mandos son sábanas tendidas (`src/tendal.js`). Con el ratón se toca todo: las letras, las nubes, el sol.
- **La pausa** (`src/bajomanta.js`): la mantita sube y tapa el juego. Debajo están los dos leyendo un libro de tela, y Gavi
  alumbra con una linterna la opción elegida. Si no la tocas, Nahu se duerme. Al seguir, alguien tira de la manta.
- **El libro de la pausa** (`src/libro.js`, `src/hojas.js`): a la izquierda, el mapa de fieltro del mundo en el que estás; a la
  derecha, el menú. El álbum lleva cosidas las siestas, y las que faltan son su hueco. En los ajustes, la música es la
  cremallera de la boca de la luna; los efectos, un ábaco; y la cámara, un caracol que corre más o menos. En Mandos, un
  teatro de sombras enseña cada movimiento (`src/teatro.js`), y lo que aún no se sabe está sin bordar.
- **Las pancartas** (`src/pancarta.js`): la de cada mundo cuelga de un palo; la de los jefes la suben entre dos.
- **Caer** (`src/escenas/frito.js`): tres ovejas de contar, se le cierran los ojos y al abrirlos se ve lo que ve Nahu:
  a Gavi en su barriga, de mal humor. Cualquier botón lo salta.
- **Saltar una escena es dormírsela** (`src/cabezada.js`): al mantener el botón le pesan los párpados a Nahu, y ellos son la barra
  de progreso: caen, respingo, caen más, y a la tercera se cierran. Si se suelta antes, da un bote y no ha pasado nada.
  - Mientras duerme, el guion pasa entero y en silencio, así que siempre se despierta donde acabaría viéndolo.
  - Al despertar, alguien comenta lo que se ha perdido. Del principio (cuento y robo, una sola cabezada) lo cuenta Gavi andando.
  - Se puede en el cuento de cada mundo, en la llegada, en las clases y en los créditos.
  - Vale con saltar, usar, golpear, pausa o el ratón. El aviso sale una vez por escena, y solo si ya se ha visto el principio.
  - Una escena se puede saltar si pone `s.o.skippable`. Lo que tenga que quedar hecho va fuera de cualquier espera.
- **El parpadeo** (`src/parpado.js`): es el ojo de Nahu en 3D, con su pelo, su borde húmedo y siete pestañas. Se dibuja encima de
  todo en `ui.parpado`. Al abrir se ve borroso y se enfoca; de noche también está a oscuras.
- **La carga** (`src/despierta.js`): a Nahu se le cierra el ojo mientras llega el juego y nueve zetas se hinchan con lo que
  llega. El mismo ojo se abre sobre la marca del estudio y, al siguiente parpadeo, ya es la portada.
- En pantallas estrechas el dúo encoge para no tapar lo que se lee.
- **La cortinilla del estudio** es un vídeo (`public/gavilanbe.mp4`) y se salta con cualquier botón. Sale del repositorio del logo.

## La imagen
- **Materiales** (`src/materiales.js`): cada textura dice cuánto brilla, cuánto relieve y cuánta pelusa tiene. El cromo y la
  loza reflejan de verdad el sitio en el que están.
- **La hierba** lleva poco contraste entre briznas y las puntas apagadas, para que las zetas y los enemigos destaquen encima.
- **Bajo techo y a contraluz** los personajes llevan su propia luz y un filo claro (`vivo`, en `src/env.js`), y cada planta del
  faro sube o baja la suya (`gana`).
- **El clavo** (`src/escenas/clavada.js`, `tools/m/ferreteria.mjs`): el sol no lo lleva puesto hasta que se lo ponen. Se ve de
  dónde sale (un cajón en el que no cabe, con la etiqueta del precio), cómo lo sube (atado a la espalda, y el sol lo toma por un
  regalo) y cómo entra: lo apoya, dos toques para que se aguante y tres mazazos, cada uno desde un sitio. Mientras flota, el sol
  se mece; con el último golpe se queda quieto del todo, rayos incluidos.
- **El paisaje del faro** (`src/lejos.js`): desde el mirador se ve el valle de verdad (el mismo nivel), y más allá campos cosidos,
  bosques y la familia del Abuelo dormida en el horizonte (`tools/m/gigantes.mjs`). Con la distancia todo se va al color del cielo.
- **La linterna** es una luz más del motor: alumbra el cuento, la pausa y la última página.
- **La nitidez** (`src/nitidez.js`) baja sola si la máquina va justa, pero solo si con eso va más deprisa, y vuelve a subir.
- **Los ronquidos** son zetas de fieltro crudo con pespunte (`tools/m/ronquido.mjs`), en bulto; las moradas son las que se cogen.
- **El borde de Modorra** tiene peñas y collados: liso, su sombra caía recta en el prado y dejaba un cuadro de luz al empezar.
- Los mapas de fieltro salen de los mundos ya cocinados (`node tools/mapas.mjs`): si se mueve un camino, se rehacen.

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

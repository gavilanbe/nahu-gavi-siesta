# El tráiler

Un narrador cansado cuenta el cuento de la siesta y se queda dormido a la mitad. Gavi lo despierta de un bofetón, aparta
las bandas negras del cine y arranca la charanga. El narrador es la cámara: los párpados que se ven son los suyos, y tienen
pelo de oso para que no parezcan los de Nahu (`OSO`, en `pagina.js`).
Al final Gavi se los cierra para que no destripe el desenlace.

Todo lo que se ve está hecho con el motor del juego. Nada va en tiempo real: cada fotograma suma varios instantes
(desenfoque de movimiento de verdad) y el sonido del juego se saca en otra pasada, a la vez que la imagen.

    node trailer/montaje.mjs                     # la lista de cortes, voces y músicas → montaje.json
    zsh trailer/rueda.sh final imagen 4 --si-falta   # rueda los cortes que falten o hayan cambiado (maqueta | final | cuatro)
    zsh trailer/rueda.sh final sonido 4 --si-falta
    python trailer/audio/mezcla.py final         # hace falta numpy
    node trailer/monta.mjs final                 # → montaje/final/_trailer.mp4
    node trailer/subtitulos.mjs                  # → salida/*.srt, en español y en inglés

- `--si-falta` solo mira la lista de cortes, no el código del juego. Si lo que ha cambiado es el juego, se dice qué rodar: `--solo valle,buho`.
- En 4K, con dos o tres procesos el ordenador se queda sin aire: mejor uno, con `nice -n 12`.
- `montaje.mjs` manda: si cambia la duración de un corte, lo de detrás, las voces, la música y los subtítulos se mueven solos.
- `planos/` son las tomas. Cada una dice qué pasa (`paso`), dónde está la cámara (`cam`) y a qué enfoca (`lente`).
- `sub` en un corte es cuántos instantes se simulan por fotograma. Los latigazos piden 12 o más; el resto va con 6.
- El globo de diálogo se dibuja una sola vez por fotograma: si no, el desenfoque se come las letras.
- Los niveles se cargan a tiempo real. La grabadora para el reloj mientras tanto; sin eso, cada pasada sale desfasada.
- Las voces, músicas y efectos de `audio/*.json` son generados: pedirlos otra vez no da lo mismo. Las tomas elegidas van en
  el repositorio en mp3.
- `audio/mide.py` dice cuánto sobresale la voz en cada frase y `audio/revisa.py` busca chasquidos y agudos molestos.
- `revisa.py` mira el vídeo montado: que cada corte caiga en su fotograma, y que no haya destellos, congelados ni planos fundidos a medias.

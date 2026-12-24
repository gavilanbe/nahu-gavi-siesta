# Nahu&Gavi — El robo de la siesta

[![Nahu duerme en una cama que vuela sobre las nubes y Gavi va de vigía](public/portada.jpg)](https://gavilanbe.github.io/nahu-gavi-siesta/)

Plataformas 3D de coleccionar al estilo de los de Nintendo 64: un jaguar que solo quiere dormir y un gavilán que no
ha dormido nunca. Funciona en el navegador, sin instalar nada.

## Jugar
**https://gavilanbe.github.io/nahu-gavi-siesta/** — con teclado y ratón, o con mando. La partida se guarda sola en ese navegador.

Sin conexión: `npm install` una vez y doble clic en `Jugar-Nahu-y-Gavi.command`, que monta el juego entero en un solo
archivo, `dist/nahu-gavi.html`, y lo abre.

| | Teclado y ratón | Mando |
|---|---|---|
| Andar | WASD | Palanca |
| Mirar | Ratón o flechas | Palanca derecha |
| Saltar; en el aire, aletear y planear | Espacio | A |
| Zarpazo (tres seguidos); en el aire, picado | J o clic | X |
| Molinete: gira con Gavi y lo lanza al soltar | J o clic, sin soltar | X, sin soltar |
| Salto felino | J o clic, corriendo | X, corriendo |
| Agacharse; corriendo, galopar | Mayús | LB o LT |
| Salto del tigre | Mayús + Espacio | LB + A |
| Pipas: sin soltar, se apunta con el ratón o con la palanca | Mayús + J | LB + X |
| Hablar, usar; sin nadie delante, preguntar a Gavi por dónde | E | B o Y |
| Centrar la cámara | C | RB |
| Mapa | M | Select |
| Pausa | Esc | Start |
| Saltar una escena: mantener hasta que a Nahu se le cierren los ojos | Espacio | A |

El aleteo, el salto del tigre, el galope, el picado, las pipas y el molinete se aprenden por el camino.

En **Opciones → Imagen**, «alta» usa toda la pantalla, con sombras y desenfoque; «retro» es la imagen de 1998.

## Trabajar en él
```
npm install
npm run dev        # http://localhost:8431   (?lvl=huerta&m=inicio entra directo a un sitio)
npm run models     # cocina los personajes y objetos
npm run levels     # cocina los mundos (o: node tools/levels.mjs cala)
node tools/mapas.mjs   # rehace los mapas del libro de la pausa, si se ha movido algo de un mundo
npm run build      # dist/nahu-gavi.html, todo en un archivo, y dist/web/, por piezas para internet
node tools/play.mjs guion.js   # juega solo, con un guion de mandos, y hace fotos
node tools/visita.mjs          # abre lo compilado como alguien de fuera y dice si algo falla
node tools/play.mjs tools/pruebas/camara.js 640x360 lvl=modorra   # mide la cámara: giros, tirones y lo que tapa
node tools/play.mjs tools/pruebas/orillas.js 320x180 lvl=modorra  # salta contra todas las orillas, por si hay un agujero
node tools/pruebas/nitidez.mjs   # el regulador de nitidez, contra máquinas de mentira
node tools/pruebas/recorte.mjs   # comprueba los bordes de la vista, el viento y los huesos
node tools/pruebas/coleccionables.mjs   # comprueba las zetas que se solapan y las sombras sobre plataformas
node tools/pruebas/rendimiento.mjs 1280x720 > antes.txt   # mide los cuatro mundos y guarda las huellas de imagen
REFERENCIA=antes.txt node tools/pruebas/rendimiento.mjs 1280x720   # tras un cambio, compara en la misma máquina y navegador
```
Los modelos y los mundos no salen de un programa 3D: son código (`tools/m`, `tools/l`) que se cocina en `cooked/`.
El motor está en `src/`, y el diseño, en `DISENO.md`. `raw/` (fuentes y grabaciones de instrumentos) no está en git.
Cada subida a `main` publica `dist/web/` en GitHub Pages.

## Créditos
Historia, personajes, modelos, texturas, animación, melodías y código, hechos para este juego. No contiene nada
extraído de otros juegos. De terceros:
- Instrumentos: VSCO 2 Community Edition, de Versilian Studios (CC0).
- Tipografías: Baloo 2 y Titan One (SIL Open Font License).

Las licencias están en `licencias/`.

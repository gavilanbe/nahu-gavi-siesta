# Nahu&Gavi — El robo de la siesta

Plataformas 3D de coleccionar al estilo de los de Nintendo 64: un jaguar que solo quiere dormir y un gavilán que no
ha dormido nunca. Funciona en el navegador, sin instalar nada y sin conexión.

## Jugar
Doble clic en `Jugar-Nahu-y-Gavi.command`, o abre `dist/nahu-gavi.html`. La partida se guarda sola en ese navegador.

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
| Pipas | Mayús + J | LB + X |
| Hablar, usar | E | B o Y |
| Centrar la cámara | C | RB |
| Pausa | Esc | Start |

En **Opciones → Imagen**, «alta» usa toda la pantalla, con sombras y desenfoque; «retro» es la imagen de 1998.

## Trabajar en él
```
npm install
npm run dev        # http://localhost:8431   (?lvl=huerta&m=inicio entra directo a un sitio)
npm run models     # cocina los personajes y objetos
npm run levels     # cocina los mundos (o: node tools/levels.mjs cala)
npm run build      # junta todo en dist/nahu-gavi.html
```
Los modelos y los mundos no salen de un programa 3D: son código (`tools/m`, `tools/l`) que se cocina en `cooked/`.
El motor está en `src/`, y el diseño, en `DISENO.md`. `raw/` (fuentes y grabaciones de instrumentos) no está en git.

## Créditos
Historia, personajes, modelos, texturas, animación, melodías y código, hechos para este juego. No contiene nada
extraído de otros juegos. De terceros:
- Instrumentos: VSCO 2 Community Edition, de Versilian Studios (CC0).
- Tipografías: Baloo 2 y Titan One (SIL Open Font License).

Las licencias están en `licencias/`.

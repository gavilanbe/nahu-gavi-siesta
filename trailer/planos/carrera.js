// La carrera que cruza los cuatro mundos: misma zancada, mismo encuadre y otro mundo detrás en cada corte.
import { U, TODO, sin, cos, PI, lerp, sua, suma, mano, v3 } from './util.js';
// de lado y un poco por delante; el fondo pasa, ellos no se mueven del sitio
const lado = (s = 1, d = 3.5, h = 1.0, ad = .75, fov = .72) => (t, G, X) => { const p = U.p(G, X, 6); return { eye: [p[0] + s * d, p[1] + h, p[2] - ad - .55], at: [p[0], p[1] + 1.06, p[2] - .34], fov, roll: .02 }; };
const corre = (o) => ({ T: 4, sabe: TODO, antes: .7, ...o, paso: (t, dt, G, X) => { U.ruta(G, X, o.ruta); o.ex?.(t, dt, G, X); }, in: () => ({ y: 1 }), cam: o.cam || lado(o.s ?? 1) });
export default {
  c_modorra: corre({ lvl: 'modorra', m: 'inicio', pre: G => U.pon(G, [4.2, 3.4, 50], PI), ruta: [[4.6, 44.4], [5, 41], [5.6, 37.5], [6.4, 33], [6.8, 24]] }),
  c_huerta: corre({ lvl: 'huerta', m: 'inicio', pre: G => U.pon(G, [0, 0, 54], PI), ruta: [[.8, 48], [1, 44], [.2, 40], [-.6, 36], [-1, 32], [-1, 20]] }),
  c_cala: corre({ lvl: 'cala', m: 'inicio', pre: G => U.pon(G, [0, 3, 50], PI), ruta: [[0, 44], [0, 38], [0, 30], [0, 20]] }),
  c_faro: corre({ lvl: 'faro', m: 'vuelta0', pre: G => U.pon(G, [8.6, .1, 6], PI), ruta: [[9, 0], [8, -8], [4, -11]], cam: lado(-1, 3.2, 1.0, .75, .74) }),
};

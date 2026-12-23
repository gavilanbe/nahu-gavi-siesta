// banco de pruebas del párpado: pinta fotogramas sueltos en una hoja. Lo usa tools/parpado.mjs
import { Parpado } from '../src/parpado.js';
const c = document.getElementById('c'), g = c.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: true }), t0 = performance.now(), P = new Parpado(g); window.n = P.n; window.ms = performance.now() - t0;
const fondo = () => { g.viewport(0, 0, c.width, c.height); g.disable(g.SCISSOR_TEST); g.clearColor(.36, .68, .95, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.SCISSOR_TEST); g.scissor(0, 0, c.width, c.height * .42); g.clearColor(.42, .70, .28, 1); g.clear(g.COLOR_BUFFER_BIT); g.disable(g.SCISSOR_TEST); };
// k: cuánto está cerrado; de: desde dónde viene moviéndose; v: a qué velocidad
window.pinta = (k, o = {}) => { P.cal = o.cal || 1; P.e.t = o.t ?? 1; for (const q of ['pes', 'gol', 'w', 'mira']) if (o[q]) P.e[q] = o[q].slice(); fondo(); P.draw({ asp: c.width / c.height, ...o }); };
window.anda = (de, a, v, dt, extra = 0) => { let k = de; P.e.k = de; P.e.a = null; const s = Math.sign(a - de); while ((a - k) * s > 1e-6) { k = s > 0 ? Math.min(a, k + v * dt) : Math.max(a, k - v * dt); P.paso(k, dt); } for (let i = 0; i < extra; i++) P.paso(k, dt); };
window.paso = (k, n) => { for (let i = 0; i < n; i++) P.paso(k, 1 / 60); };
window.ready = 1;

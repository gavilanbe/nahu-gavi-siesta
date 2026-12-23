// La persiana de la siesta: lamas de madera pintada con su fila de rendijas, y el listón de abajo. La unidad es el alto de una lama.
import { Model } from '../sdf.mjs'; import { v3, PI, clamp, lerp, hex, mixc, smooth, noise2 } from '../../src/math.js';
const { sin, cos, abs, max, min } = Math, M = f => (f.model = 1, f), ANCHO = 62, CEL = 1.9;
const perfil = v => .19 * sin(clamp((v - .02) / .98) * PI) ** .62, nor = v => { const d = (perfil(min(1, v + .02)) - perfil(max(0, v - .02))) / .04; return v3.norm([0, d, 1]); };
const LAMA = v => mixc(mixc([.62, .58, .66], [1.5, 1.46, 1.38], smooth(1.0, .30, v)), [.55, .50, .60], smooth(.10, 0, v) * .7); // arriba le da la luz
export const lama = M(() => {
  const m = new Model('lama', { root: [null, 0, 0, 0] }); m.info = { tri: 1, h: 1 }; const n = Math.round(ANCHO / CEL), x0 = -n * CEL / 2, a = .16, b = .84, v0 = .085, v1 = .235;
  const cara = (X0, X1, V0, V1, nv = 1, nu = 1) => m.surf(nu, nv, (u, v) => { const x = lerp(X1, X0, u), q = lerp(V0, V1, v), g = 1 + (noise2(x * .7, q * 9 + 4) - .1) * .10; return { p: [x, -q, perfil(q)], n: nor(q), uv: [x * .11, q * .22 + .1], c: LAMA(q).map(k => k * g) }; }, { l: 'enamel' });
  cara(x0, -x0, 0, v0, 1, n); cara(x0, -x0, v1, 1, 7, n * 2); for (let i = 0; i <= n; i++) cara(max(x0, x0 + (i - 1 + b) * CEL), min(-x0, x0 + (i + a) * CEL), v0, v1, 1);
  // el canto de cada rendija, con el sol metido dentro
  for (let i = 0; i < n; i++) { const X0 = x0 + (i + a) * CEL, X1 = x0 + (i + b) * CEL, z = .17; for (const [p, q, c] of [[[X0, v0], [X1, v0], .55], [[X1, v1], [X0, v1], 1.0], [[X1, v0], [X1, v1], .8], [[X0, v1], [X0, v0], .8]]) m.surf(1, 1, (u, w) => { const x = lerp(p[0], q[0], u), y = lerp(p[1], q[1], u); return { p: [x, -y, perfil(y) - w * z], n: [0, 0, 1], uv: [u, w], c: mixc([1.25 * c, 1.0 * c, .62 * c], [2, 1.75, 1.15], w * .6) }; }, { l: 'white', ds: true }); }
  // el gancho de arriba y el labio de abajo
  m.surf(n, 1, (u, v) => ({ p: [lerp(x0, -x0, u), .10 * v, .02 - .10 * v], n: v3.norm([0, .7, .7]), uv: [u * 9, v * .1], c: hex('#e8e2d6') }), { l: 'enamel', ds: true }); m.surf(n, 1, (u, v) => ({ p: [lerp(x0, -x0, u), -1 - .015 * v, perfil(1) - .10 * v], n: [0, -.9, .4], uv: [u * 9, v * .1], c: hex('#8a8078') }), { l: 'enamel', ds: true });
  return m; });
export const liston = M(() => {
  const m = new Model('liston', { root: [null, 0, 0, 0] }); m.info = { tri: 1, h: 1.6 }; const w = ANCHO / 2, P = [[0, -.02], [.0, .20], [-.18, .30], [-1.05, .32], [-1.24, .24], [-1.30, .10], [-1.30, -.12]];
  m.surf(60, P.length - 1, (u, v) => { const k = v * (P.length - 1), i = min(P.length - 2, Math.floor(k)), f = k - i, y = lerp(P[i][0], P[i + 1][0], f), z = lerp(P[i][1], P[i + 1][1], f), d = v3.norm([0, -(P[i + 1][1] - P[i][1]) * -1, 1]), dy = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], n = v3.norm([0, dz, -dy]); void d; return { p: [lerp(w, -w, u), y, z], n, uv: [u * 10, -y * .32], c: mixc([1.55, 1.5, 1.42], [.70, .64, .70], smooth(.15, 1, v)) }; }, { l: 'enamel' });
  // la goma que da contra el alféizar
  m.tube([[-w, -1.36, .04], [0, -1.36, .04], [w, -1.36, .04]], [.15, .15, .15], { seg: 8, l: 'white', c: '#3a3440', caps: false });
  // dos tiradores de latón, de donde cuelga la etiqueta
  for (const s of [-1, 1]) { m.tube(Array.from({ length: 9 }, (_, i) => { const a = PI * (.10 + .80 * i / 8); return [s * 4.2 + cos(a) * .62, -1.18 - sin(a) * .62, .40]; }), Array(9).fill(.10), { seg: 7, l: 'brass', c: '#ffd884', caps: true }); for (const q of [-1, 1]) m.sdf ? m.tube([[s * 4.2 + q * .60, -1.16, .20], [s * 4.2 + q * .60, -1.16, .44]], [.17, .13], { seg: 8, l: 'brass', c: '#f0c060', caps: true }) : 0; }
  return m; });

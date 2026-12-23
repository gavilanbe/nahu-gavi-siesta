// Cosas corrientes que la primera vez abren los ojos y se presentan: la zeta y la galleta
import { Model, sph, ell, cap, box, cyl, U, SUB, INT, off } from '../sdf.mjs'; import { v3, lerp, clamp, smooth, mixc, hex, TAU, PI } from '../../src/math.js';
const { sin, cos, abs, max, min, sqrt } = Math, M = f => (f.model = 1, f), S = [['L', 1], ['R', -1]];
const ceja = (m, a, b, ra, rb, c, o = {}) => { for (const [s, x] of S) m.sdf({ body: [[cap([a[0] * x, a[1], a[2]], [b[0] * x, b[1], b[2]], ra, rb), 'brow' + s]], cell: .034, tris: 40, paint: [{ c, ...o }] }); };
// La zeta: la misma letra morada de siempre, rellena, con gorro de dormir. Se dobla por las esquinas
export const zviva = M(() => {
  const m = new Model('zviva', { root: [null, 0, 0, 0], baja: ['root', 0, .14, 0], medio: ['baja', -.26, .24, 0], alta: ['medio', .26, .86, 0], browL: ['alta', .17, 1.215, .18], browR: ['alta', -.17, 1.215, .18], gorro: ['alta', .28, 1.32, 0], borla: ['gorro', .58, 1.60, 0] }); m.info = { tri: 1.8, h: 1.4 };
  const B = (c, h, r = [0, 0, 0]) => off(box(c, h, .03, r), .07), an = Math.atan2(.60, .56);
  m.sdf({ body: [[B([0, .16, 0], [.42, .085, .085]), 'baja'], [B([0, .58, -.01], [.38, .075, .075], [0, 0, an]), 'medio', .05], [B([0, 1.03, 0], [.44, .185, .10]), 'alta', .05]], cell: .040, tris: 1300, crease: 60, paint: [{ c: (x, y, z, n) => mixc(hex('#8a42e0'), hex('#b26cff'), clamp(y / 1.2)), l: 'fieltro', tri: 2.4 }, { nf: n => abs(n[2]) < .5, c: '#7a3cd6', l: 'fieltro', tri: 2.4 }] });
  // pespunte por el borde de la cara
  for (const [a, b, bo] of [[[-.42, .855], [-.10, .855], 'alta'], [[.24, .855], [.42, .855], 'alta'], [[-.40, .06], [.40, .06], 'baja'], [[-.43, .90], [-.43, 1.17], 'alta'], [[.44, .92], [.44, 1.17], 'alta'], [[.42, .10], [.42, .24], 'baja']]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(2, Math.round(L / .105)), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t); m.surf(1, 1, (u, v) => { const s = (u - .5) * .062, w = (v - .5) * .020; return { p: [x + ux * s - uy * w, y + uy * s + ux * w, (bo === 'alta' ? .178 : .163)], n: [0, 0, 1], c: '#ffe9a8' }; }, { ds: true, bone: bo }); } }
  for (const [s, x] of S) m.eye([.175 * x, 1.045, .150], [.118, .130, .072], x > 0 ? 1 : 0, 'alta', { rot: [-.02, .12 * x, 0], n: 8 });
  m.boca([0, .60, .12], [.215, .215], 'medio', { lim: .3, plana: 0 }); ceja(m, [.075, 1.200, .188], [.255, 1.212, .180], .024, .017, '#3c1a7a');
  // gorro
  m.sdf({ body: [[U(.06, cap([.27, 1.30, 0], [.38, 1.50, 0], .165, .115), cap([.38, 1.50, 0], [.57, 1.59, 0], .115, .042)), 'gorro']], cell: .042, tris: 260, lo: [0, 1.27, -.3], hi: [.8, 1.8, .3], paint: [{ c: (x, y) => { const t = (x - .1) * .8 + (y - 1.2); return Math.floor(t * 8.5) % 2 ? hex('#fff3d6') : hex('#3fb8c8'); }, l: 'sheet', tri: 2 }] });
  m.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [.265 + cos(a) * .185, 1.305 + cos(a) * -.03, sin(a) * .165]; }), Array(13).fill(.044), { seg: 6, l: 'wool', c: '#fff6e4', bone: 'gorro', caps: false });
  m.sdf({ body: [[ell([.615, 1.575, 0], [.082, .082, .082]), 'borla']], cell: .034, tris: 90, paint: [{ c: '#fff6e4', l: 'wool', tri: 3 }] }); return m;
});
// La galleta: ya venía empezada. trozo es el siguiente mordisco
export const galletona = M(() => {
  const m = new Model('galletona', { root: [null, 0, 0, 0], body: ['root', 0, 0, 0], browL: ['body', .27, .56, .20], browR: ['body', -.27, .56, .20], trozo: ['body', -.80, -.42, 0] }); m.info = { tri: 1.4, h: 1 };
  const D = cyl([0, 0, 0], .92, .17, .12, [PI / 2, 0, 0]), E = SUB(SUB(D, sph([.80, .78, 0], .38), .05), sph([1.0, .34, 0], .22), .05), bo = U(.02, sph([-.92, -.62, 0], .40), sph([-1.02, -.14, 0], .30), sph([-.52, -.98, 0], .30));
  const CR = (x, y, z, n) => mixc(hex('#f2b45c'), hex('#d88e3a'), clamp((sqrt(x * x + y * y) - .5) * 2)), miga = { f: U(.01, sph([.73, .72, 0], .42), sph([.98, .34, 0], .26)), c: '#f8d898' };
  m.sdf({ body: [[SUB(E, bo, .03), 'body']], cell: .066, tris: 760, lo: [-1, -1, -.25], hi: [1, 1, .25], crease: 50, paint: [{ c: CR, l: 'fieltro', tri: 1.6 }, { nf: n => abs(n[2]) < .5, c: '#c07a30' }, miga, { f: off(bo, .02), c: '#f8d898' }] });
  m.sdf({ body: [[INT(off(E, .005), off(bo, .035), .01), 'trozo']], cell: .066, tris: 260, lo: [-1, -1, -.25], hi: [.1, .3, .25], crease: 50, paint: [{ c: CR, l: 'fieltro', tri: 1.6 }, { nf: n => abs(n[2]) < .5, c: '#c07a30' }] });
  for (const [x, y, q, b] of [[.04, .76, .11, 0], [-.68, .44, .12, 0], [.62, .02, .13, 0], [.34, -.62, .15, 0], [.62, -.42, .10, 0], [-.12, -.76, .11, 0], [-.76, -.34, .14, 1], [-.46, -.70, .10, 1]]) for (const s of [1, -1]) m.surf(8, 3, (u, v) => { const a = u * TAU, k = v * PI / 2; return { p: [x * (s > 0 ? 1 : 1) + cos(a) * q * sin(k) * s, y + sin(a) * q * sin(k), s * (.165 + .085 * cos(k))], c: mixc(hex('#6e3a1e'), hex('#3a1c10'), v) }; }, { bone: b ? 'trozo' : 'body', closeU: true, flip: true });
  for (const [s, x] of S) m.eye([.27 * x, .24, .15], [.185, .205, .095], x > 0 ? 1 : 0, 'body', { rot: [-.02, .10 * x, 0], n: 9 });
  m.boca([0, -.22, .17], [.26, .26], 'body', { lim: .3 }); ceja(m, [.13, .500, .20], [.39, .515, .18], .036, .026, '#7a4014'); return m;
});
void v3; void smooth;

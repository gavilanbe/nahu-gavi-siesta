// Las montañas del fondo son la familia del Abuelo, y también duermen. Cada unidad son unos diez metros. Miran al valle (+z) y se tumban a lo largo de x.
import { Model, sph, ell, cap, tor, U, SUB, disp, curve } from '../sdf.mjs'; import { clamp, lerp, mixc, noise2 } from '../../src/math.js';
const { sin, abs, max, floor, hypot, atan2 } = Math, mz = f => (x, y, z) => f(x, y, abs(z)), B = () => ({ root: [null, 0, 0, 0], panza: ['root', 3, 0, 0], cabeza: ['root', -9, 3, 0] });
// la manta es una colcha de campos: el dibujo rodea el cuerpo a lo largo de x
const manta = (P, Q, cy = 0) => (x, y, z) => { const a = atan2(z, y - cy + 2) * 6.5; return [x / P / 4 + .03 * a, a / Q / 4]; }, LANA = (x, y, z, n) => mixc([.80, .78, .92], [1.16, 1.12, 1.02], clamp(.5 + n[1] * .5));
const roca = (x, y, z, n) => { const s = noise2(y * .5 + noise2(x * .2, z * .2) * 2, x * .15); return mixc([.86, .70, .72], [1.24, 1.08, .98], clamp(.42 + y / 22 + s * .22 + n[1] * .12)); };
const gorro = (m, C, R, cuello, [rc, rr, rot], bola, c0, lo, hi, bone = 'cabeza') => { const tela = curve(C, R), L = C.map((c, i) => i ? hypot(c[0] - C[i - 1][0], c[1] - C[i - 1][1], c[2] - C[i - 1][2]) : 0); let tot = 0; const acc = L.map(l => tot += l), raya = (x, y, z) => { let d = 1e9, s = 0; for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1], q = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((x - a[0]) * q[0] + (y - a[1]) * q[1] + (z - a[2]) * q[2]) / (q[0] ** 2 + q[1] ** 2 + q[2] ** 2)), e = hypot(x - a[0] - q[0] * t, y - a[1] - q[1] * t, z - a[2] - q[2] * t) - lerp(R[i], R[i + 1], t); if (e < d) { d = e; s = acc[i] + t * L[i + 1]; } } const k = s / 1.5; return (abs(k - floor(k) - .5) - .25) * 1.5; };
  m.sdf({ body: [[tela, bone]], cell: .62, tris: 420, lo, hi, paint: [{ c: c0, l: 'knit', tri: 1 }, { f: raya, c: '#fff2d8', l: 'knit', tri: 1 }] }); m.sdf({ body: [[tor(rc, rr, 1.05, rot), bone], [sph(bola, 1.5), bone]], cell: .60, tris: 360, lo, hi, paint: [{ c: '#fff6e6', l: 'wool', tri: 1 }] }); };
const ojos = (m, L) => { for (const [a, b, c] of L) m.tube([a, b, c], [.16, .24, .16], { seg: 5, l: 'white', c: '#4a3040', bone: 'cabeza', caps: true }); };
// 1 · la Abuela: boca arriba, manos en la barriga y los pies fuera de la manta
export const g1 = () => {
  const m = new Model('gigante1', B()); m.range = 9; m.aos = 6; m.info = { tri: .16 };
  const cara = disp(U(1.1, ell([-13, 5.0, 0], [5.0, 4.9, 4.7]), ell([-8.8, 4.6, 0], [3.0, 3.4, 3.2]), ell([-7.6, 7.3, 0], [1.6, 1.5, 1.8]), mz(ell([-11.4, 8.4, 2.5], [2.0, 1.5, 1.7]))), .22, .5, 3), nariz = U(.7, ell([-12.0, 11.0, 0], [1.5, 2.3, 1.35], [0, 0, -.28]), mz(ell([-11.3, 9.9, 1.05], [1.0, .9, .8]))), boca = U(.3, ell([-9.7, 9.1, 0], [.62, .85, 1.7]), ell([-8.8, 8.7, 0], [.62, .75, 1.5])), par = mz(ell([-13.7, 9.2, 2.25], [1.15, .95, 1.4]));
  m.sdf({ body: [[U(.45, cara, nariz, boca, par), 'cabeza']], cell: .46, tris: 1500, lo: [-19, -1, -7], hi: [-4, 15, 7], paint: [{ c: roca, l: 'rock', tri: 1 }, { f: boca, c: '#d8807c', l: 'rock2', tri: 1 }] });
  m.sdf({ body: [[mz(U(.4, ell([-15.2, 9.5, 1.5], [.75, .9, .9]), ell([-15.0, 9.7, 2.6], [.8, .9, .9]), ell([-14.7, 9.1, 3.6], [.7, .8, .8]))), 'cabeza']], cell: .42, tris: 260, lo: [-17, 7, -5], hi: [-13, 12, 5], paint: [{ c: (x, y) => mixc([.42, .58, .34], [1.0, 1.15, .62], clamp((y - 8.5) / 2)), l: 'hedge', tri: 1 }] });
  ojos(m, [1, -1].map(s => [[-13.4, 9.8, .95 * s], [-12.75, 9.95, 2.3 * s], [-13.4, 9.3, 3.55 * s]]));
  const bulto = U(2.0, ell([3, 3, 0], [10.5, 7.6, 7.6]), ell([12, 2, 0], [9.5, 5.4, 6.4]), cap([-3, 3.4, 0], [18, 2.4, 0], 5.2, 4.4)), dobla = cap([-4.6, 6.2, -4.4], [-4.6, 6.2, 4.4], 1.0);
  m.sdf({ body: [[U(.9, disp(bulto, .5, .32, 7), dobla), 'panza']], cell: .62, tris: 1700, lo: [-9, -1.5, -10], hi: [24, 13, 10], paint: [{ c: LANA, l: 'colcha', uv: manta(3.6, 3.4) }, { f: (x, y, z) => dobla(x, y, z) - .25, c: '#fff6e4', l: 'fieltro', tri: 1 }] });
  m.sdf({ body: [[mz(U(.5, cap([-3.2, 6.6, 6.2], [3.4, 9.6, 3.0], 1.35, 1.1), ell([4.0, 10.5, 1.3], [2.0, .9, 1.5]))), 'panza']], cell: .5, tris: 420, lo: [-7, 3, -9], hi: [8, 13, 9], paint: [{ c: roca, l: 'rock', tri: 1 }] });
  m.sdf({ body: [[mz(U(.35, ell([21, 4.6, 2.3], [1.7, 4.2, 1.8]), ell([21.6, 8.4, 1.4], [.9, 1.0, .75]), ell([21.6, 8.4, 2.7], [.75, .85, .6]), ell([21.5, 8.1, 3.6], [.65, .75, .5]))), 'root']], cell: .46, tris: 520, lo: [18, -1, -6], hi: [25, 11, 6], paint: [{ c: roca, l: 'rock', tri: 1 }] });
  gorro(m, [[-16.0, 5.4, 0], [-20.4, 6.6, .8], [-24.2, 5.2, 1.8], [-26.2, 2.0, 2.6]], [4.5, 3.1, 1.9, 1.0], 0, [[-16.0, 5.5, 0], 4.7, [0, 0, PI2]], [-26.8, .9, 2.8], '#e0564a', [-30, -2, -7], [-11, 13, 8]); return m;
}; g1.model = 1;
const PI2 = Math.PI / 2;
// 2 · el Tío: de lado, con la mano bajo el carrillo
export const g2 = () => {
  const m = new Model('gigante2', B()); m.range = 9; m.aos = 6; m.info = { tri: .16 };
  const cab = disp(U(.9, ell([-14.6, 5.2, 0], [4.8, 5.0, 4.4]), ell([-10.8, 4.6, 1.2], [2.6, 3.4, 3.0])), .2, .5, 5), nar = ell([-13.2, 5.0, 5.0], [2.0, 1.25, 1.5]), big = U(.4, ell([-11.2, 6.6, 3.9], [.9, 1.9, .9], [0, 0, .25]), ell([-11.2, 3.2, 3.9], [.9, 1.9, .9], [0, 0, -.25])), par = U(.1, ell([-15.6, 7.1, 3.0], [1.1, 1.3, 1.0]), ell([-15.6, 2.7, 3.1], [1.1, 1.3, 1.0]));
  m.sdf({ body: [[U(.45, cab, nar, par), 'cabeza']], cell: .46, tris: 1300, lo: [-21, -1, -6], hi: [-7, 12, 8], paint: [{ c: roca, l: 'rock', tri: 1 }] });
  m.sdf({ body: [[U(.3, big, ell([-17.0, 7.2, 3.1], [.7, 1.5, .8]), ell([-17.0, 2.8, 3.2], [.7, 1.5, .8])), 'cabeza']], cell: .42, tris: 420, lo: [-19, 0, 1], hi: [-9, 10, 7], paint: [{ c: (x, y, z, n) => mixc([.42, .58, .34], [1.0, 1.15, .62], clamp(.5 + n[1] * .5)), l: 'hedge', tri: 1 }] });
  ojos(m, [7.1, 2.7].map(y => [[-14.9, y + 1.2, 3.75], [-14.35, y, 4.25], [-14.9, y - 1.2, 3.8]]));
  const torso = disp(U(1.8, ell([-5.6, 5.6, -.4], [5.0, 6.2, 5.2]), ell([2.4, 4.4, -.4], [6.4, 4.7, 5.0])), .35, .35, 2), brazo = U(.7, cap([-5.6, 7.4, 3.6], [-6.4, 2.4, 7.2], 1.8, 1.5), cap([-6.4, 2.4, 7.2], [-10.4, 1.6, 5.4], 1.4, 1.1), ell([-11.8, 1.4, 4.4], [2.0, 1.0, 1.4]));
  m.sdf({ body: [[U(.8, torso, brazo), 'panza']], cell: .58, tris: 1100, lo: [-15, -1.5, -7], hi: [10, 13, 10], paint: [{ c: roca, l: 'rock', tri: 1 }, { nf: (n, c) => n[1] > .55, c: '#d2f088', l: 'grass', tri: 1 }] });
  const mant = U(1.8, ell([9.6, 5.8, -.6], [6.6, 6.7, 5.9]), cap([10, 5.0, 1.8], [19, 3.0, 4.2], 4.4, 3.0), cap([19, 3.0, 4.0], [25, 2.0, -1.2], 3.0, 2.0), ell([3.2, 4.4, -.3], [4.4, 5.3, 5.6]));
  m.sdf({ body: [[disp(SUB(mant, (x, y, z) => x - .2 - .9 * sin(z * .8) - .5 * sin(y * 1.1), .4), .4, .34, 9), 'panza']], cell: .62, tris: 1500, lo: [-2, -1.5, -9], hi: [30, 14, 10], paint: [{ c: LANA, l: 'colcha', uv: manta(3.4, 3.6) }] });
  m.sdf({ body: [[U(.3, ell([27.4, 2.2, -1.4], [1.3, 2.4, 2.8]), sph([28.2, 4.0, .4], .8), sph([28.2, 4.3, -.9], .7), sph([28.2, 4.2, -2.1], .62)), 'root']], cell: .46, tris: 260, lo: [24, -1, -6], hi: [31, 7, 3], paint: [{ c: roca, l: 'rock', tri: 1 }] });
  gorro(m, [[-17.6, 5.4, -.2], [-21.8, 6.8, .8], [-25.0, 4.6, 2.2], [-26.0, 1.6, 3.2]], [4.2, 2.9, 1.8, 1.0], 0, [[-17.6, 5.4, -.2], 4.4, [0, 0, PI2]], [-26.2, .6, 3.6], '#3f8f9c', [-30, -2, -7], [-12, 13, 8]); return m;
}; g2.model = 1;
// 3 · el Pequeño: de rodillas y con el culo en pompa
export const g3 = () => {
  const m = new Model('gigante3', B()); m.range = 8; m.aos = 6; m.info = { tri: .16 };
  const cab = disp(U(.8, ell([-11.4, 3.6, .8], [4.6, 4.3, 4.2]), ell([-11.0, 2.0, 3.4], [3.0, 1.9, 2.0])), .18, .5, 8), nar = ell([-11.2, 3.4, 5.2], [.95, 1.0, 1.1]), par = U(.1, ell([-13.4, 4.6, 3.8], [1.4, 1.0, .9]), ell([-9.0, 4.6, 3.8], [1.4, 1.0, .9])), boc = ell([-11.0, 1.5, 5.0], [1.0, .55, .6]);
  m.sdf({ body: [[U(.4, cab, nar, par, boc), 'cabeza']], cell: .46, tris: 1200, lo: [-17, -1, -5], hi: [-5, 9, 8], paint: [{ c: roca, l: 'rock', tri: 1 }, { f: boc, c: '#d8807c', l: 'rock2', tri: 1 }] });
  ojos(m, [[-13.4], [-9.0]].map(([x]) => [[x - 1.3, 4.5, 4.35], [x, 3.95, 4.72], [x + 1.3, 4.5, 4.35]]));
  const culo = mz(ell([7.6, 8.2, 2.7], [6.4, 6.8, 4.9])), esp = U(1.6, cap([-5.4, 4.6, 0], [4.5, 8.2, 0], 4.2, 6.0), culo), patas = mz(U(.8, ell([8.6, 2.4, 4.4], [5.2, 2.8, 2.6]), ell([15.0, 1.5, 3.4], [3.2, 1.5, 1.6]))), br = mz(U(.6, cap([-4.6, 3.6, 4.0], [-11.0, 1.2, 7.0], 1.6, 1.2), ell([-12.4, 1.1, 7.2], [1.7, .9, 1.3])));
  m.sdf({ body: [[U(1.0, disp(esp, .3, .34, 4), patas), 'panza']], cell: .60, tris: 1500, lo: [-10, -1.5, -9], hi: [20, 17, 9], paint: [{ c: roca, l: 'rock', tri: 1 }, { nf: (n, c) => n[1] > .5 && c[0] < 0, c: '#d2f088', l: 'grass', tri: 1 }, { f: (x, y, z) => max(-(x + .8 + sin(z * 1.1) * .8), 3.2 + sin(x * .9 + z) * .7 - y), c: LANA, l: 'colcha', uv: manta(3.3, 3.5, 5) }] });
  m.sdf({ body: [[br, 'cabeza']], cell: .5, tris: 420, lo: [-16, -1, -10], hi: [-2, 7, 10], paint: [{ c: roca, l: 'rock', tri: 1 }] });
  gorro(m, [[-12.0, 6.4, -.6], [-14.4, 9.6, -1.0], [-17.8, 10.6, -.8], [-20.4, 8.4, .2]], [3.9, 2.7, 1.7, .95], 0, [[-11.9, 6.2, -.5], 4.0, [-.1, 0, .55]], [-21.2, 7.0, .6], '#e2a73a', [-24, 1, -7], [-5, 14, 6]); return m;
}; g3.model = 1;

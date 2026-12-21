// Modorra: el valle central. Norte = -z. Al norte, el Abuelo (la montaña) con el faro en la coronilla.
import { Level, Terrain, blobPts, SURF, Model } from '../level.mjs'; import * as P from '../props.mjs'; import { sph, ell, cap, box, U, SUB, mir, disp, cyl, tor } from '../sdf.mjs';
import { v3, lerp, smooth, clamp, rng, noise2, fbm2, hex, mixc, sdPoly, inPoly, TAU } from '../../src/math.js';
const { sin, cos, PI } = Math;
const VALLE = [[0, 74], [28, 70], [52, 60], [69, 37], [73, 8], [68, -18], [55, -38], [36, -53], [16, -59], [-14, -59], [-35, -53], [-57, -40], [-70, -18], [-74, 10], [-67, 38], [-49, 60], [-26, 71]];
export const RIO = [[25, -56], [24, -46], [21, -33], [15, -21], [10, -10]], SAL = [[14, 10], [24, 23], [36, 38], [49, 51], [62, 62]], BALSA = blobPts(3, 1, 15, 11.5, 10, .12, 4);
export function build() {
  const L = new Level('modorra'); L.sun = v3.norm([.72, .62, .44]); L.light = { sky: [.52, .58, .78], sun: [1.02, .84, .54], gnd: [.42, .36, .26], ao: 10 };
  const E = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, r = 104 + 5 * sin(a * 3 + 1); E.push([cos(a) * r, sin(a) * r]); }
  const T = new Terrain(L, { cell: 6.2, step: 3.1, edge: E, base: (x, z) => 13.5 + fbm2(x * .03, z * .03, 2) * 5 + smooth(60, 100, Math.hypot(x, z)) * 4 }); L.terr = T;
  T.pit(VALLE, (x, z) => fbm2(x * .045, z * .045, 2) * .75 + smooth(48, 72, Math.hypot(x, z)) * 1.2, { w: 4.6, mids: 2, step: 4 });
  // mesetas
  T.mesa(blobPts(0, 54, 23, 14.5, 10, .1, 2), (x, z) => 3.4 + noise2(x * .1, z * .1) * .12, { w: 1.3, mids: 1 });
  T.mesa(blobPts(-54, 12, 18, 21, 10, .1, 5), 5.6, { w: 1.6, mids: 1 }); T.mesa(blobPts(-63, 2, 10, 11, 8, .1, 6), 10.2, { w: 1.5, mids: 1 });
  T.mesa(blobPts(56, 10, 16, 16, 10, .1, 7), 4.6, { w: 1.5, mids: 1 }); T.mesa(blobPts(62, 5, 9.5, 9.5, 8, .08, 8), 9.4, { w: 1.4, mids: 1 });
  T.mesa(blobPts(-2, -47, 21, 11.5, 10, .07, 9), 3.6, { w: 1.3, mids: 1 }); T.mesa(blobPts(-43, -34, 14, 12, 9, .1, 10), 3.2, { w: 1.4, mids: 1 }); T.mesa(blobPts(47, -32, 13.5, 11.5, 9, .1, 12), 1.9, { w: 1.6 });
  // agua
  const rio = (pts, w, b) => { const l = [], r = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], dx = c[0] - a[0], dz = c[1] - a[1], q = Math.hypot(dx, dz); l.push([p[0] + dz / q * w, p[1] - dx / q * w]); r.push([p[0] - dz / q * w, p[1] + dx / q * w]); }); return [...l, ...r.reverse()]; };
  const R1 = rio(RIO, 3.6), R2 = rio(SAL, 3.4); T.pit(R1, -2.5, { w: 2.2, soft: true, fringe: false }); T.pit(R2, -2.5, { w: 2.2, soft: true, fringe: false }); T.pit(BALSA, -3.4, { w: 3, soft: true, fringe: false });
  T.mesa(blobPts(5, 1, 3.4, 3.1, 7, .1, 3), .55, { w: 1.6, soft: true, fringe: false });
  // rampas
  T.ramp([[3, 43.5, 3.4], [5, 37, 2.2], [7, 29, .1]], 5); T.ramp([[-23, 17, .1], [-31, 22, 2.3], [-38, 22.5, 4.4], [-44, 19, 5.6]], 4.6); T.ramp([[-5, -26, .1], [-4, -31, 1.7], [-3, -38, 3.6]], 6.5); T.ramp([[-22, -17, .1], [-29, -23, 1.7], [-35, -28, 3.2]], 4.6); T.ramp([[31, -27, .1], [36, -29, 1], [40, -30.5, 1.9]], 5); T.ramp([[36, 15, .1], [42, 13.5, 2.4], [47, 12.5, 4.6]], 4.6);
  // caminos y suelos
  T.road([[-7, 50], [-1, 47], [3, 43], [5, 36], [6, 28], [-2, 23], [-10, 20]], 3.8); T.road([[6, 29], [13, 26], [20, 19.5], [28, 16], [37, 14.8], [47, 12.5], [54, 12]], 3.4); T.road([[-15, 17], [-18, 6], [-17, -8], [-9, -20], [-5, -27], [-3, -38], [-2, -50]], 3.6); T.road([[-16, 14], [-23, 17], [-31, 22], [-38, 22.5], [-44, 19], [-50, 12]], 3.2); T.road([[-14, -14], [-22, -17], [-29, -23], [-35, -28], [-43, -34]], 3.2); T.road([[-6, -23], [6, -25], [18, -27], [31, -27], [40, -30.5], [47, -33]], 3.2);
  T.area(blobPts(-14, 21, 9, 8, 9, .08, 2), 'cobble', { edge: 1.2, scale: 2.2 }); T.area(blobPts(48, -33, 9.5, 8, 9, .1, 3), 'sand', { edge: 1.6, scale: 3.4 }); T.area(blobPts(-2, -52, 9, 5, 9, .08, 6), 'cobble', { edge: 1.2, scale: 2.2 }); T.area(blobPts(15, 58, 4.2, 3.4, 8, .06, 6), 'soil', { edge: .6, scale: 2.4 });
  T.area(BALSA, 'sand', { edge: 1.2, scale: 3 }); T.area(R1, 'sand', { edge: 1, scale: 3 }); T.area(R2, 'sand', { edge: 1, scale: 3 });
  T.build(); L.pool(BALSA, -.55, { depth: 2.6 }); L.pool(R1, -.55, { depth: 2.2, sc: [.01, .05] }); L.pool(R2, -.55, { depth: 2.2, sc: [.03, .03] });

  // --- el Abuelo: montaña con cara (párpados, cejas y quijada van aparte, animados)
  const ab = new Model('abuelo'); ab.range = 60; ab.aos = 26; ab.info = { tri: .13, surf: SURF.stone };
  const mass = U(6, ell([0, 8, -80], [40, 24, 21]), ell([0, 22, -82], [29, 22, 18]), ell([0, 34, -83], [18, 13, 13])), face = U(2.6, mass, mir(ell([10.5, 11, -62.5], [8.5, 6.5, 6])), ell([0, 14.5, -58.6], [4.6, 4.2, 5]), mir(ell([3.7, 13, -60.5], [2.6, 2.3, 3])), mir(cap([2.5, 24.4, -62.5], [14, 23, -64.5], 2.3, 1.7)), ell([0, 5, -61], [13, 3, 5]));
  const f1 = SUB(SUB(disp(face, 1.1, .13, 4), mir(ell([8, 18.6, -61], [4.9, 4.7, 5.2])), 1), U(1.2, ell([0, 5.2, -60], [7.4, 5.6, 11]), box([0, 3, -62], [5.4, 3.6, 12], 1)), .9);
  ab.sdf({ body: [[f1, 0]], cell: 1.35, tris: 2600, lo: [-48, -3, -104], hi: [48, 50, -50], keep: p => p[2] > -68 && p[1] < 28 && Math.abs(p[0]) < 20 ? 3 : 0, paint: [{ c: (x, y, z, n) => { const g = clamp(.45 + y / 60 + noise2(x * .16, y * .2 + z * .1) * .3); const st = noise2(y * .4 + noise2(x * .05, z * .05) * 2, 3) * .12; return mixc([.78, .70, .80], [1.12, 1.05, 1.0], clamp(g + st)); }, l: 'rock', tri: 1 }, { nf: (n, c) => n[1] > .62 && c[1] < 33 && !(Math.abs(c[0]) < 17 && c[2] > -66 && c[1] < 27), c: '#d9f08c', l: 'grass', tri: 1 }, { nf: (n, c) => c[1] > 35.5 && n[1] > .1, c: '#f4f8ff', l: 'white' }, { f: ell([0, 4.5, -64], [7.2, 5.4, 12]), c: '#5c4a5e', l: 'rock2', tri: 1 }] }); L.put(ab, 0, 0, 0, {});
  // bigote y barba de hierba y enredaderas
  const beard = new Model('barba'); beard.range = 16; beard.aos = 5; beard.info = { tri: .3, surf: SURF.leaves }; beard.sdf({ body: [[disp(U(.9, mir(cap([1.2, 12.0, -54.4], [6.2, 10.9, -55.0], 1.75, 1.6)), mir(cap([6.2, 10.9, -55.0], [10.6, 8.2, -57.0], 1.6, .5))), .28, .8), 0]], cell: .55, tris: 520, lo: [-13, 6, -61], hi: [13, 15, -51], paint: [{ c: (x, y, z, n) => mixc([.62, .72, .46], [1.1, 1.12, .72], clamp(.5 + n[1] * .5)), l: 'hedge', tri: 1 }] }); L.put(beard, 0, 0, 0, {});
  // faro en la coronilla
  const faro = new Model('faro'); faro.info = { surf: 2 }; P.lathe(faro, [[5.2, -3], [4.9, .4], [4.0, .5]], { seg: 16, l: 'bricks', us: 9, vs: 2.4, c: '#cfc6c8' }); P.lathe(faro, Array.from({ length: 13 }, (_, i) => [lerp(3.7, 2.35, i / 12), .5 + i * 1.35]), { seg: 16, l: 'plaster', us: 6, vs: 4, c: (u, v) => Math.floor(v * 12 / 2.4) % 2 ? '#d2483e' : '#fff2dc' }); P.lathe(faro, [[2.3, 16.6], [3.3, 17.2], [3.4, 17.6], [2.6, 17.7]], { seg: 16, l: 'planks', us: 9, vs: 2, c: '#a8785a' }); L.put(faro, 0, 42.6, -84, { col: null }); L.mark('faro', 0, -84, 0, 42.6);
  // --- casas
  const kids = (c, x, z, yaw, y = null, s = 1) => { const m = L.put(c, x, y, z, { yaw, s, col: null }); const p = [m[12], m[13], m[14]]; L.drum(p[0], p[1], p[2], 3.35 * s, 3.4 * s, 12, SURF.stone, false); L.drum(p[0], p[1] + 3.35 * s, p[2], 3.95 * s, .5 * s, 12, SURF.cloth); return m; };
  kids(P.casa('#d8483c', '#fff1d8', '#ffe9c4', 1, 3.1, 1), -11, 57, .55, 3.3); kids(P.casa('#3f7fc0', '#fff1d8', '#ffe2d2', 2, 3.1, -1), -25, 29, 1.75); kids(P.casa('#e0a030', '#fff6e0', '#e8f0d8', 3, 3.1, 1), -27, 1, 1.5); kids(P.casa('#7a5ab0', '#ffe9b8', '#ffeccc', 4, 3.1, -1), 28, 3, -1.9, null, .94);
  L.put(P.casaNana(), -57, null, 14, { yaw: 1.65, col: null }); L.drum(-57, 5.4, 14, 4.0, 3.3, 14, SURF.cloth, false); L.drum(-57, 8.7, 14, 3.1, 1.2, 12, SURF.cloth); L.put(P.mecedora(), -49, null, 18.5, { yaw: 1.7 }); L.mark('nana', -48.6, 18.5, 1.7);
  // --- mobiliario
  L.put(P.puente(9.6, 2.7, .9), 20.6, -.15, 19.2, { yaw: .36 }); L.put(P.puente(9.8, 2.7, .9), 19, -.12, -27, { yaw: .02 });
  L.put(P.pozo(), -9, null, 26.5, { yaw: .5 }); for (const [x, z] of [[-6, 15], [-22, 18], [9, 33], [-13, -12], [8, -28], [35, 18], [-6, -43], [3, -43]]) L.put(P.farola(), x, null, z);
  L.put(P.hamacaPalos(), 7, null, 55.5, { yaw: .25 }); L.mark('hamaca', 7, 55.5, .25); L.put(P.buzon(), -5.8, null, 53, { yaw: .5 }); L.put(P.tendedero(7.5, 0), -19, null, 46.5, { yaw: -.5 }); L.put(P.tendedero(6.5, 2), 31, null, 10.5, { yaw: 1.25 });
  L.put(P.barril(), -15.2, null, 53, {}); L.put(P.barril(), -16.4, null, 53.8, {}); L.put(P.caja(.55), -31, null, 32, { yaw: .4 }); L.put(P.caja(.55), -30.8, null, 5.6, { yaw: .2 }); L.put(P.maceta('flowers'), -8.2, null, 52.6); L.put(P.maceta('poppy'), -21.4, null, 25.4); L.put(P.maceta('flowers'), -22.6, null, -1.6); L.put(P.maceta('poppy'), 24.4, null, 5.2);
  const fence = (pts, seed = 1) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 3)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(ax, bx, t), z = lerp(az, bz, t); L.put(P.valla(3, (seed + i + k) % 4), x, null, z, { yaw: Math.atan2(-(bz - az), bx - ax), s: [l / n / 3, 1, 1] }); } } };
  fence([[-20, 56], [-17, 62], [-8, 65]]); fence([[10.5, 62], [15, 62.6], [20, 60]], 2); fence([[-33, 26], [-32, 34], [-26, 36]], 3); fence([[30, -2], [34, 2], [33, 7]], 1); fence([[-60, 24], [-52, 29], [-45, 28]], 2);
  L.put(P.cartel(), 9.5, null, 30.5, { yaw: .3 }); L.mark('cartel1', 9.5, 30.5, .3); L.put(P.stump(.9, .8), 7.6, null, -.6); L.put(P.log(3.4, .42), 40, null, 24, { yaw: .6 }); L.put(P.log(2.8, .36), -36, null, 8, { yaw: 1.2 });
  // --- clavos gigantes que le sobraron a doña Ojeriza (el modelo es aparte: se hunden)
  L.list('clavos', [32, -14], [-32, -10], [12, 36], [44, 32], [-44, 40]);
  // --- vegetación
  const TR = [[14, 50, 1.25, 3], [-23, 47, 1, 1], [19, 63, .9, 2], [-3, 66, 1.1, 4], [-36, 40, 1.15, 5], [-40, 47, 1, 6], [-34, 53, 1.1, 2], [24, 40, 1, 1], [30, 50, 1.2, 3], [46, 41, 1.05, 4], [55, 34, 1, 5], [62, 18, 1, 6], [50, 0, .95, 2], [38, -8, 1.1, 1], [54, -16, 1.2, 3], [60, -8, 1, 4], [12, -36, .9, 5], [33, -44, 1.1, 6], [57, -30, 1, 1], [-28, -36, 1, 2], [-52, -26, 1.1, 3], [-36, -46, 1.1, 4], [-56, -12, 1.2, 5], [-38, -8, 1, 6], [-66, 22, 1.05, 1], [-58, 30, 1, 2], [-44, 2, .9, 3], [-22, -38, .95, 4], [18, -8, .9, 6], [5.2, 2.6, .85, 5]];
  const tints = ['#ffffff', '#f2ffd0', '#fff2b8', '#dcffd8', '#ffe39c', '#e8ffc8']; L.keep = TR.map(([x, z, s]) => [x, z, 1.2]); for (const [x, z, s, k] of TR) L.put(P.tree(k, tints[k - 1], 1), x, L.h(x, z) - .1, z, { yaw: x * 3.1 + z, s: s * 1.12 });
  const r = rng(77); for (let i = 0; i < 150; i++) { const a = r() * TAU, d = r.range(80, 99), x = cos(a) * d, z = sin(a) * d; if (z < -44 && Math.abs(x) < 44) continue; if (sdPoly(T.F[0].P, x, z) < 6.5) continue; i % 3 ? L.put(P.pine(1 + i % 4, ['#fff', '#e6ffd8', '#d8f4e8', '#fff4c8'][i % 4], 1), x, L.h(x, z) - .3, z, { yaw: a * 5, s: r.range(.8, 1.35), col: null }) : L.put(P.tree(1 + i % 6, tints[i % 6], 1), x, L.h(x, z) - .1, z, { yaw: a * 7, s: r.range(1, 1.5), col: null }); }
  L.scatter(46, 5, [-70, -56, 70, 70], (x, z, r) => { if (!L.free(x, z, 1.4)) return false; L.put(P.bush(r.int(1, 4), r.pick(tints)), x, L.h(x, z) - .1, z, { yaw: r() * 6, s: r.range(.8, 1.35), col: null }); });
  L.scatter(34, 8, [-70, -56, 70, 70], (x, z, r) => { if (!L.free(x, z, 1)) return false; L.put(P.rock(r.int(1, 5), r() < .5 ? 'rock2' : 'mossrock', '#fff'), x, L.h(x, z) - .15, z, { yaw: r() * 6, s: r.range(.35, .95) }); });
  L.scatter(520, 21, [-72, -58, 72, 72], (x, z, r) => { if (!L.free(x, z, .4)) return false; const n = noise2(x * .12, z * .12); L.tuft(x, z, 'tuft', r.range(.45, .85), r.range(.7, 1.1), mixc([.85, 1, .72], [1.2, 1.15, .75], r())); });
  L.scatter(230, 22, [-72, -58, 72, 72], (x, z, r) => { if (!L.free(x, z, .5) || noise2(x * .09 + 5, z * .09) < .05) return false; L.tuft(x, z, noise2(x * .05, z * .05 + 9) > .1 ? 'poppy' : 'flowers', r.range(.65, .95), .8, '#fff'); });
  L.scatter(60, 23, [-20, -58, 60, 60], (x, z, r) => { const h = L.h(x, z); if (h > -.5 || h < -1.0) return false; L.tuft(x, z, 'reed', r.range(1.3, 1.9), 1.2, '#fff', h); });
  for (const [x, z, c, h, s] of [[-30, 14, '#e2503c', .8, .7], [-31.3, 15, '#f2a83c', .5, .45], [35, 26, '#e2503c', .7, .6], [-20, -28, '#8a5ac0', .9, .8], [-21.6, -28.6, '#e2503c', .5, .45], [26, 58, '#f2a83c', .7, .7]]) L.put(P.seta(c, h, s), x, null, z);
  // marcas
  L.mark('inicio', 4, 53, 2.9).mark('puertaFaro', 0, -56, 0, 3.6).mark('camaHuerta', -45, -36, .8).mark('camaCala', 49, -35, -.75).mark('pausa1', 10.5, 44, 2.6).mark('pausa2', -20, 10, 1).mark('pausa3', 43, 17, -1.2).mark('pausa4', -30, -31, 1.4);
  L.extra = { rio: R1, sal: R2, balsa: BALSA }; return L.bake().save('cooked/modorra.bin');
}

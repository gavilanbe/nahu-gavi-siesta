// Lo que Nahu y Gavi hacen sin que nadie se lo pida: los dedos, la cara, los pies, el pelo y las plumas.
// Va después de cada animación y se fija en ella, así que cualquier gesto, nuevo o de siempre, sale con manos y con cara.
import { clamp, lerp, damp, smooth, sin, cos, abs, max, min, PI, noise2, v3, m4, Spring } from './math.js'; import { MODELS } from './model.js';
const X = { L: 1, R: -1 }, S = ['L', 'R'], azar = (a, b) => a + Math.random() * (b - a);

// un puñado de muelles que se mueven juntos
class Muelles {
  constructor(n, k = 220, c = 22) { this.n = n; for (const q of ['x', 'v', 't']) this[q] = new Float32Array(n); this.k = new Float32Array(n).fill(k); this.c = new Float32Array(n).fill(c); this.ya = false; }
  paso(dt) { const { x, v, t, k, c, n } = this; if (!this.ya) { x.set(t); this.ya = true; return x; } dt = min(dt, .05); const m = max(1, Math.ceil(dt / .009)), h = dt / m; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { v[i] += (k[i] * (t[i] - x[i]) - c[i] * v[i]) * h; x[i] += v[i] * h; } return x; }
}

// ---- manos de Nahu. Cada postura: nudillo y punta de los tres dedos (meñique, medio, índice), lo abiertos que están y el pulgar
const p = (c, e, a = 0, t = 0, o = {}) => [o.c1 ?? c, o.e1 ?? e, o.c2 ?? c, o.e2 ?? e, o.c3 ?? c, o.e3 ?? e, a, t];
const MANO = {
  floja: p(.30, .40, .02, .10, { c1: .46, e1: .52, c3: .16, e3: .30 }), puno: p(1.12, 1.30, -.12, .85), garra: p(-.48, 1.02, .42, -.55), abierta: p(-.24, -.14, .42, -.60), plana: p(-.34, .06, .22, -.28),
  indice: p(1.15, 1.32, -.06, .72, { c3: -.20, e3: -.24 }), agarra: p(.92, .84, 0, .62), palma: p(-.02, .10, .22, -.42, { c1: .16, e1: .26 }), pala: p(-.12, .04, -.06, .08), tensa: p(.10, .95, .26, -.15), cuelga: p(.62, .55, .04, .20),
};
const mez = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t))), $ = n => typeof n === 'string' ? MANO[n] : n;
// qué hacen las manos en cada animación: [izquierda, derecha], una sola para las dos, o una función de (tiempo, parámetros)
const MANOS = {
  idle: 'floja', walk: 'floja', run: (t, a) => mez(MANO.floja, MANO.puno, (a.k ?? 1) * 1.1 - .15), yawn: t => mez(MANO.puno, MANO.abierta, smooth(.75, 1.15, t) - smooth(1.55, 1.9, t)), sacude: 'cuelga', scratch: t => [MANO.floja, mez(MANO.garra, MANO.tensa, .5 + .5 * sin(t * 24))],
  skid: 'abierta', salto: (t, a) => { const q = a.q ?? .5; return mez(mez(MANO.puno, MANO.floja, smooth(.05, .3, q)), MANO.abierta, smooth(.32, .8, q)); }, jump: 'floja', fall: 'abierta', land: t => mez(MANO.abierta, MANO.floja, smooth(.06, .3, t)), limp: 'cuelga', glide: 'abierta', gallop: 'plana', gallopIdle: 'plana', crouch: (t, a) => mez(MANO.tensa, MANO.plana, a.k || 0), muelle: 'puno', tuck: 'puno',
  claw1: ['puno', 'garra'], claw2: ['garra', 'puno'], claw3: 'garra', clawA: 'garra', pounce: 'garra', rebote: 'abierta', drillUp: 'puno', drill: 'puno', clavado: 'plana', gun: 'agarra', molinete: 'agarra', lanza: 'abierta', recibe: 'abierta', mareo: t => mez(MANO.floja, MANO.abierta, .5 + .5 * sin(t * 9)), hurt: 'abierta', ko: 'cuelga', swimIdle: 'pala', swim: 'pala', climb: 'agarra',
  tumbado: (t, a) => mez(MANO.palma, MANO.floja, a.so || 0), arrastra: (t, a) => (a.s || 1) > 0 ? ['floja', 'agarra'] : ['agarra', 'floja'], flop: 'cuelga', tira: 'agarra', proa: ['cuelga', 'floja'], panza: 'floja', nap: 'floja', hug: 'agarra', sleepwalk: 'cuelga', sit: 'floja',
  t_neutral: t => ['floja', mez(MANO.palma, MANO.floja, .35 + .35 * sin(t * 3 - .8))], t_happy: t => mez(MANO.abierta, MANO.puno, .15 + .15 * sin(t * 14)), t_angry: 'puno', t_surprise: 'abierta', t_sad: 'cuelga', t_think: ['floja', 'indice'], t_point: ['floja', 'indice'], llama: t => mez(MANO.abierta, MANO.palma, .5 + .5 * sin(t * 12)), t_shrug: 'palma', t_sleepy: 'cuelga', t_facepalm: ['floja', 'plana'],
  resuella: 'agarra', estira: t => mez(MANO.plana, MANO.garra, smooth(.55, .95, t) - smooth(1.9, 2.3, t)), subepantalon: t => mez(MANO.agarra, MANO.floja, smooth(1.0, 1.25, t)), aparta: ['floja', 'abierta'], apoyo: 'floja', barriga: t => ['floja', mez(MANO.floja, MANO.tensa, .5 + .5 * sin(t * 13))], mosca: ['floja', 'abierta'],
};

// ---- caras. [comisura hacia fuera, hacia arriba, boca en «o», mofletes, ceja por fuera, ceja por dentro, párpado de abajo, orejas atrás, orejas caídas, morro, mandíbula]
const CARA = {
  '': [0, -.04, 0, 0, -.12, .34, 0, 0, 0, 0, 0], happy: [.80, 1.0, 0, 1, .55, .55, .50, -.05, 0, 0, .16], shut: [.35, -.30, 0, .85, -.45, -.75, .65, .25, .10, .5, 0], sleep: [.20, .34, 0, .15, -.30, .35, .08, .12, .40, 0, .02],
  tiny: [-.35, -.55, .55, -.10, .95, 1.15, -.25, .35, .10, 0, .16], dizzy: [.10, -.30, .35, .10, .75, .10, 0, .10, .35, 0, .18], bravo: [.45, -.80, 0, .45, .35, -1.0, .32, .55, 0, .9, .05], triste: [-.10, -1.0, .10, -.10, -.75, 1.05, .12, .15, .60, 0, 0],
};
const NF = 11, suma = (o, a, k) => { for (let i = 0; i < NF; i++) o[i] += a[i] * k; };
// bocas al hablar: [fuera, arriba, «o», mandíbula]
const VOCAL = [[.10, .05, 0, 1.0], [.55, .20, 0, .62], [-.25, 0, .85, .78], [-.35, -.05, 1.0, .42], [.30, .30, 0, .80]];
const LETRA = { a: VOCAL[0], e: VOCAL[1], o: VOCAL[2], u: VOCAL[3], i: [.68, .24, 0, .36] }, vocal = q => LETRA[q.nu] || VOCAL[Math.floor(Math.random() * VOCAL.length)];

export class CaraNahu {
  constructor(a) {
    this.a = a; const M = MODELS.nahu.info.mano, D = M.D, A = M.A, P = M.P, PD = M.PD, pu = v3.norm(v3.cross(PD, v3.add(v3.mul(P, .80), v3.mul(D, .32)))); this.eje = { c: v3.mul(A, -1), a: P, t: pu };
    this.m = new Muelles(16, 230, 21); S.forEach((_, s) => [150, 120, 200, 160, 260, 210, 220, 200].forEach((k, i) => { this.m.k[s * 8 + i] = k; this.m.c[s * 8 + i] = 1.45 * Math.sqrt(k); }));
    this.f = new Muelles(NF, 260, 21); this.v = new Muelles(4, 900, 48); this.or = new Muelles(2, 420, 15); this.cej = new Spring(0, 210, 14); this.nu = ''; this.up = 0; this.vo = VOCAL[0]; this.tic = azar(2, 5); this.hue = azar(5, 10); this.ol = -1; this.t = Math.random() * 40; this.low = 0; this.brow = 0; this.eri = 1; this.moja = 0; this.V = [0, 0, 0]; this.ult = null; this.tp = 0;
  }
  manos(r, dt) {
    const a = this.a, m = this.m, T = m.t, fn = a.anim, E = a.mano || MANOS[fn?.nombre] || 'floja', q = typeof E === 'function' ? E(a.t, a.a, a) : E, dos = Array.isArray(q) && (typeof q[0] === 'string' || Array.isArray(q[0])), L = $(dos ? q[0] : q), R = $(dos ? q[1] : q), t = this.t;
    S.forEach((s, j) => { let H = j ? R : L; const g = r.scl[r.idx['hand' + s] * 3], kg = smooth(1.10, 1.55, g); if (kg > 0) H = mez(H, MANO.garra, kg); for (let i = 0; i < 8; i++) T[j * 8 + i] = H[i] + (i < 6 ? .055 : .03) * noise2(t * .55 + j * 9.1, i * 3.7); });
    const x = m.paso(dt), { c, a: ab, t: pu } = this.eje; S.forEach((s, j) => { const q = X[s], o = j * 8, gira = (b, e, k, e2 = null, k2 = 0) => r.r(b + s, e[0] * k + (e2 ? e2[0] * k2 : 0), (e[1] * k + (e2 ? e2[1] * k2 : 0)) * q, (e[2] * k + (e2 ? e2[2] * k2 : 0)) * q); for (let i = 0; i < 3; i++) { gira('d' + (i + 1), c, x[o + i * 2], ab, x[o + 6] * (i - 1)); gira('e' + (i + 1), c, x[o + i * 2 + 1]); } gira('pul', pu, x[o + 7]); });
  }
  paso(r, dt, f) {
    this.t += dt; const a = this.a, t = this.t, J = r.idx.jaw * 3; this.manos(r, dt);
    // la boca al hablar: cada sílaba, una vocal
    const h = a.talk; if (h > this.up + .12) this.vo = vocal(this); this.up = h; const hv = clamp(f.mouth), V = this.v.t; V[0] = this.vo[0] * hv; V[1] = this.vo[1] * hv; V[2] = this.vo[2] * hv; V[3] = hv * (.45 + .55 * this.vo[3]); const v = this.v.paso(dt); r.rot[J] += v[3] * .60;
    // lo que siente
    const F = this.f.t; F.fill(0); suma(F, CARA[f.mood] || CARA[''], 1); if (f.ang > 0) suma(F, CARA.bravo, f.ang); else if (f.ang < 0) suma(F, CARA.triste, -f.ang); const jaw = r.rot[J], calma = !f.mood && abs(f.ang) < .2; if (jaw > .5) { F[2] += .35 * smooth(.5, 1, jaw); F[9] += .5 * smooth(.6, 1, jaw); }
    if (calma) { F[1] += .16 * noise2(t * .23, 3.1); F[4] += .22 * noise2(t * .31, 8.2) + .10; F[5] += .14 * noise2(t * .27, 5.5); }
    // manías: una oreja que se sacude, el hocico que olisquea
    if ((this.tic -= dt) < 0) { this.tic = azar(1.8, 6.5); const i = Math.random() < .5 ? 0 : 1; this.or.v[i] += azar(9, 15) * (Math.random() < .5 ? -1 : 1); if (Math.random() < .35) this.or.v[1 - i] += azar(6, 11); } if (this.ol >= 0) { this.ol += dt; if (this.ol > .85) this.ol = -1; else { const q = max(0, sin(this.ol / .85 * PI * 6)); F[3] += .45 * q; F[9] += .9 * q; } } else if ((this.hue -= dt) < 0) { this.hue = azar(6, 15); if (calma) this.ol = 0; }
    const x = this.f.paso(dt), ce = clamp(this.cej.step(min(dt, .05)), -.7, 1.5); r.rot[J] += max(0, x[10]); const o = this.or.paso(dt), ob = clamp(jaw * .55, 0, .6), dif = .20 * noise2(t * .17, 21), pes = a.blinkT >= 0 ? .16 : 0; this.low = clamp(x[6], -.4, .8);
    for (const s of S) { const q = X[s], k = 1 + dif * q, fu = x[0] + v[0] - .45 * ob, ar = x[1] * k + v[1] - ob * .75, oh = x[2] + v[2]; r.t('boca' + s, q * (fu * .020 - oh * .036), (ar > 0 ? ar * .044 : ar * .026) - oh * .004, -max(0, fu) * .010 - max(0, ar) * .012 + oh * .014); r.t('mof' + s, q * .004 * x[3], x[3] * .017 * k + x[9] * .006 + pes * .012, x[3] * .005 + x[9] * .006 - oh * .004); r.s('mof' + s, 1 + .05 * x[3], 1, 1 + .04 * x[3]);
      const cf = x[4] - pes + (q < 0 ? .22 * x[4] * (calma ? 1 : 0) : 0), cd = x[5] - pes; r.t('brow' + s, 0, (cf + cd) * .0135 + .035 * this.brow + .022 * ce, max(0, -cd) * .006); r.r('brow' + s, 0, 0, clamp((cf - cd) * .27, -.46, .42) * q); r.r('ceja' + s, 0, 0, -(cf + max(0, cd) * .8) * .22 * q);
      r.r('ear' + s, -.45 * x[7], .15 * x[7] * q, (-.55 * x[8] + o[s === 'L' ? 0 : 1] * .055) * q); }
    r.t('jaw', 0, -.004 * x[2] - .003 * v[2], .010 * x[2] + .008 * v[2]); const an = 1 - .16 * clamp(x[2] + v[2]); r.s('jaw', an, 1, 1);
    this.pelo(dt, f);
  }
  // el pelo: se eriza con los sustos y los enfados, se apelmaza con el agua y se queda atrás cuando corre
  pelo(dt, f) {
    const a = this.a, e = 1 + (f.mood === 'tiny' ? .42 : 0) + max(0, f.ang) * .22 + (a.flash > 0 ? .8 : 0); this.eri += (e - this.eri) * (dt > 0 ? 1 - Math.exp(-(e > this.eri ? 26 : 4) * dt) : 1); const M = a.mat, q = [M[12], M[13], M[14]]; if (dt > 0) { if (this.ult) { const v = v3.mul(v3.sub(q, this.ult), 1 / max(dt, .004)); if (v3.len(v) < 60) this.V = v3.damp(this.V, v, 11, dt); } this.ult = q; }
    const w = a.viento || [0, 0, 0], I = [0, 1, 2].map(i => (w[i] * .8 - this.V[i]) * .085), l = Math.hypot(...I), k = l > 1.05 ? 1.05 / l : 1; a.pelo = { eriza: this.eri, moja: a.moja || 0, iner: I.map(v => v * k) };
  }
  olvida() { this.ult = null; this.V = [0, 0, 0]; }
}

// ---- Gavi. Cejas, carrillos, cola en abanico, dedos y plumas. Lo que abre la cola en cada animación, de 0 (cerrada) a 1
const COLA = { perch: .10, jockey: .35, flap: 1, glide: .85, fly: .70, drill: 0, clavado: .8, gun: .45, duck: .3, spin: .8, zarpa: .6, peonza: 1, helice: .5, bumeran: 1, vuelve: .9, posa: 1, mareo: .4, susto: 1, t_happy: .6, t_angry: .95, t_surprise: 1, t_sad: 0, t_think: .15, t_point: .45, slap: .7, remolca: 1, sleep: 0, cabecea: .05, vigia: .3, abanica: .7, acicala: .5, ahueca: .9, empuja: .6 };
const POSADO = new Set(['perch', 'duck', 'jockey', 'zarpa', 'peonza', 'posa', 'susto', 'mareo', 'cabecea', 'sleep', 'vigia', 'abanica', 'acicala', 'ahueca', 'empuja', 'picotea', 'corbata']), VUELA = new Set(['flap', 'glide', 'fly', 'drill', 'helice', 'bumeran', 'vuelve', 'remolca', 'gun']);
const CARAG = { // [ceja por fuera, ceja por dentro, carrillos, párpado de abajo, cresta, plumas]
  '': [.25, .35, 0, 0, 0, 0], happy: [.10, .85, .9, .45, .15, .10], shut: [0, -.35, .7, .55, .1, .25], sleep: [-.35, .55, 0, .1, -.5, .75], tiny: [.95, 1.35, -.2, -.2, .7, .55], dizzy: [.5, .3, .2, 0, .2, .3], bravo: [.35, -1.0, .35, .25, .5, .6], triste: [-.95, .85, -.1, .1, -.6, .2],
};
const cerca = (v, a, t) => smooth(t, t * .62, abs(v - a));
// alas: plegadas enseñan un juego de plumas; abiertas, el otro. al: cuánto de plegada está cada una
export const plegada = (r, s) => { const x = X[s], a = r.idx['wing' + s] * 3, b = r.idx['wing2' + s] * 3, c = r.idx['wing3' + s] * 3, R = r.rot; return cerca(R[b + 1] * x, .95, .42) * cerca(R[c + 1] * x, 1.05, .5) * cerca(R[a + 1] * x, .38, .62) * cerca(R[a], .25, .55) * cerca(R[a + 2] * x, -.92, 1.05) > .5 ? 1 : 0; };
export function alas(r, al, t = 0, fa = null) { for (const s of S) { const x = X[s], i = s === 'L' ? 0 : 1, k = al[i], a = r.idx['wing' + s] * 3, sube = (r.rot[a + 2] * x + 1.32), g = 1 - k; if (g < 1) r.s('wing' + s, max(.001, g)); if (k <= 0) r.s('ala' + s, .001); else { r.s('ala' + s, lerp(.35, 1, k)); r.r('ala' + s, (r.rot[a] - .25) * .5, (r.rot[a + 1] * x - .25) * .35 * x, sube * .92 * x); r.r('ala2' + s, 0, 0, sube * .20 * x); } r.r('wing4' + s, 0, (fa?.[i] ?? r.fan?.[s] ?? cierra(r, s)) * x, 0); } }
const cierra = (r, s) => lerp(-.10, 1.0, smooth(.15, .95, r.rot[r.idx['wing3' + s] * 3 + 1] * X[s]));

export class CaraGavi {
  constructor(a) { this.a = a; this.f = new Muelles(6, 340, 22); this.v = new Muelles(2, 1000, 50); this.co = new Muelles(3, 190, 15); this.cej = new Spring(0, 300, 16); this.nu = ''; this.al = [1, 1]; this.fa = [1, 1]; this.ya = 0; this.t = Math.random() * 40; this.low = 0; this.eri = 1; this.ah = 0; this.vo = VOCAL[0]; this.up = 0; this.yaw = null; this.tic = azar(2, 5); this.V = [0, 0, 0]; this.ult = null; }
  paso(r, dt, f) {
    this.t += dt; const a = this.a, t = this.t, n = a.anim?.nombre || '', h = a.talk, J = r.idx.jaw * 3; if (h > this.up + .12) this.vo = vocal(this); this.up = h; const V = this.v.t; V[0] = clamp(f.mouth) * (.5 + .5 * this.vo[3]); V[1] = clamp(f.mouth) * this.vo[1]; const v = this.v.paso(dt); r.rot[J] += v[0] * .66;
    const F = this.f.t; F.fill(0); const mete = (q, k) => { for (let i = 0; i < 6; i++) F[i] += q[i] * k; }; mete(CARAG[f.mood] || CARAG[''], 1); if (f.ang > 0) mete(CARAG.bravo, f.ang); else if (f.ang < 0) mete(CARAG.triste, -f.ang); if (!f.mood) { F[0] += .28 * noise2(t * .5, 2.2); F[1] += .22 * noise2(t * .43, 9.2); } const jaw = r.rot[J]; F[4] += .35 * smooth(.2, .9, jaw); const x = this.f.paso(dt), ce = clamp(this.cej.step(min(dt, .05)), -.7, 1.5); this.low = clamp(x[3], -.3, .7);
    for (const s of S) { const q = X[s], asi = 1 + .35 * q * noise2(t * .21, 14); const cf = x[0] * asi, cd = x[1]; r.t('brow' + s, 0, (cf + cd) * .0090 + .004 + .015 * ce, -.003 * max(0, cd)); r.r('brow' + s, 0, 0, clamp(-.22 + (cf - cd) * .42, -.80, .34) * q); r.t('mof' + s, q * (.006 * x[2] + .003 * v[0]), .012 * x[2], .002 * x[2]); r.s('mof' + s, 1 + .10 * x[2], 1 + .04 * x[2], 1 + .06 * x[2]); }
    r.r('crest', .55 * x[4]); r.r('crest2', .35 * x[4]);
    // la cola: se abre para frenar, para girar y para hacerse notar; cerrada, da algún golpecito
    if ((this.tic -= dt) < 0) { this.tic = azar(1.4, 4.6); if (Math.random() < .6) this.co.v[0] += azar(3, 6); this.co.v[2] += azar(-7, 7); } const M = a.mat, ya = Math.atan2(M[8], M[10]), gi = this.yaw === null || dt <= 0 ? 0 : clamp(Math.atan2(sin(ya - this.yaw), cos(ya - this.yaw)) / dt * .10, -.6, .6); this.yaw = ya; const C = this.co.t; C[0] = (COLA[n] ?? .25) + abs(gi) * .5 + clamp(-this.V[1] * .05, 0, .5) + max(0, f.ang) * .3; C[1] = gi; C[2] = 0; const c = this.co.paso(dt), ab = clamp(c[0], -.1, 1.25); r.r('colaL', 0, .34 - .84 * ab, 0); r.r('colaR', 0, -.34 + .84 * ab, 0); r.r('tail', c[2] * .012, -c[1] * .5, -c[1] * .35);
    // dedos: agarrados cuando va posado, sueltos cuando vuela
    const de = POSADO.has(n) ? .55 : VUELA.has(n) ? .80 : 0; if (de) for (const s of S) r.r('ded' + s, de + .05 * noise2(t * .9, s === 'L' ? 1 : 7));
    const e = 1 + x[5] + (a.flash > 0 ? 1.2 : 0) + this.ah + (n === 'susto' ? .9 : 0); this.eri += (e - this.eri) * (dt > 0 ? 1 - Math.exp(-(e > this.eri ? 24 : 6) * dt) : 1); const q = [M[12], M[13], M[14]]; if (dt > 0) { if (this.ult) { const w = v3.mul(v3.sub(q, this.ult), 1 / max(dt, .004)); if (v3.len(w) < 60) this.V = v3.damp(this.V, w, 11, dt); } this.ult = q; } const w = a.viento || [0, 0, 0], I = [0, 1, 2].map(i => (w[i] * .8 - this.V[i]) * .08), l = Math.hypot(...I), k = l > 1 ? 1 / l : 1; a.pelo = { eriza: this.eri, moja: a.moja || 0, iner: I.map(v => v * k) };
  }
  // al final de todo: cambia las alas abiertas por las recogidas, o al revés
  tras(r, dt) { S.forEach((s, i) => { const q = plegada(r, s); this.al[i] = dt > 0 && this.ya ? clamp(damp(this.al[i], q * 1.06 - .03, 34, dt)) : q; const f = r.fan?.[s] ?? cierra(r, s); this.fa[i] = dt > 0 && this.ya ? damp(this.fa[i], f, 22, dt) : f; }); this.ya = 1; alas(r, this.al, this.t, this.fa); }
  olvida() { this.ult = null; this.V = [0, 0, 0]; this.yaw = null; }
}
export const cara = a => a.name === 'nahu' ? new CaraNahu(a) : a.name === 'gavi' ? new CaraGavi(a) : null;

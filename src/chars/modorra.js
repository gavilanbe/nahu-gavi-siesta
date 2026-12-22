// Cómo actúan los vecinos del valle. Cada función da la postura de ahora mismo; del paso de una a otra se encarga el intérprete (actua.js).
// a.tt reloj propio, a.fr frase, a.tf tiempo en la frase, a.gol golpe de voz, a.en énfasis reciente, a.solo nadie cerca, a.quieta no mires al dúo, a.y0 salto, a.tb temblor
import { sin, cos, abs, max, min, clamp, smooth, lerp, PI, TAU } from '../math.js'; import { ANIM } from './gente.js'; import { mano, manos, alt, entra, cabezada } from '../cuerpo.js';
const X = { L: 1, R: -1 }, S = ['L', 'R'], bache = (u, a, b) => u > a && u < b ? sin((u - a) / (b - a) * PI) : 0; // subida y bajada entre a y b
// ---- la Nana: mece, teje y señala con la aguja
const N = {
  mece(r, a, k = 1) { const b = sin(a.tt * 1.7); r.r('silla', b * .10 * k); r.t('silla', 0, abs(b) * .012 * k, b * .055 * k); r.r('body', -b * .02 * k); r.r('neck', -b * .04 * k); r.r('head', -b * .035 * k); },
  // clava, enrolla, saca y pasa; de vez en cuando tira del ovillo
  teje(r, a, k = 1) { const w = a.tt * 9.2, u = (a.tt % 8.7) / 1.2, p = u < 1 ? sin(u * PI) * k : 0; mano(r, 'L', [-.24 + .02 * sin(w + 2), -.30 + .035 * cos(w + 1) * k, .66 + .03 * sin(w + 2.4) * k], a, { vida: 0 }); mano(r, 'R', [-.24 + .05 * sin(w) * k + .75 * p, -.30 + .07 * cos(w) * k + .42 * p, .66 + .06 * sin(w + .6) * k - .16 * p], a, { vida: 0 }); r.r('head', .05 * p, -.22 * p, 0); },
  idle(r, t, a) { N.mece(r, a); N.teje(r, a); const s = a.solo; r.r('neck', .17 * s); r.r('head', .22 * s + sin(a.tt * 2.3) * .015, sin(a.tt * .31) * .05, sin(a.tt * .8) * .03); },
  t_neutral(r, t, a) { const v = alt(a, 3); N.mece(r, a, .4); r.r('body', .04 + .03 * a.en); r.r('head', .07, 0, [.07, -.08, .03][v]); if (v === 0) manos(r, a, [-.20, -.44, .62], 'abre'); else if (v === 1) manos(r, a, [-.25, -.46, .58], ['cuenta', { mas: [.1, .16, 0], g: 1.6 }]); else manos(r, a, 'ofrece', [-.30, -.40, .58]); },
  t_happy(r, t, a) { const b = sin(a.tt * 3.4); N.mece(r, a, 1.25); r.r('body', -.05, 0, b * .03); r.r('neck', -.04); r.r('head', .02, 0, .15 + b * .05); r.t('armL', 0, .03, 0); r.t('armR', 0, .03, 0); if (alt(a, 2)) manos(r, a, [-.40, -.02, .66], [-.40, -.06, .62]); else manos(r, a, [-.30, -.42, .60], ['abre', { mas: [0, .14, 0] }]); },
  t_point(r, t, a) { N.mece(r, a, .15); r.r('body', .10); r.r('neck', .04); r.r('head', .08, .06, -.05); manos(r, a, [-.16, -.44, .60], ['senala', { g: 2.4, mas: [.12, .10 + .05 * sin(t * 7) * a.en, -.05] }]); },
  t_think(r, t, a) { N.mece(r, a, .5); r.r('neck', -.05); r.r('head', -.10, .10, .15); manos(r, a, [-.28, -.42, .60], ['barbilla', { mas: [.20, -.16, .10] }]); },
  t_sad(r, t, a) { N.mece(r, a, .25); r.r('body', .09); r.r('neck', .12); r.r('head', .20, sin(t * 2.1) * .13, .07); r.t('armL', 0, -.02, .01); r.t('armR', 0, -.02, .01); manos(r, a, [-.34, -.52, .58], [-.34, -.56, .54]); },
  t_angry(r, t, a) { const k = entra(t, .2); r.r('silla', .05 * k); r.r('body', .14 * k); r.r('neck', .06); r.r('head', .04, 0, -.06); a.quieta = 0; manos(r, a, ['cadera', { vida: 0 }], [.16 + .04 * sin(t * 13), .48 + .10 * sin(t * 13), .62]); },
  t_surprise(r, t, a) { const k = entra(t, .16) * (1 - .45 * smooth(.9, 1.8, t)); r.r('silla', -.17 * k); r.t('silla', 0, .012 * k, -.05 * k); r.r('body', -.05 * k); r.r('neck', -.10 * k); r.t('head', 0, .03 * k, 0); r.r('head', .05 * k); for (const s of S) mano(r, s, ['alza', 'arriba'][s === 'R' ? 1 : 0], a, { mas: [-.10, -.10, .10] }); },
  t_shrug(r, t, a) { const k = entra(t, .22); N.mece(r, a, .3); r.r('head', -.03, 0, .18 * k); r.t('armL', 0, .045 * k, 0); r.t('armR', 0, .045 * k, 0); manos(r, a, 'hombro', 'hombro', { mas: [.05, .10, 0] }); },
  t_sleepy(r, t, a) { const [c, j] = cabezada(a.tt, .20); N.mece(r, a, .6); N.teje(r, a, .5 * (1 - c)); r.r('neck', .22 * c); r.r('head', .42 * c - .10 * j, 0, .14 * c); a.lid = .35 + .65 * c; },
  t_facepalm(r, t, a) { N.mece(r, a, .2); r.r('body', .05); r.r('neck', .10); r.r('head', .14, sin(t * 3.2) * .10, .05); manos(r, a, [-.26, -.46, .58], ['frente', { mas: [.10, .06, .12] }]); },
  t_sing(r, t, a) { const w = a.tt * 1.55, b = sin(w); r.r('silla', b * .05, 0, 0); r.r('body', -.03, 0, b * .07); r.r('neck', -.06, 0, b * .06); r.r('head', -.08, b * .10, b * .10); mano(r, 'L', [.44 + .16 * sin(w), .10 + .22 * cos(w * 2), .60], a); mano(r, 'R', [.44 - .16 * sin(w), .10 + .22 * cos(w * 2 + .7), .60], a); },
  sleep(r, t, a) { N.mece(r, a, .55); const b = sin(a.tt * 1.7 - .8); r.r('body', .07); r.r('neck', .30 + b * .02); r.r('head', .34 + b * .03, .10, .20); manos(r, a, [-.30, -.55, .54], [-.30, -.60, .50]); a.quieta = 1; },
};
// ---- don Pausa: cuelga, y todo le llega tarde y despacio
const Z = {
  cuelga(r, a, k = 1) { const T = a.tt, b = sin(T * .85); r.r('root', sin(T * .53) * .025, 0, b * .055 * k); r.r('body', sin(T * .53 - .6) * .03, sin(T * .31) * .06, -b * .015); r.r('neck', 0, 0, -b * .03); r.r('head', 0, sin(T * .27) * .05, -b * .03 + sin(T * .37) * .05); },
  brazo(r, a, k = 1) { const T = a.tt; mano(r, 'R', [.14 - sin(T * .85 - .9) * .16, -.92, .22 + sin(T * .53 - .9) * .10], a, { vida: .03, k }); },
  idle(r, t, a) { Z.cuelga(r, a); Z.brazo(r, a); r.r('head', .08 * a.solo); },
  t_neutral(r, t, a) { const v = alt(a, 3); Z.cuelga(r, a, .7); r.r('head', .04, 0, [.12, -.10, .05][v]); mano(r, 'R', ['abre', 'pecho', 'baja'][v], a, { mas: v === 1 ? [0, .06, .08] : [0, .12 * sin(t * .9), 0] }); },
  t_happy(r, t, a) { Z.cuelga(r, a, 1.3); r.r('neck', -.05); r.r('head', -.12, 0, .16 * sin(t * .9)); mano(r, 'R', [.62 + .20 * sin(t * 1.9), .52, .36], a); },
  t_point(r, t, a) { const k = smooth(.1, 1.6, t); Z.cuelga(r, a, .5); r.r('body', 0, -.10 * k, 0); r.r('head', 0, 0, -.10 * k); mano(r, 'R', [lerp(.3, .20, k), lerp(-.8, .02, k), lerp(.4, .98, k)], a, { vida: .03 }); },
  t_surprise(r, t, a) { const k = smooth(.25, 1.0, t); Z.cuelga(r, a, .3); r.r('neck', -.14 * k); r.s('neck', 1, 1 + .10 * k, 1 + .10 * k); r.r('head', -.16 * k); mano(r, 'R', [lerp(.3, .72, k), lerp(-.8, .55, k), .42], a); },
  t_think(r, t, a) { Z.cuelga(r, a, .6); r.r('head', -.08, .12, .16); mano(r, 'R', 'barbilla', a, { mas: [.10, -.06, .08], vida: .03 }); },
  t_sad(r, t, a) { Z.cuelga(r, a, .5); Z.brazo(r, a); r.r('neck', .12); r.r('head', .24, sin(t * .9) * .10, .06); },
  t_angry(r, t, a) { Z.cuelga(r, a, .3); r.r('neck', .06); r.r('head', .06, 0, -.10); mano(r, 'R', [.44, .30 + .14 * sin(t * 2.8), .66], a); },
  t_shrug(r, t, a) { Z.cuelga(r, a, .5); r.r('head', 0, 0, .22 * smooth(0, .9, t)); mano(r, 'R', 'hombro', a, { mas: [.1, .1, 0] }); },
  t_sleepy(r, t, a) { const [c, j] = cabezada(a.tt, .13); Z.cuelga(r, a); r.r('neck', .16 * c); r.r('head', .40 * c - .16 * j, 0, .12 * c); mano(r, 'R', [.3 - .1 * c, -.55 - .40 * c, .60 - .35 * c], a); a.lid = .45 + .55 * c; },
  t_facepalm(r, t, a) { Z.cuelga(r, a, .3); r.r('neck', .08); r.r('head', .12, sin(t * 1.2) * .08, 0); mano(r, 'R', 'ojos', a, { mas: [-.1, .02, .06] }); },
  sleep(r, t, a) { const b = sin(a.tt * 1.1); Z.cuelga(r, a, 1.5); Z.brazo(r, a); r.r('neck', .18); r.r('head', .30 + b * .04, .1, .16); r.s('body', 1 + b * .02, 1 + b * .03, 1); a.quieta = 1; },
};
// ---- las ovejas: rumian, sacuden una oreja, cargan el peso en un lado
const O = {
  rumia(r, a, k = 1) { const T = a.tt + a.s * 1.7, on = smooth(0, .4, sin(T * .42) + .55) * k, w = T * 8.4; r.t('jaw', sin(w * .5) * .022 * on, -abs(sin(w * .5)) * .014 * on, 0); r.r('head', abs(sin(w * .5)) * .02 * on, 0, sin(w * .5) * .018 * on); },
  vida(r, a, k = 1) { const T = a.tt + a.s * 2.3, b = sin(T * .55), u = (T * .21) % 1, v = (T * .17 + .4) % 1, w = (T * .13) % 1; r.r('body', 0, 0, b * .022 * k); r.t('body', b * .02 * k, 0, 0); r.r('earL', 0, 0, .05 + bache(u, .02, .07) * .8 + bache(u, .08, .13) * .6); r.r('earR', 0, 0, -.05 - bache(v, .30, .35) * .8); r.r('tail', 0, sin(T * 22) * .45 * smooth(.0, .03, w) * (1 - smooth(.14, .20, w)), 0); const q = (T * .11) % 1; r.r('blR', bache(q, .5, .56) * -.35); },
  idle(r, t, a) { const T = a.tt + a.s * 3.1, g = smooth(.62, .78, sin(T * .36)) * a.solo; O.vida(r, a); O.rumia(r, a, 1); r.r('body', .10 * g); r.r('head', .95 * g + sin(T * .8) * .05 * (1 - g), sin(T * .5) * .10, 0); r.t('head', 0, -.10 * g, .08 * g); a.quieta = g; },
  t_neutral(r, t, a) { const v = alt(a, 3); O.vida(r, a); r.r('head', .04 - .04 * a.en, [0, .16, -.10][v], [.05, -.10, .08][v]); r.r('earL', 0, 0, .18 * a.gol); r.r('earR', 0, 0, -.18 * a.gol); if (v === 0) { r.r('flL', -.35 - .5 * a.gol); r.t('flL', 0, .03 + .04 * a.gol, .02); r.r('body', 0, 0, -.03); } else if (v === 2) { r.t('body', 0, -.02, .07); r.r('body', .06); } },
  t_happy(r, t, a) { const h = t < .95 ? abs(sin(t * PI / .475)) : 0, q = sin(a.tt * 7); a.y0 = h * .26; O.vida(r, a); for (const s of S) { r.r('fl' + s, -.55 * h); r.r('bl' + s, .55 * h); r.r('ear' + s, 0, 0, (.30 + .5 * h) * X[s]); } r.r('body', -.10 * h, 0, q * .03 * (1 - h)); r.r('head', -.14, 0, q * .10); r.r('tail', 0, sin(a.tt * 24) * .5, 0); },
  t_angry(r, t, a) { const c = (t * 1.7) % 1, p = c < .35 ? smooth(0, .35, c) : 1 - smooth(.35, .95, c); r.t('body', 0, -.02, -.05); r.r('body', .07); r.r('head', .20, sin(t * 9) * .03, 0); r.r('flL', lerp(.42, -.50, p)); r.t('flL', 0, .07 * sin(min(1, c / .35) * PI), 0); for (const s of S) r.r('ear' + s, -.2, 0, -.40 * X[s]); r.r('tail', -.4); },
  t_surprise(r, t, a) { const k = entra(t, .10), h = t < .34 ? sin(t / .34 * PI) : 0; a.y0 = h * .28; for (const s of S) { r.r('fl' + s, -.34 * k, 0, .24 * X[s] * k); r.r('bl' + s, .34 * k, 0, .24 * X[s] * k); r.r('ear' + s, 0, 0, .85 * X[s] * k); } r.r('head', -.18 * k); r.t('head', 0, .05 * k, -.03 * k); r.r('tail', -.9 * k); r.s('body', 1, 1 + .06 * k, 1); },
  t_sad(r, t, a) { const k = entra(t, .5); r.r('body', -.24 * k); r.t('body', 0, -.10 * k, -.03 * k); for (const s of S) { r.r('fl' + s, .24 * k); r.r('bl' + s, -.85 * k); r.t('bl' + s, 0, -.02, .08 * k); r.r('ear' + s, 0, 0, -.55 * X[s] * k); } r.r('head', .50 * k, sin(t * 1.8) * .10, .10 * k); },
  t_think(r, t, a) { const k = entra(t, .3); O.vida(r, a, .5); r.r('head', -.08 * k, .10, .24 * k); r.r('earL', 0, 0, .55 * k); r.r('earR', 0, 0, .30 * k); r.r('flR', -.75 * k); r.t('flR', 0, .05 * k, .04 * k); r.t('jaw', sin(a.tt * 3) * .018, 0, 0); },
  t_point(r, t, a) { const k = entra(t, .22); r.t('body', 0, 0, .05 * k); r.r('flR', -1.15 * k); r.t('flR', 0, .06 * k, .05 * k); r.t('head', 0, .05 * k, .10 * k); r.r('head', -.05 * k); r.r('tail', -1.1 * k); for (const s of S) r.r('ear' + s, 0, 0, .35 * X[s] * k); },
  t_shrug(r, t, a) { const k = entra(t, .22); r.t('body', 0, .03 * k, 0); r.r('head', 0, 0, .26 * k); r.t('head', 0, -.05 * k, 0); for (const s of S) { r.r('ear' + s, 0, 0, .55 * X[s] * k); r.r('fl' + s, 0, 0, .16 * X[s] * k); } },
  t_sleepy(r, t, a) { const [c, j] = cabezada(a.tt, .24); r.t('body', 0, -.05 * c, 0); r.r('head', .60 * c - .15 * j, 0, .14 * c); for (const s of S) { r.r('ear' + s, 0, 0, (-.45 * c + .5 * j) * X[s]); r.r('fl' + s, -.10 * c, 0, .08 * c * X[s]); } a.lid = .3 + .7 * c; },
  t_facepalm(r, t, a) { r.r('head', .42, sin(t * 3.4) * .16, 0); for (const s of S) r.r('ear' + s, 0, 0, -.5 * X[s]); r.t('body', 0, -.03, 0); },
  // paso lento de cuatro tiempos y, deprisa, trote en diagonal. a.v: velocidad de 0 a 1
  walk(r, p, a) { const v = a.v ?? 1, F = { blL: 0, flL: .25, blR: .5, flR: .75 }, T = { blL: 0, flR: .04, blR: .5, flL: .54 }, A = lerp(.38, .66, v), sw = lerp(.36, .48, v); for (const q of ['blL', 'flL', 'blR', 'flR']) { const u = ((p / TAU - lerp(F[q], T[q], v)) % 1 + 1) % 1, on = u < sw, k = on ? smooth(0, sw, u) : (u - sw) / (1 - sw); r.r(q, on ? lerp(A, -A, k) : lerp(-A, A, k)); r.t(q, 0, on ? sin(k * PI) * lerp(.05, .10, v) : 0, 0); } const w = p * 2, bo = lerp(.012, .055, v); r.t('body', sin(p) * .018 * (1 - v), (.5 + .5 * cos(w)) * bo, 0); r.r('body', sin(w) * lerp(.012, .035, v), sin(p) * .03, sin(p + .6) * lerp(.045, .02, v)); r.r('head', -sin(w - .5) * lerp(.05, .09, v), -sin(p) * .04, 0); for (const s of S) r.r('ear' + s, 0, 0, (.5 + .5 * cos(w - 1)) * lerp(.10, .45, v) * X[s]); r.r('tail', cos(w) * .2, sin(p) * .3, 0); },
  jump(r, t, a) { const k = clamp(t * 6); r.r('body', -.28 + t * .56); for (const s of S) { r.r('fl' + s, lerp(-1.25, -.35, smooth(.45, 1, t)) * k); r.r('bl' + s, lerp(1.15, .30, smooth(.55, 1, t)) * k); r.r('ear' + s, 0, 0, (.8 - t * .5) * X[s]); } r.r('head', .16 - t * .34); r.r('tail', -.5); },
  sleep(r, t, a) { const b = sin(a.tt * 1.6 + a.s); r.t('body', 0, -.24, 0); r.s('body', 1 + b * .03, 1 + b * .04, 1 + b * .02); r.r('head', .45 + b * .04, .3, .2); r.r('earL', 0, 0, -.35 + bache((a.tt * .15 + a.s * .1) % 1, .3, .34) * .7); r.r('earR', 0, 0, .35); for (const s of S) { r.r('fl' + s, -1.35); r.r('bl' + s, 1.35); } a.quieta = 1; },
};
// ---- el Abuelo es una montaña: solo tiene cara, y pesa. o: párpado, lo: sube el de abajo, b: cejas [izq, der], z: hacia dentro (enfado) o hacia fuera (pena), g: guías del bigote, t: ceja que se tuerce
const gesto = (r, a, { o = .42, lo = 0, b = [0, 0], z = 0, g = 0, ab = 0 }) => {
  const T = a.tt, q = sin(T * .8), op = (a.open ?? o) * (1 - (a.parp || 0)), m = a.talk || 0, cer = 1 - (a.jaw || 0); S.forEach((s, i) => { const x = X[s];
    r.r('lid' + s, lerp(.92, -.52, op)); r.r('low' + s, lerp(-.34, .02, min(1, op)) - lo * .34); r.t('brow' + s, 0, (b[i] + (a.brow || 0)) * 1.9 + q * .10 + a.gol * 1.15, 0); r.r('brow' + s, 0, 0, -z * .34 * x - (b[i] - (b[0] + b[1]) / 2) * .16 * x);
    r.r('big' + s, 0, 0, (.05 * sin(T * .8 - .5) + (m + ab * .6) * .17 + g * .24) * x); r.t('big' + s, 0, q * .12 + (m + ab) * .95 + g * .35 + a.gol * .22, 0); }); r.t('jaw', 0, -(a.jaw || 0) * 8.8 - (m * 3.5 + ab * 6) * cer, 0); };
const A = {
  // rumia, una ceja se le va sola y de vez en cuando suelta el aire por el bigote
  idle(r, t, a) { const T = a.tt, u = (T * .071) % 1, v = (T * .093 + .4) % 1, f = bache(v, .1, .3); gesto(r, a, { o: .44 - .16 * f, b: [bache(u, .30, .48) * .8 - .1 * f, bache(u, .33, .46) * -.2 - .1 * f], g: .5 * bache(v, .22, .40) + .12 * sin(T * 23) * bache(v, .24, .38), ab: .05 * f }); },
  t_neutral(r, t, a) { gesto(r, a, { o: .46, b: [[.55, -.1], [-.1, .65], [.15, .15]][alt(a, 3)] }); }, t_happy(r, t, a) { const h = sin(t * 9) * smooth(1.3, .2, t); gesto(r, a, { o: .52, lo: 1.35, b: [.75 + .2 * h, .75 + .2 * h], z: -.45, g: 1 + .3 * h }); },
  t_angry(r, t, a) { const k = entra(t, .25); gesto(r, a, { o: .40, lo: .4, b: [-.72 * k, -.72 * k], z: 1.05 * k, g: -.7 * k }); }, t_sad(r, t, a) { gesto(r, a, { o: .34, b: [.25, .25], z: -1.05, g: -1 }); },
  t_surprise(r, t, a) { const k = entra(t, .3) * (1 - .35 * smooth(1.4, 2.6, t)); gesto(r, a, { o: lerp(.42, 1.02, k), b: [1.25 * k, 1.25 * k], z: -.4 * k, g: .5 * k, ab: .18 * k }); }, t_think(r, t, a) { gesto(r, a, { o: .42, b: [1.05, -.4], z: .25, g: .15 + .2 * sin(t * 1.7) }); },
  t_point(r, t, a) { gesto(r, a, { o: .62, b: [.5, .5], z: -.1, g: .3 }); }, t_shrug(r, t, a) { const k = entra(t, .3); gesto(r, a, { o: .36, b: [.95 * k, .95 * k], z: -.8 * k, g: -.5 * k }); },
  t_sleepy(r, t, a) { const [c, j] = cabezada(a.tt, .16); gesto(r, a, { o: .32 * (1 - c) + .55 * j, b: [-.3 * c + .8 * j, -.3 * c + .8 * j], g: -.4 }); }, t_facepalm(r, t, a) { gesto(r, a, { o: .03, b: [-.45, -.45], z: .3, g: -.6 }); },
  // el bostezo que abre la puerta, y el estornudo
  bosteza(r, t, a) { const k = smooth(0, 1.6, t); gesto(r, a, { o: lerp(.42, .02, smooth(.3, 1.6, t)), b: [1.2 * k, 1.2 * k], z: -.5 * k, g: .9 * k, ab: k }); },
  achis(r, t, a) { const k = entra(t, .06) * (1 - smooth(.35, 1.2, t)); gesto(r, a, { o: 0, lo: .8 * k, b: [-.9 * k, -.9 * k], z: .9 * k, g: 1.6 * k, ab: 1.15 * k }); },
  sleep(r, t, a) { const b = sin(a.tt * 1.1), s = smooth(-.2, 1, b); gesto(r, a, { o: .02, b: [-.25 + .15 * s, -.25 + .15 * s], g: -.2 + 1.0 * s + .10 * sin(a.tt * 26) * s, ab: .16 * s }); },
};
for (const [o, k] of [[O, ['walk', 'jump']]]) for (const n of k) o[n].libre = 1;
Object.assign(ANIM, { nana: N, pausa: Z, oveja: O, abuelo: A });

// La zeta y la galleta, cuando abren los ojos. No tienen brazos: todo lo dicen doblándose.
import { ANIM } from './gente.js'; import { FICHA } from './fichas.js'; import { K } from '../actor.js'; import { sin, abs, PI } from '../math.js';
const cuelga = (tip, k, c, tope = .8) => [tip, { k, c, g: 0, aire: 1.2, tope }], pop = (t, a = .10, b = .30, q = 1.22) => K(t, [[0, 0], [a, q], [b, 1]]);
Object.assign(FICHA, {
  zviva: { genio: { f: 1.25, z: .55 }, cab: [['medio', .25], ['alta', .75]], tr: [], giro: [.55, .35], aire: { b: 'medio', v: .4, s: .02 }, acento: 1.35, nervio: 1, vivo: [['medio', .02], ['alta', .03]], boca: { W: 21, linea: '#2c0e5e', gr: 3.4, dientes: 'uno', f0: '#24083e', f1: '#6a1c6a' }, blandos: { gorro: cuelga([.22, .2, 0], 260, 9, .5) } },
  galletona: { genio: { f: .95, z: .62 }, cab: [['body', 1]], tr: [], giro: [.30, .25], aire: { b: 'body', v: .24, s: .014 }, acento: 1.1, nervio: .9, vivo: [['body', .02]], boca: { W: 20, linea: '#4a2008', gr: 3, dientes: 'fila', f1: '#8a3020' } },
});
const cejas = (r, y, g) => { r.t('browL', 0, y, 0); r.t('browR', 0, y, 0); r.r('browL', 0, 0, g); r.r('browR', 0, 0, -g); };
// h: el hueso de la cara; c: el del cuerpo
const cosa = (c, h, x = {}) => {
  const A = {
    idle(r, t) { const s = sin(t * 1.9); r.r(c, 0, 0, .05 * s); r.r(h, 0, 0, -.07 * s); },
    t_neutral(r, t) { const s = sin(t * 2.6); r.r(c, .05, 0, .04 * s); r.r(h, .04, .05 * s, -.05 * s); },
    t_angry(r, t) { const k = pop(t), j = sin(t * 34) * .018; r.r(c, .10 * k, 0, j); r.r(h, .13 * k, 0, -j * 2); cejas(r, -.045 * k, .42 * k); },
    t_surprise(r, t) { const k = pop(t); r.s(c, 1 - .07 * k, 1 + .12 * k, 1 - .07 * k); r.r(h, -.17 * k); cejas(r, .07 * k, -.12 * k); if (r.idx.gorro !== undefined) r.t('gorro', 0, .13 * K(t, [[0, 0], [.10, 1], [.34, 0]]), 0); },
    t_sad(r, t) { const k = pop(t, .3, .5, 1); r.r(c, 0, 0, .10 * k); r.r(h, .16 * k, 0, .10 * k); cejas(r, .025 * k, -.36 * k); },
    t_happy(r, t) { const q = sin(t * 8), b = abs(q); r.t(c, 0, b * .07, 0); r.s(c, 1 - b * .03, 1 + b * .05, 1); r.r(c, 0, 0, q * .09); r.r(h, -.06, 0, -q * .06); cejas(r, .04, -.05); },
    t_shrug(r, t) { const k = pop(t, .16, .4); r.r(c, 0, .18 * k, .15 * k); r.r(h, -.04 * k, 0, -.30 * k); r.t('browL', 0, .06 * k, 0); r.r('browR', 0, 0, -.12 * k); },
    t_think(r, t) { const k = pop(t, .2, .4, 1.05); r.r(h, -.06 * k, .22 * k, .16 * k); r.t('browL', 0, .055 * k, 0); r.t('browR', 0, -.03 * k, 0); },
    t_point(r, t) { const k = pop(t); r.r(c, .06 * k, .30 * k, -.10 * k); r.r(h, .05 * k, .14 * k, .06 * k); cejas(r, .03 * k, .1 * k); },
    t_facepalm(r, t) { const k = pop(t, .2, .5, 1.1); r.r(c, .05 * k); r.r(h, .34 * k, 0, .05 * k); cejas(r, -.03 * k, -.2 * k); },
    // cabezadas cada vez más hondas
    t_sleepy(r, t) { const n = (t * .55) % 1, d = n < .75 ? n / .75 : 1 - (n - .75) / .25, z = Math.min(1, .55 + t * .2); r.r(c, .10 * d * z, 0, .05 * d); r.r(h, .36 * d * d * z, 0, .10 * d); cejas(r, .02, -.12); },
    sleep(r, t) { const b = sin(t * 2.1); r.r(c, 0, 0, .13); r.s(c, 1 + b * .014, 1 + b * .03, 1); r.r(h, .26 + b * .03, 0, .16); cejas(r, .02, -.15); },
    ...x,
  }; return A;
};
ANIM.zviva = cosa('medio', 'alta', {
  // se planta contra los dientes: el cuerpo atrás y los pies por delante
  frena(r, t) { const k = pop(t, .07, .26, 1.3), j = sin(t * 40) * .02; r.r('baja', -.34 * k, 0, j); r.r('medio', .10 * k); r.r('alta', .22 * k, 0, -j); cejas(r, .06 * k, -.1 * k); },
});
const G = cosa('root', 'body'); ANIM.galletona = Object.fromEntries(Object.entries(G).map(([k, f]) => [k, (r, t, a) => { f(r, t, a); if (a.mord) r.s('trozo', .001, .001, .001); }]));
void PI;

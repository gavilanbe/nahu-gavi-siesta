// Animaciones del reparto y de los enemigos. (r, t, a, actor)
import { sin, cos, abs, max, min, lerp, clamp, smooth, PI, TAU, ease } from '../math.js'; import { K } from '../actor.js';
const X = { L: 1, R: -1 }, S = ['L', 'R'], hd = (r, a) => r.r('head', a.hp || 0, a.hy || 0, 0);
export const ANIM = {
  ojeriza: {
    drive(r, t, a) { const b = sin(t * 9) * .03; r.r('body', -.10 + b, 0, a.lean || 0); r.r('head', .05 - b, 0, 0); for (const s of S) { r.r('wing' + s, -1.25, 0, .15 * X[s]); r.r('wing2' + s, -.35, 0, -.3 * X[s]); } r.r('falda', -.35 + b * 2); r.r('footL', -.9); r.r('footR', -.9); },
    hammer(r, t, a) { const c = (t * 1.6) % 1, k = c < .55 ? ease.io(c / .55) : 1 - ease.in((c - .55) / .13 > 1 ? 1 : (c - .55) / .13); r.r('body', lerp(.35, -.30, k)); r.r('head', lerp(-.2, .1, k)); for (const s of S) { r.r('wing' + s, lerp(-1.1, -3.0, k), 0, -.1 * X[s]); r.r('wing2' + s, -.4, 0, -.2 * X[s]); } },
    hit(r, t, a) { const k = K(t, [[0, 1], [.4, .8], [.7, 0]]); r.r('body', -.5 * k); r.r('head', .3 * k, sin(t * 40) * .2 * k); for (const s of S) { r.r('wing' + s, -.3 * k, 0, 1.4 * X[s] * k); r.r('horn' + s, 0, 0, .5 * X[s] * k); } r.r('jaw', .8 * k); },
  },
  sorbona: { idle(r, t, a) { const w = a.on ?? .3, s = sin(t * 38) * .012 * w; r.t('body', s, s, 0); r.s('bag', 1 + sin(t * 5) * .03 + (a.full || 0) * .35, 1 + sin(t * 5 + 1) * .04 + (a.full || 0) * .4, 1 + (a.full || 0) * .3); r.r('h1', sin(t * 2.1) * .05 + (a.p1 || 0), sin(t * 1.7) * .12 + (a.y || 0)); r.r('h2', sin(t * 2.4) * .06 + (a.p2 || 0), sin(t * 1.9) * .1 + (a.y || 0) * .6); r.r('h3', sin(t * 2.7) * .06 + (a.p3 || 0), (a.y || 0) * .5); r.r('h4', (a.p4 || 0), 0); r.r('jaw', .22 + sin(t * 22) * .16 * w + (a.jaw || 0)); r.r('wL', t * (a.v || 0) * 3); r.r('wR', t * (a.v || 0) * 3); } },
  ojofaro: { idle(r, t, a) { r.r('ojo', a.p || 0, a.y ?? t * .55, 0); } },
  puerta: {
    idle(r, t, a) { losa(r, t, a); }, t_neutral(r, t, a) { losa(r, t, a, .05 + .03 * sin(t * 1.7), .05 - .03 * sin(t * 1.3)); }, t_happy(r, t, a) { losa(r, t, a, .17, .17, sin(t * 2.1) * .016, 0, .03); }, t_surprise(r, t, a) { const k = K(t, [[0, 0], [.12, 1.3], [.4, 1], [1.4, .55]]); losa(r, t, a, .26 * k, .30 * k, 0, 0, .09 * k); }, t_angry(r, t, a) { losa(r, t, a, -.07, -.07, sin(t * 9) * .006, .34, -.02); }, t_sad(r, t, a) { losa(r, t, a, .08, .08, .03, -.38, -.05); },
    t_think(r, t, a) { losa(r, t, a, .24, -.06, -.035); }, t_point(r, t, a) { losa(r, t, a, .12, .12, .02, 0, .05 * K(t, [[0, 0], [.16, 1.4], [.4, .6]])); }, t_shrug(r, t, a) { losa(r, t, a, .20, .20, .05, -.12, -.02); }, t_sleepy(r, t, a) { losa(r, t, a, .15, .11, sin(t * 1.1) * .035, -.10, -.03 + sin(t * 1.1 + 1) * .02); }, t_facepalm(r, t, a) { losa(r, t, a, -.05, -.05, 0, .10, -.07); },
  },
  despertaton: {
    idle(r, t, a) { const b = abs(sin(t * 3)); r.t('body', 0, b * .03, 0); r.r('h1', 0, 0, -t * .5); r.r('h2', 0, 0, -t * 6); r.r('body', 0, 0, sin(t * 3) * .05); r.r('armL', 0, 0, .2); r.r('armR', 0, 0, -.2); },
    walk(r, p, a) { const s = sin(p); r.t('body', 0, abs(cos(p)) * .06, 0); r.r('body', .06, 0, s * .12); r.r('h2', 0, 0, -p * 2); r.r('legL', -s * .8); r.r('legR', s * .8); r.r('footL', s * .4); r.r('footR', -s * .4); r.r('armL', s * .6); r.r('armR', -s * .6); },
    ring(r, t, a) { const q = sin(t * 60) * .10; r.t('body', q * .3, .12 + abs(sin(t * 14)) * .08, 0); r.r('body', 0, 0, q); r.r('mart', 0, 0, sin(t * 60) * .5); r.r('bellL', 0, 0, q * 2); r.r('bellR', 0, 0, -q * 2); r.r('h2', 0, 0, -t * 40); r.r('armL', -.6, 0, 1.4); r.r('armR', -.6, 0, -1.4); r.r('legL', 0, 0, .25); r.r('legR', 0, 0, -.25); },
    run(r, p, a) { const s = sin(p); r.t('body', 0, abs(cos(p)) * .10, 0); r.r('body', .30, 0, s * .10); r.r('mart', 0, 0, sin(p * 6) * .5); r.r('bellL', 0, 0, sin(p * 5) * .2); r.r('bellR', 0, 0, -sin(p * 5) * .2); r.r('h2', 0, 0, -p * 4); r.r('legL', -s * 1.2); r.r('legR', s * 1.2); r.r('armL', -1.3, 0, .3); r.r('armR', -1.3, 0, -.3); },
    dead(r, t, a) { const k = min(1, t * 5); r.r('body', -1.3 * k); r.t('body', 0, -.2 * k, 0); r.r('legL', -.6 * k, 0, .4); r.r('legR', -.6 * k, 0, -.4); r.r('h1', 0, 0, 1); },
  },
  trompetijo: {
    idle(r, t, a) { const f = sin(t * 70) * .7; r.r('wingL', 0, 0, f); r.r('wingR', 0, 0, -f); r.t('body', 0, sin(t * 3) * .05, 0); r.r('tail', sin(t * 4) * .15 + .2); r.r('legs', sin(t * 5) * .15); r.r('head', a.aim || 0); },
    puff(r, t, a) { ANIM.trompetijo.idle(r, t, a); const k = smooth(0, .5, t); r.s('body', 1 + k * .35, 1 + k * .35, 1 + k * .2); r.r('body', -.4 * k); r.s('head', 1 / (1 + k * .2)); },
    toot(r, t, a) { ANIM.trompetijo.idle(r, t, a); const k = K(t, [[0, 1], [.35, 0]]); r.r('body', .3 * k); r.s('trompa', 1 + k * .5, 1 + k * .5, 1 + k * .25); }, dead(r, t, a) { r.r('body', t * 14, 0, t * 9); },
  },
  moka: {
    idle(r, t, a) { const b = sin(t * 7) * .02; r.t('top', 0, max(0, b), 0); r.r('lid', -max(0, sin(t * 7)) * .10); r.r('top', 0, a.hy || 0); },
    load(r, t, a) { const k = min(1, t / .55), q = sin(t * 50) * .03 * k; r.s('body', 1 + .15 * k, 1 - .16 * k, 1 + .15 * k); r.t('top', q, 0, q); r.r('lid', -.2 - abs(sin(t * 20)) * .3); r.r('top', -.1 * k, a.hy || 0); }, fire(r, t, a) { const k = K(t, [[0, 1], [.3, 0]]); r.s('body', 1 - .12 * k, 1 + .22 * k, 1 - .12 * k); r.r('top', .5 * k, a.hy || 0); r.r('lid', -.9 * k); }, dead(r, t, a) { const k = min(1, t * 4); r.r('root', 0, 0, 1.45 * k); r.r('lid', -1.4 * k); },
  },
  gallito: {
    idle(r, t, a) { const q = Math.floor(t * 1.4), f = t * 1.4 - q; r.r('head', 0, ((q * 37) % 5 - 2) * .25 * smooth(0, .15, f)); r.r('tail', sin(t * 2) * .06); r.r('body', 0, 0, sin(t * 2) * .03); },
    walk(r, p, a) { const s = sin(p); r.t('body', 0, abs(cos(p)) * .03, 0); r.t('neck', 0, 0, sin(p * 2) * .05); r.r('legL', -s * .7); r.r('legR', s * .7); r.r('footL', s * .4); r.r('footR', -s * .4); r.r('tail', abs(s) * .1); },
    run(r, p, a) { const s = sin(p), f = sin(p * 2.3); r.t('body', 0, abs(cos(p)) * .07, 0); r.r('body', .4); r.r('neck', .3); r.r('legL', -s * 1.2); r.r('legR', s * 1.2); r.r('wingL', 0, 0, .9 + f * .5); r.r('wingR', 0, 0, -.9 - f * .5); r.r('jaw', .4); r.r('cresta', -.3); }, crow(r, t, a) { const k = K(t, [[0, 0], [.2, 1], [1.1, 1], [1.3, 0]]); r.r('body', -.5 * k); r.r('neck', -.35 * k); r.r('head', -.2 * k, 0, sin(t * 40) * .04 * k); r.r('jaw', .7 * k); r.r('wingL', 0, 0, 1.2 * k); r.r('wingR', 0, 0, -1.2 * k); r.r('tail', -.4 * k); }, dead(r, t, a) { r.r('body', t * 9, 0, t * 5); r.r('wingL', 0, 0, 1.4); r.r('wingR', 0, 0, -1.4); },
  },
};
// la losa de la puerta: cuánto está abierta (a.o), cejas, ladeo y altura de la mitad de arriba. La garganta se encoge al abrirse del todo y la lengua se desenrolla
function losa(r, t, a, bl = 0, br = bl, z = 0, gi = 0, y = 0) { const o = a.o || 0, b = sin(t * 1.2) * .012, c = a.ce || 0; r.t('sup', 0, o * .72 + b + y * (1 - o), 0); r.t('inf', 0, -o * 2.75 - b, 0); r.r('sup', -.12 * o, 0, z); { const u = Math.max(0, 1 - o), v = -.30 * Math.min(1, o); r.t('browL', 0, (bl + c) * u + v, 0); r.t('browR', 0, (br + c) * u + v, 0); } r.r('browL', 0, 0, gi); r.r('browR', 0, 0, -gi); r.s('gar', 1, Math.max(.001, 1 - smooth(.10, .42, o)), 1); r.s('len', 1, 1, Math.max(.001, a.len || 0)); a.tb = a.tem || 0; }
export const animOf = (m, k) => ANIM[m]?.[k] || ANIM[m]?.idle || (() => { });

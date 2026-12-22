// Animaciones del reparto y de los enemigos. (r, t, a, actor)
import { sin, cos, abs, max, min, lerp, clamp, smooth, PI, TAU, ease } from '../math.js'; import { K } from '../actor.js';
const X = { L: 1, R: -1 }, S = ['L', 'R'], hd = (r, a) => r.r('head', a.hp || 0, a.hy || 0, 0);
export const ANIM = {
  ojeriza: {
    idle(r, t, a) { const b = sin(t * 2.6); r.s('body', 1 + b * .012, 1 + b * .015, 1 + b * .012); r.r('head', 0, sin(t * .9) * .12, sin(t * 1.3) * .03); for (const s of S) { r.r('wing' + s, 0, 0, .28 * X[s] + b * .02 * X[s]); r.r('wing2' + s, -.5, 0, .2 * X[s]); r.r('horn' + s, sin(t * 3) * .04); } hd(r, a); if (Math.floor(t * .37) % 3 === 0) r.t('head', sin(t * 60) * .006, 0, 0); },
    t_neutral(r, t, a) { ANIM.ojeriza.idle(r, t, a); r.r('wingR', -.7 + sin(t * 4) * .2, 0, -.2); r.r('wing2R', -.9, 0, 0); r.r('head', sin(t * 5) * .05, 0, 0); },
    t_angry(r, t, a) { const q = sin(t * 32) * .012; r.t('body', q, 0, 0); r.r('body', .16); r.r('head', .02, q * 4, sin(t * 7) * .05); for (const s of S) { r.r('wing' + s, -1.1 + sin(t * 9 + X[s]) * .25, 0, .7 * X[s]); r.r('wing2' + s, -1.2, 0, 0); r.r('horn' + s, -.25, 0, -.3 * X[s]); } r.r('jaw', .1); },
    t_happy(r, t, a) { const h = abs(sin(t * 8)); r.t('body', 0, h * .06, 0); r.r('body', -.12); r.r('head', -.22, 0, sin(t * 8) * .08); for (const s of S) { r.r('wing' + s, -.6, 0, .3 * X[s] + h * .2 * X[s]); r.r('wing2' + s, -1.6, 0, 0); } r.r('jaw', .35); },
    t_surprise(r, t, a) { const k = K(t, [[0, 0], [.1, 1.25], [.22, 1]]); r.r('body', -.16 * k); r.s('neck', 1, 1 + .8 * k, 1); r.t('head', 0, .10 * k, 0); for (const s of S) { r.r('wing' + s, -.4 * k, 0, 1.0 * X[s] * k); r.r('horn' + s, .1, 0, .3 * X[s] * k); } r.r('jaw', .5 * k); },
    t_point(r, t, a) { const k = K(t, [[0, 0], [.14, 1.12], [.24, 1]]); ANIM.ojeriza.idle(r, t, a); r.r('body', .1 * k, .2 * k); r.r('wingR', -1.5 * k, -.2 * k, -.5 * k); r.r('wing2R', .5 * k, 0, 0); },
    t_sleepy(r, t, a) { const d = (t * .4) % 1, q = d < .8 ? d / .8 : 1 - (d - .8) / .2; ANIM.ojeriza.idle(r, t, a); r.r('head', .5 * q * q, 0, .2 * q); r.r('body', .08 * q); },
    drive(r, t, a) { const b = sin(t * 9) * .03; r.r('body', -.10 + b, 0, a.lean || 0); r.r('head', .05 - b, 0, 0); for (const s of S) { r.r('wing' + s, -1.25, 0, .15 * X[s]); r.r('wing2' + s, -.35, 0, -.3 * X[s]); } r.r('falda', -.35 + b * 2); r.r('footL', -.9); r.r('footR', -.9); },
    hammer(r, t, a) { const c = (t * 1.6) % 1, k = c < .55 ? ease.io(c / .55) : 1 - ease.in((c - .55) / .13 > 1 ? 1 : (c - .55) / .13); r.r('body', lerp(.35, -.30, k)); r.r('head', lerp(-.2, .1, k)); for (const s of S) { r.r('wing' + s, lerp(-1.1, -3.0, k), 0, -.1 * X[s]); r.r('wing2' + s, -.4, 0, -.2 * X[s]); } },
    hit(r, t, a) { const k = K(t, [[0, 1], [.4, .8], [.7, 0]]); r.r('body', -.5 * k); r.r('head', .3 * k, sin(t * 40) * .2 * k); for (const s of S) { r.r('wing' + s, -.3 * k, 0, 1.4 * X[s] * k); r.r('horn' + s, 0, 0, .5 * X[s] * k); } r.r('jaw', .8 * k); },
    sleep(r, t, a) { const b = sin(t * 1.5); r.r('body', .10); r.s('body', 1 + b * .03, 1 + b * .03, 1 + b * .04); r.r('head', .55 + b * .04, .1, .25); for (const s of S) { r.r('wing' + s, .05, 0, -.05 * X[s]); r.r('wing2' + s, -.3, 0, 0); r.r('horn' + s, .5, 0, .5 * X[s]); } r.r('jaw', .2 + b * .15); },
  },
  sorbona: { idle(r, t, a) { const w = a.on ?? .3, s = sin(t * 38) * .012 * w; r.t('body', s, s, 0); r.s('bag', 1 + sin(t * 5) * .03 + (a.full || 0) * .35, 1 + sin(t * 5 + 1) * .04 + (a.full || 0) * .4, 1 + (a.full || 0) * .3); r.r('h1', sin(t * 2.1) * .05 + (a.p1 || 0), sin(t * 1.7) * .12 + (a.y || 0)); r.r('h2', sin(t * 2.4) * .06 + (a.p2 || 0), sin(t * 1.9) * .1 + (a.y || 0) * .6); r.r('h3', sin(t * 2.7) * .06 + (a.p3 || 0), (a.y || 0) * .5); r.r('h4', (a.p4 || 0), 0); r.r('jaw', .22 + sin(t * 22) * .16 * w + (a.jaw || 0)); r.r('wL', t * (a.v || 0) * 3); r.r('wR', t * (a.v || 0) * 3); } },
  pausa: {
    idle(r, t, a) { const b = sin(t * .9); r.r('root', 0, 0, b * .045); r.s('body', 1 + b * .012, 1 + b * .02, 1); r.r('head', .05 + (a.hp || 0), clamp((a.hy || 0), -1.2, 1.2), sin(t * .6) * .10); r.r('brazo', sin(t * .7) * .08); r.r('mano', sin(t * .7 - .6) * .12); },
    t_neutral(r, t, a) { ANIM.pausa.idle(r, t, a); const k = sin(t * 1.1); r.r('brazo', -.35 + k * .25, k * .2); r.r('mano', k * .3, 0, k * .2); r.r('head', sin(t * 1.6) * .06); },
    t_happy(r, t, a) { ANIM.pausa.idle(r, t, a); r.r('head', -.15, 0, sin(t * 1.8) * .16); r.r('brazo', -.7 + sin(t * 2) * .2); }, t_point(r, t, a) { ANIM.pausa.idle(r, t, a); const k = smooth(0, 1.4, t); r.r('brazo', -.6 * k, -.7 * k, .3 * k); r.r('mano', -.5 * k); }, t_surprise(r, t, a) { ANIM.pausa.idle(r, t, a); const k = smooth(.7, 1.5, t); r.r('head', -.3 * k); r.r('brazo', -.8 * k); }, t_sleepy(r, t, a) { ANIM.pausa.idle(r, t, a); r.r('head', .3 + .15 * sin(t * .8), 0, .2); },
  },
  nana: {
    idle(r, t, a) { const b = sin(t * 1.7); r.r('silla', b * .11); r.t('silla', 0, abs(b) * .01, b * .06); r.r('neck', -b * .05); r.r('head', (a.hp || 0) - b * .05, (a.hy || 0) + sin(t * .6) * .06, sin(t * .8) * .04); r.r('foreL', sin(t * 7) * .07, sin(t * 7) * .10); r.r('foreR', -sin(t * 7) * .07, sin(t * 7 + 1) * .10); },
    t_neutral(r, t, a) { ANIM.nana.idle(r, t * .6, a); r.r('head', sin(t * 3) * .05, 0, sin(t * 2.1) * .06); r.r('armR', -.4 + sin(t * 2.4) * .12); }, t_happy(r, t, a) { ANIM.nana.idle(r, t * 1.4, a); r.r('head', -.08, 0, sin(t * 5) * .10); }, t_point(r, t, a) { const k = smooth(0, .3, t); ANIM.nana.idle(r, t * .4, a); r.r('armR', -1.2 * k, -.2 * k, -.2 * k); }, t_think(r, t, a) { ANIM.nana.idle(r, t * .4, a); r.r('head', -.10, .15, .12); },
    t_sing(r, t, a) { ANIM.nana.idle(r, t * .8, a); r.r('head', -.15, sin(t * 1.3) * .2, sin(t * 1.3) * .16); r.r('armL', -.5, 0, .3 + sin(t * 1.3) * .3); r.r('armR', -.5, 0, -.3 + sin(t * 1.3) * .3); },
  },
  oveja: {
    idle(r, t, a) { const b = sin(t * 2.2); r.s('body', 1 + b * .015, 1 + b * .02, 1); r.r('head', sin(t * .8) * .10 + (a.hp || 0), (a.hy || 0) + sin(t * .5) * .1, 0); for (const s of S) r.r('ear' + s, 0, 0, sin(t * 1.9 + X[s]) * .10 * X[s]); r.r('tail', 0, sin(t * 9) * .2 * max(0, sin(t * .9))); },
    walk(r, p, a) { const s = sin(p), c = cos(p); r.t('body', 0, abs(c) * .05, 0); r.r('body', s * .03, 0, c * .05); r.r('flL', s * .6); r.r('blR', s * .6); r.r('flR', -s * .6); r.r('blL', -s * .6); r.r('head', abs(s) * .10); for (const e of S) r.r('ear' + e, 0, 0, abs(c) * .3 * X[e]); },
    jump(r, t, a) { const k = clamp(t * 6); r.r('body', -.25 + t * .5); for (const s of S) { r.r('fl' + s, -1.1 * k); r.r('bl' + s, 1.0 * k); r.r('ear' + s, 0, 0, .7 * X[s]); } },
    t_neutral(r, t, a) { ANIM.oveja.idle(r, t, a); r.r('head', abs(sin(t * 5)) * .12, 0, 0); }, t_angry(r, t, a) { ANIM.oveja.idle(r, t, a); r.r('head', .2, sin(t * 14) * .08); r.r('flL', -.4 + abs(sin(t * 8)) * .4); }, t_happy(r, t, a) { const h = abs(sin(t * 7)); r.t('body', 0, h * .10, 0); r.r('head', -.15); for (const s of S) r.r('ear' + s, 0, 0, h * .6 * X[s]); },
    sleep(r, t, a) { const b = sin(t * 1.6); r.t('body', 0, -.24, 0); r.s('body', 1 + b * .03, 1 + b * .04, 1 + b * .02); r.r('head', .45 + b * .04, .3, .2); for (const s of S) { r.r('fl' + s, -1.35); r.r('bl' + s, 1.35); } },
  },
  abuelo: {
    idle(r, t, a) { const o = a.open ?? .42, b = sin(t * .8); for (const s of S) { r.r('lid' + s, lerp(.92, -.30, o)); r.r('low' + s, lerp(-.34, .02, o)); r.r('brow' + s, 0, 0, (a.ang || 0) * -.16 * X[s]); r.t('brow' + s, 0, (a.brow || 0) * 1.2 + b * .08, 0); r.t('big' + s, 0, b * .10, 0); } r.t('jaw', 0, -(a.jaw || 0) * 8.8, 0); const m = a.talk || 0; r.r('bigL', 0, 0, -m * .14); r.r('bigR', 0, 0, m * .14); r.t('bigL', 0, m * .6, 0); r.t('bigR', 0, m * .6, 0); },
  },
  sol: {
    idle(r, t, a) { r.r('rays', 0, 0, t * .12); const b = 1 + sin(t * 1.4) * .02; r.s('rays', b); r.r('body', 0, 0, sin(t * .7) * .04); r.r('clavo', 0, 0, 0); if (a.pull) { r.r('body', sin(t * 30) * .02 * a.pull, 0, sin(t * 26) * .05 * a.pull); r.r('clavo', sin(t * 41) * .03 * a.pull, 0, sin(t * 37) * .04 * a.pull); r.s('body', 1 - .03 * a.pull, 1 + .06 * a.pull, 1); } if (a.sonr) { r.s('jaw', 1, -1, 1); r.t('jaw', 0, -1.8, 0); } if (a.cl) r.t('clavo', 0, .5 * a.cl, .87 * a.cl); if (a.sin) r.s('clavo', .001, .001, .001); if (a.hondo) r.s('body', 1 + a.hondo * .10, 1 + a.hondo * .10, 1 + a.hondo * .16); },
    t_neutral(r, t, a) { ANIM.sol.idle(r, t, a); r.r('body', sin(t * 3) * .03, 0, sin(t * 2.1) * .06); },
    t_happy(r, t, a) { ANIM.sol.idle(r, t, a); const h = abs(sin(t * 4)); r.t('body', 0, h * .5, 0); r.s('rays', 1.03 + h * .05); r.r('body', -.05, 0, sin(t * 4) * .07); },
    t_surprise(r, t, a) { const k = K(t, [[0, 0], [.1, 1.3], [.26, 1]]); ANIM.sol.idle(r, t, a); r.s('rays', 1 + .14 * k); r.r('body', -.10 * k); },
    t_sad(r, t, a) { ANIM.sol.idle(r, t, a); r.r('body', .10, 0, .07 + sin(t * 1.2) * .02); r.s('rays', .93); },
    t_sleepy(r, t, a) { ANIM.sol.idle(r, t, a); r.r('body', .08 + sin(t * 1.1) * .05, 0, sin(t * .8) * .09); r.s('rays', .95 + sin(t * 1.1) * .02); },
  },
  luna: {
    idle(r, t, a) { const b = sin(t * 1.1); r.t('body', 0, b * .12, 0); r.r('body', sin(t * .8) * .03, sin(t * .5) * .06, sin(t * .7) * .05); r.r('gorro', 0, 0, sin(t * 1.1 - .6) * .06); r.r('borla', sin(t * 1.1 - 1.2) * .2, 0, sin(t * .9 - 1) * .25); },
    t_neutral(r, t, a) { ANIM.luna.idle(r, t, a); r.r('body', sin(t * 2.6) * .04, 0, .05); },
    t_happy(r, t, a) { ANIM.luna.idle(r, t, a); r.t('body', 0, abs(sin(t * 3)) * .22, 0); r.r('body', -.06, 0, sin(t * 3) * .07); },
    t_sad(r, t, a) { ANIM.luna.idle(r, t, a); r.r('body', .12, 0, .10); },
    t_sleepy(r, t, a) { ANIM.luna.idle(r, t, a); r.r('body', .14 + sin(t * .9) * .06, 0, .12 + sin(t * .7) * .05); r.r('gorro', .1, 0, .1); },
    t_think(r, t, a) { ANIM.luna.idle(r, t, a); r.r('body', -.05, .16, .12); },
    t_surprise(r, t, a) { const k = K(t, [[0, 0], [.1, 1.3], [.26, 1]]); ANIM.luna.idle(r, t, a); r.r('body', -.14 * k); r.r('gorro', -.25 * k); },
  },
  ojofaro: { idle(r, t, a) { r.r('ojo', a.p || 0, a.y ?? t * .55, 0); } },
  puerta: { idle(r, t, a) { const o = a.o || 0, b = sin(t * 1.2) * .012; r.t('sup', 0, o * 1.0 + b, 0); r.t('inf', 0, -o * 2.55 - b, 0); r.r('sup', -.12 * o); } },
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
export const animOf = (m, k) => ANIM[m]?.[k] || ANIM[m]?.idle || (() => { });

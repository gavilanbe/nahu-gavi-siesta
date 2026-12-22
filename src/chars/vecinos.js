// Los del ventanillo: un hueco pequeño, una cabeza, dos manos y mucha queja.
// a.sal: cuánto ha salido (0 dentro, .4 espiando, 1 asomado) · a.hoja: cuánto están abiertos los postigos
import { sin, cos, abs, max, min, clamp, smooth, lerp, PI } from '../math.js'; import { ANIM } from './gente.js'; import { alt, entra, cabezada, bache } from '../cuerpo.js'; import { K } from '../actor.js';
const X = { L: 1, R: -1 }, S = ['L', 'R'];
// manos desde la repisa: [fuera, arriba, adelante, giro x, y, z]
const MAN = { repisa: [0, 0, 0, 0, 0, 0], abre: [.17, .15, .24, -.62, .34, -.35], arriba: [.16, .42, .14, -1.0, .10, -.10], puno: [.14, .10, .42, -1.05, 0, 0], cuelga: [0, -.12, .16, 1.0, 0, 0], para: [.10, -.03, .66, -1.15, 0, 0], senala: [.10, .10, .62, -.30, -.06, 0], cabeza: [.10, .50, .16, -1.15, -.20, 0], oido: [.12, .32, .16, -.95, -.35, 0], mira: [.02, -.20, .74, -1.05, -.10, 0],
  boca: [-.27, -.21, .82, -1.30, -.05, 0], frente: [-.20, .07, .70, -1.05, -.35, 0], barbilla: [-.17, -.27, .60, -1.0, -.15, 0] }, DENTRO = { repisa: 1, cuelga: 1, boca: 1, frente: 1, barbilla: 1, mira: 1 };
const pata = (r, a, s, q, { k = 1, m = [0, 0, 0], g = 1 } = {}) => { const [x0, y, z, rx, ry, rz] = MAN[q], x = x0 + (r.M.name === 'marmota' && !DENTRO[q] ? .11 : 0), i = X[s], b = (a.gol || 0) * g; r.t('arm' + s, (x + m[0]) * i * k, (y + m[1]) * k + b * .05, (z + m[2]) * k + b * .03); r.r('arm' + s, rx * k - b * .22, ry * i * k, rz * i * k); }, patas = (r, a, l, d, o = {}) => { pata(r, a, 'L', l, { ...o, ...(o.L || {}) }); pata(r, a, 'R', d, { ...o, ...(o.R || {}) }); };
// el hueco es más pequeño que la cabeza: al pasar se estruja
const hueco = (r, a) => { const q = a.sal ?? 1, h = a.hoja ?? 1, e = 1 - q, ap = bache(q, .10, .80); r.r('hojaL', 0, 2.25 * h, 0); r.r('hojaR', 0, -2.25 * h, 0); r.t('cue', 0, .03 * ap - .02 * e, -1.02 * e); { const z = a.est ?? 1, w = 1 / Math.sqrt(max(.3, z)); r.s('cue', (1 - .24 * ap) * w, (1 - .20 * ap) * z, 1 + .24 * ap); } };
const cejas = (r, y, z = 0, d = 0) => { for (const s of S) { r.t('brow' + s, 0, y + d * X[s], 0); r.r('brow' + s, 0, 0, z * X[s]); } };
const cab = (r, x, y = 0, z = 0, sube = 0, sale = 0) => { r.r('head', x, y, z); r.t('head', 0, sube, sale); };
// lo que es de cada uno: orejas, gorro, bigote, reloj
const suyo = (r, a, k = 0) => { const T = a.tt; if (r.idx.earL !== undefined) for (const s of S) r.r('ear' + s, 0, .25 * k * X[s], (-.30 * k + .10 * bache((T * .37 + (s === 'L' ? 0 : .31)) % 1, .90, .97)) * X[s]); if (r.idx.bigoL !== undefined) for (const s of S) r.r('bigo' + s, 0, 0, (.22 * k + .10 * (a.talk || 0)) * X[s]); };
const V = {
  // las manos en la repisa y la cabeza que se cae
  idle(r, t, a) { hueco(r, a); const [c, j] = cabezada(a.tt, .24), s = a.solo; patas(r, a, 'repisa', 'repisa'); cab(r, (.34 * c - .20 * j) * s - .02, 0, .10 * c * s, -.03 * c * s + .03 * j * s); cejas(r, .05 * j * s - .02 * c * s); a.lid = .75 * c * s; suyo(r, a, -.4 * c * s); },
  t_neutral(r, t, a) { hueco(r, a); const i = alt(a, 3); patas(r, a, i === 0 ? 'abre' : 'repisa', i === 1 ? 'abre' : 'repisa', { k: entra(t, .22) }); cab(r, .02, 0, [.06, -.06, 0][i], 0, .02); cejas(r, .012); suyo(r, a); },
  t_happy(r, t, a) { hueco(r, a); const h = abs(sin(t * 8)) * smooth(1.5, .3, t); patas(r, a, 'abre', 'abre', { k: .8 + .2 * h }); cab(r, -.10, 0, .10 * sin(t * 4), .03 * h, .03); cejas(r, .035 + .015 * h); suyo(r, a, -.6); },
  t_angry(r, t, a) { hueco(r, a); const T = a.tt, z = sin(T * 23) * .05; patas(r, a, 'puno', 'repisa', { L: { m: [0, .06 * sin(T * 15), .05], g: 1.6 } }); r.t('cue', 0, 0, .10); cab(r, .12, z, 0, -.02, .08); cejas(r, -.034, .42); suyo(r, a, .9); },
  t_surprise(r, t, a) { hueco(r, a); const k = K(t, [[0, 0], [.10, 1.35], [.32, .92], [1.6, .6]]); patas(r, a, 'arriba', 'arriba', { k: .85 * k }); r.t('cue', 0, 0, -.08 * k); cab(r, -.16 * k, 0, 0, .06 * k); r.s('head', 1 - .05 * k, 1 + .09 * k, 1 - .05 * k); cejas(r, .075 * k); suyo(r, a, -k); },
  t_sad(r, t, a) { hueco(r, a); const k = entra(t, .5); patas(r, a, 'repisa', 'repisa', { m: [-.10, .02, .06], k }); cab(r, .24 * k, sin(t * 1.4) * .10, .12 * k, -.09 * k, .05 * k); cejas(r, .02 * k, -.42); suyo(r, a, 1.1 * k); },
  t_think(r, t, a) { hueco(r, a); patas(r, a, 'barbilla', 'repisa', { L: { m: [0, .014 * sin(a.tt * 7), 0], g: .3 } }); cab(r, -.10, -.14, .16); cejas(r, .02, 0, .022); suyo(r, a, -.2); },
  t_point(r, t, a) { hueco(r, a); const k = K(t, [[0, 0], [.06, -.3], [.18, 1.2], [.32, 1]]); patas(r, a, 'senala', 'repisa', { L: { k } }); r.t('cue', 0, 0, .05 * k); cab(r, .04 * k, -.10 * k, 0, 0, .03 * k); cejas(r, .02); suyo(r, a); },
  t_shrug(r, t, a) { hueco(r, a); const k = K(t, [[0, 0], [.18, 1.2], [.34, 1]]); patas(r, a, 'abre', 'abre', { k, m: [.06, .10, 0] }); cab(r, .02, 0, .24 * k, -.05 * k); cejas(r, .05 * k); suyo(r, a, .4 * k); },
  t_sleepy(r, t, a) { hueco(r, a); const [c, j] = cabezada(a.tt, .34); patas(r, a, 'repisa', 'repisa'); cab(r, .52 * c - .26 * j, 0, .16 * c, -.07 * c + .05 * j, .04 * c); cejas(r, .06 * j - .02 * c); a.lid = max(.45, .95 * c); suyo(r, a, .5 * c); },
  t_facepalm(r, t, a) { hueco(r, a); const k = entra(t, .16); patas(r, a, 'frente', 'repisa', { L: { k } }); cab(r, .26 * k, -.10 * k, -.06 * k, -.04 * k); cejas(r, -.02 * k); suyo(r, a, .7 * k); },
  // el dedo en los labios
  t_chsss(r, t, a) { hueco(r, a); const k = K(t, [[0, 0], [.14, 1.12], [.26, 1]]), f = sin(t * 30) * .006 * smooth(1.0, .6, t); patas(r, a, 'boca', 'para', { L: { k, m: [f, .01, 0], g: .3 }, R: { k: k * .8, m: [0, .03 * sin(t * 7), 0] } }); r.t('cue', 0, 0, .10 * k); cab(r, .06 * k, .06 * sin(t * 3), 0, 0, .06 * k); cejas(r, -.02, .30); suyo(r, a, .5); },
  // manos en la cabeza
  t_uy(r, t, a) { hueco(r, a); const k = K(t, [[0, 0], [.12, 1.2], [.28, 1]]); patas(r, a, 'cabeza', 'cabeza', { k, g: .4 }); cab(r, -.06 * k, sin(t * 11) * .14 * smooth(1.6, .5, t), 0, -.02 * k); cejas(r, .06 * k, -.3); suyo(r, a, k); a.tb = .004 * smooth(1.2, .2, t); },
  // con la cara en la repisa y las manos colgando: por fin
  sleep(r, t, a) { hueco(r, a); const b = sin(a.tt * 1.25), s = smooth(-.2, 1, b); patas(r, a, 'cuelga', 'cuelga', { m: [0, .012 * b, 0], g: 0 }); cab(r, .80 + .035 * b, .10, .16, -.135 + .022 * s, .10); cejas(r, .012 * s); r.s('cue', 1 + .03 * s, 1 + .04 * s, 1); suyo(r, a, .8); },
};
// el lirón mira la hora: se acerca el reloj, lo agita, se lo pone en la oreja. Siguen siendo las cuatro
const L = { ...V, t_reloj(r, t, a) { hueco(r, a); const k = K(t, [[0, 0], [.2, 1.08], [.34, 1]]), g = bache(t, .75, 1.35), o = smooth(1.4, 1.62, t) * (1 - smooth(2.5, 2.8, t)); pata(r, a, 'R', 'repisa'); pata(r, a, 'L', 'mira', { k: k * (1 - o), m: [0, .05 * sin(t * 44) * g, 0], g: .2 }); if (o > 0) pata(r, a, 'L', 'oido', { k: o, g: .2 }); cab(r, .20 * k * (1 - o), -.24 * k * (1 - o) + .10 * o, .20 * o); cejas(r, -.01 * k + .05 * o, 0, .012); a.mx = o > .3 ? -.8 : .55 * k; a.my = o > .3 ? .5 : -.55 * k; suyo(r, a, -.6 * o); } };
// el tronco es de una pieza: se mueve poco, tarde y en bloque
const T = { ...V, idle(r, t, a) { V.idle(r, t, a); r.r('rama', sin(a.tt * 1.1) * .05, 0, sin(a.tt * .8) * .08); }, t_shrug(r, t, a) { V.t_shrug(r, t, a); r.r('rama', 0, 0, -.35 * entra(t, .2)); }, t_surprise(r, t, a) { V.t_surprise(r, t, a); r.s('rama', 1, 1 + .5 * bache(t, 0, .5), 1); }, sleep(r, t, a) { V.sleep(r, t, a); r.r('head', -.42, .10, .42); r.r('rama', .5, 0, -.3); } };
Object.assign(ANIM, { marmota: V, liron: L, tronco: T });

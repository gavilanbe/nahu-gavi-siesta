// Lo que hace cada vecino cuando nadie le manda nada: sus manías, cómo saluda y se despide, cómo llama si tiene algo
// que contar, los bostezos que se pegan, los sustos y los paseos cortos. Todo se suma a la postura que ya tenga.
import { K } from './actor.js'; import { mano, manos, conBrazos, bache } from './cuerpo.js'; import { TILE } from './tiles.js';
import { v3, clamp, lerp, damp, dampA, wrap, smooth, sin, cos, abs, max, min, PI, TAU } from './math.js';
const R = Math.random, X = { L: 1, R: -1 }, S = ['L', 'R'], hay = (r, b) => r.idx[b] !== undefined;
// sube al entrar, aguanta y baja al salir
const env = (t, d, a = .28, b = .4) => smooth(0, a, t) * (1 - smooth(d - b, d, t));
// una sílaba suelta, con su boca
const lejos = e => e.p ? v3.dist(e.p, e.G.pl.p) : 0;
export function suelta(e, v, o = {}) { const G = e.G, d = lejos(e); if (d > (o.lejos || 11)) return; e.a.int.sil = { v, t: 0, d: o.du || .2, f: o.f || 1 }; G.snd.voice(e.voz, 'h', { so: 1, nu: v, ton: o.ton ?? 1, si: o.si ?? 0, sn: o.sn ?? 2, fin: o.fin || '!', gol: o.gol || 0, ons: o.ons || '', v: e.i }); }
const son = (e, k, o) => { if (lejos(e) < 13) e.G.snd.play(k, { p: e.p, v: .35, ...o }); };
const voz = (t, v, o) => [t, e => suelta(e, v, o)], suena = (t, k, o) => [t, e => son(e, k, o)];
// una manía: cuánto dura, qué hace cada fotograma (r, t, a, actor, vecino), qué cara pone y qué pasa por el camino
const M = (d, fn, o = {}) => ({ d, fn, ...o });
// ---- el bostezo: la cabeza se va atrás, el pecho se llena y la boca no se acaba. Quien tiene manos se tapa (o casi)
const BOSTEZO = (v = 1) => M(2.5 / v, (r, t, a, A) => {
  t *= v; const k = K(t, [[0, 0], [.75, 1], [1.65, 1.08], [2.4, 0]]), b = K(t, [[.15, 0], [.75, 1], [1.6, 1.05], [2.05, 0]]), tb = sin(t * 21) * .022 * smooth(.9, 1.4, t) * k;
  for (const [h, q] of A.int.cab) r.r(h, -.46 * q * k + tb, 0, .12 * q * k); if (r.idx.pet !== undefined) { const u = a.up ?? 1; r.r('neck', .16 * u * k); r.r('head', (.30 + .36 * u) * k); a.quieta = 1; } const p = hay(r, 'chest') ? 'chest' : hay(r, 'body') ? 'body' : hay(r, 'c2') ? 'c2' : null; if (p) { r.s(p, 1 + .045 * k, 1 + .05 * k, 1 + .06 * k); r.r(p, -.07 * k); }
  A.talk = max(A.talk, b); a.lid = smooth(.2, .75, t) * (1 - smooth(1.95, 2.35, t)); a.quieta = k * .85;
  if (conBrazos(r.M.name)) { if (r.idx.brazo !== undefined) mano(r, 'R', 'boca', a, { k: k * .9, mas: [.05, 0, .22] }); else { mano(r, 'R', 'boca', a, { k: min(1, k) * .95, mas: [.04, .02, .26], vida: 0 }); mano(r, 'L', 'arriba', a, { k: min(1, k) * .9, mas: [.12, -.10 + tb * 2, -.10] }); } }
  else for (const s of S) { if (hay(r, 'wing' + s)) r.r('wing' + s, -.2 * k, 0, (.85 * k + tb * 3) * X[s]); if (hay(r, 'ear' + s)) r.r('ear' + s, 0, 0, -.45 * k * X[s]); }
}, { ev: [voz(.62, 'a', { du: 1.0, fin: '…', f: .9 }), suena(1.75, 'suspiro', { v: .28 })], bz: 1 });
// ---- la mosca de la Nana: zumba en una órbita, y una rana es una rana
const mosca = (e, t) => { const q = 1 - .35 * smooth(0, 1.7, t), a = t * 4.6; return e.a.at('neck', [sin(a) * .42 * q, .46 + sin(a * 1.7) * .13, .74 + cos(a * 1.3) * .13]); };
const LENGUA = [1.86, 1.93, 2.06];
const MOSCA = M(3.4, (r, t, a, A, e) => {
  const k = env(t, 3.4, .3, .5), z = K(t, [[0, 0], [1.66, 0], [1.82, -.6], [1.90, 1], [2.10, .7], [2.4, 0]]), tr = bache(t, 2.18, 2.46), g = smooth(2.5, 2.7, t) * (1 - smooth(3.0, 3.3, t)); a.quieta = k;
  if (t < 1.86) { const p = mosca(e, t), h = A.at('head', [0, .2, .1]), i = v3.sub(p, h), y = e.yaw(), l = i[0] * cos(y) - i[2] * sin(y), f = max(.2, i[0] * sin(y) + i[2] * cos(y)); a.mx = clamp(l / f * 1.5, -1, 1); a.my = clamp(i[1] / f * 1.3, -1, 1); r.r('head', -a.my * .22 * k, a.mx * .30 * k, 0); }
  r.r('neck', .10 * z); r.r('head', .16 * z - .18 * tr, 0, .10 * g); r.t('head', 0, 0, .06 * z); A.talk = max(A.talk, t > 1.8 && t < 2.12 ? 1 : tr * .25); if (t > 2.1) a.lid = max(bache(t, 2.12, 2.36), .5 * g); r.t('neck', 0, -.02 * tr, 0);
}, { ev: [suena(1.84, 'plop', { r: 1.5, v: .5 }), suena(2.2, 'goma', { r: .8, v: .3 }), [2.62, e => { e.a.int.asiente(.6); suelta(e, 'u', { fin: '…', du: .3 }); }]], fx(e, t, fx) {
  if (t < LENGUA[2]) { const u = t < LENGUA[0] ? 0 : t < LENGUA[1] ? (t - LENGUA[0]) / (LENGUA[1] - LENGUA[0]) : 1 - (t - LENGUA[1]) / (LENGUA[2] - LENGUA[1]), b = e.a.at('jaw', [0, .05, .10]), f = mosca(e, min(t, LENGUA[0])), q = v3.lerp(b, f, u), p = t < LENGUA[1] ? f : q; if (t < LENGUA[2] - .02) { fx.board(fx.cu, p, .026, t * 9, [.10, .08, .14], 1, TILE.white); const w = sin(t * 190) * .5; for (const s of [-1, 1]) fx.board(fx.cu, v3.add(p, [s * .032 * cos(e.yaw()), .024, -s * .032 * sin(e.yaw())]), .018, s * (.6 + w), [1.5, 1.6, 1.8], 1, TILE.white); } if (u > .02) cinta(fx, b, q, .026, [1.75, .42, .55]); }
} });
// tira de dos puntas mirando a cámara
function cinta(fx, a, b, w, c) { const d = v3.norm(v3.sub(b, a)), n = v3.mul(v3.norm(v3.cross(d, fx.Z)), w), m = v3.mul(n, 1.5); fx.cu.quad(v3.sub(a, n), v3.add(a, n), v3.add(b, m), v3.sub(b, m), c, 1, TILE.white); }
const paja = e => e.G.fx.trasto(e.a.at('body', [.3 * (R() < .5 ? 1 : -1), .5, .2]), 'white', 3, { s: .075, asp: .13, c: [1.7, 1.25, .5], sp: 1.3, up: 2.4, g: -8, life: 1 });
// ---- manías de cada cual
const reojo = (d = 2.1) => M(d, (r, t, a) => { const k = smooth(0, .10, t) * (1 - smooth(d - .75, d - .58, t)), u = a.up ?? 1; r.r('s2', .05 * u * k); r.r('neck', .12 * u * k); r.r('head', .42 * u * k); a.quieta = min(a.quieta, 1 - k); a.lid = .30 * k + bache(t, d - .72, d - .5); });
const RISA = M(1.3, (r, t, a, A) => { const k = env(t, 1.3, .12, .4), h = abs(sin(t * 15)) * k; r.r('head', -.10 * k + h * .10, 0, .10 * k); r.r('s2', -.03 * h); A.talk = max(A.talk, h * .7); a.lid = .85 * k; mano(r, 'R', 'boca', a, { k, mas: [.10, -.05, .16], vida: 0 }); a.quieta = max(a.quieta, k); }, { ev: [voz(.08, 'i', { du: .1 }), voz(.24, 'i', { du: .1 }), voz(.40, 'i', { du: .12 })] });
const MANIA = {
  nana: [
    // mira la labor a contraluz y le da el visto bueno
    M(3.5, (r, t, a) => { const k = env(t, 3.5, .5, .6), n = bache(t, 2.05, 2.35) + bache(t, 2.4, 2.7); mano(r, 'L', [-.12, .30, .84], a, { k, vida: .01 }); mano(r, 'R', [-.10, .06, .80], a, { k: k * .92, vida: .01 }); r.r('neck', -.10 * k); r.r('head', -.12 * k + .22 * n, .08 * k, .20 * sin(t * 2.3) * k); a.lid = .35 * k; a.quieta = k * .9; }),
    MOSCA,
    // se rasca el moño con la aguja
    M(2.5, (r, t, a) => { const k = env(t, 2.5), q = sin(t * 27) * k; mano(r, 'R', 'coronilla', a, { k, vida: 0, mas: [.05 + .03 * q, .10, .05 + .04 * q] }); r.r('head', .10 * k, -.10 * k, .15 * k + q * .012); a.lid = .6 * k; a.quieta = .4 * k; }),
  ],
  pausa: [
    // le cae una hoja en la nariz. Se entera luego
    M(7.2, (r, t, a) => { const v = smooth(2.6, 3.1, t) * (1 - smooth(5.6, 6.6, t)), k = smooth(3.0, 4.6, t) * (1 - smooth(5.8, 7.2, t)); if (v > .1) { a.mx = .1 * v; a.my = .85 * v; } r.r('neck', -.10 * k); r.r('head', -.22 * k, .10 * k, .08 * k); a.quieta = max(v, k) * .9; }, { ev: [[.1, e => { const h = e.head(); e.G.fx.add({ p: [h[0] + .15, h[1] + 1.5, h[2]], v: [0, -.62, 0], life: 2.4, s0: .13, s1: .13, l: 'leaf', c: [.75, 1.15, .5], a0: 1, a1: 1, sw: 1.6, vr: 1.4, k: 1 }); }], voz(4.7, 'o', { fin: '…', du: .7 })] }),
    // se rasca la barriga, que le pilla lejos
    M(6.0, (r, t, a) => { const k = env(t, 6.0, 1.7, 1.8); mano(r, 'R', 'pecho', a, { k, mas: [.18 + .09 * sin(t * 3.2), -.10, .05], vida: 0 }); r.r('head', .10 * k, 0, .10 * k); a.lid = .30 * k; }),
    BOSTEZO(.42),
  ],
  oveja: [
    // cuenta en voz baja con la pezuña… y se está durmiendo sola
    M(3.0, (r, t, a, A) => { const k = env(t, 3.0, .2, .5), u = (t / .46) % 1, n = t < 2.3 ? bache(u, .05, .55) : 0; r.r('flL', -.75 * n); r.t('flL', 0, .07 * n, .03 * n); r.r('head', .08 * k + .10 * n, .10 * k, .05 * k); A.talk = max(A.talk, n * .4); a.lid = t < 2.35 ? .25 * k + .6 * smooth(.4, 2.2, t) : 0; }, { ev: [[2.36, e => { e.a.int.respingo(.7); son(e, 'oveja', { r: 1.3, v: .3 }); }]] }),
    // se sacude la lana
    M(1.5, (r, t, a) => { const k = env(t, 1.5, .18, .45), q = sin(t * 40); r.r('body', 0, 0, q * .17 * k); r.r('head', .10 * k, sin(t * 40 + 1.1) * .26 * k, 0); for (const s of S) r.r('ear' + s, 0, 0, sin(t * 40 + 2) * .8 * k); r.r('tail', 0, sin(t * 47) * .7 * k, 0); a.lid = .9 * k; }, { ev: [[.36, e => e.G.fx.algodon(e.a.at('body', [0, .3, 0]), 3, .35)], suena(.2, 'sacude', { r: 1.5, v: .22 })] }),
    // la pata de atrás no llega a la oreja, pero lo intenta
    M(2.0, (r, t, a) => { const k = env(t, 2.0, .3, .4); r.r('blR', (-1.25 + sin(t * 33) * .28) * k); r.t('blR', 0, .05 * k, .12 * k); r.r('body', 0, .10 * k, .14 * k); r.t('body', .03 * k, -.02 * k, 0); r.r('head', .18 * k, -.45 * k, -.30 * k); r.r('earR', 0, 0, -.35 * k); a.lid = .55 * k; a.quieta = k; }),
  ],
  espanta: [
    // ensaya el susto: coge aire, «¡bu!», mira a ver si alguien se ha asustado… y no
    M(4.4, (r, t, a, A) => { const i = bache(t, 0, .62), b = smooth(.56, .64, t) * (1 - smooth(1.45, 2.1, t)), m = smooth(1.5, 1.7, t) * (1 - smooth(3.0, 3.3, t)), z = smooth(3.0, 3.5, t) * (1 - smooth(3.9, 4.4, t)); r.t('root', 0, -.05 * i + .05 * b, 0); r.r('body', -.12 * i + .20 * b + .10 * z); r.r('head', -.10 * i - .22 * b + .34 * z, (t < 2.3 ? .75 : -.75) * m * smooth(0, .12, abs(t - 2.3)), 0); const k = smooth(.50, .62, t) * (1 - smooth(3.0, 3.6, t)); a.flojo = 1 - k; for (const s of S) mano(r, s, 'arriba', a, { k: k * (1 - .5 * m), mas: [.16, .02 + sin(t * 40) * .03 * b, .10], vida: 0 }); A.talk = max(A.talk, b); a.tb = .006 * b; a.lid = z * .5; if (m > .3) a.quieta = 1; }, { ev: [voz(.60, 'u', { du: .5, gol: 1, f: 1.3 }), voz(3.3, 'e', { fin: '…', du: .35 })] }),
    // se le ha metido una paja por dentro. Es todo paja
    M(2.6, (r, t, a) => { const k = env(t, 2.6), q = sin(t * 25) * k; a.flojo = 1 - k; mano(r, 'R', 'costado', a, { k, mas: [.02 * q, .07 * q, 0], vida: 0 }); r.r('body', 0, .10 * k, -.13 * k + q * .02); r.r('head', .16 * k, -.25 * k, -.12 * k); r.r('legL', -.45 * k + q * .1); a.lid = .5 * k; a.quieta = .7 * k; }, { ev: [[.7, paja], [1.2, paja], [1.7, paja]] }),
    // eso, ¿ha sido un cuervo?
    M(2.7, (r, t, a) => { const k = env(t, 2.7, .10, .5), y = K(t, [[0, 0], [.12, 1], [1.05, 1], [1.18, -1], [2.2, -1], [2.6, 0]]); r.r('body', 0, .22 * y); r.r('head', -.06 * k, .85 * y, 0); r.t('head', 0, -.05 * k, 0); a.tb = .007 * k; a.mx = y * .7; a.my = .2; a.quieta = 1; }, { cara: { mood: 'tiny', ang: -.6 }, ev: [voz(.05, 'o', { du: .1, fin: '?' })] }),
  ],
  marisol: [
    reojo(),
    // se atusa los pétalos
    M(2.4, (r, t, a) => { const k = env(t, 2.4), p = abs(sin(t * 5.2)) * k; mano(r, 'R', 'sien', a, { k, mas: [.16, .26 + .07 * p, 0], vida: 0 }); r.r('head', .10 * k, .12 * k, -.16 * k); r.r('pet', 0, 0, .05 * p); a.lid = .5 * k; }),
    // cuchicheo con la de al lado, que se ríe
    M(3.0, (r, t, a, A, e) => { const k = env(t, 3.0, .35, .5), o = e.vi.con, c = o ? Math.sign((o.p[0] - e.p[0]) * cos(e.yaw()) - (o.p[2] - e.p[2]) * sin(e.yaw())) || 1 : 1, u = a.up ?? 1; r.r('s1', 0, 0, -.06 * c * k); r.r('s2', .03 * k, 0, -.12 * c * k); r.r('neck', .10 * u * k, .35 * c * k, -.10 * c * k); r.r('head', .40 * u * k, .55 * c * k, 0); mano(r, c > 0 ? 'R' : 'L', 'boca', a, { k, mas: [-.10, -.02, .24], vida: 0 }); A.talk = max(A.talk, abs(sin(t * 17)) * (t > .4 && t < 2.2 ? .55 : 0)); a.lid = .45 * k; a.quieta = 1; }, { busca: e => e.L.ents.find(o => o !== e && o.i !== undefined && o.duerme && o.pone && abs(o.i - e.i) === 1 && vale(o)), ev: [voz(.5, 'i', { du: .12, ton: 0, fin: '…' }), voz(.8, 'u', { du: .12, ton: 0, fin: '…' }), voz(1.2, 'i', { du: .12, ton: 0, fin: '…' }), [1.7, e => e.vi.con && vale(e.vi.con) && hacer(e.vi.con, RISA)]] }),
  ],
  expres: [
    // se queda en blanco. Da más miedo que moviéndose
    M(1.9, (r, t, a) => { const k = env(t, 1.9, .05, .10); for (let i = 0; i < r.rot.length; i++) r.rot[i] *= 1 - k; for (let i = 0; i < r.pos.length; i++) r.pos[i] *= 1 - k; a.tb *= 1 - k; a.y0 = (a.y0 || 0) * (1 - k); a.quieta = 1; a.mx = 0; a.my = .1; }, { ev: [[1.62, e => { e.a.sq.kick(7); e.a.int.respingo(1); suelta(e, 'e', { du: .08 }); }]] }),
    // un ojo para cada lado
    M(1.7, (r, t, a) => { const k = env(t, 1.7, .2, .3); for (const s of S) { const w = t * 9 * X[s] + (s === 'L' ? 0 : PI); r.r('ojo' + s, cos(w) * .42 * k, 0, sin(w) * .42 * k); r.r('ojo2' + s, cos(w - .8) * .3 * k, 0, sin(w - .8) * .3 * k); } r.r('head', -.10 * k); }),
  ],
  gallina: [
    // se ahueca
    M(1.7, (r, t, a) => { const k = env(t, 1.7, .25, .5), q = sin(t * 46) * k; r.s('body', 1 + .15 * k, 1 + .08 * k, 1 + .12 * k); r.r('body', 0, q * .05, q * .03); for (const s of S) r.r('wing' + s, 0, 0, (.42 + q * .12) * k * X[s]); r.t('neck', 0, -.05 * k, 0); r.r('head', 0, q * .08, 0); r.r('tail', q * .2); a.lid = .7 * k; }, { ev: [[.7, e => e.G.fx.feathers(e.a.at('body', [0, .4, 0]), 1, [1.6, 1.3, 1.1])]] }),
    // co, co… ¿co?
    M(1.8, (r, t, a, A) => { const k = env(t, 1.8, .15, .3), g = bache(t, .15, .35) + bache(t, .5, .7) + bache(t, 1.0, 1.3); r.t('neck', 0, 0, .07 * g); r.r('neck', .16 * g); r.r('head', -.10 * g, 0, (t > .95 ? .45 : .1) * k); A.talk = max(A.talk, g * .5); }, { ev: [voz(.18, 'o', { du: .1, ton: 0 }), voz(.52, 'o', { du: .1, ton: 0 }), voz(1.04, 'o', { du: .2, fin: '?' })] }),
  ],
  tenor: [
    // mi, mi, mi, mi… cada vez más arriba
    M(3.0, (r, t, a, A) => { const k = env(t, 3.0, .2, .5), n = min(4, Math.floor(t / .5)), u = (t / .5) % 1, g = t < 2.5 ? bache(u, .05, .8) : 0; r.r('neck', (-.05 - .05 * n) * k); r.r('head', (-.05 - .06 * n) * k); r.r('body', -.03 * n * k); r.s('body', 1 + .02 * n * k, 1 + .015 * n * k, 1 + .03 * n * k); A.talk = max(A.talk, g * .8); mano(r, 'L', 'corazon', a, { k }); a.lid = .5 * k; a.quieta = k; }, { ev: [0, 1, 2, 3, 4].map(i => voz(.05 + i * .5, 'i', { du: .3, gol: i > 3 ? 1 : i > 1 ? .6 : 0, ton: i ? 1 : 0, ons: 'm' })) }),
    // reverencia; y la mano en la oreja, a ver si aplauden
    M(4.0, (r, t, a) => { const k = env(t, 1.9, .35, .4), o = smooth(2.0, 2.3, t) * (1 - smooth(3.5, 4.0, t)); r.r('body', .62 * k + .10 * o); r.r('neck', .15 * k); r.r('head', .10 * k, -.45 * o, -.12 * o); r.r('legL', -.3 * k); mano(r, 'L', 'ancho', a, { k: max(k, 0), mas: [0, .10, -.1] }); if (o > .01) mano(r, 'L', 'oreja', a, { k: o, vida: 0 }); a.quieta = max(k, o); a.lid = .7 * k; }),
  ],
  somier: [
    // rebusca en la bolsa y sale un botón
    M(3.0, (r, t, a, A) => { const k = env(t, 3.0, .3, .5), q = sin(t * 9) * k, w = sin(t * 13 + 1) * k; r.r('neck', .20 * k); r.r('head', .14 * k + q * .03, w * .10, q * .05); r.s('bolsa', 1 + (.18 + q * .16) * k, 1 + (.22 + w * .16) * k, 1 + (.08 - q * .1) * k); r.r('bolsa', w * .10, 0, w * .20); A.talk = max(A.talk, .75 * k); mano(r, 'R', 'boca', a, { k, mas: [-.04 + q * .05, -.08 + w * .06, -.02], vida: 0 }); a.quieta = k; a.lid = .3 * k; }, { ev: [suena(.5, 'goma', { r: .8, v: .25 }), suena(1.3, 'goma', { r: .95, v: .25 }), [2.35, e => { e.G.fx.botones(e.a.at('jaw', [0, .1, .5]), 1, 2.4); son(e, 'plop', { v: .4 }); }]] }),
    // la rueda de la pata se va por su cuenta
    M(2.1, (r, t, a) => { const k = env(t, 2.1, .16, .5), q = sin(t * 10) * k; r.r('footR', t * 15 * k); r.r('legR', -.42 * k + q * .06); r.r('root', 0, 0, -.13 * k + q * .05); r.r('body', .05 * k, 0, .16 * k - q * .06); r.r('head', 0, 0, .10 * k); for (const s of S) mano(r, s, 'ancho', a, { k: k * .95, mas: [0, .12 + .14 * sin(t * 13 + X[s]), -.1], vida: 0 }); a.my = -.4 * k; a.mx = 0; }, { cara: { mood: 'tiny', lid: 0 }, ev: [suena(.02, 'rueda', { r: 1.6, v: .35 }), voz(.15, 'o', { du: .3 }), [1.7, e => e.a.sq.kick(-3)]] }),
  ],
  morsa: [
    // se atusa el bigote con las dos manos
    M(2.6, (r, t, a) => { const k = env(t, 2.6, .3, .45), u = (t * .95) % 1, w = smooth(.1, .8, u); for (const s of S) { mano(r, s, 'boca', a, { k, mas: [lerp(-.05, .24, w), -.03 + .10 * w, .02 - .06 * w], vida: 0 }); r.r('bigo' + s, 0, 0, (.10 + .30 * w) * k * X[s]); } r.r('head', -.07 * k, 0, 0); a.lid = .5 * k; a.quieta = .6 * k; }),
    // mira un reloj que no lleva
    M(2.9, (r, t, a) => { const k = env(t, 2.9, .3, .5), g = bache((t * 3.1) % 1, .1, .6) * (t > .8 && t < 1.8 ? 1 : 0), n = smooth(1.9, 2.0, t) * (1 - smooth(2.4, 2.6, t)); mano(r, 'L', [-.42, -.06, .74], a, { k, vida: 0, polo: [1, .1, .1] }); mano(r, 'R', [-.30, .10 - .13 * g, .78], a, { k: k * smooth(.3, .7, t), vida: 0 }); r.r('chest', .02 * k); r.r('head', .02 * k, .26 * k + sin(t * 13) * .16 * n, .10 * k); a.my = -.75 * k; a.mx = .35 * k; a.quieta = k; }, { cara: { ang: .5, lid: .12 }, ev: [voz(1.95, 'u', { fin: '…', du: .25 })] }),
    // se estira entero y la barriga vuelve la última
    M(2.6, (r, t, a, A) => { const k = K(t, [[0, 0], [.7, 1], [1.6, 1.05], [1.95, -.15], [2.6, 0]]); r.t('body', 0, .05 * k, 0); r.s('body', 1 - .03 * k, 1 + .07 * k, 1 - .02 * k); r.r('chest', -.12 * k); r.r('head', -.16 * k); for (const s of S) mano(r, s, 'cielo', a, { k: clamp(k) * .95, mas: [.05, 0, -.06], vida: 0 }); a.lid = clamp(k); A.talk = max(A.talk, clamp(k) * .35); }, { ev: [voz(.7, 'u', { du: .7, fin: '…' }), [1.9, e => e.a.sq.kick(-5)]] }),
  ],
  gaviota: [
    // se consultan la nota: la de en medio a un lado, al otro, y asienten las tres
    M(2.8, (r, t, a, A, e) => { const k = env(t, 2.8, .10, .3), y = e.i === 1 ? K(t, [[0, 0], [.10, 1], [.95, 1], [1.05, -1], [1.9, -1], [2.0, 0]], x => x) : (e.i ? 1 : -1) * k * (t < 1.95 ? 1 : 0); r.r('head', 0, 1.15 * y, .10 * y); r.r('body', 0, .10 * y, 0); a.quieta = 1; A.talk = max(A.talk, e.i === 1 && t < 1.9 ? abs(sin(t * 16)) * .28 : 0); }, { ev: [[2.05, e => e.a.int.asiente(1.3)], [2.35, e => e.a.int.asiente(.8)]], coro: e => e.L.ents.filter(o => o !== e && o.m === 'gaviota' && vale(o)) }),
    // arrastra las patas, ofendida
    M(1.5, (r, t, a) => { const k = env(t, 1.5, .1, .2), u = t * 7.5; r.r('legL', max(0, sin(u)) * -.5 * k); r.r('legR', max(0, -sin(u)) * -.5 * k); r.r('body', 0, sin(u * .5) * .12 * k, sin(u) * .07 * k); r.s('body', 1 + .05 * k, 1 + .03 * k, 1 + .05 * k); }),
  ],
  izquierdo: [
    // suspira y se le vence todo; la corona le recuerda quién es
    M(3.4, (r, t, a) => { const k = smooth(.2, 1.1, t) * (1 - smooth(2.3, 2.6, t)), j = bache(t, 2.35, 2.75); r.s('c1', 1 + .10 * k, 1 - .18 * k + .06 * j, 1 + .10 * k); r.r('c2', .16 * k); r.r('c3', .34 * k); r.r('head', .30 * k - .16 * j, 0, .10 * k); r.r('corona', .16 * k); r.t('corona', 0, .16 * j, 0); a.lid = .55 * k; a.quieta = .8 * k; }, { cara: { ang: -.7, lid: .4 }, ev: [suena(.35, 'suspiro', { v: .4, r: .85 })] }),
    // se estira como un periscopio: ¿no será aquella?
    M(3.2, (r, t, a) => { const k = env(t, 3.2, .3, .5), y = K(t, [[.3, 0], [.7, 1], [1.4, 1], [2.1, -1], [2.7, -1], [3.1, 0]]); r.s('c1', 1 - .08 * k, 1 + .22 * k, 1 - .08 * k); r.s('c2', 1 - .04 * k, 1 + .10 * k, 1 - .04 * k); r.r('c2', 0, .25 * y); r.r('c3', 0, .30 * y); r.r('head', -.05 * k, .55 * y, 0); a.quieta = 1; a.mx = y * .4; a.my = .1; }),
  ],
  derecha: [
    // forcejea con la pinza
    M(2.2, (r, t, a) => { const k = env(t, 2.2, .15, .5), q = sin(t * 23) * k; r.r('c1', 0, 0, q * .16); r.r('c2', 0, 0, sin(t * 23 - .7) * .14 * k); r.r('c3', 0, 0, sin(t * 23 - 1.4) * .12 * k); r.s('c1', 1, 1 + .06 * abs(q), 1); a.lid = .5 * k; }, { ev: [[.1, e => e.sw?.kick(3)], suena(.1, 'goma', { r: 1.3, v: .25 }), suena(1.7, 'suspiro', { v: .3, r: 1.2 })] }),
  ],
}; MANIA.mirasol = [reojo(2.8), MANIA.marisol[2], MANIA.marisol[1]]; MANIA.solete = [MANIA.marisol[1], reojo(1.5), MANIA.marisol[2]];
// ---- saludos: cada uno levanta lo que tenga
const agita = (d, f = 2.2, amp = .13, o = {}) => (r, t, a) => { const k = env(t, d, .2, .4), q = sin(t * TAU * f); a.flojo = a.flojo ? 1 - k : 0; mano(r, 'R', 'saluda', a, { k, mas: [(o.x || 0) + q * amp, (o.y || 0) + abs(q) * amp * .4, 0], vida: 0 }); for (const [h, w] of o.cab || [['head', 1]]) r.r(h, -.06 * k * w, 0, (.12 + q * .03) * k * w); };
const SALUDO = {
  nana: M(1.9, agita(1.9, 2.4, .12), { cara: { mood: 'happy' }, ev: [voz(.15, 'a'), voz(.33, 'i', { du: .3 })] }),
  // para cuando termina, ya te has ido
  pausa: M(8.0, (r, t, a) => { const k = smooth(.6, 3.0, t) * (1 - smooth(6.4, 8.0, t)), q = sin((t - 3) * 2.6) * smooth(2.6, 3.4, t) * (1 - smooth(6.0, 6.8, t)); mano(r, 'R', [.62 + .22 * q, .50, .40], a, { k, vida: .02 }); r.r('head', -.10 * k, 0, .12 * k + .03 * q); a.lid = .1; }, { ev: [voz(1.6, 'o', { du: .9, fin: '…' })] }),
  oveja: M(1.1, (r, t, a, A) => { const h = bache(t, .08, .46), k = env(t, 1.1, .1, .3); a.y0 = h * .20; for (const s of S) { r.r('fl' + s, -.45 * h); r.r('bl' + s, .45 * h); r.r('ear' + s, 0, 0, (.35 * k + .4 * h) * X[s]); } r.r('head', -.16 * k, 0, .10 * k); r.r('tail', 0, sin(t * 26) * .6 * k, 0); A.talk = max(A.talk, bache(t, .1, .7) * .8); }, { ev: [suena(.1, 'oveja', { v: .55, r: 1.1 })] }),
  // saluda y se arrepiente
  espanta: M(2.4, (r, t, a) => { const k = smooth(.1, .4, t) * (1 - smooth(1.5, 1.7, t)), z = smooth(1.55, 1.8, t) * (1 - smooth(2.1, 2.4, t)); a.flojo = 1 - max(k, z); mano(r, 'R', 'saluda', a, { k: max(k, z), mas: [sin(t * 17) * .10 * k - .6 * z, -.12 - .75 * z, 0], vida: 0 }); r.r('head', .04 * k + .12 * z, 0, .10 * k); r.r('body', -.05 * z); }, { ev: [voz(.2, 'o', { fin: '?' })] }),
  marisol: M(1.9, (r, t, a) => { const u = a.up ?? 1, k = env(t, 1.9, .16, .3), q = sin(t * 15) * k; r.r('s2', .05 * u * k); r.r('neck', .12 * u * k); r.r('head', .42 * u * k, 0, .10 * k); mano(r, 'R', [.62 + q * .10, .52, .40], a, { k, vida: 0 }); a.quieta = min(a.quieta, 1 - k); a.lid = .15 * k; }, { ev: [voz(.12, 'e', { du: .14 }), voz(.28, 'i', { du: .2 })] }),
  expres: M(1.0, (r, t, a) => { const k = env(t, 1.0, .06, .2); a.y0 = abs(sin(t * 15.7)) * .12 * k; for (const s of S) r.r('ojo' + s, 0, 0, sin(t * 31 + (s === 'L' ? 0 : PI)) * .4 * k); r.r('neck', -.12 * k); }, { ev: [voz(.02, 'o', { du: .08 }), voz(.14, 'a', { du: .08 }), voz(.26, 'o', { du: .08 }), voz(.38, 'a', { du: .1 })] }),
  gallina: M(1.2, (r, t, a) => { const k = env(t, 1.2, .08, .25); r.s('neck', 1, 1 + .16 * k, 1); r.r('head', 0, 0, (t < .55 ? .4 : -.4) * k); for (const s of S) r.r('wing' + s, 0, 0, .30 * bache(t, .05, .4) * X[s]); }, { ev: [voz(.08, 'o', { du: .12, fin: '?' })] }),
  somier: M(1.9, (r, t, a) => { const k = env(t, 1.9, .14, .35), g = bache(t, 0, .22); r.t('body', 0, .03 * k, 0); r.r('body', -.09 * k); r.r('neck', -.04 * k); r.r('head', -.05 * k); mano(r, 'R', 'visera', a, { k, mas: [.05, .03 + .06 * g, 0], vida: 0 }); mano(r, 'L', 'cae', a, { k, vida: 0 }); }, { ev: [voz(.14, 'e', { du: .16 }), suena(.05, 'zas', { v: .15, r: 1.3 })] }),
  // la palma por delante: hasta ahí
  morsa: M(1.8, (r, t, a) => { const k = env(t, 1.8, .16, .4); mano(r, 'R', 'para', a, { k, mas: [-.04, .10, .06], vida: 0 }); r.r('chest', -.04 * k); r.r('head', -.05 * k, 0, 0); for (const s of S) r.r('bigo' + s, 0, 0, sin(t * 28) * .10 * k * X[s]); }, { cara: { ang: .5, lid: .35 }, ev: [voz(.12, 'u', { du: .26 })] }),
  gaviota: M(1.5, (r, t, a) => { const k = env(t, 1.5, .07, .2); r.r('head', 0, -.62 * k, .16 * k); r.t('neck', 0, .03 * k, .03 * k); a.mx = .75 * k; a.lid = .25 * k; a.quieta = 1; }),
  // reverencia corta, que uno es rey
  izquierdo: M(1.8, (r, t, a) => { const k = env(t, 1.8, .3, .5); r.r('c2', .28 * k); r.r('c3', .32 * k); r.r('head', .16 * k, .12 * k, 0); r.r('corona', -.10 * k); a.lid = .7 * k; }, { ev: [voz(.35, 'u', { du: .3, fin: '…' })] }),
}; SALUDO.mirasol = SALUDO.solete = SALUDO.marisol; SALUDO.tenor = MANIA.tenor[1];
// ---- «¡eh, tú!»: tiene algo que contarte
const LLAMA = {
  nana: M(2.6, (r, t, a) => { const k = env(t, 2.6, .2, .4), q = sin(t * 13); mano(r, 'R', 'saluda', a, { k, mas: [q * .22, .14, .10], vida: 0 }); mano(r, 'L', 'ofrece', a, { k: k * .8, mas: [0, -.05, 0] }); r.r('body', .08 * k); r.r('head', -.10 * k, 0, .08 * q * k); }, { ev: [voz(.1, 'e', { du: .14 }), voz(.28, 'i', { du: .3, gol: .6 })] }),
  // un «chsss» con la mano: acércate, pero sin ruido
  espanta: M(2.6, (r, t, a) => { const k = env(t, 2.6, .2, .4), q = sin(t * 9); a.flojo = 1 - k; mano(r, 'L', 'boca', a, { k, mas: [.18, -.02, .20], vida: 0 }); mano(r, 'R', 'para', a, { k, mas: [.10, -.16 + .12 * q, -.14 * q], vida: 0 }); r.r('body', .16 * k, 0, 0); r.r('head', .04 * k, sin(t * 3.5) * .18 * k, 0); a.tb = .003 * k; }, { ev: [voz(.15, 'i', { du: .3, ton: 0, fin: '…' }), voz(1.2, 'e', { du: .14 })] }),
  gallina: M(2.0, (r, t, a, A) => { const k = env(t, 2.0, .1, .3), h = abs(sin(t * 9.5)); a.y0 = h * .10 * k; for (const s of S) r.r('wing' + s, 0, 0, (.5 + sin(t * 38) * .4) * k * X[s]); r.r('neck', -.10 * k); A.talk = max(A.talk, h * .5 * k); }, { ev: [voz(.1, 'o', { du: .1 }), voz(.3, 'o', { du: .1 }), voz(.5, 'a', { du: .3, gol: .6 })] }),
  gaviota: M(1.9, (r, t, a, A) => { const k = env(t, 1.9, .08, .3); r.r('wingR', -.3 * k, 0, (-.9 - .25 * sin(t * 15)) * k); r.r('head', 0, 0, .16 * k); r.t('neck', 0, .04 * k, .04 * k); A.talk = max(A.talk, bache(t, .1, .4) * .7); }, { ev: [voz(.1, 'e', { du: .2 })] }),
  izquierdo: M(2.2, (r, t, a) => { const k = env(t, 2.2, .1, .3), h = abs(sin(t * 7.4)); a.y0 = h * .16 * k; r.s('c1', 1 - .05 * h * k, 1 + .12 * h * k, 1 - .05 * h * k); r.r('c3', 0, 0, sin(t * 7.4) * .14 * k); r.r('head', -.08 * k); }, { ev: [voz(.1, 'e', { du: .14 }), voz(.5, 'e', { du: .24, gol: .6 })] }),
  morsa: M(2.0, (r, t, a) => { const k = env(t, 2.0, .16, .4), q = sin(t * 11); mano(r, 'R', 'senala', a, { k, mas: [.06 + .10 * q, .06, .06], vida: 0 }); mano(r, 'L', 'cadera', a, { k, vida: 0 }); r.r('chest', .05 * k, .10 * k, 0); r.r('head', 0, 0, .05 * q * k); }, { cara: { ang: .6, lid: .2 }, ev: [voz(.1, 'e', { du: .3, gol: .6 })] }),
  somier: M(2.3, (r, t, a, A) => { const k = env(t, 2.3, .18, .4), q = sin(t * 9); for (const s of S) mano(r, s, 'arriba', a, { k, mas: [.10 - .34 * abs(q), .04, 0], vida: 0 }); r.r('body', -.04 * k); r.r('head', -.08 * k); A.talk = max(A.talk, bache(t, .1, .9) * .8); }, { ev: [voz(.12, 'e', { du: .18 }), voz(.36, 'a', { du: .4, gol: .6 })] }),
  pausa: SALUDO.pausa, expres: SALUDO.expres, tenor: null, derecha: null,
  marisol: M(2.2, (r, t, a) => { const u = a.up ?? 1, k = env(t, 2.2, .14, .3), q = sin(t * 14); r.r('s2', .05 * u * k); r.r('neck', .12 * u * k); r.r('head', .42 * u * k, 0, .08 * q * k); for (const s of S) mano(r, s, [.66 + q * .10 * X[s], .46 + .10 * abs(q), .42], a, { k, vida: 0 }); a.quieta = min(a.quieta, 1 - k); }, { ev: [voz(.08, 'e', { du: .12 }), voz(.24, 'e', { du: .24, gol: .6 })] }),
}; LLAMA.mirasol = LLAMA.solete = LLAMA.marisol; LLAMA.oveja = null;
// ---- adioses
const ADIOS = { nana: M(2.2, agita(2.2, 1.7, .10, { y: -.05 }), { cara: { lid: .4 }, ev: [voz(.2, 'a', { du: .3, fin: '.' })] }), espanta: M(2.0, agita(2.0, 2.4, .10)), pausa: SALUDO.pausa, somier: SALUDO.somier, izquierdo: SALUDO.izquierdo, marisol: SALUDO.marisol, mirasol: SALUDO.marisol, solete: SALUDO.marisol, expres: SALUDO.expres, morsa: M(1.8, (r, t, a) => { const k = env(t, 1.8, .2, .4); mano(r, 'R', [.62, .10 + .16 * sin(t * 10) * k, .62], a, { k, vida: 0 }); r.r('head', .03 * k, -.25 * k, 0); a.quieta = k * .6; }) };
const BOTE = M(.5, (r, t, a) => { a.y0 = sin(clamp(t / .42) * PI) * .17; for (const s of S) if (hay(r, 'wing' + s) && !conBrazos(r.M.name)) r.r('wing' + s, 0, 0, bache(t, 0, .45) * .8 * X[s]); });
// ---- quién está libre para sus cosas
const pose = e => e.a.int?.man?.vida && e.k !== e.base ? 0 : 1;
export const vale = e => e.G.mode === 'play' && !e.busy && !e.gone && !e.off && e.base !== 'sleep' && e.k === e.base && !e.a.int.habla && !(e.sus > 0) && (!e.libra || e.libra()) && !(e.G.bk && e.G.bk.b.who === e) && pose(e);
export function hacer(e, m) { if (!m) return null; const I = e.a.int; if (I.man) return null; if (m.busca) { e.vi.con = m.busca(e); if (!e.vi.con) return null; } if (m.coro) for (const o of m.coro(e)) { o.vi ||= nuevo(); o.vi.q = max(o.vi.q, m.d + 1); hacer(o, { ...m, coro: null }); } if (m.cara) e.a.mood({ ...e.mood0, ...m.cara }); I.haz(m.fn, m.d, { ev: m.ev, fx: m.fx, e, vida: 1, fin: () => { if (m.cara && !e.busy) e.a.mood(e.mood0); } }); return m; }
// a mano, desde una escena: e.hace('saluda'), e.hace('mania', 2)…
export function haz(e, que, i = 0) { e.vi ||= nuevo(); corta(e); return hacer(e, { mania: MANIA[e.m]?.[i], saluda: SALUDO[e.m], llama: LLAMA[e.m], adios: ADIOS[e.m], bosteza: BOSTEZO(1) }[que]); }
const nuevo = () => ({ q: 2 + R() * 6, n: R() * 9 | 0, s: 0, cerca: 0, lejos: 99, ll: .4 + R() * 1.5, su: 0, bz: -99 }), corta = e => { const m = e.a.int.man; if (!m?.vida) return; e.a.int.man = null; m.fin?.(); };
const RUIDO = { molinete: 4.4, claw: 2.8, zarpaA: 2.8, pounce: 3.2, clavado: 4.2, lanza: 3.6 };
export function vive(e, dt, d) {
  if (!MANIA[e.m] && !SALUDO[e.m]) return; const G = e.G, v = e.vi ||= nuevo(), I = e.a.int; if (!vale(e)) { corta(e); return; } const pl = G.pl, dy = abs(e.p[1] - pl.p[1]); if (dy > 7) d += dy;
  // un zarpazo al lado no deja a nadie indiferente
  v.su -= dt; if (v.su < 0 && RUIDO[pl.st] && d < RUIDO[pl.st] + (e.r || 0) && dy < 2.5) { v.su = 2.8; I.respingo(.8); e.empuje([(e.p[0] - pl.p[0]) / (d || 1), 0, (e.p[2] - pl.p[2]) / (d || 1)], .8); e.sus = .5; e.a.mood({ ...e.mood0, mood: 'tiny', lid: 0 }); return; }
  const R0 = (e.ur || 2.4) + 3.6; if (d < R0) { v.cerca += dt; v.lejos = 0; } else v.lejos += dt; if (v.lejos > 9 && d > R0 + 5) { v.s = 0; v.cerca = 0; } if (I.man) return;
  if (d < 14 && d > 1.8 && (v.ll -= dt) < 0) { v.ll = 6.5 + R() * 4; if (LLAMA[e.m] && e.quiere?.()) { v.s = 1; v.q = max(v.q, 3); return void hacer(e, LLAMA[e.m]); } }
  if (!v.s && d < R0) { v.s = 1; v.q = max(v.q, 3.5); return void hacer(e, SALUDO[e.m]); }
  if (v.s === 1 && e.hablo && d > R0 && v.cerca > 2) { v.s = 2; e.hablo = 0; return void hacer(e, ADIOS[e.m]); }
  if (d < 28 && (v.q -= dt) < 0) { v.q = 4.5 + R() * 6.5; const L = MANIA[e.m]; if (L) { v.n++; if (!hacer(e, L[v.n % L.length])) v.q = 1; } }
}
// el bostezo de uno se le pega al de al lado, y de ahí al siguiente
export function pega(e, p) { if (!e.vi || e.vi.bz > e.t - 16 || !vale(e) || v3.dist(p, e.p) > 9 || !(MANIA[e.m] || SALUDO[e.m])) return false; e.vi.bz = e.t; e.a.int.tras(.7 + R() * 1.7, () => { if (!vale(e)) return; corta(e); hacer(e, BOSTEZO(e.m === 'pausa' ? .42 : e.m === 'expres' ? 2 : 1)); e.a.int.tras(1.3, () => e.G.contagia(e.p, e)); }); return true; }
export function salta(e, p) { if (!vale(e)) { if (e.base === 'sleep') e.a.sq.kick(2.5); return; } if (!MANIA[e.m] && !SALUDO[e.m]) return e.a.int.respingo(.5); corta(e); const k = 1 - v3.distXZ(p, e.p) / 9; e.a.sq.kick(4 * k); e.a.int.respingo(.8 * k); hacer(e, BOTE); }
// ---- paseo corto: elige un sitio llano cerca de casa, va, y se queda un rato
export function pasea(e, dt, d, { r = 1.8, v = .62, ph = 14, pausa = [3, 8], args = null, para = 4.4, gira = 4.5, ancho = 1 } = {}) {
  const b = e.loc && e.b, P = e.pas ||= { t: R() * pausa[1], casa: (b ? e.loc : e.p).slice(), to: null, turn: e.turn }, G = e.G, L = e.L, alto = () => { P.to = null; P.t = pausa[0] + R() * (pausa[1] - pausa[0]); e.ph = null; if (e.turn === false) e.turn = P.turn; if (P.turn) e.yaw0 = e.yaw_; if (e.k === 'walk') e.set(e.base); };
  if (P.to) {
    const w = b ? b.pt(P.to) : P.to, dx = w[0] - e.p[0], dz = w[2] - e.p[2], l = Math.hypot(dx, dz), y = Math.atan2(dx, dz), f = clamp(cos(wrap(y - e.yaw_)) * 1.25); if (G.mode !== 'play' || e.busy || d < para || e.sus > 0 || e.k !== 'walk' || l < .14 || (P.t += dt) > 7) { alto(); return; }
    e.yaw_ = dampA(e.yaw_, y, gira, dt); P.v = damp(P.v, v * f * smooth(0, .45, l + .1), 6, dt); const s = P.v * dt; if (b) { e.loc = v3.lerp(e.loc, P.to, min(1, s / l)); e.pega(); } else { e.p[0] += sin(e.yaw_) * s; e.p[2] += cos(e.yaw_) * s; e.p[1] = damp(e.p[1], L.ground(e.p[0], e.p[2], e.p[1] + .8), 14, dt); } e.ph += max(s, abs(wrap(y - e.yaw_)) * dt * .25) * ph; return;
  }
  if (!vale(e) || e.a.int.man || d < para || d > 34 || (P.t -= dt) > 0) return; P.t = 1.2;
  for (let i = 0; i < 6; i++) { const a = R() * TAU, q = r * (.35 + R() * .65), Q = [P.casa[0] + sin(a) * q * ancho, P.casa[1], P.casa[2] + cos(a) * q], T = b ? b.pt(Q) : [Q[0], 0, Q[2]], l = Math.hypot(T[0] - e.p[0], T[2] - e.p[2]); if (l < .6) continue; let y = e.p[1], ok = true; const n = Math.ceil(l / .35); for (let j = 1; j <= n && ok; j++) { const x = lerp(e.p[0], T[0], j / n), z = lerp(e.p[2], T[2], j / n), g = L.ground(x, z, y + .8), w = L.col.waterAt?.(x, z); if (abs(g - y) > .16 || w !== undefined && w !== null && w > g - .02) ok = false; y = g; } if (!ok) continue;
    const h = e.p[1] + (e.h || 1) * .4, u = [(T[0] - e.p[0]) / l, 0, (T[2] - e.p[2]) / l]; if (L.col.ray([e.p[0], h, e.p[2]], u, l + (e.r || .5) + .2)) continue; if (L.ents.some(o => o !== e && o.solid && !o.gone && !o.off && o.p && Math.hypot(o.p[0] - T[0], o.p[2] - T[2]) < (o.r || .5) + (e.r || .5) + .2)) continue; T[1] = y; P.to = b ? Q : T; P.t = 0; P.v = 0; e.turn = false; e.ph = R() * TAU; e.set('walk'); Object.assign(e.a.a, args || {}); return; }
}
// ---- lo que se le escapa a uno antes de abrir la boca: una risa, un suspiro, un «ah». Devuelve cuánto hay que esperarle
export const ANTES = {
  happy: e => { const I = e.a.int; I.ri = .5; suelta(e, 'e', { du: .1, ton: 0 }); I.nod.kick(-1.6); I.tras(.13, () => { suelta(e, 'e', { du: .12 }); I.nod.kick(-1.4); }); return .26; },
  surprise: e => { suelta(e, 'a', { du: .16, fin: '?' }); e.a.int.ins.kick(2.2); return .16; },
  sad: e => { e.G.snd.play('suspiro', { p: e.p, v: .30, r: e.sus0 || 1.05 }); e.a.int.ins.kick(3); e.a.int.sil = { v: 'u', t: 0, d: .5, f: .5 }; return .36; },
  think: e => { suelta(e, 'u', { du: .3, ton: 0, fin: '…', f: .35 }); return .24; },
  angry: e => { e.a.int.ins.kick(3); suelta(e, 'u', { du: .14, ton: 0, fin: '.' }); return .14; },
  sleepy: e => { e.G.snd.play('suspiro', { p: e.p, v: .25, r: .9 }); return .3; },
};

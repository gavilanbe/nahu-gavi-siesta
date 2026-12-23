// Lo que cambia según se van juntando siestas: la cama que ya se puede hacer, el Abuelo que se ablanda, el mundo que se queda
// en paz. Una charla corta, una sola vez, y casi siempre con algo que enseñar.
import { SIESTAS, PRECIO } from './siestas.js'; import { sabe } from './poderes.js'; import { m4, sin, clamp, PI } from './math.js';
const EN = id => ({ m: 'modorra', h: 'huerta', c: 'cala' })[id[0]];
// cada paso: [quién, qué dice, gesto] o una función que enseña algo
const NUM = {
  1: () => [['gavi', '¿Ya? ¿Eso ha sido una siesta *entera*?', 'surprise'], ['nahu', 'Con *sueño* y todo. Salías tú.', 'happy'], ['gavi', '¿Y qué hacía yo?', 'think'], ['nahu', '*Callarte*.', 'sleepy'], ['gavi', 'Pues quedan *veintisiete*.', 'shrug'], ['nahu', 'Qué *bien*.', 'happy']],
  [PRECIO.huerta]: () => [['gavi', 'Con *dos* ya se hace la cama de *paja*.', 'think'], ['nahu', '¿Una *cama*?', 'surprise'], cama('huerta'), ['gavi', 'De *paja*. Pica.', 'shrug'], ['nahu', 'Una *cama*.', 'happy']],
  [PRECIO.cala]: () => [['gavi', 'Siete. {point}Con siete se hace la de la *playa*.', 'happy'], cama('cala'), ['nahu', 'Yo a la playa voy a *dormir*.', 'happy'], ['gavi', '¿Y a dónde *no*?', 'facepalm'], ['nahu', '…A *madrugar*.', 'think']],
  [PRECIO.faro]: G => [['gavi', 'Dieciséis. {think}Con esto el Abuelo *bosteza*.', 'happy'], abuelo, ['nahu', 'Eso se *contagia*.', 'sleepy'], ['gavi', 'A mí ~nooo~.', 'sleepy'], ['gavi', '…Ha sido el *pico*.', 'facepalm'], ...sabe(G, 'pico') && sabe(G, 'pipas') ? [] : [['gavi', 'Y a la de arriba no se la duerme por las *buenas*. Primero hay que saber *defenderse*.', 'think']]],
  28: () => [['gavi', '*Veintiocho*. {surprise}Están *todas*.', 'happy'], ['nahu', '¿Y ahora?', 'think'], ['gavi', 'Ahora… {think}no sé. Nunca he llegado hasta *aquí*.', 'shrug'], ['nahu', 'Pues ahora *despacio*.', 'sleepy']],
};
const MUNDO = {
  modorra: [['gavi', 'Era la *última* del valle.', 'happy'], ['nahu', 'Ya pueden dormir todos.', 'sleepy'], ['gavi', 'Menos la de *arriba*.', 'think']],
  huerta: [['gavi', 'Diez. La huerta está *servida*.', 'happy'], ['nahu', '¿Y el *postre*?', 'think'], ['gavi', 'La siesta *era* el postre.', 'facepalm']],
  cala: [['gavi', 'En esta bañera no queda *ni una*.', 'happy'], ['nahu', '¿Quitamos el *tapón*?', 'happy'], ['gavi', 'Ni se te *ocurra*.', 'angry']],
};
// la cama por hacer se remueve sola en el sitio: el colchón bota dos veces y suelta paja
const cama = a => async (s, G, L) => {
  const C = L.ents.find(e => e.to === a && e.make); if (!C || C.open) return; const D = q => m4.pt(C.a.mat, q); let t = 0; const c = D([0, 1.3, -.2]); s.camF(() => { t += 1 / 60; const k = clamp(t / 1.7); return { eye: D([4.6 - k * .9, 3.0 - k * .3, 6.6 - k * 1.3]), at: c, fov: .74 }; }, 0); await s.wait(.35);
  for (const f of [1, .7]) { C.a.sq.kick(9 * f); G.snd.play('muelle', { p: C.p, v: 1.1 * f, r: 1.2 - f * .2 }); for (let i = 0; i < 12 * f; i++) { const q = D([(Math.random() - .5) * 2.6, 1.1, (Math.random() - .5) * 3.6]); G.fx.add({ p: q, v: [(Math.random() - .5) * 3, 2.4 + Math.random() * 2.6, (Math.random() - .5) * 3], g: -9, life: .8, s0: .10, s1: .06, a1: .3, l: 'polvo', c: a === 'huerta' ? [1.7, 1.35, .55] : [1.5, 1.45, 1.3], vr: 5 }); } await s.wait(.42); } await s.wait(.35);
};
// al Abuelo se le escapa medio bostezo y se lo traga
const abuelo = async (s, G, L) => {
  const A = L.abu; if (!A || A.abre) return; s.cam([11, 7.5, -27], [0, 12.6, -57], .84, 0); await s.wait(.3); G.snd.play('bostezon', { r: .72, v: .8 }); A.caen = .9; G.cam.shake(.07, .9); await s.tween(.75, k => { A.abre = .34 * sin(k * PI * .5); }); await s.tween(.28, k => { A.abre = .34 * (1 - k); }, x => x * x); G.snd.play('losa', { v: .7 }); G.cam.shake(.14, .25); A.a.sq.kick(.3); await s.wait(.45);
};
export function hito(G, L, id, n) {
  const w = EN(id), P = [...(n < 28 && !hito.quedan(G, id) ? MUNDO[w] : []), ...(NUM[n]?.(G) || [])]; if (!P.length) return;
  const charla = () => G.play(async s => { let blend = .4, corte = 0; s.two('gavi', 'nahu', { d: 3.6, blend: .4 }); for (const p of P) { if (typeof p === 'function') { const u = G.cam.shot; await p(s, G, L); if (G.cam.shot !== u) corte = 1; continue; } await s.say(p[0], p[1], { a: p[2], shot: { blend: corte ? 0 : blend } }); blend = .35; corte = 0; } }), antes = G.after;
  G.after = antes ? () => { antes(); G.after = charla; } : charla;
}
hito.quedan = (G, id) => (SIESTAS[EN(id)] || []).filter(q => q[0] !== id && !G.save.siestas[q[0]]).length;

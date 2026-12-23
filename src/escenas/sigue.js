// Al continuar una partida: él lo estaba intentando otra vez. Y Gavi, que se acuerda de por dónde iban, lo levanta.
import { nahu as AN } from '../chars/nahu.js'; import { gavi as AG } from '../chars/gavi.js'; import { letras } from '../letras.js'; import { v3, clamp, sin, cos, PI, ease } from '../math.js';
const llevamos = n => n === 0 ? 'Que no llevamos *ni una*.' : n === 1 ? 'Que solo llevamos *una*.' : `Que solo llevamos *${letras(n, 1)}*.`;
export async function sigue(s, G, abre) {
  const p = G.pl, d = p.d, L = G.lvl, y = p.yaw, c = p.p.slice(), F = [sin(y), 0, cos(y)], X = [cos(y), 0, -sin(y)], en = (x, h, z) => { const q = [c[0] + X[0] * x + F[0] * z, 0, c[2] + X[2] * x + F[2] * z]; q[1] = L.ground(q[0], q[2], c[1] + 2.5) + h; return q; };
  const n = G.count(), ov = 5 - (L.sheepGot?.size ?? 5), v = G.flag('sigue') || 0, di = (w, t, e, o = {}) => { s.last = null; return s.say(w, t, { a: null, e, auto: .55, ...o }); }; // nadie se levanta a escuchar G.flag('sigue', v + 1);
  p.st = 'lock'; d.n.a.so = 1; d.n.play(AN.tumbado, { fade: 0 }); d.n.mood({ mood: 'sleep' }); const gp = en(-1.25, 0, .55); d.free = { p: gp.slice(), yaw: y - .9 }; d.g.play(AG.t_neutral || AG.perch, { fade: 0 });
  s.corte(t => { const k = ease.io(clamp(t / 6)); return { eye: v3.lerp(en(-2.7, 1.55, 3.9), en(-2.0, 1.15, 2.9), k), at: en(.05, .60, .2), fov: .74 }; }); const ojo = () => { d.n.mood({ lid: .55, lx: -.9, ly: .3 }); d.n.sq.kick(1.2); };
  try {
    await abre(); await s.wait(.35);
    if (G.flag('fin')) { G.fx.zz(d.n.at('head', [0, .4, .2]), 2, .35); await di('gavi', 'Cinco minutos *más*.', { mood: 'happy' }); await s.wait(.6); ojo(); await di('nahu', 'He soñado con *esto*.', { mood: 'happy' }); }
    else switch (ov > 0 && v % 4 === 3 ? 'ovejas' : v % 4) {
      case 0: await di('gavi', '¿*Ya*?', { lid: .3 }); await s.wait(.4); ojo(); await di('nahu', '…No.', { lid: .55, lx: -.9 }); await di('gavi', `Pues *arriba*. ${llevamos(n)}`, { ang: .2 }); break;
      case 1: ojo(); await di('nahu', 'Se me ha dormido un *pie*.', { lid: .5, lx: -.9 }); await s.wait(.25); await di('gavi', 'Por algo se *empieza*.', { lid: .5 }); break;
      case 'ovejas': await di('gavi', 'Prueba a contar *ovejas*.', { lid: .3 }); await s.wait(.3); ojo(); await di('nahu', ov === 5 ? 'Se han ido *todas*.' : ov === 1 ? 'Falta *una*.' : `Faltan *${letras(ov)}*.`, { lid: .55, lx: -.9 }); await di('gavi', '…Ahí me has *pillado*.', { lid: .5 }); break;
      default: ojo(); await di('nahu', '¿Qué hora *es*?', { lid: .5, lx: -.9 }); await s.wait(.7); await di('nahu', '…*Ya*.', { lid: .8 }); }
    // en pie, de un brinco, y el otro a la espalda
    d.n.a.so = 0; d.n.mood({}); d.n.play(AN.t_surprise, { fade: .10, restart: true }); d.n.sq.kick(5); G.snd.play('salto', { p: c, v: .6 }); G.fx.polvo(c, 5, { s: .2, sp: 1.4 }); await s.tween(.32, k => { p.p[1] = c[1] + sin(k * PI) * .5; }, x => x); p.p[1] = c[1]; d.n.sq.kick(-5); d.n.play(AN.idle, { fade: .2 }); d.g.play(AG.flap, { fade: .06 }); const a = d.free.p.slice(); await s.tween(.32, k => { d.free.p = v3.lerp(a, en(0, 1.25, -.25), k); d.free.p[1] += sin(k * PI) * .5; }); G.snd.play('ala', { p: c, v: .6 });
  } finally { p.p = c.slice(); d.n.a.so = 0; d.n.mood({}); d.g.mood({}); d.free = null; d.to('back', .12); d.play('idle', 'perch', { fade: .15 }); }
}

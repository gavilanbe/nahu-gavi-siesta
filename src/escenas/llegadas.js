// La primera vez que se pisa cada mundo. El cuento ya ha dicho qué es; aquí Nahu intenta echarse, y se ve quién no le deja.
import { Brazo } from '../ents/octavio.js'; import { Silaba } from '../ents/tenor.js'; import { Actor } from '../actor.js'; import { nahu as AN } from '../chars/nahu.js'; import { gavi as AG } from '../chars/gavi.js'; import { v3, clamp, lerp, sin, cos, PI, ease, smooth, Spring } from '../math.js';
const decir = s => (w, t, a, o = {}) => s.say(w, t, { a, shot: { blend: .35 }, ...o });
const bota = async (s, G, h, T) => { const p = G.pl, y = p.p[1]; G.snd.play('muelle', { p: p.p, v: .45, r: 1.25 - h * .4 }); p.d.n.sq.kick(3); await s.tween(T, k => { p.p[1] = y + sin(k * PI) * h; }, x => x); p.p[1] = y; p.d.n.sq.kick(-6); G.fx.dust(p.p, 4, .2, [.8, 1.1, .5]); };
// ---- la huerta: el suelo es colchón. Pero detrás de la puerta hay uno que canta
class Grito extends Silaba { update(dt) { this.t += dt; this.t0 = (this.t0 || 0) + dt; this.sc = Math.min(1, this.sc + dt * 7); this.v[1] -= 7 * dt; this.p = v3.mad(this.p, this.v, dt); this.rot = sin(this.t * 5 + this.i) * .25; if (this.t0 > 1.35) this.pum(); } hit() { return false; } }
export async function huerta(s, L, G) {
  const p = G.pl, D = decir(s), P = L.puertaG; s.shot('nahu', { blend: 1.1, k: 1.22 }); await s.wait(.95); p.d.play('t_happy', 't_surprise', { fade: .1, restart: true }); await bota(s, G, .30, .40); await bota(s, G, .62, .58); await s.wait(.1);
  await s.say('nahu', 'Qué *blandito*.', { a: 'happy' }); await D('gavi', 'Céntrate. Aquí han caído *diez siestas*.', 'point'); await D('nahu', '¿Y si me tumbo y espero a que *vengan*?', 'sleepy');
  // ¡kikirikí!
  const q = P.P([0, 5.6, -2.5]), canta = r => { G.snd.play('kikiriki', { v: .9, r }); G.cam.shake(.16, .7); }; canta(.80); p.d.play('t_surprise', 't_surprise', { fade: .05, restart: true }); p.d.n.mood({ mood: 'tiny' }); p.d.g.mood({ mood: 'tiny' }); p.d.n.sq.kick(6); p.d.g.sq.kick(7); G.fx.feathers(p.d.g.at('body', [0, .2, 0]), 5); await s.wait(.75);
  P.a.mood({ mood: 'tiny', lid: 0 }); s.corte(P.P([4.4, 2.6, 14.6]), P.P([.9, 5.5, 0]), .82); for (const [i, c] of ['KI', 'KI', 'RI', 'KÍ'].entries()) { L.add(new Grito([q[0] + (i - 1.5) * .5, q[1], q[2]], { ch: c, i, v: [(i - 1.5) * 1.9, 6.0 + (i % 2) * .7, 2.6], big: 1.5 + (i === 3) * .7 })); P.a.sq.kick(i === 3 ? 3 : 1.4); P.a.int.respingo(i === 3 ? 1.6 : .8); G.fx.ringDust(P.P([0, .1, .9]), 5, .8, 3, .3); await s.wait(.17); } await s.wait(1.0);
  await s.say(P, 'Y así desde las *cuatro*.', { a: 'facepalm', shot: { a: .34, blend: .45 } }); await D('gavi', 'Ahí tienes tu *respuesta*.', 'shrug');
  if (L.pausa.modo === 'galope' && !G.flag('oye.galope')) { const u = L.pausa.up0, y = L.pausa.yaw0; s.corte([u[0] + sin(y) * 6.4 + cos(y) * 2.0, u[1] + 1.6, u[2] + cos(y) * 6.4 - sin(y) * 2.0], [u[0], u[1] + 1.75, u[2]], .60); await s.wait(1.5); await D('nahu', '¿Ese no es don *Pausa*?', 'think', { shot: { blend: 0 } }); await D('gavi', 'No puede *ser*. Lo hemos dejado *atrás*.', 'surprise'); }
}
// ---- la cala: esta vez sí se tumba. Y lo que sale de la arena trae despertador
class Palpo extends Brazo {
  init() { this.a = new Actor(this.G.gl, 'brazo'); this.a.anim = r => this.huesos(r); this.st = 'mece'; this.fa = 1; this.ring = 0; this.dor = false; this.bot = new Spring(0, 260, 9); this.lad = 0; this.sr = 0; this.hy = -13; this.q = [.8, 11.6, -.9, .1, 5, 4]; }
  update(dt) { this.t += dt; this.bot.step(dt); this.a.update(dt); this.a.place([this.p[0], this.p[1] + this.hy * this.e, this.p[2]], this.yaw, this.e); }
  draw() { this.a.draw(); }
}
export async function cala(s, L, G) {
  const p = G.pl, d = p.d, D = decir(s); s.shot('nahu', { blend: 1.1 }); await s.wait(.95);
  await D('nahu', 'Tiene *tumbonas*, Gavi.', 'happy'); await D('gavi', 'Tiene *diez siestas*, Nahu.', 'point'); await D('nahu', 'Once, con la que me voy a echar yo.', 'sleepy');
  // se deja caer donde está
  const c = p.p.slice(), y = p.yaw, F = [sin(y), 0, cos(y)], X = [cos(y), 0, -sin(y)], en = (x, h, z) => { const q = [c[0] + X[0] * x + F[0] * z, 0, c[2] + X[2] * x + F[2] * z]; q[1] = L.ground(q[0], q[2], c[1] + 3) + h; return q; };
  let Z = .55, z = .72; s.corte(() => { z += (Z - z) * .045; return { eye: v3.lerp(en(-1.7, 1.05, 2.5), en(-3.7, 2.0, 5.1), z), at: v3.lerp(en(.15, .62, .25), en(.55, 1.45, -.1), z), fov: .80 }; }); const gp = en(-1.35, 0, .55), g0 = en(0, 1.5, 0); d.free = { p: g0.slice(), yaw: y - .9 }; d.g.play(AG.flap, { fade: .1 }); s.tween(.45, k => { d.free.p = v3.lerp(g0, gp, k); d.free.p[1] += sin(k * PI) * .5; }).then(() => { d.g.play(AG.t_facepalm, { fade: .15 }); d.g.sq.kick(-3); }).catch(() => { });
  await s.tween(.30, k => { p.p[1] = c[1] + sin(k * PI) * .45; }, x => x); d.n.a.so = 0; d.n.play(AN.tumbado, { fade: .08 }); p.p[1] = c[1]; d.n.sq.kick(-8); G.snd.play('almohadon', { p: c, v: .9 }); G.fx.dust(c, 10, .3, [1.25, 1.12, .82]); await s.wait(.35); Z = 0; d.n.mood({ mood: 'sleep' }); await s.tween(.6, k => { d.n.a.so = k; }); G.snd.play('suspiro', { v: .6, r: .9 }); G.fx.zz(d.n.at('head', [0, .4, .2]), 2, .35); await s.wait(.5);
  // la arena se mueve
  Z = 1; const b = en(2.9, 0, -1.2), a = L.add(new Palpo(b, { e: .28 })), oj = en(.62, 0, .72), oreja = Math.atan2(oj[0] - b[0], oj[2] - b[2]); a.yaw = oreja; const arena = n => { G.fx.dust(b, n, .34, [1.25, 1.12, .82]); G.fx.ringDust(b, n, .4, 2, .22); }; for (let i = 0; i < 3; i++) { arena(4); G.snd.play('paso_arena', { p: b, v: .6, r: .6 }); await s.wait(.16); } G.snd.play('goma', { p: b, v: .6, r: .7 }); arena(12);
  await s.tween(1.0, k => { a.hy = lerp(-13, 0, k); a.lad = sin(k * PI * 2) * .5; if (Math.random() < .3) arena(1); }); d.g.play(AG.t_surprise, { fade: .06 }); d.g.mood({ mood: 'tiny' }); d.g.sq.kick(5); await s.wait(.35);
  // mira a uno, mira al otro… y se acerca a la oreja
  Z = .12; const q0 = a.q.slice(), q1 = [Math.hypot(oj[0] - b[0], oj[2] - b[2]) / .28 - .9, 3.3, PI * .52, .22, 6.6, 3.2]; await s.tween(.95, k => { a.q = q0.map((v, i) => lerp(v, q1[i], k)); a.lad = sin(k * PI) * .4; }); await s.wait(.5);
  Z = .9; z = .42; const riing = s.tick(() => { a.ring = 1; if ((a.oz = (a.oz || 0) - 1 / 60) < 0) { a.oz = .16; G.fx.add({ p: a.a.at('reloj', [0, .6, 0]), v: [0, 0, 0], life: .4, s0: .3, s1: 1.5, a0: .8, l: 'wave', c: [2, 1.6, .6], k: 5, rot: Math.random() * 6 }); } }); G.snd.play('alarma', { v: .9 }); G.cam.shake(.14, .9); G.stop(.04); d.n.a.so = 0; d.n.play(AN.t_surprise, { fade: .04, restart: true }); d.n.mood({ mood: 'tiny' }); d.n.sq.kick(9); d.g.play(AG.flap, { fade: .05 }); G.fx.feathers(d.free.p, 5); await s.tween(.72, k => { p.p[1] = c[1] + sin(k * PI) * 1.7; d.free.p[1] = gp[1] + sin(k * PI) * .8; }, x => x); d.n.sq.kick(-6); G.fx.dust(c, 6, .24, [1.25, 1.12, .82]); d.g.play(AG.t_surprise, { fade: .1 }); s.untick(riing); a.ring = 0; a.bot.x = 1;
  // «ni hablar», y adentro
  await s.tween(.7, k => { a.q = q1.map((v, i) => lerp(v, q0[i], ease.out(k))); a.lad = sin(k * PI * 4) * 1.1; }, x => x); G.snd.play('goma', { p: b, v: .6, r: 1.2 }); await s.tween(.32, k => { a.hy = lerp(0, -13, k * k); }, x => x); a.gone = true; arena(14); G.snd.play('tapon', { p: b, v: .8 }); G.cam.shake(.08, .2); await s.wait(.55);
  d.free = null; d.to('cabeza', .15); await D('gavi', 'Eso llevaba un *reloj*.', 'surprise', { shot: { blend: 0 } }); await D('nahu', 'Y *ventosas*.', 'think');
  if (L.pausa.modo === 'molinete' && !G.flag('oye.molinete')) { const u = L.pausa.up0, y = Math.atan2(c[0] - u[0], c[2] - u[2]); s.corte([u[0] + sin(y + .4) * 7.4, u[1] + 2.4, u[2] + cos(y + .4) * 7.4], [u[0], u[1] + .7, u[2]], .58); await s.wait(1.4); await D('nahu', 'Mira quién *veranea*.', 'happy', { shot: { blend: 0 } }); await D('gavi', 'Yo ya no *pregunto*.', 'facepalm'); }
}
void smooth; void cos;

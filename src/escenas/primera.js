// La primera vez que se coge algo, ese algo se presenta. Cada cosa según es: la zeta se planta contra los dientes y acaba
// dormida; la galleta negocia el mordisco; las gafas se las prueba quien no tiene orejas; la oveja pasa lista.
import { Npc } from '../ents/gente.js'; import { v3, m4, sin, cos, clamp, lerp, wrap, abs, PI, TAU, ease } from '../math.js'; import { gavi as AG } from '../chars/gavi.js'; import '../chars/vivos.js';
const R0 = Math.random;
// hacia dónde mirar para que delante quede despejado: el lado más libre, y entre los libres el más cercano a la cámara
export function claro(G, p, mira = G.cam.yaw + PI, D = 5) {
  const ray = (v, l) => { const h = G.col.ray([p[0], p[1] + 1.25, p[2]], v3.norm(v), l); return h ? h.d / l : 1; }; let b = mira, bs = -9;
  for (let i = 0; i < 12; i++) { const a = mira + i * PI / 6, q = ray([sin(a + .5), .10, cos(a + .5)], D) * 2 + ray([sin(a - .5), .10, cos(a - .5)], D) + ray([sin(a), .05, cos(a)], 2.4) - abs(wrap(a - mira)) * .22; if (q > bs + .001) { bs = q; b = a; } } return b;
}
// una cosa viva: flota donde se le diga y se balancea un poco
class Cosa extends Npc {
  think(dt) { this.ft = (this.ft || 0) + dt; const q = this.en?.(this.ft); if (q) { this.p = q.p || q; if (q.s !== undefined) this.s = q.s; if (q.rz !== undefined) this.rz = q.rz; if (q.rx !== undefined) this.rx = q.rx; } }
  get voz() { return this.o.voice || this.m; }
}
const migas = (G, p, F, n = 12) => { for (let i = 0; i < n; i++) G.fx.add({ p: [p[0] + (R0() - .5) * .16, p[1] + (R0() - .5) * .14, p[2] + (R0() - .5) * .16], v: [F[0] * 1.2 + (R0() - .5) * 2.6, 1 + R0() * 2.2, F[2] * 1.2 + (R0() - .5) * 2.6], g: -13, life: .7, s0: .035 + R0() * .04, s1: .02, a1: .6, l: 'polvo', c: i % 3 ? [1.25, .86, .42] : [.42, .22, .14], vr: 6 }); };
// base de todas: quietos, encarados al lado libre, con la cámara de medio lado. lado: de qué lado se mira
function planta(s, G, { lado = 1, a = .95, d = 2.7, h = 1.62, at = .62, fov = .66, up = 1.42, blend = .34 } = {}) {
  const pl = G.pl, yaw = claro(G, pl.p), F = [sin(yaw), 0, cos(yaw)], X = [cos(yaw), 0, -sin(yaw)], gy = pl.p[1]; pl.st = 'lock'; pl.v = [0, 0, 0]; pl.face = true; const c = { yaw, F, X, gy, P: (f, y, x = 0) => [pl.p[0] + F[0] * f + X[0] * x, gy + y, pl.p[2] + F[2] * f + X[2] * x] };
  const o = c.P(at, up), E = q => [pl.p[0] + F[0] * at + sin(yaw + a * q) * d, gy + h, pl.p[2] + F[2] * at + cos(yaw + a * q) * d]; const e = s.clear(o, E(lado), E(-lado)); c.lado = Math.sign((e[0] - o[0]) * X[0] + (e[2] - o[2]) * X[2]) || 1; let t = 0; const u = v3.sub(e, o); s.tick(dt => { t += dt; }); c.cam = (b = blend) => s.camF(() => ({ eye: v3.mad(o, u, 1 - .07 * clamp(t / 6)), at: o, fov }), b); c.cam(); s.turn(yaw, 16).catch(() => { }); return c;
}
export const PRIMERA = {
  zeta(G, e) {
    G.play(async s => {
      const pl = G.pl, d = pl.d, L = G.lvl, k0 = e.p.slice(); e.off = true; d.to('cabeza', .18); G.snd.jingle('zeta1'); const c = planta(s, G, { d: 2.75, at: .58, up: 1.50, h: 1.58 }), boca = c.P(.92, 1.02); let t = 0, forma = 0;
      // se la va a tragar como todas: la boca abierta del bostezo, y la zeta para dentro
      d.n.play((r, tt) => { const k = ease.back(clamp(tt / .32)); r.r('chest', -.20 * k); r.r('head', -.28 * k); r.r('jaw', 1.0 * k); r.s('jaw', 1 + .1 * k); for (const q of ['L', 'R']) { r.r('arm' + q, -.5 * k, 0, (q === 'L' ? .5 : -.5) * k); r.r('fore' + q, -.5 * k); } r.r('head', 0, 0, sin(tt * 11) * .02); }, { fade: .1, restart: true }); d.n.mood({ lid: .75 }); G.snd.play('inspira', { v: .9 });
      const z = L.add(new Cosa(k0, { m: 'zviva', yaw: c.yaw + PI - c.lado * 1.30, s: .24, r: 0, solid: false, top: ['alta', [0, .52, 0]], seam: [1.1, .6, 1.9], rate: 1.05, look: 0, cam0: { a: c.lado * -.55, min: 1.35 } })); z.turn = 0; z.a.mood({ mood: 'shut' }); z.set('sleep', { fade: 0 }); z.en = f => { const k = ease.io(clamp(f / .42)), q = v3.lerp(k0, boca, k); q[1] += sin(k * PI) * .25; return { p: q, s: lerp(.24, .40, k), rz: sin(f * 30) * .16 * (1 - k) }; }; await s.wait(.42);
      // ¡quieto!: se despierta, crece y se planta
      forma = 1; z.set('frena', { restart: true }); z.a.mood({ mood: 'tiny' }); z.a.sq.x = .55; z.a.sq.kick(7); G.stop(.08); G.snd.play('pum', { v: .8, r: 1.4 }); G.snd.play('goma', { v: .8 }); G.fx.polvo(z.p, 6, { s: .14, sp: 1.6 }); d.n.mood({ mood: 'tiny' }); d.g.sq.kick(4); const t0 = z.ft; z.en = f => { const k = ease.back(clamp((f - t0) / .16)); return { p: [boca[0], boca[1] + sin(f * 2.4) * .02, boca[2]], s: lerp(.40, .62, k), rz: 0 }; }; await s.wait(.42);
      const D = (w, x, a, o = {}) => s.say(w, x, { a, ...o }), Z = (x, a, o) => D(z, x, a, { low: 2, ...o }); s.shot(z, { blend: .22 }); await Z('¡*Quieto*! ¿Azí? ¿Zin *mazticar*?', 'angry');
      d.play('idle', null, { fade: .16 }); await D('nahu', 'Perdón. Creía que eras un *bostezo*.', 'surprise', { shot: { blend: .3 } });
      s.shot(z, { blend: .3 }); await Z('Zoy una *zeta*. {shrug}Me zoltó un zeñor, de un *ronquido*.', 'neutral'); await D('gavi', '¿Y para qué *sirves*?', 'think', { shot: { blend: .3 } });
      s.shot(z, { blend: .3 }); await Z('Para dar *zueño*. {point}Hay puertaz que, zi no zomoz *muchaz*, no *boztezan*.', 'happy'); await D('nahu', '¿Y no te importa que te… *trague*?', 'think', { shot: { blend: .3 } });
      // se queda frita a media frase; y eso se pega
      s.shot(z, { blend: .3 }); await Z('Ez que ezo ez… {sleepy}lo ~*mío*~…', 'think', { e: { lid: .5 } }); z.set('sleep'); z.mood0 = { mood: 'sleep' }; z.a.mood(z.mood0); G.snd.play('ronquido', { r: 1.9, v: .7 }); G.fx.zz(z.head(), 1, .30); d.free = null; c.cam(.3); await s.wait(.55);
      d.play('yawn', null, { fade: .16, restart: true }); d.n.mood({ mood: 'shut' }); G.snd.play('bostezo', { v: 1 }); await s.wait(.62); const p0 = z.p.slice(), t1 = z.ft; z.en = f => { const k = clamp((f - t1) / .34), m = d.n.at('head', [0, .04, .16]), q = v3.lerp(p0, m, k * k); return { p: q, s: lerp(.62, .10, k * k), rz: k * k * 5 }; }; await s.wait(.34); z.gone = true; pl.traga(); G.snd.play('zeta', { n: 0 }); G.save.zetas[L.name].push(e.i); e.gone = true; G.store(); pl.idle = 0; G.ui.show('zetas'); await s.wait(.55);
      // …a los dos
      d.play('idle', null, { fade: .2 }); d.n.mood({}); d.g.mood({ mood: 'shut' }); let b = 0; const tk = s.tick(dt => { b += dt; d.g.talk = Math.max(d.g.talk, sin(clamp(b / .75) * PI) * 1.1); }); G.snd.play('bostezo', { r: 1.75, v: .7 }); s.shot('gavi', { blend: .3 }); await s.wait(.80); s.untick(tk); await D('nahu', 'Has *bostezado*.', 'happy', { shot: { blend: .3 } }); await D('gavi', '¿Yo? {angry}*No*.', 'surprise', { shot: { blend: .3 } }); void forma; void t;
      L.def.onZeta?.(L, G.zetas());
    }, { bars: 1, blend: .5, mode: 'get' });
  },
  galleta(G, e) {
    G.play(async s => {
      const pl = G.pl, d = pl.d, L = G.lvl; e.off = true; d.to('cabeza', .18); G.snd.jingle('galleta1'); const c = planta(s, G, { d: 2.5, at: .34, up: 1.44, h: 1.55, a: .80 }), mano = () => m4.pt(d.n.mat, d.n.rig.at('chest', [0, .19, .60])); d.play('hug', null, { fade: .1 }); d.n.mood({ mood: 'happy' });
      const g = L.add(new Cosa(e.p, { m: 'galletona', yaw: c.yaw + PI, s: .34, r: 0, solid: false, top: ['body', [0, .95, 0]], seam: [1.6, .9, .35], rate: .95, look: 0, cam0: { a: c.lado * -.5, min: 1.25 } })); g.turn = 0; const p0 = e.p.slice(); g.a.mood({ mood: 'shut' }); g.set('sleep', { fade: 0 }); g.en = f => { const k = ease.out(clamp(f / .26)), m = mano(); return { p: v3.lerp(p0, m, k) }; }; await s.wait(.62);
      // la boca se abre… y ella los ojos
      d.n.mood({ lid: .2, ly: -.4 }); let ab = 0; const tk = s.tick(() => { d.n.talk = Math.max(d.n.talk, ab); }); await s.tween(.30, k => { ab = k; }); s.shot(g, { blend: 0 }); await s.wait(.42); g.a.mood({ mood: 'tiny' }); g.a.sq.x = .7; g.a.sq.kick(5); g.set('t_surprise'); G.snd.play('pum', { v: .6, r: 1.7 }); d.g.sq.kick(3); await s.wait(.36);
      const D = (w, x, a, o = {}) => s.say(w, x, { a, shot: { blend: .3 }, ...o }); await D(g, '¿Me vas a *comer*?', 'surprise'); s.untick(tk); await D('nahu', 'Un *poco*.', 'happy'); await D(g, '…Vale. {angry}Pero sin *mojar*.', 'think');
      // el mordisco
      c.cam(.25); d.play('hug', null, { fade: .12 }); d.n.mood({ mood: 'happy' }); await s.wait(.22); const ex = d.n.extra; let mo = 0; d.n.extra = (r, dt, f) => { ex?.(r, dt, f); r.r('head', .34 * mo); r.r('chest', .10 * mo); r.r('jaw', .8 * Math.max(0, sin(mo * PI))); }; await s.tween(.16, k => { mo = k; }, x => x * x); g.keep = { mord: 1 }; g.set('t_surprise', { fade: 0 }); g.a.mood({ mood: 'tiny' }); g.a.sq.x = .72; G.stop(.06); G.snd.play('galleta', { r: .9 }); G.snd.play('crujido', { v: .5, r: 1.3 }); migas(G, g.a.at('trozo', [0, 0, .1]), c.F, 16); s.tween(.22, k => { mo = 1 - k; }).then(() => { d.n.extra = ex; }).catch(() => { d.n.extra = ex; }); pl.munch = .62; await s.wait(.75);
      await D(g, '¿Y *qué tal*?', 'think'); await D('nahu', 'Muy *rica*.', 'happy'); g.mood0 = { mood: 'happy' }; await D(g, 'Lo *sabía*.', 'happy');
      c.cam(.25); d.play('hug', null, { fade: .12 }); d.n.mood({ mood: 'happy' }); const q0 = g.p.slice(), t1 = g.ft; g.en = f => { const k = clamp((f - t1) / .24); return { p: v3.lerp(q0, d.n.at('head', [0, .02, .24]), k), s: lerp(.34, .05, k * k), rz: k * 2 }; }; await s.wait(.24); g.gone = true; e.gone = true; pl.munch = .62; pl.hp = Math.min(pl.hpMax, pl.hp + 1); G.snd.play('galleta', {}); migas(G, d.n.at('head', [0, .02, .30]), c.F, 10); G.ui.show('hp'); await s.wait(.7);
    }, { bars: 1, blend: .5, mode: 'get' });
  },
  // n: cuántas gafas van ya
  gafas(G, e, n, otra) {
    G.play(async s => {
      const pl = G.pl, d = pl.d, L = G.lvl, tint = e.c, gl = G.gl; e.off = true; d.to('cabeza', .18); if (n === 1) G.snd.jingle('gafas1'); else G.snd.jingle('bien'); const c = planta(s, G, n === 1 ? { d: 1.95, at: .1, up: 2.18, h: 2.22, a: .42, fov: .60 } : { d: n === 3 ? 3.0 : 2.7, at: .1, up: n === 3 ? 1.72 : 1.58, h: 1.66, a: .42, fov: .64 });
      // unas gafas que vuelan a una cara y se quedan: cae es lo que han resbalado
      const pon = (cara, col, p0) => { const q = { t: 0, cae: 0, p: p0, G, r: 1, update(dt) { q.t += dt; }, draw() { const M = cara === 'gavi' ? m4.mul(d.g.world('head'), m4.trs([0, .098 - q.cae * .17, .135 + q.cae * .07], [q.cae * .5, 0, sin(q.cae * 9) * .05], .42)) : m4.mul(d.n.world('head'), m4.trs([0, .262, .385], [-.05, 0, 0], .84)), k = ease.io(clamp(q.t / .34)); if (k >= 1) return gl.draw(G.mesh('gafas'), M, { lit: true, tri: 3, tint: col, bones: G.rigOf('gafas').out }); const b = m4.pt(M, [0, 0, 0]), p = v3.lerp(p0, b, k); p[1] += sin(k * PI) * .5; gl.draw(G.mesh('gafas'), m4.trs(p, [k * TAU, c.yaw, 0], lerp(1.25, cara === 'gavi' ? .42 : .84, k)), { lit: true, tri: 3, tint: col, bones: G.rigOf('gafas').out }); } }; L.ents.push(q); G.snd.play('zas', { v: .7 }); return q; };
      const D = (w, x, a, o = {}) => s.say(w, x, { a, ...o }), p0 = e.p.slice();
      if (n === 1) { const q = pon('gavi', tint, p0); await s.wait(.36); G.snd.play('posa'); d.g.sq.kick(4); d.g.play(AG.t_happy, { fade: .1 }); await s.wait(.5); await D('gavi', '¿Qué *tal*?', 'happy'); await D('nahu', 'No se te ven los *ojos*.', 'think', { shot: { blend: .3 } }); c.cam(.3); await D('gavi', 'Esa es la *idea*.', 'happy'); G.snd.play('cremallera', { v: .3, r: 1.7 }); await s.tween(.7, k => { q.cae = k; }, x => x * x); d.g.mood({ lid: .4, ly: .8 }); await s.wait(.30); q.gone = true; G.snd.play('posa', { r: 1.3 }); d.g.sq.kick(-3); await D('gavi', '…Me faltan *orejas*.', 'facepalm'); }
      else if (n === 2) { const q = pon('nahu', tint, p0); await s.wait(.36); G.snd.play('posa'); d.n.sq.kick(4); await s.wait(.3); await D('nahu', 'Con esto se duerme y no se *nota*.', 'happy'); d.play('t_sleepy', null, { fade: .2 }); d.n.mood({ mood: 'sleep' }); G.snd.play('ronquido'); G.fx.zz(d.n.at('head', [.1, .3, .3]), 2, .32); await s.wait(.9); await D('gavi', 'Se nota *un poco*.', 'facepalm', { e: { mood: '' } }); q.gone = true; G.snd.play('posa', { r: 1.3 }); }
      else { const a = pon('gavi', otra || tint, p0); await s.wait(.16); const b = pon('nahu', tint, p0); await s.wait(.42); G.snd.play('posa'); d.play('t_happy', 't_happy', { fade: .1 }); await D('gavi', 'Y con estas, *tres*.', 'happy'); await D('nahu', '¿Nos las *quedamos*?', 'happy'); await D('gavi', 'No son *nuestras*.', 'think'); G.snd.jingle('gafas1'); d.play('t_happy', 't_happy', { fade: .1 }); await s.wait(1.1); await D('gavi', '…Un *ratito*.', 'happy'); await s.wait(.7); a.gone = b.gone = true; G.snd.play('posa', { r: 1.3 }); }
      e.gone = true;
    }, { bars: 1, blend: .5, mode: 'get' });
  },
};
void cos;

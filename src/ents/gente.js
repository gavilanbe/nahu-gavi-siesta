// Personajes: miran al dúo cuando se acerca, hablan con su voz y cada gesto tiene su cara.
import { Ent, near } from './cosas.js'; import { Actor } from '../actor.js'; import { animOf } from '../chars/gente.js'; import { FACE } from '../scene.js'; import { v3, m4, clamp, lerp, damp, dampA, wrap, sin, cos, PI, abs } from '../math.js';
const TOP = { ojeriza: ['head', [0, .75, .1]], pausa: ['head', [0, .48, .1]], nana: ['head', [0, .72, 0]], oveja: ['head', [0, .42, 0]], abuelo: ['root', [0, 21, -56]], sol: ['body', [0, 5, 5]], despertaton: ['body', [0, .85, 0]], gallito: ['head', [0, .4, 0]], moka: ['top', [0, .9, 0]], trompetijo: ['head', [0, .3, 0]] };
const RATE = { pausa: .30, ojeriza: 1.1, nana: .72, abuelo: .5, oveja: 1, sol: .7 }, SEAM = { ojeriza: [1.0, .5, 1.5], pausa: [.9, .6, .3], nana: [.4, 1.2, .5], abuelo: [.9, .7, .6], oveja: [1.1, 1.0, 1.2], sol: [1.9, 1.1, .3] };
export class Npc extends Ent {
  init() { this.a = new Actor(this.G.gl, this.m); this.yaw0 = this.yaw_ = this.o.yaw || 0; if (Object.hasOwn(this, 'yaw')) delete this.yaw; this.s = this.o.s || 1; this.r = this.o.r ?? .6; this.h = this.o.h || 1.6; this.solid = this.o.solid ?? this.r > 0; this.rate = this.o.rate || RATE[this.m] || 1; this.seam = this.o.seam || SEAM[this.m]; this.ur = this.o.ur || 2.4; this.sr = this.o.sr ?? (this.r > 0 ? this.r * 1.25 : 0); this.base = this.o.base || 'idle'; this.mood0 = this.o.mood || {}; this.set(this.base); this.a.mood(this.mood0); this.hy = 0; this.look = this.o.look ?? 1; this.arg = this.a.a; if (this.m === 'abuelo') this.sr = 0; }
  set(k, o = {}) { this.k = k; this.a.play(animOf(this.m, k), { fade: .18, restart: true, ...o }); Object.assign(this.a.a, this.keep || {}); return this; }
  yaw() { return this.yaw_; }
  head() { const [b, o] = this.o.top || TOP[this.m] || ['root', [0, 1.6, 0]]; return this.a.at(b, o); }
  voice(c, q) { this.G.snd.voice(this.o.voice || this.m, c, q); this.a.talk = .85; this.a.a.talk = 1; }
  act(g, o = {}) { this.busy = true; const F = FACE[g] || {}; this.a.mood({ ...this.mood0, ...F, ...(o.e || {}) }); if (g) this.set('t_' + g); }
  listen() { this.set(this.base); this.a.mood(this.mood0); } hush() { } quiet() { this.busy = false; this.set(this.base); this.a.mood(this.mood0); }
  update(dt) {
    this.t += dt; const G = this.G, p = G.pl.p; this.think?.(dt); const d = v3.distXZ(p, this.p); let hy = 0; if (this.look && d < 9 && this.k !== 'sleep') { hy = clamp(wrap(Math.atan2(p[0] - this.p[0], p[2] - this.p[2]) - this.yaw_), -1.1, 1.1); if (abs(wrap(Math.atan2(p[0] - this.p[0], p[2] - this.p[2]) - this.yaw_)) > 2.3) hy = 0; } this.hy = damp(this.hy, hy, 5, dt); const A = this.a.a; A.hy = this.hy; if (this.keep) Object.assign(A, this.keep); if (A.talk) A.talk = Math.max(0, A.talk - dt * 6); if (this.turn) { const a = Math.atan2(p[0] - this.p[0], p[2] - this.p[2]); if (d < 6 || this.busy) this.yaw_ = dampA(this.yaw_, a, 4, dt); else this.yaw_ = dampA(this.yaw_, this.yaw0, 2, dt); }
    this.a.update(dt, this.ph ?? null); const br = this.bob ? sin(this.t * this.bob) * .05 : 0; this.a.place([this.p[0], this.p[1] + br, this.p[2]], this.yaw_, this.s, this.rx || 0, this.rz || 0); }
  get use() { return this.talk && !this.mute ? () => this.G.play(s => this.talk(s, this)) : null; }
  useAt() { return this.head(); }
  draw() { this.a.draw(this.o.draw); this.after?.(); } drawFx(gl, fx) { this.fxd?.(gl, fx); }
}
// número cosido en el lomo de las ovejas
export function stamp(G, e, n, off, s = .3) { const B = G.fx.cu, ui = G.ui, f = 't', a = e.a, pv = a.rig.M.piv[a.rig.idx.body]; for (const sd of [1, -1]) { const g = G.ui.glyph(String(n), f); if (!g) return; const w = s * g.w / 32, h = s, P = (x, y) => a.at('body', [off[0] * sd - pv[0], off[1] + y - pv[1], off[2] - x * sd - pv[2]]); const c = [2, 1.75, 1.1]; B.quad(P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), c, 1, g.l, g.uv); } }

// Lo que crece de escupir pipas. El girasolín brota donde cae una, se queda dormido de pie y, al pasar, devuelve dos. El vilano está para soplarlo.
import { Ent, near } from './cosas.js'; import { Actor } from '../actor.js'; import { sabe } from '../poderes.js'; import { v3, m4, clamp, lerp, sin, cos, PI, TAU, Spring, ease, noise2, smooth } from '../math.js'; import { TILE } from '../tiles.js';
const R = Math.random, rr = (a, b) => a + R() * (b - a), TOPE = 14;
// una pipa que va de un sitio a un pico
export function alPico(G, de, n = 1, fin) { for (let i = 0; i < n; i++) { const q = { p: de.slice(), t: -i * .09, G, L: G.lvl, update(dt) { q.t += dt; const h = G.pl.d.g.at('head', [0, 0, .2]), k = clamp(q.t / .36), e = k * k * (3 - 2 * k); q.p = v3.lerp(de, h, e); q.p[1] += sin(k * PI) * (.8 + i * .15); if (k >= 1) { q.gone = true; G.pl.seeds = Math.min(G.save.seedMax, G.pl.seeds + 1); G.ui.show('seeds'); G.snd.play('pipas', { v: .5, r: 1.1 + i * .12 }); G.pl.d.g.sq.kick(2); if (i === n - 1) fin?.(); } }, draw(gl) { if (q.t > 0) gl.draw(G.mesh('pipa'), m4.trs(q.p, [q.t * 14, i, q.t * 9], .34), { lit: true, tri: 3 }); } }; G.lvl.ents.push(q); } }
export class Brote extends Ent {
  init() { this.a = new Actor(this.G.gl, 'girasolin'); this.q = new Spring(0, 120, 8); this.f = new Spring(0, 95, 7); this.t = 0; this.k = this.k || rr(.85, 1.15); this.ph = R() * TAU; this.edad = this.edad || rr(4.2, 6.2); this.mu = 0; this.da = 0; this.zt = rr(1, 4); const B = this.L.brotes ||= []; B.push(this); if (B.length > TOPE) B.shift().mustia(); }
  mustia() { this.mu ||= .001; }
  update(dt) {
    this.t += dt; const G = this.G, t = this.t, pl = G.pl; if (t > .10 && !this.q.t && !this.mu) { this.q.t = .46; G.snd.play('brota', { p: this.p }); G.fx.polvo(this.p, 5, { s: .16, sp: 1.1, c: [1.0, .62, .42], up: 1 }); } if (!this.ma && t > this.edad && !this.mu) { this.ma = 1; this.q.t = this.f.t = 1; this.f.kick(4); G.snd.play('brota', { p: this.p, r: 1.33 }); G.fx.leaves?.([this.p[0], this.p[1] + .3, this.p[2]], 3); }
    this.q.step(dt); this.f.step(dt); this.sr = .15 * this.k * clamp(this.q.x * 1.4);
    if (this.ma && !this.da && !this.mu && G.mode === 'play' && near(this, 1.3, 1.5) && sabe(G, 'pipas') && pl.seeds < G.save.seedMax) { this.da = .001; G.snd.play('brota', { p: this.p, r: .8, v: .7 }); }
    // cabezada y suelta las dos que tiene
    if (this.da && (this.da += dt) > .16 && !this.dio) { this.dio = 1; alPico(G, [this.p[0], this.p[1] + .5 * this.k, this.p[2]], 2); } if (this.da > .55) this.mustia(); if (t > 46) this.mustia();
    if (this.mu && (this.mu += dt) > .8) { this.gone = true; const B = this.L.brotes, i = B.indexOf(this); if (i >= 0) B.splice(i, 1); G.fx.polvo(this.p, 3, { s: .14, sp: .7, c: [1.1, .9, .5] }); return; }
    if (this.ma && !this.mu && (this.zt -= dt) < 0) { this.zt = rr(3.5, 7); if (v3.dist(this.p, G.cam.eye) < 16) G.fx.zz([this.p[0], this.p[1] + .7 * this.k, this.p[2]], 1, .16); }
    const m = clamp(this.mu / .8), q = Math.max(.001, this.q.x * (1 - ease.in(clamp(m * 1.25 - .25)))), f = Math.max(.001, this.f.x * (1 - m * .5)), w = noise2(t * .7, this.ph) * .12, ca = this.da ? sin(clamp(this.da / .5) * PI) * .9 : 0, br = sin(t * 1.5 + this.ph); this.a.anim = r => { r.s('tallo', q, q, q); r.r('tallo', w * .6, 0, w); r.s('cuello', 1, lerp(.22, 1, clamp(this.f.x)), 1); r.r('cuello', .10 + br * .05 + ca * .8 + m * 1.7, 0, w * .8); r.s('head', f, f, f); r.r('head', ca * .5 + m * .8, 0, 0); const h = lerp(1.9, 1, clamp(this.f.x)); r.s('hojaL', h, h, h); r.s('hojaR', h, h, h); r.r('hojaL', 0, 0, sin(t * 2.1 + this.ph) * .10 - m); r.r('hojaR', 0, 0, sin(t * 2.4 + this.ph) * .10 + m); }; this.a.update(dt); }
  draw() { this.a.mat = m4.trs(this.p, [0, this.yaw || 0, 0], this.k); this.a.draw(); }
}
// lo que devuelve la tierra: solo donde se puede plantar
export const TIERRA = [0, 1, 11];
export function planta(G, p, de, o = {}) { const L = G.lvl; if (!L || (L.brotes || []).some(b => !b.mu && v3.distXZ(b.p, p) < .34)) return null; return L.add(new Brote(p, { yaw: Math.atan2(de[0] - p[0], de[2] - p[2]) + rr(-.35, .35), ...o })); }
// ---- vilano
export class Vilano extends Ent {
  init() { this.a = new Actor(this.G.gl, 'vilano'); this.k ??= 1; this.foe = 'diana'; this.r = .40 * this.k; this.hy = 1.5 * this.k; this.hh = .95 * this.k; this.sr = .3 * this.k; this.ph = R() * TAU; this.x = new Spring(0, 60, 4.5); this.z = new Spring(0, 60, 4.5); this.pe = new Spring(1, 90, 8); this.calvo = 0; this.yaw ??= R() * TAU; }
  crece() { if (this.calvo) { this.calvo = 0; this.foe = 'diana'; this.pe.t = 1; } }
  // se queda en cueros y los paracaídas se van con el viento
  hit(d, kind, dir) {
    if (this.calvo) return false; const G = this.G, c = this.cabeza(); this.calvo = 16; this.foe = false; this.pe.x = 0; this.pe.v = 0; this.pe.t = 0; this.x.kick(dir[2] * 6.5); this.z.kick(-dir[0] * 6.5); this.sopla(c, dir); const T = this.trio, n = T ? T.filter(v => v.calvo).length - 1 : 0; G.snd.play('vilano', { p: this.p, r: [.749, .944, 1.122, 1.498][clamp(n, 0, 3)] }); T?.al?.(n + 1, this); return true; }
  sopla(c, dir) { const G = this.G; for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + .5) / 34, r = Math.sqrt(1 - y * y), a = i * 2.4, u = [cos(a) * r, y, sin(a) * r], v = rr(.5, 2.4); G.fx.add({ p: v3.mad(c, u, .30 * this.k), v: [u[0] * v + dir[0] * rr(1.2, 4.2), u[1] * v * .7 + rr(.7, 2.2), u[2] * v + dir[2] * rr(1.2, 4.2)], g: -.42, dr: rr(.9, 1.6), life: rr(2.2, 4.6), s0: rr(.10, .15), s1: rr(.07, .10), a0: 1, a1: 0, l: 'pelusa', c: [1.9, 1.85, 1.7], rot: R() * TAU, vr: rr(-1.4, 1.4) }); } }
  cabeza() { return this.a.at('head', [0, 0, 0]); }
  update(dt) { this.t += dt; const G = this.G, t = this.t; if (this.calvo && !this.fijo && (this.calvo -= dt) <= 0) { this.calvo = 0; this.foe = 'diana'; this.pe.t = 1; } this.x.step(dt); this.z.step(dt); this.pe.step(dt); const w = noise2(t * .45, this.ph) * .10, w2 = noise2(t * .5, this.ph + 9) * .10, X = clamp(this.x.x, -.7, .7), Z = clamp(this.z.x, -.7, .7), c = cos(this.yaw), s = sin(this.yaw), lx = X * c - Z * s, lz = X * s + Z * c, e = Math.max(.001, this.pe.x); this.a.anim = r => { r.r('t1', w + lx * .5, 0, w2 + lz * .5); r.r('t2', w * 1.3 + lx * .8, 0, w2 * 1.3 + lz * .8); r.s('pelo', e, e, e); }; this.a.update(dt); this.a.mat = m4.trs(this.p, [0, this.yaw, 0], this.k); void smooth; void TILE; }
  draw() { this.a.draw(); }
}
export function trio(L, P, al) { const T = P.map(([x, z, k]) => L.add(new Vilano([x, L.ground(x, z, 30), z], { k }))); T.al = al; for (const v of T) v.trio = T; return T; }

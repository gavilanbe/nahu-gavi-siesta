// Don Pausa. Hay uno solo en todo el juego: cuelga siempre donde hace falta lo siguiente que enseña y nadie lo ve llegar.
import { Ent } from './cosas.js'; import { Npc } from './gente.js'; import { Actor } from '../actor.js'; import { Mover } from '../collide.js'; import { dondePausa, sabe } from '../poderes.js'; import { LEC, OYE, YA, DORMIDO, gira } from '../escenas/lecciones.js'; import { v3, m4, clamp, ease, sin, cos, PI, Spring } from '../math.js';
const BASE = [0, 2.775, -.92], P0 = [0, 2.8, 0];
// el tocón y su rama. La rama nota el peso: se vence cuando hay alguien colgado y azota cuando se suelta
export class Percha extends Ent {
  init() { const gl = this.G.gl; this.a = new Actor(gl, 'tocon'); this.q = new Actor(gl, 'ramita'); this.a.update(0); this.q.update(0); this.yaw ||= 0; this.e ||= 1; this.b = new Spring(0, 120, 4.5); this.peso = 0; this.sr = .9; this.W = m4.trs(this.p, [0, this.yaw, 0], this.e); this.a.mat.set(this.W); const c = m4.pt(this.W, [0, 0, -1.78]); this.mv = Mover.drum(.34 * this.e, 3.4 * this.e, 8); this.mv.set(m4.trs(c)); this.mv.set(this.mv.m); this.L.col.movers.push(this.mv); this.pon(); }
  pon() { this.M = m4.mul(this.W, m4.mul(m4.trs(BASE, [this.b.x, 0, 0]), m4.trs(v3.sub(P0, BASE)))); this.q.mat.set(this.M); }
  bota(f) { this.b.kick(1.1 * f); } get cuelga() { return m4.pt(this.M, [0, 0, 0]); }
  update(dt) { this.t += dt; this.b.t = this.peso * .085; this.b.step(dt); this.pon(); }
  shadow(fx) { fx.shadow(m4.pt(this.W, [0, .02, -1.78]), .75, .4); }
  draw() { this.a.draw(); this.q.draw(); }
}
export class Pausa extends Npc {
  // sitios: { lección: [x, y, z, yaw] }. Con flota, en vez de rama hay un flotador
  init() {
    this.m = 'pausa'; this.id = 'pausa'; this.o.r = 0; this.o.mood = { lid: .5 }; super.init(); this.ur = 2.7; this.uh = 4; this.cam0 = { a: .5, k: 1.22 }; this.base = 'idle'; this.modo = null; this.off = true; this.P = {}; const V = new Map();
    for (const k in this.sitios) { const q = this.sitios[k]; if (q.flota) continue; const c = q.slice(0, 3).map(v => v.toFixed(1)).join(); if (!V.has(c)) V.set(c, this.L.add(new Percha(q, { yaw: q[3], e: q.e || 1 }))); this.P[k] = V.get(c); } for (const k in this.sitios) if (this.sitios[k].flota) { const q = this.sitios[k]; this.aro = Mover.drum(1.5, .28, 14, 5, .26); this.aro.set(m4.trs(q.slice(0, 3))); this.aro.set(this.aro.m); this.L.col.movers.push(this.aro); } this.toca(true);
  }
  visto(q) { const G = this.G, d = v3.distXZ(q, G.pl.p); if (d < 17) return true; if (d > 52) return false; const s = G.ui.toScreen([q[0], q[1] + 2.4, q[2]]); return !!s && s[0] > -30 && s[0] < G.ui.W + 30 && s[1] > -30 && s[1] < 318; }
  // se muda cuando toca, y solo si no hay nadie mirando ni un sitio ni el otro
  toca(ya) { const [lv, k0] = dondePausa(this.G), k = lv === this.L.name ? k0 : ''; if (k === this.modo) return; const q = this.sitios[k]; if (!ya && (!this.off && this.visto(this.up0) || q && this.visto(q))) return; this.pon(k); }
  pon(k) { const q = this.sitios[k]; if (this.per) this.per.peso = 0; this.modo = k; this.off = !q; this.per = null; this.suelto = null; this.cam0 = q?.flota ? { a: .4, min: 3.7, h: .95, off: .75 } : { a: .5, k: 1.22, off: q?.e ? .55 : 1 }; this.ur = q?.ur || 2.7; if (this.aro) this.aro.off = !q?.flota; if (!q) { this.p = [0, -99, 0]; return; } this.yaw0 = this.yaw_ = q[3]; this.y1 = q[1]; this.up0 = q.slice(0, 3); this.per = this.P[k] || null; this.p = [q[0], q[1] + 2.8 * (q.e || 1), q[2]]; this.rx = this.rz = this.ry = 0; this.suel = 0; this.hy = 0; this.vuelta = q.vuelta; this.lado = q.lado; this.roto = 0; this.set('idle'); this.a.mood(this.mood0); if (this.per) { this.per.peso = 1; this.per.b.x = .085; } }
  // se ha ido por los aires. Ya aparecerá
  fuera() { this.vuelo = null; if (this.per) this.per.peso = 0; this.off = true; this.p = [0, -99, 0]; this.suelto = null; }
  // el flotador, pinchado: sale como un globo suelto, y él encima
  revienta() { if (this.roto) return; const G = this.G, u = this.up0; this.roto = .001; if (this.aro) this.aro.off = true; G.snd.play('explota', { p: u, r: 1.6, v: .6 }); G.snd.play('trompeta', { p: u, r: .6, v: .5 }); G.fx.polvo(u, 16, { s: .4, sp: 6, c: [1.1, .95, .68], anillo: .6 }); this.a.mood({ mood: 'tiny' }); let t = 0; this.vuelo = dt => { t += dt; this.roto = clamp(t / 2.2); const f = ease.in(clamp((t - 1.5) / 1.5)), r = 1.1 * Math.min(1, t * 2.2) + f * 9, w = 1.2 + t * (6.2 - f * 2); this.p = [u[0] + sin(w) * r + f * 7, u[1] + 1.3 + 1.7 * (1 - Math.exp(-t * 3)) + t * .5 + f * 26, u[2] + cos(w) * r - f * 26]; this.yaw_ += dt * (9 - 3 * f); this.rx = sin(t * 11) * .42; this.rz = cos(t * 9) * .42; if ((this.pf = (this.pf || 0) - dt) < 0) { this.pf = .035; G.fx.polvo([this.p[0] - sin(this.yaw_) * .8, this.p[1] - .6, this.p[2] - cos(this.yaw_) * .8], 1, { s: .34, sp: 2.4, c: [1.7, 1.7, 1.7], a: .6 }); } if ((this.pz = (this.pz || 0) - dt) < 0) { this.pz = .34; G.snd.play('aspira', { p: this.p, r: 1.7 - t * .25, v: .35 }); } if (t > 3.0) this.fuera(); }; }
  useAt() { return [this.p[0], this.p[1] + (this.flota ? 1.1 : .35), this.p[2]]; } get flota() { return !!this.sitios[this.modo]?.flota; }
  // en el flotador el cuerpo da vueltas pero el plano se queda quieto
  frente() { return this.flota ? this.yaw0 : super.frente(); } marco() { const u = this.up0; return this.flota ? { c: [u[0], u[1] + .80, u[2]], r: .5, lo: u[1] + .15, hi: u[1] + 1.55 } : super.marco(); }
  quiere() { return !!LEC[this.modo] && !sabe(this.G, this.modo); }
  // ponerse delante de él, con la cámara de lado para que quepan los tres
  async ponte(s, d = 2.0) { const p = this.G.pl, u = this.up0, q = this.sitios[this.modo], a = this.flota ? Math.atan2(p.p[0] - u[0], p.p[2] - u[2]) : q?.frente ?? this.yaw0, H = this.flota ? 1.5 : this.p[1] - u[1] - .8, to = [u[0] + sin(a) * d, u[1], u[2] + cos(a) * d], at = [u[0] + sin(a) * d * .5, u[1] + H * .87, u[2] + cos(a) * d * .5], E = [1, -1].map(k => [u[0] + sin(a + 1.05 * k) * 4.8, u[1] + H * 1.1, u[2] + cos(a + 1.05 * k) * 4.8]), L = E.map(e => s.libre(at, e)), e = E[L[1] > L[0] + .1 ? 1 : 0]; s.cam(s.clear(at, e), at, .82, .5); p.st = 'lock'; await s.walk(to, { v: 3.6, yaw: a + PI, near: .25 }); }
  async talk(s) { const G = this.G, k = this.modo; G.flag('oye.' + k, 1); if (this.quiere()) { s.o.skippable = 1; await LEC[k](s, this, G); if (s.dorm) { const f = G.after; G.after = () => G.charla(DORMIDO(this, k), f); } return; } if (k === 'fin' && !G.save.siestas['m.pausa']) { await LEC.fin(s, this, G); return; } await this.ponte(s); const L = YA[k] || YA.aire, n = this.q = ((this.q ?? -1) + 1) % L.length; for (const [w, t, a] of L[n]) await s.say(w, t, { a, shot: { blend: .35 } }); }
  think(dt) {
    const G = this.G; if (this.vuelo) { this.keep = this.k === 'suelta' ? { q: this.suel } : this.flota ? { flota: 1, hy: 0 } : null; this.vuelo(dt); return; } if (G.mode === 'play') this.toca(); if (this.off) return;
    this.keep = this.k === 'suelta' ? { q: this.suel } : null; if (this.flota) { gira(this, dt); this.keep = { flota: 1, hy: this.hy }; } else if (this.per && !this.suelto) { this.p = this.per.cuelga; this.rx = this.per.b.x * .55; }
    // al pasar cerca, saluda. Una vez en cada sitio: el saludo empieza en un sitio y acaba en el siguiente
    const o = OYE[this.modo]; if (o && G.mode === 'play' && !G.bk && !G.flag('oye.' + this.modo) && v3.dist(this.up0, G.pl.p) < 12.5 && G.pl.ground) { G.flag('oye.' + this.modo, 1); G.bark(this, o, 1.9); }
  }
  draw(gl) { super.draw(gl); if (!this.flota) return; const G = this.G, k = 1 - .62 * (this.roto || 0), u = this.roto ? [this.p[0], this.p[1] - .75, this.p[2]] : [this.up0[0], this.up0[1] + .27, this.up0[2]]; if (this.off) return; gl.draw(G.mesh('flotador'), m4.trs(u, [PI / 2 + (this.rx || 0), 0, this.yaw_], [.50 * k, .50 * k, .55 * (1 - .8 * (this.roto || 0))]), { lit: true, bones: G.rigOf('flotador').out }); }
}

// Un personaje en escena: esqueleto + malla + ojos + mezcla entre animaciones + cara.
import { Rig, meshOf, MODELS } from './model.js'; import { Eyes } from './eyes.js'; import { Ojo } from './piel.js'; import { EYE } from './chars/looks.js';
import { clamp, lerp, damp, smooth, m4, Spring, wrap } from './math.js'; import { Interprete } from './actua.js'; import { FICHA } from './chars/fichas.js'; import { cara } from './expresa.js';
export const K = (t, keys, e = x => x * x * (3 - 2 * x)) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, u] = keys[i - 1], [b, v, f] = keys[i]; return lerp(u, v, (f || e)((t - a) / (b - a))); } return keys[keys.length - 1][1]; };
export class Actor {
  constructor(gl, name) {
    this.gl = gl; this.name = name; this.rig = new Rig(name); this.mesh = meshOf(gl, name); if (this.mesh.cara) this.mesh.de = this; this.eyes = this.mesh.globo ? new Ojo(gl, this.mesh, EYE[name]) : this.mesh.eye ? new Eyes(gl, this.mesh, EYE[name] || {}) : null; const n = this.rig.n * 3; this.F = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]; this.bt = 1; this.bd = 0; this.t = 0; this.anim = null; this.a = {}; this.mat = m4.id();
    this.face = { lx: 0, ly: 0, lid: 0, lid2: 0, low: 0, ang: 0, mood: '', big: 1, conv: 0, mouth: 0 }; this.want = { ...this.face }; this.blink = 2 + Math.random() * 3; this.blinkT = -1; this.talk = 0; this.flash = 0; this.tint = [1, 1, 1, 1]; this.sq = new Spring(1, 320, 17); this.speed = 1; this.noblink = false; this.vago = EYE[name]?.vago || 0; const F = FICHA[name]; this.int = F ? new Interprete(this, F) : null; this.exp = cara(this); // con ficha, del paso entre posturas se encarga un intérprete
  }
  play(anim, { fade = .12, speed = 1, restart = false, ...a } = {}) { this.a = { ...a }; this.speed = speed; if (this.anim === anim && !restart) return this; if (this.int) { this.int.cambia(fade > 0 && this.anim); this.anim = anim; this.t = 0; return this; } const r = this.rig, Z = this.Z || [r.rot, r.pos, r.scl]; for (let i = 0; i < Z[0].length; i++) this.F[0][i] = wrap(Z[0][i]); this.F[1].set(Z[1]); this.F[2].set(Z[2]); this.bt = 0; this.bd = this.anim ? fade : 0; this.anim = anim; this.t = 0; return this; }
  mood(o) { Object.assign(this.want, { lx: 0, ly: 0, lid: 0, lid2: null, low: 0, ang: 0, mood: '', big: 1, conv: 0 }, o); return this; }
  // vela: quien no se duerme cuando se duerme el mundo entero (gl.duerme)
  update(dt, phase = null) {
    const D = this.vela ? 0 : this.gl.duerme || 0; if (D) dt *= 1 - .78 * D;
    if (this.int) return this.int.update(dt, phase); this.t += dt * this.speed; const r = this.rig; r.reset(); r.gol = this.gol ? this.gol.step(Math.min(dt, .05)) * (/^t_/.test(this.anim?.nombre || '') ? 1 : 0) : 0; this.anim?.(r, phase ?? this.t, this.a, this);
    const f = this.face, w = this.want; for (const k of ['lx', 'ly', 'low', 'ang', 'big', 'conv']) f[k] = damp(f[k], w[k], 18, dt); f.lid = damp(f.lid, w.lid, 22, dt); f.lid2 = damp(f.lid2, w.lid2 ?? w.lid + this.vago * smooth(.1, .4, w.lid) * smooth(1, .75, w.lid), 22, dt); f.mood = w.mood; f.mouth = damp(f.mouth, Math.max(w.mouth || 0, this.talk), 30, dt); this.talk = Math.max(0, this.talk - dt * 5);
    this.blink -= dt; if (this.blink < 0) { this.blinkT = 0; this.blink = 1.6 + Math.random() * 3.6; if (Math.random() < .2) this.blink = .22; } let b = 0; if (this.blinkT >= 0) { this.blinkT += dt; b = this.blinkT < .06 ? this.blinkT / .06 : this.blinkT < .10 ? 1 : 1 - (this.blinkT - .10) / .08; if (this.blinkT > .18) { this.blinkT = -1; b = 0; } }
    this.exp?.paso(r, dt, f); this.extra?.(r, dt, f); if (this.bt < this.bd) { this.bt += dt; const q = clamp(this.bt / this.bd), e = q * q * (3 - 2 * q); for (const [A, B] of [[this.F[0], r.rot], [this.F[1], r.pos], [this.F[2], r.scl]]) for (let i = 0; i < B.length; i++) B[i] = lerp(A[i], B[i], e); }
    if (this.fin || this.exp?.tras) { const Z = this.Z ||= [r.rot.slice(), r.pos.slice(), r.scl.slice()]; Z[0].set(r.rot); Z[1].set(r.pos); Z[2].set(r.scl); this.exp?.tras?.(r, dt); this.fin?.(r, dt); } if (r.soft) { r.E.M = this.mat; r.E.I = m4.inv(this.mat); r.E.dt = dt; r.E.y = this.suelo ?? -1e9; }
    r.compute(); if (this.eyes) this.eyes.set({ ...f, low: this.exp ? Math.max(f.low, this.exp.low) : f.low, lid: Math.max(D, f.lid, this.noblink ? 0 : b), lid2: Math.max(D, f.lid2, this.noblink ? 0 : b) }, dt); this.sq.step(dt); this.flash = Math.max(0, this.flash - dt * 6); return this;
  }
  // para lo que se dibuja fuera del mundo (menús, créditos): la cara, al día y ya
  repinta() { this.mesh.C?.forEach(c => c.pinta()); return this; }
  place(p, yaw = 0, s = 1, rx = 0, rz = 0) { const q = this.sq.x, w = 1 / Math.sqrt(Math.max(.2, q)); m4.trs(p, [rx, yaw, rz], [s * w, s * q, s * w], this.mat); return this; }
  draw(o = {}, partes = null) { this.gl.draw(this.mesh, this.mat, { lit: true, bones: this.rig.out, tri: MODELS[this.name].info.tri || 2, tint: this.tint, flash: this.flash > 0 ? [1, 1, 1, this.flash * .7] : null, canto: this.canto, pelo: this.pelo, ...o }, partes); }
  at(b, off) { return m4.pt(this.mat, this.rig.at(b, off)); }
  world(b) { return m4.mul(this.mat, this.rig.W[this.rig.idx[b]]); }
}

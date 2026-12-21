// Nahu con Gavi a cuestas: dos esqueletos que se hablan. Gavi cambia de sitio según el movimiento
// (espalda, tirando del pellejo, taladro, metralleta…) y la manta, las orejas y la corbata van con muelle.
import { Actor } from './actor.js'; import { nahu as N } from './chars/nahu.js'; import { gavi as G } from './chars/gavi.js';
import { m4, v3, clamp, lerp, damp, wrap, sin, cos, PI, Spring, smooth } from './math.js';
export const MOUNT = {
  back: { b: 'chest', p: [0, .335, -.235], r: [.16, 0, 0] },
  jockey: { b: 'chest', p: [0, .30, -.255], r: [-1.16, 0, 0] },
  lift: { b: 'chest', p: [0, .40, -.30], r: [.05, 0, 0], flat: 1 },
  glide: { b: 'chest', p: [0, .74, -.02], r: [0, 0, 0], flat: 1 },
  drill: { p: [0, .66, .26], r: [PI - .10, 0, 0], flat: 1 },
  gun: { b: 'chest', p: [-.31, -.235, .10], r: [0, .0, 0], flat: 1 },
  crouch: { b: 'chest', p: [0, .32, -.27], r: [-.78, 0, 0] },
  swim: { b: 'chest', p: [0, .28, -.27], r: [-.95, 0, 0] },
  cabeza: { b: 'head', p: [0, .455, -.05], r: [0, 0, 0] },
  tuck: { b: 'chest', p: [0, .30, -.27], r: [-.1, 0, 0] },
};
// matriz → posición + base; mezcla y reortonormaliza
export function mixM(a, b, t) {
  const o = new Float32Array(16); for (let i = 0; i < 16; i++) o[i] = lerp(a[i], b[i], t); const s = lerp(Math.hypot(a[0], a[1], a[2]), Math.hypot(b[0], b[1], b[2]), t);
  let z = v3.norm([o[8], o[9], o[10]]), y = [o[4], o[5], o[6]]; y = v3.norm(v3.sub(y, v3.mul(z, v3.dot(y, z)))); const x = v3.cross(y, z); for (let i = 0; i < 3; i++) { o[i] = x[i] * s; o[4 + i] = y[i] * s; o[8 + i] = z[i] * s; } o[15] = 1; return o;
}
export class Duo {
  constructor(gl) {
    this.n = new Actor(gl, 'nahu'); this.g = new Actor(gl, 'gavi'); this.p = [0, 0, 0]; this.yaw = 0; this.scale = 1; this.rx = 0; this.rz = 0;
    this.mount = 'back'; this.mA = null; this.mt = 1; this.md = .1; this.hide = false; this.hideG = false; this.mask = 0; this.maskT = 0; this.free = null; // Gavi suelto: {p, yaw, rx, rz}
    this.cape = [new Spring(0, 90, 9), new Spring(0, 80, 8), new Spring(0, 70, 7)]; this.capeZ = new Spring(0, 60, 8); this.earS = new Spring(0, 260, 13); this.tieS = new Spring(0, 160, 9); this.tailY = new Spring(0, 60, 8); this.crest = new Spring(0, 220, 12);
    this.lastP = null; this.v = [0, 0, 0]; this.lastYaw = 0; this.wind = 0; this.gmat = m4.id();
    this.n.extra = (r, dt, f) => this.sec(r, dt, f); this.g.extra = (r, dt, f) => this.secG(r, dt, f);
  }
  to(m, d = .12) { if (this.mount === m) return this; this.mA = m4.mul(m4.inv(this.n.mat), this.gmat); this.mount = m; this.mt = 0; this.md = d; return this; }
  play(a, b, o) { if (a) this.n.play(typeof a === 'string' ? N[a] : a, o); if (b) this.g.play(typeof b === 'string' ? G[b] : b, o); return this; }
  sec(r, dt, f) { // manta, orejas, cola, cejas, antifaz
    const q = Math.min(dt, .05), v = this.v, c = cos(this.yaw), s = sin(this.yaw), fw = v[0] * s + v[2] * c, sd = v[0] * c - v[2] * s, vy = v[1], w = this.wind, fl = sin(this.n.t * 13) * Math.min(.16, Math.abs(fw) * .012 + Math.abs(vy) * .008 + w * .1);
    const h = r.idx.hips * 3, k = r.idx.chest * 3, pitch = r.rot[h] + r.rot[k] + r.rot[r.idx.root * 3], T = Math.max(-.06, clamp(fw * .085 + w, -.25, 1.15) + clamp(-vy * .07, -.5, 1.25) - pitch * .9); this.cape[0].t = T; this.cape[1].t = T * .5 + fl; this.cape[2].t = T * .35 - fl * 1.4; this.capeZ.t = clamp(-sd * .06 - wrap(this.yaw - this.lastYaw) / Math.max(q, .004) * .03, -.5, .5); const a = this.cape.map(k => k.step(q)), z = this.capeZ.step(q);
    r.r('cape1', a[0], 0, z * .5); r.r('cape2', a[1], 0, z * .5); r.r('cape3', a[2], 0, z * .5);
    this.earS.t = clamp(-fw * .018 + vy * .035, -.5, .5); const e = this.earS.step(q); r.r('earL', e, 0, -e * .3); r.r('earR', e, 0, e * .3); this.tailY.t = clamp(-wrap(this.yaw - this.lastYaw) / Math.max(q, .004) * .07, -.7, .7); const ty = this.tailY.step(q); for (let i = 1; i <= 5; i++) r.r('tail' + i, 0, ty * .3);
    r.r('jaw', f.mouth * .55); const b = f.ang; r.t('browL', 0, -.02 * Math.max(0, b) + .035 * (this.brow || 0), 0); r.t('browR', 0, -.02 * Math.max(0, b) + .035 * (this.brow || 0), 0); r.r('browL', 0, 0, b * .35); r.r('browR', 0, 0, -b * .35);
    this.mask = damp(this.mask, this.maskT, 14, q); if (this.mask > .002) { r.r('mask', this.mask * (this.maskK || .84), 0, 0); r.s('mask', 1 + .02 * this.mask, 1, 1 + .05 * this.mask); } this.lastYaw = this.yaw;
  }
  secG(r, dt, f) { const q = Math.min(dt, .05); this.crest.t = clamp(this.v[1] * .05, -.5, .5); r.r('crest', this.crest.step(q)); this.tieS.t = clamp(-(Math.hypot(this.v[0], this.v[2])) * .05 + this.v[1] * .05, -1, .6); const t = this.tieS.step(q); if (this.mount === 'back') { r.r('tie1', t * .6); r.r('tie2', t * .5); } r.r('jaw', f.mouth * .6); r.r('crest', 0, 0, 0); }
  update(dt, pn = null, pg = null) {
    if (dt > 0) { if (this.lastP) { const v = v3.mul(v3.sub(this.p, this.lastP), 1 / dt); if (v3.len(v) < 60) this.v = v3.damp(this.v, v, 20, dt); } this.lastP = this.p.slice(); }
    this.n.update(dt, pn); this.n.place(this.p, this.yaw, this.scale, this.rx, this.rz); this.g.update(dt, pg); const sq = this.g.sq.x, w = 1 / Math.sqrt(Math.max(.2, sq));
    if (this.free) { const F = this.free; m4.trs(F.p, [F.rx || 0, F.yaw || 0, F.rz || 0], [w * (F.s || 1), sq * (F.s || 1), w * (F.s || 1)], this.gmat); this.g.mat.set(this.gmat); return this; }
    let M = this.mountM(this.mount); if (this.mt < this.md) { this.mt += dt; const t = clamp(this.mt / this.md), e = 1 - (1 - t) ** 2; M = mixM(this.mA, M, e); } m4.mul(this.n.mat, M, this.gmat); m4.mul(this.gmat, m4.trs([0, 0, 0], [0, 0, 0], [w, sq, w]), this.g.mat); return this;
  }
  mountM(k) { const m = MOUNT[k], r = this.n.rig; if (!m.b) return m4.trs(m.p, m.r); if (!m.flat) return m4.mul(r.W[r.idx[m.b]], m4.trs(m.p, m.r)); const p = r.at(m.b, m.p); return m4.trs(p, m.r); }
  draw(o) { if (this.hide) return; this.n.draw(o); if (!this.hideG) this.g.draw(o); }
}

// Cámara: sigue por detrás sin marear, se arrima si hay pared, y se deja dirigir en las escenas.
import { clamp, lerp, damp, dampA, wrap, v3, sin, cos, smooth, ease, PI, abs, noise2 } from './math.js';
export class Camera {
  constructor(G) { this.G = G; this.yaw = 0; this.pitch = .30; this.dist = 7.6; this.want = 7.6; this.T = [0, 0, 0]; this.eye = [0, 5, 10]; this.at = [0, 0, 0]; this.fov = .92; this.fovT = .92; this.man = 0; this.sh = 0; this.sht = 0; this.gy = 0; this.shot = null; this.from = null; this.bt = 1; this.bd = 0; this.cd = 7.6; this.roll = 0; this.zone = null; }
  // el ángulo más parecido al pedido que no se dé contra una pared
  libre(yaw) { const col = this.G.col, p = this.G.pl.p; if (!col) return yaw; const o = [p[0], p[1] + 1.6, p[2]], c = cos(.30); let b = yaw, bs = -1; for (const k of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, PI]) { const y = yaw + k, h = col.ray(o, [-sin(y) * c, sin(.30), -cos(y) * c], 7.6), d = h ? h.d : 7.6; if (d > 6.4) return wrap(y); if (d - abs(k) * .6 > bs) { bs = d - abs(k) * .6; b = y; } } return wrap(b); }
  snap(yaw = null) { const p = this.G.pl.p; this.T = [p[0], p[1] + 1.35, p[2]]; this.gy = p[1]; this.yaw = this.libre(yaw ?? this.G.pl.yaw); this.cd = this.want; this.pitch = .30; this.bt = this.bd = 0; this.shot = null; this.calc(0); this.eye = this.E.slice(); this.at = this.A.slice(); }
  shake(a, t = .3) { this.sh = Math.max(this.sh, a); this.sht = Math.max(this.sht, t); }
  // plano fijo o función(t) → {eye, at, fov}. blend: segundos de viaje desde donde esté
  cut(shot, blend = 0) { this.from = { eye: this.eye.slice(), at: this.at.slice(), fov: this.fov }; this.bt = 0; this.bd = blend; this.shot = shot; this.st = 0; return this; }
  free(blend = .7) { if (!this.shot && !this.from) return; this.from = { eye: this.eye.slice(), at: this.at.slice(), fov: this.fov }; this.shot = null; this.bt = 0; this.bd = blend; this.yaw = this.libre(this.yaw); this.cd = this.want; this.pitch = .30; this.gy = this.G.pl.p[1]; }
  // detrás del hombro mirando a algo
  static two(a, b, side = 1, d = 3.4, h = .5) { const m = v3.lerp(a, b, .5), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return { eye: [m[0] + dz / l * d * side, m[1] + h, m[2] - dx / l * d * side], at: m, fov: .8 }; }
  calc(dt) {
    const G = this.G, pl = G.pl, I = G.in, p = pl.vp || pl.p, sp = Math.hypot(pl.v[0], pl.v[2]); const on = G.mode === 'play';
    if (on) { if (abs(I.camx) + abs(I.camy) > 1e-4) { this.man = 1.4; this.yaw = wrap(this.yaw - I.camx); this.pitch = clamp(this.pitch - I.camy, -.25, 1.25); } else this.man -= dt; if (I.hit('center')) { this.ctr = .45; } }
    if (this.ctr > 0) { this.ctr -= dt; this.yaw = dampA(this.yaw, pl.yaw, 9, dt); this.pitch = damp(this.pitch, .30, 6, dt); }
    const Z = this.zone; if (this.man <= 0 && sp > 1.5 && on) { const dy = wrap(Math.atan2(pl.v[0], pl.v[2]) - this.yaw), k = Math.sin(clamp(abs(dy), 0, PI)) * .85 + (abs(dy) > 2.4 ? 0 : .12); this.yaw = wrap(this.yaw + clamp(dy, -1.2, 1.2) * k * dt * clamp(sp / 8) * 1.15); const pt = pl.slopeP ? .30 - pl.slopeP * .35 : .30; this.pitch = damp(this.pitch, clamp(pt + (pl.air && pl.v[1] < -9 ? .22 : 0) + (Z?.pitch || 0), -.1, .9), .9, dt); }
    if (on && this.cd < 3.4 && this.man <= 0) this.pitch = damp(this.pitch, .95, 2.6, dt); this.want = (pl.camD || 7.6) + (Z?.d || 0); if (pl.ground || pl.st === 'climb' || pl.st === 'swim') this.gy = damp(this.gy, p[1], 7, dt); else { const lo = p[1] - 1.5, hi = p[1] + .3; this.gy = damp(this.gy, clamp(this.gy, lo, hi), 11 + Math.max(0, pl.v[1] - 11) * 1.8, dt); if (p[1] < this.gy) this.gy = damp(this.gy, p[1], 9, dt); }
    const la = pl.air ? .05 : .16; this.lx = damp(this.lx || 0, pl.v[0] * la, 3, dt); this.lz = damp(this.lz || 0, pl.v[2] * la, 3, dt); this.T = [damp(this.T[0], p[0] + this.lx, 16, dt), this.gy + 1.45, damp(this.T[2], p[2] + this.lz, 16, dt)]; if (!dt) this.T = [p[0], p[1] + 1.45, p[2]];
    const c = cos(this.pitch), d = [-sin(this.yaw) * c, sin(this.pitch), -cos(this.yaw) * c]; let D = this.want; const col = G.col; if (col) { const o = [this.T[0], this.T[1] + .15, this.T[2]]; for (const [sx, sy] of [[0, 0], [.35, 0], [-.35, 0], [0, .3]]) { const q = [o[0] + cos(this.yaw) * sx, o[1] + sy, o[2] - sin(this.yaw) * sx], h = col.ray(q, d, D + .4); if (h) D = Math.min(D, Math.max(1.3, h.d - .35)); } }
    this.cd = D < this.cd ? damp(this.cd, D, 22, dt) : damp(this.cd, D, 3.2, dt); if (!dt) this.cd = D; const E = v3.mad(this.T, d, this.cd); if (col) { const f = col.floor(E[0], E[1] + .6, E[2], 0, 6); if (f && E[1] < f.y + .45) E[1] = f.y + .45; const w = col.waterAt(E[0], E[2]); if (w > -1e8 && E[1] < w + .4 && p[1] > w - 2) E[1] = w + .4; }
    this.E = E; this.A = this.T.slice();
  }
  update(dt) {
    this.calc(dt); let e = this.E, a = this.A, f = this.fovT; if (this.shot) { this.st += dt; const s = typeof this.shot === 'function' ? this.shot(this.st) : this.shot; e = s.eye; a = s.at; f = s.fov || .85; this.rollT = s.roll || 0; } else this.rollT = 0;
    if (this.bt < this.bd && this.from) { this.bt += dt; const t = clamp(this.bt / this.bd), k = t * t * (3 - 2 * t); e = v3.lerp(this.from.eye, e, k); a = v3.lerp(this.from.at, a, k); f = lerp(this.from.fov, f, k); } else if (!this.shot) this.from = null;
    this.eye = e.slice(); this.at = a.slice(); this.fov = this.shot || this.from ? f : damp(this.fov, f, 6, dt); this.roll = damp(this.roll, this.rollT, 8, dt); if (this.sht > 0) { this.sht -= dt; const q = this.sh * clamp(this.sht * 4), t = this.G.time * 34; this.eye[0] += noise2(t, 1) * q; this.eye[1] += noise2(t, 9) * q; this.at[0] += noise2(t, 5) * q * .7; this.at[1] += noise2(t, 14) * q * .7; if (this.sht <= 0) this.sh = 0; }
  }
  get() { const r = this.roll; let up = [0, 1, 0]; if (r) { const f = v3.norm(v3.sub(this.at, this.eye)), s = v3.norm(v3.cross(f, up)); up = v3.norm(v3.add(v3.mul(up, cos(r)), v3.mul(s, sin(r)))); } return { eye: this.eye, at: this.at, fov: this.fov, near: .18, far: 900, up }; }
  right() { return [-cos(this.yaw), 0, sin(this.yaw)]; }
}

// Cámara: sigue por detrás sin marear, se arrima si hay pared, y se deja dirigir en las escenas.
// Sola se mueve poco, y siempre arranca y frena despacio: todo giro suyo sale de la misma inercia ('gv'). En cuanto se toca, manda quien juega.
// Lo fino (un letrero, un poste, un tronco) y las hojas no la apartan: pasan por delante, y si llegan a tapar al dúo, se quitan (vista.js).
import { S } from './collide.js'; import { clamp, lerp, damp, dampA, wrap, v3, sin, cos, smooth, ease, PI, abs, noise2, Spring } from './math.js';
const LEJOS = 6.0, TAU = PI * 2, { sign, min, max, exp, hypot, atan2 } = Math; // LEJOS: de la cámara al dúo, paseando
// resorte sin rebote: de x (que va a v) hacia a, al cabo de dt → [sitio, velocidad]
const muelle = (x, v, a, w, dt) => { const e = x - a, b = v + w * e, k = exp(-w * dt); return [a + (e + b * dt) * k, (v - w * b * dt) * k]; };
export class Camera {
  constructor(G) { this.G = G; this.yaw = 0; this.pitch = .30; this.want = LEJOS; this.T = [0, 0, 0]; this.eye = [0, 5, 10]; this.at = [0, 0, 0]; this.fov = .92; this.fovT = .92; this.man = 0; this.sh = 0; this.sht = 0; this.gy = 0; this.shot = null; this.from = null; this.bt = 1; this.bd = 0; this.cd = LEJOS; this.roll = 0; this.zone = null; this.zf = new Spring(0, 170, 17); this.zr = new Spring(0, 210, 17); this.em = [0, 1, 2].map(() => new Spring(0, 190, 17)); this.quieta(); }
  // sin inercias: recién puesta en un sitio
  quieta() { this.gv = this.pv = this.cv = this.lej = this.lv = this.alb = this.av = this.alz = this.zv = this.aso = this.esp = this.lx = this.lz = this.tw = this.lad = this.vta = 0; this.gana = 1; this.ty = null; this.recien = .15; }
  // un rayo que se cuela entre las hojas
  rayo(x, y, z, d, D) { const o = [x, y, z]; let l = 0; for (let n = 0; n < 6; n++) { const h = this.G.col.ray(o, d, D + .4 - l); if (!h) return D; if (h.t !== S.LEAVES) return min(D, max(0, l + h.d - .35)); const q = h.d + .06; l += q; if (l >= D) return D; for (let i = 0; i < 3; i++) o[i] += d[i] * q; } return D; }
  // hasta dónde cabe la cámara en ese rumbo. Si lo que corta el paso es fino (se ve por los dos lados, o por arriba y por abajo), como si no estuviera
  tramo(yaw, D, pitch = this.pitch, T = this.T) {
    const c = cos(pitch), d = [-sin(yaw) * c, sin(pitch), -cos(yaw) * c], x = cos(yaw), z = -sin(yaw), y = T[1] + .15, R = (k, h) => this.rayo(T[0] + x * k, y + h, T[2] + z * k, d, D), m = min(R(0, 0), R(.35, 0), R(-.35, 0), R(0, .3)); if (m >= D) return D;
    const libra = (k, h) => { const l = hypot(k, h); return !this.G.col.ray([T[0], y, T[2]], [x * k / l, h / l, z * k / l], l + .2) && R(k, h) > min(D - .01, m + 1.3); }; return libra(1.15, 0) && libra(-1.15, 0) || libra(0, .95) && libra(0, -.8) ? D : m;
  }
  // lo mismo, contando lo que no es pared pero no se debe atravesar (la linterna del faro): evita = [x, z, radio]
  paso(yaw, D) { const m = this.tramo(yaw, D), q = this.zone?.evita; if (!q) return m; const c = cos(this.pitch), dx = -sin(yaw), dz = -cos(yaw), x = q[0] - this.T[0], z = q[1] - this.T[2], a = x * dx + z * dz, h = q[2] * q[2] - (x * x + z * z - a * a); return h <= 0 || a <= 0 ? m : min(m, max(.5, (a - Math.sqrt(h)) / c)); }
  // el ángulo más parecido al pedido que no se dé contra una pared
  libre(yaw) { if (!this.G.col) return yaw; const p = this.G.pl.p, T = [p[0], p[1] + 1.45, p[2]]; let b = yaw, bs = -1; for (const k of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, PI]) { const d = this.tramo(yaw + k, LEJOS, .30, T); if (d > LEJOS * .85) return wrap(yaw + k); if (d - abs(k) * .6 > bs) { bs = d - abs(k) * .6; b = yaw + k; } } return wrap(b); }
  snap(yaw = null) { const p = this.G.pl.p; this.T = [p[0], p[1] + 1.35, p[2]]; this.gy = p[1]; this.yaw = this.libre(yaw ?? this.G.pl.yaw); this.cd = this.want; this.pitch = .30; this.bt = this.bd = 0; this.shot = null; for (const q of [this.zf, this.zr, ...this.em]) q.x = q.v = 0; this.quieta(); this.calc(0); this.eye = this.E.slice(); this.at = this.A.slice(); }
  // golpe de objetivo: abre (+) o cierra (−) el plano y lo ladea; vuelve solo
  punch(f, r = 0) { this.zf.x = clamp(this.zf.x + f, -.22, .22); this.zr.x = clamp(this.zr.x + r, -.12, .12); }
  // empujón con dirección, en m/s
  empuja(x, y, z) { [x, y, z].forEach((v, i) => { this.em[i].v = clamp(this.em[i].v + v, -9, 9); }); }
  shake(a, t = .3) { this.sh = max(this.sh, a); this.sht = max(this.sht, t); }
  // plano fijo o función(t) → {eye, at, fov}. blend: segundos de viaje desde donde esté
  cut(shot, blend = 0) { this.from = { eye: this.eye.slice(), at: this.at.slice(), fov: this.fov }; this.bt = 0; this.bd = blend; this.shot = shot; this.st = 0; return this; }
  free(blend = .7) { if (!this.shot && !this.from) return; this.from = { eye: this.eye.slice(), at: this.at.slice(), fov: this.fov }; this.shot = null; this.bt = 0; this.bd = blend; this.yaw = this.libre(this.yaw); this.cd = this.want; this.pitch = .30; this.gy = this.G.pl.p[1]; this.quieta(); }
  // detrás del hombro mirando a algo
  static two(a, b, side = 1, d = 3.4, h = .5) { const m = v3.lerp(a, b, .5), dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz) || 1; return { eye: [m[0] + dz / l * d * side, m[1] + h, m[2] - dx / l * d * side], at: m, fov: .8 }; }
  calc(dt) {
    const G = this.G, pl = G.pl, I = G.in, p = pl.vp || pl.p, v = pl.v, sp = hypot(v[0], v[2]), on = G.mode === 'play', col = G.col, Z = this.zone, cae = pl.air && v[1] < -9;
    // ---- quien juega
    this.recien -= dt; let suya = !on; if (on && pl.pun?.on) { this.yaw = pl.pun.yaw; this.gv = this.pv = 0; this.man = .5; this.pitch = damp(this.pitch, clamp(.24 - pl.pun.pit * .6, .02, .7), 8, dt); suya = true; }
    else if (on && abs(I.camx) + abs(I.camy) > 1e-4) { this.man = 1.6; this.gv = this.pv = 0; this.yaw = wrap(this.yaw - I.camx); this.pitch = clamp(this.pitch - I.camy, -.25, 1.25); suya = true; } else if (on) this.man -= dt;
    if (on && I.hit('center')) { this.ctr = .7; this.gi = null; } if (this.ctr > 0 && !suya) { this.ctr -= dt; const [e, w] = muelle(wrap(this.yaw - pl.yaw), this.gv, 0, 10, dt);[this.pitch, this.pv] = muelle(this.pitch, this.pv, .30, 7, dt); this.yaw = wrap(pl.yaw + e); this.gv = w; suya = true; } else this.ctr = 0;
    this.gana = this.man > 0 ? 0 : min(1, this.gana + dt / 1.2); if (this.gi && (this.man > 0 || (this.gi.t -= dt) < 0)) this.gi = null; // al soltarla, tarda en volver a meterse
    // ---- ella sola: a qué velocidad quiere girar (w, con inercia f) y a qué altura quiere mirar (pt, con prisa pf)
    let w = 0, f = 4.5, pt = this.pitch, pf = 0; const sola = !suya && this.man <= 0, tr = Z?.torre && sola && hypot(p[0], p[2]) > 6.4, fo = Z?.foco && sola ? Z.foco() : null;
    if (sola && this.gi) { w = clamp(wrap(this.gi.a - this.yaw) * 3.4, -2.4, 2.4); f = 7; pt = .26; pf = 2.4; }
    else if (tr) { // dentro del faro: por fuera de la escalera, de cara al eje
      const r = hypot(p[0], p[2]), th = atan2(p[0], p[2]), q = v[0] * cos(th) - v[2] * sin(th); this.tw = damp(this.tw, clamp(q / 6, -1, 1), 2.2, dt); if (this.recien > 0) this.yaw = th; w = clamp(wrap(th + this.tw - this.yaw) * (1.2 + clamp(sp / 6) * 1.8) * smooth(6.4, 9, r), -2.2, 2.2); f = 7;
      pt = clamp((cae ? .5 : .26) + (Z.pitch || 0), -.1, .9); const hc = col.ceil(this.T[0], this.T[1], this.T[2], 7); if (hc < this.T[1] + 6) pt = min(pt, Math.asin(clamp((hc - .7 - this.T[1]) / this.want, -.12, .9))); pf = pt < this.pitch - .05 ? 4 : 1.6;
    } else if (fo) { // con alguien a quien no perder de vista
      let b = atan2(fo[0] - p[0], fo[2] - p[2]), tapa = false; if (col && dt) { const W = this.want, F = this.paso(b, W); if (F < W * .85) { let bs = F + .8, ob = 0; for (const k of [.3, .6, .9, 1.2]) for (const m of this.lad < 0 ? [-1, 1] : [1, -1]) { const q = this.paso(b + k * m, W) - k * 2.4 + (m === this.lad ? 1.5 : 0); if (q > bs) { bs = q; ob = k * m; } } if (ob) { this.lad = sign(ob); b += ob; tapa = true; } } else if (this.paso(this.yaw, W) < W * .85) tapa = true; else this.lad = 0; } let dy = wrap(b - this.yaw);
      // si por el lado corto hay algo que atravesar, da la vuelta por el otro
      if (abs(dy) > 1.1 && col && dt) { const sg = sign(dy); if (!this.vta) { const W = this.want, m = g => min(...[.2, .35, .5, .65, .8].map(q => this.paso(this.yaw + g * q, W))), q = m(dy); this.vta = q < W * .6 && m(dy - sg * TAU) > q + W * .25 ? -sg : sg; } if (sg !== this.vta) dy += this.vta * TAU; } else this.vta = 0;
      w = clamp(dy * (Z.vel || 2.2) * (tapa ? 1.6 : smooth(Z.quieto ?? .10, .85, abs(dy))), -3, 3); f = 9; pt = .30 + (Z.pitch || 0); pf = 2;
    } else if (sola) {
      // corriendo de lado se va poniendo detrás; de frente o de espaldas, apenas
      if (sp > 1.2) { const dy = wrap(atan2(v[0], v[2]) - this.yaw), a = abs(dy); w = sign(dy) * min(a, 1.1) * (Math.sin(min(a, PI)) * .72 + .10 * smooth(2.7, 2.1, a)) * clamp(sp / 7.5); pt = clamp((pl.slopeP ? .30 - pl.slopeP * .35 : .30) + (cae ? .22 : 0) + (Z?.pitch || 0), -.1, .9); pf = 1.4; }
      // y si a un lado se acerca una pared y al otro no, se aparta antes de tocarla
      if (col && dt && !this.bajo) { const W = this.want, prisa = max(smooth(.4, 3, sp), .5 * smooth(3, 1.7, this.cd)); if (prisa > .02) { let q = 0; for (const [k, g] of [[.42, 1], [.85, .6]]) q += g * (this.tramo(this.yaw + k, W) - this.tramo(this.yaw - k, W)) / W; w += clamp(q, -1, 1) * lerp(.9, 1.7, smooth(W * .8, W * .4, this.cd)) * prisa; } }
      // sin sitio detrás, mira desde donde más quepa: por encima o a ras
      if (col && dt && this.cd < 3.4) { let b = .30, bs = -1; for (const q of [.30, .62, .95, .08]) { const l = this.tramo(this.yaw, this.want, q) - abs(q - .30) * .9; if (l > bs + .3) { bs = l; b = q; } } pt = b; pf = 2.6; } w *= this.gana; pf *= this.gana;
    }
    if (!suya) { this.gv = damp(this.gv, w, this.man > 0 ? 12 : f, dt); this.yaw = wrap(this.yaw + this.gv * dt); if (pf) [this.pitch, this.pv] = muelle(this.pitch, this.pv, pt, pf, dt); else { this.pv = damp(this.pv, 0, this.man > 0 ? 30 : 6, dt); this.pitch += this.pv * dt; } }
    // ---- lo lejos que va y lo abierto del plano: solo cambian con lo que de verdad pide sitio
    { const foe = on && !pl.dream && pl.ma?.foe === true, gal = pl.st === 'gallop' || pl.gall, l = pl.st === 'molinete' ? 1.7 : pl.bum ? 1.4 : foe ? 1.0 : pl.st === 'glide' ? .8 : gal ? .45 : pl.man?.k && pl.quieta ? -2.3 : 0, a = !on ? 0 : gal ? .05 * smooth(7.5, 12, sp) : pl.st === 'glide' || pl.st === 'molinete' ? .045 : 0;[this.lej, this.lv] = muelle(this.lej, this.lv, l, 2.4, dt);[this.alb, this.av] = muelle(this.alb, this.av, a, 2.6, dt); } this.want = (pl.camD || LEJOS) + (Z?.d || 0) + (Z?.foco || Z?.torre ? 1.1 : 0) + this.lej; const W = this.want;
    // ---- a qué mira: el dúo, un pelo por delante. En los saltos no sube hasta que hace falta
    if (pl.ground || pl.st === 'climb' || pl.st === 'swim') this.gy = damp(this.gy, p[1], 8, dt); else { const lo = p[1] - min(pl.st === 'glide' || pl.st === 'flap' ? .35 : 1.2, this.cd * .16), hi = p[1] + .3; this.gy = damp(this.gy, clamp(this.gy, lo, hi), 11 + max(0, v[1] - 11) * 1.8 + max(0, 5 - this.cd) * 9, dt); if (p[1] < this.gy) this.gy = damp(this.gy, p[1], 9, dt); }
    const la = pl.air ? .04 : .10; this.lx = damp(this.lx, v[0] * la, 3, dt); this.lz = damp(this.lz, v[2] * la, 3, dt); this.ty = this.ty === null || !dt ? this.gy : damp(this.ty, this.gy, 20, dt); this.T = dt ? [damp(this.T[0], p[0] + this.lx, 16, dt), this.ty + 1.45, damp(this.T[2], p[2] + this.lz, 16, dt)] : [p[0], p[1] + 1.45, p[2]];
    // sin meterse en lo que tenga delante
    if (col && dt) { const x = this.T[0] - p[0], z = this.T[2] - p[2], l = hypot(x, z); if (l > .06) { const h = col.ray([p[0], p[1] + 1.2, p[2]], [x / l, 0, z / l], l + .45); if (h) { const m = min(1, max(0, h.d - .45) / l); this.T[0] = p[0] + x * m; this.T[2] = p[2] + z * m; } } } if (col) { const h = col.ceil(this.T[0], p[1] + .5, this.T[2], 2.4); if (h < this.T[1] + .5) this.T[1] = max(p[1] + .5, h - .5); }
    // ---- el brazo. Se encoge deprisa si ya no cabe, y sin prisa si ve venir la pared; se estira cuando lleva un rato despejado
    { let te = 1e9; if (col && on && pl.st === 'swim' && !pl.buzo) te = col.ceil(p[0], p[1] + .2, p[2], 3.2); this.bajo = te < p[1] + 3; this.alb2 = dt ? damp(this.alb2 || 0, this.bajo ? 1 : 0, 5, dt) : this.bajo ? 1 : 0; } const pit = lerp(this.pitch, max(this.pitch, .62), this.alb2), yw = this.yaw, c = cos(pit), d = [-sin(yw) * c, sin(pit), -cos(yw) * c]; let D = W, V = W;
    if (col && !this.bajo) { D = max(1.7, this.tramo(yw, W, pit)); V = D; if (dt && on && sp > 1) { const ux = v[0] / sp, uz = v[2] / sp, h = col.ray(this.T, [ux, 0, uz], sp * .9 + .4), libre = h ? max(0, h.d - .4) : 1e9; for (const t of [.22, .5, .85]) { const l = min(sp * t, libre), m = this.tramo(yw + clamp(this.gv * t, -.6, .6), W, pit, [this.T[0] + ux * l, this.T[1], this.T[2] + uz * l]); if (m < W) V = min(V, max(1.7, m) + max(0, t - .12) * 6.5); } } }
    if (!dt) { this.cd = D; this.cv = 0; } else { let a = V, q = 2.4; if (this.cd > D + .02) { a = D; q = 24; this.esp = .3; } else if (this.cd > V + .02) { q = 9; this.esp = .3; } else if ((this.esp -= dt) > 0) { a = this.cd; q = 9; }[this.cd, this.cv] = muelle(this.cd, this.cv, a, q, dt); this.cd = max(1.7, this.cd); } const E = v3.mad(this.T, d, this.cd);
    // no roza el suelo, y se empina si una loma o un murete le tapan las piernas al dúo; todo con suavidad y si el techo la deja
    if (col && dt) { let by = p[1]; if (pl.air) { const q = col.floor(p[0], p[1] + .3, p[2], 0, 5); if (q) by = q.y; } const ve = k => { const q = [p[0], by + k, p[2]], u = [E[0] - q[0], E[1] + this.alz - q[1], E[2] - q[2]], l = hypot(...u); return l < 1.2 || this.rayo(...q, u.map(n => n / l), l - .3) >= l - .31; }; if (on && !tr && this.cd > 3 && !ve(.75)) this.aso = min(3.4, this.aso + dt * 5); else if (this.aso > 0 && (this.cd <= 3 || ve(.3))) this.aso = max(0, this.aso - dt * 1.4); }
    if (col) { const q = col.floor(E[0], E[1] + .6, E[2], 0, 6); let al = max(this.aso, q ? q.y + 1.05 - E[1] : 0); if (dt && sp > 1) { const u = col.floor(E[0] + v[0] * .3, E[1] + .9, E[2] + v[2] * .3, 0, 3); if (u && u.t !== S.LEAVES) al = max(al, u.y + .8 - E[1]); } if (al > 0) { const h = col.ceil(E[0], E[1], E[2], al + .5); if (h < 1e8) al = clamp(h - .4 - E[1], 0, al); } if (dt) [this.alz, this.zv] = muelle(this.alz, this.zv, al, al > this.alz ? 10 : 3.2, dt); else { this.alz = al; this.zv = 0; } const no = q && q.t !== S.LEAVES ? q.y + .4 - E[1] : 0; if (this.alz < no) this.alz = dt ? min(no, this.alz + dt * 7) : no; E[1] += this.alz; const a = col.waterAt(E[0], E[2]); if (a > -1e8 && E[1] < a + .4 && p[1] > a - 2) E[1] = a + .4; }
    this.E = E; this.A = this.T.slice();
  }
  update(dt) {
    this.G.pl?.pun?.update(dt); this.calc(dt); let e = this.E, a = this.A, f = this.fovT; if (this.shot) { this.st += dt; const s = typeof this.shot === 'function' ? this.shot(this.st) : this.shot; e = s.eye; a = s.at; f = s.fov || .85; this.rollT = s.roll || 0; } else this.rollT = 0; const P = this.G.pl.pun; if (!this.shot && P?.k > 0) { const q = P.camara(), k = ease.io(P.k); e = v3.lerp(e, q.eye, k); a = v3.lerp(a, q.at, k); f = lerp(f, q.fov, k); }
    if (this.bt < this.bd && this.from) { this.bt += dt; const t = clamp(this.bt / this.bd), k = t * t * (3 - 2 * t); e = v3.lerp(this.from.eye, e, k); a = v3.lerp(this.from.at, a, k); f = lerp(this.from.fov, f, k); } else if (!this.shot) this.from = null;
    this.eye = e.slice(); this.at = a.slice(); this.fov = this.shot || this.from ? f : damp(this.fov, f, 6, dt); if (!this.shot && this.G.mode === 'play') this.rollT = this.G.pl.st === 'glide' ? -(this.G.pl.lean || 0) * .16 : 0; this.roll = damp(this.roll, this.rollT, 8, dt); for (const q of [this.zf, this.zr, ...this.em]) q.step(dt); if (!this.shot) for (let i = 0; i < 3; i++) { this.eye[i] += this.em[i].x; this.at[i] += this.em[i].x * .55; } if (this.sht > 0) { this.sht -= dt; const q = this.sh * clamp(this.sht * 4), t = this.G.time * 34; this.eye[0] += noise2(t, 1) * q; this.eye[1] += noise2(t, 9) * q; this.at[0] += noise2(t, 5) * q * .7; this.at[1] += noise2(t, 14) * q * .7; if (this.sht <= 0) this.sh = 0; }
  }
  get() { const r = this.roll + this.zr.x; let up = [0, 1, 0]; if (r) { const f = v3.norm(v3.sub(this.at, this.eye)), s = v3.norm(v3.cross(f, up)); up = v3.norm(v3.add(v3.mul(up, cos(r)), v3.mul(s, sin(r)))); } return this.G.cab.cabecea({ eye: this.eye, at: this.at, fov: clamp(this.fov + this.zf.x + (this.shot ? 0 : this.alb), .3, 1.5), near: .18, far: 900, up }); }
  right() { return [-cos(this.yaw), 0, sin(this.yaw)]; }
}

// Puntería de las pipas. Al encañonar, la cámara se pone al hombro y aparece un bastidor de bordar: a lo que quede dentro del aro,
// la pipa se le va sola. Se apunta con el ratón o con cualquiera de las dos palancas; con teclado, con las mismas teclas de andar.
import { clamp, lerp, damp, dampA, wrap, v3, sin, cos, smooth, abs, ease, PI, TAU, Spring } from './math.js';
export const VEL = 38; const LEJOS = 36, TINTA = [.16, .06, .12], CREMA = [2.0, 1.88, 1.55], CORAL = [2.0, .74, .34], GRIS = [.95, .90, .92], ORO = [2.0, 1.55, .50];
// a qué se le puede tirar: lo que se pega y lo que solo se rinde a una pipa
const blanco = q => (q.foe || q.diana) && q.hit && !q.dead && !q.gone && !q.off && !q.hid;
export class Punteria {
  constructor(G, pl) { this.G = G; this.pl = pl; this.k = 0; this.on = false; this.yaw = 0; this.pit = 0; this.obj = null; this.pt = [0, 0, 0]; this.r = new Spring(1, 300, 15); this.R = 14; this.gol = 0; this.ac = 0; this.d = 2.9; this.lat = .68; this.e = 0; this.eye = [0, 0, 0]; }
  F(y = this.yaw, e = this.pit) { const c = cos(e); return [sin(y) * c, sin(e), cos(y) * c]; }
  // el ojo va por encima del hombro derecho, para que Nahu no tape lo que mira
  ojo(y = this.yaw, e = this.pit) { const p = this.pl.vp || this.pl.p, F = this.F(y, e), D = this.d; return [p[0] - cos(y) * this.lat - F[0] * D, p[1] + 1.66 - F[1] * D, p[2] + sin(y) * this.lat - F[2] * D]; }
  centro(e) { return [e.p[0], e.p[1] + (e.hy ?? .7), e.p[2]]; }
  // rumbo que pone un punto en mitad del cuadro
  hacia(q) { let y = this.yaw, e = this.pit; for (let i = 0; i < 4; i++) { const v = v3.sub(q, this.ojo(y, e)), l = v3.len(v) || 1; y = Math.atan2(v[0], v[2]); e = clamp(Math.asin(clamp(v[1] / l, -1, 1)), -.75, .95); } return [y, e]; }
  entra() {
    const G = this.G, pl = this.pl, cam = G.cam, I = G.in, mira = cam.man > 0 || I.locked && !I.pad, b = mira ? wrap(cam.yaw + (cam.des || 0)) : pl.yaw; this.on = true; this.obj = null; this.d = 2.9; this.lat = .68; this.ac = 0; this.yaw = b; this.pit = mira ? clamp((.30 - cam.pitch) * .9, -.6, .8) : .03; this.r.x = 2.1; this.r.v = 0; this.va = null;
    if (this.ens) { this.yaw = wrap(b + this.ens[0]); this.pit = this.ens[1]; return; }
    // si hay algo delante, ya sale encañonado
    const t = this.busca(b); if (t) { this.obj = t; this.va = { t: 0, o: t }; } }
  // lo que se ve por delante, primero lo más centrado
  busca(yaw) { const G = this.G, pl = this.pl, m = [pl.p[0], pl.p[1] + 1.3, pl.p[2]]; let b = null, bs = 1e9; for (const q of G.lvl?.ents || []) { if (!blanco(q)) continue; const c = this.centro(q), v = v3.sub(c, m), d = Math.hypot(v[0], v[2]); if (d > 28 || d < .8) continue; const a = abs(wrap(Math.atan2(v[0], v[2]) - yaw)); if (a > .55) continue; const s = d + a * 9 + (q.foe === true ? 0 : 4); if (s < bs && this.ve(m, c, q.r || .6)) { bs = s; b = q; } } return b; }
  sale() { this.on = false; this.obj = null; this.va = null; }
  ve(m, c, r) { const v = v3.sub(c, m), l = v3.len(v) || 1, h = this.G.col.ray(m, v3.mul(v, 1 / l), l); return !h || h.d > l - r - .55; }
  update(dt) {
    const G = this.G, pl = this.pl, I = pl.mando, on = pl.st === 'gun' && !G.sinMira && (this.ens || !pl.demo && G.mode === 'play'); if (on && !this.on) this.entra(); else if (!on && this.on) this.sale(); this.k = on ? Math.min(1, this.k + dt / .24) : Math.max(0, this.k - dt / .30); if (!this.k) return; this.r.step(dt); this.gol = Math.max(0, this.gol - dt * 2.8);
    const p = pl.vp || pl.p, col = G.col, y0 = this.yaw, l = Math.hypot(I.x, I.y); if (on) {
      const fr = this.obj ? .42 : 1; this.ac = l > .15 ? Math.min(1, this.ac + dt * 1.7) : 0; const v = (.50 + 1.0 * this.ac) * fr, q = lerp(1, fr, .55); this.yaw = wrap(this.yaw - I.x * v * 1.35 * dt - I.camx * .80 * q); this.pit = clamp(this.pit + I.y * v * .85 * dt + I.camy * .80 * q, -.75, .95);
      // el imán: gira solo hacia lo que tiene dentro del aro, menos cuando se le lleva la contraria
      const o = this.obj; if (o && !o.gone && !o.dead) { const [ty, te] = this.hacia(this.centro(o)); if (this.va) { this.va.t += dt; this.yaw = dampA(this.yaw, ty, 15, dt); this.pit = damp(this.pit, te, 15, dt); if (this.va.t > .32) this.va = null; } else if (abs(I.camx) + abs(I.camy) < 1e-4) { const f = l > .15 ? .8 : 3.0; this.yaw = dampA(this.yaw, ty, f, dt); this.pit = damp(this.pit, te, f, dt); } }
    }
    // el hombro no atraviesa paredes ni suelos
    const R = [-cos(this.yaw), 0, sin(this.yaw)], F = this.F(), h0 = [p[0], p[1] + 1.55, p[2]]; if (col) { const a = col.ray(h0, R, 1.05), L = a ? Math.max(.05, a.d - .35) : .68; this.lat = damp(this.lat, Math.min(.68, L), 14, dt); const b = [p[0] + R[0] * this.lat, p[1] + 1.66, p[2] + R[2] * this.lat], c = col.ray(b, v3.mul(F, -1), 3.2), D = c ? Math.max(.55, c.d - .30) : 2.9; this.d = damp(this.d, D, D < this.d ? 34 : 7, dt); }
    const e = this.ojo(); if (col) { const f = col.floor(e[0], e[1] + 1.2, e[2], .5, 4); if (f && e[1] < f.y + .38) e[1] = f.y + .38; const w = col.waterAt(e[0], e[2]); if (w > -1e8 && e[1] < w + .35 && p[1] > w - 1) e[1] = w + .35; } this.eye = e; if (!on) return; void y0;
    // qué queda dentro del aro
    const m = pl.d.g.at('head', [0, -.03, .27]); let b = null, bs = 1e9; for (const q of G.lvl.ents) { if (!blanco(q)) continue; const c = this.centro(q), v = v3.sub(c, e), L = v3.len(v); if (L > LEJOS || v3.dot(v3.sub(c, m), F) < .4) continue; const a = Math.acos(clamp(v3.dot(v, F) / L, -1, 1)), ra = Math.atan((q.r || .6) / L), lim = ra + (q === this.obj ? .105 : .055) + (this.va?.o === q ? 2 : 0); if (a > lim) continue; const s = a - ra * .5 + L * .0015 - (q === this.obj ? .03 : 0) + (q.foe === true ? 0 : .03); if (s < bs && this.ve(m, c, q.r || .6)) { bs = s; b = q; } }
    if (b !== this.obj && !this.va) { this.obj = b; if (b) { this.r.kick(-7); G.snd.play('pasa', { v: .35, r: 1.35 }); } }
    let q; if (this.obj) { const o = this.obj, c = this.centro(o), t = v3.dist(c, m) / VEL; q = o.vel ? v3.add(c, [o.vel[0] * t, 0, o.vel[2] * t]) : c; } else { const s = v3.mad(e, F, this.d + .5), h = col?.ray(s, F, 60); q = v3.mad(s, F, h ? h.d : 46); } this.pt = q; G.ui?.sh && (G.ui.sh.seeds = Math.min(G.ui.sh.seeds, 1));
    const v = v3.sub(q, m), hz = Math.hypot(v[0], v[2]); this.e = damp(this.e, clamp(Math.atan2(v[1], hz), -.7, .9), 18, dt); pl.yaw = dampA(pl.yaw, Math.atan2(q[0] - p[0], q[2] - p[2]), 18, dt);
  }
  // hacia dónde sale la pipa. A quemarropa, recta
  rumbo(m) { const v = v3.sub(this.pt, m), l = v3.len(v); this.r.kick(6); this.pit = Math.min(.95, this.pit + .006); return l < 1 ? this.F() : v3.mul(v, 1 / l); }
  acierto() { this.gol = 1; this.r.kick(-9); this.G.snd.play('puntada', { v: .45, r: 1.5 }); }
  camara() { return { eye: this.eye, at: v3.mad(this.eye, this.F(), 8.5), fov: .80 }; }
  // ---- el bastidor
  pinta(ui) {
    const a = smooth(.30, 1, this.k); if (a < .02 || !this.on && !this.gol) return; const G = this.G, q = ui.toScreen(this.pt); if (!q) return; const o = this.obj, seco = this.pl.seeds <= 0, t = ui.t, dt = Math.min(.05, t - (this.ut || t)); this.ut = t; const f = 144 / Math.tan((G.cam.fov || .8) / 2), RR = o ? clamp((o.r || .6) * f / Math.max(1, q[2]) * 1.18, 9.5, 30) : 14; this.R = damp(this.R, RR, 16, dt); this.pr = damp(this.pr || 0, o ? 1 : 0, 18, dt);
    if (!this.sx || dt <= 0) { this.sx = q[0]; this.sy = q[1]; } const vk = o ? 26 : 60; this.sx = damp(this.sx, q[0], vk, dt); this.sy = damp(this.sy, q[1], vk, dt); const x = this.sx, y = this.sy, r = this.R * this.r.x, n = 10, c = seco ? GRIS : CREMA.map((v, i) => lerp(v, CORAL[i], this.pr)), gi = this.gi = (this.gi || 0) + dt * lerp(.4, 1.5, this.pr), L = TAU / n * lerp(.52, .86, this.pr);
    for (let i = 0; i < n; i++) { const a0 = gi + i / n * TAU, cae = seco ? 3 * abs(sin(t * 3 + i * 1.7)) : 0; hilo(ui, u => { const g = a0 + u * L; return [x + cos(g) * r, y + sin(g) * r + cae]; }, lerp(1.7, 2.1, this.pr), c, a); }
    ui.dot(x, y, 1.15, v3.mul(c, .5), a, 1.1);
    // al dar, dos puntadas en cruz, una detrás de otra
    if (this.gol > 0) { const u = 1 - this.gol, z = 7.5, al = a * smooth(0, .25, this.gol), k1 = clamp(u / .10), k2 = clamp((u - .08) / .10); for (const [s, k] of [[1, k1], [-1, k2]]) if (k > 0) hilo(ui, v => [x + s * (v * k - .5) * 2 * z, y + (v * k - .5) * 2 * z], 2.6, ORO, al, 3); }
  }
}
// una puntada: hilo redondo con su borde de tinta
function hilo(ui, f, w, c, a, n = 4) { const P = []; for (let i = 0; i <= n; i++) P.push(f(i / n)); const N = P.map((p, i) => { const q = P[Math.min(n, i + 1)], r = P[Math.max(0, i - 1)], x = q[0] - r[0], y = q[1] - r[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l, x / l, y / l]; }); for (const [e, cc, k] of [[w / 2 + 1.0, TINTA, .82], [w / 2, c, 1]]) { const ex = k < 1 ? 1.0 : 0, g = (i, s) => { const d = i === 0 ? -ex : i === n ? ex : 0; return [P[i][0] + N[i][0] * e * s + N[i][2] * d, P[i][1] + N[i][1] * e * s + N[i][3] * d]; }; for (let i = 0; i < n; i++) { const m = u => k < 1 ? cc : v3.mul(cc, .74 + .34 * sin(u / n * PI)); ui.tri4(g(i, -1), g(i + 1, -1), g(i + 1, 1), g(i, 1), m(i), m(i + 1), v3.mul(m(i + 1), k < 1 ? 1 : .84), v3.mul(m(i), k < 1 ? 1 : .84), a * k); } } }
void ease;

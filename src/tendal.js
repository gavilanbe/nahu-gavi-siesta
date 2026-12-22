// Opciones y mandos de la portada: una sábana tendida con pinzas que cae de arriba y se queda al aire, con el sol detrás.
import { Lona, Cuerda } from './tela.js'; import { Pano, pieza } from './pano.js'; import { Teatro } from './teatro.js'; import { m4, clamp, lerp, damp, smooth, sin, cos, abs, PI, Spring, noise2 } from './math.js'; import { H } from './ui.js';
const EST = { opciones: { l: 'sheet', c: [.42, .40, .92], tono: [.50, .47, 1.0], x: -84, W: 326, n: 5, per: [172, 34] }, mandos: { l: 'sheet', c: [.24, .44, .78], tono: [.30, .52, .88], x: 0, W: 512, n: 7 } }, ALZA = 330, K = .955;
export class Tendal {
  constructor(G) { this.G = G; this.P = []; this.a = null; this.t = 0; this.gp = new Spring(0, 90, 5); this.pesa = 0; this.so = new Cuerda(G.gl, 44, { l: 'rope', c: [1.05, .86, .58], k: 7, e: .10 }); }
  // tiende la página P, o recoge la que haya
  pon(P) {
    const G = this.G; if (this.a) { this.a.y.t = ALZA; this.a.baja = 0; this.a.y.k = 120; this.a.y.c = 16; } if (!P) { this.a = null; return; } const e = EST[P.id]; let q = this.P.find(o => o.id === P.id); if (!q) { const L = new Lona(G.gl, 61, 41, [-5, -11, e.W + 10, H + 16], { l: e.l, c: e.c }); q = { id: P.id, e, L, pano: new Pano(G, P, e.W, { tono: e.tono, borde: [.13, .05, .22] }), y: new Spring(ALZA, 62, 8.2), on: new Spring(0, 26, 3.2) }; this.P.push(q); } else q.pano.P = P; q.y.t = 0; q.y.k = 62; q.y.c = 8.2; q.baja = 1; this.a = q; G.snd.play('sabana', { v: .8 });
  }
  // dónde se posa Gavi en la cuerda, a la derecha de la sábana (marco)
  percha(q = this.a) { const p = q?.e.per; return p ? [p[0], p[1] + q.y.x * .9 + 26 - this.gp.x + sin(this.t * 1.3) * 1.2, 20] : null; }
  posa() { this.pesa = 1; this.gp.kick(150); this.a?.on.kick(3); }
  get abierta() { return !!this.a && this.a.y.x < 30; } get hay() { return this.P.some(q => q.y.x < ALZA - 8); }
  sopla(f = 1) { this.a?.on.kick(4 * f); }
  repite() { this.teatro?.repite(); }
  update(dt, i) {
    this.t += dt; this.gp.t = this.pesa ? 26 : 0; this.gp.step(dt); if (!this.a) this.pesa = 0; for (const q of this.P) { const v0 = q.y.v; q.y.step(dt); q.on.t = 0; q.on.step(dt); if (q.baja && q.y.x < 2 && !q.toc) { q.toc = 1; q.on.kick(-5); this.G.snd.play('cojin', { v: .5, r: .85 }); } if (!q.baja) q.toc = 0; void v0; q.pano.paso(dt, q === this.a ? i : Math.max(0, q.pano.i)); }
    const a = this.a, it = a && a.pano.P.items[i], F = a?.pano.foco && it?.teclas ? a.pano.foco : null; if (F) (this.teatro ||= new Teatro(this.G)).pon(it.demo); this.cine = damp(this.cine || 0, F ? 1 : 0, 10, dt); if (this.teatro && (F || this.cine > .02)) this.teatro.update(dt); const c = a?.pano.C[i]; if (c) { this.fx = damp(this.fx ?? c.x, c.x + Math.min(c.w, 230) / 2, 14, dt); this.fy = damp(this.fy ?? c.y, c.y - 5, 16, dt); }
  }
  forma(q) { const T = this.t, e = q.e, W = e.W, n = e.n, on = q.on.x, y0 = q.y.x, vy = clamp(q.y.v * .006, -3, 3), paso = W / (n - 1); q.L.pon((x, y) => { const k = clamp(y / H, -.04, 1.05), pk = x / paso, d = abs(pk - Math.round(pk)) * 2, cae = 4.6 * d * d * (1 - .75 * clamp(k * 3)), pl = sin(x * .118 + .7) * 2.6 * (1 - clamp(k * 2.4)) * (1 - d * .5), vi = sin(x * .017 + y * .012 - T * 1.75) * (1.0 + 5.0 * k * k) + sin(x * .035 - y * .02 - T * 2.6) * 1.5 * k, bo = on * 9 * k * k + vy * -7 * k; return [(x - W / 2) * K * (1 + .0 * k) + sin(T * 1.1 + y * .02) * 1.2 * k, (H / 2 - y) * K - cae + y0 + bo * .12 + 1.5 * k * sin(T * 1.75 - x * .02), 26 + pl + vi + bo + 14 * k * k]; }); }
  punto(x, y) { return this.a.L.pt(x, y); }
  // en pantallas poco anchas, la de los mandos se encoge un poco para no comerse el margen
  sitio(q) { const s = q.id === 'mandos' ? clamp(.94 + (this.G.gl.asp - 1.5) * .26, .94, 1) : 1; return m4.trs([q.e.x - (1 - s) * 40, 0, 0], [0, 0, 0], s); }
  // antes de dibujar la escena
  pinta() { for (const q of this.P) if (q.y.x < ALZA - 8) { q.pano.pinta(null); this.forma(q); } if (this.teatro && this.cine > .02) this.teatro.pinta(); }
  draw(F, luz) {
    const gl = this.G.gl, T = this.t; for (const q of this.P) { if (q.y.x > ALZA - 8) continue; const e = q.e, M = m4.mul(F, this.sitio(q)), FM = M, a = q === this.a, X = Math.hypot(F[0], F[1], F[2]), f = a ? m4.pt(FM, q.L.pt(this.fx || 60, this.fy || 60)) : null, z = m4.dir(F, [0, 0, 1]), p = f && [f[0] + z[0] * 230, f[1] + z[1] * 230 + X * 40, f[2] + z[2] * 230], d = f && [f[0] - p[0], f[1] - p[1], f[2] - p[2]], l = d && Math.hypot(...d);
      q.L.draw(FM, { pag: q.pano.pag, tejido: [.018, .018, 0, 0], rug: .8, ...luz, pasa: [.34, .17, .13], sinsol: 1, linterna: f ? { p, d: d.map(v => v / l), a: .42, k: .34 * (1 - this.cine * .7), c: [1.2, .92, .66] } : null, sombras: q.id === 'mandos' && this.teatro ? { ...this.teatro.sombra(q.pano.foco, [2.0, 1.42, .84]), k: this.cine } : null });
      q.pano.aguja(FM, q.L); q.pano.piezas(FM, q.L, { luz: [2.1, 1.35, .75] }); gl.setKind(0); q.pano.planas();
      const W = e.W, n = e.n, Q = [], C = Array.from({ length: n }, (_, i) => { const b = q.L.pt(i * W / (n - 1), -8); return [b[0], b[1] + 2.2, b[2] - 1.5]; }), a0 = C[0], z0 = C[n - 1], g = this.percha(q); C.unshift([a0[0] - 60, a0[1] + 14, a0[2] - 6]); if (g) C.push([g[0] - e.x, g[1], g[2]], [e.per[0] - e.x + 116, lerp(g[1], z0[1] + 14, .8), z0[2] - 8]); else C.push([z0[0] + 60, z0[1] + 14, z0[2] - 6]); const m = C.length - 1; for (let i = 0; i < 44; i++) { const u = i / 43 * m, j = Math.min(m - 1, u | 0), f = u - j, a = C[j], b = C[j + 1], co = j === 0 || j >= n ? (g && j >= n ? 3 : 0) : 1.6; Q.push(m4.pt(FM, [lerp(a[0], b[0], f), lerp(a[1], b[1], f) - co * sin(f * PI), lerp(a[2], b[2], f)])); } this.so.pon(Q, X * 1.35); this.so.draw(null, { ...luz, sinsol: 1 });
      const A = pieza(this.G, 'pinza'); for (let i = 0; i < n; i++) { const x = clamp(i * W / (n - 1), 3, W - 3); A.mat.set(m4.mul(FM, q.L.en(x, -4.5, 1.2, 15, sin(i * 2.3) * .16 + .03 * sin(T * 2 + i)))); A.tint = [1, 1, 1, 1]; A.draw({ ds: true, sin: true }); } }
  }
  zonas(aP) { const q = this.a; if (!this.abierta) return null; const M = this.sitio(q); return q.pano.zonas((x, y) => aP(m4.pt(M, q.L.pt(x, y)))); }
  libera() { for (const q of this.P) { q.L.libera(); q.pano.libera(); } this.so.libera(); this.teatro?.libera(); this.P = []; }
}
void smooth; void cos; void PI; void noise2;

// La mantita como telón: sube y lo tapa todo, o se lleva de un tirón lo que hubiera en pantalla.
import { Lona } from './tela.js'; import { H } from './ui.js'; import { clamp, lerp, sin, cos, PI, ease, smooth, abs } from './math.js';
const PL = [.0125, .0125, 0, 0], LUZ = { sun: [-.42, .60, .68], sunc: [.95, .84, .70], amb: [.62, .58, .66], ambg: [.40, .32, .42], rim: [0, 0, 0] };
export class Velo {
  // modo: 'sube' tapa el juego; 'tira' se lleva la foto (o: {foto, alFinal})
  constructor(G, modo, o = {}) { this.G = G; this.modo = modo; this.o = o; this.t = 0; this.d = o.d || (modo === 'sube' ? .24 : .46); const W = this.W = G.ui.W; this.L = new Lona(G.gl, modo === 'sube' ? 40 : 33, modo === 'sube' ? 22 : 45, [0, 0, W, H], { l: 'plaid' }); this.lado = o.lado ?? 1; this.osc = 0; }
  get k() { return clamp(this.t / this.d); }
  update(dt) { this.t += dt; if (this.t >= this.d && !this.fin) { this.fin = 1; this.o.alFinal?.(); if (this.modo === 'tira') this.quita(); } }
  quita() { if (this.G.velo === this) this.G.velo = null; this.L.libera(); this.L = null; }
  draw() {
    if (!this.L) return; const W = this.W, k = this.k, t = this.t, gl = this.G.gl;
    if (this.modo === 'sube') { const e = ease.out(k), top = u => lerp(-24, H + 46, e) - 26 * cos((u - .5) * 5.2 + 1.1 * (1 - k)) * (1 - k * .8) + 12 * sin(u * 13 + t * 18) * (1 - k); this.L.pon((x, y, u, v) => { const Y = top(u), q = v * v, f = sin(u * 21 + v * 2.2 + t * 7), g = sin(u * 9.5 - v * 3 + t * 5); return [x * 1.14 - W * .07 + f * 5, Y - v * (H + 96), (8 * f + 15 * g) * (.35 + .65 * v) + 26 * Math.exp(-(((v - .05) / .07) ** 2)) + 30 * q]; }); const s = lerp(1, .10, smooth(.45, 1, k)); this.L.draw(null, { tejido: PL, rug: .8, ...LUZ, sunc: LUZ.sunc.map(q => q * s), amb: LUZ.amb.map(q => q * s), ambg: LUZ.ambg.map(q => q * s), pasa: [.16 * s, .09 * s, .06 * s] }); return; }
    // se agarra de abajo y se echa hacia arriba: lo de abajo da la vuelta y enseña los cuadros
    const F = this.o.foto, e = ease.in(k) * .35 + k * .65, R = 24, la = this.lado; this.L.pon((x, y, u, v) => { const f = (1.10 - 1.42 * e + .20 * e * la * (u - .5) * 2 + .05 * sin(u * 6 + 1) * e) * H, d = y - f; let Y, z = 0; if (d <= 0) { Y = H - y; z = 10 * smooth(-60, 0, d) * sin(u * 14 + t * 22) * .5; } else if (d < PI * R) { const a = d / R; Y = H - f - sin(a) * R; z = (1 - cos(a)) * R; } else { Y = H - f + (d - PI * R); z = 2 * R + 9 * sin(u * 17 + d * .03 + t * 16); } return [x + (d > 0 ? d * .10 * la : 0) + abs(d) * .02 * (u - .5), Y, z]; });
    this.L.draw(null, { pag: { x: 0, y: 0, w: W, h: H, W: F.W, H: F.H, t: F.t }, foto: smooth(0, .12, k), tejido: PL });
  }
}

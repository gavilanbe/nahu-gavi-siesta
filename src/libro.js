// El libro de tela: dos tapas acolchadas, hojas de paño con su vivo alrededor y una que se pasa. Lo que lleva cada hoja
// lo dice hojas.js. Medidas de interfaz, con el lomo en el origen: x a la derecha, y arriba y z hacia quien lee.
import { Lona, Cojin, Cuerda, Pagina } from './tela.js'; import { pieza } from './pano.js'; import { m4, v3, clamp, lerp, damp, sin, cos, PI, TAU, abs, ease, smooth, noise2, Spring } from './math.js';
export const PW = 204, PH = 196; const NX = 33, NY = 23, DS = PW / (NX - 1), CANTO = 58;
// ángulo de la hoja a cada distancia del lomo: tumbada sale del pliegue hacia arriba y se tiende
const F0 = Array.from({ length: NX }, (_, i) => .98 * Math.exp(-(i + .5) * DS / 15) - .042);
const perfil = (u, k, on, t, O) => { let x = 0, z = 0; const v = clamp(u - .13 * k * sin(PI * clamp(u))), e = ease.io(v), q = sin(PI * v); for (let i = 0; i < NX; i++) { const s = i / (NX - 1), w = v <= 0 ? 0 : v >= 1 ? 1 : clamp(e + .20 * sin(TAU * v) * s ** 1.2), a = lerp(F0[i], PI - F0[i], w) + q * (.16 * sin(s * 7 - t * 11 + k) * s + .07 * sin(s * 15 - t * 17)) + on * .030 * sin(s * 5 - t * 1.7 + k * 2) * s; O[i * 3] = x; O[i * 3 + 1] = z; O[i * 3 + 2] = a; x += cos(a) * DS; z += sin(a) * DS; } return O; };
// ---- una hoja: su página pintada, su paño y su vivo. Quien la rellena hereda de aquí
export class Hoja {
  constructor(G, { l = 'sheet', c = [1, .95, .84], vivo = [1, .42, .34], te = [.075, .075, 0, 0], rug = .75 } = {}) { this.G = G; this.C = []; this.te = te; this.rug = rug; this.t = 0; this.L = new Lona(G.gl, NX, NY, [0, 0, PW, PH], { l, c }); this.vivo = new Cuerda(G.gl, CANTO, { l: 'fieltro', c: vivo, k: 6, e: .09 }); this.pag = new Pagina(G.gl, PW, PH, 4, 0, 0); this.O = new Float32Array(NX * 3); this.b = new Spring(0, 300, 15); this.sel = null; }
  clave() { return ''; } telas() { } hilos() { } piezas() { } rel() { return 0; } paso() { }
  pinta() { this.pag.pinta(this.G, this.clave(), p => this.telas(p), p => this.hilos(p)); }
  // cara: 1, la que se ve a la derecha; -1, la de la izquierda · u: cuánto se ha pasado
  pon(cara, u, on, t) {
    const O = this.O, s = this.sel, b = this.b.x; let fila = -1; this.cara = cara; this.L.pon((x, y) => { const k = y / PH; if (y !== fila) { fila = y; perfil(u, 1 - k, on, t, O); } const i = Math.round((cara > 0 ? x : PW - x) / DS) * 3, a = O[i + 2], d = Math.min(x, PW - x, y, PH - y); let h = .9 + 2.6 * smooth(0, 13, d) + .8 * noise2(x * .04 + 7, y * .05) + this.rel(x, y); if (s) { const dx = (x - s[0]) / s[2], dy = (y - s[1]) / s[3]; if (abs(dx) < 1.7 && abs(dy) < 2.4) h += 6.5 * b * Math.exp(-(dx ** 4) - dy * dy); } h *= cara; return [O[i] - sin(a) * h, PH / 2 - y, O[i + 1] + cos(a) * h]; });
    const Q = [], n = CANTO - 1, lar = PW * 2 + PH; for (let i = 0; i <= n; i++) { const q = i / n * lar, x = q < PW ? q : q < PW + PH ? PW : lar - q, y = q < PW ? 0 : q < PW + PH ? q - PW : PH, w = cara > 0 ? x : PW - x; Q.push(this.L.pt(w, y)); } this.vivo.pon(Q, 1.75);
  }
  draw(M, o) { this.L.draw(M, { pag: this.pag, tejido: this.te, rug: this.rug, ...o, ...this.luces?.(o) }); this.vivo.draw(M, o); }
  libera() { this.pag.libera(); this.L.libera(); this.vivo.libera(); }
}
// ---- el libro
export class Libro {
  constructor(G) {
    const gl = G.gl; this.G = G; this.u = 1; this.lado = 0; this.t = 0; this.a = null; this.de = null; this.on = new Spring(0, 40, 4); this.cin = new Spring(0, 26, 3.2);
    this.tapa = [-1, 1].map(() => new Cojin(gl, PW + 15, PH + 17, { d: 5.5, l: 'fieltro', c: [.86, .20, .30], cc: [1.0, .72, .30], rc: 2.5 })); this.taco = [[1.0, .62, .36], [.42, .80, .74]].map(c => new Cojin(gl, PW + 2, PH + 2, { d: 2.6, l: 'fieltro', c, cc: v3.mul(c, .82), rc: 1.7 }));
    this.lazo = Array.from({ length: 4 }, () => new Cuerda(gl, 15, { l: 'wool', c: [1.0, .86, .50], k: 7, e: .12 })); this.lazo.forEach((q, i) => { const y = [76, 28, -26, -74][i], Q = []; for (let k = 0; k < 15; k++) { const a = -.5 + k / 14 * (PI + 1); Q.push([cos(a) * -11, y + (k - 7) * .35, 1 + sin(a) * 9.5]); } q.pon(Q, 1.9); }); this.cinta = new Lona(gl, 4, 34, [0, 0, 10, 260], { l: 'sheet', c: [1.0, .30, .32] });
  }
  // de golpe, o pasando la hoja
  pon(a) { this.a = a; this.de = null; this.u = 1; this.lado = 0; }
  pasa(a, lado = 1, dur = .52) { if (a === this.a) return; this.de = this.a; this.a = a; this.lado = lado; this.u = 0; this.dur = dur; this.on.kick(2.4 * lado); this.cin.kick(-3 * lado); }
  get pasando() { return this.u < 1 && !!this.de; }
  // las que se ven ahora: [hoja, cara, cuánto se ha pasado]
  vistas() { const { a, de, u } = this; if (!this.pasando) return [[a.i, -1, 1], [a.d, 1, 0]]; const v = this.lado > 0 ? u : 1 - u; return this.lado > 0 ? [[de.i, -1, 1], [a.d, 1, 0], [de.d, 1, v], [a.i, -1, v]] : [[a.i, -1, 1], [de.d, 1, 0], [a.d, 1, v], [de.i, -1, v]]; }
  update(dt) { this.t += dt; this.on.step(dt); this.cin.step(dt); if (this.u < 1) { const a = this.u; this.u = Math.min(1, this.u + dt / this.dur); if (a < .82 && this.u >= .82) { this.on.kick(-1.6 * this.lado); this.cin.kick(2.4); this.G.snd.play('cojin', { v: .5, r: .92 }); } if (this.u >= 1) this.de = null; } for (const h of new Set([this.a.i, this.a.d, this.de?.i, this.de?.d])) if (h) { h.t += dt; h.b.step(dt); h.paso(dt); } }
  // antes de dibujar la escena: páginas pintadas y paños en su sitio
  forma() { const on = 1 + abs(this.on.x) * 9; for (const [h, c, u] of this.vistas()) { h.pinta(); h.pon(c, u, on, this.t); } const T = this.t, c = this.cin.x; this.cinta.pon((x, y) => { const w = x - 5, f = clamp((y - 214) / 46), ab = smooth(188, 214, y), h = lerp(12.5, -3, ab); return [4 + w + 3 * sin(y * .018) + c * 5 * f + sin(T * 1.2 + y * .03) * 2.2 * f, PH / 2 + 9 - y + f * 2, h * smooth(-2, 14, y) + 1.4 * sin(y * .09 + T) * f + (abs(w) > 4 ? -.8 : .4)]; }); }
  draw(M, o) {
    const tap = { ...o, tejido: [.05, .05, 0, 0], rug: .9 }; for (const [i, s] of [[0, -1], [1, 1]]) { this.tapa[i].draw(m4.mul(M, m4.trs([s * (PW / 2 + 5.5), 0, -13.5], [0, 0, 0])), tap); this.taco.forEach((q, k) => q.draw(m4.mul(M, m4.trs([s * (PW / 2 + 5.2 - k * 2.6), -1.6 + k * .8, -7 + k * 3], [0, 0, s * .004 * (k ? 1 : -1)])), tap)); }
    for (const [h] of this.vistas()) h.draw(M, o); for (const q of this.lazo) q.draw(M, o); this.cinta.draw(M, { ...o, tejido: [.05, .05, 0, 0], rug: .5 });
  }
  libera() { for (const q of [...this.tapa, ...this.taco, ...this.lazo, this.cinta]) q.libera(); }
}
void damp; void pieza;

// Los carteles de entrada: una tela bordada que cuelga de un palo con dos cuerdas. Cae de arriba, se mece y se va de un tirón.
// La de los jefes va entre dos palos y sube desde abajo, como en un desfile: alguien la lleva, y se nota al andar.
import { Lona, Pagina, Cuerda, HILO } from './tela.js'; import { pieza } from './pano.js'; import { TILE } from './tiles.js'; import { m4, clamp, lerp, damp, smooth, sin, cos, abs, PI, Spring } from './math.js'; const H = 288;
// cada sitio con su tela, su cenefa y su parche; los jefes llevan la suya
const SITIO = {
  Modorra: { c: [.60, .15, .27], cen: 'aguayo', cc: [1.05, 1.05, 1.05], ce: .030, par: 'zeta', pc: [1.9, 1.7, 2.0] },
  'Huerta Duermevela': { c: [.30, .20, .50], cen: 'vichy', cc: [.72, 1.25, .42], ce: .045, par: 'girasol', pc: [1.9, 1.9, 1.9] },
  'Cala Legaña': { c: [.08, .30, .50], cen: 'towel', cc: [1.05, 1.05, 1.05], ce: .040, par: 'burbuja', pc: [2, 2, 2] },
  'Faro Desvelado': { c: [.17, .12, .36], cen: 'moons', cc: [1.1, 1.1, 1.1], ce: .040, par: 'espiral', pc: [1.8, 1.6, 1.1] },
  'DON OCTAVIO': { c: [.32, .10, .34], cen: 'sucker', cc: [1.1, 1.0, 1.1], ce: .050 }, 'DON KIKIRIKÍ': { c: [.55, .11, .12], cen: 'bars', cc: [1.1, 1.05, 1.0], ce: .040, par: 'nota', pc: [2, 1.7, 1.0] }, 'DOÑA OJERIZA': { c: [.20, .10, .34], cen: 'papel', cc: [1.15, 1.1, 1.15], ce: .030 },
}, LUZ = { sun: [-.42, .60, .68], sunc: [.95, .84, .70], amb: [.62, .58, .66], ambg: [.40, .32, .42], rim: [0, 0, 0] };
export class Pancarta {
  static vale(b) { return !!SITIO[b.s]; }
  constructor(G, b) {
    this.G = G; this.b = b; const gl = G.gl, ui = G.ui, W = ui.W, e = this.e = SITIO[b.s], par = e.par ? 25 : 0, lim = W - 84 - par * 2; let k = (b.k || 30) * 1.08, tw = ui.width(b.s, 't', k); if (tw > lim) { k *= lim / tw; tw = lim; } const ks = 15, sw = b.s2 ? ui.width(b.s2, 'd', ks) : 0;
    const w = this.w = Math.max(tw + 38 + par * 2, sw + 44), h = this.h = k * 1.0 + (b.s2 ? 21 : 0) + 29; this.k = k; this.ks = ks; this.tw = tw; this.top = Math.max(18, (b.y || 92) - k * .92 - 10); this.t = 0; this.n = Math.max(6, Math.round(w / 34)); this.jefe = this.top > 110; this.o = new Spring(this.jefe ? H - this.top + 40 : this.top + h + 50, 84, 10.5); this.gi = new Spring(.10 * (Math.random() < .5 ? -1 : 1), 26, 2.3); this.on = new Spring(0, 40, 4); this.o.t = this.gi.t = 0;
    this.L = new Lona(gl, 57, 21, [0, 0, w, h], { l: 'sheet', c: e.c }); this.pg = new Pagina(gl, w, h, 5); this.so = [0, 1].map(() => new Cuerda(gl, 10, { l: 'rope', c: [1.05, .86, .58], k: 7, e: .10 })); this.pinta(); G.snd.play('soga', { v: .55, r: 1.1 });
  }
  pinta() {
    const { w, h, e, b, k, tw } = this, y0 = 9 + k * .88, par = e.par; this.pg.pinta(this.G, 'x', p => { p.remiendo(w / 2, h - 9.2, w + 6, 11.5, { l: e.cen, c: e.cc, e: e.ce, r: 1.4, ex: 40, irr: .2, bajo: .86 }); if (par) for (const s of [-1, 1]) { const x = w / 2 + s * (tw / 2 + 21), y = 9 + k * .50; p.disco(x, y, 12, [e.c[0] * .55, e.c[1] * .55, e.c[2] * .55], 1, 'sheet'); p.icon(par, x, y, par === 'zeta' || par === 'nota' ? 8 : 10, e.pc, 1, s * .12); } }, p => {
      p.puntadas([[5, 5], [w - 5, 5]], { c: HILO.oro, paso: 6.6, largo: 4.3, g: .85 }); p.puntadas([[4, h - 17.5], [w - 4, h - 17.5]], { c: HILO.oro, paso: 5.4, largo: 3.2, g: .8 });
      if (par) for (const s of [-1, 1]) { const x = w / 2 + s * (tw / 2 + 21), y = 9 + k * .50, Q = []; for (let i = 0; i < 24; i++) Q.push([x + cos(i / 24 * 2 * PI) * 11.4, y + sin(i / 24 * 2 * PI) * 11.4]); p.puntadas(Q, { c: HILO.crema, paso: 5.2, largo: 3.0, g: .7, cierra: 1 }); }
      p.borda(b.s, w / 2, y0, { f: 't', k, al: .5, c: b.c || '#fff4d2', c2: b.c2 || '#ffbe4a', b: [.10, .03, .12], g: 1.5 }); if (b.s2) p.borda(b.s2, w / 2, y0 + 19.5, { k: this.ks, al: .5, c: [1.0, .95, .84], b: [.10, .03, .12], g: .8 }); });
  }
  get fin() { return this.ido && this.o.x > (this.jefe ? H - this.top + 20 : this.top + this.h + 34); }
  update(dt) {
    const b = this.b, T = this.t += dt, G = this.G, viva = G.ui.banner === b && b.t < b.d - .40; if (!viva && !this.ido) { this.ido = 1e-4; this.o.v = -120; this.on.kick(6); } if (this.ido) { this.ido += dt; if (this.ido > .11 && this.o.t === 0) { this.o.t = this.jefe ? H - this.top + 80 : this.top + this.h + 90; this.o.k = 190; this.o.c = 15; G.snd.play('sabana', { v: .5, r: 1.35 }); } }
    const v0 = this.o.v; this.o.step(dt); if (!this.toc && this.o.x < 1) { this.toc = 1; this.gi.kick(.55 * Math.sign(this.gi.x || 1)); this.on.kick(9); G.snd.play('cojin', { v: .55, r: .9 }); } this.gi.step(dt); this.on.step(dt); void v0; void T;
  }
  coloca() {
    const { w, h, L, n } = this, t = this.t, o = this.o.x, W = this.G.ui.W, la = this.top + 46, vy = clamp(this.o.v * .012, -5, 5), on = this.on.x; if (this.jefe) return this.lleva(on); this.M = m4.mul(m4.trs([W / 2, H + 46 + o, 0], [0, 0, this.gi.x * .55 + .008 * sin(t * 1.3)]), m4.trs([0, -la, 0])); const np = Math.max(3, Math.round(w / 92)); this.np = np;
    L.pon((x, y, u, v) => { const d = abs(u * np - Math.round(u * np)) * 2, cae = 2.6 * (1 - d) * 0 + 2.4 * d * d * (1 - v), pic = 5.6 * abs(sin(u * PI * n)) ** .75 * smooth(.70, 1, v); return [x - w / 2 + sin(t * 1.6 + v * 2) * 1.2 * v, 1.5 - cae - y * (1 + .05 * on * v) - pic * 1 - vy * -1.6 * v * v, 3 + (sin(x * .046 - t * 3.0) * 2.0 + sin(x * .021 + t * 1.7) * 1.8) * (.25 + .75 * v) + on * 2.2 * v + 1.4 * sin(x * .16) * (1 - v)]; });
  }
  // entre dos palos: el borde de arriba cuelga en curva y el aire la infla por el centro
  lleva(on) {
    const { w, L, n } = this, t = this.t, lb = H - this.top + 40, paso = abs(sin(t * 4.6)) * 1.8 * clamp(1 - this.o.x / 30); this.M = m4.mul(m4.trs([this.G.ui.W / 2, H - this.top - this.o.x + paso - lb, 0], [0, 0, this.gi.x * .22 + .006 * sin(t * 4.6)]), m4.trs([0, lb, 0]));
    L.pon((x, y, u, v) => { const m = sin(u * PI), pic = 5.6 * abs(sin(u * PI * n)) ** .75 * smooth(.70, 1, v); return [x - w / 2, -4.2 * m * (1 - v * .4) - y * (1 + .04 * on * m) - pic, 2 + (sin(x * .040 - t * 3.6) * 3.4 + sin(x * .019 + t * 2.1) * 2.6 + 4 + on * 3) * m]; });
  }
  sombra(ui) { const q = clamp(1 - this.o.x / 60) * .42; if (q < .02) return; const w = this.w, h = this.h, x = ui.W / 2 - w / 2 - 20, y = this.top - 8; ui.rect(x, y, w + 40, h + 34, [0, 0, 0], q, null, TILE.blob); }
  draw() {
    this.coloca(); const { w, h, L, M, G } = this, pon = (n, Q) => { const a = pieza(G, n); a.mat.set(m4.mul(M, Q)); a.tint = [1, 1, 1, 1]; a.draw({ ds: true, sin: true }); };
    if (this.jefe) { const lb = H - this.top + 40; for (const s of [-1, 1]) { pon('palo', m4.trs([s * (w / 2 + 3), 10 - lb / 2, 0], [0, 0, PI / 2], [lb + 20, 2.6, 2.6])); pon('bolo', m4.trs([s * (w / 2 + 3), 21, 0], [0, 0, 0], 4.6)); } L.draw(M, { pag: this.pg, tejido: [.020, .020, 0, 0], rug: .55, ...LUZ, pasa: [.05, .03, .04] }); for (const s of [-1, 1]) for (const v of [.10, .5, .86]) pon('pinza', L.en(s < 0 ? 2.5 : w - 2.5, h * v, 1.4, 14, s * PI / 2 + sin(v * 9) * .12)); return; }
    pon('palo', m4.trs([0, 0, 0], [0, 0, 0], [w + 30, 2.3, 2.3])); for (const s of [-1, 1]) pon('bolo', m4.trs([s * (w / 2 + 16), 0, 0], [0, 0, 0], 4.1));
    L.draw(M, { pag: this.pg, tejido: [.020, .020, 0, 0], rug: .55, ...LUZ, pasa: [.05, .03, .04] }); for (let i = 0; i <= this.np; i++) pon('pinza', L.en(clamp(i / this.np * w, 7, w - 7), .5, 1.2, 15, sin(i * 2.3) * .14)); [0, 1].forEach(i => { const s = i ? 1 : -1, Q = []; for (let j = 0; j < 10; j++) { const u = j / 9; Q.push(m4.pt(M, [s * (w / 2 + 7) + sin(this.t * 2.2 + u * 5 + i) * .7 * sin(u * PI), lerp(-3, this.top + 60, u), 1])); } this.so[i].pon(Q, 1.35); this.so[i].draw(null, { ...LUZ, tejido: [1, 1, 0, 0] }); });
  }
  libera() { this.L.libera(); this.pg.libera(); this.so.forEach(s => s.libera()); }
}
void damp;

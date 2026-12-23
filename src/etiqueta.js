// La etiqueta de lo recién aprendido: una cinta tejida que llega enrollada, se desenrolla de un tirón y la aguja la
// remata por debajo. Dice cómo se llama y con qué se hace. Al irse, se vuelve a enrollar y se guarda.
import { Lona, Pagina, HILO } from './tela.js'; import { Hilvan } from './pano.js'; import { PODER, RECADO } from './poderes.js'; import { TILE } from './tiles.js'; import { m4, clamp, smooth, sin, cos, PI, ease, Spring } from './math.js'; const H = 288;
const LUZ = { sun: [-.42, .60, .68], sunc: [.95, .84, .70], amb: [.66, .62, .70], ambg: [.44, .36, .46], rim: [0, 0, 0] };
export class Etiqueta {
  constructor(G, k) {
    const P = PODER[k] || RECADO[k], ui = G.ui, gl = G.gl, n = a => G.in.name(a); this.G = G; this.P = P; this.t = 0; this.ido = 0; const F = this.F = P.teclas(n, G), kt = this.kt = 27, tw = this.tw = ui.width(P.t, 't', kt); this.fw = F.map(f => this.ancho(ui, f));
    const w = this.w = Math.max(tw, ...this.fw) + 96, h = this.h = 40 + F.length * 19 + 5; this.y0 = H - 24 - h - 12; this.L = new Lona(gl, 81, 16, [0, 0, w, h], { l: 'sheet', c: P.c }); this.juego = new Spring(0, 90, 13); this.pg = new Pagina(gl, w, h, 5); this.k = 0; this.v = new Spring(0, 150, 9); this.v.t = 0; this.sal = new Spring(1, 120, 13); this.sal.t = 0; this.hil = new Hilvan(G); this.pinta(); G.snd.play('zas', { v: .5, r: 1.3 });
  }
  ancho(ui, f) { let x = 0; for (const q of f) x += (q === '+' || q.s ? ui.width(q.s || '+', 'd', 15) : Math.max(17, ui.width(q, 'd', 15) + 11)) + 5; return x - 5; }
  pinta() {
    const { w, h, P, F, kt, tw } = this, c = P.c, y0 = 31; this.pg.pinta(this.G, 'x', p => {
      for (const s of [0, 1]) p.remiendo(s ? w - 15 : 15, h / 2, 34, h + 14, { l: P.l, c: P.k, e: .05, r: .5, ex: 40, irr: 0, bajo: .80 });
      F.forEach((f, i) => { let x = w / 2 - this.fw[i] / 2; const y = y0 + 20 + i * 19; for (const q of f) { if (q === '+' || q.s) { x += p.width(q.s || '+', 'd', 15) + 5; continue; } const a = Math.max(17, p.width(q, 'd', 15) + 11); p.remiendo(x + a / 2, y - 4.8, a, 16.4, { l: 'white', c: '#fff0d0', r: 1.7, ex: 6, sem: i + x, bajo: .70 }); x += a + 5; } });
    }, p => {
      for (const y of [4, h - 4]) p.puntadas([[36, y], [w - 36, y]], { c: HILO.oro, paso: 5.6, largo: 3.6, g: .8 }); for (const x of [34.5, w - 34.5]) p.puntadas([[x, 2], [x, h - 2]], { c: HILO.crema, paso: 5, largo: 3.2, g: .8 }); for (const s of [-1, 1]) p.icon(P.i, w / 2 + s * (tw / 2 + 14), 21.5, P.ir || 9, [1.9, 1.6, 1.0], 1, s * (P.ig ?? 0));
      p.borda(P.t, w / 2, y0, { f: 't', k: kt, al: .5, c: '#fff6dc', c2: '#ffd070', b: [c[0] * .28, c[1] * .28, c[2] * .32], g: 1.4 });
      F.forEach((f, i) => { let x = w / 2 - this.fw[i] / 2; const y = y0 + 20 + i * 19; for (const q of f) { const s = q === '+' || q.s; if (s) { const t = q.s || '+'; p.borda(t, x, y, { k: 15, c: [1, .95, .84], b: [c[0] * .3, c[1] * .3, c[2] * .34], g: .8 }); x += p.width(t, 'd', 15) + 5; continue; } const a = Math.max(17, p.width(q, 'd', 15) + 11); p.text(q, x + a / 2, y, { f: 'd', k: 15, al: .5, c: [.26, .10, .20] }); x += a + 5; } });
    });
  }
  vete() { if (!this.ido) { this.ido = 1e-4; this.G.snd.play('zas', { v: .4, r: 1.6 }); } }
  get fin() { return this.ido > .62; }
  update(dt) {
    const T = this.t += dt, G = this.G; if (this.ido) { this.ido += dt; this.k = 1 - ease.in(clamp(this.ido / .30)); if (this.ido > .24) this.sal.t = 1.5; } else { const k0 = this.k; this.k = ease.out(clamp((T - .10) / .36)); if (k0 < 1 && this.k >= 1) { this.v.kick(16); G.snd.play('sabana', { v: .5, r: 1.5 }); this.hil.va(this.w / 2 - this.tw / 2, 35.5, this.tw); G.snd.play('puntada', { v: .6 }); } }
    this.v.step(dt); this.sal.step(dt); const jug = G.mode === 'play'; this.juego.t = jug || this.arriba ? 1 : 0; this.juego.step(dt); { const j = this.juego.x; this.e = 1 - .22 * j; this.yv = this.y0 + (9 - this.y0) * j; } if (jug && !this.ido) { this.vis = (this.vis || 0) + dt; if (!this.hecho && this.P.uso?.(G.pl)) this.hecho = this.vis; if (this.vis > 11 || this.hecho && this.vis > this.hecho + 1.4) this.vete(); } if (this.hil.b) this.hil.paso(dt);
  }
  coloca() {
    const { w, h, L, k, t } = this, X0 = Math.max(1, k * w), r = 3.4 + 3.6 * (1 - k), v = this.v.x; const j = this.juego.x, e = this.e ?? 1, y0 = this.yv ?? this.y0; this.M = m4.trs([this.G.ui.W / 2 - w / 2 * e, H - y0 - this.sal.x * (h + 60) * (1 - 2 * j), 0], [0, 0, -.012 + .006 * sin(t * 1.7)], e);
    const cola = u => 13 * (1 - Math.abs(2 * u - 1)); L.pon((x, y, u) => { x = Math.max(cola(u), Math.min(w - cola(u), x)); if (x <= X0) { const e = smooth(0, 40, X0 - x) * u, on = (sin(x * .05 - t * 3.2) * 1.3 + sin(x * .023 + t * 2) * 1.1) * k; return [x, -y - v * .10 * e * sin(u * PI) - 1.4 * sin(u * PI), 3 + on + v * .12 * u]; } const a = (x - X0) / r, q = r * (1 - Math.min(.55, a * .012)); return [X0 + sin(a) * q, -y - 1.4 * sin(u * PI), 3 + r - cos(a) * q]; });
  }
  sombra(ui) { const q = clamp(1 - this.sal.x) * .40 * smooth(.02, .3, this.k); if (q < .02) return; const e = this.e || 1; ui.rect(ui.W / 2 - this.w / 2 * e - 22, (this.yv ?? this.y0) - 4, this.w * e * this.k + 44, this.h * e + 28, [0, 0, 0], q, null, TILE.blob); }
  draw() { if (this.k < .004 && this.t > .2) return; this.coloca(); this.L.draw(this.M, { pag: this.pg, tejido: [.020, .020, 0, 0], rug: .55, ...LUZ, pasa: [.05, .03, .04] }); if (this.hil.b && this.k > .98) this.hil.draw(this.M, this.L); }
  libera() { this.L.libera(); this.pg.libera(); this.hil.libera(); }
}

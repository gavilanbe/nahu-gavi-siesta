// La persiana de la siesta. Baja a tirones sobre lo que se esté viendo, y con ella la sombra corre por el suelo del
// mundo hasta dejarlo todo en rendijas. Del listón cuelga la etiqueta de la almohada: cómo se llama esta siesta.
import { Actor } from './actor.js'; import { Lona, Pagina, HILO } from './tela.js'; import { pieza } from './pano.js'; import { TILE } from './tiles.js'; import { m4, v3, clamp, lerp, smooth, sin, cos, abs, PI, TAU, ease, Spring } from './math.js'; const H = 288;
const LUZ = { sun: [-.30, .52, .80], sunc: [.62, .54, .46], amb: [.52, .46, .60], ambg: [.40, .32, .44], rim: [0, 0, 0] }, ALTO = 12.6;
// cada mundo, su pintura
const PINTURA = { modorra: [.11, .33, .23], huerta: [.60, .30, .07], cala: [.07, .25, .47], faro: [.46, .09, .10] };
export class Persiana {
  // nombre: cómo se llama la siesta · hasta: lo que tapa de la pantalla
  constructor(G, nombre, { hasta = 50 } = {}) {
    this.G = G; const ui = G.ui, gl = G.gl; this.y = -34; this.k = 0; this.t = 0; this.hasta = hasta; this.n = Math.ceil((hasta + 60) / ALTO) + 1; this.pin = PINTURA[G.lvl?.name] || PINTURA.modorra; this.g = Array.from({ length: this.n }, () => ({ s: 0, v: 0 })); this.gi = new Spring(0, 30, 2.6); this.te = 9; this.golpes = 0; this.p0 = G.pl.p.slice(); this.sub = 0;
    if (nombre) { const kt = 21, tx = nombre.replace(/\*/g, ''), w = this.w = Math.max(96, ui.width(tx, 't', kt) + 46), h = this.h = 35; this.L = new Lona(gl, 41, 13, [0, 0, w, h], { l: 'sheet', c: [1.02, .96, .84] }); this.pg = new Pagina(gl, w, h, 5); this.kt = kt; this.tx = nombre; this.ab = new Spring(0, 95, 9); this.pinta(); }
  }
  pinta() {
    const { w, h, kt, tx } = this; this.pg.pinta(this.G, 'x', p => { for (const s of [0, 1]) p.remiendo(s ? w - 6 : 6, h / 2, 13, h + 8, { l: 'stripes', c: this.pin.map(v => v * 2.2 + .15), e: .06, r: .6, ex: 40, irr: 0, bajo: .86 }); }, p => {
      p.puntadas(p.marco(15, 4, w - 30, h - 8, 5), { c: HILO.rojo, paso: 5.2, largo: 3.2, g: .7, cierra: 1 }); const P = tx.split('*'), W = P.map(s => p.width(s, 't', kt)); let x = w / 2 - W.reduce((a, b) => a + b, 0) / 2; P.forEach((s, i) => { if (s) p.borda(s, x, h / 2 + kt * .34, { f: 't', k: kt, c: i % 2 ? '#e8465a' : '#4a2a48', c2: i % 2 ? '#c22c48' : '#33203a', b: null }); x += W[i]; }); });
  }
  // un tirón: baja hasta esa fracción
  baja(k, dur = .13) { this.a = this.y; this.b = lerp(-34, this.hasta, k); this.te = 0; this.td = dur; this.ult = k >= 1; this.k1 = k; }
  sube(dur = .30) { if (this.sub) return; this.sub = 1e-4; this.a = this.y; this.td = dur; this.G.snd.play('persianazo', { v: 1 }); if (this.ab) this.ab.t = 0; }
  get fin() { return this.sub > this.td + .5; }
  update(dt) {
    const G = this.G; this.t += dt; if (this.sub) { this.sub += dt; const q = clamp(this.sub / this.td); this.y = lerp(this.a, -60, ease.in(q)); this.k = clamp(1 - q * 1.15); if (q >= 1 && !this.tope) { this.tope = 1; G.cam.shake(.14, .25); } }
    else if (this.te < 9) { this.te += dt; const q = clamp(this.te / this.td); this.y = lerp(this.a, this.b, q * q * (1.6 - .6 * q)); this.k = clamp((this.y + 34) / (this.hasta + 34)); if (q >= 1) { this.te = 9; this.golpes++; this.rebote = 1; G.cam.shake(this.ult ? .13 : .06, .2); if (this.ult) { this.gi.kick(.9); if (this.ab) this.ab.t = 1; } for (const s of this.g) s.v += this.ult ? 34 : 20; } }
    // las lamas se amontonan: cada una cae sobre la de abajo, y repican
    this.rebote = Math.max(0, (this.rebote || 0) - dt * 3); const abre = this.sub || this.te < 9 ? 1 : 0; for (let i = 0; i < this.n; i++) { const s = this.g[i], T = abre ? 2.6 : 0, k = abre ? 420 : 300 / (1 + i * .22); s.v += (T - s.s) * k * dt; s.v *= Math.exp(-(abre ? 26 : 13) * dt); s.s += s.v * dt; if (s.s < 0) { s.s = 0; s.v *= -.35; } }
    this.gi.step(dt); this.ab?.step(dt);
    // y la sombra, por el mundo: su borde viene corriendo por el suelo
    const S = G.gl.env.sun, h = Math.hypot(S[0], S[2]) || 1, X = [S[2] / h, 0, -S[0] / h], Y = v3.cross(S, X), p = this.p0; G.per = this.k > .002 ? { k: this.k, v: [this.k > .995 ? -900 : lerp(17, -15, this.k), 1, v3.dot(p, X) + .31, v3.dot(p, Y)] } : null;
  }
  // detrás de las rendijas está el sol
  sombra(ui) { const W = ui.W, y = this.y; if (y < -14) return; const a = clamp((y + 14) / 30); ui.tri4([0, 0], [W, 0], [W, y - 2], [0, y - 2], [2, 1.9, 1.5], [2, 1.9, 1.5], [2, 1.7, 1.15], [2, 1.7, 1.15], 1); const o = [.10, .04, .16]; for (let i = 0; i < 9; i++) ui.tri4([0, y - 2], [W, y - 2], [W, y + 3 + i * 5.5], [0, y + 3 + i * 5.5], o, o, o, o, .085 * a, 0); }
  draw() {
    const G = this.G, gl = G.gl, W = G.ui.W, c = this.pin, s = ALTO, y = this.y; if (y < -26) return; const pon = (n, M, tint) => { const a = pieza(G, n); a.mat.set(M); a.tint = tint; a.draw({ ds: true, sin: true }); }, gi = this.gi.x * .012; let Y = y;
    pon('liston', m4.trs([W / 2, H - Y + s * 1.28, 30], [0, 0, gi], s), [c[0] * .96, c[1] * .96, c[2] * .96, 1]); Y -= s * 1.26; for (let i = 0; i < this.n; i++) { const g = this.g[i]; Y -= g.s; const tem = this.rebote > 0 ? sin(this.t * 90 + i * 2.1) * .10 * this.rebote ** 2 : 0, q = 1 - (i & 1) * .05; if (Y > -2) pon('lama', m4.trs([W / 2 + (i % 3 - 1) * 2.1 * s * .5, H - Y + s, 26], [tem + g.s * .05, 0, gi * .6], s), [c[0] * q, c[1] * q, c[2] * q, 1]); Y -= s; }
    void gl; if (this.L && this.ab.x > .01) this.etiqueta(W, y, gi);
  }
  // la etiqueta: enrollada en el listón, se suelta con el último golpe
  etiqueta(W, y, gi) {
    const { w, h, L, t } = this, k = clamp(this.ab.x, 0, 1.12), X0 = k * h, r = 2.6 + 1.6 * (1 - clamp(k)), ba = this.gi.x, M = this.M = m4.mul(m4.trs([W / 2, H - y - 1.4, 34], [0, 0, gi]), m4.trs([0, 0, 0], [0, 0, ba * .10 + .012 * sin(t * 1.9)]));
    L.pon((x, v0, u, v) => { const X = x - w / 2, on = sin(x * .05 - t * 2.6) * 1.2 * v + ba * 5 * v * v; if (v0 <= X0) return [X + ba * 3 * v, -v0 - .8 * sin(u * PI) * (1 - v), 2 + on]; const a = (v0 - X0) / r; return [X, -X0 - sin(a) * r, 2 + r - cos(a) * r]; }); L.draw(M, { pag: this.pg, tejido: [.020, .020, 0, 0], rug: .5, sun: [-.35, .5, .8], sunc: [.90, .78, .62], amb: [.62, .56, .66], ambg: [.46, .38, .48], rim: [0, 0, 0], pasa: [.10, .06, .04] });
  }
  libera() { this.L?.libera(); this.pg?.libera(); this.G.per = null; }
}
void Actor; void smooth; void cos; void abs; void TAU; void TILE;

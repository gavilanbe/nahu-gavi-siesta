// El rótulo de la portada: nueve letras-cojín con vida propia. La U es Nahu dormido; la A de GAVI, Gavi despierto.
// Todo se coloca en un marco del mundo cuyas unidades son las de la interfaz: x desde el centro, y hacia arriba.
import { Actor } from './actor.js'; import { Cuerda, Lona, Pagina, HILO } from './tela.js'; import { pieza } from './pano.js'; import { m4, v3, clamp, lerp, damp, smooth, ease, sin, cos, abs, PI, TAU, Spring, noise2 } from './math.js';
// letra, x, y de la base, giro y nota
export const LET = [['tN', -199, 47, .085, 0], ['tA', -141, 50, -.045, 1], ['tH', -83, 53, .035, 2], ['tU', -27, 52, -.045, 3], ['tY', 24, 60, .10, 4], ['tG', 72, 51, .05, 5], ['tE', 126, 51, -.04, 6], ['tV', 172, 50, .05, 7], ['tI', 211, 46, -.075, 8]];
export const ALTO = 41, P2 = PI / 2, NT = 11;
export class Rotulo {
  constructor(G) {
    this.G = G; const gl = G.gl; this.t = 0; this.L = LET.map(([n, x, y, g, nota], i) => ({ n, x, y, g, nota, i, a: new Actor(gl, n), o: new Actor(gl, n + 'o'), k: 1, sq: new Spring(1, 300, 11), bo: new Spring(0, 220, 9), gi: new Spring(0, 160, 7), ya: new Spring(0, 120, 7), z: 0, M: m4.id(), sitio: 1 })); for (const l of this.L) { l.sq.t = 1; l.o.update(0); }
    this.U = this.L[3].a; this.A = this.L[6].a; this.U.mood({ mood: 'sleep' }); this.U.noblink = true; this.A.mood({}); this.alza = 0; this.mira = [0, 0];
    this.corb = new Actor(gl, 'corbata'); this.corb.anim = (r, t) => { const w = this.aire; r.r('c1', -.16 - w * .14 + sin(t * 3.1) * .05, 0, sin(t * 2.3) * .10 + this.cz.x); r.r('c2', .05 - w * .12 + sin(t * 3.1 - .9) * .10, 0, sin(t * 2.3 - .8) * .10 + this.cz.x * .7); r.r('c3', .05 - w * .16 + sin(t * 3.1 - 1.8) * .16, 0, sin(t * 2.3 - 1.6) * .12 + this.cz.x * .5); }; this.cz = new Spring(0, 60, 4); this.aire = .4;
    // cola de la N
    this.cola = new Cuerda(gl, NT, { l: 'spots', k: 9, e: .030, c: u => u > .82 ? [.42, .20, .12] : [lerp(1.02, 1.0, u), lerp(.52, .60, u), .16] }); this.ct = 0;
    // cinta con el subtítulo
    const w = 206, h = 24; this.cw = w; this.ch = h; this.cinta = new Lona(gl, 48, 6, [0, 0, w, h], { l: 'sheet', c: [.42, .17, .50] }); this.pag = new Pagina(gl, w, h, 7); this.ck = 1;
    this.pinta();
  }
  pinta() { const w = this.cw, h = this.ch; this.pag.pinta(this.G, 'cinta', null, p => { for (const y of [2.6, h - 2.6]) p.puntadas([[3, y], [w - 3, y]], { c: HILO.oro || [1, .78, .30], paso: 6.2, largo: 4, g: .9 }); p.borda('El robo de la siesta', w / 2, 17.4, { k: 18, al: .5, c: [1.0, .94, .80], b: null }); }); }
  // F: marco → mundo
  mat(F, l) { const s = ALTO, q = l.sq.x, w = 1 / Math.sqrt(Math.max(.3, q)), br = this.br || 0, on = sin(this.fase - l.i * .55); return m4.mul(F, m4.trs([l.x, l.y - 1.2 + l.bo.x + on * 1.3 + this.alza, l.z], [.03 + .02 * on, -.0005 * l.x + l.ya.x + .05 * sin(this.t * .7 + l.i), l.g + l.gi.x + on * .012], [s * w, s * q * (1 + .012 * on + br), s * w])); }
  toca(i, f = 1, son = true) { const l = this.L[i]; if (!l) return; l.sq.kick(-5.5 * f); l.bo.kick(26 * f); l.gi.kick((i & 1 ? 1 : -1) * 1.6 * f); if (son) { this.G.snd.play('letra', { v: .9 * f, n: l.nota }); } for (const d of [-1, 1]) { const m = this.L[i + d]; if (m) { m.gi.kick(-d * .8 * f); m.sq.kick(1.4 * f); } } if (i === 3) this.susto = 1; if (i === 7 || i === 8) this.cz.kick(2.4 * f); }
  update(dt, { pulso = null, aire = .4, mira = null } = {}) {
    const T = this.t += dt; this.aire = damp(this.aire, aire, 3, dt); this.fase = pulso === null ? T * 2.2 : pulso * PI; for (const l of this.L) { l.sq.step(dt); l.bo.step(dt); l.gi.step(dt); l.ya.step(dt); l.a.update(dt); } this.cz.step(dt); this.corb.update(dt);
    if (mira) for (let j = 0; j < 2; j++) this.mira[j] = damp(this.mira[j], mira[j], 9, dt); this.A.want.lx = this.mira[0]; this.A.want.ly = this.mira[1]; this.susto = Math.max(0, (this.susto || 0) - dt * .9); this.U.mood(this.susto > .15 ? { lid: .30, lid2: .98, lx: .2 } : { mood: 'sleep' });
  }
  // dónde está cada letra ahora (para que otros las sujeten): x, y en el marco
  punto(l, p) { return m4.pt(l.Ml, p); }
  draw(F, o = {}) {
    const gl = this.G.gl, T = this.t; for (const l of this.L) { if (l.k <= 0) continue; const M = l.k < 1 && l.Mv ? l.Mv : this.mat(F, l); l.M = M; l.a.mat.set(M); l.a.draw(o); const s = ALTO; l.o.mat.set(m4.mul(M, m4.trs([0, 0, -5 / s], [0, 0, 0], 1))); l.o.draw({ ...o, lit: false }); }
    const V = this.L[7]; if (V.k > .02) { this.corb.mat.set(m4.mul(V.M, m4.trs([-.015, .62, .27], [.06, 0, 0], [.92, .80, .92]))); this.corb.draw(o); }
    const N = this.L[0]; if (N.k > .02) { const a = m4.pt(N.M, [-.44, -.02, -.10]), e = V3S(N.M), Q = []; const X = v3.norm(m4.dir(F, [1, 0, 0])), Y = v3.norm(m4.dir(F, [0, 1, 0])), Z = v3.norm(m4.dir(F, [0, 0, 1])); let p = a, g = -2.35 + sin(T * 1.1) * .10; for (let i = 0; i < NT; i++) { Q.push(p); const u = i / (NT - 1); g += (-.10 + u * .62) + sin(T * 1.7 - i * .55) * .085 * (.3 + u); p = v3.add(p, v3.mul(v3.add(v3.add(v3.mul(X, cos(g)), v3.mul(Y, sin(g))), v3.mul(Z, .16 * sin(T * 1.3 - i * .4))), e * .118)); } this.cola.pon(Q, u => e * (.125 - .040 * u + .012 * smooth(.7, 1, u)) * (u > .97 ? .55 : 1)); this.cola.draw(null, { tejido: [2, 1, 0, 0], rug: .6 }); }
    void o; void gl;
  }
  // la cinta cuelga de tres pinzas mordidas a la tela; k: cuánto se ha desenrollado
  dibujaCinta(F, x, y, k = 1) {
    if (k <= .01) return; if (k > .98) k = 1; const w = this.cw, h = this.ch, T = this.t, al = this.alza; this.cinta.pon((X, Y) => { const u = X / w, v = Y / h, cae = 4.2 * sin(u * PI * 2) ** 2, fl = sin(u * 9 - T * 3.1) * 1.6 + sin(u * 17 - T * 4.7) * .5, lim = k * w; const mu = X > lim + 1 ? 0 : clamp((X - (w - 13)) / 13) + clamp((13 - X) / 13) * -1; let px = X - mu * 10 * (1 - abs(2 * v - 1)), pz = fl * (.35 + v) + 2.2 * v * sin(T * 2.2 - u * 6); if (X > lim) { const a = Math.min((X - lim) / 5.5, 15), r = 5.5 - a * .12; px = lim + sin(a) * r; pz += (1 - cos(a)) * r; } return [x - w / 2 + px, y - Y - cae * (1 - v * .15) + (u - .5) * (u - .5) * 6 + al + sin(T * 2.2 - u * 5) * .9 * v, 4 + pz]; });
    this.cinta.draw(F, { pag: this.pag, tejido: [.030, .030, 0, 0], rug: .5, pasa: [.10, .05, .04] }); for (const u of [.02, .5, .98]) if (k > u) { const M = this.cinta.en(u * w, 1.2, .8, 13, (u - .5) * .3); const a = pieza(this.G, 'pinza'); a.mat.set(m4.mul(F, M)); a.draw({ ds: true }); }
  }
  libera() { this.cola.libera(); this.cinta.libera(); this.pag.libera(); }
}
const V3S = M => Math.hypot(M[0], M[1], M[2]);
void clamp; void lerp; void ease; void abs; void TAU; void noise2;

// El cuento: cada parte del juego empieza con un libro desplegable encima de una manta, de noche y a la luz de una linterna.
// Alguien lee y alguien interrumpe. Quiénes son no se sabe hasta la última página. Lo que pasa en cada hoja, en capitulos.js.
import { Libro, Hoja, PW, PH } from './libro.js'; import { Lona, Pagina, Cuerda } from './tela.js'; import { Figura, TINTA, ROJO } from './hojas.js'; import { pieza } from './pano.js'; import { Duo } from './duo.js'; import { Bubble, H } from './ui.js'; import { Batch } from './gl.js'; import { TILE } from './tiles.js'; 
import { m4, v3, clamp, lerp, damp, smooth, sin, cos, abs, PI, TAU, Spring, noise2, hex, rng, ease } from './math.js';
// inclinación del libro, de las piezas al ponerse de pie, y altura de quien mira
export const U = .01; const INC = .95, PIE = .90, FOV = .66, LEJOS = 1.44 / Math.tan(FOV / 2), GA = .44, R = Math.random;
const CUARTO = { fogc: [.05, .04, .12], fog: [40, 90, 0], sun: [0, 1, 0], sunc: [1, 1, 1], amb: [.3, .3, .4], ambg: [.2, .2, .3], rim: [.10, .10, .20], top: [.03, .025, .07], mid: [.03, .025, .07], hor: [.03, .025, .07], low: [.03, .025, .07], cloud: [0, 0, 0], clouds: 0, stars: 0, night: 0, sat: 1.12, con: 1.08, tone: [1.03, 1, .98], haces: 0, brillo: .40, umbral: .95, ao: .8, sunk: 1, nubes: 0, sombra: .92 };
const rx = a => m4.trs([0, 0, 0], [a, 0, 0]), mm = (...M) => M.reduce((a, b) => m4.mul(a, b));
// ---- pieza con bisagra: tumbada en la hoja hasta que se abre, y entonces de pie. e: a qué altura va · z: cuánto sale hacia quien mira · d: cuándo se levanta
export class Planta extends Figura {
  constructor(h, m, o = {}) { super(h.G, m, { pl: .72, ...o }); this.h = h; Object.assign(this, { e: 0, z: 0, d: 0, ang: 1, ox: 0, gi: 0, crece: 1, ...o }); this.t0 = o.t || [1, 1, 1, 1]; this.ab = this.de ? this.de.ab : new Spring(0, 120, 8.5); }
  // f: 1 de pie, 0 tumbada
  gira(f, v = 1) { if (this.de) return; if (this.ab.t === f) return; this.ab.t = f; this.ab.k = f ? 120 : 420; this.ab.c = f ? 8.5 : 34; if (f && !this.muda) this.G.snd.play('cojin', { v: .28 * v, r: .85 + R() * .5 }); }
  base(M) { const q = this.de || this, ab = this.ab.x; return mm(M, this.h.L.en(q.x, q.y, .5 + (this.i || 0) * .16 * (1 - clamp(ab))), rx(PIE * q.ang * ab)); }
  mat(M) { const { C, s } = this, ab = clamp(this.ab.x), e = this.k.x, k = this.crece; return mm(this.base(M), m4.trs([this.ox, this.e, this.z * lerp(.1, 1, ab)], [0, this.gi, this.rz], [s * (2 - e) * k, s * e * k, s * this.pl * lerp(.10, 1, ab) * k]), m4.trs([0, -C.lo[1], 0], [0, this.yaw, 0])); }
  draw(M) { if (this.ab.x < .015 && !this.ab.t || this.crece < .01 || this.off) return; const a = this.a; a.mat.set(this.mat(M)); this.h.tinta(a, this.t0); a.draw(this.ds ? { ds: true } : {}); }
}
// ---- lo que cuelga de un hilo: baja de arriba, se columpia y se vuelve a subir
export class Cuelga extends Figura {
  constructor(h, m, o = {}) { super(h.G, m, { pl: .8, ...o }); this.h = h; Object.assign(this, { y: 70, alt: 60, z: 0, d: 0, largo: 150, crece: 1, ...o }); this.t0 = o.t || [1, 1, 1, 1]; this.sub = new Spring(1, 30, 6.4); this.pen = new Spring(0, 9, .55); this.cu = new Cuerda(h.G.gl, 6, { l: 'wool', c: o.cuerda ? hex(o.cuerda) : [1, .92, .74], k: 5, e: .3 }); this.alto_ = o.ancho ? this.C.h * this.s : o.alto; }
  gira(f) { if (this.sub.t === 1 - f) return; this.sub.t = 1 - f; this.sub.k = f ? 30 : 60; this.sub.c = f ? 6.4 : 15; if (f) this.pen.kick((R() < .5 ? -1 : 1) * (.5 + R() * .5)); }
  update(dt) { super.update(dt); this.sub.step(dt); this.pen.step(dt); }
  eje(M) { const K = this.h.K, p = m4.pt(M, this.h.L.pt(this.x, this.y)), w = this.vaiven ?? .025; return mm(m4.trs([p[0], p[1] + (this.alt + this.alto_ + this.largo + this.sub.x * 260) * K, p[2] + this.z * K], [0, 0, this.pen.x * .5 + sin(this.h.t * .9 + this.x) * w], K)); }
  mat(M) { const { C, s, k } = this, e = k.x, q = this.crece; return mm(this.eje(M), m4.trs([0, -this.largo - this.alto_ * (1 + (q - 1) * .5), 0], [this.rx, 0, this.rz], [s * (2 - e) * q, s * e * q, s * this.pl * q]), m4.trs([0, -C.lo[1], 0], [0, this.yaw, 0])); }
  draw(M) { if (this.sub.x > .97 && this.sub.t || this.off) return; const a = this.a; a.mat.set(this.mat(M)); this.h.tinta(a, this.t0); a.draw(); }
  // el hilo va con las telas
  hilo(M, o) { if (this.sub.x > .97 && this.sub.t || this.off) return; const A = this.eje(M), y = -this.largo - this.alto_ * (1 - (this.ata ?? .97)); this.cu.pon(Array.from({ length: 6 }, (_, i) => m4.pt(A, [0, lerp(0, y, i / 5), 0])), .55 * this.h.K); this.cu.draw(null, o); }
  libera() { this.cu.libera(); }
}
// ---- los dos protagonistas, de muñecos. Todo en medidas suyas; s: unidades de página por metro
export class Titeres {
  constructor(h, o = {}) { const G = h.G; this.h = h; Object.assign(this, { x: 100, y: 130, e: 0, z: 0, s: 26, d: 0, yaw: 0, rx: 0, rz: 0, vol: 0, ang: 1, crece: 1, cab: 0, ...o }); this.ab = this.de ? this.de.ab : new Spring(0, 120, 8.5); this.sg = new Spring(1, 170, 9); const d = this.t = G.duoC ||= new Duo(G.gl); d.cosida = 1; d.hide = d.hideG = false; d.free = null; d.scale = 1; d.rx = d.rz = 0; d.yaw = 0; d.p = [0, 0, 0]; d.v = [0, 0, 0]; d.mira = d.miraG = null; d.mask = d.maskT = 0; d.wind = 0; d.n.mood({}); d.g.mood({}); d.to('back', 0); d.olvida(); this.gx = null; if (o.cuerda) this.cu = new Cuerda(G.gl, 8, { l: 'wool', c: hex(o.cuerda), k: 5, e: .3 }); }
  gira(f) { if (!this.de) { this.ab.t = f; this.ab.k = f ? 120 : 420; this.ab.c = f ? 8.5 : 34; } }
  // dónde queda, en sus metros, un punto que está de pie en la hoja en (x, y), a una altura e
  sobre(x, y, e = 0, z = 0) { const L = this.h.L, q = this.de || this, B = mm(L.en(q.x, q.y, .8), rx(PIE * q.ang), m4.trs([this.de ? this.x : 0, this.e, this.z], [0, 0, 0], [this.s, this.s, this.s * .9])); return m4.pt(m4.inv(B), m4.pt(mm(L.en(x, y, .8), rx(PIE)), [0, e, z])); }
  update(dt) { const d = this.t; if (!this.de) this.ab.step(dt); this.sg.step(dt); if (this.off) return; d.p = [0, 0, 0]; d.v = [0, 0, 0]; d.lastP = null; d.yaw = this.yaw; d.rx = this.rx; d.rz = this.rz; d.free = this.gx ? { rx: 0, rz: 0, s: 1, ...this.gx, s: (this.gx.s || 1) * this.sg.x } : null; d.update(dt); }
  draw(M) {
    const ab = clamp(this.ab.x); this.ata = null; if (ab < .015 && !this.ab.t || this.crece < .02 || this.off) return; const d = this.t, q = this.de || this, h = this.h, s = this.s * this.crece, B = mm(M, h.L.en(q.x, q.y, .8), rx(PIE * q.ang * this.ab.x), m4.trs([this.de ? this.x : 0, this.e, this.z], [this.vuelca || 0, 0, this.bal || 0], [s, s, s * lerp(.12, .9, ab)])), n = d.n.mat, g = d.g.mat, n0 = n.slice(), g0 = g.slice(); n.set(this.rodar ? mm(B, n0, m4.trs([0, 0, 0], [0, this.rodar, 0])) : m4.mul(B, n0)); g.set(m4.mul(B, g0)); h.tinta(d.n, [1, 1, 1, 1]); h.tinta(d.g, [1, 1, 1, 1]); d.draw(); n.set(n0); g.set(g0); this.ata = m4.pt(B, [0, 1.36, -.12]);
  }
  hilo(M, o) { const p = this.ata; if (!this.cu || !p || !this.colgado) return; const K = this.h.K, x = sin(this.h.t * 1.3) * 3; this.cu.pon(Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [p[0] + x * K * t * t, p[1] + 240 * K * t, p[2]]; }), .55 * K); this.cu.draw(null, o); }
  libera() { this.cu?.libera(); }
}
// ---- lo que salta por los aires desde un punto de la hoja y vuelve a caer: gotas, paja, plumas
export class Suelta extends Figura {
  constructor(h, m, o = {}) { super(h.G, m, { pl: .8, ...o }); this.h = h; Object.assign(this, { e: 0, z: 0, ...o }); this.t0 = o.t || [1, 1, 1, 1]; this.vive = 0; }
  gira() { }
  lanza(vx, ve, vz = 0) { this.vive = 1; this.q = [0, this.e, this.z]; this.v = [vx, ve, vz]; this.a0 = R() * TAU; this.w = (R() - .5) * 9; }
  update(dt) { super.update(dt); if (!this.vive) return; this.v[1] -= 330 * dt; for (let i = 0; i < 3; i++) this.q[i] += this.v[i] * dt; this.a0 += this.w * dt; if (this.q[1] < 0 && this.v[1] < 0) { this.vive = 0; } }
  draw(M) { if (!this.vive) return; const { C, s, a, q } = this; a.mat.set(mm(M, this.h.L.en(this.x, this.y, .5), rx(PIE), m4.trs(q, [0, 0, this.a0], [s, s, s * this.pl]), m4.trs([0, -C.lo[1] - C.h / 2, 0], [0, this.yaw, 0]))); this.h.tinta(a, this.t0); a.draw(); }
}
// ---- la tira de lienzo donde se va bordando lo que se lee
class Tira {
  constructor(G, h) { this.G = G; this.h = h; this.w = 188; this.a = 38; this.L = new Lona(G.gl, 25, 6, [0, 0, this.w, this.a], { l: 'sheet', c: [1, .955, .85] }); this.pag = new Pagina(G.gl, this.w, this.a, 5, 0, 0); this.hi = new Cuerda(G.gl, 14, { l: 'wool', c: [.62, .10, .22], k: 5, e: .3 }); this.sal = new Spring(0, 110, 11); this.b = null; this.t = 0; this.des = 1; this.ag = null; this.pin = 0; }
  // si ya había algo, primero se tira del hilo
  escribe(who, txt, o = {}) { const G = this.G; this.sal.t = 1; if (this.b) { this.vieja = this.b; this.des = 0; G.snd.play('cuerda', { v: .3, r: 1.7 }); } let k = 14.2, b; for (; ; k -= .7) { b = new Bubble(G, who, txt, { ...o, w: 172 / (k / 15.2) }); if (b.L.length < 3 && b.tw * k / 15.2 < 175 || k < 10.6) break; } b.fk = k / 15.2; b.wait = this.vieja ? .34 : .30; b.lx = b.L.map(l => l.length ? l[l.length - 1].x + G.ui.width(l[l.length - 1].c, 'd', 15.2) : 0); this.b = b; return b; }
  donde(b, j, x) { const n = b.L.length, lh = 15.4; return [this.w / 2 + (x - b.lx[j] / 2) * b.fk, this.a / 2 + 4.6 + (j - (n - 1) / 2) * lh]; }
  paso(dt) {
    this.t += dt; this.sal.step(dt); if (this.des < 1) { this.des = Math.min(1, this.des + dt * 3.6); if (this.des >= 1) this.vieja = null; } const b = this.b; if (!b) return; b.update(dt); let u = null; b.L.forEach((l, j) => { for (const c of l) if (c.t !== undefined) u = [j, c]; }); if (u !== this.ult) { }
    if (this.se && (this.se.t += dt) < 1.9) { const q = this.se, a = clamp(q.t / .22), g = abs(sin(Math.max(0, q.t - .22) * 7.4)) * (1 - smooth(1.3, 1.9, q.t)), k = 1 - Math.exp(-dt * 20); this.ag = [lerp(this.ag[0], q.x + 1, k), lerp(this.ag[1], q.y - 7 - g * 5, k), lerp(this.ag[2], 4 + g * 9 + 12 * sin(a * PI), k)]; if (q.t > .3 && g < .12 && (q.u = (q.u || 0) - dt) < 0) { q.u = .3; this.G.snd.play('puntada', { v: .5, r: 1.3 }); this.h.b.kick(1.2); } return; }
    // la aguja va detrás de la última letra y, al acabar, se queda clavada
    const p = u ? this.donde(b, u[0], u[1].x + this.G.ui.width(u[1].c, 'd', 15.2)) : this.donde(b, 0, 0); if (!this.ag) this.ag = [p[0] - 14, p[1] - 30, 26]; const f = b.done ? 1 : 0, z = f ? 2.4 : 2.2 + 3.4 * abs(sin(b.t * 17)), k = 1 - Math.exp(-dt * 24); this.ag = [lerp(this.ag[0], p[0] + (f ? 4 : 1.5), k), lerp(this.ag[1], p[1] - 3.4, k), lerp(this.ag[2], z, k)]; this.pin = damp(this.pin, f, 9, dt); this.cose = u;
  }
  senala() { const b = this.b; if (!b) return; b.L.forEach((l, j) => { const q = l.filter(c => c.em); if (q.length) { const [x, y] = this.donde(b, j, (q[0].x + q[q.length - 1].x) / 2 + 4); this.se = { t: 0, x, y }; } }); }
  pinta() {
    const G = this.G, b = this.b, v = this.vieja, vivo = b && !b.done || this.des < 1 || this.tarde > 0; if (b && !b.done) this.tarde = 8; else if (this.tarde) this.tarde--; if (!vivo && this.lim) return; this.lim = 1;
    this.pag.pinta(G, null, p => p.rect(0, 0, this.w, this.a, [1, .955, .85], 0), p => { p.puntadas(p.marco(3.6, 3.6, this.w - 7.2, this.a - 7.2, 4, 5), { c: '#ff8a70', paso: 5.2, largo: 3.1, g: .6, cierra: 1 }); const letras = (B, des) => { let i = 0; const n = B.n; B.L.forEach((l, j) => { for (const c of l) { i++; if (c.t === undefined || i / n < des) continue; const [x, y] = this.donde(B, j, c.x), q = des ? 1 : clamp((B.t - c.t) / .10); p.borda(c.c, x, y - (1 - q) * 2.2 + (c.tr ? sin(c.x * 2.1) * .8 : 0), { k: 15.2 * B.fk, c: c.em ? ROJO : TINTA, b: null, a: q }); } }); }; if (v) letras(v, this.des); else if (b) letras(b, 0); });
  }
  forma() { const L = this.h.L, u = clamp(this.sal.x, 0, 1.2), cx = PW / 2, cy = 174; this.L.pon((x, y) => { const X = cx + (x - this.w / 2) * lerp(.2, 1, u), Y = cy + (y - this.a / 2) * lerp(.6, 1, u), d = Math.min(x, this.w - x), h = 2.2 + 1.7 * Math.exp(-d / 7) + .5 * sin(x * .11 + y * .2) + 16 * (1 - clamp(u)) * u, a = L.pt(X, Y), b = L.pt(X + 2, Y), c = L.pt(X, Y - 2), n = v3.norm(v3.cross(v3.sub(b, a), v3.sub(c, a))); return v3.mad(a, n, h); }); }
  draw(M, o) { if (this.sal.x < .04) return; this.L.draw(M, { ...o, pag: this.pag, tejido: [.07, .07, 0, 0], rug: .7 }); if (this.ag && this.b) { const A = this.punto(M), B = this.ojo(M), n = 14; this.hi.pon(Array.from({ length: n }, (_, i) => { const t = i / (n - 1), p = v3.lerp(A, B, t); p[1] -= sin(t * PI) * .05; p[0] += sin(t * PI * 2 + this.t * 2) * .012; return p; }), .0066); this.hi.draw(null, o); } }
  punto(M) { const b = this.b, u = this.cose, p = u ? this.donde(b, u[0], u[1].x + this.G.ui.width(u[1].c, 'd', 15.2)) : this.donde(b, 0, 0); return m4.pt(M, this.en(p[0], p[1] - 2, .4)); }
  en(x, y, h) { return m4.pt(this.L.en(x, y, h), [0, 0, 0]); }
  matAguja(M) { const [x, y, z] = this.ag, q = this.pin, g = lerp(.75, .42, q) + sin(this.t * 2.1) * .03 * q, inc = lerp(.35, .62, q); return mm(M, this.L.en(x, y, z), m4.trs([0, 0, 0], [0, 0, g]), m4.trs([13, 0, 0], [0, -inc, 0], [32, 40, 40])); }
  ojo(M) { return m4.pt(this.matAguja(M), [.44, 0, 0]); }
  piezas(M) { if (!this.ag || !this.b || this.sal.x < .3) return; const A = pieza(this.G, 'aguja'); A.mat.set(this.matAguja(M)); this.h.tinta(A, [1.5, 1.6, 1.85, 1]); A.draw({ ds: true }); }
  libera() { this.L.libera(); this.pag.libera(); this.hi.libera(); }
}
// ---- hoja del cuento. o: fondo y qué se pinta; P(h): sus piezas; marcas: lo que pasa al llegar a una {palabra}; vive: lo que se mueve solo
export class HojaCuento extends Hoja {
  constructor(c, o) { super(c.G, { l: o.l || 'fieltro', c: hex(o.c || '#a9dcf5'), vivo: o.vivo ? hex(o.vivo) : [1, .80, .36], te: o.te || [.034, .034, 0, 0], rug: .95 }); this.c = c; this.o = o; this.K = U; this.ta = 0; this.abre = false; this.tira = o.tira === false ? null : new Tira(c.G, this); this.mov = []; this.P = []; (o.P?.(this) || []).forEach((q, i) => { q.i = i; this.P.push(q); }); }
  clave() { return 'c' + (this.v || 0); } telas(p) { this.o.telas?.(p, this); } hilos(p) { this.o.hilos?.(p, this); }
  // algo que dura T segundos: f recibe de 0 a 1
  mueve(T, f, fin) { this.mov.push({ t: 0, T, f, fin }); f(0); }
  marca(k) { const f = this.o.marcas?.[k]; if (f) f(this); else console.warn('marca', k); }
  tinta(a, t) { const m = a.mat, k = this.c.luzEn([m[12], m[13] + .12, m[14]]); a.tint = [t[0] * k[0], t[1] * k[1], t[2] * k[2], t[3] ?? 1]; }
  paso(dt) { this.ta = this.abre ? this.ta + dt : 0; for (const q of this.P) { q.gira?.(this.abre && !q.espera && this.ta >= (q.d || 0) ? 1 : 0); if (q.ab && !q.de && !(q instanceof Titeres)) q.ab.step(dt); q.update(dt); } this.tira?.paso(dt); for (const m of this.mov.slice()) { m.t += dt; const k = clamp(m.t / m.T); m.f(k); if (k >= 1) { this.mov.splice(this.mov.indexOf(m), 1); m.fin?.(); } } this.o.vive?.(this, dt); }
  forma() { this.K = this.c.K; this.tira?.pinta(); this.tira?.forma(); }
  piezas(M) { for (const q of this.P) q.draw(M); this.tira?.piezas(M); }
  draw(M, o) { super.draw(M, o); this.tira?.draw(M, o); for (const q of this.P) q.hilo?.(M, o); }
  libera() { super.libera(); this.tira?.libera(); for (const q of this.P) q.libera?.(); this.o.libera?.(this); }
}
// ---- quien interrumpe no sale en el libro: habla desde fuera, con su globo
class Voz extends Bubble { sitio(ui) { const W = ui.W, k = this.o.lado; return { c: [W / 2 + k * W * .53, H - (k < 0 ? 40 : -6), 9], x: clamp(W / 2 + k * W * .245, this.w / 2 + 14, W - this.w / 2 - 14), y: H - 10 - this.h / 2 }; } }
// ---- el libro abierto sobre la manta
export class Cuento {
  constructor(G, s, hojas) {
    const gl = G.gl; this.G = G; this.s = s; this.t = 0; this.luz = 0; this.libro = new Libro(G); this.P = hojas(this); this.n = 0; this.libro.pon(this.P[0]); this.K = U; this.rad = gl.RAD[0]; this.lee = { voice: (c, q) => G.snd.voice('narra', c, q), gesto: k => this.hoja?.marca(k), rate: 1 }; this.oye_ = { voice: (c, q) => G.snd.voice('oyente', c, q), gesto() { }, seam: [1.0, .5, 1.5] }; this.dic_ = { voice: (c, q) => G.snd.voice('narra', c, q), gesto() { }, seam: [.35, .65, 1.35] };
    this.colcha = new Lona(gl, 67, 51, [0, 0, 1100, 860], { l: 'shell', c: [1, 1, 1] }); this.pagC = new Pagina(gl, 1100, 860, 1.8, 0, 0).pinta(G, 'colcha', p => { const Q = 78, T = [[1.02, .97, .92], [.90, .97, 1.06], [1.06, .90, .94], [.96, 1.03, .90]]; for (let j = 0; j < 12; j++) for (let i = 0; i < 15; i++) { const t = T[(i * 2 + j * 3) % 4], x = i * Q, y = j * Q; p.rect(x, y, Q, Q, t.map(v => v * .50), .62); p.rect(x, y, 3, Q, [.30, .22, .30], .55); p.rect(x, y, Q, 3, [.30, .22, .30], .55); } }, null);
    this.baja = 0; this.cam = { x: 0, y: 0, d: 1.10, g: .06 }; this.v = { x: 0, y: 0, d: 1, g: 0 }; this.vk = 1.6; this.ap = [-1, .2, 0]; this.apQ = [0, 0]; this.ancho = .34; this.anchoT = .30; this.res = new Spring(0, 60, 5); this.B = new Batch(3000); this.pol = Array.from({ length: 46 }, () => ({ p: [lerp(-2.6, 2.6, R()), lerp(-.8, 1.9, R()), lerp(-.8, 1.8, R())], f: R() * TAU, v: .5 + R(), r: .006 + R() * .010 })); this.M = m4.id(); this.vp = m4.id(); this.quien = 0; this.coloca();
  }
  get hojas() { return [...new Set(this.P.flatMap(p => [p.i, p.d]))]; }
  coloca() { const W = this.G.ui.W, esc = this.esc = Math.min(1.02, W / 505), T = this.t, re = this.respira = sin(T * 1.55) * .5 + .5; this.K = U * esc; this.M = m4.trs([0, -.10 + re * .014 + this.res.x * .02, 0], [-INC + this.res.x * .02, sin(T * .37) * .004, sin(T * .29) * .003], U * esc); this.mano = [-1.75 * esc + noise2(T * .5, 3) * .10, 2.55 + noise2(T * .45, 9) * .08, 2.35]; }
  // ---- lo que usa el guion
  get pl() { return this.P[this.n]; }
  // a: página ('i', 'd' o las dos) · x, y: a qué punto apunta la luz
  mira(a, { x, y = 108, d, r, k } = {}) { const s = a === 'i' ? -1 : a === 'd' ? 1 : 0; this.v = { x: s * 46, y: (a ? -4 : 0), d: d ?? (s ? .90 : 1), g: 0 }; this.vk = k || 1.9; this.apQ = [x !== undefined ? x + (s < 0 ? -PW : 0) : s * PW / 2, y]; this.anchoT = r ?? (s ? .27 : .36); }
  // una frase leída; se queda cosida en su hoja
  async dice(a, txt, o = {}) { const s = this.s, h = this.hoja = this.pl[a]; if (s.skip) return; this.bajaT = 0; if (o.mira !== false) this.mira(a, o.mira || {}); const b = h.tira.escribe(this.lee, txt, { speed: .86, ...o }); await this.espera(b, o.pausa ?? .62 + b.n * .013); }
  // una interrupción
  oye(txt, o = {}) { return this.globea(this.oye_, 1, txt, o); }
  // quien lee, sin leer
  habla(txt, o = {}) { return this.globea(this.dic_, -1, txt, { brinco: 0, ...o }); }
  // la aguja va a la palabra marcada de la última frase y la señala
  senala() { this.hoja?.tira.senala(); }
  async globea(w, lado, txt, o) { const s = this.s, G = this.G; if (s.skip) return; this.bajaT = 1; const b = this.globo = new Voz(G, w, txt, { lado, auto: 1, seam: w.seam, speed: .95, ...o }); b.wait = o.antes ?? .22; this.res.kick(o.brinco ?? 2.2); G.snd.play('almohadon', { v: .35, r: 1.2 }); await this.espera(b, o.pausa ?? .55 + b.n * .016); b.out = 0; await s.until(() => b.out > .11 || s.skip); if (this.globo === b) this.globo = null; }
  async espera(b, hold) { const s = this.s, I = this.G.in; I.eat(); await s.until(dt => { if (s.skip) return true; const pr = I.hit('jump') || I.hit('use') || I.hit('hit'); if (!b.done) { if (pr && b.t > .15) b.finish(); return false; } hold -= dt; return hold <= 0 || pr; }); }
  // pasar la hoja: primero se pliega lo que haya de pie
  async pasa(n = this.n + 1) { const s = this.s, G = this.G, L = this.libro, v = this.pl; if (s.skip) return; v.i.abre = v.d.abre = false; this.cierra = 1; this.bajaT = 0; this.mira(0, { y: 110, k: 2.6 }); G.snd.play('sabana', { v: .5, r: .8 }); await s.wait(.24); this.n = n; L.pasa(this.P[n], 1, .95); this.cierra = 0; G.snd.play('sabana', { v: .85, r: 1.05 }); this.sopla = 1; await s.until(() => !L.pasando || s.skip); this.res.kick(-2); }
  luzEn(p) { const e = v3.sub(p, this.fp || [0, 3, 3]), l = v3.len(e) || 1, r = Math.acos(clamp(v3.dot(e, this.fd || [0, -1, 0]) / l, -1, 1)) / (this.ancho || .3), k = lerp(.46, 1.10, Math.exp(-r * r * .9)) * (.30 + .70 * this.luz); return [k * 1.02, k, k * lerp(1.18, .96, clamp(k))]; }
  // ---- vida
  update(dt) {
    const G = this.G, T = this.t += dt, L = this.libro; this.res.step(dt); this.coloca(); const on = this.fin_ ? 0 : T < .25 ? 0 : T < .30 ? .8 : T < .35 ? .1 : 1; if (!this.son && T > .25) { this.son = 1; G.snd.play('linterna', { v: .7 }); } this.luz = damp(this.luz, on, on < this.luz ? 60 : 40, dt);
    const u = L.pasando ? L.u : 1; for (const h of this.hojas) if (h !== this.pl.i && h !== this.pl.d) h.abre = false; if (!this.cierra && this.ya) { this.pl.d.abre = u > .46; this.pl.i.abre = u > .94; } L.update(dt); this.globo?.update(dt);
    this.baja = damp(this.baja, this.bajaT || 0, 3.4, dt); for (const k in this.cam) this.cam[k] += (this.v[k] - this.cam[k]) * (1 - Math.exp(-dt * this.vk)); this.ancho = damp(this.ancho, this.anchoT, 4, dt); const ob = L.pasando ? [lerp(90, -90, L.u), 98] : this.apQ, q = m4.pt(this.M, [ob[0], PH / 2 - ob[1], 14]), kk = 1 - Math.exp(-dt * 4.6); for (let i = 0; i < 3; i++) this.ap[i] += (q[i] - this.ap[i]) * kk;
    this.sopla = damp(this.sopla || 0, 0, 2, dt); for (const o of this.pol) { o.p[0] += (sin(T * .4 * o.v + o.f) * .05 - this.sopla * .8) * dt; o.p[1] += (.02 + .03 * sin(T * .6 + o.f * 2) + this.sopla * .2) * dt; o.p[2] += cos(T * .33 + o.f) * .03 * dt; if (o.p[1] > 2) o.p[1] = -.8; if (o.p[0] < -2.8) o.p[0] = 2.8; }
  }
  // ---- pintado
  vista() { const c = this.cam, K = this.K, T = this.t, g = GA + c.g + sin(T * .23) * .006, at = m4.pt(this.M, [c.x + sin(T * .31) * 1.2, c.y + 4 - this.baja * 21, 0]), D = LEJOS * (c.d + this.baja * .07); void K; return { eye: [at[0] + sin(T * .19) * .02, at[1] + sin(g) * D, at[2] + cos(g) * D], at, fov: FOV, near: .3, far: 60 }; }
  tiende() { // la manta, con las rodillas de alguien debajo
    const re = this.respira, T = this.t; void T; const E = 1.0; this.colcha.pon((x, y) => { const X = x - 550, Y = 500 - y, pd = (abs(sin(x / 78 * PI)) * abs(sin(y / 78 * PI))) ** .55 * 7, bl = smooth(330, 190, abs(X)) * smooth(210, 110, abs(Y)), rod = 78 * (Math.exp(-(((X - 118) / 105) ** 2) - ((Y - 215) / 100) ** 2) + Math.exp(-(((X + 128) / 105) ** 2) - ((Y - 205) / 100) ** 2)), pl = 9 * noise2(X * .008 + 3, Y * .011) + 5 * sin(X * .022 + Y * .013); return [X * E, Y, -30 + (pd + pl) * (1 - .8 * bl) - 8 * bl + rod * (1 - bl) + re * 2.0 - Math.max(0, abs(X) - 330) * .35 - Math.max(0, -Y - 190) * .30]; }); }
  draw(dt) {
    void dt; const G = this.G, gl = G.gl, sv = gl.env, L = this.luz, M = this.M, cam = this.vista(), V = this.libro.vistas(); this.libro.forma(); for (const [h] of V) h.forma?.(); this.tiende();
    const D = v3.sub(this.mano, this.ap), sol = v3.norm(D); this.fp = v3.add(this.ap, v3.mul(D, .86)); this.fd = v3.mul(sol, -1); const m = .30 + .70 * L, env = gl.env = { ...CUARTO, sun: sol, sunc: [1.10, .88, .58].map(v => v * L), amb: [.40, .37, .54].map(v => v * m), ambg: [.34, .27, .36].map(v => v * m) }, lu = { p: this.fp, d: this.fd, a: this.ancho * 1.06, k: L * (gl.hd ? .55 : .22), c: [1.50, 1.18, .72] }, base = { sun: sol, sunc: [.62, .51, .36].map(v => v * L), amb: [.36, .33, .46].map(v => v * m), ambg: [.28, .23, .32].map(v => v * m), rim: [.02, .02, .04], linterna: lu };
    gl.RAD[0] = 3.3; const cosas = () => { for (const [h] of V) h.piezas?.(M); }; gl.sombras([0, .35, .1], cosas, env.sombra); gl.caras.repinta(cam, gl.asp, true); gl.begin(cam, { nosky: true }); this.vp = gl.vp;
    this.colcha.draw(M, { ...base, pag: this.pagC, tejido: [1 / 78, 1 / 78, 0, 0], rug: .42, sunc: base.sunc.map(v => v * .42), amb: base.amb.map(v => v * .62), ambg: base.ambg.map(v => v * .62), linterna: { ...lu, k: lu.k * .62, a: lu.a * 1.12 } }); this.libro.draw(M, base); gl.env = env; gl.useWorld(gl.vpw, gl.ojo); cosas(); gl.setKind(0); gl.opaco(); this.motas(); const f = v3.dist(cam.eye, m4.pt(M, [this.cam.x, 6, 18])); gl.lente = { f, r: 1.15, s: .62 }; gl.post(); gl.env = sv; gl.RAD[0] = this.rad;
    const ui = G.ui; this.globo?.draw(ui); if (this.s.av > 0) ui.text(G.in.name('pause') + ' otra vez: saltar', ui.W - 14, 18, { f: 'd', k: 13, al: 1, c: [1.7, 1.6, 1.4], a: Math.min(1, this.s.av * 3) }); ui.draw(true); gl.end();
  }
  // el chorro de luz, que entra por la esquina, y la pelusa que flota en él
  motas() {
    const gl = this.G.gl, B = this.B, o = this.mano, D = v3.sub(this.ap, o), l = v3.len(D), A = v3.mul(D, 1 / l), Vv = v3.norm(v3.sub(gl.cam.eye, v3.mad(o, A, l * .5))), S = v3.norm(v3.cross(A, Vv)), k = this.luz, tn = Math.tan(this.ancho * .80), NX = 10, NY = 8; B.n = 0; if (k > .01) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const P = (a, b) => { const u = a / NX * 2 - 1, t = b / NY, s = l * t * .97, w = .10 + s * tn; return [v3.add(v3.mad(o, A, s), v3.mul(S, u * w)), k * (1 - u * u) ** 1.7 * lerp(.15, .015, t ** .7)]; }, q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; for (const [p, al] of q) B.v(p, 0, 0, [1.5, 1.18, .70], al, 0); } gl.quads(B, 4, { blando: .3 });
    for (const q of this.pol) { const e = v3.sub(q.p, o), s = v3.dot(e, A), r = v3.len(v3.sub(e, v3.mul(A, s))), w = .10 + s * tn, h = s > 0 && s < l ? clamp(1.25 - r / w) : 0, al = .05 + h * .7 * k, z = q.r; B.quad(v3.add(q.p, [-z, -z, 0]), v3.add(q.p, [z, -z, 0]), v3.add(q.p, [z, z, 0]), v3.add(q.p, [-z, z, 0]), h > .05 ? [1.7, 1.4, .95] : [.5, .5, .8], al, TILE.halo); } gl.quads(B, 4, { blando: .1 });
  }
  libera() { const G = this.G; G.gl.RAD[0] = this.rad; for (const h of this.hojas) h.libera(); this.libro.libera(); this.colcha.libera(); this.pagC.libera(); if (G.cuento === this) G.cuento = null; }
}
void ease; void rng;

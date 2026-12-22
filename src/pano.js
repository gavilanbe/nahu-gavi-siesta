// Un paño: una página de menú bordada en tela, con sus cremalleras, sus botones y la aguja que subraya lo elegido.
// No sabe dónde cuelga: quien lo usa le da la lona (forro de la mantita o sábana tendida) y con qué luz se ve.
import { Pagina, Lona, Cuerda, HILO } from './tela.js'; import { Actor } from './actor.js'; import { Batch } from './gl.js'; import { TILE } from './tiles.js'; import { H } from './ui.js'; import { m4, v3, clamp, lerp, damp, smooth, sin, cos, abs, PI, TAU, ease, Spring, mod, rng, hex, mixc } from './math.js';
const FY = 45, FH = 39; // filas de siestas: dónde empieza la primera y cuánto baja cada una
const NOM = { modorra: 'Modorra', huerta: 'Huerta', cala: 'Cala' }, FILAS = [['modorra', 8, 'm.'], ['huerta', 10, 'h.'], ['cala', 10, 'c.']], P2 = PI / 2;
// remiendos: uno distinto para cada siesta
const RET = [['vichy', '#ff7a6a'], ['dots', '#ffd24a'], ['stripes', '#ffffff'], ['aguayo', '#ffffff'], ['knit', '#ff9ac0'], ['plaid', '#ffffff'], ['tie', '#ffffff'], ['wool', '#ffe2a0'], ['towel', '#ffffff'], ['sock', '#ffffff'], ['vichy', '#7ad0ff'], ['shell', '#ffffff'], ['knit', '#8ae0b0'], ['dots', '#ff9a5a'], ['mask', '#ffffff'], ['wicker', '#ffd890'], ['vichy', '#b8a0ff']];
export const cuantas = (G, k) => FILAS.map(([l, n, p]) => [l, n, Object.keys(G.save.siestas).filter(q => q.startsWith(p)).length]);
export class Pano {
  // est: {c: color de hilo, tit: colores del rótulo, sub: segundo color, tapa: tela de los remiendos}
  constructor(G, P, W, est = {}) { this.G = G; this.P = P; this.W = W; this.e = { hilo: HILO.crema, dos: HILO.malva, tit: ['#fff0b8', '#ffb04e'], borde: [.10, .05, .18], ...est }; this.t = 0; this.cos = []; this.maqueta(); this.pag = new Pagina(G.gl, W, H, 4, 0, 0); this.w = P.items.map(() => ({ x: new Spring(0, 320, 22), pen: 0, pv: 0, ab: new Spring(0, 260, 12), giro: 0 })); P.items.forEach((q, i) => { if (q.set) { this.w[i].x.x = this.w[i].x.t = this.val(i); } this.w[i].va = q.set ? q.get() : 0; }); this.hil = new Hilvan(G); this.B = new Batch(4000); this.i = -1; }
  val(i) { const q = this.P.items[i]; return q.get() / (q.n - 1); }
  // ---- maqueta: dónde va cada cosa, en unidades de interfaz
  maqueta() {
    const P = this.P, W = this.W, ui = this.G.ui, L = P.items, w = (s, k = 18) => ui.width(s, 'd', k); this.C = []; const x0 = clamp(W * .055, 20, 40);
    if (P.id === 'opciones') { const lh = 28, y0 = 68, xv = x0 + 104, lar = clamp(W * .30, 124, 158); L.forEach((q, i) => { const y = y0 + i * lh + (q.set ? 0 : 4); this.C.push({ x: x0, y, w: q.set ? xv + lar - x0 + (q.txt ? 62 : 14) : w(q.t), h: 24, k: 18, a: xv + (q.txt ? w(q.txt[0], 15) + 14 : 0), b: q.txt ? xv + w(q.txt[0], 15) + 14 + 34 : xv + lar, tx: xv }); }); }
    else if (P.id === 'mandos') { const lh = 16.4, an = 228; L.forEach((q, i) => this.C.push({ x: x0, y: 61 + i * lh + (q.teclas ? 0 : 3), w: q.teclas ? an : w(q.t, 15), h: 16.4, k: 15 })); const r = Math.min(98, (W - x0 - an - 22) * .5); this.foco = [W - 10 - r - Math.max(0, (W - x0 - an - 22) * .5 - r) * .8, 16 + r, r]; }
    else { const n = L.length, lh = n > 4 ? 27 : 30, y0 = P.y0 ?? 116 + (n < 5 ? 6 : 0); L.forEach((q, i) => this.C.push({ x: x0 + 14, y: y0 + i * lh, w: w(q.t, 19), h: 25, k: 19 })); this.x1 = W - x0 + 4; this.px = clamp((W * .47 - 0) / 10, 18.6, 22.6); }
    this.x0 = x0;
  }
  // sitio de la siesta j de la fila f: x, y y radio
  hueco(f, j) { return [this.x1 - (9 - j) * this.px - 9, FY + f * FH + 15, 8.2]; }
  progreso() { const G = this.G, s = G.save, C = cuantas(G); return FILAS.map(([l, n], f) => ({ l, n, c: C[f][2], z: (s.zetas[l] || []).length, o: (s.sheep[l] || []).length, visto: l === 'modorra' || !!s.open[l] })); }
  // ---- lo pintado
  pinta(cose = null) {
    const P = this.P, ui = this.G.ui, e = this.e, id = P.id, vals = P.items.map(q => q.txt ? q.get() : '').join(), F = id === 'pausa' ? this.progreso() : null; let clave = id + '|' + this.W + '|' + vals + '|' + (this.G.in.pad ? 1 : 0) + '|' + P.items.length; if (F) { const viejas = cose?.map(q => q.f + '.' + q.j + '.' + (q.k * 14 | 0)).join(); clave += JSON.stringify(F) + viejas; }
    this.pag.pinta(this.G, clave, p => this.telas(p, F, cose), p => this.hilos(p, F, cose)); void ui; void e;
  }
  telas(p, F, cose) {
    const W = this.W, r = rng(7 + this.P.id.length * 13), base = this.e.tono || [.30, .27, .52]; // lunas y estrellas, tono sobre tono
    const libre = (x, y) => !this.C.some(c => x > c.x - 16 && x < c.x + c.w + 16 && y > c.y - 22 && y < c.y + 12) && !(this.P.id === 'pausa' && (x > this.x1 - 11 * this.px - 10 && y < 160 || x < 200 && y < 88)) && !(this.foco && Math.hypot(x - this.foco[0], y - this.foco[1]) < this.foco[2] + 14) && y > 52; if (this.e.lunas !== 0) for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, a = r() * TAU, k = r(); if (!libre(x, y)) continue; if (k < .3) this.luna(p, x, y, 6, a * .1 - .4, base); else if (k < .75) this.estrella(p, x, y, 3 + r() * 1.6, a, base); else p.disco(x, y, 1.3, base, 1); }
    if (this.P.id === 'pausa') { for (let f = 0; f < 3; f++) { const q = F[f]; for (let j = 0; j < q.n; j++) if (j < q.c) { const s = cose?.find(o => o.f === f && o.j === j); if (s && s.k <= 0) continue; this.remiendo(p, f, j); } } }
    if (this.foco) { const [x, y, R] = this.foco; p.remiendo(x, y, R * 2.13, R * 2.13, { l: 'sheet', c: '#fff3da', r: 4, ex: 2, e: .022, bajo: .74, sem: 3, irr: .25 }); }
    if (this.P.id === 'mandos') this.P.items.forEach((q, i) => { if (!q.teclas) return; const c = this.C[i], T = this.teclas(q); let x = c.x + c.w; for (let k = T.length - 1; k >= 0; k--) { if (T[k] === '+' || T[k].s) { const s = T[k].s || '+'; x -= p.width(s, 'd', 12) + 4; continue; } const w = Math.max(14, p.width(T[k], 'd', 12.5) + 8.5); p.remiendo(x - w / 2, c.y - 4.6, w, 14.2, { l: 'white', c: '#ffeccb', r: 1.6, ex: 6, sem: i * 3 + k, bajo: .72 }); x -= w + 3; } });
    if (this.P.id === 'opciones') this.P.items.forEach((q, i) => { const c = this.C[i]; if (q.set && !q.txt) { const m = (c.a + c.b) / 2, w = c.b - c.a + 26; p.remiendo(m, c.y - 5, w, 17, { l: 'knit', c: [.30, .24, .52], r: 1.4, ex: 9, sem: i, e: .09 }); } });
  }
  hilos(p, F, cose) {
    const P = this.P, e = this.e, W = this.W, L = P.items; if (P.id === 'pausa') { const [a, b] = P.t.split(' '); this.rotulo(p, a, this.x0, 46, 28, 0); this.rotulo(p, b, this.x0 + 9, 73, 28); } else if (P.t) this.rotulo(p, P.t, this.x0 - 2, 40, 25);
    L.forEach((q, i) => { const c = this.C[i]; p.borda(q.t, c.x, c.y, { k: c.k, c: e.hilo, b: e.borde });
      if (q.txt) { const v = q.get(); q.txt.forEach((s, k) => p.borda(s, k ? c.b + 14 : c.a - 14, c.y, { k: 15, al: k ? 0 : 1, c: k === v ? HILO.oro : e.dos, b: e.borde, a: k === v ? 1 : .8 })); for (const x of [c.a, c.b]) this.ojal(p, x, c.y - 5); p.puntadas([[c.a + 9, c.y - 5], [c.b - 9, c.y - 5]], { c: e.dos, paso: 5, largo: 3, g: .7 }); }
      if (q.teclas) { const T = this.teclas(q); let x = c.x + c.w; for (let k = T.length - 1; k >= 0; k--) { if (T[k] === '+' || T[k].s) { const s = T[k].s || '+', w = p.width(s, 'd', 12) + 4; p.borda(s, x - w + 2, c.y - .6, { k: 12, c: e.dos, b: null }); x -= w; continue; } const w = Math.max(14, p.width(T[k], 'd', 12.5) + 8.5); p.text(T[k], x - w / 2, c.y - .4, { f: 'd', k: 12.5, al: .5, c: [.26, .10, .22] }); x -= w + 3; } } });
    if (P.id === 'pausa') { F.forEach((q, f) => { const y = FY + f * FH, [hx] = this.hueco(f, 0); p.borda(q.visto ? NOM[q.l] : '…', hx - 9, y, { k: 15.5, c: e.hilo, b: e.borde }); if (q.visto) { p.borda(q.o + '/5', this.x1, y, { k: 14, al: 1, c: HILO.oro, b: e.borde }); this.cordero(p, this.x1 - 30, y - 4.4); const s = String(q.z); p.borda(s, this.x1 - 46, y, { k: 14, al: 1, c: HILO.malva, b: e.borde }); p.borda('z', this.x1 - 52 - p.width(s, 'd', 14), y, { k: 15, al: 1, c: HILO.malva, b: e.borde }); }
        for (let j = 0; j < q.n; j++) if (j < q.c) { const s = cose?.find(o => o.f === f && o.j === j); this.costura(p, f, j, s ? s.k : 1); } });
      const G = this.G, t = G.save.time | 0, h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; p.borda(`${G.count()} siestas · ${h ? h + ' h ' : ''}${m} min`, this.x1, FY - 20, { k: 13.5, al: 1, c: e.dos, b: null }); }
    if (this.foco) { const [x, y, R] = this.foco, Q = []; for (let i = 0; i < 72; i++) { const t = i / 72 * TAU; Q.push([x + cos(t) * (R * 1.022), y + sin(t) * (R * 1.022)]); } p.puntadas(Q, { c: HILO.rojo, paso: 7.6, largo: 4.8, g: 1.05, cierra: 1 }); }
    if (P.id === 'opciones') L.forEach((q, i) => { const c = this.C[i]; if (q.set && !q.txt) { const x0 = c.a - 11, x1 = c.b + 11; for (const y of [c.y - 11, c.y + 1]) p.puntadas([[x0, y], [x1, y]], { c: e.dos, paso: 4.6, largo: 2.8, g: .55 }); } }); void W;
  }
  teclas(q) { return q.teclas[this.G.in.pad ? 1 : 0]; }
  rotulo(p, s, x, y, k, raya = 1) { const [a, b] = this.e.tit, n = s.length; p.borda(s, x, y, { f: 't', k, c: a, c2: b, b: null }); const w = p.width(s, 't', k), Q = []; for (let i = 0; i <= 30; i++) { const u = i / 30; Q.push([x + 2 + u * (w - 4), y + 7.5 + sin(u * PI) * 2.4]); } if (raya) p.puntadas(Q, { c: HILO.rojo, paso: 6.4, largo: 4.2, g: 1.0 }); void n; }
  luna(p, x, y, r, a, c) { const n = 12, L = []; for (let i = 0; i <= n; i++) { const t = -1.9 + i / n * 3.8; L.push([[cos(t + a) * r, sin(t + a) * r], [cos(a) * r * .42 + cos(t * .86 + a) * r * .78, sin(a) * r * .42 + sin(t * .86 + a) * r * .78]]); } for (let i = 0; i < n; i++) { const [A, B] = L[i], [C, D] = L[i + 1], q = u => [x - u[0], y + u[1]]; p.tri4(q(A), q(C), q(D), q(B), c, c, c, c, 1); } }
  estrella(p, x, y, r, a, c) { const q = i => { const t = a + i / 10 * TAU, k = i & 1 ? r * .46 : r; return [x + cos(t) * k, y + sin(t) * k]; }; for (let i = 0; i < 10; i += 2) p.tri4([x, y], q(i - 1), q(i), q(i + 1), c, c, c, c, 1); }
  cordero(p, x, y) { const c = [1.0, .97, .92]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.disco(x + cos(a) * 3.6, y + sin(a) * 2.4, 2.4, c); } p.disco(x, y, 3.4, c); p.disco(x - 5, y - .6, 2.1, [.26, .16, .30]); for (const d of [-1.8, 1.6]) p.rect(x + d, y + 3.6, 1.2, 3, [.26, .16, .30]); }
  ojal(p, x, y) { const n = 22; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a); p.puntada([x + c * 5.6, y + s * 5.6], [x + c * 8.3, y + s * 8.3], .8, HILO.crema); } p.disco(x, y, 5.4, [.05, .03, .10]); }
  remiendo(p, f, j) { const [x, y] = this.hueco(f, j), i = f * 10 + j, [l, c] = RET[(i * 7 + f * 3) % RET.length]; p.remiendo(x, y, 17.4, 16.6, { l, c, rot: sin(i * 2.7) * .20, sem: i + 1, r: 2, ex: 5, e: l === 'aguayo' || l === 'towel' ? .035 : l === 'mask' ? .058 : .055, bajo: .78 }); }
  // las puntadas de un remiendo y, cosido del todo, su cara de dormido
  costura(p, f, j, k) { if (k <= .12) return; const [x, y] = this.hueco(f, j), i = f * 10 + j, r = sin(i * 2.7) * .20, cs = cos(r), sn = sin(r), Q = p.marco(-7.1, -6.7, 14.2, 13.4, 3.4, 4).map(([a, b]) => [x + a * cs - b * sn, y + a * sn + b * cs]); p.puntadas(Q, { c: i % 3 ? HILO.crema : HILO.oro, paso: 4.3, largo: 2.7, g: .62, cierra: 1, hasta: clamp((k - .12) / .74) }); if (k > .9) for (const s of [-1, 1]) { const A = []; for (let q = 0; q <= 6; q++) { const t = q / 6 * PI; A.push([x + s * 3 + cos(t) * 1.9, y - .6 + sin(t) * 1.7]); } for (let q = 0; q < 6; q++) p.puntada(A[q], A[q + 1], .62, [.16, .05, .16]); } }
  agujeros() { if (this.P.id !== 'pausa') return []; const F = this.progreso(), A = []; F.forEach((q, f) => { for (let j = 0; j < q.n; j++) { const s = this.cos.find(o => o.f === f && o.j === j); if (j < q.c && !(s && s.k < .1)) continue; const [x, y, R] = this.hueco(f, j); A.push([x, y, R * (.82 + .16 * sin(j * 5.3 + f)), j * 1.7 + f * 4.1]); } }); return A; }
  // ---- vida: muelles de los mandos y la aguja
  paso(dt, i, k = 1) { this.t += dt; const q = this.P.items[i], c = this.C[i]; if (i !== this.i) { this.i = i; if (q) this.hil.va(c.x - 1, c.y + 6, Math.min(c.w, this.G.ui.width(q.t, 'd', c.k)) + 2); } this.hil.paso(dt); { // la cremallera de la música canta: se abre y el tirador se columpia a cada golpe
      const b = this.P.id === 'opciones' ? this.G.snd.pulso?.() : null, n = b === null || b === undefined ? -1 : Math.floor(b); this.comp = n < 0 ? 0 : Math.exp(-(b - n) * 3.4); if (n !== this.golpe) { this.golpe = n; const j = this.P.items.findIndex(q => q.t === 'Música'), w = this.w[j]; if (n >= 0 && w && this.P.items[j].get() > 0) w.pv += (n & 1 ? 1 : -1) * 5; } }
    this.P.items.forEach((q, j) => { if (!q.set) return; const w = this.w[j], v = q.get(); if (v !== w.va) { const d = Math.sign(v - w.va); w.va = v; w.ab.kick(4); w.pv -= d * 9; } w.x.t = this.val(j); const x0 = w.x.x; w.x.step(dt); const ac = (w.x.v - (w.vx || 0)) / Math.max(dt, .001); w.vx = w.x.v; w.pv += (-150 * sin(w.pen) - 5.5 * w.pv - clamp(ac, -90, 90) * .55) * dt; w.pen += w.pv * dt; w.ab.step(dt); w.giro -= (w.x.x - x0) * (this.C[j].b - this.C[j].a) / 6.4; }); void k; }
  // las piezas de bulto, sobre la lona
  piezas(M, lona, { tinte = [1, 1, 1, 1], luz = [1.7, 1.5, 1.1], nota = 0 } = {}) {
    const G = this.G, gl = G.gl, pon = (n, m, o = {}) => { const a = pieza(G, n); a.mat.set(m4.mul(M, m)); a.tint = o.tinte || tinte; a.draw({ ds: true, ...o }); };
    if (this.P.id === 'opciones') this.P.items.forEach((q, i) => { if (!q.set) return; const c = this.C[i], w = this.w[i], y = c.y - 5; if (q.txt) { const x = lerp(c.a, c.b, w.x.x); pon('boton', m4.mul(lona.en(x, y, 1.6, 1, w.giro), m4.trs([0, 0, 0], [P2, 0, 0], 5.6 * (1 + w.ab.x * .4)))); return; }
      const xs = lerp(c.a, c.b, w.x.x), x0 = c.a - 5, x1 = c.b + 5, N = 34, ab = x => x > xs - 3 ? 0 : 4.3 * smooth(0, 14, x - x0) * smooth(0, 16, xs - 3 - x) ** .8 * (1 + .06 * nota * sin(x * .4 + this.t * 9) + (q.t === 'Música' ? (this.comp || 0) * (.10 + .34 * sin(x * .30 - this.t * 7)) : 0)), at = (x, d, h) => { const m = lona.en(x, y + d, h); return m; };
      for (let k = 0; k < N; k++) { const x = lerp(x0, x1, (k + .5) / N), h = ab(x), s = k & 1 ? 1 : -1; pon('diente', at(x, s * (h + (h < .1 ? .0 : 1.1)), .9), { tinte: [tinte[0] * 1.05, tinte[1], tinte[2] * .9, 1] }); }
      const m = lona.en(xs, y, 1.4, 11); pon('carro', m); pon('tirador', m4.mul(m, m4.trs([.02, 0, .19], [-.12, 0, w.pen], [1.35, 1.35, 1.35]))); this.boca(M, lona, x0, xs - 3, y, ab, luz); });
  }
  // lo que se ve por la cremallera abierta: la luz de fuera
  boca(M, lona, x0, x1, y, ab, luz) { const B = this.B; if (x1 - x0 < 3) return; const n = 16, z = m4.mul, f = (x, d, h = .5) => m4.pt(M, m4.pt(lona.en(x, y + d, 0), [0, 0, h])); void z; for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), ha = ab(a), hb = ab(b); for (const s of [-1, 1]) { const o = [f(a, 0), f(b, 0), f(b, s * hb), f(a, s * ha)], c1 = luz, c2 = v3.mul(luz, .55); B.v(o[0], 0, 0, c1, 1, 0); B.v(o[1], 0, 0, c1, 1, 0); B.v(o[2], 0, 0, c2, 1, 0); B.v(o[3], 0, 0, c2, 1, 0); } } }
  // planas: con la escena ya dibujada
  planas() { if (this.B.n) this.G.gl.quads(this.B, 0); }
  aguja(M, lona, tinte) { this.hil.draw(M, lona, tinte); }
  // rectángulos de pantalla para el ratón: aPantalla(x, y) → [x, y] de interfaz
  zonas(aP) { return this.P.items.map((q, i) => { const c = this.C[i], A = aP(c.x - 8, c.y - c.h * .72), B = aP(c.x + c.w + 8, c.y + c.h * .30), v0 = q.set ? aP(c.a, c.y)[0] : 0, v1 = q.set ? aP(c.b, c.y)[0] : 0; return [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[0], B[0]), Math.max(A[1], B[1]), v0, v1]; }); }
  libera() { this.pag.libera(); this.hil.libera(); }
}
// cacharro suelto, sin animación
export const pieza = (G, n) => { const A = G.ui.pz ||= {}; if (!A[n]) (A[n] = new Actor(G.gl, n)).update(0); return A[n]; };
// ---- la aguja: al cambiar de línea suelta el hilván viejo de un tirón y cose el nuevo
const NH = 46;
export class Hilvan {
  constructor(G) { this.G = G; const gl = G.gl; this.c = new Cuerda(gl, NH, { l: 'white', c: [1.9, .42, .34], k: 5 }); this.v = new Cuerda(gl, NH, { l: 'white', c: [1.9, .42, .34], k: 5 }); this.k = 1; this.d = 1; this.a = null; this.b = null; this.t = 0; }
  va(x, y, w) { if (this.b) { this.a = { ...this.b, k: this.k }; this.d = 0; } this.b = { x, y, w }; this.k = this.a ? -.32 : 0; }
  paso(dt) { this.t += dt; const v = 7.4; this.k = Math.min(1, this.k + dt * v * (this.k < 0 ? .9 : lerp(1, .55, this.k))); this.d = Math.min(1, this.d + dt * 8.5); }
  // cresta y valle de cada puntada: por encima se ve, por debajo se mete en la tela
  linea(lona, q, u0, u1) { const Q = [], n = Math.max(2, Math.round(q.w / 8)); for (let i = 0; i < NH; i++) { const u = lerp(u0, u1, i / (NH - 1)), f = u * n, h = 1.05 * Math.min(1, .28 + 2.1 * sin((f % 1) * PI) - .55); Q.push(m4.pt(lona.en(q.x + u * q.w, q.y + sin(u * 9 + q.x) * .35, 0), [0, 0, h])); } return Q; }
  draw(M, lona, tinte = [1, 1, 1, 1]) { const gl = this.G.gl, r = .82 * lona.u; if (this.a && this.d < 1) this.v.pon(this.linea(lona, this.a, ease.in(this.d) * this.a.k, Math.max(.01, this.a.k)), r).draw(M, this.o); const b = this.b; if (!b) return; const k = Math.max(0, this.k); if (k > .01) this.c.pon(this.linea(lona, b, 0, k), r).draw(M, this.o);
    // la aguja: volando hasta la línea, cosiendo y, al acabar, clavada
    let x, y, h, g, inc; if (this.k < 0) { const u = 1 + this.k / .32, a = this.a; x = lerp(a.x + a.w, b.x, ease.io(u)); y = lerp(a.y, b.y, ease.io(u)); h = 7 + 16 * sin(u * PI); g = Math.atan2(a.y - b.y, b.x - a.x - a.w); inc = .3 * cos(u * PI); } else { const f = k * Math.max(2, Math.round(b.w / 8)); x = b.x + k * b.w + 5; y = b.y; h = k < 1 ? 1.6 + 2.6 * sin(f * TAU) : 2.0; g = k < 1 ? 0 : -.16 + sin(this.t * 2.1) * .03; inc = k < 1 ? .35 * cos(f * TAU) : .22; }
    const A = pieza(this.G, 'aguja'); A.mat.set(m4.mul(M, m4.mul(lona.en(x, y, h), m4.mul(m4.trs([0, 0, 0], [0, 0, g]), m4.trs([9, 0, 0], [0, inc, 0], [22, 26, 26]))))); A.tint = [tinte[0] * 1.15, tinte[1] * 1.15, tinte[2] * 1.2, 1]; A.draw({ ds: true }); }
  o = {};
  libera() { this.c.libera(); this.v.libera(); }
}
void Lona; void damp; void abs; void mod; void hex; void mixc; void TILE;

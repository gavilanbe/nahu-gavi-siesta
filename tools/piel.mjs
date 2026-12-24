// Láminas: Nahu y Gavi no llevan losetas, llevan su propia piel. Cada volumen se corta en trozos casi planos, los trozos se colocan
// en una hoja cuadrada y cada punto de la hoja se pinta con una función de su sitio en reposo: nada se estira ni se recorta a tijera.
// El cuarto canal dice dos cosas: por debajo de .25, lo que brilla (nariz, uñas, pico); por encima, cuánto mide ahí el pelo.
import { Model, nets, snap, simplify, grad, smin, smax } from './sdf.mjs'; import { clamp, lerp, smooth, v3, rng, noise3 } from '../src/math.js';
const { max, min, abs, exp, floor, ceil, round, hypot, sin, cos, atan2, PI } = Math, TAU = PI * 2;
export const PIEL = 252, OJO = 250;
export const brillo = g => clamp(g) * .24, pelo = l => l <= 0 ? 0 : .26 + .74 * clamp(l);

// ---------- desenrollar
const EJES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function trozos(V, T, giro = [0, 0, 0]) {
  const n = T.length, N = T.map(t => { const [a, b, c] = t.map(i => V[i]); return v3.cross(v3.sub(b, a), v3.sub(c, a)); }), U = N.map(v3.norm), E = new Map(), ad = T.map(() => []);
  T.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], y = a < b ? a * 1e6 + b : b * 1e6 + a, o = E.get(y); if (o === undefined) E.set(y, i); else { ad[i].push(o); ad[o].push(i); } } });
  const lab = U.map(u => { let m = 0, q = -9; EJES.forEach((e, i) => { const d = v3.dot(u, e); if (d > q) { q = d; m = i; } }); return m; });
  for (let r = 0; r < 6; r++) for (let i = 0; i < n; i++) { const c = [0, 0, 0, 0, 0, 0]; for (const j of ad[i]) c[lab[j]]++; for (let k = 0; k < 6; k++) if (k !== lab[i] && c[k] >= 2 && v3.dot(U[i], EJES[k]) > .25) lab[i] = k; }
  const de = new Int32Array(n).fill(-1), C = []; const junta = () => { de.fill(-1); C.length = 0; for (let i = 0; i < n; i++) { if (de[i] >= 0) continue; const L = [i]; de[i] = C.length; for (let q = 0; q < L.length; q++) for (const j of ad[L[q]]) if (de[j] < 0 && lab[j] === lab[i]) { de[j] = C.length; L.push(j); } C.push(L); } };
  junta(); for (let r = 0; r < 8; r++) { let h = 0; for (const L of C) { if (L.length > 14) continue; const c = {}; for (const i of L) for (const j of ad[i]) if (de[j] !== de[i]) c[lab[j]] = (c[lab[j]] || 0) + 1; const k = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; if (!k) continue; for (const i of L) lab[i] = +k[0]; h = 1; } if (!h) break; junta(); }
  return C.map(L => { // cada trozo, visto de frente y girado para que ocupe poco
    let m = [0, 0, 0]; for (const i of L) m = v3.add(m, N[i]); m = v3.norm(m); const X = v3.norm(v3.cross(abs(m[1]) > .9 ? [0, 0, 1] : [0, 1, 0], m)), Y = v3.cross(m, X), id = new Set(L.flatMap(i => T[i])), P = [...id].map(i => [i, v3.dot(V[i], X), v3.dot(V[i], Y)]); let best = null;
    for (let k = 0; k < 24; k++) { const a = k / 24 * PI / 2, c = cos(a), s = sin(a); let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; for (const [, x, y] of P) { const u = x * c + y * s, v = -x * s + y * c; x0 = min(x0, u); x1 = max(x1, u); y0 = min(y0, v); y1 = max(y1, v); } const A = (x1 - x0) * (y1 - y0); if (!best || A < best.A) best = { A, a, x0, y0, w: x1 - x0, h: y1 - y0 }; }
    const c = cos(best.a), s = sin(best.a), vu = best.h > best.w, uv = new Map(); for (const [i, x, y] of P) { const u = x * c + y * s - best.x0, v = -x * s + y * c - best.y0; uv.set(i, vu ? [v, best.w - u] : [u, v]); } return { T: L.map(i => T[i]), uv, w: vu ? best.h : best.w, h: vu ? best.w : best.h }; });
}
// coloca rectángulos por filas de abajo arriba siguiendo la línea del horizonte
function coloca(R, S) {
  let L = [[0, 0, S]]; for (const r of R) { let b = null; for (let i = 0; i < L.length; i++) { const x = L[i][0]; if (x + r.pw > S) break; let y = 0, w = r.pw; for (let j = i; w > 0 && j < L.length; j++) { y = max(y, L[j][1]); w -= L[j][2]; } if (y + r.ph <= S && (!b || y < b.y)) b = { x, y }; } if (!b) return false; r.x = b.x; r.y = b.y;
    const Q = []; for (const [x, y, w] of L) { const a = max(x, b.x), z = min(x + w, b.x + r.pw); if (a >= z) { Q.push([x, y, w]); continue; } if (x < a) Q.push([x, y, a - x]); if (x + w > z) Q.push([z, y, x + w - z]); } Q.push([b.x, b.y + r.ph, r.pw]); Q.sort((p, q) => p[0] - q[0]); L = []; for (const q of Q) { const l = L[L.length - 1]; if (l && l[1] === q[1]) l[2] += q[2]; else L.push(q); } }
  return true;
}

export class Lamina extends Model {
  constructor(name, bones, { lado = 2048, raya = .0055 } = {}) { super(name, bones); this.lado = +(process.env.LADO || lado); this.raya = raya; this.P = []; this.D = []; this.deD = []; this.pe = new Map(); }
  group(k = 0, o = {}) { const l = this.g[this.g.length - 1]; if (l && (!!l.pelo !== !!o.pelo || !!l.ojo !== !!o.ojo)) { this.g.push({ s: this.i.length, n: 0, k, ...o }); return; } super.group(k, o); }
  // Un volumen con piel. body y sub, como en sdf(). prep(malla) → algo que recibe pinta(p, n, algo) → [r, g, b, cuarto canal].
  // largo(p, n): el pelo más largo de por ahí, en metros. cae(p, n): hacia dónde se tumba (su medida, cuánto). peso(p, n, w): corrige los huesos. den: más o menos hoja
  pel({ body, sub, cell = .02, tris = 1500, lo, hi, keep, soft = .03, peso, prep, pinta, largo, cae, den = 1, ao = 1, aos = 1, xf }) {
    const t0 = Date.now(), B = body.map(b => ({ f: b[0], b: Array.isArray(b[1]) ? null : this.bone(b[1]), bf: Array.isArray(b[1]) ? b[1].map(x => this.bone(x)) : null, k: b[2] ?? .05 })); let f = (x, y, z) => { let d = B[0].f(x, y, z); for (let i = 1; i < B.length; i++) d = smin(d, B[i].f(x, y, z), B[i].k); return d; };
    if (sub) { const f0 = f; f = (x, y, z) => { let d = f0(x, y, z); for (const s of sub) d = smax(d, -s[0](x, y, z), s[1] ?? .02); return d; }; } let M = nets(f, lo.map(v => v - cell * 2.5), hi.map(v => v + cell * 2.5), cell); if (!M.T.length) throw new Error(this.name + ': sin malla'); snap(f, M.V); M = simplify(M.V, M.T, tris, keep); snap(f, M.V, 3, .8);
    const N = M.V.map(p => grad(f, p, cell * .3)), W = M.V.map(p => { const D = new Map(), add = (b, d) => { if (!D.has(b) || D.get(b) > d) D.set(b, d); }; for (const q of B) { const d = q.f(p[0], p[1], p[2]); if (q.bf) { const a = this.piv[q.bf[0]], ax = v3.sub(this.piv[q.bf[1]], a), t = clamp(v3.dot(v3.sub(p, a), ax) / (v3.dot(ax, ax) || 1)); add(q.bf[0], d + max(0, t - .5) * .5); add(q.bf[1], d + max(0, .5 - t) * .5); } else add(q.b, d); } const L = [...D].sort((a, b) => a[1] - b[1]); return L.length === 1 ? [L[0][0], L[0][0], 1] : [L[0][0], L[1][0], 1 / (1 + exp(-(L[1][1] - L[0][1]) / soft))]; });
    if (peso) W.forEach((w, i) => { const q = peso(M.V[i], N[i], w); if (q) W[i] = [this.bone(q[0]), this.bone(q[1] ?? q[0]), q[2] ?? 1]; });
    const A = M.V.map((p, i) => { let s = 0, m = 0; for (const h of [.03, .08, .16, .28]) { const hh = h * aos; s += clamp(f(p[0] + N[i][0] * hh, p[1] + N[i][1] * hh, p[2] + N[i][2] * hh) / hh) / (1 + h * 4); m += 1 / (1 + h * 4); } const d = 1 - lerp(1, s / m, .62 * ao), sh = .93 + .13 * N[i][1]; return [sh * (1 - d * .62), sh * (1 - d * .95), sh * (1 - d)]; });
    const C = trozos(M.V, M.T); C.forEach(c => { c.den = den; }); this.P.push({ V: M.V, T: M.T, N, W, A, C, f, prep, pinta, largo, cae, xf }); if (process.env.HABLA) console.log(this.name, 'volumen', this.P.length, M.T.length + ' tris', C.length + ' trozos', Date.now() - t0 + 'ms'); return this;
  }
  // un rectángulo de la hoja para dibujar en plano (una pluma, un botón): fn(u, v) → [r, g, b, cuarto canal]. w y h, en partes de la hoja
  dibujo(w, h, fn) { const d = { fw: w, fh: h, fn }; this.D.push(d); return d; }
  // vértice que coge su color de un dibujo
  vd(d, p, n, uv, c, b0, b1 = b0, w = 1) { const i = this.vert(p, n, [0, 0], c, 1, PIEL, this.bone(b0), this.bone(b1), w, 0); this.deD.push([i, d, uv[0], uv[1]]); return i; }
  // ojo con volumen: casquete fino que mira a +Z; el sombreador le pone la córnea y los párpados (ojo.js)
  globo(c, r, side, bone, { rot = [0, 0, 0], full = 1.34, na = 40, nr = 16 } = {}) {
    const [cx, sx, cy, sy] = [cos(rot[0]), sin(rot[0]), cos(rot[1]), sin(rot[1])], G = p => { let [x, y, z] = p;[y, z] = [y * cx - z * sx, y * sx + z * cx];[x, z] = [x * cy + z * sy, -x * sy + z * cy]; return [x, y, z]; }; this.group(0, { ojo: 1 }); const b = this.bone(bone), F = [], mx = sin(min(full, PI / 2));
    for (let j = 0; j <= nr; j++) { const t = (j / nr) ** .8 * full, fila = []; for (let i = 0; i <= na; i++) { const a = i / na * TAU, q = [sin(t) * cos(a), sin(t) * sin(a), cos(t)], nn = G(v3.norm([q[0] / r[0], q[1] / r[1], q[2] / r[2]])); fila.push(this.vert(v3.add(c, G([q[0] * r[0], q[1] * r[1], q[2] * r[2]])), nn, [clamp(.5 + q[0] / mx * .5) * .5 + side * .5, clamp(.5 - q[1] / mx * .5)], [1, 1, 1], side ? 1 : .5, OJO, b, b, 1, 0)); } F.push(fila); } // el alfa dice qué ojo es
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { if (j) this.i.push(F[j][i], F[j + 1][i], F[j + 1][i + 1], F[j][i], F[j + 1][i + 1], F[j][i + 1]); else this.i.push(F[0][0], F[1][i], F[1][i + 1]); } return this;
  }
  // reparte la hoja, escribe los vértices y la pinta entera
  cierra() {
    const S = this.lado, MG = max(2, round(S / 512)), R = this.P.flatMap(P => P.C), t0 = Date.now(); for (const d of this.D) { d.pw = round(d.fw * S) + MG * 2; d.ph = round(d.fh * S) + MG * 2; } let a = S * .02, b = S * 4; const cabe = s => { for (const c of R) { c.pw = ceil(c.w * s * c.den) + MG * 2 + 1; c.ph = ceil(c.h * s * c.den) + MG * 2 + 1; } return coloca([...R, ...this.D].sort((p, q) => q.ph - p.ph || q.pw - p.pw), S); }; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; cabe(m) ? a = m : b = m; } if (!cabe(a)) throw new Error(this.name + ': la lámina no cabe'); const s = a, LM = max(1e-6, ...this.P.flatMap(P => P.largo ? P.V.map((p, i) => P.largo(p, P.N[i])) : [0]));
    for (const P of this.P) { this.group(0, P.largo ? { pelo: 1 } : {}); for (const c of P.C) { const id = new Map(), k = s * c.den, g = i => { let q = id.get(i); if (q === undefined) { const [x, y] = c.uv.get(i), p = P.V[i], n = P.N[i]; q = this.vert(p, n, [(c.x + MG + .5 + x * k) / S, (c.y + MG + .5 + y * k) / S], P.A[i], 1, PIEL, P.W[i][0], P.W[i][1], P.W[i][2], 0); id.set(i, q); if (P.largo) { let d = P.cae?.(p, n) || [0, 0, 0]; d = v3.sub(d, v3.mul(n, v3.dot(d, n))); const l = v3.len(d); if (l > 1) d = v3.mul(d, 1 / l); this.pe.set(q, [...d, P.largo(p, n) / LM]); } } return q; }; for (const t of c.T) this.i.push(g(t[0]), g(t[1]), g(t[2])); } } this.group(0);
    for (const [i, d, u, v] of this.deD) this.v[i][2] = [(d.x + MG + u * (d.pw - MG * 2)) / S, (d.y + MG + v * (d.ph - MG * 2)) / S];
    const I = new Uint8ClampedArray(S * S * 4), F = new Uint8Array(S * S), pon = (k, c) => { I[k * 4] = c[0] * 255; I[k * 4 + 1] = c[1] * 255; I[k * 4 + 2] = c[2] * 255; I[k * 4 + 3] = c[3] * 255; F[k] = 1; };
    for (const P of this.P) { const ctx = P.prep?.(P); for (const c of P.C) { const k = s * c.den; for (const t of c.T) { const q = t.map(i => { const [x, y] = c.uv.get(i); return [c.x + MG + .5 + x * k, c.y + MG + .5 + y * k]; }), [A, B, D] = q, ar = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); if (abs(ar) < 1e-6) continue; const x0 = max(0, floor(min(A[0], B[0], D[0]) - 1)), x1 = min(S - 1, ceil(max(A[0], B[0], D[0]))), y0 = max(0, floor(min(A[1], B[1], D[1]) - 1)), y1 = min(S - 1, ceil(max(A[1], B[1], D[1]))), pa = P.V[t[0]], pb = P.V[t[1]], pc = P.V[t[2]], na = P.N[t[0]], nb = P.N[t[1]], nc = P.N[t[2]];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + .5, py = y + .5, w1 = ((px - A[0]) * (D[1] - A[1]) - (py - A[1]) * (D[0] - A[0])) / ar, w2 = ((B[0] - A[0]) * (py - A[1]) - (B[1] - A[1]) * (px - A[0])) / ar, w0 = 1 - w1 - w2; if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue; const K = y * S + x; if (F[K]) continue; const p = [pa[0] * w0 + pb[0] * w1 + pc[0] * w2, pa[1] * w0 + pb[1] * w1 + pc[1] * w2, pa[2] * w0 + pb[2] * w1 + pc[2] * w2], n = v3.norm([na[0] * w0 + nb[0] * w1 + nc[0] * w2, na[1] * w0 + nb[1] * w1 + nc[1] * w2, na[2] * w0 + nb[2] * w1 + nc[2] * w2]), e = P.f(p[0], p[1], p[2]); if (abs(e) < .03) { p[0] -= n[0] * e; p[1] -= n[1] * e; p[2] -= n[2] * e; } pon(K, P.pinta(p, n, ctx)); } } } }
    for (const d of this.D) for (let y = 0; y < d.ph; y++) for (let x = 0; x < d.pw; x++) { const u = clamp((x + .5 - MG) / (d.pw - MG * 2)), v = clamp((y + .5 - MG) / (d.ph - MG * 2)); pon((d.y + y) * S + d.x + x, d.fn(u, v)); }
    ensancha(I, F, S, MG + 2); rellena(I, F, S); this.info.pelo = LM; this.info.pd = 1 / (this.raya * 32) / (s / S); this.info.pxu = s; this.lam = { w: S, h: S, d: I }; if (process.env.HABLA) console.log(this.name, 'lámina', Date.now() - t0 + 'ms', s.toFixed(0) + ' px/m', 'pelo', LM); return this;
  }
  pack() { const r = super.pack(), n = this.v.length, pe = new Int8Array(n * 4); for (const [i, q] of this.pe) { for (let k = 0; k < 3; k++) pe[i * 4 + k] = round(q[k] * 127); pe[i * 4 + 3] = round(clamp(q[3]) * 127); } r.pe = pe; r.lam = this.lam; return r; }
}
// cada trozo se ensancha con su propio color unos puntos más allá del borde: si no, por la costura asoma el del vecino
function ensancha(I, F, S, m) {
  const D = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]], junto = (k, f) => { const x = k % S, y = (k / S) | 0; for (const [a, b] of D) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < S && v < S) f(v * S + u); } };
  let L = []; for (let k = 0; k < S * S; k++) if (!F[k]) { let h = 0; junto(k, q => { h |= F[q]; }); if (h) L.push(k); }
  for (let r = 0; r < m && L.length; r++) {
    const C = L.map(k => { let c = 0; const q = [0, 0, 0, 0]; junto(k, j => { if (F[j]) { c++; for (let e = 0; e < 4; e++) q[e] += I[j * 4 + e]; } }); return q.map(v => v / c); }), Q = new Set();
    L.forEach((k, i) => { F[k] = 1; for (let e = 0; e < 4; e++) I[k * 4 + e] = C[i][e]; }); for (const k of L) junto(k, j => { if (!F[j]) Q.add(j); }); L = [...Q];
  }
}
// lo que queda vacío coge el color de lo más cercano, para que al reducir la hoja no se cuele el fondo por las costuras
function rellena(I, F, S) {
  const N = [[I, F, S]]; for (let s = S; s > 1; s >>= 1) { const [a, f] = N[N.length - 1], h = s >> 1, b = new Uint8ClampedArray(h * h * 4), g = new Uint8Array(h * h); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { let c = 0, q = [0, 0, 0, 0]; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (y * 2 + j) * s + x * 2 + i; if (!f[k]) continue; c++; for (let e = 0; e < 4; e++) q[e] += a[k * 4 + e]; } if (c) { const k = y * h + x; g[k] = 1; for (let e = 0; e < 4; e++) b[k * 4 + e] = q[e] / c; } } N.push([b, g, h]); }
  for (let l = N.length - 2; l >= 0; l--) { const [a, f, s] = N[l], [b, , h] = N[l + 1]; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const k = y * s + x; if (f[k]) continue; const j = min(h - 1, y >> 1) * h + min(h - 1, x >> 1); for (let e = 0; e < 4; e++) a[k * 4 + e] = b[j * 4 + e]; } }
}

// ---------- pintar
export const mez = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const dentro = (d, w = .004) => smooth(w, -w, d); // 1 dentro de un volumen, 0 fuera, con el borde de w
export const veta = (p, f, sd = 0) => noise3(p[0] * f + sd, p[1] * f + sd * 1.3, p[2] * f - sd);
// reparte puntos por una malla sin que se amontonen. paso(p, n) → distancia mínima ahí (0: nada)
export function siembra(M, paso, { semilla = 1, n = 9000 } = {}) {
  const r = rng(semilla), A = []; let s = 0; for (const t of M.T) { const [a, b, c] = t.map(i => M.V[i]); s += v3.len(v3.cross(v3.sub(b, a), v3.sub(c, a))); A.push(s); } const L = []; for (let k = 0; k < n; k++) { const q = r() * s; let i = 0, j = A.length - 1; while (i < j) { const m = (i + j) >> 1; A[m] < q ? i = m + 1 : j = m; } const t = M.T[i]; let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, mz = K => [0, 1, 2].map(e => K[t[0]][e] * w + K[t[1]][e] * u + K[t[2]][e] * v), p = mz(M.V), nn = v3.norm(mz(M.N)), d = paso(p, nn); if (!d) continue; if (L.some(o => v3.dist(o.p, p) < (o.d + d) / 2)) continue; L.push({ p, n: nn, d, a: r() * TAU, s: [r(), r(), r(), r(), r()] }); } return L;
}
// deja a mano solo las manchas que tocan un punto
export class Rejilla { constructor(L, R) { this.c = R; this.m = new Map(); for (const o of L) { const r = o.r; for (let x = floor((o.p[0] - r) / R); x <= floor((o.p[0] + r) / R); x++) for (let y = floor((o.p[1] - r) / R); y <= floor((o.p[1] + r) / R); y++) for (let z = floor((o.p[2] - r) / R); z <= floor((o.p[2] + r) / R); z++) { const k = x * 73856093 ^ y * 19349663 ^ z * 83492791; (this.m.get(k) || this.m.set(k, []).get(k)).push(o); } } } en(p) { const R = this.c; return this.m.get(floor(p[0] / R) * 73856093 ^ floor(p[1] / R) * 19349663 ^ floor(p[2] / R) * 83492791) || NADA; } } const NADA = [];
// de un punto de la piel al plano de una mancha (su marco se prepara una vez)
export const marcoDe = (o, abajo = [0, -1, 0]) => { const Y = v3.norm(v3.sub(abajo, v3.mul(o.n, v3.dot(abajo, o.n)))), X = v3.cross(Y, o.n), c = cos(o.g || 0), s = sin(o.g || 0); o.X = v3.add(v3.mul(X, c), v3.mul(Y, s)); o.Y = v3.sub(v3.mul(Y, c), v3.mul(X, s)); return o; };
export const enPlano = (o, p) => { const d = v3.sub(p, o.p), z = v3.dot(d, o.n); return [v3.dot(d, o.X) / o.r, v3.dot(d, o.Y) / o.r, z / o.r]; };
// la roseta del jaguar: un corro irregular de trazos gordos, partido por donde le da la gana, tostado por dentro y con algún punto suelto. → [oscuro, tostado]
export function roseta(x, y, s, w = .06) {
  const az = k => { const q = sin(k * 12.9898 + s[1] * 78.2 + s[2] * 37.7) * 43758.5453; return q - floor(q); }; y *= .84 + .30 * s[0]; const th = atan2(y, x), r = hypot(x, y), n = 3 + floor(az(1) * 2.6), R = .66 + .085 * cos(th * (2 + floor(az(2) * 2)) + az(3) * TAU) + .045 * cos(th * 5 + az(4) * TAU);
  let g = 9; for (let i = 0; i < n; i++) { const a = (i + .70 * az(10 + i)) / n * TAU + s[1] * TAU, b = az(20 + i) < .28 ? 0 : .09 + .24 * az(30 + i); let e = abs(th - a) % TAU; if (e > PI) e = TAU - e; if (b) g = min(g, e - b); } const h = (.205 + .055 * cos(th * 3 + az(5) * TAU) + .035 * cos(th * 7 + az(6) * TAU)) * Math.sqrt(clamp(g * r / .16));
  let d = h > .03 ? smooth(w, -w, abs(r - R) - h) : 0; if (s[3] > .30) { const a = az(7) * TAU, q = .05 + .13 * az(8); d = max(d, smooth(w, -w, hypot(x - cos(a) * q, (y - sin(a) * q) * 1.25) - (.095 + .055 * az(9)))); if (s[3] > .72) d = max(d, smooth(w, -w, hypot(x + cos(a) * (q + .12), y + sin(a) * (q + .10)) - .085)); } return [d, smooth(R + .06, R - .12, r)];
}
export const lunar = (x, y, s, w = .10) => { const th = atan2(y, x); return smooth(w, -w, hypot(x, y * (1 - .28 * s[0])) - (.72 + .10 * sin(th * 2 + s[1] * 6) + .07 * sin(th * 3 + s[2] * 6))); };

// Modelador: volumen por campos de distancia -> malla -> simplificar -> cortar por color -> pesos de hueso.
import { clamp, lerp, smooth, hex, mixc, v3, noise3 } from '../src/math.js';
import { TILE } from '../src/tiles.js';
const { hypot, abs, max, min, sqrt, cos, sin, exp, PI } = Math;
// ---------- primitivas (devuelven f(x,y,z))
const rotInv = r => { const [cx, sx, cy, sy, cz, sz] = [cos(r[0]), sin(r[0]), cos(r[1]), sin(r[1]), cos(r[2]), sin(r[2])]; const m = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx]; return (x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z]; };
const at = (c, rot, f) => { if (!rot) return (x, y, z) => f(x - c[0], y - c[1], z - c[2]); const R = rotInv(rot); return (x, y, z) => { const p = R(x - c[0], y - c[1], z - c[2]); return f(p[0], p[1], p[2]); }; };
export const sph = (c, r) => (x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r;
export const ell = (c, r, rot) => at(c, rot, (x, y, z) => { const a = hypot(x / r[0], y / r[1], z / r[2]), b = hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2])); return b < 1e-9 ? -min(...r) : a * (a - 1) / b; });
export const cap = (a, b, ra, rb = ra) => { const d = v3.sub(b, a), l2 = v3.dot(d, d) || 1e-9; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * d[0] + py * d[1] + pz * d[2]) / l2); return hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - lerp(ra, rb, t); }; };
export const box = (c, h, r = .02, rot) => at(c, rot, (x, y, z) => { const a = abs(x) - h[0] + r, b = abs(y) - h[1] + r, d = abs(z) - h[2] + r; return hypot(max(a, 0), max(b, 0), max(d, 0)) + min(max(a, b, d), 0) - r; });
export const tor = (c, R, r, rot, sy = 1) => at(c, rot, (x, y, z) => hypot(hypot(x, z) - R, y / sy) - r);
export const cyl = (c, r, h, rd = .02, rot) => at(c, rot, (x, y, z) => { const a = hypot(x, z) - r + rd, b = abs(y) - h + rd; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - rd; });
export const cone = (c, r0, r1, h, rd = .02, rot) => at(c, rot, (x, y, z) => { const t = clamp(y / h), R = lerp(r0, r1, t); const a = (hypot(x, z) - R) / sqrt(1 + ((r0 - r1) / h) ** 2), b = max(-y, y - h); return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - rd; });
export const curve = (P, R) => { const S = []; for (let i = 0; i < P.length - 1; i++) S.push(cap(P[i], P[i + 1], R[i], R[i + 1])); return (x, y, z) => { let d = 1e9; for (const f of S) d = min(d, f(x, y, z)); return d; }; };
export const smin = (a, b, k) => { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const U = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const SUB = (a, b, k = .02) => (x, y, z) => smax(a(x, y, z), -b(x, y, z), k);
export const INT = (a, b, k = .02) => (x, y, z) => smax(a(x, y, z), b(x, y, z), k);
export const mir = f => (x, y, z) => f(abs(x), y, z);
export const off = (f, r) => (x, y, z) => f(x, y, z) - r;
export const disp = (f, amp, fr, sd = 0) => (x, y, z) => f(x, y, z) + noise3(x * fr + sd, y * fr + sd * 1.7, z * fr - sd) * amp;
export const above = h => (x, y, z) => h - y;
export const below = h => (x, y, z) => y - h;

// ---------- extracción de malla (surface nets)
export function nets(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), V = [], T = []; let q = 0;
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) F[q++] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const I = (i, j, k) => (k * Y + j) * X + i;
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let m = 0, c = [0, 0, 0], e = 0; const d = []; for (let a = 0; a < 8; a++) { const v = F[I(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))]; d.push(v); if (v < 0) m |= 1 << a; } if (m === 0 || m === 255) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { const g = a | b; if (g === a) continue; if ((d[a] < 0) !== (d[g] < 0)) { const t = d[a] / (d[a] - d[g]); c[0] += (a & 1) + (b === 1 ? t : 0); c[1] += (a >> 1 & 1) + (b === 2 ? t : 0); c[2] += (a >> 2) + (b === 4 ? t : 0); e++; } }
    id[I(i, j, k)] = V.length; V.push([lo[0] + (i + c[0] / e) * h, lo[1] + (j + c[1] / e) * h, lo[2] + (k + c[2] / e) * h]);
  }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? T.push([a, b, c], [a, c, d]) : T.push([a, c, b], [a, d, c]); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const a = F[I(i, j, k)] < 0; if (a !== F[I(i + 1, j, k)] < 0) quad(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], a); if (a !== F[I(i, j + 1, k)] < 0) quad(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], a); if (a !== F[I(i, j, k + 1)] < 0) quad(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], a); }
  return { V, T };
}
export const grad = (f, p, e = .002) => v3.norm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]);
export const snap = (f, V, n = 3, k = .9) => { for (const p of V) for (let i = 0; i < n; i++) { const d = f(p[0], p[1], p[2]); if (abs(d) < 1e-5) break; const g = grad(f, p); p[0] -= g[0] * d * k; p[1] -= g[1] * d * k; p[2] -= g[2] * d * k; } };

// ---------- simplificar por cuádricas
export function simplify(V, T, target, keep) {
  const Q = V.map(() => new Float64Array(10)), adj = V.map(() => new Set()), alive = T.map(() => true); let cnt = T.length;
  const pl = (t) => { const [a, b, c] = t.map(i => V[i]), n = v3.cross(v3.sub(b, a), v3.sub(c, a)), l = v3.len(n) || 1e-12; return [n[0] / l, n[1] / l, n[2] / l, -(n[0] * a[0] + n[1] * a[1] + n[2] * a[2]) / l, l]; };
  T.forEach((t, i) => { const [a, b, c, d, w] = pl(t), q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d]; for (const v of t) { adj[v].add(i); for (let k = 0; k < 10; k++) Q[v][k] += q[k] * w; } });
  // bordes abiertos: plano perpendicular
  const E = new Map(); T.forEach(t => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], y = a < b ? a * 1e6 + b : b * 1e6 + a; E.set(y, (E.get(y) || 0) + 1); } });
  T.forEach(t => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], y = a < b ? a * 1e6 + b : b * 1e6 + a; if (E.get(y) === 1) { const n = pl(t), e = v3.sub(V[b], V[a]), m = v3.norm(v3.cross(e, n)), d = -v3.dot(m, V[a]), w = v3.dot(e, e) * 20, q = [m[0] * m[0], m[0] * m[1], m[0] * m[2], m[0] * d, m[1] * m[1], m[1] * m[2], m[1] * d, m[2] * m[2], m[2] * d, d * d]; for (const v of [a, b]) for (let i = 0; i < 10; i++) Q[v][i] += q[i] * w; } } });
  const err = (q, p) => { const [x, y, z] = p; return q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]; };
  const ver = new Uint32Array(V.length), heap = [], dead = new Uint8Array(V.length);
  const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].c <= heap[i].c) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].c < heap[c].c) c++; if (heap[i].c <= heap[c].c) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
  const cand = (a, b) => { const q = Q[a].map((v, i) => v + Q[b][i]); const [A, B, C, D, E2, F, G, H, I2, J] = q; let p = null; const det = A * (E2 * H - F * F) - B * (B * H - F * C) + C * (B * F - E2 * C);
    if (abs(det) > 1e-9) { const x = -(D * (E2 * H - F * F) - B * (G * H - F * I2) + C * (G * F - E2 * I2)) / det, y = -(A * (G * H - I2 * F) - D * (B * H - F * C) + C * (B * I2 - G * C)) / det, z = -(A * (E2 * I2 - F * G) - B * (B * I2 - G * C) + D * (B * F - E2 * C)) / det; p = [x, y, z]; const m = v3.lerp(V[a], V[b], .5); if (v3.dist(p, m) > v3.dist(V[a], V[b]) * 1.2) p = null; }
    let c = 1e18; for (const o of [p, v3.lerp(V[a], V[b], .5), V[a], V[b]]) if (o) { const e = err(q, o); if (e < c) { c = e; p = o; } } const L = v3.dist(V[a], V[b]); c = max(c, 0) + L * L * L * 1e-4; if (keep) c *= 1 + keep(p); push({ c, a, b, p, va: ver[a], vb: ver[b] }); };
  const seen = new Set(); T.forEach(t => { for (let k = 0; k < 3; k++) { const a = min(t[k], t[(k + 1) % 3]), b = max(t[k], t[(k + 1) % 3]), y = a * 1e6 + b; if (!seen.has(y)) { seen.add(y); cand(a, b); } } });
  while (cnt > target && heap.length) {
    const e = pop(); if (dead[e.a] || dead[e.b] || ver[e.a] !== e.va || ver[e.b] !== e.vb) continue; let ok = true; const nb = new Set();
    for (const [v, o] of [[e.a, e.b], [e.b, e.a]]) for (const t of adj[v]) { if (!alive[t]) continue; const tr = T[t]; tr.forEach(i => { if (i !== v) nb.add(i); }); if (tr.includes(o)) continue; const n0 = pl(tr), P = tr.map(i => i === v ? e.p : V[i]), m = v3.cross(v3.sub(P[1], P[0]), v3.sub(P[2], P[0])), l = v3.len(m); if (l < 1e-10 || (m[0] * n0[0] + m[1] * n0[1] + m[2] * n0[2]) / l < .25) { ok = false; break; } }
    if (!ok) continue; let sh = 0; const na = new Set(), nbb = new Set(); for (const t of adj[e.a]) if (alive[t]) T[t].forEach(i => na.add(i)); for (const t of adj[e.b]) if (alive[t]) T[t].forEach(i => nbb.add(i)); for (const i of na) if (nbb.has(i) && i !== e.a && i !== e.b) sh++; if (sh > 2) continue;
    V[e.a] = e.p.slice(); for (let k = 0; k < 10; k++) Q[e.a][k] += Q[e.b][k]; dead[e.b] = 1; ver[e.a]++;
    for (const t of adj[e.b]) { if (!alive[t]) continue; const tr = T[t]; if (tr.includes(e.a)) { alive[t] = false; cnt--; } else { tr[tr.indexOf(e.b)] = e.a; adj[e.a].add(t); } }
    const nn = new Set(); for (const t of adj[e.a]) if (alive[t]) T[t].forEach(i => { if (i !== e.a) nn.add(i); }); for (const i of nn) cand(min(i, e.a), max(i, e.a));
  }
  const map = new Int32Array(V.length).fill(-1), NV = [], NT = []; T.forEach((t, i) => { if (!alive[i]) return; NT.push(t.map(v => { if (map[v] < 0) { map[v] = NV.length; NV.push(V[v]); } return map[v]; })); }); return { V: NV, T: NT };
}
// corta la malla por la superficie g=0
function cut(M, g) {
  const { V, T } = M, G = V.map(p => g(p[0], p[1], p[2])), el = new Map(); // ajustar al borde los vértices casi en él
  const nb = V.map(() => 1e9); for (const t of T) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], l = v3.dist(V[a], V[b]); nb[a] = min(nb[a], l); nb[b] = min(nb[b], l); }
  for (let i = 0; i < G.length; i++) if (abs(G[i]) < nb[i] * .16) G[i] = 0;
  const mid = (a, b) => { const y = a < b ? a * 1e6 + b : b * 1e6 + a; if (el.has(y)) return el.get(y); const [p, q] = a < b ? [a, b] : [b, a]; let lo = 0, hi = 1; const s = G[p] < 0; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, P = v3.lerp(V[p], V[q], m); (g(P[0], P[1], P[2]) < 0) === s ? lo = m : hi = m; } V.push(v3.lerp(V[p], V[q], (lo + hi) / 2)); G.push(0); el.set(y, V.length - 1); return V.length - 1; };
  const N = []; for (const t of T) { const s = t.map(i => Math.sign(G[i])); const ps = s.filter(v => v > 0).length, ng = s.filter(v => v < 0).length; if (!ps || !ng) { N.push(t); continue; }
    if (ps + ng === 2) { const z = s.indexOf(0), a = t[z], b = t[(z + 1) % 3], c = t[(z + 2) % 3], m = mid(b, c); N.push([a, b, m], [a, m, c]); }
    else { const o = ps === 1 ? s.findIndex(v => v > 0) : s.findIndex(v => v < 0), a = t[o], b = t[(o + 1) % 3], c = t[(o + 2) % 3], m = mid(a, b), n = mid(a, c); N.push([a, m, n]); v3.dist(V[m], V[c]) < v3.dist(V[b], V[n]) ? N.push([m, b, c], [m, c, n]) : N.push([m, b, n], [b, c, n]); } }
  M.T = N; return M;
}

// ---------- construcción de modelos
// finura: tri multiplica los triángulos de los volúmenes, celda encoge la rejilla y seg multiplica las divisiones de tubos y superficies
export const CAL = { tri: 1, celda: 1, seg: 1 };
export class Model {
  constructor(name, bones = {}) { this.name = name; this.bones = Object.keys(bones); this.par = []; this.piv = []; for (const k of this.bones) { const [p, x, y, z] = bones[k]; this.par.push(p === null ? -1 : this.bones.indexOf(p)); this.piv.push([x, y, z]); } this.v = []; this.i = []; this.g = []; this.info = {}; }
  bone(b) { if (b === undefined) return 0; const i = typeof b === 'number' ? b : this.bones.indexOf(b); if (i < 0) throw new Error(this.name + ': hueso ' + b); return i; }
  vert(p, n, uv, c, a, layer, b0 = 0, b1 = 0, w = 1, tri = 0) { this.v.push([p, n, uv, c, a, layer, b0, b1, w, tri]); return this.v.length - 1; }
  group(k = 0, o = {}) { const l = this.g[this.g.length - 1]; if (l && l.k === k && !!l.ds === !!o.ds && !o.sc && !l.sc && !!l.capa === !!o.capa) return; this.g.push({ s: this.i.length, n: 0, k, ...o }); }
  end() { const G = this.g; for (let i = 0; i < G.length; i++) G[i].n = (i + 1 < G.length ? G[i + 1].s : this.i.length) - G[i].s; this.g = G.filter(g => g.n); }
  // body: [f, hueso, k] ...; paint: [{f?, c, l, tri}] en orden (el último que contiene al punto manda)
  sdf({ body, sub, cell = .04, tris = 400, paint, lo, hi, keep, ao = 1, soft = .03, uv, crease = 0, shade = 1, k = 0, xf, cal = this.cal || CAL }) {
    tris = Math.round(tris * cal.tri); cell *= cal.celda; const P = body.map(b => ({ f: b[0], b: Array.isArray(b[1]) ? null : this.bone(b[1]), bf: Array.isArray(b[1]) ? b[1].map(x => this.bone(x)) : null, k: b[2] ?? .05 }));
    let f = (x, y, z) => { let d = P[0].f(x, y, z); for (let i = 1; i < P.length; i++) d = smin(d, P[i].f(x, y, z), P[i].k); return d; }; if (sub) { const f0 = f; f = (x, y, z) => { let d = f0(x, y, z); for (const s of sub) d = smax(d, -s[0](x, y, z), s[1] ?? .02); return d; }; }
    if (!lo) { // caja por tanteo
      lo = [1e9, 1e9, 1e9]; hi = [-1e9, -1e9, -1e9]; const R = this.range || 3, s = this.range ? this.range / 28 : .1; for (let x = -R; x <= R; x += s) for (let y = -R * .4; y <= R * 1.6; y += s) for (let z = -R; z <= R; z += s) if (f(x, y, z) < s * .9) { lo = [min(lo[0], x), min(lo[1], y), min(lo[2], z)]; hi = [max(hi[0], x), max(hi[1], y), max(hi[2], z)]; } if (lo[0] > hi[0]) throw new Error(this.name + ': volumen vacío'); }
    lo = lo.map(v => v - cell * 2.5); hi = hi.map(v => v + cell * 2.5);
    let M = nets(f, lo, hi, cell); if (!M.T.length) throw new Error(this.name + ': sin malla'); snap(f, M.V); M = simplify(M.V, M.T, tris, keep); snap(f, M.V, 3, .8);
    for (const p of paint) if (p.f) M = cut(M, p.f);
    const joints = new Set(P.flatMap(p => p.bf || [p.b])); const wt = p => { const D = new Map(); for (const q of P) { const d = q.f(p[0], p[1], p[2]); const add = (b, d) => { if (!D.has(b) || D.get(b) > d) D.set(b, d); }; if (q.bf) { // repartir entre dos huesos según la posición a lo largo
              const A = this.piv[q.bf[0]], B = this.piv[q.bf[1]], ax = v3.sub(B, A), t = clamp(v3.dot(v3.sub(p, A), ax) / (v3.dot(ax, ax) || 1)); add(q.bf[0], d + max(0, t - .5) * .5); add(q.bf[1], d + max(0, .5 - t) * .5); } else add(q.b, d); } const L = [...D].sort((a, b) => a[1] - b[1]); if (L.length === 1) return [L[0][0], L[0][0], 1]; const e = exp(-(L[1][1] - L[0][1]) / soft); return [L[0][0], L[1][0], 1 / (1 + e)]; };
    // normales por esquina si hay arista viva
    const fn = M.T.map(t => { const [a, b, c] = t.map(i => M.V[i]); return v3.cross(v3.sub(b, a), v3.sub(c, a)); }); let vt = null; if (crease) { vt = M.V.map(() => []); M.T.forEach((t, i) => t.forEach(v => vt[v].push(i))); } const cs = cos(crease * PI / 180);
    const cache = new Map(), W = [], N = [], A = []; this.group(k);
    M.T.forEach((t, ti) => { if (v3.len(fn[ti]) < 1e-10) return; const c = [0, 1, 2].map(q => (M.V[t[0]][q] + M.V[t[1]][q] + M.V[t[2]][q]) / 3); let r = 0; const fn0 = v3.norm(fn[ti]); paint.forEach((p, i) => { if ((!p.f || p.f(c[0], c[1], c[2]) < 0) && (!p.nf || p.nf(fn0, c))) r = i; }); const pt = paint[r], ly = TILE[pt.l || 'white']; if (ly === undefined) throw new Error('textura ' + pt.l);
      const uvs = pt.uv || uv ? t.map(i => (pt.uv || uv)(M.V[i][0], M.V[i][1], M.V[i][2])) : null; if (uvs) { const m = max(...uvs.map(q => q[0])); uvs.forEach(q => { if (m - q[0] > (pt.uw || .5)) q[0] += (pt.uw || .5) * 2; }); }
      const fN = v3.norm(fn[ti]); const ix = t.map((i, q) => { let nn, kn = ''; if (crease) { let s = [0, 0, 0]; for (const j of vt[i]) { const m = v3.norm(fn[j]); if (v3.dot(m, fN) > cs) s = v3.add(s, fn[j]); } nn = v3.norm(s); kn = nn.map(v => Math.round(v * 20)).join(); } const key = i + '|' + r + '|' + kn + (uvs ? '|' + uvs[q].map(v => v.toFixed(3)) : ''); if (cache.has(key)) return cache.get(key); const p = M.V[i]; nn ||= N[i] ||= grad(f, p, cell * .25); const w = W[i] ||= wt(p);
        let a = A[i]; if (a === undefined) { let s = 0, m = 0; for (const h of [.03, .08, .16, .28]) { const hh = h * (this.aos || 1); s += clamp(f(p[0] + nn[0] * hh, p[1] + nn[1] * hh, p[2] + nn[2] * hh) / hh) / (1 + h * 4); m += 1 / (1 + h * 4); } a = A[i] = lerp(1, s / m, .62 * ao); }
        let cc = typeof pt.c === 'function' ? hex(pt.c(p[0], p[1], p[2], nn)) : hex(pt.c); const sh = lerp(1, .93 + .13 * nn[1], shade); const d = 1 - a; cc = [cc[0] * sh * (1 - d * .62), cc[1] * sh * (1 - d * .95), cc[2] * sh * (1 - d)]; const id = this.vert(p, nn, uvs ? uvs[q] : [0, 0], cc, pt.a ?? 1, ly, w[0], w[1], w[2], pt.em ? -1 : pt.tri === false || uvs || !pt.l ? 0 : 1); cache.set(key, id); return id; }); this.i.push(...ix); });
    return this;
  }
  // superficie paramétrica: fn(u,v) -> {p, uv, c, w:[b0,b1,w]}
  surf(nu, nv, fn, { l = 'white', c = '#fff', bone, k = 0, ds = false, closeU = false, flip = false, em = 0, group = {}, cal = this.cal || CAL } = {}) {
    const Q = cal.seg; if (Q > 1) { if (nu > 1 || closeU) nu = Math.round(nu * Q); if (nv > 1) nv = Math.round(nv * Q); } const G = [], h = 1e-3; this.group(k, { ds, ...group }); const b = this.bone(bone);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, q = fn(u, v), P = Array.isArray(q) ? { p: q } : q, g = (a, d) => { const r = fn(a, d); return Array.isArray(r) ? r : r.p; }; const u0 = closeU ? u - h : max(0, u - h), u1 = closeU ? u + h : min(1, u + h); let n = v3.cross(v3.sub(g(u1, v), g(u0, v)), v3.sub(g(u, min(1, v + h)), g(u, max(0, v - h)))); if (v3.len(n) < 1e-12) { const v2 = v < .5 ? v + .02 : v - .02; n = v3.cross(v3.sub(g(u1, v2), g(u0, v2)), v3.sub(g(u, min(1, v2 + h)), g(u, max(0, v2 - h)))); } n = v3.norm(n); if (flip) n = v3.mul(n, -1); const w = P.w ? [this.bone(P.w[0]), this.bone(P.w[1] ?? P.w[0]), P.w[2] ?? 1] : [b, b, 1]; G.push(this.vert(P.p, P.n || n, P.uv || [u, v], hex(P.c || c), P.a ?? 1, TILE[P.l || l], w[0], w[1], w[2], em ? -1 : 0)); }
    const at = (i, j) => G[j * (nu + 1) + i]; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; const tr = [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]; for (const t of tr) { const [A, B, C] = t.map(x => this.v[x][0]); if (v3.len(v3.cross(v3.sub(B, A), v3.sub(C, A))) < 1e-9) continue; flip ? this.i.push(t[0], t[2], t[1]) : this.i.push(...t); } } return this;
  }
  // tubo/torneado a lo largo de una curva; r(t) -> [rx, ry] ; ang inicial
  tube(P, R, { seg = 8, l = 'white', c = '#fff', bone, w, uv = [1, 1], caps = true, k = 0, up = [0, 1, 0], c2, cal = this.cal || CAL } = {}) {
    if (cal.seg > 1 && seg > 4) seg = Math.round(seg * cal.seg); const n = P.length, D = P.map((p, i) => v3.norm(v3.sub(P[min(n - 1, i + 1)], P[max(0, i - 1)]))); let X = v3.norm(v3.cross(abs(v3.dot(up, D[0])) > .95 ? [1, 0, 0] : up, D[0])); this.group(k); const rows = [], b = this.bone(bone); let s = 0;
    for (let i = 0; i < n; i++) { X = v3.norm(v3.sub(X, v3.mul(D[i], v3.dot(X, D[i])))); const Y = v3.cross(D[i], X), r = Array.isArray(R[i]) ? R[i] : [R[i], R[i]]; if (i) s += v3.dist(P[i], P[i - 1]); const row = []; const wt = w ? w(i / (n - 1), P[i]) : [b, b, 1]; for (let j = 0; j <= seg; j++) { const a = j / seg * PI * 2, ca = cos(a), sa = sin(a); const p = v3.add(P[i], v3.add(v3.mul(X, ca * r[0]), v3.mul(Y, sa * r[1]))); const dr = i < n - 1 ? (Array.isArray(R[i + 1]) ? R[i + 1][0] : R[i + 1]) - r[0] : r[0] - (Array.isArray(R[i - 1]) ? R[i - 1][0] : R[i - 1]); const ds = max(1e-4, v3.dist(P[min(n - 1, i + 1)], P[i < n - 1 ? i : i - 1])); let nn = v3.norm(v3.add(v3.mul(X, ca * r[1]), v3.mul(Y, sa * r[0]))); nn = v3.norm(v3.sub(nn, v3.mul(D[i], dr / ds))); const cc = typeof c === 'function' ? c(i / (n - 1), a, p, nn) : c; row.push(this.vert(p, nn, [j / seg * uv[0], s * uv[1]], hex(cc), 1, TILE[l], this.bone(wt[0]), this.bone(wt[1] ?? wt[0]), wt[2] ?? 1, 0)); } rows.push(row); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) this.i.push(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i][j], rows[i + 1][j + 1], rows[i + 1][j]);
    if (caps) for (const [i, sg] of [[0, -1], [n - 1, 1]]) { const r = Array.isArray(R[i]) ? R[i][0] : R[i]; if (r < .004) continue; const wt = w ? w(i / (n - 1), P[i]) : [b, b, 1], nn = v3.mul(D[i], sg), cc = hex(c2 || (typeof c === 'function' ? c(i / (n - 1), 0, P[i], nn) : c)), W = [this.bone(wt[0]), this.bone(wt[1] ?? wt[0]), wt[2] ?? 1]; const o = this.vert(P[i], nn, [.5, .5], cc, 1, TILE[l], ...W, 0); const ring = rows[i].map((v, j) => this.vert(this.v[v][0], nn, [.5 + .5 * cos(j / seg * PI * 2), .5 + .5 * sin(j / seg * PI * 2)], cc, 1, TILE[l], ...W, 0)); for (let j = 0; j < seg; j++) sg > 0 ? this.i.push(o, ring[j], ring[j + 1]) : this.i.push(o, ring[j + 1], ring[j]); }
    return this;
  }
  // ojo: casquete que mira a +Z (o a dir); UV planas para la textura pintada en marcha. side 0 izq, 1 dcha
  eye(c, r, side, bone, { rot = [0, 0, 0], layer = 250, n = 7, full = 1.25 } = {}) {
    const [cx, sx, cy, sy] = [cos(rot[0]), sin(rot[0]), cos(rot[1]), sin(rot[1])], T = p => { let [x, y, z] = p;[y, z] = [y * cx - z * sx, y * sx + z * cx];[x, z] = [x * cy + z * sy, -x * sy + z * cy]; return [x, y, z]; }; this.group(0); const b = this.bone(bone), rows = []; for (let j = 0; j <= 3; j++) { const t = j / 3 * full, row = []; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * PI * 2, q = [sin(t) * cos(a), sin(t) * sin(a), cos(t)], pl = [q[0] * r[0], q[1] * r[1], q[2] * r[2]]; const nn = T(v3.norm([q[0] / r[0], q[1] / r[1], q[2] / r[2]])); const mx = sin(full); const s = t >= PI / 2 ? 1 : sin(t); const u = .5 + q[0] / mx * .49, v = .5 - q[1] / mx * .49; row.push(this.vert(v3.add(c, T(pl)), nn, [(u * .5) + side * .5, v], [1, 1, 1], 1, 250, b, b, 1, 0)); } rows.push(row); }
    for (let i = 0; i < n * 2; i++) { this.i.push(rows[0][0], rows[1][i], rows[1][i + 1]); for (let j = 1; j < 3; j++) this.i.push(rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i], rows[j + 1][i + 1], rows[j][i + 1]); } return this;
  }
  // boca pintada en marcha: rejilla pegada a lo que ya haya de cara. c: centro de los labios; h: medias medidas de la lámina; jaw: hueso que arrastra la parte de abajo
  boca(c, [hx, hy], bone, { jaw = null, n = 14, m = 12, dz = .008, cut = .3, lim = 1e9, baja = .5, plana = 0 } = {}) {
    const V = this.v, I = this.i, T = []; for (let i = 0; i < I.length; i += 3) { const A = V[I[i]][0], B = V[I[i + 1]][0], C = V[I[i + 2]][0]; if (max(A[0], B[0], C[0]) < c[0] - hx || min(A[0], B[0], C[0]) > c[0] + hx || max(A[1], B[1], C[1]) < c[1] - hy * 1.5 || min(A[1], B[1], C[1]) > c[1] + hy || max(A[2], B[2], C[2]) < c[2] - lim || min(A[2], B[2], C[2]) > c[2] + lim) continue; const d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (abs(d) > 1e-9) T.push([A, B, C, d, V[I[i]][1], V[I[i + 1]][1], V[I[i + 2]][1]]); }
    const P = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, x = c[0] + (u - .5) * 2 * hx, y = c[1] + (22 / 64 - v) * 2 * hy; let z = -1e9, N = null; for (const [A, B, C, d, na, nb, nc] of T) { const a = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d, b = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d, g = 1 - a - b; if (a < -1e-6 || b < -1e-6 || g < -1e-6) continue; const q = a * A[2] + b * B[2] + g * C[2]; if (q > z && q < c[2] + lim) { const nn = [0, 1, 2].map(k => a * na[k] + b * nb[k] + g * nc[k]); if (nn[2] > .05) { z = q; N = nn; } } } if (plana) { const q = (u - .5) * 2; z = c[2] - q * q * hx * .18; N = v3.norm([q * .3, 0, 1]); } P.push({ x, y, u, v, z, h: z, N }); }
    if (!P.some(p => p.N)) throw new Error(this.name + ': la boca no toca la cara'); const at = (i, j) => P[j * (n + 1) + i]; for (let k = 0; k < 40 && P.some(p => !p.N); k++) { const L = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const p = at(i, j); if (p.N) continue; const Q = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => i + a >= 0 && i + a <= n && j + b >= 0 && j + b <= m ? at(i + a, j + b) : null).filter(q => q?.N); if (Q.length) L.push([p, Q]); } for (const [p, Q] of L) { p.z = min(...Q.map(q => q.z)) - hx * .06; p.N = v3.norm(Q.reduce((s, q) => v3.add(s, q.N), [0, 0, 0])); p.h = -1e9; } }
    for (let k = 0; k < 3; k++) { const Z = P.map((p, q) => { const i = q % (n + 1), j = (q / (n + 1)) | 0; let s = p.z * 2, w = 2; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (i + a >= 0 && i + a <= n && j + b >= 0 && j + b <= m) { s += at(i + a, j + b).z; w++; } return s / w; }); P.forEach((p, q) => { p.z = max(Z[q], p.h); }); }
    this.group(1, { cut, sc: [0, 0] }); /* grupo aparte: recorta más fino */ const b = this.bone(bone), jw = jaw ? this.bone(jaw) : b, ix = P.map(p => { const w = jaw ? 1 - clamp((p.v - 22 / 64) / .30) * baja : 1; return this.vert([p.x, p.y, p.z + dz], v3.norm(p.N), [.004 + p.u * .992, .004 + p.v * .992], [1, 1, 1], 1, 251, b, jw, w, 0); });
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = ix[j * (n + 1) + i], q = ix[j * (n + 1) + i + 1], d = ix[(j + 1) * (n + 1) + i], e = ix[(j + 1) * (n + 1) + i + 1]; this.i.push(a, d, e, a, e, q); } this.group(0); this.conBoca = 1; return this;
  }
  // lo macizo y lo recortado no dependen del orden: los trozos iguales van juntos, en una sola orden de dibujo
  junta() {
    const K = new Map(), R = []; for (const { s, n, ...o } of this.g) { if (!n) continue; const k = o.k <= 1 ? JSON.stringify(Object.entries(o).filter(q => q[1]).sort()) : null, q = k && K.get(k); if (q) { q.t.push([s, n]); continue; } const w = { o, t: [[s, n]] }; if (k) K.set(k, w); R.push(w); }
    const I = []; this.g = R.map(({ o, t }) => { const s = I.length; for (const [a, b] of t) for (let i = a; i < a + b; i++) I.push(this.i[i]); return { s, n: I.length - s, ...o }; }); this.i = I;
  }
  pack() {
    this.end(); this.junta(); for (const g of this.g) if (g.ds) for (let i = g.s; i < g.s + g.n; i += 3) { const [A, B, C] = [0, 1, 2].map(k => this.v[this.i[i + k]]); if (v3.dot(v3.cross(v3.sub(B[0], A[0]), v3.sub(C[0], A[0])), v3.add(A[1], v3.add(B[1], C[1]))) < 0) [this.i[i + 1], this.i[i + 2]] = [this.i[i + 2], this.i[i + 1]]; } // lo de doble cara: que el derecho sea el de su normal
    const n = this.v.length, b = new ArrayBuffer(n * 32), f = new Float32Array(b), u = new Uint8Array(b), s = new Int8Array(b), q = x => Math.round(clamp(x * .5) * 255);
    this.v.forEach(([p, nn, uv, c, a, l, b0, b1, w, tri], i) => { const k = i * 8, j = i * 32; f[k] = p[0]; f[k + 1] = p[1]; f[k + 2] = p[2]; s[j + 12] = Math.round(nn[0] * 127); s[j + 13] = Math.round(nn[1] * 127); s[j + 14] = Math.round(nn[2] * 127); s[j + 15] = tri > 0 ? 127 : tri < 0 ? -127 : 0; f[k + 4] = uv[0]; f[k + 5] = uv[1]; u[j + 24] = q(c[0]); u[j + 25] = q(c[1]); u[j + 26] = q(c[2]); u[j + 27] = Math.round(clamp(a) * 255); u[j + 28] = l; u[j + 29] = b0; u[j + 30] = b1; u[j + 31] = Math.round(clamp(w) * 255); });
    let r = 0; for (const v of this.v) r = max(r, v3.len(v[0])); return { name: this.name, vb: u, ib: new Uint16Array(this.i), groups: this.g, bones: this.bones, par: this.par, piv: this.piv, tris: this.i.length / 3, r, info: this.info };
  }
}

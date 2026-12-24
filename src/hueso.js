// Herramientas de esqueleto: matrices de un hueso, patas que llegan a un punto, poses clave con solape y huesos con inercia.
import { m4, v3, clamp, lerp, sin, cos, abs, min, max, PI } from './math.js';
const V0 = [0, 0, 0], LM = new Float32Array(16);
const local = (r, i, o) => { const { par, piv } = r.M, k = i * 3, a = piv[i], b = par[i] < 0 ? V0 : piv[par[i]]; return m4.trs([a[0] - b[0] + r.pos[k], a[1] - b[1] + r.pos[k + 1], a[2] - b[2] + r.pos[k + 2]], [r.rot[k], r.rot[k + 1], r.rot[k + 2]], 1, o); };
// matriz del hueso en el modelo con lo que lleva puesto ahora mismo (sin escalas ni físicas)
export function global(r, i) { const L = local(r, i, new Float32Array(16)), p = r.M.par[i]; return p < 0 ? L : m4.mul(global(r, p), L, new Float32Array(16)); }
const T3 = (a, b) => { const o = new Float32Array(9); for (let c = 0; c < 3; c++) for (let f = 0; f < 3; f++) o[c * 3 + f] = a[f * 3] * b[c * 3] + a[f * 3 + 1] * b[c * 3 + 1] + a[f * 3 + 2] * b[c * 3 + 2]; return o; }; // aᵀ·b
const X3 = (a, b) => { const o = new Float32Array(9); for (let c = 0; c < 3; c++) for (let f = 0; f < 3; f++) o[c * 3 + f] = a[f] * b[c * 3] + a[3 + f] * b[c * 3 + 1] + a[6 + f] * b[c * 3 + 2]; return o; };
const tr = m => new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]);
const de4 = m => new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]);
const marco = (u, n) => { const w = v3.cross(u, n); return new Float32Array([...u, ...n, ...w]); };
export const euler = R => [Math.asin(clamp(-R[7], -1, 1)), Math.atan2(R[6], R[8]), Math.atan2(R[1], R[4])]; // R = Ry·Rx·Rz
export const giro3 = (x, y, z) => de4(m4.trs(V0, [x, y, z], 1, LM));
// de un giro a otro por el camino corto, y no ángulo por ángulo (a y b: [x, y, z] como en r.rot). k puede pasarse de 1
const cuat = e => { const [a, b, c] = e.map(v => v / 2), sx = sin(a), cx = cos(a), sy = sin(b), cy = cos(b), sz = sin(c), cz = cos(c); return [cy * sx * cz + sy * cx * sz, sy * cx * cz - cy * sx * sz, cy * cx * sz - sy * sx * cz, cy * cx * cz + sy * sx * sz]; }, vuelta = v => v - 2 * PI * Math.round(v / (2 * PI));
export function gira(a, b, k) {
  const p = cuat(a); let q = cuat(b), d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]; if (d < 0) { d = -d; q = q.map(v => -v); } const t = Math.acos(min(1, d)), n = sin(t), u = n > 1e-3 ? sin((1 - k) * t) / n : 1 - k, w = n > 1e-3 ? sin(k * t) / n : k; const o = [0, 1, 2, 3].map(i => p[i] * u + q[i] * w), l = Math.hypot(...o) || 1, [x, y, z, h] = o.map(v => v / l);
  const e = euler([1 - 2 * (y * y + z * z), 2 * (x * y + h * z), 2 * (x * z - h * y), 2 * (x * y - h * z), 1 - 2 * (x * x + z * z), 2 * (y * z + h * x), 2 * (x * z + h * y), 2 * (y * z - h * x), 1 - 2 * (x * x + y * y)]), f = [PI - e[0], e[1] + PI, e[2] + PI], cerca = v => v.map((q, i) => a[i] + vuelta(q - a[i])), lejos = v => v.reduce((m, q, i) => m + abs(q - a[i]), 0), A = cerca(e), B = cerca(f); return lejos(A) <= lejos(B) ? A : B;
}
const pon = (r, i, e) => { const k = i * 3; r.rot[k] = e[0]; r.rot[k + 1] = e[1]; r.rot[k + 2] = e[2]; };
// lleva la punta c (un hueso, o un punto de la pose de reposo que cuelga de b) de la cadena a-b-c al punto T (en el modelo, girado con la raíz). polo: hacia dónde dobla. F: orientación de la punta
export function llega(r, a, b, c, T, { polo = [0, 0, 1], polo0 = polo, est = 0, F = null, k = 1 } = {}) {
  const { par, piv } = r.M, ia = r.idx[a], ib = r.idx[b], suelta = Array.isArray(c), ic = suelta ? ib : r.idx[c], pc = suelta ? c : piv[ic], ip = par[ia], P = global(r, ip), R0 = global(r, 0), PR = de4(P), kb = ib * 3, kc = ic * 3;
  const A = m4.pt(P, [piv[ia][0] - piv[ip][0] + r.pos[ia * 3], piv[ia][1] - piv[ip][1] + r.pos[ia * 3 + 1], piv[ia][2] - piv[ip][2] + r.pos[ia * 3 + 2]]), G = m4.pt(R0, T), pl = m4.dir(R0, polo);
  const u0 = v3.sub(piv[ib], piv[ia]), w0 = v3.sub(pc, piv[ib]); let la = v3.len(u0), lb = v3.len(w0), D = v3.sub(G, A), d = v3.len(D) || 1e-4; const h = v3.mul(D, 1 / d), uu = v3.mul(u0, 1 / la), ww = v3.mul(w0, 1 / lb); let s = 0;
  if (d > (la + lb) * .998) { s = min((d - (la + lb) * .998) / 2, est); if (suelta) la += s * 2; else { la += s; lb += s; } } d = clamp(d, abs(la - lb) + .015, (la + lb) * .998);
  let N = v3.sub(pl, v3.mul(h, v3.dot(pl, h))); N = v3.norm(v3.len(N) < 1e-4 ? [0, 0, 1] : N); const ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca), K = v3.add(v3.mul(h, la * ca), v3.mul(N, la * sa)), u1 = v3.norm(K), w1 = v3.norm(v3.sub(v3.mul(h, d), K)), n1 = v3.norm(v3.cross(h, N));
  const Ra = X3(marco(u1, n1), tr(marco(uu, v3.norm(v3.cross(uu, polo0))))), Rb = X3(marco(w1, n1), tr(marco(ww, v3.norm(v3.cross(ww, polo0)))));
  pon(r, ia, euler(T3(PR, Ra))); pon(r, ib, euler(T3(Ra, Rb))); for (let i = 0; i < 3; i++) { r.pos[kb + i] = uu[i] * (suelta ? s * 2 : s); if (!suelta) r.pos[kc + i] = ww[i] * s; } if (F) pon(r, ic, euler(T3(Rb, X3(de4(R0), F)))); return s;
}

// orienta un hueso ya colocado: d0 y n0 son hacia dónde apuntan en reposo la punta y la cara; d y n, hacia dónde han de quedar (sin d, sigue recto)
export function orienta(r, b, d0, n0, d, n) {
  const i = r.idx[b], G = de4(global(r, r.M.par[i])), R0 = de4(global(r, 0)), por = (M, v) => [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]], orto = (u, v) => { u = v3.norm(u); return marco(u, v3.norm(v3.sub(v, v3.mul(u, v3.dot(u, v))))); };
  pon(r, i, euler(T3(G, X3(orto(d ? por(R0, d) : por(G, d0), por(R0, n)), tr(orto(d0, n0))))));
}

// ---- poses clave. Una pose es una función que usa el esqueleto como siempre; el clip las encadena por huesos,
// con curvas suaves y con cada hueso llegando un poco después que el que lo mueve (caderas → pecho → cabeza → manos).
const TARDA = { root: 0, hips: 0, chest: .014, neck: .022, head: .034, jaw: .02, arm: .012, fore: .024, hand: .038, leg: 0, shin: .004, foot: .012, ear: .05, body: 0, wing: .01, wing2: .028, wing3: .046, crest: .05, tail: .03 };
const tarda = b => TARDA[b] ?? TARDA[b.replace(/[LR]$/, '')] ?? (/^tail\d/.test(b) ? .02 + .014 * +b[4] : 0);
export function clip(keys, { solape = 1, bucle = false } = {}) {
  let C = null; const n = keys.length, hace = r => { const R = Object.create(Object.getPrototypeOf(r)); R.M = r.M; R.idx = r.idx; R.n = r.n; const N = r.n * 3, S = keys.map(k => { R.rot = new Float32Array(N); R.pos = new Float32Array(N); R.scl = new Float32Array(N).fill(1); k[1](R); return [R.rot, R.pos, R.scl]; }), t = keys.map(k => k[0]);
    // tangentes: cero en los extremos y en las poses que paran; suaves (sin pasarse) en las de paso
    const M = S.map((s, i) => s.map((A, c) => { const m = new Float32Array(N); if (i === 0 && !bucle || i === n - 1 && !bucle || keys[i][2] === 0) return m; const a = i ? S[i - 1][c] : S[n - 2][c], b = i < n - 1 ? S[i + 1][c] : S[1][c], d0 = i ? t[i] - t[i - 1] : t[n - 1] - t[n - 2], d1 = i < n - 1 ? t[i + 1] - t[i] : t[1] - t[0]; for (let j = 0; j < N; j++) { const p = (A[j] - a[j]) / d0, q = (b[j] - A[j]) / d1; if (p * q <= 0) continue; const w = (p * d1 + q * d0) / (d0 + d1), l = 3 * min(abs(p), abs(q)); m[j] = abs(w) > l ? Math.sign(w) * l : w; } return m; }));
    return { S, M, t, dl: r.M.bones.map(b => tarda(b) * solape) }; };
  return (r, T) => { C ||= hace(r); const { S, M, t, dl } = C; for (let b = 0; b < r.n; b++) { const x = clamp(T - dl[b], t[0], t[n - 1]); let i = 0; while (i < n - 2 && x > t[i + 1]) i++; const h = t[i + 1] - t[i] || 1, u = (x - t[i]) / h, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, c = u3 - 2 * u2 + u, d = -2 * u3 + 3 * u2, e = u3 - u2, k = b * 3; for (let j = k; j < k + 3; j++) { r.rot[j] += a * S[i][0][j] + c * h * M[i][0][j] + d * S[i + 1][0][j] + e * h * M[i + 1][0][j]; r.pos[j] += a * S[i][1][j] + c * h * M[i][1][j] + d * S[i + 1][1][j] + e * h * M[i + 1][1][j]; r.scl[j] *= a * S[i][2][j] + c * h * M[i][2][j] + d * S[i + 1][2][j] + e * h * M[i + 1][2][j]; } } };
}

// ---- hueso con inercia: la punta tiene masa, tira hacia la pose animada y arrastra a sus hijos
export class Blando {
  constructor(tip, { k = 160, c = 12, aire = .8, g = 0, tope = 1, suelo = 0, choca = 0 } = {}) { Object.assign(this, { tip, k, c, aire, g, tope, suelo, choca }); this.L = v3.len(tip); this.x = null; this.v = [0, 0, 0]; this.P = null; this.A = null; }
  // W: matriz del hueso en el modelo. E: {M, I, dt, y} matriz al mundo, su inversa, tiempo y altura del suelo
  paso(W, E) {
    const t = this.tip, a = [W[0] * t[0] + W[4] * t[1] + W[8] * t[2], W[1] * t[0] + W[5] * t[1] + W[9] * t[2], W[2] * t[0] + W[6] * t[1] + W[10] * t[2]], p = [W[12], W[13], W[14]], P = m4.pt(E.M, p), A = m4.pt(E.M, [p[0] + a[0], p[1] + a[1], p[2] + a[2]]);
    const lw = v3.dist(P, A) || 1e-4; if (!this.x || v3.dist(P, this.P) > 1.6) { this.x = A.slice(); this.v = [0, 0, 0]; this.P = P; this.A = A; }
    const x = this.x, v = this.v, dt = E.dt; if (dt > 0) { const n = clamp(Math.ceil(dt * 120), 1, 6), h = dt / n, vp = v3.mul(v3.sub(P, this.P), 1 / dt), va = E.viento || V0; for (let s = 1; s <= n; s++) { const q = s / n; let l = 0; const d = [0, 0, 0]; for (let i = 0; i < 3; i++) { const o = x[i], T = lerp(this.A[i], A[i], q); v[i] += (this.k * (T - x[i]) - this.c * (v[i] - vp[i]) - this.aire * (v[i] - va[i]) + (i === 1 ? this.g : 0)) * h; x[i] += v[i] * h; d[i] = x[i] - lerp(this.P[i], P[i], q); l += d[i] * d[i]; } l = Math.sqrt(l) || 1e-4; for (let i = 0; i < 3; i++) { const nx = lerp(this.P[i], P[i], q) + d[i] / l * lw; v[i] += (nx - x[i]) / h * .5; x[i] = nx; } if (this.suelo && x[1] < E.y + this.suelo) { x[1] = E.y + this.suelo; if (v[1] < 0) v[1] = 0; } if (this.choca && E.B) for (const b of E.B) { const ex = x[0] - b[0], ey = x[1] - b[1], ez = x[2] - b[2]; if (E.F) { this.delante(ex, ey, ez, b[3] + this.choca, E.F); continue; } const m = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-4, R = b[3] + this.choca; if (m < R) { const f = (R - m) / m, vn = (v[0] * ex + v[1] * ey + v[2] * ez) / m; x[0] += ex * f; x[1] += ey * f; x[2] += ez * f; if (vn < 0) { v[0] -= ex / m * vn; v[1] -= ey / m * vn; v[2] -= ez / m * vn; } } } } }
    this.P = P; this.A = A; const w = m4.dir(E.I, v3.sub(x, P)); let u = v3.norm(a), d = v3.norm(w), c = v3.dot(u, d); const ct = cos(this.tope); if (c < ct) { const o = v3.norm(v3.sub(d, v3.mul(u, c))); d = v3.add(v3.mul(u, ct), v3.mul(o, sin(this.tope))); c = ct; }
    if (c > .99999) return; const e = v3.cross(u, d), f = 1 / (1 + c); for (const j of [0, 4, 8]) { const b0 = W[j], b1 = W[j + 1], b2 = W[j + 2], q = (e[0] * b0 + e[1] * b1 + e[2] * b2) * f; W[j] = b0 * c + e[1] * b2 - e[2] * b1 + e[0] * q; W[j + 1] = b1 * c + e[2] * b0 - e[0] * b2 + e[1] * q; W[j + 2] = b2 * c + e[0] * b1 - e[1] * b0 + e[2] * q; }
  }
  // lo que cuelga por delante de un cuerpo (E.F: hacia dónde mira) sale siempre por delante, por muy dentro que se haya metido de un tirón
  delante(ex, ey, ez, R, F) { const f = ex * F[0] + ey * F[1] + ez * F[2], px = ex - F[0] * f, py = ey - F[1] * f, pz = ez - F[2] * f, l = px * px + py * py + pz * pz; if (l >= R * R) return; const h = Math.sqrt(R * R - l); if (f >= h) return; const x = this.x, v = this.v, k = h - f, n = [(px + F[0] * h) / R, (py + F[1] * h) / R, (pz + F[2] * h) / R], vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; for (let i = 0; i < 3; i++) { x[i] += F[i] * k; if (vn < 0) v[i] -= n[i] * vn; } }
  olvida() { this.x = null; }
}
// monta los huesos con inercia de un esqueleto: {hueso: [punta | hueso hijo, opciones]}
export function blandos(rig, D) { const o = {}; for (const [b, [t, op]] of Object.entries(D)) { const i = rig.idx[b], T = typeof t === 'string' ? v3.sub(rig.M.piv[rig.idx[t]], rig.M.piv[i]) : t; o[i] = new Blando(T, op); } rig.soft = o; rig.E = { M: m4.id(), I: m4.id(), dt: 0, y: -1e9 }; return o; }

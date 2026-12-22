// La manta de ganchillo de la farera: tela simulada que cae sobre quien duerme, hace pliegues a los lados, cuelga del borde de la cama y respira con la barriga.
import { STRIDE } from './gl.js'; import { TILE } from './tiles.js'; import { m4, v3, clamp, lerp, sin, cos, abs, PI } from './math.js';
const Q = .70, K = 8, CX = 6, CZ = 6, NX = CX * K + 1, NZ = CZ * K + 1, H = Q / K, N = NX * NZ, GR = .05, ORLA = 2 * (NX + NZ) - 4, AN = 4;
// bultos de quien duerme: [hueso, centro, radios] en la pose de reposo del modelo
const BULTOS = [['body', [0, .95, 0], [.42, .52, .36]], ['body', [0, 1.28, .02], [.33, .24, .28]], ['falda', [0, .30, 0], [.56, .42, .54]], ['falda', [0, .15, 0], [.74, .20, .68]], ['footL', [.17, .11, .12], [.14, .13, .22]], ['footR', [-.17, .11, .12], [.14, .13, .22]], ['footL', [.17, .23, .04], [.11, .10, .08]], ['footR', [-.17, .23, .04], [.11, .10, .08]]];
const TINTA = [[1.02, .97, .92], [.90, .97, 1.06], [1.06, .90, .94], [.96, 1.03, .90]];
export class Manta {
  // a: actor que duerme. emb: centro del embozo en el mundo. cama: { c: centro a ras de suelo, W, L, Y }
  constructor(gl, a, emb, cama) {
    this.gl = gl; this.a = a; this.cama = cama; this.emb = emb.slice(); this.asas = []; const x = this.x = new Float32Array(N * 3), o = this.o = new Float32Array(N * 3), A = [], B = [], L = [], F = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3; x[k] = emb[0] + (i - (NX - 1) / 2) * H; x[k + 1] = emb[1] + 1.5; x[k + 2] = emb[2] - j * H; } o.set(x);
    const une = (p, q, l, f) => { A.push(p); B.push(q); L.push(l * H); F.push(f); }; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (i + 1 < NX) une(k, k + 1, 1, 1); if (j + 1 < NZ) une(k, k + NX, 1, 1); if (i + 1 < NX && j + 1 < NZ) { une(k, k + NX + 1, Math.SQRT2, .35); une(k + 1, k + NX, Math.SQRT2, .35); } if (i + 3 < NX) une(k, k + 3, 3, .30); if (j + 3 < NZ) une(k, k + 3 * NX, 3, .30); }
    this.A = new Uint16Array(A); this.B = new Uint16Array(B); this.L = new Float32Array(L); this.F = new Float32Array(F); const r = a.rig; this.bul = BULTOS.map(([b, c, q]) => ({ b: r.idx[b], c: v3.sub(c, r.M.piv[r.idx[b]]), q }));
    this.malla(); this.bultos(); for (let i = 0; i < 170; i++) this.sub(1 / 80, 5); this.o.set(this.x); this.pinta();
  }
  bultos() { const M = this.a.mat, W = this.a.rig.W; for (const b of this.bul) { const T = m4.mul(m4.mul(M, W[b.b], new Float32Array(16)), m4.trs(b.c, [0, 0, 0], 1), new Float32Array(16)), e = Math.hypot(M[0], M[1], M[2]); b.T = T; b.I = m4.inv(T); b.r = b.q.map(v => v + GR / e); } }
  paso(dt) { if (!(dt > 0)) return; this.bultos(); const n = clamp(Math.round(dt * 80), 1, 3); for (let i = 0; i < n; i++) this.sub(dt / n, 6); this.pinta(); }
  sub(h, it) {
    const { x, o, A, B, L, F } = this, g = -15 * h * h; for (let k = 0; k < N * 3; k += 3) for (let c = 0; c < 3; c++) { const v = (x[k + c] - o[k + c]) * .955; o[k + c] = x[k + c]; x[k + c] += v + (c === 1 ? g : 0); }
    for (let t = 0; t < it; t++) {
      for (let n = 0, m = A.length; n < m; n++) { const a = A[n] * 3, b = B[n] * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, k = F[n]; if (k < .32 && l > L[n]) continue; const f = (l - L[n]) / l * k * .5; x[a] += dx * f; x[a + 1] += dy * f; x[a + 2] += dz * f; x[b] -= dx * f; x[b + 1] -= dy * f; x[b + 2] -= dz * f; }
      for (const q of this.asas) { const a = (q.j * NX + q.i) * 3; for (let c = 0; c < 3; c++) x[a + c] += (q.p[c] - x[a + c]) * q.k; }
      if (t % 2 === 1 || t === it - 1) this.choca();
    }
  }
  // apoyo: n es la normal, e cuánto se había hundido. Si el tirón de lado es menor que mu·e, no resbala; si es mayor, resbala frenando
  roza(k, nx, ny, nz, e, mu) { const { x, o } = this; let dx = x[k] - o[k], dy = x[k + 1] - o[k + 1], dz = x[k + 2] - o[k + 2]; const d = dx * nx + dy * ny + dz * nz; dx -= nx * d; dy -= ny * d; dz -= nz * d; const l = Math.sqrt(dx * dx + dy * dy + dz * dz), f = l < 1e-7 ? 0 : Math.min(1, mu * e / l); x[k] -= dx * f; x[k + 1] -= dy * f; x[k + 2] -= dz * f; o[k] += (x[k] - o[k]) * .25; o[k + 1] += (x[k + 1] - o[k + 1]) * .5; o[k + 2] += (x[k + 2] - o[k + 2]) * .25; }
  choca() {
    const { x, cama: C } = this, R = .28, hy = 1, cx = C.c[0], cy = C.c[1] + C.Y - hy, cz = C.c[2], G = R + GR;
    for (const b of this.bul) { const I = b.I, T = b.T, [rx, ry, rz] = b.r, m = Math.max(rx, ry, rz) * 1.5, ox = T[12], oy = T[13], oz = T[14]; for (let k = 0; k < N * 3; k += 3) { const X = x[k], Y = x[k + 1], Z = x[k + 2]; if (abs(X - ox) > m || abs(Z - oz) > m || abs(Y - oy) > m) continue; const lx = I[0] * X + I[4] * Y + I[8] * Z + I[12], ly = I[1] * X + I[5] * Y + I[9] * Z + I[13], lz = I[2] * X + I[6] * Y + I[10] * Z + I[14], d = (lx / rx) ** 2 + (ly / ry) ** 2 + (lz / rz) ** 2; if (d >= 1) continue; const s = 1 / Math.sqrt(d + 1e-6), nx = T[0] * lx * s + T[4] * ly * s + T[8] * lz * s + ox, ny = T[1] * lx * s + T[5] * ly * s + T[9] * lz * s + oy, nz = T[2] * lx * s + T[6] * ly * s + T[10] * lz * s + oz; const ex = nx - X, ey = ny - Y, ez = nz - Z, e = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6; x[k] = nx; x[k + 1] = ny; x[k + 2] = nz; this.roza(k, ex / e, ey / e, ez / e, e, 1.1); } }
    for (let k = 0; k < N * 3; k += 3) { const px = x[k] - cx, py = x[k + 1] - cy, pz = x[k + 2] - cz, qx = abs(px) - C.W + R, qy = abs(py) - hy + R, qz = abs(pz) - C.L + R, ax = qx > 0 ? qx : 0, ay = qy > 0 ? qy : 0, az = qz > 0 ? qz : 0, l = Math.sqrt(ax * ax + ay * ay + az * az); let e, ux = 0, uy = 0, uz = 0; if (l > 0) { e = G - l; ux = ax / l; uy = ay / l; uz = az / l; } else { const m = Math.max(qx, qy, qz); e = G - m; if (m === qy) uy = 1; else if (m === qx) ux = 1; else uz = 1; } if (e <= 0) continue; if (px < 0) ux = -ux; if (py < 0) uy = -uy; if (pz < 0) uz = -uz; x[k] += ux * e; x[k + 1] += uy * e; x[k + 2] += uz * e; this.roza(k, ux, uy, uz, e, 2.2); }
  }
  // borde, en el sentido de las agujas: índice de la partícula y su vecina de dentro
  malla() {
    const nv = N + ORLA * AN, vb = this.vb = new ArrayBuffer(nv * STRIDE), f = this.f = new Float32Array(vb), u = new Uint8Array(vb), ix = []; this.s = new Int8Array(vb); this.pad = new Float32Array(N);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, p = (abs(sin(i / K * PI)) * abs(sin(j / K * PI))) ** .55; this.pad[k] = p; f[k * 8 + 4] = i / K; f[k * 8 + 5] = j / K; const ci = Math.min(CX - 1, Math.floor(i / K)), cj = Math.min(CZ - 1, Math.floor(j / K)), t = TINTA[(ci * 2 + cj * 3) % 4], q = lerp(.66, 1.05, p); u.set([...t.map(v => clamp(q * v * 127, 0, 255)), 255, TILE.shell], k * 32 + 24); if (i < NX - 1 && j < NZ - 1) { const b = k + 1, c = k + NX, d = c + 1; ix.push(k, b, c, b, d, c); } }
    const E = this.E = []; for (let i = 0; i < NX - 1; i++) E.push([i, NX + i]); for (let j = 0; j < NZ - 1; j++) E.push([j * NX + NX - 1, j * NX + NX - 2]); for (let i = NX - 1; i > 0; i--) E.push([(NZ - 1) * NX + i, (NZ - 2) * NX + i]); for (let j = NZ - 1; j > 0; j--) E.push([j * NX, j * NX + 1]);
    for (let n = 0; n < ORLA; n++) for (let a = 0; a < AN; a++) { const k = N + n * AN + a, q = [.80, 1.02, .98, .62][a]; f[k * 8 + 4] = n * .25; f[k * 8 + 5] = a * .3; u.set([q * 127, q * 116, q * 98, 255, TILE.white], k * 32 + 24); const m = (n + 1) % ORLA, w = N + m * AN + a, p = k - 1, r = w - 1; if (a) ix.push(p, k, r, r, k, w); }
    this.mesh = this.gl.mesh(new Uint8Array(vb), new Uint16Array(ix), [{ s: 0, n: ix.length, k: 0, ds: true }], { viva: true });
  }
  pinta() {
    const { x, f, s, pad } = this, nn = this.nn ||= new Float32Array(N * 3);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, l = (i ? k - 1 : k) * 3, r = (i < NX - 1 ? k + 1 : k) * 3, u = (j ? k - NX : k) * 3, d = (j < NZ - 1 ? k + NX : k) * 3, ax = x[r] - x[l], ay = x[r + 1] - x[l + 1], az = x[r + 2] - x[l + 2], bx = x[d] - x[u], by = x[d + 1] - x[u + 1], bz = x[d + 2] - x[u + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, n = 1 / (Math.hypot(nx, ny, nz) || 1); nn[k * 3] = nx * n; nn[k * 3 + 1] = ny * n; nn[k * 3 + 2] = nz * n; }
    // acolchado: cada cuadro, un poco inflado
    const P = this.P ||= new Float32Array(N * 3); for (let k = 0; k < N; k++) for (let c = 0; c < 3; c++) P[k * 3 + c] = x[k * 3 + c] + nn[k * 3 + c] * pad[k] * .05;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, l = (i ? k - 1 : k) * 3, r = (i < NX - 1 ? k + 1 : k) * 3, u = (j ? k - NX : k) * 3, d = (j < NZ - 1 ? k + NX : k) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, n = 127 / (Math.hypot(nx, ny, nz) || 1); f[k * 8] = P[k * 3]; f[k * 8 + 1] = P[k * 3 + 1]; f[k * 8 + 2] = P[k * 3 + 2]; s[k * 32 + 12] = nx * n; s[k * 32 + 13] = ny * n; s[k * 32 + 14] = nz * n; }
    // la orla: ondas de ganchillo con grueso
    for (let q = 0; q < ORLA; q++) { const [e, d] = this.E[q], a = e * 3, b = d * 3; let ox = x[a] - x[b], oy = x[a + 1] - x[b + 1], oz = x[a + 2] - x[b + 2]; const l = 1 / (Math.hypot(ox, oy, oz) || 1); ox *= l; oy *= l; oz *= l; const on = abs(sin(q * PI / 4)), nx = nn[a], ny = nn[a + 1], nz = nn[a + 2]; for (let r = 0; r < AN; r++) { const k = N + q * AN + r, u = [0, .045, .075 + .06 * on, .03][r], v = [0, .022, -.012, -.045][r], w = [.1, .5, 1, .4][r], h = [1, 1, .25, -.8][r], m = 127 / Math.hypot(w, h); f[k * 8] = x[a] + ox * u + nx * v; f[k * 8 + 1] = x[a + 1] + oy * u + ny * v; f[k * 8 + 2] = x[a + 2] + oz * u + nz * v; s[k * 32 + 12] = (ox * w + nx * h) * m; s[k * 32 + 13] = (oy * w + ny * h) * m; s[k * 32 + 14] = (oz * w + nz * h) * m; } }
    this.gl.mueve(this.mesh, new Uint8Array(this.vb));
  }
  get medio() { return (NX - 1) / 2; } // columna central, para saber de dónde tirar
  draw(o = {}) { this.gl.draw(this.mesh, null, { lit: true, ...o }); }
}

// Jerarquía de cajas para lanzar rayos contra la geometría del nivel (luz horneada)
export class BVH {
  constructor(P) { // P: Float32Array con 9 números por triángulo
    const n = this.n = P.length / 9; this.P = P; const C = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = (P[i * 9 + k] + P[i * 9 + 3 + k] + P[i * 9 + 6 + k]) / 3; this.C = C; this.I = new Uint32Array(n).map((_, i) => i); this.B = []; this.N = []; this.build(0, n); this.Bf = new Float32Array(this.B); this.Nf = new Int32Array(this.N); this.st = new Int32Array(128);
  }
  build(a, b) {
    const id = this.N.length / 3, { P, C, I } = this; this.N.push(0, 0, 0); const o = this.B.length; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; this.B.push(0, 0, 0, 0, 0, 0);
    for (let i = a; i < b; i++) { const t = I[i]; for (let k = 0; k < 3; k++) { for (let j = 0; j < 9; j += 3) { const v = P[t * 9 + j + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } const c = C[t * 3 + k]; if (c < cl[k]) cl[k] = c; if (c > ch[k]) ch[k] = c; } }
    for (let k = 0; k < 3; k++) { this.B[o + k] = lo[k]; this.B[o + 3 + k] = hi[k]; } if (b - a <= 4) { this.N[id * 3] = -1; this.N[id * 3 + 1] = a; this.N[id * 3 + 2] = b; return id; }
    let ax = 0; for (let k = 1; k < 3; k++) if (ch[k] - cl[k] > ch[ax] - cl[ax]) ax = k; const m = (cl[ax] + ch[ax]) / 2; let i = a, j = b - 1; while (i <= j) { if (C[I[i] * 3 + ax] < m) i++; else { const t = I[i]; I[i] = I[j]; I[j] = t; j--; } } if (i === a || i === b) i = (a + b) >> 1;
    const l = this.build(a, i), r = this.build(i, b); this.N[id * 3] = l; this.N[id * 3 + 1] = r; return id;
  }
  // devuelve distancia (o tmax si no choca) y deja el triángulo en this.hit
  ray(ox, oy, oz, dx, dy, dz, tmax, any = false) {
    const { P, I, Bf, Nf, st } = this, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, best = tmax; st[sp++] = 0; this.hit = -1;
    while (sp) {
      const id = st[--sp], o = id * 6; let t0 = (Bf[o] - ox) * ix, t1 = (Bf[o + 3] - ox) * ix; let a = t0 < t1 ? t0 : t1, b = t0 < t1 ? t1 : t0; t0 = (Bf[o + 1] - oy) * iy; t1 = (Bf[o + 4] - oy) * iy; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; } if (t0 > a) a = t0; if (t1 < b) b = t1; t0 = (Bf[o + 2] - oz) * iz; t1 = (Bf[o + 5] - oz) * iz; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; } if (t0 > a) a = t0; if (t1 < b) b = t1; if (b < 0 || a > b || a > best) continue;
      if (Nf[id * 3] >= 0) { st[sp++] = Nf[id * 3]; st[sp++] = Nf[id * 3 + 1]; continue; }
      for (let i = Nf[id * 3 + 1]; i < Nf[id * 3 + 2]; i++) { const q = I[i] * 9, ax = P[q], ay = P[q + 1], az = P[q + 2], e1x = P[q + 3] - ax, e1y = P[q + 4] - ay, e1z = P[q + 5] - az, e2x = P[q + 6] - ax, e2y = P[q + 7] - ay, e2z = P[q + 8] - az, px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-9 && det < 1e-9) continue; const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue; const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t > 1e-4 && t < best) { best = t; this.hit = I[i]; if (any) return best; } }
    } return best;
  }
}

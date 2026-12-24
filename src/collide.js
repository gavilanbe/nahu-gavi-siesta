// Colisión contra triángulos: suelos, paredes, techos y rayos. Rejilla en planta para lo fijo; lista corta para lo que se mueve.
import { clamp, m4, v3, inPoly } from './math.js';
export const S = { GRASS: 0, DIRT: 1, STONE: 2, WOOD: 3, SAND: 4, CLOTH: 5, WATER: 6, METAL: 7, LEAVES: 8, SLIP: 9, BOUNCE: 10, HAY: 11 };
const CS = 4;
class Soup {
  constructor(P, T) { this.P = P; this.T = T; this.n = P.length / 9; this.N = new Float32Array(this.n * 3); this.B = new Float32Array(this.n * 6); for (let i = 0; i < this.n; i++) this.tri(i); this.seen = new Uint32Array(this.n); this.q = 0; }
  tri(i) { const P = this.P, k = i * 9, ax = P[k], ay = P[k + 1], az = P[k + 2], bx = P[k + 3], by = P[k + 4], bz = P[k + 5], cx = P[k + 6], cy = P[k + 7], cz = P[k + 8]; let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const l = Math.hypot(nx, ny, nz) || 1; this.N[i * 3] = nx / l; this.N[i * 3 + 1] = ny / l; this.N[i * 3 + 2] = nz / l; const b = i * 6; this.B[b] = Math.min(ax, bx, cx); this.B[b + 1] = Math.min(ay, by, cy); this.B[b + 2] = Math.min(az, bz, cz); this.B[b + 3] = Math.max(ax, bx, cx); this.B[b + 4] = Math.max(ay, by, cy); this.B[b + 5] = Math.max(az, bz, cz); }
}
export class Collider {
  constructor(P, T) {
    const s = this.s = new Soup(P, T); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < s.n; i++) { x0 = Math.min(x0, s.B[i * 6]); z0 = Math.min(z0, s.B[i * 6 + 2]); x1 = Math.max(x1, s.B[i * 6 + 3]); z1 = Math.max(z1, s.B[i * 6 + 5]); }
    if (!s.n) { x0 = z0 = 0; x1 = z1 = 1; } this.x0 = x0; this.z0 = z0; this.w = Math.ceil((x1 - x0) / CS) + 1; this.h = Math.ceil((z1 - z0) / CS) + 1; const c = new Uint32Array(this.w * this.h + 1), each = f => { for (let i = 0; i < s.n; i++) { const b = i * 6; for (let z = Math.floor((s.B[b + 2] - z0) / CS); z <= Math.floor((s.B[b + 5] - z0) / CS); z++) for (let x = Math.floor((s.B[b] - x0) / CS); x <= Math.floor((s.B[b + 3] - x0) / CS); x++) f(z * this.w + x, i); } };
    each(k => c[k + 1]++); for (let i = 1; i < c.length; i++) c[i] += c[i - 1]; this.c = c; this.I = new Uint32Array(c[c.length - 1]); const o = c.slice(); each((k, i) => this.I[o[k]++] = i); this.movers = []; this.water = [];
    // Índice de suelo por celda. Una vertical solo visita una celda y cada
    // triángulo aparece una vez, en el mismo orden que en la consulta general.
    const piso = this.piso = new Uint32Array(c.length);
    for (let k = 0; k < c.length - 1; k++) {
      let n = piso[k];
      for (let i = c[k]; i < c[k + 1]; i++) if (s.N[this.I[i] * 3 + 1] >= .08) n++;
      piso[k + 1] = n;
    }
    this.suelos = new Uint32Array(piso[piso.length - 1]);
    for (let i = 0, j = 0; i < this.I.length; i++) {
      const t = this.I[i]; if (s.N[t * 3 + 1] >= .08) this.suelos[j++] = t;
    }
  }
  *near(x0, z0, x1, z1) { const s = this.s, q = ++s.q; const a = clamp(Math.floor((x0 - this.x0) / CS), 0, this.w - 1), b = clamp(Math.floor((x1 - this.x0) / CS), 0, this.w - 1), c = clamp(Math.floor((z0 - this.z0) / CS), 0, this.h - 1), d = clamp(Math.floor((z1 - this.z0) / CS), 0, this.h - 1); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) { const k = z * this.w + x; for (let i = this.c[k]; i < this.c[k + 1]; i++) { const t = this.I[i]; if (s.seen[t] !== q) { s.seen[t] = q; yield t; } } } }
  cand(x0, y0, z0, x1, y1, z1, fn) { // recorre triángulos cuya caja toca la dada
    const s = this.s, q = ++s.q, a = clamp(Math.floor((x0 - this.x0) / CS), 0, this.w - 1), b = clamp(Math.floor((x1 - this.x0) / CS), 0, this.w - 1), c = clamp(Math.floor((z0 - this.z0) / CS), 0, this.h - 1), d = clamp(Math.floor((z1 - this.z0) / CS), 0, this.h - 1), B = s.B;
    for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) { const k = z * this.w + x; for (let i = this.c[k]; i < this.c[k + 1]; i++) { const t = this.I[i]; if (s.seen[t] === q) continue; s.seen[t] = q; const j = t * 6; if (B[j] > x1 || B[j + 3] < x0 || B[j + 1] > y1 || B[j + 4] < y0 || B[j + 2] > z1 || B[j + 5] < z0) continue; fn(s, t, null); } }
    this.moviles(x0, y0, z0, x1, y1, z1, fn);
  }
  moviles(x0, y0, z0, x1, y1, z1, fn) {
    for (const m of this.movers) { if (m.off) continue; const M = m.soup, L = m.box; if (L[0] > x1 || L[3] < x0 || L[1] > y1 || L[4] < y0 || L[2] > z1 || L[5] < z0) continue; for (let t = 0; t < M.n; t++) { const j = t * 6, Q = M.B; if (Q[j] > x1 || Q[j + 3] < x0 || Q[j + 1] > y1 || Q[j + 4] < y0 || Q[j + 2] > z1 || Q[j + 5] < z0) continue; fn(M, t, m); } }
  }
  // suelo más alto bajo (x, y+up, z)
  floor(x, y, z, up = .6, down = 200, memoria) {
    const col = clamp(Math.floor((x - this.x0) / CS), 0, this.w - 1), fila = clamp(Math.floor((z - this.z0) / CS), 0, this.h - 1);
    const k = fila * this.w + col, B = this.s.B, y0 = y - down, y1 = y + up;
    let best = null, by = -1e9;
    const prueba = (s, t, m) => { const n = t * 3, ny = s.N[n + 1]; if (ny < .08) return; const P = s.P, k = t * 9, ax = P[k], az = P[k + 2], bx = P[k + 3], bz = P[k + 5], cx = P[k + 6], cz = P[k + 8]; const d1 = (bx - ax) * (z - az) - (bz - az) * (x - ax), d2 = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), d3 = (ax - cx) * (z - cz) - (az - cz) * (x - cx), e = 1e-4; if (!((d1 <= e && d2 <= e && d3 <= e) || (d1 >= -e && d2 >= -e && d3 >= -e))) return; const h = P[k + 1] - (s.N[n] * (x - ax) + s.N[n + 2] * (z - az)) / ny; if (h > y + up || h <= by) return; by = h; best = { y: h, n: [s.N[n], ny, s.N[n + 2]], t: s.T[t], m }; };
    // Las zetas flotan sobre un punto fijo. Solo se guarda el suelo estático.
    // Una plataforma puede pasar por debajo entre dos consultas idénticas.
    if (memoria && memoria.s === this.s && memoria.x === x && memoria.z === z && memoria.y0 === y0 && memoria.y1 === y1) {
      best = memoria.f; if (best) by = best.y;
    } else {
      for (let i = this.piso[k], fin = this.piso[k + 1]; i < fin; i++) {
        const t = this.suelos[i], j = t * 6;
        if (B[j] > x || B[j + 3] < x || B[j + 1] > y1 || B[j + 4] < y0 || B[j + 2] > z || B[j + 5] < z) continue;
        prueba(this.s, t, null);
      }
      if (memoria) Object.assign(memoria, { s: this.s, x, z, y0, y1, f: best });
    }
    this.moviles(x, y0, z, x, y1, z, prueba);
    return best;
  }
  ceil(x, y, z, up) { let by = 1e9; this.cand(x, y, z, x, y + up, z, (s, t) => { const n = t * 3, ny = s.N[n + 1]; if (ny > -.08) return; const P = s.P, k = t * 9, ax = P[k], az = P[k + 2], bx = P[k + 3], bz = P[k + 5], cx = P[k + 6], cz = P[k + 8]; const d1 = (bx - ax) * (z - az) - (bz - az) * (x - ax), d2 = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), d3 = (ax - cx) * (z - cz) - (az - cz) * (x - cx); if (!((d1 <= 0 && d2 <= 0 && d3 <= 0) || (d1 >= 0 && d2 >= 0 && d3 >= 0))) return; const h = P[k + 1] - (s.N[n] * (x - ax) + s.N[n + 2] * (z - az)) / ny; if (h >= y && h < by) by = h; }); return by; }
  // empuja una esfera fuera de las paredes; devuelve la normal de la última pared tocada
  push(p, r, maxNy = .5) {
    let hit = null; for (let it = 0; it < 3; it++) { let moved = false; this.cand(p[0] - r, p[1] - r, p[2] - r, p[0] + r, p[1] + r, p[2] + r, (s, t, m) => { const n = t * 3, ny = s.N[n + 1]; if (Math.abs(ny) > maxNy) return; const P = s.P, k = t * 9; const d = (p[0] - P[k]) * s.N[n] + (p[1] - P[k + 1]) * ny + (p[2] - P[k + 2]) * s.N[n + 2]; if (d < -r * .8 || d > r) return; const q = closest(p, P, k), dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], l2 = dx * dx + dy * dy + dz * dz; if (l2 >= r * r) return; let hx = s.N[n], hz = s.N[n + 2]; const h = Math.hypot(hx, hz) || 1; hx /= h; hz /= h; const pen = d >= 0 ? r - Math.sqrt(l2) : r + Math.min(r * .8, -d); p[0] += hx * (pen + .001); p[2] += hz * (pen + .001); hit = { n: [hx, 0, hz], t: s.T[t], m }; moved = true; }); if (!moved) break; } return hit;
  }
  ray(o, d, len, skip = null) { let best = len, hit = null; const e = [o[0] + d[0] * len, o[1] + d[1] * len, o[2] + d[2] * len]; this.cand(Math.min(o[0], e[0]), Math.min(o[1], e[1]), Math.min(o[2], e[2]), Math.max(o[0], e[0]), Math.max(o[1], e[1]), Math.max(o[2], e[2]), (s, t, m) => { if (skip && m === skip) return; const P = s.P, k = t * 9, ax = P[k], ay = P[k + 1], az = P[k + 2], e1x = P[k + 3] - ax, e1y = P[k + 4] - ay, e1z = P[k + 5] - az, e2x = P[k + 6] - ax, e2y = P[k + 7] - ay, e2z = P[k + 8] - az, px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) return; const f = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) return; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) return; const h = f * (e2x * qx + e2y * qy + e2z * qz); if (h > 0 && h < best) { best = h; hit = { d: h, n: [s.N[t * 3], s.N[t * 3 + 1], s.N[t * 3 + 2]], t: s.T[t], m }; } }); return hit; }
  waterAt(x, z, y = 1e9) { let r = -1e9; for (const w of this.water) if (!w.off && w.y > r && x > w.b[0] && x < w.b[2] && z > w.b[1] && z < w.b[3] && inPoly(w.P, x, z)) r = w.y; return r; }
  addWater(P, y) { const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of P) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } const w = { P, y, b }; this.water.push(w); return w; }
}
function closest(p, P, k) { // punto más cercano de un triángulo
  const a0 = P[k], a1 = P[k + 1], a2 = P[k + 2], ab0 = P[k + 3] - a0, ab1 = P[k + 4] - a1, ab2 = P[k + 5] - a2, ac0 = P[k + 6] - a0, ac1 = P[k + 7] - a1, ac2 = P[k + 8] - a2, ap0 = p[0] - a0, ap1 = p[1] - a1, ap2 = p[2] - a2, d1 = ab0 * ap0 + ab1 * ap1 + ab2 * ap2, d2 = ac0 * ap0 + ac1 * ap1 + ac2 * ap2; if (d1 <= 0 && d2 <= 0) return [a0, a1, a2];
  const bp0 = p[0] - P[k + 3], bp1 = p[1] - P[k + 4], bp2 = p[2] - P[k + 5], d3 = ab0 * bp0 + ab1 * bp1 + ab2 * bp2, d4 = ac0 * bp0 + ac1 * bp1 + ac2 * bp2; if (d3 >= 0 && d4 <= d3) return [P[k + 3], P[k + 4], P[k + 5]]; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [a0 + v * ab0, a1 + v * ab1, a2 + v * ab2]; }
  const cp0 = p[0] - P[k + 6], cp1 = p[1] - P[k + 7], cp2 = p[2] - P[k + 8], d5 = ab0 * cp0 + ab1 * cp1 + ab2 * cp2, d6 = ac0 * cp0 + ac1 * cp1 + ac2 * cp2; if (d6 >= 0 && d5 <= d6) return [P[k + 6], P[k + 7], P[k + 8]]; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [a0 + w * ac0, a1 + w * ac1, a2 + w * ac2]; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return [P[k + 3] + w * (P[k + 6] - P[k + 3]), P[k + 4] + w * (P[k + 7] - P[k + 4]), P[k + 5] + w * (P[k + 8] - P[k + 5])]; }
  const q = 1 / (va + vb + vc), v = vb * q, w = vc * q; return [a0 + ab0 * v + ac0 * w, a1 + ab1 * v + ac1 * w, a2 + ab2 * v + ac2 * w];
}
// pieza móvil: triángulos locales + matriz. Quien vaya encima se mueve con ella.
export class Mover {
  constructor(tris, surf = 3) { this.L = new Float32Array(tris); this.soup = new Soup(new Float32Array(tris), new Uint8Array(tris.length / 9).fill(surf)); this.m = m4.id(); this.pm = m4.id(); this.box = new Float32Array(6); this.off = false; this.set(this.m); this.pm.set(this.m); this.nuevo = true; }
  // la primera vez es colocarlo, no moverlo: quien esté encima no viaja con él
  set(m) { this.pm.set(this.nuevo ? m : this.m); this.nuevo = false; this.mov = true; this.m.set(m); const P = this.soup.P, L = this.L, b = this.box; b[0] = b[1] = b[2] = 1e9; b[3] = b[4] = b[5] = -1e9; for (let i = 0; i < L.length; i += 3) { const x = L[i], y = L[i + 1], z = L[i + 2]; for (let k = 0; k < 3; k++) { const v = m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]; P[i + k] = v; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } } for (let i = 0; i < this.soup.n; i++) this.soup.tri(i); return this; }
  // cada fotograma: si nadie lo ha movido, está quieto
  paso() { if (!this.mov) this.pm.set(this.m); this.mov = false; }
  carry(p) { return m4.pt(this.m, m4.pt(m4.inv(this.pm), p)); }
  yaw() { return Math.atan2(this.m[8], this.m[10]) - Math.atan2(this.pm[8], this.pm[10]); }
  static box(hx, hy, hz, surf = 3, oy = 0) { const p = []; for (let i = 0; i < 8; i++) p.push([i & 1 ? hx : -hx, (i & 2 ? hy : -hy) + oy, i & 4 ? hz : -hz]); const t = []; for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) t.push(...p[a], ...p[c], ...p[b], ...p[a], ...p[d], ...p[c]); return new Mover(t, surf); }
  static drum(r, h, n = 10, surf = 3, y0 = 0) { const t = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, A = [Math.cos(a) * r, Math.sin(a) * r], B = [Math.cos(b) * r, Math.sin(b) * r]; t.push(A[0], y0, A[1], A[0], y0 + h, A[1], B[0], y0 + h, B[1], A[0], y0, A[1], B[0], y0 + h, B[1], B[0], y0, B[1], 0, y0 + h, 0, B[0], y0 + h, B[1], A[0], y0 + h, A[1], 0, y0, 0, A[0], y0, A[1], B[0], y0, B[1]); } return new Mover(t, surf); }
}

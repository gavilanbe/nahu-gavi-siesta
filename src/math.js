// Matemáticas de andar por casa: vectores como arrays, matrices 4x4 por columnas.
export const PI = Math.PI, TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
export const dampA = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
export const approach = (a, b, s) => a < b ? Math.min(a + s, b) : Math.max(a - s, b);
export const turnTo = (a, b, s) => { const d = wrap(b - a); return Math.abs(d) <= s ? b : a + Math.sign(d) * s; };
export const mod = (a, n) => ((a % n) + n) % n;
export const sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, sqrt = Math.sqrt;

export const ease = {
  in: t => t * t, out: t => 1 - (1 - t) * (1 - t), io: t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2,
  in3: t => t ** 3, out3: t => 1 - (1 - t) ** 3, io3: t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2,
  back: t => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  backIn: t => 2.70158 * t ** 3 - 1.70158 * t ** 2,
  elastic: t => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - .75) * TAU / 3) + 1,
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; }
};

// ---- azar repetible
export function rng(seed = 1) {
  let a = seed >>> 0;
  const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.range = (a, b) => a + (b - a) * r(); r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
  r.pick = l => l[Math.floor(r() * l.length)]; r.sign = () => r() < .5 ? -1 : 1;
  return r;
}
export const hash2 = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise2(x, y) {
  const xi = floor(x), yi = floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), a), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), a), b) * 2 - 1;
}
export const fbm2 = (x, y, o = 3) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; a *= .5; } return s / n; };
const hash3 = (x, y, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const xi = floor(x), yi = floor(y), zi = floor(z), f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const p = (k) => lerp(lerp(hash3(xi, yi, k), hash3(xi + 1, yi, k), u), lerp(hash3(xi, yi + 1, k), hash3(xi + 1, yi + 1, k), u), v);
  return lerp(p(zi), p(zi + 1), w) * 2 - 1;
}

// ---- vec3
export const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  distXZ: (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  damp: (a, b, k, dt) => { const t = 1 - Math.exp(-k * dt); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
};
export const dirOf = yaw => [Math.sin(yaw), 0, Math.cos(yaw)];
export const yawOf = (x, z) => Math.atan2(x, z);

// ---- mat4 (por columnas)
export const m4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b, o = new Float32Array(16)) {
    const r = o === a || o === b ? new Float32Array(16) : o;
    for (let c = 0; c < 4; c++) { const x = b[c * 4], y = b[c * 4 + 1], z = b[c * 4 + 2], w = b[c * 4 + 3];
      r[c * 4] = a[0] * x + a[4] * y + a[8] * z + a[12] * w;
      r[c * 4 + 1] = a[1] * x + a[5] * y + a[9] * z + a[13] * w;
      r[c * 4 + 2] = a[2] * x + a[6] * y + a[10] * z + a[14] * w;
      r[c * 4 + 3] = a[3] * x + a[7] * y + a[11] * z + a[15] * w;
    }
    if (r !== o) o.set(r); return o;
  },
  trs(t, r = [0, 0, 0], s = [1, 1, 1], o = new Float32Array(16)) { // R = Ry * Rx * Rz
    const sx = typeof s === 'number' ? s : s[0], sy = typeof s === 'number' ? s : s[1], sz = typeof s === 'number' ? s : s[2];
    return m4.trsXYZ(t[0], t[1], t[2], r[0], r[1], r[2], sx, sy, sz, o);
  },
  // Para recorrer un esqueleto sin montar tres vectores por hueso.
  trsXYZ(tx, ty, tz, x, y, z, ax, ay, az, o) {
    const cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y), cz = cos(z), sz = sin(z);
    o[0] = (cy * cz + sy * sx * sz) * ax; o[1] = (cx * sz) * ax; o[2] = (-sy * cz + cy * sx * sz) * ax; o[3] = 0;
    o[4] = (-cy * sz + sy * sx * cz) * ay; o[5] = (cx * cz) * ay; o[6] = (sy * sz + cy * sx * cz) * ay; o[7] = 0;
    o[8] = (sy * cx) * az; o[9] = (-sx) * az; o[10] = (cy * cx) * az; o[11] = 0;
    o[12] = tx; o[13] = ty; o[14] = tz; o[15] = 1; return o;
  },
  persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  ortho(l, r, b, t, n, f) { return new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, 2 / (n - f), 0, (l + r) / (l - r), (b + t) / (b - t), (n + f) / (n - f), 1]); },
  look(e, c, up = [0, 1, 0]) {
    const z = v3.norm(v3.sub(e, c)), x = v3.norm(v3.cross(up, z)), y = v3.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.dot(x, e), -v3.dot(y, e), -v3.dot(z, e), 1]);
  },
  inv(m) {
    const o = new Float32Array(16), a = m, b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6],
      b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return m4.id(); d = 1 / d;
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    return o;
  },
  pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  dir: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
  proj(m, p) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; const q = m4.pt(m, p); return [q[0] / w, q[1] / w, q[2] / w, w]; },
};

// ---- curvas y polígonos en planta [x,z,...]
export function catmull(P, t, closed = false) {
  const n = P.length, seg = closed ? n : n - 1, u = clamp(t, 0, 1) * seg, i = Math.min(floor(u), seg - 1), f = u - i;
  const g = k => closed ? P[mod(k, n)] : P[clamp(k, 0, n - 1)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  return b.map((_, k) => .5 * ((2 * b[k]) + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3));
}
// remuestrea una curva a paso casi constante
export function sampleCurve(P, step, closed = false, dims = 2) {
  const N = P.length * 24, raw = []; for (let i = 0; i <= N; i++) raw.push(catmull(P, i / N, closed));
  const L = [0]; for (let i = 1; i <= N; i++) { let s = 0; for (let k = 0; k < dims; k++) s += (raw[i][k] - raw[i - 1][k]) ** 2; L.push(L[i - 1] + sqrt(s)); }
  const tot = L[N], cnt = Math.max(closed ? 3 : 1, Math.round(tot / step)), out = []; let j = 0;
  for (let i = 0; i < (closed ? cnt : cnt + 1); i++) { const d = tot * i / cnt; while (j < N - 1 && L[j + 1] < d) j++; const f = (d - L[j]) / ((L[j + 1] - L[j]) || 1); out.push(raw[j].map((v, k) => lerp(v, raw[j + 1][k], f))); }
  out.length_ = tot; return out;
}
export function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export function nearPoly(P, x, z, closed = true) { // distancia al contorno, y longitud de arco del punto más cercano
  let best = 1e9, s = 0, arc = 0, bi = 0, bt = 0; const n = P.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1e-9, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2), px = a[0] + dx * t - x, pz = a[1] + dz * t - z, d = px * px + pz * pz, l = sqrt(l2);
    if (d < best) { best = d; arc = s + l * t; bi = i; bt = t; } s += l;
  }
  return { d: sqrt(best), arc, total: s, i: bi, t: bt };
}
export const sdPoly = (P, x, z) => { const d = nearPoly(P, x, z).d; return inPoly(P, x, z) ? -d : d; };
export const area2 = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a / 2; };

// muelle amortiguado para rebotes de tamaño, orejas, cámara…
export class Spring {
  constructor(x = 0, k = 180, c = 14) { this.x = x; this.v = 0; this.t = x; this.k = k; this.c = c; }
  step(dt) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.k * (this.t - this.x) - this.c * this.v) * h; this.x += this.v * h; } return this.x; }
  kick(v) { this.v += v; return this; }
}
export const hex = h => typeof h === 'string' ? h.length === 4 ? [1, 2, 3].map(i => parseInt(h[i] + h[i], 16) / 255) : [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255] : h;
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

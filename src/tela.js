// Telas de los menús: páginas que se pintan una vez (parches en una textura, bordado en otra) y se cosen sobre
// sábanas, mantas, cojines y cuerdas que se mueven de verdad. Las medidas de la página son las de la interfaz.
import { STRIDE, Batch } from './gl.js'; import { TILE } from './tiles.js'; import { m4, v3, clamp, lerp, sin, cos, PI, TAU, abs, smooth, hex } from './math.js'; import { H } from './ui.js';
const col = c => typeof c === 'string' ? hex(c) : c, por = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const HILO = { crema: [1.0, .94, .80], rojo: [1.0, .30, .26], oro: [1.0, .76, .28], menta: [.52, .95, .80], cielo: [.62, .82, 1.0], tinta: [.20, .09, .20], rosa: [1.0, .58, .68], malva: [.80, .68, 1.0] };

// ---- página: dos texturas (0 parches, 1 hilo) que solo se repintan cuando cambia lo que dicen
export class Pagina {
  constructor(gl, w, h, k = 4, x = 0, y = 0) {
    const g = gl.g, q = Math.min(k, 2048 / w, 2048 / h); Object.assign(this, { gl, w, h, x, y, W: Math.round(w * q), H: Math.round(h * q), t: [], f: [] }); const n = 1 + Math.floor(Math.log2(Math.max(this.W, this.H))); g.activeTexture(g.TEXTURE9);
    for (let i = 0; i < 2; i++) { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, n, g.RGBA8, this.W, this.H); for (const [a, b] of [['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) g.texParameteri(g.TEXTURE_2D, g['TEXTURE_' + a], g[b]); if (gl.aniso) g.texParameterf(g.TEXTURE_2D, gl.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); this.t.push(t); this.f.push(f); } g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  // clave: lo que se ve; si no ha cambiado, no se pinta nada. Hay que llamarla fuera del dibujo de la escena
  pinta(G, clave, parches, hilo) {
    if (clave !== null && clave === this.clave) return this; this.clave = clave; const gl = this.gl, g = gl.g, P = hoja(G), vp = m4.ortho(this.x, this.x + this.w, H - this.y - this.h, H - this.y, -10, 10); gl.fase = 0;
    [parches, hilo].forEach((fn, i) => { P.B.n = 0; fn?.(P); if (!P.B.n) P.tri4([this.x, this.y], [this.x, this.y], [this.x, this.y], [this.x, this.y], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 0); gl.lote(P.B, this.f[i], this.W, this.H, vp); g.activeTexture(g.TEXTURE9); g.bindTexture(g.TEXTURE_2D, this.t[i]); g.generateMipmap(g.TEXTURE_2D); }); g.activeTexture(g.TEXTURE0); return this;
  }
  libera() { const g = this.gl.g; this.t.forEach(t => g.deleteTexture(t)); this.f.forEach(f => g.deleteFramebuffer(f)); }
}
// ---- con qué se pinta: lo de la interfaz más las labores de costura
const LABOR = {
  punto(p, u, v, c, a, l) { this.B.v([p[0], H - p[1], 0], u, v, c, a, l); },
  cuadro(P, U, C, a, l) { for (let i = 0; i < 4; i++) this.punto(P[i], U[i][0], U[i][1], C[i], a, l); },
  // remiendo: tela recortada a mano, con el dobladillo marcado
  remiendo(x, y, w, h, { l = 'white', c = [1, 1, 1], e = .045, r = 4, rot = 0, ex = 7, sem = 1, bajo = .80, a = 1, irr = 1 } = {}) {
    c = col(c); const n = 44, cs = cos(rot), sn = sin(rot), q = 2 / ex, pt = (t, k) => { const C = cos(t), S = sin(t), o = 1 + irr * (.016 * sin(t * 3 + sem * 2.1) + .012 * sin(t * 7 + sem * 5.3)), X = Math.sign(C) * abs(C) ** q * w / 2 * o * k, Y = Math.sign(S) * abs(S) ** q * h / 2 * o * k; return [x + X * cs - Y * sn, y + X * sn + Y * cs, X, Y]; }, uv = p => [p[2] * e + sem * .37, p[3] * e + sem * .61], L = TILE[l], m = 1 - r / Math.min(w, h) * 2;
    for (const [k0, k1, c0, c1] of [[0, m, 1, 1], [m, m + (1 - m) * .4, 1, .86], [m + (1 - m) * .4, 1, 1.05, bajo]]) for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, A = [pt(a0, k0), pt(a1, k0), pt(a1, k1), pt(a0, k1)]; this.cuadro(A, A.map(uv), [por(c, c0), por(c, c0), por(c, c1), por(c, c1)], a, L); }
  },
  // retal cortado a tijera por un contorno: sombra debajo, canto claro por arriba y oscuro por abajo
  corte(Q, { l = 'fieltro', c = [1, 1, 1], e = .035, canto = 1.3, som = 3.2, a = 1, sem = 0, fa = .30 } = {}) {
    c = col(c); const n = Q.length, L = TILE[l], uv = p => [p[0] * e + sem * .37, p[1] * e + sem * .61], N = Q.map((p, i) => { const A = Q[(i + n - 1) % n], B = Q[(i + 1) % n], x = B[1] - A[1], y = A[0] - B[0], d = Math.hypot(x, y) || 1; return [x / d, y / d]; }); let ar = 0; for (let i = 0; i < n; i++) ar += Q[i][0] * Q[(i + 1) % n][1] - Q[(i + 1) % n][0] * Q[i][1]; const sg = ar > 0 ? 1 : -1, fu = (i, d, x = 0, y = 0) => [Q[i][0] + N[i][0] * sg * d + x, Q[i][1] + N[i][1] * sg * d + y], NG = [.06, .02, .10];
    if (som) for (let i = 0; i < n; i++) { const j = (i + 1) % n, sx = som * .30, sy = som * .42, A = [Q[i], Q[j], fu(j, som, sx, sy), fu(i, som, sx, sy)]; A.forEach((p, k) => this.punto(p, 0, 0, NG, k < 2 ? fa * a : 0, TILE.white)); }
    for (const [i, j, k] of oreja(Q)) this.cuadro([Q[i], Q[j], Q[k], Q[k]], [uv(Q[i]), uv(Q[j]), uv(Q[k]), uv(Q[k])], [c, c, c, c], a, L);
    if (canto) for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = q => { const v = (N[q][0] * -.55 + N[q][1] * -.83) * sg; return por(c, 1 + (v > 0 ? .34 : .30) * v); }, A = [Q[i], Q[j], fu(j, -canto), fu(i, -canto)]; this.cuadro(A, A.map(uv), [k(i), k(j), k(j), k(i)], a, L); }
  },
  // puntadas sobre una línea; de 0 a «hasta» para coserla en marcha
  puntadas(Q, { c = HILO.crema, paso = 7.4, largo = 4.6, g = 1.15, desde = 0, hasta = 1, a = 1, cierra = 0 } = {}) {
    c = col(c); if (cierra) Q = [...Q, Q[0]]; const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const T = L[L.length - 1]; if (T < 1) return; const n = Math.max(1, Math.round(T / paso)), p = T / n; let k = 1; const en = s => { while (k < Q.length - 1 && L[k] < s) k++; while (k > 1 && L[k - 1] > s) k--; const u = (s - L[k - 1]) / (L[k] - L[k - 1] || 1); return [lerp(Q[k - 1][0], Q[k][0], u), lerp(Q[k - 1][1], Q[k][1], u)]; };
    for (let i = 0; i < n; i++) { const s0 = i * p + (p - largo) / 2, s1 = s0 + largo; if (s0 < desde * T || s1 > hasta * T + .01) continue; this.puntada(en(s0), en(s1), g, c, a); }
  },
  puntada(A, B, g, c, a = 1) { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, P = (s, o) => [A[0] + ux * s - uy * o, A[1] + uy * s + ux * o], z = Math.min(g * .8, l * .3), c0 = por(c, 1.0), c1 = por(c, .78); this.tri4(P(0, -g * .45), P(z, -g), P(z, g), P(0, g * .45), c0, c0, c1, c1, a); this.tri4(P(z, -g), P(l - z, -g), P(l - z, g), P(z, g), c0, c0, c1, c1, a); this.tri4(P(l - z, -g), P(l, -g * .45), P(l, g * .45), P(l - z, g), c0, c0, c1, c1, a); },
  marco(x, y, w, h, r = 6, n = 7) { const Q = []; for (const [cx, cy, a] of [[x + w - r, y + r, -PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, PI / 2], [x + r, y + r, PI]]) for (let i = 0; i <= n; i++) { const t = a + i / n * PI / 2; Q.push([cx + cos(t) * r, cy + sin(t) * r]); } return Q; },
  // letras de hilo: un cordoncillo oscuro alrededor y el relleno encima
  borda(s, x, y, { k = 17, f = 'd', c = HILO.crema, c2 = null, b = [.12, .05, .16], g = .85, al = 0, a = 1 } = {}) { c = col(c); c2 = c2 ? col(c2) : null; if (al) x -= this.width(s, f, k) * al; if (b) for (let i = 0; i < 10; i++) { const t = i / 10 * TAU; this.text(s, x + cos(t) * g, y + sin(t) * g, { f, k, c: b, a }); } return this.text(s, x, y, { f, k, c, c2, a }); },
  // zig-zag de máquina
  zigzag(x0, x1, y, h, { c = HILO.crema, paso = 5, g = .8, a = 1 } = {}) { const n = Math.max(1, Math.round((x1 - x0) / paso)), q = (x1 - x0) / n; for (let i = 0; i < n; i++) this.puntada([x0 + i * q, y + (i & 1 ? h : -h)], [x0 + (i + 1) * q, y + (i & 1 ? -h : h)], g, col(c), a); },
  disco(x, y, r, c, a = 1, l = 'white', e = .05) { c = col(c); const n = 20, L = TILE[l]; for (let i = 0; i < n; i++) { const p = t => [x + cos(t) * r, y + sin(t) * r], A = p(i / n * TAU), B = p((i + 1) / n * TAU), O = [x, y], uv = q => [q[0] * e, q[1] * e]; this.cuadro([O, A, B, O], [uv(O), uv(A), uv(B), uv(O)], [c, por(c, .86), por(c, .86), c], a, L); } },
};
// triángulos de un contorno cualquiera, quitándole orejas
export function oreja(Q) {
  if (Q.tri) return Q.tri; const n = Q.length, T = []; let ar = 0; for (let i = 0; i < n; i++) ar += Q[i][0] * Q[(i + 1) % n][1] - Q[(i + 1) % n][0] * Q[i][1]; const s = ar > 0 ? 1 : -1, I = Array.from({ length: n }, (_, i) => i), cr = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * s; let v = 0;
  while (I.length > 3 && v < I.length) { const m = I.length, a = I[(v + m - 1) % m], b = I[v % m], c = I[(v + 1) % m], A = Q[a], B = Q[b], C = Q[c]; let ok = cr(A, B, C) > 1e-7; if (ok) for (const q of I) if (q !== a && q !== b && q !== c && cr(A, B, Q[q]) >= 0 && cr(B, C, Q[q]) >= 0 && cr(C, A, Q[q]) >= 0) { ok = false; break; } if (ok) { T.push([a, b, c]); I.splice(v % m, 1); v = Math.max(0, v % m - 1); T.v = 0; } else v++; }
  if (I.length === 3) T.push([I[0], I[1], I[2]]); Q.tri = T; return T;
}
// un contorno con las esquinas redondeadas a mano
export const suave = (Q, k = 2) => { const n = Q.length, O = []; for (let i = 0; i < n; i++) { const a = Q[(i + n - 1) % n], b = Q[i], c = Q[(i + 1) % n], d = Q[(i + 2) % n]; for (let j = 0; j < k; j++) { const t = j / k, f = x => .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t * t * t); O.push([f(0), f(1)]); } } return O; };
export const hoja = G => G.ui.hoja_ ||= Object.assign(Object.create(G.ui), { B: new Batch(60000) }, LABOR);

// ---- lona: rejilla que se recoloca cada fotograma. r: [x, y, ancho, alto] en medidas de página
const pinza = (v, a, b) => v < a ? a : v > b ? b : v;
export class Lona {
  constructor(gl, nx, ny, r, { l = 'white', c = [1, 1, 1] } = {}) {
    const n = nx * ny, vb = this.vb = new ArrayBuffer(n * STRIDE), f = this.f = new Float32Array(vb), u = new Uint8Array(vb), ix = []; Object.assign(this, { gl, nx, ny, r, u: 1, P: new Float32Array(n * 3), s: new Int8Array(vb), t: 0 }); // u: lo que mide en el mundo una unidad de página
     for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; f[k * 8 + 4] = r[0] + r[2] * i / (nx - 1); f[k * 8 + 5] = r[1] + r[3] * j / (ny - 1); u.set([c[0] * 127, c[1] * 127, c[2] * 127, 255, TILE[l], 0, 0, 0].map(v => pinza(v, 0, 255)), k * 32 + 24); if (i < nx - 1 && j < ny - 1) ix.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
    this.mesh = gl.mesh(new Uint8Array(vb), new Uint16Array(ix), [{ s: 0, n: ix.length, k: 0, ds: true }], { viva: true });
  }
  // fn(x, y, u, v) → [X, Y, Z]
  pon(fn) { const { nx, ny, r, P } = this; for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k += 3) { const u = i / (nx - 1), v = j / (ny - 1), q = fn(r[0] + r[2] * u, r[1] + r[3] * v, u, v); P[k] = q[0]; P[k + 1] = q[1]; P[k + 2] = q[2]; } return this.sube(); }
  sube() { const { nx, ny, P, f, s } = this; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, l = (i ? k - 1 : k) * 3, r = (i < nx - 1 ? k + 1 : k) * 3, u = (j ? k - nx : k) * 3, d = (j < ny - 1 ? k + nx : k) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[d], by = P[u + 1] - P[d + 1], bz = P[u + 2] - P[d + 2], nX = ay * bz - az * by, nY = az * bx - ax * bz, nZ = ax * by - ay * bx, n = 127 / (Math.hypot(nX, nY, nZ) || 1), q = k * 3; f[k * 8] = P[q]; f[k * 8 + 1] = P[q + 1]; f[k * 8 + 2] = P[q + 2]; s[k * 32 + 12] = nX * n; s[k * 32 + 13] = nY * n; s[k * 32 + 14] = nZ * n; } this.gl.mueve(this.mesh, new Uint8Array(this.vb)); return this; }
  // punto de la tela en (x, y) de página, y su marco: X a la derecha, Y arriba, Z hacia fuera
  pt(x, y) { const { nx, ny, r, P } = this, a = clamp((x - r[0]) / r[2]) * (nx - 1), b = clamp((y - r[1]) / r[3]) * (ny - 1), i = Math.min(nx - 2, a | 0), j = Math.min(ny - 2, b | 0), u = a - i, v = b - j, A = (j * nx + i) * 3, C = A + nx * 3, o = [0, 0, 0]; for (let k = 0; k < 3; k++) o[k] = lerp(lerp(P[A + k], P[A + 3 + k], u), lerp(P[C + k], P[C + 3 + k], u), v); return o; }
  en(x, y, h = 0, s = 1, giro = 0) { h *= this.u; s *= this.u; const e = 2.5, p = this.pt(x, y), X = v3.norm(v3.sub(this.pt(x + e, y), this.pt(x - e, y))), Y0 = v3.sub(this.pt(x, y - e), this.pt(x, y + e)), Z = v3.norm(v3.cross(X, Y0)), Y = v3.cross(Z, X), c = cos(giro) * s, d = sin(giro) * s, m = new Float32Array(16); for (let i = 0; i < 3; i++) { m[i] = X[i] * c + Y[i] * d; m[4 + i] = Y[i] * c - X[i] * d; m[8 + i] = Z[i] * s; m[12 + i] = p[i] + Z[i] * h; } m[15] = 1; return m; }
  draw(M, o) { this.gl.tela(this.mesh, M, o); }
  libera() { this.gl.free(this.mesh); }
}

// ---- cojín: dos caras hinchadas y un cordón alrededor. Se aplasta, se hunde donde pisan y se arruga
const NU = 26, NV = 12, NP = 2 * (NU + NV), KC = 6, BO = (() => { const L = []; for (let i = 0; i < NU; i++) L.push([i, 0]); for (let j = 0; j < NV; j++) L.push([NU, j]); for (let i = NU; i > 0; i--) L.push([i, NV]); for (let j = NV; j > 0; j--) L.push([0, j]); return L; })();
export class Cojin {
  constructor(gl, w, h, { d = 9, l = 'pillow', c = [1, 1, 1], cc = [1, .6, .5], rc = 1.9, lc = 'rope' } = {}) {
    const n = 2 * (NU + 1) * (NV + 1) + NP * KC, vb = this.vb = new ArrayBuffer(n * STRIDE), f = this.f = new Float32Array(vb), u = new Uint8Array(vb), ix = [], q = v => pinza(v, 0, 255); Object.assign(this, { gl, w, h, d, rc, P: new Float32Array(n * 3), s: new Int8Array(vb), n }); let k = 0;
    for (const z of [0, 1]) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++, k++) { f[k * 8 + 4] = z ? -400 : i / NU * w; f[k * 8 + 5] = j / NV * h; const C = z ? .8 : 1; u.set([c[0] * 127 * C, c[1] * 127 * C, c[2] * 127 * C, 255, TILE[l], 0, 0, 0].map(q), k * 32 + 24); if (i < NU && j < NV) ix.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2); }
    this.k0 = k; for (let i = 0; i < NP; i++) for (let a = 0; a < KC; a++, k++) { f[k * 8 + 4] = -300 + i * 5; f[k * 8 + 5] = a * 6; u.set([cc[0] * 127, cc[1] * 127, cc[2] * 127, 255, TILE[lc], 0, 0, 0].map(q), k * 32 + 24); const b = this.k0 + i * KC, e = this.k0 + (i + 1) % NP * KC, a1 = (a + 1) % KC; ix.push(b + a, e + a, b + a1, b + a1, e + a, e + a1); }
    this.mesh = gl.mesh(new Uint8Array(vb), new Uint16Array(ix), [{ s: 0, n: ix.length, k: 0, ds: true }], { viva: true }); this.forma();
  }
  // aire: 1 hinchado · peso: [x, cuánto] desde el centro, por arriba · onda: arrugas de más
  // hoyo: [x, y, radio, cuánto]
  forma({ aire = 1, peso = null, hoyo = null, onda = 0, t = 0 } = {}) {
    const { w, h, d, P } = this, W = w / 2, Hh = h / 2, bor = (u, v) => { let x = W * u * (1 - .035 * cos(v * PI / 2) * abs(u) ** 3), y = -Hh * v * (1 - .075 * cos(u * PI / 2) * abs(v) ** 3); if (peso) { const b = peso[1] * Math.exp(-(((x - peso[0]) / 17) ** 2)); y -= b * lerp(1, .12, (v + 1) / 2); } return [x, y]; }; let k = 0;
    for (const z of [1, -1]) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++, k += 3) { const u = i / NU * 2 - 1, v = j / NV * 2 - 1, p = bor(u, v), eu = 1 - abs(u) ** 5, ev = 1 - abs(v) ** 3.2, a = Math.sqrt(Math.max(0, eu * ev)), ar = (sin(u * 9 + v * 4 * Math.sign(u) + 1.3) * .5 + sin(u * 17 - v * 7) * .3) * (1 - a) * (.9 + onda * 3) + onda * sin(u * 12 + t * 40) * .6; P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = z * (d * aire * a ** .86 + ar * a * 2.2) - (hoyo && z > 0 ? hoyo[3] * Math.exp(-((p[0] - hoyo[0]) ** 2 + (p[1] - hoyo[1]) ** 2) / hoyo[2] ** 2) : 0); }
    const at = q => (q[1] * (NU + 1) + q[0]) * 3, r = this.rc; for (let i = 0; i < NP; i++) { const a = at(BO[i]), b = at(BO[(i + 1) % NP]), c = at(BO[(i + NP - 1) % NP]), dx = P[b] - P[c], dy = P[b + 1] - P[c + 1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; for (let e = 0; e < KC; e++, k += 3) { const g = e / KC * TAU, q = 1 + .10 * sin(i * 2.2 + e); P[k] = P[a] + -nx * cos(g) * r * q; P[k + 1] = P[a + 1] + -ny * cos(g) * r * q; P[k + 2] = sin(g) * r * q; } }
    this.sube(); return this;
  }
  sube() {
    const { P, f, s } = this, S = NU + 1; let k = 0; const nor = (k, x, y, z) => { const n = 127 / (Math.hypot(x, y, z) || 1); f[k * 8] = P[k * 3]; f[k * 8 + 1] = P[k * 3 + 1]; f[k * 8 + 2] = P[k * 3 + 2]; s[k * 32 + 12] = x * n; s[k * 32 + 13] = y * n; s[k * 32 + 14] = z * n; };
    for (const z of [1, -1]) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++, k++) { const l = (i ? k - 1 : k) * 3, r = (i < NU ? k + 1 : k) * 3, u = (j ? k - S : k) * 3, e = (j < NV ? k + S : k) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[e], by = P[u + 1] - P[e + 1], bz = P[u + 2] - P[e + 2]; nor(k, (ay * bz - az * by) * z, (az * bx - ax * bz) * z, (ax * by - ay * bx) * z); }
    for (let i = 0; i < NP; i++) { const b = k; let cx = 0, cy = 0, cz = 0; for (let a = 0; a < KC; a++) { cx += P[(b + a) * 3] / KC; cy += P[(b + a) * 3 + 1] / KC; cz += P[(b + a) * 3 + 2] / KC; } for (let a = 0; a < KC; a++, k++) nor(k, P[k * 3] - cx, P[k * 3 + 1] - cy, P[k * 3 + 2] - cz); } this.gl.mueve(this.mesh, new Uint8Array(this.vb));
  }
  draw(M, o) { this.gl.tela(this.mesh, M, o); } libera() { this.gl.free(this.mesh); }
}

// ---- cuerda: un tubo por los puntos que le den
export class Cuerda {
  constructor(gl, n, { l = 'rope', c = [1.0, .86, .62], k = 6, e = .10 } = {}) { const N = n * k, vb = this.vb = new ArrayBuffer(N * STRIDE), f = this.f = new Float32Array(vb), u = new Uint8Array(vb), ix = []; Object.assign(this, { gl, m: n, k, e, s: new Int8Array(vb) }); for (let i = 0; i < n; i++) for (let a = 0; a < k; a++) { const q = i * k + a, b = (i + 1) * k; const C = typeof c === 'function' ? c(i / (n - 1)) : c; u.set([C[0] * 127, C[1] * 127, C[2] * 127, 255, TILE[l], 0, 0, 0].map(v => pinza(v, 0, 255)), q * 32 + 24); f[q * 8 + 4] = a / k; if (i < n - 1) { const a1 = (a + 1) % k; ix.push(q, i * k + a1, b + a, b + a, i * k + a1, b + a1); } } this.mesh = gl.mesh(new Uint8Array(vb), new Uint16Array(ix), [{ s: 0, n: ix.length, k: 0, ds: true }], { viva: true }); }
  pon(Q, r) { const { m, k, f, s, e } = this; let L = 0, X = null; for (let i = 0; i < m; i++) { const p = Q[Math.min(i, Q.length - 1)], a = Q[Math.max(0, Math.min(i, Q.length - 1) - 1)], b = Q[Math.min(Q.length - 1, i + 1)]; if (i) L += v3.dist(p, Q[Math.min(i, Q.length - 1) - 1] || p); const D = v3.norm(v3.sub(b, a)); X = v3.norm(v3.cross(X || (abs(D[2]) > .9 ? [1, 0, 0] : [0, 0, 1]), D)); X = v3.norm(v3.cross(D, X)); const Y = v3.cross(D, X), R = typeof r === 'function' ? r(i / (m - 1)) : r; for (let g = 0; g < k; g++) { const t = g / k * TAU, n = v3.add(v3.mul(X, cos(t)), v3.mul(Y, sin(t))), q = i * k + g; f[q * 8] = p[0] + n[0] * R; f[q * 8 + 1] = p[1] + n[1] * R; f[q * 8 + 2] = p[2] + n[2] * R; f[q * 8 + 5] = L * e; s[q * 32 + 12] = n[0] * 127; s[q * 32 + 13] = n[1] * 127; s[q * 32 + 14] = n[2] * 127; } } this.gl.mueve(this.mesh, new Uint8Array(this.vb)); return this; }
  draw(M, o) { this.gl.tela(this.mesh, M, { tejido: [1, 1, 0, 0], ...o }); } libera() { this.gl.free(this.mesh); }
}
void smooth;

// La mantita de Nahu: tela de verdad. Una red de partículas cogida al cuello que cae, ondea y choca con el cuerpo.
import { STRIDE } from './gl.js'; import { TILE } from './tiles.js'; import { m4, v3, clamp, lerp, sin, cos, noise2, smooth } from './math.js';
// misma forma que en el modelo (tools/m/nahu.mjs): u de lado a lado, v de cuello a bajo
export const FORMA = (u, v) => { const a = (u - .5) * 2, w = lerp(.235, .45, v ** .8), f = sin(a * 5.2) * .032 * v; return [a * w, lerp(1.015, .36, v) + .035 * v * cos(a * 10.4) - Math.abs(a) * .03 * v + (1 - a * a) * .015, -.155 - .175 * sin(v * 1.5) + a * a * (.13 + .05 * v) + f]; };
const NU = 11, NV = 11, SUB = 2, RU = (NU - 1) * SUB + 1, RV = (NV - 1) * SUB + 1, N = NU * NV, FL = 20;
// cuerpo contra el que choca: [hueso, punto, hueso, punto, radio, radio] en la pose de reposo
const CUERPO = [['hips', [0, .56, .0], 'chest', [0, .86, 0], .235, .215], ['chest', [0, .88, 0], 'chest', [0, 1.02, .02], .20, .15], ['legL', [.13, .46, 0], 'shinL', [.17, .24, .02], .165, .160], ['legR', [-.13, .46, 0], 'shinR', [-.17, .24, .02], .165, .160], ['shinL', [.17, .24, .01], 'footL', [.175, .09, .03], .15, .11], ['shinR', [-.17, .24, .01], 'footR', [-.175, .09, .03], .15, .11], ['armL', [.20, .89, 0], 'foreL', [.36, .76, 0], .105, .10], ['armR', [-.20, .89, 0], 'foreR', [-.36, .76, 0], .105, .10], ['foreL', [.37, .75, 0], 'handL', [.55, .54, .04], .10, .12], ['foreR', [-.37, .75, 0], 'handR', [-.55, .54, .04], .10, .12]];
export class Capa {
  constructor(gl, actor) {
    this.gl = gl; this.a = actor; const r = actor.rig, M = r.M; this.ch = r.idx.chest; this.R = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const p = FORMA(i / (NU - 1), j / (NV - 1)), c = M.piv[this.ch]; this.R.push([p[0] - c[0], p[1] - c[1], p[2] - c[2]]); }
    this.x = new Float32Array(N * 3); this.o = new Float32Array(N * 3); this.fija = [0, .30, .10, .03]; this.listo = false; this.t = 0; this.raiz = null; // Enlaces en orden de resolución. La primera fila va cosida al cuello.
    const C = [], D = (a, b, k) => {
      if (a < NU && b < NU) return;
      C.push(a * 3, b * 3, v3.dist(this.R[a], this.R[b]), k);
    };
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = j * NU + i; if (j + 1 < NV) D(q, q + NU, 1); if (i + 1 < NU) D(q, q + 1, .9); if (i + 1 < NU && j + 1 < NV) { D(q, q + NU + 1, .45); D(q + 1, q + NU, .45); } if (j + 2 < NV) D(q, q + 2 * NU, .16); if (i + 2 < NU) D(q, q + 2, .22); }
    this.C = new Float64Array(C); // misma precisión que las distancias originales
    this.caps = CUERPO.map(([a, p, b, q, ra, rb]) => ({ a: r.idx[a], b: r.idx[b], p: v3.sub(p, M.piv[r.idx[a]]), q: v3.sub(q, M.piv[r.idx[b]]), ra, rb, A: [0, 0, 0], B: [0, 0, 0] }));
    this.malla();
  }
  malla() { // malla de dibujo: el doble de fina que la red, con flecos en el bajo
    const nv = RU * RV + FL * 3, vb = this.vb = new ArrayBuffer(nv * STRIDE), f = this.f = new Float32Array(vb), u = new Uint8Array(vb), s = this.s = new Int8Array(vb), ix = []; this.nv = nv; const L = TILE.plaid;
    for (let j = 0; j < RV; j++) for (let i = 0; i < RU; i++) { const k = j * RU + i, a = i / (RU - 1), v = j / (RV - 1), p = FORMA(a, v); f[k * 8 + 4] = p[0] * 3.6; f[k * 8 + 5] = p[1] * 3.6; const o = lerp(.78, 1, smooth(0, .22, v)), hem = j === RV - 1 || i === 0 || i === RU - 1, c = hem ? [1.0, .86, .66] : [o, o * .97, o * .97]; for (let q = 0; q < 3; q++) u[k * 32 + 24 + q] = Math.round(c[q] * 127); u[k * 32 + 27] = 255; u[k * 32 + 28] = L; if (i < RU - 1 && j < RV - 1) { const b = k + 1, c2 = k + RU, d = c2 + 1; ix.push(k, c2, b, b, c2, d); } }
    for (let n = 0; n < FL; n++) for (let q = 0; q < 3; q++) { const k = RU * RV + n * 3 + q; u.set([127, 112, 84, 255], k * 32 + 24); u[k * 32 + 28] = TILE.white; ix.push(k); }
    this.ib = new Uint16Array(ix); this.mesh = this.gl.mesh(new Uint8Array(vb), this.ib, [{ s: 0, n: ix.length, k: 0, ds: true }], { viva: true });
  }
  olvida() { this.listo = false; }
  // dt en segundos; M: matriz del personaje; y: suelo; s: escala; viento: vector
  paso(dt, M, { y = -1e9, s = 1, viento = [0, 0, 0], pos } = {}) {
    const W = this.a.rig.W, C = m4.mul(M, W[this.ch], this.cm ||= new Float32Array(16)), x = this.x, o = this.o, P = []; for (let q = 0; q < NU * 4; q++) P.push(m4.pt(C, this.R[q])); for (const c of this.caps) { const A = m4.pt(M, m4.pt(W[c.a], c.p)), B = m4.pt(M, m4.pt(W[c.b], c.q)); c.A = A; c.B = B; }
    const r = pos, sal = this.raiz ? v3.dist(r, this.raiz) : 9; if (!this.listo || sal > 1.6) { for (let q = 0; q < N; q++) { const p = m4.pt(C, this.R[q]); x.set(p, q * 3); o.set(p, q * 3); } this.listo = true; this.P0 = P; this.raiz = r.slice(); this.asienta = 1; }
    if (this.asienta && dt > 0) { this.asienta = 0; for (let i = 0; i < 24; i++) this.sub(1 / 90, P, P, 1, [0, 0, 0], y, s, viento, 0); }
    if (dt > 0) { const n = clamp(Math.round(dt * 120), 1, 5), h = dt / n, m = [(r[0] - this.raiz[0]) / n, (r[1] - this.raiz[1]) / n, (r[2] - this.raiz[2]) / n]; for (let i = 1; i <= n; i++) { this.t += h; this.sub(h, this.P0, P, i / n, m, y, s, viento, 1); } }
    this.P0 = P; this.raiz = r.slice(); this.pinta();
  }
  sub(h, P0, P1, q, m, y, s, viento, mueve) {
    const x = this.x, o = this.o, C = this.C, HER = .80, g = -17 * h * h, t = this.t; // HER: cuánto acompaña la tela al cuerpo sin estirarse
    const rx = m[0] * HER, ry = m[1] * HER, rz = m[2] * HER, ih = 1 / h, sp = Math.hypot(m[0], m[1], m[2]) * ih; this.tope(s); for (let j = 1; j < NV; j++) for (let i = 0; i < NU; i++) { const k = j * NU + i, a = k * 3; let vx = x[a] - o[a], vy = x[a + 1] - o[a + 1], vz = x[a + 2] - o[a + 2]; vx *= .986; vy *= .986; vz *= .986;
        // el aire empuja según lo que la tela le da la cara
        const l = k - (i ? 1 : 0), R = k + (i < NU - 1 ? 1 : 0), u = k - NU, d = j < NV - 1 ? k + NU : k, ax = x[R * 3] - x[l * 3], ay = x[R * 3 + 1] - x[l * 3 + 1], az = x[R * 3 + 2] - x[l * 3 + 2], bx = x[d * 3] - x[u * 3], by = x[d * 3 + 1] - x[u * 3 + 1], bz = x[d * 3 + 2] - x[u * 3 + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const tu = (.25 + sp * .16) * noise2(t * 5.2 + i * .33, j * .42 - t * 7.5), ex = viento[0] - (vx + rx) * ih + nx * tu, ey = viento[1] - (vy + ry) * ih + ny * tu, ez = viento[2] - (vz + rz) * ih + nz * tu, dn = (ex * nx + ey * ny + ez * nz), F = clamp(dn * 5.2, -46, 46) * h * h, ta = .55 * h * h;
        o[a] = x[a]; o[a + 1] = x[a + 1]; o[a + 2] = x[a + 2]; x[a] += vx + nx * F + ex * ta; x[a + 1] += vy + ny * F + ey * ta + g; x[a + 2] += vz + nz * F + ez * ta; if (mueve) { x[a] += rx; x[a + 1] += ry; x[a + 2] += rz; o[a] += rx; o[a + 1] += ry; o[a + 2] += rz; } }
    for (let i = 0; i < NU; i++) for (let c = 0; c < 3; c++) { const a = i * 3 + c; x[a] = o[a] = lerp(P0[i][c], P1[i][c], q); } for (let j = 1; j < 4; j++) for (let i = 0; i < NU; i++) { const k = j * NU + i; for (let c = 0; c < 3; c++) x[k * 3 + c] += (lerp(P0[k][c], P1[k][c], q) - x[k * 3 + c]) * this.fija[j]; }
    for (let it = 0; it < 7; it++) {
      for (let i = 0; i < C.length; i += 4) {
        const A = C[i], B = C[i + 1], L = C[i + 2] * s, k = C[i + 3];
        let dx = x[B] - x[A], dy = x[B + 1] - x[A + 1], dz = x[B + 2] - x[A + 2];
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5;
        if (k < .3 && l > L) continue;
        // B siempre es libre. Si A también lo es se reparten la corrección.
        const libre = A >= NU * 3, f = (l - L) / l * k / (libre ? 2 : 1);
        dx *= f; dy *= f; dz *= f;
        if (libre) { x[A] += dx; x[A + 1] += dy; x[A + 2] += dz; }
        x[B] -= dx; x[B + 1] -= dy; x[B + 2] -= dz;
      }
      if (it % 2) { this.espalda(); this.choca(y, s); } }
  }
  // por mucho que se agache o gire, la manta se queda del lado de la espalda y no se le sube a la cabeza
  tope(s) { const C = this.cm, n = Math.hypot(C[8], C[9], C[10]) || 1, e = Math.hypot(C[4], C[5], C[6]) || 1, Z = [C[8] / n, C[9] / n, C[10] / n], Y = [C[4] / e, C[5] / e, C[6] / e], up = smooth(.35, .85, Y[1]); this.E = { Z, Y, O: [C[12], C[13], C[14]], zs: n, ys: e, up }; }
  espalda() { const { Z, Y, O, zs, ys, up } = this.E, x = this.x, o = this.o; for (let j = 1; j < NV; j++) { const v = j / (NV - 1), zl = lerp(-.115, -.085, v) * zs, yl = lerp(.27, lerp(.10, .62, up), v) * ys; for (let i = 0; i < NU; i++) { const a = (j * NU + i) * 3, e = Math.abs(i / (NU - 1) - .5) * 2, px = x[a] - O[0], py = x[a + 1] - O[1], pz = x[a + 2] - O[2], z = px * Z[0] + py * Z[1] + pz * Z[2] - zl - e * e * .13 * zs, y = px * Y[0] + py * Y[1] + pz * Y[2] - yl; if (z > 0) for (let c = 0; c < 3; c++) { x[a + c] -= Z[c] * z * .7; o[a + c] += (x[a + c] - o[a + c]) * .10; } if (y > 0) for (let c = 0; c < 3; c++) { x[a + c] -= Y[c] * y * .5; o[a + c] += (x[a + c] - o[a + c]) * .10; } } } }
  choca(y, s) {
    const x = this.x, o = this.o; for (const c of this.caps) { const A = c.A, B = c.B, dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l2 = dx * dx + dy * dy + dz * dz || 1e-6, R = Math.max(c.ra, c.rb) * s + .03; const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, mz = (A[2] + B[2]) / 2, rr = (Math.sqrt(l2) / 2 + R) ** 2; for (let k = NU; k < N; k++) { const a = k * 3, px = x[a], py = x[a + 1], pz = x[a + 2]; if ((px - mx) ** 2 + (py - my) ** 2 + (pz - mz) ** 2 > rr) continue; const t = clamp(((px - A[0]) * dx + (py - A[1]) * dy + (pz - A[2]) * dz) / l2), qx = px - A[0] - dx * t, qy = py - A[1] - dy * t, qz = pz - A[2] - dz * t, d = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1e-5, r = lerp(c.ra, c.rb, t) * s + .012; if (d < r) { const f = (r - d) / d; x[a] += qx * f; x[a + 1] += qy * f; x[a + 2] += qz * f; for (let i = 0; i < 3; i++) o[a + i] += (x[a + i] - o[a + i]) * .12; } } }
    const f = y + .025; for (let k = NU; k < N; k++) if (x[k * 3 + 1] < f) { const a = k * 3; x[a + 1] = f; o[a] += (x[a] - o[a]) * .4; o[a + 2] += (x[a + 2] - o[a + 2]) * .4; }
  }
  pinta() { // red fina: curva suave entre partículas y normales nuevas
    const x = this.x, f = this.f, s = this.s, G = this.G || (this.G = new Float32Array(RU * RV * 3)), at = (i, j, c) => { const I = i < 0 ? 0 : i > NU - 1 ? NU - 1 : i, J = j < 0 ? 0 : j > NV - 1 ? NV - 1 : j; let v = x[(J * NU + I) * 3 + c]; if (i < 0 || i > NU - 1) v += v - x[(J * NU + (i < 0 ? 1 : NU - 2)) * 3 + c]; if (j < 0 || j > NV - 1) v += v - x[((j < 0 ? 1 : NV - 2) * NU + I) * 3 + c]; return v; };
    const m = (a, b, c, d) => (-a + 9 * b + 9 * c - d) / 16; for (let j = 0; j < RV; j += 2) for (let i = 0; i < RU; i++) for (let c = 0; c < 3; c++) { const I = i >> 1, J = j >> 1; G[(j * RU + i) * 3 + c] = i & 1 ? m(at(I - 1, J, c), at(I, J, c), at(I + 1, J, c), at(I + 2, J, c)) : at(I, J, c); }
    for (let j = 1; j < RV; j += 2) for (let i = 0; i < RU; i++) for (let c = 0; c < 3; c++) { const g = J => J < 0 ? 2 * G[i * 3 + c] - G[(2 * RU + i) * 3 + c] : J > RV - 1 ? 2 * G[((RV - 1) * RU + i) * 3 + c] - G[((RV - 3) * RU + i) * 3 + c] : G[(J * RU + i) * 3 + c]; G[(j * RU + i) * 3 + c] = m(g(j - 3), g(j - 1), g(j + 1), g(j + 3)); }
    for (let j = 0; j < RV; j++) for (let i = 0; i < RU; i++) { const k = j * RU + i, l = (k - (i ? 1 : 0)) * 3, r = (k + (i < RU - 1 ? 1 : 0)) * 3, u = (k - (j ? RU : 0)) * 3, d = (k + (j < RV - 1 ? RU : 0)) * 3, ax = G[r] - G[l], ay = G[r + 1] - G[l + 1], az = G[r + 2] - G[l + 2], bx = G[d] - G[u], by = G[d + 1] - G[u + 1], bz = G[d + 2] - G[u + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const n = -127 / (Math.hypot(nx, ny, nz) || 1); f[k * 8] = G[k * 3]; f[k * 8 + 1] = G[k * 3 + 1]; f[k * 8 + 2] = G[k * 3 + 2]; s[k * 32 + 12] = nx * n; s[k * 32 + 13] = ny * n; s[k * 32 + 14] = nz * n; }
    for (let n = 0; n < FL; n++) { const a = (n + .5) / FL * (RU - 1), i = Math.floor(a), q = a - i, e = ((RV - 1) * RU + i) * 3, e1 = (e / 3 - RU) * 3, k = RU * RV + n * 3, P = c => lerp(G[e + c], G[e + 3 + c], q), D = c => P(c) - lerp(G[e1 + c], G[e1 + 3 + c], q), S = c => (G[e + 3 + c] - G[e + c]) * .34; const l = Math.hypot(D(0), D(1), D(2)) || 1; for (let c = 0; c < 3; c++) { f[k * 8 + c] = P(c) - S(c); f[(k + 1) * 8 + c] = P(c) + S(c); f[(k + 2) * 8 + c] = P(c) + D(c) / l * .062 - (c === 1 ? .008 : 0); } for (let v = 0; v < 3; v++) for (let c = 0; c < 3; c++) s[(k + v) * 32 + 12 + c] = s[(e / 3) * 32 + 12 + c]; }
    this.gl.mueve(this.mesh, new Uint8Array(this.vb));
  }
  draw(o) { this.gl.draw(this.mesh, null, { lit: true, tint: o.tint, flash: o.flash, fade: o.fade }); }
}

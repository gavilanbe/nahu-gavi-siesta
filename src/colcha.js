// La colcha de la cama que navega: guateada, hundida donde alguien duerme y con los faldones al viento. Medidas en metros.
import { STRIDE } from './gl.js'; import { TILE } from './tiles.js'; import { lerp, clamp, sin, cos, PI, abs, smooth } from './math.js';
const W = .815, R = .10, Y = .655, CAE = .50, Q = .245, Z0 = -.52, Z1 = 1.17, HL = W - R + R * PI / 2 + CAE, NX = 63, NZ = 37, NF = 7, UV = 1.15;
export class Colcha {
  constructor(gl) {
    this.gl = gl; const nv = NX * (NZ + NF), vb = this.vb = new ArrayBuffer(nv * STRIDE), f = this.f = new Float32Array(vb), u = new Uint8Array(vb), ix = []; this.s = new Int8Array(vb); this.P = new Float32Array(nv * 3); this.nv = nv;
    for (let j = 0; j < NZ + NF; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, em = j >= NZ, s = lerp(-HL, HL, i / (NX - 1)), z = em ? (j - NZ) / (NF - 1) : lerp(Z0, Z1, j / (NZ - 1)); f[k * 8 + 4] = em ? s * 1.3 : s * UV; f[k * 8 + 5] = em ? z * .5 : (z - Z0) * UV; const pad = em ? 1 : (abs(cos(s / Q * PI)) * abs(sin((z - Z0) / Q * PI))) ** .5, o = em ? 1.04 : lerp(.62, 1.04, pad); u.set([...(em ? [o * 127, o * 124, o * 118] : [o * 127, o * 127, o * 127]), 255, em ? TILE.sheet : TILE.moons, 0, 0, 0].map(v => clamp(v, 0, 255)), k * 32 + 24); if (i < NX - 1 && j < NZ + NF - 1 && j !== NZ - 1) { const b = k + 1, c = k + NX, d = c + 1; ix.push(k, c, b, b, c, d); } }
    this.mesh = gl.mesh(new Uint8Array(vb), new Uint16Array(ix), [{ s: 0, n: ix.length, k: 0, ds: true }], { viva: true }); this.t = 0;
  }
  // hoyos: [x, z0, z1, ancho, fondo] en medidas de la cama; aire: fuerza del viento, que entra por los pies
  paso(dt, hoyos, aire = 1) {
    const T = this.t += dt, P = this.P, f = this.f, S = this.s, RB = R * PI / 2;
    for (let j = 0; j < NZ + NF; j++) for (let i = 0; i < NX; i++) {
      const k = (j * NX + i) * 3, em = j >= NZ, q = em ? (j - NZ) / (NF - 1) : 0, s = lerp(-HL, HL, i / (NX - 1)), z = em ? lerp(Z0 + .13, Z0 - .16, q) : lerp(Z0, Z1, j / (NZ - 1)), a = abs(s), g = s < 0 ? -1 : 1; let x, y, nx, ny, d = 0; const c = a - (W - R);
      if (c <= 0) { x = a; y = Y; nx = 0; ny = 1; } else if (c < RB) { const t = c / R; x = W - R + sin(t) * R; y = Y - (1 - cos(t)) * R; nx = sin(t); ny = cos(t); } else { d = (c - RB) / CAE; x = W; y = Y - R - d * CAE; nx = 1; ny = 0; }
      let al = em ? .026 + .034 * sin(PI * q) ** .7 : .026 * (abs(cos(s / Q * PI)) * abs(sin((z - Z0) / Q * PI))) ** .55, zz = z;
      if (d > 0) { const w = d ** 1.25 * aire, on = sin(z * 5.2 + T * 7.4 + g * 1.1) * .6 + sin(z * 9.4 + T * 11.7 + g) * .28; al += .04 * d + w * (.17 + .11 * on) + .03 * sin(d * PI) * aire; y += w * (.12 + .07 * on); zz -= w * .22 * (1 - smooth(Z1 - .20, Z1, z)) + .02 * d; }
      else { for (const [hx, h0, h1, ha, hf] of hoyos) { const u = clamp((z - h0) / (h1 - h0 || 1)), dx = (s - hx) / ha, dz = (z - lerp(h0, h1, u)) / ha, r2 = dx * dx + dz * dz; al -= hf * Math.exp(-r2 * 1.25) - hf * .26 * Math.exp(-((Math.sqrt(r2) - 1.5) ** 2) * 5) + .006 * sin(dx * 7 + z * 11) * Math.exp(-r2 * .5); } al += .009 * sin(z * 4.4 + T * 5.2) * smooth(.4, W, a) * aire; }
      P[k] = (x + nx * al) * g; P[k + 1] = y + ny * al; P[k + 2] = zz;
    }
    for (let j = 0; j < NZ + NF; j++) for (let i = 0; i < NX; i++) { const em = j >= NZ, k = j * NX + i, l = (i ? k - 1 : k) * 3, r = (i < NX - 1 ? k + 1 : k) * 3, u = (j === 0 || j === NZ ? k : k - NX) * 3, d = (j === NZ - 1 || j === NZ + NF - 1 ? k : k + NX) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const n = (em ? 127 : -127) / (Math.hypot(nx, ny, nz) || 1); f[k * 8] = P[k * 3]; f[k * 8 + 1] = P[k * 3 + 1]; f[k * 8 + 2] = P[k * 3 + 2]; S[k * 32 + 12] = nx * n; S[k * 32 + 13] = ny * n; S[k * 32 + 14] = nz * n; }
    this.gl.mueve(this.mesh, new Uint8Array(this.vb));
  }
  draw(M) { this.gl.draw(this.mesh, M, { lit: true }); }
  libera() { this.gl.free(this.mesh); }
}

// La colcha de la portada: cuadros de ganchillo acolchados, hundida donde alguien duerme y con los faldones al viento.
import { STRIDE } from './gl.js'; import { TILE } from './tiles.js'; import { lerp, clamp, sin, cos, PI, abs, smooth } from './math.js';
const Q = .92, W = 2.32, R = .17, HL = 3.5 * Q, Z0 = -.54, Z1 = Z0 + 4 * Q, Y = 1.45, NX = 57, NZ = 33, NF = 7, EM = HL - (W - R) - R * PI / 2;
export class Colcha {
  constructor(gl) {
    this.gl = gl; const nv = NX * (NZ + NF), vb = this.vb = new ArrayBuffer(nv * STRIDE), f = this.f = new Float32Array(vb), u = new Uint8Array(vb), ix = []; this.s = new Int8Array(vb); this.P = new Float32Array(nv * 3); this.nv = nv;
    for (let j = 0; j < NZ + NF; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, em = j >= NZ, s = lerp(-HL, HL, i / (NX - 1)), z = em ? (j - NZ) / (NF - 1) : lerp(Z0, Z1, j / (NZ - 1)); f[k * 8 + 4] = em ? s * .5 : s / Q + .5; f[k * 8 + 5] = em ? z * .3 : (z - Z0) / Q; const pad = em ? 1 : (abs(cos(s / Q * PI)) * abs(sin((z - Z0) / Q * PI))) ** .5, o = em ? 1.04 : lerp(.70, 1.06, pad); u.set([o * 127, o * 124, o * 122, 255, em ? TILE.sheet : TILE.shell, 0, 0, 0].map(v => clamp(v, 0, 255)), k * 32 + 24); if (i < NX - 1 && j < NZ + NF - 1 && j !== NZ - 1) { const b = k + 1, c = k + NX, d = c + 1; ix.push(k, c, b, b, c, d); } }
    this.mesh = gl.mesh(new Uint8Array(vb), new Uint16Array(ix), [{ s: 0, n: ix.length, k: 0, ds: true }], { viva: true }); this.t = 0;
  }
  // hoyo: [x, z0, z1, ancho, fondo] en medidas de la cama; aire: fuerza del viento, que entra por los pies
  paso(dt, hoyo, aire = 1) {
    const T = this.t += dt, P = this.P, f = this.f, S = this.s, [hx, h0, h1, ha, hf] = hoyo;
    for (let j = 0; j < NZ + NF; j++) for (let i = 0; i < NX; i++) {
      const k = (j * NX + i) * 3, em = j >= NZ, q = em ? (j - NZ) / (NF - 1) : 0, s = lerp(-HL, HL, i / (NX - 1)), z = em ? lerp(Z0 + .16, Z0 - .46, q) : lerp(Z0, Z1, j / (NZ - 1)), a = abs(s), g = s < 0 ? -1 : 1; let x, y, nx, ny, d = 0; const c = a - (W - R);
      if (c <= 0) { x = a; y = Y; nx = 0; ny = 1; } else if (c < R * PI / 2) { const t = c / R; x = W - R + sin(t) * R; y = Y - (1 - cos(t)) * R; nx = sin(t); ny = cos(t); } else { d = (c - R * PI / 2) / EM; x = W; y = Y - R - d * EM; nx = 1; ny = 0; }
      let al = em ? .055 + .075 * sin(PI * q) ** .7 : .062 * (abs(cos(s / Q * PI)) * abs(sin((z - Z0) / Q * PI))) ** .55, zz = z;
      if (d > 0) { const w = d ** 1.35 * aire, on = sin(z * 2.5 + T * 7.4 + g * 1.1) * .6 + sin(z * 4.6 + T * 11.7 + g) * .28; al += .10 * d + w * (.17 + .15 * on) + .05 * sin(d * PI) * aire; y += w * (.13 + .09 * on); zz -= w * .16 * (1 - smooth(Z1 - .5, Z1, z)) + .02 * d; }
      else { const u = clamp((z - h0) / (h1 - h0)), dx = (s - hx) / ha, dz = (z - lerp(h0, h1, u)) / ha, r2 = dx * dx + dz * dz; al -= hf * Math.exp(-r2 * 1.25) - .035 * Math.exp(-((Math.sqrt(r2) - 1.55) ** 2) * 5) + .010 * sin(dx * 7 + z * 5) * Math.exp(-r2 * .5); al += .022 * sin(z * 2.1 + T * 5.2) * smooth(1.2, W, a) * aire; }
      P[k] = (x + nx * al) * g; P[k + 1] = y + ny * al; P[k + 2] = zz;
    }
    for (let j = 0; j < NZ + NF; j++) for (let i = 0; i < NX; i++) { const em = j >= NZ, k = j * NX + i, l = (i ? k - 1 : k) * 3, r = (i < NX - 1 ? k + 1 : k) * 3, u = (j === 0 || j === NZ ? k : k - NX) * 3, d = (j === NZ - 1 || j === NZ + NF - 1 ? k : k + NX) * 3, ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[d] - P[u], by = P[d + 1] - P[u + 1], bz = P[d + 2] - P[u + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const n = (em ? 127 : -127) / (Math.hypot(nx, ny, nz) || 1); f[k * 8] = P[k * 3]; f[k * 8 + 1] = P[k * 3 + 1]; f[k * 8 + 2] = P[k * 3 + 2]; S[k * 32 + 12] = nx * n; S[k * 32 + 13] = ny * n; S[k * 32 + 14] = nz * n; }
    this.gl.mueve(this.mesh, new Uint8Array(this.vb));
  }
  draw(M) { this.gl.draw(this.mesh, M, { lit: true }); }
}

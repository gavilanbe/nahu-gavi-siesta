// Modelos con huesos en tiempo de juego
import { m4 } from './math.js'; import { unpack } from './pack.js';
export const MODELS = {};
export async function loadModels(gl, url = '/cooked/models.bin') {
  const P = await unpack(url); for (const m of P.meta.models) { const vb = P[m.name + '.vb'], ib = P[m.name + '.ib']; MODELS[m.name] = { ...m, vb, ib, gl, idx: Object.fromEntries(m.bones.map((b, i) => [b, i])) }; } return MODELS;
}
// malla propia (con sus capas de ojos y de boca, si tiene)
export function meshOf(gl, name) {
  const M = MODELS[name]; if (!M) throw new Error('modelo ' + name); let ojo = false, boca = false; for (let i = 28; i < M.vb.length; i += 32) { if (M.vb[i] === 250) ojo = true; else if (M.vb[i] === 251) boca = true; }
  if (!ojo && !boca) return M.mesh ||= gl.mesh(M.vb, M.ib, M.groups); const vb = M.vb.slice(), L = ojo ? gl.eyeLayer() : 0, B = boca ? gl.eyeLayer() : 0; for (let i = 28; i < vb.length; i += 32) if (vb[i] === 250) vb[i] = L; else if (vb[i] === 251) vb[i] = B; const m = gl.mesh(vb, M.ib, M.groups); m.eye = L; m.boca = B; return m;
}
export class Rig {
  constructor(name) { const M = this.M = MODELS[name]; if (!M) throw new Error('modelo ' + name); const n = this.n = M.bones.length; this.rot = new Float32Array(n * 3); this.pos = new Float32Array(n * 3); this.scl = new Float32Array(n * 3).fill(1); this.W = Array.from({ length: n }, () => new Float32Array(16)); this.out = new Float32Array(48 * 12); this.L = new Float32Array(16); this.idx = M.idx; }
  reset() { this.rot.fill(0); this.pos.fill(0); this.scl.fill(1); return this; }
  r(b, x = 0, y = 0, z = 0) { const i = this.idx[b] * 3; if (i >= 0) { this.rot[i] += x; this.rot[i + 1] += y; this.rot[i + 2] += z; } return this; }
  t(b, x = 0, y = 0, z = 0) { const i = this.idx[b] * 3; if (i >= 0) { this.pos[i] += x; this.pos[i + 1] += y; this.pos[i + 2] += z; } return this; }
  s(b, x = 1, y = x, z = x) { const i = this.idx[b] * 3; if (i >= 0) { this.scl[i] *= x; this.scl[i + 1] *= y; this.scl[i + 2] *= z; } return this; }
  compute() {
    const { par, piv } = this.M, o = this.out; let B = 0; for (let i = 0; i < this.n; i++) {
      const k = i * 3, p = par[i], a = piv[i], b = p < 0 ? [0, 0, 0] : piv[p]; m4.trs([a[0] - b[0] + this.pos[k], a[1] - b[1] + this.pos[k + 1], a[2] - b[2] + this.pos[k + 2]], [this.rot[k], this.rot[k + 1], this.rot[k + 2]], [this.scl[k], this.scl[k + 1], this.scl[k + 2]], this.L);
      const W = this.W[i]; if (p < 0) W.set(this.L); else m4.mul(this.W[p], this.L, W); if (this.soft) { const q = this.soft[i], E = this.E; if (q) { if (q.choca && E.cuerpo && !B) { B = 1; const e = Math.hypot(E.M[0], E.M[1], E.M[2]); E.B = E.cuerpo.map(([h, o, r]) => [...m4.pt(E.M, m4.pt(this.W[h], o)), r * e]); } q.paso(W, E); } } const tx = W[12] - W[0] * a[0] - W[4] * a[1] - W[8] * a[2], ty = W[13] - W[1] * a[0] - W[5] * a[1] - W[9] * a[2], tz = W[14] - W[2] * a[0] - W[6] * a[1] - W[10] * a[2], j = i * 12;
      o[j] = W[0]; o[j + 1] = W[4]; o[j + 2] = W[8]; o[j + 3] = tx; o[j + 4] = W[1]; o[j + 5] = W[5]; o[j + 6] = W[9]; o[j + 7] = ty; o[j + 8] = W[2]; o[j + 9] = W[6]; o[j + 10] = W[10]; o[j + 11] = tz; }
    return o;
  }
  at(b, off = [0, 0, 0]) { return m4.pt(this.W[this.idx[b]], off); }
}

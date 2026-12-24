// Modelos con huesos en tiempo de juego
import { m4, v3 } from './math.js'; import { unpack } from './pack.js';
export const MODELS = {};
const CERO = [0, 0, 0];
export async function loadModels(gl, url = '/cooked/models.bin') {
  const P = await unpack(url); for (const m of P.meta.models) { const vb = P[m.name + '.vb'], ib = P[m.name + '.ib'], pe = P[m.name + '.pe'] || null; MODELS[m.name] = { ...m, vb, ib, pe, gl, idx: Object.fromEntries(m.bones.map((b, i) => [b, i])) }; } return MODELS;
}
// malla de un modelo. La comparten todos los que lo usan; quien tiene cara lleva aparte sus huecos de ojos y de boca
const talla = M => { const V = new Float32Array(M.vb.buffer, M.vb.byteOffset, M.vb.byteLength >> 2), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; let r = 0; M.ojo = M.boca = M.viento = false; for (let i = 0; i < V.length; i += 8) { r = Math.max(r, V[i] ** 2 + V[i + 1] ** 2 + V[i + 2] ** 2); const v = M.vb[i * 4 + 15]; if (v > 0 && v < 128) M.viento = true; const c = M.vb[i * 4 + 28]; if (c !== 250 && c !== 251) continue; c === 250 ? M.ojo = true : M.boca = true; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], V[i + k]); hi[k] = Math.max(hi[k], V[i + k]); } } M.R = Math.sqrt(r); M.Rc = Math.max(0, hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2; };
export function meshOf(gl, name) {
  const M = MODELS[name]; if (!M) throw new Error('modelo ' + name); if (M.R === undefined) talla(M); const I = M.info;
  if (!M.mesh) {
    const m = M.mesh = gl.mesh(M.vb, M.ib, M.groups, { pe: M.pe });
    // Sin recortes ni huecos en la lista, las dos caras proyectan la misma sombra.
    let fin = 0;
    m.maciza = m.groups.every(q => {
      if (q.k !== 0 || q.s !== fin) return false;
      fin += q.n;
      return true;
    }) && fin === m.count;
    // Pelo, plumas y ojos con volumen tienen deformaciones extra fuera del esqueleto.
    if (!I.hoja && !M.pe && !M.groups.some(q => q.wv)) { m.radio = M.R; m.viento = M.viento; }
  }
  const m = M.mesh; if (I.hoja) return Object.assign(Object.create(m), { hoja: I.hoja, pelo: I.pelo, pd: I.pd, globo: M.ojo, R: M.R, Rc: M.Rc }); if (!M.ojo && !M.boca) return m;
  return Object.assign(Object.create(m), { eye: M.ojo, boca: M.boca, cara: [0, 0], R: M.R, Rc: M.Rc, px: 0, v: 0 });
}
export class Rig {
  constructor(name) { const M = this.M = MODELS[name]; if (!M) throw new Error('modelo ' + name); const n = this.n = M.bones.length; this.rot = new Float32Array(n * 3); this.pos = new Float32Array(n * 3); this.scl = new Float32Array(n * 3).fill(1); this.W = Array.from({ length: n }, () => new Float32Array(16)); this.out = new Float32Array(n * 12); this.L = new Float32Array(16); this.idx = M.idx; }
  reset() { this.rot.fill(0); this.pos.fill(0); this.scl.fill(1); this.fan = null; return this; }
  r(b, x = 0, y = 0, z = 0) { const i = this.idx[b] * 3; if (i >= 0) { this.rot[i] += x; this.rot[i + 1] += y; this.rot[i + 2] += z; } return this; }
  t(b, x = 0, y = 0, z = 0) { const i = this.idx[b] * 3; if (i >= 0) { this.pos[i] += x; this.pos[i + 1] += y; this.pos[i + 2] += z; } return this; }
  s(b, x = 1, y = x, z = x) { const i = this.idx[b] * 3; if (i >= 0) { this.scl[i] *= x; this.scl[i + 1] *= y; this.scl[i + 2] *= z; } return this; }
  compute() {
    const { par, piv } = this.M, o = this.out; let B = 0; for (let i = 0; i < this.n; i++) {
      const k = i * 3, p = par[i], a = piv[i], b = p < 0 ? CERO : piv[p], W = this.W[i];
      m4.trsXYZ(a[0] - b[0] + this.pos[k], a[1] - b[1] + this.pos[k + 1], a[2] - b[2] + this.pos[k + 2],
        this.rot[k], this.rot[k + 1], this.rot[k + 2], this.scl[k], this.scl[k + 1], this.scl[k + 2], p < 0 ? W : this.L);
      if (p >= 0) m4.mul(this.W[p], this.L, W);
      if (this.soft) { const q = this.soft[i], E = this.E; if (q) { if (q.choca && E.cuerpo && !B) { B = 1; const e = Math.hypot(E.M[0], E.M[1], E.M[2]); E.B = E.cuerpo.map(([h, o, r]) => [...m4.pt(E.M, m4.pt(this.W[h], o)), r * e]); if (E.frente) E.F = v3.norm(m4.dir(E.M, m4.dir(this.W[E.frente], [0, 0, 1]))); } q.paso(W, E); } } const tx = W[12] - W[0] * a[0] - W[4] * a[1] - W[8] * a[2], ty = W[13] - W[1] * a[0] - W[5] * a[1] - W[9] * a[2], tz = W[14] - W[2] * a[0] - W[6] * a[1] - W[10] * a[2], j = i * 12;
      o[j] = W[0]; o[j + 1] = W[4]; o[j + 2] = W[8]; o[j + 3] = tx; o[j + 4] = W[1]; o[j + 5] = W[5]; o[j + 6] = W[9]; o[j + 7] = ty; o[j + 8] = W[2]; o[j + 9] = W[6]; o[j + 10] = W[10]; o[j + 11] = tz; }
    return o;
  }
  at(b, off = [0, 0, 0]) { return m4.pt(this.W[this.idx[b]], off); }
}

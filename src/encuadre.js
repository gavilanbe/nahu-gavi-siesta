// Qué hay que ver de cada cual cuando habla: de lo alto de la cabeza (con lo que lleve puesto) a donde bajan las manos, y dónde está la cara.
// Sale de la malla en postura de reposo, así que el plano no cabecea con el personaje.
import { m4, max, min } from './math.js'; import { anat, conBrazos } from './cuerpo.js';
const MED = new Map();
export function medidas(a) {
  const M = a.rig.M; let q = MED.get(M); if (q) return q; const D = new DataView(M.vb.buffer, M.vb.byteOffset, M.vb.byteLength), n = M.vb.length / 32, ih = M.bones.indexOf('head'), de = i => { while (i > 0 && i !== ih) i = M.par[i]; return i === ih; }, es = M.bones.map((b, i) => ih >= 0 && de(i));
  const A = [1e9, 1e9, 1e9], B = [-1e9, -1e9, -1e9], T = [1e9, -1e9]; let hay = 0; for (let i = 0; i < n; i++) { const o = i * 32, b = M.vb[o + 31] >= 128 ? M.vb[o + 29] : M.vb[o + 30], y = D.getFloat32(o + 4, true); T[0] = min(T[0], y); T[1] = max(T[1], y); if (ih >= 0 && !es[b]) continue; hay = 1; for (let k = 0; k < 3; k++) { const v = D.getFloat32(o + k * 4, true); A[k] = min(A[k], v); B[k] = max(B[k], v); } }
  if (!hay) { A[1] = T[0]; B[1] = T[1]; } const I = a.int, pv = I ? M.piv[I.oi] : null, ojo = I ? [pv[0] + I.oo[0], pv[1] + I.oo[1], pv[2] + I.oo[2]] : A.map((x, k) => (x + B[k]) / 2), hc = B[1] - A[1]; let lo; if (conBrazos(M.name)) { const S = anat(a.rig).S, s = S.R || S.L; lo = max(T[0], s.h[1] - s.L * .86); } else lo = max(T[0], B[1] - max(hc * 2.0, (T[1] - T[0]) * .72));
  q = { ojo, r: max(B[0] - A[0], min(hc, 1.1 * (B[0] - A[0]))) * .46, lo, hi: B[1] }; if (I?.F.rostro) { const [y, z, r] = I.F.rostro; q.ojo = [0, y, z]; q.r = r; } MED.set(M, q); return q;
}
// en el mundo: c la cara, r su radio, lo y hi las alturas que tienen que caber
export function marco(e) { const q = medidas(e.a), k = e.s || 1, m = m4.trs(e.p, [e.rx || 0, typeof e.yaw === 'function' ? e.yaw() : e.yaw || 0, e.rz || 0], k), a = m4.pt(m, [0, q.lo, 0])[1], b = m4.pt(m, [0, q.hi, 0])[1]; return { c: m4.pt(m, q.ojo), r: q.r * k, lo: min(a, b), hi: max(a, b) }; }

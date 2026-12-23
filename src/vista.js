// Quién tapa al dúo. Se mira de verdad, con siete rayos del dúo a la cámara, y solo si lo esconden se quita algo de en medio:
// del mundo, lo que no es terreno, abriendo un hueco con la forma del dúo; los trastos sueltos, enteros, hasta quedarse en un velo.
// Los vecinos y los bichos no se borran por cruzarse: hace falta que lleven un rato delante.
import { Collider } from './collide.js'; import { MODELS } from './model.js'; import { TAPA, HUECO } from './materiales.js'; import { TILE } from './tiles.js'; import { m4, v3, damp } from './math.js';
const QUITA = new Set([...TAPA, ...HUECO].map(n => TILE[n])), { hypot, min, max } = Math;
const PUNTOS = [[1.62, 0], [1.15, .30], [1.15, -.30], [.92, 0], [.60, .24], [.60, -.24], [.28, 0]]; // [alto, a un lado]
// triángulos macizos o recortados de una malla. si: qué capas de textura cuentan de lo macizo; lo recortado (matas, maíz) cuenta siempre
function sopa(vb, ib, groups, si = null) { const V = new Float32Array(vb.buffer, vb.byteOffset, vb.byteLength >> 2), P = []; for (const q of groups) { if (q.k > 1 || q.part) continue; for (let i = q.s; i < q.s + q.n; i += 3) { if (si && !q.k && !si.has(vb[ib[i] * 32 + 28])) continue; for (let j = 0; j < 3; j++) { const k = ib[i + j] * 8; P.push(V[k], V[k + 1], V[k + 2]); } } } return new Collider(new Float32Array(P), new Uint8Array(P.length / 9)); }
export class Vista {
  constructor(G) { this.G = G; this.k = 0; this.cierra = 0; }
  // lo que se puede quitar en este mundo
  mundo(P) { this.S = sopa(P.vb, P.ib, P.meta.groups, QUITA); this.k = 0; }
  update(dt) {
    const G = this.G, L = G.lvl, on = G.mode === 'play' && !G.cam.shot && !!L, vivos = L?.ents || []; if (!on || !this.S) { this.k = damp(this.k, 0, 8, dt); for (const e of vivos) if (e.velo) e.velo = max(0, e.velo - dt * 4); return; }
    const p = G.pl.vp || G.pl.p, e = G.cam.eye, vx = p[0] - e[0], vz = p[2] - e[2], h = hypot(vx, vz) || 1, rx = -vz / h, rz = vx / h, R = PUNTOS.map(([y, s]) => { const o = [p[0] + rx * s, p[1] + y, p[2] + rz * s], v = v3.sub(e, o), l = v3.len(v); return [o, v3.mul(v, 1 / l), max(.1, l - .3)]; });
    let n = 0; for (const r of R) if (this.S.ray(...r)) n++; if (n >= 3) this.cierra = .35; else if (n > 1) this.cierra = max(this.cierra, .1); else this.cierra -= dt; this.k = damp(this.k, this.cierra > 0 && (n >= 3 || this.k > .05) ? 1 : 0, this.cierra > 0 ? 17 : 6, dt); if (this.k < .004) this.k = 0;
    const c = [p[0], p[1] + .95, p[2]], d = v3.sub(e, c), l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; for (const q of vivos) { if (q.gone || q.off || q.velo === null) continue; const M = q.a?.mat && q.a.name && MODELS[q.a.name]; if (!M?.R) continue; const m = q.a.mat, s = hypot(m[0], m[1], m[2]), r = M.R * s; let tapa = false;
      const o = [m[12] - c[0], m[13] - c[1], m[14] - c[2]], t = max(0, min(1, (o[0] * d[0] + o[1] * d[1] + o[2] * d[2]) / l2)); if (hypot(o[0] - d[0] * t, o[1] - d[1] * t, o[2] - d[2] * t) < r && r > .7) { M.sopa ||= sopa(M.vb, M.ib, M.groups); const I = m4.inv(m); let b = 0; for (const [a, u, l] of R) { const x = m4.pt(I, a), y = m4.dir(I, u), k = v3.len(y); if (M.sopa.ray(x, v3.mul(y, 1 / k), l * k)) b++; } tapa = b >= 3 || b === 2 && q.velo > .1; }
      q.gordo = r; q.tapado = tapa ? (q.tapado || 0) + dt : 0; const vivo = !!q.voz || !!q.foe; q.velo = damp(q.velo || 0, q.tapado > (vivo ? .9 : .08) ? 1 : 0, tapa ? 11 : 5, dt); if (q.velo < .004) q.velo = 0; }
  }
}

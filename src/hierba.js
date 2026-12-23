// Prado de verdad: matas de briznas instanciadas por parcelas de 10 m. Solo se dibuja lo que cae cerca y delante de la cámara.
import { rng, cos, sin, TAU, lerp } from './math.js'; import { TILE } from './tiles.js';
const LEJOS = 40, BRIZ = 8;
let GEO = null;
function geo(g) { // una mata: briznas de tres triángulos, abiertas en abanico
  if (GEO) return GEO; const r = rng(31), V = [], I = []; for (let b = 0; b < BRIZ; b++) { const a = b / BRIZ * TAU + r.range(-.5, .5), d = .05 + r() * .20, x = cos(a) * d, z = sin(a) * d, h = r.range(.16, .31), w = r.range(.022, .036), an = a + r.range(-.9, .9), lx = cos(an), lz = sin(an), cae = r.range(.05, .15), px = -lz, pz = lx, t = r(), n = V.length / 5; for (const [k, m] of [[0, 1], [.52, .82]]) for (const s of [-1, 1]) V.push(x + lx * cae * k * k + px * w * m * s, h * k, z + lz * cae * k * k + pz * w * m * s, k, t); V.push(x + lx * cae, h * .97, z + lz * cae, 1, t); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4); }
  const f = new Float32Array(V.length / 5 * 4), u = new Uint8Array(f.buffer); for (let i = 0; i < V.length / 5; i++) { f[i * 4] = V[i * 5]; f[i * 4 + 1] = V[i * 5 + 1]; f[i * 4 + 2] = V[i * 5 + 2]; u[i * 16 + 12] = V[i * 5 + 3] * 255; u[i * 16 + 13] = V[i * 5 + 4] * 255; }
  const vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, f, g.STATIC_DRAW); const ib = g.createBuffer(); g.bindVertexArray(null); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), g.STATIC_DRAW); return GEO = { vb, ib, n: I.length };
}
export class Hierba {
  constructor(gl, hb, parcelas) {
    this.gl = gl; const g = gl.g, G = geo(g), b = this.b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, hb, g.STATIC_DRAW); this.n = G.n; const m = gl.media[TILE.grass]; this.raiz = m.map((v, i) => v * [.97, .99, .95][i]); this.punta = m.map((v, i) => lerp(v, [.80, .98, .46][i], .26));
    this.P = parcelas.map(([s, n, x, y, z, r]) => { const v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, G.vb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 16, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.UNSIGNED_BYTE, true, 16, 12); g.bindBuffer(g.ARRAY_BUFFER, b); for (const [k, c, t, nz, o] of [[2, 3, g.FLOAT, false, 0], [3, 4, g.UNSIGNED_BYTE, true, 12], [4, 4, g.UNSIGNED_BYTE, true, 16]]) { g.enableVertexAttribArray(k); g.vertexAttribPointer(k, c, t, nz, 20, s * 20 + o); g.vertexAttribDivisor(k, 1); } g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, G.ib); return { v, n, x, y, z, r }; }); g.bindVertexArray(null);
  }
  free() { const g = this.gl.g; this.P.forEach(p => g.deleteVertexArray(p.v)); g.deleteBuffer(this.b); }
  draw() {
    const gl = this.gl; if (!gl.hd || gl.sm) return; const g = gl.g, e = gl.env, { p, u } = gl.P.hier, eye = gl.cam.eye, M = gl.vp; g.useProgram(p); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.depthMask(true); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.disable(g.POLYGON_OFFSET_FILL); g.uniformMatrix4fv(u.vp, false, M); g.uniform3fv(u.cam, eye); g.uniform3fv(u.sun, e.sun); g.uniform1f(u.lej, LEJOS); g.uniform3fv(u.raiz, this.raiz); g.uniform3fv(u.punta, this.punta); g.uniform1f(u.night, e.night); g.uniform1f(u.sunk, e.sunk ?? 1); g.uniform1f(u.cloud, e.nubes ?? 0); g.uniform3fv(u.fogc, e.fogc); g.uniform3fv(u.fogs, gl.fogs); g.uniform4f(u.fog, e.fog[0], 1 / (e.fog[1] - e.fog[0]), e.fog[2], .75); gl.luz(u); gl.comunes(u);
    // planos laterales del cono de visión
    const F = [[M[3] + M[0], M[7] + M[4], M[11] + M[8], M[15] + M[12]], [M[3] - M[0], M[7] - M[4], M[11] - M[8], M[15] - M[12]], [M[3] + M[1], M[7] + M[5], M[11] + M[9], M[15] + M[13]], [M[3] - M[1], M[7] - M[5], M[11] - M[9], M[15] - M[13]]].map(q => { const l = Math.hypot(q[0], q[1], q[2]); return q.map(v => v / l); }); this.vis = 0;
    for (const q of this.P) { const d = Math.hypot(q.x - eye[0], q.y - eye[1], q.z - eye[2]) - q.r; if (d > LEJOS) continue; if (F.some(f => f[0] * q.x + f[1] * q.y + f[2] * q.z + f[3] < -q.r)) continue; const n = Math.ceil(q.n * (d < 9 ? 1 : lerp(1, .42, Math.min(1, (d - 9) / (LEJOS - 12))))); g.bindVertexArray(q.v); g.drawElementsInstanced(g.TRIANGLES, this.n, g.UNSIGNED_SHORT, 0, n); this.vis += n; }
    gl.useWorld(gl.vp, eye);
  }
}

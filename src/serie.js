// Instancias consecutivas del mismo coleccionable. Cada una conserva su propia
// matriz y el mismo material que al dibujarla suelta.
import { MAX_SERIE } from './shaders.js';
const CERO = [0, 0];
export class Serie {
  constructor(gl) {
    this.gl = gl; this.n = 0;
    this.matrices = new Float32Array(MAX_SERIE * 16);
    this.rects = new Float64Array(MAX_SERIE * 4);
  }
  draw(m, M, o) {
    const gl = this.gl;
    // Las mallas animadas o translúcidas necesitan su propio pase.
    if (!m.maciza || !m.radio || m.viento || m.cara || m.hoja || o.bones) {
      this.fin(); gl.velo = 1; gl.draw(m, M, o); return;
    }
    if ((gl.sm ? gl.sol : gl.vista).fuera(m, M)) return;
    if (this.n && (this.m !== m || this.o !== o || this.n === MAX_SERIE)) this.fin();
    if (!gl.sm && m.groups.length > 1) this.separa(m, M);
    this.m = m; this.o = o;
    this.matrices.set(M, this.n++ * 16);
  }
  // Las puntadas de la zeta se ven por las dos caras. Al hacer primero todos
  // los cuerpos y luego las puntadas solo se pueden agrupar siluetas disjuntas.
  separa(m, M) {
    const { vp: V, pr: P } = this.gl, x = M[12], y = M[13], z = M[14];
    const d = V[3] * x + V[7] * y + V[11] * z + V[15];
    // En estas matrices de giro y escala los tres ejes son ortogonales.
    const r = m.radio * Math.sqrt(Math.max(M[0] ** 2 + M[1] ** 2 + M[2] ** 2,
      M[4] ** 2 + M[5] ** 2 + M[6] ** 2, M[8] ** 2 + M[9] ** 2 + M[10] ** 2)) + .02;
    let a = -Infinity, b = -Infinity, c = Infinity, e = Infinity;
    if (d > r) {
      const u = (V[0] * x + V[4] * y + V[8] * z + V[12]) / d, v = (V[1] * x + V[5] * y + V[9] * z + V[13]) / d;
      const w = (Math.abs(u) + P[0]) * r / (d - r), h = (Math.abs(v) + P[5]) * r / (d - r);
      a = u - w; b = v - h; c = u + w; e = v + h;
    }
    const R = this.rects;
    for (let i = 0; i < this.n * 4; i += 4) {
      if (a <= R[i + 2] && b <= R[i + 3] && c >= R[i] && e >= R[i + 1]) { this.fin(); break; }
    }
    const i = this.n * 4; R[i] = a; R[i + 1] = b; R[i + 2] = c; R[i + 3] = e;
  }
  fin() {
    if (!this.n) return;
    const { gl, n, m, o, matrices } = this, g = gl.g, u = gl.sm ? gl.su : gl.u;
    this.n = 0;
    gl.velo = 1;
    if (n === 1) return gl.draw(m, matrices.subarray(0, 16), o);
    g.bindVertexArray(m.vao);
    if (gl.sm) {
      if (gl.shSkin !== 0) g.uniform1i(u.skin, gl.shSkin = 0);
      if (gl.shCut !== 0) g.uniform1f(u.cut, gl.shCut = 0);
      g.uniformMatrix4fv(u.m, false, matrices, 0, n * 16);
      g.drawElementsInstanced(g.TRIANGLES, m.count, m.type, 0, n);
    } else {
      gl.material(matrices, o, 1, n);
      for (const q of m.groups) {
        gl.setKind(q.k, !q.ds);
        gl.superficie(CERO, 0, 0, q.cut || .5);
        g.drawElementsInstanced(g.TRIANGLES, q.n, m.type, q.s * (m.type === g.UNSIGNED_INT ? 4 : 2), n);
        gl.draws++;
      }
    }
  }
}

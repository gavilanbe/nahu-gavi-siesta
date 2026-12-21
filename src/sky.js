// Nubes, colinas lejanas y el sol clavado: todo a la espalda del mundo, siguiendo a la cámara.
import { Batch } from './gl.js'; import { TILE } from './tiles.js'; import { rng, m4, v3, lerp, mixc, TAU, hex, smooth, noise2 } from './math.js';
const toMesh = (gl, B) => { const n = B.n, ib = new Uint16Array(n / 4 * 6); for (let i = 0, k = 0; k < ib.length; i += 4) { ib[k++] = i; ib[k++] = i + 1; ib[k++] = i + 2; ib[k++] = i; ib[k++] = i + 2; ib[k++] = i + 3; } return gl.mesh(new Uint8Array(B.buf, 0, n * 32).slice(), ib, [{ s: 0, n: ib.length, k: 5, ds: true }]); };
export class Sky {
  constructor(gl, o = {}) {
    this.gl = gl; this.o = { clouds: 16, hills: [['#8fbf7a', '#cfe0c8', 24, 5], ['#6fae58', '#b9d8b0', 13, 9]], ...o }; const r = rng(o.seed || 4), B = new Batch(4000);
    const puff = (az, el, w, h, a, t) => { const R = 400, d = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], X = [Math.cos(az), 0, -Math.sin(az)], Y = v3.cross(d, X).map(v => v), c = v3.mul(d, R), P = (i, j) => v3.add(c, v3.add(v3.mul(X, i * w), v3.mul(Y, j * h))); B.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), t, a, TILE.cloud, r() < .5 ? [0, 0, 1, 1] : [1, 0, 0, 1]); };
    for (let i = 0; i < this.o.clouds; i++) { const az = i / this.o.clouds * TAU + r.range(-.18, .18), el = r.range(.12, .56), s = r.range(34, 62) * (1.15 - el), n = r.int(2, 4); for (let k = 0; k < n; k++) puff(az + r.range(-.12, .12), el + r.range(-.02, .035), s * r.range(.7, 1.15), s * r.range(.42, .6), .96, [1, 1, 1]); }
    this.clouds = toMesh(gl, B);
    const H = new Batch(4000); let R = 330; for (const [c0, c1, hh, f] of this.o.hills) { const a = hex(c0), b = hex(c1), N = 72, y = i => { const t = i / N * TAU; return hh * (.55 + .3 * Math.sin(t * f + R) + .22 * Math.sin(t * f * 1.9 + 1.3) + .12 * Math.sin(t * f * 3.7)); }; for (let i = 0; i < N; i++) { const p = (k, h) => { const t = k / N * TAU; return [Math.sin(t) * R, h, Math.cos(t) * R]; }; const y0 = y(i), y1 = y(i + 1), s = .92 + .12 * Math.sin(i * 1.7); H.v(p(i + 1, -60), 0, 0, b, 1, 0); H.v(p(i, -60), 0, 0, b, 1, 0); H.v(p(i, y0), 0, 0, v3.mul(a, s), 1, 0); H.v(p(i + 1, y1), 0, 0, v3.mul(a, s), 1, 0); } R -= 40; }
    this.hills = toMesh(gl, H); this.hills.groups[0].k = 0; this.t = 0;
  }
  draw(dt, eye) { const gl = this.gl, g = gl.g, e = gl.env; this.t += dt; g.disable(g.DEPTH_TEST); const f = e.fog.slice(); e.fog = [0, 1, 0]; gl.useWorld(gl.vp, gl.cam.eye); if (e.clouds) gl.draw(this.clouds, m4.trs([eye[0], eye[1] * .9, eye[2]], [0, this.t * .004, 0]), { tint: [...e.cloud, e.clouds] }); if (this.o.hills.length) gl.draw(this.hills, m4.trs([eye[0] * .8, eye[1] * .6 - 8, eye[2] * .8]), { tint: [...(e.hills || [1, 1, 1]), 1] }); this.mid?.(eye); g.enable(g.DEPTH_TEST); e.fog = f; gl.useWorld(gl.vp, gl.cam.eye); }
}

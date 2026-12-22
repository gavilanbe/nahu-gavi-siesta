// El mar de nubes: bolas de algodón de cara a la cámara, de lejos a cerca, doradas por donde les da el sol.
// Y la espuma: lo que abre la proa de la cama al pasar.
import { Batch } from './gl.js'; import { TILE } from './tiles.js'; import { rng, v3, mixc, smooth, clamp, lerp, mod, sin, cos, TAU, PI, abs } from './math.js';
const AX = 250, AZ = 150;
export class Nubes {
  constructor(G, { y = -1.9, seed = 11 } = {}) {
    this.G = G; this.y = y; this.B = new Batch(15900); this.t = 0; const r = rng(seed), bola = (s, d, h, a, q) => ({ x: cos(a) * d * s * 1.15, y: h * s * .52, z: sin(a) * d * s * .8, r: s * q, f: r() < .5, g: r.range(-.5, .5), h });
    this.L = Array.from({ length: 215 }, () => { const s = 2.2 + r() * r() * 4.8, Q = []; for (let i = 0; i < 9; i++) { const d = Math.sqrt(r()), h = (1 - d * d) * r.range(.25, 1); Q.push(bola(s, d, h, r() * TAU, r.range(.36, .52) * (.72 + .4 * h))); } Q.sort((a, b) => a.z - a.y * .4 - b.z + b.y * .4); return { x: r() * AX, y: -r() * 1.9 - s * .20, z: r() * AZ, s, Q, k: r() }; });
    for (let i = 0; i < 560; i++) this.L.push({ x: r() * AX, y: -2.5 - r() * 1.5, z: r() * AZ, s: 5, k: r(), manto: 1, Q: [bola(5, 0, 0, 0, r.range(.85, 1.25))] });
    // espuma: cada copo nace en la proa, se abre hacia un costado y se queda atrás
    this.E = Array.from({ length: 96 }, (_, i) => ({ f: r(), v: r.range(.20, .34), l: i & 1 ? 1 : -1, a: r(), r: r.range(.13, .30), h: r(), g: r() * TAU, b: r() < .5 }));
  }
  // VX, VZ: por dónde se van las nubes (metros por segundo)
  mar(eye, at, V, sund, k = 1) {
    const gl = this.G.gl, T = this.t, B = this.B, fx = this.G.fx; B.n = 0; fx.basis(); const X = fx.X, Y = fx.Y, D = v3.norm(v3.sub(at, eye)), L = [];
    for (const n of this.L) { const x = mod(n.x + V[0] * T, AX) - AX / 2, z = mod(n.z + V[2] * T, AZ) - AZ + 30, dx = x - eye[0], dz = z - eye[2], q = Math.hypot(dx, dz), f = dx * D[0] + dz * D[2]; if (f < -n.s * 1.2 || f < q * .42 - n.s * 1.6) continue; n.X = x; n.Z = z; n.q = q; L.push(n); } L.sort((a, b) => (b.manto || 0) - (a.manto || 0) || b.q - a.q);
    for (const n of L) { const y = this.y + n.y + sin(T * .5 + n.k * 9) * .25 - (n.q < 14 ? (14 - n.q) * .10 : 0), al = smooth(0, n.s * .9, n.q - 2) * (n.manto ? .95 : .97) * k; if (al <= .01) continue; for (const p of n.Q) { const e = n.manto ? 0 : smooth(-.05, .72, p.h), so = clamp(.5 + (p.x * sund[0] + p.z * sund[2]) / n.s * .55), c = n.manto ? n.c ||= mixc([.36, .30, .62], [.56, .38, .66], n.k) : mixc(mixc([.46, .38, .72], [.74, .48, .66], so), mixc([1.04, .74, .80], [1.66, 1.16, .84], so), e); this.copo([n.X + p.x, y + p.y, n.Z + p.z], p.r, p.g, X, Y, c, al, p.f); } }
    gl.quads(B, 5, { blando: 1.1 });
  }
  copo(p, r, g, X, Y, c, al, f, l = TILE.polvo) { const cs = cos(g) * r, sn = sin(g) * r, P = (i, j) => { const a = i * cs - j * sn, b = i * sn + j * cs; return [p[0] + X[0] * a + Y[0] * b, p[1] + X[1] * a + Y[1] * b, p[2] + X[2] * a + Y[2] * b]; }; this.B.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), c, al, l, f ? [0, 0, 1, 1] : [1, 0, 0, 1]); }
  // P: de medidas de la cama a mundo. fuerza: 1 navegando, más si se lanza
  espuma(P, eye, fuerza = 1) {
    const T = this.t, fx = this.G.fx, X = fx.X, Y = fx.Y, L = []; this.B.n = 0;
    for (const e of this.E) { const u = (e.f + T * e.v) % 1, a = e.a, w = .10 + a * .72, x = e.l * lerp(w, .98 + a * .30 + e.h * .25, smooth(0, .42, u)) , z = lerp(1.44 + (1 - w) * .06, -1.75, u ** 1.35), y = .10 + (.10 + .20 * e.h + .16 * a) * sin(Math.min(1, u * 2.3) * PI) * (1 - u * .3) * fuerza - u * .30 + .03 * sin(T * 3 + e.g), r = e.r * (.55 + .95 * smooth(0, .35, u)) * (1 - .35 * smooth(.6, 1, u)); const p = P(x, y, z); L.push({ p, r, e, u, d: v3.dist(p, eye) }); }
    L.sort((a, b) => b.d - a.d); for (const { p, r, e, u } of L) { const h = e.h, al = smooth(0, .10, u) * (1 - smooth(.72, 1, u)) * .96, so = clamp(.55 - e.l * .35 + (h - .5) * .4), c = mixc(mixc([.62, .50, .80], [.98, .68, .78], h), mixc([1.12, .84, .90], [1.74, 1.28, .96], h), so); this.copo(p, r, e.g + T * .25 * e.l, X, Y, c, al, e.b); }
    this.G.gl.quads(this.B, 5, { blando: .22 });
  }
}
void PI; void abs;

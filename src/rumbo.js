// El camino a pie de un sitio a otro. Una rejilla de dos metros que se mide según hace falta y a ratitos:
// pensarlo cuesta, así que se piensa mientras Gavi otea.
import { v3, abs, clamp } from './math.js';
const P = 2, D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export class Rumbo {
  // sube: lo que se alcanza de un salto · cerca: a qué distancia se da por llegado
  constructor(col, a, b, { sube = 2.2, cerca = 3, tope = 9000 } = {}) {
    this.col = col; this.a = a.slice(0, 3); this.b = b.slice(0, 3); this.sube = sube; this.cerca = cerca; this.tope = tope; this.V = new Map(); this.H = []; this.n = 0; this.fin = false; this.ok = null; const f = col.floor(a[0], a[1] + .5, a[2], .5, 30), w = col.waterAt(a[0], a[2]), sw = w > -1e8 && (!f || f.y < w - .9) && w < a[1] + 2 ? 1 : 0, s = { i: 0, j: 0, x: a[0], y: sw ? w - .1 : f ? f.y : a[1], z: a[2], g: 0, de: null, sw }; s.h = this.resta(s); s.f = s.h; this.mejor = s; this.V.set(this.llave(s), s); this.mete(s);
  }
  llave(n) { return (n.i + 400) * 80000 + (n.j + 400) * 100 + Math.round(n.y / 1.6) + 40; }
  resta(n) { return Math.hypot(n.x - this.b[0], n.z - this.b[2]) + abs(n.y - this.b[1]) * .8; }
  mete(n) { const H = this.H; let i = H.push(n) - 1; while (i > 0) { const p = i - 1 >> 1; if (H[p].f <= n.f) break; H[i] = H[p]; i = p; } H[i] = n; }
  saca() { const H = this.H, r = H[0], n = H.pop(); if (H.length) { let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1].f < H[c].f) c++; if (H[c].f >= n.f) break; H[i] = H[c]; i = c; } H[i] = n; } return r; }
  // avanza lo que quepa en esos milisegundos; true cuando ya hay respuesta
  paso(ms = 2.5) {
    const t = performance.now(); while (!this.fin) { if (!this.H.length || this.n >= this.tope) { this.fin = true; break; } const n = this.saca(); if (n.ce) continue; n.ce = 1; this.n++; if (n.h < this.mejor.h) this.mejor = n; if (Math.hypot(n.x - this.b[0], n.z - this.b[2]) < this.cerca && abs(n.y - this.b[1]) < 3.4) { this.ok = n; this.fin = true; break; } this.abre(n); if ((this.n & 3) === 0 && performance.now() - t > ms) return false; } return true;
  }
  abre(n) {
    for (const [di, dj, l] of D8) if (!this.va(n, di, dj, l, 1) && !n.sw) { if (!this.va(n, di * 2, dj * 2, l * 2, 2) && l === 1) this.va(n, di * 3, dj * 3, 3, 3); } // al borde de un hueco se prueba a saltarlo
  }
  // un paso (o un brinco de s casillas). Falso si ahí no hay dónde pisar cerca de esta altura
  va(n, di, dj, l, s) {
    const col = this.col, i = n.i + di, j = n.j + dj, x = this.a[0] + i * P, z = this.a[2] + j * P, f = col.floor(x, n.y, z, n.sw ? 1.4 : s > 1 ? this.sube * .7 : this.sube, 40), w = col.waterAt(x, z); let y, sw = 0; if (w > -1e8 && (!f || f.y < w - .9) && w < n.y + this.sube) { y = w - .1; sw = 1; } else { if (!f) return false; if (f.n[1] < .6) return true; y = f.y; } const dy = y - n.y, hondo = dy < -2.4; if (s > 1 && (sw || hondo)) return false;
    const q = { i, j, x, y, z, sw }, k = this.llave(q), v = this.V.get(k); if (v?.ce) return !hondo; const g = n.g + P * l * (sw ? 1.8 : 1) + (dy > .7 ? 2 + dy * 1.3 : 0) + (dy < -1.6 ? -dy * .3 : 0) + (s > 1 ? 1.5 + s : 0); if (v && v.g <= g) return !hondo; const yo = Math.max(n.y, y) + .8, L = P * l; if (col.ray([n.x, yo, n.z], [(x - n.x) / L, 0, (z - n.z) / L], L)) return true;
    q.g = g; q.de = n; q.h = this.resta(q); q.f = g + q.h * 1.2; this.V.set(k, q); this.mete(q); return !hondo;
  }
  // de nodos a paseo: se liman las esquinas y se aparta de las paredes
  camino() {
    const L = [], col = this.col; for (let n = this.ok || this.mejor; n; n = n.de) L.push([n.x, n.y, n.z]); L.reverse(); if (this.ok) L.push(this.b.slice()); for (let k = 0; k < 3; k++) for (let i = 1; i < L.length - 1; i++) { const a = L[i - 1], b = L[i], c = L[i + 1]; if (abs(a[1] - b[1]) > .9 || abs(c[1] - b[1]) > .9) continue; b[0] = (a[0] + 2 * b[0] + c[0]) / 4; b[2] = (a[2] + 2 * b[2] + c[2]) / 4; }
    let s = 0; return new Paseo(col, L.map((p, i) => { if (i && i < L.length - 1) { const q = [p[0], p[1] + .9, p[2]]; col.push(q, .7); p = [q[0], p[1], q[2]]; } if (i) s += Math.hypot(p[0] - L[i - 1][0], p[2] - L[i - 1][2]); L[i] = p; return [...p, s]; }));
  }
}
export class Paseo {
  constructor(col, Q) { this.col = col; this.Q = Q; this.l = this.la = Q[Q.length - 1][3]; }
  // lo que no se anda, sino que se trepa: de punto en punto, tal cual
  trepa(V) { for (const p of V) { const u = this.Q[this.Q.length - 1]; this.l = u[3] + Math.max(.6, Math.hypot(p[0] - u[0], p[2] - u[2])); this.Q.push([...p, this.l]); } return this; }
  // el punto a s metros de la salida, posado en el suelo o en el agua
  en(s) { const Q = this.Q; let i = 1; while (i < Q.length - 1 && Q[i][3] < s) i++; const a = Q[Math.max(0, i - 1)], b = Q[i] || a, k = clamp((s - a[3]) / (b[3] - a[3] || 1)), p = v3.lerp(a, b, k), f = this.col.floor(p[0], Math.max(a[1], b[1]), p[2], .9, 9), w = this.col.waterAt(p[0], p[2]); if (w > -1e8 && (!f || f.y < w - .2) && w < p[1] + 1.5) return [p[0], w, p[2], 1]; return [p[0], f ? f.y : p[1], p[2], 0]; }
  // por dónde va quien ande por p: metros recorridos y lo que se ha separado
  junto(p) { let b = 0, bd = 1e9; const Q = this.Q; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], c = Q[i], x = c[0] - a[0], z = c[2] - a[2], l = x * x + z * z || 1, k = clamp(((p[0] - a[0]) * x + (p[2] - a[2]) * z) / l), d = Math.hypot(a[0] + x * k - p[0], a[2] + z * k - p[2]) + abs(a[1] + (c[1] - a[1]) * k - p[1]) * .4; if (d < bd) { bd = d; b = a[3] + (c[3] - a[3]) * k; } } return [b, bd]; }
}

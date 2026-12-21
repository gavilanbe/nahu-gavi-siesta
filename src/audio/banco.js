// El paquete de sonido ya abierto: decodifica muestras a demanda y las reparte por nota.
import { decode } from './codec.js'; import { GEN, gen, SR } from './synth.js'; const db = g => 10 ** (g / 20);
export class Banco {
  constructor(pk) { this.m = pk.meta; this.d = pk.d; this.c = new Map(); this.I = new Map(); this.P = new Map(); this.R = new Map(); }
  // [hz, desde, muestras, dB, bucleA, bucleB, raíz]
  buf(r) { let b = this.c.get(r); if (!b) { const x = decode(this.d, r[1], r[2]); b = new AudioBuffer({ length: x.length, sampleRate: r[0], numberOfChannels: 1 }); b.copyToChannel(x, 0); this.c.set(r, b); } return b; }
  num(k) { return GEN[k] ? GEN[k].r.length : this.m.inst[k]?.length || 0; }
  // una muestra (de fichero o calculada) lista para sonar
  one(k, i) { let c = this.P.get(k); if (!c) this.P.set(k, c = []); if (c[i]) return c[i]; if (GEN[k]) { const m = GEN[k].r[i], q = gen(k, m), b = new AudioBuffer({ length: q.x.length, sampleRate: SR, numberOfChannels: 1 }); b.copyToChannel(q.x, 0); return c[i] = { root: m, b, g: db(this.m.sg[k][m]), A: q.a !== undefined ? q.a / SR : 0, B: q.b !== undefined ? q.b / SR : 0 }; } const r = this.m.inst[k][i]; return c[i] = { root: r[6], b: this.buf(r), g: db(r[3]), A: r[4] ? r[4] / r[0] : 0, B: r[5] ? r[5] / r[0] : 0 }; }
  zones(k) { let z = this.I.get(k); if (z) return z; const n = this.num(k); if (!n) return null; for (let i = 0; i < n; i++) this.one(k, i); z = this.P.get(k); this.I.set(k, z); return z; }
  pick(k, m) { const z = this.zones(k); if (!z) return null; let b = z[0], d = 1e9; for (let i = 0; i < z.length; i++) { const e = m - z[i].root, q = e < 0 ? -e * 1.05 : e; if (q < d) { d = q; b = z[i]; } } return b; }
  // un rasgueo entero en una sola muestra: suma las cuerdas con su retraso, y se guarda por acorde y sentido
  rasga(k, ms, up, str) { const key = k + ms.join() + (up ? 'u' : 'd'); let q = this.R.get(key); if (q) return q; if (this.R.size > 140) this.R.clear(); let N = 0; const V = ms.map((m, i) => { const z = this.pick(k, m), x = z.b.getChannelData(0), r = 2 ** ((m - z.root) / 12) * (1 + ((i * 7 + m * 3) % 5 - 2) * .0006) * z.b.sampleRate / SR, o = Math.round((i * str + ((m * 5 + i) % 4) * .0011) * SR), n = Math.min(Math.floor((x.length - 2) / r), SR * 1.5 | 0); N = Math.max(N, o + n); return [x, r, o, n, z.g * (up ? 1 - i * .08 : .84 + i * .05)]; }); const y = new Float32Array(N); for (const [x, r, o, n, g] of V) for (let i = 0; i < n; i++) { const p = i * r, j = p | 0; y[o + i] += g * (x[j] + (x[j + 1] - x[j]) * (p - j)); } const F = SR * .12 | 0; for (let i = 0; i < F; i++) y[N - 1 - i] *= i / F; const b = new AudioBuffer({ length: N, sampleRate: SR, numberOfChannels: 1 }); b.copyToChannel(y, 0); this.R.set(key, q = b); return q; }
  perc(k) { const r = this.m.perc[k]; if (!r) return null; r.z ||= { b: this.buf(r), g: db(r[3]) }; return r.z; }
  // prepara instrumentos a ratitos, sin comerse un fotograma
  async warm(ks, slice = 12) { let t = performance.now(); for (const k of ks) { if (this.I.has(k)) continue; for (let i = 0, n = this.num(k); i < n; i++) { this.one(k, i); if (performance.now() - t > slice) { await new Promise(r => setTimeout(r)); t = performance.now(); } } this.zones(k); } }
}

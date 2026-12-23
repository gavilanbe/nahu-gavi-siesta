// Las plumas de señalar: una timonera de Gavi, de fieltro, con tres franjas y el cañón envuelto en hilo.
import { Model } from '../sdf.mjs'; import { v3, PI, clamp, lerp, hex, mixc, smooth } from '../../src/math.js';
const { sin, cos, abs, max, min } = Math, M = f => (f.model = 1, f);
export const pluma = M(() => {
  const m = new Model('pluma', { root: [null, 0, 0, 0] }); m.info = { tri: .8, h: 1 }; const eje = v => [.10 * sin(v * 1.5) * v, v, -.05 * sin(v * PI)], CR = hex('#fff4dc'), AZ = hex('#4f7fd0'), OS = hex('#2f5196'), W = v => (.045 + .135 * sin(clamp((v - .16) / .84) ** .62 * PI) ** .75) * smooth(.15, .26, v) * (v > .97 ? .55 : 1);
  // dos mitades de barbas, abiertas en uve; un tajo a media altura, que alguna pelea llevará
  for (const s of [1, -1]) m.surf(3, 26, (u, v0) => { const v = lerp(.17, 1.02, v0), e = eje(min(1, v)), w = W(v) * (s > 0 ? 1 : .82), tajo = s > 0 ? smooth(.045, 0, abs(v - .56)) * .75 : smooth(.035, 0, abs(v - .73)) * .55, a = u * w * (1 - tajo * u), y = e[1] + u * .055 * (1 - .4 * v), b = smooth(.02, .05, abs(((v + u * .05) * 5.2 + .10) % 1 - .5) - .26), c = mixc(mixc(v > .88 ? AZ : CR, AZ, b * (v < .88 ? 1 : 0)), OS, u > .9 ? .35 : 0); return { p: [e[0] + s * a, y, e[2] + a * a * 1.7 + a * .22], n: v3.norm([s * .35, .1, 1]), uv: [u * .8, v * 3], c }; }, { l: 'barbas', ds: true });
  m.tube([.0, .10, .25, .5, .8, .99].map(v => { const e = eje(v); return [e[0], e[1], e[2] + .004]; }), [.012, .020, .021, .016, .010, .003], { seg: 6, c: t => mixc(hex('#fffaf0'), hex('#e8d8b8'), t), caps: true });
  // el hilo
  for (let i = 0; i < 4; i++) { const v = .115 + i * .024, e = eje(v); m.tube(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * PI * 2; return [e[0] + cos(a) * .027, e[1] + sin(a) * .006, e[2] + sin(a) * .027]; }), Array(9).fill(.011), { seg: 5, l: 'rope', uv: [1, 3], c: i & 1 ? '#ffb040' : '#f0564a', caps: false }); } return m; });

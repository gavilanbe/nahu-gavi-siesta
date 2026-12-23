// La zeta que se escapa al roncar: rechoncha, de fieltro crudo y con un pespunte. No se confunde con las que se cogen, que son moradas y giran. Mide 1 de alto
import { Model, cap, U } from '../sdf.mjs'; import { lerp, smooth, mixc } from '../../src/math.js';
const M = f => (f.model = 1, f), { abs } = Math;
export const ronquido = M(() => {
  const m = new Model('ronquido', { root: [null, 0, 0, 0] }); m.info = { tri: 1.5 }; m.range = .5; m.aos = 3; const g = 1.25, q = p => [p[0], p[1], p[2] * g], f0 = U(.075, cap([-.29, .365, 0], [.29, .365, 0], .135), cap([-.31, -.365, 0], [.31, -.365, 0], .135), cap([.27, .30, 0], [-.27, -.30, 0], .112)), f = (x, y, z) => f0(x, y, z * g) / g; void q;
  m.sdf({ body: [[f, 0]], cell: .062, tris: 420, lo: [-.5, -.56, -.2], hi: [.5, .56, .2], paint: [{ c: (x, y, z, n) => mixc([.80, .70, .98], [1.0, .965, .90], smooth(-.75, .35, n[1] * .55 + abs(n[2]) * .75 - .25)), l: 'fieltro', tri: 1 }] });
  // el pespunte, por las dos caras
  const P = [[-.27, .375], [-.14, .375], [0, .375], [.14, .375], [.25, .355], [.17, .19], [.085, .095], [0, 0], [-.085, -.095], [-.17, -.19], [-.25, -.355], [-.12, -.375], [.02, -.375], [.16, -.375], [.29, -.375]];
  for (const s of [1, -1]) P.forEach(([x, y], i) => { const [a, b] = P[Math.min(i + 1, P.length - 1)], [c, d] = P[Math.max(i - 1, 0)], an = Math.atan2(b - d, a - c), l = .040, z = i > 4 && i < 10 ? .094 : .112; m.tube([[x - Math.cos(an) * l, y - Math.sin(an) * l, z * s], [x + Math.cos(an) * l, y + Math.sin(an) * l, z * s]], [.013, .013], { seg: 4, c: '#8f6fd6', caps: false }); });
  return m;
});

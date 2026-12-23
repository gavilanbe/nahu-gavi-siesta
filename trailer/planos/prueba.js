import { U, v3, sin, cos, PI, lerp, clamp, sua, suma, mano } from './util.js';
export default {
  prueba: { lvl: 'modorra', m: 'inicio', T: 3, sabe: null, in: t => ({ y: 1, jump: t > 1.2 && t < 1.5 }), cam: (t, G) => { const p = G.pl.p, y = G.pl.yaw; return { eye: [p[0] + sin(y + 2.2) * 4, p[1] + 1.2, p[2] + cos(y + 2.2) * 4], at: [p[0], p[1] + 1.3, p[2]], fov: .8 }; } },
};

// Lo mínimo que comparte todo lo que hay en un mundo
import { abs } from '../math.js';
export const near = (e, r, h = 1.6) => { const p = e.G.pl.p; return Math.hypot(p[0] - e.p[0], p[2] - e.p[2]) < r && abs(p[1] + .7 - e.p[1]) < h; };
export class Ent { constructor(p, o = {}) { this.p = p.slice(0, 3); this.t = Math.random() * 9; this.o = o; if (globalThis.__AUTO) for (const k in o) if (typeof this[k] === 'function' && typeof o[k] !== 'function' && k !== 'yaw') console.warn('OPCION PISA METODO', this.constructor.name, k); Object.assign(this, o); }
  // cuando algo cae cerca con fuerza, todo da un bote
  bota(f) { if (this.b?.kick) this.b.kick(-3.4 * f); else this.a?.sq?.kick(5 * f); } shadow(fx) { if (this.sr) fx.shadow(this.p, this.sr, this.sa ?? .45); } }

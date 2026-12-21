// Un nivel cargado: malla horneada, colisión, agua, marcas, y todo lo que vive dentro.
import { unpack } from './pack.js'; import { Collider } from './collide.js'; import { Sky } from './sky.js'; import { ENV } from './env.js'; import { v3, lerp, clamp, m4 } from './math.js';
export const LEVELS = {}; // nombre → {setup(L), …}
export class World {
  constructor(G, name) { this.G = G; this.name = name; this.def = LEVELS[name] || {}; this.ents = []; this.t = 0; this.env = structuredClone(ENV[name] || ENV.modorra); this.nz = 0; this.items = {}; }
  async load() { const G = this.G, P = this.P = await unpack('/cooked/' + this.name + '.bin'); this.meta = P.meta; this.marks = P.meta.marks || {}; this.lists = P.meta.lists || {}; this.extra = P.meta.extra || {}; this.mesh = G.gl.mesh(P.vb, P.ib, P.meta.groups); this.col = new Collider(P.col, P.colT); this.wat = {}; for (const w of P.meta.water || []) { const q = this.col.addWater(w.P || w.pts, w.y); if (w.part) this.wat[w.part] = q; } this.sky = new Sky(G.gl, this.env.sky || {}); return this; }
  free() { this.G.gl.free(this.mesh); }
  add(e) { e.G = this.G; e.L = this; this.ents.push(e); e.init?.(); return e; }
  at(m) { const k = this.marks[m]; if (!k) throw new Error('marca ' + m + ' en ' + this.name); return [k[0], k[1], k[2]]; } yaw(m) { return this.marks[m][3] || 0; }
  ground(x, z, y = 60) { return this.col.floor(x, y, z, .5, 200)?.y ?? 0; }
  update(dt) { this.t += dt; for (const e of this.ents) if (!e.gone) e.update?.(dt); this.def.update?.(this, dt); if (this.ents.some(e => e.gone)) this.ents = this.ents.filter(e => !e.gone); }
  draw(gl) { gl.draw(this.mesh, null, {}, q => q.k <= 2 && !q.part); }
  drawAlpha(gl) { gl.draw(this.mesh, null, {}, q => q.k > 2 && !q.part); }
}

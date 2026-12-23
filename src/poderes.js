// Lo que se aprende por el camino. Cada movimiento tiene quien lo enseña y un sitio donde hace falta; antes de eso,
// si se intenta, se nota que falta algo. Aquí está la lista, la libreta de lo aprendido y el mando que pulsa solo.
import { sin, cos } from './math.js';
// teclas: filas de la etiqueta; '+' y {s} van sin parche
export const PODER = {
  aire: { t: 'Aleteo', l: 'feathers', k: '#9cc4f4', i: 'feather', ig: .5, c: [.24, .44, .78], uso: p => p.st === 'flap' || p.st === 'glide', teclas: n => [[n('jump'), { s: 'y' }, n('jump')], [{ s: 'sin soltar, planeas' }]] },
  tigre: { t: 'Salto del tigre', l: 'spots', k: '#ffb050', i: 'huella', c: [.80, .36, .10], uso: p => p.tig, teclas: n => [[n('low'), '+', n('jump')]] },
  galope: { t: 'Galope', l: 'plaid', k: '#e8a070', i: 'huella', ig: .3, c: [.52, .26, .12], uso: p => p.st === 'gallop' && p.t > .5, teclas: n => [[n('low'), { s: 'corriendo' }], [n('hit'), { s: 'al galope, saltas encima' }]] },
  pico: { t: 'Picado', l: 'stripes', k: '#ffd8d0', i: 'boton', c: [.66, .13, .20], uso: p => p.st === 'clavado' || p.st === 'drill', teclas: n => [[n('hit'), { s: 'en el aire' }]] },
  pipas: { t: 'Pipas', l: 'girasol', k: '#ffe070', i: 'seeds', c: [.80, .56, .08], uso: p => p.kick === 1, teclas: (n, G) => [[n('low'), '+', n('hit')], [{ s: G.in.pad ? 'apuntas con la palanca' : 'apuntas con el ratón' }]] },
  molinete: { t: 'Molinete', l: 'towel', k: '#a0f0e8', i: 'espiral', c: [.10, .48, .56], uso: p => p.st === 'molinete', teclas: n => [[n('hit'), { s: 'sin soltar' }]] },
};
// lo que no se aprende, pero también se cose en cinta
export const RECADO = { guia: { t: '¿Por dónde?', l: 'feathers', k: '#b8d4ff', i: 'feather', ig: .5, c: [.18, .34, .66], uso: p => p.G.guia.nq > 1, teclas: n => [[n('use'), { s: 'y Gavi señala' }]] } };
export const ORDEN = ['aire', 'tigre', 'galope', 'pico', 'pipas', 'molinete'];
// lo que dice Gavi cuando se intenta antes de tiempo: primero la queja, luego la pista
export const NO = {
  aire: [['gavi', '¡*Uf*! Yo peso doscientos gramos, Nahu. Haz *cuentas*.'], ['gavi', 'Esto tiene *truco*. Y don Pausa se lo sabe.']],
};
// lo que hace falta y no se tiene: se dice delante de la cosa, y se dice quién lo sabe
export const FALTA = {
  pico: [['gavi', 'Aquí hay que *caer* encima. Y tú caes *al lado*.'], ['gavi', 'Don *Pausa* lo hacía. Se quedó por la *huerta*.'], ['nahu', 'Si supiéramos caernos *bien*…']],
  pipas: [['gavi', 'Habría que tirarle algo. *Pequeño*. Y *salado*.'], ['gavi', 'Las del *sol* escupen de miedo. Allá en la huerta.']],
};
export const sabe = (G, k) => !!G.save.learned[k] || !!G.pl?.demo;
export const aprende = (G, k) => { G.save.learned[k] = 1; G.store(); };
export const todos = () => Object.fromEntries(ORDEN.map(k => [k, 1]));
// las partidas de antes de que hubiera que aprender: quien ya andaba por la huerta lo conserva todo
export const migra = (s, raw) => { if (raw.v >= 2) return s; const f = raw.flags || {}, L = s.learned = {}; s.v = 2; if (raw.open?.huerta || Object.keys(raw.siestas || {}).length > 3) Object.assign(L, todos()); else { if (f['lec.aire']) L.aire = 1; if (f['lec.tigre']) L.tigre = L.pico = 1; if (f['lec.galope']) L.galope = 1; if (f['lec.pipas']) L.pipas = 1; if (f['1.molinete']) L.molinete = 1; } return s; };
// dónde anda don Pausa: uno solo en todo el juego, y siempre donde hace falta lo siguiente que enseña
export const dondePausa = G => { const s = k => sabe(G, k); return !s('aire') ? ['modorra', 'aire'] : !s('tigre') ? ['modorra', 'tigre'] : !G.save.open.huerta ? ['modorra', 'cama'] : !s('galope') ? ['huerta', 'galope'] : !s('pico') ? ['huerta', 'pico'] : !s('molinete') ? ['cala', 'molinete'] : ['modorra', 'fin']; };
// un mando que pulsa solo: el dúo estrena el movimiento en mitad de una escena con la misma física que jugando
export class Ensayo {
  constructor() { this.b = {}; for (const n of ['jump', 'hit', 'low', 'use', 'center', 'pause', 'map']) this.b[n] = { on: false, t: 9, r: 9, held: 0 }; this.x = this.y = this.camx = this.camy = 0; this.w = { l: 0, x: 0, z: 0, a: 0 }; }
  mira(x, y) { this.x = x; this.y = y; return this; }
  on(a) { return this.b[a].on; } hit(a, w = .001) { const b = this.b[a]; if (b.t <= w) { b.t = 9; return true; } return false; } peek(a, w = .12) { return this.b[a].t <= w; }
  pulsa(a) { const b = this.b[a]; b.on = true; b.t = 0; b.held = 0; return this; } suelta(a) { this.b[a].on = false; return this; }
  anda(yaw, l = 1) { this.w = { l, x: sin(yaw) * l, z: cos(yaw) * l, a: yaw }; return this; } para() { this.w = { ...this.w, l: 0, x: 0, z: 0 }; return this; }
  paso(dt) { for (const k in this.b) { const b = this.b[k]; b.t += dt; if (b.on) b.held += dt; } }
}

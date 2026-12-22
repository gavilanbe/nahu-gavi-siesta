// Pausa, opciones y mandos: qué hay en cada página y cómo se recorre. Teclado, mando o ratón.
// Lo que se ve lo pone la vista: la mantita con la linterna (bajomanta.js) o la escalera de cojines (title.js).
import { clamp } from './math.js'; import { H } from './ui.js';
export class Menu {
  // vista: { zonas(), abre(p, lado), mueve(i, j), pon(i, v), elige(i) }, todo opcional
  constructor(G, page, o = {}) { this.G = G; this.vista = o.vista || null; this.pila = []; this.t = 0; this.arr = -1; this.abre(page); }
  abre(p, vuelve = 1) { const hay = this.p; if (hay && vuelve) this.pila.push([this.p, this.i]); this.p = typeof p === 'function' ? p(this) : p; this.i = this.p.i || 0; this.pt = 0; this.arr = -1; this.R = null; this.G.in.eat(); if (hay) this.vista?.abre?.(this.p, 1); }
  atras() { const q = this.pila.pop(); if (q) { [this.p, this.i] = q; this.pt = 0; this.arr = -1; this.R = null; this.G.snd.play('mueve', { v: .5, r: .8 }); this.G.in.eat(); this.vista?.abre?.(this.p, -1); } else if (this.p.esc) this.p.esc(); }
  mueve(j, v = .5) { if (j === this.i) return; const i = this.i; this.i = j; this.G.snd.play('mueve', { v, n: undefined, r: .94 + .06 * ((j * 3) % 4) }); this.vista?.mueve?.(j, i); }
  pon(i, v) { const q = this.p.items[i], a = q.get(); v = clamp(v, 0, q.n - 1); if (v === a) return; q.set(v); this.G.snd.play(q.txt ? 'ojal' : 'cremallera', { v: .6, r: q.txt ? 1 : .8 + v / q.n * .6 }); q.muestra?.(); this.vista?.pon?.(i, v, a); }
  update(dt) {
    this.t += dt; this.pt += dt; const G = this.G, I = G.in, L = this.p.items, n = L.length; if (this.pt < .10) return; if (I.nav.y && n > 1) { this.arr = -1; this.mueve((this.i - I.nav.y + n) % n); }
    const it = L[this.i]; if (it.set && I.nav.x) this.pon(this.i, it.get() + I.nav.x);
    this.R = this.vista?.zonas?.() || null; if (this.R && (I.pm || I.click || this.arr >= 0)) {
      const x = I.px * G.ui.W, y = I.py * H, val = j => { const r = this.R[j]; return Math.round(clamp((x - r[4]) / (r[5] - r[4] || 1)) * (L[j].n - 1)); };
      if (this.arr >= 0) { if (I.abajo) { this.pon(this.arr, val(this.arr)); return; } this.arr = -1; }
      const j = this.R.findIndex(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]); if (j >= 0) { this.mueve(j, .4); if (I.click) { const q = L[j]; if (q.set) { if (q.txt) this.pon(j, (q.get() + 1) % q.n); else { this.arr = I.abajo ? j : -1; this.pon(j, val(j)); } } else this.go(q); return; } }
    }
    if (I.hit('jump') || I.hit('use') || I.hit('hit')) { if (it.set && it.txt) this.pon(this.i, (it.get() + 1) % it.n); else if (it.go) this.go(it); } else if (I.hit('pause') || I.hit('low')) this.atras();
  }
  go(it) { this.G.snd.play('elige', { v: .7 }); this.G.in.eat(); this.vista?.elige?.(this.i); it.go(this); }
}
// ---- páginas
export const opciones = G => ({ id: 'opciones', t: 'Opciones', items: [
  { t: 'Imagen', n: 2, txt: ['alta', 'retro'], get: () => G.opt.retro ? 1 : 0, set: v => { G.opt.retro = v; G.applyOpt(); } },
  { t: 'Música', n: 9, id: 'musica', get: () => Math.round(G.opt.music * 8), set: v => { G.opt.music = v / 8; G.applyOpt(); } },
  { t: 'Efectos', n: 9, id: 'efectos', get: () => Math.round(G.opt.sfx * 8), set: v => { G.opt.sfx = v / 8; G.applyOpt(); }, muestra: () => G.snd.play('zas', { v: .7 }) },
  { t: 'Cámara', n: 7, id: 'camara', get: () => Math.round((G.opt.sens - .4) / .3), set: v => { G.opt.sens = .4 + v * .3; G.applyOpt(); } },
  { t: 'Eje vertical', n: 2, txt: ['normal', 'invertido'], get: () => +G.opt.inv, set: v => { G.opt.inv = !!v; G.applyOpt(); } },
  { t: 'Pantalla', n: 2, txt: ['ventana', 'completa'], get: () => +!!document.fullscreenElement, set: () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch?.(() => { }); } },
  { t: 'Volver', go: m => m.atras() }] });
// cada movimiento, con su tecla, su botón y su número en el teatro de sombras
const TECLA = [['Andar y mirar', ['W', 'A', 'S', 'D', { s: '+ ratón' }], [{ s: 'las dos palancas' }]], ['Saltar', ['Espacio'], ['A']], ['Planear', ['Espacio', { s: 'en el aire' }], ['A', { s: 'en el aire' }]], ['Zarpazo', ['J'], ['X']], ['Molinete', ['J', { s: 'sin soltar' }], ['X', { s: 'sin soltar' }]], ['Salto felino', ['J', { s: 'corriendo' }], ['X', { s: 'corriendo' }]], ['Picado', ['J', { s: 'en el aire' }], ['X', { s: 'en el aire' }]], ['Galopar', ['Mayús', { s: 'corriendo' }], ['LB', { s: 'corriendo' }]], ['Salto del tigre', ['Mayús', '+', 'Espacio'], ['LB', '+', 'A']], ['Pipas', ['Mayús', '+', 'J'], ['LB', '+', 'X']], ['Hablar', ['E'], ['B']]];
export const mandos = () => ({ id: 'mandos', t: 'Mandos', items: [...TECLA.map(([t, a, b], i) => ({ t, teclas: [a, b], demo: i, go: m => m.vista?.repite?.() })), { t: 'Volver', go: m => m.atras() }] });
export const pausa = G => ({ id: 'pausa', t: 'Cinco minutitos', items: [{ t: 'Seguir', go: () => G.sigue() }, { t: 'Opciones', go: m => m.abre(opciones(G)) }, { t: 'Mandos', go: m => m.abre(mandos(G)) }, ...(G.lvl.name !== 'modorra' ? [{ t: 'Volver a Modorra', go: () => G.vuelveA() }] : []), { t: 'Guardar y salir', go: () => G.aTitulo() }], esc: () => G.sigue() });
export const seguro = (G, si) => ({ id: 'seguro', t: '¿Empezar de cero?', items: [{ t: 'No', go: m => m.atras() }, { t: 'Sí', go: si }] });

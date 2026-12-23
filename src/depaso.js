// De paso: lo que se dicen andando, al pisar un sitio por primera vez. Una sola vez cada cosa, y nunca encima de otra.
import { abs } from './math.js'; import { apuro } from './guia.js';
const en = (x, z, r, y = -99) => p => Math.hypot(p[0] - x, p[2] - z) < r && p[1] > y;
const SITIOS = {
  modorra: [
    ['baba', en(25, -63, 10), [['nahu', '¡Una *cascada*!'], ['gavi', 'Es *baba*, Nahu.'], ['nahu', '…Está *templadita*.']]],
    ['corral', en(-14, 21, 6), [['nahu', 'Un corral con *cinco camitas*.'], ['gavi', 'Vacías. Hasta las *ovejas* se han desvelado.']], (G, L) => !L.sheepGot?.size],
    ['tejado', en(-10.8, 56.6, 6.5, 6.8), [['nahu', '¿Qué haces tú aquí arriba por las *noches*?'], ['gavi', 'Contaros los *ronquidos*.'], ['nahu', '¿Y cuántos *van*?'], ['gavi', 'Hoy, *ninguno*.']]],
  ],
  huerta: [
    ['col', en(10.8, 46.5, 6), [['nahu', '¿Eso son *almohadas*?'], ['gavi', '*Repollos*.'], ['nahu', '…Según el *sueño* que tengas.']]],
    ['granero', en(-54, -12, 5.5), [['nahu', 'Huele a *colchón*.'], ['gavi', 'Es un *granero*.'], ['nahu', 'Lo que yo *decía*.']]],
    ['borde', p => abs(p[0]) > 62 && p[1] < 6, [['nahu', '¿Y si nos caemos de la *cama*?'], ['gavi', 'Pues como cualquier *lunes*.']]],
    ['almohada', p => p[2] < -52 && abs(p[0]) > 22 && abs(p[0]) < 60 && p[1] > 8, [['nahu', '¿Cuál es mi *lado*?'], ['gavi', 'El del *suelo*.']]],
  ],
  cala: [
    ['bar', en(26, 46, 8.5), [['nahu', '¿Estará *abierto*?'], ['gavi', 'Abren a las *cinco*.'], ['nahu', '…*Vaya*.']]],
    ['fondo', (p, L) => L.marea?.baja && !L.dentro && p[1] < -5.5 && Math.hypot(p[0] - 5, p[2] + 22) < 22, [['nahu', 'Andamos por el fondo del *mar*.'], ['gavi', 'De la *bañera*.'], ['nahu', 'Déjame *soñar*.']]],
    ['alfombrilla', p => p[1] > 16 && p[1] < 19 && Math.hypot(p[0], p[2]) > 78, [['nahu', '¿Y al otro *lado* qué hay?'], ['gavi', 'La *alfombrilla*.']]],
    ['grifo', en(0, -65, 9, 27), [['gavi', 'No mires *abajo*.'], ['nahu', 'Ya he *mirado*.']]],
  ],
};
export class DePaso {
  constructor(G) { this.G = G; this.t = 8; this.cola = []; this.p = 0; }
  update(dt) {
    const G = this.G, L = G.lvl, pl = G.pl; if (!L || G.mode !== 'play') { this.cola.length = 0; this.t = Math.max(this.t, 4); return; }
    if (G.bk || G.ui.bub) { this.p = .16; if (!this.cola.length) this.t = Math.max(this.t, 6); return; } if (this.cola.length) { if ((this.p -= dt) > 0) return; const [w, t] = this.cola.shift(); G.bark(w, t, .75); return; }
    if ((this.t -= dt) > 0 || pl.dream > 0 || !(pl.st === 'ground' && pl.ground || pl.st === 'swim') || G.guia.st || apuro(L) !== null) return;
    for (const [k, f, di, si] of SITIOS[L.name] || []) { const id = 'dp.' + k; if (G.save.flags[id] || !f(pl.p, L) || si && !si(G, L)) continue; if (L.ents.some(e => e.foe === true && !e.gone && !e.off && !e.dead && Math.hypot(e.p[0] - pl.p[0], e.p[2] - pl.p[2]) < 8)) return; G.flag(id, 1); this.cola = di.slice(); this.p = .1; this.t = 16; return; }
  }
}

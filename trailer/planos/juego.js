// Las escenas del propio juego, con sus cámaras: para elegir trozos. Un pulsador automático pasa los diálogos.
import { U } from './util.js'; void U;
const pasa = (c = 1.7) => t => ({ use: t > 0 && t % c < .08 });
const llega = (lvl, T = 14) => ({ lvl, m: 'inicio', T, ui: 0, antes: 0, virgen: 1, sabe: {}, in: () => ({}) });
export default {
  j_intro: { lvl: 'modorra', m: 'hamaca', T: 100, ui: 1, antes: 0, virgen: 1, sabe: {}, pre: async G => { G.cuenta = async (id, s, f) => { await f?.(); }; G.nueva(); }, in: pasa(1.9) },
  j_libro: { lvl: 'modorra', m: 'hamaca', T: 50, ui: 1, antes: 0, virgen: 1, sabe: {}, pre: async G => { G.nueva(); }, in: pasa(3.2) },
  // la introducción sin letreros, para el primer acto
  a_intro: { lvl: 'modorra', m: 'hamaca', T: 84, ui: 0, antes: 0, virgen: 1, sabe: {}, sem: 5, pre: async G => { G.cuenta = async (id, s, f) => { await f?.(); }; G.nueva(); }, in: pasa(1.9) },
  l_huerta: llega('huerta'), l_cala: llega('cala'), l_faro: llega('faro'),
};

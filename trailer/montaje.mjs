// El montaje. Una sola fuente para imagen y sonido: cada corte sale de una toma (o de un vídeo), y las voces y la música se cuelgan de los cortes.
//   node trailer/montaje.mjs            → trailer/montaje.json, con los tiempos ya resueltos
import fs from 'node:fs'; import path from 'node:path';
const F = 60, q = x => Math.round(x * F) / F, C = [], V = [], M = [], S = [], B = 1.533; let t = 0;
const corte = (n, toma, de, dur, o = {}) => { const c = { n, toma, de, dur: q(dur), t: q(t), ...o }; C.push(c); t = q(t + c.dur); return c; }, hasta = (n, toma, de, fin, o) => corte(n, toma, de, fin - t, o), T = n => { const c = C.find(c => c.n === n); if (!c) throw new Error(n); return c.t; };
// voz: fichero, dónde empieza, y qué trozo [a, b]
const voz = (f, en, a = 0, b = null, o = {}) => V.push({ f: `voz2/${f}.wav`, t: en, a, b, ...o });

// ===== 0 · el estudio
corte('estudio', null, 0, 5.2, { video: 'sting' });
// ===== 1 · el cuento (en formato de cine; cuenta alguien que se muere de sueño)
const L = { ui: 'lid' };
corte('valle', 'a_intro', 1.02, 5.75, { ...L, abre: 1.35 }); voz('bosco_n01', T('valle') + .45);
corte('vecina', 'a_intro', 15.45, 1.1, L); voz('bosco_n02', T('vecina') - .02, 2.73, 4.98);
corte('abuelo', 'a_intro', 17.06, 1.6, L);
corte('hamaca', 'a_intro', 9.3, 1.0, L); voz('b_n03', T('hamaca') + .02, 0, .95, { g: 2.5 });
corte('buho', 'a_intro', 19.25, 1.55, L); voz('b_n03', T('buho') + .02, 1.72);
corte('pizarra', 'a_intro', 23.0, 3.9, L); voz('bosco_n04', T('pizarra') - .04);
corte('acecho', 'a_intro', 35.35, 1.95, L); voz('bosco_n05', T('acecho') + .02, 0, 1.98);
corte('golpe', 'a_intro', 43.72, .98, { ...L, sub: 12 });
corte('sol', 'a_intro', 50.0, .62, L);
corte('sorbona', 'a_intro', 54.75, .95, L); voz('b_n06', T('sorbona') - .15);
corte('tiron', 'a_intro', 60.02, 1.0, L);
corte('ojos', 'a_intro', 57.78, 1.15, L);
corte('saco', 'a_intro', 65.85, 1.75, { ...L, sub: 12 }); voz('b_n07b', T('saco') + .1, 0, 10.05, { sale: .5 });
corte('bostezo', 'n_bostezo', 0, 4.95, L);
corte('gavilan', 'n_gavilan', .15, 3.3, { ui: 'globo' });
corte('despierta', 'n_despierta', .15, 6.65, { ui: 'globo', bandas: B, sub: 12 }); const BOF = T('despierta') + 4.40; voz('b_n09b', BOF + .22, 0, 2.1);
corte('dos', 'n_dos', 0, 3.30, { ui: 'globo', bandas: B }); voz('b_n09b', T('dos') + .05, 2.12);
// H0: el primer golpe de la charanga, y Gavi que revienta las bandas. Cada compás son 1,6 s; k(n) es la negra n
const H0 = q(T('dos') + 3.30 + 1.72); voz('b_n10b', H0 - 1.78);
const k = n => H0 + n * .4 - .03, A = { ui: 0 }, X4 = 16; // cuatro compases de más, repetidos dentro de la pieza, para que la voz respire
hasta('bandas', 'n_bandas', 0, k(1.25), { ui: 'globo', sub: 20 });
// ===== 2 · lo bueno
M.push({ f: 'musica/n_charanga.wav', t: H0 - .226, a: 0, b: 28.95, bus: 'charanga', bis: [.226 + 12.8, .226 + 19.2] });
hasta('tigre', 'p_tigre', .366, k(4), A);
hasta('corre1', 'c_modorra', .5, k(5.5), A); hasta('corre2', 'c_huerta', 1.1, k(7), A); hasta('corre3', 'c_cala', 1.7, k(8), A);
hasta('cama', 'g_huerta', .12, k(16), A); voz('bosco_n11', k(8) + .02, 0, 1.46); voz('bosco_n11', k(8) + 1.40, 1.62);
hasta('molinete', 'p_molinete', .446, k(20), { ...A, zoom: [1, .92] });
hasta('banera', 'g_cala', 0, k(23), A); voz('bosco_n12', k(20) + .02);
hasta('tapon', 'g_tapon', .3, k(26), A);
hasta('picado', 'p_picado', .06, k(28), { ...A, sub: 12 });
hasta('boca', 'g_boca2', 0, k(35), A); voz('bosco_n13', k(28) + .02);
hasta('abierta', 'n_abierta', .02, k(40), { ui: 'globo' });
hasta('faro', 'g_faro', .5, k(44), A); hasta('sube', 'r_sube', .1, k(46), A);
hasta('felino', 'p_felino', .39, k(48), { ...A, vel: [[0, 1.25]] });
hasta('planeo', 'p_planeo', .6, k(53), A); voz('bosco_n14', k(48) + .04);
hasta('aleteo', 'p_aleteo', .3, k(60), A);
hasta('combo', 'p_combo', .016, k(63.5), { ...A, vel: [[0, .86]] }); voz('bosco_n15', k(59.4), 0, 2.52);
hasta('pipas', 'p_pipas', .206, k(66), { ui: 1, zoom: [.80, .74], sub: 14 });
hasta('reloj', 'e_reloj', 0, k(69), A); voz('bosco_n15', k(66) - .02, 2.58, 3.62);
hasta('trompa', 'e_trompa', .286, k(71.5), A); voz('bosco_n15', k(69) - .02, 3.64, 4.50);
hasta('moka', 'e_moka', -.05, k(73.5), { ...A, sub: 14 }); voz('bosco_n15', k(71.5) - .02, 4.52);
hasta('tenor', 'j_tenor', .45, k(77.5), A); voz('b_n16b', k(73.5) + .04, 0, 1.4);
const SEC = H0 - .226 + 28.02 + X4 * .4; hasta('octavio', 'j_octavio', 0, SEC + .10, { ...A, golpea: SEC - k(77.5), zoom: [1, .80], sub: 12 }); voz('b_n16b', k(77.5) + .06, 1.56);
// silencio. Se ha quedado dormido de pie
corte('dormido', 'g_dormido', 0, 4.9 + .27, { ui: 'globo', sub: 12 }); voz('bosco_n17', T('dormido') + 1.05); const DES = T('dormido') + 4.9; M.push({ f: 'musica/n_charanga.wav', t: DES - 30.816, a: 30.74, b: 39.2, bus: 'charanga' });
S.push({ f: 'voz2/s_grillo.wav', t: T('dormido') + .25, a: 0, b: 4.4, g: -13 });
const F0 = DES + .269, f = n => F0 + n * .4 - .03;
hasta('fiesta', 'r_fiesta', 2.28, f(2), A); hasta('carrera', 'r_carrera', 2.2, f(4), A); hasta('ovejas', 'r_ovejas', 1.396, f(6), A); hasta('calcetines', 'r_calcetines', 4.906, f(8), { ...A, vel: [[0, 1.0256]] });
hasta('siesta', 'r_siesta', .62, f(12), A); hasta('nubes', 'r_nubes', .1, f(14), A); hasta('aspira', 'j_ojeriza', -.03, f(16), A);
hasta('azotea', 'r_azotea', .16, f(20), A);
corte('final', 'n_final', 0, 7.64, { ui: 'globo' }); voz('b_n18b', T('final') + 4.8 - .16 - 4.94, 0, 5.66);
// ===== 3 · el título, y alguien que no aprende
corte('titulo', 't_titulo', .75, 8.3, { ui: 'lid', abre: 2.6, cierra: [7.45, 1.6] }); M.push({ f: '../../raw/audio/render/titulo_x.wav', t: T('titulo') + 1.55, a: 0, b: 7.6, bus: 'titulo', sale: 1.2 });
corte('otra', 'n_otra', .1, 3.5, { ui: 'globo' }); corte('negro', null, 0, .5, { video: 'negro' });
const R = { fps: F, dur: q(t), H0, BOF, DES, F0, SEC, bandas: [T('valle'), T('bandas')], cortes: C, voz: V.map(v => ({ ...v, t: +v.t.toFixed(4) })), musica: M, sfx: S }; fs.writeFileSync(path.join(import.meta.dirname, 'montaje.json'), JSON.stringify(R, null, 1));
if (process.argv[1] === import.meta.filename) { for (const c of C) console.log(c.t.toFixed(2).padStart(7), c.dur.toFixed(2).padStart(5), c.n.padEnd(11), c.toma || c.video, c.de); console.log('dura', R.dur, ' H0', H0.toFixed(2), ' bofetón', BOF.toFixed(2), ' silencio', SEC.toFixed(2), ' despierta', DES.toFixed(2), ' remate', F0.toFixed(2)); }
export default R;

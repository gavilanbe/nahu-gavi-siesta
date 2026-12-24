// Cómo pinta los ojos cada personaje, y poses fijas para el visor
export const EYE = {
  nahu: { vago: .10, skin: '#f8b448', iris: '#7cb62e', line: '#4a2410', irisR: .66, pupilR: .42 },
  gavi: { skin: '#7f98cb', iris: '#ffc62a', iris2: '#e07c12', line: '#262a40', irisR: .74, pupilR: .38, conv: -.4, medida: [.070, .081] },
};
Object.assign(EYE, {
  ojeriza: { skin: '#a87d9a', iris: '#ffb400', line: '#3a1420', irisR: .60, pupilR: .20, white: '#fff0e8', conv: 1.2, veins: 1 },
  pausa: { skin: '#7a5838', iris: '#8a5426', pupil: '#1c1014', line: '#2a1810', irisR: .74, pupilR: .46, conv: .3 },
  nana: { skin: '#a8d082', iris: '#8a5a34', line: '#3c5428', irisR: .62, pupilR: .40, conv: .4 },
  oveja: { skin: '#4a3a4c', iris: '#f0b428', line: '#1c1020', irisR: .62, pupilR: .34, conv: -.5 },
  abuelo: { skin: '#a8765a', iris: '#5a8ab8', line: '#3a2420', irisR: .56, pupilR: .28, conv: .6 },
  despertaton: { skin: '#e84a3c', iris: '#ffffff', line: '#2a1020', irisR: .3, pupilR: .30, conv: 1.4 },
  sol: { skin: '#f7a828', iris: '#a8501c', line: '#8a3a10', irisR: .6, pupilR: .4, conv: .8 },
  luna: { skin: '#e4e4f4', iris: '#7a8ae8', line: '#2c2850', irisR: .52, pupilR: .28, conv: .2 },
  ojofaro: { one: 1, skin: '#d2483e', iris: '#4ab0e0', line: '#1a2038', irisR: .52, pupilR: .24, conv: 0, white: '#fffdf0', veins: 1 },
  puerta: { skin: '#9a98ac', iris: '#7a6ab0', line: '#3a3248', irisR: .6, pupilR: .36, conv: .5 },
  zviva: { skin: '#a55cf5', iris: '#ffc83c', line: '#34126e', irisR: .62, pupilR: .36, conv: .5 }, galletona: { skin: '#e8a24a', iris: '#6a3a1c', line: '#5a2c10', irisR: .64, pupilR: .40, conv: .4 },
  moka: { skin: '#b9c0d4', iris: '#8a4a24', line: '#2c2434', irisR: .62, pupilR: .34, conv: 1 },
  gallito: { skin: '#e8b44c', iris: '#ff7a1e', line: '#3a1410', irisR: .56, pupilR: .26, conv: 1.2 },
  espanta: { skin: '#e2bd86', iris: '#4a9ad8', line: '#4a2a18', irisR: .50, pupilR: .26, conv: .5 },
  marisol: { skin: '#8a4e22', iris: '#4aa83c', line: '#2a1208', irisR: .64, pupilR: .36, conv: .4 }, mirasol: { skin: '#6e3a1c', iris: '#d8842a', line: '#2a1208', irisR: .64, pupilR: .36, conv: .4 }, solete: { skin: '#a4622c', iris: '#3c8ad0', line: '#2a1208', irisR: .68, pupilR: .40, conv: .4 },
  expres: { skin: '#b8d468', iris: '#c8641e', line: '#3a4a1c', irisR: .42, pupilR: .16, conv: 1.1, veins: 1 },
  tenor: { skin: '#e0a03c', iris: '#e8b81e', line: '#3a1410', irisR: .56, pupilR: .28, conv: 1, veins: 1 },
  cuervo: { skin: '#3c3a5c', iris: '#ffd23c', line: '#14122a', irisR: .62, pupilR: .34, conv: .8 },
  marmota: { skin: '#6e452c', iris: '#a8642c', line: '#2a140c', irisR: .58, pupilR: .32, conv: .5, veins: 1 }, liron: { skin: '#33242c', iris: '#7a4420', line: '#1a1014', irisR: .74, pupilR: .50, conv: .5, veins: 1 }, tronco: { skin: '#cf9a60', iris: '#5f9a3e', line: '#24160c', irisR: .56, pupilR: .30, conv: .5 },
  gallina: { skin: '#e8d0b0', iris: '#a8642c', line: '#4a2418', irisR: .56, pupilR: .34, conv: .6 },
  pato: { skin: '#f8c42a', iris: '#2c5a9c', line: '#8a5a10', irisR: .60, pupilR: .40, conv: .4 },
  molinero: { skin: '#d8a070', iris: '#5a8ac0', line: '#4a2a18', irisR: .56, pupilR: .34, conv: .5 },
  trompetijo: { skin: '#6a4a9c', iris: '#ff4a6c', line: '#2a1034', irisR: .6, pupilR: .3, conv: 1.4 },
  tU: { skin: '#ffa838', iris: '#7cb62e', line: '#4a2410', irisR: .66, pupilR: .42 }, tE: { skin: '#5f8af0', iris: '#ffb21e', line: '#26283c', irisR: .74, pupilR: .40, conv: .6 },
});
export const POSE = {
  perch(r) { for (const [s, x] of [['L', 1], ['R', -1]]) { r.r('wing' + s, .25, .25 * x, -1.30 * x); r.r('wing2' + s, 0, .95 * x, 0); r.r('wing3' + s, 0, 1.0 * x, 0); r.s('wing2' + s, .82); r.s('wing3' + s, .8); r.r('leg' + s, -.5); } r.r('tail', -.55); r.r('body', .1); r.r('head', -.05); },
  spread(r) { for (const [s, x] of [['L', 1], ['R', -1]]) { r.r('wing' + s, 0, -.1 * x, .35 * x); r.r('wing2' + s, 0, 0, .15 * x); r.r('wing3' + s, 0, 0, .2 * x); } },
  stand(r) { r.r('armL', 0, 0, -.42); r.r('armR', 0, 0, .42); r.r('foreL', -.5, 0, .1); r.r('foreR', -.5, 0, -.1); r.r('tail1', -.1, .3); r.r('tail2', 0, .25); },
};

// Cómo pinta los ojos cada personaje, y poses fijas para el visor
export const EYE = {
  nahu: { skin: '#f8b448', iris: '#7cb62e', line: '#4a2410', irisR: .66, pupilR: .42 },
  gavi: { skin: '#5a6f9e', iris: '#ffb21e', line: '#26283c', irisR: .74, pupilR: .40, conv: -.4 },
};
export const POSE = {
  perch(r) { for (const [s, x] of [['L', 1], ['R', -1]]) { r.r('wing' + s, .25, .25 * x, -1.30 * x); r.r('wing2' + s, 0, .95 * x, 0); r.r('wing3' + s, 0, 1.0 * x, 0); r.s('wing2' + s, .82); r.s('wing3' + s, .8); r.r('leg' + s, -.5); } r.r('tail', -.55); r.r('body', .1); r.r('head', -.05); },
  spread(r) { for (const [s, x] of [['L', 1], ['R', -1]]) { r.r('wing' + s, 0, -.1 * x, .35 * x); r.r('wing2' + s, 0, 0, .15 * x); r.r('wing3' + s, 0, 0, .2 * x); } },
  stand(r) { r.r('armL', 0, 0, -.42); r.r('armR', 0, 0, .42); r.r('foreL', -.5, 0, .1); r.r('foreR', -.5, 0, -.1); r.r('tail1', -.1, .3); r.r('tail2', 0, .25); },
};

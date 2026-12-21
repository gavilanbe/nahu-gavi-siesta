import { Model, ell, cap, U, mir } from '../sdf.mjs'; import { v3, lerp } from '../../src/math.js';
const SLATE = '#7c95c4', SLD = '#4d608c', CREAM = '#fdeed4', RUF = '#ec9450', YEL = '#ffc52e', HORN = '#3a3c50';
export function gavi() {
  const B = { root: [null, 0, 0, 0], body: ['root', 0, .17, 0], neck: ['body', 0, .40, .01], head: ['neck', 0, .47, .02], jaw: ['head', 0, .555, .13], crest: ['head', 0, .70, -.05], tie1: ['body', 0, .405, .155], tie2: ['tie1', 0, .31, .185], tail: ['body', 0, .16, -.13] };
  for (const [s, x] of [['L', 1], ['R', -1]]) Object.assign(B, { ['wing' + s]: ['body', .125 * x, .37, -.02], ['wing2' + s]: ['wing' + s, .30 * x, .39, -.03], ['wing3' + s]: ['wing2' + s, .50 * x, .39, -.04], ['leg' + s]: ['body', .07 * x, .15, .02], ['foot' + s]: ['leg' + s, .078 * x, .05, .03] });
  const m = new Model('gavi', B); m.info = { tri: 2.6, h: .75 }; const S = [['L', 1], ['R', -1]];
  m.sdf({ body: [[ell([0, .265, 0], [.158, .175, .152]), 'body'], [ell([0, .35, .03], [.138, .115, .128]), 'body', .07], [ell([0, .18, -.075], [.105, .085, .11]), 'body', .07], [cap([0, .40, .01], [0, .50, .02], .105, .11), 'neck', .05], [ell([0, .585, .018], [.172, .150, .160]), 'head', .05], [mir(cap([.028, .664, .15], [.145, .695, .068], .036, .024)), 'head', .03]], cell: .026, tris: 560, lo: [-.24, .05, -.22], hi: [.24, .8, .24], soft: .025, keep: p => p[1] > .45 && p[2] > 0 ? 2 : 0,
    paint: [{ c: SLATE, l: 'feathers', tri: 1 }, { f: U(.03, ell([0, .27, .14], [.138, .20, .125]), ell([0, .40, .12], [.115, .1, .09])), c: CREAM, l: 'bars', tri: 1 }, { f: ell([0, .575, .10], [.178, .095, .13]), c: RUF }, { f: ell([0, .515, .12], [.095, .055, .10]), c: CREAM }, { f: mir(ell([.082, .612, .12], [.082, .078, .075])), c: '#fff3dc' }, { f: U(.01, mir(cap([.02, .664, .155], [.15, .697, .07], .038, .026))), c: SLD }] });
  m.eye([.082, .614, .102], [.070, .081, .058], 1, 'head', { rot: [0, .34, 0], n: 6 }); m.eye([-.082, .614, .102], [.070, .081, .058], 0, 'head', { rot: [0, -.34, 0], n: 6 });
  // pico
  m.tube([[0, .583, .125], [0, .588, .175], [0, .582, .215], [0, .560, .25], [0, .522, .266], [0, .492, .256]], [[.056, .046], [.05, .042], [.041, .036], [.031, .028], [.016, .018], [.002, .002]], { seg: 7, bone: 'head', c: t => t < .45 ? YEL : HORN, caps: false });
  m.tube([[0, .552, .12], [0, .540, .175], [0, .532, .222]], [[.044, .02], [.034, .016], [.004, .004]], { seg: 6, bone: 'jaw', c: t => t < .4 ? '#e8a822' : HORN, caps: false });
  m.surf(4, 2, (u, v) => ({ p: [(u - .5) * .07 * (1 - v * .7), .553, .13 + v * .075], c: '#a02a3c' }), { bone: 'jaw', ds: true });
  // pluma: hoja plana con nervio
  const blade = (a, dir, len, w, bone, c0, c1, { up = [0, 1, 0], bend = 0, tip = .35, l = 'white' } = {}) => { const D = v3.norm(dir), X = v3.norm(v3.cross(up, D)), N = v3.cross(D, X); m.surf(2, 4, (u, v) => { const k = Math.sin(Math.min(1, (v * .86 + .14) / (1 - tip * .3)) * Math.PI * .5) * (v > 1 - tip ? Math.sqrt(Math.max(0, 1 - ((v - 1 + tip) / tip) ** 2)) : 1), s = (u - .5) * 2 * w * k; const p = v3.add(v3.add(a, v3.mul(D, v * len)), v3.add(v3.mul(X, s), v3.mul(N, (u === .5 ? .008 : 0) - bend * v * v))); return { p, c: v > .74 ? c1 : v > .4 && v < .6 ? c1 : c0, uv: [u, v] }; }, { bone, ds: true, l }); };
  for (const [s, x] of S) {
    m.sdf({ body: [[ell([.20 * x, .382, -.03], [.115, .055, .05]), 'wing' + s], [ell([.40 * x, .392, -.04], [.125, .042, .042]), 'wing2' + s, .05], [ell([.56 * x, .39, -.05], [.09, .03, .034]), 'wing3' + s, .04]], cell: .024, tris: 130, soft: .04, lo: [Math.min(.06 * x, .68 * x), .3, -.12], hi: [Math.max(.06 * x, .68 * x), .47, .06], paint: [{ c: (a, y, z, n) => n[1] > .2 ? '#8ea6d2' : '#6f87b6' }, { f: (a, y) => y - .366, c: '#e6e9f0' }] });
    for (let i = 0; i < 6; i++) { const a = .12 + i * .28; blade([(.60 - i * .022) * x, .388 - i * .003, -.055], [Math.cos(a) * x, 0, -Math.sin(a)], .36 - i * .018, .042, 'wing3' + s, i % 2 ? '#6a80b0' : '#7288b8', SLD, { bend: .03 }); }
    for (let i = 0; i < 5; i++) blade([(.47 - i * .058) * x, .382 - i * .002, -.05], [.32 * x - i * .05 * x, 0, -1], .25 - i * .008, .046, 'wing2' + s, i % 2 ? '#7188b8' : '#7c94c4', '#566a98', { bend: .02 });
    for (let i = 0; i < 2; i++) blade([(.22 - i * .06) * x, .376, -.04], [.1 * x, 0, -1], .21, .05, 'wing' + s, '#7c94c4', '#566a98', { bend: .02 });
    for (let i = 0; i < 6; i++) blade([(.54 - i * .075) * x, .402, -.035], [.4 * x - i * .06 * x, .02, -1], .12, .042, i < 4 ? 'wing2' + s : 'wing' + s, '#8ba2d0', '#7a91c0', { bend: .012 });
    // patas con garras
    m.sdf({ body: [[cap([.068 * x, .165, .015], [.078 * x, .095, .028], .056, .034), 'leg' + s]], cell: .022, tris: 54, lo: [.07 * x - .08, .04, -.06], hi: [.07 * x + .08, .24, .1], paint: [{ c: CREAM, l: 'bars', tri: 1 }] });
    m.tube([[.078 * x, .10, .028], [.079 * x, .035, .03]], [.018, .02], { seg: 5, c: YEL, bone: 'foot' + s });
    for (const a of [-.55, 0, .55, Math.PI]) { const L = a > 3 ? .055 : .082, d = [Math.sin(a), 0, Math.cos(a)], o = [.079 * x, .024, .03]; m.tube([o, v3.add(v3.mad(o, d, L * .6), [0, .012, 0]), v3.add(v3.mad(o, d, L), [0, -.004, 0])], [.018, .017, .013], { seg: 4, c: YEL, bone: 'foot' + s, caps: false }); m.tube([v3.add(v3.mad(o, d, L), [0, -.002, 0]), v3.add(v3.mad(o, d, L + .028), [0, -.006, 0]), v3.add(v3.mad(o, d, L + .042), [0, -.024, 0])], [.013, .009, .001], { seg: 4, c: HORN, bone: 'foot' + s, caps: false }); }
  }
  for (let i = -2; i <= 2; i++) blade([i * .022, .165 - Math.abs(i) * .004, -.15], [i * .17, -.16, -1], .30 - Math.abs(i) * .02, .042, 'tail', i % 2 ? '#8299c8' : '#7288b8', SLD, { bend: -.02 });
  for (const [i, l, y] of [[0, .13, .72], [-1, .10, .715], [1, .085, .71]]) blade([i * .022, y - .01, -.045], [i * .28, .95, -.62], l, .024, 'crest', SLATE, SLD, { up: [0, .3, 1], bend: .02 });
  // corbata
  m.sdf({ body: [[ell([0, .425, .152], [.036, .028, .024]), 'tie1']], cell: .016, tris: 34, lo: [-.06, .37, .1], hi: [.06, .48, .2], paint: [{ c: '#12988c' }] });
  m.surf(2, 5, (u, v) => { const w = v < .8 ? lerp(.018, .052, v / .8) : lerp(.052, .002, (v - .8) / .2), y = lerp(.415, .205, v); return { p: [(u - .5) * 2 * w, y, .168 + .036 * Math.sin(v * 2.2) + (u === .5 ? .008 : 0)], uv: [u, v * 1.8], w: v < .45 ? ['tie1', 'tie1', 1] : ['tie2', 'tie1', Math.min(1, (v - .45) * 4)] }; }, { l: 'tie', ds: true, flip: true });
  m.surf(10, 1, (u, v) => { const a = u * Math.PI * 2; return { p: [Math.sin(a) * (.122 + v * .012), .425 + v * .035, .02 + Math.cos(a) * (.122 + v * .012)], c: '#ffffff' }; }, { bone: 'body', closeU: true, ds: true });
  return m;
} gavi.model = 1;

// Vocabulario de manos. Una postura es un sitio al que va la mano: «barbilla», «cadera», «abre»… Los sitios que tocan
// el cuerpo salen de la malla de cada cual, así que la mano llega a SU barbilla aunque se tumbe o ladee la cabeza.
import { m4, v3, clamp, smooth, sin, min, max } from './math.js'; import { global, llega, euler } from './hueso.js'; import { pulso } from './actua.js';
// brazo de cada modelo: [hombro, codo], tronco, cabeza, y a dónde apunta el codo en reposo. solo: un único brazo libre
const ANAT = {
  espanta: { b: ['arm', 'fore'], tr: 'body', cab: 'head', polo0: [1, .9, 0], polo: [.7, .5, -.6] }, nana: { b: ['arm', 'fore'], tr: 'body', cab: 'head', polo0: [1, -.5, -.1], polo: [1, -.7, -.2] }, morsa: { b: ['arm', 'hand'], tr: 'chest', cab: 'head', polo0: [.6, 0, -1] },
  somier: { b: ['wing', 'hand'], tr: 'body', cab: 'head', polo0: [.6, 0, -1], est: .26, toca: { frente: ['head', [.14, .30, .42]], visera: ['head', [.30, .40, .44]], coronilla: ['head', [.16, .66, .06]], sien: ['head', [.32, .22, .16]], ojos: ['head', [.16, .16, .42]] } }, ojeriza: { b: ['wing', 'wing2'], tr: 'body', cab: 'head', polo0: [.6, 0, -1] }, tenor: { b: ['wing', 'wing2'], tr: 'body', cab: 'head', polo0: [.6, 0, -1] },
  rape: { b: ['arm', 'mano'], tr: 'body', cab: 'body', polo0: [.65, -.75, .1], polo: [.8, -.8, .1] }, marisol: { b: ['arm', 'fore'], tr: 's2', cab: 'head', polo0: [0, 1, 0], polo: [.1, 1, -.3] }, pausa: { b: ['brazo', 'mano'], tr: 'body', cab: 'head', polo0: [.3, -1, 0], polo: [.5, -1, -.2], solo: 'R' },
}; ANAT.mirasol = ANAT.solete = ANAT.marisol;
// [x hacia fuera, y, z] en largos de brazo desde el hombro, cuánto marca los golpes de voz y, si importa, hacia dónde sale el codo
const AIRE = {
  cae: [[.22, -.93, .16], .1], abre: [[.58, -.30, .66], 1], abrebajo: [[.52, -.62, .52], 1], ofrece: [[.44, -.14, .78], .8], arriba: [[.46, .78, .34], .8], cielo: [[.24, .95, .12], .5], ancho: [[.92, .16, .26], .7], lejos: [[.62, .28, .72], .6], senala: [[.84, .34, .42], .7], alla: [[.80, .20, .55], .6], para: [[.30, .22, .86], .5], puno: [[.30, .30, .58], 1.5, [.7, -1, -.2]], cuenta: [[.12, .10, .72], .9], junta: [[-.72, -.42, .60], .6], cruza: [[-.95, -.50, .34], .15], saluda: [[.56, .72, .30], .3], alza: [[.70, .52, .34], .7], hombro: [[.62, -.12, .46], .3, [.15, -1, -.3]], atras: [[.20, -.62, -.52], .1], corta: [[.05, -.20, .84], 1.4], pesa: [[.46, -.36, .60], .6], baja: [[.34, -.80, .38], 1],
};
// sitios del cuerpo: [cabeza o tronco, hacia dónde se mira desde su centro (x hacia fuera), cuánto se separa en largos de brazo, codo]
const TOCA = {
  barbilla: ['c', [.16, -.62, .78], .05, [.5, -1, .1]], boca: ['c', [.12, -.34, .95], .10, [.7, -.9, .2]], mejilla: ['c', [.80, -.30, .52], .05, [.7, -.9, .1]], frente: ['c', [.10, .62, .80], .05, [1, .1, .2]], ojos: ['c', [.34, .14, .92], .08, [1, -.2, .3]], visera: ['c', [.62, .52, .72], .10, [1, .1, 0]], sien: ['c', [.95, .30, .26], .05, [1, -.2, 0]], coronilla: ['c', [.45, .92, .10], .06, [1, .3, 0]], nuca: ['c', [.55, .15, -.85], .05, [1, .5, 0]], oreja: ['c', [1.0, .05, .10], .12, [1, -.4, 0]],
  pecho: ['t', [-.10, .46, .92], .05, [1, -.4, .2]], corazon: ['t', [-.34, .40, .92], .05, [1, -.3, .3]], barriga: ['t', [.12, -.28, .98], .05, [1, -.2, 0]], cadera: ['t', [.98, -.30, .22], .04, [.8, .2, -1]], costado: ['t', [-.86, .10, .62], .04, [1, -.2, .4]], hombro2: ['t', [-.80, .66, .40], .05, [.8, -.3, .6]],
};
const DEF = new Map();
function mide(r, name) {
  const M = r.M, A = ANAT[name], D = new DataView(M.vb.buffer, M.vb.byteOffset, M.vb.byteLength), n = M.vb.length / 32, V = []; for (let i = 0; i < n; i++) { const o = i * 32, b = M.vb[o + 31] >= 128 ? M.vb[o + 29] : M.vb[o + 30]; V.push([D.getFloat32(o, true), D.getFloat32(o + 4, true), D.getFloat32(o + 8, true), b]); }
  const de = f => V.filter(v => f(M.bones[v[3]])), caja = L => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const v of L) for (let k = 0; k < 3; k++) { a[k] = min(a[k], v[k]); b[k] = max(b[k], v[k]); } return [a.map((x, k) => (x + b[k]) / 2), a.map((x, k) => (b[k] - x) / 2)]; };
  const cabeza = de(b => b === A.cab || b === 'jaw' && A.cab === 'head'), tronco = de(b => b === A.tr || A.tr === 'chest' && b === 'body'), C = { A, c: [A.cab, cabeza, ...caja(cabeza)], t: [A.tr, tronco, ...caja(tronco)], S: {} };
  for (const s of A.solo ? [A.solo] : ['L', 'R']) { const a = A.solo ? A.b[0] : A.b[0] + s, b = A.solo ? A.b[1] : A.b[1] + s, x = s === 'L' ? 1 : -1, ib = r.idx[b], pb = M.piv[ib], hijos = new Set([b, 'hand' + s]), W = de(q => hijos.has(q)).map(v => [v, Math.hypot(v[0] - pb[0], v[1] - pb[1], v[2] - pb[2])]).sort((p, q) => q[1] - p[1]).slice(0, 14), k = name === 'espanta' ? .80 : name === 'nana' ? 0 : .92; let tip = [0, 1, 2].map(i => W.reduce((q, w) => q + w[0][i], 0) / W.length); if (name === 'nana') tip = [.16 * x, .80, .52]; else tip = v3.lerp(pb, tip, k); const pa = M.piv[r.idx[a]]; C.S[s] = { a, b, x, tip, h: pa, L: v3.dist(pa, pb) + v3.dist(pb, tip) }; }
  DEF.set(name, C); return C;
}
export const conBrazos = n => !!ANAT[n];
export const anat = r => DEF.get(r.M.name) || mide(r, r.M.name);
// punto de la superficie de la cabeza o del tronco, mirando desde su centro hacia d
const SUP = new Map(); function sup(C, r, que, s, d) { const k = r.M.name + que + s + d; let v = SUP.get(k); if (v) return v; const [b, L, c, h] = que === 'c' ? C.c : C.t, x = C.S[s].x, u = v3.norm([d[0] * x * h[0], d[1] * h[1], d[2] * h[2]]); let m = -1e9, p = c; for (const q of L) { const w = [q[0] - c[0], q[1] - c[1], q[2] - c[2]], a = v3.dot(w, u), e = Math.sqrt(max(0, v3.dot(w, w) - a * a)), f = a - e * 1.6; if (f > m) { m = f; p = q; } } const pv = r.M.piv[r.idx[b]]; v = { b, o: [p[0] - pv[0], p[1] - pv[1], p[2] - pv[2]], n: u }; SUP.set(k, v); return v; }
// lleva la mano s a una postura. pose: nombre, [x, y, z] en largos de brazo, o {de: nombre, mas: [x, y, z], toca: k}. k: cuánto del camino hace desde donde la tenía la animación
export function mano(r, s, pose, a = null, { g = 1, vida = .018, polo = null, mas = null, k = 1 } = {}) {
  const C = anat(r), S = C.S[s]; if (!S) return; const x = S.x, L = S.L, it = r.idx[C.t[0]], R0 = global(r, 0); let T, pl, f = 1; const t = a?.tt ?? 0, gol = (a?.gol || 0) * g;
  const pr = C.A.toca?.[pose]; if (pr) { const o = pr[1], G = global(r, r.idx[pr[0]]); T = m4.pt(G, [(o[0] + (mas?.[0] || 0) * L) * x, o[1] + (mas?.[1] || 0) * L, o[2] + (mas?.[2] || 0) * L]); pl = TOCA[pose][3]; f = .10; } else if (TOCA[pose]) { const [q, d, sep, cd] = TOCA[pose], u = sup(C, r, q, s, d), G = global(r, r.idx[u.b]); T = m4.pt(G, v3.mad(u.o, u.n, sep * L)); pl = cd; f = .10; if (mas) T = v3.add(T, v3.mul(m4.dir(G, [mas[0] * x, mas[1], mas[2]]), L)); }
  else { const [d, fz, cd] = Array.isArray(pose) ? [pose, .8] : AIRE[pose] || AIRE.cae, G = global(r, it), pv = r.M.piv[it], h = v3.sub(S.h, pv); f = fz; T = m4.pt(G, [h[0] + (d[0] + (mas?.[0] || 0)) * x * L, h[1] + (d[1] + (mas?.[1] || 0)) * L, h[2] + (d[2] + (mas?.[2] || 0)) * L]); pl = cd || C.A.polo || [.75, -.55, -.75]; }
  if (polo) pl = polo; if (gol) { T[1] -= gol * f * .11 * L; T[2] += gol * f * .05 * L; } if (vida && a) { const e = s === 'L' ? 3 : 7; T[0] += pulso(t * .55, e + a.s) * vida * L; T[1] += pulso(t * .47, e + 11 + a.s) * vida * L * 1.4; T[2] += pulso(t * .5, e + 23 + a.s) * vida * L; }
  const I = m4.inv(R0); if (k < 1) { const ib = r.idx[S.b], E = m4.pt(global(r, ib), v3.sub(S.tip, r.M.piv[ib])); T = v3.lerp(E, T, k); }
  llega(r, S.a, S.b, S.tip, m4.pt(I, T), { polo: [pl[0] * x, pl[1], pl[2]], polo0: [C.A.polo0[0] * x, C.A.polo0[1], C.A.polo0[2]], est: L * (C.A.est || .10) });
}
// las dos a la vez, con la segunda un poco tarde: dos brazos gemelos parecen de muñeco
export function manos(r, a, izq, der, o = {}) { if (izq) mano(r, 'L', ...(Array.isArray(izq) && typeof izq[0] === 'string' ? [izq[0], a, { ...o, ...izq[1] }] : [izq, a, o])); if (der) mano(r, 'R', ...(Array.isArray(der) && typeof der[0] === 'string' ? [der[0], a, { ...o, ...der[1] }] : [der, a, o])); }
// variante que toca en esta frase
export const alt = (a, n, k = 0) => (((a.fr | 0) + (a.s | 0) + k) % n + n) % n;
export const entra = (t, d = .25, r = 0) => smooth(r, r + d, t);
// cabezada: cae poco a poco, da un respingo y vuelve a empezar. Devuelve [cuánto ha caído, respingo]
export const cabezada = (t, v = .36) => { const u = (t * v) % 1; return u < .80 ? [smooth(0, .80, u) * (1 + .06 * sin(u * 30)), 0] : [1 - smooth(.80, .85, u), sin(clamp((u - .82) / .14) * Math.PI)]; };
// un bache de 0 a 1 y a 0 entre a y b
export const bache = (u, a, b) => u > a && u < b ? sin((u - a) / (b - a) * Math.PI) : 0;
// mira a saltos, como los pájaros: quieta, un tirón y quieta otra vez. Valor de ahora entre -1 y 1
export const salto = (t, v, i = 0) => { const h = n => { const q = sin(n * 127.1 + i * 311.7) * 43758.5; return (q - Math.floor(q)) * 2 - 1; }, u = t * v + i * .37, n = Math.floor(u), k = smooth(0, .16, u - n); return h(n - 1) * (1 - k) + h(n) * k; };
// coge una prenda (el sombrero) con la mano s: off desde la punta de la mano y giro, los dos respecto al tronco
export function enMano(r, b, s, off, giro = [0, 0, 0]) { const C = anat(r), S = C.S[s], ih = r.idx[S.b], i = r.idx[b], p = r.M.par[i], G = global(r, ih), Q = global(r, r.idx[C.t[0]]), T = v3.add(m4.pt(G, v3.sub(S.tip, r.M.piv[ih])), m4.dir(Q, off)), I = m4.inv(global(r, p)), q = m4.pt(I, T), M = m4.mul(I, m4.mul(Q, m4.trs([0, 0, 0], giro, 1), new Float32Array(16)), new Float32Array(16)), e = euler([M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10]]); for (let j = 0; j < 3; j++) { r.pos[i * 3 + j] = q[j] - (r.M.piv[i][j] - r.M.piv[p][j]); r.rot[i * 3 + j] = e[j]; } }
export const cejas = (r, y = 0, z = 0, d = 0) => { r.t('browL', 0, y + d, 0); r.t('browR', 0, y - d, 0); r.r('browL', 0, 0, z); r.r('browR', 0, 0, -z); };

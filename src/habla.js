// De la frase escrita a la partitura de quien la dice: sílabas, acentos, golpes y entonación.
// Con esto se mueven a la vez la boca, la cabeza, las manos y la voz, y todos cuentan lo mismo.
const VOC = { a: 'a', á: 'a', e: 'e', é: 'e', i: 'i', í: 'i', o: 'o', ó: 'o', u: 'u', ú: 'u', ü: 'u' }, CIFRA = ['e', 'u', 'o', 'e', 'a', 'i', 'e', 'e', 'o', 'e'], FUERTE = /[aeoáéóíú]/, TILDE = /[áéíóú]/, LETRA = /[a-záéíóúñü0-9]/i;
const PESO = { a: 4, e: 3, o: 3, á: 5, é: 5, í: 5, ó: 5, ú: 5 };
const ATONAS = new Set('el la los las un unos unas de del a al en y e o u que se me te le lo les nos os mi tu su mis tus sus con por para si como sin ni pues porque donde cuando hasta desde'.split(' '));
const PREGUNTA = /^(qué|quién|quiénes|cómo|dónde|cuándo|cuál|cuáles|cuánto|cuántos|cuánta|cuántas)$/;
// índice de la vocal que suena en cada sílaba
export function nucleos(s) {
  const R = [], voc = k => VOC[s[k]] || (s[k] === 'y' && k === s.length - 1 && k > 0); let i = 0;
  while (i < s.length) { if (s[i] >= '0' && s[i] <= '9') { R.push(i++); continue; } if (!voc(i)) { i++; continue; } if (s[i] === 'u' && (s[i - 1] === 'q' || s[i - 1] === 'g') && /[eiéí]/.test(s[i + 1] || '')) { i++; continue; }
    let j = i; while (j + 1 < s.length && voc(j + 1) && !(FUERTE.test(s[j]) && FUERTE.test(s[j + 1]))) j++; let k = i; for (let q = i; q <= j; q++) if ((PESO[s[q]] || 1) >= (PESO[s[k]] || 1)) k = q; R.push(k); i = j + 1; }
  return R;
}
// qué sílaba lleva el acento (-1: ninguna)
export function tonica(s, R = nucleos(s)) { if (!R.length) return -1; const t = R.findIndex(k => TILDE.test(s[k])); if (t >= 0) return t; if (ATONAS.has(s)) return -1; return R.length === 1 ? 0 : /[aeiouns]$/.test(s) ? R.length - 2 : R.length - 1; }
// palabras: listas de {c, em, tr} o '\n'. Anota en cada letra:
//   nu vocal que suena · ton tónica · gol golpe del cuerpo (1 el énfasis de la frase, .6 su acento principal, .25 una tónica cualquiera)
//   fr número de frase · ini primera de su frase · si/sn sílaba y cuántas hay · fin cómo acaba la frase (, . ? ! …) · xq pregunta con «qué», «cómo»…
export function partitura(palabras) {
  const F = [[]]; let corte = false; // frases: listas de palabras; se corta donde se respira
  for (const w of palabras) { if (w === '\n' || !w.length) continue; let run = []; const cierra = () => { if (run.length) F[F.length - 1].push(run); run = []; };
    w.forEach((q, i) => { if ((q.c === '.' || q.c === ',') && /\d/.test(w[i - 1]?.c || '') && /\d/.test(w[i + 1]?.c || '')) return; if (LETRA.test(q.c)) { if (corte) { cierra(); F.push([]); corte = false; } run.push(q); } else { cierra(); if (',;:.!?…'.includes(q.c)) { const f = F[F.length - 1]; f.fin = q.c === ';' || q.c === ':' ? ',' : f.fin && '?!'.includes(f.fin) && q.c === '.' ? f.fin : q.c; corte = true; } else if (q.c === '¿' || q.c === '¡') { if (F[F.length - 1].length || run.length) { corte = false; F.push([]); } } } }); cierra(); }
  let n = 0; for (const f of F) { if (!f.length) continue; const S = []; f.forEach((w, wi) => { const s = w.map(q => q.c.toLowerCase()).join(''), R = nucleos(s), t = tonica(s, R), larga = R.length > 5; if (!wi && PREGUNTA.test(s)) f.xq = 1; if (wi === 1 && PREGUNTA.test(s)) f.xq = 1; R.forEach((k, i) => { const q = w[k], c = s[k - 1] === 'u' && 'qg'.includes(s[k - 2] || '-') ? s[k - 2] : s[k - 1]; q.nu = CIFRA[s[k]] || VOC[s[k]] || 'i'; q.ons = !c ? s[k] >= '0' && s[k] <= '9' ? 't' : '' : VOC[c] ? '' : c; q.ton = i === t || larga && TILDE.test(s[k]) ? 1 : 0; q.pal = wi; S.push(q); }); });
    f.forEach(w => w.forEach(q => { q.fr = n; })); if (f[0]?.[0]) f[0][0].ini = 1; const ton = S.filter(q => q.ton), em = ton.filter(q => q.em); let last = -9; for (const q of S) { q.si = S.indexOf(q); q.sn = S.length; q.fin = f.fin || '.'; q.xq = f.xq || 0; q.gol = 0; }
    if (em.length) { let p = -1; for (const q of em) if (q.pal !== p) { q.gol = 1; p = q.pal; } } else if (S.length && !ton.length && S.some(q => q.em)) S.find(q => q.em).gol = 1; const pr = ton[ton.length - 1] || S[S.length - 1]; if (pr && !em.length && !pr.gol) pr.gol = .6; for (const q of ton) if (!q.gol && q.si - last > 1) { q.gol = .25; last = q.si; } n++; }
  return n;
}
// melodía: semitonos de una sílaba según dónde cae y cómo acaba su frase
export function tono(q, rng = 4, decl = 2) {
  if (!q || q.nu === undefined) return 0; const x = q.sn > 1 ? q.si / (q.sn - 1) : 1, ult = q.si >= q.sn - 1, f = q.fin; let s = rng * .22 - decl * .55 * x; // baja poco a poco
  if (q.ton) s += rng * .34 * (1 - .35 * x); if (q.gol >= 1) s += rng * .62; else if (q.gol >= .6) s += rng * .26;
  if (f === '?') s += q.xq ? (x < .25 ? rng * .55 : ult ? -rng * .45 : 0) : x > .55 ? (x - .55) / .45 * rng * 1.35 : -rng * .12;
  else if (f === '!') s += rng * .38 * (1 - .3 * x) - (ult ? rng * .35 : 0); else if (f === ',') s += ult ? rng * .42 : 0; else if (f === '…') s -= rng * .22 + (ult ? rng * .20 : 0); else if (ult) s -= rng * .52;
  return s;
}
// ritmo: cuánto dura cada letra (las tónicas se alargan, el final se frena, los signos respiran) y qué sílabas llegan a sonar
// paso: segundos por letra. min: lo más seguido que puede sonar esta voz. Anota d (duración), so (suena) y du (hasta la siguiente)
export function ritmo(L, { paso = .03, min = .09 } = {}) {
  const lento = Math.min(1.7, Math.max(.75, Math.sqrt(paso / .03))), N = []; let t = 0;
  L.forEach((q, i) => {
    const c = q.c, nx = L[i + 1]; let d = paso * (q.nu ? q.ton ? 1.6 : 1.1 : .9) * (q.em ? 1.2 : 1) * (q.tr ? 1.25 : 1); if (q.nu && q.sn > 2 && q.si === q.sn - 1) d *= 1.35;
    if (q.fr === undefined && '.,'.includes(c) && /\d/.test(nx?.c || '') && /\d/.test(L[i - 1]?.c || '')) d = paso; else if (c === '…') d = .34 * lento; else if ('.!?'.includes(c) && (!nx || !'.!?…'.includes(nx.c))) d = (c === '.' ? .27 : .23) * lento; else if (',;:'.includes(c)) d = .13 * lento;
    q.te = t; q.d = d; t += d; if (q.nu) { q.so = 0; N.push(q); } });
  const K = []; for (const q of N) { const u = K[K.length - 1]; if (!u || q.te - u.te >= min * .94) K.push(q); else if ((q.gol || 0) + q.ton > (u.gol || 0) + u.ton) { K.pop(); const v = K[K.length - 1]; if (!v || q.te - v.te >= min * .8) K.push(q); else K.push(u); } }
  K.forEach((q, i) => { q.so = 1; const n = K[i + 1]; q.du = n && n.fr === q.fr ? n.te - q.te : Math.max(min * 1.25, .16); }); return t;
}

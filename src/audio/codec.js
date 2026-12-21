// Códec de muestras propio, primo del BRR/VADPCM de las consolas: bloques de 16 muestras en 9 bytes.
// Cabecera: 4 bits de escala y 4 de predictor (orden 2). Suena a cartucho y ocupa la cuarta parte.
export const PRED = [[0, 0], [.5, 0], [.85, 0], [.97, 0], [1.2, -.36], [1.45, -.62], [1.6, -.74], [1.72, -.82], [1.8, -.88], [1.88, -.94], [1.94, -.965], [1.975, -.985], [1.1, -.6], [.6, -.7], [-.4, 0], [1.5, -.85]];
export const STEP = Array.from({ length: 16 }, (_, i) => .00006 * 1.72 ** i); // escala por bloque
export function decode(u8, off, n) {
  const o = new Float32Array(n); let a = 0, b = 0, k = 0; for (let p = off; k < n; p += 9) { const h = u8[p], s = STEP[h >> 4], [c0, c1] = PRED[h & 15]; for (let i = 0; i < 16 && k < n; i++) { const y = u8[p + 1 + (i >> 1)], q = ((i & 1 ? y : y >> 4) & 15) - 8, v = a * c0 + b * c1 + (q + .5) * s * (1 + Math.abs(q + .5) * .18); b = a; a = v; o[k++] = v; } } return o;
}
export function encode(x) {
  const n = x.length, B = Math.ceil(n / 16), o = new Uint8Array(B * 9); let a = 0, b = 0; const lv = s => { const L = []; for (let q = 0; q < 16; q++) { const r = q - 8 + .5; L.push(r * s * (1 + Math.abs(r) * .18)); } return L; }, LV = STEP.map(lv);
  for (let k = 0; k < B; k++) { let best = 1e99, R = null; for (let f = 0; f < 16; f++) { const [c0, c1] = PRED[f]; let mx = 0, pa = a, pb = b; for (let i = 0; i < 16; i++) { const v = x[k * 16 + i] || 0; mx = Math.max(mx, Math.abs(v - pa * c0 - pb * c1)); pb = pa; pa = v; } let s0 = 0; while (s0 < 15 && LV[s0][15] < mx) s0++; for (let s = Math.max(0, s0 - 2); s <= Math.min(15, s0 + 1); s++) { const L = LV[s]; let e = 0, ya = a, yb = b; const d = new Uint8Array(16); for (let i = 0; i < 16 && e < best; i++) { const v = x[k * 16 + i] || 0, p = ya * c0 + yb * c1, r = v - p; let lo = 0, hi = 15; while (lo < hi) { const m = (lo + hi) >> 1; if ((L[m] + L[m + 1]) / 2 < r) lo = m + 1; else hi = m; } const y = p + L[lo]; e += (v - y) ** 2; d[i] = lo; yb = ya; ya = y; } if (e < best) { best = e; R = { f, s, d, ya, yb }; } } }
    o[k * 9] = R.s << 4 | R.f; for (let i = 0; i < 16; i += 2) o[k * 9 + 1 + (i >> 1)] = R.d[i] << 4 | R.d[i + 1]; a = R.ya; b = R.yb; } return o;
}

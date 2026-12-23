// El regulador de nitidez contra máquinas de mentira: node tools/pruebas/nitidez.mjs
import { Nitidez } from '../../src/nitidez.js';
const juega = (seg, maq) => { const N = new Nitidez(), H = []; let t = 0, cam = 0, f = 0; while (t < seg) { const dt = Math.ceil(maq(t, N.esc, f++) / (1 / 120) - 1e-6) / 120; t += dt; if (N.mide(dt)) { cam++; H.push([+t.toFixed(1), +N.esc.toFixed(2)]); } } return { esc: +N.esc.toFixed(2), cambios: cam, H }; };
const ruido = f => 1 + .12 * Math.sin(f * 1.7) * Math.sin(f * .31), casos = [
  ['va sobrada', 60, (t, e, f) => .006 * ruido(f), r => r.esc === 1 && !r.cambios],
  ['gráfica justa: baja lo que hace falta y se queda', 90, (t, e, f) => .027 * e * e * ruido(f), r => r.esc <= .85 && r.esc >= .55 && r.cambios <= 8],
  ['gráfica muy lenta: hasta el fondo', 60, (t, e, f) => .075 * e * e * ruido(f), r => r.esc <= .55],
  ['el navegador a 30 por la batería: ni tocarla', 120, () => 1 / 30, r => r.esc === 1 && r.cambios <= 6],
  ['ordenador ocupado con otras cosas: ni tocarla', 120, (t, e, f) => .024 * ruido(f), r => r.esc === 1 && r.cambios <= 6],
  ['un tirón de ocho segundos al empezar: vuelve arriba', 60, (t, e, f) => (t > 3 && t < 11 ? .034 * e * e : .006) * ruido(f), r => r.esc === 1],
]; let mal = 0;
for (const [n, s, m, ok] of casos) { const r = juega(s, m), b = ok(r); mal += !b; console.log(b ? 'bien' : 'MAL ', n, '→', r.esc, 'en', r.cambios, 'cambios', JSON.stringify(r.H.slice(0, 10))); } process.exit(mal ? 1 : 0);

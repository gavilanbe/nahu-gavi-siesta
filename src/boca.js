// Boca pintada en marcha, como los ojos: una lámina pegada a la cara. Dice vocales y también lleva la expresión.
// Medidas en unidades de 64 con el centro de los labios en (32, 22).
import { clamp, lerp } from './math.js'; import { Cara } from './caras.js';
const CX = 32, CY = 22;
// vocal → [abierta, ancha (−1 redonda, 1 estirada), dientes]
export const VOCAL = { a: [1, .12, .55], e: [.58, .62, .85], i: [.30, .95, 1], o: [.70, -.72, .15], u: [.36, -1, 0] };
export class Boca extends Cara {
  constructor(gl, m, o = {}) { super(gl, m, 1); this.st = { W: 18, linea: '#4a2018', gr: 3, f0: '#2e0a16', f1: '#7c2234', lengua: '#e8606e', dientes: 'fila', labio: null, puntadas: 0, abre: 1, ...o }; this.set({}); }
  // o abierta 0..1,2 · w ancho −1..1 · sm sonrisa −1..1 · di dientes 0..1 · as torcida −1..1
  set(p) { const N = this.m.px > .1 ? 36 : 18, q = v => Math.round(v * N); this.pide([q(p.o || 0), q(p.w || 0), q(p.sm ?? .4), q(p.di || 0), q(p.as || 0), N].join(), p); }
  dibuja(x, { o = 0, w = 0, sm = .4, di = 0, as = 0 }) {
    const S = this.st; o = Math.max(0, o) * S.abre;
    const red = Math.max(0, -w), W = Math.max(4.5, S.W * (w >= 0 ? 1 + .20 * w : 1 + .60 * w) * (1 - .06 * o)), yL = CY - sm * 6 + as * 3.4, yR = CY - sm * 6 - as * 3.4, ym = CY + sm * 4.4, hx = W * lerp(.62, 1, red), yc = (yL + yR) / 2, C = y => (y - .25 * yc) / .75, up = C(ym - o * (3.4 + 5 * red)), dn = C(ym + o * (25 - 3 * red)), a = CX - W, b = CX + W, ab = o > .07;
    const arriba = () => x.bezierCurveTo(CX - hx, up, CX + hx, up, b, yR), abajo = () => x.bezierCurveTo(CX + hx, dn, CX - hx, dn, a, yL); x.lineCap = x.lineJoin = 'round';
    if (S.labio) { x.strokeStyle = S.labio; x.lineWidth = S.gr * 2.5; x.beginPath(); x.moveTo(a, yL); arriba(); if (ab) { abajo(); x.closePath(); } x.stroke(); if (!ab) { x.beginPath(); x.moveTo(CX - W * .55, ym + 1.6); x.quadraticCurveTo(CX, ym + 4.6 + sm, CX + W * .55, ym + 1.6); x.lineWidth = S.gr * 1.6; x.stroke(); } }
    if (ab) { x.save(); x.beginPath(); x.moveTo(a, yL); arriba(); abajo(); x.closePath(); const g = x.createLinearGradient(0, ym - 4, 0, ym + o * 22 + 2); g.addColorStop(0, S.f0); g.addColorStop(1, S.f1); x.fillStyle = g; x.fill(); x.clip();
      const yb = .25 * yc + .75 * dn; if (S.lengua) { const ry = 3.4 + o * 6.4, ty = yb + ry * .34 - o * 1.2; x.fillStyle = S.lengua; x.beginPath(); x.ellipse(CX + as * 2, ty, W * .66, ry, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,220,220,.35)'; x.beginPath(); x.ellipse(CX + as * 2 - W * .16, ty - ry * .42, W * .22, ry * .20, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(120,20,40,.35)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(CX + as * 2, ty - ry * .75); x.lineTo(CX + as * 2, ty + ry); x.stroke(); }
      const d = clamp(di) * Math.min(1, o * 3.2); if (d > .05 && S.dientes) { const y0 = Math.min(yL, yR, .25 * yc + .75 * up) - 3, yy = .25 * yc + .75 * up; x.fillStyle = '#fff8e6'; if (S.dientes === 'fila') { x.beginPath(); x.moveTo(a, yL - 6); x.lineTo(b, yR - 6); x.lineTo(b, yR + 2.2 * d); x.bezierCurveTo(CX + hx, up + 7.4 * d, CX - hx, up + 7.4 * d, a, yL + 2.2 * d); x.fill(); x.strokeStyle = 'rgba(120,70,60,.28)'; x.lineWidth = .8; for (const k of [-.36, 0, .36]) { x.beginPath(); x.moveTo(CX + k * W * 1.3, y0 - 4); x.lineTo(CX + k * W * 1.3, yy + 5.6 * d); x.stroke(); } }
        else if (S.dientes === 'palas') { for (const k of [-1, 1]) { x.beginPath(); x.roundRect(CX + (k > 0 ? .4 : -6.6), yy - 5, 6.2, 5 + 8.5 * d, 2); x.fill(); } } else if (S.dientes === 'uno') { x.beginPath(); x.roundRect(CX + W * .12, yy - 5, 5.4, 5 + 7 * d, 1.6); x.fill(); } else if (S.dientes === 'picos') { for (let i = -3; i <= 3; i++) { const X = CX + i * W * .27; x.beginPath(); x.moveTo(X - W * .13, yy - 5); x.lineTo(X + W * .13, yy - 5); x.lineTo(X, yy + 5.5 * d + 1); x.fill(); } } }
      const s = x.createLinearGradient(0, ym - 5, 0, ym + 5); s.addColorStop(0, 'rgba(20,0,10,.45)'); s.addColorStop(1, 'rgba(20,0,10,0)'); x.fillStyle = s; x.fillRect(0, 0, 64, 64); x.restore(); }
    x.strokeStyle = S.linea; x.lineWidth = S.labio ? S.gr * .6 : S.gr; if (!S.labio || !ab) { x.beginPath(); x.moveTo(a, yL); arriba(); if (ab) { abajo(); x.closePath(); } x.stroke(); }
    if (!S.labio && sm > .25) { x.lineWidth = S.gr * .8; const h = 2.2 + sm * 1.6; for (const [X, Y, s] of [[a, yL, -1], [b, yR, 1]]) { x.beginPath(); x.moveTo(X + s * .4, Y - h); x.quadraticCurveTo(X + s * 1.9, Y - h * .1, X + s * -.4, Y + h * .55); x.stroke(); } } // comisuras
    if (S.puntadas) { x.lineWidth = S.gr * .85; const P = t => { const u = 1 - t; return [u * u * u * a + 3 * u * u * t * (CX - hx) + 3 * u * t * t * (CX + hx) + t * t * t * b, u * u * u * yL + 3 * u * u * t * up + 3 * u * t * t * up + t * t * t * yR]; }; for (let i = 0; i < S.puntadas; i++) { const [X, Y] = P((i + .5) / S.puntadas), k = (i % 2 ? 1 : -1) * .7; x.beginPath(); x.moveTo(X - k, Y - 3.4); x.lineTo(X + k, Y + 3.2); x.stroke(); } }
  }
}

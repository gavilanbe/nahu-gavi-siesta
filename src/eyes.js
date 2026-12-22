// Ojos pintados en marcha a 256×256, en unidades de 64 (mitad izquierda = ojo izquierdo del personaje).
import { clamp, lerp } from './math.js'; import { Cara } from './caras.js';
export class Eyes extends Cara {
  constructor(gl, m, o = {}) { super(gl, m, 0); this.o = { skin: '#f0a63a', white: '#fffef6', iris: '#5aa02c', pupil: '#140c14', line: '#3a1a10', bag: null, irisR: .62, pupilR: .4, shape: 'round', ...o }; this.set({}); }
  // look [-1,1], lid 0 abierto..1 cerrado, low párpado inferior, ang inclinación (enfado +, pena -), mood: '', 'happy','shut','dizzy','tiny','star'
  set(o) { const N = this.m.px > .1 ? 48 : 24, q = v => Math.round(v * N), l = o.lid || 0; this.pide([q(o.lx || 0), q(o.ly || 0), q(l), q(o.lid2 ?? l), q(o.low || 0), q(o.ang || 0), o.mood || '', q(o.big ?? 1), N].join(), o); }
  dibuja(x, { lx = 0, ly = 0, lid: lid1 = 0, lid2 = lid1, low = 0, ang = 0, mood = '', big = 1 }) {
    const o = this.o;
    for (let s = 0; s < 2; s++) { // s=0 ojo izquierdo del personaje (a la derecha de la pantalla visto de frente)
      const m = s ? 1 : -1, lid = s ? lid2 : lid1; x.save(); x.beginPath(); x.rect(s * 32, 0, 32, 64); x.clip(); x.translate(s * 32 + 16, 32); x.fillStyle = o.white; x.fillRect(-16, -32, 32, 64); const g = x.createLinearGradient(0, -32, 0, 10); g.addColorStop(0, 'rgba(120,110,170,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-16, -32, 32, 64);
      if (mood === 'shut' || mood === 'happy' || mood === 'sleep') { x.fillStyle = o.skin; x.fillRect(-16, -32, 32, 64); x.fillStyle = 'rgba(60,10,30,.16)'; x.fillRect(-16, -32, 32, mood === 'happy' ? 14 : 34); x.strokeStyle = o.line; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); if (mood === 'happy') { x.moveTo(-11, 8); x.quadraticCurveTo(0, -16, 11, 8); } else { x.moveTo(-12, 2); x.quadraticCurveTo(0, 17, 12, 2); } x.stroke(); if (mood === 'sleep') { x.lineWidth = 2.4; for (const a of [-7, 0, 7]) { x.beginPath(); x.moveTo(a, 9 - Math.abs(a) * .2); x.lineTo(a * 1.35, 17 - Math.abs(a) * .3); x.stroke(); } } x.restore(); continue; }
      if (o.veins) { x.strokeStyle = 'rgba(230,60,60,.75)'; x.lineWidth = 1.2; for (const [a, b, c2, d] of [[-16, -8, -9, -3], [-16, 10, -8, 8], [16, -4, 9, 0], [16, 14, 8, 11], [-6, 30, -3, 20]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c2) / 2 + 2, (b + d) / 2 - 3, c2, d); x.stroke(); } }
      const px = lx * 6.4 - m * (o.conv ?? 1.9), py = -ly * 11 + 1, R = 32 * o.irisR * .5 * big;
      if (mood === 'dizzy') { x.strokeStyle = o.pupil; x.lineWidth = 3; x.beginPath(); for (let t = 0; t < 40; t++) { const a = t * .45 * m, r = t * .34; x.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.7); } x.stroke(); }
      else { const k2 = mood === 'tiny' ? .42 : 1; if (o.iris) { x.fillStyle = o.line; x.beginPath(); x.ellipse(px, py, R * 1.12, R * 1.98, 0, 0, 7); x.fill(); x.fillStyle = o.iris; x.beginPath(); x.ellipse(px, py, R, R * 1.8, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,190,.4)'; x.beginPath(); x.ellipse(px, py + R * .8, R * .7, R * .8, 0, 0, 7); x.fill(); }
        const pr = 32 * o.pupilR * .5 * big * k2; x.fillStyle = o.pupil; x.beginPath(); x.ellipse(px, py, pr * (o.slit || 1), pr * 1.85, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(px - 3.4, py - R * .85, 3, 4.6, 0, 0, 7); x.fill(); x.globalAlpha = .6; x.beginPath(); x.ellipse(px + 3, py + R * .8, 1.6, 2.4, 0, 0, 7); x.fill(); x.globalAlpha = 1; }
      const lidY = -32 + 64 * clamp(lid), a = ang * m * 11; // párpado superior
      if (lid > 0 || Math.abs(ang) > .02) { const y0 = lidY + a, y1 = lidY - a, sag = 5 * (1 - lid * .6); x.fillStyle = o.skin; x.beginPath(); x.moveTo(-17, -33); x.lineTo(17, -33); x.lineTo(17, y1); x.quadraticCurveTo(0, (y0 + y1) / 2 - sag, -17, y0); x.fill(); x.fillStyle = 'rgba(60,10,30,.14)'; x.fill(); x.strokeStyle = o.line; x.lineWidth = 4; x.beginPath(); x.moveTo(17, y1); x.quadraticCurveTo(0, (y0 + y1) / 2 - sag, -17, y0); x.stroke(); }
      if (low > 0) { const y = 32 - 34 * low; x.fillStyle = o.skin; x.beginPath(); x.moveTo(-17, 33); x.lineTo(17, 33); x.lineTo(17, y + 5); x.quadraticCurveTo(0, y - 7, -17, y + 5); x.fill(); x.strokeStyle = o.line; x.lineWidth = 2.6; x.beginPath(); x.moveTo(17, y + 5); x.quadraticCurveTo(0, y - 7, -17, y + 5); x.stroke(); }
      x.restore(); }
  }
}

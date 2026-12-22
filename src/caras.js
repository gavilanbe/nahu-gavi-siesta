// Las caras de los personajes (ojos y bocas) son lienzos que se repintan en marcha y que la gráfica guarda en unos
// pocos huecos. Subir una cuesta, así que cambiar de gesto solo la apunta. Justo antes de dibujar, con la cámara ya
// puesta, se repintan las que se ven: primero las que más ocupan y con un tope por fotograma. El hueco es de quien
// sale en pantalla; cuando se acaban, se le quita a quien lleva más tiempo sin salir.
import { v3 } from './math.js';
const TOPE = 8, FUERA = 4; // caras por fotograma: en total y, en las escenas, cuántas de las que no se ven
export class Cara {
  constructor(gl, m, i) { this.gl = gl; this.m = m; this.i = i; this.h = -1; this.key = this.nk = ''; (m.C ||= []).push(this); gl.caras.suelta(this); }
  pide(k, v) { if (k === this.nk) return; this.nk = k; this.v = v; this.gl.caras.P.add(this); }
  pinta() { const C = this.gl.caras; C.P.delete(this); if (this.h < 0) C.hueco(this); else if (this.nk === this.key) return; this.key = this.nk; const x = C.x; x.save(); x.clearRect(0, 0, 64, 64); this.dibuja(x, this.v); x.restore(); this.gl.putLayer(this.m.cara[this.i], C.c); C.pintadas++; }
}
export class Caras {
  // el lienzo vive en memoria: si lo pinta la gráfica, subirlo obliga a leerlo de vuelta y cuesta quince veces más
  constructor(gl, base, n) { this.base = base; this.H = Array(n).fill(null); this.H[0] = { m: { v: Infinity } }; // el primer hueco se queda en blanco: es la boca de quien aún no la tiene pintada
    this.P = new Set(); this.n = this.pintadas = 0; this.c = document.createElement('canvas'); this.c.width = this.c.height = 256; this.x = this.c.getContext('2d', { willReadFrequently: true }); this.x.scale(4, 4); gl.putLayer(base, this.c); }
  suelta(c) { c.h = -1; c.key = ''; c.m.cara[c.i] = c.i ? this.base : 0; }
  hueco(c) { let k = this.H.indexOf(null); if (k < 0) { k = 0; this.H.forEach((q, i) => { if ((q.m.v || 0) < (this.H[k].m.v || 0)) k = i; }); this.suelta(this.H[k]); } this.H[k] = c; c.h = k; c.m.cara[c.i] = this.base + k; }
  // al cambiar de mundo nadie conserva su hueco; quien salga en pantalla volverá a pedirlo
  olvida() { this.H.forEach((c, i) => i && c && this.suelta(c)); this.H.fill(null, 1); this.P.clear(); }
  // m sale en pantalla en este fotograma: si le falta alguna cara, la pide
  sale(m) { m.v = this.n; if (m.C) for (const c of m.C) if (c.h < 0) this.P.add(c); }
  repinta(cam, asp, escena) {
    this.n++; if (!this.P.size) return; const prueba = !!globalThis.__shot, e = cam.eye, f = v3.norm(v3.sub(cam.at, e)), tg = Math.tan(cam.fov / 2), k = tg * Math.hypot(1, asp), kr = Math.hypot(1, k), Q = [];
    for (const c of this.P) {
      const m = c.m, M = m.de?.mat, s = M ? Math.hypot(M[0], M[1], M[2]) : 1, R = m.R * s * 1.15; let ve = true, w = 1;
      if (M && (M[12] || M[13] || M[14])) { const x = M[12] - e[0], y = M[13] - e[1], z = M[14] - e[2]; w = x * f[0] + y * f[1] + z * f[2]; ve = w > -R && Math.sqrt(Math.max(0, x * x + y * y + z * z - w * w)) < w * k + R * kr; }
      const px = m.px = ve ? m.Rc * s / (Math.max(w - R * .5, .3) * tg) : 0; if (!ve && !escena) continue; // px: lo que ocupa la cara, en medias pantallas
      if (ve && !prueba && c.h >= 0 && px < .016 && (this.n + c.h) % (px < .006 ? 12 : 4)) continue; Q.push(c);
    }
    Q.sort((a, b) => b.m.px - a.m.px); let n = 0; for (const c of Q) { const v = c.m.px > 0; if (!prueba && !(c.h < 0 && c.m.px > .012) && n >= (v ? TOPE : FUERA)) { if (!v) break; continue; } c.pinta(); n++; } // la que sale por primera vez, y de cerca, no espera
  }
}

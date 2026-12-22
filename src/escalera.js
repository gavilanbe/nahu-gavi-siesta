// El menú de la portada: una escalera de cojines que cuelga de las últimas letras. Gavi es el cursor: salta de un palo a otro
// y cada peldaño cede con su peso. Las medidas son las del marco del rótulo (288 de alto, y hacia arriba).
import { Cojin, Cuerda, Pagina, HILO } from './tela.js'; import { pieza } from './pano.js'; import { m4, v3, clamp, lerp, damp, smooth, ease, sin, cos, abs, PI, TAU, Spring, noise2 } from './math.js';
export const CX = 171, Y0 = 9, PASO = 37.5, AN = 118, AL = 31, SOGA = 64; const NR = 4, IZQ = -88, DER = 73, P2 = PI / 2;
// cada cojín, de su tela, con su cordón
const TELAS = [{ l: 'stripes', c: [1.04, 1.02, 1.0], cc: [1.0, .74, .26] }, { l: 'vichy', c: [1.55, .72, .80], cc: [1.0, .95, .84] }, { l: 'dots', c: [1.10, .84, .30], cc: [.95, .34, .28] }, { l: 'vichy', c: [.62, 1.30, 1.16], cc: [1.0, .60, .34] }];
export class Escalera {
  constructor(G) {
    this.G = G; const gl = G.gl; this.t = 0; this.alza = 0; this.sel = -1; this.ven = 0;
    this.R = Array.from({ length: NR }, (_, i) => { const q = TELAS[i]; return { i, co: new Cojin(gl, AN, AL, { d: 8.4, l: q.l, c: q.c, cc: q.cc, rc: 2.0, lc: 'white' }), pg: new Pagina(gl, AN, AL, 6), txt: '', act: 0, y: new Spring(0, 150, 9.5), fi: new Spring(0, 70, 5), ti: new Spring(0, 130, 8), x: new Spring(0, 60, 5), ai: new Spring(1, 260, 13), k: 0, fl: 0, sig: null, de: 0, cae: -1, M: m4.id(), pes: 0, vis: 0 }; });
    this.so = [new Cuerda(gl, 26, { l: 'rope', c: [1.05, .82, .52], k: 7, e: .10 }), new Cuerda(gl, 26, { l: 'rope', c: [1.05, .82, .52], k: 7, e: .10 })];
  }
  // lo que pone cada peldaño: [{t, act}]. Los que cambian dan una vuelta entera sobre su palo
  pon(L, ya = false) { let n = 0; this.R.forEach((r, i) => { const q = L[i] || null; r.sig = q; if (ya) { this.cambia(r); r.fl = 0; } else if (q && r.de && r.txt !== q.t) { r.fl = 1e-4; r.es = n++ * .055; } else if (q) this.cambia(r); }); this.n = L.length; }
  cambia(r) { const q = r.sig; r.txt = q ? q.t : ''; r.act = q?.cab ? 0 : 1; r.cab = !!q?.cab; r.clave = null; }
  // suelta el rollo: los peldaños que faltan caen uno detrás de otro; los que sobran se recogen
  despliega(n) { this.R.forEach((r, i) => { const v = i < n ? 1 : 0; if (r.de === v) return; r.de = v; r.cae = v ? (i ? i * .075 : 0) : (NR - i) * .03; }); }
  pinta() { const G = this.G; for (const r of this.R) { if (!r.txt) continue; const s = r.i === this.sel, cl = r.txt + '|' + s; if (r.clave === cl) continue; r.clave = cl; r.pg.pinta(G, cl, p => { p.remiendo(AN / 2, AL / 2 + .2, AN - 15, AL - 9.5, { l: 'sheet', c: r.cab ? '#ffd9e2' : s ? '#ffdf6e' : '#fff3da', r: 1.8, ex: 6.5, sem: r.i + 2, e: .03, bajo: .82, irr: .6 }); }, p => { const Q = p.marco(10.2, 7.2, AN - 20.4, AL - 14, 4, 5); p.puntadas(Q, { c: r.cab ? HILO.rosa : HILO.rojo, paso: 5.4, largo: 3.2, g: .62, cierra: 1 }); let k = r.cab ? 13.5 : 17; const w = p.width(r.txt, 'd', k); if (w > AN - 26) k *= (AN - 26) / w; p.borda(r.txt, AN / 2, AL / 2 + k * .335, { k, al: .5, c: s ? [.62, .10, .16] : [.32, .12, .28], b: null }); }); } }
  // la pata que pisa: se hunde por ese lado y toda la escalera se mece
  pisa(i, f = 1) { const r = this.R[i]; if (!r) return; r.ti.kick(-1.5 * f); r.y.kick(-46 * f); r.ai.kick(1.6 * f); r.fi.kick(1.3 * f); this.R.forEach((q, j) => { if (j > i) { q.x.kick(-14 * f * (j - i)); q.fi.kick(.7 * f); q.y.kick(-24 * f); } else if (j < i) q.x.kick(7 * f); }); }
  elige(i) { const r = this.R[i]; if (!r) return; r.ai.kick(-7); r.fi.kick(3.4); r.y.kick(-60); }
  sopla(f = 1) { this.ven = f; for (const r of this.R) { r.fi.kick(.9 * f); r.x.kick(8 * f); } }
  update(dt, sel, peso = -1) {
    const T = this.t += dt; this.sel = sel; this.ven = damp(this.ven, 0, 1.4, dt);
    this.R.forEach((r, i) => {
      if (r.cae >= 0 && (r.cae -= dt) < 0) { r.vis = 1; if (r.de) { r.y.v = 0; r.fi.kick(5.5 - i * .6); this.G.snd.play('cojin', { v: .5, r: 1.12 - i * .07 }); } }
      const s = i === sel, on = r.de && r.cae < 0 ? 1 : 0; r.k = damp(r.k, on, on ? 30 : 12, dt); r.y.t = on ? -i * PASO : -2.2 * i; r.y.step(dt); r.pes = damp(r.pes, i === peso ? 1 : 0, 16, dt); r.ti.t = -.060 * r.pes + (s ? .012 : 0); r.ti.step(dt); r.x.t = 0; r.x.step(dt); r.fi.t = .05 * noise2(T * .7, i * 3.1) + .10 * this.ven; r.fi.step(dt); r.ai.t = s ? 1.20 : r.cab ? .92 : 1; r.ai.step(dt); r.z = damp(r.z || 0, s ? 7 : 0, 14, dt);
      if (r.fl > 0) { r.es -= dt; if (r.es <= 0) { const a = r.fl; r.fl += dt * 3.1; if (a < .5 && r.fl >= .5) { this.cambia(r); this.G.snd.play('cojin', { v: .35, r: 1.25 }); } if (r.fl >= 1) { r.fl = 0; r.fi.kick(2.2); } } }
      const vb = sin(T * 1.25 - i * .5) * .9 * (i + 1) * .5; r.X = CX + r.x.x + vb + (r.x2 = 0); r.Y = Y0 + r.y.x + (1 - r.k) * 0 + this.alza;
      r.M = m4.trs([r.X, r.Y, r.z - (1 - r.k) * 8 * i], [0, .02 * sin(T * .9 + i), r.ti.x + sin(T * 1.25 - i * .5) * .012], 1); // el palo
      const v = r.fl > 0 && r.es <= 0 ? ease.io(r.fl) * TAU : 0; r.C = m4.mul(r.M, m4.trs([0, -2.5, 2.2], [r.fi.x + v, 0, 0], [1 + .03 * (r.ai.x - 1), 1 + .10 * (r.ai.x - 1), 1])); r.co.forma({ aire: clamp(r.ai.x, .45, 1.6), peso: r.pes > .02 ? [-AN / 2 + 9, 3.4 * r.pes] : null, onda: clamp(abs(r.ai.v) * .05, 0, .4), t: T });
    });
  }
  // dónde se posa Gavi en el peldaño i (marco)
  percha(i) { const r = this.R[i] || this.R[0]; return m4.pt(r.M, [-78, 1.6, 0]); }
  dentro(i) { const r = this.R[i]; return !!r && r.k > .6; }
  esquinas(i) { const r = this.R[i], w = AN / 2 + 3, h = AL / 2 + 2; return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => m4.pt(r.C, [x, y, 5])); }
  // agarres: puntos del marco de donde cuelga, a izquierda y derecha
  draw(F, agarres, luz) {
    const gl = this.G.gl, pon = (n, M, tint) => { const a = pieza(this.G, n); a.mat.set(m4.mul(F, M)); if (tint) a.tint = tint; a.draw({ ds: true, sin: true }); };
    const V = this.R.filter(r => r.txt && (r.de || r.k > .02 || r.i === 0) || r.i > 0 && this.R[0].vis && r.i < this.n);
    for (const r of V) {
      const lo = (DER - IZQ) / 2, cx = (DER + IZQ) / 2; pon('palo', m4.mul(r.M, m4.trs([cx, 0, 0], [0, 0, 0], [lo * 2, 2.0, 2.0]))); for (const x of [IZQ, DER]) pon('bolo', m4.mul(r.M, m4.trs([x, 0, 0], [0, 0, 0], 3.5)));
      const s = r.i === this.sel, q = s ? 1.10 : r.act ? .90 : .84; r.co.draw(m4.mul(F, r.C), { pag: r.txt ? r.pg : null, tejido: [.052, .052, .2 * r.i, .1], rug: .5, pasa: [.05, .03, .03], amb: luz.amb.map(v => v * q), ambg: luz.ambg.map(v => v * q), sunc: luz.sunc.map(v => v * q), rim: luz.rim, sinsol: 1 });
    }
    // las dos sogas, con un nudo en cada palo
    for (const l of [0, 1]) { const sx = l ? SOGA : -SOGA, Q = [], A = agarres[l]; const J = V.filter(r => r.k > .5 || r.i === 0).map(r => m4.pt(r.M, [sx, 0, 0])); if (!J.length) continue; const P = [A, ...J]; const u = J[J.length - 1]; P.push([u[0] + sin(this.t * 1.6) * 1.8, u[1] - 15, u[2] + 1]); const n = 26; for (let i = 0; i < n; i++) { const k = i / (n - 1) * (P.length - 1), j = Math.min(P.length - 2, k | 0), f = k - j, a = P[j], b = P[j + 1], bo = sin(f * PI) * (j ? .9 : 1.6); Q.push(m4.pt(F, [lerp(a[0], b[0], f) + (l ? bo : -bo) + .4 * sin(this.t * 2 + k), lerp(a[1], b[1], f), lerp(a[2], b[2], f) - .6])); } const e = Math.hypot(F[0], F[1], F[2]); this.so[l].pon(Q, 1.45 * e); this.so[l].draw(null, { ...luz, tejido: [1, 1, 0, 0], sinsol: 1 }); for (const p of J) { pon('anilla', m4.trs([p[0], p[1], p[2]], [0, P2, 0], [8.2, 8.2, 13]), [1.0, .80, .55, 1]); } }
  }
  libera() { for (const r of this.R) { r.co.libera(); r.pg.libera(); } this.so.forEach(s => s.libera()); }
}
void v3; void smooth; void cos;

// Nahu con Gavi a cuestas: dos esqueletos que se hablan. Gavi cambia de sitio según el movimiento
// (espalda, tirando del pellejo, taladro, metralleta, molinete…) y va cogido con un muelle: se retrasa, se pasa y vuelve.
import { Actor } from './actor.js'; import { nahu as N } from './chars/nahu.js'; import { gavi as G } from './chars/gavi.js'; import { blandos, llega, global, giro3 } from './hueso.js'; import { Capa } from './capa.js';
import { m4, v3, clamp, lerp, damp, wrap, sin, cos, PI, Spring, smooth, abs, noise2 } from './math.js';
export const MOUNT = {
  back: { b: 'chest', p: [0, .335, -.235], r: [.16, 0, 0], m: 1 },
  jockey: { b: 'chest', p: [0, .30, -.255], r: [-1.16, 0, 0], m: 1 },
  lift: { b: 'chest', p: [0, .40, -.30], r: [.05, 0, 0], flat: 1, m: .7 },
  glide: { b: 'chest', p: [0, .74, -.02], r: [0, 0, 0], flat: 1, m: .5 },
  drill: { p: [0, .66, .26], r: [PI - .10, 0, 0], flat: 1 },
  gun: { b: 'chest', p: [-.31, -.235, .10], r: [0, .0, 0], flat: 1, m: .25 },
  crouch: { b: 'chest', p: [0, .32, -.27], r: [-.92, 0, 0], m: .8 },
  swim: { b: 'chest', p: [0, .28, -.27], r: [-.95, 0, 0], m: .6 },
  cabeza: { b: 'head', p: [0, .455, -.05], r: [0, 0, 0], m: .7 },
  tuck: { b: 'chest', p: [0, .30, -.27], r: [-.1, 0, 0], m: .4 },
  molinete: { p: [0, .80, .50], r: [PI / 2 - .10, 0, 0], flat: 1 },
};
// matriz → posición + base; mezcla y reortonormaliza
export function mixM(a, b, t) {
  const o = new Float32Array(16); for (let i = 0; i < 16; i++) o[i] = lerp(a[i], b[i], t); const s = lerp(Math.hypot(a[0], a[1], a[2]), Math.hypot(b[0], b[1], b[2]), t);
  let z = v3.norm([o[8], o[9], o[10]]), y = [o[4], o[5], o[6]]; y = v3.norm(v3.sub(y, v3.mul(z, v3.dot(y, z)))); const x = v3.cross(y, z); for (let i = 0; i < 3; i++) { o[i] = x[i] * s; o[4 + i] = y[i] * s; o[8 + i] = z[i] * s; } o[15] = 1; return o;
}
const COLA = [[170, 13], [140, 11], [112, 9.5], [88, 8], [70, 7], [58, 6]], sinCapa = q => !q.capa;
export class Duo {
  constructor(gl) {
    this.n = new Actor(gl, 'nahu'); this.g = new Actor(gl, 'gavi'); this.n.vela = this.g.vela = true; this.p = [0, 0, 0]; this.yaw = 0; this.scale = 1; this.rx = 0; this.rz = 0;
    this.mount = 'back'; this.mA = null; this.mt = 1; this.md = .1; this.mh = 0; this.hide = false; this.hideG = false; this.mask = 0; this.maskT = 0; this.free = null; // Gavi suelto: {p, yaw, rx, rz}
    this.cape = [new Spring(0, 90, 9), new Spring(0, 80, 8), new Spring(0, 70, 7)]; this.capeZ = new Spring(0, 60, 8);
    blandos(this.n.rig, { ...Object.fromEntries(COLA.map(([k, c], i) => ['tail' + (i + 1), [i < 5 ? 'tail' + (i + 2) : [0, .13, .09], { k, c, aire: 1.0, tope: .85, suelo: .075, choca: i ? .055 : 0 }]])), earL: [[.03, .13, -.01], { k: 560, c: 17, aire: 1.6, tope: .65 }], earR: [[-.03, .13, -.01], { k: 560, c: 17, aire: 1.6, tope: .65 }], flequi: [[0, .09, -.05], { k: 520, c: 11, aire: 2.2, tope: .7 }] });
    { const I = this.n.rig.idx; this.n.rig.E.cuerpo = [[I.hips, [0, .06, .05], .235], [I.chest, [0, .13, .04], .235], [I.legL, [.02, -.10, .02], .15], [I.legR, [-.02, -.10, .02], .15], [I.head, [0, .20, .02], .30]]; } // la cola no atraviesa el cuerpo
    blandos(this.g.rig, { crest: [[0, .10, -.07], { k: 420, c: 13, aire: 2.4, tope: .8 }], tie1: ['tie2', { k: 85, c: 7, aire: 3, g: -9, tope: 1.2, choca: .020 }], tie2: [[0, -.10, .005], { k: 60, c: 5, aire: 4, g: -10, tope: 1.3, choca: .022 }], tail: [[0, -.04, -.28], { k: 320, c: 15, aire: 2, tope: .45 }], alaL: [[.04, -.20, -.12], { k: 620, c: 20, aire: 1.6, tope: .5 }], alaR: [[-.04, -.20, -.12], { k: 620, c: 20, aire: 1.6, tope: .5 }] });
    { const I = this.g.rig.idx; this.g.rig.E.cuerpo = [[I.body, [0, .165, .045], .130], [I.body, [0, .080, 0], .165]]; this.g.rig.E.frente = I.body; } // ni la corbata el pecho
    this.capa = new Capa(gl, this.n); this.brisa = [0, 0, 0];
    this.bajo = new Spring(0, 300, 16); this.incl = new Spring(0, 100, 11); this.lado = new Spring(0, 90, 11); this.va = [0, 0, 0]; this.pk = 0; this.py = [0, 0]; this.piso = null; this.suelo = null; // piso(x, z, y): {y, n} donde apoyar cada pie
    this.vira = 0; this.mira = null; this.miraG = null; this.my = 0; this.mp = 0; this.gy = 0; this.gp = 0; this.go = [0, 0, 0]; this.gv = [0, 0, 0]; this.gT = null;
    this.nN = new Spring(0, 240, 15); this.nG = new Spring(0, 340, 15); this.lN = new Spring(0, 160, 12); this.lG = new Spring(0, 240, 12); this.n.gol = new Spring(0, 150, 12); this.g.gol = new Spring(0, 330, 17); this.lastP = null; this.v = [0, 0, 0]; this.lastYaw = 0; this.wind = 0; this.gmat = m4.id();
    this.n.extra = (r, dt, f) => this.sec(r, dt, f); this.g.extra = (r, dt, f) => this.secG(r, dt, f); this.n.fin = (r, dt) => this.apoya(r, dt);
  }
  to(m, d = .12, h = 0) { if (this.mount === m && !this.free) return this; this.mA = m4.mul(m4.inv(this.n.mat), this.gmat); this.mount = m; this.mt = 0; this.md = d; this.mh = h; return this; }
  play(a, b, o) { if (a) this.n.play(typeof a === 'string' ? N[a] : a, o); if (b) this.g.play(typeof b === 'string' ? G[b] : b, o); return this; }
  olvida() { this.lastP = null; this.capa.olvida(); for (const r of [this.n.rig, this.g.rig]) for (const k in r.soft) r.soft[k].olvida(); this.n.exp.olvida(); this.g.exp.olvida(); this.gT = null; this.go = [0, 0, 0]; this.gv = [0, 0, 0]; this.va = [0, 0, 0]; this.incl.x = this.lado.x = this.bajo.x = this.incl.v = this.lado.v = this.bajo.v = 0; this.pk = 0; }
  // mientras otro habla: Nahu asiente despacio, Gavi a tirones y ladeando la cabeza
  oye(k, q) { const R = Math.random, s = () => R() < .5 ? -1 : 1; if (k !== 'nahu' && R() < .55) q.fin === '?' ? this.lN.kick(2.6 * s()) : this.nN.kick(3.2); if (k !== 'gavi' && R() < .7) R() < .45 || q.fin === '?' ? this.lG.kick(4.2 * s()) : this.nG.kick(q.fin === '!' ? -4.5 : 4.2); }
  // mientras habla: cada sílaba fuerte lleva su golpe de cabeza, de cejas y de manos. Nahu lo arrastra; Gavi lo clava
  habla(k, q) {
    const yo = k === 'nahu', a = yo ? this.n : this.g, E = a.exp, g = q.gol; if (q.so) { a.talk = q.ton ? .95 : .66; E.nu = q.nu; } if (!g) return;
    const up = q.fin === '?' ? -.6 : 1, z = (Math.random() - .5) * 1.7, f = q.fin === '!' ? 1.35 : 1; (yo ? this.nN : this.nG).kick((yo ? 2.9 : 5.4) * g * up); (yo ? this.lN : this.lG).kick((yo ? 2.0 : 3.6) * g * z); a.gol.kick((yo ? 12 : 21) * g * f); if (g > .5) { E.cej.kick((yo ? 11 : 17) * g * f); a.sq.kick(-(yo ? 1.7 : 2.4) * g * f); }
  }
  // hacia dónde girar la cabeza para mirar un punto (en el espacio de quien mira)
  haciaPunto(a, q) { const h = a.at('head', [0, .2, 0]), l = m4.dir(a.rig.E.I, v3.sub(q, h)), y = Math.atan2(l[0], l[2]); return abs(y) > 2.1 ? [0, 0] : [clamp(y, -1.05, 1.05), clamp(-Math.atan2(l[1], Math.hypot(l[0], l[2])), -.55, .60)]; }
  sec(r, dt, f) { // cara, mirada, antifaz y la mantita cosida (cuando está tumbado)
    const q = Math.min(dt, .05); if (this.fija) { const v = this.v, c = cos(this.yaw), s = sin(this.yaw), fw = v[0] * s + v[2] * c, sd = v[0] * c - v[2] * s, vy = v[1], w = this.wind, fl = sin(this.n.t * 13) * Math.min(.16, abs(fw) * .012 + abs(vy) * .008 + w * .1), h = r.idx.hips * 3, k = r.idx.chest * 3, pitch = r.rot[h] + r.rot[k] + r.rot[r.idx.root * 3], T = Math.max(-.06, clamp(fw * .085 + w, -.25, 1.15) + clamp(-vy * .07, -.5, 1.25) - pitch * .9); this.cape[0].t = T; this.cape[1].t = T * .5 + fl; this.cape[2].t = T * .35 - fl * 1.4; this.capeZ.t = clamp(-sd * .06, -.5, .5); const a = this.cape.map(k => k.step(q)), z = this.capeZ.step(q); r.r('cape1', a[0], 0, z * .5); r.r('cape2', a[1], 0, z * .5); r.r('cape3', a[2], 0, z * .5); }
    const m = this.mira ? this.haciaPunto(this.n, this.mira) : [0, 0]; this.my = damp(this.my, m[0], 7, q); this.mp = damp(this.mp, m[1], 7, q); { const n = this.nN.step(q), l = this.lN.step(q); r.r('head', this.mp * .7 + n * .7, this.my * .72, l * .7); r.r('neck', this.mp * .15 + n * .3, this.my * .22, l * .3); }
    this.n.exp.brow = this.brow || 0;
    this.mask = damp(this.mask, this.maskT, 14, q); if (this.mask > .002) { r.r('mask', this.mask * (this.maskK || .68), 0, 0); r.s('mask', 1 + .02 * this.mask, 1, 1 + .05 * this.mask); } this.lastYaw = this.yaw;
  }
  secG(r, dt, f) { const q = Math.min(dt, .05), m = this.miraG ? this.haciaPunto(this.g, this.miraG) : [0, 0]; this.gy = damp(this.gy, m[0], 13, q); this.gp = damp(this.gp, m[1], 13, q); r.r('head', this.gp * .8 + this.nG.step(q), this.gy * .9, this.lG.step(q)); }
  // después de mezclar: el cuerpo se inclina y se hunde, y las patas se quedan donde pisan (también en cuesta)
  apoya(r, dt) {
    const q = Math.min(dt, .05), H = r.idx.hips * 3, on = this.piso ? 1 : 0; this.pk = damp(this.pk, on, on ? 16 : 30, q); const b = this.bajo.step(q), li = this.incl.step(q), la = this.lado.step(q); if (this.pk < .02) { this.py[0] = this.py[1] = 0; return; }
    const M = this.n.mat, pies = ['L', 'R'].map(s => global(r, r.idx['foot' + s])), N2 = [null, null], base = this.p[1]; pies.forEach((A, i) => { let d = 0; if (this.piso) { const w = m4.pt(M, [A[12], A[13], A[14]]), f = this.piso(w[0], w[2], base); if (f) { d = clamp((f.y - base) / this.scale, -.30, .30); N2[i] = f.n; } } this.py[i] = damp(this.py[i], d, 20, q); });
    const k = this.pk, baja = Math.min(0, this.py[0], this.py[1]) * .85, mueve = abs(b) + abs(li) + abs(la) + abs(baja) > .004 || abs(this.py[0]) + abs(this.py[1]) > .006; if (!mueve) return;
    r.pos[H + 1] += (b + baja) * k; r.rot[H] += li * k; r.rot[H + 2] += la * k; r.pos[H + 2] -= li * k * .10;
    pies.forEach((A, i) => { const s = i ? 'R' : 'L', x = i ? -1 : 1, T = [A[12], A[13] + this.py[i] * k, A[14]]; let F = new Float32Array([A[0], A[1], A[2], A[4], A[5], A[6], A[8], A[9], A[10]]); if (N2[i] && A[13] < .24) { const n = N2[i], c = cos(this.yaw), s2 = sin(this.yaw), f = clamp(1 - (A[13] - .13) / .1) * k, px = Math.atan2(n[0] * s2 + n[2] * c, n[1]) * f, pz = -Math.atan2(n[0] * c - n[2] * s2, n[1]) * f, Q = giro3(px, 0, pz), o = new Float32Array(9); for (let c3 = 0; c3 < 3; c3++) for (let j = 0; j < 3; j++) o[c3 * 3 + j] = Q[j] * F[c3 * 3] + Q[3 + j] * F[c3 * 3 + 1] + Q[6 + j] * F[c3 * 3 + 2]; F = o; } const R0 = global(r, 0), I0 = m4.inv(R0), T0 = m4.pt(I0, T), F0 = new Float32Array(9); for (let c3 = 0; c3 < 3; c3++) { const w = m4.dir(I0, [F[c3 * 3], F[c3 * 3 + 1], F[c3 * 3 + 2]]); F0.set(w, c3 * 3); } llega(r, 'leg' + s, 'shin' + s, 'foot' + s, T0, { polo: [.3 * x, 0, 1], polo0: [0, 0, 1], est: .08, F: F0 }); });
  }
  update(dt, pn = null, pg = null) {
    if (dt > 0) { if (this.lastP) { const v = v3.mul(v3.sub(this.p, this.lastP), 1 / dt); if (v3.len(v) < 60) this.v = v3.damp(this.v, v, 24, dt); else this.capa.olvida(); const c = cos(this.yaw), s = sin(this.yaw), a = v3.mul(v3.sub(this.v, this.va), 1 / dt); this.va = this.v; const af = a[0] * s + a[2] * c, al = a[0] * c - a[2] * s; this.incl.t = clamp(af * .0105, -.42, .42); this.lado.t = clamp(-al * .006, -.22, .22); } else this.va = this.v; this.lastP = this.p.slice(); }
    const n = this.n, g = this.g, y = this.suelo ?? -1e9; this.suelo = null; this.fija = !!n.anim?.fija || !!this.cosida; n.suelo = g.suelo = y; n.place(this.p, this.yaw, this.scale, this.rx, this.rz); n.update(dt, pn);
    if (!this.fija) { const w = this.wind, t = n.t, c = cos(this.yaw), s = sin(this.yaw); this.brisa = [-s * w * 7 + .5 * noise2(t * .7, 3), .25 * noise2(t * .9, 7) + w, -c * w * 7 + .5 * noise2(t * .6, 11)]; n.viento = g.viento = this.brisa; this.capa.paso(this.hide ? 0 : dt, n.mat, { y, s: this.scale, viento: this.brisa, pos: this.p }); } else this.capa.olvida();
    const sq = g.sq.x, w = 1 / Math.sqrt(Math.max(.2, sq));
    if (this.free) { const F = this.free; m4.trs(F.p, [F.rx || 0, F.yaw || 0, F.rz || 0], [w * (F.s || 1), sq * (F.s || 1), w * (F.s || 1)], this.gmat); g.mat.set(this.gmat); g.update(dt, pg); this.gT = null; return this; }
    { const q = n.anim?.recto ? 1 : 0; this.rec = dt > 0 ? damp(this.rec || 0, q, 15, dt) : this.rec || 0; } let M = this.mountM(this.mount); if (this.mt < this.md) { this.mt += dt; const t = clamp(this.mt / this.md), e = 1 - (1 - t) ** 2; M = mixM(this.mA, M, e); if (this.mh) M[13] += sin(t * PI) * this.mh; } m4.mul(n.mat, M, this.gmat);
    // cogido con muelle: la inercia lo saca de su sitio y lo inclina
    const m = MOUNT[this.mount].m || 0, T = [this.gmat[12], this.gmat[13], this.gmat[14]]; if (m && this.gT && dt > 0) { const q = Math.min(dt, .05), nn = Math.ceil(q / .008), h = q / nn, vt = v3.mul(v3.sub(T, this.gT), 1 / dt), ac = v3.mul(v3.sub(vt, this.gvt || vt), 1 / dt); this.gvt = vt; for (let k = 0; k < nn; k++) for (let i = 0; i < 3; i++) { this.gv[i] += (-430 * this.go[i] - 21 * this.gv[i] - clamp(ac[i], -90, 90) * .55) * h; this.go[i] = clamp(this.go[i] + this.gv[i] * h, i === 1 ? -.06 : -.13, .15); } const o = v3.mul(this.go, m), l = m4.dir(m4.inv(this.gmat), o); m4.mul(m4.trs(o), this.gmat, this.gmat); m4.mul(this.gmat, m4.trs([0, 0, 0], [clamp(l[2] * 2.6, -.4, .4), 0, clamp(-l[0] * 2.6, -.4, .4)]), this.gmat); } else if (!m) { this.go = [0, 0, 0]; this.gv = [0, 0, 0]; } this.gT = T;
    // su cabeza no se mete en la de Nahu: si se acercan de más, Gavi se aparta
    if (this.mount === 'back') { const a = n.at('head', [0, .20, -.02]), b = m4.pt(this.gmat, this.cab ||= [0, .455, .03]), d = v3.sub(b, a), l = v3.len(d), D = (this.sepa ?? .30) * this.scale; if (l < D) { const e = v3.norm([d[0] * .5, Math.max(d[1], .12), d[2]]); for (let i = 0; i < 3; i++) this.gmat[12 + i] += e[i] * (D - l); } }
    m4.mul(this.gmat, m4.trs([0, 0, 0], [0, 0, 0], [w, sq, w]), g.mat); g.update(dt, pg); return this;
  }
  mountM(k) { const m = MOUNT[k], r = this.n.rig; if (k === 'back' && this.rec > .01) { const Q = m4.mul(r.W[r.idx.chest], m4.trs(m.p, m.r)), p = [Q[12], Q[13] - .02 * this.rec, Q[14]]; return mixM(Q, m4.trs(p, [.10, this.vira, 0]), this.rec); } if (!m.b) return m4.trs(m.p, m.r); if (!m.flat) { const Q = m4.mul(r.W[r.idx[m.b]], m4.trs(m.p, m.r)); return k === 'back' && abs(this.vira) > .01 ? m4.mul(Q, m4.trs([0, 0, 0], [0, this.vira, 0])) : Q; } const p = r.at(m.b, m.p); return m4.trs(p, k === 'gun' ? [m.r[0] - (this.gunE || 0), 0, 0] : m.r); }
  draw(o) { if (this.hide) return; const n = this.n; n.draw(o, this.fija ? null : sinCapa); if (!this.fija) this.capa.draw({ tint: n.tint, flash: n.flash > 0 ? [1, 1, 1, n.flash * .7] : null, ...o }); if (!this.hideG) this.g.draw(o); }
}

// Personajes: miran al dúo cuando se acerca, hablan con su voz y cada gesto tiene su cara.
import { Ent, near } from './cosas.js'; import { Actor } from '../actor.js'; import { animOf } from '../chars/gente.js'; import { FACE } from '../scene.js'; import { LABIOS } from '../actua.js'; import { v3, m4, clamp, lerp, damp, dampA, wrap, sin, cos, PI, abs, Spring } from '../math.js'; import { vuelca } from './vuelca.js'; import { marco } from '../encuadre.js'; import { vive, pega, salta, haz, ANTES } from '../vida.js';
const TOP = { ojeriza: ['head', [0, .75, .1]], pausa: ['head', [0, .48, .1]], nana: ['head', [0, .72, 0]], oveja: ['head', [0, .42, 0]], abuelo: ['root', [0, 21, -56]], sol: ['body', [0, 5, 5]], despertaton: ['body', [0, .85, 0]], gallito: ['head', [0, .4, 0]], moka: ['top', [0, .9, 0]], trompetijo: ['head', [0, .3, 0]] };
const RATE = { pausa: .30, ojeriza: 1.1, nana: .72, abuelo: .5, oveja: 1, sol: .7 }, SEAM = { ojeriza: [1.0, .5, 1.5], pausa: [.9, .6, .3], nana: [.4, 1.2, .5], abuelo: [.9, .7, .6], oveja: [1.1, 1.0, 1.2], sol: [1.9, 1.1, .3] };
// lo que dice cada cual si le cae un zarpazo
const QUEJA = { nana: ['¡Niño! Esas *manos*.', 'A tu abuela no se le pega. Se le da un *beso*.', 'Una más y te quedas sin *nana*.'], espanta: ['¡Ay! ¿Así se hace? ¿Así se da *miedo*?', 'Cuidado, que se me sale la *paja*.', 'Tú sí que sabes *asustar*.'], marisol: ['¡Oye! Que me *despeinas*.', 'Ni pegándome dejo de *mirarlo*.'], mirasol: ['¿Y esos *modales*?', 'Las manos en los *bolsillos*, guapo.'], solete: ['¡Ay! ¡Se lo digo a *mis hermanas*!', '¡Otra vez! ¡Que casi *miro* para otro lado!'], expres: ['¡Ay! ¿Otra? ¡Venga! ¡*Otra*!', '¡Eso despierta! ¡Y yo ya estaba *despierto*!'], somier: ['¡*Boing*! Que son muelles *viejos*, grumete.', 'Por menos he mandado a gente a hacer la *cama*.'], gaviota: ['¡Oiga! Que estoy *trabajando*.', 'Eso es un *cero*. Un cero con *plumas*.'], izquierdo: ['¡Cuidado, que me haces una *carrera*!', 'A un calcetín solo no se le *pega*.'], gallina: ['¡A mí no! ¡Al *tenor*!', 'Guárdate eso para el del *megáfono*.'] }, DUERME = ['~Mmmf~… cinco *minutitos*…', '~No~… ~hoy es domingo~…', '~Baja la persiana~…'];
// lo que sabe hacer cualquiera que hable. Le hacen falta a (actor con intérprete), set(k), base, mood0 y voz
export const HABLA = {
  // la frase manda sobre la boca y el cuerpo
  voice(c, q) { this.G.snd.voice(this.voz, c, q); this.a.int.dice(q); },
  cara(g, e) { const { lx, ly, ...f } = FACE[g] || {}, I = this.a.int; I.gs = g; I.gt = 0; I.ri = 0; this.a.mood({ ...this.mood0, ...f, ...(e || {}) }); I.Lt = (g !== 'neutral' && LABIOS[g]) || this.labios || I.F.labios || LABIOS.neutral; if (lx) I.desvia(1.0, [lx, ly]); },
  act(g, o = {}) { this.busy = true; this.oyendo = null; const I = this.a.int, F = I.F; I.empieza(); I.tras(F.retraso || 0, () => { this.cara(g || 'neutral', o.e); if (g) this.set('t_' + g); }); },
  // a veces se le escapa algo antes de empezar: dos veces seguidas lo mismo, no
  antes(g, str, o) { if (o.auto || o.speed || !ANTES[g] || this.uj === g || Math.random() > .6 || /^[¡~…]/.test(str) || this.a.int.F.retraso) { this.uj = null; return 0; } this.uj = g; return ANTES[g](this); },
  gesto(g) { this.a.int.tras((this.a.int.F.retraso || 0) * .6, () => { this.cara(g); this.set('t_' + g); }); },
  acaba() { this.a.int.acaba(); },
  // escuchar
  listen(w) { this.a.int.calla(); this.set(this.base || 'idle'); this.cara('neutral'); this.oyendo = w || 1; }, hush() { },
  quiet() { this.busy = false; this.hablo = 1; this.oyendo = null; this.a.int.calla(); this.set(this.base || 'idle'); this.cara('neutral'); },
};
export class Npc extends Ent {
  init() { this.a = new Actor(this.G.gl, this.m); this.yaw0 = this.yaw_ = this.o.yaw || 0; if (Object.hasOwn(this, 'yaw')) delete this.yaw; this.s = this.o.s || 1; this.r = this.o.r ?? .6; this.h = this.o.h || 1.6; this.solid = this.o.solid ?? this.r > 0; this.rate = this.o.rate || RATE[this.m] || 1; this.seam = this.o.seam || SEAM[this.m]; this.ur = this.o.ur || 2.4; this.sr = this.o.sr ?? (this.r > 0 ? this.r * 1.25 : 0); this.base = this.o.base || 'idle'; this.mood0 = this.o.mood || {}; this.set(this.base); this.a.mood(this.mood0); this.look = this.o.look ?? 1; this.arg = this.a.a; this.ojo = 0; this.pr = 6.5; if (this.m === 'abuelo') this.sr = 0; }
  set(k, o = {}) { this.k = k; const I = this.a.int; I.reposo = animOf(this.m, this.base); this.a.play(animOf(this.m, k), { fade: .18, restart: true, ...o }); Object.assign(this.a.a, this.keep || {}); return this; }
  yaw() { return this.yaw_; } get voz() { return this.o.voice || this.m; }
  head() { const [b, o] = this.o.top || TOP[this.m] || ['root', [0, 1.6, 0]]; return this.a.at(b, o); }
  // la misma cabeza en postura de reposo: un encuadre no puede depender del gesto de ese instante
  firme() { if (this.head !== Npc.prototype.head) return this.head(); const [b, o] = this.o.top || TOP[this.m] || ['root', [0, 1.6, 0]], M = this.a.rig.M, i = M.bones.indexOf(b); return m4.pt(m4.trs(this.p, [this.rx || 0, this.yaw_, this.rz || 0], this.s), v3.add(i < 0 ? [0, 0, 0] : M.piv[i], o)); }
  // a quién mira: a quien habla, al dúo si anda cerca y, de vez en cuando, a sus cosas
  atiende(dt, d) {
    const I = this.a.int, G = this.G, D = G.pl.d; I.mira = null; if (this.fijaEn) { I.mira = this.fijaEn(); return; } if (!this.look || this.k === 'sleep' || this.base === 'sleep') return; const w = this.oyendo; if (w && w !== 1 && w.head) { I.mira = w.head(); return; } { const q = G.scene?.last; if (q && q !== this && !this.busy && d < 9 && q.head) { I.mira = q.head(); return; } }
    if ((this.ojo -= dt) < 0) { const cerca = d < 4.5 || this.busy; this.va = cerca ? Math.random() < .82 : Math.random() < .5; this.ag = Math.random() < .28; this.ojo = this.va ? 1.6 + Math.random() * 3 : .8 + Math.random() * 1.8; } if (d > 10 && !this.busy) return; if (!this.va && !this.busy) return; I.mira = (this.ag && !D.free ? D.g : D.n).at('head', [0, .2, .1]);
  }
  update(dt) {
    this.t += dt; const G = this.G, p = G.pl.p; this.think?.(dt); const d = v3.distXZ(p, this.p), A = this.a.a; this.atiende(dt, d); vive(this, dt, d); if (this.keep) Object.assign(A, this.keep); if (this.turn) { const a = Math.atan2(p[0] - this.p[0], p[2] - this.p[2]); if (d < 6 || this.busy) this.yaw_ = dampA(this.yaw_, a, 4, dt); else this.yaw_ = dampA(this.yaw_, this.yaw0, 2, dt); }
    if (this.sus > 0 && (this.sus -= dt) <= 0 && !this.busy) this.a.mood(this.mood0); if (this.tx) { this.tx.step(dt); this.tz.step(dt); }
    this.a.update(dt, this.ph ?? null); const br = this.bob ? sin(this.t * this.bob) * .05 : 0; this.a.place([this.p[0], this.p[1] + br, this.p[2]], this.yaw_ + (this.ry || 0), this.s, (this.rx || 0) + (this.tx ? clamp(this.tx.x, -.35, .35) : 0), (this.rz || 0) + (this.tz ? clamp(this.tz.x, -.35, .35) : 0)); }
  // vencerse hacia donde va el golpe
  empuje(dir, f = 3) { if (!this.tx) { this.tx = new Spring(0, 150, 8); this.tz = new Spring(0, 150, 8); } const [a, b] = vuelca(this.yaw_, dir[0], dir[2], f); this.tx.kick(a); this.tz.kick(b); }
  // respingo, cara de susto y a protestar. Si duerme, ni se entera
  hit(d, kind, dir) { const G = this.G; if (G.mode !== 'play' || !(this.r > 0) || this.manso || this.hid || (this.qi || 0) > this.t) return false; this.qi = this.t + .22; const pipa = kind === 'pipa', H = this.h * .45, duerme = this.base === 'sleep', c = [this.p[0] - dir[0] * this.r * .8, this.p[1] + Math.min(H, 1.1), this.p[2] - dir[2] * this.r * .8]; this.empuje(dir, pipa ? 1 : 3.2); this.a.sq.x = pipa ? .94 : .80; this.a.sq.kick(pipa ? 1 : 3); if (!pipa) { G.fx.impacto(c, dir, .5, { relleno: 0 }); G.snd.play('zurra', { p: this.p, v: .55, r: 1.25 }); } if (!duerme) { this.sus = .55; this.a.mood({ ...this.mood0, mood: 'tiny', lid: 0 }); }
    const Q = duerme ? DUERME : QUEJA[this.m]; if (Q && !G.bk && (this.qt ?? -99) < this.t - 4) { this.qt = this.t; this.qn = (this.qn ?? -1) + 1; G.bark(this, Q[this.qn % Q.length], 1.4); } return true; }
  // hacia dónde tendrá la cara cuando hable con el dúo: el plano se busca desde ahí, no desde los hombros
  frente() { const y = this.yaw(), p = this.G.pl.p, a = wrap(Math.atan2(p[0] - this.p[0], p[2] - this.p[2]) - y), F = this.a.int.F, L = (F.giro || [1.05])[0]; return !this.look || abs(a) > 2.2 ? y : this.turn ? y + a : y + clamp(a * (F.parte ?? .78), -L, L) * .85; }
  marco() { return marco(this); } contagio(p) { return pega(this, p); } hace(que, i) { return haz(this, que, i); } pound(p) { salta(this, p); }
  get use() { return this.talk && !this.mute ? () => this.G.play(s => this.talk(s, this)) : null; }
  useAt() { return this.head(); }
  draw() { this.a.draw(this.o.draw); this.after?.(); } drawFx(gl, fx) { this.fxd?.(gl, fx); const m = this.a.int.man; if (m?.fx) { fx.basis(); m.fx(this, m.t, fx); } }
}
for (const k in HABLA) Npc.prototype[k] = HABLA[k];
// número cosido en el lomo de las ovejas
export function stamp(G, e, n, off, s = .3) { if (G.gl.sm) return; const B = G.fx.cu, ui = G.ui, f = 't', a = e.a, pv = a.rig.M.piv[a.rig.idx.body]; for (const sd of [1, -1]) { const g = G.ui.glyph(String(n), f); if (!g) return; const w = s * g.w / 32, h = s, P = (x, y) => a.at('body', [off[0] * sd - pv[0], off[1] + y - pv[1], off[2] - x * sd - pv[2]]); const c = [2, 1.75, 1.1]; B.quad(P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), c, 1, g.l, g.uv); } }

// La Puerta Bostezona: una losa con cara que solo se abre si le entra sueño. Sin zetas se aburre; si las huele, cabecea.
// Al abrirse se queda frita con la boca abierta y la lengua fuera, y por ahí se pasa.
import { letras, mayus } from '../letras.js'; import { Ent } from './cosas.js'; import { Actor, K } from '../actor.js'; import { animOf } from '../chars/gente.js'; import { Mover } from '../collide.js'; import { HABLA } from './gente.js'; import { suelta } from '../vida.js'; import { sabe } from '../poderes.js'; import { bache } from '../cuerpo.js'; import { v3, m4, max, min, sin, smooth } from '../math.js';
const R = Math.random, TOC = ['¡Ay! {angry}Se *llama* antes.', 'Soy de piedra. No siento *nada*. {sad}Ay.', 'A golpes no. {sleepy}A *zetas*.'];
// aguanta, se le escapa, vuelve a aguantar… y ya no puede más
const BOS = [[0, .02], [.34, .06], [.62, .20], [.95, .04], [1.30, .08], [2.22, 1.10], [2.55, .96], [2.9, 1]];
// husmea dos veces y se le cierran los ojos
const HUSMEA = { d: 2.1, fn(r, t, a, A) { const s = bache(t, .08, .38) + bache(t, .48, .82), k = smooth(.85, 1.2, t) * (1 - smooth(1.7, 2.1, t)); r.t('sup', 0, .07 * s - .03 * k, 0); r.r('sup', -.05 * s + .04 * k, 0, .03 * k); for (const b of ['browL', 'browR']) r.t(b, 0, .16 * s + .10 * k, 0); a.lid = max(.3 * s, .98 * k); A.talk = max(A.talk, .55 * k); }, ev: [[.08, e => e.suena('suspiro', 2.3)], [.48, e => e.suena('suspiro', 2.5)], [1.0, e => suelta(e, 'a', { fin: '…', du: .5, ton: .8 })]] };
// le viene el bostezo… le viene… y se le va
const CASI = { d: 3.3, fn(r, t, a, A) { const k = K(t, [[.1, 0], [1.3, 1], [1.7, 1.05], [1.95, 0]]), p = smooth(2.0, 2.3, t) * (1 - smooth(2.9, 3.3, t)); r.t('sup', 0, .06 * k + sin(t * 23) * .008 * k - .05 * p, 0); r.t('browL', 0, .24 * k - .05 * p, 0); r.t('browR', 0, .20 * k - .05 * p, 0); r.r('browL', 0, 0, -.30 * p); r.r('browR', 0, 0, .30 * p); a.lid = max(.80 * k, .45 * p); if (p > .1) { a.mx = -.6 * p; a.my = -.5 * p; } A.talk = max(A.talk, .8 * k); }, ev: [[.5, e => suelta(e, 'a', { fin: '…', du: .9, ton: .7 })], [2.05, e => e.suena('suspiro', .7)]] };
export class Puerta extends Ent {
  init() { this.m = 'puerta'; this.voz = 'puerta'; this.base = 'idle'; this.a = new Actor(this.G.gl, 'puerta'); this.yaw = this.o.yaw || 0; this.key = this.L.name + '.' + this.id0; this.open = !!this.G.save.open[this.key]; this.oq = this.open ? 1 : 0; this.tem = this.ce = 0; const mv = this.mv = Mover.box(2.2, 2.4, .7, 2, 2.4); mv.set(m4.trs(this.p, [0, this.yaw, 0])); mv.set(mv.m); mv.off = this.open; this.L.col.movers.push(mv); this.ur = 4; this.r = 1.5; this.hh = 2.2; this.tm = 1.6; this.rate = .66; this.seam = [.8, .8, 1.1]; this.v = -1; this.set('idle'); this.duerme(this.open); }
  set(k) { this.k = k; this.a.int.reposo = animOf('puerta', 'idle'); this.a.play(animOf('puerta', k), { fade: .18, restart: true }); return this; }
  duerme(si) { this.mood0 = si ? { lid: .97, low: .1 } : { lid: .62 }; this.a.mood(this.mood0); }
  P(q) { return m4.pt(m4.trs(this.p, [0, this.yaw, 0]), q); } head() { return this.P([0, 4.9, .8]); } useAt() { return this.P([0, 6.9, 0]); } frente() { return this.yaw; } marco() { const c = this.P([0, 3.3, 1.15]); return { c, r: 1.5, lo: c[1] - 2.3, hi: c[1] + 2.5 }; }
  get use() { return this.open ? null : () => this.go(); } suena(k, r) { if (this.G.mode === 'play') this.G.snd.play(k, { p: this.p, v: .30, r }); }
  // a quien le pega le contesta. La losa ni se inmuta: los arañazos se quedan en ella
  hit(d, kind) { const G = this.G; if (this.open || G.mode !== 'play' || (this.qi || 0) > this.t) return false; this.qi = this.t + .3; this.a.sq.kick(kind === 'pipa' ? .6 : 1.6); this.a.int.respingo(1.2); this.sus = .6; this.a.mood({ ...this.mood0, mood: 'tiny', lid: 0 }); if (!G.bk && (this.qt ?? -99) < this.t - 5) { this.qt = this.t; this.qn = (this.qn ?? -1) + 1; G.bark(this, TOC[this.qn % TOC.length], 1.5); } return false; }
  go() {
    const G = this.G, n = G.zetas(), I = this.a.int, p = G.pl.p, ld = m4.pt(m4.inv(m4.trs(this.p, [0, this.yaw, 0])), p)[0] < 0 ? -1 : 1;
    return G.play(async s => {
      const to = this.P([ld * 2.0, 0, 4.4]), cam = { a: -ld * .40, k: 1.26, up: -.62, blend: .5 }; s.shot(this, cam); await s.walk(to, { v: 4.2, near: .3, yaw: Math.atan2(this.p[0] - ld * .4 - to[0], this.p[2] - to[2]) });
      if (this.pide && !sabe(G, this.pide.k)) { for (const [i, [w, t, a, ve]] of this.pide.di.entries()) { ve?.(s, this.L); await s.say(w || this, t, { a, ...(ve ? { low: 1 } : i ? { shot: w ? { blend: .35 } : { ...cam, blend: 0 } } : {}) }); } return; }
      if (n < this.need) { await s.say(this, this.line || `*${mayus(letras(this.need, 1))} zetas*. {facepalm}Con menos no me entra ni el sueño.`, { a: 'think' }); await s.say('gavi', `Llevamos ${letras(n, 1)}. {point}Nos falta${this.need - n > 1 ? 'n' : ''} *${letras(this.need - n, 1)}*, {happy}por si no sabes restar.`, { a: 'shrug', shot: { blend: .3 } }); return; }
      await s.say(this, this.line2 || 'Uy… uy, {happy}qué bien huele eso… {sleepy}~ya me viene~…', { a: 'surprise' }); this.act('sleepy', { e: { lid: .45 } }); I.calla();
      // se las traga una a una, y a cada trago le pesa más el párpado
      await s.tween(.3, k => { this.oq = .13 * k; }); const src = G.pl.d.n.at('head', [0, .4, 0]), boca = this.P([0, 2.4, .3]); for (let i = 0; i < 9; i++) { G.fx.add({ p: src.slice(), v: v3.mul(v3.sub(boca, src), 1.9), life: .52, s0: .2, s1: .3, a1: 1, l: 'zeta', c: [1.5, 1.2, 1.9], rot: i }); G.snd.play('zeta', { n: i }); I.tras(.5, () => { this.a.sq.kick(1.3); I.asiente(.7); this.a.want.lid = min(.95, .45 + i * .06); }); await s.wait(.075); } await s.wait(.48);
      await s.tween(.2, k => { this.oq = .13 * (1 - k); }); G.snd.play('plop', { v: .4, r: .5 }); this.cara('surprise', { lid: .1 }); s.shot(this, { a: -ld * .34, k: 1.38, up: -.75, blend: 1.7 }); let t0 = 0; const pasa = (t, q) => t0 < q && t >= q;
      await s.tween(2.9, (_, q) => { const t = q * 2.9; this.oq = K(t, BOS); this.tem = .05 * bache(t, .1, 1.35) + .05 * bache(t, 1.35, 2.4); this.ce = .30 * smooth(.2, .6, t) * (1 - smooth(2.4, 2.9, t)); if (pasa(t, .30)) suelta(this, 'a', { du: .35, fin: '…', ton: .7, lejos: 30 }); if (pasa(t, .95)) { this.a.mood({ mood: 'shut' }); G.snd.play('bostezon'); } if (t > 1.45 && t < 2.3 && R() < .5) G.fx.ringDust(this.P([(R() - .5) * 5, .1, .7]), 2, .3, 2, .4); if (pasa(t, 1.6)) G.cam.shake(.10, .9); if (pasa(t, 1.95)) G.snd.play('sabana', { v: .5, r: .8 }); if (pasa(t, 2.25)) { G.snd.play('losa'); G.cam.shake(.26, .35); this.a.sq.kick(-2.2); G.fx.ringDust(this.P([0, .1, 1.2]), 14, 1.2, 5, .5); } t0 = t; }, x => x);
      this.tem = this.ce = 0; this.open = true; this.mv.off = true; G.save.open[this.key] = 1; G.store(); this.duerme(true); await s.wait(.7); for (const [k, x, o] of this.coda || []) await s.say(k, x, o);
    }, { bars: 1 });
  }
  update(dt) {
    this.t += dt; const G = this.G, I = this.a.int, d = v3.distXZ(G.pl.p, this.p), play = G.mode === 'play', frita = this.open && !this.shut, A = this.a.a; I.mira = !frita && (d < 9 || this.busy) ? G.pl.d.n.at('head', [0, .25, .1]) : null;
    if (this.sus > 0 && (this.sus -= dt) <= 0 && !this.busy) this.a.mood(this.mood0);
    if (!this.open && !this.busy) { const v = d < 9 ? G.zetas() >= this.need ? 2 : 1 : 0; if (v !== this.v) { if (this.v === 0) I.respingo(.8); this.v = v; this.mood0 = { lid: [.96, .48, .72][v] }; this.a.mood(this.mood0); } if (play && v && !G.bk && (this.tm -= dt) < 0) { this.tm = v > 1 ? 3.4 + R() * 1.6 : 6 + R() * 4; const m = v > 1 ? HUSMEA : CASI; I.haz(m.fn, m.d, { ev: m.ev, e: this }); } }
    if (frita && play && d < 16 && (this.tz = (this.tz ?? 1) - dt) < 0) { this.tz = 2.6; G.fx.add({ p: this.P([.9, 4.7, .9]), v: [.25, .6, 0], life: 2, s0: .12, s1: .34, a0: .9, a1: 0, l: 'zeta', c: [1.2, 1.05, 1.6], sw: .5, k: .4 }); } if (this.shut && this.v !== 3) { this.v = 3; this.a.mood({ mood: 'tiny', lid: 0 }); } else if (frita && this.v !== 4) { this.v = 4; this.duerme(true); }
    A.o = this.oq + (frita ? sin(this.t * 1.35) * .016 : 0); A.len = smooth(.55, 1, this.oq); A.tem = this.tem; A.ce = this.ce; this.a.update(dt); this.a.place(this.p, this.yaw, 1);
  }
  draw() { this.a.draw(); }
  drawFx() { if (this.open || this.G.mode !== 'play') return; const G = this.G; if (v3.dist(this.p, G.pl.p) > 24) return; G.ui.world(String(this.need), this.P([0, 6.75, .4]), .9, G.zetas() >= this.need ? [1.2, 2, .8] : [1.75, 1.35, 2]); }
}
for (const k in HABLA) Puerta.prototype[k] = HABLA[k];

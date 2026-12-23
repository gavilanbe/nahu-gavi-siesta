// Quien vive detrás de cada puerta. Espían por el ventanillo, se asoman a protestar por el ruido y, si se llama, atienden.
// De noche se quedan dormidos con la cabeza fuera, que ya era hora.
import { Npc } from './gente.js'; import { marco } from '../encuadre.js'; import { novedad } from '../noticias.js'; import { v3, m4, lerp, sin, cos, PI, ease } from '../math.js';
const R = Math.random;
// lo que sueltan cuando algo cae cerca y cuando la puerta se lleva un zarpazo
const RUIDO = { marmota: ['¡*Chsss*!', '¿Quién da esos *saltos*?', '¡Que aquí hay gente *intentándolo*!'], liron: ['¿Eso han sido las *cinco*?', '¡Una campanada! {sad}Ah, no. Un *gato*.', '¿Ya? {sad}¿*Tampoco*?'], tronco: ['¿Eso ha sido un *hacha*?', 'Un respeto a la *madera*, hombre.', 'Y luego dicen que el que cruje soy *yo*.'] };
const GOLPE = { marmota: ['¡Mi *puerta*!', 'Con los nudillos, animal. Con los *nudillos*.'], liron: ['¡Que se me para el *reloj*! {happy}…¿Se ha *movido*?', '¡Ay! ¡Ya *abro*, ya abro!'], tronco: ['¡La puerta no! ¡Que es mi *primo*!', '¡*Primo*! ¿Estás bien?'] };
const SEAM = { marmota: [.45, .78, 1.35], liron: [1.55, 1.05, .30], tronco: [.95, .62, 1.40] }, RATE = { marmota: .95, liron: 1.25, tronco: .80 };
export class Vecino extends Npc {
  init() { this.o = { ...this.o, r: 0, ur: 2.2, top: ['head', [0, .42, .1]], seam: SEAM[this.m], rate: RATE[this.m] }; super.init(); this.id = this.m; this.est = 'dentro'; this.keep = { sal: 0, hoja: 0, est: 1 }; this.tq = 2 + R() * 4; this.te = 0; this.to = 0; this.pr = 8; this.hh = 1.2; this.q = this.hueco; this.cam0 = { a: .46, k: 1.12 }; if (this.m === 'tronco') this.a.tint = [1.5, 1.42, 1.34, 1]; this.nr = this.ng = -1; }
  // ---- el ventanillo
  abre(sal = 1, hoja = 1, v = .5) { this.keep.hoja = hoja; this.ts = sal; this.to = .09; this.G.snd.play('valla', { p: this.q, v, r: 1.5 }); }
  asoma(te = 2.4) { this.est = 'fuera'; this.te = te; this.abre(); this.G.snd.play('pum', { p: this.q, v: .5, r: 1.35 }); this.G.fx.dust?.(this.q, 3, .15); }
  espia() { this.est = 'espia'; this.te = 1.6 + R() * 1.8; this.a.mood({ ...this.mood0, lid: .10 }); this.abre(.44, .52, .22); }
  cierra(v = 1) { this.est = 'dentro'; this.keep.sal = 0; this.to = 0; this.tq = 6 + R() * 8; this.a.int.tras(.13, () => { this.keep.hoja = 0; this.G.snd.play('pum', { p: this.q, v: .32 * v, r: 1.6 }); }); }
  libra() { return this.est === 'fuera'; } P(k, x = 0) { const a = this.yaw_, q = [this.p[0] + sin(a) * k + cos(a) * x, 0, this.p[2] + cos(a) * k - sin(a) * x]; q[1] = this.L.ground(q[0], q[2], this.p[1] + 1.5); return q; }
  // salen a protestar: por un porrazo cerca o por uno en la puerta
  protesta(L, i, g) { const G = this.G; if (this.base === 'sleep') return super.hit(1, 'claw', [0, 0, 1]); if (G.bk || (this.qt ?? -99) > this.t - 3.5) return; this.qt = this.t; if (this.est !== 'fuera') this.asoma(2.2); else this.te = 2.2; this.cara(g); this.set('t_' + g); G.bark(this, L[i % L.length], 1.5); }
  pound() { if (this.G.mode === 'play') this.protesta(RUIDO[this.m], ++this.nr, { marmota: 'chsss', liron: 'uy', tronco: 'surprise' }[this.m]); }
  hit() { if (this.G.mode === 'play') this.protesta(GOLPE[this.m], ++this.ng, this.m === 'liron' ? 'uy' : 'angry'); this.toc = .10; return false; }
  quiet() { super.quiet(); this.te = .55; }
  acaba() { super.acaba(); if (!this.busy) this.te = 1.7; }
  useAt() { return [this.p[0], this.p[1] + 2.9, this.p[2]]; } firme() { return this.head(); } marco() { return marco({ a: this.a, p: this.q, yaw: this.yaw_, s: this.s }); }
  // ---- llamar a la puerta
  async ponte(s) { this.plano(s); await s.walk(this.P(1.9), { v: 4, yaw: this.yaw_ + PI }); }
  plano(s) { const a = this.yaw_ + .82, p = this.p; s.cam([p[0] + sin(a) * 5.0, p[1] + 1.95, p[2] + cos(a) * 5.0], [p[0] + sin(this.yaw_) * .15, p[1] + 1.42, p[2] + cos(this.yaw_) * .15], .8, .45); }
  get use() { return this.base === 'sleep' ? () => this.G.play(s => this.talk(s, this)) : () => this.go(); }
  go() {
    const G = this.G, pl = G.pl, kv = 'v.' + this.m, n = G.flag(kv) || 0, nu = n ? novedad(G, this.m) : null, L = nu || this.txt[n < this.txt.length ? n : 1 + (n - 1) % (this.txt.length - 1)]; if (!nu) G.flag(kv, n + 1);
    return G.play(async s => {
      this.busy = true; this.plano(s);
      if (this.est === 'fuera') await s.walk(this.P(1.9), { v: 4, yaw: this.yaw_ + PI });
      else {
        if (this.est === 'espia') this.cierra(1.4); await s.walk(this.P(.22, .22), { v: 4, yaw: this.yaw_ + PI, near: .1 });
        // toc, toc… nada… y de golpe se abre en las narices
        pl.d.play('llama', null, { fade: .12, restart: true }); for (const t of [.27, .17]) { await s.wait(t); this.toc = .09; G.snd.play('tabla', { p: this.q, v: .55, r: 1.5 }); G.fx.dust?.(this.q, 2, .10); } await s.wait(.62);
        this.asoma(9); G.cam.shake(.07, .12); pl.d.play('t_surprise', 't_surprise', { fade: .06, restart: true }); pl.d.n.sq.kick(3); const a = pl.p.slice(), b = this.P(1.9); await s.tween(.26, k => { pl.p[0] = lerp(a[0], b[0], k); pl.p[2] = lerp(a[2], b[2], k); pl.p[1] = lerp(a[1], b[1], k) + sin(k * PI) * .16; }, ease.out); await s.wait(.42);
      }
      let i = 0; for (const [w, t, o] of L) await s.say(w === 'yo' ? this : w, t, { shot: w !== 'yo' ? { a: .95, h: -.25 } : i++ ? true : { blend: .35 }, ...(o || {}) });
    }, { bars: 1 });
  }
  duerme() { this.est = 'fuera'; this.te = 1e9; Object.assign(this.keep, { sal: 1, hoja: 1 }); }
  update(dt) {
    const d = v3.distXZ(this.G.pl.p, this.p), play = this.G.mode === 'play', k = this.keep; if (this.to > 0 && (this.to -= dt) <= 0) k.sal = this.ts;
    if (this.base !== 'sleep' && !this.busy) { if (this.est === 'dentro') { if (play && d < 10 && d > 3 && (this.tq -= dt) < 0) this.espia(); } else if (this.est === 'espia') { this.va = true; if ((this.te -= dt) < 0 || d < 2.6 || !play) this.cierra(d < 2.6 ? 1.6 : 1); } else if (!(this.G.bk && this.G.bk.b.who === this) && (this.te -= dt) < 0) this.cierra(); }
    // el postigo tiembla con los nudillos. Con los acentos se estira él, no la puerta
    if (this.toc > 0) { this.toc -= dt; if (this.est === 'dentro') k.hoja = this.toc > 0 ? .07 : 0; } k.est = this.a.sq.x; super.update(dt); m4.trs(this.q, [0, this.yaw_, 0], this.s, this.a.mat);
  }
}

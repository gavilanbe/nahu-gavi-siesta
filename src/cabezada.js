// Saltarse una escena es dormírsela. Con un botón apretado pesan los párpados, y ellos son la barra de progreso: caen, respingo,
// caen más, respingo, y a la tercera se cierran. Si se suelta antes, da un bote y aquí no ha pasado nada. Dormido pasa lo que quede
// de escena (Scene.skip), y al abrir los ojos ya ha ocurrido todo: alguien cuenta en dos frases lo que hacía falta ver.
import { H } from './ui.js'; import { Etiqueta } from './etiqueta.js'; import { v3, clamp, lerp, damp, smooth, sin, abs, ease, Spring } from './math.js';
const INK = [.20, .09, .16], BOT = ['jump', 'use', 'pause', 'hit'], ESPERA = .28, TARDA = 1.35, SUENO = .80;
// cuánto cierra según lo que se lleve apretado, y cómo se abre al despertar: medio ojo, no, y de golpe
const PESO = [[0, 0], [.32, .56], [.42, .30], [.70, .84], [.79, .60], [1, 1]], ABRE = [[0, 1], [.22, .46], [.34, .95], [.38, 1], [.70, 0]];
const tramo = (T, x) => { let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const [a, A] = T[i - 1], [b, B] = T[i], q = clamp((x - a) / (b - a)); return lerp(A, B, B > A ? ease.io(q) : ease.out(q)); };
// las tres zetas, una por caída: dónde se quedan (x: ±aspecto, y: ±1) y de qué tamaño
const SITIO = [[.52, -.34, .085], [.84, .00, .125], [1.20, .45, .175]];
// la llegada a un mundo, con su derecho a cabezada. Al despertar, alguien se lo echa en cara
export const llegada = (G, f) => async s => { s.o.skippable = 1; await f(s); s.o.skippable = 0; if (s.dorm) { const g = G.after; G.after = () => G.charla([['gavi', '{facepalm}Acabamos de *llegar*.', 1.2]], g); } };
export class Cabezada {
  constructor(G) { this.G = G; this.nod = new Spring(0, 130, 12); this.nada(); }
  nada() { this.x = this.k = this.av = this.va = this.q = this.r = this.m0 = this.rat = 0; this.est = ''; this.arm = {}; this.Z = []; this.nod.x = this.nod.v = this.nod.t = 0; this.G.snd.mudo = 0; }
  // cuánto hace que se aprieta, o −1. El botón con el que se entró en la escena no cuenta: hay que soltarlo antes
  pulsado(puede, dt) { const I = this.G.in; let h = -1; const ve = (n, on, t) => { if (!puede) this.arm[n] = false; else if (!on) this.arm[n] = true; else if (this.arm[n]) h = Math.max(h, t); }; for (const n of BOT) ve(n, I.b[n].on, I.b[n].held); this.rat = I.abajo ? this.rat + dt : 0; ve('rat', I.abajo, this.rat); return h; }
  update(dt) {
    const G = this.G, s = G.scene, I = G.in; if (s !== this.s0) { this.s0 = s; this.arm = {}; } this.q += dt; this.av -= dt; for (const z of this.Z) { z.t += dt; if (z.f !== null) z.f += dt; } this.Z = this.Z.filter(z => z.f === null || z.f < .14);
    const puede = !this.est && s && !s.dead && !s.skip && s.o.skippable, h = this.pulsado(puede, dt);
    if (puede) {
      // se avisa una vez por escena, al tocar algo; y si el principio ya se ha visto otro día, sin esperar a que se toque nada
      if (!s.avisado && (h >= 0 || s.todo && G.opt.visto && s.t > 2.4)) { this.av = h >= 0 ? 3.2 : 4.6; s.avisado = 1; } if (h > .12 || I.on('pause')) this.av = Math.max(this.av, 1);
      if (h > ESPERA) this.pesa(dt); else if (this.x) this.respinga();
    } else if (this.x && !this.est) this.respinga();
    if (this.est === 'duerme') { this.k = 1; G.cam.sh = G.cam.sht = 0; if ((this.r -= dt) <= 0) { this.r = 2.1; G.snd.mudo = 0; G.snd.play('ronquido', { v: .9 }); G.snd.mudo = 1; } }
    else if (this.est === 'abre') { this.k = tramo(ABRE, this.q); if (this.q > .36 && !this.pam) { this.pam = 1; this.golpe(); } if (this.q >= .70) { this.est = ''; this.k = 0; } }
    else if (!this.x) this.k = this.k < .003 ? 0 : this.k * Math.exp(-dt * 15);
    this.va = damp(this.va, puede && this.av > 0 ? 1 : 0, 11, dt); this.nod.t = this.k; this.nod.step(dt);
  }
  pesa(dt) {
    const S = this.G.snd, a = this.x, b = this.x = Math.min(1, a + dt / TARDA), pasa = u => a <= u && b > u; if (!a) { this.m0 = S.mf; S.play('suspiro', { v: .5, r: .85 }); }
    for (const [i, u] of [.03, .43, .80].entries()) if (pasa(u)) { this.Z.push({ i, t: 0, f: null }); S.play('pompa', { v: .35, r: 1.15 - i * .16 }); }
    for (const u of [.32, .70]) if (pasa(u)) { this.nod.kick(-2.4); S.play('parpado', { v: .4, r: 1.3 }); }
    this.k = tramo(PESO, b); S.muffle(Math.max(this.m0, this.k * .9), .05); if (b >= 1) this.cae();
  }
  respinga() { const G = this.G, k = this.k; this.x = 0; G.snd.muffle(this.m0, .04); this.pincha(); if (k < .12) return; this.nod.kick(-4 * k); G.snd.play('inspira', { v: .35 + .3 * k, r: 1.35 }); G.snd.play('parpado', { v: .5, r: 1.15 }); G.pl?.d?.n.sq.kick(2.5 * k); }
  pincha() { for (const z of this.Z) if (z.f === null) { z.f = -z.i * .05; this.G.snd.play('pompa', { v: .3, r: 1.7 + z.i * .15 }); } }
  // lo que estuviera diciendo alguien, los rótulos y los temblores se quedan al otro lado. La etiqueta de un poder no: dice con qué botón se hace
  cae() { const G = this.G, u = G.ui, s = G.scene; this.est = 'duerme'; this.x = 0; this.q = this.r = 0; this.k = 1; s.skip = s.dorm = true; u.bub = u.bub2 = u.banner = u.toast = null; G.bk = null; G.pancs = G.pancs.filter(q => q instanceof Etiqueta || q.libera()); G.velo?.quita(); G.snd.muffle(1, .1); }
  get descansado() { return this.q > SUENO; }
  // la escena ya ha pasado entera. abre: se despierta aquí mismo; si no, el párpado se queda cerrado en manos del guion (ui.lid)
  suelta(abre) { const G = this.G, u = G.ui; G.snd.mudo = 0; this.q = this.pam = 0; this.pincha(); G.snd.muffle(G.tapado, .25); if (abre) { this.est = 'abre'; u.lid = u.lidT = 0; } else { this.est = ''; this.k = 0; u.lid = u.lidT = 1; } }
  golpe() { const G = this.G, d = G.pl.d; G.snd.play('parpado', { v: .5 }); if (!G.lvl || d.hide) return; d.n.sq.kick(5); G.snd.play('bofeton', { p: G.pl.p, v: .5 }); G.fx.hit(d.n.at('head', [0, .3, .2]), null, .5); }
  // la cabeza se va hacia delante y hacia un lado, y vuelve de un tirón
  cabecea(c) { const q = this.nod.x; if (abs(q) < .002) return c; const f = v3.sub(c.at, c.eye), l = v3.len(f), up = c.up || [0, 1, 0], r = v3.norm(v3.cross(v3.mul(f, 1 / l), up)); return { ...c, eye: v3.mad(c.eye, up, -Math.min(l, 5) * .035 * q), at: v3.mad(c.at, up, -l * .17 * q), up: v3.norm(v3.mad(up, r, .085 * q)) }; }
  // a cada caída se le escapa una zeta por abajo, de donde ronca, y ahí se queda flotando. O: el párpado (parpado.js), que es quien las pinta
  zetas(O, asp) {
    const e = Math.min(1, asp / 1.7), L = []; for (const z of this.Z) { const [X, Y, K] = SITIO[z.i], u = ease.out(clamp(z.t / .55)), r = z.f > 0 ? clamp(z.f / .13) : 0, w = z.t * 1.7 + z.i * 2, [x, y, m] = O.en(lerp(asp - .95, X * e, u) + sin(w * .8) * .014, lerp(-.92, Y, u) + sin(w) * .022, asp);
      L.push({ x, y, k: K * e * m * ease.back(clamp(z.t / .40)) * (1 + .45 * r), g: -.16 + sin(w * .7) * .10 + (1 - u) * .9, aire: smooth(0, .35, z.t), h: .10 + .20 * u, a: smooth(0, .08, z.t) * (1 - r), e: 1 + (1 - u) * .18 }); } return L;
  }
  // el aviso: abajo a la derecha, dentro de la banda negra; donde no la hay, en su cinta oscura. Con el cuento abierto, arriba, que abajo se lee
  pinta(ui) {
    const a = this.va; if (a < .01) return; const I = this.G.in, k = 13, n = I.name('jump'), T = ['Mantén', 'para saltar de una cabezada'], w = T.map(t => ui.width(t, 'd', k)), kw = Math.max(17, ui.width(n, 'd', 12.5) + 13), ap = clamp(this.x * 9), ab = !this.G.cuento, y = ab ? H - 7.6 + (1 - a) * 26 : 25 - (1 - a) * 36, x2 = ui.W - 15 - w[1], xk = x2 - 8 - kw / 2, x1 = xk - kw / 2 - 7 - w[0], o = { f: 'd', k, c: [1.75, 1.66, 1.45], a }, sin1 = this.G.cuento ? 1 : 1 - clamp(ui.bars);
    if (sin1 > .02) ui.pillow((x1 + ui.W - 15) / 2, y - 4.4, ui.W - 15 - x1 + 26, 28, { tass: 0, n: 28, puff: .3, a: a * sin1, c: [.21, .12, .22], seam: [1.1, .95, .70] });
    ui.text(T[0], x1, y, o); ui.pillow(xk, y - 4.4 + ap * 1.2, kw * (1 + .08 * ap), 14.6 * (1 - .26 * ap), { tass: 0, n: 20, puff: .4, a, c: ap ? [1, .86, .58] : undefined }); ui.text(n, xk, y - .2 + ap * 1.2, { f: 'd', k: 12.5, c: INK, al: .5, a }); ui.text(T[1], x2, y, o);
  }
}

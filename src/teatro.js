// Teatro de sombras de la página de mandos. No imita los movimientos: los hace el jugador de verdad, con un guion que le
// pulsa los botones, contra enemigos de verdad, en un escenario de cartón. Todo se dibuja en negro sobre blanco en una
// textura y la tela lo recibe como sombra. Lo que allí pase (golpes, marcas, partida) no sale de allí.
import { todos } from './poderes.js'; import { Player } from './player.js'; import { Fx } from './fx.js'; import { Input, BTN } from './input.js'; import { Batch } from './gl.js'; import { TILE } from './tiles.js'; import { MODELS } from './model.js'; import { Actor } from './actor.js'; import { animOf } from './chars/gente.js';
import { Moka, Gallito, Trompetijo } from './ents/enemigos.js'; import { Clavo } from './ents/mundo.js'; import { m4, v3, clamp, lerp, damp, smooth, sin, cos, abs, PI, TAU, ease } from './math.js';
const S = 512, ALTO = .43, P2 = PI / 2, NEGRO = [0, 0, 0], BLANCO = [1, 1, 1], nada = new Proxy(() => { }, { get: () => () => undefined });
// ---- quien pulsa los botones
class Guion { constructor() { this.b = {}; for (const n of BTN) this.b[n] = { on: false, t: 9, r: 9, held: 0 }; this.x = this.y = 0; this.pad = false; } pulsa(o) { this.x = o.x || 0; this.y = o.y || 0; for (const n of BTN) { const b = this.b[n], on = !!o[n]; if (on && !b.on) { b.t = 0; b.held = 0; } if (!on && b.on) b.r = 0; b.on = on; } } }
for (const k of ['hit', 'peek', 'on', 'up', 'eat', 'tick']) Guion.prototype[k] = Input.prototype[k];
const cada = (t, a, d, n, w = .08) => { for (let i = 0; i < n; i++) if (t > a + i * d && t < a + i * d + w) return true; return false; };
// ---- las obras, en el orden de la página. d: cuánto dura · r: metros que se ven a cada lado · sigue: la vista va con él
const OBRAS = [
  { d: 4.5, sigue: 1, x: -.4, mando: t => ({ x: t < .25 ? 0 : t < 1.45 ? .66 : t < 2.75 ? -.66 : 0 }), giro: t => TAU * ease.io(clamp((t - 3.0) / 1.25)), bosque: t => 1 - smooth(2.8, 3.0, t) },
  { d: 3.0, sigue: 1, x: 0, pon: T => { T.valla(4.3); T.valla(9.9); }, mando: (t, T, p) => ({ x: .86, jump: [4.3, 9.9].some(v => p.p[0] > v - 2.3 && p.p[0] < v + .3) }) },
  { d: 4.3, sigue: 1, x: -1.6, r: 2.9, suelo: x => x < 1.0 ? 3.0 : 0, giro: t => .62 * smooth(1.0, 1.5, t), bosque: () => 1, mando: t => ({ x: t < .2 ? 0 : t < 3.6 ? .74 : 0, jump: t > .44 && t < .70 || t > .98 && t < 3.5 }) },
  { d: 2.9, x: -.95, cx: .1, sigue: .55, pon: T => T.malo(Moka, 1.05, { hp: 5 }), mando: t => ({ hit: cada(t, .42, .235, 3) }) },
  { d: 3.9, x: 0, r: 2.9, sigue: .5, pon: T => { T.malo(Gallito, 1.30, { hp: 3 }); T.malo(Gallito, -1.55, { yaw: P2, hp: 2 }); T.malo(Moka, 3.7, { hp: 1 }); }, mando: t => ({ hit: t > .35 && t < 1.75 }) },
  { d: 2.9, sigue: 1, x: -4.4, pon: T => { T.malo(Gallito, .9); T.malo(Gallito, 5.0); }, mando: (t, T, p) => { const m = T.m, e = T.F.lvl.ents[0]; if (!m.a && e && e.p[0] - p.p[0] < 3.5) m.a = t; if (p.reb > 0 && !m.b) m.b = t + .15; return { x: t < .1 || m.b && t > m.b + .9 ? 0 : 1, hit: m.a && t - m.a < .08 || m.b && t > m.b && t < m.b + .08 }; } },
  { d: 2.7, x: -1.9, cx: -.5, r: 2.75, sigue: .4, pon: T => T.clavo(.45), mando: t => ({ x: t > .28 && t < .80 ? .62 : 0, jump: t > .34 && t < .66, hit: t > .76 && t < .84 }) },
  { d: 2.7, sigue: 1, x: 0, ade: .5, mando: t => ({ x: 1, low: t > .55 }) },
  { d: 3.1, x: -1.0, r: 3.1, cx: .3, sigue: .5, suelo: x => x > 1.0 ? 3.55 : 0, pon: T => T.figura('oveja', 2.5, 3.55, -P2, .85), mando: t => ({ low: t > .35 && t < 1.05, jump: t > .92 && t < 1.3, x: t > 1.2 && t < 2.05 ? .62 : 0 }) },
  { d: 3.3, x: -1.35, cx: .35, r: 2.6, pon: T => { T.malo(Trompetijo, 1.5, { alt: 1.25 }); T.malo(Trompetijo, 2.25, { alt: .55 }); T.malo(Trompetijo, 2.35, { alt: 2.05 }); }, mando: t => ({ low: t > .3, hit: t > .62 && t < 2.7 }) },
  { d: 4.4, x: -2.1, cx: .2, pon: T => { T.figura('marmota', 1.72, 1.02, -P2, 1.02); T.casa = 1.95; }, mando: t => ({ x: t > .2 && t < .85 ? .42 : 0 }), globo: t => [clamp((t - 1.25) / .16) * (1 - clamp((t - 3.6) / .12)), t - 1.4] },
];
// dónde llevan el ojo (hueso, sitio en reposo, medio ancho y medio alto): en cartón, un agujero
const OJO = { nahu: ['head', [.108, 1.348, .238], .082, .118], gavi: ['head', [.082, .614, .102], .050, .058], moka: ['top', [.135, .94, .275], .075, .095], gallito: ['head', [.070, .925, .262], .042, .050], trompetijo: ['head', [.085, .165, .335], .058, .070], oveja: ['head', [.074, .685, .585], .045, .052], marmota: ['head', [.122, .118, .690], .06, .035] };
export class Teatro {
  constructor(G) { this.G = G; this.f = {}; this.B = new Batch(6000); this.i = -1; this.t = 0; this.k = 0; this.kv = 0; this.on = 0; this.x = 0; this.y = 0; this.r = 2.35; this.ents = []; this.m = {}; }
  // una copia del juego que solo ve el jugador de cartón
  monta() {
    const G = this.G, F = this.F = Object.create(G), T = this, gl = Object.create(G.gl), col = { movers: [], floor: (x, y, z, u = .5, d = 1) => { const h = T.suelo(x); return h <= y + u && h >= y - d ? { y: h, n: [0, 1, 0], t: 3, m: null } : null; }, ceil: () => 1e9, push: () => null, ray: () => null, waterAt: () => -1e9 };
    const cam = { yaw: PI, eye: [0, 1.4, 12], at: [0, 1.4, 0], shot: null, from: null }; for (const k of ['shake', 'punch', 'empuja', 'snap', 'free']) cam[k] = () => { };
    Object.assign(F, { in: new Guion(), time: 0, rt: 0, mode: 'play', auto: 1, sinMira: 1, scene: null, menu: null, shots: [], solids: [], poles: [], stopT: 0, snd: nada, ui: nada, cam, save: { ...G.blank(), learned: todos() }, kos: [], lvl: { name: 'teatro', ents: [], col, def: {}, lists: {}, G: F, add: e => e } });
    for (const [k, v] of Object.entries({ flag: 1, first: 0, remate: false, store: 0, contagia: 0, lento: 0, vibra: 0 })) F[k] = () => v; F.pl = new Player(F); gl.hd = true; F.gl = gl; F.fx = new Fx(F); F.fx.grieta = F.fx.huella = F.fx.marca = F.fx.shadow = () => { };
  }
  suelo(x) { const c = this.cl; return c && abs(x - c.p[0]) < .95 ? c.top : this.E?.suelo?.(x) ?? 0; }
  malo(C, x, o = {}) { const F = this.F, e = new C([x, 0, 0], { yaw: -P2, drop: '', ...o }); e.G = F; e.L = F.lvl; e.ai = () => { e.a.mood({ ang: .7 }); if (e.st === 'chase') e.go('idle'); if (e.air && !e.dead) { e.p[1] = damp(e.p[1], e.y0 + e.alt + sin(e.t * 3 + x) * .12, 9, 1 / 60); } }; F.lvl.ents.push(e); e.init(); e.a.gl = this.G.gl; return e; }
  clavo(x) { const e = new Clavo([x, 0, 0], {}); e.G = this.F; e.L = this.F.lvl; e.init(); this.F.lvl.ents.push(e); this.cl = e; }
  figura(m, x, y, yaw, s = 1) { const a = new Actor(this.G.gl, m); a.play(animOf(m, 'idle'), { fade: 0 }); this.fig.push({ a, p: [x, y, 0], yaw, s, m }); }
  valla(x) { this.vallas.push(x); }
  // cambia de obra: se bajan los muñecos y suben los otros
  pon(i) { if (i === this.i || i == null || !OBRAS[i]) return; const ya = this.i >= 0; this.i = i; this.baja = ya ? 1 : 2; if (!ya) this.arranca(); }
  repite() { if (this.i >= 0) this.baja = 1; }
  arranca() {
    if (!this.F) this.monta(); const F = this.F, E = this.E = OBRAS[this.i], p = F.pl; F.lvl.ents = []; F.shots.length = 0; F.fx.clear(); F.stopT = 0; F.lvl.col.movers.length = 0; this.cl = null; this.casa = 0; this.fig = []; this.vallas = []; this.m = {}; this.t = 0; this.baja = 0; this.k = 0; this.kv = 0; E.pon?.(this); F.in.pulsa({}); F.in.eat();
    p.st = 'ground'; p.bum = null; p.dying = false; p.put([E.x, this.suelo(E.x), 0], P2); Object.assign(p, { hp: 5, inv: 0, seeds: 50, idle: 0, wet: 0, landT: 0, recT: 0, posa: 0, ev: null, look: null, tig: false, gall: false, kick: 0, sopor: 0, pitch: 0, lean: 0 }); p.d.play('idle', 'perch', { fade: 0 }); for (const a of [p.d.n, p.d.g]) { a.flash = 0; a.sq.x = 1; a.sq.v = 0; } this.x = E.cx ?? E.x; this.y = 0; this.r = E.r || 2.35;
  }
  update(dt) {
    if (this.i < 0) return; if (this.baja === 1) { this.kv -= dt * 34; this.k += this.kv * dt; if (this.k < -3.4) this.arranca(); } else { const n = 3; for (let i = 0; i < n; i++) { this.kv += ((0 - this.k) * 300 - this.kv * 21) * dt / n; this.k += this.kv * dt / n; } }
    const F = this.F, E = this.E, p = F.pl, I = F.in; if (!F) return; if (this.t === 0) this.k = -3.2; let h = dt; if (F.stopT > 0) { F.stopT -= dt; h = dt * .05; F.quieto = 1; } else F.quieto = 0;
    I.pulsa(E.mando(this.t, this, p)); F.time += h; F.rt += h; this.t += h; p.idle = 0; p.update(h); for (const e of F.lvl.ents) e.update(h); F.lvl.ents = F.lvl.ents.filter(e => !e.gone); F.shotsUp(h); F.fx.update(h); I.tick(h);
    for (const q of this.fig) { q.a.update(h); q.a.place(q.p, q.yaw, q.s); if (q.m === 'marmota' && E.globo) q.a.mood({ lid: this.t > 1.3 ? .2 : .75 }); }
    const q = E.sigue || 0, c0 = E.cx ?? E.x; if (q) this.x = damp(this.x, lerp(c0, p.p[0] + (E.ade || 0) + clamp(p.v[0] * .05, -.5, .5), q), 9, dt); this.y = damp(this.y, Math.max(0, p.p[1] + .95 - (ALTO + .22) * this.r), 11, dt); if (this.t > E.d && !this.baja) this.baja = 1;
  }
  // ---- la textura
  pinta() {
    if (this.i < 0 || !this.F) return; const G = this.G, gl = G.gl, F = this.F, E = this.E, p = F.pl, R = this.r, gi = E.giro ? E.giro(this.t) : 0, cy = ALTO * R + this.y, c = [this.x, cy - this.k, 0], eye = [c[0] + sin(gi) * 12, c[1], cos(gi) * 12], V = m4.look(eye, c), vp = m4.mul(m4.ortho(-R, R, -R, R, -60, 60), V), B = this.B; F.gl.view = V; F.gl.vp = vp; F.cam.eye = eye; F.cam.at = c; this.V = V;
    gl.silueta(this.f, S, vp, V, eye, () => {
      B.n = 0; this.bosque(B, E.bosque ? E.bosque(this.t) : gi ? 0 : 1); gl.quads(B, 5); gl.negro = true; for (const x of this.vallas) gl.draw(G.mesh('vallita'), m4.trs([x, 0, 0], [0, 0, 0], [.62, .92, .62]), { lit: true, bones: G.rigOf('vallita').out }); for (const e of F.lvl.ents) e.draw(gl); for (const q of this.fig) q.a.draw(); p.d.draw(); B.n = 0; this.varas(B); if (this.casa) this.casita(B, this.casa); gl.quads(B, 5); delete F.gl.kind; delete F.gl.cull; F.fx.draw(); gl.kind = -1; gl.cull = null; this.pipas(B); gl.quads(B, 5); gl.negro = false; this.ojos(B); if (E.globo) this.globo(B, ...E.globo(this.t)); gl.quads(B, 5);
      B.n = 0; this.tablas(B, c); gl.quads(B, 5);
    });
  }
  // de frente a la vista
  en(p, x, y) { const V = this.V; return [p[0] + V[0] * x + V[1] * y, p[1] + V[4] * x + V[5] * y, p[2] + V[8] * x + V[9] * y]; }
  disco(B, p, rx, ry, c, a = 1, n = 16, g = 0) { const q = i => { const t = i / n * TAU, x = cos(t) * rx, y = sin(t) * ry; return this.en(p, x * cos(g) - y * sin(g), x * sin(g) + y * cos(g)); }; for (let i = 0; i < n; i += 2) B.quad(p, q(i), q(i + 1), q(i + 2), c, a, TILE.white); }
  // las varas que sujetan a cada muñeco: en el suelo no se ven, en el aire sí
  varas(B) { const F = this.F, L = [[F.pl.d.n.at('hips', [0, 0, 0]), .020]]; if (F.pl.d.free) L.push([F.pl.d.g.at('body', [0, .1, 0]), .015]); for (const e of F.lvl.ents) if (e.a && (e.air || e.alto > .05 || e.dead)) L.push([[e.p[0], e.p[1] + (e.dead ? e.hh : .15), 0], .015]); for (const [p, w] of L) { const y = -3; B.quad([p[0] - w, y, p[2]], [p[0] + w, y, p[2]], [p[0] + w, p[1], p[2]], [p[0] - w, p[1], p[2]], NEGRO, 1, TILE.white); } }
  casita(B, x) { const q = (a, b, c, d) => B.quad([a[0], a[1], 0], [b[0], b[1], 0], [c[0], c[1], 0], [d[0], d[1], 0], NEGRO, 1, TILE.white), y = 1.72, w = 1.7; q([x, 0], [x + w, 0], [x + w, y], [x, y]); q([x - .28, y - .06], [x + w + .28, y - .06], [x + w * .5, y + .92], [x + w * .5, y + .92]); }
  pipas(B) { for (const s of this.F.shots) this.disco(B, s.p, .085, .045, NEGRO, 1, 10); }
  ojos(B) {
    const V = this.V, Z = [V[2], V[6], V[10]], uno = (a, n, k = 1) => { const [h, c, w, al] = OJO[n], M = MODELS[n], pv = M.piv[M.idx[h]]; if (!pv) return; for (const x of [1, -1]) { const u = v3.norm(m4.dir(a.world(h), [.72 * x, 0, .69])), d = v3.dot(u, Z); if (d < .30) continue; const p = a.at(h, [c[0] * x - pv[0], c[1] - pv[1], c[2] - pv[2]]), s = Math.hypot(a.mat[4], a.mat[5], a.mat[6]); this.disco(B, v3.mad(p, Z, .8), w * s * lerp(.55, 1, clamp(d)) * k, al * s * k, BLANCO, 1, 12); } };
    const pl = this.F.pl; uno(pl.d.n, 'nahu', pl.st === 'drill' ? .001 : 1); uno(pl.d.g, 'gavi'); for (const e of this.F.lvl.ents) if (e.a && OJO[e.m]) uno(e.a, e.m); for (const q of this.fig) if (OJO[q.m]) uno(q.a, q.m);
  }
  globo(B, k, t) { if (k <= 0) return; const o = this.fig[0].a.at('head', [0, .35, .4]), e = ease.back(clamp(k)), p = [o[0] - .15, o[1] + .78, 2], w = .78 * e, h = .40 * e; this.disco(B, p, w, h, NEGRO, 1, 24); B.quad(this.en(p, .10 * e, -h * .8), this.en(p, .42 * e, -h * .7), this.en(p, .30 * e, -h * 1.75), this.en(p, .30 * e, -h * 1.75), NEGRO, 1, TILE.white); for (let i = 0; i < 3; i++) { const q = clamp((t - i * .22) * 6), b = .06 * abs(sin(clamp((t - .9 - i * .14) * 2.2, 0, 3) * PI)); this.disco(B, this.en(p, (i - 1) * .36 * e, b), .085 * q * e, .085 * q * e, BLANCO, 1, 12); } }
  // decorado del fondo, más separado de la tela: sale más claro
  bosque(B, k) {
    if (k <= 0) return; const c = [.46, .46, .46], R = this.r + 1.2, z = -3, d = (x, y, r, q = 1) => this.disco(B, [x, y, z], r, r * q, c, k, 14); for (let i = Math.floor((this.x - R) / 1.9); i < (this.x + R) / 1.9; i++) { const h = q => { const v = sin(i * 127.1 + q * 311.7) * 43758.5; return v - Math.floor(v); }, x = i * 1.9 + h(1) * .9, y = this.E.suelo?.(x) ?? 0, s = .75 + h(2) * .5, t = h(3); if (this.E.suelo && abs((this.E.suelo(x + .7)) - this.E.suelo(x - .7)) > .1) continue; if (t < .34) { d(x, y + .10, .34 * s, .8); d(x - .30 * s, y + .02, .24 * s, .8); d(x + .30 * s, y + .02, .26 * s, .8); } else if (t < .62) { const H = 1.25 * s; B.quad([x - .055, y - .3, z], [x + .055, y - .3, z], [x + .04, y + H, z], [x - .04, y + H, z], c, k, TILE.white); d(x, y + H + .30, .42 * s, 1); d(x - .26 * s, y + H + .06, .28 * s); d(x + .28 * s, y + H + .10, .30 * s); } else if (t < .84) { const H = .5 * s; B.quad([x - .014, y - .2, z], [x + .014, y - .2, z], [x + .014, y + H, z], [x - .014, y + H, z], c, k, TILE.white); for (let j = 0; j < 6; j++) d(x + cos(j / 6 * TAU) * .085, y + H + sin(j / 6 * TAU) * .085, .055); } }
    // una nube colgada de un hilo
    for (let i = Math.floor((this.x * .6 - R) / 3.4); i < (this.x * .6 + R) / 3.4; i++) { const x = i * 3.4 + this.x * .4 + 1.1, y = ALTO * this.r + this.y + this.r * .60 + .16 * sin(i * 2.7); B.quad([x - .008, y, z], [x + .008, y, z], [x + .008, y + 4, z], [x - .008, y + 4, z], c, k * .8, TILE.white); d(x, y, .30, .62); d(x - .30, y - .06, .20, .62); d(x + .30, y - .05, .22, .62); }
  }
  // el suelo de cartón, pegado a la vista
  tablas(B, c) { const R = this.r + .3, n = 56, y0 = c[1] - R - 4, f = x => this.E.suelo?.(x) ?? 0, k = this.k, x0 = this.x - R, g = x => .035 * sin(x * 2.1) + .02 * sin(x * 5.7 + 1); void k; for (let i = 0; i < n; i++) { const a = lerp(x0, x0 + R * 2, i / n), b = lerp(x0, x0 + R * 2, (i + 1) / n), ya = f(a), yb = f(b), P = (x, y) => { const V = this.V; return [this.x + V[0] * (x - this.x), y - this.k * 0, V[8] * (x - this.x)]; }; void g; B.quad(P(a, y0), P(b, y0), P(b, Math.min(ya, yb) === ya ? ya : yb), P(a, ya), NEGRO, 1, TILE.white); if (ya !== yb) { const h = Math.max(ya, yb), x1 = ya > yb ? a : b, w = .0; void w; B.quad(P(x1 - .01, y0), P(x1 + .05, y0), P(x1 + .05, h - .06), P(x1 - .01, h), NEGRO, 1, TILE.white); } } }
  // lo que pide la tela: {t, x, y, w, h, c}
  sombra([x, y, r], c = [1.62, 1.26, .74]) { return this.f.t ? { t: this.f.t[0], x: x - r, y: y - r, w: r * 2, h: r * 2, c } : null; }
  libera() { const g = this.G.gl.g, f = this.f; if (f.t) { g.deleteTexture(f.t[0]); g.deleteFramebuffer(f.f); f.t = null; f.S = 0; } this.i = -1; this.fig = []; if (this.F) { this.F.lvl.ents = []; this.F.fx.clear(); } }
}

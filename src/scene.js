// Escenas escritas como guion: await s.say(…), await s.wait(…), s.cam(…). Se pueden saltar.
import { Bubble } from './ui.js'; import { Camera } from './camera.js'; import { clamp, lerp, v3, damp, dampA, wrap, ease } from './math.js';
export class Scene {
  constructor(G, o = {}) { this.G = G; this.o = o; this.W = []; this.skip = false; this.dead = false; this.t = 0; this.last = null; this.ticks = []; this.who = {}; }
  async run(fn) { const G = this.G; if (!this.o.keep) G.ui.barT = this.o.bars ?? 1; await fn(this, G); this.end(); }
  end() { const G = this.G; this.dead = true; if (!this.o.keep) G.ui.barT = 0; if (G.ui.bub) G.ui.bub.out = 0; G.ui.bub2 = null; if (!this.o.cam) G.cam.free(this.o.blend ?? .8); G.pl.look = null; G.pl.face = false; G.pl.d.free = null; for (const a of Object.values(this.who)) a.quiet?.(); if (G.pl.st === 'lock') { G.pl.st = 'ground'; G.pl.t = 0; G.pl.d.to('back', .2); } }
  abort() { this.dead = true; for (const w of this.W) w.no('fin'); this.W.length = 0; }
  update(dt) { this.t += dt; const G = this.G; for (const f of this.ticks) f(dt); if (this.o.skip !== false && this.o.skippable && G.in.hit('pause')) { this.skip = true; } for (let i = this.W.length - 1; i >= 0; i--) { const w = this.W[i]; if (w.f(dt)) { this.W.splice(i, 1); w.ok(); } } }
  until(f) { if (this.dead) return Promise.reject('fin'); return new Promise((ok, no) => this.W.push({ f, ok, no })); }
  wait(t) { if (this.skip) t = 0; return this.until(dt => (t -= dt) <= 0 || this.skip); }
  tick(f) { this.ticks.push(f); return f; } untick(f) { this.ticks = this.ticks.filter(q => q !== f); }
  tween(t, f, e = ease.io) { let k = 0; return this.until(dt => { k += dt; const q = this.skip ? 1 : clamp(k / t); f(e(q), q); return q >= 1; }); }
  close(v) { const u = this.G.ui; if (v) u.lidV = v; u.lidT = 1; this.G.snd.play('parpado', { v: .5 }); return this.until(() => u.lid >= 1); } open(v) { const u = this.G.ui; if (v) u.lidV = v; u.lidT = 0; return this.until(() => u.lid <= 0); }
  // cámara
  cam(eye, at, fov = .8, blend = 0) { this.G.cam.cut({ eye, at, fov }, blend); return this; } camF(f, blend = 0) { this.G.cam.cut(f, blend); return this; }
  // plano del que habla: ligeramente de lado, a la altura de los ojos
  shot(who, { d = 3.6, a = .5, h = .25, fov = .72, blend = 0, up = 0 } = {}) { const w = this.actor(who), p = w.head(), y = w.yaw(); const e = [p[0] + Math.sin(y + a) * d, p[1] + h, p[2] + Math.cos(y + a) * d]; const f = this.G.col?.floor(e[0], e[1] + 2, e[2], 0, 6); if (f && e[1] < f.y + .5) e[1] = f.y + .5; return this.cam(e, [p[0], p[1] - .12 + up, p[2]], fov, blend); }
  two(a, b, o = {}) { const A = this.actor(a).head(), B = this.actor(b).head(), s = Camera.two(A, B, o.side ?? 1, o.d ?? Math.max(3.4, v3.dist(A, B) * 1.35), o.h ?? .3); s.at[1] -= o.dy ?? .35; return this.cam(s.eye, s.at, o.fov || .8, o.blend || 0); }
  actor(k) { if (typeof k !== 'string') return k; const G = this.G; if (k === 'nahu' || k === 'gavi') return this.who[k] ||= new Lead(G, k); const e = this.G.lvl.ents.find(q => q.id === k); if (!e) throw new Error('no está ' + k); this.who[k] = e; return e; }
  // hablar: anim del que habla + globo. Avanza con botón; o.auto = segundos y sigue solo
  async say(k, str, o = {}) {
    const G = this.G; if (this.skip) return; const a = this.actor(k); if (this.last && this.last !== a) this.last.listen?.(a); this.last = a; if (o.shot) this.shot(k, o.shot === true ? {} : o.shot); a.act?.(o.a || 'neutral', o); const b = new Bubble(G, a, str, { ...o, speed: (o.speed || 1) * (a.rate || 1) }); b.auto = o.auto; if (o.at) b.o.at = o.at; G.ui.say(b); G.in.eat(); let hold = o.auto ?? 0;
    await this.until(dt => { const I = G.in; if (this.skip) return true; const pr = !o.auto && (I.hit('jump') || I.hit('use') || I.hit('hit')); if (!b.done) { if (pr && b.t > .15) b.finish(); return false; } a.hush?.(); if (o.auto) { hold -= dt; return hold <= 0; } return pr; }); if (!o.auto) G.snd.play('pasa', { v: .4 }); b.out = 0; if (o.auto && G.ui.bub === b) { } await this.until(() => b.out > .1 || this.skip); if (G.ui.bub === b) G.ui.bub = null;
  }
  // elegir entre opciones
  async ask(k, str, opts) { const G = this.G, a = this.actor(k); a.act?.('neutral'); const b = new Bubble(G, a, str, { auto: 9 }); G.ui.say(b); let i = 0; G.in.eat(); await this.until(() => { if (!b.done && (G.in.hit('jump') || G.in.hit('use'))) b.finish(); return b.done; }); a.hush?.(); G.in.eat(); const pick = { opts, i: 0, t: 0 }; G.ui.pick = pick; G.scene2d = ui => drawPick(ui, pick, b); await this.until(dt => { pick.t += dt; const n = G.in.nav; if (n.y || n.x) { i = (i + (n.y ? -n.y : n.x) + opts.length) % opts.length; pick.i = i; G.snd.play('mueve', { v: .5 }); } return pick.t > .2 && (G.in.hit('jump') || G.in.hit('use') || G.in.hit('hit')); }); G.snd.play('elige', { v: .6 }); G.scene2d = null; b.out = 0; await this.until(() => b.out > .1); G.ui.bub = null; return i; }
  // llevar al dúo a un sitio andando
  async walk(to, { v = 3.2, yaw = null, near = .15 } = {}) { const p = this.G.pl; p.st = 'lock'; p.d.to('back', .2); let t = 0; await this.until(dt => { t += dt; const dx = to[0] - p.p[0], dz = to[2] - p.p[2], l = Math.hypot(dx, dz); if (l < near || t > 6 || this.skip) { if (this.skip) p.p = [to[0], p.p[1], to[2]]; return true; } p.yaw = dampA(p.yaw, Math.atan2(dx, dz), 12, dt); const s = Math.min(v * dt, l); p.p[0] += dx / l * s; p.p[2] += dz / l * s; const f = this.G.col.floor(p.p[0], p.p[1] + .1, p.p[2], .6, 3); if (f) p.p[1] = f.y; p.ph += s * (v > 4 ? 2.45 : 3.3); p.pn = p.ph; p.d.play(v > 4 ? 'run' : 'walk', 'perch', { fade: .15, k: v > 4 ? 1 : .5 }); return false; }); p.pn = null; if (yaw !== null) await this.turn(yaw); p.d.play('idle', 'perch', { fade: .2 }); }
  async turn(yaw, k = 11) { const p = this.G.pl; p.st = 'lock'; let t = 0; await this.until(dt => { t += dt; p.yaw = dampA(p.yaw, yaw, k, dt); return Math.abs(wrap(p.yaw - yaw)) < .05 || t > .8 || this.skip; }); p.yaw = yaw; }
  face(k, o) { this.actor(k).act?.(o.a || null, o); }
}
function drawPick(ui, k, b) { const n = k.opts.length, lh = 19, w = Math.max(...k.opts.map(s => ui.width(s, 'd', 15))) + 34, x = Math.min(ui.W - w / 2 - 14, b.x + b.w / 2 - w / 2 + 12), y = Math.min(288 - n * lh / 2 - 22, b.y + b.h / 2 + 12 + n * lh / 2), s = Math.min(1, k.t * 7); ui.pillow(x, y, w * s, (n * lh + 12) * s, { tass: 0, c: [1.95, 1.75, 1.35] }); if (s < 1) return; k.opts.forEach((o, i) => { const yy = y - (n - 1) * lh / 2 + i * lh + 5, on = i === k.i; if (on) { ui.icon('zeta', x - w / 2 + 13 + Math.sin(ui.t * 8) * 1.2, yy - 5, 7, [1.5, 1.1, 1.9]); } ui.text(o, x - w / 2 + 24, yy, { f: 'd', k: 15, c: on ? [1.5, .22, .3] : [.24, .12, .2] }); }); }
// Nahu y Gavi como actores de escena (cara, gesto y voz)
class Lead {
  constructor(G, k) { this.G = G; this.k = k; this.seam = k === 'gavi' ? [.35, .65, 1.35] : [1.55, .75, .2]; this.rate = k === 'gavi' ? 1.25 : .82; }
  get a() { return this.k === 'gavi' ? this.G.pl.d.g : this.G.pl.d.n; }
  head() { return this.k === 'gavi' ? this.a.at('head', [0, .26, 0]) : this.a.at('head', [0, .52, 0]); } yaw() { return this.k === 'gavi' && this.G.pl.d.free ? this.G.pl.d.free.yaw : this.G.pl.yaw; }
  act(g, o = {}) { const p = this.G.pl; if (p.st !== 'lock') { p.st = 'lock'; } p.face = true; const M = FACE[g] || {}; this.a.mood({ ...(this.k === 'nahu' ? { lid: .42 } : {}), ...M, ...(o.e || {}) }); if (g) { const an = 't_' + g; if (this.k === 'nahu') p.d.play(an, null, { fade: .16, restart: true }); else p.d.play(null, an, { fade: .14, restart: true }); } }
  listen(w) { const p = this.G.pl; if (this.k === 'nahu') { p.d.play('idle', null, { fade: .25 }); this.a.mood({ lid: .42 }); } else { p.d.play(null, 'perch', { fade: .25 }); this.a.mood({}); } }
  voice(c, q) { this.G.snd.voice(this.k, c, q); this.a.talk = .75; } hush() { } quiet() { this.a.mood({}); }
}
export const FACE = { neutral: {}, happy: { mood: 'happy' }, angry: { ang: .85, lid: .16 }, surprise: { mood: 'tiny', lid: 0 }, sad: { ang: -.85, lid: .34 }, think: { lx: .55, ly: .7, lid: .1 }, point: { lid: .1 }, shrug: { lid: .5 }, sleepy: { lid: .78 }, facepalm: { mood: 'shut' } };

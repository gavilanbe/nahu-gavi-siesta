// Todo lo que suena: música por zonas, efectos con sitio en el mundo, pasos por suelo y las voces en galimatías.
import { tono } from '../habla.js'; import { unpack } from '../pack.js'; import { Banco } from './banco.js'; import { Mesa } from './mesa.js'; import { Orquesta } from './orquesta.js'; import { compile } from './nota.js'; import * as TODAS from './canciones/todas.js';
const PASO = ['hierba', 'tierra', 'piedra', 'madera', 'arena', 'tela', 'agua', 'metal', 'hojas', 'resbala', 'muelle', 'heno'].map(k => 'paso_' + k), PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], { min, max, abs, sqrt, floor, random } = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, st = s => 2 ** (s / 12), dB = g => 10 ** (g / 20);
// bucles hechos de granos sueltos: [muestra, espera mínima, espera máxima, nivel]
const GRANOS = { pajaros: ['_pio', .25, 2.4, 1], grillos: ['_cri', .34, .62, 1] }, ALIAS = { modorra: 'modorra', huerta: 'huerta', cala: 'cala', faro: 'faro' };
const VOCAL = { a: 0, á: 0, e: 1, é: 1, i: 2, í: 2, y: 2, o: 3, ó: 3, u: 4, ú: 4, ü: 4 }, BLANDA = 'mnñlbdvgrjw', MAX = 26, nada = { set() { }, stop() { }, pos() { } };
class Bucle { // mando de un sonido continuo: set(volumen, ritmo) · pos(p) · stop(segundos)
  constructor(S, k, p, v, r) { this.S = S; this.k = k; this.p = p; this.v = v; this.r = r; this.dead = false; this.next = 0; this.gr = GRANOS[k]; this.t = 0; if (S.ctx) this.mk(); }
  mk() { const S = this.S, x = S.ctx; if (this.gr || this.src || !S.bank) return; const f = S.bank.m.fx[this.k]; if (!f) { S.miss(this.k); this.dead = true; return; } const z = f.l[0], s = this.src = x.createBufferSource(); s.buffer = S.bank.buf(z); s.loop = true; s.playbackRate.value = this.r; this.g = x.createGain(); this.g.gain.value = 0; this.pan = x.createStereoPanner(); this.lv = dB(z[3]); s.connect(this.g); this.g.connect(this.pan); this.pan.connect(S.mesa.fx); s.start(0, random() * s.buffer.duration * .9); this.upd(.25); }
  upd(t = .12) { if (!this.g) return; const S = this.S, now = S.ctx.currentTime; let a = 1, q = 0; if (this.p) { a = S.att(this.p); q = S.pan; } this.g.gain.setTargetAtTime(this.lv * this.v * a, now, t); this.pan.pan.setTargetAtTime(q, now, t); }
  set(v = this.v, r = this.r) { if (abs(v - this.v) < .004 && abs(r - this.r) < .004) return; this.v = v; if (r !== this.r) { this.r = r; this.src?.playbackRate.setTargetAtTime(r, this.S.ctx.currentTime, .06); } this.upd(.05); } pos(p) { this.p = p; }
  stop(t = .3) { if (this.dead) return; this.dead = true; if (this.g) { const n = this.S.ctx.currentTime; this.g.gain.cancelScheduledValues(n); this.g.gain.setTargetAtTime(0, n, max(.01, t / 4)); this.src.stop(n + t + .1); } }
  tick(dt) { if (this.gr) { if ((this.next -= dt) <= 0) { const [k, a, b, l] = this.gr; this.next = (a + (b - a) * random()) / this.r; this.S.play(k, this.p ? { p: this.p, v: this.v * l * (.5 + .5 * random()) } : { v: this.v * l * (.4 + .6 * random()), pan: random() * 1.6 - .8 }); } } else { if (!this.src) this.mk(); if (this.p && (this.t -= dt) < 0) { this.t = .09; this.upd(); } } }
}
// quien no tiene voz propia la pide prestada: [voz, semitonos]
const PRESTA = { octavio: ['capitan', -5], tenor: ['gallo', -4], rape: ['capitan', -2], gaviota: ['cangrejo', 4], erizo: ['cangrejo', -3], izquierdo: ['cangrejo', -1], derecha: ['cangrejo', 3], luna: ['nana', 5], espanta: ['espantapajaros', 0], marisol: ['girasol', -2], mirasol: ['girasol', 1], solete: ['girasol', 5], bolita: ['caracol', 0], seton: ['vecino2', -3], marmota: ['vecino1', 0], liron: ['vecino2', 2], tronco: ['vecino3', -2], maria: ['vecino3', 2], gallina: ['vecino3', 5], trampilla: ['puerta', -2], cajita: ['nana', 8], expres: ['sorbona', 3], moka: ['vecino1', 6], somier: ['puerta', 3], despertaton: ['gallo', 6], trompetijo: ['cangrejo', 6], cuervo: ['vecino2', 3], tumbona: ['nana', 2], timbre: ['gallo', 4], gallito: ['gallo', 7] };
// lo que se oye de fondo en cada sitio: [bucle, volumen]
const AMB = { modorra: ['pajaros', .34], huerta: ['pajaros', .42], cala: ['mar', .75], noche: ['grillos', .5] };
export class Sound {
  static missing = new Set(); get missing() { return Sound.missing; }
  constructor(G) { this.G = G; this.vm = .8; this.vs = 1; this.k = null; this.z = null; this.want = null; this.wf = 1; this.cur = null; this.old = []; this.jg = null; this.jend = 0; this.duckT = 1; this.loops = []; this.last = new Map(); this.slots = Array.from({ length: MAX }, () => ({ e: 0, v: 0, g: null, s: null })); this.vz = new Map(); this.talk = 0; this.pan = 0; this.mf = 0; this.C = {}; this.mem = {}; this.seq = 0; this.tU = 0; this.ready = false; }
  // --- arranque
  load(url = '/cooked/audio.bin') { return this.lp ||= unpack(url).then(async pk => { this.bank = new Banco(pk); this.ready = true; if (this.ctx) this.kick(); const quiet = () => new Promise(r => setTimeout(r, 6)); (async () => { for (const k of ['siesta1', 'siesta2', 'bien', 'mal', 'peligro', 'ovejas', 'mundo', 'cama']) { this.song(k); await this.bank.warm(this.insts(k), 6); await quiet(); } for (const f of Object.values(pk.meta.fx)) { for (const z of f.l) this.bank.buf(z); await quiet(); } })().catch(() => { }); return this; }); }
  start(ctx) {
    if (!this.ctx) { const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!ctx && !AC) return; this.ctx = ctx || this.abre(AC); this.mesa = new Mesa(this.ctx); this.volumes(this.vm, this.vs); this.muffle(this.mf, 0); if (!ctx) { document.addEventListener('visibilitychange', () => { if (document.hidden) this.ctx.suspend(); else this.ctx.resume(); }); this.iv = setInterval(() => { if (this.ready && performance.now() - this.tU > 90) this.pump(.5); }, 60); } if (this.ready) this.kick(); }
    if (this.iv && this.ctx.state === 'suspended' && !globalThis.document?.hidden) this.ctx.resume();
  }
  abre(AC) { try { if (!/Apple/.test(navigator.vendor)) return new AC({ latencyHint: 'interactive', sampleRate: 32000 }); } catch { } return new AC(); } // a 32 kHz: de época y un cuarto más barato (Safari no se lleva bien con pedírselo)
  kick() { if (this.want) { const k = this.want; this.want = null; this.k = null; this.music(k, this.wf); } }
  volumes(m = this.vm, s = this.vs) { this.vm = m; this.vs = s; if (this.ctx) this.mesa.volumes(m * m / .64, s * s * 1.5); }
  // --- música
  song(k) { return this.C[k] ||= TODAS[k] ? compile(TODAS[k], k) : null; } insts(k) { return new Set(TODAS[k] ? Object.values(TODAS[k].tr).map(t => t.i).filter(Boolean) : []); }
  music(k, fade = 1) {
    if (k && !TODAS[k]) { this.miss('música ' + k); return; } if (!this.ctx || !this.ready) { this.want = k; this.wf = fade; this.k = k; return; } if (k === this.k && (this.cur || !k)) return; this.k = k; const seq = ++this.seq, x = this.ctx; if (this.cur) { this.mem[this.cur.s.name] = [x.currentTime - this.cur.t0, x.currentTime]; this.cur.stop(max(.05, fade)); this.old.push(this.cur); this.cur = null; } if (!k) return;
    const go = () => { if (seq !== this.seq) return; const S = this.song(k), m = this.mem[k]; let from = 0; if (m && S.S.zones && x.currentTime - m[1] < 240) { for (const [t] of S.marks) if (t <= m[0] && t >= S.A - 1e-3) from = t; } const o = this.cur = new Orquesta(x, this.bank, S, this.mesa.mus, this.mesa.revIn, { t0: x.currentTime + .08 - from, zone: this.z, v: 0, seed: 1 + floor(random() * 9e8) }); if (from) while (o.i < S.ev.length && S.ev[o.i].t < from - .002) o.i++; o.fade(1, max(.03, fade * .6)); o.run(x.currentTime + .6); }; const W = this.insts(k); let cold = false; for (const i of W) if (!this.bank.I.has(i)) cold = true; if (cold) this.bank.warm(W, 8).then(go); else go();
  }
  level(n) { const k = this.G?.flag?.('fin') && n === 'modorra' ? 'noche' : ALIAS[n] || (TODAS[n] ? n : null); if (n !== this.lv) { this.lv = n; this.z = null; } if (k) this.music(k, .9); else this.miss('nivel ' + n); }
  zone(z) { this.z = z; if (this.cur) this.cur.zone(z, 1.8); }
  // en qué pulso va la canción (para bailar a tiempo); null si no suena nada
  pulso(n) { const c = this.cur; if (!c || !this.ctx || this.ctx.state !== 'running' || n && c.s.name !== n) return null; const t = this.ctx.currentTime - c.t0; return t > 0 ? t * c.s.S.bpm / 60 : null; }
  muffle(k = 0, t = .12) { this.mf = k = clamp(k); if (this.ctx) this.mesa.tapa(k, t); }
  jingle(k) {
    if (k === 'siesta') k = 'siesta1'; if (!TODAS[k]) { this.miss('cortinilla ' + k); return; } if (!this.ctx || !this.ready) return; const x = this.ctx, S = this.song(k); if (this.jg) { this.jg.stop(k === 'siesta2' ? .03 : .12); this.old.push(this.jg); } this.jg = new Orquesta(x, this.bank, S, this.mesa.jin, this.mesa.jrev, { t0: x.currentTime + (k === 'siesta2' ? .012 : .03), seed: 7 }); this.jg.run(x.currentTime + .5); this.jend = x.currentTime + S.len; this.duck();
  }
  duck() { const n = this.ctx.currentTime, d = this.jg ? .05 : this.talk > 0 ? .62 : 1; if (d === this.duckT) return; const up = d > this.duckT; this.duckT = d; const t = up ? .32 : d < .1 ? .05 : .12; this.mesa.duck.gain.setTargetAtTime(d, n, t); this.mesa.revIn.gain.setTargetAtTime(d, n, t); }
  miss(k) { Sound.missing.add(k); }
  // --- efectos
  att(p) { const c = this.G.cam, e = c.eye, dx = p[0] - e[0], dy = p[1] - e[1], dz = p[2] - e[2], d = sqrt(dx * dx + dy * dy + dz * dz), y = c.yaw; const side = -Math.cos(y) * dx + Math.sin(y) * dz; this.pan = clamp(side / (d + 3.5) * .85, -.8, .8); if (d < 9) return 1; if (d > 75) return 0; const k = 9 / d; return k * k * sqrt(d / 9) * clamp((75 - d) / 20); }
  slot(v) { const n = this.ctx.currentTime; let b = null; for (const s of this.slots) { if (s.e <= n) return s; if (!b || s.v < b.v) b = s; } if (b.v > v) return null; if (b.g) { b.g.gain.cancelScheduledValues(n); b.g.gain.setTargetAtTime(0, n, .008); } return b; }
  fire(z, v, r, pan, out = this.mesa.fx, wet = 0) { const x = this.ctx, S = this.slot(v); if (!S) return null; const b = this.bank.buf(z), s = x.createBufferSource(), g = x.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = dB(z[3]) * v; s.connect(g); if (abs(pan) > .02) { const q = x.createStereoPanner(); q.pan.value = pan; g.connect(q); q.connect(out); if (wet) q.connect(this.mesa.frIn); } else { g.connect(out); if (wet) g.connect(this.mesa.frIn); } s.start(); S.e = x.currentTime + b.duration / r; S.v = v; S.g = g; S.s = s; return S; }
  play(k, o = {}) {
    const f = this.bank?.m.fx[k]; if (this.ready && !f && !GRANOS[k]) { this.miss(k); return o.loop ? nada : undefined; } if (o.loop) { const b = new Bucle(this, k, o.p || null, o.v ?? 1, o.r ?? 1); this.loops.push(b); return b; } if (k === 'bofeton' && this.jg?.s.name === 'siesta1') this.jingle('siesta2'); if (!this.ctx || !f || this.ctx.state === 'closed') return; const n = this.ctx.currentTime, L = this.last.get(k); if (L && n - L.t < .03) return; let v = o.v ?? 1, r = o.r ?? 1, pan = o.pan || 0; if (o.p) { v *= this.att(o.p); pan = this.pan; } if (v < .012) return;
    let i = 0; if (f.l.length > 1) { i = floor(random() * f.l.length); if (L && i === L.i) i = (i + 1) % f.l.length; } if (L) { L.t = n; L.i = i; } else this.last.set(k, { t: n, i }); if (o.n !== undefined && o.r === undefined) r *= st(PENTA[min(PENTA.length - 1, max(0, o.n | 0))]); else if (f.rnd) r *= st((random() - .5) * f.rnd); if (f.loop) v *= .8; this.fire(f.l[i], v, r, pan, this.mesa.fx, 1);
  }
  step(surf, p, v = 1) { this.play(PASO[surf] || PASO[0], { p, v: .45 + .55 * min(1.25, v) }); }
  ambiente(n, fin) { this.amb?.stop(.8); const a = AMB[fin && n === 'modorra' ? 'noche' : n]; this.amb = a ? this.play(a[0], { loop: true, v: a[1] }) : null; }
  calla(t = .4) { for (const b of this.loops) b.stop(t); } // corta todos los bucles (al cambiar de nivel)
  // --- voces
  who(w) { let V = this.vz.get(w); if (V) return V; const B = this.bank.m.voz; let b = B[w], sh = 0, h = 7; const pr = PRESTA[w]; if (!b && pr) { b = B[pr[0]]; sh = pr[1]; } for (const c of String(w)) h = h * 31 + c.charCodeAt(0) >>> 0; if (!b) { const K = ['vecino1', 'vecino2', 'vecino3', 'nana', 'nahu', 'capitan', 'caracol']; b = B[K[h % K.length]]; sh = (h >>> 4) % 9 - 4; } V = { b, sh: st(sh), t: -9, n: 0, base: 0, on: 0, i: -1, ph: 0, s: null, h, mel: 0 }; this.vz.set(w, V); return V; }
  minimo(w) { return this.ready && this.bank && w ? this.who(w).b.min : .095; }
  // una sílaba: la partitura de la frase dice cuáles suenan, con qué vocal y a qué altura
  voice(w, c, q) {
    if (!this.ctx || !this.ready || !q?.so) return; const V = this.who(w), B = V.b, n = this.ctx.currentTime, v = VOCAL[q.nu] ?? 1, on = !q.ons ? 0 : BLANDA.includes(q.ons) ? 1 : 2; if (n - V.t > .24) { V.n = 0; V.mel = (random() - .5) * B.rng * .3; }
    const steps = V.n++; V.mel += ((((V.h >>> (steps * 3 & 15)) + (q.si | 0) * 7 + steps * 5) % 7) / 6 - .5) * B.rng * .34; V.mel *= .72; let s = tono(q, B.rng, B.decl) + V.mel, g = (q.ton ? 1.06 : .86) * (q.gol >= 1 ? 1.26 : q.gol >= .6 ? 1.1 : 1) * (q.fin === '!' ? 1.14 : q.fin === '…' ? .88 : 1); if (q.tr) s += Math.sin(n * 46) * 1.1; if (this.G.ui?.bub?.fast) g *= .72;
    const tri = B.tri ? [-5, 0, 4][clamp((q.v ?? 1) | 0, 0, 2)] : 0, z = B.l[on * 5 + v]; if (V.s && V.g && V.s.g === V.g && V.s.e > n) { const G = V.g.gain; G.cancelScheduledValues(n); G.setTargetAtTime(0, n, .012); } V.s = this.fire(z, g * .72, V.sh * st(s + tri), ((V.h >>> 3) % 5 - 2) * .07, this.mesa.fx, 0); V.g = V.s && V.s.g; V.t = n; this.talk = .5; this.duck();
  }
  silaba(w, v, o = {}) { this.voice(w, v, { so: 1, nu: v, ton: 1, si: 0, sn: 2, fin: '!', ...o }); } // un grito suelto
  // --- cada fotograma
  pump(a) { const n = this.ctx.currentTime; if (this.cur) this.cur.run(n + a); if (this.jg) { this.jg.run(n + a); if (n > this.jend + .1) { this.old.push(this.jg); this.jg.stop(.6); this.jg = null; this.duck(); } } for (let i = this.old.length - 1; i >= 0; i--) { const o = this.old[i]; o.run(n); if (o.dead) this.old.splice(i, 1); } }
  update(dt) { if (!this.ctx || !this.ready || (this.iv && this.ctx.state === 'suspended')) return; this.tU = performance.now(); this.pump(.6); for (let i = this.loops.length - 1; i >= 0; i--) { const b = this.loops[i]; if (b.dead) this.loops.splice(i, 1); else b.tick(dt); } if (this.talk > 0 && (this.talk -= dt) <= 0) this.duck(); }
}

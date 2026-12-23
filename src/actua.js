// Actuación de los vecinos. Las animaciones solo dicen la postura; de llegar a ella se encarga el cuerpo:
// cada hueso la persigue con su muelle (los lejanos tardan más y se pasan más), los ojos van antes que la cabeza
// y la frase que se está diciendo marca los gestos, los cabeceos, las cejas y la boca.
import { m4, v3, clamp, lerp, damp, smooth, sin, cos, abs, min, max, PI, TAU, Spring, noise2 } from './math.js';
import { euler, blandos } from './hueso.js'; import { Boca, VOCAL } from './boca.js';
// [qué huesos, frecuencia en Hz, amortiguamiento]
const CLASE = [[/^(root|hips|silla|c1|s1|campana)$/, 2.0, .80], [/^(body|chest|c2|s2|manto|bag|falda|muelle)$/, 2.3, .64], [/^(neck|neck2|c3)$/, 2.7, .60], [/^head$/, 3.1, .58], [/^(arm|wing[LR]|brazo)/, 3.1, .62], [/^(fore|wing2|mano|pinza|punta)/, 2.9, .50], [/^hand/, 2.7, .44], [/^(leg|foot|fl|bl|shin)/, 3.6, .75], [/^(brow|lid|low)/, 6.5, .50], [/^(jaw|dedo)/, 9, .7], [/^(hat|gorr|corona|cresta|barba|bigo|tail|ear|horn|pet|bolsa|cuchara|taza|cadena|corbata|borla|gafas|tallo|ojo)/, 3.3, .36]];
const aQ = (x, y, z, o, i) => { x *= .5; y *= .5; z *= .5; const cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y), cz = cos(z), sz = sin(z), X = cy * sx, Y = sy * cx, Z = -sy * sx, W = cy * cx; o[i] = X * cz + Y * sz; o[i + 1] = Y * cz - X * sz; o[i + 2] = Z * cz + W * sz; o[i + 3] = W * cz - Z * sz; };
// giro que lleva de b a a, como vector (eje por ángulo)
const E3 = [0, 0, 0], resta = (a, i, b, j) => { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = -b[j], by = -b[j + 1], bz = -b[j + 2], bw = b[j + 3]; let x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, w = aw * bw - ax * bx - ay * by - az * bz; if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const s = Math.sqrt(x * x + y * y + z * z), k = s < 1e-6 ? 2 : 2 * Math.atan2(s, w) / s; E3[0] = x * k; E3[1] = y * k; E3[2] = z * k; return E3; };
const gira = (q, j, x, y, z) => { const a = Math.sqrt(x * x + y * y + z * z); if (a < 1e-9) return; const s = sin(a / 2) / a, bx = x * s, by = y * s, bz = z * s, bw = cos(a / 2), ax = q[j], ay = q[j + 1], az = q[j + 2], aw = q[j + 3]; let X = bw * ax + bx * aw + by * az - bz * ay, Y = bw * ay - bx * az + by * aw + bz * ax, Z = bw * az + bx * ay - by * ax + bz * aw, W = bw * aw - bx * ax - by * ay - bz * az; const n = 1 / Math.sqrt(X * X + Y * Y + Z * Z + W * W); q[j] = X * n; q[j + 1] = Y * n; q[j + 2] = Z * n; q[j + 3] = W * n; };
const M9 = new Float32Array(9);
export class Filtro {
  constructor(rig, { f = 1, z = 1, hueso = {} } = {}) { const n = this.n = rig.n, F = k => new Float32Array(n * k); this.q = F(4); this.T = F(4); this.w = F(3); this.p = F(3); this.vp = F(3); this.s = F(3).fill(1); this.vs = F(3); this.A = F(4); this.Ap = F(3); this.As = F(3); this.k = F(1); this.c = F(1); this.listo = false; this.ant = 0; rig.M.bones.forEach((b, i) => { const [, hz, zt] = hueso[b] ? [0, ...hueso[b]] : CLASE.find(c => c[0].test(b)) || [0, 2.8, .6], o = TAU * hz * f * (/L\d?$/.test(b) ? .93 : /R\d?$/.test(b) ? 1.07 : 1); this.k[i] = o * o; this.c[i] = 2 * zt * z * o; }); }
  // coge impulso: un instante hacia el lado contrario de donde va
  antes(t = .075, cuanto = .16) { this.A.set(this.q); this.Ap.set(this.p); this.As.set(this.s); this.ant = t; this.ak = cuanto; }
  paso(r, dt, libre = 0) {
    const { n, q, T, w, p, vp, s, vs, k, c } = this; for (let i = 0; i < n; i++) aQ(r.rot[i * 3], r.rot[i * 3 + 1], r.rot[i * 3 + 2], T, i * 4);
    if (!this.listo) { q.set(T); p.set(r.pos); s.set(r.scl); w.fill(0); vp.fill(0); vs.fill(0); this.listo = true; this.ant = 0; return; }
    if (libre > 0 && dt > 0) for (let i = 0; i < n; i++) { const j = i * 4, l = i * 3, e = resta(T, j, q, j); gira(q, j, e[0] * libre, e[1] * libre, e[2] * libre); for (let u = 0; u < 3; u++) { w[l + u] = lerp(w[l + u], clamp(e[u] / dt, -9, 9), libre); p[l + u] = lerp(p[l + u], r.pos[l + u], libre); s[l + u] = lerp(s[l + u], r.scl[l + u], libre); vp[l + u] *= 1 - libre; vs[l + u] *= 1 - libre; } } if (libre >= 1) return;
    const m = max(1, Math.ceil(dt * 130)), h = dt / m; for (let g = 0; g < m; g++) { const an = this.ant > 0 ? this.ak : 0; this.ant -= h; for (let i = 0; i < n; i++) {
      const j = i * 4, l = i * 3, K = k[i], C = c[i]; let e; if (an) { e = resta(T, j, this.A, j); const a = Math.hypot(e[0], e[1], e[2]), f = a > .02 ? min(an, .26 / a) : 0, x = -e[0] * f, y = -e[1] * f, z = -e[2] * f; e = resta(this.A, j, q, j); e[0] += x; e[1] += y; e[2] += z; } else e = resta(T, j, q, j);
      for (let u = 0; u < 3; u++) { const d = l + u; w[d] += (K * e[u] - C * w[d]) * h; const tp = an ? this.Ap[d] - (r.pos[d] - this.Ap[d]) * an : r.pos[d], ts = an ? this.As[d] - (r.scl[d] - this.As[d]) * an : r.scl[d]; vp[d] += (K * (tp - p[d]) - C * vp[d]) * h; p[d] += vp[d] * h; vs[d] += (K * (ts - s[d]) - C * vs[d]) * h; s[d] = max(.001, s[d] + vs[d] * h); } gira(q, j, w[l] * h, w[l + 1] * h, w[l + 2] * h); } }
  }
  pon(r) { const q = this.q; for (let i = 0; i < this.n; i++) { const j = i * 4, x = q[j], y = q[j + 1], z = q[j + 2], w = q[j + 3]; M9[7] = 2 * (y * z - x * w); M9[6] = 2 * (x * z + y * w); M9[8] = 1 - 2 * (x * x + y * y); M9[1] = 2 * (x * y + z * w); M9[4] = 1 - 2 * (x * x + z * z); const e = euler(M9), l = i * 3; r.rot[l] = e[0]; r.rot[l + 1] = e[1]; r.rot[l + 2] = e[2]; } r.pos.set(this.p); r.scl.set(this.s); }
}
// el aire entra deprisa, sale despacio y descansa
export const aliento = t => { const p = t - Math.floor(t); return p < .36 ? smooth(0, .36, p) : p < .84 ? 1 - smooth(.36, .84, p) : 0; };
// ruido suave que no se repite, para lo que está vivo aunque no haga nada
export const pulso = (t, i) => noise2(t, i * 9.73 + .5);
// caras de la boca para cada gesto: sonrisa, torcida, abierta en reposo, dientes
export const LABIOS = { neutral: [.35, 0, 0, 0], happy: [.95, 0, .16, .9], angry: [-.75, 0, 0, .8], surprise: [0, 0, .5, .2], sad: [-.85, 0, 0, 0], think: [-.1, .7, 0, 0], point: [.3, .15, 0, 0], shrug: [-.45, .4, 0, 0], sleepy: [.1, 0, .10, 0], facepalm: [-.55, 0, 0, .4] };
const TONO = [[1, 0], [.8, .55], [.8, -.55], [-.7, .3], [-.7, -.3], [1.1, 0]]; // hacia dónde va cada cabeceo
export class Interprete {
  // F, la ficha: genio {f, z}, tr/cab reparto de tronco y cabeza, aire, vivo, blandos, boca, pico, acento, giro
  constructor(a, F = {}) {
    this.a = a; this.F = F; const r = a.rig, M = r.M; this.f = new Filtro(r, F.genio); this.t = Math.random() * 40; this.s = Math.random() * 90 | 0;
    this.fr = 0; this.tf = 9; this.rel = 0; this.rk = 0; this.habla = 0; this.gol = new Spring(0, 230, 15); this.nod = new Spring(0, 300, 17); this.lad = new Spring(0, 210, 13); this.cej = new Spring(0, 260, 15); this.ins = new Spring(0, 90, 13);
    this.lk = 0; this.mira = null; this.hy = this.hp = 0; this.hd = 0; this.ey = [0, 0]; this.fj = [0, 0]; this.ft = 0; this.des = 0; this.dy = [0, 0]; this.sil = null; this.cie = 0; this.o = 0; this.w = 0; this.L = LABIOS.neutral.slice(); this.Lt = F.labios || LABIOS.neutral; this.tb = 0; this.eco = null; this.nu = 0; this.en = 0; this.solo = 1; this.qt = 0; this.lb = 0; this.L8 = []; this.gs = ''; this.gt = 9; this.ri = 0; this.ab = 0; this.mk = 0;
    if (F.blandos) blandos(r, F.blandos); if (a.mesh.boca) this.boca = new Boca(a.gl, a.mesh, F.boca);
    // centro de los ojos y hueso que los lleva, sacados de la propia malla
    let n = 0, b = 0; const c = [0, 0, 0], V = new Float32Array(M.vb.buffer, M.vb.byteOffset, M.vb.byteLength >> 2); for (let i = 0; i < M.vb.length; i += 32) if (M.vb[i + 28] === 250) { for (let k = 0; k < 3; k++) c[k] += V[i / 4 + k]; b = M.vb[i + 29]; n++; } const top = r.idx.head ?? 0; if (n && !F.ojo) { this.oi = b; this.oo = c.map((v, k) => v / n - M.piv[b][k]); if (abs(this.oo[0]) > .02 * (M.info.h || 1)) this.oo[0] = 0; } else { this.oi = F.ojo ? r.idx[F.ojo[0]] : top; this.oo = F.ojo ? F.ojo[1] : [0, .2, .2]; } if (/^ojo/.test(M.bones[this.oi])) { this.oo = v3.sub([0, M.piv[this.oi][1], M.piv[this.oi][2]], M.piv[top]); this.oi = top; }
    const cl = k => M.bones.filter(x => k.test(x)); this.vivo = F.vivo || [...cl(/^(body|chest|c2|s2|manto)$/).map(x => [x, .012]), ...cl(/^(neck|c3)$/).map(x => [x, .016]), ...cl(/^head$/).map(x => [x, .026]), ...cl(/^(arm|wing[LR]|brazo)/).map(x => [x, .022]), ...cl(/^(fore|wing2|mano|hand)/).map(x => [x, .04])]; this.cab = F.cab || [['neck', .35], ['head', .65]].filter(([x]) => r.idx[x] !== undefined);
  }
  // algo que pasa dentro de un rato (los lentos reaccionan tarde)
  tras(d, fn) { if (d > 0) this.L8.push({ t: d, fn }); else fn(); }
  cambia(suave) { if (suave) this.f.antes(this.F.ant ?? .075, this.F.antk ?? .16); else this.f.listo = false; }
  // ---- hablar
  empieza() { if (this.man) { const m = this.man; this.man = null; m.fin?.(); } this.L8.length = 0; this.rel = 0; this.habla = 1; this.sil = null; } // nueva línea
  dice(q) { this.habla = 1; if (q.ini) this.frase(q); const c = q.c; if ('mbpMBP'.includes(c)) this.cie = .05; else if ('fvFV'.includes(c)) this.cie = .02; if (q.so || q.nu && this.F.todas) this.sil = { v: q.nu, t: 0, d: clamp(q.so ? q.du : .08, .07, .42), f: (q.em ? 1.18 : q.ton ? 1.04 : .84) * (q.tr ? .6 : 1) }; if (q.gol) this.golpe(q.gol, q); }
  frase(q) { this.ti = q.fin; if (this.fr++ && q.sn > 2 || this.tf > 3) { if (q.sn > 2) this.f.antes((this.F.ant ?? .075) * .8, .10); } this.tf = 0; this.ins.kick(this.F.insp ?? 1.6); if (Math.random() < .45) this.parpadea(); const d = q.fin === '…' ? .75 : .22; if (Math.random() < d) this.desvia(q.fin === '…' ? .9 : .45); }
  golpe(g, q) { if (g > .9) { this.en = 1; if (this.gs === 'happy') this.ri = .55; } const A = (this.F.acento ?? 1) * g, [x, z] = TONO[(Math.random() * (q?.fin === '!' ? 1 : TONO.length)) | 0], up = q?.fin === '?' ? -.6 : 1; this.gol.kick(23 * A); this.nod.kick(3.1 * A * x * up); this.lad.kick(1.7 * A * z); if (g > .5) { this.cej.kick(16 * A); this.a.sq.kick(-(this.F.goma ?? 1) * 1.5 * g * (q?.fin === '!' ? 1.5 : 1)); this.dy = [0, 0]; this.des = 0; } this.eco?.(g, q); }
  acaba() { if (this.gs === 'happy') this.ri = .8; this.habla = 0; this.rk = .001; this.parpadea(); this.des = 0; if (this.ti === '?') { this.cej.t = .5; } this.eco?.('fin', { fin: this.ti }); }
  calla() { this.habla = 0; this.rk = 0; this.rel = 0; this.cej.t = 0; this.sil = null; this.fr = 0; this.ti = ''; }
  // ---- escuchar
  asiente(f = 1, n = 1) { this.nod.kick(3.4 * f); if (n > 1) this.nu = .26; }
  ladea(f = 1) { this.lad.kick(3 * f); }
  respingo(f = 1) { this.nod.kick(-5 * f); this.cej.kick(22 * f); this.a.sq.kick(4 * f); }
  parpadea() { if (this.a.blinkT < 0) this.a.blinkT = 0; }
  // aparta la vista un momento, como quien busca la palabra
  desvia(t, d) { this.des = t; const s = Math.random() < .5 ? -1 : 1; this.dy = d ? [d[0] * s, d[1]] : [s * (.35 + Math.random() * .3), .25 + Math.random() * .3]; }
  apunta(dt) {
    const a = this.a, m = this.mira, L = this.F.giro || [1.05, .5], P = this.F.parte ?? .78; let y = 0, p = 0; if (m) { const E = a.at(a.rig.M.bones[this.oi], this.oo), l = m4.dir(m4.inv(a.mat), v3.sub(m, E)); y = Math.atan2(l[0], l[2]); p = -Math.atan2(l[1], Math.hypot(l[0], l[2])); this.atras = abs(y) > 2.2; if (this.atras) y = p = 0; }
    if (this.des > 0) { this.des -= dt; y += this.dy[0] * .55; p -= this.dy[1] * .4; } y = clamp(y * P, -L[0], L[0]); p = clamp(p * (p > 0 ? this.F.baja ?? P : P), -L[1], L[1]);
    if (abs(y - this.hy) + abs(p - this.hp) > (this.F.pereza ?? .10)) { if ((this.hd -= dt) < 0) { this.hy = y; this.hp = p; } } else this.hd = .05 + Math.random() * .09; // la cabeza sale un poco después que los ojos, y se está quieta mientras valga
  }
  ojos(dt, f, w) {
    const a = this.a, r = a.rig, A = a.a, suyo = A.mx !== undefined, dado = suyo || w.lx || w.ly; let x = suyo ? A.mx : w.lx, y = suyo ? A.my : w.ly; A.mx = A.my = undefined; if (!dado && this.mira && !this.atras) { const l = v3.sub(m4.pt(m4.inv(m4.mul(a.mat, r.W[this.oi])), this.mira), this.oo); x = Math.atan2(l[0], l[2]) / .62; y = Math.atan2(l[1], Math.hypot(l[0], l[2])) / .5; } if (this.des > 0) { x += this.dy[0] * 1.2; y += this.dy[1]; }
    if ((this.ft -= dt) < 0) { this.ft = .35 + Math.random() * 1.3; this.fj = [(Math.random() - .5) * .22, (Math.random() - .5) * .14]; } if (!dado) { x += this.fj[0]; y += this.fj[1]; } x = clamp(x, -1, 1); y = clamp(y, -.9, .9); const E = this.ey, d = Math.hypot(x - E[0], y - E[1]); if (d > .7) this.parpadea(); const k = d > .12 ? 42 : 22; E[0] = damp(E[0], x, k, dt); E[1] = damp(E[1], y, k, dt); f.lx = E[0]; f.ly = E[1];
  }
  labios(dt, f) {
    const S = this.sil, L = this.L, T = this.Lt; for (let i = 0; i < 4; i++) L[i] = damp(L[i], T[i], 11, dt); let o = L[2] * (this.habla ? .4 : 1), w = 0, di = L[3], v = 0; if (S) { S.t += dt; const u = S.t / S.d, e = u < .20 ? smooth(0, .20, u) : u < .60 ? 1 : 1 - smooth(.60, 1.18, u), V = VOCAL[S.v] || VOCAL.e; o = max(o * .5, V[0] * e * S.f); w = V[1]; v = min(1, e * 1.4); di = lerp(di, V[2], v * .7); if (u > 1.25) this.sil = null; } if (this.cie > 0) { this.cie -= dt; o = 0; }
    this.o = damp(this.o, o, o > this.o ? 40 : 34, dt); this.w = damp(this.w, w * v, 26, dt); f.mouth = max(this.o, a_boca(this.a, dt)); if (this.boca) this.boca.set({ o: f.mouth, w: this.w, sm: clamp(L[0] - this.w * .12, -1, 1), di, as: L[1] });
  }
  update(dt, phase) {
    const a = this.a, r = a.rig, F = this.F, f = a.face, w = a.want, A = a.a; this.t += dt; a.t += dt * a.speed; this.tf += dt; this.apunta(dt); A.fr = this.fr; A.tf = this.tf; A.gol = this.gol.step(dt); A.hy = A.hp = 0; A.tb = 0; A.y0 = 0; A.s = this.s; A.quieta = 0; A.talk = this.o; A.tt = this.t; A.flojo = 0; this.en = damp(this.en, 0, 1.5, dt); A.en = this.en; this.solo = damp(this.solo, this.mira ? 0 : 1, 2.5, dt); this.mk = damp(this.mk, this.man ? 1 : 0, 9, dt); A.mk = 1 - this.mk; A.solo = this.solo * A.mk; A.oye = this.habla ? 0 : 1;
    if (this.L8.length) for (const q of this.L8.splice(0)) if ((q.t -= dt) <= 0) q.fn(); else this.L8.push(q);
    r.reset(); { const m = 1 - this.qt; if (!this.lb && m > 0) { for (const [b, k] of this.cab) r.r(b, this.hp * k * m, this.hy * k * m, 0); for (const [b, k] of F.tr || []) r.r(b, 0, this.hy * k * m, 0); } }
    a.anim?.(r, phase ?? a.t, A, a); const libre = a.anim?.libre ? 1 : 0; if (A.sonr !== undefined && !this.habla) this.Lt = A.sonr ? LABIOS.happy : F.labios || LABIOS.neutral; this.lb = libre && a.anim.libre !== 2;
    if (this.rk > 0 && a.anim && this.reposo && a.anim !== this.reposo) { this.rk = min(1, this.rk + dt / 1.1); this.afloja(r, A, smooth(.35, 1, this.rk) * .42); }
    if (this.man) this.manda(r, dt, A); this.qt = clamp(A.quieta);
    if (!libre) { const ap = F.aire || {}, b = aliento(this.t * (ap.v || .27)) * (1 + .5 * this.habla), bn = ap.b || (r.idx.chest !== undefined ? 'chest' : r.idx.body !== undefined ? 'body' : null), i = this.ins.step(dt); if (bn) { const k = (ap.s ?? .018) * b + i * .05; r.s(bn, 1 + k, 1 + k * .55, 1 + k * 1.25); } const e = (F.nervio ?? 1) * (1 + .35 * this.habla), t = this.t * (F.vel || .5); this.vivo.forEach(([x, k], j) => r.r(x, pulso(t, j + this.s) * k * e, pulso(t * .9, j + 31 + this.s) * k * e, pulso(t * 1.1, j + 67 + this.s) * k * e)); }
    this.lk = libre ? min(1, this.lk + dt / .13) : 0; this.f.paso(r, dt, this.lk); this.f.pon(r);
    // encima, lo que no espera: cabeceos, temblor y botes
    if (this.nu > 0 && (this.nu -= dt) <= 0) this.nod.kick(2.4); const n = this.nod.step(dt), l = this.lad.step(dt), cj = this.cej.step(dt); for (const [b, k] of this.cab) r.r(b, n * k * .62, 0, l * k * .62); if (A.tb) { const q = A.tb, t = this.t; r.t('root', sin(t * 71) * q, 0, sin(t * 83 + 1) * q * .6); for (const [b, k] of this.cab) r.r(b, sin(t * 67) * q * 1.2 * k, sin(t * 59) * q * 2 * k, 0); } if (A.y0) r.t('root', 0, A.y0, 0);
    if (r.idx.browL !== undefined) { const h = (M_h(r.M) * .012) * clamp(cj, -1, 1.6); r.t('browL', 0, h, 0); r.t('browR', 0, h, 0); }
    if (r.soft && F.flojos) for (const [b, k0, k1] of F.flojos) { const q = r.soft[r.idx[b]]; q.k = lerp(k1, k0, A.flojo); q.g = lerp(0, -9, A.flojo); }
    this.cara(dt, f, w, cj, A); this.labios(dt, f); this.dale(r, f);
    a.blink -= dt; if (a.blink < 0) { a.blinkT = 0; a.blink = (F.parpado || 1) * (1.4 + Math.random() * 3.8); if (Math.random() < .2) a.blink = .22; } let b = 0; if (a.blinkT >= 0) { const v = F.lento || 1; a.blinkT += dt / v; b = a.blinkT < .06 ? a.blinkT / .06 : a.blinkT < .10 ? 1 : 1 - (a.blinkT - .10) / .08; if (a.blinkT > .18) { a.blinkT = -1; b = 0; } } A.parp = b;
    a.extra?.(r, dt, f); if (a.fin) a.fin(r, dt); if (r.soft) { r.E.M = a.mat; r.E.I = m4.inv(a.mat); r.E.dt = dt; r.E.y = a.suelo ?? -1e9; } r.compute(); if (!this.lejos) this.ojos(dt, f, w); let b2 = b; if (F.tuerto) { this.bh ||= []; this.bh.push(b); if (this.bh.length > F.tuerto) this.bh.shift(); b2 = this.bh[0]; } const D = a.vela ? 0 : a.gl.duerme || 0; if (a.eyes) a.eyes.set({ ...f, lid: max(D, a.noblink ? f.lid : max(f.lid, b)), lid2: max(D, a.noblink ? f.lid : max(f.lid, b2)) }); a.sq.step(dt); a.flash = max(0, a.flash - dt * 6); return a;
  }
  // la cara no se queda puesta: la risa cierra los ojos en los golpes, el susto se pasa, la pena baja la vista
  cara(dt, f, w, cj, A) { const g = this.gs, t = this.gt += dt; let { lid, low, ang, big, mood } = w; this.ri = max(0, this.ri - dt); if (g === 'happy') { if (mood === 'happy') { mood = this.ri > 0 || t < .5 ? 'happy' : ''; low = max(low, .40); } } else if (g === 'surprise' && mood === 'tiny' && t > 1.0) { mood = ''; big = 1.12; } else if (g === 'facepalm' && mood === 'shut' && t > 1.3 && this.gol.x > .5) { mood = ''; lid = .6; } if (A.lid !== undefined) lid = max(lid, A.lid); if (A.ojos !== undefined) mood = A.ojos; A.lid = A.ojos = undefined; for (const [k, v] of [['low', low], ['ang', ang], ['big', big]]) f[k] = damp(f[k], v, 16, dt); f.lid = damp(f.lid, max(0, lid - clamp(cj, 0, 1) * .22), this.F.parpa || 22, dt); f.mood = mood; }
  // tras hablar, el gesto se deshace a medias hacia el reposo
  afloja(r, A, k) { if (k < .01) return; const R = r.rot.slice(), P = r.pos.slice(), S = r.scl.slice(); r.reset(); this.reposo(r, this.a.t, A, this.a); const n = r.n; const a4 = this.B1 ||= new Float32Array(n * 4), b4 = this.B2 ||= new Float32Array(n * 4); for (let i = 0; i < n; i++) { aQ(R[i * 3], R[i * 3 + 1], R[i * 3 + 2], a4, i * 4); aQ(r.rot[i * 3], r.rot[i * 3 + 1], r.rot[i * 3 + 2], b4, i * 4); const e = resta(b4, i * 4, a4, i * 4); gira(a4, i * 4, e[0] * k, e[1] * k, e[2] * k); const x = a4[i * 4], y = a4[i * 4 + 1], z = a4[i * 4 + 2], w = a4[i * 4 + 3]; M9[7] = 2 * (y * z - x * w); M9[6] = 2 * (x * z + y * w); M9[8] = 1 - 2 * (x * x + y * y); M9[1] = 2 * (x * y + z * w); M9[4] = 1 - 2 * (x * x + z * z); const u = euler(M9); r.rot[i * 3] = u[0]; r.rot[i * 3 + 1] = u[1]; r.rot[i * 3 + 2] = u[2]; } for (let i = 0; i < P.length; i++) { r.pos[i] = lerp(P[i], r.pos[i], k); r.scl[i] = lerp(S[i], r.scl[i], k); } }
  // ---- manías: cosas pequeñas que hace cada cual mientras espera. fn(r, t, a) se suma a la postura
  haz(fn, d, o = {}) { this.man = { fn, d, t: 0, ...o }; this.f.antes(.09, .12); return this.man; }
  manda(r, dt, A) { const m = this.man, t0 = m.t; m.t += dt; if (m.ev) for (const [t, f] of m.ev) if (t >= t0 && t < m.t) f(m.e); if (m.t >= m.d) { this.man = null; m.fin?.(); return; } m.fn?.(r, m.t, A, this.a, m.e); }
  // pico con bisagra, o lo que cada ficha haga con la boca abierta
  dale(r, f) { const k = f.mouth, F = this.F; if (F.pico) { r.r('jaw', F.pico * k); r.s('jaw', 1 + this.w * .10, 1, 1 - this.w * .06); } F.abre?.(r, k, this.w); if (this.boca && r.idx.head !== undefined && !F.duro) r.s('head', 1 - .015 * k, 1 + .035 * k, 1); }
}
// quien siga usando «talk» y «mouth» a mano (escenas antiguas) también abre la boca
const a_boca = (a, dt) => { const v = max(a.want.mouth || 0, a.talk); a.talk = max(0, a.talk - dt * 5); return v; };
const M_h = M => M.info.h || 1.5;

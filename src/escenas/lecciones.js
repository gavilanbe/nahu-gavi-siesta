// Cada movimiento tiene su escena. Alguien lo cuenta a su manera, el dúo lo estrena de verdad (la misma física que jugando,
// con un mando que pulsa solo) y se lleva la etiqueta cosida. Nada de paneles: el hueco que tapa el movimiento se ve antes.
import { Ensayo, aprende, sabe } from '../poderes.js'; import { Etiqueta } from '../etiqueta.js'; import { Siesta } from '../ents/cosas.js'; import { v3, m4, clamp, lerp, damp, dampA, smooth, wrap, sin, cos, PI, TAU, abs, ease } from '../math.js';
const decir = s => (w, t, a, o = {}) => s.say(w, t, { a, shot: { blend: .35 }, ...o });
// lo que suelta al pasar cerca. El saludo empieza en un sitio y termina en el siguiente; la salida de la carrera, igual
export const OYE = { aire: 'Hoooo…', tigre: '…*la*.', cama: 'Qué… *prisas*.', galope: 'Preparados…', pico: '…*listos*…', molinete: '…*¡ya!*', fin: 'Ya… estáis *aquí*.' };
export const YA = {
  aire: [[['pausa', 'Descansad… por *mí*.', 'sleepy']], [['pausa', 'Sigo… aquí. Es mi… *fuerte*.', 'happy']]],
  tigre: [[['pausa', 'Muy… *fuerte*. Se ha oído… en mi casa.', 'happy'], ['gavi', '¿Y dónde vive usted?', 'think'], ['pausa', '*Aquí*.', 'point']], [['pausa', 'Del… *tigre*.', 'happy'], ['nahu', 'De *jaguar*.', 'angry'], ['pausa', '…', 'think']]],
  cama: [[['pausa', 'Esa cama… tiene *sueño*. Con *dos* siestas… se deja.', 'point'], ['gavi', '¿Y usted por qué no las *recoge*?', 'think'], ['pausa', 'Yo… las *hago*.', 'happy']], [['pausa', 'Id… *yendo*.', 'sleepy'], ['gavi', '¿Y usted?', 'think'], ['pausa', 'Yo… ya estoy *llegando*.', 'happy']]],
  galope: [[['pausa', 'Va… *ganando*.', 'happy'], ['nahu', '¿Quién?', 'think'], ['pausa', 'Todavía… *nadie*.', 'neutral']]],
  pico: [[['pausa', 'Se le cae… *encima*.', 'point']]], molinete: [[['pausa', '¿Sigue… dando *vueltas*?', 'surprise']]], fin: [[['pausa', 'Dormidla… *despacio*.', 'happy'], ['gavi', '¿Una siesta se puede dormir *deprisa*?', 'think'], ['pausa', 'Tú… *sí*.', 'point']], [['pausa', 'Hoooo… *la*.', 'happy'], ['gavi', 'Otra vez *no*.', 'facepalm']]] };
// ---- herramientas
// la cámara va con ellos: el ojo se desplaza lo justo y la mirada llega un poco tarde
export function sigue(s, o) { const p = s.G.pl, G = s.G, a = o.at0 || [p.p[0], p.p[1] + 1.3, p.p[2]], e = o.eye; let t0 = G.time; const at = a.slice(), ey = e.slice(); s.camF(() => { const dt = clamp(G.time - t0, 0, .05); t0 = G.time; const q = [p.p[0], p.p[1] + (o.y ?? 1.2), p.p[2]], k = o.k ?? 7; for (let i = 0; i < 3; i++) at[i] = damp(at[i], q[i], i === 1 ? k * .75 : k, dt); if (o.con) for (let i = 0; i < 3; i++) ey[i] = damp(ey[i], e[i] + (q[i] - a[i]) * o.con, 5, dt); return { eye: ey.slice(), at: at.slice(), fov: o.fov ?? .8 }; }, o.blend ?? .5); }
// verlos de frente desde el mejor lado: despejado, sin nadie en medio, con vista detrás y el sol en la cara
export function lado(s, d, h, y, a0) {
  const G = s.G, p = G.pl.p, at = [p[0], p[1] + y, p[2]], sol = G.gl.env.sun || [0, 1, 0]; let b = null; for (let i = 0; i < 16; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU / 16, F = [sin(a), 0, cos(a)], e = [p[0] + F[0] * d, p[1] + h, p[2] + F[2] * d]; let v = s.libre(at, e) * 2.4 + s.libre(at, [p[0] - F[0] * 12, p[1] + 2, p[2] - F[2] * 12]) * .7 + (sol[0] * F[0] + sol[2] * F[2]) * .35 - i * .035;
    for (const q of G.lvl.ents) { if (!q.marco && !(q instanceof Object && q.cuelga) || q.off || q.gone || !q.p) continue; const x = q.p[0] - p[0], z = q.p[2] - p[2], t = clamp((x * F[0] + z * F[2]) / d, 0, 1.15); if (t > .02 && Math.hypot(x - F[0] * d * t, z - F[2] * d * t) < 1.7) v -= 1.2; } if (!b || v > b.v) b = { v, a, e, at }; } return b; }
export async function frente(s, o = {}) { const p = s.G.pl, L = lado(s, o.d ?? 3.6, o.h ?? 1.0, o.y ?? 1.3, p.yaw + (o.a ?? 0)); s.cam(s.clear(L.at, L.e), L.at, o.fov ?? .74, o.blend ?? 0); await s.turn(L.a - (o.g ?? .38), 14); }
export async function estrena(s, fn) {
  const G = s.G, p = G.pl, E = new Ensayo(); if (s.skip) return; if (G.ui.bub) G.ui.bub.out = 0; p.d.free = null; p.d.to('back', .14); p.face = false; p.look = null; p.v = [0, 0, 0]; p.st = 'ground'; p.t = 0; p.flaps = p.vanos = 0; p.idle = 0; p.demo = E; const tk = s.tick(dt => E.paso(dt));
  try { await fn(E, p); } finally { s.untick(tk); p.demo = null; p.recoge?.(1); p.v = [0, 0, 0]; const f = !p.ground && G.col?.floor(p.p[0], p.p[1] + .2, p.p[2], .5, 60); if (f) p.put([p.p[0], f.y, p.p[2]], p.yaw); p.st = 'lock'; p.d.to('back', .15); p.d.play('idle', 'perch', { fade: .2 }); }
}
// frase suelta en pleno estreno: ni gesto ni cambio de plano
export const alVuelo = (s, w, t, o = {}) => s.say(w, t, { a: null, auto: .55, speed: 1.3, ...o });
// la cortinilla del movimiento: en el primer compás se ensaya, en el segundo se desenrolla la etiqueta
export async function premia(s, k, o = {}) {
  const G = s.G, p = G.pl, S = G.snd.song?.('l_' + k), t2 = S?.ts?.(16) ?? 1.8, tg = S?.ts?.(24) ?? 2.7; aprende(G, k); if (s.skip) { G.pancs.push(new Etiqueta(G, k)); return; }
  p.st = 'lock'; G.snd.jingle('l_' + k); const t0 = s.t; if (!o.quieta) await frente(s, { d: 3.9, h: 1.0, y: .92, fov: .74, ...(o.cam || {}) }); o.ensaya?.(p, t2); await s.until(() => s.t - t0 >= t2 - .46 || s.skip); const e = new Etiqueta(G, k); G.pancs.push(e); await s.wait(tg - t2 + .46);
  p.d.n.sq.x = .84; p.d.n.sq.kick(4.5); p.d.g.sq.x = .84; p.d.g.sq.kick(4.5); G.cam.punch?.(-.05, 0); G.fx.algodon([p.p[0], p.p[1] + 1.2, p.p[2]], 7, 1); G.snd.play('pompa', { v: .5 }); (o.remata || (q => { q.d.play('t_happy', 't_happy', { fade: .1, restart: true }); q.d.n.mood({ mood: 'happy' }); q.d.g.mood({ mood: 'happy' }); }))(p); await s.wait(1.15);
}
const siesta = (G, id) => G.lvl.ents.find(e => e.id0 === id && !e.gone && !e.off);
// un vistazo a la siesta que hace falta alcanzar
const mira = (s, id, off, fov = .6) => { const q = siesta(s.G, id); if (!q) return false; const p = q.p; s.cam([p[0] + off[0], p[1] + off[1], p[2] + off[2]], [p[0], p[1] + .15, p[2]], fov, 0); return true; };
// ---- las lecciones
export const LEC = {
  // el aleteo: la siesta está a la vista, en su propio tejado
  async aire(s, P, G) {
    const p = G.pl, D = decir(s), a = P.yaw0; await P.ponte(s); await D('gavi', 'Hola, don Pausa. Vamos con prisa.', 'happy'); await D('pausa', 'Prisa… Tuve una… {happy}En *marzo*.', 'think'); await D('nahu', 'Se nos ha quedado una siesta en el *tejado*.', 'point');
    if (mira(s, 'm.tejado', [5.6, 1.0, -5.2], .66)) await s.say('gavi', 'Y este no despega ni con *grúa*.', { a: 'facepalm' }); await D('pausa', 'No es… cuestión de *fuerza*. El pájaro… no tiene que *subirte*.', 'neutral'); await D('pausa', 'Solo… que no te dé tiempo… a *caer*.', 'point'); await D('gavi', '¿Eso es un consejo o un *accidente*?', 'think');
        await estrena(s, async (E, p) => {
      const R = [cos(a), 0, -sin(a)], F = [sin(a), 0, cos(a)], c = p.p.slice(); sigue(s, { eye: [c[0] + F[0] * 7.2 - R[0] * 4.6, c[1] + 1.2, c[2] + F[2] * 7.2 - R[2] * 4.6], y: .9, con: .22, fov: .86, blend: .6 }); E.anda(a, .06); await s.wait(.75); E.anda(a, .26); await s.wait(.12); E.pulsa('jump'); await s.wait(.36); E.suelta('jump'); await s.wait(.05); G.lento(.30, .70); E.pulsa('jump');
      await s.until(() => p.st === 'glide' || p.ground && p.t > .3 || s.skip); await alVuelo(s, 'nahu', '¡Estoy *volando*!', { auto: .25 }); let t = 0; await s.until(dt => (t += dt) > 1.0 || p.ground || s.skip); E.suelta('jump'); await s.until(() => p.ground || s.skip); E.para(); await s.wait(.45);
    });
    await D('gavi', 'Estás cayendo *despacio*.', 'neutral', { shot: { blend: .3 } }); await D('pausa', 'Eso… es. Casi me *mareo*.', 'happy'); await premia(s, 'aire', { cam: { y: 1.16, d: 4.5 }, ensaya: p => { p.d.to('cabeza', .2); p.d.play('t_happy', 'flap', { fade: .15 }); p.d.n.mood({ mood: 'happy' }); } });
    G.after = () => G.bark('gavi', 'Venga. Al *tejado*.', 1.5);
  },
  // el tigre: agacharse, pensárselo, olvidarse… y salir disparado
  async tigre(s, P, G) {
    const p = G.pl, D = decir(s), a = P.yaw0; await P.ponte(s); await D('gavi', '¿Pero cómo ha llegado usted *antes* que nosotros?', 'surprise'); await D('pausa', 'Salí… el *lunes*.', 'neutral'); await D('gavi', '…', 'facepalm');
    if (mira(s, 'm.isla', [-7.0, 2.2, 6.5])) await s.say('nahu', 'Hay una ahí arriba. Y no llego ni con *pájaro*.', { a: 'sad' }); await D('pausa', 'Para lo *alto*… no hay que correr. Hay que… *pensárselo*.', 'neutral'); await D('pausa', 'Primero… te *agachas*.', 'point');
    await estrena(s, async (E, p) => {
      const y = p.yaw, F = [sin(y), 0, cos(y)], R = [cos(y), 0, -sin(y)], c = p.p.slice(), cara = (d, h) => [[c[0] + F[0] * d + R[0] * d * .55, c[1] + h, c[2] + F[2] * d + R[2] * d * .55], [c[0] + F[0] * .2, c[1] + .85, c[2] + F[2] * .2]]; E.pulsa('low'); let [e0, t0] = cara(2.5, 1.0), k = 0; const T0 = G.time; s.camF(() => { k = clamp((G.time - T0) / 6); const [e, t] = cara(lerp(2.5, 1.55, ease.io(k)), 1.0); return { eye: e, at: t, fov: .74 }; }, .4); await s.wait(.6);
      await s.say('pausa', 'Te lo… *piensas*.', { a: null, auto: .3, low: 1 }); p.look = { lid: .62 }; G.snd.play('cri', { v: .5 }); await s.wait(.8); await s.say('pausa', 'Y cuando ya se te ha… *olvidado*…', { a: null, auto: .2, low: 1, speed: 1.5 }); p.look = { lid: .92 }; p.d.g.mood({ lid: .2, lx: -.6 }); G.snd.play('cri', { v: .5 }); await s.wait(1.25); await s.say('pausa', '…*saltas*.', { a: 'happy', auto: .12, low: 1, speed: 3 }); p.look = null;
      sigue(s, { eye: [c[0] - R[0] * 4.6 - F[0] * 2.9, c[1] + .9, c[2] - R[2] * 4.6 - F[2] * 2.9], y: .9, con: .24, k: 9, fov: .96, blend: 0 }); E.pulsa('jump'); await s.wait(.13); G.lento(.45, .5); // el aire del salto se lleva a don Pausa: una vuelta entera a la rama
      P.suelto = 1; const r0 = P.rx, w = P.per?.b; w?.kick(5); s.tween(1.15, k => { P.rx = r0 - TAU * k; if (P.per) P.p = P.per.cuelga; }, ease.out).then(() => { P.rx = r0; P.suelto = null; }).catch(() => { P.rx = 0; P.suelto = null; }); await s.wait(.3); E.suelta('jump'); E.suelta('low'); let t = 0; await s.until(dt => (t += dt) > 5 || p.ground && p.st !== 'tiger' && t > .3 || s.skip); await s.wait(.45); });
    await D('pausa', '…Uy.', 'surprise'); await D('pausa', 'El salto… del *tigre*.', 'happy'); await D('nahu', 'Yo soy un *jaguar*.', 'think'); await D('pausa', '…', 'think'); await D('pausa', 'Del *tigre*.', 'neutral'); await premia(s, 'tigre', { cam: { y: .62, h: .8, d: 3.6 }, ensaya: p => { p.d.play('muelle', 'duck', { fade: .2 }); p.d.n.mood({ ang: .5, lid: .2 }); } });
  },
  // el galope: el juez de la carrera. Se van por un lado de la pantalla y vuelven por el otro antes de que gire la cabeza
  async galope(s, P, G) {
    const p = G.pl, D = decir(s); await P.ponte(s, 2.2); await D('gavi', 'No me lo diga. El *lunes*.', 'facepalm'); await D('pausa', 'El… *domingo*. Hoy había… tráfico.', 'happy'); await D('nahu', '¿Y qué hace en una carrera?', 'think'); await D('pausa', 'Soy… el *juez*. Yo para las llegadas… tengo mucha *paciencia*.', 'point');
    await D('pausa', 'Tú… ¿con cuántas patas corres?', 'think'); await D('nahu', 'Con dos.', 'neutral'); await D('pausa', '¿Y cuántas… *tienes*?', 'point'); await D('nahu', '…Anda. *Cuatro*.', 'surprise'); await D('gavi', 'Toda la vida a su lado, y se entera *hoy*.', 'facepalm');
    const a = P.yaw0, F = [sin(a), 0, cos(a)], u = P.up0, S = p.p.slice(), sd = P.lado || 1, R = [cos(a) * sd, 0, -sin(a) * sd]; let ve = P.head(), vo = [0, 0, 0]; P.fijaEn = () => ve;
    await estrena(s, async (E, p) => {
      s.camF(() => ({ eye: [u[0] + F[0] * 4.1 - R[0] * 1.3, u[1] + 1.75, u[2] + F[2] * 4.1 - R[2] * 1.3], at: [u[0] + F[0] * .4 + R[0] * .1, u[1] + 1.80, u[2] + F[2] * .4 + R[2] * .1], fov: .80 }), .4); const tk = s.tick(dt => { const h = [p.p[0], p.p[1] + 1, p.p[2]]; for (let i = 0; i < 3; i++) ve[i] += (h[i] - ve[i]) * Math.min(1, dt * .55); }); await s.wait(.35);
      const y = Math.atan2(R[0], R[2]); E.anda(y); await s.wait(.24); E.pulsa('low'); await s.wait(1.25); // se han ido
      p.d.hide = true; E.para(); p.v = [0, 0, 0]; await s.wait(.8); const b = [S[0] - R[0] * 9 - F[0] * (P.vuelta ?? 0), 0, S[2] - R[2] * 9 - F[2] * (P.vuelta ?? 0)]; b[1] = G.lvl.ground(b[0], b[2], u[1] + 4); p.put(b, y); p.d.hide = false; p.st = 'gallop'; p.d.to('jockey', 0); p.v = [R[0] * 12, 0, R[2] * 12]; E.pulsa('low'); let t = 0; await s.until(dt => { t += dt; const dx = S[0] - p.p[0], dz = S[2] - p.p[2]; E.anda(Math.atan2(dx, dz)); return t > 2.5 || Math.hypot(dx, dz) < 2.4 || s.skip; }); E.suelta('low'); E.para(); G.snd.play('derrape', { p: p.p }); await s.wait(.45); s.untick(tk); p.d.hide = false; });
    p.d.hide = false; if (!s.skip) { await s.turn(a + PI); } P.fijaEn = null; await D('pausa', '¿Ya? No me ha dado tiempo… a *girar la cabeza*.', 'surprise'); await premia(s, 'galope', { ensaya: p => { p.d.to('jockey', .2); p.d.play('gallopIdle', 'jockey', { fade: .2 }); p.d.n.mood({ lid: .05, ang: .3 }); }, cam: { y: .7 } });
    G.after = () => G.bark('gavi', 'Y ahora, a por el del *café*.', 1.6);
  },
  // el picado: para enseñar a caerse hay que caerse. Y de paso se sabe cómo llega siempre antes
  async pico(s, P, G) {
    const p = G.pl, D = decir(s), u = P.up0, per = P.per, bot = G.lvl.boton, B = bot.p; await P.ponte(s, 3.3); await D('gavi', 'No pienso *preguntar*.', 'angry'); await D('pausa', 'Haces… *bien*.', 'happy'); await D('nahu', 'Ese botón no se mueve. Ni a *zarpazos*.', 'think'); await D('pausa', 'Este botón… no se pulsa. Se le… *cae* encima.', 'point'); await D('nahu', '¿Y cómo se cae uno a *propósito*?', 'think'); await D('pausa', 'Pues… dejando de *agarrarse*.', 'neutral');
    if (s.skip) { P.fuera(); await premia(s, 'pico'); return; }
    // se suelta uña a uña
    const a = P.yaw0, F = [sin(a), 0, cos(a)], R = [cos(a), 0, -sin(a)], c = per.cuelga; s.cam([c[0] + F[0] * 3.3 + R[0] * 1.5, c[1] - 1.15, c[2] + F[2] * 3.3 + R[2] * 1.5], [c[0] + F[0] * .2, c[1] - .72, c[2] + F[2] * .2], .74, 0); P.fijaEn = () => [c[0] + F[0] * 3.0 + R[0] * .8, c[1] - 1.0, c[2] + F[2] * 3.0 + R[2] * .8]; P.suelto = 1; P.suel = 0; P.set('suelta', { fade: .3 }); P.a.mood({ lid: .35 }); await s.wait(.5); const zarpa = async (n, w) => { G.snd.play('pinza', { p: P.p, r: 1.3 - n * .1 }); per.b.kick(-1.1); per.peso = 1 - n * .16; s.tween(.34, k => { P.suel = n - 1 + k; }, ease.back).catch(() => { }); await s.wait(w); };
    await zarpa(1, .62); await zarpa(2, .75); await zarpa(3, .55); await s.say('pausa', 'Con… *permiso*.', { a: null, auto: .3, low: 1 }); if (s.skip) { P.fuera(); await premia(s, 'pico'); return; }
    // cae, el botón se hunde y ahí va
    const alto = B[1] + .55; let vy = 0, fase = 0, tq = 0, tv = 0, fv = 1.0; const ojo = [B[0] + F[0] * 7.0 + R[0] * 3.4, B[1] + .9, B[2] + F[2] * 7.0 + R[2] * 3.4]; s.camF(() => { const y = fase < 2 ? lerp(c[1] - .6, B[1] + 1.0, .7) : P.p[1] - .5; fv = fase < 2 ? 1.0 : lerp(1.0, .34, smooth(.05, 1.0, tv)); return { eye: ojo, at: fase < 2 ? [B[0] * .7 + P.p[0] * .3, y, B[2] * .7 + P.p[2] * .3] : [P.p[0], y, P.p[2]], fov: fv }; }, 0); await s.wait(.18); G.snd.play('pinza', { p: P.p, r: .8 }); per.peso = 0; per.b.kick(-5.5); P.suel = 4; P.fijaEn = null;
    P.vuelo = dt => { if (!fase) { vy -= 24 * dt; P.p[1] += vy * dt; P.p[0] = lerp(P.p[0], B[0], Math.min(1, dt * 6)); P.p[2] = lerp(P.p[2], B[2], Math.min(1, dt * 6)); P.rx = lerp(P.rx, 0, Math.min(1, dt * 5)); if (P.p[1] - .95 < alto) { fase = 1; tq = .17; bot.pound(B); G.cam.shake(.25, .3); P.a.sq.x = .5; P.a.mood({ mood: 'tiny' }); } } else if (fase === 1) { P.p[1] = alto + .82; if ((tq -= dt) <= 0) { fase = 2; vy = 27; P.a.sq.x = 1.35; P.a.sq.kick(-3); G.snd.play('muelle', { p: B }); G.snd.play('silbato', { p: B, r: .7, v: .35 }); G.fx.ringDust(B, 16, .8, 7, .5, [1.9, 1.7, 1.75]); G.cam.shake(.3, .35); } } else { tv += dt; vy -= 4 * dt; P.p[1] += vy * dt; P.p[0] += F[0] * 4.5 * dt; P.p[2] += (F[2] * 4.5 + 4) * dt; P.rx += dt * .9; P.ry = (P.ry || 0) + dt * 2.2; } };
    await s.until(() => fase === 2 || s.skip); s.say('pausa', 'Ya… ~*voooy*~…', { a: null, auto: .35, speed: 2.4, low: 1 }).catch(() => { }); await s.wait(1.55);
    // desde donde va él: dos caras mirando hacia arriba, y luego hacia allá
    { const q = p.p.slice(), k = a + .25, G2 = [sin(k), 0, cos(k)], T0 = G.time, up = [q[0] + G2[0] * 7, q[1] + 16, q[2] + G2[2] * 7]; p.yaw = k; p.look = { mood: 'tiny' }; p.d.n.mood({ mood: 'tiny' }); p.d.g.mood({ mood: 'tiny' }); s.mirad = up; const tk = s.tick(() => { const u = clamp((G.time - T0) / 2.2); s.mirad = [up[0] + G2[0] * 16 * u, up[1] - 13 * u, up[2] + G2[2] * 16 * u]; }); s.camF(() => { const u = clamp((G.time - T0) / 2.6); return { eye: [q[0] + G2[0] * 2.7, q[1] + lerp(4.3, 3.7, u), q[2] + G2[2] * 2.7], at: [q[0] + G2[0] * .1, q[1] + 1.25, q[2] + G2[2] * .1], fov: .74 }; }, 0); await s.wait(1.7); P.fuera(); s.untick(tk); s.mirad = null; p.look = null; }
    await D('gavi', '…', 'surprise', { shot: { blend: 0 } }); await D('gavi', 'Conque es *así* como llega antes.', 'think'); await D('nahu', 'Yo quiero *uno* de esos.', 'happy'); await premia(s, 'pico', { cam: { y: 1.05, d: 4.1 }, ensaya: p => { p.d.play('t_point', 't_point', { fade: .2 }); } });
  },
  // el molinete: lleva desde ni se sabe dando vueltas en un flotador
  async molinete(s, P, G) {
    const p = G.pl, D = decir(s), u = P.up0; await P.ponte(s, 4.3); await D('pausa', '¿Cómo… se… *para*… esto?', 'think'); await D('gavi', '¿Cuánto lleva usted *así*?', 'surprise'); await D('pausa', '¿En qué *mes*… estamos?', 'think'); await D('nahu', '¿Y no se marea?', 'think'); await D('pausa', 'Se marea… el *mundo*. Yo… estoy *quieto*.', 'happy');
    await D('pausa', 'Probadlo. Coges al pájaro… por los *pies*…', 'point'); await D('gavi', '¿*Perdón*?', 'surprise'); await D('pausa', '…y das *vueltas*. Cuando no sepas… dónde es *arriba*… lo *sueltas*.', 'neutral'); await D('gavi', 'Nahu. Ni se te *ocurra*.', 'angry'); await D('nahu', '…', 'happy');
    const a = Math.atan2(u[0] - p.p[0], u[2] - p.p[2]), F = [sin(a), 0, cos(a)], R = [cos(a), 0, -sin(a)]; let pum = 0;
    await estrena(s, async (E, p) => {
      const c = p.p.slice(), m = v3.lerp(c, u, .5); { const v = [1, -1].map(k => s.libre([u[0], u[1] + 7, u[2]], [m[0] + R[0] * 6.2 * k, c[1] + 1.7, m[2] + R[2] * 6.2 * k]) + s.libre([m[0], c[1] + 1, m[2]], [m[0] + R[0] * 6.2 * k, c[1] + 1.7, m[2] + R[2] * 6.2 * k])); if (v[1] > v[0] + .05) for (let i = 0; i < 3; i++) R[i] *= -1; } s.camF(() => ({ eye: [m[0] + R[0] * 6.2 - F[0] * 1.2, c[1] + 1.7, m[2] + R[2] * 6.2 - F[2] * 1.2], at: [m[0], c[1] + .95, m[2]], fov: .84 }), .35); await s.wait(.3); E.pulsa('hit'); let t = 0; await s.until(dt => (t += dt) > 2.1 || s.skip); E.anda(a, .9); await s.wait(.05); E.suelta('hit'); await s.wait(.02); E.para(); t = 0;
      await s.until(dt => { t += dt; const g = p.d.free?.p; if (!pum && (t > .55 || g && v3.distXZ(g, u) < 1.9)) { pum = 1; P.revienta(); G.cam.shake(.2, .3); } return pum && t > .75 || s.skip; }); if (!pum) { pum = 1; P.revienta(); }
      const q = P.p.slice(); let T0 = G.time; s.camF(() => { const dt = clamp(G.time - T0, 0, .05); T0 = G.time; for (let i = 0; i < 3; i++) q[i] = damp(q[i], P.off ? c[i] + (i === 1 ? 6 : 0) : P.p[i] - (i === 1 ? .35 : 0), 7, dt); return { eye: [m[0] + R[0] * 6.2 - F[0] * 1.2, c[1] + 1.5, m[2] + R[2] * 6.2 - F[2] * 1.2], at: q.slice(), fov: .74 }; }, .16); s.say('pausa', '~*Graaaciaaas*~…', { a: null, auto: .7, speed: 1.6, low: 1 }).catch(() => { }); await s.wait(2.5); });
    if (!pum) P.revienta(); P.fuera(); p.d.g.mood({ mood: 'dizzy' }); await D('gavi', '…', null, { e: { mood: 'dizzy' }, shot: { blend: 0 } }); await D('gavi', '…Otra.', null, { e: { mood: 'dizzy' } }); await D('gavi', '¡*Otra*!', 'happy'); await premia(s, 'molinete', { cam: { y: 1.16, d: 4.5 }, ensaya: p => { p.d.play('t_happy', 'spin', { fade: .2 }); } });
  },
  // y cuando no queda nada que enseñar, da lo único que tiene
  async fin(s, P, G) {
    const D = decir(s), u = P.up0, a = P.yaw0; await P.ponte(s, 2.6); await D('gavi', '¿Y ahora adónde nos toca ir?', 'think'); await D('pausa', 'A… *ningún* sitio. Ya lo sabéis… *todo*.', 'happy'); await D('pausa', 'A mí me llevó… *once* años.', 'neutral'); await D('pausa', 'Tomad… esta siesta. La empecé el *jueves*… y la tengo a medias.', 'point');
    const h = [P.p[0], P.p[1] - .5, P.p[2]], to = [u[0] + sin(a) * 1.3, 0, u[2] + cos(a) * 1.3]; to[1] = G.lvl.ground(to[0], to[2], u[1] + 2); G.flag('pausa.da', 1); G.snd.play('zas'); G.lvl.add(new Siesta(h, { id0: 'm.pausa', from: h, to, dur: 1.1, arc: .8 })); await s.wait(1.2);
  },
};
// el flotador da vueltas; al hablar, frena un poco con la mano
export function gira(P, dt) { const q0 = abs(wrap(P.yaw0 + .25 - P.yaw_)), v = P.busy ? lerp(.38, 3.4, smooth(.9, 2.2, q0)) : 1.9, G = P.G, p = G.pl.p, u = P.up0; P.vg = damp(P.vg ?? v, v, P.busy ? 6 : 2, dt); P.yaw_ = wrap(P.yaw_ + P.vg * dt); if (!P.busy && G.mode === 'play') P.yaw0 = Math.atan2(p[0] - u[0], p[2] - u[2]); const q = wrap(P.yaw0 + .25 - P.yaw_), cerca = v3.distXZ(p, u) < 13; P.hy = damp(P.hy, cerca ? q : 0, 13, dt); P.p = [u[0], u[1] + 1.34 + sin(P.t * 2.1) * .03, u[2]]; P.rz = sin(P.t * 1.7) * .05; if ((P.are = (P.are || 0) - dt) < 0 && v3.dist(P.p, G.cam.eye) < 30) { P.are = .16; const a = P.yaw_ + 2; G.fx.polvo([u[0] + sin(a) * 1.35, u[1] + .05, u[2] + cos(a) * 1.35], 1, { s: .2, sp: .9, c: [1.1, .95, .68] }); } }
void m4; void dampA; void smooth; void wrap; void abs; void sabe;

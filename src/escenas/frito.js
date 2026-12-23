// Caer: se queda frito a media paliza. Le saltan tres ovejas de contar mientras se le cierran los ojos,
// y al abrirlos se ve lo que ve él: a Gavi plantado en su barriga, y no de buen humor.
import { Actor } from '../actor.js'; import { animOf } from '../chars/gente.js'; import { v3, clamp, lerp, damp, sin, cos, abs, PI, ease, smooth } from '../math.js';
const eje = Y => [[sin(Y), 0, cos(Y)], [cos(Y), 0, -sin(Y)]], libre = (G, o, d, l) => !G.col.ray(o, d, l);
export async function frito(G, s, linea) {
  const p = G.pl, d = p.d, L = G.lvl, ui = G.ui, [F, S] = eje(p.yaw), wy = G.col.waterAt(p.p[0], p.p[2]), agua = wy > p.p[1] + .4; let u0 = p.p[1]; const vel = v => s.skip ? 7 : v; s.tick(() => { const I = G.in; if (!s.skip && s.t > .5 && (I.hit('jump') || I.hit('hit') || I.hit('use'))) s.skip = true; }); G.snd.music(null, .6); G.snd.play('ko');
  if (agua) s.tick(dt => { if (p.st === 'ko' && !p.frito2) { u0 = p.p[1] = damp(p.p[1], wy - .30 + sin(G.time * 2) * .04, 5, dt); p.v = [0, 0, 0]; } }); await s.wait(.40);
  // desde arriba, cada vez más cerca y más torcida: a él ya se le va la cabeza
  let B = null; s.camF(t => { const h = d.n.at('head', [0, .1, 0]); B = B ? v3.lerp(B, h, .14) : h; const q = ease.io(clamp(t / 2.4)), at = v3.mad(v3.add(B, [0, .02, 0]), F, .20), e = [at[0] + F[0] * lerp(1.45, 1.05, q) + S[0] * lerp(.75, .10, q), at[1] + lerp(2.1, 1.7, q), at[2] + F[2] * lerp(1.45, 1.05, q) + S[2] * lerp(.75, .10, q)]; return { eye: v3.lerp(at, e, s.libre(at, e)), at, fov: .86, roll: .10 * q + sin(t * 1.3) * .03 }; }, .5);
  const ov = [0, 1, 2].map(i => { const a = new Actor(G.gl, 'oveja'); a.play(animOf('oveja', 'idle')); a.mood({ lid: .3 }); return { a, n: i + 1, t: -.30 - i * .44, p: null }; });
  const reb = { update(dt) { for (const o of ov) { o.t += dt; const u = o.t / 1.0; o.p = null; if (u <= 0 || u >= 1 || !B) continue; const x = lerp(-2.2, 2.2, u), g = clamp((u - .27) / .46), h = g > 0 && g < 1 ? 1.12 * sin(g * PI) : .15 * abs(sin(u * 23)), c = v3.mad(v3.mad(B, F, .34), S, x), y = G.col.floor(c[0], u0 + .8, c[2], .5, 2)?.y ?? u0; if (g > 0 && !o.s) { o.s = 1; G.snd.play('ovejasalta', { v: .45, r: 1.15 + o.n * .1 }); G.snd.play('letra', { v: .35, n: o.n * 2, r: .5 }); } if (g >= 1 && !o.c) { o.c = 1; o.a.sq.x = .76; } o.k = smooth(0, .12, u) * (1 - smooth(.88, 1, u)); o.p = [c[0], Math.max(y, agua ? wy : -1e9) + h, c[2]]; o.a.update(dt); o.a.place(o.p, p.yaw + PI / 2, .46 * o.k, g > 0 && g < 1 ? -.55 * cos(g * PI) : 0); } },
    draw() { for (const o of ov) if (o.p) o.a.draw(); },
    drawFx() { for (const o of ov) if (o.p && o.s) { const k = clamp((o.t - .27) / .16); ui.world(String(o.n), [o.p[0], o.p[1] + .52 + .10 * k, o.p[2]], .40 * ease.back(k) * o.k, [2, 1.75, 1.1]); } }, shadow(fx) { for (const o of ov) if (o.p) fx.shadow([o.p[0], u0, o.p[2]], .26, .5); } }; L.ents.push(reb);
  // Gavi salta al suelo, mira el panorama y se tapa la cara
  const g0 = [d.gmat[12], d.gmat[13], d.gmat[14]], atras = libre(G, v3.add(p.p, [0, .5, 0]), v3.mul(F, -1), 1.9), de = v3.add(p.p, atras ? v3.mul(F, -1.62) : v3.mad(v3.mul(S, .85), F, -.7)), gy = agua ? wy - .1 : G.col.floor(de[0], p.p[1] + .8, de[2], .5, 2)?.y ?? p.p[1]; d.free = { p: g0, yaw: p.yaw, s: d.scale }; let gt = 0; const sal = s.tick(dt => { if (!d.free) return; gt += dt; const k = clamp(gt / .36); d.free.p = [lerp(g0[0], de[0], k), lerp(g0[1], gy, k) + sin(k * PI) * .42, lerp(g0[2], de[2], k)]; if (k >= 1 && !sal.y) { sal.y = 1; d.g.sq.kick(-3); d.play(null, 't_facepalm', { fade: .1 }); G.snd.play('posa', { v: .5 }); } }); d.play(null, 'flap', { fade: .06 });
  await s.wait(.78); p.frito = 1; G.snd.play('ronquido', { v: .7 }); ui.lidV = vel(1.5); ui.lidT = .40; await s.wait(.34); ui.lidT = .10; await s.wait(.30); await s.close(vel(1.5)); reb.gone = true; s.untick(sal); ui.bub = null; G.bk = null;
  // ya está en sitio seguro, tumbado y con Gavi encima
  const m = L.def.back?.(L) || [...L.at('inicio'), L.yaw('inicio')]; p.frito2 = 1; G.shots.length = 0; d.free = null; p.put(m, m[3]); p.hp = p.hpMax; p.dying = false; p.inv = 0; L.def.onKO?.(L); G.snd.level(L.name);
  const Q = s.skip ? null : panza(G, s); if (Q) { await s.wait(.62); await bofetada(G, s, Q, linea, vel); } else await s.wait(.35); const cuenta = !Q && !s.skip; Q?.quita();
  p.frito = p.frito2 = 0; p.reposo = null; d.free = null; p.put(m, m[3]); p.inv = 2; d.play('idle', 'perch', { fade: 0 }); G.cam.snap(); ui.show('hp'); d.n.sq.x = .72; await s.open(4.6); if (cuenta) await s.say('gavi', linea, { auto: 1.3 });
}
// ---- lo que ve él, tumbado: a Gavi plantado en su barriga. null si detrás no hay sitio para tumbarse
export function panza(G, s) {
  const p = G.pl, d = p.d, [F, S] = eje(p.yaw); if (!libre(G, v3.add(p.p, [0, .5, 0]), v3.mul(F, -1), 1.35)) return null;
  const tapan = G.lvl.ents.filter(e => e.p && e.p !== p.p && !e.off && !e.gone && !e.solid && !e.use && v3.dist(e.p, p.p) < 1.5); for (const e of tapan) e.off = true; // que nada flote por delante de los ojos: zetas, pipas
  p.reposo = 'ko'; p.set('lock'); d.play('ko', null, { fade: 0, restart: true }); const Q = d.free = { p: p.p.slice(), yaw: p.yaw + PI, rx: .16, s: d.scale, la: 0 }; let la = 0;
  const tk = s.tick(dt => { la = damp(la, Q.la, 16, dt); const q = d.n.at('chest', [0, -.12, .24]); Q.p = [q[0] + F[0] * (.13 - la * .05), q[1] - .02, q[2] + F[2] * (.13 - la * .05)]; Q.rx = .06 + la * .15; }); d.play(null, 't_think', { fade: 0 });
  let E = null, A = null; s.camF(t => { const e = d.n.at('head', [0, .24, .46]), a = d.g.at('head', [0, .10, .02]); E = E ? v3.lerp(E, e, .10) : e; A = A ? v3.lerp(A, a, .16) : a; return { eye: E, at: [A[0] - S[0] * .10, A[1] + sin(t * 1.7) * .008, A[2] - S[2] * .10], fov: 1.02, roll: sin(t * .9) * .035 - .05 }; }, 0);
  Q.quita = () => { s.untick(tk); for (const e of tapan) e.off = false; p.reposo = null; d.free = null; }; return Q;
}
// abre medio ojo, lo cierra, lo abre… y Gavi lo acaba de espabilar. r: prisa
async function bofetada(G, s, Q, linea, vel, r = 1, au = .75) {
  const ui = G.ui, d = G.pl.d; ui.lidV = 1.7 * r; ui.lidT = .52; await s.wait(.40 / r); ui.lidT = .86; await s.wait(.22 / r); await s.open(vel(2.6 * r)); Q.la = 1; await s.say('gavi', linea, { auto: au, a: 'angry', w: 136, e: { ang: 1, lid: .42 } });
  Q.la = .2; d.play(null, 'slap', { restart: true, fade: .04 }); await s.wait(.17); G.snd.play('bofeton', { r: 1.12 }); G.cam.shake(.10, .2); ui.lidV = 16; ui.lidT = 1; await s.until(() => ui.lid >= 1); await s.wait(.10);
}
// se ha dormido el principio entero (cabezada.js): se despierta en su sitio y con el mando en la mano, y se lo cuentan de camino
const PERDIDO = [['nahu', '¿Me he *perdido* algo?', .7], ['gavi', 'Un *robo*. La del faro se ha llevado las *siestas*.', 1.2], ['nahu', '¿Y la *mía*?', .6], ['gavi', '*Desperdigada*. Como todas. {point}Hay una en ese *tejado*.', 1.3], ['gavi', '{shrug}Subir no sé cómo se *sube*.', 1.5]];
export async function espabila(G, s) {
  const p = G.pl, d = p.d, ui = G.ui, m = G.lvl.def.back(G.lvl); s.ticks.length = 0; s.who = {}; s.last = null; d.free = null; p.put(m.slice(0, 3), m[3]); G.snd.level('modorra'); const Q = panza(G, s); await s.despierta(false);
  if (Q) { const t0 = s.t; s.tick(() => { const I = G.in; if (!s.skip && s.t > t0 + .25 && (I.hit('jump') || I.hit('hit') || I.hit('use') || I.hit('pause'))) s.skip = true; }); await bofetada(G, s, Q, 'Te has *dormido*.', v => s.skip ? 7 : v, 1.7, .38); Q.quita(); }
  p.put(m.slice(0, 3), m[3]); d.play('idle', 'perch', { fade: 0 }); G.cam.snap(); d.n.sq.x = .72; ui.lidV = 4.6; ui.lidT = 0; G.after = () => G.charla(PERDIDO);
}

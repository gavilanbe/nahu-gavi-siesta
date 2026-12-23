// Cosas de rodaje que usan todas las tomas
import { m4, v3, clamp, lerp, damp, dampA, smooth, sin, cos, PI, TAU, abs, ease, noise2, wrap } from '../../src/math.js';
export { m4, v3, clamp, lerp, damp, dampA, smooth, sin, cos, PI, TAU, abs, ease, noise2, wrap };
export const sua = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); }, suma = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * u * (u * (6 * u - 15) + 10); };
// cámara en mano: un temblor lento y pequeño, nada de zarandeo
export const mano = (t, k = 1, s = 0) => [noise2(t * .55, 3 + s) * .06 * k, noise2(t * .62, 11 + s) * .045 * k, noise2(t * .5, 19 + s) * .06 * k];
export const TODO = { aire: 1, tigre: 1, galope: 1, pico: 1, pipas: 1, molinete: 1 };
const hyp = Math.hypot;
export const U = {
  limpia(G) { G.scene?.abort(); G.scene = null; G.after = null; G.bk = null; G.ui.bub = G.ui.toast = G.ui.banner = G.ui.prompt = null; G.pancs.forEach(q => q.libera?.()); G.pancs = []; G.ui.lid = G.ui.lidT = 0; G.ui.bars = G.ui.barT = 0; G.ui.fade = 0; G.gl.lente = null; G.slow = 1; G.slowT = G.stopT = 0; G.menu = null; const p = G.pl, d = p.d; d.free = d.mira = d.miraG = null; d.hide = d.hideG = 0; d.wind = 0; d.scale = 1; p.reposo = p.fixP = null; p.dream = 0; p.idle = 0; p.ev = null; p.maskOn = 0; p.cafe = 0; p.wet = 0; },
  // ui: 0 nada · 'lid' solo los párpados · 'globo' quien habla y los párpados · 1 todo
  // el globo no se desenfoca: se dibuja en el primer instante de cada fotograma (U.nf) y en los demás se repite tal cual
  nf: 0, nitido(b) { if (!b || b.__q) return; const f = b.draw; b.__q = 1; b.draw = u => { const B = u.B; if (b.__f !== U.nf || !b.__s) { const a = B.n; b.__f = U.nf; f.call(b, u); b.__s = B.b.slice(a * 32, B.n * 32); } else { B.b.set(b.__s, B.n * 32); B.n += b.__s.length / 32; } }; },
  pinta(G, ui, dt, capa) { const u = G.ui, v = u.drawHud, d = u.draw; U.nitido(u.bub); if (!ui) u.draw = () => { }; else if (ui === 'lid') u.draw = () => { capa?.(u); d.call(u, true); }; /* la capa va debajo de los párpados */ else if (ui === 'globo') u.drawHud = () => { }; try { G.draw(dt); } finally { u.drawHud = v; u.draw = d; if (!ui) u.models.length = 0; } },
  // el jugador corre hacia un rumbo del mundo: se gira la cámara de juego (la que manda en los mandos) sin que se vea
  rumbo(G, yaw) { G.cam.yaw = yaw; G.cam.man = 2; G.cam.des = 0; G.cam.gi = null; },
  // corre por una lista de puntos [x, z]
  ruta(G, X, pts, r = .9) { const p = G.pl.p; X.i ??= 0; while (X.i < pts.length - 1 && hyp(pts[X.i][0] - p[0], pts[X.i][1] - p[2]) < r) X.i++; const q = pts[X.i]; const a = Math.atan2(q[0] - p[0], q[1] - p[2]); X.ra = X.ra == null ? a : dampA(X.ra, a, 9, 1 / 60); U.rumbo(G, X.ra); },
  pon(G, p, yaw = 0) { G.pl.put(p, yaw); G.pl.v = [0, 0, 0]; G.cam.yaw = yaw; },
  suelo: (G, x, z, y = 200) => G.col.floor(x, y, z, 0, 400)?.y ?? 0,
  // posición del dúo con la altura suavizada: los pasos no zarandean la cámara
  p(G, X, k = 7, dt = 1 / 60) { const p = G.pl.p; if (!X.sp) X.sp = p.slice(); X.sp = [p[0], damp(X.sp[1], p[1], k, dt), p[2]]; return X.sp; },
  // ojo puesto alrededor del dúo: a = ángulo desde su espalda (0 detrás, PI delante), d distancia, h altura
  alr(p, yaw, a, d, h, at = [0, 1.15, 0], fov = .8, roll = 0) { const y = yaw + PI + a; return { eye: [p[0] + sin(y) * d, p[1] + h, p[2] + cos(y) * d], at: [p[0] + at[0], p[1] + at[1], p[2] + at[2]], fov, roll }; },
  // un bicho nuevo de los que ya hay en el nivel; quieto: true → lo mueve la toma
  bicho(G, k, x, z, o = {}) { const L = G.lvl, m = L.ents.find(e => e.m === k); if (!m) throw new Error('aquí no hay ' + k); const e = L.add(new m.constructor([x, o.y ?? U.suelo(G, x, z, o.desde ?? 60), z], { yaw: 0, ...o })); e.spawnT = 0; if (o.yaw != null) e.yaw = o.yaw; if (o.quieto) { e.ai = () => { }; e.st = 'pose'; } return e; },
  fuera(G, ks, r = 60) { for (const e of G.lvl.ents) if (ks.includes(e.m)) { e.gone = true; } },
  // despeja lo que estorba al encuadre: zetas, pelotas, pipas…
  despeja(G, x, z, r = 12, q = ['Zeta', 'Puf', 'Pickup']) { for (const e of G.lvl.ents) if (e.p && q.some(n => e.constructor.name.includes(n)) && hyp(e.p[0] - x, e.p[2] - z) < r) { e.off = true; e.gone = true; } },
  // no le hacen daño, y sin el parpadeo de invulnerable
  duro(G) { G.pl.hurt = () => false; G.pl.inv = 0; },
  gente(G, sin_ = []) { for (const e of G.lvl.ents) if (sin_.includes(e.constructor.name)) e.off = true; },
  quita(G, f) { for (const e of G.lvl.ents) if (f(e)) { e.off = true; e.gone = e.gone; } },
};

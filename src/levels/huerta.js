// Huerta Duermevela: un huerto crecido encima de una cama gigante. Diez siestas.
import '../chars/huerta.js'; import { LEVELS } from '../world.js'; import { Zeta, Siesta, Pickup, near } from '../ents/cosas.js'; import { Cama, Puerta, Nube, Prop } from '../ents/mundo.js'; import { rebano, Letrero, sol } from '../ents/comun.js'; import { Despertaton, Trompetijo, Moka, Gallito } from '../ents/enemigos.js'; import { Molino, Gafas, Hermana, Cuervo, Eusebio, Expres, Dormideras, Emboscada, Llave, Balsa, Boton, fija } from '../ents/huerta.js'; import { Tenor, Gallina, Clotilde, puertaGallinero } from '../ents/tenor.js'; import { Mover } from '../collide.js'; import { v3, m4, clamp, lerp, damp, sin, cos, PI, TAU, abs, ease } from '../math.js';
const YR = x => 21.95 + 8.5 * Math.exp(-((x / 21) ** 2)), ZR = -92;
LEVELS.huerta = {
  k: 'h', n: 10, killY: -16, nombre: 'Huerta Duermevela',
  sky(L, dt) { sol(L, dt); },
  back(L) { const G = L.G; if (L.tenor?.barra) return [0, L.ground(0, -54, 12), -54, PI]; return null; },
  onKO(L) { L.tenor?.reset(); },
  setup(L, G) {
    G.save.open.modorra = 1; L.sunS = 1.25; L.sunMood = { lid: .5, ang: -.4, lx: 0, ly: -.6 };
    for (const [x, y, z] of L.lists.zetas) L.add(new Zeta([x, y, z])); rebano(L);
    L.add(new Cama(L.at('camaVuelta'), { m: 'camaPaja', to: 'modorra', need: 1, yaw: L.yaw('camaVuelta'), mark: [-41.7, 3.4, -32.8, .8] }));
    // molino, almohadón y cabecero
    L.add(new Molino(L.at('molino'), { yaw: L.yaw('molino') })); { const M = m4.trs(L.at('molino'), [0, L.yaw('molino'), 0]), q = m4.pt(M, [0, 17.62, .3]); fija(L, 'h.molino', q[0], q[2], q[1]); }
    const X = L.at('x'); X[1] = L.ground(X[0], X[2], 40); L.add(new Boton([X[0], X[1] + .06, X[2]])); fija(L, 'h.almohada', 0, ZR, YR(0)); for (const x of [31, 25.5, 20, 15, 10.5, 6]) L.add(new Zeta([x, YR(x), ZR]));
    // girasoles
    { const [x, y, z] = L.at('girasoles'), a = L.yaw('girasoles'), R = [cos(a), 0, -sin(a)]; ['marisol', 'mirasol', 'solete'].forEach((m, i) => { const o = [-2.1, 0, 1.9][i], b = [-.5, 0, -.2][i], q = [x + R[0] * o + sin(a) * b, 0, z + R[2] * o + cos(a) * b]; q[1] = L.ground(q[0], q[2], 12); L.add(new Hermana(q, { m, id: m, i, yaw: a, solid: true })); }); if (G.flag('h.dormidas')) fija(L, 'h.girasoles', x + sin(a) * 2.6, z + cos(a) * 2.6); }
    const D = G.save.flags.cuervos ||= [], E = L.lists.ovejas; L.add(new Eusebio([0, L.ground(0, -7), -7], { yaw: 0 })); if (G.flag('h.eus2')) fija(L, 'h.espantajo', 1.7, -5);
    [[-54, 60, -3.4], [-39, 60, 6], [52, 60, -37], [-12.5, 60, 12.6], [8.5, 60, -46.5]].forEach(([x, y, z], i) => L.add(new Cuervo([x, L.ground(x, z, y), z], { i })));
    if (D.includes(0)) L.add(new Gafas([-50, L.ground(-50, -2, 12), -2], { n: 1, c: [1.5, .45, .55, 1] })); L.add(new Gafas([27, L.ground(27, -13, -1), -13], { n: 2, c: [.45, .85, 1.6, 1] })); { const m = L.at('maizFin'); L.add(new Gafas(m, { n: 3, c: [1.7, 1.55, 1.3, 1] })); }
    L.exp = L.add(new Expres(L.at('caracol'), { yaw: L.yaw('caracol') })); if (G.flag('h.exp2')) { const q = L.at('caracol'); fija(L, 'h.caracol', q[0] + 2.4, q[2] + .4); }
    // sueño de amapolas
    L.add(new Dormideras(L.at('dormideras'))); const N = [[17.4, 1.6, -40.6], [13.6, 2.9, -37.0, 1.6, 0, .3], [9.2, 4.2, -33.6], [4.4, 5.5, -31.0, 1.6, 1.0], [-.8, 6.8, -29.6], [-5.6, 8.1, -27.2, 1.6, 0, 0, .9], [-9.2, 9.4, -23.2], [-10.6, 10.7, -18.2, 1.6, 0, .4], [-8.0, 12.0, -13.6], [-2.4, 13.0, -10.4, 2.7]]; L.nubes = N.map(([x, y, z, r = 1.65, mx = 0, my = 0, mz = 0]) => L.add(new Nube([x, y, z], { r, mx, my, mz }))); const sn = fija(L, 'h.sueno', -2.4, -10.4, 13.0); if (!sn.gone) { sn.dreamy = 1; sn.onGet = () => G.wake(true); const u = sn.update.bind(sn); sn.update = dt => { sn.off = !G.pl.dream && !sn.hold; if (!sn.off || sn.hold) u(dt); }; }
    // maizal, balsa
    { const m = L.at('maizal'); m[2] -= .5; L.add(new Emboscada(m)); if (G.flag('h.maiz')) fija(L, 'h.maizal', m[0], m[2]); }
    const B = L.at('pato'); L.balsa = L.add(new Balsa([31, B[1], -9])); L.add(new Llave(L.at('regadera'), { yaw: L.yaw('regadera') })); fija(L, 'h.balsa', 31, -9, 4.9); { const o = L.ents.find(e => e.id === 'oveja5'), y0 = o?.p[1]; if (o) { const u = o.update.bind(o); o.update = dt => { if (!o.took) { o.p[1] = Math.max(y0, L.balsa.y > L.balsa.yv + .05 ? L.balsa.y - .55 + sin(L.t * 1.6) * .07 : -9); } u(dt); }; } } L.poste = L.add(new Prop([31, -4.4, -9], { m: 'postebalsa', col: Mover.drum(1.0, .3, 12, 3, 8.9) })); { const c = Mover.drum(.3, 4.3, 8, 3, 4.3); c.set(m4.trs([31, -4.4, -9])); c.set(c.m); L.col.movers.push(c); };
    // gallinero
    const pg = L.at('puertaGallo'); L.puertaG = puertaGallinero(L.add(new Puerta([pg[0], pg[1] - .1, pg[2]], { id0: 'gallinero', need: 40, yaw: 0, line: '*Cuarenta zetas*. Y date prisa, que con el de dentro no pego *ojo*.' })), G); L.pub = []; for (const x of [-7.6, 0, 7.6]) { const y = L.ground(x, -86.6, 6); L.add(new Prop([x, y, -86.8], { m: 'percha' })); for (let k = 0; k < 4; k++) { const hi = k > 1; L.pub.push(L.add(new Gallina([x + [-1.5, 1.3, -.4, 1.9][k], y + (hi ? 3.0 : 1.6), -86.8 + (hi ? -.2 : .3)], { i: L.pub.length, id: 'gal' + L.pub.length, base: 'tapa', yaw: 0, s: 1.05 + (k % 2) * .12, look: 0 }))); } } L.tenor = L.add(new Tenor([0, L.ground(0, -79, 6), -79], { yaw: 0 })); if (G.flag('h.galloz')) fija(L, 'h.gallo', 2.6, -76); L.add(new Clotilde([4.6, L.ground(4.6, -56.4, 6), -56.4], { yaw: -.5 }));
    // bichos y comida
    for (const [k, C] of [['gallito', Gallito], ['moka', Moka], ['trompetijo', Trompetijo], ['despertaton', Despertaton]]) for (const [x, y, z] of L.lists[k] || []) L.add(new C([x, y, z])); for (const [x, z] of [[-9, 14.6], [24, -38], [-44, -16], [52, 6], [8, 60]]) L.add(new Pickup([x, L.ground(x, z) + .35, z], { k: 'galleta', back: 45 })); for (const [x, z] of [[-3, -50], [3, -50], [-28, 20], [46, -30], [11, -2], [-44, -52]]) L.add(new Pickup([x, L.ground(x, z) + .35, z], { k: 'pipa', n: 10, back: 25 }));
    const C1 = L.at('cartel1'), C2 = L.at('cartel2'); L.add(new Letrero(C1, { yaw: L.yaw('cartel1'), txt: ['*HUERTA DUERMEVELA*. No pisar lo sembrado, que está *echado*.'] })); L.add(new Letrero(C2, { yaw: L.yaw('cartel2'), txt: ['*MAIZAL*. Se entra por aquí. Lo otro ya lo vas viendo.'] }));
    // camas lejanas flotando en las nubes
    L.lejos = [[-190, -8, -120, 1.1, 8], [210, 4, -60, -1.2, 10], [150, -14, 190, -2.4, 7], [-170, 10, 150, 2.4, 9], [40, -20, 260, 3.0, 8]].map(([x, y, z, yaw, s], i) => { const e = L.add(new Prop([x, y, z], { m: i % 2 ? 'camaPlaya' : 'camaPaja', yaw, s })); e.think = () => { e.p[1] = y + sin(e.t * .25 + i) * 3; e.rz = sin(e.t * .2 + i) * .04; }; return e; });
  },
  hud(L, ui) { L.exp?.hud(ui); L.tenor?.hud(ui); },
  onFoe(L, e) { e.emb?.cae(); },
  update(L, dt) {
    const G = L.G, p = G.pl.p, d = (x, z) => Math.hypot(p[0] - x, p[2] - z); if (!L.exp.race && !L.tenor.barra && !G.pl.dream) { const z = p[2] < -62 && abs(p[0]) < 15 ? 'gallinero' : p[0] < -22 && p[2] > 16 ? 'girasoles' : p[0] > 18 && p[2] > 20 ? 'maizal' : p[1] > 9 && p[0] < 0 ? 'molino' : d(31, -9) < 15 ? 'charca' : 'campo'; if (z !== L.z) { L.z = z; G.snd.zone?.(z); } }
    if (G.mode !== 'play') return;
    if (!G.flag('h.hola') && L.t > .1) { G.flag('h.hola', 1); this.hola(L, G); return; } if (L.t < 3 && !L.ban && !G.bk) { L.ban = 1; if (G.flag('h.hola')) G.ui.banner = { s: 'Huerta Duermevela', t: 0, d: 2.6, k: 30, y: 96 }; }
    if (!L.tenor.barra && L.puertaG.open && L.tenor.st !== 'dormido' && p[2] < -63.6 && abs(p[0]) < 8 && G.pl.ground) G.play(s => L.tenor.entra(s), { bars: 1 });
    // polen y pétalos
    if ((L.pol = (L.pol || 0) - dt) < 0) { L.pol = .16; const a = Math.random() * TAU, r = 5 + Math.random() * 15; G.fx.add({ p: [p[0] + sin(a) * r, p[1] + 1 + Math.random() * 5, p[2] + cos(a) * r], v: [.9, -.1 + Math.random() * .3, .4], life: 4.5, s0: .06, s1: .06, a0: .1, a1: .9, l: Math.random() < .2 ? 'petal' : 'puff', c: Math.random() < .5 ? [1.9, 1.7, .9] : [1.9, 1.9, 1.8], vr: 2, sw: 2.4 }); } },
  hola(L, G) { G.play(async s => { const p = G.pl; p.st = 'lock'; let t = 0; G.ui.banner = { s: 'Huerta Duermevela', t: 0, d: 4.2, k: 34, y: 78 }; s.camF(() => { t += 1 / 60; const k = ease.io(clamp(t / 5.4)), a = lerp(.95, -.30, k), r = lerp(124, 84, k); return { eye: [sin(a) * r, lerp(60, 24, k), -12 + cos(a) * r], at: [0, lerp(-2, 7, k), lerp(-14, -30, k)], fov: .95 }; }, 0); await s.wait(4.6); s.shot('gavi', { blend: 1.1 }); await s.wait(.9); const D = (w, x, a) => s.say(w, x, { a, shot: { blend: .35 } }); await D('gavi', 'Un huerto. Encima de una *cama*.', 'surprise'); await D('nahu', 'Por fin alguien con *prioridades*.', 'happy'); await D('gavi', 'Aquí han caído *diez siestas*, Nahu. Y se oye a un gallo.', 'point'); await D('nahu', '¿A estas *horas*?', 'think'); await D('gavi', 'Siempre son *estas horas*.', 'facepalm'); }, { bars: 1 }); },
};

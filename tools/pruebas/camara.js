// Mide la cámara: va de sitio en sitio por el camino que marcarían las plumas de Gavi y apunta cuánto se mueve la cámara ella sola, cuánto se arrima y cuánto tapa.
// node tools/play.mjs tools/pruebas/camara.js 640x360 'lvl=modorra'   (SALIDA=fichero guarda la serie entera; FOTOS=16.2,25.5 y DIR=carpeta retratan esos segundos)
const RUTA = {
  modorra: ['pausa1', 'cartel1', 'corral', 'pausa2', 'pausa4', 'abuelo', 'pausa4', 'nana0', 'cartel1', 'pausa3', 'hamaca'], huerta: ['cartel1', 'corral', 'cruce', 'arena', 'dormideras', 'granero', 'caracol', 'girasoles', 'cartel2', 'maizEntra', 'regadera'],
  cala: ['cartel1', 'cartel2', 'cabrestante', 'catre', 'morsa', 'cartel3', 'puertaPulpo', 'cartel3', 'tendedero', 'pista', 'radio'], faro: ['valvula', 'pesa', 'vuelta0'],
};
const nivel = await ev(() => G.lvl.name), R = RUTA[nivel], TOPE = +(process.env.TOPE || 100);
const FOTOS = (process.env.FOTOS || '').split(',').filter(Boolean).map(Number);
const D = await ev(async (R, T, FO) => {
  const { sin, cos, atan2, hypot, PI } = Math, wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }, L = G.lvl, pl = G.pl, col = G.col, out = [], fotos = [], cuando = new Set(FO.map(t => Math.round(t * 60)));
  G.gl.ritmo = () => { }; for (const k of 'garra aire planeo tigre pipas picado vaina'.split(' ')) (G.save.learned ||= {})[k] = 1; G.ui.lid = 0; G.play = () => { }; G.pl.hurt = () => { }; const b = L.name === 'modorra' ? L.def.back(L) : L.name === 'faro' ? L.marks.trampa : L.marks.inicio; pl.put(b.slice(0, 3), b[3] || 0); G.cam.snap();
  G.guia.pregunta(); const Rumbo = G.guia.rumbo?.constructor; G.guia.calla(); if (!Rumbo) return { out, fin: -1 }; let n = 0, fin = 0, llega = 0;
  for (const m of R) {
    const q = L.marks[m]; if (!q) continue; const r = new Rumbo(col, pl.p, q, { sube: 3 }); while (!r.paso(50)); const C = r.camino(); let quieto = 0, ult = [0, 0], salta = 0, t0 = n;
    while (n < T * 60) {
      const [s] = C.junto(pl.p); if (s > C.l - 1.6 || n - t0 > 60 * 26) { llega++; break; } const w = C.en(Math.min(C.l, s + 2.6)), p = pl.p, dx = w[0] - p[0], dz = w[2] - p[2], a = wrap(atan2(dx, dz) - G.cam.yaw), x = -sin(a), y = cos(a);
      if (hypot(p[0] - ult[0], p[2] - ult[1]) < .25) quieto++; else { quieto = 0; ult = [p[0], p[2]]; } if (quieto > 200) { fin++; pl.put(w.slice(0, 3), pl.yaw); G.cam.snap(); quieto = 0; out.push(null); } salta = quieto > 14 && quieto % 40 < 16 || w[1] > p[1] + .9 && pl.ground && n % 30 < 14 || n % 240 < 12 ? 1 : 0;
      n++; const juega = G.mode === 'play'; G.in.fake = () => juega ? { x, y, jump: salta } : { jump: n % 10 < 3 ? 1 : 0 }; G.tick(1 / 60); if (cuando.has(n)) { G.draw(1 / 60); fotos.push([n / 60, document.querySelector('canvas').toDataURL('image/jpeg', .85)]); } if (n % 60 === 0) await __y(); if (!juega || G.cam.shot || G.cam.from) { out.push(null); continue; }
      const e = G.cam.eye, at = G.cam.at, v = [at[0] - e[0], at[1] - e[1], at[2] - e[2]], l = hypot(...v), h2 = hypot(v[0], v[2]) || 1, rx = -v[2] / h2, rz = v[0] / h2; let tapa = 0, hoja = 0; for (const [h, s] of [[1.5, 0], [.95, .3], [.95, -.3], [.95, 0], [.35, 0]]) { const o = [p[0] + rx * s - e[0], p[1] + h - e[1], p[2] + rz * s - e[2]], d = hypot(...o), k = col.ray(e, o.map(c => c / d), d - .35); if (k) k.t === 8 ? hoja++ : tapa++; }
      out.push([n / 60, atan2(v[0], v[2]), Math.asin(-v[1] / l), G.cam.roll + G.cam.zr.x, G.cam.fov + G.cam.alb + G.cam.zf.x, l, tapa, hoja, hypot(pl.v[0], pl.v[2]), ...p, ...e].map(c => +c.toFixed(4)));
    }
  } G.in.fake = null; return { out, fin, llega, fotos };
}, R, TOPE, FOTOS);
for (const [t, u] of D.fotos || []) { const fs = await import('node:fs'), d = process.env.DIR || '.shots/camara'; fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(`${d}/${nivel}_${t.toFixed(2)}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
{ const S = D.out, abs = Math.abs, wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; }, W = [], A = [], B = [], P = [], AP = []; let tapa = 0, n = 0, roll = 0, f0 = 9, f1 = 0, prev = null, pw = null, pp = null, corto = 0, golpes = 0;
  for (const s of S) { if (!s) { prev = pw = pp = null; continue; } n++; if (s[6] >= 3) tapa++; if (s[5] < 3) corto++; roll = Math.max(roll, abs(s[3])); f0 = Math.min(f0, s[4]); f1 = Math.max(f1, s[4]); if (prev) { const w = wrap(s[1] - prev[1]) * 60, g = (s[2] - prev[2]) * 60, b = (s[5] - prev[5]) * 60; W.push(abs(w)); P.push(abs(g)); B.push(abs(b)); if (abs(b) > 9) golpes++; if (pw !== null) { A.push(abs(w - pw) * 60); AP.push(abs(g - pp) * 60); } pw = w; pp = g; } prev = s; }
  const q = (L, k) => { L = L.slice().sort((a, b) => a - b); return +(L[Math.min(L.length - 1, Math.floor(L.length * k))] || 0).toFixed(2); }, media = L => +(L.reduce((a, b) => a + b, 0) / (L.length || 1)).toFixed(2);
  log(JSON.stringify({ nivel, seg: +(n / 60).toFixed(1), llega: D.llega + '/' + R.length, atascos: D.fin, giro: [media(W), q(W, .95), q(W, 1)], tiron: [media(A), q(A, .95), q(A, .99)], cabeceo: [media(P), q(P, .95)], tironC: [media(AP), q(AP, .95), q(AP, .99)], brazo: [media(B), q(B, .95), q(B, .99)], golpes, pegada: +(corto / n * 100).toFixed(1), tapado: +(tapa / n * 100).toFixed(1), ladeo: +roll.toFixed(3), foco: [+f0.toFixed(2), +f1.toFixed(2)] })); if (process.env.SALIDA) (await import('node:fs')).writeFileSync(process.env.SALIDA + '_' + nivel + '.json', JSON.stringify(S)); }

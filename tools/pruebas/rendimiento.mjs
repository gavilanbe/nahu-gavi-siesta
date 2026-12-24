// node tools/pruebas/rendimiento.mjs [1280x720] [modorra huerta cala faro]
// Misma partida, mismos pasos y misma resolución. Comparar las huellas en la misma máquina y navegador.
import { readFileSync } from 'node:fs';
import { deepStrictEqual } from 'node:assert';
import { open } from '../chrome.mjs';
const referencia = process.env.REFERENCIA && readFileSync(process.env.REFERENCIA, 'utf8').trim().split(/\r?\n/);
const [, , tamaño = '1280x720', ...niveles] = process.argv, [w, h] = tamaño.split('x').map(Number);
const { pg, url, close } = await open({ w, h });
pg.on('pageerror', () => { process.exitCode = 1; });
try {
  await pg.evaluateOnNewDocument(() => {
    let s = 12345;
    Math.random = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  });
  for (const lvl of niveles.length ? niveles : ['modorra', 'huerta', 'cala', 'faro']) {
    await pg.goto(url + '/?auto&lvl=' + lvl);
    await pg.waitForFunction('globalThis.ready');
    const datos = await pg.evaluate(async () => {
      const gl = G.gl, g = gl.g, dt = 1 / 60, px = new Uint8Array(4);
      const espera = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
      const tiempos = [], huellas = [];
      const foto = async () => {
        const b = new Uint8Array(gl.W * gl.H * 4);
        g.readPixels(0, 0, gl.W, gl.H, g.RGBA, g.UNSIGNED_BYTE, b);
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
        huellas.push(Array.from(hash.slice(0, 8), v => v.toString(16).padStart(2, '0')).join(''));
      };
      G.in.fake = () => ({});
      for (let i = 0; i < 60; i++) G.tick(dt);
      // Calentar primero. Esperar a la GPU una vez por lote, fuera del límite de refresco del monitor.
      for (let j = -4; j < 20; j++) {
        const t = performance.now();
        for (let i = 0; i < 12; i++) { G.tick(dt); G.draw(dt); }
        espera();
        if (j >= 0) tiempos.push((performance.now() - t) / 12);
      }
      await foto();
      for (const mando of [{ y: 1 }, { y: 1, jump: 1 }, { cx: 2 }, { cx: 3, hit: 1 }]) {
        G.in.fake = () => mando;
        for (let i = 0; i < 24; i++) { G.tick(dt); G.draw(dt); }
        await foto();
      }
      // Una vuelta a la cámara en ambos acabados, incluso a contraluz y de espaldas al nivel.
      G.rafaga(G.pl.p, 1.2);
      for (const retro of [0, 1]) {
        if (retro) { G.opt.retro = 1; G.applyOpt(); }
        for (let i = 0; i < 8; i++) {
          const [x, y, z] = G.pl.p, a = i * Math.PI / 4;
          G.cam.eye = [x + 6 * Math.sin(a), y + 3, z + 6 * Math.cos(a)];
          G.cam.at = [x, y + 1, z];
          G.draw(dt);
          await foto();
        }
      }
      if (g.isContextLost() || g.getError()) throw new Error('Fallo de WebGL');
      tiempos.sort((a, b) => a - b);
      return { ms: (tiempos[9] + tiempos[10]) / 2, huellas };
    });
    console.log(lvl, datos.ms.toFixed(3) + ' ms/fotograma', ...datos.huellas);
    if (referencia) {
      const linea = referencia.find(l => l.startsWith(lvl + ' '));
      if (!linea) throw new Error('Falta la referencia de ' + lvl);
      deepStrictEqual(datos.huellas, linea.split(' ').slice(3), 'La imagen ha cambiado en ' + lvl);
    }
  }
} finally { await close(); }

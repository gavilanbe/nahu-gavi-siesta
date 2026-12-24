import puppeteer from 'puppeteer-core'; import path from 'node:path'; import { serve } from './dev.mjs';
export const ROOT = path.resolve(import.meta.dirname, '..');
export async function open({ w = 1280, h = 720, port = 12000 + process.pid % 20000, log = true } = {}) {
  const srv = await serve(port);
  const br = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', `--window-size=${w},${h}`], defaultViewport: { width: w, height: h } });
  // si la prueba se corta por tiempo (perl alarm), que no se quede el navegador vivo por ahí
  for (const q of ['SIGALRM', 'SIGTERM', 'SIGINT']) process.once(q, () => { br.process()?.kill('SIGKILL'); process.exit(124); });
  const pg = await br.newPage();
  if (log) { pg.on('console', m => { const t = m.text(); if (!/GL Driver Message|GPU stall/.test(t)) console.log('·', t.slice(0, 600)); }); pg.on('pageerror', e => console.log('!!', (e.stack || e.message || String(e)).slice(0, 900))); }
  // Chrome puede dejar vivo a su actualizador con sus tuberías heredadas, y node esperaría por él: se sueltan al cerrar
  const close = async () => { const p = br.process(); await br.close(); for (const t of [p?.stdin, p?.stdout, p?.stderr]) t?.destroy(); srv.close(); srv.closeAllConnections?.(); };
  return { pg, br, url: 'http://127.0.0.1:' + port, close };
}

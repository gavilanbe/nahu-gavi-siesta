// El plató: abre el juego en Chrome sin ventana, recibe fotogramas y sonido y los deja en disco.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { open } from '../tools/chrome.mjs';
export const AQUI = import.meta.dirname, RAIZ = path.resolve(AQUI, '..');
export async function estudio({ w = 1920, h = Math.round(w * 9 / 16), ss = 1 } = {}) {
  const F = {}, W = {}; // n → carpeta de destino
  const srv = http.createServer((q, a) => { const u = new URL(q.url, 'http://x'), H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (q.method === 'OPTIONS') { a.writeHead(204, H); return a.end(); } const B = []; q.on('data', b => B.push(b)); q.on('end', () => {
    const b = Buffer.concat(B), id = u.searchParams.get('id'), f = F[id]; if (u.pathname === '/v') { W[id] ||= fs.openSync(f + '.h264', 'w'); fs.writeSync(W[id], b); } else if (u.pathname === '/a') { fs.writeFileSync(f + '.f32', b); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', f + '.f32', '-c:a', 'pcm_f32le', f + '.wav']); fs.unlinkSync(f + '.f32'); } else fs.writeFileSync(path.join(f, u.searchParams.get('n') + '.jpg'), b); a.writeHead(200, H); a.end('ok'); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const puerto = srv.address().port, { br, pg: p0, url, close } = await open({ w: w * ss, h: h * ss }); let pg = p0, sonado = false;
  const oye = p => { p.on('console', m => { const t = m.text(); if (!/GL Driver|GPU stall/.test(t)) console.log('·', t.slice(0, 400)); }); p.on('pageerror', e => console.log('!!', String(e.stack || e).slice(0, 700))); };
  const abre = async () => {
    await pg.evaluateOnNewDocument(() => { const R = globalThis.__R = { s: 7 }; Math.random = () => { R.s = R.s + 0x6D2B79F5 | 0; let t = Math.imul(R.s ^ R.s >>> 15, 1 | R.s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; addEventListener('error', e => { globalThis.__err2 = e.message; }); addEventListener('unhandledrejection', e => { console.log('!!', e.reason?.stack || e.reason); }); });
    await pg.goto(url + '/?auto&lvl=modorra&m=inicio'); await pg.waitForFunction('window.ready', { timeout: 30000 }); await pg.evaluate(() => { G.gl.tope = 2160; G.gl.resize(); }); await pg.addScriptTag({ url: url + '/b/trailer/pagina.js', type: 'module' }); await pg.waitForFunction('window.rueda', { timeout: 15000 }); };
  const nueva = async () => { await pg.close(); pg = await br.newPage(); await pg.setViewport({ width: w * ss, height: h * ss }); oye(pg); await abre(); sonado = false; usada = 0; }; let usada = 0; await abre();
  return {
    async fotos(corte, dir, cada = 12, ultima = 0) { if (usada++) await nueva(), usada = 1; fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (/^\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(dir, f)); const n = corte.n || corte.toma; F[n] = dir; return pg.evaluate((id, o) => rueda(id, o), corte.toma, { corte, n, w, h, sub: 1, puerto, cada, ultima }); },
    async video(corte, base, sub = 6) { if (usada++) await nueva(), usada = 1; // cada corte, en una página recién abierta: así sale siempre igual, y la pasada del sonido casa con la de la imagen
      const n = corte.n || corte.toma; F[n] = base; const r = await pg.evaluate((id, o) => rueda(id, o), corte.toma, { corte, n, w, h, sub, puerto }); fs.closeSync(W[n]); delete W[n]; execFileSync('ffmpeg', ['-v', 'error', '-y', '-r', '60', '-i', base + '.h264', '-c', 'copy', base + '.mp4']); fs.unlinkSync(base + '.h264'); return r; },
    // un contexto de sonido por página: a partir del segundo, se abre otra
    async sonido(corte, base, sub = 6, cola = .8) { if (sonado) await nueva(); sonado = true; const n = corte.n || corte.toma; F[n] = base; return pg.evaluate((id, o) => suena(id, o), corte.toma, { corte, n, sub, puerto, cola }); },
    pag: () => pg, async cierra() { await close(); srv.close(); srv.closeAllConnections?.(); },
  };
}

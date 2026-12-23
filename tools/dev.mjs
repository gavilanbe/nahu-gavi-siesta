// Servidor de desarrollo: empaqueta src/main.js al pedirlo y sirve el resto tal cual.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import * as esbuild from 'esbuild';
const ROOT = path.resolve(import.meta.dirname, '..'), PORT = +(process.env.PORT || 8431);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.css': 'text/css' };
export async function bundle(entry, minify = false, format = 'esm') {
  const r = await esbuild.build({ entryPoints: [path.join(ROOT, entry)], bundle: true, write: false, format, target: 'es2022', sourcemap: minify ? false : 'inline', minify, logLevel: 'silent' });
  return r.outputFiles[0].text;
}
export function serve(port = PORT) {
  const s = http.createServer(async (q, a) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    try {
      if (u.startsWith('/b/')) { const js = await bundle(u.slice(3)); a.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); return a.end(js); }
      let f = path.join(ROOT, u === '/' ? 'public/index.html' : u); if (!f.startsWith(ROOT)) throw 0;
      const b = fs.readFileSync(f); a.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(b);
    } catch (e) { a.writeHead(e?.errors ? 500 : 404); a.end(e?.errors ? `document.body.innerText=${JSON.stringify(e.message)};console.error(${JSON.stringify(e.message)})` : 'no'); }
  });
  return new Promise(r => s.listen(port, '127.0.0.1', () => r(s)));
}
if (process.argv[1] === import.meta.filename) { await serve(); console.log('http://localhost:' + PORT); }

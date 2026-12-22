// node tools/build.mjs  →  dist/nahu-gavi.html: el juego entero en un solo archivo, se abre con doble clic y sin conexión
import fs from 'node:fs'; import path from 'node:path'; import { bundle } from './dev.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), b64 = f => fs.readFileSync(path.join(ROOT, f)).toString('base64');
const A = ['models.bin', 'modorra.bin', 'huerta.bin', 'cala.bin', 'faro.bin', 'audio.bin', 'tiles.webp', 'tilesm.png', 'font.png'], js = (await bundle('src/main.js', true)).replaceAll('</script', '<\\/script');
let h = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8'); const pon = (a, b) => { if (!h.includes(a)) throw new Error('No encuentro ' + a); h = h.replace(a, () => b); };
pon('href="/public/icono.png"', `href="data:image/png;base64,${b64('public/icono.png')}"`);
pon('<script type="module" src="/b/src/main.js"></script>', `<script>globalThis.__EMBED={${A.map(f => `"/cooked/${f}":"${b64('cooked/' + f)}"`).join(',')}}</script><script type="module">${js}</script>`);
fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'dist/nahu-gavi.html'), h); console.log(`dist/nahu-gavi.html: ${(h.length / 1048576).toFixed(1)} MB (código ${(js.length / 1024).toFixed(0)} KB)`);

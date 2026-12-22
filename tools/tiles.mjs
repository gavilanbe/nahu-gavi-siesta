// Pinta todas las texturas de 256×256 en dos hojas (color en cooked/tiles.webp, máscara en cooked/tilesm.png) y saca una vista.
import fs from 'node:fs'; import { open, ROOT } from './chrome.mjs';
const { pg, url, close } = await open({ w: 1100, h: 1100 });
await pg.goto(url + '/tools/tiles.html'); await pg.waitForFunction('window.done', { timeout: 120000 });
const save = async (k, f) => fs.writeFileSync(ROOT + f, Buffer.from((await pg.evaluate(k)).split(',')[1], 'base64'));
await save('window.sheet', '/cooked/tiles.webp'); await save('window.mask', '/cooked/tilesm.png'); await save('window.view', '/.shots/tiles.png');
fs.writeFileSync(ROOT + '/src/tiles.js', '// generado por tools/tiles.mjs\nexport const TILE = ' + JSON.stringify(await pg.evaluate('window.names')) + ';\n');
await close();

// Pinta todas las texturas de 64×64 en una hoja (cooked/tiles.png) y saca una vista ampliada.
import fs from 'node:fs'; import { open, ROOT } from './chrome.mjs';
const { pg, url, close } = await open({ w: 1100, h: 1100 });
await pg.goto(url + '/tools/tiles.html'); await pg.waitForFunction('window.done', { timeout: 60000 });
const save = async (k, f) => fs.writeFileSync(ROOT + f, Buffer.from((await pg.evaluate(k)).split(',')[1], 'base64'));
await save('window.sheet', '/cooked/tiles.png'); await save('window.view', '/.shots/tiles.png');
fs.writeFileSync(ROOT + '/src/tiles.js', '// generado por tools/tiles.mjs\nexport const TILE = ' + JSON.stringify(await pg.evaluate('window.names')) + ';\n');
await close();

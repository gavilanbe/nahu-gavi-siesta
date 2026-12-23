// node tools/models.mjs [nombres…]  — sin nombres, rehace los que hayan cambiado
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import v8 from 'node:v8'; import { pack } from './pack.mjs'; import { CAL } from './sdf.mjs';
const FINO = { nahu: [4, .5, 2], gavi: [4, .5, 2], objetos: [2.6, .62, 1.6], letras: [2.4, .64, 1], ojeriza: [2.6, .60, 1], cuento: [1.5, .72, 1], desplegable: [1.7, .70, 1] }, NORMAL = [3, .58, 1.7]; const finura = f => { const q = FINO[f] || NORMAL; CAL.tri = q[0]; CAL.celda = q[1]; CAL.seg = q[2]; return q; };
const ROOT = path.resolve(import.meta.dirname, '..'), D = ROOT + '/tools/m', C = ROOT + '/.cache/models'; fs.mkdirSync(C, { recursive: true });
const want = process.argv.slice(2), core = fs.readFileSync(ROOT + '/tools/sdf.mjs', 'utf8') + JSON.stringify((await import('../src/tiles.js')).TILE), all = [];
for (const f of fs.readdirSync(D).filter(f => f.endsWith('.mjs')).sort()) {
  const src = fs.readFileSync(D + '/' + f, 'utf8'), h = crypto.createHash('md5').update(core + src + finura(f.replace('.mjs', ''))).digest('hex').slice(0, 12), cf = C + '/' + f.replace('.mjs', '.' + h);
  if (fs.existsSync(cf) && !want.includes(f.replace('.mjs', ''))) { all.push(...v8.deserialize(fs.readFileSync(cf))); continue; }
  const t = Date.now(), M = await import(D + '/' + f), L = []; for (const fn of Object.values(M)) if (typeof fn === 'function' && fn.model) L.push(...[].concat(fn()).map(m => m.pack()));
  for (const o of fs.readdirSync(C)) if (o.startsWith(f.replace('.mjs', '.'))) fs.unlinkSync(C + '/' + o); fs.writeFileSync(cf, v8.serialize(L)); all.push(...L); console.log(f, Date.now() - t + 'ms', L.map(m => m.name + ':' + m.tris).join(' '));
}
const bufs = {}; for (const m of all) { bufs[m.name + '.vb'] = m.vb; bufs[m.name + '.ib'] = m.ib; } const n = pack(ROOT + '/cooked/models.bin', { models: all.map(({ vb, ib, ...m }) => m) }, bufs); console.log('modelos', all.length, (n / 1024).toFixed(0) + ' KB', 'tris', all.reduce((a, m) => a + m.tris, 0));

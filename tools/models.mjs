// node tools/models.mjs [nombres…]  — sin nombres, rehace los que hayan cambiado
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import v8 from 'node:v8'; import { pack } from './pack.mjs'; import { CAL } from './sdf.mjs';
const FINO = { nahu: [4, .5, 2], gavi: [4, .5, 2], objetos: [2.6, .62, 1.6], letras: [2.4, .64, 1], ojeriza: [2.6, .60, 1], cuento: [1.5, .72, 1], desplegable: [1.7, .70, 1], gigantes: [1.1, .86, 1] }, NORMAL = [3, .58, 1.7]; const finura = f => { const q = FINO[f] || NORMAL; CAL.tri = q[0]; CAL.celda = q[1]; CAL.seg = q[2]; return q; };
const ROOT = path.resolve(import.meta.dirname, '..'), D = ROOT + '/tools/m', C = ROOT + '/.cache/models'; fs.mkdirSync(C, { recursive: true });
const SOLO = process.argv.includes('--solo'), want = process.argv.slice(2).filter(a => !a.startsWith('--')), core = fs.readFileSync(ROOT + '/tools/sdf.mjs', 'utf8') + JSON.stringify((await import('../src/tiles.js')).TILE), all = [];
// los que falten se cuecen cada uno en su proceso, de seis en seis
if (!SOLO) { const pend = fs.readdirSync(D).filter(f => f.endsWith('.mjs')).filter(f => { const n = f.replace('.mjs', ''), h = crypto.createHash('md5').update(core + fs.readFileSync(D + '/' + f, 'utf8') + finura(n)).digest('hex').slice(0, 12); return want.includes(n) || !fs.existsSync(C + '/' + n + '.' + h); }); if (pend.length > 1) { const { spawn } = await import('node:child_process'); const cola = pend.map(f => f.replace('.mjs', '')); await Promise.all(Array.from({ length: Math.min(6, cola.length) }, async () => { while (cola.length) { const n = cola.shift(); await new Promise((ok, mal) => { const h = spawn(process.execPath, [import.meta.filename, n, '--solo'], { stdio: 'inherit' }); h.on('exit', c => c ? mal(new Error('falla ' + n)) : ok()); }); } })); want.length = 0; } }
for (const f of fs.readdirSync(D).filter(f => f.endsWith('.mjs')).sort()) {
  if (SOLO && !want.includes(f.replace('.mjs', ''))) continue;
  const src = fs.readFileSync(D + '/' + f, 'utf8'), h = crypto.createHash('md5').update(core + src + finura(f.replace('.mjs', ''))).digest('hex').slice(0, 12), cf = C + '/' + f.replace('.mjs', '.' + h);
  if (fs.existsSync(cf) && !want.includes(f.replace('.mjs', ''))) { all.push(...v8.deserialize(fs.readFileSync(cf))); continue; }
  const t = Date.now(), M = await import(D + '/' + f), L = []; for (const fn of Object.values(M)) if (typeof fn === 'function' && fn.model) L.push(...[].concat(fn()).map(m => m.pack()));
  for (const o of fs.readdirSync(C)) if (o.startsWith(f.replace('.mjs', '.'))) fs.unlinkSync(C + '/' + o); fs.writeFileSync(cf, v8.serialize(L)); all.push(...L); console.log(f, Date.now() - t + 'ms', L.map(m => m.name + ':' + m.tris).join(' '));
}
if (SOLO) process.exit(0);
const bufs = {}; for (const m of all) { bufs[m.name + '.vb'] = m.vb; bufs[m.name + '.ib'] = m.ib; } const n = pack(ROOT + '/cooked/models.bin', { models: all.map(({ vb, ib, ...m }) => m) }, bufs); console.log('modelos', all.length, (n / 1024).toFixed(0) + ' KB', 'tris', all.reduce((a, m) => a + m.tris, 0));

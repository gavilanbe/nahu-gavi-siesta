// node tools/levels.mjs [nombres…]
import fs from 'node:fs'; import path from 'node:path'; const D = path.resolve(import.meta.dirname, 'l'), w = process.argv.slice(2); process.chdir(path.resolve(import.meta.dirname, '..'));
for (const f of fs.readdirSync(D)) { const n = f.replace('.mjs', ''); if (!f.endsWith('.mjs') || w.length && !w.includes(n)) continue; const t = Date.now(); console.log(n); (await import(D + '/' + f)).build(); console.log('  ' + (Date.now() - t) + 'ms'); }

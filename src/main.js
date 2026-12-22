import { Game } from './game.js'; import { loadModels } from './model.js'; import './levels/modorra.js'; import './levels/huerta.js'; import './levels/cala.js'; import './levels/faro.js';
const im = u => { const i = new Image(); i.src = globalThis.__EMBED?.[u] ? 'data:image/png;base64,' + globalThis.__EMBED[u] : u; return i.decode().then(() => i); };
const q = new URLSearchParams(location.search); const [t, f] = await Promise.all([im('/cooked/tiles.png'), im('/cooked/font.png'), loadModels(null)]); const G = globalThis.G = new Game(document.getElementById('c'), t, f); G.auto = q.has('auto'); if (q.has('lineas')) { G.gl.lines = +q.get('lineas'); G.gl.resize(); }
if (q.has('lvl') || G.auto && !q.has('title')) { await G.load(q.get('lvl') || 'modorra', q.get('m') || 'inicio'); G.mode = 'play'; G.in.wantLock = !G.auto; } else G.portada();
globalThis.ready = 1; if (!G.auto) { const loop = n => { G.frame(n); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }

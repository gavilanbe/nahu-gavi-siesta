// De dónde sale cada fichero cocinado: de dentro del propio html (doble clic, sin conexión) o de la red, contando lo que llega.
// Si la red se corta no se rinde: vuelve a intentarlo, cada vez con más calma.
const M = new Map(), W = globalThis.__WEB, rato = t => new Promise(r => setTimeout(r, t));
export function trae(u, prio = 'auto') { let p = M.get(u); if (!p) { p = baja(u, prio); M.set(u, p); p.catch(() => M.delete(u)); } return p; }
export const suelta = u => M.delete(u);
async function baja(u, priority) {
  const E = globalThis.__EMBED?.[u]; if (E) return Uint8Array.fromBase64?.(E) ?? Uint8Array.from(atob(E), c => c.charCodeAt(0)); const f = u.split('/').pop(), cuenta = n => globalThis.__carga?.(f, n);
  for (let v = 0; ; v++) try {
    const r = await (v ? 0 : W?.pre[f] || 0) || await fetch(W ? `${W.base}${f}?v=${W.v[f]}` : u, { priority }); if (!r.ok) throw new Error(`No carga ${f} (${r.status})`); if (!W || !r.body) return new Uint8Array(await r.arrayBuffer());
    const T = [], q = r.body.getReader(); let n = 0; for (; ;) { const { done, value } = await q.read(); if (done) break; T.push(value); cuenta(n += value.length); } const b = new Uint8Array(n); n = 0; for (const t of T) { b.set(t, n); n += t.length; } return b;
  } catch (e) { if (!W) throw e; cuenta(0); if (v > 1) globalThis.__carga?.sinred?.(); await rato(Math.min(6000, 500 * 2 ** v)); }
}
export async function imagen(u) { const b = await trae(u), a = URL.createObjectURL(new Blob([b], { type: 'image/' + u.split('.').pop() })), i = new Image(); i.src = a; try { await i.decode(); } finally { URL.revokeObjectURL(a); } suelta(u); return i; }
// en la web, mientras se juega, va llegando lo demás
export async function adelanta(L) { if (W) for (const u of L) try { await trae(u, 'low'); } catch { } }

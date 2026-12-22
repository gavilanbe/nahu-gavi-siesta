export async function unpack(url) {
  const res = globalThis.__EMBED?.[url] ? new Response(Uint8Array.fromBase64?.(globalThis.__EMBED[url]) ?? Uint8Array.from(atob(globalThis.__EMBED[url]), c => c.charCodeAt(0))) : await fetch(url); if (!res.ok) throw new Error('No carga ' + url);
  const b = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = {}, T = { Float32Array, Uint8Array, Uint16Array, Uint32Array, Int8Array, Int16Array };
  for (const [k, [off, len, t]] of Object.entries(h.dir)) o[k] = new T[t](b, 4 + n + off, len / T[t].BYTES_PER_ELEMENT); return { meta: h.meta, ...o };
}

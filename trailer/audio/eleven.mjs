// Pequeño cliente de ElevenLabs: node eleven.mjs trabajos.json carpeta   — cada trabajo: {n, tipo:'sfx'|'voz'|'musica', …}. Tres a la vez y reintentos si está ocupado.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const K = process.env.ELEVENLABS_API_KEY || '', API = 'https://api.elevenlabs.io/v1', H = { 'xi-api-key': K, 'content-type': 'application/json' };
const espera = ms => new Promise(r => setTimeout(r, ms));
export async function pide(url, body, tries = 7) { for (let i = 0; i < tries; i++) { const r = await fetch(API + url, { method: 'POST', headers: H, body: JSON.stringify(body) }); if (r.ok) return Buffer.from(await r.arrayBuffer()); const t = (await r.text()).slice(0, 400); if (r.status === 429 || r.status >= 500) { await espera(4000 * (i + 1)); continue; } throw new Error(r.status + ' ' + t); } throw new Error('sigue ocupado'); }
export async function voces() { const r = await fetch(API + '/voices', { headers: H }); return (await r.json()).voices.map(v => ({ id: v.voice_id, n: v.name, l: v.labels, c: v.category })); }
export async function oye(f) { const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('language_code', 'spa'); fd.append('timestamps_granularity', 'word'); fd.append('file', new Blob([fs.readFileSync(f)]), 'a.mp3'); const r = await fetch(API + '/speech-to-text', { method: 'POST', headers: { 'xi-api-key': K }, body: fd }); if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 300)); return r.json(); }
const HAZ = {
  sfx: q => pide('/sound-generation?output_format=mp3_44100_192', { text: q.t, duration_seconds: q.s, prompt_influence: q.p ?? .5 }),
  voz: q => pide(`/text-to-speech/${q.v}?output_format=mp3_44100_192`, { text: q.t, model_id: 'eleven_v4', seed: q.seed, language_code: 'es', voice_settings: { stability: q.est ?? .5, similarity_boost: .8, style: q.est2 ?? 0, use_speaker_boost: true } }),
  musica: q => pide('/music?output_format=' + (q.modelo ? 'mp3_48000_320' : 'mp3_44100_192'), q.plan ? { composition_plan: q.plan, model_id: q.modelo || 'music_v1', ...(q.seed ? { seed: q.seed } : {}), ...(q.modelo ? {} : { respect_sections_durations: true }) } : { prompt: q.t, music_length_ms: q.s * 1000, model_id: 'music_v1', force_instrumental: true }),
};
if (process.argv[1]?.endsWith('eleven.mjs') && process.argv[2]) {
  const Q = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), dst = process.argv[3]; fs.mkdirSync(dst, { recursive: true }); let i = 0; const T = Date.now();
  await Promise.all([0, 1, 2].map(async () => { while (i < Q.length) { const q = Q[i++], f = path.join(dst, q.n + '.mp3'); if (fs.existsSync(f)) { console.log('ya', q.n); continue; } try { fs.writeFileSync(f, await HAZ[q.tipo](q)); console.log('ok', q.n, Math.round((Date.now() - T) / 1000) + 's'); } catch (e) { console.log('MAL', q.n, e.message); } } })); process.exit(0);
}

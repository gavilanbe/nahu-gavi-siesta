// Subtítulos para subir junto al vídeo:  node trailer/subtitulos.mjs   → trailer/salida/*.srt   (los tiempos salen del montaje)
import M from './montaje.mjs'; import fs from 'node:fs'; import path from 'node:path';
const V = M.voz, v = (n, i = 0) => V.filter(q => q.f.includes(n))[i].t, T = n => M.cortes.find(c => c.n === n).t;
const L = [
  [v('n01'), 2.7, 'Érase una vez un valle…', 'Once upon a time, in a valley…'], [v('n01') + 2.75, 2.4, 'donde todo el mundo dormía la siesta.', 'everybody took a siesta.'],
  [v('n02'), 2.4, 'Dormía… hasta la montaña.', 'Even the mountain.'], [v('n03'), .95, 'Todos…', 'Everybody…'], [v('n03', 1), 1.3, 'menos una.', 'but one.'],
  [v('n04'), 3.8, 'Trescientos años llevaba la pobre… oyéndolos roncar.', 'Three hundred years, poor thing… listening to them snore.'], [v('n05'), 1.9, 'Así que una tarde…', 'So, one afternoon…'],
  [v('n06'), 2.9, '…les robó la siesta. A todos.', '…she stole their siesta. All of it.'],
  [v('n07b'), 1.8, 'Y salieron a buscarla…', 'And off they went to get it back…'], [v('n07b') + 2.8, 3.4, '…un jaguar muuuy… muy valiente…', '…a verrry… very brave jaguar…'], [v('n07b') + 6.5, 3.4, '…y un gavilán que… que…', '…and a sparrowhawk who… who…'],
  [T('despierta') + 1.35, 1.2, '—¿Se ha dormido?', '—Did he fall asleep?'], [T('despierta') + 2.8, 1.55, '—¡EH! ¡Que falta lo bueno!', '—HEY! You\'ll miss the good part!'], [v('n09b') + .95, 1.1, '¡Que no me he dormido!', 'I was not asleep!'], [v('n09b', 1), 2.2, '¡Estaba… descansando los ojos!', 'I was… resting my eyes!'],
  [T('dos') + 2.55, .7, '—Normal.', '—Figures.'], [v('n10b'), 1.75, '¿Por dónde iba? ¡Ah, sí!', 'Where was I? Oh, yes!'], [v('n10b') + 1.8, 1.5, '¡Que salieron a buscarla!', 'Off they went to get it back!'],
  [v('n11'), 1.36, '¡Cruzaron una huerta…', 'They crossed a vegetable garden…'], [v('n11', 1), 1.9, 'plantada encima de una cama!', 'planted on top of a bed!'], [v('n12'), 2.2, '¡Un mar… con tapón!', 'A sea… with a plug!'],
  [v('n13'), 2.7, '¡Y se metieron por la boca de una montaña!', 'And walked right into a mountain\'s mouth!'], [T('abierta') + .2, 1.5, '—Estaba abierta.', '—It was open.'],
  [v('n14'), 1.9, '¡Y el jaguar volaba!', 'And the jaguar could fly!'], [v('n14') + 1.95, 2.1, 'Bueno… volaba el otro.', 'Well… the other one could.'],
  [v('n15'), 2.5, '¡Pelearon contra todo lo que no te deja dormir!', 'They fought everything that keeps you awake!'], [v('n15', 1), 1.15, '¡Los despertadores!', 'Alarm clocks!'], [v('n15', 2), .95, '¡Los mosquitos!', 'Mosquitoes!'], [v('n15', 3), .8, '¡El café!', 'Coffee!'],
  [v('n16b'), 1.55, '¡Un gallo con megáfono!', 'A rooster with a megaphone!'], [v('n16b', 1), 2.2, '¡Un pulpo con ocho despertadores!', 'An octopus with eight alarm clocks!'],
  [v('n17'), 1.4, '¿Se ha dormido?', 'Did he fall asleep?'], [T('dormido') + 2.75, 1.9, '—Está descansando los ojos.', '—He\'s resting his eyes.'],
  [v('n18b'), 2.2, 'Y arriba del todo… la búho…', 'And at the very top… the owl…'], [v('n18b') + 2.25, 3.3, 'que en el fondo… lo único que quería… ¡era…!', 'who, deep down… all she ever wanted… was…!'], [T('final') + 4.95, 2.0, '—¡¡SHHH!! ¡Que eso es el final!', '—SHHH!! That\'s the ending!'],
  [T('otra') + 1.75, 1.4, '—Otra vez no.', '—Not again.'],
];
const h = t => { const q = Math.round(t * 1000), p = (x, n) => String(x).padStart(n, '0'); return `${p(q / 36e5 | 0, 2)}:${p((q / 6e4 | 0) % 60, 2)}:${p((q / 1e3 | 0) % 60, 2)},${p(q % 1000, 3)}`; }, d = path.join(import.meta.dirname, 'salida'); fs.mkdirSync(d, { recursive: true });
L.sort((a, b) => a[0] - b[0]); for (const [k, f] of [[2, 'es'], [3, 'en']]) fs.writeFileSync(path.join(d, `nahu-gavi-trailer.${f}.srt`), L.map((q, i) => { const n = L[i + 1], fin = Math.min(q[0] + q[1], n ? n[0] - .04 : 1e9); return `${i + 1}\n${h(q[0])} --> ${h(fin)}\n${q[k]}\n`; }).join('\n')); console.log(L.length, 'frases'); process.exit(0);

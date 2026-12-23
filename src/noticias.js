// Lo que se comenta por ahí. Cada cual tiene sus novedades, de la más fresca a la más vieja, y suelta una por visita, una sola vez.
// Las de la serie 1 son las del día: si se cuenta una, las anteriores ya no son noticia.
import { sabe } from './poderes.js'; import { letras, mayus } from './letras.js';
const f = k => G => G.flag(k), n = k => G => G.count() >= k, se = k => G => sabe(G, k), achis = G => !!G.save.siestas['m.nariz'], faro = G => !!G.save.open.faro, cuervos = G => 5 - (G.save.flags.cuervos || []).length;
const rato = m => { const h = Math.floor(m / 60), r = m % 60; return [h && `${letras(h, 1)} hora${h > 1 ? 's' : ''}`, r && `${letras(r)} minutos`].filter(Boolean).join(' y '); };
const las = m => { const h = (3 + Math.floor(m / 60)) % 12 + 1; return (h === 1 ? 'ya es la *una*' : `ya son las *${letras(h)}*`) + (m % 60 ? '! ¡Y *pico*' : ''); };
const N = {
  marmota: [
    ['pulpo', 1, f('c.oct3'), [['yo', 'Se han callado los *despertadores*.', 'surprise'], ['nahu', '¿Y ya *duermes*?', 'happy'], ['yo', 'No. {angry}Estoy esperando a que *vuelvan*.', 'sad']]],
    ['gallo', 1, f('h.galloz'), [['yo', '¿Oyes eso?', 'surprise'], ['gavi', '¿El *qué*?', 'think'], ['yo', 'El gallo. Que *no* está. {happy}Qué paz. {angry}…¿Y ese *grifo*?', 'sleepy']]],
    ['achis', 0, achis, [['yo', '¿Quién ha *estornudado*?', 'angry'], ['gavi', 'El *Abuelo*.', 'point'], ['yo', 'Pues tengo sus *tejas* en mi jardín.', 'facepalm']]],
    ['pico', 0, se('pico'), [['yo', 'Cada vez que caéis de cabeza se me descuelga un *cuadro*.', 'angry'], ['nahu', '¿Cuál?', 'think'], ['yo', 'El de mi *suegra*. {happy}…Seguid, seguid.', 'think']]],
  ],
  liron: [
    ['faro', 1, faro, [['yo', 'El Abuelo ha *bostezado*. Diecisiete segundos. {happy}Lo he *cronometrado*.', 'reloj'], ['nahu', '¿Con un reloj *parado*?', 'think'], ['yo', '…{uy}¡*Ay*!', 'surprise']]],
    ['pulpo', 1, f('c.oct3'), [['yo', '¿Has parado *ocho* despertadores?', 'surprise'], ['gavi', 'Los ocho.', 'happy'], ['yo', '¿Y *ninguno* iba por las *cinco*?', 'sad']]],
    ['gallo', 1, f('h.galloz'), [['yo', 'El gallo ya no da las *cuatro*.', 'surprise'], ['nahu', '¿Y eso es *bueno*?', 'think'], ['yo', '¡Buenísimo! {happy}¡Igual ya son las cuatro y *un minuto*!', 'reloj']]],
    ['suma', 0, n(5), G => [['yo', 'A ver. Una siesta, *veinte minutos*. ¿Cuántas llevas?', 'think'], ['nahu', `*${mayus(letras(G.count(), 1))}*.`, 'happy'], ['yo', `¡Eso son *${rato(G.count() * 20)}*! {happy}¡Pues ${las(G.count() * 20)}!`, 'surprise'], ['gavi', 'Las *cuatro*.', 'facepalm'], ['yo', '…¿Y *pico*?', 'sad']]],
  ],
  tronco: [
    ['pulpo', 1, f('c.oct3'), [['yo', 'No hacía *falta*.', 'neutral'], ['nahu', '¿El *qué*?', 'think'], ['yo', 'Lo del pulpo. {think}…Pero *gracias*. {angry}Y que no se entere *nadie*.', 'shrug']]],
    ['gallo', 1, f('h.galloz'), [['yo', 'Si venís a cobrar lo del *gallo*, no tengo *suelto*.', 'neutral'], ['gavi', 'Ha sido *gratis*.', 'happy'], ['yo', 'Entonces *desconfío*.', 'think']]],
    ['achis', 0, achis, [['yo', 'Con el estornudo se me ha volado medio *flequillo*.', 'sad'], ['gavi', 'Eran *hojas*.', 'shrug'], ['yo', 'Eran *mis* hojas.', 'angry']]],
    ['pipas', 0, se('pipas'), [['yo', '*Pipas* tampoco quiero.', 'neutral'], ['gavi', 'Si no las vendo. Las *escupo*.', 'happy'], ['yo', 'Pues *menos*.', 'angry']]],
  ],
  nana: [
    ['cara', 0, n(18), [['yo', 'A ver esa cara… {happy}De mapache a *osito*. Vamos bien.', 'think']]],
    ['ella', 0, n(11), [['yo', 'A la del faro le canté *una* vez. {sad}Se tapó los oídos.', 'think'], ['nahu', '¿No le *gustaba*?', 'sad'], ['yo', 'Sí que le gustaba, hijo. {sad}Por *eso*.', 'neutral']]],
    ['pulpo', 1, f('c.oct3'), [['yo', 'A ese pulpo le tejí yo los *patucos*.', 'happy'], ['nahu', '¿Los *ocho*?', 'surprise'], ['yo', 'Siete. Se me acabó la *lana*. {sad}Y con un pie *frío*…', 'shrug'], ['gavi', '…no hay quien *duerma*.', 'facepalm']]],
    ['gallo', 1, f('h.galloz'), [['yo', 'Ya no se oye al gallo. {sad}¿Y ahora quién me despierta a mí de la de las *cinco*?', 'think'], ['gavi', 'Pero si no *duerme*, señora.', 'think'], ['yo', 'Por si *acaso*.', 'shrug']]],
  ],
  abuelo: [
    ['pulpo', 1, f('c.oct3'), [['yo', 'Ya no oigo los *despertadores*. {happy}Ahora me oigo la *rodilla*.', 'neutral'], ['nahu', '¿Y qué dice?', 'think'], ['yo', 'Que mañana *llueve*.', 'happy'], ['gavi', '¿*Qué* mañana?', 'think']]],
    ['gallo', 1, f('h.galloz'), [['yo', 'Se ha callado el *gallo*. {happy}Me cantaba justo en la oreja *buena*.', 'happy'], ['gavi', '¿Y la otra?', 'think'], ['yo', 'La otra es una *cueva*.', 'neutral']]],
    ['pico', 0, se('pico'), [['yo', 'Últimamente noto como *golpecitos* en un pie.', 'think'], ['nahu', 'Será el… *viento*.', 'think'], ['yo', 'Un viento que pesa *ochenta kilos*.', 'neutral']]],
  ],
  girasoles: [['gallo', 1, f('h.galloz'), [['solete', 'Ya no canta el gallo. {sad}Era lo único que *pasaba* por aquí.', 'sad'], ['marisol', 'Nena. *Calla*. {happy}No lo despiertes.', 'angry']]]],
  eusebio: [['gallo', 1, f('h.galloz'), G => [['yo', `¿Se ha callado el gallo? {happy}¡Un pájaro *menos*! {think}Ya solo me queda${cuervos(G) > 1 ? 'n' : ''} *${letras(cuervos(G))}*… {surprise}y *usted*.`, 'surprise'], ['gavi', 'Yo estoy de *paso*.', 'shrug']]]],
  expres: [['gallo', 1, f('h.galloz'), [['yo', '¿Sehacalladoelgallo {surprise}oesquevoymásrápido queel*sonido*?', 'happy'], ['nahu', '…', 'think'], ['gavi', 'Que *buenas tardes*.', 'happy']]]],
  somier: [['pulpo', 1, f('c.oct3'), [['yo', 'Sin los despertadores, ¿cómo sé yo cuándo me toca *guardia*?', 'think'], ['nahu', 'No le toca *nunca*, capitán.', 'happy'], ['yo', '*Nunca*. {happy}Treinta años esperando esa *orden*.', 'sad']]]],
  morsa: [['pulpo', 1, f('c.oct3'), [['yo', 'Dicen que el pulpo se ha dormido. {think}Con ocho brazos, ocupará *ocho* camas.', 'neutral'], ['gavi', '*Una*.', 'shrug'], ['yo', '*Aficionado*.', 'angry']]]],
  gaviotas: [['pulpo', 1, f('c.oct3'), [['paca', 'Al pulpo le hemos puesto un *siete*.', 'happy'], ['gavi', '¿Y por qué no un *ocho*?', 'think'], ['paca', 'Le ha fallado un *brazo*.', 'shrug']]]],
};
// la novedad que toca contar, si hay alguna. Al pedirla queda contada
export function novedad(G, id) {
  const T = G.save.flags['n.' + id] ||= [], L = N[id] || [], i = L.findIndex(([k, , si]) => !T.includes(k) && si(G)); if (i < 0) return null; const [k, serie, , t] = L[i]; T.push(k); if (serie) for (const [q, s] of L.slice(i)) if (s && !T.includes(q)) T.push(q); G.store(); return typeof t === 'function' ? t(G) : t;
}
// y contarla: «yo» es el que habla
export async function comenta(s, G, id, yo, o = { shot: { blend: .35 } }) { const L = novedad(G, id); if (!L) return false; for (const [w, t, a] of L) await s.say(w === 'yo' ? yo : w, t, { a, ...o }); return true; }
export const NOTICIAS = N;

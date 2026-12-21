// Cómo se toca cada instrumento: ataque, soltura, si se deja sonar entero y con qué muestra corta hace pareja.
// a ataque · l soltura (s) · ring dejar sonar · st pareja corta · g retoque de nivel en dB · p2 cuánto resbala el ~
const s = (a, l, st, g = 0, lp = 0) => ({ a, l, st, g, lp }), k = (l, g = 0, ring = 0) => ({ a: 0, l, g, ring });
export const INS = {
  contrabajo: k(.09, 0), tubac: k(.10, 0, 1), tuba: s(.02, .09, 'tubac'), fagotc: k(.08, 0, 1), fagot: s(.02, .09, 'fagotc'), clarinetec: k(.07, 0, 1), clarinete: s(.022, .10, 'clarinetec'), flauta: s(.03, .12, 'flautac'), flautac: k(.07, 0, 1), oboe: s(.03, .11, null, 0, 3600), trompa: s(.03, .16), sordina: s(.018, .10, null, 0, 2900), trompetac: { ...k(.08, 0, 1), lp: 3400 }, trombonc: k(.09, 0, 1), trombon: s(.022, .12, 'trombonc'), caida: k(.2, 0, 1),
  violin: s(.035, .13, 'violinc', 0, 3600), violinc: { ...k(.08, 0, 1), lp: 4200 }, violines: s(.07, .28, 'violinesc', 0, 4500), violas: s(.08, .28), celos: s(.06, .24, 'celosc'), tremolo: s(.05, .2), violinesc: k(.09, 0, 1), celosc: k(.10, 0, 1), pizzi: k(.12, 0, 1), pizzibajo: k(.14, 0, 1), arpa: k(.35, 0, .9), marimba: k(.18, 0, 1), xilo: { ...k(.12, 0, 1), lp: 5200 }, glock: k(.3, 0, 1), timbal: k(.4, 0, 1),
  guitarra: k(.10, 0, .25), charango: { ...k(.07, 0), lp: 4600 }, cajita: k(.45, 0, 1), celesta: k(.35, 0, 1), vibra: s(.002, .30), silbido: s(.02, .09), zampona: s(.012, .11), fuelle: s(.03, .08, null, 0, 3200), coro: s(.10, .34), vidrio: s(.14, .5),
};

// Las veintiocho siestas: cómo se llama cada una y qué hay que saber hacer para llegar a ella.
export const PRECIO = { huerta: 2, cala: 7, faro: 16 };
export const SIESTAS = {
  modorra: [['m.tejado', 'La del *tejado*', 'aire'], ['m.isla', 'La de la *isla*', 'tigre'], ['m.ovejas', 'La de *contar*'], ['m.nana', 'La *cantada*'], ['m.baba', 'La de la *baba*'], ['m.clavos', 'La *clavada*', 'pico'], ['m.nariz', 'La del *estornudo*', 'pipas'], ['m.pausa', 'La del *jueves*', 'molinete']],
  huerta: [['h.caracol', 'La *acelerada*', 'galope'], ['h.molino', 'La *mareada*'], ['h.espantajo', 'La de *pie*', 'pipas'], ['h.girasoles', 'La de *sol*'], ['h.maizal', 'La *perdida*'], ['h.sueno', 'La *soñada*'], ['h.balsa', 'La de *remojo*'], ['h.ovejas', 'La de *lana*'], ['h.almohada', 'La de *pluma*', 'pico'], ['h.gallo', 'La del *gallo*', 'pipas']],
  cala: [['c.toallas', 'La *reservada*'], ['c.champu', 'La de *champú*'], ['c.bajera', 'La de *matrimonio*', 'pico'], ['c.pompa', 'La *flotante*', 'pico'], ['c.aros', 'La de *nota*', 'aire'], ['c.cangre', 'La de *resaca*', 'pico'], ['c.calcetin', 'La *emparejada*'], ['c.rape', 'La del último *capítulo*'], ['c.ovejas', 'La *salada*'], ['c.pulpo', 'La de cinco minutos *más*', 'pico']],
};
export const TODAS = Object.values(SIESTAS).flat(), NOMBRE = Object.fromEntries(TODAS.map(q => [q[0], q[1]]));

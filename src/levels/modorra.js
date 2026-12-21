import { LEVELS } from '../world.js'; import { Zeta, Siesta, Pickup } from '../ents/cosas.js';
LEVELS.modorra = {
  setup(L, G) { for (const [x, y, z] of L.lists.zetas || []) L.add(new Zeta([x, y, z])); const a = L.at('hamaca'); L.add(new Siesta([a[0] + 6, a[1], a[2]], { id0: 'm.prueba' })); L.add(new Pickup([a[0] + 3, a[1] + .3, a[2] - 3], { k: 'galleta' })); L.add(new Pickup([a[0] + 5, a[1] + .3, a[2] - 3], { k: 'pipa', n: 10 })); }
};

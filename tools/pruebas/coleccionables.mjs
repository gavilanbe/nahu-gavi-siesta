// node tools/pruebas/coleccionables.mjs
import assert from 'node:assert/strict';
import { Collider, Mover } from '../../src/collide.js';
import { m4 } from '../../src/math.js';
import { Recorte } from '../../src/recorte.js';
import { Serie } from '../../src/serie.js';
import { MAX_SERIE } from '../../src/shaders.js';

// Una misma vertical, con suelo fijo y una plataforma que entra y sale.
const col = new Collider(new Float32Array([-4, 0, -4, 0, 0, 4, 4, 0, -4]), new Uint8Array([0]));
const movil = Mover.box(1, .5, 1), memoria = {};
col.movers.push(movil);
function suelo(x = 0, y = 4) {
  const f = col.floor(x, y, 0, .2, 5, memoria);
  assert.deepEqual(f, col.floor(x, y, 0, .2, 5));
  return f;
}
movil.set(m4.trs([3, 1, 0]));
assert.equal(suelo().y, 0);
movil.set(m4.trs([0, 1, 0]));
assert.equal(suelo().m, movil);
movil.off = true;
assert.equal(suelo().y, 0);
assert.equal(suelo(0, 20), null);
assert.equal(suelo(10), null);
assert.equal(suelo().y, 0);

// Mismo modelo, dos grupos. Si se pisan en pantalla se respeta el orden original.
const lotes = [], vista = new Recorte(), pr = m4.persp(Math.PI / 2, 1, .1, 100);
vista.prepara(pr);
const gl = {
  pr, vp: pr, vista, sol: vista, draws: 0,
  draw: (m, M) => lotes.push([M[12]]),
  material: (M, o, f, n) => lotes.push(Array.from({ length: n }, (_, i) => M[i * 16 + 12])),
  setKind() {}, superficie() {}, g: { bindVertexArray() {}, drawElementsInstanced() {} },
};
const m = { radio: .25, maciza: true, groups: [{ k: 0, s: 0, n: 6 }, { k: 0, s: 6, n: 3, ds: true }] };
const serie = new Serie(gl), o = { lit: true };
const pon = x => serie.draw(m, m4.trs([x, 0, -20]), o);
pon(-3); pon(3); pon(3); pon(100); serie.fin();
assert.deepEqual(lotes, [[-3, 3], [3]]);
assert.equal(gl.draws, 2);
lotes.length = 0;
for (let i = 0; i <= MAX_SERIE; i++) pon(i);
serie.fin();
assert.deepEqual(lotes.map(l => l.length), [MAX_SERIE, 1]);
console.log('Bien las instancias, los solapes y las sombras de las zetas');

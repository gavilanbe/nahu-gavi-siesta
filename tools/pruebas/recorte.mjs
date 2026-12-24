// node tools/pruebas/recorte.mjs
import assert from 'node:assert/strict';
import { m4 } from '../../src/math.js';
import { Recorte, tramos, dibujaTramos } from '../../src/recorte.js';

const vista = new Recorte();
vista.prepara(m4.id());
for (const signo of [1, -1]) {
  assert(vista.esfera(signo * 1.5, 0, 0, .5));
  assert(!vista.esfera(0, signo * 1.6, 0, .5));
}
assert(vista.esfera(0, 0, -100, .1)); // el mapa de sombras aplasta la profundidad

const m = { radio: 1 }, M = m4.trs([3, 0, 0], [0, 0, 0], [-2, .5, 1]);
assert(!vista.fuera(m, M));
M[12] = 4;
assert(vista.fuera(m, M));
assert(!vista.fuera({ ...m, viento: true }, M));

// El origen del modelo queda fuera, pero un hueso puede meterlo en cuadro.
const H = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
const huesos = new Float32Array([...H, ...H]);
assert(vista.fuera(m, M, huesos));
huesos[15] = 1;
assert(!vista.fuera(m, M, huesos));

// Dos tramos contiguos, otro oculto y un último triángulo con viento.
const paso = 3 * 256, s = 3, n = 3 * paso + 3;
const vb = new Uint8Array(3 * 32), v = new Float32Array(vb.buffer);
v[8] = v[16] = -9;
vb[2 * 32 + 15] = 53;
for (const Tipo of [Uint16Array, Uint32Array]) {
  const ib = new Tipo(s + n);
  ib.fill(1, s + 2 * paso);
  ib[s + n - 1] = 2;
  const llamadas = [], bytes = ib.BYTES_PER_ELEMENT;
  const g = { UNSIGNED_INT: 4, drawElements: (_, cuenta, tipo, inicio) => llamadas.push([cuenta, inicio]) };
  const cajas = tramos(vb, ib, s, n);
  assert.equal(dibujaTramos(g, vista, cajas, s, n, bytes), 2);
  assert.deepEqual(llamadas, [[paso * 2, s * bytes], [3, (s + 3 * paso) * bytes]]);
  // El triángulo está a ocho unidades del borde. Solo la ráfaga puede meterlo en cuadro.
  llamadas.length = 0;
  assert.equal(dibujaTramos(g, vista, cajas, s, n, bytes, 0), 1);
  assert.deepEqual(llamadas, [[paso * 2, s * bytes]]);
  llamadas.length = 0;
  assert.equal(dibujaTramos(g, vista, cajas, s, n, bytes, 1.2), 2);
  assert.deepEqual(llamadas, [[paso * 2, s * bytes], [3, (s + 3 * paso) * bytes]]);
}
console.log('Bien el recorte de modelos, huesos y tramos de los mundos');

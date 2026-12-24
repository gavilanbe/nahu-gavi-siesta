// Planos laterales de la cámara o del mapa del sol. En las sombras el shader
// aplasta lo que hay delante del plano próximo, así que no se corta en profundidad.
export class Recorte {
  constructor() { this.planos = new Float64Array(16); }
  prepara(M) {
    const p = this.planos;
    for (let i = 0; i < 4; i++) {
      const k = i * 4, fila = i >> 1, signo = i & 1 ? -1 : 1;
      for (let j = 0; j < 4; j++) p[k + j] = M[j * 4 + 3] + signo * M[j * 4 + fila];
      const n = Math.hypot(p[k], p[k + 1], p[k + 2]);
      for (let j = 0; j < 4; j++) p[k + j] /= n;
    }
  }

  esfera(x, y, z, radio) {
    const p = this.planos;
    for (let i = 0; i < 16; i += 4) {
      if (p[i] * x + p[i + 1] * y + p[i + 2] * z + p[i + 3] < -radio) return false;
    }
    return true;
  }

  // Solo se descarta un modelo si queda entero al otro lado de un mismo plano.
  // Al llevar el plano al espacio local también valen escalas desiguales y reflejos.
  fuera(m, M, huesos) {
    if (!m.radio || !M || (!huesos && m.viento)) return false;
    const p = this.planos, r = m.radio;
    for (let i = 0; i < 16; i += 4) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      const d = x * M[12] + y * M[13] + z * M[14] + p[i + 3] + MARGEN;
      if (d >= 0) continue;
      const a = x * M[0] + y * M[1] + z * M[2], b = x * M[4] + y * M[5] + z * M[6], c = x * M[8] + y * M[9] + z * M[10];
      if (!huesos) {
        if (d * d > r * r * (a * a + b * b + c * c)) return true;
      } else if (fueraHuesos(huesos, r, a, b, c, d)) return true;
    }
    return false;
  }
}

// El shader interpola entre dos huesos con pesos positivos que suman uno.
// Si ni un solo hueso puede meter la esfera de reposo en el cuadro, tampoco su mezcla.
function fueraHuesos(H, r, a, b, c, d) {
  for (let j = 0; j < H.length; j += 12) {
    const t = d + a * H[j + 3] + b * H[j + 7] + c * H[j + 11];
    if (t >= 0) return false;
    const x = a * H[j] + b * H[j + 4] + c * H[j + 8];
    const y = a * H[j + 1] + b * H[j + 5] + c * H[j + 9];
    const z = a * H[j + 2] + b * H[j + 6] + c * H[j + 10];
    if (t * t <= r * r * (x * x + y * y + z * z)) return false;
  }
  return true;
}

// El nivel ya está agrupado por material. Dividir la lista de índices sin
// reordenarla conserva incluso los empates de profundidad entre triángulos.
const PASO = 3 * 256, MARGEN = .02; // margen para el redondeo de la GPU
export function tramos(vb, ib, s, n) {
  if (n < PASO * 2) return null;
  const v = new Float32Array(vb.buffer, vb.byteOffset, vb.byteLength / 4);
  const bytes = new Int8Array(vb.buffer, vb.byteOffset, vb.byteLength);
  const cajas = new Float32Array(Math.ceil(n / PASO) * 7);
  for (let j = s, k = 0; j < s + n; j += PASO, k += 7) {
    let viento = 0, x = Infinity, y = Infinity, z = Infinity, X = -Infinity, Y = -Infinity, Z = -Infinity;
    for (let t = j, fin = Math.min(j + PASO, s + n); t < fin; t++) {
      const i = ib[t] * 8;
      viento = Math.max(viento, bytes[i * 4 + 15]);
      x = Math.min(x, v[i]); y = Math.min(y, v[i + 1]); z = Math.min(z, v[i + 2]);
      X = Math.max(X, v[i]); Y = Math.max(Y, v[i + 1]); Z = Math.max(Z, v[i + 2]);
    }
    cajas[k] = x; cajas[k + 1] = y; cajas[k + 2] = z;
    cajas[k + 3] = X; cajas[k + 4] = Y; cajas[k + 5] = Z;
    cajas[k + 6] = viento / 127;
  }
  return cajas;
}
function visible(p, b, j, recorrido) {
  const margen = b[j + 6] ? MARGEN + b[j + 6] * recorrido : MARGEN;
  for (let i = 0; i < 16; i += 4) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    if (x * b[j + (x < 0 ? 0 : 3)] + y * b[j + (y < 0 ? 1 : 4)] + z * b[j + (z < 0 ? 2 : 5)] + p[i + 3] < -margen) return false;
  }
  return true;
}
// Fusionar tramos vecinos para no cambiar una tanda grande por cientos de llamadas.
export function dibujaTramos(g, vista, cajas, s, n, tipo, rafaga = Infinity) {
  // En deforma(), el viento mueve menos de un metro por unidad de peso.
  // Cada uno de los cuatro empujones desplaza como máximo 3,4 × hypot(1, .55)
  // y la onda 3,4 × hypot(1, .4) por unidad de fuerza. Se redondea hacia fuera.
  const recorrido = 17 + 4 * Math.max(0, rafaga);
  const bytes = tipo === g.UNSIGNED_INT ? 4 : 2;
  let inicio = -1, llamadas = 0;
  for (let j = 0, i = s; j < cajas.length; j += 7, i += PASO) {
    if (visible(vista.planos, cajas, j, recorrido)) {
      if (inicio < 0) inicio = i;
    } else if (inicio >= 0) {
      g.drawElements(g.TRIANGLES, i - inicio, tipo, inicio * bytes);
      llamadas++;
      inicio = -1;
    }
  }
  if (inicio >= 0) {
    g.drawElements(g.TRIANGLES, s + n - inicio, tipo, inicio * bytes);
    llamadas++;
  }
  return llamadas;
}

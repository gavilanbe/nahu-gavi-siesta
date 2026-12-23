// La nitidez se ajusta sola al ritmo de cada máquina. Si el dibujo va lento baja un escalón, pero solo se queda abajo si bajar ha servido de algo: cuando lo que
// frena es otra cosa (el navegador a 30 para ahorrar batería, el ordenador ocupado), emborronar el juego no arregla nada. Y en cuanto hay holgura, vuelve a subir.
const MIN = .45, PASO = .15, LENTO = 1 / 50, SUELTO = 1 / 57, VENTANA = 1.5;
export class Nitidez {
  constructor() { this.esc = 1; this.pr = null; this.calla = 0; this.falla = 0; this.bien = 0; this.espera = 8; this.tregua(); }
  // los primeros segundos de un mundo no cuentan: aún se está calentando
  tregua(s = 2.5) { this.t = -s; this.n = 0; }
  // dt: lo que ha tardado el fotograma. Devuelve true si la escala ha cambiado y hay que rehacer los lienzos
  mide(dt) {
    if (dt > .1 || dt <= 0) { this.tregua(.5); return false; } this.calla = Math.max(0, this.calla - dt); if (this.t < 0) { this.t = Math.min(0, this.t + dt); return false; } this.t += dt; this.n++; if (this.t < VENTANA) return false;
    const m = this.t / this.n, e = this.esc, pr = this.pr; this.t = this.n = 0; this.pr = null;
    if (pr?.baja) { if (m > pr.m * .93) { this.calla = 30 * 2 ** Math.min(4, this.falla++); this.esc = pr.de; return true; } this.falla = 0; }
    else if (pr && m > LENTO) { this.espera = Math.min(120, this.espera * 2); this.bien = 0; this.esc = pr.de; return true; }
    if (m > LENTO) { this.bien = 0; if (e <= MIN || this.calla) return false; this.pr = { baja: 1, de: e, m }; this.esc = Math.max(MIN, e - PASO); return true; }
    if (m < SUELTO && e < 1 && (this.bien += VENTANA) >= this.espera) { this.bien = 0; this.pr = { de: e, m }; this.esc = Math.min(1, e + PASO); return true; }
    return false;
  }
}

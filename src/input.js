// Teclado, ratón y mando → las mismas acciones. Cada botón guarda cuándo se pulsó para dar margen (buffer).
import { clamp } from './math.js';
const KEYS = { Space: 'jump', KeyJ: 'hit', KeyX: 'hit', ShiftLeft: 'low', ShiftRight: 'low', KeyK: 'low', KeyE: 'use', Enter: 'use', KeyC: 'center', KeyR: 'center', Escape: 'pause', KeyP: 'pause', KeyM: 'map', Tab: 'map' };
const MOVE = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }, ARR = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const PAD = { 0: 'jump', 2: 'hit', 1: 'use', 3: 'use', 4: 'low', 5: 'center', 6: 'low', 7: 'low', 9: 'pause', 8: 'map' };
export const BTN = ['jump', 'hit', 'low', 'use', 'center', 'pause', 'map'];
export class Input {
  constructor(el) {
    this.el = el; this.k = new Set(); this.b = {}; for (const n of BTN) this.b[n] = { on: false, t: 9, r: 9, k: false, g: false, held: 0 }; this.mx = this.my = 0; this.camx = this.camy = 0; this.x = this.y = 0; this.pad = false; this.any = false; this.sens = 1; this.invY = false; this.nav = { x: 0, y: 0, t: 0 }; this.touchArr = 0; this.locked = false; this.wantLock = false; this.fake = null;
    addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey && e.code !== 'ControlLeft') return; if (KEYS[e.code] || MOVE[e.code] || ARR[e.code]) e.preventDefault(); if (e.repeat && (e.code !== 'Escape' || this.k.has(e.code))) return; this.pad = false; this.any = true; this.k.add(e.code); const a = KEYS[e.code]; if (a) this.press(a, 'k'); });
    addEventListener('keyup', e => { this.k.delete(e.code); const a = KEYS[e.code]; if (a && !Object.keys(KEYS).some(q => KEYS[q] === a && this.k.has(q))) this.rel(a, 'k'); });
    addEventListener('blur', () => { this.k.clear(); for (const n of BTN) this.rel(n, 'k'); });
    const pos = e => { const r = el.getBoundingClientRect(); this.px = (e.clientX - r.left) / r.width; this.py = (e.clientY - r.top) / r.height; }; addEventListener('pointermove', e => { pos(e); this.pm = true; }); el.addEventListener('pointerdown', e => { this.any = true; this.pad = false; pos(e); if (!this.wantLock) { if (e.button === 0) this.click = this.abajo = true; return; } if (this.wantLock && !this.locked) { this.lock(); return; } if (e.button === 0) this.press('hit', 'k'); if (e.button === 2) this.press('low', 'k'); }); addEventListener('pointerup', e => { if (e.button === 0) this.abajo = false; if (e.button === 0 && !this.k.has('KeyJ') && !this.k.has('KeyX')) this.rel('hit', 'k'); if (e.button === 2) this.rel('low', 'k'); });
    addEventListener('contextmenu', e => e.preventDefault()); addEventListener('mousemove', e => { if (this.locked) { this.mx += clamp(e.movementX, -90, 90); this.my += clamp(e.movementY, -90, 90); } });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (was && !this.locked && this.wantLock) this.onUnlock?.(); });
  }
  lock() { try { const p = this.el.requestPointerLock?.(); p?.catch?.(() => { }); } catch { } } unlock() { if (this.locked) document.exitPointerLock?.(); }
  press(a, s) { const b = this.b[a]; if (!b.k && !b.g) { b.t = 0; b.held = 0; } b[s] = true; b.on = true; } rel(a, s) { const b = this.b[a]; if (!b[s]) return; b[s] = false; if (!b.k && !b.g) { b.on = false; b.r = 0; } }
  // ¿se ha pulsado hace menos de w segundos? (y se consume)
  hit(a, w = .001) { const b = this.b[a]; if (b.t <= w) { b.t = 9; return true; } return false; }
  peek(a, w = .12) { return this.b[a].t <= w; } on(a) { return this.b[a].on; } up(a) { return this.b[a].r === 0; }
  eat() { for (const n of BTN) this.b[n].t = 9; }
  poll(dt) {
    let x = 0, y = 0, cx = 0, cy = 0; for (const c in MOVE) if (this.k.has(c)) { x += MOVE[c][0]; y += MOVE[c][1]; } for (const c in ARR) if (this.k.has(c)) { cx += ARR[c][0]; cy += ARR[c][1]; } let l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.camx = cx * 2.5 * dt; this.camy = cy * 1.6 * dt; if (this.locked) { this.camx += this.mx * .0026 * this.sens; this.camy += (this.invY ? 1 : -1) * this.my * .0022 * this.sens; } this.mx = this.my = 0; let nx = x + cx, ny = y + cy;
    const P = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.mapping === 'standard'); if (P) { const dz = (a, b) => { const l = Math.hypot(a, b); if (l < .18) return [0, 0]; const k = Math.min(1, (l - .18) / .74) / l; return [a * k, b * k]; }; const [ax, ay] = dz(P.axes[0], P.axes[1]), [bx, by] = dz(P.axes[2], P.axes[3]); if (ax || ay || bx || by) { this.pad = true; this.any = true; } if (ax || ay) { x = ax; y = -ay; } this.camx += bx * 2.9 * dt * this.sens; this.camy += (this.invY ? 1 : -1) * by * 1.9 * dt * this.sens; const d = [P.buttons[14]?.pressed, P.buttons[15]?.pressed, P.buttons[12]?.pressed, P.buttons[13]?.pressed]; nx = x + (d[1] ? 1 : 0) - (d[0] ? 1 : 0); ny = y + (d[2] ? 1 : 0) - (d[3] ? 1 : 0); const st = {}; for (const i in PAD) if (P.buttons[i]?.pressed) st[PAD[i]] = true; for (const n of BTN) { if (st[n]) { if (!this.b[n].g) { this.press(n, 'g'); this.pad = true; this.any = true; } } else if (this.b[n].g) this.rel(n, 'g'); } }
    if (this.fake) { const f = this.fake(dt); if (f) { x = f.x || 0; y = f.y || 0; nx = x; ny = y; if (f.cx) this.camx += f.cx * dt; for (const n of BTN) { if (f[n]) { if (!this.b[n].g) this.press(n, 'g'); } else if (this.b[n].g) this.rel(n, 'g'); } } }
    this.x = x; this.y = y; const m = this.nav; m.x = m.y = 0; const sx = Math.abs(nx) > .5 ? Math.sign(nx) : 0, sy = Math.abs(ny) > .5 ? Math.sign(ny) : 0; if (sx || sy) { if (sx !== m.px || sy !== m.py) { m.x = sx; m.y = sy; m.t = .32; } else if ((m.t -= dt) < 0) { m.x = sx; m.y = sy; m.t = .11; } } m.px = sx; m.py = sy;
  }
  tick(dt) { this.click = this.pm = false; for (const n of BTN) { const b = this.b[n]; b.t += dt; b.r += dt; if (b.on) b.held += dt; } }
  name(a) { return (this.pad ? { jump: 'A', hit: 'X', low: 'LB', use: 'B', center: 'RB', pause: 'Start' } : { jump: 'Espacio', hit: 'J', low: 'Mayús', use: 'E', center: 'C', pause: 'Esc' })[a]; }
}

// Motor de imagen sobre WebGL2. Orden de cada fotograma:
//   sombras (dos mapas del sol) → begin: cielo y sólidos → opaco: copia de fondo y oclusión → agua, humo y luces
//   → post: brillo, haces, lente y revelado → interfaz → end: al lienzo.
import { Serie } from './serie.js';
import { Recorte, tramos, dibujaTramos } from './recorte.js';
import { Nitidez } from './nitidez.js'; import { m4, v3 } from './math.js';
import { NAMES, EYE_LAYERS, FONT0 } from './tilenames.js'; import { NFONT } from './fontdata.js'; import * as SH from './shaders.js'; import { MAT, TAPA, HUECO } from './materiales.js'; import { Caras } from './caras.js'; import { Pieles, PELV, PELF, OJOV, OJOF, JUNTA } from './piel.js';
const { HEAD, MAXB } = SH; export { MAXB };
export const EYES = NAMES.length, STRIDE = 32, TEX = 256, NIV = 9; export { EYE_LAYERS, FONT0 }; if (FONT0 + NFONT > 250) throw new Error('no caben más capas de textura');
const NLAY = NAMES.length, LAN = new Float32Array(16), AQUI = [-1, -.5];

export class Mesh { constructor(vao, count, type, groups) { this.vao = vao; this.count = count; this.type = type; this.groups = groups; } }

// Los uniformes se conservan al cambiar de programa. Los colores sí pueden
// cambiar en el mismo array, por eso guardamos los valores y no la referencia.
function color(g, u, anterior, c) {
  if (anterior[0] === c[0] && anterior[1] === c[1] && anterior[2] === c[2] && anterior[3] === c[3]) return;
  g.uniform4f(u, c[0], c[1], c[2], c[3]);
  anterior[0] = c[0]; anterior[1] = c[1]; anterior[2] = c[2]; anterior[3] = c[3];
}

export class GL {
  constructor(canvas, sheet, font = null, hojas = null) {
    const g = this.g = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!globalThis.__shot }); if (!g) throw new Error('Hace falta WebGL2');
    this.serie = new Serie(this);
    this.estado = { tint: [], flash: [], canto: [] };
    this.empujes = new Float32Array(16);
    this.vista = new Recorte(); this.sol = new Recorte();
    this.canvas = canvas; this.samples = Math.min(4, g.getParameter(g.MAX_SAMPLES)); this.hdr = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); this.aniso = g.getExtension('EXT_texture_filter_anisotropic');
    this.hd = true; this.tope = 1440; this.lines = 0; this.esc = 1; this.nit = new Nitidez(); this.sm = 0; this.fase = 0; this.SM = 2048; this.RAD = [13, 64]; this.luces = new Float32Array(32); this.lv = [this.luces.subarray(0, 16), this.luces.subarray(16)]; for (const l of this.lv) l.set(I4); this.shOn = false; this.velo = 1;
    // Enviar todos los programas antes de esperar al enlazador. El revelado comparte vértices.
    const Q = SH.POSTV, vertice = this.compila(g.VERTEX_SHADER, Q);
    const P = (v, f) => {
      const p = g.createProgram();
      g.attachShader(p, v === Q ? vertice : this.compila(g.VERTEX_SHADER, v));
      g.attachShader(p, this.compila(g.FRAGMENT_SHADER, f));
      g.linkProgram(p);
      return { p };
    };
    this.P = { world: P(SH.VS, SH.FS(NLAY)), sh: P(SH.SHV, SH.SHF), hier: P(SH.HV, SH.HF), sky: P(SH.SKYV, SH.SKYF), rel: P(Q, SH.RELIEVE), ao: P(Q, SH.AOF), aob: P(Q, SH.AOB), aom: P(Q, SH.AOM), down: P(Q, SH.DOWN), up: P(Q, SH.UP), haces: P(Q, SH.HACES), lente: P(Q, SH.LENTE), comp: P(Q, SH.COMP), fin: P(Q, SH.FINAL), tela: P(SH.TELAV, SH.TELAF), pompa: P(SH.POMPAV, SH.POMPAF), lejos: P(SH.LEJV, SH.LEJF), pelo: P(PELV, PELF), ojo: P(OJOV, OJOF), junta: P(Q, JUNTA) };
    for (const k in this.P) { const { p } = this.P[k], u = this.P[k].u = this.uniformes(p); g.useProgram(p); for (const [n, i] of [['tex', 0], ['nrm', 1], ['smap', 2], ['dep', 3], ['scn', 4], ['pt', 9], ['ph', 10], ['fu', 11], ['so', 12], ['piel', 13], ['heb', 14]]) if (u[n]) g.uniform1i(u[n], i); } g.useProgram(this.P.world.p); g.uniform4fv(this.P.world.u.mat, new Float32Array(NAMES.flatMap(n => { const m = (MAT[n] || [0, .6, 0, 0]).slice(); if (TAPA.includes(n)) m[0] += 10; else if (HUECO.includes(n)) m[0] += 20; return m; })));
    // Cada paso de pantalla completa lee siempre las mismas unidades.
    for (const [k, nombres] of Object.entries({ ao: ['d'], aob: ['t'], aom: ['t'], lente: ['t', 'd'], down: ['t'], up: ['t'], haces: ['t', 'd'], comp: ['t', 'b', 'h', 'l'], fin: ['t'] })) {
      const { p, u } = this.P[k]; g.useProgram(p);
      nombres.forEach((nombre, i) => g.uniform1i(u[nombre], 5 + i));
    }
    this.quad = g.createVertexArray(); g.bindVertexArray(this.quad); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.tiles(sheet, font); this.caras = new Caras(this, EYES, EYE_LAYERS); this.pieles = new Pieles(this); if (hojas) this.pieles.carga(hojas); this.dyn = this.dynamic(60000); this.mapa();
    this.env = { fogc: [.75, .85, .95], fog: [60, 220, .85], sun: v3.norm([.5, .8, .35]), sunc: [.55, .5, .4], amb: [.62, .66, .74], ambg: [.36, .32, .36], rim: [.18, .17, .14], top: [.16, .45, .85], mid: [.42, .72, .95], hor: [.85, .93, .95], low: [.6, .75, .8], cloud: [1, 1, 1], clouds: 1, stars: 0, night: 0, dentro: 0, gana: 1, vivo: 0, sat: 1.06, con: 1.03, tone: [1, 1, 1] };
    this.time = 0; this.fogs = [0, 0, 0]; this.zp = [0, 0, 0, 0]; this.dith = 0; this.sharp = 1.6; this.vig = .22; this.push = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; this.gust = [0, 0, 0, 0]; this.radial = 0; this.radc = [.5, .5]; this.golpe = 0; this.golpec = [.55, .10, .42]; this.lente = null; this.sueno = 0; this.resize();
  }
  compila(tipo, src) {
    const g = this.g, shader = g.createShader(tipo);
    g.shaderSource(shader, src.replace('es\n', `es\n#define RUIDO ${NAMES.indexOf('ruido')}.0\n`));
    g.compileShader(shader);
    return shader;
  }
  uniformes(p) {
    const g = this.g;
    if (!g.getProgramParameter(p, g.LINK_STATUS)) {
      for (const o of g.getAttachedShaders(p)) if (!g.getShaderParameter(o, g.COMPILE_STATUS)) {
        const s = g.getShaderSource(o);
        throw new Error(g.getShaderInfoLog(o) + '\n' + s.split('\n').map((l, i) => (i + 1) + ' ' + l).join('\n').slice(0, 9000));
      }
      throw new Error(g.getProgramInfoLog(p));
    }
    const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = g.getActiveUniform(p, i), k = a.name.replace('[0]', '');
      u[k.replace(/^u_/, '')] = g.getUniformLocation(p, a.name);
    }
    return u;
  }
  // hojas de textura: color y máscara por separado; de la pintura sale también el relieve
  tiles(hojas, font) {
    const g = this.g, lee = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x; }, X = lee(hojas[0]), Y = lee(hojas[1]), n = NLAY + EYE_LAYERS + NFONT, T = TEX;
    const mk = k => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.texStorage3D(g.TEXTURE_2D_ARRAY, NIV, g.RGBA8, T, T, k); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MAG_FILTER, g.LINEAR); if (this.aniso) g.texParameterf(g.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    g.activeTexture(g.TEXTURE0); this.arr = mk(n); const pon = (i, d) => g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, T, T, 1, g.RGBA, g.UNSIGNED_BYTE, d);
    this.media = [];
    for (let i = 0; i < NLAY; i++) { const d = X.getImageData((i % 10) * T, Math.floor(i / 10) * T, T, T).data, m = Y.getImageData((i % 10) * T, Math.floor(i / 10) * T, T, T).data; for (let k = 3; k < d.length; k += 4) d[k] = m[k - 1]; pon(i, new Uint8Array(d.buffer));
      const q = [0, 0, 0]; let c = 0; for (let k = 0; k < d.length; k += 52) { q[0] += d[k]; q[1] += d[k + 1]; q[2] += d[k + 2]; c += 255; } this.media.push(q.map(v => v / c));
    }
    if (font) { const F = lee(font); for (let i = 0; i < NFONT; i++) { const d = F.getImageData((i % 10) * T, Math.floor(i / 10) * T, T, T).data; pon(FONT0 + i, new Uint8Array(d.buffer)); } }
    g.generateMipmap(g.TEXTURE_2D_ARRAY);
    this.nrm = mk(NLAY); const f = g.createFramebuffer(), { p, u } = this.P.rel; g.bindFramebuffer(g.FRAMEBUFFER, f); g.useProgram(p); g.bindVertexArray(this.quad); g.viewport(0, 0, T, T); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); for (let i = 0; i < NLAY; i++) { g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, this.nrm, 0, i); g.uniform1f(u.l, i); g.drawArrays(g.TRIANGLES, 0, 3); } g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.bindTexture(g.TEXTURE_2D_ARRAY, this.nrm); g.generateMipmap(g.TEXTURE_2D_ARRAY);
  }
  putLayer(layer, cv) { const g = this.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); let c = cv; for (let l = 0; l < NIV; l++) { const s = TEX >> l; if (l) { const k = (this._m ||= [])[l] ||= (() => { const q = document.createElement('canvas'); q.width = q.height = s; return q.getContext('2d', { willReadFrequently: true }); })(); k.clearRect(0, 0, s, s); k.drawImage(c, 0, 0, s, s); c = k.canvas; } g.texSubImage3D(g.TEXTURE_2D_ARRAY, l, 0, 0, layer, s, s, 1, g.RGBA, g.UNSIGNED_BYTE, c); } }
  mapa() { const g = this.g, S = this.SM; this.smap = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, this.smap); g.texStorage3D(g.TEXTURE_2D_ARRAY, 1, g.DEPTH_COMPONENT24, S, S, 2); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['COMPARE_FUNC', 'LEQUAL']]) g.texParameteri(g.TEXTURE_2D_ARRAY, g['TEXTURE_' + k], g[v]); this.fs = [0, 1].map(k => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTextureLayer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, this.smap, 0, k); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return f; }); g.bindFramebuffer(g.FRAMEBUFFER, null); }
  resize() {
    const g = this.g, d = Math.min(devicePixelRatio || 1, 2), iw = innerWidth || 1280, ih = innerHeight || 720, cw = Math.min(iw, ih * 2.4), ch = Math.min(ih, iw / 1.5), W = Math.max(320, Math.round(cw * d)), H = Math.max(213, Math.round(ch * d)), st = this.canvas.style; if (this.canvas.width !== W) this.canvas.width = W; if (this.canvas.height !== H) this.canvas.height = H; this.W = W; this.H = H; st.width = cw + 'px'; st.height = ch + 'px'; st.left = (iw - cw) / 2 + 'px'; st.top = (ih - ch) / 2 + 'px'; // entre 3:2 y 2,4:1; fuera de ahí, franjas
    const asp = W / H; this.asp = asp; const hu = Math.min(this.lines || this.tope, H), wu = Math.round(hu * asp / 2) * 2, h = this.hd ? Math.max(180, Math.round(hu * this.esc / 2) * 2) : hu, w = Math.round(h * asp / 2) * 2;
    // La escala automática cambia el mundo, pero la interfaz conserva su tamaño.
    const nuevaUI = wu !== this.wu || hu !== this.hu;
    if (!nuevaUI && w === this.w && h === this.h && this.hd === this.buffersHD) return;
    this.w = w; this.h = h; this.wu = wu; this.hu = hu; this.buffersHD = this.hd;
    const libera = lista => {
      for (const [tipo, objeto] of lista || []) {
        if (tipo === 't') g.deleteTexture(objeto);
        else if (tipo === 'f') g.deleteFramebuffer(objeto);
        else g.deleteRenderbuffer(objeto);
      }
    };
    libera(this.OB);
    if (nuevaUI) libera(this.OBui);
    let OB = this.OB = [];
    const F = this.hdr ? g.RGBA16F : g.RGBA8, F2 = this.hdr ? g.RG16F : g.RGBA8, fbo = () => { const f = g.createFramebuffer(); OB.push(['f', f]); g.bindFramebuffer(g.FRAMEBUFFER, f); return f; };
    const rb = (fmt, at, a, b) => { const r = g.createRenderbuffer(); OB.push(['r', r]); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorageMultisample(g.RENDERBUFFER, this.samples, fmt, a, b); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, r); };
    const tex = (fmt, a, b, fil = g.LINEAR) => { const t = g.createTexture(); OB.push(['t', t]); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, fmt, a, b); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, fil); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, fil); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; };
    const tf = (fmt, a, b) => { a = Math.max(1, a); b = Math.max(1, b); const t = tex(fmt, a, b), f = fbo(); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w: a, h: b }; };
    g.activeTexture(g.TEXTURE0); this.fb = fbo(); rb(F, g.COLOR_ATTACHMENT0, w, h); rb(g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT, w, h);
    this.R = tf(F, w, h); this.td = tex(g.DEPTH_COMPONENT24, w, h, g.NEAREST); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.td, 0);
    if (this.hd) { const a = w >> 1, b = h >> 1; this.A = [tf(F2, a, b), tf(F2, a, b)]; this.B = []; for (let k = 0; k < 6; k++) this.B.push(tf(F, w >> (k + 1), h >> (k + 1))); this.Hz = tf(g.RGBA8, w >> 2, h >> 2); this.Le = tf(F, a, b); }
    if (nuevaUI) {
      OB = this.OBui = [];
      this.fu = fbo(); rb(g.RGBA8, g.COLOR_ATTACHMENT0, wu, hu); rb(g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT, wu, hu);
      this.Q = tf(g.RGBA8, wu, hu);
    }
    this.fase = 0;
  }
  attribs() { const g = this.g; g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, STRIDE, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.BYTE, true, STRIDE, 12); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 2, g.FLOAT, false, STRIDE, 16); g.enableVertexAttribArray(3); g.vertexAttribPointer(3, 4, g.UNSIGNED_BYTE, true, STRIDE, 24); g.enableVertexAttribArray(4); g.vertexAttribIPointer(4, 4, g.UNSIGNED_BYTE, STRIDE, 28); }
  // sol: segunda tanda de color (luz directa y visibilidad horneada) · sombra: marca por triángulo (0 no da, 1 maciza, 2 recortada)
  mesh(vb, ib, groups, { sol = null, sombra = null, viva = false, pe = null, fijo = false } = {}) {
    const g = this.g, v = g.createVertexArray(); g.bindVertexArray(v); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, vb, viva ? g.DYNAMIC_DRAW : g.STATIC_DRAW); this.attribs(); const B = [b]; let s = null; if (sol) { s = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, s); g.bufferData(g.ARRAY_BUFFER, sol, g.STATIC_DRAW); g.enableVertexAttribArray(5); g.vertexAttribPointer(5, 4, g.UNSIGNED_BYTE, true, 4, 0); B.push(s); }
    if (pe) { const q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, pe, g.STATIC_DRAW); g.enableVertexAttribArray(6); g.vertexAttribPointer(6, 4, g.BYTE, true, 4, 0); B.push(q); } // pelo: hacia dónde cae y cuánto mide
    const i = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, i); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ib, g.STATIC_DRAW); B.push(i); const m = new Mesh(v, ib.length, ib.BYTES_PER_ELEMENT === 4 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, groups || [{ s: 0, n: ib.length, k: 0 }]);
    if (sombra || fijo) m.groups = m.groups.map(q => q.part || q.wv ? q : { ...q, cajas: tramos(vb, ib, q.s, q.n) });
    if (sombra) {
      // Separar los dos tipos de sombra directamente en el búfer final.
      let a = 0, c = 0;
      for (let t = 0; t < sombra.length; t++) if (sombra[t] === 1) a += 3; else if (sombra[t]) c += 3;
      const indices = new Uint32Array(a + c);
      for (let t = 0, l = 0, r = a; t < sombra.length; t++) {
        if (!sombra[t]) continue;
        const k = sombra[t] === 1 ? l : r;
        if (sombra[t] === 1) l += 3; else r += 3;
        indices[k] = ib[t * 3]; indices[k + 1] = ib[t * 3 + 1]; indices[k + 2] = ib[t * 3 + 2];
      }
      const w = g.createVertexArray(); g.bindVertexArray(w); g.bindBuffer(g.ARRAY_BUFFER, b); this.attribs();
      const j = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, j); g.bufferData(g.ELEMENT_ARRAY_BUFFER, indices, g.STATIC_DRAW); B.push(j);
      m.sh = { vao: w, a, c, cajas: tramos(vb, indices, 0, a), recortes: tramos(vb, indices, a, c) };
    }
    g.bindVertexArray(null); m.bufs = B; return m;
  }
  mueve(m, vb) { const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, m.bufs[0]); g.bufferSubData(g.ARRAY_BUFFER, 0, vb); }
  free(m) { const g = this.g; if (!m) return; g.deleteVertexArray(m.vao); if (m.sh) g.deleteVertexArray(m.sh.vao); m.bufs?.forEach(b => g.deleteBuffer(b)); }
  dynamic(n) { const g = this.g, v = g.createVertexArray(); g.bindVertexArray(v); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, n * STRIDE, g.DYNAMIC_DRAW); this.attribs(); const ib = g.createBuffer(), q = new Uint32Array(n / 4 * 6 | 0); for (let i = 0, k = 0; k < q.length; i += 4) { q[k++] = i; q[k++] = i + 1; q[k++] = i + 2; q[k++] = i; q[k++] = i + 2; q[k++] = i + 3; } g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, q, g.STATIC_DRAW); g.bindVertexArray(null); return { v, b, n }; }

  // ---- mapas de sombra: fn(k, radio) dibuja lo que da sombra en cada uno
  sombras(c, fn, fuerza = 1) {
    this.shK = 0; if (!this.hd || fuerza <= 0) return; const g = this.g, S = this.env.sun, X = v3.norm(v3.cross(Math.abs(S[1]) > .99 ? [1, 0, 0] : [0, 1, 0], S)), Y = v3.cross(S, X), { p, u } = this.P.sh; g.useProgram(p); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.disable(g.POLYGON_OFFSET_FILL); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.viewport(0, 0, this.SM, this.SM); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); this.cull = null; this.kind = -1;
    this.comunes(u); this.su = u; g.uniform1f(u.wave, 0); for (const k of [0, 1]) { const R = this.RAD[k], D = 120, tx = 2 * R / this.SM, sn = v => Math.round(v / tx) * tx, cx = sn(v3.dot(c, X)), cy = sn(v3.dot(c, Y)), cz = v3.dot(c, S), L = this.lv[k]; L.set([X[0] / R, Y[0] / R, -S[0] / D, 0, X[1] / R, Y[1] / R, -S[1] / D, 0, X[2] / R, Y[2] / R, -S[2] / D, 0, -cx / R, -cy / R, cz / D, 1]); g.bindFramebuffer(g.FRAMEBUFFER, this.fs[k]); g.clearDepth(1); g.clear(g.DEPTH_BUFFER_BIT); g.uniformMatrix4fv(u.lvp, false, L); this.sm = k + 1; this.sol.prepara(L); fn(k, R); }
    this.sm = 0; this.shK = fuerza;
  }
  comunes(u) { const g = this.g; if (u.lan) { const q = this.env.lan; if (q) for (let i = 0; i < 4; i++) LAN.set(q[i], i * 4); else LAN.fill(0); g.uniform4fv(u.lan, LAN); } if (u.time) g.uniform1f(u.time, this.time); if (u.push) { for (let i = 0; i < 4; i++) this.empujes.set(this.push[i], i * 4); g.uniform4fv(u.push, this.empujes); } if (u.gust) g.uniform4fv(u.gust, this.gust); if (u.per) { const P = this.env.per, S = this.env.sun; if (P?.[1] > 0) { const h = Math.hypot(S[0], S[2]) || 1, X = [S[2] / h, 0, -S[0] / h]; g.uniform4f(u.per, ...P); g.uniform3fv(u.pex, X); g.uniform3fv(u.pey, v3.cross(S, X)); } else g.uniform4f(u.per, 0, 0, 0, 0); } }
  drawSh(m, mat, o) { // en el mapa: solo lo macizo y lo recortado
    const g = this.g, u = this.su; if (m.cara) this.caras.sale(m);
    if (this.sol.fuera(m, mat, o.bones)) return;
    if (m.cara) g.uniform2f(u.cara, m.cara[0], m.cara[1]);
    g.uniformMatrix4fv(u.m, false, mat || I4);
    const skin = o.bones ? 1 : 0;
    if (skin !== this.shSkin) g.uniform1i(u.skin, this.shSkin = skin);
    if (skin) g.uniform4fv(u.b, o.bones);
    if (m.sh && !o.kind && !o.partes) {
      g.bindVertexArray(m.sh.vao); g.uniform1f(u.cut, this.shCut = 0);
      if (m.sh.cajas && !mat) dibujaTramos(g, this.sol, m.sh.cajas, 0, m.sh.a, g.UNSIGNED_INT, this.gust[3]);
      else g.drawElements(g.TRIANGLES, m.sh.a, g.UNSIGNED_INT, 0);
      if (m.sh.c) {
        g.uniform1f(u.cut, this.shCut = .5);
        if (m.sh.recortes && !mat) dibujaTramos(g, this.sol, m.sh.recortes, m.sh.a, m.sh.c, g.UNSIGNED_INT, this.gust[3]);
        else g.drawElements(g.TRIANGLES, m.sh.c, g.UNSIGNED_INT, m.sh.a * 4);
      }
      return;
    }
    g.bindVertexArray(m.vao);
    if (m.maciza && !o.kind && !o.partes) {
      if (this.shCut !== 0) g.uniform1f(u.cut, this.shCut = 0);
      g.drawElements(g.TRIANGLES, m.count, m.type, 0);
      return;
    }
    for (const q of m.groups) {
      const k = o.kind ?? q.k;
      if (k > 1 || o.partes && !o.partes(q)) continue;
      const cut = k === 1 && !m.hoja ? q.cut || .5 : 0;
      if (cut !== this.shCut) g.uniform1f(u.cut, this.shCut = cut);
      g.drawElements(g.TRIANGLES, q.n, m.type, q.s * (m.type === g.UNSIGNED_INT ? 4 : 2));
    }
  }

  begin(cam, opt = {}) {
    const g = this.g, e = this.env; this.cam = cam; this.fase = 1; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.w, this.h); g.depthMask(true); g.disable(g.SCISSOR_TEST);
    g.clearColor(...e.hor, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.CULL_FACE); this.cull = true; this.ata();
    this.near = cam.near || .15; this.far = cam.far || 700; this.view = m4.look(cam.eye, cam.at, cam.up || [0, 1, 0]); this.pr = m4.persp(cam.fov, this.asp, this.near, this.far); this.vp = m4.mul(this.pr, this.view); this.vista.prepara(this.vp); const n = this.near, f = this.far; this.zp = [f * n / (f - n), f / (f - n), 0, 0];
    this.halo ||= [1, .8, .5]; const L = Math.max(...e.sunc) || 1; this.halo = e.sunc.map((v, i) => v / L * (.45 + .55 * L)); this.fogs = e.fogs || e.fogc.map((v, i) => Math.min(1.25, v * .62 + this.halo[i] * .62));
    if (!opt.nosky) { const { p, u } = this.P.sky; g.useProgram(p); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.uniformMatrix4fv(u.ivp, false, m4.inv(this.vp)); g.uniform3fv(u.cam, cam.eye); g.uniform3fv(u.top, e.top); g.uniform3fv(u.mid, e.mid); g.uniform3fv(u.hor, e.hor); g.uniform3fv(u.low, e.low); g.uniform1f(u.time, this.time); g.uniform1f(u.stars, e.stars); g.uniform3fv(u.sun, e.sund || e.sun); g.uniform3fv(u.halo, this.halo); g.uniform4f(u.cloudc, ...e.cloud, e.altas ?? e.clouds); g.uniform1f(u.night, e.night); g.uniform1f(u.hd, this.hd ? 1 : 0); g.bindVertexArray(this.quad); g.drawArrays(g.TRIANGLES, 0, 3); }
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); this.useWorld(this.vp, cam.eye); this.draws = 0;
  }
  ata() { const g = this.g; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D_ARRAY, this.nrm); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D_ARRAY, this.smap); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, this.fase === 2 ? this.td : null); g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, this.fase === 2 ? this.R.t : null); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); }
  luz(u, sin) { const g = this.g, R = this.RAD, S = this.SM; g.uniformMatrix4fv(u.lv, false, this.luces); g.uniform3f(u.ltx, 2 * R[0] / S, 2 * R[1] / S, S); g.uniform1f(u.sh, sin ? 0 : this.shK || 0); }
  useWorld(vp, eye) {
    this.vpw = vp; this.ojo = eye; const g = this.g, e = this.env, { p, u } = this.P.world, fuera = e.fog[2] === 0 || this.fase === 3; g.useProgram(p); this.u = u; g.uniformMatrix4fv(u.vp, false, vp); g.uniform3fv(u.cam, eye); g.uniform3fv(u.sun, e.sun); g.uniform3fv(u.sunc, e.sunc); g.uniform3fv(u.amb, e.amb); g.uniform3fv(u.ambg, e.ambg); g.uniform3fv(u.rim, e.rim); g.uniform1f(u.night, e.night); this.neblina(u, fuera);
    g.uniform3fv(u.skyh, e.hor); g.uniform3fv(u.skyt, e.mid); g.uniform1f(u.dentro, fuera ? 0 : e.dentro || 0); g.uniform1f(u.gana, fuera ? 1 : e.gana ?? 1); g.uniform1f(u.vivo, fuera ? 0 : e.vivo || 0); g.uniform1i(u.hd, this.hd ? 1 : 0); g.uniform1f(u.cloud, fuera ? 0 : e.nubes ?? 0); g.uniform1f(u.sunk, e.sunk ?? 1); g.uniform4fv(u.roca, fuera ? [.8, .5, .5, 0] : e.roca || [0, 0, 0, 0]); g.uniform1f(u.hdr, 1); g.uniform1f(u.soft, 0); g.uniform4fv(u.zp, this.zp); g.uniform2f(u.res, this.w, this.h); this.vela(fuera ? 0 : 1); this.luz(u, fuera); this.comunes(u); g.vertexAttrib4f(5, 0, 0, 0, 1); this.kind = -1; this.cull = null; this.setKind(0);
  }
  // la niebla del nivel. Desde lo alto se ve más lejos (e.alta), y fuera del nivel manda la de lejos.js (e.lej)
  neblina(u, fuera = false) { const g = this.g, e = this.env, k = e.alta && !fuera ? Math.min(1, Math.max(0, (this.ojo[1] - e.alta[3]) / 26)) : 0, f = e.fog.map((v, i) => k ? v + (e.alta[i] - v) * k * k * (3 - 2 * k) : v), L = !fuera && e.lej; g.uniform3fv(u.fogc, e.fogc); g.uniform3fv(u.fogs, this.fogs); g.uniform4f(u.fog, f[0], 1 / (f[1] - f[0]), f[2], fuera ? 0 : .75); if (u.mas) { g.uniform4fv(u.mas, L || ZERO); if (L) { g.uniform3fv(u.lejc, e.lejc); g.uniform4fv(u.bru, e.bru); } } }
  // a quién hay que poder ver siempre: ver = [x, y, z, radio]; cerca = [desde, hasta] de lo que se deshace pegado a la cámara. Se apaga al pintar a quien se protege
  vela(on) { const g = this.g, u = this.u, c = on && this.cerca || AQUI, m = on && this.mata || AQUI; g.uniform2f(u.mata, m[0], m[1]); g.uniform4fv(u.ver, on === 1 && this.ver || ZERO); g.uniform3f(u.cerca, c[0], c[1], on && this.todo ? 1 : 0); }
  setKind(k, cull = true) {
    const g = this.g; if (k !== this.kind) { this.kind = k; g.uniform1i(this.u.kind, k === 5 ? 6 : k); if (k <= 1) { g.disable(g.BLEND); g.depthMask(true); } else { g.enable(g.BLEND); g.depthMask(false); if (k === 4) g.blendFunc(g.SRC_ALPHA, g.ONE); else g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); } if (k < 2 && this.hd) g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); else g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); if (k === 2) { g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(-1, -2); } else g.disable(g.POLYGON_OFFSET_FILL); }
    if (cull !== this.cull) { this.cull = cull; cull ? g.enable(g.CULL_FACE) : g.disable(g.CULL_FACE); }
  }
  entidad(e, velo = 1) {
    if (e.enSerie && velo === 1 && !this.negro) return e.draw(this.serie);
    if (this.serie.n) this.serie.fin();
    this.velo = velo;
    e.draw(this);
  }
  // Tanto las mallas como los cuadriláteros usan el programa del mundo.
  material(mat, o, fade, n = 1) {
    const g = this.g, u = this.u, e = this.estado;
    g.uniformMatrix4fv(u.m, false, mat || I4, 0, n * 16);
    const skin = o.bones ? 1 : 0, lit = o.lit ? 1 : 0, tri = o.tri || 1;
    if (skin !== e.skin) g.uniform1i(u.skin, e.skin = skin);
    if (skin) g.uniform4fv(u.b, o.bones);
    if (lit !== e.lit) g.uniform1i(u.lit, e.lit = lit);
    color(g, u.tint, e.tint, o.tint || ONE);
    color(g, u.flash, e.flash, o.flash || ZERO);
    color(g, u.canto, e.canto, o.canto || ZERO);
    if (tri !== e.tri) g.uniform1f(u.tri, e.tri = tri);
    if (fade !== e.fade) g.uniform1f(u.fade, e.fade = fade);
  }
  superficie(s, ola, eriza, corte) {
    const e = this.estado, g = this.g, u = this.u, x = s[0] * this.time % 1, y = s[1] * this.time % 1;
    if (x !== e.x || y !== e.y) g.uniform2f(u.scroll, e.x = x, e.y = y);
    if (ola !== e.ola) g.uniform1f(u.wave, e.ola = ola);
    if (eriza !== e.eriza) g.uniform1f(u.eri, e.eriza = eriza);
    if (corte !== e.corte) g.uniform1f(u.cut, e.corte = corte);
  }
  // o: {lit, bones, tint, flash, tri, fade, scroll, cut, sin: no da sombra}
  draw(m, mat, o = {}, pass = null) {
    if (this.sm) { if (!o.sin && (o.fade ?? 1) > .5) this.drawSh(m, mat, pass ? { ...o, partes: pass } : o); return; } if (this.negro) o = { ...o, flash: TINTA };
    const g = this.g, u = this.u; if (m.cara && !this.negro) this.caras.sale(m);
    if (this.fase === 1 && this.vpw === this.vp && this.vista.fuera(m, mat, o.bones)) return;
    if (m.cara && !this.negro) g.uniform2f(u.cara, m.cara[0], m.cara[1]);
    this.material(mat, o, (o.fade ?? 1) * this.velo);
    const pl = m.hoja && !this.negro ? this.pieles : null, n = pl ? pl.capas(m, mat || I4) : 0, er = m.hoja && o.pelo ? ((o.pelo.eriza ?? 1) - 1) * .034 : 0; if (m.hoja) { this.pieles.pon(m); g.uniform1f(u.pelos, n ? 1 : 0); }
    g.bindVertexArray(m.vao);
    for (const q of m.groups) {
      if (pass && !pass(q) || pl && q.ojo) continue;
      this.setKind(o.kind ?? q.k, !(q.ds || o.ds));
      this.superficie(q.sc || o.scroll || Z2, q.wv || 0, this.kind === 1 ? er : 0, q.cut || .5);
      if (this.kind === 3) g.uniform2f(u.scroll2, (this.time * .021) % 1, (this.time * -.017) % 1);
      if (q.cajas && !mat && (o.vista || this.vpw === this.vp)) this.draws += dibujaTramos(g, o.vista || this.vista, q.cajas, q.s, q.n, m.type, this.gust[3]);
      else {
        g.drawElements(g.TRIANGLES, q.n, m.type, q.s * (m.type === g.UNSIGNED_INT ? 4 : 2));
        this.draws++;
      }
    }
    if (pl) { if (m.ojo) pl.ojos(m, mat || I4, o, pass); if (n) pl.pelo(m, mat || I4, o, n, pass); }
  }
  // lote dinámico de cuadriláteros (partículas, calcomanías, estelas). blando: metros en los que se funde con lo que toca
  quads(batch, kind, o = {}) { if (!batch.n || this.sm) return; if (this.negro) { o = { cut: o.cut, tint: TINTA }; if (kind > 3) kind = 5; } const g = this.g, u = this.u; g.bindVertexArray(this.dyn.v); g.bindBuffer(g.ARRAY_BUFFER, this.dyn.b); g.bufferSubData(g.ARRAY_BUFFER, 0, batch.b, 0, batch.n * STRIDE);
    this.material(I4, o, 1); this.superficie(Z2, 0, 0, o.cut || .5);
    g.uniform1f(u.hdr, o.hdr ?? 0); g.uniform1f(u.soft, this.fase === 2 ? o.blando || 0 : 0); this.setKind(kind, false); g.drawElements(g.TRIANGLES, batch.n / 4 * 6, g.UNSIGNED_INT, 0); g.uniform1f(u.hdr, 1); g.uniform1f(u.soft, 0); this.draws++; batch.n = 0; }

  // ---- telas de los menús (ver tela.js). o: {pag, tejido, rug, pasa: luz que atraviesa, linterna, sombras, agujeros, fuera, foto, a, flash}
  tela(m, mat, o = {}) {
    if (this.sm) { if (!o.sin) this.drawSh(m, mat, NADA); return; } const g = this.g, e = this.env, { p, u } = this.P.tela, Q = o.pag, L = o.linterna, S = o.sombras, A = o.agujeros || [], pon = (i, t) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); }; g.useProgram(p);
    pon(9, Q ? Q.t[0] : null); pon(10, Q ? Q.t[1] || null : null); pon(11, o.fuera || null); pon(12, S?.t || null); g.activeTexture(g.TEXTURE0); g.uniformMatrix4fv(u.m, false, mat || I4); g.uniformMatrix4fv(u.vp, false, this.vpw); g.uniform3fv(u.cam, this.ojo); for (const k of ['sun', 'sunc', 'amb', 'ambg', 'rim']) g.uniform3fv(u[k], o[k] || e[k]); g.uniform3fv(u.tr, o.pasa || ZERO3); this.luz(u, this.fase === 3 || o.sinsol);
    g.uniform4fv(u.pr, Q ? [Q.x || 0, Q.y || 0, 1 / Q.w, 1 / Q.h] : ZERO); g.uniform2f(u.pp, Q ? 1 / Q.W : 0, Q ? 1 / Q.H : 0); g.uniform4fv(u.tl, o.tejido || [.03, .03, 0, 0]); g.uniform1f(u.rug, o.rug ?? .6); g.uniform1f(u.al, o.a ?? 1); g.uniform1i(u.modo, o.foto !== undefined ? 1 : 0); g.uniform1f(u.vel, o.foto || 0); g.uniform4fv(u.flash, o.flash || ZERO); g.uniform2f(u.res, this.w, this.h);
    g.uniform3f(u.fa, L ? L.a : 1, 0, L ? L.k : 0); if (L) { g.uniform3fv(u.fp, L.p); g.uniform3fv(u.fd, L.d); g.uniform3fv(u.fc, L.c); } g.uniform1f(u.son, S ? S.k : 0); if (S) { g.uniform4fv(u.sr, [S.x, S.y, 1 / S.w, 1 / S.h]); g.uniform3fv(u.tec, S.c); } g.uniform1i(u.na, Math.min(28, A.length)); if (A.length) g.uniform4fv(u.ag, new Float32Array(A.slice(0, 28).flat()));
    g.disable(g.CULL_FACE); g.disable(g.POLYGON_OFFSET_FILL); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); if ((o.a ?? 1) < 1) { g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); } else g.disable(g.BLEND); g.depthMask(true); g.bindVertexArray(m.vao); for (const q of m.groups) g.drawElements(g.TRIANGLES, q.n, m.type, q.s * (m.type === g.UNSIGNED_INT ? 4 : 2)); this.draws++; g.useProgram(this.P.world.p); this.kind = -1; this.cull = null; this.setKind(0);
  }
  // pinta un lote plano dentro de una textura; el alfa se acumula aparte para saber qué parte está cubierta
  lote(B, f, W, H, vp) {
    const g = this.g, sv = this.env; this.env = PLANO; this.ata(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, W, H); g.disable(g.SCISSOR_TEST); g.disable(g.DEPTH_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); this.useWorld(vp, [0, 0, 500]); this.setKind(5, false); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA); this.quads(B, 5); this.kind = -1; this.env = sv; g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  // lo que se ve ahora mismo en pantalla, guardado en una textura (para arrancarlo como si fuera una tela)
  foto(k = 1, F = this.ft ||= {}, bor = false) { const g = this.g, W = Math.max(2, Math.round(this.wu * k)), H = Math.max(2, Math.round(this.hu * k)); if (F.W !== W || F.H !== H) { if (F.t) { g.deleteTexture(F.t[0]); g.deleteFramebuffer(F.f); } const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + 9); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, bor ? 1 + Math.floor(Math.log2(Math.max(W, H))) : 1, g.RGBA8, W, H); for (const [a, b] of [['MIN_FILTER', bor ? 'LINEAR_MIPMAP_LINEAR' : 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) g.texParameteri(g.TEXTURE_2D, g['TEXTURE_' + a], g[b]); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); Object.assign(F, { t: [t], f, W, H }); }
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.Q.f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, F.f); g.blitFramebuffer(0, 0, this.wu, this.hu, 0, 0, W, H, g.COLOR_BUFFER_BIT, k === 1 ? g.NEAREST : g.LINEAR); g.bindFramebuffer(g.FRAMEBUFFER, null); if (bor) { g.activeTexture(g.TEXTURE9); g.bindTexture(g.TEXTURE_2D, F.t[0]); g.generateMipmap(g.TEXTURE_2D); g.activeTexture(g.TEXTURE0); } return F; }
  suelta(F) { if (F?.t) { this.g.deleteTexture(F.t[0]); this.g.deleteFramebuffer(F.f); F.t = null; F.W = 0; } }
  // siluetas: lo que dibuje fn, en negro (this.negro) sobre blanco, en una textura cuadrada con sus versiones borrosas
  silueta(F, S, vp, view, eye, fn) {
    const g = this.g, sv = [this.env, this.fase, this.view, this.shK, this.vpw, this.ojo]; if (F.S !== S) { const t = g.createTexture(); g.activeTexture(g.TEXTURE9); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1 + Math.floor(Math.log2(S)), g.RGBA8, S, S); for (const [a, b] of [['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) g.texParameteri(g.TEXTURE_2D, g['TEXTURE_' + a], g[b]); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); Object.assign(F, { t: [t], f, S }); }
    this.env = PLANO; this.fase = 0; this.view = view; this.shK = 0; g.bindFramebuffer(g.FRAMEBUFFER, F.f); g.viewport(0, 0, S, S); g.disable(g.SCISSOR_TEST); g.disable(g.DEPTH_TEST); g.clearColor(1, 1, 1, 1); g.clear(g.COLOR_BUFFER_BIT); this.ata(); this.useWorld(vp, eye); fn(); this.negro = false;
    [this.env, this.fase, this.view, this.shK, this.vpw, this.ojo] = sv; g.enable(g.DEPTH_TEST); this.kind = -1; this.cull = null; g.bindFramebuffer(g.FRAMEBUFFER, null); g.activeTexture(g.TEXTURE9); g.bindTexture(g.TEXTURE_2D, F.t[0]); g.generateMipmap(g.TEXTURE_2D); g.activeTexture(g.TEXTURE0); return F;
  }
  // pompa: siempre de cara a la cámara; va con lo transparente porque deforma lo que tiene detrás
  pompa(c, r, X, Y, { tin = [1, .9, .95], a = 1, len = .05, z = [0, 0] } = {}) { if (this.sm || this.fase !== 2) return; const g = this.g, { p, u } = this.P.pompa; if (!this.vpo) { this.vpo = g.createVertexArray(); g.bindVertexArray(this.vpo); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); } g.useProgram(p); g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, this.R.t); g.activeTexture(g.TEXTURE0); g.uniformMatrix4fv(u.vp, false, this.vpw); g.uniform3fv(u.c, c); g.uniform3fv(u.x, v3.mul(X, r * (1 + z[0]))); g.uniform3fv(u.y, v3.mul(Y, r * (1 + z[1]))); g.uniform2f(u.res, this.w, this.h); g.uniform3fv(u.tin, tin); g.uniform1f(u.time, this.time); g.uniform1f(u.al, a); g.uniform1f(u.len, len); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.disable(g.CULL_FACE); g.bindVertexArray(this.vpo); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.useProgram(this.P.world.p); this.kind = -1; this.cull = null; }

  // ---- revelado
  pasa(P, dst, src, pon) {
    const g = this.g;
    g.useProgram(P.p); g.bindFramebuffer(g.FRAMEBUFFER, dst.f); g.viewport(0, 0, dst.w, dst.h);
    for (let i = 0; i < src.length; i++) {
      g.activeTexture(g.TEXTURE5 + i);
      g.bindTexture(g.TEXTURE_2D, src[i]);
    }
    pon(P.u);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  brillo(umbral) {
    const g = this.g, { down, up } = this.P, B = this.B;
    g.activeTexture(g.TEXTURE5); g.useProgram(down.p);
    g.uniform1f(down.u.th, umbral);
    for (let i = 0; i < B.length; i++) {
      const src = i ? B[i - 1] : this.R, dst = B[i];
      if (i === 1) g.uniform1f(down.u.th, 0);
      g.bindFramebuffer(g.FRAMEBUFFER, dst.f); g.viewport(0, 0, dst.w, dst.h);
      g.bindTexture(g.TEXTURE_2D, src.t);
      g.uniform2f(down.u.px, 1 / src.w, 1 / src.h);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    g.useProgram(up.p); g.uniform1f(up.u.k, .82);
    for (let i = B.length - 1; i > 0; i--) {
      const src = B[i], dst = B[i - 1];
      g.bindFramebuffer(g.FRAMEBUFFER, dst.f); g.viewport(0, 0, dst.w, dst.h);
      g.bindTexture(g.TEXTURE_2D, src.t);
      g.uniform2f(up.u.px, 1 / src.w, 1 / src.h);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    g.disable(g.BLEND);
  }
  plano() { const g = this.g; g.depthMask(false); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.disable(g.POLYGON_OFFSET_FILL); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); this.cull = null; this.kind = -1; }
  baja(prof) { const g = this.g; g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fb); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.R.f); g.depthMask(true); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT | (prof ? g.DEPTH_BUFFER_BIT : 0), g.NEAREST); }
  // cierra lo sólido: copia de color y fondo (para agua y humo) y sombra de contacto encima
  opaco() {
    if (this.fase !== 1) return; const g = this.g, e = this.env; this.baja(true); this.plano(); g.bindVertexArray(this.quad);
    if (this.hd && this.aoOn !== false) { const [A, B] = this.A, k = [1 / this.pr[0], 1 / this.pr[5]]; this.pasa(this.P.ao, A, [this.td], u => { g.uniform4fv(u.zp, this.zp); g.uniform2f(u.pi, k[0], k[1]); g.uniform2f(u.px, 1 / A.w, 1 / A.h); g.uniform1f(u.r, this.pr[5] * .5); }); this.pasa(this.P.aob, B, [A.t], u => g.uniform2f(u.px, 1 / A.w, 1 / A.h)); g.enable(g.BLEND); g.blendFunc(g.ZERO, g.SRC_COLOR); this.pasa(this.P.aom, { f: this.fb, w: this.w, h: this.h }, [B.t], u => { g.uniform3f(u.c, .34, .26, .42); g.uniform1f(u.k, e.ao ?? .85); }); g.disable(g.BLEND); }
    this.fase = 2; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.w, this.h); this.ata(); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); this.useWorld(this.vp, this.cam.eye);
  }
  post(sinUI = false, e = this.env) {
    if (this.fase === 1) this.opaco(); if (this.fase !== 2) return; const g = this.g; this.baja(false); this.plano(); g.bindVertexArray(this.quad); let hz = 0; const so = this.sueno, L = so > .02 && so * 2.4 > (this.lente?.s || 0) ? { f: -1e4, r: 1, s: so * 2.4 } : this.lente, D = L && this.hd && L.s > .02 ? L : null; // recién despierto se ve borroso todo
    if (this.hd) {
      const len = (dst, t, s) => this.pasa(this.P.lente, dst, [t, this.td], u => { g.uniform4fv(u.zp, this.zp); g.uniform3f(u.f, D.f, D.r, s); g.uniform2f(u.px, 1 / 1080 / this.asp, 1 / 1080); }); if (D && D !== this.lente) { len(this.B[0], this.R.t, D.s); len(this.Le, this.B[0].t, D.s * .62); } else if (D) len(this.Le, this.R.t, D.s);
      this.brillo(e.umbral ?? .98);
      const sd = e.sund || e.sun, q = m4.proj(this.vp, v3.mad(this.cam.eye, sd, 400)); if (q[3] > 0 && (e.haces ?? .55) > 0) { const x = q[0] * .5 + .5, y = q[1] * .5 + .5, m = Math.max(Math.abs(x - .5), Math.abs(y - .5)); hz = Math.max(0, 1 - Math.max(0, m - .5) / .5) * (e.haces ?? .55); if (hz > .01) this.pasa(this.P.haces, this.Hz, [this.R.t, this.td], u => g.uniform3f(u.s, x, y, this.asp)); }
    }
    // Sin interfaz solo queda un triángulo que cubre toda la pantalla.
    // Escribirlo ya en la textura final evita resolver cuatro muestras idénticas.
    this.fase = 3; this.sinUI = sinUI;
    this.pasa(this.P.comp, sinUI ? this.Q : { f: this.fu, w: this.wu, h: this.hu }, [this.R.t, this.hd ? this.B[0].t : null, this.hd ? this.Hz.t : null, this.hd ? this.Le.t : null], u => { const G = this.golpec; g.uniform2f(u.res, this.wu, this.hu); g.uniform1f(u.dith, this.hd ? 0 : this.dith); g.uniform1f(u.vig, this.hd ? this.vig * .75 : this.vig); g.uniform1f(u.hdr, this.hd ? 1 : 0); g.uniform1f(u.blo, e.brillo ?? .42); g.uniform4f(u.gr, e.sat, e.con, D ? 1 : 0, 0); g.uniform3fv(u.tone, e.tone); g.uniform4f(u.hc, ...this.halo, hz * .55); g.uniform4f(u.rad, this.hd ? this.radial : 0, this.radc[0], this.radc[1], 0); g.uniform4f(u.hurt, G[0], G[1], G[2], this.golpe); g.uniform1f(u.time, this.time); });
    if (!sinUI) { g.enable(g.DEPTH_TEST); this.ata(); }
  }
  end() {
    this.post(); const g = this.g; this.plano();
    if (!this.sinUI) {
      g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fu); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.Q.f);
      g.blitFramebuffer(0, 0, this.wu, this.hu, 0, 0, this.wu, this.hu, g.COLOR_BUFFER_BIT, g.NEAREST);
    }
    // A escala 1:1 cada píxel ya coincide con el centro de su texel.
    if (this.wu === this.W && this.hu === this.H) {
      g.bindFramebuffer(g.READ_FRAMEBUFFER, this.Q.f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, null);
      g.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, g.COLOR_BUFFER_BIT, g.NEAREST);
      g.bindFramebuffer(g.FRAMEBUFFER, null); this.fase = 0; return;
    }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.W, this.H); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); const a = this.asp, vw = Math.min(this.W, Math.round(this.H * a)), vh = Math.min(this.H, Math.round(this.W / a)), { p, u } = this.P.fin; g.useProgram(p); g.viewport((this.W - vw) >> 1, (this.H - vh) >> 1, vw, vh); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, this.Q.t); g.uniform2f(u.res, this.wu, this.hu); g.uniform1f(u.sharp, Math.max(1, vh / this.hu * this.sharp * .5)); g.bindVertexArray(this.quad); g.drawArrays(g.TRIANGLES, 0, 3); this.fase = 0;
  }
  // si el equipo no llega a 50 imágenes por segundo se baja la resolución del mundo (la interfaz no); un respiro largo la devuelve una vez
  ritmo(dt) { if (this.nit.mide(dt)) { this.esc = this.nit.esc; this.resize(); } }
}
export const I4 = m4.id(), ONE = [1, 1, 1, 1], ZERO = [0, 0, 0, 0], Z2 = [0, 0]; const ZERO3 = [0, 0, 0], NADA = {}, TINTA = [0, 0, 0, 1];
// luz de taller: la que hay cuando se pinta una página o se dibuja la interfaz
export const PLANO = { fogc: [0, 0, 0], fog: [1e5, 2e5, 0], sun: v3.norm([-.5, .7, .8]), sunc: [.50, .47, .4], amb: [.92, .92, .94], ambg: [.72, .66, .70], rim: [.1, .1, .1], hor: [0, 0, 0], mid: [0, 0, 0], night: 0 };

// Lote de vértices en el formato común
export class Batch {
  constructor(max = 16000) { this.buf = new ArrayBuffer(max * STRIDE); this.f = new Float32Array(this.buf); this.b = new Uint8Array(this.buf); this.s = new Int8Array(this.buf); this.max = max; this.n = 0; }
  v(p, u, v, c, a, layer, em = 0) { if (this.n >= this.max) return; const i = this.n * 8, j = this.n * STRIDE; this.f[i] = p[0]; this.f[i + 1] = p[1]; this.f[i + 2] = p[2]; this.s[j + 13] = 127; this.s[j + 12] = this.s[j + 14] = this.s[j + 15] = 0; this.f[i + 4] = u; this.f[i + 5] = v; const q = x => x < 0 ? 0 : x > 2 ? 255 : x * 127.5; this.b[j + 24] = q(c[0]); this.b[j + 25] = q(c[1]); this.b[j + 26] = q(c[2]); this.b[j + 27] = a < 0 ? 0 : a > 1 ? 255 : a * 255; this.b[j + 28] = layer; this.b[j + 29] = em * 255; this.b[j + 30] = this.b[j + 31] = 0; this.n++; }
  quad(a, b, c, d, col, al, layer, uv = [0, 0, 1, 1], em = 0) { this.v(a, uv[0], uv[3], col, al, layer, em); this.v(b, uv[2], uv[3], col, al, layer, em); this.v(c, uv[2], uv[1], col, al, layer, em); this.v(d, uv[0], uv[1], col, al, layer, em); }
}

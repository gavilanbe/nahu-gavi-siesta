// Motor de imagen sobre WebGL2. Orden de cada fotograma:
//   sombras (dos mapas del sol) → begin: cielo y sólidos → opaco: copia de fondo y oclusión → agua, humo y luces
//   → post: brillo, haces, lente y revelado → interfaz → end: al lienzo.
import { m4, v3 } from './math.js';
import { NAMES } from './tilenames.js'; import { NFONT } from './fontdata.js'; import * as SH from './shaders.js'; import { MAT } from './materiales.js';
const { HEAD, MAXB } = SH; export { MAXB };
export const EYES = NAMES.length, EYE_LAYERS = 40, STRIDE = 32, FONT0 = EYES + EYE_LAYERS, TEX = 256, NIV = 9;
const NLAY = NAMES.length;

export class Mesh { constructor(vao, count, type, groups) { this.vao = vao; this.count = count; this.type = type; this.groups = groups; } }

export class GL {
  constructor(canvas, sheet, font = null) {
    const g = this.g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!globalThis.__shot }); if (!g) throw new Error('Hace falta WebGL2');
    this.canvas = canvas; this.samples = Math.min(4, g.getParameter(g.MAX_SAMPLES)); this.hdr = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); this.aniso = g.getExtension('EXT_texture_filter_anisotropic');
    this.hd = true; this.tope = 1440; this.lines = 0; this.esc = 1; this.sm = 0; this.fase = 0; this.SM = 2048; this.RAD = [13, 64]; this.lv = [m4.id(), m4.id()]; this.shOn = false;
    const P = (v, f) => this.prog(v, f), Q = SH.POSTV; this.P = { world: P(SH.VS, SH.FS(NLAY)), sh: P(SH.SHV, SH.SHF), hier: P(SH.HV, SH.HF), sky: P(SH.SKYV, SH.SKYF), rel: P(Q, SH.RELIEVE), ao: P(Q, SH.AOF), aob: P(Q, SH.AOB), aom: P(Q, SH.AOM), down: P(Q, SH.DOWN), up: P(Q, SH.UP), haces: P(Q, SH.HACES), lente: P(Q, SH.LENTE), comp: P(Q, SH.COMP), fin: P(Q, SH.FINAL) };
    for (const k in this.P) { const { p, u } = this.P[k]; g.useProgram(p); for (const [n, i] of [['tex', 0], ['nrm', 1], ['smap', 2], ['dep', 3], ['scn', 4]]) if (u[n]) g.uniform1i(u[n], i); } g.useProgram(this.P.world.p); g.uniform4fv(this.P.world.u.mat, new Float32Array(NAMES.flatMap(n => MAT[n] || [0, .6, 0, 0])));
    this.quad = g.createVertexArray(); g.bindVertexArray(this.quad); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.tiles(sheet, font); this.dyn = this.dynamic(60000); this.mapa();
    this.env = { fogc: [.75, .85, .95], fog: [60, 220, .85], sun: v3.norm([.5, .8, .35]), sunc: [.55, .5, .4], amb: [.62, .66, .74], ambg: [.36, .32, .36], rim: [.18, .17, .14], top: [.16, .45, .85], mid: [.42, .72, .95], hor: [.85, .93, .95], low: [.6, .75, .8], cloud: [1, 1, 1], clouds: 1, stars: 0, night: 0, sat: 1.06, con: 1.03, tone: [1, 1, 1] };
    this.time = 0; this.dith = 0; this.sharp = 1.6; this.vig = .22; this.push = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; this.gust = [0, 0, 0, 0]; this.radial = 0; this.radc = [.5, .5]; this.golpe = 0; this.golpec = [.55, .10, .42]; this.lente = null; this.resize();
  }
  prog(vs, fs) {
    const def = s => s.replace('es\n', `es\n#define RUIDO ${NAMES.indexOf('ruido')}.0\n`), g = this.g, p = g.createProgram(); for (const [t, s0] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const s = def(s0), o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o) + '\n' + s.split('\n').map((l, i) => (i + 1) + ' ' + l).join('\n').slice(0, 9000)); g.attachShader(p, o); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k.replace(/^u_/, '')] = g.getUniformLocation(p, a.name); } return { p, u };
  }
  // hojas de textura: color y máscara por separado; de la pintura sale también el relieve
  tiles(hojas, font) {
    const g = this.g, lee = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x; }, X = lee(hojas[0]), Y = lee(hojas[1]), n = NLAY + EYE_LAYERS + NFONT, T = TEX;
    const mk = k => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.texStorage3D(g.TEXTURE_2D_ARRAY, NIV, g.RGBA8, T, T, k); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MAG_FILTER, g.LINEAR); if (this.aniso) g.texParameterf(g.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    g.activeTexture(g.TEXTURE0); this.arr = mk(n); const pon = (i, d) => g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, T, T, 1, g.RGBA, g.UNSIGNED_BYTE, d);
    for (let i = 0; i < NLAY; i++) { const d = X.getImageData((i % 10) * T, Math.floor(i / 10) * T, T, T).data, m = Y.getImageData((i % 10) * T, Math.floor(i / 10) * T, T, T).data; for (let k = 3; k < d.length; k += 4) d[k] = m[k - 1]; pon(i, new Uint8Array(d.buffer)); }
    if (font) { const F = lee(font); for (let i = 0; i < NFONT; i++) { const d = F.getImageData((i % 10) * T, Math.floor(i / 10) * T, T, T).data; for (let k = 0; k < d.length; k += 4) d[k + 2] = d[k + 2]; pon(FONT0 + i, new Uint8Array(d.buffer)); } }
    g.generateMipmap(g.TEXTURE_2D_ARRAY); this.nEye = 0;
    this.nrm = mk(NLAY); const f = g.createFramebuffer(), { p, u } = this.P.rel; g.bindFramebuffer(g.FRAMEBUFFER, f); g.useProgram(p); g.bindVertexArray(this.quad); g.viewport(0, 0, T, T); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); for (let i = 0; i < NLAY; i++) { g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, this.nrm, 0, i); g.uniform1f(u.l, i); g.drawArrays(g.TRIANGLES, 0, 3); } g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.bindTexture(g.TEXTURE_2D_ARRAY, this.nrm); g.generateMipmap(g.TEXTURE_2D_ARRAY);
    this.media = NAMES.map((_, i) => { const d = X.getImageData((i % 10) * T, Math.floor(i / 10) * T, T, T).data, q = [0, 0, 0]; let c = 0; for (let k = 0; k < d.length; k += 52) { q[0] += d[k]; q[1] += d[k + 1]; q[2] += d[k + 2]; c += 255; } return q.map(v => v / c); });
  }
  eyeLayer() { if (this.nEye >= EYE_LAYERS) this.nEye = 20; return EYES + this.nEye++; }
  putLayer(layer, cv) { const g = this.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); let c = cv; for (let l = 0; l < NIV; l++) { const s = TEX >> l; if (l) { const k = (this._m ||= [])[l] ||= (() => { const q = document.createElement('canvas'); q.width = q.height = s; return q.getContext('2d'); })(); k.clearRect(0, 0, s, s); k.drawImage(c, 0, 0, s, s); c = k.canvas; } g.texSubImage3D(g.TEXTURE_2D_ARRAY, l, 0, 0, layer, s, s, 1, g.RGBA, g.UNSIGNED_BYTE, c); } }
  mapa() { const g = this.g, S = this.SM; this.smap = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, this.smap); g.texStorage3D(g.TEXTURE_2D_ARRAY, 1, g.DEPTH_COMPONENT24, S, S, 2); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['COMPARE_FUNC', 'LEQUAL']]) g.texParameteri(g.TEXTURE_2D_ARRAY, g['TEXTURE_' + k], g[v]); this.fs = [0, 1].map(k => { const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTextureLayer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, this.smap, 0, k); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return f; }); g.bindFramebuffer(g.FRAMEBUFFER, null); }
  resize() {
    const g = this.g, d = Math.min(devicePixelRatio || 1, 2), iw = innerWidth || 1280, ih = innerHeight || 720, cw = Math.min(iw, ih * 2.4), ch = Math.min(ih, iw / 1.5), W = Math.max(320, Math.round(cw * d)), H = Math.max(213, Math.round(ch * d)), st = this.canvas.style; this.canvas.width = W; this.canvas.height = H; this.W = W; this.H = H; st.width = cw + 'px'; st.height = ch + 'px'; st.left = (iw - cw) / 2 + 'px'; st.top = (ih - ch) / 2 + 'px'; // entre 3:2 y 2,4:1; fuera de ahí, franjas
    const asp = W / H; this.asp = asp; const hu = Math.min(this.lines || this.tope, H), wu = Math.round(hu * asp / 2) * 2, h = this.hd ? Math.max(180, Math.round(hu * this.esc / 2) * 2) : hu, w = Math.round(h * asp / 2) * 2; this.w = w; this.h = h; this.wu = wu; this.hu = hu;
    for (const o of this.OB || []) o[0] === 't' ? g.deleteTexture(o[1]) : o[0] === 'f' ? g.deleteFramebuffer(o[1]) : g.deleteRenderbuffer(o[1]); const OB = this.OB = [];
    const F = this.hdr ? g.RGBA16F : g.RGBA8, F2 = this.hdr ? g.RG16F : g.RGBA8, fbo = () => { const f = g.createFramebuffer(); OB.push(['f', f]); g.bindFramebuffer(g.FRAMEBUFFER, f); return f; };
    const rb = (fmt, at, a, b) => { const r = g.createRenderbuffer(); OB.push(['r', r]); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorageMultisample(g.RENDERBUFFER, this.samples, fmt, a, b); g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, r); };
    const tex = (fmt, a, b, fil = g.LINEAR) => { const t = g.createTexture(); OB.push(['t', t]); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, fmt, a, b); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, fil); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, fil); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; };
    const tf = (fmt, a, b) => { a = Math.max(1, a); b = Math.max(1, b); const t = tex(fmt, a, b), f = fbo(); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w: a, h: b }; };
    g.activeTexture(g.TEXTURE0); this.fb = fbo(); rb(F, g.COLOR_ATTACHMENT0, w, h); rb(g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT, w, h);
    this.R = tf(F, w, h); this.td = tex(g.DEPTH_COMPONENT24, w, h, g.NEAREST); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.td, 0);
    this.fu = fbo(); rb(g.RGBA8, g.COLOR_ATTACHMENT0, wu, hu); rb(g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT, wu, hu); this.Q = tf(g.RGBA8, wu, hu);
    if (this.hd) { const a = w >> 1, b = h >> 1; this.A = [tf(F2, a, b), tf(F2, a, b)]; this.B = []; for (let k = 0; k < 6; k++) this.B.push(tf(F, w >> (k + 1), h >> (k + 1))); this.Hz = tf(g.RGBA8, w >> 2, h >> 2); this.Le = tf(F, a, b); }
    this.fase = 0;
  }
  attribs() { const g = this.g; g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, STRIDE, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.BYTE, true, STRIDE, 12); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 2, g.FLOAT, false, STRIDE, 16); g.enableVertexAttribArray(3); g.vertexAttribPointer(3, 4, g.UNSIGNED_BYTE, true, STRIDE, 24); g.enableVertexAttribArray(4); g.vertexAttribIPointer(4, 4, g.UNSIGNED_BYTE, STRIDE, 28); }
  // sol: segunda tanda de color (luz directa y visibilidad horneada) · sombra: marca por triángulo (0 no da, 1 maciza, 2 recortada)
  mesh(vb, ib, groups, { sol = null, sombra = null, viva = false } = {}) {
    const g = this.g, v = g.createVertexArray(); g.bindVertexArray(v); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, vb, viva ? g.DYNAMIC_DRAW : g.STATIC_DRAW); this.attribs(); const B = [b]; let s = null; if (sol) { s = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, s); g.bufferData(g.ARRAY_BUFFER, sol, g.STATIC_DRAW); g.enableVertexAttribArray(5); g.vertexAttribPointer(5, 4, g.UNSIGNED_BYTE, true, 4, 0); B.push(s); }
    const i = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, i); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ib, g.STATIC_DRAW); B.push(i); const m = new Mesh(v, ib.length, ib.BYTES_PER_ELEMENT === 4 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, groups || [{ s: 0, n: ib.length, k: 0 }]);
    if (sombra) { const a = [], c = []; for (let t = 0; t < sombra.length; t++) if (sombra[t]) (sombra[t] === 1 ? a : c).push(ib[t * 3], ib[t * 3 + 1], ib[t * 3 + 2]); const w = g.createVertexArray(); g.bindVertexArray(w); g.bindBuffer(g.ARRAY_BUFFER, b); this.attribs(); const j = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, j); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint32Array(a.concat(c)), g.STATIC_DRAW); B.push(j); m.sh = { vao: w, a: a.length, c: c.length }; }
    g.bindVertexArray(null); m.bufs = B; return m;
  }
  mueve(m, vb) { const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, m.bufs[0]); g.bufferSubData(g.ARRAY_BUFFER, 0, vb); }
  free(m) { const g = this.g; if (!m) return; g.deleteVertexArray(m.vao); if (m.sh) g.deleteVertexArray(m.sh.vao); m.bufs?.forEach(b => g.deleteBuffer(b)); }
  dynamic(n) { const g = this.g, v = g.createVertexArray(); g.bindVertexArray(v); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, n * STRIDE, g.DYNAMIC_DRAW); this.attribs(); const ib = g.createBuffer(), q = new Uint32Array(n / 4 * 6 | 0); for (let i = 0, k = 0; k < q.length; i += 4) { q[k++] = i; q[k++] = i + 1; q[k++] = i + 2; q[k++] = i; q[k++] = i + 2; q[k++] = i + 3; } g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, q, g.STATIC_DRAW); g.bindVertexArray(null); return { v, b, n }; }

  // ---- mapas de sombra: fn(k, radio) dibuja lo que da sombra en cada uno
  sombras(c, fn, fuerza = 1) {
    this.shK = 0; if (!this.hd || fuerza <= 0) return; const g = this.g, S = this.env.sun, X = v3.norm(v3.cross(Math.abs(S[1]) > .99 ? [1, 0, 0] : [0, 1, 0], S)), Y = v3.cross(S, X), { p, u } = this.P.sh; g.useProgram(p); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.disable(g.POLYGON_OFFSET_FILL); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.viewport(0, 0, this.SM, this.SM); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); this.cull = null; this.kind = -1;
    this.comunes(u); this.su = u; for (const k of [0, 1]) { const R = this.RAD[k], D = 120, tx = 2 * R / this.SM, sn = v => Math.round(v / tx) * tx, cx = sn(v3.dot(c, X)), cy = sn(v3.dot(c, Y)), cz = v3.dot(c, S), L = this.lv[k]; L.set([X[0] / R, Y[0] / R, -S[0] / D, 0, X[1] / R, Y[1] / R, -S[1] / D, 0, X[2] / R, Y[2] / R, -S[2] / D, 0, -cx / R, -cy / R, cz / D, 1]); g.bindFramebuffer(g.FRAMEBUFFER, this.fs[k]); g.clearDepth(1); g.clear(g.DEPTH_BUFFER_BIT); g.uniformMatrix4fv(u.lvp, false, L); this.sm = k + 1; fn(k, R); }
    this.sm = 0; this.shK = fuerza;
  }
  comunes(u) { const g = this.g; if (u.time) g.uniform1f(u.time, this.time); if (u.push) g.uniform4fv(u.push, this.push.flat()); if (u.gust) g.uniform4fv(u.gust, this.gust); }
  drawSh(m, mat, o) { // en el mapa: solo lo macizo y lo recortado
    const g = this.g, u = this.su; g.uniformMatrix4fv(u.m, false, mat || I4); g.uniform1i(u.skin, o.bones ? 1 : 0); if (o.bones) g.uniform4fv(u.b, o.bones); g.uniform1f(u.wave, 0);
    if (m.sh && !o.kind && !o.partes) { g.bindVertexArray(m.sh.vao); g.uniform1f(u.cut, 0); g.drawElements(g.TRIANGLES, m.sh.a, g.UNSIGNED_INT, 0); if (m.sh.c) { g.uniform1f(u.cut, .5); g.drawElements(g.TRIANGLES, m.sh.c, g.UNSIGNED_INT, m.sh.a * 4); } return; }
    g.bindVertexArray(m.vao); for (const q of m.groups) { const k = o.kind ?? q.k; if (k > 1 || o.partes && !o.partes(q)) continue; g.uniform1f(u.cut, k === 1 ? q.cut || .5 : 0); g.drawElements(g.TRIANGLES, q.n, m.type, q.s * (m.type === g.UNSIGNED_INT ? 4 : 2)); }
  }

  begin(cam, opt = {}) {
    const g = this.g, e = this.env; this.cam = cam; this.fase = 1; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.w, this.h); g.depthMask(true); g.disable(g.SCISSOR_TEST);
    g.clearColor(...e.hor, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.CULL_FACE); this.cull = true; this.ata();
    this.near = cam.near || .15; this.far = cam.far || 700; this.view = m4.look(cam.eye, cam.at, cam.up || [0, 1, 0]); this.pr = m4.persp(cam.fov, this.asp, this.near, this.far); this.vp = m4.mul(this.pr, this.view); const n = this.near, f = this.far; this.zp = [f * n / (f - n), f / (f - n), 0, 0];
    this.halo ||= [1, .8, .5]; const L = Math.max(...e.sunc) || 1; this.halo = e.sunc.map((v, i) => v / L * (.45 + .55 * L)); this.fogs = e.fogs || e.fogc.map((v, i) => Math.min(1.25, v * .62 + this.halo[i] * .62));
    if (!opt.nosky) { const { p, u } = this.P.sky; g.useProgram(p); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.uniformMatrix4fv(u.ivp, false, m4.inv(this.vp)); g.uniform3fv(u.cam, cam.eye); g.uniform3fv(u.top, e.top); g.uniform3fv(u.mid, e.mid); g.uniform3fv(u.hor, e.hor); g.uniform3fv(u.low, e.low); g.uniform1f(u.time, this.time); g.uniform1f(u.stars, e.stars); g.uniform3fv(u.sun, e.sund || e.sun); g.uniform3fv(u.halo, this.halo); g.uniform4f(u.cloudc, ...e.cloud, e.altas ?? e.clouds); g.uniform1f(u.night, e.night); g.uniform1f(u.hd, this.hd ? 1 : 0); g.bindVertexArray(this.quad); g.drawArrays(g.TRIANGLES, 0, 3); }
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); this.useWorld(this.vp, cam.eye); this.draws = 0;
  }
  ata() { const g = this.g; g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D_ARRAY, this.nrm); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D_ARRAY, this.smap); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, this.fase === 2 ? this.td : null); g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, this.fase === 2 ? this.R.t : null); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); }
  luz(u, sin) { const g = this.g, R = this.RAD, S = this.SM; g.uniformMatrix4fv(u.lv, false, new Float32Array([...this.lv[0], ...this.lv[1]])); g.uniform3f(u.ltx, 2 * R[0] / S, 2 * R[1] / S, S); g.uniform1f(u.sh, sin ? 0 : this.shK || 0); }
  useWorld(vp, eye) {
    const g = this.g, e = this.env, { p, u } = this.P.world, fuera = e.fog[2] === 0 || this.fase === 3; g.useProgram(p); this.u = u; g.uniformMatrix4fv(u.vp, false, vp); g.uniform3fv(u.cam, eye); g.uniform3fv(u.sun, e.sun); g.uniform3fv(u.sunc, e.sunc); g.uniform3fv(u.amb, e.amb); g.uniform3fv(u.ambg, e.ambg); g.uniform3fv(u.rim, e.rim); g.uniform1f(u.night, e.night); g.uniform3fv(u.fogc, e.fogc); g.uniform3fv(u.fogs, this.fogs); g.uniform4f(u.fog, e.fog[0], 1 / (e.fog[1] - e.fog[0]), e.fog[2], fuera ? 0 : .75);
    g.uniform3fv(u.skyh, e.hor); g.uniform3fv(u.skyt, e.mid); g.uniform1i(u.hd, this.hd ? 1 : 0); g.uniform1f(u.cloud, fuera ? 0 : e.nubes ?? 0); g.uniform1f(u.sunk, e.sunk ?? 1); g.uniform4fv(u.roca, fuera ? [.8, .5, .5, 0] : e.roca || [0, 0, 0, 0]); g.uniform1f(u.hdr, 1); g.uniform1f(u.soft, 0); g.uniform4fv(u.zp, this.zp); g.uniform2f(u.res, this.w, this.h); this.luz(u, fuera); this.comunes(u); g.vertexAttrib4f(5, 0, 0, 0, 1); this.kind = -1; this.cull = null; this.setKind(0);
  }
  setKind(k, cull = true) {
    const g = this.g; if (k !== this.kind) { this.kind = k; g.uniform1i(this.u.kind, k === 5 ? 6 : k); if (k <= 1) { g.disable(g.BLEND); g.depthMask(true); } else { g.enable(g.BLEND); g.depthMask(false); if (k === 4) g.blendFunc(g.SRC_ALPHA, g.ONE); else g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); } if (k === 1 && this.hd) g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); else g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); if (k === 2) { g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(-1, -2); } else g.disable(g.POLYGON_OFFSET_FILL); }
    if (cull !== this.cull) { this.cull = cull; cull ? g.enable(g.CULL_FACE) : g.disable(g.CULL_FACE); }
  }
  // o: {lit, bones, tint, flash, tri, fade, scroll, cut, sin: no da sombra}
  draw(m, mat, o = {}, pass = null) {
    if (this.sm) { if (!o.sin && (o.fade ?? 1) > .5) this.drawSh(m, mat, pass ? { ...o, partes: pass } : o); return; }
    const g = this.g, u = this.u; g.uniformMatrix4fv(u.m, false, mat || I4); g.uniform1i(u.skin, o.bones ? 1 : 0); if (o.bones) g.uniform4fv(u.b, o.bones); g.uniform1i(u.lit, o.lit ? 1 : 0); g.uniform4fv(u.tint, o.tint || ONE); g.uniform4fv(u.flash, o.flash || ZERO); g.uniform1f(u.tri, o.tri || 1); g.uniform1f(u.fade, o.fade ?? 1);
    g.bindVertexArray(m.vao);
    for (const q of m.groups) { if (pass && !pass(q)) continue; this.setKind(o.kind ?? q.k, !(q.ds || o.ds)); const s = q.sc || o.scroll || Z2; g.uniform2f(u.scroll, (s[0] * this.time) % 1, (s[1] * this.time) % 1); if (this.kind === 3) g.uniform2f(u.scroll2, (this.time * .021) % 1, (this.time * -.017) % 1); g.uniform1f(u.wave, q.wv || 0); g.uniform1f(u.cut, q.cut || .5); g.drawElements(g.TRIANGLES, q.n, m.type, q.s * (m.type === g.UNSIGNED_INT ? 4 : 2)); this.draws++; }
  }
  // lote dinámico de cuadriláteros (partículas, calcomanías, estelas). blando: metros en los que se funde con lo que toca
  quads(batch, kind, o = {}) { if (!batch.n || this.sm) return; const g = this.g, u = this.u; g.bindVertexArray(this.dyn.v); g.bindBuffer(g.ARRAY_BUFFER, this.dyn.b); g.bufferSubData(g.ARRAY_BUFFER, 0, new Uint8Array(batch.buf, 0, batch.n * STRIDE)); g.uniformMatrix4fv(u.m, false, I4); g.uniform1i(u.skin, 0); g.uniform1i(u.lit, 0); g.uniform4fv(u.tint, o.tint || ONE); g.uniform4fv(u.flash, ZERO); g.uniform1f(u.fade, 1); g.uniform1f(u.wave, 0); g.uniform2f(u.scroll, 0, 0); g.uniform1f(u.cut, o.cut || .5); g.uniform1f(u.hdr, o.hdr ?? 0); g.uniform1f(u.soft, this.fase === 2 ? o.blando || 0 : 0); this.setKind(kind, false); g.drawElements(g.TRIANGLES, batch.n / 4 * 6, g.UNSIGNED_INT, 0); g.uniform1f(u.hdr, 1); g.uniform1f(u.soft, 0); this.draws++; batch.n = 0; }

  // ---- revelado
  pasa(P, dst, src, pon) { const g = this.g, { p, u } = P; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, dst.f); g.viewport(0, 0, dst.w, dst.h); let i = 0; for (const [n, t] of src) { g.activeTexture(g.TEXTURE5 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u[n], 5 + i); i++; } pon?.(u); g.bindVertexArray(this.quad); g.drawArrays(g.TRIANGLES, 0, 3); }
  plano() { const g = this.g; g.depthMask(false); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.disable(g.POLYGON_OFFSET_FILL); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); this.cull = null; this.kind = -1; }
  baja(prof) { const g = this.g; g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fb); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.R.f); g.depthMask(true); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT | (prof ? g.DEPTH_BUFFER_BIT : 0), g.NEAREST); }
  // cierra lo sólido: copia de color y fondo (para agua y humo) y sombra de contacto encima
  opaco() {
    if (this.fase !== 1) return; const g = this.g, e = this.env; this.plano(); this.baja(true); this.plano();
    if (this.hd && this.aoOn !== false) { const [A, B] = this.A, k = [1 / this.pr[0], 1 / this.pr[5]]; this.pasa(this.P.ao, A, [['d', this.td]], u => { g.uniform4fv(u.zp, this.zp); g.uniform2f(u.pi, k[0], k[1]); g.uniform2f(u.px, 1 / A.w, 1 / A.h); g.uniform1f(u.r, this.pr[5] * .5); }); this.pasa(this.P.aob, B, [['t', A.t]], u => g.uniform2f(u.px, 1 / A.w, 1 / A.h)); g.enable(g.BLEND); g.blendFunc(g.ZERO, g.SRC_COLOR); this.pasa(this.P.aom, { f: this.fb, w: this.w, h: this.h }, [['t', B.t]], u => { g.uniform3f(u.c, .34, .26, .42); g.uniform1f(u.k, e.ao ?? .85); }); g.disable(g.BLEND); }
    this.fase = 2; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.w, this.h); this.ata(); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); this.useWorld(this.vp, this.cam.eye);
  }
  post() {
    if (this.fase === 1) this.opaco(); if (this.fase !== 2) return; const g = this.g, e = this.env; this.plano(); this.baja(false); this.plano(); g.disable(g.BLEND); let hz = 0; const D = this.lente && this.hd && this.lente.s > .02 ? this.lente : null;
    if (this.hd) {
      if (D) this.pasa(this.P.lente, this.Le, [['t', this.R.t], ['d', this.td]], u => { g.uniform4fv(u.zp, this.zp); g.uniform3f(u.f, D.f, D.r, D.s); g.uniform2f(u.px, 1 / this.h / this.asp, 1 / this.h); });
      let s = this.R.t, sw = this.w, sh = this.h; this.B.forEach((b, i) => { this.pasa(this.P.down, b, [['t', s]], u => { g.uniform2f(u.px, 1 / sw, 1 / sh); g.uniform1f(u.th, i ? 0 : e.umbral ?? .98); }); s = b.t; sw = b.w; sh = b.h; }); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); for (let i = this.B.length - 1; i > 0; i--) { const a = this.B[i], b = this.B[i - 1]; this.pasa(this.P.up, b, [['t', a.t]], u => { g.uniform2f(u.px, 1 / a.w, 1 / a.h); g.uniform1f(u.k, .82); }); } g.disable(g.BLEND);
      const sd = e.sund || e.sun, q = m4.proj(this.vp, v3.mad(this.cam.eye, sd, 400)); if (q[3] > 0 && (e.haces ?? .55) > 0) { const x = q[0] * .5 + .5, y = q[1] * .5 + .5, m = Math.max(Math.abs(x - .5), Math.abs(y - .5)); hz = Math.max(0, 1 - Math.max(0, m - .5) / .5) * (e.haces ?? .55); if (hz > .01) this.pasa(this.P.haces, this.Hz, [['t', this.R.t], ['d', this.td]], u => g.uniform3f(u.s, x, y, this.asp)); }
    }
    this.fase = 3; this.pasa(this.P.comp, { f: this.fu, w: this.wu, h: this.hu }, [['t', this.R.t], ['b', this.hd ? this.B[0].t : null], ['h', this.hd ? this.Hz.t : null], ['l', this.hd ? this.Le.t : null]], u => { const G = this.golpec; g.uniform2f(u.res, this.wu, this.hu); g.uniform1f(u.dith, this.hd ? 0 : this.dith); g.uniform1f(u.vig, this.hd ? this.vig * .75 : this.vig); g.uniform1f(u.hdr, this.hd ? 1 : 0); g.uniform1f(u.blo, e.brillo ?? .42); g.uniform4f(u.gr, e.sat, e.con, D ? 1 : 0, 0); g.uniform3fv(u.tone, e.tone); g.uniform4f(u.hc, ...this.halo, hz * .55); g.uniform4f(u.rad, this.hd ? this.radial : 0, this.radc[0], this.radc[1], 0); g.uniform4f(u.hurt, G[0], G[1], G[2], this.golpe); g.uniform1f(u.time, this.time); });
    g.enable(g.DEPTH_TEST); this.ata(); g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); this.useWorld(this.vp, this.cam.eye);
  }
  end() {
    this.post(); const g = this.g; this.plano(); g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fu); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.Q.f); g.blitFramebuffer(0, 0, this.wu, this.hu, 0, 0, this.wu, this.hu, g.COLOR_BUFFER_BIT, g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.W, this.H); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); const a = this.asp, vw = Math.min(this.W, Math.round(this.H * a)), vh = Math.min(this.H, Math.round(this.W / a)), { p, u } = this.P.fin; g.useProgram(p); g.viewport((this.W - vw) >> 1, (this.H - vh) >> 1, vw, vh); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, this.Q.t); g.uniform1i(u.t, 5); g.uniform2f(u.res, this.wu, this.hu); g.uniform1f(u.sharp, Math.max(1, vh / this.hu * this.sharp * .5)); g.bindVertexArray(this.quad); g.drawArrays(g.TRIANGLES, 0, 3); this.fase = 0;
  }
  // si el equipo no llega a 50 imágenes por segundo se baja la resolución del mundo (la interfaz no); un respiro largo la devuelve una vez
  ritmo(dt) { if (dt > .1 || dt <= 0) { this.rt = 0; return; } this.ema = (this.ema ?? dt) * .96 + dt * .04; this.rt = (this.rt || 0) + dt; if (this.rt < 1.6) return; if (this.ema > 1 / 50 && this.esc > .45) { this.esc = Math.max(.45, this.esc - .15); this.rt = 0; this.ema = 1 / 60; this.sub = 0; this.resize(); } else if (this.esc < 1 && this.ema < 1 / 57 && !this.fijo) { this.sub = (this.sub || 0) + dt; if (this.sub > 25) { this.esc = Math.min(1, this.esc + .15); this.fijo = true; this.rt = 0; this.resize(); } } }
}
export const I4 = m4.id(), ONE = [1, 1, 1, 1], ZERO = [0, 0, 0, 0], Z2 = [0, 0];

// Lote de vértices en el formato común
export class Batch {
  constructor(max = 16000) { this.buf = new ArrayBuffer(max * STRIDE); this.f = new Float32Array(this.buf); this.b = new Uint8Array(this.buf); this.s = new Int8Array(this.buf); this.max = max; this.n = 0; }
  v(p, u, v, c, a, layer, em = 0) { if (this.n >= this.max) return; const i = this.n * 8, j = this.n * STRIDE; this.f[i] = p[0]; this.f[i + 1] = p[1]; this.f[i + 2] = p[2]; this.s[j + 13] = 127; this.s[j + 12] = this.s[j + 14] = this.s[j + 15] = 0; this.f[i + 4] = u; this.f[i + 5] = v; const q = x => x < 0 ? 0 : x > 2 ? 255 : x * 127.5; this.b[j + 24] = q(c[0]); this.b[j + 25] = q(c[1]); this.b[j + 26] = q(c[2]); this.b[j + 27] = a < 0 ? 0 : a > 1 ? 255 : a * 255; this.b[j + 28] = layer; this.b[j + 29] = em * 255; this.b[j + 30] = this.b[j + 31] = 0; this.n++; }
  quad(a, b, c, d, col, al, layer, uv = [0, 0, 1, 1], em = 0) { this.v(a, uv[0], uv[3], col, al, layer, em); this.v(b, uv[2], uv[3], col, al, layer, em); this.v(c, uv[2], uv[1], col, al, layer, em); this.v(d, uv[0], uv[1], col, al, layer, em); }
}

// Motor de imagen: imita la tubería de N64 (textura de 64×64 con filtro de 3 puntos × color de vértice,
// luz por vértice, niebla lineal, color de 16 bits con tramado) sobre WebGL2.
import { m4, v3 } from './math.js';
import { NAMES } from './tilenames.js'; import { NFONT } from './fontdata.js';
export const EYES = NAMES.length, EYE_LAYERS = 40, STRIDE = 32, MAXB = 48, FONT0 = EYES + EYE_LAYERS;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
`;
const VS = HEAD + `
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_n; layout(location=2) in vec2 a_uv; layout(location=3) in vec4 a_c; layout(location=4) in uvec4 a_m;
uniform mat4 u_vp, u_m; uniform vec4 u_b[${MAXB * 3}]; uniform int u_skin, u_lit; uniform vec3 u_cam, u_sun, u_sunc, u_amb, u_ambg; uniform float u_time, u_night; uniform vec2 u_scroll; uniform vec4 u_tint; uniform vec3 u_rim; uniform float u_wave;
out vec2 v_uv; out vec4 v_c; flat out float v_l; out float v_d; out vec3 v_rp; out vec3 v_rn; flat out float v_tri; out float v_y;
void main(){
  vec4 p = vec4(a_p,1.); vec3 n = a_n.xyz; float em = 0.; v_tri = 0.;
  if(u_skin==1){
    int i=int(a_m.y)*3, j=int(a_m.z)*3; float w=float(a_m.w)/255.;
    vec4 r0=mix(u_b[j],u_b[i],w), r1=mix(u_b[j+1],u_b[i+1],w), r2=mix(u_b[j+2],u_b[i+2],w);
    p=vec4(dot(r0,p),dot(r1,p),dot(r2,p),1.); n=vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));
    v_tri=a_n.w>.5?1.:0.; em = a_n.w<-.5?1.:0.;
  } else { em=float(a_m.y)/255.; if(a_m.z>0u) v_tri=1.+float(a_m.z)/32.; float s=max(a_n.w,0.); if(s>0.){ float t=u_time*1.7+a_p.x*.35+a_p.z*.28; p.xz+=vec2(sin(t)+sin(t*2.3+1.)*.4,cos(t*.8)*.6)*s*.5; } }
  if(u_wave>0.) p.y+=(sin(u_time*1.3+a_p.x*.35)+sin(u_time*1.05+a_p.z*.41+a_p.x*.12))*u_wave;
  vec4 w=u_m*p; v_rp=a_p; v_rn=a_n.xyz; vec3 N=normalize(mat3(u_m)*n);
  vec3 c=a_c.rgb;
  if(u_lit==1){ float h=N.y*.5+.5; vec3 L=mix(u_ambg,u_amb,h)+u_sunc*max(dot(N,u_sun)*.72+.28,0.); vec3 V=normalize(u_cam-w.xyz); L+=u_rim*pow(1.-max(dot(N,V),0.),3.)*(.4+.6*h); c*=mix(L,vec3(1.),em); }
  c=mix(c,c*vec3(.30,.38,.78),u_night*(1.-em));
  v_c=vec4(c*u_tint.rgb,a_c.a*u_tint.a); v_uv=a_uv+u_scroll; v_l=float(a_m.x); v_y=w.y;
  v_d=distance(w.xyz,u_cam); gl_Position=u_vp*w;
}`;
const TAP = `
uniform sampler2DArray u_tex;
vec4 tap(vec2 uv,float L){
  vec2 st=uv*64.-.5, i=floor(st), f=st-i; vec2 q=(i+.5)/64.; const float e=1./64.; vec4 a;
  vec4 c10=textureLod(u_tex,vec3(q+vec2(e,0.),L),0.), c01=textureLod(u_tex,vec3(q+vec2(0.,e),L),0.);
  if(f.x+f.y<1.){ vec4 c00=textureLod(u_tex,vec3(q,L),0.); a=c00+f.x*(c10-c00)+f.y*(c01-c00); }
  else { vec4 c11=textureLod(u_tex,vec3(q+e,L),0.); a=c11+(1.-f.x)*(c01-c11)+(1.-f.y)*(c10-c11); }
  return a;
}
vec4 tex3(vec2 uv,float L){
  vec2 dx=dFdx(uv)*64., dy=dFdy(uv)*64.; float lod=.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1e-8))-.55;
  if(lod<=0.) return tap(uv,L); vec4 m=textureLod(u_tex,vec3(uv,L),lod); return lod<.6?mix(tap(uv,L),m,lod/.6):m;
}`;
const FS = HEAD + TAP + `
in vec2 v_uv; in vec4 v_c; flat in float v_l; in float v_d; in vec3 v_rp; in vec3 v_rn; flat in float v_tri; in float v_y;
uniform vec3 u_fogc; uniform vec4 u_fog; uniform float u_cut, u_tri, u_night; uniform vec4 u_flash; uniform int u_kind; uniform vec2 u_scroll2; uniform float u_fade;
out vec4 o;
void main(){
  vec4 t;
  if(v_tri>.5){ vec3 b=pow(abs(normalize(v_rn)),vec3(5.)); b/=b.x+b.y+b.z; vec3 p=v_rp*(v_tri>1.001?v_tri-1.:u_tri); p.y=-p.y; t=tex3(p.zy,v_l)*b.x+tex3(p.xz,v_l)*b.y+tex3(p.xy,v_l)*b.z; if(v_tri>1.001){ vec3 r=p*.29+.31; vec3 q=tex3(r.zy,v_l).rgb*b.x+tex3(r.xz,v_l).rgb*b.y+tex3(r.xy,v_l).rgb*b.z; t.rgb*=.58+.42*dot(q,vec3(.3,.59,.11))/.47; } }
  else t=tex3(v_uv,v_l);
  vec4 c=vec4(t.rgb*v_c.rgb*2.,t.a*v_c.a);
  if(u_kind==1){ if(t.a*min(v_c.a*4.,1.)<u_cut) discard; c.a=1.; }              // recorte
  else if(u_kind==2){ float a=clamp((v_c.a*2.1-1.05)*1.6+(t.a-.5)*1.5+.5,0.,1.); c.a=smoothstep(.18,.82,a); if(c.a<.01) discard; } // borde orgánico entre suelos
  else if(u_kind==3){ vec4 q=tex3(v_uv*.63+u_scroll2,v_l); c.rgb=v_c.rgb*2.*(t.rgb*q.rgb*1.5+.12); c.a=clamp(v_c.a*(.55+.6*t.a*q.a),0.,1.); } // agua: dos capas
  else if(u_kind==0) c.a=1.;
  if(u_fade<1.){ vec2 g=mod(gl_FragCoord.xy,4.); float m=fract(dot(floor(g),vec2(.25,.0625))*5.+floor(mod(g.x+g.y,2.))*.5); if(m>u_fade) discard; }
  c.rgb=mix(c.rgb,u_flash.rgb,u_flash.a);
  float f=clamp((v_d-u_fog.x)*u_fog.y,0.,1.)*u_fog.z; f=max(f,clamp((u_fog.w-v_y)*.12,0.,1.)*.0);
  if(u_kind==4) c.rgb*=1.-f; else c.rgb=mix(c.rgb,u_fogc,f*f*(3.-2.*f)); o=c;
}`;
// cielo: degradado vertical + dos capas de nubes que se proyectan en un techo
const SKYV = HEAD + `layout(location=0) in vec2 a_p; out vec2 v; void main(){ v=a_p; gl_Position=vec4(a_p,.9999,1.); }`;
const SKYF = HEAD + `
in vec2 v; uniform mat4 u_ivp; uniform vec3 u_cam, u_top, u_mid, u_hor, u_low, u_hz; uniform float u_time, u_stars; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec4 a=u_ivp*vec4(v,1.,1.); vec3 d=normalize(a.xyz/a.w-u_cam); float y=d.y;
  vec3 c=y<0.?mix(u_hor,u_low,smoothstep(0.,-.35,y)):mix(mix(u_hor,u_mid,smoothstep(0.,.22,y)),u_top,smoothstep(.16,.75,y));
  if(u_stars>0.){ vec2 s=vec2(atan(d.z,d.x)*22.,asin(y)*26.); vec2 i=floor(s), f=fract(s)-.5; float k=h(i); vec2 j=vec2(h(i+7.)-.5,h(i+3.)-.5)*.6; float r=length(f-j); if(k>.72&&y>-.02) c+=vec3(1.,.96,.84)*u_stars*smoothstep(.10+.05*h(i+1.),0.,r)*(.65+.35*sin(u_time*2.+k*90.)); }
  o=vec4(c,1.);
}`;
const POSTV = HEAD + `layout(location=0) in vec2 a_p; out vec2 v; void main(){ v=a_p*.5+.5; gl_Position=vec4(a_p,0.,1.); }`;
const QUANT = HEAD + `in vec2 v; uniform sampler2D u_t; uniform vec2 u_res; uniform float u_dith; uniform vec4 u_gr; uniform vec3 u_tone; out vec4 o;
void main(){ vec3 c=texture(u_t,v).rgb;
  float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,u_gr.x); c=(c-.5)*u_gr.y+.5; c*=u_tone; 
  if(u_dith>0.){ ivec2 p=ivec2(gl_FragCoord.xy)&3; int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); float d=(float(b[p.y*4+p.x])+.5)/16.-.5; c=mix(c,floor(c*31.+.5+d*.9)/31.,u_dith); }
  o=vec4(c,1.); }`;
const FINAL = HEAD + `in vec2 v; uniform sampler2D u_t; uniform vec2 u_res; uniform float u_sharp,u_vig; out vec4 o;
void main(){ vec2 p=v*u_res-.5, i=floor(p), f=p-i; f=clamp((f-.5)*u_sharp+.5,0.,1.); vec3 c=texture(u_t,(i+.5+f)/u_res).rgb;
  vec2 q=v-.5; c*=1.-dot(q,q)*u_vig; o=vec4(c,1.); }`;

export class Mesh { constructor(vao, count, type, groups) { this.vao = vao; this.count = count; this.type = type; this.groups = groups; } }

export class GL {
  constructor(canvas, sheet, font = null) {
    const g = this.g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!globalThis.__shot }); if (!g) throw new Error('Hace falta WebGL2');
    this.canvas = canvas; this.lines = 288; this.samples = Math.min(4, g.getParameter(g.MAX_SAMPLES));
    this.P = { world: this.prog(VS, FS), sky: this.prog(SKYV, SKYF), quant: this.prog(POSTV, QUANT), fin: this.prog(POSTV, FINAL) };
    this.quad = g.createVertexArray(); g.bindVertexArray(this.quad); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.tiles(sheet, font); this.dyn = this.dynamic(60000);
    this.env = { fogc: [.75, .85, .95], fog: [60, 220, .85], sun: v3.norm([.5, .8, .35]), sunc: [.55, .5, .4], amb: [.62, .66, .74], ambg: [.36, .32, .36], rim: [.18, .17, .14], top: [.16, .45, .85], mid: [.42, .72, .95], hor: [.85, .93, .95], low: [.6, .75, .8], cloud: [1, 1, 1], clouds: 1, stars: 0, night: 0, sat: 1.06, con: 1.03, tone: [1, 1, 1] };
    this.time = 0; this.dith = 1; this.sharp = 1.6; this.vig = .22; this.resize();
  }
  prog(vs, fs) {
    const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o) + '\n' + s.split('\n').map((l, i) => (i + 1) + ' ' + l).slice(0, 60).join('\n')); g.attachShader(p, o); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k.replace(/^u_/, '')] = g.getUniformLocation(p, a.name); } return { p, u };
  }
  tiles(img, font) {
    const g = this.g, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); this.sheet = c;
    const n = NAMES.length + EYE_LAYERS + NFONT; this.arr = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); g.texStorage3D(g.TEXTURE_2D_ARRAY, 7, g.RGBA8, 64, 64, n);
    for (let i = 0; i < NAMES.length; i++) { const d = x.getImageData((i % 10) * 64, Math.floor(i / 10) * 64, 64, 64); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, 64, 64, 1, g.RGBA, g.UNSIGNED_BYTE, d.data); }
    if (font) { const c2 = document.createElement('canvas'); c2.width = font.width; c2.height = font.height; const y = c2.getContext('2d', { willReadFrequently: true }); y.drawImage(font, 0, 0); for (let i = 0; i < NFONT; i++) { const d = y.getImageData((i % 10) * 64, Math.floor(i / 10) * 64, 64, 64); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, FONT0 + i, 64, 64, 1, g.RGBA, g.UNSIGNED_BYTE, d.data); } }
    g.generateMipmap(g.TEXTURE_2D_ARRAY); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MAG_FILTER, g.LINEAR); this.nEye = 0;
  }
  eyeLayer() { if (this.nEye >= EYE_LAYERS) this.nEye = 20; return EYES + this.nEye++; }
  putLayer(layer, cv) { const g = this.g; g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr); let c = cv; for (let l = 0; l < 7; l++) { const s = 64 >> l; if (l) { if (!this._m) this._m = []; const k = this._m[l] ||= (() => { const q = document.createElement('canvas'); q.width = q.height = s; return q; })(), x = k.getContext('2d'); x.clearRect(0, 0, s, s); x.drawImage(c, 0, 0, s, s); c = k; } g.texSubImage3D(g.TEXTURE_2D_ARRAY, l, 0, 0, layer, s, s, 1, g.RGBA, g.UNSIGNED_BYTE, c); } }
  resize() {
    const g = this.g, d = Math.min(devicePixelRatio || 1, 2), iw = innerWidth || 1280, ih = innerHeight || 720, cw = Math.min(iw, ih * 2.4), ch = Math.min(ih, iw / 1.5), W = Math.max(320, Math.round(cw * d)), H = Math.max(213, Math.round(ch * d)), st = this.canvas.style; this.canvas.width = W; this.canvas.height = H; this.W = W; this.H = H; st.width = cw + 'px'; st.height = ch + 'px'; st.left = (iw - cw) / 2 + 'px'; st.top = (ih - ch) / 2 + 'px'; // entre 3:2 y 2,4:1; fuera de ahí, franjas
    const asp = W / H; this.asp = asp; const h = Math.min(this.lines || H, H), w = Math.round(h * asp / 2) * 2; this.w = w; this.h = h;
    for (const k of ['fb', 'fr', 'fq']) if (this[k]) g.deleteFramebuffer(this[k]); for (const k of ['rc', 'rd']) if (this[k]) g.deleteRenderbuffer(this[k]); for (const k of ['tr', 'tq']) if (this[k]) g.deleteTexture(this[k]);
    this.fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); this.rc = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, this.rc); g.renderbufferStorageMultisample(g.RENDERBUFFER, this.samples, g.RGBA8, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, this.rc); this.rd = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, this.rd); g.renderbufferStorageMultisample(g.RENDERBUFFER, this.samples, g.DEPTH_COMPONENT24, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, this.rd);
    const tex = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return [t, f]; };
    [this.tr, this.fr] = tex();[this.tq, this.fq] = tex();
  }
  attribs() { const g = this.g; g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, STRIDE, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 4, g.BYTE, true, STRIDE, 12); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 2, g.FLOAT, false, STRIDE, 16); g.enableVertexAttribArray(3); g.vertexAttribPointer(3, 4, g.UNSIGNED_BYTE, true, STRIDE, 24); g.enableVertexAttribArray(4); g.vertexAttribIPointer(4, 4, g.UNSIGNED_BYTE, STRIDE, 28); }
  mesh(vb, ib, groups) { const g = this.g, v = g.createVertexArray(); g.bindVertexArray(v); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, vb, g.STATIC_DRAW); this.attribs(); const i = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, i); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ib, g.STATIC_DRAW); g.bindVertexArray(null); const m = new Mesh(v, ib.length, ib.BYTES_PER_ELEMENT === 4 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, groups || [{ s: 0, n: ib.length, k: 0 }]); m.bufs = [b, i]; return m; }
  free(m) { const g = this.g; if (!m) return; g.deleteVertexArray(m.vao); m.bufs?.forEach(b => g.deleteBuffer(b)); }
  dynamic(n) { const g = this.g, v = g.createVertexArray(); g.bindVertexArray(v); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, n * STRIDE, g.DYNAMIC_DRAW); this.attribs(); const ib = g.createBuffer(), q = new Uint32Array(n / 4 * 6 | 0); for (let i = 0, k = 0; k < q.length; i += 4) { q[k++] = i; q[k++] = i + 1; q[k++] = i + 2; q[k++] = i; q[k++] = i + 2; q[k++] = i + 3; } g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, q, g.STATIC_DRAW); g.bindVertexArray(null); return { v, b, n }; }

  begin(cam, opt = {}) {
    const g = this.g, e = this.env; this.cam = cam; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.w, this.h); g.depthMask(true); g.disable(g.SCISSOR_TEST);
    g.clearColor(...e.hor, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.CULL_FACE); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, this.arr);
    this.view = m4.look(cam.eye, cam.at, cam.up || [0, 1, 0]); this.pr = m4.persp(cam.fov, this.asp, cam.near || .15, cam.far || 700); this.vp = m4.mul(this.pr, this.view);
    if (!opt.nosky) { const { p, u } = this.P.sky; g.useProgram(p); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.uniformMatrix4fv(u.ivp, false, m4.inv(this.vp)); g.uniform3fv(u.cam, cam.eye); g.uniform3fv(u.top, e.top); g.uniform3fv(u.mid, e.mid); g.uniform3fv(u.hor, e.hor); g.uniform3fv(u.low, e.low); g.uniform1f(u.time, this.time); g.uniform1f(u.stars, e.stars); g.bindVertexArray(this.quad); g.drawArrays(g.TRIANGLES, 0, 3); }
    g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); this.useWorld(this.vp, cam.eye); this.draws = 0;
  }
  useWorld(vp, eye) { const g = this.g, e = this.env, { p, u } = this.P.world; g.useProgram(p); this.u = u; g.uniformMatrix4fv(u.vp, false, vp); g.uniform3fv(u.cam, eye); g.uniform3fv(u.sun, e.sun); g.uniform3fv(u.sunc, e.sunc); g.uniform3fv(u.amb, e.amb); g.uniform3fv(u.ambg, e.ambg); g.uniform3fv(u.rim, e.rim); g.uniform1f(u.time, this.time); g.uniform1f(u.night, e.night); g.uniform3fv(u.fogc, e.fogc); g.uniform4f(u.fog, e.fog[0], 1 / (e.fog[1] - e.fog[0]), e.fog[2], -999); this.kind = -1; this.setKind(0); }
  setKind(k, cull = true) { const g = this.g; if (k !== this.kind) { this.kind = k; g.uniform1i(this.u.kind, k === 5 ? 6 : k); if (k <= 1) { g.disable(g.BLEND); g.depthMask(true); } else { g.enable(g.BLEND); g.depthMask(false); if (k === 4) g.blendFunc(g.SRC_ALPHA, g.ONE); else g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); } if (k === 2) { g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(-1, -2); } else g.disable(g.POLYGON_OFFSET_FILL); } if (cull !== this.cull) { this.cull = cull; cull ? g.enable(g.CULL_FACE) : g.disable(g.CULL_FACE); } }
  // o: {lit, bones, tint, flash, tri, fade, scroll, cut}
  draw(m, mat, o = {}, pass = null) {
    const g = this.g, u = this.u; g.uniformMatrix4fv(u.m, false, mat || I4); g.uniform1i(u.skin, o.bones ? 1 : 0); if (o.bones) g.uniform4fv(u.b, o.bones); g.uniform1i(u.lit, o.lit ? 1 : 0); g.uniform4fv(u.tint, o.tint || ONE); g.uniform4fv(u.flash, o.flash || ZERO); g.uniform1f(u.tri, o.tri || 1); g.uniform1f(u.fade, o.fade ?? 1);
    g.bindVertexArray(m.vao);
    for (const q of m.groups) { if (pass && !pass(q)) continue; this.setKind(o.kind ?? q.k, !(q.ds || o.ds)); const s = q.sc || o.scroll || Z2; g.uniform2f(u.scroll, (s[0] * this.time) % 1, (s[1] * this.time) % 1); if (this.kind === 3) g.uniform2f(u.scroll2, (this.time * .021) % 1, (this.time * -.017) % 1); g.uniform1f(u.wave, q.wv || 0); g.uniform1f(u.cut, q.cut || .5); g.drawElements(g.TRIANGLES, q.n, m.type, q.s * (m.type === g.UNSIGNED_INT ? 4 : 2)); this.draws++; }
  }
  // lote dinámico de cuadriláteros (partículas, calcomanías, estelas)
  quads(batch, kind, o = {}) { if (!batch.n) return; const g = this.g, u = this.u; g.bindVertexArray(this.dyn.v); g.bindBuffer(g.ARRAY_BUFFER, this.dyn.b); g.bufferSubData(g.ARRAY_BUFFER, 0, new Uint8Array(batch.buf, 0, batch.n * STRIDE)); g.uniformMatrix4fv(u.m, false, I4); g.uniform1i(u.skin, 0); g.uniform1i(u.lit, 0); g.uniform4fv(u.tint, o.tint || ONE); g.uniform4fv(u.flash, ZERO); g.uniform1f(u.fade, 1); g.uniform1f(u.wave, 0); g.uniform2f(u.scroll, 0, 0); g.uniform1f(u.cut, o.cut || .5); this.setKind(kind, false); g.drawElements(g.TRIANGLES, batch.n / 4 * 6, g.UNSIGNED_INT, 0); this.draws++; batch.n = 0; }
  end() {
    const g = this.g, e = this.env; g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.disable(g.POLYGON_OFFSET_FILL); this.cull = null; this.kind = -1;
    g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fb); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.fr); g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT, g.NEAREST); g.bindVertexArray(this.quad);
    let { p, u } = this.P.quant; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, this.fq); g.viewport(0, 0, this.w, this.h); g.bindTexture(g.TEXTURE_2D, this.tr); g.uniform2f(u.res, this.w, this.h); g.uniform1f(u.dith, this.dith); g.uniform4f(u.gr, e.sat, e.con, 0, 0); g.uniform3fv(u.tone, e.tone); g.drawArrays(g.TRIANGLES, 0, 3);
    ({ p, u } = this.P.fin); g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.W, this.H); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); const a = this.asp, vw = Math.min(this.W, Math.round(this.H * a)), vh = Math.min(this.H, Math.round(this.W / a)); g.viewport((this.W - vw) >> 1, (this.H - vh) >> 1, vw, vh); g.bindTexture(g.TEXTURE_2D, this.tq); g.uniform2f(u.res, this.w, this.h); g.uniform1f(u.sharp, Math.max(1, vh / this.h * this.sharp * .5)); g.uniform1f(u.vig, this.vig); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
export const I4 = m4.id(), ONE = [1, 1, 1, 1], ZERO = [0, 0, 0, 0], Z2 = [0, 0];

// Lote de vértices en el formato común
export class Batch {
  constructor(max = 16000) { this.buf = new ArrayBuffer(max * STRIDE); this.f = new Float32Array(this.buf); this.b = new Uint8Array(this.buf); this.s = new Int8Array(this.buf); this.max = max; this.n = 0; }
  v(p, u, v, c, a, layer, em = 0) { if (this.n >= this.max) return; const i = this.n * 8, j = this.n * STRIDE; this.f[i] = p[0]; this.f[i + 1] = p[1]; this.f[i + 2] = p[2]; this.s[j + 13] = 127; this.s[j + 12] = this.s[j + 14] = this.s[j + 15] = 0; this.f[i + 4] = u; this.f[i + 5] = v; const q = x => x < 0 ? 0 : x > 1 ? 255 : x * 255; this.b[j + 24] = q(c[0] * .5); this.b[j + 25] = q(c[1] * .5); this.b[j + 26] = q(c[2] * .5); this.b[j + 27] = q(a); this.b[j + 28] = layer; this.b[j + 29] = em * 255; this.b[j + 30] = this.b[j + 31] = 0; this.n++; }
  quad(a, b, c, d, col, al, layer, uv = [0, 0, 1, 1], em = 0) { this.v(a, uv[0], uv[3], col, al, layer, em); this.v(b, uv[2], uv[3], col, al, layer, em); this.v(c, uv[2], uv[1], col, al, layer, em); this.v(d, uv[0], uv[1], col, al, layer, em); }
}

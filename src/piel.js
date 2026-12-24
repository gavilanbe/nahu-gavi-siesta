// La piel de los protagonistas: pelo de verdad, por capas, y ojos con volumen.
// Pelo: la misma malla se vuelve a dibujar muchas veces, cada vez un poco más afuera, y de cada capa solo queda lo que mide cada hebra.
//   Las hebras se juntan en mechones, se tumban hacia donde caen y las mueve el aire. De lejos, menos capas.
// Ojos: el casquete se deforma (córnea y párpados abultan) y el iris queda hundido detrás: al girar la cabeza se nota.
import { HEAD, DEF, LUZ, NIEBLA } from './shaders.js'; import { clamp, lerp, damp, rng } from './math.js';
export const PIEL = 252;
const VIVA = `
uniform vec3 u_cam, u_sun, u_sunc, u_amb, u_ambg, u_rim, u_skyh, u_skyt; uniform float u_vivo, u_night, u_fade; uniform vec4 u_flash, u_canto; uniform int u_hd;
const vec3 LU=vec3(.30,.59,.11);
void trama(float fa, inout float al){ if(fa>=1.) return; vec2 g=mod(gl_FragCoord.xy,4.); float m=fract(dot(floor(g),vec2(.25,.0625))*5.+floor(mod(g.x+g.y,2.))*.5); if(m+.03>fa) discard; }
`;
export const PELV = HEAD + DEF + `
uniform mat4 u_vp; uniform vec4 u_tint, u_pel; uniform vec3 u_iner; // u_pel: [capas, cuánto se eriza, el más largo, mojado]
out vec2 v_uv; out vec3 v_c, v_w, v_n, v_t; out float v_h, v_l;
void main(){
  float h=(float(gl_InstanceID)+1.)/u_pel.x, L=a_pe.w*u_pel.z*u_pel.y, er=clamp(u_pel.y-1.,0.,1.); vec3 N=a_n.xyz, D=a_pe.xyz*(1.-.8*er)*(1.+.5*u_pel.w); float ca=min(length(D),1.);
  vec3 q=a_p+N*(L*(h-.42*ca*h*h)*(1.-.45*u_pel.w)-.002)+D*(L*h*h*.95), T=N*(1.-.84*ca*h)+D*(1.9*h); vec4 p; vec3 n, t;
  int i=int(a_m.y)*3, j=int(a_m.z)*3; float w=float(a_m.w)/255.; vec4 r0=mix(u_b[j],u_b[i],w), r1=mix(u_b[j+1],u_b[i+1],w), r2=mix(u_b[j+2],u_b[i+2],w), e=vec4(q,1.);
  p=vec4(dot(r0,e),dot(r1,e),dot(r2,e),1.); n=vec3(dot(r0.xyz,N),dot(r1.xyz,N),dot(r2.xyz,N)); t=vec3(dot(r0.xyz,T),dot(r1.xyz,T),dot(r2.xyz,T));
  vec4 W=u_m*p; v_n=mat3(u_m)*n; float az=sin(u_time*3.1+W.x*5.+W.y*4.)*.5+sin(u_time*1.9+W.z*6.)*.5; W.xyz+=(u_iner+vec3(az,0.,-az)*.030)*(L*h*h); v_w=W.xyz; v_t=mat3(u_m)*t; v_c=a_c.rgb*2.*u_tint.rgb; v_uv=a_uv; v_h=h; v_l=L; gl_Position=u_vp*W;
}`;
export const PELF = HEAD + `
in vec2 v_uv; in vec3 v_c, v_w, v_n, v_t; in float v_h, v_l; uniform sampler2D u_piel, u_heb; uniform vec4 u_pel; uniform vec2 u_pd; uniform sampler2DArray u_tex; out vec4 o;
` + VIVA + LUZ + NIEBLA + `
void main(){
  // el mechón: cada hebra se arrima al centro del suyo según sube
  vec2 q=v_uv*u_pd.x; vec4 g=texture(u_heb,q*u_pd.y); vec2 m=(g.ba*2.-1.)*(.03125/u_pd.y); float k=v_h*mix(.34,.80,u_pel.w), dq=k/(1.-k*.55); vec2 qr=q-m*dq, uv=v_uv-m*dq/u_pd.x;
  vec4 c4=texture(u_piel,uv); float me=max(c4.a-.25,0.)/.75; if(me<.02) discard; vec4 t=texture(u_heb,qr);
  float fw=length(fwidth(q))*32., al=me*mix(.58,1.,g.r), H=t.r*al, x=H-v_h, w=max(fwidth(H),.03), a=clamp(x/w*.8+.6,0.,1.), lejos=smoothstep(.30,1.0,fw), so=1.-smoothstep(.10,.96,v_h/max(al,.05)); a=mix(a,so,lejos); if(a<.06) discard;
  vec3 V=u_cam-v_w; float d=length(V); V/=max(d,1e-4); vec3 N=normalize(v_n), T=normalize(v_t); float up=clamp(v_h/max(al*mix(t.r,.62,lejos),.08),0.,1.); vec3 Nb=normalize(N+T*.35*up);
  float ndl=dot(Nb,u_sun), wr=max(ndl*.66+.34,0.), sh=1.; vec3 a0=(u_lv[0]*vec4(v_w+N*.02,1.)).xyz*.5+.5; vec2 z0=abs(a0.xy-.5); if(u_sh>0.){ float s0=sombra1(v_w+u_sun*1.1,1.), s1=max(z0.x,z0.y)<.48?texture(u_smap,vec4(a0.xy,0.,min(a0.z-.0006,1.))):sombra1(v_w+N*.05,1.); sh=mix(s0,mix(1.,s1,u_sh),smoothstep(-.10,.22,ndl)); }
  vec2 pe=persiana(v_w); sh*=pe.x; float h=Nb.y*.5+.5, fr=1.-max(dot(N,V),0.); vec3 A=mix(u_ambg,u_amb,h)*mix(vec3(1.),PENUMBRA*1.12,pe.y), S=u_sunc*wr*sh;
  vec3 li=A+S+u_rim*pow(fr,3.)*(.4+.6*h); if(u_canto.w>0.) li+=u_canto.rgb*(u_canto.w*smoothstep(.45,.95,fr)+.10*u_canto.w); li=li*(1.+.26*u_vivo)+vec3(1.02,.94,.88)*(u_vivo*.44*smoothstep(.48,.96,fr)*(.45+.55*h));
  li+=A*.16*max(dot(Nb,V),0.)+(A*.36+S*.62)*pow(fr,2.2)*.8*up; li+=u_sunc*(sh*pow(max(dot(-V,u_sun),0.),2.)*pow(fr,1.6)*1.5*up); // a contraluz, el borde se enciende
  float hondo=mix(.56,1.,pow(up,.8)); vec3 alb=c4.rgb*v_c*(mix(vec3(hondo*.94,hondo*.90,hondo*.92),vec3(1.05),up*up)*(1.+(t.g-.5)*.20*(1.-lejos))*mix(.84,1.03,g.r)); alb=mix(alb,alb*(alb*.9+.28)*1.12,u_pel.w);
  vec3 c=alb*li, Hv=normalize(u_sun+V); float th=dot(T,Hv), es=sqrt(max(0.,1.-th*th)); c+=(u_sunc*sh*max(ndl*.8+.2,0.)*(pow(es,mix(34.,210.,u_pel.w))*mix(.10,.62,u_pel.w)*mix(1.,smoothstep(.45,.95,g.r),u_pel.w)))*up*mix(vec3(1.),c4.rgb*1.4,.6);
  c=mix(c,c*vec3(.30,.38,.78),u_night); if(u_lan[2].w>0.) c+=alb*linterna(v_w,Nb,.34); trama(u_fade,a);
  c=mix(c,u_flash.rgb,u_flash.a); c=niebla(c,v_w,d,false); if(!(dot(c,c)<1e6)) c=vec3(.5); o=vec4(clamp(c,0.,6.),a);
}`;

// ---- ojos
const PARPADO = `
uniform vec4 u_oj[2], u_pa[2], u_om, u_og; // u_oj: mirada x, y, pupila, iris · u_pa: párpado de arriba, de abajo, ladeo, cerrado · u_om: curva al cerrar, mareo, venas, giro · u_og: iris, pupila, convergencia, rendija
void bordes(vec2 q, float m, vec4 P, out float U, out float B){ float x=q.x, x2=x*x, l=P.x; U=1.-2.*l+.45*smoothstep(.5,1.,l)+.13*(1.-.5*l)*(1.-x2)+P.z*m*.34*x; B=-1.14+1.06*P.y+.19*(1.-x2); B=max(B,mix(-1.3,-.62+.10*(1.-x2),smoothstep(.55,1.,l)));
  float s0=-.50+.12*x2, sh=.20-.70*x2, ss=-.36+.34*x2, s=u_om.x>0.?mix(s0,sh,u_om.x):mix(s0,ss,-u_om.x); U=mix(U,s,P.w); B=mix(B,s,P.w); }
vec2 centro(float m, vec4 J){ return vec2(J.x*.40-m*u_og.z/16.,J.y*.34-.03); }
float bulto(vec2 q, float m, vec4 J, vec4 P){ float U,B; bordes(q,m,P,U,B); vec2 e=(q-centro(m,J))/(u_og.x*J.w*vec2(1.,.9)); float co=.0105*exp(-dot(e,e)*1.15), a=q.y-U, b=B-q.y, r=length(q), or=1.-smoothstep(.80,1.,r);
  float up=smoothstep(-.012,.055,a)*(.0125+.0040*smoothstep(.0,.30,a)-.0050*smoothstep(.34,.95,a)), dn=smoothstep(-.012,.05,b)*.0085; return (co+up+dn)*or; }
`;
export const OJOV = HEAD + DEF + PARPADO + `
uniform mat4 u_vp; uniform vec4 u_tint; out vec2 v_q; out vec3 v_c, v_w, v_n, v_x, v_y; flat out float v_s;
void main(){ float s=step(.75,a_c.a); vec2 q=vec2((a_uv.x-s*.5)*4.-1.,1.-a_uv.y*2.); float m=s*2.-1.; vec4 J=s<.5?u_oj[0]:u_oj[1], P=s<.5?u_pa[0]:u_pa[1];
  vec3 N=a_n.xyz; vec4 e=vec4(a_p+N*bulto(q,m,J,P),1.); int i=int(a_m.y)*3; vec4 r0=u_b[i], r1=u_b[i+1], r2=u_b[i+2]; vec4 W=u_m*vec4(dot(r0,e),dot(r1,e),dot(r2,e),1.); mat3 R=mat3(u_m);
  v_n=R*vec3(dot(r0.xyz,N),dot(r1.xyz,N),dot(r2.xyz,N)); v_x=R*vec3(r0.x,r1.x,r2.x); v_y=R*vec3(r0.y,r1.y,r2.y); v_w=W.xyz; v_q=q; v_s=s; v_c=a_c.rgb*2.*u_tint.rgb; gl_Position=u_vp*W; }`;
export const OJOF = HEAD + PARPADO + `
in vec2 v_q; in vec3 v_c, v_w, v_n, v_x, v_y; flat in float v_s; uniform vec3 u_oc[6], u_vr, u_vu; uniform vec2 u_ot; uniform sampler2D u_heb; uniform sampler2DArray u_tex; uniform float u_time; out vec4 o; // u_oc: párpado, borde, blanco, iris claro, iris oscuro, pupila
` + VIVA + LUZ + NIEBLA + `
float raya(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return length(p-a-d*t)-mix(r0,r1,t); }
void main(){
  vec2 q=v_q; float m=v_s*2.-1.; vec4 J=v_s<.5?u_oj[0]:u_oj[1], P=v_s<.5?u_pa[0]:u_pa[1]; const float e=.014; float h0=bulto(q,m,J,P), hx=bulto(q+vec2(e,0.),m,J,P)-bulto(q-vec2(e,0.),m,J,P), hy=bulto(q+vec2(0.,e),m,J,P)-bulto(q-vec2(0.,e),m,J,P);
  vec3 N=normalize(v_n), X=normalize(v_x-N*dot(v_x,N)), Y=normalize(v_y-N*dot(v_y,N)-X*dot(v_y,X)), Nb=normalize(N-X*(hx/(2.*e*u_ot.x))-Y*(hy/(2.*e*u_ot.y))), V=u_cam-v_w; float d=length(V); V/=max(d,1e-4);
  float U,B; bordes(q,m,P,U,B); float w=max(fwidth(q.y),.004), rq=length(q), pU=smoothstep(-w,w,q.y-U), pB=smoothstep(-w,w,B-q.y), par=max(pU,pB);
  // globo: blanco, iris hundido y pupila
  vec2 g=centro(m,J), k=u_og.x*J.w*vec2(1.,.9); vec3 vt=vec3(dot(V,X),dot(V,Y),max(dot(V,N),.34)); vec2 z=(q-g)/k; float r1=length(z); z-=vt.xy/vt.z*vec2(1.,.75)*.24*max(0.,1.-.55*r1*r1); float r=length(z), an=atan(z.y,z.x), wi=max(fwidth(r1),.01);
  vec3 bl=u_oc[2]*mix(vec3(.74,.72,.90),vec3(1.),smoothstep(.95,-.15,q.y)); bl=mix(bl,vec3(1.,.70,.66),(smoothstep(.55,1.02,abs(q.x))*.45+smoothstep(-.55,-1.02,q.y)*.30));
  if(u_om.z>0.){ float n=texture(u_tex,vec3(q*vec2(.55,.16)+vec2(v_s*.37,.1),RUIDO)).r+texture(u_tex,vec3(q*vec2(1.3,.4),RUIDO)).g*.4; bl=mix(bl,vec3(.93,.36,.34),smoothstep(.030,.0,abs(n-.70))*smoothstep(.45,.98,rq)*u_om.z); }
  float fi=texture(u_tex,vec3(an*.95,r*.10+v_s*.3,RUIDO)).r*.6+texture(u_tex,vec3(an*2.86,r*.22,RUIDO)).g*.4; vec3 ir=mix(u_oc[3],u_oc[4],smoothstep(.30,1.02,r+(fi-.5)*.5)); ir*=.74+.56*fi; ir*=mix(1.12,.56,smoothstep(-.55,.95,z.y)); ir+=u_oc[3]*(.62*smoothstep(.10,-.95,z.y)*smoothstep(1.,.55,r)*smoothstep(.25,.7,r)); // la luz entra por arriba y se queda abajo
  ir=mix(ir,u_oc[1]*.55,smoothstep(.80,1.03,r)); float pr=u_og.y/u_og.x*J.z, rp=length(z*vec2(1./max(u_og.w,.05),1.)); ir=mix(ir,u_oc[3]*1.18,smoothstep(.10,.0,abs(rp-pr-.05))*.30); ir=mix(ir,u_oc[5],smoothstep(.035+wi,-.02-wi,rp-pr));
  vec3 ojo=mix(bl,ir,smoothstep(1.+wi,1.-wi,r1)*(1.-u_om.y)); if(u_om.y>0.){ float ra=length((q-g*.4)*vec2(1.,.92)), es=ra*3.1-atan((q.y-g.y*.4)*.92,(q.x-g.x*.4)*m)/6.2832+u_om.w, f=abs(fract(es)-.5)*2.; ojo=mix(ojo,u_oc[1]*.7,smoothstep(.46,.58,f)*smoothstep(1.,.88,ra)*u_om.y); }
  float som=mix(.42,1.,smoothstep(0.,.40,U-q.y))*mix(.72,1.,smoothstep(0.,.13,q.y-B))*mix(.50,1.,smoothstep(1.02,.80,rq));
  // párpados: piel con su canto, el pliegue y la línea de las pestañas
  float a=mix(B-q.y,q.y-U,step(B,q.y)), fu=m*q.x, gr=.075+.040*smoothstep(-.6,.9,fu); vec4 hb=texture(u_heb,vec2(q.x*1.15+q.y*.16*m,q.y*.42)); vec3 pi=u_oc[0]*(.95+.09*hb.g)*mix(1.04,.82,smoothstep(.20,.95,a)); float yc=.70-.34*q.x*q.x, pl=smoothstep(.10,.30,yc-U)*step(B,q.y); pi*=1.-.42*pl*smoothstep(.075,.0,abs(q.y-yc)); pi*=1.+.12*pl*smoothstep(.10,.0,abs(q.y-yc+.13));
  if(q.y<B) pi=mix(pi,pi*vec3(.92,.70,.82),.55); float li0=q.y<B?gr*.55:gr; vec3 ln=u_oc[1]; pi=mix(ln,pi,smoothstep(li0-w,li0+w+.02,a)); pi+=ln*.35*smoothstep(.03,.0,abs(a-li0*.35));
  if(P.w>.3){ float ps=9.; for(int i=0;i<4;i++){ float t=-.42+float(i)*.36, x0=t*m, s0=U-.0; vec2 A=vec2(x0,s0-.02+(u_om.x>0.?-.0:0.)); ps=min(ps,raya(q,A,A+vec2(m*(.05+.09*t),-.17-.05*t),.030,.006)); } pi=mix(pi,ln,smoothstep(w,-w,ps)*step(q.y,U+.02)*smoothstep(.3,.8,P.w)*step(u_om.x,.2)); }
  pi*=mix(.45,1.,smoothstep(1.03,.86,rq)); vec3 alb=mix(ojo*som,pi,par)*v_c;
  float ndl=dot(Nb,u_sun), wr=max(ndl*.66+.34,0.), sh=1.; if(u_sh>0.){ float s0=sombra1(v_w+u_sun*1.1,1.); sh=mix(s0,sombra(v_w,N,1.),smoothstep(-.02,.22,ndl)); } vec2 pe=persiana(v_w); sh*=pe.x; float h=Nb.y*.5+.5, NV=max(dot(Nb,V),0.), fr=1.-NV; vec3 A=mix(u_ambg,u_amb,h)*mix(vec3(1.),PENUMBRA*1.12,pe.y), S=u_sunc*wr*sh, li=A+S+u_rim*pow(fr,3.)*(.4+.6*h); if(u_canto.w>0.) li+=u_canto.rgb*(u_canto.w*smoothstep(.45,.95,fr)+.10*u_canto.w)*par; li=li*(1.+.26*u_vivo); li=mix(max(li,vec3(.52)*(.6+.4*sh)),li,par);
  vec3 c=alb*li; if(par<1.){ vec3 R=reflect(-V,Nb); float mo=(1.-par)*mix(.35,1.,smoothstep(0.,.10,U-q.y)); vec2 v=vec2(dot(R,u_vr),dot(R,u_vu)); float yv=.50+min(0.,U-.60)*1.25, b1=smoothstep(.07,-.03,max(abs(v.x+.36)-.150,abs(v.y-yv)-.165)), b2=smoothstep(.11,.03,length(v-vec2(.42,-.40))); vec3 lz=mix(vec3(1.),u_sunc/max(max(u_sunc.r,u_sunc.g),max(u_sunc.b,.01)),.3)*mix(1.,.62,u_night);
    c=mix(c,lz*1.30,b1*mo*.96); c+=lz*b2*mo*.38; vec3 am=mix(u_ambg,mix(u_skyh,u_skyt,.4),smoothstep(-.25,.45,R.y)); c+=am*(.035+.40*pow(fr,4.))*mo; c+=u_sunc*sh*pow(max(dot(Nb,normalize(u_sun+V)),0.),320.)*1.6*mo; c+=lz*.40*mo*smoothstep(.045,.0,abs(q.y-B-.030))*smoothstep(.95,.5,abs(q.x)); } // ventana, reflejo del suelo, cielo y la raya de agua del párpado de abajo
  c=mix(c,c*vec3(.30,.38,.78),u_night*mix(.80,1.,par)); if(u_lan[2].w>0.) c+=alb*linterna(v_w,Nb,.30); float al=1.; trama(u_fade,al); c=mix(c,u_flash.rgb,u_flash.a); c=niebla(c,v_w,d,false); if(!(dot(c,c)<1e6)) c=vec3(.5); o=vec4(clamp(c,0.,6.),1.);
}`;
// junta en una textura el color y el cuarto canal, que viajan en dos imágenes
export const JUNTA = HEAD + `in vec2 v; uniform sampler2D u_t, u_d; out vec4 o; void main(){ o=vec4(texture(u_t,v).rgb,texture(u_d,v).r); }`;

// las hebras: una loseta de 32×32. r: lo alta que es cada una hacia su centro; g: su número; ba: hacia dónde queda el centro
function hebras(n = 32, T = 256) {
  const r = rng(77), C = Array.from({ length: n * n }, (_, i) => [(i % n) + .5 + (r() - .5) * .78, Math.floor(i / n) + .5 + (r() - .5) * .78, .52 + .48 * r(), r()]), d = new Uint8Array(T * T * 4), k = n / T;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const px = (x + .5) * k, py = (y + .5) * k, cx = Math.floor(px), cy = Math.floor(py); let b = 9, q = null, dx = 0, dy = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = C[((cy + j + n) % n) * n + (cx + i + n) % n], ex = c[0] + (cx + i < 0 ? -n : cx + i >= n ? n : 0) - px, ey = c[1] + (cy + j < 0 ? -n : cy + j >= n ? n : 0) - py, l = ex * ex + ey * ey; if (l < b) { b = l; q = c; dx = ex; dy = ey; } } const l = Math.sqrt(b), o = (y * T + x) * 4; d[o] = 255 * clamp(q[2] * clamp(1.16 - l * 1.18) + .16); d[o + 1] = 255 * q[3]; d[o + 2] = 127.5 + 127.5 * clamp(dx, -1, 1); d[o + 3] = 127.5 + 127.5 * clamp(dy, -1, 1); } return d;
}
const COMUN = ['sun', 'sunc', 'amb', 'ambg', 'rim'], Z4 = [0, 0, 0, 0], U4 = [1, 1, 1, 1], Z3 = [0, 0, 0];
export class Pieles {
  constructor(gl) {
    this.gl = gl; const g = gl.g; this.H = {}; const t = this.heb = g.createTexture(); g.activeTexture(g.TEXTURE14); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 9, g.RGBA8, 256, 256); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 256, 256, g.RGBA, g.UNSIGNED_BYTE, hebras()); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (gl.aniso) g.texParameterf(g.TEXTURE_2D, gl.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const u = this.gris = g.createTexture(); g.activeTexture(g.TEXTURE13); g.bindTexture(g.TEXTURE_2D, u); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([200, 190, 180, 0])); g.activeTexture(g.TEXTURE0);
  }
  // hojas: {nombre: [color, cuarto canal]}
  carga(hojas) {
    const gl = this.gl, g = gl.g; for (const [k, [a, b]] of Object.entries(hojas)) { const S = a.width, sube = (i, u) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE5 + u); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, i); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; }, A = sube(a, 0), B = sube(b, 1);
      const t = g.createTexture(); g.activeTexture(g.TEXTURE13); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1 + Math.floor(Math.log2(S)), g.RGBA8, S, S); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.bindTexture(g.TEXTURE_2D, null);
      const { p, u } = gl.P.junta; g.useProgram(p); g.uniform1i(u.t, 5); g.uniform1i(u.d, 6); g.viewport(0, 0, S, S); for (const c of [g.DEPTH_TEST, g.BLEND, g.CULL_FACE, g.SCISSOR_TEST, g.SAMPLE_ALPHA_TO_COVERAGE]) g.disable(c); g.bindVertexArray(gl.quad); g.drawArrays(g.TRIANGLES, 0, 3); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.deleteTexture(A); g.deleteTexture(B);
      g.activeTexture(g.TEXTURE13); g.bindTexture(g.TEXTURE_2D, t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (gl.aniso) g.texParameterf(g.TEXTURE_2D, gl.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); this.H[k] = t; } g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, gl.arr);
  }
  pon(m) { const g = this.gl.g; g.activeTexture(g.TEXTURE13); g.bindTexture(g.TEXTURE_2D, m && this.H[m.hoja] || this.gris); g.activeTexture(g.TEXTURE14); g.bindTexture(g.TEXTURE_2D, this.heb); g.activeTexture(g.TEXTURE0); }
  // píxeles por metro donde está este personaje
  px(mat) { const gl = this.gl, V = gl.vpw, M = mat, x = M[12] + M[4] * .8, y = M[13] + M[5] * .8, z = M[14] + M[6] * .8, w = Math.abs(V[3] * x + V[7] * y + V[11] * z + V[15]) || 1; return Math.hypot(V[1], V[5], V[9]) * Math.hypot(M[0], M[1], M[2]) * (gl.fase === 3 ? gl.hu : gl.h) * .5 / w; }
  // cuántas capas de pelo hacen falta desde aquí (0: ni se nota)
  capas(m, mat) { const gl = this.gl; if (!gl.hd || !m.pelo || !this.H[m.hoja]) return 0; const l = m.pelo * this.px(mat); return l < 1.2 ? 0 : clamp(Math.round(4 + l * .62), 5, 26); }
  comun(P, mat, o) { const gl = this.gl, g = gl.g, e = gl.env, { p, u } = P, fuera = e.fog[2] === 0 || gl.fase === 3; g.useProgram(p); g.uniformMatrix4fv(u.vp, false, gl.vpw); g.uniform3fv(u.cam, gl.ojo); for (const k of COMUN) g.uniform3fv(u[k], e[k]); if (u.skyh) { g.uniform3fv(u.skyh, e.hor); g.uniform3fv(u.skyt, e.mid); } g.uniform1f(u.vivo, fuera ? 0 : e.vivo || 0); g.uniform1f(u.night, e.night); g.uniform1f(u.fade, (o.fade ?? 1) * gl.velo); g.uniform4fv(u.flash, o.flash || Z4); g.uniform4fv(u.canto, o.canto || Z4); g.uniform4fv(u.tint, o.tint || U4); g.uniformMatrix4fv(u.m, false, mat); g.uniform4fv(u.b, o.bones); gl.neblina(u, fuera); gl.luz(u, fuera); gl.comunes(u); return u; }
  vuelve() { const gl = this.gl; gl.g.useProgram(gl.P.world.p); gl.kind = -1; gl.cull = null; gl.setKind(0); }
  pelo(m, mat, o, n, pass) { const gl = this.gl, g = gl.g, u = this.comun(gl.P.pelo, mat, o), q = o.pelo || {}; g.uniform4f(u.pel, n, q.eriza ?? 1, m.pelo, q.moja || 0); g.uniform3fv(u.iner, q.iner || Z3); g.uniform2f(u.pd, m.pd, .19); g.disable(g.BLEND); g.depthMask(true); g.enable(g.CULL_FACE); g.disable(g.POLYGON_OFFSET_FILL); g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); g.bindVertexArray(m.vao); for (const k of m.groups) if (k.pelo && (!pass || pass(k))) { g.drawElementsInstanced(g.TRIANGLES, k.n, m.type, k.s * (m.type === g.UNSIGNED_INT ? 4 : 2), n); gl.draws++; } this.vuelve(); }
  ojos(m, mat, o, pass) { const gl = this.gl, g = gl.g, J = m.ojo, u = this.comun(gl.P.ojo, mat, o), V = gl.view; J.sube(g, u); g.uniform3f(u.vr, V[0], V[4], V[8]); g.uniform3f(u.vu, V[1], V[5], V[9]); g.disable(g.BLEND); g.depthMask(true); g.enable(g.CULL_FACE); g.disable(g.POLYGON_OFFSET_FILL); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.bindVertexArray(m.vao); for (const k of m.groups) if (k.ojo && (!pass || pass(k))) { g.drawElements(g.TRIANGLES, k.n, m.type, k.s * (m.type === g.UNSIGNED_INT ? 4 : 2)); gl.draws++; } this.vuelve(); }
}

// Los ojos de alguien: guarda lo que hacen y pasa de un gesto a otro sin saltos. Se maneja igual que los pintados (eyes.js)
const cr = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), osc = (c, k) => c.map(v => v * k);
export class Ojo {
  constructor(gl, m, o = {}) { this.m = m; m.ojo = this; this.o = o = { skin: '#f0a63a', white: '#fffef6', iris: '#5aa02c', iris2: null, pupil: '#140c14', line: '#3a1a10', irisR: .62, pupilR: .4, conv: 1.9, slit: 1, medida: [.107, .150], venas: 0, ...o }; const I = cr(o.iris); this.C = new Float32Array([...cr(o.skin), ...cr(o.line), ...cr(o.white), ...I, ...(o.iris2 ? cr(o.iris2) : osc(I, .42)), ...cr(o.pupil)]); this.J = new Float32Array(8); this.P = new Float32Array(8); this.c = this.k = this.d = 0; this.pu = 1; this.g = 0; this.set({}); }
  set({ lx = 0, ly = 0, lid = 0, lid2 = lid, low = 0, ang = 0, mood = '', big = 1, pup = 1, low2 = low, conv = 0 }, dt = 0) { this.cv = conv * 2.6;
    const ce = mood === 'happy' || mood === 'shut' || mood === 'sleep' ? 1 : 0, K = mood === 'happy' ? 1 : ce ? -1 : this.c > .05 ? this.k : 0, f = v => dt > 0 ? 1 - Math.exp(-v * dt) : 1; this.c += (ce - this.c) * f(ce ? 34 : 26); this.k += (K - this.k) * (ce && this.c < .25 ? 1 : f(20)); if (!ce && this.c < .05) this.k = 0; this.d += ((mood === 'dizzy' ? 1 : 0) - this.d) * f(22); this.pu += ((mood === 'tiny' ? .42 : 1) * pup - this.pu) * f(mood === 'tiny' ? 40 : 7); this.g = (this.g + dt * 1.5) % 1;
    for (let s = 0; s < 2; s++) { const l = s ? lid2 : lid, J = this.J, P = this.P, i = s * 4; J[i] = lx; J[i + 1] = ly; J[i + 2] = this.pu; J[i + 3] = big; P[i] = l; P[i + 1] = s ? low2 : low; P[i + 2] = ang; P[i + 3] = this.c; }
  }
  sube(g, u) { const o = this.o; g.uniform4fv(u.oj, this.J); g.uniform4fv(u.pa, this.P); g.uniform4f(u.om, this.k, this.d, o.venas, this.g); g.uniform4f(u.og, o.irisR, o.pupilR, o.conv + (this.cv || 0), o.slit); g.uniform3fv(u.oc, this.C); g.uniform2f(u.ot, o.medida[0], o.medida[1]); }
}

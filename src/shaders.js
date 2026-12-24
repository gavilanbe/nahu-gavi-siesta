// Sombreadores. Dos acabados con los mismos datos: «alta» (luz por píxel, sombras del sol, relieve, agua con fondo)
// y «retro» (textura de 64 con filtro de tres puntos, luz horneada y nada más), que elige el jugador en Opciones.
export const MAXB = 64;
// Junto con los huesos y el resto de parámetros cabe en los 256 vectores de WebGL2.
export const MAX_SERIE = 8;
export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow; precision highp sampler2DArrayShadow;
`;
// ---- deformaciones compartidas por el dibujo y por el mapa de sombras: huesos, viento, empujones y oleaje
export const DEF = `
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_n; layout(location=2) in vec2 a_uv; layout(location=3) in vec4 a_c; layout(location=4) in uvec4 a_m;
layout(location=6) in vec4 a_pe; uniform float u_eri; // a_pe: hacia dónde cae el pelo y cuánto mide; en las plumas, hacia dónde se levantan
#ifdef SERIE
uniform mat4 u_m[${MAX_SERIE}];
#else
uniform mat4 u_m;
#endif
uniform vec4 u_b[${MAXB * 3}]; uniform int u_skin; uniform float u_time, u_wave; uniform vec4 u_push[4]; uniform vec4 u_gust;
vec3 empuja(vec3 q, float s){ // lo blando se aparta de quien pasa y de las ondas de los golpes
  for(int i=0;i<4;i++){ vec4 k=u_push[i]; if(k.w<=0.) continue; vec2 d=q.xz-k.xz; float l=length(d); float f=smoothstep(k.w,0.,l)*smoothstep(1.6,.2,abs(q.y-k.y-.3)); q.xz+=d/(l+.05)*f*s; q.y-=f*s*.55; }
  if(u_gust.w>0.){ vec2 d=q.xz-u_gust.xy; float l=length(d), f=exp(-pow((l-u_gust.z)*1.1,2.))*u_gust.w; q.xz+=d/(l+.1)*f*s; q.y-=f*s*.4; }
  return q; }
vec2 viento(vec2 q){ float t=u_time*1.7+q.x*.35+q.y*.28; return vec2(sin(t)+sin(t*2.3+1.)*.4,cos(t*.8)*.6); }
uniform vec2 u_cara; float capa(){ return a_m.x==250u?u_cara.x:a_m.x==251u?u_cara.y:float(a_m.x); } // los ojos y la boca, en el hueco que tenga cada cual
void deforma(out vec4 p, out vec3 n, out float tri, out float em){
  p=vec4(a_p+a_pe.xyz*(a_pe.w*u_eri),1.); n=a_n.xyz; em=0.; tri=0.;
  if(u_skin==1){
    int i=int(a_m.y)*3, j=int(a_m.z)*3; float w=float(a_m.w)/255.;
    vec4 r0=mix(u_b[j],u_b[i],w), r1=mix(u_b[j+1],u_b[i+1],w), r2=mix(u_b[j+2],u_b[i+2],w);
    p=vec4(dot(r0,p),dot(r1,p),dot(r2,p),1.); n=vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));
    tri=a_n.w>.5?1.:0.; em=a_n.w<-.5?1.:0.;
  } else { em=float(a_m.y)/255.; if(a_m.z>0u) tri=1.+float(a_m.z)/32.; float s=max(a_n.w,0.); if(s>0.){ p.xz+=viento(a_p.xz)*s*.5; p.xyz=empuja(p.xyz,s*3.4); } }
  if(u_wave>0.) p.y+=(sin(u_time*1.3+a_p.x*.35)+sin(u_time*1.05+a_p.z*.41+a_p.x*.12))*u_wave;
}`;
// ---- mapa de sombras: solo profundidad
export const SHV = HEAD + "#define SERIE\n" + DEF + `
uniform mat4 u_lvp; out vec2 v_uv; flat out float v_l; out float v_a;
void main(){ vec4 p; vec3 n; float t,e; deforma(p,n,t,e); gl_Position=u_lvp*(u_m[gl_InstanceID]*p); gl_Position.z=max(gl_Position.z,-gl_Position.w); v_uv=a_uv; v_l=capa(); v_a=a_c.a; }`;
export const SHF = HEAD + `
in vec2 v_uv; flat in float v_l; in float v_a; uniform sampler2DArray u_tex; uniform float u_cut;
void main(){ if(u_cut>0.&&texture(u_tex,vec3(v_uv,v_l)).a*min(v_a*4.,1.)<u_cut) discard; }`;

// ---- lectura del mapa de sombras: dos cascadas y filtro de tienda de 5×5
export const LUZ = `
uniform sampler2DArrayShadow u_smap; uniform mat4 u_lv[2]; uniform vec3 u_ltx; uniform float u_sh; // u_ltx: tamaño del texel en metros (cerca, lejos) y lado del mapa
float pcf(vec3 s, float L){
  float S=u_ltx.z; vec2 uv=s.xy*S, b=floor(uv+.5); float x=uv.x+.5-b.x, y=uv.y+.5-b.y; b=(b-.5)/S; float e=1./S;
  vec3 uw=vec3(4.-3.*x,7.,1.+3.*x), vw=vec3(4.-3.*y,7.,1.+3.*y);
  vec3 u=vec3((3.-2.*x)/uw.x-2.,(3.+x)/uw.y,x/uw.z+2.)*e, v=vec3((3.-2.*y)/vw.x-2.,(3.+y)/vw.y,y/vw.z+2.)*e; float r=0.;
  r+=uw.x*vw.x*texture(u_smap,vec4(b+vec2(u.x,v.x),L,s.z)); r+=uw.y*vw.x*texture(u_smap,vec4(b+vec2(u.y,v.x),L,s.z)); r+=uw.z*vw.x*texture(u_smap,vec4(b+vec2(u.z,v.x),L,s.z));
  r+=uw.x*vw.y*texture(u_smap,vec4(b+vec2(u.x,v.y),L,s.z)); r+=uw.y*vw.y*texture(u_smap,vec4(b+vec2(u.y,v.y),L,s.z)); r+=uw.z*vw.y*texture(u_smap,vec4(b+vec2(u.z,v.y),L,s.z));
  r+=uw.x*vw.z*texture(u_smap,vec4(b+vec2(u.x,v.z),L,s.z)); r+=uw.y*vw.z*texture(u_smap,vec4(b+vec2(u.y,v.z),L,s.z)); r+=uw.z*vw.z*texture(u_smap,vec4(b+vec2(u.z,v.z),L,s.z));
  return r/144.;
}
// 1 al sol, 0 a la sombra. far: visibilidad horneada, para lo que cae fuera del mapa
float sombra(vec3 P, vec3 N, float far){
  if(u_sh<=0.) return far;
  vec3 a=(u_lv[0]*vec4(P+N*u_ltx.x*2.2,1.)).xyz*.5+.5; vec2 d=abs(a.xy-.5); float k=max(d.x,d.y);
  float w0=1.-smoothstep(.44,.49,k), r=far; if(w0<1.){
    vec3 b=(u_lv[1]*vec4(P+N*u_ltx.y*1.6,1.)).xyz*.5+.5; vec2 q=abs(b.xy-.5); float w1=1.-smoothstep(.42,.49,max(q.x,q.y)); if(w1>0.) r=mix(far,pcf(vec3(b.xy,min(b.z-.0004,1.)),1.),w1); }
  if(w0>0.) r=mix(r,pcf(vec3(a.xy,min(a.z-.0002,1.)),0.),w0);
  return mix(far,r,u_sh);
}
// la persiana de la siesta: de su borde para allá, sombra malva y el sol en rendijas. Da (lo que pasa de sol, cuánta sombra hay)
uniform vec4 u_per; uniform vec3 u_pex, u_pey;
vec2 persiana(vec3 P){ if(u_per.y<=0.) return vec2(1.,0.); vec2 q=vec2(dot(P,u_pex)-u_per.z,dot(P,u_pey)-u_per.w), f=q*vec2(1.55,2.05); float b=smoothstep(-.07,.07,q.y-u_per.x)*u_per.y, w=max(fwidth(f.x),fwidth(f.y)); f.x+=mod(floor(f.y),2.)*.5; vec2 c=abs(fract(f)-.5); float s=.07+w*.6, r=smoothstep(.37+s,.37-s,c.x)*smoothstep(.21+s,.21-s,c.y); r=mix(r,.31,smoothstep(.35,1.1,w)); return vec2(mix(1.,r*1.12,b),b); }
// una linterna: [sitio, coseno de fuera] [hacia dónde, coseno de dentro] [color, alcance] y [lo alumbrado, cuánto devuelve]
uniform vec4 u_lan[4];
vec3 linterna(vec3 P, vec3 N, float suave){ if(u_lan[2].w<=0.) return vec3(0.); vec3 T=u_lan[0].xyz-P; float l=length(T); T/=max(l,1e-3); float c=dot(-T,u_lan[1].xyz), b=1.-u_lan[1].w, x=(1.-c)/max(b,1e-4), k=smoothstep(u_lan[0].w,mix(u_lan[0].w,u_lan[1].w,.8),c); k*=.62+.38*exp(-x*x*3.)+.30*exp(-pow((x-.92)*7.,2.));
  vec3 q=u_lan[3].xyz-P; float m=length(q); q/=max(m,1e-3); return u_lan[2].rgb*(k*(max(dot(N,T),0.)*(1.-suave)+suave)/(1.+pow(l/u_lan[2].w,2.))+u_lan[3].w*(dot(N,q)*.5+.5)/(1.+m*m*2.6)*vec3(1.,.86,.72)); }
const vec3 PENUMBRA=vec3(.66,.59,.78);
float sombra1(vec3 P, float far){ if(u_sh<=0.) return far; vec3 b=(u_lv[1]*vec4(P,1.)).xyz*.5+.5; vec2 q=abs(b.xy-.5); return max(q.x,q.y)>.49?far:mix(far,texture(u_smap,vec4(b.xy,1.,min(b.z-.0012,1.))),u_sh); }`;
export const NIEBLA = `
uniform vec3 u_fogc, u_fogs, u_lejc; uniform vec4 u_fog, u_mas, u_bru; // u_mas: centro y radio del nivel, y cuánto espesa fuera · u_bru: bruma baja [de, a, desde, hasta]
vec3 niebla(vec3 c, vec3 P, float d, bool suma){
  vec3 V=(P-u_cam)/max(d,.001); float d1=d, g=0.; // más allá del borde del nivel el aire espesa más despacio y tira a azul
  if(u_mas.z>0.){ vec2 e=u_cam.xz-u_mas.xy; float a=max(dot(V.xz,V.xz),1e-5), b=dot(e,V.xz), q=b*b-a*(dot(e,e)-u_mas.z*u_mas.z), ds=q>0.?max((-b+sqrt(q))/a,0.):0.; d1=min(d,ds); g=1.-exp(-max(d-ds,0.)*u_mas.w); }
  float f=clamp((d1-u_fog.x)*u_fog.y,0.,1.); f=f*f*(3.-2.*f)*u_fog.z; if(suma) return c*(1.-f); float s=pow(max(dot(V,u_sun),0.),5.); vec3 k=mix(u_fogc,u_fogs,s*u_fog.w);
  if(u_mas.z>0.){ vec3 z=mix(u_lejc,u_fogs,s*.45); k=mix(k,z,smoothstep(0.,.45,g)); f=1.-(1.-f)*(1.-g); c=mix(c,k,f); float r=distance(P.xz,u_mas.xy); return mix(c,mix(z,u_fogc,.35)*1.04,smoothstep(u_bru.y,u_bru.x,P.y)*smoothstep(u_bru.z,u_bru.w,r)*.92); }
  return mix(c,k,f); }`;

export const VS = HEAD + "#define SERIE\n" + DEF + `
layout(location=5) in vec4 a_s;
uniform mat4 u_vp; uniform vec3 u_cam; uniform vec2 u_scroll; uniform vec4 u_tint;
out vec2 v_uv; centroid out vec4 v_c; centroid out vec4 v_s; flat out float v_l; out vec3 v_w; out vec3 v_n; out vec3 v_rp; out vec3 v_rn; flat out float v_tri; out float v_em;
void main(){
  vec4 p; vec3 n; deforma(p,n,v_tri,v_em); vec4 w=u_m[gl_InstanceID]*p; v_w=w.xyz; v_n=mat3(u_m[gl_InstanceID])*n; v_rp=a_p; v_rn=a_n.xyz;
  v_c=a_c*u_tint; v_s=vec4(a_s.rgb*u_tint.rgb,a_s.a); v_uv=a_uv+u_scroll; v_l=capa(); gl_Position=u_vp*w;
}`;

export const FS = (NMAT) => HEAD + `
in vec2 v_uv; centroid in vec4 v_c; centroid in vec4 v_s; flat in float v_l; in vec3 v_w; in vec3 v_n; in vec3 v_rp; in vec3 v_rn; flat in float v_tri; in float v_em;
uniform sampler2DArray u_tex, u_nrm; uniform sampler2D u_dep, u_scn, u_piel; uniform float u_pelos; uniform vec4 u_mat[${NMAT}];
uniform vec3 u_cam, u_sun, u_sunc, u_amb, u_ambg, u_rim, u_skyh, u_skyt; uniform float u_dentro, u_gana, u_vivo, u_time, u_night, u_cut, u_tri, u_fade, u_soft, u_cloud, u_hdr, u_sunk; uniform vec4 u_flash, u_zp, u_roca, u_ver, u_canto; uniform vec3 u_cerca; uniform vec2 u_mata; uniform int u_kind, u_lit, u_skin, u_hd; uniform vec2 u_scroll2, u_res;
out vec4 o;
` + LUZ + NIEBLA + `
const vec3 LU=vec3(.30,.59,.11);
// --- textura retro: 64×64 y filtro de tres puntos
vec4 tap(vec2 uv,float L){
  vec2 st=uv*64.-.5, i=floor(st), f=st-i; vec2 q=(i+.5)/64.; const float e=1./64.; vec4 a;
  vec4 c10=textureLod(u_tex,vec3(q+vec2(e,0.),L),2.), c01=textureLod(u_tex,vec3(q+vec2(0.,e),L),2.);
  if(f.x+f.y<1.){ vec4 c00=textureLod(u_tex,vec3(q,L),2.); a=c00+f.x*(c10-c00)+f.y*(c01-c00); }
  else { vec4 c11=textureLod(u_tex,vec3(q+e,L),2.); a=c11+(1.-f.x)*(c01-c11)+(1.-f.y)*(c10-c11); }
  return a;
}
vec4 tex3(vec2 uv,float L){
  vec2 dx=dFdx(uv)*64., dy=dFdy(uv)*64.; float lod=.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1e-8))-.55;
  if(lod<=0.) return tap(uv,L); vec4 m=textureLod(u_tex,vec3(uv,L),lod+2.); return lod<.6?mix(tap(uv,L),m,lod/.6):m;
}
vec4 lee(vec2 uv,float L){ return u_hd==1?texture(u_tex,vec3(uv,L)):tex3(uv,L); }
float lin(float d){ return u_zp.x/(u_zp.y-d); }
// pendiente de la textura llevada al mundo por las derivadas de pantalla
vec3 marco(vec3 N, vec3 P, vec2 uv, vec2 s){
  vec3 a=dFdx(P), b=dFdy(P); vec2 du=dFdx(uv), dv=dFdy(uv); vec3 p=cross(b,N), q=cross(N,a), T=p*du.x+q*dv.x, B=p*du.y+q*dv.y;
  float m=max(dot(T,T),dot(B,B)); if(m<1e-14) return vec3(0.); m=inversesqrt(m); return T*m*s.x+B*m*s.y;
}
// cromo: un cielo y un suelo inventados con la raya del horizonte bien marcada
vec3 espejo(vec3 R){ float y=R.y+.05*sin(R.x*4.+1.)*sin(R.z*3.); vec3 a=mix(u_skyh*1.10,u_skyt*.86,smoothstep(0.,.66,y)), b=mix(vec3(.17,.16,.22),u_ambg*1.45,smoothstep(-.03,-.70,y));
  // bajo techo: la pared en penumbra y unas ventanas con su cruz
  if(u_dentro>.01){ float q=abs(fract(atan(R.z,R.x)*.4775+.2)-.5); vec3 p=mix(u_amb*.98,u_ambg*.55,smoothstep(.10,.95,y)); p+=vec3(1.05,.98,.86)*smoothstep(.120,.096,q)*smoothstep(.12,.17,y)*smoothstep(.66,.60,y)*smoothstep(.004,.012,q)*smoothstep(.006,.018,abs(y-.38)); a=mix(a,p,u_dentro); }
  return mix(b,a,smoothstep(-.03,.03,y)); }
void main(){
  int hd=u_hd; vec4 t, r=vec4(.5,.5,0.,1.); vec3 N=v_n; if(dot(N,N)<1e-4) N=cross(dFdx(v_w),dFdy(v_w))+vec3(0.,1e-6,0.); N=normalize(N); vec3 V=u_cam-v_w; float d=length(V); V/=max(d,1e-4); vec3 G=vec3(0.); int L=int(v_l+.5); vec4 M=L<${NMAT}?u_mat[L]:vec4(0.); bool hueco=M.x>5., tapa=hueco&&M.x<15.; if(hueco) M.x-=tapa?10.:20.;
  bool piel=v_l>251.5&&v_l<252.5; float brillo=0., pel=0.; bool bul=hd==1&&M.y>0.&&u_kind<3&&d<70.;
  if(piel){ vec4 q=texture(u_piel,v_uv); brillo=min(q.a,.25)*4.; pel=max(q.a-.25,0.)/.75; if(pel>0.) brillo=0.; t=u_kind==1?q:vec4(q.rgb*mix(1.,.72,u_pelos*smoothstep(.02,.20,pel)),1.); if(u_kind==1){ brillo=0.; pel=1.; } M=vec4(brillo*.9,0.,0.,mix(.5,.9,step(.02,pel))); } // la piel de los protagonistas: su lámina (ver piel.js)
  else if(v_tri>.5){
    vec3 b=pow(abs(normalize(v_rn+vec3(0.,1e-5,0.))),vec3(5.)); b/=b.x+b.y+b.z; vec3 p=v_rp*(v_tri>1.001?v_tri-1.:u_tri); p.y=-p.y;
    t=lee(p.zy,v_l)*b.x+lee(p.xz,v_l)*b.y+lee(p.xy,v_l)*b.z;
    if(v_tri>1.001){ vec3 q=p*.29+.31; vec3 m=lee(q.zy,v_l).rgb*b.x+lee(q.xz,v_l).rgb*b.y+lee(q.xy,v_l).rgb*b.z; t.rgb*=.58+.42*dot(m,LU)/.47; }
    if(bul&&u_skin==0){ vec4 x=texture(u_nrm,vec3(p.zy,v_l)), y=texture(u_nrm,vec3(p.xz,v_l)), z=texture(u_nrm,vec3(p.xy,v_l)); r=x*b.x+y*b.y+z*b.z; vec2 a=x.xy-.5, c=y.xy-.5, e=z.xy-.5; G=vec3(0.,-a.y,a.x)*b.x+vec3(c.x,0.,c.y)*b.y+vec3(e.x,-e.y,0.)*b.z; G*=2.; }
  } else {
    t=lee(v_uv,v_l);
    if(bul){ r=texture(u_nrm,vec3(v_uv,v_l)); G=marco(N,v_w,v_uv,(r.xy-.5)*2.); }
  }
  // roca de monte: barrigas grandes, repisas que siguen la veta y musgo donde la piedra mira al cielo
  float musgo=0.; vec3 F=vec3(0.); if(hd==1&&u_lit==0&&u_kind==0&&v_tri>1.001&&abs(M.w-.02)<.005){
    vec3 b=pow(abs(N),vec3(3.)); b/=b.x+b.y+b.z; vec3 q=v_w*vec3(.034,-.026,.034); vec4 x=texture(u_nrm,vec3(q.zy,RUIDO)), z=texture(u_nrm,vec3(q.xy+.37,RUIDO)), nu=texture(u_tex,vec3(v_w.xz*.017+v_w.y*.006,RUIDO)); vec2 a=x.xy-.5, e=z.xy-.5;
    F=(vec3(0.,-a.y,a.x)*b.x+vec3(e.x,-e.y,0.)*b.z)*u_roca.x; float ca=mix(1.,x.a*b.x+z.a*b.z+b.y,.8);
    float h=v_w.y*.40+(nu.r-.5)*2.6+(nu.b-.5)*.9, i=floor(h), s=h-i, k=(1.-b.y)*smoothstep(90.,30.,d), re=smoothstep(.0,.10,s)*smoothstep(.34,.14,s), so=smoothstep(.80,.97,s); float fu=smoothstep(.36,.62,nu.g+.1*sin(i*2.4)); F.y-=(re*.42-so*.70)*k*u_roca.y*(.25+.75*fu);
    float ve=fract(sin(i*12.9898+4.)*437.58); t.rgb*=mix(vec3(1.),mix(vec3(.80,.74,.82),vec3(1.18,1.10,.98),ve),u_roca.z*(1.-b.y))*(1.-so*.30*k*(.3+.7*fu))*ca;
    musgo=smoothstep(.20,.62,N.y*.55-F.y*.55+(nu.g-.56)*1.5+(t.g-.3)*.4)*u_roca.w*smoothstep(26.,12.,v_w.y); }
  // el suelo no se repite: otra lectura mucho más grande cambia el tono por zonas
  if(hd==1&&M.z>0.&&u_kind<3&&u_skin==0){ vec2 q=v_tri>.5?v_w.xz*.05:v_uv*.137+.37; float m=dot(texture(u_tex,vec3(q,v_l)).rgb,LU)/max(dot(textureLod(u_tex,vec3(.5,.5,v_l),8.).rgb,LU),.05); t.rgb*=mix(1.,clamp(m,.55,1.5),M.z); }
  if(musgo>0.) t.rgb=mix(t.rgb,vec3(.26,.40,.12)*(.35+1.5*dot(t.rgb,LU)),musgo); G+=F/max(M.y,.1); float al=t.a*v_c.a; vec3 alb=t.rgb*2.; float f=d;
  if(u_kind==1){ float a=t.a*min(v_c.a*4.,1.); if(hd==1){ float w=max(fwidth(a),.02); al=clamp((a-u_cut)/w+.5,0.,1.); if(u_lit==0) al*=smoothstep(u_mata.x*.7,u_mata.y,d); if(al<.02) discard; } else { if(a<u_cut||(u_lit==0&&d<1.)) discard; al=1.; } }
  else if(u_kind==2){ float a=clamp((v_c.a*2.1-1.05)*1.6+(t.a-.5)*1.5+.5,0.,1.); al=hd==1?smoothstep(.32,.68,a):smoothstep(.18,.82,a); if(al<.01) discard; }
  else if(u_kind==0) al=1.;
  // lo que se cruza entre la cámara y el dúo se deshace en puntos: troncos, matas, bichos. Las paredes y el suelo, no
  float fa=u_fade; if(u_kind<2&&(u_lit==1||hueco||u_kind==1||u_cerca.z>0.)){ if(u_lit==1) fa*=smoothstep(u_cerca.x,u_cerca.y,d); else if(tapa) fa*=smoothstep(u_mata.x,u_mata.y,d);
    if(u_ver.w>0.&&v_w.y>u_ver.y-.72){ vec3 a=u_ver.xyz-u_cam; float l=length(a), s=dot(v_w-u_cam,a)/max(l,.01), q=s/max(l,.01); if(q>0.&&q<.93){ vec3 w=v_w-u_cam-a/l*s; w.y*=.64; float r2=length(w), R=u_ver.w*max(q,.3); fa*=mix(1.,smoothstep(R*.50,R*1.15,r2),smoothstep(.93,.80,q)); } } }
  if(fa<1.){ vec2 g=mod(gl_FragCoord.xy,4.); float m=fract(dot(floor(g),vec2(.25,.0625))*5.+floor(mod(g.x+g.y,2.))*.5); if(u_hd==1&&u_kind<2){ fa=fa+(m-.47)*.27*step(.004,fa); if(fa<.12) discard; al*=min(fa,1.); } else if(m+.03>fa) discard; }
  vec3 c;
  if(u_lit==1){ // personajes y objetos: luz de cielo y suelo, sol con sombra, borde y pelusa
    vec3 Nb=G==vec3(0.)?N:normalize(N-G*M.y); if(!gl_FrontFacing) Nb=-Nb;
    float ndl=dot(Nb,u_sun), wr=max(ndl*.72+.28,0.), sh=1.; if(hd==1){ float s0=sombra1(v_w+u_sun*1.1,1.); sh=mix(s0,sombra(v_w,N,1.),smoothstep(-.02,.22,ndl)); }
    float h=Nb.y*.5+.5, fr=1.-max(dot(Nb,V),0.); vec2 pe=persiana(v_w); sh*=pe.x; vec3 A=mix(u_ambg,u_amb,h)*mix(vec3(1.),PENUMBRA*1.12,pe.y), S=u_sunc*wr*sh;
    vec3 li=A*mix(1.,r.a,.8)+S+u_rim*pow(fr,3.)*(.4+.6*h); if(u_canto.w>0.) li+=u_canto.rgb*(u_canto.w*smoothstep(.45,.95,fr)+.10*u_canto.w);
    // bajo techo, o a contraluz, no hay sol que recorte a nadie: más luz para quien está vivo, y un filo claro
    li=li*(1.+.26*u_vivo)+vec3(1.02,.94,.88)*(u_vivo*.44*smoothstep(.48,.96,fr)*(.45+.55*h));
    if(hd==1){ li+=A*.20*max(dot(Nb,V),0.)+(A*.42+S*.75)*pow(fr,2.2)*M.w; li+=vec3(.34,.10,.03)*smoothstep(-.35,.12,ndl)*smoothstep(.55,.12,ndl)*sh*dot(u_sunc,LU)*step(.5,u_sh); }
    c=v_c.rgb*alb*mix(li,vec3(1.),v_em);
    if(hd==1&&M.x>0.){ vec3 H=normalize(u_sun+V); float g=M.x*(.4+r.b); c+=u_sunc*sh*pow(max(dot(Nb,H),0.),mix(10.,120.,M.x))*g*1.3+mix(u_ambg,u_skyh,smoothstep(-.2,.5,reflect(-V,Nb).y))*pow(fr,3.5)*g*.5; }
    if(M.x>.97){ vec3 e=v_c.rgb*alb*espejo(reflect(-V,Nb))*mix(vec3(.62),vec3(1.05),sh); e+=u_sunc*sh*pow(max(dot(Nb,normalize(u_sun+V)),0.),140.)*1.6; c=mix(e,c,.12); }
  } else if(u_kind<3){ // mundo: ambiente horneado + sol horneado × sombra viva
    float sh=v_s.a; vec3 A=v_c.rgb*u_gana, S=v_s.rgb;
    if(hd==1){
      if(dot(S,LU)>.002){ sh=sombra(v_w,N,v_s.a); if(u_cloud>0.&&u_sh>0.){ vec2 q=v_w.xz*.0052+u_time*vec2(.0036,.0021); float n=texture(u_tex,vec3(q,RUIDO)).r; sh*=1.-u_cloud*smoothstep(.50,.66,n); } }
      if(bul){ vec3 Nb=normalize(N-G*M.y); float k=clamp(dot(Nb,u_sun)/max(dot(N,u_sun),.22),0.,2.1); S*=k; A*=(1.+(Nb.y-N.y)*.5)*mix(1.,r.a,.85); if(M.x>0.){ vec3 H=normalize(u_sun+V); float g=M.x*(.35+r.b); c=vec3(0.); S+=pow(max(dot(Nb,H),0.),mix(12.,90.,M.x))*g*u_sunc*.55*(dot(S,LU)>.002?1.:0.); A+=u_skyh*pow(1.-max(dot(Nb,V),0.),4.)*g*.22; } }
      if(M.w<0.){ float b=pow(max(dot(-V,u_sun),0.),3.); S*=1.+b*-M.w*1.5; } // hojas a contraluz
    }
    vec2 pe=persiana(v_w); c=alb*(A*mix(vec3(1.),PENUMBRA,pe.y)+S*sh*pe.x*u_sunk);
    if(M.x>.97&&u_kind==0){ float lu=max(dot(v_c.rgb,LU),.001), oc=clamp(lu/max(dot(mix(u_ambg,u_amb,.6),LU),.1),.22,1.2); vec3 Nc=G==vec3(0.)?N:normalize(N-G*.12); c=alb*mix(vec3(1.),v_c.rgb/lu,.9-.62*u_dentro)*espejo(reflect(-V,Nc))*oc*mix(vec3(1.),PENUMBRA,pe.y)+u_sunc*sh*pe.x*pow(max(dot(Nc,normalize(u_sun+V)),0.),140.)*1.8; }
  } else c=alb*v_c.rgb;
  c=mix(c,c*vec3(.30,.38,.78),u_night*(1.-v_em)); if(u_kind<3&&u_lan[2].w>0.){ vec3 Nl=G==vec3(0.)?N:normalize(N-G*M.y); if(u_lit==1) c+=v_c.rgb*alb*linterna(v_w,gl_FrontFacing?Nl:-Nl,.30); else c+=alb*linterna(v_w,Nl,.22); }
  if(u_kind==3){ // agua
    vec4 q=lee(v_uv*.63+u_scroll2,v_l);
    if(hd==0||v_n.y<.5){ c=v_c.rgb*2.*(t.rgb*q.rgb*1.5+.12); c=mix(c,c*vec3(.30,.38,.78),u_night*(1.-v_em)); al=clamp(v_c.a*(.55+.6*t.a*q.a),0.,1.); if(hd==1){ float zb=lin(texelFetch(u_dep,ivec2(gl_FragCoord.xy),0).r), zs=lin(gl_FragCoord.z); al*=clamp((zb-zs)*3.,0.,1.); } }
    else {
      vec2 g1=texture(u_nrm,vec3(v_uv*1.7,v_l)).xy-.5, g2=texture(u_nrm,vec3(v_uv*1.13+u_scroll2,v_l)).xy-.5, g3=texture(u_nrm,vec3(v_uv*.37-u_scroll2*.7,v_l)).xy-.5; vec2 g=(g1+g2)*.62+g3*.9;
      vec3 Nw=normalize(vec3(-g.x*.42,1.,-g.y*.42)); float zs=lin(gl_FragCoord.z); vec2 su=gl_FragCoord.xy/u_res; float zb=lin(texture(u_dep,su).r), th=max(zb-zs,0.);
      vec2 of=g*.050*clamp(th*.6,0.,1.); float z2=lin(texture(u_dep,su+of).r); if(z2<zs){ of=vec2(0.); z2=zb; } float hondo=max(z2-zs,0.)*(.30+.70*abs(V.y));
      vec4 r1=texture(u_tex,vec3(v_uv*1.7,v_l)), r2=texture(u_tex,vec3(v_uv*1.13+u_scroll2,v_l)); float ca=smoothstep(.10,.62,r1.r*r2.r), nu=texture(u_tex,vec3(v_w.xz*.021+u_time*.004,RUIDO)).g;
      vec3 tin=v_c.rgb*2.; tin=mix(tin,tin*vec3(.30,.38,.78),u_night*(1.-v_em)); vec2 pe=persiana(v_w); tin*=mix(vec3(1.),PENUMBRA*1.1,pe.y); float sh=(u_sh>0.?sombra(v_w,vec3(0.,1.,0.),1.):1.)*pe.x, opa=smoothstep(.985,1.0,v_c.a);
      vec3 fon=texture(u_scn,su+of).rgb; fon=mix(fon*clamp(tin*1.25+.10,0.,1.35),fon,.25)+tin*ca*.30*(.3+.7*sh)*smoothstep(.05,.5,hondo); float ab=max(1.-exp(-hondo*.95),opa*.8);
      vec3 cue=tin*(.86+.26*(nu-.5))*(.82+.18*sh); c=mix(fon,cue,ab*mix(.86,1.,opa)); c+=mix(tin,vec3(1.),.35)*ca*.17*(.4+.6*sh);
      vec3 R=reflect(-V,Nw); float fr=.02+.60*pow(1.-max(dot(Nw,V),0.),3.6); vec3 cie=mix(mix(u_skyh,u_skyt,.45),u_skyt*1.05,smoothstep(.0,.40,R.y)); cie=mix(cie,cie*vec3(.7,.75,1.),u_night); c=mix(c,cie,clamp(fr,0.,.58)*(1.-v_em));
      vec3 H=normalize(u_sun+V); float br=pow(max(dot(normalize(vec3(-g.x*.8,1.,-g.y*.8)),H),0.),420.)*smoothstep(.30,.75,ca+(nu-.45)*.8); c+=u_fogs*br*1.7*sh*(1.-u_night*.6);
      float bo=th+(1.-ca)*.30+(nu-.5)*.35, es=smoothstep(.46,.10,bo), li=smoothstep(.09,.02,abs(bo-.72-.16*sin(u_time*1.3+nu*9.)))*.55; c=mix(c,mix(vec3(1.),u_skyt,.12)*(.74+.26*sh)*(1.-u_night*.45),clamp(es*.86+li,0.,.9)*(1.-opa*.4)*(1.-v_em));
      al=smoothstep(0.,.07,th);
    }
  }
  if(u_soft>0.){ float zb=lin(texelFetch(u_dep,ivec2(gl_FragCoord.xy),0).r), zs=lin(gl_FragCoord.z); al*=smoothstep(0.,1.,(zb-zs)/u_soft); }
  if(u_hdr<1.) c=mix(min(c,vec3(1.)),c,max(v_em,u_hdr)); // las partículas no deslumbran salvo que se diga
  c=mix(c,u_flash.rgb,u_flash.a);
  c=niebla(c,v_w,f,u_kind==4); if(!(dot(c,c)<1e6)) c=vec3(.5); c=clamp(c,0.,6.);
  o=vec4(c,al);
}`;

// ---- hierba: matas de briznas instanciadas
export const HV = HEAD + `
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_q; layout(location=2) in vec3 i_p; layout(location=3) in vec4 i_a; layout(location=4) in vec4 i_s;
uniform mat4 u_vp; uniform vec3 u_cam, u_sun; uniform float u_time, u_lej; uniform vec4 u_push[4]; uniform vec4 u_gust; uniform vec3 u_raiz, u_punta;
out vec3 v_a; out vec3 v_s; out vec3 v_w; out float v_h; out float v_k;
void main(){
  float an=i_s.a*6.2832, cs=cos(an), sn=sin(an), al=mix(.55,1.35,i_a.a); vec3 p=a_p; p.xz=mat2(cs,sn,-sn,cs)*p.xz; float D=distance(i_p.xz,u_cam.xz), em=(1.-smoothstep(u_lej*.62,u_lej,D+fract(i_s.a*37.)*u_lej*.22))*smoothstep(.6,1.6,distance(i_p,u_cam));
  float h=a_q.x; p.y*=al*em; p.xz*=mix(.6,1.,em); vec3 w=i_p+p;
  float t=u_time*1.7+w.x*.35+w.z*.28, raf=sin(u_time*.8+w.x*.11+w.z*.07)*.5+.5; vec2 v=vec2(sin(t)+sin(t*2.3+1.)*.4,cos(t*.8)*.6)*(.35+.65*raf); w.xz+=v*h*h*.085*al;
  float ap=0.; for(int i=0;i<4;i++){ vec4 k=u_push[i]; if(k.w<=0.) continue; vec2 d=i_p.xz+p.xz*.4-k.xz; float l=length(d), f=smoothstep(k.w,0.,l)*smoothstep(1.2,.1,abs(i_p.y-k.y)); w.xz+=d/(l+.06)*f*h*.30; w.y-=f*h*.17*al; ap=max(ap,f); }
  if(u_gust.w>0.){ vec2 d=i_p.xz-u_gust.xy; float l=length(d), f=exp(-pow((l-u_gust.z)*1.0,2.))*u_gust.w; w.xz+=d/(l+.1)*f*h*.34; w.y-=f*h*.10; }
  v_h=h; v_w=w; v_a=i_a.rgb; v_s=i_s.rgb; v_k=(a_q.y-.5)*.18+raf*.12*h; gl_Position=u_vp*vec4(w,1.);
}`;
export const HF = HEAD + `
in vec3 v_a; in vec3 v_s; in vec3 v_w; in float v_h; in float v_k; uniform vec3 u_cam, u_sun, u_raiz, u_punta; uniform float u_time, u_night, u_cloud, u_sunk; uniform sampler2DArray u_tex; out vec4 o;
` + LUZ + NIEBLA + `
void main(){
  vec3 V=v_w-u_cam; float d=length(V); float sh=sombra(v_w,vec3(0.,1.,0.),1.); if(u_cloud>0.&&u_sh>0.){ vec2 q=v_w.xz*.0052+u_time*vec2(.0036,.0021); sh*=1.-u_cloud*smoothstep(.50,.66,texture(u_tex,vec3(q,RUIDO)).r); }
  vec3 alb=mix(u_raiz,u_punta,smoothstep(.1,1.,v_h))*2.*(1.+clamp(v_k,-.4,.4)); float oc=mix(.80,1.09,smoothstep(0.,.75,v_h)); float b=pow(max(dot(V/d,u_sun),0.),3.);
  vec2 pe=persiana(v_w); vec3 c=alb*(v_a*oc*mix(vec3(1.),PENUMBRA,pe.y)+v_s*sh*pe.x*u_sunk*oc*(1.+b*1.3*clamp(v_h,0.,1.))); c=mix(c,c*vec3(.30,.38,.78),u_night); o=vec4(niebla(c,v_w,d,false),1.);
}`;

// ---- cielo: degradado, halo del sol, estrellas y nubes altas
export const SKYV = HEAD + `layout(location=0) in vec2 a_p; out vec2 v; void main(){ v=a_p; gl_Position=vec4(a_p,.9999,1.); }`;
export const SKYF = HEAD + `
in vec2 v; uniform mat4 u_ivp; uniform vec3 u_cam, u_top, u_mid, u_hor, u_low, u_sun, u_halo; uniform vec4 u_cloudc; uniform float u_time, u_stars, u_night, u_hd; uniform sampler2DArray u_tex; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec4 a=u_ivp*vec4(v,1.,1.); vec3 d=normalize(a.xyz/a.w-u_cam); float y=d.y;
  vec3 c=y<0.?mix(u_hor,u_low,smoothstep(0.,-.35,y)):mix(mix(u_hor,u_mid,smoothstep(0.,.22,y)),u_top,smoothstep(.16,.75,y));
  if(u_hd>.5){
    float s=max(dot(d,u_sun),0.); c+=u_halo*(pow(s,6.)*.22+pow(s,48.)*.30)*(1.-u_night*.75);
    if(y>.03&&u_cloudc.a>0.){ vec2 q=d.xz/(y+.16)*.085+u_time*vec2(.0011,.0006); float n=texture(u_tex,vec3(q,RUIDO)).r*.62+texture(u_tex,vec3(q*2.7+.3,RUIDO)).g*.26+texture(u_tex,vec3(q*vec2(6.1,5.)+.7,RUIDO)).b*.12; float k=smoothstep(.50,.74,n)*smoothstep(.03,.24,y)*smoothstep(1.,.45,y); c=mix(c,mix(u_cloudc.rgb,u_cloudc.rgb*1.08+u_halo*.10*pow(s,4.),.5),k*.50*u_cloudc.a); }
  }
  if(u_stars>0.){ vec2 s=vec2(atan(d.z,d.x)*22.,asin(y)*26.); vec2 i=floor(s), f=fract(s)-.5; float k=h(i); vec2 j=vec2(h(i+7.)-.5,h(i+3.)-.5)*.6; float r=length(f-j); if(k>.72&&y>-.02) c+=vec3(1.,.96,.84)*u_stars*smoothstep(.10+.05*h(i+1.),0.,r)*(.65+.35*sin(u_time*2.+k*90.)); }
  o=vec4(c,1.);
}`;

// ---- revelado
export const POSTV = HEAD + `layout(location=0) in vec2 a_p; out vec2 v; void main(){ v=a_p*.5+.5; gl_Position=vec4(a_p,0.,1.); }`;
// relieve sacado de la propia pintura: pendiente (rg), claros (b) y hendiduras (a)
export const RELIEVE = HEAD + `in vec2 v; uniform sampler2DArray u_tex; uniform float u_l; out vec4 o;
float H(vec2 p,float m){ vec4 t=textureLod(u_tex,vec3(p,u_l),m); return dot(t.rgb,vec3(.30,.59,.11))*mix(.5,1.,t.a); }
void main(){ float e=1./256.; vec2 g=vec2(0.); for(int k=0;k<3;k++){ float m=float(k), s=e*exp2(m), w=k==0?.55:k==1?.85:.75; g+=w*vec2(H(v+vec2(s,0.),m)-H(v-vec2(s,0.),m),H(v+vec2(0.,s),m)-H(v-vec2(0.,s),m)); }
  float h0=H(v,0.), h3=H(v,3.4), h5=H(v,5.); o=vec4(clamp(g*.9,-.5,.5)+.5,clamp((h0-h5)*1.6+.35,0.,1.),clamp(1.-max(h3-h0,0.)*2.2,.35,1.)); }`;
export const AOF = HEAD + `in vec2 v; uniform sampler2D u_d; uniform vec4 u_zp; uniform vec2 u_pi, u_px; uniform float u_r; out vec4 o;
float lin(float d){ return u_zp.x/(u_zp.y-d); }
vec3 P(vec2 u){ float z=lin(textureLod(u_d,u,0.).r); return vec3((u*2.-1.)*u_pi*z,z); }
void main(){
  vec3 p=P(v); if(p.z>90.){ o=vec4(1.); return; }
  vec3 r=P(v+vec2(u_px.x,0.)), l=P(v-vec2(u_px.x,0.)), t=P(v+vec2(0.,u_px.y)), b=P(v-vec2(0.,u_px.y));
  vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b, N=normalize(cross(dy,dx)); if(dot(N,p)>0.) N=-N;
  ivec2 q=ivec2(gl_FragCoord.xy)&3; int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); float a=float(B[q.y*4+q.x])/16.*6.2832, oc=0.; float R=mix(.55,1.5,smoothstep(4.,40.,p.z)), rp=min(R*u_r/p.z,.16);
  for(int i=0;i<14;i++){ float f=(float(i)+.6)/14., g=a+float(i)*2.39996; vec2 k=vec2(cos(g),sin(g))*f*rp; k.x*=u_px.x/u_px.y; vec3 e=P(v+k)-p; float dd=dot(e,e); oc+=max(0.,dot(e,N)-.012-p.z*.0022)/(dd+.05)*smoothstep(R*R*1.5,R*R*.3,dd); }
  o=vec4(clamp(1.-oc*R*.115,0.,1.),p.z/90.,0.,1.);
}`;
export const AOB = HEAD + `in vec2 v; uniform sampler2D u_t; uniform vec2 u_px; out vec4 o;
void main(){ vec4 c=textureLod(u_t,v,0.); float s=0., w=0.; for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec4 q=textureLod(u_t,v+(vec2(x,y)-1.5)*u_px,0.); float k=1./(.002+abs(q.y-c.y)); s+=q.x*k; w+=k; } o=vec4(s/w,c.y,0.,1.); }`;
export const AOM = HEAD + `in vec2 v; uniform sampler2D u_t; uniform vec3 u_c; uniform float u_k; out vec4 o; void main(){ float a=mix(1.,texture(u_t,v).r,u_k); o=vec4(mix(u_c,vec3(1.),a)*mix(a,1.,.35),1.); }`;
export const DOWN = HEAD + `in vec2 v; uniform sampler2D u_t; uniform vec2 u_px; uniform float u_th; out vec4 o;
vec3 s(vec2 k){ vec3 c=textureLod(u_t,v+k*u_px,0.).rgb; if(u_th>0.){ float m=max(c.r,max(c.g,c.b)), q=max(m-u_th,0.); c=min(c*q/max(m,1e-4),vec3(6.)); } return c; }
void main(){ vec3 a=s(vec2(-2.,2.)),b=s(vec2(0.,2.)),c=s(vec2(2.,2.)),d=s(vec2(-2.,0.)),e=s(vec2(0.)),f=s(vec2(2.,0.)),g=s(vec2(-2.,-2.)),h=s(vec2(0.,-2.)),i=s(vec2(2.,-2.)),j=s(vec2(-1.,1.)),k=s(vec2(1.,1.)),l=s(vec2(-1.,-1.)),m=s(vec2(1.,-1.)); o=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.); }`;
export const UP = HEAD + `in vec2 v; uniform sampler2D u_t; uniform vec2 u_px; uniform float u_k; out vec4 o;
void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) c+=textureLod(u_t,v+vec2(x,y)*u_px,0.).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(c/16.*u_k,1.); }`;
// haces: el cielo cercano al sol se arrastra hacia fuera; lo que hay delante lo corta
export const HACES = HEAD + `in vec2 v; uniform sampler2D u_t, u_d; uniform vec3 u_s; out vec4 o;
void main(){ vec2 k=(u_s.xy-v)/30.*.92; vec2 p=v+k*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float a=0., w=1.; for(int i=0;i<30;i++){ float z=step(.99999,textureLod(u_d,p,0.).r); vec2 e=(p-u_s.xy)*vec2(u_s.z,1.); a+=z*w*exp(-dot(e,e)*7.); w*=.965; p+=k; } o=vec4(vec3(a/18.),1.); }`;
// desenfoque de lente para las escenas
export const LENTE = HEAD + `in vec2 v; uniform sampler2D u_t, u_d; uniform vec4 u_zp; uniform vec3 u_f; uniform vec2 u_px; out vec4 o;
float lin(float d){ return u_zp.x/(u_zp.y-d); } float coc(vec2 u){ float d=textureLod(u_d,u,0.).r, z=lin(d); return clamp((abs(z-u_f.x)-u_f.y)/(z*.55+.6),0.,d>.99999?.30:1.)*u_f.z; }
void main(){ float c0=coc(v); vec3 s=textureLod(u_t,v,0.).rgb; float w=1.; for(int i=1;i<34;i++){ float r=sqrt(float(i)/34.), a=float(i)*2.39996; vec2 u=v+vec2(cos(a),sin(a))*r*u_px*17.*max(c0,.12); float c=coc(u); float k=smoothstep(0.,1.,c*1.6/(r*max(c0,.12)+.05)); s+=min(textureLod(u_t,u,0.).rgb,vec3(3.))*k; w+=k; } o=vec4(s/w,c0); }`;
export const COMP = HEAD + `in vec2 v; uniform sampler2D u_t, u_b, u_h, u_l; uniform vec2 u_res; uniform float u_dith, u_vig, u_hdr, u_blo, u_time; uniform vec4 u_gr, u_rad, u_hc, u_hurt; uniform vec3 u_tone; out vec4 o;
vec3 toma(vec2 u){ vec3 c=texture(u_t,u).rgb; if(u_gr.z>0.){ vec4 l=texture(u_l,u); c=mix(c,l.rgb,smoothstep(.02,.35,l.a)); } return c; }
void main(){
  vec2 q=v-.5; vec3 c;
  if(u_rad.x>.001){ vec2 k=(v-u_rad.yz)*u_rad.x; float w=0.; c=vec3(0.); for(int i=0;i<9;i++){ float f=float(i)/8.; vec2 u=v-k*f*smoothstep(.02,.55,length((v-u_rad.yz)*vec2(1.5,1.))); c+=toma(u); w+=1.; } c/=w; } else c=toma(v);
  if(u_hdr>.5){
    c+=texture(u_b,v).rgb*u_blo; c+=texture(u_h,v).r*u_hc.rgb*u_hc.a;
    c*=1.09; float m=max(c.r,max(c.g,c.b)); if(m>.84){ float k=.84+.16*(1.-exp(-(m-.84)/.36)); c*=k/m; c=mix(c,vec3(k),clamp((m-1.05)*.32,0.,.6)); }
  }
  // saturar lo apagado, no lo que ya es puro: así los rojos y los verdes vivos no se vuelven de neón
  float l=dot(c,vec3(.3,.59,.11)), mx=max(c.r,max(c.g,c.b)), pz=(mx-min(c.r,min(c.g,c.b)))/max(mx,.001); c=mix(vec3(l),c,mix(u_gr.x,min(u_gr.x,.88),smoothstep(.72,1.,pz)*smoothstep(.35,.95,mx))); c=(c-.5)*u_gr.y+.5; c*=u_tone;
  if(u_hdr>.5){ mx=max(c.r,max(c.g,c.b)); if(mx>.90){ float k=.90+.10*(1.-exp(-(mx-.90)/.16)); c*=k/mx; } }
  if(u_hdr>.5){ l=clamp(l,0.,1.); c*=1.+.42*(1.-smoothstep(.02,.40,l)); c+=vec3(-.010,.000,.022)*(1.-smoothstep(0.,.45,l))+vec3(.016,.006,-.012)*smoothstep(.55,1.,l); }
  if(u_hurt.a>0.){ float e=smoothstep(.16,.80,length(q*vec2(1.05,1.25))+.06*sin(atan(q.y,q.x)*7.+u_time*9.)*u_hurt.a); c=mix(c,u_hurt.rgb*(l*.7+.25),e*u_hurt.a); }
  c*=1.-dot(q,q)*u_vig;
  if(u_dith>0.){ ivec2 p=ivec2(gl_FragCoord.xy)&3; int b[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); float d=(float(b[p.y*4+p.x])+.5)/16.-.5; c=mix(c,floor(c*31.+.5+d*.9)/31.,u_dith); }
  else c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
  o=vec4(c,1.); }`;
export const FINAL = HEAD + `in vec2 v; uniform sampler2D u_t; uniform vec2 u_res; uniform float u_sharp; out vec4 o;
void main(){ vec2 p=v*u_res-.5, i=floor(p), f=p-i; f=clamp((f-.5)*u_sharp+.5,0.,1.); o=vec4(texture(u_t,(i+.5+f)/u_res).rgb,1.); }`;

// ---- telas de los menús: tejido + parches + bordado con relieve, luz que atraviesa, linterna, agujeros y sombras chinescas
// Las coordenadas de la tela van en unidades de interfaz (288 de alto), y la página pintada ocupa u_pr dentro de ella
export const TELAV = HEAD + `
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_n; layout(location=2) in vec2 a_uv; layout(location=3) in vec4 a_c; layout(location=4) in uvec4 a_m;
uniform mat4 u_m, u_vp; out vec2 v_uv; out vec4 v_c; flat out float v_l; out vec3 v_w; out vec3 v_n;
void main(){ vec4 w=u_m*vec4(a_p,1.); v_w=w.xyz; v_n=mat3(u_m)*a_n.xyz; v_uv=a_uv; v_c=a_c; v_l=float(a_m.x); gl_Position=u_vp*w; }`;
export const TELAF = HEAD + `
in vec2 v_uv; in vec4 v_c; flat in float v_l; in vec3 v_w; in vec3 v_n;
uniform sampler2DArray u_tex, u_nrm; uniform sampler2D u_pt, u_ph, u_fu, u_so;
uniform vec3 u_cam, u_sun, u_sunc, u_amb, u_ambg, u_rim, u_tr, u_fp, u_fd, u_fc, u_fa, u_tec; uniform vec4 u_pr, u_tl, u_sr, u_flash, u_ag[28]; uniform vec2 u_pp, u_res; uniform float u_al, u_rug, u_son, u_vel; uniform int u_na, u_modo;
out vec4 o;
` + LUZ + `
const vec3 LU=vec3(.30,.59,.11);
vec3 marco(vec3 N, vec3 P, vec2 uv, vec2 s){
  vec3 a=dFdx(P), b=dFdy(P); vec2 du=dFdx(uv), dv=dFdy(uv); vec3 p=cross(b,N), q=cross(N,a), T=p*du.x+q*dv.x, B=p*du.y+q*dv.y;
  float m=max(dot(T,T),dot(B,B)); if(m<1e-14) return vec3(0.); m=inversesqrt(m); return T*m*s.x+B*m*s.y;
}
float hh(vec2 q){ return textureLod(u_ph,q,1.3).a; }
float ht(vec2 q){ return textureLod(u_pt,q,1.6).a; }
// foco de linterna: centro vivo, aro y derrame
float foco(float r){ return .92*exp(-r*r*1.5)*smoothstep(1.12,.80,r)+.30*exp(-pow((r-.80)*8.,2.))+.10*exp(-r*r*.35); }
void main(){
  vec3 N=normalize(v_n), V=normalize(u_cam-v_w); if(!gl_FrontFacing) N=-N; vec2 q=(v_uv-u_pr.xy)*u_pr.zw; q.y=1.-q.y;
  if(u_modo==1){ vec3 t=texture(u_pt,q).rgb; float k=dot(N,normalize(vec3(-.34,.52,.78)))/.78; vec3 c=t*mix(1.,clamp(k,.0,1.6),u_vel); if(!gl_FrontFacing) c=v_c.rgb*2.*texture(u_tex,vec3(v_uv*u_tl.xy,v_l)).rgb*2.*clamp(.35+.65*k,.2,1.3); c+=vec3(.10,.09,.07)*u_vel*pow(max(k,0.),6.); o=vec4(c,u_al); return; }
  vec2 f=v_uv*u_tl.xy+u_tl.zw; vec4 b=texture(u_tex,vec3(f,v_l)), r=texture(u_nrm,vec3(f,v_l)); vec3 alb=b.rgb*2.*v_c.rgb, G=marco(N,v_w,f,(r.xy-.5)*2.*u_rug); float hil=0., par=0.;
  if(u_pr.z>0.){
    vec4 T=texture(u_pt,q), H=texture(u_ph,q); vec2 e=u_pp; float ts=ht(q+vec2(-e.x,e.y)*5.);
    alb*=1.-.55*max(ts-T.a,0.); alb=alb*(1.-T.a)+T.rgb*1.08; par=T.a; G*=1.-.62*T.a; vec2 gt=vec2(ht(q+vec2(e.x,0.)*3.)-ht(q-vec2(e.x,0.)*3.),ht(q-vec2(0.,e.y)*3.)-ht(q+vec2(0.,e.y)*3.));
    float hs=hh(q+vec2(-e.x,e.y)*3.2); alb*=1.-.50*max(hs-H.a,0.); float fa=dot(v_uv,vec2(.93,.37))*5.6, af=clamp(1.6-fwidth(fa)*.9,0.,1.), hi=sin(fa); // hebras tumbadas
    alb=alb*(1.-H.a)+H.rgb*1.22*(1.-.15*af+.17*af*hi); hil=H.a; vec2 gh=vec2(hh(q+vec2(e.x,0.)*2.4)-hh(q-vec2(e.x,0.)*2.4),hh(q-vec2(0.,e.y)*2.4)-hh(q+vec2(0.,e.y)*2.4));
    G=G*(1.-.8*H.a)+marco(N,v_w,v_uv,gt*.55+gh*1.15+vec2(.93,.37)*cos(fa)*.32*af*H.a);
  }
  vec3 Nb=normalize(N-G); float nd=dot(Nb,u_sun), sh=u_sh>0.?sombra(v_w,N,1.):1.; vec3 li=mix(u_ambg,u_amb,Nb.y*.5+.5)*mix(1.,r.a,.55)+u_sunc*max(nd*.80+.20,0.)*sh; vec3 c=alb*li;
  float lum=dot(alb,LU), den=1.-.55*hil-.25*par; c+=alb*(.35+.65*alb)*u_tr*den*(.75+.25*r.a); // lo que deja pasar el tejido
  c+=u_rim*pow(1.-max(dot(N,V),0.),2.6)*(.4+.6*lum);
  if(u_fa.z>0.){ vec3 L=v_w-u_fp; float d=length(L); L/=d; float rr=acos(clamp(dot(L,u_fd),-1.,1.))/u_fa.x, k=foco(rr)*u_fa.z, w=max(dot(Nb,-L),0.)*.86+.14; c+=(alb*.92+.08*lum+.022)*u_fc*k*w; vec3 h=normalize(V-L); c+=u_fc*k*pow(max(dot(Nb,h),0.),22.)*(.05+.16*hil); }
  if(u_son>0.){ vec2 z=(v_uv-u_sr.xy)*u_sr.zw, y=z*2.-1.; float R=length(y), s=textureLod(u_so,vec2(z.x,1.-z.y),1.3+1.9*R*R).r; s=mix(1.,s,step(max(abs(y.x),abs(y.y)),1.)); float k=(.78*smoothstep(1.03,.90,R)*(1.-.34*R*R)+.16*exp(-pow((R-.92)*11.,2.))+.10*exp(-R*R*.30)*step(1.,R))*u_son; c*=mix(1.,.30,smoothstep(1.02,.96,R)*u_son); c+=alb*u_tec*k*mix(.035,1.,smoothstep(.10,.90,s)); }
  for(int i=0;i<u_na;i++){ vec2 d=v_uv-u_ag[i].xy; float R=u_ag[i].z, l=length(d); if(l>R*2.6) continue; float a=atan(d.y,d.x), k=u_ag[i].w, w=R*(1.+.13*sin(a*2.+k)+.11*sin(a*3.+k*2.3)+.06*sin(a*7.+k*5.)), h=l-w, fl=fract(sin(floor(a*R*1.3+k*7.)*12.9898+k*31.)*437.58);
    c+=alb*u_tr*exp(-max(h,0.)/(R*.32))*1.8; float ag=smoothstep(.55,-.55,h+fl*fl*R*.34); vec3 fu=textureLod(u_fu,gl_FragCoord.xy/u_res,3.2).rgb; float gr=dot(fu,LU); fu=mix(vec3(gr),fu,.72)*2.3+u_tr*1.6+.10; fu*=mix(.75,1.,smoothstep(0.,R*.5,-h)); c=mix(c,fu,ag); }
  c=mix(c,u_flash.rgb,u_flash.a); if(!(dot(c,c)<1e6)) c=vec3(.5); o=vec4(clamp(c,0.,6.),u_al);
}`;
// ---- pompa de moco: lente, canto irisado y el reflejo de una ventana
export const POMPAV = HEAD + `layout(location=0) in vec2 a_p; uniform mat4 u_vp; uniform vec3 u_c, u_x, u_y; out vec2 v; void main(){ v=a_p; gl_Position=u_vp*vec4(u_c+u_x*a_p.x+u_y*a_p.y,1.); }`;
export const POMPAF = HEAD + `in vec2 v; uniform sampler2D u_scn; uniform vec2 u_res; uniform vec3 u_tin; uniform float u_time, u_al, u_len; out vec4 o;
void main(){ float r=length(v); float aa=fwidth(r); float al=smoothstep(1.,1.-aa*1.6,r)*u_al; if(al<=.002) discard; float z=sqrt(max(1.-r*r,0.)), fr=pow(1.-z,2.1); vec2 su=gl_FragCoord.xy/u_res, k=v*(z*.55+.12)*u_len; vec3 f=texture(u_scn,su-k).rgb;
  float t=v.y*1.5+v.x*.55+sin(v.x*3.1+u_time*.8)*.22+sin(v.y*4.3-u_time*.6)*.18; vec3 ir=.5+.5*cos(6.2832*(t*vec3(.85,1.,1.2)+vec3(.0,.33,.62)));
  float bo=smoothstep(.80,.985,r); vec3 c=f*mix(vec3(1.0),vec3(.80,.86,.96),fr)+u_tin*(.008+.16*fr)+mix(vec3(dot(ir,vec3(.33))),ir,.85)*(.02+.55*fr+.30*bo)*u_tin;
  vec2 w=(v-vec2(-.38,.42))*mat2(.82,.57,-.57,.82); w.x+=w.y*w.y*.9; float ve=smoothstep(.17,.13,abs(w.x))*smoothstep(.25,.20,abs(w.y))*(1.-.75*smoothstep(.028,.012,abs(w.x)))*(1.-.75*smoothstep(.034,.016,abs(w.y))); c+=vec3(1.15,1.1,1.)*ve*.85;
  float me=smoothstep(.10,.0,abs(r-.84))*smoothstep(.75,1.,dot(normalize(v+1e-4),normalize(vec2(.62,-.78)))); c+=vec3(1.,.92,.86)*me*.6; o=vec4(c,al); }`;

// ---- el paisaje de alrededor (ver lejos.js): la colcha de cultivos, sus costuras, los bosques y el río. Los parches se calculan igual que allí
export const LEJV = HEAD + `
layout(location=0) in vec3 a_p; layout(location=1) in vec4 a_n; layout(location=3) in vec4 a_c; uniform mat4 u_vp; out vec3 v_w; out vec3 v_n; out vec4 v_c; out vec2 v_p; out float v_k;
void main(){ v_p=a_p.xz; v_w=a_p; v_n=a_n.xyz; v_k=a_n.w*.5+.5; v_c=a_c; gl_Position=u_vp*vec4(v_w,1.); }`;
export const LEJF = HEAD + `
in vec3 v_w; in vec3 v_n; in vec4 v_c; in vec2 v_p; in float v_k; out vec4 o; // v_c: hueco, sol horneado, bosque, claro de pueblo · v_k: tono de la hierba, el mismo que en el valle
uniform vec3 u_cam, u_sun, u_lsol, u_lcie, u_lsue, u_tin, u_hor, u_mid, u_prado; uniform float u_time, u_night, u_cloud, u_sunk; uniform sampler2DArray u_tex;
` + NIEBLA + `
const float HI=44.;
float hs(int x, int y){ uint h=uint(x)*374761393u+uint(y)*668265263u; h=(h^(h>>13u))*1274126177u; return float(h^(h>>16u))/4294967296.; }
vec3 ru(vec2 p){ return texture(u_tex,vec3(p,RUIDO)).rgb; }
vec2 tuerce(vec2 p){ return p+vec2(17.*sin(p.y*.0113+1.3)+6.*sin(p.y*.031+p.x*.008),17.*sin(p.x*.0121+.4)+6.*sin(p.x*.027+2.-p.y*.009)); }
// surcos: x metros, per lo que mide uno, lle la parte llena, w metros por píxel. De lejos se funden en su media
float raya(float x, float per, float lle, float w){ w/=per; float f=abs(fract(x/per)-.5)*2.; return mix(smoothstep(lle+w*1.3,lle-w*1.3,f),lle,smoothstep(.28,.8,w)); }
float tira(float d, float a, float w){ return smoothstep(a+w,a-w,d)*min(1.,2.*a/w); }
float copa(vec2 p){ return ru(p*.052).r*.62+ru(p*.127+.2).g*.38; }
void main(){
  vec2 p=v_p, q=tuerce(p), qx=dFdx(q), qy=dFdy(q); float r=length(p), px=max(length(qx),length(qy))*.8+.05; vec3 n1=ru(p*.0105), n2=ru(p*.047+.3), n3=ru(p*.21); float grano=smoothstep(2.2,.4,px);
  float J=floor(q.y/HI); int j=int(J); float w=mix(34.,68.,hs(j,7)), of=hs(j,19)*60., I=floor((q.x+of)/w); int i=int(I); vec2 l=vec2(q.x+of-I*w,q.y-J*HI); float a=hs(i*3+11,j*5+29), b=hs(i+101,j+57);
  float lejos=smoothstep(104.,190.,r); vec3 prado=u_prado*mix(vec3(.70,.82,.66),vec3(1.13,1.03,.72),v_k)*mix(vec3(.62,.66,.66),mix(vec3(.50,.60,.60),vec3(.76,.72,.54),clamp(.5+(n1.r-.5)*2.4,0.,1.)),lejos)*(.90+.20*n2.g)*(1.+(n3.g-.5)*.5*grano), c=prado*mix(vec3(.80,.92,.90),vec3(1.12,1.0,.80),b);
  float an=b<.4?0.:b<.8?1.5708:b<.9?.5:-.6; vec2 di=vec2(cos(an),sin(an)); float k=dot(l,di), wk=length(vec2(dot(qx,di),dot(qy,di))), sh=1., alt=0.; vec2 so=u_sun.xz/u_sun.y;
  if(a<.30){} else if(a<.41) c*=vec3(.62,.86,.70)*(.9+.2*n3.r); // trébol
  else if(a<.54){ float ol=ru(p*.019+u_time*vec2(.010,.006)).g; c=mix(vec3(.60,.41,.15),vec3(.90,.71,.33),clamp(.22+.5*n2.r+(ol-.5)*1.1,0.,1.))*(1.+(n3.r-.5)*.35*grano); c*=1.-.24*(1.-raya(k,9.5,.90,wk)); } // trigo: el viento lo peina
  else if(a<.63) c=mix(vec3(.27,.34,.20),vec3(.50,.36,.74)*(.80+.4*n2.r),raya(k,4.6,.60,wk)); // lavanda
  else if(a<.72) c=mix(vec3(.40,.28,.19),prado*vec3(1.12,1.20,.90),raya(k,4.,.54,wk)); // brotes
  else if(a<.79) c=mix(vec3(.31,.20,.15),vec3(.54,.37,.25),raya(k,3.4,.52,wk))*(.9+.2*n2.g); // arado
  else if(a<.86){ vec2 g=l-vec2(5.,4.)+so*1.6; g-=9.*floor(g/9.+.5); c=prado*vec3(1.06,1.06,.86); sh*=1.-.55*smoothstep(2.4+px,1.5-px*.3,length(g))*smoothstep(3.6,1.6,px); } // frutales: la sombra de cada árbol
  else if(a<.91){ vec2 g=l/2.3, gi=floor(g); float z=hs(int(gi.x)+i*61,int(gi.y)+j*37); vec2 f=fract(g)-.5-(vec2(z,fract(z*7.))-.5)*.5; float am=smoothstep(.34+px*.25,.20-px*.1,length(f))*step(.38,z); c=mix(prado*vec3(1.05,1.02,.9),vec3(.84,.17,.12),mix(am,.24,smoothstep(.7,2.2,px))*(.5+.8*n2.r)); } // amapolas
  else if(a<.96) c=mix(vec3(.19,.32,.12),vec3(.94,.66,.12)*(.85+.3*n2.r),raya(k,3.9,.56,wk)*mix(1.,.6+.8*raya(dot(l,vec2(-di.y,di.x)),2.9,.7,wk),smoothstep(1.4,.5,px))); // girasoles
  else { float x=raya(l.x,8.8,.5,length(vec2(qx.x,qy.x))), y=raya(l.y,8.8,.5,length(vec2(qx.y,qy.y))); vec3 t=b<.4?vec3(.86,.22,.20):b<.7?vec3(.24,.44,.78):vec3(.20,.60,.52); c=mix(vec3(.84,.80,.74),t*.88,(x+y)*.5); } // y alguno que es un mantel
  // costuras: seto, camino o puntadas
  vec2 m=vec2(min(l.x,w-l.x),min(l.y,HI-l.y)), la=vec2(l.x>w*.5?1.:-1.,l.y>HI*.5?1.:-1.); float hv=hs((i+(la.x>0.?1:0))*7+5,j*2+301), hh=hs(j+(la.y>0.?1:0),501), wx=length(vec2(qx.x,qy.x)), wy=length(vec2(qx.y,qy.y)); vec3 verde=mix(vec3(.09,.19,.08),vec3(.22,.36,.13),n2.g+(n3.r-.5)*.6*grano), hilo=vec3(.88,.83,.70);
  if(hv<.5){ float L=max(la.x*so.x,0.)*2.7; sh*=1.-.50*step(.05,L)*smoothstep(L+.9+px,L*.6-px,m.x); c=mix(c,verde*(la.x*so.x<0.?1.12:.80),tira(m.x,1.35,px)); } else c=mix(c,hilo,tira(abs(m.x-1.7),.42,px)*raya(l.y,5.4,.56,wy)*.9);
  if(hh<.55){ float L=max(la.y*so.y,0.)*2.7; sh*=1.-.50*step(.05,L)*smoothstep(L+.9+px,L*.6-px,m.y); c=mix(c,verde*(la.y*so.y<0.?1.12:.80),tira(m.y,1.35,px)); } else if(hh>.74){ c=mix(c,prado*.92,tira(m.y,3.0,px)); c=mix(c,vec3(.74,.58,.38)*(.88+.24*n2.r),tira(m.y,1.9,px)); } else c=mix(c,hilo,tira(abs(m.y-1.7),.42,px)*raya(l.x,5.4,.56,wx)*.9);
  // junto al valle y en los pueblos, prado
  float cam=smoothstep(112.,130.,r+(n2.r-.5)*10.)*(1.-v_c.a); c=mix(prado,c,cam); sh=mix(1.,sh,cam); c=mix(c,vec3(.72,.57,.38)*(.9+.2*n2.r),smoothstep(.72,1.,v_c.a+(n2.g-.5)*.3)*.8);
  // bosque: copas con su lado de sol
  float bo=smoothstep(.40,.60,v_c.b+(n2.r-.5)*.35); vec2 sd=normalize(u_sun.xz)*3.4; float c0=copa(p), lu=clamp(.5+(c0-copa(p+sd))*4.2,0.,1.); c=mix(c,mix(vec3(.07,.16,.09),vec3(.24,.38,.15),c0)*mix(.55,1.40,lu),bo); sh=mix(sh,1.,bo);
  // el río: orilla de arena y agua que refleja el cielo
  vec3 V=normalize(u_cam-v_w), N=normalize(v_n); float ag=0.; if(r>100.){ float u=clamp((r-110.)/310.,0.,1.), A=.785+.55*u*u*(3.-2.*u)+.10*sin(r*.02), dA=.55*6.*u*(1.-u)/310.+.002*cos(r*.02), an=(mix(3.,11.,clamp((r-105.)/600.,0.,1.))+44.*exp(-pow((r-395.)/58.,2.)))*smoothstep(100.,118.,r), d=r*abs(atan(p.y,p.x)-A)/sqrt(1.+r*r*dA*dA)+(n2.r-.5)*3.; c=mix(c,vec3(.74,.62,.42),smoothstep(an+3.4+px,an+1.6-px,d)); ag=smoothstep(an+px,an-px,d); }
  float nl=max(dot(N,u_sun),0.); if(u_cloud>0.) sh*=1.-u_cloud*smoothstep(.50,.66,ru(v_w.xz*.0052+u_time*vec2(.0036,.0021)).r);
  c*=mix(u_lsue,u_lcie,N.y*.5+.5)*v_c.r*mix(1.,.88,1.-sh)+u_lsol*nl*v_c.g*sh*u_sunk;
  if(ag>0.){ vec2 g=(ru(p*.06+u_time*vec2(.010,.004)).rg-ru(p*.045-u_time*vec2(.006,.009)).gb)*.22; vec3 Nw=normalize(vec3(g.x,1.,g.y)), R=reflect(-V,Nw); float fr=.10+.75*pow(1.-max(dot(Nw,V),0.),2.6); vec3 s=mix(u_hor,u_mid,smoothstep(.02,.45,R.y)), f=mix(vec3(.13,.42,.52),vec3(.24,.62,.66),n2.g)*mix(vec3(1.),u_mid/max(max(u_mid.r,u_mid.g),u_mid.b),.4); c=mix(c,mix(f,s,fr)+u_fogs*pow(max(dot(R,u_sun),0.),90.)*1.4,ag); }
  c*=u_tin; c=mix(c,c*vec3(.30,.38,.78),u_night); c=niebla(c,v_w,distance(v_w,u_cam),false); c=mix(c,mix(u_lejc,u_hor,.55),smoothstep(760.,1000.,r)); o=vec4(clamp(c,0.,6.),1.);
}`;

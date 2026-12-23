// El párpado de Nahu, en primerísimo plano. Es la transición de todo el juego y también la pantalla de carga: por eso no depende del motor (solo de un contexto WebGL2).
// Un ojo redondo hundido en la cara: los dos párpados giran sobre él como persianas, con su pelo mechón a mechón, su borde húmedo y sus cuatro pestañas gordas.
// Al abrirse, la cámara entra por el hueco: primero deslumbra y se ve borroso, y luego enfoca. Unidades: media altura de pantalla. x a la derecha, y arriba, z hacia quien mira.
// Lo usan la carga (despierta.js) y la interfaz (ui.js); al pasar de una a otra se hereda el estado y no se nota el relevo.
const { sin, cos, abs, min, max, floor, sqrt, PI, asin, atan2, hypot, exp } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const RX = 1.44, RY = .84, RZ = .74, Y0 = .10, FC = -.505, HUECO = 2.12; // radios del ojo, altura de los lagrimales, ángulo al cerrar, y cuánto se acerca la cámara al abrir
export const CO = { claro: hex('#ffab3e'), medio: hex('#f58c2c'), oscuro: hex('#cc6420'), crema: hex('#fbe6c4'), rosa: hex('#eaa3c6'), marron: hex('#6b2c14'), ceja: hex('#93441f'), mancha: hex('#5a2513') };
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ho = (x, y) => { const h = sin(x * 127.1 + y * 311.7) * 43758.5453; return h - floor(h); }, ru = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(ho(i, j), ho(i + 1, j), a), lerp(ho(i, j + 1), ho(i + 1, j + 1), a), b); };
const raya = x => Y0 + RY * sin(FC) * sqrt(max(0, 1 - (x / RX) ** 2)), oval = (x, y) => hypot(x / RX, (y - Y0) / RY);
const ROS = [[-1.70, .58, .15], [-1.92, .22, .13], [-1.60, .98, .13], [1.72, .62, .14], [1.95, .26, .14], [1.58, 1.02, .12], [-2.0, .80, .15], [2.04, .86, .13], [-1.96, -.16, .12], [2.0, -.12, .12]];
// qué pelo crece en cada punto (con el ojo cerrado): color, largo, ancho, hacia dónde y cuánto se levanta
const pelo = (x, y, z = .5) => {
  const q = oval(x, y), n = ru(x * 5 + 9, y * 5), n2 = ru(x * 13, y * 13 + 4), on = (ru(x * 2.1 + 30, y * 2.1) - .5) * 1.1;
  if (q < 1) { const d = y - raya(x), a = d >= 0 ? 1 : 2, m = abs(d), k = ss(.085, .03, m + (n2 - .5) * .03); let c = mix(CO.medio, CO.claro, clamp(ss(-.45, .45, y) + (n - .5) * .5)); c = mix(c, CO.oscuro, ss(.82, 1.02, q) * .6); c = mix(c, CO.marron, k * .8); return { s: a, c, l: lerp(.17, .06, ss(.22, .02, m)) * (.85 + n * .3), w: .0200, a: (a === 1 ? PI / 2 - x * .75 : -PI / 2 + x * .75) + on * .5, h: .46 }; }
  // el cerco del ojo es un pliegue: de su cresta el pelo cae hacia dentro, por encima del párpado, y hacia fuera
  const den = z < ss(1.17, 1.04, q) ? 1 : 0, cre = exp(-(((q - 1.11) / .07) ** 2)), ra = atan2((y - Y0) * 1.5 - .10, x); let c = mix(CO.crema, [.97, .80, .56], ss(1.13, 1.04, q) * .7), l = lerp(.18, .165, den), h = lerp(.55, .62, den) + cre * .5, w = .0215, a = den > .5 ? ra + PI + (x > 0 ? -.35 : .35) * (y > Y0 ? 1 : -1) : ra + on * .5; const e = ss(-.50, -.78, y + abs(x) * -.06 + (n - .5) * .16) * ss(2.1, 1.2, abs(x)); c = mix(c, CO.rosa, e * .82);
  const f = ss(1.32, 1.42, q + (n - .5) * .18) * ss(-.62, -.30, y + (n - .5) * .2); c = mix(c, mix(CO.medio, CO.claro, n), f); for (const [X, Y, R] of ROS) { const d = hypot(x - X, y - Y) / R + (n2 - .5) * .5; c = mix(c, d < .55 ? CO.oscuro : CO.mancha, ss(1.08, .92, d) * f); }
  const yb = 1.085 + x * .04 - x * x * .075, b = ss(-.17, -.12, y - yb + (n2 - .5) * .05) * ss(1.16, 1.0, abs(x + .04)); if (b > .5) { c = mix(CO.ceja, CO.marron, n); l = .26; h = .8; w = .024; a = PI / 2 - clamp(x * 1.15, -1.15, 1.15) + on * .4; }
  return { s: 0, c, l: l * (.85 + n * .35), w, a, h };
};
// ---- la superficie: lo mismo para la piel y para la raíz de cada pelo. s: 0 cara · 1 párpado de arriba · 2 de abajo
const SUP = `
uniform float u_gordo; uniform vec4 u_ang, u_cam, u_mov, u_bul; // [arriba, abajo, apretón, tiempo] [zoom, aspecto, x, y] [giro de arriba, giro de abajo, pestañas, respiración] [ojo que se mueve debajo: x, y, cuánto]
const float RX=${RX}, RY=${RY}, RZ=${RZ}, Y0=${Y0.toFixed(2)}, FC=${FC};
float zc(vec2 p){ float q=length(vec2(p.x/RX,(p.y-Y0)/RY)); return .20+.17*exp(-pow((q-1.11)/.15,2.))-.16*max(q-1.25,0.)-.50*smoothstep(1.02,.945,q)+.16*exp(-pow((p.y-1.06)/.17,2.))*smoothstep(1.7,.9,abs(p.x))+.10*exp(-dot(p-vec2(.0,-1.0),p-vec2(.0,-1.0))*1.6); }
// da posición, normal y las dos tangentes (a lo ancho y a lo alto). fuera: ya ha dado la vuelta por detrás
void sup(vec2 c, float s, out vec3 P, out vec3 N, out vec3 U, out vec3 V, out bool fuera){
  if(s<.5){ P=vec3(c,zc(c)); const float e=.02; N=normalize(vec3(zc(c-vec2(e,0.))-zc(c+vec2(e,0.)),zc(c-vec2(0.,e))-zc(c+vec2(0.,e)),2.*e)); U=normalize(vec3(1.,0.,0.)-N*N.x); V=cross(N,U); fuera=false; return; }
  float cu=sqrt(max(1.-c.x*c.x/(RX*RX),.0025)), f=asin(clamp((c.y-Y0)/(RY*cu),-1.,1.))+(s<1.5?u_ang.x:u_ang.y)-FC; P=vec3(c.x,Y0+RY*cu*sin(f),RZ*cu*cos(f)); N=normalize(P*vec3(1./(RX*RX),0.,1./(RZ*RZ))+vec3(0.,(P.y-Y0)/(RY*RY),0.)); V=normalize(vec3(0.,RY*cos(f),-RZ*sin(f))); U=normalize(cross(V,N)); fuera=cos(f)<-.05;
  vec2 d=P.xy-u_bul.xy; float b=u_bul.z*exp(-dot(d,d)*7.5); P+=N*b; N=normalize(N+vec3(d*b*15.,0.)*.75); // la bola del ojo, que se mueve soñando
}
vec3 borde(float x, float f, out vec3 N, out vec3 V){ float cu=sqrt(max(1.-x*x/(RX*RX),0.)); vec3 P=vec3(x,Y0+RY*cu*sin(f),RZ*cu*cos(f)); N=normalize(vec3(P.x/(RX*RX),(P.y-Y0)/(RY*RY),P.z/(RZ*RZ))+vec3(0.,0.,1e-3)); V=normalize(vec3(0.,RY*cos(f),-RZ*sin(f))); vec2 d=P.xy-u_bul.xy; return P+N*u_bul.z*exp(-dot(d,d)*7.5); }
vec4 pro(vec3 P){ vec2 q=(P.xy-u_cam.zw)*u_cam.x*(1.+.075*(P.z-.3)); return vec4(q.x/u_cam.y,q.y,-P.z*.22,1.); }
// hueco bajo el arco de la ceja, junto a los lagrimales y donde se juntan los dos párpados
float hueco(vec3 P, float s, float d){ float q=length(vec2(P.x/RX,(P.y-Y0)/RY)); return s<.5?mix(.62,1.,smoothstep(.96,1.10,q)):mix(.50,1.,smoothstep(1.0,.72,q+max(P.y-Y0,0.)*.12))*mix(s<1.5?.86:.74,1.,smoothstep(.0,s<1.5?.08:.12,d)); }`;
const LUZF = `
uniform vec3 u_luz, u_tras; uniform float u_amb; // color de la luz · la que entra por detrás al abrir · cuánto se ve
const vec3 SOL=vec3(-.42,.66,.62);`;
const PELOV = `#version 300 es
precision highp float;
layout(location=0) in vec2 a_c; layout(location=1) in vec4 a_r; layout(location=2) in vec4 a_d; layout(location=3) in vec3 a_k; // [a lo ancho, a lo largo] · [x, y, superficie, azar] · [ángulo, largo, ancho, levanta] · color
${SUP}
out vec3 v_n, v_t, v_c; out vec4 v_e; out vec3 v_a; flat out float v_h;
// lo que nace del filo de arriba. 3: pestaña, un pincel de pelo que se junta en la punta · 4: ribete de terciopelo · 5: el de abajo
void rizo(){
  float s=a_c.y, x=a_r.x, f=a_r.z>4.5?u_ang.y:u_ang.x; vec3 N,V, R=borde(x,f,N,V), D, E, P, B; float le=a_d.y*(.86+.28*fract(a_r.w*7.3));
  if(a_r.z<3.5){ float de=u_mov.z*(.8+.2*sin(x*5.)), ab=a_d.x; D=normalize(-V*(1.+de*.4)+N*(.42-de)+vec3(ab*.8,0.,0.)); E=normalize(N*.62+V*1.25+vec3(ab*1.5,0.,0.)); vec3 X=normalize(cross(D,N)), o=X*a_r.y+N*a_d.w; P=R+N*.02+D*le*s+E*le*.46*s*s+o*mix(1.,.40,s*s)*(1.+.22*sin(s*3.1416)); B=normalize(D+E*.92*s-o*1.); N=normalize(N*.6+o*14.); }
  else { float b=a_r.y; vec3 n=N*cos(b)+V*sin(b); R+=n*a_d.w*(1.-.45*pow(abs(x/RX),4.)); D=normalize(n*.75-V*(a_r.z>4.5?-.7:.7)+vec3((a_r.w-.5)*.6,0.,0.)); P=R+D*le*s; B=D; N=n; }
  vec3 l=normalize(cross(B,vec3(0.,0.,1.))+vec3(1e-4,0.,0.)); P+=l*a_c.x*a_d.z*u_gordo*(1.-.45*s*s); gl_Position=cos(f)<-.12?vec4(3.,3.,3.,1.):pro(P); v_n=N; v_t=B; v_c=a_k*(a_r.z<3.5?mix(.90,1.35,s*s):1.); v_e=vec4(a_c.x,s,l.xy); v_a=vec3(1.,a_r.z<3.5?s*le:.02,P.y); v_h=a_r.w;
}
void main(){
  if(a_r.z>2.5){ rizo(); return; }
  vec3 P,N,U,V; bool fu; sup(a_r.xy,a_r.z,P,N,U,V,fu); float s=a_c.y, w=a_r.z<.5?0.:a_r.z<1.5?u_mov.x:u_mov.y, d=abs(a_r.y-(Y0+RY*sin(FC)*sqrt(max(1.-a_r.x*a_r.x/(RX*RX),0.))));
  float viv=sin(u_ang.w*1.7+a_r.x*3.+a_r.y*2.+a_r.w*2.)*.05+sin(u_ang.w*.9+a_r.x*1.3)*.05, an=a_d.x+(a_r.w-.5)*.55+viv; vec3 T=U*cos(an)+V*sin(an);
  float le=a_d.y*(.80+.4*fract(a_r.w*7.3)), li=a_d.w*(.75+.6*fract(a_r.w*3.7))+abs(w)*.06+u_ang.z*.5; vec3 A=T*s+N*li*(s-.60*s*s)-V*clamp(w*.075,-.8,.8)*s*s, B=T+N*li*(1.-1.2*s)-V*clamp(w*.15,-1.6,1.6)*s;
  vec3 Q=P+A*le, t=normalize(B), l=normalize(cross(t,vec3(0.,0.,1.))+vec3(1e-4,0.,0.)); Q+=l*a_c.x*a_d.z*u_gordo*(1.-.45*s*s); gl_Position=fu?vec4(3.,3.,3.,1.):pro(Q);
  v_n=N; v_t=t; v_c=a_k; v_e=vec4(a_c.x,s,l.xy); v_a=vec3(hueco(P,a_r.z,d),a_r.z>.5?d:9.,P.y); v_h=a_r.w;
}`;
const PELOF = `#version 300 es
precision highp float;
in vec3 v_n, v_t, v_c; in vec4 v_e; in vec3 v_a; flat in float v_h; out vec4 o;
${LUZF}
float h1(float n){ return fract(sin(n*91.17+v_h*413.7)*4375.85); }
void main(){
  float s=v_e.y, x=v_e.x*1.9+v_h*3., i=floor(x), g=fract(x)-.5, L=.70+.30*h1(i), hw=.5*(1.-smoothstep(L-.50,L,s))+.5*smoothstep(.50,.2,s), fw=fwidth(x)*.6+.01; float a=clamp((hw-abs(g))/fw+.5,0.,1.); if(s>L||a<.05) discard; // cada mechón, cuatro hebras de distinto largo
  vec3 N=normalize(v_n+vec3(v_e.zw,0.)*(g*.7+v_e.x*.40)), T=normalize(v_t), H=normalize(SOL+vec3(0.,0.,1.)); float th=dot(T,H), sp=pow(max(1.-th*th,0.),14.), di=clamp(dot(N,SOL)*.72+.28,0.,1.), ra=mix(.60,1.,smoothstep(.0,.70,s))*mix(.45,1.,v_a.x);
  vec3 c=v_c*(.94+.12*h1(i+7.))*mix(vec3(.86,.70,.66),vec3(1.05,1.03,1.0),smoothstep(.05,.8,s)); vec3 l=(vec3(.52,.42,.44)+vec3(.72,.68,.56)*di)*ra; c=c*l+sp*ra*di*.13*mix(vec3(1.,.95,.82),v_c*2.,.35);
  c+=v_c*vec3(1.0,.50,.22)*u_tras*(exp(-v_a.y*9.)*1.35+.10*step(v_a.y,8.)); o=vec4(min(c*u_luz,1.),a);
}`;
// la piel de debajo, para que entre mechón y mechón no se vea el otro lado
const PIELV = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_r; layout(location=1) in vec3 a_k;
${SUP}
out vec3 v_c; out vec3 v_n; out vec2 v_a; out float v_z;
void main(){ vec3 P,N,U,V; bool fu; sup(a_r.xy,a_r.z,P,N,U,V,fu); float d=abs(a_r.y-(Y0+RY*sin(FC)*sqrt(max(1.-a_r.x*a_r.x/(RX*RX),0.)))); gl_Position=pro(P-N*.012); v_c=a_k; v_n=N; v_a=vec2(hueco(P,a_r.z,d),a_r.z>.5?d:9.); v_z=a_r.z<.5?1.:P.z; }`;
const PIELF = `#version 300 es
precision highp float;
in vec3 v_c; in vec3 v_n; in vec2 v_a; in float v_z; out vec4 o;
${LUZF}
void main(){ if(v_z<-.02) discard; float di=clamp(dot(normalize(v_n),SOL)*.62+.38,0.,1.); vec3 c=v_c*vec3(.86,.70,.66)*(vec3(.40,.32,.32)+vec3(.42,.38,.32)*di)*v_a.x; c+=v_c*vec3(1.,.4,.16)*u_tras*exp(-v_a.y*9.)*.8; o=vec4(min(c*u_luz,1.),1.); }`;
// el borde húmedo y las pestañas: tubos. a_t: [a lo largo, vuelta, tipo, pestaña] tipo 0 borde de arriba · 1 borde de abajo · 2 pestaña · 3 su sombra
const TUBOV = `#version 300 es
precision highp float;
layout(location=0) in vec4 a_t; layout(location=1) in vec4 a_q; // [dónde nace, largo, grueso, abanico]
${SUP}
out vec3 v_n, v_p; out vec4 v_t;
void main(){
  vec3 N,V,P,n; float al=1.;
  if(a_t.z<1.5){ float x=a_t.x*RX*.998, up=a_t.z<.5?1.:0., f=mix(u_ang.y,u_ang.x,up), g=mix(.012,.024,up)*(1.-.55*pow(abs(a_t.x),4.)), b=a_t.y*6.2832; P=borde(x,f,N,V); n=N*cos(b)+V*sin(b); P+=n*g+N*.012+V*g*mix(-.55,.30,up); if(cos(f)<0.) al=0.; }
  else {
    float s=a_t.x, b=a_t.y*6.2832, x=a_q.x, f=u_ang.x; vec3 R=borde(x,f,N,V); R+=N*.03; float ab=a_q.w, de=u_mov.z*(.8+.2*sin(x*5.)), le=a_q.y;
    vec3 D=normalize(-V*(1.+de*.4)+N*(.42-de)+vec3(ab*.8,0.,0.)), E=normalize(N*.62+V*1.25+vec3(ab*1.5,0.,0.)); P=R+D*le*s+E*le*.46*s*s; vec3 T=normalize(D+E*.92*s), X=normalize(cross(T,vec3(0.,.3,1.))), Y=cross(X,T);
    float r=a_q.z*sqrt(max(1.-pow(s,2.2),0.))*mix(1.,.42,s)*(1.+.30*exp(-s*8.)); if(a_t.z>2.5){ P.xy+=vec2(.030,-.034)*(.4+s); P.z=mix(P.z,RZ*.99,.55)+.05; n=vec3(0.,0.,1.); P+=X*cos(b)*r*2.1; v_t=vec4(s,cos(b),3.,al); } else { n=X*cos(b)+Y*sin(b); P+=n*r; } if(cos(f)<-.2) al=0.;
  }
  v_n=n; v_p=P; v_t=vec4(a_t.x,a_t.z>2.5?cos(a_t.y*6.2832):a_t.y,a_t.z,al); gl_Position=al<.5?vec4(3.,3.,3.,1.):pro(P);
}`;
const TUBOF = `#version 300 es
precision highp float;
in vec3 v_n, v_p; in vec4 v_t; out vec4 o;
${LUZF}
void main(){
  if(v_t.z>2.5){ float a=(1.-v_t.y*v_t.y)*.42*smoothstep(1.,.55,v_t.x)*smoothstep(0.,.12,v_t.x)*u_amb; o=vec4(vec3(.16,.04,.03)*a,a); return; }
  vec3 N=normalize(v_n), H=normalize(SOL+vec3(0.,0.,1.)); float di=clamp(dot(N,SOL)*.6+.4,0.,1.), sp=pow(max(dot(N,H),0.),mix(70.,34.,step(1.5,v_t.z))), fr=pow(1.-max(N.z,0.),2.5);
  vec3 b=v_t.z<1.5?vec3(.34,.125,.062):mix(vec3(.32,.115,.058),vec3(.42,.17,.09),v_t.x), c=b*(vec3(.50,.44,.46)+vec3(.86,.78,.66)*di)+vec3(1.,.86,.70)*sp*(v_t.z<1.5?.16:.22)+vec3(.62,.34,.26)*fr*.22; c+=vec3(1.,.55,.26)*u_tras*fr*.9; o=vec4(min(c*u_luz,1.),1.);
}`;
// lo que hay entre el ojo y la escena: la sombra que echan los párpados y el deslumbre de recién despierto
const SOMV = `#version 300 es
precision highp float;
layout(location=0) in vec2 v; uniform vec4 u_cam; out vec2 p; void main(){ gl_Position=vec4(v,.9,1.); p=vec2(v.x*u_cam.y,v.y)/u_cam.x+u_cam.zw; }`;
const SOMF = `#version 300 es
precision highp float;
in vec2 p; uniform vec4 u_ang; uniform float u_amb, u_des; out vec4 o; const float RX=${RX}, RY=${RY}, Y0=${Y0.toFixed(2)};
void main(){ float cu=sqrt(max(1.-p.x*p.x/(RX*RX),0.)), a=Y0+RY*cu*sin(u_ang.x), b=Y0+RY*cu*sin(u_ang.y), q=length(vec2(p.x/RX,(p.y-Y0)/RY)); float s=max(max(smoothstep(.34,-.02,a-p.y)*.62,smoothstep(.16,-.02,p.y-b)*.34),smoothstep(.72,1.02,q)*.55)*u_amb, d=u_des*(1.-.45*smoothstep(.1,1.1,q)); o=vec4(vec3(.10,.03,.05)*s*(1.-d)+vec3(1.,.94,.82)*d,1.-(1.-s)*(1.-d)); }`;
// las zetas: cojines de raso con su pespunte. Sin aire son un retal plano; según se llenan, se hinchan. El borde queda hundido entre el pelo
const ZETAV = `#version 300 es
precision highp float;
layout(location=0) in vec2 v; uniform vec4 u_cam, u_z, u_g; out vec2 p, w; // u_z: [x, y, tamaño, giro] sobre el párpado · u_g: [aire, opacidad, altura, estira]
void main(){ p=v*1.7; float c=cos(u_z.w), s=sin(u_z.w); vec2 q=p*u_z.z*vec2(1./u_g.w,u_g.w); q=vec2(q.x*c-q.y*s,q.x*s+q.y*c)+u_z.xy; w=q; q=(q-u_cam.zw)*u_cam.x; gl_Position=vec4(q.x/u_cam.y,q.y,0.,1.); }`;
const ZETAF = `#version 300 es
precision highp float;
in vec2 p, w; uniform vec4 u_z, u_g; out vec4 o; const float RX=${RX}, RY=${RY}, RZ=${RZ}, Y0=${Y0.toFixed(2)};
${LUZF}
float se(vec2 q, vec2 a, vec2 b){ vec2 d=b-a, e=q-a; return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.)); }
float zd(vec2 q){ float a=se(q,vec2(-.50,.52),vec2(.48,.52)), b=se(q,vec2(.48,.52),vec2(-.48,-.52)), c=se(q,vec2(-.48,-.52),vec2(.50,-.52)); float k=26.; return -log(exp(-k*a)+exp(-k*b)+exp(-k*c))/k; }
void main(){
  float ai=u_g.x, h=u_g.z, R=mix(.15,.262,ai), c=cos(u_z.w), s=sin(u_z.w), px=fwidth(p.x)*1.2; vec2 of=vec2(.05,-.10)*mix(.35,1.,ai)+vec2(.10,-.24)*min(h*3.,1.6); of=vec2(of.x*c+of.y*s,-of.x*s+of.y*c); float d=zd(p), sm=smoothstep(R+.16+h*.5,R-.13-h*.4,zd(p-of))*mix(.50,.16,min(h*3.,1.))*u_g.y*u_amb;
  float al=smoothstep(R+px,R-px,d), t=clamp(d/R,0.,1.); vec3 col=vec3(0.); if(al>0.){ const float e=.012; vec2 g=vec2(zd(p+vec2(e,0.))-zd(p-vec2(e,0.)),zd(p+vec2(0.,e))-zd(p-vec2(0.,e)))/(2.*e); g=vec2(g.x*c-g.y*s,g.x*s+g.y*c); vec3 N=normalize(vec3(g*pow(t,mix(5.,1.5,ai))*mix(.6,1.7,ai),1.)), H=normalize(SOL+vec3(0.,0.,1.)); // hinchada: la normal cae hacia el borde
    float di=clamp(dot(N,SOL)*.66+.34,0.,1.), sp=pow(max(dot(N,H),0.),46.), arr=.5+.5*sin((p.x*7.+p.y*3.)+sin(p.y*11.)*1.2); vec3 b=mix(mix(vec3(.36,.24,.56),vec3(.47,.33,.74),.5+.5*p.y),mix(vec3(.50,.33,.90),vec3(.76,.62,1.),smoothstep(-.7,.7,p.y)),ai); col=b*(vec3(.50,.42,.58)+vec3(.86,.80,.72)*di)*(1.-.10*arr*(1.-t))+vec3(1.,.95,.98)*sp*.75*ai+vec3(.75,.55,1.)*pow(1.-N.z,2.)*.35*ai;
    float cu=smoothstep(.055+px,.03,abs(d-R+.045)), pu=smoothstep(.2,.45,abs(fract((atan(p.y,p.x)*3.1831+p.x*3.))-.5)); col=mix(col,vec3(1.,.96,.90)*(.55+.5*di),cu*pu*mix(.35,.8,ai)); }
  float zs=RZ*sqrt(max(1.-w.x*w.x/(RX*RX)-(w.y-Y0)*(w.y-Y0)/(RY*RY),0.)); gl_FragDepth=al>.5?.5-.11*(zs+h+mix(.115,.055,ai)+u_z.z*mix(.10,.9,ai)*sqrt(max(1.-t*t,0.))):.05; al*=u_g.y; float a=al+sm*(1.-al); o=vec4(min(col*u_luz,1.)*al,a);
}`;
const PES = [-1.08, -.72, -.36, 0, .36, .72, 1.08]; // siete pestañas gordas
// la geometría entera, sin tocar la gráfica: se calcula una vez y la carga se la pasa hecha al juego
export function siembra() {
  const r = azar(7), D = [], paso = .0245, S = [], J = [], T = [], K = [];
  // mechones: repartidos en rejilla movida, para que no haya calvas
  for (let y = -1.16; y < 1.16; y += paso) for (let x = -2.04; x < 2.04; x += paso) { const X = x + r() * paso * 1.5, Y = y + r() * paso * 1.5, p = pelo(X, Y, r()); if (p.s === 0 && oval(X, Y) < .975) continue; const to = .91 + r() * .16; D.push([X, Y, p.s, r(), p.a, p.l, p.w, p.h, ...p.c.map((v, i) => clamp(v * (i ? to : (1 + to) / 2)))]); }
  for (let i = D.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)), q = D[i]; D[i] = D[j]; D[j] = q; } // barajados: si el equipo va justo se pintan menos, y se nota por igual en todas partes
  for (const [i, x] of PES.entries()) for (let k = 0; k < 74; k++) { const a = r() * 6.2832, q = sqrt(r()), c = mix(CO.marron, [.20, .07, .03], .35 + r() * .5); D.unshift([x + sin(i * 9) * .015, cos(a) * q * .034, 3, r(), x * .85 + sin(i * 7.1) * .04, .35 - abs(x) * .08 + sin(i * 5.3) * .012, .0125, sin(a) * q * .024, ...c]); }
  for (let k = 0; k < 4400; k++) { const b = r() * 6.2832, ab = k % 2 === 0; D.unshift([(r() * 2 - 1) * RX * .995, b, ab ? 5 : 4, r(), 0, ab ? .050 : .056, .0145, ab ? .020 : .028, ...mix(CO.marron, [.22, .08, .035], .3 + r() * .5)]); }
  // piel: la cara con su agujero, y los dos párpados
  const malla = (nu, nv, f) => { const o = S.length / 6; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y, s] = f(i / nu, j / nv), q = pelo(x, s === 1 ? max(y, raya(x) + .001) : s === 2 ? min(y, raya(x) - .001) : y); S.push(x, y, s, ...q.c); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; J.push(a, a + 1, b + 1, a, b + 1, b); } };
  malla(96, 20, (u, v) => { const a = u * 2 * PI, k = lerp(.945, 2.1, v ** 1.6); return [cos(a) * RX * k, Y0 + sin(a) * RY * k, 0]; }); for (const s of [1, 2]) malla(56, 26, (u, v) => { const x = (u * 2 - 1) * RX * .999, cu = sqrt(1 - (x / RX) ** 2), f = lerp(FC, s === 1 ? PI / 2 : -PI / 2, v); return [x, Y0 + RY * cu * sin(f), s]; });
  // filos, y la sombra de cada pestaña
  const tubo = (n, m, z, q) => { const o = T.length / 8; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) T.push(z < 2 ? i / n * 2 - 1 : i / n, j / m, z, 0, ...q); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; K.push(a, b, b + 1, a, b + 1, a + 1); } };
  for (const x of PES) tubo(10, 2, 3, [x, .35 - abs(x) * .07, .026, x * .85]); const nz = K.length; tubo(72, 10, 0, [0, 0, 0, 0]); tubo(72, 8, 1, [0, 0, 0, 0]);
  return { fijos: PES.length * 74 + 4400, D: new Float32Array(D.flat()), S: new Float32Array(S), J: new Uint16Array(J), T: new Float32Array(T), K: new Uint16Array(K), nz };
}
// el estado, aparte: es lo que hereda el juego de la carga. k: 0 abierto · 1 cerrado. des: deslumbre. foc: lo borroso que se ve. cer: segundos que lleva cerrado
export const nace = (k = 1) => ({ t: 0, k, w: [0, 0], pes: [0, 0], gol: [0, 0], a: null, mira: [0, 0, 0, 0, 1], des: 0, foc: k, cer: 0 });
const LADO = [-1, -1, 1, -1, -1, 1, 1, 1], SEG = 5;
export class Parpado {
  constructor(g, geo = siembra(), e = nace()) {
    this.g = g; this.geo = geo; this.e = e; this.cal = 1; const P = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(q)); g.attachShader(p, q); g.deleteShader(q); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a.slice(2)] = g.getUniformLocation(p, a); } return { p, u }; };
    this.P = { pelo: P(PELOV, PELOF), piel: P(PIELV, PIELF), tubo: P(TUBOV, TUBOF), som: P(SOMV, SOMF), zeta: P(ZETAV, ZETAF) }; this.bufs = []; const buf = (d, t = g.ARRAY_BUFFER) => { const b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, d, g.STATIC_DRAW); this.bufs.push(b); return b; }, vao = f => { const v = g.createVertexArray(); g.bindVertexArray(v); f(); g.bindVertexArray(null); return v; }, at = (i, n, st = 0, of = 0, div = 0) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, st, of); if (div) g.vertexAttribDivisor(i, 1); };
    const C = [], I = []; for (let i = 0; i <= SEG; i++) C.push(-1, i / SEG, 1, i / SEG); for (let i = 0; i < SEG; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); this.n = geo.D.length / 11;
    this.vp = vao(() => { buf(new Float32Array(C)); at(0, 2); buf(geo.D); at(1, 4, 44, 0, 1); at(2, 4, 44, 16, 1); at(3, 3, 44, 32, 1); buf(new Uint16Array(I), g.ELEMENT_ARRAY_BUFFER); });
    this.vs = vao(() => { buf(geo.S); at(0, 3, 24, 0); at(1, 3, 24, 12); buf(geo.J, g.ELEMENT_ARRAY_BUFFER); }); this.vt = vao(() => { buf(geo.T); at(0, 4, 32, 0); at(1, 4, 32, 16); buf(geo.K, g.ELEMENT_ARRAY_BUFFER); }); this.vq = vao(() => { buf(new Float32Array(LADO)); at(0, 2); });
  }
  free() { const g = this.g; for (const v of [this.vp, this.vs, this.vt, this.vq]) g.deleteVertexArray(v); this.bufs.forEach(b => g.deleteBuffer(b)); for (const q of Object.values(this.P)) g.deleteProgram(q.p); }
  // el de arriba hace casi todo el camino; el de abajo acude al final. z: lo que se acerca la cámara al hueco
  pose(k) { return { ar: lerp(PI / 2, FC, ss(0, .96, k) * .35 + k * .65), ab: lerp(-PI / 2, FC, ss(.25, 1, k) ** 1.2), z: lerp(HUECO, 1, ss(0, 1, k) * .6 + k * .4) }; }
  aprieta(v = 9) { this.e.gol[1] += v; } // apretar los ojos: la cara entera se encoge y vuelve
  paso(k, dt) {
    const e = this.e, p = this.pose(k), a = e.a || [p.ar, p.ab], v = dt > 1e-4 ? [(p.ar - a[0]) / dt, (p.ab - a[1]) / dt] : [0, 0], abre = k < e.k; dt = clamp(dt, 0, .05); e.t += dt; if (k >= 1 && e.k < 1) this.aprieta(min(15, 5 + abs(e.w[0]) * .8)); else if (k < 1 && e.k >= 1) this.aprieta(7); e.a = [p.ar, p.ab]; const f = 1 - exp(-dt * 26); for (const i of [0, 1]) e.w[i] += (clamp(v[i], -16, 16) - e.w[i]) * f;
    // las pestañas van con retraso, y al cerrar de golpe la cara entera rebota
    const n = max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { e.pes[1] += (-e.w[0] * 3.4 - e.pes[0] * 260 - e.pes[1] * 15) * h; e.pes[0] += e.pes[1] * h; e.gol[1] += (-e.gol[0] * 520 - e.gol[1] * 21) * h; e.gol[0] += e.gol[1] * h; }
    // debajo del párpado el ojo sueña: se queda quieto, da dos o tres tirones y se vuelve a quedar quieto
    const m = e.mira; m[4] -= dt; if (m[4] <= 0) { const q = sin(e.t * 3.7) * 9999, z = q - floor(q); m[2] = (z - .5) * 1.1; m[3] = -.02 + (z * 7 % 1 - .5) * .24; m[4] = z * 13 % 1 < .62 ? .13 + z * .12 : .8 + z * 1.4; } const c = 1 - exp(-dt * 24); m[0] += (m[2] - m[0]) * c; m[1] += (m[3] - m[1]) * c;
    // a oscuras la pupila se dilata: al abrir, primero todo es luz y luego se enfoca
    e.cer = k >= 1 ? e.cer + dt : 0; e.des = k >= 1 ? min(1, e.des + dt * 4) : e.des * exp(-dt * (abre || k <= 0 ? 6.5 : 14)); e.foc = k > e.k ? max(e.foc, ss(.08, .8, k)) : max(e.foc * exp(-dt * 6), ss(.35, 1, k)); e.k = k; return e;
  }
  // cam: [aumento, aspecto, centro x, centro y]
  vista(asp, p = this.pose(this.e.k)) { const e = this.e, k = e.k, re = sin(e.t * 1.9) * .012; return { re, cam: [p.z * max(1, asp / 1.80) * (1 + e.gol[0] * .26 * k + re * .35 * k), asp, 0, lerp(Y0, .02 + re * .5, ss(.1, 1, k))] }; }
  // de la pantalla (x: ±aspecto, y: ±1) al plano del ojo, y cuánto mide allí
  en(X, Y, asp) { const c = this.vista(asp).cam; return [X / c[0] + c[2], Y / c[0] + c[3], 1 / c[0]]; }
  get visto() { return this.e.k > .001 || this.e.des > .012; }
  // o: {asp, luz: color de la luz, tras: la que entra por la rendija, zetas: [{x, y, k: tamaño, g: giro, aire, a, h: altura, e: estira}]}
  draw({ asp, luz = [1, 1, 1], tras, zetas } = {}) {
    const g = this.g, e = this.e, k = e.k, p = this.pose(k), t = e.t, go = e.gol[0], { re, cam } = this.vista(asp, p), q = clamp(go, -.5, .5) * .42 * k, des = e.des * (k >= 1 ? 0 : ss(1, .55, k)) * .62, tr = tras || [.9, .62, .36].map(v => v * e.des * ss(1, .9, k) * ss(.2, .6, k));
    const usa = P => { const u = P.u; g.useProgram(P.p); g.uniform4f(u.ang, p.ar - q, p.ab - q, clamp(abs(go) * 1.4, 0, .5), t); g.uniform4f(u.cam, ...cam); g.uniform4f(u.mov, e.w[0], e.w[1], clamp(e.pes[0], -.7, .7), re); g.uniform4f(u.bul, e.mira[0], e.mira[1] + .06, .11 * ss(.35, 1, k), 0); g.uniform3f(u.luz, ...luz); g.uniform3f(u.tras, ...tr); g.uniform1f(u.amb, 1); g.uniform1f(u.des, des); g.uniform1f(u.gordo, 1 / sqrt(this.cal)); };
    g.disable(g.CULL_FACE); g.disable(g.POLYGON_OFFSET_FILL); g.disable(g.SCISSOR_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.disable(g.DEPTH_TEST); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); if (k < .995) { usa(this.P.som); g.bindVertexArray(this.vq); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    if (k > .02) {
      g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); usa(this.P.piel); g.bindVertexArray(this.vs); g.drawElements(g.TRIANGLES, this.geo.J.length, g.UNSIGNED_SHORT, 0);
      usa(this.P.tubo); g.bindVertexArray(this.vt); g.drawElements(g.TRIANGLES, this.geo.K.length - this.geo.nz, g.UNSIGNED_SHORT, this.geo.nz * 2);
      g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); usa(this.P.pelo); g.bindVertexArray(this.vp); g.drawElementsInstanced(g.TRIANGLES, SEG * 6, g.UNSIGNED_SHORT, 0, floor(lerp(this.geo.fijos, this.n, this.cal))); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.enable(g.BLEND);
      g.depthMask(false); usa(this.P.tubo); g.bindVertexArray(this.vt); g.drawElements(g.TRIANGLES, this.geo.nz, g.UNSIGNED_SHORT, 0);
    }
    if (zetas?.length) { usa(this.P.zeta); const u = this.P.zeta.u; g.uniform1f(u.amb, ss(.5, 1, k)); g.bindVertexArray(this.vq); for (const q of zetas) { if (q.k < .004 || q.a <= .004) continue; g.uniform4f(u.z, q.x, q.y, q.k, q.g || 0); g.uniform4f(u.g, q.aire ?? 1, q.a ?? 1, q.h || 0, q.e ?? 1); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } }
    g.depthMask(true); g.disable(g.BLEND); g.bindVertexArray(null);
  }
}

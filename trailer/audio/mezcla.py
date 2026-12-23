# La mezcla del tráiler: python mezcla.py maqueta|final   → ../montaje/mezcla.wav   (lee ../montaje.json: los tiempos son los mismos que los de la imagen)
import numpy as np, subprocess, json, os, sys, wave
SR=48000; A=os.path.dirname(os.path.abspath(__file__)); CAL=sys.argv[1] if len(sys.argv)>1 else 'maqueta'; M=json.load(open(A+'/../montaje.json')); N=int(M['dur']*SR)+SR; C={c['n']:c for c in M['cortes']}; T=lambda n:C[n]['t']; FIN=lambda n:C[n]['t']+C[n]['dur']; db=lambda x:10**(x/20)
_c={}
def lee(f,a=0,b=None):
    f=f if os.path.isabs(f) else os.path.join(A,f)
    if not os.path.exists(f): f=f[:-4]+'.mp3'   # en el repositorio solo van los mp3 de las tomas elegidas
    if f not in _c: _c[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(np.float64)
    x=_c[f]; return x[int(a*SR):(int(b*SR) if b else None)].copy()
def borde(x,e=.004,s=.012):
    n=min(len(x)//2,int(e*SR)); m=min(len(x)//2,int(s*SR))
    if n: x[:n]*=np.sin(np.linspace(0,np.pi/2,n))[:,None]**2
    if m: x[-m:]*=np.cos(np.linspace(0,np.pi/2,m))[:,None]**2
    return x
def pon(B,x,t,g=0):
    i=int(round(t*SR)); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(B)-i)
    if n>0: B[i:i+n]+=x[:n]*db(g)
def filtra(x,fn): # curva de ecualización en dB por frecuencia, sin mover la fase
    n=len(x); m=1<<int(np.ceil(np.log2(n+SR//2))); f=np.fft.rfftfreq(m,1/SR); return np.fft.irfft(np.fft.rfft(x,m,axis=0)*db(fn(f))[:,None],m,axis=0)[:n]
alto=lambda f,c,p=2: -10*np.log10(1+(c/np.maximum(f,1e-3))**(2*p)); bajo=lambda f,c,p=2: -10*np.log10(1+(f/c)**(2*p)); camp=lambda f,c,g,q=1.0: g*np.exp(-(np.log2(np.maximum(f,1)/c)/(1/q))**2*2)
rng=np.random.default_rng(3)
def sala(x,seg=1.6,corte=4200,pre=.012): # cola de sala: ruido que se apaga
    n=int(seg*SR); r=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*6.9/seg)[:,None]; r=filtra(r,lambda f:bajo(f,corte)+alto(f,180)); r/=np.sqrt((r**2).sum(0))[None]; m=1<<int(np.ceil(np.log2(len(x)+n))); y=np.fft.irfft(np.fft.rfft(x,m,axis=0)*np.fft.rfft(r,m,axis=0),m,axis=0)[:len(x)+n]; k=int(pre*SR); return np.concatenate([np.zeros((k,2)),y])
def env(x,w=.010): # nivel por bloques de 1 ms
    b=SR//1000; m=len(x)//b; p=(x[:m*b].reshape(m,b,2)**2).mean((1,2)); k=max(1,int(w*1000)); c=np.cumsum(np.concatenate([[0],p])); i=np.arange(m); a=np.maximum(0,i-k); return np.sqrt((c[i+1]-c[a])/(i+1-a)+1e-14)
def sigue(o,sube,baja): # objetivo → curva suave (constantes en s)
    y=np.empty_like(o); v=o[0]; a=1-np.exp(-1/(sube*1000)); b=1-np.exp(-1/(baja*1000))
    for i,q in enumerate(o): v+=(q-v)*(a if q<v else b); y[i]=v
    return y
def aplica(x,g): b=SR//1000; i=np.arange(len(x))/b; return x*np.interp(i,np.arange(len(g)),g)[:,None]
def comprime(x,um=-22,r=3,at=.006,re=.12): e=20*np.log10(env(x)); g=np.where(e>um,(um-e)*(1-1/r),0.); return aplica(x,db(sigue(g,at,re)))
voz_db=lambda x:(lambda e:10*np.log10((e[e>e.max()*.12]**2).mean()))(env(x,.03))

VO=np.zeros((N,2)); MU=np.zeros((N,2)); JU=np.zeros((N,2)); FX=np.zeros((N,2)); LI=np.zeros((N,2)) # voz · música · juego · efectos · lo que no se aparta
# ---- la voz
SUS={'voz2/bosco_n17.wav':-25,'voz2/b_n18b.wav':-19}
for v in M['voz']:
    x=lee(v['f'],v.get('a') or 0,v.get('b')); x=borde(x,.006,v.get('sale') or .03); x=filtra(x,lambda f:alto(f,75,3)+camp(f,190,1.2)+camp(f,3200,1.8)+camp(f,7200,-1.5)); x*=db(SUS.get(v['f'],-18.5)-voz_db(x)+v.get('g',0)); pon(VO,comprime(x,-20,2.6),v['t'])
# ---- la música
def gira(x,t0,t1,v1): # se queda sin cuerda: la velocidad cae de 1 a v1 entre t0 y t1
    n=len(x); t=np.arange(n)/SR; u=np.clip((t-t0)/(t1-t0),0,1); v=1+(v1-1)*u**1.6; p=np.cumsum(v)-v[0]; i=np.minimum(p.astype(int),n-2); f=(p-i)[:,None]; return x[i]*(1-f)+x[i+1]*f
cu=lee('musica/cu_b.wav'); W0=T('golpe')+.186-17.241; cu=gira(cu,24.3,31.6,.33); n=len(cu); t=np.arange(n)/SR; cu*=np.interp(t,[0,29.0,31.0,31.9],[1,1,.5,0])[:,None]; pon(MU,filtra(comprime(cu,-24,2.2,.03,.5),lambda f:camp(f,3600,-1.5)),W0,3.0)
suave=lambda f:camp(f,3700,-3.2,.8)+camp(f,90,1.2)
for m in M['musica']:
    x=lee(m['f'],m['a'],m['b'])
    if m['bus']=='charanga':
        x=filtra(x,suave)
        if m.get('bis'): # repite un tramo de cuatro compases: la armonía da la vuelta justo ahí
            a,b=[int((q-m['a'])*SR) for q in m['bis']]; k=int(.012*SR); w=np.linspace(0,1,k)[:,None]; y=np.concatenate([x[:b],x[a:]]); y[b-k:b]=x[b-k:b]*np.sqrt(1-w)+x[a-k:a]*np.sqrt(w); x=y
        pon(MU,borde(x,.002,.02),m['t'],-3.4)
    else: pon(MU,borde(x,.01,m.get('sale') or .3),m['t'],3.5)
# al llegar a la búho, la banda da el golpe y se calla: cola de sala
i=int(T('final')*SR)+int(.10*SR); k=int(.10*SR); col=np.zeros((k*2,2)); col[:]=MU[i-k:i+k]; MU[i:i+k]*=np.linspace(1,0,k)[:,None]**2; fin=int(T('titulo')*SR); MU[i+k:fin]=0; pon(MU,sala(col,2.4),T('final')+.03,-1.5)
# dentro de la boca y debajo del agua, la música llega como llegaría
def tapa(a,b,c,g=0,en=.05,sa=.05,eco=0):
    i,j=int(a*SR),int(b*SR); p=int(.4*SR); z=MU[max(0,i-p):j+p].copy(); y=filtra(z,lambda f:bajo(f,c,2)); 
    if eco: y=y*.8+sala(z,1.3,1400)[:len(y)]*eco
    q=(np.arange(len(z))+max(0,i-p))/SR; m=np.clip((q-a)/en,0,1)*np.clip((b-q)/sa,0,1); MU[max(0,i-p):j+p]=z*(1-m)[:,None]+y*m[:,None]*db(g)
tapa(T('abierta')-.02,FIN('abierta'),620,2.5,.04,.03,.35); tapa(T('tapon')+.42,FIN('tapon'),760,2,.12,.04)
# ---- el juego: su propio sonido, corte a corte
G={'valle':-8,'vecina':-8,'abuelo':-7,'hamaca':-9,'buho':-6,'pizarra':-5,'acecho':-6,'golpe':1,'sol':-5,'sorbona':-3,'tiron':-2,'ojos':0,'saco':-1,'bostezo':-3,'gavilan':-2,'despierta':0,'dos':-3,'bandas':0,'tigre':1,'corre1':-5,'corre2':-5,'corre3':-6,'cama':-6,'molinete':2,'banera':-6,'tapon':0,'picado':2,'boca':-6,'abierta':-2,'planeo':-6,'aleteo':-5,'felino':2,'combo':2,'pipas':1,'reloj':2,'trompa':1,'moka':1,'tenor':1,'octavio':2,'dormido':-1,'fiesta':1,'carrera':-3,'ovejas':-1,'calcetines':0,'siesta':-4,'nubes':-5,'aspira':0,'azotea':0,'final':-1,'titulo':0,'otra':-1}
for c in M['cortes']:
    f=f"{A}/../montaje/{CAL}/{c['n']}.wav"
    if not c['toma'] or not os.path.exists(f): 
        if c['toma']: print('sin sonido:',c['n'])
        continue
    x=lee(f); d=int(c['dur']*SR); p=np.abs(x[:d+1]).max() if len(x) else 0
    if p<.004: continue
    x=x[:d+int(.55*SR)]; q=np.ones(len(x)); s=np.arange(len(x)-d); q[d:]=np.exp(-s/SR/.11); x=borde(x*q[:,None],.002,.05); g=max(-14,min(12,-5.5-20*np.log10(p)))+G.get(c['n'],0); pon(JU,x,c['t'],g)
# ---- efectos
E=lambda f,t,g=0,a=0,b=None,e=.004,s=.05:pon(FX,borde(lee(f,a,b),e,s),t,g)
pon(LI,borde(lee(os.path.expanduser('~/dev/sideprojects/gavilanbe-logo/be/audio/presentacion.wav'),0,5.9),.002,.7),0,-.5)
E('fx/x_rafaga2.wav',T('valle')+.05,-17)
ch=lee('fx/x_chicharras.wav'); ch=np.concatenate([ch,ch,ch]); 
def cama(a,b,g,e=.5,s=.3): pon(FX,borde(ch[:int((b-a)*SR)].copy(),e,s),a,g)
cama(T('valle')+.3,T('hamaca')+1,-30,1.5,.8); cama(T('gavilan')+2.4,T('bandas')+.9,-25,.4,.8); cama(T('dormido')+.12,M['DES'],-19,.25,.05)
E('fx/x_golpazo.wav',T('golpe')+.36,-9); E('fx/x_rafaga1.wav',T('saco')+.02,-12)
E('voz2/s_ronca2.wav',T('gavilan')+2.35,-9,.0,1.25,.05,.12); E('voz2/s_ronca2.wav',T('despierta')+2.20,-10,.15,.75,.03,.06)
H=M['H0']; ro=lee('fx/x_redoble.wav'); pon(FX,borde(ro.copy(),.05,.004),H-len(ro)/SR,-6); lo=lee('fx/x_losas.wav'); pon(FX,borde(lo.copy(),.05,.02),H-.80-.0,-11); E('fx/x_revienta.wav',H-.03,-6)
for n,f,g,o in [('tigre',1,-13,-.05),('corre1',2,-15,-.12),('cama',2,-12,1.45),('picado',2,-11,-.05),('faro',2,-13,-.1),('planeo',1,-13,-.1),('felino',1,-13,-.06),('carrera',2,-14,-.1),('calcetines',1,-15,-.1),('nubes',2,-14,-.1),('azotea',2,-13,.75)]: E(f'fx/x_rafaga{f}.wav',T(n)+o,g)
bo=lee('fx/x_boca.wav'); pon(FX,borde(bo[:int((C['abierta']['dur']+.1)*SR)].copy(),.08,.12),T('abierta'),-13)
E('fx/x_golpazo.wav',M['SEC']-.02,-7)
for s in M['sfx']: E(s['f'],s['t'],s.get('g',0),s.get('a',0),s.get('b'),.05,.1)
tb=lee('fx/x_timbal.wav'); L=4.72; pon(FX,borde(tb[-int(L*SR):].copy() if len(tb)>L*SR else tb,.8,.03),T('final')+4.80-L,-6.5)
Z=T('final')+4.8+2.43; pon(LI,borde(filtra(lee('musica/n_charanga.wav',43.86,45.4),suave),.01,.3),Z-.15,-1.5); pon(LI,lee('fx/x_golpazo.wav'),Z-.01,-8)
E('fx/x_rafaga2.wav',T('titulo')-.02,-19); E('voz2/s_ronca2.wav',FIN('titulo')-.55,-9,0,1.75,.08,.15); cama(FIN('titulo')-.6,M['dur']-.05,-25,.6,.4); E('voz2/s_ronca2.wav',FIN('otra')-.42,-10,0,.92,.05,.3)
# ---- apartarse de la voz: cada frase pide lo que necesita, y casi todo en la banda en la que se entiende el habla; los bajos siguen
en=lambda x:filtra(x,lambda f:alto(f,380,2)+bajo(f,5200,2)); NM=len(env(VO,.05)); MEDIA={k:en(b) for k,b in (('m',MU),('j',JU),('f',FX))}; VB=en(VO); dep={k:np.zeros(NM) for k in 'mjf'}; ms=lambda x:10*np.log10((x**2).mean()+1e-12)
for v in M['voz']:
    a=int(v['t']*SR); d=min((v['b'] or v['a']+len(lee(v['f']))/SR)-v['a'],12); 
    # por trozos de medio segundo largo, que una frase larga pasa por sitios muy distintos
    n=max(1,int(round(d/.7))); ev=env(VB[a:a+int(d*SR)],.05); lv=10*np.log10((ev[ev>ev.max()*.25]**2).mean())
    for i in range(n):
        s0,s1=a+int(d*i/n*SR),a+int(d*(i+1)/n*SR); w=VB[s0:s1]; e=env(w,.03)
        if len(e)<20 or e.max()<1e-3: continue
        obj_={'m':10. if v['t']<M['H0']-2 else 8.,'j':12.,'f':13.}
        for k in 'mjf': q=np.clip(lv-obj_[k]-ms(MEDIA[k][s0:s1]),-17,0 if k!='m' else -1.5); i0,i1=int(s0/48)-90,int(s1/48)+150; dep[k][max(0,i0):i1]=np.minimum(dep[k][max(0,i0):i1],q)
def aparta(B,k,resto): g=sigue(dep[k],.05,.30); return aplica(MEDIA[k],db(g))+aplica(B-MEDIA[k],db(g*resto))
MU=aparta(MU,'m',.38); JU=aparta(JU,'j',.6); FX=aparta(FX,'f',.7)
X=VO+MU+JU+FX+LI
for n,b in [('voz',VO),('musica',MU),('juego',JU),('efectos',FX),('fijo',LI)]: print(f'{n:8s} pico {20*np.log10(np.abs(b).max()+1e-9):6.1f} dB   rms {20*np.log10(np.sqrt((b**2).mean())+1e-9):6.1f}')
# ---- salida: pegamento suave, volumen y techo
X=filtra(X,lambda f:alto(f,28,3)); X=comprime(X,-13,1.6,.02,.22)
def lufs(x):
    p=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=x.astype(np.float32).tobytes(),capture_output=True).stderr.decode(); s=p[p.rindex('Summary'):]; g=lambda k:float([l for l in s.split('\n') if k in l][0].split(':')[1].split()[0]); return g('I:'),g('LRA:'),g('Peak:')
def techo(x,c): # limitador con mirada por delante
    b=SR//1000; m=len(x)//b; p=np.abs(x[:m*b]).reshape(m,-1).max(1); g=np.minimum(1,c/np.maximum(p,1e-9)); w=5; h=np.array([g[max(0,i-w):i+w+1].min() for i in range(m)]); k=np.hanning(2*w+1); k/=k.sum(); h=np.convolve(np.pad(h,w,mode='edge'),k,'valid'); return np.clip(aplica(x,np.minimum(h,g*0+1)),-c,c)
obj=-14.
for _ in range(3): I,LRA,P=lufs(X); Y=X*db(obj-I); X=techo(Y,db(-1.6)); r=20*np.log10(np.maximum(np.abs(Y).max(1),1e-9)/db(-1.6)); print(f'  limitador: {(r>0).mean()*100:.2f} % del tiempo, como mucho {max(0,r.max()):.1f} dB')
I,LRA,P=lufs(X); X=X[:int(M['dur']*SR)]; X[-int(.05*SR):]*=np.linspace(1,0,int(.05*SR))[:,None]; print(f'mezcla: {I:.1f} LUFS · rango {LRA:.1f} · pico real {P:.1f} dBTP · {len(X)/SR:.2f} s')
os.makedirs(A+'/../montaje',exist_ok=True); w=wave.open(A+'/../montaje/mezcla.wav','wb'); w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); q=(np.clip(X+(rng.random(X.shape)-rng.random(X.shape))/2**23,-1,1)*(2**23-1)).astype(np.int32); w.writeframes(np.stack([q&255,(q>>8)&255,(q>>16)&255],-1).astype(np.uint8).tobytes()); w.close()
if '--pistas' in sys.argv:
    for n,b in [('voz',VO),('musica',MU),('juego',JU),('efectos',FX)]: w=wave.open(f'{A}/../montaje/_{n}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(b,-1,1)*32767).astype(np.int16).tobytes()); w.close()

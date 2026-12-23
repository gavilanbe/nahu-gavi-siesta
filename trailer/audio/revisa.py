# Lo que no puedo oír, medido: python revisa.py [mezcla.wav]
import numpy as np, wave, sys, os, json
A=os.path.dirname(os.path.abspath(__file__)); f=sys.argv[1] if len(sys.argv)>1 else A+'/../montaje/mezcla.wav'; M=json.load(open(A+'/../montaje.json')); SR=48000
w=wave.open(f); b=np.frombuffer(w.readframes(w.getnframes()),np.uint8).reshape(-1,3).astype(np.int32); x=((b*[1,256,65536]).sum(1)+2**23)%2**24-2**23; x=(x/2**23).reshape(-1,2); m=x.mean(1); db=lambda v:20*np.log10(np.maximum(v,1e-9))
r=np.array([np.sqrt((x[i*SR:(i+1)*SR]**2).mean()) for i in range(len(x)//SR)]); print('nivel por segundo'); 
for i in range(0,len(r),20): print(f'{i:4d}',' '.join(f'{v:4.0f}' for v in db(r[i:i+20])))
# chasquidos: un salto de una muestra a otra que no pega con lo que lo rodea
d=np.abs(np.diff(x,axis=0)).max(1); k=480; loc=np.array([d[i*k:(i+1)*k].max()/(np.sqrt((d[max(0,i-3)*k:(i+4)*k]**2).mean())+1e-4) for i in range(len(d)//k)]); s=np.argsort(loc)[::-1][:8]; print('saltos más raros:',[(round(float(i*k/SR),2),round(float(loc[i]),1),round(float(d[i*k:(i+1)*k].max()),3)) for i in s])
c=[np.corrcoef(x[i*SR:(i+1)*SR].T)[0,1] for i in range(len(x)//SR) if r[i]>1e-3]; print('correlación izq/der: mínima %.2f, media %.2f'%(min(c),np.mean(c))); print('al pasar a mono se pierde %.1f dB'%(db(np.sqrt((x**2).mean()))-db(np.sqrt((m**2).mean()))))
def b_(a,z,y): X=np.abs(np.fft.rfft(y*np.hanning(len(y))))**2; q=np.fft.rfftfreq(len(y),1/SR); return 10*np.log10(X[(q>=a)&(q<z)].sum()/X.sum())
for n,a,z in [('estudio',0,5),('cuento',6,28),('charanga',47.4,80),('remate',86.5,94),('título',103,109)]: y=m[int(a*SR):int(z*SR)]; print(f'{n:9s} <150 Hz {b_(20,150,y):6.1f}   150-600 {b_(150,600,y):6.1f}   0,6-2,5k {b_(600,2500,y):6.1f}   2,5-6k {b_(2500,6000,y):6.1f}   >6k {b_(6000,16000,y):6.1f}')

# compases.py f.wav bpm t0 : por compás de 4: nivel, brillo, ataques, graves y tonalidad aproximada
import sys,os; sys.path.insert(0,os.path.expanduser('~/dev/sideprojects/gavilanbe-logo/be/audio')); from mira import lee; import numpy as np
f,bpm,t0=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); a,sr=lee(f); B=240/bpm; N='C C# D D# E F F# G G# A A# B'.split(); mj=np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); mn=np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
def croma(s):
    X=np.abs(np.fft.rfft(s*np.hanning(len(s))))**2; q=np.fft.rfftfreq(len(s),1/sr); c=np.zeros(12); m=(q>90)&(q<2200); k=np.round(12*np.log2(q[m]/440)+69).astype(int)%12; np.add.at(c,k,X[m]); return c/c.sum()
def tono(c):
    r=[(np.corrcoef(np.roll(mj,i),c)[0,1],N[i]+' may') for i in range(12)]+[(np.corrcoef(np.roll(mn,i),c)[0,1],N[i]+' men') for i in range(12)]; r.sort(reverse=True); return r
h=int(sr*.01); e=np.array([np.log1p(1000*np.abs(np.fft.rfft(a[i:i+1024]*np.hanning(1024)))) for i in range(0,len(a)-1024,h)]); fl=np.maximum(0,np.diff(e,axis=0)).sum(1); fl/=fl.max()
i=0; print(os.path.basename(f),'global',tono(croma(a))[:3])
while t0+(i+1)*B<=len(a)/sr+.2:
    s=a[int((t0+i*B)*sr):int((t0+(i+1)*B)*sr)]
    if len(s)<sr*.4: break
    X=np.abs(np.fft.rfft(s))**2; q=np.fft.rfftfreq(len(s),1/sr); g=fl[int((t0+i*B)*100):int((t0+(i+1)*B)*100)]; pk=((g[1:-1]>g[:-2])&(g[1:-1]>g[2:])&(g[1:-1]>.22)).sum() if len(g)>3 else 0
    r=20*np.log10(np.sqrt((s**2).mean())+1e-6); print('%2d %6.2f s %6.1f dB %s bri %4d gra %5.1f at %2d  %s'%(i,t0+i*B,r,'#'*max(0,int(r+34)),(X*q).sum()/X.sum(),10*np.log10(X[q<140].sum()/X.sum()+1e-9),pk,tono(croma(s))[0][1])); i+=1

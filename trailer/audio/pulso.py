# pulso.py pista.wav : tempo, rejilla de pulsos, compás fuerte, golpes grandes, silencios y aspereza por tramos
import sys, os, json, wave, numpy as np
def lee(f): w=wave.open(f); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768; return a.reshape(-1,w.getnchannels()).mean(1),w.getframerate()
def espectro(a,sr,n=2048,h=480):
    N=(len(a)-n)//h; I=np.arange(n)[None]+h*np.arange(N)[:,None]; return np.abs(np.fft.rfft(a[I]*np.hanning(n),axis=1)),sr/h
def flujo(S,sr,n=2048,lo=0,hi=1e9):
    f=np.fft.rfftfreq(n,1/sr); L=np.log1p(80*S[:,(f>=lo)&(f<hi)]); d=np.maximum(0,L[1:]-L[:-1]).mean(1); d=np.concatenate([[0],d]); k=np.ones(31)/31; return np.maximum(0,d-np.convolve(d,k,'same'))
def pulsos(o,fr,bpm0=(110,190),tens=140):
    r=np.correlate(o-o.mean(),o-o.mean(),'full')[len(o)-1:]; B=np.arange(bpm0[0],bpm0[1],.1); sc=[]
    for b in B:
        p=60*fr/b; sc.append(sum(np.interp(p*k,np.arange(len(r)),r)/k**.35 for k in (1,2,3,4,8)))
    b=B[int(np.argmax(sc))]; p=60*fr/b; D=np.copy(o); prev=-np.ones(len(o),int); lo,hi=int(p*.6),int(p*1.6); w=-tens*np.log(np.arange(lo,hi)/p)**2*o.std()*.25
    for i in range(hi,len(o)): c=D[i-hi+1:i-lo+1][::-1]+w; j=int(np.argmax(c)); D[i]=o[i]+max(0,c[j]); prev[i]=i-lo-j
    i=int(np.argmax(D[-int(p*2):]))+len(D)-int(p*2); T=[]
    while i>0: T.append(i); i=prev[i]
    return b,np.array(T[::-1])/fr
if __name__=='__main__':
    for f in sys.argv[1:]:
        a,sr=lee(f); S,fr=espectro(a,sr); o=flujo(S,sr); b,T=pulsos(o,fr); fq=np.fft.rfftfreq(2048,1/sr); rms=np.sqrt(np.convolve(a**2,np.ones(int(sr*.05))/int(sr*.05),'same'))[::int(sr*.05)]; db=20*np.log10(rms+1e-5)
        E=(S**2); asp=10*np.log10(E[:,(fq>2500)&(fq<6000)].sum(1).mean()/E.sum(1).mean()); gr=10*np.log10(E[:,fq<160].sum(1).mean()/E.sum(1).mean()); iv=np.diff(T); lb=flujo(S,sr,lo=30,hi=170); A=[np.mean([lb[max(0,int(t*fr)-2):int(t*fr)+4].max() for t in T[k::4]]) for k in range(4)]
        print('\n==',os.path.basename(f),'dur %.1f · tempo %.1f (mediana %.1f, desv %.1f%%) · %d pulsos · fuerte en %d %s · 2,5–6k %.1f dB · graves %.1f dB'%(len(a)/sr,b,60/np.median(iv),100*np.std(iv)/np.mean(iv),len(T),int(np.argmax(A)),' '.join('%.2f'%x for x in A),asp,gr))
        print('  nivel cada 0,8 s:',' '.join('%d'%x for x in [db[i:i+16].mean() for i in range(0,len(db)-15,16)]))
        k=[i for i in range(1,len(db)-1) if db[i]<db.max()-26]; run=[]; 
        for i in k:
            if run and i-run[-1][1]<=1: run[-1][1]=i
            else: run.append([i,i])
        print('  huecos:',' '.join('%.2f–%.2f'%(x*.05,(y+1)*.05) for x,y in run if y-x>=2))
        q=np.argsort(-o)[:60]; g=[]
        for i in q:
            if all(abs(i-j)>fr*.5 for j in g): g.append(i)
        print('  golpes:',' '.join('%.2f'%(x/fr) for x in sorted(g[:16])))

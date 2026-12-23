# tono, variación y pausas de cada toma de voz
import sys, os, numpy as np; sys.path.insert(0,os.path.expanduser('~/dev/sideprojects/gavilanbe-logo/be/audio')); from mira import lee,f0,trozos
for f in sys.argv[1:]:
    a,sr=lee(f); T,e=trozos(a,sr,.05,.16); H=int(sr*.045); P=[]
    for i in range(0,len(a)-H,int(sr*.015)):
        s=a[i:i+H]
        if np.sqrt((s**2).mean())<.02: continue
        p,m=f0(s,sr,60,420)
        if m>.55: P.append(p)
    P=np.array(P); print('%-14s dur %.2f · tono mediana %3d Hz · rango %3d–%3d · semitonos %.1f · trozos %s'%(os.path.basename(f),len(a)/sr,np.median(P),np.percentile(P,8),np.percentile(P,92),12*np.log2(np.percentile(P,92)/np.percentile(P,8)),' '.join('%.2f–%.2f'%t for t in T)))

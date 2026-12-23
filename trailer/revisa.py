# Revisa el vídeo montado: cortes en su fotograma, destellos y congelados.   python trailer/revisa.py [video.mp4]
import numpy as np, subprocess, json, sys, os
A=os.path.dirname(os.path.abspath(__file__)); f=sys.argv[1] if len(sys.argv)>1 else A+'/montaje/final/_trailer.mp4'; M=json.load(open(A+'/montaje.json')); w,h=64,36
r=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={w}:{h}:flags=area','-pix_fmt','rgb24','-f','rawvideo','-'],capture_output=True); print('errores al decodificar:',r.stderr.decode()[:300] or 'ninguno')
x=np.frombuffer(r.stdout,np.uint8).reshape(-1,h,w,3).astype(np.float32); print('fotogramas',len(x),'de',round(M['dur']*60)); d=np.abs(np.diff(x,axis=0)).mean((1,2,3)); d=np.concatenate([[0],d])
C={round(c['t']*60):c['n'] for c in M['cortes'][1:]}; loc=lambda i:np.median(np.r_[d[max(0,i-6):i-1],d[i+2:i+7]])+.3
flojos=[(C[i],round(float(d[i]),1),round(float(loc(i)),1)) for i in C if d[i]<2.2*loc(i)]; print('cortes que no se notan en su fotograma:',flojos)
otros=[(round(i/60,2),round(float(d[i]),1)) for i in range(8,len(d)-8) if d[i]>14 and d[i]>4*loc(i) and not any(abs(i-j)<=1 for j in C)]; print('saltos fuera de los cortes:',otros)
fl=[round(i/60,2) for i in range(2,len(x)-2) if np.abs(x[i+1]-x[i-1]).mean()*3+4<min(d[i],d[i+1])]; print('destellos de un fotograma:',fl)
# un cambio de plano dentro de una toma puede caer a mitad de fotograma y salir fundido
fu=[]
for i in range(2,len(x)-2):
    v=x[i+1]-x[i-1]; k=np.abs(v).mean()
    if k<16 or max(d[i-1],d[i+2])>k*.35: continue
    u=x[i]-x[i-1]; al=float((u*v).sum()/(v*v).sum()); re=np.abs(u-al*v).mean()
    if .12<al<.88 and re<k*.22: fu.append((round(i/60,2),round(al,2)))
print('fotogramas fundidos:',fu)
q=[];i=1
while i<len(d):
    j=i
    while j<len(d) and d[j]<.02: j+=1
    if j-i>=6: q.append((round(i/60,2),j-i))
    i=max(j,i+1)
print('quieto 6 fotogramas o más:',q)

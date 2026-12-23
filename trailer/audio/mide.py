# ¿Se entiende la voz? Para cada frase: su nivel frente a todo lo demás, en la banda en la que se entiende el habla
import numpy as np, json, os, wave
A=os.path.dirname(os.path.abspath(__file__)); M=json.load(open(A+'/../montaje.json')); SR=48000
def lee(f): w=wave.open(f); n=w.getsampwidth(); b=np.frombuffer(w.readframes(w.getnframes()),np.uint8); x=(np.frombuffer(b.tobytes(),np.int16)/32768 if n==2 else ((b.reshape(-1,3).astype(np.int32)*[1,256,65536]).sum(1)+2**23)%2**24/2**23-1); return x.reshape(-1,2).mean(1)
def banda(x,a=400,b=5000): n=len(x); m=1<<int(np.ceil(np.log2(n))); F=np.fft.rfft(x,m); f=np.fft.rfftfreq(m,1/SR); F[(f<a)|(f>b)]=0; return np.fft.irfft(F,m)[:n]
v,mu,ju,fx=[banda(lee(f'{A}/../montaje/_{k}.wav')) for k in ('voz','musica','juego','efectos')]; r=lambda x:10*np.log10((x**2).mean()+1e-12)
for q in M['voz']:
    a=int(q['t']*SR); d=((q['b'] or q['a']+3)-q['a']); s=slice(a,a+int(d*SR)); w=v[s]; e=np.convolve(w**2,np.ones(2400)/2400,'same'); on=e>e.max()*.06; 
    print(f"{q['t']:7.2f} {q['f'][5:-4]:12s} voz {r(w[on]):6.1f}  música {r(mu[s][on]):6.1f}  juego {r(ju[s][on]):6.1f}  efectos {r(fx[s][on]):6.1f}   ventaja {r(w[on])-r((mu+ju+fx)[s][on]):5.1f} dB")

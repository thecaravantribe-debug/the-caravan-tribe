import numpy as np, wave
SR=48000; D=8.0; N=int(SR*D); t=np.arange(N)/SR
rng=np.random.default_rng(7)
def lp(x, fc):  # one-pole lowpass
    a=np.exp(-2*np.pi*fc/SR); y=np.empty_like(x); acc=0.0
    for i in range(len(x)): acc=(1-a)*x[i]+a*acc; y[i]=acc
    return y
def env(t, pts):  # piecewise linear envelope [(time, value)]
    ts,vs=zip(*pts); return np.interp(t, ts, vs)
def bez(x1,y1,x2,y2):
    import numpy as _n
    def f(x):
        x=_n.clip(x,0,1); tt=x.copy()
        for _ in range(8):
            cx=3*x1; bx=3*(x2-x1)-cx; ax=1-cx-bx
            sx=((ax*tt+bx)*tt+cx)*tt; dx=(3*ax*tt+2*bx)*tt+cx
            tt=tt-(sx-x)/_n.maximum(dx,1e-6); tt=_n.clip(tt,0,1)
        cy=3*y1; by=3*(y2-y1)-cy; ay=1-cy-by
        return ((ay*tt+by)*tt+cy)*tt
    return f
drive=bez(0.3,0.05,0.25,1)
D0,D1=1.0,3.7
pos=drive(np.clip((t-D0)/(D1-D0),0,1))
speed=np.gradient(pos)*SR; speed=speed/speed.max()
# stereo pan follows the van (left -> centre-right)
pan=-0.9+1.2*pos
L=np.zeros(N); R=np.zeros(N)
def add(sig, p=0.0):
    global L,R
    if np.isscalar(p): p=np.full(N,p)
    gl=np.cos((p+1)*np.pi/4); gr=np.sin((p+1)*np.pi/4)
    L+=sig*gl; R+=sig*gr
# 1. mountain wind
w=lp(rng.standard_normal(N),500); w2=lp(rng.standard_normal(N),900)
wenv=env(t,[(0,0),(1.4,1),(6.8,0.9),(8,0)])*(0.8+0.2*np.sin(2*np.pi*0.21*t))
add(w*wenv*0.9, -0.3); add(w2*wenv*0.5, 0.35)
# 2. engine hum, gated by speed with a little idle after stopping
idle=env(t,[(0,0),(D0,0.15),(D1,0.25),(D1+0.6,0.12),(5.6,0)])
eng_amp=np.clip(speed*0.9+idle,0,1)
f0=46+18*speed
ph=2*np.pi*np.cumsum(f0)/SR
eng=(np.sin(ph)+0.5*np.sin(2*ph)+0.25*np.sin(3*ph+0.4))*(1+0.25*np.sin(2*np.pi*7*t))
eng=lp(eng,400)*eng_amp*0.35
add(eng, pan)
# 3. gravel crunch under the tyres
g=rng.standard_normal(N); g=g-lp(g,1200); g=lp(g,3500)
grit=(rng.random(N)<0.004).astype(float); grit=lp(grit*8,2500)
add((g*0.35+grit)*np.clip(speed,0,1)*0.22, pan)
# 4. wooden knock as the padav sign pops (~3.75 s)
def knock(t0,f=190,amp=0.35):
    tt=np.clip(t-t0,0,None); e=np.exp(-tt*28)*(t>=t0)
    return amp*e*(np.sin(2*np.pi*f*tt)+0.4*np.sin(2*np.pi*f*2.7*tt))
add(knock(3.25), 0.35)
# 5. warm chime under the tagline (4.35 s): two bell tones, slow decay
def bell(t0,f,amp,dec=2.2):
    tt=np.clip(t-t0,0,None); m=(t>=t0)
    att=np.clip(tt/0.012,0,1)
    return amp*m*att*np.exp(-tt/dec)*(np.sin(2*np.pi*f*tt)+0.35*np.sin(2*np.pi*f*2.01*tt)*np.exp(-tt*1.5)+0.15*np.sin(2*np.pi*f*3.02*tt)*np.exp(-tt*3))
add(bell(3.6,523.25,0.22),-0.15); add(bell(3.77,783.99,0.17),0.2); add(bell(4.2,659.26,0.10,2.6),0.0)
# 6. two distant birds
def chirp(t0,f1,f2,dur,amp,p):
    tt=np.clip(t-t0,0,None); m=((t>=t0)&(t<t0+dur)).astype(float)
    f=f1+(f2-f1)*np.clip(tt/dur,0,1); ph=2*np.pi*np.cumsum(f*m)/SR
    e=np.sin(np.pi*np.clip(tt/dur,0,1))**2*m
    add(amp*e*np.sin(ph),p)
for k,(t0,p) in enumerate([(5.0,0.6),(5.18,0.6),(6.3,-0.5),(6.44,-0.5),(6.56,-0.5)]):
    chirp(t0, 3200+200*k, 4300-150*k, 0.09, 0.05, p)
# master: gentle fade, normalise to -3 dBFS peak
fade=env(t,[(0,0),(0.05,1),(7.4,1),(8,0)])
L*=fade; R*=fade
pk=max(np.abs(L).max(),np.abs(R).max()); g=10**(-3/20)/pk
st=np.stack([L*g,R*g],1)
with wave.open('sting.wav','wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((st*32767).astype(np.int16).tobytes())
print('ok')

# "Grand Cyclismo theme, Golden Hour": original menu loop. Everything wraps, so the end runs into the start with no gap.
import numpy as np, wave
SR=44100;BPM=112;B=60/BPM;BARS=2;N=int(round(BARS*4*B*SR));rng=np.random.default_rng(7)
D=np.zeros((2,N));W=np.zeros((2,N))
f=lambda m:440*2**((m-69)/12)
def add(sig,t,pan,vol,send):
    i=int(round(t*SR));ix=(i+np.arange(len(sig)))%N
    a,b=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
    np.add.at(D[0],ix,sig*vol*a);np.add.at(D[1],ix,sig*vol*b);np.add.at(W[0],ix,sig*vol*send*a);np.add.at(W[1],ix,sig*vol*send*b)
def filt(x,lo,hi):
    X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);g=1/np.sqrt(1+(q/hi)**4)
    if lo:g=g*(q/lo)**2/np.sqrt(1+(q/lo)**4)
    return np.fft.irfft(X*g,len(x))
def ep(m,d,v):
    n=int((d+.6)*SR);t=np.arange(n)/SR;s=0
    for det in(-.05,.05):
        w=2*np.pi*f(m+det);s=s+np.sin(w*t+v*.95*np.exp(-t*2)*np.sin(w*t))
    s=s*.5+.07*v*np.exp(-t*10)*np.sin(2*np.pi*f(m)*14*t)
    return s*np.exp(-t*.75)*np.minimum(1,t/.006)*np.where(t>d,np.exp(-(t-d)*7),1)*(1+.2*np.sin(2*np.pi*3.8*t))
def bass(m,d,v=1,slide=0):
    n=int((d+.1)*SR);t=np.arange(n)/SR;fr=f(m)*2**(-slide*np.exp(-t*16)/12);ph=2*np.pi*np.cumsum(fr)/SR
    s=sum(a*np.sin(k*ph)*np.exp(-t*(.7+k*.9)) for k,a in((1,1),(2,.6),(3,.3),(4,.14),(5,.07)))
    return s*np.minimum(1,t/.008)*np.where(t>d,np.exp(-(t-d)*45),1)*v
def sax(m,d,v=1,slide=0):
    n=int((d+.2)*SR);t=np.arange(n)/SR;vib=.0065*np.clip((t-.35)/.5,0,1)*np.sin(2*np.pi*4.7*t)
    fr=f(m)*2**(-slide*np.exp(-t*13)/12)*(1+vib);ph=2*np.pi*np.cumsum(fr)/SR
    env=np.minimum(1,t/.07)**.8*(.75+.25*np.sin(np.pi*np.minimum(1,t/d)))*np.where(t>d,np.exp(-(t-d)*18),1);s=np.zeros(n)
    for k in range(1,13):
        F=f(m)*k;a=k**-1.35*(1+1.6*np.exp(-((F-560)/240)**2)+.8*np.exp(-((F-1250)/400)**2))/(1+(F/2500)**4)
        s+=a*np.sin(k*ph+k*.7)*env**(1+.16*k)
    return (s*.45+filt(rng.normal(size=n),500,3200)*.13*env)*v
def gtr(m,d,v=1):
    n=int(d*SR);t=np.arange(n)/SR;w=2*np.pi*f(m);s=sum(np.sin(w*k*t)*k**-1.5*np.sin(k*np.pi*.22)*np.exp(-t*(1.8+k*.9)) for k in range(1,12))
    return s*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.03)*v
def nz(d,lo,hi,dec,att=.002):
    n=int(d*SR);t=np.arange(n)/SR;return filt(rng.normal(size=n),lo,hi)*np.exp(-t*dec)*np.minimum(1,t/att)*np.minimum(1,(d-t)/.02)
def conga(fq,dec,slap=0):
    t=np.arange(int(.4*SR))/SR;return np.sin(2*np.pi*(fq*t+fq*.18*(1-np.exp(-t*45))/45))*np.exp(-t*dec)+slap*nz(.4,1500,6000,70)[:len(t)]
def kick():
    t=np.arange(int(.32*SR))/SR;return np.sin(2*np.pi*(46*t+2.2*(1-np.exp(-t*36))))*np.exp(-t*11)
def rim():
    t=np.arange(int(.09*SR))/SR;return (np.sin(2*np.pi*1720*t)+.6*np.sin(2*np.pi*820*t))*np.exp(-t*75)

def saw(m,d,cut,att,rel,det=(-.1,0,.1),K=18):
    n=int((d+rel*3)*SR);t=np.arange(n)/SR;s=0
    for x in det:
        w=f(m+x)
        for k in range(1,K):
            if k*w<9000:s=s+np.sin(2*np.pi*k*w*t+x*31*k)/k/np.sqrt(1+(k*w/cut)**4)
    return s/len(det)*np.minimum(1,t/att)*np.where(t>d,np.exp(-(t-d)/rel),1)
def bell(m,d,v=1):
    n=int(d*SR);t=np.arange(n)/SR;w=2*np.pi*f(m);return (np.sin(w*t+1.1*np.exp(-t*5)*np.sin(3.5*w*t))*np.exp(-t*2.4)+.3*np.sin(2*w*t)*np.exp(-t*4))*np.minimum(1,t/.002)*np.minimum(1,(d-t)/.1)*v
def bikebell():
    t=np.arange(int(1.1*SR))/SR;s=0
    for o in(0,.085):
        q=np.clip(t-o,0,None);s=s+(t>=o)*(np.sin(2*np.pi*2350*q)+.6*np.sin(2*np.pi*3790*q)+.35*np.sin(2*np.pi*6120*q))*np.exp(-q*5)
    return s
def tick(v=1):  # one freehub pawl click
    t=np.arange(int(.03*SR))/SR;return (np.sin(2*np.pi*4300*t)+.7*np.sin(2*np.pi*6900*t)+rng.normal(size=len(t))*.5)*np.exp(-t*330)*v
def shift():    # derailleur clunk plus clap body
    t=np.arange(int(.26*SR))/SR;return np.sin(2*np.pi*(205*t+1.4*(1-np.exp(-t*70))))*np.exp(-t*30)+.8*np.sin(2*np.pi*1180*t)*np.exp(-t*110)+1.1*nz(.26,1100,8000,19)
h=lambda a=.003:rng.normal()*a

import os
def out(p,x):
    w=wave.open(p,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
OUT={}
def mk(name,sec,fn,peak=.8,wet=.35):
    global N,D,W
    N=int(sec*SR);D=np.zeros((2,N));W=np.zeros((2,N));fn()
    n=int(min(1.6,sec)*SR);t=np.arange(n)/SR
    for ch in(0,1):
        ir=filt(rng.normal(size=n),200,5000)*np.exp(-t*4.5);ir[:int(.012*SR)]=0;ir/=np.sqrt((ir**2).sum())
        D[ch]+=wet*np.fft.irfft(np.fft.rfft(W[ch],2*N)*np.fft.rfft(ir,2*N),2*N)[:N]
    x=D.T.copy();x*=peak/np.abs(x).max();k=int(min(.25,sec/4)*SR);x[-k:]*=np.linspace(1,0,k)[:,None];OUT[name]=x;out('sfx/'+name+'.wav',x)
def lead(m,d,t,v=1):
    add(saw(m,d,2600,.012,.09,(-.07,.07),16),t,-.08,.12*v,.5);add(bell(m,d+1),t,.12,.15*v,.5);add(bell(m+12,d+.7),t,.3,.04*v,.6)
def chord(ms,d,t,v=1):
    for m in ms:add(saw(m,d,2000,.03,.25),t,0,.06*v,.6)
def pr():       # the theme's first five notes, landing on a big chord, freehub wind-up in front
    q=0;st=.075
    while q<.45:add(tick(),q,-.2+q,.05+.15*q,.2);q+=st;st*=.9
    b=.17
    for i,(m,d) in enumerate(((69,.15),(74,.15),(76,.15))):lead(m,d,.45+i*b)
    T=.45+3*b;lead(78,.32,T);lead(81,1.3,T+.36,1.1);chord((62,66,69,74),1.3,T+.36);add(bass(38,1.3),T+.36,0,.35,.1);add(kick(),T+.36,0,.4,0);add(shift(),T+.36,0,.15,.5);add(bikebell(),T+.5,.35,.07,.5);add(nz(1.8,3500,12000,2.2,.004),T+.36,0,.1,.5)
def kom():      # crossing a segment start: two rising notes and a low hit
    add(kick(),0,0,.5,.1);add(bass(38,.8),0,0,.35,.1);lead(69,.13,.02);lead(74,.5,.18);add(nz(.5,2500,11000,7,.12),0,.2,.12,.4)
def done():     # finished, no PR: warm and friendly, not a fail buzzer
    for i,m in enumerate((74,73,69)):add(bell(m,1.2),i*.17,.1,.18,.5)
    chord((62,66,69),.8,.34,.7)
def level():
    for i,m in enumerate((62,66,69,74,78,81)):add(bell(m,1.1),i*.075,-.4+.16*i,.15,.5)
    chord((67,71,74,79),.9,.5,.8);lead(83,.9,.5,.8);add(bikebell(),.55,.3,.06,.5)
def coin():     # loose change
    t=np.arange(int(.3*SR))/SR
    for i,(o,g) in enumerate(((0,1),(.055,.7),(.13,.8),(.19,.4))):
        fq=2900+i*430;add((np.sin(2*np.pi*fq*t)+.7*np.sin(2*np.pi*fq*1.51*t)+.4*np.sin(2*np.pi*fq*2.33*t))*np.exp(-t*(22+i*6)),o,-.2+.15*i,.15*g,.25)
def turn():
    add(bell(74,.6),0,-.35,.2,.4);add(bell(81,.8),.12,.35,.2,.4)
def pick():
    add(tick(),0,0,.3,.1);add(bell(86,.35),.005,0,.2,.2)
def gear():
    add(tick(),0,.1,.35,.05);add(shift(),.028,.1,.3,.12);add(tick(.7),.075,.1,.3,.05);add(tick(.5),.1,.1,.3,.05)
def power():
    n=int(.75*SR);t=np.arange(n)/SR;fr=220*2**(t/.75*2);add(np.sin(2*np.pi*np.cumsum(fr)/SR+1.5*np.sin(2*np.pi*np.cumsum(fr*2)/SR))*np.minimum(1,t/.05)*np.exp(-np.clip(t-.6,0,None)*25),0,0,.14,.5)
    q=0;st=.09
    while q<.7:add(tick(),q,.3,.05+.15*q,.2);q+=st;st*=.88
    chord((66,69,74),.4,.7,.9);add(bell(90,.9),.7,.1,.16,.6)
def secret():   # something odd below the dam
    for i,m in enumerate((62,65,68,74)):add(bell(m,2),i*.2,-.4+.25*i,.16,.9)
    add(saw(38,1.5,350,.5,.4),.1,0,.2,.5);add(ep(80,1.4,.5),.85,.2,.08,.9)
def fr():       # coasting: 24 clicks a second easing down
    q=0;st=1/30
    while q<1.9:add(tick(),q,.15,.2*(1-q*.25)*(1+.15*rng.normal()),.08);q+=st;st*=1.022
os.makedirs('sfx',exist_ok=True)
for a in(('pr',3.2,pr,.85),('segment-start',1.6,kom,.75),('segment-finish',2,done,.6),('level-up',2.6,level,.75),('spare-change',.8,coin,.5),('power-up',2,power,.7),('turn-ahead',1.3,turn,.55),('turn-picked',.6,pick,.45),('gear-shift',.45,gear,.6),('coasting-freehub',2,fr,.4),('secret-found',3.2,secret,.7)):mk(*a)
parts=[];T=0
for k,x in OUT.items():
    print(f'{int(T//60)}:{T%60:04.1f}',k,'nan' if np.isnan(x).any() else '');parts+=[x,np.zeros((int(.9*SR),2))];T+=len(x)/SR+.9
out('reel.wav',np.concatenate(parts))

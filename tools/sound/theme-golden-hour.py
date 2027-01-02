# "Grand Cyclismo theme, Golden Hour": original menu loop. Everything wraps, so the end runs into the start with no gap.
import numpy as np, wave
SR=44100;BPM=112;B=60/BPM;BARS=24;N=int(round(BARS*4*B*SR));rng=np.random.default_rng(7)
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
# D  A/C#  Bm7  Gadd9 | Em7  G  D/F#  Asus4>A
CH=[([62,66,69,74],38),([61,64,69,73],37),([62,66,69,71],35),([59,62,67,69],31),([59,62,64,67],40),([59,62,67,71],43),([62,66,69,74],42),([61,64,69,74],33)]
for b in range(BARS):
    c,r=CH[b%8];o=b*4;intro=b<8;big_=b>=8;lift=16<=b
    for m in c[:3]:add(saw(m,4*B-.05,900 if intro else 1500,.25,.25),o*B,-.0,.042,.6)
    for i in range(8):
        add(bass(r+(12 if i in(3,6) and big_ else 0),.42*B,1),(o+i/2)*B,0,.24 if big_ else .17,.02)
    pat=[0,2,1,3,2,1,3,2]
    for i in range(16 if big_ else 8):
        q=i/4 if big_ else i/2;m=c[pat[i%8]]+12
        add(gtr(m,.9,1),(o+q)*B+h(),.45 if i%2 else -.45,.085*(1,.7)[i%2],.45)
    if big_:
        for q in(0,1,2,3):add(kick(),(o+q)*B,0,.4,0)
        for q in(1,3):add(shift(),(o+q)*B,.03,.15,.4)
        for q in(.5,1.5,2.5,3.5):
            for k in range(3):add(tick(),(o+q)*B+k*.021,.3,.075-.015*k,.15)
    elif b>=4:
        for q in(0,2):add(kick(),(o+q)*B,0,.3,0)
    if b>=2:
        for k in range(16):add(tick(),(o+k/4)*B+h(.0012),.35,(.05,.018,.032,.018)[k%4],.12)
    if b in(7,15,23):
        # freehub winding up into the next section
        q=0;st=.12
        while q<2:add(tick(),(o+2+q)*B,-.2+.3*q,.02+.035*q,.2);q+=st;st=max(.045,st*.95)
    if b%8==0:add(bikebell(),o*B,.4,.035 if b else .045,.5);add(nz(2.2,3500,12000,1.9,.004),o*B,0,.05,.5)
H=[(0,.5,69,.5),(0,1,74,.5),(0,1.5,76,.5),(0,2,78,1.9),(1,.5,76,.5),(1,1,73,.5),(1,1.5,76,.5),(1,2,69,1.9),(2,.5,69,.5),(2,1,74,.5),(2,1.5,76,.5),(2,2,78,1),(2,3,81,1),(3,0,79,1.4),(3,1.5,78,.5),(3,2,74,1.9),
(4,.5,71,.5),(4,1,76,.5),(4,1.5,78,.5),(4,2,79,1.9),(5,.5,78,.5),(5,1,79,.5),(5,1.5,83,.5),(5,2,81,1.9),(6,.5,78,.5),(6,1,81,.5),(6,1.5,78,.5),(6,2,74,1),(6,3,76,.9),(7,0,76,1.4),(7,1.5,74,.5),(7,2,73,1.8)]
for sec in(0,8,16):
    for b,q,m,d in H:
        if sec==0 and b<4:continue
        T=((sec+b)*4+q)*B
        add(bell(m,d*B+1),T+h(),.1,.12 if sec else .1,.5)
        if sec:
            x=saw(m,d*B*.93,2300,.018,.07,(-.07,.07),16);add(x,T,-.08,.105,.45);add(x,T+.75*B,.5,.022,.6)
        if sec==16:add(saw(m-12,d*B*.93,1500,.02,.08,(-.06,.06),14),T,.1,.09,.4);add(bell(m+12,d*B+.8),T,-.3,.035,.6)
n=int(2.6*SR);t=np.arange(n)/SR
for ch in(0,1):
    ir=filt(rng.normal(size=n),180,3800)*np.exp(-t*2.6);ir[:int(.025*SR)]=0;ir/=np.sqrt((ir**2).sum())
    D[ch]+=.5*np.fft.irfft(np.fft.rfft(W[ch])*np.fft.rfft(ir,N),N)
S=D.T;S=S/np.abs(S).max();S=np.tanh(S*1.5);S*=.88/np.abs(S).max()
def out(p,x):
    w=wave.open(p,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
out('loopm.wav',S);out('twicem.wav',np.concatenate([S,S]))
print('loop s',N/SR,'nan',np.isnan(S).any(),'rms by 4 bars',[round(float(np.sqrt((x**2).mean())),3) for x in np.array_split(S,6)])
print('jump at seam',np.abs(S[0]-S[-1]).max(),'typical',np.abs(np.diff(S,axis=0)).mean(),'max',np.abs(np.diff(S,axis=0)).max())

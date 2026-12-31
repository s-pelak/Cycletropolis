# The intro film's score: Golden Hour played very seriously, then Golden Hour. Uses the theme's own instruments. python3 intro-score.py out.wav
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'theme-golden-hour.py')).read().replace('BARS=24','BARS=36')
head,body=src.split('for b in range(BARS):',1);exec(head)
BAR=4*B
def at(sig,bar,beat,pan,vol,send):add(sig,(bar*4+beat)*B,pan,vol,send)
def strings(ch,bar,d,vol,cut=700,att=1.1,oct_=0):
    for i,m in enumerate(ch):at(saw(m+oct_,d*B,cut,att,.5,(-.08,0,.08),14),bar,0,(-.4,.35,-.15,.2)[i%4],vol,.8)
def low(m,bar,beat,d,vol):  # one low piano note with a long tail
    at(ep(m,d*B,1.1),bar,beat,0,vol,.7);at(bass(m-12 if m>40 else m,d*B*.8,.8),bar,beat,0,vol*.5,.2)
def thunk(v=1):
    t=np.arange(int(.5*SR))/SR;return (np.sin(2*np.pi*(62*t+1.6*(1-np.exp(-t*40))))*np.exp(-t*9)+nz(.5,900,5000,60)[:len(t)]*.7+.25*np.sin(2*np.pi*1240*t)*np.exp(-t*60))*v
def cloth(d=1.3):
    n=int(d*SR);t=np.arange(n)/SR;u=t/d;return (filt(rng.normal(size=n),250,1100)*np.sin(np.pi*np.minimum(1,u*1.2))**2*1.2+filt(rng.normal(size=n),1200,6000)*np.exp(-((u-.32)/.16)**2))*np.minimum(1,(d-t)/.05)
def cowbell(v=1):
    t=np.arange(int(.3*SR))/SR;return (np.sin(2*np.pi*612*t)+.7*np.sin(2*np.pi*905*t)+.3*np.sin(2*np.pi*1630*t))*np.exp(-t*17)*np.minimum(1,t/.001)*v
# ---- the serious part: twelve bars
SER=[([57,62,66],38),([57,61,64],37),([59,62,66],35),([59,62,67],31),([59,64,67],40),([59,62,67],43),([62,66,69,74],38),([61,64,69,73],37),([59,62,66,69],35)]
at(thunk(),0,1.05/B,0,.5,.5);at(thunk(.5),0,1.2/B,.1,.35,.5)           # the lamp
for b,(c,r) in enumerate(SER):
    if b==0:strings(c[:1],b,4,.05,420)
    else:strings(c,b,4.2,.045+.006*b if b<6 else .095,650+130*b if b<6 else 1900,.7 if b<6 else .06)
    if b:low(r+12,b,0,3.5,.2 if b<6 else .3)
    if 2<=b<6:                                                          # one careful tick for each thing checked
        for q in range(4):at(tick(1),b,q,.3,.055,.35)
        at(ep((78,81,83,86)[b-2],2.4*B,.5),b,0,.25,.1,.8);at(ep((74,76,79,81)[b-2],1.6*B,.4),b,2,-.25,.07,.8)
    if b>=6:
        for i,m in enumerate(c):at(saw(m+12,4*B,2400,.05,.4,(-.07,.07),14),b,0,(-.5,.5,-.2,.2)[i%4],.034,.8)
for q,m,d in((0,78,1.9),(2,81,1.9),(4,81,1.4),(5.5,79,.5),(6,76,1.9),(8,78,3.2)):at(saw(m,d*B,2100,.04,.25,(-.07,.07),16),6,q,-.05,.075,.7)
at(cloth(),6,.7/B,.2,.22,.4);at(kick(),6,0,0,.45,.5)
strings([74],9,8,.035,900,.8);low(38,9,0,3.5,.22);low(38,10,0,3.5,.18)     # Gary: one held note and a freehub that needs oil
for q in(1,1.5,2,2.5,3,3.5,4.75,5.75,6.75):at(tick(1),9,q,.25,.05,.4)
q=0;st=.2
while q<2.55:at(tick(),11,q,-.3+.2*q,.02+.045*q,.25);q+=st;st=max(.04,st*.93)   # winds up, then holds its breath
# ---- the ride: sixteen bars of the theme, exactly as it is on the menu
S0=12
loop,rest=body.split('\nH=[',1)
play="for b in range(8,24):"+loop.replace('o=b*4','o=(b+S0-8)*4');exec(play)
i0=rest.index('for sec in');exec('H=['+rest[:i0]);tune=rest[i0:rest.index('n=int(2.6*SR)')].replace('(0,8,16)','(8,16)').replace('T=((sec+b)*4+q)*B','T=((sec+b+S0-8)*4+q)*B');exec(tune)
at(bikebell(),16,.8,-.3,.09,.4)                                          # Brenda is behind you
for i,q in enumerate((0,.75,1.5,2.5,3,4,4.75,5.5,6.25,7)):at(cowbell((1,.6,.8)[i%3]),18,q,(.5,.2,.6,-.1)[i%4],.1,.35)
# ---- the name, then one more thing
E=28
for i,m in enumerate((50,57,62,66,69,74)):at(saw(m,9*B,1700,.02,1.1,(-.08,0,.08),14),E,0,(-.5,.4,-.2,.2,.5,-.4)[i],.06,.9)
at(bass(38,6*B),E,0,0,.3,.2);at(kick(),E,0,0,.5,.5);at(nz(3,3000,12000,1.6,.004),E,0,0,.06,.6)
for i,m in enumerate((74,78,81,86)):at(ep(m,5*B,.8),E,i*.5,(-.3,.3,-.1,.2)[i],.1,.8)
at(thunk(),31,0,0,.4,.5);strings([57,62,66],31,3,.05,700,.5);low(50,31,0,2,.2)
at(cloth(),31,1.0/B,.2,.22,.4);strings([59,62,67],32,4,.07,1300,.12);low(43,32,0,3.5,.28);strings([57,62,66,69],33,5,.08,1500,.1);low(38+12,33,0,5,.3)
n=int(2.6*SR);t=np.arange(n)/SR
for ch in(0,1):
    ir=filt(rng.normal(size=n),180,3800)*np.exp(-t*2.6);ir[:int(.025*SR)]=0;ir/=np.sqrt((ir**2).sum())
    D[ch]+=.5*np.fft.irfft(np.fft.rfft(W[ch])*np.fft.rfft(ir,N),N)
S=D.T;S=S/np.abs(S).max();S=np.tanh(S*1.5);S*=.88/np.abs(S).max()
k=int(35*BAR*SR);S=S[:k];f0=int(1.6*SR);S[-f0:]*=np.linspace(1,0,f0)[:,None]**1.5
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((S*32767).astype('<i2').tobytes());w.close()
b_=int(BAR*SR);print(round(k/SR,2),'s, loudness by bar',[round(float(np.sqrt((S[i*b_:(i+1)*b_]**2).mean())),3) for i in range(35)],'nan',np.isnan(S).any())

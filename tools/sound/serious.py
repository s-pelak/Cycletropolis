# Original music for the menu, Bike Shop, garage and shop stop. python3 serious.py [name...] ; writes <name>.wav (a seamless loop).
# Needs: pip install numpy scipy mido pyloudnorm ; apt install fluidsynth musescore-general-soundfont-lossless
# Piano, strings, bass and brushes are samples from MuseScore_General (MIT licence, parts CC0 or public domain). Pulses, sub and electronic drums are made here.
import numpy as np, mido, subprocess, sys, re, os, tempfile, pyloudnorm as pyln
from scipy.signal import butter, sosfilt
SR=44100;SF='/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
P=lambda s:12*(int(s[-1])+1)+{'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[s[0]]+s.count('#')-s[1:].count('b')
ch=lambda s:[P(x) for x in s.split()]
f=lambda m:440*2**((m-69)/12)
T=lambda d:np.arange(int(d*SR))/SR
def band(x,lo=0,hi=0):   # in a circle, so loops stay clean
    n=x.shape[-1];q=np.fft.rfftfreq(n,1/SR);g=np.ones(len(q))
    if lo:g=g*(q/lo)**2/np.sqrt(1+(q/lo)**4)
    if hi:g=g/np.sqrt(1+(q/hi)**4)
    return np.fft.irfft(np.fft.rfft(x)*g,n)
class Song:
    def __init__(s,name,bpm,bars,seed):
        s.name=name;s.bpm=bpm;s.B=60/bpm;s.bars=bars;s.N=int(round(bars*4*s.B*SR));s.r=np.random.default_rng(seed);s.p={};s.st={}
    # sampled parts: notes are (beat, midi, beats, velocity)
    def part(s,k,prog,lufs,pan=0,send=.3,lo=0,hi=0,bank=0,width=1,pedal=False,drum=False,jit=.006,octdup=None):
        s.p[k]=dict(prog=prog,lufs=lufs,pan=pan,send=send,lo=lo,hi=hi,bank=bank,width=width,pedal=pedal,drum=drum,jit=jit,n=[],cc=[]);return k
    def n(s,k,beat,m,d,v):
        for x in(m if isinstance(m,(list,tuple)) else[m]):s.p[k]['n'].append((beat,x,d,v))
    def line(s,k,bar,txt,v=80,tr=0,leg=1.0):   # "D5:2 A4:2 | G4:1.5 C5:2.5"; '-' is a rest
        for i,b in enumerate(txt.split('|')):
            q=0
            for w in b.split():
                a,d=w.split(':');d=float(d)
                if a!='-':s.n(k,(bar+i)*4+q,P(a)+tr,d*leg,v+(4 if q==0 else 0))
                q+=d
            assert abs(q-4)<1e-6,(bar+i,b,q)
    def swell(s,k,beat,d,a,b,step=.25):  # expression from a to b
        for i in range(int(d/step)+1):s.p[k]['cc'].append((beat+i*step,11,int(a+(b-a)*i*step/d)))
    def render(s,k):
        p=s.p[k];c=9 if p['drum'] else 0;ev=[(0,0,mido.Message('control_change',channel=c,control=0,value=p['bank'])),(0,1,mido.Message('program_change',channel=c,program=p['prog']))]
        tm=lambda b:b*s.B
        for b,cc,v in p['cc']:ev.append((tm(b),2,mido.Message('control_change',channel=c,control=cc,value=max(0,min(127,v)))))
        if p['pedal']:
            for b in range(s.bars):
                ev.append((tm(b*4)+.05,2,mido.Message('control_change',channel=c,control=64,value=100)));ev.append((tm(b*4+4)-.03,2,mido.Message('control_change',channel=c,control=64,value=0)))
        for b,m,d,v in p['n']:
            t=max(0,tm(b)+np.clip(s.r.normal()*p['jit'],-.015,.015));v=int(np.clip(v+s.r.normal()*3,8,124))
            ev.append((t,4,mido.Message('note_on',channel=c,note=m,velocity=v)));ev.append((max(t+.03,t+tm(d)-.012),3,mido.Message('note_off',channel=c,note=m)))
        ev.sort(key=lambda e:(e[0],e[1]));mf=mido.MidiFile(ticks_per_beat=960);tr=mido.MidiTrack();mf.tracks.append(tr);tr.append(mido.MetaMessage('set_tempo',tempo=500000));last=0
        for t,_,e in ev:
            k_=round(t*1920);e.time=k_-last;last=k_;tr.append(e)
        tr.append(mido.MetaMessage('end_of_track',time=1920*7))
        with tempfile.TemporaryDirectory() as d:
            mf.save(d+'/a.mid');subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','.5','-r',str(SR),'-T','raw','-O','float','-F',d+'/a.raw',SF,d+'/a.mid'],check=True,capture_output=True)
            x=np.fromfile(d+'/a.raw','<f4').reshape(-1,2).T.astype(float)
        out=np.zeros((2,s.N));
        for i in range(0,x.shape[1],s.N):y=x[:,i:i+s.N];out[:,:y.shape[1]]+=y   # the tail wraps to the start
        out=np.roll(out,-int({48:.1,42:.13,43:.04}.get(p['prog'],0)*SR) if not p['drum'] else 0,axis=1)   # bowed strings speak late, so start them early
        m,sd=out.mean(0),(out[0]-out[1])/2*p['width'];return np.array([m+sd,m-sd])
    # parts made here
    def syn(s,k,lufs,send=.2,lo=0,hi=0):s.st[k]=dict(x=np.zeros((2,s.N)),lufs=lufs,send=send,lo=lo,hi=hi,pan=0);return k
    def put(s,k,x,beat,pan=0,v=1):
        i=int(round(beat*s.B*SR));ix=(i+np.arange(len(x)))%s.N;a=(pan+1)*np.pi/4;X=s.st[k]['x'];np.add.at(X[0],ix,x*np.cos(a)*v);np.add.at(X[1],ix,x*np.sin(a)*v)
    def finish(s,duck=None,target=-14.5,rt=2.2,out='.',shelf=4,even=.35,crop=0):
        m=pyln.Meter(SR);D=np.zeros((2,s.N));W=np.zeros((2,s.N));st={}
        for k in s.p:
            if s.p[k]['n']:st[k]=(s.render(k),s.p[k])
        for k in s.st:st[k]=(s.st[k]['x'],s.st[k])
        for k,(x,p) in st.items():
            if p['lo'] or p['hi']:x=band(x,p['lo'],p['hi'])
            L=m.integrated_loudness(x.T);assert np.isfinite(L),k
            x=x*10**((p['lufs']-L)/20);a=(p['pan']+1)*np.pi/4;x=x*np.array([[np.cos(a)],[np.sin(a)]])*2**.5
            if duck is not None and p.get('duck',k in s.ducks):x=x*duck
            D+=x;W+=x*p['send']
        t=T(rt*1.6);n=len(t)
        W=band(W,170)
        for c in(0,1):  # a hall: a few early reflections, then a tail whose highs fade first
            z=s.r.normal(size=n);ir=sum(sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),z)*10**(-3*t/(rt*q))*g for lo,hi,q,g in((120,500,1.1,1),(500,2000,1,1),(2000,6000,.62,.8)))
            pre=int((.024+.004*c)*SR);ir[:pre]=0;ir[pre:pre+2000]*=np.linspace(.2,1,2000)
            for j in range(7):ir[int((.011+.0083*j+.0021*c*(j%3))*SR)]+=(.8**j)*8*(-1)**(j*c)
            ir/=np.sqrt((ir**2).sum());D[c]+=np.fft.irfft(np.fft.rfft(W[c])*np.fft.rfft(ir,s.N),s.N)
        D=band(D,28,17000)
        q=np.fft.rfftfreq(s.N,1/SR);z=(q/2200)**2;eq=10**((shelf*z/(1+z)-1.8*np.exp(-(np.log2(np.maximum(q,1)/320)/.8)**2))/20);D=np.fft.irfft(np.fft.rfft(D)*eq,s.N)
        # lift the quiet sections a little, over several seconds, in a circle
        w=np.exp(-.5*((np.arange(s.N)-s.N//2)/(1.6*SR))**2);w=np.fft.rfft(np.fft.ifftshift(w/w.sum()));e=np.sqrt(np.maximum(1e-9,np.fft.irfft(np.fft.rfft((D**2).mean(0))*w,s.N)));D=D*(e/e.mean())**-even
        # slow, gentle levelling, then a soft ceiling
        for _ in range(3):
            L=m.integrated_loudness(D.T);D*=10**((target-L)/20);a=np.abs(D);D=np.where(a>.6,np.sign(D)*(.6+.3*np.tanh((a-.6)/.3)),D)
        if crop:D=D[:,:int(round(crop*4*s.B*SR))];z=int(.25*SR);D[:,-z:]*=np.linspace(1,0,z)   # a film cue: cut to length, no loop
        import wave
        w=wave.open(f'{out}/{s.name}.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((D.T*32767).round().astype('<i2').tobytes());w.close()
        seg=[round(float(m.integrated_loudness(q.T)),1) for q in np.array_split(D,round(D.shape[1]/SR/s.B/16),axis=1)]
        X=np.abs(np.fft.rfft(D.mean(0)))**2;q=np.fft.rfftfreq(D.shape[1],1/SR);tot=X.sum();B=[round(float(10*np.log10(X[(q>=a)&(q<b)].sum()/tot)),1) for a,b in((28,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000))]
        print(f"{s.name}: {s.N/SR:.5f}s LUFS {m.integrated_loudness(D.T):.1f} peak {np.abs(D).max():.2f} every 4 bars {seg}\n   bands {B} corr {np.corrcoef(D)[0,1]:.2f} seam {np.abs(D[:,0]-D[:,-1]).max():.4f} vs typical step {np.abs(np.diff(D)).mean():.4f}")
    ducks=()
# ---- sounds made here
rg=np.random.default_rng(3)
def nz(d,lo,hi,dec,att=.001):t=T(d);return band(rg.normal(size=len(t)),lo,hi)*np.exp(-t*dec)*np.minimum(1,t/att)*np.minimum(1,(d-t)/.01)
def kick(p=47,dep=2.4,dec=9):t=T(.4);return np.sin(2*np.pi*(p*t+dep*(1-np.exp(-t*34))))*np.exp(-t*dec)*np.minimum(1,t/.0015)*np.minimum(1,(.4-t)/.05)
def snap():t=T(.25);return .45*np.sin(2*np.pi*(190*t+1*(1-np.exp(-t*60))))*np.exp(-t*28)+.8*nz(.25,1300,7500,24)
def rim():t=T(.08);return(np.sin(2*np.pi*1650*t)+.6*np.sin(2*np.pi*790*t))*np.exp(-t*80)*np.minimum(1,(.08-t)/.01)
def hat(dec=70):return nz(.12,7000,14000,dec)
def shk():return nz(.11,5000,11000,34,.018)
def sub(m,d):t=T(d+.12);w=2*np.pi*f(m)*t;return np.tanh(1.3*(np.sin(w)+.22*np.sin(2*w)+.08*np.sin(3*w)))*np.minimum(1,t/.012)*np.where(t>d,np.exp(-(t-d)*40),1)*np.minimum(1,(d+.12-t)/.01)
def pulse(m,d,cut):   # soft filtered saw pluck
    t=T(d+.25);x=0
    for det in(-.05,.05):
        for k in range(1,22):
            F=k*f(m+det)
            if F<12000:x=x+np.sin(2*np.pi*F*t+k*det*40)/k*np.exp(-t*(1.5+4*max(0,F/cut-1)))/np.sqrt(1+(F/cut/2.2)**4)
    return x/2*np.minimum(1,t/.003)*np.where(t>d,np.exp(-(t-d)*18),1)*np.minimum(1,(d+.25-t)/.02)
def rise(d,lo=2500,hi=9000):t=T(d);return band(rg.normal(size=len(t)),lo,hi)*(t/d)**3*np.minimum(1,(d-t)/.03)
def sidechain(s,beats,depth=.3,rel=.16):
    t=np.arange(s.N)/SR;g=np.ones(s.N);L=s.N/SR
    for b in beats:x=(t-b*s.B)%L;g*=1-depth*np.exp(-x/rel)*np.minimum(1,x/.004)
    return g
# ================= Menu: Grand Depart
def menu(out):
    s=Song('menu-grand-depart',96,32,1)
    C={'Dm9':('F3 A3 C4 E4','D2'),'Bb':('F3 Bb3 D4 A4','Bb1'),'F/A':('F3 A3 C4 G4','A1'),'C':('E3 G3 C4 D4','C2'),'Gm9':('F3 Bb3 D4 F4','G1'),'Dm7':('F3 A3 C4 D4','D2'),'As':('E3 A3 D4 E4','A1'),'A':('E3 G3 C#4 E4','A1'),'C/Bb':('E3 G3 C4 G4','Bb1'),'Am7':('E3 G3 C4 E4','A1'),'C7s':('F3 G3 Bb3 D4','C2'),'Fm9':('G3 A3 C4 E4','F2'),'A/C#':('E3 G3 A3 E4','C#2'),'Dm':('F3 A3 D4 F4','D2'),'F/C':('F3 A3 C4 F4','C2')}
    seq='Dm9 Bb F/A C Dm9 Bb Gm9 As '*2+'Bb C/Bb Am7 Dm7 Gm9 C7s Fm9 A/C# Bb C Dm F/C Bb Gm9 As A';seq=seq.split()
    s.part('piano',0,-20,0,.35,lo=60,width=.8,pedal=True);s.part('arp',0,-29,.1,.5,lo=200,hi=5000,pedal=True)
    s.part('str',48,-25,-.1,.55,lo=110);s.part('vln',48,-20.5,-.2,.55,lo=200);s.part('cello',42,-24.5,.3,.5,lo=60,width=.5);s.part('horn',60,-27,.15,.7,lo=90);s.part('low',43,-28,.05,.3)
    s.syn('sub',-24,0);s.syn('pul',-30,.45,lo=180);s.syn('kick',-23.5,.02);s.syn('snap',-26,.35);s.syn('hat',-35,.12);s.syn('air',-37,.5);s.part('timp',47,-28,0,.5)
    K=[]
    for b,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=b*4;B_=8<=b<16;C_=16<=b<30;full=16<=b<30;end=b>=30
        # low piano and held strings
        half=nm=='As' and b<16
        s.n('piano',o,[r,r+12],3.9,58 if not C_ else 68)
        if not B_ and not C_:
            for i,m in enumerate(c[:3]):s.n('piano',o+.012*i,m,1.9 if half else 3.8,42)
            if half:s.n('piano',o+2,ch('G3 C#4'),1.8,40)
        def held(k,v,cc):
            if half:s.n(k,o,cc,2,v);s.n(k,o+2,ch('E3 A3 C#4 E4') if len(cc)==4 else cc,2,v)
            else:s.n(k,o,cc,4,v)
        held('str',62,c);a,z=(50,72) if b%2==0 else (72,54)
        if b<8:a,z=a-8,z-6
        if C_:a+=26;z+=26
        if end:a,z=(92,70) if b==30 else (70,46)
        s.swell('str',o,3.75,a,z)
        if C_ or b in(14,15,30):s.n('low',o,r+(12 if r<36 else 0),4,70);s.n('horn',o,c[:2] if nm=='As' else c[1:3],4,60+(8 if b>=24 else 0))
        if b<30:
            up=[c[0]+12,c[1]+12,c[2]+12,c[3]+12]
            if b>=6:
                for i,j in enumerate((0,2,1,3,2,1,3,2)):
                    m=up[j]
                    if nm=='Bb' and m%12==10:m+=2
                    if half and i>=4 and m%12==2:m-=1
                    s.n('arp',o+i/2,m,.9,46+(6 if i%4==0 else 0)+(8 if C_ else 0))
        if C_ or (B_ and b>=12):
            for i in range(16):
                m=[r+24,r+36,c[1]+12,r+24][i%4] if False else [c[0],c[1]+12,c[2],c[1]][i%4]
                if half and i>=8 and m%12==2:m-=1
                s.put('pul',pulse(m,.16,700+600*(C_)+500*np.sin(np.pi*b/8)**2),o+i/4,(-.55,.55)[i%2],(1,.6,.8,.6)[i%4])
        if 8<=b<31:
            R=r if r>=33 else r+12
            R=max(R,31)
            for q,d in((0,1.4),(1.5,.9),(2.5,1.3)) if b<30 else ((0,3.5),):s.put('sub',sub(R,d*s.B),o+q)
        if 8<=b<30:
            for q in(0,2.5) if b%2==0 else (0,1.75,2.5):s.put('kick',kick(),o+q);K.append(o+q)
            for q in(1,3):s.put('snap',snap() if C_ else .5*np.concatenate([rim(),np.zeros(10)]),o+q,.04)
            for i in range(16 if C_ else 8):
                q=i/4 if C_ else i/2;s.put('hat',shk() if i%2 else hat(),o+q,.35,(1,.45,.7,.45)[i%4])
        if b in(15,23):s.put('air',rise(4*s.B),o,.0)
        if b in(16,24):s.put('air',nz(3.2,3500,11000,1.6,.004),o,-.2,.9);s.n('timp',o,P('Bb2')-12+12,3,96)
        if b in(15,23):
            for i in range(8):s.n('timp',o+2+i/4,P('A2'),.24,46+6*i)
    M='D5:2 A4:2 | G4:1.5 C5:2.5 | A4:2 F4:1 G4:1 | G4:3 C5:1 | D5:2 A4:2 | G4:1.5 F5:2.5 | D5:2 Bb4:2 | D5:2 C#5:2'
    s.line('piano',0,M,74);s.line('piano',8,M,82);s.line('piano',8,M,60,12)
    s.line('cello',8,'A3:4 | Bb3:3 A3:1 | C4:4 | G3:3 A3:1 | A3:4 | D4:3 C4:1 | Bb3:4 | A3:4',84)
    V='D5:1.5 F5:2.5 | E5:3 D5:1 | C5:2 G5:2 | F5:3 E5:1 | D5:1.5 F5:1.5 A5:1 | G5:3 F5:1 | E5:2 C5:2 | E5:2 C#5:2 | D5:1.5 F5:1.5 A5:1 | G5:3 E5:1 | F5:2 A5:2 | C6:3 A5:1 | A5:2 F5:2 | D5:2 Bb4:2 | D5:4 | C#5:4'
    s.line('vln',16,V,88,0,1.03);s.line('piano',16,V.replace('C6:3','C6:3'),64);s.line('cello',16,V,82,-12)
    for b in range(16,32):s.swell('vln',b*4,3.75,*( (88,112) if b%2==0 else (112,92)) if b<24 else ((100,122) if b<28 else ((118,104) if b<30 else ((100,78) if b==30 else (78,40)))))
    for k in('cello',):
        for b in range(8,32):s.swell(k,b*4,3.75,82,108) if b<30 else s.swell(k,b*4,3.75,96 if b==30 else 70,70 if b==30 else 36)
    s.ducks=('sub','str','pul','horn','low');s.finish(sidechain(s,K,.3),out=out);return s
# ================= Bike Shop: Atelier
def shop(out):
    s=Song('bike-shop-atelier',92,24,2)
    C={'Gm9':('Bb3 D4 F4 A4','G1'),'C13':('Bb3 D4 E4 A4','C2'),'Fm9':('A3 C4 E4 G4','F1'),'Dm9':('F3 A3 C4 E4','D2'),'Bb9':('A3 C4 D4 F4','Bb1'),'Am7':('G3 C4 D4 E4','A1'),'C9s':('Bb3 D4 F4 G4','C2'),'Eb9':('G3 Db4 F4 A4','Eb2'),'D9':('F#3 C4 E4 A4','D2')}
    A='Gm9 C13 Fm9 Dm9 Bb9 Am7 Gm9 C9s ';seq=(A+'Bb9 Eb9 Am7 D9 Gm9 C9s Fm9 D9 '+A).split()
    s.part('piano',0,-20,.12,.32,lo=90,width=.75);s.part('ep',4,-24,-.2,.3,lo=110,width=1);s.part('bass',32,-22,0,.06,lo=35,hi=3500,width=.3)
    s.part('gtr',26,-21.5,-.12,.4,lo=100,hi=5500,width=.5);s.part('str',48,-28,.1,.6,lo=160);s.part('kit',40,-27,.05,.22,bank=0,drum=True,lo=70,width=.8,jit=.005);s.part('vln',48,-27,-.1,.6,lo=250)
    s.syn('kick',-26.5,.02);s.syn('rim',-33,.45);s.syn('shk',-36,.1)
    for b,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=b*4;mid=8<=b<16;nx=P(C[seq[(b+1)%24]][1]);lo=r if r>=28 else r+12
        fi=r+7 if r+7<=45 else r-5
        s.n('bass',o,lo,1.4,92);s.n('bass',o+1.5,lo if b%2 else fi,.45,72);s.n('bass',o+2,fi if b%2==0 else lo+12 if lo<36 else lo,1.2,84)
        s.n('bass',o+3.5,nx+(1 if nx<r else -1) if b%2 else fi,.45,70)
        for q,d,v in((0,1.4,62),(1.5,.35,46),(2.75,1.1,54)) if b%2==0 else ((.5,1.6,58),(2.5,1.3,56)):
            for i,m in enumerate(c):s.n('ep',o+q+i*.01,m,d,v)
        if b>=4:s.n('str',o,[c[0],c[2],c[3]] if not mid else c,4,58);s.swell('str',o,3.75,*((60,88) if b%2==0 else (88,62)))
        if b>=2:
            for q in(1,3):s.n('kit',o+q,38,.3,54);
            for q in(0,2):s.n('kit',o+q,40,.5,34)
            for q in(0,1,1.75,2,3,3.75) if b%2 else (0,1,2,2.75,3):s.n('kit',o+q,51,.4,46 if q==int(q) else 32)
            if mid:
                for q in(.5,1.5,2.5,3.5):s.put('rim',rim(),o+q+(.25 if q==2.5 else 0),.3,.8)
            for i in range(16):s.put('shk',shk(),o+i/4,-.4,(.8,.35,1,.35)[i%4])
            for q,v in((0,1),(1.75,.5),(2.5,.8)):s.put('kick',kick(50,1.8,13),o+q,0,v)
    M='-:.5 D5:1.5 A4:2 | G4:1.5 C5:2.5 | -:.5 A4:.5 C5:.5 E5:2.5 | -:.5 D5:.5 C5:.5 A4:2.5 | -:.5 F5:1 D5:.5 C5:2 | -:.5 E5:1 C5:.5 G4:2 | -:.5 A4:.5 Bb4:.5 D5:1 F5:1.5 | G5:1.5 F5:.5 D5:2'
    s.line('piano',0,M,76,0,.97);s.line('piano',16,M,82,0,.97);s.line('piano',16,M,58,12,.97)
    G='F5:3 D5:1 | Db5:1.5 F5:.5 A5:2 | G5:2 E5:2 | F#5:1.5 E5:.5 C5:2 | Bb4:1 D5:1 F5:2 | G5:3 F5:1 | E5:1.5 C5:2.5 | A4:2 F#4:2'
    s.line('gtr',8,G,84,-12+0,.98);s.line('piano',8,'-:2.5 A5:.5 C6:1 | -:4 | -:2.5 C5:.5 D5:1 | -:4 | -:2.5 A5:.5 D6:1 | -:4 | -:3 G5:.5 A5:.5 | -:4',54)
    s.line('vln',16,'D5:4 | C5:4 | E5:4 | A4:4 | D5:4 | C5:4 | D5:4 | G4:4',62)
    for b in range(16,24):s.swell('vln',b*4,3.75,70,92) if b%2==0 else s.swell('vln',b*4,3.75,92,66)
    s.finish(None,out=out,rt=1.7);return s
# ================= Garage: Torque Spec
def garage(out):
    s=Song('garage-torque-spec',108,32,3)
    C={'Dm9':('F3 A3 C4 E4','D2'),'Bb':('F3 A3 D4 F4','Bb1'),'F/A':('E3 G3 C4 F4','A1'),'C6':('E3 G3 A3 D4','C2'),'Gm9':('F3 Bb3 D4 F4','G1'),'Am7':('E3 G3 C4 E4','A1'),'As':('E3 G3 D4 E4','A1')}
    C['F/A']=('F3 A3 C4 G4','A1')
    A='Dm9 Dm9 Bb Bb F/A F/A C6 C6 ';seq=(A+A+'Gm9 Gm9 Am7 Am7 Bb Bb C6 As '+A).split()
    s.part('mar',12,-24,-.2,.35,lo=130,width=.9,jit=.003);s.part('ep',4,-26,.25,.35,lo=130);s.part('piano',0,-24.5,0,.45,lo=55,width=.8)
    s.part('cello',42,-22,.12,.5,lo=60,width=.5);s.part('str',48,-26.5,0,.55,lo=130);s.part('vln',48,-22.5,-.15,.55,lo=200)
    s.syn('sub',-21.5,0);s.syn('pul',-26,.3,lo=150);s.syn('kick',-22,.02);s.syn('snap',-25.5,.25);s.syn('hat',-33,.08);s.syn('rim',-34,.5);s.syn('air',-38,.5)
    K=[];mot=ch('D4 A4 G4 C5')
    for b,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=b*4;sec=b//8;tr=-7 if nm=='Gm9' else -5 if nm in('Am7','As') else 0
        for st,j,v in((0,0,84),(3,1,70),(6,2,74),(8,3,82),(11,1,66),(14,2,68)):
            s.n('mar',o+st/4,mot[j]+tr,.4,v-(8 if sec==0 else 0))
            s.put('pul',pulse(mot[j]+tr-12,.17,650+(450 if sec in(1,2) else 0)+350*np.sin(np.pi*b/8)**2),o+st/4,.4,v/84)
            if sec==2:s.put('pul',pulse(mot[j]+tr,.12,1100),o+st/4+.75,-.5,.35)
        R=r if r>=31 else r+12
        if b>=2:
            for st,d in((0,.6),(3,.35),(6,.4),(10,.35),(12,.7)) if sec!=3 or b>=28 else ((0,2.6),):s.put('sub',sub(R,d*s.B),o+st/4)
        if b%2==0:
            s.n('piano',o,[r,r+12],7,60);s.n('piano',o+4.5 if sec else o+6,c[2]+12,2,44);s.n('piano',o+5.5 if sec else o+7,c[1]+12,2,40)
        if sec in(1,2):
            for q,d in((.75,.3),(2.5,.6)):s.n('ep',o+q,c,d,56)
        s.n('str',o,c,4,60);s.swell('str',o,3.75,*({0:(40,56),1:(60,78),2:(80,98),3:(62,48)}[sec] if b%2==0 else {0:(56,40),1:(78,60),2:(98,80),3:(48,42)}[sec]))
        if b>=4:
            br=24<=b<28
            if not br:
                for q in((0,1.75,2.5) if b%2==0 else (0,2.5,3.25)) if sec else (0,2):s.put('kick',kick(48,2.2,11),o+q);K.append(o+q)
                if sec:
                    for q in(1,3):s.put('snap',snap(),o+q,.03)
            for i in range(16):
                if br and i%4!=2:continue
                s.put('hat',hat(95 if i%4!=2 else 42),o+i/4,.3,(.9,.35,1,.45)[i%4]*(.7 if sec==0 else 1))
            for st in(5,13) if b%2 else (13,):s.put('rim',rim(),o+st/4,-.45)
        if b in(7,15,27):s.put('air',rise(4*s.B),o)
        if b in(8,16,28):s.put('air',nz(2.8,3500,11000,1.8,.004),o,0,.8)
    s.line('cello',8,'A3:4 | A3:2 C4:2 | D4:4 | D4:2 C4:2 | C4:4 | C4:2 A3:2 | G3:4 | E3:4',84,0,1.02)
    s.line('vln',16,'Bb4:4 | D5:4 | C5:4 | E5:4 | F5:4 | F5:2 D5:2 | E5:4 | D5:4',86,0,1.03);s.line('cello',16,'Bb3:4 | D4:4 | C4:4 | E4:4 | F4:4 | F4:2 D4:2 | E4:4 | D4:4',80,0)
    s.line('piano',24,'D5:2 A4:2 | G4:2 C5:2 | D5:2 A4:2 | G4:2 F5:2 | C5:2 A4:2 | G4:4 | G4:2 D5:2 | C5:4',62)
    for b in range(8,24):
        s.swell('cello',b*4,3.75,80,104) if b%2==0 else s.swell('cello',b*4,3.75,104,78)
        if b>=16:s.swell('vln',b*4,3.75,86,108) if b<23 else s.swell('vln',b*4,3.75,104,50)
    s.ducks=('sub','str','pul','ep');s.finish(sidechain(s,K,.32),out=out,rt=1.8);return s
# ================= Shop stop: Neutral Zone
def stop(out):
    s=Song('shop-stop-neutral-zone',76,24,4)
    C={'F':('A3 C4 E4','F2'),'C/E':('G3 C4 D4','E2'),'Dm':('F3 A3 D4','D2'),'Bb':('F3 A3 D4','Bb1'),'F/A':('F3 C4 G4','A1'),'Gm':('F3 Bb3 D4','G1'),'Cs':('F3 Bb3 D4','C2'),'C':('E3 G3 D4','C2'),'Am':('E3 G3 C4','A1'),'Dm/F':('A3 C4 D4','F2')}
    A='F C/E Dm Bb F/A Gm Cs C ';seq=(A+'Dm Am Bb F/A Gm Dm/F Bb Cs '+A).split()
    s.part('piano',0,-18,0,.38,lo=45,width=.85,pedal=True,jit=.009);s.part('left',0,-25,-.08,.38,lo=45,width=.85,pedal=True,jit=.008)
    s.part('cello',42,-20.5,.2,.5,lo=60,width=.5);s.part('str',48,-26,-.05,.65,lo=120);s.part('low',43,-29,.1,.4)
    for b,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=b*4;sec=b//8
        s.n('left',o,r,3.9,60)
        for i,m in enumerate((r+12 if r+12<c[0] else c[0],c[0],c[1],c[2],c[1],c[2],c[0]) ):s.n('left',o+(i+1)/2,m,1.2,42+(5 if i in(1,3) else 0)+(5 if sec==1 else 0))
        if b>=4:
            s.n('str',o,c,4,58);s.swell('str',o,3.75,*((52,74) if b%2==0 else (74,52)) if sec!=1 else ((76,100) if b%2==0 else (100,78)))
        if sec>=1:s.n('low',o,r+(12 if r<34 else 0),4,60)
    M='A4:3 C5:1 | G4:4 | D5:2 A4:2 | G4:1.5 C5:2.5 | C5:1 F5:3 | D5:2 Bb4:2 | G4:2 F4:2 | E4:2 G4:2'
    s.line('piano',0,M,70);s.line('cello',16,M,82,-12,1.02)
    s.line('piano',8,'E5:2 F5:2 | C5:3 D5:1 | D5:2 F5:2 | C5:4 | A5:2 G5:2 | F5:2 D5:2 | D5:3 C5:1 | C5:4',80)
    s.line('cello',8,'A3:4 | G3:4 | F3:2 D4:2 | A3:4 | Bb3:4 | A3:4 | F3:4 | G3:4',74,0,1.02)
    s.line('piano',16,'-:2 E5:1 G5:1 | -:4 | -:2 F5:1 A5:1 | -:4 | -:2 G5:1 C6:1 | -:4 | -:2 D5:1 F5:1 | -:4',52)
    for b in range(8,24):s.swell('cello',b*4,3.75,78,102) if b%2==0 else s.swell('cello',b*4,3.75,102,74 if b<23 else 40)
    s.finish(None,out=out,rt=2.6,target=-16,shelf=6);return s
# ================= Bike Shop, round two: Full Carbon. The groove of Torque Spec with the manners of Atelier
def shop2(out):
    s=Song('bike-shop-full-carbon',116,32,5)
    C={'Dm9':('F3 A3 C4 E4','D2'),'Bb9':('A3 C4 D4 F4','Bb1'),'Gm9':('Bb3 D4 F4 A4','G1'),'Am7':('G3 C4 D4 E4','A1'),'C9s':('Bb3 D4 F4 G4','C2'),'Eb':('G3 D4 F4 A4','Eb2'),'A9s':('G3 B3 D4 E4','A1')}
    A='Dm9 Dm9 Bb9 Bb9 Gm9 Am7 Bb9 C9s ';seq=(A+A+'Gm9 Am7 Bb9 Dm9 Gm9 Am7 Eb A9s '+A).split()
    s.part('ep',4,-22.5,-.15,.3,lo=130);s.part('piano',0,-21,.12,.35,lo=110,width=.75);s.part('vib',11,-23.5,.2,.45,lo=200,width=.9)
    s.part('bass',33,-21,0,.04,lo=32,hi=2500,width=.3,jit=.004);s.part('str',48,-28,0,.6,lo=170);s.part('vln',48,-22.5,-.12,.55,lo=220);s.part('cello',42,-25,.2,.5,lo=70,width=.5)
    s.syn('pul',-30,.4,lo=200);s.syn('kick',-21.5,.02);s.syn('snap',-28,.3);s.syn('hat',-32.5,.08);s.syn('rim',-34,.5);s.syn('air',-39,.5)
    K=[]
    for b,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=b*4;sec=b//8;nx=P(C[seq[(b+1)%32]][1]);lo=r if r>=28 else r+12;hi=lo+12
        if b%2==0:H=((0,.6,66),(1.5,.35,54),(2.75,.9,60))
        else:H=((.5,.35,56),(1.5,.6,62),(3.25,.5,54))
        for q,d,v in H:
            for i,m in enumerate(c):s.n('ep',o+q,m,d,v)
        if b>=2:
            for q,m,d,v in((0,lo,.65,96),(1.5,lo,.3,80),(1.75,hi,.2,74),(2.5,lo+7 if lo<=38 else lo-5,.4,82),(3.5,nx+(12 if nx<28 else 0)-(1 if nx!=r and b%2 else 0) if nx!=r else hi,.35,78)):s.n('bass',o+q,m,d,v)
        else:s.n('bass',o,lo,3.6,84)
        if sec:
            s.n('str',o,c,4,58);s.swell('str',o,3.75,*(((60,82) if b%2==0 else (82,60)) if sec!=2 else ((80,102) if b%2==0 else (102,80))))
        for i in range(16):
            if sec in(1,2) or b>=28:s.put('pul',pulse(c[(0,2,1,3)[i%4]]+(12 if i%8>3 else 0),.12,800+500*(sec==2)),o+i/4,(-.6,.6)[i%2],(1,.5,.75,.5)[i%4])
        brk=24<=b<26
        if b>=4 and not brk:
            for q in range(4):s.put('kick',kick(49,2.1,12),o+q);K.append(o+q)
        if b>=2 and not brk:
            for i in range(16):s.put('hat',hat(40) if i%4==2 else shk(),o+i/4,.3,(.5,.3,1,.35)[i%4])
        if b>=8 and not brk:
            for q in(1,3):s.put('snap',snap(),o+q,-.04)
        for q in((.75,2.25) if b%2 else (3.25,)):s.put('rim',rim(),o+q,-.45)
        if b in(7,15,25):s.put('air',rise(4*s.B),o)
        if b in(8,16,26):s.put('air',nz(2.6,3500,11000,1.9,.004),o,0,.8)
    M='-:.5 D5:1 A4:.5 G4:1 C5:1 | C5:2 -:2 | -:.5 D5:1 A4:.5 G4:1 C5:1 | D5:1 F5:3 | -:.5 D5:1 F5:.5 A5:2 | G5:1.5 E5:.5 C5:2 | -:.5 D5:.5 F5:1 C5:2 | D5:1 G4:3'
    s.line('piano',0,M,76,0,.97);s.line('vib',8,M,80);s.line('piano',8,M,60,-12,.97);s.line('piano',24,M,80,0,.97);s.line('vib',24,M,66,0)
    V='D5:3 F5:1 | E5:4 | D5:2 C5:2 | A4:4 | Bb4:2 D5:2 | C5:2 E5:2 | D5:2 A5:2 | G5:2 E5:2'
    s.line('vln',16,V,86,0,1.03);s.line('cello',16,V,80,-12,1.03)
    s.line('vib',16,'-:4 | -:2 G5:.5 C6:.5 A5:1 | -:4 | -:2 E5:.5 A5:.5 G5:1 | -:4 | -:2.5 G5:.5 A5:1 | -:4 | -:4',62)
    for b in range(16,24):
        for k in('vln','cello'):s.swell(k,b*4,3.75,*((84,106) if b%2==0 else (106,86)) if b<23 else (104,56))
    s.ducks=('str','pul','ep','bass');s.finish(sidechain(s,K,.24,.13),out=out,rt=1.6);return s
# ================= Cafe stop, round two: Second Espresso. A small jazz group, taking coffee very seriously
def stop2(out):
    s=Song('cafe-second-espresso',88,24,6)
    C={'Fm9':('A3 C4 E4 G4','F2'),'Dm9':('F3 A3 C4 E4','D2'),'Gm9':('F3 A3 Bb3 D4','G1'),'C13':('Bb3 D4 E4 A4','C2'),'Am7':('G3 C4 D4 E4','A1'),'D9':('F#3 C4 E4 A4','D2'),'C9s':('Bb3 D4 F4 G4','C2'),'Bb9':('A3 C4 D4 F4','Bb1'),'Bo':('Ab3 B3 D4 F4','B1'),'A7':('G3 C#4 E4 A4','A1')}
    C['Gm9']=('Bb3 D4 F4 G4','G1')
    A='Fm9 Dm9 Gm9 C13 Am7 D9 Gm9 C9s ';seq=(A+'Bb9 Bo Am7 D9 Gm9 A7 Dm9 C9s '+A).split()
    s.part('gtr',24,-23.5,-.3,.3,lo=110,width=.7);s.part('vib',11,-20.5,.15,.42,lo=180,width=.9);s.part('piano',0,-21,.2,.32,lo=90,width=.8)
    s.part('bass',32,-21.5,0,.06,lo=35,hi=3500,width=.3);s.part('kit',40,-26.5,.05,.25,drum=True,lo=80,width=.8,jit=.005);s.part('str',48,-29,-.05,.6,lo=170);s.part('cello',42,-23.5,.1,.5,lo=70,width=.5)
    s.syn('rim',-33,.45);s.syn('shk',-36,.12);s.syn('kick',-28,.02)
    for b,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=b*4;sec=b//8;nx=P(C[seq[(b+1)%24]][1]);lo=r if r>=28 else r+12;fi=lo+(6 if nm=='Bo' else 7);fi=fi if fi<=45 else fi-12;n2=nx if nx>=28 else nx+12
        s.n('bass',o,lo,1.35,90);s.n('bass',o+1.5,lo,.4,68);s.n('bass',o+2,fi,1.3,84);s.n('bass',o+3.5,fi if b%2==0 else n2+(1 if n2<lo else -1),.4,68)
        for q,d,v in((0,.45,70),(1,.3,56),(1.5,.8,72),(2.5,.45,60),(3.5,.45,66)) if b%2==0 else ((.5,.45,66),(1.5,.8,72),(2.5,.3,56),(3,.8,68)):
            for i,m in enumerate(c):s.n('gtr',o+q+i*.012,m,d,v)
        if b>=1:
            for q,v in((0,50),(1,40),(1.5,34),(2,48),(3,40),(3.5,34)):s.n('kit',o+q,51,.4,v)
            for q in(1,3):s.n('kit',o+q,38,.3,42)
            for q in(0,2):s.n('kit',o+q,40,.6,36)
            for q in(1.5,3) if b%2 else (0,.75,2.5):s.put('rim',rim(),o+q,.35,.8)
            for i in range(8):s.put('shk',shk(),o+i/2,-.4,(.6,1)[i%2])
            for q in(0,2):s.put('kick',kick(48,1.6,14),o+q)
        if sec:s.n('str',o,c,4,56);s.swell('str',o,3.75,*((62,88) if b%2==0 else (88,62)))
    M='A4:1.5 C5:.5 E5:2 | -:.5 F5:.5 E5:.5 C5:.5 A4:2 | -:.5 Bb4:.5 D5:.5 F5:1.5 D5:1 | E5:1.5 D5:.5 A4:2 | -:.5 G4:.5 C5:.5 E5:1.5 D5:1 | F#5:1.5 E5:.5 C5:2 | -:.5 D5:.5 Bb4:.5 A4:.5 D5:2 | G4:3 -:1'
    s.line('vib',0,M,80);s.line('piano',16,M,78,0,.97);s.line('piano',16,M,54,12,.97)
    s.line('vib',16,'-:4 | -:3 C6:1 | -:4 | -:3 E5:.5 G5:.5 | -:4 | -:3 A5:1 | -:4 | -:1.5 D5:.5 F5:.5 G5:1.5',62)
    V='D5:2 F5:2 | D5:1.5 F5:.5 G#5:2 | G5:2 E5:2 | F#5:1 E5:1 C5:2 | Bb4:2 D5:2 | C#5:1.5 E5:2.5 | E5:1.5 D5:.5 C5:2 | D5:2 G4:2'
    s.line('piano',8,V,78,0,.98);s.line('cello',8,V,78,-12,1.02)
    for b in range(8,16):s.swell('cello',b*4,3.75,*((80,102) if b%2==0 else (102,78)) if b<15 else (96,54))
    s.finish(None,out=out,rt=1.5,shelf=5);return s
# ================= Main theme, for the menu and the film: Grand Cyclissimo. Live drums, bass, piano, strings, brass.
def theme(out,film=False):
    s=Song('main-theme-film' if film else 'main-theme',126,51 if film else 48,7)
    C={'Dm9':('F3 A3 C4 E4','D2'),'Bb9':('A3 C4 D4 F4','Bb1'),'Gm9':('Bb3 D4 F4 G4','G1'),'C13':('Bb3 D4 E4 G4','C2'),'Am7':('G3 C4 D4 E4','A1'),'A7':('G3 C#4 E4 A4','A1'),'C9s':('Bb3 D4 F4 G4','C2'),'Fm9':('A3 C4 E4 G4','F2'),'As':('G3 B3 D4 E4','A1')}
    A='Dm9 Bb9 Gm9 C13 Am7 Dm9 Gm9 A7 ';B='Bb9 C13 Am7 Dm9 Gm9 C9s Fm9 A7 '
    I8='Dm9 Dm9 Bb9 Bb9 Gm9 Gm9 C9s A7';W=lambda x,n:x.split()[:n]
    if film:LAY=[('logo',W('Dm9 Dm9',2)),('hist',W('Dm9 Dm9 Bb9 Bb9 Gm9 Gm9 Fm9 Fm9 C9s A7',10)),('i2',W('Dm9 Bb9 C9s A7',4)),('A',W(A,8)),('A2',W(A,8)),('B',W('Bb9 C13 Am7 Dm9',4)),('brk',W('Gm9 Bb9',2)),('bld',W('C9s A7',2)),('hit',W('Dm9 '*4,4)),('tag',W('Bb9 C9s Dm9',3)),('pad',W('Dm9 '*4,4))]
    else:LAY=[('intro',W(I8,4)),('i2',I8.split()[4:]),('A',W(A,8)),('A2',W(A,8)),('B',W(B,8)),('brk',W('Dm9 Dm9 Bb9 Bb9',4)),('bld',W('Gm9 Am7 Bb9 As',4)),('fin',W(A,8))]
    seq=[];SEC=[];at={}
    for k,q in LAY:at[k]=len(seq);SEC+=[(k,p,len(q)) for p in range(len(q))];seq+=q
    assert len(seq)==s.bars
    s.part('piano',0,-19.5,.08,.3,lo=90,width=.8,jit=.004);s.part('comp',0,-25.5,-.25,.25,lo=150,width=.8,jit=.004);s.part('ep',4,-26.5,.3,.3,lo=140)
    s.part('bass',33,-20,0,.03,lo=32,hi=3000,width=.3,jit=.003);s.part('kit',0,-20,0,.16,drum=True,lo=45,width=.9,jit=.003)
    s.part('str',48,-26,-.05,.55,lo=170);s.part('vln',48,-20.5,-.15,.5,lo=220);s.part('cello',42,-25,.2,.45,lo=70,width=.5);s.part('brass',61,-25,.15,.4,lo=130);s.part('gtr',26,-24,.3,.35,lo=120,hi=6500,width=.5)
    s.syn('pul',-27.5,.35,lo=170);s.syn('kick',-24,.02);s.syn('sub',-28,0);s.syn('air',-37,.5)
    K=[];mot=ch('D4 A4 G4 C5');k_=lambda q,n,v:s.n('kit',q,n,.2,v)
    for b,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=b*4;nx=P(C[seq[(b+1)%s.bars]][1]);lo=r if r>=28 else r+12;hi=lo+12;n2=nx if nx>=28 else nx+12
        sec,p,L=SEC[b];full=sec in('A','A2','B','fin');last=full and p==L-1
        # electronic pulse carries the motif through every section
        for st,j in((0,0),(3,1),(6,2),(8,3),(11,1),(14,2)) if sec not in('logo','hist','hit','tag','pad') else ():
            m=mot[j]
            if nm in('Am7','As','A7'):m-=5
            if nm=='Gm9':m-=7
            if nm=='A7' and m%12==2:m-=1
            if nm=='A7' and m%12==0:m+=1
            s.put('pul',pulse(m,.13,900+900*(p/L)+(500 if full else 0)),o+st/4,(-.45,.45)[st%2],.9 if full else 1)
        if sec in('intro','brk','hist') and p%2==0:s.put('sub',sub(lo,7*s.B),o)
        if full or sec=='bld' or sec=='i2':
            G=((0,lo,.6,100),(.75,lo,.2,74),(1.5,hi,.35,92),(2,lo,.4,88),(2.75,lo+7 if lo<=38 else lo-5,.2,78),(3,lo+7 if lo<=38 else lo-5,.35,86),(3.5,n2-1 if (b%2 and n2-1>=28) else hi,.35,84))
            if sec=='bld':G=[(i/2,lo,.4,76+3*i) for i in range(8)]
            if sec=='i2':G=((0,lo,1.4,86),(1.5,lo,1.2,80),(3,lo,.9,78))
            for q,m,d,v in G:s.n('bass',o+q,m,d,v)
        if full:
            H=((0,.35,72),(1.5,.5,80),(2.5,.25,58),(3.5,.4,78)) if b%2==0 else ((.5,.3,64),(1.5,.5,80),(2.75,.25,60),(3.5,.4,76))
            for q,d,v in H:
                s.n('comp',o+q,c,d,v)
                if sec!='A':s.n('ep',o+q,c,d+.1,v-14)
            for q,v in((0,112),(1.5,84),(2.5,100)) if b%2==0 else ((0,110),(.75,76),(2.5,102),(3.25,72)):
                k_(o+q,36,v);s.put('kick',kick(50,2.2,13),o+q,0,v/110);K.append(o+q)
            for q in(1,3):k_(o+q,38,104);k_(o+q,40,60) if sec in('B','fin') else 0
            for q,v in((1.75,34),(2.25,30),(3.75,38)):k_(o+q,38,v)
            for i in range(16):
                if sec in('B','fin'):
                    if i%2==0:k_(o+i/4,51,82 if i%4==0 else 62)
                    if i%8==4:k_(o+i/4,44,64)
                elif i%8==6 and b%2:k_(o+i/4,46,72)
                else:k_(o+i/4,42,(84,38,66,42)[i%4])
            if last:
                for i,(n,v) in enumerate(((38,70),(38,78),(48,92),(48,86),(45,96),(45,92),(41,104),(41,108))):k_(o+2+i/4,n,v)
        elif sec=='i2':
            for i in range(8):k_(o+i/2,42,(64,44)[i%2])
            if p>=2:k_(o,36,96);k_(o+2.5,36,86)
            if p==3:
                for i in range(8):k_(o+2+i/4,38,44+9*i)
        elif sec=='brk':
            for i in range(4):k_(o+i+.5,44,46)
        elif sec=='bld':
            for i in range(4):k_(o+i,36,96);s.put('kick',kick(50,2.2,13),o+i,0,.8);K.append(o+i)
            step=.5 if p<L/2 else .25
            for i in range(int(4/step)):k_(o+i*step,38,30+int((p*4+i*step)*18.4/L))
        if full and p in(0,4):k_(o,49,104 if p==0 else 84)
        if (b+1<len(SEC) and SEC[b+1][1]==0 and SEC[b+1][0] in('A','A2','B','fin','hit')):s.put('air',rise(4*s.B),o)
        if p==0 and sec in('A','B','brk','fin'):s.put('air',nz(2.8,3500,11000,1.8,.004),o,-.1,.9)
        if sec not in('intro','A','logo','hit','tag','pad'):
            s.n('str',o,c,4,60);a,z=dict(hist=(34+3*p,46+3*p),i2=(50,72),A2=(62,84),B=(84,106),brk=(56,76),bld=(70+p*36/L,82+p*44/L),fin=(84,108)).get(sec);s.swell('str',o,3.75,*((a,z) if b%2==0 or sec=='bld' else (z,a)))
        if sec in('A2','fin'):
            for q,d,v in((1.5,.3,88),(3.5,.35,94)) if b%2==0 else ((.5,.25,84),(1.5,.9,90)):s.n('brass',o+q,[x+(12 if x<60 else 0) for x in c[1:]],d,v)
        if sec=='bld' and p>=L-2:g=p-(L-2);s.n('brass',o,c[:3],3.9,70+8*g);s.swell('brass',o,3.75,60+30*g,90+30*g)
        if sec in('fin','hit') and p==0:s.swell('brass',o,.5,115,115)
    I='D5:4 | A4:2 G4:2 | C5:4 | -:4 | D5:2 A4:2 | G4:2 F5:2 | G5:3 F5:1 | E5:2 C#5:2'
    M='D5:1.5 A4:1 G4:.5 C5:1 | C5:.5 D5:1 F5:2.5 | D5:1.5 Bb4:1 A4:.5 D5:1 | E5:1.5 D5:.5 G4:2 | E5:1.5 C5:1 G4:.5 D5:1 | E5:.5 G5:1 A5:2.5 | F5:1 A5:1 F5:.5 D5:1.5 | E5:1 G5:1 C#5:2'
    V='D5:1.5 F5:1.5 A5:1 | G5:3 E5:1 | C5:1.5 E5:1.5 G5:1 | A5:3 E5:1 | Bb4:1.5 D5:1.5 F5:1 | G5:3 F5:1 | E5:1.5 G5:1.5 C6:1 | A5:2 C#6:2'
    first=lambda x,n:'|'.join(x.split('|')[:n])
    if not film:s.line('piano',0,I,72);s.line('piano',0,I,52,-12)
    else:
        for z,v in((0,84),(12,60),(-12,58)):s.line('piano',0,'D5:2 A4:2 | G4:2 C5:2',v,z,1.6)
        s.part('bell',11,-27,0,.8,lo=300);s.line('bell',0,'D5:2 A4:2 | G4:2 C5:2',80,12,1.5)
        H='D5:4 | A4:4 | D5:2 C5:2 | F4:4 | Bb4:4 | D5:2 A4:2 | C5:4 | A4:2 E5:2 | D5:4 | C#5:4';s.line('piano',2,H,66,0,1.1)
        for p in range(0,10,2):s.n('piano',(2+p)*4,[P(C[seq[2+p]][1]),P(C[seq[2+p]][1])+12],7.5 if p<8 else 3.8,54)
        s.n('piano',44,[P('A1'),P('A2')],3.8,54)
        s.line('piano',12,'D5:2 A4:2 | F5:4 | G5:2 D5:2 | E5:2 C#5:2',76)
    for k,v in(('A',86),('A2',88),('fin',94)):
        if k in at:s.line('piano',at[k]*1,M,v,0,.95);s.line('piano',at[k],M,v-18,12 if k!='A' else -12,.95)
    nb=dict((k,len(q)) for k,q in LAY)
    s.line('gtr',at['A2'],'-:4 | -:3 C5:.5 D5:.5 | -:4 | -:2.5 C5:.5 D5:.5 E5:.5 | -:4 | -:4 | -:4 | -:2.5 E5:.5 G5:.5 A5:.5',84)
    V=first(V,nb['B']);s.line('gtr',at['B'],V,72,-12,.98);s.line('vln',at['B'],V,92,0,1.03);s.line('cello',at['B'],V,86,-12,1.03)
    if 'fin' in at:s.line('vln',at['fin'],M,90);s.line('cello',at['fin'],M,84,-12)
    if film:s.line('piano',36,'D5:2 A4:2 | F4:2 C5:2 | F5:2 G5:2 | A5:2 C#5:2',70);s.line('vln',38,'F5:4 | G5:2 A5:2',84,0,1.02)
    else:s.line('piano',32,'D5:4 | A4:2 G4:2 | C5:4 | F5:4 | D5:2 F5:2 | E5:2 G5:2 | F5:2 A5:2 | B5:2 E5:2',74);s.line('vln',36,'D5:4 | E5:4 | F5:4 | G5:2 B5:2',84,0,1.02)
    for b,(k,p,L) in enumerate(SEC):
        if k in('B','bld','fin'):
            a,z=(98,118) if b%2==0 else (118,100)
            if k=='bld':a,z=64+p*56/L,64+(p+1)*56/L
            s.swell('vln',b*4,3.75,a,z);s.swell('cello',b*4,3.75,a-6,z-6)
    if film:   # one last hit on an open D and A, left to ring
        o=160;K.append(o)
        for m,v in((P('D1'),100),(P('D2'),100),(P('A2'),84),(P('D4'),84),(P('A4'),92),(P('D5'),98),(P('A5'),86)):s.n('piano',o,m,13,v)
        s.n('bass',o,P('D2'),7,104);s.put('sub',sub(P('D1')+12,6*s.B),o);k_(o,49,116);k_(o,36,118);k_(o,57,104);s.n('brass',o,ch('D4 A4 D5'),1.2,98);s.swell('brass',o,1,118,100)
        s.n('str',o,ch('D3 A3 D4 A4'),15.5,70);s.swell('str',o,15,114,48);s.n('vln',o,ch('D5 A5'),14.5,84);s.swell('vln',o,14,116,30);s.put('air',nz(3.5,3000,11000,1.3,.004),o)
        # the quiet tag, landing on an open D and A
        s.line('piano',44,'D5:2 A4:2 | G4:2 C5:2 | D5:4',58,0,1.2);s.n('piano',176,[P('Bb1'),P('Bb2'),P('F3')],3.9,46);s.n('piano',180,[P('C2'),P('C3'),P('G3')],3.9,46);s.n('piano',184,ch('D2 D3 A3 D4 A4'),5,54);s.put('sub',sub(P('D2'),4*s.B),184)
    s.ducks=('str','pul','ep','comp');s.finish(sidechain(s,K,.2,.12),out=out,rt=1.7,target=-14,**({'even':.15,'crop':47} if film else {}));return s
# ================= Pain cave: Threshold. Jazzy drum and bass at 180 BPM, so every second beat is a pedal stroke at 90 rpm
def cave(out):
    s=Song('pain-cave-threshold',180,64,8)
    C={'Dm9':('F3 A3 C4 E4','D2'),'Bb9':('A3 C4 D4 F4','Bb1'),'Gm9':('Bb3 D4 F4 G4','G1'),'Am7':('G3 C4 D4 E4','A1'),'C13':('Bb3 D4 E4 A4','C2'),'Eb':('G3 D4 F4 A4','Eb2'),'A7':('G3 C#4 E4 A4','A1'),'Fm9':('A3 C4 E4 G4','F2')}
    A='Dm9 Bb9 Gm9 A7 Dm9 Fm9 Eb A7 ';seq=('Dm9 Dm9 Bb9 A7 '+A[:-0 or None]+'Gm9 C13 Fm9 Bb9 Eb Am7 Gm9 A7 '+'Dm9 Dm9 Bb9 A7 '+A).split()   # 32 chords, two bars each
    s.part('ep',4,-22.5,-.2,.35,lo=140);s.part('piano',0,-20.5,.1,.35,lo=130,width=.8,jit=.004);s.part('vib',11,-24,.3,.45,lo=220);s.part('bass',33,-20.5,0,.03,lo=34,hi=2600,width=.3,jit=.003)
    s.part('kit',0,-19.5,0,.14,drum=True,lo=60,width=.9,jit=.002);s.part('str',48,-26.5,0,.6,lo=180);s.part('vln',48,-22.5,-.15,.5,lo=230);s.part('brass',61,-26,.1,.4,lo=140)
    s.syn('sub',-22.5,0);s.syn('kick',-23.5,.02);s.syn('pul',-29,.35,lo=200);s.syn('air',-38,.5)
    K=[];k_=lambda q,n,v:s.n('kit',q,n,.2,v);assert len(seq)==32,len(seq)
    for h,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=h*8;lo=r if r>=28 else r+12;fi=lo+7 if lo<=38 else lo-5
        sec='in' if h<4 else 'A' if h<12 else 'B' if h<20 else 'brk' if h<24 else 'fin';on=sec in('A','B','fin')
        for q,d,v in((0,1.2,70),(1.5,.8,60),(3.5,1.6,68),(5.5,.5,56),(6.5,1.2,64)):s.n('ep',o+q,c,d,v if on else v-6)
        s.put('sub',sub(lo,(2.6 if on else 7)*s.B),o)
        if on:
            s.put('sub',sub(lo,1.2*s.B),o+3.5);s.put('sub',sub(fi,1.6*s.B),o+6)
            for q,m,d,v in((0,lo,1.2,96),(1.5,lo+12,.4,78),(2.5,lo,.8,86),(3.5,fi,.9,88),(5,lo+12,.4,80),(5.5,lo,.4,76),(6,fi,.9,90),(7,fi+(2 if nm!='A7' else 0),.8,82)):s.n('bass',o+q,m,d,v)
        for bar in(0,4):
            e=o+bar;fill=h in(11,19,31) and bar==4
            if on:
                for q,v in((0,112),(2.5,102)) if bar==0 else ((0,108),(1.75,76),(2.5,104)):k_(e+q,36,v);s.put('kick',kick(52,2,14),e+q,0,v/110);K.append(e+q)
                if fill:
                    for i,(n,v) in enumerate(((38,88),(38,60),(38,92),(48,96),(48,84),(45,100),(45,92),(41,108))):k_(e+2+i/4,n,v)
                    k_(e+1,38,106)
                else:
                    for q in(1,3):k_(e+q,38,108)
                    for q,v in((1.75,40),(2.25,36),(3.75,44)) if bar==0 else ((.5,34),(2.25,40),(3.75,38)):k_(e+q,38,v)
                for i in range(8):k_(e+i/2,51 if sec!='A' else 42,(86,56)[i%2]);
                if sec!='A':k_(e+1,44,60);k_(e+3,44,60)
            else:
                for i in range(4):k_(e+i,44 if sec=='brk' else 42,(66,48)[i%2])
                if h in(2,3,22,23):k_(e,36,100);k_(e+2,36,88);s.put('kick',kick(52,2,14),e,0,.8);s.put('kick',kick(52,2,14),e+2,0,.7)
                if h in(3,23) and bar==4:
                    for i in range(16):k_(e+i/4,38,32+5*i)
        if h in(4,12,24):k_(o,49,106);s.put('air',nz(2.6,3500,11000,1.8,.004),o)
        if h in(8,16,28):k_(o,49,84)
        if h in(3,11,19,23):s.put('air',rise(8*s.B),o)
        for i in range(32):
            if sec!='A' or h>=8:s.put('pul',pulse(c[(0,2,1,3,2,3)[i%6]]+12,.09,900+600*(sec in('B','fin'))),o+i/4,(-.55,.55)[i%2],(1,.5,.75,.5)[i%4])
        if h>=2:
            a,z=dict(A=(58,78),B=(78,102),fin=(80,104),brk=(56,76)).get(sec,(48,62));s.n('str',o,c,8,60);s.swell('str',o,7.5,a,z) if h%2==0 else s.swell('str',o,7.5,z,a)
        if sec in('B','fin'):
            for q,d,v in((3.5,.5,88),(6.5,.6,92)):s.n('brass',o+q,[x+(12 if x<60 else 0) for x in c[1:]],d,v)
    M='D5:1.5 A4:1.5 G4:1 | C5:4 | -:1 D5:1.5 F5:1.5 | C5:4 | D5:1.5 Bb4:1.5 A4:1 | D5:3 F5:1 | E5:1.5 C#5:2.5 | A4:4 | D5:1.5 A4:1.5 G4:1 | C5:2 E5:2 | G5:1.5 E5:1.5 C5:1 | D5:4 | -:1 D5:1.5 F5:1.5 | A5:3 G5:1 | E5:1.5 G5:2.5 | C#5:4'
    V='D5:4 | F5:3 A5:1 | G5:4 | E5:4 | C5:4 | E5:2 G5:2 | F5:4 | D5:4 | G5:3 F5:1 | D5:4 | E5:3 D5:1 | C5:4 | D5:2 F5:2 | A5:4 | G5:3 E5:1 | C#5:4'
    s.line('piano',8,M,86,0,.96);s.line('piano',48,M,90,0,.96);s.line('piano',48,M,72,12,.96);s.line('vln',24,V,90,0,1.02);s.line('piano',24,V,66,-12)
    s.line('vib',0,'D5:4 | A4:4 | G4:4 | C5:4 | D5:4 | F5:4 | E5:4 | C#5:4',76);s.line('vib',40,'D5:4 | A4:4 | G4:4 | C5:4 | D5:4 | F5:4 | E5:4 | C#5:4',80);s.line('vln',48,M,86,0,1.0)
    for b in range(24,64):
        if b<40 or b>=48:s.swell('vln',b*4,3.75,*((94,114) if b%2==0 else (114,94)))
    s.ducks=('str','pul','ep','sub');s.finish(sidechain(s,K,.24,.1),out=out,rt=1.4,target=-14);return s
# ================= Museum: Provenance. Cool, unhurried and reverent: vibraphone, piano, upright bass, bowed cello
def museum(out):
    s=Song('museum-provenance',80,24,9)
    C={'Dm9':('F3 A3 C4 E4','D2'),'G13':('F3 A3 B3 E4','G1'),'Bb9':('F3 A3 C4 D4','Bb1'),'A7':('G3 C#4 E4','A1'),'As':('G3 B3 D4 E4','A1'),'Gm9':('F3 A3 D4','G1'),'Fm9':('E3 G3 A3 C4','F1'),'Em7':('G3 B3 D4','E2'),'Eb':('G3 Bb3 D4','Eb2'),'C9s':('F3 G3 Bb3 D4','C2')}
    C['Fm9']=('G3 A3 C4 E4','F1')
    A='Dm9 G13 Dm9 G13 Bb9 Fm9 Em7 A7 ';seq=(A+'Gm9 C9s Fm9 Bb9 Eb Gm9 As A7 '+A).split()
    s.part('vib',11,-20,.15,.5,lo=170);s.part('ep',4,-24.5,-.2,.4,lo=120);s.part('piano',0,-20,0,.42,lo=80,width=.8);s.part('bass',32,-21.5,0,.08,lo=34,hi=3200,width=.3)
    s.part('kit',40,-29,.05,.35,drum=True,lo=90,width=.8,jit=.006);s.part('cello',42,-21.5,.12,.55,lo=65,width=.5);s.part('str',48,-26.5,-.05,.65,lo=150);s.syn('rim',-33,.6);s.syn('sub',-30,0)
    for b,nm in enumerate(seq):
        c,r=C[nm];c=ch(c);r=P(r);o=b*4;sec=b//8;lo=r if r>=28 else r+12;fi=lo+7 if lo+7<=45 else lo-5
        s.n('bass',o,lo,1.9,86);s.n('bass',o+2.5,fi,.9,70);s.n('bass',o+3.5,lo+12 if lo<34 else lo,.4,60);s.put('sub',sub(lo,2.2*s.B),o)
        for i,m in enumerate(c):s.n('ep',o+.02*i,m,1.8,58);s.n('ep',o+2.5+.015*i,m,1.2,48)
        if b>=2:
            for q,v in((0,44),(1,36),(1.75,28),(2,42),(3,36),(3.75,28)):s.n('kit',o+q,51,.5,v)
            for q in(0,2):s.n('kit',o+q,40,.9,32)
            s.put('rim',rim(),o+3,.3);
            if b%2:s.put('rim',rim(),o+1.5,.3,.5)
        if b>=4:s.n('str',o,c,4,58);s.swell('str',o,3.75,*((( 62,88) if b%2==0 else (88,62)) if sec!=1 else ((82,104) if b%2==0 else (104,80))))
    M='D5:2 A4:2 | G4:1.5 B4:2.5 | -:1 D5:1 E5:.5 C5:1.5 | B4:4 | -:.5 D5:.5 F5:1 C5:2 | E5:1.5 C5:.5 A4:2 | G4:1 B4:1 D5:2 | C#5:4'
    s.line('vib',0,M,80);s.line('piano',16,M,76);s.line('piano',16,M,54,12)
    V='D5:3 A4:1 | G4:2 D5:2 | E5:3 C5:1 | D5:4 | G5:2 D5:2 | F5:2 D5:2 | E5:4 | C#5:4'
    s.line('cello',8,V,86,-12,1.03);s.line('piano',8,'-:2 F5:1 A5:1 | -:4 | -:2 G5:1 C6:1 | -:4 | -:2 Bb5:1 G5:1 | -:4 | -:2 B4:1 D5:1 | -:4',62)
    s.line('cello',16,'A3:4 | B3:4 | A3:4 | B3:4 | A3:4 | G3:4 | B3:4 | A3:4',72,0,1.02)
    for b in range(8,24):s.swell('cello',b*4,3.75,*((86,108) if b%2==0 else (108,84)) if b<16 else ((62,84) if b%2==0 else (84,60)))
    s.finish(None,out=out,rt=2.4,shelf=5,target=-15.5);return s
ALL=dict(menu=menu,shop=shop,garage=garage,stop=stop,shop2=shop2,stop2=stop2,theme=theme,film=lambda o:theme(o,True),cave=cave,museum=museum)
if __name__=='__main__':
    o=os.environ.get('OUT','.')
    for k in sys.argv[1:] or ALL:ALL[k](o)

# The opening film's score, played straight. D minor, 96 beats a minute, one bar is 2.5 seconds: the same chords and the same four notes (D A G C) as the game's menu music.
# Needs fluidsynth and the FluidR3 soundfont (Frank Wen, MIT licence; Ubuntu: apt install fluidsynth fluid-soundfont-gm).  python3 intro-score.py out.wav
import sys,struct,subprocess,wave,tempfile,os
import numpy as np
SR=44100;BPM=96;B=60/BPM;BAR=4*B;BARS=36;TPQ=480;SF='/usr/share/sounds/sf2/FluidR3_GM.sf2';rng=np.random.default_rng(4)
PARTS={};MIX={}
def part(n,prog,gain,pan=64,rev=60):PARTS[n]=(prog,[(0,'c',91,rev),(0,'c',10,pan),(0,'c',11,127)]);MIX[n]=gain
def note(p,bar,beat,m,d,v):
    j=rng.uniform(-.006,.006) if p in('piano','high') else 0;t=max(0,bar*4+beat+j);PARTS[p][1].extend([(t,'n',m,int(np.clip(v+rng.integers(-3,4),1,127))),(t+d,'o',m,0)])
def swell(p,bar,beats,a,b):
    for i in range(int(beats*4)+1):PARTS[p][1].append((bar*4+i/4,'c',11,int(a+(b-a)*i/(beats*4))))
part('piano',0,2.6,60,72);part('slow',49,.42,64,80);part('cello',42,1.0,72,70);part('spic',48,.75,58,50);part('horn',60,.5,74,80);part('timp',47,.8,64,70);part('high',0,1.0,84,110);part('bell',8,.9,64,110);part('basses',43,.7,64,50)
# one chord to a bar: bass, then the notes above it
Dm=(38,(53,57,60,64));Bb=(34,(50,57,58,65));F=(41,(52,57,60,65));C=(36,(50,55,60,64));LOOP=[Dm,Bb,F,C];TUNE=(74,81,79,72)
def pad(b,c,d,v,p='slow',up=0):
    for m in c[1]:note(p,b,0,m+up,d*4-.1,v)
# ---- the studio's four notes, on a white screen
for q,n_ in zip((.6,1.4,2.2,3.0),TUNE):note('bell',0,q,n_+12,5-q,74);note('piano',0,q,n_,6-q,60)
for n_ in(50,57,62):note('slow',0,2.8,n_,4,50)
note('piano',0,3,38,4.5,60)
# ---- two hundred years of bicycles: a piano, alone, and then not quite alone
OLD=[Dm,Bb,F,C,Dm,Bb,C]
for i,c in enumerate(OLD):
    b=2+i;v=46+3*i;note('piano',b,0,c[0],3.9,v);note('piano',b,.02,c[0]+12,3.9,v-10)
    for k,n_ in enumerate(c[1]):note('piano',b,.5+k*.5,n_,3.4-k*.5,v-12)
    note('piano',b,0,(74,81,79,72,74,77,76)[i],3.6,v+12)
    if i in(1,3,5):note('piano',b,2.5,(76,69,74)[i//2],1.4,v)
    if i>=2:pad(b,c,1,34+4*i);note('cello',b,0,c[0]+12,3.9,38+4*i)
swell('slow',4,20,50,100);swell('cello',4,20,50,100)
# ---- the lamp, and then every tooth, spoke and bolt
note('basses',9,.5,38,3.4,74);note('cello',9,.5,50,3.4,64);note('timp',9,.5,38,3,64);note('piano',9,.5,26,3.5,70);note('piano',9,.5,38,3.5,60);note('high',9,2,74,2,56)
for i in range(3):
    b=10+i;c=(Bb,F,C)[i];note('piano',b,0,c[0],3.9,68+5*i);note('piano',b,0,c[0]+12,3.9,60+5*i);note('timp',b,0,c[0] if c[0]>35 else c[0]+12,2,48+7*i);note('basses',b,0,c[0],3.9,64+7*i);pad(b,c,1,54+9*i)
    note('high',b,0,TUNE[i+1],3.6,70+4*i);note('piano',b,.01,TUNE[i+1],3.6,64+4*i)
    for e in range(8):note('spic',b,e*.5,(c[1][0],c[1][2],c[1][1],c[1][2])[e%4]+12,.22,38+9*i+(8 if e%4==0 else 0))
swell('slow',10,12,64,122);swell('cello',9,16,90,120)
for b,c in zip((13,14),(Dm,Bb)):                                          # it comes off a moment after the bar
    k=.96 if b==13 else 0
    for n_ in c[1]:note('slow',b,k,n_,3.95-k,96);note('slow',b,k,n_+12,3.95-k,84)
    for n_ in (c[0]+12,c[0]+19):note('horn',b,k,n_,3.9-k,92)
    note('basses',b,k,c[0],3.9-k,100);note('cello',b,k,c[0]+12,3.9-k,96);note('timp',b,k,38 if b==13 else c[0]+12,3,104 if b==13 else 70);note('piano',b,k,c[0]-12 if c[0]>36 else c[0],3.8-k,96);note('piano',b,k,c[0]+12,3.8-k,84)
for b,q,n_,d in((13,.96,74,2),(13,3,81,1),(14,0,81,1.9),(14,2,79,1),(14,3,76,1)):
    for p,v,u in(('slow',104,0),('high',92,12),('piano',90,0),('horn',84,-12)):note(p,b,q,n_+u,d,v)
# ---- the road. Drums and strings while it moves; when the film stops to look at a bicycle, so does the music
STILL=(16,18,22,25,29);RIDE=range(15,32)
for i,b in enumerate(RIDE):
    c=LOOP[i%4];big=b>=26;v=0 if b<20 else 6 if b<26 else 14
    if b in STILL:
        pad(b,c,1,86);pad(b,c,1,60,'slow',12);note('timp',b,0,c[0] if c[0]>35 else c[0]+12,3,84);note('basses',b,0,c[0],3.9,90);note('piano',b,0,c[0],3.9,88);note('piano',b,0,c[0]-12 if c[0]>36 else c[0]+12,3.9,72)
        for q,n_ in((0,TUNE[i%4]),(2,TUNE[(i+1)%4])):note('high',b,q,n_+12,2,78);note('piano',b,q,n_,2,76)
        continue
    note('basses',b,0,c[0],3.9,84);note('cello',b,0,c[0]+12,3.9,80+v);pad(b,c,1,66+v)
    for e in range(16):note('spic',b,e*.25,(c[1][0]+12,c[1][1]+12,c[1][2]+12,c[1][1]+12)[e%4],.2,(82 if e%4==0 else 62 if e%2==0 else 50)+v)
    note('piano',b,0,c[0],3.8,78+v);note('piano',b,0,c[0]+12,3.8,70+v);note('horn',b,0,TUNE[i%4]-12,3.8,62+v)
    if b>=17:note('piano',b,0,TUNE[i%4],3.6,80+v);note('high',b,0,TUNE[i%4]+12,3.6,64+v)
    if big:note('slow',b,0,TUNE[i%4],3.8,96)
swell('slow',13,12,122,122);swell('cello',13,12,122,122)
# ---- the name, then one more thing, then the open fifth the menu starts from
for n_ in(26,38,50):note('piano',32,0,n_,9,104)
for n_ in(50,57,62,69,74):note('slow',32,0,n_,7.6,104)
for n_ in(50,57,62):note('horn',32,0,n_,6.5,96)
note('basses',32,0,38,7.6,104);note('cello',32,0,50,7.6,100);note('timp',32,0,38,4,118)
for q,n_ in zip((1,2.5,4,5.5),TUNE):note('piano',32,q,n_,3,82);note('high',32,q,n_+12,3,76)
swell('slow',32,8,124,50);swell('horn',32,8,120,40);swell('cello',32,8,124,50)
note('piano',34,.9,38,6,58);note('cello',34,.9,50,5,54)
for q,n_,v in((.9,74,60),(2.4,81,60),(3.9,79,56)):note('piano',34,q,n_,4,v)
for n_,v in((26,56),(38,56),(45,46),(50,44),(57,44),(62,42)):note('piano',35,1,n_,5,v)
note('slow',34,.9,50,6.5,60);note('slow',34,.9,57,6.5,56);swell('slow',34,7,90,10)
def vl(n):
    o=[n&127];n>>=7
    while n:o.insert(0,n&127|128);n>>=7
    return bytes(o)
def render(name,prog,ev,d):
    ev=sorted(ev,key=lambda e:(round(e[0]*TPQ),{'c':0,'o':1,'n':2}[e[1]]));o=b'\0\xff\x51\x03'+struct.pack('>I',int(60e6/BPM))[1:]+bytes((0,0xc0,prog));t=0
    for q,k,a,b in ev:
        n=round(q*TPQ);o+=vl(n-t)+bytes(({'c':0xb0,'n':0x90,'o':0x80}[k],a,b));t=n
    o+=vl(TPQ*8)+b'\xff\x2f\0';p=os.path.join(d,name);open(p+'.mid','wb').write(b'MThd'+struct.pack('>IHHH',6,0,1,TPQ)+b'MTrk'+struct.pack('>I',len(o))+o)
    subprocess.run(['fluidsynth','-ni','-q','-g','.7','-r',str(SR),'-o','synth.reverb.room-size=.78','-o','synth.reverb.damp=.35','-o','synth.reverb.width=1.0','-o','synth.reverb.level=.7','-F',p+'.wav',SF,p+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    w=wave.open(p+'.wav');return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768
N=int(BARS*BAR*SR);S=np.zeros((N,2))
with tempfile.TemporaryDirectory() as d:
    for n,(prog,ev) in PARTS.items():
        a=render(n,prog,ev,d)[:N];S[:len(a)]+=a*MIX[n];print(n,round(float(np.abs(a).max()),2),end='  ')
# sub bass and drums: low, dry and few
def add(x,bar,beat,g,pan=0):
    i=int((bar*4+beat)*B*SR);x=x[:max(0,N-i)];S[i:i+len(x),0]+=x*g*(1-max(0,pan));S[i:i+len(x),1]+=x*g*(1+min(0,pan))
T=lambda d:np.arange(int(d*SR))/SR
def sub(m,d):t=T(d);f=440*2**((m-69)/12);return(np.sin(2*np.pi*f*t)+.18*np.sin(4*np.pi*f*t))*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.12)
def band(x,a,b):f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(np.fft.rfft(x)*(1/(1+(a/np.maximum(f,1))**4))*(1/(1+(f/b)**4)),len(x))
def kick():t=T(.5);return np.sin(2*np.pi*(46*t+3.2*(1-np.exp(-t*34))))*np.exp(-t*8)
def snare():t=T(.6);return band(rng.normal(size=len(t)),700,6500)*np.exp(-t*11)*.8+np.sin(2*np.pi*176*t)*np.exp(-t*22)*.6
def hat():t=T(.07);return band(rng.normal(size=len(t)),6500,14000)*np.exp(-t*70)
def boom():t=T(2.6);return np.sin(2*np.pi*(33*t+5*(1-np.exp(-t*9))))*np.exp(-t*1.7)
def rise(d):t=T(d);u=t/d;return band(rng.normal(size=len(t)),500,7000)*u**2.6*np.minimum(1,(1-u)/.02)
def cloth():t=T(1.3);u=t/1.3;return band(rng.normal(size=len(t)),220,2600)*np.sin(np.pi*np.minimum(1,u*1.2))**2
for i,c in enumerate((Bb,F,C)):add(sub(c[0],BAR),10+i,0,.06+.02*i)
add(boom(),0,.6,.1);add(boom(),9,.5,.2);add(rise(BAR),12,0,.05);add(cloth(),13,.8,.1);add(boom(),13,.96,.42)
for b,c in zip((13,14),(Dm,Bb)):add(sub(c[0],BAR*(.76 if b==13 else 1)),b,.96 if b==13 else 0,.13)
add(rise(BAR),14,0,.06)
for i,b in enumerate(RIDE):
    c=LOOP[i%4]
    if b in STILL:add(boom(),b,0,.34);add(sub(c[0],BAR),b,0,.1);continue
    add(sub(c[0],BAR),b,0,.17);add(kick(),b,0,.42)
    if b>=17:add(kick(),b,2.5,.3);add(snare(),b,2,.17)
    if b>=26:add(kick(),b,1.5,.24);add(snare(),b,3.75,.06)
    for e in range(8 if b<26 else 16):q=e*(.5 if b<26 else .25);add(hat(),b,q,.05 if e%2 else .03,.3)
add(boom(),15,0,.4);add(rise(BAR*2),30,0,.08);add(boom(),32,0,.55);add(sub(38,7*B),32,0,.13);add(cloth(),34,.8,.09)
g=np.interp(np.arange(N)/SR/BAR,(0,8.9,9,11,13,33.6,34,36),(2.4,2.0,1.5,1.5,1,1,2,2));S*=g[:,None]  # the quiet pages, brought up so they can be heard on a phone
S/=np.abs(S).max();S=np.tanh(S*1.35);S*=.84/np.abs(S).max();f=int(1.8*SR);S[-f:]*=np.linspace(1,0,f)[:,None]**1.3
w=wave.open(sys.argv[1],'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((S*32767).astype('<i2').tobytes());w.close()
b_=int(BAR*SR);print('\nloudness by bar',[round(float(np.sqrt((S[i*b_:(i+1)*b_]**2).mean())),3) for i in range(BARS)])

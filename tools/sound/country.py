# Menu and garage loops: modern country with a pop low end, kept quiet. An earlier round, no longer in the game. The garage is garage-torque-spec, from serious.py. python3 country.py <name>
# Needs songs.py beside it for the shared pieces.
import sys;_a=sys.argv[:];sys.argv=['x','int']
import builtins
src=open(__file__.replace('country.py','songs.py')).read().rsplit('globals()[sys',1)[0];exec(src);sys.argv=_a
O=2;RG=np.random.default_rng(3)
def string(m,d,v=1,t60=3.2,s=.72,pick=.16,soft=5200,slide=0,srate=14,vib=0,mute=0,body=1):
    """a plucked string: noise going round a loop that loses a little top end each time"""
    f0=f(m);sr=SR*O;N=max(8,int(sr/f0-(1-s)));L=int((d+.12)*sr*1.12)+N*3;L=min(L,int(6*sr));y=np.zeros(L+N)
    e=RG.uniform(-1,1,N);E=np.fft.rfft(e);q=np.fft.rfftfreq(N,1/sr);e=np.fft.irfft(E/np.sqrt(1+(q/soft)**4),N);e-=np.roll(e,int(N*pick));e/=np.abs(e).max()+1e-9
    y[:N]=e;g=10**(-3*N/(sr*(t60 if not mute else mute)))
    k=N
    while k<L:
        n=min(N,L-k);a=y[k-N:k-N+n];b=np.empty(n);b[1:]=y[k-N:k-N+n-1];b[0]=y[k-N-1] if k-N-1>=0 else e[-1];y[k:k+n]=g*(s*a+(1-s)*b);k+=n
    t=T(d+.1);r=f0*(N+1-s)/sr*O*2**((-slide*np.exp(-t*srate)+vib*np.clip((t-.25)/.4,0,1)*np.sin(2*np.pi*5.2*t))/12);p=np.cumsum(r);x=np.interp(p,np.arange(L),y[:L])
    x=x*np.minimum(1,t/.0008)*np.where(t>d,np.exp(-(t-d)*38),1)
    if body:
        X=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);G=(q/75)**2/(1+(q/75)**2)*(1+1.1*np.exp(-((q-105)/22)**2)+.8*np.exp(-((q-205)/35)**2)+.45*np.exp(-((q-410)/90)**2)+.35*np.exp(-((q-2600)/1100)**2));x=np.fft.irfft(X*G,len(x))
    return x*v
def acu(m,d,v=1,**k):return string(m,d,v,**{'t60':3.4,'s':.8,'soft':4200+2600*v,**k})
def dobro(m,d,v=1,slide=0,**k):
    x=string(m,d,1,t60=4.2,s=.86,pick=.09,soft=7500,slide=slide,srate=13,vib=.13,body=0);return filt(np.tanh(x*1.5),150,4600)*v+.5*filt(x,900,1900)*v
def banjo(m,d,v=1):return filt(string(m,d,1,t60=.9,s=.88,pick=.07,soft=9000,body=0),330,6500)*v
def bari(m,d,v=1,trem=5.4):   # low electric guitar through a trembling amp
    x=string(m,d,1,t60=5,s=.7,pick=.12,soft=3800,body=0);t=T(len(x)/SR)[:len(x)];x=x[:len(t)];return filt(np.tanh(x*1.2),60,3000)*(.72+.28*np.sin(2*np.pi*trem*t))*v
def steel(m,d,v=1,slide=0,att=.16):
    t=T(d+.35);vb=.085*np.clip((t-.35)/.6,0,1)*np.sin(2*np.pi*4.9*t);ph=2*np.pi*np.cumsum(f(m)*2**((-slide/(1+np.exp((t-.13)*32))+vb)/12))/SR
    e=(1-np.exp(-t/att*2.2))*np.where(t>d,np.exp(-(t-d)*9),1)*np.exp(-t*.18);return sum(np.sin(k*ph+k*k)*k**-1.55*np.sin(k*np.pi*.23)*2*e**(1+.1*k) for k in range(1,11) if f(m)*k<7000)*.5*v
def s808(m,d,v=1):
    t=T(d+.12);ph=2*np.pi*np.cumsum(f(m)*(1+1.4*np.exp(-t*55)))/SR;return np.tanh(1.7*np.sin(ph)*np.exp(-t*.75)+.12*np.sin(2*ph)*np.exp(-t*2))*env(t,d,.004,28)*v
def snap(s):
    x=np.zeros(int(.2*SR))
    for d,g in((0,.5),(.009,1)):
        n=nz(s,.16,1500,5200,48);k=int(d*SR);x[k:k+len(n)]+=n*g
    t=T(.06);x[:len(t)]+=.35*np.sin(2*np.pi*1750*t)*np.exp(-t*95);return x
def stomp():
    t=T(.35);return (np.sin(2*np.pi*(58*t+1.1*(1-np.exp(-t*40))))*np.exp(-t*13)+.3*np.sin(2*np.pi*96*t)*np.exp(-t*24))*np.minimum(1,(.35-t)/.03)
def hatt(s,op=0):return nz(s,.22 if op else .05,6800,14000,13 if op else 85)
def strum(s,c,beat,d,pan,vol,up=0,sp=.013,send=.25,**k):
    L=c[::-1][:4] if up else c
    for i,m in enumerate(L):s.add(acu(m,d,(.62 if up else 1)*(1-.04*i),**k),beat+i*sp*(.7 if up else 1)/s.B,pan,vol,send,.0015)
def duck(s,beats,depth=.5,rel=.22):
    g=np.ones(s.N);t=np.arange(int(rel*3*SR))/SR;e=1-depth*np.exp(-(t/rel)**2)*np.minimum(1,t/.006)
    for b in beats:
        i=int(s.at(b)*SR)%s.N;n=min(len(e),s.N-i);g[i:i+n]=np.minimum(g[i:i+n],e[:n])
    s.D*=g;s.W*=g
def done(s,name,shelf=1.9,rev=1.9,wet=.5,drive=1.25,extra=None):
    def m(D):
        X=np.fft.rfft(D,axis=1);q=np.fft.rfftfreq(D.shape[1],1/SR);u=(q/2600)**2;X*=(1+(shelf-1)*u/(1+u))/np.sqrt(1+(q/15500)**12)*(1-.22*np.exp(-((q-260)/130)**2));D=np.fft.irfft(X,D.shape[1],axis=1)
        return extra(D) if extra else D
    finish(s,name,rev,wet,drive,(260,6500),m)
def harm(m,c):   # the closest note of the chord that sits at least a third below
    return max(x for x in(k%12+o for k in c for o in range(24,97,12)) if x<=m-3)
def join(a,b):a.D+=b.D;a.W+=b.W
# guitar shapes, low string to high
Dv=dict(Bm=[47,54,59,62,66],G=[43,50,55,59,62,67],D=[50,57,62,66],A=[45,52,57,61,64],Asus=[45,52,57,62,64],Em=[40,47,52,55,59,64],C=[48,52,55,60,64],Cadd=[48,52,55,62,64],Am=[45,52,57,60,64],Dsus=[50,57,62,67],Fs=[42,50,57,62,66],E=[40,47,52,56,59,64],E7=[40,47,50,56,59,64],F=[41,48,53,57,60])
# ---------- menu: County Line. Half-time, picked acoustic, steel sighing over a deep bass
def county():
    s=Song(78,24,31);p=Song(78,24,32);B=s.B
    P=['Bm','G','D','A','Bm','G','D','A','Bm','G','D','A','Em','G','Bm','A','G','A','Bm','D','G','A','D','Asus'];R=dict(Bm=35,G=31,D=38,A=33,Asus=33,Em=28)
    PT=[0,2,3,4,1,3,4,2];kb=[]
    for b,n in enumerate(P):
        o=b*4;c=Dv[n];sec=b//8;r=R[n];r=r+12 if r<30 else r
        for k in range(8):   # fingerpicking, eighths
            i=min(PT[k] if k else 0,len(c)-1);p.add(acu(c[i],1.5*B if k==0 else .95*B,(.95,.6,.7,.62,.8,.6,.72,.58)[k],soft=4300),o+k/2,-.22,.23,.3,.004)
        if sec:
            for q,u,v in((0,0,.6),(1.5,1,.42),(2.5,0,.5),(3.5,1,.42)):strum(p,[m+0 for m in c],o+q,.55*B,.42,.1*v/.6,u,mute=.5 if q==2.5 else 0)
        for i,m in enumerate(c[-3:]):p.add(pad(m,4*B,1.9,.7),o,(-.6,.6,0)[i],.02 if sec<2 else .034,.7)
        if sec!=2 or b>=20:
            for q,d in((0,1.6),(2.5,1.3)):s.add(s808(r+(12 if r<33 else 0) if q==0 else r+(12 if r<33 else 0),d*B),o+q,0,.27,0,0)
            for q in(0,2.5):s.add(kick(50,1.8,14),o+q,0,.36,0,0);kb.append(o+q)
        else:s.add(sub(r+12 if r<33 else r,3.8*B),o,0,.28)
        s.add(snap(s),o+2,.06,.2,.5,.002)
        if sec and(sec!=2 or b>=20):s.add(snare(s,180,5200,24,.35),o+2,0,.09,.35,0)
        if sec!=2 or b>=20:
            for k in range(8):s.add(hatt(s),o+k/2+(.04 if k%2 else 0),.28,(.045,.028)[k%2],.08)
            if b%4==3:
                for k in range(6):s.add(hatt(s),o+3+k/6,.28,.016+.004*k,.08,0)
        for k in range(16):s.add(nz(s,.07,4500,11000,60,.012),o+k/4,-.4,(.014,.006,.011,.007)[k%4],.1)
    # the steel: long notes, lots of silence
    L=[(3,2,61,1.9,2),(4,0,62,3.2,1),(6,2,66,.9,0),(6,3,64,.9,2),(7,0,64,2.8,2),
       (8,1,66,2.6,2),(9,.5,67,1.4,1),(9,2,66,.9,1),(9,3,62,.9,4),(10,0,64,1.4,-2),(10,1.5,62,2.2,2),(11,1,61,2.6,-1),(12,1,67,1.4,2),(12,2.5,64,1.2,-2),(13,0,62,2.8,4),(14,1,66,1.4,2),(14,2.5,69,1.2,3),(15,0,64,3,5),
       (17,1,69,2.8,2),(18,0,66,3.4,3),(21,1,69,1.4,2),(21,2.5,73,1.3,4),(22,0,74,3.2,1),(23,1,71,.9,3),(23,2,69,1.7,2)]
    for b,q,m,d,sl in L:p.add(steel(m,d*B,1,sl),b*4+q,.16,.15,.75);p.add(steel(harm(m,Dv[P[b]]),d*B,.8,sl),b*4+q,.36,.055,.75)
    for b,q,m in[(16,0,79),(16,2,74),(17,0,76),(18,0,78),(18,2,81),(19,0,78),(20,0,79),(20,2,74),(21,0,76)]:p.add(piano(m,1.9*B,.7),b*4+q,-.2,.09,.75)
    duck(p,kb,.28,.16);join(s,p);done(s,'menu-county-line')
# ---------- menu: Tailgate Lights. A soft four on the floor under a picked guitar
def tailgate():
    s=Song(108,32,41);p=Song(108,32,42);B=s.B
    P=['Em','Cadd','G','Dsus']*2+['Em','Cadd','G','D']*4+['Am','Cadd','Em','D']*1+['Am','Cadd','G','Dsus'];R=dict(Em=40,Cadd=36,G=43,D=38,Dsus=38,Am=33);kb=[]
    for b,n in enumerate(P):
        o=b*4;c=Dv[n];sec=b//8;r=R[n];full=1<=sec<3
        A=[c[0],c[-2],c[-3],c[-1],c[-2],c[-3],c[-1],c[-2]]
        for k,q in enumerate((0,.75,1.5,2,2.5,3,3.5)):p.add(acu(A[k],.9*B,(.95,.65,.8,.6,.75,.6,.7)[k],soft=4000,mute=.9 if k%2 else 0),o+q,-.3,.23,.35,.004)
        if full:
            for q,u,v in((0,0,.8),(1,0,.5),(1.5,1,.55),(2.5,1,.55),(3,0,.6),(3.5,1,.5)):strum(p,c,o+q,.42*B,.4,.085*v/.6,u,.009)
        for i,m in enumerate(c[-3:]):p.add(pad(m,4*B,1.75,.35),o,(-.7,.7,0)[i],.045 if full else .035,.6);p.add(pad(m+12,4*B,2,.5),o,(.6,-.6,0)[i],.012,.7)
        if sec:
            for q in((0,1,2,3) if sec<3 else (0,)):s.add(kick(49,1.7,13),o+q,0,.37 if sec<3 else .28,0,0);kb.append(o+q)
        for q,d in((0,.7),(1.5,.45),(2.5,.9)) if full else ((0,3.6),):p.add(sub(r if r>=36 else r+12,d*B)if full else sub(r if r>=36 else r+12,d*B,.8),o+q,0,.21)
        if sec:
            for q in(1,3):s.add(snap(s),o+q,.05,.15,.45,.002);
            if full:
                for q in(1,3):s.add(snare(s,185,6000,26,.25),o+q,0,.05,.4,0)
                for q in(.5,1.5,2.5,3.5):s.add(hatt(s,1),o+q,.25,.022,.1)
        for k in range(16):s.add(nz(s,.05,5500,12000,80,.008),o+k/4,.35 if k%2 else -.35,(.018,.007,.013,.008)[k%4]*(1 if sec else .7),.08)
        if full and b%2:
            for k,m in enumerate((c[-1]+12,c[-2]+12,c[-3]+12,c[-1]+12)):p.add(banjo(m,.4*B),o+2+k/2,.5,.05,.5)
    H=[(0,.5,71,.9,2),(0,1.5,74,2.2,3),(1,.5,76,.9,2),(1,1.5,74,2.2,-2),(2,.5,71,.9,3),(2,1.5,69,.9,-2),(2,2.5,67,1.3,2),(3,0,69,3.2,2)]
    H2=[(0,.5,71,.9,2),(0,1.5,74,2.2,3),(1,.5,76,.9,2),(1,1.5,79,2.2,3),(2,.5,78,.9,-1),(2,1.5,74,2,4),(3,0,76,1.4,2),(3,1.5,74,2.2,-2)]
    for o,h in((8,H),(12,H2),(16,H),(20,H2)):
        for b,q,m,d,sl in h:
            p.add(steel(m-12,d*B,1,sl,.09),(o+b)*4+q,.12,.14,.65)
            if o>=16:p.add(steel(harm(m-12,Dv[P[o+b]]),d*B,.8,sl,.09),(o+b)*4+q,-.3,.06,.65)
    for b,q,m,d,sl in[(4,0,64,3,2),(6,2,62,3.5,2),(24,1,60,2.8,-2),(25,1,62,2.8,2),(26,1,59,2.8,-1),(28,1,64,2.8,2),(29,1,67,2.8,3),(30,1,62,1.4,-2),(30,2.5,62,1.4,4),(31,0,57,3,-2)]:p.add(steel(m,d*B,1,sl,.3),b*4+q,.2,.12,.8)
    duck(p,kb,.42,.15);join(s,p);done(s,'menu-tailgate-lights',1.8)
# ---------- garage: Gravel Drive. Dobro, stomp and snap, low guitar. Nobody in a hurry
def gravel():
    s=Song(74,20,51,.14);p=Song(74,20,52,.14);B=s.B
    P=['Em']*4+['C','G','Em','Em']+['Em','Em','C','D']+['Am','Em','C','D']+['Em','G','G','Em'];R=dict(Em=28,C=36,G=31,D=38,Am=33);kb=[]
    for b,n in enumerate(P):
        o=b*4;c=Dv[n];r=R[n];hi=b>=8
        for q in(0,2.75) if b%2 else (0,1.75):p.add(bari(c[0],1.6*B,1),o+q,-.3,.3,.4)
        s.add(s808(r+12 if r<33 else r,1.7*B),o,0,.25,0,0);s.add(s808(r+12 if r<33 else r,1.1*B,.85),o+2.75 if b%2 else o+1.75,0,.22,0,0)
        for q in(0,1.75) if b%2==0 else (0,2.75):s.add(stomp(),o+q,0,.3,.12,.002);kb.append(o+q)
        s.add(snap(s),o+1,.08,.16,.5,.003);s.add(snap(s),o+3,-.08,.18,.5,.003)
        if hi:
            for q in(1,3):s.add(snare(s,170,4200,20,.5),o+q,0,.09,.35,.002)
            for q,u,v in((.5,1,.5),(1.5,1,.55),(2.5,1,.5),(3.5,1,.5)):strum(p,c,o+q,.3*B,.45,.09,u,.01,mute=.35)
        for k in range(8):s.add(hatt(s),o+k/2,.3,(.03,.018)[k%2] if hi else .014,.08,.004)
        for i,m in enumerate(c[-3:]):p.add(pad(m,4*B,2.1,.8),o,(-.6,.6,0)[i],.018,.8)
        if 4<=b<8 or b>=12:
            for k,i in enumerate((0,2,3,2,4,3,2,3)):p.add(acu(c[min(i,len(c)-1)],.8*B,.7 if k%2 else .9,soft=3800),o+k/2,.35,.15,.3,.004)
    r=[(0,0,52,.7,1),(0,.75,55,.45,1),(0,1.25,57,.6,2),(0,2,59,1.7,2),(1,.75,57,.4,0),(1,1.25,55,.4,0),(1,1.75,52,1.9,3)]
    r2=[(0,0,52,.7,1),(0,.75,55,.45,1),(0,1.25,57,.6,2),(0,2,62,.9,2),(0,3,59,.8,0),(1,.5,57,.6,2),(1,1.25,55,.4,0),(1,1.75,52,1.9,2)]
    for o,L in((0,r),(2,r2),(6,r),(8,r),(18,r2)):
        for b,q,m,d,sl in L:p.add(dobro(m,d*B+.25,1,sl),(o+b)*4+q,.12,.24,.45,.006)
    for b,q,m,d,sl in[(4,1,64,1.4,2),(4,2.5,62,1.2,2),(5,.5,59,2.6,3),(10,1,64,1.3,2),(10,2.5,67,1.3,3),(11,0,66,1.3,-1),(11,1.5,62,2,4),(12,1,64,1.4,2),(12,2.5,60,1.4,4),(13,.5,59,2.8,-1),(14,1,64,1.3,2),(14,2.5,67,1.3,3),(15,0,69,2.9,2)]:p.add(steel(m,d*B,1,sl,.14),b*4+q,-.12,.14,.75)
    duck(p,kb,.18,.13);join(s,p);done(s,'garage-gravel-drive',1.7,2.1,.42,1.4)
# ---------- garage: Screen Door. A porch guitar, brushed drums and a warm bass
def screen():
    s=Song(86,20,61,.2);p=Song(86,20,62,.2);B=s.B
    P=['G','Cadd','G','D']*1+['G','Cadd','Em','D']+['Em','C','G','D']*2+['Am','Cadd','G','Dsus'];R=dict(G=31,Cadd=36,C=36,D=38,Dsus=38,Em=40,Am=33);kb=[]
    for b,n in enumerate(P):
        o=b*4;c=Dv[n];r=R[n];r=r+12 if r<33 else r;sec=b//4
        for k,(q,i,v) in enumerate(((0,0,1),(.5,3,.6),(1,2,.7),(1.5,4,.65),(2,1,.85),(2.5,3,.6),(3,2,.7),(3.5,4,.6))):p.add(acu(c[min(i,len(c)-1)],1.1*B,v,soft=4500),o+q,-.2,.25,.25,.005)
        for q in(1,3):strum(p,c[1:],o+q,.22*B,.35,.075,0,.008,mute=.25)
        for q,m,d in((0,r,1.3),(1.75,r,.5),(2.5,r+7 if r<40 else r-5,1.1)):s.add(bass(m,d*B,1,.3),o+q,0,.3)
        if sec:
            for q in(0,1.75,2.5):s.add(kick(48,1.7,14),o+q,0,.3 if q!=1.75 else .18,0,.003);kb.append(o+q)
            for q in(1,3):s.add(nz(s,.2,1200,6500,19,.004),o+q,.05,.11,.3,.003);s.add(rim(),o+q,.05,.03,.4,.003)
        for k in range(16):s.add(nz(s,.08,3800,10000,45,.018),o+k/4,.3 if k%2 else -.1,(.022,.009,.016,.011)[k%4],.1)
        for i,m in enumerate(c[-3:]):p.add(organ(m,3.9*B,.8),o,(-.4,.4,0)[i],.016,.5)
    for b,q,m,d,sl in[(2,2,59,1.4,2),(3,0,57,2.6,2),(5,1,64,1.4,2),(5,2.5,62,1.2,2),(6,0,59,2.8,3),(7,1,62,2.6,4),(8,1,67,1.4,2),(8,2.5,64,1.3,3),(9,0,64,2.6,-2),(10,1,62,1.4,2),(10,2.5,59,1.3,3),(11,0,57,2.8,2),(12,1,67,1.4,2),(12,2.5,71,1.3,3),(13,0,67,2.6,4),(14,1,66,.8,-1),(14,2,62,1.6,4),(15,.5,57,2.8,-2),(17,1,64,2.6,2),(18,1,62,1.4,2),(18,2.5,59,1.3,3),(19,0,62,3,3)]:p.add(steel(m,d*B,1,sl),b*4+q,.18,.13,.7)
    for b,k in((9,0),(13,0),(15,0)):
        for i,(q,m) in enumerate(((2,67),(2.5,64),(3,62),(3.5,59))):p.add(dobro(m-12+0,.45*B,.8,1 if i%2==0 else 0),b*4+q,-.35,.14,.4)
    duck(p,kb,.14,.12);join(s,p);done(s,'garage-shop-radio-country',1.6,2.4,.36,1.25,dusty)
def dusty(D):
    n=D.shape[1];q=np.fft.rfftfreq(n,1/SR);X=np.fft.rfft(D,axis=1);X*=(.45+.55*(q/140)**2/(1+(q/140)**2))/np.sqrt(1+(q/6500)**6)*(1+.3*np.exp(-((q-1200)/800)**2));Y=np.fft.irfft(X,n,axis=1);lv=np.sqrt((Y**2).mean());Y=np.tanh(Y/lv*.35)/.35*lv;Y=.8*Y+.2*Y.mean(0)
    cr=np.zeros(n)
    for a in RG.integers(0,n-60,int(n/SR*5)):cr[a:a+30]+=np.exp(-np.arange(30)/6)*RG.uniform(-.4,.4)
    return Y+lv*(filt(cr,700,6000)*.8+filt(RG.normal(size=n),400,6000)*.016)
if len(sys.argv)>2:   # check the tune against the chords
    log=[];NM={}
    def wrap(fn):
        def g(m,d,*a,**k):x=fn(m,d,*a,**k);NM[id(x)]=(m,d,fn.__name__);log.append(x);return x
        return g
    steel=wrap(steel);dobro=wrap(dobro);acu=wrap(acu);bari=wrap(bari);piano=wrap(piano);NT=[];_ad=Song.add
    def add(s,x,beat,*a,**k):
        if id(x) in NM:NT.append((beat,)+NM[id(x)]+(s.B,))
        return _ad(s,x,beat,*a,**k)
    Song.add=add;finish=lambda *a,**k:0
    globals()[sys.argv[1]]()
    for q,m,d,n,B in NT:
        if n in('acu','bari'):continue
        ln=d/B
        bad=[(round(q2%4,2),m2) for q2,m2,d2,n2,_ in NT if n2 in('acu','bari') and q2<q+ln-.3 and q2+min(d2/B,1.5)>q+.3 and (m-m2)%12 in(1,11) ]
        if bad and ln>=1:print(sys.argv[1],n,'bar',int(q//4),'beat',round(q%4,2),'note',m,'for',round(ln,1),'against',sorted({x[1] for x in bad}))
    raise SystemExit
globals()[sys.argv[1]]()

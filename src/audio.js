import z_pr from'../assets/sound/pr.ogg';
import z_segment_start from'../assets/sound/segment-start.ogg';
import z_segment_finish from'../assets/sound/segment-finish.ogg';
import z_level_up from'../assets/sound/level-up.ogg';
import z_spare_change from'../assets/sound/spare-change.ogg';
import z_power_up from'../assets/sound/power-up.ogg';
import z_turn_ahead from'../assets/sound/turn-ahead.ogg';
import z_turn_picked from'../assets/sound/turn-picked.ogg';
import z_gear_shift from'../assets/sound/gear-shift.ogg';
import z_secret_found from'../assets/sound/secret-found.ogg';
import intro from'../assets/sound/intro.ogg';
import theme from'../assets/sound/theme.ogg';
import showroom from'../assets/sound/showroom.ogg';
import garage from'../assets/sound/garage.ogg';
import shop from'../assets/sound/shop.ogg';
// The menu theme and the game sounds are rendered by tools/sound/*.py. Road, bike and weather sounds are made live.
const SFX={'pr':z_pr,'segment-start':z_segment_start,'segment-finish':z_segment_finish,'level-up':z_level_up,'spare-change':z_spare_change,'power-up':z_power_up,'turn-ahead':z_turn_ahead,'turn-picked':z_turn_picked,'gear-shift':z_gear_shift,'secret-found':z_secret_found},// file, where the loop starts, how long it is, and how loud to play it (the Bike Shop file is 3 dB hotter than the rest)
LOOP={theme:[theme,.12,45.714286],showroom:[showroom,.12,54.33961,.7],garage:[garage,.12,71.111111],shop:[shop,.12,55.384626]};
export class Audio{constructor(){this.vol={music:.5,fx:.7};}
 start(){if(this.c){this.c.resume();return;}const c=this.c=new(window.AudioContext||window.webkitAudioContext)();this.m=c.createDynamicsCompressor();this.m.connect(c.destination);this.mus=c.createGain();this.fx=c.createGain();this.mus.connect(this.m);this.fx.connect(this.m);this.setVol();
  const b=this.nb=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.6+(Math.random()*2-1)*.4;d[i]=l;}
  const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;const bi=c.createBiquadFilter();bi.type=type;bi.frequency.value=f;bi.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(bi).connect(g).connect(this.fx);s.start(0,Math.random()*2);return{g,f:bi};};
  this.wind=loop('bandpass',420,.5);this.tyre=loop('bandpass',950,.7);this.surf=loop('lowpass',520,.3);this.rain=loop('highpass',3800,.3);this.grit=loop('bandpass',2600,.8);
  const dl=c.createDelay(1);dl.delayTime.value=.34;const fb=c.createGain();fb.gain.value=.32;const wet=c.createGain();wet.gain.value=.3;dl.connect(fb).connect(dl);dl.connect(wet).connect(this.mus);this.dl=dl;this.buf={};const dec=(k,u)=>c.decodeAudioData(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength)).then(b=>{this.buf[k]=b;}).catch(()=>{});dec('intro',intro);for(const k in SFX)dec(k,SFX[k]);for(const k in LOOP)dec(k,LOOP[k][0]);this.next=c.currentTime+.2;this.st=0;this.ph=0;this.bird=0;}
 setVol(){if(this.c){this.mg=null;if(!this.riding)this.mus.gain.value=this.vol.music*1.15;this.fx.gain.value=this.vol.fx*.8;}}
 tone(f,t,d,g,type='triangle',out,a=.01){const c=this.c,o=c.createOscillator(),e=c.createGain();o.type=type;o.frequency.value=f;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(e);e.connect(out||this.mus);if(!out)e.connect(this.dl);o.start(t);o.stop(t+d+.05);return o;}
 hit(t,f,g,d){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;const b=c.createBiquadFilter();b.type='highpass';b.frequency.value=f;const e=c.createGain();e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(b).connect(e).connect(this.mus);s.start(t,Math.random()*2,d+.05);}
 // ---- the menu theme loops with no gap. Rides have no music, so you can play your own.
 music(k){if(this.song===k)return;const c=this.c;if(this.src){const t=c.currentTime,{q,g,v}=this.src;this.src=null;g.gain.setValueAtTime(v,t);g.gain.linearRampToValueAtTime(0,t+2.4);q.stop(t+2.5);}this.song=null;const L=LOOP[k],b=k&&this.buf[k];if(!b)return;
  const g=c.createGain(),v=g.gain.value=L[3]||1;g.connect(this.mus);const t=c.currentTime+.05,q=c.createBufferSource();q.buffer=b;q.loop=true;q.loopStart=L[1];q.loopEnd=L[1]+L[2];q.connect(g);q.start(t,L[1]);this.src={q,g,v};this.song=k;}
 // the film's music, played once. Its clock is what the picture follows
 score(k){const c=this.c,b=this.buf[k];if(!b)return null;const q=c.createBufferSource(),g=c.createGain(),t0=c.currentTime+.06;g.connect(this.mus);q.buffer=b;q.connect(g);this.mus.gain.cancelScheduledValues(c.currentTime);this.mus.gain.value=this.vol.music*1.15;this.mg=null;q.start(t0);return{time:()=>c.state==='running'?Math.max(0,c.currentTime-t0):undefined,stop(){const t=c.currentTime;g.gain.setValueAtTime(1,t);g.gain.linearRampToValueAtTime(0,t+.45);q.stop(t+.5);}};}
 play(k,g=1,rate=1){if(!this.c||!this.buf[k])return;const q=this.c.createBufferSource(),e=this.c.createGain();q.buffer=this.buf[k];q.playbackRate.value=rate;e.gain.value=g;q.connect(e).connect(this.fx);q.start();this.last=k;}
 // ---- foley: short filtered bursts and a few resonant pings
 burst(t,f,q,g,d,type='bandpass'){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const e=c.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.0015);e.gain.exponentialRampToValueAtTime(.0003,t+d);s.connect(b).connect(e).connect(this.fx);s.start(t,Math.random()*2.5,d+.03);}
 ping(t,f,g,d){this.tone(f,t,d,g,'sine',this.fx,.0012);}
 clip(on=true){if(!this.c)return;const t=this.c.currentTime+.02;(on?[0,.62]:[0,.38]).forEach((o,i)=>{const a=t+o;if(on){this.burst(a,900,2,.3,.05);this.burst(a+.035,2600,5,.75,.045);this.ping(a+.036,1850+i*120,.09,.05);this.ping(a+.036,3420+i*90,.05,.035);this.burst(a+.04,260,1.5,.5,.09);}else{this.burst(a,1900,4,.55,.04);this.ping(a,1480,.06,.05);this.burst(a+.03,700,2,.25,.07);}});}
 gear(up,kind,load=0){this.play('gear-shift',.75+.35*load,up?1.03:.95);}
 hub(t,style,v){if(style==='silent')return;if(style==='bees'){this.burst(t,3600,3,.56,.013);this.ping(t,1720,.13,.016);}else if(style==='loud'){this.burst(t,2900,5,.52,.016);this.ping(t,2350,.065,.014);}else this.burst(t,2500,6,.2,.013);}
 // pawls: a slow tick when rolling gently, a swarm at speed
 coast(style,v,dt){if(!this.c)return;const t=this.c.currentTime,r=Math.min(style==='bees'?190:style==='loud'?90:46,v*(style==='bees'?15:style==='loud'?9:5));this.hn=Math.max(this.hn||0,t);let n=0;while(this.hn<t+Math.max(.05,dt*1.6)&&n++<40){this.hub(this.hn,style,v);this.hn+=1/r*(.94+Math.random()*.12);}}
 // a big sheet coming off, and the room holding its breath
 whoosh(){if(!this.c)return;const c=this.c,t=c.currentTime,s=c.createBufferSource(),b=c.createBiquadFilter(),e=c.createGain();s.buffer=this.nb;b.type='bandpass';b.Q.value=.7;b.frequency.setValueAtTime(500,t);b.frequency.linearRampToValueAtTime(2600,t+.55);b.frequency.linearRampToValueAtTime(400,t+1.1);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.9,t+.3);e.gain.exponentialRampToValueAtTime(.0003,t+1.1);s.connect(b).connect(e).connect(this.fx);s.start(t,0,1.2);}
 // a brush and a bucket
 scrub(){if(!this.c)return;const t=this.c.currentTime;for(let i=0;i<7;i++)this.burst(t+i*.13,1500+i%2*900,.9,.34,.12);}
 // a bike dropping into the clamp
 clank(){if(!this.c)return;const t=this.c.currentTime;for(const [d,f,g] of[[0,1900,.09],[.02,820,.12],[.34,1450,.1],[.36,610,.16]])this.ping(t+d,f,g,.12);this.burst(t+.35,320,1,.5,.09);}
 hush(s){if(this.c)this.quiet=this.c.currentTime+s;}
 // a harbor bell, a long way off
 bell(v=1){if(!this.c)return;const t=this.c.currentTime;for(const [k,g,d] of[[1,.05,3.2],[2.01,.03,2.2],[2.74,.018,1.4],[4.1,.009,.8]])this.tone(311*k,t,d,g*v,'sine',this.fx);}
 blip(n=0){if(!this.c)return;const t=this.c.currentTime;this.tone(660*2**(n/12),t,.14,.1,'sine',this.fx);}
 fanfare(){this.play('segment-finish',.9);}
 update(dt,{squeak=0,rough=0,cobble=0,wet=0,eff=0,riding=false,hubS='quiet',v,cad,moss,tide,rainOn,storm=0,air=0,paused}){if(!this.c||this.c.state!=='running')return;this.eff=(this.eff||0)+(Math.min(1,Math.max(0,eff))-(this.eff||0))*Math.min(1,dt*.5);this.riding=riding;const t=this.c.currentTime,s=(p,x)=>p.setTargetAtTime(x,t,.25);const want=riding||!(this.vol.music>0)?0:this.vol.music*1.15,now=t<(this.quiet||0)?0:want;if(now!==this.mg){this.mg=now;this.mus.gain.cancelScheduledValues(t);this.mus.gain.setTargetAtTime(now,t,now?.5:want?.04:.35);}this.music(want?this.room||'theme':null);
  s(this.wind.g.gain,Math.min(.5,(v/16)**2*.42)+(this.room?0:.03)+air*.42*(.8+.2*Math.sin(t*.9)*Math.sin(t*.37)));s(this.wind.f.frequency,300+v*30+air*160*Math.sin(t*.53));s(this.tyre.g.gain,Math.min(.12,v*.011)*(1+wet*1.3));s(this.grit.g.gain,rough*Math.min(.2,v*.02)*(.75+.25*Math.sin(t*23)));s(this.surf.g.gain,tide*.3*(.6+.4*Math.sin(t*.7)));s(this.rain.g.gain,Math.max(rainOn?moss*.1:0,storm*.34));
  if(cad<3&&v>.8)this.coast(hubS,v,dt);else if(!this.room)this.hn=0;
  // a dry chain chirps once a pedal stroke
  if(squeak>.02&&cad>20&&v>.8){this.sq=(this.sq||0)-dt;if(this.sq<0){this.sq=60/cad*(.97+Math.random()*.06);const f=2650+Math.random()*260,o=this.tone(f,t,.075,.012+.03*squeak,'triangle',this.fx,.02);o.frequency.linearRampToValueAtTime(f*1.16,t+.06);}}
  // cobbles knock, wet roads hiss
  if(cobble>.1&&v>1){this.ck=(this.ck||0)-dt;if(this.ck<0){this.ck=.42/v+Math.random()*.03;this.burst(t,190+Math.random()*90,2,.34,.05);}}
  s(this.tyre.f.frequency,950+wet*2100);
  this.bird-=dt;if(this.bird<0&&!this.room){this.bird=2+Math.random()*6;if(tide<.6){const f=2300+Math.random()*1500,n=2+Math.random()*4|0;for(let i=0;i<n;i++){const o=this.tone(f,t+i*.13,.1,.018,'sine',this.fx,.012);o.frequency.linearRampToValueAtTime(f*(1.1+Math.random()*.3),t+i*.13+.08);}}else{for(let i=0;i<3;i++){const o=this.tone(1250,t+i*.26,.24,.02,'sawtooth',this.fx,.04);o.frequency.linearRampToValueAtTime(880,t+i*.26+.2);}}}}
}

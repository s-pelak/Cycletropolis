// Original stylised cyclist with IK legs, built in code.
import * as THREE from 'three';
import * as K from './kit.js';
import {mat} from './env.js';
import {clamp,lerp} from './util.js';import * as BKit from './bikekit.js';import {FRAMES,wheelFor,build} from './garage.js';import {paintMat,partsMat} from './paint.js';import {wheelKey,dressParts,tuned} from './parts.js';import * as BD from './body.js';import {head} from './head.js';import * as BR from './brenda.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const DEF={skin:'#e6b08a',hair:'#5a3524',style:'short',jersey:'#ff6f59',accent:'#fff3df',shorts:'#1f3d42',helmet:'#fff3df',bike:'#2f8a8a',socks:'#f4b740',pattern:'hoop',eyes:'#5a3b24',build:'mid',quirk:'coffee',kind:'endure'};
export const OPT={eyes:['#5a3b24','#3f7fb5','#4d8f4a','#7a7f86','#2a1f1c'],skin:['#f6d2b8','#e6b08a','#c98a5f','#9a6240','#6e432c','#4a2c1f'],hair:['#241a17','#5a3524','#a5642c','#e0b25a','#c9c4bd','#e35d9a'],style:['short','bun','long','curly'],jersey:['#ff6f59','#f4b740','#8db548','#2f8a8a','#4f7fd1','#8a5ac2','#e35d9a','#25343a'],accent:['#fff3df','#25343a','#ff6f59','#f4b740','#7cd3e0'],pattern:['hoop','sash','peaks','plain'],helmet:['#fff3df','#25343a','#ff6f59','#f4b740','#2f8a8a'],bike:['#2f8a8a','#ff6f59','#f4b740','#25343a','#e35d9a','#eef2f0','#7a5ac2'],socks:['#fff3df','#f4b740','#ff6f59','#25343a']};
// bike space: +z forward, y up, origin on the road between the wheels
const BB=V(0,.285,-.02),REAR=V(0,.34,-.43),CR=.17;
const cache=new Map();const memo=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k);};
let PM,BM;const HS=1.02;
// a private copy of a shared material, so only this bike gets dirty
const own=m=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;return c;};
export class Rider{
 constructor(look={},o={}){PM=PM||mat({roughness:.55});this.g=new THREE.Group();this.lean=new THREE.Group();this.g.add(this.lean);this.o=o;this.phase=Math.random()*6;this.w=0;this.setLook({...DEF,...look});}
 setLook(L){this.look=L;const old=[...this.lean.children];old.forEach(c=>this.lean.remove(c));this.cl?.forEach(g=>g.dispose());this.cl=[];const M=g=>{const m=new THREE.Mesh(g,PM);m.castShadow=true;m.receiveShadow=!this.o.bot;this.lean.add(m);return m;};
  const F=FRAMES[L.fid]?L.fid:'regular',T=FRAMES[F].t,W0=wheelFor(F,L.wid),W=L.fit?wheelKey(W0,L.fit,F):W0,tw=BKit.tireOf(F),ownC=L.own,pal=ownC?Object.assign([L.bike,K.C(L.bike).multiplyScalar(.45).getStyle(),K.C(L.bike).getHSL({}).l>.55?'#23262b':'#ffffff'],{f:L.fin||'gloss'}):FRAMES[F].paint[L.pt||0]||FRAMES[F].paint[0];this.kind=FRAMES[F].sh.drop?'gravel':T==='mtb'?'xc':FRAMES[F].sh.st[1]>.03?'aero':T==='gravel'?'gravel':'endure';this.bar=FRAMES[F].sh.bar;BM=BM||partsMat();
  this.dec=[];this.lods=[];this.nr=undefined;if(L.moto){this.kind='moto';this.bar=null;this.hd_=null;this.fr=M(memo('mo'+L.bike,()=>BR.moto(L.bike)));this.fp=this.fr;this.wr=M(memo('mor',()=>BR.motoWheel(0)));this.wr.position.set(...BR.AX.rear);this.wf=M(memo('mof',()=>BR.motoWheel(1)));this.wf.position.set(...BR.AX.front);this.ck=this.pd=null;this.lean.add(BR.plates());this.body();return;}
  // each bike piece has a full model for close up and a light one for the distance
  const dec=(k,f,par)=>{const [g,m]=memo(k,f),o=new THREE.Mesh(g,m);o.renderOrder=2;par.add(o);this.dec.push(o);},B=(k,f,mt=BM)=>{const o=new THREE.Mesh(memo(k+'|1',()=>f(0)),mt);o.castShadow=true;o.receiveShadow=!this.o.bot;this.lean.add(o);this.lods.push([o,()=>memo(k+'|0',()=>f(1)),()=>memo(k+'|1',()=>f(0))]);return o;};
  const tape=pal.t||(K.C(pal[0]).getHSL({}).l>.72&&T==='road'?'#f3f1ea':'#15171a'),fk='f'+F+tape,pair=lo=>memo(fk+lo,()=>BKit.frame(F,tape,lo)),pk='p'+F+pal.join()+(pal.n||'')+(pal.f||'');
  this.fr=B(fk+'a',lo=>pair(lo)[0],memo(pk,()=>paintMat(pal)));this.fp=B(fk+'b',lo=>pair(lo)[1]);dec('d'+pk,()=>BKit.decals(F,pal),this.lean);if(memo('fm'+F,()=>BKit.fits(F)||0))dec('fm'+F,()=>0,this.lean);
  this.wr=B('w'+W+tw,lo=>BKit.wheel(W,tw,T,0,lo));this.wr.position.copy(REAR);this.wf=B('v'+W+tw,lo=>BKit.wheel(W,tw,T,1,lo));const G=BKit.geoOf(F);this.wf.position.copy(G.FRONT);this.hd_=G.BAR?[.315,G.BAR.y+.052,G.BAR.z-.018]:null;for(const w of[this.wr,this.wf])dec('r'+W+tw+(w===this.wf?'f':''),()=>BKit.rimDecal(W,tw,w===this.wf),w);const tk=L.fit?.tires?.k||'stock';for(const w of[this.wr,this.wf])dec('tt'+tw+T+tk,()=>BKit.tireText(tw,T,tk),w);
  this.ck=B('c'+T,lo=>BKit.crank(T,lo));this.ck.position.copy(BB);{const gn=L.fit?tuned(F,W0,L.fit).group:build(F,W0).group;if(/^(SCRAM|Shimmyno|Champ)/.test(gn))dec('ct'+gn.split(' ')[0],()=>BKit.crankText(gn),this.ck);}this.pd=[-1,1].map(x=>{const o=B('pd'+T,lo=>BKit.pedal(T,lo));o.userData.s=x;return o;});if(!this.o.bot)this.near(true);
  // parts from the garage: private copies, so the near and far models are the same from here on
  if(L.fit){dressParts(this,F,W0,L.fit);const mine=[this.fp,this.wr,this.wf,this.ck];for(const l of this.lods)if(mine.includes(l[0])){const g=l[0].geometry;l[1]=l[2]=()=>g;}}
  if(L.dirt!==undefined){for(const m of this.mud||[])m.dispose();this.mud=[];const P=own(BM),Q=own(this.fr.material);this.mud=[P,Q];this.fr.material=Q;for(const o of[this.fp,this.wr,this.wf,this.ck])o.material=P;this.setDirt(L.dirt);}
  this.body();}
 setDirt(d){this.dirt=d;for(const m of this.mud||[]){m.userData.dirt=d;if(m.dirtU)m.dirtU.value=d;}}
 // the rider: one skinned mesh for the body, one for the head
 body(){const L=this.look,k='b'+[L.jersey,L.accent,L.shorts,L.skin,L.socks,L.build,JSON.stringify(L.wear)].join();const g=this.bg=new THREE.Group();this.lean.add(g);const {B,sk}=BD.skeleton(g),m=this.bm=new THREE.SkinnedMesh(memo(k+'|1',()=>BD.bodyGeo(L)),BD.bodyMat(L));m.castShadow=true;m.receiveShadow=!this.o.bot;m.boundingSphere=new THREE.Sphere(V(0,.85,.05),1.1);g.add(m);m.bind(sk,new THREE.Matrix4());this.B=B;this.J={};this.lods.push([m,()=>memo(k+'|0',()=>BD.bodyGeo(L,1)),()=>memo(k+'|1',()=>BD.bodyGeo(L))]);
  this.hd=new THREE.Mesh(this.hg(this.mood||0,this.o.bot),PM);this.hd.scale.setScalar(HS);this.hd.castShadow=true;this.hd.receiveShadow=!this.o.bot;g.add(this.hd);this.lods.push([this.hd,()=>this.hg(this.mood||0,1),()=>this.hg(this.mood||0)]);this.W??={climb:0,stand:0,sprint:0,draft:0,tuck:0,drop:0};this.pose();}
 bodyOff(){this.bg.visible=false;}
hg(m,lo=0){const L=this.look;return memo('h'+(lo?1:0)+[L.skin,L.hair,L.style,L.helmet,L.eyes,L.plume,L.tache,L.glass,L.lens,L.beard,L.bare,L.accent,L.fc,L.seed,JSON.stringify(L.face),m],()=>head(L,m,lo?1:0));}
 // work out every expression ahead of time, so a change of mood never costs a frame
 moods(){for(const m of[0,1,2])this.hg(m);}
 near(v,close=v){const k=v?close?2:1:0;if(this.nr!==k){this.nr=k;for(const o of this.dec)o.visible=v;for(const [o,a,b] of this.lods)o.geometry=k===2?b():a();}}
 setMood(m){if(this.mood===m)return;this.mood=m;this.hd.geometry=this.hg(m,this.nr!==undefined&&this.nr<2);}
 // which position the ride calls for, eased from one to the next
 update(dt,v,cad,lean=0,power=0,grade=0,draft=0){const W=this.W,mt=this.kind==='xc',ped=cad>20&&power>0,ftp=this.ftp||230;this.w+=v/.342*dt;this.cad=cad;this.tm=(this.tm||0)+dt;
  if(cad>3)this.phase+=cad/60*Math.PI*2*dt;else if(v>1){const h=Math.PI,x=((this.phase-h/2)%h+h)%h;this.phase+=(h-x)%h*Math.min(1,dt*2.5);} // stop pedaling and the cranks come level
  const hard=ped&&power>ftp*(this.spr?1.45:1.8)&&cad>62&&v>5&&grade<.07;this.spr=hard&&!this.o.noStand;
  this.hill=grade>.045&&ped?(this.hill||0)+dt:Math.max(0,(this.hill||0)-dt*3);const every=grade>.08?26:40,up=ped&&cad<82&&grade>.045&&this.hill>4&&this.hill%every<(grade>.08?13:10); // out of the saddle in spells
  const go={sprint:this.spr?1:0,stand:!this.spr&&up&&!this.o.noStand?1:0,climb:ped&&grade>.03?clamp((grade-.03)/.035,0,1):0,draft:draft>.02&&ped&&grade<.03&&v>6&&!this.bar?1:0,tuck:!ped&&grade<-.025&&v>9&&!mt&&!this.bar?1:0,drop:!ped&&grade<-.025&&v>4&&mt?1:0};
  for(const k in go)W[k]=lerp(W[k],go[k],1-Math.exp(-dt*(k==='sprint'?3.2:k==='stand'?2:1.4)));this.lz=lerp(this.lz||0,lean,1-Math.exp(-dt*6));this.pose();}
 pose(){const f=this.phase,W=this.W,sn=Math.sin(f),t=this.tm||0;this.wr.rotation.x=this.w;this.wf.rotation.x=this.w;const mo=!!this.look.moto;if(this.ck)this.ck.rotation.x=f;const mv=mo?0:Math.min(1,(this.cad||0)/50),sw=!!this.bar,ape=this.bar==='ape',mt=this.kind==='xc'&&!sw,road=!sw&&!mt;
  // bike and body rock against each other when the rider is up
  const rock=-sn*(.075*W.stand+.15*W.sprint)*mv;this.lean.rotation.z=(this.lz||0)+rock;
  const p={y:.97,z:-.235,tp:.72,tc:1.08,hx:.207,hY:.957,hZ:.575,el:.7,kn:.05,hr:.1},to=(q,k)=>{if(k>.001)for(const i in q)p[i]=lerp(p[i],q[i],k);};
  if(mo)Object.assign(p,{y:.985,z:-.17,tp:.16,tc:.3,hx:.345,hY:1.19,hZ:.2,el:.6,kn:.3,hr:.02});else if(ape)Object.assign(p,{tp:.12,tc:.25,hx:.292,hY:1.19,hZ:.3,el:.5});else if(sw)Object.assign(p,{tp:.42,tc:.62,hx:.285,hY:.99,hZ:.25,el:.7});else if(mt){const h=this.hd_||[.315,.965,.52];Object.assign(p,{tp:.62,tc:.92,hx:h[0],hY:h[1]+.012,hZ:h[2],el:1.3});}
  if(!mo){to(road?{tp:.64,tc:.94,z:-.25,hx:.13,hY:.945,hZ:.5,el:.95}:mt?{tp:.8,tc:1.14,z:-.215}:{},W.climb*(1-W.stand));
  to({tp:.85,tc:1.27,el:.95,hr:.02},W.draft);
  to(ape||sw?{y:1.06,z:-.1}:{y:1.09,z:-.035,tp:.5,tc:.78,el:.55},W.stand);
  to(road?{y:1.08,z:-.065,tp:.93,tc:1.24,hx:.212,hY:.842,hZ:.555,el:.8,hr:-.02}:mt?{y:1.09,z:-.07,tp:.75,tc:1.06}:{y:1.05,z:-.12},W.sprint);
  to({y:.955,z:-.27,tp:1.16,tc:1.5,hx:.212,hY:.842,hZ:.555,el:.35,kn:-.02,hr:-.05},W.tuck);
  to({y:1.07,z:-.3,tp:.9,tc:1.16,el:1.6,kn:.22,hr:0},W.drop);}
  const P=this.P??={hip:V(0,0,0),hand:[0,0,0],footL:V(0,0,0),footR:V(0,0,0)};P.hip.set(-sn*.006*mv-rock*.25,p.y+Math.sin(f*2)*(.004+.012*(W.stand+W.sprint))*mv,p.z);P.tp=p.tp;P.tc=p.tc+Math.sin(t*1.7)*.008;P.hand[0]=p.hx;P.hand[1]=p.hY;P.hand[2]=p.hZ;P.el=p.el;P.kn=p.kn;P.hr=p.hr+Math.sin(t*.8)*.02;P.hyaw=(this.look_||0)+Math.sin(t*.33)*.06;P.roll=-rock*.75+sn*.014*mv;
  if(mo)for(const s of[1,-1]){(s>0?P.footL:P.footR).set(s*.155,.392,-.055);P[s>0?'tipL':'tipR']=.02;}else for(const s of[1,-1]){const a=f+(s>0?0:Math.PI),y=BB.y-Math.cos(a)*CR,z=BB.z-Math.sin(a)*CR,tip=.18+.22*Math.sin(a+.5)+.12*W.sprint,o=this.pd[s>0?1:0];o.position.set(s*.108,y,z);o.rotation.x=tip;(s>0?P.footL:P.footR).set(s*.1,y+.075+.1*Math.sin(tip),z-.105*Math.cos(tip));P[s>0?'tipL':'tipR']=tip;}
  const J=BD.joints(P,this.J);BD.setBones(this.B,J,P);this.hd.position.copy(J.hd);this.hd.rotation.set(P.hr,P.hyaw,J.roll,'YXZ');}
}

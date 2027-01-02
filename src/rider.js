// Original stylised cyclist with IK legs, built in code.
import * as THREE from 'three';
import * as K from './kit.js';
import {mat} from './env.js';
import {xcFinish,transmissionFinish} from './paint.js';
import {electronicGroup,componentTier} from './garage.js';
import {sidewall,goes,hubPrint,factoryPart} from './parts.js';
import {get as geo,ask} from './geopool.js';import {clamp,lerp} from './util.js';import * as BKit from './bikekit.js';import {FRAMES,wheelFor,build} from './garage.js';import {paintMat,partsMat} from './paint.js';import {wheelKey,dressParts,tuned} from './parts.js';import {Drive,gearing} from './drivetrain.js';import * as BD from './body.js';import {head} from './head.js';import * as BR from './brenda.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const DEF={skin:'#e6b08a',hair:'#5a3524',style:'short',jersey:'#ff6f59',accent:'#fff3df',shorts:'#1f3d42',helmet:'#fff3df',bike:'#2f8a8a',socks:'#f4b740',pattern:'hoop',eyes:'#5a3b24',build:'mid',quirk:'coffee',kind:'endure'};
export const OPT={eyes:['#5a3b24','#3f7fb5','#4d8f4a','#7a7f86','#2a1f1c'],skin:['#f6d2b8','#e6b08a','#c98a5f','#9a6240','#6e432c','#4a2c1f'],hair:['#241a17','#5a3524','#a5642c','#e0b25a','#c9c4bd','#e35d9a'],style:['short','bun','long','curly'],jersey:['#ff6f59','#f4b740','#8db548','#2f8a8a','#4f7fd1','#8a5ac2','#e35d9a','#25343a'],accent:['#fff3df','#25343a','#ff6f59','#f4b740','#7cd3e0'],pattern:['hoop','sash','peaks','plain'],helmet:['#fff3df','#25343a','#ff6f59','#f4b740','#2f8a8a'],bike:['#2f8a8a','#ff6f59','#f4b740','#25343a','#e35d9a','#eef2f0','#7a5ac2'],socks:['#fff3df','#f4b740','#ff6f59','#25343a']};
// bike space: +z forward, y up, origin on the road between the wheels
const BB=V(0,.285,-.02),REAR=V(0,.34,-.43),CR=.17;
const cache=new Map();const memo=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k);};
let PM,BM;const HS=1.02;
const _p={y:0,z:0,tp:0,tc:0,hx:0,hY:0,hZ:0,el:0,kn:0,hr:0},HD_DEF=[.315,.965,.52];
const P_CLIMB_R={tp:.64,tc:.94,z:-.25,hx:.13,hY:.945,hZ:.5,el:.95},P_CLIMB_M={tp:.8,tc:1.14,z:-.215};
const P_DRAFT={tp:.85,tc:1.27,el:.95,hr:.02},P_STAND_SW={y:1.06,z:-.1},P_STAND={y:1.09,z:-.035,tp:.5,tc:.78,el:.55};
const P_SPRINT_R={y:1.08,z:-.065,tp:.93,tc:1.24,hx:.212,hY:.842,hZ:.555,el:.8,hr:-.02},P_SPRINT_M={y:1.09,z:-.07,tp:.75,tc:1.06},P_SPRINT_O={y:1.05,z:-.12};
const P_TUCK={y:.955,z:-.27,tp:1.16,tc:1.5,hx:.212,hY:.842,hZ:.555,el:.35,kn:-.02,hr:-.05},P_DROP={y:1.07,z:-.3,tp:.9,tc:1.16,el:1.6,kn:.22,hr:0};
const _to=(p,q,k)=>{if(k>.001)for(const i in q)p[i]=lerp(p[i],q[i],k);};
// a private copy of a shared material, so only this bike gets dirty
const own=m=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;return c;};
export class Rider{
 constructor(look={},o={}){PM=PM||mat({roughness:.55});this.g=new THREE.Group();this.lean=new THREE.Group();this.g.add(this.lean);this.o=o;this.phase=Math.random()*6;this.w=0;this.setLook({...DEF,...look});}
 setLook(L){this.look=L;const old=[...this.lean.children];old.forEach(c=>this.lean.remove(c));this.cl?.forEach(g=>g.dispose());this.cl=[];const M=g=>{const m=new THREE.Mesh(g,PM);m.castShadow=true;m.receiveShadow=!this.o.bot;this.lean.add(m);return m;};
  const F=FRAMES[L.fid]?L.fid:'spectre',G=BKit.geoOf(F),FS=FRAMES[F].sh,wk_=(G.wr!==.342||G.dx?'~'+G.wr+G.dx:'')+(BKit.rimStop(F)?'rim':''),T=FRAMES[F].t,W0=wheelFor(F,L.wid),W=L.fit?wheelKey(W0,L.fit,F):W0,tw=BKit.tireOf(F),ownC=L.own,pal=ownC?Object.assign([L.bike,K.C(L.bike).multiplyScalar(.45).getStyle(),K.C(L.bike).getHSL({}).l>.55?'#23262b':'#ffffff'],{f:L.fin||'gloss'}):FRAMES[F].paint[L.pt||0]||FRAMES[F].paint[0];this.kind=FRAMES[F].sh.drop?'gravel':T==='mtb'?'xc':FRAMES[F].sh.st[1]>.03?'aero':T==='gravel'?'gravel':'endure';this.bar=FRAMES[F].sh.bar;if(FS.fold){this.kind='xc';this.bar=null;}this.WR=G.wr;this.dx=G.dx;BM=BM||partsMat();
  this.dv?.free();this.dv=null;this.dec=[];this.lods=[];this.nr=undefined;if(L.moto){this.kind='moto';this.bar=null;this.hd_=null;this.fr=M(memo('mo'+L.bike,()=>BR.moto(L.bike)));this.fp=this.fr;this.wr=M(memo('mor',()=>BR.motoWheel(0)));this.wr.position.set(...BR.AX.rear);this.wf=M(memo('mof',()=>BR.motoWheel(1)));this.wf.position.set(...BR.AX.front);this.ck=this.pd=null;this.lean.add(BR.plates());this.body();return;}
  // each bike piece has a full model for close up and a light one for the distance
  // others on the road start light, and their lettering and close up models come when you first get near them
  const lt=this.o.bot&&!L.fit&&L.dirt===undefined,late=this.late=lt?[]:null;
  const dec=(k,f,par)=>{const go=()=>{const [g,m]=memo(k,f),o=new THREE.Mesh(g,m);o.renderOrder=2;par.add(o);this.dec.push(o);};late?late.push(go):go();},B=(k,j,mt=BM,i)=>{const G=lo=>{const r=geo(k+lo,...j(lo));return i===undefined?r:r[i];},o=new THREE.Mesh(G(lt?1:0),mt);o.castShadow=true;o.receiveShadow=!this.o.bot;this.lean.add(o);this.lods.push([o,()=>G(1),()=>G(0),()=>ask(k+0,...j(0))]);return o;};
  // The decal mesh follows the frame's triangles and must share its detail key.
  const riding=this.riding=!!(G.L?.base&&(this.o.riding||this.o.bot)),level=riding?':ride':'';
  const spec=L.fit?tuned(F,W0,L.fit):build(F,W0),gn_=spec.group,electronic=electronicGroup(gn_);
  const fitted=p=>{const k=L.fit?.[p]?.k;return k&&k!=='stock'&&goes(p,k,F,W0)?k:'';};
  const brakes=fitted('brakes')||factoryPart('brakes',F),saddle=fitted('saddle')||factoryPart('saddle',F);
  const tape=pal.t||(K.C(pal[0]).getHSL({}).l>.72&&T==='road'?'#f3f1ea':'#15171a'),gs=/^SCRAM/.test(gn_)?'scram':/^Champ/.test(gn_)?'champ':'shim',rs=BKit.rimStop(F),fk='f'+F+tape+gs+level+(electronic?':e':':m')+':'+brakes+':'+saddle,pair=lo=>['frame',F,tape,lo,gs,riding,electronic,brakes,saddle],pk='p'+F+pal.join()+(pal.n||'')+(pal.f||'')+level;
  const groupMark=/^(SCRAM|Shimmyno|Champ)/.test(gn_)?gn_:'';
  this.pulley=L.fit?.pulley?.k;
  if(this.pulley&&!goes('pulley',this.pulley,F,W0))this.pulley=null;
  this.fr=B(fk,pair,memo(pk+(FS.rawti?'ti':''),()=>paintMat(FS.rawti?Object.assign(['#a8a297',pal[1],pal[2]],{f:'rawti'}):pal)),0);this.fp=B(fk,pair,BM,1);dec('d'+pk+groupMark,()=>BKit.decals(F,pal,geo(fk+0,...pair(0))[0],groupMark),this.lean);if(memo('fm'+F,()=>BKit.fits(F)||0))dec('fm'+F,()=>0,this.lean);
  const tire=L.fit?.tires,tk=tire?.k||'stock',rub=spec.rub;
  const tread=T==='mtb'?rub.grade||'':T==='gravel'?rub.use||'':'';
  const paintWall=sidewall(L.fit,F,W0),xc=FS.xcKit?(riding?1:2):0,wheelKey_=W+tw+wk_+(xc?'xc'+xc:'')+tread+(paintWall?':wall':'')+':'+brakes;
  this.wr=B('w'+wheelKey_,lo=>['wheel',W,tw,T,0,lo,G.wr,G.dx,rs,xc,tread,!!paintWall,brakes]);this.wr.position.copy(G.REAR);
  this.wf=B('v'+wheelKey_,lo=>['wheel',W,tw,T,1,lo,G.wr,G.dx,rs,xc,tread,!!paintWall,brakes]);this.wf.position.copy(G.FRONT);
  this.hd_=FS.fold?[.225,G.BAR.y+.068,G.BAR.z-.03]:G.BAR?[.315,G.BAR.y+.052,G.BAR.z-.018]:null;
  const hub=hubPrint(W0,L.fit);
  if(hub.brand||hub.model)for(const w of[this.wr,this.wf])dec('r'+W0+tw+wk_+(w===this.wf?'f':'')+':'+hub.model+hub.ink,()=>BKit.rimDecal(W0,tw,w===this.wf,G.wr,hub),w);
  const wall=paintWall||(T==='gravel'?'tan':'black');
  for(const w of[this.wr,this.wf]){
   const size=xc?(w===this.wf?200:180):0;
   const valve=BKit.valveAngle(W);
   dec('tt'+tw+T+tk+wk_+wall+tread+size+':'+valve,()=>BKit.tireText(tw,T,tk,G.wr,size,wall,tread,valve),w);
  }
  this.tier=componentTier(gn_);
  const GR=gearing(F);this.ck=B('c'+T+GR.rings+wk_+gs+(FS.chainline||'')+this.tier,lo=>['crank',T,lo,GR.rings,G.dx,gs,GR.outer,this.tier]);this.F=F;this.ck.position.copy(BB);
  if(/^(SCRAM|Shimmyno|Champ)/.test(gn_))dec('ct'+gn_+':'+G.dx,()=>BKit.crankText(gn_,G.dx),this.ck);
  this.pd=[-1,1].map(x=>{const o=B('pd'+T,lo=>['pedal',T,lo]);o.userData.s=x;return o;});if(!this.o.bot)this.near(true);
  // parts from the garage: private copies, so the near and far models are the same from here on
  if(L.fit){this.drive();dressParts(this,F,W0,L.fit);const mine=[this.fp,this.wr,this.wf,this.ck];for(const l of this.lods)if(mine.includes(l[0])){const g=l[0].geometry;l[1]=l[2]=()=>g;}}
  if(L.dirt!==undefined){for(const m of this.mud||[])m.dispose();this.mud=[];const P=own(BM),Q=own(this.fr.material);this.mud=[P,Q];this.fr.material=Q;for(const o of[this.fp,this.wr,this.wf,this.ck])o.material=P;if(this.dv)this.dv.mat=P;this.setDirt(L.dirt);}
  const transmission=L.dirt===undefined?memo('transmission',()=>transmissionFinish(partsMat())):transmissionFinish(own(this.ck.material));
  if(L.dirt!==undefined)this.mud.push(transmission);
  this.ck.material=transmission;
  if(this.dv)this.dv.cs.material=transmission;
  if(xc===2){
   const finish=wheel=>{
    if(L.dirt===undefined)return memo('xcFinish'+wheel,()=>xcFinish(partsMat(),wheel));
    const m=xcFinish(own(this.fp.material),wheel);this.mud.push(m);return m;
   };
   this.wr.material=this.wf.material=finish(true);
   this.fp.material=finish(false);
  }
  this.body();}
 setDirt(d){this.dirt=d;for(const m of this.mud||[]){m.userData.dirt=d;if(m.dirtU)m.dirtU.value=d;}}
 // the rider: one skinned mesh for the body, one for the head
 body(){const L=this.look,k='b'+[L.jersey,L.accent,L.shorts,L.skin,L.socks,L.build,JSON.stringify(L.wear)].join();const g=this.bg=new THREE.Group();this.lean.add(g);const {B,sk}=BD.skeleton(g),m=this.bm=new THREE.SkinnedMesh(geo(k+(this.late?1:0),'body',L,this.late?1:0),BD.bodyMat(L));m.castShadow=true;m.receiveShadow=!this.o.bot;m.boundingSphere=new THREE.Sphere(V(0,.85,.05),1.1);g.add(m);m.bind(sk,new THREE.Matrix4());this.B=B;this.J={};this.lods.push([m,()=>geo(k+1,'body',L,1),()=>geo(k+0,'body',L,0),()=>ask(k+0,'body',L,0)]);
  this.hd=new THREE.Mesh(this.hg(this.mood||0,this.o.bot),PM);this.hd.scale.setScalar(HS);this.hd.castShadow=true;this.hd.receiveShadow=!this.o.bot;g.add(this.hd);this.lods.push([this.hd,()=>this.hg(this.mood||0,1),()=>this.hg(this.mood||0),()=>ask(this.hk(this.mood||0),'head',L,this.mood||0,0)]);this.W??={climb:0,stand:0,sprint:0,draft:0,tuck:0,drop:0};this.pose();}
 bodyOff(){this.bg.visible=false;}
hk(m,lo=0){const L=this.look;return'h'+(lo?1:0)+[L.skin,L.hair,L.style,L.helmet,L.eyes,L.plume,L.tache,L.glass,L.lens,L.beard,L.bare,L.accent,L.fc,L.seed,JSON.stringify(L.face),m];}
 hg(m,lo=0){return geo(this.hk(m,lo),'head',this.look,m,lo?1:0);}
 // work out every expression ahead of time, so a change of mood never costs a frame
 moods(){for(const m of[0,1,2])ask(this.hk(m),'head',this.look,m,0);}
 // v: near enough to read the frame. close: near enough for the full model. Somebody new stays light until theirs has come from the background
 near(v,close=v){let k=v?close?2:1:0;if(this.nr===k&&!(k&&this.late))return;
  if(k&&this.late&&this.lods[0][3]()){this.late.shift()();if(!this.late.length)this.late=null;}
  if(k===2&&this.o.bot&&this.nr!==2){let ok=true;for(const l of this.lods)if(l[3]&&!l[3]())ok=false;if(!ok)k=1;}
  if(this.nr!==k){this.nr=k;for(const o of this.dec)o.visible=v;for(const [o,a,b] of this.lods)o.geometry=k===2?b():a();if(!this.look.moto&&!this.look.fit){if(k===2)this.drive();if(this.dv)this.dv.g.visible=k===2;}}}
 // the live chain and derailleur, made the first time this bike is seen up close
 drive(){if(this.dv)return;const G=BKit.geoOf(this.F),i=G.L?.idler&&G.L.T(...G.L.idler);
  const fit=this.look.fit;
  this.dv=new Drive(this.lean,this.F,this.mud?.[0]||BM,G,{bot:this.o.bot,riding:this.riding,tier:this.tier,
   pulley:this.pulley,style:fit?.chain?.k,oval:fit?.crank?.k==='oval',idler:i&&[-.045,i.y,i.z]});
  this.dv.cs.material=this.ck.material;
  if(this.ratio)this.dv.gear(this.ratio,1);this.dv.turn(this.phase);}
 setMood(m){if(this.mood===m)return;const lo=this.o.bot?this.nr!==2:this.nr!==undefined&&this.nr<2;if(this.o.bot&&!ask(this.hk(m,lo),'head',this.look,m,lo?1:0))return;this.mood=m;this.hd.geometry=this.hg(m,lo);}
 // which position the ride calls for, eased from one to the next
 update(dt,v,cad,lean=0,power=0,grade=0,draft=0){const W=this.W,mt=this.kind==='xc',ped=cad>20&&power>0,ftp=this.ftp||230;this.w+=v/(this.WR||.342)*dt;this.cad=cad;this.tm=(this.tm||0)+dt;
  if(cad>3)this.phase+=cad/60*Math.PI*2*dt;else if(v>1){const h=Math.PI,x=((this.phase-h/2)%h+h)%h;this.phase+=(h-x)%h*Math.min(1,dt*2.5);} // stop pedaling and the cranks come level
  // the gear you see: the one the ride picked, or for everybody else the one their legs and speed add up to
  if(this.dv?.g.visible){let r=this.vg;if(!r&&cad>45&&v>1&&(this.gt=(this.gt||0)-dt)<=0){r=v/(cad/60*2.15);if(this.ratio&&Math.abs(Math.log(r/this.ratio))<.1)r=0;else this.gt=.9;}if(r&&r!==this.ratio)this.dv.gear(this.ratio=r);this.dv.shift(dt,cad>3);}
  const hard=ped&&power>ftp*(this.spr?1.45:1.8)&&cad>62&&v>5&&grade<.07;this.spr=hard&&!this.o.noStand;
  this.hill=grade>.045&&ped?(this.hill||0)+dt:Math.max(0,(this.hill||0)-dt*3);const every=grade>.08?26:40,up=ped&&cad<82&&grade>.045&&this.hill>4&&this.hill%every<(grade>.08?13:10); // out of the saddle in spells
  const e32=1-Math.exp(-dt*3.2),e2=1-Math.exp(-dt*2),e14=1-Math.exp(-dt*1.4);
  W.sprint=lerp(W.sprint,this.spr?1:0,e32);
  W.stand=lerp(W.stand,!this.spr&&up&&!this.o.noStand?1:0,e2);
  W.climb=lerp(W.climb,ped&&grade>.03?clamp((grade-.03)/.035,0,1):0,e14);
  W.draft=lerp(W.draft,draft>.02&&ped&&grade<.03&&v>6&&!this.bar?1:0,e14);
  W.tuck=lerp(W.tuck,!ped&&grade<-.025&&v>9&&!mt&&!this.bar?1:0,e14);
  W.drop=lerp(W.drop,!ped&&grade<-.025&&v>4&&mt?1:0,e14);
  this.lz=lerp(this.lz||0,lean,1-Math.exp(-dt*6));this.pose();}
 pose(){const f=this.phase,W=this.W,sn=Math.sin(f),t=this.tm||0;this.wr.rotation.x=this.w;this.wf.rotation.x=this.w;const mo=!!this.look.moto;if(this.ck)this.ck.rotation.x=f;if(this.dv?.g.visible)this.dv.turn(f);const mv=mo?0:Math.min(1,(this.cad||0)/50),sw=!!this.bar,ape=this.bar==='ape',mt=this.kind==='xc'&&!sw,road=!sw&&!mt;
  // bike and body rock against each other when the rider is up
  const rock=-sn*(.075*W.stand+.15*W.sprint)*mv;this.lean.rotation.z=(this.lz||0)+rock;
  const p=_p;p.y=.97;p.z=-.235;p.tp=.72;p.tc=1.08;p.hx=.207;p.hY=.957;p.hZ=.575;p.el=.7;p.kn=.05;p.hr=.1;
  if(mo){p.y=.985;p.z=-.17;p.tp=.16;p.tc=.3;p.hx=.345;p.hY=1.19;p.hZ=.2;p.el=.6;p.kn=.3;p.hr=.02;}
  else if(ape){p.tp=.12;p.tc=.25;p.hx=.292;p.hY=1.19;p.hZ=.3;p.el=.5;}
  else if(sw){p.tp=.42;p.tc=.62;p.hx=.285;p.hY=.99;p.hZ=.25;p.el=.7;}
  else if(mt){const h=this.hd_||HD_DEF;p.tp=.62;p.tc=.92;p.hx=h[0];p.hY=h[1]+.012;p.hZ=h[2];p.el=1.3;}
  if(!mo){if(road)_to(p,P_CLIMB_R,W.climb*(1-W.stand));else if(mt)_to(p,P_CLIMB_M,W.climb*(1-W.stand));
   _to(p,P_DRAFT,W.draft);
   _to(p,ape||sw?P_STAND_SW:P_STAND,W.stand);
   _to(p,road?P_SPRINT_R:mt?P_SPRINT_M:P_SPRINT_O,W.sprint);
   _to(p,P_TUCK,W.tuck);
   _to(p,P_DROP,W.drop);}
  const P=this.P??={hip:V(0,0,0),hand:[0,0,0],footL:V(0,0,0),footR:V(0,0,0)};P.hip.set(-sn*.006*mv-rock*.25,p.y+Math.sin(f*2)*(.004+.012*(W.stand+W.sprint))*mv,p.z);P.tp=p.tp;P.tc=p.tc+Math.sin(t*1.7)*.008;P.hand[0]=p.hx;P.hand[1]=p.hY;P.hand[2]=p.hZ;P.el=p.el;P.kn=p.kn;P.hr=p.hr+Math.sin(t*.8)*.02;P.hyaw=(this.look_||0)+Math.sin(t*.33)*.06;P.roll=-rock*.75+sn*.014*mv;
  if(mo){P.footL.set(.155,.392,-.055);P.footR.set(-.155,.392,-.055);P.tipL=P.tipR=.02;}
  else{const dx=this.dx||0,aL=f,yL=BB.y-Math.cos(aL)*CR,zL=BB.z-Math.sin(aL)*CR,tipL=.18+.22*Math.sin(aL+.5)+.12*W.sprint,oL=this.pd[1];oL.position.set(.108+dx,yL,zL);oL.rotation.x=tipL;P.footL.set(.1+dx,yL+.075+.1*Math.sin(tipL),zL-.105*Math.cos(tipL));P.tipL=tipL;
   const aR=f+Math.PI,yR=BB.y-Math.cos(aR)*CR,zR=BB.z-Math.sin(aR)*CR,tipR=.18+.22*Math.sin(aR+.5)+.12*W.sprint,oR=this.pd[0];oR.position.set(-(.108+dx),yR,zR);oR.rotation.x=tipR;P.footR.set(-(.1+dx),yR+.075+.1*Math.sin(tipR),zR-.105*Math.cos(tipR));P.tipR=tipR;}
  const J=BD.joints(P,this.J);BD.setBones(this.B,J,P);this.hd.position.copy(J.hd);this.hd.rotation.set(P.hr,P.hyaw,J.roll,'YXZ');}
}

// Two places with one renderer. The Bike Shop: one bike on a turntable, the rest waiting beside it, and the ones you have not bought under a sheet.
// The Garage: every bike you own, one in the repair stand and the rest on the wall, with paint, wheels and parts.
// It draws on its own canvas, opens over the menu, and hands every purchase and choice back to the game through A:
// {S, purse, save(), bank(), kph, own(k), apply(), audio, closed()}
import * as THREE from 'three';import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {menuControls} from './pads.js';
import {displayPhase,geoOf} from './bikekit.js';
import * as G from './garage.js';import {Rider} from './rider.js';import {chip} from './paint.js';import {logoURL} from './logos.js';import {Cloth} from './cloth.js';import {COVER,tagTex} from './covers.js';import {PARTS,COL,kinds,label,mods,tuned} from './parts.js';import {JOBS,loss,needs} from './wear.js';import {SPEC,USE,fitOf as suits} from './terrain.js';import {garageRoom,studioEnv,HOOKS,WALL,LIFT,CASE} from './studio.js';import {houseScene} from './house.js';import {medal} from './medal.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ez=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-dt*k)),fmt=n=>Math.floor(n).toLocaleString('en-US');
const TPL=`<div class="s-stage"></div><div class="s-load">Turning the lights on</div><div class="s-ui"><header><div class="s-brand brand"></div><nav class="s-tabs"></nav><div class="s-bank"><div class="s-coins"></div></div><div class="s-back menu-heading"><div class="mh"><button class="tx" data-do="back">Back</button><b class="s-title"></b></div>${menuControls()}</div></header><section class="s-name" aria-live="polite"></section><section class="s-right"><div class="s-stats"></div></section><section class="s-bar"><div class="s-paint"></div><div class="s-wheels"></div><div class="s-views"></div><div class="s-act"></div></section><button class="s-home" data-do="in"><b>Home</b></button><nav class="s-rail" aria-label="Every bike, cheapest first"></nav></div><button class="s-nav s-prev" aria-label="Previous bike"></button><button class="s-nav s-next" aria-label="Next bike"></button>`;
import {showcase} from './showcase.js';
export function makeRoom(A_){
const root=document.createElement('div');root.className='shr';root.setAttribute('role','dialog');root.setAttribute('aria-label','Bike Shop');root.innerHTML=TPL;document.body.append(root);const $=s=>root.querySelector(s);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,P0=A_.S,snd=A_.audio;
/* ---- what's for sale ---- */
const TIERS=[['junk','Junk',400],['entry','Entry',1000],['mid','Mid',2000],['high','High-end',6000],['dream','Dream',1e9]];
const tierOf=k=>TIERS.find(t=>G.priceOf(k)<t[2]),LIST={};for(const t in G.TYPES)LIST[t]=Object.keys(G.FRAMES).filter(k=>G.FRAMES[k].t===t&&!G.FRAMES[k].egg).sort((a,b)=>G.priceOf(a)-G.priceOf(b));
// secret bikes are never for sale, so the shop shows one of your others. The garage has everything you own
const MINE=()=>Object.values(LIST).flat().concat(Object.keys(G.FRAMES).filter(k=>G.FRAMES[k].egg)).filter(k=>A_.own(k)),inShop=t=>LIST[t].find(A_.own)||LIST[t][0];
const first=t=>G.FRAMES[P0.bike].t===t?P0.bike:P0.mine?.[t]&&A_.own(P0.mine[t])?P0.mine[t]:LIST[t].find(A_.own)||LIST[t][0];
const WH={};for(const t in G.TYPES)WH[t]=Object.keys(G.WHEELS).filter(k=>G.WHEELS[k].t===t&&!G.WHEELS[k].factory).sort((a,b)=>G.wheelPrice(a)-G.wheelPrice(b));
// tr and tryW: a part or wheelset being tried on, not paid for
const S={room:'shop',type:'road',at:{},mine:{},view:'bike',part:null,tr:null,tryW:null,stand:null,care:false,cs:false},paintOf=k=>P0.pt?.[k],shop=()=>S.room==='shop',savedWheel=k=>A_.own(k)?G.fittedWheel(k,P0.wh):G.factoryWheel(k),cw=()=>S.tryW||savedWheel(cur()),cur=()=>S.at[S.type],row_=()=>shop()?LIST[S.type]:MINE(),idx=()=>row_().indexOf(cur()),fitOf=k=>{const f=P0.fit?.[k]||{};return S.tr&&k===cur()?{...f,[S.part]:S.tr}:f;},baseW=k=>k===cur()?cw():savedWheel(k);let shownChange=0;
/* ---- numbers, from the game's own ride physics ---- */
let MI,F1,F2,KMH,LB,SP,OZ;const ON=Object.entries({road:['road',0],up:['road',.08],gravel:['gravel',0],green:['wide',0,'green'],blue:['narrow',0,'blue'],black:['narrow',0,'black']}).reduce((o,[k,[surf,g,lvl]])=>(o[k]={surf,lvl,len:1000,n:1,Y:[0,g*1000]},o),{});
const unit=()=>{MI=P0.units==='mi';F1=MI?25:40;F2=MI?20:30;KMH=MI?1.609:1;LB=MI?2.20462:1;SP=MI?'mph':'km/h';OZ=MI?35.274:1000;},stat=(f,w,fit=P0.fit?.[f])=>{const b=tuned(f,w,fit),e=b.eff||1,m=(P0.kg+b.kg)*9.81,v=F1*KMH/3.6,u=F2*KMH/3.6,mt=b.type==='mtb',c1=b.crr.road*suits(b,ON.road),c2=mt?b.crr.trail*suits(b,ON.blue):b.crr.gravel*suits(b,ON.gravel),tr=l=>mt?at(200,b.crr.trail*suits(b,ON[l]),0):0;
 const at=(P,c,g)=>{let a=0,z=40;for(let i=0;i<40;i++){const q=(a+z)/2;.6*b.cda*q**3+m*(c+g)*q>P*e?z=q:a=q;}return a*3.6/KMH;};
 return{air:.6*b.cda*v**3/e,kg:b.kg*LB,road:c1*m*v/e,rough:c2*m*u/e,k:b.kg,flat:at(200,c1,0),climb:at(200,b.crr.road*suits(b,ON.up),.08),dirt:at(200,c2,0),green:tr('green'),blue:tr('blue'),black:tr('black')};};
const RNG={},range=()=>{for(const t in LIST){const A=LIST[t].map(k=>stat(k,G.factoryWheel(k),{}));RNG[t]={};for(const k of['air','kg','road','rough']){const v=A.map(a=>a[k]).sort((a,b)=>a-b);RNG[t][k]=[v[0]*.98,v[Math.floor(v.length*.9)]*1.02];}}};
/* ---- the room ---- */
const R=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:!!A_.test});R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;$('.s-stage').append(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1,.05,60);scene.background=new THREE.Color('#05080a');
const DARK=(()=>{const s=new THREE.Scene();s.background=new THREE.Color(.012,.016,.02);const bx=(w,h,d,x,y,z,k,c='#ffffff')=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)}));m.position.set(x,y,z);s.add(m);};
 bx(1.3,.1,13,-3.4,5.6,0,15,'#fff6e8');bx(.5,.1,13,.4,6.4,0,10,'#fff6e8');bx(1.1,.1,13,4.2,5.2,0,9,'#e4f1ff');bx(.1,1.1,6,-9,1.7,-5.5,3.2,'#ffe3c4');bx(.1,2.6,1.1,-7,2.2,6.5,7,'#dff0ff');bx(6,1.4,.1,0,2.4,10,2.6,'#dff0ff');bx(30,.1,30,0,-2.4,0,.035);const pm=new THREE.PMREMGenerator(R),t=pm.fromScene(s,.012).texture;pm.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return t;})();let LAB=null,ENV=DARK;
const sun=new THREE.DirectionalLight('#fff4e4',.75);sun.position.set(-3,4,2);scene.add(sun);
const spot=(x,y,z,i,c)=>{const l=new THREE.SpotLight(c,i,14,.3,.7,1.6);l.position.set(x,y,z);l.target.position.set(0,.4,0);scene.add(l,l.target);return l;};const key=spot(-3.2,5,1.6,70,'#fff1dc'),rim=spot(3.4,4.2,-1.8,60,'#cfe6ff');
let back;
// overhead lamps you can see, and the soft glow on the back wall
const lampM=new THREE.MeshBasicMaterial({color:'#fff3df',toneMapped:false});const lamps=[];for(const [x,y,l] of[[6,1.5,5.4]]){const m=new THREE.Mesh(new THREE.BoxGeometry(.05,.035,l),lampM.clone());m.position.set(x,y,0);scene.add(m);lamps.push(m);}
{const g=new THREE.CylinderGeometry(13,13,9,64,1,true),m=new THREE.ShaderMaterial({uniforms:{lit:{value:1}},side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float lit;varying vec3 p;void main(){float y=p.y+4.5;float a=exp(-y*1.05)*(.35+.65*smoothstep(-.5,1.,p.x/13.));vec3 c=mix(vec3(.016,.024,.03),vec3(.105,.155,.18),a);float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);gl_FragColor=vec4(c*lit+(d-.5)/200.,1.);}'});const o=new THREE.Mesh(g,m);o.position.y=4.5;scene.add(o);back=o;}
const floor=new Reflector(new THREE.CircleGeometry(13,64),{textureWidth:1024,textureHeight:576,clipBias:.002,multisample:4,shader:{name:'floor',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},lit:{value:1}},
 vertexShader:'uniform mat4 textureMatrix;varying vec4 vU;varying vec3 vP;void main(){vU=textureMatrix*vec4(position,1.);vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float lit;varying vec4 vU;varying vec3 vP;
 void main(){vec2 u=vU.xy/vU.w;vec3 e=normalize(cameraPosition-vP);float fr=pow(1.-max(e.y,0.),3.),r=length(vP.xz);vec3 s=vec3(0.);float w=0.;for(int i=-3;i<=3;i++)for(int j=-1;j<=1;j++){float k=exp(-float(i*i)*.16-float(j*j)*.5);s+=texture2D(tDiffuse,u+vec2(float(j)*.0014,float(i)*.0026)).rgb*k;w+=k;}s/=w;
 vec3 base=vec3(.010,.014,.017)+vec3(.105,.094,.078)*exp(-r*r*.55)*lit;
 float ring=smoothstep(.012,.004,abs(r-1.16));vec3 c=base+s*mix(.16,.62,fr);if(r<1.16)c*=1.12;c=mix(c,vec3(.002),smoothstep(.022,.010,abs(r-1.185))*.85);c+=vec3(1.,.80,.56)*ring*.55*lit;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}});floor.rotation.x=-Math.PI/2;scene.add(floor);
// everything so far belongs to the shop, and goes dark in the garage
const studio=[...scene.children];
const film=showcase(root,floor,back,key,rim,sun);
let idle=0,lastActivity=performance.now();
function resetIdle(){idle=0;lastActivity=performance.now();}
const available=()=>!arrive&&!reveal&&!S.part&&!S.care&&!S.cs&&drag===null;
function startShowcase(){
 if(!available()||film.active)return;
 const s=shop()?slot(idx()):slotNow();
 if(!s)return;
 spin=0;from=null;resetIdle();film.start(s,shop()?null:garageShowcase(s));
}
function garageShowcase(s){
 const stand=room.userData.stand,colors=new Map();
 // Garage bikes have their own material copies. Keep the selected bike and
 // stand at normal exposure while the wall bays and their contents recede.
 for(const child of room.children){
  if(child===s.g||child===stand)continue;
  child.traverse(o=>{
   const color=o.material?.color;
   if(color&&!colors.has(color))colors.set(color,color.clone());
  });
 }
 const edge=rim.clone();
 edge.angle=.32;edge.target.position.set(0,LIFT+.53,.08);
 room.add(edge,edge.target);
 return {
  align(angle){
   if(s.g.rotation.y!==angle){s.g.rotation.y=stand.rotation.y=angle;shDirty=true;}
  },
  light(amount,progress){
   for(const [color,base] of colors)color.copy(base).multiplyScalar(1-.65*amount);
   room.userData.light(lit,amount);
   edge.position.set(1.38,2.85,-1.05+2.1*progress);
   edge.intensity=9*amount;
  },
  restore(){
   for(const [color,base] of colors)color.copy(base);
   room.remove(edge,edge.target);room.userData.light(lit);
   shDirty=true;
  }
 };
}
function activity(){
 resetIdle();
 return film.wake(cam.aspect,angle=>{
  const s=slotNow();
  if(S.view!=='bike'){S.view='bike';ui();}
  turn=s.g.rotation.y=angle;
  if(!shop()){room.userData.stand.rotation.y=angle;shDirty=true;}
  goal();cp.copy(A);ct.copy(B);cam.position.copy(cp);cam.lookAt(ct);
 });
}
document.addEventListener('visibilitychange',resetIdle);
for(const type of ['pointerdown','pointermove','pointerup','wheel','keydown','click','contextmenu']){
 addEventListener(type,e=>{
  if(!api.open||!activity())return;
  e.preventDefault();e.stopImmediatePropagation();
 },{capture:true,passive:false});
}
const shTex=(()=>{const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.filter='blur(13px)';x.fillStyle='rgba(0,0,0,.85)';x.beginPath();x.ellipse(64,128,15,88,0,0,7);x.fill();x.filter='blur(4px)';for(const y of[62,195]){x.beginPath();x.ellipse(64,y,5,20,0,0,7);x.fill();}return new THREE.CanvasTexture(c);})();
const shM=new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,toneMapped:false});
/* ---- a bike with nobody on it. The game's own materials stay as they are: these are copies lit by the studio ---- */
const copy=m=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;return c;};
class Bike extends Rider{body(){this.W={};this.phase=displayPhase(this.F);this.pose();}
 pose(){const f=this.phase;this.wr.rotation.x=this.w;this.wf.rotation.x=this.wf_||0;this.ck.rotation.x=f;this.dv?.turn(f);for(const s of[1,-1]){const a=f+(s>0?0:Math.PI),o=this.pd[s>0?1:0];o.position.set(s*(.108+(this.dx||0)),.285-Math.cos(a)*.17,-.02-Math.sin(a)*.17);o.rotation.x=0;}}
 dress(){const old=this.fp.material,P=copy(old);this.ms=[];const seen=new Map();this.g.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!seen.has(m)){const c=m===old&&!this.mud?P:copy(m);if('envMap'in c&&!m.isMeshBasicMaterial)c.envMap=ENV;if(m.userData.dirt)c.userData.dirt=m.userData.dirt;seen.set(m,c);this.ms.push([c,m===old?1.15:Math.min(1.5,m.envMapIntensity??1)]);}o.material=seen.get(m);if(shop())o.castShadow=false;});return this;}
 free(){for(const [m] of this.ms)m.dispose();this.cl?.forEach(g=>g.dispose());}
 light(l){for(const [m,k] of this.ms)if('envMapIntensity'in m)m.envMapIntensity=k*l;}}
const look=k=>{const p=paintOf(k);return{fid:k,pt:p==='own'?0:p||0,own:p==='own'?1:0,bike:P0.look.bike,wid:baseW(k),fit:fitOf(k),dirt:A_.caring()?A_.worn(k).dirt:0};};
/* ---- sheets ---- */
const cloth={},coverM={},kindOf=k=>{const f=G.FRAMES[k];return f.t==='mtb'||f.sh.bar?'flat':'drop';},rest=kind=>cloth[kind]??=(()=>{const c=new Cloth(kind).settle();return{p:c.p.slice(),geo:c.geo()};})();
const imgs=new Map(),logo=async(b,c)=>{const u=logoURL(b,c);if(!imgs.has(u)){const i=new Image();i.src=u;await i.decode().catch(()=>{});imgs.set(u,i);}return imgs.get(u);};
function covered(k){const g=new THREE.Group(),t=tierOf(k)[0],kd=kindOf(k),m=(coverM[t]??=COVER[t][1]()).clone();m.envMap=ENV;const s=new THREE.Mesh(rest(kd).geo,m);g.add(s);g.userData={s,m,k};
 const tag=new THREE.Group(),tm=new THREE.MeshStandardMaterial({roughness:.8,transparent:true,side:THREE.DoubleSide});const o=new THREE.Mesh(new THREE.PlaneGeometry(.5,.281).translate(.205,0,0),tm);o.rotation.y=-Math.PI/2;o.rotation.z=-.1;tag.add(o);
 const st=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.05,.24,-.03),V(.0,.1,-.02),V(0,0,0)]),16,.0028,5),new THREE.MeshStandardMaterial({color:'#e9dcc0',roughness:.9}));tag.add(st);tag.position.set(kd==='flat'?-.56:-.47,.63,.2);g.add(tag);g.userData.tag=tag;g.userData.tm=tm;
 logo(G.FRAMES[k].b,'#22201c').then(i=>{tm.map=tagTex(i,fmt(G.priceOf(k)),...(G.FRAMES[k].b==='bat'?['We both knew you\u2019d come.']:[]));tm.needsUpdate=true;});return g;}
/* ---- the row: one bike on the turntable, its neighbors waiting in the dark ---- */
let slots=new Map(),pos=0,turn=-.42,spin=0,reveal=null,lit=0;
const drop=s=>{scene.remove(s.g);s.bike?.free();if(s.cover){s.cover.userData.m.dispose();s.cover.userData.tm.map?.dispose();s.cover.userData.tm.dispose();}};
function clear(){slots.forEach(drop);slots.clear();}
function slot(i){const k=row_()[i];let s=slots.get(i);if(s)return s;const g=new THREE.Group();s={g,k,i};const sh=new THREE.Mesh(new THREE.PlaneGeometry(1.15,2.35),shM);sh.rotation.x=-Math.PI/2;sh.position.set(0,.003,.08);g.add(sh);if(A_.own(k))addBike(s);else{s.cover=covered(k);g.add(s.cover);sh.scale.set(1.5,1.12,1);}scene.add(g);slots.set(i,s);return s;}
function addBike(s){const w=s.bike?.w||0;if(s.bike){s.g.remove(s.bike.g);s.bike.free();}s.bike=new Bike(look(s.k),{}).dress();s.bike.w=w;s.bike.pose();s.g.add(s.bike.g);if(!shop())shDirty=true;}
/* ---- the build studio: every bike you own has a peg, and the one in the stand swaps places with the one you pick ---- */
let room=null,shDirty=false,lastTurn=-99;const shed=new Map(),hooks=[],_to=V(0,0,0);
function fillShed(){for(const k of MINE())if(!shed.has(k)){const g=new THREE.Group(),s={g,k};shed.set(k,s);s.fresh=1;}
 for(const k of shed.keys())if(k!==cur()&&!hooks.includes(k)){const i=[0,1,2,3,4].find(i=>!hooks[i]);if(i!==undefined)hooks[i]=k;}
 for(const s of shed.values())if(s.k===cur()||hooks.includes(s.k)){if(!s.bike)addBike(s);room.add(s.g);}else room.remove(s.g);shDirty=true;}
function toStand(k){const old=cur(),h=hooks.indexOf(k);S.type=G.FRAMES[k].t;S.at[S.type]=k;S.stand=k;if(k!==old){if(h>=0)hooks[h]=old;else hooks[0]=old;}fillShed();}
function tickShed(dt){room.userData.tick(hubT);room.userData.light(lit);room.userData.stand.rotation.y=turn;if(Math.abs(turn-lastTurn)>.001){lastTurn=turn;shDirty=true;}for(const s of shed.values()){if(!s.bike||!s.g.parent)continue;const here=s.k===cur(),h=HOOKS[hooks.indexOf(s.k)];if(here)_to.set(0,LIFT,0);else _to.set(WALL,h[1],h[0]);const q=s.fresh?1:1-Math.exp(-dt*6),far=s.g.position.distanceTo(_to);if(s.fresh||far>.002)shDirty=true;s.fresh=0;s.g.position.lerp(_to,q);if(far>.4&&!here)s.g.position.x-=dt*1.2;const e=1-cl(s.g.position.x/WALL);s.g.rotation.y=turn*e*e;s.l=ez(s.l||0,(here?S.care?1.25:.95:.4)*lit,5,dt);s.bike.light(s.l);
  if(!here){s.bike.wr.rotation.x=0;}
  if(here&&spin>.02){s.bike.w-=spin/.342*dt;s.bike.pose();shDirty=true;}}}
const slotNow=()=>shop()?slots.get(idx()):shed.get(cur());
const rebuild=()=>{const s=slotNow();if(s?.bike){addBike(s);s.bike.light(s.l||1);}};
/* ---- cameras: position and target around the parked bike ---- */
const VIEWS={bike:['Whole bike',null],badge:['Badge',V(-.5,.74,1.42),V(0,.79,.4)],drive:['Drivetrain',V(-1.12,.5,-.42),V(0,.33,-.2)],wheel:['Rear wheel',V(-1.25,.62,-1.05),V(0,.35,-.4)],bars:['Cockpit',V(-.72,1.42,-.18),V(0,.86,.38)]};
const SV={
 brakes:[0,V(.77,.55,.37),V(.04,.38,.604)],
 saddle:[0,V(-.65,1.3,.07),V(0,.89,-.19)],
 wheels:[0,V(-2.5,.8,-.5),V(0,.38,.02)],tires:[0,V(-.62,.72,1.35),V(0,.5,.55)],hubs:[0,V(-.42,.47,.92),V(0,.33,.585)],spokes:[0,V(-.95,.5,1.0),V(0,.34,.56)],bb:[0,V(.5,.46,.32),V(.02,.29,-.01)],bars:[0,V(-.74,1.36,.02),V(0,.88,.44)],bolts:[0,V(-.5,.42,.2),V(-.03,.285,-.02)],chain:[0,V(-1.05,.5,-.5),V(0,.31,-.22)],group:[0,V(-1.25,.55,-.35),V(0,.31,-.2)],crank:[0,V(-.86,.46,.12),V(0,.29,-.02)],cass:[0,V(-.62,.52,-.86),V(-.04,.35,-.43)],pulley:[0,V(-.7,.34,-.78),V(-.04,.25,-.42)],ties:[0,V(-.5,1.24,.12),V(0,.89,.5)],bottle:[0,V(-.62,.72,.42),V(0,.5,.1)]};
let lift=0,drawn=true;
const cp=V(-4.6,1.05,0),ct=V(0,.4,0),A=V(0,0,0),B=V(0,0,0);
function goal(){const a=innerWidth/innerHeight;if(S.cs){const t=Math.tan(cam.fov/2*Math.PI/180),d=Math.max(2.75/2/t,(a<1?2.75:5.75)/2/t/a);const z=CASE+(a<1?0:.16);A.set(1.6-d,1.45,z);B.set(1.7,a<1?.2:1.12,z);lamps[0].visible=false;return;}if(S.care){const t=Math.tan(cam.fov/2*Math.PI/180),d=Math.max(1.5/2/t,(a<1?2:3.2)/2/t/a);lamps[0].visible=false;{const z=a>1?.13:0;A.set(-d,.95+LIFT,z);B.set(0,.5+LIFT-(a<1?.45:0),z);}return;}lamps[0].visible=a>1&&shop();const v=S.part?SV[S.part]:VIEWS[S.view],tan=Math.tan(cam.fov/2*Math.PI/180);if(!v[1]){const d=Math.max(2.12/2/tan,(a<1?2.15:3.3)/2/tan/a);A.set(-d,a<1?1.0:.92,0);B.set(0,a<.7?-.3:a<1?.0:.36,0);}else{const k=S.part?(a<.8?1.5:a<1.35?1.35:1.12):a<1.2?1.35:1;A.copy(v[1]).sub(v[2]).multiplyScalar(k).add(v[2]);B.copy(v[2]);}
 if(S.part==='hubs'){
  B.copy(geoOf(cur()).FRONT);
  A.set(-.025,.09,.15).multiplyScalar(a<1?1.2:1).add(B);
 }
 if(!shop()){if(v[1]){A.y+=LIFT;B.y+=LIFT;}else{const d=Math.max(2.7/2/tan,2.1/2/tan/a);A.set(-d,1.3,0);B.set(0,a<.7?.1:a<1?.6:.86,0);}}}
/* ---- one frame ---- */
let hubT=0;
function rowTick(dt){const n=row_().length,I=idx();pos=ez(pos,I,5.5,dt);if(Math.abs(pos-I)<.001)pos=I;for(let i=Math.max(0,I-2);i<=Math.min(n-1,I+2);i++)slot(i);
 for(const [i,s] of slots){const d=i-pos,ad=Math.abs(d);if(ad>3||(ad>2.6&&Math.abs(i-I)>2)){drop(s);slots.delete(i);continue;}const c=1-cl(ad),e=c*c*(3-2*c),z=Math.sign(d)*(Math.min(ad,1)*2.75+Math.max(0,ad-1)*2.1),x=Math.min(ad,1)*2.5+Math.max(0,ad-1)*1.2;s.g.position.set(x,0,z);
  const here=i===I&&ad<.5,spinOk=s.bike&&!s.cover;let ry=spinOk?turn:ez(s.g.rotation.y,Math.sin(hubT*.35)*.16-.2,1.5,dt);s.g.rotation.y=ry*e+(1-e)*-.5*Math.sign(d||1);
  const l=.1+.9*e;s.l=l*(here?lit:1);s.bike?.light(s.l);if(s.cover){s.cover.userData.m.envMapIntensity=.12+.68*e;s.cover.userData.tag.visible=!s.pulled&&!!s.cover.userData.tm.map;s.cover.userData.tag.rotation.x=Math.sin(hubT*1.1+i)*.05;}
  if(s.bike&&here){if(spin>.02){s.bike.w-=spin/.342*dt;s.bike.pose();}}}}
let house=null,arrive=0;
function tick(dt){if(arrive){arrive+=dt;house.aim(arrive);if(drawn)R.render(house.scene,house.cam);if(arrive>2.6&&!A_.test)inside();return;}
 if(!available()||document.hidden||film.active)resetIdle();
 else if((idle+=dt)>=30||(!A_.test&&performance.now()-lastActivity>=30000))startShowcase();
 film.tick(dt);
 if(film.active){
  if(film.opening){
   if(shop())rowTick(dt);
   else{lit=ez(lit,1,3,dt);hubT+=dt;tickShed(dt);}
  }
  if(drawn)film.draw(R,renderRoom,cam,cp,ct,shop()?0:LIFT);
  return;
 }
 if(shop())rowTick(dt);else tickShed(dt);
 lit=ez(lit,reveal&&reveal.t<.55?.16:1,3,dt);floor.material.uniforms.lit.value=.35+.65*lit;key.intensity=70*lit;rim.intensity=60*lit;for(const m of lamps)m.material.color.set('#fff3df').multiplyScalar(.25+.75*lit);
 hubT+=dt;const mine=A_.own(cur());
 if(!S.part&&!S.care&&!S.cs&&mine&&!reveal&&(pgT+=dt)>=FLIP)turnPg(1-pg);
 if(S.view==='bike'&&!S.part&&!S.care){if(!shop()){if(drag===null)turn=ez(turn,-.24,Math.min(2,.55/Math.abs(turn+.24)),dt);}else if(!drag&&mine&&!still&&!reveal)turn+=dt*.16;}else{const t=Math.round(turn/(Math.PI*2))*Math.PI*2;turn=ez(turn,t,4,dt);}
 spin*=Math.exp(-dt*.32);if(spin<.4)spin=0;if(spin&&mine)snd.coast(mods(fitOf(cur()),cur(),cw()).hub,spin,dt);
 if(reveal)step(dt);
 if(wash){wash.t+=dt;const b=shed.get(wash.k)?.bike,u=cl(wash.t/1.1);if(b)for(const [m] of b.ms)if(m.dirtU)m.dirtU.value=wash.d*(1-u);if(u>=1)wash=null;}
 goal();const q=1-Math.exp(-dt*4.2);cp.lerp(A,q);ct.lerp(B,q);cam.position.copy(cp);cam.lookAt(ct);
 {const w=innerWidth,h=innerHeight;lift=ez(lift,S.part&&w<721?.24:0,5,dt);if(lift>.002)cam.setViewOffset(w,h,0,h*lift,w,h);else if(cam.view?.enabled)cam.clearViewOffset();}if(drawn)renderRoom(cam);}
function renderRoom(camera){if(!shop()&&shDirty){R.shadowMap.needsUpdate=true;shDirty=false;}R.render(scene,camera);}
/* ---- pulling the sheet ---- */
function buy(){const k=cur(),p=G.priceOf(k);if(!shop()||A_.own(k)||A_.purse.spareChange<p||reveal)return;S.view='bike';const s=slot(idx()),kd=kindOf(k),c=new Cloth(kd);c.p.set(rest(kd).p);c.q.set(c.p);const g=rest(kd).geo.clone();s.cover.userData.s.geometry=g;s.cover.userData.s.frustumCulled=false;const from=A_.purse.spareChange;A_.purse.spareChange-=p;A_.purse.bikes.push(k);P0.wh={...P0.wh,[k]:G.factoryWheel(k)};A_.save();A_.bank();addBike(s);s.bike.light(.05);s.pulled=true;reveal={t:0,acc:0,c,g,s,hush:G.FRAMES[k].b==='bat'?1.15:0,from,to:A_.purse.spareChange};turn=-.36;s.g.rotation.y=turn;snd.play('spare-change');if(reveal.hush)snd.hush(2.1);root.classList.add('reveal');ui();}
function step(dt){const r=reveal;r.t+=dt;shownChange=r.from+(r.to-r.from)*cl(r.t/.7);$('.s-coins b').textContent=fmt(shownChange);const go=.55+r.hush;if(r.t>go){if(!r.g_){r.g_=1;r.c.grab();snd.whoosh();}r.acc+=Math.min(dt,.05);while(r.acc>1/60){r.acc-=1/60;r.c.pull();}r.c.write(r.g);const u=cl((r.t-go-.95)/.5),m=r.s.cover.userData.m;m.transparent=true;m.opacity=1-u;m.depthWrite=u<.5;
  if(u>=1){r.s.g.remove(r.s.cover);r.s.cover=null;r.g.dispose();reveal=null;root.classList.remove('reveal');shownChange=r.to;ui();}}}
/* ---- controls and words ---- */
// the window over the button takes turns: how the bike compares, then what it comes with. Ten seconds each, one fading into the other
const FLIP=10,PAGES=['Comparison','Components'];let pg=0,pgT=0,pgK='';
const turnPg=n=>{pg=n;pgT=0;const e=$('.s-stats');e.dataset.pg=n;e.querySelectorAll('[data-pg-to]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.pgTo===n));};
const partsList=(k,W)=>`<h2>Components</h2><dl>${[['Drivetrain',tuned(k,W,P0.fit?.[k]).group],['Wheelset',G.wfull(W)],...[['tires','Tires'],['bars','Bars'],['hubs','Hubs']].map(([q,n])=>[n,label(q,fitted(k,q).k,k,W).n])].map(([n,v])=>`<div><dt>${n}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const bestOf=k=>{const F=G.FRAMES[k],[n,on]=SPEC[F.spec];return`<p class="s-best"><b>${n[0].toUpperCase()+n.slice(1)}</b> Best on ${F.best||on}</p>`;},
 tireBest=(k,q)=>{const r=G.rubber(k,q),[,on]=USE[G.FRAMES[k].t==='mtb'&&r.grade||r.use||r.grade];return`Best on ${on}${r.w<=.03?'. Good in the rain':r.w>=.07?'. Slippery in the rain':''}`;},
 maker=b=>b&&G.BRANDS[b]?`<img class="s-mk" src="${logoURL(b,'#f6f1e6')}" alt="${G.BRANDS[b].name}"><p class="s-mkl">${G.BRANDS[b].ln}</p>`:'';
const ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#f4b740"/><circle cx="12" cy="12" r="4.4" fill="#17191c"/></svg>';
function ui(){$('.s-brand').innerHTML=A_.brand();root.classList.toggle('tune',!!S.part||S.care||S.cs);root.classList.toggle('care',S.care);root.classList.toggle('case',S.cs);root.classList.toggle('home',!!arrive);root.dataset.room=S.room;{const n=shop()?'Bike Shop':'Garage';$('.s-title').textContent=n;root.setAttribute('aria-label',n);}if(S.cs)return caseUi();if(S.care)return careUi();if(S.part)return tuneUi();const k=cur(),F=G.FRAMES[k],own=A_.own(k),show=own&&!reveal,p=G.priceOf(k),t=tierOf(k),b=G.BRANDS[F.b],T=S.type,me=S.mine[T],pt=paintOf(k),pal=F.paint[pt==='own'?0:pt||0],W=cw(),kind={road:'road bike',gravel:'gravel bike',mtb:'mountain bike'}[T];
 root.dataset.view=S.view;root.classList.toggle('locked',!show);
 $('.s-tabs').innerHTML=Object.entries(G.TYPES).map(([a,n])=>`<button data-type="${a}" aria-pressed="${a===T}">${n}</button>`).join('');
 $('.s-coins').innerHTML=`${ICON}<b>${fmt(shownChange)}</b>`;
 const hidden={junk:'Whatever it is, the tarp cost more.',entry:'Somebody slept on this. The sheet, not the bike.',mid:'Sensible, presumably. The sheet gives nothing away.',high:'The satin is a clue about the price.',dream:'It has its own velvet. You may look at the velvet.'}[t[0]];
 $('.s-name').innerHTML=`<img src="${logoURL(F.b,'#f6f1e6')}" alt="${b.name}"><h1>${show?F.n:'Under the sheet'}</h1><p class="s-ln">${b.ln}</p><p>${show?F.bl:hidden}</p><p class="s-spec">${show?`${F.mat||(T==='mtb'?'Mountain bike':T==='gravel'?'Gravel bike':'Road bike')}, ${tuned(k,W,P0.fit?.[k]).group}`:`${t[1]} ${kind}. Buy it to find out which one.`}</p>${bestOf(k)}`;
 const a=stat(k,W),c=stat(me,W),mineName=G.FRAMES[me].n,same=k===me||!A_.purse.bikes.length,on=P0.bike===k,row=(l,key,u,d=0,sub)=>{const [lo,hi]=RNG[T][key],q=v=>cl(1-(v-lo)/(hi-lo),.04)*100,df=a[key]-c[key],near=Math.abs(df)<(d?.05:.5);return`<div class="s-st"><span>${l}<small>${sub}</small></span><b>${a[key].toFixed(d)} ${u}</b><i><u style="width:${q(a[key])}%"></u>${same?'':`<em style="left:${q(c[key])}%"></em>`}</i><small class="${near?'':df<0?'up':'dn'}">${same?'':near?'Same':`${Math.abs(df).toFixed(d)} ${u} ${key==='kg'?(df<0?'lighter':'heavier'):(df<0?'easier':'harder')}`}</small></div>`;};
 if(k!==pgK){pgK=k;pg=pgT=0;}const cmp=`<h2>${!A_.purse.bikes.length?'On the road':same?on?'You ride this one':'Your pick for these roads':`Against your ${mineName}`}</h2>${row('Air drag','air','W',0,`at ${F1} ${SP}`)}${row('Weight','kg',MI?'lb':'kg',1,'with these wheels')}${row('Pavement','road','W',0,`at ${F1} ${SP}`)}${row(T==='mtb'?'Trail':'Gravel','rough','W',0,`at ${F2} ${SP}`)}`;
 // a bike still under its sheet keeps its parts to itself
 if(!show)pg=pgT=0;$('.s-stats').dataset.pg=pg;$('.s-stats').innerHTML=show?`<div class="s-pages"><div class="s-pg">${cmp}</div><div class="s-pg s-kit">${partsList(k,W)}</div></div><div class="s-pips">${PAGES.map((n,i)=>`<button data-pg-to="${i}" aria-label="${n}" title="${n}" aria-pressed="${i===pg}"></button>`).join('')}</div>`:cmp;
 const short=p-A_.purse.spareChange;$('.s-act').innerHTML=show&&shop()?`<button class="tx s-see" data-do="garage">See it in your garage</button>`:show?(on?`<button class="s-go" disabled>You ride this one</button>`:`<button class="s-go" data-do="ride">Ride this one</button>`):reveal?'':`<button class="s-go" data-do="buy" ${short>0?'disabled':''}>${ICON}Buy for ${fmt(p)}</button>${short>0?`<p>${fmt(Math.ceil(short))} short. ${(h=>h<1.5?'About an hour of riding.':`About ${h} hours of riding.`)(Math.max(1,Math.round(short/200)))}</p>`:''}`;
 $('.s-wheels').innerHTML=show&&!shop()?'<button class="tx" data-do="tune"><b>Tune</b></button>'+(A_.caring()?`<button class="tx" data-do="care"><b>Maintain</b><span>${(n=>n?`${n} job${n>1?'s':''} to do`:'All good')(needs(A_.worn(k)).length)}</span></button>`:'')+`<button class="tx" data-do="cs"><b>Trophies</b><span>${TROPHIES().length} won</span></button>`:'';
 $('.s-paint').innerHTML=show&&!shop()?`<span><small>Paint</small>${pt==='own'?'My own color':pal.n}</span><div>${F.paint.map((c,i)=>`<button data-paint="${i}" aria-label="${c.n}" title="${c.n}" aria-pressed="${(pt||0)===i}" style="background:${chip(c)}"></button>`).join('')}<label class="s-own ${pt==='own'?'on':''}" title="My own color"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(P0.look.bike)?P0.look.bike:'#ff6f59'}" aria-label="My own color"></label></div>`:'';
 $('.s-views').innerHTML=show?Object.entries(VIEWS).map(([a,v])=>`<button data-view="${a}" aria-pressed="${a===S.view}">${v[0]}</button>`).join('')+'<button data-do="spin">Spin the wheel</button>':'';
 $('.s-rail').innerHTML=!shop()?row_().map(q=>`<button class="mine ${q===k?'on':''}" data-go="${q}" ${q===k?'aria-current="true"':''}><i style="background:${paintOf(q)==='own'?P0.look.bike:chip(G.FRAMES[q].paint[paintOf(q)||0])}"></i>${G.full(q)}</button>`).join(''):TIERS.map(x=>{const L=LIST[T].filter(k=>tierOf(k)===x);return`<div style="flex:${L.length}"><span>${x[1]}</span><p>${L.map(q=>{const o=A_.own(q);return`<button data-go="${q}" class="${o?'own':''} ${q===k?'on':''}" aria-label="${o?G.full(q):`${G.BRANDS[G.FRAMES[q].b].name}, under a sheet, ${fmt(G.priceOf(q))} Spare Change`}" ${q===k?'aria-current="true"':''} ${o?`style="--c:${paintOf(q)==='own'?P0.look.bike:chip(G.FRAMES[q].paint[paintOf(q)||0])}"`:''}></button>`;}).join('')}</p></div>`;}).join('');
 if(!reveal)$('.s-act').insertAdjacentHTML('afterbegin','<button class="tx s-show" data-do="showcase">Showcase</button>');
 const I=idx();$('.s-prev').disabled=I===0||!!reveal;$('.s-next').disabled=I===row_().length-1||!!reveal;
 if(!shop()){const r=$('.s-rail'),o=r.querySelector('.on');if(o)r.scrollLeft=o.offsetLeft-r.offsetLeft-r.clientWidth/2+o.offsetWidth/2;}}
/* ---- tuning ---- */
const has=x=>(A_.purse.parts??=[]).includes(x),ownP=(p,t)=>(t.k==='stock'||has(p+':'+t.k))&&['c','b'].every(q=>!t[q]||t[q]==='stock'||has(p+'#'+t[q])),costOf=(p,t)=>(t.k!=='stock'&&!has(p+':'+t.k)?PARTS[p].k[t.k].p:0)+new Set([t.c,t.b].filter(c=>c&&c!=='stock'&&!has(p+'#'+c))).size*(PARTS[p].cp||0);
const fitted=(k,p)=>({k:'stock',c:'stock',...((P0.fit||{})[k]?.[p]||{})});
function effect(a,b){const g=(b.k-a.k)*OZ,w=b.air+b.road-a.air-a.road,q=b.rough-a.rough,o=[];if(Math.abs(g)>(MI?.05:1.5))o.push([g<0,`${Math.abs(g)<(MI?16:1000)?`${Math.abs(g).toFixed(MI?1:0)} ${MI?'oz':'g'}`:`${(Math.abs(g)/(MI?16:1000)).toFixed(1)} ${MI?'lb':'kg'}`} ${g<0?'lighter':'heavier'}`]);if(Math.abs(w)>=.05)o.push([w<0,`${Math.abs(w).toFixed(1)} W ${w<0?'easier':'harder'}`]);else if(Math.abs(q)>=.05)o.push([q<0,`${Math.abs(q).toFixed(1)} W ${q<0?'easier':'harder'} on ${S.type==='mtb'?'trail':'gravel'}`]);return o.map(([u,t])=>`<em class="${u?'up':'dn'}">${t}</em>`).join('');}
function tuneUi(){const k=cur(),F=G.FRAMES[k],T=S.type,p=S.part,P=PARTS[p],wid=savedWheel(k),f=(P0.fit||{})[k]||{},base=stat(k,wid,f),now=stat(k,cw(),fitOf(k)),keep=$('.s-opts')?.dataset.p===p?$('.s-opts').scrollTop:-1,list=$('.s-parts')?.scrollTop||0;
 root.dataset.view='tune';root.classList.remove('locked');$('.s-coins').innerHTML=`${ICON}<b>${fmt(shownChange)}</b>`;
 const line=q=>q==='wheels'?G.wfull(cw()):label(q,fitted(k,q).k,k,wid).n,sw=q=>{const c=(q===p&&S.tr?S.tr:fitted(k,q)).c;return q==='wheels'||c==='stock'||!c?'':`<i style="background:${COL[c][1]}"></i>`;};
 const at=$('.s-parts')?.scrollLeft||0;$('.s-name').innerHTML=`<h1>${F.n}</h1><nav class="s-parts" aria-label="Parts">${Object.keys(PARTS).map(q=>`<button data-part="${q}" aria-pressed="${q===p}"><b>${PARTS[q].n}</b><small>${line(q)}</small>${sw(q)}</button>`).join('')}</nav>`;$('.s-parts').scrollLeft=at;$('.s-parts').scrollTop=list;
 let rows='',cols='',cost=0,trying=false,bl='',mk=0;
 if(p==='wheels'){rows=wheelOptions(k).map(w=>{const o=G.WHEELS[w].factory||A_.ownW(w),on=w===cw(),fit=w===wid;return`<button data-opt="${w}" aria-pressed="${on}"><b>${G.wfull(w)}</b><span>${fit?'On the bike':o?'Yours':fmt(G.wheelPrice(w))}</span><small>${fit?G.WHEELS[w].mat:effect(base,stat(k,w,f))}</small></button>`;}).join('');trying=!!S.tryW;cost=trying?G.wheelPrice(S.tryW):0;mk=G.WHEELS[cw()].b;bl=G.WHEELS[cw()].bl+' '+G.HUBS[G.WHEELS[cw()].hub]+'.';}
 else{const cur_=fitted(k,p),t=S.tr||cur_,K=kinds(p,k,wid,has);trying=!!S.tr;cost=trying?costOf(p,t):0;bl=K.why||label(p,t.k,k,wid).bl;mk=K.why?0:label(p,t.k,k,wid).b;
  rows=K.L.map(q=>{const d=label(p,q,k,wid),o=q==='stock'||has(p+':'+q),fit=q===cur_.k;
   const spec=p==='brakes'?(F.t==='mtb'?'4 pistons · 200 / 180 mm':'2 pistons · 160 mm'):p==='saddle'?({volt:'142 mm · Chromoly',argo:'150 mm · Alloy',power:'143 mm · Carbon'})[q]:null;
   return`<button data-opt="${q}" aria-pressed="${q===t.k}"><b>${d.n}</b><span>${fit?'On the bike':o?(q==='stock'?'Free':'Yours'):d.p?fmt(d.p):'Free'}</span><small>${q!=='stock'&&spec?spec:fit?(q==='stock'?'Standard':'Fitted'):p==='tires'?tireBest(k,q):effect(base,stat(k,wid,{...f,[p]:{k:q,c:'stock'}}))||'<em>Same speed</em>'}</small></button>`;}).join('');
  const crow=(q,n)=>{const v=t[q]||'stock';return`<p><b>${n}</b><span>${v==='stock'?'As it comes':COL[v][0]}${v!=='stock'&&!has(p+'#'+v)?`, ${P.cp}`:''}</span></p><div><button data-col="stock" data-q="${q}" aria-label="${n}, as it comes" title="As it comes" class="s-asis" aria-pressed="${v==='stock'}"></button>${P.col.map(c=>`<button data-col="${c}" data-q="${q}" aria-label="${n}, ${COL[c][0]}" title="${COL[c][0]}" aria-pressed="${v===c}" style="background:${COL[c][1]}"></button>`).join('')}</div>`;};
  if(P.col.length&&!(p==='bottle'&&(K.why||t.k==='none')))cols=`<div class="s-cols">${crow('c',P.cn)}${P.bn?crow('b',P.bn):''}${p==='bottle'?`<label>Name on it <input class="s-bname" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Hands off" value="${(cur_.t||'').replace(/[&"<>]/g,c=>'&#'+c.charCodeAt(0)+';')}"></label>`:''}</div>`;}
 const short=cost-A_.purse.spareChange;$('.s-stats').innerHTML=`<div class="s-hd"><h2>${P.n}</h2>${P.spin?`<button class="tx" data-do="spin">Spin</button>`:''}</div>${rows?`<div class="s-opts" data-p="${p}">${rows}</div>`:''}${cols}${maker(mk)}<p class="s-bl">${bl}</p>${trying?`<button class="s-go" data-do="buyp" ${short>0?'disabled':''}>${ICON}${cost?`Buy for ${fmt(cost)}`:'Take it'}</button>${short>0?`<p class="s-sh">${fmt(short)} short. About ${Math.max(1,Math.round(short/200))} hour${Math.round(short/200)>1?'s':''} of riding.</p>`:''}`:''}`;
 if($('.s-opts')){if(keep>=0)$('.s-opts').scrollTop=keep;else $('.s-opts [aria-pressed=true]')?.scrollIntoView({block:'nearest'});}
 const cell=(n,key,u,d,up)=>{const x=now[key]-base[key],z=Math.abs(x)<.5*10**-d;return`<div><small>${n}</small><b>${now[key].toFixed(d)}<i>${u}</i></b><em class="${z?'':(x>0)===up?'up':'dn'}">${z?'':`${x>0?'+':'−'}${Math.abs(x).toFixed(d)}`}</em></div>`;};
 $('.s-paint').innerHTML=`<div class="s-strip"><p>At 200 watts</p>${T==='mtb'?cell('Green trail','green',SP,2,true)+cell('Blue trail','blue',SP,2,true)+cell('Black trail','black',SP,2,true):cell('Flat road','flat',SP,2,true)+cell('8% climb','climb',SP,2,true)+cell('Gravel','dirt',SP,2,true)}${cell('Weight','kg',MI?'lb':'kg',2,false)}</div>`;
 $('.s-wheels').innerHTML='';$('.s-views').innerHTML='';$('.s-act').innerHTML='<button class="tx s-done" data-do="done">Done</button>';$('.s-rail').innerHTML='';$('.s-prev').disabled=$('.s-next').disabled=true;}
/* ---- the trophy case ---- */
const TROPHIES=()=>A_.medals?.()||[];
function caseUi(){$('.s-title').textContent='Trophy case';root.dataset.view='tune';root.classList.remove('locked');$('.s-coins').innerHTML=`${ICON}<b>${fmt(shownChange)}</b>`;const L=TROPHIES(),n=i=>L.filter(q=>q.m===i).length;
 $('.s-name').innerHTML=`<div class="s-mc">${['Gold','Silver','Bronze'].map((t,i)=>`<div>${medal(i,44)}<b>${n(i)}</b><span>${t}</span></div>`).join('')}</div>`;
 $('.s-stats').innerHTML=`<div class="s-hd"><h2>Latest</h2></div><div class="s-ml">${L.length?'':'<p class="s-free">Nothing yet. The glass is very clean.</p>'}${L.slice(0,6).map(q=>`<div>${medal(q.m,30)}<b>${q.n}</b><span>${q.r}</span></div>`).join('')}</div>`;
 $('.s-paint').innerHTML='<div class="s-strip"><p class="s-free">An empty stand is a medal you have not won yet.</p></div>';$('.s-wheels').innerHTML=$('.s-views').innerHTML=$('.s-rail').innerHTML='';$('.s-act').innerHTML='<button class="tx s-done" data-do="done">Done</button>';$('.s-prev').disabled=$('.s-next').disabled=true;}
const openCase=()=>{if(reveal||shop())return;dropTry();S.part=null;S.care=false;S.cs=true;S.view='bike';spin=0;ui();};
// coming home: the house from the drive, then in through the garage door
let houseBike=null;
const inside=()=>{arrive=0;if(houseBike){houseBike.free();houseBike=null;house?.slot.clear();}goal();cp.copy(A).multiplyScalar(1.12);ct.copy(B);lit=0;shDirty=true;ui();},homeShot=()=>{house??=houseScene(LAB,A_.pr<1.2);if(houseBike){houseBike.free();houseBike=null;}house.slot.clear();const b=new Bike(look(cur()),{}).dress();b.light(.9);houseBike=b;house.slot.add(b.g);arrive=.001;ui();};
/* ---- maintenance ---- */
const dist=km=>`${fmt(MI?km/1.609:km)} ${MI?'miles':'km'}`;
function careUi(){const k=cur(),F=G.FRAMES[k],w=A_.worn(k),l=loss(w),b=tuned(k,savedWheel(k),P0.fit?.[k]),W=200*l.eff+l.roll*(P0.kg+b.kg)*9.81*F1*KMH/3.6,due=needs(w),price=due.reduce((a,q)=>a+JOBS[q].p,0);
 root.dataset.view='tune';root.classList.remove('locked');$('.s-coins').innerHTML=`${ICON}<b>${fmt(shownChange)}</b>`;
 $('.s-name').innerHTML=`<img src="${logoURL(F.b,'#f6f1e6')}" alt="${G.BRANDS[F.b].name}"><h1>${F.n}</h1><p class="s-odo"><b>${dist(w.km)}</b><span>on this bike</span></p><p class="s-odo"><b>${W<.05?'0 W':W.toFixed(1)+' W'}</b><span>lost to wear at 200 watts</span></p>`;
 $('.s-stats').innerHTML=`<div class="s-hd"><h2>Condition</h2></div><div class="s-jobs">${Object.entries(JOBS).map(([q,j])=>{const u=cl(j.u(w)),d=due.includes(q),s=j.s(w),no=u<.02;return`<div class="${d?'due':''}"><b>${j.n}</b><span>${s}</span><i><u style="width:${Math.max(3,(1-u)*100)}%"></u></i><button class="tx" data-job="${q}" ${no||j.p>A_.purse.spareChange?'disabled':''}>${j.act}${j.p?` <em>${j.p}</em>`:''}</button></div>`;}).join('')}</div><p class="s-bl">${S.said||(due.length?'':'Nothing is due. Ride it.')}</p>${due.length?`<button class="s-go" data-do="service" ${price>A_.purse.spareChange?'disabled':''}>${price?ICON:''}Do everything due${price?` for ${price}`:''}</button>`:''}`;
 $('.s-paint').innerHTML='<div class="s-strip"><p class="s-free">Washing, oil and grease are free. Parts are not.</p></div>';$('.s-wheels').innerHTML=$('.s-views').innerHTML=$('.s-rail').innerHTML='';$('.s-act').innerHTML='<button class="tx s-done" data-do="done">Done</button>';$('.s-prev').disabled=$('.s-next').disabled=true;}
// the dirt comes off over a second, the rest is instant
let wash=null;
const work=L=>{const k=cur(),w=A_.worn(k),c=L.reduce((a,q)=>a+JOBS[q].p,0);if(reveal||!L.length||A_.purse.spareChange<c)return;const d=w.dirt;for(const q of L)JOBS[q].fix(w);if(c)paid(c);A_.wore();A_.bank();if(L.includes('wash')&&d>.01){wash={k,d,t:0};snd.scrub();}else snd.clank();S.said=L.length>1?'Done. It is a better bike than it was a minute ago.':JOBS[L[0]].bl;if(P0.bike===k)A_.apply();ui();},
 openCare=()=>{if(reveal||shop()||!A_.caring()||!A_.own(cur()))return;dropTry();S.part=null;S.care=true;S.said='';S.view='bike';spin=0;ui();};
// every change is saved at once and goes straight to the bike you ride
const wheelOptions=k=>[G.factoryWheel(k),...WH[G.FRAMES[k].t]];
const kept=()=>{A_.save();A_.bank();if(G.FRAMES[P0.bike].t===S.type)A_.apply();},refit=()=>{for(const s of shed.values())if(s.bike&&s.g.parent&&G.FRAMES[s.k].t===S.type){addBike(s);s.bike.light(s.l||.1);}},dropTry=()=>{if(S.tr||S.tryW){S.tr=S.tryW=null;rebuild();}},
 openPart=p=>{if(reveal||shop()||!A_.own(cur()))return;dropTry();S.care=false;S.part=p;S.view='bike';if(!PARTS[p].spin)spin=0;ui();},done=()=>{dropTry();S.part=null;S.care=S.cs=false;S.view='bike';spin=0;ui();},putOn=(k,p,t)=>{P0.fit={...P0.fit,[k]:{...P0.fit?.[k],[p]:t}};S.tr=null;kept();},
 pick=(kd,c,q='c')=>{const p=S.part,k=cur();if(p==='wheels'){if(!wheelOptions(k).includes(kd))return;if(kd===G.factoryWheel(k)||A_.ownW(kd)){S.tryW=null;P0.wh={...P0.wh,[k]:kd};kept();refit();}else{S.tryW=kd;rebuild();}}else{const t={...(S.tr||fitted(k,p))};if(kd)t.k=kd;if(c)t[q]=c;if(ownP(p,t))putOn(k,p,t);else S.tr=t;rebuild();}lit=Math.min(lit,.72);if(p==='hubs'&&kd)spin=11;ui();},
 paid=c=>{A_.purse.spareChange-=c;shownChange=A_.purse.spareChange;snd.play('spare-change');lit=.55;},
 buyPart=()=>{const p=S.part,k=cur();if(p==='wheels'){const w=S.tryW,c=w&&G.wheelPrice(w);if(!w||A_.purse.spareChange<c)return;A_.purse.wheels.push(w);S.tryW=null;P0.wh={...P0.wh,[k]:w};paid(c);kept();refit();}else{const t=S.tr,c=t&&costOf(p,t);if(!t||A_.purse.spareChange<c)return;const add=x=>has(x)||A_.purse.parts.push(x);if(t.k!=='stock')add(p+':'+t.k);for(const q of[t.c,t.b])if(q&&q!=='stock')add(p+'#'+q);paid(c);putOn(k,p,t);rebuild();}ui();},
 PK=Object.keys(PARTS),nextPart=d=>openPart(PK[(PK.indexOf(S.part)+d+PK.length)%PK.length]),
 nextOpt=d=>{const L=S.part==='wheels'?wheelOptions(cur()):kinds(S.part,cur(),savedWheel(cur()),has).L,c=S.part==='wheels'?cw():(S.tr||fitted(cur(),S.part)).k,i=cl(L.indexOf(c)+d,0,L.length-1);if(L[i]&&L[i]!==c)pick(L[i]);},
 nextCol=d=>{const C=PARTS[S.part].col;if(!C?.length||!$('.s-cols'))return;const L=['stock',...C],c=(S.tr||fitted(cur(),S.part)).c;pick(null,L[(L.indexOf(c)+d+L.length)%L.length]);};

const ar=l=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${l?'M15 4l-8 8 8 8':'M9 4l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
$('.s-prev').innerHTML=ar(1);$('.s-next').innerHTML=ar(0);
const go=k=>{if(reveal)return;if(!shop()){if(k===cur()||!A_.own(k))return;dropTry();S.part=null;toStand(k);S.view='bike';spin=0;snd.clank();ui();return;}const L=LIST[S.type],i=L.indexOf(k);if(i<0)return;if(Math.abs(i-pos)>3){pos=i+Math.sign(pos-i)*2.4;for(const [j,s] of slots)if(Math.abs(j-i)>2){drop(s);slots.delete(j);}}S.at[S.type]=k;S.view='bike';spin=0;turn=-.42;ui();},move=d=>{const L=row_();go(L[cl(idx()+d,0,L.length-1)]);};
const setType=t=>{if(reveal||!shop()||t===S.type)return;clear();S.type=t;S.view='bike';spin=0;pos=idx();turn=-.42;lit=0;ui();};
const paint=i=>{const k=cur(),n=G.FRAMES[k].paint.length;if(shop()||!A_.own(k)||reveal)return;P0.pt={...P0.pt,[k]:(i+n)%n};A_.save();if(P0.bike===k)A_.apply();rebuild();lit=.55;ui();},paintOwn=()=>{const k=cur();P0.pt={...P0.pt,[k]:'own'};A_.save();if(P0.bike===k)A_.apply();for(const s of shed.values())if(s.bike&&paintOf(s.k)==='own'&&s.k!==k)addBike(s);rebuild();lit=.55;ui();},step1=d=>{const p=paintOf(cur());paint(p==='own'?0:(p||0)+d);},doSpin=()=>{if(!A_.own(cur())||reveal)return;spin=11;if(!S.part)S.view='wheel';ui();};
const ride=()=>{const k=cur();if(shop()||!A_.own(k)||reveal)return;S.mine[S.type]=k;P0.mine={...P0.mine,[S.type]:k};P0.bike=k;A_.apply();A_.save();ui();},prime=()=>S.care?(needs(A_.worn(cur())).length?DO.service():done()):S.part?(S.tr||S.tryW?buyPart():done()):!A_.own(cur())?buy():shop()?toGarage():ride(),types=Object.keys(G.TYPES),view=()=>{if(!A_.own(cur())||reveal)return;const L=Object.keys(VIEWS);S.view=L[(L.indexOf(S.view)+1)%L.length];ui();};
const toGarage=()=>{if(reveal||!A_.own(cur()))return;enter('garage',cur());ui();goal();cp.copy(A).multiplyScalar(1.12);ct.copy(B);snd.clank();};
const DO={ride,buy,buyp:buyPart,tune:()=>openPart('wheels'),care:()=>openCare(),cs:()=>openCase(),in:()=>inside(),service:()=>work(needs(A_.worn(cur()))),done,garage:toGarage,spin:doSpin,close:()=>close(),back:()=>S.cs||S.care||S.part?done():close()};
DO.showcase=startShowcase;
root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset,f=document.activeElement===b;if(d.type)setType(d.type);else if(d.job)work([d.job]);else if(d.part)openPart(d.part);else if(d.opt)pick(d.opt);else if(d.pgTo)turnPg(+d.pgTo);else if(d.col)pick(null,d.col,d.q);else if(d.go)go(d.go);else if(d.paint)paint(+d.paint);else if(d.view){S.view=d.view;ui();}else if(d.do)DO[d.do]();else if(b.classList.contains('s-prev'))move(-1);else if(b.classList.contains('s-next'))move(1);
 if(f&&!b.isConnected){const a=['type','job','part','opt','col','go','paint','view','do'].find(a=>d[a]);if(a)$(`button[data-${a}="${d[a]}"]${d.q?`[data-q="${d.q}"]`:''}`)?.focus({preventScroll:true});}});
// arrows and controllers: left and right walk the row, up and down change the paint, the shoulder buttons change the kind of bike
const nav=d=>{if(arrive){inside();return true;}if(S.cs){if(d==='ok'||d==='back')done();return true;}if(S.care){if(d==='ok'||d==='back')d==='ok'?prime():done();else{const L=[...root.querySelectorAll('[data-job]:not(:disabled),.s-act button,.s-stats .s-go:not(:disabled)')],i=L.indexOf(document.activeElement);L[(i+(d==='up'||d==='left'||d==='prev'?L.length-1:1)+(i<0&&d==='up'?1:0))%L.length]?.focus({preventScroll:true});}return true;}if(S.part){({left:()=>nextPart(-1),right:()=>nextPart(1),up:()=>nextOpt(-1),down:()=>nextOpt(1),prev:()=>nextCol(-1),next:()=>nextCol(1),ok:prime,back:done})[d]?.();return true;}if(!shop()&&(d==='prev'||d==='next')){openPart(d==='next'?'wheels':PK.at(-1));return true;}if(d==='left')move(-1);else if(d==='right')move(1);else if(d==='up')step1(-1);else if(d==='down')step1(1);else if(d==='prev'||d==='next')setType(types[(types.indexOf(S.type)+(d==='next'?1:2))%3]);else if(d==='ok')prime();else if(d==='back'){if(S.view!=='bike'){S.view='bike';ui();}else close();}return true;};
const keys=e=>{if(!api.open||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase();if(e.target.tagName==='INPUT'){if(k==='escape'||k==='enter')e.target.blur();e.stopImmediatePropagation();return;}if(k==='escape')nav('back');else if(k==='t')openPart('wheels');else if(k==='m')openCare();else if(k==='v')view();else if(k==='s')doSpin();else return;e.preventDefault();e.stopImmediatePropagation();};addEventListener('keydown',keys,true);
// the name on the bottle
root.addEventListener('change',e=>{if(e.target.type==='color'){P0.look.bike=e.target.value;paintOwn();return;}if(!e.target.classList.contains('s-bname'))return;const k=cur(),t={...fitted(k,'bottle'),t:e.target.value.trim()};P0.fit={...P0.fit,[k]:{...P0.fit?.[k],bottle:t}};if(S.tr)S.tr={...S.tr,t:t.t};kept();rebuild();});
// a bike on the wall comes down when you click it
const wallAt=e=>{if(shop()||S.part||S.care||S.view!=='bike')return null;let b=null,m=1;for(const s of shed.values())if(s.k!==cur()&&s.g.parent){const a=s.g.position.clone().add(V(0,.5,.08)).project(cam),c=s.g.position.clone().add(V(0,1.05,1)).project(cam),w=innerWidth/2,h=innerHeight/2,q=Math.max(Math.abs(a.x*w+w-e.clientX)/Math.abs((c.x-a.x)*w),Math.abs(h-a.y*h-e.clientY)/Math.abs((c.y-a.y)*h));if(q<m){m=q;b=s.k;}}return b;};
let drag=null,from=null;const st=$('.s-stage');st.addEventListener('pointermove',e=>{if(drag===null)R.domElement.style.cursor=wallAt(e)?'pointer':'';});st.addEventListener('pointerup',e=>{if(from&&Math.hypot(e.clientX-from[0],e.clientY-from[1])<6){const k=wallAt(e);if(k)go(k);}});
st.addEventListener('pointerdown',e=>{from=[e.clientX,e.clientY];drag=e.clientX;st.setPointerCapture(e.pointerId);});st.addEventListener('pointermove',e=>{if(drag===null)return;turn+=(e.clientX-drag)*.008;drag=e.clientX;});for(const n of['pointerup','pointercancel'])st.addEventListener(n,()=>drag=null);
let sw=0;function size(){const w=innerWidth,h=innerHeight,d=A_.test||Math.min(devicePixelRatio||1,A_.pr);if(sw===w+h*1e4+d)return;sw=w+h*1e4+d;R.setPixelRatio(d);R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();}
// walking into a room
function enter(r,k){S.room=r;if(r==='shop')for(const t in S.at)if(G.FRAMES[S.at[t]].egg)S.at[t]=inShop(t);S.care=S.cs=false;S.part=S.tr=S.tryW=null;S.view='bike';spin=0;turn=-.42;lit=0;clear();if(r==='garage'){LAB??=studioEnv(R);ENV=LAB;if(!room){room=garageRoom(LAB);scene.add(room);}room.userData.trophies(TROPHIES());S.type=G.FRAMES[k].t;S.at[S.type]=k;for(const s of shed.values()){if(s.bike)addBike(s);s.fresh=1;}const old=S.stand,h=hooks.indexOf(k);if(old&&old!==k){if(h>=0)hooks[h]=old;else hooks[0]=old;}else if(h>=0)hooks[h]=undefined;S.stand=k;fillShed();for(const s of shed.values())s.fresh=1;}else ENV=DARK;
 if(room)room.visible=r==='garage';for(const o of studio)o.visible=r==='shop';scene.background.set(r==='shop'?'#05080a':'#0b0c0e');R.shadowMap.autoUpdate=false;if(r==='garage'){shDirty=true;lastTurn=-99;}pos=idx();}
function close(){if(!api.open||reveal)return;film.reset();idle=0;S.tr=S.tryW=S.part=null;api.open=false;spin=0;root.classList.remove('ready','on','modal');api.live=false;if(houseBike){houseBike.free();houseBike=null;house?.slot.clear();}clear();A_.closed();}
// if frames come slowly, draw fewer pixels
let ft=0,fn=0,q=1;function pace(dt){ft+=dt;if(++fn<45)return;const f=fn/ft;ft=fn=0;if(f<40&&q>.55){q-=.15;R.setPixelRatio(Math.min(devicePixelRatio||1,A_.pr)*q);R.setSize(innerWidth,innerHeight);}}
const api={open:false,root,S,openCase,inside,openPart,openCare,work,pick,buyPart,done,toGarage,nav:d=>activity()||!d||nav(d),go,setType,paint,buy,ride,prime,view:v=>{S.view=v;ui();},spin:doSpin,close,get busy(){return!!reveal;},
 show(r='shop'){if(api.open)return;resetIdle();api.open=true;unit();range();shownChange=A_.purse.spareChange;S.type=G.FRAMES[P0.bike].t;for(const t in G.TYPES)S.at[t]=S.mine[t]=first(t);enter(r,P0.bike);root.classList.add('on','modal');if(r==='garage')homeShot();else arrive=0;ui();
  setTimeout(()=>{if(r==='shop')rest(kindOf(cur()));size();goal();cp.copy(A).multiplyScalar(1.25);ct.copy(B);tick(.016);root.classList.add('ready');$('.s-act .s-go:not([disabled])')?.focus({preventScroll:true});api.live=true;},40);},
 tick(dt){if(!api.live)return;size();if(!A_.test)pace(dt);tick(Math.min(.05,dt));},
 // for the tests: let time pass without drawing it
 run(sec,h=.05){drawn=false;for(let t=0;t<sec;t+=h)tick(h);drawn=true;tick(.0001);}};
return api;}

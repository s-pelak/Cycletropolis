// People, oncoming traffic and gulls that keep the road ahead busy
import * as THREE from 'three';
import * as M from './map.js';import {loose} from './surf.js';
import * as K from './kit.js';
import {mat} from './env.js';
import {clamp} from './util.js';import {crowd,WALKERS,CARS} from './crowd.js';import {Person} from './people.js';
const memo=new Map(),mm=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k);};
const ICONS=['coffee','bike','sun','snack','heart','rain'];
function bubble(k){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='rgba(255,253,247,.96)';x.beginPath();x.arc(64,52,44,0,7);x.fill();x.beginPath();x.arc(40,103,9,0,7);x.arc(28,120,5,0,7);x.fill();x.strokeStyle='#12352f';x.fillStyle='#12352f';x.lineWidth=5.5;x.lineCap=x.lineJoin='round';x.beginPath();
 if(k==='coffee'){x.fillStyle='#b5764a';x.beginPath();x.roundRect(42,42,36,32,[4,4,14,14]);x.fill();x.stroke();x.beginPath();x.arc(80,54,9,-1.5,1.5);x.moveTo(52,33);x.lineTo(52,25);x.moveTo(67,33);x.lineTo(67,25);x.stroke();}
 if(k==='bike'){x.arc(44,62,14,0,7);x.moveTo(98,62);x.arc(84,62,14,0,7);x.moveTo(44,62);x.lineTo(56,40);x.lineTo(78,40);x.lineTo(64,62);x.closePath();x.moveTo(84,62);x.lineTo(76,33);x.lineTo(84,31);x.stroke();}
 if(k==='sun'){x.fillStyle='#f4b740';x.arc(64,52,15,0,7);x.fill();x.stroke();x.beginPath();for(let i=0;i<8;i++){const a=i*.785;x.moveTo(64+Math.cos(a)*22,52+Math.sin(a)*22);x.lineTo(64+Math.cos(a)*30,52+Math.sin(a)*30);}x.stroke();}
 if(k==='snack'){x.fillStyle='#e59bb8';x.arc(64,52,25,0,7);x.arc(64,52,8,0,7,true);x.fill();x.stroke();}
 if(k==='heart'){x.fillStyle='#ff6f59';x.moveTo(64,76);x.bezierCurveTo(26,50,40,24,64,40);x.bezierCurveTo(88,24,102,50,64,76);x.fill();x.stroke();}
 if(k==='rain'){x.fillStyle='#8fb7e8';x.arc(64,50,24,Math.PI,0);x.closePath();x.fill();x.stroke();x.beginPath();x.moveTo(64,50);x.lineTo(64,74);x.arc(57,74,7,0,2.6);x.stroke();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.SpriteMaterial({map:t,depthWrite:false,transparent:true});}
const _gm=new THREE.Matrix4(),_wm=new THREE.Matrix4(),_ge=new THREE.Euler(),_gq=new THREE.Quaternion(),_gp=new THREE.Vector3(),_gs=new THREE.Vector3(1,1,1),_wl=new THREE.Matrix4(),_wp=new THREE.Vector3();
export class Life{
 constructor(w,q){this.w=w;this.g=new THREE.Group();w.scene.add(this.g);this.m=mat({roughness:.7});this.R=Math.random;this.peds=[];this.cars=[];this.gulls=[];this._o={};this._shX=1e9;this._shZ=1e9;this._shD=999;this._w=M.W;this._ti=M.RK.indexOf('tide');const bub=this.bubs=ICONS.map(bubble);
  for(let i=0;i<q.peds;i++){const o=new Person(i*5);const s=new THREE.Sprite(bub[i%6]);s.scale.setScalar(.75);s.position.set(.42,2.1,0);s.visible=false;o.g.add(s);o.bb=s;o.g.scale.setScalar(.97+((i*7)%10)*.016);o.g.visible=false;this.g.add(o.g);this.peds.push(o);}
  const cc=['#ff6f59','#8fb7e8','#f4b740','#fff6e5','#4ea09a','#e58fb1'],mk=(t,c)=>mm('c'+t+c,()=>K.car(c,t));const kinds=[['hatch',0],['hatch',1],['van',2],['hatch',3],['van',4],['hatch',5],['pickup',1],['pickup',0],['bus',4],['tractor',2]];kinds.slice(0,q.cars).concat(q.cars<9?[kinds[8],kinds[9]]:[]).forEach(([t,c])=>{const m=new THREE.Mesh(mk(t,cc[c]),this.m);m.castShadow=true;m.receiveShadow=true;m.visible=false;this.g.add(m);this.cars.push({m,t,s:-1,v:9,p:{}});});
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.14,.95,.05,-.02,0,0,.16],3));wg.computeVertexNormals();K.paint(wg,'#e8eef0',{top:'#ffffff'});
  const bg=K.merge([K.at(K.ball(.13,'#ffffff',{w:8,h:6}),0,0,0,0,0,0,[.8,.8,2.4]),K.at(K.ball(.05,'#f4b740',{w:6,h:4}),0,-.01,.34,0,0,0,[.6,.6,1.6])]),wm=this.wm=mat({side:THREE.DoubleSide,rim:0});
  this.gullBody=new THREE.InstancedMesh(bg,this.m,8);this.gullBody.frustumCulled=false;this.gullBody.visible=false;
  this.gullWing=new THREE.InstancedMesh(wg,wm,16);this.gullWing.frustumCulled=false;this.gullWing.visible=false;
  this.g.add(this.gullBody,this.gullWing);}
 // how busy a stretch of road is
 busy(e,es,x,z){const c=Math.hypot(x-M.CENTER[0],z-M.CENTER[1]);if(c<520)return 1;const t=M.townAt(x,z);if(t)return .8;if(c<900)return .45;return .1;}
 walk(e,s){const w=this.w.walk;for(let i=0;i<w.length;i++){const q=w[i];if(q[0]===e.id&&s>=Math.max(20,q[1])&&s<=Math.min(e.len-20,q[2]))return true;}return false;}
 reset(){for(let i=0;i<this.peds.length;i++){const p=this.peds[i];p.on=0;p.g.visible=false;}for(let i=0;i<this.cars.length;i++){const c=this.cars[i];c.s=-1;c.m.visible=false;}this._shX=1e9;this._shZ=1e9;this.fresh=1;}
 dispose(){this.g.removeFromParent();for(const b of this.bubs){b.map?.dispose();b.dispose();}for(const p of this.peds)p.m.skeleton?.dispose();this.gullBody.geometry.dispose();this.gullBody.dispose();this.gullWing.geometry.dispose();this.gullWing.dispose();this.m.dispose();this.wm.dispose();this.g.clear();}
 update(dt,t,path,s,v,meP,weights){const o=this._o;const span=path.loop?path.total*.45:path.total-s-40;let tries=0,out=0,drv=0;
  for(let i=0;i<this.peds.length;i++)if(this.peds[i].on)out++;
  for(let i=0;i<this.cars.length;i++)if(this.cars[i].s>=0)drv++;
  for(let i=0;i<this.peds.length;i++){const p=this.peds[i];if(p.on&&(p.s<s-28||p.s>s+300)){p.on=0;out--;}if(!p.on){p.g.visible=false;if(tries++>5&&!this.fresh)continue;const d=this.fresh?-15+this.R()*230:130+this.R()*110;if(d>span)continue;path.at(s+d,o);const lv=crowd(o.x,o.z);if(out>=Math.round(this.peds.length*WALKERS[lv])||o.edge.hw&&loose(o.edge.surf))continue;const es=o.d>0?o.ls:o.edge.len-o.ls;if(o.ls<24||o.edge.len-o.ls<24)continue;const sw=this.walk(o.edge,es);p.s=s+d;p.sd=this.R()<.5?-1:1;p.lat=sw?5.3+this.R()*2.7:8.4+this.R()*1.5;p.sw=sw;p.mode=this.R()<.62?'walk':this.R()<.6?'cheer':'chat';p.v=p.mode==='walk'?(this.R()<.5?-1:1)*(1+this.R()*.6):0;p.f=this.R()*6;p.on=1;out++;p.hold=0;p.bt=this.R()*14;p.g.visible=true;}
   p.s+=p.v*dt;path.at(p.s,o);if((o.ls<22||o.edge.len-o.ls<22)&&p.v)p.v*=-1,p.s+=p.v*dt*3;const x=o.x-o.dz*p.lat*p.sd,z=o.z+o.dx*p.lat*p.sd,y=p.sw?o.y+.13:this.w.h(x,z);if(y<1.5){p.on=0;continue;}const d=p.s-s;p.g.position.set(x,y,z);const face=Math.atan2(meP.x-x,meP.z-z);
   if(p.mode==='walk')p.g.rotation.y=Math.atan2(o.dx*p.v,o.dz*p.v);else if(p.mode==='cheer')p.g.rotation.y=face;else p.g.rotation.y=p.f;p.dt=(p.dt||0)+dt;p.fr=(p.fr||0)+1;
   if(d>-14&&d<90||p.fr%4===0){const ch=p.mode==='cheer',near=d<55&&d>-12;p.pose(ch&&!near?'stand':p.mode,Math.min(p.dt,.2),Math.abs(p.v),p.mode==='walk'&&near?clamp(Math.atan2(Math.sin(face-p.g.rotation.y),Math.cos(face-p.g.rotation.y)),-.9,.9)*.7:0);p.dt=0;}p.g.position.y+=p.up;
   p.bt-=dt;if(p.bt<-4)p.bt=9+this.R()*16;p.bb.visible=p.bt<0&&d<60;}
  this.fresh=0;
  // oncoming cars, on the far side of the road from you
  for(let i=0;i<this.cars.length;i++){const c=this.cars[i];if(c.s>=0){c.s-=c.v*dt;if(c.s<s-45||c.s<2)c.s=-1;}
   if(c.s<0){c.m.visible=false;c.w=(c.w??this.R()*9)-dt;if(c.w>0)continue;c.w=1+this.R()*5;const d=240+this.R()*110;if(d>span)continue;path.at(s+d,o);const b=this.busy(o.edge,0,o.x,o.z),rg=M.regionAt(o.x,o.z);if(c.t==='bus'&&b<.4||c.t==='tractor'&&!/petal|rim|lake|basin|wash|otter/.test(rg)||c.t==='pickup'&&b>.9)continue;if(drv>=Math.max(1,Math.round(this.cars.length*CARS[crowd(o.x,o.z)]))||this.R()>.25+b*.75)continue;if(o.edge.hw)continue;if(o.edge.surf==='trail'||o.edge.surf==='seasonal'||loose(o.edge.surf)&&this.R()<.7)continue;let close=false;for(let j=0;j<this.cars.length;j++){const k=this.cars[j];if(k!==c&&k.s>0&&Math.abs(k.s-s-d)<26){close=true;break;}}if(close)continue;c.s=s+d;drv++;c.v=c.t==='tractor'?5:b>.7?7.5:12;}
   path.at(c.s,o);const L=-2.25;c.m.visible=true;c.m.position.set(o.x-o.dz*L,o.y+.02,o.z+o.dx*L);const yw=Math.atan2(-o.dx,-o.dz);c.y=c.y===undefined?yw:c.y+Math.atan2(Math.sin(yw-c.y),Math.cos(yw-c.y))*Math.min(1,dt*8);c.m.rotation.set(Math.atan(o.grade),c.y,0,'YXZ');}
  if(this._w!==M.W){this._w=M.W;this._ti=M.RK.indexOf('tide');this._shX=1e9;}
  let gw=this._ti>=0&&(weights[this._ti]||0)>.3;
  if(!gw){const dx=meP.x-this._shX,dz=meP.z-this._shZ;if(dx*dx+dz*dz>256){this._shX=meP.x;this._shZ=meP.z;this._shD=M.shore(meP.x,meP.z);}gw=this._shD<230;}
  this.gullBody.visible=this.gullWing.visible=gw;if(!gw)return;
  const by=Math.max(meP.y,3);
  for(let i=0;i<8;i++){const a=t*(.16+i*.013)+i*1.9,r=22+i*7;
   _gp.set(meP.x+Math.cos(a)*r+Math.sin(t*.05+i)*20,by+13+i*1.8+Math.sin(t*.7+i)*2,meP.z+Math.sin(a)*r);
   _gq.setFromEuler(_ge.set(0,-a,.3));_gs.set(1,1,1);_gm.compose(_gp,_gq,_gs);this.gullBody.setMatrixAt(i,_gm);
   const f=Math.sin(t*6+i*2)*(.5+.3*Math.sin(t*.6+i));
   _gq.setFromEuler(_ge.set(0,0,-f));_gs.set(-1,1,1);_wl.compose(_wp,_gq,_gs);_wm.multiplyMatrices(_gm,_wl);this.gullWing.setMatrixAt(i*2,_wm);
   _gq.setFromEuler(_ge.set(0,0,f));_gs.set(1,1,1);_wl.compose(_wp,_gq,_gs);_wm.multiplyMatrices(_gm,_wl);this.gullWing.setMatrixAt(i*2+1,_wm);}
  this.gullBody.instanceMatrix.needsUpdate=true;this.gullWing.instanceMatrix.needsUpdate=true;}
}

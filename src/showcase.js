import * as THREE from 'three';
import {geoOf} from './bikekit.js';

const V=(...p)=>new THREE.Vector3(...p);
const shots=[['reveal',4],['fork',5],['frame',5],['crank',5],['hub',4],['profile',5]];
const covered=[['reveal',6],['profile',7]];
const fade=.35,pull=2.4;
const ease=t=>t*t*(3-2*t);

// Only the Shop borrows the model and reflective floor for the studio.
export function showcase(root,floor,back,key,rim,sun){
 const scene=new THREE.Scene(),warm=key.clone(),cool=rim.clone();
 scene.background=new THREE.Color('#05080a');
 const fill=new THREE.HemisphereLight('#dce6fa','#736c65',.72);
 scene.add(warm,cool,warm.target,cool.target,sun.clone(),fill);
 // Keep exposure and the broad key fixed. Only the edge light travels.
 warm.intensity=70;warm.angle=.46;
 cool.intensity=46;cool.angle=.42;
 const cam=new THREE.PerspectiveCamera(26,1,.025,60);
 const blend=document.createElement('canvas');
 blend.className='s-blend';
 const context=blend.getContext('2d');
 let slot,list,geo,side,index,time,dark=0,exit=null,garage=null;
 function dim(value){
  dark=value;
  root.style.setProperty('--cut',value);
 }
 function start(s,workshop){
  garage=workshop;
  slot=s;list=s.cover?covered:shots;geo=geoOf(s.k);
  side=Math.random()<.5?-1:1;
  index=-1;time=0;exit=null;
  root.classList.add('showcase');
 }
 function reset(){
  if(garage){garage.restore();garage=null;}
  slot=null;exit=null;dim(0);
  blend.remove();blend.width=blend.height=0;
  root.classList.remove('showcase');
 }
 function tick(dt){
  if(!slot)return;
  if(exit){
   exit.time+=dt;
   dim(Math.max(0,dark-dt/fade));
   if(exit.time>=pull-.85)root.classList.remove('showcase');
   if(exit.time>=pull)reset();
   return;
  }
  const duration=list[Math.max(0,index)][1];
  if(time>=duration){
   index=index<0?1:index+1;
   if(index===list.length){index=0;side*=-1;}
   time=0;
  }
  time=Math.min(duration,time+dt);
  // The first pass starts on the live room. Only internal edits go through dark.
  const edge=index<0?duration-time:Math.min(time,duration-time);
  dim(ease(Math.max(0,1-edge/fade)));
 }
 function pose(aspect){
  const [name,duration]=list[index],t=Math.min(1,time/duration),u=t*t*(3-2*t);
  const {FRONT,REAR,HT,HB,BB}=geo;
  const full=name==='profile'||name==='reveal';
  const aim=V(),eye=V(),sign=name==='crank'||(garage&&full)?-1:side;
  const wide=Math.max(garage?1.62:1.32,2.25/aspect)/.462;
  switch(name){
   case 'reveal':
    aim.set(0,.53,.1);
    eye.set(sign*(.73+.14*u),-.085,.72-.2*u).normalize().multiplyScalar(wide*(1.12-.14*u));
    break;
   case 'fork':
    aim.copy(FRONT).lerp(HB,.84*u);
    eye.set(sign*(.95-.18*u),.06+.14*u,.48-.28*u);
    break;
   case 'frame':
    // Follow the paint up the down tube and back across the top tube.
    aim.copy(BB).lerp(HB,.32+.68*(1-(1-u)**2)).lerp(HT,u*u);
    aim.z-=.42*u**3;
    eye.set(sign*.78,.08+.26*u,-.32+.64*u);
    break;
   case 'crank':
    aim.copy(BB);aim.x=-.06;
    eye.set(-.73,.14-.18*u,-.35+.61*u);
    break;
   case 'hub':
    aim.copy(REAR);
    eye.set(sign*(.68+.1*u),.15-.1*u,-.44+.49*u);
    break;
   case 'profile':
    aim.set(0,.54,.09);
    eye.set(sign*wide*(1+.12*u),.34-.18*u,-.68*(1-u));
    break;
  }
  if(!full)eye.multiplyScalar(Math.max(1,.85/aspect));
  else if(garage)aim.y=.4;
  return {aim,eye,name,sign,u};
 }
 function draw(renderer,renderRoom,menu,cp,ct,height){
  const aspect=menu.aspect,out=exit?ease(exit.time/pull):0;
  cam.aspect=aspect;cam.updateProjectionMatrix();
  const focus=(index<0?ease(Math.min(1,time/1.6)):1)*(1-out);
  const progress=ease(time/list[Math.max(0,index)][1]);
  garage?.light(focus,progress);
  if(index<0){
   // Leave the turntable exactly where the player saw it, even mid-rotation.
   const amount=ease(Math.min(1,time/list[0][1]))*(1-out);
   const wide=cp.distanceTo(ct)>2.4;
   const aim=wide?ct.clone().lerp(V(0,height+(garage?.4:.53),.08),amount):ct;
   const distance=wide?Math.max(garage?1.62:1.36,2.24/aspect)/.462:cp.distanceTo(ct)*.82;
   const eye=cp.clone().sub(ct);
   eye.setLength(THREE.MathUtils.lerp(eye.length(),Math.min(distance,eye.length()*.87),amount));
   cam.position.copy(aim).add(eye);cam.lookAt(aim);
   renderRoom(cam);return;
  }
  const {aim,eye,name,sign,u}=pose(aspect),b=slot.bike;
  // Face the open side of the room. Rotate bike and stand together under
  // the cut so the camera never passes behind a wall or through a bench.
  if(garage&&!exit)garage.align(standAngle(name,sign));
  if(exit){
   // Match the room camera in bike coordinates so the two backgrounds can
   // dissolve while the bike keeps the same size and angle in both images.
   const axis=V(0,1,0),local=p=>p.clone().sub(slot.g.position).applyAxisAngle(axis,-slot.g.rotation.y);
   aim.lerp(local(ct),out);
   eye.lerp(local(cp).sub(local(ct)),out);
  }
  cam.position.copy(aim).add(eye);cam.lookAt(aim);
  warm.position.set(sign*3.2,5,1.6);
  cool.position.set(-sign*3.4,4.2,-1.8+1.65*u);
  if(b){
   b.light(1);
   if(!exit&&name==='fork')b.wf.rotation.x=(b.wf_||0)-.32*time;
   if(!exit&&name==='hub')b.wr.rotation.x=b.w-.32*time;
  }
  if(garage){
   const world=p=>p.applyQuaternion(slot.g.quaternion).add(slot.g.position);
   world(cam.position);cam.lookAt(world(aim));
   try{renderRoom(cam);}
   finally{b.pose();b.light(slot.l);}
   return;
  }
  const model=slot.cover||b.g,parent=model.parent,studio=floor.parent,visible=floor.visible;
  const floorLight=floor.material.uniforms.lit,previous=floorLight.value;
  floorLight.value=.63;back.material.uniforms.lit.value=.8;
  scene.add(model,floor,back);floor.visible=back.visible=true;
  try{renderer.render(scene,cam);}
  finally{
   parent.add(model);studio.add(floor,back);floor.visible=back.visible=visible;
   floorLight.value=previous;back.material.uniforms.lit.value=1;
   if(b){b.pose();b.light(slot.l);}
  }
  if(exit&&exit.time>pull-.85){
   const canvas=renderer.domElement;
   if(!blend.isConnected)canvas.after(blend);
   if(blend.width!==canvas.width||blend.height!==canvas.height){
    blend.width=canvas.width;blend.height=canvas.height;
   }
   context.drawImage(canvas,0,0);
   blend.style.opacity=ease((pull-exit.time)/.85);
   const world=p=>p.applyQuaternion(slot.g.quaternion).add(slot.g.position);
   world(cam.position);cam.lookAt(world(aim));
   renderRoom(cam);
  }
 }
 function standAngle(name,sign){
  const base=sign<0?0:-Math.PI;
  return base+sign*({reveal:.67,fork:.36,hub:-.26}[name]||0);
 }
 return {start,tick,draw,reset,get active(){return !!slot;},get opening(){return index<0;},
  wake(aspect,align){
   if(!slot)return false;
   if(!exit){
    exit={time:0};
    if(index>=0){
      const {eye,name,sign}=pose(aspect),b=slot.bike;
     if(name==='fork')b.wf_=(b.wf_||0)-.32*time;
     if(name==='hub')b.w-=.32*time;
     b?.pose();
      align(garage?standAngle(name,sign):Math.atan2(-eye.z,-eye.x));
    }
   }
   return true;
  }};
}

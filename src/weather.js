// Weather that comes and goes: downpours, fog on the river, shooting stars and the odd night of northern lights.
import * as THREE from 'three';import * as M from './map.js';import {puddles,PUD} from './verge.js';import {clamp,lerp} from './util.js';
const _d=new THREE.Vector3(),_n=new THREE.Vector3(),_y=new THREE.Vector3(),_z=new THREE.Vector3();
export class Weather{
 constructor(scene,env,world,toast){this.env=env;this.w=world;this.toast=toast;this.rain=0;this.wet=0;this.fog=0;this.aur=0;this.meteors=[];this._timers=new Set();
  const g=this._mGeo=new THREE.PlaneGeometry(1,1,12,1);g.translate(-.5,0,0);const m=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{a:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float a;varying vec2 v;void main(){float t=pow(v.x,2.4)*(1.-pow(abs(v.y-.5)*2.,1.6));float h=smoothstep(.94,1.,v.x)*(1.-abs(v.y-.5)*2.);gl_FragColor=vec4(vec3(.8,.9,1.)*(t*1.6+h*2.),1.)*a;}'});
  for(let i=0;i<4;i++){const q=new THREE.Mesh(g,m());q.visible=false;q.frustumCulled=false;q.renderOrder=-5;scene.add(q);this.meteors.push({q,t:9,d:1,p:new THREE.Vector3(),v:new THREE.Vector3()});}
  this.mats=[...new Set(world.roads||[])].map(m=>({m,r:m.roughness,c:m.color.clone()}));if(M.W==='hub'&&world.q.post)for(const o of this.mats)puddles(o.m);this.reset();}
 reset(){this.next=480+Math.random()*600;this.left=0;this.rain=this.wet=this.pud=0;this.star=12+Math.random()*25;this.night=null;}
 downpour(s=170){this.left=s;}
 shoot(cam){const f=this.meteors.find(o=>o.t>o.d);if(!f)return;const a=Math.random()*6.283,e=.35+Math.random()*.6,R=5200;f.p.set(Math.sin(a)*Math.cos(e)*R,Math.sin(e)*R,Math.cos(a)*Math.cos(e)*R);f.v.set(Math.cos(a),-.35-Math.random()*.5,-Math.sin(a)).multiplyScalar(Math.random()<.5?1:-1);if(f.v.y>0)f.v.y*=-1;f.v.normalize().multiplyScalar(2600+Math.random()*1500);f.t=0;f.d=.75+Math.random()*.55;f.l=650+Math.random()*650;}
 // riding: rain only builds while you ride. pr: a timed segment is running, so the road rolls as if it were dry
 tick(dt,{on,riding,pos,cam,pr}){const E=this.env,T=E.T;
  if(on&&riding&&M.W==='hub'){if(this.left>0){this.left-=dt;if(this.left<=0){this.next=900+Math.random()*1200;this.toast('The rain is easing off. The roads will dry in a few minutes.');}}else if((this.next-=dt)<=0){this.downpour(150+Math.random()*110);this.toast('Here it comes. Wet roads roll a little harder until they dry.');}}
  const k=on&&this.left>0?1:0;this.rain=clamp(this.rain+Math.sign(k-this.rain)*dt/(k?14:22),0,1);if(this.rain<.004&&!k)this.rain=0;this.wet=this.rain>.25?Math.min(1,this.wet+dt/45):Math.max(0,this.wet-dt/240);
  const m=(this.w.mist??1)*(on&&E.key==='day'?1:on&&E.key==='golden'?.45:0);const fogTgt=m>0?m*clamp(1-Math.abs(M.shore(pos.x,pos.z))/330,0,1)*(1-this.rain):0;this.fog=lerp(this.fog,fogTgt,1-Math.exp(-dt*.35));
  if(this.night!==E.key){this.night=E.key;this.aurOn=E.key==='night'&&Math.random()<.3;}
  this.aur=lerp(this.aur,on&&(this.aurOn||this.forceAur)&&T.night>.9?(1-this.rain)*(.72+.28*Math.sin(performance.now()*.00011)):0,1-Math.exp(-dt*.4));
  if(on&&T.night>.9&&this.rain<.3){this.star-=dt;if(this.star<=0){this.shoot();if(Math.random()<.22){for(const ms of[500,1300]){const id=setTimeout(()=>{this._timers.delete(id);this.shoot();},ms);this._timers.add(id);}}this.star=16+Math.random()*34;}}
  for(const o of this.meteors){o.t+=dt;const v=o.t<o.d;o.q.visible=v;if(!v)continue;const u=o.t/o.d,p=o.q.position.copy(o.p).addScaledVector(o.v,o.t).add(cam);_d.copy(o.v).normalize();_n.copy(o.p).normalize();_y.crossVectors(_n,_d).normalize();_z.crossVectors(_d,_y);o.q.matrixAutoUpdate=false;o.q.matrix.makeBasis(_d.multiplyScalar(o.l*Math.min(1,u*3)+1),_y.multiplyScalar(15),_z).setPosition(p);o.q.matrixWorldNeedsUpdate=true;o.q.material.uniforms.a.value=Math.sin(Math.PI*Math.min(1,u*1.02))*.95;}
  E.wx.rain=this.rain;E.wx.fog=this.fog;E.skyU.wet.value=Math.max(this.rain,E.wx.gale||0);E.skyU.aur.value=this.aur;
  // puddles take a minute to fill and five to dry
  this.pud=clamp(this.pud+(this.rain>.3?dt/60:-dt/300),0,1);PUD.value=this.pud;
  if(this.wet!==this.pw){this.pw=this.wet;for(const o of this.mats){o.m.roughness=lerp(o.r,.34,this.wet);o.m.color.copy(o.c).multiplyScalar(1-.34*this.wet);}}
  return pr?0:this.wet*.0011;}
 dispose(){for(const id of this._timers)clearTimeout(id);this._timers.clear();this._mGeo?.dispose();this._mGeo=null;for(const o of this.meteors){o.q.removeFromParent();o.q.material.dispose();}this.meteors.length=0;this.mats.length=0;}
}

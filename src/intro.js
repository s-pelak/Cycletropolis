// The opening film. First the bicycle, very seriously. Then somebody has to ride it.
// Nothing here is a video: it is the game's own bikes, riders and roads, moved by the clock of the music (assets/sound/intro.ogg, from tools/sound/intro-score.py).
// A is the game: see film() in main.js for what it hands over.
import * as THREE from 'three';import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import * as G from './garage.js';import {Rider,DEF} from './rider.js';import {partsMat} from './paint.js';import {logoURL} from './logos.js';import {Cloth} from './cloth.js';import {COVER} from './covers.js';import {tuned} from './parts.js';import {mat} from './env.js';import {maverick,uni} from './traileggs.js';
import LOGO from '../assets/logo/logo-on-dark.svg';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ez=k=>{k=cl(k);return k*k*(3-2*k);};
export const BAR=240/112,END=35; // seconds in a bar of the score, and how many bars there are
const DREAM='ytho',WHEELS='foursure',CHAIR='lawnchair';
const GARY={...DEF,fc:1,skin:'#e6b08a',hair:'#c9c4bd',style:'short',jersey:'#8db548',accent:'#e35d9a',pattern:'dots',shorts:'#5a3150',helmet:'#f4b740',bike:'#e35d9a',socks:'#fff3df',tache:1,build:'strong',fid:DREAM,pt:0,own:0,wid:WHEELS,fit:{}};
/* ---- the studio ---- */
function makeStudio(R){
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,1.78,.03,60);scene.background=new THREE.Color('#05080a');
const ENV=(()=>{const s=new THREE.Scene();s.background=new THREE.Color(.012,.016,.02);const bx=(w,h,d,x,y,z,k,c='#ffffff')=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k)}));m.position.set(x,y,z);s.add(m);};
 bx(1.3,.1,13,-3.4,5.6,0,15,'#fff6e8');bx(.5,.1,13,.4,6.4,0,10,'#fff6e8');bx(1.1,.1,13,4.2,5.2,0,9,'#e4f1ff');bx(.1,1.1,6,-9,1.7,-5.5,3.2,'#ffe3c4');bx(.1,2.6,1.1,-7,2.2,6.5,7,'#dff0ff');bx(6,1.4,.1,0,2.4,10,2.6,'#dff0ff');bx(30,.1,30,0,-2.4,0,.035);return new THREE.PMREMGenerator(R).fromScene(s,.012).texture;})();
scene.environment=ENV;
const sun=new THREE.DirectionalLight('#fff4e4',.75);sun.position.set(-3,4,2);scene.add(sun);
const spot=(x,y,z,i,c)=>{const l=new THREE.SpotLight(c,i,14,.34,.7,1.6);l.position.set(x,y,z);l.target.position.set(0,.6,0);scene.add(l,l.target);return l;},key=spot(-3.2,5,1.6,70,'#fff1dc'),rim=spot(3.4,4.2,-1.8,60,'#cfe6ff');key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.01;key.shadow.radius=5;
const lampM=new THREE.MeshBasicMaterial({color:'#fff3df',toneMapped:false}),lamp=new THREE.Mesh(new THREE.BoxGeometry(.05,.035,1),lampM);lamp.position.set(6,1.62,0);scene.add(lamp);
const backM=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{lit:{value:1}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float lit;varying vec3 p;void main(){float y=p.y+4.5;float a=exp(-y*1.05)*(.35+.65*smoothstep(-.5,1.,p.x/13.));vec3 c=mix(vec3(.012,.014,.017),vec3(.12,.125,.135),a)*lit;float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);gl_FragColor=vec4(c+(d-.5)/160.,1.);}'});
{const o=new THREE.Mesh(new THREE.CylinderGeometry(13,13,9,64,1,true),backM);o.position.y=4.5;scene.add(o);}
const floor=new Reflector(new THREE.CircleGeometry(13,64),{textureWidth:1280,textureHeight:720,clipBias:.002,multisample:4,shader:{name:'floor',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},lit:{value:1}},vertexShader:'uniform mat4 textureMatrix;varying vec4 vU;varying vec3 vP;void main(){vU=textureMatrix*vec4(position,1.);vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform float lit;varying vec4 vU;varying vec3 vP;void main(){vec2 u=vU.xy/vU.w;vec3 e=normalize(cameraPosition-vP);float fr=pow(1.-max(e.y,0.),3.),r=length(vP.xz);vec3 s=vec3(0.);float w=0.;for(int i=-3;i<=3;i++)for(int j=-1;j<=1;j++){float k=exp(-float(i*i)*.16-float(j*j)*.5);s+=texture2D(tDiffuse,u+vec2(float(j)*.0014,float(i)*.0026)).rgb*k;w+=k;}s/=w;
 vec3 base=(vec3(.010,.012,.014)+vec3(.105,.098,.088)*exp(-r*r*.55))*lit;float ring=smoothstep(.010,.003,abs(r-1.3));vec3 c=base+s*mix(.16,.62,fr);c+=vec3(1.,.93,.82)*ring*.4*lit;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}});floor.rotation.x=-Math.PI/2;scene.add(floor);
const shT=(()=>{const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');x.filter='blur(13px)';x.fillStyle='rgba(0,0,0,.85)';x.beginPath();x.ellipse(64,128,15,88,0,0,7);x.fill();x.filter='blur(4px)';for(const y of[62,195]){x.beginPath();x.ellipse(64,y,5,20,0,0,7);x.fill();}return new THREE.CanvasTexture(c);})();
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.15,2.35),new THREE.MeshBasicMaterial({map:shT,transparent:true,depthWrite:false,toneMapped:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.003,.08);
const copy=m=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;return c;};
// a blade of light that travels along the bike. x is where it is, from the back wheel (-1.2) to the front (1.2), w how bright
const GL={x:{value:-9},w:{value:0}},gleam=m=>{const f=m.onBeforeCompile,k=m.customProgramCacheKey();m.onBeforeCompile=function(x,r){f?.call(this,x,r);x.uniforms.gX=GL.x;x.uniforms.gW=GL.w;x.vertexShader='varying vec3 vGl;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvGl=(modelMatrix*vec4(position,1.)).xyz;');
 x.fragmentShader='varying vec3 vGl;uniform float gX,gW;\n'+x.fragmentShader.replace('#include <opaque_fragment>','{float gd=vGl.z+vGl.y*.42-gX,gn=saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=vec3(1.,.95,.87)*gW*(exp(-gd*gd*700.)*(.3+1.5*pow(1.-gn,1.6))+exp(-gd*gd*60.)*.3*pow(1.-gn,1.2))*(.35+diffuseColor.rgb);}\n#include <opaque_fragment>');};m.customProgramCacheKey=()=>k+'gleam';return m;};
// and the little stars it strikes on the shiny parts
const starT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');for(const [a,l,w] of[[0,62,3.2],[Math.PI/2,62,3.2],[Math.PI/4,26,2],[-Math.PI/4,26,2]]){x.save();x.translate(64,64);x.rotate(a);const g=x.createLinearGradient(-l,0,l,0);g.addColorStop(0,'rgba(255,246,228,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,246,228,0)');x.fillStyle=g;x.beginPath();x.moveTo(-l,0);x.lineTo(0,-w);x.lineTo(l,0);x.lineTo(0,w);x.fill();x.restore();}const g=x.createRadialGradient(64,64,0,64,64,22);g.addColorStop(0,'rgba(255,250,238,.9)');g.addColorStop(1,'rgba(255,240,214,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
const stars=[0,1,2,3].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:starT,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true,toneMapped:false}));s.visible=false;return s;}),wp=new THREE.Vector3();
// k runs from 0 to 1 as the light crosses. at: spots on the bike that catch it, a: size of the stars
const shine=(k,at=[],a=.3,w=1.6)=>{const on=k>0&&k<1;GL.x.value=mix(-1.1,1.55,k);GL.w.value=on?w*Math.min(1,k*6,(1-k)*6):0;stars.forEach((s,i)=>{const p=at[i];s.visible=false;if(!p||!on)return;root.updateMatrixWorld();wp.set(...p).applyMatrix4(root.matrixWorld);const d=(GL.x.value-(wp.z+wp.y*.42))/.34;if(d<0||d>1)return;const q=Math.sin(Math.PI*Math.sqrt(d));s.visible=true;s.position.set(...p);s.scale.setScalar(a*q);s.material.rotation=d*.5;});};
// the lamps slide across the paint
const roll=a=>{for(const [m] of bike?.ms||[])m.envMapRotation?.set(0,0,a);};
class Bike extends Rider{body(){this.W={};this.pose();}
 pose(){const f=this.phase;this.wr.rotation.x=this.w;this.wf.rotation.x=this.w;this.ck.rotation.x=f;for(const s of[1,-1]){const a=f+(s>0?0:Math.PI),o=this.pd[s>0?1:0];o.position.set(s*.108,.285-Math.cos(a)*.17,-.02-Math.sin(a)*.17);o.rotation.x=0;}}
 dress(){const old=this.fp.material,P=partsMat(),seen=new Map();this.ms=[];this.g.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!seen.has(m)){const c=m===old?P:copy(m);if('envMap'in c&&!m.isMeshBasicMaterial){c.envMap=ENV;if(!m.map)gleam(c);}seen.set(m,c);this.ms.push([c,m===old?1.15:Math.min(1.5,m.envMapIntensity??1)]);}o.material=seen.get(m);});return this;}
 light(l){for(const [m,k] of this.ms)if('envMapIntensity'in m)m.envMapIntensity=k*l;}}
const root=new THREE.Group();scene.add(root);let bike,gary,sheet,sheetM;const cloth={},kept={};
const bikeOf=(k,w)=>kept[k]??=(()=>{const b=new Bike({fid:k,pt:0,own:0,wid:w,bike:'#fff'},{}).dress();b.phase=1.05;b.pose();return b;})();
const drape=kind=>cloth[kind]??=(()=>{const c=new Cloth(kind).settle();return c;})();
// how lit the room is, from black to full
const lit=(l,b=l)=>{key.intensity=70*l;rim.intensity=60*l;sun.intensity=.75*l;scene.environmentIntensity=l;floor.material.uniforms.lit.value=l;backM.uniforms.lit.value=l;bike?.light(b);if(sheetM)sheetM.envMapIntensity=.7*l;};
const eye=(p,t,fov,roll=0)=>{cam.position.set(...p);cam.up.set(0,1,0);cam.lookAt(...t);cam.rotateZ(roll);cam.fov=fit(fov);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};
const clear=()=>{root.clear();root.rotation.y=0;root.add(shadow,...stars);shine(0);sheet=sheetM=bike=gary=null;lamp.visible=false;shadow.scale.set(1,1,1);};
const cover=(kind,tier)=>{const c=drape(kind),w=new Cloth(kind);w.p.set(c.p);w.q.set(c.p);sheetM=COVER[tier][1]();sheetM.envMap=ENV;sheet=new THREE.Mesh(w.geo(),sheetM);sheet.castShadow=sheet.receiveShadow=true;sheet.frustumCulled=false;root.add(sheet);sheet.userData={w,acc:0,on:0};shadow.scale.set(1.5,1.12,1);};
// the sheet comes off from the moment it is grabbed. Frames must run in order
const pull=(dt)=>{const q=sheet.userData;if(!q.on){q.on=1;q.w.grab();}q.acc=Math.min(1.5,q.acc+dt);while(q.acc>=1/60){q.acc-=1/60;q.w.pull();}q.w.write(sheet.geometry);};
const macro=(o)=>({len:1,set(){bike=bikeOf(DREAM,WHEELS);root.add(bike.g);},...o});
// back axle, cranks, head badge, front axle
const SPOTS=[[-.07,.34,-.43],[-.09,.285,-.02],[-.03,.86,.41],[-.06,.34,.6]];
const SHOTS={
 // one light comes on
 dark:{len:2,set(){cover('drop','dream');lamp.visible=true;},at(t,k){const on=t<1.05?0:t<1.12?.5:t<1.2?.08:mix(.25,1,ez((t-1.2)/1.6));lamp.scale.z=5.4;lampM.color.set('#fff3df').multiplyScalar(.02+.98*Math.min(1,on*1.6));lit(on*.62);root.rotation.y=-.3;eye([mix(-6.6,-6.1,k),.9,.25],[0,.58,0],22);}},
 chain:macro({at(t,k){bike.phase=1.05+k*.75;bike.w=k*1.6;bike.pose();lit(.8);roll(mix(-.5,.4,k));shine(k*1.25-.15,[[-.062,.27,-.02]],.09,1.5);eye([-.62-.05*k,.36+.07*k,-.16+k*.12],[0,.3,-.09+k*.06],24,.05);}}),
 wheel:macro({at(t,k){bike.w=k*2.6;bike.pose();lit(.8);roll(mix(-.5,.4,k));shine(k*1.5-.35,[[-.06,.34,.61]],.12,1.5);eye([-.5,.5-.06*k,1.25-.2*k],[0,.36,.52],26,-.06);}}),
 badge:macro({at(t,k){lit(.3+.6*ez(k*1.3));roll(mix(-.7,.5,k));shine(k*1.6-.45,[[0,.79,.45]],.14,1.8);eye([-.42+.3*k,.86,1.5],[0,.74,.42],20);}}),
 bolt:macro({at(t,k){lit(.8);roll(mix(-.6,.5,k));shine(k*1.5-.3,[[-.012,.915,.545]],.12,1.5);eye([-.62,1.24-.05*k,-.02+k*.18],[0,.89,.36+k*.05],25,.04);}}),
 // the velvet comes off
 reveal:{len:3,seq:1,set(){bike=bikeOf(DREAM,WHEELS);root.add(bike.g);cover('drop','dream');lamp.visible=true;lamp.scale.z=5.4;},at(t,k,dt){const go=.7;if(t>=go&&sheet.visible)pull(dt);if(t>go+1.25)sheet.visible=false;const s=ez((t-go)/1);shadow.scale.x=mix(1.5,1,s);const l=mix(.5,1,ez((t-go-.15)/.9));lampM.color.set('#fff3df').multiplyScalar(l);lit(l);const u=ez((t-.5)/5.6);root.rotation.y=mix(-.3,-.86,u);roll(mix(-1.1,.5,ez((t-1.2)/4.6)));shine((t-2.05)/1.5,SPOTS,.42,2.2);eye([mix(-5.8,-4.1,u),mix(.9,.55,u),.25],[0,mix(.6,.42,u),mix(0,-.04,u)],mix(23,22,u));}},
 // and then there is this
 gary:{len:2,set(){gary=new Rider(GARY,{});gary.near(true,true);gary.setMood(1);root.add(gary.g);gary.g.traverse(o=>{if(o.isMesh){o.castShadow=true;}});},at(t,k,dt){gary.phase=1.05;gary.look_=mix(.55,-.42,ez((t-1.5)/1.1));gary.update(0,0,0,0,0,0);lit(mix(.25,.95,ez(t/1.2)));root.rotation.y=-.75;eye([mix(-3.4,-2.75,ez(k)),mix(1.42,1.46,k),mix(1.4,1.05,k)],[-.05,mix(1.3,1.37,k),.12],mix(24,21,k));}},
 // one more thing
 chair:{len:3,seq:1,set(){bike=bikeOf(CHAIR,'aged');root.add(bike.g);cover('drop','dream');lamp.visible=true;lamp.scale.z=5.4;},at(t,k,dt){const go=1.0;if(t>=go&&sheet.visible)pull(dt);if(t>go+1.25)sheet.visible=false;const l=mix(.5,1,ez((t-go-.15)/.9));lampM.color.set('#fff3df').multiplyScalar(l);lit(l);shadow.scale.x=mix(1.5,1,ez(t-go));const u=ez((t-.5)/5.6);root.rotation.y=mix(-.3,-.7,u);roll(mix(-1.1,.5,ez((t-1.4)/4)));shine((t-2.3)/1.4,SPOTS,.42,2.2);eye([mix(-5.8,-4.6,u),mix(.9,.65,u),.25],[0,mix(.6,.5,u),mix(0,-.06,u)],mix(23,21,u));}}};
return{scene,cam,SHOTS,open(n){clear();SHOTS[n].set();}};}
// keep the picture as wide as it was framed when the window is narrow
const fit=f=>{const a=innerWidth/innerHeight;return a>=1.6?f:Math.min(100,2*Math.atan(Math.tan(f*Math.PI/360)*Math.min(2.4,1.6/a))*180/Math.PI);};
/* ---- the ride ---- */
function makeRide(A){const {M,Path,camera,me}=A,q={},F={};let path,dt=1/30;const at=(s,o=q)=>path.at(cl(s,.5,path.total-1),o),W=()=>A.world(),extra=new THREE.Group();A.scene.add(extra);
 const mm=mat({side:THREE.DoubleSide}),mesh=(g,p)=>{const m=new THREE.Mesh(g,mm);m.castShadow=true;p.add(m);return m;};
 // two locals from Trailville, over for the day
 const kid=(()=>{const g=new THREE.Group(),a=new THREE.Group(),P=maverick();g.add(a);mesh(P.bike,a);mesh(P.kid,a);g.userData.a=a;extra.add(g);return g;})();
 const jug=(()=>{const g=new THREE.Group(),P=uni(),wh=mesh(P.w,g),b=new THREE.Group();wh.position.y=.38;g.add(b);mesh(P.b,b);const L=[-1,1].map(s=>{const m=mesh(P.l,b);m.position.set(s*.1,1.04,.02);return m;}),H=[-1,1].map(s=>{const m=mesh(P.a,b);m.scale.x=s;m.position.set(s*.22,1.66,0);return m;}),O=[0,1,2,3,4].map(i=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),new THREE.MeshStandardMaterial({color:['#e8604c','#f4b740','#2f8a8a','#8db548','#4f7fd1'][i],roughness:.6}));b.add(m);return m;});g.userData={wh,b,L,H,O};extra.add(g);return g;})();
 // put anything on the road: s along it, lat across it (positive is the right-hand side), y above it
 const put=(g,s,lat,y=0)=>{at(s);g.visible=true;g.position.set(q.x-q.dz*lat,q.y+y,q.z+q.dx*lat);g.rotation.set(-Math.atan(q.grade),Math.atan2(q.dx,q.dz),0,'YXZ');};
 const ride=(r,s,lat,v,cad,o={})=>{put(r.g,s,lat);r.g.rotation.x=0;r.near(true,true);if(o.mood!==undefined)r.setMood(o.mood);r.ftp=230;r.update(dt,v,cad,o.lean||0,o.w??200,q.grade);r.lean.rotation.x=-Math.atan(q.grade);};
 // the camera, beside a point on the road: f forward, l across, u up; then where it looks, the same way
 const a_=V(0,0,0),b_=V(0,0,0),look=(s,f,l,u,s2,f2,l2,u2,fov=40,roll=0)=>{at(s);a_.set(q.x+q.dx*f-q.dz*l,q.y+u+f*q.grade,q.z+q.dz*f+q.dx*l);at(s2);b_.set(q.x+q.dx*f2-q.dz*l2,q.y+u2+f2*q.grade,q.z+q.dz*f2+q.dx*l2);a_.y=Math.max(a_.y,W().h(a_.x,a_.z)+.12);camera.position.copy(a_);camera.up.set(0,1,0);camera.lookAt(b_);camera.rotateZ(roll);camera.near=.12;camera.fov=fit(fov);camera.updateProjectionMatrix();};
 const egg=k=>{const g=A.eggs().L.find(o=>o.k===k).g;g.visible=true;return g;},gary=(s,lat,v,cad,o)=>ride(me,s,lat,v,cad,{mood:2,...o});
 const pack=(s,n,v,t)=>A.bots.filter(b=>!b.sp).slice(0,n).forEach((b,i)=>ride(b.r,s-(i>>1)*2.1-(i%2)*.7+Math.sin(t*.7+i)*.18,(i%2?.95:-.95)+Math.sin(t*.5+i*2)*.14,v,88+i%5*3,{w:260,mood:i%3?1:0}));
 const SHOTS={
  // off the line, leading the race. It will not last
  start:{len:2,route:'front-street-crit',s:34.5,v:11,at(t,k,s){gary(s,.1,11,96,{w:520});pack(s-3.4,14,11,t);look(s,mix(5.2,3.4,ez(k)),mix(1.9,1,k),mix(.42,.75,k),s,-1.2,-.1,1.02,mix(38,34,k));}},
  side:{len:1,route:'front-street-crit',s:115,v:12,at(t,k,s){gary(s,.1,12,102,{w:560});pack(s-2.6,14,12,t);look(this.s+15,0,-4.6,.6,s,-.6-k*1.5,0,.95,34,-.03);}},
  trio:{len:1,edge:['b0',1],f:.4,v:9,at(t,k,s){gary(s,.9,9,76,{w:300});A.soc.trio.forEach((b,i)=>ride(b.r,s-3.4+k*12-i*2.5,-.75,14,100+i*3,{w:300}));look(s,5.8,-2.5,.6,s,.2,-.15,1.05,42,.02);}},
  // she is eighty, and she has a baguette
  brenda:{len:2,edge:['m2',1],f:.35,v:4.2,at(t,k,s){gary(s,.55,4.2,58,{w:330});ride(A.soc.brenda.r,s-4.5+k*8,-1,8,60,{w:60});look(s,4.3,-.6,1.15,s,mix(-1,-.2,k),-.35,1.12,mix(36,40,k));}},
  cows:{len:2,edge:['p2b',1],f:.3,v:7,at(t,k,s){gary(s,.7,7,80,{w:300});const g=egg('cows');g.children.forEach((m,i)=>{const h=Math.max(0,Math.sin(t*10+i*1.7));put(m,s-6.5+k*9+[3.6,3.2,.4,0,-3][i],[-1.2,-2.8,-1.25,-2.9,-2][i],h*.24);m.rotation.x-=h*.1;});look(s,6.4,-.1,1.25,s,-1,-.9,1.05,mix(41,37,k));}},
  unicycle:{len:1,edge:['m1',1],f:.4,v:4,at(t,k,s){gary(s,.75,4,55,{w:330});put(jug,s-1.6+k*3,-.75);const {wh,b,L,H,O}=jug.userData,f=5*t/.38;wh.rotation.x=f;b.rotation.set(.06,Math.sin(f)*.08,Math.sin(t*1.7)*.06);L.forEach((m,i)=>m.rotation.x=-.35-.35*Math.sin(f+i*Math.PI));H.forEach((m,i)=>m.rotation.x=.25*Math.sin(t*6+i*Math.PI));O.forEach((m,i)=>{const u=(t*.62+i/5)%1;m.position.set(mix(-.3,.3,u)*(i%2?1:-1),1.62+5.4*u*(1-u),.42);});look(s,4.6,-.1,1.35,s,0,-.05,1.5,43);}},
  pigeon:{len:1,edge:['fb',1],f:.4,v:1.6,at(t,k,s){gary(s,1.6,1.6,30,{w:120});const g=egg('pigeon');put(g,s+.2+k*1.9,3,.05+Math.abs(Math.sin(t*9))*.06);g.scale.setScalar(1.5);g.rotation.z=Math.sin(t*18)*.06;look(s,4.2,3.7,.5,s,0,2.3,.82,40);}},
  dale:{len:1,edge:['p2b',1],f:.62,v:6.1,at(t,k,s){gary(s,1,6.1,70,{w:310});const D=A.folk.dale.r;put(D.g,s-2.5+k*5.2,-1.7);D.update(dt,7);look(s,7,2.6,1.05,s,-.6,-.5,1.45,44);}},
  // off the hay, over Gary, no pedals
  maverick:{len:2,edge:['p2b',1],f:.7,v:3,at(t,k,s){gary(s,.75,3,40,{w:310,mood:1});const D=A.folk.dale.r;put(D.g,s+2.9+k*.5,-1.8);D.update(dt,3);const u=cl((k-.2)/.6),r=ez(u*1.05)*Math.PI*2,a=kid.userData.a,on=k<.2;put(kid,s-1.1+(on?k*1.2:.24+u*3.4),on?-1.8:mix(-1.8,2.3,u),on?2.1:mix(2.1,0,u)+1.5*4*u*(1-u));if(u<1)kid.rotation.y-=.45*Math.sin(Math.PI*u);a.rotation.set(-r,0,0);a.position.set(0,.6-.6*Math.cos(r),.6*Math.sin(r));if(k>.8)kid.position.addScaledVector(V(q.dx,0,q.dz),(k-.8)*8);look(s,6.6,.9,.75,s,0,.1,mix(1.75,1.5,ez(k*1.3-.3)),52);}},
  // something in the lake, with good safety habits
  serpent:{len:1,v:8,init(){const S=A.eggs().ser;this.p=S[1]||S[0];let b=1e9;for(const id of['l1','l2','l8','l3x','g2']){const e=M.EMAP[id];if(!e)continue;for(let i=10;i<e.n-14;i+=2){const d=Math.hypot(this.p.x-e.X[i],this.p.z-e.Z[i]);if(d<b){b=d;this.edge=[id,1];this.i=i/e.n;}}}path=new Path([this.edge],false);const s=this.i*path.total;at(s);this.l=(this.p.x-q.x)*-q.dz+(this.p.z-q.z)*q.dx;this.s=Math.max(2,s-8);},at(t,k,s){const g=egg('serpent'),sd=Math.sign(this.l),P=this.p,c=this.s+9;gary(s,-sd*.3,8,84,{w:260});at(c);g.position.set(P.x,mix(-13,.8,ez(k*2.2)),P.z);g.rotation.set(0,Math.atan2(q.x-P.x,q.z-P.z)+.3*(1-k),0);g.children.forEach((m,i)=>{if(i)m.position.y=-.9+Math.sin(k*4-i*1.1)*.7;});const dy=2-q.y;g.scale.setScalar(1.8);look(c,0,-sd*13,4.4,c,mix(-2.5,-1,k),this.l,dy-2,mix(16,13.5,k));}},
  // the line, at last. Everybody else is home. The snail is not
  finish:{len:2,route:'front-street-crit',s:26.3,v:4.4,golden:1,at(t,k,s){gary(s,-.7,4.4,96,{w:900});const g=egg('snail').children[0],L=41.4;put(g,L+mix(-5.4,4.7,k),1.15,Math.abs(Math.sin(t*26))*.05);g.scale.set(.95,.95,1.06);g.rotation.x-=.1;look(L+mix(6.8,6.4,k),0,mix(-.4,.3,k),mix(.5,.62,k),L-3,0,.25,mix(1.9,1.35,ez(k)),50);}}};
 F.SHOTS=SHOTS;
 F.open=n=>{const S=SHOTS[n];S.init?.();const r=S.route&&M.ROUTES.find(r=>r.id===S.route);path=r?new Path(r.legs,true):new Path([S.edge],false);if(S.f)S.s=path.total*S.f;A.light(S.golden?'golden':'day');for(const b of A.bots)b.r.g.visible=false;extra.children.forEach(o=>o.visible=false);A.eggs().g.children.forEach(o=>o.visible=false);A.cut(path,S.s,S.v);};
 F.at=(n,t,d)=>{dt=d;const S=SHOTS[n],s=S.s+S.v*t;S.at(t,t/(S.len*BAR),s);A.road(d,s,S.v);};
 F.free=()=>{extra.removeFromParent();for(const b of A.bots)b.r.g.visible=false;};
 return F;}
/* ---- the running order and the words, in bars ---- */
const CUT=[['s','dark'],['s','chain'],['s','wheel'],['s','badge'],['s','bolt'],['s','reveal'],['s','gary'],['','black',1],['r','start'],['r','side'],['r','trio'],['r','brenda'],['r','cows'],['r','unicycle'],['r','pigeon'],['r','dale'],['r','maverick'],['r','serpent'],['r','finish'],['','name',3],['s','chair'],['','out',1]];
const now=(n,sub,p)=>`<div class="fc-now"><h2>${n}</h2><p>${sub}</p></div><div class="fc-pos"><small>Position</small><b>${p}</b><span>of 60</span></div>`;
const spec=(k,w,L)=>{const f=G.FRAMES[k],b=tuned(k,w),mi=L.mi,v=(mi?25*1.609344:40)/3.6,rows=[['Air drag',`at ${mi?'25 mph':'40 km/h'}`,`${Math.round(.6*b.cda*v**3)} W`],['Weight','with these wheels',mi?`${(b.kg*2.20462).toFixed(1)} lb`:`${b.kg.toFixed(1)} kg`],['Pavement',`at ${mi?'25 mph':'40 km/h'}`,`${Math.round(b.crr.road*(75+b.kg)*9.81*v)} W`]];
 return`<div class="fc-bike"><img src="${logoURL(f.b,'#f6f1e6')}" alt="${G.BRANDS[f.b].name}"><h2>${f.n}</h2><p>${G.priceOf(k).toLocaleString('en-US')} Spare Change</p></div><dl class="fc-spec">${rows.map(r=>`<div><dt>${r[0]} <small>${r[1]}</small></dt><dd>${r[2]}</dd></div>`).join('')}</dl>`;};
const line=t=>`<p class="fc-line">${t}</p>`,words=L=>[
 [.75,1.9,line('For two hundred years, people have chased<br>the perfect bicycle.')],[2.08,2.94,line('Every tooth measured.')],[3.06,3.94,line('Every spoke counted.')],[4.06,4.94,line('Every gram justified.')],[5.06,5.94,line('Every bolt spoken to.')],
 [7.15,8.94,spec(DREAM,WHEELS,L)],[9.35,10,line('Then somebody has to ride it.')],[10.1,10.94,line('This is Gary.')],[11.1,11.72,line('Every watt matters.')],
 [12.1,14.96,now('Gary','Leading, briefly',1)],[15.08,15.96,now('The Three Stravatiers','One for all, all past Gary',4)],[16.1,17.96,now('Brenda, 80','Fully electric. One baguette.',5)],[18.1,19.96,now('Chamois Butte herd','Two abreast, where legal',10)],[20.08,20.96,now('The Juggling Unicyclist','One wheel. No hands.',11)],[21.08,21.96,now('The bridge commuter','On foot',12)],[22.08,22.96,now('Dale',L.mi?'Fifteen miles an hour. Always.':'Twenty-five kilometers an hour. Always.',13)],[23.1,24.96,now('Maverick, 4','No pedals',14)],[25.08,25.96,now('Unidentified','Helmet: yes',14)],[26.1,27.05,now('Gary','Final sprint',59)],[27.05,27.98,now('The snail','A new course record',60)],
 [28.25,30.8,`<div class="fc-name">${LOGO}<p>The real pedaling simulator</p></div>`],[32.05,33.9,`<div class="fc-also">Also available</div>`+spec(CHAIR,'aged',L)]];
const CSS=`body.filming>*:not(#gl):not(#film):not(#load):not(#fade){display:none!important}#film{position:fixed;inset:0;z-index:40;color:#fff;font-family:var(--ui);user-select:none;-webkit-user-select:none}#film.gate,#film .fc-blk{background:#05080a}#film .fc-blk{position:absolute;inset:0;opacity:0}#film .fc-sh{position:absolute;inset:auto 0 0;height:46%;background:linear-gradient(transparent,rgba(5,8,10,.62));opacity:0}#film .fc-w{position:absolute;inset:0;opacity:0}
#film h2{font-family:var(--dis);font-weight:700;font-size:clamp(38px,5.4vw,84px);line-height:.95;text-wrap:balance}#film .fc-line{text-wrap:balance;position:absolute;left:6vw;right:6vw;bottom:8vh;text-align:center;font-weight:500;font-size:clamp(20px,2.2vw,34px);line-height:1.35;text-shadow:0 0 24px rgba(0,0,0,.8)}
#film .fc-now,#film .fc-bike{position:absolute;left:max(5vw,24px);bottom:max(8vh,40px);max-width:62vw}#film .fc-now{text-shadow:0 1px 18px rgba(5,8,10,.55)}#film .fc-now p,#film .fc-bike p{font-weight:600;font-size:clamp(17px,1.7vw,26px);margin-top:.5em}#film .fc-bike p{color:#f4b740}#film .fc-bike img{height:clamp(24px,2.6vw,40px);margin-bottom:14px;display:block}
#film .fc-pos{position:absolute;right:max(5vw,24px);bottom:max(8vh,40px);text-align:right;font-variant-numeric:tabular-nums;text-shadow:0 1px 18px rgba(5,8,10,.55);line-height:1}#film .fc-pos small{display:block;font-weight:600;font-size:clamp(14px,1.2vw,18px);margin-bottom:.4em}#film .fc-pos b{font-family:var(--dis);font-size:clamp(46px,6.4vw,100px)}#film .fc-pos span{font-weight:600;font-size:clamp(15px,1.4vw,22px);margin-left:.4em}
#film .fc-spec{position:absolute;right:max(5vw,24px);bottom:max(8vh,40px);width:min(300px,38vw);margin:0}#film .fc-spec div{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:9px 0;border-top:1px solid rgba(255,255,255,.26)}#film dt{font-weight:600;font-size:clamp(15px,1.25vw,19px)}#film dt small{font-size:.82em;font-weight:500;color:#c3c8cb}#film dd{margin:0;font-family:var(--dis);font-weight:700;font-size:clamp(21px,1.9vw,29px);white-space:nowrap}
#film .fc-also{position:absolute;left:0;right:0;top:9vh;text-align:center;font-weight:500;font-size:clamp(20px,2.2vw,34px)}#film .fc-name{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(16px,2.6vw,38px)}#film .fc-name svg{width:min(780px,78vw);height:auto}#film .fc-name p{font-weight:500;font-size:clamp(18px,2vw,31px)}
#film .fc-skip{position:absolute;right:max(3vw,16px);top:max(3vh,16px);min-width:64px;min-height:44px;color:#fff;font:600 17px var(--ui);background:none;border:0;opacity:.8;text-shadow:0 1px 10px rgba(5,8,10,.7);cursor:pointer}#film .fc-skip:hover,#film .fc-skip:focus-visible{opacity:1;text-decoration:underline;text-underline-offset:5px}#film .fc-go{position:absolute;inset:0;width:100%;background:none;border:0;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;font:600 20px var(--ui);cursor:pointer}#film .fc-go svg{width:min(560px,72vw);height:auto}#film [hidden]{display:none!important}
@media(max-height:480px) and (orientation:landscape){#film .fc-spec{width:min(300px,24vw)}#film .fc-spec small{display:none}#film .fc-bike h2{font-size:32px}}
@media(max-width:720px) and (orientation:portrait){#film .fc-now,#film .fc-bike{max-width:none;right:24px;bottom:max(17vh,130px)}#film .fc-pos{left:24px;right:auto;text-align:left;bottom:max(6vh,36px);display:flex;align-items:baseline;gap:8px}#film .fc-pos b{font-size:46px}#film .fc-pos small{margin:0;font-size:17px}#film .fc-bike{bottom:auto;top:12vh}#film .fc-spec{left:24px;width:auto;bottom:7vh}#film .fc-also{top:6vh}}`;
export function makeIntro(A){
 const st=document.createElement('style');st.textContent=CSS;const el=document.createElement('div');el.id='film';el.setAttribute('role','dialog');el.setAttribute('aria-label','Opening film');el.innerHTML=`<div class="fc-blk"></div><div class="fc-sh"></div><div class="fc-w"></div><button class="fc-skip" hidden>Skip</button><button class="fc-go" hidden>${LOGO}<span>${matchMedia('(pointer:coarse)').matches?'Tap to start':'Press any key to start'}</span></button>`;document.head.append(st);document.body.append(el);
 const $=s=>el.querySelector(s),blk=$('.fc-blk'),shd=$('.fc-sh'),wd=$('.fc-w'),skip=$('.fc-skip'),gate=$('.fc-go'),W=words(A),S=makeStudio(A.renderer),R=makeRide(A);let b0=0;const L=CUT.map(([k,n,len])=>{const l=len??(k==='s'?S:R).SHOTS[n].len,o={k,n,a:b0,b:b0+l};b0+=l;return o;});
 let t=-1,on=false,shot=null,word=null,over=false,play=null;
 document.body.classList.add('filming');const F={L,R,gary:GARY,get on(){return on;},get waiting(){return!on&&!over;},
  // draw every setup once while the loading screen is up, so no cut has to wait for the graphics card
  async warm(step){for(const c of L){if(!c.k)continue;const O=c.k==='s'?S:R;O.open(c.n);draw(c,.3,1/60);await step?.(c.n);}shot=null;blk.style.opacity=1;},
  gate(){el.classList.add('gate');gate.hidden=false;gate.focus();gate.onclick=()=>F.press();},
  // any key or button: starts the film, or ends it
  press(){if(over)return;if(!on)F.start();else F.end();},
  async start(){if(on||over)return;on=true;gate.hidden=true;el.classList.remove('gate');skip.hidden=false;skip.onclick=()=>F.end();play=await A.sound();t=0;},
  end(){if(over)return;over=true;play?.stop();el.style.transition='opacity .5s';el.style.background='#05080a';A.done(()=>{document.body.classList.remove('filming');R.free();el.style.opacity=0;setTimeout(()=>{el.remove();st.remove();},550);});},
  tick(dt){if(!on||t<0||over)return;const n=play?.time();let d=dt;if(n!==undefined){d=cl(n-t,0,.5);}F.show(t+d,d);},
  show(T,d){t=T;const b=t/BAR;if(b>=END-.4){F.end();return;}const c=L.find(c=>b<c.b)||L.at(-1);if(c!==shot){shot=c;if(c.k)(c.k==='s'?S:R).open(c.n);}
   if(c.k)draw(c,t-c.a*BAR,d);blk.style.opacity=!c.k?1:c.n==='gary'?ez((b-c.b+.12)/.12):c.n==='chair'?1-ez((b-c.a)/.15):0;shd.style.opacity=c.k==='r'||c.k&&(b<6||c.n==='gary')?1:0;
   const w=W.find(w=>b>=w[0]&&b<w[1]);if(w!==word){word=w;wd.innerHTML=w?w[2]:'';}if(w){const f=c.k==='r'?.05:.14;wd.style.opacity=cl(Math.min((b-w[0])/f,(w[1]-b)/f)).toFixed(3);}}};
 function draw(c,s,d){if(c.k==='s'){const o=S.SHOTS[c.n];o.at(s,s/(o.len*BAR),d);A.draw(S.scene,S.cam,d);}else{R.at(c.n,s,d);A.draw(null,null,d);}}
 return F;}

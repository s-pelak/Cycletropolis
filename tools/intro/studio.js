// The serious half: a dark studio, one very expensive bicycle, and Gary.
import * as THREE from 'three';import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import * as G from '../../src/garage.js';import {Rider,DEF} from '../../src/rider.js';import {partsMat} from '../../src/paint.js';import {logoURL,LF} from '../../src/logos.js';import {Cloth} from '../../src/cloth.js';import {COVER} from '../../src/covers.js';import {tuned} from '../../src/parts.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ez=k=>{k=cl(k);return k*k*(3-2*k);},F=window.FILM={};
document.body.style.margin=0;
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(innerWidth,innerHeight);R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;document.body.append(R.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(26,innerWidth/innerHeight,.03,60);scene.background=new THREE.Color('#05080a');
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
class Bike extends Rider{body(){this.W={};this.pose();}
 pose(){const f=this.phase;this.wr.rotation.x=this.w;this.wf.rotation.x=this.w;this.ck.rotation.x=f;for(const s of[1,-1]){const a=f+(s>0?0:Math.PI),o=this.pd[s>0?1:0];o.position.set(s*.108,.285-Math.cos(a)*.17,-.02-Math.sin(a)*.17);o.rotation.x=0;}}
 dress(){const old=this.fp.material,P=partsMat(),seen=new Map();this.ms=[];this.g.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!seen.has(m)){const c=m===old?P:copy(m);if('envMap'in c&&!m.isMeshBasicMaterial)c.envMap=ENV;seen.set(m,c);this.ms.push([c,m===old?1.15:Math.min(1.5,m.envMapIntensity??1)]);}o.material=seen.get(m);});return this;}
 light(l){for(const [m,k] of this.ms)if('envMapIntensity'in m)m.envMapIntensity=k*l;}}
const GARY={...DEF,fc:1,skin:'#e6b08a',hair:'#c9c4bd',style:'short',jersey:'#8db548',accent:'#e35d9a',pattern:'dots',shorts:'#5a3150',helmet:'#f4b740',bike:'#e35d9a',socks:'#fff3df',tache:1,build:'strong',fid:'ytho',pt:0,own:0,wid:'foursure'};
const root=new THREE.Group();scene.add(root);let bike,gary,cloth={},sheet,sheetM;
const bikeOf=(k,w)=>{const b=new Bike({fid:k,pt:0,own:0,wid:w,bike:'#fff'},{}).dress();b.phase=1.05;b.pose();return b;};
const drape=kind=>cloth[kind]??=(()=>{const c=new Cloth(kind).settle();return c;})();
// how lit the room is, from black to full
const lit=(l,b=l)=>{key.intensity=70*l;rim.intensity=60*l;sun.intensity=.75*l;scene.environmentIntensity=l;floor.material.uniforms.lit.value=l;backM.uniforms.lit.value=l;bike?.light(b);if(sheetM)sheetM.envMapIntensity=.7*l;};
const eye=(p,t,fov,roll=0)=>{cam.position.set(...p);cam.up.set(0,1,0);cam.lookAt(...t);cam.rotateZ(roll);cam.fov=fov;cam.updateProjectionMatrix();};
const clear=()=>{root.clear();root.rotation.y=0;root.add(shadow);sheet=sheetM=bike=gary=null;lamp.visible=false;shadow.scale.set(1,1,1);};
const cover=(kind,tier)=>{const c=drape(kind),w=new Cloth(kind);w.p.set(c.p);w.q.set(c.p);sheetM=COVER[tier][1]();sheetM.envMap=ENV;sheet=new THREE.Mesh(w.geo(),sheetM);sheet.castShadow=sheet.receiveShadow=true;sheet.frustumCulled=false;root.add(sheet);sheet.userData={w,acc:0,on:0};shadow.scale.set(1.5,1.12,1);};
// the sheet comes off from the moment it is grabbed. Frames must run in order
const pull=(dt)=>{const q=sheet.userData;if(!q.on){q.on=1;q.w.grab();}q.acc+=dt;while(q.acc>=1/60){q.acc-=1/60;q.w.pull();}q.w.write(sheet.geometry);};
const BAR=240/112;let sh,D;
const macro=(o)=>({len:1,set(){bike=bikeOf('ytho','foursure');root.add(bike.g);},...o});
F.SHOTS={
 // one light comes on
 dark:{len:2,set(){cover('drop','dream');lamp.visible=true;},at(t,k){const on=t<1.05?0:t<1.12?.5:t<1.2?.08:mix(.25,1,ez((t-1.2)/1.6));lamp.scale.z=5.4;lampM.color.set('#fff3df').multiplyScalar(.02+.98*Math.min(1,on*1.6));lit(on*.62);root.rotation.y=-.3;eye([mix(-6.6,-6.1,k),.9,.25],[0,.62,0],24);}},
 chain:macro({at(t,k){bike.phase=1.05+k*.75;bike.w=k*1.6;bike.pose();lit(.95);eye([-.62-.05*k,.36+.07*k,-.16+k*.12],[0,.3,-.09+k*.06],24,.05);}}),
 wheel:macro({at(t,k){bike.w=k*2.6;bike.pose();lit(.95);eye([-.5,.5-.06*k,1.25-.2*k],[0,.36,.52],26,-.06);}}),
 badge:macro({at(t,k){lit(.35+.7*ez(k*1.3));eye([-.36+.16*k,.72,1.42],[0,.72,.42],22);}}),
 bolt:macro({at(t,k){lit(.95);eye([-.62,1.24-.05*k,-.02+k*.18],[0,.89,.36+k*.05],25,.04);}}),
 // the velvet comes off
 reveal:{len:3,seq:1,set(){bike=bikeOf('ytho','foursure');root.add(bike.g);cover('drop','dream');lamp.visible=true;lamp.scale.z=5.4;},at(t,k,dt){const go=.7;if(t>=go&&sheet.visible)pull(dt);if(t>go+1.25)sheet.visible=false;const s=ez((t-go)/1);shadow.scale.x=mix(1.5,1,s);const l=mix(.5,1,ez((t-go-.15)/.9));lampM.color.set('#fff3df').multiplyScalar(l);lit(l);const u=ez((t-.4)/6);root.rotation.y=mix(-.3,-.62,u);eye([mix(-6.1,-5.6,u),mix(.9,.74,u),.25],[0,mix(.6,.5,u),mix(0,-.18,u)],26);}},
 // and then there is this
 gary:{len:2,set(){gary=new Rider(GARY,{});gary.near(true,true);gary.setMood(1);root.add(gary.g);gary.g.traverse(o=>{if(o.isMesh){o.castShadow=true;}});},at(t,k,dt){gary.phase=1.05;gary.look_=mix(.55,-.42,ez((t-1.5)/1.1));gary.update(0,0,0,0,0,0);lit(mix(.25,.95,ez(t/1.2)));root.rotation.y=-.75;eye([mix(-3.4,-2.75,ez(k)),mix(1.42,1.46,k),mix(1.4,1.05,k)],[-.05,mix(1.3,1.37,k),.12],mix(24,21,k));}},
 // one more thing
 chair:{len:3,seq:1,set(){bike=bikeOf('lawnchair','aged');root.add(bike.g);cover('drop','dream');lamp.visible=true;lamp.scale.z=5.4;},at(t,k,dt){const go=1.0;if(t>=go&&sheet.visible)pull(dt);if(t>go+1.25)sheet.visible=false;const l=mix(.5,1,ez((t-go-.15)/.9));lampM.color.set('#fff3df').multiplyScalar(l);lit(l);shadow.scale.x=mix(1.5,1,ez(t-go));const u=ez((t-.4)/6);root.rotation.y=mix(-.3,-.62,u);eye([mix(-6.1,-5.6,u),mix(.9,.74,u),.25],[0,mix(.6,.5,u),mix(0,-.18,u)],26);}}};
let last=-1;
F.open=async(n)=>{await Promise.all(LF.map(k=>document.fonts.load(`40px "lf-${k}"`,'A')));await document.fonts.load('700 40px "Barlow Condensed"');sh=F.SHOTS[n];D=sh.len*BAR;clear();sh.set();last=-1/30;await new Promise(r=>setTimeout(r,300));return{d:D};};
F.warm=()=>{};
F.frame=t=>{if(sh.seq&&t>last+.05)for(let q=last+1/30;q<t-1e-4;q+=1/30)sh.at(q,q/D,1/30);sh.at(t,t/D,1/30);last=t;R.render(scene,cam);return R.domElement.toDataURL('image/jpeg',.95);};
F.stat=(k,w,kg=75)=>{const b=tuned(k,w),v=25*1.609344/3.6;return{lb:+(b.kg*2.20462).toFixed(1),drag:Math.round(.6*b.cda*v**3/(b.eff||1)),pave:Math.round(b.crr.road*(kg+b.kg)*9.81*v/(b.eff||1)),name:b.name,price:G.priceOf(k)};};
F.logo=(b,c)=>logoURL(b,c);F.ready=1;

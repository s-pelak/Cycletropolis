// Sky, light, fog, water and shared materials
import * as THREE from 'three';import {NIGHT} from './paint.js';
import {HALF,N,CELL} from './map.js';
import {lerp} from './util.js';
export const U={time:{value:0},wind:{value:1},far:{value:900},cam:{value:new THREE.Vector3()},night:{value:0}};
// coloured lamps that the river mirrors: position + colour, filled in by the bridges
export const LAMPS={n:28,p:Array.from({length:28},()=>new THREE.Vector3(0,-999,0)),c:Array.from({length:28},()=>new THREE.Vector3()),used:0};
const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;
export {NOISE};
const RIM=`{vec3 vv=normalize(vViewPosition);float rim=pow(1.-saturate(dot(normal,vv)),3.);outgoingLight+=diffuseColor.rgb*rim*.35;}\n#include <opaque_fragment>`;
// an animal that grazes, looks around and flicks its tail. a: height and depth of the neck joint, where the head begins and ends along the body, how far it bends down, where the tail starts
const idleGLSL=([py,pz,z0,z1,bend,tail])=>{const f=v=>v.toFixed(3);return`vec3 IDLE(vec3 p,float pt){vec3 q=pt>.5?p:normal;
#ifdef USE_INSTANCING
 float a=instanceMatrix[3].x*.37+instanceMatrix[3].z*.23,g=smoothstep(-.15,.3,sin(uT*.23+a*3.)),w=smoothstep(${f(z0)},${f(z1)},p.z)*smoothstep(${f(py*.6)},${f(py*.8)},p.y);
 float b=w*(g*${f(bend)}+g*sin(uT*3.1+a)*.05),y=w*(1.-g)*sin(uT*.41+a*1.7)*.55,c=cos(b),s=sin(b);vec3 o=vec3(0.,${f(py)},${f(pz)})*pt;q-=o;q.yz=vec2(q.y*c-q.z*s,q.y*s+q.z*c);c=cos(y);s=sin(y);q.xz=vec2(q.x*c+q.z*s,q.z*c-q.x*s);q+=o;
 if(pt>.5)q.x+=sin(uT*2.3+a)*(.3+.7*step(.6,sin(uT*.7+a)))*.16*smoothstep(${f(-tail)},${f(-tail-.15)},p.z)*smoothstep(${f(py)},${f(py*.5)},p.y);
#endif
 return q;}
`;};
export function mat(o={}){ // shared soft material, optional sway + distance fade
 const {sway=0,fade=0,near=0,rim=1,idle=null,...p}=o;const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:0,envMapIntensity:1,...p});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:U.time,uW:U.wind,uFar:{value:fade},uCam:U.cam});m.userData.s=s;
  s.vertexShader='uniform float uT,uW,uFar;uniform vec3 uCam;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
${idle?'transformed=IDLE(position,1.);':''}
#ifdef USE_INSTANCING
 vec3 io=instanceMatrix[3].xyz;
 ${sway?`float hh=max(position.y,0.);float ph=io.x*.07+io.z*.05;float sw=(sin(uT*1.3+ph)+.5*sin(uT*2.9+ph*2.3+position.y*.3))*uW*${sway.toFixed(4)}*hh;transformed.x+=sw;transformed.z+=sw*.6;`:''}
 ${fade?`float df=distance(io.xz,uCam.xz);transformed*=1.-smoothstep(uFar*.84,uFar,df);`:''}
#endif`);
  if(idle)s.vertexShader=s.vertexShader.replace('void main() {',idleGLSL(idle)+'void main() {').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=IDLE(position,0.);');
  if(!rim)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  if(rim)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',RIM);};
 m.customProgramCacheKey=()=>`k${sway}|${fade?1:0}|${rim}|${idle||''}`;m.setFade=v=>{if(m.userData.s)m.userData.s.uniforms.uFar.value=v;};return m;}

export const TIMES={
 day:{name:'Bright morning',el:44,az:-38,sun:'#fff0d2',si:2.75,top:'#3d9bec',mid:'#92d6f7',hor:'#e6f8f7',fog:'#cfecf3',amb:1.42,exp:1.0,cloud:'#ffffff',shade:'#cfe2f3',night:0},
 golden:{name:'Golden hour',el:15,az:-72,sun:'#ffcf96',si:3.7,top:'#4678bd',mid:'#f2b99a',hor:'#ffdf9e',fog:'#f0d3b4',amb:1.0,exp:1.0,cloud:'#ffe3c2',shade:'#c98f9c',night:.35},
 dusk:{name:'Blue dusk',el:7,az:-100,sun:'#ffae98',si:1.7,top:'#1d2f6b',mid:'#6b6db3',hor:'#ffab8f',fog:'#8f8dbb',amb:1.05,exp:1.22,cloud:'#d99bb0',shade:'#59588f',night:1},
 night:{name:'Night lights',el:34,az:-140,sun:'#b9ccff',si:.95,top:'#070f2b',mid:'#16264f',hor:'#34457a',fog:'#22305a',amb:.95,exp:1.3,cloud:'#3a4875',shade:'#18223f',night:1,lum:.24},
};
const REGFOG={port:[.00016,'#ffffff',0],moss:[.00105,'#cfe6cf',.55],kettle:[.00014,'#dbe8ff',.2],rim:[.00016,'#fff0d2',.3],petal:[.00015,'#fff2ea',.15],tide:[.0003,'#d8f2f4',.3],maybe:[.00016,'#dfeaff',.22],lake:[.00022,'#e2f4ee',.25],isle:[.00018,'#fff0e4',.2],basin:[.00016,'#fff3d8',.22],wash:[.00015,'#fff0d6',.22],steam:[.0002,'#e4f3ee',.22],otter:[.00019,'#ffe9c8',.3],thin:[.00016,'#e2e9fb',.25],grit:[.00014,'#fff4e6',.12],town:[.00018,'#f3f6ec',.2],send:[.00016,'#dfeaff',.25],loam:[.0009,'#d3e6cc',.5],rock:[.00013,'#ffeccf',.3],pot:[.0002,'#f6f0d8',.25]};
export class Env{
 constructor(scene,renderer,H){this.scene=scene;this.r=renderer;
  this.sun=new THREE.DirectionalLight(0xffffff,3);this.sun.castShadow=true;const c=this.sun.shadow.camera;c.left=c.bottom=-62;c.right=c.top=62;c.near=10;c.far=420;this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.bias=-.0004;this.sun.shadow.normalBias=.06;this.sun.shadow.radius=5;
  scene.add(this.sun,this.sun.target);this.hemi=new THREE.HemisphereLight('#dff1ff','#cfc8ac',.7);scene.add(this.hemi);
  scene.fog=new THREE.FogExp2('#c5e4ee',.0002);
  this.skyU={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},hor:{value:new THREE.Color()},fogc:{value:new THREE.Color()},fogk:{value:0},sunc:{value:new THREE.Color()},cl:{value:new THREE.Color()},sh:{value:new THREE.Color()},sd:{value:new THREE.Vector3()},t:U.time,night:{value:0},wet:{value:0},aur:{value:0}};this.wx={rain:0,fog:0};this.chop={value:0};
  this.sky=new THREE.Mesh(new THREE.SphereGeometry(6500,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:true,depthWrite:false,depthFunc:THREE.LessEqualDepth,transparent:false,fog:false,uniforms:this.skyU,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
   fragmentShader:NOISE+`varying vec3 d;uniform vec3 top,mid,hor,sunc,cl,sh,sd,fogc;uniform float t,night,fogk,wet,aur;void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,top,smoothstep(.12,.75,y));
   float s=max(dot(v,sd),0.);c+=sunc*(pow(s,900.)*4.+pow(s,60.)*.35+pow(s,6.)*.14);
   if(v.y>.015){vec2 p=v.xz/(v.y+.16);float n=fb(p*1.25+vec2(t*.004,0.));float n2=fb(p*1.25+sd.xz*.09+vec2(t*.004,0.));float m=smoothstep(.5,.62,n)*smoothstep(.015,.16,v.y);float lit=smoothstep(-.1,.16,n-n2+.05);c=mix(c,mix(sh,cl,lit)*(1.+pow(s,8.)*.35),m*.9);
    float hi=fb(p*vec2(.6,3.)+7.);c=mix(c,cl,smoothstep(.52,.8,hi)*.3*smoothstep(.1,.4,v.y));}
   if(night>.5){vec2 q=v.xz/(v.y+.3)*70.;vec2 i=floor(q);float r=h21(i);c+=step(.985,r)*smoothstep(.35,.0,length(fract(q)-.5))*smoothstep(.1,.5,v.y)*(.6+.4*sin(t*2.+r*90.));}
   if(aur>.01){vec2 p=v.xz/(v.y+.35);float north=smoothstep(.35,-.75,v.z);vec3 A=vec3(0.);for(int i=0;i<3;i++){float f=float(i);float q=p.x*(1.1+f*.35)+f*2.3+t*.012;float w=fb(vec2(q,t*.02+f*4.))*1.5-.75;float b=v.y-(.2+f*.09+w*.16);float ray=.55+.45*vn(vec2(q*26.+w*8.,t*.35));float cur=smoothstep(-.012,.02,b)*exp(-max(b,0.)*(7.-f));A+=mix(vec3(.12,.95,.55),vec3(.55,.25,.9),smoothstep(.02,.3,b))*cur*ray*(.62-.14*f);}c+=A*aur*north*.85;}
   if(wet>.01){float n=fb(v.xz/(v.y+.2)*1.6+vec2(t*.02,0.));vec3 g=mix(vec3(.33,.39,.45),vec3(.52,.58,.63),n)*mix(1.,.2,step(.9,night));c=mix(c,g,wet*.88);}
   c=mix(c,fogc,fogk*(1.-smoothstep(.0,.65,y)));c=mix(fogc,c,smoothstep(-.02,.07,v.y));gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`}));this.sky.frustumCulled=false;this.sky.renderOrder=10;scene.add(this.sky);
  // water, shaded from the height grid
  const tx=this.htTex(H);
  this.wU={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),ht:{value:tx},hf:{value:HALF+CELL/2},sz:{value:N*CELL},lv:{value:0},chop:{value:0},hole:{value:new THREE.Vector4(0,0,-1,0)},t:U.time,sd:this.skyU.sd,sunc:this.skyU.sunc,sky:this.skyU.mid,hor:this.skyU.hor,lum:{value:1},nt:U.night,lp:{value:LAMPS.p},lc:{value:LAMPS.c}};
  const w=new THREE.Mesh(new THREE.PlaneGeometry(20000,20000,1,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({fog:true,depthWrite:true,uniforms:this.wU,vertexShader:`varying vec3 w;
   #include <fog_pars_vertex>
   void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 mvPosition=viewMatrix*q;gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
   }`,fragmentShader:NOISE+`varying vec3 w;uniform sampler2D ht;uniform vec4 hole;uniform float t,lum,nt,hf,sz,lv,chop;uniform vec3 lp[28],lc[28];uniform vec3 sd,sunc,sky,hor;
   #include <fog_pars_fragment>
   void main(){if(hole.z>0.&&distance(w.xz,hole.xy)<hole.z)discard;vec2 uv=(w.xz+hf)/sz;float h=(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?-16.:texture2D(ht,uv).r;float dep=max(lv-h,0.);float ds=distance(w,cameraPosition);float k=1./(1.+ds*.004);
   vec2 p=w.xz*(1.-chop*.25);float e=.35;float a=vn(p*.22+t*vec2(.35,.2))+.6*vn(p*.61-t*vec2(.3,.5))+.25*vn(p*1.7+t*.9);float b=vn((p+vec2(e,0))*.22+t*vec2(.35,.2))+.6*vn((p+vec2(e,0))*.61-t*vec2(.3,.5))+.25*vn((p+vec2(e,0))*1.7+t*.9);float c=vn((p+vec2(0,e))*.22+t*vec2(.35,.2))+.6*vn((p+vec2(0,e))*.61-t*vec2(.3,.5))+.25*vn((p+vec2(0,e))*1.7+t*.9);
   vec3 n=normalize(vec3((a-b)*(.55+chop*.7)*k,1.,(a-c)*(.55+chop*.7)*k));vec3 v=normalize(cameraPosition-w);float f=.04+.96*pow(1.-max(dot(n,v),0.),4.5);
   vec3 deep=vec3(.02,.2,.3),mid=vec3(.03,.42,.47),sh=vec3(.22,.72,.66);vec3 col=mix(sh,mid,smoothstep(.2,4.5,dep));col=mix(col,deep,smoothstep(3.,15.,dep))*lum;
   col=mix(col,mix(hor,sky,.55),f*.75);vec3 r=reflect(-v,n);col+=sunc*pow(max(dot(r,sd),0.),180.)*1.6*k;
   float fo=vn(p*.35+t*.12);float edge=smoothstep(1.7,.1,dep+sin(t*.8+p.x*.05+p.y*.04)*.45+fo*1.3);float band=smoothstep(.72,.95,sin(dep*2.6-t*1.1+fo*5.))*smoothstep(4.2,.6,dep);col=mix(col,vec3(1.)*lum,clamp(edge*.9+band*.4,0.,.92));
   col=mix(col,vec3(1.)*lum,smoothstep(1.28-chop*.34,1.5-chop*.2,a)*(.2+chop*.75)*mix(k,1.,chop*.4));
   if(nt>.4&&distance(w.xz,lp[0].xz)<900.){vec3 nn=normalize(vec3((a-b)*.5,1.,(a-c)*.5));vec3 rr=reflect(-v,nn);for(int i=0;i<28;i++){vec3 L=lp[i]-w;float dl=length(L);if(dl>260.)continue;L/=dl;float az=length(cross(vec3(rr.x,0.,rr.z),vec3(L.x,0.,L.z)));float up=abs(rr.y-L.y);col+=lc[i]*exp(-az*az*160.-up*up*5.)*(.35+.65*smoothstep(0.,.05,a-.7))*nt*smoothstep(260.,40.,dl);}}
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
   }`}));w.position.y=0;w.renderOrder=5;scene.add(w);this.water=w;this.sheets=[];
  // rain
  const rg=new THREE.BufferGeometry(),n=1400,rp=new Float32Array(n*6);for(let i=0;i<n;i++){const x=Math.random()*50-25,y=Math.random()*24,z=Math.random()*50-25;rp.set([x,y,z,x+.02,y+.55,z],i*6);}rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
  this.rainM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:U.time,a:{value:0},c:{value:new THREE.Vector3()}},vertexShader:'uniform float t;uniform vec3 c;void main(){vec3 p=position;p.y=mod(p.y-t*13.-c.y,24.)-6.;p.x=mod(p.x-c.x+25.,50.)-25.;p.z=mod(p.z-c.z+25.,50.)-25.;gl_Position=projectionMatrix*viewMatrix*vec4(p+c,1.);}',fragmentShader:'uniform float a;void main(){gl_FragColor=vec4(.86,.95,1.,a);}'});
  // each streak wraps as a unit: store the base y so both ends move together
  this.rain=new THREE.LineSegments(rg,this.rainM);this.rain.frustumCulled=false;this.rain.visible=false;scene.add(this.rain);
  this.fogC=new THREE.Color();this.fogD=.0002;this.tgtC=new THREE.Color();this._base=new THREE.Color();this._tmp=new THREE.Color();this.weather=true;this.set('day');}
 htTex(H){const half=new Uint16Array(N*N);for(let i=0;i<N*N;i++)half[i]=THREE.DataUtils.toHalfFloat(H[i]);const tx=new THREE.DataTexture(half,N,N,THREE.RedFormat,THREE.HalfFloatType);tx.minFilter=tx.magFilter=THREE.LinearFilter;tx.needsUpdate=true;return tx;}
 // new land under the same sky: swap the depth map, and add a sheet of water for every lake that sits above the sea
 setWorld(w){this.chop.value=0;const u=this.wU;u.ht.value.dispose();u.ht.value=this.htTex(w.H);u.hf.value=HALF+CELL/2;u.sz.value=N*CELL;for(const s of this.sheets){s.geometry.dispose();s.material.dispose();this.scene.remove(s);}this.sheets=(w.sheets?.()||[]).map(q=>{const m=new THREE.ShaderMaterial({fog:true,depthWrite:true,vertexShader:this.water.material.vertexShader,fragmentShader:this.water.material.fragmentShader});m.uniforms={...u,lv:{value:q.y},hole:{value:new THREE.Vector4(...(q.hole||[0,0,-1,0]))},chop:q.chop?this.chop:{value:0}};const s=new THREE.Mesh(q.g,m);s.position.y=q.y;s.renderOrder=5;s.frustumCulled=false;this.scene.add(s);return s;});this.snap=true;}
 set(k){this.key=k;const T=this.T=TIMES[k],u=this.skyU;u.top.value.set(T.top);u.mid.value.set(T.mid);u.hor.value.set(T.hor);u.cl.value.set(T.cloud);u.sh.value.set(T.shade);u.sunc.value.set(T.sun);u.night.value=T.night;
  const e=T.el*Math.PI/180,a=T.az*Math.PI/180;this.dir=new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));u.sd.value.copy(this.dir);
  this.sun.color.set(T.sun);this.sun.intensity=T.si;this.hemi.color.set(T.mid).lerp(this._tmp.set('#fff'),.45);this.hemi.intensity=T.amb*.75;this.hemi.groundColor.set('#d8c199').lerp(this._tmp.set(T.sun),.25);this.wU.lum.value=T.lum||(T.night>.9?.5:1);U.night.value=NIGHT.value=T.night>.3?T.night:0;this.r.toneMappingExposure=T.exp;
  // small image-based light from a gradient room
  const s=new THREE.Scene(),g=new THREE.SphereGeometry(10,24,16),p=g.attributes.position,c=new Float32Array(p.count*3),q=this._tmp,topC=this._base.set(T.top),gr=new THREE.Color('#d2cfbd').multiplyScalar(T.night>.9?.35:.8);
  for(let i=0;i<p.count;i++){const y=p.getY(i)/10;if(y<0)q.set(T.hor).lerp(gr,Math.min(1,-y*4));else q.set(T.hor).lerp(topC,Math.min(1,y*1.4));const o=i*3;c[o]=q.r;c[o+1]=q.g;c[o+2]=q.b;}g.setAttribute('color',new THREE.BufferAttribute(c,3));
  const gm=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide});s.add(new THREE.Mesh(g,gm));const pm=new THREE.PMREMGenerator(this.r);const rt=pm.fromScene(s,.04);g.dispose();gm.dispose();this.scene.environment=rt.texture;this.scene.environmentIntensity=T.amb*.55;if(this.rt)this.rt.dispose();this.rt=rt;pm.dispose();this.snap=true;}
 update(dt,pos,weights,keys,cam){U.time.value+=dt;U.cam.value.copy(pos);let d=0;this.tgtC.set(0,0,0);let k=0;const base=this._base.set(this.T.fog),tmp=this._tmp;let rain=0;
  for(let i=0;i<keys.length;i++){const r=keys[i],[fd,fc,mix]=REGFOG[r],w=weights[i];d+=fd*w;tmp.set(fc);if(this.T.night>.3)tmp.multiply(base).multiplyScalar(1.15);tmp.lerp(base,1-mix);this.tgtC.r+=tmp.r*w;this.tgtC.g+=tmp.g*w;this.tgtC.b+=tmp.b*w;if(r==='moss')rain=w;k+=w*mix;}
  {const X=this.wx,n=this.T.night>.9?.24:this.T.night>.3?.75:1;d+=X.fog*.0016+X.rain*.00085;if(X.fog)this.tgtC.lerp(tmp.set('#e9eef0').multiplyScalar(n).lerp(base,.35),X.fog*.7);if(X.rain)this.tgtC.lerp(tmp.set('#8b989f').multiplyScalar(n),X.rain*.85);k=1-.72*X.rain;{const g=X.gale||0;if(g){this.tgtC.lerp(tmp.set('#2c343b').multiplyScalar(lerp(n,1,.4)),g*.94);d+=g*.0006;k=Math.min(k,1-.93*g);}this.scene.environmentIntensity=this.T.amb*.55*(1-.5*g);this.sun.intensity=this.T.si*k;this.hemi.intensity=this.T.amb*.75*(1-.12*X.rain)*(1-.5*g);}this.wU.lum.value=(this.T.lum||(this.T.night>.9?.5:1))*(1-.35*X.rain)*(1-.55*(X.gale||0));}
  const s=this.snap?1:1-Math.exp(-dt*.6);this.snap=false;this.fogD=lerp(this.fogD,d,s);this.fogC.lerp(this.tgtC,s);this.scene.fog.density=this.fogD;this.scene.fog.color.copy(this.fogC);this.skyU.fogc.value.copy(this.fogC);this.skyU.fogk.value=lerp(this.skyU.fogk.value,Math.max(rain*.75,this.wx.fog*.8,(this.wx.gale||0)*.93),s);
  const ra=Math.max(this.weather?Math.max(0,(rain-.45)*1.1)*.42:0,this.wx.rain*.55,(this.wx.gale||0)*.3);this.rain.visible=ra>.01;this.rainM.uniforms.a.value=ra;this.rainM.uniforms.c.value.copy(cam);
  const g=2;this.sun.target.position.set(Math.round(pos.x/g)*g,pos.y,Math.round(pos.z/g)*g);this.sun.position.copy(this.sun.target.position).addScaledVector(this.dir,200);this.sky.position.set(cam.x,0,cam.z);}
}

// last touch on the picture: light spilling from the sun, a little contrast, soft corners and fine grain
export const LOOK={uniforms:{tDiffuse:{value:null},sun:{value:new THREE.Vector3(0,0,0)},sc:{value:new THREE.Color(1,1,1)},t:{value:0},warm:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 sun,sc;uniform float t,warm;varying vec2 v;void main(){vec3 c=texture2D(tDiffuse,v).rgb;
 if(sun.z>.01){float sd=distance(v,sun.xy);if(sd<1.25){vec2 d=(sun.xy-v)/15.;float j=fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);vec2 p=v+d*j;float a=0.,w=1.;for(int i=0;i<14;i++){vec3 s=texture2D(tDiffuse,clamp(p,0.,1.)).rgb;float l=dot(s,vec3(.3,.55,.15));a+=smoothstep(.85,1.5,l)*w;w*=.93;p+=d;}c+=sc*a*.021*sun.z*smoothstep(1.25,.1,sd);}}
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*min(c,1.)),.16*step(l,1.));vec2 q=v-.5;c*=1.-dot(q,q)*.42;c+=(fract(sin(dot(v*(1.+fract(t)),vec2(91.7,47.3)))*8731.3)-.5)*.012;gl_FragColor=vec4(max(c,0.),1.);}`};

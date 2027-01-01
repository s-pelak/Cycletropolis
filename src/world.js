import {everything} from './still.js';import {buildJunctions} from './junctions.js';
import {buildFiller} from './filler.js';
import {buildLocal} from './local.js';
import * as THREE from 'three';
import * as M from './map.js';import {HALF,CELL,N,EDGES,EMAP,NODES,RK} from './map.js';
import {siteCafes,buildCafes,arch} from './cafes.js';import {buildSegs,segColor} from './segs.js';
import {turns,leadsTo,portalOpen} from './sim.js';import {Verge} from './verge.js';import {roadOut} from './roadout.js';
import * as K from './kit.js';
import {mat,U,NOISE,LAMPS} from './env.js';
import {rng,clamp,lerp,sstep,fbm,vnoise,hash2} from './util.js';
import {buildCity,buildTowns,billboards,sign,CITY_E,PLAZA} from './city.js';
const col=h=>new THREE.Color(h);
export const TULIP=['#ff4f6d','#ffc53d','#ff8bc2','#9a55c9','#ff7a3d','#fff3e4'];
const FA=0,FC=Math.cos(FA),FS=Math.sin(FA);
const NO_SHADOW=new Set(['rock','redrock','mossrock','basalt','sage','cactus','vine','stump','log','huck','slab','boulder','bale']);
const TEX_KEYS=['map','emissiveMap','normalMap','roughnessMap','metalnessMap','aoMap','alphaMap','bumpMap'];
const syncInst=(m,cnt)=>{m.count=cnt;m.visible=cnt>0;if(cnt>0){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,cnt*16);m.instanceMatrix.needsUpdate=true;if(m.instanceColor){m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,cnt*3);m.instanceColor.needsUpdate=true;}}};
export const fieldU=(x,z)=>x*FC+z*FS;
export function fieldKind(x,z){const u=fieldU(x,z),v=-x*FS+z*FC;const i=Math.floor(u/210),j=Math.floor(v/260);const fu=u/210-i,fv=v/260-j;if(fu<.05||fv<.045)return 0;const h=hash2(i+50,j+90);return h<.68?1:h<.86?2:3;}
export class World{
 constructor(scene,q){this.scene=scene;this.q=q;this.anim=[];this.root=new THREE.Group();this.staticRoot=new THREE.Group();this.root.add(this.staticRoot);scene.add(this.root);}
 async build(step){
  await step(.02,'Paving the roads');this.nodeY=M.buildRoads();
  await step(.08,'Raising Old Kettle');const{H,D}=M.buildHeights();this.H=H;this.D=D;
  await step(.38,'Painting the meadows');this.terrain();
  await step(.5,'Drawing the lines');this.trussN=0;this.roads();this.spans={};this.truss('fb','steel');this.truss('hb','timber');this.bridge('t1',{arches:3,rise:26,c:'#36948f',c2:'#2b7a78'});this.bridge('c8',{arches:1,rise:15,c:'#ff7a5c',c2:'#e0604a'});this.bridge('c9',{arches:1,rise:15,c:'#f4b740',c2:'#c98a2c'});this.bridge('k2',{arches:1,rise:20,c:'#8db548',c2:'#5d7f3a'});this.bridge('b4b',{arches:1,rise:24,c:'#c96a55',c2:'#8f4a3a'});this.bridge('i0',{arches:3,rise:15,c:'#e35d9a',c2:'#a03a6e'});this.bridge('i4',{arches:5,rise:14,c:'#f08a5d',c2:'#b5603a'});for(const e of EDGES)if(!this.spans[e.id]&&e.br.some(v=>v))this.bridge(e.id,{arches:0,c:'#b99b7c',c2:'#8f6a48'});this.br=this.spans.t1;
  await step(.56,'Building Crankwater');this.occ=[];for(const id in this.spans)for(let q=this.spans[id][0]-150;q<this.spans[id][1]+150;q+=7){const e=EMAP[id],o=M.edgePoint(e,clamp(q,0,e.len),{});this.take(o.x,o.z,8.5);}siteCafes(this);buildCity(this);await step(.62,'Opening the small towns');buildTowns(this);buildCafes(this);for(const q of buildSegs()){if(q.rev)continue;const f=q.legs[0],l=q.legs.at(-1),E0=EMAP[f[0]],E1=EMAP[l[0]],c=segColor[q.kind];arch(this,E0,f[1]>0?q.a:E0.len-q.a,f[1],c,q.name,q.dur?`${q.dur/60} minute${q.dur>60?'s':''}, your best watts`:q.kind==='sprint'?'Sprint':q.kind==='tt'?'Time trial':q.id==='triplets'?'Three rollers, one clock':'Timed climb');if(!q.dur)arch(this,E1,l[1]>0?E1.len-q.b:q.b,l[1],c,q.name,'Finish');}this.stacks();buildLocal(this);buildFiller(this);billboards(this);this.homesteads();this.landmarks();
  await step(.68,'Planting a lot of trees');this.species();this.scatter();
  await step(.86,'Unrolling the tulips');this.ground();this.roadside();
  await step(.92,'Hanging the mountains');this.backdrop();}
 // let go of everything this world put on the graphics card, before the next one loads
 dispose(){this.release(this.root);LAMPS.used=0;LAMPS.p.forEach(p=>p.set(0,-999,0));this.anim=[];
  this.H=this.D=this.F=this.G=this.cells=this.rh=this.oh=this.occ=this.chunks=this.lands=this.culls=this.sp=this.sp_=this.two=this.gc=this.verge=this.IX=this.roads=this.facM=this.P=this.pm=this.pm2=null;}
 release(root){if(!root)return;root.removeFromParent();const T=new Set(),G=new Set(),TX=new Set();
  const freeT=t=>{if(!t||TX.has(t))return;TX.add(t);t.dispose();};
  const freeG=g=>{if(!g||G.has(g))return;G.add(g);g.dispose();if(g.userData?.lo)freeG(g.userData.lo);if(g.userData?.hi)freeG(g.userData.hi);};
  const done=m=>{if(!m||T.has(m))return;T.add(m);for(const k of TEX_KEYS)freeT(m[k]);for(const u of Object.values(m.uniforms||{}))if(u?.value?.isTexture&&!u.shared)freeT(u.value);m.dispose();};
  root.traverse(o=>{if(o.geometry)freeG(o.geometry);if(o.isInstancedMesh)o.dispose();o.skeleton?.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(done);else done(o.material);}if(o.customDepthMaterial)done(o.customDepthMaterial);if(o.customDistanceMaterial)done(o.customDistanceMaterial);});root.clear();}
 h(x,z){return M.heightAt(this.H,x,z);}
 dRoad(x,z){const i=clamp(Math.round((x+HALF)/CELL),0,N-1),j=clamp(Math.round((z+HALF)/CELL),0,N-1);return this.D[j*N+i];}
 slope(x,z){return Math.hypot(this.h(x+6,z)-this.h(x-6,z),this.h(x,z+6)-this.h(x,z-6))/12;}
 pal(){return{port:['#86c95c','#a9dd72'],moss:['#55913a','#84b44a'],kettle:['#76b156','#a6cf69'],rim:['#a3bf58','#d6cf7a'],petal:['#86c853','#b8df6b'],tide:['#8cbf62','#b9d47e'],maybe:['#6fa65a','#9cc070'],lake:['#79bb58','#b4d870'],isle:['#9cc46a','#dcd58c']};}
 fieldGLSL(){const cols=TULIP.map(c=>{const k=col(c);return`vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)})`;});return`if(vF>.02){float u=vW.x*${FC.toFixed(5)}+vW.z*${FS.toFixed(5)};float k=mod(floor(u/12.),6.);vec3 t=k<.5?${cols[0]}:k<1.5?${cols[1]}:k<2.5?${cols[2]}:k<3.5?${cols[3]}:k<4.5?${cols[4]}:${cols[5]};
    float row=abs(fract(u/1.5)-.5)*2.;float g=smoothstep(.72,.9,row);float far=smoothstep(60.,260.,dd);vec3 near=mix(mix(vec3(.12,.3,.08),t,.42),vec3(.24,.15,.09),g);float strip=smoothstep(.47,.5,abs(fract(u/12.)-.5));vec3 f=mix(near,t*.82,far);f=mix(f,vec3(.2,.38,.1),strip);diffuseColor.rgb=mix(diffuseColor.rgb,f,smoothstep(.3,.7,vF));}`;}
 tint(c,{x,z,h,sl,n,w,k,d,F}){const {rock,sand,wet,snow,scree,pave,verge,crop,soil}=this.paints;
   const rk=sstep(.5,.85,sl+n*.12);c.lerp(rock,rk);
   if(w[2]>.3){c.lerp(scree,sstep(230,320,h+n*40)*.75);c.lerp(snow,sstep(285,350,h+n*70-sl*45));}
   if(w[6]>.25||z<-3300){c.lerp(scree,sstep(430,600,h+n*90)*.8);c.lerp(snow,sstep(600,720,h+n*110-sl*50));}
   if(x>4700)c.lerp(snow,sstep(260,340,h+n*70-sl*50));
   const s=M.shore(x,z);if(s<60&&h<9)c.lerp(sand,sstep(6.5,2.6,h)*sstep(.55,.25,sl));if(h<.6)c.lerp(wet,.8);
   if(d<30&&h>2)c.lerp(verge,(w[3]>.5?.15:.4)*sstep(30,8,d)*(1-rk));
   if(w[4]>.55&&d>13&&sl<.12&&s>40){const fk=M.regionAt(x,z)==='petal'?fieldKind(x,z):0;if(fk===1)F[k]=1;else if(fk===2)c.lerp(crop,.75);else if(fk===3)c.lerp(soil,.55);}
   if(z>2380&&F[k]&&M.rolls(x,z)>.25){F[k]=0;const q=hash2(Math.floor(fieldU(x,z)/210)+9,Math.floor((-x*FS+z*FC)/260)+3);c.lerp(q<.45?crop:q<.7?soil:verge,q<.45?.8:.5);}
   const cy=M.city(x+.01,z+.01);if(cy&&cy.c<470&&!cy.park&&s>13)c.lerp(pave,sstep(470,425,cy.c)*sstep(13,24,s));
 }
 terrain(){const {H,D}=this;const pal=this.pal();
  const P=RK.map(k=>pal[k].map(col));this.paints=Object.fromEntries(Object.entries({rock:'#837d80',rimrock:'#a86f4e',sand:'#ecd9ab',wet:'#b59f78',snow:'#f7fbff',scree:'#7d6a66',pave:'#e2dacb',verge:'#a9d06f',crop:'#d9c25a',soil:'#8a6a48'}).map(([k,v])=>[k,col(v)]));
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,envMapIntensity:.8});
  m.onBeforeCompile=s=>{s.vertexShader='attribute float fld;varying float vF;varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=fld;vW=position;');
   s.fragmentShader='varying float vF;varying vec3 vW;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`diffuseColor.rgb*=vColor.rgb*vColor.rgb;
   {float dd=distance(vW,cameraPosition);float a=fb(vW.xz*.045),b=vn(vW.xz*.55);float c=dd<90.?(vn(vW.xz*3.1)-.5)*.16*smoothstep(90.,10.,dd):0.;diffuseColor.rgb*=mix(1.,.8+.4*a,.9);diffuseColor.rgb*=1.+((b-.5)*.16+c);
   {vec3 gn=normalize(cross(dFdx(vW),dFdy(vW)));float up=abs(gn.y);float cl=smoothstep(.86,.62,up);if(cl>.01){float w1=vn(vW.xz*.05)*7.+vn(vW.xz*.4)*1.2;float st=fract((vW.y+w1)*.16);float tone=smoothstep(0.,.12,st)*smoothstep(1.,.7,st);vec3 rk=mix(diffuseColor.rgb*vec3(.72,.70,.74),diffuseColor.rgb*vec3(1.22,1.12,1.0),tone);float ld=dd<260.?mix(1.04,.86+.22*smoothstep(.0,.25,fract((vW.y+w1*.6)*.71)),smoothstep(260.,40.,dd)):1.04;rk*=ld+(.5-vn(vW.xy*vec2(.9,.25)+vW.z*.9))*.26;if(up>.45)rk=mix(rk,vec3(.34,.46,.2),smoothstep(.62,.8,fb(vW.xz*.11+vW.y*.05))*smoothstep(.45,.8,up)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,rk,cl);}
   float cs=fb(vW.xz*.0045+3.);diffuseColor.rgb*=mix(vec3(.93,.97,1.0),vec3(1.07,1.04,.94),cs);}
   ${this.fieldGLSL()}}`)
   .replace('#include <opaque_fragment>',`{vec3 vv=normalize(vViewPosition);outgoingLight+=diffuseColor.rgb*pow(1.-saturate(dot(normal,vv)),4.)*.18;}\n#include <opaque_fragment>`);};
  this.tMat=m;const CN=32,cnt=(N-1)/CN;const w=new Float64Array(M.NR),c=col(0);
  const NR=M.NR,PR0=new Float32Array(NR),PG0=new Float32Array(NR),PB0=new Float32Array(NR),PDR=new Float32Array(NR),PDG=new Float32Array(NR),PDB=new Float32Array(NR);
  for(let r=0;r<NR;r++){PR0[r]=P[r][0].r;PG0[r]=P[r][0].g;PB0[r]=P[r][0].b;PDR[r]=P[r][1].r-PR0[r];PDG[r]=P[r][1].g-PG0[r];PDB[r]=P[r][1].b-PB0[r];}
  // colour and normals for the whole grid
  const G=new Float32Array(N*N*3),F=new Uint8Array(N*N);
  // which region a point belongs to changes slowly, so it is worked out at every fourth point and blended between
  const n4=(N-1)/4+1,W4=new Float32Array(n4*n4*NR),inv2C=1/(2*CELL);for(let j=0;j<n4;j++)for(let i=0;i<n4;i++){M.regionWeights(i*4*CELL-HALF,j*4*CELL-HALF,w);W4.set(w,(j*n4+i)*NR);}
  const args={x:0,z:0,h:0,sl:0,n:0,w,k:0,d:0,F};
  for(let j=0;j<N;j++){const z=j*CELL-HALF,jl=j>0?j-1:0,jr=j+1<N?j+1:N-1,q=Math.min(j>>2,n4-2),b=j*.25-q,row=j*N,rowU=jl*N,rowD=jr*N,oRow=q*n4*NR,uRow=oRow+n4*NR;
   for(let i=0;i<N;i++){const k=row+i,x=i*CELL-HALF,h=H[k];
    const p=Math.min(i>>2,n4-2),a=i*.25-p,c0=(1-a)*(1-b),c1=a*(1-b),c2=(1-a)*b,c3=a*b,o=oRow+p*NR,u=uRow+p*NR;
    const il=i>0?i-1:0,ir=i+1<N?i+1:N-1,dx=H[row+ir]-H[row+il],dz=H[rowD+i]-H[rowU+i],sl=Math.sqrt(dx*dx+dz*dz)*inv2C;
    const n=fbm(x*.006,z*.006,3)*.5+.5;let cr=0,cg=0,cb=0;
    for(let r=0;r<NR;r++){const wr=W4[o+r]*c0+W4[o+NR+r]*c1+W4[u+r]*c2+W4[u+NR+r]*c3;w[r]=wr;cr+=(PR0[r]+PDR[r]*n)*wr;cg+=(PG0[r]+PDG[r]*n)*wr;cb+=(PB0[r]+PDB[r]*n)*wr;}
    c.r=cr;c.g=cg;c.b=cb;args.x=x;args.z=z;args.h=h;args.sl=sl;args.n=n;args.k=k;args.d=D[k];
    this.tint(c,args);
    G[k*3]=c.r;G[k*3+1]=c.g;G[k*3+2]=c.b;}}
  this.F=F;this.G=G;const S=CN+1,mkIdx=st=>{const ix=[],V=(i,j)=>j*S+i;for(let j=0;j<CN;j+=st)for(let i=0;i<CN;i+=st){const p=V(i,j),q=V(i+st,j),r=V(i,j+st),t=V(i+st,j+st);ix.push(p,r,q,q,r,t);}
   // skirts
   const sk=S*S;const side=(f,o,flip)=>{for(let i=0;i<CN;i+=st){const p=f(i),q=f(i+st),u=sk+o*S+i,v=sk+o*S+i+st;flip?ix.push(p,u,q,q,u,v):ix.push(p,q,u,q,v,u);}};
   side(i=>V(i,0),0,false);side(i=>V(i,CN),1,true);side(i=>V(0,i),2,true);side(i=>V(CN,i),3,false);return new THREE.BufferAttribute(new Uint16Array(ix),1);};
  const IX=[1,2,4,8].map(mkIdx),V=S*S+4*S;this.chunks=[];
  for(let cz=0;cz<cnt;cz++)for(let cx=0;cx<cnt;cx++){const p=new Float32Array(V*3),nn=new Int8Array(V*4),cc=new Uint8Array(V*4),ff=new Uint8Array(V);let mn=1e9,mx=-1e9;
   const put=(v,i,j,dy)=>{const gi=cx*CN+i,gj=cz*CN+j,k=gj*N+gi,hk=H[k];p[v*3]=gi*CELL-HALF;p[v*3+1]=hk-dy;p[v*3+2]=gj*CELL-HALF;
    const nx=H[gj*N+(gi>0?gi-1:0)]-H[gj*N+(gi+1<N?gi+1:N-1)],nz=H[(gj>0?gj-1:0)*N+gi]-H[(gj+1<N?gj+1:N-1)*N+gi],ny=2*CELL,invL=127/Math.sqrt(nx*nx+ny*ny+nz*nz);
    nn[v*4]=nx*invL;nn[v*4+1]=ny*invL;nn[v*4+2]=nz*invL;
    const g0=G[k*3],g1=G[k*3+1],g2=G[k*3+2];cc[v*4]=g0>0?Math.min(255,Math.sqrt(g0)*255):0;cc[v*4+1]=g1>0?Math.min(255,Math.sqrt(g1)*255):0;cc[v*4+2]=g2>0?Math.min(255,Math.sqrt(g2)*255):0;cc[v*4+3]=255;
    ff[v]=F[k]?255:0;if(hk<mn)mn=hk;if(hk>mx)mx=hk;};
   for(let j=0;j<S;j++)for(let i=0;i<S;i++)put(j*S+i,i,j,0);for(let i=0;i<S;i++){put(S*S+i,i,0,14);put(S*S+S+i,i,CN,14);put(S*S+2*S+i,0,i,14);put(S*S+3*S+i,CN,i,14);}
   if(mx<(this.sink??-10))continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,4,true));g.setAttribute('color',new THREE.BufferAttribute(cc,4,true));g.setAttribute('fld',new THREE.BufferAttribute(ff,1,true));g.setIndex(IX[2]);
   const me=new THREE.Mesh(g,m);me.receiveShadow=true;const X=(cx+.5)*CN*CELL-HALF,Z=(cz+.5)*CN*CELL-HALF;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(X,(mn+mx)/2,Z),Math.hypot(CN*CELL*.711,(mx-mn)/2+14));this.staticRoot.add(me);this.chunks.push({me,X,Z,l:2,cx,cz});}
  this.farLand(IX,m);
  this.IX=IX;}
 roadTint(){return{port:[1,1,1.03],moss:[.82,.88,.86],kettle:[1,1,1.05],rim:[1.1,1.03,.96],petal:[1.06,1.04,1],tide:[1.06,1.06,1.06],maybe:[.96,.98,1.04],lake:[1.02,1.02,1],isle:[1.08,1.06,1.02]};}
 roads(){const cv=document.createElement('canvas');cv.width=512;cv.height=1024;const c=cv.getContext('2d');c.fillStyle='#8a8f99';c.fillRect(0,0,512,1024);const R=rng(4);
  for(let i=0;i<9000;i++){const v=118+R()*50|0;c.fillStyle=`rgba(${v},${v+3},${v+10},.45)`;c.fillRect(R()*512,R()*1024,1+R()*3,1+R()*3);}
  for(const x of[150,362]){const g=c.createLinearGradient(x-60,0,x+60,0);g.addColorStop(0,'rgba(60,64,74,0)');g.addColorStop(.5,'rgba(60,64,74,.28)');g.addColorStop(1,'rgba(60,64,74,0)');c.fillStyle=g;c.fillRect(x-60,0,120,1024);}
  c.fillStyle='#f6f0e0';c.fillRect(20,0,9,1024);c.fillRect(483,0,9,1024);c.fillStyle='#f5c14e';c.fillRect(251,120,10,480);
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;
  const rm=new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:.78,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const gc=document.createElement('canvas');gc.width=gc.height=128;{const x=gc.getContext('2d');x.fillStyle='#e6e6e6';x.fillRect(0,0,128,128);for(let i=0;i<2600;i++){const v=190+R()*65|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(R()*128,R()*128,1+R()*2,1+R()*2);}}const gt=new THREE.CanvasTexture(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.colorSpace=THREE.SRGBColorSpace;gt.anisotropy=4;const gm=new THREE.MeshStandardMaterial({map:gt,vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:THREE.DoubleSide});this.roadMat=rm;
  const w=new Float64Array(M.NR);const tint=this.roadTint(),TINT=RK.map(q=>tint[q]);
  const surf=(f,rough)=>{const c=document.createElement('canvas');c.width=256;c.height=512;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshStandardMaterial({map:t,vertexColors:true,roughness:rough,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide});};
  const grit=(x,base,a,b,n,tr)=>{x.fillStyle=base;x.fillRect(0,0,256,512);for(let i=0;i<n;i++){const v=R();x.fillStyle=v<.5?a:b;x.globalAlpha=.25+R()*.5;const r=.6+R()*2.2;x.beginPath();x.ellipse(R()*256,R()*512,r,r*.7,R()*3,0,7);x.fill();}x.globalAlpha=1;for(const u of[74,182]){const g=x.createLinearGradient(u-30,0,u+30,0);g.addColorStop(0,tr+',0)');g.addColorStop(.5,tr+',.5)');g.addColorStop(1,tr+',0)');x.fillStyle=g;x.fillRect(u-30,0,60,512);}};
  const MK={gravel:()=>surf(x=>grit(x,'#c9b48e','#a8916a','#e6d8b8',2600,'rgba(226,212,178'),1),trail:()=>surf(x=>{grit(x,'#8f6f4c','#6f5236','#b08e64',1800,'rgba(122,90,58');x.fillStyle='#7f9a4a';for(let i=0;i<260;i++){x.globalAlpha=.35+R()*.4;x.fillRect(118+R()*22,R()*512,2,5);}x.globalAlpha=1;for(let i=0;i<10;i++)x.fillStyle='#5f432b',x.fillRect(R()*200,R()*512,50+R()*40,3);},1),
   cobble:()=>surf(x=>{x.fillStyle='#6f6a66';x.fillRect(0,0,256,512);for(let j=0;j<16;j++)for(let i=0;i<9;i++){const v=150+R()*62|0;x.fillStyle=`rgb(${v},${v-6},${v-14})`;x.beginPath();x.roundRect(i*30-(j%2)*15+2,j*32+2,26,28,8);x.fill();x.fillStyle='rgba(255,255,255,.16)';x.fillRect(i*30-(j%2)*15+6,j*32+5,15,5);}},.85),
   lane:()=>surf(x=>{grit(x,'#8f9299','#7f838b','#a6a9af',2200,'rgba(110,114,124');x.fillStyle='#a9ad8c';for(let i=0;i<90;i++){x.globalAlpha=.3;x.fillRect(116+R()*26,R()*512,3,6);}x.globalAlpha=1;},.9),
   // the four surfaces of Cloud County, from quick to slow, and the bricks downtown
   chip:()=>surf(x=>{grit(x,'#a3a2a0','#85858a','#cfccc4',5200,'rgba(122,120,122');x.fillStyle='#f3ead4';x.fillRect(9,0,5,512);x.fillRect(242,0,5,512);x.fillStyle='#e9bb4a';x.fillRect(125,60,5,240);},.92),
   champagne:()=>surf(x=>grit(x,'#e3cd9f','#c9ac78','#f8ecd0',3600,'rgba(246,234,204'),1),
   hardpack:()=>surf(x=>{grit(x,'#b98a5a','#9c6f43','#d0a878',1500,'rgba(205,164,118');x.strokeStyle='rgba(110,72,40,.28)';x.lineWidth=2;for(let i=0;i<26;i++){const y=R()*512;x.beginPath();x.moveTo(40,y);x.quadraticCurveTo(128,y+6,216,y+R()*8-4);x.stroke();}},1),
   seasonal:()=>surf(x=>{grit(x,'#80583a','#5f3f28','#a07a54',2300,'rgba(92,60,38');for(let i=0;i<420;i++){x.fillStyle=R()<.5?'#8b9a4e':'#a8a45c';x.globalAlpha=.4+R()*.4;x.fillRect(R()<.72?110+R()*36:R()<.5?R()*20:236+R()*20,R()*512,2.4,7);}x.globalAlpha=1;x.fillStyle='#4d3322';for(let i=0;i<5;i++){x.beginPath();x.ellipse((R()<.5?74:182)+R()*16-8,R()*512,13,30,0,0,7);x.fill();}},1),
   brick:()=>surf(x=>{x.fillStyle='#8d5a48';x.fillRect(0,0,256,512);for(let j=0;j<44;j++)for(let i=0;i<9;i++){const v=R();x.fillStyle=`hsl(${10+v*8},${38+v*14}%,${40+R()*14}%)`;x.fillRect(i*32-(j%2)*16+1,j*11.64+1,29.5,9.8);}x.fillStyle='rgba(255,240,220,.13)';x.fillRect(58,0,30,512);x.fillRect(166,0,30,512);},.88)};const SM=new Proxy({},{get:(t,k)=>MK[k]?t[k]||(t[k]=(q=>{this.roads.push(q);return q;})(MK[k]())):undefined});
  this.roads=[rm];const addR=m=>{m.geometry.computeBoundingSphere();const b=m.geometry.boundingSphere;(this.culls||(this.culls=[])).push([m,b.center,1.5,b.radius]);this.staticRoot.add(m);};
  // Bucket road strips spatially by 480 m tile per material so adjacent roads merge into one draw call per tile
  const TILE=480,matIds=new Map([[gm,0],[rm,1]]),buckets=new Map();
  const getB=(mat_,tx,tz)=>{let id=matIds.get(mat_);if(id===undefined){id=matIds.size;matIds.set(mat_,id);}const k=id+'|'+tx+'|'+tz;let b=buckets.get(k);if(!b)buckets.set(k,b={mat:mat_,p:[],nn:[],uv:[],cc:[],ix:[]});return b;};
  const NR=M.NR;
  for(const e of M.ROADS){const seg=64,WD=e.wd||(e.surf==='trail'?.8:e.deco?.72:1),RM=SM[e.surf]||(e.wd||e.deco?SM.lane:rm),vDiv=RM===rm?12:e.surf==='cobble'?4.6:9;
   for(let s0=e.deco?1:0;s0<e.n;s0+=seg){const s1=Math.min(e.n,s0+seg),n=s1-s0+1,mid=(s0+s1)>>1,tx=Math.floor(e.X[mid]/TILE),tz=Math.floor(e.Z[mid]/TILE);
    const br=getB(RM,tx,tz),bg=getB(gm,tx,tz),r0=br.p.length/3,g0=bg.p.length/3;
    const p=br.p,nn=br.nn,uv=br.uv,cc=br.cc,ix=br.ix,gp=bg.p,gn=bg.nn,gu=bg.uv,gk=bg.cc,gx=bg.ix;
    for(let i=0;i<n;i++){const k=s0+i,[dx,dz]=M.edgeDir(e,k*e.st),rx=-dz,rz=dx,g=M.edgeGrade(e,k*e.st),ex=e.X[k],ey=e.Y[k],ez=e.Z[k];
     M.regionWeights(ex,ez,w);let r=0,gg=0,b=0;for(let m=0;m<NR;m++){const wm=w[m],tm=TINT[m];r+=tm[0]*wm;gg+=tm[1]*wm;b+=tm[2]*wm;}
     const vCoord=k*e.st/vDiv;
     p.push(ex-rx*4*WD,ey,ez-rz*4*WD,ex+rx*4*WD,ey,ez+rz*4*WD);nn.push(-dx*g,1,-dz*g,-dx*g,1,-dz*g);uv.push(0,vCoord,1,vCoord);cc.push(r,gg,b,r,gg,b);
     const gv=k*e.st*.5;
     for(const [o,y] of[[-6,-.3],[-3.9*WD,-.015],[3.9*WD,-.015],[6,-.3]]){gp.push(ex+rx*o,ey+y,ez+rz*o);gn.push(0,1,0);gu.push(o*.5,gv);
      if(Math.abs(o)<5){gk.push(.62,.55,.42);}else{const gi=(clamp(Math.round((ez+rz*o*1.3+HALF)/CELL),0,N-1)*N+clamp(Math.round((ex+rx*o*1.3+HALF)/CELL),0,N-1))*3;gk.push(this.G[gi],this.G[gi+1],this.G[gi+2]);}}
     if(i<n-1){const a=r0+i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);const q=g0+i*4;gx.push(q,q+1,q+4,q+1,q+5,q+4,q+2,q+3,q+6,q+3,q+7,q+6);}}}}
  for(const b of buckets.values()){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(b.nn,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));G.setAttribute('color',new THREE.Float32BufferAttribute(b.cc,3));G.setIndex(b.ix);const me=new THREE.Mesh(G,b.mat);me.receiveShadow=true;addR(me);}
  rm.side=THREE.DoubleSide;
  // the same tarmac as the roads, without the lines
  const pc=document.createElement('canvas');pc.width=512;pc.height=1024;{const x=pc.getContext('2d');x.fillStyle='#8a8f99';x.fillRect(0,0,512,1024);for(let i=0;i<9000;i++){const v=118+R()*50|0;x.fillStyle=`rgba(${v},${v+3},${v+10},.45)`;x.fillRect(R()*512,R()*1024,1+R()*3,1+R()*3);}for(let i=0;i<7;i++){x.strokeStyle='rgba(58,62,72,.5)';x.lineWidth=2;x.beginPath();let u=R()*512,v=R()*1024;x.moveTo(u,v);for(let k=0;k<9;k++)x.lineTo(u+=(R()-.5)*70,v+=(R()-.3)*60);x.stroke();}}
  const pt_=new THREE.CanvasTexture(pc);pt_.wrapS=pt_.wrapT=THREE.RepeatWrapping;pt_.anisotropy=8;pt_.colorSpace=THREE.SRGBColorSpace;const pm_=rm.clone();pm_.map=pt_;
  this.roads.push(...buildJunctions(this,{tarmac:pm_,mats:SM,city:(x,z)=>!!M.city(x,z),tintAt:(x,z)=>{M.regionWeights(x,z,w);const o=[0,0,0];for(let m=0;m<NR;m++){const wm=w[m],tm=TINT[m];o[0]+=tm[0]*wm;o[1]+=tm[1]*wm;o[2]+=tm[2]*wm;}return o;},ground:(x,z)=>{const gi=(clamp(Math.round((z+HALF)/CELL),0,N-1)*N+clamp(Math.round((x+HALF)/CELL),0,N-1))*3;return[this.G[gi],this.G[gi+1],this.G[gi+2]];}}));}
 bridge(id,O){const e=EMAP[id];let a=-1,b=-1;for(let i=0;i<=e.n;i++)if(e.br[i]){if(a<0)a=i;b=i;}
  while(a>1&&e.Y[a]-this.h(e.X[a],e.Z[a])>2.5)a--;while(b<e.n-1&&e.Y[b]-this.h(e.X[b],e.Z[b])>2.5)b++;if(e.city){a=Math.max(3,a-3);b=Math.min(e.n-3,b+3);}this.spans[id]=[a*e.st,b*e.st];
  const l=[],P=(s,o,y)=>{const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s);return[q.x-dz*o,q.y+y,q.z+dx*o];};const S0=a*e.st,S1=b*e.st,L=S1-S0,step=L/Math.round(L/8);
  for(let s=S0;s<S1-1;s+=step){for(const o of[-5.2,5.2]){l.push(K.rod(P(s,o,-.7),P(s+step,o,-.7),.55,O.c2,{seg:6}),K.rod(P(s,o,1.15),P(s+step,o,1.15),.09,'#fff3df',{seg:5}),K.rod(P(s,o,.6),P(s+step,o,.6),.05,'#fff3df',{seg:4}),K.rod(P(s,o,-.4),P(s,o,1.2),.1,'#fff3df',{seg:5}));}
   l.push(K.rod(P(s,-5.2,-.8),P(s,5.2,-.8),.35,O.c2,{seg:5}));}
  const arches=O.arches,RS=O.rise;if(!arches){for(let s=S0+6;s<S1;s+=16)for(const o of[-4.6,4.6]){const p=P(s,o,-1);l.push(K.at(K.cyl(.5,.42,p[1]+14,'#7a5a40',7),p[0],-14,p[2]));}this.stat(K.merge(l),{static:1});return;}for(let k=0;k<arches;k++){const A=S0+L*k/arches,B=S0+L*(k+1)/arches,n=16;for(const o of[-6,6]){let prev=null;for(let i=0;i<=n;i++){const t=i/n,s=lerp(A,B,t),y=-2+RS*Math.sin(Math.PI*t);const p=P(s,o,y);if(prev)l.push(K.rod(prev,p,.62,O.c,{seg:8}));if(y>3&&i%1===0)l.push(K.rod(P(s,o*.9,-.4),p,.07,'#fff3df',{seg:4}));prev=p;}}
   for(let i=5;i<=11;i+=2){const s=lerp(A,B,i/n),y=-2+RS*Math.sin(Math.PI*i/n);l.push(K.rod(P(s,-6,y),P(s,6,y),.3,O.c,{seg:6}));}}
  for(let k=0;k<=arches;k++)for(const o of[-6,6]){const p=P(S0+L*k/arches,o,-1);l.push(K.at(K.cyl(2.4,1.9,p[1]+18,'#b7a993',10,{top:'#d9cdb6'}),p[0],-18,p[2]),K.at(K.cyl(1.3,1.1,5,'#fff3df',10),p[0],p[1],p[2]),K.at(K.ball(1,'#f4b740'),p[0],p[1]+5.6,p[2]));}
  this.stat(K.merge(l),{static:1});}
 // Through-truss bridges: a blue steel one and an old timber one, both lit in colour after dark
 truss(id,kind){const e=EMAP[id],steel=kind==='steel';let a=-1,b=-1;for(let i=0;i<=e.n;i++)if(e.br[i]){if(a<0)a=i;b=i;}
  while(a>5&&e.Y[a]-this.h(e.X[a],e.Z[a])>2.2)a--;while(b<e.n-5&&e.Y[b]-this.h(e.X[b],e.Z[b])>2.2)b++;a=Math.max(4,a-1);b=Math.min(e.n-4,b+1);const S0=a*e.st,S1=b*e.st,L=S1-S0;this.spans[id]=[S0,S1];
  const P=(s,o,y)=>{const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s);return[q.x-dz*o,q.y+y,q.z+dx*o];};
  const G=[],add=(g,u,k)=>{const n=g.attributes.position.count,l=new Float32Array(n*2);for(let i=0;i<n;i++){l[i*2]=u;l[i*2+1]=k;}g.setAttribute('lit',new THREE.BufferAttribute(l,2));G.push(g);};
  const beam=(A,B,w,h,c,u,k=1)=>{const va=new THREE.Vector3(...A),vb=new THREE.Vector3(...B),d=vb.clone().sub(va),len=d.length();const g=new THREE.BoxGeometry(w,h,len);g.translate(0,0,len/2);const m=new THREE.Matrix4().lookAt(vb,va,Math.abs(d.y)/len>.98?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0));g.applyMatrix4(m);g.translate(...A);add(K.paint(g,c[0],{top:c[1]}),u,k);};
  const W=5.35,Ht=steel?8.4:7.6,ns=steel?3:Math.max(4,Math.round(L/52)),sp=L/ns,C=steel?['#1f63b8','#3f8fe0']:['#6d4e38','#a07a58'],C2=steel?['#2a75cc','#5aa5ee']:['#7d5b42','#b48c68'],deck=steel?['#39506b','#4d6885']:['#6a4c37','#8a674c'];
  const lamp=(x,y,z,c)=>{if(LAMPS.used<LAMPS.n){LAMPS.p[LAMPS.used].set(x,y,z);LAMPS.c[LAMPS.used++].set(...c);}};
  for(let k=0;k<ns;k++){const A=S0+k*sp,np=Math.round(sp/(steel?8.2:6.2)),pl=sp/np;
   for(const sd of[-1,1]){const o=W*sd,u=s=>(s-S0)/L;for(let i=0;i<np;i++){const s0=A+i*pl,s1=s0+pl,first=i===0,last=i===np-1,q=u(s0+pl/2);
     beam(P(s0,o,-.45),P(s1,o,-.45),.5,.8,deck,q,.25);
     if(first)beam(P(s0+.2,o,0),P(s1,o,Ht),.5,.55,C,q);else if(last)beam(P(s0,o,Ht),P(s1-.2,o,0),.5,.55,C,q);
     else{beam(P(s0,o,Ht),P(s1,o,Ht),.55,.6,C,q);
      if(steel){(i<np/2)?beam(P(s0,o,Ht),P(s1,o,0),.34,.36,C2,q):beam(P(s0,o,0),P(s1,o,Ht),.34,.36,C2,q);}
      else{beam(P(s0,o,0),P(s1,o,Ht),.34,.42,C2,q);beam(P(s0,o+.02*sd,Ht),P(s1,o+.02*sd,0),.26,.34,C,q);}}
     if(!first){if(steel)beam(P(s0,o,0),P(s0,o,Ht),.36,.36,C2,q);else for(const v of[-.18,.18])add(K.rod(P(s0+v,o,0),P(s0+v,o,Ht),.045,'#4a4a50',{seg:5}),q,1);}
     for(const y of[.55,1.1])beam(P(s0,o-.32*sd,y),P(s1,o-.32*sd,y),.07,.09,['#e8edf2','#ffffff'],q,.35);}}
   for(let i=0;i<=np;i++){const s=A+i*pl,q=(s-S0)/L;beam(P(s,-W,-.75),P(s,W,-.75),.35,.5,deck,q,.2);if(i>0&&i<np){beam(P(s,-W,Ht),P(s,W,Ht),.3,.36,C,q);if(i<np-1){beam(P(s,-W,Ht),P(s+pl,W,Ht),.16,.18,C2,q,.8);beam(P(s,W,Ht),P(s+pl,-W,Ht),.16,.18,C2,q,.8);}
      if(i===1||i===np-1)for(const sd of[-1,1])beam(P(s,W*sd,Ht-2),P(s,(W-2.2)*sd,Ht),.24,.26,C2,q);}}
   lamp(...P(A+sp/2,0,5),[0,0,0]);}
  // piers: tall tapered concrete for the old bridge, hammerheads for the blue one
  for(let k=0;k<=ns;k++){const s=S0+k*sp,end=k===0||k===ns,[x,y,z]=P(s,0,-1),[dx,dz]=M.edgeDir(e,s),ry=Math.atan2(dx,dz),b0=-12,h=y-b0;const g=[];
   if(end)g.push(K.at(K.box(13,h,3.2,'#a79f92',{top:'#cfc8ba'}),0,0,0));
   else if(steel)g.push(K.at(K.box(6.4,h-3.4,3.4,'#a39d93',{top:'#c9c3b7'}),0,0,0),K.at(K.box(12.6,1.7,3.8,'#b9b3a6',{top:'#d6d0c2'}),0,h-1.7,0),K.at(K.box(9.4,1.9,3.6,'#aea89c'),0,h-3.5,0));
   else{const c=new THREE.CylinderGeometry(5.6,7.4,h,4,1);c.rotateY(Math.PI/4);c.scale(1.18,1,.5);c.translate(0,h/2,0);c.computeVertexNormals();g.push(K.paint(c,'#9c968c',{top:'#cbc5b8'}),K.at(K.box(11.6,.9,5,'#bdb7aa'),0,h-.8,0));}
   for(const q of g){K.at(q,x,b0,z,0,ry);add(q,k/ns,end?3:2);}if(!end)for(const sd of[-1,1])lamp(x-dz*sd*6,2.6,z+dx*sd*6,steel?[.16,.5,1.1]:[.1,.72,1.15]);}
  const m=mat({side:THREE.FrontSide,roughness:steel?.45:.8,metalness:steel?.15:0});const old=m.onBeforeCompile;m.onBeforeCompile=q=>{old(q);q.uniforms.uN=U.night;q.uniforms.uTm=U.time;q.vertexShader='attribute vec2 lit;varying vec2 vL;varying float vY;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=lit;vY=position.y;');
   q.fragmentShader='varying vec2 vL;varying float vY;uniform float uN,uTm;\n'+q.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(uN>.2&&vL.y<2.5){vec3 lc;float g=1.;if(vL.y>1.5){lc=${steel?'vec3(.12,.42,1.)':'vec3(.05,.62,1.)'};g=smoothstep(-1.,2.,vY)*(.65+.7*exp(-pow((vY-7.5)*.32,2.)));}else{float x=fract(vL.x*.9+uTm*.012);
    ${steel?'lc=mix(vec3(.03,.2,1.),vec3(.05,.75,1.),.5+.5*sin(x*12.566));lc=mix(lc,vec3(.45,.75,1.),pow(.5+.5*sin(x*6.283+1.),6.));':'lc=x<.3?mix(vec3(.4,.08,1.),vec3(1.,.04,.62),x/.3):x<.62?mix(vec3(1.,.04,.62),vec3(1.,.36,.05),(x-.3)/.32):x<.8?mix(vec3(1.,.36,.05),vec3(1.,.05,.5),(x-.62)/.18):mix(vec3(1.,.05,.5),vec3(.4,.08,1.),(x-.8)/.2);'}g=vL.y;}
    totalEmissiveRadiance+=lc*g*(.35+.65*dot(diffuseColor.rgb,vec3(.6)))*uN*1.5;}`);};m.customProgramCacheKey=()=>'truss'+kind;
  const me=new THREE.Mesh(K.merge(G),m);me.castShadow=me.receiveShadow=true;this.staticRoot.add(me);
  // truss lamps drift through the same colours as the shader (only needed at night near the bridge)
  const base=LAMPS.used-(ns-1)*2-ns,mid=P((S0+S1)*.5,0,0);this.anim.push((t,pos)=>{if(U.night.value<=.2)return;if(pos&&(pos.x-mid[0])**2+(pos.z-mid[2])**2>1400*1400)return;for(let k=0;k<ns;k++){if(base+k>=LAMPS.n)break;const x=((k+.5)/ns*.9+t*.012)%1,c=LAMPS.c[base+k];if(steel)c.set(.08,.4,.9);else x<.3?c.set(.8,.1,.8):x<.62?c.set(1,.25,.25):x<.8?c.set(1,.35,.1):c.set(.75,.1,.8);c.multiplyScalar(.8);}});}
 // hills far away are drawn sixteen pieces at a time. Same points, same triangles, far fewer things to draw
 // one copy for the middle distance and a coarser one for the horizon
 farLand(IX,m){const G=new Map();for(const c of this.chunks){const k=(c.cx>>2)+'|'+(c.cz>>2);G.has(k)?G.get(k).push(c):G.set(k,[c]);}this.lands=[];const M2=[2,3].map(l=>{const ix=IX[l].array,at=new Map(),us=[];for(const i of ix)if(!at.has(i)){at.set(i,us.length);us.push(i);}return{us,rx:Array.from(ix,i=>at.get(i))};});
  for(const l of G.values()){if(l.length<2)continue;const me=M2.map(({us,rx})=>{const n=us.length,g=new THREE.BufferGeometry(),A=l[0].me.geometry.attributes;for(const k in A){const w=A[k].itemSize,o=new A[k].array.constructor(n*l.length*w);l.forEach((c,j)=>{const a=c.me.geometry.attributes[k].array;for(let i=0;i<n;i++)for(let q=0;q<w;q++)o[(j*n+i)*w+q]=a[us[i]*w+q];});g.setAttribute(k,new THREE.BufferAttribute(o,w,A[k].normalized));}
   const x=new Uint16Array(rx.length*l.length);l.forEach((c,j)=>{for(let i=0;i<rx.length;i++)x[j*rx.length+i]=rx[i]+j*n;});g.setIndex(new THREE.BufferAttribute(x,1));g.computeBoundingSphere();const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.visible=false;this.staticRoot.add(o);return o;});this.lands.push({me,l,v:0});}}
 stat(g,o={}){const m=new THREE.Mesh(g,o.mat||this.pm||(this.pm=mat({side:THREE.FrontSide})));m.castShadow=o.cast??true;m.receiveShadow=true;if(o.p)m.position.set(...o.p);if(o.ry)m.rotation.y=o.ry;if(o.s)m.scale.setScalar(o.s);(o.parent||(o.static?this.staticRoot:this.root)).add(m);return m;}
 inst(g,list,o={}){if(!list.length)return;g.boundingSphere||g.computeBoundingSphere();const br=g.boundingSphere.radius,hasLo=!!g.userData?.lo,tris=(g.index?g.index.count:g.attributes.position.count)/3,cast=o.cast??(br>=1.8);
  if(!o.whole&&list.length>3){const CS=hasLo||cast&&tris>400?220:480,c=new Map();for(const q of list){const k=Math.floor(q[0]/CS)+'|'+Math.floor(q[2]/CS);c.has(k)?c.get(k).push(q):c.set(k,[q]);}if(c.size>1){const G=[];for(const l of c.values()){const m=this.inst(g,l,{...o,cast,whole:1});if(!o.sky)(this.culls||(this.culls=[])).push([m,m.boundingSphere.center,br<4?.42:1]);G.push(m);}return G;}}
  const m=new THREE.InstancedMesh(g,o.mat||this.pm||(this.pm=mat({side:THREE.FrontSide})),list.length);const e=m.instanceMatrix.array;for(let i=0,n=list.length;i<n;i++){const q=list[i],ry=q[3]||0,s=q[4]||1,sy=q[5]?s*q[5]:s,cs=Math.cos(ry)*s,sn=Math.sin(ry)*s,idx=i*16;e[idx]=cs;e[idx+1]=0;e[idx+2]=-sn;e[idx+3]=0;e[idx+4]=0;e[idx+5]=sy;e[idx+6]=0;e[idx+7]=0;e[idx+8]=sn;e[idx+9]=0;e[idx+10]=cs;e[idx+11]=0;e[idx+12]=q[0];e[idx+13]=q[1];e[idx+14]=q[2];e[idx+15]=1;}m.instanceMatrix.needsUpdate=true;m.castShadow=cast;m.receiveShadow=true;m.computeBoundingSphere();(o.parent||this.staticRoot).add(m);return m;}
 // occupied spots, in a 64 m hash so checks stay quick
 clear(x,z,r){if(r>16)return this.occ.every(o=>Math.hypot(o[0]-x,o[1]-z)>o[2]+r);const c=this.oh?.get(Math.floor(x/64)*4096+Math.floor(z/64));if(c)for(const o of c){const dx=o[0]-x,dz=o[1]-z,q=o[2]+r;if(dx*dx+dz*dz<=q*q)return false;}return true;}
 take(x,z,r){const o=[x,z,r];this.occ.push(o);this.oh=this.oh||new Map();const m=r+17;for(let i=Math.floor((x-m)/64);i<=Math.floor((x+m)/64);i++)for(let j=Math.floor((z-m)/64);j<=Math.floor((z+m)/64);j++){const k=i*4096+j;this.oh.has(k)?this.oh.get(k).push(o):this.oh.set(k,[o]);}}
 homesteads(){const cab=[],R=rng(6),put=(e,s,sd,off,l,r=8)=>{const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s),x=q.x-dz*sd*off,z=q.z+dx*sd*off;if(this.dRoad(x,z)<off-5||this.slope(x,z)>.3||!this.clear(x,z,r)||M.shore(x,z)<14)return;this.take(x,z,r);l.push([x,Math.min(this.h(x-5,z),this.h(x+5,z),this.h(x,z-5),this.h(x,z+5))+.5,z,Math.atan2(dz*sd,-dx*sd)]);};
  const along=(ids,gap,f)=>{for(const id of ids)for(const e of EDGES.filter(e=>e.id===id||e.id===id+'x'))for(let s=70+R()*80;s<e.len-60;s+=gap*(.6+R()*.8))f(e,s,R()<.5?-1:1);};
  along(['m2','m3','n1','b0','b4','b4c','d3','d1','n3','k1','k5','l1','l2','l8','l2b','i1','i2','i3','t1','r3','g3','m6'],520,(e,s,sd)=>{for(let k=0;k<2;k++)put(e,s+k*24,sd,20+k*4,cab);});
  this.inst(K.cabin(),cab);const ba=[[],[]],hm=[[],[],[]];let nf=0;along(['p1','p2','p2b','p7','p8','p9','p9b','l5','l4','p0','q1','q2','q6','r0','r1','r2','l0','l3','d2','g2'],430,(e,s,sd)=>{put(e,s,sd,33,ba[nf%2],16);put(e,s+27,sd,22,hm[nf%3],8);nf++;});
  // homes at the end of the side roads you pass
  for(const e of M.DECO){if(e.town||e.len<70)continue;const farm=M.regionAt(...e.pts.at(-1))==='petal';put(e,e.len-14,R()<.5?1:-1,farm?24:15,farm?ba[nf++%2]:R()<.5?cab:hm[nf++%3],farm?14:7);if(e.houses)for(let s=34;s<e.len-16;s+=21)for(const sd of[-1,1])if(R()<.8)put(e,s,sd,15.5,hm[nf++%3],7.4);else if(!farm&&R()<.5)put(e,e.len*.5,-1,15,cab,7);}
  this.inst(K.barn('#d2503f'),ba[0]);this.inst(K.barn('#4a93a0'),ba[1]);hm.forEach((l,i)=>this.inst(K.house(['#fff3d6','#ffd77f','#a3bdf0'][i],['#6a7378','#b05a46','#4f7a8a'][i],'#e8604c',50+i),l));}
 // sea stacks and a clear seaward edge below Lookout Road
 stacks(){const e=EMAP.t0;let k=0;for(let s=60;s<e.len-20;s+=9){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s);const n=[-dz,dx],sd=M.shore(q.x+n[0]*30,q.z+n[1]*30)<M.shore(q.x-n[0]*30,q.z-n[1]*30)?1:-1;for(let o=20;o<80;o+=12){const x=q.x+n[0]*sd*o,z=q.z+n[1]*sd*o;if(M.shore(x,z)>3)this.take(x,z,9);}if(++k%17===5){for(let o=60;o<200;o+=8){const x=q.x+n[0]*sd*o,z=q.z+n[1]*sd*o;if(M.shore(x,z)<-34){this.stat(K.stack(k),{p:[x,-3,z],ry:k,s:1+(k%3)*.35,cast:false,static:1});break;}}}}}
 // guide signs before every junction: which way, which road, which town
 guides(){const S=[];for(const e of EDGES)for(const d of[1,-1]){const t=turns(e.id,d);if(t.length<2||e.len<110)continue;const back=Math.min(64,e.len*.4),s=d>0?e.len-back:back;if(this.spans[e.id]&&s>this.spans[e.id][0]-20&&s<this.spans[e.id][1]+20)continue;const q=M.edgePoint(e,s,{}),v=M.edgeDir(e,s);let p=null;for(const o of[9.4,10.6,12,-9.4,-10.6]){const x=q.x-v[1]*d*o,z=q.z+v[0]*d*o;if(this.dRoad(x,z)>7.5&&this.clear(x,z,1.6)&&this.roadNear(x,z)>6){p=[x,this.h(x,z),z];break;}}if(!p)continue;this.take(p[0],p[2],2);S.push({p,ry:Math.atan2(-v[0]*d,-v[1]*d),t:t.slice(0,4)});}
  const cw=340,ch=196,nc=12,cnt=Math.min(S.length,nc*20);if(!cnt)return;
  const rows=Math.ceil(cnt/nc);let Hc=256;while(Hc<rows*ch&&Hc<4096)Hc<<=1;
  const c=document.createElement('canvas');c.width=4096;c.height=Hc;const x=c.getContext('2d'),pos=[],uv=[],nr=[],ix=[],post=[];x.textBaseline='middle';
  S.slice(0,cnt).forEach((q,i)=>{const X=i%nc*cw,Y=(i/nc|0)*ch;x.fillStyle='#17405a';x.fillRect(X,Y,cw,ch);x.strokeStyle='#fffaf1';x.lineWidth=4;x.strokeRect(X+6,Y+6,cw-12,ch-12);const n=q.t.length,h=(ch-22)/n;q.t.forEach((t,j)=>{const y=Y+11+h*(j+.5),L=leadsTo(t.leg),z=Math.min(30,h*.46);x.save();x.translate(X+36,y);x.rotate(t.ang);x.strokeStyle='#ffd35c';x.lineWidth=5;x.lineCap=x.lineJoin='round';const k=Math.min(15,h*.3);x.beginPath();x.moveTo(0,k);x.lineTo(0,-k);x.moveTo(-k*.7,-k*.3);x.lineTo(0,-k);x.lineTo(k*.7,-k*.3);x.stroke();x.restore();x.fillStyle='#fffaf1';const km=(L.m/1000).toFixed(1);x.textAlign='right';x.font=`700 ${z*.8}px Barlow,sans-serif`;x.fillText(km,X+cw-16,y-h*.13);x.textAlign='left';const f=(t,sz,w,wt,yy)=>{do x.font=`${wt} ${sz}px Barlow,sans-serif`;while(x.measureText(t).width>w&&--sz>9);x.fillText(t,X+66,yy);};f(L.town,z,cw-128,800,y-h*.13);x.fillStyle='#b9d6e4';f(EMAP[t.leg[0]].name,z*.6,cw-90,600,y+h*.27);});
   const W=1.75,H=1.0,cy=q.p[1]+2.35,sn=Math.sin(q.ry),cs=Math.cos(q.ry),b=pos.length/3,fx=sn*.07,fz=cs*.07;for(const [a,u] of[[-W,1],[W,1],[-W,-1],[W,-1]]){pos.push(q.p[0]+cs*a+fx,cy+u*H,q.p[2]-sn*a+fz);nr.push(sn,0,cs);uv.push((X+(a>0?cw:0))/4096,1-(Y+(u<0?ch:0))/Hc);}ix.push(b,b+2,b+1,b+1,b+2,b+3);post.push([q.p[0],q.p[1],q.p[2],q.ry]);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nr,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const T=new THREE.CanvasTexture(c);T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=8;this.staticRoot.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:T,roughness:.7})));
  this.inst(K.merge([K.at(K.cyl(.09,.08,3.6,'#7b868c',8),-1.2,-.3,-.02),K.at(K.cyl(.09,.08,3.6,'#7b868c',8),1.2,-.3,-.02),K.at(K.box(3.6,2.1,.08,'#8d979c'),0,1.3,0)]),post,{cast:false});}
 // roads to other worlds: a tunnel under a green hill once that world is in the build, a gate and a promise until then
 portals(){for(const e of EDGES)if(e.portal){if(portalOpen(e)){roadOut(this,e);continue;}const on=portalOpen(e),nm=(M.worldName(e.portal)==='trail'?'Trailville':M.worldName(e.portal)==='cloud'?'Cloud County':M.worldName(e.portal)).toUpperCase(),s=Math.min(46,e.len*.4),q=M.edgePoint(e,s-7,{}),v=M.edgeDir(e,s-7),l=[];arch(this,e,s,1,{cloud:'#b8743a',trail:'#4f8a4a',hub:'#2f6f9a'}[e.portal]||'#4f8a4a',nm,on?'Straight on through the hill':'Opening soon');
  if(!on){for(const o of[-2.7,0,2.7]){for(const k of[-1,1])l.push(K.at(K.box(.1,1.25,.6,'#e9edf0'),o+k*1.05,0,0));for(let i=0;i<8;i++)for(const y of[.62,1.02])l.push(K.at(K.box(.3,.26,.06,i%2?'#ffffff':'#ff6f59',{sharp:1}),o-1.05+i*.3,y,0));}this.stat(K.merge(l),{p:[q.x,q.y,q.z],ry:Math.atan2(-v[0],-v[1]),static:1});continue;}
  const a=Math.min(82,e.len*.55),A=M.edgePoint(e,a,{}),d=M.edgeDir(e,a),L=e.len-a+14,g=new THREE.Group();g.position.set(A.x,A.y,A.z);g.rotation.y=Math.atan2(d[0],d[1]); // +z runs into the hill
  const sh=new THREE.Shape();sh.moveTo(-15,-2);sh.lineTo(-13,8.6);sh.quadraticCurveTo(0,12.6,13,8.6);sh.lineTo(15,-2);const ho=new THREE.Path();ho.moveTo(-5.4,-2.1);ho.lineTo(-5.4,2.6);ho.absarc(0,2.6,5.4,Math.PI,0,true);ho.lineTo(5.4,-2.1);sh.holes.push(ho);const face=new THREE.ExtrudeGeometry(sh,{depth:1.4,bevelEnabled:false,curveSegments:20});l.push(K.paint(face,'#a79f92',{top:'#d6cfc0'}));for(let i=0;i<=14;i++){const t=Math.PI*i/14;l.push(K.at(K.box(1.25,1.3,.5,i===7?'#f4b740':'#c9c2b4',{b:.06}),Math.cos(t)*6.1,2.6+Math.sin(t)*6.1-.65,-.12,0,0));}
  const G=this.G,gi=(clamp(Math.round((A.z+HALF)/CELL),0,N-1)*N+clamp(Math.round((A.x+HALF)/CELL),0,N-1))*3,c='#'+new THREE.Color(G[gi],G[gi+1],G[gi+2]).getHexString(),R=rng(5);l.push(K.at(K.blob(1,c,c,3,{rough:.1,d:3}),0,-3,L*.52+1,0,0,0,[24,17.5,L*.55]));for(let i=0;i<26;i++){const u=R()*2-1,t=.25+R()*.75;l.push(K.at(K.blob(1.1+R()*1.2,'#4a7a3a','#8fb85a',i,{d:1,sy:.8}),u*17,Math.sqrt(1-u*u*.5)*13.4*Math.sin(Math.PI*(.15+t*.7))-.6,2+t*L*.9));}this.stat(K.merge(l),{parent:g});
  const tg=new THREE.CylinderGeometry(5.35,5.35,L,24,1,true,Math.PI/2,Math.PI);tg.rotateX(-Math.PI/2);tg.translate(0,2.6,L/2+.7);const wl=[-1,1].map(k=>new THREE.PlaneGeometry(L,5).rotateY(-k*Math.PI/2).translate(k*5.35,.1,L/2+.7)),bk=new THREE.PlaneGeometry(12,14).translate(0,3,L+.2);const dark=new THREE.MeshBasicMaterial({color:'#0b1216',side:THREE.DoubleSide,fog:false});for(const q of[tg,...wl,bk])g.add(new THREE.Mesh(q,dark));
  const lm=[];for(let z=6;z<L-2;z+=9)for(const k of[-1,1])lm.push(K.at(K.box(.22,.22,2.2,'#ffd98a',{sharp:1}),k*4.7,5.1,z));g.add(new THREE.Mesh(K.merge(lm),new THREE.MeshBasicMaterial({vertexColors:true,fog:false})));this.staticRoot.add(g);this.gateways=[...(this.gateways||[]),{e,a}];for(let u=a;u<e.len;u+=10){const p=M.edgePoint(e,u,{});this.take(p.x,p.z,17);}this.take(A.x,A.z,17);}}
 landmarks(){this.guides();this.portals();const T0=this.h(...PLAZA);this.stat(K.lanternTower(),{p:[PLAZA[0],T0+.6,PLAZA[1]],static:1});this.glass=new THREE.Mesh(K.lanternGlass(),new THREE.MeshBasicMaterial({vertexColors:true}));this.glass.position.set(PLAZA[0],T0+.6,PLAZA[1]);this.staticRoot.add(this.glass);
  // banner gate on Lantern Street
  {const e=EMAP.c2,q=M.edgePoint(e,34,{}),[dx,dz]=M.edgeDir(e,34);const g=new THREE.Group();g.position.set(q.x,q.y,q.z);g.rotation.y=Math.atan2(-dx,-dz);const l=[];for(const s of[-1,1])l.push(K.at(K.cyl(.7,.55,8.2,'#b5764a',8,{top:'#d19a63'}),s*6,-.4,0),K.at(K.box(2,1.2,2,'#8b8781'),s*6,-.4,0),K.at(K.conifer({h:4,r:1.3,layers:4,bare:.05}),s*8.4,-.3,0));l.push(K.rod([-7.4,7.4,0],[7.4,7.4,0],.4,'#8f5a38'),K.at(K.ball(.6,'#f4b740'),-6,8.1,0),K.at(K.ball(.6,'#f4b740'),6,8.1,0));this.stat(K.merge(l),{parent:g});
   const c=document.createElement('canvas');c.width=1024;c.height=192;const x=c.getContext('2d');x.fillStyle='#12352f';x.fillRect(0,0,1024,192);x.fillStyle='#ff6f59';x.fillRect(0,164,1024,28);x.fillStyle='#fff6e5';x.font='800 94px "Bricolage Grotesque Variable",sans-serif';x.textAlign='center';x.textBaseline='middle';x.letterSpacing='4px';x.fillText('GRAND CYCLISSIMO',512,86,980);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
   for(const r of[0,Math.PI]){const b=new THREE.Mesh(new THREE.PlaneGeometry(10.6,2),new THREE.MeshStandardMaterial({map:t,roughness:.8}));b.position.set(0,6.1,r?-.08:.08);b.rotation.y=r;g.add(b);}this.staticRoot.add(g);this.gate=g;}
  {const e=EMAP.k0;for(let s=60;s<500;s+=8){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s);let ok=0;for(const sd of[1,-1]){const x=q.x-dz*sd*19,z=q.z+dx*sd*19;if(this.clear(x,z,9)&&this.dRoad(x,z)>14&&this.slope(x,z)<.3&&M.shore(x,z)>16){this.stat(K.goldpan(),{p:[x,this.h(x,z)+.4,z],ry:Math.atan2(-dx*.7+dz*sd*.7,-dz*.7-dx*sd*.7),mat:this.pm2||(this.pm2=mat({side:THREE.DoubleSide})),static:1});this.take(x,z,9);ok=1;break;}}if(ok)break;}}
  // waterfront piers
  {const e=EMAP.h3,l=[];for(const s of[60,120]){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s);let sd=M.shore(q.x-dz*40,q.z+dx*40)<M.shore(q.x+dz*40,q.z-dx*40)?1:-1;const nx=-dz*sd,nz=dx*sd;let o=9;while(o<220&&M.shore(q.x+nx*o,q.z+nz*o)>2)o+=2;if(o>=220)continue;const len=70;for(let k=0;k<len;k+=3){const x=q.x+nx*(o+k-6),z=q.z+nz*(o+k-6);l.push(K.at(K.box(5,.3,2.8,k%2?'#b99b7c':'#ab8c6d',{sharp:1}),x,2.2,z,0,Math.atan2(nx,nz)));if(k%9===0)for(const w of[-2.6,2.6])l.push(K.at(K.cyl(.28,.24,7,'#6b4a35',7),x-nz*w,-4,z+nx*w));}
    for(const w of[-6,6])for(const k of[30,52]){this.bob(K.sailboat(['#ff6f59','#f4b740','#4ea09a','#e35d9a'][(k+w+s)&3]),q.x+nx*(o+k)-nz*w,q.z+nz*(o+k)+nx*w,Math.atan2(nx,nz));}}this.stat(K.merge(l),{static:1});}
  const f=this.stat(K.ferry(),{cast:false});this.anim.push((t,pos)=>{if(pos&&(pos.x+960)**2+(pos.z-690)**2>2600*2600){f.visible=false;return;}f.visible=true;const a=t*.012;f.position.set(-960+Math.cos(a)*430,.4+Math.sin(t*.7)*.15,690+Math.sin(a)*200);f.rotation.y=Math.atan2(-Math.sin(a)*430,Math.cos(a)*200);f.rotation.z=Math.sin(t*.5)*.012;});
  const R=rng(9);for(let i=0;i<16;i++){const x=-1700+R()*1450,z=300+R()*700;if(M.shore(x,z)<-60)this.bob(K.sailboat(['#ff6f59','#fff3df','#f4b740','#7cd3e0'][i%4]),x,z,R()*6,1.3);}
  const wh=this.stat(K.whale(),{s:1.3,cast:false});this.anim.push((t,pos)=>{if(pos&&(pos.x+820)**2+(pos.z-520)**2>2200*2200){wh.visible=false;return;}const T=t%26,u=T/4.2;wh.visible=u<1;if(!wh.visible)return;const a=Math.floor(t/26)*2.1;wh.position.set(-820+Math.cos(a)*180,-6+15*Math.sin(Math.PI*Math.min(1,u)),520+Math.sin(a)*90);wh.rotation.set(-1.25+u*2.3,a,.25);});
  // lighthouse
  {let bx=null;const e=EMAP.t1;for(let s=300;s<1200;s+=20){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s);for(const sd of[-1,1])for(let o=40;o<260;o+=8){const x=q.x-dz*sd*o,z=q.z+dx*sd*o,sh=M.shore(x,z);if(x<q.x&&sh>16&&sh<40&&this.h(x,z)>2){const v=-Math.abs(o-80);if(!bx||v>bx[2])bx=[x,z,v];}}}
   if(bx){const y=this.h(bx[0],bx[1]);this.stat(K.lighthouse(),{p:[bx[0],y+.6,bx[1]],s:1.25,static:1});this.take(bx[0],bx[1],26);this.lh=bx;}}
  // sea stacks
  {const g=[1,2,3,4].map(i=>K.stack(i)),L=[[],[],[],[]];for(let i=0;i<4200;i++){const x=-3700+R()*1100,z=-2900+R()*7600,s=M.shore(x,z);if(s>-45||s<-330||!this.clear(x,z,30))continue;if(z>1250&&z<2300&&x>-2900)continue;if(this.dRoad(x,z)<60)continue;if(this.br&&Math.hypot(x+2350,z-1560)<330)continue;this.take(x,z,30);const k=L.reduce((a,b)=>a+b.length,0);if(k>64)break;L[k%4].push([x,0,z,R()*6,.55+R()*1.0]);}g.forEach((q,i)=>this.inst(q,L[i],{cast:false}));}
  // fallen elder you ride under
  {const e=EMAP.m2,s=e.len*.25,q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s),P=(o,y)=>[q.x-dz*o,q.y+y,q.z+dx*o];const l=[K.rod(P(-26,5.6),P(24,10),2.3,'#6a7f3c',{r1:1.5,seg:14,top:'#8a6248'})];for(let i=0;i<13;i++)l.push(K.at(K.blob(1.5,'#4e7a2c','#a4c750',i,{d:1,sy:.45}),...P(-22+i*3.6,8.1+i*.3)));for(let i=0;i<9;i++)l.push(K.at(K.paint(new THREE.ConeGeometry(.35,2+i%3,6),'#7e9c42',{top:'#b8cc6a'}),...P(-14+i*3.3,3.9+i*.33),Math.PI));l.push(K.at(K.rock(3,'#5f6a50','#8fa85a'),...P(-24,1),0,0,0,5),K.at(K.rock(5,'#5f6a50','#8fa85a'),...P(22,3),0,0,0,[5,8,5]));this.stat(K.merge(l),{static:1});this.take(q.x-dz*-24,q.z+dx*-24,9);this.take(q.x-dz*22,q.z+dx*22,9);}
  // the shy neighbour
  {const e=EMAP.m2,s=e.len*.37,q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s),x=q.x-dz*13,z=q.z+dx*13;const g=new THREE.Group();g.position.set(x,this.h(x,z),z);g.rotation.y=Math.atan2(q.x-x,q.z-z);this.stat(K.sasquatch(),{parent:g});const arm=this.stat(K.sasquatchArm(),{parent:g,p:[.75,2.6,0]});this.root.add(g);this.take(x,z,4);this.anim.push((t,pos)=>{if(pos&&(pos.x-x)**2+(pos.z-z)**2>350*350)return;arm.rotation.z=Math.sin(t*4)*.35-.1;});}
  // turbines: towers + one instanced rotor mesh for all rotors
  {const l=[],rot=[],e=EMAP.r2,tg=K.turbine(),rg=K.rotor(),ca=Math.cos(-.8),sa=Math.sin(-.8);let sx=0,sz=0;
   for(let s=250,i=0;s<e.len-200;s+=250,i++){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s),o=(i%2?-1:1)*(70+R()*50),x=q.x-dz*o,z=q.z+dx*o;if(this.dRoad(x,z)<35)continue;const y=this.h(x,z);l.push([x,y-.5,z,-.8]);const rx=x+sa*2.9,ry=y+51.7,rz=z+ca*2.9;rot.push([rx,ry,rz,R()*6]);sx+=rx;sz+=rz;this.take(x,z,8);}
   this.inst(tg,l);
   if(rot.length){const rm=new THREE.InstancedMesh(rg,this.pm||(this.pm=mat({side:THREE.FrontSide})),rot.length);rm.castShadow=false;rm.receiveShadow=true;rm.frustumCulled=false;rm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const cx=sx/rot.length,cz=sz/rot.length,ea=rm.instanceMatrix.array,upd=t=>{for(let i=0;i<rot.length;i++){const q=rot[i],b=t*.9+q[3],cb=Math.cos(b),sb=Math.sin(b),o=i*16;ea[o]=ca*cb;ea[o+1]=sb;ea[o+2]=-sa*cb;ea[o+3]=0;ea[o+4]=-ca*sb;ea[o+5]=cb;ea[o+6]=sa*sb;ea[o+7]=0;ea[o+8]=sa;ea[o+9]=0;ea[o+10]=ca;ea[o+11]=0;ea[o+12]=q[0];ea[o+13]=q[1];ea[o+14]=q[2];ea[o+15]=1;}rm.instanceMatrix.needsUpdate=true;};
    upd(0);this.staticRoot.add(rm);this.anim.push((t,pos)=>{if(pos&&(pos.x-cx)**2+(pos.z-cz)**2>2400*2400){rm.visible=false;return;}rm.visible=true;upd(t);});}}
  // hot air balloons
  [[250,1800,['#ff6f59','#fff3df']],[700,2350,['#f4b740','#e35d9a']],[-200,2350,['#2f8a8a','#fff3df']],[480,2700,['#8db548','#f4b740']],[1100,1900,['#7f9bd8','#ff6f59','#fff3df']]].forEach(([x,z,c],i)=>{const b=this.stat(K.balloon(c),{cast:false});this.anim.push((t,pos)=>{if(pos&&(pos.x-x)**2+(pos.z-z)**2>3200*3200){b.visible=false;return;}b.visible=true;b.position.set(x+Math.sin(t*.02+i)*60,62+i*13+Math.sin(t*.2+i*2)*4,z+Math.cos(t*.017+i)*50);});});
  // crater lake and batched GPU-animated steam
  {const cy=this.h(1900,-1950);const lk=new THREE.Mesh(new THREE.CircleGeometry(305,64).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#39c6b8',roughness:.12,metalness:.1}));lk.position.set(1900,cy+16,-1950);this.staticRoot.add(lk);
   const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);
   const sg=new THREE.InstancedBufferGeometry(),bp=new THREE.PlaneGeometry(1,1);sg.index=bp.index;sg.attributes.position=bp.attributes.position;sg.attributes.uv=bp.attributes.uv;
   const spData=new Float32Array(22*3);for(let i=0;i<22;i++){spData[i*3]=R();spData[i*3+1]=R()*40-20;spData[i*3+2]=R()*40-20;}
   sg.setAttribute('aSp',new THREE.InstancedBufferAttribute(spData,3));sg.instanceCount=22;sg.boundingSphere=new THREE.Sphere(new THREE.Vector3(1930,cy+101,-1960),200);
   const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),uMap:{value:t},uT:U.time,uBase:{value:new THREE.Vector3(1900,cy+16,-1950)}},
    vertexShader:'attribute vec3 aSp;uniform float uT;uniform vec3 uBase;varying vec2 vUv;varying float vA;\n#include <fog_pars_vertex>\nvoid main(){vUv=uv;float u=fract(uT*.035+aSp.x);vA=.42*sin(3.14159265*u);vec3 ctr=uBase+vec3(aSp.y+u*60.,u*170.,aSp.z-u*20.);vec4 mvPosition=modelViewMatrix*vec4(ctr,1.);mvPosition.xy+=position.xy*(26.+u*85.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader:'uniform sampler2D uMap;varying vec2 vUv;varying float vA;\n#include <fog_pars_fragment>\nvoid main(){vec4 c=texture2D(uMap,vUv);gl_FragColor=vec4(c.rgb,c.a*vA);\n#include <fog_fragment>\n}'});
   this.staticRoot.add(new THREE.Mesh(sg,sm));}}
 bob(g,x,z,ry,s=1){const m=this.stat(g,{p:[x,0,z],ry,s,cast:false,mat:this.pm2||(this.pm2=mat({side:THREE.DoubleSide}))});const p=x*.1+z*.07;this.anim.push((t,pos)=>{if(pos&&(pos.x-x)**2+(pos.z-z)**2>1600*1600){m.visible=false;return;}m.visible=true;m.position.y=.15+Math.sin(t*.9+p)*.14;m.rotation.z=Math.sin(t*.7+p)*.05;});}
 initSp(s){if(s._init)return;s._init=1;s.sh=s.cast??!NO_SHADOW.has(s.id);s.shR=Math.min(s.near,s.id==='elder'?88:76);s.shR2=s.shR*s.shR;s.near2=s.near*s.near;s.far2=(s.far+20)*(s.far+20);
  s.i0.castShadow=false;s.i0.receiveShadow=true;s.i0.visible=false;s.i1.visible=false;
  s.i0.instanceColor?.setUsage(THREE.DynamicDrawUsage);s.i1.instanceColor?.setUsage(THREE.DynamicDrawUsage);
  if(s.i0.parent!==this.staticRoot)this.staticRoot.add(s.i0);if(s.i1.parent!==this.staticRoot)this.staticRoot.add(s.i1);
  if(s.sh&&!s.i0s){const ms=new THREE.InstancedMesh(s.g0,s.m0,480);ms.frustumCulled=false;ms.count=0;ms.visible=false;ms.castShadow=true;ms.receiveShadow=true;ms.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(480*3),3);ms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);ms.instanceColor.setUsage(THREE.DynamicDrawUsage);this.staticRoot.add(ms);s.i0s=ms;}}
 species(){const S=this.sp=[];const far=this.far=this.q.far,near=this.near=this.q.near;const add=(id,g0,g1,sway,o={})=>S.push({id,g0,g1,sway,list:[],...o});
  const L1=(r,h,c,t,bare=.12)=>{const l=[];for(let i=0;i<3;i++){const a=i/3;const g=new THREE.ConeGeometry(r*(1-a*.8)*1.02,h*(.5-a*.08),6,1,true);g.translate(0,h*(bare+.24+a*.62*(1-bare)),0);l.push(K.paint(g,c,{top:t}));}return K.merge(l);};
  const B1=(r,h,c,t,tr)=>K.merge([K.at(K.cyl(.3,.2,h*.6,tr||'#7a5a45',4,{open:1}),0,0,0),K.at(K.blob(r,c,t,3,{d:0,sy:.95,rough:.15}),0,h*.5+r*.65,0)]);
  this.kinds(add,L1,B1);
  for(const s of S){s.near=near*(s.nearK||1);s.far=far*(s.farK||1);const cap=s.id==='elder'?700:9000;s.m0=mat({sway:s.sway,side:THREE.DoubleSide,idle:K.IDLE[s.id]});s.m1=mat({sway:s.sway,fade:s.far,side:THREE.DoubleSide});
   s.i0=new THREE.InstancedMesh(s.g0,s.m0,1200);s.i1=new THREE.InstancedMesh(s.g1,s.m1,cap);for(const m of[s.i0,s.i1]){m.frustumCulled=false;m.count=0;m.visible=false;m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*3),3);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.instanceColor.setUsage(THREE.DynamicDrawUsage);this.staticRoot.add(m);}this.initSp(s);}}
 kinds(add,L1,B1){
  add('fir',K.conifer({h:16,r:3.3,layers:8,color:'#2a7355',tip:'#74bd66',seed:1}),L1(3.3,16,'#2c7556','#66ad5f'),.0045);
  add('fir2',K.conifer({h:21,r:3.6,layers:9,color:'#23644f',tip:'#62ab68',seed:2}),L1(3.6,21,'#276852','#5a9f63'),.004);
  add('cedar',K.conifer({h:18,r:4.3,layers:7,color:'#2c6238',tip:'#8db64e',seed:3,droop:1.5,bare:.1}),L1(4.3,18,'#33693b','#7aa64c'),.004);
  add('snowfir',K.conifer({h:12,r:2.5,layers:7,color:'#24584a',tip:'#8fb9a0',snow:.75,seed:4,bare:.05}),L1(2.5,12,'#3f7265','#d9ebe6',.05),.003);
  add('elder',K.elder(3),K.elder(3,1),.0008,{nearK:1.5});
  add('maple',K.broadleaf({h:9,r:3.2,color:'#469a40',top:'#b6e566',seed:3}),B1(3.9,9,'#4a8a3d','#98c856'),.006);
  add('gold',K.broadleaf({h:9.5,r:3.1,color:'#c4622c',top:'#ffc94a',seed:5}),B1(3.8,9.5,'#cc6e30','#f7bb48'),.006);
  add('blossom',K.broadleaf({h:7,r:2.6,color:'#e07fa8',top:'#ffe0ea',seed:8}),B1(3.1,7,'#e08db0','#ffd6e4'),.006);
  add('mossmaple',K.broadleaf({h:12,r:4,color:'#4a7a2b',top:'#c0d85a',seed:6,trunk:'#5f7a35',moss:1,n:7}),B1(4.8,12,'#54842f','#aecb54','#5f7a35'),.005);
  add('poplar',K.merge([K.cyl(.22,.12,5,'#8a6a52',7),K.at(K.blob(1.5,'#4f8f3a','#b9de62',4,{sy:3.6,rough:.12}),0,6.6,0)]),K.at(K.blob(1.5,'#549440','#aed55c',4,{d:0,sy:3.6,rough:.05}),0,6.6,0),.006);
  add('vine',K.vine(),K.at(K.box(4.9,.95,.8,'#5c9a3c',{top:'#a3d054',sharp:1}),0,.6,0),.01,{farK:.62,nearK:.42});
  add('cow',K.cow(1),K.at(K.box(1,1,2,'#fbf6ee',{top:'#ffffff'}),0,.5,0),0,{farK:.4,nearK:.8});add('brown',K.cow(0),K.at(K.box(1,1,2,'#d8a883'),0,.5,0),0,{farK:.4,nearK:.8});add('sheep',K.sheep(),K.at(K.box(.8,.8,1.2,'#fffdf6'),0,.3,0),0,{farK:.35,nearK:.8});add('deer',K.deer(),K.at(K.box(.5,.7,1.4,'#c08a56'),0,.7,0),0,{farK:.35,nearK:.8});
  add('pondo',K.conifer({h:17,r:3.1,layers:6,color:'#44663a',tip:'#a5b862',trunk:'#b5683f',bare:.36,seed:9,droop:.3,pow:.7}),K.merge([K.cyl(.35,.2,8,'#b5683f',4,{open:1}),L1(3.1,17,'#4b6d3d','#93a95a',.34)]),.004);
  add('sage',K.sage(),K.at(K.blob(.55,'#7b8b6d','#bcc79e',2,{d:0}),0,.3,0),.02,{farK:.35});
  add('rock',K.rock(2),K.rock(2,undefined,undefined,{d:0}),0);add('redrock',K.rock(7,'#8a5a44','#d29a6c'),K.rock(7,'#8a5a44','#c98f64',{d:0}),0);add('mossrock',K.rock(4,'#5c6652','#93b04f'),K.rock(4,'#5c6652','#88a44c',{d:0}),0);
  add('basalt',K.basalt(3),K.basalt(3,9),0);add('log',K.driftlog(),K.rod([-3,.3,0],[3,.45,.4],.42,'#c4b7a5',{seg:4}),0,{farK:.5});
 }
 scatter(){const R=rng(1234),idx=Object.fromEntries(this.sp.map((s,i)=>[s.id,i]));const CS=128,CN=Math.ceil(HALF*2/CS);this.CS=CS;this.CN=CN;this.cells=Array.from({length:CN*CN},()=>[]);
  // coarse distance to road
  const g=32,G=Math.ceil(HALF*2/g),cd=new Float32Array(G*G).fill(999);for(const e of EDGES)for(let i=0;i<=e.n;i+=3){const a=(e.X[i]+HALF)/g|0,b=(e.Z[i]+HALF)/g|0;for(let q=-9;q<=9;q++)for(let p=-9;p<=9;p++){const x=a+p,z=b+q;if(x<0||z<0||x>=G||z>=G)continue;const d=Math.hypot(p,q)*g,k=z*G+x;if(d<cd[k])cd[k]=d;}}
  const NODE_LIST=Object.values(NODES),NL=NODE_LIST.length;
  const nearNode=(x,z)=>{for(let i=0;i<NL;i++){const q=NODE_LIST[i],dx=q[0]-x,dz=q[1]-z;if(dx*dx+dz*dz<361)return true;}return false;};
  const w=new Float64Array(M.NR);let tot=0;const put=(sp,x,z,s,sy=0)=>{const y=this.h(x,z)+sy;const cx=clamp((x+HALF)/CS|0,0,CN-1),cz=clamp((z+HALF)/CS|0,0,CN-1);const t=.86+R()*.28;this.cells[cz*CN+cx].push([idx[sp],x,y,z,R()*6.283,s,t*(.95+R()*.1),t,t*(.95+R()*.1)]);tot++;};
  const st=8.5,n=HALF*2/st|0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=-HALF+(i+R())*st,z=-HALF+(j+R())*st;const cdv=cd[clamp((z+HALF)/g|0,0,G-1)*G+clamp((x+HALF)/g|0,0,G-1)];const keep=cdv<130?1:cdv<290?.5:.1;const u=R();if(u>keep)continue;const h=this.h(x,z);if(h<2.6||h<(this.wetAt?.(x,z)??-9))continue;const d=this.dRoad(x,z);if(d<9.5||d<17&&nearNode(x,z)||d<15&&this.roadNear(x,z)<9)continue;const cy=M.city(x,z);const s=M.shore(x,z);const sl=this.slope(x,z);
   M.regionWeights(x,z,w);let k=0,r=R();for(;k<M.NR-1;k++){r-=w[k];if(r<0)break;}const reg=RK[k];const cl=fbm(x*.008,z*.008,3)*.5+.5,q=R(),v=R();const o={x,z,h,d,s,sl,reg,cl,q,v,cy,w,put,R};this.plant(o);}
  this.rows(put,R);
  // precompute cos(ang)*scale and sin(ang)*scale after rows() finishes adjusting vineyard orientations
  for(let ci=0;ci<this.cells.length;ci++){const cell=this.cells[ci];for(let k=0;k<cell.length;k++){const q=cell[k],S=q[5];q.push(Math.cos(q[4])*S,Math.sin(q[4])*S);}}
  this.trees=tot;}
 plant({x,z,h,d,s,sl,reg,cl,q,v,cy,put,R}){if(x<-2000&&s<70&&h<8){if(q<.02&&s>6)put('log',x,z,.7+v*.8);return;}
   if(!this.clear(x,z,3.2))return;const big=.72+v*.6;
   if(cy){if(d<12||cy.street||s<14)return;if(q<(cy.park?.3:cy.c<430?.05:.1))put(['maple','gold','blossom','maple','alder0'][v*5|0]==='alder0'?'maple':['maple','gold','blossom','maple','maple'][v*5|0],x,z,.62+R()*.4);}
   else if(reg==='port'){if(d<13)return;if(q<.2*(.5+cl))put(['maple','gold','blossom','fir','maple'][v*5|0],x,z,.7+R()*.4);}
   else if(reg==='moss'){if(sl>.9)return;if(q<.05&&d>14)put('elder',x,z,.75+v*.4,-.5);else if(q<.12+cl*.42)put(['cedar','fir2','mossmaple','fir','cedar'][v*5|0],x,z,big);else if(q>.996&&d<60)put('deer',x,z,1);else if(q<.66)put('mossrock',x,z,.5+v*v*2);}
   else if(reg==='kettle'){if(h>385||sl>1)return;const dn=h>300?.08:h>200?.2:.42;if(q<dn*(.35+cl))put(h>250?'snowfir':h>175&&v<.6?'snowfir':['fir','fir2','fir','gold'][v*4|0],x,z,big*(h>250?.75:1));else if(q>.955)put('rock',x,z,.7+v*v*4);}
   else if(reg==='rim'){const f=fieldKind(x,z);if(d>14&&d<120&&f&&f<3&&sl<.4)return;if(q<.09*(.4+cl)&&sl<.7)put(['maple','poplar','gold','maple','fir'][v*5|0],x,z,.75+R()*.45);else if(f===3&&q>.94&&d<90&&sl<.35)put('sheep',x,z,.95+v*.2);else if(q>.985)put('rock',x,z,.6+v*v*2);}
   else if(reg==='petal'){const f=this.F[clamp(Math.round((z+HALF)/CELL),0,N-1)*N+clamp(Math.round((x+HALF)/CELL),0,N-1)];const fk=fieldKind(x,z);if(fk===3&&d>15&&d<110&&q<.07){put(v<.7?'cow':'brown',x,z,1.05+v*.2);return;}if(f>0||fk&&!(M.rolls(x,z)>.3&&q<.012)){return;}if(q<.3&&d>12)put(['maple','gold','fir','blossom'][v*4|0],x,z,.7+R()*.4);}
   else if(reg==='maybe'){if(h>690||sl>1.1)return;const dn=h>560?.07:h>420?.18:.4;if(q<dn*(.35+cl))put(h>430?'snowfir':h>300&&v<.4?'snowfir':['fir','fir2','fir','cedar'][v*4|0],x,z,big*(h>560?.6:h>430?.8:1));else if(q>.965)put('rock',x,z,.7+v*v*4);else if(q>.962&&d<60)put('deer',x,z,1);}
   else if(reg==='lake'){if(sl>.9||s<16)return;if(q<.17*(.3+cl*1.2))put(['fir','gold','maple','fir2','cedar'][v*5|0],x,z,big*.92);else if(q>.985)put('mossrock',x,z,.5+v*1.4);else if(q>.98&&d<80&&sl<.25)put(v<.5?'sheep':'deer',x,z,1);}
   else if(reg==='isle'){if(sl>.9||s<26)return;if(q<.1*(.4+cl))put(['pondo','fir','blossom','pondo'][v*4|0],x,z,big*.8);else if(q>.955)put(v<.5?'rock':'sage',x,z,.6+v*1.4);}
   else{if(sl>.9||(s<170&&x<-2300&&v>.07))return;if(q<.2*(.4+cl))put(['fir','cedar','fir2'][v*3|0],x,z,big*.85);else if(q>.97)put('rock',x,z,.6+v*2);}
 }
 rows(put,R){const CS=this.CS,CN=this.CN;
  // orchard rows on Orchard Road
  {const e=EMAP.p3;for(let s=360;s<e.len-120;s+=9)for(const sd of[-1,1])for(let o=16;o<70;o+=10){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s),x=q.x-dz*sd*o,z=q.z+dx*sd*o;if(this.dRoad(x,z)>13&&this.clear(x,z,4))put((s/72|0)%2?'blossom':'maple',x,z,.5+R()*.08);}}
  // vineyards follow the same field blocks as the tulips, near the road
  for(const e of EDGES){if(![0,.25,.5,.75,1].some(f=>{const k=f*e.n|0;return M.regionAt(e.X[k],e.Z[k])==='rim';}))continue;const seen=this.vs||(this.vs=new Set());for(let s=20;s<e.len-20;s+=5){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s);for(const sd of[-1,1])for(let o=15;o<92;o+=4.4){const x0=q.x-dz*sd*o,z0=q.z+dx*sd*o,u=Math.round(fieldU(x0,z0)/4.6),v=Math.round((-x0*FS+z0*FC)/5),k=u*100000+v;if(seen.has(k))continue;seen.add(k);const U=u*4.6,V=v*5,x=U*FC-V*FS,z=U*FS+V*FC;const f=fieldKind(x,z);if(!f||f>2||M.regionAt(x,z)!=='rim'||this.dRoad(x,z)<14||this.slope(x,z)>.42||!this.clear(x,z,4)||M.city(x,z))continue;put('vine',x,z,1);const c=this.cells[clamp((z+HALF)/CS|0,0,CN-1)*CN+clamp((x+HALF)/CS|0,0,CN-1)].at(-1);c[4]=-FA-Math.PI/2;}}}
  // street trees
  for(const id of CITY_E){const e=EMAP[id];if(this.spans[id]||e.hill)continue;for(let s=24;s<e.len-22;s+=13)for(const sd of[-1,1]){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s),cb=this.cafes?.port;if(cb&&Math.hypot(q.x-dz*sd*8.1-cb.x,q.z+dx*sd*8.1-cb.z)<21)continue;if(this.roadNear(q.x-dz*sd*8.1,q.z+dx*sd*8.1)>7.8)put((s/13|0)%5===0?'blossom':'maple',q.x-dz*sd*8.1,q.z+dx*sd*8.1,.5+R()*.08,.2);}}
 }
 // near ground cover follows the rider
 ground(){const mk=(g,cap,sway)=>{const m=new THREE.InstancedMesh(g,mat({sway,fade:this.q.grass,side:THREE.DoubleSide,rim:0}),cap);m.frustumCulled=false;m.count=0;m.visible=false;m.receiveShadow=true;m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.instanceColor.setUsage(THREE.DynamicDrawUsage);this.staticRoot.add(m);return m;};
  const c=Math.round(7000*(this.q.grass/60)**2);this.gc=this.tufts(mk,c);if(this.q.post&&M.W!=='trail')this.verge=new Verge(this,mk,this.q);}
 tufts(mk,c){return{grass:mk(K.tuft('#86b852','#c4e27c',26,.32),c,.16),dry:mk(K.tuft('#c9a968','#efd996',20,.32),c,.16),lush:mk(K.tuft('#4f8a38','#93c955',24,.4),c,.12),fern:mk(K.fern(),c,.05),pink:mk(K.tuft('#74a548','#bfdf78',8,.36,'#ff8bc2'),1500,.16),yel:mk(K.tuft('#74a548','#bfdf78',8,.36,'#ffd24a'),1500,.16),blue:mk(K.tuft('#74a548','#bfdf78',8,.42,'#8f8bea'),1500,.16),tulip:mk(K.tulip(),9000,.1)};}
 fillGround(px,pz){const R=this.q.grass,R2=R*R,st=this.q.gstep,g=this.gc,w=this._gw||(this._gw=new Float64Array(M.NR)),cn=this._gcn||(this._gcn={});for(const k in g)cn[k]=0;const tc=this._tc||(this._tc=TULIP.map(col));
  const put=(k,x,z,s,a,r=1,gg=1,b=1)=>{const m=g[k],i=cn[k];if(i>=m.instanceMatrix.count)return;cn[k]=i+1;const y=this.h(x,z),e=m.instanceMatrix.array,o=i*16,c=Math.cos(a)*s,q=Math.sin(a)*s;e[o]=c;e[o+1]=0;e[o+2]=-q;e[o+3]=0;e[o+4]=0;e[o+5]=s;e[o+6]=0;e[o+7]=0;e[o+8]=q;e[o+9]=0;e[o+10]=c;e[o+11]=0;e[o+12]=x;e[o+13]=y-.03;e[o+14]=z;e[o+15]=1;const C=m.instanceColor.array,o3=i*3;C[o3]=r;C[o3+1]=gg;C[o3+2]=b;};
  const i0=Math.floor((px-R)/st),i1=Math.ceil((px+R)/st),j0=Math.floor((pz-R)/st),j1=Math.ceil((pz+R)/st),sowA={x:0,z:0,y:0,d:0,k:0,v:0,q:0,s:0,a:0,t:0,put,w},NR1=M.NR-1;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const h1=hash2(i,j),h2=hash2(i+7919,j),x=(i+h1)*st,z=(j+h2)*st,dx=x-px,dz=z-pz;if(dx*dx+dz*dz>R2)continue;const d=this.dRoad(x,z);if(d<13&&this.roadNear(x,z)<(this.paved(x,z)?9:5.9))continue;const cy=M.city(x,z);if(cy&&(cy.street||cy.c<440&&!cy.park))continue;const y=this.h(x,z);if(y<2.8)continue;M.regionWeights(x,z,w);if(y>(this.tundra?this.tundra(w):w[6]>.4?640:330))continue;let k=0,r=hash2(i,j+5381);for(;k<NR1;k++){r-=w[k];if(r<0)break;}
   const v=hash2(i+31,j+77),q=hash2(i-11,j+3);sowA.x=x;sowA.z=z;sowA.y=y;sowA.d=d;sowA.k=k;sowA.v=v;sowA.q=q;sowA.s=.75+v*.8;sowA.a=v*40;sowA.t=.88+q*.24;this.sow(sowA);}
  this.sowRows(put,px,pz,w,R,tc);
  for(const k in g)syncInst(g[k],cn[k]);}
 sow({x,z,y,d,k,v,q,s,a,t,put}){if(k===4&&d>13&&this.F[clamp(Math.round((z+HALF)/CELL),0,N-1)*N+clamp(Math.round((x+HALF)/CELL),0,N-1)]>.4)return;
   if(M.shore(x,z)<50&&y<6){if(q<.12)put('dry',x,z,s*1.3,a,t,t,t);return;}
   if(k===1){if(q<.42)put('fern',x,z,s*1.1,a,t,t,t);else if(q<.85)put('lush',x,z,s,a,t,t,t);}
   else if(k===3){if(q<.42)put('grass',x,z,s,a,t*1.08,t,t*.8);else if(q<.6)put('dry',x,z,s,a,t,t,t);else if(q<.7)put(v<.5?'yel':'blue',x,z,s,a);}
   else if(k===2){const l=y>230?.35:.8;if(q<l*.86)put('grass',x,z,s,a,t,t,t);else if(q<l)put(v<.5?'blue':'pink',x,z,s,a);}
   else if(k===6){const l=y>480?.25:.75;if(q<l*.8)put('grass',x,z,s,a,t*.95,t,t);else if(q<l)put(v<.5?'blue':'pink',x,z,s,a);}
   else if(k===5||k===8){if(q<.5)put('grass',x,z,s*1.15,a,t,t*.96,t*.8);else if(q<.62)put('dry',x,z,s*1.3,a);else if(q<.65)put('yel',x,z,s,a);}
   else{if(q<.74)put('grass',x,z,s,a,t,t,t);else if(q<.86)put(['pink','yel','blue'][v*3|0],x,z,s,a);}}
 sowRows(put,px,pz,w,R,tc){
  // tulip rows aligned to the painted stripes
  if(M.regionAt(px,pz)==='petal'||w[4]>.2){const T=Math.min(48,R),T2=T*T;const u0=fieldU(px,pz),v0=-px*FS+pz*FC;for(let u=Math.floor((u0-T)/1.5)*1.5;u<u0+T;u+=1.5)for(let v=Math.floor((v0-T)/1.0)*1.0;v<v0+T;v+=1.0){const uu=u+.75,x=uu*FC-v*FS,z=uu*FS+v*FC;if((x-px)**2+(z-pz)**2>T2)continue;const f=this.F[clamp(Math.round((z+HALF)/CELL),0,N-1)*N+clamp(Math.round((x+HALF)/CELL),0,N-1)];if(f<.5||this.dRoad(x,z)<12||Math.abs(((uu/12)%1+1)%1-.5)>.46)continue;const c=tc[((Math.floor(uu/12)%6)+6)%6];put('tulip',x,z,.95+hash2(u*2|0,v|0)*.25,-FA,c.r,c.g,c.b);}}}
 paved(x,z){return Math.hypot(x-60,z+60)<430||!!M.city(x,z)||!!M.townAt(x,z);}
 // 40 m spatial road hash: checking 3x3 cells guarantees exact min distance up to 40 m
 roadNear(x,z){
  if(!this.rh){
   const m=new Map(),tmp=new Map();
   for(const e of M.ROADS){const X=e.X,Z=e.Z;for(let i=0,n=e.n;i<=n;i++){const px=X[i],pz=Z[i],k=Math.floor(px/40)*4096+Math.floor(pz/40);let l=tmp.get(k);if(!l)tmp.set(k,l=[]);l.push(px,pz);}}
   for(const [k,l] of tmp)m.set(k,new Float32Array(l));
   this.rh=m;
  }
  const cx=Math.floor(x/40),cz=Math.floor(z/40),rh=this.rh;let b2=9801;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   const a=rh.get((cx+dx)*4096+(cz+dz));if(!a)continue;
   for(let i=0,n=a.length;i<n;i+=2){const rx=a[i]-x,rz=a[i+1]-z,q=rx*rx+rz*rz;if(q<b2)b2=q;}
  }
  return b2<9801?Math.sqrt(b2):99;}
 gates(){return[['m1',.62,'moss',1],['m4',.6,'tide',1],['t0x',.5,'tide',1],['p0',.42,'petal',1],['p3',.72,'petal',1],['r0',.5,'rim',1],['r3x',.6,'rim',1],['k0',.6,'kettle',1],['k2',.7,'rim',1],['m1',.4,'port',-1],['t0',.5,'port',-1],['p3',.5,'port',-1],['k0',.42,'port',-1],['b0',.45,'maybe',1],['b4',.4,'maybe',-1],['l0',.5,'lake',1],['l6',.5,'lake',-1],['l5',.7,'lake',1],['i0',.1,'isle',1],['l0',.35,'rim',-1],['n1',.4,'moss',-1],['n3',.6,'tide',1],['d1',.2,'tide',1]];}
 roadside(){const f=[],g=[],NODE_LIST=Object.values(NODES),NL=NODE_LIST.length;for(const e of EDGES)for(let s=26;s<e.len-26;s+=4){const q=M.edgePoint(e,s,{}),[dx,dz]=M.edgeDir(e,s);for(const sd of[-1,1]){const x=q.x-dz*sd*7,z=q.z+dx*sd*7;let near=0;for(let ni=0;ni<NL;ni++){const nd=NODE_LIST[ni],nx=x-nd[0],nz=z-nd[1];if(nx*nx+nz*nz<484){near=1;break;}}if(near||this.dRoad(x,z)<4)continue;{const b=this.spans[e.id];if(b&&s>b[0]-4&&s<b[1]+4)continue;if(e.br[Math.round(s/e.st)])continue;}if(this.paved(x,z))continue;const fx=q.x-dz*sd*30,fz=q.z+dx*sd*30,drop=q.y-this.h(fx,fz);const reg=M.regionAt(x,z);const ry=Math.atan2(-dz,dx);if(this.edgeRule){const k=this.edgeRule(e,q,reg,drop,s,sd,x,z);if(k===1)g.push([q.x-dz*sd*5.7,q.y-.3,q.z+dx*sd*5.7,ry]);else if(k===2)f.push([q.x-dz*sd*7.6,this.h(q.x-dz*sd*7.6,q.z+dx*sd*7.6),q.z+dx*sd*7.6,ry]);continue;}
    if((drop>7||(M.shore(q.x-dz*sd*55,q.z+dx*sd*55)<0&&(reg==='tide'||reg==='isle'||reg==='lake')))&&reg!=='port')g.push([q.x-dz*sd*5.7,q.y-.3,q.z+dx*sd*5.7,ry]);
    else if((reg==='petal'||reg==='rim'||(reg==='kettle'&&q.y<130))&&fbm(s*.006+sd,e.len*.1,2)>-.05)f.push([q.x-dz*sd*7.6,this.h(q.x-dz*sd*7.6,q.z+dx*sd*7.6),q.z+dx*sd*7.6,ry]);}}
  this.inst(K.fence(),f,{cast:false});this.inst(K.guard(),g,{cast:false});
  for(const [id,fr,rg,dr] of this.gates())if(EMAP[id])sign(this,EMAP[id],EMAP[id].len*fr,dr,M.REGIONS[rg].name,M.REGIONS[rg].tag,M.REGIONS[rg].color,{w:6.4,h:2.2,off:11.5,ink:'#1d1a18'});}
 backdrop(){const seg=220,rows=6,p=[],c=[],ix=[];const a0=-2.75,a1=1.75; // everything except the ocean side
  for(let i=0;i<=seg;i++){const t=i/seg,a=lerp(a0,a1,t);const e=sstep(0,.06,t)*sstep(1,.94,t);const pk=ridge2(t*17)*e;for(let r=0;r<=rows;r++){const k=r/rows,R=7500+(1-Math.abs(k*2-1))*300+k*900;const h=Math.sin(k*Math.PI)*(300+900*pk)*(1+.25*vnoise(i*.5,r*1.7));p.push(Math.cos(a)*R,h-60,Math.sin(a)*R);const s=sstep(330,520,h+vnoise(i*.7,r)*120);const q=col('#5f7fa3').lerp(col('#fbfdff'),s);c.push(q.r,q.g,q.b);}}
  for(let i=0;i<seg;i++)for(let r=0;r<rows;r++){const A=i*(rows+1)+r,B=A+rows+1;ix.push(A,B,A+1,B,B+1,A+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));m.frustumCulled=false;this.staticRoot.add(m);}
 refill(px,pz){const SP=this.sp;for(let i=0;i<SP.length;i++){const s=SP[i];if(!s._init)this.initSp(s);s.as=0;s.a=0;s.b=0;}
  const F=this.far+30,c0=Math.max(0,Math.floor((px-F+HALF)/this.CS)),c1=Math.min(this.CN-1,Math.floor((px+F+HALF)/this.CS)),d0=Math.max(0,Math.floor((pz-F+HALF)/this.CS)),d1=Math.min(this.CN-1,Math.floor((pz+F+HALF)/this.CS));
  const cells=this.cells,CN=this.CN;
  for(let j=d0;j<=d1;j++)for(let i=c0;i<=c1;i++){const cell=cells[j*CN+i];for(let ci=0,cl=cell.length;ci<cl;ci++){const q=cell[ci],s=SP[q[0]],dx=q[1]-px,dz=q[3]-pz,d2=dx*dx+dz*dz;
   if(d2>s.far2)continue;
   let m,k;
   if(d2<s.near2){if(s.sh&&d2<s.shR2&&s.as<480){m=s.i0s;k=s.as++;}else if(s.a<1200){m=s.i0;k=s.a++;}else{m=s.i1;k=s.b++;if(k>=m.instanceMatrix.count){s.b--;continue;}}}
   else{m=s.i1;k=s.b++;if(k>=m.instanceMatrix.count){s.b--;continue;}}
   if(q.length<11){const S=q[5];q.push(Math.cos(q[4])*S,Math.sin(q[4])*S);}
   const e=m.instanceMatrix.array,o=k*16,S=q[5],c=q[9],v=q[10];
   e[o]=c;e[o+1]=0;e[o+2]=-v;e[o+3]=0;e[o+4]=0;e[o+5]=S;e[o+6]=0;e[o+7]=0;e[o+8]=v;e[o+9]=0;e[o+10]=c;e[o+11]=0;e[o+12]=q[1];e[o+13]=q[2]-.1;e[o+14]=q[3];e[o+15]=1;
   const C=m.instanceColor.array,o3=k*3;C[o3]=q[6];C[o3+1]=q[7];C[o3+2]=q[8];}}
  for(let i=0;i<SP.length;i++){const s=SP[i];if(s.i0s)syncInst(s.i0s,s.as);syncInst(s.i0,s.a);syncInst(s.i1,s.b);}}
 // things that would be smaller than a couple of dots on the screen are not drawn. Checked about once a second
 specks(t,pos){if(t-this.spT<1&&t>=this.spT)return;this.spT=t;const curN=this.root.children.length+this.staticRoot.children.length;
  if(this.spN!==curN){this.spN=curN;everything(this.root);const L=this.sp_=[],own=new Set([...this.chunks.map(c=>c.me),...this.lands.flatMap(l=>l.me)]);this.root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.frustumCulled||own.has(o))return;const g=o.geometry;g.boundingSphere||g.computeBoundingSphere();const e=o.matrixWorld.elements,s=g.boundingSphere;L.push([o,s.center.clone(),s.radius*Math.hypot(e[0],e[1],e[2])/.0016]);});}
  for(const [o,c,r] of this.sp_){const e=o.matrixWorld.elements,x=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12]-pos.x,z=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14]-pos.z;o.layers.mask=x*x+z*z<r*r?1:0;}}
 update(t,pos){this.specks(t,pos);for(let i=0,n=this.anim.length;i<n;i++)this.anim[i](t,pos);
  if(!this.lp||Math.hypot(pos.x-this.lp[0],pos.z-this.lp[1])>30){this.lp=[pos.x,pos.z];this.refill(pos.x,pos.z);for(const [m,c,f,r=0] of this.culls||[])m.visible=Math.hypot(c.x-pos.x,c.z-pos.z)<this.far*f+130+r;const k=this.q.lod;for(const c of this.chunks){const d=Math.hypot(c.X-pos.x,c.Z-pos.z);const l=d<700*k?0:d<1500*k?1:d<2800*k?2:3;if(l!==c.l){c.l=l;c.me.geometry.setIndex(this.IX[l]);}}for(const L of this.lands){let v=3;for(const c of L.l)v=Math.min(v,c.l);v=v<2?0:v-1;if(L.v!==v){L.v=v;L.me[0].visible=v===1;L.me[1].visible=v===2;for(const c of L.l)c.me.visible=!v;}}}
  if(!this.lg||Math.hypot(pos.x-this.lg[0],pos.z-this.lg[1])>9){this.lg=[pos.x,pos.z];this.fillGround(pos.x,pos.z);this.verge?.fill(pos.x,pos.z);}
  if(!this.staticRoot._static){everything(this.staticRoot);this.staticRoot.matrixAutoUpdate=false;this.staticRoot.matrixWorldAutoUpdate=false;this.staticRoot._static=true;}}
}
function ridge2(x){return Math.pow(1-Math.abs(vnoise(x,3.3)),2)*.75+.25*(1-Math.abs(vnoise(x*3.1,8.1)));}

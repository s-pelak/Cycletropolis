// Contact points and accessories for the integrated XC build. Dimensions
// are in metres. All surfaces join the existing parts mesh and material.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const carbon=[.21,.32],resin=[.08,.43],graphite=[.72,.29],anodized=[.86,.22];
// Distinct steel grey: only these heads participate in the bolt colour swap.
export const boltSteel='#646e7d';
export function socket({p,rod,lo},at,axis,r=.004){
 if(lo)return;
 const q=h=>at.clone().addScaledVector(axis,h);
 p.push(rod(q(-.001),q(.0004),r*1.22,'#141619',{seg:14},graphite),
  rod(at,q(.001),r,boltSteel,{seg:14},anodized),
  rod(q(.0009),q(.00115),r*.46,'#121316',{seg:6},resin));
}

// Small pad-printed MOTIF mark on the lever and outer caliper. The letters
// share the parts mesh, including when a bike is displayed on the wall.
export function motif({p,K,fin,show},origin,across,up,length){
 if(!show)return;
 const v=[],put=(x,y)=>v.push(...origin.clone().addScaledVector(across,(x+.16*y-14)*length/28).addScaledVector(up,(y-3)*length/28).toArray());
 const strip=(x,y,w,h)=>{
  for(const [u,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])put(x+w*u,y+h*t);
 };
 for(const x of [0,5,7,11,15.5,20,23])strip(x,0,1.5,6);
 for(const [x,y,w] of [[1,4,4],[2.5,2,1.5],[7,0,5],[7,4.5,5],[13,4.5,6],[23,4.5,5],[23,2.2,4]])strip(x,y,w,1.5);
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();
 p.push(fin(K.paint(g,'#33363b'),resin));
}

function grip({p,pl,rod,lo},A,B){
 const axis=B.clone().sub(A).normalize(),at=d=>A.clone().addScaledVector(axis,d);
 const rubber=[.01,.63],len=B.distanceTo(A);
 p.push(pl([A,B],{ref:V(0,1,0),w:[[0,.014],[.05,.016],[.75,.0163],[.97,.017],[1,.015]],n:lo?6:20,s:lo?14:28},'#141518',rubber),
  rod(at(-.006),at(.001),.0174,'#42464c',{seg:26},graphite),
  rod(at(len-.002),at(len+.002),.017,'#222427',{seg:26},rubber));
 if(!lo)p.push(rod(at(len+.001),at(len+.003),.012,'#15171a',{seg:24},resin),
  rod(at(-.005),at(-.004),.0176,'#989fa3',{seg:28},anodized));
}

// Stagger the paired centre knobs, intermediate blocks and shoulder lugs.
// Build one mesh, with the roots sunk into the curved casing.
export function tread({l,fin,K},R,tw,show,kind,gravel){
 const pos=[],ix=[],colors=[],base=K.C('#17191b'),tip=K.C('#262728');
 const count=({fast:94,mixed:78,loose:66,xc:56,trail:46,enduro:40})[kind]||54,tau=Math.PI*2;
 function lug(a,b,width,depth,height,sweep){
  const start=pos.length/3,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const shape=show?[[-1,-.65],[-.7,-1],[1,-1],[1,.68],[.65,1],[-1,1]]:[[-1,-1],[1,-1],[1,1],[-1,1]];
  const n=shape.length;
  for(const [h,k,c] of [[-.001,1,base],[height,.78,tip]]){
   for(const [u,v] of shape){
    const x=u*k*width,z=(v*depth+u*sweep)*k,r=tw+h;
    const y=R+r*cb-x*sb;
    pos.push(r*sb+x*cb,y*ca-z*sa,y*sa+z*ca);colors.push(c.r,c.g,c.b);
   }
  }
  // Split the top face from the sides so the tread has a flat contact patch.
  for(let i=0;i<n;i++){
   const p=(start+n+i)*3;
   pos.push(pos[p],pos[p+1],pos[p+2]);colors.push(tip.r,tip.g,tip.b);
  }
  for(let i=0;i<n;i++){
   const j=start+i,k=start+(i+1)%n;
   ix.push(j,j+n,k,k,j+n,k+n);
   if(i>0&&i<n-1)ix.push(start+2*n,j+2*n+1,j+2*n);
  }
 }
 for(let i=0;i<count;i++){
  const a=i*tau/count;
  if(gravel){
   const fast=kind==='fast',loose=kind==='loose';
   // Pavement-biased tires have a nearly continuous centre strip.
   if(fast||i%2===0)lug(a,0,tw*.32,fast?.0105:.006,fast?.0011:loose?.0035:.002,0);
   else for(const s of[-1,1])lug(a,s*.29,tw*.22,.005,loose?.0035:.002,s*.0014);
   for(const s of[-1,1])lug(a,s*(fast?.79:i%2?.84:.64),tw*.2,.0055,fast?.0019:loose?.004:.0028,-s*.001);
  }else if(kind==='enduro'||kind==='trail'){
   const deep=kind==='enduro';
   if(deep&&i%2===0)lug(a,0,.013,.008,.006,0);
   else for(const s of[-1,1])lug(a,s*(i%2?.25:.4),.007,.009,deep?.006:.005,s*.0025);
   for(const s of[-1,1])lug(a+tau/count*.4,s*(i%2?.74:.88),.008,.012,deep?.007:.006,-s*.001);
  }else for(const s of[-1,1]){
   lug(a,s*.225,.0064,.008,.004,s*.002);
   if(show||i%2===0)lug(a+tau/count*.49,s*.51,.006,.0075,.0044,-s*.0018);
   lug(a+(i%2?.012:0),s*.84,.0068,.009,.0053,s*.001);
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.setIndex(ix);g.computeVertexNormals();
 l.push(fin(g,[0,.67]));
}

// Swept carrier, slotted braking track and the machined edge at the hub.
export function rotor({l,fin,K,cyl,plate},r,x,show,kit){
 const ice=kit==='ice'||kit==='trail',floating=kit==='v4';
 const tau=Math.PI*2,disc=new THREE.Shape(),inner=new THREE.Path();
 for(let i=0;i<144;i++){
  const a=tau*i/144,wave=ice?0:Math.cos(12*a);
  for(const [path,d] of [[disc,r+.00055*wave],[inner,r-.016+.0012*wave]]){
   path[i?'lineTo':'moveTo'](Math.cos(a)*d,Math.sin(a)*d);
  }
 }
 disc.holes.push(inner);
 const vents=ice?48:floating?42:36;
 for(let i=0;i<vents;i++){
  const a=tau*i/vents;
  const vent=new THREE.Path();
  for(let j=0;j<10;j++){
   const b=j*tau/10,h=Math.cos(b)*(ice?.0035:.0056),d=r-.008+h+(ice?(i%2?-.002:.002):0),t=Math.sin(b)*.0022+h*(ice?-.5:floating?.15:.72);
   vent[j?'lineTo':'moveTo'](Math.cos(a)*d-Math.sin(a)*t,Math.sin(a)*d+Math.cos(a)*t);
  }
  disc.holes.push(vent);
 }
 const track=new THREE.ExtrudeGeometry(disc,{depth:.00185,bevelEnabled:false}).rotateY(Math.PI/2).translate(x-.000925,0,0);
 l.push(fin(K.paint(track,'#c6c5c0'),[.88,.32]));
 if(ice){
  const cooling=new THREE.RingGeometry(r-.026,r-.015,96).rotateY(Math.PI/2).translate(x,0,0);
  l.push(fin(K.paint(cooling,'#34383e'),graphite),fin(K.paint(cooling.clone().rotateY(Math.PI).translate(x*2,0,0),'#34383e'),graphite));
  if(show)for(let i=0;i<36;i++){
   const a=tau*i/36;
   l.push(fin(K.at(K.box(.002,.009,.0018,'#93989c',{sharp:1}),x,(r-.02)*Math.cos(a),(r-.02)*Math.sin(a),a),anodized));
  }
 }
 const arms=[];
 for(let i=0;i<6;i++){
  const a=i*tau/6;
  for(const [d,b] of [[.023,-.39],[.032,-.16],[r-.02,.105],[r-.013,.155],[r-.013,.26],[r-.019,.29],[.034,.2],[.024,.38]]){
   arms.push(V(0,d*Math.cos(a+b),d*Math.sin(a+b)));
  }
  const y=(r-.015)*Math.cos(a+.21),z=(r-.015)*Math.sin(a+.21);
  l.push(cyl(floating?.005:.0037,floating?.005:.0037,floating?.005:.0035,floating?'#c7c9c9':'#73797c',show?14:8,x+(floating?.0025:.00175),y,z,anodized));
 }
 l.push(fin(K.paint(plate(arms,.0025,show?.00035:0,[[0,0,.013]]).translate(x,0,0),'#43474c'),graphite),
  cyl(.018,.018,.011,'#262b30',30,x+.002,0,0,graphite),
  cyl(.015,.015,.002,'#85898a',30,x+.003,0,0,anodized),
  cyl(.013,.013,.003,'#202328',30,x+.004,0,0,graphite));
}

export function crank({p,pl,cyl,rod,lo},x,length,tier){
 p.push(cyl(.0145,.0145,.144,'#2a2e32',24,.072,0,0,graphite),
  cyl(.025,.022,.011,'#15171a',36,x,0,0,graphite));
 if(!lo)p.push(cyl(.019,.019,.003,'#53565a',40,x-.01,0,0,anodized));
 for(const s of[-1,1]){
  const at=(w,r)=>V(s*w,-s*r,0);
  p.push(pl([at(.071,-.019),at(.071,-.009),at(.072,.021),at(.074,.05),at(.079,.145),at(.081,length),at(.081,length+.014)],
   {ref:V(1,0,0),w:[[0,.004],[.16,.012],[.49,.0115],[.82,.009],[1,.006]],
    f:[[0,.005],[.18,.021],[.36,.018],[.68,.013],[.84,.015],[1,.004]],n:24,s:20,e:3.1},tier==='high'?'#414245':'#121417',tier==='low'?graphite:carbon),
   cyl(.015,.015,.005,'#2c3035',24,s*.082+.0025,0,0,graphite),
   cyl(.01,.01,.02,'#45484d',20,s*.081+.01,-s*length,0,anodized),
   rod(at(.08,length),at(.128,length),.0052,'#b7bec4',{seg:14},anodized));
  if(!lo)p.push(cyl(.01,.01,.0055,'#15171a',26,s*.083+.00275,0,0,resin));
 }
}

// Wide wings, a short rounded nose and an open relief channel. Bend the
// cover and its carbon shell together so the rim follows the same rocker.
export function saddle({p,fin,K,pl,cyl,lo,show},model){
 const argo=model==='argo',power=model==='power';
 const outline=new THREE.Shape();
 outline.moveTo(0,.118);
 outline.bezierCurveTo(.027,.118,.068,.118,.069,.079);
 if(argo)outline.bezierCurveTo(.071,.019,.034,.019,.018,-.044);
 else outline.bezierCurveTo(.07,.038,.022,.004,.018,-.044);
 outline.bezierCurveTo(.016,-.089,.018,-.114,0,-.114);
 outline.bezierCurveTo(-.018,-.114,-.016,-.089,-.018,-.044);
 if(argo)outline.bezierCurveTo(-.034,.019,-.071,.019,-.069,.079);
 else outline.bezierCurveTo(-.022,.004,-.07,.038,-.069,.079);
 outline.bezierCurveTo(-.068,.118,-.027,.118,0,.118);
 const cut=new THREE.Path();
 cut.moveTo(0,.095);
 const aperture=argo?.031:power?.027:.024,end=power?-.071:-.048;
 cut.bezierCurveTo(aperture,.095,.011,.042,.007,end);
 cut.bezierCurveTo(.006,end-.015,-.006,end-.015,-.007,end);
 cut.bezierCurveTo(-.011,.042,-aperture,.095,0,.095);
 outline.holes.push(cut);
 const layer=(y,d,b,col,mr)=>{
  const g=new THREE.ExtrudeGeometry(outline,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:show?4:2,curveSegments:lo?4:show?14:8});
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),u=pos.getY(i);
   const lift=.013*Math.pow(Math.max(0,u/.12),2)-.006*Math.pow(x/.072,2)-.004*Math.pow(Math.max(0,-u/.12),5);
   pos.setXYZ(i,x,y+pos.getZ(i)+lift,-.196-u);
  }
  // Keep the broad faces smooth across the long triangles around the slot.
  const normals=g.attributes.normal;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),u=-.196-pos.getZ(i);
   const slope=.026/.12*Math.max(0,u/.12)+.02/.12*Math.pow(Math.max(0,-u/.12),4);
   const ny=normals.getZ(i);
   const n=V(normals.getX(i)+ny*.012*x/.072**2,ny,-normals.getY(i)+ny*slope).normalize();
   normals.setXYZ(i,n.x,n.y,n.z);
  }
  if(argo||power)g.translate(0,0,.196).scale(argo?1.03:.98,1,argo?1.095:1.005).translate(0,0,-.196);
  p.push(fin(K.paint(g,col),mr));
 };
 layer(.902,argo?.013:.01,.004,argo?'#353739':power?'#15171a':'#24262a',[.03,.58]);
 if(!lo)layer(.896,.003,.0016,'#101216',[.27,.23]);
 for(const s of[-1,1]){
  p.push(pl([V(s*.045,.902,-.281),V(s*.031,.885,-.262),V(s*.0215,.873,-.23),V(s*.0215,.873,-.168),V(s*.015,.879,-.135),V(s*.007,.899,-.105)],
   {w:.0036,f:argo?.0035:.0043,n:show?26:14,s:10},argo?'#a2a5a7':'#36393f',argo?anodized:carbon));
  p.push(cyl(.011,.011,.011,'#2d3036',16,s*.021+.0055,.871,-.19,graphite));
 }
 p.push(pl([V(0,.844,-.18),V(0,.861,-.187),V(0,.87,-.19)],{w:[[0,.014],[1,.023]],f:[[0,.015],[1,.023]],e:3,n:6},'#1b1e22',carbon));
}

export function cockpit(t,L){
 const {p,pl,rod,lo,show}=t,B=L.BAR,at=(x,y,z)=>B.clone().add(V(x,y,z));
 const neck=h=>L.HT.clone().addScaledVector(L.ax,h);
 p.push(rod(neck(.002),neck(.013),.026,'#202328',{seg:24,r1:.02},graphite),
  rod(neck(.012),neck(.047),.0195,'#191b20',{seg:26},carbon),
  rod(neck(.046),neck(.049),.017,'#303238',{seg:30,r1:.015},graphite),
  rod(neck(.0488),neck(.0496),.012,'#181a1e',{seg:26},carbon));
 socket(t,neck(.0496),L.ax,.0054);
 // Blended stem and bar shoulders. No separate faceplate on this bar.
 p.push(pl([neck(.029),neck(.029).lerp(B,.52),B],{w:[[0,.019],[.58,.023],[1,.045]],f:[[0,.017],[1,.012]],e:2.5,n:12,s:22},'#1e2024',carbon));
 for(const s of[-1,1]){
  const q=(x,y,z)=>at(s*x,y,z);
  p.push(pl([q(0,0,0),q(.046,0,-.002),q(.117,.003,-.006),q(.215,.012,-.017),q(.38,.026,-.04)],
   {ref:V(0,1,0),w:[[0,.013],[.5,.012],[1,.011]],f:[[0,.021],[.25,.016],[.62,.0115],[1,.011]],n:show?26:15,s:18},'#1e2024',carbon));
  grip(t,q(.255,.0155,-.0225),q(.381,.026,-.04),lo);
  const clamp=q(.222,.012,-.018);
  lever(t,q,clamp);
  if(!lo&&s<0&&t.geared){
   p.push(pl([clamp,q(.235,-.014,-.023),q(.25,-.025,-.036)],{ref:V(0,0,1),w:.013,f:.009,e:3,n:8},'#191b20',resin));
   for(const i of[-1,1]){
    const z=-.037+i*.009;
    p.push(pl([q(.245,-.021,z),q(.255,-.028,z),q(.268,-.029,z-.004)],
     {ref:V(0,0,1),w:.007,f:.0038,e:3,n:6,s:10},'#393d40',[0,.61]));
   }
  }
 }
 computer(t,B);
}

export function lever(t,q,clamp=q(.222,.012,-.018)){
  const {p,pl,rod,lo}=t;
  if(t.brakes==='v4'||t.brakes==='trail'){
   const v4=t.brakes==='v4',body=v4?'#202328':'#42494e',pivot=q(.237,-.006,.022);
   p.push(rod(q(.216,.012,-.017),q(.228,.013,-.019),.0156,body,{seg:18},graphite),
    pl([clamp,q(.211,0,.006),pivot],{w:.009,f:.01,e:3,n:7,s:12},body,graphite),
    pl([q(.152,0,.005),q(.176,0,.006),q(.206,0,.006),pivot],{ref:V(0,1,0),w:v4?.009:.008,f:[[0,.004],[.27,.01],[1,.009]],e:v4?5:2.4,n:10,s:14},body,anodized),
    pl([pivot,q(.249,-.01,.04),q(.275,-.018,.046),q(v4?.31:.294,-.022,.054),q(v4?.316:.3,-.023,.061)],
     {ref:V(0,1,0),w:[[0,.007],[1,.004]],f:[[0,.008],[.6,.004],[1,.003]],e:3,n:14,s:10},v4?'#272a2e':'#858d91',anodized));
   if(lo)return;
   socket(t,q(.237,.003,.022),V(0,1,0));
   if(v4)for(const x of[.177,.2])p.push(rod(q(x,.007,.006),q(x,.014,.006),.006,'#b68052',{seg:14},anodized));
   else p.push(rod(q(.185,0,.005),q(.185,.014,-.015),.004,'#40474d',{seg:10},graphite));
   return;
  }
  // Slim in-line reservoir and a forged knuckle reaching forward to the pivot.
  const alloy=[.74,.27],silver='#c7c9cc',pivot=q(.232,-.004,.024);
  p.push(rod(q(.215,.012,-.017),q(.229,.013,-.019),.015,'#212328',{seg:20},graphite),
   pl([clamp,q(.222,.005,-.003),q(.226,.001,.012),pivot],{w:.009,f:.009,n:8,s:14,e:3},silver,alloy),
   pl([q(.168,.001,.006),q(.182,.001,.007),q(.216,.001,.007),q(.228,.001,.01),pivot],
    {ref:V(0,1,0),w:.008,f:[[0,.008],[.5,.0105],[.8,.013],[1,.008]],e:4,n:14,s:18},silver,alloy),
   pl([q(.15,0,.005),q(.157,.001,.006),q(.171,.001,.006)],{ref:V(0,1,0),w:[[0,.004],[1,.0085]],f:[[0,.004],[1,.009]],n:5,e:3},'#212328',resin),
   pl([pivot,q(.236,-.009,.034),q(.25,-.014,.037),q(.264,-.017,.039),q(.285,-.022,.05),q(.296,-.025,.055),q(.3,-.027,.063)],
    {ref:V(0,1,0),w:[[0,.008],[.5,.005],[1,.004]],f:[[0,.009],[.23,.007],[.6,.004],[.94,.0035],[1,.002]],n:20,s:12},'#1d2025',carbon));
  if(lo)return;
  p.push(pl([q(.17,.005,-.001),q(.194,.005,-.003),q(.212,.005,-.002)],{ref:V(0,1,0),w:.0045,f:.0025,e:3,n:8,s:10},'#1b1e22',graphite),
   rod(q(.232,-.013,.024),q(.232,.009,.024),.007,'#a6abad',{seg:18},anodized));
  socket(t,q(.232,.009,.024),V(0,1,0),.004);
  socket(t,q(.21,.009,.007),V(0,1,0),.003);
  motif(t,q(.19,.0092,.007),V(-1,0,0),V(0,0,1),.026);
}

function computer({p,fin,K,rod,lo,show},B){
 const pitch=-.18,local=(x,y,z)=>V(x,y,z).applyAxisAngle(V(1,0,0),pitch).add(B).add(V(0,.015,.066));
 const box=(w,h,d,y,col,mr,b)=>{
  const q=local(0,y,0);
  p.push(fin(K.at(K.box(w,h,d,col,{b}),q.x,q.y,q.z,pitch),mr));
 };
 p.push(rod(B,local(0,-.005,0),.006,'#17191c',{seg:12},carbon),
  rod(local(0,-.007,0),local(0,.003,0),.016,'#292c32',{seg:18},resin));
 box(.049,.016,.076,0,'#181b20',resin,.006);
 if(lo)return;
 box(.045,.002,.071,.015,'#41464b',graphite,.001);
 box(.041,.001,.064,.017,'#16232c',[.14,.09],.0004);
 if(show){
  const line=(a,b,r,c)=>p.push(rod(local(a[0],.0181,a[1]),local(b[0],.0181,b[1]),r,c,{seg:5},[0,.42]));
  const route=[[-.012,-.026],[-.004,-.017],[-.009,-.009],[.006,-.004],[.009,.004],[.003,.01]];
  for(let i=1;i<route.length;i++)line(route[i-1],route[i],.00085,'#8fcfba');
  for(const x of[-.015,.002])for(const z of[.018,.022,.026])line([x,z],[x+.011,z],.0007,'#c4d4d9');
 }
}

// The three bottle colors and the 190 mm envelope are also used by the
// Garage's custom text, paint, removal and alternate bottle shapes.
export function bottle({p,rod,pl,lo,show},O,D){
 const U=V(0,D.z,-D.y),at=(h,x=0,y=0)=>O.clone().addScaledVector(D,h).addScaledVector(U,y).setX(x);
 const shell=(a,b,r,r1,c,mr)=>p.push(rod(at(a),at(b),r,c,{seg:lo?14:show?44:26,r1},mr));
 const body='#f2f3f1',stripe='#ff6f59',cap='#25282c';
 const profile=[[0,.031],[.006,.0355],[.025,.0355],[.039,.0355],[.044,.0355],[.047,.0355],[.119,.0355],[.127,.03],[.134,.029],[.14,.032],[.144,.032]];
 for(let i=1;i<profile.length;i++){
  const [a,r]=profile[i-1],[b,r1]=profile[i];
  shell(a,b,r,r1,i===3||i===5?stripe:body,[.02,.48]);
 }
 shell(.144,.157,.033,.032,cap,resin);
 shell(.157,.164,.032,.016,cap,resin);
 shell(.164,.178,.011,.009,cap,[0,.65]);
 shell(.178,.182,.011,.011,cap,resin);
 if(show)for(const h of[.146,.15,.154])shell(h,h+.001,.0334,.0334,cap,graphite);
 // A cradle under the base and curved wings that grip the shoulder.
 p.push(pl([at(.082,0,-.039),at(.01,0,-.039),at(-.003,0,-.033),at(-.003,0,-.002)],
  {w:.012,f:.0035,e:3,n:16,s:10},'#24262b',carbon));
 for(const s of[-1,1]){
  const wing=[[.013,-1.54],[.022,-.96],[.05,-.27],[.082,.1],[.107,.5],[.121,1.04],[.126,1.575]].map(([h,a])=>at(h,s*.039*Math.cos(a),.039*Math.sin(a)));
  p.push(pl(wing,{ref:U,w:[[0,.007],[.5,.004],[1,.003]],f:[[0,.006],[.5,.009],[1,.005]],e:2.6,n:show?28:16,s:10},'#202327',carbon));
 }
}

// Builds every frame and wheel in the garage from the shape numbers in garage.js. Space: +z forward, y up, -x is the drive side.
// Tubes are lofts: a cross-section swept along a curve, so they swell, taper and flow into each other like molded carbon.
import * as THREE from 'three';import * as K from './kit.js';import {FRAMES,WHEELS,priceOf} from './garage.js';import {word,wordW,badge,otMark} from './logos.js';import {layout,line,mtbFrame} from './mtb.js';import * as BP from './bikeparts.js';import * as DT from './drivetrain.js';import * as CO from './cockpit.js';import {wrap,join} from './wrap.js';import {FOLD,folder} from './folder.js';export {fits,tireText,crankText} from './bikeparts.js';
import {printSide} from './wrap.js';
import * as XC from './xc.js';
import {electronicGroup,stockGroup} from './garage.js';
export const BOTTLE={}; // where each bike carries its bottle: [bottom, direction]
const V=(x,y,z)=>new THREE.Vector3(x,y,z),lp=(a,b,t)=>a.clone().lerp(b,t),lerp=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);},dk='#17191c',mt='#c9ced1',D=-1;
export const BBP=V(0,.285,-.02);const BB=BBP,REAR=V(0,.34,-.43),FRONT0=V(0,.34,.612),HT0=V(0,.86,.406),HB0=V(0,.74,.443),FRONTG=V(0,.34,.628),HTG=V(0,.86,.405),HBG=V(0,.74,.447),SEAT=V(0,.9,-.2),CR=.17;
let Q=1;const n_=v=>Math.max(3,Math.round(v*Q)); // detail: 1 up close, less far away
// surface kinds for parts: [metal, roughness]
const CARB=[.15,.3],RUB=[0,.88],ALU=[.9,.28],BLK=[.55,.42],GLO=[.1,.16],LEA=[0,.6];
const fin=(g,mr=BLK)=>{if(g.index)g=g.toNonIndexed();for(const k of Object.keys(g.attributes))if(!['position','normal','color'].includes(k))g.deleteAttribute(k);const n=g.attributes.position.count,a=new Float32Array(n*2);for(let i=0;i<n;i++){a[i*2]=mr[0];a[i*2+1]=mr[1];}g.setAttribute('mr',new THREE.BufferAttribute(a,2));return g;};
const rl=(g,r=0)=>{if(g.index)g=g.toNonIndexed();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const n=g.attributes.position.count,a=new Float32Array(n);if(typeof r==='function'){const p=g.attributes.position;for(let i=0;i<n;i++)a[i]=r(V(p.getX(i),p.getY(i),p.getZ(i)));}else a.fill(r);g.setAttribute('role',new THREE.BufferAttribute(a,1));return g;};
// key frames: [[t,value],...] smoothly joined
const kf=(k,t)=>{if(typeof k==='number')return k;if(typeof k==='function')return k(t);let i=0;while(i<k.length-2&&t>k[i+1][0])i++;const [a,x]=k[i],[b,y]=k[i+1];return lerp(x,y,sm(a,b,t));};
// loft. o: w half width, f depth toward the wind, b depth behind, e roundness (2 round, 4 boxy), cut flat back (0 to 1), ref width direction, n rings, s sides
function loft(P,o){const n=n_(o.n||(P.length>2?16:5)),s=n_(o.s||18),C=P.length>2?new THREE.CatmullRomCurve3(P,false,'centripetal'):null,ref=o.ref||V(1,0,0),pos=[],ix=[];
 for(let i=0;i<=n;i++){const t=i/n,c=C?C.getPoint(t):lp(P[0],P[1],t),T=C?C.getTangent(t):P[1].clone().sub(P[0]).normalize(),X=ref.clone().addScaledVector(T,-ref.dot(T)).normalize(),Z=X.clone().cross(T),w=kf(o.w,t),f=kf(o.f??o.w,t),b=o.b!==undefined?(typeof o.b==='function'?o.b(t,c):kf(o.b,t)):f,e=2/kf(o.e??2.2,t),cut=kf(o.cut??0,t);
  const width=o.yoke?o.yoke(c,w):w;
  for(let j=0;j<=s;j++){const a=j/s*Math.PI*2,cs=Math.cos(a),sn=Math.sin(a);const fl=o.star?1-o.star*(.5-.5*Math.cos(a*8))*Math.min(1,8*t,8*(1-t)):1;const wr=o.wrap?1+.07*(((t*o.wrap+a/6.28319)%1+1)%1):1;let x=Math.sign(cs)*Math.abs(cs)**e*width*fl*wr,z=Math.sign(sn)*Math.abs(sn)**e*fl*wr;z=z>0?z*f:Math.max(z,-1+cut*.62)*b;if(o.dent&&z<0)z-=o.dent(t,x)*z;pos.push(c.x+X.x*x+Z.x*z,c.y+X.y*x+Z.y*z,c.z+X.z*x+Z.z*z);}}
 for(let i=0;i<n;i++)for(let j=0;j<s;j++){const a=i*(s+1)+j,b=a+s+1;ix.push(a,b,a+1,b,b+1,a+1);}
 for(const [r,fl] of[[0,0],[n,1]]){if(o.open)break;const c=pos.length/3;let x=0,y=0,z=0;for(let j=0;j<s;j++){const k=(r*(s+1)+j)*3;x+=pos[k];y+=pos[k+1];z+=pos[k+2];}const base=c+1;pos.push(x/s,y/s,z/s);for(let j=0;j<=s;j++){const k=(r*(s+1)+j)*3;pos.push(pos[k],pos[k+1],pos[k+2]);}for(let j=0;j<s;j++)fl?ix.push(c,base+j+1,base+j):ix.push(c,base+j,base+j+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<=n;i++){const a=i*(s+1),b=a+s,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}
 if(!o.keep){const q=g.toNonIndexed();return q;}return g;}
const pl=(P,o,c,mr)=>fin(K.paint(loft(P,o),c),mr); // loft as a part
const rod=(a,b,r,c,o={},mr=BLK)=>fin(K.rod(a.toArray(),b.toArray(),r,c,{seg:n_(o.seg||10),...(o.r1?{r1:o.r1}:{})}),mr);
const cyl=(r0,r1,h,c,seg,x,y,z,mr=BLK)=>fin(K.at(K.cyl(r0,r1,h,c,n_(seg)),x,y,z,0,0,Math.PI/2),mr); // axle direction, grows toward -x from x
const ball=(r,c,p,mr=BLK,s=1)=>fin(K.at(K.ball(r,c,{w:n_(14),h:n_(10)}),p.x,p.y,p.z,0,0,0,s),mr);
// flat plate in the y,z plane, for rockers, chainrings, fins and brake parts
function plate(P,t,bev=.0025,holes=[]){const s=new THREE.Shape();P.forEach((p,i)=>i?s.lineTo(-p.z,p.y):s.moveTo(-p.z,p.y));for(const h of holes){const q=new THREE.Path();q.absarc(-h[1],h[0],h[2],0,Math.PI*2,false);s.holes.push(q);}const g=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:Q>.6&&bev>0,bevelSize:bev,bevelThickness:bev,bevelSegments:2,curveSegments:n_(10)});g.translate(0,0,-t/2);g.rotateY(Math.PI/2);return g.index?g.toNonIndexed():g;}
// smooth outline through points
const blobby=(P,k=6)=>new THREE.CatmullRomCurve3(P,true,'centripetal').getPoints(P.length*n_(k)).slice(0,-1);
// toothed ring
const teeth=(n,r,d)=>{const P=[];for(let i=0;i<n;i++)for(const [o,q] of[[-.5,0],[-.22,0],[-.1,d],[.1,d],[.22,0]]){const a=(i+o)/n*6.2832;P.push(V(0,Math.cos(a)*(r+q),Math.sin(a)*(r+q)));}return P;};
// where the front axle, bar and stem of this bike are
// spread everything outside the frame's middle further apart, for bikes with very wide tires
const widen=(g,d,r=9)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);if(Math.abs(x)>.0135&&Math.hypot(p.getY(i),p.getZ(i))<r)p.setX(i,x+Math.sign(x)*d);}return g;};
export const geoOf=id=>{const F=FRAMES[id];if(F.sh.fold)return{L:null,BB,...FOLD,wr:FOLD.wr,dx:0};const L=layout(F.sh.lay),g=F.t==='gravel';return{L,BB,REAR:L?.REAR||REAR,wr:.342,dx:L?.fat||0,FRONT:L?L.FRONT:g?FRONTG:FRONT0,HT:L?L.HT:g?HTG:HT0,HB:L?L.HB:g?HBG:HB0,BAR:L&&!L.rd?L.BAR:null};};
// old steel bikes stop with rubber on the rim
export const rimStop=id=>{const F=FRAMES[id],s=F.sh;return!!(s.quill&&!s.lay&&F.t!=='mtb'&&!s.fold);};
// gs: whose shifters it wears. 'scram', 'shim' or 'champ'
export function frame(id,tape=dk,lo=0,gs='shim',riding=false,electronic=electronicGroup(stockGroup(id)),brakes='',saddle=''){Q=lo?.42:riding?.74:1;const F=FRAMES[id],s=F.sh,{L,FRONT,HT,HB,REAR,dx}=geoOf(id),l=[],p=[],m=F.t==='mtb',grv=F.t==='gravel',slope=(s.slope||0)+(m?0:.012),aero=s.st[1]>.03&&!m,A=(P,o,r)=>l.push(rl(loft(P,o),r));
 const E=s.sharp?3.4:s.round||s.star?2:m?2.7:2.35,SR=s.star||0,SS=SR?40:22,hr=s.hc?1:0,ST=V(0,(m?.7:.8)-slope,m?-.142:-.165+slope*.289),hx=y=>lerp(HT.z,HB.z,(HT.y-y)/(HT.y-HB.y)),TT=V(0,.838-(m?.022:0),hx(.838-(m?.022:0))-.006);
 const xc=s.xcKit,show=!lo&&!riding;
 if(xc)Q=lo?.48:riding?1:1.12;
 const kit={l,p,loft,pl,rl,fin,plate,blobby,cyl,rod,ball,K,n_,gs,ti:s.rawti,tw:tireOf(id),fitted:!!L?.base,xc,lo,show,electronic,geared:!F.one&&!s.single,mats:{CARB,RUB,ALU,BLK,GLO,LEA}};
 kit.brakes=brakes||(xc?'motif':'');
 // Preserve the side profile of each stay. Flatten its section beside
 // the tyre, then flare it out to the original dropout past the pedal.
 const drive=DT.gearing(id),inner=-DT.ringX(drive,0),radius=DT.rOf(drive.rings[0]);
 kit.yoke=(v,w)=>{
  const r=Math.hypot(v.y-BB.y,v.z-BB.z),side=Math.sign(v.x);
  const flare=sm(radius+.01,.195,r),end=sm(.185,.315,r);
  const limit=lerp(lerp(Math.min(inner-.006,.055),.054,flare),.09,end);
  const d=Math.hypot(v.y-REAR.y,v.z-REAR.z)-(.342-kit.tw);
  const clearance=Math.sqrt(Math.max(0,(kit.tw+.003)**2-d*d));
  const width=Math.min(w,Math.max(.0045,(limit-clearance)/2),lerp(.007,.015,flare));
  v.x=side*Math.min(limit-width,Math.max(clearance+width,Math.abs(v.x)));
  return width;
 };
 const fitSeat=()=>saddle==='volt'?CO.saddle(kit,'volt'):XC.saddle(kit,saddle);
 if(s.fold){folder(kit,BB,tape);l.push(rl(K.at(K.cyl(.0205,.0205,.076,'#fff',n_(26)),.038,BB.y,BB.z,0,0,Math.PI/2)));p.push(cyl(.0165,.0165,.094,dk,22,.047,BB.y,BB.z));if(saddle)fitSeat();else CO.saddle(kit,'long');Q=1;return[K.merge(l),K.merge(p)];}
 const up=HB.clone().sub(BB).normalize(),UP=up;
 const dA=L?L.T(L.bb[0],L.bb[1]):BB.clone().add(V(0,.002,-.004)),dB=L?HB.clone().add(V(0,.028,-.004)):V(0,HB.y+.028,hx(HB.y+.028)-.005);
 if(L)mtbFrame(L,kit);else{
 // down tube: wide at the bottom bracket, slimmer behind the front wheel
 const mid=lp(dA,dB,.5).add(V(0,m?-.022:-.006,m?.016:.004));
 A([dA,mid,dB],{w:[[0,.036],[.16,s.dn[0]*1.04],[.8,s.dn[0]*.86],[1,s.dn[0]*.95]],f:[[0,.03],[.14,s.dn[1]*.95],[.6,s.dn[1]],[1,s.dn[1]*1.12]],b:[[0,.03],[.14,s.dn[1]*.9],[.7,s.dn[1]*.95],[1,s.dn[1]*1.15]],e:E,cut:aero?.42:s.round||SR?0:.12,n:18,s:SS,star:SR});
 // top tube
 const tm=lp(ST,TT,.45).add(V(0,s.round?-.004:s.slope?.012:.004,0));A([ST.clone().add(V(0,-.004,-.004)),tm,TT.clone().add(V(0,-.003,0))],{w:[[0,s.st[0]*1.05],[.2,s.tt[0]],[.75,s.tt[0]*1.08],[1,s.tt[0]*1.3]],f:[[0,s.tt[1]*1.15],[.3,s.tt[1]*.92],[1,s.tt[1]*1.5]],e:s.round||SR?2:E+.2,n:14,s:SR?40:18,star:SR},s.chr?1:0);
 // head tube, waisted
 const hd=s.ht||.027;A([HB.clone().add(V(0,-.02,.006)),lp(HB,HT,.5),HT.clone().add(V(0,.004,-.001))],{w:[[0,.031],[.45,.0235],[1,.0255]],f:[[0,hd+.007],[.5,hd],[1,hd+.001]],b:[[0,hd*.9],[.35,hd*1.15],[1,hd]],e:aero||s.round?2.0:2.3,n:12,s:22},hr);
 // gusset where the three tubes meet
 if(!s.round)A([lp(HB,HT,.42).add(V(0,-.006,-.018)),lp(HB,HT,.66).add(V(0,0,-.05))],{w:[[0,.019],[1,.012]],f:[[0,.034],[1,.016]],e:2,n:5},0);
 // seat tube: on aero bikes the back edge wraps the wheel
 const wr=.342+.012,hug=(t,c)=>{const base=s.st[1]*(aero?1.05:1);if(!s.fin)return base;const dy=c.y-REAR.y;if(Math.abs(dy)>wr-.01)return base;const edge=REAR.z+Math.sqrt(wr*wr-dy*dy)-.004,gap=c.z-edge;return Math.max(.012,lerp(base,Math.max(.014,Math.min(gap,.13)),s.fin*sm(.75,.55,t)*sm(0,.12,t)+0));};
 const sA=BB.clone().add(V(0,.002,.004)),sm_=lp(BB,ST,.45).add(V(0,0,s.bow?.034:s.fin?.012:0));A([sA,sm_,ST.clone().add(V(0,.018,-.004))],{w:[[0,.034],[.18,s.st[0]*1.05],[1,s.st[0]]],f:[[0,.026],[.2,s.st[1]*.82],[1,s.st[1]*.8]],b:hug,e:aero?2.1:s.round||SR?2:2.3,cut:s.fin?0:aero?.35:0,n:20,s:SR?40:20,star:SR});
 // lugs: polished sleeves with a long point where the tubes meet
 if(s.lug){const lug=(a,b,rw,rf,len=.05,q=1)=>{const d=b.clone().sub(a).normalize(),e=a.clone().addScaledVector(d,len);A([a,e],{w:[[0,rw*1.17],[.8,rw*1.12],[1,rw*1.02]],f:[[0,rf*1.17],[.8,rf*1.12],[1,rf*1.02]],e:2,n:4,s:20},1);for(const x of[-1,1])A([e.clone().addScaledVector(d,-.006).setX(x*rw*.99),e.clone().addScaledVector(d,.026*q).setX(x*rw*.985)],{ref:V(0,d.z,-d.y),w:[[0,rf*.62],[.5,rf*.3],[1,.0008]],f:.0022,e:2,n:6,s:8},1);};
  const wd=s.dn[0]*.95,wt=s.tt[0];lug(dB.clone().addScaledVector(up,-.012),dA,wd,s.dn[1]*1.06,.052);lug(TT.clone().add(V(0,-.004,-.014)),ST,wt*1.16,s.tt[1]*1.25,.046);lug(ST.clone().add(V(0,-.004,.004)),TT,wt*1.03,s.tt[1]*1.1,.044);lug(ST.clone().add(V(0,.02,-.005)),BB,s.st[0],s.st[1]*.9,.062);lug(BB.clone().addScaledVector(up,.03),HB,s.dn[0]*1.04,s.dn[1]*.97,.034);lug(BB.clone().add(V(0,.03,-.005)),ST,s.st[0]*1.09,s.st[1]*.9,.034);
  for(const [a,b] of[[HB.clone().add(V(0,-.018,.006)),.03],[HT.clone().add(V(0,-.02,.009)),.0265]])A([a,a.clone().add(V(0,.022,-.0065))],{w:b,f:b+.002,e:2,n:1,s:24},1);}
 // seat tube that carries on to the saddle
 if(s.mast){const mA=ST.clone().add(V(0,.01,-.004)),mB=SEAT.clone().add(V(0,-.03,.004));A([mA,mB],{w:s.st[0],f:s.st[1],e:2,n:3,s:20});A([lp(mA,mB,.62),mB],{w:s.st[0]*1.14,f:s.st[1]*1.14,e:2,n:2,s:20},1);}
 // air deflectors: a blade each side of the head tube with daylight behind it
 }
 const shell=.034+dx;
 l.push(rl(K.at(K.cyl(.034,.034,shell*2,'#fff',n_(26)),shell,BB.y,BB.z,0,0,Math.PI/2)));p.push(cyl(.0245,.0245,(shell+.004)*2,dk,22,shell+.004,BB.y,BB.z));
 if(!L){
 // seat post, clamp, and saddle rails
 const pA=ST.clone().add(V(0,-.01,0)),pB=SEAT.clone().add(V(0,-.012,.006));p.push(pl([pA,pB],{w:.0128,f:aero?.018:.0135,b:aero?.027:.0135,e:2.1,cut:aero?.4:0,s:16},dk,CARB));l.push(rl(loft([ST.clone().add(V(0,.008,-.003)),ST.clone().add(V(0,.022,-.006))],{w:s.st[0]*1.12,f:s.st[1]*.86,b:aero?s.st[1]*1.08:s.st[1]*.95,e:2.2,n:1}),1));
 // back end
 const wide=.0605,ss=lp(ST,BB,s.ss*1.05);
 for(const x of[-1,1]){const dr=V(x*wide,REAR.y,REAR.z),cs=BB.clone().add(V(x*.03,s.csdrop?-.02:0,-.018));
  if(m&&s.rear!=='hard'){const piv=(s.rear==='high'||s.idler)?V(x*.033,.445,-.045):V(x*.036,.322,-.052),sag=V(x*.052,lerp(piv.y,dr.y,.45)-((s.rear==='high'||s.idler)?-.02:.008),-.2);A([piv,sag,dr],{w:[[0,.013],[.5,.0095],[1,.009]],f:[[0,.024],[.4,.018],[1,.0165]],e:3,n:14,s:14},1);
   const top=s.rear==='high'?V(x*.034,.6,-.12):V(x*.034,s.rear==='hidden'?.63:s.rear==='flex'?.665:.61,s.rear==='flex'?-.09:-.13);A([top,lp(top,dr,.5).add(V(x*.008,.012,-.004)),dr.clone().add(V(0,.012,.004))],{w:[[0,.0095],[1,.0075]],f:[[0,.016],[1,.0125]],e:3,n:12,s:12},1);if(s.rear==='high')A([V(x*.036,.3,-.05),dr.clone().add(V(0,-.02,.05))],{w:.009,f:.012,e:3},0);}
  else{A([cs,V(x*.0405,s.csdrop?.262:.302,-.115),V(x*.052,s.csdrop?.268:.318,-.22),dr.clone().add(V(0,-.002,0))],{yoke:kit.yoke,w:[[0,.014],[.25,s.csbig?.0125:.0095],[1,.0082]],f:[[0,s.csdrop?.018:s.csbig?.031:s.round?.013:.024],[.35,s.csbig?.026:s.round?.0115:.017],[1,s.round?.009:.0125]],e:2.8,n:32,s:14},m||s.chr?1:0);
   A([V(x*.006,ss.y+.004,ss.z+.006),V(x*.03,ss.y-.026,ss.z-.034),lp(ss,dr,.5).setX(x*.046),dr.clone().add(V(0,.014,.004))],{w:[[0,.012],[.2,.0088],[1,.007]],f:[[0,.015],[.25,.0115],[1,.0105]],e:2.5,n:16,s:12},1);}
  // dropout and axle
  const P=blobby([V(0,.02,-.002),V(0,.004,-.015),V(0,-.015,-.009),V(0,-.013,.014),V(0,.004,.03),V(0,.017,.016)]);l.push(rl(plate(P,.0075).translate(x*wide,REAR.y,REAR.z),1));p.push(cyl(.0105,.0105,.006,dk,14,x*(wide+.007)+.003,REAR.y,REAR.z,ALU));}
 if(!(m&&s.rear!=='hard'))A([V(0,ss.y-.02,ss.z-.03),V(0,ss.y-.026,ss.z-.036)],{w:.03,f:.012,e:3,n:1},1);
 if(s.pivot)p.push(cyl(.0165,.0165,.056,mt,18,.028,ss.y-.006,ss.z,ALU));
 // rear shocks: a different layout for each kind
 const shock=(a,b,coil)=>{{const u=dB.clone().sub(dA),k=Math.min(.95,Math.max(.05,a.clone().sub(dA).dot(u)/u.lengthSq())),q=lp(dA,dB,k);if(s.rear!=='flex'&&a.distanceTo(q)>s.dn[1]*.9)for(const x of[-1,1])A([a.clone().setX(x*.017),q.clone().setX(x*.02)],{w:.005,f:[[0,.014],[1,.026]],e:3,n:3},0);}p.push(rod(a,b,.0095,'#dfe3e4',{seg:16},[.95,.12]),rod(a,lp(a,b,.6),.0205,coil?'#1b1d20':'#101214',{seg:20},GLO),cyl(.0125,.0125,.046,'#2a2d31',14,a.x+.023,a.y,a.z,ALU),cyl(.0125,.0125,.046,'#2a2d31',14,b.x+.023,b.y,b.z,ALU),rod(lp(a,b,.58),lp(a,b,.62),.022,'#2f3338',{seg:20}));
   if(coil){const P=[],ax=b.clone().sub(a).normalize(),u=V(1,0,0),w=ax.clone().cross(u);for(let i=0;i<=84;i++){const t=i/84,an=t*6.2832*7;P.push(lp(a,b,.08+.78*t).addScaledVector(u,Math.cos(an)*.0265).addScaledVector(w,Math.sin(an)*.0265));}const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),n_(110),.0042,n_(7));p.push(fin(K.paint(g,'#f0b429'),GLO));}
   else{const c=lp(a,b,.3),ax=b.clone().sub(a).normalize(),o=V(0,ax.z,-ax.y).multiplyScalar(-.036);p.push(rod(c.clone().add(o),lp(a,b,.62).add(o),.0125,'#101214',{seg:16},GLO),ball(.011,'#e0a020',lp(a,b,.62).add(o),ALU));}};
 const rk=(P,role=1)=>{const c=P.reduce((a,b)=>a.clone().add(b)).multiplyScalar(1/P.length),O=blobby(P.length>2?P.map(q=>c.clone().add(q.clone().sub(c).multiplyScalar(1).add(q.clone().sub(c).normalize().multiplyScalar(.019)))):(()=>{const a=P[0],b=P[1],d=b.clone().sub(a).normalize(),n=V(0,d.z,-d.y),r=.018;return[a.clone().addScaledVector(d,-r),a.clone().addScaledVector(n,r),lp(a,b,.5).addScaledVector(n,r*.7),b.clone().addScaledVector(n,r),b.clone().addScaledVector(d,r),b.clone().addScaledVector(n,-r),lp(a,b,.5).addScaledVector(n,-r*.7),a.clone().addScaledVector(n,-r)];})(),5);for(const x of[-1,1]){const g=plate(O,.007,.0025,P.length>3?[[c.y,c.z,.031]]:P.length>2?[[c.y,c.z,.013]]:[]).translate(x*.036,0,0);if(role===2)p.push(fin(K.paint(g,'#24272b'),ALU));else l.push(rl(g,role));}for(const q of P)p.push(cyl(.0085,.0085,.09,'#23262a',16,.045,q.y,q.z,ALU),cyl(.0045,.0045,.094,mt,8,.047,q.y,q.z,ALU));};
 if(m){const r=s.rear;
  if(r==='flex'){shock(V(0,.752,.16),V(0,.705,-.04));rk([V(0,.705,-.045),V(0,.665,-.09),V(0,.625,-.075)]);}
  if(r==='hidden'){A([V(0,.49,-.082),V(0,.6,-.105),V(0,.7,-.13)],{w:[[0,.026],[.5,.04],[1,.022]],f:[[0,.03],[.5,.048],[1,.03]],e:2.6,n:12},0);p.push(cyl(.013,.013,.09,dk,16,.045,.61,-.11,ALU));}
  if(r==='link'){shock(V(0,.345,.05),V(0,.598,-.012),s.coil);rk([V(0,.6,-.015),V(0,.662,-.1),V(0,.61,-.135)]);}
  if(r==='rocker'){shock(V(0,.6,.245),V(0,.575,.0));rk([V(0,.575,0),V(0,.665,-.1),V(0,.6,-.145)]);}
  if(r==='dw'){shock(V(0,.405,.07),V(0,.612,-.018));rk([V(0,.615,-.02),V(0,.625,-.13)]);rk([V(0,.33,-.03),V(0,.37,-.075)],2);}
  if(r==='switch'){shock(V(0,.385,.065),V(0,.618,.008));rk([V(0,.62,.005),V(0,.655,-.09),V(0,.61,-.13)]);p.push(fin(K.at(K.box(.078,.07,.034,'#1d2023',{b:.006}),0,.312,-.068,.15),ALU));for(const y of[.332,.36])p.push(cyl(.0078,.0078,.084,'#e2b23a',14,.042,y,-.07,[1,.15]));}
  if(r==='vpp'){shock(V(0,.468,.165),V(0,.352,-.052));rk([V(0,.352,-.05),V(0,.322,-.085)],2);rk([V(0,.655,-.055),V(0,.625,-.13)]);A([V(0,.35,-.05),V(0,.6,-.1)],{w:.021,f:.024,b:.02,e:2.8,n:6},0);}
  if(r==='high'){shock(V(0,.35,.06),V(0,.57,-.026));rk([V(0,.57,-.03),V(0,.66,-.1),V(0,.6,-.125)]);}
  if(r==='high'||s.idler){const q=V(D*.0475,.462,-.05);p.push(fin(K.paint(plate(teeth(18,.024,.005),.003,.0005).translate(q.x,q.y,q.z),'#e0b53a'),ALU),cyl(.011,.011,.03,mt,14,q.x+.012,q.y,q.z,ALU));}
  A([V(0,.655,-.135),ST.clone().add(V(0,.01,0))],{w:.0165,f:.018,e:2.4},0);}
 // fork
 if(m){const u=s.trav>.17?.24:.19,gold=s.trav>.17?'#c79a3a':'#d3d8da',fk=[.7,.2];for(const x of[-1,1]){const T=V(x*.064,.742,.476),B=V(x*.064,FRONT.y+u,FRONT.z-.058);p.push(rod(T,B,.0165,gold,{seg:20},[1,.14]),pl([B.clone().add(V(0,.03,-.008)),V(x*.063,FRONT.y+.03,FRONT.z-.012),V(x*.06,FRONT.y-.018,FRONT.z)],{w:[[0,.0235],[.75,.019],[1,.013]],f:[[0,.0235],[.75,.02],[1,.017]],b:[[0,.0235],[1,.018]],e:2.1,n:8,s:20},'#141619',GLO));p.push(rod(B.clone().add(V(0,.028,-.008)),B.clone().add(V(0,.036,-.01)),.0245,'#2b2f33',{seg:20},RUB));if(s.dc)p.push(rod(T,V(x*.064,.882,.434),.0175,gold,{seg:20},[1,.16]));}
  const cr=(y,z,w)=>p.push(pl([V(-w,y,z),V(0,y+.012,z-.006),V(w,y,z)],{ref:V(0,1,0),w:[[0,.015],[.5,.022],[1,.015]],f:[[0,.021],[.5,.026],[1,.021]],e:2.8,n:12,s:18},'#141619',GLO));cr(.742,.478,.082);if(s.dc)cr(.876,.436,.082);p.push(pl([V(-.06,FRONT.y+u+.02,FRONT.z-.05),V(-.045,FRONT.y+u+.1,FRONT.z-.02),V(0,FRONT.y+u+.13,FRONT.z-.012),V(.045,FRONT.y+u+.1,FRONT.z-.02),V(.06,FRONT.y+u+.02,FRONT.z-.05)],{ref:V(0,0,1),w:.013,f:.011,e:2.6,n:18,s:12},'#141619',GLO));}
 else{const V=(x,y,z)=>new THREE.Vector3(x,y,z-(grv?.029:.033)*Math.min(1,Math.max(0,(y-.36)/.36))),role=s.ht>.05||s.wings?0:(pp=>sm(.7,.5,pp.y));if(s.leaf){for(const x of[-1,1]){A([V(x*.012,.728,.48),V(x*.04,.702,.484),V(x*.05,.6,.505),V(x*.05,.375,.562)],{w:[[0,.02],[.3,.0145],[1,.0125]],f:[[0,.024],[1,.018]],e:2.6,n:18,s:14},0);for(const y of[-.013,.024])for(const q of[-.004,.004])p.push(pl([V(x*.05+q,.37+y,.556),V(x*.05+q,.366+y,.6),V(x*.05+q,.344+y,.634)],{w:.0035,f:.0028,n:8,s:8},'#0f1113',GLO));A([V(x*.05,.392,.63),V(x*.05,.33,.6)],{w:.0085,f:.016,e:3},1);}}
  else if(s.round){A([V(-.047,.704,.488),V(0,.728,.481),V(.047,.704,.488)],{ref:V(0,.95,-.3),w:[[0,.013],[.5,.019],[1,.013]],f:.015,e:2.4,n:10,s:14},s.lug||s.hc?1:0);const bk=s.fkback?1:0;for(const x of[-1,1]){const w=s.fk[0],d=s.fk[1];A([V(x*.047,.712,.486),V(x*.0505,.56,bk?.538:.523),V(x*.0525,.43,bk?.598:.554),V(x*.0535,FRONT.y+.006,FRONT.z)],{w:[[0,w],[.5,w*.95],[1,.0068]],f:[[0,d],[.5,d*.88],[1,.0082]],e:2,n:20,s:16},s.fend?1:0);}}
  else for(const x of[-1,1]){const d=s.fk[1];A([V(x*.008,.735,.48),V(x*.033,.716,.484),V(x*.0465,.655,.496),V(x*.0525,.5,.534),V(x*.0525,FRONT.y+.006,FRONT.z)],{w:[[0,.022],[.25,s.fk[0]*1.05],[.6,s.fk[0]*.72],[1,.0075]],f:[[0,.026+d*.2],[.3,d*.72],[1,.0125]],b:[[0,.026+d*.2],[.3,d*.95],[1,.0125]],e:2.1,cut:aero?.3:0,n:22,s:18},role);}
  for(const x of[-1,1])p.push(cyl(.0105,.0105,.007,dk,14,x*.056+.0035,FRONT.y,FRONT.z,ALU));}
 }
 // tips that hold the front axle, then a brake on each wheel, sat against whatever leg and stay this frame has
 const stiff=L?(L.rfork||L.rd&&!L.sus)&&!L.lefty&&!L.leaf&&!L.truss&&!L.wide:!m&&!s.leaf;
 if(s.flipChip&&!lo){
  const plateEdge=blobby([V(0,.012,-.008),V(0,.012,.009),V(0,0,.017),V(0,-.012,.009),V(0,-.012,-.008),V(0,0,-.016)],3);
  for(const sign of[-1,1])p.push(fin(K.paint(plate(plateEdge,.003,0).translate(sign*.058,FRONT.y,FRONT.z),'#363b42'),ALU));
 }
 if(stiff)for(const x of[-1,1])l.push(rl(plate(blobby([V(0,.015,-.004),V(0,.004,-.0125),V(0,-.0115,-.007),V(0,-.012,.006),V(0,.003,.0135),V(0,.014,.007)]),.0085).translate(x*.0525,FRONT.y,FRONT.z),1));
 if(L?.fat)for(const x of[-1,1])l.push(rl(plate(blobby([V(0,.015,-.004),V(0,.004,-.0125),V(0,-.0115,-.007),V(0,-.012,.006),V(0,.003,.0135),V(0,.014,.007)]),.0085).translate(x*.0735,FRONT.y,FRONT.z),1));
 const pbk=p.length,rs=rimStop(id);if(rs)BP.rimBrakes(kit,FRONT,REAR,.342-tireOf(id)*1.5-.007-(tireOf(id)-.0145)*.7,HT,s.bar?V(0,.93,.5):V(0,.905,.53),lo,s.fend,[.1,.35,.6,.84].map(k=>lp(ST,TT,k).add(V(0,s.tt[1]+.0022,0))));else BP.brakes(kit,FRONT,REAR,HB,m,lo,L?.leaf||s.leaf,s.trav);if(dx)for(let i=pbk;i<p.length;i++)p[i].translate(dx,0,0);if(m&&!s.drop&&!s.bar&&L&&!lo)BP.hoses(kit,L,L.BAR,HB,FRONT);
 // extras that make a model itself
 if(s.wings){const wo=HT.clone().sub(HT0),V=(x,y,z)=>new THREE.Vector3(x,y+wo.y,z+wo.z-.028),ref0=new THREE.Vector3(0,1,0);for(const x of[-1,1]){A([V(x*.0335,.868,.462),V(x*.042,.81,.487),V(x*.0445,.745,.512),V(x*.038,.68,.545)],{w:[[0,.0035],[.4,.0048],[1,.002]],f:[[0,.012],[.4,.021],[.8,.02],[1,.006]],b:[[0,.014],[.5,.026],[1,.012]],e:2.2,n:16,s:14},1);for(const y of[.845,.735])A([V(x*.018,y,.452+(.845-y)*.28),V(x*.041,y,.462+(.845-y)*.28)],{ref:ref0,w:.0045,f:.011,e:2,n:2,s:10},1);}}
 if(s.hole){const h=lp(ST,SEAT,.18);l.push(rl(plate(blobby([V(0,ST.y-.085,ST.z+.062),V(0,h.y+.03,h.z+.018),V(0,h.y+.034,h.z-.016),V(0,ST.y-.03,ST.z-.024),V(0,ST.y-.075,ST.z-.004)],7),.021,.006,[[ST.y-.012,ST.z+.018,.0135]]),0));}
 if(s.hatch){const [a,b,,h]=line(L,'dt'),lo_=a.y<b.y?a:b,hi=a.y<b.y?b:a,d=hi.clone().sub(lo_).normalize(),u=V(0,d.z,-d.y),r=-Math.atan2(d.y,d.z),o=lo_.clone().addScaledVector(d,.1).addScaledVector(u,h),q=o.clone().addScaledVector(d,.062);p.push(fin(K.at(K.box(.036,.008,.15,'#121416',{b:.003}),0,o.y,o.z,r),GLO),fin(K.at(K.box(.016,.012,.022,'#e0b53a',{b:.003}),0,q.y,q.z,r),ALU));}
 if(s.bags){const b='#7b6040',b2='#4d3a22',rd=L?.rd&&line(L,'tt'),bk=rd&&[L.T(L.tt[1][0],L.tt[1][1]),L.T(L.tt.at(-2)[0],L.tt.at(-2)[1])],bd_=rd&&bk[1].clone().sub(bk[0]).normalize(),bn=rd&&V(0,bd_.z,-bd_.y).multiplyScalar(-rd[3]-.04),SB=rd?[V(0,.8,-.17),V(0,.822,-.29),V(0,.868,-.47)]:[V(0,.81,-.19),V(0,.832,-.3),V(0,.872,-.47)],FB=rd?[bk[0].clone().addScaledVector(bd_,.05).add(bn),bk[1].clone().addScaledVector(bd_,-.03).add(bn)]:[lp(ST,TT,.1).add(V(0,-.062,0)),lp(ST,TT,.8).add(V(0,-.062,0))];p.push(pl(SB,{w:[[0,.035],[.5,.058],[1,.045]],f:[[0,.03],[.5,.055],[1,.04]],e:2.6,n:12,ref:V(1,0,0)},b,RUB),pl(FB,{w:.021,f:.04,b:.04,e:3.4,n:6},b,RUB),pl([V(-.15,.83,.62),V(.15,.83,.62)],{ref:V(0,1,0),w:.06,f:.055,e:2.3,n:4,s:20},b,RUB));for(const x of[-.09,.09])p.push(pl([V(x-.009,.83,.62),V(x+.009,.83,.62)],{ref:V(0,1,0),w:.0625,f:.0575,e:2.3,n:1,s:20},b2,LEA));}
 // saddle: short nose, dropped middle, channel down the center
 if(s.banana){const Y=[V(0,.925,-.5),V(0,.912,-.4),V(0,.9,-.27),V(0,.905,-.14),V(0,.898,-.03)];p.push(pl(Y,{ref:V(1,0,0),w:[[0,.06],[.2,.078],[.7,.062],[1,.03]],f:[[0,.018],[.5,.026],[1,.018]],b:[[0,.016],[1,.014]],e:2.7,n:22,s:22},'#f4f1e6',[0,.35]));for(let i=0;i<7;i++)p.push(pl([V(-.066+i*.001,.0,0).add(V(0,.94-i*.0033,-.46+i*.052)),V(.066-i*.001,.94-i*.0033,-.46+i*.052)],{ref:V(0,0,1),w:.0028,f:.0036,n:2,s:6},'#cfc8b4',RUB));
  const hoop=[V(.058,REAR.y,REAR.z-.004),V(.064,.62,-.5),V(.064,.95,-.545),V(.06,1.2,-.575),V(0,1.262,-.584),V(-.06,1.2,-.575),V(-.064,.95,-.545),V(-.064,.62,-.5),V(-.058,REAR.y,REAR.z-.004)];p.push(pl(hoop,{ref:V(0,0,1),w:.0072,f:.0072,n:46,s:10},'#e6eaec',[1,.1]));p.push(pl([V(0,1.262,-.584),V(0,1.12,-.572)],{w:.034,f:.008,e:3,n:2},'#c4142a',GLO));}
 else if(xc||saddle)fitSeat();
 else CO.saddle(kit,s.brown?'leather':m?'trail':grv||s.round||L?.w===undefined&&F.cas==='10-36'?'long':'race',{dear:priceOf(id)>=2000});
 // cockpit
 if(xc)XC.cockpit(kit,L);
 else{
 if(L?.rd&&(s.wing||s.vstem||s.quill)){const y=k=>HT.clone().addScaledVector(L.ax,(k-HT.y)/L.ax.y);p.push(pl([HT.clone().addScaledVector(L.ax,.002),y(.888)],{w:.0215,f:Math.min(.028,L.hd*.85),e:2.2,n:2,s:22},'#1a1c1f',CARB));}
 const S0=L?.rd?HT.clone().addScaledVector(L.ax,(.889-HT.y)/L.ax.y):L?HT.clone().addScaledVector(L.ax,.026):V(0,.884,.399),S1=L?L.BAR:V(0,.902,.53),bd=L?L.BAR.clone().sub(V(0,.903,.532)):null,p0=p.length;if(s.wing||s.vstem||s.quill)p.push(rod(HT.clone().add(V(0,.003,-.001)),HT.clone().add(V(0,.013,-.004)),.0215,'#202327',{seg:22},CARB));
 if(s.quill)p.push(pl(s.bar?[V(0,.872,HT.z-.004),V(0,.93,HT.z-.022),V(0,.945,HT.z-.016),V(0,.944,HT.z+.01),V(0,.93,.5)]:[V(0,.86,HT.z),V(0,.9,HT.z-.012),V(0,.915,HT.z-.006),V(0,.914,HT.z+.016),V(0,.905,.53)],{w:.0118,f:.0125,e:2,n:16,s:14},'#dfe4e6',[1,.14]));
 else if(s.wing){const W=s.wing===1?[[0,.897,.385],[.012,.901,.43],[.05,.914,.468],[.115,.927,.5],[.165,.918,.523],[.2,.904,.538]]:[[0,.889,.4],[.008,.888,.455],[.045,.897,.487],[.1,.913,.512],[.155,.914,.527],[.2,.904,.538]];for(const x of[-1,1])p.push(pl(W.map(c=>V(x*c[0],c[1],c[2])),{ref:V(0,1,0),w:[[0,.015],[.25,.0125],[.6,.0082],[1,.0115]],f:s.wing===1?[[0,.024],[.2,.03],[.5,.024],[1,.0135]]:[[0,.018],[.2,.02],[.5,.021],[1,.0135]],e:2.4,n:26,s:18},'#17191c',CARB));p.push(pl([V(0,.901,.45),V(0,.904,.55)],{w:.009,f:.004,e:3,n:3,s:10},'#17191c',CARB));}
 else if(s.vstem)for(const x of[-1,1])p.push(pl([V(x*.006,.878,.401),V(x*.02,.886,.445),V(x*.056,.901,.532)],{w:[[0,.014],[1,.009]],f:.012,e:2.2,n:10,s:14},'#17191c',CARB));else CO.stem(kit,S0.clone().addScaledVector(L?L.ax:V(0,.955,-.297),m?.002:-.008),S1,L?L.ax.clone():V(0,.955,-.297),HT,{d:L?.rd?Math.min(.0245,L.hd*.72):0});
 if(s.bar){const C=s.bar==='loop'?'#1b1d20':'#e3e7e9',cm=s.bar==='loop'?[.6,.35]:[1,.13],ape=s.bar==='ape',loop=s.bar==='loop',B=x=>loop?[V(0,.93,.5),V(x*.06,.934,.503),V(x*.13,.946,.505),V(x*.195,.957,.48),V(x*.24,.962,.41),V(x*.27,.963,.335),V(x*.3,.962,.255)]:ape?[V(0,.93,.5),V(x*.06,.935,.5),V(x*.115,1.0,.488),V(x*.17,1.14,.455),V(x*.215,1.2,.42),V(x*.27,1.19,.35),V(x*.3,1.172,.27)]:[V(0,.93,.5),V(x*.07,.932,.503),V(x*.15,.95,.53),V(x*.225,.965,.5),V(x*.265,.967,.42),V(x*.285,.965,.34),V(x*.295,.962,.265)];
  for(const x of[-1,1]){const P=B(x),n=P.length;p.push(pl(P,{w:.0112,f:.0112,e:2,n:34,s:12},C,cm));p.push(pl([lp(P[n-2],P[n-3],.25),lp(P[n-2],P[n-1],.4),P[n-1]],{w:.0165,f:.0165,e:2,n:10,s:14},ape?'#f4f1e6':loop?'#17191c':'#7a4526',RUB));if(loop)p.push(pl([V(x*.128,.946,.505),V(x*.135,.951,.56),V(x*.1,.954,.612),V(0,.955,.625)],{w:.0105,f:.0105,e:2,n:18,s:12},C,cm));const h=P[n-3];p.push(pl([h.clone().add(V(x*-.004,-.008,.012)),h.clone().add(V(x*.03,-.034,-.005)),h.clone().add(V(x*.045,-.04,-.1))],{ref:V(0,1,0),w:.0045,f:.008,n:10,s:8},'#c9ced1',ALU));
   if(ape){const L=[];for(let i=0;i<7;i++)p.push(pl([P[n-1],P[n-1].clone().add(V(x*(.012+i*.006),-.05-i*.004,-.035-i*.006)),P[n-1].clone().add(V(x*(.012+i*.012),-.12-i*.006,-.03-i*.004))],{w:.0016,f:.0016,n:6,s:5},['#ff7a1f','#ffffff','#c4142a'][i%3],RUB));}}
  if(ape){for(let i=0;i<1;i++)p.push(pl([V(-.13,1.03,.48),V(.13,1.03,.48)],{ref:V(0,1,0),w:.006,f:.006,e:2,n:2,s:10},C,cm));}}
 else if(m&&!s.drop){const pb=p.length;p.push(pl([V(-.385,.93,.492),V(-.2,.914,.518),V(-.06,.903,.532),V(.06,.903,.532),V(.2,.914,.518),V(.385,.93,.492)],{ref:V(0,1,0),w:[[0,.0112],[.42,.0115],[.5,.0158],[.58,.0115],[1,.0112]],n:26,s:14},'#17191c',CARB));for(const x of[-1,1]){
  CO.grip(kit,V(x*.26,.9193,.5087),V(x*.386,.93,.4923),lo);
  if(brakes)XC.lever(kit,(u,y,z)=>V(x*u,.903+y,.532+z));
  else p.push(fin(K.at(K.box(.036,.026,.034,'#1a1c1f',{b:.006}),x*.225,.9,.524),BLK),pl([V(x*.222,.905,.538),V(x*.25,.9,.578),V(x*.33,.905,.588)],{w:.0055,f:.0075,e:3,n:10,s:10},'#2b2f33',ALU));
 }if(!lo)BP.levers(kit);if(bd)for(let i=pb;i<p.length;i++)p[i].translate(0,bd.y,bd.z);}
 else{const pb=p.length,fl=s.drop?.075:grv?.05:0,flat=aero||s.deck;if(!s.wing)p.push(pl([V(-.17,.9035,.535),V(-.09,.905,.535),V(0,.904,.533),V(.09,.905,.535),V(.17,.9035,.535)],{ref:V(0,1,0),w:flat?.0085:.0118,f:flat?.024:.0125,e:flat?2.4:2,n:16,s:14},'#17191c',CARB));if(s.deck)p.push(pl([V(-.15,.905,.53),V(-.125,.944,.475),V(0,.95,.465),V(.125,.944,.475),V(.15,.905,.53)],{ref:V(0,1,0),w:.0085,f:.015,e:2.4,n:18,s:12},'#17191c',CARB));
  for(const x of[-1,1]){CO.drops(kit,x,fl,tape,s.wing,lo);if(!lo)BP.hood(kit,x,fl,s.single);}
  if(!s.wing&&!electronic&&kit.geared)p.push(rod(V(-.05,.9,.525),V(-.2,.899,.56),.003,dk,{seg:6}));if(bd)for(let i=pb;i<p.length;i++)p[i].translate(0,bd.y,bd.z);}
 }
 // chrome fenders, a stick shift, reflectors and a kickstand
 if(s.fend)for(const [w,a0,a1] of[[REAR,-1.9,.75],[FRONT,-.95,.75]]){const P=[];for(let i=0;i<=16;i++){const a=a0+(a1-a0)*i/16;P.push(V(0,w.y+Math.cos(a)*.362,w.z+Math.sin(a)*.362));}p.push(pl(P,{w:.031,f:.004,b:.012,e:2.2,n:30,s:14},'#e6eaec',[1,.09]));for(const x of[-1,1]){const q=w===REAR?P[3]:P[2];p.push(rod(V(x*.055,w.y,w.z),q.clone().setX(x*.026),.0028,'#dfe4e6',{seg:6},[1,.15]));}}
 if(s.stick){const c=lp(ST,TT,.42).add(V(0,.013,0));p.push(fin(K.at(K.box(.05,.018,.15,'#15171a',{b:.006}),c.x,c.y,c.z,-.05),GLO),rod(c,c.clone().add(V(0,.085,.012)),.0052,'#dfe4e6',{seg:10},[1,.12]),ball(.0175,'#c4142a',c.clone().add(V(0,.095,.013)),GLO));for(let i=0;i<5;i++)p.push(fin(K.at(K.box(.022,.002,.004,'#f4f1e6',{sharp:1}),.0,c.y+.0098,c.z-.05+i*.025,-.05),RUB));}
 if(s.reflect){p.push(fin(K.at(K.box(.05,.036,.008,'#e9eef0',{b:.003}),0,HT.y-.015,HT.z+.046,-.2),[.2,.1]),fin(K.at(K.box(.042,.034,.008,'#d8202c',{b:.003}),0,.852,-.212,.15),[.2,.1]),rod(V(.045,.3,-.13),V(.115,.07,-.3),.0075,'#cfd4d7',{seg:8},[1,.2]));}
 // computer on an out-front mount
 if(!xc){
 const bd=L?L.BAR.clone().sub(V(0,.903,.532)):null;
 const pc=p.length;if(!s.quill)p.push(pl([V(.0,.902,.545),V(0,.914,.585)],{w:.007,f:.004,e:3,n:3,s:8},dk),fin(K.at(K.box(.05,.012,.08,'#121416',{b:.005}),0,.914,.605,-.18),GLO),fin(K.at(K.box(.042,.002,.058,'#8fd0c0',{b:.001}),0,.9262,.604,-.18),[0,.2]));
 if(bd)for(let i=pc;i<p.length;i++)p[i].translate(0,bd.y,bd.z);
 }
 // bottle and cage. The coffee bike carries a cup, and the bolts that slide its axle back to pull the chain tight
 if(s.rawti&&!lo){for(const x of[-1,1])for(const [y,z] of[[.004,.032],[-.0035,.052]])p.push(cyl(.0046,.0046,.0032,'#c9ced1',14,x*.0665+.0016,REAR.y+y-.004,REAR.z+z,ALU),cyl(.0024,.0024,.0036,'#0c0d0e',6,x*.0667+.0018,REAR.y+y-.004,REAR.z+z,BLK));}
 if(xc){
  const [a,b,,h]=line(L,'dt'),base=a.y<b.y?a:b,d=(base===a?b:a).clone().sub(base).normalize();
  const o=base.clone().addScaledVector(d,dA.clone().sub(base).dot(d)+.167).addScaledVector(V(0,d.z,-d.y),h+.041);
  BOTTLE[id]=[o,d];XC.bottle(kit,o,d);
 }else if(!s.bags&&!s.fend&&(!m||L?.bottle)){let up=UP,RL=null;
  if(L?.rd||L?.base){const [a,b,,h]=line(L,'dt'),lo_=a.y<b.y?a:b;up=(a.y<b.y?b:a).clone().sub(lo_).normalize();RL=lo_.clone().addScaledVector(up,dA.clone().sub(lo_).dot(up)+(m?.167:.135)).addScaledVector(V(0,up.z,-up.y),h+.041);}
  const u=V(0,up.z,-up.y),o0=RL?RL:lp(dA,dB,m?.28:.27).addScaledVector(u,s.dn[1]*(aero?.74:.95)+(aero?.033:.039)).add(V(0,m?-.01:0,m?.008:0)),t=k=>o0.clone().addScaledVector(up,k);BOTTLE[id]=[o0.clone(),up.clone()];if(s.rawti)p.push(rod(t(0),t(.108),.0262,'#f2f3f1',{r1:.0365,seg:28},[0,.55]),rod(t(.03),t(.078),.0297,'#ff6f59',{r1:.0342,seg:28},[0,.7]),rod(t(.106),t(.1115),.0385,'#25282c',{seg:28},[0,.4]),rod(t(.1115),t(.1185),.0355,'#25282c',{r1:.0325,seg:28},[0,.4]),rod(t(.1185).addScaledVector(u,.018),t(.1195).addScaledVector(u,.018),.0045,'#0c0d0e',{seg:12},BLK));else p.push(rod(t(0),t(.12),.0355,'#f2f3f1',{seg:24},[0,.35]),rod(t(.12),t(.142),.0355,'#f2f3f1',{r1:.029,seg:24},[0,.35]),rod(t(.142),t(.16),.029,'#25282c',{seg:24},[0,.5]),rod(t(.16),t(.182),.0115,'#25282c',{r1:.009,seg:14},[0,.5]),rod(t(.03),t(.075),.0361,'#ff6f59',{seg:24},[0,.4]));for(const x of[-1,1])p.push(pl([t(-.004).addScaledVector(u,-.03),t(.02).add(V(x*.036,0,0)),t(.075).add(V(x*.039,0,0)).addScaledVector(u,.012),t(.1).add(V(x*.02,0,0)).addScaledVector(u,.036)],{w:.0032,f:.0055,n:14,s:8},'#141619',CARB));}
 if(L?.base){
  const [o,d]=BOTTLE[id],u=V(0,d.z,-d.y),foot=o.clone().addScaledVector(u,-.037);
  p.push(rod(foot,foot.clone().addScaledVector(d,.095),.006,dk,{seg:8},CARB));
  for(const h of[.012,.078]){
   const q=foot.clone().addScaledVector(d,h);
   p.push(rod(q,q.clone().addScaledVector(u,-.012),.005,dk,{seg:8},CARB));
  }
 }
 if(!lo){p.push(...DT.axle((m?.0635:.0645)+dx,REAR,rs));if(!L?.lefty)p.push(...DT.axle(L?.fat?.077:L?.wide?.069:L?.sus||L&&!L.rfork&&!L.rd?.0705:.0565,FRONT,rs));}
 // Up close the chain, cassette and derailleur are live pieces that turn and shift: see drivetrain.js. Far away one still copy of them is part of the frame
 {const G=DT.gearing(id),rr=DT.rOf(G.rings.at(-1)),seat=y=>L?L.T(...L.st.at(-1)).z+(L.T(...L.st[0]).z-L.T(...L.st.at(-1)).z)*(y-L.T(...L.st.at(-1)).y)/(L.T(...L.st[0]).y-L.T(...L.st.at(-1)).y):lp(BB,ST,(y-BB.y)/(ST.y-BB.y)).z;
  if(!lo){if(!G.one){
   p.push(...DT.hanger(REAR,F.t,riding,electronic,gs).map(g=>g.translate(-dx,0,0)));
   if(!electronic)BP.shiftHousing(kit,REAR,dx);
   if(G.rings.length>1)BP.frontMech(kit,BB,rr,G.outer,seat);
  }}
  else{const ci=Math.round((G.cogs.length-1)*.5),gr=DT.rOf(G.cogs[ci]),X=DT.cogX(G,ci)-dx,Y=DT.ringX(G,G.rings.length-1)-dx,c=G.one?'#c98a3a':'#565d62',ch=P=>p.push(pl(P,{w:.0026,f:.0033,e:4,n:P.length>2?18:2,s:6},c,[.95,.3])),arc=(c,x,r,a,b,n=8)=>Array.from({length:n+1},(_,i)=>{const q=a+(b-a)*i/n;return V(x,c.y+Math.cos(q)*r,c.z+Math.sin(q)*r);}),top=L?.idler?V(Y,L.T(...L.idler).y+.03,L.T(...L.idler).z):null;
   for(let i=0;i<G.cogs.length;i+=G.one?1:3){const r=DT.rOf(G.cogs[i]);p.push(fin(K.paint(new THREE.CylinderGeometry(r,r,.002,12).rotateZ(Math.PI/2).translate(DT.cogX(G,i)-dx,REAR.y,REAR.z),G.one?c:i>7?'#878e93':'#c3c9cc'),[.95,.3]));}
   if(top){ch([V(Y,BB.y+rr*.7,BB.z+rr*.72),top.clone().add(V(0,-.02,.027)),top]);ch([top,V(X,REAR.y+gr,REAR.z)]);}else ch([V(Y,BB.y+rr,BB.z),V(X,REAR.y+gr,REAR.z)]);ch(arc(REAR,X,gr,0,-2.75));ch(arc(BB,Y,rr,0,3.2,10));
   if(G.one)ch([V(Y,BB.y-rr,BB.z),V(X,REAR.y-gr,REAR.z)]);else{const a=V(X,REAR.y-gr-.05,REAR.z-.008),b=V(X,a.y-(m?.088:.07),a.z+.02);ch([V(X,REAR.y-gr*.92,REAR.z-gr*.38),V(X,a.y,a.z+.022),V(X,b.y+.004,b.z-.022),V(X,b.y-.024,b.z+.004),V(Y,BB.y-rr,BB.z-.006)]);BP.mech(kit,REAR,a,b,1);}}}
 // a tire always gets its gap: whatever would touch it is pressed back, which is also how real frames get their cut-outs
 for(const g of l){const q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i);if(Math.abs(x)>kit.tw*.85)continue;for(const w of[REAR,FRONT]){const d=Math.hypot(y-w.y,z-w.z);if(d<.347&&d>.27&&(w===FRONT||z>-.2)){const k=.347/d;q.setY(i,w.y+(y-w.y)*k);q.setZ(i,w.z+(z-w.z)*k);}}}}
 Q=1;return[K.merge(l),K.merge(p)];}
// cranks and chainrings, turned by the rider's feet
// Display the drive-side arm pointing forward along the stay. The stay on
// a full-suspension frame can start well above the bottom bracket.
export function displayPhase(id){
 const {L,BB,REAR}=geoOf(id),root=L?.piv?L.T(...L.piv):BB;
 return Math.atan2(root.z-REAR.z,root.y-REAR.y);
}
export function crank(type='road',lo=0,rings=type==='mtb'?[32]:type==='gravel'?[42]:[35,48],dx=0,gs='shim',x=DT.RX,tier='mid'){Q=lo?.42:1;const p=[],m=type==='mtb',g=type==='gravel',r=m?.066:g?.083:.098,n=rings.at(-1),R=DT.rOf(n),fitted=x!==DT.RX;
 if(m&&fitted){
  const ring=K.paint(DT.xcRing(n,x,lo,gs),tier==='low'?'#787e84':'#141619');
  p.push(fin(ring,[tier==='high'?2+R:.87,tier==='high'?.29:.31]));
  XC.crank({p,pl,cyl,rod,lo},x,CR,tier);
  Q=1;return K.merge(p);
 }
 const machined=tier!=='low';
 p.push(fin(K.paint(lo?new THREE.TorusGeometry(R-.006,.007,4,18).rotateY(Math.PI/2).translate(x,0,0):DT.ringShape(n,0,Math.min(R-.012,fitted?r*.68:r*.74+(m?-.002:.004)),.0021,m?12:16).translate(x,0,0),machined?'#17191d':'#aeb5b9'),[machined?2+R:.95,.26]));
 if(rings.length>1){
  const small=DT.rOf(rings[0]);
  p.push(fin(K.paint(lo?new THREE.TorusGeometry(small-.005,.005,4,16).rotateY(Math.PI/2).translate(x+.0085,0,0):DT.ringShape(rings[0],x+.0085,small-.0125,.002),machined?'#212329':'#8c9498'),[machined?2+small:.95,.3]));
 }
 // the spider. SCRAM bolts a flat star right to the crank, Shimmyno has four wide arms set in two close pairs, Champagnolo four thin ones
 const SA=gs==='shim'?[-.5,.5,2.64,3.64]:gs==='champ'?[.36,1.93,3.5,5.07]:[0,1.571,3.142,4.712];
 if(fitted)for(const a of SA){
  const pad=r*.74;
  if(lo)p.push(rod(V(x-.004,Math.cos(a)*pad,Math.sin(a)*pad),V(x,Math.cos(a)*(R-.007),Math.sin(a)*(R-.007)),.006,'#24282c',{seg:6},CARB));
  else p.push(cyl(.007,.007,rings.length>1?.017:.009,'#24282c',10,x+(rings.length>1?.009:.001),Math.cos(a)*pad,Math.sin(a)*pad,ALU));
 }
 for(const a of SA)p.push(pl([V(x-.006,0,0),V(x-.0055,Math.cos(a)*r*.4,Math.sin(a)*r*.4),V(x-.004,Math.cos(a)*r*.74,Math.sin(a)*r*.74)],{ref:V(1,0,0),w:gs==='scram'?.003:.0045,f:gs==='champ'?[[0,.013],[.5,.0062],[1,.0068]]:gs==='scram'?[[0,.021],[.5,.0085],[1,.0095]]:[[0,.02],[.5,.0125],[1,.0098]],e:3,n:lo?2:6,s:10},'#15171a',CARB));
 if(gs==='scram'&&!lo)for(let i=0;i<8;i++){const a=i*.7854;p.push(cyl(.0021,.0021,.0014,'#c9ced1',8,x-.0092,Math.cos(a)*.0225,Math.sin(a)*.0225,ALU));}
 if(!lo)for(const a of SA){p.push(cyl(.0048,.0048,.0022,'#c9ced1',14,x-.0095,Math.cos(a)*r*.74,Math.sin(a)*r*.74,ALU));}
 for(const s of[-1,1]){const y=s>0?-1:1;p.push(pl([V(s*.071,y*-.018,0),V(s*.0715,y*.02,0),V(s*.079,y*CR*.6,0),V(s*.0815,y*(CR+.012),0)],{ref:V(1,0,0),w:[[0,.0105],[.3,.0115],[1,.0075]],f:[[0,.02],[.2,.0205],[.7,.0125],[1,.0135]],e:2.6,n:14,s:16},'#121417',CARB),cyl(.0115,.0115,.004,'#3b4146',16,s*.0835+.002+(s>0?0:0),0,0,ALU),rod(V(s*.08,y*CR,0),V(s*.128,y*CR,0),.0052,mt,{seg:12},ALU));}
 p.push(cyl(.0145,.0145,.14,'#2a2e32',18,.07,0,0,ALU));Q=1;const g_=K.merge(p);return dx?widen(g_,dx):g_;}
// pedals stay level with the shoe
export function pedal(type='road',lo=0){return BP.pedal({fin,plate,blobby,cyl,rod,K,mats:{CARB,ALU,BLK}},type,lo);}
// brand lettering on both sides of the down tube, plus the head badge and the model name on the top tube
export function decals(id,pal,skin,group){const F=FRAMES[id],s=F.sh,cv=document.createElement('canvas');cv.width=1024;cv.height=512;const x=cv.getContext('2d'),H=150,mk=F.mark||F.b,w=wordW(mk,H),k=Math.min(1,1000/w);x.save();x.translate(8,20);x.scale(k,k);word(x,mk,H,F.foil?'#ffffff':pal[2]);x.restore();badge(x,F.b,830,300,180);if(F.b==='old'){x.save();x.translate(830,20);x.scale(1.8,1.8);otMark(x,pal.s==='nose'?pal[0]:pal[2]);x.restore();}
 x.fillStyle=F.foil?'#ffffff':pal[2];// each house sets its model names its own way: light and leaning, large, or with something in front of it
 const big=F.b==='ditch'?1.5:1,CW=F.mark==='pw'&&/^C-Works /.test(F.n),pre=CW?'C-WORKS':F.b==='schlep'?'PROJECT NONE':'';x.textBaseline='middle';const MN=s.fold?'Folded in London':CW?F.n.replace(/^C-Works /,''):F.n;let px=10;if(pre){x.save();x.font=`italic 700 ${CW?92:62}px "Barlow Condensed",sans-serif`;const h=K.C(pal[0]).getHSL({}),red=CW&&!(h.s>.4&&(h.h<.06||h.h>.93));if(red)x.fillStyle='#e01a2b';x.fillText(pre,px,400);px+=x.measureText(pre).width+36;x.restore();}
 x.font=F.b==='lore'?'italic 300 96px Barlow,sans-serif':F.b==='ditch'?'700 96px "Barlow Condensed",sans-serif':F.b==='jel'||s.rawti?'italic 400 84px Georgia,serif':'700 92px Barlow,sans-serif';const mw=Math.min(790,px-10+x.measureText(MN).width);x.fillText(MN,px,400,Math.max(200,800-px));
 // the old houses bolt on a badge of real metal: the same shape in brass, stacked up under the picture
 const metal=['bat','willy','col','rib','prov'].includes(F.b);if(metal){const q=document.createElement('canvas');q.width=q.height=180;const y=q.getContext('2d');badge(y,F.b,0,0,180);y.globalCompositeOperation='source-in';const g=y.createLinearGradient(0,0,180,180);g.addColorStop(0,'#fff3c8');g.addColorStop(.45,'#c9983e');g.addColorStop(1,'#7a5418');y.fillStyle=g;y.fillRect(0,0,180,180);x.drawImage(q,600,176,165,165);}

 const L=layout(s.lay),fo=s.fold&&FOLD,ld=fo?fo.main:L&&line(L,'dt'),lt=L&&line(L,'tt'),dw=ld?ld[2]:s.dn[0],df=ld?ld[3]:s.dn[1],tw=fo?.0165:L?lt[2]:s.tt[0],tf=fo?.0165:L?lt[3]:s.tt[1],DR=L?.round||s.round;const a=ld?(ld[0].y<ld[1].y?ld[0]:ld[1]):V(0,.297,-.008),b=ld?(ld[0].y<ld[1].y?ld[1]:ld[0]):V(0,.752,.469),dir=b.clone().sub(a),LN=dir.length();dir.normalize();const up=V(0,dir.z,-dir.y),hh=Math.min(df*(DR?1.75:L?1.8:1.5),L?.078:.066),NS=L&&pal.s==='nose',ln=Math.min(LN*(NS?.74:L?.sus?.93:L?1.02:.72),hh/((H*k+30)/(w*k+16))),h2=ln*(H*k+30)/(w*k+16),c=a.clone().addScaledVector(dir,LN*(NS?.36:L?.sus?.44:L?.47:.52));
 const st=fo?fo.seat[0]:L?(lt[0].z<lt[1].z?lt[0]:lt[1]):V(0,(F.t==='mtb'?.7:.8)-(s.slope||0),-.15),tt=fo?fo.seat[1]:L?(lt[0].z<lt[1].z?lt[1]:lt[0]):V(0,.835-(F.t==='mtb'?.02:0),.413),td=tt.clone().sub(st).normalize(),tu=V(0,td.z,-td.y),th=tf*1.25*big,tl=th*mw/110;
 // Italian houses wear a flag round the seat tube, and Bianchovy its sea green, whatever color the rest is
 const FL={col:['#1f8a4c','#f6f4ee','#c8202c'],bat:['#1f8a4c','#f6f4ee','#c8202c'],pin:['#1f8a4c','#f6f4ee','#c8202c'],bia:['#17191c','#7fd6c4','#17191c']}[F.b],ls=L&&line(L,'st');if(FL)FL.forEach((h,i)=>{x.fillStyle=h;x.fillRect(8+i*40,470,40,40);});
 skin??=frame(id)[0];const sp=skin.attributes.position.array,six=skin.index?.array,sT=(six?six.length:sp.length/3)/3;
 const subSkin=(c_,A_,N_,W_,la_,rn_,rw_)=>{const ha=la_*.5+.02,rad=Math.max(rn_,rw_)*2.6,rx=Math.abs(A_.x)*ha+(Math.abs(N_.x)+Math.abs(W_.x))*rad,ry=Math.abs(A_.y)*ha+(Math.abs(N_.y)+Math.abs(W_.y))*rad,rz=Math.abs(A_.z)*ha+(Math.abs(N_.z)+Math.abs(W_.z))*rad;
  const x0=c_.x-rx,x1=c_.x+rx,y0=c_.y-ry,y1=c_.y+ry,z0=c_.z-rz,z1=c_.z+rz,out=[];
  for(let t=0;t<sT;t++){const i0=(six?six[t*3]:t*3)*3,i1=(six?six[t*3+1]:t*3+1)*3,i2=(six?six[t*3+2]:t*3+2)*3;
   const ax=sp[i0],bx=sp[i1],cx=sp[i2];if((ax<x0&&bx<x0&&cx<x0)||(ax>x1&&bx>x1&&cx>x1))continue;
   const ay=sp[i0+1],by=sp[i1+1],cy=sp[i2+1];if((ay<y0&&by<y0&&cy<y0)||(ay>y1&&by>y1&&cy>y1))continue;
   const az=sp[i0+2],bz=sp[i1+2],cz=sp[i2+2];if((az<z0&&bz<z0&&cz<z0)||(az>z1&&bz>z1&&cz>z1))continue;
   out.push(ax,ay,az,bx,by,bz,cx,cy,cz);}
  return{attributes:{position:{array:new Float32Array(out)}}};};
 const X=V(1,0,0),J=[],put=(sk,o)=>J.push(wrap(sk,o));
 const dtSk=subSkin(c,dir,X,up,ln,dw,df),tc=s.topMark?lpv(L.ST,L.HT,.73).addScaledVector(tu,-.019):lpv(st,tt,L?.5:.68),ttSk=subSkin(tc,td,X,tu,s.topMark?.137:tl,tw,tf);
 let stFlSk=null,stBgSk=null,stA,stB,stD,stFw,stE;
 if(ls&&(FL||['willy','rib','prov','old'].includes(F.b))){stA=ls[0].y<ls[1].y?ls[0]:ls[1];stB=stA===ls[0]?ls[1]:ls[0];stD=stB.clone().sub(stA).normalize();const u=V(0,stD.z,-stD.y);stFw=u.z>0?u:u.clone().negate();stE=Math.min(.03,ls[3]*1.7);if(FL)stFlSk=subSkin(lpv(stA,stB,.5),stD,X,stFw,.03,ls[2],ls[3]);if(!(FL&&F.b==='bia'))stBgSk=subSkin(lpv(stA,stB,FL?.72:.6),stD,X,stFw,stE,ls[2],ls[3]);}
 const brandUV=[0,1-(20+H*k+22)/512,(w*k+16)/1024,(H*k+30)/512],modelUV=[8/1024,1-455/512,mw/1024,110/512];
 if(group&&!DT.gearing(id).one){
  const axle=geoOf(id).REAR;
  // Use spare space in the frame atlas for the fixed derailleur cover.
  const road=F.t==='road',xc=F.t==='mtb',P=[],U=[];
  const text=group.split(' ').slice(1).join(' ').replace(/ Seagull$/,'').toUpperCase();
  x.save();x.font='italic 800 84px Barlow,sans-serif';x.textAlign='center';
  x.fillStyle=group.startsWith('SCRAM')?'#14171b':'#f1f2f3';x.textBaseline='middle';x.fillText(text,264,266,470);x.restore();
  const angle=road?1.28:1.49,cs=Math.cos(angle),sn=Math.sin(angle);
  for(const [u,v] of[[0,0],[1,0],[1,1],[0,1]]){
   const a=(u-.5)*(road?.026:xc?.021:.023),b=(v-.5)*(road?.006:.008);
   P.push(-.08415,axle.y-(road?.034:.027)+sn*a+cs*b,axle.z-(road?.039:.014)+cs*a-sn*b);
   U.push((12+u*504)/1024,1-(322-v*112)/512);
  }
  J.push({P,U,I:[0,1,2,0,2,3]});
 }
 // A single model inscription on the upper or rear face, never mirrored
 // onto both sides. Use the local centerline to follow the tube taper.
 if(s.modelOn==='seatBack'||s.modelOn==='top'){
  const back=s.modelOn==='seatBack',tube=back?L.st:L.tt;
  const point=i=>L.T(tube[i][0],tube[i][1]),a=point(back?0:1),b=point(back?1:2);
  const A=b.clone().sub(a).normalize(),N=V(0,A.z,-A.y).multiplyScalar(back?-1:1);
  const W=N.clone().cross(A),center=lpv(a,b,back?.57:.43);
  const la=back?.064:.103,rn=tube[1][2],rw=tube[1][3];
  put(subSkin(center,A,N,W,la,rn,rw),{c:center,A,N,W,la,lb:.016,rn,rw,uv:modelUV,lift:.00022});
 }
 for(const sd of[-1,1]){const g=sd<0?1:-1,N=V(sd,0,0);
  if(L?.base){
   if(s.topMark){
    J.push(printSide(ttSk,tc,td,tu,sd,.137,.023,brandUV));
   }else{
    J.push(printSide(dtSk,c,dir,up,sd,ln,h2,brandUV));
   }
   if(s.modelOn==='seatStay'){
    const along=V(0,.64,1).normalize(),normal=V(0,along.z,-along.y),stay=V(0,.45,-.316);
    J.push(printSide(subSkin(stay,along,X,normal,.06,.03,.01),stay,along,normal,sd,.038,.012,modelUV));
   }
   if(s.forkMark){
    const axis=L.FRONT.clone().sub(L.HB).normalize(),across=V(0,axis.z,-axis.y);
    const center=lpv(L.FRONT,L.HB,.39),blade=subSkin(center,axis,X,across,.17,.032,.022);
    J.push(printSide(blade,center,axis,across,sd,.104,.012,brandUV));
   }
   if(s.stayMark){
    const along=V(0,L.rd?-.14:-.02,1).normalize(),normal=V(0,along.z,-along.y),stay=V(0,L.rd?.32:.336,-.269);
    J.push(printSide(subSkin(stay,along,X,normal,.14,.029,.012),stay,along,normal,sd,.13,.014,brandUV));
   }
  }else{
   put(dtSk,{c,A:dir.clone().multiplyScalar(g),N,W:up,la:ln,lb:h2,rn:dw,rw:df,uv:brandUV});
   put(ttSk,{c:tc,A:td.clone().multiplyScalar(g),N,W:tu,la:tl,lb:th,rn:tw,rw:tf,uv:modelUV});
  }
  if(stFlSk)put(stFlSk,{c:lpv(stA,stB,.5),A:stD,N,W:stFw,la:.03,lb:Math.PI*(ls[2]+ls[3])/2*1.02,rn:ls[2],rw:ls[3],n:4,m:20,uv:[9/1024,2/512,118/1024,39/512]});
  if(stBgSk)put(stBgSk,{c:lpv(stA,stB,FL?.72:.6),A:stD,N,W:stFw.clone().multiplyScalar(-sd*-1).multiplyScalar(-1),la:stE,lb:stE,rn:ls[2],rw:ls[3],turn:1,uv:F.b==='old'?[830/1024,1-200/512,180/1024,180/512]:[830/1024,1-480/512,180/1024,180/512]});}
 // head badge, bent round the front of the head tube
 if(!fo){const a=L?L.HB:HB0,b=L?L.HT:HT0,D=b.clone().sub(a).normalize(),h=L?(L.hd||.03):(s.ht||.027),B0={c:lpv(a,b,.52),A:D,N:V(0,-D.z,D.y),W:X,rn:h,rw:.0245,turn:1,m:14,n:10},hbSk=subSkin(B0.c,B0.A,B0.N,B0.W,.042,B0.rn,B0.rw);if(metal)for(let i=0;i<4;i++)put(hbSk,{...B0,la:.0418,lb:.0418,lift:.0005+i*.0004,uv:[600/1024,1-341/512,165/1024,165/512]});put(hbSk,{...B0,lift:metal?.0021:.0005,la:.038,lb:.038,rn:h,rw:.0245,turn:1,uv:[830/1024,1-480/512,180/1024,180/512],m:14,n:10});}
 const G=join(J);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const DM=new THREE.MeshStandardMaterial({map:t,roughness:.24,envMapIntensity:1.3,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 // rainbow foil lettering: the colors slide along the logo as you move past it
 if(F.foil){const DL=K.C(pal[0]).getHSL({}).l>.45;DM.userData.dl=DL;DM.roughness=.22;DM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  if(!(vMapUv.x>.8&&vMapUv.y<.45)){vec3 fv=normalize(vViewPosition);float fp=vMapUv.x*1.5-vMapUv.y*.5+dot(fv,vec3(1.7,.9,.4))*1.1;vec3 fr=.5+.5*cos(6.2832*(fp+vec3(0.,.33,.67)));fr=mix(vec3(dot(fr,vec3(.333))),fr,1.35)*__K__;float fs=pow(.5+.5*sin(vMapUv.x*24.+vMapUv.y*9.+dot(fv,vec3(9.,5.,2.))),6.);diffuseColor.rgb=mix(max(fr,0.),vec3(1.),.6*fs*fs);}`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*__E__;').replace('__K__',DL?'.62':'1.').replace('__E__',DL?'.0':'.35');};DM.customProgramCacheKey=()=>'foil'+DM.userData.dl;}
 return[G,DM];}
const lpv=(a,b,t)=>a.clone().lerp(b,t);
const TIRE={road:.0145,gravel:.02,mtb:.0305};
export const tireOf=id=>FRAMES[id].sh.tire||TIRE[FRAMES[id].t];
export const valveAngle=wk=>{
 const w=WHEELS[wk];
 return Math.PI*(w.g3?3:1)/w.sp;
};
// External rim widths in mm. Preserve the casing and fork envelope on
// small and fat wheels, and use the same section for the printed surface.
const rimWidth=(w,tw)=>{
 if(tw>.045)return .0385;
 const widths={ched:[29,32,36],zip:[28,30],resv:[32,34,36],champ:[27,31],heavy:[24,30],havoc:[26,30,35],nerd:[28,30,35],jel:[23,27,31]};
 const mm=widths[w.b]?.[w.t==='road'?0:w.t==='gravel'?1:2]??(w.t==='road'?28:w.t==='gravel'?31:35);
 return Math.min(tw*1.1,mm*.0005);
};
const wave=(w,a)=>w.wave?Math.sin(a*12)*.0055:0;
// Like the hub and spoke stand-ins, this is replaced on a private wheel
// copy. Never infer the paintable area from similar shades of rubber.
export const WALL_INK='#fdfe01';
export function wheel(wk,tw,type,front,lo=0,wr=.342,dx=0,rs=0,xc=0,tread='',paintWall=false,brakes=''){const fat=tw>.045,sml=wr<.3;Q=lo?.45:1;const W=WHEELS[wk],D=sml?Math.min(.024,W.d):fat?Math.min(.024,W.d):front&&W.df||W.d,l=[],R=wr-tw,kn=type!=='road'&&(fat||!tread),N=lo?28:xc===2?112:72;
 // tire: a real casing profile with a tread band
 {const pr=[],k=n_(16);for(let i=0;i<=k;i++){const a=(i/k)*4.5-2.25;pr.push([Math.sin(a)*tw,R+Math.cos(a)*tw]);}
  const pos=[],ix=[],c0=K.C('#1b1d1f'),c1=K.C(paintWall?WALL_INK:type==='gravel'?'#a67c4e':type==='road'?'#232528':'#26282b');
  for(let i=0;i<=N;i++){const A=i/N*6.2832;for(const [x,r] of pr)pos.push(x,Math.cos(A)*r,Math.sin(A)*r);}
  const col=[];
  for(let i=0;i<N;i++)for(let j=0;j<k;j++){
   const a=i*(k+1)+j,b=a+k+1;ix.push(a,b,a+1,a+1,b,b+1);
   // Paint whole casing strips after splitting the vertices so the
   // sidewall ends cleanly at the shoulder and bead.
   const angle=Math.abs((j+.5)/k*4.5-2.25),c=angle>1&&angle<2?c1:c0;
   for(let v=0;v<6;v++)col.push(c.r,c.g,c.b);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
  const q=g.attributes.normal;for(let j=0;j<=k;j++){const e=N*(k+1)+j;q.setXYZ(e,q.getX(j),q.getY(j),q.getZ(j));}
  const casing=fin(g,RUB);casing.setAttribute('color',new THREE.Float32BufferAttribute(col,3));l.push(casing);
 }
 if(kn&&!lo){const n=type==='mtb'?64:84;for(let i=0;i<n;i++){const a=i/n*6.2832;for(const s of fat?i%2?[-.75,-.25,.25,.75]:[-1.05,-.5,0,.5,1.05]:i%2?[-.5,.5]:[-1,0,1]){const e=Math.abs(s),th=s*.95,rr=R+Math.cos(th)*tw*1.02;l.push(fin(K.at(K.box(tw*(fat?.25:type==='mtb'?.36:.24),type==='mtb'?.0052:.0026,type==='mtb'?.013:.0085,'#17191b',{sharp:1}),Math.sin(th)*tw*1.02,Math.cos(a)*rr,Math.sin(a)*rr,a,0,-th*(1)),RUB));}}}
 if(tread&&!fat&&!lo)XC.tread({l,fin,K},R,tw,xc===2,tread,type==='gravel');
 // rim: a ring with real depth
 const r1=R-tw*.5,r0=r1-D,n=lo?28:W.wave?96:72,hw=rimWidth(W,tw),prof=[[r1,-hw*.86],[r1-.003,-hw],[lerp(r1,r0,.4),-hw*1.03],[lerp(r1,r0,.8),-hw*.66],[r0+.0015,-hw*.26],[r0,0],[r0+.0015,hw*.26],[lerp(r1,r0,.8),hw*.66],[lerp(r1,r0,.4),hw*1.03],[r1-.003,hw],[r1,hw*.86]],m_=prof.length,pos=[],ix=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,wv=wave(W,a);for(const [r,x] of prof){const q=r+wv*((r1-r)/D);pos.push(x,Math.cos(a)*q,Math.sin(a)*q);}}for(let i=0;i<n;i++)for(let j=0;j<m_-1;j++){const a=i*m_+j,b=a+m_;ix.push(a,a+1,b,b,a+1,b+1);}{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const N=g.attributes.normal;for(let j=0;j<m_;j++){const e=n*m_+j,x=N.getX(j)+N.getX(e),y=N.getY(j)+N.getY(e),z=N.getZ(j)+N.getZ(e),L=Math.hypot(x,y,z);N.setXYZ(j,x/L,y/L,z/L);N.setXYZ(e,x/L,y/L,z/L);}l.push(fin(K.paint(g,W.rim),W.mat.startsWith('Alloy')?[.9,.3]:[.15,.24]));}
 // g3: spokes in bunches of three, two to the drive side and one between them. cs: flat blades this wide. odd: one spoke in its own color
 for(let i=0;i<W.sp;i++){
  const j=i%3-1,a=W.g3?(i/3|0)/(W.sp/3)*Math.PI*2+j*.105:i/W.sp*Math.PI*2,s=W.g3?(j?-1:1):i%2?1:-1,tw_=W.g3?j*.75:(i%4<2?1:-1)*(W.cs>.004?.16:.34),sc=W.odd&&!i?W.odd:W.sc;
  const rim=d=>V(0,Math.cos(a),Math.sin(a)).multiplyScalar(r0+wave(W,a)+d);
  const hub=r=>V(s<0&&!front?-.0165:s*.024,Math.cos(a+tw_)*r,Math.sin(a+tw_)*r);
  if(W.cs||W.g3){
   const al=W.mat.startsWith('Alloy');
   l.push(pl([hub(.021),rim(.004)],{ref:V(1,0,0),w:.0011,f:W.cs?[[0,W.cs*1.25],[.2,W.cs],[1,W.cs*(al?.8:1.1)]]:.0025,e:2,n:lo?1:3,s:lo?4:6},sc,al?ALU:CARB));
   continue;
  }
  l.push(fin(K.rod(hub(.022).toArray(),rim(.004).toArray(),W.str?.0021:.0012,sc,{seg:lo?3:W.str?6:4}),W.str?RUB:ALU));
  if(!lo)l.push(fin(K.rod(rim(-.009).toArray(),rim(.003).toArray(),.0021,'#3b4146',{seg:5}),ALU));
 }
 // hub, end caps, rotor
 l.push(cyl(.0125,.0125,.066,W.hc,20,.033,0,0,ALU),cyl(.0085,.0085,.108,'#24272b',14,.05,0,0,ALU));for(const s of[-1,1])l.push(cyl(.0235,.0235,.0038,W.hc,24,(s<0&&!front?-.0145:s*.024)+.0019,0,0,ALU));
 if((xc||brakes)&&!lo&&!rs)XC.rotor({l,fin,K,cyl,plate},type==='mtb'?front?.1:.09:.08,.042,xc===2,brakes);
 else if(!sml&&!rs)BP.rotor({l,fin,plate,blobby,cyl,K,n_,mats:{ALU}},type==='mtb'?front?.1:.09:.08,lo);
 // valve, halfway between two spokes
 if(!lo){const a=valveAngle(wk),q=r=>V(0,Math.cos(a),Math.sin(a)).multiplyScalar(r0+wave(W,a)+r);l.push(rod(q(.004),q(-.024),.0026,'#1b1d20',{seg:8},ALU),rod(q(-.024),q(-.034),.0019,'#c9ced1',{seg:8},ALU),rod(q(.002),q(-.003),.0042,'#2b2f33',{seg:10},ALU));}
 Q=1;const g_=K.merge(l);return dx?widen(g_,dx,.095):g_;}
// Hub shell graphics use the lower strip of the rim texture. The two
// impressions share the wheel's rotation and the existing decal draw.
function barrel(x,{brand,model,ink}){
 const mark=(b,left,top,width,h,c=ink)=>{
  x.save();x.translate(left,top);x.scale(width/wordW(b,h),1);word(x,b,h,c);x.restore();
 };
 x.save();
 if(model==='loud'){
  mark(brand,12,95,220,36);
  x.fillStyle='#b62432';x.fillRect(245,84,130,61);
  x.font='italic 900 51px Barlow,sans-serif';x.fillStyle='white';x.fillText('240',259,132);
 }else if(model==='yorks'){
  mark(brand,9,88,211,48);
  x.fillStyle=ink;x.font='italic 800 46px Barlow,sans-serif';x.fillText('PRO 5',235,129,141);
 }else if(model==='ceramic'){
  if(brand)mark(brand,66,78,252,33);
  mark('cspd',73,brand?123:97,238,brand?20:30);
 }else if(model==='hush'){
  x.fillStyle=ink==='#23262a'?'#912832':ink;
  x.font='italic bold 60px Georgia,serif';x.textAlign='center';x.fillText('Phil Would',192,131,352);
 }else{
  if(model==='bees'){x.fillStyle=ink;x.fillRect(12,77,360,3);x.fillRect(12,142,360,3);}
  mark(brand,16,91,352,41);
 }
 x.restore();
}
// lettering around the rim, both sides
export function rimDecal(wk,tw,front,wr=.342,hub){const fat=tw>.045,W=WHEELS[wk],D=wr<.3||fat?Math.min(.024,W.d):front&&W.df||W.d,R=wr-tw*1.5,d=D*.74,r1=R-D*.1,r0=r1-d,hw=rimWidth(W,tw)+.0012,c=document.createElement('canvas');c.width=1024;c.height=160;const x=c.getContext('2d'),col=W.dc?W.dc:W.rim==='#aeb6ba'?'#2b3136':W.str?'#8fb4f0':W.b==='karen'?'#f3a6d8':W.b==='ind'?W.sc:'#f1efe6',k=(r0+r1)*Math.PI/3/d/16; // one label covers a third of the wheel
 if(!W.factory){
  x.save();x.scale(1/k,1);const h=W.b==='champ'?46:34,w=wordW(W.b,h);x.translate(40,W.b==='champ'?4:15);word(x,W.b,h,col);x.translate(w+44,W.b==='champ'?11:0);x.font='600 26px Barlow,sans-serif';x.textBaseline='middle';x.fillStyle=col;x.globalAlpha=.8;x.fillText(W.n,0,18);x.restore();
 }
 const n=W.wave?96:72,P=[],Q=[],ix=[];for(const s of[-1,1]){const o=P.length/3;for(let i=0;i<=n;i++){const a=-s*i/n*Math.PI*2,u=i/n*3;for(const [r,v,q] of[[r1,1,1.02],[R-D*.4,.595,1.03],[r0,0,.64]]){const radius=r+wave(W,a)*(R-r)/D;P.push(s*hw*q,Math.cos(a)*radius,Math.sin(a)*radius);Q.push(u,v);}}for(let i=0;i<n;i++)for(const j of[0,1]){const a=o+i*3+j;ix.push(a,a+1,a+3,a+3,a+1,a+4);}}
 const normals=[];
 for(let i=0;i<P.length;i+=3)normals.push(Math.sign(P[i]),0,0);
 for(let i=1;i<Q.length;i+=2)Q[i]=.6+.4*Q[i];
 if(hub){
  barrel(x,hub);
  for(const angle of[1,1+Math.PI]){
   for(let j=0;j<=12;j++){
    const u=j/12,a=angle+(u-.5)*.89,y=Math.cos(a),z=Math.sin(a),i=P.length/3;
    for(const side of[0,1]){
     P.push(side?.0175:front?-.0175:-.008,.01261*y,.01261*z);
     normals.push(0,y,z);Q.push(side*.375,(1-u)*.6);
    }
    if(j)ix.push(i-2,i,i-1,i-1,i,i+1);
   }
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Q,2));g.setIndex(ix);g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return[g,new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.6,side:THREE.DoubleSide})];}

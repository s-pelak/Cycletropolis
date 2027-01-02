// The small hard parts that make a bike look real up close: brakes, rotors, chain links, pedals, hoses, and the lettering on forks, shocks and tires.
// t is the kit from bikekit.js. Space is the same: +z forward, y up, -x is the drive side.
import * as THREE from 'three';import {word,wordW} from './logos.js';import {BRANDS,FRAMES,TIRES,HOUSE} from './garage.js';import {layout,forkOf} from './mtb.js';
import {socket,motif} from './xc.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t;
const RX=.042; // the plane the brake rotors turn in
// where a flat cut through some geometry lands: calls f with the crossing points. ax is 1 for a level cut, 2 for a cut across the bike
function cut(gs,ax,c,f){for(const g of gs){const p=g.attributes.position.array,ix=g.index?.array,n=ix?ix.length:p.length/3,I=i=>(ix?ix[i]:i)*3;for(let i=0;i<n;i+=3)for(let j=0;j<3;j++){const a=I(i+j),b=I(i+(j+1)%3),u=p[a+ax]-c,v=p[b+ax]-c;if(u*v<0){const k=u/(u-v);f(lerp(p[a],p[b],k),lerp(p[a+1],p[b+1],k),lerp(p[a+2],p[b+2],k));}}}}
// One brake caliper. C is the axle, T runs along the leg or stay it is bolted to, N points away from that leg. off is how far the mounting face is from the axle line
function caliper(t,C,T,N,off,tw,mount,four=0,ex=0){const {p,fin,plate,blobby,cyl,rod,pl,K,mats:{ALU,BLK,RUB}}=t,at=(a,b,x=RX)=>C.clone().addScaledVector(T,a+ex).addScaledVector(N,off+b).setX(x),out=P=>blobby(P.map(([a,b])=>at(a,b,0)),4),W=.0068;
 // two halves with the rotor running between them, and a bridge over its edge
 if(t.brakes==='motif'){
  // Centre the pads on the swept track. Only the outer bridge crosses
  // the disc plane; the two sculpted halves sit either side of it.
  const radius=mount?.09:.1,center=Math.sqrt((radius-.008)**2-(off+.015)**2)-ex;
  const point=(a,b,x)=>at(center+a,b,x);
  const silver='#bdc1c4',alloy=[.75,.28];
  const shell=[[-32,5],[-30,0],[-19,0],[-7,11],[-4,12],[21,3],[30,6],[30,13],[7,30],[4,31],[-20,30],[-30,23]]
   .map(([a,b])=>point(a/1000,b/1000,0));
  for(const s of[-1,1]){
   p.push(fin(K.paint(plate(shell,.010,.002).translate(RX+s*.010,0,0),silver),alloy),
    rod(point(-.014,.014,RX+s*.003),point(.014,.014,RX+s*.003),.0017,'#947866',{seg:10},BLK));
   for(const [a,b] of[[-.023,.019],[.022,.011]])socket(t,point(a,b,RX+s*.017),V(s,0,0),.0044);
  }
  for(const a of[-.028,.026])p.push(rod(point(a,-.014,RX+.013),point(a,.009,RX+.013),.006,silver,{seg:16},alloy));
  p.push(rod(point(.022,.01,RX-.012),point(.022,.01,RX+.012),.007,silver,{seg:16},alloy),
   rod(point(.018,.016,RX+.005),at(.093,.016,RX+.004),.004,'#595f63',{seg:14},ALU));
  const across=T.clone().addScaledVector(N,-.29).normalize().multiplyScalar(mount?-1:1);
  motif(t,point(0,.021,RX+.0172),across,V(1,0,0).cross(across),.023);
  if(mount)p.push(pl([at(.09,.016,RX+.004),at(.104,.019,RX+.005),...mount(at)],{w:.0024,f:.0024,n:16,s:7},'#101113',RUB));
  return;
 }
 if(t.brakes){
  const v4=t.brakes==='v4',ice=t.brakes==='ice'||t.brakes==='trail';
  const radius=four?mount?.09:.1:.08;
  const center=Math.sqrt(Math.max(.001,(radius-.008)**2-(off+.014)**2))-ex;
  const q=(a,b,x=RX)=>at(center+a*.001,b*.001,x);
  const profile=v4?[[-33,3],[-32,15],[-19,28],[17,28],[32,16],[32,1],[21,-2],[12,4],[-14,4],[-23,-2]]:
   ice?[[-29,3],[-26,17],[-14,25],[8,29],[26,19],[30,6],[21,1],[11,4],[-12,4],[-20,0]]:
   [[-25,2],[-28,13],[-18,23],[9,28],[24,19],[26,7],[15,1],[-12,5]];
  const color=v4?'#252830':ice?'#41474e':'#b4b9bd';
  for(const s of[-1,1]){
   const x=RX+s*.01;
   p.push(fin(K.paint(plate(profile.map(([a,b])=>q(a,b,0)),.01,.0018).translate(x,0,0),color),[.74,.27]));
   for(const a of four?[-10,10]:[0]){
    const r=four?.009:.012,c=q(a,14,RX+s*.017);
    p.push(cyl(r,r,.003,v4?'#906447':ice?'#23292f':'#838990',20,c.x+.0015,c.y,c.z,ALU),
     cyl(r*.74,r*.74,.0036,v4?'#bf8c61':color,18,c.x+.0018,c.y,c.z,ALU));
   }
   for(const a of[-20,20])socket(t,q(a,9,RX+s*.0169),V(s,0,0),.0034);
   if(ice)for(let i=-3;i<=3;i++)p.push(rod(q(i*3.5,19,RX+s*.006),q(i*3.5+2,33-Math.abs(i),RX+s*.006),.0014,'#91989f',{seg:6},ALU));
  }
  for(const a of[-22,22])p.push(rod(q(a,-13,RX+.012),q(a,8,RX+.012),.005,color,{seg:12},BLK));
  p.push(rod(q(22,12,RX-.012),q(22,12,RX+.012),.0055,color,{seg:14},ALU),
   rod(q(17,15,RX+.008),at(.093,.016,RX+.004),.004,'#7c8388',{seg:12},ALU));
  if(mount)p.push(pl([at(.09,.016,RX+.004),at(.104,.019,RX+.005),...mount(at)],{w:.0024,f:.0024,n:16,s:7},'#101113',RUB));
  return;
 }
 const body=out([[.036,.002],[.034,.02],[.043,.0275],[.062,.029],[.082,.0265],[.09,.017],[.088,.002],[.062,.0005]]);
 for(const s of[-1,1]){p.push(fin(K.paint(plate(body,.0088,.0022).translate(RX+s*.0105,0,0),'#1c1f22'),[.6,.3]));for(const [a,r] of four?[[.049,.0078],[.0745,.0088]]:[[.062,.0108]]){const q=at(a,.0145);p.push(cyl(r,r,.0022,'#2b2f33',20,RX+s*.0175+(s>0?.0022:0),q.y,q.z,[.8,.25]),cyl(four?.0036:.0058,four?.0036:.0058,.0028,'#c9ced1',four?6:16,RX+s*.0175+(s>0?.0028:0),q.y,q.z,ALU));}}
 p.push(fin(K.paint(plate(out([[.082,.004],[.081,.022],[.088,.023],[.0925,.016],[.0915,.004]]),.026,.0015).translate(RX,0,0),'#1c1f22'),[.6,.3]));
 // a trail bike's pads carry a row of fins, and there is a nipple to bleed it and a banjo where the hose comes in
 if(four){for(let i=0;i<5;i++)for(const s of[-1,1]){const q=at(.052+i*.0052,.0355);p.push(fin(K.at(K.box(.0085,.0018,.0105,'#c9ced1',{sharp:1}),RX+s*.0062,q.y,q.z,Math.atan2(N.y,N.z)*-1),ALU));}p.push(rod(at(.04,.0265,RX+.0125),at(.04,.0345,RX+.0125),.0026,'#c9ced1',{seg:6},ALU),rod(at(.0405,.034,RX+.0125),at(.0405,.0375,RX+.0125),.0036,'#101113',{seg:8},RUB));}{const q=at(.084,.0165);p.push(cyl(.0058,.0058,.0052,'#3b4146',16,RX+.0215,q.y,q.z,ALU),cyl(.0036,.0036,.0064,'#c9ced1',6,RX+.0225,q.y,q.z,ALU));}
 // brake pads with cooling fins, and the pin that holds them
 for(const s of[-1,1]){p.push(fin(K.paint(plate(out([[.05,.012],[.05,.032],[.054,.0335],[.07,.0335],[.074,.032],[.074,.012]]),.0016,0).translate(RX+s*W*.55,0,0),'#b9c0c4'),[.9,.3]));}
 {const q=at(.062,.0262);p.push(cyl(.0014,.0014,.034,'#dfe3e4',8,RX+.017,q.y,q.z,ALU));}
 // feet and bolts that hold it to the frame
 for(const a of[.039,.085]){const q=at(a,.0035),d=at(a,.0095);p.push(rod(at(a,-Math.min(.012,off*.6)),q,.0062,'#1c1f22',{seg:14},BLK),rod(q,d,.0044,'#c9ced1',{seg:12},ALU));}
 // hose
 if(mount){const P=[at(.09,.016,RX+.004),at(.104,.019,RX+.005),...mount(at)];p.push(rod(at(.086,.016,RX+.004),at(.096,.0175,RX+.0045),.0042,'#c9ced1',{seg:12},ALU),pl(P,{w:.0024,f:.0024,e:2,n:P.length*5,s:7},'#101113',RUB));}}
// Finds the leg and the stay on this frame, whatever their shape, and sits a caliper right on each
export function brakes(t,F,R,HB,mtb,lo,leaf,trav){const {l,p,fin,K,mats:{BLK}}=t,all=[...l,...p];
 const back=y=>{let z=1e9;cut(all,1,y,(X,Y,Z)=>{if(X>.03&&X<.1&&Math.abs(Z-F.z)<.13&&Z<z)z=Z;});return z<1e8?z:null;},top=z=>{const Q=[];cut(all,2,z,(X,Y,Z)=>{if(X>.026&&X<.08&&Y<R.y+.06&&Y>R.y-.13)Q.push(Y);});if(!Q.length)return null;Q.sort((a,b)=>a-b);let y=Q[0];for(const q of Q){if(q-y>.007)break;y=q;}return y;}; // the lowest tube there is the chainstay
 // front: behind the left leg
 {const y0=F.y+.035,y1=F.y+.092,a=back(y0)??F.z-.03,b=back(y1)??a-.02,T=V(0,y1-y0,b-a).normalize(),N=V(0,T.z,-T.y),off=leaf?-.006:Math.max(.008,V(0,y0-F.y,a-F.z).dot(N)+.001);if(leaf){T.set(0,.86,-.51);N.set(0,-.51,-.86);}
  if(lo)p.push(fin(K.at(K.box(.032,.056,.03,'#1c1f22',{sharp:1}),RX,F.y+T.y*.034+N.y*(off+.014),F.z+T.z*.034+N.z*(off+.014),Math.atan2(T.z,T.y)),BLK));
  else caliper(t,F,T,N,off,0,mtb?null:at=>[at(.125,.012,RX+.008),at(.15,-.004,RX+.01)],mtb,mtb?.018:0);
  t.front={T,N,off,ex:mtb?.018:0};}
 // back: on top of the left chainstay, in the corner under the seatstay
 {const z0=R.z+.04,z1=R.z+.088,a=top(z0)??R.y+.012,b=top(z1)??a,T=V(0,Math.max(-.022,Math.min(.022,b-a)),z1-z0).normalize(),N=V(0,T.z,-T.y),off=Math.max(-.012,Math.min(.022,V(0,(a+b)/2-R.y,(z0+z1)/2-R.z).dot(N)+.001));
  if(lo)p.push(fin(K.at(K.box(.032,.03,.056,'#1c1f22',{sharp:1}),RX,R.y+T.y*.062+N.y*off,R.z+T.z*.062+N.z*off,-Math.atan2(T.y,T.z)),BLK));
  else caliper(t,R,T,N,off,0,at=>[at(.122,.012,RX+.004),at(.15,-.003,RX)],mtb,mtb?.009:0);}}
// old side-pull rim brakes: two arms that share a bolt, a rubber block on each side of the rim, and a bare cable to each lever
export function rimBrakes(t,F,R,rr,HT,bar,lo,fend,top){const {l,p,fin,cyl,rod,pl,K,mats:{RUB}}=t,CH=[1,.16],rt=.342+(fend?.026:.012);
 for(const [C,k,a] of[[F,1,Math.atan2(.488-F.z,.7-F.y)],[R,-1,Math.atan2(R.z+.232-R.z,.29)]]){const d=V(0,Math.cos(a),Math.sin(a)),e=V(0,-d.z,d.y).multiplyScalar(k),q=(x,r,b)=>C.clone().addScaledVector(d,r).addScaledVector(e,b).setX(x),o=k>0?.021:.017;
  if(k<0)p.push(rod(q(-.036,rt+.002,0),q(.036,rt+.002,0),.0058,'#c9ced1',{seg:12},CH));
  p.push(rod(q(0,rt+.002,-.004),q(0,rt+.002,o+.012),.0048,'#c9ced1',{seg:12},CH),rod(q(0,rt+.002,o+.006),q(0,rt+.002,o+.0105),.0078,'#8b9399',{seg:6},CH));
  for(const s of[-1,1]){const w=t.tw+.0125,z=o+(s>0?0:.0055);p.push(pl([q(-s*.026,rt+.016-(s>0?.004:0),z),q(-s*.004,rt+.0045,z),q(s*w*.8,rt-.006,z),q(s*w,lerp(rt,rr,.5),z-.003),q(s*(w-.002),rr+.004,z-.008),q(s*.0225,rr-.004,z-.012)],{ref:e,w:.0032,f:[[0,.0052],[.3,.0078],[1,.0058]],e:3,n:lo?6:20,s:lo?6:12},'#d5dadd',CH));
   if(!lo)p.push(rod(q(s*.0172,rr,o-.016),q(s*.028,rr,o-.011),.0032,'#8b9399',{seg:8},CH));
   const B=[q(s*.0182,rr,o-.036),q(s*.0182,rr+.001,o-.014),q(s*.0182,rr,o+.01)];p.push(pl(B,{ref:V(1,0,0),w:.0042,f:.0055,e:3,n:4,s:10},'#17181a',RUB));}
  if(lo)continue;
  // cable: a barrel adjuster on the arm, then a loop up to the bar
  const A=q(.026,rt+.013,o+.003);p.push(rod(A.clone().addScaledVector(d,-.022),A,.0011,'#dfe3e4',{seg:5},CH),rod(A,A.clone().addScaledVector(d,.011),.0032,'#c9ced1',{seg:10},CH));const T=A.clone().addScaledVector(d,.011);
  p.push(pl(k>0?[T,T.clone().add(V(.004,.05,.022)),V(.03,HT.y+.02,HT.z+.13),V(.05,bar.y+.055,bar.z+.06),V(.075,bar.y+.02,bar.z+.018),V(.09,bar.y-.004,bar.z)]:[T,T.clone().add(V(0,.03,-.012)),T.clone().add(V(-.012,.07,.012)),...top,V(-.03,HT.y+.006,HT.z-.01),V(-.045,HT.y+.02,HT.z+.05),V(-.06,bar.y+.045,bar.z+.05),V(-.085,bar.y+.004,bar.z+.006)],{w:.0023,f:.0023,e:2,n:46,s:7},'#101113',RUB));}}
// The last exposed section from the drive-side stay to the cable stop.
export function shiftHousing({p,pl,rod,mats:{RUB,BLK}},H,dx){
 const q=(x,y,z)=>H.clone().add(V(x-dx,y,z));
 const stop=q(-.067,-.025,-.026),end=q(-.067,-.028,-.04);
 p.push(pl([q(-.055,0,.061),q(-.066,.004,.019),q(-.071,.004,-.041),q(-.07,-.012,-.056),end],
  {w:.0021,f:.0021,n:20,s:7},'#181a1d',RUB),rod(end,stop,.0035,'#363a40',{seg:10},BLK));
}
// The two hydraulic hoses are independent of the shifter and seat remote.
export function hoses(t,L,B,HB,F){const {p,pl,mats:{RUB}}=t,d=B.clone().sub(V(0,.903,.532)),q=(x,y,z)=>V(x,y,z).add(d),h=(P,r=.0025)=>p.push(pl(P,{w:r,f:r,e:2,n:28,s:7},'#101113',RUB)),a=L.ax,mid=L.HB.clone().lerp(L.HT,.5),port=(x,k)=>L.HB.clone().lerp(L.HT,k).add(V(x,0,-.012));
 h([t.brakes?q(-.154,.903,.537):q(-.19,.899,.538),q(t.brakes?-.119:-.16,.885,.575),V(-.07,mid.y+.045,mid.z+.115),V(-.018,mid.y+.012,mid.z+.082),V(.026,mid.y-.004,mid.z+.036),port(.025,.42)]);
 if(t.geared&&!t.electronic)h([q(-.239,.891,.507),q(-.13,.875,.56),V(-.035,mid.y+.03,mid.z+.098),V(.016,mid.y,mid.z+.066),V(.03,mid.y-.016,mid.z+.022),port(.024,.24)],.0021);
 if(t.dropper)h([q(.244,.897,.502),q(.154,.873,.55),V(.065,mid.y+.032,mid.z+.088),V(-.025,mid.y,mid.z+.054),port(-.024,.38)],.0021);
 const f=t.front,k=L.dc?null:forkOf(L);if(!k||!f||L.lefty||L.rfork||L.truss){h([q(.216,.902,.536),q(.16,.88,.57),V(.075,mid.y+.03,mid.z+.1),V(.04,mid.y-.05,mid.z+.07)]);return;}
 const g=k.legs[1],u=g.end.clone().sub(g.top).normalize(),n=V(0,-u.z,u.y).multiplyScalar(-1),on=(s,o,x=.004)=>g.top.clone().lerp(g.end,s).addScaledVector(n,o).add(V(x,0,0)),nb=n.z<0?1:-1,at=(m,b)=>F.clone().addScaledVector(f.T,m+(f.ex||0)).addScaledVector(f.N,f.off+b).setX(RX+.004);
 h([t.brakes?q(.154,.903,.537):q(.216,.902,.536),q(t.brakes?.119:.165,.88,.575),V(.112,k.cz.y+.05,k.cz.z+.085),on(.26,nb*.004,.032),on(.44,nb*.026,.012),on(.62,nb*.027,.004),at(.115,.017),at(.092,.016)]);
 for(const s of[.43,.62])p.push(pl([on(s,nb*.018,.012),on(s,nb*.03,.008)],{w:.0045,f:.0045,e:3,n:1,s:8},'#1c1f22',RUB));}
// a brake rotor: a steel ring with vents, riveted to a dark star
export function rotor(t,dr,lo){const {l,fin,plate,blobby,cyl,K,n_,mats:{ALU}}=t;if(lo){l.push(fin(K.paint(new THREE.RingGeometry(dr-.0165,dr,18).rotateY(Math.PI/2).translate(RX,0,0),'#c4cbce'),[.95,.24]),fin(K.paint(new THREE.RingGeometry(dr-.0165,dr,18).rotateY(-Math.PI/2).translate(RX,0,0),'#c4cbce'),[.95,.24]));return;}
 const s=new THREE.Shape(),h=new THREE.Path(),k=132,P=(o,r,i,d=1)=>{const a=i/k*6.2832*d;i?o.lineTo(Math.cos(a)*r,Math.sin(a)*r):o.moveTo(r,0);};for(let i=0;i<=k;i++)P(s,dr+Math.cos(i/k*6.2832*12)*.0005,i);for(let i=0;i<=k;i++)P(h,dr-.0155+Math.cos(i/k*6.2832*12)*.0012,i,-1);s.holes.push(h);
 for(let i=0;i<36;i++){const a=i/36*6.2832,r=dr-.0036-(i%3)*.0042,q=new THREE.Path(),c=Math.cos(a+.05*(i%3)),d=Math.sin(a+.05*(i%3));q.absarc(c*r,d*r,.0015,0,6.2832,true);s.holes.push(q);}
 const g=new THREE.ExtrudeGeometry(s,{depth:.0018,bevelEnabled:false,curveSegments:4});g.rotateY(Math.PI/2);g.translate(RX-.0009,0,0);l.push(fin(K.paint(g,'#dfe4e6'),[.78,.36]));
 // the star: five swept arms with daylight between them
 const O=[],N=6;for(let i=0;i<N;i++){const a=i/N*6.2832,q=(r,b)=>V(0,Math.cos(a+b)*r,Math.sin(a+b)*r);O.push(q(.021,-.36),q(.0245,-.1),q(dr-.0135,.2),q(dr-.0125,.215),q(dr-.0125,.265),q(dr-.0135,.28),q(.0275,.12),q(.022,.3));}
 l.push(fin(K.paint(plate(O,.0024,.0004,[[0,0,.0135]]).translate(RX,0,0),'#2b2f34'),[.75,.3]),cyl(.0175,.0175,.005,'#3b4146',24,RX+.0055,0,0,ALU));
 for(let i=0;i<N;i++){const a=i/N*6.2832+.24,r=dr-.0138;l.push(cyl(.0026,.0026,.0042,'#e2e6e8',8,RX+.0021,Math.cos(a)*r,Math.sin(a)*r,ALU));}}
// chain links along a run of points: wide and narrow plates in turn, each one pinched in the middle
export function links(t,P,col='#565d62',mr=[.95,.32],out='#8b9399'){const {fin,K}=t,C=P.length>2?new THREE.CatmullRomCurve3(P,false,'centripetal'):null,L=C?C.getLength():P[0].distanceTo(P[1]),n=Math.max(1,Math.round(L/.0127)),pt=k=>C?C.getPointAt(k):P[0].clone().lerp(P[1],k),A=[],B=[],pins=[];let pos;const X=V(1,0,0),q=(a,b,c,d)=>{for(const v of[a,b,c,a,c,d])pos.push(v.x,v.y,v.z);};
 for(let i=0;i<n;i++){const a=pt(i/n),b=pt((i+1)/n),d=b.clone().sub(a).normalize(),u=V(0,d.z,-d.y),w=i%2?.0021:.0032;pos=i%2?A:B;const E=[[-.0036,.0024],[0,.0041],[.5,.0027],[1,.0041],[1.0001,.0024]],S=E.map(([k,h],j)=>{const c=a.clone().lerp(b,Math.min(1,Math.max(0,k)));if(!j)c.addScaledVector(d,-.0034);if(j===4)c.addScaledVector(d,.0034);return[[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,y])=>c.clone().addScaledVector(X,x*w).addScaledVector(u,y*h));});
  for(let j=0;j<4;j++)for(let m=0;m<4;m++)q(S[j][m],S[j+1][m],S[j+1][(m+1)%4],S[j][(m+1)%4]);
  // the pins, as small bright heads on both sides of the wide links
  if(!(i%2))for(const c of[a,b])for(const x of[-1,1])for(let m=0;m<6;m++){const h=k=>c.clone().add(V(x*.0035,Math.cos(k*1.0472)*.0015,Math.sin(k*1.0472)*.0015)),o=c.clone().add(V(x*.0035,0,0)),e=h(m),f=h(m+1);for(const v of x>0?[o,e,f]:[o,f,e])pins.push(v.x,v.y,v.z);}}
 const mk=(p,c)=>{if(!p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return fin(K.paint(g,c),mr);};return[mk(A,col),mk(B,out),mk(pins,'#dfe3e4')];}
// pedals, level with the shoe. x is outward on either side, so both feet can share one
export function pedal(t,type,lo){const {fin,plate,blobby,cyl,rod,K,mats:{BLK,CARB,ALU}}=t;if(lo)return fin(K.at(type==='mtb'?K.box(.1,.013,.096,'#202428',{sharp:1}):K.box(.05,.011,.066,'#1a1c1f',{sharp:1}),0,-.006,0),BLK);const l=[],flat=(P,h,c,mr,o=[])=>l.push(fin(K.paint(plate(P.map(([x,z])=>V(0,x,z)),h,.0018,o).rotateZ(Math.PI/2),c),mr));
 if(type==='mtb'){const O=blobby([[-.05,-.034],[-.044,-.047],[0,-.049],[.044,-.047],[.05,-.034],[.052,0],[.05,.034],[.044,.047],[0,.049],[-.044,.047],[-.05,.034],[-.052,0]].map(([x,z])=>V(0,x,z)),2).map(v=>[v.y,v.z]);flat(O,.0095,'#202428',[.7,.32],[[-.026,.026,.0135],[.026,.026,.0135],[-.026,-.026,.0135],[.026,-.026,.0135]]);l.push(rod(V(-.052,0,0),V(.052,0,0),.0085,'#24282c',{seg:14},ALU));
  for(const x of[-.042,0,.042])for(const z of[-.04,.04])for(const s of[-1,1])l.push(rod(V(x,s*.005,z),V(x,s*.0098,z),.0021,'#c9ced1',{seg:6},ALU));}
 else{flat(blobby([[-.026,-.03],[-.03,-.006],[-.024,.016],[-.013,.04],[0,.045],[.013,.04],[.024,.016],[.03,-.006],[.026,-.03],[0,-.034]].map(([x,z])=>V(0,x,z)),3).map(v=>[v.y,v.z]),.0085,'#1a1c1f',CARB,[[0,.024,.0085]]);l.push(fin(K.at(K.box(.046,.004,.022,'#c9ced1',{b:.001}),0,.004,-.006),ALU),rod(V(-.034,0,0),V(.034,0,0),.0076,'#24282c',{seg:14},ALU),fin(K.at(K.box(.03,.008,.01,'#2c3136',{b:.002}),0,.001,-.034),[.6,.3]));}
 return K.merge(l);}
/* ---- lettering ---- */
const mkTex=c=>{const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x;},mkMat=c=>new THREE.MeshStandardMaterial({map:mkTex(c),roughness:.34,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
// who made the fork: gold legs are Wolv, a plain steel bike has a plain fork nobody signed, everybody else wears RockSocks
export function forkMaker(id){const F=FRAMES[id],s=F.sh,L=layout(s.lay);if(!L||L.lefty||L.truss||L.rfork||L.rigid&&!s.trav||L.rd&&!L.sus||!L.fork)return null;const h=new THREE.Color(L.fork[0]).getHSL({}),big=s.trav||.1;
 if(L.round&&L.hard)return null;if(h.s>.3&&h.l<.62)return{b:'wolv',n:big>=.19?'40 Howler':big>=.16?'38 Howler':big>=.14?'36 Growl':'34 Pup',s:'Factory Reset'};return{b:'socks',n:big>=.19?'Boxers':big>=.16?'Zebra':big>=.13?'Spike':'Kid',s:'Ultimate-ish'};}
// panels that wrap around the outside of each fork leg, and around the shock
export function fits(id){const M=forkMaker(id);if(!M)return null;const F=FRAMES[id],L=layout(F.sh.lay),k=forkOf(L),c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),dark=new THREE.Color(L.fork[1]).getHSL({}).l<.4,ink=dark?'#f4f1e6':'#17191c',hot=M.b==='wolv'?(dark?'#ff7f2a':'#17191c'):M.b==='socks'?(dark?'#ff4a3a':'#c4202c'):'#f0a23a',H=128,w=wordW(M.b,H),q=Math.min(1,680/w);
 // top half: the leg. Bottom half: the shock
 x.textBaseline='middle';
 if(M.b==='socks'){
  x.save();x.translate(26,120-H*q/2);x.scale(q,q);word(x,M.b,H,ink);x.restore();
  x.fillStyle=hot;x.fillRect(24,183,293,14);x.fillRect(326,183,378,5);
  x.font='italic 900 101px Barlow,sans-serif';x.fillText(M.n.toUpperCase(),739,113,255);
  x.fillStyle=ink;x.font='700 33px Barlow,sans-serif';x.fillText(M.s.toUpperCase(),742,181,246);
 }else{
  const [size,name]=M.n.split(' ');
  x.save();x.translate(22,61);word(x,M.b,134,hot);x.restore();
  x.fillStyle=ink;x.font='italic 900 170px Barlow,sans-serif';x.fillText(size,650,137,167);
  x.fillStyle=hot;x.font='italic 700 54px Barlow,sans-serif';x.fillText(name.toUpperCase(),832,108,176);
  x.fillStyle=ink;x.font='700 32px Barlow,sans-serif';x.fillText(M.s.toUpperCase(),833,161,176);
 }
 const lab=L.shc?new THREE.Color(L.shc).getHSL({}).l<.4:false;{const h=150,w=wordW(M.b,h),q=Math.min(1,960/w);x.save();x.translate(512-w*q/2,384-h*q/2);x.scale(q,q);word(x,M.b,h,lab?'#f4f1e6':'#17191c');x.restore();}
 const P=[],U=[],I=[],strip=(at,ax,r,a0,sp,n0,s,v0,v1,flip)=>{const n=12,m=10,o=P.length/3,T=n0.clone().cross(ax).normalize();for(let i=0;i<=n;i++){const u=i/n,c=at(u),[rw,rd]=r(u);for(let j=0;j<=m;j++){const b=(j/m-.5)*sp+a0;P.push(c.x+n0.x*Math.cos(b)*rw+T.x*Math.sin(b)*rd,c.y+n0.y*Math.cos(b)*rw+T.y*Math.sin(b)*rd,c.z+n0.z*Math.cos(b)*rw+T.z*Math.sin(b)*rd);U.push(flip?1-u:u,lerp(v0,v1,flip?1-j/m:j/m));}}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=o+i*(m+1)+j,b=a+m+1;I.push(a,a+1,b,b,a+1,b+1);}};
 const sm=k=>k*k*(3-2*k),leg=(g,u)=>{const t=u<.62?(u-.36)/.78:1/3+(u-.62)/.84,R=g.R;return t<.6?[lerp(R*1.38,R*1.2,sm(t/.6)),lerp(R*1.38,R*1.24,sm(t/.6))]:[lerp(R*1.2,.0135,sm((t-.6)/.4)),lerp(R*1.24,.0175,sm((t-.6)/.4))];};
 for(const s of[-1,1]){const g=k.legs[s<0?0:1],ax=g.end.clone().sub(g.top).normalize(),a=L.sus?.3:.41,b=L.sus?.72:.86,len=g.top.distanceTo(g.end)*(b-a),sp=len/4/(g.R*1.3);strip(u=>g.top.clone().lerp(g.end,lerp(a,b,u)),ax,u=>{
  if(k.straight){const r=g.R*1.22+.00045;return[r,r];}
  const [w,d]=leg(g,Math.max(.36,lerp(a,b,u)));return[w+.0012,d+.0012];},0,sp,V(s,0,0),s,.5,1,0);}
 if(L.sh&&!L.coil&&!L.slim){const A=L.T(...L.sh[0]),B=L.T(...L.sh[1]),ax=B.clone().sub(A).normalize(),D=A.distanceTo(B),R=.0205*1.012+.0009,ln=Math.min(D*.135,.03),fw=ax.z>0;for(const s of[-1,1]){const f=(s<0)===fw;strip(u=>A.clone().lerp(B,lerp(.302,.438,u)),ax,()=>[R,R],0,1.5,V(s,0,0),s,0,.5,f);}}
 const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();const m=mkMat(c);m.side=THREE.DoubleSide;return[G,m];}
// Two prints per revolution. Read left to right on either side, with the
// rotation arrow reversed on the opposite face. Reserve a row for the rotor.
export function tireText(tw,type,kind='stock',wr=.342,rotor=0,wall='black',tread='',valve=0){
 const R=wr-tw,c=document.createElement('canvas');c.width=2048;c.height=rotor?192:128;
 const x=c.getContext('2d'),a0=1.12,a1=1.72,r=R+Math.cos((a0+a1)/2)*tw,k=r*Math.PI/((a1-a0)*tw)/32;
 const tire=TIRES[kind]||TIRES.stock,b=tire.b,light=['tan','cream','white'].includes(wall);
 const ink=light?'#28221c':'#deddd6',accent=light?ink:({maxx:'#f3ba35',incon:'#f29736',shwal:'#80bfee',vic:'#fa6861',pierogi:'#efc24a'})[b]||ink;
 const model=b?tire.n.slice(BRANDS[b].name.length+1):tire===TIRES.stock?HOUSE[tw>.045?'fat':type][0].slice(12)||'ROAD':tire.n;
 const size=tw>.045?'26 × 4.5':wr<.3?'16 × 1⅜':type==='mtb'?'29 × '+(tw*2000/25.4).toFixed(1):'700 × '+(tw===.0145?28:Math.round(tw*2000))+'C';
 const P=[],U=[],I=[],n_=96;
 for(const s of[-1,1]){
  const row=s<0?0:64;
  let width;
  x.save();x.translate(42,row+32);x.scale(1/k,1);x.textBaseline='middle';x.fillStyle=accent;
  if(b){
   const h=Math.min(42,420*k/wordW(b,1));
   x.save();x.translate(0,-h/2);width=word(x,b,h,accent);x.restore();
  }else{
   x.font='italic 900 49px Barlow,sans-serif';x.fillText('HOUSE RUBBER',0,1,410*k);
   width=Math.min(410*k,x.measureText('HOUSE RUBBER').width);
   x.fillRect(0,23,88,4);x.fillRect(96,23,44,4);
  }
  x.fillStyle=ink;x.font='italic 800 48px Barlow,sans-serif';x.fillText(model.toUpperCase(),875*k,1,505*k);
  x.globalAlpha=.27;
  x.font='700 23px Barlow,sans-serif';x.fillText(size,1450*k,1,190*k);
  x.font='700 23px Barlow,sans-serif';x.fillText(tread.toUpperCase(),1690*k,1,124*k);
  x.translate(1885*k,0);x.scale(-s*.72,.72);x.beginPath();x.moveTo(-42,-3);x.lineTo(15,-3);x.lineTo(6,-11);x.lineTo(45,0);x.lineTo(6,11);x.lineTo(15,3);x.lineTo(-42,3);x.fill();x.restore();
  // Each canvas spans half a revolution. Centre the actual brand (which
  // varies in width) on the valve without rotating the rotor inscription.
  const o=P.length/3,center=(42+width/(2*k))/c.width;
  for(let i=0;i<=n_;i++){
   const a=valve-s*Math.PI*(i/n_*2-center);
   for(let j=0;j<=3;j++){
    const b=lerp(a0,a1,j/3),q=R+Math.cos(b)*(tw+.0005);
    P.push(s*Math.sin(b)*(tw+.0005),Math.cos(a)*q,Math.sin(a)*q);
    U.push(i/n_*2,1-(row+1+62*j/3)/c.height);
   }
  }
  for(let i=0;i<n_;i++)for(let j=0;j<3;j++){const a=o+i*4+j,d=a+4;I.push(a,a+1,d,d,a+1,d+1);}
 }
 if(rotor){
  x.fillStyle='#dadcd8';x.font='700 45px Barlow,sans-serif';x.fillText('Ø '+rotor+'  /  1.85 mm',8,177,380);
  const o=P.length/3;
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const y=(u-.5)*.034,z=(v-.5)*.0055;
   P.push(.04375,.05+y*.96-z*.28,.003+y*.28+z*.96);U.push(u*400/2048,v/3);
  }
  I.push(o,o+1,o+2,o,o+2,o+3);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);{const N=new Float32Array(P.length);for(let i=0;i<P.length;i+=3)N[i]=Math.sign(P[i]);g.setAttribute('normal',new THREE.BufferAttribute(N,3));}const m=mkMat(c);m.map.wrapS=THREE.RepeatWrapping;m.side=THREE.DoubleSide;m.roughness=.8;return[g,m];}

/* ---- drivetrain ---- */
// electronic rear derailleur. A knuckle on the hanger, two arms that swing as a parallelogram, a battery on the back, and a cage with two pulleys. H is the axle, a and b are the pulleys
export function mech(t,H,a,b,lo,teeth){const {p,fin,plate,blobby,cyl,rod,pl,ball,K,mats:{ALU,BLK,GLO,CARB}}=t,X=a.x,C='#202428',cm=[.6,.3],bar=(P,w,f,c=C,mr=cm)=>p.push(pl(P,{w,f,e:3.6,n:3,s:14},c,mr));
 if(lo&&t.fitted){
  bar([V(-.06,H.y,H.z),V(-.063,H.y-.035,H.z-.024),a],.011,.015);
  bar([a,b],.007,.011);
  return;
 }
 if(lo){bar([V(-.066,.322,-.446),V(-.058,.272,-.45)],.01,.014);p.push(fin(K.at(K.box(.012,.09,.024,'#1c1f23',{sharp:1}),X,b.y-.01,(a.z+b.z)/2,.2),BLK));return;}
 const P0=V(0,H.y-.022,H.z-.017),P1=V(0,a.y+.004,a.z-.008);
 // hanger bolt and upper knuckle
 bar([V(-.0615,H.y-.004,H.z-.002),V(-.0655,P0.y,P0.z)],.0048,[[0,.0125],[1,.0145]]);p.push(cyl(.0145,.0145,.021,C,28,-.0565,P0.y,P0.z,cm),cyl(.0098,.0098,.0022,'#c9ced1',22,-.0775,P0.y,P0.z,ALU),cyl(.0045,.0045,.0026,'#0c0d0e',6,-.0775,P0.y,P0.z,BLK),cyl(.0151,.0151,.0022,'#3b4146',28,-.061,P0.y,P0.z,ALU));
 // the two arms, with daylight between them, and their four pins
 const o0=V(-.0735,P0.y-.009,P0.z-.009),o1=V(-.0655,P1.y+.011,P1.z-.0075),i0=V(-.0605,P0.y-.012,P0.z+.004),i1=V(-.0525,P1.y+.009,P1.z+.006);bar([o0,o1],[[0,.0042],[1,.0038]],[[0,.0105],[.5,.0082],[1,.0098]]);bar([i0,i1],.0036,.0072,'#2c3136');
 for(const [q,x] of[[o0,-.0785],[o1,-.0702]])p.push(cyl(.0034,.0034,.002,'#c9ced1',14,x+.0012,q.y,q.z,ALU));
 // lower knuckle, with the spring inside it
 p.push(cyl(.0138,.0138,.0205,C,28,X-.0085,P1.y,P1.z,cm),cyl(.0144,.0144,.0026,'#3b4146',28,X-.0145,P1.y,P1.z,ALU),cyl(.0092,.0092,.002,'#c9ced1',22,X-.029,P1.y,P1.z,ALU),cyl(.0036,.0036,.0024,'#0c0d0e',6,X-.029,P1.y,P1.z,BLK));
 // battery, its latch and a small green light
 p.push(fin(K.at(K.box(.0185,.031,.0205,'#111315',{b:.0035}),-.0665,(P0.y+P1.y)/2-.017,P0.z-.0295,.16),GLO),fin(K.at(K.box(.0192,.004,.0212,'#3b4146',{b:.001}),-.0665,(P0.y+P1.y)/2+.006,P0.z-.0265,.16),ALU),fin(K.at(K.box(.006,.006,.0035,'#c9ced1',{b:.001}),-.0665,(P0.y+P1.y)/2+.012,P0.z-.0372,.16),ALU),ball(.0013,'#7dff8a',V(-.0762,P0.y-.0145,P0.z-.021),[0,.2]));
 // cage: two plates with windows, and toothed pulleys on polished bolts
 const d=b.clone().sub(a),L=d.length(),D=d.clone().normalize(),W=V(0,D.z,-D.y),at=(k,w)=>a.clone().addScaledVector(D,k*L).addScaledVector(W,w).setX(0),R=.0125,O=[at(-.17,-.004),at(-.06,-.0125),at(.2,-.0085),at(.5,-.0062),at(.8,-.0092),at(1.04,-.0125),at(1.17,-.002),at(1.1,.0105),at(.82,.0092),at(.5,.0062),at(.2,.0098),at(-.05,.0128)],win=[[.33,.0033],[.46,.0033],[.59,.0033]].map(([k,r])=>{const q=at(k,0);return[q.y,q.z,r];});
 for(const [x,c] of[[-.0062,'#1c1f23'],[.0062,'#2b2f34']])p.push(fin(K.paint(plate(blobby(O,3),.0017,.0004,win).translate(X+x,0,0),c),[.45,.28]));
 for(const [q,n,r] of[[a,12,.0112],[b,14,.0132]]){p.push(fin(K.paint(plate(teeth(n,r-.0012,.0034),.0024,0,Array.from({length:5},(_,i)=>[Math.cos(i*1.2566)*r*.62,Math.sin(i*1.2566)*r*.62,.0017])).translate(q.x,q.y,q.z),'#30353a'),[.5,.35]),cyl(.0042,.0042,.0152,'#c9ced1',16,X+.0076,q.y,q.z,ALU),cyl(.0019,.0019,.0156,'#0c0d0e',6,X+.0078,q.y,q.z,BLK));}}
// front derailleur for bikes with two chainrings: a cage over the big ring, its arm, and a battery
export function frontMech(t,B,r,cx,seat){const {p,fin,plate,cyl,rod,pl,ball,K,mats:{ALU,BLK,GLO}}=t,arc=(R,a,b,n)=>Array.from({length:n+1},(_,i)=>{const q=a+(b-a)*i/n;return V(0,B.y+Math.cos(q)*R,B.z+Math.sin(q)*R);});
 for(const [x,r0,r1,a0,a1] of[[-.0062,r-.004,r+.0125,-.5,.12],[.0072,r-.012,r+.0115,-.52,.02]])p.push(fin(K.paint(plate([...arc(r1,a0,a1,8),...arc(r0,a1-.06,a0+.05,8)],.0015,.0004).translate(cx+x,0,0),'#aab1b5'),[.95,.24]));
 {const q=arc(r+.0085,-.51,-.51,1)[0];p.push(rod(q.clone().setX(cx-.007),q.clone().setX(cx+.008),.0022,'#aab1b5',{seg:8},ALU));}
 const q=arc(r+.012,-.2,-.2,1)[0],m=seat(q.y+.016);p.push(fin(K.at(K.box(.021,.02,.034,'#202428',{b:.004}),cx+.012,q.y-.008,q.z-.006),[.6,.3]),pl([V(cx+.018,q.y+.012,q.z),V(-.012,q.y+.017,m)],{w:.009,f:.0055,e:3,n:3,s:12},'#202428',[.6,.3]),fin(K.at(K.box(.019,.021,.017,'#111315',{b:.003}),cx+.012,q.y-.012,q.z-.03),GLO));
 if(!t.fitted)p.push(ball(.0012,'#7dff8a',V(cx+.0012,q.y+.004,q.z-.004),[0,.2]));}
// the bits on a road or gravel lever: pivot, paddle, hood seam. x is the side
export function hood(t,x,fl,single){const {p,fin,cyl,rod,pl,K,mats:{ALU,BLK,RUB,GLO}}=t;const gs=t.gs;if(!single&&gs==='champ'){const i=q=>x*(.2078-q);p.push(pl([V(i(.0125),.926,.652),V(i(.0185),.925,.645),V(i(.0225),.917,.637)],{ref:V(0,0,1),w:.0052,f:.0042,e:2.6,n:6,s:10},'#24272b',[.4,.3]));}
 if(!single)p.push(gs==='scram'?pl([V(x*.2125,.906,.683),V(x*(.2175+fl*.2),.876,.6895),V(x*(.2205+fl*.35),.836,.6765)],{ref:V(0,0,1),w:[[0,.0065],[.45,.0135],[.85,.0125],[1,.006]],f:.0021,e:2.6,n:10,s:12},'#24272b',[.4,.3]):pl([V(x*.2115,.918,.68),V(x*(.2155+fl*.2),.884,.6905),V(x*(.2185+fl*.35),.853,.6855)],{ref:V(0,0,1),w:[[0,.006],[.5,.0115],[1,.0085]],f:.0021,e:2.6,n:8,s:12},'#24272b',[.4,.3]));for(let i=0;i<(gs==='scram'?0:gs==='champ'?3:7);i++)p.push(pl([V(x*.1955,.9172+i*.0034,.612+i*.0095),V(x*.2072,.9222+i*.0034,.6105+i*.0095),V(x*.219,.9172+i*.0034,.612+i*.0095)],{w:.0009,f:.0009,n:4,s:5},'#2c3035',RUB));}
// flat-bar brake levers with a clamp, a fluid chamber and a dial, plus a shift pod on the right and a seat lever on the left
export function levers(t){const {p,fin,cyl,rod,pl,ball,K,mats:{ALU,BLK,GLO,CARB}}=t;if(!t.brakes)for(const x of[-1,1]){const c=V(x*.225,.9165,.5135);p.push(rod(c.clone().add(V(-x*.006,-.0005,.0007)),c.clone().add(V(x*.006,.0005,-.0007)),.0158,'#1c1f22',{seg:24},[.6,.3]),rod(V(x*.186,.8985,.5365),V(x*.236,.9025,.5315),.0083,'#1c1f22',{seg:18},[.6,.3]),rod(V(x*.183,.8983,.5368),V(x*.1865,.8985,.5365),.0072,'#c9ced1',{seg:16},ALU),rod(V(x*.231,.8945,.5405),V(x*.231,.9075,.5405),.0052,'#c9ced1',{seg:14},ALU),rod(V(x*.243,.899,.552),V(x*.2475,.899,.5555),.0058,'#3b4146',{seg:12},ALU),ball(.0072,'#2b2f33',V(x*.331,.905,.588),ALU),rod(V(x*.225,.932,.5115),V(x*.225,.9365,.5108),.0026,'#c9ced1',{seg:8},ALU));}
 if(t.geared)p.push(fin(K.at(K.box(.03,.013,.024,'#1c1f22',{b:.004}),-.247,.888,.497),[.4,.35]),pl([V(-.25,.889,.488),V(-.262,.885,.474),V(-.272,.885,.468)],{ref:V(0,0,1),w:.0065,f:.0032,e:3,n:6,s:10},'#2b2f33',CARB));
 if(t.dropper)p.push(pl([V(.225,.914,.514),V(.243,.898,.502),V(.254,.888,.484),V(.268,.885,.47)],{ref:V(0,0,1),w:[[0,.005],[.7,.007],[1,.013]],f:.0036,e:3,n:9,s:10},'#2b2f33',CARB));}
// who made the cranks, printed on both arms
export function crankText(name,dx=0){
 const c=document.createElement('canvas');c.width=768;c.height=96;
 const x=c.getContext('2d'),[brand,...model]=name.split(' '),col='#e9ecee';
 const b=brand==='SCRAM'?'scram':brand.startsWith('Champ')?'champ':null;
 x.fillStyle=col;x.textBaseline='middle';
 if(b){
  const h=b==='champ'?70:52;
  x.save();x.translate(10,(96-h)/2);x.scale(326/wordW(b,h),1);word(x,b,h,col);x.restore();
 }else{x.font='italic 800 66px Barlow,sans-serif';x.fillText(brand.toUpperCase(),10,49,326);}
 x.font='italic 700 49px Barlow,sans-serif';x.fillStyle='#bfc5ca';
 x.fillText(model.join(' ').replace(/ Seagull$/,'').toUpperCase(),361,50,390);
 const P=[],U=[];
 for(const s of[-1,1])for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
  const r=.033+u*.079;
  P.push(s*(dx+.0851+(r-.033)*.049),-s*r,s*(v-.5)*.012);
  U.push(u,v);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();const m=mkMat(c);m.side=THREE.DoubleSide;return[g,m];}

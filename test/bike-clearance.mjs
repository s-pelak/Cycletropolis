// Sweep the crank and ring envelopes against the painted frame in millimetres.
import {build} from 'esbuild';
import {worker} from '../tools/worker.mjs';
import assert from 'node:assert/strict';
const result=await build({plugins:[worker],stdin:{contents:`
 export {frame,geoOf,crank,wheel,tireOf} from './src/bikekit.js';
 export {FRAMES,componentTier,electronicGroup,priceOf,stockGroup,wheelFor} from './src/garage.js';
 export {forkOf} from './src/mtb.js';
 export {dressParts,COL} from './src/parts.js';
 export {Color,Mesh} from 'three';
 import {displayPhase,valveAngle} from './src/bikekit.js';
 import {FRAMES,WHEELS} from './src/garage.js';
 export const phases=Object.keys(FRAMES).map(displayPhase),valves=Object.keys(WHEELS).map(valveAngle);
 export {gearing,ringX,rOf,Drive} from './src/drivetrain.js';
 export {Group} from 'three';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const {frame,geoOf,crank,gearing,ringX,rOf,Drive,Group,wheel,tireOf,FRAMES,componentTier,electronicGroup,priceOf,stockGroup,wheelFor,forkOf,phases,valves,dressParts,COL,Color,Mesh}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'));
assert.ok(phases.every(a=>a>0&&a<Math.PI)&&valves.every(Number.isFinite));
for(const id of Object.keys(FRAMES)){
 if(priceOf(id)>6000)assert.equal(componentTier(stockGroup(id)),'high',id);
 const {L}=geoOf(id);
 if(!L?.dt)continue;
 const start=L.T(...L.dt[0].slice(0,2)),offset=start.clone().sub(L.HB);
 const h=Math.max(0,Math.min(offset.dot(L.ax),L.HB.distanceTo(L.HT)));
 const distance=offset.addScaledVector(L.ax,-h).length();
 assert.ok(distance<(L.continuousHead?.012:(L.hd||.029)+L.dt[0][2]),id+' down tube');
}
assert.equal(componentTier(stockGroup('meh')),'mid');
assert.equal(componentTier('Shimmyno Deorly'),'low');
assert.ok(electronicGroup(stockGroup('meh'))&&!electronicGroup('Shimmyno SLEX'));
// A cream Thunder Blurt used to recolor the tread tips and the rim edge.
// Compare the finished wheels to stock, including the material attributes.
{
 const id='meh',wid=wheelFor(id),tw=tireOf(id),cream=new Color(COL.cream[1]);
 const make=(front,paint)=>wheel(wid,tw,'mtb',front,0,.342,0,0,2,'xc',paint);
 const bike={look:{},lean:new Group(),fp:new Mesh(frame(id)[1]),wr:new Mesh(make(0,true)),wf:new Mesh(make(1,true))};
 dressParts(bike,id,wid,{tires:{k:'thunderBlurt',c:'cream'}});
 for(const [front,w] of [bike.wr,bike.wf].entries()){
  const stock=make(front,false).attributes,{position:p,color:c,mr}=w.geometry.attributes;
  const sides=new Set();
  for(let i=0;i<p.count;i++){
   if(c.getX(i)===stock.color.getX(i)&&c.getY(i)===stock.color.getY(i)&&c.getZ(i)===stock.color.getZ(i)&&
    mr.getX(i)===stock.mr.getX(i)&&mr.getY(i)===stock.mr.getY(i))continue;
   const x=p.getX(i),r=Math.hypot(p.getY(i),p.getZ(i))-(.342-tw);
   assert.ok(Math.abs(Math.hypot(x,r)-tw)<1e-6&&Math.abs(x)>.88*tw,'recolored outside sidewall');
   assert.ok(Math.abs(c.getX(i)-cream.r)<1e-6&&Math.abs(c.getY(i)-cream.g)<1e-6&&Math.abs(c.getZ(i)-cream.b)<1e-6);
   assert.equal(mr.getY(i),.75);
   sides.add(Math.sign(x));
  }
  assert.equal(sides.size,2);
 }
}
for(const id of ['meh','glizzo']){
 const {L}=geoOf(id);
 for(const {top,end} of forkOf(L).legs)assert.ok(end.clone().sub(top).normalize().dot(L.ax)<-.99999);
}
for(const [id,kinds] of [['meh',['xc','trail','enduro']],['cumference',['fast','mixed','loose']]]){
 const sizes=kinds.map(kind=>{
  const g=wheel(wheelFor(id),tireOf(id),FRAMES[id].t,1,0,.342,0,0,id==='meh'?2:0,kind);
  assert.ok(g.attributes.position.array.every(Number.isFinite));
  return g.attributes.position.count;
 });
 assert.equal(new Set(sizes).size,kinds.length);
}
for(const [id,base,stack,reach] of [['asphalt',991,565,395],['cumference',1028,580,397],['meh',1150,600,440]]){
 const geo=geoOf(id),{BB,REAR,FRONT,HT}=geo,G=gearing(id);
 const f=phases[Object.keys(FRAMES).indexOf(id)],root=geo.L.piv?geo.L.T(...geo.L.piv):BB;
 assert.ok(Math.abs((root.z-REAR.z)*Math.cos(f)-(root.y-REAR.y)*Math.sin(f))<1e-9);
 assert.equal(Math.round(1000*(FRONT.z-REAR.z)),base);
 assert.equal(Math.round(1000*(HT.y-BB.y)),stack);
 assert.equal(Math.round(1000*(HT.z-BB.z)),reach);
 for(const level of ['display','ride','far']){
  const [skin,parts]=frame(id,undefined,level==='far','scram',level==='ride');
  if(id==='meh'){
   const arms=crank(G.type,level==='far',G.rings,0,'scram',G.outer);
   for(const g of [parts,arms]){
    const {position,normal,mr}=g.attributes;
    assert.equal(position.count,mr.count);
    assert.ok([position,normal,mr].every(a=>a.array.every(Number.isFinite)));
   }
  }
  const pos=skin.attributes.position.array;
  const gaps=G.rings.map(()=>Infinity);
  let arm=Infinity;
  function sample(x,y,z){
   const r=1000*Math.hypot(y-BB.y,z-BB.z);
   // Both arms pass through every angle. Use the innermost face over
   // their whole length, including the wider root at the spindle.
   if(r<184)arm=Math.min(arm,59-1000*Math.abs(x));
   if(x>=0)return;
   G.rings.forEach((teeth,j)=>{
    if(r<=1000*rOf(teeth)+4)gaps[j]=Math.min(gaps[j],1000*(x-ringX(G,j))-(id==='meh'?1.62:1.1));
   });
  }
  for(let i=0;i<pos.length;i+=9){
   for(let j=0;j<9;j+=3){
    const a=i+j,b=i+(j+3)%9;
    const n=Math.max(1,Math.ceil(Math.hypot(pos[a+1]-pos[b+1],pos[a+2]-pos[b+2])/.002));
    for(let k=0;k<n;k++){
     const f=k/n;
     sample(pos[a]*(1-f)+pos[b]*f,pos[a+1]*(1-f)+pos[b+1]*f,pos[a+2]*(1-f)+pos[b+2]*f);
    }
   }
  }
  console.log(id,level,'arm',arm.toFixed(1),'rings',gaps.map(g=>g.toFixed(1)).join('/'),'mm');
  assert.ok(arm>2&&gaps.every(g=>g>2),`${id} ${level} clearance`);
  if(level==='far')continue;
  const d=new Drive(new Group(),id,undefined,geo,{riding:level==='ride'});
  for(const ratio of [.6,1,2,3,4,5.2]){
   d.gear(ratio,1);d.turn(ratio);
   assert.ok(d.ar.scale.y>0&&Number.isFinite(d.ar.scale.y));
   assert.ok(Math.abs(d.S.L-d.N*.0127)<.0001,`${id} chain length at ${ratio}`);
  }
 }
}

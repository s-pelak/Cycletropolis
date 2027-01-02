// Stock specification and geometry inventory, independent of the browser.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {FRAMES,WHEELS,build,priceOf,stockGroup,componentTier,wheelFor,fittedWheel} from '../src/garage.js';
import {frame,geoOf,crank,wheel,tireOf} from '../src/bikekit.js';
import {factoryPart,kinds} from '../src/parts.js';
import {gearing,rOf,RX} from '../src/drivetrain.js';

const rows=[['bike','type','price','wheels','group','tier','brakes','saddle','cockpit','crank','derailleur','arm mm','ring mm','review','ring plane crossing (teeth)']];
function check(g,id){
 const n=g.attributes.position.count;
 assert.ok(n>0,id);
 for(const [name,a] of Object.entries(g.attributes)){
  assert.equal(a.count,n,id+' '+name);
  assert.ok(a.array.every(Number.isFinite),id+' '+name);
 }
 if(g.index)assert.ok(g.index.array.every(i=>i<n),id+' index');
}
// Intersect the frame triangles with the modeled ring's center plane.
// At the pitch radius, a rotating tooth sweeps the entire circle.
function crosses(skin,BB,x,radius){
 const p=skin.attributes.position,ix=skin.index;
 for(let i=0;i<(ix?.count??p.count);i+=3){
  let first;
  for(let j=0;j<3;j++){
   const u=i+j,v=i+(j+1)%3,a=ix?ix.getX(u):u,b=ix?ix.getX(v):v;
   const ax=p.getX(a),bx=p.getX(b);
   if((ax<x)===(bx<x))continue;
   const t=(x-ax)/(bx-ax);
   const y=p.getY(a)*(1-t)+p.getY(b)*t-BB.y,z=p.getZ(a)*(1-t)+p.getZ(b)*t-BB.z;
   if(!first){first=[y,z];continue;}
   const [y0,z0]=first,dy=y-y0,dz=z-z0;
   const s=Math.max(0,Math.min(1,-(y0*dy+z0*dz)/(dy*dy+dz*dz||1)));
   if(Math.hypot(y0+s*dy,z0+s*dz)<=radius&&Math.max(Math.hypot(y,z),Math.hypot(y0,z0))>=radius)return true;
  }
 }
 return false;
}
// Sample the swept arm envelope and the outer 12.5 mm ring bands.
// A point inside the envelope can lie in a cutout. Report it for inspection.
function sweep(skin,BB,G){
 const p=skin.attributes.position,ix=skin.index;
 let arm=Infinity,ring=Infinity;
 const bands=G.rings.map((n,i)=>[rOf(n)*1000,1000*ringPlane(G,i)]);
 for(let i=0;i<(ix?.count??p.count);i++){
  const j=i%3===2?i-2:i+1,a=ix?ix.getX(i):i,b=ix?ix.getX(j):j;
  const y=p.getY(a)-BB.y,z=p.getZ(a)-BB.z,dy=p.getY(b)-BB.y-y,dz=p.getZ(b)-BB.z-z;
  if(Math.min(y,y+dy)>.184||Math.min(z,z+dz)>.184||Math.max(z,z+dz)<-.184)continue;
  const steps=Math.max(1,Math.ceil(Math.hypot(dy,dz)/.002));
  for(let j=0;j<steps;j++){
   const t=j/steps,x=1000*(p.getX(a)*(1-t)+p.getX(b)*t),r=1000*Math.hypot(y+t*dy,z+t*dz);
   if(r<=184)arm=Math.min(arm,59-Math.abs(x));
   if(x<0)for(const [radius,line] of bands)if(r>=radius-12.5&&r<=radius+4)ring=Math.min(ring,x-line-1.1);
  }
 }
 return [arm,ring];
}
// Match crank(), including the single-cog bikes whose chain offset differs.
const ringPlane=(G,i)=>(G.outer??RX)+(G.rings.length>1&&!i?.0085:0);
let flagged=0,carbon=0,crossings=0;
for(const [id,{t,sh}] of Object.entries(FRAMES)){
 const price=priceOf(id),wid=wheelFor(id),w=WHEELS[wid],G=gearing(id),{BB}=geoOf(id);
 const group=stockGroup(id),tier=componentTier(group),maker=/^SCRAM/.test(group)?'scram':/^Champ/.test(group)?'champ':'shim';
 assert.equal(build(id).wheels,wid);
 assert.equal(wid,t+(price>=1500?'Carbon':'Alloy'));
 assert.deepEqual([w.b,w.kg,w.a,w.sm,w.ro],[0,0,0,1,1]);
 if(w.mat==='Carbon')carbon++;
 if(price>=6000)assert.equal(tier,'high',id);
 if(t==='mtb')assert.equal(!!sh.xcKit,['meh','cworksMeh'].includes(id),id);
 if(G.one)for(const part of ['group','cass','pulley'])assert.deepEqual(kinds(part,id,wid).L,[],id);
 const brakes=factoryPart('brakes',id),seat=factoryPart('saddle',id);
 let arm=Infinity,ring=Infinity,hits=[];
 for(const [lo,ride] of [[0,false],[0,true],[1,false]]){
  const [skin,kit]=frame(id,undefined,lo,maker,ride,undefined,brakes,seat);
  for(const g of [skin,kit,crank(t,lo,G.rings,0,maker,G.outer,tier)])check(g,id);
  if(!ride&&!lo)hits=G.rings.filter((n,i)=>crosses(skin,BB,ringPlane(G,i),rOf(n)));
  const [a,r]=sweep(skin,BB,G);
  arm=Math.min(arm,a);ring=Math.min(ring,r);
 }
 assert.ok(Number.isFinite(arm)&&Number.isFinite(ring),id);
 if(hits.length)crossings++;
 const review=hits.length||Math.min(arm,ring)<2;
 if(review)flagged++;
 const cockpit=sh.xcKit||sh.wing?'integrated':sh.vstem?'V stem':sh.quill?'quill':sh.fold?'folding':'separate';
 rows.push([id,t,price,wid,group,tier,brakes||'standard',seat||'standard',cockpit,
  t==='mtb'&&(G.outer??RX)!==RX?'direct mount':G.outer?'spider':'standard',G.one?'none':'detailed',arm.toFixed(1),ring.toFixed(1),review?'inspect':'',hits.join('/')]);
}
for(const [wid,w] of Object.entries(WHEELS)){
 const id={road:'asphalt',mtb:'meh',gravel:'cumference'}[w.t];
 for(const front of [0,1])check(wheel(wid,tireOf(id),w.t,front),wid);
}
const legacy={road:'aged50',five:'roadCarbon'};
assert.equal(fittedWheel('spectre',legacy),'aged50');
assert.equal(fittedWheel('five',legacy),'roadCarbon');
assert.equal(wheelFor('spectre','roadCarbon'),'roadAlloy');
mkdirSync('shots',{recursive:true});
writeFileSync('shots/fleet.csv',rows.map(row=>row.map(v=>JSON.stringify(v)).join(',')).join('\n')+'\n');
console.log(rows.length-1,'bikes,',carbon,'carbon,',Object.keys(WHEELS).length,'wheelsets,',flagged,'clearance flags for inspection');
console.log(crossings,'display frames cross a rotating ring pitch circle');
assert.equal(crossings,0,'frame crosses a chainring pitch circle');

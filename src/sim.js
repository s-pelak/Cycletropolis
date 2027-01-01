// Ride physics and path following along the road network
import * as M from './map.js';
import {clamp,lerp} from './util.js';
const G=9.8067,RHO=1.2,FMAX=420; // the hardest anyone pushes the wheel along, in newtons. Below it, power is force times speed even at a crawl
export function step(b,P,grade,dt,o={}){ // b:{v,m,cda,crr}
 const m=b.m,th=Math.atan(grade),dr=1-(o.draft||0);let v=b.v;const n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;
 for(let i=0;i<n;i++){const res=m*G*(Math.sin(th)+(v>.01?b.crr*Math.cos(th):0))+.5*RHO*b.cda*dr*v*v;const drive=Math.min(P*.976/Math.max(v,.08),FMAX);const br=o.brake?m*o.brake:0;const roll=res+br;let a=(drive-roll)/(m+1.2);
  if(v<=.02&&drive<=res&&a<0){v=0;continue;}v=Math.max(0,v+a*h);}
 b.v=Math.min(v,30);return b.v;}
export function steady(P,grade,m,cda,crr=.004){let lo=0,hi=35;for(let i=0;i<40;i++){const v=(lo+hi)/2,f=(m*G*(Math.sin(Math.atan(grade))+crr)+.5*RHO*cda*v*v)*v;f>P*.976?hi=v:lo=v;}return lo;}
const RF=17;
const other=(e,d)=>d>0?e.b:e.a,start=(e,d)=>d>0?e.a:e.b;
// a portal road stays shut until the world behind it is in the build
export const portalOpen=e=>M.hasWorld(e.portal);
export const resetLeads=()=>{LT=null;};
export function options(node){const o=[];for(const e of M.EDGES){if(e.portal&&!portalOpen(e))continue;if(e.a===node)o.push([e.id,1]);if(e.b===node)o.push([e.id,-1]);}return o;}
const vec=(e,d,s)=>{const [x,z]=M.edgeDir(e,d>0?s:e.len-s);return[x*d,z*d];};
export function turns(id,d){ // choices at the end of this edge, with signed angles (+ = right)
 const e=M.EMAP[id],n=other(e,d),v=vec(e,d,e.len-RF);return options(n).filter(o=>!(o[0]===id&&o[1]===-d)).map(o=>{const w=vec(M.EMAP[o[0]],o[1],RF);const ang=Math.atan2(v[0]*w[1]-v[1]*w[0],v[0]*w[0]+v[1]*w[1]);return{leg:o,ang,node:n};}).filter(t=>Math.abs(t.ang)<2.75).sort((a,b)=>a.ang-b.ang);}
const _qa={x:0,y:0,z:0},_qb={x:0,y:0,z:0},_qy={x:0,y:0,z:0};
// A path is a list of legs, joined at junctions by smooth bends
export class Path{
 constructor(legs,loop){this.loop=loop;this.legs=[];this.L=[];this.total=0;legs.forEach(l=>this.push(l));if(loop)this.total=this.L.at(-1).s0+this.L.at(-1).len;}
 push(l){const e=M.EMAP[l[0]];const p=this.L.at(-1);this.legs.push(l);this.L.push({e,d:l[1],len:e.len,s0:p?p.s0+p.len:0});this.total=this.L.at(-1).s0+e.len;}
 loc(s,out){if(this.loop)s=((s%this.total)+this.total)%this.total;const L=this.L;let lo=0,hi=L.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(L[m].s0<=s)lo=m;else hi=m-1;}const q=clamp(s-L[lo].s0,0,L[lo].len);if(out){out.i=lo;out.s=q;return out;}return{i:lo,s:q};}
 raw(g,s,out){return M.edgePoint(g.e,g.d>0?s:g.e.len-s,out);}
 at(s,out={}){const L=this.L,n=L.length;if(this.loop)s=((s%this.total)+this.total)%this.total;let lo=0,hi=n-1;while(lo<hi){const m=(lo+hi+1)>>1;if(L[m].s0<=s)lo=m;else hi=m-1;}const i=lo,g=L[i],q=clamp(s-g.s0,0,g.len);out.leg=i;out.edge=g.e;out.d=g.d;out.ls=q;
  let A=null,B=null,t;if(q>g.len-RF&&(i<n-1||this.loop)){A=g;B=L[(i+1)%n];t=(q-(g.len-RF))/(2*RF);}else if(q<RF&&(i>0||this.loop)){A=L[(i-1+n)%n];B=g;t=.5+q/(2*RF);}
  if(A){const a=this.raw(A,A.len-RF,_qa),c=M.NODES[other(A.e,A.d)],b=this.raw(B,RF,_qb),u=1-t;const w0=u*u,w1=2*u*t,w2=t*t;out.x=a.x*w0+c[0]*w1+b.x*w2;out.z=a.z*w0+c[1]*w1+b.z*w2;out.y=t<.5?this.raw(A,A.len-RF+t*2*RF,_qy).y:this.raw(B,(t-.5)*2*RF,_qy).y;const dx=(c[0]-a.x)*u+(b.x-c[0])*t,dz=(c[1]-a.z)*u+(b.z-c[1])*t,l=Math.hypot(dx,dz)||1;out.dx=dx/l;out.dz=dz/l;out.k=l*2/(2*RF);}
  else{this.raw(g,q,out);const e=g.e,es=g.d>0?q:e.len-q,f=clamp(es/e.st,0,e.n-1e-4),idx=f|0,ia=idx>0?idx-1:0,ib=idx+2<e.n?idx+2:e.n,dx=e.X[ib]-e.X[ia],dz=e.Z[ib]-e.Z[ia],inv=g.d/Math.hypot(dx,dz);out.dx=dx*inv;out.dz=dz*inv;out.k=1;}
  out.grade=M.edgeGrade(g.e,g.d>0?q:g.len-q)*g.d;if(g.e.hw)out.grade=clamp(out.grade,-.15,.15);const lk=g.e.lk??1;out.lk=A?lerp(A.e.lk??1,B.e.lk??1,t):lk;return out;}
 profile(n,a=0,b=this.total){const r=[],q={};for(let i=0;i<=n;i++)r.push(this.at(Math.min(a+(b-a)*i/n,this.total-.01),q).y);return r;}
 stats(){let up=0;for(const g of this.L)for(let i=1;i<=g.e.n;i++)up+=Math.max(0,g.d*(g.e.Y[i]-g.e.Y[i-1]));return{km:this.total/1000,up};}
}

// where each road leads: the nearest town you reach by setting off along it
let LT=null;
export function leadsTo(leg){if(!LT){LT=new Map();const T=new Map(M.TOWNS.map(t=>[t.node,t.name]));for(const n in M.HOMES)T.set(n,M.HOMES[n]);const D=new Map();for(const n of T.keys())D.set(n,[0,T.get(n)]);
  // distance from every junction to its two nearest different towns
  const B={},q=[];for(const [n,t] of T){(B[n]=B[n]||[]).push([0,t]);q.push([0,n,t]);}while(q.length){let b=0;for(let i=1;i<q.length;i++)if(q[i][0]<q[b][0])b=i;const [c,n,t]=q.splice(b,1)[0];if((B[n].find(x=>x[1]===t)||[1e9])[0]<c)continue;for(const [id,d] of options(n)){const e=M.EMAP[id],m=other(e,d),l=B[m]=B[m]||[],nc=c+e.len,h=l.find(x=>x[1]===t);if(h){if(h[0]<=nc)continue;h[0]=nc;}else{if(l.length>3&&l.every(x=>x[0]<nc))continue;l.push([nc,t]);}q.push([nc,m,t]);}}
  for(const e of M.EDGES)if(!e.portal||portalOpen(e))for(const d of[1,-1]){if(e.portal&&d>0){LT.set(e.id+d,{town:M.worldName(e.portal),m:e.len});continue;}const a=start(e,d),b=other(e,d),here=T.get(a),l=B[b].slice().sort((x,y)=>x[0]-y[0]),ba=Object.fromEntries(B[a].map(x=>[x[1],x[0]]));const p=l.find(x=>x[1]!==here&&(ba[x[1]]===undefined||x[0]+e.len<=ba[x[1]]*1.02+1))||l.find(x=>x[1]!==here)||l[0];LT.set(e.id+d,{town:p[1],m:p[0]+e.len});}}
 return LT.get(leg[0]+leg[1]);}

// Where the trick zones and their jumps are. Each jump has three lines side by side: blue on the left, green down the middle, black on the right.
import {clamp,sstep} from './util.js';
// everything worth adjusting after a real ride is in this table
export const JT={lanes:[-2.1,0,2.1],names:['blue','green','black'],height:[.8,.36,1.35],up:5.2,top:7.5,down:7.5,gap:52,wide:3.25,ease:14,per:4,rest:170};
export function layJumps(E){for(const e of E){if(!e.trick||e.len<400)continue;const n=e.n,st=e.st,bend=i=>{const a=clamp(i-4,0,n),b=clamp(i,0,n),c=clamp(i+4,0,n),x=e.X[b]-e.X[a],z=e.Z[b]-e.Z[a],u=e.X[c]-e.X[b],v=e.Z[c]-e.Z[b];return Math.abs(Math.atan2(x*v-z*u,x*u+z*v))/(4*st);};
  const L=JT.up+JT.top+JT.down,ok=s=>{if(e.xs?.some(x=>x>s-12&&x<s+L+14))return false;for(let q=s-10;q<=s+L+12;q+=st)if(bend(Math.round(q/st))>.03)return false;return true;};
  e.zones=[];let s=110,cur=null,last=-999;while(s<e.len-L-90){if(!ok(s)||s-last<JT.gap){s+=st;continue;}
   if(!cur||s-last>120||cur.j.length>=JT.per){if(cur&&cur.j.length<2)e.zones.pop();const from=e.zones.at(-1);if(from&&s-from.j.at(-1)<JT.rest){s+=st;continue;}cur={j:[]};e.zones.push(cur);}
   cur.j.push(s);last=s;s+=JT.gap;}
  e.zones=e.zones.filter(z=>z.j.length>=2);for(const z of e.zones){z.a=z.j[0]-34;z.b=z.j.at(-1)+L+22;}}}
export function zoneAt(e,s){const Z=e.zones;if(!Z)return undefined;for(let i=0;i<Z.length;i++){const z=Z[i];if(s>=z.a&&s<=z.b)return z;}return undefined;}
// how wide the trail is here: it fans out to three lines inside a trick zone
export function halfAt(e,s){if(!e.zones)return e.hw;let k=0;for(const z of e.zones)k=Math.max(k,sstep(z.a-JT.ease,z.a+4,s)*sstep(z.b+JT.ease,z.b-4,s));return e.hw+(JT.wide-e.hw)*k;}
export const laneOf=lat=>lat<-1.05?0:lat>1.05?2:1;
const shape=(u,h)=>u<=0||u>=JT.up+JT.top+JT.down?0:u<JT.up?h*Math.pow(u/JT.up,1.55):u<JT.up+JT.top?h*(1-.12*Math.sin(Math.PI*(u-JT.up)/JT.top)):h*(.5+.5*Math.cos(Math.PI*(u-JT.up-JT.top)/JT.down));
export const moundAt=(u,lane)=>shape(u,JT.height[lane]);
// height of the dirt under a wheel, on top of the trail itself
export function bump(e,s,lat){if(!e.zones)return 0;for(const z of e.zones)if(s>z.a&&s<z.b)for(const j of z.j)if(s>j&&s<j+30){const f=clamp((lat+2.1)/2.1,0,2),i=Math.min(1,f|0),t=sstep(.35,.65,f-i);return shape(s-j,JT.height[i])*(1-t)+shape(s-j,JT.height[i+1])*t;}return 0;}

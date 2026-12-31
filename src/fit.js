// Writes a ride as a Garmin FIT activity: one record a second with power, heart rate, cadence, speed, distance and elevation.
const CRC=[0,0xCC01,0xD801,0x1400,0xF001,0x3C00,0x2800,0xE401,0xA001,0x6C00,0x7800,0xB401,0x5000,0x9C01,0x8801,0x4400];
export const crc16=(b,n=b.length)=>{let c=0;for(let i=0;i<n;i++){let t=CRC[c&15];c=c>>4&0xFFF;c=c^t^CRC[b[i]&15];t=CRC[c&15];c=c>>4&0xFFF;c=c^t^CRC[b[i]>>4&15];}return c;};
const SZ={0:1,2:1,0x83:2,0x84:2,0x85:4,0x86:4,0x8C:4,1:1,7:0};const BAD={0:255,2:255,1:127,0x83:32767,0x84:65535,0x85:2147483647,0x86:4294967295,0x8C:0};
const U8=2,EN=0,S8=1,U16=0x84,U32=0x86,S16=0x83,U32Z=0x8C,STR=7,EPOCH=631065600;
export function fit(r,{name='Ride',serial=20270101,max=0}={}){const out=[],defs={};const put=(v,s)=>{for(let i=0;i<s;i++)out.push(Math.floor(v/2**(8*i))&255);};
 // f: [field number, type, value]; null means "not recorded"
 const msg=(l,g,f)=>{const key=g+':'+f.map(q=>q[0]+'.'+q[1]+(q[1]===STR?'.'+(q[3]||16):'')).join();if(defs[l]!==key){defs[l]=key;out.push(64|l,0,0);put(g,2);out.push(f.length);for(const q of f)out.push(q[0],q[1]===STR?q[3]||16:SZ[q[1]],q[1]);}out.push(l);for(const [,t,v,n] of f){if(t===STR){const b=new TextEncoder().encode(v).slice(0,(n||16)-1);for(let i=0;i<(n||16);i++)out.push(b[i]||0);}else{let x=v==null||!isFinite(v)?BAD[t]:Math.round(v);if(x<0)x+=2**(8*SZ[t]);put(x,SZ[t]);}}};
 const t0=Math.floor(r.start.getTime()/1000)-EPOCH,R=r.rows,last=R.length?R.at(-1)[0]:0,end=t0+Math.max(last,Math.round(r.t)),av=(i,f=()=>1)=>{const q=R.filter(a=>f(a[i]));return q.length?q.reduce((s,a)=>s+a[i],0)/q.length:null;},mx=i=>R.reduce((m,a)=>Math.max(m,a[i]),0),alt=a=>(a+500)*5;
 let dn=0,up=0;for(let i=1;i<R.length;i++){const d=R[i][5]-R[i-1][5];if(d<0)dn-=d;else up+=d;}
 const P=av(1),H=av(3,v=>v>0),C=av(2,v=>v>0),el=Math.max(1,r.t),kc=r.e/4184/.24,Hm=mx(3)||null,V=r.dist/el;
 msg(0,0,[[0,EN,4],[1,U16,255],[2,U16,1],[3,U32Z,serial],[4,U32,t0],[8,STR,'Grand Cyclissimo',20]]);
 msg(1,23,[[253,U32,t0],[0,U8,0],[2,U16,255],[3,U32Z,serial],[4,U16,1],[5,U16,100],[27,STR,'Grand Cyclissimo',20]]);
 msg(2,21,[[253,U32,t0],[0,EN,0],[1,EN,0],[4,U8,0]]);
 for(const a of R)msg(3,20,[[253,U32,t0+a[0]],[2,U16,alt(a[5])],[3,U8,a[3]||null],[4,U8,Math.min(254,a[2])],[5,U32,a[4]*100],[6,U16,a[6]*1000],[7,U16,Math.min(65534,a[1])]]);
 msg(2,21,[[253,U32,end],[0,EN,0],[1,EN,4],[4,U8,0]]);
 const sum=[[253,U32,end],[2,U32,t0],[7,U32,el*1000],[8,U32,el*1000],[9,U32,r.dist*100]];
 msg(4,19,[...sum,[254,U16,0],[0,EN,9],[1,EN,1],[11,U16,kc],[13,U16,V*1000],[14,U16,mx(6)*1000],[15,U8,H],[16,U8,Hm],[17,U8,C],[18,U8,mx(2)],[19,U16,P],[20,U16,Math.max(max,mx(1))],[21,U16,up],[22,U16,dn],[25,EN,2],[39,EN,58]]);
 msg(5,18,[...sum,[254,U16,0],[0,EN,9],[1,EN,1],[5,EN,2],[6,EN,58],[11,U16,kc],[14,U16,V*1000],[15,U16,mx(6)*1000],[16,U8,H],[17,U8,Hm],[18,U8,C],[19,U8,mx(2)],[20,U16,P],[21,U16,Math.max(max,mx(1))],[22,U16,up],[23,U16,dn],[25,U16,0],[26,U16,1],[34,U16,r.np||null],[48,U32,r.e]]);
 msg(6,34,[[253,U32,end],[0,U32,el*1000],[1,U16,1],[2,EN,0],[3,EN,26],[4,EN,1],[5,U32,end-r.start.getTimezoneOffset()*60]]);
 const n=out.length,b=new Uint8Array(14+n+2);b.set([14,0x20,0x54,0x08,n&255,n>>8&255,n>>16&255,n>>24&255,46,70,73,84]);const h=crc16(b,12);b[12]=h&255;b[13]=h>>8;b.set(out,14);const c=crc16(b,14+n);b[14+n]=c&255;b[15+n]=c>>8;return b;}

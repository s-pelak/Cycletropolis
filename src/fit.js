// Writes a ride as a Garmin FIT activity: one record a second with power, heart rate, cadence, speed, distance and elevation.
const CRC=[0,0xCC01,0xD801,0x1400,0xF001,0x3C00,0x2800,0xE401,0xA001,0x6C00,0x7800,0xB401,0x5000,0x9C01,0x8801,0x4400];
export const crc16=(b,n=b.length)=>{let c=0;for(let i=0;i<n;i++){let t=CRC[c&15];c=c>>4&0xFFF;c=c^t^CRC[b[i]&15];t=CRC[c&15];c=c>>4&0xFFF;c=c^t^CRC[b[i]>>4&15];}return c;};
const SZ={0:1,2:1,0x83:2,0x84:2,0x85:4,0x86:4,0x8C:4,1:1,7:0};const BAD={0:255,2:255,1:127,0x83:32767,0x84:65535,0x85:2147483647,0x86:4294967295,0x8C:0};
const U8=2,EN=0,S8=1,U16=0x84,U32=0x86,S16=0x83,U32Z=0x8C,STR=7,EPOCH=631065600,ENC=new TextEncoder();
export function fit(r,{name='Ride',serial=20270101,max=0}={}){const R=r.rows,defs=new Array(16);
 let buf=new Uint8Array(Math.max(512,R.length*22+512)),pos=14;
 const grow=need=>{if(pos+need<=buf.length)return;let cap=buf.length;while(cap<pos+need)cap*=2;const nb=new Uint8Array(cap);nb.set(buf);buf=nb;};
 const put=(v,s)=>{for(let i=0;i<s;i++)buf[pos++]=Math.floor(v/2**(8*i))&255;};
 const sameDef=(d,g,f)=>{if(!d||d[0]!==g||d[1]!==f.length)return false;for(let i=0;i<f.length;i++){const q=f[i],o=2+i*3;if(d[o]!==q[0]||d[o+1]!==q[1]||d[o+2]!==(q[1]===STR?q[3]||16:0))return false;}return true;};
 // f: [field number, type, value]; null means "not recorded"
 const msg=(l,g,f)=>{if(!sameDef(defs[l],g,f)){const d=new Int32Array(2+f.length*3);d[0]=g;d[1]=f.length;grow(6+f.length*3);buf[pos++]=64|l;buf[pos++]=0;buf[pos++]=0;put(g,2);buf[pos++]=f.length;for(let i=0;i<f.length;i++){const q=f[i],sz=q[1]===STR?q[3]||16:SZ[q[1]];d[2+i*3]=q[0];d[3+i*3]=q[1];d[4+i*3]=q[1]===STR?sz:0;buf[pos++]=q[0];buf[pos++]=sz;buf[pos++]=q[1];}defs[l]=d;}
  let need=1;for(let i=0;i<f.length;i++)need+=f[i][1]===STR?f[i][3]||16:SZ[f[i][1]];grow(need);buf[pos++]=l;
  for(let i=0;i<f.length;i++){const [,t,v,n]=f[i];if(t===STR){const b=ENC.encode(v),lim=n||16,m=Math.min(b.length,lim-1);for(let j=0;j<m;j++)buf[pos++]=b[j];for(let j=m;j<lim;j++)buf[pos++]=0;}else{let x=v==null||!isFinite(v)?BAD[t]:Math.round(v);if(x<0)x+=2**(8*SZ[t]);put(x,SZ[t]);}}};
 const t0=Math.floor(r.start.getTime()/1000)-EPOCH,last=R.length?R.at(-1)[0]:0,end=t0+Math.max(last,Math.round(r.t)),alt=a=>(a+500)*5;
 let dn=0,up=0,sP=0,sH=0,nH=0,sC=0,nC=0,mxP=0,mxC=0,mxH=0,mxV=0;
 for(let i=0;i<R.length;i++){const a=R[i];sP+=a[1];if(a[1]>mxP)mxP=a[1];if(a[2]>0){sC+=a[2];nC++;}if(a[2]>mxC)mxC=a[2];if(a[3]>0){sH+=a[3];nH++;}if(a[3]>mxH)mxH=a[3];if(a[6]>mxV)mxV=a[6];if(i){const d=a[5]-R[i-1][5];if(d<0)dn-=d;else up+=d;}}
 const P=R.length?sP/R.length:null,H=nH?sH/nH:null,C=nC?sC/nC:null,el=Math.max(1,r.t),kc=r.e/4184/.24,Hm=mxH||null,V=r.dist/el;
 msg(0,0,[[0,EN,4],[1,U16,255],[2,U16,1],[3,U32Z,serial],[4,U32,t0],[8,STR,'Grand Cyclissimo',20]]);
 msg(1,23,[[253,U32,t0],[0,U8,0],[2,U16,255],[3,U32Z,serial],[4,U16,1],[5,U16,100],[27,STR,'Grand Cyclissimo',20]]);
 msg(2,21,[[253,U32,t0],[0,EN,0],[1,EN,0],[4,U8,0]]);
 const rec=[[253,U32,0],[2,U16,0],[3,U8,null],[4,U8,0],[5,U32,0],[6,U16,0],[7,U16,0]];
 for(let i=0;i<R.length;i++){const a=R[i];rec[0][2]=t0+a[0];rec[1][2]=alt(a[5]);rec[2][2]=a[3]||null;rec[3][2]=Math.min(254,a[2]);rec[4][2]=a[4]*100;rec[5][2]=a[6]*1000;rec[6][2]=Math.min(65534,a[1]);msg(3,20,rec);}
 msg(2,21,[[253,U32,end],[0,EN,0],[1,EN,4],[4,U8,0]]);
 const sum=[[253,U32,end],[2,U32,t0],[7,U32,el*1000],[8,U32,el*1000],[9,U32,r.dist*100]];
 msg(4,19,[...sum,[254,U16,0],[0,EN,9],[1,EN,1],[11,U16,kc],[13,U16,V*1000],[14,U16,mxV*1000],[15,U8,H],[16,U8,Hm],[17,U8,C],[18,U8,mxC],[19,U16,P],[20,U16,Math.max(max,mxP)],[21,U16,up],[22,U16,dn],[25,EN,2],[39,EN,58]]);
 msg(5,18,[...sum,[254,U16,0],[0,EN,9],[1,EN,1],[5,EN,2],[6,EN,58],[11,U16,kc],[14,U16,V*1000],[15,U16,mxV*1000],[16,U8,H],[17,U8,Hm],[18,U8,C],[19,U8,mxC],[20,U16,P],[21,U16,Math.max(max,mxP)],[22,U16,up],[23,U16,dn],[25,U16,0],[26,U16,1],[34,U16,r.np||null],[48,U32,r.e]]);
 msg(6,34,[[253,U32,end],[0,U32,el*1000],[1,U16,1],[2,EN,0],[3,EN,26],[4,EN,1],[5,U32,end-r.start.getTimezoneOffset()*60]]);
 grow(2);const n=pos-14;buf.set([14,0x20,0x54,0x08,n&255,n>>8&255,n>>16&255,n>>24&255,46,70,73,84]);const h=crc16(buf,12);buf[12]=h&255;buf[13]=h>>8;const c=crc16(buf,pos);buf[pos++]=c&255;buf[pos++]=c>>8;return buf.subarray(0,pos);}

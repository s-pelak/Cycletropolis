// Shared tools for shaping a world: water painted into a distance grid, mountain spines, road profiles
import {lerp,fbm} from './util.js';
export const spl=(l,st=26)=>{const o=[];for(let i=0;i<l.length-1;i++){const a=l[i-1]||l[i],b=l[i],c=l[i+1],d=l[i+2]||c,n=Math.max(1,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/st));for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1,2].map(q=>.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(3*b[q]-a[q]-3*c[q]+d[q])*t3)));}}o.push(l.at(-1));return o;};
// signed distance in metres to a set of thick curves: <0 inside (built lazily on first lookup)
export function field(H,G,lines,R){let g=null;const n=Math.round(H*2/G)+1,invG=1/G,lim=n-1.001;
 const init=()=>{g=new Float32Array(n*n).fill(R);
  for(const l of lines)for(let i=1;i<l.length;i++){const p=l[i-1],q=l[i],px=p[0],pz=p[1],pr=p[2],dr=q[2]-pr,m=R+(pr>q[2]?pr:q[2]);
   let x0=Math.floor(((px<q[0]?px:q[0])-m+H)*invG),x1=Math.floor(((px>q[0]?px:q[0])+m+H)*invG),z0=Math.floor(((pz<q[1]?pz:q[1])-m+H)*invG),z1=Math.floor(((pz>q[1]?pz:q[1])+m+H)*invG);
   if(x0<0)x0=0;if(x1>=n)x1=n-1;if(z0<0)z0=0;if(z1>=n)z1=n-1;
   const dx=q[0]-px,dz=q[1]-pz,invL=1/(dx*dx+dz*dz||1),xStart=x0*G-H-px;
   for(let b=z0;b<=z1;b++){const Z=b*G-H-pz,Zdz=Z*dz,row=b*n;let X=xStart;
    for(let a=x0;a<=x1;a++,X+=G){let t=(X*dx+Zdz)*invL;if(t<0)t=0;else if(t>1)t=1;
     const r=pr+dr*t,cur=g[row+a],bound=cur+r;if(bound<=0)continue;
     const ex=X-dx*t,ez=Z-dz*t,d2=ex*ex+ez*ez;if(d2<bound*bound)g[row+a]=Math.sqrt(d2)-r;}}}
  return g;};
 return(x,z)=>{const a_=g||init();let u=(x+H)*invG,v=(z+H)*invG;if(u<0)u=0;else if(u>lim)u=lim;if(v<0)v=0;else if(v>lim)v=lim;const i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i;return(a_[k]*(1-a)+a_[k+1]*a)*(1-b)+(a_[k+n]*(1-a)+a_[k+n+1]*a)*b;};}
// spines: [x,z,height,half-width] (built lazily on first lookup)
export function spines(H,S,pw=1.35){let g=null;const G=H/96,n=193,invG=1/G,lim=n-1.001;
 const init=()=>{g=new Float32Array(n*n);const segs=[];
  for(const l of S)for(let k=1;k<l.length;k++){const p=l[k-1],q=l[k],dx=q[0]-p[0],dz=q[1]-p[1];segs.push([p[0],p[1],dx,dz,1/(dx*dx+dz*dz),p[2],q[2]-p[2],p[3],q[3]-p[3]]);}
  for(let j=0;j<n;j++){const z=j*G-H,row=j*n;for(let i=0;i<n;i++){const x=i*G-H;let m=0;
   for(let s=0;s<segs.length;s++){const q=segs[s],rx=x-q[0],rz=z-q[1];let t=(rx*q[2]+rz*q[3])*q[4];if(t<0)t=0;else if(t>1)t=1;
    const hw=q[7]+q[8]*t,ex=rx-q[2]*t,ez=rz-q[3]*t,d2=ex*ex+ez*ez;if(d2<hw*hw){const v=(q[5]+q[6]*t)*Math.pow(1-Math.sqrt(d2)/hw,pw);m=(m>v?m:v)+(m<v?m:v)*.1;}}
   g[row+i]=m;}}
  return g;};
 return(x,z)=>{const a_=g||init();let u=(x+H)*invG,v=(z+H)*invG;if(u<0)u=0;else if(u>lim)u=lim;if(v<0)v=0;else if(v>lim)v=lim;const i=u|0,j=v|0,a=u-i,b=v-j,k=j*n+i;return(a_[k]*(1-a)+a_[k+1]*a)*(1-b)+(a_[k+n]*(1-a)+a_[k+n+1]*a)*b;};}
export function weights(REG,warp,sc=1){const K=Object.keys(REG),L=K.map(k=>REG[k].at),f=.0016*sc,n=L.length;return(x,z,out=new Float64Array(n))=>{let s=0;const wx=x+fbm(x*f,z*f,2)*warp,wz=z+fbm(x*f+9,z*f+4,2)*warp;for(let i=0;i<n;i++){let d=1e9;const at=L[i];for(let j=0;j<at.length;j++){const p=at[j],ax=wx-p[0],az=wz-p[1],q=Math.sqrt(ax*ax+az*az)/p[2];if(q<d)d=q;}const w=1/Math.pow(.14+d,5.2);out[i]=w;s+=w;}const inv=1/s;for(let i=0;i<n;i++)out[i]*=inv;return out;};}
// road profiles: ends pinned to their junctions, eased to the road's own limit, never over 15%
export function profiles(W,NODES,YF,ROADS,EMAP,STEP=4){const sb=(x,z)=>{let s=0;for(let i=0;i<8;i++){const a=i*.785;s+=Math.max(1,W.baseHeight(x+Math.cos(a)*W.soft,z+Math.sin(a)*W.soft));}return s/8;};
 const Y={};for(const k in NODES)Y[k]=YF?.[k]??Math.max(4.5,sb(...NODES[k]));
 for(const e of ROADS){const raw=e.pts,cum=[0];for(let i=1;i<raw.length;i++)cum.push(cum[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));const L=cum.at(-1),n=Math.max(8,Math.round(L/STEP)),X=new Float32Array(n+1),Z=new Float32Array(n+1),br=new Uint8Array(n+1);let a=new Float32Array(n+1),b=new Float32Array(n+1),j=0;for(let i=0;i<=n;i++){const s=i/n*L;while(j<raw.length-2&&cum[j+1]<s)j++;const t=(s-cum[j])/Math.max(1e-6,cum[j+1]-cum[j]);X[i]=lerp(raw[j][0],raw[j+1][0],t);Z[i]=lerp(raw[j][1],raw[j+1][1],t);}
  const st=L/n,pin=Math.min(n/6|0,Math.ceil(W.pin/st));const A=Y[e.a],B=Y[e.b];for(let i=0;i<=n;i++){const h=W.baseHeight(X[i],Z[i]);const lv=W.level?W.level(X[i],Z[i]):0;br[i]=h<lv-.5&&W.shore(X[i],Z[i])<0?1:0;a[i]=br[i]?lv+(e.deck||5.5):Math.max(3.5,sb(X[i],Z[i]));}
  if(e.span)for(let i=0;i<=n;i++)a[i]=lerp(A,B,i/n);
  const fix=q=>{for(let i=0;i<=pin;i++){q[i]=A;q[n-i]=B;}},P=e.passes||W.passes;fix(a);for(let p=0;p<P;p++){for(let i=0;i<=n;i++)b[i]=(a[Math.max(0,i-1)]+2*a[i]+a[Math.min(n,i+1)])/4;[a,b]=[b,a];fix(a);}
  const M=(e.mg||.078)*st;for(let i=1;i<=n;i++)a[i]=Math.min(a[i],a[i-1]+M);for(let i=n-1;i>=0;i--)a[i]=Math.min(a[i],a[i+1]+M);for(let i=0;i<=n;i++)a[i]=Math.min(Math.max(a[i],A-M*Math.max(0,i-pin),B-M*Math.max(0,n-i-pin)),A+M*Math.max(0,i-pin),B+M*Math.max(0,n-i-pin));
  for(let p=0;p<14;p++){for(let i=0;i<=n;i++)b[i]=(a[Math.max(0,i-1)]+2*a[i]+a[Math.min(n,i+1)])/4;[a,b]=[b,a];a[0]=A;a[n]=B;}
  {const C=.147*st,lo=a.slice(),hi=a.slice();for(let i=1;i<=n;i++){lo[i]=Math.min(lo[i],lo[i-1]+C);hi[i]=Math.max(hi[i],hi[i-1]-C);}for(let i=n-1;i>=0;i--){lo[i]=Math.min(lo[i],lo[i+1]+C);hi[i]=Math.max(hi[i],hi[i+1]-C);}for(let i=0;i<=n;i++)a[i]=(lo[i]+hi[i])/2;}
  Object.assign(e,{X,Z,Y:a,br,n,len:L,st});}
 return Y;}

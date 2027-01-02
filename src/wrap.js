// Stickers that follow the tube they are on. The tube is sliced across, like bread, and each slice says how far out its skin is,
// so a logo bends round any shape of tube at its true size instead of standing off it as a flat card.
import * as THREE from 'three';
const TAU=Math.PI*2;
// Side printing on broad blades and tubes. Clip the actual triangles to
// the ink rectangle so there is no stand-off, including at molded joints.
export function printSide(skin,c,A,W,side,length,height,uv){
 const src=skin.attributes.position.array,P=[],U=[],I=[];
 function clip(poly,axis,bound,sign){
  const out=[];
  let a=poly.at(-1);
  for(const b of poly){
   const da=(a[axis]-bound)*sign,db=(b[axis]-bound)*sign;
   if(da*db<0)out.push(a.map((v,i)=>v+(b[i]-v)*da/(da-db)));
   if(db>=0)out.push(b);
   a=b;
  }
  return out;
 }
 for(let i=0;i<src.length;i+=9){
  if((src[i]+src[i+3]+src[i+6])*side<=0)continue;
  // Reject the inside faces of paired fork blades and stays.
  const nx=(src[i+4]-src[i+1])*(src[i+8]-src[i+2])-(src[i+5]-src[i+2])*(src[i+7]-src[i+1]);
  if(nx*side<=0)continue;
  const poly=[];
  for(let j=i;j<i+9;j+=3){
   const y=src[j+1]-c.y,z=src[j+2]-c.z;
   poly.push([src[j],src[j+1],src[j+2],.5-side*(A.y*y+A.z*z)/length,.5+(W.y*y+W.z*z)/height]);
  }
  let q=clip(clip(poly,3,0,1),3,1,-1);
  q=clip(clip(q,4,0,1),4,1,-1);
  if(q.length<3)continue;
  const start=P.length/3;
  for(const [x,y,z,u,v] of q){
   P.push(x,y,z);U.push(uv[0]+u*uv[2],uv[1]+v*uv[3]);
  }
  for(let j=2;j<q.length;j++)I.push(start,start+j-1,start+j);
 }
 return {P,U,I};
}
// skin: frame geometry. c: middle of the sticker on the tube's own axis. A: along the tube, N: out through the sticker, W: round the tube. la, lb: size along and around.
// rn, rw: the tube's half size toward N and W, used to tell the tube from anything bolted near it. uv: [u0,v0,width,height] of the picture, turn: the picture's width goes round the tube, not along it
export function wrap(skin,{c,A,N,W,la,lb,rn,rw,uv,turn=0,lift=.0005,n=Math.max(6,Math.round(la/.0085)),m=Math.max(8,Math.round(lb/.005))}){const p=skin.attributes.position.array,ix=skin.index?.array,T=(ix?ix.length:p.length/3)/3,R=Math.max(rn,rw)*1.5,cols=Array.from({length:n+1},()=>[]),q=[0,0,0,0,0,0,0,0,0],st=la/n;
 for(let t=0;t<T;t++){let far=0,lo=9,hi=-9;for(let j=0;j<3;j++){const i=(ix?ix[t*3+j]:t*3+j)*3,x=p[i]-c.x,y=p[i+1]-c.y,z=p[i+2]-c.z,a=x*A.x+y*A.y+z*A.z,b=x*N.x+y*N.y+z*N.z,d=x*W.x+y*W.y+z*W.z;q[j*3]=a;q[j*3+1]=b;q[j*3+2]=d;lo=Math.min(lo,a);hi=Math.max(hi,a);if(Math.hypot(b,d)<R*1.6)far++;}if(!far||hi<-la/2||lo>la/2)continue;
  for(let i=Math.max(0,Math.ceil((lo+la/2)/st)),e=Math.min(n,Math.floor((hi+la/2)/st));i<=e;i++){const s=i*st-la/2,S=cols[i],was=S.length;for(let j=0;j<3;j++){const u=j*3,v=(j+1)%3*3,du=q[u]-s,dv=q[v]-s;if(du*dv<0||du===0&&dv!==0){const k=du/(du-dv);S.push(q[u+1]+(q[v+1]-q[u+1])*k,q[u+2]+(q[v+2]-q[u+2])*k);}}const got=S.length-was;S.length=was+(got>=4?4:0);}}
 const K=36,F=1.75,gap=(f)=>1/Math.pow(Math.pow(Math.abs(Math.cos(f))/rn,2.4)+Math.pow(Math.abs(Math.sin(f))/rw,2.4),1/2.4);
 // how far out the skin is at each angle of each slice. Each cut edge is only tried at the angles it can be seen at
 const CS=new Float64Array(2*K+1),SN=new Float64Array(2*K+1),G=new Float64Array(2*K+1);for(let k=0;k<=2*K;k++){const f=(k/K-1)*F;CS[k]=Math.cos(f);SN[k]=Math.sin(f);G[k]=gap(f);}
 const rad=cols.map(S=>{const r=new Float64Array(2*K+1);for(let i=0;i<S.length;i+=4){const x0=S[i],y0=S[i+1],x1=S[i+2],y1=S[i+3];let a=Math.atan2(y0,x0),b=Math.atan2(y1,x1);if(a>b){const t=a;a=b;b=t;}
   const round=b-a>Math.PI-1e-6,from=round?0:Math.max(0,Math.floor((a/F+1)*K)-1),to=round?2*K:Math.min(2*K,Math.ceil((b/F+1)*K)+1);
   for(let k=from;k<=to;k++){const cs=CS[k],sn=SN[k],d0=x0*sn-y0*cs,d1=x1*sn-y1*cs;if(d0*d1>0||d0===d1)continue;const t=d0/(d0-d1),l=(x0+(x1-x0)*t)*cs+(y0+(y1-y0)*t)*sn;if(l>r[k]&&l<G[k]*1.45)r[k]=l;}}
  for(let k=0;k<=2*K;k++)if(!(r[k]>G[k]*.55))r[k]=0;return r;});
 for(let k=0;k<=2*K;k++){for(let i=0;i<=n;i++)if(!rad[i][k]){let a=i,b=i;while(a>=0&&!rad[a][k])a--;while(b<=n&&!rad[b][k])b++;const g=gap((k/K-1)*F);rad[i][k]=-(a<0&&b>n?g:a<0?Math.abs(rad[b][k]):b>n?Math.abs(rad[a][k]):Math.max(Math.abs(rad[a][k]),Math.abs(rad[b][k])));}for(let i=0;i<=n;i++)rad[i][k]=Math.abs(rad[i][k]);}
 const P=[],U=[],I=[];for(let i=0;i<=n;i++){const X=[],Y=[],L=[];for(let k=0;k<=2*K;k++){const f=(k/K-1)*F,r=rad[i][k]+lift;X.push(Math.cos(f)*r);Y.push(Math.sin(f)*r);}L[K]=0;for(let k=K+1;k<=2*K;k++)L[k]=L[k-1]+Math.hypot(X[k]-X[k-1],Y[k]-Y[k-1]);for(let k=K-1;k>=0;k--)L[k]=L[k+1]-Math.hypot(X[k]-X[k+1],Y[k]-Y[k+1]);
  for(let j=0,k=0;j<=m;j++){const s=(j/m-.5)*lb;while(k<2*K-1&&L[k+1]<s)k++;const t=Math.min(1,Math.max(0,(s-L[k])/(L[k+1]-L[k]||1))),b=X[k]+(X[k+1]-X[k])*t,d=Y[k]+(Y[k+1]-Y[k])*t,a=i*st-la/2;P.push(c.x+A.x*a+N.x*b+W.x*d,c.y+A.y*a+N.y*b+W.y*d,c.z+A.z*a+N.z*b+W.z*d);const g=i/n,h=j/m;U.push(uv[0]+(turn?h:g)*uv[2],uv[1]+(turn?g:h)*uv[3]);}}
 const flip=A.clone().cross(W).dot(N)<0;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;flip?I.push(a,a+1,b,b,a+1,b+1):I.push(a,b,a+1,a+1,b,b+1);}
 return{P,U,I};}
export function join(L){const P=[],U=[],I=[];for(const s of L){const o=P.length/3;for(const v of s.P)P.push(v);for(const v of s.U)U.push(v);for(const v of s.I)I.push(v+o);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}

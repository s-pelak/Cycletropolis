// A sheet over a bike. Simulated once at load so it drapes over the real shape, and again live when it gets pulled off.
import * as THREE from 'three';
const NX=39,NZ=49,W=1.86,L=2.42,H=1/60;
// The bike as the sheet feels it: solid slabs, each a height along the bike and a half width.
const cl=g=>g>6?6:g<-6?-6:g;
const arc=(z,c,r,y)=>Math.abs(z-c)<r?y+Math.sqrt(r*r-(z-c)**2):-1,bump=(z,a,b,y,r=.03)=>z<a||z>b?-1:y-r*Math.max(0,1-Math.min(z-a,b-z)/r)**2;
const SHAPE={drop:[[z=>Math.max(arc(z,-.43,.35,.34),arc(z,.6,.35,.34),z>-.2&&z<.45?.8+(z+.2)*.09:-1),.04],[z=>bump(z,-.36,-.02,.99),.075],[z=>bump(z,.4,.66,.975),.225]],
 flat:[[z=>Math.max(arc(z,-.44,.37,.34),arc(z,.69,.37,.35),z>-.2&&z<.42?.72+(z+.2)*.3:-1),.05],[z=>bump(z,-.36,-.02,.99),.075],[z=>bump(z,.34,.5,1.04),.4]]};
// pre-sampled 1D lookup tables for each bike slab so collision tests avoid sqrt and finite differences
const Z0=-1.5,Z1=1.5,LN=512,ZS=(LN-1)/(Z1-Z0),LUT={};
const lutOf=kind=>LUT[kind]??=SHAPE[kind].map(([top,w])=>{const h=new Float32Array(LN),g=new Float32Array(LN),e=.006;for(let i=0;i<LN;i++){const z=Z0+i/ZS;h[i]=top(z);g[i]=cl((top(z+e)-top(z-e))/(2*e));}return{h,g,w};});
// constraint topology is identical for every cloth instance
const TOPO=(()=>{const ca=[],cb=[],cr=[],ck=[],ck2=[],id=(i,j)=>j*NX+i,dx=W/(NX-1),dz=L/(NZ-1),D=Math.hypot(dx,dz);
 const add=(a,b,r,k)=>{ca.push(a*3);cb.push(b*3);cr.push(r);ck.push(k);ck2.push(k*.5);};
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  if(i<NX-1)add(id(i,j),id(i+1,j),dx,1);if(j<NZ-1)add(id(i,j),id(i,j+1),dz,1);
  if(i<NX-1&&j<NZ-1){add(id(i,j),id(i+1,j+1),D,.35);add(id(i+1,j),id(i,j+1),D,.35);}
  if(i<NX-2)add(id(i,j),id(i+2,j),dx*2,.12);if(j<NZ-2)add(id(i,j),id(i,j+2),dz*2,.12);}
 return{ca:new Int32Array(ca),cb:new Int32Array(cb),cr:new Float32Array(cr),ck:new Float32Array(ck),ck2:new Float32Array(ck2),m:ca.length};})();
export class Cloth{
 constructor(kind){this.S=lutOf(kind);this.dp=kind==='flat'?.17:.1;const n=this.n=NX*NZ;this.p=new Float32Array(n*3);this.q=new Float32Array(n*3);this.fix=new Uint8Array(n);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=(j*NX+i)*3;this.p[k]=(i/(NX-1)-.5)*W;this.p[k+1]=1.12+.012*Math.sin(i*.9+j*.35)*Math.cos(j*.6);this.p[k+2]=(j/(NZ-1)-.5)*L+.09;}
  this.q.set(this.p);}
 step(it=10,damp=.985,wind=0,noFix=false){const p=this.p,q=this.q,fix=this.fix,g=-9.8*H*H,len=p.length;
  for(let k=0,v=0;k<len;k+=3,v++){if(!noFix&&fix[v])continue;
   let vx=(p[k]-q[k])*damp,vy=(p[k+1]-q[k+1])*damp,vz=(p[k+2]-q[k+2])*damp;
   if(vx>.09)vx=.09;else if(vx<-.09)vx=-.09;
   if(vy>.09)vy=.09;else if(vy<-.09)vy=-.09;
   if(vz>.09)vz=.09;else if(vz<-.09)vz=-.09;
   q[k]=p[k];p[k]+=vx;q[k+1]=p[k+1];p[k+1]+=vy+g;q[k+2]=p[k+2];p[k+2]+=vz;}
  const {ca,cb,cr,ck,ck2,m}=TOPO;
  for(let s=0;s<it;s++){
   if(noFix){for(let c=0;c<m;c++){const a=ca[c],b=cb[c],x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,k=(1-cr[c]/d)*ck2[c];p[a]+=x*k;p[a+1]+=y*k;p[a+2]+=z*k;p[b]-=x*k;p[b+1]-=y*k;p[b+2]-=z*k;}}
   else{for(let c=0;c<m;c++){const a=ca[c],b=cb[c],fa=fix[a/3],fb=fix[b/3];if(fa&&fb)continue;const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],d=Math.sqrt(x*x+y*y+z*z)||1e-6,k=(1-cr[c]/d)*(fa||fb?ck[c]:ck2[c]);if(!fa){p[a]+=x*k;p[a+1]+=y*k;p[a+2]+=z*k;}if(!fb){p[b]-=x*k;p[b+1]-=y*k;p[b+2]-=z*k;}}}
   this.hit(noFix);}}
 hit(noFix=false){const p=this.p,q=this.q,fix=this.fix,S=this.S,dp=this.dp,mu=this.mu??.8,len=p.length;
  const s0=S[0],s1=S[1],s2=S[2],h0=s0.h,g0=s0.g,w0=s0.w,h1=s1.h,g1=s1.g,w1=s1.w,h2=s2.h,g2=s2.g,w2=s2.w;
  for(let k=0,v=0;k<len;k+=3,v++){if(!noFix&&fix[v])continue;let x=p[k],y=p[k+1],z=p[k+2],t=0;
   if(z>Z0&&z<Z1){
    let ax=x<0?-x:x;
    if(ax<w0){const idx=((z-Z0)*ZS+.5)|0,h=h0[idx];if(h>=0&&y<h){const D=h-y;if(D<.1&&(ax<w0*.72||D<w0-ax)){const g=g0[idx],n=1/(1+g*g);y+=D*n;z-=D*n*g;t=.6;}else{x=x<0?-w0:w0;t=.3;}}}
    ax=x<0?-x:x;
    if(ax<w1&&z>Z0&&z<Z1){const idx=((z-Z0)*ZS+.5)|0,h=h1[idx];if(h>=0&&y<h){const D=h-y;if(D<.1&&(ax<w1*.72||D<w1-ax)){const g=g1[idx],n=1/(1+g*g);y+=D*n;z-=D*n*g;t=.6;}else{x=x<0?-w1:w1;t=.3;}}}
    ax=x<0?-x:x;
    if(ax<w2&&z>Z0&&z<Z1){const idx=((z-Z0)*ZS+.5)|0,h=h2[idx];if(h>=0&&y<h){const D=h-y;if(D<=dp){if(D<.1&&(ax<w2*.72||D<w2-ax)){const g=g2[idx],n=1/(1+g*g);y+=D*n;z-=D*n*g;t=.6;}else{x=x<0?-w2:w2;t=.3;}}}}}
   if(y<.008){y=.008;t=mu;const ax2=x<0?-x:x;if(mu<.1&&ax2<.3)x+=(x<0?-1:1)*.004;}
   if(t){q[k]+=(x-q[k])*t;q[k+2]+=(z-q[k+2])*t;}p[k]=x;p[k+1]=y;p[k+2]=z;}}
 settle(){this.mu=.8;for(let i=0;i<145;i++)this.step(i<45?6:8,i<95?.982:.92,0,true);this.q.set(this.p);this.mu=.8;return this;}
 // the top edge gets grabbed near the saddle and hauled up, back and out of the light
 grab(){this.G=[];this.t=0;for(let k=0;k<this.n;k++){const x=this.p[k*3],y=this.p[k*3+1],z=this.p[k*3+2];if(y>.9&&Math.abs(x)<.16&&z<.02&&z>-.42){this.fix[k]=1;this.G.push([k,x,y,z]);}}}
 pull(){this.t+=H;const u=Math.min(1,this.t/.85),e=u*u*(3-2*u);for(const [k,x,y,z] of this.G){this.p[k*3]=x*(1-.6*e)+1.5*e*e;this.p[k*3+1]=y+1.25*Math.sin(Math.min(1,u*1.15)*Math.PI*.5);this.p[k*3+2]=z-3.6*e*e;}this.step(7,.99);}
 geo(){const g=new THREE.BufferGeometry(),uv=[],ix=[];for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)uv.push(i/(NX-1),j/(NZ-1));for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i;ix.push(a,a+NX,a+1,a+1,a+NX,a+NX+1);}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;}
 write(g){g.attributes.position.array.set(this.p);g.attributes.position.needsUpdate=true;g.computeVertexNormals();}
}

// The strip beside the road: taller grass and flowers on the bank, loose stones on gravel and along the shoulder, and puddles after rain
import * as M from './map.js';import {hash2} from './util.js';import {NOISE} from './env.js';import {blob,at,merge,tuft} from './kit.js';
const LOOSE={gravel:1,champagne:.7,hardpack:.5,seasonal:.8,two:.8},FLW=['white','gold','violet'],ARID=/rim|wash|rock|grit|pot|isle|thin/;
export function stones(){const l=[];for(let i=0;i<4;i++){const a=i*1.9,r=.05+.03*((i*7)%4);l.push(at(blob(r,'#8d8478','#d3cabb',i+3,{d:0,rough:.3,sy:.62}),Math.cos(a)*.17*(i?1:0),r*.3,Math.sin(a)*.15*(i?1:0)));}return merge(l);}
export const bank=f=>merge([tuft('#5f983e','#c3e07c',20,.52),at(tuft('#6ea548','#cbe483',9,.62,f),.14,0,.1)]);
export class Verge{
 constructor(w,mk,q){const c=q.grass>50?900:600;this.w=w;this.R=Math.min(44,q.grass*.8);this.m={stone:mk(stones(),c,0),green:mk(tuft('#5f983e','#c3e07c',22,.5),c,.15),dry:mk(tuft('#bfa45e','#efdc9c',18,.56),c,.17),white:mk(bank('#fff6e6'),c>>1,.15),gold:mk(bank('#ffc83a'),c>>1,.15),violet:mk(bank('#a58bea'),c>>1,.15)};this._n={stone:0,green:0,dry:0,white:0,gold:0,violet:0};this._P={x:0,y:0,z:0};}
 // called with the other ground cover, every few meters the rider moves
 fill(px,pz){const w=this.w,g=this.m,R=this.R,n=this._n,P=this._P;n.stone=n.green=n.dry=n.white=n.gold=n.violet=0;
  const put=(k,x,y,z,s,a,t)=>{const m=g[k],i=n[k];if(i>=m.instanceMatrix.count)return;n[k]=i+1;const e=m.instanceMatrix.array,o=i*16,c=Math.cos(a)*s,q=Math.sin(a)*s;e[o]=c;e[o+1]=0;e[o+2]=-q;e[o+3]=0;e[o+4]=0;e[o+5]=s;e[o+6]=0;e[o+7]=0;e[o+8]=q;e[o+9]=0;e[o+10]=c;e[o+11]=0;e[o+12]=x;e[o+13]=y;e[o+14]=z;e[o+15]=1;const C=m.instanceColor.array,o3=i*3;C[o3]=t;C[o3+1]=t;C[o3+2]=t*.97;};
  const roads=M.ROADS;for(let ei=0;ei<roads.length;ei++){const e=roads[ei];if(e.surf==='trail'||e.surf==='narrow'||e.deco||e.wd)continue;const b=e.vb||(e.vb=box(e));if(px<b[0]-R||px>b[1]+R||pz<b[2]-R||pz>b[3]+R)continue;
   const loose=LOOSE[e.surf]||0,sp=w.spans?.[e.id],r2=(R+e.st)*(R+e.st),N=Math.ceil(e.st/.55);
   for(let i=0;i<e.n;i++){const dx=e.X[i]-px,dz=e.Z[i]-pz;if(dx*dx+dz*dz>r2)continue;const D=M.edgeDir(e,(i+.5)*e.st),d0=D[0],d1=D[1];
    for(let k=0;k<N;k++){const s=(i+k/N)*e.st,h=hash2(i*31+k,ei*17+5),v=hash2(i*31+k+4001,ei*17+9),q=hash2(i*31+k,ei*17+733),sd=k%2?1:-1;M.edgePoint(e,s,P);const br=e.br?.[i]||sp&&s>sp[0]-4&&s<sp[1]+4;
     if(!br&&(loose?h<.75*loose:h<.2)){const o=loose&&v<.45?.4+v*7.6:4.2+q*1.7,y=o<3.9?P.y+.005:P.y-.02-(o-3.9)*.135;put('stone',P.x-d1*sd*o,y,P.z+d0*sd*o,(o<3.9?.35:.55)+q*(o<3.9?.45:.9),v*40,.82+h*.4);}
     if(br||q>.8)continue;const o=6.3+v*v*3.2,x=P.x-d1*sd*o,z=P.z+d0*sd*o;if(w.paved(x,z)||w.roadNear(x,z)<5.9||M.shore(x,z)<6)continue;const reg=M.regionAt(x,z),arid=ARID.test(reg);
     put(arid&&h<.75?'dry':h<.82?'green':FLW[q*3.74|0],x,w.h(x,z)-.03,z,.75+h*.6,v*40,.9+q*.2);}}}
  for(const k in g){const m=g[k],cnt=n[k];m.count=cnt;m.visible=cnt>0;if(cnt>0){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,cnt*16);m.instanceMatrix.needsUpdate=true;m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,cnt*3);m.instanceColor.needsUpdate=true;}}}
}
const box=e=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<=e.n;i++){a=Math.min(a,e.X[i]);b=Math.max(b,e.X[i]);c=Math.min(c,e.Z[i]);d=Math.max(d,e.Z[i]);}return[a,b,c,d];};

// water that gathers in the low spots of the flat roads. It mirrors the sky and outlasts the rain by a few minutes
export const PUD={value:0};
export function puddles(m){if(m.userData.pud)return;m.userData.pud=1;const old=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);s.uniforms.uPud=PUD;
  s.vertexShader='varying vec3 vPw;varying float vPg;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPw=(modelMatrix*vec4(position,1.)).xyz;vPg=length(normal.xz)/max(normal.y,.01);');
  s.fragmentShader='uniform float uPud;varying vec3 vPw;varying float vPg;\n'+NOISE+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
float pud=0.;if(uPud>.01&&vPg<.05){float n=vn(vPw.xz*.21)*.62+vn(vPw.xz*.67+9.)*.28+vn(vPw.xz*2.3)*.1;float lv=mix(1.,.6,uPud);pud=smoothstep(lv,lv+.045,n)*smoothstep(.05,.025,vPg);diffuseColor.rgb*=mix(1.,.42,pud)*mix(1.,.86,smoothstep(lv-.09,lv,n));roughnessFactor=mix(roughnessFactor,.03,pud);}`)
  .replace('#include <opaque_fragment>','if(pud>0.){float fz=.05+.95*pow(1.-saturate(dot(normalize(vViewPosition),normal)),4.);outgoingLight+=getIBLRadiance(normalize(vViewPosition),normal,.05)*fz*pud*1.5;}\n#include <opaque_fragment>');};
 m.customProgramCacheKey=()=>key+'pud';m.needsUpdate=true;}

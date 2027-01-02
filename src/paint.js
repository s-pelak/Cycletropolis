// Bike paint. One shader for every finish: gloss, satin, metallic, glitter, pearl, chameleon, chrome and raw carbon,
// under a clear coat that reflects whatever sky or studio the bike is in. Schemes decide where the colors go.
import * as THREE from 'three';
const FIN={ // metal, rough, clear coat, coat roughness, glitter, color shift
 gloss:[0,.5,1,.035,0,0],satin:[.05,.48,.12,.45,0,0],matte:[0,.72,0,1,0,0],metal:[.72,.34,1,.03,.25,0],glitter:[.55,.36,1,.02,1,0],pearl:[.18,.34,1,.03,.3,.55],cham:[.7,.3,1,.025,.3,1],chamglit:[.66,.32,1,.02,1,1],candy:[.85,.26,1,.02,.35,0],chrome:[1,.08,1,.02,0,0],carbon:[.12,.38,1,.05,0,0],rawsat:[.1,.46,.2,.4,0,0],rawti:[.95,.36,0,1,0,0],neon:[0,.4,1,.03,0,0]};
const SCH={solid:0,fade:1,split:2,splat:3,tips:4,weave:5,pond:6,bands:7,speck:8,rise:9,blocks:10,decor:11,nose:12,shards:13,plaid:14,sunset:15,cuffs:16,dip:17,tail:18,lid:19,sock:20};
const NOISE=`
float h31(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){return vec3(h31(p),h31(p+17.3),h31(p+41.7));}
float pn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const GL=`
varying vec3 vOp;varying float vRole;uniform vec3 pc[3],ps[3];uniform float pCr,pTi,pNight,pGlow,pMode,pGlit,pShift,pMetal,pRough;
${NOISE}// round drops of random size, one try per cell
float drops(vec3 p,float s,float amt,float px){float d=0.;vec3 b=floor(p/s);for(int k=0;k<8;k++){vec3 c=b+vec3(k&1,(k>>1)&1,(k>>2)&1)-.0;vec3 r=h33(c);if(r.x<amt){vec3 q=(c+(r.yzx-.5)*.6)*s;float R=s*(.1+.3*r.z*r.z);d=max(d,1.-smoothstep(R-px,R+px,distance(p,q)));}}return d;}
vec3 paintAt(vec3 p,float role,float px){vec3 c=mix(pc[0],pc[1],role);
 if(pMode>.5&&pMode<1.5){float t=smoothstep(-.3,.42,p.z*.9-(p.y-.6)*.35);c=mix(pc[1],pc[0],smoothstep(.12,.62,t));c=mix(c,pc[2],smoothstep(.62,1.,t));}
 else if(pMode<2.5&&pMode>1.5){float t=p.z+p.y*.55;c=mix(pc[1],pc[0],smoothstep(-px,px,t-.44));c=mix(c,pc[2],smoothstep(-px,px,t-.44)-smoothstep(-px,px,t-.462));}
 else if(pMode<3.5&&pMode>2.5){c=mix(c,pc[1],drops(p,.03,.5,px));c=mix(c,pc[2],drops(p+.37,.017,.4,px));}
 else if(pMode<4.5&&pMode>3.5){float t=max(smoothstep(.5,.62,p.z*.55+(1.-p.y)*.55),smoothstep(-.16,-.3,p.z));c=mix(pc[0],pc[1],t);}
 else if(pMode<5.5&&pMode>4.5){float w=.0042;vec2 u=vec2(p.z+p.y,p.z-p.y+p.x*1.4)/w;vec2 i=floor(u);float tw=mod(i.x+i.y,4.);float f=smoothstep(3.,.5,px/w*3.);float k=tw<2.?1.65:.55;c=mix(pc[0],pc[0]*k,f);c=mix(c,pc[1],role);}
 else if(pMode<6.5&&pMode>5.5){float n=pn(p*vec3(13.,17.,8.)+pn(p*22.)*2.2),m=pn(p*vec3(26.,30.,13.)+9.);c=mix(pc[0],pc[1],smoothstep(.42,.56,n));c=mix(c,pc[2],smoothstep(.66,.72,m)*.92);c*=.86+.3*pn(p*vec3(60.,140.,40.));}
 else if(pMode<7.5&&pMode>6.5){float t=p.z+p.y*.55;c=pc[0];for(int i=0;i<3;i++){float a=.5+float(i)*.032;float b=smoothstep(-px,px,t-a)-smoothstep(-px,px,t-a-.02+float(i)*.005);c=mix(c,i==1?pc[2]:pc[1],b);}c=mix(c,pc[1],role*.999);}
 else if(pMode<8.5&&pMode>7.5){c=mix(c,pc[1],drops(p,.009,.55,px));c=mix(c,pc[2],drops(p+.2,.007,.3,px));}
 else if(pMode>8.5&&pMode<9.5){float t=clamp((p.y-.3)/.52+(pn(p*9.)-.5)*.16,0.,1.);c=mix(pc[1],pc[0],smoothstep(.1,.6,t));c=mix(c,pc[2],smoothstep(.62,1.,t));}
 else if(pMode>9.5&&pMode<10.5){ // hard-edged masked blocks, each one leaning the other way
  float a=p.z+p.y*.5,b=p.z-p.y*.35;c=pc[0];c=mix(c,pc[1],smoothstep(-px,px,a-.36));c=mix(c,pc[2],smoothstep(-px,px,a-.36)-smoothstep(-px,px,a-.385));c=mix(c,pc[2],smoothstep(-px,px,b-.17)*(1.-smoothstep(-px,px,b-.25)));c=mix(c,pc[1],smoothstep(-px,px,-.24-p.z));c=mix(c,pc[2],smoothstep(-px,px,-.24-p.z)-smoothstep(-px,px,-.265-p.z));}
 else if(pMode>10.5&&pMode<11.5){ // airbrushed panels with fine gold lines at each end and a soft second color in the middle
  float a=p.z*.72+p.y*.69,n=pn(p*vec3(9.,11.,11.));c=mix(pc[0],pc[2],smoothstep(.1,.0,abs(a-.42))*(.55+.45*n));c=mix(c,pc[2],smoothstep(.09,.0,abs(p.z+.3))*.7);
  float l=0.;for(int i=0;i<4;i++){float k=i<2?.31:.53;float s=(i==0||i==2)?0.:.009;l=max(l,1.-smoothstep(.0011,.0011+px,abs(a-k-s)));}c=mix(c,pc[1],l);c=mix(c,pc[1],role);}
 else if(pMode>11.5&&pMode<12.5){float t=p.z-.3-(p.y-.76)*.12;c=mix(c,pc[1],smoothstep(-px,px,t));} // the front end in a second color
 else if(pMode>12.5&&pMode<13.5&&role>.5){ // torn strips over bare carbon
  float a=(p.z*.8+p.y*1.05)*13.,i=floor(a),f=fract(a),w=.09+.02*h31(vec3(i,3.,1.)),q=(p.z-p.y)*3.+h31(vec3(i,1.,2.))*6.,e=px*13.;c=pc[1]*(.8+.5*pn(p*vec3(90.,120.,90.)));
  float on=smoothstep(-e,e,f-.2-.3*fract(q))*(1.-smoothstep(-e,e,f-.62));c=mix(c,mod(i,2.)<.5?pc[2]:pc[0],on*step(.3,h31(vec3(i,7.,4.))));c=mix(c,pc[0],smoothstep(-px,px,p.z+(p.y-.77)*.4-.245));}
 else if(pMode>19.5){float t=p.y-.395-p.z*.1,k=step(p.z,.4);c=mix(pc[0],pc[1],k*(1.-smoothstep(-px,px,t)));float b=(1.-smoothstep(-px,px,abs(t)-.0115))+(1.-smoothstep(-px,px,abs(t-.05)-.0115));c=mix(c,pc[2],k*clamp(b,0.,1.));} // the lower half pulled up like a sock, two stripes at the top
 else if(pMode>18.5){c=mix(c,pc[2],smoothstep(-px,px,p.y-.675-p.z*.2)*smoothstep(-px,px,p.z+.02));} // the top tube in its own color
 else if(pMode>17.5){float s=smoothstep(-px,px,-.075-p.z+(p.y-.76)*.5)*smoothstep(-px,px,p.y-.52-(p.z+.1)*.25);c=mix(c,pc[2],smoothstep(-px,px,p.y-.735-p.z*.13)*(1.-smoothstep(-px,px,p.z-.27+(p.y-.8))));c=mix(c,pc[1],s);} // back corner in one color, top tube in another
 else if(pMode>16.5){float t=p.y-.59;c=mix(pc[1],pc[0],smoothstep(-px,px,t));c=mix(c,pc[2],smoothstep(-px,px,t)*(1.-smoothstep(-px,px,t-.07-(p.z-.3)*.25))*step(.1,p.z)*(1.-step(.41,p.z)));} // dipped
 else if(pMode>15.5){float a=(p.z+p.y)*.7;c=mix(c,pc[2],smoothstep(-px,px,-.06-p.z)*smoothstep(-px,px,p.y-.655-(p.z+.15)*.3));c=mix(c,pc[2],smoothstep(-px,px,a-.6)*(1.-smoothstep(-px,px,a-.665))*step(p.y,.73)*step(.1,p.z)*(1.-step(.4,p.z)));} // seat corner and one band on the down tube
 else if(pMode>14.5){float t=p.z*.75+p.y*.8+(pn(p*14.)-.5)*.05;c=mix(pc[1]*.55,pc[1],smoothstep(.28,.45,t));c=mix(c,vec3(.36,.2,.62),smoothstep(.5,.6,t));c=mix(c,pc[2],smoothstep(.62,.7,t));c=mix(c,pc[0],smoothstep(.76,.86,t));} // dusk over the mountains, bottom to top
 else if(pMode>13.5){ // plaid patches, like a good shirt
  float z=p.z,y=p.y,m=0.,a=y-z*.12;m=max(m,step(.16,z)*smoothstep(-px,px,a-.555)*(1.-smoothstep(-px,px,a-.675)));m=max(m,step(.6,y)*smoothstep(-px,px,z-.02+y*.0)*(1.-smoothstep(-px,px,z-.115)));m=max(m,smoothstep(-px,px,-.095-z)*(1.-smoothstep(-px,px,-.215-z))*step(.4,y)*step(y,.56));
  vec2 u=vec2(z*.86+y*.5,y*.86-z*.5)*62.;vec2 b=abs(fract(u)-.5);float k=.62+.24*step(b.x,.22)+.24*step(b.y,.22);vec3 g=pc[2]*k;g=mix(g,vec3(1.),.35*(step(abs(b.x-.36),.035)+step(abs(b.y-.36),.035)));c=mix(c,mix(g,pc[2],smoothstep(.004,.012,px)),m);}
 return c;}
`;
// road dirt, thickest low down and behind the wheels. d: 0 clean to 1 filthy
const MUD=`
float mudAt(vec3 p,float d){if(d<.01)return 0.;float n=pn(p*vec3(19.,15.,13.))*.62+pn(p*vec3(71.,64.,58.))*.38,lo=smoothstep(.95,.2,p.y)*.55+smoothstep(.1,.0,abs(p.z+.12))*.12;return smoothstep(1.02,1.42,n+lo+d*.56)*(.55+.45*d);}
`,MUDLIT=`vec3 mudLit(vec3 l,vec3 n){
#if NUM_DIR_LIGHTS > 0
l+=directionalLights[0].color*max(dot(n,directionalLights[0].direction),0.);
#endif
return vec3(.17,.12,.078)*(l*.32+.04);}
`;
// 0 by day, 1 at night. Neon paint is the only one that uses it
export const NIGHT={value:0};
export function paintMat(P){const f=FIN[P.f||'gloss'],m=new THREE.MeshPhysicalMaterial({color:'#ffffff',metalness:f[0],roughness:f[1],clearcoat:f[2],clearcoatRoughness:f[3],envMapIntensity:1.7});m.userData.dirt=0;
 const col=h=>new THREE.Color(h),c=[P[0],P[1],P.c||P[1]].map(col),s=(P.sh||[P[0],P[1],P[0]]).map(col);
 m.onBeforeCompile=function(x){Object.assign(x.uniforms,{pDirt:this.dirtU??={value:this.userData.dirt||0},pNight:NIGHT,pCr:{value:P.cr?1:0},pTi:{value:P.f==='rawti'?1:0},pGlow:{value:P.f==='neon'?1:0},pc:{value:c},ps:{value:s},pMode:{value:SCH[P.s||'solid']},pGlit:{value:P.g??f[4]},pShift:{value:f[5]},pMetal:{value:f[0]},pRough:{value:f[1]}});
  x.vertexShader='attribute float role;varying vec3 vOp;varying float vRole;\n'+x.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOp=position;vRole=role;');
  x.fragmentShader=x.fragmentShader.replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(mix(metalness,1.,pCr*step(.5,vRole)),0.,pTi*step(.5,vRole));').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(roughness,.08,pCr*step(.5,vRole)),.74,pTi*step(.5,vRole))+pTi*(1.-step(.5,vRole))*(.16*(h31(floor(vOp*vec3(1400.,1400.,90.)))-.5));').replace('#include <clearcoat_pars_fragment>','#include <clearcoat_pars_fragment>\n'+GL+'uniform float pDirt;\n'+MUD+MUDLIT).replace('#include <clearcoat_normal_fragment_begin>',`
 vec3 pV=normalize(vViewPosition);float px=length(fwidth(vOp))*.6+.00008,nv=saturate(dot(normal,pV));vec3 glitz=vec3(0.);
 diffuseColor.rgb=paintAt(vOp,vRole,px);
 if(pShift>.01){float t=1.-nv;t=clamp(t*1.25+(normal.y*.5)*.22,0.,1.);vec3 sh=t<.45?mix(ps[0],ps[1],smoothstep(.05,.45,t)):mix(ps[1],ps[2],smoothstep(.45,.88,t));diffuseColor.rgb=mix(diffuseColor.rgb,sh,pShift*(1.-vRole*.0));}
 if(pGlit>.01){ // flakes: the cells grow with distance so they always cover about two pixels
  float cs=.0009*exp2(max(0.,ceil(log2(px*1.7/.0009))));vec3 cq=vOp/cs,cl=floor(cq),r=h33(cl)-.5;vec3 fn=normalize(normal+r*(.5+.4*pGlit));
  float near=smoothstep(.012,.002,cs),dot_=smoothstep(.62,.3,length(fract(cq)-.5-r*.3));
  #if NUM_DIR_LIGHTS > 0
  vec3 H=normalize(pV+directionalLights[0].direction);float sp=pow(saturate(dot(fn,H)),110.)*smoothstep(-.1,.35,dot(normal,directionalLights[0].direction));glitz+=directionalLights[0].color*sp*(.4+.5*near);
  #endif
  vec3 q=reflect(-pV,fn);float sk=step(.955,h31(cl+7.))*pow(saturate(q.y*.5+.5),5.);glitz+=vec3(.9)*sk*near;glitz*=dot_;
  glitz*=mix(vec3(1.),diffuseColor.rgb*3.+.2,.55)*pGlit*.5;normal=normalize(mix(normal,fn,.16*pGlit*near));}
#include <clearcoat_normal_fragment_begin>`).replace('#include <opaque_fragment>','{float mu=mudAt(vOp,pDirt);outgoingLight=mix(outgoingLight,mudLit(irradiance,normal)*(.8+.5*pn(vOp*90.)),mu);glitz*=1.-mu;}\noutgoingLight+=glitz+diffuseColor.rgb*pGlow*(.22+.75*pNight);\n#include <opaque_fragment>');};
 m.customProgramCacheKey=()=>'bikepaint';return m;}
// parts carry their own metal and roughness per vertex
export function partsMat(){const m=new THREE.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1,envMapIntensity:1.2});m.userData.dirt=0;m.onBeforeCompile=function(x){x.uniforms.pDirt=this.dirtU??={value:this.userData.dirt||0};x.vertexShader='attribute vec2 mr;varying vec2 vMr;varying vec3 vOp;\n'+x.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMr=mr;vOp=position;\n#ifdef USE_INSTANCING\nvOp=(instanceMatrix*vec4(position,1.)).xyz;\n#endif');x.fragmentShader='varying vec2 vMr;varying vec3 vOp;uniform float pDirt;\n'+NOISE+MUD+x.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+MUDLIT).replace('#include <metalnessmap_fragment>','float metalnessFactor=vMr.x;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vMr.y;').replace('#include <opaque_fragment>','{float mu=mudAt(vOp,pDirt);outgoingLight=mix(outgoingLight,mudLit(irradiance,normal)*(.8+.5*pn(vOp*90.)),mu*.85);}\n#include <opaque_fragment>');};m.customProgramCacheKey=()=>'bikeparts';return m;}
// The shared parts batch encodes the pitch radius after a finish code.
// Evaluate the cut edge per fragment: interpolating a silver vertex color
// across the long triangles of the spider turns the entire web grey.
export function transmissionFinish(m){
 const compile=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'bike-transmission';
 m.onBeforeCompile=function(x){
  compile.call(this,x);
  x.fragmentShader=x.fragmentShader.replace('#include <lights_physical_fragment>',`
   if(vMr.x>1.5){
    float radius=length(vOp.yz);
    float pitch=fract(vMr.x);
    float cut=smoothstep(-.0021,-.00165,radius-pitch);
    metalnessFactor=.97;
    if(vMr.x>2.5){
     // Thin oxide on polished metal: the hue shifts with viewing angle.
     float facing=abs(dot(normal,normalize(vViewPosition)));
     float film=7.4*sqrt(.45+.55*facing*facing)+pitch*9.+vOp.x*10.;
     vec3 tint=.32+.22*cos(film*vec3(4.4,5.1,6.1));
     float lip=smoothstep(-.005,-.003,radius-pitch);
     diffuseColor.rgb*=mix(tint,vec3(.82),.06+.12*lip+.36*cut);
     roughnessFactor=.15+.045*(1.-facing);
    }else{
     diffuseColor.rgb=mix(diffuseColor.rgb+vec3(.016,.018,.02),vec3(.69,.72,.74),cut);
     roughnessFactor=mix(roughnessFactor,.19,cut);
    }
   }
   #include <lights_physical_fragment>`);
 };
 return m;
}
// Display-only finishes in local coordinates. The machining and moulding
// stay attached to the wheel as it spins. Fade fine patterns below pixel size.
export function xcFinish(m,wheel){
 const compile=m.onBeforeCompile;
 m.customProgramCacheKey=()=>wheel?'xc-wheel':'xc-kit';
 m.onBeforeCompile=function(x){
  compile.call(this,x);
  if(wheel){
   // Project the radial brushing direction into view space. The highlight
   // responds to the camera without spinning like a painted stripe.
   x.vertexShader='varying vec3 vBrush;\n'+x.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvBrush=normalMatrix*vec3(0.,position.yz);');
   x.fragmentShader='varying vec3 vBrush;\n'+x.fragmentShader;
  }
  const finish=wheel?`
   float radius=length(vOp.yz);
   float band=1.-smoothstep(.00045,.0025,fwidth(radius));
   float glint=0.;
   if(radius>.29 && vMr.x<.1){
    float wall=smoothstep(.019,.029,abs(vOp.x));
    float ribs=sin(radius*6200.);
    float grain=pn(vOp*1250.);
    diffuseColor.rgb*=1.+band*(.32*(grain-.5)+wall*.085*ribs);
    roughnessFactor=mix(.69,.49,wall)+band*(grain-.5)*.15;
   }else if(radius>.071 && radius<.102 && abs(vOp.x-.042)<.0011 && vMr.x>.85){
    vec3 radial=normalize(vBrush);
    float sheen=abs(dot(radial,normalize(vec3(.47,.88,.2)+normalize(vViewPosition)*.45)));
    float brush=sin(radius*7400.)*.5+sin(radius*3100.)*.3+sin(radius*1470.)*.2;
    glint=pow(sheen,12.)*.58+pow(sheen,3.)*.16;
    diffuseColor.rgb*=.59+.26*sheen+brush*.14*band;
    roughnessFactor=.18+brush*.055*band;
   }`:`
   if(abs(vOp.x)>.255 && vOp.y>.87 && vMr.x<.05){
    vec3 p=vec3(abs(vOp.x),vOp.yz);
    vec2 yz=p.yz-vec2(.936,.455)-vec2(.083,-.139)*(p.x-.255);
    float a=atan(yz.y,yz.x)*26.;
    float f=(p.x-.255)*1650.;
    float fade=1.-smoothstep(.0007,.003,length(fwidth(vOp)));
    float knurl=smoothstep(.15,.7,abs(sin(a+f)*sin(a-f)));
    diffuseColor.rgb*=1.+fade*(knurl-.5)*.85;
    roughnessFactor+=fade*(.5-knurl)*.23;
   }`;
  x.fragmentShader=x.fragmentShader.replace('#include <normal_fragment_begin>',finish+'\n#include <normal_fragment_begin>');
  if(wheel)x.fragmentShader=x.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight+=glint*(1.-clamp(pDirt,0.,1.))*irradiance*.32;\n#include <opaque_fragment>');
 };
 return m;
}
// a flat picture of the paint for the menu
export const chip=P=>{const c=P.sh||[P[0],P.c||P[0],P[1]];return P.sh||['fade','rise','pond','sunset'].includes(P.s)?`linear-gradient(135deg,${c[0]},${c[1]} 50%,${c[2]})`:P.s==='splat'||P.s==='speck'?`radial-gradient(circle at 30% 35%,${P[1]} 14%,transparent 16%),radial-gradient(circle at 68% 62%,${P.c||P[1]} 11%,transparent 13%),radial-gradient(circle at 72% 24%,${P[1]} 8%,transparent 10%),${P[0]}`:`linear-gradient(115deg,${P[0]} 62%,${P[1]} 62%)`;};

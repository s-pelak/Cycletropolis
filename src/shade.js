// Soft shade where things meet: under eaves, around trunks, below bushes. Worked out from the depth picture at half size, then smoothed
import * as THREE from 'three';import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEP='uniform sampler2D d;uniform mat4 ip;varying vec2 v;vec3 at(vec2 u){vec4 q=ip*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.);return q.xyz/q.w;}\n';
export class Shade extends Pass{
 constructor(cam){super();this.cam=cam;const rt=()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.UnsignedByteType,depthBuffer:false});this.a=rt();this.b=rt();
  this.m=new THREE.ShaderMaterial({uniforms:{d:{value:null},ip:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},f:{value:1}},vertexShader:V,fragmentShader:DEP+`uniform vec2 px;uniform float f;
  void main(){vec2 c=(floor(v/px+.25)+.5)*px;float z=texture2D(d,c).r;if(z>=1.){gl_FragColor=vec4(1.);return;}vec3 p=at(c),r=at(c+vec2(px.x,0.))-p,l=p-at(c-vec2(px.x,0.)),t=at(c+vec2(0.,px.y))-p,b=p-at(c-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
   float R=1.1,D=-p.z,far=1.-smoothstep(45.,90.,D);if(far<=0.){gl_FragColor=vec4(1.);return;}float s=min(R*f/D,.16),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),o=0.;
   for(int i=0;i<12;i++){float k=(float(i)+j)/12.,a=(float(i)*2.4+j*6.2832);vec2 u=v+vec2(cos(a)*px.x/px.y,sin(a))*s*sqrt(k);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec3 q=at(u)-p;float L=length(q)+1e-4;o+=max(0.,dot(n,q)/L-.12-.0015*D)*(1.-smoothstep(R*.6,R*1.5,L));}
   gl_FragColor=vec4(vec3(1.-min(1.,o/12.*2.3)*far),1.);}`});
  this.k=new THREE.ShaderMaterial({uniforms:{t:{value:null},d:{value:null},ab:{value:new THREE.Vector2()},s:{value:new THREE.Vector2()}},vertexShader:V,fragmentShader:`uniform sampler2D t,d;uniform vec2 s,ab;varying vec2 v;float lin(vec2 u){return ab.x/(texture2D(d,u).r+ab.y);}void main(){float z=lin(v),inv=4./(1.-z*.05),a=texture2D(t,v).r,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 u=v+s*float(i);float k=exp(-abs(lin(u)-z)*inv);a+=texture2D(t,u).r*k;w+=k;}gl_FragColor=vec4(vec3(a/w),1.);}`});
  // the shade is warm brown, not grey
  this.c=new THREE.ShaderMaterial({uniforms:{t:{value:null}},vertexShader:V,fragmentShader:'uniform sampler2D t;varying vec2 v;void main(){float a=texture2D(t,v).r;gl_FragColor=vec4(mix(vec3(.3,.27,.29),vec3(1.),a),1.);}',blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,depthTest:false,depthWrite:false,transparent:true});this.q=new FullScreenQuad();this.needsSwap=false;}
 setSize(w,h){this.a.setSize(w>>1,h>>1);this.b.setSize(w>>1,h>>1);this.m.uniforms.px.value.set(1/w,1/h);this.w=w>>1;this.h=h>>1;}
 render(r,w,b){const q=this.q,go=(m,t)=>{q.material=m;r.setRenderTarget(t);q.render(r);},d=b.depthTexture,ac=r.autoClear;r.autoClear=false;this.m.uniforms.d.value=this.k.uniforms.d.value=d;this.m.uniforms.ip.value.copy(this.cam.projectionMatrixInverse);const pe=this.cam.projectionMatrix.elements;this.m.uniforms.f.value=pe[5]*.5;this.k.uniforms.ab.value.set(-pe[14]*.5,(pe[10]-1)*.5);go(this.m,this.a);
  const u=this.k.uniforms;u.t.value=this.a.texture;u.s.value.set(1/this.w,0);go(this.k,this.b);u.t.value=this.b.texture;u.s.value.set(0,1/this.h);go(this.k,this.a);this.c.uniforms.t.value=this.a.texture;go(this.c,b);r.autoClear=ac;}
 dispose(){this.a.dispose();this.b.dispose();this.m.dispose();this.k.dispose();this.c.dispose();this.q.dispose();}
}

// People on foot: the same jointed body the riders have, in everyday clothes, standing, walking, waving or chatting.
import * as THREE from 'three';import * as BD from './body.js';import {get as geo} from './geopool.js';import {mat} from './env.js';import {clamp,lerp} from './util.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),{sin,cos,PI,max,min,abs}=Math;
const k=(top,sleeve,leg,shoe,o)=>({top,sleeve,leg,shoe,...o});
// each entry is one neighbor
export const WHO=[
 {skin:'#e6b08a',hair:'#4a2f22',style:'short',jersey:'#4ea09a',accent:'#fff3df',pattern:'band',shorts:'#3f5f8a',wear:k('tee','short','long','#f4f1ea')},
 {skin:'#6e432c',hair:'#241a17',style:'curly',jersey:'#f4b740',accent:'#ff6f59',shorts:'#33424a',wear:k('knit','long','long','#7a4a3a'),trim2:'#8a3f2f',face:{nose:1.1,lip:1.35}},
 {skin:'#f6d2b8',hair:'#c0713a',style:'long',jersey:'#8a6ac2',accent:'#f3e6ff',pattern:'dots',shorts:'#c9b18a',wear:k('tee','short','short','#ff6f59'),face:{jaw:.93,lip:1.2},build:'slim',lips:'#c65a5f'},
 {skin:'#c98a5f',hair:'#2b1d18',style:'short',jersey:'#5a7a4a',accent:'#f4f1ea',shorts:'#4a4a55',beard:1,wear:k('open','long','long','#8a5a3a'),build:'strong'},
 {skin:'#f3cbb0',hair:'#dcd8d2',style:'short',jersey:'#6b86b8',accent:'#e9e2d2',shorts:'#8a7458',wear:k('knit','long','long','#5a4636',{plain:1}),trim2:'#4a628f',glass:'round',frame:'#3a3f45',face:{age:1,nose:1.15,jaw:1.03},tache:1},
 {skin:'#9a6240',hair:'#1e1614',style:'bun',jersey:'#ff6f59',accent:'#fff3df',shorts:'#2f5f5a',wear:k('tee','long','long','#f4f1ea'),face:{jaw:.94,lip:1.3},lips:'#a8433f',build:'slim'},
 {skin:'#e6b08a',hair:'#e0b25a',style:'short',jersey:'#e58fb1',accent:'#ffffff',pattern:'hoop',shorts:'#e9dcc0',cap:'#2f8a8a',wear:k('tee','short','short','#3a3f45'),face:{jaw:1.05}},
 {skin:'#4a2c1f',hair:'#17110f',style:'short',jersey:'#fff3df',accent:'#2f8a8a',pattern:'sash',shorts:'#5b6478',wear:k('tee','short','long','#ffffff'),face:{lip:1.35,nose:1.15,cheek:1.1},build:'strong'},
 {skin:'#f6d2b8',hair:'#e9e6e2',style:'bun',jersey:'#8db548',accent:'#fff6e5',shorts:'#6a5a8a',wear:k('knit','long','long','#b9a3c9'),trim2:'#4c7a3a',glass:'round',face:{age:1,cheek:1.12,jaw:.97},lips:'#c4585f'},
 {skin:'#c98a5f',hair:'#3a2a24',style:'long',jersey:'#2f8a8a',accent:'#f4b740',shorts:'#3a3f4a',wear:k('open','long','long','#d9a05a'),face:{jaw:.93,lip:1.2},lips:'#b04a48'},
 {skin:'#e6b08a',hair:'#8a4a2a',style:'short',jersey:'#c8443d',accent:'#25343a',pattern:'check',shorts:'#3f5f8a',beard:1,cap:'#c08a3a',wear:k('tee','long','long','#6a4a33'),build:'strong'},
 {skin:'#9a6240',hair:'#241a17',style:'curly',jersey:'#8fb7e8',accent:'#ffffff',pattern:'peaks',shorts:'#b08a66',wear:k('tee','short','short','#f4b740'),face:{nose:1.08,lip:1.2}}];
let PM;
export const CROWD=WHO.length;
export class Person{
 constructor(i=0){PM??=mat({roughness:.6});i%=WHO.length;const L={eyes:['#5a3b24','#2a1f1c','#4d8f4a','#3a2618','#3f7fb5','#2a1f1c','#6b7f4a','#241a17','#4d7fa8','#4a2f1c','#7a7f86','#3a2618'][i],fc:[3,7,4,5,2,6,1,0,1,4,5,7][i],seed:i+1,freck:i===2||i===6,build:'mid',pattern:'plain',socks:'#f4f1ea',helmet:'#fff',bare:1,...WHO[i]};this.g=new THREE.Group();const {B,sk}=BD.skeleton(this.g,1),m=this.m=new THREE.SkinnedMesh(geo('Pb'+i,'body',L,0,1),BD.bodyMat(L));m.castShadow=true;m.boundingSphere=new THREE.Sphere(V(0,.9,0),1.3);this.g.add(m);m.bind(sk,new THREE.Matrix4());this.B=B;this.J={};
  this.hd=new THREE.Mesh(geo('Ph'+i,'head',L,0,1),PM);this.hd.castShadow=true;this.g.add(this.hd);this.P={hip:V(0,.86,0),hand:[.25,.8,.05],handR:[.25,.8,.05],el:.18,elR:.18,hr:0,hz:.022,footL:V(.1,.08,0),footR:V(-.1,.08,0),tipL:0,tipR:0,loose:1,kn:.12};this.u=Math.random();this.t=Math.random()*9;this.old=L.face?.age||0;this.pose('stand',0,0);}
 // mode: walk, cheer, chat or stand. v: walking speed
 pose(mode,dt,v,look=0){const P=this.P,hL=P.hand,hR=P.handR,t=this.t+=dt,o=this.old;let el=.18,elR;P.roll=0;P.tp=.02+o*.05;P.tc=.04+o*.12;P.hr=sin(t*.7)*.04;P.hyaw=look+sin(t*.31)*.12;P.kn=.12;P.hip.set(0,.86,0);P.tipL=P.tipR=0;this.up=0;
  if(mode==='walk'){const st=.6+.32*v,A=.3*st;this.u=(this.u+v*dt/st)%1;P.tc+=.05;P.hip.y=.842+.014*cos(this.u*4*PI+.6);
   for(let si=0;si<2;si++){const s=si?-1:1,u=(this.u+(si?.5:0))%1,f=si?P.footR:P.footL;let z,y,tip;if(u<.6){const k=u/.6,h=max(0,(k-.62)/.38);z=lerp(A,-A,k)+h*.045;y=.08+h*h*.085;tip=k<.14?-.3*(1-k/.14):h*.75;}else{const k=(u-.6)/.4,e=k*k*(3-2*k);z=lerp(-A+.045,A,e);y=.08+.085*(1-k)*(1-k)+.09*sin(PI*k);tip=lerp(.75,-.3,e);}f.set(s*.085,y,z-.01);if(si)P.tipR=tip;else P.tipL=tip;}
   const w=cos(this.u*2*PI)*(.13+.035*v),hy=.79+w*w*.9;hL[0]=.232;hL[1]=hy;hL[2]=.035-w;hR[0]=.232;hR[1]=hy;hR[2]=.035+w;el=.05;}
  else if(mode==='cheer'){const a=t*7.5,j=max(0,sin(a*.8)),c=max(0,-sin(a*.8));this.up=j*.12*(1-o*.7);P.hip.y=.86-c*.07;P.tc-=.05;P.hr=-.08;P.footL.set(.12,.08+j*.02,-.01);P.footR.set(-.12,.08+j*.02,-.01);P.tipL=P.tipR=j*.5;hL[0]=.36+.07*sin(a);hL[1]=1.66+.05*sin(a*1.3);hL[2]=.12;hR[0]=.36+.07*sin(a+1.4);hR[1]=1.66+.05*cos(a*1.3);hR[2]=.12;el=1.1;}
  else{const sh=sin(t*.45)*.022;P.hip.x=sh;P.roll=-sh*.9;P.footL.set(.105,.08,.02);P.footR.set(-.105,.08,-.03);
   if(mode==='chat'){const q=sin(t*2.3),r=sin(t*1.1);hL[0]=.17;hL[1]=.96;hL[2]=.04;el=1.5;hR[0]=.2+.06*r;hR[1]=1.06+.07*q;hR[2]=.27+.04*r;elR=.5;P.hr+=.05*max(0,sin(t*1.9));}else{hL[0]=.235;hL[1]=.8;hL[2]=.03;hR[0]=.235;hR[1]=.8;hR[2]=.04+.02*sin(t*.6);}}
  const J=this.J;P.el=el;P.elR=elR??el;BD.joints(P,J);BD.setBones(this.B,J,P);this.hd.position.copy(J.hd);this.hd.rotation.set(P.hr,P.hyaw,J.roll,'YXZ');}
}

// The ride half of the intro. The real game runs underneath; each shot puts its actors and camera where the film wants them.
import '../../src/main.js';import {bump} from '../../src/jumps.js';
const F=window.FILM={},cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ez=k=>{k=cl(k);return k*k*(3-2*k);};
const GARY={fc:1,skin:'#e6b08a',hair:'#c9c4bd',style:'short',jersey:'#8db548',accent:'#e35d9a',pattern:'dots',shorts:'#5a3150',helmet:'#f4b740',bike:'#e35d9a',socks:'#fff3df',tache:1,build:'strong',own:0};
let sh,t=0,dt=1/30,cam_=null;const q={},V=()=>new RS.THREE.Vector3();
const at=(s,o=q)=>RS.path.at(s,o);
// put anything on the road: s along it, lat across it (positive is the right-hand side), y above it
const put=(g,s,lat,y=0,yaw=0,flat=0)=>{at(s);const gx=q.x-q.dz*lat,gz=q.z+q.dx*lat;g.visible=true;g.position.set(gx,(flat?RS.world.h(gx,gz):q.y)+y,gz);g.rotation.set(flat?0:-Math.atan(q.grade),Math.atan2(q.dx,q.dz)+yaw,0,'YXZ');};
const ride=(r,s,lat,v,cad,o={})=>{put(r.g,s,lat,o.y||0,o.yaw||0);r.g.rotation.x=0;r.near(true,true);if(o.moody!==undefined)r.setMood(o.moody);r.ftp=o.ftp||230;r.update(dt,v,cad,o.lean||0,o.w??200,q.grade);r.lean.rotation.x=-Math.atan(q.grade);};
// camera beside a point on the road: f forward, l across, u up; then where it looks, the same way
const look=(s,f,l,u,s2,f2,l2,u2,fov=40,roll=0)=>{at(s);const a=V().set(q.x+q.dx*f-q.dz*l,q.y+u+f*q.grade,q.z+q.dz*f+q.dx*l);at(s2);const b=V().set(q.x+q.dx*f2-q.dz*l2,q.y+u2+f2*q.grade,q.z+q.dz*f2+q.dx*l2);cam_={a,b,fov,roll};};
F.cam=c=>{if(!cam_)return;c.position.copy(cam_.a);const g=RS.world.h(c.position.x,c.position.z)+.12;if(!cam_.low&&c.position.y<g)c.position.y=g;c.up.set(0,1,0);c.lookAt(cam_.b);c.rotateZ(cam_.roll||0);c.fov=cam_.fov;c.near=.12;c.updateProjectionMatrix();};
F.pre=()=>{if(!sh)return;const s=sh.s0+sh.v*t;for(const b of RS.bots)b.r.g.visible=false;sh.act(t,s);const u=1-Math.min(1,t/9);void u;};
const egg=k=>{const g=RS.eggs.L.find(o=>o.k===k||o.k==='c-'+k).g;g.visible=true;return g;},B=()=>RS.bots.filter(b=>!b.sp);
const gary=(s,lat,v,cad,o)=>ride(RS.me,s,lat,v,cad,{moody:2,...o});
// the pack, two by two, a little uneven
const pack=(s,n,v,gap=2.1,lat=0)=>B().slice(0,n).forEach((b,i)=>ride(b.r,s-(i>>1)*gap-(i%2)*.7+Math.sin(t*.7+i)*.18,lat+(i%2?.95:-.95)+Math.sin(t*.5+i*2)*.14,v,88+i%5*3,{w:260,moody:i%3?1:0}));
F.SHOTS={
 // off the line, leading the race. It will not last
 start:{len:2,route:'front-street-crit',f:.03,v:11,time:'day',act(t,s){gary(s,.1,11,96,{w:520,ftp:230});pack(s-3.4,14,11);const k=t/this.d;look(s,mix(5.2,3.3,ez(k)),mix(1.9,1.0,k),mix(.42,.75,k),s,-1.2,-.1,1.02,mix(38,34,k));}},
 side:{len:1,route:'front-street-crit',f:.1,v:12,time:'day',act(t,s){gary(s,.1,12,102,{w:560,ftp:230});pack(s-2.6,14,12);const k=t/this.d;look(this.s0+15,0,-4.6,.6,s,-.6+k*-1.5,0,.95,34,-.03);}},
 brenda:{len:2,edge:['m2',1],f:.35,v:4.2,time:'day',act(t,s){gary(s,.55,4.2,58,{w:330,ftp:230});const r=RS.soc.brenda.r,k=t/this.d;ride(r,s-4.5+k*8.2,-1.0,8,60,{w:60});look(s,4.3,-.6,1.15,s,mix(-1,-.2,k),-.35,1.12,mix(36,40,k));}},
 cows:{len:2,edge:['p2b',1],f:.3,v:7,time:'day',act(t,s){gary(s,.6,7,80,{w:300,ftp:230});const k=t/this.d,g=egg('cows');g.visible=true;g.children.forEach((m,i)=>{const a=s-7+k*9+[3.6,3.2,.4,0,-3][i],h=Math.max(0,Math.sin(t*10+i*1.7));put(m,a,[-1.3,-2.9,-1.35,-3,-2.1][i],h*.24);m.rotation.x-=h*.1;});look(s,7.2,-.2,1.3,s,-1,-1.1,1.0,mix(40,36,k));}},
 dale:{len:2,world:'cloud',edge:null,route:0,f:.2,v:6.1,time:'day',act(t,s){gary(s,.9,6.1,70,{w:310,ftp:230});const k=t/this.d,D=RS.folk.dale;put(D.r.g,s-5+k*8.5,-1.75);D.r.update(dt,7);look(s,6.8,2.4,1.1,s,-.5,-.6,1.5,44);}},
 // the smallest rider in the game takes the biggest line
 maverick:{len:2,world:'trail',fid:'session',v:2.3,time:'day',init(){const e=RS.M.EDGES.filter(e=>e.zones?.length).sort((a,b)=>b.len-a.len)[this.pick||0],z=e.zones[0];RS.setPath(new RS.Path([[e.id,1]],false),z.j[0]+.5);this.s0=z.j[0]+.5;this.j=z.j[0];this.lip=z.j[0]+5.2;},act(t,s){const k=t/this.d,g=egg('maverick'),a=g.children[0];
   gary(s,-.1,2.3,0,{w:0,y:bump(RS.me.p.edge,s,0),moody:1});const T0=.25,u=cl((k-T0)/.52),ms=k<T0?this.lip-(T0-k)*this.d*4:this.lip+u*7.6+Math.max(0,k-T0-.52)*this.d*4,h=bump(RS.me.p.edge,ms,2.1),air=u>0&&u<1;
   put(g,ms,2.1,air?mix(1.35,.7,u)+1.25*4*u*(1-u):h);a.rotation.set(air?-ez(u)*Math.PI*2:0,0,0);const r=ez(u)*Math.PI*2;a.position.set(0,air?.75-.75*Math.cos(r):0,air?.75*Math.sin(r):0);g.children.forEach(o=>{if(o.isSprite)o.visible=false;});
   look(this.lip+6.2,0,mix(-2.6,-2.2,k),1.25,mix(this.lip-2,this.lip+2.2,k),0,1.1,mix(1.3,2.0,ez(k*1.8)),62);}},
 unicycle:{len:1,world:'trail',edge:null,route:0,f:.3,v:4,time:'day',act(t,s){gary(s,.75,4,55,{w:330});const k=t/this.d,g=egg('unicycle');uni(g,s-1.5+k*3,-.75,5,t);look(s,4.6,-.1,1.35,s,0,-.1,1.55,44);}},
 pigeon:{len:1,edge:['fb',1],f:.4,v:1.6,time:'day',act(t,s){gary(s,1.6,1.6,30,{w:120});const k=t/this.d,g=egg('pigeon');put(g,s+.2+k*1.9,3.0,.05);g.scale.setScalar(1.5);g.rotation.z=Math.sin(t*14)*.06;look(s,4.2,3.7,.5,s,0,2.3,.82,40);}},
 serpent:{len:1,edge:['l8',1],f:.4,v:8,time:'day',init(){let b=1e9;for(const p of RS.eggs.ser)for(let q0=60;q0<RS.path.total-60;q0+=8){at(q0);const d=Math.hypot(p.x-q.x,p.z-q.z);if(d<b){b=d;this.p=p;this.s0=q0-8;this.l=(p.x-q.x)*-q.dz+(p.z-q.z)*q.dx;}}RS.me.s=this.s0;},act(t,s){const k=t/this.d,g=egg('serpent'),sd=Math.sign(this.l),P=this.p;gary(s,sd*.4,8,84,{w:260});
   g.position.set(P.x,mix(-8,.2,ez(k*1.6)),P.z);g.rotation.y=Math.atan2(q.x-P.x,q.z-P.z)+.35*(1-k);g.children.forEach((m,i)=>{if(i)m.position.y=-.9+Math.sin(k*4-i*1.1)*.7;});look(this.s0+9,0,-sd*13,2.2,this.s0+9,0,this.l,3.1,24);}},
 trio:{len:1,edge:['b0',1],f:.4,v:9,time:'day',act(t,s){gary(s,.9,9,76,{w:300});const k=t/this.d;RS.soc.trio.forEach((b,i)=>ride(b.r,s-5.5+k*13-i*2.6,-.9,14,100+i*3,{w:300}));look(s,5.8,-2.3,.55,s,.2,-.1,1.05,40,.02);}},
 // the line, at last. Everybody else is home. The snail is not
 finish:{len:2,route:'front-street-crit',v:4.4,time:'golden',init(){this.line=41.4;this.s0=this.line-4.4*this.d*.8;},act(t,s){const k=t/this.d;gary(s,-.75,4.4,96,{w:900,ftp:230});const g=egg('snail').children[0],e=ez(k*1.05);put(g,this.line+mix(-6.4,this.v*this.d*.2+.9,k),1.25,Math.abs(Math.sin(t*26))*.05);g.scale.set(.95,.95,.95*1.12);g.rotation.x-=.1;look(this.line+mix(6.4,5.6,k),0,mix(-.6,.5,k),mix(.5,.62,k),this.line-3,0,.3,mix(2.0,1.35,e),50);}}};
const uni=(g,s,lat,v,t)=>{put(g,s,lat);g.scale.setScalar(1);const [wh,bd]=g.children,f=v*t/.38;wh.rotation.x=f;bd.rotation.set(.06,Math.sin(f)*.08,Math.sin(t*1.7)*.06);const c=bd.children;[1,2].forEach((n,i)=>c[n].rotation.x=-.35-.35*Math.sin(f+i*Math.PI));[3,4].forEach((n,i)=>c[n].rotation.x=.25*Math.sin(t*6+i*Math.PI));const n=5;c.slice(5,17).forEach((m,i)=>{m.visible=i<n;const u=(t*.62+i/n)%1,sd=i%2?1:-1;m.position.set(mix(-.3,.3,u)*sd,1.62+(.9+n*.09)*4*u*(1-u),.42);});g.children.forEach(o=>{if(o.isSprite)o.visible=false;});};
F.open=async(name,over={})=>{const R=RS;sh=null;cam_=null;const S=Object.assign(F.SHOTS[name],over);S.d=S.len*240/112;t=0;
 let sd=7;Math.random=()=>(sd=(sd*16807)%2147483647)/2147483647;R.hold(true);if(R.M.W!==(S.world||'hub'))await R.travel(S.world||'hub');R.env.set(S.time);R.night();R.setDemo(true);
 const M=R.M;let e=S.edge;R.pick(typeof S.route==='string'?S.route:M.ROUTES[S.route||0].id,S.time);R.startRide();if(e){R.setPath(new R.Path([e],false),M.EMAP[e[0]].len*S.f);}else R.me.s=R.path.total*S.f;S.s0=S.at??R.me.s;S.init?.();
 R.me.setLook({...R.me.look,...GARY,fit:{},fid:S.fid||'ytho',pt:0,wid:S.fid?'manager':'foursure',dirt:0});R.me.moods();R.eggs.update=()=>{};R.bots.forEach(b=>{b.off=1;b.r.g.visible=false;});R.soc.tick=()=>{};R.folk.tick=()=>{};R.eggs.g?.children.forEach(c=>c.visible=false);
 for(const id of['hud','menu','home','fade','trk'])document.getElementById(id)?.style.setProperty('display','none','important');R.S.drizzle=true;R.PH.v=S.v;R.me.s=S.s0;R.snap();for(let i=0;i<12;i++){R.PH.v=S.v;R.me.s=S.s0;R.tickOnly(.1);}sh=S;return{d:S.d,s0:S.s0,total:R.path.total,edge:R.me.p.edge.id,name:R.me.p.edge.name};};
// one finished frame at time tt, as a JPEG
F.frame=(tt,step)=>{t=tt;dt=step||1/30;const S=sh;RS.PH.v=S.v;RS.me.s=S.s0+S.v*Math.max(0,tt-dt);F.pre();RS.draw(dt);return RS.renderer.domElement.toDataURL('image/jpeg',.95);};

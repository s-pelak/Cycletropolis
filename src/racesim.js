// The race itself: who is where, who attacks, who cracks. No screen or browser code, so test/race.mjs can run a whole season in seconds.
// The bunch follows a pacemaker nobody sees. It rides a normal bike with your weight at the plan's share of your FTP, sheltered, so
// sitting in the bunch costs you just what the plan says, on any road. Everyone in it pays for their own place in the wind.
import {step} from './sim.js';import {clamp,lerp} from './util.js';
const G=9.8067,RHO=1.2;
export const T={wp:75,row:2.5,shelter:.2,gap:20,sprint:240,lapSprint:150,log:20,late:.86};
// what it takes to hold a speed and gain a (m/s²)
const need=(v,a,g,crr,b,dr)=>((b.m+1.2)*a+b.m*G*(Math.sin(Math.atan(g))+crr)+.5*RHO*b.cda*(1-dr)*v*v)*v/.976;
// the same shelter the ride screen gives: strongest just behind a wheel, gone at 9 m
export const shelter=gap=>gap>1.2&&gap<9?.28*(1-(gap-1.2)/8):0;
// The shape of the workout for the race card: how long it should take and the plan's share of your FTP through it
export function shapeOf({race,course,ftp,ref},n=60){const D=lengthOf(race,course.total),solo=race.kind==='tt'||race.kind==='handicap',p=race.plan,b={v:0,...ref,crr:.004},L=course.total,f=[];let x=0,t=0,sg=0,sf=0,k=-1;
 const planAt=i=>{const g=course.g[i];return g>.03?p.climb:g<-.025?p.desc:g<-.01?(p.desc+p.base)/2:course.l[i]&&p.loose||p.base;};
 while(x<D&&t<2e4){const i=course.i(x),lap=x/L|0,u=x/L-lap;let w=planAt(i);if(p.roll&&t<p.roll)w=Math.min(w,lerp(.6,w,t/p.roll));if(x/D>.8)w+=(p.end||0)*(x/D-.8)/.2;for(const [j,s] of (p.surges||[]).entries())if(u>s.at&&lap*10+j>k&&t>(p.roll||0)){k=lap*10+j;sg=s.s;sf=s.f;}if((sg-=.5)>0)w=Math.max(w,sf);
  if((race.kind==='devil'&&lap>=2||race.kind==='points'&&lap%2)&&L-x%L<T.lapSprint)w=1.4;if(!solo&&D-x<T.sprint)w=1.8;b.crr=course.c[i];step(b,ftp*w,course.g[i],.5,{draft:solo?0:T.shelter});x+=b.v*.5;t+=.5;f.push(w);}
 const o=[];for(let i=0;i<n;i++){const g=f.slice(Math.floor(i*f.length/n),Math.max(Math.floor(i*f.length/n)+1,Math.floor((i+1)*f.length/n)));o.push(Math.max(...g)>1.2?Math.max(...g):g.reduce((a,c)=>a+c,0)/g.length);}return{t,f:o};}
// A course is a table along the loop, so the race never has to ask the map. at(s) gives {grade,surf,narrow}
export function courseOf(total,at,crrOf,st=5){const n=Math.ceil(total/st),g=[],c=[],l=[],w=[];for(let i=0;i<n;i++){const q=at(i*st);g.push(q.grade);c.push(crrOf(q.surf));l.push(q.loose?1:0);w.push(q.narrow?1:0);}
 const sm=g.map((_,i)=>{let a=0;for(let k=-3;k<=3;k++)a+=g[(i+k+n)%n];return a/7;});return{total,i:x=>((Math.floor(x/st)%n)+n)%n,g:sm,c,l,w};}
export const lengthOf=(r,total)=>r.km?r.km*1000:r.laps*total;
export class Race{
 // ref: {m,cda} of the normal bike. hard: how strong the field is, 1 is your equal
 constructor({race,course,ftp,ref,hard=1,rnd=Math.random,names=[]}){Object.assign(this,{race,c:course,ftp,ref,hard,R:rnd});const n=race.n-1,k=race.kind;this.D=lengthOf(race,course.total);this.wet=0;this.slope=0;this.t=0;this.ev=[];this.place=0;this.over=false;this.solo=k==='tt'||k==='handicap';this.lap=0;this.outs=0;
  this.me={me:1,name:'You',x:0,v:0,P:0,pts:0,log:[0],mode:'me',n:0,t0:0};this.riders=[this.me];
  // strength runs evenly from clearly weaker to a little stronger, then the names are shuffled over it
  const nm=[...names];for(let i=nm.length-1;i>0;i--){const j=rnd()*(i+1)|0;[nm[i],nm[j]]=[nm[j],nm[i]];}
  for(let i=0;i<n;i++){const u=i/(n-1),cp=ftp*hard*lerp(.88,1.1,u)*(1+(rnd()-.5)*.045),r={id:i,name:nm[i]||`Rider ${i+1}`,cp,wp:T.wp*ftp*hard*(.9+rnd()*.3),spr:ftp*hard*lerp(1.6,2.6,rnd()),x:0,v:0,P:0,pts:0,log:[0],mode:'bunch',n:0,t0:0,fx:.4+rnd()*.6,ph:rnd()*9};r.w=r.wp;this.riders.push(r);}
  this.ai=this.riders.slice(1);
  if(this.solo)this.stagger();else{const o=this.ai.map(r=>r).sort(()=>rnd()-.5);o.forEach((r,i)=>{r.x=-1-(i>>1)*2-(i%2)*.4;r.lane=i%2;});this.main=this.group(o,0,0);}}
 group(o,x,v){return{o,x,v,ghost:{v,m:this.ref.m,cda:this.ref.cda,crr:.004},rot:18,sg:null,adj:0};}
 // time trials and handicaps: everyone alone. Those who started before you are ridden forward to where they are when your clock starts
 stagger(){const tt=this.race.kind==='tt';for(const r of this.ai){r.mode='solo';r.pw=r.cp/(this.ftp*this.hard)*(tt?.98:.985);}
  if(tt){const o=[...this.ai].sort((a,b)=>a.cp-b.cp),k=Math.round(o.length*.6);o.forEach((r,i)=>{r.t0=(i-k+(i>=k?1:0))*T.gap;});}
  else{const t=q=>this.predict(q),me=t(1.012);for(const r of this.ai)r.t0=clamp((me-t(r.pw*this.hard))*.9+(this.R()-.5)*24,-420,300);}
  const s=Math.min(0,...this.ai.map(r=>r.t0));this.t=s;while(this.t<-.05)this.move(.2,true);this.t=0;this.ev=[];}
 // seconds to ride the whole thing alone at a share of FTP
 predict(f){const b={v:0,m:this.ref.m,cda:this.ref.cda,crr:.004};let x=0,t=0;while(x<this.D&&t<2e4){const i=this.c.i(x);b.crr=this.c.c[i];step(b,this.ftp*this.plan(i)*f,this.c.g[i],.5);x+=b.v*.5;t+=.5;}return t;}
 // the plan's share of FTP for this bit of road, before surges
 plan(i){const p=this.race.plan,g=this.c.g[i];return g>.03?p.climb:g<-.025?p.desc:g<-.01?(p.desc+p.base)/2:this.c.l[i]&&p.loose||p.base;}
 say(k,o={}){this.ev.push({k,t:this.t,...o});}
 // one step. m: {x,v,P} for you. Returns what happened since the last call
 tick(dt,m){Object.assign(this.me,m);this._tblT=-1e9;const h=dt/Math.ceil(dt/.13);for(let t=0;t<dt-1e-6;t+=h)this.move(h);const e=this.ev;this.ev=[];return e;}
 move(dt,early){this.t+=dt;this._tblT=-1e9;const M=this.main;if(M){this.pace(M,dt);if(this.brk)this.pace(this.brk,dt);this.tactics(dt);}
  for(const r of this.ai)if(r.mode!=='out')this.ride(r,dt);
  const L=this.c.total;for(const r of this.riders){if(r.me&&early||r.mode==='out')continue;const t=this.t-r.t0;while(r.log.length*T.log<=r.x)r.log.push(t);
   if(!r.fin&&r.x>=this.D){r.fin=t-(r.x-this.D)/Math.max(1,r.v);r.n++;this.arrive(r);}else if(!r.fin&&r.x>=(r.n+1)*L){r.n++;this.line(r);}}}
 // crossing the line with laps still to go
 line(r){const k=this.race.kind,X=this.cross??={},o=X[r.n]??=[];o.push(r);if(r.me)this.say('lap',{n:r.n,left:this.race.laps?this.race.laps-r.n:0});
  if(k==='points'&&r.n%2===0){const p=[6,5,4,3,2,1][o.length-1]||0;if(p){r.pts+=p;if(r.me)this.say('points',{p,at:o.length});}}
  if(k==='devil'){const on=this.riders.filter(q=>q.mode!=='out');if(r.n>=3&&o.length>=on.length-1&&on.length>2){const z=on.find(q=>q.n<r.n);if(z)this.out(z);}}
  if(r.mode==='sprint'&&!this.solo){r.mode='bunch';r.g=this.main;this.regroup??=this.t+3;}}
 out(z){this._tblT=-1e9;z.rank=this.riders.filter(q=>q.mode!=='out').length;z.mode='out';z.end=this.t;this.outs++;for(const g of[this.main,this.brk])if(g)g.o=g.o.filter(q=>q!==z);this.say('out',{who:z.name,me:!!z.me,left:z.rank-1});if(z.me)this.over=true;}
 arrive(r){this._tblT=-1e9;if(this.race.kind==='points'){const o=(this.cross??={}).end??=[];o.push(r);r.pts+=[12,10,8,6,4,2][o.length-1]||0;}if(!r.me){r.mode='done';for(const g of[this.main,this.brk])if(g)g.o=g.o.filter(q=>q!==r);}if(r.me)this.over=true;}
 // the pacemaker of a group
 pace(g,dt){const p=this.race.plan,i=this.c.i(g.x),left=this.D-g.x,u=g.x/this.D;let f=this.plan(i);
  if(p.roll&&this.t<p.roll)f=Math.min(f,lerp(.6,f,this.t/p.roll));
  if(u>.8)f+=(p.end||0)*(u-.8)/.2;f+=g.adj;if(left<1000)f=Math.max(f,this.c.g[i]<-.02?.75:lerp(1,1.14,1-left/1000)); // the run-in
  if(g.sg){g.sg.s-=dt;f=g.sg.ease?Math.min(f,g.sg.f):Math.max(f,g.sg.f);if(g.sg.s<=0)g.sg=null;}
  f*=1+.02*Math.sin(this.t*.09);g.f=f;const b=g.ghost;b.crr=this.c.c[i]+this.wet;b.v=g.v;step(b,this.ftp*this.hard*f,this.c.g[i]+this.slope,dt,{draft:T.shelter});
  if(g.o.length||left>0){g.v=b.v;g.x+=g.v*dt;}
  if((g.rot-=dt)<0&&g.o.length>2&&!g.sg){g.rot=16+this.R()*14;g.o.push(...g.o.splice(0,2));} // the front two swing off
 }
 tactics(dt){const M=this.main,p=this.race.plan,L=this.c.total,k=this.race.kind,lap=Math.floor(M.x/L),q=M.x-lap*L,left=this.D-M.x;
  if(!M.o.length&&!this.brk)return;
  // surges come at the same places every lap, give or take
  if(lap!==this.lap||!this.todo){this.lap=lap;this.todo=(p.surges||[]).filter(s=>lap>=(s.from||0)).map(s=>({...s,x:(s.at+(this.R()-.5)*.05)*L,s:s.s*(.9+this.R()*.2),f:s.f*(.97+this.R()*.06)}));}
  for(const s of this.todo)if(!s.on&&q>s.x){s.on=1;if(this.t>(p.roll||0)&&left>600&&!M.sg){M.sg={s:s.s,f:s.f};this.say('surge',{s:Math.round(s.s),f:s.f});}}
  const late=!['crit','devil','points','handicap'].includes(k),B=p.break&&!this.went?p.break:late&&(this.went||0)<2&&!this.brk?{at:.87,n:1+(this.R()*2|0),s:45,f:1.17,late:1}:null;if(B&&!this.brk&&M.x>this.D*B.at&&left>700&&!M.sg&&this.c.g[this.c.i(M.x)]>-.01){this.went=B.late?2:1;const o=M.o.filter(r=>r.w>r.wp*.5).sort((a,b)=>b.cp-a.cp).slice(0,B.n+2).sort(()=>this.R()-.5).slice(0,B.n);if(o.length){M.o=M.o.filter(r=>!o.includes(r));this.brk=this.group(o,M.x+1,M.v+.3);this.brk.sg={s:B.s,f:B.f};this.brk.adj=B.late?.01+this.R()*.05:.02;this.brk.late=B.late;for(const r of o)r.g=this.brk;this.say('attack',{n:o.length,who:o.map(r=>r.name)});}}
  let adj=0;if(this.brk){const g=this.brk,gap=(g.x-M.x)/Math.max(3,M.v),rem=left/Math.max(3,M.v);adj=g.late?clamp((gap-3)*.012,0,.07):clamp((gap-Math.max(0,rem-600)*.03)*.012,-.03,.13);g.age=(g.age||0)+dt;if(M.x>g.x-3&&g.age>50||!g.o.length){if(g.o.length)this.say('caught',{who:g.o.map(r=>r.name)});for(const r of g.o){r.g=M;M.o.push(r);}this.brk=null;}}
  // you, off the front
  const a=this.me.x-M.x;if(a>14&&!this.brk&&this.t>(p.roll||0)){this.away=(this.away||0)+dt;if(this.away>8){adj=Math.max(adj,.05);if(!this.told){this.told=1;this.say('clear');}}}else if(a<6){if(this.told)this.say('reeled');this.away=0;this.told=0;}
  if(a>5&&left<1100)adj=Math.max(adj,.12);
  M.adj+=(adj-M.adj)*Math.min(1,dt/(left<1100?2:6));
  // the last kilometer: the fast finishers move up
  if(left<900&&!this.train){this.train=1;const v=new Map(M.o.map(r=>[r,r.spr*(.8+this.R()*.4)]));M.o.sort((a,b)=>v.get(b)-v.get(a));}
  // sprints: at the finish, and at the line in elimination and points races
  const lapEnd=L-q,mid=(k==='devil'&&lap>=2||k==='points'&&lap%2===1)&&left>L*.5;
  if(mid&&lapEnd<T.lapSprint+60&&this.sp!==lap){this.sp=lap;this.say('sprint',{m:lapEnd,lap:1});const o=[...M.o];for(const r of o){r.mode='sprint';r.go=lerp(60,130,this.R());r.end_=(lap+1)*L;r.k=k==='devil'?.03+this.R()*.3:this.R()<.6?0:.05+this.R()*.42;}}
  if(this.regroup&&this.t>this.regroup&&!M.o.some(r=>r.mode==='sprint')){this.regroup=0;const xs=M.o.map(r=>r.x).sort((a,b)=>b-a);if(xs.length){M.o.sort((a,b)=>b.x-a.x);M.x=xs[Math.min(xs.length-1,2)]+1;M.v=M.o[Math.min(2,M.o.length-1)].v;M.sg={s:28,f:.62,ease:1};}}
  for(const g of[M,this.brk])if(g&&!g.fin&&this.D-g.x<(this.c.g[this.c.i(this.D-60)]>.04||k==='xc'?130:T.sprint)+40){g.fin=1;if(g===M||!this.saidF){this.saidF=1;this.say('sprint',{m:this.D-g.x});}for(const r of g.o){r.mode='sprint';r.go=k==='xc'||k==='climb'?lerp(80,130,this.R()):lerp(130,T.sprint,this.R());r.end_=this.D;r.k=.5+this.R()*.42;}}}
 // one other rider
 ride(r,dt){const c=this.c,i=c.i(r.x),g=c.g[i]+this.slope,b=this.ref,crr=c.c[i]+this.wet,F=this.ftp*this.hard;if(this.t<r.t0){r.x=0;return;}const ghost=r.b??={v:0,m:b.m,cda:b.cda,crr};ghost.v=r.v;ghost.crr=crr;let P=0,dr=0,brake=0;
  const cr=r.cp,top=r.w>0?Math.max(cr*1.5,F*1.45):cr*.97;
  if(r.mode==='bunch'){const G_=r.g||this.main,k=G_.o.indexOf(r),nar=c.w[i],row=nar?k:k>>1;r.lane=k%2;r.row=row;dr=row>0?T.shelter+.03:0;const sx=G_.x-row*(nar?2.2:T.row)-(nar?0:(k%2)*.7),e=sx-r.x,vw=Math.max(0,G_.v+clamp(e*.35,-2,2.5)),a=clamp((vw-r.v)/.9,-1.6,1.3);
   P=need(Math.max(r.v,1.2),a,g,crr,b,dr);if(P<0){brake=clamp(-P/Math.max(2,r.v)/b.m,0,1.6);P=0;}P=Math.min(P,top);
   if(r.w<=0||e>26){r.mode='solo';r.weak=1;r.g=null;G_.o=G_.o.filter(q=>q!==r);r.off=this.t;this.say('dropped',{who:r.name});}}
  else if(r.mode==='sprint'){const d=r.end_-r.x,on=d<r.go;dr=this.wheel(r);if(on){r.st=(r.st||0)+dt;P=lerp(F*1.05,r.spr,r.k*(.55+.45*clamp(r.w/r.wp*1.4,0,1)))*(1-.012*r.st);}else{r.st=0;P=F*(r.end_===this.D?1.2:.98);}if(r.w<=0)P=Math.min(P,cr*1.05);}
  else if(r.mode==='solo'){dr=this.race.kind==='tt'?0:this.wheel(r);if(r.pw){const q=this.plan(i);P=F*r.pw*q*(1+.03*Math.sin(this.t*.05+r.ph))*(r.x>this.D-400?1.12:1);}
   else{P=cr*(r.w<r.wp*.3?T.late:.95)*(g<-.025?.5:1);const M=this.main;if(M&&M.o.length&&Math.abs(M.x-r.x-8)<12&&r.w>r.wp*.45&&!M.fin&&!(M.o.some(q=>q.mode==='sprint'))){r.mode='bunch';r.g=M;M.o.push(r);}}}
  else if(r.mode==='done')P=F*.4;
  step(ghost,P,g,dt,{draft:dr,brake});r.v=ghost.v;r.x+=r.v*dt;r.P=P;r.dr=dr;r.w=P>cr?r.w-(P-cr)*dt:Math.min(r.wp,r.w+(cr-P)*dt*(r.wp-r.w)/r.wp);}
 wheel(r){let d=9;for(const q of this.riders)if(q!==r&&q.mode!=='out'){const g=q.x-r.x;if(g>1.2&&g<d)d=g;}return shelter(d);}
 /* ---- reading the race ---- */
 // when a rider passed a point, on their own clock
 at(r,x){const q=x/T.log,i=Math.floor(q),a=r.log[i];if(a===undefined)return r.fin??this.t-r.t0;const b=r.log[i+1];if(b!==undefined)return lerp(a,b,q-i);const now=r.fin??this.t-r.t0,o=r.x-i*T.log;return o>0?lerp(a,now,Math.min(1,(x-i*T.log)/o)):a;}
 // seconds behind you, negative when ahead: by the clock over the same piece of road
 gap(r){if(r.me)return 0;const m=this.me,h=this.race.kind==='tt'?0:r.t0-m.t0;if(r.fin!==undefined&&m.fin!==undefined)return r.fin-m.fin+h;const x=Math.max(0,Math.min(r.x,m.x,this.D));return this.at(r,x)-this.at(m,x)+h;}
 table(){if(this._tblT===this.t)return this._tbl;const k=this.race.kind,on=this.riders.filter(r=>r.mode!=='out'),off=this.riders.filter(r=>r.mode==='out').sort((a,b)=>a.rank-b.rank);const far=(a,b)=>(a.fin!==undefined?a.fin+a.t0:1e9)-(b.fin!==undefined?b.fin+b.t0:1e9)||b.x-a.x;
  on.sort(k==='tt'?(a,b)=>this.gap(a)-this.gap(b)||b.x-a.x:k==='points'?(a,b)=>b.pts-a.pts||far(a,b):far);this._tblT=this.t;return this._tbl=[...on,...off];}
 get rank(){return this.table().indexOf(this.me)+1;}
 // the riders you can see an advantage in: yours, and the groups on the road
 groups(){const o=[];for(const r of this.riders.filter(r=>r.mode!=='out'&&this.t>=r.t0).sort((a,b)=>b.x-a.x)){const l=o.at(-1);if(l&&l.at(-1).x-r.x<12)l.push(r);else o.push([r]);}return o;}
 // you are done: ride the others home and give the full result
 result(){const m=this.me;if(m.mode!=='out'&&m.fin===undefined)return null;let q=0;while(this.ai.some(r=>r.mode!=='out'&&r.fin===undefined)&&q<900&&!(m.mode==='out')){this.move(.25,true);q+=.25;}
  if(m.mode==='out'){m.fin=undefined;this._tblT=-1e9;}const L=this.table(),tm=r=>r.fin===undefined?null:this.race.kind==='tt'?r.fin:r.fin+r.t0;const w=tm(L[0]);return L.map((r,i)=>({place:i+1,name:r.name,me:!!r.me,t:tm(r),gap:tm(r)!==null&&w!==null?tm(r)-w:null,pts:r.pts,out:r.mode==='out'}));}
}

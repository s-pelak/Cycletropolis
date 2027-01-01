// Rides every race many times with pretend riders of different strength and checks that the field is hard but beatable.
// node test/race.mjs [seasons] [race id]
import assert from 'node:assert';import {spawn} from 'node:child_process';import os from 'node:os';import * as M from '../src/map.js';import '../src/cloudmap.js';import '../src/trailmap.js';
import {Path,step} from '../src/sim.js';import * as B from '../src/bikes.js';import * as GA from '../src/garage.js';import {loose} from '../src/surf.js';import {rng} from '../src/util.js';
import {RACES,KINDS,prize,nextGrit,GRIT} from '../src/races.js';import {Race,courseOf,shelter,shapeOf,T} from '../src/racesim.js';import {award,tally} from '../src/medals.js';
const N=Number(process.argv[2]??6),only=process.argv[3],KG=75,FTP=200,REF={road:'spectre',gravel:'gist',mtb:'xc'};
if(!Number.isSafeInteger(N)||N<1){
 console.error('Usage: node test/race.mjs [positive whole number of seasons] [race id]');
 process.exit(1);
}
if(only!==undefined&&!RACES.some(r=>r.id===only)){
 console.error(`Unknown race ID: ${only}`);
 process.exit(1);
}
let built='';const pct=x=>(100*x).toFixed(0)+'%';
function setup(r,ftp=FTP,kg=KG){if(built!==r.w){M.useWorld(r.w);M.buildRoads();built=r.w;}const rt=M.ROUTES.find(q=>q.id===r.route);assert(rt,`${r.id}: no route ${r.route} in ${r.w}`);const p=new Path(rt.legs,true),f=Object.keys(GA.FRAMES).find(k=>GA.FRAMES[k].t===r.bike&&!GA.FRAMES[k].egg),b=GA.build(f),at=s=>{const q=p.at(s,{});return{grade:q.grade,surf:q.edge.surf,loose:loose(q.edge.surf)||q.edge.surf==='cobble',narrow:(q.edge.hw||9)<1.5};};
 return{course:courseOf(p.total,at,s=>B.crrOf(b,s)),ref:{m:B.massOf(b,kg),cda:B.cdaOf(b,kg)}};}
// whoever is up the road must show as ahead on the clock, and whoever is behind as behind
function gaps(q){if(q.race.kind==='tt'||q.me.fin!==undefined)return;for(const r of q.ai)if(r.mode!=='out'&&r.fin===undefined&&q.t>=r.t0&&Math.abs(r.x-q.me.x)>8){const g=q.gap(r);assert(r.x>q.me.x?g<=.3:g>=-.3,`${q.race.id} at ${q.t.toFixed(0)} s: ${r.name} is ${(r.x-q.me.x).toFixed(0)} m up but the gap says ${g.toFixed(1)} s`);}}
// a pretend rider. cp: what they can hold, as a share of the FTP the game was told. kick: their sprint. They sit on wheels and spend their matches like a person would
function ride(r,S,seed,{cp=1,kick=2,cap=1.7,lazy=0,human=0},hard=GRIT.start){const R=rng(seed),q=new Race({race:r,course:S.course,ftp:FTP,ref:S.ref,hard,rnd:R}),me={v:0,...S.ref,crr:.004};let x=0,w=T.wp*FTP,P=0,t=0;const W=[],ev=[];const dt=.25,CP=cp*FTP;let e4=0,roll=0,drop=0;
 while(!q.over&&t<9000){if(t%50===0&&t>100)gaps(q);const i=S.course.i(x),g=S.course.g[i],left=q.D-x,M=q.brk?.late&&cp>=1&&!human&&q.brk.x-x<45&&w>25*FTP?q.brk:q.main;me.crr=S.course.c[i];let want;const lap=S.course.total,toLap=lap-x%lap;
  if(q.solo||!M||!M.o.length||M.x-x>60||lazy){want=lazy?lazy*FTP:CP*(q.solo?(r.kind==='tt'?1.03:1.0)*(g>.03?1.05:g<-.025?.8:1):g<-.025?.6:.97);}
  else{const e=M.x-(human?7+3*Math.sin(t/17+seed):3.2)-x,a=Math.max(-1,Math.min(1,(M.v+Math.max(-1.5,Math.min(2,e*.3))-me.v)/1.2));const dr=q.wheel(q.me);want=Math.max(0,((me.m+1.2)*a+me.m*9.81*(g+me.crr)+.6*me.cda*(1-dr)*me.v**2)*me.v/.976);if(me.v<2)want=Math.max(want,FTP);want=Math.min(want,FTP*cap*cp);}
  if(!lazy){if(left<200)want=kick*FTP*cp*(.55+.45*Math.min(1,w/(T.wp*FTP)*1.4));else if(human&&left<270&&!q.solo&&!['xc','climb'].includes(r.kind))want=Math.max(want,CP*1.25);else if(left<700&&!q.solo&&!human)want=Math.max(want,CP*1.05);else if((r.kind==='devil'||r.kind==='points'&&Math.floor(x/lap)%2===1)&&toLap<(r.kind==='devil'||human?190:110)&&(lap,Math.floor(x/lap)>=(r.kind==='devil'?2:1)))want=(toLap<120?1.6:1.3)*FTP*cp;}
  if(w<=0)want=Math.min(want,CP*.93);P+=(want-P)*Math.min(1,dt/(human?2.2:.6));step(me,P,g,dt,{draft:r.kind==='tt'?0:q.wheel(q.me)});x+=me.v*dt;t+=dt;w=P>CP?w-(P-CP)*dt:Math.min(T.wp*FTP,w+(CP-P)*dt*(1-w/(T.wp*FTP)));W.push(P/FTP);roll+=(P/FTP-roll)*dt/30;e4+=roll**4*dt;ev.push(...q.tick(dt,{x,v:me.v,P}));if(process.env.TRACE&&q.D-x<450&&t%2===0){const L=q.riders.filter(z=>z.mode!=='out').sort((a,b)=>b.x-a.x).slice(0,5);console.log((q.D-x).toFixed(0),(me.v*3.6).toFixed(0),(P/FTP).toFixed(2),'M',(M?.x-x).toFixed(0),L.map(z=>`${z.me?'ME':z.id}:${(z.x-x).toFixed(1)}/${(z.P/FTP).toFixed(2)}/${z.mode[0]}/${(z.w/z.wp||0).toFixed(1)}`).join(' '));}}
 const res=q.result();if(!res)throw Error(`${r.id} not finished after ${t}s: x ${x.toFixed(0)} of ${q.D} v ${me.v} P ${P} w ${w} main ${q.main?.x} ${q.main?.v} ${q.main?.o.length}`);return{place:res.find(z=>z.me).place,res,t,np:(e4/t)**.25,av:W.reduce((a,b)=>a+b)/W.length,over:W.filter(v=>v>1.05).length*dt,ev,q,W};}
if(!only){// the pieces
 assert.equal(new Set(RACES.map(r=>r.id)).size,RACES.length);assert(RACES.every(r=>KINDS[r.kind]));assert(prize(1)===250&&prize(1)>prize(2)&&prize(2)>prize(3)&&prize(3)>prize(9)&&prize(40)===prize(10));assert(prize(1,1)<prize(1,2));assert(shelter(0)===0&&shelter(10)===0&&shelter(2)>.2);
 const a={};assert(award(a,'race','x',3).first);assert(award(a,'race','x',1).better);assert(!award(a,'race','x',2).better);assert.deepEqual(tally(a),[1,1,1]);assert.equal(a['race:x'].m,1);let g=GRIT.start;for(let i=0;i<50;i++)g=nextGrit(g,1,16);assert(g<=GRIT.max);}
let bad=0;const fail=m=>{bad=1;console.log('FAIL',m);};
// every race in a process of its own, a few at a time
if(!only){
 const todo=[...RACES].sort((a,b)=>(b.km||b.laps*3)-(a.km||a.laps*3)).map(r=>r.id),out={};
 await Promise.all(Array.from({length:Math.min(8,os.cpus().length)},async()=>{
  while(todo.length){
   const id=todo.shift();
   out[id]='';
   const c=spawn(process.execPath,[process.argv[1],N,id,'q']);
   for(const s of[c.stdout,c.stderr])s.on('data',d=>out[id]+=d);
   c.on('error',e=>{out[id]+=`FAIL ${id}: ${e.message}\n`;});
   const {code,signal}=await new Promise(resolve=>c.on('close',(code,signal)=>resolve({code,signal})));
   if(code!==0)bad=1;
   if(signal)out[id]+=`FAIL ${id}: simulation stopped by ${signal}\n`;
  }
 }));
 for(const r of RACES)console.log(out[r.id].trimEnd());
}
else for(const r of RACES){if(r.id!==only)continue;const S=setup(r),run=(o,n=N)=>Array.from({length:Math.ceil(n)},(_,i)=>ride(r,S,100+i*7,o)),few=(o,n)=>run(o,n),good=run({}),human=run({human:1}),keen=few({cp:1.06,kick:2.2,human:1},N/2),soft=few({cp:.9,kick:1.7,human:1},N/2),lazy=few({lazy:.65},1);const av=(a,f)=>a.reduce((x,y)=>x+f(y),0)/a.length,pl=a=>a.map(x=>x.place).join(',');
 console.log(`${r.name} (${KINDS[r.kind].n}), ${(good[0].q.D/1000).toFixed(1)} km, ${(av(good,x=>x.t)/60).toFixed(0)} min\n   perfect: ${pl(good)} | human: ${pl(human)} |  weighted ${pct(av(good,x=>x.np))} average ${pct(av(good,x=>x.av))}, over FTP ${(av(good,x=>x.over)/60).toFixed(1)} min | +6%: ${pl(keen)} | -10%: ${pl(soft)} | easy: ${pl(lazy)} | of ${r.n}`);
 // the same rider, eight races in a row, with the field learning from each result
 const yr=[];{let g=GRIT.start;for(let i=0;i<8;i++){const z=ride(r,S,900+i*13,{human:1},g);yr.push(z.place);g=nextGrit(g,z.place,r.n,z.dropped);}console.log(`   eight in a row: ${yr.join(',')}, field ends at ${g.toFixed(2)}`);}
 const mean=a=>av(a,x=>x.place),chk=(v,m)=>v||fail(`${r.id}: ${m}`);chk(Math.min(mean(good),mean(human))<=4.5,'a well ridden race at your FTP should be near the podium');chk(mean(human)<=r.n*.8,'too hard for a normal day');chk(lazy[0].place>r.n*.75,'easy pedaling should not do well');chk(mean(soft)>mean(good),'being weaker should cost places');chk(Math.min(...yr)<=5,'the field never comes down to your level');
 const np=av(good,x=>x.np),mn=av(good,x=>x.t)/60;chk(np>.72&&np<1.06,`not the right effort: ${pct(np)}`);const sh=shapeOf({race:r,...S,ftp:FTP});chk(Math.abs(sh.t/60-mn)<mn*.15,`the card says ${(sh.t/60).toFixed(0)} min`);chk(mn>18&&mn<65,`takes ${mn.toFixed(0)} min`);chk(good.every(g=>g.res.length===r.n&&g.res.every(z=>z.out||z.t>0)),'everyone gets a result');
 if(!process.argv[4]){const e=good[0].ev;console.log(e.map(x=>`${Math.round(x.t)}s ${x.k} ${x.who||x.n||x.s||''}`).join('\n'));console.log(good[0].res.map(z=>`${z.place} ${z.me?'YOU':z.name} ${z.t?.toFixed(1)} ${z.pts}`).join('\n'));}
 }
process.exitCode=bad;

// riding positions in the game: runs the demo at set powers on set roads. node test/riders.mjs
import {chromium} from 'playwright-core';const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:960,height:600}});let bad=0;p.on('pageerror',e=>{bad++;console.log(e.stack.slice(0,500));});await p.goto(`file://${process.cwd()}/dist/GrandCyclismo.html?q=medium`);await p.waitForFunction('window.GC',null,{timeout:50000});
await p.evaluate(()=>{GC.hold(true);GC.pick('front-street-crit');GC.setDemo(true);GC.startRide();});
const show=async n=>{await p.evaluate(()=>GC.frame(performance.now()));await p.screenshot({path:`shots/${n}.png`});};
// direct calls to the rider's own rules: [name, seconds, speed, cadence, power, grade, draft, expected position]
const T=[['steady',8,9,88,180,0,0,null],['climb',3,4,75,230,.065,0,'climb'],['stand',3,4,70,260,.07,0,'stand'],['sit',9,4,70,260,.07,0,'climb'],['sprint',4,13,105,700,0,0,'sprint'],['draft',5,10,88,160,0,.2,'draft'],['tuck',6,15,0,0,-.06,0,'tuck'],['steady2',8,9,88,180,0,0,null]];
const out=await p.evaluate(T=>T.map(([n,s,v,c,P,g,d,w])=>{const m=GC.me;for(let i=0;i<s*30;i++)m.update(1/30,v,c,0,P,g,d);const W=m.W,top=Object.entries(W).sort((a,b)=>b[1]-a[1])[0];const nan=[...m.bm.skeleton.bones].some(b=>!isFinite(b.position.x+b.quaternion.w));return[n,w,top[0],+top[1].toFixed(2),nan,w?+W[w].toFixed(2):0,+W.stand.toFixed(2)];}),T);
for(const[n,w,k,x,nan,g,st] of out){const ok=!nan&&(w?g>.6&&(w!=='climb'||st<.2):x<.15);if(!ok)bad++;console.log(ok?'ok  ':'FAIL',n,k,x,nan?'NaN':'');}

await p.evaluate(()=>{GC.me.update=(u=>function(dt,v,c,l){return u.call(this,dt,13,105,l,800,0,0);})(GC.me.update);for(let i=0;i<40;i++)GC.tickOnly(.05);});await show('rd2');
console.log(bad?'riders FAILED':'riders ok');await b.close();process.exit(bad?1:0);

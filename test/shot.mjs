import {chromium} from 'playwright-core';import fs from 'node:fs';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('console',m=>['error','warning'].includes(m.type())&&!/ReadPixels/.test(m.text())&&console.log(m.type(),m.text().slice(0,600)));p.on('pageerror',e=>console.log('PAGEERR',e.stack.slice(0,600)));
fs.mkdirSync('shots',{recursive:true});const t=Date.now();await p.goto(`file://${process.cwd()}/dist/GrandCyclismo.html?q=`+(process.argv[2]||'medium'));await p.waitForFunction('window.GC',null,{timeout:240000});console.log('boot',Date.now()-t);
await p.evaluate(()=>{GC.hold(true);});
const shots=JSON.parse(process.argv[3]||'[["menu"]]');
for(const [name,route,frac,cam,time] of shots){ if(name==='face'){await p.evaluate(()=>{GC.go('rider');GC.face=1;for(let i=0;i<2;i++)GC.frame(performance.now());});setTimeout(()=>p.evaluate(()=>GC.face=0),1500);}else if(name==='rider'){await p.evaluate(()=>{GC.go('rider');for(let i=0;i<3;i++)GC.frame(performance.now());});}else if(!route){await p.evaluate(()=>{for(let i=0;i<3;i++)GC.frame(performance.now());});}
 else await p.evaluate(([route,frac,cam,time])=>{if(GC.ride){GC.ride.t=0;GC.endRide();}GC.go('ride');if(time)GC.env.set(time);document.querySelector(`[data-r=${route}]`).click();GC.setDemo(true);GC.startRide();GC.me.s=GC.path.total*frac;GC.ride.lapS=0;GC.bots.forEach((b,i)=>{b.s=GC.me.s+(i-4)*11;});GC.setCam(cam||0);GC.PH.v=8;GC.snap();let t=performance.now();for(let i=0;i<14;i++){GC.tickOnly?GC.tickOnly(.1):GC.frame(t+=90);}GC.frame(t+90);},[route,frac,cam,time]);
 if(route)await p.evaluate(()=>{document.querySelector('#ban').style.display='none';});
 if(process.env.PERF)console.log(name,await p.evaluate(()=>{const R=GC.renderer;R.info.autoReset=false;R.info.reset();GC.frame(performance.now());const r={...R.info.render};R.info.autoReset=true;const t=performance.now();for(let i=0;i<120;i++)GC.tickOnly(.016);return JSON.stringify({calls:r.calls,tris:r.triangles,cpuMsPerFrame:+((performance.now()-t)/120).toFixed(2)});}));
 await p.waitForTimeout(150);await p.screenshot({path:`shots/${name}.png`,timeout:120000});await p.evaluate(()=>{GC.face=0;});0;}
await b.close();

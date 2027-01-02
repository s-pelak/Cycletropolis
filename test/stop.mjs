// rides past every shop in the valley, stops at one, and carries on: node test/stop.mjs [picture folder]
import {chromium} from 'playwright-core';
const out=process.argv[2],b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1280,height:720}});let bad=0;const ok=(v,t)=>{if(!v){bad++;console.log('NOT OK',t);}};p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,600));});
await p.goto(`file://${process.cwd()}/dist/GrandCyclismo.html?q=low`);await p.waitForFunction('window.GC?.home',null,{timeout:90000});await p.mouse.click(5,300);
await p.evaluate(()=>{GC.hold(true);GC.setDemo(true);GC.startRide();window.shot=()=>GC.frame(performance.now());
 window.near=k=>{const c=GC.world.cafes[k],e=GC.M.EMAP[c.id];const at=d=>d>0?c.s:e.len-c.s,d=at(1)>at(-1)?1:-1;GC.setPath(new GC.Path([[c.id,d]],false),Math.max(5,at(d)-70));GC.PH.v=8;};
 window.run=n=>{for(let i=0;i<n;i++)GC.tickOnly(.1);};window.on=()=>document.querySelector('#stop').classList.contains('on')?document.querySelector('#stop b').textContent:null;});
for(const k of await p.evaluate(()=>Object.keys(GC.world.cafes))){const n=await p.evaluate(k=>{near(k);run(3);return on();},k);ok(n,k+' offers a stop');console.log(k,n);}
await p.evaluate(()=>{near('moss');run(3);shot();});if(out){await p.waitForTimeout(500);await p.screenshot({path:out+'/stop1.png'});}
await p.keyboard.press('Enter');await p.waitForTimeout(100);let i=await p.evaluate(()=>{if(!GC.ride.stop){return null;}run(40);const t=GC.ride.t;run(20);return{t:GC.ride.t-t,v:GC.PH.v,kit:document.querySelector('.stop .kt').textContent};});
if(!i){await p.keyboard.press('Enter');i=await p.evaluate(()=>{run(40);const t=GC.ride.t;run(20);return{t:GC.ride.t-t,v:GC.PH.v,kit:document.querySelector('.stop .kt').textContent};});}
console.log(i);ok(i.t===0&&i.v===0,'the clock and the bike stop');await p.evaluate(async()=>{shot();for(let i=0;i<10;i++){GC.tickOnly(.05);await new Promise(r=>setTimeout(r,60));}});
const song=await p.evaluate(()=>GC.audio.song);console.log('song',song);ok(song==='shop','shop music');
const j=await p.evaluate(()=>{const b=GC.audio.buf.shop,q=GC.audio.src.q,sr=b.sampleRate,d=b.getChannelData(0),i=Math.round(q.loopStart*sr),n=Math.round((q.loopEnd-q.loopStart)*sr);let e=0;for(let k=-400;k<400;k++)e=Math.max(e,Math.abs(d[i+k]-d[i+n+k]));return e;});console.log('join differs by',j.toFixed(3));ok(j<.12,'the music joins up');
if(out){await p.waitForTimeout(500);await p.screenshot({path:out+'/stop2.png'});}
await p.click('.stop [data-wear]');await p.keyboard.press('Escape');const r=await p.evaluate(()=>{const s=GC.me.s;run(80);return{stop:GC.ride.stop,gone:GC.me.s-s,again:on(),modal:!!document.querySelector('.modal'),hud:!document.querySelector('#hud').classList.contains('hide')};});console.log(r);ok(!r.stop&&r.gone>5&&!r.modal&&r.hud,'the ride carries on');ok(r.again!==i.name,'no second offer');
await b.close();console.log(bad?'stop: '+bad+' wrong':'stop ok');process.exit(bad?1:0);

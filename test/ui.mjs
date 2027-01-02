// Clicks through the whole game in a real browser: menus, every ride mode, segments, junctions and ways out
import {own} from './own.mjs';
import {chromium} from 'playwright-core';import assert from 'node:assert';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:900}});await own(p);let errs=0;p.on('pageerror',e=>{errs++;console.log('ERR',e.stack.slice(0,500));});p.on('console',m=>['error','warning'].includes(m.type())&&!/ReadPixels/.test(m.text())&&console.log(m.type(),m.text().slice(0,300)));
await p.goto(`file://${process.cwd()}/dist/GrandCyclismo.html?q=low`);await p.waitForFunction('window.GC',null,{timeout:60000});await p.evaluate(()=>GC.hold(true));
const shot=async n=>{await p.evaluate(()=>{for(let i=0;i<30;i++)GC.home.tick(.1);for(let i=0;i<3;i++)GC.tickOnly(.05);GC.frame(performance.now());});await p.screenshot({path:`shots/ui-${n}.png`});};
await shot('ride');for(const t of['home','ride','roam','cave','rider','cafe','log','set']){await p.evaluate(t=>t==='home'?GC.goHome():GC.go(t),t);await shot(t);}
await p.evaluate(()=>{GC.go('cafe');document.querySelector('[data-shop=petal]').click();document.querySelector('[data-cafe=petal]').click();});await shot('cafestart');
await p.evaluate(()=>{document.querySelector('[data-do=demo]').click();});const run=s=>p.evaluate(s=>{for(let i=0;i<s*10;i++)GC.tickOnly(.1);},s);await run(40);await shot('free');
await p.keyboard.press('w');await run(1);await p.keyboard.press('g');await p.keyboard.press('g');await run(30);await shot('panels');
await p.keyboard.press('b');await shot('bail');await p.evaluate(()=>document.querySelector('.way').click());await run(5);await shot('bailed');
await p.evaluate(()=>{GC.ride.t=0;GC.endRide();GC.pickAt('front-street-crit',['h6',1],100);GC.setDemo(true);GC.startRide();});
console.log(errs,'page errors');await b.close();

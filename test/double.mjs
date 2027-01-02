// one press moves one place, whatever sends it
import {chromium} from 'playwright-core';import assert from 'node:assert';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>{console.log('PAGEERR',e.stack);process.exitCode=1;});
await p.goto(`file://${process.cwd()}/dist/GrandCyclismo.html?q=low`);await p.waitForFunction('window.GC',null,{timeout:60000});await p.evaluate(()=>{GC.hold(true);GC.pick('up-then-down-then-lunch');GC.setDemo?.(true);GC.startRide();GC.tickOnly(.1);});
const cur=()=>p.evaluate(()=>{const e=document.activeElement;return e?.dataset?.a||e?.tagName;});
const step=async(f)=>{const o=[await cur()];for(let i=0;i<7;i++){await p.evaluate(f);await p.waitForTimeout(260);o.push(await cur());}return o;};
await p.evaluate(()=>GC.pads.fn('left','up'));await p.waitForTimeout(400);
console.log('order',await p.evaluate(()=>[...document.querySelectorAll('#ctl .win button:not(.hide)')].map(b=>b.dataset.a).join()));
console.log('pad right',(await step(()=>GC.pads.fn('left','rt'))).join());
console.log('pad shift',(await step(()=>GC.pads.fn('right','shift'))).join());
const o=[];for(let i=0;i<6;i++){await p.keyboard.press('ArrowRight');await p.waitForTimeout(260);o.push(await cur());}console.log('key right',o.join());
await b.close();

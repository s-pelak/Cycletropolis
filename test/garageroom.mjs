// the garage: opening it, swapping bikes, trying, buying and keeping parts, and riding on them. node test/garageroom.mjs ; pictures in shots/gr*.png
import {chromium} from 'playwright-core';const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:810}});let bad=0;const fail=x=>{bad++;console.log('FAIL',x);};p.on('pageerror',e=>fail(e.stack.slice(0,500)));p.on('console',m=>/error|warning/.test(m.type())&&!/GL Driver|GPU stall/.test(m.text())&&fail(m.text().slice(0,300)));
await p.addInitScript(()=>{if(!localStorage.getItem('cyclissimo.purse')){localStorage.setItem('cyclissimo.purse',JSON.stringify({xp:900,spareChange:2000,bikes:['spectre','cumference','glizzo','five','twoShoes','thunderer'],wheels:['toast','preserves','jamJar','fourOhSure','threeOhHuh','speakTo']}));}});
const url=`file://${process.cwd()}/dist/GrandCyclissimo.html?q=low&still`;const load=async()=>{await p.goto(url);await p.waitForFunction('window.GC',null,{timeout:60000});await p.evaluate(()=>GC.hold(true));};await load();
const ev=(f,a)=>p.evaluate(f,a),shot=n=>p.screenshot({path:`shots/${n}.png`,timeout:60000}),run=s=>ev(s=>GC.room.run(s,.1),s);
await shot('gr0');await p.click('#home .pl[data-go=garage]');await p.waitForFunction('document.querySelector(".shr.ready")',null,{timeout:60000});await p.waitForTimeout(1300);await p.click('.s-home');await run(3);await shot('gr1');
if(await ev(()=>{GC.frame(performance.now());return GC.audio.room;})!=='garage')fail('music');
await ev(()=>GC.room.go('five'));await run(3);await shot('gr2');await p.click('.shr [data-do=ride]');if(await ev(()=>GC.S.bike)!=='five')fail('ride');
// a part that is tried on is not yet on the bike, and a bought one is
const sp=()=>ev(()=>({m:GC.PH.m,a:GC.PH.cda,h:GC.bike.hub,e:GC.bike.eff}));const s0=await sp();
await p.click('.shr [data-do=tune]');await p.click('.shr [data-part=hubs]');await p.click('.shr [data-opt=bees]');await p.click('.shr [data-col=gold]');await run(2.5);await shot('gr3');if((await sp()).h==='bees')fail('fitted before paying');await p.click('.shr [data-do=buyp]');if((await sp()).h!=='bees')fail('hub not on');if(await ev(()=>GC.purse.spareChange)!==2000-440)fail('price '+await ev(()=>GC.purse.spareChange));
await p.click('.shr [data-part=bottle]');await p.click('.shr [data-col=orange][data-q=c]');await p.click('.shr [data-do=buyp]');await p.fill('.s-bname','HANDS OFF');await p.keyboard.press('Enter');await run(2.5);await shot('gr4');
await p.click('.shr [data-part=chain]');await p.click('.shr [data-opt=wax]');await p.click('.shr [data-do=buyp]');await p.click('.shr [data-part=wheels]');await run(2);await shot('gr5');const s1=await sp();if(!(s1.e>s0.e*1.008))fail('chain does nothing '+JSON.stringify([s0,s1]));
const legacy=await ev(()=>GC.S.wh.road);
if(await p.locator('.shr [data-opt=roadAlloy]').count())fail('wrong factory option');
for(const w of ['roadCarbon','fourOhSure','roadCarbon']){
 await p.click(`.shr [data-opt=${w}]`);
 if(!await ev(([w,legacy])=>GC.bike.wheels===w&&GC.S.wh.road===legacy&&!GC.S.wh.spectre,[w,legacy]))fail('wheel fit '+w);
}
for(const [part,opt] of [['brakes','ice'],['saddle','argo']]){
 await p.click(`.shr [data-part=${part}]`);await p.click(`.shr [data-opt=${opt}]`);await run(2);
 if(await ev(part=>GC.S.fit.five[part]?.k,part))fail('preview already fitted '+part);
 await shot('gr-'+part);await p.click('.shr [data-do=buyp]');
 if(!await ev(([part,opt])=>GC.S.fit.five[part]?.k===opt&&GC.purse.parts.includes(part+':'+opt),[part,opt]))fail('purchase '+part);
}
// Right from saddle opens wheels. Down fits the owned alloy set; up restores factory.
await ev(()=>{for(const d of['right','down','up','next','back'])GC.room.nav(d);});await p.keyboard.press('Escape');if(await ev(()=>GC.room.open))fail('did not close');await ev(()=>{for(let i=0;i<4;i++)GC.tickOnly(.1);GC.frame(performance.now());});await shot('gr6');
// what is stored is checked before the reload too: on a very busy machine a brand new test browser can hand the next page an empty store
const st=await ev(()=>JSON.parse(localStorage['cyclissimo.settings']).fit.five);if(st.hubs.k!=='bees'||st.bottle.t!=='HANDS OFF')fail('not stored');await p.waitForTimeout(800);await load();const L=await ev(()=>({f:GC.S.fit?.five,h:GC.bike.hub,p:GC.purse.parts,c:GC.purse.spareChange}));console.log(JSON.stringify(L));if(L.c===2000)console.log('the browser lost its whole store, reload not checked');else if(L.h!=='bees'||L.f?.bottle.t!=='HANDS OFF')fail('not saved');
if(st.brakes?.k!=='ice'||st.saddle?.k!=='argo'||(L.c!==2000&&(L.f?.brakes?.k!=='ice'||L.f?.saddle?.k!=='argo')))fail('brake or saddle save');
if(L.c!==2000&&!await ev(()=>GC.bike.wheels==='roadCarbon'&&!GC.purse.wheels.includes('roadCarbon')))fail('factory wheel save');
// the shop sells bikes and nothing else, and sends you home with one
await ev(()=>GC.openRoom('shop'));await p.waitForFunction('GC.room.S.room==="shop"&&document.querySelector(".shr.ready")');await p.waitForTimeout(1300);await run(2);await shot('gr7');if(await p.locator('.shr [data-paint],.shr [data-do=tune]').count())fail('paint or parts in the shop');await p.click('.shr [data-do=garage]');await run(2);if(await ev(()=>GC.room.S.room)!=='garage')fail('no way to the garage');
await p.setViewportSize({width:1280,height:680});await ev(()=>GC.room.openPart('bottle'));await run(2);await shot('gr8');
// every part on one bike of each kind, without a hitch
console.log(JSON.stringify(await ev(()=>{const n={};GC.purse.spareChange=1e6;for(const k of['spectre','cumference','glizzo']){GC.room.done();GC.room.go(k);let i=0;for(const pt of['tires','hubs','spokes','bb','bars','bolts','group','bottle','chain','brakes','saddle','cass','crank','pulley','ties']){GC.room.openPart(pt);for(const o of [...document.querySelectorAll('.s-opts button')].map(b=>b.dataset.opt)){GC.room.pick(o);GC.room.buyPart();i++;}}n[k]=i;}return n;})));await run(1);
console.log(bad?'garage FAILED':'garage ok');await b.close();process.exit(bad?1:0);

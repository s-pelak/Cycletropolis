// the map and its panels: every place opens and comes back, by mouse, keys and controller, and each way of starting a ride starts the right one. node test/menu.mjs
import {own} from './own.mjs';
import {chromium} from 'playwright-core';const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1440,height:810}});await own(p);let bad=0;const fail=x=>{bad++;console.log('FAIL',x);};p.on('pageerror',e=>fail(e.stack.slice(0,500)));p.on('console',m=>/error|warning/.test(m.type())&&!/GL Driver|GPU stall/.test(m.text())&&fail(m.text().slice(0,300)));
await p.goto(`file://${process.cwd()}/dist/GrandCyclissimo.html?q=low&still`);await p.waitForFunction('window.GC',null,{timeout:60000});await p.evaluate(()=>GC.hold(true));
const ev=(f,a)=>p.evaluate(f,a),tab=()=>ev(()=>GC.tab),is=async(n,a,w)=>{if(a!==w)fail(`${n}: ${a}, not ${w}`);},wait=n=>ev(n=>{for(let i=0;i<n;i++)GC.home.tick(.1);},n);await wait(3);
await is('first screen',await tab(),'home');
await is('controller hints on the map',await p.locator('#home>.menu-controls').isVisible(),true);
for(const [id,t] of[['routes','ride'],['roam','roam'],['cave','cave'],['cafe','cafe'],['rider','rider'],['pass','log']]){await p.click(`#home .pl[data-go=${id}]`);await is(id,await tab(),t);const over=await ev(()=>{const s=document.querySelector('#menu .sb');return s.scrollWidth-s.clientWidth;});if(over>1)fail(`${id} is ${over}px too wide`);await p.keyboard.press('Escape');await is(id+' back',await tab(),'home');await is(id+' focus',await ev(()=>document.activeElement.dataset.go),id);await wait(2);}
// controller: walk from place to place, in, down the list, back out
await ev(()=>{GC.goHome('garage');GC.home.tick(.1);GC.gp.nav('right');});await is('right of the garage',await ev(()=>document.activeElement.dataset.go),'show');await ev(()=>{GC.goHome('routes');GC.home.tick(.1);GC.gp.nav('ok');});await is('ok',await tab(),'ride');const was=await ev(()=>document.activeElement.dataset.r);await ev(()=>{GC.gp.nav('down');GC.gp.nav('ok');});if(await ev(()=>document.querySelector('.rt[aria-pressed=true]').dataset.r)===was)fail('down does not move in the list');
const name=await ev(()=>document.querySelector('.det h2').textContent);await ev(()=>document.querySelector('[data-do=pv]').click());await ev(()=>{GC.tickOnly(.1);GC.frame(performance.now());});if(!await p.isVisible('#pvcap'))fail('no fly through');await p.click('[data-do=pv]');
await p.click('[data-do=demo]');await is('route ride',await ev(()=>GC.ride.name),name);if(await p.isVisible('#home')||await p.isVisible('#menu'))fail('menu over the ride');await ev(()=>{for(let i=0;i<250;i++)GC.tickOnly(.1);GC.endRide();});if(!await p.isVisible('.modal .card'))fail('no summary');await p.click('[data-x]');await is('after a ride',await tab(),'home');
// free roam from a town, a workout, a café door and its routes
await p.click('#home .pl[data-go=roam]');await p.click('[data-town=quack]');await p.click('[data-do=demo]');const at=await ev(()=>{const t=GC.M.TOWNS.find(t=>t.id==='quack').at;return Math.hypot(GC.me.p.x-t[0],GC.me.p.z-t[1]);});if(at>400)fail('started '+at+' m from town');await ev(()=>GC.endRide());
await p.click('#home .pl[data-go=cave]');await p.click('[data-tc="w:geyser"]');await p.click('[data-do=demo]');await is('workout',await ev(()=>GC.ride.w.id+' '+GC.S.ctl),'geyser erg');await ev(()=>GC.endRide());await p.click('#home .pl[data-go=routes]');await is('workout after',await ev(()=>document.querySelector('[data-s=workout]').value),'none');await ev(()=>GC.goHome());
await p.click('#home .pl[data-go=cafe]');await p.click('[data-shop=petal]');await p.click('[data-caferoutes=petal]');const n=await p.locator('.rt').count();if(!n||n>60)fail('routes from the café: '+n);await ev(()=>GC.goHome());await p.click('#home .pl[data-go=cafe]');await p.click('[data-shop=petal]');await p.click('[data-cafe=petal]');await p.click('[data-do=demo]');if(!await ev(()=>JSON.parse(localStorage['cyclissimo.kits']).includes('petal')))fail('no kit');await ev(()=>GC.endRide());
await p.click('#home [data-go=opt]');await is('options',await tab(),'set');for(const o of['ctl','snd','look','tr'])await p.click(`[data-o=${o}]`);await p.keyboard.press('Escape');await p.click('#home [data-m=sound]');await is('music',await ev(()=>GC.S.music),0);
// Races: send standard gamepad buttons through the poller, then use the Zwift Play mapping to back out.
await is('game title',await p.title(),'Grand Cyclismo');
await ev(()=>{GC.goHome('races');GC.home.tick(.1);});
const gamepad=async i=>ev(i=>{
 const original=navigator.getGamepads;
 const buttons=Array.from({length:16},(_,n)=>({pressed:n===i,value:Number(n===i)}));
 navigator.getGamepads=()=>[{id:'Xbox test',connected:true,buttons,axes:[0,0]}];
 try{GC.gp.poll();buttons[i]={pressed:false,value:0};GC.gp.poll();}
 finally{navigator.getGamepads=original;}
},i);
const raceFocus=()=>ev(()=>{const d=document.activeElement.dataset;return d.raceGroup||d.race||d.do||d.go;});
await gamepad(0);
await is('race categories',await tab(),'races');
await is('first category focused',await raceFocus(),'crit');
await is('categories closed on entry',await p.locator('[data-race-group][aria-expanded=true]').count(),0);
await is('initial preview is visible',await p.locator('.race-preview h2').textContent(),'Front Street Crit');
await gamepad(0);await gamepad(13);
await is('down enters the opened category',await raceFocus(),'front-crit');
await gamepad(13);
await is('moving focus previews the next race',await p.locator('.race-preview h2').textContent(),'Reservoir Repeats');
await gamepad(0);
await is('confirm focuses race options',await ev(()=>!!document.activeElement.closest('.det [data-k=time]')),true);
await is('race list stays visible while using race options',await p.locator('[data-race=reservoir]').isVisible(),true);
await is('race hints sit beneath the header',await p.locator('#menu .menu-heading>.menu-controls').isVisible(),true);
const lightBefore=await ev(()=>document.activeElement.dataset.v);
await gamepad(15);
const nextLight=await ev(()=>document.activeElement.dataset.v);
if(!nextLight||nextLight===lightBefore)fail('right arrow did not move between light options');
await gamepad(0);
await is('changing a race option keeps focus in the right pane',await ev(()=>document.activeElement.dataset.v),nextLight);
await p.click('#menu [data-do=home]');
await is('on-screen Back restores event focus',await raceFocus(),'reservoir');
await gamepad(0);
await ev(()=>GC.pads.go('right','down'));
await is('Zwift Play B restores event focus',await raceFocus(),'reservoir');
await ev(()=>GC.menu());
await is('menu refresh preserves event focus',await raceFocus(),'reservoir');
await gamepad(13);
await is('entering another category opens it by focus',await raceFocus(),'mid');
await is('only the entered category is open',await p.locator('[data-race-group][aria-expanded=true]').getAttribute('data-race-group'),'mid');
await ev(()=>GC.pads.go('right','down'));
await is('Zwift Play B collapses the category',await p.locator('[data-race-group][aria-expanded=true]').count(),0);
await is('Zwift Play B restores category focus',await raceFocus(),'mid');
await gamepad(1);await is('controller back returns to map',await raceFocus(),'races');
await ev(()=>GC.go('races'));
await p.hover('[data-race-group=climb]');
await is('hover opens the climb category',await p.locator('[data-race-group=climb]').getAttribute('aria-expanded'),'true');
await is('climbs preview the dedicated hill climb',await p.locator('.race-preview h2').textContent(),'Mount Derailleur Hill Climb');
await p.hover('[data-race-group=crit]');
await p.hover('[data-race=reservoir]');
await is('hovering a race updates the preview',await p.locator('.race-preview h2').textContent(),'Reservoir Repeats');
await is('hovering another category closes climbs',await p.locator('[data-race-group=climb]').getAttribute('aria-expanded'),'false');
await p.click('[data-race-group=climb]');
await ev(()=>GC.pads.go('left','down'));
await is('Zwift Play arrow moves to the climb',await raceFocus(),'derailleur');
await ev(()=>GC.pads.go('right','rt'));
await is('Zwift Play A focuses event options',await ev(()=>!!document.activeElement.closest('.det')),true);
await p.keyboard.press('Escape');
await is('Escape restores event focus',await raceFocus(),'derailleur');
await p.keyboard.press('Escape');
await is('Escape collapses the group',await p.locator('[data-race-group=climb]').getAttribute('aria-expanded'),'false');
await p.keyboard.press('Escape');
await ev(()=>GC.goHome('show'));await wait(3);await p.keyboard.press('Enter');await p.waitForFunction('GC.room?.open');await ev(()=>GC.room.run(.5));await is('controller hints in the shop',await p.locator('.shr .menu-controls').isVisible(),true);await ev(()=>GC.room.close());await is('out of the shop',await ev(()=>GC.tab+document.activeElement.dataset.go),'homeshow');
for(const [w,h] of[[1280,680],[390,844]]){await p.setViewportSize({width:w,height:h});await ev(()=>{GC.goHome();for(let i=0;i<20;i++)GC.home.tick(.1);GC.frame(performance.now());});await p.waitForTimeout(400);await p.screenshot({path:`shots/menu-${w}.png`});await ev(()=>{GC.go('ride');for(let i=0;i<20;i++)GC.home.tick(.1);GC.frame(performance.now());});await p.screenshot({path:`shots/menu-r${w}.png`});}
console.log(bad?'menu FAILED':'menu ok');await b.close();process.exit(bad?1:0);

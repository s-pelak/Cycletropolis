// One Connect button: every kind of device lands in the right job, and comes back after a reload
import {chromium} from 'playwright-core';import assert from 'node:assert';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1280,height:800}});let bad=0;p.on('pageerror',e=>{console.log('PAGEERR',e.stack);bad=1;});
await p.addInitScript(()=>{const Z=n=>`0000000${n}-19ca-4651-86e5-fa29dcdd09d1`,none=()=>{throw new DOMException('none','NotFoundError');};
 class Ch extends EventTarget{async startNotifications(){this.on=1;}fire(a){if(!this.on)return;this.value=new DataView(new Uint8Array(a).buffer);this.dispatchEvent(new Event('characteristicvaluechanged'));}async writeValueWithResponse(v){const a=[...new Uint8Array(v.buffer||v)];this.got?.(a);}async writeValue(v){return this.writeValueWithResponse(v);}}
 const mk=(id,name,svcs,beat)=>{const d=new EventTarget(),ch={};d.id=id;d.name=name;d.up=true;const c=(s,u)=>ch[s+u]??=new Ch();d.c=c;d.gatt={connected:false,async connect(){if(!d.up)throw new DOMException('gone','NetworkError');this.connected=true;return{getPrimaryService:async s=>svcs[s]?{getCharacteristic:async u=>svcs[s].includes(u)?c(s,u):none()}:none()};},disconnect(){if(!this.connected)return;this.connected=false;for(const k in ch)ch[k].on=0;d.dispatchEvent(new Event('gattserverdisconnected'));}};
  d.watchAdvertisements=async()=>{};d.forget=async()=>{d.forgot=true;};setInterval(()=>d.gatt.connected&&beat?.(d),200);return d;};
 const pad=[Z(2),Z(3),Z(4)],w=(n)=>[0,0,n&255,n>>8];
 const K=window.BT={asks:[],D:{
  kickr:mk('k','KICKR CORE 1',{0x1826:[0x2ad2,0x2ad9],0x1818:[0x2a63],[Z(1)]:pad},d=>d.c(0x1826,0x2ad2).fire([0x44,0,184,11,160,0,200,0])),
  old:mk('o','KICKR SNAP 2',{0x1818:[0x2a63]},d=>d.c(0x1818,0x2a63).fire(w(150))),
  assioma:mk('a','ASSIOMA 3',{0x1818:[0x2a63]},d=>d.c(0x1818,0x2a63).fire(w(230))),
  strap:mk('h','TICKR 4',{0x180d:[0x2a37]},d=>d.c(0x180d,0x2a37).fire([0,142])),
  padL:mk('l','Zwift Play',{[Z(1)]:pad}),padR:mk('r','Zwift Play',{[0xfc82]:pad}),
  lamp:mk('x','KICKR FAN',{})}};
 const cp=K.D.kickr.c(0x1826,0x2ad9);cp.got=a=>setTimeout(()=>cp.fire([0x80,a[0],1]),10);
 const R=JSON.parse(localStorage.bt||'{}');if(R.recall)for(const k in K.D)K.D[k].name='';for(const k of R.down||[])K.D[k].up=false;
 const bt={requestDevice:async o=>{K.asks.push(o);if(!K.next)throw new DOMException('User cancelled','NotFoundError');return K.D[K.next];}};if(R.recall)bt.getDevices=async()=>Object.values(K.D);
 Object.defineProperty(navigator,'bluetooth',{value:bt,configurable:true});});
const boot=async()=>{await p.goto(`file://${process.cwd()}/dist/GrandCyclismo.html?q=low&still`);await p.waitForFunction('window.GC&&document.querySelector("#home [data-m]")',null,{timeout:60000});await p.waitForTimeout(300);await p.waitForFunction('window.GC&&document.querySelector("#home [data-m]")',null,{timeout:60000});await p.evaluate(()=>{GC.hold(true);});};
const ev=(f,a)=>p.evaluate(f,a),W=ms=>p.waitForTimeout(ms),click=s=>ev(s=>document.querySelector(s).click(),s),text=()=>ev(()=>document.querySelector('#menu').innerText);
const open=async()=>{await ev(()=>{GC.go('set');document.querySelector('[data-o=dev]')?.click();});};
const add=async k=>{await ev(k=>BT.next=k,k);await click('[data-do=conn]');await p.waitForFunction(()=>!document.querySelector('[data-do=conn]').disabled,null,{timeout:15000});};
await boot();await open();await p.screenshot({path:'/tmp/dev0.png'});
await add('');assert(!(await text()).includes('did not'));console.log('closing the list says nothing');
await add('lamp');assert.match(await text(),/KICKR FAN is not a trainer/);assert.equal(await ev(()=>GC.known.list.length),0);console.log('unknown device: says so');
await add('kickr');assert.deepEqual(await ev(()=>[GC.trainer.state,GC.trainer.canControl,GC.pedals.state,GC.pads?.n]),['on',true,'off',0]);
await add('assioma');await add('strap');await add('padL');await add('padR');await W(500);
assert.deepEqual(await ev(()=>[GC.trainer.name,GC.pedals.name,GC.pedals.power,GC.hr.name,GC.hr.bpm,GC.pads.n]),['KICKR CORE 1','ASSIOMA 3',230,'TICKR 4',142,2]);
assert.deepEqual(await ev(()=>GC.known.list.map(q=>q.id+':'+q.roles)),['k:trainer','a:power','h:heart','l:pad','r:pad']);console.log('all five in the right job');
await add('strap');assert.match(await text(),/already connected/);await open();await p.screenshot({path:'/tmp/dev1.png'});
// where the watts come from
await click('[data-k=pwr] [data-v=trainer], [data-v=trainer]');assert.equal(await ev(()=>GC.S.pwr),'trainer');assert.match(await text(),/Connected, not used right now/);await click('[data-v=meter]');console.log('power source can be switched');
await click('[data-off=heart]');assert.equal(await ev(()=>GC.hr.state),'off');const n0=await ev(()=>BT.asks.length);await click('[data-again]');await W(600);assert.deepEqual(await ev(()=>[GC.hr.state,BT.asks.length]),['on',n0]);console.log('disconnect, then back without the list');
// next visit, browser does not hand devices back: one press each, list narrowed to its name
await boot();await open();{const v=await ev(()=>[document.querySelectorAll('[data-again]').length,localStorage['cyclismo.devices'],GC.known.list.length]);assert.equal(v[0],5,JSON.stringify(v));}await p.screenshot({path:'/tmp/dev2.png'});
await ev(()=>{BT.D.assioma.id='new';BT.next='assioma';document.querySelector('[data-again="1"]').click();});await W(700);assert.equal(await ev(()=>GC.pedals.state),'on');assert.deepEqual(await ev(()=>[BT.asks[0].filters[0].name,GC.known.list.length]),['ASSIOMA 3',5]);
await ev(()=>{BT.next='padR';document.querySelector('[data-again="4"]').click();});await W(700);assert.deepEqual(await ev(()=>[GC.pads.n,GC.known.list.length]),[1,5]);console.log('next visit without the flag: one press each, no doubles');
// the browser hands them back: no presses. The trainer is asleep at first
await ev(()=>{BT.D.assioma.id='a';GC.known.list[1].id='a';GC.known.save();localStorage.bt=JSON.stringify({recall:1,down:['kickr']});});await boot();await p.waitForFunction(()=>GC.pads.n===2&&GC.hr.state==='on',null,{timeout:15000});
assert.deepEqual(await ev(()=>[GC.trainer.state,GC.pedals.state,GC.hr.state,GC.pads.n,BT.asks.length]),['off','on','on',2,0]);assert.deepEqual(await ev(()=>[GC.pedals.name,GC.hr.name]),['ASSIOMA 3','TICKR 4']);await open();assert.match(await text(),/Connects by itself when it wakes up/);await p.screenshot({path:'/tmp/dev3.png'});
await ev(()=>{BT.D.kickr.up=true;BT.D.kickr.dispatchEvent(new Event('advertisementreceived'));});await p.waitForFunction(()=>GC.trainer.state==='on',null,{timeout:14000});assert.equal(await ev(()=>BT.asks.length),0);console.log('next visit with the flag: all back by themselves, the trainer once it woke');
await click('[data-off=trainer]');await W(300);await ev(()=>document.querySelector('[data-forget]').click());assert.deepEqual(await ev(()=>[GC.known.list.length,BT.D.kickr.forgot]),[4,true]);console.log('forget works');
// an older trainer that only reports power
await ev(()=>BT.D.old.name='KICKR SNAP 2');await add('old');assert.deepEqual(await ev(()=>[GC.trainer.name,GC.trainer.canControl]),['KICKR SNAP 2',false]);console.log('power-only trainer is a trainer, not a power meter');
assert(!bad);await b.close();

// Built game, simulated Wattbike FTMS notifications plus a Garmin ANT+ strap.
import {own} from './own.mjs';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
 const p=await b.newPage({viewport:{width:1280,height:800}}),errors=[];
 await own(p);
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  class Ch extends EventTarget{
   async startNotifications(){}
   fire(...bytes){this.value=new DataView(Uint8Array.from(bytes).buffer);this.dispatchEvent(new Event('characteristicvaluechanged'));}
   async writeValueWithResponse(v){this.fire(128,v[0],1);}
  }
  const bike=new Ch(),cp=new Ch(),d=Object.assign(new EventTarget(),{name:'Wattbike Atom',id:'atom'});
  d.gatt={async connect(){return this;},async getPrimaryService(id){
   if(id!==0x1826)throw new DOMException('Missing','NotFoundError');
   return {getCharacteristic:async n=>({0x2ad2:bike,0x2ad9:cp})[n]};
  }};
  Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>d}});
  setInterval(()=>bike.fire(68,0,184,11,170,0,200,0),200);
  const queue=[];
  let resolve;
  function emit(id,...data){
   const a=[164,data.length,id,...data];
   a.push(a.reduce((x,y)=>x^y));
   queue.push({status:'ok',data:new DataView(Uint8Array.from(a).buffer)});resolve?.();
  }
  const usb={configuration:{interfaces:[{interfaceNumber:0,alternate:{endpoints:[{direction:'in',endpointNumber:1,packetSize:64},{direction:'out',endpointNumber:2}]}}]},
    async open(){},async close(){},async claimInterface(){},
    async transferIn(){if(!queue.length)await new Promise(r=>resolve=r);return queue.shift();},
    async transferOut(ep,[,,id,ch]){
     if(id===74)emit(111,0);
     else emit(64,ch,id,0);
     if(id===75)setInterval(()=>emit(78,ch,0,0,0,0,0,0,0,143,128,55,0,120,1),250);
     return {status:'ok'};
    }
  };
  Object.defineProperty(navigator,'usb',{value:{requestDevice:async()=>usb}});
 });
 await p.goto('file://'+process.cwd()+'/dist/GrandCyclissimo.html?q=low&still');
 await p.waitForFunction(()=>window.GC,null,{timeout:90000});
 await p.evaluate(()=>{GC.hold(true);GC.go('set');});
 const click=s=>p.evaluate(s=>document.querySelector(s).click(),s);
 await click('[data-o=dev]');await click('[data-do=conn]');
 await p.waitForFunction(()=>GC.trainer.fresh());
 await click('[data-radio=open]');await p.waitForSelector('[data-radio="120-55-1"]',{state:'attached'});
 await click('[data-radio="120-55-1"]');
 await p.waitForFunction(()=>GC.hr.bpm===143);
 await click('[data-o=ctl]');
 await p.selectOption('[data-zw=rightup]','pause',{force:true});
 await click('[data-o=tr]');await click('[data-v=arcade]');
 await p.evaluate(()=>GC.go('ride'));await click('[data-do=start]');
 const out=await p.evaluate(()=>{
  GC.tickOnly(.1);
  const before=GC.ride.t;
  GC.pads.fn('right','up');GC.tickOnly(.1);
  const paused=GC.ride.paused&&GC.ride.t===before;
  GC.pads.fn('right','up');GC.tickOnly(.1);
  const start=GC.gear.n;GC.pads.fn('click','plus');
  GC.pads.fn('right','boost');
  return [GC.trainer.power,GC.trainer.cadence,GC.hr.bpm,paused,GC.ride.t>before,GC.gear.n-start,GC.ride.sprint];
 });
 assert.deepEqual(out,[200,85,143,true,true,1,5]);
 assert.deepEqual(errors,[]);
 console.log('Mixed BLE and ANT+ ride, button remap, pause/resume, Click shift and Arcade sprint passed');
}finally{await b.close();}

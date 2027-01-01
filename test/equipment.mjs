import assert from 'node:assert/strict';
import {Stream,frame,fec,decode} from '../src/ant.js';
import {rolesOf,watchBattery} from '../src/devices.js';
import {parseCSC,Trainer,HeartRate,Pedals,Cadence} from '../src/trainer.js';
import {equipment} from '../src/equipment.js';

assert.deepEqual(rolesOf(new Set([0x1818]),'Wattbike Atom'),['trainer']);
assert.deepEqual(rolesOf(new Set([0x1816])),['cadence']);
const c={},view=(...b)=>new DataView(Uint8Array.from(b).buffer);
assert.equal(parseCSC(view(2,255,255,0,254),c,0),0);
assert.equal(parseCSC(view(3,0,0,0,0,0,0,0,0,0,2),c,1000),60);
assert.equal(parseCSC(view(2,0,0,0,2),c,4000),0);
assert.deepEqual(decode(17,[25,1,90,0,0,44,17,0]),{power:300,cadence:90});
assert.deepEqual(decode(17,[25,1,255,0,0,255,15,0]),{});
assert.deepEqual(decode(11,[16,1,0,81,0,0,100,1]),{power:356,cadence:81});
assert.deepEqual(fec({mode:'erg',w:250})[0],[49,255,255,255,255,255,232,3]);
assert.deepEqual(fec({mode:'sim',grade:-.05})[1],[51,255,255,255,255,44,76,80]);
const stream=new Stream(),packets=[],push=b=>stream.push(b,(id,d)=>packets.push([id,d]));
push([0,164,1]);push([74,0,0,...frame(74,0),...frame(111,1)]);
assert.deepEqual(packets,[[74,[0]],[111,[1]]]);

// A USB stick that answers ANT messages and emits extended broadcasts.
const writes=[],inbox=[];
let wake;
function emit(id,...payload){
 const b=frame(id,...payload);
 inbox.push({status:'ok',data:new DataView(b.buffer)});
 wake?.();
}
const stick={
 configuration:{interfaces:[{interfaceNumber:0,alternate:{endpoints:[{direction:'in',endpointNumber:1,packetSize:64},{direction:'out',endpointNumber:2}]}}]},
 async open(){},async claimInterface(){},async close(){},
 async transferIn(){if(!inbox.length)await new Promise(r=>wake=r);return inbox.shift();},
 async transferOut(ep,b){
   const [,,id,ch]=b;
   writes.push([...b.slice(2,-1)]);
   if(id===74)emit(111,0);
   else if(id===79)emit(64,ch,1,5);
   else if(id===76)emit(64,ch,1,7);
   else emit(64,ch,id,0);
   return {status:'ok'};
 }
};
Object.defineProperty(navigator,'usb',{value:{requestDevice:async()=>stick}});
globalThis.document={getElementById:()=>null};
const kit={trainer:new Trainer(),heart:new HeartRate(),power:new Pedals(),cadence:new Cadence(),pad:{pads:[]}};
const S={},errors=[],hw=equipment({kit,S,local:S,persist(){},redraw(){},esc:s=>s,error:e=>e&&errors.push(e),toast(){},riding:()=>false});
const wait=()=>new Promise(r=>setTimeout(r,5));
const broadcast=(ch,num,type,page)=>emit(78,ch,...page,192,num,0,type,5,32,186,0);
await hw.action('open');
const bike=[25,1,80,0,0,210,0,0],hr=[0,0,0,0,0,0,0,140];
broadcast(0,42,17,bike);broadcast(0,10,120,hr);await wait();
assert.match(hw.ui(),/FE-C trainer #42/);
assert.equal(kit.trainer.state,'off');
await hw.action('17-42-5');await hw.action('120-10-5');
broadcast(1,41,17,bike);await wait();
assert.equal(kit.trainer.state,'off');
broadcast(1,42,17,bike);broadcast(2,10,120,hr);await wait();
assert.equal(kit.trainer.power,210);assert.equal(kit.heart.bpm,140);
kit.trainer.control({mode:'erg',w:250});await wait();
assert.deepEqual(writes.at(-1),[79,1,...fec({mode:'erg',w:250})[0]]);
kit.trainer.ant.channel.last-=7000;hw.live();
assert.equal(kit.trainer.state,'lost');
broadcast(1,42,17,bike);await wait();assert.equal(kit.trainer.state,'on');
kit.trainer.control({mode:'sim',grade:.08});
await hw.action('stop-trainer');
assert.deepEqual(writes.filter(b=>b[0]===79).at(-1),[79,1,...fec({mode:'sim',grade:0})[1]]);
assert.equal(kit.trainer.state,'off');assert.equal(kit.heart.state,'on');
await hw.action('close');assert.deepEqual(errors,[]);
assert.equal(kit.heart.state,'off');assert.equal(S.antDevices.trainer.num,42);
console.log('ANT+ discovery, pinned channels, FE-C control, signal recovery, HR and Bluetooth cadence passed');

// The Atom may advertise FTMS while only Cycling Power supplies watts.
class Characteristic extends EventTarget{
 async startNotifications(){}
 notify(...bytes){this.value=view(...bytes);this.dispatchEvent(new Event('characteristicvaluechanged'));}
}
const ft=new Characteristic(),cp=new Characteristic(),atom=new Trainer();
const d=Object.assign(new EventTarget(),{name:'Wattbike Atom',gatt:{
 async connect(){return this;},
 async getPrimaryService(id){
  return {async getCharacteristic(char){
   if(id===0x1826&&char===0x2ad2)return ft;
   if(id===0x1818&&char===0x2a63)return cp;
   if(id===0x180f&&char===0x2a19)return {readValue:async()=>view(14)};
   throw Error('Unavailable');
  }};
 }
}});
Object.defineProperty(navigator,'bluetooth',{value:{}});
await atom.connect(d);
ft.notify(4,0,0,0,160,0);assert(!atom.fresh());
cp.notify(0,0,203,0);assert.equal(atom.power,203);assert.equal(atom.cadence,80);
ft.notify(68,0,0,0,162,0,190,0);cp.notify(0,0,210,0);
assert.equal(atom.power,190);assert.equal(atom.cadence,81);
await watchBattery(d);assert.equal(d.battery,14);
console.log('Atom split-service fallback and Bluetooth battery passed');

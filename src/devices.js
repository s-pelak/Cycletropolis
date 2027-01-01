// One Connect button for everything. The browser shows the list, you pick a device, and the services it offers say what it is.
import {log} from './trainer.js';
const FTMS=0x1826,CPS=0x1818,CSC=0x1816,HR=0x180d,BAT=0x180f,INFO=0x180a,ZW='00000001-19ca-4651-86e5-fa29dcdd09d1',ZW2=0xfc82;
const ALL=[FTMS,CPS,CSC,HR,BAT,INFO,ZW,ZW2];
// older trainers that only report power look just like a power meter, so their names decide
const TRAINERS=/watt\s*bike|atom\b|kickr|snap|tacx|neo\b|flux|direto|suito|elite|hammer|saris|rollr|volano|zwift hub/i;
// after a page load Chrome hands a remembered device back without its name, so keep the one from last time
export const nameOf=d=>d.name||d.was||'';
export const ask=()=>navigator.bluetooth.requestDevice({filters:[...[FTMS,CPS,HR,ZW,ZW2,CSC].map(s=>({services:[s]})),...['Wattbike','WATTBIKE','ATOM','Atom','KICKR','Wahoo','Zwift','ASSIOMA','Assioma'].map(n=>({namePrefix:n}))],optionalServices:ALL});
// which jobs a device can do: trainer, power, heart, pad. has: the services it answered to
export function rolesOf(has,name=''){if(has.has(FTMS))return['trainer'];if(has.has(CPS)&&TRAINERS.test(name))return['trainer'];const r=[];if(has.has(ZW)||has.has(ZW2))r.push('pad');if(has.has(CPS))r.push('power');else if(has.has(CSC))r.push('cadence');if(has.has(HR))r.push('heart');return r;}
export async function look(d){const g=await d.gatt.connect(),has=new Set();for(const s of[FTMS,CPS,HR,ZW,ZW2,CSC])try{await g.getPrimaryService(s);has.add(s);}catch(e){if(e.name==='NetworkError')throw e;}return rolesOf(has,nameOf(d));}
// K: {trainer,power,heart,pad}, each with connect(device) and using(device). Returns what the device turned out to be
// pick: which chooser to show. A device from this visit can be handed over instead
export async function connectAny(K,step=()=>{},pick=ask){const d=await pick();step(nameOf(d)||'device');for(const k in K)if(K[k].using(d))return{d,name:nameOf(d)||'It',roles:[],already:true};
 let roles;try{roles=await look(d);log.add('link',`${nameOf(d)||'device'} is: ${roles.join(' and ')||'nothing the game knows'}`);if(!roles.length)throw Object.assign(new Error(`${nameOf(d)||'That device'} is not a trainer, a power meter, a cadence sensor, a heart rate strap or a controller the game knows.`),{name:'Unknown'});}catch(e){try{d.gatt.disconnect();}catch{}throw e;}
 try{await join(K,d,roles);}catch(e){if(!Object.values(K).some(k=>k.using(d)))d.gatt.disconnect();throw e;}return{d,name:nameOf(d)||'It',roles};}
export async function join(K,d,roles){for(const r of roles)if(!K[r]||K[r].ant)throw Error('Disconnect the ANT+ '+r+' first.');
 for(const r of roles)await K[r].connect(d);
 watchBattery(d);}
// Devices you have used before. Chrome only hands them back by itself when its Bluetooth permissions flag is on, and it only
// keeps them after a restart when the game has a web address: opened as a file, they last until Chrome quits (checked in 159).
// Otherwise the browser wants one pick per device after each page load, and the list is narrowed to that one name.
export const askFor=n=>navigator.bluetooth.requestDevice({filters:[{name:n}],optionalServices:ALL});
export const canRecall=()=>!!navigator.bluetooth?.getDevices;
export class Known{
 constructor(list,save){this.list=(list||[]).filter(q=>q&&q.name&&Array.isArray(q.roles));this.save=()=>save(this.list.map(({id,name,roles})=>({id,name,roles})));this.dev=new Map();this.line=Promise.resolve();}
 of(d){return this.list.find(q=>this.dev.get(q)===d);}
 // Two controllers can share a name, so an entry that already has its device is never taken over by the other one
 add(d,roles){const name=nameOf(d);if(!name)return;let q=this.of(d)||this.list.find(q=>q.id===d.id)||this.list.find(q=>q.name===name&&!this.dev.has(q));if(!q){q={};this.list.push(q);}Object.assign(q,{id:d.id,name,roles});this.dev.set(q,d);this.save();return q;}
 async forget(q){const d=this.dev.get(q);this.list=this.list.filter(x=>x!==q);this.dev.delete(q);q.gone=true;this.save();try{await d?.forget?.();}catch{}}
 // on page load: wait for each one to wake up, then connect it. One at a time, because Bluetooth dislikes a crowd.
 async recall(join){if(!canRecall()||!this.list.length)return 0;let L=[];try{L=await navigator.bluetooth.getDevices();}catch{return 0;}let n=0;for(const q of this.list){const d=L.find(d=>d.id===q.id);if(!d)continue;n++;d.was=q.name;this.dev.set(q,d);this.wake(q,d,join);}return n;}
 async wake(q,d,join){const go=()=>this.line=this.line.then(()=>q.gone||q.hush?true:join(q,d)).catch(()=>false);let heard=null;const ac=new AbortController();try{d.addEventListener('advertisementreceived',()=>heard?.());await d.watchAdvertisements?.({signal:ac.signal});}catch{}
  for(let i=0;i<90;i++){if(await go())break;await new Promise(r=>{heard=r;setTimeout(r,10000);});heard=null;await new Promise(r=>setTimeout(r,500));}ac.abort();}
}

export async function watchBattery(d){
 try{
  const c=await(await d.gatt.getPrimaryService(BAT)).getCharacteristic(0x2a19);
  const read=v=>{const level=v.getUint8(0);if(level<=100)d.battery=level;};
  if(c.properties?.notify){c.addEventListener('characteristicvaluechanged',e=>read(e.target.value));await c.startNotifications();}
  if(c.properties?.read!==false)read(await c.readValue());
 }catch{} // optional service
}

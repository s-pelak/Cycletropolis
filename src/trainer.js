// Bluetooth: FTMS smart trainer control, cycling-power fallback, heart-rate strap.
// Byte layouts follow the Bluetooth SIG Fitness Machine Service 1.0.
const S={ftms:0x1826,cps:0x1818,csc:0x1816,hr:0x180d,bat:0x180f,info:0x180a,zw:'00000001-19ca-4651-86e5-fa29dcdd09d1',zw2:0xfc82};
const C={bike:0x2ad2,cp:0x2ad9,status:0x2ada,feat:0x2acc,prange:0x2ad8,cpm:0x2a63,cpcp:0x2a66,hrm:0x2a37};
export const enc={
 request:()=>new Uint8Array([0x00]),start:()=>new Uint8Array([0x07]),reset:()=>new Uint8Array([0x01]),
 power(w){const b=new DataView(new ArrayBuffer(3));b.setUint8(0,0x05);b.setInt16(1,Math.round(w),true);return new Uint8Array(b.buffer);},
 sim({wind=0,grade=0,crr=.004,cw=.51}){const b=new DataView(new ArrayBuffer(7));b.setUint8(0,0x11);b.setInt16(1,Math.round(wind*1000),true);b.setInt16(3,Math.round(grade*10000),true);b.setUint8(5,Math.min(255,Math.round(crr*10000)));b.setUint8(6,Math.min(255,Math.round(cw*100)));return new Uint8Array(b.buffer);}};
// A trainer with virtual gears of its own takes the gear and the road as they are and works out the load itself. One byte for
// the kind of message, then numbered fields. Layout as described in public write-ups of the protocol (makinolo.com, swift-gears).
const vi=n=>{const o=[];n=Math.max(0,Math.round(n));do{o.push((n%128)|(n>127?128:0));n=Math.floor(n/128);}while(n);return o;},zz=n=>{n=Math.round(n);return n<0?-2*n-1:2*n;},wrap=(tag,b)=>new Uint8Array([4,tag,b.length,...b]);
export const zw={hello:()=>new Uint8Array([0x52,0x69,0x64,0x65,0x4f,0x6e]),
 gear:({ratio,bike=10,rider=75})=>wrap(0x2a,[0x10,...vi(ratio*1e4),0x20,...vi(bike*100),0x28,...vi(rider*100)]),
 road:({grade=0,crr=.004,cw=.51})=>wrap(0x22,[0x08,0,0x10,...vi(zz(grade*1e4)),0x18,...vi(cw*1e4),0x20,...vi(crr*1e5)]),
 read(b){const r={};let i=1;const n=()=>{let v=0,s=0,c;do{c=b[i++];v+=(c&127)*2**s;s+=7;}while(c&128&&i<b.length);return v;};while(i<b.length){const t=n();if(t&7){if((t&7)===2)i+=n();else break;}else r[t>>3]=n();}return{power:r[1]||0,cadence:r[2]||0,speed:(r[3]||0)/100};}};
export function parseBike(v){if(v.byteLength<2)return {};let o=2;const f=v.getUint16(0,true),r={},need=n=>o+n<=v.byteLength;const u16=()=>{const x=v.getUint16(o,true);o+=2;return x;};
 if(!(f&1)&&need(2))r.speed=u16()/100;if(f&2&&need(2))u16();if(f&4&&need(2))r.cadence=u16()/2;if(f&8&&need(2))u16();if(f&16&&need(3))o+=3;if(f&32&&need(2))o+=2;if(f&64&&need(2)){r.power=v.getInt16(o,true);o+=2;}if(f&128&&need(2))o+=2;if(f&256&&need(5))o+=5;if(f&512&&need(1)){const h=v.getUint8(o);if(h)r.hr=h;}return r;}
export function parseCPM(v,st){if(v.byteLength<4)return {};const f=v.getUint16(0,true);const r={power:v.getInt16(2,true)};let o=4;if(f&1)o+=1;if(f&4)o+=2;if(f&16)o+=6;if(f&32&&o+4<=v.byteLength){const n=v.getUint16(o,true),t=v.getUint16(o+2,true);if(st.n!==undefined){const dn=(n-st.n)&0xffff,dt=(t-st.t)&0xffff;if(dn&&dt&&dn<8){r.cadence=dn*60*1024/dt;st.at=performance.now();}else if(performance.now()-(st.at||0)>2600)r.cadence=0;}st.n=n;st.t=t;}return r;}
export const parseHR=v=>v.byteLength<2?0:v.getUint8(0)&1?v.byteLength>=3?v.getUint16(1,true):0:v.getUint8(1);
// Safari has no Web Bluetooth, and neither do the big browsers on iPhone and iPad. An iPad calls itself a Mac
export const NOBT=typeof navigator!=='undefined'&&(/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)?'Safari and Chrome on iPhone and iPad cannot connect to trainers. To ride with yours, open the game in Chrome on a computer or an Android phone. You can still shop, tune and look around here.':'This browser has no Bluetooth. Open the game in Google Chrome or Microsoft Edge.';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// what was sent and what came back, for working out problems on a real trainer. It stays on this computer.
const RES={1:'ok',2:'not supported',3:'bad value',4:'failed',5:'control not permitted'},hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join(' ');
export class Log{constructor(){this.a=[];this.t0=performance.now();this.d0=new Date();}
 add(k,m){const t=(performance.now()-this.t0)/1000;this.a.push(`${t.toFixed(1).padStart(7)}  ${k.padEnd(7)} ${m}`);if(this.a.length>2600)this.a.splice(0,400);}
 text(){return[`Grand Cyclissimo trainer log, started ${this.d0.toISOString().slice(0,16).replace('T',' ')} UTC`,'seconds  kind    what',...this.a].join('\n');}}
export const log=new Log();
const said=b=>b[0]===0x11?`slope ${((b[3]|b[4]<<24>>16)/100).toFixed(2)}%, rolling ${(b[5]/1e4).toFixed(4)}, air ${(b[6]/100).toFixed(2)}`:b[0]===5?`hold ${b[1]|b[2]<<24>>16} W`:({0:'ask for control',1:'reset',7:'start'}[b[0]]||'command '+b[0]);
class Emitter extends EventTarget{emit(t,d){this.dispatchEvent(new CustomEvent(t,{detail:d}));}on(t,f){this.addEventListener(t,e=>f(e.detail));return this;}}
export class Trainer extends Emitter{
 constructor(){super();this.state='off';this.power=0;this.cadence=0;this.last=-Infinity;this.canControl=false;this.name='';this.mode=null;this.sent=null;this.queue=Promise.resolve();}
 static available(){return typeof navigator!=='undefined'&&!!navigator.bluetooth;}
 set(s,m){this.state=s;this.emit('state',{state:s,msg:m});}
 using(d){return this.dev===d&&this.state==='on';}
 async connect(d){if(!Trainer.available())throw new Error(NOBT);
  const dev=d||await navigator.bluetooth.requestDevice({filters:[{services:[S.ftms]},{services:[S.cps]},{namePrefix:'KICKR'},{namePrefix:'Wahoo'}],optionalServices:[S.ftms,S.cps,S.csc,S.bat,S.info,S.zw,S.zw2]});
  if(this.dev&&this.dev!==dev){this.bye=true;try{this.dev.gatt.disconnect();}catch{}}
  this.dev=dev;this.name=dev.name||dev.was||'Smart trainer';if(!dev._rs){dev._rs=true;dev.addEventListener('gattserverdisconnected',()=>{if(this.dev===dev)this.lost();});}this.bye=false;await this.open();}
 resetData(){Object.assign(this,{last:-Infinity,power:0,cadence:0,wheel:undefined,ftPower:-Infinity,ftCad:-Infinity,hasCad:false,feat:undefined,cp:null,nat:null,sent:null,deaf:false,miss:0,spin:''});}
 async open(){this.resetData();this.set('connecting');this.canControl=false;this.cp=null;this.nat=null;log.add('link','connecting to '+this.name);const g=await this.dev.gatt.connect();let got=false;
  try{const v=await(await(await g.getPrimaryService(S.info)).getCharacteristic(0x2a26)).readValue();log.add('link','firmware '+new TextDecoder().decode(v).replace(/\0/g,''));}catch{}
  try{const s=await g.getPrimaryService(S.ftms);const d=await s.getCharacteristic(C.bike);d.addEventListener('characteristicvaluechanged',e=>this.data(parseBike(e.target.value),'ftms'));await d.startNotifications();got=true;
   try{const v=await(await s.getCharacteristic(C.feat)).readValue();this.feat=v.getUint32(4,true);log.add('link',`features ${hex(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))}: target power ${this.feat&8?'yes':'no'}, slope ${this.feat&8192?'yes':'no'}`);}catch{}
   try{const q=await s.getCharacteristic(C.status);q.addEventListener('characteristicvaluechanged',e=>{const v=e.target.value,b=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);const h=hex(b);if(h!==this.st0){this.st0=h;log.add('status',({1:'reset',2:'stopped by the user',4:'started',8:'target power changed',0x12:'slope changed',0xff:'control lost'}[b[0]]||'')+' ['+h+']');}if(b[0]===0x14)this.spin=['','Spinning down','Calibration complete','Calibration failed','Stop pedaling'][b[1]]||'';
   if(b[0]===0xff&&this.canControl)this.cmd(enc.request(),true);});await q.startNotifications();}catch{}
   try{const cp=await s.getCharacteristic(C.cp);cp.addEventListener('characteristicvaluechanged',e=>this.reply(e.target.value));await cp.startNotifications();this.cp=cp;const ok=await this.cmd(enc.request());if(!ok)throw new Error('control refused');await this.cmd(enc.start(),true);this.canControl=true;}catch(e){this.cp=null;this.ctlErr=e.message;log.add('link','no control: '+e.message);}
  }catch(e){this.svcErr=e.message;}
  // Some smart bikes expose FTMS control but publish power or cadence separately.
  if(!got||this.needPower||/watt\s*bike|atom\b/i.test(this.name)){
   try{
    const s=await g.getPrimaryService(S.cps),c=await s.getCharacteristic(C.cpm),st={};
    c.addEventListener('characteristicvaluechanged',e=>{
     const r=parseCPM(e.target.value,st),now=performance.now();
     if(now-this.ftPower<2500)delete r.power;
     if(now-this.ftCad<2500)delete r.cadence;
     if(r.power!==undefined||r.cadence!==undefined)this.data(r,'cps');
    });
    await c.startNotifications();got=true;
   }catch{}
  }
  if(this.canControl)await this.ownGears(g);
  if(!got){this.bye=true;this.dev.gatt.disconnect();this.set('off');throw new Error('Connected, but it did not offer bike trainer data. Update its firmware in its own app, then try again.');}
  this.sent=null;this.deaf=false;this.miss=0;this.tries=0;log.add('link',`connected, control ${this.canControl?'yes':'no'}`);this.set('on');}
 // Does this trainer shift by itself? Say hello and see. Anything but a clear yes, and the game sends slopes instead.
 async ownGears(g){if(this.noNat){log.add('link','own gears: not used');return;}let s=null;for(const u of[S.zw,S.zw2])try{s=await g.getPrimaryService(u);log.add('link',`own gears: found service ${typeof u==='string'?u.slice(0,8):u.toString(16)}`);break;}catch{}if(!s){log.add('link','own gears: not offered, using slope');return;}
  try{const [a,rx,tx]=await Promise.all([2,3,4].map(n=>s.getCharacteristic(`0000000${n}-19ca-4651-86e5-fa29dcdd09d1`)));let hi;const said=new Promise(r=>hi=r);let nr=0;const got=e=>{const v=e.target.value,b=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);if(b.length>=6&&zw.hello().every((x,i)=>x===b[i])){hi(true);log.add('gears','hello back ['+hex(b.slice(6))+']');return;}if(b[0]===3){this.natD=performance.now();if(this.natD-(this.last||0)>1500)this.data(zw.read(b),'zw');return;}if(nr++<40)log.add('gears','trainer says ['+hex(b.slice(0,24))+']');};
   for(const c of[a,tx]){c.addEventListener('characteristicvaluechanged',got);await c.startNotifications();}this.natW=b=>rx.properties?.write===false&&rx.writeValueWithoutResponse?rx.writeValueWithoutResponse(b):rx.properties?.writeWithoutResponse&&rx.writeValueWithoutResponse?rx.writeValueWithoutResponse(b):rx.writeValueWithResponse?rx.writeValueWithResponse(b):rx.writeValue(b);
   await this.natW(zw.hello());const ok=await Promise.race([said,wait(2500).then(()=>false)]);if(ok){this.nat=true;log.add('link','own gears: yes, the trainer does the shifting');}else log.add('link','own gears: no hello back, using slope');}catch(e){log.add('link','own gears: '+e.message+', using slope');}}
 async retryNat(){if(this.nat)return true;if(this.state!=='on')return false;this.noNat=false;try{await this.ownGears(await this.dev.gatt.connect());}catch{}return!!this.nat;}
 dropNat(why){if(!this.nat)return;this.nat=null;this.noNat=true;this.sent=null;log.add('gears','own gears off, using slope: '+why);}
 // the gear goes out the moment it changes, the road at most every half second
 gearTo(want){if(!this.nat||this.busy)return;const now=performance.now(),p=this.sent?.mode==='gear'?this.sent:null,old=now-(p?.t||0)>12000,g=!p||old||p.ratio!==want.ratio||p.rider!==want.rider,r=!p||old||now-p.t>500&&(Math.abs(p.grade-want.grade)>.0008||Math.abs(p.cw-want.cw)>.02||Math.abs(p.crr-want.crr)>.0004);if(!g&&!r)return;
  this.busy=true;const t0=performance.now();(async()=>{if(r)await this.natW(zw.road(want));if(g)await this.natW(zw.gear(want));log.add('sent',`${g?`gear ${want.ratio.toFixed(2)}`:''}${g&&r?', ':''}${r?`road ${(want.grade*100).toFixed(2)}%, rolling ${want.crr.toFixed(4)}, air ${want.cw.toFixed(2)}`:''}, written in ${Math.round(performance.now()-t0)} ms`);this.sent={...(p||want),...(g?{ratio:want.ratio,rider:want.rider}:{}),...(r?{grade:want.grade,cw:want.cw,crr:want.crr,t:now}:{}),mode:'gear'};this.nMiss=0;this.emit('sent',want);})().catch(e=>{log.add('gears','write failed: '+e.message);if((this.nMiss=(this.nMiss||0)+1)>=3)this.dropNat('writes fail');}).finally(()=>this.busy=false);}
 data(r,src){
  if(src==='ftms'){
   if(r.power!==undefined)this.ftPower=performance.now();
   if(r.cadence!==undefined)this.ftCad=performance.now();
  }
  if(r.power!==undefined){this.last=performance.now();this.power=Math.max(0,r.power);}if(r.cadence!==undefined){this.cadence=r.cadence;this.hasCad=true;}if(r.speed!==undefined)this.wheel=r.speed;if(r.hr)this.emit('hr',r.hr);this.packets=(this.packets||0)+1;if(this.last-(this.lgT||0)>2000){this.lgT=this.last;log.add('data',`${this.power} W, ${this.hasCad?this.cadence+' rpm':'no cadence'}, wheel ${(this.wheel??0).toFixed(1)} km/h`);}}
 reply(v){if(v.byteLength<3)return;
  if(v.getUint8(0)===128&&v.getUint8(1)===19&&v.getUint8(2)===1&&v.byteLength>=7)
   this.spin='Reach '+v.getUint16(3,true)/100+'–'+v.getUint16(5,true)/100+' km/h, then coast.';
  if(v.getUint8(0)===0x80){const r=v.getUint8(2);if(r!==1||this.pend&&this.pend.op!==v.getUint8(1))log.add('reply',`${RES[r]||r} to command ${v.getUint8(1)}${this.pend?.op===v.getUint8(1)?'':' (late)'}`);}if(v.getUint8(0)===0x80&&this.pend&&v.getUint8(1)===this.pend.op){this.pend.res(v.getUint8(2)===1);this.pend=null;}}
 // one write at a time, each waits for the trainer to answer
 cmd(b,soft){const cp=this.cp;const run=async()=>{if(!cp||cp!==this.cp)return false;const t0=performance.now();const p=new Promise(res=>{this.pend={op:b[0],res};});try{await(this.cp.writeValueWithResponse?this.cp.writeValueWithResponse(b):this.cp.writeValue(b));}catch(e){this.pend=null;log.add('sent',said(b)+', write failed: '+e.message);if(soft)return false;throw e;}const ok=await Promise.race([p,wait(1800).then(()=>null)]);log.add('sent',`${said(b)}, ${ok?'ok':ok===null?'NO ANSWER':'REFUSED'} in ${Math.round(performance.now()-t0)} ms`);return!!ok;};const r=this.queue.then(run,run);this.queue=r.catch(()=>{});return r;}
 // Leaving ERG must not be dropped by the normal rate limiter.
 async flat(){
  if(!this.canControl)return;
  const want={mode:'sim',grade:0};
  this.sent=null;
  try{
   if(this.ant)await this.ant.control(want);
   else await this.cmd(enc.sim(want),true);
   this.sent=null;
  }catch(e){log.add('link','Could not return to flat: '+e.message);}
 }
 // call often: only sends on change and at most every 700 ms, newest value wins
 control(want){if(want.mode==='gear'){this.gearTo(want);return;}if(this.state!=='on'||!this.canControl||this.busy)return;const now=performance.now(),p=this.sent;if(p&&now-p.t<(want.quick?200:want.gear?450:700))return;
  if(p&&p.mode===want.mode&&(want.mode==='erg'?Math.abs(p.w-want.w)<(want.gear?Math.max(2,want.w*.012):1):Math.abs(p.grade-want.grade)<(want.quick?.0001:.0008)&&Math.abs(p.crr-want.crr)<.0004&&Math.abs(p.cw-want.cw)<(want.quick?.005:Math.max(.01,want.cw*.06)))&&now-p.t<12000)return;
  this.busy=true;const b=want.mode==='erg'?enc.power(want.w):enc.sim(want);const link=this.ant;
  (link?link.control(want).then(()=>true,e=>{log.add('ANT+',e.message);return false;}):this.cmd(b)).then(ok=>{if(this.ant!==link)return;if(ok){this.sent={...want,t:performance.now()};this.miss=0;this.acks=(this.acks||0)+1;if(this.deaf&&!link?.rejected){this.deaf=false;this.emit('ack');}this.emit('sent',want);}else{this.sent={...want,t:performance.now()-400,grade:9,w:-1};if(++this.miss>=4){this.miss=0;if(!this.deaf){this.deaf=true;this.emit('ack');}return this.cmd(enc.request(),true);}}}).catch(()=>{}).finally(()=>this.busy=false);}
 fresh(){return this.state==='on'&&performance.now()-this.last<3500;}
 async lost(){this.power=0;this.cadence=0;this.canControl=false;this.busy=false;if(this.pend){this.pend.res(false);this.pend=null;}if(this.bye){this.set('off');return;}this.set('lost','Trainer dropped out. Reconnecting.');
  for(let i=0;i<12&&!this.bye;i++){await wait(Math.min(8000,900*1.5**i));if(this.ant||this.bye)return;try{await this.open();return;}catch(e){if(this.bye){this.set('off');return;}this.set('lost','Trainer dropped out. Reconnecting.');}}this.set('off','Could not get the trainer back. Pedal to wake it, then connect again.');}
 async disconnect(){this.bye=true;if(this.ant)return this.ant.stop();if(this.canControl)try{await this.cmd(enc.sim({grade:0}),true);}catch{}try{this.dev?.gatt.disconnect();}catch{}this.set('off');}
}
// Power meter pedals or crank: the standard cycling power service. They only measure, the trainer still makes the resistance.
export class Pedals extends Emitter{constructor(){super();this.state='off';this.power=0;this.cadence=0;this.last=-Infinity;this.name='';}
 using(d){return this.dev===d&&this.state==='on';}
 async connect(q){const d=q||await navigator.bluetooth.requestDevice({filters:[{services:[S.cps]},{namePrefix:'ASSIOMA'},{namePrefix:'Assioma'}],optionalServices:[S.cps,S.bat]});if(this.dev&&this.dev!==d)this.off();this.dev=d;this.name=d.name||d.was||(this instanceof Cadence?'Cadence sensor':'Power pedals');this.bye=false;if(!d._rp){d._rp=true;d.addEventListener('gattserverdisconnected',()=>{if(this.dev!==d)return;this.power=this.cadence=0;this.state='off';log.add('pedals','dropped out, using the trainer\u2019s power');this.emit('state');if(!this.bye)this.back();});}await this.open();}
 async back(n=0){await wait(Math.min(15000,2000*1.4**n));if(this.ant||this.bye||this.state==='on'||n>20)return;try{await this.open();}catch{this.back(n+1);}}
 async open(){this.last=-Infinity;this.hasCad=false;const g=await this.dev.gatt.connect(),s=await g.getPrimaryService(S.cps),c=await s.getCharacteristic(C.cpm),st={};c.addEventListener('characteristicvaluechanged',e=>{const r=parseCPM(e.target.value,st);if(r.power===undefined)return;this.power=Math.max(0,r.power);if(r.cadence!==undefined){this.cadence=r.cadence;this.hasCad=true;}this.last=performance.now();if(this.last-(this.lgT||0)>2000){this.lgT=this.last;log.add('pedals',this.say());}});await c.startNotifications();
  this.cp=null;try{const q=await s.getCharacteristic(C.cpcp);q.addEventListener('characteristicvaluechanged',e=>this.zr?.(e.target.value));await q.startNotifications();this.cp=q;}catch{}this.state='on';log.add('pedals',`connected to ${this.name}, zero offset ${this.cp?'offered':'not offered'}`);this.emit('state');}
 say(){return`${this.power} W, ${this.hasCad?Math.round(this.cadence)+' rpm':'no cadence'}`;}
 fresh(){return this.state==='on'&&performance.now()-this.last<3500;}
 // zero offset: feet off, cranks still
 async zero(){if(!this.cp)throw new Error('These pedals do not take a zero offset from here. Use their own app.');const p=new Promise(r=>this.zr=r);await(this.cp.writeValueWithResponse?this.cp.writeValueWithResponse(new Uint8Array([0x0c])):this.cp.writeValue(new Uint8Array([0x0c])));const v=await Promise.race([p,wait(12000).then(()=>null)]);this.zr=null;const ok=v&&v.getUint8(0)===0x20&&v.getUint8(2)===1,n=ok&&v.byteLength>=5?v.getInt16(3,true):null;log.add('pedals',`zero offset ${ok?'done'+(n===null?'':', '+n):v?'refused':'no answer'}`);if(!ok)throw new Error(v?'The pedals refused. Unclip, keep the cranks still and try again.':'The pedals did not answer. Turn the cranks once, then try again.');return n;}
 off(){this.bye=true;try{this.dev?.gatt.disconnect();}catch{}this.state='off';}
}
export class HeartRate extends Emitter{constructor(){super();this.bpm=0;this.state='off';this.name='';}
 using(d){return this.dev===d&&this.state==='on';}
 off(){this.bye=true;this.bpm=0;try{this.dev?.gatt.disconnect();}catch{}this.state='off';}
 async connect(q){const d=q||await navigator.bluetooth.requestDevice({filters:[{services:[S.hr]}]});if(this.dev&&this.dev!==d)this.off();this.dev=d;this.name=d.name||d.was||'Heart rate strap';this.bye=false;if(!d._rh){d._rh=true;d.addEventListener('gattserverdisconnected',()=>{if(this.dev!==d)return;this.bpm=0;this.state='off';this.emit('state');if(!this.bye)this.back();});}await this.open();}
 async back(n=0){await wait(Math.min(15000,2000*1.4**n));if(this.ant||this.bye||this.state==='on'||n>20)return;try{await this.open();}catch{this.back(n+1);}}
 async open(){const g=await this.dev.gatt.connect(),s=await g.getPrimaryService(S.hr),c=await s.getCharacteristic(C.hrm);c.addEventListener('characteristicvaluechanged',e=>{this.bpm=parseHR(e.target.value);this.last=performance.now();});await c.startNotifications();this.state='on';this.emit('state');}
}
// Keyboard rider, for trying the game without a trainer
const clampF=c=>c>118?Math.max(.15,1-(c-118)/24):c<42?Math.max(.45,.45+c/76):1; // spinning out, or grinding
export class Demo{constructor(){this.target=165;this.power=0;this.cadence=0;this.t=0;this.on=true;}
 update(dt,grade){this.t+=dt;const f=this.gc?clampF(this.gc):1;const w=this.on?Math.max(0,this.target*f*(1+.05*Math.sin(this.t*.9)+.03*Math.sin(this.t*2.3))):0;this.power+=(w-this.power)*Math.min(1,dt*2);const c=w>0?(this.gc||88-Math.max(0,grade)*210)+2*Math.sin(this.t*.4):0;this.cadence+=(c-this.cadence)*Math.min(1,dt*1.8);}}

// Cycling Speed and Cadence, crank data only. The optional wheel block precedes it.
export function parseCSC(v,st,now=performance.now()){
 if(!v.byteLength||!(v.getUint8(0)&2))return;
 const i=v.getUint8(0)&1?7:1;
 if(v.byteLength<i+4)return;
 const n=v.getUint16(i,true),t=v.getUint16(i+2,true),dn=(n-st.n)&65535,dt=(t-st.t)&65535;
 let rpm;
 if(st.n!==undefined&&dn&&dn<8&&dt){rpm=dn*60*1024/dt;st.at=now;}
 else if(now-(st.at??-Infinity)>2600)rpm=0;
 Object.assign(st,{n,t});
 return rpm;
}
export class Cadence extends Pedals{
 async open(){
  const d=this.dev,g=await d.gatt.connect(),s=await g.getPrimaryService(S.csc);
  const c=await s.getCharacteristic(0x2a5b),st={};
  this.last=-Infinity;
  c.addEventListener('characteristicvaluechanged',e=>{
   if(this.dev!==d)return;
   const rpm=parseCSC(e.target.value,st);
   if(rpm!==undefined&&rpm<=250){this.cadence=rpm;this.last=performance.now();}
  });
  await c.startNotifications();
  this.state='on';this.emit('state');
 }
}

// Zwift Play handlebar controllers over Web Bluetooth. Message layout from two open-source projects
// (ajchellew/zwiftplay and jonasbark/swiftcontrol). Newer firmware talks in the clear after a short hello; older
// firmware wants a key exchange first, so that is tried when the plain hello brings nothing.
const ID=n=>`0000000${n}-19ca-4651-86e5-fa29dcdd09d1`,HELLO=[0x52,0x69,0x64,0x65,0x4f,0x6e];
const subtle=()=>globalThis.crypto?.subtle,cat=(...a)=>{const o=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length;}return o;};
export function readPad(b){let i=0;const vi=()=>{let r=0,s=0,c;do{c=b[i++];r+=(c&127)*2**s;s+=7;}while(c&128&&i<b.length);return r;};const f={};while(i<b.length){const t=vi();if((t&7)!==0)break;f[t>>3]=vi();}
 const on=k=>!f[k],z=f[8]||0; // a field that is left out is a zero, and zero means pressed
 return{right:on(1),up:on(2),left:on(3),rt:on(4),down:on(5),shift:on(6),power:on(7),tilt:z&1?-((z+1)>>1):z>>1};}
// Zwift Click: field 1 is plus, field 2 is minus, 0 means pressed. A field that is left out also means pressed.
const fields=b=>{let i=0;const f={};const vi=()=>{let r=0,s=0,c;do{c=b[i++];r+=(c&127)*2**s;s+=7;}while(c&128&&i<b.length);return r;};while(i<b.length){const t=vi(),w=t&7;if(w===0){const v=vi();f[t>>3]??=v;}else if(w===2)i+=vi();else if(w===5)i+=4;else if(w===1)i+=8;else break;}return f;};
export const readClick=b=>{const f=fields(b);return{plus:!f[1],minus:!f[2]};};
// Newer Play controllers, the Ride and the newer Click all send one number where a cleared bit is a pressed button,
// followed by how far each paddle is pushed.
const BITS={left:{left:0,up:1,rt:2,down:3,shift:8,shift2:9,boost:10,power:11},right:{rt:4,down:5,up:6,left:7,shift:12,shift2:13,boost:14,power:15}};
const list=b=>{let i=0;const o=[];const vi=()=>{let r=0,s=0,c;do{c=b[i++];r+=(c&127)*2**s;s+=7;}while(c&128&&i<b.length);return r;};while(i<b.length){const t=vi(),w=t&7;if(w===0)o.push([t>>3,vi()]);else if(w===2){const n=vi();o.push([t>>3,b.slice(i,i+n)]);i+=n;}else if(w===5)i+=4;else if(w===1)i+=8;else break;}return o;};
export function readRide(b){const F=list(b),v=F.find(q=>q[0]===1&&typeof q[1]==='number')?.[1];if(v===undefined)return null;const o={};for(const s in BITS){o[s]={};for(const k in BITS[s])o[s][k]=Math.floor(v/2**BITS[s][k])%2===0;o[s].tilt=0;}
 // Firmware can wrap paddle readings in an AnalogKeyGroup.
 for(const [n,x] of F.slice())if(n===2&&x?.length)for(const [tag,entry] of list(x))if(tag===1&&entry?.length)F.push([3,entry]);
 for(const [n,x] of F)if(n===3&&x?.length){const g=Object.fromEntries(list(x)),z=g[2]||0,s=['left','right'][g[1]||0];if(s)o[s].tilt=z%2?-((z+1)/2):z/2;}return o;}
export async function makeKeys(){const k=await subtle().generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits']),pub=new Uint8Array(await subtle().exportKey('raw',k.publicKey)).slice(1);return{k,pub};}
export async function deriveKeys(own,peer){const P=await subtle().importKey('raw',cat([4],peer),{name:'ECDH',namedCurve:'P-256'},false,[]),sec=await subtle().deriveBits({name:'ECDH',public:P},own.k.privateKey,256),h=await subtle().importKey('raw',sec,'HKDF',false,['deriveBits']);
 const o=new Uint8Array(await subtle().deriveBits({name:'HKDF',hash:'SHA-256',salt:cat(peer,own.pub),info:new Uint8Array()},h,288));return{ctr:await subtle().importKey('raw',o.slice(0,32),'AES-CTR',false,['encrypt','decrypt']),iv:o.slice(32)};}
// AES-CCM payload = AES-CTR starting at block 1, nonce = 4 key bytes + the 4-byte packet counter
export async function openPacket(s,b){const ctr=cat([6],s.iv,b.slice(0,4),[0,0,0,0,0,0,1]);return new Uint8Array(await subtle().decrypt({name:'AES-CTR',counter:ctr,length:56},s.ctr,b.slice(4,-4)));}
export class Pads{
 constructor(){this.pads=[];this.fn=()=>{};this.onState=()=>{};this.onPress=()=>{};}
 // A pair can report the same button from both halves, the second a moment later. That echo is the same press. Presses from
 // one half always count, however fast they come.
 go(s,k,p){const h=s+k,t=performance.now(),L=this.lastGo??={},l=L[h];if(l&&l.p!==p&&t-l.t<400){this.onSkip?.(s,k,'other half');return;}L[h]={p,t};this.onPress(s,k);this.fn(s,k);
  if(this.feedback&&p?.send&&!p.sec&&p.modern&&!p.vibrating){
   p.vibrating=true;
   p.send(Uint8Array.of(0x12,0x12,8,10,6,8,0,16,1,24,1)).catch(()=>{}).finally(()=>p.vibrating=false);
  }}
 get n(){return this.pads.filter(p=>p.on).length;}
 get sides(){return this.pads.filter(p=>p.on).map(p=>p.side||'press a button on it');}
 using(d){return this.pads.some(p=>p.d===d&&p.on);}
 drop(i){const p=this.pads[i];if(!p)return;p.bye=true;p.on=false;try{p.d.gatt.disconnect();}catch{}this.pads.splice(i,1);this.onState();}
 async connect(q){const d=q||await navigator.bluetooth.requestDevice({filters:[{namePrefix:'Zwift Play'},{namePrefix:'Zwift'},{services:[ID(1)]},{services:[0xfc82]}],optionalServices:[ID(1),0xfc82,0x180f]});let p=this.pads.find(q=>q.d===d);if(!p){p={d,held:{}};this.pads.push(p);d.addEventListener('gattserverdisconnected',()=>{if(!this.pads.includes(p))return;p.on=false;p.held={};this.onState();if(!p.bye)this.back(p);});}try{await this.open(p);}catch(e){this.drop(this.pads.indexOf(p));throw e;}}
 async back(p,n=0){await new Promise(r=>setTimeout(r,Math.min(15000,2500*1.3**n)));if(p.bye||p.on||n>40)return;try{await this.open(p);}catch{this.back(p,n+1);}}
 async open(p){const g=await p.d.gatt.connect(),s=await g.getPrimaryService(0xfc82).catch(()=>g.getPrimaryService(ID(1))),[a,rx,tx]=await Promise.all([2,3,4].map(n=>s.getCharacteristic(ID(n))));p.held={};p.modern=false;p.sec=null;p.own=null;p.seen=false;const got=e=>this.data(p,new Uint8Array(e.target.value.buffer,e.target.value.byteOffset,e.target.value.byteLength).slice());a.addEventListener('characteristicvaluechanged',got);tx.addEventListener('characteristicvaluechanged',got);await a.startNotifications();await tx.startNotifications();
  const send=async b=>{try{await(rx.writeValueWithoutResponse?rx.writeValueWithoutResponse(b):rx.writeValue(b));}catch{await rx.writeValue(b);}};p.send=send;await send(new Uint8Array(HELLO));p.on=true;this.onState();
  setTimeout(async()=>{if(p.seen||!p.on||!subtle())return;try{p.own=await makeKeys();await send(cat(HELLO,[1,2],p.own.pub));}catch{}},1800);}
 async data(p,b){if(b.length>=6&&HELLO.every((v,i)=>b[i]===v)){if(b.length>=72&&p.own)p.sec=await deriveKeys(p.own,b.slice(8,72));return;}
  if(p.sec&&b.length>8){try{b=await openPacket(p.sec,b);}catch{return;}}if(b[0]===0x15){p.seen=true;return;}if(b[0]===0x37){p.seen=true;this.click(p,readClick(b.slice(1)));return;}if(b[0]===0x23){p.modern=p.seen=true;this.ride(p,readRide(b.slice(1)));return;}if(b[0]!==7)return;p.seen=true;this.press(p,readPad(b.slice(1)));}
 edges(p,sd,now){for(const k in now){const h=sd+k;if(now[k]&&!p.held[h]){p.held[h]=1;const u=p.up?.[h];if(u!==undefined&&performance.now()-u<18){this.onSkip?.(sd,k,'flicker');continue;}this.go(sd,k,p);}else if(!now[k]&&p.held[h]){p.held[h]=0;(p.up??={})[h]=performance.now();}}}
 click(p,m){if(!m)return;if(p.side!=='Click'){p.side='Click';this.onState();}this.edges(p,'click',m);}
 ride(p,m){if(!m)return;const click=/click/i.test(p.d?.name||p.d?.was||'');for(const sd of['left','right']){const q=m[sd],now={up:q.up,left:q.left,rt:q.rt,down:q.down,shift:q.shift,shift2:q.shift2,power:q.power,boost:q.boost,paddle:Math.abs(q.tilt)>=25};
   if(Object.values(now).some(Boolean)){const n=click?'Click':p.side&&p.side!==sd?'left and right':sd;if(p.side!==n&&p.side!=='left and right'){p.side=n;this.onState();}}
   if(click&&sd==='right'){now.minus=now.left;now.left=false;}this.edges(p,sd,now);}}
 press(p,m){const sd=m.right?'right':'left';if(p.side!==sd){p.side=sd;this.onState();}this.edges(p,sd,{shift:m.shift,up:m.up,left:m.left,rt:m.rt,down:m.down,power:m.power,paddle:Math.abs(m.tilt)>=60});}
 off(){for(const p of this.pads){p.bye=true;try{p.d.gatt.disconnect();}catch{}}this.pads=[];this.onState();}
}

// PlayStation, Xbox and any other pad the browser maps to its standard layout
export const PADACT={up:['Harder gear',[5,7]],down:['Easier gear',[4,6]],left:['Road to the left',[14]],right:['Road to the right',[15]],cam:['Change camera',[8]],flip:['Turn around',[13]],wave:['Take a photo',[0]],bail:['Ways out',[1]],clean:['Hide numbers',[2]],panels:['More numbers',[3]],opts:['Options',[9]],bar:['On-screen buttons',[12]],mode:['Gears, ERG or HR ERG',[11]]};
export const padKind=id=>/054c|dualsense|dualshock|playstation|wireless controller/i.test(id)?'ps':/045e|xbox|xinput/i.test(id)?'xb':'std';
const NM={ps:['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','D-pad up','D-pad down','D-pad left','D-pad right','PS','Touchpad'],xb:['A','B','X','Y','LB','RB','LT','RT','View','Menu','Left stick','Right stick','D-pad up','D-pad down','D-pad left','D-pad right','Xbox','Share']};
export const btnName=(i,k)=>(NM[k]||NM.xb)[i]||'Button '+i;
export const menuControls=(back=true)=>
 `<p class="menu-controls"><span>↑ ↓ ← → Move</span><span>A / ✕ Choose</span>${back?'<span>B / ○ Back</span>':''}</p>`;
export class GamePads{constructor(){this.map={};this.fn=()=>{};this.nav=()=>false;this.held={};this.list=[];this.key='';this.capture=null;this.onState=()=>{};}
 btns(a){return this.map[a]||PADACT[a][1];}
 get kind(){return this.list[0]?padKind(this.list[0].id):'xb';}
 get name(){const g=this.list[0];if(!g)return'';const k=padKind(g.id);return k==='ps'?'PlayStation controller':k==='xb'?'Xbox controller':g.id.replace(/\(.*?\)/g,'').trim().slice(0,32)||'Game controller';}
 set(a,i){for(const k in PADACT)this.map[k]=this.btns(k).filter(b=>b!==i);this.map[a]=[i];}
 poll(){let raw=null;try{raw=navigator.getGamepads?.();}catch{}
  let n=0;if(raw)for(let i=0;i<raw.length;i++){const g=raw[i];if(g&&g.connected&&g.buttons.length>9)n++;}
  if(!n){if(this.key){this.key='';this.list=[];this.held={};this.onState();}return;}
  const G=[];let key='';for(let i=0;i<raw.length;i++){const g=raw[i];if(g&&g.connected&&g.buttons.length>9){G.push(g);key+=(key?',':'')+g.id;}}
  if(key!==this.key){this.key=key;this.list=G;this.onState();}this.list=G;const now={};for(const g of G){g.buttons.forEach((b,i)=>{if(b.pressed||b.value>.5)now[i]=1;});const x=g.axes[0]||0,y=g.axes[1]||0;if(x<-.6)now.sl=1;if(x>.6)now.sr=1;if(y<-.6)now.su=1;if(y>.6)now.sd=1;}
  for(const k in now)if(!this.held[k]){const i=isNaN(k)?k:+k;if(this.capture&&typeof i==='number'){const f=this.capture;this.capture=null;f(i);continue;}const dir={12:'up',13:'down',14:'left',15:'right',su:'up',sd:'down',sl:'left',sr:'right',0:'ok',1:'back'}[i];if(dir&&typeof dir==='string'&&!['ok','back'].includes(dir)){const t=performance.now();if(this.dirT&&this.dirT.d===dir&&this.dirT.k!==k&&t-this.dirT.t<140)continue;this.dirT={d:dir,k,t};}if(this.nav(dir,i))continue;if(i==='sl')this.fn('left');else if(i==='sr')this.fn('right');else for(const a in PADACT)if(this.btns(a).includes(i)){this.fn(a);break;}}
  this.held=now;}
 rumble(ms=40,w=.35){for(const g of this.list)g.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,weakMagnitude:w,strongMagnitude:w*.6})?.catch?.(()=>{});}
}

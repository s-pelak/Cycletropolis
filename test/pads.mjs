import assert from 'node:assert';import {createECDH,hkdfSync,createCipheriv} from 'node:crypto';import {readPad,makeKeys,deriveKeys,openPacket,Pads} from '../src/pads.js';
const vi=n=>{const o=[];do{o.push((n&127)|(n>127?128:0));n=Math.floor(n/128);}while(n);return o;};
const msg=o=>[7,...Array.from({length:8},(_,i)=>[(i+1)<<3,...vi(o[i+1]??(i===7?0:1))]).flat()];
let r=readPad(msg({1:0,6:0}).slice(1));assert(r.right&&r.shift&&!r.up);r=readPad(msg({1:1,2:0,8:199}).slice(1));assert(!r.right&&r.up&&r.tilt===-100);
// a pretend controller on the old firmware: same key exchange, real AES-CCM from node
const own=await makeKeys(),dev=createECDH('prime256v1');dev.generateKeys();const dp=dev.getPublicKey().subarray(1),sec=dev.computeSecret(Buffer.concat([Buffer.from([4]),own.pub])),K=Buffer.from(hkdfSync('sha256',sec,Buffer.concat([dp,own.pub]),Buffer.alloc(0),36));
const s=await deriveKeys(own,new Uint8Array(dp));const cnt=Buffer.alloc(4);cnt.writeUInt32LE(77);const pt=Buffer.from(msg({1:0,6:0})),c=createCipheriv('aes-256-ccm',K.subarray(0,32),Buffer.concat([K.subarray(32),cnt]),{authTagLength:4});const ct=Buffer.concat([c.update(pt),c.final()]);const pkt=new Uint8Array(Buffer.concat([cnt,ct,c.getAuthTag()]));
assert.deepEqual([...await openPacket(s,pkt)],[...pt]);
const P=new Pads(),log=[],p={held:{},sec:s};P.fn=(a,b)=>log.push(a+b);await P.data(p,pkt);await P.data(p,pkt);await P.data({held:{}},new Uint8Array(msg({1:1,6:0})));assert.deepEqual(log,['rightshift','leftshift']);console.log('ok',log);

// newer firmware: one mask where a cleared bit is a press, plus paddles
{const P=new Pads(),L=[],d={d:{name:'Zwift Play'},held:{}};P.fn=(a,b)=>L.push(a+' '+b);const M=(...bits)=>new Uint8Array([0x23,8,...vi(bits.reduce((v,b)=>v-2**b,0xffffffff)),0x1a,4,8,0,0x10,0]);
 for(const b of[0,1,2,3,4,5,6,7,8,12,11,15]){await P.data(d,M(b));await P.data(d,M(b));await P.data(d,M());}
 assert.deepEqual(L,['left left','left up','left rt','left down','right rt','right down','right up','right left','left shift','right shift','left power','right power']);assert.deepEqual(d.side,'left and right');
 L.length=0;await P.data(d,new Uint8Array([0x23,8,...vi(0xffffffff),0x1a,5,8,1,0x10,...vi(120)]));assert.deepEqual(L,['right paddle']);
 P.lastGo={};const c={d:{name:'Zwift Click'},held:{}};L.length=0;await P.data(c,M(7));await P.data(c,M());await P.data(c,M(12));assert.deepEqual(L,['right minus','right shift']);
 // both halves connected and both telling: one press. And a report from the other half in between is not a second press.
 L.length=0;const l={d:{name:'Zwift Play'},held:{}},r={d:{name:'Zwift Play'},held:{}};await P.data(l,M(2));await P.data(r,M(2));await P.data(l,M());await P.data(r,M());assert.deepEqual(L,['left rt']);L.length=0;for(let i=0;i<4;i++){await P.data(l,M(1));await P.data(l,M());}assert.deepEqual(L,['left up']);
 await new Promise(q=>setTimeout(q,120));L.length=0;await P.data(l,M(1));await P.data(l,M());await new Promise(q=>setTimeout(q,120));await P.data(l,M(1));assert.deepEqual(L,['left up','left up'],'two real presses count twice');
 // Fast shifts five times a second, each one echoed by the other half 30 to 160 ms later. Ten presses, ten shifts.
 {const Q=new Pads(),N=[],l={d:{name:'Zwift Play'},held:{},on:true},r={d:{name:'Zwift Play'},held:{},on:true};Q.pads=[l,r];Q.fn=(a,b)=>N.push(a+' '+b);const at=(t,f)=>new Promise(q=>setTimeout(()=>{f();q();},t)),J=[];for(let i=0;i<10;i++){const t=i*200,e=30+(i*47)%130;J.push(at(t,()=>Q.data(l,M(8))),at(t+150,()=>Q.data(l,M())),at(t+e,()=>Q.data(r,M(8))),at(t+e+110,()=>Q.data(r,M())));}await Promise.all(J);assert.equal(N.length,10,'ten presses gave '+N.length);
  N.length=0;l.on=false;await new Promise(q=>setTimeout(q,500));for(let i=0;i<3;i++){await Q.data(r,M(8));await new Promise(q=>setTimeout(q,60));await Q.data(r,M());await new Promise(q=>setTimeout(q,60));}assert.equal(N.length,3,'the other half takes over');}console.log('new firmware ok');}

// Grouped paddle readings, the second shifter and optional feedback
{
 const {binding,pressed,assistance,assistedGrade,snapshot,restore}=await import('../src/ride-controls.js');
 const sent=[],events=[],p={d:{name:'Zwift Ride'},held:{},on:true,send:async a=>sent.push([...a])};
 const pads=new Pads();pads.feedback=true;pads.fn=(s,k)=>events.push(s+k);
 await pads.data(p,Uint8Array.of(35,8,...vi(0xffffffff-512),18,6,10,4,8,1,16,120));
 assert.deepEqual(events,['leftshift2','rightpaddle']);
 assert.equal(sent[0][0],18);assert.equal(binding({},'leftshift2'),'up');
 assert(pressed([p],{},'brake'));
 const S={zwButtons:{rightpaddle:'cam'},physics:'hybrid',assist:25,ftp:225};
 assert(!pressed([p],S,'brake'));assert(pressed([p],S,'cam'));
 assert.equal(assistedGrade(.08,assistance(S)),.06);assert.equal(assistedGrade(-.05,.5),-.05);
 assert.equal(assistance({}),0);assert.equal(assistance({physics:'arcade'}),.5);
 const profile=snapshot(S,[],{});S.zwButtons.rightpaddle='none';S.ftp=180;restore(S,profile);
 assert.equal(S.ftp,225);assert.equal(S.zwButtons.rightpaddle,'cam');
}

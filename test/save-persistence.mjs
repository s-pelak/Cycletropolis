// Durable browser mirror (IndexedDB + OPFS), recovery guards, and cross-build persistence tests. node test/save-persistence.mjs
import assert from 'node:assert';
import {PREFIX,collect,parse,apply,merge,verify} from '../src/save.js';
import {SaveMirror,MIRROR_KEY,PREV_KEY,OPFS_FILE,isStorageEmpty} from '../src/save-mirror.js';

const makeLS=(init={})=>{
 const m=new Map(Object.entries(init).map(([k,v])=>[PREFIX+k,JSON.stringify(v)]));
 return{
  getItem:k=>m.has(k)?m.get(k):null,
  setItem:(k,v)=>m.set(k,String(v)),
  removeItem:k=>m.delete(k),
  clear:()=>m.clear(),
  m,
 };
};

// Minimal async IndexedDB mock matching kvOp's API
const makeIDB=()=>{
 const dbs=new Map();
 return{
  _dbs:dbs,
  open(name){
   const req={};
   queueMicrotask(()=>{
    let stores=dbs.get(name);
    const created=!stores;
    if(created){stores=new Map();dbs.set(name,stores);}
    const db={
     objectStoreNames:{contains:n=>stores.has(n)},
     createObjectStore:n=>{const s=new Map();stores.set(n,s);return s;},
     transaction(storeName){
      const store=stores.get(storeName);
      const tx={oncomplete:null,onerror:null,onabort:null};
      tx.objectStore=()=>({
       get:k=>{const r={result:store.get(k)};queueMicrotask(()=>tx.oncomplete?.());return r;},
       put:(v,k)=>{store.set(k,v);const r={result:k};queueMicrotask(()=>tx.oncomplete?.());return r;},
       delete:k=>{store.delete(k);const r={result:undefined};queueMicrotask(()=>tx.oncomplete?.());return r;},
      });
      return tx;
     },
     close(){},
    };
    req.result=db;
    if(created)req.onupgradeneeded?.();
    req.onsuccess?.();
   });
   return req;
  },
 };
};

// Minimal OPFS + StorageManager mock
const makeStorage=({persistResult=true}={})=>{
 const files=new Map();
 let persisted=false;
 return{
  _files:files,
  async persisted(){return persisted;},
  async persist(){persisted=persistResult;return persisted;},
  async getDirectory(){
   return{
    async getFileHandle(name,{create=false}={}){
     if(!files.has(name)&&!create){const e=Error('not found');e.name='NotFoundError';throw e;}
     return{
      async getFile(){return{text:async()=>files.get(name)};},
      async createWritable(){
       let buf='';
       return{write:async t=>{buf=String(t);},close:async()=>{files.set(name,buf);},abort:async()=>{}};
      },
     };
    },
   };
  },
 };
};

const ride=(d,name='Crit')=>({name,date:new Date(d).toISOString(),t:600,dist:5000,up:40,av:210,np:220,kj:126,demo:false,segs:[],bike:'spectre'});

// 1. Mirroring writes to IDB + OPFS and rotates previous copy into mirror_prev
{
 const ls=makeLS({purse:{xp:500,spareChange:400,bikes:['spectre'],wheels:['aged50']},rides:[ride('2026-12-01')],stamps:['port']});
 const idb=makeIDB(),storage=makeStorage();
 const mirror=new SaveMirror({ls,idb,storage,debounceMs:10});
 const ok1=await mirror.mirror();
 assert.equal(ok1,true,'first mirror write succeeds');
 assert(storage._files.has(OPFS_FILE),'OPFS backup written');
 const kv=idb._dbs.get('cyclissimo').get('kv');
 assert(typeof kv.get(MIRROR_KEY)==='string','IDB mirror stored');
 assert.equal(verify(JSON.parse(kv.get(MIRROR_KEY))),'ok','mirrored save passes integrity check');

 // Add a second ride -> previous snapshot moves to mirror_prev
 ls.setItem(PREFIX+'rides',JSON.stringify([ride('2026-12-02'),ride('2026-12-01')]));
 ls.setItem(PREFIX+'purse',JSON.stringify({xp:900,spareChange:500,bikes:['spectre','five'],wheels:['aged50']}));
 await mirror.mirror();
 assert(typeof kv.get(PREV_KEY)==='string','previous mirror rotated to mirror_prev');
 assert.equal(parse(kv.get(PREV_KEY)).data.rides.length,1);
 assert.equal(parse(kv.get(MIRROR_KEY)).data.rides.length,2);

 // 2. Non-destructive protection: empty localStorage must NOT overwrite fuller IDB mirror
 ls.clear();
 assert(isStorageEmpty(ls));
 const blocked=await mirror.mirror();
 assert.equal(blocked,false,'refuses to overwrite fuller backup with empty localStorage');
 assert.equal(parse(kv.get(MIRROR_KEY)).data.rides.length,2,'IDB mirror preserved');

 // 3. Empty localStorage auto-recovery restores all progress
 const chk=await mirror.checkRecovery();
 assert.equal(chk.status,'empty');
 assert.equal(chk.backup.data.rides.length,2);
 const res=await mirror.restoreIfEmpty();
 assert.equal(res.restored,true);
 assert.equal(collect(ls).data.rides.length,2);
 assert.deepEqual(collect(ls).data.purse.bikes,['spectre','five']);

 // 4. Partial localStorage (settings kept, rides lost) reports 'partial' and does NOT silently overwrite
 ls.removeItem(PREFIX+'rides');
 ls.removeItem(PREFIX+'purse');
 ls.setItem(PREFIX+'settings',JSON.stringify({kg:72}));
 const partial=await mirror.restoreIfEmpty();
 assert.equal(partial.restored,false,'partial storage is not silently overwritten');
 assert.equal(partial.status,'partial');
 assert.equal(partial.backup.data.rides.length,2,'backup still returned for explicit user recovery');

 // 5. Corrupted IDB mirror falls back cleanly to mirror_prev / OPFS
 kv.set(MIRROR_KEY,'{corrupted-json');
 const best=await mirror.readBest();
 assert.equal(best.data.rides.length,2,'falls back to OPFS / prev backup when IDB mirror is corrupt');
}

// 6. Intentional reset suppresses stale recovery
{
 const ls=makeLS({purse:{xp:500,spareChange:400,bikes:['spectre']},rides:[ride('2026-12-01')]});
 const idb=makeIDB(),storage=makeStorage();
 const mirror=new SaveMirror({ls,idb,storage});
 await mirror.mirror();
 ls.clear();
 await mirror.markReset();
 const chk=await mirror.checkRecovery();
 assert.equal(chk.status,'none','intentional reset does not trigger stale recovery');
 assert.equal(chk.backup,null);
}

// 7. Persistent storage request + debounced schedule/flush
{
 const ls=makeLS({purse:{xp:200,spareChange:600,bikes:['spectre']}});
 const idb=makeIDB(),storage=makeStorage({persistResult:true});
 const mirror=new SaveMirror({ls,idb,storage,debounceMs:50});
 assert.equal(await mirror.checkPersisted(),false);
 assert.equal(await mirror.requestPersist(),true);
 mirror.schedule();
 mirror.schedule();
 await mirror.flush();
 const kv=idb._dbs.get('cyclissimo').get('kv');
 assert.equal(parse(kv.get(MIRROR_KEY)).data.purse.bikes[0],'spectre');
}

// 8. Cross-build persistence & merge simulation: Build A -> portable JSON -> Build B (new isolated origin)
{
 const buildA=makeLS({
  settings:{name:'Rider A',kg:68,ftp:265,units:'km',bike:'five'},
  purse:{xp:3200,spareChange:1150,bikes:['spectre','five'],wheels:['aged50','fourOhSure']},
  rides:[ride('2026-12-01','Valley Loop')],
  prs:{bigblue:{t:39.2,w:440,n:3,d:1}},
  pbs:{5:910,60:450},
  stamps:['port','moss'],
  kits:['port'],
  medals:{'race:front-crit':{m:1,c:[1,0,0],d:1}},
  training:{own:[{id:'t1',name:'Threshold',b:[[300,1]]}],n:{wake:2},best:{one:2},got:['draft'],ftp:[{d:'2026-12-01',t:'ramp',ftp:265}]},
 });
 const exported=JSON.stringify(collect(buildA));

 // Build B starts fresh (empty origin) and imports Build A's backup
 const buildB=makeLS({});
 apply(buildB,parse(exported));
 assert.deepEqual(collect(buildB).data,collect(buildA).data,'fresh new build restores 100% of progress');

 // Build C already rode a new ride & bought a gravel bike before importing Build A's backup -> merge keeps both!
 const buildC=makeLS({
  settings:{name:'Rider A',kg:68,ftp:270,units:'km',bike:'cumference'},
  purse:{xp:400,spareChange:300,bikes:['cumference'],wheels:['aged50']},
  rides:[ride('2026-12-05','New Build Ride')],
  stamps:['kettle'],
 });
 const merged=merge(collect(buildC),parse(exported));
 apply(buildC,merged);
 const final=collect(buildC).data;
 assert.equal(final.rides.length,2,'both builds rides kept');
 assert.deepEqual([...final.purse.bikes].sort(),['cumference','five','spectre'],'both builds bikes kept');
 assert.deepEqual([...final.stamps].sort(),['kettle','moss','port'],'both builds stamps kept');
 assert.equal(final.purse.xp,3200,'highest XP kept');
 assert.equal(final.settings.ftp,270,'newer build settings kept');
 assert.equal(final.training.own.length,1,'custom workouts preserved');
}

// 9. Legacy v1 Cycletropolis backup migrates & merges cleanly into v2 Grand Cyclissimo build
{
 const legacyV1=JSON.stringify({
  app:'cycletropolis',v:1,at:'2026-12-01T12:00:00.000Z',
  data:{settings:{bike:'regular',wh:{road:'aged'}},purse:{xp:1500,c:820,b:['regular','sfive'],w:['aged']},rides:[ride('2026-12-01','Legacy Ride')]},
 });
 const upgraded=parse(legacyV1);
 assert.equal(upgraded.app,'grand-cyclissimo');
 assert.equal(upgraded.v,2);
 assert.deepEqual(upgraded.data.purse.bikes,['spectre','five']);
 assert.equal(upgraded.data.purse.spareChange,820);
}

console.log('save-persistence ok');

// Durable local shadow backup for rider progress: IndexedDB rolling mirror (in the existing 'cyclismo' kv store)
// plus best-effort Origin Private File System (OPFS) mirror and Persistent Storage request.
// Keeps progress recoverable if localStorage is partially or completely lost, without touching file-picker folder state.
import {KEYS,PREFIX,collect,parse,apply,ahead,hasProgress} from './save.js';
import {LEGACY_MIRROR_FILES} from './renames.js';

export const DB_NAME='cyclismo',STORE_NAME='kv';
export const MIRROR_KEY='mirror',PREV_KEY='mirror_prev',RESET_KEY='mirror_reset',OPFS_FILE='cyclismo-mirror.json';

export function kvOp(mode,fn,idb=globalThis.indexedDB,name=DB_NAME){
 if(!idb)return Promise.resolve(undefined);
 return new Promise((res,rej)=>{
  const q=idb.open(name,1);
  q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(STORE_NAME))q.result.createObjectStore(STORE_NAME);};
  q.onerror=()=>rej(q.error);
  q.onsuccess=()=>{
   const d=q.result;
   let r;
   const t=d.transaction(STORE_NAME,mode);
   try{r=fn(t.objectStore(STORE_NAME));}catch(e){d.close();rej(e);return;}
   t.oncomplete=()=>{d.close();res(r?.result);};
   t.onerror=t.onabort=()=>{d.close();rej(t.error);};
  };
 });
}

async function writeOPFS(text,storage=globalThis.navigator?.storage){
 if(!storage?.getDirectory)return false;
 try{
  const root=await storage.getDirectory();
  const h=await root.getFileHandle(OPFS_FILE,{create:true});
  const w=await h.createWritable();
  try{await w.write(text);}catch(e){await w.abort().catch(()=>{});throw e;}
  await w.close();
  return true;
 }catch{return false;}
}

async function readOPFS(storage=globalThis.navigator?.storage){
 if(!storage?.getDirectory)return null;
 try{
  const root=await storage.getDirectory();
  for(const n of[OPFS_FILE,...LEGACY_MIRROR_FILES]){
   try{const h=await root.getFileHandle(n);return await(await h.getFile()).text();}catch{}
  }
  return null;
 }catch{return null;}
}

export function isStorageEmpty(ls){
 return KEYS.every(k=>ls.getItem(PREFIX+k)===null);
}

export class SaveMirror{
 constructor(o={}){
  this.ls=o.ls??globalThis.localStorage;
  this.idb=o.idb!==undefined?o.idb:globalThis.indexedDB;
  this.storage=o.storage!==undefined?o.storage:globalThis.navigator?.storage;
  this.isDur=o.isDur||(()=>false);
  this.debounceMs=o.debounceMs??400;
  this.undoKey=o.undoKey||'cyclismo.before-load';
  this.timer=null;
  this.busy=Promise.resolve();
  this.last=null;
  this.persisted=null;
  this.opfsOk=false;
 }

 kv(mode,fn){return kvOp(mode,fn,this.idb).catch(()=>undefined);}

 async checkPersisted(){
  try{
   if(this.storage?.persisted)this.persisted=await this.storage.persisted();
  }catch{}
  return this.persisted;
 }

 async requestPersist(){
  if(this.persisted===true)return true;
  try{
   if(this.storage?.persist)this.persisted=await this.storage.persist();
  }catch{}
  return this.persisted;
 }

 // Debounced mirror trigger for frequent progress writes
 schedule(){
  clearTimeout(this.timer);
  this.timer=setTimeout(()=>{this.timer=null;this.mirror();},this.debounceMs);
 }

 // Flush any pending debounced mirror write immediately
 flush(){
  if(this.timer){clearTimeout(this.timer);this.timer=null;}
  return this.mirror();
 }

 // Mirror current (or supplied) save into IndexedDB (+ rolling previous copy) and OPFS.
 // Refuses to overwrite a fuller backup with an emptier localStorage unless explicit=true (load/undo/reset).
 mirror(save=null,{explicit=false}={}){
  return this.busy=this.busy.then(()=>this._write(save,explicit)).catch(()=>false);
 }

 async _write(save,explicit){
  const cur=save||collect(this.ls);
  const rawPrev=await this.kv('readonly',s=>s.get(MIRROR_KEY));
  let prev=null;
  if(typeof rawPrev==='string')try{prev=parse(rawPrev);}catch{}
  if(!explicit&&prev&&ahead(prev,cur,this.isDur))return false;
  if(!explicit&&!hasProgress(cur)&&!prev)return false;
  const text=JSON.stringify(cur);
  if(rawPrev===text&&!explicit)return true;
  await this.kv('readwrite',s=>{
   if(typeof rawPrev==='string'&&rawPrev!==text)s.put(rawPrev,PREV_KEY);
   s.put(text,MIRROR_KEY);
   if(hasProgress(cur)||explicit)s.delete(RESET_KEY);
  });
  this.last=cur.at;
  this.opfsOk=await writeOPFS(text,this.storage);
  return true;
 }

 // Mark an intentional reset so old backups are not treated as data loss
 markReset(){
  if(this.timer){clearTimeout(this.timer);this.timer=null;}
  return this.busy=this.busy.then(async()=>{
   const cur=collect(this.ls);
   const text=JSON.stringify(cur);
   await this.kv('readwrite',s=>{
    s.put(Date.now(),RESET_KEY);
    s.put(text,MIRROR_KEY);
    s.delete(PREV_KEY);
   });
   await writeOPFS(text,this.storage);
   this.last=cur.at;
  }).catch(()=>{});
 }

 // Return the strongest valid backup snapshot from IDB (current/previous) and OPFS
 async readBest({includeOPFS=true}={}){
  const [mRaw,pRaw,oRaw]=await Promise.all([
   this.kv('readonly',s=>s.get(MIRROR_KEY)),
   this.kv('readonly',s=>s.get(PREV_KEY)),
   includeOPFS?readOPFS(this.storage):Promise.resolve(null),
  ]);
  const candidates=[];
  for(const raw of[mRaw,pRaw,oRaw]){
   if(typeof raw!=='string')continue;
   try{candidates.push(parse(raw));}catch{}
  }
  if(!candidates.length)return null;
  return candidates.reduce((best,c)=>{
   if(!best)return c;
   if(ahead(c,best,this.isDur)&&!ahead(best,c,this.isDur))return c;
   if(ahead(best,c,this.isDur)&&!ahead(c,best,this.isDur))return best;
   return c.at>best.at?c:best;
  },null);
 }

 // Inspect localStorage against durable backups without mutating localStorage
 async checkRecovery(){
  const resetAt=await this.kv('readonly',s=>s.get(RESET_KEY));
  const cur=collect(this.ls);
  if(resetAt&&!hasProgress(cur))return{status:'none',backup:null};
  // Only consult OPFS if IDB has a record or IDB is unavailable; prevents stale OPFS from interfering when IDB was intentionally wiped
  const hasIdb=await this.kv('readonly',s=>s.get(MIRROR_KEY));
  const backup=await this.readBest({includeOPFS:!!hasIdb||!this.idb});
  if(!backup||!hasProgress(backup)||!ahead(backup,cur,this.isDur))return{status:'ok',backup:null};
  const empty=isStorageEmpty(this.ls)&&!this.ls.getItem(this.undoKey);
  return{status:empty?'empty':'partial',backup};
 }

 // Auto-restore ONLY when localStorage is completely empty and an IDB backup exists (safe for pre-boot recovery)
 async restoreIfEmpty(){
  const r=await this.checkRecovery();
  if(r.status!=='empty'||!r.backup)return{restored:false,backup:r.backup,status:r.status};
  apply(this.ls,r.backup);
  return{restored:true,backup:r.backup,status:'restored'};
 }
}

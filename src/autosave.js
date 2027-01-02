// Autosave: when a ride ends, or the rider leaves the shop or garage with something changed, the whole save goes to one file in a folder the rider picked, with a wheel turning in the corner.
// Progress is always kept in the browser (localStorage + IndexedDB rolling mirror) as well. The save file is what survives new builds, a cleared browser, or a new computer.
import {KEYS,collect,parse,apply,about,ahead,merge,heal,hasProgress} from './save.js';
import {LEGACY_SAVE_FILES,LEGACY_DBS} from './renames.js';
import {SaveMirror,kvOp,MIRROR_KEY,PREV_KEY,RESET_KEY} from './save-mirror.js';
export const FILE='Grand Cyclismo save.json',UNDO='cyclismo.before-load';
const WHEEL=`<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="5"/><g stroke="currentColor" stroke-width="1.800">${Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return`<path d="M24 24L${(24+18*Math.cos(a)).toFixed(1)} ${(24+18*Math.sin(a)).toFixed(1)}"/>`;}).join('')}</g><circle cx="24" cy="24" r="4" fill="currentColor"/><path d="M24 4a20 20 0 0117.300 10" fill="none" stroke="#ff6f59" stroke-width="5"/></svg>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),wait=ms=>new Promise(r=>setTimeout(r,ms));
const KEY_SET=new Set(KEYS);
// the picked folder is remembered in IndexedDB, the one place a folder can be kept
const db=(mode,f,name)=>kvOp(mode,f,globalThis.indexedDB,name);

const summaryLine=(label,q)=>{
 const a=about(q);
 const parts=[`level ${a.level}`,`${a.spareChange.toLocaleString('en-US')} Spare Change`];
 if(a.bikes)parts.push(`${a.bikes} ${a.bikes===1?'bike':'bikes'}`);
 parts.push(`${a.rides} ${a.rides===1?'ride':'rides'}`);
 parts.push(`${a.prs} PRs`);
 if(a.medals)parts.push(`${a.medals} ${a.medals===1?'medal':'medals'}`);
 if(a.last)parts.push(`last ride ${new Date(a.last).toLocaleDateString()}`);
 return`<p><b>${esc(label)}:</b> ${parts.join(', ')}</p>`;
};

// Three-way modal rendered directly when both browser and incoming save hold unique progress
const askMerge=(title,html,no='Cancel')=>new Promise(res=>{
 const m=document.createElement('div');
 m.className='modal';
 m.innerHTML=`<div class="card" role="dialog" aria-label="${esc(title)}"><h2>${esc(title)}</h2>${html}<div class="row"><button class="btn go" data-m>Merge both</button><button class="btn q" data-y>Replace</button><button class="btn q" data-x>${esc(no)}</button></div></div>`;
 document.body.append(m);
 const end=v=>{m.remove();res(v);};
 m.querySelector('[data-m]').onclick=()=>end('merge');
 m.querySelector('[data-y]').onclick=()=>end('replace');
 m.querySelector('[data-x]').onclick=()=>end('cancel');
 m.querySelector('[data-m]').focus();
});

// a folder or mirror saved before the game was renamed is remembered under the old name: bring it across
async function oldFolder(){
 if(typeof indexedDB==='undefined'||typeof indexedDB.databases!=='function')return;
 if(await db('readonly',s=>s.get('renamed')))return;
 const existing=await indexedDB.databases();
 const previous=LEGACY_DBS.find(name=>existing.some(d=>d.name===name));
 if(!previous)return;
 for(const key of ['dir','wrote',MIRROR_KEY,PREV_KEY,RESET_KEY]){
  if(await db('readonly',s=>s.get(key))!==undefined)continue;
  const value=await db('readonly',s=>s.get(key),previous);
  if(value!==undefined)await db('readwrite',s=>s.put(value,key));
 }
 await db('readwrite',s=>s.put(true,'renamed'));
}
export class Autosave{
 // o: {isDur(id), changed(), confirm(title,html,yes,no) -> Promise<boolean>}
 constructor(o){
  this.o=o;this.dir=null;this.ok=false;this.last=null;this.err='';this.notice='';this.lost=false;
  this.dirty=false;this.folderSave=null;this.backupSave=null;this.persisted=null;
  this.can='showDirectoryPicker'in window;this.busy=Promise.resolve();
  this.mirror=new SaveMirror({isDur:o.isDur,undoKey:UNDO});
  this.ready=this._boot().catch(()=>{});
  this._onHide=()=>{if(document.visibilityState==='hidden')this.flush();};
  this._onPageHide=()=>{this.flush();};
  this._onDrag=e=>{if(!document.querySelector('[data-sv=open]'))return;if(e.dataTransfer?.types?.includes('Files'))e.preventDefault();};
  this._onDrop=async e=>{if(!document.querySelector('[data-sv=open]'))return;const f=e.dataTransfer?.files?.[0];if(!f)return;e.preventDefault();try{if(f.size>8e6)throw Error('That file is not a Grand Cyclismo save.');await this.importText(await f.text());}catch(err){this.err=err.message;this.o.changed();}};
  document.addEventListener('visibilitychange',this._onHide);
  addEventListener('pagehide',this._onPageHide);
  addEventListener('dragover',this._onDrag);
  addEventListener('drop',this._onDrop);
 }

 async _boot(){
  await oldFolder().catch(()=>{});
  const [d,persisted]=await Promise.all([db('readonly',s=>s.get('dir')).catch(()=>null),this.mirror.checkPersisted()]);
  this.persisted=persisted;
  if(d){
   this.dir=d;
   this.ok=await d.queryPermission({mode:'readwrite'})==='granted';
   if(this.ok){
    try{
     const t=await this.read();
     if(t){const s=parse(t);if(ahead(s,collect(localStorage),this.o.isDur))this.folderSave=s;}
    }catch{}
   }
  }
  const rec=await this.mirror.checkRecovery().catch(()=>({status:'ok',backup:null}));
  if(rec.backup&&!this.folderSave)this.backupSave=rec.backup;
  // Seed mirror if localStorage already has progress and mirror is behind/missing
  if(hasProgress(collect(localStorage)))this.mirror.mirror().catch(()=>{});
  this.o.changed();
 }

 // Called when any progress key is written to localStorage: debounces IDB mirror + marks dirty for folder sync
 touch(key){
  if(key&&!KEY_SET.has(key))return;
  this.dirty=true;
  this.mirror.schedule();
 }

 // Flush pending browser backup and (if folder permission is already granted without prompting) quiet folder sync
 flush(){
  const p=this.mirror.flush();
  if(!this.dirty||!this.dir||!this.ok)return p;
  this.dirty=false;
  return this.busy=this.busy.then(async()=>{
   await this.ready;
   if(this.dir&&await this.allowed(false))await this.write();
  }).catch(()=>{});
 }

 // Called on intentional reset so old mirror backups do not re-prompt
 onReset(){
  this.dirty=false;this.folderSave=null;this.backupSave=null;this.lost=false;
  return Promise.all([this.mark(null),this.mirror.markReset()]);
 }
 // Chrome forgets the permission when the game closes, unless the rider chose "Allow on every visit". Asking needs a recent click
 async allowed(ask){if(!this.dir)return this.ok=false;const m={mode:'readwrite'};let p=await this.dir.queryPermission(m);if(p!=='granted'&&ask)try{p=await this.dir.requestPermission(m);}catch{}return this.ok=p==='granted';}
 // a ride ended, or something changed in the shop or garage. Saves that come close together wait their turn
 save(){return this.busy=this.busy.then(()=>this.run());}
 async run(){this.spin('Saving');const t=performance.now();let msg='Saved';this.notice='';try{await this.ready;this.err='';await this.mirror.mirror(collect(localStorage));this.mirror.requestPersist().then(p=>{this.persisted=p;}).catch(()=>{});
   if(!this.dir)msg='Saved in this browser';
   else if(await this.allowed(true)){await this.write();this.dirty=false;this.folderSave=null;if(this.lost)msg='Saved. This browser lost progress, see Options';}
   else{this.err='Chrome needs your OK to use the save folder again.';msg='Saved in this browser only';}}
  catch(e){this.err=e.name==='NotFoundError'?'The save folder is gone. Pick it again.':`The save file could not be written (${e.message}).`;msg='Saved in this browser only';}
  await wait(Math.max(0,1500-(performance.now()-t)));this.spin(msg,true);this.o.changed();}
 // the game had another name for a while: a save from then is read when there is no newer one
  async read(){for(const n of[FILE,...LEGACY_SAVE_FILES])try{return await(await(await this.dir.getFileHandle(n)).getFile()).text();}catch(e){if(e.name!=='NotFoundError')throw e;}return null;}
 async put(name,text){const h=await this.dir.getFileHandle(name,{create:true}),w=await h.createWritable();try{await w.write(text);}catch(e){await w.abort().catch(()=>{});throw e;}await w.close();}
 // The file may hold progress this browser does not have. If this browser wrote that file itself, its own progress has been lost: Chrome
 // sometimes opens a game file with empty storage (see keep.js). The file then stays the good one and only gains the new ride.
 // Otherwise it came from another computer or a cleared browser, and a dated copy is kept. pick: the rider has just chosen this folder
 async write(pick){let mine=collect(localStorage);const old=await this.read(),wrote=await db('readonly',s=>s.get('wrote')).catch(()=>null);this.lost=false;if(old){let o=null,keep=true;try{o=parse(old);keep=ahead(o,mine,this.o.isDur);}catch{}
    if(keep&&o&&!pick&&wrote===o.at){mine=heal(mine,o,this.o.isDur);this.lost=true;}else if(keep)await this.put(`Grand Cyclismo save, kept ${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.json`,old);}
  await this.put(FILE,JSON.stringify(mine));this.last=mine.at;this.dirty=false;this.folderSave=null;if(!this.lost)this.backupSave=null;await this.mark(mine.at);await this.mirror.mirror(mine,{explicit:true});}
 // which save this browser wrote last. Loading or undoing one clears it, so going back on purpose is not taken for a loss
 mark(v){return db('readwrite',s=>s.put(v,'wrote')).catch(()=>{});}
 async back(){try{if(await this.allowed(true)){const t=await this.read();if(t)await this.load(parse(t),'Bring your progress back?');}}catch(e){this.err=e.message;}this.o.changed();}
 async sync(){try{if(this.folderSave)await this.load(this.folderSave,'Newer save in your folder');else await this.back();}catch(e){this.err=e.message;}this.o.changed();}
 async recover(){try{if(this.backupSave)await this.load(this.backupSave,'Recover browser backup?');}catch(e){this.err=e.message;}this.o.changed();}
 async saveNow(){await this.save();if(!this.err&&!this.lost)this.notice=this.dir?'Saved to your folder.':'Saved in this browser.';this.o.changed();}
 async choose(){let d;try{d=await showDirectoryPicker({id:'cyclismo',mode:'readwrite',startIn:'documents'});}catch(e){if(e.name==='AbortError')return;this.err=e.message;this.o.changed();return;}
  this.dir=d;this.ok=true;this.err='';this.notice='';this.folderSave=null;await db('readwrite',s=>s.put(d,'dir')).catch(()=>{});this.mirror.requestPersist().then(p=>{this.persisted=p;}).catch(()=>{});
  try{const t=await this.read();if(t){let s=null;try{s=parse(t);}catch{}if(s&&ahead(s,collect(localStorage),this.o.isDur)&&await this.load(s,'There is already a save in this folder','Keep what I have here'))return;}await this.write(true);}catch(e){this.err=`The save file could not be written (${e.message}).`;}this.o.changed();}
 async again(){if(await this.allowed(true))try{await this.write();this.err='';this.notice='';}catch(e){this.err=e.message;}this.o.changed();}
 // read a save from any file, show what is in it, and merge or replace this browser's progress with it
 open(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{if(f.size>8e6)throw Error('That file is not a Grand Cyclismo save.');await this.importText(await f.text());}catch(e){this.err=e.message;this.o.changed();}};i.click();}
 async importText(text){const s=parse(text);await this.load(s,'Load this save?');}
 async load(s,title,no='Cancel'){
  const now=collect(localStorage);
  const both=hasProgress(now)&&ahead(now,s,this.o.isDur);
  let target=s;
  if(both){
   const choice=await askMerge(title,`${summaryLine('The save',s)}${summaryLine('This browser',now)}<p>Both have progress the other does not. <b>Merge both</b> keeps every ride, bike, PR, stamp, kit and medal from both. <b>Replace</b> overwrites this browser (you can undo it under Options, Save file).</p>`,no);
   if(choice==='cancel')return false;
   if(choice==='merge')target=merge(now,s,this.o.isDur);
  }else{
   if(!await this.o.confirm(title,`${summaryLine('The save',s)}${summaryLine('This browser',now)}<p>Loading replaces what is in this browser. You can undo it under Options, Save file.</p>`,'Load the save',no))return false;
  }
  localStorage.setItem(UNDO,JSON.stringify(now));
  apply(localStorage,target);
  await this.mirror.mirror(target,{explicit:true});
  await this.mark(null);
  location.reload();
  return true;
 }
 async undo(){const t=localStorage.getItem(UNDO);if(!t)return;const prev=parse(t);apply(localStorage,prev);localStorage.removeItem(UNDO);await this.mirror.mirror(prev,{explicit:true});await this.mark(null);location.reload();}
 copy(){const cur=collect(localStorage);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(cur)],{type:'application/json'}));a.download=FILE;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);this.err='';this.notice='Backup downloaded. Keep this file to move your progress to a new build.';this.mirror.mirror(cur).catch(()=>{});this.o.changed();}
 spin(t,done){let e=document.querySelector('#saving');if(!e){e=document.createElement('div');e.id='saving';e.setAttribute('role','status');document.body.append(e);}e.innerHTML=WHEEL+`<span>${t}</span>`;e.className=done?'on done':'on';clearTimeout(this.off);if(done)this.off=setTimeout(()=>e.classList.remove('on'),2200);}
 // the Save file page in Options
 html(){
  const cur=about(collect(localStorage));
  const undo=localStorage.getItem(UNDO)?'<button class="btn q sm" data-sv="undo">Undo the last load</button>':'';
  const b=(k,t,q=1)=>`<button class="btn ${q?'q ':''}sm" data-sv="${k}">${t}</button>`;
  const D=this.last&&new Date(this.last);
  const fA=this.folderSave&&about(this.folderSave);
  const bA=this.backupSave&&about(this.backupSave);
  const stats=[`${cur.bikes} ${cur.bikes===1?'bike':'bikes'}`,`${cur.rides} ${cur.rides===1?'ride':'rides'}`,`${cur.prs} PRs`,`${cur.medals} ${cur.medals===1?'medal':'medals'}`,`${cur.stamps} ${cur.stamps===1?'stamp':'stamps'}`].join(' · ');
  const tiers=['Browser storage','IndexedDB backup',...(this.persisted?['Persistent']:[]),...(this.dir&&this.ok?['Auto-sync folder']:[])].join(' · ');
  return`<div class="svf"><small>Your progress</small><b>Level ${cur.level} · ${cur.spareChange.toLocaleString('en-US')} Spare Change</b><span>${stats}</span></div>
  <div class="svf"><small>Save folder</small><b>${!this.can?'Not in this browser':this.dir?esc(this.dir.name):'No folder yet'}</b><span>${!this.can?'This browser cannot auto-sync to a folder. Use Download backup below to keep a portable file across builds.':!this.dir?'Pick a folder once and the game auto-saves there, so your progress carries straight into new builds.':this.ok?esc(FILE):'Chrome will ask for your OK at the next save. Choose Allow on every visit to stop it asking.'}</span><div class="row">${this.can?`${this.dir&&!this.ok?b('again','Allow',0):''}${b('choose',this.dir?'Change location':'Choose a folder',this.dir)}${this.dir&&this.ok?b('now','Save now'):''}`:''}${b('copy','Download backup')}${b('open','Load a save file')}${undo}</div></div>
  ${this.err?`<div class="err">${esc(this.err)}</div>`:''}
  ${this.notice?`<div class="err ok">${esc(this.notice)}</div>`:''}
  ${this.lost?'<div class="err">This browser lost some of your progress, but the save file still has it. <button class="lnk" data-sv="back">Bring it back</button></div>':''}
  ${!this.lost&&fA?`<div class="err ok">Your save folder has newer progress (level ${fA.level}, ${fA.rides} ${fA.rides===1?'ride':'rides'}, ${fA.bikes} ${fA.bikes===1?'bike':'bikes'}). <button class="lnk" data-sv="sync">Load or merge it</button></div>`:''}
  ${!this.lost&&!fA&&bA?`<div class="err">A browser backup has more progress (level ${bA.level}, ${bA.rides} ${bA.rides===1?'ride':'rides'}, ${bA.bikes} ${bA.bikes===1?'bike':'bikes'}). <button class="lnk" data-sv="recover">Recover it</button></div>`:''}
  <div class="svf"><small>Protection</small><b>${D?`Last synced ${D.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`:this.dir?'Not yet synced this visit':'Saved in this browser'}</b><span>${tiers}. Saves after rides and bike shop or garage changes.</span></div>
  <p class="hint">One file holds your level, Spare Change, bikes, wheels, PRs, medals, stamps, kits, custom workouts, settings and last 60 rides. To carry progress into a new build of Grand Cyclismo, link the same save folder or click Download backup, then load it in the new build — if both have progress, you can merge them.</p>`;
 }
 click(k){this[{choose:'choose',again:'again',open:'open',undo:'undo',back:'back',copy:'copy',now:'saveNow',sync:'sync',recover:'recover'}[k]]?.();}
}

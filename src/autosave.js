// Autosave: when a ride ends, or the rider leaves the shop or garage with something changed, the whole save goes to one file in a folder the rider picked, with a wheel turning in the corner.
// Progress is always in the browser as well. The file is what survives a cleared browser or a new computer.
import {collect,parse,apply,about,ahead,heal} from './save.js';
import {OLD_FILE,OLD_DB} from './renames.js';
export const FILE='Grand Cyclissimo save.json',UNDO='cyclissimo.before-load';
const WHEEL=`<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" stroke-width="5"/><g stroke="currentColor" stroke-width="1.800">${Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return`<path d="M24 24L${(24+18*Math.cos(a)).toFixed(1)} ${(24+18*Math.sin(a)).toFixed(1)}"/>`;}).join('')}</g><circle cx="24" cy="24" r="4" fill="currentColor"/><path d="M24 4a20 20 0 0117.300 10" fill="none" stroke="#ff6f59" stroke-width="5"/></svg>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),wait=ms=>new Promise(r=>setTimeout(r,ms));
// the picked folder is remembered in IndexedDB, the one place a folder can be kept
const db=(mode,f,name='cyclissimo')=>new Promise((res,rej)=>{const q=indexedDB.open(name,1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onerror=()=>rej(q.error);q.onsuccess=()=>{const d=q.result,t=d.transaction('kv',mode),r=f(t.objectStore('kv'));t.oncomplete=()=>{d.close();res(r.result);};t.onerror=t.onabort=()=>{d.close();rej(t.error);};};});

// a folder picked before the game was renamed is remembered under the old name: bring it across
async function oldFolder(){if(await db('readonly',s=>s.get('dir'))||!(await indexedDB.databases()).some(d=>d.name===OLD_DB))return;for(const k of['dir','wrote']){const v=await db('readonly',s=>s.get(k),OLD_DB);if(v!==undefined)await db('readwrite',s=>s.put(v,k));}}
export class Autosave{
 // o: {isDur(id), changed(), confirm(title,html,yes,no) -> Promise<boolean>}
 constructor(o){this.o=o;this.dir=null;this.ok=false;this.last=null;this.err='';this.can='showDirectoryPicker'in window;this.busy=Promise.resolve();
  this.ready=oldFolder().catch(()=>{}).then(()=>db('readonly',s=>s.get('dir'))).then(async d=>{if(d){this.dir=d;this.ok=await d.queryPermission({mode:'readwrite'})==='granted';this.o.changed();}}).catch(()=>{});}
 // Chrome forgets the permission when the game closes, unless the rider chose "Allow on every visit". Asking needs a recent click
 async allowed(ask){if(!this.dir)return this.ok=false;const m={mode:'readwrite'};let p=await this.dir.queryPermission(m);if(p!=='granted'&&ask)try{p=await this.dir.requestPermission(m);}catch{}return this.ok=p==='granted';}
 // a ride ended, or something changed in the shop or garage. Saves that come close together wait their turn
 save(){return this.busy=this.busy.then(()=>this.run());}
 async run(){this.spin('Saving');const t=performance.now();let msg='Saved';try{await this.ready;this.err='';if(!this.dir)msg='Saved in this browser';else if(await this.allowed(true)){await this.write();if(this.lost)msg='Saved. This browser lost progress, see Options';}else{this.err='Chrome needs your OK to use the save folder again.';msg='Saved in this browser only';}}
  catch(e){this.err=e.name==='NotFoundError'?'The save folder is gone. Pick it again.':`The save file could not be written (${e.message}).`;msg='Saved in this browser only';}
  await wait(Math.max(0,1500-(performance.now()-t)));this.spin(msg,true);this.o.changed();}
 // the game had another name for a while: a save from then is read when there is no newer one
 async read(){for(const n of[FILE,OLD_FILE])try{return await(await(await this.dir.getFileHandle(n)).getFile()).text();}catch(e){if(e.name!=='NotFoundError')throw e;}return null;}
 async put(name,text){const h=await this.dir.getFileHandle(name,{create:true}),w=await h.createWritable();try{await w.write(text);}catch(e){await w.abort().catch(()=>{});throw e;}await w.close();}
 // The file may hold progress this browser does not have. If this browser wrote that file itself, its own progress has been lost: Chrome
 // sometimes opens a game file with empty storage (see keep.js). The file then stays the good one and only gains the new ride.
 // Otherwise it came from another computer or a cleared browser, and a dated copy is kept. pick: the rider has just chosen this folder
 async write(pick){let mine=collect(localStorage);const old=await this.read(),wrote=await db('readonly',s=>s.get('wrote')).catch(()=>null);this.lost=false;if(old){let o=null,keep=true;try{o=parse(old);keep=ahead(o,mine);}catch{}
   if(keep&&o&&!pick&&wrote===o.at){mine=heal(mine,o,this.o.isDur);this.lost=true;}else if(keep)await this.put(`Grand Cyclissimo save, kept ${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.json`,old);}
  await this.put(FILE,JSON.stringify(mine));this.last=mine.at;await this.mark(mine.at);}
 // which save this browser wrote last. Loading or undoing one clears it, so going back on purpose is not taken for a loss
 mark(v){return db('readwrite',s=>s.put(v,'wrote')).catch(()=>{});}
 async back(){try{if(await this.allowed(true)){const t=await this.read();if(t)await this.load(parse(t),'Bring your progress back?');}}catch(e){this.err=e.message;}this.o.changed();}
 async choose(){let d;try{d=await showDirectoryPicker({id:'cyclissimo',mode:'readwrite',startIn:'documents'});}catch(e){if(e.name==='AbortError')return;this.err=e.message;this.o.changed();return;}
  this.dir=d;this.ok=true;this.err='';await db('readwrite',s=>s.put(d,'dir')).catch(()=>{});
  try{const t=await this.read();if(t){let s=null;try{s=parse(t);}catch{}if(s&&ahead(s,collect(localStorage))&&await this.load(s,'There is already a save in this folder','Keep what I have here'))return;}await this.write(true);}catch(e){this.err=`The save file could not be written (${e.message}).`;}this.o.changed();}
 async again(){if(await this.allowed(true))try{await this.write();this.err='';}catch(e){this.err=e.message;}this.o.changed();}
 // read a save from any file, show what is in it, and replace this browser's progress with it
 open(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{if(f.size>8e6)throw Error('That file is not a Grand Cyclismo save.');await this.load(parse(await f.text()),'Load this save?');}catch(e){this.err=e.message;this.o.changed();}};i.click();}
 async load(s,title,no='Cancel'){const now=collect(localStorage),L=(n,q)=>{const a=about(q);return`<p><b>${n}:</b> level ${a.level}, ${a.spareChange.toLocaleString('en-US')} Spare Change, ${a.rides} ${a.rides===1?'ride':'rides'}, ${a.prs} PRs${a.last?`, last ride ${new Date(a.last).toLocaleDateString()}`:''}</p>`;};
  if(!await this.o.confirm(title,`${L('The save',s)}${L('This browser',now)}<p>Loading replaces what is in this browser. You can undo it under Options, Save file.</p>`,'Load the save',no))return false;
  localStorage.setItem(UNDO,JSON.stringify(now));apply(localStorage,s);await this.mark(null);location.reload();return true;}
 async undo(){const t=localStorage.getItem(UNDO);if(!t)return;apply(localStorage,parse(t));localStorage.removeItem(UNDO);await this.mark(null);location.reload();}
 copy(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(collect(localStorage))],{type:'application/json'}));a.download=FILE;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);}
 spin(t,done){let e=document.querySelector('#saving');if(!e){e=document.createElement('div');e.id='saving';e.setAttribute('role','status');document.body.append(e);}e.innerHTML=WHEEL+`<span>${t}</span>`;e.className=done?'on done':'on';clearTimeout(this.off);if(done)this.off=setTimeout(()=>e.classList.remove('on'),2200);}
 // the Save file page in Options
 html(){const undo=localStorage.getItem(UNDO)?'<button class="btn q sm" data-sv="undo">Undo the last load</button>':'',b=(k,t,q=1)=>`<button class="btn ${q?'q ':''}sm" data-sv="${k}">${t}</button>`,D=this.last&&new Date(this.last);
  return`<div class="svf"><small>Location</small><b>${!this.can?'Not in this browser':this.dir?esc(this.dir.name):'No folder yet'}</b><span>${!this.can?'This browser cannot save to a folder by itself. Use Google Chrome on a computer, or download a copy.':!this.dir?'Pick a folder and the game saves your progress there by itself.':this.ok?esc(FILE):'Chrome will ask for your OK at the next save. Choose Allow on every visit to stop it asking.'}</span><div class="row">${this.can?`${this.dir&&!this.ok?b('again','Allow',0):''}${b('choose',this.dir?'Change location':'Choose a folder',this.dir)}`:b('copy','Download a copy')}${b('open','Load a save file')}${undo}</div></div>
  ${this.err?`<div class="err">${esc(this.err)}</div>`:''}${this.lost?'<div class="err">This browser lost some of your progress, but the save file still has it. <button class="lnk" data-sv="back">Bring it back</button></div>':''}
  ${this.dir?`<div class="svf"><small>Last saved</small><b>${D?`Today, ${D.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`:'Not yet this visit'}</b><span>Saves after every ride, and when you leave the Bike Shop or Garage with something changed.</span></div>`:''}
  <p class="hint">One file holds your level, Spare Change, bikes, PRs, stamps, kits, settings and last 60 rides. Load it on another computer to carry on there. In a folder that syncs, such as iCloud Drive or Google Drive, it is a backup too.</p>`;}
 click(k){this[{choose:'choose',again:'again',open:'open',undo:'undo',back:'back',copy:'copy'}[k]]?.();}
}

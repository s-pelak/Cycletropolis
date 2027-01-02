// The whole of a rider's progress as one save: what is in it, reading one back, schema migration, and joining two together.
// Used by the save file (autosave.js), browser mirror (save-mirror.js), and cloud saves (online/account.js). No page or browser code here, so it runs in the tests.
import {levelOf,START_CHANGE} from './purse.js';
import {modernize,LEGACY_APPS} from './renames.js';
export const VERSION=2,APP='grand-cyclismo',PREFIX='cyclismo.';
// Every key the game keeps in the browser is in one of these two lists. test/save.mjs fails when a new one is in neither.
export const KEYS=['settings','purse','rides','prs','pbs','done','stamps','eggs','kits','wear','padmap','trio','rode-cloud','serial','tricks','trickn','medals','races','training'];
export const NOT_SAVED=['trlog','devices','ant','profiles','intro']; // the trainer log, the remembered Bluetooth devices and having seen the opening film only mean something on this computer
const SETS=['done','stamps','eggs','kits','rode-cloud'];
// Schema upgrade steps keyed by source version (e.g. {1: s => ({...s, v: 2, data: ...})}).
export const MIGRATIONS={};

/* ---- deterministic integrity fingerprint (canonical JSON + dual FNV-1a 32-bit -> 16 hex chars) ---- */
const canonical=v=>{
 if(v===null||typeof v!=='object')return JSON.stringify(v);
 if(Array.isArray(v))return'['+v.map(x=>x===undefined?'null':canonical(x)).join(',')+']';
 return'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
};
export function fingerprint(data){
 const str=canonical(data);let h1=0x811c9dc5,h2=0x01000193;
 for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,0x01000193);h2=Math.imul(h2^(c+i),0x85ebca6b);}
 return(h1>>>0).toString(16).padStart(8,'0')+(h2>>>0).toString(16).padStart(8,'0');
}
export function verify(raw){
 if(!isO(raw)||!isO(raw.data))return'mismatch';
 const h=raw.meta?.hash;
 if(typeof h!=='string'||!h)return'none';
 return h===fingerprint(raw.data)?'ok':'mismatch';
}

export function collect(ls,at=new Date()){const data={};for(const k of KEYS){const v=ls.getItem(PREFIX+k);if(v!==null)try{data[k]=JSON.parse(v);}catch{}}return{app:APP,v:VERSION,at:at.toISOString(),meta:{hash:fingerprint(data)},data};}
// replaces everything: a key the save does not have is cleared. All or nothing: a full browser store puts the old values back
export function apply(ls,save){const old=KEYS.map(k=>[k,ls.getItem(PREFIX+k)]);try{for(const k of KEYS)if(save.data[k]===undefined)ls.removeItem(PREFIX+k);else ls.setItem(PREFIX+k,JSON.stringify(save.data[k]));}catch(e){for(const [k,v] of old)v===null?ls.removeItem(PREFIX+k):ls.setItem(PREFIX+k,v);throw e;}}

/* ---- reading a save that came from a file or the network: keep only what the game understands ---- */
const num=(v,d=0)=>Number.isFinite(v)?v:d,pos=v=>Math.max(0,num(v)),isO=v=>!!v&&typeof v==='object'&&!Array.isArray(v),arr=v=>Array.isArray(v)?v:[];
const ID=/^[\w+.:-]{1,64}$/,ids=v=>[...new Set(arr(v).filter(x=>typeof x==='string'&&ID.test(x)))];
const map=(o,f)=>{const r={};if(isO(o))for(const k of Object.keys(o))if(ID.test(k)&&k!=='__proto__'){const v=f(o[k]);if(v!==undefined)r[k]=v;}return r;};
// Free text goes into the page in places, so markup is taken out of all of it. Names are escaped where they are shown and stay as typed
const deep=(v,k,n=0)=>typeof v==='string'?(k==='name'?v.slice(0,80):v.replace(/[<>"]/g,'').slice(0,400)):typeof v==='number'?num(v):typeof v==='boolean'||v===null?v:n>6?undefined:Array.isArray(v)?v.slice(0,2000).map(x=>deep(x,'',n+1)):isO(v)?Object.fromEntries(Object.keys(v).filter(q=>/^[^<>"]{1,64}$/.test(q)&&q!=='__proto__').map(q=>[q,deep(v[q],q,n+1)])):undefined;
const CLEAN={
 settings:v=>isO(v)?deep(v):undefined,
 purse:v=>isO(v)?{...deep(v),xp:pos(v.xp),spareChange:pos(v.spareChange),...(v.wheels?{wheels:ids(v.wheels)}:{}),...(v.bikes?{bikes:ids(v.bikes)}:{})}:undefined,
 rides:v=>arr(v).filter(r=>isO(r)&&!isNaN(Date.parse(r.date))).slice(0,60).map(r=>({name:String(r.name??'Ride').slice(0,80),date:new Date(r.date).toISOString(),...Object.fromEntries(['t','dist','up','av','np','kj'].map(k=>[k,pos(r[k])])),demo:!!r.demo,segs:arr(r.segs).filter(q=>Array.isArray(q)&&ID.test(q[0])).map(q=>[q[0],pos(q[1]),pos(q[2]),q[3]?1:0]),...(ID.test(r.bike)?{bike:r.bike}:{})})),
 prs:v=>map(v,p=>isO(p)&&p.t>0?{t:num(p.t),w:pos(p.w),n:pos(p.n)||1,d:pos(p.d)}:undefined),
 pbs:v=>map(v,w=>w>0&&Number.isFinite(w)?w:undefined),
 wear:v=>map(v,w=>isO(w)?deep(w):undefined),padmap:v=>isO(v)?deep(v):undefined,tricks:v=>isO(v)?deep(v):undefined,
 medals:v=>map(v,q=>isO(q)&&[1,2,3].includes(q.m)?{m:q.m,c:[0,1,2].map(i=>pos(arr(q.c)[i])),d:pos(q.d),...(q.l?{l:pos(q.l)}:{})}:undefined),
 races:v=>map(v,q=>isO(q)?deep(q):undefined),training:v=>isO(v)?deep(v):undefined,
 trio:pos,serial:pos,trickn:pos,...Object.fromEntries(SETS.map(k=>[k,ids]))};
export function clean(data){const o={};if(isO(data))for(const k of KEYS)if(data[k]!==undefined&&data[k]!==null){const v=CLEAN[k](data[k]);if(v!==undefined)o[k]=v;}return o;}

export function migrate(save,migrations=MIGRATIONS,target=VERSION){
 let cur=save;
 while(cur.v<target){
  const step=migrations[cur.v];
  cur=step?step(cur):{...cur,v:cur.v+1};
  if(!isO(cur)||!isO(cur.data)||!(cur.v>=1))throw Error('That save is damaged.');
 }
 return cur;
}

export function parse(text){let s;try{s=JSON.parse(text);}catch{throw Error('That file is not a Grand Cyclismo save.');}
 if(!isO(s)||s.app!==APP&&!LEGACY_APPS.includes(s.app)||!isO(s.data))throw Error('That file is not a Grand Cyclismo save.');if(!(s.v>=1))throw Error('That save is damaged.');if(s.v>VERSION)throw Error('That save is from a newer version of the game. Update the game first.');
 const m=migrate(s),data=clean(modernize(m.data));
 return{app:APP,v:VERSION,at:isNaN(Date.parse(m.at))?new Date(0).toISOString():new Date(m.at).toISOString(),data};}

// does a save hold any real progress beyond a brand-new untouched profile?
export function hasProgress(s){
 const d=s?.data;if(!isO(d))return false;
 return(d.purse?.xp||0)>.5||(d.purse?.bikes?.length||0)>0||(d.rides?.length||0)>0||
  Object.keys(d.prs||{}).length>0||Object.keys(d.pbs||{}).length>0||Object.keys(d.medals||{}).length>0||
  Object.keys(d.races||{}).length>0||Object.keys(d.tricks||{}).length>0||
  SETS.some(k=>(d[k]||[]).length>0)||(d.trio||0)>0||(d.trickn||0)>0||
  arr(d.training?.own).length>0||arr(d.training?.got).length>0||arr(d.training?.ftp).length>0||
  Object.values(d.training?.n||{}).some(n=>n>0);
}

// a few numbers to recognize a save by
export function about(s){const d=s.data;return{at:s.at,level:levelOf(d.purse?.xp||0).l,xp:d.purse?.xp||0,spareChange:Math.floor(d.purse?.spareChange||0),bikes:(d.purse?.bikes||[]).length,rides:(d.rides||[]).length,prs:Object.keys(d.prs||{}).length,medals:Object.keys(d.medals||{}).length,stamps:(d.stamps||[]).length,workouts:arr(d.training?.own).length,last:d.rides?.[0]?.date||null};}

// does save b hold real progress that a lacks? Then b must not be written over without keeping a copy
export function ahead(b,a,isDur){
 const x=b?.data||{},y=a?.data||{};
 const has=new Set((y.rides||[]).map(r=>r.date)),old=(y.rides||[]).length>=60?y.rides.at(-1).date:'';
 if((x.purse?.xp||0)>(y.purse?.xp||0)+.5)return true;
 if(!y.purse&&(x.purse?.spareChange||0)>START_CHANGE)return true;
 if((x.purse?.bikes||[]).some(i=>!(y.purse?.bikes||[]).includes(i)))return true;
 if(x.purse?.wheels&&(y.purse?.wheels?x.purse.wheels.some(i=>!y.purse.wheels.includes(i)):x.purse.wheels.length>0&&hasProgress(b)))return true;
 if((x.purse?.parts||[]).some(i=>!(y.purse?.parts||[]).includes(i)))return true;
 if((x.rides||[]).some(r=>r.date>old&&!has.has(r.date)))return true;
 if(SETS.some(k=>(x[k]||[]).some(i=>!(y[k]||[]).includes(i))))return true;
 if(Object.keys(x.medals||{}).some(k=>{const p=x.medals[k],q=y.medals?.[k];return!q||q.m>p.m||[0,1,2].some(i=>(p.c?.[i]||0)>(q.c?.[i]||0))||(p.l||0)>(q.l||0);}))return true;
 if(Object.keys(x.prs||{}).some(k=>{const p=x.prs[k],q=y.prs?.[k];if(!q)return true;if((p.n||0)>(q.n||0))return true;if(isDur)return better(p,q,isDur(k));return(p.t<q.t&&p.w>=q.w)||(p.w>q.w&&p.t<=q.t);}))return true;
 if(Object.keys(x.pbs||{}).some(k=>x.pbs[k]>(y.pbs?.[k]||0)))return true;
 if(Object.keys(x.races||{}).some(k=>{const p=x.races[k],q=y.races?.[k];return!q||(p.n||0)>(q.n||0)||(p.p&&(!q.p||p.p<q.p))||(p.t&&(!q.t||p.t<q.t));}))return true;
 if(x.training){
  const p=x.training,q=y.training||{};
  const own=new Set(arr(q.own).map(w=>w.id)),got=new Set(arr(q.got)),ftp=new Set(arr(q.ftp).map(f=>f.d));
  if(arr(p.own).some(w=>!own.has(w.id))||arr(p.got).some(g=>!got.has(g))||arr(p.ftp).some(f=>!ftp.has(f.d)))return true;
  if(Object.keys(p.n||{}).some(k=>(p.n[k]||0)>(q.n?.[k]||0)))return true;
 }
 if(Object.keys(x.tricks||{}).some(k=>!(k in(y.tricks||{}))||(typeof x.tricks[k]==='number'&&x.tricks[k]>(y.tricks?.[k]??-Infinity))))return true;
 if((x.trio||0)>(y.trio||0)||(x.trickn||0)>(y.trickn||0))return true;
 return false;
}

/* ---- two devices, one rider ---- */
// a segment timed over a distance is better when faster, a power challenge when stronger. isDur says which one an id is
export const better=(a,b,dur)=>!b||(dur?a.w>b.w:a.t<b.t);
// Nothing earned is lost: best PRs, best power, every ride, stamp and kit. Settings and Spare Change follow the newer save,
// because spending can not be told apart from never having earned
export function merge(a,b,isDur=()=>false){const [n,o]=a.at>=b.at?[a,b]:[b,a],N=n.data,O=o.data,d={...O,...N};
 for(const k of SETS)if(N[k]||O[k])d[k]=[...new Set([...(O[k]||[]),...(N[k]||[])])];
 if(N.purse&&O.purse){d.purse={...O.purse,...N.purse,xp:Math.max(N.purse.xp,O.purse.xp)};for(const k of['wheels','bikes','parts'])if(N.purse[k]||O.purse[k])d.purse[k]=[...new Set([...(O.purse[k]||[]),...(N.purse[k]||[])])];}
 if(N.prs&&O.prs){d.prs={...N.prs};for(const k in O.prs){const p=O.prs[k],q=d.prs[k];d.prs[k]=q?{...(better(p,q,isDur(k))?p:q),n:Math.max(p.n,q.n)}:p;}}
 if(N.pbs&&O.pbs){d.pbs={...N.pbs};for(const k in O.pbs)d.pbs[k]=Math.max(O.pbs[k],d.pbs[k]||0);}
 if(N.rides&&O.rides)d.rides=[...new Map([...O.rides,...N.rides].map(r=>[r.date,r])).values()].sort((x,y)=>x.date<y.date?1:-1).slice(0,60);
 if(N.wear&&O.wear)d.wear={...O.wear,...N.wear};
 if(N.tricks&&O.tricks){d.tricks={...O.tricks,...N.tricks};for(const k in O.tricks)if(typeof O.tricks[k]==='number'&&typeof N.tricks[k]==='number')d.tricks[k]=Math.max(O.tricks[k],N.tricks[k]);}
 if(N.medals&&O.medals){d.medals={...O.medals};for(const k in N.medals){const p=N.medals[k],q=O.medals[k];d.medals[k]=q?{...(p.m<=q.m?p:q),c:p.c.map((v,i)=>Math.max(v,q.c[i])),l:Math.max(p.l||0,q.l||0)}:p;}}
 if(N.races&&O.races){d.races={...O.races};for(const k in N.races){const p=N.races[k],q=O.races[k];d.races[k]=q?{...q,...p,n:Math.max(p.n||0,q.n||0),...(p.p||q.p?{p:Math.min(p.p||99,q.p||99)}:{}),...(p.t||q.t?{t:Math.min(p.t||1e9,q.t||1e9)}:{})}:p;}}
 if(N.training&&O.training){const p=N.training,q=O.training,by=(a,b,k)=>[...new Map([...arr(b),...arr(a)].map(x=>[x[k],x])).values()];d.training={...q,...p,own:by(p.own,q.own,'id'),got:[...new Set([...arr(q.got),...arr(p.got)])],ftp:by(p.ftp,q.ftp,'d').sort((x,y)=>x.d<y.d?-1:1),n:{...q.n,...p.n},best:{...q.best,...p.best}};for(const k in q.n||{})d.training.n[k]=Math.max(q.n[k]||0,p.n?.[k]||0);}
 for(const k of['trio','trickn'])if(N[k]||O[k])d[k]=Math.max(N[k]||0,O[k]||0);
 return{app:APP,v:VERSION,at:n.at,meta:{hash:fingerprint(d)},data:d};}
// a browser that lost its progress, and the save file that still has it: the file's settings and Spare Change win, and the new ride is added
export const heal=(mine,file,isDur)=>({...merge({...mine,at:new Date(0).toISOString()},file,isDur),at:mine.at});

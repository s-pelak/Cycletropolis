// Who is signed in, and keeping their progress the same on every device. The game never waits for this: offline, everything still works.
import {collect,apply,merge,ahead,clean} from '../save.js';import {publish,readStats} from './compare.js';import {cleanLook,cleanName} from './protocol.js';
const OWNER='cyclismo.owner'; // whose progress is in this browser
export class Account{
 // o: {backend, isDur(id), start() -> {name,look}, changed()}
 constructor(o){this.o=o;this.b=o.backend;this.user=null;this.email='';this.step='out';this.hint='';this.sync={state:'off',at:null,msg:''};}
 async boot(){this.user=await this.b.session();this.step=this.user?'in':'out';if(this.user)await this.syncNow();}
 async ask(email){const r=await this.b.requestCode(email);this.email=email;this.step='code';this.hint=r?.shown?`The pretend server sends no email. Your code is ${r.shown}.`:`We sent a code to ${email}.`;}
 async enter(code){this.user=await this.b.verify(this.email,code,this.o.start());this.step='in';this.hint='';return this.syncNow();}
 async out(){await this.b.signOut();this.user=null;this.step='out';this.sync={state:'off',at:null,msg:''};}
 async profile(){const s=this.o.start(),p={name:cleanName(s.name),look:cleanLook(s.look)};await this.b.saveProfile(p);Object.assign(this.user,p);}
 // Join this browser's progress with the cloud's and store the result in both. Returns true when this browser gained something and the game has to reload.
 // Progress that belongs to another account is never mixed in
 async syncNow(){if(!this.user)return false;const own=localStorage.getItem(OWNER);if(own&&own!==this.user.id){this.sync={state:'other',at:null,msg:'The progress in this browser belongs to another account, so it is not being synced.'};return false;}
  this.sync={...this.sync,state:'busy',msg:''};try{for(let i=0;i<3;i++){const c=await this.b.pull(),mine=collect(localStorage),theirs=c&&{...c.save,data:clean(c.save.data)},all=theirs?merge(mine,theirs,this.o.isDur):mine;
    try{await this.b.push(all,c?.rev||0);}catch(e){if(e.code==='conflict')continue;throw e;}
    const gained=!!theirs&&ahead(theirs,mine);localStorage.setItem(OWNER,this.user.id);if(gained)apply(localStorage,all);await this.b.publish(publish(all.data));await this.profile();this.sync={state:'ok',at:Date.now(),msg:''};return gained;}
   throw Error('Another device keeps saving at the same time.');}catch(e){this.sync={state:'err',at:this.sync.at,msg:e.message};return false;}}
 async friends(){return(await this.b.friends()).map(f=>({...f,name:cleanName(f.name),look:cleanLook(f.look),stats:f.stats&&readStats(f.stats)}));}
 async stats(){return readStats(await this.b.myStats());}
}

// A pretend server inside this browser, so accounts and group rides can be built and tried before there is a real one.
// Two windows of the game are two riders. NOT secure and not for players: anyone can sign in as anyone, with the code shown on screen.
// The real one has to offer the same methods; docs/online.md lists them, and server/schema.sql has the same rules for a database.
const DB='cyclismo.pretend-server',ME='cyclismo.pretend-session';
const uid=()=>crypto.randomUUID(),code=(n=8)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b%31]).join('');
const PAL={id:'practice-partner',name:'Practice Partner',look:{jersey:'#8a5ac2',accent:'#f4b740',fid:'mcDone'},code:'PRACT2',email:null};
const PAL_STATS={v:1,level:9,prs:{bigblue:{t:41.2,w:412},front:{t:33.5,w:438},park:{t:402,w:236},derailleur:{t:4210,w:221},five:{t:300,w:271},one:{t:60,w:452}},pbs:{5:801,15:655,60:452,300:271,1200:238},routes:14,stamps:9,recent:{rides:32,dist:912000,up:10400,t:118000,kj:20100}};
const fresh=()=>({users:{[PAL.id]:PAL},codes:{},saves:{},stats:{[PAL.id]:PAL_STATS},friends:[],groups:{},members:[]});
const fail=(c,m)=>Object.assign(Error(m),{code:c});
export class LocalBackend{
 constructor(){this.kind='local';this.label='Pretend server in this browser';}
 get db(){try{return JSON.parse(localStorage.getItem(DB))||fresh();}catch{return fresh();}}
 async tx(f){return navigator.locks?navigator.locks.request(DB,()=>{const d=this.db,r=f(d);localStorage.setItem(DB,JSON.stringify(d));return r;}):(()=>{const d=this.db,r=f(d);localStorage.setItem(DB,JSON.stringify(d));return r;})();}
 now(){return Date.now();}
 me(d=this.db){const id=sessionStorage.getItem(ME);if(!id||!d.users[id])throw fail('signed-out','Sign in first.');return id;}
 pub(d,id){const u=d.users[id];return u&&{id:u.id,name:u.name,look:u.look};}
 /* accounts */
 async session(){try{const d=this.db,u=d.users[this.me(d)];return{id:u.id,name:u.name,look:u.look,code:u.code,email:u.email};}catch{return null;}}
 async requestCode(email){email=String(email).trim().toLowerCase();if(!/^\S+@\S+\.\S+$/.test(email))throw fail('bad-email','That does not look like an email address.');const c=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);await this.tx(d=>{d.codes[email]={c,at:Date.now(),n:0};});return{shown:c};}
 async verify(email,c,start={}){email=String(email).trim().toLowerCase();const r=await this.tx(d=>{const q=d.codes[email];if(!q||Date.now()-q.at>6e5||q.n>=5)return'old';if(q.c!==String(c).trim()){q.n++;return'wrong';}delete d.codes[email];let u=Object.values(d.users).find(u=>u.email===email);if(!u){u={id:uid(),email,name:start.name||'Rider',look:start.look||{},code:code()};d.users[u.id]=u;}return u;});if(r==='old')throw fail('old-code','That code has run out. Ask for a new one.');if(r==='wrong')throw fail('bad-code','That is not the right code.');sessionStorage.setItem(ME,r.id);return this.session();}
 async signOut(){sessionStorage.removeItem(ME);}
 async saveProfile(p){await this.tx(d=>{const u=d.users[this.me(d)];if(p.name)u.name=p.name;if(p.look)u.look=p.look;});}
 async deleteAccount(){await this.tx(d=>{const id=this.me(d);delete d.users[id];delete d.saves[id];delete d.stats[id];d.friends=d.friends.filter(f=>f.a!==id&&f.b!==id);for(const g in d.groups)if(d.groups[g].host===id)delete d.groups[g];d.members=d.members.filter(m=>m.user!==id&&d.groups[m.group]);});await this.signOut();}
 /* cloud saves: rev guards against two devices writing over each other */
 async pull(){const d=this.db;return d.saves[this.me(d)]||null;}
 async push(save,rev){return this.tx(d=>{const id=this.me(d),c=d.saves[id]?.rev||0;if(c!==rev)throw fail('conflict','Another device saved first.');d.saves[id]={rev:c+1,save};return c+1;});}
 async publish(stats){await this.tx(d=>{d.stats[this.me(d)]=stats;});}
 async myStats(){const d=this.db;return d.stats[this.me(d)]||null;}
 /* friends */
 async friends(){const d=this.db,id=this.me(d);return d.friends.filter(f=>f.a===id||f.b===id).map(f=>{const o=f.a===id?f.b:f.a;return{...this.pub(d,o),state:f.ok?'yes':f.a===id?'sent':'asks',stats:f.ok?d.stats[o]||null:null};});}
 async addFriend(c){await this.tx(d=>{const id=this.me(d),u=Object.values(d.users).find(u=>u.code===String(c).trim().toUpperCase());if(!u)throw fail('no-rider','No rider has that code.');if(u.id===id)throw fail('self','That is your own code.');const f=d.friends.find(f=>f.a===id&&f.b===u.id||f.b===id&&f.a===u.id);if(!f)d.friends.push({a:id,b:u.id,ok:u.id===PAL.id});else if(f.b===id)f.ok=true;});}
 async acceptFriend(o){await this.tx(d=>{const id=this.me(d),f=d.friends.find(f=>f.a===o&&f.b===id);if(f)f.ok=true;});}
 async removeFriend(o){await this.tx(d=>{const id=this.me(d);d.friends=d.friends.filter(f=>!(f.a===id&&f.b===o||f.b===id&&f.a===o));});}
 /* group rides */
 async createGroup(g){return this.tx(d=>{const id=this.me(d),q={id:uid(),code:code(),host:id,name:g.name,world:g.world,route:g.route||null,start:g.start};d.groups[q.id]=q;d.members.push({group:q.id,user:id});return q;});}
 async joinGroup(c){return this.tx(d=>{const id=this.me(d),g=Object.values(d.groups).find(g=>g.code===String(c).trim().toUpperCase());if(!g)throw fail('no-group','No group ride has that code.');const m=d.members.filter(m=>m.group===g.id);if(!m.some(m=>m.user===id)){if(m.length>=20)throw fail('full','That group ride is full.');d.members.push({group:g.id,user:id});}return g;});}
 // the host leaving ends it for everyone
 async leaveGroup(gid){await this.tx(d=>{const id=this.me(d);if(d.groups[gid]?.host===id){delete d.groups[gid];d.members=d.members.filter(m=>m.group!==gid);}else d.members=d.members.filter(m=>!(m.group===gid&&m.user===id));});}
 async groups(){const d=this.db,id=this.me(d);return d.members.filter(m=>m.user===id).map(m=>({...d.groups[m.group],members:d.members.filter(q=>q.group===m.group).map(q=>this.pub(d,q.user)).filter(Boolean)}));}
 // the live line between the riders in a group: small messages, many times a minute, never stored
 async channel(gid,on){const id=this.me();if(!this.db.members.some(m=>m.group===gid&&m.user===id))throw fail('not-in','Join the group ride first.');const c=new BroadcastChannel('cyclismo.group.'+gid);c.onmessage=e=>on(e.data.from,e.data.m);return{send:m=>c.postMessage({from:id,m}),close:()=>c.close()};}
}

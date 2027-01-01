// Races in the game: the race list, the start line, the panel while you race, and the results. The rules are in racesim.js.
// The other racers are ordinary riders from the pack list, driven from here the way the Stravatiers drive themselves (b.sp, b.by).
import * as M from './map.js';import * as GA from './garage.js';import * as B from './bikes.js';
import {RACES,KINDS,raceOf,prize,nextGrit,GRIT} from './races.js';import {Race,courseOf,shapeOf} from './racesim.js';import {MEDALS,medalOf,award} from './medals.js';
import {Path} from './sim.js';import {loose} from './surf.js';import {clamp} from './util.js';
const REF={},refBike=t=>REF[t]??=GA.build(GA.STARTER[t]||Object.keys(GA.FRAMES).find(k=>GA.FRAMES[k].t===t&&!GA.FRAMES[k].egg)),FIELD=t=>Object.keys(GA.FRAMES).filter(k=>GA.FRAMES[k].t===t&&!GA.FRAMES[k].egg&&!GA.FRAMES[k].sh?.st?.moto);
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th'),clock=s=>{s=Math.max(0,Math.round(s));const h=s/3600|0,m=(s/60|0)%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0');},sec=d=>{const a=Math.abs(d);return a>=60?clock(a):`${a.toFixed(a<10?1:0)} s`;};
const names=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' and '+a.at(-1);
export const medalSVG=m=>m?`<svg class="rmed" viewBox="0 0 24 24" role="img" aria-label="${MEDALS[m].n}"><path d="M7 2h4l1 5 1-5h4l-3 9h-4z" fill="#d8dde2"/><circle cx="12" cy="15.500" r="6.500" fill="${MEDALS[m].c}"/><text x="12" y="18.600" text-anchor="middle" font-size="8.500" font-weight="700" fill="#1a1a1a">${m}</text></svg>`:'';
const ZC=f=>f<=.55?'#9fb6b1':f<=.75?'#7cd3e0':f<=.9?'#8db548':f<=1.05?'#f4b740':f<=1.2?'#ff8f4d':'#ff5a4a';
const RACE_GROUPS=[
 ['crit','Crits'],
 ['short','Short Course'],
 ['mid','Mid Course'],
 ['long','Long Course'],
 ['endurance','Endurance'],
 ['climb','Climbs']
];
export class RacePlay{
 // c: {S,bots,me(),PH,path(),ride(),pay(spareChange),store,banner,toast,audio(),demo(),fD,uD,fE,uE,start(route),again(id),end(),crowd(),wet(),slope(),bot(i),normP}
 constructor(c){this.c=c;this.sel={};this.q=null;this.st='';this.rec=c.store.get('races',{});this.med=c.medals;this.shape={};this.resetMenu();}
 /* ---- the list ---- */
 list(w=M.W){return RACES.filter(r=>r.w===w);}
 // the two numbers under the name on the map
 nums(){const L=this.list(),m=L.filter(r=>medalOf(this.med,'race',r.id)).length;return[[L.length,'races'],[m,m===1?'with a medal':'with medals']];}
 get pick(){const L=this.list();return L.find(r=>r.id===this.sel[M.W])||L[0];}
 set pick(id){this.sel[M.W]=id;}
 resetMenu(){this.menuGroup=null;}
 setup(r){const rt=M.ROUTES.find(q=>q.id===r.route),p=new Path(rt.legs,true),b=refBike(r.bike),kg=this.c.S.kg,q={},at=s=>{p.at(s,q);const f=q.edge.surf;return{grade:q.grade,surf:f,loose:loose(f)||f==='cobble',narrow:(q.edge.hw||9)<1.5};};return{path:p,course:courseOf(p.total,at,s=>B.crrOf(b,s)),ref:{m:B.massOf(b,kg),cda:B.cdaOf(b,kg)}};}
 // everything a race card shows
 card(r){const S=this.c.S,k=[r.id,S.ftp,S.kg].join();let q=this.shape[k];if(!q){const s=this.setup(r),h=shapeOf({race:r,course:s.course,ref:s.ref,ftp:S.ftp}),D=r.km?r.km*1000:r.laps*s.path.total;let up=0;const y=s.path.profile(400,0,Math.min(D,s.path.total));for(let i=1;i<y.length;i++)up+=Math.max(0,y[i]-y[i-1]);q=this.shape[k]={D,up:up*(r.laps||1),min:h.t/60,f:h.f,y};}
  const z=this.rec[r.id]||{};return{...q,kind:KINDS[r.kind],medal:medalOf(this.med,'race',r.id),best:z.p,time:z.t,starts:z.n||0,pay:[1,2,3,10].map(p=>prize(p,medalOf(this.med,'race',r.id)))};}
 // fast duration estimate for unselected race buttons so opening the Races tab does not run 8 physics sims synchronously
 _estMin(r){const S=this.c.S,k=[r.id,S.ftp,S.kg].join();if(this.shape[k])return this.shape[k].min;const rt=M.ROUTES.find(q=>q.id===r.route),D=r.km?r.km*1000:(r.laps||1)*(rt?.km||10)*1000,b=refBike(r.bike),solo=r.kind==='tt'||r.kind==='handicap',v=B.steadyV(S.ftp*(r.plan?.base||.85),0,B.massOf(b,S.kg),B.cdaOf(b,S.kg)*(solo?1:.8),b.crr.road);return D/Math.max(3,v)/60;}
 _warmShapes(L){if(this._wt)clearTimeout(this._wt);const S=this.c.S,w=M.W,todo=L.filter(r=>!this.shape[[r.id,S.ftp,S.kg].join()]);if(!todo.length)return;
  const run=()=>{this._wt=0;const r=todo.shift();if(!r||M.W!==w)return;const q=this.card(r);const em=typeof document!=='undefined'&&document.querySelector(`button.rt[data-race="${r.id}"] em`);if(em)em.textContent=`${Math.round(q.min)} min`;if(todo.length)this._wt=setTimeout(run,16);};
  this._wt=setTimeout(run,16);}
 graph(f,ftp){const n=f.length,H=70;return`<svg class="rgraph" viewBox="0 0 300 ${H}" preserveAspectRatio="none" role="img" aria-label="How hard the race is, from start to finish">${f.map((v,i)=>{const h=clamp(v/1.6,0,1)*H;return`<rect x="${(i*300/n).toFixed(1)}" y="${(H-h).toFixed(1)}" width="${(300/n+.3).toFixed(1)}" height="${h.toFixed(1)}" fill="${ZC(v)}"/>`;}).join('')}<path d="M0 ${H-H/1.6}H300" stroke="#fff" stroke-opacity=".75" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/></svg><small>Dashed line: your FTP, ${ftp} W</small>`;}
 html(){
  const races=this.list(),selected=this.pick;
  this._warmShapes(races);
  const groups=RACE_GROUPS.map(([id,name])=>{
   const events=races.filter(r=>r.group===id);
   if(!events.length)return '';
   const open=this.menuGroup===id;
   const rows=events.map(r=>{
    const min=r===selected?this.card(r).min:this._estMin(r),medal=medalOf(this.med,'race',r.id);
    return `<button class="rt" data-race="${r.id}" ${r===selected?'aria-current="true"':''}><b>${medalSVG(medal)}${r.name}</b><em>${Math.round(min)} min</em><span>${KINDS[r.kind].n} · ${r.train}</span></button>`;
   }).join('');
   return `<section class="race-group"><h2><button data-race-group="${id}" aria-expanded="${open}" aria-controls="race-events-${id}"><span>${name}</span><small>${events.length} ${events.length===1?'event':'events'}</small></button></h2><div id="race-events-${id}" ${open?'':'hidden'}>${rows}</div></section>`;
  }).join('');
   return `<div class="race-groups">${groups||'<p>No races in this world yet.</p>'}</div>`;
 }
 detail(){const r=this.pick,q=this.card(r),c=this.c,own=c.type()===r.bike,T={road:'road',gravel:'gravel',mtb:'mountain'};return`<h2>${r.name}</h2><p>${r.blurb}</p>${this.graph(q.f,c.S.ftp)}<div class="nums">${[[Math.round(q.min),'minutes'],[`${c.fD(q.D)} ${c.uD()}`,r.laps?`${r.laps} ${r.laps>1?'laps':'lap'}`:'to the top'],[`${c.fE(q.up)} ${c.uE()}`,'climbed'],[r.n,'riders']].map(a=>`<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('')}</div>
  <p><b>${r.train}.</b> ${r.why}</p><p>${q.kind.rule}</p><p class="rpay">${[1,2,3].map((m,i)=>`<span>${medalSVG(m)}${q.pay[i]}</span>`).join('')}<span>Finish ${q.pay[3]}</span></p>${q.starts?`<p>Your best is ${ord(q.best)} of ${r.n}, from ${q.starts} ${q.starts>1?'starts':'start'}.</p>`:''}${own?'':`<p class="rwarn">The field is on ${T[r.bike]} bikes, and you have a ${T[c.type()]} bike out.</p>`}`;}
 /* ---- race day ---- */
 route(id){return raceOf(id).route;}
 get on(){return this.st==='line'||this.st==='go';}
 get held(){return this.st==='line';}
 get solo(){return this.r?.kind==='tt';}
 // called when the ride has just begun on the race's route
 begin(id){const c=this.c,r=this.r=raceOf(id),s=this.setup(r),me=c.me();this.min=this.card(r).min;this.s0=me.s;this.c0=c.ride().rows.length;this.grit=this.rec[id]?.g??GRIT.start;while(c.bots.filter(b=>!b.sp).length<r.n-1)c.bot();
  const A=c.bots.filter(b=>!b.sp).slice(0,r.n-1),F=FIELD(r.bike);this.q=new Race({race:r,course:s.course,ref:s.ref,ftp:c.S.ftp,hard:this.grit,names:A.map(b=>b.name)});this.by=new Map();
  for(const z of this.q.ai){const b=A.find(b=>b.name===z.name);b.z=z;b.was={look:b.r.look,wkg:b.wkg,home:b.home};b.sp='race';b.by=this;b.off=1;b.yaw=undefined;b.r.setLook({...b.r.look,fid:F[Math.random()*F.length|0],pt:Math.random()*2|0,wid:GA.DEFW[r.bike]});this.by.set(z,b);}
  this.field=A;this.st='line';this.cd=null;this.ready=0;this.msg=r.kind==='tt'?'Start pedaling when you are ready':'Start pedaling when you are ready';this.msgT=1e9;this.res=null;this.place();this.mount();}
 mount(){this.el=document.createElement('div');this.el.id='race';this.el.className='pan';document.querySelector('#hud').append(this.el);this.key='';}
 tell(t,s=7){this.msg=t;this.msgT=s;}
 // once a frame while riding, after you have moved
 tick(dt,P){if(!this.on)return;const c=this.c,me=c.me(),q=this.q;if(this.st==='line'){if(this.cd===null){this.ready=P>20?this.ready+dt:0;if(this.ready>1)this.cd=5;}else{const a=Math.ceil(this.cd);this.cd-=dt;const b=Math.ceil(this.cd);if(b!==a&&b>0)c.audio().blip(0);if(this.cd<=0){this.st='go';me.s=this.s0;this.t0=performance.now();c.audio().blip(12);c.audio().play('segment-start');this.c0=c.ride().rows.length;this.tell(this.r.kind==='tt'?'Go! Find a pace you can hold':this.r.kind==='handicap'?'Go! Chase the wheels ahead':'And they are off',6);}}if(this.st==='line'){this.msg=this.cd===null?'Start pedaling when you are ready':`Starting in ${Math.max(1,Math.ceil(this.cd))}`;this.place();return;}}
  this.msgT-=dt;q.wet=c.wet();q.slope=c.slope();for(const e of q.tick(dt,{x:me.s-this.s0,v:c.PH.v,P}))this.event(e);this.place();if(q.over)this.finish();}
 place(){for(const b of this.field){const z=b.z;if(z.mode==='out'||this.q.t<z.t0||this.s0+z.x<1){if(!b.off)this.hide(b);continue;}b.off=0;b.s=this.s0+z.x;b.ph.v=z.v;const nar=this.q.c.w[this.q.c.i(z.x)];b.home=nar?1.7:z.lane===1?2.65:.75;if(b.lat===undefined)b.lat=b.home;}}
 // the pack list asks for watts; the race has already moved everyone
 drive(b){b.cad=b.z.P>5?clamp(82+b.z.P/this.c.S.ftp*9+(b.z.id%5)*2,60,118):0;return b.z.P;}
 hide(b){b.off=1;b.vis=false;b.r.g.visible=false;b.gap=1e6;b.tag.style.display='none';}
 // how much shelter you have: the race knows where every wheel is, even one the screen does not draw
 shelter(){return this.st==='go'&&this.r.kind!=='tt'?this.q.wheel(this.q.me):0;}
 event(e){const c=this.c,near=()=>this.q.main&&Math.abs(this.q.main.x-this.q.me.x)<60,k=this.r.kind;
  if(e.k==='surge'&&near()){this.tell(`They are going! Stay on a wheel for ${e.s} seconds`,Math.min(8,e.s));c.audio().blip(7);}
  else if(e.k==='attack'){this.tell(e.n>1?`Attack! ${names(e.who)} go clear`:`Attack! ${e.who[0]} goes alone`,9);c.audio().blip(7);}
  else if(e.k==='caught')this.tell(`${names(e.who)} caught. All together again`);
  else if(e.k==='clear')this.tell('You are off the front, and they are chasing');
  else if(e.k==='reeled')this.tell('The bunch has you back. Get out of the wind');
  else if(e.k==='sprint'&&near()){this.tell(e.lap?k==='devil'?'Sprint! Do not be last':'Sprint for points!':'Sprint for the line!',12);c.audio().blip(12);}
  else if(e.k==='points')this.tell(`${ord(e.at)} across the line, ${e.p} ${e.p>1?'points':'point'}`);
  else if(e.k==='out'&&!e.me){this.tell(`${e.who} is out. ${e.left} left`);c.audio().blip(-3);}
  else if(e.k==='lap'&&e.left===1&&this.r.laps>1){c.banner('Last lap',this.r.name,'');c.audio().bell(2);}
  else if(e.k==='lap'&&e.left>1&&this.msgT<0)this.tell(`${e.left} laps to go`,5);}
 // the panel. Called with the rest of the ride screen, a few times a second
 paint(){if(!this.el?.isConnected){if(!this.on)return;this.mount();}const q=this.q,c=this.c,r=this.r;if(!this.on){this.el.remove();return;}const T=q.table(),i=T.indexOf(q.me),left=Math.max(0,q.D-q.me.x),line=this.st==='line',lapN=r.laps?Math.min(r.laps,Math.floor(q.me.x/q.c.total)+1):0;
  const D=m=>m<1000?c.uD()==='mi'?`${Math.round(m*3.281/10)*10} ft`:`${Math.round(m/10)*10} m`:`${c.fD(m)} ${c.uD()}`;
  // the two just ahead and behind, on the road or on the clock
  let rows=[];if(!line){const on=T.filter(z=>z.mode!=='out'&&(r.kind==='tt'||q.t>=z.t0)),o=r.kind==='points'?[...on].sort((a,b)=>b.x-a.x):on,j=o.indexOf(q.me);rows=o.slice(clamp(j-2,0,Math.max(0,o.length-5)),clamp(j-2,0,Math.max(0,o.length-5))+5);}
  const last=r.kind==='devil'&&!line&&lapN>=3?[...T].filter(z=>z.mode!=='out').sort((a,b)=>b.x-a.x).at(-1):null;
  const h=`<div class="rh"><b>${line?r.n:i+1}<small>${line?' riders':` of ${r.n}`}</small></b><span>${r.laps>1?`Lap ${lapN} of ${r.laps}`:r.name}<br>${D(left)} to go</span></div>${line||this.msgT>0?`<p class="rm" role="status">${this.msg}</p>`:last?.me?'<p class="rm bad">You are last on the road</p>':''}${rows.map(z=>{const g=z.me?0:q.gap(z);return`<div class="rr${z.me?' me':''}"><i>${T.indexOf(z)+1}</i><span>${z.name}</span>${r.kind==='points'?`<u>${z.pts} ${z.pts===1?'pt':'pts'}</u>`:''}<em>${z.me?'':Math.abs(g)<.15?'with you':g<0?`${sec(g)} up`:`${sec(g)} back`}</em></div>`;}).join('')}`;if(h!==this.key){this.key=h;this.el.innerHTML=h;}}
 /* ---- the finish ---- */
 finish(){const c=this.c,r=this.r,q=this.q,ride=c.ride(),t=q.me.fin??q.t,main=Math.max(...q.ai.map(z=>z.x)),off=q.me.fin!==undefined&&!q.solo&&main-q.me.x>400,res=q.result(),me=res.find(z=>z.me),real=!c.demo()&&!ride.test,place=me.place,had=medalOf(this.med,'race',r.id),pay=real?prize(place,had):0;this.st='done';let first=false,better=false;
  if(real){const z=this.rec[r.id]||{n:0},n={...z,n:z.n+1,p:Math.min(z.p||99,place),g:+nextGrit(z.g,place,r.n,off).toFixed(3),d:Date.now()};if(!me.out)n.t=+Math.min(z.t||1e9,t).toFixed(1);this.rec[r.id]=n;c.store.set('races',this.rec);if(place<=3&&!me.out||place<=3&&r.kind==='devil'){({first,better}=award(this.med,'race',r.id,place));c.store.set('medals',this.med);}c.pay(pay);}
  const w=ride.rows.slice(this.c0).map(a=>a[1]),n=Math.max(1,w.length),av=w.reduce((a,b)=>a+b,0)/n,np=c.normP(ride.rows.slice(this.c0))||av;let s=0,b1=0;for(let i=0;i<w.length;i++){s+=w[i]-(w[i-60]||0);if(i>=59)b1=Math.max(b1,s/60);}ride.name=r.name;ride.race={id:r.id,p:place,n:r.n};
  this.res={r,res,place,t,pay,real,medal:place<=3?place:0,first,better,had,work:{av:Math.round(av),np:Math.round(np),over:w.filter(x=>x>c.S.ftp).length,one:Math.round(b1)}};this.release();c.audio()[place<=3?'play':'fanfare'](place<=3?'level-up':undefined);this.show();}
 // give the riders back to the road
 release(){for(const b of this.field||[]){b.sp=undefined;b.by=undefined;b.z=null;b.r.setLook(b.was.look);b.home=b.was.home;this.hide(b);}this.field=[];this.el?.remove();this.c.crowd();}
 get shown(){return!!this.box?.isConnected;}
 stop(){if(this.on)this.release();this.st='';this.q=null;this.r=null;}
 show(){const {r,res,place,t,pay,real,medal,first,better,had,work}=this.res,c=this.c,mine=res.findIndex(z=>z.me),out=res[mine].out,m=document.createElement('div');m.className='modal';const g=z=>z.out?'out':r.kind==='points'?`${z.pts} ${z.pts===1?'point':'points'}`:z.place===1?z.t===null?'':clock(z.t):z.gap===null?'':`+${sec(z.gap)}`;
  const head=place===1?'You won!':medal?`${ord(place)} place!`:out?'Out, and still standing':`${ord(place)} place`,sub=medal&&!real?'Keyboard rides do not win medals or Spare Change.':medal?first||better?`A new ${MEDALS[medal].n.toLowerCase()} medal.`:`Another ${MEDALS[medal].n.toLowerCase()} medal.`:place<=r.n/2?'In the front half, with the medals in sight.':'Every finish is a workout done. The next field will be a little kinder.';
  m.innerHTML=`<div class="card rres" role="dialog" aria-label="Race result"><div class="rtop">${medalSVG(medal)}<div><h2>${head}</h2><p>${r.name}. ${sub}</p></div></div><div class="sum">${[[out?'--':clock(t),'your time'],[work.av+' W','average'],[work.np+' W','weighted'],[clock(work.over),'over your FTP'],[work.one?work.one+' W':'--','best minute'],[real?'+'+pay:'0','Spare Change']].map(a=>`<div><b>${a[0]}</b>${a[1]}</div>`).join('')}</div><p><b>${r.train}.</b> ${r.why}</p><ol class="rlist">${res.map(z=>`<li class="${z.me?'me':''}"><i>${z.place}</i><span>${z.name}</span><em>${g(z)}</em></li>`).join('')}</ol><div class="row"><button class="btn go" data-x>Cool down</button><button class="btn q" data-again>Race again</button><button class="btn q" data-done>Done</button></div></div>`;
  document.body.append(m);this.box=m;m.querySelector('.rlist .me')?.scrollIntoView({block:'nearest'});m.querySelector('[data-x]').onclick=()=>{m.remove();c.toast('Easy pedaling now. Press Esc when you are done.');};m.querySelector('[data-again]').onclick=()=>{m.remove();c.again(r.id);};m.querySelector('[data-done]').onclick=()=>{m.remove();c.end();};m.querySelector('[data-x]').focus();}
}

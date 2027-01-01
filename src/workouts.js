// The workout library, and how a workout is written down. Pure logic, tested in test/cave.mjs.
// A workout is one line of text, so the ones a rider builds are small to save and a library one can be copied and edited:
//   10m 45-75, 3x(8m 90@95, 4m 55), 15s max, 5m free, 5m 55-40
// Watts are a percentage of FTP. 45-75 climbs from one to the other, @95 asks for a cadence, x repeats what is in the brackets.
// free gives the rider the gears back, and max is the same for an all-out sprint, which a trainer can not hold for you.
import {clamp,lerp} from './util.js';
export const LIM={d:[5,10800],w:[.2,2.5],c:[40,140],n:[2,40],steps:400,total:6*3600,own:60,name:40};
const TIME=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/;
const time=t=>{const m=TIME.exec(t);if(!m||!t)throw Error(`${t||'Nothing'} is not a time`);return(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0);};
const near=(v,[a,b],what)=>{if(!(v>=a&&v<=b))throw Error(`${what} has to be between ${a} and ${b}`);return v;};
function step(t){const [d,w,x]=t.trim().split(/\s+/);if(!w||x)throw Error(`Could not read "${t.trim()}"`);const s={d:near(time(d),LIM.d,'Step seconds')};const [p,c]=w.split('@');
 if(p==='free'||p==='max')s.k=p;else{const m=/^(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?$/.exec(p);if(!m)throw Error(`Could not read "${t.trim()}"`);s.a=near(+m[1]/100,LIM.w,'Power');if(m[2]&&m[2]!==m[1])s.b=near(+m[2]/100,LIM.w,'Power');}
 if(c!==undefined)s.c=near(+c,LIM.c,'Cadence');return s;}
// text to a list of steps and repeat groups. Throws with a readable reason when it can't
export function parse(src){const out=[];let i=0;const s=String(src);while(i<s.length){const m=/^[\s,]*(?:(\d+)x\(([^()]*)\)|([^,()]+))\s*/.exec(s.slice(i));if(!m)throw Error('Could not read the end of the workout');i+=m[0].length;if(m[1])out.push({n:near(+m[1],LIM.n,'Repeats'),r:m[2].split(',').map(step)});else out.push(step(m[3]));}
 if(!out.length)throw Error('A workout needs at least one step');const f=flat(out),T=len(f);if(f.length>LIM.steps)throw Error('That is too many steps');if(T>LIM.total)throw Error('That is longer than six hours');return out;}
const say=d=>{const h=d/3600|0,m=(d%3600)/60|0,s=d%60;return(h?h+'h':'')+(m?m+'m':'')+(s||!d?s+'s':'');},pc=v=>+(v*100).toFixed(1);
const put=s=>`${say(s.d)} ${s.k||pc(s.a)+(s.b!==undefined?'-'+pc(s.b):'')}${s.c?'@'+s.c:''}`;
export const write=t=>t.map(s=>s.r?`${s.n}x(${s.r.map(put).join(', ')})`:put(s)).join(', ');
// the steps in riding order: [seconds, power, power at the end or undefined, {c,k,at}]. at says which step of the text it came from
const one=(s,at)=>[s.d,s.a??(s.k==='max'?1.8:.65),s.b,{c:s.c,k:s.k,at}];
export const flat=t=>t.flatMap((s,i)=>s.r?Array.from({length:s.n},(_,q)=>s.r.map((r,j)=>{const o=one(r,[i,j]);o[3].set=[q+1,s.n];return o;})).flat():[one(s,[i])]);
export const len=f=>f.reduce((a,s)=>a+s[0],0);
// where you are at t seconds
export function at(f,t){let u=t;for(let i=0;i<f.length;i++){const [d,a,b,o]=f[i];if(u<d)return{i,n:f.length,a:b===undefined?a:lerp(a,b,u/d),left:d-u,d,o:o||{},next:f[i+1],start:t-u};u-=d;}return null;}
// Weighted power over the whole thing, and from it a load number: an hour at FTP is 100
const _ring=new Float64Array(30);
export function stats(f){let s=0,q=0,n=0,tot=0,sum=0,mx=0,sp=false;
 for(let si=0;si<f.length;si++){const r=f[si],d=r[0],a=r[1],b=r[2]===undefined?a:r[2],o=r[3];if(o?.k==='max')sp=true;else if(!o?.k){if(a>mx)mx=a;if(b>mx)mx=b;}
  const step=(b-a)/d;for(let i=0;i<d;i++){const v=a+step*i,idx=tot%30;if(tot>=30)s-=_ring[idx];_ring[idx]=v;s+=v;sum+=v;tot++;if(tot>=30){const m=s/30;q+=m*m*m*m;n++;}}}
 const avg=tot?sum/tot:0,np=n?(q/n)**.25:avg;return{t:tot,int:np,load:Math.round(np*np*tot/36),max:mx,sprint:sp,avg};}

export const KINDS=[['easy','Recovery'],['endure','Endurance'],['tempo','Tempo'],['sweet','Sweet spot'],['thresh','Threshold'],['ou','Over-unders'],['vo2','VO2 max'],['sprint','Sprints'],['climb','Climbing'],['cad','Cadence'],['short','Short on time']];
// What each kind does for you, for the library page
export const WHY={easy:'Loosens the legs without adding any work to them.',endure:'Builds the engine that everything else runs on.',tempo:'Steady pressure you could hold for hours, if you had them.',sweet:'Most of the gain of threshold, with less to recover from.',thresh:'Raises the power you can hold for about an hour.',ou:'Teaches you to recover while still working hard.',vo2:'Raises the ceiling. Short, hard, and over soon.',sprint:'All-out efforts. You get your gears back for these.',climb:'Long pressure at a slower cadence, like a real hill.',cad:'Smoother, faster legs at watts that don\u2019t hurt.',short:'Under half an hour, warm-up included.'};
const W=(id,k,name,src,blurb)=>({id,k,name,src,blurb});
export const LIB=[
 W('wake','easy','Slow Coffee','5m 45-60, 10m 62, 5m 60-40','An easy spin. Nobody is timing you.'),
 W('laundry','easy','Fold the Laundry','5m 40-50, 20m 52, 5m 50-40','Thirty minutes of doing very little, properly.'),
 W('couch','easy','Couch With Pedals','5m 40-50, 4x(6m 52@85, 1m 45@100), 5m 48-40','A rest day for people who can\u2019t sit still.'),
 W('loose','easy','Loose Change','6m 45-55, 6x(30s 55@110, 2m30s 50@85), 6m 50-40','Quick feet, light legs, no sweat worth mentioning.'),
 W('yesterday','easy','About Yesterday','8m 40-55, 24m 55, 8m 55-40','For the day after the day you overdid it.'),
 W('longweek','endure','Long Week','8m 45-65, 30m 68, 7m 60-45','Forty-five steady minutes. Bring a podcast.'),
 W('plain','endure','Plain Toast','10m 45-65, 45m 66, 5m 60-45','No topping. That is the point.'),
 W('rollers','endure','Quiet Rollers','10m 45-65, 8x(4m 65, 2m 75), 7m 60-45','Small rises in the road, and nothing worse than that.'),
 W('bus','endure','Missed the Bus','10m 45-65, 3x(18m 70, 2m 60), 5m 60-45','An hour and a quarter of getting there anyway.'),
 W('sunday','endure','Sunday Paper','10m 45-65, 5x(16m 68, 2m 80), 5m 60-45','All the sections, including the one about gardens.'),
 W('kicks','endure','Pocket Kicks','10m 45-68, 6x(7m 67, 15s max, 45s 50), 7m 60-45','Easy riding with six sprints hidden inside it.'),
 W('freight','endure','Night Freight','10m 45-65, 100m 69, 10m 60-45','Two hours. It does not stop at your station.'),
 W('mossy','tempo','Moss Builder','7m 45-72, 3x(6m 88, 3m 55), 4m 60-40','Three steady blocks that grow on you.'),
 W('kettle','tempo','Kettle On','10m 45-72, 2x(12m 80, 4m 55), 6m 60-40','Warm, but never boiling.'),
 W('meeting','tempo','Could Have Been an Email','10m 45-72, 3x(10m 82, 4m 55), 6m 60-40','Three long meetings with short breaks.'),
 W('ladder','tempo','Borrowed Ladder','10m 45-70, 4m 76, 4m 80, 4m 84, 4m 88, 4m 84, 4m 80, 4m 76, 8m 58-40','Up in small steps, and back down the same ones.'),
 W('diesel','tempo','Old Diesel','10m 45-72, 2x(20m 83, 5m 55), 8m 60-40','Slow to start. Impossible to stop.'),
 W('surges','tempo','Someone Keeps Attacking','10m 45-72, 3x(4m 82, 20s 115, 4m 82, 20s 115, 3m 55), 7m 60-40','Steady tempo, and a rider who won\u2019t sit still.'),
 W('hem','sweet','The Sweet Hem','8m 45-75, 3x(8m 90, 3m 55), 6m 58-40','A tidy first taste of sweet spot.'),
 W('jam','sweet','Jam Sandwich','10m 45-75, 2x(5m 88, 5m 92, 5m 88, 4m 55), 6m 58-40','The good part is in the middle.'),
 W('fudge','sweet','Fudge the Numbers','10m 45-75, 3x(12m 90, 4m 55), 6m 58-40','Thirty-six useful minutes. No fudging, really.'),
 W('dentist','sweet','Ask Your Dentist','10m 45-75, 4x(10m 91, 4m 55), 6m 58-40','Four rounds of something sweet, with consequences.'),
 W('syrup','sweet','Slow Syrup','10m 45-75, 2x(20m 90, 6m 55), 8m 58-40','Two long pours.'),
 W('molasses','sweet','Molasses in January','12m 45-75, 3x(20m 89, 5m 55), 8m 58-40','It takes as long as it takes.'),
 W('sprinkle','sweet','Sprinkles','10m 45-75, 3x(4m 90, 15s 130, 4m 90, 15s 130, 3m30s 90, 4m 55), 6m 58-40','Sweet spot with small bright things on top.'),
 W('ridge','thresh','Ridge Line','9m 45-78, 2x(12m 96, 5m 55), 7m 60-40','Two long pulls along the edge.'),
 W('fours','thresh','Four Square','10m 45-78, 4x(6m 100, 3m 55), 7m 58-40','Four corners, all the same.'),
 W('hour','thresh','Most of an Hour','10m 45-78, 3x(10m 98, 5m 55), 7m 58-40','Three tens. You will know them well.'),
 W('eights','thresh','Eight Below','10m 45-78, 5x(8m 97, 3m 55), 7m 58-40','Five eights with not quite enough rest.'),
 W('candle','thresh','Both Ends of the Candle','10m 45-78, 2x(15m 95-103, 6m 55), 7m 58-40','Each block ends harder than it began.'),
 W('twotwenty','thresh','The Usual Two','12m 45-78, 2x(20m 96, 8m 55), 8m 58-40','The one everybody has done. Twice, as it happens.'),
 W('tax','thresh','Tax Return','10m 45-78, 3m 95, 1m 55, 6m 97, 2m 55, 9m 98, 3m 55, 6m 97, 2m 55, 3m 100, 7m 58-40','It gets longer, then it gives a little back.'),
 W('fence','ou','On the Fence','10m 45-78, 3x(2m 95, 1m 105, 2m 95, 1m 105, 4m 55), 7m 58-40','Neither side of FTP is comfortable.'),
 W('tide','ou','High Tide, Low Tide','10m 45-78, 3x(3m 92, 1m 108, 3m 92, 1m 108, 4m 55), 7m 58-40','In, out, and it never quite goes away.'),
 W('neighbors','ou','Loud Neighbors','10m 45-78, 4x(1m 90, 1m 110, 1m 90, 1m 110, 1m 90, 1m 110, 4m 55), 7m 58-40','It goes quiet. Then it starts again.'),
 W('sawtooth','ou','Bread Knife','10m 45-78, 3x(2m 90-108, 2m 90-108, 2m 90-108, 5m 55), 7m 58-40','Three slow climbs to over, three drops back.'),
 W('argue','ou','Agree to Disagree','12m 45-78, 4x(2m 95, 1m 106, 2m 95, 1m 106, 2m 95, 1m 106, 5m 55), 8m 58-40','Nine minutes at a time. Nobody wins.'),
 W('geyser','vo2','Little Geysers','8m 45-75, 8x(40s 118, 1m20s 50), 4m 55-40','Eight short hard bursts.'),
 W('threes','vo2','Three Is a Crowd','10m 45-78, 5x(3m 115, 3m 50), 6m 55-40','Five threes. The third is where it gets busy.'),
 W('doorbell','vo2','Ding Dong Ditch','10m 45-78, 2x(30s 120, 30s 50, 30s 120, 30s 50, 30s 120, 30s 50, 30s 120, 30s 50, 30s 120, 30s 50, 30s 120, 30s 50, 30s 120, 30s 50, 30s 120, 5m 50), 6m 55-40','Thirty on, thirty off. Run.'),
 W('forty','vo2','Forty Twenty Hindsight','10m 45-78, 2x(40s 118, 20s 55, 40s 118, 20s 55, 40s 118, 20s 55, 40s 118, 20s 55, 40s 118, 20s 55, 40s 118, 20s 55, 40s 118, 20s 55, 40s 118, 6m 50), 6m 55-40','You\u2019ll wish you had started easier.'),
 W('fivealive','vo2','Five Flights Up','12m 45-78, 4x(4m 110, 4m 50), 6m 55-40','The elevator is out. It has been out for a while.'),
 W('norway','vo2','Cold Sweater','12m 45-78, 4x(8m 106, 3m 55), 8m 55-40','Four long eights just over the line. Bracing.'),
 W('matches','vo2','Wet Matches','10m 45-78, 6x(2m 120, 2m30s 50), 6m 55-40','Six two-minute efforts. Each one is harder to light.'),
 W('stairs','vo2','Wrong Floor','10m 45-78, 1m 125, 1m 50, 2m 120, 2m 50, 3m 115, 3m 50, 4m 110, 4m 50, 3m 115, 3m 50, 2m 120, 2m 50, 1m 125, 7m 55-40','Up to four minutes and back down again.'),
 W('tens','sprint','Ten Seconds of Fame','12m 45-75, 8x(10s max, 2m50s 50), 6m 55-40','Eight sprints with time to be ashamed after each.'),
 W('spark','sprint','Spark Plug','12m 45-75, 2x(15s max, 45s 50, 15s max, 45s 50, 15s max, 45s 50, 15s max, 5m 50), 6m 55-40','Short rests, so the last one tells the truth.'),
 W('dog','sprint','Unleashed Dog','12m 45-78, 6x(30s 150, 4m 50), 6m 55-40','You have thirty seconds to reach the gate.'),
 W('minute','sprint','Please Hold','12m 45-78, 5x(1m 135, 4m 50), 6m 55-40','Your minute is important to us.'),
 W('leadout','sprint','Lead-Out Train','12m 45-78, 5x(2m 95, 40s 115, 15s max, 4m 50), 6m 55-40','Build, build, go. Five times.'),
 W('opener','sprint','Dress Rehearsal','12m 45-75, 3x(1m 100, 2m 55), 3x(10s max, 1m50s 50), 8m 58-45','The day before a race. Wakes the legs, spends nothing.'),
 W('switch','climb','Switchbacks','10m 45-75, 5x(4m 92@70, 45s 110@85, 2m15s 55), 6m 58-40','Steady on the straights, up a little in each bend.'),
 W('goat','climb','Reasonable Goat','10m 45-75, 4x(6m 88@65, 3m 55@95), 6m 58-40','Slow, strong pedaling. Stop if your knees object.'),
 W('fire','climb','Fire Road','10m 45-78, 25m 85-95@75, 5m 55, 5m 102@75, 8m 58-40','One long climb, and a short wall at the top.'),
 W('false','climb','False Summit','10m 45-78, 8m 92@75, 2m 60, 8m 96@75, 2m 60, 8m 100@75, 9m 58-40','That was not the top. Neither was that.'),
 W('gondola','climb','Gondola Closed','12m 45-78, 3x(5m 85@70, 5m 95@75, 2m 108@85, 5m 55), 8m 58-40','You could have ridden up. You are riding up.'),
 W('sewing','cad','Sewing Machine','8m 45-60, 8x(1m 62@110, 2m 60@88), 6m 55-40','Fast feet, still hips.'),
 W('metronome','cad','Metronome','8m 45-65, 3x(2m 68@80, 2m 68@90, 2m 68@100, 2m 68@110, 2m 55), 5m 55-40','Same watts, four speeds.'),
 W('gears','cad','Big Ring, Little Ring','8m 45-70, 5x(3m 82@60, 2m 65@105), 7m 55-40','Slow and heavy, then quick and light.'),
 W('hummingbird','cad','Hummingbird','10m 45-65, 6x(30s 60@120, 1m 60@95, 30s 60@125, 2m 58@88), 6m 55-40','Tiny, quick, and gone.'),
 W('fastten','cad','Quick Tens','12m 45-72, 3x(10m 80@102, 5m 58@88), 7m 55-40','Three tens above a hundred. Smooth is the whole job.'),
 W('kettle20','short','Before the Kettle Boils','4m 45-75, 6x(30s 118, 30s 50), 3m 60-40','Thirteen minutes. The tea will wait.'),
 W('lunch','short','Desk Lunch','5m 45-78, 2x(5m 95, 2m 55), 3m 60-40','Twenty-two minutes, and back before anyone asks.'),
 W('call','short','On Mute','5m 45-78, 5x(1m 115, 1m 50), 2x(2m 90, 1m 55), 3m 60-40','You are still technically in the meeting.'),
 W('oven','short','While the Oven Heats','5m 45-78, 12m 88-94, 3m 60-40','One block. Then dinner.'),
 W('tabs','short','Too Many Tabs','6m 45-78, 8x(20s 140, 10s 50), 4m 50, 8x(20s 140, 10s 50), 4m 55-40','Twenty on, ten off, and nothing will close.'),
 W('excuse','short','No Excuse','4m 45-75, 3m 90, 1m 55, 2m 100, 1m 55, 1m 112, 1m 50, 1m 118, 4m 58-40','Eighteen minutes. You had eighteen minutes.')];
// lazy per-workout parsing & stats so module load does zero work until Pain Cave is opened
const ready=(w,eager=false)=>{let t=eager?parse(w.src):null,b=eager?flat(t):null,st=null;return{...w,get t(){return t??=parse(w.src);},get b(){return b??=flat(this.t);},get st(){return st??=stats(this.b);}};};
export const NONE={id:'none',name:'No workout',blurb:'The hills set the resistance.'};
export const LIBRARY=LIB.map(w=>ready(w,false)),FIND=new Map(LIBRARY.map(w=>[w.id,w]));
// a rider's own workout as saved: {id,name,src}. Returns null for one that can not be read, so a damaged save never breaks the page
export function own(o){try{return ready({id:String(o.id),k:'own',name:String(o.name||'My workout').slice(0,LIM.name),src:o.src,blurb:'',own:1},true);}catch{return null;}}

/* ---- the editor: every change returns a new list, so undo is a stack of old ones ---- */
const cp=t=>t.map(s=>s.r?{...s,r:s.r.map(r=>({...r}))}:{...s}),snap=(v,s)=>Math.round(v/s)*s;
export const FRESH=()=>parse('10m 45-75, 5m 90, 3m 55, 7m 60-40');
export const NEW={steady:{d:300,a:.75},ramp:{d:300,a:.5,b:.8},free:{d:300,k:'free'},max:{d:15,k:'max'},repeat:{n:4,r:[{d:180,a:1},{d:120,a:.55}]}};
const spot=(t,[i,j])=>j===undefined?[t,i]:[t[i].r,j];
export const get=(t,at)=>{const [l,i]=spot(t,at);return l?.[i];};
// next bigger or smaller time: fine steps when short, coarse when long
export function nudge(d,dir){const s=dir>0?(d<60?5:d<180?15:d<600?30:d<3600?60:300):(d<=60?5:d<=180?15:d<=600?30:d<=3600?60:300);return clamp(snap(d+dir*s,s),...LIM.d);}
export function edit(t,at,k,dir){const n=cp(t),[l,i]=spot(n,at),s=l[i];if(k==='n')s.n=clamp(s.n+dir,...LIM.n);else if(k==='d')s.d=nudge(s.d,dir);else if(k==='a'||k==='b')s[k]=clamp(+(s[k]+dir*.01).toFixed(3),...LIM.w);else if(k==='c')s.c=s.c?clamp(s.c+dir*5,...LIM.c):90;
 else if(k==='noc')delete s.c;else if(k==='type'){const q=NEW[dir];for(const x of['a','b','k'])delete s[x];Object.assign(s,q,{d:dir==='max'&&s.d>60?q.d:s.d});if(dir!=='ramp'&&s.c===undefined)delete s.c;}
 if(k==='b'&&s.b===s.a)s.b=clamp(s.a+dir*.01,...LIM.w);return fits(n)?n:t;}
const fits=t=>{const f=flat(t);return f.length<=LIM.steps&&len(f)<=LIM.total;};
// puts a new step after the chosen one. Groups never go inside groups
export function add(t,at,kind){const n=cp(t),s=cp([NEW[kind]])[0],in_=at&&at[1]!==undefined&&!s.r,[l,i]=at?in_?spot(n,at):[n,at[0]]:[n,n.length-1];l.splice(i+1,0,s);return fits(n)?[n,in_?[at[0],i+1]:[i+1]]:[t,at];}
export function copy(t,at){const n=cp(t),[l,i]=spot(n,at);l.splice(i+1,0,cp([l[i]])[0]);return fits(n)?[n,[...at.slice(0,-1),at.at(-1)+1]]:[t,at];}
export function remove(t,at){const n=cp(t),[l,i]=spot(n,at);l.splice(i,1);if(at.length>1&&!l.length)n.splice(at[0],1);if(!n.length)return[t,at];return[n,at.length>1&&l.length?[at[0],Math.min(i,l.length-1)]:[Math.min(at[0],n.length-1)]];}
export function move(t,at,dir){const n=cp(t),[l,i]=spot(n,at),j=i+dir;if(j<0||j>=l.length)return[t,at];[l[i],l[j]]=[l[j],l[i]];return[n,[...at.slice(0,-1),j]];}
// wrap a step in a repeat, or take a group apart
export function group(t,i){const n=cp(t),s=n[i];if(s.r)n.splice(i,1,...s.r);else n[i]={n:2,r:[s]};return fits(n)?n:t;}

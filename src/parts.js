// The workshop: small parts you buy, what each one does to the bike, and how it looks when it's on.
// kg = weight change, a = air drag area change, sm / ro = rolling on smooth and rough ground, eff = how much of your power reaches the wheel.
import * as THREE from 'three';import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';import * as G from './garage.js';import * as BKit from './bikekit.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
import {boltSteel} from './xc.js';
import {gearing,rOf,ovalScale} from './drivetrain.js';
export const COL={black:['Black','#15171a'],silver:['Silver','#d5dadd'],gold:['Gold','#dca52c'],red:['Red','#d0222e'],orange:['Orange','#ea6f22'],pink:['Pink','#ee5da2'],purple:['Purple','#7b4fd0'],blue:['Blue','#2b6fe0'],white:['White','#f4f1e6'],yellow:['Yellow','#ffd21f'],green:['Green','#4fae4a'],tan:['Tan','#b0834f'],brown:['Brown','#7a4526'],cream:['Cream','#e9dcbb'],oil:['Oil slick','conic-gradient(from 40deg,#ff5fa8,#ffb84a,#6fe08a,#3fc4e8,#7a5cf0,#ff5fa8)']};
// a maker from BRANDS and what they call the thing, so a name is only ever written once. t: the only kind of bike it fits
const SHORT={kfc:'KFC'},o=(b,n,p,m,bl)=>({b,n:b?((SHORT[b]||G.BRANDS[b].name)+' '+n).trim():n,p,bl,...m}),MET=['black','silver','gold','red','orange','pink','purple','blue','oil'];
const road={t:['road']},grav={t:['gravel']},mtb={t:['mtb']};
export const PARTS={
 group:{n:'Drivetrain',col:[],k:{
  stock:o(0,'As it comes',0,{},'It shifts. Usually when asked.'),
  sorry:o('shim','Sorry',0,{...road,kg:.35,eff:.992},'Apologizes before every shift.'),
  fine:o('shim','One-Oh-Fine',300,{...road,kg:.15,eff:.997},'It\u2019s fine. It\u2019s really fine.'),
  rival:o('scram','Rivalry',450,{...road,kg:.12,eff:.998},'Wireless, and a little competitive.'),
  ultimato:o('shim','Ultimato',650,{...road,kg:-.09,eff:1.003},'Does the job, never brags. Your sensible friend owns it.'),
  farce:o('scram','Farce',900,{...road,kg:-.12,eff:1.003},'Rouge with a sense of humor.'),
  chorus:o('champ','Chorus Line',1100,{...road,kg:-.15,eff:1.004},'Kicks in unison.'),
  rouge:o('scram','Rouge',1900,{...road,kg:-.24,eff:1.005},'No wires, no patience. Shifts when you think about it.'),
  durable:o('shim','Durable-Ace',2100,{...road,kg:-.2,eff:1.007},'Perfect, and a bit smug about being perfect.'),
  champ:o('champ','Super Wretched',3200,{...road,kg:-.31,eff:1.006},'Carbon, titanium and feelings. Improves with age, like the invoice.'),
  grrx:o('shim','GRRX',700,{...grav,kg:-.05,eff:1.003},'Growls, politely.'),
  explore:o('scram','Rouge Explor\u00e9ish',1800,{...grav,kg:-.2,eff:1.004},'Ten to forty-six, and a map.'),
  eekar:o('champ','Eek-ar',2400,{...grav,kg:-.22,eff:1.005},'Thirteen gears and one small scream.'),
  deorly:o('shim','Deorly',250,{...mtb,kg:.2,eff:.998},'Early to the trail, late to the party.'),
  slex:o('shim','SLEX',600,{...mtb,kg:-.05,eff:1.002},'Good at everything, which nobody has forgiven.'),
  gwhiz:o('scram','G-Whiz Seagull',700,{...mtb,kg:.05,eff:1.002},'Steals chips at a fair price.'),
  extra:o('shim','XTRA',1500,{...mtb,kg:-.22,eff:1.006},'Extra crisp. Extra money.'),
  seagull:o('scram','Double-X Seagull',1900,{...mtb,kg:-.26,eff:1.004},'Steals your chips, then shifts under full power.')}},
 crank:{n:'Crank and rings',col:[],k:{
  stock:o(0,'Comes with the drivetrain',0,{},'Round, and it goes round.'),
  ringbolts:o('champ','Super Wretched ring bolts',120,{kg:-.008},'Six tiny bolts, each with a lawyer.'),
  oval:o('garb','oval ring',220,{eff:1.002},'Round is a suggestion. Your knees disagree.'),
  watts:o('scram','Watt-Up power crank',900,{kg:.03,sv:1},'Shows your watts to everyone, including you.')}},
 cass:{n:'Cassette',col:[],k:{
  stock:o(0,'Comes with the drivetrain',0,{},'A pile of cogs in order of regret.'),
  rainbow:o('scram','XG-1290 Rainbow',400,{kg:-.04},'Oil-slick finish. Shifts the same, looks louder.'),
  durcass:o('shim','Durable-Ace cassette',450,{kg:-.06},'Twelve perfect circles.'),
  garb:o('garb','10-52 Lightweight',650,{...mtb,kg:-.12},'Hand-machined from a single block of guilt.')}},
 chain:{n:'Chain',cp:60,col:['silver','black','gold','red','oil'],cn:'Chain color',k:{
  stock:o('kfc','Original Recipe',0,{},'Leaves a tattoo on your right calf.'),
  wax:o('kfc','Hot Wax',120,{eff:1.009},'Dipped, not fried.'),
  flat:o('scram','Flattop',220,{kg:-.01,eff:1.004},'Flat on top. Nobody knows why.'),
  hollow:o('kfc','Extra Crispy Hollow',290,{kg:-.035,eff:1.009},'Drilled full of holes. You paid for the holes.')}},
 pulley:{n:'Pulleys',col:[],k:{
  stock:o(0,'Two Small Wheels',0,{},'They have been turning this whole time. Nobody thanked them.'),
  cage:o('garb','cage',300,{...mtb,kg:-.01,eff:1.002},'Holds a 52 like it is nothing.'),
  big:o('cspd','Big Wheels',550,{kg:.02,eff:1.006},'Oversized pulleys. Keep on turning.')}},
 bb:{n:'Bottom bracket',cp:50,col:MET,cn:'Cup color',k:{
  stock:o(0,'Press Fit and Hope',0,{},'Creaks on climbs. So do you.'),
  nope:o('nope','Stainless',90,{eff:1.002},'Does it creak? See name.'),
  phil:o('phil','',190,{kg:.03,eff:1.004},'Heavy, smooth and older than you. Phil would. Phil did.'),
  king:o('karen','ThreadBare',260,{kg:-.01,eff:1.005},'Stays quiet. Asks for the manager anyway.'),
  ceramic:o('cspd','bottom bracket',640,{kg:-.025,eff:1.008},'Saves about as much power as closing your mouth.')}},
 brakes:{n:'Brakes',col:[],k:{
  stock:o(0,'Original brakes',0,{},'The brakes supplied with this frame.'),
  ice:o('shim','Durable-Ace Ice',480,{t:['road','gravel']},'Low-profile two-piston calipers and finned 160 mm rotors.'),
  rouge:o('scram','Rouge HRD',550,{t:['road','gravel']},'Silver flat mounts and slotted 160 mm rotors.'),
  trail:o('shim','XTRA Trail',420,mtb,'Four pistons, cooling fins and short alloy blades.'),
  motif:o('scram','Motif Ultimate',620,mtb,'Clear anodized bodies, carbon blades and four-piston calipers.'),
  v4:o('nope','Tech Support V4',680,mtb,'Machined four-piston bodies with contrasting bore caps.')}},
 saddle:{n:'Saddle',col:[],k:{
  stock:o(0,'Original saddle',0,{},'The saddle supplied with this frame.'),
  volt:o(0,'Watt Else 142',110,{},'A raised tail, rounded shoulders and chromoly rails.'),
  argo:o(0,'Physique Tempo Cargo 150',195,{},'A broad platform with a pressure relief opening and alloy rails.'),
  power:o('capitalized','Power Trip 143',320,{},'A short nose, open center and oval carbon rails.')}},
 wheels:{n:'Wheels',spin:1},
 tires:{n:'Tires',spin:1,cp:40,col:['black','tan','cream','white','red','blue'],cn:'Sidewalls',k:G.TIRES},
 hubs:{n:'Hubs',spin:1,cp:60,col:MET,cn:'Hub color',k:{
  stock:o(0,'Whatever Came With It',0,{},'It goes around. It has always gone around.'),
  loud:o('ched','240-Day Aged',180,{kg:-.015,sm:.997,ro:.998,hub:'loud'},'A firm, confident click. People assume you know things.'),
  yorks:o('nope','Pro 5',220,{kg:.01,sm:.995,ro:.997,hub:'loud'},'The sound of Yorkshire.'),
  hush:o('phil','Hush',280,{kg:.03,sm:.992,ro:.996,hub:'silent'},'Phil would rather not talk about it.'),
  bees:o('karen','Complaint Hub',380,{kg:-.02,sm:.993,ro:.996,hub:'bees'},'Everyone will know when you stop pedaling. Everyone.'),
  ceramic:o('cspd','hubs',620,{kg:-.04,sm:.975,ro:.988},'Tiny plates, spinning. You will bring them up at dinner.')}},
 spokes:{n:'Spokes',spin:1,cp:50,col:['black','silver','white','gold','red','orange','pink','purple','blue','oil'],cn:'Spoke color',k:{
  stock:o(0,'Round Steel',0,{},'Many thin wires, all holding a grudge.'),
  blade:o('ched','Aero Comt\u00e9',140,{kg:-.03,a:-.0011},'Flat steel. Slips through the air, spreads nicely.'),
  carbon:o(0,'Carbon Sticks',620,{kg:-.13,a:-.0014},'Stiff, light and impossible to find on a Sunday.')}},
 bars:{n:'Bars',cp:25,col:['black','white','brown','red','pink','blue','yellow','green'],cn:'Bar tape',k:{
  stock:o(0,'Plain Alloy',0,{},'Bends you can trust.'),
  carbon:o(0,'Carbon',350,{kg:-.12},'Same shape, less of it.'),
  wing:o(0,'Carbon Aero',780,{kg:-.09,a:-.0045},'Flat on top, priced on top.')}},
 bolts:{n:'Bolts',cp:30,col:['black','silver','gold','red','orange','purple','blue','oil'],cn:'Bolt color',k:{
  stock:o(0,'Steel Bolts',0,{},'Eleven bolts nobody has ever looked at.'),
  alu:o(0,'Soda Can Bolts',70,{kg:-.022},'Aluminum. Tighten with your feelings, not your arms.'),
  ti:o('torq','Titanium',220,{kg:-.031},'Everyone\u2019s talking about our bolts.'),
  rainbow:o('torq','Rainbow Ti',260,{kg:-.031},'Same weight, louder.'),
  gold:o('torq','Gold Ti',320,{kg:-.031},'Same bolts. Now jewelry.')}},
 ties:{n:'Zip ties',col:[],k:{
  stock:o(0,'Black Zip Ties',0,{},'Holding this whole thing together.'),
  match:o('torq','Color-Matched Zip Ties',45,{kg:-.0004},'Saves 0.4 grams. Adds 40 percent drip.'),
  flush:o('torq','Flush-Cut Aero Zip Ties',60,{a:-.00001},'Trimmed flush. Saves a watt, allegedly.')}},
 bottle:{n:'Water bottle',cp:10,col:['white','black','silver','red','orange','yellow','green','blue','purple','pink'],cn:'Bottle',bn:'Stripe',k:{
  stock:o(0,'Free With the Bike',0,{},'Tastes faintly of the factory.'),
  camel:o(0,'Squeezy Bottle',15,{kg:-.01},'Soft, squeezable and a little rude.'),
  thermo:o(0,'Lukewarm Flask',45,{kg:.11},'Keeps cold drinks cool and hot drinks also cool.'),
  aero:o(0,'Slippery Flask',140,{kg:.02,a:-.0016},'Shaped by the wind. Holds four sips.'),
  none:o(0,'No Bottle',0,{kg:-.08},'Lighter. You will think about it for hours.')}}};
const hasBottle=k=>{if(!(k in BKit.BOTTLE)){BKit.frame(k,undefined,1);BKit.BOTTLE[k]??=null;}return!!BKit.BOTTLE[k];};
const CARBON=k=>G.priceOf(k)>=2000;
// Geometry for included equipment. These are not purchases or stat modifiers.
export function factoryPart(part,k){
 const f=G.FRAMES[k],g=G.stockGroup(k),high=G.componentTier(g)==='high';
 if(part==='saddle'){
  if(f.b==='capitalized')return 'power';
  if(f.t==='mtb'&&!f.sh.bar&&!f.fat&&G.priceOf(k)>=1000)return 'volt';
  if(f.t==='gravel'&&G.priceOf(k)>=1500&&!f.sh.brown)return 'argo';
 }
 if(part==='brakes'&&!BKit.rimStop(k)&&!f.sh.fold){
  if(f.sh.xcKit)return 'motif';
  if(high&&f.t==='mtb'&&!f.sh.bar&&!f.sh.drop)return g.startsWith('Shimmyno')?'trail':'motif';
  if(high&&g.startsWith('SCRAM'))return 'rouge';
  if(high&&g.startsWith('Shimmyno'))return 'ice';
 }
 return '';
}
const FUN=['winn','puff','rib','prov','crump'];
// Bought before every kind of bike had its own list. They still fit where they were sold, for whoever has them
const OLD={tires:['marathonMinus','coarseAPro','gp5001'],group:['ultimato','rouge','durable','champ']},was=(part,kind,F)=>!F.fat&&!F.one&&!!OLD[part]?.includes(kind)&&(part==='tires'||F.t==='gravel');
// what the shop offers this bike. some wheels bring their own spokes, and expensive bikes come with carbon bars. has: what the rider owns, as part:kind
export function kinds(part,k,wid,has){const P=PARTS[part],W=G.WHEELS[wid],F=G.FRAMES[k];let L=Object.keys(P.k).filter(x=>!P.k[x].t||part==='tires'||P.k[x].t.includes(F.t));
 if(part==='brakes'){
  if(F.sh.fold||BKit.rimStop(k))return{L:[],why:'These hydraulic kits need disc mounts.'};
  if(F.t==='mtb'&&(F.sh.drop||F.sh.bar))return{L:[],why:'These brake levers need a conventional flat bar.'};
 }
 if(part==='brakes'||part==='saddle')L=L.filter(x=>x!==factoryPart(part,k));
 if(part==='saddle'&&F.sh.banana)return{L:[],why:'This seat has its own backrest and mount.'};
 if(F.sh.fold&&['group','cass','pulley'].includes(part))return{L:[],why:'The folding bike uses a hub gear and a single rear cog.'};
 if(F.one&&['group','cass','pulley'].includes(part))return{L:[],why:{group:'One gear, already chosen. There is nothing here to upgrade, and it knows that.',cass:'One cog. That is the cassette.',pulley:'No derailleur, no pulleys, no opinions about pulleys.'}[part]};
 if(part==='tires')L=L.filter(x=>x==='stock'||(F.fat?F.fat&&P.k[x].t==='fat':P.k[x].t===F.t||P.k[x].t==='fun'&&FUN.includes(F.b)));
 if(part==='spokes'&&(W.str||W.cs||W.g3))return{L:[],why:`${G.wfull(wid)} spokes are part of the wheel, so they stay. You can still color them.`};
 if(part==='bars'){if(CARBON(k))L=L.filter(x=>x!=='carbon');if(F.t==='mtb'||F.sh.bar||F.sh.deck||F.sh.quill||F.sh.wing||(F.sh.st?.[1]||0)>.03)L=L.filter(x=>x!=='wing');}
 if(part==='group'){const g=G.stockGroup(k).toLowerCase();L=L.filter(x=>x==='stock'||g!==P.k[x].n.toLowerCase());}
 if(part==='bottle'&&!hasBottle(k))return{L:[],why:'No room for a bottle on this one. Bring a friend with a bottle.'};
 if(has)for(const x of OLD[part]||[])if(!L.includes(x)&&has(part+':'+x)&&was(part,x,F))L.push(x);
 return{L};}
// does this part count and show on this bike?
export const goes=(part,kind,k,wid)=>kinds(part,k,wid).L.includes(kind)||was(part,kind,G.FRAMES[k]);
export function label(part,kind,k,wid){
 if(kind==='stock'&&(part==='saddle'||part==='brakes')){
  const included=factoryPart(part,k);
  if(included)return {...PARTS[part].k[included],p:0};
 }
 return part==='bars'&&kind==='stock'&&CARBON(k)?{...PARTS.bars.k.stock,n:'Stock Carbon',bl:'Already carbon. That is where the money went.'}:part==='bars'&&kind!=='stock'&&G.FRAMES[k].t!=='road'?{...PARTS.bars.k[kind],n:G.FRAMES[k].t==='mtb'?'Carbon Riser':'Flared '+PARTS.bars.k[kind].n}:part==='tires'&&kind==='stock'?G.houseTire(k):part==='group'&&kind==='stock'?{...PARTS.group.k.stock,n:G.stockGroup(k)}:part==='bottle'&&!hasBottle(k)?{n:'None',p:0,bl:''}:part==='spokes'&&!kinds('spokes',k,wid).L.length?{n:'Came with the wheels',p:0,bl:''}:PARTS[part].k[kind];
}
// the bike with its parts on, as the ride physics wants it
export function tuned(k,wid,fit){const b=G.build(k,wid);if(!fit)return b;const m=mods(fit,k,b.wheels);b.kg=+(b.kg+m.kg).toFixed(3);b.cda=+(b.cda+m.a).toFixed(5);b.crr={road:b.crr.road*m.sm,gravel:b.crr.gravel*m.ro,cobble:b.crr.cobble*m.ro,trail:b.crr.trail*m.ro};b.eff*=m.eff;b.hub=m.hub;if(fit.tires&&goes('tires',fit.tires.k,k,b.wheels))b.rub=G.rubber(k,fit.tires.k);const g=PARTS.group.k[fit.group?.k];if(g&&g!==PARTS.group.k.stock&&goes('group',fit.group.k,k,b.wheels))b.group=g.n;return b;}
export function mods(fit,k,wid){const m={kg:0,a:0,sm:1,ro:1,eff:1,hub:G.WHEELS[wid].hub};for(const p in fit){const d=PARTS[p]?.k?.[fit[p].k];if(!d||!goes(p,fit[p].k,k,wid))continue;m.kg+=d.kg||0;m.a+=d.a||0;m.sm*=d.sm||1;m.ro*=d.ro||1;m.eff*=d.eff||1;if(d.hub)m.hub=d.hub;}return m;}
/* ---- looks ---- */
const HC='#fe01fd',SC='#01fefd'; // stand-ins, swapped for the real color after the wheel is built
export const sidewall=(fit,k,wid)=>on(fit?.tires)?fit.tires.c:
 G.TIRES[fit?.tires?.k]?.wall&&goes('tires',fit.tires.k,k,wid)?G.TIRES[fit.tires.k].wall:null;
// Barrel finish, bearing collar, and flange radius by hub family.
const hubs={loud:['#25282c','#bf3430',.022],yorks:['#414952','#bbc2c9',.026],hush:['#bdc3c7','#56585b',.025],bees:['#343640','#c19a51',.024],ceramic:['#18191d','#a52a32',.021]};
// A bearing kit keeps the shell maker and finish of the underlying wheel.
export function hubPrint(wid,fit){
 const w=G.WHEELS[wid],h=fit?.hubs,k=h?.k,kit=hubs[k],bearing=k==='ceramic';
 const brand=kit&&!bearing?PARTS.hubs.k[k].b:w.b;
 const color=on(h)?hex(h.c):kit&&!bearing?kit[0]:w.hc;
 const dark=color!=='oil'&&lin(color).getHSL({}).l>.38;
 return {brand,model:kit?k:'',ink:dark?'#23262a':'#f0efea'};
}
export function wheelKey(wid,fit,k){const h=on(fit.hubs)||hubs[fit.hubs?.k],s=fit.spokes?.c,W=G.WHEELS[wid],kd=kinds('spokes',k,wid).L.includes(fit.spokes?.k)?fit.spokes.k:'stock';if(!h&&(!s||s==='stock')&&kd==='stock')return wid;
 const id=[wid,h&&h!=='stock'?1:0,s&&s!=='stock'?1:0,kd].join('~');if(!G.WHEELS[id])Object.defineProperty(G.WHEELS,id,{value:{...W,...(h&&h!=='stock'?{hc:HC}:{}),...(s&&s!=='stock'?{sc:SC,odd:undefined}:{}),...(kd==='blade'?{cs:.0027}:kd==='carbon'?{cs:.0042,...(s&&s!=='stock'?{}:{sc:'#1b1d20'})}:{})}});return id;} // hidden from every list of wheels
const lin=h=>new THREE.Color(h),T=new THREE.Color(),same=(c,i,q)=>Math.abs(c[i]-q.r)<.004&&Math.abs(c[i+1]-q.g)<.004&&Math.abs(c[i+2]-q.b)<.004;
const slick=u=>T.setHSL(((u%1)+1)%1,.78,.56);
// repaint the vertices that have one color (and pass a test) in another, on a private copy
function swap(b,mesh,jobs){const g=mesh.geometry=keep(b,mesh.geometry.clone()),c=g.attributes.color.array,p=g.attributes.position.array,r=g.attributes.mr?.array;for(const [from,to,mr,ok,u] of jobs){const q=lin(from),t=to==='oil'?null:lin(to);for(let i=0,n=0;i<c.length;i+=3,n+=2){if(!same(c,i,q)||(ok&&!ok(p[i],p[i+1],p[i+2])))continue;const d=t||slick(u?u(p[i],p[i+1],p[i+2]):p[i]*9+p[i+1]*3+p[i+2]*4);c[i]=d.r;c[i+1]=d.g;c[i+2]=d.b;if(mr&&r){r[n]=mr[0];r[n+1]=mr[1];}}}}
const hex=c=>c==='oil'?'oil':COL[c][1],on=f=>f&&f.c&&f.c!=='stock';
const boltM={},keep=(b,g)=>{(b.cl??=[]).push(g);return g;};
const strip=g=>{const q=g.index?g.toNonIndexed():g;q.deleteAttribute('uv');return q;};
const tint=(g,c)=>{const q=strip(g),p=q.attributes.position,a=new Float32Array(p.count*3),fn=typeof c==='function';for(let i=0;i<p.count;i++){const d=fn?c(p.getX(i),p.getY(i),p.getZ(i)):c;a[i*3]=d.r;a[i*3+1]=d.g;a[i*3+2]=d.b;}q.setAttribute('color',new THREE.BufferAttribute(a,3));return q;};
const mergeInto=(b,par,list,mat)=>{if(!list.length)return;const g=keep(b,mergeGeometries(list,false));for(const q of list)q.dispose();par.add(new THREE.Mesh(g,mat));};
// b.cl collects what this bike alone uses, so it can be freed when the parts change
export function dressParts(b,k,wid,fit,env){b.ms??=[];const F=G.FRAMES[k],geo=BKit.geoOf(k),wj=[],fj=[];
 const hub=hubs[fit.hubs?.k];
 if(on(fit.hubs)||hub)wj.push([HC,on(fit.hubs)?hex(fit.hubs.c):fit.hubs.k==='ceramic'?G.WHEELS[wid].hc:hub[0],[.95,.24],null,(x,y,z)=>x*9+Math.atan2(y,z)/6.283]);
 if(on(fit.spokes))wj.push([SC,hex(fit.spokes.c),[.7,.32],null,(x,y,z)=>Math.atan2(y,z)/6.283]);
 const wall=sidewall(fit,k,wid);
 if(wall)wj.push([BKit.WALL_INK,hex(wall),[0,.75]]);
 if(wj.length)for(const w of[b.wr,b.wf])swap(b,w,wj);
 // bars and stem: plain alloy unless they're carbon
 const near=(x,y,z)=>z>.3&&y>.8,carbon=CARBON(k)||['carbon','wing'].includes(fit.bars?.k),wing=fit.bars?.k==='wing'&&kinds('bars',k,wid).L.includes('wing');
 if(!F.sh.xcKit)fj.push(['#17191c',carbon?'#0f1012':'#7f878c',carbon?[.35,.16]:[.95,.34],near]);
 else if(fit.bars?.k==='carbon')fj.push(['#1e2024','#393c41',[.34,.19],(x,y,z)=>near(x,y,z)&&Math.abs(x)>.025]);
 if(carbon&&fit.bars?.k==='carbon')for(const h of['#e3e7e9','#dfe4e6'])fj.push([h,'#0f1012',[.35,.16],near]);
 const pal=F.paint[b.look.pt||0]||F.paint[0];
 if(on(fit.bars)){const tape=pal.t||(new THREE.Color(pal[0]).getHSL({}).l>.72&&F.t==='road'?'#f3f1ea':'#15171a');for(const h of[tape,'#141518'])fj.push([h,hex(fit.bars.c),null,(x,y,z)=>near(x,y,z)&&Math.abs(x)>(F.sh.xcKit?.254:.1)]);}
 if(on(fit.chain))for(const h of['#565d62','#c98a3a','#8b9399','#e0a24e'])fj.push([h,hex(fit.chain.c),[.95,.24],(x,y,z)=>x<0&&y<.5,(x,y,z)=>z*2.2+y]);
 // drivetrain: cranks, rings, cassette and derailleur in the maker's own finish
 const gr=goes('group',fit.group?.k,k,wid)?fit.group.k:'stock',GR={ultimato:['#3a3f45','#5b6268','#aab1b5','#3a3f45'],durable:['#16181c','#1f2226','#c9ced1','#16181c'],rouge:['#101113','#d9dde0','#b9c0c4','#b01f2a'],champ:['#0e0f11','#d8dcde','#c9a86a','#c9ced1'],extra:['#4a4f55','#23262a','#aab1b5','#4a4f55'],seagull:['#101113','#c9a24a','#c9a24a','#101113'],grrx:['#2b2f33','#4a5056','#aab1b5','#2b2f33'],chorus:['#0e0f11','#9aa1a6','#c9ced1','#0e0f11'],eekar:['#0e0f11','#d8dcde','#c9a86a','#6a4a2c'],explore:['#101113','#d9dde0','#b9c0c4','#3f5a48']}[gr];
 if(GR){const c=['champ','rouge','seagull','chorus','eekar','explore'].includes(gr)?[.3,.16]:[.9,.24],j=[['#121417',GR[0],c],['#15171a',GR[0],c],['#aeb5b9',GR[1],[.95,.22]],['#8c9498',GR[1],[.95,.26]]];if(b.ck)swap(b,b.ck,j);const back=(x,y,z)=>z<-.3&&y<.5;fj.push(['#c3c9cc',GR[2],null,back],['#202428',GR[3],[.7,.25],(x,y,z)=>back(x,y,z)&&x<-.03]);}
 const cass={rainbow:'oil',durcass:'#d3d9dc',garb:'#45494e'}[fit.cass?.k];
 b.dv?.dress((o,j)=>swap(b,o,j),{chain:on(fit.chain)?hex(fit.chain.c):null,group:GR,style:fit.chain?.k,
  cass:cass&&goes('cass',fit.cass.k,k,wid)?cass:null});
 // bottle
 const bot=BKit.BOTTLE[k],bt=fit.bottle||{};
 if(bot){const [O,U]=bot,at=(x,y,z)=>{const d=V(x,y,z).sub(O),h=d.dot(U);return[h,Math.sqrt(Math.max(0,d.lengthSq()-h*h))];},inB=(x,y,z)=>{const [h,q]=at(x,y,z);return h>-.004&&h<.19&&q<.0385;};
  if(bt.k==='camel')fj.push(['#25282c','#404b55',[.08,.54],inB]);
  if(bt.c&&bt.c!=='stock')fj.push(['#f2f3f1',hex(bt.c),[0,.32],inB]);if(bt.b&&bt.b!=='stock')fj.push(['#ff6f59',hex(bt.b),[0,.35],inB]);
  if(bt.k==='none'||bt.k==='aero'||bt.k==='thermo'){const g=b.fp.geometry=keep(b,b.fp.geometry.clone()),p=g.attributes.position,c=g.attributes.color.array,Q=['#f2f3f1','#ff6f59','#25282c'].map(lin),X_=V(1,0,0),N=U.clone().cross(X_);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(!Q.some(q=>same(c,i*3,q))||!inB(x,y,z))continue;const [h]=at(x,y,z),C=O.clone().addScaledVector(U,h),d=V(x,y,z).sub(C);if(bt.k==='none')C.copy(O);else if(bt.k==='aero')C.addScaledVector(X_,d.dot(X_)*.58).addScaledVector(N,d.dot(N)*1.12);else{C.addScaledVector(U,h*.12).add(d.multiplyScalar(h>.141?1.5:1.01));}p.setXYZ(i,C.x,C.y,C.z);}g.computeVertexNormals();}
  if(bt.t&&bt.k!=='none'){const cv=document.createElement('canvas');cv.width=1024;cv.height=256;const x=cv.getContext('2d'),bg=bt.c&&bt.c!=='stock'?hex(bt.c):'#f2f3f1',l=new THREE.Color(bg).getHSL({}).l;x.fillStyle=l>.45?'#17191c':'#f6f1e6';x.textAlign='center';x.textBaseline='middle';x.font='700 118px "Barlow Condensed"';for(const X of[256,768])x.fillText(bt.t,X,134,330);const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const mt=new THREE.MeshStandardMaterial({map:tx,transparent:true,roughness:.4,envMap:env||null,depthWrite:false}),m=new THREE.Mesh(keep(b,new THREE.CylinderGeometry(.0361,.0361,.045,48,1,true,0)),mt);const e=O.clone().addScaledVector(U,.098);m.quaternion.setFromUnitVectors(V(0,1,0),U);m.position.copy(e);m.rotateY(0);if(bt.k==='aero')m.scale.set(.6,1,1.14);b.lean.add(m);m.renderOrder=3;b.ms.push([mt,1]);keep(b,tx);keep(b,mt);}}
 const kd=fit.bolts?.k||'stock',bc=on(fit.bolts)?fit.bolts.c:kd==='ti'?'ti':kd==='rainbow'?'oil':kd==='gold'?'gold':kd==='alu'?'silver':'black';
 if((factoryPart('brakes',k)||fit.brakes?.k)&&(on(fit.bolts)||kd!=='stock'))fj.unshift([boltSteel,bc==='ti'?'#b3aca0':hex(bc),[.95,.24]]);
 if(fj.length)swap(b,b.fp,fj);
 const B=geo.BAR||V(0,.903,.532);
 if(wing){const p=b.fp.geometry.attributes.position,c=b.fp.geometry.attributes.color.array,q=lin('#0f1012');for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i));if(x>.021&&x<.2&&same(c,i*3,q)&&Math.abs(p.getZ(i)-B.z)<.02){const e=Math.min(1,(x-.021)/.03);p.setZ(i,B.z-.006*e+(p.getZ(i)-B.z)*(1+1.35*e));p.setY(i,B.y+(p.getY(i)-B.y)*(1-.42*e));}}p.needsUpdate=true;b.fp.geometry.computeVertexNormals();}
 // bolts and bottom bracket cups, merged per parent to cut tiny draw calls
 const col=i=>bc==='oil'?slick(i*.13).clone():lin(bc==='ti'?'#b3aca0':bc==='black'?'#24272b':COL[bc][1]);
 const sockM=boltM.sock??=new THREE.MeshBasicMaterial({color:'#050607'}),metalM=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.95,roughness:.24,envMap:env||null});
 b.ms.push([metalM,1.2]);keep(b,metalM);
 const batches=new Map(),batchOf=par=>{let q=batches.get(par);if(!q)batches.set(par,q=[[],[]]);return q;},UP=V(0,1,0),mq=new THREE.Quaternion(),mm=new THREE.Matrix4(),ms=V(1,1,1);
 const bolt=(par,P,ax,r,i,h=.006)=>{const [mh,sh]=batchOf(par);mq.setFromUnitVectors(UP,ax);mm.compose(P,mq,ms);
  const a=new THREE.CylinderGeometry(r*.9,r,h,20);a.applyMatrix4(mm);mh.push(tint(a,col(i)));a.dispose();
  const d=new THREE.CircleGeometry(r*.5,6).rotateX(-Math.PI/2).translate(0,h/2+.0002,0);d.applyMatrix4(mm);sh.push(strip(d));d.dispose();};
 // bottom bracket cups, outside the frame on both sides
 {const c=on(fit.bb)?fit.bb.c:'stock',finish={nope:'#92999e',phil:'#dfe4e6',king:'#405665',ceramic:'#16191e'}[fit.bb?.k];
  const bbC=c==='oil'?(x,y,z)=>slick(Math.atan2(y-.285,z+.02)/6.283):lin(c==='stock'?finish||'#24272b':COL[c][1]),[mh]=batchOf(b.lean);
  if(finish)for(const s of[-1,1])mh.push(tint(new THREE.TorusGeometry(.024,.0013,6,40).rotateY(Math.PI/2).translate(s*(F.sh.chainline?.043:.049),.285,-.02),lin(fit.bb.k==='ceramic'?'#b6222a':'#343639')));
  for(const x of[-1,1])for(const [r,w,o] of[[.0262,.011,.0445],[.022,.006,.0525]]){const g=new THREE.CylinderGeometry(r,r,w,40).rotateZ(Math.PI/2).translate(x*(o-(F.sh.chainline?.006:0)),.285,-.02);mh.push(tint(g,bbC));g.dispose();}}
 const X=V(-1,0,0),rr=(F.t==='mtb'?.066:F.t==='gravel'?.083:.098)*.74;let i=0;
 if(hub)for(const w of[b.wf,b.wr]){
  const [mh]=batchOf(w);
  for(const s of[-1,1]){
   const x=s<0&&w===b.wr?-.0145:s*.024;
   mh.push(tint(new THREE.CylinderGeometry(.014,.014,.003,24).rotateZ(Math.PI/2).translate(x-s*.004,0,0),lin(hub[1])),
    tint(new THREE.TorusGeometry(hub[2]-.002,.0014,6,28).rotateY(Math.PI/2).translate(x+s*.002,0,0),lin(hub[1])));
  }
 }
 const crank=fit.crank?.k;
 if(b.ck&&crank&&crank!=='stock'){
  const G=gearing(k),r=rOf(G.rings.at(-1)),x=(G.outer??-.045)-(geo.dx||0);
  if(crank==='oval'){
   const g=b.ck.geometry=keep(b,b.ck.geometry.clone()),p=g.attributes.position;
   for(let j=0;j<p.count;j++){
    const y=p.getY(j),z=p.getZ(j),d=Math.hypot(y,z);
    if(Math.abs(p.getX(j)-x)>.012||d<.024||d>r+.006)continue;
    const f=1+ovalScale(y,z)*Math.min(1,(d-.024)/.02);
    p.setXYZ(j,p.getX(j),y*f,z*f);
    const mr=g.attributes.mr,mark=mr.getX(j);
    if(mark>2&&mark<3)mr.setX(j,2+(mark-2)*f);
   }
   g.computeVertexNormals();
  }else if(crank==='watts'){
   const [mh]=batchOf(b.ck);
   for(const [radius,width,offset,color] of [[.034,.008,.009,'#292d33'],[.03,.002,.014,'#4b5259'],[.024,.003,.015,'#191a1d']])
    mh.push(tint(new THREE.CylinderGeometry(radius,radius,width,32).rotateZ(Math.PI/2).translate(x-offset,0,0),lin(color)));
  }else if(crank==='ringbolts')for(let j=0;j<6;j++){
   const a=j*Math.PI/3;
   bolt(b.ck,V(x-.003,Math.cos(a)*(r-.009),Math.sin(a)*(r-.009)),X,.0048,i++);
  }
 }
 if(b.ck&&F.t!=='mtb'){if(crank!=='ringbolts')for(let j=0;j<4;j++)bolt(b.ck,V(F.sh.chainline-.0075,Math.cos(j*1.571)*rr,Math.sin(j*1.571)*rr),X,.0062,i++);bolt(b.ck,V(-.0885,0,0),X,.0095,i++);}
 bolt(b.wf,V(-.0535,0,0),X,.0085,i++,.007);bolt(b.lean,V(-.071-(geo.dx||0),geo.REAR.y-.016,geo.REAR.z-.016),X,.0065,i++);
 if(!F.sh.xcKit&&!F.sh.quill&&!F.sh.bar&&!F.sh.vstem)for(const x of[-1,1])for(const y of[-1,1])bolt(b.lean,V(x*.0125,B.y+y*.0095,B.z+.0165),V(0,0,1),.0046,i++,.005);
 for(const [par,[mh,sh]] of batches){mergeInto(b,par,mh,metalM);mergeInto(b,par,sh,sockM);}
 // zip ties: round the bars where the hoses run, in the color of the frame if you paid for that. The free ones are too dull to draw
 const zk=fit.ties?.k;if(zk==='match'||zk==='flush'){const zc=zk==='match'?(b.look.own?b.look.bike:F.sh.rawti?pal[1]:pal[0]):'#15171a',m=new THREE.MeshStandardMaterial({color:zc,roughness:.45,envMap:env||null}),zg=[];
  for(const [x,dy,dz] of[[.045,.012,.012],[-.045,.012,.012],[.075,.006,.006],[-.075,.006,.006]]){const g=new THREE.TorusGeometry(.0185,.0022,8,28).rotateY(Math.PI/2).translate(x,B.y,B.z);zg.push(strip(g));g.dispose();if(zk==='match'){const t=new THREE.BoxGeometry(.0024,.013,.0012).translate(x,B.y-.0235,B.z-.004);zg.push(strip(t));t.dispose();}}
  mergeInto(b,b.lean,zg,m);b.ms.push([m,1]);keep(b,m);}
}

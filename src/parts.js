// The workshop: small parts you buy, what each one does to the bike, and how it looks when it's on.
// kg = weight change, a = air drag area change, sm / ro = rolling on smooth and rough ground, eff = how much of your power reaches the wheel.
import * as THREE from 'three';import * as G from './garage.js';import * as BKit from './bikekit.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const COL={black:['Black','#15171a'],silver:['Silver','#d5dadd'],gold:['Gold','#dca52c'],red:['Red','#d0222e'],orange:['Orange','#ea6f22'],pink:['Pink','#ee5da2'],purple:['Purple','#7b4fd0'],blue:['Blue','#2b6fe0'],white:['White','#f4f1e6'],yellow:['Yellow','#ffd21f'],green:['Green','#4fae4a'],tan:['Tan','#b0834f'],brown:['Brown','#7a4526'],cream:['Cream','#e9dcbb'],oil:['Oil slick','conic-gradient(from 40deg,#ff5fa8,#ffb84a,#6fe08a,#3fc4e8,#7a5cf0,#ff5fa8)']};
const o=(n,p,m,bl)=>({n,p,bl,...m});
export const PARTS={
 wheels:{n:'Wheels',spin:1},
 tires:{n:'Tires',spin:1,cp:40,col:['black','tan','cream','red','blue'],cn:'Sidewalls',k:{
  stock:o('House Rubber',0,{},'Black, round, included.'),
  thick:o('Shwallow Marathon Minus',90,{kg:.16,sm:1.07,ro:.95},'Glass, gravel and criticism bounce right off.'),
  quick:o('Victoria Coarse-a',160,{kg:-.05,sm:.93,ro:.985},'Supple and fast. Best before the first pothole.'),
  race:o('Incontinental GP5001',340,{kg:-.1,sm:.87,ro:.975},'The fastest one. Leaks a little when it gets excited.')}},
 hubs:{n:'Hubs',spin:1,cp:60,col:['black','silver','gold','red','orange','pink','purple','blue','oil'],cn:'Hub color',k:{
  stock:o('Whatever Came With It',0,{},'It goes around. It has always gone around.'),
  loud:o('DT Ched Extra Sharp',180,{kg:-.015,sm:.997,ro:.998,hub:'loud'},'A firm, confident click. People assume you know things.'),
  hush:o('Phonyx Silent',280,{kg:.03,sm:.992,ro:.996,hub:'silent'},'Coasts without a sound. Sneak up on friends.'),
  bees:o('Crisp King Buzz',380,{kg:-.02,sm:.993,ro:.996,hub:'bees'},'Everyone will know when you stop pedaling. Everyone.'),
  ceramic:o('Ceramic Speeding',620,{kg:-.04,sm:.975,ro:.988},'Tiny plates, spinning. You will bring them up at dinner.')}},
 spokes:{n:'Spokes',spin:1,cp:50,col:['black','silver','white','gold','red','orange','pink','purple','blue','oil'],cn:'Spoke color',k:{
  stock:o('Round Steel',0,{},'Many thin wires, all holding a grudge.'),
  blade:o('Say-Please Blades',140,{kg:-.03,a:-.0011},'Flat steel. Slips through the air, spreads nicely.'),
  carbon:o('Carbon Sticks',620,{kg:-.13,a:-.0014},'Stiff, light and impossible to find on a Sunday.')}},
 bb:{n:'Bottom bracket',cp:50,col:['black','silver','gold','red','orange','pink','purple','blue','oil'],cn:'Cup color',k:{
  stock:o('Press Fit and Hope',0,{},'Creaks on climbs. So do you.'),
  nope:o('Nope',90,{eff:1.002},'Does it creak? See name.'),
  phil:o('Phil Would',190,{kg:.03,eff:1.004},'Heavy, smooth and older than you. Phil would. Phil did.'),
  king:o('Crisp King',260,{kg:-.01,eff:1.005},'Stays crunchy in milk, never in the frame.'),
  ceramic:o('Ceramic Speeding',640,{kg:-.025,eff:1.008},'Saves about as much power as closing your mouth.')}},
 bars:{n:'Bars',cp:25,col:['black','white','brown','red','pink','blue','yellow','green'],cn:'Bar tape',k:{
  stock:o('Plain Alloy',0,{},'Bends you can trust.'),
  carbon:o('Envy Carbon',350,{kg:-.12},'Same shape, less of it.'),
  wing:o('Envy Wing',780,{kg:-.09,a:-.0045},'Flat on top like a tiny airplane. Do not flap.')}},
 bolts:{n:'Bolts',cp:30,col:['black','silver','gold','red','orange','purple','blue','oil'],cn:'Bolt color',k:{
  stock:o('Steel Bolts',0,{},'Eleven bolts nobody has ever looked at.'),
  alu:o('Soda Can Bolts',70,{kg:-.022},'Aluminum. Tighten with your feelings, not your arms.'),
  ti:o('Titanium Bolts',220,{kg:-.031},'Saves less than a sip of water. Worth every coin.')}},
 group:{n:'Drivetrain',col:[],k:{
  stock:o('As it comes',0,{},'It shifts. Usually when asked.'),
  ultimato:o('Shimmyno Ultimato',650,{kg:-.09,eff:1.003},'Does the job, never brags. Your sensible friend owns it.'),
  rouge:o('SCRAM Rouge',1900,{kg:-.24,eff:1.005},'No wires, no patience. Shifts when you think about it.'),
  durable:o('Shimmyno Durable-Ace',2100,{kg:-.2,eff:1.007},'Perfect, and a bit smug about being perfect.'),
  champ:o('Champagnolo Super Wretched',3200,{kg:-.31,eff:1.006},'Carbon, titanium and feelings. Improves with age, like the invoice.'),
  extra:o('Shimmyno XTRA',1500,{kg:-.22,eff:1.006},'Extra crisp. Extra money.'),
  seagull:o('SCRAM Double-X Seagull',1900,{kg:-.26,eff:1.004},'Steals your chips, then shifts under full power.')}},
 bottle:{n:'Water bottle',cp:10,col:['white','black','silver','red','orange','yellow','green','blue','purple','pink'],cn:'Bottle',bn:'Stripe',k:{
  stock:o('Free With the Bike',0,{},'Tastes faintly of the factory.'),
  camel:o('Camelbutt Squeezy',15,{kg:-.01},'Soft, squeezable and a little rude.'),
  thermo:o('Lukewarm Flask',45,{kg:.11},'Keeps cold drinks cool and hot drinks also cool.'),
  aero:o('Slippery Flask',140,{kg:.02,a:-.0016},'Shaped by the wind. Holds four sips.'),
  none:o('No Bottle',0,{kg:-.08},'Lighter. You will think about it for hours.')}},
 chain:{n:'Chain',cp:60,col:['silver','black','gold','red','oil'],cn:'Chain color',k:{
  stock:o('Oily Chain',0,{},'Leaves a tattoo on your right calf.'),
  wax:o('Silky Hot Wax',120,{eff:1.009},'Dipped in hot wax. Clean, quiet and a little smug.'),
  hollow:o('OMG Hollow',290,{kg:-.035,eff:1.009},'Waxed, then drilled full of holes. You paid for the holes.')}}};
const hasBottle=k=>{if(!(k in BKit.BOTTLE)){BKit.frame(k,undefined,1);BKit.BOTTLE[k]??=null;}return!!BKit.BOTTLE[k];};
const CARBON=k=>G.priceOf(k)>=2000;
// what this bike can take: some wheels bring their own spokes, and expensive bikes come with carbon bars
export function kinds(part,k,wid){const P=PARTS[part],W=G.WHEELS[wid],F=G.FRAMES[k];let L=Object.keys(P.k);
 if(part==='spokes'&&(W.str||W.cs||W.g3))return{L:[],why:`${G.wfull(wid)} spokes are part of the wheel, so they stay. You can still color them.`};
 if(part==='bars'){if(CARBON(k))L=L.filter(x=>x!=='carbon');if(F.t==='mtb'||F.sh.bar||F.sh.deck||F.sh.quill||F.sh.wing||(F.sh.st?.[1]||0)>.03)L=L.filter(x=>x!=='wing');}
 if(part==='group'){const g=(F.group||G.build(k,wid).group||'').toLowerCase(),mt=F.t==='mtb';L=L.filter(x=>x==='stock'||(mt?['extra','seagull']:['ultimato','rouge','durable','champ']).includes(x)&&!g.includes(PARTS.group.k[x].n.toLowerCase()));}
 if(part==='bottle'&&!hasBottle(k))return{L:[],why:'No room for a bottle on this one. Bring a friend with a bottle.'};
 return{L};}
export const label=(part,kind,k,wid)=>part==='bars'&&kind==='stock'&&CARBON(k)?{...PARTS.bars.k.stock,n:'Stock Carbon',bl:'Already carbon. That is where the money went.'}:part==='group'&&kind==='stock'?{...PARTS.group.k.stock,n:G.build(k,wid).group}:part==='bottle'&&!hasBottle(k)?{n:'None',p:0,bl:''}:part==='spokes'&&!kinds('spokes',k,wid).L.length?{n:'Came with the wheels',p:0,bl:''}:PARTS[part].k[kind];
// the bike with its parts on, as the ride physics wants it
export function tuned(k,wid,fit){const b=G.build(k,wid);if(!fit)return b;const m=mods(fit,k,b.wheels);b.kg=+(b.kg+m.kg).toFixed(3);b.cda=+(b.cda+m.a).toFixed(5);b.crr={road:b.crr.road*m.sm,gravel:b.crr.gravel*m.ro,cobble:b.crr.cobble*m.ro,trail:b.crr.trail*m.ro};b.eff*=m.eff;b.hub=m.hub;const g=PARTS.group.k[fit.group?.k];if(g&&g!==PARTS.group.k.stock&&kinds('group',k,b.wheels).L.includes(fit.group.k))b.group=g.n;return b;}
export function mods(fit,k,wid){const m={kg:0,a:0,sm:1,ro:1,eff:1,hub:G.WHEELS[wid].hub};for(const p in fit){const d=PARTS[p]?.k?.[fit[p].k];if(!d||!kinds(p,k,wid).L.includes(fit[p].k))continue;m.kg+=d.kg||0;m.a+=d.a||0;m.sm*=d.sm||1;m.ro*=d.ro||1;m.eff*=d.eff||1;if(d.hub)m.hub=d.hub;}return m;}
/* ---- looks ---- */
const HC='#fe01fd',SC='#01fefd'; // stand-ins, swapped for the real color after the wheel is built
export function wheelKey(wid,fit,k){const h=fit.hubs?.c,s=fit.spokes?.c,W=G.WHEELS[wid],kd=kinds('spokes',k,wid).L.includes(fit.spokes?.k)?fit.spokes.k:'stock';if((!h||h==='stock')&&(!s||s==='stock')&&kd==='stock')return wid;
 const id=[wid,h&&h!=='stock'?1:0,s&&s!=='stock'?1:0,kd].join('~');if(!G.WHEELS[id])Object.defineProperty(G.WHEELS,id,{value:{...W,...(h&&h!=='stock'?{hc:HC}:{}),...(s&&s!=='stock'?{sc:SC,odd:undefined}:{}),...(kd==='blade'?{cs:.0027}:kd==='carbon'?{cs:.0042,...(s&&s!=='stock'?{}:{sc:'#1b1d20'})}:{})}});return id;} // hidden from every list of wheels
const lin=h=>new THREE.Color(h),T=new THREE.Color(),same=(c,i,q)=>Math.abs(c[i]-q.r)<.004&&Math.abs(c[i+1]-q.g)<.004&&Math.abs(c[i+2]-q.b)<.004;
const slick=u=>T.setHSL(((u%1)+1)%1,.78,.56);
// repaint the vertices that have one color (and pass a test) in another, on a private copy
function swap(b,mesh,jobs){const g=mesh.geometry=keep(b,mesh.geometry.clone()),c=g.attributes.color.array,p=g.attributes.position.array,r=g.attributes.mr?.array;for(const [from,to,mr,ok,u] of jobs){const q=lin(from),t=to==='oil'?null:lin(to);for(let i=0,n=0;i<c.length;i+=3,n+=2){if(!same(c,i,q)||(ok&&!ok(p[i],p[i+1],p[i+2])))continue;const d=t||slick(u?u(p[i],p[i+1],p[i+2]):p[i]*9+p[i+1]*3+p[i+2]*4);c[i]=d.r;c[i+1]=d.g;c[i+2]=d.b;if(mr&&r){r[n]=mr[0];r[n+1]=mr[1];}}}}
const hex=c=>c==='oil'?'oil':COL[c][1],on=f=>f&&f.c&&f.c!=='stock';
const boltM={},keep=(b,g)=>{(b.cl??=[]).push(g);return g;};
// b.cl collects what this bike alone uses, so it can be freed when the parts change
export function dressParts(b,k,wid,fit,env){b.ms??=[];const F=G.FRAMES[k],tw=BKit.tireOf(k),R=.342-tw,geo=BKit.geoOf(k),wj=[],fj=[];
 if(on(fit.hubs))wj.push([HC,hex(fit.hubs.c),[.95,.24],null,(x,y,z)=>x*9+Math.atan2(y,z)/6.283]);
 if(on(fit.spokes))wj.push([SC,hex(fit.spokes.c),[.7,.32],null,(x,y,z)=>Math.atan2(y,z)/6.283]);
 if(on(fit.tires)){const side=F.t==='gravel'?'#a67c4e':F.t==='road'?'#232528':'#26282b';wj.push([side,hex(fit.tires.c),[0,.75],(x,y,z)=>Math.hypot(y,z)>R-tw*.75]);}
 if(wj.length)for(const w of[b.wr,b.wf])swap(b,w,wj);
 // bars and stem: plain alloy unless they're carbon
 const near=(x,y,z)=>z>.3&&y>.8,carbon=CARBON(k)||['carbon','wing'].includes(fit.bars?.k),wing=fit.bars?.k==='wing'&&kinds('bars',k,wid).L.includes('wing');
 if(!carbon)fj.push(['#17191c','#7f878c',[.95,.34],near]);else fj.push(['#17191c','#0f1012',[.35,.16],near]);
 if(carbon&&fit.bars?.k==='carbon')for(const h of['#e3e7e9','#dfe4e6'])fj.push([h,'#0f1012',[.35,.16],near]);
 const pal=F.paint[b.look.pt||0]||F.paint[0];
 if(on(fit.bars)){const tape=pal.t||(new THREE.Color(pal[0]).getHSL({}).l>.72&&F.t==='road'?'#f3f1ea':'#15171a');for(const h of[tape,'#141518'])fj.push([h,hex(fit.bars.c),null,(x,y,z)=>near(x,y,z)&&Math.abs(x)>.1]);}
 if(on(fit.chain))for(const h of['#565d62','#c98a3a','#8b9399','#e0a24e'])fj.push([h,hex(fit.chain.c),[.95,.24],(x,y,z)=>x<0&&y<.5,(x,y,z)=>z*2.2+y]);
 // drivetrain: cranks, rings, cassette and derailleur in the maker's own finish
 const gr=kinds('group',k,wid).L.includes(fit.group?.k)?fit.group.k:'stock',GR={ultimato:['#3a3f45','#5b6268','#aab1b5','#3a3f45'],durable:['#16181c','#1f2226','#c9ced1','#16181c'],rouge:['#101113','#d9dde0','#b9c0c4','#b01f2a'],champ:['#0e0f11','#d8dcde','#c9a86a','#c9ced1'],extra:['#4a4f55','#23262a','#aab1b5','#4a4f55'],seagull:['#101113','#c9a24a','#c9a24a','#101113']}[gr];
 if(GR){const c=['champ','rouge','seagull'].includes(gr)?[.3,.16]:[.9,.24],j=[['#121417',GR[0],c],['#15171a',GR[0],c],['#aeb5b9',GR[1],[.95,.22]],['#8c9498',GR[1],[.95,.26]]];if(b.ck)swap(b,b.ck,j);const back=(x,y,z)=>z<-.3&&y<.5;fj.push(['#c3c9cc',GR[2],null,back],['#202428',GR[3],[.7,.25],(x,y,z)=>back(x,y,z)&&x<-.03]);}
 // bottle
 const bot=BKit.BOTTLE[k],bt=fit.bottle||{};
 if(bot){const [O,U]=bot,at=(x,y,z)=>{const d=V(x,y,z).sub(O),h=d.dot(U);return[h,Math.sqrt(Math.max(0,d.lengthSq()-h*h))];},inB=(x,y,z)=>{const [h,q]=at(x,y,z);return h>-.004&&h<.19&&q<.0385;};
  if(bt.c&&bt.c!=='stock')fj.push(['#f2f3f1',hex(bt.c),[0,.32],inB]);if(bt.b&&bt.b!=='stock')fj.push(['#ff6f59',hex(bt.b),[0,.35],inB]);
  if(bt.k==='none'||bt.k==='aero'||bt.k==='thermo'){const g=b.fp.geometry=keep(b,b.fp.geometry.clone()),p=g.attributes.position,c=g.attributes.color.array,Q=['#f2f3f1','#ff6f59','#25282c'].map(lin),X_=V(1,0,0),N=U.clone().cross(X_);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(!Q.some(q=>same(c,i*3,q))||!inB(x,y,z))continue;const [h]=at(x,y,z),C=O.clone().addScaledVector(U,h),d=V(x,y,z).sub(C);if(bt.k==='none')C.copy(O);else if(bt.k==='aero')C.addScaledVector(X_,d.dot(X_)*.58).addScaledVector(N,d.dot(N)*1.12);else{C.addScaledVector(U,h*.12).add(d.multiplyScalar(h>.141?1.5:1.01));}p.setXYZ(i,C.x,C.y,C.z);}g.computeVertexNormals();}
  if(bt.t&&bt.k!=='none'){const cv=document.createElement('canvas');cv.width=1024;cv.height=256;const x=cv.getContext('2d'),bg=bt.c&&bt.c!=='stock'?hex(bt.c):'#f2f3f1',l=new THREE.Color(bg).getHSL({}).l;x.fillStyle=l>.45?'#17191c':'#f6f1e6';x.textAlign='center';x.textBaseline='middle';x.font='700 118px "Barlow Condensed"';for(const X of[256,768])x.fillText(bt.t,X,134,330);const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const m=new THREE.Mesh(keep(b,new THREE.CylinderGeometry(.0361,.0361,.045,48,1,true,0)),new THREE.MeshStandardMaterial({map:tx,transparent:true,roughness:.4,envMap:env||null,depthWrite:false}));const e=O.clone().addScaledVector(U,.098);m.quaternion.setFromUnitVectors(V(0,1,0),U);m.position.copy(e);m.rotateY(0);if(bt.k==='aero')m.scale.set(.6,1,1.14);b.lean.add(m);m.renderOrder=3;b.ms.push([m.material,1]);}}
 if(fj.length)swap(b,b.fp,fj);
 const B=geo.BAR||V(0,.903,.532);
 if(wing){const p=b.fp.geometry.attributes.position,c=b.fp.geometry.attributes.color.array,q=lin('#0f1012');for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i));if(x>.021&&x<.2&&same(c,i*3,q)&&Math.abs(p.getZ(i)-B.z)<.02){const e=Math.min(1,(x-.021)/.03);p.setZ(i,B.z-.006*e+(p.getZ(i)-B.z)*(1+1.35*e));p.setY(i,B.y+(p.getY(i)-B.y)*(1-.42*e));}}p.needsUpdate=true;b.fp.geometry.computeVertexNormals();}
 // bolts
 const kd=fit.bolts?.k||'stock',bc=on(fit.bolts)?fit.bolts.c:kd==='ti'?'ti':kd==='alu'?'silver':'black';
 const col=i=>bc==='oil'?slick(i*.13).clone():lin(bc==='ti'?'#b3aca0':bc==='black'?'#24272b':COL[bc][1]);
 const bolt=(par,P,ax,r,i,h=.006)=>{const m=boltM[bc+(bc==='oil'?i:'')]??=new THREE.MeshStandardMaterial({color:col(i),metalness:.95,roughness:.24,envMap:env||null}),s=boltM.sock??=new THREE.MeshBasicMaterial({color:'#050607'}),g=new THREE.Group(),a=new THREE.Mesh(keep(b,new THREE.CylinderGeometry(r*.9,r,h,20)),m),d=new THREE.Mesh(keep(b,new THREE.CircleGeometry(r*.5,6).rotateX(-Math.PI/2).translate(0,h/2+.0002,0)),s);g.add(a,d);g.position.copy(P);g.quaternion.setFromUnitVectors(V(0,1,0),ax);par.add(g);b.ms.push([m,1.2]);};
 // bottom bracket cups, outside the frame on both sides
 {const c=on(fit.bb)?fit.bb.c:fit.bb&&fit.bb.k!=='stock'?'silver':'black';for(const x of[-1,1])for(const [r,w,o] of[[.0262,.011,.0445],[.022,.006,.0525]]){const g=keep(b,new THREE.CylinderGeometry(r,r,w,40).rotateZ(Math.PI/2)),m=new THREE.MeshStandardMaterial({color:c==='oil'?'#ffffff':c==='black'?'#24272b':COL[c][1],vertexColors:c==='oil',metalness:.95,roughness:.25,envMap:env||null});if(c==='oil'){const p=g.attributes.position,a=[];for(let i=0;i<p.count;i++){const q=slick(Math.atan2(p.getY(i),p.getZ(i))/6.283);a.push(q.r,q.g,q.b);}g.setAttribute('color',new THREE.Float32BufferAttribute(a,3));}const e=new THREE.Mesh(g,m);e.position.set(x*o,.285,-.02);b.lean.add(e);b.ms.push([m,1.2]);}}
 const X=V(-1,0,0),rr=(F.t==='mtb'?.066:F.t==='gravel'?.083:.098)*.74;let i=0;
 if(b.ck){for(let j=0;j<4;j++)bolt(b.ck,V(-.0525,Math.cos(j*1.571)*rr,Math.sin(j*1.571)*rr),X,.0062,i++);bolt(b.ck,V(-.0885,0,0),X,.0095,i++);}
 bolt(b.wf,V(-.0535,0,0),X,.0085,i++,.007);bolt(b.lean,V(-.071,.324,-.446),X,.0065,i++);
 if(!F.sh.quill&&!F.sh.bar&&!F.sh.vstem)for(const x of[-1,1])for(const y of[-1,1])bolt(b.lean,V(x*.0125,B.y+y*.0095,B.z+.0165),V(0,0,1),.0046,i++,.005);
}

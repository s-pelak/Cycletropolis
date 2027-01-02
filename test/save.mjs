// the save: every key covered, round trips, migrations, integrity, renames, bad files, ahead checks, joining two devices. node test/save.mjs
import assert from 'node:assert';import fs from 'node:fs';import {KEYS,NOT_SAVED,collect,apply,parse,merge,ahead,about,heal,hasProgress,fingerprint,verify,migrate,PREFIX} from '../src/save.js';
import {moveKeys,modernize,modernizeStore,BIKE_RENAMES,WHEEL_RENAMES,TIRE_RENAMES} from '../src/renames.js';import {FRAMES,WHEELS,TIRES} from '../src/garage.js';
const files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?files(d+'/'+f.name):f.name.endsWith('.js')?[d+'/'+f.name]:[]),used=new Set();for(const f of files('src'))for(const m of fs.readFileSync(f,'utf8').matchAll(/store\??\.(?:get|set)\('([^']+)'/g))used.add(m[1]);
assert(used.size>10);for(const k of used)assert(KEYS.includes(k)||NOT_SAVED.includes(k),`"${k}" is stored but src/save.js does not know it. Add it to KEYS or NOT_SAVED`);
const LS=o=>{const m=new Map(Object.entries(o).map(([k,v])=>[PREFIX+k,JSON.stringify(v)]));return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m};};
const ride=(d,o={})=>({name:'Front Street & "Co"',date:new Date(d).toISOString(),t:600,dist:5000,up:20,av:180,np:190,kj:108,demo:false,segs:[['bigblue',41.5,400,1]],bike:'spectre',...o});
const full={settings:{name:'Ann <3',kg:70,look:{jersey:'#ff6f59'},fit:{spectre:{bar:'x'}},panels:['ride']},purse:{xp:1234.5,spareChange:88.2,wheels:['aged50'],bikes:['spectre']},rides:[ride('2026-12-02'),ride('2026-12-01')],prs:{bigblue:{t:41.5,w:400,n:2,d:5}},pbs:{5:700},done:['a-b'],stamps:['port'],eggs:['e1'],kits:['musk'],wear:{spectre:{km:5,dirt:.2}},padmap:{up:[4]},trio:2,'rode-cloud':['g3'],serial:123,tricks:{"Bob's Big One2":900},trickn:3,medals:{'race:front-crit':{m:1,c:[2,0,1],d:5,l:9}},races:{'front-crit':{n:3,p:1,g:1.02,t:900}},training:{own:[{id:'my1',name:'Lunch <3',b:[[60,.5]]}],n:{wake:2},best:{one:3},got:['draft'],ftp:[{d:'2026-12-01',t:'ramp',ftp:210}]}};
const a=LS({...full,trlog:'x'}),s=collect(a);assert(!('trlog'in s.data));const back=parse(JSON.stringify(s));assert.deepEqual(back.data,full,'a round trip changes nothing');
assert.equal(verify(s),'ok','freshly collected save verifies ok');
assert.equal(verify({app:'grand-cyclismo',v:2,at:'2026-12-01T00:00:00.000Z',data:full}),'none','legacy save without meta hash reports none');
assert.equal(verify({...s,data:{...s.data,trio:999}}),'mismatch','tampered save fails verification');
assert.equal(fingerprint({b:2,a:1}),fingerprint({a:1,b:2}),'fingerprint is key-order independent');
const b=LS({purse:{xp:1},eggs:['old'],trlog:'keep'});apply(b,parse(JSON.stringify(collect(LS({purse:{xp:5,spareChange:1}})))));assert.equal(b.getItem(PREFIX+'eggs'),null);assert.equal(JSON.parse(b.getItem(PREFIX+'trlog')),'keep');
{const l=LS({purse:{xp:7}});let n=0;const o=l.setItem;l.setItem=(k,v)=>{if(++n===3)throw Error('full');o(k,v);};assert.throws(()=>apply(l,back));assert.equal(JSON.parse(l.getItem(PREFIX+'purse')).xp,7,'a failed load leaves the old progress');assert.equal(l.getItem(PREFIX+'settings'),null);}
for(const t of['','[]','{"app":"other"}','{"app":"grand-cyclismo","v":1}'])assert.throws(()=>parse(t),/not a Grand Cyclismo save/);assert.throws(()=>parse('{"app":"grand-cyclismo","v":99,"data":{}}'),/newer/);
const evil=parse(JSON.stringify({app:'grand-cyclismo',v:2,at:'x',data:{prs:{bigblue:{t:1,w:'<img src=x>'},'<b>':{t:1,w:1}},pbs:{5:'<i>'},stamps:['ok','<script>'],settings:{own:'"><img>'},purse:{xp:'9',spareChange:-5},rides:'no',nope:1}}));assert(!/[<>]/.test(JSON.stringify(evil.data)));assert.equal(evil.data.purse.xp,0);assert.equal(evil.data.purse.spareChange,0);assert(!('nope'in evil.data));
const S=(at,data)=>({app:'grand-cyclismo',v:2,at,data}),dur=id=>id==='five',x=S('2026-12-01',{settings:{kg:70},purse:{xp:100,spareChange:50,wheels:['a'],bikes:['r']},prs:{hill:{t:100,w:200,n:3,d:1},five:{t:300,w:250,n:1,d:1}},pbs:{5:700,60:300},rides:[ride('2026-11-30')],stamps:['port']}),y=S('2026-12-05',{settings:{kg:69},purse:{xp:90,spareChange:10,wheels:['z'],bikes:['r']},prs:{hill:{t:110,w:190,n:5,d:2},five:{t:300,w:260,n:1,d:2}},pbs:{5:650,300:240},rides:[ride('2026-12-04'),ride('2026-11-30')],stamps:['moss']}),m=merge(x,y,dur).data;
assert.deepEqual(m,merge(y,x,dur).data,'order does not matter');assert.equal(m.prs.hill.t,100);assert.equal(m.prs.hill.n,5);assert.equal(m.prs.five.w,260);assert.deepEqual(m.pbs,{5:700,60:300,300:240});assert.equal(m.purse.xp,100);assert.equal(m.purse.spareChange,10);assert.deepEqual([...m.purse.wheels].sort(),['a','z']);assert.equal(m.settings.kg,69);assert.equal(m.rides.length,2);assert.equal(m.stamps.length,2);
assert(ahead(x,y)&&ahead(y,x)&&!ahead(x,merge(x,y,dur))&&!ahead(x,x));
assert(!ahead(x,merge(x,y,dur),dur)&&!ahead(y,merge(x,y,dur),dur),'merge absorbs both sides cleanly');
const info=about(back);assert.equal(info.rides,2);assert.equal(info.bikes,1);assert.equal(info.medals,1);assert.equal(info.stamps,1);assert.equal(info.workouts,1);
{const many=Array.from({length:60},(_,i)=>ride(Date.UTC(2026,10,1)+(60-i)*864e5));assert(!ahead(S('a',{rides:[ride('2026-01-01')]}),S('b',{rides:many})),'a ride that fell off the end of the list is not news');}
{const h=heal(S('2026-12-09',{settings:{kg:75},purse:{xp:3,spareChange:1},rides:[ride('2026-12-09')]}),y);assert.equal(h.at,'2026-12-09');assert.equal(h.data.settings.kg,69);assert.equal(h.data.purse.xp,90);assert.equal(h.data.purse.spareChange,10);assert.equal(h.data.rides.length,3);assert.equal(h.data.prs.hill.t,110);}
{const A=S('2026-12-01',{medals:{'race:a':{m:1,c:[1,0,0],d:1},'cave:one':{m:3,c:[0,0,1],d:1}},races:{a:{n:2,p:1,t:90}},training:{own:[{id:'q'}],n:{w:3},got:['x'],ftp:[{d:'1'}]}}),B=S('2026-12-05',{medals:{'race:a':{m:2,c:[0,2,0],d:2}},races:{a:{n:1,p:4,t:100}},training:{own:[{id:'r'}],n:{w:1},got:['y'],ftp:[{d:'2'}]}}),m=merge(A,B).data;assert.equal(m.medals['race:a'].m,1);assert.deepEqual(m.medals['race:a'].c,[1,2,0]);assert.equal(m.medals['cave:one'].m,3);assert.deepEqual([m.races.a.n,m.races.a.p,m.races.a.t],[2,1,90]);assert.equal(m.training.own.length,2);assert.equal(m.training.n.w,3);assert.equal(m.training.got.length,2);assert.equal(m.training.ftp.length,2);assert(ahead(A,B));assert(ahead(B,A));assert(!ahead(A,merge(A,B)));assert(!ahead(B,merge(A,B)));}
// Regression tests for ahead() across all progress domains (e.g., bought first bike with 0 rides)
{const fresh=S('2026-12-10',{settings:{kg:75},purse:{xp:0,spareChange:750,bikes:[],wheels:['aged50','homework28']}});
 assert(!hasProgress(fresh),'fresh profile has no progress');
 const cases=[
  ['bought bike',S('2026-12-09',{purse:{xp:0,spareChange:250,bikes:['spectre'],wheels:['aged50','homework28']}})],
  ['bought wheel',S('2026-12-09',{purse:{xp:0,spareChange:500,bikes:[],wheels:['aged50','homework28','fourOhSure']}})],
  ['power best',S('2026-12-09',{pbs:{5:900}})],
  ['segment PR',S('2026-12-09',{prs:{bigblue:{t:40,w:420,n:1,d:1}}})],
  ['race record',S('2026-12-09',{races:{'front-crit':{n:1,p:2,t:800}}})],
  ['custom workout',S('2026-12-09',{training:{own:[{id:'w1',name:'VO2',b:[[60,1.1]]}]}})],
  ['ftp test',S('2026-12-09',{training:{ftp:[{d:'2026-12-09',t:'ramp',ftp:250}]}})],
  ['trick score',S('2026-12-09',{tricks:{drop:500}})],
  ['trio hold',S('2026-12-09',{trio:1})],
 ];
 for(const [label,sv] of cases){
  assert(ahead(sv,fresh,dur),`ahead detects ${label}`);
  assert(!ahead(fresh,sv,dur),`fresh is not ahead of ${label}`);
  const merged=merge(sv,fresh,dur);
  assert(!ahead(sv,merged,dur),`merge absorbs ${label}`);
 }
 assert(hasProgress(cases[0][1]),'owning a bike counts as progress');
}
// Schema migration pipeline test (v1 -> v2 -> v3)
{const migs={1:sv=>({...sv,v:2,data:{...sv.data,trio:(sv.data.trio||0)+1}}),2:sv=>({...sv,v:3,data:{...sv.data,stamps:[...(sv.data.stamps||[]),'migrated']}})};
 const out=migrate({app:'grand-cyclismo',v:1,at:'2026-12-01T00:00:00.000Z',data:{trio:2}},migs,3);
 assert.equal(out.v,3);assert.equal(out.data.trio,3);assert.deepEqual(out.data.stamps,['migrated']);
 assert.throws(()=>migrate({app:'grand-cyclismo',v:1,data:{}},{1:()=>null},2),/damaged/);
}
// a save from before the IDs were renamed comes through whole
{const old={app:'cycletropolis',v:1,at:'2026-12-01',data:{settings:{bike:'regular',mine:{road:'sfive'},wh:{road:'aged'},pt:{sixish:2},fit:{cling:{tires:{k:'race',c:'tan'}}},look:{fid:'ytho',wid:'foursure'}},purse:{xp:10,c:55,w:['aged','jamjar'],b:['regular','sixish'],p:['tires:race','bars:wing']},wear:{gravy:{km:3}},rides:[ride('2026-12-01',{bike:'gravy'})]}};
 const d=parse(JSON.stringify(old)).data;assert.deepEqual(d.purse,{xp:10,spareChange:55,wheels:['aged50','jamJar'],bikes:['spectre','superSaga'],parts:['tires:gp5001','bars:wing']});
 assert.deepEqual(d.settings,{bike:'spectre',mine:{road:'five'},wh:{road:'aged50'},pt:{superSaga:2},fit:{rehabRc:{tires:{k:'gp5001',c:'tan'}}},look:{fid:'yTho',wid:'fourOhSure'}});assert.deepEqual(d.wear,{trailmix:{km:3}});assert.equal(d.rides[0].bike,'trailmix');
 assert.deepEqual(modernize(d),d,'a second pass changes nothing');
 const l=LS(old.data);modernizeStore(l,PREFIX);assert.equal(JSON.parse(l.getItem(PREFIX+'purse')).spareChange,55);assert.deepEqual(Object.keys(JSON.parse(l.getItem(PREFIX+'wear'))),['trailmix']);
 // the browser's keys move to the new name, and what is already there wins
 const k=new Map([['rainshadow.purse','1'],['cyclissimo.purse','2'],['cyclismo.eggs','3'],['cyclissimo.eggs','4']]),ls={get length(){return k.size;},key:i=>[...k.keys()][i],getItem:n=>k.get(n)??null,setItem:(n,v)=>k.set(n,v),removeItem:n=>k.delete(n)};
 moveKeys(ls,PREFIX);assert.deepEqual(Object.fromEntries(k),{'cyclismo.eggs':'3','cyclismo.purse':'2'});
 assert.equal(parse(JSON.stringify({...old,app:'grand-cyclissimo',v:2})).app,'grand-cyclismo');
 // every renamed ID exists, and no new one is also an old one
 for(const[map,table]of[[BIKE_RENAMES,FRAMES],[WHEEL_RENAMES,WHEELS],[TIRE_RENAMES,TIRES]])for(const[was,now]of Object.entries(map)){assert(table[now],`no such ID ${now}`);assert(!table[was]&&!map[now],`${was} is still in use`);}}

// Two devices may sync overlapping ride history. Keep the newer copy of a
// duplicate ride, then retain the newest 60 distinct rides in date order.
{
  const date = i => Date.UTC(2026, 10, 1 + i);
  const olderRides = Array.from({ length: 45 }, (_, i) => ride(date(i)));
  const newerRides = Array.from({ length: 45 }, (_, i) => ride(date(i + 30), { dist: 5500 }));
  const older = S('2027-01-15', { rides: olderRides });
  const newer = S('2027-01-16', { rides: newerRides });
  const joined = merge(older, newer).data.rides;
  const expected = Array.from({ length: 60 }, (_, i) => {
    const day = 74 - i;
    return ride(date(day), { dist: day >= 30 ? 5500 : 5000 });
  });
  assert.deepEqual(joined, expected);
  assert.deepEqual(merge(newer, older).data.rides, expected);
}
console.log(`save ok, ${KEYS.length} keys`);

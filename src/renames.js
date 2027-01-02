// IDs and saved-game fields that have been renamed. A saved game from before is brought up to date here, so nothing is lost.
// Every ID is now its name from the game: 'superSaga' is the Loredale Super Saga. To rename one again, add the old ID here.
// Aliases for progress created by older builds.
export const LEGACY_APPS=['grand-cyclissimo','cycletropolis'];
export const LEGACY_SAVE_FILES=['Grand Cyclissimo save.json','Cycletropolis save.json'];
export const LEGACY_DBS=['cyclissimo','cycletropolis'];
export const LEGACY_MIRROR_FILES=['cyclissimo-mirror.json','cycletropolis-mirror.json'];
export const LEGACY_PREFIXES=['cyclissimo.','rainshadow.'];
const OLD_KEYS={'cycletropolis.owner':'owner','cycletropolis.before-load':'before-load'};
// moves everything the browser keeps to its new name. What is already under the new name is left alone
export function moveKeys(ls,prefix){const names=Array.from({length:ls.length},(_,i)=>ls.key(i));
 const move=(old,key)=>{try{if(ls.getItem(prefix+key)===null)ls.setItem(prefix+key,ls.getItem(old));ls.removeItem(old);}catch{}};
 for(const old of LEGACY_PREFIXES)for(const k of names)if(k.startsWith(old))move(k,k.slice(old.length));
 for(const k of names)if(Object.hasOwn(OLD_KEYS,k))move(k,OLD_KEYS[k]);}

const pairs=s=>Object.fromEntries(s.trim().split(/\s+/).map(p=>p.split(':')));
export const BIKE_RENAMES=pairs(`
 asphaltpw:cworksAsphalt mcdone:mcDone mcdonepn:projectNone sfive:five sfivesir:sirFive loinsir:sirLoin sixish:superSaga sixishlab:lore71
 aeroadnt:aerodent cling:rehabRc foiled:tinfoilRc regular:spectre regularpro:spectreBeyond lawnchair:lawnChair gistpw:cworksGist toll:tollBooth
 asparagus:cumference asparagussir:sirCumference bottomrock:runestone mug:chzl unpaved:remainder saranwham:equalsRemainder pigeon:peacepigeon
 complaint:wraith fairly:meh fairlypw:cworksMeh talent:glizzo goat:crappa gravy:trailmix divot:fore29 goody:twoShoes allowed:permit
 bigfoot:sbSize22 spearmint:bisonarrow jingle:poltergeist sixtyate:supreme overdraft:macrell ytho:yTho ndanine:nda9 levelsix:sourGrapes
 haste:noHaste neonroad:crawlspace notlist:waitlist nodoff:nodOff lilypad:padlantis geewhiz:queso pave:paveMaria dustbunny:dustBunny
 yardsale:yardSale cowpie:cowPie restarea:restArea hallpass:hallPass bozark:bozarkTrail butterknife:excalibutter lookout:duckAndCover
 uncle:eccentricUncle zhtfive:mudsalot zhtfivesir:sirMudsalot mono:mono155 puppetxc:splinterXc zeta:alibi beta:objection prov:province42069
 provall:province42069AllRight superlight:nonnaAlloy quiet:gnocchi ostrich:division ostrichwham:equalsDivision co2:decimal co2wham:equalsDecimal
 oldpath:roundTrip catma:catmom weevil:grillo beluga:adorca terror:terramisu bux:buxAlloy5 waterfish:birdie nap:powerNap dirt:province42069Dirt
 trustfund:trustFund dumpstation:dumpStation spin:spinCycle puffer:ridgeRanger grovel:singleOrigin crumpton:teaLine santamaybe:santaMaybe
 krank:landYacht`);
export const WHEEL_RENAMES=pairs(`
 aged:aged50 foursure:fourOhSure manager:manager35 homework:homework28 basket:basket48 commotion:commotion45 partyof:partyOf52 brut:brut45
 longlunch:longLunch50 quarterloss:quarterLoss62 millstone:millstone47 crumbly:crumbly40 threeohhuh:threeOhHuh almost:almostThere32
 fieldtrip:fieldTrip25 nuts:nutsAndBerries40 spritz:spritz30 walkin:walkIn40 writeoff:writeOff34 jamjar:jamJar mild:mild30 openoffice:openOffice
 speakto:speakTo rummage:rummage30 crossed:crossedWires noshow:noShow30 extracredit:extraCredit`);
export const TIRE_RENAMES=pairs(`
 thick:marathonMinus quick:coarseAPro race:gp5001 candy:cottonCandy path:pathfinder gone:gOneAndDone gtwo:gTwoMany block:smallBlock
 thunder:thunderBlurt vigil:vigilante krypto:kryptonotal mild_:mildEnduro jugger:juggernot white:whitewall apple:bigApple`);

const isO=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const to=(map,id)=>typeof id==='string'&&Object.hasOwn(map,id)?map[id]:id;
const bike=id=>to(BIKE_RENAMES,id),wheel=id=>to(WHEEL_RENAMES,id),tire=id=>to(TIRE_RENAMES,id);
const keys=o=>isO(o)?Object.fromEntries(Object.entries(o).map(([k,v])=>[bike(k),v])):o;
const values=(o,f)=>isO(o)?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,f(v)])):o;
const list=(a,f)=>Array.isArray(a)?[...new Set(a.map(f))]:a;
const field=(o,k,f)=>o[k]===undefined?o:{...o,[k]:f(o[k])};
const moved=(o,old,now)=>{if(o[old]===undefined)return o;const{[old]:v,...r}=o;return{...r,[now]:r[now]??v};};
const FIX={
 purse(p){if(!isO(p))return p;p=moved(moved(moved(moved(p,'c','spareChange'),'b','bikes'),'w','wheels'),'p','parts');p=field(p,'bikes',a=>list(a,bike));p=field(p,'wheels',a=>list(a,wheel));
  return field(p,'parts',a=>list(a,x=>typeof x==='string'&&x.startsWith('tires:')?'tires:'+tire(x.slice(6)):x));},
 settings(s){if(!isO(s))return s;s=field(s,'bike',bike);s=field(s,'mine',o=>values(o,bike));s=field(s,'wh',o=>values(keys(o),wheel));s=field(s,'pt',keys);
  s=field(s,'fit',o=>values(keys(o),f=>isO(f)&&isO(f.tires)?{...f,tires:field(f.tires,'k',tire)}:f));
  return field(s,'look',l=>isO(l)?field(field(l,'fid',bike),'wid',wheel):l);},
 wear:keys,
 rides:a=>Array.isArray(a)?a.map(r=>isO(r)?field(r,'bike',bike):r):a};
// data is the inside of a save: the same keys the game keeps in the browser. Running it twice changes nothing more
export function modernize(data){if(!isO(data))return data;const o={...data};for(const k in FIX)if(o[k]!==undefined)o[k]=FIX[k](o[k]);return o;}
export function modernizeStore(ls,prefix){for(const k in FIX){const t=ls.getItem(prefix+k);if(t===null)continue;try{const n=JSON.stringify(FIX[k](JSON.parse(t)));if(n!==t)ls.setItem(prefix+k,n);}catch{}}}

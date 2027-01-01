// The race calendar. Every race is a workout in disguise: the bunch rides a plan, written in shares of your own FTP, and staying
// with it is the training. The rules live in racesim.js, the screens in raceplay.js.
// w: world. route: whose loop it uses. laps, or km when it stops part way round. bike: what the field rides. n: riders, you included
// plan: what it takes to sit in the bunch, as a share of FTP. base on the flat, climb and desc on slopes, loose on dirt or cobbles.
//   roll: seconds of easy rolling at the start. surges: at (share of a lap), s seconds, f share of FTP, from which lap, on which side of a repeat (every)
//   end: how much harder the last part gets. break: riders who go clear at a share of the race, for s seconds at f
// group: menu category. Crits and climbs are separate; others use typical time (under 25, 25–34, 35–49, or 50+ minutes).
export const KINDS={
 crit:{n:'Crit',rule:'First across the line wins.'},road:{n:'Road race',rule:'First across the line wins.'},gravel:{n:'Gravel',rule:'First across the line wins.'},xc:{n:'Cross-country',rule:'First across the line wins.'},climb:{n:'Climb',rule:'First to the finish wins.'},
 tt:{n:'Time trial',rule:'Everyone starts 20 seconds apart. No drafting. Fastest time wins.'},
 devil:{n:'Elimination',rule:'From lap 3, the last rider across the line each lap is out.'},
 points:{n:'Points race',rule:'Sprints every second lap for 6, 5, 4, 3, 2 and 1 points. Double at the finish. Most points wins.'},
 handicap:{n:'Handicap',rule:'Slower riders start first and faster ones chase. First across the line wins.'}};
export const RACES=[
 {id:'front-crit',group:'crit',w:'hub',route:'front-street-crit',laps:12,kind:'crit',bike:'road',n:16,name:'Front Street Crit',train:'Short, hard efforts',why:'Two jumps out of the corners every lap, with just enough rest between them.',blurb:'Twelve laps of shop windows. The mannequins have seen things.',
  plan:{roll:75,base:.76,climb:.92,desc:.55,surges:[{at:.12,s:16,f:1.32},{at:.62,s:14,f:1.28}],end:.06}},
 {id:'devil',group:'mid',w:'hub',route:'both-bridges',laps:12,kind:'devil',bike:'road',n:12,name:'Devil Take the Hindmost',train:'Repeated sprints',why:'One sprint a lap, on legs that remember the last one.',blurb:'Over both bridges, again and again, with one rider fewer each time.',
  plan:{roll:75,base:.72,climb:.86,desc:.5,surges:[],end:.04}},
 {id:'reservoir',group:'crit',w:'hub',route:'reservoir-dogleg',laps:6,kind:'crit',bike:'road',n:14,name:'Reservoir Repeats',train:'VO2 max',why:'Twelve climbs of a minute or two above your threshold, with a free ride down after each.',blurb:'Up the town hill until somebody asks why.',
  plan:{roll:40,base:.7,climb:1.06,desc:.4,surges:[],end:.05}},
 {id:'hilly-tt',group:'mid',w:'hub',route:'hilly-not-hilly',laps:3,kind:'tt',bike:'road',n:12,name:'Hilly Not Hilly Time Trial',train:'Threshold',why:'One long, even effort at the edge of what you can hold.',blurb:'Flat roads, cows, and nobody to hide behind.',
  plan:{base:1,climb:1.05,desc:.9}},
 {id:'tipping',group:'long',w:'hub',route:'cow-tipping-point',laps:4,kind:'road',bike:'road',n:18,name:'Tipping Point Classic',train:'Tempo',why:'Most of an hour at a strong, steady pace, with a few hard minutes when the break goes.',blurb:'A proper road race. Somebody will attack too early. Try not to be them.',
  plan:{roll:120,base:.85,climb:.96,desc:.55,surges:[{at:.75,s:35,f:1.12,from:1}],end:.07,break:{at:.3,n:3,s:45,f:1.2}}},
 {id:'barn-gravel',group:'mid',w:'hub',route:'barn-burner',laps:2,kind:'gravel',bike:'gravel',n:16,name:'Barn Burner 100',train:'Over and under threshold',why:'The gravel goes over your threshold, the pavement drops just under it.',blurb:'It is not 100 of anything. The poster was already printed.',
  plan:{roll:90,base:.78,climb:1.02,desc:.55,loose:.9,surges:[{at:.5,s:40,f:1.14}],end:.05}},
 {id:'rude-classic',group:'mid',w:'hub',route:'grape-escape',laps:3,kind:'road',bike:'road',n:16,name:'The Rude Classic',train:'VO2 max',why:'Three trips up a cobbled wall at four or five minutes each, then time to recover.',blurb:'Cobbles, vines, and a wall with opinions.',
  plan:{roll:60,base:.76,climb:1.02,desc:.45,loose:1,surges:[],end:.05}},
 {id:'derailleur',group:'climb',w:'hub',route:'up-then-down-then-lunch',km:6.2,kind:'climb',bike:'road',n:14,name:'Mount Derailleur Hill Climb',train:'Threshold',why:'A long climb just under your threshold, and a last kilometer just over it.',blurb:'Uphill to the finish. The view is the medal. There is also a medal.',
  plan:{roll:75,base:.84,climb:.95,desc:.6,surges:[],end:.07}},

 {id:'payday',group:'mid',w:'cloud',route:'c-payday-crit',laps:8,kind:'points',bike:'road',n:14,name:'Payday Points Race',train:'Sprints on tired legs',why:'Four full sprints, with steady riding in between.',blurb:'Paid by the point. The point is worth nothing.',
  plan:{roll:90,base:.76,climb:.92,desc:.55,surges:[],end:.04}},
 {id:'silo',group:'mid',w:'cloud',route:'c-silo-mentality',laps:2,kind:'gravel',bike:'gravel',n:16,name:'Silo Mentality',train:'Sweet spot',why:'Long stretches a little under your threshold. Uncomfortable, on purpose.',blurb:'Dirt roads so straight you can see tomorrow.',
  plan:{roll:120,base:.82,climb:.98,desc:.6,loose:.87,surges:[{at:.6,s:50,f:1.08}],end:.06}},
 {id:'headwind',group:'short',w:'cloud',route:'c-headwind-both-ways',laps:1,kind:'handicap',bike:'gravel',n:14,name:'Headwind Handicap',train:'Threshold',why:'A steady chase near your threshold, resting on every wheel you reach.',blurb:'Some have a head start. All have a headwind.',
  plan:{base:.98,climb:1.04,desc:.85}},
 {id:'lake',group:'endurance',w:'cloud',route:'c-lap-of-the-lake',laps:2,kind:'gravel',bike:'gravel',n:18,name:'Grain Fondo',train:'Endurance and tempo',why:'An hour that starts friendly, gets honest and ends rude.',blurb:'Twice round the lake with people who brought sandwiches.',
  plan:{roll:240,base:.76,climb:.9,desc:.58,loose:.8,surges:[{at:.8,s:60,f:1.02}],end:.1,break:{at:.45,n:2,s:50,f:1.15}}},

 {id:'squirrel',group:'short',w:'trail',route:'t-squirrel',laps:2,kind:'xc',bike:'mtb',n:14,name:'Squirrel! Short Track',train:'Short, hard efforts',why:'Fast and jumpy. Something bolts, and everybody chases it.',blurb:'Easily distracted, and over before the snacks run out.',
  plan:{roll:30,base:.86,climb:1.05,desc:.6,surges:[{at:.12,s:20,f:1.28},{at:.35,s:20,f:1.28},{at:.58,s:20,f:1.28},{at:.82,s:20,f:1.28}],end:.05}},
 {id:'loam-xc',group:'mid',w:'trail',route:'t-loam-ranger-rides-again',laps:3,kind:'xc',bike:'mtb',n:14,name:'Loam Ranger Cup',train:'Threshold',why:'Three climbs of about five minutes at your threshold, with a playful way down.',blurb:'Up through the ferns, down through the ferns faster.',
  plan:{roll:30,base:.84,climb:1.05,desc:.45,surges:[],end:.05}},
 {id:'dropper',group:'mid',w:'trail',route:'t-dropper-laps',laps:2,kind:'xc',bike:'mtb',n:12,name:'Dropper Laps XC',train:'Long hard climbs',why:'Two long climbs at the edge of your threshold. The jump line is your rest.',blurb:'You earn the jump line. Twice.',
  plan:{roll:45,base:.86,climb:.97,desc:.35,surges:[],end:.05}},
 {id:'regret',group:'long',w:'trail',route:'t-chain-of-regret',laps:1,kind:'xc',bike:'mtb',n:16,name:'Chain of Regret Marathon',train:'Sweet spot',why:'One long, rocky climb a little under your threshold, then hold it together to the line.',blurb:'One lap. You will not ask for another.',
  plan:{roll:90,base:.8,climb:.91,desc:.45,surges:[],end:.06}}];
export const raceOf=id=>RACES.find(r=>r.id===id);
// Prizes by finishing place, each one less than the one before, like a real purse. Riding still earns on top.
export const PRIZE=[250,175,125,90,70,55,45,40,35,25]; // tenth and lower get the last one
export const prize=(place,had=0)=>{const full=PRIZE[Math.min(place,PRIZE.length)-1];return had&&had<=place?Math.round(full*.5/5)*5:full;}; // half for a medal you already have
// The field learns. A win makes the next one a little harder, a day off the back a little easier. g is kept for each race
export const GRIT={min:.86,max:1.12,start:.98};
export const nextGrit=(g,place,n,dropped)=>Math.min(GRIT.max,Math.max(GRIT.min,(g??GRIT.start)+(place===1?.02:place<=3?.007:dropped?-.03:place>n*.6?-.02:place>5?-.01:0)));

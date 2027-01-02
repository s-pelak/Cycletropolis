// autosave after a ride, the spinner, picking a folder, portable download backup, merge vs replace, cross-build restore, loading a save, then two riders in a group ride. node test/saveui.mjs, or add save or online for one half
import {own} from './own.mjs';
import {chromium} from 'playwright-core';import http from 'node:http';import fs from 'node:fs';
const srv=http.createServer((q,r)=>{r.setHeader('content-type','text/html');fs.createReadStream('dist/GrandCyclismo.html').pipe(r);}).listen(0);await new Promise(r=>srv.once('listening',r));const url=`http://localhost:${srv.address().port}/?q=low&still&online=local`;
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext({viewport:{width:1280,height:720},acceptDownloads:true});let bad=0;const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)bad=1;};fs.mkdirSync('shots',{recursive:true});
// a private folder of the test page stands in for the one a rider picks: Chrome's own picker can not be driven from here
await c.addInitScript(()=>{window.showDirectoryPicker=async()=>(await navigator.storage.getDirectory()).getDirectoryHandle('saves',{create:true});for(const k of['queryPermission','requestPermission'])FileSystemHandle.prototype[k]=async()=>window.DENY?'denied':'granted';});
const open=async(u=url,ctx=c)=>{const p=await ctx.newPage();await own(p);p.on('pageerror',e=>{console.log(e.stack.slice(0,600));bad=1;});await p.goto(u);await p.waitForFunction('window.GC',null,{timeout:120000});await p.evaluate(()=>GC.hold(true));return p;};
const opts=async(p,t)=>{await p.evaluate(()=>GC.go('set'));await p.click(`[data-o=${t}]`);},ride=(p,n=300)=>p.evaluate(n=>{GC.pick('front-street-crit','day');GC.setDemo(true);GC.startRide();for(let i=0;i<n;i++)GC.tickOnly(.1);GC.endRide();},n),files=p=>p.evaluate(async()=>{const d=await(await navigator.storage.getDirectory()).getDirectoryHandle('saves',{create:true}),o={};for await(const [k,h] of d)o[k]=JSON.parse(await(await h.getFile()).text());return o;}),F='Grand Cyclismo save.json';
const openFile=async(p,text)=>{
 const chooser=p.waitForEvent('filechooser');
 await p.click('[data-sv=open]');
 await(await chooser).setFiles({name:F,mimeType:'application/json',buffer:Buffer.from(text)});
};
const part=process.argv[2];
if(part!=='online'){const p=await open();await ride(p);ok('spinner shows as the ride ends',await p.evaluate(()=>document.querySelector('#saving.on')?.textContent)==='Saving');await p.evaluate(()=>GC.frame(performance.now()));await p.screenshot({path:'shots/save-spin.png'});await p.waitForSelector('#saving.done');ok('says so when there is no folder yet',await p.textContent('#saving')==='Saved in this browser');await p.click('.modal [data-x]');
await opts(p,'save');
// Download backup must be available even in Chrome (when showDirectoryPicker is present)
{const dl=p.waitForEvent('download',{timeout:10000});await p.click('[data-sv=copy]');const d=await dl;const parsed=JSON.parse(fs.readFileSync(await d.path(),'utf8'));ok('Chrome can download a portable backup anytime',d.suggestedFilename()===F&&parsed.app==='grand-cyclismo'&&parsed.data.rides.length===1&&!!parsed.meta?.hash);}
await p.click('[data-sv=choose]');await p.waitForSelector('[data-sv=choose].q');ok('picking a folder saves at once',(await files(p))[F]?.data.rides.length===1);await p.evaluate(()=>GC.frame(performance.now()));await p.screenshot({path:'shots/save-opt.png'});
// Manual Save now flushes immediately
await p.click('[data-sv=now]');await p.waitForSelector('#saving.done');ok('Save now flushes to folder',(await files(p))[F]?.data.rides.length===1);
await ride(p);await p.waitForFunction(()=>document.querySelector('#saving.done')?.textContent==='Saved');ok('the next ride is in the file',(await files(p))[F].data.rides.length===2);await p.click('.modal [data-x]');
await p.evaluate(()=>{window.DENY=1;});await ride(p);await p.waitForFunction(()=>/only/.test(document.querySelector('#saving.done')?.textContent||''));await p.click('.modal [data-x]');await opts(p,'save');ok('a refused folder is explained',/needs your OK/.test(await p.textContent('.sb .err')));await p.evaluate(()=>{window.DENY=0;});await p.click('[data-sv=again]');await p.waitForFunction(()=>!document.querySelector('.sb .err'));ok('and catches up once allowed',(await files(p))[F].data.rides.length===3);
// Chrome drops localStorage for one visit but keeps the folder: the good file must survive the next ride
await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k!=='cyclismo.settings')localStorage.removeItem(k);});await p.reload();await p.waitForFunction('window.GC');await p.evaluate(()=>GC.hold(true));await ride(p);await p.waitForFunction(()=>/lost progress/.test(document.querySelector('#saving.done')?.textContent||''));{const z=await files(p);ok('a browser that lost its progress only adds to the file',Object.keys(z).length===1&&z[F].data.rides.length===4);}
await p.click('.modal [data-x]');await opts(p,'save');await p.click('[data-sv=back]');await p.waitForSelector('.modal [data-y]');await Promise.all([p.waitForNavigation(),p.click('.modal [data-y]')]);await p.waitForFunction('window.GC');await p.evaluate(()=>GC.hold(true));ok('and one press brings it back',await p.evaluate(()=>JSON.parse(localStorage['cyclismo.rides']).length)===4);
// A cleared browser can recover a folder containing only the previous filename.
const oldName='Grand Cyclissimo save.json';
await p.evaluate(async({current,previous})=>{
 const folder=await(await navigator.storage.getDirectory()).getDirectoryHandle('saves');
 const file=await(await folder.getFileHandle(current)).getFile();
 const writer=await(await folder.getFileHandle(previous,{create:true})).createWritable();
 await writer.write(file);
 await writer.close();
 await folder.removeEntry(current);
 localStorage.clear();
 indexedDB.deleteDatabase('cyclismo');
},{current:F,previous:oldName});
await p.reload();await p.waitForFunction('window.GC');await p.evaluate(()=>GC.hold(true));await opts(p,'save');await p.click('[data-sv=choose]');await p.waitForSelector('.modal [data-y]');await p.screenshot({path:'shots/save-load.png'});await p.click('.modal [data-x]');await p.waitForFunction(()=>!document.querySelector('.modal'));await p.waitForSelector('[data-sv=choose].q');await p.waitForTimeout(400);const f=await files(p);
const kept=Object.entries(f).find(([name])=>name.startsWith('Grand Cyclismo save, kept '))?.[1];
ok('writing the new filename preserves the old save and its kept copy',!!f[F]&&f[oldName]?.data.rides.length===4&&kept?.data.rides.length===4);
 const beforeLoad=await p.evaluate(()=>localStorage['cyclismo.rides']||'[]');
 await openFile(p,'{');
 await p.locator('.sb .err').filter({hasText:'That file is not a Grand Cyclismo save.'}).waitFor();
 ok('a malformed file leaves browser progress alone',await p.evaluate(()=>localStorage['cyclismo.rides']||'[]')===beforeLoad);
 await openFile(p,JSON.stringify(kept));await p.waitForSelector('.modal [data-y]');await Promise.all([p.waitForNavigation(),p.click('.modal [data-y]')]);await p.waitForFunction('window.GC');await p.evaluate(()=>GC.hold(true));ok('loading a file brings it all back',await p.evaluate(()=>JSON.parse(localStorage['cyclismo.rides']).length)===4);
await opts(p,'save');await Promise.all([p.waitForNavigation(),p.click('[data-sv=undo]')]);await p.waitForFunction('window.GC');await p.evaluate(()=>GC.hold(true));ok('and undo takes it away again',await p.evaluate(()=>localStorage['cyclismo.rides']||'[]')==='[]');
await p.close();
// Cross-build simulation: a brand-new isolated browser context (new build / new origin) with its own ride merges an exported backup from the old build
const c2=await b.newContext({viewport:{width:1280,height:720}});
const p2=await open(url,c2);
await ride(p2);await p2.waitForSelector('#saving.done');await p2.click('.modal [data-x]');
await p2.evaluate(()=>{const q=JSON.parse(localStorage['cyclismo.purse']);q.bikes=[...(q.bikes||[]),'cumference'];localStorage['cyclismo.purse']=JSON.stringify(q);});
await opts(p2,'save');
await openFile(p2,JSON.stringify(kept));
await p2.waitForSelector('.modal [data-m]');
await Promise.all([p2.waitForNavigation(),p2.click('.modal [data-m]')]);
await p2.waitForFunction('window.GC');await p2.evaluate(()=>GC.hold(true));
const merged=await p2.evaluate(()=>({rides:JSON.parse(localStorage['cyclismo.rides']||'[]').length,bikes:JSON.parse(localStorage['cyclismo.purse']||'{}').bikes||[]}));
ok('cross-build merge keeps rides and bikes from both builds',merged.rides===5&&merged.bikes.includes('cumference'));
await p2.close();await c2.close();}
/* two riders */
if(part!=='save'){const p=await open();await p.evaluate(()=>{localStorage['cyclismo.prs']=JSON.stringify({bigblue:{t:39.5,w:430,n:2,d:1},park:{t:431,w:220,n:1,d:1}});localStorage['cyclismo.pbs']=JSON.stringify({5:820,60:430});});await p.reload();await p.waitForFunction('window.GC');await p.evaluate(()=>GC.hold(true));
const settle=p=>p.waitForFunction(()=>GC.online.A.step==='in'&&!!document.querySelector('[data-on=make]')),sign=async(p,e)=>{await opts(p,'online');await p.fill('[data-of=email]',e);await p.click('[data-on=ask]');await p.waitForSelector('[data-of=code]');await p.fill('[data-of=code]',(await p.textContent('.sb')).match(/code is (\d{6})/)[1]);await p.click('[data-on=enter]');await settle(p);};
await sign(p,'ann@example.com');ok('signed in',/friend code/.test(await p.textContent('.sb')));await p.fill('[data-of=friend]','PRACT2');await p.click('[data-on=add]');await p.click('[data-on=vs]');await p.waitForSelector('.cmp');ok('PRs compare',await p.locator('.cmp',{hasText:'Big Blue Bridge'}).first().locator('b.win').textContent()==='39.5 s');await p.evaluate(()=>GC.frame(performance.now()));await p.locator('.cmp.hd').scrollIntoViewIfNeeded();await p.screenshot({path:'shots/online-vs.png'});
await p.evaluate(()=>GC.pick('front-street-crit','day'));await p.click('[data-on=make]');await p.waitForSelector('[data-on=ride]');const code=(await p.textContent('.svf:has([data-on=ride])')).match(/Code (\w{8})/)[1];
const q=await open();await sign(q,'bo@example.com');ok('a second account does not take the first one\u2019s progress',/another account/.test(await q.textContent('.sb')));await q.fill('[data-of=group]',code);await q.click('[data-on=join]');await q.waitForSelector('[data-on=ride]');
await p.click('[data-on=ride]');await p.waitForFunction(()=>GC.ride);await q.click('[data-on=ride]');await q.waitForFunction(()=>GC.ride);
const step=(p,w)=>p.evaluate(w=>{GC.demo.target=w;for(let i=0;i<5;i++)GC.tickOnly(.1);const b=GC.bots.find(b=>b.sp==='peer');return{s:GC.me.s,b:b&&!b.off?b.s:null,vis:b?.vis,n:GC.bots.filter(b=>b.sp==='peer').length};},w);let A,B;for(let i=0;i<30;i++){A=await step(p,200);B=await step(q,200);await p.waitForTimeout(350);}console.log(A,B);
ok('each sees the other',A.b!==null&&B.b!==null&&A.n===1&&B.n===1);ok('in the right place on the road',Math.abs(A.b-B.s)<12&&Math.abs(B.b-A.s)<12);await q.evaluate(()=>{GC.setCam(0);GC.snap();GC.frame(performance.now());});await p.evaluate(()=>{GC.setCam(0);GC.snap();GC.frame(performance.now());});await p.screenshot({path:'shots/online-p.png'});await q.screenshot({path:'shots/online-ride.png'});
await q.evaluate(()=>GC.endRide());await p.waitForTimeout(200);ok('gone when they end their ride',(await step(p,200)).n===0);}
await b.close();srv.close();process.exit(bad);

// Watch the opening film in the built game, frame by frame, so it can be checked or recorded without a fast graphics card.
//   node tools/intro/play.mjs still 1,2.5,7.8        one picture at each bar
//   RANGE=0-600 node tools/intro/play.mjs film       every frame, 30 a second, into $OUT/film
// SIZE=1280x720 Q=high OUT=/tmp/film
import {createRequire} from 'module';import fs from 'node:fs';const {chromium}=createRequire(import.meta.url)('playwright');
const OUT=process.env.OUT||'/tmp/film',[,,mode,arg]=process.argv,[W,H]=(process.env.SIZE||'1280x720').split('x').map(Number),BAR=240/126,FPS=30,html=process.env.HTML||new URL('../../dist/Cycletropolis.html',import.meta.url).pathname;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:W,height:H},hasTouch:W<900,isMobile:W<900});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
const a=Date.now();await p.goto(`file://${html}?intro&q=${process.env.Q||'high'}`);await p.waitForFunction('window.RS?.film?.waiting&&!document.querySelector("#film .fc-go").hidden',null,{timeout:400000});await p.waitForFunction('!document.querySelector("#load")');console.log('ready',(Date.now()-a)/1000|0,'s');
const D=`${OUT}/film`;fs.mkdirSync(`${OUT}/shots`,{recursive:true});fs.mkdirSync(D,{recursive:true});
if(process.env.GATE)await p.screenshot({path:`${OUT}/shots/gate.jpg`,type:'jpeg',quality:88});
await p.evaluate(()=>{RS.renderer.setAnimationLoop(null);const e=document.querySelector('#film');e.classList.remove('gate');e.querySelector('.fc-go').hidden=true;e.querySelector('.fc-skip').hidden=!!window.NOSKIP;});
const shot=(f,q=88)=>p.screenshot({path:f,type:'jpeg',quality:q,animations:'allow'});
if(mode==='still')for(const k of arg.split(',')){await p.evaluate(([T])=>{for(let i=3;i>=0;i--)RS.film.show(T-i/30,1/30);},[+k*BAR]);await shot(`${OUT}/shots/${process.env.PRE||'g'}-${k.padStart(5,'0')}.jpg`);}
else{const [f,t]=process.env.RANGE.split('-').map(Number);await p.evaluate(()=>document.querySelector('#film .fc-skip').hidden=true);for(let i=Math.max(0,f-20);i<t;i++){await p.evaluate(T=>RS.film.show(T,1/30),i/FPS);if(i>=f)await shot(`${D}/${String(i).padStart(5,'0')}.jpg`,92);}}
console.log('done',(Date.now()-a)/1000|0,'s');await b.close();

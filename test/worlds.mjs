// rides out of one world and into the other, then back: node test/worlds.mjs
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:640,height:360}});let bad=0;p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,900));});p.on('console',m=>['error','warning'].includes(m.type())&&!/ReadPixels/.test(m.text())&&console.log(m.type(),m.text().slice(0,300)));
await p.goto(`file://${process.cwd()}/dist/GrandCyclismo.html?q=low`);await p.waitForFunction('window.GC',null,{timeout:90000});
const r=await p.evaluate(async()=>{GC.hold(true);const o=[],M=GC.M,mem=()=>`${GC.renderer.info.memory.geometries} geometries ${GC.renderer.info.memory.textures} textures`;GC.setDemo(true);GC.startRide();
 for(const to of['cloud','trail','hub','trail','cloud','hub']){const from=M.W,e=M.EDGES.find(e=>e.portal===to);GC.pickAt?.name;const k=GC.ride;GC.setPath(new GC.Path([[e.id,1]],false),2);GC.PH.v=9;let n=0;while(M.W===from&&!GC.loading&&n++<400)GC.tickOnly(.1);const t=performance.now();while(GC.loading)await new Promise(r=>setTimeout(r,100));for(let i=0;i<200;i++)GC.tickOnly(.1);GC.frame(performance.now());
  o.push(`${from} > ${M.W} in ${Math.round(performance.now()-t)} ms, on ${GC.me.p.edge.name} at ${Math.round(GC.me.s)} m, ${GC.PH.v.toFixed(1)} m/s, same ride ${GC.ride===k}, y ${GC.me.p.y.toFixed(1)} ground ${GC.world.h(GC.me.p.x,GC.me.p.z).toFixed(1)}, ${mem()}`);if(M.W!==to)throw Error('did not arrive');}
 GC.endRide();
 // the menu map and every panel follow the world
 for(const k of['cloud','hub']){await GC.travel(k);for(const t of['ride','roam','cave','cafe','rider','log','set']){GC.go(t);GC.frame(performance.now());if(!document.querySelector('#menu .mh'))throw Error(k+' has no panel '+t);}GC.goHome();GC.frame(performance.now());const s=GC.home.scene;if(s.w!==k||s.w!==M.W)throw Error('the menu shows '+s.w);
  o.push(`menu map ${k}, ${document.querySelectorAll('#home .pl').length} places, picker ${[...document.querySelectorAll('.worlds button')].map(b=>b.textContent).join(' / ')||'hidden'}, ${mem()}`);}
 return o.join('\n');});console.log(r);await b.close();process.exit(bad?1:0);

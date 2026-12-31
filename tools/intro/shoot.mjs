// node shoot.mjs world|studio shot[,shot] still:0.1,0.9   or   film   (frames go to $OUT/<shot>/)
import {createRequire} from 'module';import fs from 'node:fs';const {chromium}=createRequire(import.meta.url)('playwright');
const OUT=process.env.OUT||'/tmp/film',FPS=30,[,,page,names,mode='still:0.1,0.9']=process.argv,[W,H]=(process.env.SIZE||'1280x720').split('x').map(Number);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,700)));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
await p.goto(`file://${OUT}/${page}.html?q=${process.env.Q||'high'}`);await p.waitForFunction('window.FILM&&(window.RS||window.FILM.ready)',null,{timeout:200000});
const save=(f,u)=>fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));
for(const n of names.split(',')){try{const o=await p.evaluate(n=>FILM.open(n),n);console.log(n,JSON.stringify(o));
 if(mode.startsWith('still:')){for(const k of mode.slice(6).split(','))save(`${OUT}/shots/${n}-${k}.jpg`,await p.evaluate(([k,d])=>{for(let i=4;i>0;i--)FILM.warm?.(k*d-i/30);return FILM.frame(k*d,1/30);},[+k,o.d]));}
 else{fs.mkdirSync(`${OUT}/${n}`,{recursive:true});const N=Math.ceil(o.d*FPS)+2,a=Date.now();const [from,to]=(process.env.RANGE||`0-${N}`).split('-').map(Number);for(let i=from;i<Math.min(N,to);i++)save(`${OUT}/${n}/${String(i).padStart(4,'0')}.jpg`,await p.evaluate(i=>FILM.frame(i/30,1/30),i));console.log(n,N,'frames',(Date.now()-a)/1000|0,'s');}}catch(e){console.log(n,'FAILED',e.message.slice(0,600));}}
await b.close();

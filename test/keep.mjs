// Opened as a file, the saved game must be there on every visit, also when Chrome starts one with empty storage
import {chromium} from 'playwright-core';import assert from 'node:assert';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
// the guard alone on a small page, so it can be opened many times
const html=fs.readFileSync('dist/Cycletropolis.html','utf8'),guard=html.match(/<title>Grand Cyclissimo<\/title><script>(.*?)<\/script>/s)[1],dir=fs.mkdtempSync(path.join(os.tmpdir(),'keep')),file=path.join(dir,'k.html');
fs.writeFileSync(file,`<title>k</title><script>window.raw=localStorage['rainshadow.settings']||''</script><script>${guard}</script>`);
const open=()=>chromium.launchPersistentContext(path.join(dir,'p'),{executablePath:'/usr/bin/google-chrome'});let c=await open(),p=c.pages()[0],loads=0;const u='file://'+file;
await p.goto(u);await p.evaluate(()=>localStorage['rainshadow.settings']='mine');await p.waitForTimeout(2500);await c.close();
const t=Date.now();let n=0,saved=0;while(Date.now()-t<40000){c=await open();p=c.pages()[0];loads=0;p.on('load',()=>loads++);await p.goto(u);await p.waitForFunction(()=>window.raw==='mine',null,{timeout:8000});n++;if(loads>1)saved++;await c.close();}
console.log(`${n} visits, the saved game was there every time; ${saved} needed the reload`);assert(n>5);fs.rmSync(dir,{recursive:true});

// every badge and wordmark on one sheet. node test/logos.mjs [keys] ; writes shots/logos.png
import {chromium} from 'playwright-core';import {build} from 'esbuild';import {worker} from '../tools/worker.mjs';import fs from 'node:fs';
const r=await build({plugins:[worker],stdin:{contents:`import {LF,word,wordW,badge} from './src/logos.js';
import {BRANDS} from './src/garage.js';
const K=KEYS||[...new Set([...Object.keys(BRANDS),...LF])];
Promise.all(LF.map(k=>document.fonts.load('40px "lf-'+k+'"','A'))).then(()=>{
 const c=document.createElement('canvas');c.width=1500;c.height=Math.ceil(K.length/3)*112;
 document.body.append(c);const x=c.getContext('2d');
 x.fillStyle='#edf0f2';x.fillRect(0,0,c.width,c.height);
 K.forEach((k,i)=>{
  const X=12+(i%3)*500,Y=8+Math.floor(i/3)*112;
  x.fillStyle='white';x.fillRect(X,Y,486,98);
  if(BRANDS[k])badge(x,k,X+12,Y+14,70);
  const scale=Math.min(1,364/wordW(k,40));
  x.save();x.translate(X+98,Y+49-20*scale);x.scale(scale,scale);
  word(x,k,40,'#17191c');x.restore();
 });
 window.ok=K.length;
});`.replace('KEYS',JSON.stringify(process.argv[2]?process.argv.slice(2):null)),resolveDir:process.cwd()},bundle:true,write:false,format:'iife'});
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});const p=await b.newPage({viewport:{width:1520,height:900}});p.on('pageerror',e=>console.log(e.stack));
await p.setContent(`<style>${fs.readdirSync('assets/fonts').filter(n=>n.endsWith('.woff2')).map(n=>`@font-face{font-family:"lf-${n.slice(0,-6)}";src:url(data:font/woff2;base64,${fs.readFileSync('assets/fonts/'+n).toString('base64')})}`).join('')}body{margin:0}</style><body></body>`);await p.addScriptTag({content:r.outputFiles[0].text});await p.waitForFunction('window.ok',null,{timeout:20000});await(await p.$('canvas')).screenshot({path:'shots/logos.png'});await b.close();

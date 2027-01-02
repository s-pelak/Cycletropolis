// Exercise the Garage fit path, including shared geometry and decal caches.
import {chromium} from 'playwright-core';
import {build} from 'esbuild';
import {worker} from '../tools/worker.mjs';
import assert from 'node:assert/strict';
import {FRAMES} from '../src/garage.js';
import {mkdirSync,writeFileSync} from 'node:fs';

const result=await build({plugins:[worker],stdin:{contents:`
 import {Rider} from './src/rider.js';
 import {wheelFor} from './src/garage.js';
 import {kinds,PARTS,hubPrint} from './src/parts.js';
 import {WHEELS} from './src/garage.js';
 window.check=fid=>{
  const wid=wheelFor(fid),look={fid,wid,fit:{}},b=new Rider(look);
  const report=[],counts={};
  let seen=new WeakMap();
  // Hash the vertex data, not object identities: a clone alone is no change.
  function signature(g){
   if(seen.has(g))return seen.get(g);
   let h=1;
   for(const name of ['position','color','mr']){
    const a=g.attributes[name]?.array;
    if(!a)continue;
    const bits=new Uint32Array(a.buffer,a.byteOffset,a.length);
    for(let i=0;i<bits.length;i++){
     if(!Number.isFinite(a[i]))throw Error(fid+' invalid '+name);
     h=Math.imul(h^bits[i],16777619);
    }
   }
   seen.set(g,h);return h;
  }
  const maps=new WeakMap();
  function fit(parts,wheel=wid){
   b.setLook({...b.look,wid:wheel,fit:parts});b.bodyOff();
   const values=[];
   b.lean.traverseVisible(o=>{
    if(!o.geometry)return;
    values.push(signature(o.geometry));
    if(o.material.color)values.push(o.material.color.getHex());
    if((o.parent===b.ck||o.parent===b.wf||o.parent===b.wr)&&o.material.map){
     const image=o.material.map.image;
     if(!maps.has(image)){
      const data=image.getContext('2d').getImageData(0,0,image.width,image.height).data;
      let hash=1;
      for(const pixel of new Uint32Array(data.buffer))hash=Math.imul(hash^pixel,16777619);
      maps.set(image,hash);
     }
     values.push(maps.get(image));
    }
   });
   return values.join(',');
  }
  const original=fit({});
  const hubMaps=new Set();
  for(const k of Object.keys(PARTS.hubs.k)){
   const hubs={k};
   fit({hubs});
   const brand=hubPrint(wid,{hubs}).brand;
   if(brand!==(['stock','ceramic'].includes(k)?WHEELS[wid].b:PARTS.hubs.k[k].b))report.push('hub maker '+k);
   for(const wheel of [b.wf,b.wr]){
    const decal=wheel.children.find(m=>m.material?.map?.image?.width===1024);
    if(k==='stock'&&WHEELS[wid].factory){
     if(decal)report.push('factory wheel is marked');
     continue;
    }
    const pixels=decal.material.map.image.getContext('2d').getImageData(0,64,384,96).data;
    if(!pixels.some((v,i)=>i%4===3&&v>0))report.push('missing hub print '+k);
    if(wheel===b.wf)hubMaps.add(decal.material.map);
   }
  }
  if(hubMaps.size!==Object.keys(PARTS.hubs.k).length-Number(!!WHEELS[wid].factory))report.push('shared hub print');
  for(const part of Object.keys(PARTS)){
    const matches=new Map([[original,'stock']]);
    const wheels=part==='wheels';
    const options=wheels?Object.keys(WHEELS).filter(w=>wheelFor(fid,w)===w):kinds(part,fid,wid).L;
    counts[part]=0;
    for(const k of options){
     if(k==='stock'||(wheels&&k===wid))continue;
     counts[part]++;
     const key=wheels?fit({},k):fit({[part]:{k}});
    if(matches.has(key))report.push(part+': '+k+' matches '+matches.get(key));
    matches.set(key,k);
   }
  }
  for(const k of ['big','cage']){
   if(!kinds('pulley',fid,wid).L.includes(k))continue;
   fit({pulley:{k},chain:{k:'hollow',c:'gold'},crank:{k:'oval'}});
   for(const ratio of [.6,1,2,3,4,5.2]){
    const d=b.dv;d.gear(ratio,1);d.turn(ratio);
    if(Math.abs(d.S.L-d.N*.0127)>.0001||!d.ln.every(m=>m.instanceMatrix.array.every(Number.isFinite)))
     report.push('chain path '+k+' '+ratio);
   }
  }
  // Force fresh reads where the original geometry was shared.
  seen=new WeakMap();
  if(fit({})!==original)report.push('stock changed after fitting parts');
  return {report,counts};
 };
`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'});
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
try{
 const fleet=process.argv.includes('--fleet'),ids=fleet?Object.keys(FRAMES):['meh','asphalt','cumference'];
 const errors=[],rows={};
 // Bound the lifetime of the game's geometry and decal caches.
 for(let start=0;start<ids.length;start+=4){
  const page=await browser.newPage();
  await page.addScriptTag({content:result.outputFiles[0].text});
  for(const id of ids.slice(start,start+4)){
   try{rows[id]=await page.evaluate(id=>window.check(id),id);}
   catch(e){rows[id]={report:[e.message.split('\n')[0]],counts:{}};}
   errors.push(...rows[id].report.map(issue=>id+': '+issue));
  }
  await page.close();
 }
 if(fleet){
  mkdirSync('shots',{recursive:true});
  writeFileSync('shots/fleet-upgrades.json',JSON.stringify(rows,null,2));
 }
 const count=Object.values(rows).flatMap(row=>Object.values(row.counts)).reduce((a,b)=>a+b,0);
 console.log(ids.length,'bikes,',count,'individual upgrades,',errors.length,'issues');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}

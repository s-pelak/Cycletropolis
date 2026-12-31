// Builds the game with a few film hooks: a camera we control, a fixed clock, and the parts the shots need on window.
import {build} from 'esbuild';import fs from 'node:fs';
const OUT=process.env.OUT||'/tmp/film';fs.mkdirSync(OUT,{recursive:true});
const swap=(s,a,b)=>{if(!s.includes(a))throw Error('film hook no longer fits main.js: '+a);return s.replace(a,()=>b);};
const hooks={name:'film',setup(b){b.onLoad({filter:/src\/main\.js$/},a=>{let s=fs.readFileSync(a.path,'utf8');
 s=swap(s,'let fT_=0,fN=0,fS=1;function scaleRes(dt){','let fT_=0,fN=0,fS=1;function scaleRes(dt){return;');
 s=swap(s,'me.lean.visible=true;if(window.RS?.view)','me.lean.visible=true;window.FILM?.cam?.(camera,dt);if(window.RS?.view)');
 s=swap(s,"me.hd.visible=!(mode==='ride'&&camMode===3);}",'me.hd.visible=true;}');
 s=swap(s,'if(draw){sunLook();','if(draw){window.FILM?.pre?.(dt);sunLook();');
 s=swap(s,'window.RS={','window.RS={THREE,Rider,GA,step,draw:d=>{last=0;frame(d*1000);},night,');
 return{contents:s,loader:'js'};});}};
await build({entryPoints:['tools/intro/world.js'],bundle:true,minify:false,format:'iife',outfile:OUT+'/world.bundle.js',target:'chrome120',loader:{'.svg':'text','.ogg':'binary'},plugins:[hooks],logLevel:'error'});
await build({entryPoints:['tools/intro/studio.js'],bundle:true,format:'iife',outfile:OUT+'/studio.bundle.js',target:'chrome120',loader:{'.svg':'text','.ogg':'binary'},logLevel:'error'});
const css=fs.readFileSync('dist/Cycletropolis.html','utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
for(const k of['world','studio'])fs.writeFileSync(`${OUT}/${k}.html`,`<!DOCTYPE html><meta charset="utf-8"><style>${css}</style><body><script src="${k}.bundle.js"></script>`);
console.log('bundled');

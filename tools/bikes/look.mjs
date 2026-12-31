// Close looks at the bikes, to check details. node tools/bikes/look.mjs out.jpg cols id:view[:wheels[:paint]] ...   (views are in page.js)
import {build} from 'esbuild';import {createRequire} from 'module';import fs from 'node:fs';const {chromium}=createRequire(import.meta.url)('playwright');
const [,,out,cols,...L]=process.argv,D='/tmp/bikes';fs.mkdirSync(D,{recursive:true});await build({entryPoints:['tools/bikes/page.js'],bundle:true,format:'iife',outfile:D+'/page.js',target:'chrome120',loader:{'.svg':'text','.ogg':'binary'},logLevel:'error'});
const css=fs.readFileSync('dist/Cycletropolis.html','utf8').match(/<style>([\s\S]*?)<\/style>/)[1];fs.writeFileSync(D+'/page.html',`<!DOCTYPE html><meta charset="utf-8"><style>${css}</style><body><script src="page.js"></script>`);
const [W,H]=(process.env.SIZE||'800x560').split('x').map(Number);const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:W,height:H}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,600)));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,400)));
await p.goto(`file://${D}/page.html`);await p.evaluate(()=>ready);const f=[];for(const [i,l] of L.entries()){const [id,v,w,pt]=l.split(':');const n=await p.evaluate(([a,b,c,d])=>shoot(a,b,c,d),[id,v,w,+pt||0]);const o=`${D}/${i}.jpg`;await p.screenshot({path:o,type:'jpeg',quality:92});f.push(o,l);console.log(l,n);}
await b.close();fs.writeFileSync(D+'/s.py',`import sys;from PIL import Image,ImageDraw
o,c,w,h,*f=sys.argv[1:];c=int(c);w=int(w);h=int(h);n=len(f)//2;im=Image.new('RGB',(c*w,-(-n//c)*h));d=ImageDraw.Draw(im)
for i in range(n):im.paste(Image.open(f[2*i]).convert('RGB').resize((w,h)),(i%c*w,i//c*h));d.text((i%c*w+8,i//c*h+6),f[2*i+1],fill='#ff0')
im.save(o,quality=92)`);const {execFileSync}=await import('node:child_process');execFileSync('python3',[D+'/s.py',out,cols,W,H,...f]);

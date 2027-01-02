import {build,transform} from 'esbuild';import fs from 'node:fs';import {worker} from './tools/worker.mjs';
const f=n=>fs.readFileSync(`node_modules/@fontsource-variable/${n}`).toString('base64');
const r=await build({entryPoints:['src/main.js'],bundle:true,plugins:[worker],minify:true,format:'iife',write:false,target:'chrome110',legalComments:'none',loader:{'.svg':'text','.ogg':'binary','.webp':'dataurl'}});
const face=(name,pkg,w)=>`@font-face{font-family:"${name}";font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
// Filesystems can enumerate the bundled fonts in different orders.
const fonts=fs.readdirSync('assets/fonts').filter(n=>n.endsWith('.woff2')).sort();
const css=`@font-face{font-family:"Bricolage Grotesque Variable";font-weight:200 800;src:url(data:font/woff2;base64,${f('bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2')}) format("woff2")}`+[500,600,700].map(w=>face('Barlow','barlow',w)).join('')+[600,700].map(w=>face('Barlow Condensed','barlow-condensed',w)).join('')+fonts.map(n=>`@font-face{font-family:"lf-${n.slice(0,-6)}";src:url(data:font/woff2;base64,${fs.readFileSync('assets/fonts/'+n).toString('base64')}) format("woff2")}`).join('')+(await transform(fs.readFileSync('src/ui.css','utf8')+fs.readFileSync('src/showroom.css','utf8')+fs.readFileSync('src/clean.css','utf8')+fs.readFileSync('src/cave.css','utf8')+fs.readFileSync('src/race.css','utf8'),{loader:'css',target:'chrome110',minify:true})).code;
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const keep=(await transform(fs.readFileSync('src/keep.js','utf8'),{minify:true,target:'chrome110'})).code.trim();
const notices = [
  ['Grand Cyclismo', 'LICENSE'],
  ['Three.js', 'node_modules/three/LICENSE'],
  ['Bricolage Grotesque', 'node_modules/@fontsource-variable/bricolage-grotesque/LICENSE'],
  ['Barlow', 'node_modules/@fontsource/barlow/LICENSE'],
  ['Barlow Condensed', 'node_modules/@fontsource/barlow-condensed/LICENSE'],
  ['Logo fonts', 'assets/fonts/NOTICES.txt'],
  ['Historical image credits', 'assets/history/SOURCES.md'],
].map(([name, path]) => `${name}\n${fs.readFileSync(path, 'utf8').trim()}`).join('\n\n');
const escapedNotices = notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/GrandCyclismo.html',`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:image/x-icon;base64,${fs.readFileSync('assets/logo/favicon.ico').toString('base64')}"><title>Grand Cyclismo</title><script>${keep}</script><style>${css}</style></head><body><template id="distribution-notices"><pre>${escapedNotices}</pre></template><script>keep.then(()=>{${js}})</script></body></html>`);console.log((fs.statSync('dist/GrandCyclismo.html').size/1e6).toFixed(2)+' MB');

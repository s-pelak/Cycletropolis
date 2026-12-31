// Every brand's lettering and badge, drawn from scratch on a canvas. Parodies: new shapes, with the joke in the badge.
import {BRANDS} from './garage.js';
const DIS='"Bricolage Grotesque Variable",sans-serif',UI='Barlow,sans-serif';
// chunky angular capitals for Schlep, on a 10 by 10 grid with cut corners
const G={S:[10,[[2,0],[10,0],[9,3],[4,3],[4,3.7],[9,3.7],[10,5],[8.4,10],[0,10],[1,7],[6,7],[6,6.2],[1.4,6.2],[.4,5]]],C:[9.4,[[2.4,0],[10,0],[9,3],[4.8,3],[3.8,7],[8,7],[7,10],[0,10]]],H:[10.8,[[2,0],[5.4,0],[4.6,3.4],[7,3.4],[7.8,0],[11.2,0],[8.8,10],[5.4,10],[6.2,6.4],[3.8,6.4],[3,10],[-.4,10]]],L:[8,[[2,0],[5.4,0],[3.8,7],[8.2,7],[7.4,10],[-.4,10]]],E:[9,[[2,0],[10,0],[9.3,2.7],[4.8,2.7],[4.6,3.7],[8.6,3.7],[8,6.2],[4,6.2],[3.8,7.3],[8,7.3],[7.3,10],[-.4,10]]],P:[10,[[2,0],[10,0],[11,1.4],[9.8,6],[8,7.2],[3.8,7.2],[3.1,10],[-.4,10]],[[4.8,2.8],[7.4,2.8],[6.9,4.6],[4.3,4.6]]]};
const poly=(x,P)=>{P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();};
function schlep(x,h){x.save();x.scale(h/10,h/10);let w=0;for(const c of'SCHLEP'){const g=G[c];x.beginPath();poly(x,g[1]);if(g[2])poly(x,g[2]);x.fill('evenodd');x.translate(g[0]+.9,0);w+=g[0]+.9;}x.restore();return w*h/10;}
// lettering style: [text, slant, letter spacing, stretch, cut line]. Each brand has its own few letters, see assets/fonts
const ST={part:['CAPITALIZED',-.1,-.045,.86],sir:['sirv\u00e9lo',0,.012,1.1],lore:['loredale',0,-.055,1],ditch:['DITCH',-.2,.05,1,1],scoot:['SCOOT',-.24,-.02,1.22],med:['MEDIUM',0,.01,1.02],reas:['REASON',0,.1,.9],loaf:['lo\u00e4f',0,-.03,1.12],guack:['Guac',-.06,-.02,.92],old:['OT',-.1,.02,1.25],gg:['GORILLA GRAVY',0,.01,.82],divot:['divot',-.12,-.02,1.2],good:['Goody',0,0,1.1],allow:['ALLOWED',0,.17,1],big:['BIGFOOT',-.06,.01,.98],
 resv:['RESERVATION',0,.12,.95],rink:['RED INK',0,.05,1.05],champ:['Champagnolo',0,0,1],havoc:['HAVOC',-.22,-.02,1.15],gath:['GATHER',0,.04,1.1],heavy:['HEAVYWEIGHT',0,.0,.92],
 exl:['EX LABS',0,.06,1],park:['PARKINGSPACE',-.1,0,.86],lunch:['lunch',0,-.02,1.1],
 jel:['Jel\u00e9e',-.06,0,1.05],zip:['ZIPPY',-.1,.02,1.15],wolv:['WOLV',-.2,.03,1.2],socks:['ROCKSOCKS',-.1,0,1],tan:['Suntan',-.05,0,1.05],ched:['DT CHED',-.08,.01,1.08],ind:['industry 4.5',0,-.01,1.04],crisp:['CRISP KING',0,.05,.86],nerd:['nerd',0,.05,1.1],scram:['SCRAM',-.14,.02,1.2],
 pw:['C-WORKS',-.2,.03,1.1],col:['COLDNACHO',0,.02,.95],bia:['Bianchovy',0,0,1.05],bat:['BATTAGLEAM',0,.03,.95],rib:['Ribbitwell',0,0,1],slow:['SLOWVAGEN',.2,-.02,1.08],argo:['ARGONOPE',0,.04,.92],neon:['Radon 86',0,.03,1.05],zz:['4Z',-.12,-.02,1.15],snz:['SANTA SNUZ',-.06,.0,1.12],ally:['ALLEGED',0,.3,1.0],willy:['Willy',0,.0,1.15],prov:['PROVINCE',0,.05,1.08],frac:['FRACTION',0,.04,.92],sph:['SPHERE',0,.02,1.05],pin:['PINOCCHIO',-.16,-.01,1.05],oy:['OYVEY',-.14,.05,.95],nuke:['FALLOUT',0,.05,1.15],jone:['Joneses',0,.0,1.05],stain:['STAIN',0,.03,1.15],closed:['CLOSED',0,.2,1.12],bs:['BS BIKES',0,.02,1],decaf:['decaf',-.12,-.01,1.12],pain:['NOOBHURT',-.12,.01,1],puff:['Puffy',0,.01,1.15],winn:['Schwinnebago',0,0,1],grov:['grovel',0,.16,1]};
export const LF=Object.keys(ST);
// draws the wordmark with its left edge at 0 and its height h; returns the width
export function word(x,b,h,c){x.save();x.fillStyle=x.strokeStyle=c;if(b==='schlep'){const w=schlep(x,h);x.restore();return w;}if(b==='old'){x.scale(h/49,h/49);x.translate(-3,-22.5);otMark(x,c);x.restore();return h*2.05;}const [t,sk,ls,sx,cut]=ST[b];x.transform(1,0,sk,1,-sk*h,0);x.scale(sx,1);x.textBaseline='alphabetic';x.textAlign='left';const up=t===t.toUpperCase();x.font=`100px "lf-${b}"`;x.letterSpacing='0px';const M=x.measureText(up?t:t==='grovel'?'o':'loredale'.includes(t[0])||t[0]==='d'?t[0]:t),z=100*h*(up?1:.98)/Math.max(30,M.actualBoundingBoxAscent);x.font=`${z}px "lf-${b}"`;x.letterSpacing=(ls*z).toFixed(1)+'px';const w=x.measureText(t).width;x.fillText(t,0,h);
 if(cut){x.globalCompositeOperation='destination-out';x.fillRect(-9,h*.44,w+20,h*.09);x.globalCompositeOperation='source-over';}
 // each of these has one drawn joke in the lettering itself
 if(b==='pw'){x.fillStyle='#d8232a';const q=x.measureText('P').width+ls*z;x.clearRect(q-h*.02,h*.3,h*.46,h*.4);x.fillRect(q+h*.02,h*.42,h*.38,h*.2);} // the hyphen is the expensive part
 if(b==='zz'){x.font=`${z*.42}px "lf-zz"`;x.fillText('z',w+h*.02,h*.42);x.font=`${z*.27}px "lf-zz"`;x.fillText('z',w+h*.32,h*.16);}
 if(b==='bat')for(const [X,Y,r] of[[w*.985,-h*.02,.2],[w*.03,h*.98,.13]]){x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=h*r*(i%2?.22:1);x.lineTo(X+Math.sin(a)*q,Y-Math.cos(a)*q);}x.fill();}
 if(b==='slow'){x.lineWidth=h*.07;for(let i=0;i<3;i++){x.beginPath();x.moveTo(w+h*(.12+i*.05),h*(.28+i*.24));x.lineTo(w+h*(.5-i*.06),h*(.28+i*.24));x.stroke();}}
 if(b==='pain'){x.globalCompositeOperation='destination-out';x.lineWidth=h*.07;x.beginPath();x.moveTo(w*.672,-h*.1);for(const [a,b] of[[.655,.25],[.685,.45],[.655,.7],[.672,1.15]])x.lineTo(w*a,h*b);x.stroke();x.globalCompositeOperation='source-over';}
 if(b==='nerd'){x.lineWidth=h*.05;x.beginPath();x.moveTo(0,h*1.02);for(let i=0;i<=24;i++)x.lineTo(w*i/24,h*(1.02+.035*Math.sin(i*1.9)));x.stroke();}
 x.restore();return(w+(b==='zz'?h*.5:b==='slow'?h*.5:0))*sx+Math.abs(sk)*h;}
export const wordW=(b,h)=>{const c=wordW.c??=document.createElement('canvas').getContext('2d');c.canvas.width=8;return word(c,b,h,'#000');};
// badges on a 100 by 100 square. a = background, c = drawing
const cir=(x,X,Y,r)=>{x.beginPath();x.arc(X,Y,r,0,7);};const ln=(x,w,...P)=>{x.lineWidth=w;x.beginPath();P.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke();};
const el=(x,X,Y,a,b,r=0)=>{x.beginPath();x.ellipse(X,Y,a,b,r,0,7);x.fill();};
const T=(x,t,X,Y,z,w=800,f=DIS)=>{x.font=`${w} ${z}px ${f}`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,X,Y);};
const shield=x=>{x.beginPath();x.moveTo(12,8);x.lineTo(88,8);x.lineTo(88,52);x.quadraticCurveTo(86,80,50,96);x.quadraticCurveTo(14,80,12,52);x.closePath();};
const disc=x=>cir(x,50,50,46),sq=x=>{x.beginPath();x.roundRect(5,5,90,90,18);};
const spark=(x,X,Y,R)=>{x.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8;const q=R*(i%2?.3:i%4?.55:1);x.lineTo(X+Math.sin(a)*q,Y-Math.cos(a)*q);}x.closePath();x.fill();};
const BD={
 // ears up, one eye open
 wolv:['#17191c','#f2832a',sq,x=>{x.beginPath();for(const [i,q] of[[16,14],[40,34],[60,34],[84,14],[82,52],[66,70],[50,90],[34,70],[18,52]].entries())i?x.lineTo(...q):x.moveTo(...q);x.fill();x.fillStyle='#17191c';for(const s of[-1,1]){x.beginPath();x.moveTo(50+s*10,56);x.lineTo(50+s*25,47);x.lineTo(50+s*20,58);x.fill();}x.beginPath();x.moveTo(44,76);x.lineTo(56,76);x.lineTo(50,84);x.fill();}],
 // a sock. It rocks
 socks:['#c4202c','#ffffff',disc,x=>{x.beginPath();x.moveTo(36,16);x.lineTo(62,16);x.lineTo(62,50);x.quadraticCurveTo(80,62,80,72);x.quadraticCurveTo(78,84,64,82);x.lineTo(44,72);x.quadraticCurveTo(34,66,36,54);x.fill();x.fillStyle='#c4202c';x.fillRect(34,24,30,5);x.fillRect(34,34,30,5);}],
 // half of a sun, and the line it left
 tan:['#f0a23a','#7a3a1a',disc,x=>{cir(x,50,56,20);x.fill();for(let i=0;i<9;i++){const a=Math.PI+i*Math.PI/8;ln(x,5,[50+Math.cos(a)*27,56+Math.sin(a)*27],[50+Math.cos(a)*38,56+Math.sin(a)*38]);}x.fillStyle='#f0a23a';x.fillRect(20,58,60,40);x.fillStyle='#7a3a1a';x.fillRect(16,64,68,6);}],
 // a gavel, mid-swing
 ally:['#1b1d20','#e6e9ea',sq,x=>{x.save();x.translate(46,40);x.rotate(-.6);x.fillRect(-20,-11,40,22);x.fillRect(-25,-14,7,28);x.fillRect(18,-14,7,28);x.fillRect(-4,11,8,40);x.restore();x.fillRect(16,82,44,7);}],
 // a cup, crossed out by a very calm line
 decaf:['#7a1f24','#f4ead6',disc,x=>{x.beginPath();x.roundRect(26,38,38,36,8);x.fill();x.lineWidth=6;x.beginPath();x.arc(66,54,11,-1.4,1.4);x.stroke();ln(x,4,[38,30],[38,22]);ln(x,4,[52,30],[52,22]);x.strokeStyle='#7a1f24';ln(x,11,[18,82],[84,20]);x.strokeStyle='#f4ead6';ln(x,5,[18,82],[84,20]);}],
 // a duck, under a desk, doing as it was told
 nuke:['#e8b62a','#17191c',sq,x=>{x.fillRect(14,26,72,9);x.fillRect(18,34,7,46);x.fillRect(75,34,7,46);el(x,52,68,20,11);cir(x,37,54,9);x.fill();x.beginPath();x.moveTo(30,52);x.lineTo(19+9,59);x.lineTo(33,60);x.fill();x.beginPath();x.moveTo(66,66);x.lineTo(74,55);x.lineTo(70,73);x.fill();x.fillStyle='#e8b62a';cir(x,35,52,1.9);x.fill();ln(x,0);x.strokeStyle='#e8b62a';x.lineWidth=2.6;x.beginPath();x.arc(56,63,10,.3,2.6);x.stroke();}],
 // their house. your house
 jone:['#1f3a2c','#efe3c0',shield,x=>{x.beginPath();x.moveTo(24,40);x.lineTo(43,20);x.lineTo(62,40);x.fill();x.fillRect(28,39,30,31);x.beginPath();x.moveTo(62,60);x.lineTo(70,51);x.lineTo(78,60);x.fill();x.fillRect(64,59,12,11);x.fillStyle='#1f3a2c';for(const [a,b] of[[33,43],[46,43],[33,55]])x.fillRect(a,b,7,8);x.fillRect(46,56,8,14);x.fillRect(68,63,4,7);x.fillStyle='#efe3c0';x.fillRect(22,72,57,3.5);}],
 // the shirt, and what happened to it
 stain:['#f3f1ea','#2f5f9f',disc,x=>{x.lineJoin='round';x.beginPath();for(const [i,q] of[[36,22],[14,34],[21,50],[31,45],[31,80],[69,80],[69,45],[79,50],[86,34],[64,22]].entries())i?x.lineTo(...q):x.moveTo(...q);x.quadraticCurveTo(50,34,36,22);x.fill();x.fillStyle='#8a1430';el(x,54,55,9,8);for(const [a,b,r] of[[46,50,4],[62,60,4.5],[52,65,4],[64,49,2.4],[44,61,2.2],[57,72,1.8]]){cir(x,a,b,r);x.fill();}}],
 // the sign on the door
 closed:['#f3f1ea','#c4202c',sq,x=>{ln(x,3,[28,42],[50,20]);ln(x,3,[72,42],[50,20]);cir(x,50,19,4);x.fill();x.beginPath();x.roundRect(14,42,72,34,6);x.fill();x.fillStyle='#f3f1ea';T(x,'CLOSED',50,60,15);}],
 // a speech bubble with nothing in it
 bs:['#1f7fc0','#ffffff',disc,x=>{x.beginPath();x.roundRect(20,24,60,38,14);x.fill();x.beginPath();x.moveTo(34,58);x.lineTo(30,80);x.lineTo(54,60);x.fill();x.fillStyle='#1f7fc0';for(let i=0;i<3;i++){cir(x,36+i*14,43,4);x.fill();}}],
 // a license plate, which is the closest thing to a crest it could afford
 prov:['#1f2a33','#f2efe6',sq,x=>{x.lineWidth=5;x.beginPath();x.roundRect(13,28,74,44,8);x.stroke();T(x,'42069',50,51,24);for(const [a,b] of[[21,35],[79,35],[21,65],[79,65]]){cir(x,a,b,2.4);x.fill();}}],
 // a winged W with a bell on it
 willy:['#a4582c','#fbeede',shield,x=>{x.lineJoin='miter';ln(x,9,[24,34],[37,68],[50,42],[63,68],[76,34]);cir(x,50,26,7);x.fill();}],
 // a name badge with the name taken off
 exl:['#10191c','#d5dde0',sq,x=>{x.lineWidth=4;x.beginPath();x.roundRect(20,30,60,48,7);x.stroke();x.fillRect(42,18,16,8);ln(x,3,[50,26],[50,34]);cir(x,36,51,7);x.fill();x.beginPath();x.arc(36,69,11,Math.PI,0);x.fill();x.fillRect(53,46,20,8);x.fillRect(53,59,14,6);}],
 // the last one left, and it is between two pillars
 park:['#127a72','#f4f4f1',sq,x=>{T(x,'P',50,42,56);ln(x,5,[22,70],[22,88]);ln(x,5,[78,70],[78,88]);ln(x,3,[34,80],[66,80]);}],
 // a sandwich, cut corner to corner
 lunch:['#f0b23a','#4a2a14',disc,x=>{x.beginPath();x.moveTo(20,44);x.lineTo(50,22);x.lineTo(80,44);x.closePath();x.fill();x.fillStyle='#3f8a3a';x.beginPath();x.moveTo(16,49);for(let i=0;i<=8;i++)x.lineTo(16+i*8.5,i%2?58:50);x.lineTo(84,49);x.fill();x.fillStyle='#c4303a';x.fillRect(19,59,62,6);x.fillStyle='#4a2a14';x.beginPath();x.roundRect(18,67,64,10,4);x.fill();}],
 // one over a bigger one
 frac:['#101214','#f2f3f3',sq,x=>{T(x,'1',50,29,36);x.fillRect(22,48,56,5);T(x,'2',50,74,36);}],
 // a ball that swears it is a cube
 sph:['#17191c','#e9edef',sq,x=>{cir(x,50,50,31);x.fill();x.fillStyle='#17191c';x.save();x.transform(1,0,0,1,0,0);x.lineWidth=4;x.strokeStyle='#17191c';ln(x,4,[50,50],[50,81]);ln(x,4,[50,50],[23,35]);ln(x,4,[50,50],[77,35]);x.restore();}],
 // a wooden nose in profile, longer than strictly necessary
 pin:['#c8102a','#ffffff',shield,x=>{cir(x,34,46,17);x.fill();x.fillRect(46,42,42,8);el(x,88,46,4,5);x.fillStyle='#c8102a';el(x,38,40,2.6,3.6);ln(x,0);x.strokeStyle='#c8102a';ln(x,2.4,[62,42],[62,50]);ln(x,2.4,[74,42],[74,50]);x.fillStyle='#ffffff';x.beginPath();x.moveTo(20,32);x.lineTo(34,14);x.lineTo(48,32);x.fill();}],
 // a hand on a forehead
 oy:['#1c2fd0','#ffffff',disc,x=>{cir(x,50,56,25);x.fill();x.fillStyle='#1c2fd0';ln(x,0);x.strokeStyle='#1c2fd0';ln(x,4,[38,58],[46,60]);ln(x,4,[54,60],[62,58]);x.beginPath();x.lineWidth=4;x.arc(50,76,8,3.6,5.8);x.stroke();x.strokeStyle='#ffffff';ln(x,8,[88,60],[66,34],[40,34]);x.strokeStyle='#1c2fd0';ln(x,2.5,[42,40],[64,40]);}],
 // a perfume bottle with a star-shaped stopper
 col:['#141a4a','#e8c873',shield,x=>{x.lineJoin='round';x.lineWidth=7;x.strokeStyle='#e8c873';x.beginPath();x.moveTo(24,32);x.lineTo(76,32);x.lineTo(50,76);x.closePath();x.fill();x.stroke();x.fillStyle='#f4f1e6';x.beginPath();x.moveTo(20,31);x.quadraticCurveTo(50,20,80,31);x.lineTo(72,45);x.quadraticCurveTo(66,60,62,46);x.quadraticCurveTo(54,40,50,56);x.quadraticCurveTo(45,64,41,47);x.quadraticCurveTo(34,40,30,46);x.closePath();x.fill();x.fillStyle='#c8332b';for(const [a,b] of[[38,34],[57,37],[66,33]])cir(x,a,b,3.6),x.fill();}],
 // an empty purse, turned upside down, one moth leaving
 bia:['#8fd6c6','#17191c',disc,x=>{for(const [y,d] of[[32,1],[50,-1],[68,1]]){el(x,50-d*4,y,24,7,0);x.beginPath();x.moveTo(50+d*16,y);x.lineTo(50+d*31,y-8);x.lineTo(50+d*27,y);x.lineTo(50+d*31,y+8);x.closePath();x.fill();x.fillStyle='#8fd6c6';cir(x,50-d*20,y-1.5,2);x.fill();x.fillStyle='#17191c';}}],
 // a hand mirror with a very bright spot
 bat:['#c4142a','#eef2f4',shield,x=>{el(x,50,38,24,26);x.fillRect(46,62,8,24);x.fillStyle='#c4142a';el(x,50,38,19,21);x.fillStyle='#eef2f4';spark(x,56,32,17);}],
 // a frog, calm
 rib:['#2f6a3c','#cfe39a',disc,x=>{el(x,50,56,32,23);el(x,33,34,11,11);el(x,67,34,11,11);x.fillStyle='#17301d';el(x,33,34,5.5,5.5);el(x,67,34,5.5,5.5);el(x,46,49,1.6,1.6);el(x,54,49,1.6,1.6);x.strokeStyle='#17301d';x.lineWidth=3.4;x.beginPath();x.arc(50,48,20,.35,2.79);x.stroke();x.fillStyle='#e79a7a';el(x,25,57,5,3.4);el(x,75,57,5,3.4);}],
 // a snail with a racing number
 slow:['#ffd23f','#d9306a',disc,x=>{x.beginPath();x.moveTo(14,74);x.quadraticCurveTo(50,82,82,74);x.quadraticCurveTo(90,58,82,46);x.quadraticCurveTo(74,48,73,62);x.lineTo(20,68);x.fill();ln(x,3,[80,48],[76,32]);ln(x,3,[84,48],[89,34]);el(x,46,48,23,23);x.fillStyle='#ffd23f';el(x,46,48,18,18);x.fillStyle='#d9306a';T(x,'1',46,50,28);}],
 // a clipboard, name not on it
 argo:['#d9702a','#232c22',sq,x=>{x.beginPath();x.roundRect(24,20,52,66,6);x.fill();x.fillRect(38,13,24,12);x.strokeStyle='#d9702a';for(let i=0;i<4;i++)ln(x,4,[42,38+i*12],[66,38+i*12]);for(let i=0;i<4;i++){if(i===3){ln(x,3.4,[31,71],[37,77]);ln(x,3.4,[37,71],[31,77]);}else ln(x,3.2,[30,38+i*12],[33,41+i*12],[38,34+i*12]);}}],
 // a tube sign that hangs from two chains
 neon:['#150f2a','#ff3fb0',sq,x=>{x.lineWidth=5;x.shadowColor='#ff3fb0';x.shadowBlur=9;cir(x,32,58,16);x.stroke();cir(x,68,58,16);x.stroke();x.strokeStyle=x.shadowColor='#2ff3ff';ln(x,4.5,[32,58],[44,36],[62,36],[52,58],[32,58]);ln(x,4.5,[52,58],[42,34]);ln(x,4.5,[68,58],[60,30],[69,30]);x.shadowBlur=0;x.strokeStyle='#8a84a8';ln(x,1.6,[26,5],[26,14]);ln(x,1.6,[74,5],[74,14]);}],
 // a hand holding up one more finger than expected
 zz:['#f1f1ec','#17191c',sq,x=>{T(x,'3',34,56,40);x.lineWidth=6;ln(x,6,[18,72],[50,38]);x.fillStyle='#c8402f';T(x,'4',68,44,52);}],
 // a nightcap with a pompom
 snz:['#22356a','#fff',disc,x=>{x.beginPath();x.moveTo(20,66);x.quadraticCurveTo(26,20,60,22);x.quadraticCurveTo(84,26,82,54);x.quadraticCurveTo(70,40,64,44);x.lineTo(72,66);x.closePath();x.fillStyle='#d8313c';x.fill();x.fillStyle='#fff';x.beginPath();x.roundRect(15,62,62,14,7);x.fill();el(x,82,60,8,8);T(x,'z',30,32,18);T(x,'z',20,20,12);}],
 // a plaster
 pain:['#1a1c1f','#e8b48a',sq,x=>{x.save();x.translate(50,50);x.rotate(-.7);x.beginPath();x.roundRect(-42,-15,84,30,15);x.fill();x.fillStyle='#c98d62';x.fillRect(-14,-15,28,30);x.fillStyle='#8f5a38';for(let i=0;i<3;i++)for(let j=0;j<3;j++)el(x,-7+i*7,-7+j*7,1.5,1.5);x.restore();}],
 // a cloud out of breath
 puff:['#7a2fb0','#fff',disc,x=>{el(x,34,54,15,14);el(x,52,42,19,18);el(x,68,56,14,13);x.fillRect(32,54,38,14);x.fillStyle='#7a2fb0';el(x,45,46,2.6,3.4);el(x,59,46,2.6,3.4);el(x,52,57,3.6,4.6);x.strokeStyle='#fff';ln(x,3,[64,76],[74,80],[84,76]);ln(x,3,[40,78],[50,83],[60,78]);}],
 // a bean with a moustache
 grov:['#e8dcc4','#2a221b',disc,x=>{x.save();x.translate(50,46);x.rotate(.5);el(x,0,0,21,29);x.strokeStyle='#e8dcc4';x.lineWidth=3.4;x.beginPath();x.moveTo(2,-27);x.quadraticCurveTo(-9,-6,2,2);x.quadraticCurveTo(10,10,-1,27);x.stroke();x.restore();x.beginPath();x.moveTo(50,72);x.quadraticCurveTo(38,64,30,74);x.quadraticCurveTo(24,80,17,74);x.quadraticCurveTo(24,90,40,85);x.quadraticCurveTo(48,82,50,77);x.quadraticCurveTo(52,82,60,85);x.quadraticCurveTo(76,90,83,74);x.quadraticCurveTo(76,80,70,74);x.quadraticCurveTo(62,64,50,72);x.fill();}],
 // the back of a very wide vehicle
 winn:['#ff7a1f','#fff3df',shield,x=>{x.beginPath();x.roundRect(20,24,60,46,8);x.fill();x.fillStyle='#ff7a1f';x.beginPath();x.roundRect(28,31,44,14,3);x.fill();x.fillRect(20,50,60,4);x.fillRect(20,57,60,3);x.fillStyle='#fff3df';el(x,33,74,7,7);el(x,67,74,7,7);x.fillStyle='#c4142a';el(x,26,64,2.6,2.6);el(x,74,64,2.6,2.6);}],
 part:['#c9372c','#fff',disc,x=>{x.beginPath();[[50,17],[79,47],[63,47],[63,64],[37,64],[37,47],[21,47]].forEach(([X,Y],i)=>i?x.lineTo(X,Y):x.moveTo(X,Y));x.closePath();x.fill();x.fillRect(37,70,26,9);}],
 schlep:['#d8232a','#fff',shield,x=>{ln(x,5,[16,76],[84,34]);x.lineWidth=4;for(const [X,Y] of[[50,43],[74,28]]){cir(x,X,Y,9);x.stroke();}ln(x,4,[50,43],[58,28],[70,20],[74,28]);ln(x,4,[58,28],[62,36],[70,20]);x.beginPath();x.arc(38,25,6,0,7);x.fill();ln(x,6,[36,33],[30,50]);ln(x,5,[30,50],[38,58],[34,66]);ln(x,5,[30,50],[24,60],[20,72]);ln(x,4,[36,35],[50,34],[60,25]);}],
 sir:['#15171b','#e9d9a8',disc,x=>{x.beginPath();x.moveTo(30,40);x.quadraticCurveTo(50,8,70,40);x.lineTo(68,78);x.lineTo(50,88);x.lineTo(32,78);x.closePath();x.fill();x.fillStyle='#15171b';x.fillRect(34,44,32,7);for(let i=0;i<4;i++)x.fillRect(39+i*7,58,3,16);x.fillStyle='#c1392b';x.beginPath();x.moveTo(50,20);x.quadraticCurveTo(66,2,86,14);x.quadraticCurveTo(68,16,56,26);x.fill();}],
 lore:['#3f8f4f','#f3f6ea',sq,x=>{for(const s of[-1,1]){x.beginPath();x.moveTo(50,32);x.quadraticCurveTo(50+s*20,20,50+s*36,28);x.lineTo(50+s*36,72);x.quadraticCurveTo(50+s*20,64,50,76);x.fill();}x.strokeStyle='#3f8f4f';ln(x,3,[50,32],[50,76]);cir(x,32,48,8);x.lineWidth=2.5;x.stroke();cir(x,68,48,8);x.stroke();ln(x,2.5,[32,40],[32,56]);ln(x,2.5,[68,40],[68,56]);}],
 ditch:['#2a2e35','#dfe5ea',sq,x=>{ln(x,7,[5,42],[30,42],[42,80],[60,80],[72,42],[95,42]);x.lineWidth=5;cir(x,51,58,17);x.stroke();for(let i=0;i<4;i++){const a=i*.785;ln(x,2,[51-17*Math.cos(a),58-17*Math.sin(a)],[51+17*Math.cos(a),58+17*Math.sin(a)]);}T(x,'!',51,24,26);}],
 scoot:['#e3c935','#23262b',disc,x=>{ln(x,7,[34,22],[42,22],[48,68],[78,68]);x.fillStyle='#23262b';el(x,40,76,8,8);el(x,78,76,8,8);for(let i=0;i<3;i++)ln(x,4,[12+i*4,42+i*10],[28+i*4,42+i*10]);}],
 med:['#3a2a6a','#fff',disc,x=>{x.fillStyle='#cfe0ff';cir(x,50,42,25);x.fill();x.fillStyle='#8fa8ea';el(x,56,49,15,11,.5);x.fillStyle='#fff';el(x,41,32,8,5,-.6);x.fillStyle='#3a2a6a';T(x,'M',50,44,24,800,UI);x.fillStyle='#e8c65a';x.beginPath();x.moveTo(32,66);x.lineTo(68,66);x.lineTo(76,82);x.lineTo(24,82);x.closePath();x.fill();spark(x,78,22,8);spark(x,20,30,5);}],
 reas:['#1d2a33','#35b3c9',disc,x=>{T(x,'\u2234',50,42,70,700,UI);T(x,'therefore, bike',50,76,10,700,UI);}],
 loaf:['#b5702f','#fbe7c2',disc,x=>{x.beginPath();x.moveTo(26,80);x.lineTo(26,48);x.quadraticCurveTo(12,28,34,28);x.lineTo(66,28);x.quadraticCurveTo(88,28,74,48);x.lineTo(74,80);x.closePath();x.fill();el(x,38,16,6,6);el(x,62,16,6,6);x.fillStyle='#b5702f';el(x,40,50,3.5,4.5);el(x,60,50,3.5,4.5);x.strokeStyle='#b5702f';x.lineWidth=3;x.beginPath();x.arc(50,58,9,.2,2.94);x.stroke();}],
 guack:['#3a2c20','#6f9a3c',disc,x=>{x.beginPath();x.moveTo(50,10);x.bezierCurveTo(70,12,64,36,76,52);x.bezierCurveTo(92,82,66,92,50,92);x.bezierCurveTo(34,92,8,82,24,52);x.bezierCurveTo(36,36,30,12,50,10);x.fill();x.fillStyle='#e4eda6';x.save();x.translate(50,54);x.scale(.8,.82);x.translate(-50,-54);x.beginPath();x.moveTo(50,10);x.bezierCurveTo(70,12,64,36,76,52);x.bezierCurveTo(92,82,66,92,50,92);x.bezierCurveTo(34,92,8,82,24,52);x.bezierCurveTo(36,36,30,12,50,10);x.fill();x.restore();x.fillStyle='#7a4a26';for(let i=0;i<12;i++){const a=i*.5236;el(x,50+17*Math.cos(a),64+17*Math.sin(a),3.4,3.4);}el(x,50,64,16,16);x.fillStyle='#e4eda6';el(x,50,64,6,6);}],
 // O and T leaning into the wind, sharing a stroke
 old:['#17191c','#d9ab52',shield,x=>{x.translate(50,46);x.scale(.74,.74);x.translate(-52,-46);otMark(x,'#d9ab52');}],
 gg:['#6b4a32','#ffe2b0',shield,x=>{el(x,50,46,27,25);x.fillStyle='#6b4a32';el(x,40,42,5,5.5);el(x,60,42,5,5.5);x.fillRect(32,31,36,5);el(x,46,55,2.4,2);el(x,54,55,2.4,2);x.strokeStyle='#6b4a32';ln(x,3,[40,63],[60,63]);x.fillStyle='#d99a4a';x.beginPath();x.moveTo(24,28);x.quadraticCurveTo(50,4,76,28);x.lineTo(72,40);x.quadraticCurveTo(68,26,62,30);x.quadraticCurveTo(60,44,54,30);x.quadraticCurveTo(44,24,38,34);x.quadraticCurveTo(32,26,28,44);x.fill();}],
 divot:['#2f7d4f','#f4f1e4',disc,x=>{ln(x,4,[56,18],[56,66]);x.beginPath();x.moveTo(56,18);x.lineTo(80,27);x.lineTo(56,36);x.fill();x.fillStyle='#5a3c22';el(x,48,74,30,9);x.fillStyle='#f4f1e4';el(x,34,46,8,8);x.fillStyle='#8fcf7a';el(x,24,64,10,5,-.5);}],
 good:['#8fc4d9','#fff',disc,x=>{x.strokeStyle='#f1c84a';x.lineWidth=6;x.beginPath();x.ellipse(50,24,22,7,0,0,7);x.stroke();el(x,50,58,24,24);x.fillStyle='#35566a';x.strokeStyle='#35566a';for(const s of[-1,1]){x.lineWidth=3;x.beginPath();x.arc(50+s*9,56,5,3.5,5.9);x.stroke();}x.beginPath();x.arc(50,62,9,.3,2.84);x.stroke();}],
 allow:['#fff','#2f8f5a',disc,x=>{x.lineWidth=9;cir(x,50,50,36);x.stroke();ln(x,10,[32,52],[45,65],[69,36]);}],
 big:['#2bb8b3','#fff',sq,x=>{el(x,48,62,17,25,.08);x.beginPath();x.ellipse(52,42,20,14,0,0,7);x.fill();[[30,24,6],[41,17,7],[53,15,7.5],[65,19,7],[75,28,6]].forEach(q=>el(x,...q,q[2]*1.15));x.fillStyle='#2bb8b3';T(x,'22',48,68,17);}],
 // the card on a table you cannot have
 resv:['#1f3d36','#f3ead2',sq,x=>{x.beginPath();x.moveTo(22,66);x.lineTo(30,34);x.lineTo(70,34);x.lineTo(78,66);x.fill();x.fillRect(10,72,80,6);x.fillRect(46,78,8,14);x.fillStyle='#1f3d36';T(x,'8:15',50,52,17);}],
 // a pen that has been busy
 rink:['#f3ead8','#c4202c',disc,x=>{x.beginPath();x.moveTo(50,70);x.quadraticCurveTo(30,46,36,18);x.lineTo(64,18);x.quadraticCurveTo(70,46,50,70);x.fill();x.beginPath();x.moveTo(50,72);x.quadraticCurveTo(60,84,50,89);x.quadraticCurveTo(40,84,50,72);x.fill();x.strokeStyle=x.fillStyle='#f3ead8';ln(x,3,[50,70],[50,44]);cir(x,50,41,5);x.fill();}],
 // one glass, already poured
 champ:['#16324f','#f0d59a',shield,x=>{x.beginPath();x.moveTo(35,16);x.quadraticCurveTo(33,58,50,60);x.quadraticCurveTo(67,58,65,16);x.fill();ln(x,4,[50,58],[50,82]);ln(x,5,[37,83],[63,83]);x.fillStyle='#16324f';for(const [a,b,r] of[[44,30,2.6],[54,38,3.4],[47,48,2.4],[57,24,2]]){cir(x,a,b,r);x.fill();}}],
 // a cone that was standing when we got here
 havoc:['#ffd21f','#17191c',disc,x=>{x.save();x.translate(50,58);x.rotate(1.15);x.beginPath();x.moveTo(-6,-36);x.lineTo(6,-36);x.lineTo(20,16);x.lineTo(-20,16);x.fill();x.fillRect(-28,16,56,9);x.fillStyle='#ffd21f';x.fillRect(-20,-14,40,7);x.fillRect(-20,2,40,6);x.restore();ln(x,4,[24,30],[16,20]);ln(x,4,[36,24],[33,12]);}],
 // a basket, three mushrooms
 gath:['#3f6b45','#f6e3bd',disc,x=>{for(const [a,b] of[[34,44],[50,38],[66,44]]){x.beginPath();x.arc(a,b,10,Math.PI,0);x.fill();x.fillRect(a-3,b,6,12);}x.beginPath();x.moveTo(20,54);x.lineTo(80,54);x.lineTo(70,82);x.lineTo(30,82);x.fill();x.strokeStyle='#3f6b45';ln(x,2.6,[24,63],[76,63]);ln(x,2.6,[27,72],[73,72]);}],
 // one gram, cast iron
 heavy:['#e9ebec','#17191c',sq,x=>{x.lineWidth=7;cir(x,50,26,10);x.stroke();x.beginPath();x.moveTo(32,38);x.lineTo(68,38);x.lineTo(82,84);x.lineTo(18,84);x.fill();x.fillStyle='#e9ebec';T(x,'1 g',50,63,25);}],
 jel:['#d9486a','#fff',disc,x=>{x.beginPath();x.moveTo(24,74);x.lineTo(32,42);x.quadraticCurveTo(36,26,50,26);x.quadraticCurveTo(64,26,68,42);x.lineTo(76,74);x.closePath();x.fill();x.fillRect(16,76,68,6);x.fillStyle='#d9486a';for(let i=0;i<3;i++)x.fillRect(38+i*10,40,4,28);}],
 zip:['#1d2024','#fff',disc,x=>{x.beginPath();x.moveTo(24,26);x.lineTo(78,26);x.lineTo(46,66);x.lineTo(76,66);x.lineTo(70,78);x.lineTo(20,78);x.lineTo(52,38);x.lineTo(20,38);x.fill();x.fillStyle='#1d2024';for(let i=0;i<6;i++)el(x,31+i*7,32,1.5,1.5);}],
 ched:['#e9a93a','#fff3cf',sq,x=>{x.beginPath();x.moveTo(14,60);x.lineTo(80,26);x.quadraticCurveTo(90,40,88,60);x.closePath();x.fill();x.fillRect(14,62,74,18);x.fillStyle='#e9a93a';el(x,60,48,6,5);el(x,76,44,4,4);el(x,34,71,5,4);el(x,62,72,7,5);}],
 ind:['#e0702a','#fff',disc,x=>{for(let i=0;i<9;i++){x.save();x.translate(50,50);x.rotate(i*.698);x.fillRect(-7,-44,14,16);x.restore();}el(x,50,50,32,32);x.fillStyle='#e0702a';T(x,'4\u00bd',50,52,32);}],
 // a crown, on a bowl of something loud
 crisp:['#c0268a','#fff',shield,x=>{x.beginPath();x.moveTo(30,40);x.lineTo(26,16);x.lineTo(39,28);x.lineTo(50,10);x.lineTo(61,28);x.lineTo(74,16);x.lineTo(70,40);x.closePath();x.fill();x.beginPath();x.moveTo(20,54);x.lineTo(80,54);x.quadraticCurveTo(76,82,50,84);x.quadraticCurveTo(24,82,20,54);x.fill();for(const [a,b] of[[32,49],[43,47],[55,48],[67,49]]){x.lineWidth=3.4;x.beginPath();x.arc(a,b,4,0,7);x.stroke();}}],
 nerd:['#3b6fc4','#fff',disc,x=>{x.lineWidth=6;for(const s of[-1,1]){x.beginPath();x.roundRect(50+(s<0?-36:6),36,30,24,8);x.stroke();}ln(x,6,[44,46],[56,46]);x.lineWidth=2.5;x.beginPath();for(let i=0;i<=30;i++)x.lineTo(20+i*2,76+3*Math.sin(i*1.3));x.stroke();}]};
export const otMark=(x,c)=>{x.save();x.translate(50,46);x.transform(1,0,-.2,1,0,0);x.strokeStyle=x.fillStyle=c;x.lineWidth=9;x.lineJoin='miter';x.beginPath();x.moveTo(-14,-19);x.lineTo(-29,-19);x.lineTo(-37,-11);x.lineTo(-37,13);x.lineTo(-29,21);x.lineTo(-14,21);x.lineTo(-6,13);x.lineTo(-6,-11);x.closePath();x.stroke();x.beginPath();x.moveTo(4,-23.5);x.lineTo(44,-23.5);x.lineTo(38,-14.5);x.lineTo(28,-14.5);x.lineTo(28,25.5);x.lineTo(18,25.5);x.lineTo(18,-14.5);x.lineTo(4,-14.5);x.fill();x.restore();};
export function badge(x,b,X,Y,s){const [bg,fg,shape,f]=BD[b];x.save();x.translate(X,Y);x.scale(s/100,s/100);x.lineJoin=x.lineCap='round';shape(x);x.fillStyle=bg;x.fill();shape(x);x.clip();x.fillStyle=x.strokeStyle=fg;x.lineWidth=4;f(x);x.restore();}
const ic=new Map();
// badge plus lettering as an image for menus
export function logoURL(b,c='#17405a'){const k=b+c;if(!ic.has(k)){const H=44,w=wordW(b,H),q=document.createElement('canvas');q.width=Math.ceil(w+100);q.height=80;const x=q.getContext('2d');badge(x,b,2,4,72);x.save();x.translate(88,18);word(x,b,H,c);x.restore();ic.set(k,q.toDataURL());}return ic.get(k);}

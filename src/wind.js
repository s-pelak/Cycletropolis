// The wind in Cloud County. It is measured in watts, as a share of your FTP, so it is as hard for everybody.
import {clamp,lerp,sstep,angDiff} from './util.js';
// share: how much of FTP a square headwind takes, and a square tailwind gives back. gale: the most it can be when November comes to the lake.
// slow: below this speed (15 km/h) the wind asks for less. build: seconds until a new wind is felt in full. turn: seconds between changes of direction.
export const WIND={share:[.05,.10],gale:.20,slow:15/3.6,build:10,turn:900,shelter:2};
const G=9.81;
export class Wind{
 constructor(rand=Math.random){this.R=rand;this.reset();}
 reset(){const R=this.R;this.dir=R()*6.283;this.to=this.dir;this.next=WIND.turn*(.7+R()*.6);this.s=this.sTo=lerp(...WIND.share,R());this.now=0;this.share=0;this.gale=0;this.g=null;this.wait=420+R()*900;this.k=1;}
 // November: builds for a minute, blows for two and a half, and is gone a minute later
 storm(){if(!this.g){this.g={t:0,d:270};this.to=this.dir;}}
 // on: this world has wind and the rider has not switched it off. held: a timed segment is running, so the air is still.
 // lake: 0 to 1, how near the big water is. head: the rider's heading as x and z. draft: 0 to .28, shelter from the rider ahead
 tick(dt,{on,riding,held,lake=0,dx=0,dz=1,draft=0,say}){
  if(!on){this.share=this.now=this.gale=0;return;}
  if(riding){if((this.next-=dt)<=0){this.next=WIND.turn*(.8+this.R()*.4);if(!this.g){this.to=this.dir+(this.R()<.5?-1:1)*(.9+this.R()*1.6);this.sTo=lerp(...WIND.share,this.R());}}
   if(!this.g&&lake>.6&&(this.wait-=dt)<=0){this.storm();}
   if(this.g){const o=this.g,p=o.t;o.t+=dt;if(p<1&&o.t>=1)say?.('dark');if(p<o.d-60&&o.t>=o.d-60)say?.('passing');if(o.t>=o.d){this.g=null;this.wait=2400+this.R()*2400;}}}
  this.dir+=clamp(angDiff(this.to,this.dir),-dt*.035,dt*.035);this.s+=(this.sTo-this.s)*(1-Math.exp(-dt/20));
  const o=this.g,e=o?sstep(0,60,o.t)*sstep(o.d,o.d-60,o.t):0;this.gale+=(e*lake-this.gale)*(1-Math.exp(-dt/4));
  this.k+=((held?0:1)-this.k)*(1-Math.exp(-dt/(held?.6:3)));
  // the wind blows toward dir; riding against it is positive
  const c=-(Math.sin(this.dir)*dx+Math.cos(this.dir)*dz);this.face=Math.atan2(Math.sin(this.dir),Math.cos(this.dir))-Math.atan2(dx,dz);
  let want=lerp(this.s,WIND.gale,this.gale)*c;if(want>0)want*=Math.max(0,1-draft*WIND.shelter);
  this.now+=(want-this.now)*(1-Math.exp(-dt*2.3/WIND.build));this.share=this.now*this.k;}
 // watts the wind takes (or gives, when negative) at this speed
 watts(ftp,v){return this.share*ftp*Math.min(1,v/WIND.slow);}
 // the same thing as a slope, for the bike's own physics and for the trainer
 slope(ftp,v,m){return this.share*ftp/Math.max(v,WIND.slow)/(m*G);}
}
// a small pill under the numbers: an arrow for where it blows, and what it costs
export function windPill(el,w,ftp,v){const on=Math.abs(w.share)>.004||w.k>.5,c=el._wc||(el._wc={});if(c.on!==on){c.on=on;el.classList.toggle('hide',!on);}if(!on)return;const W=Math.round(w.watts(ftp,Math.max(v,WIND.slow))),deg=Math.round(-w.face*57.3),cross=Math.abs(w.share)<.012,dir=cross?'':w.share>0?'h':'t',wt=cross?'':`${w.share>0?'\u2212':'+'}${Math.abs(W)} W`,gale=w.gale>.4,a=el.children;if(c.deg!==deg){c.deg=deg;a[0].style.transform=`rotate(${deg}deg)`;}if(c.dir!==dir){c.dir=dir;a[1].textContent=cross?'Crosswind':w.share>0?'Headwind':'Tailwind';el.dataset.w=dir;}if(c.wt!==wt){c.wt=wt;a[2].textContent=wt;}if(c.gale!==gale){c.gale=gale;el.classList.toggle('gale',gale);}}
export const PILL='<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 2l6 9h-4v11h-4V11H6z" fill="currentColor"/></svg><b></b><span></span>';

// Hooks the tricks up to the controllers, the keyboard, the screen and the rider's body.
import {Tricks,TRICKS,TUNE} from './tricks.js';import {JT} from './jumps.js';import * as BD from './body.js';import {clamp,lerp} from './util.js';
// which button does what: Zwift Play right side, game controller face buttons, number keys
const PLAY={rt:'whip',down:'table',left:'hands',up:'flip'},FACE={0:'whip',1:'table',2:'hands',3:'flip'},KEYS={1:'whip',2:'table',3:'hands',4:'flip'},PLAY_MAP=[['rightrt','whip',0],['rightdown','table',1],['rightleft','hands',2],['rightup','flip',3]];
const LAB={play:['A','B','Z','Y'],ps:['✕','○','□','△'],xb:['A','B','X','Y'],std:['A','B','X','Y'],key:['1','2','3','4']},SHAPE=['<i class="sq"></i>','<i class="ci"></i>','<i class="di"></i>'],WORD=['Blue','Green','Black'];
const CSS=`#trk{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:11;pointer-events:none;color:#fffaf1;font-family:var(--ui);display:flex;flex-direction:column;align-items:center;gap:10px;opacity:0;transition:opacity .25s}#trk.on{opacity:1}
#trk .say{position:fixed;left:19vw;bottom:36vh;width:30vw;font-family:var(--dis);font-weight:700;font-size:44px;line-height:1;text-align:center;text-shadow:0 2px 0 rgba(9,30,40,.55),0 0 22px rgba(9,30,40,.5);min-height:46px}#trk .say small{display:block;font:600 19px var(--ui);margin-top:5px}
#trk .box{display:flex;align-items:center;gap:18px;background:rgba(18,52,74,.86);border-radius:18px;padding:11px 18px}#trk .ln{display:flex;gap:6px}#trk .ln span{display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:11px;font-weight:700;font-size:17px;opacity:.6}#trk .ln span.on{background:#fffaf1;color:#12344a;opacity:1}
#trk i{display:inline-block;width:15px;height:15px;box-shadow:0 0 0 2px #fffaf1}#trk .ci{border-radius:50%;background:#3cc257}#trk .sq{background:#2f7fe0}#trk .di{background:#15151b;transform:rotate(45deg) scale(.88)}
#trk .pw{width:170px;height:13px;border-radius:8px;background:rgba(255,250,241,.2);position:relative;overflow:hidden}#trk .pw b{position:absolute;inset:0 auto 0 0;width:0;background:#f4b740;border-radius:8px}#trk .pw u{position:absolute;right:0;top:0;bottom:0;width:20px;background:#3cc257}#trk .sc{font-family:var(--dis);font-weight:700;font-size:30px;min-width:64px;text-align:right;font-variant-numeric:tabular-nums}
#trk .ky{display:flex;gap:14px;font-weight:600;font-size:15.5px}#trk .ky b{display:inline-block;min-width:24px;text-align:center;padding:2px 6px;border-radius:7px;background:#fffaf1;color:#12344a;margin-right:6px}#trk .hd{color:#ffd35c;font-weight:700;font-size:16px}@media(max-width:900px){#trk .ky{display:none}}`;
export class TrickPlay{
 constructor(o){this.o=o;this.T=new Tricks({best:o.store.get('tricks',{}),on:(k,q)=>this.ev(k,q)});this.kd={};this.seen=o.store.get('trickn',0);
  const st=document.createElement('style');st.textContent=CSS;document.head.append(st);const n=this.el=document.createElement('div');n.id='trk';n.innerHTML='<div class="say" role="status"></div><div class="box"><div class="ln"></div><div class="pw"><u></u><b></b></div><div class="sc">0</div></div><div class="box ky"></div>';document.body.append(n);
  this.elSay=n.querySelector('.say');this.elLn=n.querySelector('.ln');this.elKy=n.querySelector('.ky');this.elPw=n.querySelector('.pw');this.elPwB=n.querySelector('.pw b');this.elSc=n.querySelector('.sc');
  const key=(e,v)=>{const k=e.key===' '?'sq':KEYS[e.key]||{ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.key];if(!k)return;if(!v){delete this.kd[k];return;}if(e.metaKey||e.ctrlKey||e.altKey||!this.T.live||!this.riding||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||this.o.busy())return;if(/left|right/.test(k)&&!this.T.air){if(!e.repeat)this.T.steer(k==='left'?-1:1);}else if((k==='up'||k==='down')&&!this.T.air)return;this.kd[k]=1;this.way='key';e.preventDefault();e.stopImmediatePropagation();};
  addEventListener('keydown',e=>key(e,true),true);addEventListener('keyup',e=>key(e,false),true);addEventListener('blur',()=>this.kd={});}
 steer(d){return this.riding&&this.T.steer(d);}
 // true when the press belongs to the jumps. The side buttons never do: they always shift
 pad(sd,k){if(!this.riding||!this.T.live||k==='shift'||k==='power'||sd==='click')return false;this.way='play';if(sd==='right')return!!PLAY[k]||k==='paddle';if(k==='left'||k==='rt'){if(!this.T.air)this.T.steer(k==='left'?-1:1);return true;}return k==='paddle'||!!this.T.air;}
 act(a){if(!this.riding||!this.T.live)return false;if(a==='left'||a==='right'){this.way='gp';if(!this.T.air)this.T.steer(a==='left'?-1:1);return true;}const g=this.o.gp;for(const i in FACE)if(g.held[i]||g.btns(a).includes(+i)&&g.list[0]?.buttons[i]?.pressed){this.way='gp';return true;}return!!this.T.air&&(a==='flip'||a==='bar');}
 read(){const T=this.T,pads=this.o.pads.pads,g=this.o.gp.held,k=this.kd;let onN=0,firstP=null;for(let i=0;i<pads.length;i++)if(pads[i].on){onN++;if(!firstP)firstP=pads[i];}
  const h=id=>{for(let i=0;i<pads.length;i++)if(pads[i].on&&pads[i].held[id])return true;return false;};
  const L=onN?h('leftpaddle'):false,R=onN?h('rightpaddle'):false,one=onN===1&&!/ and /.test(firstP.side||'');
  T.squeeze(!!((L&&R)||one&&(L||R)||g.sd||k.sq));if(g.sd)this.way='gp';if(L&&R)this.way='play';
  for(let i=0;i<PLAY_MAP.length;i++){const m=PLAY_MAP[i];T.hold(m[1],!!((onN&&h(m[0]))||g[m[2]]||k[m[1]]));}
  T.in.dir=(onN&&h('leftup'))||g[12]||k.up?'up':(onN&&h('leftdown'))||g[13]||k.down?'down':(onN&&h('leftleft'))||g[14]||g.sl||k.left?'left':(onN&&h('leftrt'))||g[15]||g.sr||k.right?'right':null;}
 tick(dt,me,v,riding){this.riding=riding;const p=me.p,e=p.edge,T=this.T;{const w=e?.hw?this.o.rain():0;if(w>.5)this.wetT=1;else if(this.wetT&&w<.08){this.wetT=0;T.rained();}}if(!e?.zones&&!T.live&&T.hero<=0){if(this.vis)this.show(false);me.lat=me.lat0??me.lat;return;}this.read();T.tick(dt,{e,s:p.d>0?p.ls:e.len-p.ls,d:p.d,v,riding});me.lat0??=me.lat;const want=T.lat??me.lat0;me.lat+=(want-me.lat)*(1-Math.exp(-dt*(T.lat===null?1.6:3.4)));this.paint(dt);}
 // the bike moves under you in the air. Rotations turn about your hips, not about the ground
 // on a real trail you brake for corners. The rider does that for you, and harder pedaling lets it run a little faster
 brake(me,v,P,ftp){const p=me.p,e=p.edge;if(!e?.vm||this.T.air)return 0;const c=e.vm[p.d>0?0:1],i=clamp(Math.round((p.d>0?p.ls:e.len-p.ls)/e.st),0,e.n),m=c[i]+clamp(P/(ftp||230),0,1.5)*1.6;return clamp((v-m)*1.1,0,3.2);}
 pose(me){const A=this.T.air,n=me.lean,o=this.po??={w:0,t:0,h:0,f:0,p:0};let tw=0,tt=0,th=0,tp=0,f=0;if(A){const k=A.cur,d=A.dir,sd=d==='right'?-1:1;tp=A.u<.5?-.28*(1-A.u*2):.24*(A.u*2-1);if(k==='whip')tw=A.amt*sd*(d==='up'?1.15:.95);if(k==='table')tt=A.amt*sd*(d==='up'?1.5:1.2);if(k==='hands')th=A.amt;if(k==='flip'){f=A.spin;if(d==='up')th=Math.sin(Math.PI*A.spin);}}
  o.w=lerp(o.w,tw,.34);o.t=lerp(o.t,tt,.34);o.h=lerp(o.h,th,.34);o.p=lerp(o.p,tp,.34);const sq=this.T.sqz>0&&!A?this.T.sqz:0;if(!A&&Math.abs(o.w)+Math.abs(o.t)+o.h+Math.abs(o.p)+sq<.004){if(this.dirty){n.position.set(0,0,0);n.rotation.y=0;n.rotation.order='XYZ';me.bg.rotation.set(0,0,0);me.bg.position.set(0,0,0);this.dirty=0;}return;}
  this.dirty=1;n.rotation.order='YXZ';n.rotation.x+=o.p-f*Math.PI*2;n.rotation.y=o.w;n.rotation.z+=-o.w*.55+o.t;n.position.set(0,.95,0).applyEuler(n.rotation);n.position.set(-n.position.x,.95-n.position.y,-n.position.z);
  me.bg.rotation.set(0,-o.w*.55,-o.t*.42);me.bg.position.set(-o.t*.3,-sq*.07,-sq*.05);
  if(o.h>.02&&me.P){const P=me.P,up=A?.dir==='up'&&A.cur==='hands';P.hand[0]=lerp(P.hand[0],up?.3:.78,o.h);P.hand[1]=lerp(P.hand[1],up?1.25:1.42,o.h);P.hand[2]=lerp(P.hand[2],up?.62:.02,o.h);P.tp=lerp(P.tp,.45,o.h);P.tc=lerp(P.tc,.5,o.h);const J=BD.joints(P,me.J);BD.setBones(me.B,J,P);me.hd.position.copy(J.hd);}}
 show(v){this.vis=v;this.el.classList.toggle('on',v);}
 say(a,b,t=1.5){this.msg=t;this.elSay.innerHTML=a+(b?`<small>${b}</small>`:'');}
 ev(k,q){const A=this.o.audio();if(k==='sign'){if(this.seen<4){this.seen++;this.o.store.set('trickn',this.seen);}this.say('Pick your line',this.seen<4?`Left or right. Do nothing and you get green, the easy one.`:q.trail,5);A.play('turn-ahead',.6);}
  else if(k==='open')this.say('Trick zone',`${q.trail}, ${q.n} of ${q.of}`,2.2);
  else if(k==='pop'){A.blip(q.perfect?12:5);if(q.perfect)this.say('Perfect pop','',.8);this.o.gp.rumble(60,.5);}
  else if(k==='trick'){this.say(q.name,'',1.1);A.blip(9);}
  else if(k==='land'){this.o.gp.rumble(90,.7);if(q.late)this.say('Let go sooner',`${q.p} points`,1.6);else if(q.names.length)this.say(q.names.join(' + '),`${q.p} points${q.perfect?', perfect pop':''}`,1.8);}
  else if(k==='bank'){this.o.store.set('tricks',this.T.best);this.say(`${q.n.toLocaleString('en-US')} banked`,q.rec?'Your best here so far':'',3.5);this.hang=3.5;if(q.rec||q.first)A.fanfare();else A.blip(12);this.o.earn?.(q.n);}
  else if(k==='hero'){this.o.toast(q.on?'Hero dirt. The rain packed the trails: they roll faster and tricks score extra for ten minutes.':'The hero dirt has dried out. It was good while it lasted.');}}
 paint(dt){const T=this.T;this.msg=(this.msg||0)-dt;this.hang=(this.hang||0)-dt;const on=this.riding&&(T.live||this.hang>0);if(on!==this.vis)this.show(on);if(this.msg<=0&&this.msg>-1){this.elSay.innerHTML='';this.msg=-2;}if(!on)return;
  const w=this.way||(this.o.pads.n?'play':this.o.gp.list.length?'gp':'key'),lk=T.lane+'|'+(this.o.can()||0)+w;if(lk!==this.lk){this.lk=lk;this.elLn.innerHTML=SHAPE.map((s,i)=>`<span class="${i===T.lane?'on':''}">${s}${WORD[i]}</span>`).join('');const L=w==='gp'?LAB[this.o.gp.kind]:LAB[w];this.elKy.innerHTML=this.o.can()?`<span><b>${w==='play'?'Both paddles':w==='gp'?'Left stick down':'Space'}</b>hold, let go at the lip</span>`+['whip','table','hands','flip'].map((k,i)=>`<span><b>${L[i]}</b>${TRICKS[k].n}</span>`).join(''):'<span>You can roll everything here. Tricks need Zwift Play, a game controller or a keyboard.</span>';}
  const J=T.jump,f=T.air?0:J?clamp(1-J.t/1.5,0,1):0,pwW=(f*100).toFixed(1)+'%',pwBg=T.in.sq&&!T.air?1:0,pwOp=T.z?1:0;
  if(pwW!==this.pwW){this.pwW=pwW;this.elPwB.style.width=pwW;}
  if(pwBg!==this.pwBg){this.pwBg=pwBg;this.elPwB.style.background=pwBg?'#f4b740':'rgba(255,250,241,.55)';}
  if(pwOp!==this.pwOp){this.pwOp=pwOp;this.elPw.style.opacity=pwOp?1:.35;}
  const sc=T.score.toLocaleString('en-US');if(sc!==this.sc){this.sc=sc;this.elSc.textContent=sc;}}
}

// Where you touch the bike: saddle, bar tape, hoods, brake levers, stem and grips.
// t is the kit from bikekit.js. Space is the same: +z forward, y up, -x is the drive side.
import * as THREE from 'three';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
/* ---- saddles ---- */
// half width along the saddle, tail at 0 and nose at 1. Every one has a wide flat back, a waist and a narrow nose
const SEAT={
 volt:{z0:-.331,len:.265,w:[[0,.028],[.065,.06],[.2,.071],[.34,.064],[.57,.03],[.84,.019],[.96,.017],[1,.006]],top:[[0,.018],[.17,.008],[.48,-.001],[.79,.003],[1,-.006]],up:.017,cut:[.15,.64,.006]},
 race:{z0:-.317,len:.246,w:[[0,.02],[.045,.053],[.16,.0705],[.27,.0695],[.45,.045],[.62,.0265],[.86,.0205],[.96,.0165],[1,.004]],top:[[0,.004],[.12,.0085],[.42,.0005],[.75,.0035],[1,-.004]],up:.0125,cut:[.14,.86,.0095]},
 long:{z0:-.33,len:.272,w:[[0,.018],[.045,.049],[.17,.0695],[.27,.066],[.45,.037],[.62,.0215],[.88,.0185],[.965,.015],[1,.004]],top:[[0,.0075],[.15,.009],[.45,.001],[.8,.0045],[1,-.003]],up:.0135,cut:[.2,.8,.0055]},
 trail:{z0:-.322,len:.262,w:[[0,.022],[.045,.057],[.16,.0765],[.28,.072],[.46,.043],[.64,.0255],[.88,.0205],[.965,.0165],[1,.004]],top:[[0,.0125],[.14,.011],[.42,.001],[.78,.004],[1,-.008]],up:.0165,cut:[.2,.72,.007]},
 leather:{z0:-.335,len:.272,w:[[0,.04],[.03,.066],[.13,.081],[.25,.077],[.44,.04],[.62,.0215],[.9,.0175],[.97,.014],[1,.005]],top:[[0,.012],[.12,.011],[.45,.0015],[.8,.0045],[1,.003]],up:.013}};
const sm=x=>x*x*(3-2*x),kf=(k,t)=>{let i=0;while(i<k.length-2&&t>k[i+1][0])i++;const [a,x]=k[i],[b,y]=k[i+1];return lerp(x,y,sm(Math.min(1,Math.max(0,(t-a)/(b-a)))));};
export function saddle(t,kind,o={}){const {p,pl,fin,cyl,rod,K,mats:{ALU,BLK,LEA,GLO,CARB}}=t,S=SEAT[kind],y=.905,at=k=>V(0,y+kf(S.top,k),S.z0+S.len*k),path=Array.from({length:13},(_,i)=>at(i/12)),lt=kind==='leather',X=V(1,0,0);
 // cover: crowned on top, wrapped a little way under. The nose and tail close up round
 const thin=k=>Math.min(1,.2+k*9,.3+(1-k)*8);
 p.push(pl(path,{ref:X,w:k=>kf(S.w,k),b:k=>S.up*thin(k),f:k=>(lt?.017*(1-Math.abs(k-.5)*.5):.0085)*thin(k),e:lt?2.2:2.5,n:32,s:30,dent:S.cut&&((k,x)=>{const [a,b,w]=S.cut,q=Math.abs(x)/w;return k>a&&k<b&&q<1?.62*(1-q*q)*Math.min(1,(k-a)*12,(b-k)*12):0;})},o.color||(lt?'#7a4526':'#1a1c1f'),LEA));
 // the hard shell under it, showing as a thin lip
 if(!lt)p.push(pl(path.map(q=>q.clone().add(V(0,-.0078,0))),{ref:X,w:k=>kf(S.w,k)*.985,f:k=>.0062*thin(k),b:.002,e:2.2,n:24,s:22},'#0d0e10',GLO));
 // the slot down the middle, and two seams beside it
 if(S.cut){const [a,b,w]=S.cut,Q=Array.from({length:9},(_,i)=>{const k=lerp(a+.04,b-.04,i/8);return at(k).add(V(0,S.up*.42,0));});p.push(pl(Q,{ref:X,w:[[0,w*.3],[.12,w*.72],[.85,w*.62],[1,w*.2]],f:.002,b:.0007,e:2.4,n:16,s:10},'#070809',[0,.9]));
  for(const s of[-1,1]){const E=Array.from({length:10},(_,i)=>{const k=lerp(.12,.9,i/9),wd=kf(S.w,k),x=s*wd*.72,h=S.up*thin(k)*Math.pow(Math.max(0,1-Math.pow(.72,2.5)),1/2.5);return at(k).add(V(x,h+.0002,0));});p.push(pl(E,{ref:X,w:.0007,f:.0005,n:18,s:5},'#3a3e43',[0,.55]));}}
 if(lt){for(const [k,x] of[[.06,.03],[.06,-.03],[.05,0],[.1,.052],[.1,-.052],[.965,0],[.94,.0085],[.94,-.0085]]){const q=at(k);p.push(fin(K.at(K.ball(.0042,'#c98a4a',{w:10,h:6}),x,q.y+S.up*thin(k)*Math.sqrt(Math.max(0,1-(x/kf(S.w,k))**2))-.0005,q.z,0,0,0,1),[1,.25]));}}
 // rails: they leave the tail apart, run level through the clamp and meet under the nose
 const rc=o.dear?'#8f8a82':'#2a2d30',rm=o.dear?[.9,.32]:ALU;for(const s of[-1,1])p.push(pl([V(s*.031,y-.009,-.302),V(s*.0245,y-.022,-.279),V(s*.0215,y-.0335,-.248),V(s*.0215,y-.0345,-.15),V(s*.0165,y-.026,-.118),V(s*.0075,y-.009,-.086)],{w:.0035,f:.0037,n:18,s:8},rc,rm));
 // clamp head: a cradle under the rails, a yoke over them and a bolt fore and aft
 const c=V(0,y-.0405,-.196);p.push(cyl(.0145,.0145,.036,'#1d2023',24,.018,c.y-.004,c.z,BLK));for(const [dy,h] of[[-.003,.0085],[.0065,.0055]])p.push(fin(K.at(K.box(.052,h,.034,dy<0?'#1d2023':'#2b2f33',{b:.0018}),0,c.y+dy-.001,c.z),dy<0?BLK:ALU));
 for(const s of[-1,1]){const z=c.z+s*.0215;p.push(rod(V(0,c.y-.017,z),V(0,c.y+.013,z),.0027,'#c9ced1',{seg:8},ALU),rod(V(0,c.y-.021,z),V(0,c.y-.015,z),.0044,'#c9ced1',{seg:12},ALU));}}
/* ---- drop bars ---- */
// the middle line of one side, from the tape near the stem to the plug at the end. fl: how far the drops flare out
export const dropLine=(x,fl,x0=.12,z0=.535)=>[[x0,.904,z0],[lerp(x0,.183,.75),.9037,z0+.0015],[.1905,.9034,.5445],[.2025,.903,.5575],[.2055,.902,.585],[.2065,.9,.615],[.208+fl*.18,.8885,.6425],[.2095+fl*.38,.866,.6555],[.2105+fl*.6,.836,.653],[.211+fl*.8,.806,.632],[.212+fl*.94,.7865,.598],[.212+fl,.777,.545]].map(c=>V(x*c[0],c[1],c[2]));
export function drops(t,x,fl,tape,wing,lo){const {p,pl,ball,rod,mats:{RUB,GLO,ALU,CARB}}=t,b=dropLine(x,fl,wing?.189:.12,wing?.5375:.535);
 // tape: one strip wound round and round, each turn lying over the last
 p.push(pl(b,{ref:V(x,0,.35),w:.0146,f:.0146,n:lo?34:76,s:lo?14:10,wrap:lo?0:24},tape,RUB),ball(.0137,'#1b1d20',b.at(-1),GLO,[1,1,.5]));if(!wing&&!lo)p.push(rod(b[0].clone().add(V(-x*.0045,0,0)),b[0].clone().add(V(x*.004,0,.0001)),.01525,'#0d0e10',{seg:20},GLO));
 // hood: grows out of the bend, dips where the fingers wrap, and rises to a round horn. SCRAM's horn is tall, Shimmyno's is low, Champagnolo's is slim and leans in
 const gs=t.gs,up=gs==='scram'?.013:gs==='champ'?.004:-.003,sl=gs==='champ'?.87:1;
 p.push(pl([V(x*.206,.8925,.588),V(x*.2068,.903,.616),V(x*.2078,.9125,.643),V(x*.2084,.9205+up*.15,.668),V(x*.2084,.932+up*.5,.688),V(x*(gs==='champ'?.2055:.2078),.9475+up*.9,.699),V(x*(gs==='champ'?.203:.2072),.9565+up,.7015)],{ref:V(1,0,0),w:[[0,.0152],[.3,.0164*sl],[.55,.0158*sl],[.8,.0148*sl],[.93,.0115],[1,.0015]],f:[[0,.017],[.3,.0195],[.55,.0198],[.8,.0165],[.93,.0118],[1,.0015]],b:[[0,.0135],[.3,.0188],[.6,.0178],[.85,.0135],[.94,.0102],[1,.0015]],e:2.3,n:26,s:20},'#191b1e',RUB));
 // brake lever: pivots inside the hood, follows the bend of the bar and kicks out at the tip
 p.push(pl([V(x*.2088,.926,.694),V(x*(.2098+fl*.1),.904,.7065),V(x*(.2115+fl*.28),.872,.708),V(x*(.2145+fl*.5),.838,.6975),V(x*(.2185+fl*.68),.807,.681),V(x*(.223+fl*.8),.7865,.6695)],{ref:V(1,0,0),w:[[0,.0075],[.2,.0088],[.55,.0076],[.88,.0096],[1,.004]],f:[[0,.0058],[.3,.0042],[.92,.0036],[1,.0015]],b:[[0,.007],[.3,.004],[.92,.0032],[1,.0015]],e:2.5,n:24,s:14},'#2c3035',[.6,.26]));
 if(!lo)p.push(rod(V(x*.1968,.9235,.683),V(x*.2202,.9235,.683),.0032,'#c9ced1',{seg:12},ALU));}
/* ---- stem ---- */
// S0: where the stem grips the steerer, S1: the middle of the bar, u: the way the steerer leans, H: top of the head tube
export function stem(t,S0,S1,u,H,o={}){const {p,pl,fin,cyl,rod,K,mats:{ALU,BLK,CARB}}=t,c='#17191c',at=(q,k)=>q.clone().addScaledVector(u,k),gap=S0.clone().sub(H).dot(u)-.0205,rw=o.w||.0195,rd=o.d||rw;
 // spacers, a stack of separate rings from the headset cover up
 p.push(pl([at(H,.0015),at(H,.0075)],{w:[[0,rw*1.24],[1,rw*1.05]],f:[[0,rd*1.24],[1,rd*1.05]],e:2.1,n:2,s:24},'#202327',CARB));const n=Math.max(0,Math.round((gap-.008)/.0098));for(let i=0;i<n;i++){const h=(gap-.008)/n;p.push(pl([at(H,.0082+i*h),at(H,.0076+(i+1)*h)],{w:rw*1.02,f:rd*1.02,e:2.1,n:1,s:24},i%2?'#1c1f22':'#24272b',CARB));}
 // clamp on the steerer with its cap, the body, and the plate that holds the bar with four bolts
 p.push(rod(at(S0,-.0198),at(S0,.0185),.0192,c,{seg:26},CARB),rod(at(S0,.0188),at(S0,.0222),.0178,'#24272b',{seg:26},ALU),rod(at(S0,.0222),at(S0,.0236),.0045,'#c9ced1',{seg:12},ALU));
 const d=S1.clone().sub(S0),L=d.length();d.normalize();const n_=V(0,d.z,-d.y),B=(a,b)=>S1.clone().addScaledVector(d,a).addScaledVector(n_,b);
 p.push(pl([S0.clone().addScaledVector(d,.008),S0.clone().lerp(S1,.55),B(-.012,0)],{ref:V(1,0,0),w:[[0,.0165],[.5,.0145],[1,.0205]],f:[[0,.0178],[.55,.0148],[1,.0185]],e:2.8,n:10,s:20},c,CARB),pl([B(-.0135,0),B(-.001,0)],{ref:V(1,0,0),w:.0212,f:.0195,e:3.6,n:1,s:22},c,CARB),pl([B(.0008,0),B(.0085,0),B(.0148,0)],{ref:V(1,0,0),w:[[0,.0212],[.6,.0208],[1,.0185]],f:[[0,.0195],[.6,.019],[1,.0145]],e:3.6,n:4,s:22},'#1c1f22',CARB));
 for(const x of[-1,1])for(const y of[-1,1]){const q=B(.0125,y*.0128).setX(x*.0142);p.push(rod(q,q.clone().addScaledVector(d,.0032),.0032,'#c9ced1',{seg:10},ALU));}
 // the pinch bolts at the back
 for(const k of[-.0105,.0105])p.push(rod(at(S0,k).add(V(-.012,0,-.0185)),at(S0,k).add(V(.012,0,-.0185)),.0052,c,{seg:12},CARB),rod(at(S0,k).add(V(-.0135,0,-.0185)),at(S0,k).add(V(-.012,0,-.0185)),.0035,'#c9ced1',{seg:10},ALU));}
// a lock-on grip: rubber ribs between two collars
export function grip(t,A,B,lo){const {p,pl,rod,mats:{RUB,ALU}}=t,d=B.clone().sub(A).normalize(),k=(q,m)=>q.clone().addScaledVector(d,m);p.push(pl([A,B],{ref:V(0,1,0),w:lo?.0165:u=>.0158+(u*18%1<.5?.0011:0),f:lo?.0165:u=>.0158+(u*18%1<.5?.0011:0),n:lo?1:54,s:lo?14:10},'#141518',RUB));for(const [q,s] of[[A,-1],[B,1]])p.push(rod(k(q,s*-.0005),k(q,s*.0062),.0192,'#c9ced1',{seg:18},ALU));}

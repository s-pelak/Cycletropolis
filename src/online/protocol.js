// What riders in a group ride tell each other, and where that puts them on your road. No page or network code here.
import * as M from '../map.js';import {FRAMES,WHEELS,DEFW} from '../garage.js';import {DEF,OPT} from '../rider.js';import {clamp} from '../util.js';
export const SEND_EVERY=1,STALE=8; // seconds between position messages, and how long until a silent rider fades out
const n1=v=>Math.round(v*10)/10,fin=Number.isFinite;
// position is a place on a road, not a distance along a route, so riders on different routes still meet
export const pack=(me,PH,o)=>({t:Math.round(o.now),wd:M.W,e:me.p.edge.id,d:me.p.d,s:n1(me.p.ls),x:n1(me.lat),v:n1(PH.v),w:Math.round(o.w),c:Math.round(o.cad)});
// messages come from other people's computers: anything odd is dropped, and numbers are held to what a rider can do
export function read(m){if(!m||typeof m!=='object'||![m.t,m.s,m.x,m.v,m.w,m.c].every(fin)||typeof m.e!=='string'||typeof m.wd!=='string'||m.d!==1&&m.d!==-1)return null;return{t:m.t,wd:m.wd,e:m.e.slice(0,40),d:m.d,s:Math.max(0,m.s),x:clamp(m.x,-6,6),v:clamp(m.v,0,30),w:clamp(m.w,0,2500),c:clamp(m.c,0,220)};}
const HEX=/^#[0-9a-f]{6}$/i,HUE=['skin','hair','jersey','accent','shorts','helmet','bike','socks','eyes','trim2'],PAT=[...OPT.pattern,'band','check','chev','cow','cross','dots','split'],one=(v,l,d)=>l.includes(v)?v:d,has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
export function cleanLook(l){l=l&&typeof l==='object'?l:{};const o={};for(const k of HUE)if(HEX.test(l[k]))o[k]=l[k];else if(DEF[k])o[k]=DEF[k];o.style=one(l.style,OPT.style,DEF.style);o.pattern=one(l.pattern,PAT,DEF.pattern);o.build=one(l.build,['slim','mid','strong'],'mid');o.fc=clamp(Math.round(+l.fc)||0,0,7);o.fid=has(FRAMES,l.fid)?l.fid:'spectre';const f=FRAMES[o.fid];o.wid=has(WHEELS,l.wid)?l.wid:DEFW[f.t];o.pt=clamp(Math.round(+l.pt)||0,0,f.paint.length-1);return o;}
// eslint-disable-next-line no-control-regex -- strip control characters from rider names
export const cleanName=n=>String(n??'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,18)||'Rider';
// distance along your path of a place on a road, taking the lap nearest to you. null: that road is not on your path, or they ride it the other way
export function along(path,s0,p){let b=null;for(const g of path.L){if(g.e.id!==p.e||g.d!==p.d)continue;let s=g.s0+Math.min(p.s,g.len);if(path.loop)s+=Math.round((s0-s)/path.total)*path.total;if(b===null||Math.abs(s-s0)<Math.abs(b-s0))b=s;}return b;}
// one step of a rider you only hear from now and then: carry on at their last speed, and ease out the difference
export function glide(s,target,v,dt){const e=target-s;return Math.abs(e)>40?target:s+Math.max(0,v+clamp(e*.9,-4,4))*dt;}

// Models made once and kept. get() hands one over now, making it on the spot if it has to. ask() has a background worker make it, so that
// a new face on the road never holds up a frame. Without workers everything still works, just with the small pauses.
import * as THREE from 'three';import {JOBS} from './geojobs.js';import CODE from 'worker:geoworker';
const made=new Map(),wait=new Map();let pool=null,n=0,stuck=0;
const unpack=q=>{const g=new THREE.BufferGeometry();for(const k in q.a)g.setAttribute(k,new THREE.BufferAttribute(...q.a[k]));if(q.i)g.setIndex(new THREE.BufferAttribute(...q.i));for(const r of q.g)g.addGroup(r.start,r.count,r.materialIndex);return g;};
const start=()=>{pool=[];try{const u=URL.createObjectURL(new Blob([CODE],{type:'text/javascript'})),c=Math.min(4,Math.max(1,(navigator.hardwareConcurrency||2)-1));for(let i=0;i<c;i++){const w=new Worker(u);w.busy=0;w.onmessage=e=>{const [id,l,x]=e.data,k=w.jobs.get(id);w.jobs.delete(id);wait.delete(k);if(l&&!made.has(k)){const r=l.map(unpack);made.set(k,x?r:r[0]);}else if(!l){stuck++;console.warn('background model',k,x);made.has(k)||made.set(k,null);}};w.onerror=()=>{pool=pool.filter(p=>p!==w);for(const k of w.jobs.values())wait.delete(k);};w.jobs=new Map();pool.push(w);}}catch{pool=[];}};
export const has=k=>made.has(k);
export function get(k,job,...args){let r=made.get(k);if(!r&&dry){ask(k,job,...args);return job==='frame'?[new THREE.BufferGeometry(),new THREE.BufferGeometry()]:new THREE.BufferGeometry();}if(!r)made.set(k,r=JOBS[job](...args));return r;}
// run f only to see which models it would need, and have them made in the background. Whatever f builds is thrown away
let dry=0;export const plan=f=>{dry=1;try{f();}finally{dry=0;}};
// true once it is there
export function ask(k,job,...args){if(made.has(k))return true;if(wait.has(k))return false;if(!pool)start();if(!pool.length){get(k,job,...args);return true;}const w=pool.reduce((a,b)=>b.jobs.size<a.jobs.size?b:a);wait.set(k,1);w.jobs.set(++n,k);try{w.postMessage([n,job,args]);}catch{w.jobs.delete(n);wait.delete(k);get(k,job,...args);return true;}return false;}
// while the game is loading it is worth a moment's wait for models that are already on their way
export const settle=async(ms=8000)=>{const t=performance.now();while(wait.size&&performance.now()-t<ms)await new Promise(r=>setTimeout(r,15));};
export const waiting=()=>wait.size;

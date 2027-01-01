/**
 * @param {number} x
 * @param {number} a
 * @param {number} b
 */
export const clamp=(x,a,b)=>x<a?a:x>b?b:x;
/**
 * @param {number} a
 * @param {number} b
 * @param {number} t
 */
export const lerp=(a,b,t)=>a+(b-a)*t;
/**
 * @param {number} a
 * @param {number} b
 * @param {number} x
 */
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const INV32=1/4294967296,INV31=2/4294967296,NORM=[0,2,4/3,8/7,16/15,32/31,64/63];
/** @param {number} seed */
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)*INV32;};}
/**
 * @param {number} x
 * @param {number} y
 */
export function hash2(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)*INV32;}
/**
 * @param {number} x
 * @param {number} y
 */
export function vnoise(x,y){let xi=x|0;if(x<xi)xi--;let yi=y|0;if(y<yi)yi--;let u=x-xi,v=y-yi;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
 const x0=Math.imul(xi,374761393),x1=(x0+374761393)|0,y0=Math.imul(yi,668265263),y1=(y0+668265263)|0;
 let h=(x0+y0)|0;h=Math.imul(h^(h>>>13),1274126177);const a=(h^(h>>>16))>>>0;
 h=(x1+y0)|0;h=Math.imul(h^(h>>>13),1274126177);const b=(h^(h>>>16))>>>0;
 h=(x0+y1)|0;h=Math.imul(h^(h>>>13),1274126177);const c=(h^(h>>>16))>>>0;
 h=(x1+y1)|0;h=Math.imul(h^(h>>>13),1274126177);const d=(h^(h>>>16))>>>0;
 const ab=a+(b-a)*u;return(ab+(c+(d-c)*u-ab)*v)*INV31-1;}
/**
 * @param {number} x
 * @param {number} y
 */
export function fbm(x,y,o=4){let s=0,a=.5;for(let i=0;;){s+=a*vnoise(x,y);if(++i===o)break;a*=.5;const t=x*1.62-y*1.18+17.3;y=x*1.18+y*1.62-9.1;x=t;}return s*(o<7?NORM[o]:1/(1-Math.pow(.5,o)));}
/**
 * @param {number} x
 * @param {number} y
 */
export function ridge(x,y,o=4){let s=0,a=.5;for(let i=0;;){const vn=vnoise(x,y);s+=a*(1-(vn<0?-vn:vn));if(++i===o)break;a*=.5;const t=x*1.62-y*1.18+17.3;y=x*1.18+y*1.62-9.1;x=t;}return s*(o<7?NORM[o]:1/(1-Math.pow(.5,o)));}
/**
 * @param {number} a
 * @param {number} b
 */
export const angDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};

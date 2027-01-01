// Most of the world never moves. three.js works out every object's matrix again on every frame anyway; this skips the ones whose
// position, turn, size and parent are what they were last time. Anything that moves is noticed by itself.
import {Object3D} from 'three';
const P=Object3D.prototype,full=P.updateMatrix,add=P.add;
P.updateMatrix=function(){if(this.pivot)return full.call(this);const p=this.position,q=this.quaternion,s=this.scale,c=this._was,e=this.matrix.elements;
 if(c){if(c[0]===p.x&&c[1]===p.y&&c[2]===p.z&&c[3]===q._x&&c[4]===q._y&&c[5]===q._z&&c[6]===q._w&&c[7]===s.x&&c[8]===s.y&&c[9]===s.z&&this._in===this.parent&&c[10]===e[0]+e[12])return;}
 this._in=this.parent;this.matrix.compose(p,q,s);this.matrixWorldNeedsUpdate=true;const k=e[0]+e[12];
 if(c){c[0]=p.x;c[1]=p.y;c[2]=p.z;c[3]=q._x;c[4]=q._y;c[5]=q._z;c[6]=q._w;c[7]=s.x;c[8]=s.y;c[9]=s.z;c[10]=k;}else this._was=[p.x,p.y,p.z,q._x,q._y,q._z,q._w,s.x,s.y,s.z,k];};
// put back under a parent that moved in the meantime: work it out again; adding to a frozen static subtree unfreezes it until re-baked
P.add=function(...a){if(this._static)this._static=false;for(const o of a)if(o)o._in=undefined;return add.apply(this,a);};
// things that are hidden are left alone until they show again. everything() is for code that wants to measure hidden ones too
let deep=0;export const everything=o=>{deep=1;try{o.updateMatrixWorld(true);}finally{deep=0;}};
P.updateMatrixWorld=function(force){if(this._static&&!force&&!deep)return;
 if(this.matrixAutoUpdate)this.updateMatrix();
 if(this.matrixWorldNeedsUpdate||force){if(this.matrixWorldAutoUpdate===true){if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);}this.matrixWorldNeedsUpdate=false;force=true;}
 const l=this.children;for(let i=0,n=l.length;i<n;i++){const c=l[i];if(c.visible||deep)c.updateMatrixWorld(force);else if(force)c.matrixWorldNeedsUpdate=true;}};

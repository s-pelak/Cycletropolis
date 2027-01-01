// ANT USB2 / USB-m. Channel zero listens for nearby IDs. Only an explicitly
// selected, fixed-ID channel can transmit FE-C commands.
export const types={
  17:['trainer','FE-C trainer',8192,1],
  120:['heart','Heart rate',8070,2],
  11:['power','Power meter',8182,3],
  122:['cadence','Cadence',8102,4],
  121:['cadence','Speed and cadence',8086,4]
};
const le=n=>[n&255,n>>8], word=(b,i)=>b[i]|b[i+1]<<8;
const xor=b=>b.reduce((x,y)=>x^y,0);
export function frame(id,...payload){
  const b=[0xa4,payload.length,id,...payload];
  return Uint8Array.of(...b,xor(b));
}
export class Stream{
  buf=[];
  push(bytes,receive){
    this.buf.push(...bytes);
    while(this.buf.length>=4){
      if(this.buf[0]!==0xa4){this.buf.shift();continue;}
      const n=this.buf[1]+4;
      if(n>this.buf.length)return;
      const b=this.buf.splice(0,n);
      if(!xor(b))receive(b[2],b.slice(3,-1));
    }
  }
}
const limit=(n,max)=>Math.min(max,Math.max(0,Math.round(n)));
export function fec({mode,w,grade=0,crr=.004,cw=.51}){
  const ff=255;
  if(mode==='erg')return [[49,ff,ff,ff,ff,ff,...le(limit(w*4,4000))]];
  return [[50,ff,ff,ff,ff,limit(cw*100,186),127,100],
          [51,ff,ff,ff,ff,...le(limit(20000+grade*10000,40000)),limit(crr*20000,254)]];
}
export function decode(type,b,st={},now=performance.now()){
  const r={};
  if(b.length<8)return r;
  if(type===17&&b[0]===25){
    const w=word(b,5)&4095;
    if(w!==4095)r.power=w;
    if(b[2]!==255)r.cadence=b[2];
  }else if(type===17&&b[0]===16){
    if(word(b,4)!==65535)r.speed=word(b,4)*.0036;
    if((b[7]&3)&&b[6]<255)r.hr=b[6];
  }else if(type===120&&b[7]<255)r.hr=b[7];
  else if(type===11&&b[0]===16){
    if(word(b,6)!==65535)r.power=word(b,6);
    if(b[3]!==255)r.cadence=b[3];
  }else if(type===122||type===121){
    const i=type===121?0:4,n=word(b,i+2),t=word(b,i),dn=(n-st.n)&65535,dt=(t-st.t)&65535;
    if(st.n!==undefined&&dn&&dt&&dn<8){r.cadence=dn*60*1024/dt;st.at=now;}
    else if(now-(st.at??-Infinity)>2600)r.cadence=0;
    Object.assign(st,{n,t});
  }
  return r;
}
export class Ant{
  stream=new Stream();
  line=Promise.resolve();
  channels=new Map();
  found=new Map();
  async open(usb=navigator.usb){
    const filters=[0x1008,0x1009].map(productId=>({vendorId:0x0fcf,productId}));
    const d=this.device=await usb.requestDevice({filters});
    await d.open();
    if(!d.configuration)await d.selectConfiguration(1);
    const iface=d.configuration.interfaces[0];
    await d.claimInterface(iface.interfaceNumber);
    const ep=dir=>iface.alternate.endpoints.find(e=>e.direction===dir);
    this.out=ep('out').endpointNumber;
    this.read(d,ep('in')).catch(e=>{if(this.device===d)this.failure(e);});
    await this.command(0x4a,0);
    // Public ANT+ managed network identifier
    await this.command(0x46,0,0xb9,0xa5,0x21,0xfb,0xbd,0x72,0xc3,0x45);
    await this.command(0x66,0,1);
    await this.command(0x6e,0,0xc0).catch(()=>{}); // optional RSSI
    await this.command(0x42,0,0,0,1);
    await this.command(0x51,0,0,0,0,0);
    await this.configure(0);
  }
  async configure(ch){
    await this.command(0x45,ch,57);
    await this.command(0x44,ch,0);
    await this.command(0x63,ch,255);
    await this.command(0x4b,ch);
  }
  async read(d,ep){
    while(this.device===d){
      const {data,status}=await d.transferIn(ep.endpointNumber,ep.packetSize);
      if(status!=='ok')throw Error('ANT+ USB read failed');
      if(data)this.stream.push(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),(id,b)=>this.receive(id,b));
    }
  }
  command(id,...data){
    const run=()=>new Promise((resolve,reject)=>{
      const finish=err=>{clearTimeout(timer);this.pending=null;err?reject(err):resolve();};
      const timer=setTimeout(()=>finish(Error('ANT+ response timed out')),2200);
      this.pending={id,ch:data[0],finish};
      if(!this.device)return finish(Error('ANT+ closed'));
      this.device.transferOut(this.out,frame(id,...data)).then(r=>{
        if(r.status!=='ok')throw Error('ANT+ USB write failed');
      }).catch(e=>{if(this.pending?.finish===finish)finish(e);});
    });
    const result=this.line.then(run);
    this.line=result.catch(()=>{});
    return result;
  }
  receive(id,b){
    const [ch,msg,code]=b,p=this.pending;
    if(id===0x6f&&p?.id===0x4a)return p.finish();
    if(id===0x40&&p?.ch===ch){
      if(msg===1&&p.id===0x4f&&[5,6].includes(code))return p.finish(code===6?Error('FE-C transmission failed'):null);
      if(msg===1&&p.id===0x4c&&code===7)return p.finish();
      if(msg===p.id&&(code||![0x4f,0x4c].includes(msg)))p.finish(code?Error('ANT+ command '+msg+' failed ('+code+')'):null);
      return;
    }
    if(![0x4e,0x4f].includes(id)||b.length<9)return;
    const ext=b.length>=14&&(b[9]&128),type=ext&&b[12],num=ext&&word(b,10);
    const rssi=(b[9]&64)&&b[14]===0x20&&b.length>=17?b[15]-256:undefined;
    if(!ch){
      if(!num||!types[type])return;
      const key=type+'-'+num+'-'+b[13],old=this.found.get(key);
      this.found.set(key,{key,type,num,tx:b[13],rssi});
      if(!old)this.change();
      return;
    }
    const s=this.channels.get(ch);
    if(!s||ext&&(s.type!==type||s.num!==num||s.tx!==b[13]))return;
    s.rssi=rssi;
    s.last=performance.now();
    s.data(decode(s.type,b.slice(1,9),s),b.slice(1,9));
  }
  async attach(device,data){
    const {type,num,tx}=device,[role,,period,ch]=types[type];
    if(this.channels.has(ch))throw Error('Disconnect the current '+role+' first.');
    const s={...device,data,ch};
    this.channels.set(ch,s);
    await this.command(0x42,ch,0,0);
    await this.command(0x51,ch,...le(num),type,tx);
    await this.command(0x43,ch,...le(period));
    await this.configure(ch);
    return s;
  }
  async detach(s){
    if(this.channels.get(s.ch)!==s)return;
    this.channels.delete(s.ch);
    await this.command(0x4c,s.ch);
    await this.command(0x41,s.ch);
  }
  async control(s,want){
    for(const page of fec(want)){
      if(s.type!==17||this.channels.get(s.ch)!==s||!s.last||performance.now()-s.last>3500)throw Error('No trainer signal');
      await this.command(0x4f,s.ch,...page);
    }
  }
  async close(){
    const d=this.device;
    this.device=null;
    this.pending?.finish(Error('ANT+ closed'));
    this.channels.clear();
    await d?.close().catch(()=>{});
  }
}

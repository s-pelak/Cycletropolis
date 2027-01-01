import {Ant,types} from './ant.js';
import {log} from './trainer.js';

export function equipment({kit,S,local,persist,redraw,error,toast,riding}){
  let radio,busy=false,test,testing=false,testDevice;
  const {trainer,power,heart,cadence,pad}=kit;
  const name=d=>'ANT+ '+types[d.type][1]+' #'+d.num;
  const roles=['trainer','power','heart','cadence'];
  const saved=()=>Object.values(local.antDevices||{}).filter(d=>d&&types[d.type]&&
    Number.isInteger(d.num)&&d.num>0&&d.num<=65535&&Number.isInteger(d.tx)&&d.tx>=0&&d.tx<=255);
  function release(k){
    k.ant=null;k.state='off';k.last=-Infinity;k.bpm=0;
    if(k===trainer){k.resetData();k.canControl=false;k.set('off');}
    else k.emit('state');
  }
  async function close(reason){
    const a=radio;
    if(!a)return;
    radio=null;
    if(!reason&&trainer.ant)await trainer.ant.neutral();
    for(const r of roles)if(kit[r].ant)release(kit[r]);
    await a.close();
    if(reason)error(reason.message+' · Check USB permissions and close other cycling apps.');
    redraw();
  }
  async function pair(d){
    const role=types[d.type][0],k=kit[role],a=radio;
    if(k.state!=='off'||k.ant)throw Error('Disconnect your current '+role+' first.');
    k.bye=true;k.dev=null;k.last=-Infinity;k.cp=null;k.hasCad=false;k.cadence=0;
    if(k===trainer)k.resetData();
    const link=k.ant={
      control(want){
        // A slope is two FE-C pages. Keep a queued flat reset after both.
        const send=()=>a.control(link.channel,want);
        const reply=(link.queue||Promise.resolve()).then(send);
        link.queue=reply.catch(()=>{});
        return reply;
      },
      async neutral(){
        if(!k.canControl)return;
        k.canControl=false;
        if(k.sent||k.busy)await link.control({mode:'sim',grade:0}).catch(e=>log.add('ANT+',e.message));
      },
      async stop(){
        if(k===trainer)await link.neutral();
        if(k.ant!==link)return;
        release(k);
        try{await a.detach(link.channel);}catch(e){await close(e);}
      }
    };
    k.name=name(d);
    link.channel=await a.attach(d,(data,page)=>{
      if(k.ant!==link)return;
      if(k===trainer){
        if(page[0]===1)trainer.spin='Calibration response received. Check the trainer display.';
        if(page[0]===71&&[49,50,51].includes(page[1])&&page[3]<=3){
          link.rejected=page[3]!==0;
          trainer.deaf=link.rejected;
          log.add('ANT+','FE-C page '+page[1]+' status '+page[3]);trainer.emit('ack');
        }
        k.data(data,'ANT+');
      }else if(k===heart){
        if(data.hr){k.bpm=data.hr;k.last=performance.now();}
      }else if(k===power){
        if(data.power!==undefined){k.power=data.power;k.last=performance.now();}
        if(data.cadence!==undefined){k.cadence=data.cadence;k.hasCad=true;}
      }else if(data.cadence!==undefined&&data.cadence<=250){k.cadence=data.cadence;k.last=performance.now();}
      if(k.state!=='on'){
        k.state='on';
        if(k===trainer){k.canControl=true;k.set('on');}
        else k.emit('state');
      }
    });
    (local.antDevices??={})[role]={type:d.type,num:d.num,tx:d.tx};
    persist(local);log.add('ANT+','Tracking '+k.name);
  }
  async function action(value){
    if(busy)return;
    busy=true;error('');
    try{
      if(value==='open'&&!radio){
        const a=radio=new Ant();
        a.change=()=>{if(!busy)redraw();};
        a.failure=e=>close(e);
        await a.open();
        if(radio===a&&S.autoLink!=='ble')for(const d of saved()){
          const k=kit[types[d.type][0]];
          if(k.state==='off'&&!k.ant)await pair(d);
        }
      }else if(value==='close')await close();
      else if(value.startsWith('forget-')){delete local.antDevices[value.slice(7)];persist(local);}
      else if(value.startsWith('stop-'))await kit[value.slice(5)].ant.stop();
      else if(value==='spin'){
        if(riding()||!trainer.canControl||testing)return;
        trainer.spin='Requesting spin-down…';
        if(trainer.ant){
          const c=trainer.ant.channel;
          await radio.command(0x4f,c.ch,1,128,255,255,255,255,255,255);
          trainer.spin='Follow the trainer display for spin-down.';
        }else if(!await trainer.cmd(Uint8Array.of(19,1)))trainer.spin='Spin-down unavailable';
      }else if(value==='test'){
        if(riding()||!trainer.canControl||testing)return;
        testing=true;testDevice=trainer.ant||trainer.dev;
        trainer.control({mode:'sim',grade:.01});
        test=setTimeout(stopTest,4000);
      }else if(value==='flat')stopTest();
      else if(radio?.found.has(value))await pair(radio.found.get(value));
    }catch(e){
      if(value==='open'||radio&&roles.some(r=>kit[r].ant&&!kit[r].ant.channel))await close(e.name==='NotFoundError'?null:e);
      else error(e.message);
    }finally{busy=false;redraw();}
  }
  function stopTest(){
    if(!testing)return;
    testing=false;clearTimeout(test);
    if(testDevice===(trainer.ant||trainer.dev))trainer.flat();
    redraw();
  }
  const btn=(v,t)=>'<button class="btn q sm" data-radio="'+v+'">'+t+'</button>';
  function ui(){
    const rows=roles.map(r=>{
      const k=kit[r],d=saved().find(d=>types[d.type][0]===r);
      if(!d||k.ant&&k.state==='on')return '';
      return '<div class="row">'+name(d)+(k.ant?' · Searching'+btn('stop-'+r,'Disconnect'):btn('forget-'+r,'Forget'))+'</div>';
    }).join('');
    const nearby=radio?[...radio.found.values()].filter(d=>{
      const k=kit[types[d.type][0]];
      return !k.ant&&k.state==='off';
    }).map(d=>btn(d.key,name(d)+(d.rssi!=null?' · '+d.rssi+' dBm':''))).join(''):'';
    return '<div class="sec"><label>ANT+ USB</label>'+
      (navigator.usb?(radio?btn('close','Close ANT+')+'<p class="hint">Scanning nearby. Select your device number.</p><div class="row">'+nearby+'</div>':btn('open','Connect ANT+ stick')+'<p class="hint">Wake the bike and strap. Saved numbers reconnect when you open the stick.</p>'):'<p class="hint">WebUSB unavailable. Use a compatible Chromium browser with USB access.</p>')+
      rows+'</div><div class="sec"><label>Live readings</label><p class="hint" id="readings" aria-live="off"></p>'+
      (!riding()&&trainer.canControl?(testing?btn('flat','Return to flat'):btn('test','Test 1% slope for 4 s')+(trainer.ant||trainer.feat&32768?btn('spin','Request spin-down'):'')):'')+'</div>';
  }
  const low=new WeakSet();
  function live(){
    const el=document.getElementById('readings'),lines=[],now=performance.now();
    for(const r of roles){
      const k=kit[r],c=k.ant?.channel;
      if(c&&k.state==='on'&&now-c.last>6000){
        if(k===trainer){k.canControl=false;k.sent=null;k.set('lost','Waiting for ANT+');}
        else{k.state='lost';k.emit('state');}
        redraw();
      }
      if(k.state!=='on')continue;
      const fresh=now-k.last<(k===heart?6000:3500);
      const vals=r==='heart'?[k.bpm+' bpm']:r==='cadence'?[]:[k.power+' W'];
      if(k.hasCad||k===cadence)vals.push(Math.round(k.cadence)+' rpm');
      if(k===trainer&&k.wheel!=null)vals.push(k.wheel.toFixed(1)+' km/h');
      lines.push(k.name+' · '+(fresh?vals.join(' · '):'Waiting for data')+(c?.rssi!=null?' · '+c.rssi+' dBm':''));
    }
    for(const d of [...roles.map(r=>kit[r].state==='on'&&kit[r].dev),...pad.pads.filter(p=>p.on).map(p=>p.d)]){
      if(!d||d.battery==null)continue;
      const text=(d.name||d.was||'Device')+' · '+d.battery+'% battery';
      lines.push(text);
      if(d.battery<=15&&!low.has(d)){low.add(d);toast(text);}
    }
    if(trainer.spin)lines.push(trainer.spin);
    if(el)el.textContent=lines.join('\n')||'Pedal or wake a sensor to see its readings.';
  }
  return {ui,action,live,stopTest};
}

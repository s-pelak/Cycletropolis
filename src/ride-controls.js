// Menus and the trick park retain their own contextual controls.
export const actions={default:'Standard',up:'Harder / raise target',down:'Easier / lower target',
 left:'Left road or lane',right:'Right road or lane',brake:'Brake while held',cam:'Change camera',
 pause:'Pause or resume',boost:'Arcade sprint',mode:'Trainer mode',bar:'Ride controls',
 opts:'Options',panels:'More numbers',clean:'Hide numbers',wave:'Photo',bail:'Ways out',flip:'Turn around',none:'Disabled'};
const defaults={clickplus:'up',clickminus:'down',rightminus:'down',leftshift:'down',rightshift:'up',
 leftshift2:'up',rightshift2:'down',leftpaddle:'brake',rightpaddle:'brake',leftboost:'cam',rightboost:'boost'};
export const binding=(settings,key)=>settings.zwButtons?.[key]||defaults[key];
export function pressed(pads,settings,action){
 return pads.some(p=>p.on&&Object.keys(p.held).some(k=>p.held[k]&&binding(settings,k)===action));
}
export function buttonsUI(names,S){
 const groups=Object.entries(names).map(([side,buttons])=>{
  const rows=Object.entries(buttons).map(([k,label])=>{
   const key=side+k;
   const options=Object.entries(actions).map(([v,t])=>{
    if(v==='default'&&defaults[key])t+=' · '+actions[defaults[key]];
    return '<option value="'+v+'" '+(S.zwButtons?.[key]===v?'selected':'')+'>'+t+'</option>';
   }).join('');
   return '<label class="fld">'+label+'<select data-zw="'+key+'">'+options+'</select></label>';
  }).join('');
  return '<details><summary>'+side[0].toUpperCase()+side.slice(1)+' buttons</summary>'+rows+'</details>';
 }).join('');
 return '<div class="sec zwmap"><label>Zwift controls</label><p class="hint">Map ride actions here. Menu and trick controls stay available. Press R to resume a paused ride.</p>'+groups+
 '<button class="btn q sm" data-do="zwreset">Restore Zwift defaults</button></div>';
}
export function assistance(S){
 if(S.physics==='arcade')return .5;
 if(S.physics==='hybrid')return Math.min(.5,Math.max(0,Number(S.assist??20)/100||0));
 return 0;
}
export const assistedGrade=(grade,amount)=>grade>0?grade*(1-amount):grade;

// Local setup slots keep rider settings, controller bindings and radio IDs
// together without duplicating progress or exporting Bluetooth permissions.
const profileKeys=['name','kg','ftp','hrM','feel','real','pwr','cadSource','autoLink','gearing','physics','assist','zwButtons','zwBuzz','roll'];
export function snapshot(S,devices,radio){
 const settings={};
 for(const k of profileKeys)if(S[k]!==undefined)settings[k]=S[k];
 return structuredClone({settings,devices,radio});
}
export function restore(S,p){
 for(const k of profileKeys){
  if(Object.hasOwn(p.settings,k))S[k]=p.settings[k];
  else delete S[k];
 }
}
export function profilesUI(slots,esc){
 return '<details class="sec zwmap"><summary>Rider and equipment profiles</summary><p class="hint">Save your current rider, training settings, button layout and paired devices on this computer. Loading reloads the game. Ride history is shared.</p>'+
 [0,1,2].map(i=>{
  const p=slots[i];
  return '<div class="row"><span>'+(i+1)+' · '+(p?esc(p.settings.name)+' · '+esc(p.settings.ftp)+' W':'Empty')+'</span>'+
    (p?'<button class="btn q sm" data-loadslot="'+i+'">Load</button>':'')+
    '<button class="btn q sm" data-saveslot="'+i+'">'+(p?'Replace':'Save')+'</button></div>';
 }).join('')+'</details>';
}

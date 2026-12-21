'use strict';
let pendingPadAssignment=null;
let padDraft=false, padEditIndex=0, padEditorKey='', padPending=-1;
let stopRequested=false,stopStatus='';
const padPalette=[['Coral','#ff7488'],['Amber','#ffc66f'],['Lime','#bfdb73'],['Mint','#68dfbc'],['Cyan','#6fd7ed'],['Blue','#8da7ff'],['Violet','#ba98ff'],['Pink','#ee94d0']];
function suggestedPadColor(values,channels){
  const rgb=[0,0,0];
  for(const [index,component] of ['red','green','blue'].entries())
    for(const channel of channels)if(channel.c.function===component)
      rgb[index]=Math.max(rgb[index],values[channel.channel-1]||0);
  const [r,g,b]=rgb,max=Math.max(...rgb),min=Math.min(...rgb),span=max-min;
  if(!max||span<max/5)return 5;
  const hue=((max===r?(g-b)/span:max===g?2+(b-r)/span:4+(r-g)/span)*60+360)%360;
  const hues=[0,37,105,155,185,225,270,315];
  const distance=h=>Math.min(Math.abs(h-hue),360-Math.abs(h-hue));
  return hues.reduce((best,h,index)=>distance(h)<distance(hues[best])?index:best,0);
}
function assignmentPadColor(kind,target){
  if(kind===3)return 4;
  if(kind===2)return 6;
  if(kind!==1)return 5;
  const scene=studioData.scenes[target];
  if(!scene?.values)return 5;
  const mask=parseSceneMask(scene.maskHex||fullSceneMask);
  return suggestedPadColor(scene.values,availableSceneChannels().filter(row=>row.allowed&&mask.has(row.channel)));
}
const padButtons=[],padEditButtons=[];
const emptyPad=()=>({kind:0,target:0,name:'',color:5});
function effectTargets(type){
  return availableSceneChannels().filter(row=>row.c.function===type);
}
function selectorTargets(target,triggerOffset){
  const fixture=studioData?.fixtures?.[target],channels=fixture&&profiles[fixture.profile]?.channels;
  return (channels||[]).flatMap((channel,offset)=>
    offset!==triggerOffset&&['generic','control'].includes(channel.function)&&
    !FixtureProfiles.position(channel)&&!channels.some(c=>FixtureProfiles.position(c)?.fine===offset+1)
      ?[{offset,name:channel.name,address:fixture.address+offset}]:[]);
}
function padTarget(p){
  if(p?.kind===5){
    const fixture=studioData?.fixtures[p.target];
    return fixture&&profiles[fixture.profile]?.channels[p.fogOffset]?.function==='fog'?fixture:null;
  }
  if(p?.kind===6){
    const fixture=studioData?.fixtures[p.target];
    return fixture&&profiles[fixture.profile]?.channels[p.triggerOffset]?.function==='trigger'&&
      (p.selectorOffset===undefined||selectorTargets(p.target,p.triggerOffset).some(row=>row.offset===p.selectorOffset))?fixture:null;
  }
  return p?.kind===1?studioData?.scenes[p.target]:p?.kind===2?studioData?.shows[p.target]:p?.kind===3?studioData?.movements?.[p.target]:p?.kind===4?studioData?.sequences?.[p.target]:null;
}
function padTitle(p){return p?.kind?p.name||padTarget(p)?.name||'Unavailable':'Empty';}
const fogActivations=new Map();
function sendFog(fog,index){
  if(ws?.readyState!==WebSocket.OPEN)return false;
  ws.send(JSON.stringify({fog,index,revision:studioRevision}));
  return true;
}
function stopFog(index){
  fogActivations.delete(index);
  sendFog('stop',index);
}
function startFog(index){
  if(padButtons[index].b.getAttribute('aria-disabled')==='true'||fogActivations.has(index))return;
  const duration=studioData.pads[index].fogMs;
  if(sendFog('start',index)){
    stopStatus='';
    fogActivations.set(index,{socket:ws,expires:duration?performance.now()+duration+250:Infinity});
  }
}
function releaseFog(){
  for(const index of fogActivations.keys())stopFog(index);
}
function fogRejected(index){
  fogActivations.delete(index);
  toast('Fog pad could not start. Check the patch, blackout and other fog pads.',true);
}
let triggerSelection=null;
function sendTrigger(trigger,selection){
  const {socket,index,token,revision}=selection;
  if(ws!==socket||ws?.readyState!==WebSocket.OPEN)return false;
  if((trigger==='fire'||trigger==='keep')&&ws.bufferedAmount)return false;
  ws.send(JSON.stringify({trigger,index,revision,token}));
  return true;
}
function disarmTrigger(){
  if(!triggerSelection)return;
  sendTrigger('disarm',triggerSelection);
  triggerSelection=null;
  renderPads();
}
function triggerReady(index){
  return workspace==='live'&&online&&!document.hidden&&
    padButtons[index].b.getAttribute('aria-disabled')==='false';
}
function tapTrigger(index){
  if(!triggerReady(index))return;
  const selection=triggerSelection;
  if(selection){
    if(selection.waiting==='fire'||selection.waiting==='run')return;
    if(selection.index===index&&selection.socket===ws&&selection.revision===state.studio.revision&&performance.now()<selection.expires){
      if(selection.waiting||!selection.token)return;
      if(sendTrigger('fire',selection)){
        selection.waiting='fire';
        selection.expires=performance.now()+1000;
        renderPads();
      }
      return;
    }
    disarmTrigger();
  }
  const pad=studioData.pads[index];
  const next={index,socket:ws,revision:studioRevision,token:0,waiting:'arm',
    expires:performance.now()+5000,delay:pad.triggerDelayMs||0};
  if(next.revision!==state.studio.revision||!sendTrigger('arm',next))return;
  triggerSelection=next;
  renderPads();
}
function triggerReply(reply){
  const selection=triggerSelection;
  if(!selection)return;
  const {index,waiting}=selection;
  if(reply.triggerArmed===index&&waiting==='arm'&&triggerReady(index)&&performance.now()<selection.expires){
    selection.waiting='';
    selection.token=reply.token;
  }else if(reply.triggerSent===index&&waiting==='fire'){
    selection.waiting='run';
    selection.expires=performance.now()+selection.delay+500;
  }else if(reply.triggerRejected===index){
    selection.waiting='rejected';
    selection.token=0;
    selection.expires=performance.now()+2000;
  }else return;
  renderPads();
}
function monitorTrigger(){
  const selection=triggerSelection;
  if(!selection)return;
  if(selection.socket!==ws||selection.revision!==state?.studio?.revision||!triggerReady(selection.index)){
    disarmTrigger();return;
  }
  if(performance.now()>=selection.expires){
    if(selection.waiting!=='run'&&selection.waiting!=='rejected')sendTrigger('disarm',selection);
    triggerSelection=null;
  }else if(selection.token)sendTrigger('keep',selection);
  renderPads();
}
setInterval(()=>{
  for(const [index,activation] of fogActivations){
    if(ws!==activation.socket||ws?.readyState!==WebSocket.OPEN){fogActivations.delete(index);continue;}
    if(document.hidden||workspace!=='live'||!online||state.blackout||stopRequested){
      stopFog(index);continue;
    }
    if(performance.now()>=activation.expires){fogActivations.delete(index);continue;}
    if(!ws.bufferedAmount)sendFog('keep',index);
  }
  monitorTrigger();
},250);
function releaseLiveEffects(){releaseFog();disarmTrigger();}
window.addEventListener('blur',releaseLiveEffects);
window.addEventListener('pagehide',releaseLiveEffects);
window.addEventListener('keydown',event=>{if(event.key==='Escape')disarmTrigger();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseLiveEffects();});
function makePad(index,edit){
  const b=document.createElement('button');b.type='button';b.className='launch-pad';
  const top=document.createElement('span');top.className='pad-top';
  const number=document.createElement('span');number.textContent=String(index+1).padStart(2,'0');
  const kind=document.createElement('span');kind.className='pad-kind pad-type';top.append(number,kind);
  const name=document.createElement('strong');name.className='pad-name';
  const status=document.createElement('span');status.className='pad-status';
  b.append(top,name,status);
  b.onclick=()=>{
    if(edit)return selectPad(index);
    if(b.getAttribute('aria-disabled')==='true')return;
    const pad=studioData?.pads[index];
    if(pad?.kind===6){tapTrigger(index);return;}
    if(triggerSelection&&!['fire','run'].includes(triggerSelection.waiting))disarmTrigger();
    if(pad?.kind===5){
      if(pad.fogMs){
        if(fogActivations.has(index)||(state.studio.fogPads&(1<<index)))stopFog(index);
        else startFog(index);
      }
      return;
    }
    if(studioData?.pads[index]?.kind)return triggerPad(index);
    if(selectPad(index))openWorkspace('program','pads');
  };
  if(!edit){
    const hold=()=>studioData?.pads[index]?.kind===5&&!studioData.pads[index].fogMs;
    const release=()=>{if(hold()&&fogActivations.has(index))stopFog(index);};
    b.addEventListener('pointerdown',event=>{
      if(!hold()||event.button!==0||b.getAttribute('aria-disabled')==='true')return;
      b.setPointerCapture(event.pointerId);
      startFog(index);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])b.addEventListener(type,release);
    b.addEventListener('keydown',event=>{
      if(studioData?.pads[index]?.kind===6&&event.repeat&&[' ','Enter'].includes(event.key))event.preventDefault();
      if(!hold()||![' ','Enter'].includes(event.key))return;
      event.preventDefault();
      if(!event.repeat)startFog(index);
    });
    b.addEventListener('keyup',event=>{
      if(hold()&&[' ','Enter'].includes(event.key)){event.preventDefault();release();}
    });
  }
  (edit?$('padEditorGrid'):$('padGrid')).append(b);
  return {b,kind,name,status};
}
for(let i=0;i<16;i++){padButtons.push(makePad(i,false));padEditButtons.push(makePad(i,true));}
padPalette.forEach(([name],i)=>$('padColor').append(new Option(name,i)));
function updatePadTargets(selected){
  const kind=Number($('padKind').value),list=kind===1?studioData?.scenes:kind===2?studioData?.shows:kind===3?studioData?.movements:kind===4?studioData?.sequences:[];
  $('padFogModeRow').hidden=kind!==5;
  $('padFogTimeRow').hidden=kind!==5||$('padFogMode').value!=='timer';
  $('padTargetLabel').textContent=kind===5?'Fixture and fog channel':kind===6?'Fixture and trigger channel':'Scene, chase, movement or show';
  $('padTarget').replaceChildren();
  (list||[]).forEach((item,i)=>{if(item)$('padTarget').append(new Option(`${i+1} · ${item.name}`,i));});
  if(kind===5)for(const row of effectTargets('fog'))$('padTarget').append(new Option(`${row.fixture.name} · ${row.c.name} (DMX ${row.channel})`,`${row.index}:${row.offset}`));
  if(kind===6)for(const row of effectTargets('trigger'))$('padTarget').append(new Option(`${row.fixture.name} · ${row.c.name} (DMX ${row.channel})`,`${row.index}:${row.offset}`));
  if([...$('padTarget').options].some(o=>o.value===String(selected)))$('padTarget').value=selected;
  if(!$('padTarget').options.length)$('padTarget').append(new Option(kind?'No '+(kind===1?'scenes':kind===2?'chases':kind===4?'shows':kind===5?'patched Fog channels':kind===6?'patched Trigger channels':'movements')+' available':'No action',''));
  updateSelectorTargets($('padSelector').value);
}
function updateSelectorVisibility(){
  const visible=$('padKind').value==='6';
  $('padSelectorRow').hidden=!visible;
  $('padSelectorValueRow').hidden=!visible||$('padSelector').value==='';
  $('padTriggerDelayRow').hidden=!visible;
}
function updateSelectorTargets(selected){
  const control=$('padSelector');
  control.replaceChildren(new Option('None',''));
  if($('padKind').value==='6'&&$('padTarget').value!==''){
    const [target,triggerOffset]=$('padTarget').value.split(':').map(Number);
    for(const row of selectorTargets(target,triggerOffset))
      control.append(new Option(`${row.name} (DMX ${row.address})`,row.offset));
  }
  if([...control.options].some(o=>o.value===String(selected)))control.value=selected;
  updateSelectorVisibility();
}
function loadPadFields(){
  const p=studioData?.pads?.[padEditIndex]||emptyPad();
  $('padEditorNumber').textContent='Pad '+String(padEditIndex+1).padStart(2,'0');
  $('padKind').value=p.kind;$('padName').value=p.name;$('padColor').value=p.color;
  $('padFogMode').value=p.fogMs?'timer':'hold';$('padFogTime').value=p.fogMs?p.fogMs/1000:3;
  updatePadTargets(p.kind===5?`${p.target}:${p.fogOffset}`:p.kind===6?`${p.target}:${p.triggerOffset}`:p.target);
  updateSelectorTargets(p.selectorOffset??'');
  $('padSelectorValue').value=p.selectorValue??0;
  $('padTriggerDelay').value=p.triggerDelayMs??0;
  padDraft=false;
}
function selectPad(index){
  if(padDraft&&!confirm('Discard this pad draft?'))return false;
  padEditIndex=index;loadPadFields();if(pendingPadAssignment){const {kind,target}=pendingPadAssignment;pendingPadAssignment=null;preparePadAssignment(kind,target);}renderPads();return true;
}
function markPadDraft(){pendingPadAssignment=null;padDraft=true;renderPads();}
function preparePadAssignment(kind,target){
  $('padKind').value=String(kind);updatePadTargets(target);$('padTarget').value=target;
  $('padColor').value=assignmentPadColor(kind,target);padDraft=true;
}
function assignToPad(kind,target){
  if(!online||studioBusy||sourceBusy||scheduleBusy||!['manual'].includes(state?.mode)||state?.schedule?.armed)return toast('Stop playback and choose Manual before assigning a pad.',true);
  const list=kind===1?studioData?.scenes:kind===2?studioData?.shows:kind===4?studioData?.sequences:studioData?.movements;if(!list?.[target])return toast('Update this item before assigning it to a pad.',true);
  const empty=studioData.pads.findIndex(p=>!p.kind);
  if(padDraft&&!confirm('Discard this pad draft?'))return;padDraft=false;if(empty<0){pendingPadAssignment={kind,target};openWorkspace('program','pads');renderPads();toast('All pads are assigned. Select a pad to replace, then choose Update pad.');return;}pendingPadAssignment=null;openWorkspace('program','pads');selectPad(empty);preparePadAssignment(kind,target);renderPads();toast('Choose Update pad, then Save library');
}
$('assignScene').onclick=()=>assignToPad(1,Number($('sceneSlot').value));$('assignShow').onclick=()=>assignToPad(2,Number($('showSlot').value));
$('padKind').onchange=()=>{updatePadTargets();markPadDraft();};
$('padFogMode').onchange=()=>{$('padFogTimeRow').hidden=$('padFogMode').value!=='timer';markPadDraft();};
for(const id of ['padName','padColor','padFogTime','padSelectorValue','padTriggerDelay'])$(id).addEventListener('input',markPadDraft);
$('padTarget').addEventListener('input',()=>{updateSelectorTargets('');markPadDraft();});
$('padSelector').addEventListener('input',()=>{updateSelectorVisibility();markPadDraft();});
$('discardPad').onclick=()=>{pendingPadAssignment=null;loadPadFields();renderPads();};
$('updatePad').onclick=async()=>{
  const kind=Number($('padKind').value),target=kind?Number($('padTarget').value):0;
  if(kind&&$('padTarget').value==='')return toast(kind===5?'Patch a fixture with a Fog channel first':kind===6?'Patch a fixture with a Trigger channel first':'Create a '+(kind===1?'scene':kind===2?'chase':kind===4?'show':'movement')+' first',true);
  const item={kind,target,name:$('padName').value.trim(),color:Number($('padColor').value)};
  if(kind===5){
    const [fixture,offset]=$('padTarget').value.split(':').map(Number);
    const timed=$('padFogMode').value==='timer',time=$('padFogTime');
    if(timed&&!time.reportValidity())return;
    Object.assign(item,{target:fixture,fogOffset:offset,fogMs:timed?Math.round(time.valueAsNumber*1000):0});
  }
  if(kind===6){
    const [fixture,offset]=$('padTarget').value.split(':').map(Number);
    const delay=$('padTriggerDelay');
    if(!delay.reportValidity())return;
    Object.assign(item,{target:fixture,triggerOffset:offset});
    if(delay.valueAsNumber)item.triggerDelayMs=delay.valueAsNumber;
    if($('padSelector').value!==''){
      const value=$('padSelectorValue');
      if(!value.reportValidity())return;
      Object.assign(item,{selectorOffset:Number($('padSelector').value),selectorValue:value.valueAsNumber});
    }
  }
  if(await studioCommand({action:'pad',index:padEditIndex,item})) {padDraft=false;loadPadFields();renderPads();toast('Pad updated · Save library to keep it after restart');}
};
$('savePads').onclick=saveLibrary;
$('clearPads').onclick=async()=>{
  if(libraryHasDrafts())return toast('Update or discard editor drafts before clearing pads.',true);
  if(!confirm('Clear all 16 pad assignments? Scenes, chases and movements are kept. Use Save library to keep this change after restart.'))return;
  if(await studioCommand({action:'clearPads',confirm:true,revision:state.studio.revision})){pendingPadAssignment=null;padDraft=false;loadPadFields();renderPads();toast('All pads cleared · Save library to keep this change');}
};
async function triggerPad(index,restart=false){
  if(padButtons[index]?.b.getAttribute('aria-disabled')==='true'||padPending!==-1||stopRequested)return;
  // Use server state only. No optimistic active glow or local playback clock.
  const active=activePadLayers().find(l=>l.pad===index);
  stopStatus='';padPending=index;renderPads();
  try{await studioCommand(active&&!restart?{action:'stopLayer',slot:active.slot,instance:active.instance}:{action:'launchPad',index,restart},false);}
  finally{padPending=-1;renderPads();}
}

function activePadLayers(){
  if(Array.isArray(state?.studio?.playbacks))return state.studio.playbacks;
  const st=state?.studio;if(!st||st.activePad<0)return [];
  return [{slot:0,instance:0,pad:st.activePad,kind:state.mode==='show'?'chase':'scene',target:state.mode==='show'?st.show:studioData?.pads?.[st.activePad]?.target,channels:512,running:st.running,paused:st.paused,finished:st.finished,step:st.step,speed:st.speed}];
}
function layerActivity(l){return l.kind==='scene'?'APPLIED':l.finished?'HOLDING':l.paused?'PAUSED':'PLAYING';}
function layerName(l){return l.kind==='color'?'Colors':l.pad>=0?padTitle(studioData?.pads?.[l.pad]):(l.kind==='scene'?studioData?.scenes[l.target]?.name:l.kind==='movement'?studioData?.movements?.[l.target]?.name:l.kind==='sequence'?studioData?.sequences?.[l.target]?.name:studioData?.shows[l.target]?.name)||'Playback';}
$('padPause').onclick=()=>{const running=activePadLayers().filter(l=>l.kind!=='scene'&&l.running);void studioCommand({action:running.every(l=>l.paused)?'resume':'pause'},false);};
$('padRestart').onclick=()=>Array.isArray(state?.studio?.playbacks)?studioCommand({action:'restartAll'},false):triggerPad(state.studio.activePad,true);
function canStopPads(){
  return online&&['manual','show'].includes(state?.mode)&&!state.schedule?.armed&&!state.schedule?.active&&!state.failed;
}
$('padStop').onclick=async()=>{
  if(stopRequested||!canStopPads())return;
  releaseLiveEffects();
  stopRequested=true;stopStatus='Stop queued';renderPads();
  try{
    const deadline=performance.now()+5000;
    while(canStopPads()&&(studioBusy||sourceBusy||scheduleBusy||sending||pending.size||padPending!==-1)&&performance.now()<deadline){
      await new Promise(resolve=>setTimeout(resolve,40));
    }
    if(!canStopPads()||studioBusy||sourceBusy||scheduleBusy||sending||pending.size||padPending!==-1){
      stopStatus='Stop not sent · retry';toast(stopStatus,true);return;
    }
    stopStatus='Stopping…';renderPads();
    stopStatus=await studioCommand({action:'stopOutput'},false)?'Output stopped':'Stop unconfirmed · check output';
  }finally{stopRequested=false;renderPads();}
};
function renderPads(){
  const s=state,st=s?.studio,pads=studioData?.pads||[],connected=online&&!!s;
  const busy=!connected||studioBusy||sourceBusy||scheduleBusy||blackoutBusy||sending||pending.size>0||padPending!==-1||stopRequested;
  const canPlay=!!s&&['manual','show'].includes(s.mode)&&!s.schedule?.armed&&!s.schedule?.active&&!s.failed;
  const activeFog=connected?(st?.fogPads||0):0;
  const locked=!connected||studioBusy||sourceBusy||scheduleBusy||['show','scheduled'].includes(s?.mode)||!!s?.schedule?.armed||!!activeFog;
  const key=JSON.stringify([pads,studioData?.scenes,studioData?.shows,studioData?.movements,studioData?.sequences,studioData?.fixtures,profiles]);
  if(key!==padEditorKey){padEditorKey=key;if(!padDraft)loadPadFields();else updatePadTargets($('padTarget').value);}
  const layers=connected?activePadLayers():[],running=layers.filter(l=>l.kind!=='scene'&&l.running),pulsing=running.some(l=>!l.paused);
  for(let i=0;i<16;i++){
    const pad=pads[i]||emptyPad(),target=padTarget(pad),assigned=!!pad.kind,ready=assigned&&!!target&&target.channels!==0,layer=layers.find(l=>l.pad===i);
    const fog=pad.kind===5,trigger=pad.kind===6,hold=fog&&!pad.fogMs,fogOn=!!(activeFog&(1<<i));
    const triggerHere=trigger&&triggerSelection?.index===i?triggerSelection:null;
    const remaining=triggerHere?Math.max(0,Math.ceil((triggerHere.expires-performance.now())/1000)):0;
    const armed=!!(triggerHere?.token&&!triggerHere.waiting&&remaining);
    const triggerStatus=armed?`Armed · ${remaining} s`:triggerHere?.waiting==='arm'?'Arming…':
      ['fire','run'].includes(triggerHere?.waiting)?'Running…':triggerHere?.waiting==='rejected'?'Rejected':
      st?.triggerArmedPad===i&&!triggerHere?'Armed elsewhere':'Tap to arm';
    for(const [edit,view] of [[false,padButtons[i]],[true,padEditButtons[i]]]){
      view.b.style.setProperty('--pad-color',padPalette[pad.color]?.[1]||padPalette[5][1]);view.kind.textContent=pad.kind===1?'SCENE':pad.kind===2?'CHASE':pad.kind===3?'MOVEMENT':pad.kind===4?'SHOW':fog?(hold?'FOG · HOLD':'FOG · TIMER'):trigger?'TRIGGER':'—';view.name.textContent=padTitle(pad);view.name.title=padTitle(pad);
      const on=!edit&&(!!layer||fogOn),pulse=!!layer&&on&&layer.kind!=='scene'&&layer.running&&!layer.paused;
      const replaced=!edit&&!on&&connected&&!!(st?.replacedPads&(1<<i));view.b.dataset.paused=String(on&&!!layer.paused);view.b.dataset.replaced=String(replaced);
      view.b.classList.toggle('is-empty',!assigned);view.b.classList.toggle('is-active',on);view.b.classList.toggle('is-pulsing',pulse);view.b.classList.toggle('is-selected',edit&&i===padEditIndex);
      view.b.classList.toggle('fog-hold',!edit&&hold);
      view.b.classList.toggle('trigger-pad',!edit&&trigger);
      view.b.classList.toggle('trigger-armed',!edit&&armed);
      const blocked=busy||!canPlay||!ready||(layers.some(l=>l.kind==='sequence')&&!on&&pad.kind!==4)||
        ((fog||trigger)&&(s?.blackout||s?.simulation||ws?.readyState!==WebSocket.OPEN))||
        (trigger&&!Number.isInteger(st?.triggerArmedPad));
      view.b.setAttribute('aria-pressed',String(edit?i===padEditIndex:on||armed));
      if(edit)view.b.disabled=studioBusy;
      else view.b.setAttribute('aria-disabled',String(assigned?blocked:busy));
      view.status.textContent=edit
        ?i===padEditIndex?'EDITING':ready?view.kind.textContent+' '+(pad.target+1):assigned?'UNAVAILABLE':'UNASSIGNED'
        :padPending===i?'Pending…':!connected?'Offline':replaced?'Replaced':on?(fogOn?'FOG ON':layerActivity(layer)):!assigned?'Empty':blocked?'Unavailable':fog?(hold?'Hold to spray':`${pad.fogMs/1000} s`):trigger?triggerStatus:'Ready';
      view.b.setAttribute('aria-label',(edit?'Edit pad ':'Pad ')+(i+1)+': '+padTitle(pad)+'. '+(assigned?view.kind.textContent+'. ':'')+view.status.textContent+(edit||blocked?'':hold?'. Hold to spray, release to stop.':trigger?(armed?'. Tap again to trigger.':''):on?'. Press to turn off.':'. Press to turn on.'));
      if(!edit&&!assigned){
        view.name.textContent='+ Assign effect';view.name.title='';
        view.b.removeAttribute('aria-pressed');
        view.b.setAttribute('aria-label','Assign effect to pad '+(i+1));
      }
    }
  }
  $('assignScene').disabled=locked||s?.mode!=='manual'||sceneNameDirty||(typeof sceneSelectionDirty!=='undefined'&&sceneSelectionDirty)||!studioData?.scenes?.[Number($('sceneSlot').value)];$('assignShow').disabled=locked||s?.mode!=='manual'||draftDirty||!studioData?.shows?.[Number($('showSlot').value)];
  $('padCapacity').textContent=pads.length?pads.filter(p=>p.kind).length+' / '+pads.length+' used':'';
  $('padEmptyNotice').hidden=pads.some(p=>p.kind);
  const replacedNames=pads.flatMap((pad,index)=>st?.replacedPads&(1<<index)?[padTitle(pad)]:[]);
  const playingNames=[...layers.map(layerName),...pads.flatMap((pad,i)=>activeFog&(1<<i)?[padTitle(pad)]:[])];
  const playbackNotice=stopStatus&&(!playingNames.length||stopStatus!=='Output stopped')?stopStatus:
    replacedNames.length?'Overlap replaced '+replacedNames.join(', '):playingNames.join(' · ')||'Ready';
  const notice=!connected?'Offline · waiting for controller':s.failed?'DMX driver error':[
    s.blackout?'Blackout · light suppressed':'',
    canPlay?playbackNotice:'Take manual control to use pads'
  ].filter(Boolean).join(' · ');
  const status=$('padSourceNotice');
  if(status.textContent!==notice){status.textContent=notice;status.title=notice;}
  $('padNowTitle').textContent=!connected?'Disconnected':playingNames.length===1?playingNames[0]:playingNames.length?activePlaybackLabel(playingNames.length):canPlay?'Ready':'External control';
  $('padNowDetail').textContent=!connected?'Waiting for the controller':layers.length?(layers.some(l=>l.kind==='sequence')?'Show owns all output · tap its pad to stop':'Tap a lit pad to turn it off · other pads keep playing')+(s.blackout?' · BLACKOUT ACTIVE':''):canPlay?'Tap a pad on or off · up to 4 can play together':'Pads do not change the control source automatically';
  $('padActivity').classList.toggle('is-pulsing',pulsing);$('padActivity').classList.toggle('is-active',playingNames.length>0);
  $('padPause').disabled=busy||!running.length;$('padPause').textContent=running.length&&running.every(l=>l.paused)?'Resume all':'Pause all';$('padRestart').textContent='Restart all';$('padRestart').disabled=busy||!canPlay||!layers.length;$('padStop').disabled=!canStopPads();$('padStop').setAttribute('aria-disabled',String(!canStopPads()||stopRequested));
  $('clearPads').disabled=locked||busy||layers.length>0||sceneNameDirty||padDraft||draftDirty||presetDraft||(typeof movementDirty!=='undefined'&&movementDirty)||(typeof sceneSelectionDirty!=='undefined'&&sceneSelectionDirty)||!pads.some(p=>p.kind);
  $('padLibraryState').textContent=libraryStatusText(!!st?.dirty);$('savePads').disabled=busy||padDraft||draftDirty||presetDraft||(typeof movementDirty!=='undefined'&&movementDirty)||(typeof sceneSelectionDirty!=='undefined'&&sceneSelectionDirty)||!st?.dirty;$('savePads').textContent=st?.dirty?'Save library *':'Library saved';
  $('padDraftStatus').textContent=pendingPadAssignment?'Choose a pad to replace. Nothing changes until Update pad.':padDraft?'Draft not applied · Update pad or Discard draft':locked?'Stop playback and disarm the schedule before editing pads.':'Assignment changes do not start playback.';
  for(const id of ['padKind','padName','padColor','padFogMode','padFogTime','padSelector','padSelectorValue','padTriggerDelay'])$(id).disabled=locked;$('padTarget').disabled=locked||$('padKind').value==='0';$('updatePad').disabled=locked||!padDraft||($('padKind').value!=='0'&&$('padTarget').value==='');$('updatePad').textContent=padDraft?'Update pad *':'Update pad';$('discardPad').disabled=(!padDraft&&!pendingPadAssignment)||studioBusy;librarySaveState();
}
loadPadFields();renderPads();

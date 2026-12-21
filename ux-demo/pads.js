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
function padTarget(p){return p?.kind===1?studioData?.scenes[p.target]:p?.kind===2?studioData?.shows[p.target]:p?.kind===3?studioData?.movements?.[p.target]:p?.kind===4?studioData?.sequences?.[p.target]:null;}
function padTitle(p){return p?.kind?p.name||padTarget(p)?.name||'Unavailable':'Empty';}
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
    if(studioData?.pads[index]?.kind)return triggerPad(index);
    if(selectPad(index))openWorkspace('program','pads');
  };
  (edit?$('padEditorGrid'):$('padGrid')).append(b);
  return {b,kind,name,status};
}
for(let i=0;i<16;i++){padButtons.push(makePad(i,false));padEditButtons.push(makePad(i,true));}
padPalette.forEach(([name],i)=>$('padColor').append(new Option(name,i)));
function updatePadTargets(selected){
  const kind=Number($('padKind').value),list=kind===1?studioData?.scenes:kind===2?studioData?.shows:kind===3?studioData?.movements:kind===4?studioData?.sequences:[];
  $('padTarget').replaceChildren();
  (list||[]).forEach((item,i)=>{if(item)$('padTarget').append(new Option(`${i+1} · ${item.name}`,i));});
  if([...$('padTarget').options].some(o=>o.value===String(selected)))$('padTarget').value=selected;
  if(!$('padTarget').options.length)$('padTarget').append(new Option(kind?'No '+(kind===1?'scenes':kind===2?'chases':kind===4?'shows':'movements')+' available':'No action',''));
}
function loadPadFields(){
  const p=studioData?.pads?.[padEditIndex]||emptyPad();
  $('padEditorNumber').textContent='Pad '+String(padEditIndex+1).padStart(2,'0');
  $('padKind').value=p.kind;$('padName').value=p.name;$('padColor').value=p.color;updatePadTargets(p.target);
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
for(const id of ['padName','padTarget','padColor'])$(id).addEventListener('input',markPadDraft);
$('discardPad').onclick=()=>{pendingPadAssignment=null;loadPadFields();renderPads();};
$('updatePad').onclick=async()=>{
  const kind=Number($('padKind').value),target=kind?Number($('padTarget').value):0;
  if(kind&&$('padTarget').value==='')return toast('Create a '+(kind===1?'scene':kind===2?'chase':kind===4?'show':'movement')+' first',true);
  const item={kind,target,name:$('padName').value.trim(),color:Number($('padColor').value)};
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
  const locked=!connected||studioBusy||sourceBusy||scheduleBusy||['show','scheduled'].includes(s?.mode)||!!s?.schedule?.armed;
  const key=JSON.stringify([pads,studioData?.scenes,studioData?.shows,studioData?.movements,studioData?.sequences]);
  if(key!==padEditorKey){padEditorKey=key;if(!padDraft)loadPadFields();else updatePadTargets($('padTarget').value);}
  const layers=connected?activePadLayers():[],running=layers.filter(l=>l.kind!=='scene'&&l.running),pulsing=running.some(l=>!l.paused);
  for(let i=0;i<16;i++){
    const pad=pads[i]||emptyPad(),target=padTarget(pad),assigned=!!pad.kind,ready=assigned&&!!target&&target.channels!==0,layer=layers.find(l=>l.pad===i);
    for(const [edit,view] of [[false,padButtons[i]],[true,padEditButtons[i]]]){
      view.b.style.setProperty('--pad-color',padPalette[pad.color]?.[1]||padPalette[5][1]);view.kind.textContent=pad.kind===1?'SCENE':pad.kind===2?'CHASE':pad.kind===3?'MOVEMENT':pad.kind===4?'SHOW':'—';view.name.textContent=padTitle(pad);view.name.title=padTitle(pad);
      const on=!edit&&!!layer,pulse=on&&layer.kind!=='scene'&&layer.running&&!layer.paused;
      const replaced=!edit&&!on&&connected&&!!(st?.replacedPads&(1<<i));view.b.dataset.paused=String(on&&!!layer.paused);view.b.dataset.replaced=String(replaced);
      view.b.classList.toggle('is-empty',!assigned);view.b.classList.toggle('is-active',on);view.b.classList.toggle('is-pulsing',pulse);view.b.classList.toggle('is-selected',edit&&i===padEditIndex);
      const blocked=busy||!canPlay||!ready||(layers.some(l=>l.kind==='sequence')&&!on&&pad.kind!==4);
      view.b.setAttribute('aria-pressed',String(edit?i===padEditIndex:on));
      if(edit)view.b.disabled=studioBusy;
      else view.b.setAttribute('aria-disabled',String(assigned?blocked:busy));
      view.status.textContent=edit
        ?i===padEditIndex?'EDITING':ready?view.kind.textContent+' '+(pad.target+1):assigned?'UNAVAILABLE':'UNASSIGNED'
        :padPending===i?'Pending…':!connected?'Offline':replaced?'Replaced':on?layerActivity(layer):!assigned?'Empty':blocked?'Unavailable':'Ready';
      view.b.setAttribute('aria-label',(edit?'Edit pad ':'Pad ')+(i+1)+': '+padTitle(pad)+'. '+(assigned?view.kind.textContent+'. ':'')+view.status.textContent+(edit||blocked?'':on?'. Press to turn off.':'. Press to turn on.'));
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
  const playbackNotice=stopStatus&&(!layers.length||stopStatus!=='Output stopped')?stopStatus:
    replacedNames.length?'Overlap replaced '+replacedNames.join(', '):layers.map(layerName).join(' · ')||'Ready';
  const notice=!connected?'Offline · waiting for controller':s.failed?'DMX driver error':[
    s.blackout?'Blackout · light suppressed':'',
    canPlay?playbackNotice:'Take manual control to use pads'
  ].filter(Boolean).join(' · ');
  const status=$('padSourceNotice');
  if(status.textContent!==notice){status.textContent=notice;status.title=notice;}
  $('padNowTitle').textContent=!connected?'Disconnected':layers.length===1?layerName(layers[0]):layers.length?activePlaybackLabel(layers.length):canPlay?'Ready':'External control';
  $('padNowDetail').textContent=!connected?'Waiting for the controller':layers.length?(layers.some(l=>l.kind==='sequence')?'Show owns all output · tap its pad to stop':'Tap a lit pad to turn it off · other pads keep playing')+(s.blackout?' · BLACKOUT ACTIVE':''):canPlay?'Tap a pad on or off · up to 4 can play together':'Pads do not change the control source automatically';
  $('padActivity').classList.toggle('is-pulsing',pulsing);$('padActivity').classList.toggle('is-active',layers.length>0);
  $('padPause').disabled=busy||!running.length;$('padPause').textContent=running.length&&running.every(l=>l.paused)?'Resume all':'Pause all';$('padRestart').textContent='Restart all';$('padRestart').disabled=busy||!canPlay||!layers.length;$('padStop').disabled=!canStopPads();$('padStop').setAttribute('aria-disabled',String(!canStopPads()||stopRequested));
  $('clearPads').disabled=locked||busy||layers.length>0||sceneNameDirty||padDraft||draftDirty||presetDraft||(typeof movementDirty!=='undefined'&&movementDirty)||(typeof sceneSelectionDirty!=='undefined'&&sceneSelectionDirty)||!pads.some(p=>p.kind);
  $('padLibraryState').textContent=libraryStatusText(!!st?.dirty);$('savePads').disabled=busy||padDraft||draftDirty||presetDraft||(typeof movementDirty!=='undefined'&&movementDirty)||(typeof sceneSelectionDirty!=='undefined'&&sceneSelectionDirty)||!st?.dirty;$('savePads').textContent=st?.dirty?'Save library *':'Library saved';
  $('padDraftStatus').textContent=pendingPadAssignment?'Choose a pad to replace. Nothing changes until Update pad.':padDraft?'Draft not applied · Update pad or Discard draft':locked?'Stop playback and disarm the schedule before editing pads.':'Assignment changes do not start playback.';
  for(const id of ['padKind','padName','padColor'])$(id).disabled=locked;$('padTarget').disabled=locked||$('padKind').value==='0';$('updatePad').disabled=locked||!padDraft||($('padKind').value!=='0'&&$('padTarget').value==='');$('updatePad').textContent=padDraft?'Update pad *':'Update pad';$('discardPad').disabled=(!padDraft&&!pendingPadAssignment)||studioBusy;librarySaveState();
}
loadPadFields();renderPads();

'use strict';
let studioData=null, profiles=[], studioRevision=-1, studioLoading=false, studioBusy=false, draftSteps=[], draftDirty=false;
let ayraModeDraft=false, showDraftIndex=0;
let presetDraft=false;
let sceneNameDirty=false,sceneEditIndex=0;
let studioRetryAt=0,librarySaving=false,librarySaveError='';
function playbackDescription(s=state){const kinds=[...new Set((s?.studio.playbacks||[]).map(l=>({scene:'Scene',chase:'Chase',movement:'Movement',sequence:'Show',color:'Colors'}[l.kind]||'Playback')))];return kinds.length?'Live playback · '+kinds.join(' + '):'Chase playback';}
function libraryDraftNames(){
  return [
    ['Scenes',sceneNameDirty||(typeof sceneSelectionDirty!=='undefined'&&sceneSelectionDirty)],['Scene capture',typeof captureEdited!=='undefined'&&captureEdited],
    ['Chases',draftDirty],['Shows',typeof sequenceDirty!=='undefined'&&sequenceDirty],
    ['Movement',typeof movementDirty!=='undefined'&&movementDirty],
    ['Pads',(typeof pendingPadAssignment!=='undefined'&&!!pendingPadAssignment)||(typeof padDraft!=='undefined'&&padDraft)],
    ['Color presets',presetDraft],
    ['Setup → Fixtures',typeof setupViews!=='undefined'&&typeof setupViews.get==='function'&&!!setupViews.get('fixtures')?.context?.hasLocalDrafts?.()]
  ].filter(([,dirty])=>dirty).map(([name])=>name);
}
function libraryHasDrafts(){return libraryDraftNames().length>0;}
function libraryStatusText(dirty){const drafts=libraryDraftNames(),saved=state?.simulation?'Saved in this tab only.':'Saved.';return librarySaving?'Saving…':drafts.length?'Editing · '+drafts.join(', ')+'.'+(dirty?' Applied changes are unsaved.':''):(dirty?'Unsaved changes.':saved);}
function librarySaveLabel(){return librarySaving?'Saving…':state?.simulation?'Save demo changes':'Save library';}
function librarySaveState(){
  if(!state?.studio)return;const dirty=state.studio.dirty,label=librarySaveLabel(dirty),status=libraryStatusText(dirty);
  if(typeof workspace!=='undefined'&&workspace==='program'){ $('setupSaveLibrary').disabled=!online||studioBusy||sending||pending.size>0||!dirty;$('setupSaveLibrary').textContent=label;$('setupLibraryState').textContent=status;}
  for(const id of ['saveStudio','savePresets','savePads','saveMovements','saveShowLibrary'])if($(id)){ $(id).disabled=!online||studioBusy||sending||pending.size>0||!dirty;$(id).textContent=label;}
  for(const id of ['libraryState','padLibraryState','movementLibraryState'])if($(id))$(id).textContent=status;
  renderBulkLibraries();
}
async function saveLibrary(){if(await studioCommand({action:'save'},false))toast(libraryStatusText(false));}
function studioSlot(id,count) { for (let i=0;i<count;i++) $(id).append(new Option(`Slot ${i+1} · empty`,i)); }
studioSlot('sceneSlot',32); studioSlot('showSlot',8);
studioSlot('presetSlot',8);
function presetFields() {
  const p=studioData?.presets[Number($('presetSlot').value)];$('presetName').value=p?.name||'';
  ['R','G','B','W'].forEach((key,i)=>$('preset'+key).value=p?.values[i]??0);librarySaveState();
}
async function refreshStudio() {
  if (studioLoading || Date.now()<studioRetryAt) return;
  studioLoading=true;
  const revision=state?.studio?.revision??-1;
  try {
    const next=await get('/api/studio');
    if(!next || !['fixtures','scenes','shows','sequences','movements','pads','presets'].every(key=>Array.isArray(next[key])))throw Error('Library is not ready yet. Retrying…');
    const nextProfiles=await get('/api/profiles');
    if(!Array.isArray(nextProfiles)||nextProfiles.some(p=>p!==null&&(!p||!Array.isArray(p.channels))))throw Error('Fixture profiles are not ready yet. Retrying…');
    // Publish the catalog and its profiles together. Rendering must never see
    // half a refresh when the second request times out or memory is exhausted.
    studioData=next;profiles=nextProfiles;studioRetryAt=0;
    studioRevision=revision; renderStudio();if(typeof renderScheduleState==='function')renderScheduleState();return true;
  } catch(error) { studioRetryAt=Date.now()+2000;toast(error.message,true);return false; }
  finally { studioLoading=false;if(typeof renderSceneChannels==='function')renderSceneChannels(); }
}
async function studioCommand(command,refresh=true,onError) {
  if (!online || studioBusy || sending || pending.size || typeof stopRequested!=='undefined'&&stopRequested&&command.action!=='stopOutput') { toast('Wait until the controller is connected and ready',true); return false; }
  studioBusy=true;librarySaving=command.action==='save';if(librarySaving)librarySaveError='';if(typeof renderPads==='function')renderPads();if(typeof renderTaskUX==='function')renderTaskUX();renderBulkLibraries();
  const liveAction=['launchPad','stopLayer','stopOutput'].includes(command.action);
  const abort=new AbortController();
  const timeout=liveAction?setTimeout(()=>abort.abort(),5000):null;
  let confirmed=false;
  try {
    const headers={'Content-Type':'application/json','X-CSRF-Token':csrf};
    if(liveAction)headers['X-Studio-State']='1';
    const response=await fetch('/api/studio',{method:'POST',credentials:'same-origin',headers,body:JSON.stringify(command),signal:abort.signal});
    if (response.status===401) throw new Error('Session expired; refresh the page.');
    const result=await response.json(); if (!response.ok) throw new Error(result.message||'Command rejected');
    confirmed=true;
    apply(liveAction&&result.studio?result:await get('/api/state'));
    if(refresh&&!await refreshStudio())throw Error('Change accepted, but the library could not be verified. Reconnect and check before retrying.');
    return true;
  } catch(error) {
    let message=error.message;
    if(liveAction&&(confirmed||error instanceof TypeError||error instanceof SyntaxError||error.name==='AbortError')){
      message='Output change unconfirmed. Check Live before pressing again.';
    }
    if(librarySaving)librarySaveError=message;
    onError?.(message);toast(message,true);return false;
  }
  finally { clearTimeout(timeout);studioBusy=false;librarySaving=false;renderStudioState(); }
}
function slots(id,list) { [...$(id).options].forEach((o,i)=>o.textContent=`Slot ${i+1} · ${list[i]?.name||'empty'}`); }
const bulkLibraries=[
  {editor:'scenesEditor',key:'scenes',label:'scenes',kind:1},
  {editor:'chasesEditor',key:'shows',label:'chases',kind:2},
  {editor:'sequencesPanel',key:'sequences',label:'shows',kind:4}
];
for(const bulk of bulkLibraries){
  bulk.selected=new Set();bulk.revision=-1;bulk.visible=[];
  bulk.toolbar=document.createElement('div');bulk.toolbar.className='bulk-library';bulk.toolbar.id='bulk-'+bulk.key;
  const actions=document.createElement('div');actions.className='studio-actions';
  const button=(text,action)=>{const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=text;b.onclick=action;actions.append(b);return b;};
  bulk.all=button('Select all',()=>{for(const i of bulk.visible)bulk.selected.add(i);renderBulkLibraries();});
  bulk.clear=button('Clear selection',()=>{bulk.selected.clear();renderBulkLibraries();});
  bulk.copy=button('Duplicate selected',async()=>{
    if(bulk.copy.disabled)return;
    if(await studioCommand({action:'duplicateSelected',kind:bulk.kind,indices:[...bulk.selected].sort((a,b)=>a-b),revision:bulk.revision,confirm:true})){
      bulk.selected.clear();renderBulkLibraries();toast('Selected '+bulk.label+' duplicated into empty slots. Save library to keep this after restart.');
    }
  });
  bulk.remove=button('Delete selected',async()=>{
    const indices=[...bulk.selected].sort((a,b)=>a-b),revision=bulk.revision;
    if(bulk.remove.disabled||!indices.length)return;
    const names=indices.map(i=>'• '+studioData[bulk.key][i].name).join('\n');
    if(!confirm('Delete '+indices.length+' selected '+bulk.label+'?\n\n'+names+'\n\nTheir pad assignments will also be cleared. If an item is still in use, nothing is deleted. Use Save library to keep this after restart.'))return;
    if(await studioCommand({action:'deleteSelected',kind:bulk.kind,indices,revision,confirm:true})){
      bulk.selected.clear();renderBulkLibraries();toast('Selected '+bulk.label+' deleted. Save library to keep this after restart.');
    }
  });
  bulk.status=document.createElement('p');bulk.status.className='muted';bulk.status.setAttribute('role','status');
  bulk.remove.className='danger';
  bulk.toolbar.append(actions,bulk.status);
}
function renderBulkLibraries(){
  if(!studioData)return;
  const locked=!online||studioBusy||studioLoading||studioRevision!==state.studio?.revision||sending||pending.size>0||state.mode!=='manual'||state.schedule?.armed||state.schedule?.active||state.studio?.playbacks?.length>0||libraryHasDrafts();
  for(const bulk of bulkLibraries){
    if(!bulk.list)continue;
    const items=studioData[bulk.key]||[];
    // A changed library invalidates checked slot numbers (including other tabs).
    if(bulk.revision!==studioRevision){bulk.selected.clear();bulk.revision=studioRevision;}
    for(const input of bulk.list.querySelectorAll('input')){input.checked=bulk.selected.has(Number(input.value));input.disabled=!!locked;}
    bulk.all.disabled=!!locked||!bulk.visible.length;bulk.clear.disabled=!!locked||!bulk.selected.size;bulk.remove.disabled=!!locked||!bulk.selected.size;
    bulk.copy.disabled=!!locked||!bulk.selected.size;
    bulk.remove.textContent='Delete selected'+(bulk.selected.size?' ('+bulk.selected.size+')':'');
    bulk.copy.textContent='Duplicate selected'+(bulk.selected.size?' ('+bulk.selected.size+')':'');
    const hidden=[...bulk.selected].filter(i=>!bulk.visible.includes(i)).length;
    bulk.status.textContent=locked?'Stop playback, disarm the schedule and update or discard drafts before changing selected items.':!items.some(Boolean)?'No '+bulk.label+' saved.':bulk.selected.size+' selected'+(hidden?' ('+hidden+' outside this filter)':'')+' · Save library keeps changes after restart.';
  }
}
function renderStudio() {
  if (!studioData) return;
  slots('sceneSlot',studioData.scenes); slots('showSlot',studioData.shows);
  slots('presetSlot',studioData.presets);renderColorPresets(studioData.presets);if(!presetDraft)presetFields();
  if (typeof refreshLiveFixtures==='function') refreshLiveFixtures();
  if(typeof renderSequences==='function')renderSequences();
  sceneFields(); if (!draftDirty) showFields(); renderStudioState();
}
function sceneFields() { if(!sceneNameDirty)$('sceneName').value=studioData?.scenes[Number($('sceneSlot').value)]?.name||'';if(typeof renderSceneChannels==='function')renderSceneChannels(); }
function showFields() {
  const open=showDraftIndex===$('showSlot').value?draftSteps.map(step=>openChaseSteps.has(step)):[];
  showDraftIndex=$('showSlot').value;
  const s=studioData?.shows[Number($('showSlot').value)];
  $('showName').value=s?.name||'';$('showName').setCustomValidity(''); $('showLoops').value=s?.loops??1;
  draftDirty=false; draftSteps=(s?.steps||[]).map(step=>({...step}));
  openChaseSteps=new WeakSet(draftSteps.filter((_,index)=>open[index]));
  renderTimeline();
}
function dirtyDraft() { draftDirty=chaseHasChanges(); renderStudioState(); }
function chaseHasChanges() {
  const saved=studioData?.shows[Number($('showSlot').value)];
  if(!saved)return !!($('showName').value.trim()||$('showLoops').value!=='1'||draftSteps.length);
  return $('showName').value.trim()!==saved.name||Number($('showLoops').value)!==saved.loops||
    draftSteps.length!==saved.steps.length||draftSteps.some((step,index)=>{
      const old=saved.steps[index];
      return step.scene!==old.scene||step.fade!==old.fade||step.hold!==old.hold;
    });
}
function presetHasChanges() {
  const saved=studioData?.presets[Number($('presetSlot').value)];
  if(!saved)return !!$('presetName').value.trim()||['R','G','B','W'].some(key=>inputValue($('preset'+key))!==0);
  return $('presetName').value.trim()!==saved.name||['R','G','B','W'].some((key,index)=>inputValue($('preset'+key))!==saved.values[index]);
}
const chaseViewKey='dmx-chase-builder-view';
let chaseView='accordion',openChaseSteps=new WeakSet(),chaseRows=[];
try {
  const saved=localStorage.getItem(chaseViewKey);
  if(['compact','accordion','expanded'].includes(saved))chaseView=saved;
} catch {}
// The strip is a proportional overview. Cue rows keep the exact editable times.
function timingStrip(label){
  const bar=document.createElement('div');
  bar.className='timing-strip';
  bar.setAttribute('role','img');
  bar.dataset.label=label;
  return bar;
}
function drawTiming(bar,parts,format){
  bar.hidden=!parts.length||parts.some(([fade,hold])=>fade<0||hold<=0);
  if(bar.hidden)return;
  const labels=[];
  const blocks=parts.map(([fade,hold],index)=>{
    const segment=document.createElement('span');
    segment.style.flexGrow=fade+hold;
    segment.style.setProperty('--fade',100*fade/(fade+hold)+'%');
    segment.title='Step '+(index+1)+' · '+(fade?'Fade '+format(fade)+' + hold '+format(hold):format(hold));
    labels.push(segment.title);
    return segment;
  });
  bar.replaceChildren(...blocks);
  bar.setAttribute('aria-label',bar.dataset.label+' · '+labels.join(', '));
}
const chaseStrip=timingStrip('Chase loop');
const chaseLegend=document.createElement('div');
chaseLegend.className='timing-legend';
chaseLegend.innerHTML='<span>Fade</span><span>Hold</span>';
const chaseToolbar=document.createElement('div');
chaseToolbar.className='sequence-toolbar';
chaseToolbar.innerHTML='<span id="chaseTotal"></span><label class="sequence-mode">View <select id="chaseView"><option value="accordion">Accordion</option><option value="compact">Compact</option><option value="expanded">Expanded</option></select></label><button type="button" class="secondary" id="chaseExpand">Expand all</button><button type="button" class="secondary" id="chaseCollapse">Collapse all</button>';
chaseToolbar.append(chaseToolbar.querySelector('#chaseTotal'));
$('timeline').before(chaseToolbar,chaseStrip,chaseLegend);
function setChaseView(mode) {
  chaseView=mode;
  $('chaseView').value=mode;
  try {localStorage.setItem(chaseViewKey,mode);} catch {}
}
$('chaseView').onchange=event=>{setChaseView(event.target.value);chaseRows.forEach(row=>row.refresh());};
for(const [id,mode] of [['chaseExpand','expanded'],['chaseCollapse','compact']]){
  $(id).onclick=()=>{setChaseView(mode);chaseRows.forEach(row=>row.refresh());};
}
function chaseTime(ms) {
  const whole=Math.floor(ms/1000);
  const seconds=String(whole%60).padStart(2,'0');
  const fraction=String(ms%1000).padStart(3,'0').replace(/0+$/,'');
  return String(Math.floor(whole/60)).padStart(2,'0')+':'+seconds+(fraction?'.'+fraction:'');
}
function updateChaseTiming() {
  let start=0,valid=true;
  chaseRows.forEach(({step,startText,durationText,sceneText})=>{
    const duration=step.fade+step.hold;
    startText.textContent=valid?chaseTime(start):'—';
    const validStep=step.fade>=0&&step.hold>=50&&step.fade<=600000&&step.hold<=600000;
    durationText.textContent=validStep?chaseTime(duration):'—';
    sceneText.textContent=studioData?.scenes[step.scene]?.name||'Choose a scene';
    valid=valid&&validStep;
    start+=duration;
  });
  drawTiming(chaseStrip,valid?draftSteps.map(step=>[step.fade,step.hold]):[],chaseTime);
  chaseLegend.hidden=chaseStrip.hidden;
  $('chaseTotal').textContent=draftSteps.length+' '+(draftSteps.length===1?'step':'steps')+' · '+(valid?chaseTime(start)+' per loop':'Check durations');
  $('addStep').disabled=draftSteps.length>=16||!studioData?.scenes?.some(Boolean);
}
function addChaseStep(index,copy) {
  const first=studioData?.scenes.findIndex(Boolean);
  if(draftSteps.length>=16||(!copy&&!(first>=0)))return;
  const step=copy?{...copy}:{scene:first,fade:1000,hold:1000};
  if(chaseView==='compact'){
    openChaseSteps=new WeakSet();
    setChaseView('accordion');
  }
  openChaseSteps.add(step);
  draftSteps.splice(index,0,step);
  renderTimeline();
  dirtyDraft();
  chaseRows[index].select.focus();
}
function renderTimeline() {
  const fragment=document.createDocumentFragment();
  $('chaseView').value=chaseView;
  chaseRows=draftSteps.map((step,i)=> {
    const row=document.createElement('div'); row.className='show-cue layered-cue';
    const head=document.createElement('div'); head.className='cue-head';
    const number=document.createElement('strong'); number.textContent='Step '+String(i+1).padStart(2,'0');
    const startText=document.createElement('span'); startText.className='cue-start'; startText.title='Start within the loop';
    const sceneText=document.createElement('span'); sceneText.className='cue-summary';
    const durationText=document.createElement('span'); durationText.className='cue-summary-duration'; durationText.title='Fade plus hold';
    const body=document.createElement('div'); body.className='cue-body chase-cue-body'; body.id='chase-step-body-'+i;
    const toggle=document.createElement('button'); toggle.type='button'; toggle.className='secondary cue-toggle';
    toggle.append(stageIcon('expand'));
    toggle.setAttribute('aria-controls',body.id);
    function refresh(){
      const open=chaseView==='expanded'||chaseView==='accordion'&&openChaseSteps.has(step);
      body.hidden=!open;
      toggle.setAttribute('aria-expanded',String(open));
      toggle.setAttribute('aria-label',(open?'Collapse':'Expand')+' step '+(i+1));
    }
    toggle.onclick=()=>{
      const open=!body.hidden;
      if(chaseView!=='accordion'){
        openChaseSteps=new WeakSet(chaseView==='expanded'?draftSteps:[]);
        setChaseView('accordion');
      }
      if(open)openChaseSteps.delete(step);else openChaseSteps.add(step);
      refresh();
    };
    head.onclick=e=>{if(!e.target.closest('button'))toggle.click();};
    const select=document.createElement('select'); select.setAttribute('aria-label',`Scene step ${i+1}`);
    studioData.scenes.forEach((s,j)=> { if (s) select.append(new Option(`${j+1} · ${s.name}`,j)); });
    select.value=step.scene; select.addEventListener('change',()=> { step.scene=Number(select.value); updateChaseTiming(); dirtyDraft(); });
    const duration=(key,title,min)=> {
      const label=document.createElement('label'); label.textContent=title;
      const input=document.createElement('input'); Object.assign(input,{type:'number',min,max:600,step:.05,value:step[key]/1000}); input.setAttribute('aria-label',`${title} step ${i+1}`);
      input.addEventListener('input',()=> { step[key]=input.value===''?-1:Math.round(Number(input.value)*1000); updateChaseTiming(); dirtyDraft(); }); label.append(input); return label;
    };
    const actions=document.createElement('div'); actions.className='cue-actions';
    for (const [icon,delta] of [['up',-1],['down',1],['remove',0]]) {
      const button=document.createElement('button'); button.type='button'; button.className=delta===0?'danger':'secondary'; button.append(stageIcon(icon)); button.setAttribute('aria-label',`${delta===0?'Remove':delta<0?'Move up':'Move down'} step ${i+1}`);
      button.disabled=delta!==0 && (i+delta<0 || i+delta>=draftSteps.length);
      button.addEventListener('click',()=> { if (!delta) draftSteps.splice(i,1); else [draftSteps[i],draftSteps[i+delta]]=[draftSteps[i+delta],draftSteps[i]]; dirtyDraft(); renderTimeline(); }); actions.append(button);
    }
    const duplicate=document.createElement('button'); duplicate.type='button'; duplicate.className='secondary'; duplicate.append(stageIcon('copy'));
    duplicate.setAttribute('aria-label','Duplicate chase step '+(i+1));
    duplicate.disabled=draftSteps.length>=16;
    duplicate.onclick=()=>addChaseStep(i+1,step);
    actions.insertBefore(duplicate,actions.lastChild);
    const sceneLabel=document.createElement('label'); sceneLabel.append('Scene',select);
    head.append(toggle,number,startText,sceneText,durationText,actions);
    body.append(sceneLabel,duration('fade','Fade (s)',0),duration('hold','Hold (s)',.05));
    row.append(head,body); fragment.append(row);
    if(i<draftSteps.length-1){
      const insert=document.createElement('button'); insert.type='button'; insert.className='inline-add cue-insert';
      insert.textContent='+ Insert step'; insert.setAttribute('aria-label','Insert chase step after step '+(i+1));
      insert.disabled=draftSteps.length>=16||!studioData.scenes.some(Boolean);
      insert.onclick=()=>addChaseStep(i+1);
      fragment.append(insert);
    }
    refresh();
    return {step,startText,durationText,sceneText,select,refresh};
  });
  $('timeline').replaceChildren(fragment);
  updateChaseTiming();
}
function renderStudioState() {
  if (!state?.studio) return;
  const s=state.studio, active=state.mode==='show';
  if (s.revision!==studioRevision && !studioLoading && !studioBusy) void refreshStudio();
  $('discardShow').disabled=studioBusy||!draftDirty;$('discardPreset').disabled=studioBusy||!presetDraft;
  $('saveStudio').disabled=!online||!s.dirty||studioBusy; $('saveStudio').textContent=s.dirty?'Save library *':'Library saved';
  $('savePresets').disabled=!online||!s.dirty||studioBusy;$('savePresets').textContent=s.dirty?'Save library *':'Library saved';
  for(const id of ['applyPreset','deletePreset','resetPresets'])$(id).disabled=!online||studioBusy||state.mode==='show'||state.mode==='scheduled';
  $('usePresetFaders').disabled=!online||state.mode!=='manual'||!state.fixtureWidth;
  $('playShow').disabled=!online||draftDirty||state.mode!=='manual'||!studioData?.shows[Number($('showSlot').value)];
  $('applyShow').textContent=draftDirty?'Update chase *':'Update chase';
  $('pauseShow').disabled=!online||!active||!s.running||s.paused; $('resumeShow').disabled=!online||!active||!s.paused; $('stopShow').disabled=!online||!active;
  $('showSpeed').disabled=!online||!active||s.playbacks?.some(l=>l.kind==='sequence');
  if (document.activeElement!==$('showSpeed')) { $('showSpeed').value=s.speed; $('showSpeedValue').textContent=s.speed+'%'; }
  const show=studioData?.shows[s.show];
  $('playbackStatus').textContent=active?`${show?.name||'Chase'} · ${s.finished?'finished · holding last scene':s.paused?'paused':'playing'} · step ${s.step+1}/${show?.steps.length||'?'} · loop ${s.loop+(s.finished?0:1)}${state.blackout?' · blackout active (time continues)':''}`:'No chase active';
  if(s.playbacks?.length){
    const running=s.playbacks.filter(l=>l.running);
    $('playbackStatus').textContent=playbackDescription(state)+' · '+activePlaybackLabel(s.playbacks.length)+(running.length&&running.every(l=>l.paused)?' · paused':'');
  }
  if (typeof refreshLiveFixtures==='function') refreshLiveFixtures();
  renderAyraMode();
  $('rgbwFixture').disabled=!online||studioBusy;
  if (active) $('fixtureHint').textContent='Chase active · use the timeline to pause or stop.';
  if(typeof renderUX==='function')renderUX();
  if(typeof renderMovement==='function')renderMovement();librarySaveState();
}
$('sceneSlot').addEventListener('change',()=> {if((sceneNameDirty||(typeof sceneSelectionDirty!=='undefined'&&sceneSelectionDirty))&&!confirm('Discard this scene draft?')){$('sceneSlot').value=sceneEditIndex;return;}sceneEditIndex=Number($('sceneSlot').value);sceneNameDirty=false;if(typeof sceneSelectionDirty!=='undefined'){sceneSelectionDirty=false;sceneSelectionKey='';sceneValueDraft=null;}sceneFields();renderStudioState();});
$('sceneName').addEventListener('input',()=>{sceneNameDirty=true;renderStudioState();});
$('showSlot').addEventListener('change',()=> { if(draftDirty&&!confirm('Discard the unsaved chase draft?')) { $('showSlot').value=showDraftIndex; return; } showFields(); renderStudioState(); });
$('saveStudio').addEventListener('click',saveLibrary);
$('discardShow').onclick=()=>{showFields();renderStudioState();};
$('discardPreset').onclick=()=>{presetDraft=false;presetFields();renderStudioState();};
for (const [id,action] of [['captureScene','capture'],['renameScene','renameScene'],['applyScene','applyScene'],['deleteScene','deleteScene']]) $(id).addEventListener('click',()=> {
  if ((action==='deleteScene'||action==='capture'&&studioData.scenes[Number($('sceneSlot').value)]) && !confirm(action==='capture'?'Replace this scene with the current output and selected channels?':'Delete this scene?')) return;
  const index=Number($('sceneSlot').value);
  const command=action==='capture'&&typeof sceneValueDraft!=='undefined'&&sceneValueDraft
    ?{action:'editScene',index,revision:sceneValueRevision,item:sceneValueItem()}
    :{action,index,name:$('sceneName').value,...(action==='capture'&&typeof selectedSceneMask==='function'?{maskHex:selectedSceneMask()}: {})};
  void (async()=>{if(await studioCommand(command,action!=='applyScene')){if(['capture','renameScene','deleteScene'].includes(action)){sceneNameDirty=false;if(action==='capture'&&typeof sceneSelectionSaved==='function')sceneSelectionSaved();sceneFields();renderStudioState();}}})();
});
$('addStep').addEventListener('click',()=>addChaseStep(draftSteps.length));
$('applyShow').addEventListener('click',async()=> {
  const field=$('showName'),name=field.value.trim();
  if(!name){
    field.setCustomValidity('Enter a chase name.');
    field.reportValidity();
    return;
  }
  if(await studioCommand({action:'show',index:Number($('showSlot').value),item:{name,loops:Number($('showLoops').value),steps:draftSteps}})){
    draftDirty=false;showFields();renderStudioState();
  }
});
$('showName').addEventListener('input',()=>{$('showName').setCustomValidity('');dirtyDraft();});
$('showLoops').addEventListener('input',dirtyDraft);
$('deleteShow').addEventListener('click',()=> { if (confirm('Delete this chase?')) void studioCommand({action:'deleteShow',index:Number($('showSlot').value)}); });
for (const [id,action] of [['playShow','play'],['pauseShow','pause'],['resumeShow','resume'],['stopShow','stop']]) $(id).addEventListener('click',()=>studioCommand({action,index:Number($('showSlot').value)},false));
$('showSpeed').addEventListener('change',()=>studioCommand({action:'speed',value:Number($('showSpeed').value)},false));
$('showSpeed').addEventListener('input',()=> { $('showSpeedValue').textContent=$('showSpeed').value+'%'; });
async function exportStudio(kind) {
  try {
    const index=Number($(kind==='scene'?'sceneSlot':kind==='sequence'?'sequenceSlot':'showSlot').value), data=await get(`/api/export/${kind}/${index}`);
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})), a=document.createElement('a');
    a.href=url; a.download=`dmx-${kind}-${index+1}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  } catch(error) { toast(error.message,true); }
}
$('exportScene').addEventListener('click',()=>exportStudio('scene')); $('exportShow').addEventListener('click',()=>exportStudio('show'));
$('importFile').addEventListener('change',async()=> {
  const file=$('importFile').files[0]; if (!file) return;
  try {
    if (file.size>20000) throw new Error('File is too large');
    const data=JSON.parse(await file.text());
    if (![1,2].includes(data.schema) || !['scene','show','sequence'].includes(data.kind) || !data.item) throw new Error('Unknown file format');
    const index=Number($(data.kind==='scene'?'sceneSlot':data.kind==='sequence'?'sequenceSlot':'showSlot').value);
    if (!confirm(`${data.kind==='scene'?'Scene':data.kind==='sequence'?'Show':'Chase'} import into slot ${index+1}? Existing contents will be replaced.`)) return;
    await studioCommand({action:data.kind,index,item:data.item,patch:data.patch});
  } catch(error) { toast(error.message,true); }
  finally { $('importFile').value=''; }
});
void refreshStudio();

function renderAyraMode() {
  const s=state; if (!s?.studio) return;
  const options=studioData?.fixtures?.flatMap((f,i)=>f&&[0,2].includes(f.profile)?[[f.name,i]]:[])||[],select=$('setupAyraFixture'),key=JSON.stringify(options);if(select.dataset.options!==key){select.dataset.options=key;select.replaceChildren(...options.map(([name,i])=>new Option(name,i)));}select.value=s.studio.selected;select.disabled=!online||studioBusy||!options.length||['show','scheduled'].includes(s.mode);
  $('setupTestFixture').textContent='Fixture: '+(studioData?.fixtures?.[s.studio.selected]?.name||'none selected');
  const seven=s.fixtureWidth===7, manual=s.mode==='manual';
  $('sevenControls').hidden=!seven; $('fixtureModeLabel').textContent='LED-PAR · '+(seven?'7CH RGBW + EFFECTS':'4CH RGBW');
  if (!ayraModeDraft && document.activeElement!==$('ayraMode')) $('ayraMode').value=s.studio.profile;
  $('applyAyraMode').disabled=!online||!s.fixtureWidth||s.mode==='show'||s.mode==='scheduled';
  if (!seven) return;
  for (const [id,offset] of [['fixtureDimmer',0],['fixtureStrobe',1],['fixtureProgramValue',6]]) {
    const el=$(id),key='ch:'+(s.address+offset); el.disabled=!online||!manual;
    if (writable(key,el)) el.value=(manual?s.web:s.output)[s.address-1+offset];
  }
  $('fixtureDimmerValue').textContent=$('fixtureDimmer').value; $('fixtureStrobeValue').textContent=$('fixtureStrobe').value;
  const value=(manual?s.web:s.output)[s.address+5], range=value<5?0:value<81?5:value<151?81:value<221?151:221;
  $('fixtureProgram').disabled=!online||!manual;
  if (writable('ch:'+(s.address+6),$('fixtureProgram'))) $('fixtureProgram').value=range;
}
$('applyAyraMode').addEventListener('click',async()=> {
  const profile=Number($('ayraMode').value);
  if (await studioCommand({action:'convertMode',index:state.studio.selected,profile})) { ayraModeDraft=false; renderAyraMode(); toast('Mode changed. Match CHND on the fixture, then release blackout.'); }
});
for (const [id,offset] of [['fixtureDimmer',0],['fixtureStrobe',1],['fixtureProgramValue',6],['fixtureProgram',6]]) $(id).addEventListener(id==='fixtureProgram'?'change':'input',()=> {
  const value=Number($(id).value); if ($(id).value===''||!Number.isInteger(value)||value<0||value>255) return;
  enqueue('ch:'+(state.address+offset),{action:'channel',channel:state.address+offset,value});
  if (id==='fixtureDimmer'||id==='fixtureStrobe') $(id+'Value').textContent=value;
});

$('ayraMode').addEventListener('change',()=>ayraModeDraft=true);
$('rgbwFixture').addEventListener('change',()=>ayraModeDraft=false);

let presetDraftIndex=0;
$('presetSlot').onchange=()=>{if(presetDraft&&!confirm('Discard the unsaved preset draft?')){$('presetSlot').value=presetDraftIndex;return;}presetDraftIndex=$('presetSlot').value;presetDraft=false;presetFields();renderStudioState();};
function updatePresetDraft(){presetDraft=presetHasChanges();renderStudioState();}
for(const id of ['presetName','presetR','presetG','presetB','presetW'])$(id).addEventListener('input',updatePresetDraft);
$('usePresetFaders').onclick=()=>{if(!colorTarget()||state.mode!=='manual')return;const values=[0,1,2,3].map(i=>inputValue($('num'+i)));if(values.some(v=>v===null))return toast('Enter valid RGBW fader values first',true);['R','G','B','W'].forEach((key,i)=>$('preset'+key).value=values[i]);updatePresetDraft();};
$('applyPreset').onclick=async()=>{
  const values=['R','G','B','W'].map(key=>$('preset'+key).value===''?-1:Number($('preset'+key).value));
  if(values.some(v=>!Number.isInteger(v)||v<0||v>255)||!$('presetName').value.trim())return toast('Enter a name and four RGBW values from 0 to 255',true);
  if(await studioCommand({action:'preset',index:Number($('presetSlot').value),item:{name:$('presetName').value,values}})){presetDraft=false;presetFields();renderStudioState();toast('Preset updated. Save library keeps it after a restart.');}
};
$('deletePreset').onclick=async()=>{if(confirm('Remove this color preset?')){if(await studioCommand({action:'deletePreset',index:Number($('presetSlot').value)})){presetDraft=false;presetFields();}}};
$('resetPresets').onclick=async()=>{if(confirm('Replace all eight slots with the default color presets?')){if(await studioCommand({action:'resetPresets'})){presetDraft=false;presetFields();}}};
$('savePresets').onclick=saveLibrary;
$('exportPresets').onclick=async()=>{try{const data=await get('/api/color-presets'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='dmx-color-presets.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(error){toast(error.message,true);}};
$('importPresets').onchange=async()=>{const file=$('importPresets').files[0];if(!file)return;try{if(file.size>4096)throw Error('Preset file exceeds 4 KiB');const data=JSON.parse(await file.text());if(data.format!=='dmx-color-presets'||![1,2].includes(data.schema))throw Error('Unknown color preset format');if(!confirm('Replace all color presets with this file?'))return;if(await studioCommand({action:'importPresets',presets:data.presets})){presetDraft=false;presetFields();toast('Presets imported. Use Save library to keep them.');}}catch(error){toast(error.message,true);}finally{$('importPresets').value='';}};

$('setupAyraFixture').onchange=async()=>{if(await studioCommand({action:'select',index:Number($('setupAyraFixture').value)},false)){ayraModeDraft=false;renderAyraMode();}};

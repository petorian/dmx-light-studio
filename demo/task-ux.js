'use strict';
// Task-oriented controls. All output and persistence remain explicit commands.
let captureCreated=-1,captureEdited=false,captureError='';
const controlSceneButton=document.createElement('button');controlSceneButton.id='captureFromControl';controlSceneButton.type='button';controlSceneButton.className='secondary';controlSceneButton.textContent='Save as scene…';
const fixtureActions=document.createElement('div');fixtureActions.className='control-fixture-actions';$('fixtureFootprint').before(fixtureActions);fixtureActions.append($('fixtureFootprint'),controlSceneButton);
const firstFixture=document.createElement('button');firstFixture.type='button';firstFixture.className='text-action';firstFixture.textContent='Add a fixture →';firstFixture.hidden=true;firstFixture.onclick=()=>openWorkspace('setup','fixtures');$('fixtureHint').after(firstFixture);
const dimmerRecovery=document.createElement('div');dimmerRecovery.id='dimmerRecovery';dimmerRecovery.className='dimmer-recovery';dimmerRecovery.hidden=true;dimmerRecovery.innerHTML='<strong>Color selected, but no light output</strong><small>The selected fixture dimmer is at 0%.</small><button id="recoverFixtureDimmer" type="button" class="secondary">Set fixture dimmer to 100%</button>';$('colorStatus').after(dimmerRecovery);
$('recoverFixtureDimmer').onclick=async()=>{if(await studioCommand({action:'fixtureDimmers',index:liveFixture,revision:state.studio.revision,value:255},false))toast('Fixture dimmer set to 100%');};
const captureDialog=document.createElement('dialog');captureDialog.id='controlCaptureDialog';captureDialog.className='live-color-dialog capture-dialog';captureDialog.setAttribute('aria-labelledby','controlCaptureTitle');
captureDialog.innerHTML=`<div class="live-color-dialog-head"><h2 id="controlCaptureTitle">Save as scene</h2><button id="closeControlCapture" type="button" class="secondary">Close</button></div><form id="controlCaptureForm"><label>Scene name<input id="controlCaptureName" maxlength="24" required placeholder="For example, Warm welcome" autocomplete="off"></label><label>Record from<select id="controlCaptureScope"><option value="current">Selected fixture</option><option value="all">All reviewed fixtures</option></select></label><p id="controlCaptureFixtures" class="muted"></p><fieldset><legend>Record</legend><label><input id="recordColor" type="checkbox" checked>Color and intensity</label><label><input id="recordPosition" type="checkbox">Position channels</label><label><input id="recordEffects" type="checkbox">Strobe and effects</label><label><input id="recordOther" type="checkbox">Other channels</label></fieldset><small>Positions are a snapshot. To animate movement, use a Movement or chase.</small><label class="capture-check"><input id="controlCapturePad" type="checkbox">Assign to next available Live pad</label><p id="controlCaptureStatus" role="status"></p><div class="studio-actions"><button id="createControlScene" type="submit" class="primary">Create scene</button><button id="captureSaveLibrary" type="button" class="secondary" hidden>Save library</button><button id="openControlScene" type="button" class="text-action" hidden>Open scene →</button></div></form>`;document.body.append(captureDialog);
function captureRows(){return availableSceneChannels().filter(r=>r.allowed&&($('controlCaptureScope').value==='all'||r.index===liveFixture));}
function captureCategory(r){if(channelHint(r,'movement'))return 'recordPosition';if(channelHint(r,'color'))return 'recordColor';if(['strobe','fog','control'].includes(r.c.function))return 'recordEffects';return 'recordOther';}
function captureMask(){return new Set(captureRows().filter(r=>$(captureCategory(r)).checked).map(r=>r.channel));}
function channelsHex(channels){const b=Array(64).fill(0);for(const ch of channels)b[(ch-1)>>3]|=1<<((ch-1)%8);return b.map(v=>v.toString(16).padStart(2,'0')).join('');}
controlSceneButton.onclick=()=>{if(captureCreated>=0)$('controlCaptureName').value='';captureCreated=-1;captureError='';librarySaveError='';captureDialog.showModal();renderTaskUX();$('controlCaptureName').focus();};
$('closeControlCapture').onclick=()=>captureDialog.close();
captureDialog.addEventListener('click',e=>{const b=captureDialog.getBoundingClientRect();if(e.target===captureDialog&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))captureDialog.close();});
captureDialog.addEventListener('input',()=>{captureCreated=-1;captureEdited=true;captureError='';renderTaskUX();});captureDialog.addEventListener('change',()=>{captureCreated=-1;renderTaskUX();});
$('captureSaveLibrary').onclick=saveLibrary;
$('openControlScene').onclick=()=>{captureDialog.close();$('sceneSlot').value=String(captureCreated);$('sceneSlot').dispatchEvent(new Event('change',{bubbles:true}));openWorkspace('program','scenes');};
$('controlCaptureForm').onsubmit=async event=>{event.preventDefault();const index=studioData.scenes.findIndex(s=>!s),channels=captureMask();if(index<0||!channels.size)return;const command={action:'captureNew',index,name:$('controlCaptureName').value.trim(),maskHex:channelsHex(channels),revision:state.studio.revision,assignPad:$('controlCapturePad').checked};if(command.assignPad)command.padColor=suggestedPadColor(state.output,captureRows().filter(r=>channels.has(r.channel)));captureError='';if(await studioCommand(command,true,message=>captureError=message)){captureCreated=index;captureEdited=false;toast('Scene created'+(command.assignPad?' and assigned to a Live pad':'')+' · Save library to keep it');renderTaskUX();}else{captureError||='Scene not confirmed. Wait for the connection and try again.';renderTaskUX();}};
function renderTaskUX(){
 if(!state||!studioData)return;
 const locked=!online||studioBusy||sourceBusy||scheduleBusy||sending||pending.size>0||state.mode!=='manual'||state.schedule?.armed||state.schedule?.active,empty=studioData.scenes.some(s=>!s),freePad=studioData.pads.some(p=>!p.kind),f=studioData.fixtures[liveFixture],p=f&&profiles[f.profile];
 controlSceneButton.disabled=locked||!f||state.blackout||!empty;
 firstFixture.hidden=!!f;
 const dimmers=p?.channels.flatMap((c,i)=>c.function==='dimmer'?[f.address+i-1]:[])||[],hasColor=p?.channels.some((c,i)=>['red','green','blue','white'].includes(c.function)&&state.web[f.address+i-1]>0);
 dimmerRecovery.hidden=locked||state.blackout||!hasColor||!dimmers.length||!dimmers.every(ch=>state.web[ch]===0);$('recoverFixtureDimmer').disabled=locked;$('recoverFixtureDimmer').setAttribute('aria-label','Set '+(f?.name||'selected fixture')+' dimmer to 100%');
 if(captureDialog.open){
 const rows=captureRows(),selected=new Set(rows.filter(r=>$(captureCategory(r)).checked).map(r=>r.channel)),names=[...new Set(rows.map(r=>r.fixture.name))];$('controlCaptureFixtures').textContent=names.join(', ')||'No reviewed fixture channels available.';
 $('controlCapturePad').disabled=!freePad||locked;if(!freePad)$('controlCapturePad').checked=false;
 $('createControlScene').disabled=locked||state.blackout||!empty||!selected.size||!$('controlCaptureName').value.trim()||captureCreated>=0;
 $('controlCaptureStatus').textContent=captureError||(captureCreated>=0?'Scene created · '+(librarySaveError||libraryStatusText(state.studio.dirty)):!online?'Disconnected · reconnect before recording.':!empty?'All 32 scene slots are occupied. Delete an unused scene in Program.':state.blackout?'Release blackout before recording the visible output.':locked?'Stop playback and choose Manual before recording.':selected.size+' channels selected'+(!freePad?' · all pads are assigned; create a scene without a pad.':'.'));
 $('captureSaveLibrary').hidden=captureCreated<0||!state.studio.dirty;$('captureSaveLibrary').disabled=studioBusy||!online;$('captureSaveLibrary').textContent=state.simulation?'Save demo changes':'Save library';$('openControlScene').hidden=captureCreated<0;
 }
 renderLiveTempo();
 if(typeof renderEditorUX==='function')renderEditorUX();
}
// Browse locally: names open the editor; checkboxes select slots for bulk actions.
const libraryEditors=[
  ['sceneSlot','sceneName','scenes','Scenes',1],
  ['showSlot','showName','shows','Chases',2],
  ['sequenceSlot','sequenceName','sequences','Shows',4],
  ['movementSlot','movementName','movements','Movement',3],
  ['presetSlot','presetName','presets','Color presets',0]
].map(([id,name,list,title,kind])=>{
  const slot=$(id),panel=slot.closest('.panel'),head=panel.querySelector('.panel-head');
  const capacity=head.querySelector('.badge')||document.createElement('span');
  capacity.className='badge';
  const tools=document.createElement('div'),results=document.createElement('div');
  tools.className='library-tools';
  tools.innerHTML='<input type="search" autocomplete="off"><button type="button" class="secondary">Browse</button><button type="button" class="secondary new-object"></button>';
  const [filter,browse,create]=tools.children;
  filter.placeholder='Find by name or slot';
  filter.setAttribute('aria-label','Find in '+title);
  results.id='library-'+list;
  results.className='library-results';
  results.hidden=true;
  results.setAttribute('role','group');
  results.setAttribute('aria-label',title);
  const bulk=bulkLibraries.find(b=>b.key===list),rows=document.createElement('div');
  rows.className='library-browse-rows';
  if(bulk){bulk.list=rows;results.classList.add('has-bulk-selection');results.append(rows,bulk.toolbar);}
  else results.append(rows);
  browse.setAttribute('aria-controls',results.id);
  browse.setAttribute('aria-expanded','false');
  create.id='new-'+list;
  create.textContent='+ New '+({scenes:'scene',shows:'chase',sequences:'show',movements:'movement',presets:'preset'}[list]);
  head.classList.add('library-head');
  const creation=document.createElement('div');
  creation.className='create-group';
  creation.append(capacity,create);
  tools.append(creation);
  head.append(tools);
  head.after(results);
  let lastData,lastDraft,lastIndex;
  function display(open){
    results.hidden=!open;
    browse.textContent=open?'Close':'Browse';
    browse.setAttribute('aria-expanded',String(open));
    if(open)populate();
    else filter.value='';
  }
  function choose(index){
    if(index!==Number(slot.value)){
      slot.value=String(index);
      slot.dispatchEvent(new Event('change',{bubbles:true}));
      if(Number(slot.value)!==index)return;
    }
    display(false);
    ($(name).disabled?slot:$(name)).focus();
  }
  function populate(){
    const items=studioData?.[list]||[],query=filter.value.trim().toLowerCase();
    lastData=studioData;lastDraft=libraryDraftNames().includes(title);lastIndex=Number(slot.value);
    const fragment=document.createDocumentFragment();
    if(bulk)bulk.visible=[];
    items.forEach((item,index)=>{
      const current=index===lastIndex,draft=current&&lastDraft;
      if(!item&&!draft)return;
      const label=draft?$(name).value.trim()||item?.name||'Untitled':item.name;
      if(!('slot '+(index+1)+' '+label+' '+(item?.name||'')).toLowerCase().includes(query))return;
      const button=document.createElement('button');
      button.type='button';
      button.className='library-entry';
      button.setAttribute('aria-current',String(current));
      const number=document.createElement('span'),text=document.createElement('strong'),meta=document.createElement('span');
      number.textContent='Slot '+(index+1);
      text.textContent=label;
      const pads=kind?studioData.pads.flatMap((p,i)=>p?.kind===kind&&p.target===index?[i+1]:[]):[];
      const detail=kind===1&&item?(item.channels??parseSceneMask(item.maskHex||fullSceneMask).size)+' ch':
        item?.steps?item.steps.length+(item.steps.length===1?' step':' steps'):kind===3?studioData.fixtures[item?.fixture]?.name:'';
      meta.textContent=[detail,pads.length?'Pad '+pads.join(', '):'',draft?'Draft':''].filter(Boolean).join(' · ');
      button.append(number,text,meta);
      button.onclick=()=>choose(index);
      if(bulk&&item){
        const row=document.createElement('div'),select=document.createElement('label'),input=document.createElement('input');
        row.className='library-select-row';select.className='library-select-check';
        input.type='checkbox';input.value=index;input.setAttribute('aria-label','Select '+label+' (slot '+(index+1)+')');
        input.onchange=()=>{if(input.checked)bulk.selected.add(index);else bulk.selected.delete(index);renderBulkLibraries();};
        select.append(input);row.append(select,button);fragment.append(row);bulk.visible.push(index);
      }else fragment.append(button);
    });
    rows.replaceChildren(fragment.childNodes.length?fragment:items.some(Boolean)?'No matching items.':'Empty library. Use + New to start.');
    renderBulkLibraries();
  }
  browse.onclick=()=>{display(results.hidden);if(!results.hidden)filter.focus();};
  filter.oninput=()=>display(true);
  filter.onkeydown=e=>{
    if(e.key==='ArrowDown'||e.key==='Enter'){
      e.preventDefault();
      if(results.hidden)display(true);
      const entries=rows.querySelectorAll('button.library-entry'),first=entries[0];
      if(e.key==='Enter'&&entries.length===1)first.click();
      else first?.focus();
    }
  };
  tools.onkeydown=results.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();display(false);filter.focus();}};
  create.onclick=()=>{const index=studioData[list].findIndex(item=>!item);if(index>=0)choose(index);};
  slot.addEventListener('change',()=>{if(!results.hidden)populate();});
  $(name).addEventListener('input',()=>{if(!results.hidden)populate();});
  return ()=>{
    if(panel.closest('[hidden]'))return;
    const items=studioData[list]||[],used=items.filter(Boolean).length,full=used===items.length;
    const label=used+' / '+items.length+(full?' full':' used');
    if(capacity.textContent!==label)capacity.textContent=label;
    create.disabled=full||!online||studioBusy||['show','scheduled'].includes(state.mode)||state.schedule?.armed||state.schedule?.active;
    create.title=full?'All available places are occupied':'Choose the next free place';
    if(!results.hidden&&(studioData!==lastData||lastIndex!==Number(slot.value)||lastDraft!==libraryDraftNames().includes(title)))populate();
  };
});
function renderQuickNew(){for(const refresh of libraryEditors)refresh();}
const showStrip=timingStrip('Show duration');
const showTimeline=document.createElement('div');showTimeline.id='showTimeline';showTimeline.className='show-timeline';showTimeline.setAttribute('aria-label','Show timeline preview');showTimeline.tabIndex=0;const showTimelineTitle=document.createElement('h3');showTimelineTitle.textContent='Timeline preview';$('sequenceSteps').before(showTimelineTitle,showStrip,showTimeline);
function renderShowTimeline(){if(typeof sequenceSteps==='undefined')return;const key=JSON.stringify([sequenceSteps,studioRevision]);if(showTimeline.dataset.key===key)return;showTimeline.dataset.key=key;showTimeline.replaceChildren();drawTiming(showStrip,sequenceSteps.map(c=>[0,c.seconds]),showTime);if(!sequenceSteps.length){showTimeline.textContent='Add a step to preview your show.';return;}let start=0;for(const [i,c]of sequenceSteps.entries()){const block=document.createElement('div');block.className='show-timeline-step';block.style.flexGrow=Math.max(1,c.seconds);const title=document.createElement('strong');title.textContent='Step '+(i+1)+' · '+(c.description?.trim()?c.description.trim()+' · ':'')+showTime(Math.max(0,c.seconds));const time=document.createElement('small');time.textContent=showTime(start)+'–'+showTime(start+Math.max(0,c.seconds));block.append(title,time);for(const a of c.actions){const label=document.createElement('span');label.textContent=({1:'Scene',2:'Chase',3:'Movement'}[a.kind]||'Action')+' · '+(sequenceList(a.kind)?.[a.target]?.name||'Choose an item');block.append(label);}const issue=sequenceIssues(c);if(issue){block.classList.add('has-conflict');block.title=issue;}showTimeline.append(block);start+=Math.max(0,c.seconds);}}
const scheduleOverview=document.createElement('div');scheduleOverview.id='scheduleOverview';scheduleOverview.className='schedule-overview';scheduleOverview.setAttribute('role','status');$('schedulePanel').querySelector('.schedule-clock').before(scheduleOverview);
function renderScheduleOverview(){const s=state.schedule;if(!s)return;const list=s.show>=8?studioData.sequences:studioData.shows,item=list[s.show>=8?s.show-8:s.show],hasPlan=!!(s.target||s.planSaved||s.armed||s.active);scheduleOverview.textContent=(s.active?'Running':s.armed?'Armed':scheduleDraft?'Editing · plan not saved':hasPlan?'Saved plan · Disarmed':'No saved plan')+(hasPlan?' · '+(item?.name||'Unavailable item')+' · '+(s.date?.replace('T',' ')||'No start time'):'')+' · '+(s.trusted?'Clock synced':'Clock not synced')+(state.simulation?' · simulation only':'');}
const effects=document.createElement('details');effects.id='activeEffects';effects.className='active-effects';effects.innerHTML='<summary id="activeEffectsLabel">No active effects</summary><ul id="activeEffectsList"></ul>';$('padLivePanel').querySelector('.pad-transport').append(effects);
function renderActiveEffects(){
 const layers=online?activePadLayers():[],replaced=state.studio.replacedPads||0;
 const names=layers.map(l=>layerName(l)+' · '+({scene:'Scene',color:'Colors',chase:'Chase',movement:'Movement',sequence:'Show'}[l.kind]||'Playback')+' · '+(l.paused?'Paused':l.running?'Running':'Applied')+' · '+(l.channels||0)+' channels');
 if(replaced&&online)names.push('Channel overlap replaced '+Array.from({length:16},(_,i)=>i).filter(i=>replaced&(1<<i)).map(i=>padTitle(studioData?.pads?.[i])).join(', ')+'.');
 if(!names.length)names.push(online?'No active effects':'Controller disconnected');
 $('activeEffectsLabel').textContent=layers.length+' active';$('activeEffectsLabel').setAttribute('aria-label',layers.length+' active effect'+(layers.length===1?'':'s'));
 const key=names.join('\n');if(effects.dataset.key===key)return;effects.dataset.key=key;$('activeEffectsList').replaceChildren();
 for(const name of names){const item=document.createElement('li');item.textContent=name;$('activeEffectsList').append(item);}
}
function renderEditorUX(){if(workspace==='program'){renderQuickNew();if(programPage==='sequences')renderShowTimeline();if(programPage==='schedule')renderScheduleOverview();}if(workspace==='live')renderActiveEffects();}

const tempoButton=document.createElement('button');
Object.assign(tempoButton,{id:'liveTempoSummary',type:'button',className:'secondary live-tempo-button',hidden:true});
tempoButton.setAttribute('aria-haspopup','dialog');
$('padLivePanel').querySelector('.pad-transport-buttons').prepend(tempoButton);
const tempoPanel=document.createElement('dialog');
tempoPanel.className='live-color-dialog live-tempo';
tempoPanel.setAttribute('aria-labelledby','liveTempoTitle');
tempoPanel.innerHTML=`<div class="live-color-dialog-head"><h2 id="liveTempoTitle">Live tempo</h2><form method="dialog"><button class="secondary">Close</button></form></div>
<div class="live-tempo-controls">
<div class="tempo-mode" role="group" aria-label="Live tempo mode"><button id="tempoUseBpm" class="secondary" type="button" aria-pressed="false">BPM</button><button id="tempoUseSpeed" class="secondary" type="button" aria-pressed="true">Speed (%)</button></div>
<div id="tempoBeatControls"><div class="tempo-row"><label for="tempoBpm">Tempo (BPM)</label><input id="tempoBpm" aria-label="Tempo slider" type="range" min="30" max="240" step="1" value="120"><input id="tempoBpmValue" aria-label="BPM value" type="number" min="30" max="240" step="1" value="120"></div>
<button id="tempoTap" class="secondary" type="button">Tap tempo</button></div>
<div id="tempoSpeedControls" class="tempo-row"><label for="tempoRate">Playback speed (%)</label><input id="tempoRate" aria-label="Playback speed slider" type="range" min="25" max="400" step="1" value="100"><input id="tempoRateValue" aria-label="Playback speed value" type="number" min="25" max="400" step="1" value="100"></div>
<small id="tempoScope"></small>
<small id="tempoStatus" role="status"></small></div>`;
document.body.append(tempoPanel);
tempoButton.onclick=()=>tempoPanel.showModal();
tempoPanel.onclick=e=>{
  if(e.target!==tempoPanel)return;
  const b=tempoPanel.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)tempoPanel.close();
};
const tempoEditors=[
  {kind:'chase',list:'shows',key:'chases',slot:'showSlot'},
  {kind:'movement',list:'movements',key:'movements',slot:'movementSlot'}
];
let tempoTaps=[];
const tempoBpmKey='dmx-live-tempo-bpm';
let rememberedBpm=120;
try {
  const saved=Number(localStorage.getItem(tempoBpmKey));
  if(Number.isInteger(saved)&&saved>=30&&saved<=240)rememberedBpm=saved;
}catch{}
function rememberBpm(bpm){
  if(bpm===rememberedBpm)return;
  rememberedBpm=bpm;
  try{localStorage.setItem(tempoBpmKey,String(bpm));}catch{}
}
function sendTempo(fields){
  return studioCommand({action:'tempo',...fields},false);
}
for(const editor of tempoEditors){
  const label=document.createElement('label');
  label.textContent='Live tempo';
  const select=document.createElement('select');
  select.id=editor.kind+'LiveTempo';
  select.add(new Option('Own speed',0));
  for(let beats=1;beats<=16;beats++)select.add(new Option('Follow Live · '+beats+(beats===1?' beat':' beats')+' per cycle',beats));
  label.append(select);
  $(editor.slot).closest('.studio-form').append(label);
  editor.select=select;
  $(editor.slot).addEventListener('change',()=>queueMicrotask(renderLiveTempo));
  select.onchange=()=>sendTempo({kind:editor.kind,index:Number($(editor.slot).value),beats:Number(select.value)});
}
// Keep one command in flight and send only the most recent slider position.
let tempoPending=null,tempoFlight=null,tempoTimer=0;
function queueTempo(rate,bpm){
  tempoPending={rate,bpm};
  if(!tempoFlight&&!tempoTimer)tempoTimer=setTimeout(flushTempo,120);
}
async function flushTempo(){
  tempoTimer=0;
  if(!tempoPending)return;
  if(!liveTempoAvailable()){tempoPending=null;renderLiveTempo();return;}
  if(studioBusy||sending||pending.size){tempoTimer=setTimeout(flushTempo,120);return;}
  tempoFlight=tempoPending;tempoPending=null;
  await sendTempo(tempoFlight);
  tempoFlight=null;
  if(tempoPending)tempoTimer=setTimeout(flushTempo,120);
  renderLiveTempo();
}
function tempoDraft(){return tempoPending||tempoFlight||state.studio.tempo;}
for(const [id,min,max] of [['tempoBpm',30,240],['tempoRate',25,400]]){
  const slider=$(id),number=$(id+'Value');
  const update=value=>{
    tempoTaps=[];
    slider.value=number.value=value;
    if(id==='tempoBpm')queueTempo(tempoDraft().rate,value);else queueTempo(value,0);
    renderLiveTempo();
  };
  slider.oninput=()=>update(Number(slider.value));
  number.onchange=()=>{
    const value=number.valueAsNumber;
    if(Number.isInteger(value)&&value>=min&&value<=max)update(value);
    else number.value=slider.value;
  };
  number.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();number.blur();}};
}
$('tempoUseSpeed').onclick=()=>{if(!tempoDraft().bpm)return;tempoTaps=[];queueTempo(tempoDraft().rate,0);renderLiveTempo();};
$('tempoUseBpm').onclick=()=>{if(tempoDraft().bpm)return;tempoTaps=[];queueTempo(tempoDraft().rate,rememberedBpm);renderLiveTempo();};
$('tempoTap').onclick=()=>{
  const now=performance.now(),gap=now-tempoTaps.at(-1);
  if(!(gap>=250&&gap<=2000))tempoTaps=[];
  tempoTaps.push(now);
  if(tempoTaps.length>5)tempoTaps.shift();
  if(tempoTaps.length===1){$('tempoStatus').textContent='Tap again on the next beat';return;}
  const bpm=Math.round(60000*(tempoTaps.length-1)/(now-tempoTaps[0]));
  $('tempoBpm').value=$('tempoBpmValue').value=bpm;
  queueTempo(tempoDraft().rate,bpm);
  renderLiveTempo();
};
function liveTempoAvailable(){
  return online&&!sourceBusy&&!scheduleBusy&&['manual','show'].includes(state?.mode)&&!state.schedule?.armed&&!state.schedule?.active&&!state.studio.playbacks?.some(layer=>layer.kind==='sequence');
}
function renderLiveTempo(){
  const tempo=state?.studio?.tempo;
  const enabled=tempo&&liveTempoAvailable();
  tempoButton.hidden=!tempo;
  tempoButton.disabled=!enabled;
  if(!tempo){for(const {select} of tempoEditors)select.parentElement.hidden=true;return;}
  if(tempo.bpm||tempo.lastBpm)rememberBpm(tempo.bpm||tempo.lastBpm);
  for(const {select,key,slot,list} of tempoEditors){
    const index=Number($(slot).value);
    select.parentElement.hidden=!studioData?.[list]?.[index];
    select.disabled=!enabled||studioBusy;
    select.value=tempo[key][index]||0;
  }
  tempoButton.textContent=tempo.bpm?tempo.bpm+' BPM':tempo.rate+'% speed';
  tempoButton.setAttribute('aria-label','Live tempo · '+tempoButton.textContent);
  const draft=tempoDraft();
  $('tempoUseSpeed').setAttribute('aria-pressed',String(!draft.bpm));
  $('tempoUseBpm').setAttribute('aria-pressed',String(!!draft.bpm));
  $('tempoSpeedControls').hidden=!!draft.bpm;
  $('tempoBeatControls').hidden=!draft.bpm;
  for(const id of ['tempoUseSpeed','tempoUseBpm','tempoRate','tempoRateValue','tempoBpm','tempoBpmValue','tempoTap'])$(id).disabled=!enabled;
  const active=activePadLayers().filter(layer=>tempoEditors.some(editor=>editor.kind===layer.kind)&&!layer.finished);
  const following=active.filter(layer=>tempo[tempoEditors.find(editor=>editor.kind===layer.kind).key]?.[layer.target]>0).length;
  $('tempoScope').textContent=active.length
    ?following+' of '+active.length+' active effects follow Live tempo.'
    :'Applies to chases and Movements set to Follow Live.';
  for(const [id,value] of [['tempoRate',draft.rate],['tempoBpm',draft.bpm||rememberedBpm]]){
    if($(id).value!==String(value))$(id).value=value;
    const number=$(id+'Value');
    if(document.activeElement!==number&&number.value!==String(value))number.value=value;
  }
  if(tempoTaps.length!==1)$('tempoStatus').textContent=
    tempoPending||tempoFlight?'Updating tempo…':
    tempo.storage===false?'Controller storage unavailable. Changes last until restart.':
    tempo.pending?'Saving tempo…':
    tempo.storage?'Tempo saved.':'Changes apply immediately.';
}
renderTaskUX();

'use strict';
let sceneSelectionDirty=false,sceneSelectionKey='',sceneMask=new Set(),sceneFull=true,sceneRows=[],sceneSavedValues=null,sceneLoadToken=0;
let sceneValueDraft=null,sceneValueRevision=0;
const fullSceneMask='f'.repeat(128);
function parseSceneMask(hex){const set=new Set();for(let i=0;i<64;i++){const value=parseInt(hex.slice(i*2,i*2+2),16);for(let bit=0;bit<8;bit++)if(value&(1<<bit))set.add(i*8+bit+1);}return set;}
function selectedSceneMask(){if(sceneFull)return fullSceneMask;let hex='';for(let i=1;i<=512;i+=8){let value=0;for(let bit=0;bit<8;bit++)if(sceneMask.has(i+bit))value|=1<<bit;hex+=value.toString(16).padStart(2,'0');}return hex;}
function availableSceneChannels(){
  return (studioData?.fixtures||[]).flatMap((f,index)=>{const p=f&&profiles[f.profile];return p?p.channels.map((c,offset)=>({fixture:f,profile:p,index,offset,channel:f.address+offset,c,allowed:c.function!=='trigger'&&!!(p.reviewed||p.verified||f.profile===0||f.profile===2)})):[];});
}
function makeSceneSelectionPartial(){if(sceneFull){sceneMask=new Set(sceneRows.filter(r=>r.allowed).map(r=>r.channel));sceneFull=false;}}
function sceneSelectionChanged(){sceneSelectionDirty=true;renderSceneChannels();}
function sceneSelectionSaved(){sceneSelectionDirty=false;sceneSelectionKey='';sceneValueDraft=null;renderSceneChannels();}
function editSceneValues(){
  if(sceneValueDraft)return sceneValueDraft;
  sceneValueDraft=[...(sceneSavedValues||state.output)];
  return sceneValueDraft;
}
function sceneValueItem(){
  const maskHex=selectedSceneMask(),selected=parseSceneMask(maskHex);
  return {name:$('sceneName').value,maskHex,values:sceneValueDraft.map((value,i)=>selected.has(i+1)?value:0)};
}
function channelHint(row,type){
  const f=row.c.function;
  if(type==='color')return ['dimmer','red','green','blue','white','colorwheel'].includes(f);
  if(type==='strobe')return f==='strobe';
  if(type==='movement'){if(FixtureProfiles.position(row.c))return true;return row.profile.channels.some(c=>c.position?.fine===row.offset+1);}
  return false;
}
document.querySelectorAll('[data-scene-select]').forEach(b=>b.onclick=()=>{
  const type=b.dataset.sceneSelect;sceneFull=type==='all';sceneMask=new Set();
  if(!sceneFull&&type!=='none')sceneRows.filter(r=>r.allowed&&channelHint(r,type)).forEach(r=>sceneMask.add(r.channel));
  sceneSelectionChanged();
});
const zeroSceneValues=document.createElement('button');zeroSceneValues.type='button';zeroSceneValues.className='secondary';zeroSceneValues.id='zeroSceneValues';zeroSceneValues.textContent='Zero all scene values';
$('sceneChannelList').before(zeroSceneValues);
zeroSceneValues.onclick=()=>{
  editSceneValues().fill(0);
  sceneSelectionChanged();
};
$('discardSceneSelection').onclick=()=>{sceneNameDirty=false;sceneSelectionSaved();sceneFields();renderStudioState();};
function renderSceneChannels(){
  if(!studioData||!state)return;
  const masks=draftSteps.map(step=>studioData.scenes[step.scene]?.maskHex||fullSceneMask);const same=masks.every(mask=>mask===masks[0]);$('chaseChannelsHint').textContent=!masks.length?'Add scenes with the same included channels.':same?'All steps use the same channel selection.':'These scenes include different channels. Use the same selection in every step.';if(!same)$('applyShow').disabled=true;
  const index=Number($('sceneSlot').value),saved=studioData.scenes[index],available=availableSceneChannels();
  const key=JSON.stringify([index,saved?.maskHex??null,state.studio.revision,studioData.fixtures,profiles]);
  if(key!==sceneSelectionKey&&!sceneSelectionDirty){
    sceneValueRevision=state.studio.revision;
    sceneSelectionKey=key;const hex=saved?.maskHex||fullSceneMask;sceneFull=hex===fullSceneMask;sceneMask=parseSceneMask(hex);sceneSavedValues=null;
    const token=++sceneLoadToken;
    if(saved)void get('/api/export/scene/'+index).then(data=>{if(token!==sceneLoadToken||Number($('sceneSlot').value)!==index)return;sceneSavedValues=data.item.values;renderSceneChannels();}).catch(error=>{if(token===sceneLoadToken)$('sceneSavedStatus').textContent='Saved values unavailable: '+error.message;});
  }
  const rowKey=JSON.stringify(available.map(r=>[r.fixture.name,r.channel,r.c,r.allowed]));
  if(rowKey!==$('sceneChannelList').dataset.rows){
    $('sceneChannelList').dataset.rows=rowKey;$('sceneChannelList').replaceChildren();sceneRows=[];
    for(let i=0;i<(studioData.fixtures||[]).length;i++){
      const entries=available.filter(r=>r.index===i);if(!entries.length)continue;
      const group=document.createElement('section');group.className='scene-channel-group';
      const header=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.setAttribute('aria-label','Include all channels of '+entries[0].fixture.name);
      header.className='scene-fixture-selection';header.append(check,document.createTextNode(entries[0].fixture.name));group.append(header);
      const rows=[];
      for(const row of entries){
        const line=document.createElement('div');line.className='scene-channel-choice scene-value-row';
        const label=document.createElement('label'),checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.dataset.channel=row.channel;
        const name=document.createElement('span');name.textContent=(row.offset+1)+'. '+row.c.name;label.append(checkbox,name);
        const values=document.createElement('small'),stored=document.createElement('span'),live=document.createElement('span'),number=document.createElement('input');
        values.className='scene-value-readback';values.append(stored,live);
        Object.assign(number,{type:'number',min:0,max:255,step:1});number.setAttribute('aria-label',row.fixture.name+' '+row.c.name+' scene value');
        number.oninput=()=>{const value=inputValue(number);if(value!==null){editSceneValues()[row.channel-1]=value;sceneSelectionDirty=true;}renderSceneChannels();};
        number.onblur=()=>renderSceneChannels();
        line.append(label,number,values);group.append(line);
        checkbox.onchange=()=>{makeSceneSelectionPartial();if(checkbox.checked)sceneMask.add(row.channel);else sceneMask.delete(row.channel);sceneSelectionChanged();};
        const entry={...row,checkbox,number,stored,live,groupCheck:check};sceneRows.push(entry);rows.push(entry);
      }
      check.onchange=()=>{makeSceneSelectionPartial();for(const row of rows)if(row.allowed){if(check.checked)sceneMask.add(row.channel);else sceneMask.delete(row.channel);}sceneSelectionChanged();};
      $('sceneChannelList').append(group);
    }
  }
  const locked=!online||studioBusy||studioLoading||['show','scheduled'].includes(state.mode)||state.schedule?.armed;
  const canEditValues=!locked&&(!saved||!!sceneSavedValues);
  const valueSource=sceneValueDraft||sceneSavedValues||state.output;
  for(const row of sceneRows){
    row.checkbox.checked=sceneFull||sceneMask.has(row.channel);row.checkbox.disabled=locked||!row.allowed;
    row.number.disabled=!canEditValues||!row.allowed||!row.checkbox.checked;
    if(document.activeElement!==row.number)row.number.value=valueSource[row.channel-1];
    row.stored.textContent=sceneSavedValues?'Saved '+sceneSavedValues[row.channel-1]:'';
    row.live.textContent='Live '+state.output[row.channel-1];
    row.number.title=row.allowed?'':'Review profile first';
  }
  const groups=new Set(sceneRows.map(r=>r.groupCheck));for(const check of groups){const rows=sceneRows.filter(r=>r.groupCheck===check);const included=rows.filter(r=>r.checkbox.checked).length;check.checked=included===rows.length;check.indeterminate=included>0&&included<rows.length;check.disabled=locked||!rows.some(r=>r.allowed);}
  const count=sceneFull?512:sceneMask.size;
  zeroSceneValues.disabled=!canEditValues||!count;
  $('sceneChannelSummary').textContent=sceneFull?'All channels · complete scene':count+' channels selected · other channels stay untouched';
  $('sceneSavedStatus').textContent=sceneValueDraft?'Draft values · apply them with '+(saved?'Update scene':'Add scene')+'.':saved?'Record current values captures the selected channels. Edit a channel to update the scene using typed values.':'New scene · edit the values here or capture output from Control.';
  $('discardSceneSelection').hidden=false;$('discardSceneSelection').disabled=locked||(!sceneSelectionDirty&&!sceneNameDirty);$('captureScene').textContent=saved?(sceneValueDraft?'Update scene':'Record current values'):'Add scene';$('renameScene').hidden=!saved||!sceneNameDirty;$('renameScene').disabled=locked||!saved||!sceneNameDirty||sceneSelectionDirty;librarySaveState();
  document.querySelectorAll('[data-scene-select]').forEach(b=>b.disabled=locked);
  $('captureScene').disabled=locked||(!sceneValueDraft&&(state.mode!=='manual'||state.blackout))||count===0||sceneRows.some(r=>!r.number.disabled&&inputValue(r.number)===null);
}

renderSceneChannels();

"use strict";
let sequenceDirty=false,sequenceIndex=0,sequenceSteps=[];
studioSlot('sequenceSlot',4);
const showTime=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
const sequenceList=kind=>kind===1?studioData?.scenes:kind===2?studioData?.shows:kind===3?studioData?.movements:[];
const normalizeCue=c=>({seconds:c.seconds,actions:(c.actions||[{kind:c.kind,target:c.target}]).map(a=>({...a}))});
function sequenceItem(){return {name:$('sequenceName').value.trim(),steps:sequenceSteps.map(c=>({seconds:c.seconds,actions:c.actions.map(a=>({...a}))}))};}
function sequenceMask(a){
  const item=sequenceList(a.kind)?.[a.target];if(!item)return new Set();if(a.kind!==3)return parseSceneMask(item.maskHex||fullSceneMask);
  const fixture=studioData?.fixtures?.[item.fixture],profile=profiles?.[fixture?.profile],mask=new Set();if(!fixture||!profile)return mask;
  for(const offset of item.offsets||[]){mask.add(fixture.address+offset);const fine=FixtureProfiles.position(profile.channels[offset])?.fine;if(fine)mask.add(fixture.address+fine-1);}return mask;
}
function sequenceIssues(c){
  if(!c.actions.length||c.actions.length>4)return 'Choose 1–4 actions.';
  const seen=new Map();for(let i=0;i<c.actions.length;i++){const a=c.actions[i];if(![1,2,3].includes(a.kind)||!sequenceList(a.kind)?.[a.target])return 'Choose an item for every action.';const mask=sequenceMask(a);if(!mask.size)return 'Each action needs recorded channels.';const overlap=[...mask].filter(ch=>seen.has(ch));if(overlap.length)return 'Actions '+(seen.get(overlap[0])+1)+' and '+(i+1)+' overlap: DMX '+overlap.slice(0,12).join(', ')+(overlap.length>12?' …':'')+'. Choose different channels in Scenes or Movement.';for(const ch of mask)seen.set(ch,i);}
  return '';
}
function sequenceReady(){return !!$('sequenceName').value.trim()&&sequenceSteps.length>0&&sequenceSteps.length<=16&&sequenceSteps.every(c=>Number.isInteger(c.seconds)&&c.seconds>=1&&c.seconds<=3600&&!sequenceIssues(c));}
function nextSequenceAction(c={actions:[]}){const occupied=new Set(c.actions.flatMap(a=>[...sequenceMask(a)]));for(const kind of [2,3,1]){const list=sequenceList(kind)||[];for(let target=0;target<list.length;target++)if(list[target]){const a={kind,target},mask=sequenceMask(a);if(mask.size&&![...mask].some(ch=>occupied.has(ch)))return a;}}return {kind:2,target:-1};}
function sequenceChanged(){sequenceDirty=true;renderSequenceState();librarySaveState();if(typeof renderShowTimeline==='function')renderShowTimeline();}
function loadSequence(){const s=studioData?.sequences?.[sequenceIndex];$('sequenceName').value=s?.name||'';sequenceSteps=(s?.steps||[]).map(normalizeCue);sequenceDirty=false;renderSequenceSteps();renderSequenceState();if(typeof renderShowTimeline==='function'&&studioData)renderShowTimeline();}
function renderSequences(){slots('sequenceSlot',studioData?.sequences||[]);if(!sequenceDirty)loadSequence();else renderSequenceState();}
function renderSequenceSteps(){
  const field=(title,control)=>{const label=document.createElement('label');label.textContent=title;label.append(control);return label;};
  $('sequenceSteps').replaceChildren();sequenceSteps.forEach((cue,i)=>{
    const row=document.createElement('div');row.className='show-cue layered-cue';const head=document.createElement('div');head.className='cue-head';const number=document.createElement('strong');number.textContent='Step '+String(i+1).padStart(2,'0');
    const actions=document.createElement('div');actions.className='cue-actions';for(const [text,label,handler,disabled]of [['↑','Move step up',()=>{[sequenceSteps[i-1],sequenceSteps[i]]=[sequenceSteps[i],sequenceSteps[i-1]];},i===0],['↓','Move step down',()=>{[sequenceSteps[i+1],sequenceSteps[i]]=[sequenceSteps[i],sequenceSteps[i+1]];},i===sequenceSteps.length-1],['×','Remove step',()=>sequenceSteps.splice(i,1),false]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=text;b.title=label;b.setAttribute('aria-label',label+' '+(i+1));b.dataset.edgeDisabled=disabled?'1':'0';b.onclick=()=>{handler();sequenceChanged();renderSequenceSteps();};actions.append(b);}head.append(number,actions);row.append(head);
    const duration=document.createElement('div');duration.className='cue-duration';const minutes=document.createElement('input'),seconds=document.createElement('input');for(const input of [minutes,seconds]){input.type='number';input.min=0;input.step=1;}minutes.max=60;seconds.max=59;minutes.value=Math.floor(cue.seconds/60);seconds.value=cue.seconds%60;minutes.setAttribute('aria-label','Step '+(i+1)+' minutes');seconds.setAttribute('aria-label','Step '+(i+1)+' seconds');duration.append(field('Minutes',minutes),field('Seconds',seconds));row.append(duration);
    const changeTime=()=>{cue.seconds=minutes.value===''||seconds.value===''||!minutes.validity.valid||!seconds.validity.valid?-1:Number(minutes.value)*60+Number(seconds.value);sequenceChanged();};minutes.oninput=seconds.oninput=changeTime;
    const list=document.createElement('div');list.className='cue-action-list';cue.actions.forEach((a,j)=>{
      const action=document.createElement('div');action.className='sequence-action';const name=document.createElement('span');name.className='action-number';name.textContent=String(j+1);
      const kind=document.createElement('select');for(const [text,value]of [['Scene',1],['Chase',2],['Movement',3]])kind.append(new Option(text,value));kind.value=a.kind;kind.setAttribute('aria-label',`Step ${i+1} action ${j+1} type`);
      const target=document.createElement('select');(sequenceList(a.kind)||[]).forEach((item,index)=>{if(item)target.append(new Option((index+1)+' · '+item.name,index));});if(!sequenceList(a.kind)?.[a.target])target.append(new Option('Choose an item',-1));target.value=a.target;target.setAttribute('aria-label',`Step ${i+1} action ${j+1} item`);
      kind.onchange=()=>{a.kind=Number(kind.value);a.target=sequenceList(a.kind)?.findIndex(Boolean)??-1;sequenceChanged();renderSequenceSteps();};target.onchange=()=>{a.target=Number(target.value);sequenceChanged();};
      const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='×';remove.setAttribute('aria-label',`Remove action ${j+1} from step ${i+1}`);remove.dataset.edgeDisabled=cue.actions.length===1?'1':'0';remove.onclick=()=>{cue.actions.splice(j,1);sequenceChanged();renderSequenceSteps();};
      action.append(name,field('Type',kind),field('Item',target),remove);list.append(action);
    });row.append(list);
    const add=document.createElement('button');add.type='button';add.className='inline-add add-cue-action';add.textContent='+ Add action';add.setAttribute('aria-label','Add action to step '+(i+1));add.dataset.edgeDisabled=cue.actions.length>=4?'1':'0';add.onclick=()=>{if(cue.actions.length>=4)return;cue.actions.push(nextSequenceAction(cue));sequenceChanged();renderSequenceSteps();};row.append(add);
    const hint=document.createElement('p');hint.className='muted cue-channel-status';hint.setAttribute('role','status');row.append(hint);$('sequenceSteps').append(row);
  });renderSequenceState();
}
function renderSequenceState(){
  const active=state?.studio?.playbacks?.find(l=>l.kind==='sequence'),locked=!online||studioBusy||['show','scheduled'].includes(state?.mode)||state?.schedule?.armed||state?.schedule?.active,stored=studioData?.sequences?.[sequenceIndex];
  $('sequenceTotal').textContent='Total duration: '+(sequenceSteps.some(c=>c.seconds<1)?'Check step durations':showTime(sequenceSteps.reduce((n,c)=>n+c.seconds,0)));
  $('sequenceSteps').querySelectorAll('.cue-channel-status').forEach((el,i)=>{const issue=sequenceIssues(sequenceSteps[i]),mask=new Set(sequenceSteps[i].actions.flatMap(a=>[...sequenceMask(a)]));el.textContent=issue||sequenceSteps[i].actions.length+' action'+(sequenceSteps[i].actions.length===1?'':'s')+' · '+mask.size+' channels · start together';el.classList.toggle('has-conflict',!!issue);});
  $('sequenceName').disabled=locked;$('addCue').disabled=locked||sequenceSteps.length>=16||!studioData?.scenes?.some(Boolean)&&!studioData?.shows?.some(Boolean);
  for(const el of $('sequenceSteps').querySelectorAll('input,select,button'))el.disabled=locked||el.dataset.edgeDisabled==='1';
  $('updateSequence').disabled=locked||!sequenceDirty||!sequenceReady();$('updateSequence').textContent=(stored?'Update show':'Add show')+(sequenceDirty?' *':'');$('discardSequence').disabled=studioBusy||!sequenceDirty;$('deleteSequence').disabled=locked||!stored;
  for(const id of ['playSequence','assignSequence'])$(id).disabled=locked||state?.mode!=='manual'||sequenceDirty||!stored;
  $('exportSequence').disabled=!online||studioBusy||sequenceDirty||!stored;$('importSequence').disabled=locked||sequenceDirty;
  $('pauseSequence').disabled=!online||studioBusy||!active||state?.schedule?.armed||state?.schedule?.active;$('pauseSequence').textContent=active?.paused?'Resume':'Pause';$('stopSequence').disabled=!online||studioBusy||!active||state?.schedule?.active||state?.schedule?.armed;
  $('sequenceDraftStatus').textContent=sequenceDirty?(sequenceReady()?'Draft not applied · Update show or Discard draft':'Enter a name, select valid items and use 1 second–60 minutes per step'):locked?'Stop playback and disarm the schedule before editing.':'Steps play in order · show takes over all output · ends with output off';
  $('sequencePlaybackStatus').textContent=active?(studioData?.sequences?.[active.target]?.name||'Show')+' · '+(active.paused?'Paused':'Playing')+' · step '+(active.step+1)+' · '+showTime(Math.ceil((active.remainingMs||0)/1000))+' remaining':'No show active';
}
$('sequenceSlot').onchange=()=>{if(sequenceDirty&&!confirm('Discard this show draft?')){$('sequenceSlot').value=sequenceIndex;return;}sequenceIndex=Number($('sequenceSlot').value);loadSequence();librarySaveState();};
$('sequenceName').oninput=sequenceChanged;
$('addCue').onclick=()=>{if(sequenceSteps.length>=16)return;sequenceSteps.push({seconds:60,actions:[nextSequenceAction()]});sequenceChanged();renderSequenceSteps();};
$('discardSequence').onclick=()=>{loadSequence();librarySaveState();};
$('updateSequence').onclick=async()=>{if(!sequenceReady())return;if(await studioCommand({action:'sequence',index:sequenceIndex,item:sequenceItem()})){sequenceDirty=false;loadSequence();librarySaveState();toast('Show updated · Save library to keep it after restart');}};
$('deleteSequence').onclick=async()=>{if(confirm('Delete this show? Its pad assignments will also be cleared. Scenes and chases are kept.')&&await studioCommand({action:'deleteSequence',index:sequenceIndex})){sequenceDirty=false;loadSequence();librarySaveState();}};
$('playSequence').onclick=()=>studioCommand({action:'playSequence',index:sequenceIndex},false);
$('assignSequence').onclick=()=>assignToPad(4,sequenceIndex);
$('pauseSequence').onclick=()=>studioCommand({action:state?.studio?.playbacks?.find(l=>l.kind==='sequence')?.paused?'resume':'pause'},false);
$('stopSequence').onclick=()=>studioCommand({action:'stopOutput'},false);
$('exportSequence').onclick=()=>exportStudio('sequence');
$('importSequence').onclick=()=>$('importFile').click();
EditorActions(document,{edit:['updateSequence','discardSequence'],output:['playSequence','assignSequence'],transfer:['exportSequence','importSequence'],danger:['deleteSequence']});
window.addEventListener('controller-state',renderSequenceState);window.addEventListener('controller-connection',renderSequenceState);renderSequences();

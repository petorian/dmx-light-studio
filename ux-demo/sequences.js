"use strict";
let sequenceDirty=false,sequenceIndex=0,sequenceSteps=[];
studioSlot('sequenceSlot',4);
const showTime=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
const sequenceList=kind=>kind===1?studioData?.scenes:kind===2?studioData?.shows:kind===3?studioData?.movements:[];
const normalizeCue=c=>({seconds:c.seconds,description:c.description||'',actions:(c.actions||[{kind:c.kind,target:c.target}]).map(a=>({...a}))});
function sequenceItem(){return {name:$('sequenceName').value.trim(),steps:sequenceSteps.map(c=>({seconds:c.seconds,...(c.description.trim()?{description:c.description.trim()}:{}),actions:c.actions.map(a=>({...a}))}))};}
function sequenceMask(a){
  const item=sequenceList(a.kind)?.[a.target];if(!item)return new Set();if(a.kind!==3)return parseSceneMask(item.maskHex||fullSceneMask);
  const fixture=studioData?.fixtures?.[item.fixture],profile=profiles?.[fixture?.profile],mask=new Set();if(!fixture||!profile)return mask;
  for(const offset of item.offsets||[]){mask.add(fixture.address+offset);const fine=FixtureProfiles.position(profile.channels[offset])?.fine;if(fine)mask.add(fixture.address+fine-1);}return mask;
}
function sequenceIssues(c){
  if(new TextEncoder().encode(c.description||'').length>48)return 'Use a shorter step description (up to 48 bytes).';
  if(!c.actions.length||c.actions.length>4)return 'Choose 1–4 actions.';
  const seen=new Map();for(let i=0;i<c.actions.length;i++){const a=c.actions[i];if(![1,2,3].includes(a.kind)||!sequenceList(a.kind)?.[a.target])return 'Choose an item for every action.';const mask=sequenceMask(a);if(!mask.size)return 'Each action needs recorded channels.';const overlap=[...mask].filter(ch=>seen.has(ch));if(overlap.length)return 'Actions '+(seen.get(overlap[0])+1)+' and '+(i+1)+' overlap: DMX '+overlap.slice(0,12).join(', ')+(overlap.length>12?' …':'')+'. Choose different channels in Scenes or Movement.';for(const ch of mask)seen.set(ch,i);}
  return '';
}
function sequenceReady(){return !!$('sequenceName').value.trim()&&sequenceSteps.length>0&&sequenceSteps.length<=16&&sequenceSteps.every(c=>Number.isInteger(c.seconds)&&c.seconds>=1&&c.seconds<=3600&&!sequenceIssues(c));}
function nextSequenceAction(c={actions:[]}){const occupied=new Set(c.actions.flatMap(a=>[...sequenceMask(a)]));for(const kind of [2,3,1]){const list=sequenceList(kind)||[];for(let target=0;target<list.length;target++)if(list[target]){const a={kind,target},mask=sequenceMask(a);if(mask.size&&![...mask].some(ch=>occupied.has(ch)))return a;}}return {kind:2,target:-1};}
const sequenceModes=['compact','accordion','expanded'];
let sequenceMode='accordion',cueViews=[],loadedSequenceKey='';
let openCues=new WeakSet();
try {
  const saved=localStorage.getItem('dmx-show-builder-view');
  if(sequenceModes.includes(saved))sequenceMode=saved;
} catch {}
const sequenceToolbar=document.createElement('div');
sequenceToolbar.className='sequence-toolbar';
sequenceToolbar.innerHTML=`<label class="sequence-mode">View <select id="sequenceView"><option value="compact">Compact</option><option value="accordion">Accordion</option><option value="expanded">Expanded</option></select></label>
<button id="sequenceExpand" class="secondary" type="button">Expand all</button>
<button id="sequenceCollapse" class="secondary" type="button">Collapse all</button>`;
sequenceToolbar.append($('sequenceTotal'));
$('sequenceSteps').before(sequenceToolbar);
$('sequenceView').value=sequenceMode;
const pinnedHeader=document.querySelector('.pinned-header');
if(pinnedHeader&&typeof ResizeObserver==='function')new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--sequence-sticky-top',pinnedHeader.offsetHeight+'px');
}).observe(pinnedHeader);
function changeSequenceView(mode){
  sequenceMode=mode;
  $('sequenceView').value=mode;
  try{localStorage.setItem('dmx-show-builder-view',mode);}catch{}
}
function setAllCues(open){
  changeSequenceView(open?'expanded':'compact');
  for(const view of cueViews)setCueOpen(view,open);
  renderSequenceState();
}
$('sequenceExpand').onclick=()=>setAllCues(true);
$('sequenceCollapse').onclick=()=>setAllCues(false);
$('sequenceView').onchange=()=>{
  const mode=$('sequenceView').value;
  if(mode==='accordion')changeSequenceView(mode);else setAllCues(mode==='expanded');
};
function sequenceChanged(){
  sequenceDirty=true;
  updateCueSummaries();
  renderSequenceState();
  librarySaveState();
  if(typeof renderShowTimeline==='function')renderShowTimeline();
}
function loadSequence(){
  const show=studioData?.sequences?.[sequenceIndex];
  const sameSlot=loadedSequenceKey.startsWith(sequenceIndex+':');
  const previouslyOpen=sameSlot?sequenceSteps.map(cue=>openCues.has(cue)):[];
  loadedSequenceKey=sequenceIndex+':'+JSON.stringify(show);
  $('sequenceName').value=show?.name||'';
  sequenceSteps=(show?.steps||[]).map(normalizeCue);
  openCues=new WeakSet(sequenceSteps.filter((_,index)=>previouslyOpen[index]));
  sequenceDirty=false;
  renderSequenceSteps();
  if(typeof renderShowTimeline==='function'&&studioData)renderShowTimeline();
}
function renderSequences(){
  slots('sequenceSlot',studioData?.sequences||[]);
  if(!sequenceDirty&&loadedSequenceKey!==sequenceIndex+':'+JSON.stringify(studioData?.sequences?.[sequenceIndex]))loadSequence();
  else renderSequenceState();
}
function insertCue(index,cue={seconds:60,description:'',actions:[nextSequenceAction()]}){
  if(sequenceSteps.length>=16)return;
  const next=normalizeCue(cue);
  sequenceSteps.splice(index,0,next);
  if(sequenceMode==='compact')changeSequenceView('accordion');
  openCues.add(next);
  renderSequenceSteps();sequenceChanged();
  cueViews[index].description.focus();
}
function cueButton(content,label,handler,disabled=false){
  const button=document.createElement('button');
  Object.assign(button,{type:'button',className:'secondary',title:label});
  button.append(content);
  button.setAttribute('aria-label',label);
  button.dataset.edgeDisabled=disabled?'1':'0';
  button.onclick=handler;
  return button;
}
function setCueOpen(view,open){
  if(open)openCues.add(view.cue);else openCues.delete(view.cue);
  view.row.classList.toggle('is-open',open);
  view.toggle.setAttribute('aria-expanded',String(open));
  view.description.hidden=view.editor.hidden=view.body.hidden=!open;
  view.summary.hidden=view.duration.hidden=open;
  if(open&&!view.hint)renderCueActions(view);
}
function updateCueSummaries(){
  let start=0,valid=true;
  for(const {cue,summary,description,starts,duration,count} of cueViews){
    starts.textContent=valid?showTime(start):'--:--';
    const cueValid=cue.seconds>=1&&cue.seconds<=3600;
    duration.textContent=cueValid?showTime(cue.seconds):'--:--';
    count.textContent=cue.actions.length+' '+(cue.actions.length===1?'action':'actions');
    const suggested=cue.actions.map(a=>sequenceList(a.kind)?.[a.target]?.name).filter(Boolean).join(' + ');
    summary.textContent=cue.description.trim()||suggested||'Choose an action';
    summary.title=summary.textContent;
    description.placeholder=suggested||'Description (optional)';
    valid&&=cueValid;
    if(cueValid)start+=cue.seconds;
  }
  $('sequenceTotal').textContent=sequenceSteps.length+' '+(sequenceSteps.length===1?'step':'steps')+' · '+(valid?showTime(start):'Check durations');
}
function renderCueActions(view){
  const {cue,index,body}=view,i=index+1;
  body.replaceChildren();
  const columns=document.createElement('div');
  columns.className='sequence-action cue-column-headings';
  columns.setAttribute('aria-hidden','true');
  columns.innerHTML='<span></span><span>Type</span><span>Item</span><span></span>';
  body.append(columns);
  for(const [j,a] of cue.actions.entries()){
    const row=document.createElement('div');row.className='sequence-action';
    const number=document.createElement('span');number.className='action-number';number.textContent=j+1;
    const kind=document.createElement('select');
    for(const [label,value] of [['Scene',1],['Chase',2],['Movement',3]])kind.append(new Option(label,value));
    kind.value=a.kind;kind.setAttribute('aria-label',`Step ${i} action ${j+1} type`);
    const target=document.createElement('select');
    (sequenceList(a.kind)||[]).forEach((item,k)=>{if(item)target.append(new Option((k+1)+' · '+item.name,k));});
    if(!sequenceList(a.kind)?.[a.target])target.append(new Option('Choose an item',-1));
    target.value=a.target;target.setAttribute('aria-label',`Step ${i} action ${j+1} item`);
    kind.onchange=()=>{
      a.kind=Number(kind.value);a.target=sequenceList(a.kind)?.findIndex(Boolean)??-1;
      renderCueActions(view);sequenceChanged();body.querySelectorAll('select')[j*2].focus();
    };
    target.onchange=()=>{a.target=Number(target.value);sequenceChanged();};
    const remove=cueButton(stageIcon('remove'),`Remove action ${j+1} from step ${i}`,()=>{
      cue.actions.splice(j,1);renderCueActions(view);sequenceChanged();
    },cue.actions.length===1);
    row.append(number,kind,target,remove);body.append(row);
  }
  const footer=document.createElement('div');footer.className='cue-footer';
  const add=cueButton('+ Add action','Add action to step '+i,()=>{
    if(cue.actions.length>=4)return;
    cue.actions.push(nextSequenceAction(cue));renderCueActions(view);sequenceChanged();
  },cue.actions.length>=4);
  add.className='inline-add add-cue-action';
  view.hint=document.createElement('p');view.hint.className='muted cue-channel-status';view.hint.setAttribute('role','status');
  footer.append(add,view.hint);body.append(footer);
}
function renderSequenceSteps(){
  const list=$('sequenceSteps'),fragment=document.createDocumentFragment();
  cueViews=sequenceSteps.map((cue,index)=>{
    const i=index+1,row=document.createElement('div'),head=document.createElement('div'),body=document.createElement('div');
    row.className='show-cue layered-cue';head.className='cue-head';body.className='cue-body';body.id='cue-body-'+i;
    const toggle=cueButton(stageIcon('expand'),'Toggle step '+i,()=>{
      changeSequenceView('accordion');setCueOpen(view,!openCues.has(cue));renderSequenceState();
    });
    toggle.className='secondary cue-toggle';toggle.setAttribute('aria-controls',body.id);
    const number=document.createElement('strong');number.textContent='Step '+String(i).padStart(2,'0');
    const starts=document.createElement('time');starts.className='cue-start';starts.title='Start time in show';
    const summary=document.createElement('span');summary.className='cue-summary';
    const description=document.createElement('input');
    Object.assign(description,{type:'text',maxLength:48,placeholder:'Description (optional)',value:cue.description,className:'cue-description'});
    description.setAttribute('aria-label','Step '+i+' description');
    description.oninput=()=>{cue.description=description.value;sequenceChanged();};
    const duration=document.createElement('time');duration.className='cue-summary-duration';duration.title='Step duration';
    const editor=document.createElement('div');editor.className='cue-duration';editor.title='Duration (minutes:seconds)';
    const minutes=document.createElement('input'),seconds=document.createElement('input');
    for(const [input,max,label,value] of [[minutes,60,'minutes',Math.floor(cue.seconds/60)],[seconds,59,'seconds',cue.seconds%60]]){
      Object.assign(input,{type:'number',min:0,max,step:1,value:value<0?'':String(value).padStart(2,'0')});
      input.setAttribute('aria-label','Step '+i+' '+label);
    }
    editor.append(minutes,document.createTextNode(':'),seconds);
    minutes.oninput=seconds.oninput=()=>{
      cue.seconds=minutes.value===''||seconds.value===''||!minutes.validity.valid||!seconds.validity.valid?-1:Number(minutes.value)*60+Number(seconds.value);
      sequenceChanged();
    };
    minutes.onblur=seconds.onblur=e=>{
      if(e.target.value!==''&&e.target.validity.valid)e.target.value=String(Number(e.target.value)).padStart(2,'0');
    };
    const count=document.createElement('span');count.className='cue-count';
    const actions=document.createElement('div');actions.className='cue-actions';
    const move=delta=>{
      [sequenceSteps[index+delta],sequenceSteps[index]]=[cue,sequenceSteps[index+delta]];
      renderSequenceSteps();sequenceChanged();
    };
    actions.append(cueButton(stageIcon('up'),'Move step up '+i,()=>move(-1),index===0),
      cueButton(stageIcon('down'),'Move step down '+i,()=>move(1),index===sequenceSteps.length-1),
      cueButton(stageIcon('copy'),'Duplicate step '+i,()=>insertCue(i,cue),sequenceSteps.length>=16),
      cueButton(stageIcon('remove'),'Remove step '+i,()=>{sequenceSteps.splice(index,1);renderSequenceSteps();sequenceChanged();}));
    head.append(toggle,number,starts,summary,description,duration,editor,count,actions);
    head.onclick=e=>{if(!e.target.closest('button,input,.cue-duration'))toggle.click();};
    row.append(head,body);fragment.append(row);
    const view={cue,index,row,toggle,starts,summary,description,duration,editor,count,body};
    setCueOpen(view,sequenceMode==='expanded'||sequenceMode==='accordion'&&openCues.has(cue));
    if(i<sequenceSteps.length){
      const insert=cueButton('+ Insert step','Insert step after step '+i,()=>insertCue(i),sequenceSteps.length>=16);
      insert.className='inline-add cue-insert';fragment.append(insert);
    }
    return view;
  });
  list.replaceChildren(fragment);updateCueSummaries();renderSequenceState();
}
function renderSequenceState(){
  const active=state?.studio?.playbacks?.find(l=>l.kind==='sequence'),locked=!online||studioBusy||['show','scheduled'].includes(state?.mode)||state?.schedule?.armed||state?.schedule?.active,stored=studioData?.sequences?.[sequenceIndex];
  for(const {cue,hint} of cueViews){
    if(!hint)continue;
    const issue=sequenceIssues(cue),mask=new Set(cue.actions.flatMap(a=>[...sequenceMask(a)]));
    hint.textContent=issue||cue.actions.length+' '+(cue.actions.length===1?'action':'actions')+' · '+mask.size+' channels · start together';
    hint.classList.toggle('has-conflict',!!issue);
  }
  $('sequenceName').disabled=locked;$('addCue').disabled=locked||sequenceSteps.length>=16||!studioData?.scenes?.some(Boolean)&&!studioData?.shows?.some(Boolean);
  for(const el of $('sequenceSteps').querySelectorAll('input,select,button'))el.disabled=!el.classList.contains('cue-toggle')&&(locked||el.dataset.edgeDisabled==='1');
  $('updateSequence').disabled=locked||!sequenceDirty||!sequenceReady();$('updateSequence').textContent=(stored?'Update show':'Add show')+(sequenceDirty?' *':'');$('discardSequence').disabled=studioBusy||!sequenceDirty;$('deleteSequence').disabled=locked||!stored;
  for(const id of ['playSequence','assignSequence'])$(id).disabled=locked||state?.mode!=='manual'||sequenceDirty||!stored;
  $('exportSequence').disabled=!online||studioBusy||sequenceDirty||!stored;$('importSequence').disabled=locked||sequenceDirty;
  $('pauseSequence').disabled=!online||studioBusy||!active||state?.schedule?.armed||state?.schedule?.active;$('pauseSequence').textContent=active?.paused?'Resume':'Pause';$('stopSequence').disabled=!online||studioBusy||!active||state?.schedule?.active||state?.schedule?.armed;
  $('sequenceDraftStatus').textContent=sequenceDirty?(sequenceReady()?'Draft not applied · Update show or Discard draft':'Enter a name, select valid items and use 1 second–60 minutes per step'):locked?'Stop playback and disarm the schedule before editing.':'Steps play in order · show takes over all output · ends with output off';
  $('sequencePlaybackStatus').textContent=active?(studioData?.sequences?.[active.target]?.name||'Show')+' · '+(active.paused?'Paused':'Playing')+' · step '+(active.step+1)+' · '+showTime(Math.ceil((active.remainingMs||0)/1000))+' remaining':'No show active';
}
$('sequenceSlot').onchange=()=>{if(sequenceDirty&&!confirm('Discard this show draft?')){$('sequenceSlot').value=sequenceIndex;return;}sequenceIndex=Number($('sequenceSlot').value);loadSequence();librarySaveState();};
$('sequenceName').oninput=sequenceChanged;
$('addCue').onclick=()=>insertCue(sequenceSteps.length);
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

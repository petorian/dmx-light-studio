'use strict';
window.SetupViews ??= {};
window.SetupViews.fixtures=(root,context)=>{
  const $=id=>id==='save'?context.saveButton:id==='fixtureDraftStatus'?context.libraryStatus:root.getElementById(id), F=FixtureProfiles;
  let editorBase='',patchBase='',profileKind='idle',profileTargetBase='',lastAppliedProfile=-1;
  const patchValue=()=>JSON.stringify(['slot','name','profile','address'].map(id=>$(id).value));
  const profileDirty=()=>!!draft&&JSON.stringify(editorValue())!==editorBase;
  const patchDirty=()=>!!catalog&&!!patchBase&&patchValue()!==patchBase;
  const drafts=()=>profileDirty()||patchDirty();
  window.addEventListener('beforeunload',event=>{if(drafts()||state?.studio.dirty){event.preventDefault();event.returnValue='';}});
  let csrf='',state=null,catalog=null,profiles=[],revision=-1,busy=false,qlc=null,draft=null,controlIndex=0,liveRows=[],queue=new Map(),flushTimer=null,flushing=false,online=false;
  let suggestPatchAddress=false;
  installHelpIcons(root);
  const addFixture=document.createElement('button');
  Object.assign(addFixture,{id:'newFixture',type:'button',className:'secondary',textContent:'+ Add fixture',disabled:true});
  const fixtureTools=document.createElement('div');
  fixtureTools.className='create-group';
  const fixtureCapacity=document.createElement('span');
  fixtureCapacity.className='badge';
  fixtureTools.append(fixtureCapacity,addFixture);
  const patchHead=$('patch').querySelector('.panel-head');
  patchHead.classList.add('library-head');
  patchHead.append(fixtureTools);
  const occupancy=document.createElement('div');occupancy.className='dmx-occupancy';occupancy.setAttribute('role','img');const occupancyLabel=document.createElement('p');occupancyLabel.className='dmx-occupancy-caption';$('patchList').before(occupancy,occupancyLabel);
  const conflict=document.createElement('div');conflict.className='patch-conflict';conflict.hidden=true;
  conflict.innerHTML='<p><span aria-hidden="true">⚠</span> <span id="patchProblem" role="status"></span></p><button type="button" class="secondary" id="useFreeAddress">Use next free address</button>';
  const addressField=$('address');
  const addressGroup=document.createElement('div');
  addressField.closest('label').before(addressGroup);
  addressGroup.append(addressField.closest('label'),conflict);
  addressField.setAttribute('aria-describedby','patchProblem');
  function ranges(exclude=-1){return (catalog?.fixtures||[]).flatMap((f,i)=>f&&i!==exclude&&profiles[f.profile]?[{first:f.address,last:f.address+profiles[f.profile].channels.length-1,name:f.name}]:[]).sort((a,b)=>a.first-b.first);}
  function firstFree(size,exclude=-1){if(!size)return 0;let address=1;for(const r of ranges(exclude)){if(address+size-1<r.first)break;address=Math.max(address,r.last+1);}return address+size-1<=512?address:0;}
  function patchProblem(){const p=profiles[Number($('profile').value)],address=Number($('address').value);if(!p)return '';if(!Number.isInteger(address)||address<1||address>512)return 'Enter a start address from 1 to 512.';const end=address+p.channels.length-1;if(end>512)return 'This fixture extends beyond DMX channel 512.';const match=ranges(Number($('slot').value)).find(r=>address<=r.last&&end>=r.first);return match?`DMX ${address}–${end} overlaps ${match.name} (${match.first}–${match.last}).`:'';}
  function suggestAddress(){const address=firstFree(profiles[Number($('profile').value)]?.channels.length,Number($('slot').value));$('address').value=address||'';patchHint();}
  $('useFreeAddress').onclick=()=>{suggestAddress();buttons();addressField.focus();};
  addFixture.onclick=()=>{if(patchDirty()&&!confirm('Discard this fixture draft?'))return;const index=catalog.fixtures.findIndex(f=>!f);if(index<0)return;$('slot').value=index;fillPatch();suggestPatchAddress=true;suggestAddress();buttons();$('name').focus();};
  function status(message,error=false){$('status').hidden=!error;$('status').textContent=message;$('status').className=error?'error':'';}
  async function get(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(r.status===401?'Sign in again and reopen Fixtures.':'Controller unavailable');return r.json();}
  async function command(data,refresh=true,quiet=false){const r=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:JSON.stringify(data)});if(!r.headers.get('Content-Type')?.includes('application/json'))throw Error('Session expired. Sign in again and reopen Fixtures.');const result=await r.json();if(!r.ok)throw Error(result.message||'Command rejected');if(refresh)await reload();else{state=await get('/api/state');renderState();}if(!quiet)status(data.action==='save'?'Library saved.':'Updated. Save library to keep changes after restart.');}
  async function work(fn){if(busy)return;busy=true;buttons();try{await fn();}catch(e){status(e.message,true);}finally{busy=false;buttons();}}
  function buttons(){$('editor').inert=busy;for(const id of ['applyPatch','remove','applyProfile','deleteProfile','defaults','manual'])$(id).disabled=busy||!online||!csrf; if(context.visible()){$('save').disabled=busy||!online||!state?.studio.dirty; $('save').textContent=context.librarySaveLabel?.(!!state?.studio.dirty)||(state?.studio.dirty?'Save library':'Saved');$('fixtureDraftStatus').textContent=context.libraryStatusText(!!state?.studio.dirty);}$('defaults').disabled=busy||!online||state?.mode!=='manual'||!catalog?.fixtures[controlIndex];$('manual').disabled=busy||!online||state?.mode==='manual';profileActions();$('applyPatch').textContent=catalog?.fixtures[Number($('slot').value)]?'Update fixture':'Add fixture';$('applyPatch').disabled=busy||!online||!csrf||$('profile').selectedIndex<0||!!patchProblem();$('remove').disabled=busy||!online||!catalog?.fixtures[Number($('slot').value)];addFixture.disabled=busy||!online||!catalog?.fixtures.some(f=>!f)||!profileChoices().length;addFixture.title=!catalog?.fixtures.some(f=>!f)?'All eight fixtures are assigned':'Choose the next free fixture and a fitting DMX address';}
  function profileActions(){
    const index=$('loadProfile').selectedIndex<0?-1:Number($('loadProfile').value),selected=profiles[index],free=profiles.filter((p,i)=>i>=3&&!p).length,linked=catalog?.fixtures.filter(f=>f?.profile===index).map(f=>f.name)||[];
    $('load').disabled=busy||!online||index<3||!selected;$('copyProfile').disabled=busy||!online||!selected||!free;$('new').disabled=busy||!online||!free;$('import').disabled=busy||!online||!free;
    const hint=$('profileChoiceHint'),legacy=index<3;
    const key=JSON.stringify([index,linked,selected?.channels.length,selected?.reviewed,selected?.verified]);
    if(hint.dataset.key!==key){
      hint.dataset.key=key;
      hint.replaceChildren();
      if(!selected)hint.textContent='Choose a profile or create one.';
      else{
        const status=document.createElement('strong'),usage=document.createElement('span');
        status.textContent=[legacy?'Legacy · Read-only':'Editable',selected.channels.length+' ch',
          selected.reviewed||selected.verified?'Reviewed':'Manual only'].join(' · ');
        usage.textContent=linked.length?'In use · '+linked.join(', '):'Unused';
        const action=legacy?'Create copy to edit. Legacy profiles cannot be deleted here.':
          linked.length?'Unpatch linked fixtures before deleting. Create copy for a separate layout.':'Edit profile to change or delete it.';
        hint.append(status,usage,document.createTextNode(action));
      }
    }
    $('profileCapacity').textContent=(profiles.length-3-free)+' / '+(profiles.length-3)+' custom profiles used'+(!free?' · remove an unused profile to create or import another.':'.');
    $('applyProfile').textContent=profileKind==='edit'?'Update profile':'Add profile';$('applyProfile').disabled=busy||!online||profileKind==='idle'||(profileKind==='edit'&&!profileDirty());$('deleteProfile').hidden=profileKind!=='edit';const editorUsed=catalog?.fixtures.some(f=>f?.profile===Number($('profileSlot').value)+3);$('deleteProfile').disabled=busy||!online||!!editorUsed;$('deleteProfile').title=editorUsed?'Remove fixtures using this profile before deleting it.':'';
  }
  function freeProfile(){const index=profiles.findIndex((p,i)=>i>=3&&!p);if(index<3)throw Error('All custom profiles are occupied. Edit an existing profile or remove an unused one first.');return index-3;}
  function openProfile(item,kind,index,pending=false){
    profileKind=kind;$('profileSlot').value=index;profileTargetBase=JSON.stringify(profiles[index+3]||null);setDraft(item,pending);$('profileEditorPanel').hidden=false;$('profileNextStep').hidden=true;
    $('profileEditorTitle').textContent=kind==='edit'?'Edit profile':kind==='copy'?'Create a copy':kind==='import'?'Review imported profile':'Create profile';
    $('profileEditorHint').textContent=kind==='edit'?'Editing '+item.model+' · Update profile applies your changes. Save library keeps them after restart.':'This becomes a new custom profile. Review the channels, choose Add profile, then assign it to a fixture.';buttons();
  }
  function editProfile(copy=false){try{
    if(profileDirty()&&!confirm('Discard this profile draft?'))return;const index=$('loadProfile').selectedIndex<0?-1:Number($('loadProfile').value),p=profiles[index];if(!p)return;if(!copy&&index<3)return;const slot=copy?freeProfile():index-3;
    const item={manufacturer:p.manufacturer,model:p.model,mode:p.mode,reviewed:copy?false:!!p.reviewed,channels:p.channels.map(c=>({name:c.name,function:F.functions.includes(c.function)?c.function:'generic',default:c.default??0,fade:F.intensity(c.function)&&c.fade!==false,...(c.blackout!==undefined?{blackout:c.blackout}:{}),...(c.ranges?.length?{ranges:structuredClone(c.ranges)}:{}),...(c.group?{group:c.group}:{}),...(F.position(c)?{position:structuredClone(F.position(c))}:{})}))};
    if(copy){let name=item.model;while(new TextEncoder().encode(name+' copy').length>48)name=Array.from(name).slice(0,-1).join('');item.model=name+' copy';}
    openProfile(item,copy?'copy':'edit',slot,copy);
  }catch(e){status(e.message,true);}}
  const profileName=p=>`${p.manufacturer} ${p.model} · ${p.mode}`;
  // Keep stored profile IDs stable: slot 1 is a legacy definition, not a new-fixture template.
  const profileChoices=(legacy=false)=>profiles.flatMap((p,i)=>!p||(i===1&&!legacy)||([0,2].includes(i)&&!catalog.fixtures.some(f=>f?.profile===i))?[]:[[i===0?'Ayra Q-Par 6 · 4CH RGBW (legacy)':i===2?'Ayra Q-Par 6 · 7CH RGBW (legacy)':i===1?'Legacy 23CH · existing fixture':profileName(p),i]]);
  function options(el,items,selected){el.replaceChildren();items.forEach(([label,value])=>el.append(new Option(label,value)));el.value=String(selected);if(el.selectedIndex<0)el.selectedIndex=0;}
  function fillPatch(){suggestPatchAddress=false;$('profileAssignHint').hidden=true;const f=catalog?.fixtures[Number($('slot').value)];options($('profile'),profileChoices(f?.profile===1),f?.profile??$('profile').value);$('name').value=f?.name||'';$('profile').value=f?.profile??$('profile').options[0]?.value;$('address').value=f?.address||1;patchHint();patchBase=patchValue();}
  function patchHint(){const p=profiles[Number($('profile').value)];$('patchHint').textContent=p?`${p.channels.length} channels · ${p.reviewed||p.verified?'Available for scenes/chases':'Manual channels only until this custom profile is reviewed'}. Set the same channel mode and address on the device.`:'Choose a profile.';const problem=patchProblem(),free=firstFree(p?.channels.length,Number($('slot').value));conflict.hidden=!problem;addressField.setAttribute('aria-invalid',String(!!problem));$('patchProblem').textContent=problem+(problem&&!free?' No free range fits this profile.':'');$('useFreeAddress').hidden=!free;}
  function renderCatalog(){
    fixtureCapacity.textContent=catalog.fixtures.filter(Boolean).length+' / '+catalog.fixtures.length+' used';
    const slot=$('slot').value,profile=$('profile').value,load=$('loadProfile').value;
    const occupied=ranges();occupancy.replaceChildren();for(const r of occupied){const segment=document.createElement('span');segment.style.left=(r.first-1)*100/512+'%';segment.style.width=(r.last-r.first+1)*100/512+'%';segment.title=r.name+' · DMX '+r.first+'–'+r.last;occupancy.append(segment);}occupancyLabel.textContent=occupied.reduce((n,r)=>n+r.last-r.first+1,0)+' / 512 DMX channels patched';occupancy.setAttribute('aria-label',occupancyLabel.textContent);
    options($('slot'),catalog.fixtures.map((f,i)=>[`Slot ${i+1} · ${f?.name||'empty'}`,i]),slot);
    options($('profile'),profileChoices(catalog.fixtures[Number(slot)]?.profile===1),profile);
    options($('loadProfile'),profileChoices().map(([label,i])=>[i<3?label:`Custom ${i-2} · ${label}`,i]),load);
    const customSlot=$('profileSlot').value;options($('profileSlot'),Array.from({length:profiles.length-3},(_,i)=>[`Custom ${i+1} · ${profiles[i+3]?profileName(profiles[i+3]):'empty'}`,i]),customSlot);
    $('patchList').replaceChildren();catalog.fixtures.forEach((f,i)=>{if(!f)return;const card=document.createElement('div');card.className='card';const title=document.createElement('strong');title.textContent=f.name;const info=document.createElement('small');info.textContent=`${String(f.address).padStart(3,'0')}–${String(f.address+profiles[f.profile].channels.length-1).padStart(3,'0')} · ${profiles[f.profile].mode}`;const button=document.createElement('button');button.className='secondary';button.textContent='Select';button.onclick=()=>{if(patchDirty()&&!confirm('Discard this fixture draft?'))return;$('slot').value=i;fillPatch();$('controlFixture').value=i;controlIndex=i;renderChannels();};card.append(title,info,button);$('patchList').append(card);});
    options($('controlFixture'),catalog.fixtures.flatMap((f,i)=>f?[[f.name,i]]:[]),controlIndex);controlIndex=Number($('controlFixture').value);renderChannels();if(!patchDirty())fillPatch();
  }
  async function reload(){const [data,defs,s]=await Promise.all([get('/api/studio'),get('/api/profiles'),get('/api/state')]);catalog=data;profiles=defs;state=s;revision=s.studio.revision;online=true;renderCatalog();renderState();}
  function renderState(){if(!state)return;$('controlHint').textContent=state.mode==='manual'?(state.blackout?'Manual · values can be edited while blackout is active.':'Manual · channel changes are sent immediately.'):'Choose Manual before changing channel values.';
    liveRows.forEach(row=>{const f=catalog.fixtures[controlIndex];if(!f)return;const c=f.address+row.offset-1;for(const el of [row.slider,row.number]){el.disabled=!online||state.mode!=='manual';if(root.activeElement!==el&&!queue.has(row.offset)&&!flushing)el.value=state.web[c];}row.actual.textContent=`Out ${state.output[c]}`;const range=(row.channel.ranges||[]).find(r=>state.web[c]>=r.min&&state.web[c]<=r.max);row.range.textContent=range?`${range.min}–${range.max}: ${range.name}`:'';});buttons();}
  function renderChannels(){liveRows=[];$('channels').replaceChildren();const fixture=catalog.fixtures[controlIndex];if(!fixture)return;const p=profiles[fixture.profile];p.channels.forEach((channel,offset)=>{if(channel.function==='trigger')return;const row=document.createElement('div');row.className='channel';const title=document.createElement('h3');title.textContent=`${offset+1}. ${channel.name} · DMX ${fixture.address+offset}`;const values=document.createElement('div');values.className='values';const slider=document.createElement('input');Object.assign(slider,{type:'range',min:0,max:255,value:0});slider.setAttribute('aria-label',`${fixture.name} ${channel.name}`);const number=document.createElement('input');Object.assign(number,{type:'number',min:0,max:255,value:0});number.setAttribute('aria-label',`${channel.name} value`);const actual=document.createElement('small'),range=document.createElement('p');range.className='muted';values.append(slider,number,actual);row.append(title,values,range);$('channels').append(row);const change=e=>{const value=Number(e.target.value);if(e.target.value===''||!Number.isInteger(value)||value<0||value>255)return;slider.value=number.value=value;queue.set(offset,value);clearTimeout(flushTimer);flushTimer=setTimeout(flush,75);};slider.oninput=number.oninput=change;liveRows.push({slider,number,actual,range,offset,channel});});renderState();}
  async function flush(){if(flushing||!queue.size||busy)return;flushing=true;const [offset,value]=queue.entries().next().value;queue.delete(offset);try{await command({action:'fixtureChannel',index:controlIndex,channel:offset,value},false,true);}catch(e){queue.clear();status(e.message,true);}finally{flushing=false;if(queue.size)flushTimer=setTimeout(flush,30);}}
  function editorValue(){return{manufacturer:$('manufacturer').value,model:$('model').value,mode:$('mode').value,reviewed:$('reviewed').checked,channels:draft.channels};}
  function size(){const count=new TextEncoder().encode(JSON.stringify(editorValue())).length;$('size').textContent=`${draft.channels.length} / 32 channels`;$('size').title=`${count}/3500 bytes`;$('addChannel').disabled=draft.channels.length>=32;$('removeChannel').disabled=draft.channels.length<=1;}
  function input(labelText,value,type,change){const label=document.createElement('label');label.textContent=labelText;const el=document.createElement('input');el.type=type;el.value=value;if(type==='number'){el.min=0;el.max=255;el.required=true;}else{el.maxLength=48;el.required=true;}el.oninput=()=>{change(type==='number'?(el.value===''?-1:Number(el.value)):el.value);size();};label.append(el);return label;}
  function capabilityEditor(c,i){
    const box=document.createElement('div');box.className='grid';
    const moving=!!F.position(c)||draft.channels.some(t=>t.position?.fine===i+1);
    if(moving&&typeof c.blackout==='number')delete c.blackout;
    const blackoutLabel=document.createElement('label');blackoutLabel.textContent='During blackout';
    const blackout=document.createElement('select');blackout.setAttribute('aria-label',`Channel ${i+1} during blackout`);
    blackout.append(new Option('Automatic · output 0','auto'),new Option('Keep output updating','keep'),new Option('Set DMX value','value'));
    blackout.value=moving?'keep':c.blackout==='keep'?'keep':c.blackout!==undefined?'value':'auto';blackout.disabled=moving;
    const off=input('Blackout DMX value',typeof c.blackout==='number'?c.blackout:0,'number',v=>{c.blackout=v;});off.querySelector('input').setAttribute('aria-label',`Channel ${i+1} blackout DMX value`);off.hidden=blackout.value!=='value';off.querySelector('input').disabled=off.hidden;
    blackout.onchange=()=>{if(blackout.value==='auto')delete c.blackout;else c.blackout=blackout.value==='keep'?'keep':Number(off.querySelector('input').value);off.hidden=blackout.value!=='value';off.querySelector('input').disabled=off.hidden;size();};
    blackoutLabel.append(blackout);box.append(blackoutLabel,off);
    const blackoutHint=document.createElement('small');blackoutHint.textContent=moving?'Position and linked fine channels keep updating.':'Use Keep output for movement speed or continuous rotation. For lights, lasers, shutters or macros, set the DMX value that turns the output off. Automatic uses 0.';box.append(blackoutHint);
    if(['red','green','blue','white'].includes(c.function)){
      const field=input('Color group (optional)',c.group||'','text',v=>{if(v)c.group=v;else delete c.group;});field.querySelector('input').maxLength=24;field.querySelector('input').required=false;box.append(field);
      const hint=document.createElement('small');hint.textContent='Use the same group name for matching R/G/B/W channels, for example Main or Ring. Empty groups are matched by component order.';box.append(hint);
    }
    if(['pan','tilt','position','generic','control'].includes(c.function)){
      const label=document.createElement('label');label.className='check';const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=!!F.position(c);enabled.disabled=['pan','tilt','position'].includes(c.function);label.append(enabled,document.createTextNode('Use as position channel'));box.append(label);
      const settings=document.createElement('div');settings.className='grid';const rebuild=()=>{settings.replaceChildren();if(!enabled.checked)return;const pos=c.position??F.position(c)??{min:0,max:255};
        const update=(key,v)=>{c.position={...pos,...c.position,[key]:v};};settings.append(input('Position minimum',pos.min,'number',v=>update('min',v)),input('Position maximum',pos.max,'number',v=>update('max',v)));
        const fineLabel=document.createElement('label');fineLabel.textContent='Fine channel (optional)';const fine=document.createElement('select');fine.setAttribute('aria-label','Fine channel (optional)');fine.append(new Option('None · 8-bit',0));draft.channels.forEach((t,j)=>{if(j!==i&&['generic','control'].includes(t.function)&&!F.position(t))fine.append(new Option(`${j+1}. ${t.name}`,j+1));});fine.value=pos.fine||0;fine.onchange=()=>{c.position={...pos,...c.position};if(Number(fine.value))c.position.fine=Number(fine.value);else delete c.position.fine;renderEditor();$('editorChannels').children[i].open=true;size();};fineLabel.append(fine);settings.append(fineLabel);};
      enabled.onchange=()=>{if(enabled.checked)c.position={min:0,max:255};else delete c.position;renderEditor();$('editorChannels').children[i].open=true;size();};rebuild();box.append(settings);
    }
    return box;
  }
  function renderEditor(){
    // Channel edits rebuild only channels; metadata inputs own their current draft values.
    $('editorChannels').replaceChildren();
    draft.channels.forEach((c,i)=>{const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent=`${i+1}. ${c.name}`;details.append(summary);if(draft.channels.length===1)details.open=true;const fields=document.createElement('div');fields.className='grid';fields.append(input('Channel name',c.name,'text',v=>{c.name=v;summary.textContent=`${i+1}. ${v}`;}));const label=document.createElement('label');label.textContent='Function';const select=document.createElement('select');F.functions.forEach(f=>select.append(new Option(f,f)));select.value=c.function;label.append(select);fields.append(label,input('Default value',c.default,'number',v=>c.default=v));const fadeLabel=document.createElement('label');fadeLabel.textContent='Transition';const fade=document.createElement('select');fade.append(new Option('Step at end of fade','step'),new Option('Fade smoothly','fade'));fade.value=c.fade?'fade':'step';fade.disabled=!F.intensity(c.function);fade.onchange=()=>{c.fade=fade.value==='fade';size();};select.onchange=()=>{c.function=select.value;if(!F.intensity(c.function)){c.fade=false;fade.value='step';}fade.disabled=!F.intensity(c.function);if(!['red','green','blue','white'].includes(c.function))delete c.group;if(!['pan','tilt','position','generic','control'].includes(c.function))delete c.position;renderEditor();$('editorChannels').children[i].open=true;size();};fadeLabel.append(fade);fields.append(fadeLabel);details.append(fields,capabilityEditor(c,i));
      const ranges=document.createElement('div');const renderRanges=()=>{ranges.replaceChildren();(c.ranges||[]).forEach((r,j)=>{const row=document.createElement('div');row.className='range';for(const key of ['min','max','name']){const el=document.createElement('input');el.type=key==='name'?'text':'number';if(key==='name')el.maxLength=64;else{el.min=0;el.max=255;}el.value=r[key];el.required=true;el.setAttribute('aria-label',`Channel ${i+1} range ${j+1} ${key}`);el.oninput=()=>{r[key]=key==='name'?el.value:el.value===''?-1:Number(el.value);size();};row.append(el);}const remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.append(stageIcon('remove'));remove.setAttribute('aria-label',`Remove range ${j+1}`);remove.onclick=()=>{c.ranges.splice(j,1);renderRanges();size();};row.append(remove);ranges.append(row);});};renderRanges();const add=document.createElement('button');add.type='button';add.className='secondary';add.textContent='Add value range';add.onclick=()=>{c.ranges??=[];if(c.ranges.length>=32)return status('Up to 32 ranges per channel.',true);const start=c.ranges.length?c.ranges.at(-1).max+1:0;c.ranges.push({min:Math.min(start,255),max:255,name:''});renderRanges();size();};details.append(ranges,add);$('editorChannels').append(details);
    });size();
  }
  const blank=()=>({manufacturer:'',model:'',mode:'',reviewed:false,channels:[{name:'Channel 1',function:'generic',default:0,fade:false}]});
  function setDraft(p,pending=false){draft=structuredClone(p);$('manufacturer').value=draft.manufacturer;$('model').value=draft.model;$('mode').value=draft.mode;$('reviewed').checked=draft.reviewed;renderEditor();editorBase=pending?'':JSON.stringify(editorValue());buttons();}
  for(const id of ['manufacturer','model','mode','reviewed'])$(id).oninput=size;
  root.querySelectorAll('[data-tab]').forEach(button=>button.onclick=()=>{button.classList.add('active');for(const panel of ['patch','profiles'])$(panel).hidden=panel!==button.dataset.tab;root.querySelectorAll('[data-tab]').forEach(b=>(b.setAttribute('aria-current',b===button?'page':'false'),b.classList.toggle('active',b===button)));});
  $('slot').onchange=()=>{if(patchBase&&JSON.stringify(JSON.parse(patchValue()).slice(1))!==JSON.stringify(JSON.parse(patchBase).slice(1))&&!confirm('Discard this fixture draft?')){$('slot').value=JSON.parse(patchBase)[0];return;}fillPatch();buttons();};$('profile').onchange=()=>{if(suggestPatchAddress)suggestAddress();else patchHint();buttons();};$('address').oninput=()=>{suggestPatchAddress=false;patchHint();buttons();};
  $('controlFixture').onchange=()=>{queue.clear();controlIndex=Number($('controlFixture').value);renderChannels();};
  $('patchForm').onsubmit=e=>{e.preventDefault();const problem=patchProblem();if(problem){status(problem,true);return;}const index=Number($('slot').value),name=$('name').value;const updating=!!catalog?.fixtures[index];if(!confirm((updating?'Update ':'Add ')+name+'? Blackout will be enabled.'+(updating?' Scene values follow address changes.':'')))return;work(async()=>{await command({action:'fixture',index,name,profile:Number($('profile').value),address:Number($('address').value)});fillPatch();});};
  $('remove').onclick=()=>{const index=Number($('slot').value),fixture=catalog?.fixtures[index];if(fixture&&confirm('Remove '+fixture.name+' and clear its values from every scene? Blackout will be enabled.'))void work(()=>command({action:'deleteFixture',index}));};
  context.hasLocalDrafts=drafts;context.save=()=>work(async()=>{context.setLibrarySaving?.(true);buttons();try{await command({action:'save'});}finally{context.setLibrarySaving?.(false);buttons();}toast(context.libraryStatusText(false));});
  $('defaults').onclick=()=>work(async()=>{if(confirm('Apply all default values to this fixture? This can change the output.'))await command({action:'fixtureDefaults',index:controlIndex},false);});
  async function control(data){const response=await fetch('/api/control',{method:'POST',body:new URLSearchParams({...data,csrf})});if(!response.ok)throw Error('Control command rejected. Reopen this page.');state=await get('/api/state');renderState();}
  $('manual').onclick=()=>work(()=>control({action:'mode',mode:'manual'}));
  $('new').onclick=()=>{try{if(profileDirty()&&!confirm('Discard this profile draft?'))return;openProfile(blank(),'new',freeProfile(),true);}catch(e){status(e.message,true);}};
  $('load').onclick=()=>editProfile(false);$('copyProfile').onclick=()=>editProfile(true);$('loadProfile').onchange=profileActions;
  $('addChannel').onclick=()=>{if(draft.channels.length>=32)return;draft=editorValue();draft.channels.push({name:`Channel ${draft.channels.length+1}`,function:'generic',default:0,fade:false});renderEditor();};
  $('removeChannel').onclick=()=>{if(draft.channels.length<=1||!confirm('Remove the last channel from this draft?'))return;draft=editorValue();draft.channels.pop();renderEditor();};
  $('editor').onsubmit=e=>{e.preventDefault();work(async()=>{const item=F.normalize(editorValue()),index=Number($('profileSlot').value),current=await get('/api/profiles');if(JSON.stringify(current[index+3]||null)!==profileTargetBase)throw Error('This profile changed in another session. Reopen it before updating.');await command({action:'profile',index,item});profileKind='edit';profileTargetBase=JSON.stringify(profiles[index+3]||null);editorBase=JSON.stringify(editorValue());lastAppliedProfile=index+3;$('loadProfile').value=index+3;$('profileEditorTitle').textContent='Edit profile';$('profileEditorHint').textContent='Profile updated in the library. Save library keeps it after restart.';$('profileNextStep').hidden=false;status('Profile updated. Add it to the patch, then Save library.');});};
  $('deleteProfile').onclick=()=>work(async()=>{if(confirm('Delete this custom profile? Profiles in use cannot be deleted.')){await command({action:'deleteProfile',index:Number($('profileSlot').value)});profileKind='idle';setDraft(blank());$('profileEditorPanel').hidden=true;}});
  $('useProfile').onclick=()=>{try{if(lastAppliedProfile<0||!profiles[lastAppliedProfile])return;if(patchDirty()&&!confirm('Discard this fixture draft?'))return;const slot=catalog.fixtures.findIndex(f=>!f);if(slot<0)throw Error('All fixture slots are occupied. Choose an existing fixture under Fixture patch to change its profile.');const address=firstFree(profiles[lastAppliedProfile].channels.length);if(!address)throw Error('There is no free DMX address range for this profile. Adjust the existing fixture patch first.');root.querySelector('[data-tab=patch]').click();$('slot').value=slot;fillPatch();$('profile').value=lastAppliedProfile;let name=profiles[lastAppliedProfile].model;while(new TextEncoder().encode(name).length>24)name=Array.from(name).slice(0,-1).join('');$('name').value=name;$('address').value=address;$('profileAssignHint').hidden=false;patchHint();buttons();$('name').focus();}catch(e){status(e.message,true);}};
  $('export').onclick=()=>{try{const item=F.normalize(editorValue()),url=URL.createObjectURL(new Blob([JSON.stringify({format:'dmx-fixture-profile',schema:1,profile:item},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='dmx-fixture-profile.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){status(e.message,true);}};
  $('import').onchange=async()=>{const file=$('import').files[0];if(!file)return;try{if(file.size>262144)throw Error('File exceeds 256 KiB.');const source=await file.text();if(file.name.toLowerCase().endsWith('.qxf')||source.trimStart().startsWith('<')){qlc=F.qxfDocument(source);options($('qlcMode'),qlc.modes.map((m,i)=>[m.getAttribute('Name'),i]),0);$('qlcModes').hidden=false;status('Choose the exact channel mode used on the fixture, then load it.');}else{const data=JSON.parse(source);if(data.format!=='dmx-fixture-profile'||data.schema!==1)throw Error('Unknown profile JSON format.');if(profileDirty()&&!confirm('Discard this profile draft?'))return;openProfile(F.normalize({...data.profile,reviewed:false}),'import',freeProfile(),true);$('qlcModes').hidden=true;status('Profile imported into the editor. Check the table before applying.');}}catch(e){status(e.message,true);}finally{$('import').value='';}};
  $('convert').onclick=()=>{try{if(profileDirty()&&!confirm('Discard this profile draft?'))return;openProfile(F.convertQxf(qlc.root,Number($('qlcMode').value)),'import',freeProfile(),true);$('qlcModes').hidden=true;status('Fixture mode loaded into the editor. Check function assignments, defaults and transitions before enabling scenes/chases. Unknown functions remain generic. No output has changed.');}catch(e){status(e.message,true);}};
  $('discardProfile').onclick=()=>{if(profileKind==='edit')setDraft(JSON.parse(editorBase));else{profileKind='idle';setDraft(blank());$('profileEditorPanel').hidden=true;}buttons();status('Profile draft discarded.');};
  $('discardPatch').onclick=()=>{fillPatch();buttons();};
  for(const id of ['editor','patchForm'])for(const event of ['input','change','click'])$(id).addEventListener(event,()=>queueMicrotask(buttons));
  EditorActions(root,{edit:['applyPatch','discardPatch'],danger:['remove']});
  EditorActions(root,{edit:['applyProfile','discardProfile'],transfer:['export'],danger:['deleteProfile']});
  setDraft(blank());
  async function receive(s){if(!s||!context.visible())return;state=s;online=context.online();if(s.studio.revision!==revision&&!busy&&!flushing&&!loading){loading=true;try{await reload();}catch(e){status(e.message,true);}finally{loading=false;}}else renderState();}
  let loading=false;
  window.addEventListener('controller-connection',()=>{online=context.online();buttons();});
  window.addEventListener('controller-state',event=>{void receive(event.detail);});
  context.onShow=()=>{void receive(context.state());};
  get('/api/bootstrap').then(async data=>{csrf=data.csrf;await reload();status('Ready. Patch changes and profiles remain in memory until you Save library.');}).catch(e=>status(e.message,true));
};

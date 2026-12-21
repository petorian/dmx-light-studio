'use strict';
// Workspace navigation never sends a control command. Live output and editor
// drafts are separate; switching workspaces keeps both intact.
let networkBusy=false;
let workspace='operate', programPage='scenes', setupPage='fixtures', liveFixture=null, liveFixtureKey='', genericRows=[], colorGroupKey='', liveListsKey='', sourceBusy=false;
const uxHelp={
  network:['Network modes','At power-on the controller tries saved Wi-Fi for up to 30 seconds. Flashing blue means connecting; solid blue means Wi-Fi client. If the network or a DHCP address is unavailable, the controller starts its standalone hotspot and stays there. It does not keep searching.\n\nSolid amber means hotspot. Join DMX-Light-Studio-xxxxxx and open http://192.168.4.1. Addresses are assigned automatically by DHCP. Keep the connection when your phone says there is no internet. The hotspot password is unchanged. Up to four devices can connect.\n\nHold FRONT for 3 seconds while running: client/connecting switches to hotspot; hotspot retries saved Wi-Fi for 30 seconds. Release the button before repeating. Restarting also retries saved Wi-Fi. The buttons under Setup → Network do the same, and may disconnect this browser. No configuration is erased.\n\nA brief green flash indicates incoming Art-Net; the dominant blue/amber color still identifies the network mode. Red flashing means an error. Factory reset is a separate, confirmed procedure during power-on.'],
  movement:['Movement','Choose a reviewed fixture and its position channels. Wave follows the selected channel order, Together moves every channel in phase, and Alternating offsets every other channel by half a cycle.\n\nFrom and To are 0–255 position endpoints. The fixture profile defines which channels represent position and the allowed range. Fine channels follow automatically with smooth 16-bit output. Channels & advanced lets you choose and order channels. Enable Own endpoints to set a different range or reverse an individual channel. Cycle time is one complete trip there and back. The screen preview is normalized, not a physical angle simulation.\n\nThe screen preview never sends DMX. Preview on lights runs the current draft for ten seconds, then holds the last positions. It can replace overlapping pads. Update movement applies the effect in memory. Save library keeps changes after restart. Assign to pad selects an empty pad without changing its assignment. Movement toggle-off holds the last position. Stop output still clears all DMX values. Blackout suppresses light output while position channels keep updating.'],
  pads:['Live pads','Scenes record only their checked channels. Up to four scene, chase or movement pads with different channels can run together. Starting a pad replaces any active pad with overlapping channels; other channels keep their current values. A complete scene includes all channels and replaces every pad.\n\nPress a Scene, Chase, Movement or Show pad once to start. Press the active pad again to turn it off. A filled pad with ON is active; OFF is inactive. Turning off a scene/chase clears its included channels, so position channels can return to zero. A Movement pad holds its last positions when turned off. Other pads keep playing. Pause all freezes chase and movement time, but continuous effects inside a fixture may keep moving. Stop output clears every DMX channel. Blackout remains independent.\n\nFog pads reserve a patched Fog channel. Hold to spray releases the channel when you let go. Timed pulse stops after the chosen duration or a second tap. Blackout, Stop output and a lost Live connection switch fog off.\n\nTrigger pads pulse the assigned Trigger channel once after Arm and Trigger once.\n\nRunning chases and movements pulse; applied scenes and paused/finished chases stay filled. ON with BLACKOUT means the cue is active while light output is suppressed; position channels keep updating. Set up channel selections under Program → Scenes and pad assignments under Program → Pads. Save library keeps both after restart.'],
  source:['Control source','Manual sends your fixture controls. Art-Net sends received network data. Starting a chase or arming a schedule takes ownership of the universe. Changing workspace does not change the source. Taking over from a chase or schedule stops it and disarms the schedule. Manual takeover starts color values at zero.'],
  blackout:['Blackout','Blackout = Off: press to activate. BLACKOUT ACTIVE: press to release. A slow glow pulses while blackout is active; reduced-motion settings disable this animation. The button changes only after the controller confirms the state.\n\nBlackout uses the patched fixture profiles. Position and linked fine channels keep updating. Other channels use their configured blackout value (0 by default). Under Setup → Fixtures → Profiles, choose Keep output for movement speed/continuous rotation and set the correct off value for lasers, shutters and light macros. Unpatched channels are zeroed. Shared automatic light/movement macros cannot always separate light from motion. A chase or scheduled show continues keeping time. Release restores the current source output, not the values from the moment you pressed blackout.'],
  output:['DMX output monitor','Shows the final DMX values sent to the selected fixture, after intensity and blackout. The color chip approximates the selected RGB/RGBW group. Other fixtures show channel values. This is not feedback from the physical fixture. Disconnected values are last known values.'],
  presets:['Color presets','A color preset changes the selected fixture color group in Manual mode. All color groups applies it to every group on that fixture. Only available color channels change; positions and effects stay unchanged. White is independent of the RGB picker. Presets do not change the control source. Edit names and colors under Program → Color presets.'],
  presetEditing:['Edit color presets','Update preset changes the library in memory. Save library makes all library changes persistent after restart. Use current faders copies the four visible RGBW values. Export/import handles color presets only; a full backup also contains fixtures, scenes and chases.'],
  playback:['Scenes, chases and schedules','A scene is a stored lighting look. A chase plays scenes in order using Fade and Hold times. A schedule starts a saved chase at a calendar time.\n\nSend scene and Start chase operate in Manual mode. Choose Take manual control first when another source owns the output. Pause freezes chase time; Stop clears manual values. A finished chase holds its last scene until stopped.'],
  master:['Manual intensity','Scales intensity/color channels on patched fixtures in Manual and RGBW test modes. It does not scale Art-Net or chase/schedule output. Scenes capture the resulting intensity; applying a scene sets this control to 100%. It is not a universal grand master.'],
  patch:['Fixture setup','Patch each physical fixture to a profile, channel mode and DMX start address. Keep the fixture itself in the same mode and at the same address. Setup → Fixtures is the single general patch editor. Patch changes enable blackout and may move or clear scene values.'],
  scenes:['Scenes','Record channels chooses what this scene controls. Use the shortcuts or check individual channels. Zero values are recorded too; unchecked channels stay untouched.\n\nChoose Add scene to create a scene. To capture new output for an existing scene in Manual, use Record current values. To change the scene by typing DMX values, use Update scene.'],
  chase:['Chase timing','All steps of a chase must include the same channels. Make movement steps with the same movement channels, and color steps with the same color channels. Those chases can run together in Live.\n\nFade interpolates supported colors and dimmers. Other channels change at the end of the fade. Hold keeps the scene before the next step. Save library keeps the applied chase after restart.'],
  schedule:['Schedule','Save schedule stores the plan without arming it. Arm selects the schedule as output source and holds DMX at zero until start. A fresh clock sync from NTP or your browser and a saved library are required. After a restart, synchronize again before arming. Armed and running schedules lock library editing. Changing source disarms the schedule.'],
  fixture:['Selected fixture','Choose a patched fixture to control its available colors and channels.'],
  seven:['7CH parameters','Fixture dimmer scales this example 7CH profile. Strobe and internal program values have device-specific ranges; internal programs can override RGBW. Match the 7CH mode on the physical lamp. Values shown outside Manual are read-only DMX output.']
};
function showHelp(key) {
  let entry=uxHelp[key]; if(!entry)return;
  if(key==='network'&&state?.simulation)entry=['Browser demo','No controller is connected. Wi-Fi and DMX data are simulated in this tab. Reloading resets the example library.'];
  if(key==='fixture'){
    const f=studioData?.fixtures[liveFixture],p=f&&profiles[f.profile];
    const groups=p?FixtureProfiles.colorGroups(p):[];
    entry=[f?'About '+f.name:'Selected fixture',f&&p?`${p.manufacturer} ${p.model} · ${p.mode}\nDMX ${f.address}–${f.address+p.channels.length-1}\n\n${groups.length?'Color groups: '+groups.map(g=>g.name).join(', ')+'.':'This profile has no RGB/RGBW color groups.'}\n\nColor groups are defined in Setup → Fixtures → Profiles → Edit profile. Open each RGB/W channel and give matching components the same Color group name, for example Main or Ring. Update profile, then Save library. Fixtures using the same profile share these group definitions. Built-in examples need Create copy first.\n\nOperate changes only the selected fixture and color group in Manual mode. Channel functions and ranges depend on this profile.`:entry[1]];
  }
  $('helpTitle').textContent=entry[0]; $('helpText').textContent=entry[1];
  if(key==='output'&&state) $('helpText').textContent+='\n\n'+$('monitorFixture').textContent+'\n'+$('previewLabel').textContent+'\n'+$('outputValues').textContent;
  if(!$('helpDialog').open)$('helpDialog').showModal();
}
document.querySelectorAll('[data-info]').forEach(b=>b.addEventListener('click',()=>showHelp(b.dataset.info)));
$('closeHelp').onclick=()=>$('helpDialog').close();
$('helpDialog').addEventListener('click',e=>{if(e.target!==$('helpDialog'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();});
// A single page header owns the title, help and persistence action for every workspace.
for(const [id,title] of [['movementPanel','Movement settings'],['padsEditorPanel','Pad assignments'],['presetEditorPanel','Preset settings'],['showImportPanel','Show file']]){
  const section=$(id),head=section.querySelector(':scope>.panel-head');head.hidden=true;section.classList.remove('panel');section.setAttribute('aria-labelledby','setupTitle');
  const content=document.createElement('article');content.className='panel page-content';const heading=document.createElement('h2');heading.textContent=title;const cardHead=document.createElement('div');cardHead.className='panel-head';cardHead.append(heading);content.append(cardHead);for(const node of [...section.childNodes])if(node!==head)content.append(node);section.append(content);
}
const clearPads=$('clearPads');clearPads.className='danger';$('padsEditorPanel').querySelector('.page-content>.panel-head').append(clearPads);
$('studioPanel').querySelector(':scope>.panel-head').hidden=true;
const scheduleHead=$('schedulePanel').querySelector(':scope>.panel-head');scheduleHead.hidden=true;$('schedulePanel').querySelector('.schedule-clock article').prepend($('clockBadge'));$('pageActions').append($('saveSchedule'));$('saveSchedule').classList.remove('secondary');$('saveSchedule').classList.add('primary');
for(const id of ['saveStudio','savePresets','savePads','saveMovements','saveShowLibrary','libraryState','padLibraryState','movementLibraryState'])$(id).hidden=true;
const sceneName=$('sceneName').closest('label');sceneName.append($('renameScene'));$('renameScene').className='text-action';$('renameScene').textContent='Rename only';sceneName.classList.add('scene-name-field');$('renameScene').title='Update only the name; keep the recorded channel values.';
$('playShow').textContent='Start chase';$('applyScene').title='Send the recorded scene values. This does not record current fader changes.';
$('timeline').after($('addStep'));$('addStep').className='inline-add';$('addStep').title='Add the next scene to this chase';
$('usePresetFaders').closest('.studio-actions').before($('usePresetFaders'));$('usePresetFaders').className='text-action';
const presetTools=document.createElement('details'),presetSummary=document.createElement('summary');presetSummary.textContent='Preset library tools';presetTools.append(presetSummary,$('resetPresets'));$('presetEditorPanel').querySelector('.page-content').append(presetTools);$('resetPresets').className='danger';$('exportPresets').textContent='Export all presets';
EditorActions(document,{edit:['captureScene','discardSceneSelection'],output:['applyScene','assignScene'],transfer:['exportScene'],danger:['deleteScene']});
const chaseActions=EditorActions(document,{edit:['applyShow','discardShow'],output:['playShow','assignShow'],transfer:['exportShow'],danger:['deleteShow']});$('chasesEditor').querySelector('.transport').classList.add('editor-playback');chaseActions.after($('chasesEditor').querySelector('.transport'));
EditorActions(document,{edit:['saveMovement','discardMovement'],output:['previewMovement','assignMovement'],danger:['deleteMovement']});
EditorActions(document,{edit:['updatePad','discardPad']});
EditorActions(document,{edit:['applyPreset','discardPreset'],transfer:['exportPresets'],danger:['deletePreset']});
for(const [id,button] of [['chaseEditStatus','applyShow'],['presetEditStatus','applyPreset']]){
  const status=document.createElement('div');
  status.id=id;status.className='muted editor-change-hint';
  $(button).closest('.editor-actions').before(status);
  $(button).setAttribute('aria-describedby',id);
}
uxHelp.schedule[1]+=' A Show uses its total step duration automatically; a Chase uses the entered duration. Scheduled playback uses its programmed timing independently of Live tempo.';
uxHelp.sequences=['Shows','A Show plays steps in order. Set the duration once per step. Add up to four Scene, Chase or Movement actions; they start together and run for the whole step. Actions must control different DMX channels. Overlap is shown in the editor and rejected by the controller. The total duration is calculated automatically. A chase repeats at 100% speed for its entire step, regardless of its own Loops setting. Each step starts with other channels at zero. Combine a color chase, a movement chase or Movement, and optional dimmer/strobe scenes using separate channel selections. Steps switch directly; chase fades still work inside a step.\n\nStart show takes over the whole universe and replaces active Live pads. At the end, or when stopped, all channels go to zero. A show does not loop. Pause freezes its timeline; effects generated inside a fixture may continue. Assign to pad prepares a toggle pad. Schedule can start a saved Show at a calendar time and uses its total duration.\n\nAdd/Update show applies the steps in memory. Save library keeps changes after restart. Scenes/chases used by a Show cannot be deleted until removed from its steps. Export/import uses the same scene/chase slot references and requires the same fixture patch; use Backup for a complete transfer.'];
uxHelp.system=['System','Change the admin password here. Diagnostics shows firmware, DMX output rate, network and memory status. Factory reset instructions describe the physical confirmation procedure. Changing the admin password signs out all browsers.'];
uxHelp.backup=['Backup','Download the current controller configuration, including unapplied-to-storage library changes. A backup contains the saved Wi-Fi network password; keep it private. Restore checks the file before you confirm replacement and restart.'];
uxHelp.showfiles=['Import show','Choose a show file, check its contents, then import it into empty library slots. The fixture patch must match. Import does not start playback. Save library keeps the imported scenes, chases and pads after restart.'];
uxHelp.operate=['Control','Select a fixture to change its colors and channels in Manual mode. Live values are sent immediately; they are not saved as a scene until recorded under Program. Other control sources display their received or generated output.'];
for(const key of ['scenes','chase','movement','sequences','pads','presetEditing','patch'])if(uxHelp[key])uxHelp[key][1]+='\n\nSave library stores applied changes only. Unapplied editor drafts remain open and are listed next to Save library; use Add/Update in their editor to include them.';
let pageHelpKey='patch';
$('pageHelp').onclick=()=>showHelp(pageHelpKey);
$('setupSaveLibrary').onclick=()=>workspace==='setup'?setupViews.get('fixtures')?.context?.save?.():saveLibrary();
$('pageNetworkSave').onclick=()=>setupViews.get('network')?.host.shadowRoot?.getElementById('saveNetwork').click();
function renderPageHeading(){
  const programming=workspace==='program',setup=workspace==='setup',library=programming&&programPage!=='schedule'||setup&&setupPage==='fixtures';
  $('setupPageHeading').hidden=workspace==='live';$('setupTitle').textContent=programming?{scenes:'Scenes',chases:'Chases',sequences:'Shows',movement:'Movement',pads:'Pads',showfiles:'Import show',presets:'Color presets',schedule:'Schedule'}[programPage]:setup?{fixtures:'Fixtures',network:'Network',system:'System',backup:'Backup'}[setupPage]:'Control';
  pageHelpKey=programming?{scenes:'scenes',chases:'chase',sequences:'sequences',movement:'movement',pads:'pads',showfiles:'showfiles',presets:'presetEditing',schedule:'schedule'}[programPage]:setup?{fixtures:'patch',network:'network',system:'system',backup:'backup'}[setupPage]:'operate';$('pageHelp').setAttribute('aria-label','About '+$('setupTitle').textContent);
  $('setupSaveLibrary').hidden=!library;$('setupLibraryState').hidden=!library;$('saveSchedule').hidden=!programming||programPage!=='schedule';$('pageNetworkSave').hidden=!setup||setupPage!=='network';
  if(programming&&state?.studio)librarySaveState();
}
// Convert explanatory paragraphs into accessible, tappable information buttons.
let helpSerial=0;
document.querySelectorAll('main .fineprint, #studioPanel article>p.muted, #presetEditorPanel>p.muted, #schedulePanel article>p.notice').forEach(p=>{
  if(p.closest('#sevenControls'))return;
  const owner=p.closest('article,section'),head=owner?.querySelector(':scope>.panel-head');
  if(!head)return;
  let button=head.querySelector('[data-info]'),key=button?.dataset.info;
  if(!button){key='detail'+helpSerial++;uxHelp[key]=['About '+(head.querySelector('h1,h2,h3')?.textContent||'this control'),''];button=document.createElement('button');button.type='button';button.className='info inline-info';button.dataset.info=key;button.setAttribute('aria-label',uxHelp[key][0]);button.onclick=()=>showHelp(key);head.append(button);}
  if(!uxHelp[key][1].includes(p.textContent))uxHelp[key][1]+=(uxHelp[key][1]?'\n\n':'')+p.textContent;p.remove();
});
installHelpIcons(document);
$('previous').replaceChildren(stageIcon('previous'));
$('next').replaceChildren(stageIcon('next'));
for(const head of document.querySelectorAll('.panel-head')){const title=head.querySelector('h1,h2,h3'),info=head.querySelector('.info');if(title&&info){const label=document.createElement('div');label.className='heading-label';title.before(label);label.append(title,info);}}

function openWorkspace(next, detail, historyMode='push') {
  if(!['live','operate','program','setup'].includes(next))next='operate';
  if(workspace==='live'&&next!=='live'&&typeof releaseLiveEffects==='function')releaseLiveEffects();
  const page=(next==='setup'&&detail==='overview'?'system':detail)||(next==='setup'?setupPage:programPage),hash='#'+next+(['program','setup'].includes(next)?'/'+page:'');
  if(typeof pendingPadAssignment!=='undefined'&&(next!=='program'||page!=='pads'))pendingPadAssignment=null;
  if(historyMode!=='none'&&location.hash!==hash)history[historyMode==='replace'?'replaceState':'pushState'](null,'',hash);
  $('setupNav').hidden=next!=='setup';if(historyMode!=='none'&&(workspace!==next||(next==='setup'?setupPage:programPage)!==page))window.scrollTo(0,0);
  document.body.classList.toggle('workspace-live',next==='live');
  workspace=next;if(next==='program')programPage=page;if(next==='setup')setupPage=page;
  $('fixturePanel').hidden=next!=='operate';$('setupWorkspace').hidden=next!=='setup'||setupPage!=='system';$('setupViews').hidden=next!=='setup';$('setupNetworkTools').hidden=next!=='setup'||setupPage!=='network';$('setupFixtureTools').hidden=true;$('programTitle').textContent=programPage==='chases'?'Chases':'Scenes';
  $('padLivePanel').hidden=next!=='live';$('padsEditorPanel').hidden=next!=='program'||programPage!=='pads';
  $('programTabs').hidden=next!=='program';$('studioPanel').hidden=next!=='program'||!['scenes','chases'].includes(programPage);
  $('scenesEditor').hidden=programPage!=='scenes';$('chasesEditor').hidden=programPage!=='chases';
  $('sequencesPanel').hidden=next!=='program'||programPage!=='sequences';
  $('movementPanel').hidden=next!=='program'||programPage!=='movement';
  $('showImportPanel').hidden=next!=='program'||programPage!=='showfiles';
  $('presetEditorPanel').hidden=next!=='program'||programPage!=='presets';$('schedulePanel').hidden=next!=='program'||programPage!=='schedule';
  $('channelsPanel').hidden=true;$('diagnostics').hidden=next!=='setup'||setupPage!=='system';tab=next==='operate'?'fixture':next==='program'?'studio':'setup';
  $('subtitle').hidden=true;
  document.querySelectorAll('[data-setup]').forEach(b=>{const selected=b.dataset.setup===setupPage;b.classList.toggle('active',selected);b.setAttribute('aria-current',selected?'page':'false');});
  if(typeof showSetupView==='function')void showSetupView(next==='setup'?setupPage:null);
  document.querySelectorAll('[data-workspace]').forEach(b=>{if(b.dataset.workspace===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  document.querySelectorAll('[data-program]').forEach(b=>{const selected=b.dataset.program===programPage;b.classList.toggle('active',selected);b.setAttribute('aria-current',selected?'page':'false');});
  renderPageHeading();if(state)renderUX();
  if(typeof renderMovement==='function')renderMovement();
}
document.querySelectorAll('[data-workspace]').forEach(b=>b.onclick=()=>openWorkspace(b.dataset.workspace));
document.querySelectorAll('[data-program]').forEach(b=>b.onclick=()=>openWorkspace('program',b.dataset.program));
document.querySelectorAll('[data-setup]').forEach(b=>b.onclick=()=>openWorkspace('setup',b.dataset.setup));
document.querySelectorAll('a[href^="/#setup/"]').forEach(a=>a.onclick=e=>{e.preventDefault();openWorkspace('setup',a.hash.split('/')[1]);});
document.querySelectorAll('[data-open-program]').forEach(b=>b.onclick=()=>openWorkspace('program',b.dataset.openProgram));
$('openChannels').onclick=()=>{$('channelsPanel').hidden=false;tab='channels';renderChannels();$('channelsPanel').scrollIntoView({block:'start',behavior:'smooth'});};
async function switchSource(mode) {
  if(!state||!online||sourceBusy||pending.size||sending||studioBusy||scheduleBusy){toast('Wait until the controller is connected and ready',true);renderUX();return;}
  if(mode===state.mode&&!state.studio.playbacks?.length)return;
  if((['show','scheduled'].includes(state.mode)||state.schedule?.armed||state.schedule?.active||state.studio.playbacks?.length)&&!confirm('Switch source? This stops all active playbacks and disarms the schedule.')){renderUX();return;}
  sourceBusy=true;renderUX();
  try{
    const r=await fetch('/api/control',{method:'POST',credentials:'same-origin',body:new URLSearchParams({action:'mode',mode,csrf})});
    const result=await r.json();if(!r.ok)throw Error(result.message||'Source change rejected');
    apply(await get('/api/state'));
  }catch(e){toast(e.message,true);}finally{sourceBusy=false;renderUX();}
}
$('controlSource').onchange=()=>switchSource($('controlSource').value);$('takeManual').onclick=()=>switchSource('manual');
$('startTest').onclick=()=>switchSource('auto');$('stopTest').onclick=()=>switchSource('manual');
function fillLiveList(id,items) {
  const selected=$(id).value;$(id).replaceChildren();items.forEach((v,i)=>{if(v)$(id).append(new Option(v.name,i));});
  if([...$(id).options].some(o=>o.value===selected))$(id).value=selected;
}
function refreshLiveFixtures() {
  if(!studioData)return;
  const key=JSON.stringify([studioData.fixtures,profiles]);
  if(key!==liveFixtureKey){liveFixtureKey=key;fillLiveList('rgbwFixture',studioData.fixtures);if(liveFixture===null||!studioData.fixtures[liveFixture])liveFixture=studioData.fixtures[state?.studio?.selected]?state.studio.selected:studioData.fixtures.findIndex(Boolean);genericRows=[];colorGroupKey='';}
  if(liveFixture!==null)$('rgbwFixture').value=liveFixture;
  const current=studioData.fixtures[liveFixture];
  if(current&&(current.profile===0||current.profile===2)&&!studioBusy&&studioData.fixtures[state?.studio?.selected]&&liveFixture!==state.studio.selected){liveFixture=state.studio.selected;$('rgbwFixture').value=liveFixture;genericRows=[];}
  const lists=JSON.stringify([studioData.scenes,studioData.shows]);if(lists!==liveListsKey){liveListsKey=lists;fillLiveList('liveScene',studioData.scenes);fillLiveList('liveShow',studioData.shows);}
}
$('rgbwFixture').addEventListener('change',async()=>{
  if(pending.size||sending||studioBusy){$('rgbwFixture').value=liveFixture;return toast('Wait for pending controls before selecting a fixture',true);}
  const selected=Number($('rgbwFixture').value),f=studioData?.fixtures[selected];if(!f)return;
  if(f.profile===0||f.profile===2){if(!await studioCommand({action:'select',index:selected},false)){$('rgbwFixture').value=liveFixture;return;}}
  liveFixture=selected;genericRows=[];colorGroupKey='';recent.delete('rgbw');renderState();
});
function colorTarget(){
  const f=studioData?.fixtures[liveFixture],p=f&&profiles[f.profile];if(!p)return null;
  const groups=FixtureProfiles.colorGroups(p),group=Number($('colorGroup').value)||0,selected=group?groups.filter(g=>g.id===group):groups;
  return selected.length?{f,p,group,groups:selected}:null;
}
$('colorGroup').onchange=()=>{if(pending.size||sending){$('colorGroup').value=$('colorGroup').dataset.selected;return toast('Wait for pending controls before selecting a color group',true);}$('colorGroup').dataset.selected=$('colorGroup').value;recent.delete('rgbw');renderState();};
function renderFixtureColors(f,p,busy){
  const groups=f&&p?FixtureProfiles.colorGroups(p):[],key=JSON.stringify([liveFixture,p]);
  if(key!==colorGroupKey){colorGroupKey=key;$('colorGroup').replaceChildren();groups.forEach(g=>$('colorGroup').append(new Option(g.name,g.id)));if(groups.length>1)$('colorGroup').append(new Option('All color groups',0));$('colorGroup').dataset.selected=$('colorGroup').value;}
  const target=colorTarget(),manual=state.mode==='manual',source=manual?state.web:state.output,parts=['red','green','blue','white'];
  $('colorGroupLabel').hidden=!groups.length;$('colorGroup').disabled=busy;
  $('rgbwFaders').hidden=!target;
  const fullRGB=!!target&&target.groups.every(g=>['red','green','blue'].every(c=>g.channels[c]!==undefined));
  const disabled=busy||!manual;
  $('picker').disabled=disabled||!fullRGB;document.querySelectorAll('.preset').forEach(b=>b.disabled=disabled||!target);
  let mixed=false,values=[0,0,0,0],out=[0,0,0,0];
  for(let i=0;i<4;i++){
    const channels=target?target.groups.flatMap(g=>g.channels[parts[i]]===undefined?[]:[f.address+g.channels[parts[i]]-1]):[];
    const v=channels.map(c=>source[c]),actual=channels.map(c=>state.output[c]);values[i]=v[0]??0;out[i]=actual[0]??0;
    mixed ||= v.some(n=>n!==v[0]);const row=$('rgb'+i).closest('.fader-row');row.hidden=!channels.length;
    for(const id of ['rgb'+i,'num'+i]){const el=$(id);el.disabled=disabled||!channels.length;if(writable('rgbw',el))el.value=values[i];}
  }
  if(fullRGB&&writable('rgbw',$('picker')))$('picker').value='#'+values.slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');
  const dimmers=p?.channels.flatMap((c,i)=>c.function==='dimmer'?[f.address+i-1]:[])||[];
  const closed=target&&dimmers.length&&dimmers.every(c=>source[c]===0);
  $('colorStatus').textContent=!target?'This profile has no RGB/RGBW color group. Use its available channel or fixed-color controls.':!manual?'Color controls are read-only for the current source.':closed?'Fixture dimmer is at zero. Raise the fixture dimmer to see the color.':mixed?'Groups have different values. Controls show the first group; editing a component applies it to all selected groups.':!fullRGB?'This group has no complete RGB mix. Use the available color sliders or presets.':'Picker changes RGB only; White is independent.';
  $('colorGroupHint').textContent=target?'Color control · '+(target.group?target.groups[0].name:'All color groups'):'';
  if(target){const rgb=out.slice(0,3).map(v=>Math.min(255,v+out[3]));$('preview').style.backgroundColor=online?`rgb(${rgb.join(',')})`:'#172234';$('preview').textContent='';$('outputValues').textContent=parts.flatMap((c,i)=>target.groups.some(g=>g.channels[c]!==undefined)?[c[0].toUpperCase()+' '+out[i]]:[]).join(' · ');$('previewLabel').textContent=!online?'Last known output · disconnected':state.blackout?'Blackout · light output suppressed':'DMX output · '+(target.group?target.groups[0].name:'first color group');}
  const choiceKey=JSON.stringify([liveFixture,p]);if($('colorChoices').dataset.key!==choiceKey){$('colorChoices').dataset.key=choiceKey;$('colorChoices').replaceChildren();p?.channels.forEach((c,i)=>{if(c.function!=='colorwheel'||!c.ranges?.length)return;const title=document.createElement('h3');title.textContent=c.name;$('colorChoices').append(title);const buttons=document.createElement('div');buttons.className='presets';c.ranges.forEach(r=>{const b=document.createElement('button');b.className='secondary';b.textContent=r.name;b.dataset.channel=f.address+i;b.dataset.low=r.min;b.dataset.high=r.max;b.onclick=()=>enqueue('ch:'+(f.address+i),{action:'channel',channel:f.address+i,value:r.min});buttons.append(b);});$('colorChoices').append(buttons);});}
  $('colorChoices').querySelectorAll('button').forEach(b=>{b.disabled=disabled;const v=source[Number(b.dataset.channel)-1];b.setAttribute('aria-pressed',String(v>=Number(b.dataset.low)&&v<=Number(b.dataset.high)));});
  $('usePresetFaders').disabled=disabled||!target;
}
const channelColors={red:'#ff6b7b',green:'#61d9aa',blue:'#739cff',white:'#e5e9f4',amber:'#ffc16a',uv:'#b49aff'};
function renderGeneric(f,p) {
  if(!genericRows.length){
    $('genericFixtureControls').replaceChildren();$('fixtureDimmerControls').replaceChildren();$('genericControlsDetails').open=!FixtureProfiles.colorGroups(p).length;
    p.channels.forEach((c,i)=>{
      if(['red','green','blue','white','trigger'].includes(c.function))return;
      const box=document.createElement('div');box.className='generic-channel';box.style.setProperty('--color',channelColors[c.function]||'#b1bbff');
      const label=document.createElement('label');label.htmlFor='generic-'+i;label.textContent=c.name+' · DMX '+(f.address+i);
      const row=document.createElement('div');row.className='generic-values';
      const slider=document.createElement('input');Object.assign(slider,{id:'generic-'+i,type:'range',min:0,max:255});
      const number=document.createElement('input');Object.assign(number,{type:'number',min:0,max:255});number.setAttribute('aria-label',c.name+' value');
      const output=document.createElement('small'),range=document.createElement('small');range.className='muted';
      const change=e=>{const value=inputValue(e.target);if(value===null)return;slider.value=number.value=value;enqueue('ch:'+(f.address+i),{action:'channel',channel:f.address+i,value});};
      slider.oninput=number.oninput=change;row.append(slider,number,output);box.append(label,row,range);$(c.function==='dimmer'?'fixtureDimmerControls':'genericFixtureControls').append(box);genericRows.push({slider,number,output,range,c,channel:f.address+i});
    });
  }
  genericRows.forEach(row=>{
    for(const el of [row.slider,row.number]){el.disabled=!online||state.mode!=='manual';if(writable('ch:'+row.channel,el))el.value=(state.mode==='manual'?state.web:state.output)[row.channel-1];}
    row.output.textContent=online?'Out '+state.output[row.channel-1]:'Out —';const v=Number(row.number.value),range=(row.c.ranges||[]).find(r=>v>=r.min&&v<=r.max);row.range.textContent=range?range.min+'–'+range.max+': '+range.name:'';
  });
}
function activePlaybackLabel(count){return count+' active playback'+(count===1?'':'s');}
function displayedSource(s){
  const count=s.studio.playbacks?.length||0;
  const schedule=s.schedule;
  const labels={manual:'Manual',artnet:'Art-Net',auto:'RGBW test',show:'Live playback',scheduled:'Scheduled show'};
  if(count)labels.show='Live · '+activePlaybackLabel(count);
  else if(s.mode==='show')labels.show=(s.studio.paused?'Paused':s.studio.finished?'Finished':'Chase')+' · '+(studioData?.shows[s.studio.show]?.name||'Playback')+' · '+(s.studio.step+1);
  if(schedule?.active)labels.scheduled='Scheduled · Running';
  else if(schedule?.armed)labels.scheduled='Scheduled · Armed';
  const mode=s.mode==='scheduled'?'scheduled':count?'show':s.mode;
  return {mode,labels,count};
}
function renderUX() {
  if(!state)return;refreshLiveFixtures();const s=state,manual=s.mode==='manual',busy=!online||sourceBusy||studioBusy||scheduleBusy;
  if(typeof renderGlobalColors==='function')renderGlobalColors();
  const source=displayedSource(s),live=source.count>0&&source.mode==='show';
  $('sourceContext').hidden=online&&(source.mode==='manual'||workspace==='live'&&source.mode==='show')&&!s.failed;
  $('diagnostics').hidden=(workspace!=='setup'||setupPage!=='system')&&!s.failed;
  $('controlSource').disabled=busy;
  for(const option of $('controlSource').options){
    if(option.disabled)option.hidden=option.value!==source.mode;
    if(option.textContent!==source.labels[option.value])option.textContent=source.labels[option.value];
  }
  $('controlSource').value=source.mode;
  $('takeManual').hidden=source.mode==='manual';$('takeManual').disabled=busy;$('startTest').disabled=busy||!s.fixtureWidth;$('stopTest').disabled=busy||s.mode!=='auto';
  const f=studioData?.fixtures[liveFixture],p=f&&profiles[f.profile],ayra=!!f&&(f.profile===0||f.profile===2),ready=ayra&&s.studio.selected===liveFixture;
  $('ayraLiveControls').hidden=!p||(!ayra&&!FixtureProfiles.colorGroups(p).length&&!p.channels.some(c=>c.function==='dimmer'));$('sevenControls').hidden=!ayra||s.fixtureWidth!==7;$('genericFixtureControls').hidden=!f||ayra;$('genericControlsDetails').hidden=!p||ayra;
  if(ayra||!p){
    $('fixtureDimmerControls').replaceChildren();
    $('genericFixtureControls').replaceChildren();
    genericRows=[];
  }
  $('fixtureDimmerAddress').textContent=f&&ayra?' · DMX '+f.address:'';
  $('picker').disabled=busy||!manual||!ready;document.querySelectorAll('.preset').forEach(b=>b.disabled=busy||!manual||!ready);
  for(let i=0;i<4;i++)for(const id of ['rgb'+i,'num'+i])$(id).disabled=busy||!manual||!ready;
  if(f&&p){
    $('fixtureTitle').textContent=f.name;$('fixtureModeLabel').textContent=p.mode;$('fixtureFootprint').textContent=String(f.address).padStart(3,'0')+' – '+String(f.address+p.channels.length-1).padStart(3,'0');
    $('monitorFixture').textContent='DMX output · '+f.name;
    if(!ayra){renderGeneric(f,p);const values=s.output.slice(f.address-1,f.address-1+p.channels.length);$('preview').style.backgroundColor='#172234';$('preview').textContent='DMX';$('outputValues').textContent=values.slice(0,4).map((v,i)=>(f.address+i)+': '+v).join(' · ')+(values.length>4?' …':'');$('previewLabel').textContent=!online?'Last known output · disconnected':s.blackout?'Blackout · light output suppressed':values.some(Boolean)?'DMX output':'DMX values at zero';}
    else $('preview').textContent='';
  }else{$('fixtureTitle').textContent='No fixtures patched';$('monitorFixture').textContent='DMX output · no fixture';$('outputValues').textContent='Add a fixture under Setup';$('preview').textContent='—';}
  renderFixtureColors(f,p,busy);
  $('rgbwFixture').disabled=busy||!f;
  $('fixtureHint').textContent=!f?'Add fixtures under Setup → Fixtures.':!online?'Disconnected · values are last known.':manual?(s.blackout?'Manual · editing values while blackout suppresses light output.':'Manual · changes are sent immediately.'):{artnet:'Art-Net output · select Manual to take over.',auto:'RGBW test · cycle controls are below.',show:playbackDescription(s)+' · output values are read-only.',scheduled:'Scheduled show · output values are read-only.'}[s.mode];
  $('liveApplyScene').disabled=busy||!manual||!$('liveScene').options.length;$('livePlay').disabled=busy||!manual||!$('liveShow').options.length;
  $('livePause').disabled=busy||s.mode!=='show'||(!s.studio.running&&!s.studio.paused);$('livePause').textContent=s.studio.paused?'Resume':'Pause';$('liveStop').disabled=busy||!['show','scheduled'].includes(s.mode);$('liveStop').textContent=s.mode==='scheduled'?'Stop / disarm':'Stop';
  $('liveSpeed').disabled=busy||s.mode!=='show'||s.studio.playbacks?.some(l=>l.kind==='sequence');if(document.activeElement!==$('liveSpeed')){$('liveSpeed').value=s.studio.speed;$('liveSpeedValue').textContent=s.studio.speed+'%';}
  $('livePlaybackStatus').textContent=s.mode==='show'?$('playbackStatus').textContent:manual?'Ready · scene and chase actions change the output.':'Take manual control before starting a scene or chase.';
  if(live){
    $('fixtureHint').textContent=playbackDescription(s)+(manual?' · Active pads are shown in Live.':' · Output values are read-only.');
    $('livePlaybackStatus').textContent=source.labels.show+' · Open Live for pad controls.';
  }
  $('liveScheduleStatus').textContent=s.schedule?.armed||s.schedule?.active?source.labels.scheduled+($('scheduleCountdown').textContent?' · '+$('scheduleCountdown').textContent:''):'';
  $('libraryState').textContent=libraryStatusText(s.studio.dirty);
  const presetChanged=presetHasChanges();
  const presetAction=$('applyPreset');
  presetAction.textContent=studioData?.presets[Number($('presetSlot').value)]?'Update preset':'Add preset';
  presetAction.disabled=busy||['show','scheduled'].includes(s.mode)||!presetChanged;
  $('presetEditStatus').textContent=presetChanged?'':'Edit the name or color values to apply a change.';
  // Library editing is distinct from live playback and follows backend locks.
  const locked=busy||['show','scheduled'].includes(s.mode);
  for(const id of ['deleteShow','captureScene','renameScene','deleteScene','importFile'])$(id).disabled=locked;
  const chaseChanged=chaseHasChanges();
  $('applyShow').disabled=locked||!chaseChanged;
  $('applyShow').textContent=studioData?.shows[Number($('showSlot').value)]?'Update chase':'Add chase';
  $('chaseEditStatus').textContent=chaseChanged?'':'Edit the chase name, loops or steps to apply a change.';
  $('applyScene').disabled=busy||!manual||!studioData?.scenes[Number($('sceneSlot').value)];
  if(!online)$('modeHint').textContent='Controller disconnected · state is last known.';
  else if(live)$('modeHint').textContent=source.labels.show;
  else if(s.mode==='manual')$('modeHint').textContent='Manual · live fixture control';
  else if(s.mode==='artnet')$('modeHint').textContent=s.artnetActive?'Art-Net receiving · Universe '+s.universe:'Art-Net selected · waiting for data';
  else if(s.mode==='show')$('modeHint').textContent=$('playbackStatus').textContent;
  else if(s.mode==='scheduled')$('modeHint').textContent=$('scheduleResult').textContent;
  else $('modeHint').textContent='RGBW fixture test running';
  $('footerMode').textContent=(s.blackout?'BLACKOUT · ':'')+source.labels[source.mode]+(s.conflicts?' · '+s.conflicts+' source conflict'+(s.conflicts===1?'':'s'):'');
  renderPageHeading();if(typeof renderNetwork==='function')renderNetwork();
  if(typeof renderPads==='function')renderPads();if(typeof renderSceneChannels==='function')renderSceneChannels();
  if(typeof renderTaskUX==='function')renderTaskUX();
  if(online&&s.failed){$('modeHint').textContent='DMX driver error · see Setup → System → Diagnostics';$('previewLabel').textContent='DMX driver error';}
}
$('liveApplyScene').onclick=()=>studioCommand({action:'applyScene',index:Number($('liveScene').value)},false);
$('livePlay').onclick=()=>studioCommand({action:'play',index:Number($('liveShow').value)},false);
$('livePause').onclick=()=>studioCommand({action:state.studio.paused?'resume':'pause'},false);
$('liveStop').onclick=()=>state.mode==='scheduled'?scheduleCommand('stop'):studioCommand({action:'stop'},false);
$('liveSpeed').oninput=()=>$('liveSpeedValue').textContent=$('liveSpeed').value+'%';
$('liveSpeed').onchange=()=>studioCommand({action:'speed',value:Number($('liveSpeed').value)},false);
window.addEventListener('beforeunload',event=>{if(!libraryHasDrafts()&&!state?.studio?.dirty&&!state?.layoutDirty&&!scheduleDraft)return;event.preventDefault();event.returnValue='';});
function restoreWorkspace(){const [next,page]=location.hash.slice(1).split('/');openWorkspace(['live','operate','program','setup'].includes(next)?next:'operate',next==='setup'?(['system','network','fixtures','backup'].includes(page)?page:page==='overview'?'system':'fixtures'):['scenes','chases','sequences','movement','pads','showfiles','presets','schedule'].includes(page)?page:next==='program'?'scenes':undefined,'none');}
restoreWorkspace();
window.addEventListener('popstate',restoreWorkspace);window.addEventListener('hashchange',restoreWorkspace);
if(state)renderState();

function renderNetwork(){
  const n=state?.network,mode=n?.mode||(state?.wifi?'client':'unknown'),label={hotspot:'Hotspot',client:'Wi-Fi client',connecting:'Connecting…',unknown:'Network unknown'}[mode]||'Network unknown';
  $('networkModeBadge').textContent=label;$('networkModeBadge').dataset.mode=mode;$('networkModeBadge').title=label+(online?'':' · last known state');
  if(state?.simulation){$('networkModeBadge').textContent='Demo · no hardware';$('networkModeBadge').title='Simulated data in this browser tab; no Wi-Fi or DMX hardware is connected.';}
  $('networkDetail').textContent=!n?'Waiting for network status':mode==='hotspot'?`Hotspot · ${n.ssid} · http://${state.ip} · DHCP ${n.dhcpServer?'running':'starting'} · ${n.clients}/4 devices`:mode==='client'?`Wi-Fi client · ${n.ssid} · ${state.ip}`:`Connecting to ${n.ssid} · fallback to hotspot after 30 seconds`;
  if(state?.simulation)$('networkDetail').textContent='Simulated network · this demo does not change Wi-Fi or send DMX.';
  const busy=!online||state?.simulation||networkBusy||n?.switchPending||studioBusy||sourceBusy||scheduleBusy||sending||pending.size>0;
  $('startHotspot').disabled=busy||mode==='hotspot';$('tryWifi').disabled=busy||!n?.canTryClient||mode==='connecting'||mode==='client';
}
async function switchNetwork(mode){
  if(!online||networkBusy||state?.network?.switchPending)return;
  const hotspot=mode==='hotspot';
  if(!confirm(hotspot?'Switch to the standalone hotspot? This disconnects Wi-Fi clients from the existing network. Join '+(state?.network?.mode==='hotspot'?state.network.ssid:'DMX-Light-Studio-…')+' and open http://192.168.4.1. Local playbacks keep running.':'Retry saved Wi-Fi? This closes the hotspot. If the connection fails, the hotspot returns after 30 seconds. Local playbacks keep running.'))return;
  networkBusy=true;renderNetwork();
  try{const response=await fetch('/api/control',{method:'POST',credentials:'same-origin',body:new URLSearchParams({action:'networkMode',mode,confirm:'1',csrf})}),result=await response.json();if(!response.ok)throw Error(result.message||'Network switch rejected');$('networkSwitchNotice').hidden=false;$('networkSwitchNotice').textContent=hotspot?'Switching to hotspot. Join DMX-Light-Studio-… and open http://192.168.4.1.':'Trying saved Wi-Fi. Reconnect on that network, or rejoin the hotspot after 30 seconds if unavailable.';toast($('networkSwitchNotice').textContent);}
  catch(e){toast(e.message,true);}finally{networkBusy=false;renderNetwork();}
}
$('startHotspot').onclick=()=>switchNetwork('hotspot');$('tryWifi').onclick=()=>switchNetwork('client');

const appHeader=document.querySelector('.pinned-header');
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>document.documentElement.style.setProperty('--app-header-height',(appHeader.getBoundingClientRect().height+12)+'px')).observe(appHeader);

document.addEventListener('focusin',event=>{
  if(!event.target.closest('main'))return;
  const control=event.composedPath()[0];
  requestAnimationFrame(()=>{
    if(!control.matches(':focus-visible')||control.closest('dialog[open]'))return;
    // Native focus scrolling can leave controls underneath a pinned bar.
    let visibleTop=0;
    const bars=document.querySelectorAll('.pinned-header,.sequence-toolbar');
    for(const bar of bars){
      if(!bar.offsetHeight||bar.contains(control))continue;
      const style=getComputedStyle(bar);
      const bounds=bar.getBoundingClientRect();
      if(style.position==='sticky'&&bounds.top<=parseFloat(style.top)+1){
        visibleTop=Math.max(visibleTop,bounds.bottom);
      }
    }
    const top=control.getBoundingClientRect().top;
    if(visibleTop&&top<visibleTop+6)window.scrollBy(0,top-visibleTop-6);
  });
});

'use strict';
// One shared control in Live/Operate. No browser playback clock or background sends.
let globalColorValues=[255,0,0,0],globalColorSelection=new Set(),globalColorKey='',globalColorPresetKey='',globalColorSaved=-1;
const globalColors=document.createElement('details');globalColors.id='globalColors';globalColors.className='global-colors';
globalColors.innerHTML=`<summary><span>Colors</span><span id="globalColorTarget" class="muted"></span><span class="global-color-state"><i id="globalColorChip" aria-hidden="true"></i><span id="globalColorState" role="status">Off</span></span></summary>
<div class="global-color-content"><div class="global-color-tools"><label>Apply to<select id="globalColorScope"><option value="all">All color fixtures</option><option value="selected">Selected fixtures</option></select></label><button id="globalColorOff" class="secondary" type="button">Turn color off</button></div>
<fieldset id="globalColorFixtures" hidden><legend>Choose fixtures</legend><div id="globalColorFixtureChoices"></div></fieldset>
<div id="globalColorPresets" class="global-color-presets" aria-label="Apply a color preset"></div>
<div class="global-color-tools"><label>Custom RGB<input id="globalColorPicker" type="color" value="#ff0000"></label><label>White · 0–255<input id="globalColorWhite" type="number" min="0" max="255" value="0"></label><button id="globalColorApply" class="secondary" type="button">Apply color</button></div>
<div class="global-color-tools"><label class="global-color-check"><input id="globalColorDimmers" type="checkbox">Include fixture dimmers</label><label id="globalColorLevelLabel" hidden>Dimmer · %<input id="globalColorLevel" type="number" min="0" max="100" value="100"></label></div>
<p id="globalColorHint" class="muted"></p><details class="global-color-save"><summary>Save as scene</summary><form id="globalColorSaveForm" class="global-color-tools"><label>Scene name<input id="globalColorSceneName" required maxlength="24" value="Red"></label><button id="globalColorSave" class="secondary" type="submit">Create color scene</button><button id="globalColorOpenScene" class="text-action" type="button" hidden>Open scene →</button></form><small>Creates a new scene from this color and fixture selection. Save library keeps it after restart.</small></details>
<button id="globalColorHelp" class="text-action" type="button">About Colors ⓘ</button></div>`;
$('fixturePanel').before(globalColors);
const liveColorButton=document.createElement('button');liveColorButton.id='liveColorButton';liveColorButton.type='button';liveColorButton.className='text-action live-color-button';liveColorButton.setAttribute('aria-haspopup','dialog');liveColorButton.setAttribute('aria-controls','liveColorDialog');liveColorButton.innerHTML='<i aria-hidden="true"></i><span>Colors</span>';
$('padLivePanel').querySelector('.pad-head-actions').prepend(liveColorButton);
liveColorButton.disabled=true;
const liveColorDialog=document.createElement('dialog');liveColorDialog.id='liveColorDialog';liveColorDialog.className='live-color-dialog';liveColorDialog.setAttribute('aria-labelledby','liveColorDialogTitle');liveColorDialog.innerHTML='<div class="live-color-dialog-head"><div><h2 id="liveColorDialogTitle">Colors</h2><small id="liveColorDialogStatus" role="status"></small></div><button id="closeLiveColors" class="secondary" type="button" autofocus>Close</button></div><div id="liveColorDialogBody"></div>';
document.body.append(liveColorDialog);
let operateColorsOpen=false;
liveColorButton.onclick=()=>{globalColors.open=true;renderGlobalColors();liveColorDialog.showModal();document.documentElement.classList.add('live-colors-open');};
$('closeLiveColors').onclick=()=>liveColorDialog.close();
liveColorDialog.addEventListener('close',()=>{document.documentElement.classList.remove('live-colors-open');if(workspace==='live')liveColorButton.focus();});
liveColorDialog.addEventListener('click',event=>{const box=liveColorDialog.getBoundingClientRect();if(event.target===liveColorDialog&&(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom))liveColorDialog.close();});
globalColors.addEventListener('toggle',()=>{if(globalColors.parentElement!==$('liveColorDialogBody'))operateColorsOpen=globalColors.open;});
// Frequent color choices stay shallow. Fixture/custom/save controls expand only
// when needed, so using presets in Live does not push the pads off the screen.
const globalColorOptions=document.createElement('details');globalColorOptions.id='globalColorOptions';
const globalColorOptionsTitle=document.createElement('summary');globalColorOptionsTitle.textContent='Fixtures, custom color & scene';globalColorOptions.append(globalColorOptionsTitle);
const globalColorContent=globalColors.querySelector('.global-color-content'),globalColorQuick=document.createElement('div');globalColorQuick.className='global-color-quick';
for(const node of [...globalColorContent.children])if(!['globalColorPresets','globalColorHint'].includes(node.id))globalColorOptions.append(node);
globalColorQuick.append($('globalColorPresets'),globalColorOptions.querySelector('#globalColorOff'));globalColorContent.prepend(globalColorQuick);globalColorContent.append(globalColorOptions);
function globalColorFixtures(){return (studioData?.fixtures||[]).flatMap((f,index)=>{const p=f&&profiles[f.profile];if(!p||!(p.reviewed||p.verified||[0,2].includes(f.profile)))return [];const groups=FixtureProfiles.colorGroups(p).filter(g=>['red','green','blue'].every(c=>g.channels[c]!==undefined));return groups.length?[{f,p,index,groups}]:[];});}
function globalColorTargets(){return globalColorFixtures().filter(t=>$('globalColorScope').value==='all'||globalColorSelection.has(t.index));}
function globalColorCommand(action){
  const white=Number($('globalColorWhite').value),percent=Number($('globalColorLevel').value);
  if($('globalColorWhite').value===''||!Number.isInteger(white)||white<0||white>255||$('globalColorLevel').value===''||!Number.isFinite(percent)||percent<0||percent>100){toast('Enter White 0–255 and dimmer 0–100%.',true);return null;}
  globalColorValues[3]=white;
  return {action,revision:state.studio.revision,fixtures:globalColorTargets().reduce((mask,t)=>mask|(1<<t.index),0),rgbw:[...globalColorValues],dimmers:$('globalColorDimmers').checked,level:Math.round(percent*255/100)};
}
async function applyGlobalColor(){const command=globalColorCommand('liveColor');if(!command)return;if(!command.fixtures)return toast('Select at least one color fixture.',true);await studioCommand(command,false);}
$('globalColorScope').onchange=renderGlobalColors;
$('globalColorDimmers').onchange=renderGlobalColors;
$('globalColorPicker').oninput=()=>{const value=$('globalColorPicker').value;globalColorValues=[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)).concat(Number($('globalColorWhite').value));renderGlobalColors();};
$('globalColorWhite').oninput=renderGlobalColors;
$('globalColorApply').onclick=applyGlobalColor;
$('globalColorOff').onclick=async()=>{const layer=state?.studio.playbacks?.find(l=>l.kind==='color');if(layer)await studioCommand({action:'stopLayer',slot:layer.slot,instance:layer.instance},false);};
$('globalColorHelp').onclick=()=>showHelp('globalColors');
$('globalColorSaveForm').onsubmit=async event=>{event.preventDefault();const command=globalColorCommand('saveColorScene');if(!command)return;if(!command.fixtures)return toast('Select at least one color fixture.',true);const index=studioData.scenes.findIndex(s=>!s);if(index<0)return toast('All 32 scene slots are occupied.',true);if(await studioCommand({...command,index,name:$('globalColorSceneName').value.trim()})){globalColorSaved=index;renderGlobalColors();toast('Color scene created · Save library to keep it.');}};
$('globalColorOpenScene').onclick=()=>{const slot=$('sceneSlot');slot.value=String(globalColorSaved);slot.dispatchEvent(new Event('change',{bubbles:true}));openWorkspace('program','scenes');};
uxHelp.globalColors=['Colors','Choose All color fixtures or Selected fixtures. All complete RGB/RGBW groups of each selected, reviewed fixture are included. Fixtures with only fixed colors, color wheels or unsupported profiles are excluded. This does not edit profile color groups.\n\nTap a preset to apply it immediately. Custom RGB and White are prepared first; Apply color sends them together. White is added to RGB on groups without a White channel. Include fixture dimmers is optional and uses the visible level. Shutters, strobe, macros and movement channels are left untouched. If a lamp stays dark, check its dimmer and shutter in Operate.\n\nColors uses one of four playback slots. It replaces the previous Colors layer and any overlapping scene/chase/pad in full. Independent movement or strobe layers continue. Turn color off clears this layer’s channels; it does not restore a replaced cue. Blackout remains independent. Colors never takes over Art-Net or a scheduled/full Show automatically.\n\nSave as scene stores the prepared color and selected channels in an empty scene slot, even without sending them to the lights. It does not record movement or strobe. Save library keeps the scene after restart; Open scene lets you inspect channels or assign it to a pad. Fixture selection and the prepared custom color are local to this browser tab.'];
function renderGlobalColors(){
  if(!state||!studioData)return;
  liveColorButton.disabled=false;
  const live=workspace==='live';globalColors.hidden=!live&&workspace!=='operate';
  if(!live&&liveColorDialog.open)liveColorDialog.close();
  const host=live?$('liveColorDialogBody'):$('fixturePanel').parentElement,before=live?null:$('fixturePanel');if(globalColors.parentElement!==host||(before&&globalColors.nextElementSibling!==before)){if(live)operateColorsOpen=globalColors.open;host.insertBefore(globalColors,before);globalColors.open=live?true:operateColorsOpen;}
  const list=globalColorFixtures(),key=JSON.stringify(list.map(t=>[t.index,t.f,t.groups]));
  if(key!==globalColorKey){const previous=JSON.parse(globalColorKey||'[]');globalColorKey=key;$('globalColorFixtureChoices').replaceChildren();globalColorSelection=new Set([...globalColorSelection].filter(i=>{const t=list.find(t=>t.index===i);return t&&JSON.stringify(previous.find(t=>t[0]===i))===JSON.stringify([t.index,t.f,t.groups]);}));for(const t of list){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=globalColorSelection.has(t.index);check.dataset.fixture=t.index;check.onchange=()=>{if(check.checked)globalColorSelection.add(t.index);else globalColorSelection.delete(t.index);renderGlobalColors();};label.append(check,document.createTextNode(t.f.name));$('globalColorFixtureChoices').append(label);}}
  const presetKey=JSON.stringify(studioData.presets);if(presetKey!==globalColorPresetKey){globalColorPresetKey=presetKey;$('globalColorPresets').replaceChildren();for(const p of studioData.presets||[]){if(!p?.name)continue;const button=document.createElement('button');button.type='button';button.className='global-color-preset';button.textContent=p.name;button.dataset.values=JSON.stringify(p.values);button.style.setProperty('--swatch',`rgb(${p.values.slice(0,3).map(v=>Math.min(255,v+p.values[3])).join(',')})`);button.onclick=()=>{globalColorValues=[...p.values];$('globalColorPicker').value='#'+p.values.slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');$('globalColorWhite').value=p.values[3];$('globalColorSceneName').value=p.name;void applyGlobalColor();};$('globalColorPresets').append(button);}}
  for(const check of $('globalColorFixtureChoices').querySelectorAll('input'))check.checked=globalColorSelection.has(Number(check.dataset.fixture));
  const layer=state.studio.playbacks?.find(l=>l.kind==='color'),locked=!online||state.failed||studioBusy||studioLoading||sourceBusy||scheduleBusy||!['manual','show'].includes(state.mode)||state.schedule?.armed||state.studio.playbacks?.some(l=>l.kind==='sequence'),targets=globalColorTargets(),chosen=$('globalColorScope').value==='selected';
  $('globalColorTarget').textContent=chosen?targets.length+' selected':list.length+' fixtures';$('globalColorFixtures').hidden=!chosen;$('globalColorLevelLabel').hidden=!$('globalColorDimmers').checked;
  $('globalColorState').textContent=!online?'Disconnected':layer?'Active'+(state.blackout?' · blackout':''):'Off';
  const values=layer?.rgbw||[0,0,0,0];$('globalColorChip').style.backgroundColor=`rgb(${values.slice(0,3).map(v=>Math.min(255,v+values[3])).join(',')})`;globalColors.classList.toggle('has-color',!!layer&&online);
  liveColorButton.querySelector('i').style.backgroundColor=$('globalColorChip').style.backgroundColor;liveColorButton.classList.toggle('has-color',!!layer&&online);liveColorButton.setAttribute('aria-label','Colors · '+(!online?'disconnected':layer?'active'+(state.blackout?' · blackout':''):'off'));liveColorButton.title=liveColorButton.getAttribute('aria-label');$('liveColorDialogStatus').textContent=$('globalColorTarget').textContent+' · '+$('globalColorState').textContent;
  for(const el of globalColors.querySelectorAll('input,select,button'))el.disabled=locked;
  for(const el of $('globalColorPresets').children){el.disabled=locked||!targets.length;el.setAttribute('aria-pressed',String(!!layer&&JSON.stringify(layer.rgbw)===el.dataset.values));}
  $('globalColorOff').disabled=locked||!layer;$('globalColorApply').disabled=locked||!targets.length;$('globalColorSave').disabled=locked||!targets.length||!studioData.scenes.some(s=>!s);
  $('globalColorOpenScene').hidden=globalColorSaved<0||!studioData.scenes[globalColorSaved];$('globalColorHelp').disabled=false;
  const excluded=studioData.fixtures.filter(Boolean).length-list.length;
  $('globalColorHint').textContent=!online?'Reconnect to control the lights.':locked?'Stop the Show or take manual control to use Colors.':!list.length?'No reviewed RGB/RGBW fixtures. Check Setup → Fixtures → Profiles.':`${targets.length} fixture${targets.length===1?'':'s'} · all RGB/RGBW groups. ${excluded?excluded+' other fixture(s) excluded. ':''}`+(state.blackout?'Blackout is active; light stays suppressed.':!$('globalColorDimmers').checked?'Dimmers stay unchanged. Raise them in Operate if needed.':'Fixture dimmers will use the selected level.');
}
renderGlobalColors();

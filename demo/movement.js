'use strict';
let movementDirty=false,movementIndex=0,movementPattern=0,movementOrder=[],movementKey='',movementFixtureKey='',movementLoaded=false,movementLimits={};
studioSlot('movementSlot',4);
function movementCandidates(index){
  const f=studioData?.fixtures?.[index],p=f&&profiles[f.profile];
  if(!p||!(p.reviewed||p.verified||f.profile===0||f.profile===2))return [];
  return p.channels.flatMap((c,offset)=>{const position=FixtureProfiles.position(c);return position?[{offset,name:c.name,dmx:f.address+offset,...position}]:[];});
}
function movementItem(){return {name:$('movementName').value.trim(),fixture:Number($('movementFixture').value),pattern:movementPattern,low:Number($('movementLow').value),high:Number($('movementHigh').value),cycle:Math.round(Number($('movementCycle').value)*1000),reverse:$('movementDirection').value==='1',spread:Number($('movementSpread').value),offsets:[...movementOrder],limits:movementOrder.map(i=>movementLimits[i]??null)};}
function movementError(m){
  if(!m.name||m.name.length>24)return 'Enter a name for this movement.';
  if(!m.offsets.length||m.offsets.length>16)return 'Choose 1–16 position channels under Channels & advanced.';
  if(!$('movementLow').value||!$('movementHigh').value||![m.low,m.high].every(v=>Number.isInteger(v)&&v>=0&&v<=255))return 'Enter two DMX endpoints from 0 to 255.';
  if(!$('movementCycle').value||!Number.isInteger(m.cycle)||m.cycle<500||m.cycle>120000)return 'Cycle time must be 0.5–120 seconds.';
  const allowed=movementCandidates(m.fixture);if(m.offsets.some(i=>!allowed.some(c=>c.offset===i)))return 'Choose position channels on a reviewed fixture.';
  for(let i=0;i<m.offsets.length;i++){const c=allowed.find(c=>c.offset===m.offsets[i]),ends=m.limits?.[i]??[m.low,m.high];if(!ends.every(v=>Number.isInteger(v)&&v>=c.min&&v<=c.max))return `${c.name}: endpoints must be ${c.min}–${c.max}.`; }
  return '';
}
function movementChannels(){
  const box=$('movementChannels');box.replaceChildren();const candidates=movementCandidates(Number($('movementFixture').value));
  const sorted=[...movementOrder.map(i=>candidates.find(c=>c.offset===i)).filter(Boolean),...candidates.filter(c=>!movementOrder.includes(c.offset))];
  if(!sorted.length){const p=document.createElement('p');p.className='muted';p.textContent='No reviewed position channels available. Check the fixture profile in Setup.';box.append(p);}
  for(const c of sorted){
    const row=document.createElement('div');row.className='movement-channel';const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=movementOrder.includes(c.offset);check.dataset.offset=c.offset;
    check.onchange=()=>{if(check.checked){if(movementOrder.length>=16){check.checked=false;return toast('Up to 16 position channels per movement',true);}movementOrder.push(c.offset);}else movementOrder=movementOrder.filter(i=>i!==c.offset);movementChanged(true);};
    label.append(check,document.createTextNode(c.name+' · DMX '+c.dmx+(c.fine?' + '+(studioData.fixtures[Number($('movementFixture').value)].address+c.fine-1)+' fine':'')));row.append(label);
    for(const [text,delta] of [['↑',-1],['↓',1]]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=text;b.setAttribute('aria-label',(delta<0?'Move earlier: ':'Move later: ')+c.name);const index=movementOrder.indexOf(c.offset);b.disabled=index<0||index+delta<0||index+delta>=movementOrder.length;b.dataset.orderDisabled=b.disabled?'1':'0';b.onclick=()=>{[movementOrder[index],movementOrder[index+delta]]=[movementOrder[index+delta],movementOrder[index]];movementChanged(true);};row.append(b);}box.append(row);
    const limits=document.createElement('div');limits.className='movement-limits';
    const customLabel=document.createElement('label'),custom=document.createElement('input');custom.type='checkbox';custom.checked=!!movementLimits[c.offset];custom.disabled=!movementOrder.includes(c.offset);custom.dataset.limitDisabled=custom.disabled?'1':'0';customLabel.append(custom,document.createTextNode('Own endpoints'));limits.append(customLabel);
    custom.onchange=()=>{if(custom.checked)movementLimits[c.offset]=[Math.max(c.min,Math.min(c.max,Number($('movementLow').value))),Math.max(c.min,Math.min(c.max,Number($('movementHigh').value)))];else delete movementLimits[c.offset];movementChanged(true);};
    if(custom.checked){for(const [i,title] of ['From','To'].entries()){const l=document.createElement('label');l.textContent=title;const el=document.createElement('input');Object.assign(el,{type:'number',min:c.min,max:c.max,value:movementLimits[c.offset][i]});el.setAttribute('aria-label',c.name+' '+title);el.oninput=()=>{movementLimits[c.offset][i]=el.value===''?NaN:Number(el.value);movementChanged();};l.append(el);limits.append(l);}}
    const hint=document.createElement('small');hint.textContent=`Range ${c.min}–${c.max}`+(c.fine?' · smooth 16-bit output':'');limits.append(hint);box.append(limits);
  }
}
function movementDefaults(candidates){
  movementLimits={};const low=Math.max(0,...candidates.map(c=>c.min)),high=Math.min(255,...candidates.map(c=>c.max));
  if(low<high){$('movementLow').value=low;$('movementHigh').value=high;}
  else{$('movementLow').value=0;$('movementHigh').value=255;candidates.forEach(c=>movementLimits[c.offset]=[c.min,c.max]);}
}
function movementFields(){
  const m=studioData?.movements?.[movementIndex];$('movementSlot').value=movementIndex;
  const available=[...$('movementFixture').options].map(o=>Number(o.value));
  const fixture=m?.fixture??available[0]??-1;$('movementFixture').value=fixture;
  $('movementName').value=m?.name||'New wave';movementPattern=m?.pattern??0;$('movementLow').value=m?.low??0;$('movementHigh').value=m?.high??255;$('movementCycle').value=(m?.cycle??4000)/1000;$('movementDirection').value=m?.reverse?'1':'0';$('movementSpread').value=m?.spread??100;
  const candidates=movementCandidates(fixture);movementOrder=m?[...m.offsets]:candidates.map(c=>c.offset).slice(0,16);movementLimits={};if(!m)movementDefaults(candidates);m?.limits?.forEach((v,i)=>{if(v)movementLimits[m.offsets[i]]=[...v];});
  movementDirty=false;movementLoaded=true;movementChannels();
}
function movementChanged(channels=false){movementDirty=true;if(channels)movementChannels();renderMovement();}
function movementPreviewLayer(){return activePadLayers().find(l=>l.kind==='movement'&&l.preview);}
function renderMovement(){
  if(!studioData)return;
  const key=JSON.stringify([studioData.movements,studioData.fixtures,profiles]);
  if(key!==movementKey){movementKey=key;slots('movementSlot',studioData.movements||Array(4).fill(null));
    const fk=JSON.stringify([studioData.fixtures,profiles]);if(fk!==movementFixtureKey){movementFixtureKey=fk;const selected=$('movementFixture').value;$('movementFixture').replaceChildren();studioData.fixtures.forEach((f,i)=>{if(f&&movementCandidates(i).length)$('movementFixture').append(new Option(f.name,i));});if([...$('movementFixture').options].some(o=>o.value===selected))$('movementFixture').value=selected;}
    if(!movementDirty)movementFields();
  }
  if(!movementLoaded)movementFields();
  const item=movementItem(),error=movementError(item),saved=studioData.movements?.[movementIndex],preview=movementPreviewLayer();
  const busy=!online||studioBusy||sourceBusy||scheduleBusy||sending||pending.size>0,playing=['show','scheduled'].includes(state?.mode),locked=busy||playing||state?.schedule?.armed;
  const canPlay=['manual','show'].includes(state?.mode)&&!state?.schedule?.armed&&!state?.schedule?.active&&!state?.failed;
  $('movementRange').textContent=error||`${item.low} ↔ ${item.high} · ${(item.cycle/1000).toFixed(1)} s there and back`;
  const selected=movementCandidates(item.fixture).filter(c=>movementOrder.includes(c.offset));
  $('movementAxisHint').textContent='Normalized position preview. Physical angles depend on your fixture. Endpoints use 0–255; linked fine channels are generated automatically.';
  $('movementSelection').textContent=movementOrder.length+' position channels · '+['Wave','Together','Alternating'][movementPattern];
  $('movementSpreadValue').textContent=item.spread+'%';
  $('movementStatus').textContent=!online?'Disconnected · preview controls unavailable.':preview?'Preview on lights is active · stops automatically after 10 seconds, holding the last positions.':playing?'Live playback is active. Stop it to edit or save.':error?error:movementDirty?'Draft · screen preview only. Update movement, then Save library.':saved?(state?.studio?.dirty?'Movement applied · library changes not saved.':'Movement saved · assign it to a Live pad.'):'Choose the endpoints, then update or preview on lights.';
  for(const el of $('movementPanel').querySelectorAll('input,select,[data-pattern]'))el.disabled=locked||el.dataset.limitDisabled==='1';
  for(const b of $('movementChannels').querySelectorAll('button'))b.disabled=locked||b.dataset.orderDisabled==='1';
  document.querySelectorAll('[data-pattern]').forEach(b=>{const selected=Number(b.dataset.pattern)===movementPattern;b.setAttribute('aria-pressed',String(selected));b.classList.toggle('secondary',!selected);});
  $('movementSpread').disabled=locked||movementPattern!==0;$('movementDirection').disabled=locked||movementPattern!==0;
  $('previewMovement').disabled=busy||!canPlay||(!preview&&!!error);$('previewMovement').textContent=preview?'Stop preview':'Preview on lights · 10 s';
  $('movementLibraryState').textContent=state?.studio?.dirty?'Library changes not saved':'Library saved';
  $('saveMovements').textContent=state?.studio?.dirty?'Save library *':'Library saved';
  $('saveMovements').disabled=busy||movementDirty||draftDirty||presetDraft||padDraft||(typeof sceneSelectionDirty!=='undefined'&&sceneSelectionDirty)||!state?.studio?.dirty;
  $('saveMovement').textContent=movementDirty?'Update movement *':'Update movement';
  $('saveMovement').disabled=locked||!!error||(!movementDirty&&!!saved);$('assignMovement').disabled=locked||state?.mode!=='manual'||movementDirty||!saved;$('deleteMovement').disabled=locked||!saved;$('discardMovement').disabled=busy||!movementDirty;librarySaveState();
}
$('movementSlot').onchange=()=>{if(movementDirty&&!confirm('Discard this movement draft?')){$('movementSlot').value=movementIndex;return;}movementIndex=Number($('movementSlot').value);movementFields();renderMovement();};
$('movementFixture').onchange=()=>{const cs=movementCandidates(Number($('movementFixture').value));movementOrder=cs.map(c=>c.offset).slice(0,16);movementDefaults(cs);movementChanged(true);};
for(const id of ['movementName','movementLow','movementHigh','movementCycle','movementDirection','movementSpread'])$(id).addEventListener('input',()=>movementChanged());
document.querySelectorAll('[data-pattern]').forEach(b=>b.onclick=()=>{movementPattern=Number(b.dataset.pattern);movementChanged();});
$('discardMovement').onclick=()=>{movementFields();renderMovement();};
$('saveMovement').onclick=async()=>{
  const item=movementItem(),error=movementError(item);if(error)return toast(error,true);
  if(await studioCommand({action:'movement',index:movementIndex,item})){movementDirty=false;movementFields();renderMovement();toast('Movement updated · Save library to keep it after restart');}
};
$('saveMovements').onclick=saveLibrary;
$('previewMovement').onclick=async()=>{const l=movementPreviewLayer();if(l){await studioCommand({action:'stopLayer',slot:l.slot,instance:l.instance},false);return;}
  const item=movementItem(),error=movementError(item);if(error)return toast(error,true);
  if(activePadLayers().length&&!confirm('Preview may replace playbacks using these position channels. Continue?'))return;
  await studioCommand({action:'previewMovement',item},false);
};
$('deleteMovement').onclick=async()=>{if(!confirm('Delete this movement and its pad assignments?'))return;if(await studioCommand({action:'deleteMovement',index:movementIndex})){movementDirty=false;movementFields();renderMovement();toast('Movement deleted · Save library to keep this change');}};
$('assignMovement').onclick=()=>{if(movementDirty)return toast('Update movement before assigning it.',true);assignToPad(3,movementIndex);};
// Browser-only animation: no fetch/DMX calls. Stop the timer while hidden.
// The two half-ranges meet exactly at upright (127).
function movementPreviewAngle(value){return (value-127)/(value<=127?127:128)*Math.PI/2;}
function drawMovement(){
  if(workspace!=='program'||programPage!=='movement'||document.hidden)return;
  const canvas=$('movementCanvas'),ctx=canvas.getContext('2d'),m=movementItem();ctx.clearRect(0,0,640,260);
  const count=m.offsets.length;if(!count||!Number.isFinite(m.cycle)||m.cycle<500)return;
  const t=matchMedia('(prefers-reduced-motion: reduce)').matches ? .25 : (performance.now()%m.cycle)/m.cycle,spacing=640/Math.max(6,count);
  ctx.font=(count>8?'12':'16')+'px Segoe UI';ctx.textAlign='center';
  for(let i=0;i<count;i++){
    const offset=m.pattern===0?i/count*m.spread/100:m.pattern===2?(i%2)*.5:0,phase=t+(m.reverse?-offset:offset),u=(1-Math.cos(phase*Math.PI*2))/2;
    const ends=m.limits[i]??[m.low,m.high],v=Math.round(ends[0]+(ends[1]-ends[0])*u),x=(640-spacing*count)/2+spacing*(i+.5),angle=movementPreviewAngle(v),len=68;
    ctx.strokeStyle='#30435d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,124);ctx.lineTo(x,44);ctx.stroke();
    ctx.strokeStyle='#6fd7ed';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,124);ctx.lineTo(x+Math.sin(angle)*len,124-Math.cos(angle)*len);ctx.stroke();
    ctx.fillStyle='#e4edf9';ctx.beginPath();ctx.arc(x,124,4,0,Math.PI*2);ctx.fill();ctx.fillText(String(i+1),x,155);ctx.fillStyle='#93a7c3';ctx.fillText('DMX '+(studioData?.fixtures[m.fixture]?.address+m.offsets[i]),x,181);ctx.fillStyle='#6fd7ed';ctx.fillText(String(v),x,207);
  }
}
setInterval(drawMovement,50);
renderMovement();

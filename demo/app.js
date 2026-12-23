'use strict';
const $ = id => document.getElementById(id);
let state = null, layout = {names: Array(512).fill(''), groups: []}, csrf = '', ws = null;
let seen = 0, page = 0, tab = 'fixture', pending = new Map(), recent = new Map(), timer = null, sending = false;
let lastPoll = 0, retry = 1000, online = false, toastTimer, blackoutBusy=false;
let socketSeen=0, socketConnecting=false, polling=false;
let initializing=false,initialized=false;
const rows = new Map();
const colors = [ ['Red','r','#ff6b7b'],['Green','g','#61d9aa'],['Blue','b','#739cff'],['White','w','#e5e9f4'] ];
function toast(message, error=false) {
  clearTimeout(toastTimer); $('toast').textContent=message; $('toast').className=error?'error':''; $('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,4500);
}
async function get(path) {
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),10000);
  try {
    const response=await fetch(path,{cache:'no-store',credentials:'same-origin',signal:abort.signal});
    if (!response.ok) throw new Error(response.status===401?'Sign in again; refresh the page.':'Controller unavailable');
    return await response.json();
  } finally { clearTimeout(timeout); }
}
function protect(key) { recent.set(key,Date.now()+700); }
function writable(key,element) {
  return document.activeElement!==element && !pending.has(key) && (recent.get(key)||0)<Date.now();
}
function enqueue(key, command, immediate=false) {
  if (!online) { toast('No connection to the controller',true); return; }
  protect(key); pending.set(key,command); clearTimeout(timer); timer=setTimeout(flush,immediate?0:75);
}
async function flush() {
  if (sending || !csrf || !pending.size) return;
  sending=true;
  const [key,command]=pending.entries().next().value; pending.delete(key);
  try {
    const body=new URLSearchParams({...command,csrf});
    const response=await fetch('/api/control',{method:'POST',credentials:'same-origin',body});
    if (response.status===401) throw new Error('Session expired; refresh the page to sign in again.');
    const result=await response.json();
    if (!response.ok) throw new Error(result.message||'Command rejected');
    protect(key);
    if (command.action==='name') {
      layout=await get('/api/layout');
      for (const [channel,row] of rows) if (document.activeElement!==row.name) row.name.value=layout.names[channel-1]||'';
    } else if (['group','saveLayout'].includes(command.action)) { layout=await get('/api/layout'); renderLayout(); }
    if (command.action==='saveLayout') toast('Names and groups saved');
    apply(await get('/api/state'));
  } catch(error) { pending.clear(); blackoutBusy=false; toast(error.message,true); }
  finally { sending=false; if(command.action==='blackout')blackoutBusy=false; if (state) renderState(); if (pending.size) timer=setTimeout(flush,20); }
}
function rgbw(values,components=15) {
  const target=typeof colorTarget==='function'?colorTarget():null;if(!target)return toast('Choose a fixture color group first',true);
  values.forEach((value,i)=> { if(components&(1<<i)){$('rgb'+i).value=value;$('num'+i).value=value;} });
  protect('rgbw');enqueue('color:'+components,{action:'fixtureColor',index:liveFixture,group:target.group,revision:state.studio.revision,components,r:values[0],g:values[1],b:values[2],w:values[3]});
}
function inputValue(element) {
  const value=Number(element.value);
  return element.value!=='' && Number.isInteger(value) && value>=Number(element.min) && value<=Number(element.max)?value:null;
}
colors.forEach(([label,key,color],i)=> {
  const row=document.createElement('div'); row.className='fader-row'; row.style.setProperty('--color',color);
  const title=document.createElement('label'); title.className='fader-label'; title.htmlFor='rgb'+i;
  const dot=document.createElement('span'); dot.className='color-dot'; title.append(dot,document.createTextNode(label));
  const slider=document.createElement('input'); Object.assign(slider,{type:'range',min:0,max:255,value:0,id:'rgb'+i,disabled:true});
  const number=document.createElement('input'); Object.assign(number,{type:'number',min:0,max:255,value:0,id:'num'+i,disabled:true}); number.setAttribute('aria-label',label+' 0 to 255');
  const change=event=> { const value=inputValue(event.target); if (value===null) return; slider.value=number.value=value; rgbw(colors.map((_,j)=>Number($('num'+j).value)),1<<i); };
  slider.addEventListener('input',change); number.addEventListener('input',change); row.append(title,slider,number); $('rgbwFaders').append(row);
});
function renderColorPresets(presets) {
  $('presets').replaceChildren();
  presets.forEach(p=> {
    if(!p) return;
    const color=p.values.slice(0,3).map(v=>Math.min(255,v+p.values[3]));
    const button=document.createElement('button');button.className='preset';button.disabled=!online||state?.mode!=='manual'||!state.fixtureWidth;button.style.setProperty('--swatch',`rgb(${color.join(',')})`);
    const swatch=document.createElement('i');button.append(swatch,document.createTextNode(p.name));button.onclick=()=>rgbw(p.values);$('presets').append(button);
  });
}
$('blackout').addEventListener('click',()=> {
  if (!online || !state || blackoutBusy) return;
  blackoutBusy=true;
  const queued=new Map(pending);pending.clear();
  enqueue('blackout',{action:'blackout',value:state.blackout?0:1},true);
  for(const [key,value] of queued)if(key!=='blackout')pending.set(key,value);
  $('blackout').setAttribute('aria-disabled','true');
  renderState();
});
$('master').addEventListener('input',()=> { $('masterValue').textContent=$('master').value+'%'; enqueue('master',{action:'master',value:Math.round(Number($('master').value)*255/100)}); });
$('picker').addEventListener('input',()=> {
  const hex=$('picker').value; rgbw([parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16),Number($('num3').value)],7);
});
$('applyAddress').addEventListener('click',()=> { const value=inputValue($('address')); if (value===null) return toast('Start address must be between 1 and '+$('address').max+' ',true); enqueue('address',{action:'address',value},true); });
$('speed').addEventListener('input',()=> { $('speedValue').textContent=(Number($('speed').value)/1000).toLocaleString('en-GB')+' s'; enqueue('speed',{action:'speed',value:$('speed').value}); });
$('clear').addEventListener('click',()=> { if (confirm('Clear all 512 manual values?')) enqueue('clear',{action:'clear'},true); });
function bounds() {
  const group=layout.groups[Number($('groupFilter').value)];
  return group && $('groupFilter').value!=='all'?[group.first,group.last]:[1,512];
}
function renderChannels() {
  const [first,last]=bounds(), pages=Math.ceil((last-first+1)/32); page=Math.max(0,Math.min(page,pages-1));
  $('pageLabel').textContent=`${page+1} / ${pages}`; $('previous').disabled=page===0; $('next').disabled=page>=pages-1;
  $('channelGrid').replaceChildren(); rows.clear();
  for (let channel=first+page*32;channel<=Math.min(last,first+page*32+31);channel++) {
    const card=document.createElement('div'); card.className='channel'; card.dataset.channel=channel;
    const top=document.createElement('div'); top.className='channel-top';
    const number=document.createElement('strong'); number.textContent=String(channel).padStart(3,'0');
    const reset=document.createElement('button'); reset.append(stageIcon('reset')); reset.className='reset-channel'; reset.title='Reset channel'; reset.setAttribute('aria-label',`Reset channel ${channel} to zero`);
    reset.addEventListener('click',()=>enqueue('ch:'+channel,{action:'channel',channel,value:0},true)); top.append(number,reset);
    const name=document.createElement('input'); name.className='channel-name'; name.type='text'; name.maxLength=24; name.placeholder='Channel '+channel; name.value=layout.names[channel-1]||''; name.setAttribute('aria-label',`Channel ${channel} name`);
    name.addEventListener('input',()=> { if (new TextEncoder().encode(name.value).length>24) return toast('Channel names are limited to 24 UTF-8 bytes',true); enqueue('name:'+channel,{action:'name',channel,name:name.value}); });
    const slider=document.createElement('input'); Object.assign(slider,{type:'range',min:0,max:255,value:0}); slider.setAttribute('aria-label',`Channel ${channel}`);
    const bottom=document.createElement('div'); bottom.className='channel-bottom';
    const value=document.createElement('input'); Object.assign(value,{type:'number',min:0,max:255,value:0}); value.setAttribute('aria-label',`Channel ${channel} value`);
    const actual=document.createElement('small'); actual.textContent='Out 0'; bottom.append(value,actual);
    const change=event=> { const n=inputValue(event.target); if (n===null) return; slider.value=value.value=n; enqueue('ch:'+channel,{action:'channel',channel,value:n}); };
    slider.addEventListener('input',change); value.addEventListener('input',change);
    card.append(top,name,slider,bottom); $('channelGrid').append(card); rows.set(channel,{card,reset,name,slider,value,actual});
  }
  if (state) renderState();
}
$('previous').addEventListener('click',()=> { page--; renderChannels(); }); $('next').addEventListener('click',()=> { page++; renderChannels(); });
$('groupFilter').addEventListener('change',()=> { page=0; renderChannels(); });
for (let i=0;i<8;i++) { const option=document.createElement('option'); option.value=i; option.textContent='Group '+(i+1); $('groupIndex').append(option); }
function groupFields() {
  const group=layout.groups[Number($('groupIndex').value)]||{name:'',first:1,last:32};
  $('groupName').value=group.name; $('groupFirst').value=group.first; $('groupLast').value=group.last;
}
$('groupIndex').addEventListener('change',groupFields);
$('applyGroup').addEventListener('click',()=> {
  const first=inputValue($('groupFirst')),last=inputValue($('groupLast'));
  if (first===null || last===null || first>last) return toast('Enter a valid range from 1 to 512',true);
  enqueue('group',{action:'group',index:$('groupIndex').value,name:$('groupName').value,first,last},true);
});
$('saveLayout').addEventListener('click',()=>enqueue('saveLayout',{action:'saveLayout'},true));
function renderLayout() {
  const selected=$('groupFilter').value; $('groupFilter').replaceChildren(new Option('All channels','all'));
  layout.groups.forEach((group,i)=> { if (group.name) $('groupFilter').append(new Option(`${group.name} (${group.first}–${group.last})`,i)); });
  if ([...$('groupFilter').options].some(o=>o.value===selected)) $('groupFilter').value=selected;
  groupFields(); if (tab==='channels') renderChannels();
}
function age(seconds) { const h=Math.floor(seconds/3600),m=Math.floor(seconds%3600/60),s=seconds%60; return h?`${h}h ${m}m`:`${m}m ${s}s`; }
function renderState() {
  const s=state, manual=s.mode==='manual', auto=s.mode==='auto';
  $('ip').textContent=s.ip; $('hostname').textContent=s.hostname+'.local'; $('rssi').textContent=s.wifi?s.rssi+' dBm':'Setup-AP'; $('wifiState').textContent=s.wifi?'Wi-Fi connected':'Local setup network';
  $('hz').textContent=s.hz.toFixed(1); $('universe').textContent=`Universe ${s.universe} · 512 channels`; $('artnetState').textContent=s.artnetActive?'Receiving data':'Waiting for data'; $('packets').textContent=s.packets.toLocaleString('en-GB');
  $('diagnosticsSummary').textContent=s.failed?'Diagnostics · DMX driver error':'Diagnostics';
  if (s.failed) $('diagnostics').open=true;
  if($('timingDetails'))$('timingDetails').textContent=s.render?`Light engine · max gap ${(s.render.maxGapUs/1000).toFixed(1)} ms · compute ${(s.render.maxWorkUs/1000).toFixed(2)} ms · late ${s.render.late} · lowest heap ${Math.round(s.heapMin/1024)} kB · largest free block ${Math.round(s.heapLargest/1024)} kB`:'';
  $('uptime').textContent=age(s.uptime); $('heap').textContent=Math.round(s.heap/1024)+' kB'; $('version').textContent=s.version; $('errors').textContent=s.failed?'DMX driver error':`${s.dmxErrors} DMX errors · ${s.invalid} invalid packets · ${s.filtered??0} IP-filtered`;
  $('subtitle').textContent=`${s.hostname} · Universe ${s.universe} · ${s.failed?'Driver error':'512 channels available'}`;
  $('blackout').disabled=!online; $('blackout').setAttribute('aria-disabled',String(!online||blackoutBusy)); $('blackout').classList.toggle('engaged',online&&s.blackout); $('blackout').setAttribute('aria-pressed',String(online&&s.blackout)); $('blackout').replaceChildren(document.createTextNode(!online?'Blackout unknown':blackoutBusy?'Blackout pending…':s.blackout?'● Blackout active':'Blackout = Off'),Object.assign(document.createElement('span'),{textContent:!online?'Controller disconnected':blackoutBusy?'Waiting for confirmation':s.blackout?'Light suppressed · press to release':'Press to activate'}));
  const hints={manual:'Manual controls the universe. Art-Net can still be received without overriding the output.',artnet:'Art-Net controls the output. Select Manual to take over; color values start at zero.',auto:'The RGBW cycle runs red, green, blue, white and blackout on the selected fixture.',show:'The chase controls the universe. Use the timeline transport for pause, speed and stop.',scheduled:'Scheduled show controls the output. View the schedule or choose another source to stop and disarm it.'};
  $('modeHint').textContent=hints[s.mode]; $('fixtureHint').textContent=!s.fixtureWidth?'Choose a fixture below. Add devices under Setup → Fixtures.':manual?(s.blackout?'Manual · editing values while blackout suppresses light output.':'Manual · changes are sent immediately.'):auto?'RGBW test active · adjust intensity and cycle time below.':s.mode==='artnet'?'Art-Net output · select Manual to take over.':s.mode==='show'?'Chase playback · use the playback controls.':'Scheduled show · see schedule status and controls.';
  document.querySelectorAll('[data-mode]').forEach(button=> { button.classList.toggle('selected',button.dataset.mode===s.mode); button.disabled=!online||(button.dataset.mode==='auto'&&!s.fixtureWidth); button.setAttribute('aria-pressed',String(button.dataset.mode===s.mode)); });
  for (let i=0;i<4;i++) {
    for (const id of ['rgb'+i,'num'+i]) { const element=$(id); element.disabled=!online||!manual||!s.fixtureWidth; if (writable('rgbw',element)) element.value=(manual?s.web:s.output)[s.rgbAddress-1+i]; }
  }
  document.querySelectorAll('.preset').forEach(button=>button.disabled=!online||!manual||!s.fixtureWidth); $('picker').disabled=!online||!manual||!s.fixtureWidth;
  $('master').disabled=!online||(!manual&&!auto); if (writable('master',$('master'))) { $('master').value=Math.round(s.master*100/255); $('masterValue').textContent=$('master').value+'%'; }
  $('address').max=513-s.fixtureWidth; $('address').disabled=!online||!s.fixtureWidth; $('applyAddress').disabled=!online||!s.fixtureWidth; if (writable('address',$('address'))) $('address').value=s.address;
  $('fixtureFootprint').textContent=!s.fixtureWidth?'No Ayra RGBW fixture':String(s.address).padStart(3,'0')+' – '+String(s.address+s.fixtureWidth-1).padStart(3,'0');
  $('autoControls').hidden=!auto; $('speed').disabled=!online; if (writable('speed',$('speed'))) { $('speed').value=s.speed; $('speedValue').textContent=(s.speed/1000).toLocaleString('en-GB')+' s'; }
  const raw=s.output.slice(s.rgbAddress-1,s.rgbAddress+3); const values=raw.map(v=>s.fixtureWidth===7?Math.round(v*s.output[s.address-1]/255):v); const rgb=values.slice(0,3).map(v=>Math.min(255,v+values[3]));
  $('preview').style.backgroundColor=online?`rgb(${rgb.join(',')})`:'#172234'; $('previewLabel').textContent=!online?'Last known output · disconnected':s.blackout?'Blackout · light output suppressed':values.some(v=>v)?'DMX output':'DMX values at zero'; $('outputValues').textContent=values.map((v,i)=>'RGBW'[i]+' '+v).join(' · ');
  if (writable('rgbw',$('picker'))) $('picker').value='#'+s.web.slice(s.rgbAddress-1,s.rgbAddress+2).map(v=>v.toString(16).padStart(2,'0')).join('');
  $('clear').disabled=!online||!manual; $('applyGroup').disabled=!online; $('saveLayout').disabled=!online||!s.layoutDirty; $('saveLayout').textContent=s.layoutDirty?'Save layout *':'Layout saved';
  for (const [channel,row] of rows) {
    row.slider.disabled=row.value.disabled=row.reset.disabled=!online||!manual; row.name.disabled=!online;
    if (writable('ch:'+channel,row.slider)) row.slider.value=s.web[channel-1]; if (writable('ch:'+channel,row.value)) row.value.value=s.web[channel-1];
    row.actual.textContent='Out '+s.output[channel-1]; row.card.classList.toggle('has-output',s.output[channel-1]>0);
  }
  if (typeof renderScheduleState==='function') renderScheduleState();
  if (typeof renderStudioState==='function') renderStudioState();
  else if (typeof renderUX==='function') renderUX();
}
function connection() {
  online=Date.now()-seen<5000;window.dispatchEvent(new Event('controller-connection'));
  $('connection').className='badge '+(online?'online':'offline'); $('connection').textContent=state?.simulation?(online?'Demo ready':'Demo unavailable'):online?(ws?.readyState===WebSocket.OPEN?'Live connected':'Connected · HTTP'):'Disconnected';
  const rssi=state?.rssi,$wifiRssi=$('wifiRssi');$wifiRssi.hidden=!online||!state?.wifi||!Number.isFinite(rssi)||rssi>=0;
  if(!$wifiRssi.hidden){$wifiRssi.textContent='RSSI '+Math.round(rssi)+' dBm';$wifiRssi.setAttribute('aria-label','Controller Wi-Fi signal strength: '+Math.round(rssi)+' dBm');}
  if (state) renderState();
}
function apply(next) {
  if(!next||!Array.isArray(next.output)||next.output.length!==512||(!next.webEqualsOutput&&(!Array.isArray(next.web)||next.web.length!==512))||!next.studio||!Number.isFinite(next.hz))throw Error('Incomplete controller state; reconnecting…');
  if(next.webEqualsOutput)next.web=[...next.output];state=next; seen=Date.now(); connection();window.dispatchEvent(new CustomEvent('controller-state',{detail:state}));
}
function connectSocket() {
  const socket=new WebSocket(`ws://${location.host}/ws?csrf=${encodeURIComponent(csrf)}`);
  ws=socket;socketSeen=Date.now();
  socket.onopen=()=> { if(ws!==socket)return;retry=1000;connection(); };
  socket.onmessage=event=> { if(ws!==socket)return;try {
    const next=JSON.parse(event.data);socketSeen=Date.now();
    if(Number.isInteger(next.fogRejected)){fogRejected(next.fogRejected);return;}
    if(['triggerArmed','triggerRejected','triggerSent'].some(key=>Number.isInteger(next[key]))){triggerReply(next);return;}
    apply(next);
  } catch {} };
  socket.onerror=()=>socket.close();
  socket.onclose=()=> { if(ws!==socket)return;ws=null;connection();setTimeout(reconnectSocket,retry);retry=Math.min(5000,retry*2); };
}
async function reconnectSocket() {
  if(socketConnecting || (ws && ws.readyState<=WebSocket.OPEN))return;
  socketConnecting=true;
  try { csrf=(await get('/api/bootstrap')).csrf; connectSocket(); }
  catch { setTimeout(reconnectSocket,5000); }
  finally { socketConnecting=false; }
}
async function refreshConnection() {
  if(!initialized)return;
  // TCP can remain OPEN after Wi-Fi loss. Recover without waiting for onclose.
  if(ws && ws.readyState<=WebSocket.OPEN && Date.now()-socketSeen>=5000) {
    const stale=ws;ws=null;stale.close();setTimeout(reconnectSocket,1000);
  }
  connection();
  if ((!ws || ws.readyState!==WebSocket.OPEN) && !polling && Date.now()-lastPoll>900) {
    lastPoll=Date.now();polling=true;
    try { apply(await get('/api/state')); } catch {}
    finally { polling=false; }
  }
}
setInterval(refreshConnection,1000);
async function initializeConnection() {
  if(initializing||initialized)return;
  initializing=true;
  try {
    csrf=(await get('/api/bootstrap')).csrf;
    if(typeof csrf!=='string'||!csrf)throw Error('Controller login is not ready yet.');
    const nextLayout=await get('/api/layout');
    if(!nextLayout||!Array.isArray(nextLayout.names)||!Array.isArray(nextLayout.groups))throw Error('Channel layout is not ready yet.');
    layout=nextLayout;renderLayout();apply(await get('/api/state'));initialized=true;connectSocket();
  } catch(error) { toast(error.message,true); $('subtitle').textContent='Connecting to the controller… Retrying automatically.'; }
  finally {initializing=false;if(!initialized)setTimeout(initializeConnection,2000);}
}
// Let all deferred UI modules finish registering before the first state render.
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initializeConnection,{once:true});
else void initializeConnection();

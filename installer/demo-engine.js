/* Browser-only receiver. Never embedded in firmware and never sends DMX. */
const DemoEngine=(()=>{
 let base=null,serial=0,clockOffset=0,planSaved=false,replacedAt=0;const details=new Map();
 const reject=(message,status=409)=>{throw Object.assign(Error(message),{status});};
 const int=(v,min,max)=>Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
 const mask=hex=>Array.from({length:512},(_,i)=>i+1).filter(ch=>parseInt((hex||'').slice(((ch-1)>>3)*2,((ch-1)>>3)*2+2),16)&(1<<((ch-1)%8)));
 const hex=chs=>{const b=Array(64).fill(0);chs.forEach(ch=>b[(ch-1)>>3]|=1<<((ch-1)%8));return b.map(v=>v.toString(16).padStart(2,'0')).join('');};
 const now=()=>Date.now()+clockOffset;
 const reviewed=(f,p)=>f&&p&&([0,2].includes(f.profile)||p.reviewed||p.verified);
 const channel=ch=>{for(const f of mockCatalog.fixtures)if(f){const p=mockProfiles[f.profile],off=ch-f.address;if(p&&off>=0&&off<p.channels.length)return{f,p,c:p.channels[off],off};}return null;};
 const position=(p,off)=>!!FixtureProfiles.position(p.channels[off])||p.channels.some(c=>c.position?.fine===off+1);
 const ensureBase=()=>{base??=[...mockState.web];};
 function changed(){mockState.studio.dirty=true;mockState.studio.revision++;}
 function editing(){if(mockState.schedule.armed||mockState.schedule.active||mockState.mode==='show'||mockState.mode==='scheduled')reject('Stop playback and disarm the schedule before editing the library.');}
 function available(){if(mockState.schedule.armed||mockState.schedule.active||!['manual','show'].includes(mockState.mode))reject('Take manual control first.');}
 function tempo(){return mockState.studio.tempo??={rate:100,bpm:0,chases:Array(8).fill(0),movements:Array(4).fill(0)};}
 function beats(l){return l.kind==='movement'?tempo().movements[l.target]:l.kind==='chase'?tempo().chases[l.target]:0;}
 function tempoSpeed(l){
  const count=beats(l),{rate,bpm}=tempo();
  if(!count)return 100;
  if(!bpm)return rate;
  const duration=l.kind==='movement'?l.cycle:mockCatalog.shows[l.target].steps.reduce((n,s)=>n+s.fade+s.hold,0);
  return Math.max(25,Math.min(400,Math.round(duration*bpm/(600*count))));
 }
 function changeTempo(c,s){
  available();
  if(s.playbacks.some(l=>l.kind==='sequence'))reject('Stop the active show before changing Live tempo.');
  const settings=tempo();
  if(c.kind!==undefined){
   const list=c.kind==='chase'?'shows':c.kind==='movement'?'movements':null;
   if(!list||!mockCatalog[list][c.index]||!int(c.beats,0,16))reject('Choose an effect and 0–16 beats.',400);
   settings[c.kind==='chase'?'chases':'movements'][c.index]=Number(c.beats);
  }else{
   if(!int(c.rate,25,400)||!(c.bpm===0||int(c.bpm,30,240)))reject('Invalid Live tempo.',400);
   settings.rate=Number(c.rate);settings.bpm=Number(c.bpm);
  }
  const stamp=now();
  for(const l of s.playbacks){
   if(c.kind!==undefined?(l.kind!==c.kind||l.target!==Number(c.index)):!beats(l))continue;
   const d=details.get(l.instance);
   d.elapsed+=l.paused?0:(stamp-d.started)*l.speed/100;
   d.started=stamp;l.speed=tempoSpeed(l);
  }
 }
 function checkedScene(item){
  if(!item||typeof item.name!=='string'||!item.name.trim()||new TextEncoder().encode(item.name).length>24||!Array.isArray(item.values)||item.values.length!==512||!item.values.every(v=>Number.isInteger(v)&&v>=0&&v<=255)||!/^[0-9a-f]{128}$/.test(item.maskHex||''))reject('Enter a scene name and valid recorded channels.',400);
  const selected=mask(item.maskHex);if(!selected.length)reject('Select at least one channel.',400);
  for(const ch of selected){const row=channel(ch);if(!row||!reviewed(row.f,row.p)){if(item.maskHex!=='ff'.repeat(64)||item.values[ch-1])reject('Scenes require patched, reviewed profiles.');}}
  return{name:item.name.trim(),maskHex:item.maskHex,channels:selected.length,values:item.values.map((v,i)=>selected.includes(i+1)?v:0)};
 }
 function clear(){mockState.studio.replacedPads=0;mockState.studio.playbacks=[];details.clear();mockState.studio.activePad=-1;mockState.studio.running=false;mockState.studio.paused=false;mockState.studio.finished=false;}
 function release(l,hold=false){for(const ch of mask(l.demoMask)){const row=channel(ch);if(hold&&l.kind==='movement'||row&&position(row.p,row.off))continue;base[ch-1]=hold?0:row&&typeof row.c.blackout==='number'?row.c.blackout:0;}details.delete(l.instance);}
 function output(){mockState.output=mockState.web.map((v,i)=>{if(!mockState.blackout)return v;const row=channel(i+1);if(row&&(position(row.p,row.off)||row.c.blackout==='keep'))return v;return row&&typeof row.c.blackout==='number'?row.c.blackout:0;});}
 function localDate(ms){const p=Object.fromEntries(new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ms)).map(p=>[p.type,p.value]));return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;}
 function parseDate(value){if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(value||''))reject('Enter a valid Amsterdam date.',400);const input=value.length===16?value+':00':value,guess=Date.parse(input+'Z');for(const off of [3600000,7200000])if(localDate(guess-off)===input)return guess-off;reject('This Amsterdam time is invalid or ambiguous. Choose another time.',400);}
 function actionMask(a){if(a.kind===1)return mockCatalog.scenes[a.target]?.maskHex;if(a.kind===2){const s=mockCatalog.shows[a.target];return s&&mockCatalog.scenes[s.steps[0]?.scene]?.maskHex;}if(a.kind===3){const m=mockCatalog.movements[a.target],f=m&&mockCatalog.fixtures[m.fixture],p=f&&mockProfiles[f.profile];return f?hex(m.offsets.flatMap(off=>p.channels[off]?.position?.fine?[f.address+off,f.address+p.channels[off].position.fine-1]:[f.address+off])):null;}return null;}
 function validShow(item){if(!item?.name?.trim()||!item.steps?.length||item.steps.length>16)reject('Enter a name and 1–16 steps.',400);for(const step of item.steps){if(step.description!==undefined&&(typeof step.description!=='string'||new TextEncoder().encode(step.description).length>48||/[\x00-\x1f]/.test(step.description)))reject('Use a shorter, single-line step description.',400);const used=new Set();if(!int(step.seconds,1,3600)||!step.actions?.length||step.actions.length>4)reject('Use 1–4 actions and 1–3600 seconds per step.',400);for(const a of step.actions){const m=actionMask(a);if(!m)reject('Choose an existing scene, chase or movement.',400);for(const ch of mask(m)){if(used.has(ch))reject('Actions overlap. Choose separate channel selections.');used.add(ch);}}}return{...structuredClone(item),duration:item.steps.reduce((n,s)=>n+s.seconds,0),channels:512};}
 function sceneFrame(index){return mockCatalog.scenes[index]?.values||Array(512).fill(0);}
 function actionFrame(kind,target,elapsed,origin){
  if(kind==='scene')return sceneFrame(target);if(kind==='color')return origin;
  if(kind==='movement'){const m=mockCatalog.movements[target],f=m&&mockCatalog.fixtures[m.fixture];const frame=[...origin];if(!f)return frame;for(const [i,off]of m.offsets.entries()){const phase=m.pattern===1?0:m.pattern===2?(i%2)*.5:i/Math.max(1,m.offsets.length)*(m.spread??100)/100;const t=elapsed/(m.cycle||4000)+(m.reverse?-phase:phase);frame[f.address+off-1]=Math.round(m.low+(m.high-m.low)*(1-Math.cos(t*Math.PI*2))/2);}return frame;}
  if(kind==='chase'){const show=mockCatalog.shows[target];if(!show?.steps?.length)return origin;const duration=show.steps.reduce((n,s)=>n+s.fade+s.hold,0),loop=Math.floor(elapsed/duration);let time=elapsed%duration,step=0;while(step<show.steps.length-1&&time>=show.steps[step].fade+show.steps[step].hold){time-=show.steps[step].fade+show.steps[step].hold;step++;}const s=show.steps[step],to=sceneFrame(s.scene),from=step?sceneFrame(show.steps[step-1].scene):loop?sceneFrame(show.steps.at(-1).scene):origin;return to.map((v,i)=>{const c=channel(i+1)?.c;return time>=s.fade||!s.fade?v:['dimmer','red','green','blue','white'].includes(c?.function)?Math.round(from[i]+(v-from[i])*time/s.fade):from[i];});}
  if(kind==='sequence'){const show=mockCatalog.sequences[target];let time=elapsed,step=0;while(step<show.steps.length&&time>=show.steps[step].seconds*1000){time-=show.steps[step].seconds*1000;step++;}if(step>=show.steps.length)return Array(512).fill(0);const frame=Array(512).fill(0);for(const a of show.steps[step].actions){const values=actionFrame(['','scene','chase','movement'][a.kind],a.target,time,frame);for(const ch of mask(actionMask(a)))frame[ch-1]=values[ch-1];}return frame;}return origin;
 }
 function tick(){
  const s=mockState.studio,t=now();tempo();if(Date.now()-replacedAt>=5000)s.replacedPads=0;mockState.schedule.canSyncClock=!mockState.schedule.armed&&!mockState.schedule.active&&!['show','scheduled'].includes(mockState.mode);mockState.schedule.utcMs=t;mockState.schedule.local=localDate(t).replace('T',' ')+' · demo clock';mockState.schedule.newYearDate=localDate(Date.UTC(new Date(t).getUTCFullYear()+1,0,1)-3600000);mockState.schedule.newYear=parseDate(mockState.schedule.newYearDate)/1000;
  if(mockState.schedule.armed&&t>=mockState.schedule.target*1000){mockState.schedule.armed=false;mockState.schedule.active=true;mockState.schedule.result='running';start(mockState.schedule.show>=8?'sequence':'chase',mockState.schedule.show>=8?mockState.schedule.show-8:mockState.schedule.show,-1,true);mockState.mode='scheduled';}
  if(!s.playbacks?.length){output();return;}ensureBase();const frame=[...base];
  for(const l of [...s.playbacks]){const d=details.get(l.instance)||{started:t,elapsed:0,origin:[...mockState.web]};details.set(l.instance,d);const elapsed=d.elapsed+(l.paused?0:(t-d.started)*l.speed/100);const values=actionFrame(l.kind,l.target,elapsed,d.origin);for(const ch of mask(l.demoMask))frame[ch-1]=values[ch-1];if(l.kind==='sequence'){const show=mockCatalog.sequences[l.target];l.remainingMs=Math.max(0,show.duration*1000-elapsed);let time=elapsed;l.step=0;while(l.step<show.steps.length-1&&time>=show.steps[l.step].seconds*1000){time-=show.steps[l.step].seconds*1000;l.step++;}if(!l.remainingMs){clear();base=Array(512).fill(0);mockState.mode='manual';mockState.schedule.active=false;mockState.schedule.result='complete';mockState.web=[...base];output();return;}}}
  mockState.web=frame;output();s.running=s.playbacks.some(l=>l.running);s.paused=s.playbacks.some(l=>l.running)&&s.playbacks.filter(l=>l.running).every(l=>l.paused);s.activePad=s.playbacks.at(-1)?.pad??-1;
 }
 function start(kind,target,pad,replacing=false){
  if(!replacing)available();tick();ensureBase();const h=kind==='sequence'?'ff'.repeat(64):actionMask({kind:{scene:1,chase:2,movement:3}[kind],target});if(!h)reject('Choose an available item.');const incoming=new Set(mask(h));const old=mockState.studio.playbacks||[];if(old.some(l=>l.kind==='sequence')&&kind!=='sequence')reject('Stop the Show before starting other effects.');const removed=kind==='sequence'?old:old.filter(l=>mask(l.demoMask).some(ch=>incoming.has(ch)));const keep=old.filter(l=>!removed.includes(l));if(keep.length>=4)reject('Four playbacks are active. Stop one first.');base=[...mockState.web];mockState.studio.replacedPads=kind==='sequence'?0:removed.reduce((bits,l)=>l.pad>=0&&l.pad!==pad?bits|(1<<l.pad):bits,0);replacedAt=Date.now();removed.forEach(l=>release(l));let slot=0;while(keep.some(l=>l.slot===slot))slot++;const l={slot,instance:++serial,pad,kind,target,channels:incoming.size,running:!['scene','color'].includes(kind),paused:false,finished:false,step:0,speed:100,cycle:mockCatalog.movements[target]?.cycle||4000,demoMask:h};if(!replacing)l.speed=tempoSpeed(l);details.set(l.instance,{started:now(),elapsed:0,origin:[...mockState.web]});mockState.studio.playbacks=[...keep,l];mockState.mode=l.running||keep.some(l=>l.running)?'show':'manual';tick();
 }
 function control(c){
  if(c.action==='mode'){if(!['manual','artnet','auto'].includes(c.mode))reject('Invalid source.',400);clear();base=Array(512).fill(0);mockState.web=[...base];mockState.mode=c.mode;mockState.schedule.armed=mockState.schedule.active=false;mockState.schedule.result='idle';output();return;}
  if(c.action==='blackout'){mockState.blackout=Number(c.value)===1;output();return;}
  if(c.action==='fixtureColor'){if(mockState.mode!=='manual'||mockState.schedule.armed)reject('Choose Manual first.');const f=mockCatalog.fixtures[Number(c.index)],p=f&&mockProfiles[f.profile];if(!p||Number(c.revision)!==mockState.studio.revision)reject('Fixture patch changed; refresh.');const groups=FixtureProfiles.colorGroups(p).filter(g=>!Number(c.group)||g.id===Number(c.group));if(!groups.length)reject('Choose a color group.',400);for(const g of groups)for(const [i,key]of ['red','green','blue','white'].entries())if(g.channels[key]!==undefined&&(Number(c.components)&(1<<i))){const value=c[['r','g','b','w'][i]];if(!int(value,0,255))reject('Use values 0–255.',400);mockState.web[f.address+g.channels[key]-1]=Number(value);}base=[...mockState.web];output();return;}
  if(c.action==='channel'){if(mockState.mode!=='manual'||!int(c.channel,1,512)||!int(c.value,0,255))reject('Choose Manual and a channel value 0–255.',400);mockState.web[Number(c.channel)-1]=Number(c.value);base=[...mockState.web];output();return;}
  reject('This device action is not available in the demo. No change was made.');
 }
 function studio(c){
  const s=mockState.studio;if(c.action==='save'){s.dirty=false;return;}
  if(c.action==='tempo')return changeTempo(c,s);
  if(c.action==='liveColor'||c.action==='saveColorScene'){const old=[...s.playbacks],response=mockColorRequest(c);if(response.ok&&c.action==='liveColor'){const removed=old.filter(l=>!s.playbacks.includes(l));s.replacedPads=removed.reduce((bits,l)=>l.pad>=0?bits|(1<<l.pad):bits,0);replacedAt=Date.now();removed.forEach(l=>details.delete(l.instance));base=[...mockState.web];const l=s.playbacks.find(l=>l.kind==='color');l.instance=++serial;details.set(l.instance,{started:now(),elapsed:0,origin:[...mockState.web]});}return response;}
  if(c.action==='launchPad'){const p=mockCatalog.pads[c.index];if(!p?.kind)reject('Assign this pad first.');start(['','scene','chase','movement','sequence'][p.kind],p.target,c.index);return;}
  if(c.action==='playSequence'||c.action==='play'||c.action==='applyScene'){start(c.action==='playSequence'?'sequence':c.action==='play'?'chase':'scene',Number(c.index),-1);return;}
  if(c.action==='stopOutput'||c.action==='stop'){available();clear();base=Array(512).fill(0);mockState.web=[...base];mockState.mode='manual';output();return;}
  if(c.action==='stopLayer'){available();const l=s.playbacks.find(l=>l.slot===Number(c.slot)&&l.instance===Number(c.instance));if(!l)reject('Playback changed; refresh.');tick();base=[...mockState.web];release(l,true);s.playbacks=s.playbacks.filter(v=>v!==l);mockState.mode=s.playbacks.some(l=>l.running)?'show':'manual';mockState.web=[...base];tick();return;}
  if(['pause','resume','restartAll','restartLayer','speed'].includes(c.action)){available();tick();for(const l of s.playbacks){if(c.slot!==undefined&&(l.slot!==Number(c.slot)||l.instance!==Number(c.instance)))continue;const d=details.get(l.instance);if(!d||(!l.running&&['pause','resume','speed'].includes(c.action)))continue;d.elapsed+=l.paused?0:(now()-d.started)*l.speed/100;d.started=now();if(c.action==='pause'||c.action==='resume')l.paused=c.action==='pause';if(c.action==='speed'&&!beats(l)&&int(c.value,25,400))l.speed=Number(c.value);if(c.action.startsWith('restart')){d.elapsed=0;l.paused=false;}}return;}
  if(c.action==='select'){const index=Number(c.index),f=mockCatalog.fixtures[index];if(!f)reject('Choose a patched fixture.');s.selected=index;s.profile=f.profile;mockState.address=f.address;mockState.rgbAddress=f.address+(f.profile===2?2:0);mockState.fixtureWidth=mockProfiles[f.profile].channels.length;return;}
  editing();const i=Number(c.index);
  if(c.action==='deleteSelected'||c.action==='duplicateSelected')return mockBulkRequest(c);
  if(c.action==='capture'||c.action==='captureNew'||c.action==='editScene'||c.action==='scene'){
   if(c.action!=='editScene'&&(mockState.mode!=='manual'||mockState.blackout))reject('Choose Manual and release blackout before capturing.');
   if(c.action==='editScene'&&Number(c.revision)!==s.revision)reject('Library changed. Discard the draft and reopen the scene.');if(!int(i,0,31))reject('Choose a scene.',400);
   if(c.action==='captureNew'&&(Number(c.revision)!==s.revision||mockCatalog.scenes[i]))reject('Library changed; choose another empty scene.');
   if(c.action==='captureNew'&&c.padColor!==undefined&&!int(c.padColor,0,7))reject('Choose a valid pad color.',400);
   const next=checkedScene(['scene','editScene'].includes(c.action)?c.item:{name:c.name,maskHex:c.maskHex||'ff'.repeat(64),values:[...mockState.web]});
   const pad=c.assignPad?mockCatalog.pads.findIndex(p=>!p.kind):-1;if(c.assignPad&&pad<0)reject('All pads are assigned.');
   for(const show of mockCatalog.shows)if(show?.steps?.some(step=>step.scene===i)&&show.steps.some(step=>(step.scene===i?next.maskHex:mockCatalog.scenes[step.scene]?.maskHex)!==next.maskHex))reject('Chase steps must include the same channels.');
   mockCatalog.scenes[i]=next;if(pad>=0)mockCatalog.pads[pad]={kind:1,target:i,name:'',color:c.action==='captureNew'?Number(c.padColor??5):5};changed();return;
  }
  if(c.action==='renameScene'){if(!mockCatalog.scenes[i]||!c.name?.trim())reject('Choose a scene and name.',400);mockCatalog.scenes[i].name=c.name.trim();changed();return;}
  if(c.action==='deleteScene'){if(mockCatalog.shows.some(s=>s?.steps?.some(step=>step.scene===i)))reject('Remove this scene from its chases first.');mockCatalog.scenes[i]=null;mockCatalog.pads.forEach((p,j)=>{if(p.kind===1&&p.target===i)mockCatalog.pads[j]={kind:0,target:0,name:'',color:5};});changed();return;}
  if(c.action==='show'){if(!c.item?.name?.trim()||!c.item.steps?.length)reject('Enter a name and scenes.',400);const masks=c.item.steps.map(s=>mockCatalog.scenes[s.scene]?.maskHex);if(!masks[0]||masks.some(m=>m!==masks[0]))reject('All chase steps must use the same channels.');mockCatalog.shows[i]={...structuredClone(c.item),channels:mask(masks[0]).length,maskHex:masks[0]};changed();return;}
  if(c.action==='sequence'){mockCatalog.sequences[i]=validShow(c.item);changed();return;}
  if(c.action==='fixture'){
   if(!int(i,0,7)||!c.name?.trim()||!mockProfiles[c.profile]||!int(c.address,1,512))reject('Choose a fixture name, profile and address.',400);const width=mockProfiles[c.profile].channels.length,end=c.address+width-1;if(end>512)reject('The fixture extends beyond channel 512.');for(const [j,f]of mockCatalog.fixtures.entries())if(f&&j!==i&&c.address<=f.address+mockProfiles[f.profile].channels.length-1&&end>=f.address)reject('DMX range overlaps with '+f.name+'. Choose a free start address.');const old=mockCatalog.fixtures[i];if(old&&old.profile!==c.profile&&mockCatalog.scenes.some(s=>s&&mask(s.maskHex).some(ch=>ch>=old.address&&ch<old.address+mockProfiles[old.profile].channels.length)))reject('Use a new fixture for a different profile layout.');mockCatalog.fixtures[i]={name:c.name,profile:c.profile,address:c.address};mockState.blackout=true;changed();return;
  }
  if(c.action==='fixtureDefaults'||c.action==='fixtureChannel'){const f=mockCatalog.fixtures[i],p=f&&mockProfiles[f.profile];if(!p||mockState.mode!=='manual')reject('Choose Manual and a fixture.');if(c.action==='fixtureDefaults')p.channels.forEach((v,off)=>mockState.web[f.address+off-1]=v.default);else mockState.web[f.address+c.channel-1]=c.value;base=[...mockState.web];output();return;}
  if(c.action==='fixtureDimmers'){const f=mockCatalog.fixtures[i],p=f&&mockProfiles[f.profile];if(!p||mockState.mode!=='manual'||Number(c.revision)!==s.revision||!int(c.value,0,255))reject('Choose Manual and refresh the fixture.');const dimmers=p.channels.flatMap((ch,off)=>ch.function==='dimmer'?[f.address+off-1]:[]);if(!dimmers.length)reject('This fixture has no dimmer.');dimmers.forEach(ch=>mockState.web[ch]=Number(c.value));base=[...mockState.web];output();return;}
  if(c.action==='pad'){if(!int(i,0,15))reject('Choose a pad.',400);mockCatalog.pads[i]=structuredClone(c.item);changed();return;}
  if(c.action==='clearPads'){if(!c.confirm||s.playbacks.length)reject('Stop playback and confirm clearing pads.');mockCatalog.pads=Array.from({length:16},()=>({kind:0,target:0,name:'',color:5}));changed();return;}
  if(c.action==='profile'){mockProfiles[i+3]=FixtureProfiles.normalize(c.item);changed();return;}
  if(c.action==='deleteProfile'){if(mockCatalog.fixtures.some(f=>f?.profile===i+3))reject('Remove fixtures using this profile first.');mockProfiles[i+3]=null;changed();return;}
  if(c.action==='preset'){mockCatalog.presets[i]=structuredClone(c.item);changed();return;}
  if(c.action==='movement'){mockCatalog.movements[i]=structuredClone(c.item);changed();return;}
  if(['deleteSequence','deleteShow','deleteMovement','deletePreset'].includes(c.action)){const list={deleteSequence:'sequences',deleteShow:'shows',deleteMovement:'movements',deletePreset:'presets'}[c.action];mockCatalog[list][i]=null;if(c.action==='deleteShow')tempo().chases[i]=0;if(c.action==='deleteMovement')tempo().movements[i]=0;changed();return;}
  reject('This demo action is not supported. No changes were saved.');
 }
 function schedule(c){const s=mockState.schedule;if(c.action==='syncBrowser'||c.action==='sync'){if(!s.canSyncClock)reject('Disarm and stop playback before syncing the clock.');clockOffset=c.action==='syncBrowser'?Number(c.utcMs)-Date.now():0;Object.assign(s,{trusted:true,synced:true,clockSource:c.action==='syncBrowser'?'browser':'ntp',syncAge:0});s.revision++;tick();return;}
  if(c.action==='disarm'||c.action==='stop'){s.armed=s.active=false;s.result='idle';clear();base=Array(512).fill(0);mockState.web=[...base];mockState.mode='manual';output();return;}
  if(s.armed||s.active)reject('Disarm or stop the schedule first.');const show=Number(c.show),item=show>=8?mockCatalog.sequences[show-8]:mockCatalog.shows[show];if(!item||mockState.studio.dirty)reject('Choose a saved chase or Show and Save library first.');const duration=show>=8?item.duration:Number(c.duration);if(!int(duration,1,show>=8?57600:3600))reject('Choose a valid duration.',400);
  if(c.action==='save'||c.action==='arm'){const target=parseDate(c.date);if(c.action==='arm'&&(!s.trusted||target<now()+5000))reject('Sync the clock and choose a future start at least 5 seconds away.');Object.assign(s,{date:c.date,target:target/1000,duration,show,armed:c.action==='arm',active:false,result:c.action==='arm'?'armed':'idle'});planSaved=true;s.planSaved=planSaved;s.revision++;if(s.armed){clear();base=Array(512).fill(0);mockState.web=[...base];mockState.mode='scheduled';}output();return;}
  if(c.action==='start'||c.action==='test'){if(mockState.blackout)reject('Release blackout first.');start(show>=8?'sequence':'chase',show>=8?show-8:show,-1);s.active=true;s.result='manual_running';s.show=show;s.duration=duration;return;}
  reject('This schedule action is not available in the demo.');
 }
 function request(path,c,includeState=false){try{let result;if(path==='/api/control')result=control(c);else if(path==='/api/studio')result=studio(c);else if(path==='/api/schedule')result=schedule(c);else reject('This device action is unavailable in the demo.');if(result instanceof Response)return result;tick();return demoResponse(includeState?mockState:{ok:true});}catch(e){return demoResponse({message:e.message},e.status||400);}}
 return{request,tick};
})();

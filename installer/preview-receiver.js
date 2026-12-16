/* Website demo only. Never included by tools/embed_web.py. All device APIs are
 * intercepted; unknown device actions are rejected instead of sent anywhere. */
mockState.hostname='dmx-demo';mockState.ip='192.0.2.10';mockState.version='Browser demo';
mockState.network={mode:'hotspot',ssid:'DMX-Light-Studio-demo',clients:1,dhcpServer:true,channel:1};
mockState.studio.playbacks=[];
mockCatalog.scenes=Array(32).fill(null);
function demoScene(name,values){const channels=[1,3,4,5,6],bytes=Array(64).fill(0);channels.forEach(c=>bytes[(c-1)>>3]|=1<<((c-1)%8));return {name,channels:5,maskHex:bytes.map(v=>v.toString(16).padStart(2,'0')).join(''),values:[200,0,...values,0,...Array(505).fill(0)]};}
mockCatalog.scenes[0]=demoScene('Blue',[0,0,180,0]);mockCatalog.scenes[1]=demoScene('Amber',[200,100,0,0]);mockCatalog.scenes[2]=demoScene('Magenta',[160,0,160,0]);
mockCatalog.shows=Array(8).fill(null);mockCatalog.shows[0]={name:'Color cycle',loops:0,steps:[{scene:0,fade:1000,hold:2000},{scene:1,fade:1000,hold:2000},{scene:2,fade:1000,hold:2000}],channels:5,maskHex:mockCatalog.scenes[0].maskHex};
mockCatalog.pads=Array.from({length:16},(_,i)=>({kind:i<3?1:i===3?2:0,target:i<3?i:0,name:'',color:[5,1,7,4][i%4]}));
mockCatalog.fixtures[0].name='Demo PAR';mockCatalog.fixtures[0].profile=2;mockCatalog.fixtures[0].address=1;
mockProfiles[4]=demoMovementProfile;mockCatalog.fixtures[1]={name:'Demo moving fixture',profile:4,address:8};
function demoMask(channels){const b=Array(64).fill(0);channels.forEach(c=>b[(c-1)>>3]|=1<<((c-1)%8));return b.map(v=>v.toString(16).padStart(2,'0')).join('');}
function effectScene(name,channels,values){return {name,channels:channels.length,maskHex:demoMask(channels),values:Array.from({length:512},(_,i)=>values[i+1]||0)};}
const demoColors=[17,19,20,21,22,23,24,25,26],demoArms=[11,12,13,14,15,16];
mockCatalog.scenes[3]=effectScene('Beam Blue',demoColors,{17:180,21:200,25:200});mockCatalog.scenes[4]=effectScene('Beam Amber',demoColors,{17:180,19:220,20:100,23:220,24:100});mockCatalog.scenes[5]=effectScene('Strobe',[18,29,30],{18:40});mockCatalog.scenes[6]=effectScene('Arms Up',demoArms,Object.fromEntries(demoArms.map(c=>[c,127])));
mockCatalog.movements[0]={name:'Slow Wave',fixture:1,pattern:0,spread:100,cycle:4000,reverse:false,low:50,high:127,offsets:[3,4,5,6,7,8],channels:6};
mockCatalog.sequences[0]={name:'Opening show',duration:180,channels:15,steps:[{seconds:120,actions:[{kind:1,target:3},{kind:3,target:0}]},{seconds:60,actions:[{kind:1,target:4},{kind:3,target:0}]}]};
for(const [i,kind,target,color]of [[4,1,3,5],[5,1,4,1],[6,1,5,0],[7,3,0,4],[8,1,6,3],[9,4,0,7]])mockCatalog.pads[i]={kind,target,name:'',color};
mockState.web=[...mockCatalog.scenes[0].values];mockState.output=[...mockState.web];
let demoInstance=0;
const demoMemoryFetch=window.fetch;
function demoBody(options){return options.body instanceof URLSearchParams?Object.fromEntries(options.body):JSON.parse(options.body||'{}');}
function demoResponse(value,status=200){return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});}
window.fetch=async(input,options={})=>{
  const raw=typeof input==='string'?input:input.url;
  const url=new URL(raw,location.href),route=url.pathname;
  const api=route.slice(route.indexOf('/api/'));
  if(route.includes('/api/ui/'))return demoAssetFetch((api.slice(8)==='network'?'settings':api.slice(8))+'.html');
  if(route.endsWith('.css'))return demoAssetFetch(route.split('/').pop());
  if(api==='/api/wifi/networks')return demoResponse({phase:'ready',networks:[{ssid:'Example WiFi',rssi:-42,security:'WPA2',supported:true},{ssid:'Guest network',rssi:-57,security:'WPA2',supported:true}]});
  if(api==='/api/studio'&&options.method==='POST'){
    const c=demoBody(options),s=mockState.studio;
    if(c.action==='liveColor'||c.action==='saveColorScene')return mockColorRequest(c);
    if(c.action==='launchPad'){
      const p=mockCatalog.pads[c.index];if(!p||!p.kind)return demoResponse({message:'Assign this pad first.'},409);
      const mask=p.kind===1?mockCatalog.scenes[p.target]?.maskHex:p.kind===2?mockCatalog.shows[p.target]?.maskHex:p.kind===3?demoMask(demoArms):demoMask([...demoColors,...demoArms]);
      const overlap=(a,b)=>a&&b&&Array.from({length:64},(_,i)=>(parseInt(a.slice(i*2,i*2+2),16)&parseInt(b.slice(i*2,i*2+2),16))).some(Boolean);
      const keep=s.playbacks.filter(old=>!overlap(old.demoMask,mask));if(keep.length>=4)return demoResponse({message:'Up to 4 playbacks can run together.'},409);
      const slots=new Set(keep.map(l=>l.slot));let slot=0;while(slots.has(slot))slot++;
      s.playbacks=[...keep,{slot,instance:++demoInstance,pad:c.index,kind:['','scene','chase','movement','sequence'][p.kind],target:p.target,channels:p.kind===3?6:p.kind===4?15:5,running:p.kind!==1,paused:false,finished:false,step:0,speed:100,cycle:4000,remainingMs:180000,demoMask:mask}];
      const scene=p.kind===1?mockCatalog.scenes[p.target]:p.kind===2?mockCatalog.scenes[mockCatalog.shows[p.target]?.steps[0]?.scene]:null;if(scene){for(let ch=0;ch<512;ch++)if(parseInt(scene.maskHex.slice((ch>>3)*2,(ch>>3)*2+2),16)&(1<<(ch%8)))mockState.web[ch]=scene.values[ch];}
      mockState.output=mockState.blackout?Array(512).fill(0):[...mockState.web];s.activePad=c.index;s.running=s.playbacks.some(l=>l.running);mockState.mode=s.running?'show':'manual';return demoResponse({ok:true});
    }
    if(['stopLayer','stopOutput'].includes(c.action)){const removed=c.action==='stopLayer'?s.playbacks.filter(p=>p.slot===Number(c.slot)):s.playbacks;for(const layer of removed)if(layer.kind!=='movement'&&layer.demoMask)for(let ch=0;ch<512;ch++)if(parseInt(layer.demoMask.slice((ch>>3)*2,(ch>>3)*2+2),16)&(1<<(ch%8)))mockState.web[ch]=0;s.playbacks=c.action==='stopLayer'?s.playbacks.filter(p=>p.slot!==Number(c.slot)):[];s.activePad=s.playbacks[0]?.pad??-1;s.running=s.playbacks.some(p=>p.running);mockState.mode=s.running?'show':'manual';if(!s.playbacks.length){mockState.web.fill(0);}mockState.output=mockState.blackout?Array(512).fill(0):[...mockState.web];return demoResponse({ok:true});}
    if(c.action==='pauseAll'||c.action==='pause'){s.playbacks.forEach(p=>p.paused=true);return demoResponse({ok:true});}
    if(c.action==='restartAll'||c.action==='resume'){s.playbacks.forEach(p=>p.paused=false);return demoResponse({ok:true});}
    if(c.action==='scene'){const values=[...mockState.web],maskHex=c.maskHex||'ff'.repeat(64);mockCatalog.scenes[c.index]={name:c.name||'New scene',values,maskHex,channels:512};s.dirty=true;s.revision++;return demoResponse({ok:true});}
    if(c.action==='deleteScene'){mockCatalog.scenes[c.index]=null;s.dirty=true;s.revision++;return demoResponse({ok:true});}
    if(c.action==='renameScene'&&mockCatalog.scenes[c.index]){mockCatalog.scenes[c.index].name=c.name;s.dirty=true;s.revision++;return demoResponse({ok:true});}
  }
  if(['/settings','/system','/api/backup','/api/restart','/api/network'].includes(api)||route.endsWith('/settings')||route.endsWith('/system'))return demoResponse({message:'This is a browser demo. Device and account settings cannot be changed.'},409);
  if(route.includes('/api/')){try{return await demoMemoryFetch(api,options);}catch{return demoResponse({message:'This device action is not available in the browser demo.'},409);}}
  return demoResponse({message:'Only local demo data is available.'},404);
};
document.addEventListener('click',event=>{const a=event.target.closest('a');if(!a)return;const u=new URL(a.href,location.href);if(u.origin!==location.origin)return;if(u.pathname==='/'||['/settings','/fixtures','/backup'].includes(u.pathname)){event.preventDefault();const page={'/settings':'network','/fixtures':'fixtures','/backup':'backup'}[u.pathname];if(typeof openWorkspace==='function'){const parts=u.hash.slice(1).split('/');openWorkspace(page?'setup':parts[0]||'live',page||parts[1]);}}},true);
if(!location.hash)location.hash='live';

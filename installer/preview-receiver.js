/* Website demo only. Never included by tools/embed_web.py. All device APIs are
 * intercepted; unknown device actions are rejected instead of sent anywhere. */
mockState.hostname='dmx-demo';mockState.ip='192.0.2.10';mockState.version='Browser demo';
mockState.simulation=true;
mockState.network={mode:'demo',ssid:'Simulated network',clients:0,dhcpServer:false,channel:0};
Object.assign(mockState.schedule,{trusted:false,synced:false,clockSource:'none',date:'',target:0,planSaved:false});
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
  if(route.includes('/api/')&&options.method==='POST'&&['/api/control','/api/studio','/api/schedule'].includes(api))return DemoEngine.request(api,demoBody(options),api==='/api/studio'&&options.headers?.['X-Studio-State']==='1');
  if(api==='/api/state')DemoEngine.tick();
  if(route.includes('/api/ui/'))return demoAssetFetch((api.slice(8)==='network'?'settings':api.slice(8))+'.html');
  if(route.endsWith('.css'))return demoAssetFetch(route.split('/').pop());
  if(api==='/api/wifi/networks')return demoResponse({phase:'ready',networks:[{ssid:'Example WiFi',rssi:-42,security:'WPA2',supported:true},{ssid:'Guest network',rssi:-57,security:'WPA2',supported:true}]});
  if(['/settings','/system','/api/backup','/api/restart','/api/network'].includes(api)||route.endsWith('/settings')||route.endsWith('/system'))return demoResponse({message:'This is a browser demo. Device and account settings cannot be changed.'},409);
  if(route.includes('/api/')){try{return await demoMemoryFetch(api,options);}catch{return demoResponse({message:'This device action is not available in the browser demo.'},409);}}
  return demoResponse({message:'Only local demo data is available.'},404);
};
document.addEventListener('click',event=>{const a=event.target.closest('a');if(!a)return;const u=new URL(a.href,location.href);if(u.origin!==location.origin)return;if(u.pathname==='/'||['/settings','/fixtures','/backup'].includes(u.pathname)){event.preventDefault();const page={'/settings':'network','/fixtures':'fixtures','/backup':'backup'}[u.pathname];if(typeof openWorkspace==='function'){const parts=u.hash.slice(1).split('/');openWorkspace(page?'setup':parts[0]||'live',page||parts[1]);}}},true);
if(!location.hash)location.hash='live';
window.demoTick=()=>DemoEngine.tick();

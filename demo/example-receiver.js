const demoAssetFetch=window.fetch.bind(window);
var mockState={"ip": "192.0.2.10", "hostname": "offline-ux-test", "wifi": true, "rssi": -45, "hz": 30.3, "universe": 0, "artnetActive": true, "packets": 5, "failed": false, "uptime": 60, "heap": 120000, "version": "0.12.0-preview", "dmxErrors": 0, "invalid": 0, "filtered": 0, "mode": "manual", "blackout": false, "master": 255, "address": 1, "rgbAddress": 3, "fixtureWidth": 7, "speed": 2000, "web": [255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "output": [255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], "conflicts": 0, "layoutDirty": false, "studio": {"revision": 1, "dirty": false, "selected": 0, "profile": 2, "speed": 100, "running": false, "paused": false, "finished": false, "show": 0, "step": 0, "loop": 0, "activePad": -1}, "schedule": {"clockSource": "ntp", "canSyncClock": true, "revision": 1, "armed": false, "active": false, "trusted": true, "synced": true, "local": "09 Dec 2026 20:00", "syncAge": 0, "show": 0, "date": "2026-12-12T20:00:00", "newYearDate": "2027-01-01T00:00:00", "duration": 60, "result": "idle", "utcMs": 1796842800000, "newYear": 1798758000, "target": 1797102000, "waiting": false}, "network": {"mode": "client", "ssid": "Example Wi-Fi", "dhcpServer": false, "clients": 0, "channel": 1, "canTryClient": true, "switchPending": false}};var mockCatalog={"fixtures": [{"name": "Ayra", "profile": 2, "address": 1}, {"name": "Fog machine", "profile": 3, "address": 8}, null, null, null, null, null, null], "scenes": [{"name": "Opening blue"}, {"name": "Red wash"}, null, null, null, null, null, null, null, null, null, null], "shows": [{"name": "Opening", "loops": 0, "steps": [{"scene": 0, "fade": 1000, "hold": 3000}]}, null, null, null], "presets": [{"name": "Red", "values": [255, 0, 0, 0]}, {"name": "Green", "values": [0, 255, 0, 0]}, {"name": "Blue", "values": [0, 0, 255, 0]}, {"name": "White", "values": [0, 0, 0, 255]}, null, null, null, null], "sequences": [null, null, null, null], "movements": [null, null, null, null, null, null, null, null], "pads": [{"kind": 1, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 2, "target": 0, "name": "", "color": 6}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}, {"kind": 0, "target": 0, "name": "", "color": 5}]};var mockProfiles=[{"id": "ayra-q-par-6-4ch", "manufacturer": "Ayra", "model": "Q-Par 6", "mode": "4CH RGBW", "verified": true, "channelCount": 4, "channels": [{"name": "Red", "function": "red", "min": 0, "max": 255, "default": 0}, {"name": "Green", "function": "green", "min": 0, "max": 255, "default": 0}, {"name": "Blue", "function": "blue", "min": 0, "max": 255, "default": 0}, {"name": "White", "function": "white", "min": 0, "max": 255, "default": 0}]}, {"id": "generic-23ch", "manufacturer": "Unknown", "model": "Six Arm Bee Eye 150W", "mode": "23CH unknown", "verified": false, "channelCount": 23, "channels": [{"name": "Channel 1", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 2", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 3", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 4", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 5", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 6", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 7", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 8", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 9", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 10", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 11", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 12", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 13", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 14", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 15", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 16", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 17", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 18", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 19", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 20", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 21", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 22", "function": "unknown", "min": 0, "max": 255, "default": 0}, {"name": "Channel 23", "function": "unknown", "min": 0, "max": 255, "default": 0}]}, {"id": "ayra-q-par-6-7ch", "manufacturer": "Ayra", "model": "Q-Par 6", "mode": "7CH RGBW + effects", "verified": true, "channelCount": 7, "channels": [{"name": "Dimmer", "function": "dimmer", "min": 0, "max": 255, "default": 255}, {"name": "Strobe", "function": "strobe", "min": 0, "max": 255, "default": 0}, {"name": "Red", "function": "red", "min": 0, "max": 255, "default": 0}, {"name": "Green", "function": "green", "min": 0, "max": 255, "default": 0}, {"name": "Blue", "function": "blue", "min": 0, "max": 255, "default": 0}, {"name": "White", "function": "white", "min": 0, "max": 255, "default": 0}, {"name": "Program mode", "function": "mode", "min": 0, "max": 255, "default": 0, "ranges": [{"min": 0, "max": 4, "name": "Manual RGBW"}, {"min": 5, "max": 80, "name": "Color macro (1\u00e2\u20ac\u201c63)"}, {"min": 81, "max": 150, "name": "Color jump (slow\u00e2\u20ac\u201cfast)"}, {"min": 151, "max": 220, "name": "Color fade (slow\u00e2\u20ac\u201cfast)"}, {"min": 221, "max": 255, "name": "Sound (sensitivity low\u00e2\u20ac\u201chigh)"}]}]}, {"manufacturer": "Example", "model": "Fog", "mode": "1CH", "reviewed": true, "channels": [{"name": "Fog output", "function": "fog", "default": 0, "fade": false}]}, null, null, null];var mockLayout={"names": ["", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""], "groups": []};

var mockCommands=[];

window.WebSocket=class {static OPEN=1;constructor(){this.readyState=1;queueMicrotask(()=>this.onopen?.());this.timer=setInterval(()=>{window.demoTick?.();this.onmessage?.({data:JSON.stringify(mockState)});},1000);}close(){this.readyState=3;clearInterval(this.timer);}};
window.fetch=async(path,options={})=>{
  await new Promise(r=>setTimeout(r,10));
  let value;
  if(options.method==='POST'){
    const c=options.body instanceof URLSearchParams?Object.fromEntries(options.body):JSON.parse(options.body);mockCommands.push(c);
    if(path==='/api/control'){
      if(c.action==='mode'){mockState.mode=c.mode;if(c.mode==='manual')mockState.web.fill(0);mockState.studio.activePad=-1;mockState.studio.running=false;mockState.schedule.armed=false;}
      if(c.action==='blackout')mockState.blackout=Number(c.value)===1;
      if(c.action==='channel')mockState.web[Number(c.channel)-1]=Number(c.value);
      if(c.action==='rgbw')'rgbw'.split('').forEach((k,i)=>mockState.web[mockState.rgbAddress-1+i]=Number(c[k]));
      mockState.output=mockState.blackout?Array(512).fill(0):[...mockState.web];
    }else if(path==='/api/schedule'){
      if(c.action==='syncBrowser'){Object.assign(mockState.schedule,{clockSource:'browser',synced:true,trusted:true,syncAge:0,utcMs:c.utcMs,local:'12 Dec 2026 22:15:00'});}
    }else if(path==='/api/studio'){
      if(c.action==='deleteSelected'||c.action==='duplicateSelected')return mockBulkRequest(c);
      if(c.action==='preset'){mockCatalog.presets[c.index]=c.item;mockState.studio.dirty=true;mockState.studio.revision++;}
      if(c.action==='liveColor'||c.action==='saveColorScene')return mockColorRequest(c);
      if(c.action==='stopLayer'&&mockState.studio.playbacks?.some(l=>l.kind==='color'&&l.slot===Number(c.slot))){const layer=mockState.studio.playbacks.find(l=>l.slot===Number(c.slot));for(let ch=0;ch<512;ch++)if(parseInt(layer.demoMask.slice((ch>>3)*2,(ch>>3)*2+2),16)&(1<<(ch%8)))mockState.web[ch]=mockState.output[ch]=0;mockState.studio.playbacks=mockState.studio.playbacks.filter(l=>l!==layer);return new Response('{"ok":true}',{headers:{'Content-Type':'application/json'}});}
      if(c.action==='save')mockState.studio.dirty=false;
      if(c.action==='show'){mockCatalog.shows[c.index]=structuredClone(c.item);mockState.studio.dirty=true;mockState.studio.revision++;}
      if(c.action==='deleteProfile'){mockProfiles[c.index+3]=null;mockState.studio.dirty=true;mockState.studio.revision++;}
      if(c.action==='profile'){mockProfiles[c.index+3]=structuredClone(c.item);mockState.studio.dirty=true;mockState.studio.revision++;}
      if(c.action==='sequence'){mockCatalog.sequences[c.index]={...c.item,duration:c.item.steps.reduce((n,c)=>n+c.seconds,0),channels:512};mockState.studio.dirty=true;mockState.studio.revision++;}
      if(c.action==='deleteSequence'){mockCatalog.sequences[c.index]=null;mockState.studio.dirty=true;mockState.studio.revision++;}
      if(c.action==='playSequence'){mockState.mode='show';mockState.studio.playbacks=[{kind:'sequence',target:c.index,slot:0,instance:100,pad:-1,channels:512,running:true,paused:false,step:0,remainingMs:240000}];}

      if(c.action==='clearPads'){mockCatalog.pads=Array.from({length:16},()=>({kind:0,target:0,name:'',color:5}));mockState.studio.dirty=true;mockState.studio.revision++;}
      if(c.action==='pad'){mockCatalog.pads[c.index]=c.item;mockState.studio.dirty=true;mockState.studio.revision++;}
      if(c.action==='launchPad'){
        if(window.mockRejectPad){window.mockRejectPad=false;return new Response(JSON.stringify({message:'Pad rejected for test'}),{status:409});}
        const p=mockCatalog.pads[c.index];mockState.studio.activePad=c.index;mockState.studio.paused=false;mockState.studio.finished=false;
        mockState.mode=p.kind===2?'show':'manual';mockState.studio.running=p.kind===2;mockState.studio.show=p.target;mockState.studio.step=0;
      }
      if(c.action==='stopLayer'){mockState.studio.activePad=-1;mockState.studio.running=false;mockState.mode='manual';mockState.web.fill(0);mockState.output.fill(0);}
      if(c.action==='pause')mockState.studio.paused=true;
      if(c.action==='resume')mockState.studio.paused=false;
      if(c.action==='stopOutput'){mockState.mode='manual';mockState.studio.activePad=-1;mockState.studio.running=false;mockState.web.fill(0);mockState.output.fill(0);}

      if(c.action==='select')mockState.studio.selected=c.index;
    }
    value=path==='/api/studio'&&options.headers?.['X-Studio-State']==='1'?mockState:{ok:true};
  }else value={'/api/bootstrap':{csrf:'offline-test-only'},'/api/state':mockState,'/api/studio':mockCatalog,'/api/profiles':mockProfiles,'/api/layout':mockLayout}[path];
  if(value===undefined&&path.startsWith('/api/export/sequence/')){value={schema:1,kind:'sequence',patch:'test',item:mockCatalog.sequences[Number(path.split('/').at(-1))]};}
  if(value===undefined&&path.startsWith('/api/export/scene/')){const i=Number(path.split('/').at(-1));value={schema:2,kind:'scene',item:{name:mockCatalog.scenes[i]?.name||'Scene',maskHex:mockCatalog.scenes[i]?.maskHex||'f'.repeat(128),values:mockCatalog.scenes[i]?.values||Array(512).fill(0)}};}
  if(value===undefined)throw Error('Unexpected offline request: '+path);
  return new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});
};

/* Browser-test/demo fixture, never part of firmware. */
function mockColorRequest(c){
 const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}}),s=mockState.studio;
 if(c.revision!==s.revision||mockState.schedule?.armed||!['manual','show'].includes(mockState.mode)||s.playbacks?.some(l=>l.kind==='sequence'))return reply({message:'Take manual control or refresh the patch.'},409);
 const channels=[],values=Array(512).fill(0);
 for(let i=0;i<8;i++)if(c.fixtures&(1<<i)){
  const f=mockCatalog.fixtures[i],p=f&&mockProfiles[f.profile];if(!p||!(p.reviewed||[0,2].includes(f.profile)))return reply({message:'Review the profile first.'},400);
  const groups=FixtureProfiles.colorGroups(p).filter(g=>['red','green','blue'].every(k=>g.channels[k]!==undefined));if(!groups.length)return reply({message:'Choose an RGB fixture.'},400);
  for(const g of groups)for(const [part,key]of ['red','green','blue','white'].entries())if(g.channels[key]!==undefined){const ch=f.address+g.channels[key];channels.push(ch);values[ch-1]=Math.min(255,c.rgbw[part]+(part<3&&g.channels.white===undefined?c.rgbw[3]:0));}
  if(c.dimmers)p.channels.forEach((v,off)=>{if(v.function==='dimmer'){channels.push(f.address+off);values[f.address+off-1]=c.level;}});
 }
 if(!channels.length)return reply({message:'Choose a color fixture.'},400);
 const bytes=Array(64).fill(0);channels.forEach(ch=>bytes[(ch-1)>>3]|=1<<((ch-1)%8));const mask=bytes.map(v=>v.toString(16).padStart(2,'0')).join('');
 if(c.action==='saveColorScene'){if(mockCatalog.scenes[c.index])return reply({message:'Choose an empty slot.'},409);mockCatalog.scenes[c.index]={name:c.name,maskHex:mask,values,channels:channels.length};s.revision++;s.dirty=true;return reply({ok:true});}
 const owns=(l,ch)=>l.demoMask?!!(parseInt(l.demoMask.slice(((ch-1)>>3)*2,((ch-1)>>3)*2+2),16)&(1<<((ch-1)%8))):false;
 const old=s.playbacks||[],removed=old.filter(l=>l.kind==='color'||channels.some(ch=>owns(l,ch))),keep=old.filter(l=>!removed.includes(l));if(keep.length>=4)return reply({message:'Four playbacks are active.'},409);
 for(const l of removed)for(let ch=1;ch<=512;ch++)if(owns(l,ch))mockState.web[ch-1]=0;
 channels.forEach(ch=>mockState.web[ch-1]=values[ch-1]);mockState.output=mockState.blackout?Array(512).fill(0):[...mockState.web];
 let slot=0;while(keep.some(l=>l.slot===slot))slot++;s.playbacks=[...keep,{kind:'color',slot,instance:(s.colorInstance=(s.colorInstance||1000)+1),pad:-1,target:0,channels:channels.length,rgbw:[...c.rgbw],running:false,paused:false,demoMask:mask}];mockState.mode=keep.some(l=>l.running)?'show':'manual';return reply({ok:true});
}

/* Memory-only counterpart of the production bulk deletion endpoint. */
window.mockBulkRequest=c=>{
  const fail=(message,status=409)=>new Response(JSON.stringify({message}),{status});
  const s=mockState.studio,key={1:'scenes',2:'shows',4:'sequences'}[c.kind],list=mockCatalog[key];
  if(c.confirm!==true||!list||!Array.isArray(c.indices)||!c.indices.length||new Set(c.indices).size!==c.indices.length||c.indices.some(i=>!Number.isInteger(i)||i<0||i>=list.length))return fail('Invalid selection',400);
  if(c.revision!==s.revision)return fail('Library changed. Review the selection before deleting.');
  if(mockState.mode!=='manual'||s.playbacks?.length||mockState.schedule.armed||mockState.schedule.active)return fail('Stop playback and disarm the schedule.');
  if(c.action==='duplicateSelected'){
    const empty=list.flatMap((item,i)=>item?[]:[i]);
    if(c.indices.some(i=>!list[i])||empty.length<c.indices.length)return fail('Not enough empty slots, or the selection changed. Nothing duplicated.');
    c.indices.slice().sort((a,b)=>a-b).forEach((source,j)=>{
      const dest=empty[j],item=structuredClone(list[source]);let name='';for(const character of item.name){if(new TextEncoder().encode(name+character).length>19)break;name+=character;}item.name=name+' copy';list[dest]=item;
      if(c.kind===2&&s.tempo)s.tempo.chases[dest]=s.tempo.chases[source];
    });
    s.dirty=true;s.revision++;return new Response('{"ok":true}',{headers:{'Content-Type':'application/json'}});
  }
  for(const i of c.indices){
    if(!list[i])return fail('Selection changed. Nothing deleted.');
    const showUse=mockCatalog.sequences.some(show=>show?.steps.some(step=>(step.actions||[step]).some(a=>a.kind===c.kind&&a.target===i)));
    if(c.kind===1&&(mockCatalog.shows.some(chase=>chase?.steps.some(step=>step.scene===i))||showUse)||c.kind===2&&showUse)return fail(list[i].name+' is used by a chase or Show. Nothing deleted.');
    if(c.kind===4&&mockState.schedule.target&&mockState.schedule.show===8+i)return fail(list[i].name+' is selected in Schedule. Nothing deleted.');
  }
  for(const i of c.indices){list[i]=null;mockCatalog.pads.forEach((pad,j)=>{if(pad.kind===c.kind&&pad.target===i)mockCatalog.pads[j]={kind:0,target:0,name:'',color:5};});if(c.kind===2&&s.tempo)s.tempo.chases[i]=0;}
  s.dirty=true;s.revision++;
  return new Response('{"ok":true}',{headers:{'Content-Type':'application/json'}});
};

const demoMovementProfile={"manufacturer": "Generic", "model": "6-Arm Super Bee Eye Donkey Kong", "mode": "26CH", "reviewed": true, "channels": [{"name": "Pan (X-axis)", "function": "pan", "default": 0, "fade": false, "blackout": "keep"}, {"name": "Pan speed (fast-slow)", "function": "control", "default": 0, "fade": false, "blackout": "keep"}, {"name": "Bee Eye rotation", "function": "control", "default": 0, "fade": false, "ranges": [{"min": 0, "max": 127, "name": "Position 0-180 deg"}, {"min": 128, "max": 191, "name": "Forward slow-fast"}, {"min": 192, "max": 255, "name": "Reverse slow-fast"}], "blackout": "keep"}, {"name": "Beam 1 rotation", "function": "generic", "default": 0, "fade": false, "blackout": "keep", "position": {"min": 0, "max": 255}}, {"name": "Beam 2 rotation", "function": "generic", "default": 0, "fade": false, "blackout": "keep", "position": {"min": 0, "max": 255}}, {"name": "Beam 3 rotation", "function": "generic", "default": 0, "fade": false, "blackout": "keep", "position": {"min": 0, "max": 255}}, {"name": "Beam 4 rotation", "function": "generic", "default": 0, "fade": false, "blackout": "keep", "position": {"min": 0, "max": 255}}, {"name": "Beam 5 rotation", "function": "generic", "default": 0, "fade": false, "blackout": "keep", "position": {"min": 0, "max": 255}}, {"name": "Beam 6 rotation", "function": "generic", "default": 0, "fade": false, "blackout": "keep", "position": {"min": 0, "max": 255}}, {"name": "Master dimmer", "function": "dimmer", "default": 0, "fade": true}, {"name": "Bee Eye + Beam strobe", "function": "strobe", "default": 0, "fade": false, "ranges": [{"min": 0, "max": 9, "name": "No function"}, {"min": 10, "max": 255, "name": "Strobe slow-fast"}]}, {"name": "Bee Eye Red", "function": "red", "default": 0, "fade": true, "group": "Bee Eye"}, {"name": "Bee Eye Green", "function": "green", "default": 0, "fade": true, "group": "Bee Eye"}, {"name": "Bee Eye Blue", "function": "blue", "default": 0, "fade": true, "group": "Bee Eye"}, {"name": "Bee Eye White", "function": "white", "default": 0, "fade": true, "group": "Bee Eye"}, {"name": "Beam Red", "function": "red", "default": 0, "fade": true, "group": "Beam"}, {"name": "Beam Green", "function": "green", "default": 0, "fade": true, "group": "Beam"}, {"name": "Beam Blue", "function": "blue", "default": 0, "fade": true, "group": "Beam"}, {"name": "Beam White", "function": "white", "default": 0, "fade": true, "group": "Beam"}, {"name": "Red laser", "function": "control", "default": 0, "fade": false, "blackout": 0}, {"name": "Green laser", "function": "control", "default": 0, "fade": false, "blackout": 0}, {"name": "White light strobe", "function": "strobe", "default": 0, "fade": false}, {"name": "Golden light flashes", "function": "strobe", "default": 0, "fade": false}, {"name": "Light strip macro", "function": "control", "default": 0, "fade": false, "ranges": [{"min": 0, "max": 12, "name": "No function"}, {"min": 13, "max": 21, "name": "Red"}, {"min": 22, "max": 30, "name": "Green"}, {"min": 31, "max": 39, "name": "Blue"}, {"min": 40, "max": 48, "name": "Yellow"}, {"min": 49, "max": 57, "name": "Purple"}, {"min": 58, "max": 66, "name": "Blue (table *)"}, {"min": 67, "max": 75, "name": "White"}, {"min": 76, "max": 255, "name": "31 running effects"}], "blackout": 0}, {"name": "Light strip speed", "function": "control", "default": 0, "fade": false, "blackout": "keep"}, {"name": "Auto / sound / RESET", "function": "control", "default": 0, "fade": false, "ranges": [{"min": 0, "max": 50, "name": "No function"}, {"min": 51, "max": 150, "name": "Random auto"}, {"min": 151, "max": 250, "name": "Sound auto"}, {"min": 251, "max": 255, "name": "RESET - hold 3 seconds"}], "blackout": 0}]};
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

// Only loaded by the static preview. No device handlers, uploads or credentials.
window.SetupViews ??= {};
function demoSetup(key,root,{config}){
  const field=id=>root.getElementById(id);
  const note=(element,text)=>{
    const hint=document.createElement('p');
    hint.className='notice';
    hint.textContent=text;
    element.after(hint);
  };
  for(const form of root.querySelectorAll('form'))form.onsubmit=event=>event.preventDefault();
  for(const control of root.querySelectorAll('button,input,select'))control.disabled=true;
  if(key==='network'){
    for(const id of ['ssid','hostname','universe','loss'])field(id).value=config[id];
    field('signalTimeout').value=config.timeoutMs/1000;
    field('currentMode').textContent='Simulated';
    field('currentConnection').textContent=config.ssid;
    field('currentAddress').textContent=config.address;
    field('hotspotName').textContent='Example hotspot · '+config.hotspot;
    field('wifiPasswordField').replaceChildren();
    note(field('chooseNetwork').parentElement,'Network scan unavailable in preview. Use example data only.');
    field('saveNetwork').parentElement.hidden=true;
    // Let visitors explore optional fields without entering network details.
    const ip=field('ipMode'),limit=field('limitSender');
    ip.disabled=limit.disabled=false;
    ip.onchange=()=>{field('staticFields').hidden=ip.value!=='1';field('dhcpHint').hidden=ip.value==='1';};
    limit.onchange=()=>{field('senderField').hidden=field('artnetSource').hidden=!limit.checked;};
  }else if(key==='system'){
    root.querySelector('[data-clock-local]').textContent='Simulated clock';
    root.querySelector('[data-clock-hint]').textContent='Clock sync unavailable in preview.';
    const account=root.querySelector('#admin-account');
    account.querySelectorAll('form label,form small').forEach(element=>element.remove());
    note(account.querySelector('button'),'Account changes unavailable in preview. Never enter real passwords here.');
  }else{
    for(const id of ['download','check'])note(field(id),'Device backups unavailable in preview.');
    field('status').textContent='No controller connected.';
  }
}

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

"""Build a local, offline UI regression page. Never contacts a DMX controller."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[1]
profiles=[json.loads((root/'data/fixtures'/f'{name}.json').read_text()) for name in ['ayra-q-par-6-4ch','generic-23ch','ayra-q-par-6-7ch']]
profiles.append(dict(manufacturer='Example',model='Fog',mode='1CH',reviewed=True,channels=[dict(name='Fog output',function='fog',default=0,fade=False)]))
profiles.extend([None]*3)
presets=[dict(name=n,values=v) for n,v in zip(['Red','Green','Blue','White'],[[255,0,0,0],[0,255,0,0],[0,0,255,0],[0,0,0,255]])]+[None]*4
catalog=dict(fixtures=[dict(name='Ayra',profile=2,address=1),dict(name='Fog machine',profile=3,address=8)]+[None]*6,scenes=[dict(name='Opening blue')]+[None]*11,shows=[dict(name='Opening',loops=0,steps=[dict(scene=0,fade=1000,hold=3000)])]+[None]*3,presets=presets)
state=dict(ip='192.0.2.10',hostname='offline-ux-test',wifi=True,rssi=-45,hz=30.3,universe=0,artnetActive=True,packets=5,failed=False,uptime=60,heap=120000,version='0.12.0-preview',dmxErrors=0,invalid=0,filtered=0,mode='manual',blackout=False,master=255,address=1,rgbAddress=3,fixtureWidth=7,speed=2000,web=[255]+[0]*511,output=[255]+[0]*511,conflicts=0,layoutDirty=False,studio=dict(revision=1,dirty=False,selected=0,profile=2,speed=100,running=False,paused=False,finished=False,show=0,step=0,loop=0),schedule=dict(clockSource='ntp',canSyncClock=True,revision=1,armed=False,active=False,trusted=True,synced=True,local='09 Dec 2026 20:00',syncAge=0,show=0,date='2026-12-12T20:00:00',newYearDate='2027-01-01T00:00:00',duration=60,result='idle',utcMs=1796842800000,newYear=1798758000,target=1797102000,waiting=False))
catalog['scenes'][1]=dict(name='Red wash')
catalog['sequences']=[None]*4
catalog['movements']=[None]*8
catalog['pads']=[dict(kind=0,target=0,name='',color=5) for _ in range(16)]
catalog['pads'][0]=dict(kind=1,target=0,name='',color=5)
catalog['pads'][12]=dict(kind=2,target=0,name='',color=6)
state['network']=dict(mode='client',ssid='Example Wi-Fi',dhcpServer=False,clients=0,channel=1,canTryClient=True,switchPending=False)
state['studio']['activePad']=-1
layout=dict(names=['']*512,groups=[])
mock='var mockState='+json.dumps(state)+';var mockCatalog='+json.dumps(catalog)+';var mockProfiles='+json.dumps(profiles)+';var mockLayout='+json.dumps(layout)+';\n'
mock+='''
var mockCommands=[];
window.confirm=()=>true;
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
'''
mock+='\n'+(root/'tools/color-receiver-fixture.js').read_text(encoding='utf-8')
mock+='\n'+(root/'tools/bulk-receiver-fixture.js').read_text(encoding='utf-8')
html=(root/'data/index.html').read_text(encoding='utf-8')
html=html.replace('<head>','<head><script>'+mock+'</script>')
html=re.sub(r'(src|href)="/([^"#]+)"',lambda m:f'{m[1]}="{(root/"data"/m[2]).as_uri()}"' if (root/'data'/m[2]).is_file() else m[0],html)
html=html.replace('</head>','<script defer src="'+(root/'tools/test-ux-browser.js').as_uri()+'"></script></head>')
target=root/'tmp/ux-regression.html';target.write_text(html,encoding='utf-8')
for width in [320,390]:
    (root/f'tmp/ux-mobile-{width}.html').write_text('<!doctype html><meta charset="utf-8"><title>Offline mobile UI check</title><body style="margin:0;background:#0b1019"><iframe title="'+str(width)+'px production UI regression" src="'+target.as_uri()+'" width="'+str(width)+'" height="850" style="border:0;display:block;margin:auto"></iframe>',encoding='utf-8')
print(target)

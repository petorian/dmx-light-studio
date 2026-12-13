'use strict';
(async()=>{
  const checks=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
  const ok=(v,name)=>{if(!v)throw Error(name);checks.push(name);};
  async function until(fn){for(let i=0;i<150;i++){if(fn())return;await wait(20);}throw Error('Timed out waiting for layer UI');}
  function change(id,value,type='change'){$(id).value=value;$(id).dispatchEvent(new Event(type,{bubbles:true}));}
  try{
    await until(()=>state&&studioData&&!studioLoading);
    const stored={},masks={},originalFetch=window.fetch;let serial=0,base=Array(512).fill(0);
    const bits=hex=>parseSceneMask(hex||'f'.repeat(128));
    mockProfiles[4]=structuredClone(window.layerProfile);mockProfiles[4].reviewed=true;
    mockCatalog.fixtures[1]={name:'Donkey Kong 26CH',profile:4,address:8};mockCatalog.scenes=Array(12).fill(null);mockCatalog.shows=Array(4).fill(null);mockCatalog.pads=Array.from({length:16},()=>({kind:0,target:0,name:'',color:5}));
    mockState.studio.playbacks=[];mockState.studio.activePad=-1;mockState.mode='manual';mockState.blackout=false;mockState.web.fill(0);mockState.output.fill(0);mockState.studio.revision++;
    function output(){const out=[...base];for(const l of mockState.studio.playbacks){const scene=l.kind==='scene'?l.target:mockCatalog.shows[l.target].steps[0].scene;for(const c of masks[scene])out[c-1]=stored[scene][c-1];}mockState.web=[...out];mockState.output=mockState.blackout?Array(512).fill(0):out;const chase=mockState.studio.playbacks.find(l=>l.kind==='chase');mockState.mode=chase?'show':'manual';Object.assign(mockState.studio,{activePad:mockState.studio.playbacks.at(-1)?.pad??-1,running:!!chase,paused:chase?.paused||false,finished:false,show:chase?.target||0});}
    window.fetch=async(path,options={})=>{
      await wait(8);
      if(path.startsWith('/api/export/scene/')){const i=Number(path.split('/').at(-1));return new Response(JSON.stringify({schema:2,kind:'scene',item:{name:mockCatalog.scenes[i].name,maskHex:mockCatalog.scenes[i].maskHex,values:stored[i]}}),{headers:{'Content-Type':'application/json'}});}
      if(path==='/api/studio'&&options.method==='POST'){
        const c=JSON.parse(options.body);mockCommands.push(c);
        if(c.action==='capture'){masks[c.index]=bits(c.maskHex);stored[c.index]=mockState.output.map((v,i)=>masks[c.index].has(i+1)?v:0);mockCatalog.scenes[c.index]={name:c.name,maskHex:c.maskHex,channels:masks[c.index].size};mockState.studio.revision++;mockState.studio.dirty=true;}
        if(c.action==='launchPad'){
          const pad=mockCatalog.pads[c.index],kind=pad.kind===1?'scene':'chase',scene=kind==='scene'?pad.target:mockCatalog.shows[pad.target].steps[0].scene,mask=masks[scene];
          base=[...mockState.output];mockState.studio.playbacks=mockState.studio.playbacks.filter(l=>{const s=l.kind==='scene'?l.target:mockCatalog.shows[l.target].steps[0].scene;return ![...mask].some(ch=>masks[s].has(ch));});
          const free=[0,1,2,3].find(i=>!mockState.studio.playbacks.some(l=>l.slot===i));
          mockState.studio.playbacks.push({slot:free,instance:++serial,pad:c.index,kind,target:pad.target,channels:mask.size,running:kind==='chase',paused:false,finished:false,step:0,speed:100});output();
        }
        if(c.action==='stopLayer'){const l=mockState.studio.playbacks.find(l=>l.slot===c.slot&&l.instance===c.instance);if(l){base=[...mockState.output];const scene=l.kind==='scene'?l.target:mockCatalog.shows[l.target].steps[0].scene;for(const ch of masks[scene])base[ch-1]=0;mockState.studio.playbacks=mockState.studio.playbacks.filter(v=>v!==l);output();}}
        if(c.action==='pause'||c.action==='resume')for(const l of mockState.studio.playbacks)if(l.kind==='chase'&&(c.slot===undefined||l.slot===c.slot&&l.instance===c.instance))l.paused=c.action==='pause';
        if(c.action==='stopOutput'){mockState.studio.playbacks=[];base.fill(0);output();}
        if(c.action==='save')mockState.studio.dirty=false;
        return new Response(JSON.stringify({ok:true,message:'OK'}),{headers:{'Content-Type':'application/json'}});
      }
      return originalFetch(path,options);
    };
    apply(structuredClone(mockState));await refreshStudio();await until(()=>!studioLoading&&studioData.fixtures[1]?.profile===4&&profiles[4]?.model===window.layerProfile.model);
    async function record(index,name,selection,values){
      mockState.output.fill(0);mockState.web.fill(0);for(const [ch,value] of Object.entries(values)){mockState.output[ch-1]=value;mockState.web[ch-1]=value;}apply(structuredClone(mockState));openWorkspace('program','scenes');change('sceneSlot',String(index));change('sceneName',name,'input');document.querySelector('[data-scene-select="'+selection+'"]').click();
      if(selection==='strobe')for(const r of sceneRows)if(r.checkbox.checked&&r.channel!==18){r.checkbox.checked=false;r.checkbox.dispatchEvent(new Event('change',{bubbles:true}));}
      const expected=selectedSceneMask();$('captureScene').click();await until(()=>!studioBusy&&!sceneSelectionDirty&&!!mockCatalog.scenes[index]);ok(mockCatalog.scenes[index].maskHex===expected,'Capture includes the chosen channel mask: '+name);
    }
    await record(0,'Blue','color',{1:120,3:180,17:128,21:200});
    ok(masks[0].has(17)&&masks[0].has(21)&&!masks[0].has(8)&&!masks[0].has(18),'Color shortcut includes dimmer/colors and excludes movement/strobe');
    await record(1,'Arms A','movement',{8:127,11:100,12:154});
    ok(masks[1].size===7&&masks[1].has(8)&&masks[1].has(11)&&masks[1].has(16)&&!masks[1].has(9)&&!masks[1].has(10)&&!masks[1].has(17),'Movement shortcut includes pan and six reviewed positions, excluding speed, macro and dimmer');
    await record(2,'Strobe','strobe',{18:180});ok(masks[2].size===1&&masks[2].has(18),'Individual checkboxes can record just one strobe channel');
    await record(3,'Arms B','movement',{8:127,11:154,12:100});
    await record(4,'Red','color',{1:120,3:180,17:128,19:200});
    mockCatalog.shows[0]={name:'Move chase',loops:0,steps:[{scene:1,fade:0,hold:2000},{scene:3,fade:0,hold:2000}],maskHex:mockCatalog.scenes[1].maskHex};
    mockCatalog.shows[1]={name:'Color chase',loops:0,steps:[{scene:0,fade:1000,hold:2000},{scene:4,fade:1000,hold:2000}],maskHex:mockCatalog.scenes[0].maskHex};
    for(const [index,kind,target] of [[0,1,0],[1,2,0],[2,1,2],[3,2,1],[4,1,4]])mockCatalog.pads[index]={kind,target,name:'',color:index};
    mockState.studio.revision++;apply(structuredClone(mockState));await refreshStudio();await until(()=>!studioLoading&&studioData.pads[1]?.kind===2&&studioData.shows[0]?.name==='Move chase');openWorkspace('live');
    async function press(index){$('padGrid').children[index].click();await until(()=>!studioBusy&&padPending===-1);}
    await press(0);await press(1);ok(document.querySelectorAll('#padGrid .is-active').length===2,'Color scene and movement chase glow at the same time');
    const motion=mockState.studio.playbacks.find(l=>l.kind==='chase').instance;
    await press(2);ok(document.querySelectorAll('#padGrid .is-active').length===3&&mockState.output[17]===180,'Strobe can be added as a third independent pad');
    await press(4);ok(!padButtons[0].b.classList.contains('is-active')&&padButtons[4].b.classList.contains('is-active')&&padButtons[1].b.classList.contains('is-active')&&padButtons[2].b.classList.contains('is-active'),'Replacing color preserves movement and strobe');
    ok(mockState.studio.playbacks.find(l=>l.kind==='chase').instance===motion,'Replacing color does not restart movement');
    await press(2);
    ok(mockState.output[17]===0&&document.querySelectorAll('#padGrid .is-active').length===2,'Toggling strobe off clears only strobe while other pads continue');
    ok(!document.getElementById('padActiveList'),'No duplicate individual stop rows');
    await press(1);ok(!padButtons[1].b.classList.contains('is-active')&&padButtons[4].b.classList.contains('is-active'),'Movement chase toggles off while color stays on');
    await press(1);ok(padButtons[1].b.getAttribute('aria-pressed')==='true','Movement chase toggles back on');
    await press(3);ok(mockState.studio.playbacks.filter(l=>l.kind==='chase').length===2,'Two independent chases can run together');
    $('padPause').click();await until(()=>!studioBusy);
    ok(mockState.studio.playbacks.every(l=>l.paused),'Pause all pauses both chases');
    ok(!padButtons[1].b.classList.contains('is-pulsing')&&!padButtons[3].b.classList.contains('is-pulsing'),'Paused chases remain filled without pulses');
    $('padPause').click();await until(()=>!studioBusy);
    const colorInstance=mockState.studio.playbacks.find(l=>l.target===1).instance;
    await press(1);ok(mockState.studio.playbacks.length===1&&mockState.studio.playbacks[0].instance===colorInstance&&padButtons[3].b.classList.contains('is-pulsing'),'Toggling one chase off leaves the other running without restart');
    $('padStop').click();await until(()=>!studioBusy);openWorkspace('program','scenes');change('sceneSlot','2');
    await until(()=>sceneSavedValues!==null);
    ok(sceneRows.filter(r=>r.checkbox.checked).length===1&&sceneRows.find(r=>r.channel===18).values.textContent.includes('Saved 180'),'Reopening a scene shows its saved mask and recorded values');
    const commands=mockCommands.length;const checkbox=sceneRows.find(r=>r.channel===18).checkbox;checkbox.checked=false;checkbox.dispatchEvent(new Event('change',{bubbles:true}));openWorkspace('live');openWorkspace('program','scenes');
    ok(sceneSelectionDirty&&!sceneRows.find(r=>r.channel===18).checkbox.checked,'Channel-selection draft survives workspace navigation');
    $('discardSceneSelection').click();ok(sceneRows.find(r=>r.channel===18).checkbox.checked&&!sceneSelectionDirty,'Discard restores the saved selection');ok(mockCommands.length===commands,'Viewing and selecting channels never changes output');
    document.querySelector('[data-scene-select="none"]').click();ok($('captureScene').disabled,'An empty selection cannot be captured');$('discardSceneSelection').click();
    $('sceneChannelList').closest('details').open=true;ok(document.documentElement.scrollWidth<=innerWidth+1,'Scene checkbox layout fits '+innerWidth+'px');
    window.layerTestResult={passed:true,checks};openWorkspace('live');await press(0);await press(1);await press(2);draftDirty=false;presetDraft=false;padDraft=false;sceneSelectionDirty=false;state.studio.dirty=false;
  }catch(e){window.layerTestResult={passed:false,checks,error:e.stack};}
})();

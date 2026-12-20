/* Complete tasks against the real browser demo backend; no physical controller. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(process.argv[3]||'tmp/ux-audit-site'),prefix='/dmx-light-studio/',hosted=process.argv[3]==='public';
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),file=path.resolve(root,u.pathname.slice(prefix.length)||'index.html');if(!u.pathname.startsWith(prefix)||!file.startsWith(root+path.sep))return res.writeHead(404).end();try{res.setHeader('content-type',({html:'text/html',js:'application/javascript',css:'text/css'})[file.split('.').pop()]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{if(!hosted)await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=hosted?'https://petorian.github.io/dmx-light-studio/':`http://127.0.0.1:${server.address().port}${prefix}`;const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});try{
 for(const width of [1280,768,390,320]){
  const page=await browser.newPage({viewport:{width,height:950}}),errors=[],requests=[],dialogs=[];let accept=true;page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));page.on('dialog',d=>{dialogs.push(d.message());void(accept?d.accept():d.dismiss());});
  const ready=()=>page.waitForFunction(()=>online&&studioData&&!studioLoading&&!studioBusy&&!sourceBusy&&!scheduleBusy);
  await page.goto(base+'demo/index.html');try{await ready();}catch(e){console.error(JSON.stringify({errors,body:(await page.locator('body').innerText()).slice(0,1000),state:await page.evaluate(()=>({mode:typeof state==='undefined'?null:state?.mode,online:typeof online==='undefined'?null:online,loading:typeof studioLoading==='undefined'?null:studioLoading}))}));throw e;}assert.equal(await page.locator('.brand').getAttribute('href'),'https://petorian.github.io/dmx-light-studio/');assert.equal(await page.locator('#connection').textContent(),'Demo ready');assert((await page.locator('#networkModeBadge').textContent()).includes('no hardware'));assert(!(await page.evaluate(()=>String(window.confirm))).includes('()=>true'));
  await page.locator('#padGrid .launch-pad').nth(4).click();await ready();await page.waitForFunction(()=>padPending===-1);await page.locator('#padGrid .launch-pad').nth(7).click();await ready();await page.waitForFunction(()=>padPending===-1);await page.evaluate(()=>openWorkspace('operate'));assert((await page.locator('#fixtureHint').textContent()).includes('Scene + Movement'));assert(!(await page.locator('#fixtureHint').textContent()).startsWith('Chase'));
  await page.locator('#takeManual').click();await ready();assert.equal(await page.evaluate(()=>state.mode),'manual');assert.equal(await page.evaluate(()=>state.studio.playbacks.length),0);assert(!(await page.locator('#livePlaybackStatus').textContent()).includes('2 active'));

  if(width===1280){
   await page.evaluate(()=>openWorkspace('program','movement'));
   const movementTarget=await page.evaluate(()=>studioData.pads[7].target);
   await page.locator('#movementSlot').selectOption(String(movementTarget));
   await page.locator('#movementLiveTempo').selectOption('4');
   await page.waitForFunction(i=>state.studio.tempo.movements[i]===4,movementTarget);
   await page.evaluate(()=>openWorkspace('live'));
   await page.locator('#padGrid .launch-pad').nth(7).click();
   await page.waitForFunction(()=>padPending===-1&&state.studio.playbacks.some(l=>l.kind==='movement'));
   await page.locator('#liveTempoSummary').click();
   await page.locator('#tempoRate').fill('150');
   await page.waitForFunction(()=>state.studio.tempo.rate===150);
   await page.waitForFunction(()=>state.studio.playbacks.some(l=>l.kind==='movement'&&l.speed===150));
   const movementInstance=await page.evaluate(()=>state.studio.playbacks.find(l=>l.kind==='movement').instance);
   await page.evaluate(()=>{tempoTaps=[performance.now()-500];});
   await page.locator('#tempoTap').click();
   await page.waitForFunction(()=>state.studio.tempo.bpm>0);
   const matched=await page.evaluate(()=>{const l=state.studio.playbacks.find(l=>l.kind==='movement');return {instance:l.instance,speed:l.speed,expected:Math.max(25,Math.min(400,Math.round(l.cycle*state.studio.tempo.bpm/2400)))};});
   assert.equal(matched.instance,movementInstance);assert.equal(matched.speed,matched.expected);
   await page.locator('#tempoUseSpeed').click();
   await page.waitForFunction(()=>state.studio.tempo.bpm===0&&state.studio.playbacks.some(l=>l.speed===150));
   const savedBpm=Number(await page.locator('#tempoBpm').inputValue());
   assert(savedBpm>=30&&savedBpm<=240);
   await page.locator('#tempoUseBpm').click();
   await page.waitForFunction(bpm=>state.studio.tempo.bpm===bpm,savedBpm);
   await page.locator('#tempoBpm').evaluate(slider=>{
    for(let i=90;i<97;i++){slider.value=i;slider.dispatchEvent(new Event('input',{bubbles:true}));}
   });
   await page.waitForFunction(()=>state.studio.tempo.bpm===96);
   assert.equal(await page.evaluate(()=>localStorage.getItem('dmx-live-tempo-bpm')),'96');
   await page.locator('#tempoBpmValue').fill('101');await page.locator('#tempoBpmValue').press('Enter');
   await page.waitForFunction(()=>state.studio.tempo.bpm===101);
   assert.equal(await page.locator('#liveTempoSummary').textContent(),'101 BPM');
   await page.getByRole('dialog',{name:'Live tempo'}).getByRole('button',{name:'Close'}).click();
   await page.locator('#padGrid .launch-pad').nth(7).click();
   await page.waitForFunction(()=>padPending===-1&&!state.studio.playbacks.length);
   for(let repeat=0;repeat<2;repeat++){
    await page.locator('#padGrid .launch-pad').nth(4).click();
    await page.waitForFunction(()=>padPending===-1 && state.studio.playbacks.length===1);
    assert.equal(await page.locator('#controlSource').inputValue(),'show');
    assert.match(await page.locator('#footerMode').textContent(),/Live · 1 active playback$/);
    await page.evaluate(()=>openWorkspace('operate'));await page.locator('#takeManual').click();await ready();
    assert.equal(await page.locator('#controlSource').inputValue(),'manual');
    assert.equal(await page.locator('#controlSource option[value=show]').textContent(),'Live playback');
    await page.evaluate(()=>openWorkspace('live'));
   }
   await page.getByRole('button',{name:/Assign effect to pad/}).first().click();await page.waitForFunction(()=>programPage==='pads');
   await page.evaluate(()=>openWorkspace('setup','fixtures'));await page.waitForFunction(()=>setupViews.get('fixtures')?.ready);await page.locator('#newFixture').click();assert.equal(await page.locator('[data-setup-view=fixtures] #address').inputValue(),'34');await page.locator('[data-setup-view=fixtures] #name').fill('QA added RGBW');await page.locator('[data-setup-view=fixtures] #address').fill('1');assert((await page.locator('#patchProblem').textContent()).includes('overlaps'));assert(await page.locator('#applyPatch').isDisabled());await page.locator('#useFreeAddress').click();assert.equal(await page.locator('[data-setup-view=fixtures] #address').inputValue(),'34');await page.locator('#applyPatch').click();await page.waitForFunction(()=>mockCatalog.fixtures[2]?.name==='QA added RGBW');await page.evaluate(async()=>{apply(await get('/api/state'));await refreshStudio();openWorkspace('operate');});await ready();await page.locator('#rgbwFixture').selectOption('2');await page.locator('#blackout').click();await page.waitForFunction(()=>!state.blackout);await page.locator('#presets button').filter({hasText:/^Red$/}).click();await page.waitForFunction(()=>state.web[35]===255);await page.locator('#recoverFixtureDimmer').click();await page.waitForFunction(()=>state.web[33]===255);await page.locator('#rgbwFixture').selectOption('0');await ready();
  }
  await page.locator('#presets button').filter({hasText:/^Red$/}).click();try{await page.waitForFunction(()=>state.web[2]===255);}catch(e){console.error(await page.evaluate(()=>({web:state.web.slice(0,7),commands:mockCommands.slice(-2),toast:$('toast').textContent,fixture:liveFixture,group:colorTarget()})));throw e;}await page.evaluate(()=>openWorkspace('program','scenes'));await page.locator('#new-scenes').click();assert.equal(await page.locator('#sceneSlot').inputValue(),'7');await page.locator('#sceneName').fill('QA red');assert(await page.locator('#renameScene').isHidden());assert.match(await page.locator('#scenesEditor .panel-head .badge').textContent(),/7 \/ 32 used/);await page.locator('[data-scene-select=color]').click();await page.locator('#captureScene').click();await ready();await page.waitForFunction(()=>studioData.scenes[7]?.name==='QA red');assert(await page.evaluate(()=>state.studio.dirty));assert.equal(await page.evaluate(()=>studioData.scenes[7].values[2]),255);assert((await page.locator('#sceneSlot option[value="7"]').textContent()).includes('QA red'));

  if(width===1280){
   await page.evaluate(()=>openWorkspace('operate'));assert.equal(await page.locator('.app-nav [aria-current=page]').textContent(),'Control');
   const before=await page.evaluate(()=>state.web.slice(0,7));assert.equal(before[0],0);await page.locator('#recoverFixtureDimmer').click();await ready();await page.waitForFunction(()=>state.web[0]===255);assert.deepEqual(await page.evaluate(()=>state.web.slice(1,7)),before.slice(1));
   await page.locator('#captureFromControl').click();await page.locator('#controlCaptureName').fill('Control red');await page.locator('#controlCapturePad').check();await page.locator('#createControlScene').click();await ready();await page.waitForFunction(()=>studioData.scenes[8]?.name==='Control red');
   assert.equal(await page.evaluate(()=>studioData.scenes[8].channels),5);assert.equal(await page.evaluate(()=>studioData.scenes[8].values[0]),255);assert.equal(await page.evaluate(()=>studioData.pads.find(p=>p.kind===1&&p.target===8)?.color),0);
   await page.locator('#captureSaveLibrary').click();await ready();assert((await page.locator('#controlCaptureStatus').textContent()).includes('Saved in this tab only'));await page.locator('#closeControlCapture').click();await page.evaluate(()=>openWorkspace('live'));
   const capturedPad=await page.evaluate(()=>studioData.pads.findIndex(p=>p.kind===1&&p.target===8));
   await page.locator('#padGrid .launch-pad').nth(capturedPad).click();
   await page.waitForFunction(()=>padPending===-1&&state.studio.playbacks.length===1);
   assert.equal(await page.locator('#controlSource').inputValue(),'show');
   assert.equal(await page.evaluate(()=>state.output[2]),255);
   await page.evaluate(()=>openWorkspace('operate'));await page.locator('#takeManual').click();await ready();
   await page.evaluate(()=>openWorkspace('program','scenes'));await page.locator('#sceneSlot').selectOption('8');assert.equal(await page.locator('#sceneSlot').inputValue(),'8');await page.locator('#sceneSlot').selectOption('7');
  }
  if(await page.locator('#setupSaveLibrary').isEnabled())await page.locator('#setupSaveLibrary').click();await ready();assert(!(await page.evaluate(()=>state.studio.dirty)));
  await page.locator('#assignScene').click();await page.waitForFunction(()=>programPage==='pads'&&padDraft);await page.locator('#updatePad').click();await ready();assert(await page.evaluate(()=>studioData.pads.some(p=>p.kind===1&&p.target===7)));
  await page.evaluate(()=>openWorkspace('live'));const padIndex=await page.evaluate(()=>studioData.pads.findIndex(p=>p.kind===1&&p.target===7));await page.locator('#padGrid .launch-pad').nth(padIndex).click();await ready();await page.waitForFunction(()=>padPending===-1);await page.locator('#padGrid .launch-pad').nth(7).click();await ready();await page.waitForFunction(()=>padPending===-1);assert.equal(await page.evaluate(()=>state.studio.playbacks.length),2);assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),width+' active-effects overflow');const gridBox=()=>page.locator('#padGrid').evaluate(e=>({top:e.getBoundingClientRect().top+scrollY,width:e.offsetWidth,height:e.offsetHeight}));const grid=await gridBox();await page.locator('#activeEffectsLabel').click();assert((await gridBox()).top>grid.top);assert(await page.locator('#activeEffectsList').evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('#padGrid').getBoundingClientRect().top));await page.locator('#activeEffectsLabel').click();await page.locator('#padPause').click();await ready();assert(await page.locator('#padGrid .launch-pad').nth(7).evaluate(e=>e.dataset.paused==='true'));await page.locator('#padPause').click();await ready();
  await page.locator('#liveColorButton').click();await page.locator('#globalColorPresets button').filter({hasText:/^Blue$/}).click();await ready();assert(await page.evaluate(()=>state.studio.playbacks.some(l=>l.kind==='movement')));assert(await page.evaluate(i=>!!(state.studio.replacedPads&(1<<i)),padIndex));await page.locator('#closeLiveColors').click();await page.locator('#blackout').click();await page.waitForFunction(()=>state.blackout);const positions=await page.evaluate(()=>state.output.slice(10,16));assert(positions.some(Boolean));await page.locator('#blackout').click();await page.waitForFunction(()=>!state.blackout);await page.locator('#padStop').click();await ready();
  if(width===1280){
   await page.evaluate(()=>openWorkspace('program','sequences'));await page.locator('#new-sequences').click();assert.equal(await page.locator('#sequenceSlot').inputValue(),'1');await page.locator('#sequenceName').fill('QA two steps');await page.locator('#addCue').click();await page.locator('#addCue').click();for(let i=1;i<=2;i++){await page.getByLabel('Step '+i+' minutes',{exact:true}).fill('0');await page.getByLabel('Step '+i+' minutes',{exact:true}).dispatchEvent('input');await page.getByLabel('Step '+i+' seconds',{exact:true}).fill('1');await page.getByLabel('Step '+i+' seconds',{exact:true}).dispatchEvent('input');}assert.equal(await page.locator('.show-timeline-step').count(),2);await page.locator('#updateSequence').click();await ready();assert.equal(await page.evaluate(()=>studioData.sequences[1].duration),2);await page.locator('#setupSaveLibrary').click();await ready();await page.locator('#playSequence').click();await ready();await page.waitForFunction(()=>state.studio.playbacks.some(l=>l.kind==='sequence'));await page.waitForFunction(()=>!state.studio.playbacks.length,{},{timeout:8000});
   await page.evaluate(()=>openWorkspace('program','schedule'));await page.locator('#syncBrowserClock').click();await ready();await page.locator('#scheduleShow').selectOption('9');await page.locator('#useNewYear').click();const selectedDate=await page.locator('#scheduleDate').inputValue();const expectedDate=selectedDate.length===16?selectedDate+':00':selectedDate;await page.locator('#saveSchedule').click();await ready();assert.equal(await page.evaluate(()=>state.schedule.date),expectedDate);assert(!(await page.evaluate(()=>state.schedule.armed)));assert((await page.locator('#scheduleOverview').textContent()).includes('Saved plan'));await page.locator('#armSchedule').click();await ready();assert(await page.evaluate(()=>state.schedule.armed));assert.equal(await page.locator('#controlSource').inputValue(),'scheduled');assert.equal(await page.locator('#controlSource option[value=scheduled]').textContent(),'Scheduled · Armed');accept=false;await page.locator('#controlSource').selectOption('artnet');await ready();assert(await page.evaluate(()=>state.schedule.armed));accept=true;await page.locator('#controlSource').selectOption('artnet');await ready();assert(!(await page.evaluate(()=>state.schedule.armed)));assert.equal(await page.locator('#controlSource option[value=scheduled]').textContent(),'Scheduled show');assert.equal(await page.evaluate(()=>state.studio.playbacks.length),0);assert(dialogs.some(s=>s.includes('Arm ')));await page.locator('#controlSource').selectOption('manual');await ready();
   const rejected=await page.evaluate(async()=>{const r=await fetch('/api/studio',{method:'POST',body:JSON.stringify({action:'fixture',index:2,name:'Conflict',profile:2,address:1})});return r.status;});assert.equal(rejected,409);
   await page.evaluate(()=>openWorkspace('program','scenes'));await page.locator('#sceneName').fill('Keep this draft');await page.evaluate(()=>openWorkspace('setup','system'));await page.evaluate(()=>openWorkspace('program','scenes'));assert.equal(await page.locator('#sceneName').inputValue(),'Keep this draft');await page.evaluate(()=>{seen=0;connection();});assert(await page.locator('#captureScene').isDisabled());await ready();assert.equal(await page.locator('#sceneName').inputValue(),'Keep this draft');
  }
  if(width===1280){
   await page.reload();await ready();await page.evaluate(()=>openWorkspace('live'));
   await page.locator('#liveTempoSummary').click();
   assert.equal(await page.locator('#tempoBpm').inputValue(),'101');
   await page.locator('#tempoUseBpm').click();
   await page.waitForFunction(()=>state.studio.tempo.bpm===101);
  }
  assert.deepEqual(errors,[]);assert(!requests.some(r=>r.includes('/api/')),'Demo sent a physical API request');assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),width+' overflow');console.log(JSON.stringify({width,ownership:true,maskedCapture:true,sceneVisible:true,padAssignment:true,colorAndMovement:true,blackoutKeepsPosition:true,scheduleAndShow:width===1280,errors}));await page.close();
 }
}finally{await browser.close();if(server.listening)server.close();}})().catch(e=>{console.error(e);if(server.listening)server.close();process.exitCode=1;});

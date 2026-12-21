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

  await page.evaluate(()=>openWorkspace('program','chases'));
  await page.locator('#chaseExpand').click();
  assert(await page.locator('#timeline').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.locator('#chaseView').selectOption('accordion');
  await page.evaluate(()=>openWorkspace('operate'));
  if(width===1280){
   await page.evaluate(()=>openWorkspace('program','chases'));
   await page.locator('#showSlot').selectOption('0');
   assert(await page.locator('#applyShow').isDisabled());
   await page.locator('#showName').fill('   ');
   await page.locator('#applyShow').click();
   assert.equal(await page.locator('#showName').evaluate(e=>e.validationMessage),'Enter a chase name.');
   assert(await page.locator('#showName').evaluate(e=>document.activeElement===e));
   await page.locator('#discardShow').click();
   assert.equal(await page.locator('#showName').evaluate(e=>e.validationMessage),'');
   assert(await page.locator('#applyShow').isDisabled());
   await page.evaluate(()=>openWorkspace('program','presets'));
   assert(await page.locator('#applyPreset').isDisabled());
   const presetName=await page.locator('#presetName').inputValue();
   await page.locator('#presetName').fill('QA color');
   assert(await page.locator('#applyPreset').isEnabled());
   await page.locator('#presetName').fill(presetName);
   assert(await page.locator('#applyPreset').isDisabled());
   assert(await page.locator('#discardPreset').isDisabled());
   await page.evaluate(()=>openWorkspace('program','chases'));
   await page.locator('#chaseCollapse').click();
   const steps=page.locator('#timeline .show-cue');
   const count=await steps.count(),first=steps.first();
   assert(count>0);
   assert.equal(await page.locator('#timeline .cue-body:visible').count(),0);
   assert.equal(await first.locator('.cue-head').evaluate(el=>el.offsetHeight),44);
   await first.locator('.cue-toggle').click();
   const fade=first.getByLabel('Fade (s) step 1',{exact:true});
   await fade.fill('1.25');
   await first.getByLabel('Hold (s) step 1',{exact:true}).fill('0.5');
   assert.equal(await first.locator('.cue-summary-duration').textContent(),'00:01.75');
   await first.locator('.cue-toggle').click();
   await first.locator('.cue-toggle').click();
   assert.equal(await fade.inputValue(),'1.25');
   await first.getByRole('button',{name:'Duplicate chase step 1'}).click();
   assert.equal(await steps.count(),count+1);
   assert.equal(await steps.nth(1).locator('.cue-start').textContent(),'00:01.75');
   await page.getByRole('button',{name:'Insert chase step after step 1',exact:true}).click();
   assert.equal(await steps.count(),count+2);
   await steps.nth(1).getByRole('button',{name:'Move down step 2'}).click();
   assert.equal(await steps.nth(2).locator('.cue-start').textContent(),'00:03.5');
   await steps.nth(2).getByRole('button',{name:'Remove step 3'}).click();
   await page.locator('#chaseExpand').click();
   assert.equal(await page.locator('#timeline .cue-body:visible').count(),count+1);
   await page.locator('#discardShow').click();
   assert.equal(await steps.count(),count);
   await page.locator('#chaseView').selectOption('accordion');
   await page.evaluate(()=>openWorkspace('program','movement'));
   const movementTarget=await page.evaluate(()=>studioData.pads[7].target);
   await page.locator('#movementSlot').selectOption(String(movementTarget));
   await page.locator('#movementLiveTempo').selectOption('4');
   await page.waitForFunction(i=>state.studio.tempo.movements[i]===4,movementTarget);
   await page.evaluate(()=>openWorkspace('live'));
   await page.locator('#padGrid .launch-pad').nth(7).click();
   await page.waitForFunction(()=>padPending===-1&&state.studio.playbacks.some(l=>l.kind==='movement'));
   await page.locator('#liveTempoSummary').click();
   assert.equal(await page.locator('#tempoUseSpeed').getAttribute('aria-pressed'),'true');
   assert.match(await page.locator('#tempoScope').textContent(),/1 of 1/);
   assert(await page.locator('#tempoBpm').isHidden());
   await page.locator('#tempoRate').fill('150');
   await page.waitForFunction(()=>state.studio.tempo.rate===150);
   await page.waitForFunction(()=>state.studio.playbacks.some(l=>l.kind==='movement'&&l.speed===150));
   const movementInstance=await page.evaluate(()=>state.studio.playbacks.find(l=>l.kind==='movement').instance);
   await page.locator('#tempoUseBpm').click();
   await page.waitForFunction(()=>state.studio.tempo.bpm>0);
   assert.equal(await page.locator('#tempoUseBpm').getAttribute('aria-pressed'),'true');
   assert(await page.locator('#tempoRate').isHidden());
   await page.evaluate(()=>{tempoTaps=[performance.now()-500];});
   await page.locator('#tempoTap').click();
   await page.waitForFunction(()=>!tempoPending&&!tempoFlight);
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
   await page.evaluate(()=>openWorkspace('setup','fixtures'));await page.waitForFunction(()=>setupViews.get('fixtures')?.ready);await page.locator('#newFixture').click();assert.equal(await page.locator('[data-setup-view=fixtures] #address').inputValue(),'34');await page.locator('[data-setup-view=fixtures] #name').fill('QA added RGBW');await page.locator('[data-setup-view=fixtures] #address').fill('1');assert((await page.locator('#patchProblem').textContent()).includes('overlaps'));assert(await page.locator('#applyPatch').isDisabled());assert.equal(await page.locator('[data-setup-view=fixtures] #address').getAttribute('aria-invalid'),'true');await page.locator('#useFreeAddress').click();assert.equal(await page.locator('[data-setup-view=fixtures] #address').getAttribute('aria-invalid'),'false');assert(await page.locator('#patchProblem').isHidden());assert.equal(await page.locator('[data-setup-view=fixtures] #address').inputValue(),'34');await page.locator('#applyPatch').click();await page.waitForFunction(()=>mockCatalog.fixtures[2]?.name==='QA added RGBW');await page.evaluate(async()=>{apply(await get('/api/state'));await refreshStudio();openWorkspace('operate');});await ready();await page.locator('#rgbwFixture').selectOption('2');await page.locator('#blackout').click();await page.waitForFunction(()=>!state.blackout);await page.locator('#presets button').filter({hasText:/^Red$/}).click();await page.waitForFunction(()=>state.web[35]===255);await page.locator('#recoverFixtureDimmer').click();await page.waitForFunction(()=>state.web[33]===255);await page.locator('#rgbwFixture').selectOption('0');await ready();
  }
  await page.locator('#presets button').filter({hasText:/^Red$/}).click();try{await page.waitForFunction(()=>state.web[2]===255);}catch(e){console.error(await page.evaluate(()=>({web:state.web.slice(0,7),commands:mockCommands.slice(-2),toast:$('toast').textContent,fixture:liveFixture,group:colorTarget()})));throw e;}await page.evaluate(()=>openWorkspace('program','scenes'));await page.locator('#new-scenes').click();assert.equal(await page.locator('#sceneSlot').inputValue(),'7');await page.locator('#sceneName').fill('QA red');assert(await page.locator('#renameScene').isHidden());assert.match(await page.locator('#scenesEditor .panel-head .badge').textContent(),/7 \/ 32 used/);await page.locator('[data-scene-select=color]').click();await page.locator('#captureScene').click();await ready();await page.waitForFunction(()=>studioData.scenes[7]?.name==='QA red');assert(await page.evaluate(()=>state.studio.dirty));assert.equal(await page.evaluate(()=>studioData.scenes[7].values[2]),255);assert((await page.locator('#sceneSlot option[value="7"]').textContent()).includes('QA red'));

  if(width===1280){
   await page.evaluate(()=>openWorkspace('operate'));assert.equal(await page.locator('.app-nav [aria-current=page]').textContent(),'Control');
   assert.equal(await page.locator('#fixtureDimmerControls input').count(),0);
   assert(await page.locator('#fixtureDimmer').isVisible());
   assert.equal(await page.locator('#fixtureDimmerAddress').textContent(),' · DMX 1');
   assert(await page.locator('#master').isHidden());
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
  if(width===1280){
   await page.locator('#sceneChannelList').locator('..').locator('summary').click();
   const red=page.locator('.scene-value-row').filter({has:page.locator('input[data-channel="3"]')}).locator('input[type=number]');
   await page.waitForFunction(()=>!!sceneSavedValues);
   assert.equal(await page.locator('#captureScene').textContent(),'Record current values');
   assert(await page.locator('.scene-value-row input[type=number]').evaluateAll(inputs=>Math.max(...inputs.map(e=>e.getBoundingClientRect().left))-Math.min(...inputs.map(e=>e.getBoundingClientRect().left))<1));
   const originalOutput=await page.evaluate(()=>state.output);
   await page.locator('#zeroSceneValues').click();assert.equal(await red.inputValue(),'0');
   await red.fill('123');
   assert.equal(await page.locator('#captureScene').textContent(),'Update scene');
   assert.deepEqual(await page.evaluate(()=>state.output),originalOutput);
   await page.locator('#captureScene').click();
   await page.waitForFunction(()=>studioData.scenes[7]?.values[2]===123&&!sceneValueDraft);
   assert.deepEqual(await page.evaluate(()=>state.output),originalOutput);
  }
  if(await page.locator('#setupSaveLibrary').isEnabled())await page.locator('#setupSaveLibrary').click();await ready();assert(!(await page.evaluate(()=>state.studio.dirty)));
  await page.locator('#assignScene').click();await page.waitForFunction(()=>programPage==='pads'&&padDraft);await page.locator('#updatePad').click();await ready();assert(await page.evaluate(()=>studioData.pads.some(p=>p.kind===1&&p.target===7)));
  await page.evaluate(()=>openWorkspace('live'));const padIndex=await page.evaluate(()=>studioData.pads.findIndex(p=>p.kind===1&&p.target===7));await page.locator('#padGrid .launch-pad').nth(padIndex).click();await ready();await page.waitForFunction(()=>padPending===-1);await page.locator('#padGrid .launch-pad').nth(7).click();await ready();await page.waitForFunction(()=>padPending===-1);assert.equal(await page.evaluate(()=>state.studio.playbacks.length),2);assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),width+' active-effects overflow');const gridBox=()=>page.locator('#padGrid').evaluate(e=>({top:e.getBoundingClientRect().top+scrollY,width:e.offsetWidth,height:e.offsetHeight}));const grid=await gridBox();await page.locator('#activeEffectsLabel').click();assert.deepEqual(await gridBox(),grid);assert(await page.locator('#activeEffectsList').evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('#padGrid').getBoundingClientRect().top));await page.locator('#activeEffectsLabel').click();await page.locator('#padPause').click();await ready();assert(await page.locator('#padGrid .launch-pad').nth(7).evaluate(e=>e.dataset.paused==='true'));await page.locator('#padPause').click();await ready();
  await page.locator('#liveColorButton').click();await page.locator('#globalColorPresets button').filter({hasText:/^Blue$/}).click();await ready();assert(await page.evaluate(()=>state.studio.playbacks.some(l=>l.kind==='movement')));assert(await page.evaluate(i=>!!(state.studio.replacedPads&(1<<i)),padIndex));await page.locator('#closeLiveColors').click();await page.locator('#blackout').click();await page.waitForFunction(()=>state.blackout);const positions=await page.evaluate(()=>state.output.slice(10,16));assert(positions.some(Boolean));await page.locator('#blackout').click();await page.waitForFunction(()=>!state.blackout);await page.locator('#padStop').click();await ready();
  if(width===1280){
   await page.evaluate(()=>openWorkspace('program','sequences'));await page.locator('#new-sequences').click();assert.equal(await page.locator('#sequenceSlot').inputValue(),'1');await page.locator('#sequenceName').fill('QA two steps');await page.locator('#addCue').click();await page.locator('#addCue').click();
   await page.getByLabel('Step 2 description',{exact:true}).fill('Original second');
   await page.getByRole('button',{name:'Insert step after step 1',exact:true}).click();
   assert.equal(await page.getByLabel('Step 3 description',{exact:true}).inputValue(),'Original second');
   await page.getByLabel('Step 2 description',{exact:true}).fill('Golden sparks');
   assert.match(await page.locator('.show-timeline-step').nth(1).textContent(),/Golden sparks/);
   const originalStep=await page.evaluate(()=>structuredClone(sequenceSteps[1]));
   await page.getByRole('button',{name:'Duplicate step 2',exact:true}).click();
   assert.deepEqual(await page.evaluate(()=>sequenceSteps[2]),originalStep);
   await page.getByLabel('Step 3 description',{exact:true}).fill('Second burst');
   assert.equal(await page.getByLabel('Step 2 description',{exact:true}).inputValue(),'Golden sparks');
   await page.getByRole('button',{name:'Move step up 3',exact:true}).click();
   assert.equal(await page.getByLabel('Step 2 description',{exact:true}).inputValue(),'Second burst');
   await page.getByRole('button',{name:'Move step down 2',exact:true}).click();
   await page.getByRole('button',{name:'Duplicate step 3',exact:true}).click();
   await page.getByRole('button',{name:'Remove step 4',exact:true}).click();
   assert.equal(await page.locator('.show-timeline-step').count(),4);
   for(let i=1;i<=4;i++){await page.getByLabel('Step '+i+' minutes',{exact:true}).fill('0');await page.getByLabel('Step '+i+' minutes',{exact:true}).dispatchEvent('input');await page.getByLabel('Step '+i+' seconds',{exact:true}).fill('1');await page.getByLabel('Step '+i+' seconds',{exact:true}).dispatchEvent('input');}assert.equal(await page.locator('.show-timeline-step').count(),4);await page.locator('#updateSequence').click();await ready();assert.equal(await page.evaluate(()=>studioData.sequences[1].duration),4);assert.equal(await page.evaluate(()=>studioData.sequences[1].steps[1].description),'Golden sparks');assert.equal(await page.evaluate(()=>studioData.sequences[1].steps[2].description),'Second burst');await page.locator('#setupSaveLibrary').click();await ready();await page.locator('#playSequence').click();await ready();await page.waitForFunction(()=>state.studio.playbacks.some(l=>l.kind==='sequence'));await page.waitForFunction(()=>!state.studio.playbacks.length,{},{timeout:8000});
   await page.evaluate(()=>openWorkspace('program','schedule'));await page.locator('#syncBrowserClock').click();await ready();await page.locator('#scheduleShow').selectOption('9');await page.locator('#useNewYear').click();const selectedDate=await page.locator('#scheduleDate').inputValue();const expectedDate=selectedDate.length===16?selectedDate+':00':selectedDate;await page.locator('#saveSchedule').click();await ready();assert.equal(await page.evaluate(()=>state.schedule.date),expectedDate);assert(!(await page.evaluate(()=>state.schedule.armed)));assert((await page.locator('#scheduleOverview').textContent()).includes('Saved plan'));await page.locator('#armSchedule').click();await ready();assert(await page.evaluate(()=>state.schedule.armed));assert.equal(await page.locator('#controlSource').inputValue(),'scheduled');assert.equal(await page.locator('#controlSource option[value=scheduled]').textContent(),'Scheduled · Armed');accept=false;await page.locator('#controlSource').selectOption('artnet');await ready();assert(await page.evaluate(()=>state.schedule.armed));accept=true;await page.locator('#controlSource').selectOption('artnet');await ready();assert(!(await page.evaluate(()=>state.schedule.armed)));assert.equal(await page.locator('#controlSource option[value=scheduled]').textContent(),'Scheduled show');assert.equal(await page.evaluate(()=>state.studio.playbacks.length),0);assert(dialogs.some(s=>s.includes('Arm ')));await page.locator('#controlSource').selectOption('manual');await ready();
   const rejected=await page.evaluate(async()=>{const r=await fetch('/api/studio',{method:'POST',body:JSON.stringify({action:'fixture',index:2,name:'Conflict',profile:2,address:1})});return r.status;});assert.equal(rejected,409);
   await page.evaluate(()=>openWorkspace('program','scenes'));await page.locator('#sceneName').fill('Keep this draft');await page.evaluate(()=>openWorkspace('setup','system'));await page.evaluate(()=>openWorkspace('program','scenes'));assert.equal(await page.locator('#sceneName').inputValue(),'Keep this draft');assert(await page.evaluate(()=>{seen=0;connection();return !online&&$('captureScene').disabled;}),'Capture must lock before the next simulated state arrives');await ready();assert.equal(await page.locator('#sceneName').inputValue(),'Keep this draft');
  }
  await page.evaluate(()=>openWorkspace('program','sequences'));
  await page.locator('#sequenceSlot').selectOption('0');
  await page.getByRole('button',{name:'Expand all',exact:true}).click();
  assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),width+' Show Builder overflow');
  await page.getByRole('button',{name:'Collapse all',exact:true}).click();
  if(width===1280){
   await page.evaluate(()=>openWorkspace('program','sequences'));
   for(const count of [1,10,50,100]){
    await page.evaluate(count=>{
     sequenceSteps=Array.from({length:count},()=>normalizeCue({seconds:3,actions:[{kind:1,target:0}]}));
     setAllCues(false);renderSequenceSteps();
    },count);
    assert.equal(await page.locator('#sequenceSteps .cue-toggle[aria-expanded=false]').count(),count);
    assert.equal(await page.locator('#sequenceSteps .cue-start').last().textContent(),await page.evaluate(n=>showTime((n-1)*3),count));
    assert.equal(await page.locator('#sequenceTotal').textContent(),await page.evaluate(n=>n+' '+(n===1?'step':'steps')+' · '+showTime(n*3),count));
    const height=await page.locator('#sequenceSteps .cue-head').first().evaluate(e=>e.getBoundingClientRect().height);
    assert(height>=40&&height<=48);
    if(count===100){
     await page.locator('#sequenceSteps .cue-head').nth(50).scrollIntoViewIfNeeded();
     assert(await page.locator('#sequenceExpand').evaluate(el=>Math.abs(el.closest('.sequence-toolbar').getBoundingClientRect().top-document.querySelector('.pinned-header').getBoundingClientRect().bottom)<2));
    }
    await page.getByRole('button',{name:'Expand all',exact:true}).click();
    assert.equal(await page.locator('#sequenceSteps .cue-toggle[aria-expanded=true]').count(),count);
    await page.getByRole('button',{name:'Collapse all',exact:true}).click();
    await page.getByRole('button',{name:'Toggle step 1',exact:true}).click();
    assert.equal(await page.locator('#sequenceSteps .cue-toggle[aria-expanded=true]').count(),1);
    await page.getByLabel('Step 1 description',{exact:true}).fill('Golden Burst');
    await page.getByLabel('Step 1 seconds',{exact:true}).fill('5');
    if(count>1)assert.equal(await page.locator('#sequenceSteps .cue-start').nth(1).textContent(),'00:05');
    await page.getByRole('button',{name:'Toggle step 1',exact:true}).click();
    assert.equal(await page.locator('#sequenceSteps .cue-summary').first().textContent(),'Golden Burst');
    await page.getByRole('button',{name:'Toggle step 1',exact:true}).click();
    assert.equal(await page.getByLabel('Step 1 description',{exact:true}).inputValue(),'Golden Burst');
   }
   await page.locator('#sequenceView').selectOption('compact');
   await page.reload();await ready();await page.evaluate(()=>openWorkspace('live'));
   assert.equal(await page.locator('#sequenceView').inputValue(),'compact');
   await page.locator('#liveTempoSummary').click();
   assert.equal(await page.locator('#tempoBpm').inputValue(),'101');
   await page.locator('#tempoUseBpm').click();
   await page.waitForFunction(()=>state.studio.tempo.bpm===101);
  }
  assert.deepEqual(errors,[]);assert(!requests.some(r=>r.includes('/api/')),'Demo sent a physical API request');assert(!(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),width+' overflow');console.log(JSON.stringify({width,ownership:true,maskedCapture:true,sceneVisible:true,padAssignment:true,colorAndMovement:true,blackoutKeepsPosition:true,scheduleAndShow:width===1280,errors}));await page.close();
 }
}finally{await browser.close();if(server.listening)server.close();}})().catch(e=>{console.error(e);if(server.listening)server.close();process.exitCode=1;});

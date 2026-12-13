/* Loaded only by tools/build-ux-preview.py: exercises the production UI with an
 * in-memory receiver. This is a browser regression check, not a hardware test. */
'use strict';
(async()=>{
  const results=[],pause=ms=>new Promise(r=>setTimeout(r,ms));
  function check(condition,label){if(!condition)throw Error(label);results.push(label);}
  async function until(fn){for(let i=0;i<100;i++){if(fn())return;await pause(30);}throw Error('Timed out waiting for UI state '+JSON.stringify({draftDirty,presetDraft,sceneNameDirty,padDraft,movementDirty,sceneSelectionDirty,saveDisabled:$('savePresets').disabled}));}
  function change(id,value,type='change'){const el=$(id);el.value=value;el.dispatchEvent(new Event(type,{bubbles:true}));}
  function report(error){const el=document.createElement('section');el.id='uxTestReport';el.style.cssText='padding:20px;background:#102b22;color:#e5fff0;font:14px/1.6 system-ui;border:2px solid #61d9aa;position:relative;z-index:40';el.textContent=(error?'FAIL: '+error.message:'PASS: '+results.length+' browser UX checks')+' · simulated controller only';const list=document.createElement('details'),summary=document.createElement('summary');summary.textContent='Regression results';list.append(summary);results.forEach(text=>{const p=document.createElement('p');p.textContent='✓ '+text;list.append(p);});el.append(list);document.body.prepend(el);document.title=error?'UX CHECK FAILED':'UX CHECK PASSED';window.uxTestResult={passed:!error,checks:results,error:error?.stack};}
  try{
    await until(()=>state&&studioData&&document.querySelectorAll('.preset').length&&$('liveShow').options.length);
    check($('fixturePanel').hidden===false,'Operate is the initial workspace');
    const before=mockCommands.length;openWorkspace('program','presets');openWorkspace('setup');openWorkspace('operate');
    check(mockCommands.length===before,'Workspace navigation sends no output command');
    check(document.querySelectorAll('#blackout').length===1,'One main blackout control');
    check(getComputedStyle($('rgb0')).accentColor!==getComputedStyle($('rgb2')).accentColor,'RGBW sliders retain distinct channel colors');
    check(document.querySelector('.preset').style.getPropertyValue('--swatch').includes('255'),'Presets retain their stored color swatches');
    const targets=[...document.querySelectorAll('[data-info]')];targets.forEach(b=>{b.click();check($('helpDialog').open&&$('helpText').textContent.length>20,'Help opens: '+b.dataset.info);$('helpDialog').close();});
    document.querySelectorAll('.inline-info').forEach((b,i)=>{b.click();check($('helpDialog').open&&$('helpText').textContent.length>20,'Context explanation opens: '+(i+1));$('helpDialog').close();});
    openWorkspace('program','chases');change('showName','Unsaved chase','input');openWorkspace('operate');openWorkspace('program','chases');
    check($('showName').value==='Unsaved chase'&&draftDirty,'Chase draft survives workspace navigation');
    showFields();openWorkspace('program','presets');change('presetName','Edited red','input');renderStudio();
    check($('presetName').value==='Edited red'&&presetDraft,'Preset draft survives library rendering');
    $('applyPreset').click();await until(()=>!studioBusy&&!presetDraft);
    check(studioData.presets[0].name==='Edited red','Preset editing updates the real editor flow');
    $('savePresets').click();await until(()=>!studioBusy&&!state.studio.dirty);
    check(mockCommands.some(c=>c.action==='save'),'Save library persists the mock library');
    openWorkspace('operate');change('rgbwFixture','1');
    check($('genericFixtureControls').hidden===false&&$('ayraLiveControls').hidden,'Custom fog fixture is available in Operate');
    check($('fixtureTitle').textContent==='Fog machine','Selected fixture has the correct live title');
    change('generic-0','102','input');await until(()=>!pending.size&&!sending&&mockState.web[7]===102);
    check(mockCommands.some(c=>c.action==='channel'&&Number(c.channel)===8&&Number(c.value)===102),'Custom fixture writes its absolute patched channel');
    check(document.querySelector('.preset').disabled,'Ayra presets cannot affect the wrong selected fixture');
    await switchSource('artnet');
    check($('generic-0').disabled,'Custom output is read-only under Art-Net');
    check($('modeHint').textContent.includes('Art-Net'),'Art-Net source status is explicit');
    const commandCount=mockCommands.length;openWorkspace('program','schedule');openWorkspace('setup');
    check(mockCommands.length===commandCount,'Schedule and Setup navigation leave Art-Net active');
    await switchSource('manual');change('rgbwFixture','0');await until(()=>!studioBusy&&liveFixture===0);
    check(!$('rgb0').disabled,'Returning to Ayra restores Manual color control');
    $('blackout').click();$('blackout').click();await until(()=>state.blackout&&!blackoutBusy);
    check($('blackout').textContent.includes('BLACKOUT ACTIVE')&&$('blackout').getAttribute('aria-pressed')==='true','Confirmed blackout state is on the button');
    check(mockCommands.filter(c=>c.action==='blackout').length===1,'Double click cannot release an unconfirmed blackout');
    $('blackout').click();await until(()=>!state.blackout&&!blackoutBusy);
    check($('blackout').textContent.includes('BLACKOUT OFF'),'Blackout release is explicit');
    mockState.mode='show';mockState.studio.running=true;apply(structuredClone(mockState));
    check(!$('modeHint').textContent.includes('Art-Net'),'Chase status is never described as Art-Net');
    window.confirm=()=>false;await switchSource('manual');check(state.mode==='show','Cancelling takeover preserves chase ownership');
    window.confirm=()=>true;await switchSource('manual');check(state.mode==='manual','Confirmed takeover changes source');
    mockState.mode='scheduled';mockState.schedule.armed=true;apply(structuredClone(mockState));
    check($('applyPreset').disabled&&$('captureScene').disabled,'Armed schedule locks library mutation controls');
    seen=0;connection();check($('blackout').disabled&&$('blackout').textContent.includes('UNKNOWN'),'Disconnected blackout state is unknown, not asserted off');
    check($('previewLabel').textContent.includes('Last known'),'Disconnected monitor labels stale output');
    mockState.mode='manual';mockState.schedule.armed=false;apply(structuredClone(mockState));
    mockState.failed=true;openWorkspace('operate');apply(structuredClone(mockState));
    check(!$('sourceContext').hidden&&$('modeHint').textContent.includes('DMX driver error'),'Driver fault stays visible during operation');
    check(!$('diagnostics').hidden,'Driver fault exposes diagnostics outside Setup');
    mockState.failed=false;apply(structuredClone(mockState));

    // Live pads use the real production UI against the offline receiver.
    openWorkspace('live');
    check(!$('padLivePanel').hidden&&$('fixturePanel').hidden,'Live is separate from manual fixture controls');
    const navCount=mockCommands.length;openWorkspace('program','pads');openWorkspace('live');
    check(mockCommands.length===navCount,'Opening Live and pad setup sends no output command');
    check(document.querySelectorAll('#padGrid .launch-pad').length===16,'Live has sixteen performance pads');
    check($('padGrid').children[2].disabled,'Empty pads cannot send output');
    openWorkspace('program','pads');selectPad(1);change('padKind','1');change('padTarget','1','input');change('padName','<b>Custom pad</b>','input');change('padColor','0','input');
    openWorkspace('live');openWorkspace('program','pads');
    check(padDraft&&$('padName').value==='<b>Custom pad</b>','Pad draft survives navigation without changing playback');
    $('updatePad').click();await until(()=>!studioBusy&&!padDraft);
    check(studioData.pads[1].target===1&&studioData.pads[1].color===0,'Pad action, target, name and color are programmable');
    check($('padGrid').children[1].querySelector('strong').textContent==='<b>Custom pad</b>'&&!$('padGrid').children[1].querySelector('b'),'Pad names are literal text, never HTML');
    $('savePads').click();await until(()=>!studioBusy&&!state.studio.dirty);
    check($('savePads').textContent==='Library saved','Pad assignments use persistent library saving');
    openWorkspace('live');const launches=()=>mockCommands.filter(c=>c.action==='launchPad').length;
    const n=launches();$('padGrid').children[0].click();$('padGrid').children[0].click();
    check(!$('padGrid').children[0].classList.contains('is-active'),'No active glow before server confirmation');
    await until(()=>!studioBusy&&padPending===-1&&state.studio.activePad===0);
    check(launches()===n+1,'Rapid double tap submits one launch command');
    check(padButtons[0].badge.textContent==='✓ ON'&&!$('padGrid').children[0].classList.contains('is-pulsing'),'Applied scene stays lit without chase animation');
    $('padGrid').children[0].click();await until(()=>!studioBusy&&padPending===-1&&state.studio.activePad===-1);check(launches()===n+1&&padButtons[0].badge.textContent==='OFF','Active pad toggles off without restarting');
    $('padGrid').children[0].click();await until(()=>!studioBusy&&padPending===-1&&state.studio.activePad===0);check(padButtons[0].badge.textContent==='✓ ON','Inactive pad toggles back on with a clear ON badge');
    check(!document.getElementById('padActiveList'),'Individual stop rows are removed');
    await pause(200);check(getComputedStyle(padButtons[0].b).backgroundColor!==getComputedStyle(padButtons[1].b).backgroundColor,'Active pad has a filled background distinct from inactive pads');
    window.mockRejectPad=true;$('padGrid').children[1].click();await until(()=>!studioBusy&&padPending===-1);
    check(state.studio.activePad===0&&!$('padGrid').children[1].classList.contains('is-active'),'Rejected launch retains the confirmed active pad');
    $('padGrid').children[12].click();await until(()=>!studioBusy&&padPending===-1&&state.studio.activePad===12);
    check($('padGrid').children[12].classList.contains('is-pulsing')&&$('padGrid').children[12].textContent.includes('PLAYING'),'Running chase pulses and has a visible PLAYING label');
    $('padPause').click();await until(()=>!studioBusy&&state.studio.paused);
    check(!$('padGrid').children[12].classList.contains('is-pulsing')&&$('padGrid').children[12].textContent.includes('PAUSED'),'Paused chase stays lit and stops pulsing');
    $('padPause').click();await until(()=>!studioBusy&&!state.studio.paused);
    const restarted=launches();$('padRestart').click();await until(()=>!studioBusy&&padPending===-1&&launches()===restarted+1);
    check(mockCommands.filter(c=>c.action==='launchPad').at(-1).restart===true,'Restart is an explicit separate action');
    mockState.studio.running=false;mockState.studio.finished=true;apply(structuredClone(mockState));
    check($('padGrid').children[12].textContent.includes('HOLDING')&&!$('padGrid').children[12].classList.contains('is-pulsing'),'Finished chase holds the final scene with a steady status');
    mockState.blackout=true;apply(structuredClone(mockState));$('padGrid').children[1].click();await until(()=>!studioBusy&&padPending===-1&&state.studio.activePad===1);
    check(state.blackout&&$('padGrid').children[1].textContent.includes('BLACKOUT'),'Changing pads preserves blackout and labels suppressed output');
    $('padStop').click();await until(()=>!studioBusy&&state.studio.activePad===-1);
    check(mockState.output.every(v=>v===0)&&state.blackout,'Stop output clears values and retains blackout');
    mockState.blackout=false;mockState.mode='artnet';apply(structuredClone(mockState));
    check([...$('padGrid').children].every(b=>b.disabled)&&!$('takeManual').hidden,'Art-Net requires explicit Manual takeover before pad playback');
    mockState.mode='scheduled';mockState.schedule.armed=true;apply(structuredClone(mockState));openWorkspace('program','pads');
    check($('updatePad').disabled&&$('padName').disabled,'Armed schedule locks pad assignment editing');
    mockState.mode='manual';mockState.schedule.armed=false;apply(structuredClone(mockState));openWorkspace('live');seen=0;connection();
    check([...$('padGrid').children].every(b=>b.disabled)&&!$('padGrid').querySelector('.is-pulsing'),'Disconnected pads cannot launch or claim running activity');
    apply(structuredClone(mockState));
    for(const [w,detail] of [['live'],['program','pads'],['operate'],['setup'],['program','scenes'],['program','chases'],['program','presets'],['program','schedule']]){openWorkspace(w,detail);check(document.documentElement.scrollWidth<=innerWidth+1,'No horizontal overflow: '+w+'/'+(detail||'main')+' at '+innerWidth+'px');}
    openWorkspace('operate');
    const staleSocket=ws,lateMessage=ws.onmessage,commandsBeforeRecovery=mockCommands.length;
    clearInterval(staleSocket.timer);socketSeen=Date.now()-6000;seen=Date.now()-6000;lastPoll=0;
    await refreshConnection();
    check(staleSocket.readyState===3&&online,'Silent OPEN socket is closed and HTTP restores the connection');
    lateMessage({data:JSON.stringify({...mockState,blackout:true})});
    check(state.blackout===false,'Late messages from the retired socket cannot overwrite current state');
    await until(()=>ws&&ws!==staleSocket&&ws.readyState===WebSocket.OPEN);
    check(ws!==staleSocket,'WebSocket reconnects even when the stale socket never fires onclose');
    check(mockCommands.length===commandsBeforeRecovery,'Connection recovery sends no output command');
    draftDirty=false;presetDraft=false;scheduleDraft=false;state.studio.dirty=false;report();
  }catch(e){draftDirty=false;presetDraft=false;scheduleDraft=false;if(state)state.studio.dirty=false;report(e);}
})();

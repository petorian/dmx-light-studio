// Offline UI matrix. Routing all assets locally also catches unwanted API requests.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require(process.argv[2]||'playwright');
const root=path.resolve(process.argv[3],'demo');
(async()=>{
 const browser=await chromium.launch(process.platform==='win32'?{channel:'msedge'}:{});
 try{
  const page=await browser.newPage({reducedMotion:'reduce'}),errors=[];
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  page.on('dialog',d=>d.dismiss());
  await page.route('**/*',route=>{
    const u=new URL(route.request().url()),file=path.basename(u.pathname);
    if(u.origin!=='http://studio.test'||!/^\/demo\/[\w.-]+\.(js|css|html)$/.test(u.pathname)){
      errors.push(u.href);return route.abort();
    }
    return route.fulfill({path:path.join(root,file)});
  });
  await page.goto('http://studio.test/demo/index.html#live');
  await page.waitForFunction(()=>online&&studioData&&!studioBusy);
  const open=async(area,tab)=>{
    await page.evaluate(([area,tab])=>openWorkspace(area,tab),[area,tab]);
    if(area==='setup')await page.waitForFunction(key=>setupViews.get(key)?.ready,tab);
  };
  const shot=name=>page.screenshot({path:'tmp/design-'+name+'.png',fullPage:true});
  await page.locator('#padGrid button').nth(4).click();
  await page.waitForFunction(()=>padPending===-1&&!studioBusy);
  await page.locator('#padGrid button').nth(7).click();
  await page.waitForFunction(()=>padPending===-1&&!studioBusy);
  const matrix=[320,375,389,390,430,519,520,768,1024,1366,1920];
  for(const [area,tabs] of Object.entries({live:[null],operate:[null],program:['scenes','chases','sequences','movement','presets','pads','schedule','showfiles'],setup:['network','system','backup','fixtures']})){
   for(const tab of tabs){
    await open(area,tab);
    if(tab==='fixtures')await page.locator('[data-tab=profiles]').click();
    const unnamed=await page.locator('button:has(.stage-icon):visible').evaluateAll(buttons=>
      buttons.filter(b=>!b.getAttribute('aria-label')?.trim()).map(b=>b.id||b.className));
    assert.deepEqual(unnamed,[],(tab||area)+' icon names');
    if(tab==='schedule'){
      const clock=page.locator('.schedule-clock [data-clock-view]');
      assert(await clock.locator('[data-clock-source]').isVisible());
      assert(await clock.locator('[data-clock-browser]').isVisible());
    }
    if(tab==='network'){
      for(const id of ['pageNetworkSave','tryWifi','startHotspot','chooseNetwork'])assert(await page.locator('#'+id).isDisabled(),id);
      assert.equal(await page.locator('input[type=password]').count(),0);
      await page.locator('#ipMode').selectOption('1');
      assert(await page.locator('#staticFields').isVisible());
    }
    if(tab==='system'){
      assert.equal(await page.locator('input[type=password]').count(),0);
      assert(await page.locator('#admin-account button').isDisabled());
    }
    if(tab==='backup')assert(await page.locator('#download').isDisabled());
    for(const width of matrix){
      await page.setViewportSize({width,height:width===768?375:width===320?480:900});
      const state=await page.evaluate(()=>{
        const edge=document.documentElement.clientWidth;
        const elems=[...document.querySelectorAll('body *')];
        for(const e of [...elems])if(e.shadowRoot)elems.push(...e.shadowRoot.querySelectorAll('*'));
        const overflow=document.documentElement.scrollWidth>edge;
        const swatch=document.querySelector('.mini-preview').getBoundingClientRect();
        return {overflow,monitor:swatch.width>0&&swatch.right<=edge,
         nav:document.querySelectorAll('.app-nav [aria-current=page]').length,
         cols:getComputedStyle($('padGrid')).gridTemplateColumns.split(' ').length,
         detail:overflow?elems.filter(e=>e.getBoundingClientRect().right>edge+1).slice(0,8).map(e=>[e.id||e.className||e.tagName,e.getBoundingClientRect().right]):[]};
      });
      if(state.overflow||!state.monitor||state.nav!==1)errors.push([area,tab,width,state]);
      if(area==='live')assert.equal(state.cols,width>=520?4:width>=390?3:2);
      if(width===390||width===1366)await shot((tab||area)+'-'+width);
    }
    if(area==='live'){
     const active=page.locator('#padGrid .launch-pad.is-active');
     assert.equal(await active.count(),2);
     assert(await page.locator('#padGrid .launch-pad:not(.is-active)').evaluateAll(pads=>
       pads.every(p=>getComputedStyle(p,'::before').content==='none')));
     const icons=()=>active.locator('.pad-status').evaluateAll(labels=>labels.map(label=>
       getComputedStyle(label,'::before').borderRightWidth));
     assert.deepEqual(await icons(),['0px','0px']);
     await page.locator('#padPause').click();
     await page.waitForFunction(()=>!studioBusy&&$('padPause').textContent==='Resume all');
     assert.deepEqual(await icons(),['0px','3px']);
     await page.locator('#padStop').click();
     await page.waitForFunction(()=>!studioBusy&&!activePadLayers().length);
    }
   }
  }
  console.log('Reflow',JSON.stringify(errors));
  await page.locator('#loadProfile').selectOption('4');
  assert.match(await page.locator('#profileChoiceHint').innerText(),/Editable.*In use.*Demo moving fixture/s);
  await page.locator('#loadProfile').selectOption('2');
  assert.match(await page.locator('#profileChoiceHint').innerText(),/Read-only.*Demo PAR/s);
  await page.setViewportSize({width:390,height:600});
  for(const [tab,expand,steps] of [
    ['chases','#chaseExpand','#timeline'],
    ['sequences','#sequenceExpand','#sequenceSteps'],
  ]){
    await open('program',tab);
    await page.locator(expand).click();
    await page.locator(steps+' select').last().focus();
    let visited=0;
    for(let i=0;i<32;i++){
      await page.keyboard.press('Shift+Tab');
      const focused=await page.evaluate(async list=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const control=document.activeElement;
        if(!control.closest(list))return null;
        const rect=control.getBoundingClientRect();
        const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
        return {name:control.getAttribute('aria-label')||control.tagName,visible:control.contains(hit)};
      },steps);
      if(!focused)break;
      visited++;
      assert(focused.visible,`${tab} focused control obscured: ${focused.name}`);
    }
    assert(visited>0,tab+' keyboard traversal should cover step controls');
  }
  await page.setViewportSize({width:1366,height:900});
  await open('program','sequences');
  const ratio=selector=>page.locator(selector+' span').evaluateAll(nodes=>nodes[0].offsetWidth/nodes[1].offsetWidth);
  assert(Math.abs(await ratio('#sequencesPanel .timing-strip')-2)<.01);
  await open('program','chases');
  await page.locator('#chaseExpand').click();
  await page.locator('#timeline [aria-label="Hold (s) step 1"]').fill('3');
  await page.locator('#timeline [aria-label="Hold (s) step 2"]').fill('11');
  assert(Math.abs(await ratio('#chasesEditor .timing-strip')-1/3)<.01);
  assert.equal(await page.locator('#timeline .cue-start').nth(2).innerText(),'00:16');
  await page.locator('#timeline [aria-label="Duplicate chase step 1"]').click();
  assert.equal(await page.locator('#timeline .cue-start').nth(2).innerText(),'00:08');
  await page.locator('#timeline [aria-label="Move up step 3"]').click();
  assert.equal(await page.locator('#timeline .cue-start').nth(2).innerText(),'00:16');
  await open('program','scenes');
  await page.evaluate(()=>{
    studioData.scenes=Array.from({length:32},(_,i)=>studioData.scenes[i]||{...studioData.scenes[0],name:'Catalog entry '+(i+1)});
    renderStudio();renderTaskUX();
  });
  const search=page.locator('#scenesEditor input[type=search]'),rows=page.locator('#library-scenes button.library-entry');
  assert(await page.locator('#new-scenes').isDisabled());
  await search.fill('catalog entry 32');
  assert.equal(await rows.count(),1);
  await rows.first().click();
  assert.equal(await page.locator('#sceneSlot').inputValue(),'31');
  await page.locator('#sceneName').fill('Finale');
  await page.locator('#scenesEditor .library-tools button').first().click();
  assert.equal(await rows.count(),32);
  assert.match(await rows.last().innerText(),/Finale.*Draft/s);
  await rows.first().click();
  assert.equal(await page.locator('#sceneName').inputValue(),'Finale');
  await search.fill('Blue');
  await shot('library');
  assert.match(await rows.first().innerText(),/Pad 1/);
  assert.deepEqual(errors,[]);
  console.log('PASS library, draft, profiles, timing, preview isolation and '+matrix.length+' widths');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

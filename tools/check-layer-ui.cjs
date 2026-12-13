const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(__dirname,'..');
(async()=>{
  let html=await fs.readFile(path.join(root,'tmp/ux-regression.html'),'utf8');html=html.replace(/<script defer src="[^"]*test-ux-browser\.js"><\/script>/,'');const preview=path.join(root,'tmp/layer-regression.html');await fs.writeFile(preview,html);
  const profile=JSON.parse(await fs.readFile(path.join(root,'output/fixtures/Generic-6-Arm-Super-Bee-Eye-Donkey-Kong-26CH.json'),'utf8')).profile;
  // The generic movement selector uses reviewed position metadata, not names.
  for(let i=3;i<9;i++){profile.channels[i].function='generic';profile.channels[i].position={min:0,max:255};}
  await fs.mkdir(path.join(root,'tmp/layer-check'),{recursive:true});
  const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{for(const width of [1200,390,320]){
    const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());await page.goto(pathToFileURL(preview).href);await page.evaluate(p=>window.layerProfile=p,profile);await page.addScriptTag({path:path.join(root,'tools/test-layer-browser.js')});
    await page.waitForFunction(()=>window.layerTestResult,{timeout:30000});const result=await page.evaluate(()=>window.layerTestResult);if(!result.passed||errors.length)throw Error(JSON.stringify({width,result,errors}));
    await page.waitForFunction(()=>!studioBusy&&padPending===-1&&state.studio.playbacks.length===3);await page.waitForTimeout(200);await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(root,`tmp/layer-check/live-${width}.png`),fullPage:true});
    if(width===1200&&process.argv.includes('--doc-shots'))await page.locator('#padGrid').screenshot({path:path.join(root,'data/manual-images/layers-live.jpg'),type:'jpeg',quality:86});
    await page.evaluate(()=>$('padStop').click());await page.waitForFunction(()=>!studioBusy&&state.studio.playbacks.length===0);
    await page.evaluate(()=>{openWorkspace('program','scenes');$('sceneSlot').value='2';$('sceneSlot').dispatchEvent(new Event('change',{bubbles:true}));$('sceneChannelList').closest('details').open=true;scrollTo(0,0);});await page.screenshot({path:path.join(root,`tmp/layer-check/scene-${width}.png`),fullPage:true});
    if(width===1200&&process.argv.includes('--doc-shots')){await page.addStyleTag({content:'.pinned-header{position:static!important}'});await page.evaluate(()=>{$('sceneSlot').value='0';$('sceneSlot').dispatchEvent(new Event('change',{bubbles:true}));});await page.waitForFunction(()=>sceneSavedValues!==null);await page.locator('.scene-selection').scrollIntoViewIfNeeded();const box=await page.locator('.scene-selection').boundingBox();await page.screenshot({path:path.join(root,'data/manual-images/layers-selection.jpg'),type:'jpeg',quality:86,clip:{x:box.x,y:box.y,width:box.width,height:Math.min(520,box.height)}});}
    console.log(JSON.stringify({width,checks:result.checks.length}));await page.close();
  }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

/* Regression: startup recovers from interrupted/partial responses without output commands. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.argv[2]||'playwright'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
(async()=>{
  const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    // Before setup.js executes, the browser exposes the #setupViews element
    // as window.setupViews. It is not the Map yet (separate deferred scripts).
    const early=await browser.newPage();
    const studio=fs.readFileSync(path.join(root,'data/studio.js'),'utf8');
    const draftFunction=studio.slice(studio.indexOf('function libraryDraftNames(){'),studio.indexOf('function libraryHasDrafts(){'));
    await early.setContent('<div id="setupViews"></div>');
    await early.addScriptTag({content:'var sceneNameDirty=false,draftDirty=false,presetDraft=false;'+draftFunction+'window.earlyDrafts=libraryDraftNames();'});
    assert.deepEqual(await early.evaluate(()=>earlyDrafts),[]);
    await early.addScriptTag({content:"const setupViews=new Map([['fixtures',{context:{hasLocalDrafts:()=>true}}]]);window.lateDrafts=libraryDraftNames();"});
    assert.deepEqual(await early.evaluate(()=>lateDrafts),['Setup → Fixtures']);
    await early.close();
    console.log(JSON.stringify({deferredSetupInitialization:true}));
    const source=fs.readFileSync(path.join(root,'tmp/ux-regression.html'),'utf8').replace(/<script defer src="[^"]*test-ux-browser\.js"><\/script>/,'');
    for(const endpoint of ['/api/layout','/api/state','/api/studio','/api/profiles']){
      const injection=`<script>{const original=window.fetch;let first=true;window.startupFailures=0;window.fetch=async(path,options)=>{if(path===${JSON.stringify(endpoint)}&&first){first=false;window.startupFailures++;${endpoint==='/api/profiles'?"window.halfCatalogPublished=studioData!==null;throw Error('Interrupted profile response');":"return new Response('{}',{status:200,headers:{'Content-Type':'application/json'}});"}}return original(path,options);};}</script>`;
      const file=path.join(root,'tmp/startup-failure-'+endpoint.split('/').pop()+'.html');fs.writeFileSync(file,source.replace('</script>','</script>'+injection));
      const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.stack));await page.goto(pathToFileURL(file).href);
      await page.waitForFunction(()=>initialized&&online&&!studioLoading&&Array.isArray(studioData?.fixtures)&&profiles.some(Boolean),null,{timeout:15000});
      const result=await page.evaluate(()=>({failures:startupFailures,halfCatalogPublished:window.halfCatalogPublished,commands:mockCommands.length,blackout:mockState.blackout}));
      assert.equal(result.failures,1);assert.equal(result.commands,0);assert.equal(result.blackout,false);assert.notEqual(result.halfCatalogPublished,true);assert.deepEqual(errors,[]);
      // Invalid later state must not overwrite the last valid snapshot.
      assert(await page.evaluate(()=>{const before=state;try{apply({})}catch{}return before===state;}));
      console.log(JSON.stringify({endpoint,recovered:true,uncaughtErrors:errors.length,outputCommands:result.commands}));await page.close();
    }
    const regression=await browser.newPage();await regression.goto(pathToFileURL(path.join(root,'tmp/ux-regression.html')).href);
    await regression.waitForFunction(()=>window.uxTestResult,null,{timeout:30000});
    const result=await regression.evaluate(()=>window.uxTestResult);assert(result.passed,result.error);console.log(JSON.stringify({fullUxRegression:true,checks:result.checks.length}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});

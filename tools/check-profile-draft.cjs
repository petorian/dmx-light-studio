/* Production profile editor with an in-memory receiver; no device access. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(__dirname,'..');
(async()=>{
 const source=await fs.readFile(path.join(root,'tmp/ux-regression.html'),'utf8'),mock=source.match(/<head><script>([\s\S]*?)<\/script>/)[1];
 const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{
  const page=await browser.newPage(),errors=[];page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());assert.equal(url.origin,'http://profile.test');
   const file=({'/':'index.html','/api/ui/fixtures':'fixtures.html'})[url.pathname]||url.pathname.slice(1);
   let body=await fs.readFile(path.join(root,'data',file));
   if(file==='index.html')body=body.toString().replace('<head>','<head><script>const assetFetch=fetch.bind(window);'+mock+';const receiverFetch=fetch;window.fetch=(u,o)=>u.startsWith("/api/ui/")||u.endsWith(".css")?assetFetch(u,o):receiverFetch(u,o);</script>');
   await route.fulfill({body,contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html'});
  });
  await page.goto('http://profile.test/');await page.waitForFunction(()=>online&&studioData&&!studioLoading);
  await page.evaluate(()=>openWorkspace('setup','fixtures'));await page.waitForFunction(()=>setupViews.get('fixtures')?.ready);
  const view=page.locator('[data-setup-view=fixtures]');await view.locator('[data-tab=profiles]').click();
  for(const kind of ['new','edit']){
   if(kind==='new')await view.locator('#new').click();
   else{await view.locator('#loadProfile').selectOption('3');await view.locator('#load').click();}
   const expected={manufacturer:'Test maker '+kind,model:'Test lamp '+kind,mode:'3CH '+kind};
   for(const [id,value]of Object.entries(expected))await view.locator('#'+id).fill(value);
   await view.locator('#reviewed').check();
   const verify=async()=>{for(const [id,value]of Object.entries(expected))assert.equal(await view.locator('#'+id).inputValue(),value,kind+' retains '+id);assert(await view.locator('#reviewed').isChecked());};
   await view.locator('#editorChannels details').first().evaluate(e=>e.open=true);
   await view.locator('#editorChannels details').first().locator('select').first().selectOption('red');await verify();
   await view.locator('#addChannel').click();await verify();
   await view.locator('#editorChannels details').first().evaluate(e=>e.open=true);
   await view.locator('#editorChannels details').first().locator('select').first().selectOption('generic');
   await view.getByLabel('Use as position channel').first().check();await verify();
   await view.getByLabel('Fine channel (optional)').first().selectOption('2');await verify();
   await view.getByLabel('Fine channel (optional)').first().selectOption('0');
   await view.locator('#removeChannel').click();await verify();
   await page.evaluate(()=>openWorkspace('live'));await page.evaluate(()=>openWorkspace('setup','fixtures'));await verify();
   if(kind==='new'){
    await view.locator('#discardProfile').click();await view.locator('#new').click();
    assert.equal(await view.locator('#manufacturer').inputValue(),'','New profile resets metadata');await view.locator('#discardProfile').click();
   }else{
    await view.locator('#applyProfile').click();await page.waitForFunction(()=>mockProfiles[3]?.model==='Test lamp edit');
    assert.equal(await page.evaluate(()=>mockProfiles[3].manufacturer),expected.manufacturer);
    assert.equal(await page.evaluate(()=>mockProfiles[3].mode),expected.mode);
    await view.locator('#model').fill('Discard me');await view.locator('#discardProfile').click();await verify();
   }
  }
  assert.deepEqual(errors,[]);console.log('PASS: new/edit metadata, review, channel functions, positions, fine links, add/remove, navigation, update and discard');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

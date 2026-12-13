/* Exercise example choices and legacy compatibility using synthetic fixtures. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(__dirname,'..');
(async()=>{
 const preview=await fs.readFile(path.join(root,'tmp/ux-regression.html'),'utf8'),mock=preview.match(/<head><script>([\s\S]*?)<\/script>/)[1];
 const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 const examples=await Promise.all(['Ayra-Q-Par-6-4CH.json','Ayra-Q-Par-6-7CH.json','Generic-6-Arm-Super-Bee-Eye-Donkey-Kong-26CH.json'].map(async name=>JSON.parse(await fs.readFile(path.join(root,'output/fixtures',name),'utf8')).profile));
 try{for(const scenario of ['existing','legacy','fresh']){const legacy=scenario==='legacy',fresh=scenario==='fresh';
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());assert.equal(url.origin,'http://profiles.test');
   const file=({'/':'index.html','/api/ui/fixtures':'fixtures.html'})[url.pathname]||url.pathname.slice(1);
   let body=await fs.readFile(path.join(root,'data',file));
   if(file==='index.html')body=body.toString().replace('<head>','<head><script>const assetFetch=fetch.bind(window);'+mock+`;${legacy?"mockCatalog.fixtures[2]={name:'Existing legacy',profile:1,address:100};":''}${fresh?'mockProfiles=[...mockProfiles.slice(0,3),...'+JSON.stringify(examples)+',null];mockCatalog.fixtures[0].profile=3;mockCatalog.fixtures[1]=null;':''}const apiFetch=fetch;window.fetch=(url,options)=>url.startsWith('/api/ui/')||url.endsWith('.css')?assetFetch(url,options):apiFetch(url,options);</script>`);
   await route.fulfill({body,contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html'});
  });
  await page.goto('http://profiles.test/');await page.waitForFunction(()=>online&&studioData&&!studioLoading);
  await page.evaluate(()=>openWorkspace('setup','fixtures'));
  await page.waitForFunction(()=>setupViews.get('fixtures')?.ready&&setupViews.get('fixtures').host.shadowRoot.querySelector('#profile option[value="3"]'));
  const result=await page.evaluate(legacy=>{
   const r=setupViews.get('fixtures').host.shadowRoot,choices=id=>[...r.querySelector(id).options].map(o=>({id:o.value,label:o.textContent}));
   r.querySelector('#slot').value=legacy?'2':'3';r.querySelector('#slot').dispatchEvent(new Event('change'));
   return {patch:choices('#profile'),templates:choices('#loadProfile'),selected:r.querySelector('#profile').value,commands:mockCommands.length};
  },legacy);
  for(const list of [result.patch,result.templates]){
   assert.equal(list.some(o=>o.id==='1'),list===result.patch&&legacy);assert(!list.some(o=>o.id==='0'));
   assert.equal(list.some(o=>o.id==='2'),!fresh);if(fresh){assert(list.find(o=>o.id==='4').label.includes('Ayra'));assert(list.find(o=>o.id==='5').label.includes('Donkey'));}assert(list.some(o=>o.id==='3'));
  }
  if(legacy)assert.equal(result.selected,'1');assert.equal(result.commands,0);assert.deepEqual(errors,[]);
  // Setup retains its own forms while the Program editors share the save button.
  await page.evaluate(()=>{
   const r=setupViews.get('fixtures').host.shadowRoot,input=r.querySelector('#name');input.value='Keep fixture draft';input.dispatchEvent(new Event('input',{bubbles:true}));
   r.querySelector('[data-tab=profiles]').click();r.querySelector('#loadProfile').value='3';r.querySelector('#loadProfile').dispatchEvent(new Event('change'));r.querySelector('#load').click();
   const manufacturer=r.querySelector('#manufacturer');manufacturer.value='Keep profile draft';manufacturer.dispatchEvent(new Event('input',{bubbles:true}));
   openWorkspace('program','chases');$('showName').value='Updated chase';$('showName').dispatchEvent(new Event('input',{bubbles:true}));$('applyShow').click();
  });
  await page.waitForFunction(()=>!studioBusy&&!draftDirty&&state.studio.dirty);
  assert(await page.locator('#setupSaveLibrary').isEnabled());assert((await page.locator('#setupLibraryState').textContent()).includes('Setup → Fixtures'));
  await page.locator('#setupSaveLibrary').click();await page.waitForFunction(()=>!studioBusy&&!state.studio.dirty);
  await page.evaluate(()=>openWorkspace('setup','fixtures'));
  await page.waitForFunction(()=>setupViews.get('fixtures').host.shadowRoot.querySelector('#profileCapacity').textContent.length>0);
  assert(await page.evaluate(()=>{const r=setupViews.get('fixtures').host.shadowRoot;return r.querySelector('#name').value==='Keep fixture draft'&&r.querySelector('#manufacturer').value==='Keep profile draft';}));
  // Save from Fixtures also persists applied changes without discarding either draft.
  await page.evaluate(async()=>{await studioCommand({action:'preset',index:0,item:{name:'Applied preset',values:[20,0,0,0]}});});
  await page.waitForFunction(()=>$('setupSaveLibrary').disabled===false);
  await page.locator('#setupSaveLibrary').click();await page.waitForFunction(()=>mockState.studio.dirty===false);
  await page.waitForFunction(()=>$('setupSaveLibrary').disabled===true);
  assert(await page.evaluate(()=>{const r=setupViews.get('fixtures').host.shadowRoot;return r.querySelector('#name').value==='Keep fixture draft'&&r.querySelector('#manufacturer').value==='Keep profile draft'&&libraryHasDrafts();}));
  await page.evaluate(()=>{const r=setupViews.get('fixtures').host.shadowRoot;r.querySelector('#discardProfile').click();const field=r.querySelector('[aria-label="Channel 1 during blackout"]');field.value='value';field.dispatchEvent(new Event('change',{bubbles:true}));const n=r.querySelector('[aria-label="Channel 1 blackout DMX value"]');n.value='128';n.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('[data-setup-view=fixtures] #applyProfile').click();
  await page.waitForFunction(()=>mockProfiles[3].channels[0].blackout===128&&!$('setupSaveLibrary').disabled);
  await page.evaluate(()=>{const r=setupViews.get('fixtures').host.shadowRoot;const n=r.querySelector('[aria-label="Channel 1 blackout DMX value"]');n.value='';n.dispatchEvent(new Event('input',{bubbles:true}));const field=r.querySelector('[aria-label="Channel 1 during blackout"]');field.value='keep';field.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.locator('[data-setup-view=fixtures] #applyProfile').click();
  await page.waitForFunction(()=>mockProfiles[3].channels[0].blackout==='keep'&&!$('setupSaveLibrary').disabled);
  if(fresh){
   assert(await page.locator('[data-setup-view=fixtures] #deleteProfile').isDisabled());
   await page.evaluate(()=>{const r=setupViews.get('fixtures').host.shadowRoot;r.querySelector('#loadProfile').value='4';r.querySelector('#loadProfile').dispatchEvent(new Event('change'));r.querySelector('#load').click();});
   await page.locator('[data-setup-view=fixtures] #deleteProfile').click();
   await page.waitForFunction(()=>mockProfiles[4]===null&&setupViews.get('fixtures').host.shadowRoot.querySelector('#loadProfile option[value="4"]')===null);
  }
  if(fresh){
   await page.evaluate(()=>{const r=setupViews.get('fixtures').host.shadowRoot;r.querySelector('#discardPatch').click();mockProfiles.fill(null,3);mockCatalog.fixtures.fill(null);mockState.studio.revision++;apply(structuredClone(mockState));});
   await page.waitForFunction(()=>setupViews.get('fixtures').host.shadowRoot.querySelector('#loadProfile').options.length===0);
   assert(await page.locator('[data-setup-view=fixtures] #copyProfile').isDisabled());assert(await page.locator('[data-setup-view=fixtures] #applyPatch').isDisabled());
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({scenario,legacy,choices:result.patch,fixtureAndProfileDraftsRetained:true,saveFromProgram:true,saveFromFixtures:true}));await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

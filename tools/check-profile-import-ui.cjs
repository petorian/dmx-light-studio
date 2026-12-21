/* Exercise the actual file-input handler and profile form against an offline receiver. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(__dirname,'..');
const file=path.join(root,'output/fixtures/Generic-6-Arm-Super-Bee-Eye-Donkey-Kong-26CH.json');
(async()=>{
  const regression=await fs.readFile(path.join(root,'tmp/ux-regression.html'),'utf8');
  const mock=regression.match(/<head><script>([\s\S]*?)<\/script>/)[1];
  const extension=`
const originalFetch=window.fetch;
window.fetch=async(url,options={})=>{
  if(url==='/api/studio'&&options.method==='POST'){
    const c=JSON.parse(options.body);
    if(c.action==='profile'){
      mockCommands.push(c);mockProfiles[c.index+3]=structuredClone(c.item);
      mockState.studio.revision++;mockState.studio.dirty=true;
      return new Response(JSON.stringify({ok:true,message:'OK'}),{headers:{'Content-Type':'application/json'}});
    }
  }
  return originalFetch(url,options);
};`;
  let html=await fs.readFile(path.join(root,'data/fixtures.html'),'utf8');
  html=html.replace(/(src|href)="\/([^"#]+)"/g,(all,attr,p)=>/\.(js|css)$/.test(p)?`${attr}="${pathToFileURL(path.join(root,'data',p)).href}"`:all);
  html=html.replace('<head>','<head><script>'+mock+extension+'</script>');
  html=html.replace('<main>','<main><p id="fixtureDraftStatus"></p><button id="save" disabled>Save library</button>');
  html=html.replace('</head>',"<script defer>window.addEventListener('DOMContentLoaded',()=>{const context={saveButton:document.getElementById('save'),libraryStatus:document.getElementById('fixtureDraftStatus'),libraryStatusText:dirty=>dirty?'Unsaved changes.':'Saved.',visible:()=>true,state:()=>mockState,online:()=>true};window.SetupViews.fixtures(document,context);context.saveButton.onclick=()=>context.save();});</script></head>");
  const preview=path.join(root,'tmp/profile-import-check.html');await fs.writeFile(preview,html);
  const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    const page=await browser.newPage({viewport:{width:1200,height:900}}),errors=[],external=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>{if(r.request().url().startsWith('file:'))r.continue();else{external.push(r.request().url());r.abort();}});
    await page.goto(pathToFileURL(preview).href);
    await page.waitForFunction(()=>document.querySelector('#loadProfile').options.length>0&&!document.querySelector('#import').disabled);
    await page.locator('[data-tab="profiles"]').click();
    assert(!(await page.locator('#profileEditorPanel').isVisible()));assert(await page.locator('#load').isDisabled());await page.locator('#copyProfile').click();assert(await page.locator('#profileEditorPanel').isVisible());assert((await page.locator('#model').inputValue()).endsWith(' copy'));assert.equal(await page.locator('#applyProfile').textContent(),'Add profile');assert.equal(await page.evaluate(()=>mockCommands.length),0);await page.locator('#discardProfile').click();assert(!(await page.locator('#profileEditorPanel').isVisible()));
    const artifact=JSON.parse(await fs.readFile(file,'utf8'));
    // This is the previously shipped malformed file. The real UI must reject it.
    await page.locator('#import').setInputFiles({name:'old-unwrapped.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(artifact.profile))});
    await page.waitForFunction(()=>document.querySelector('#status').textContent==='Unknown profile JSON format.');
    // The corrected downloadable file must actually populate the editor.
    await page.locator('#import').setInputFiles(file);
    await page.waitForFunction(()=>document.querySelector('#model').value==='6-Arm Super Bee Eye Donkey Kong');
    assert.equal(await page.locator('#editorChannels>details').count(),26);
    assert.equal(await page.locator('#reviewed').isChecked(),false);
    assert.equal(await page.evaluate(()=>mockCommands.length),0,'Import must not send commands');
    // A new import chooses the first free custom profile automatically. // Custom 2; Custom 1 is the mock fog profile.
    await page.locator('#applyProfile').click();
    await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Profile updated.'));
    const applied=await page.evaluate(()=>({commands:mockCommands,profile:mockProfiles[4],fixtures:mockCatalog.fixtures}));
    assert.deepEqual(applied.profile,artifact.profile);
    assert.equal(applied.commands.length,1);assert.equal(applied.commands[0].action,'profile');
    assert.equal(applied.fixtures.filter(Boolean).length,2,'Applying a profile must not patch a device');
    assert(await page.locator('#profile').locator('option').filter({hasText:'Donkey Kong'}).count());
    await page.locator('#useProfile').click();assert.equal(await page.locator('#profile').inputValue(),'4');assert.equal(await page.evaluate(()=>mockCommands.length),1,'Assign shortcut only prepares the patch form');await page.locator('#discardPatch').click();await page.locator('[data-tab=profiles]').click();
    await page.locator('#save').click();
    await page.waitForFunction(()=>document.querySelector('#fixtureDraftStatus').textContent==='Saved.'&&document.querySelector('#save').disabled);
    assert.deepEqual(await page.evaluate(()=>mockCommands.map(c=>c.action)),['profile','save']);
    const generic={manufacturer:'Example',model:'Motor and ring',mode:'3CH',reviewed:false,channels:[{name:'Motor',function:'position',default:0,fade:false,position:{min:10,max:200,fine:2}},{name:'Precision',function:'generic',default:0,fade:false},{name:'Red section',function:'red',default:0,fade:true,group:'Ring'}]};
    await page.locator('#import').setInputFiles({name:'generic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'dmx-fixture-profile',schema:1,profile:generic}))});await page.waitForFunction(()=>document.querySelector('#model').value==='Motor and ring');
    await page.locator('#editorChannels>details').nth(0).locator('summary').click();await page.getByLabel('Position minimum',{exact:true}).fill('20');assert.equal(await page.getByLabel('Fine channel (optional)',{exact:true}).inputValue(),'2');
    await page.locator('#editorChannels>details').nth(2).locator('summary').click();await page.getByLabel('Color group (optional)',{exact:true}).fill('Accent');await page.locator('#reviewed').check();await page.locator('#applyProfile').click();await page.waitForFunction(()=>mockProfiles[5]?.model==='Motor and ring');
    const metadata=await page.evaluate(()=>mockProfiles[5]);assert.deepEqual(metadata.channels[0].position,{min:20,max:200,fine:2});assert.equal(metadata.channels[2].group,'Accent');
    // Loading an applied profile into the editor must retain all capability fields.
    await page.locator('#loadProfile').selectOption('5');await page.locator('#load').click();const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();const download=await downloadPromise;const exported=JSON.parse(await fs.readFile(await download.path(),'utf8'));assert.deepEqual(exported.profile.channels,metadata.channels);
    await page.locator('#model').fill('Discarded edit');assert(await page.locator('#applyProfile').isEnabled());assert.equal(await page.evaluate(()=>mockProfiles[5].model),metadata.model);await page.locator('#discardProfile').click();assert.equal(await page.locator('#model').inputValue(),metadata.model);
    await page.setViewportSize({width:390,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Profile editor must fit mobile');await fs.mkdir(path.join(root,'tmp/generic-controls'),{recursive:true});await page.screenshot({path:path.join(root,'tmp/generic-controls/profile-editor-390.png'),fullPage:true});
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('PASS: legacy import plus generic color groups, position range/fine editor, load/export round-trip and mobile layout; patch/output unchanged');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

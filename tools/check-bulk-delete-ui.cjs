/* Production UI with an isolated receiver; never contacts hardware. */
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(__dirname,'..');
(async()=>{
 const html=(await fs.readFile(path.join(root,'tmp/ux-regression.html'),'utf8')).replace(/<script defer src="[^"]*test-ux-browser\.js"><\/script>/,'');
 const file=path.join(root,'tmp/bulk-delete-regression.html');await fs.writeFile(file,html);await fs.mkdir(path.join(root,'tmp/bulk-delete'),{recursive:true});
 const browser=await pw.chromium.launch({channel:'msedge',headless:true});
 try{for(const width of [1200,390,320]){
  const page=await browser.newPage({viewport:{width,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());await page.goto(pathToFileURL(file).href);await page.waitForFunction(()=>online&&studioData&&!studioLoading);
  const result=await page.evaluate(async()=>{
   let checks=0;const ok=(v,label)=>{if(!v)throw Error(label);checks++;},wait=ms=>new Promise(r=>setTimeout(r,ms));
   async function until(fn){for(let i=0;i<200;i++){if(fn())return;await wait(15);}throw Error('Timed out');}
   mockState.schedule.target=0;mockState.studio.playbacks=[];
   for(const [key,section,kind,count]of [['scenes','scenes',1,32],['shows','chases',2,8],['sequences','sequences',4,4]]){
    mockCatalog.scenes=Array(32).fill(null);mockCatalog.shows=Array(8).fill(null);mockCatalog.sequences=Array(4).fill(null);
    mockCatalog[key]=Array.from({length:count},(_,i)=>i<3?{name:'Item '+(i+1),steps:[],loops:0}:null);
    mockCatalog.pads=Array.from({length:16},(_,i)=>({kind:i<3?kind:0,target:i<3?i:0,color:5,name:''}));
    mockState.studio.revision++;mockState.studio.dirty=false;apply(structuredClone(mockState));await until(()=>!studioLoading);await refreshStudio();await until(()=>!studioLoading);renderStudioState();
    openWorkspace('program',section);const b=bulkLibraries.find(b=>b.key===key),browse=document.querySelector('#'+b.editor+' .library-tools>button'),filter=document.querySelector('#'+b.editor+' input[type=search]');browse.click();
    ok($('library-'+key).contains(b.toolbar)&&!$('library-'+key).hidden,'Bulk controls live inside Browse');
    ok(b.list.querySelectorAll('input').length===3,'Only occupied slots are selectable');
    const select=i=>b.list.querySelector('input[value="'+i+'"]').click();select(0);select(1);ok(b.selected.size===2&&!b.remove.disabled,'Two items selected');
    filter.value='Item 2';filter.dispatchEvent(new Event('input'));ok(b.selected.size===2&&b.status.textContent.includes('outside this filter'),'Filtered-out selection stays visible in count');
    b.clear.click();b.all.click();ok(b.selected.size===1&&b.selected.has(1),'Select all applies to search results');b.clear.click();filter.value='';filter.dispatchEvent(new Event('input'));select(0);select(1);
    let before=mockCommands.length;window.confirm=()=>false;b.remove.click();await wait(30);ok(mockCommands.length===before&&b.selected.size===2,'Cancel preserves selection and sends nothing');
    window.confirm=()=>true;
    if(kind===1)mockCatalog.shows[0]={name:'Reference',steps:[{scene:1}]};
    if(kind===2)mockCatalog.sequences[0]={name:'Reference',steps:[{actions:[{kind:2,target:1}]}]};
    if(kind===4){mockState.schedule.target=123;mockState.schedule.show=9;}
    const snapshot=JSON.stringify(mockCatalog);b.remove.click();await until(()=>!studioBusy);ok(JSON.stringify(mockCatalog)===snapshot,'Used item rejects the whole selection');
    if(kind===1)mockCatalog.shows[0]=null;if(kind===2)mockCatalog.sequences[0]=null;if(kind===4)mockState.schedule.target=0;
    const response=await mockBulkRequest({kind,indices:[0,1],revision:mockState.studio.revision-1,confirm:true});ok(response.status===409&&mockCatalog[key][0],'Stale selection is rejected');
    sceneNameDirty=true;renderStudioState();ok(b.remove.disabled,'Draft blocks deletion');sceneNameDirty=false;
    mockState.studio.playbacks=[{kind:'scene',target:0,slot:0,instance:1,pad:0,running:false}];apply(structuredClone(mockState));ok(b.remove.disabled,'Applied scene blocks deletion');mockState.studio.playbacks=[];apply(structuredClone(mockState));
    b.clear.click();ok(b.selected.size===0&&b.remove.disabled,'Clear selection');b.all.click();ok(b.selected.size===3,'Select all');b.clear.click();select(0);select(1);
    const saves=mockCommands.filter(c=>c.action==='save').length;b.remove.click();await until(()=>!studioBusy&&!studioLoading&&!studioData[key][0]);
    ok(!studioData[key][0]&&!studioData[key][1]&&!!studioData[key][2],'Deletes only selected items');
    ok(!studioData.pads[0].kind&&!studioData.pads[1].kind&&studioData.pads[2].kind===kind,'Only matching pad assignments cleared');
    ok(mockState.studio.dirty&&mockCommands.filter(c=>c.action==='save').length===saves,'One bulk edit requires explicit Save library');
    ok(b.selected.size===0,'Selection resets after deletion');
    select(2);b.copy.click();await until(()=>!studioBusy&&!studioLoading&&studioData[key][0]);
    ok(studioData[key][0].name==='Item 3 copy'&&studioData[key][2].name==='Item 3','Duplicate uses an empty slot and preserves original');
    ok(!studioData.pads[0].kind&&studioData.pads[2].kind===kind,'Duplicate does not create pad assignments');
    const allSaved=structuredClone(mockCatalog[key]);mockCatalog[key]=mockCatalog[key].map(item=>item||{name:'Occupied',steps:[]});
    const fullSnapshot=JSON.stringify(mockCatalog);const full=await mockBulkRequest({action:'duplicateSelected',kind,indices:[0,2],revision:mockState.studio.revision,confirm:true});
    ok(full.status===409&&JSON.stringify(mockCatalog)===fullSnapshot,'Insufficient space never partially duplicates');mockCatalog[key]=allSaved;
    ok(document.documentElement.scrollWidth<=innerWidth+1,'Editor fits viewport');
    await saveLibrary();ok(!mockState.studio.dirty,'Save library persists bulk deletion');
   }
   return {checks};
  });
  assert.deepEqual(errors,[]);await page.screenshot({path:path.join(root,`tmp/bulk-delete/bulk-${width}.png`),fullPage:true});console.log(JSON.stringify({width,...result,errors}));await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

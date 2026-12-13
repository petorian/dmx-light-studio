/* Local UI checks for the compact Live layout. No controller traffic. */
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(__dirname,'..');
(async()=>{
  const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try{
    for(const width of [1200,768,550,390,320]){
      const page=await browser.newPage({viewport:{width,height:950}}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
      await page.goto(pathToFileURL(path.join(root,'tmp/ux-regression.html')).href);await page.waitForFunction(()=>window.uxTestResult);
      assert((await page.evaluate(()=>window.uxTestResult)).passed);assert(await page.locator('.brandmark').isVisible(),'App logo remains visible at '+width+'px');
      assert(await page.locator('.mini-preview').isVisible(),'Output color swatch remains visible at '+width+'px');
      await page.evaluate(()=>{
        const names=['Red','Blue','Flash red','Flash Blue','DK Blue','DK Amber','DK Magenta','DK Slow Move','DK Color Cycle','DK Strobe','Demo rood zacht','Demo blauw zacht','Test','DK Move Up','DK Move Fan','Demo zachte kleuren'];
        mockCatalog.scenes=names.slice(0,12).map(name=>({name,channels:14}));
        mockCatalog.pads=names.map((name,i)=>({kind:1,target:i%12,name,color:i%8}));studioData=structuredClone(mockCatalog);mockState.mode='manual';mockState.blackout=false;mockState.studio.activePad=-1;mockState.studio.running=false;apply(structuredClone(mockState));openWorkspace('live');$('uxTestReport').hidden=true;$('toast').hidden=true;scrollTo(0,0);
      });
      const measured=await page.evaluate(()=>({columns:getComputedStyle($('padGrid')).gridTemplateColumns.split(' ').length,gridTop:$('padGrid').getBoundingClientRect().top,gridBottom:$('padGrid').getBoundingClientRect().bottom,header:document.querySelector('.pinned-header').getBoundingClientRect().height,overflow:document.documentElement.scrollWidth>innerWidth+1,clipped:[...document.querySelectorAll('#padGrid .pad-name,#padGrid .pad-status')].filter(e=>e.scrollHeight>e.clientHeight+1||e.getBoundingClientRect().bottom>e.closest(".launch-pad").getBoundingClientRect().bottom-5).map(e=>e.textContent)}));
      assert.equal(measured.columns,width>=520?4:width>=390?3:2);assert(!measured.overflow);assert.deepEqual(measured.clipped,[]);
      assert(measured.gridTop<(width<=360?340:300),JSON.stringify(measured));if(width>=520)assert(measured.gridBottom<900,JSON.stringify(measured));
      const padGeometry=await page.evaluate(()=>[...document.querySelectorAll('#padGrid .launch-pad')].map(p=>{
        const pad=p.getBoundingClientRect(),name=p.querySelector('.pad-name').getBoundingClientRect(),top=p.querySelector('.pad-top').getBoundingClientRect(),badge=p.querySelector('.pad-type').getBoundingClientRect();
        return {centered:Math.abs((name.left+name.right-pad.left-pad.right)/2)<1,vertical:Math.abs((name.top+name.bottom-pad.top-pad.bottom)/2)<4,clear:name.top>=top.bottom&&name.bottom<=pad.bottom-8,badgeAtRight:Math.abs(badge.right-top.right)<1&&badge.width>0&&badge.left>=top.left+12};
      }));
      assert(padGeometry.every(p=>p.centered&&p.vertical&&p.clear&&p.badgeAtRight),JSON.stringify({width,padGeometry}));
      assert.equal(await page.locator('#padGrid .pad-status:visible').count(),0,'No status lines on Live pads');
      assert.equal(await page.locator('#blackout').evaluate(e=>getComputedStyle(e).animationName),'none');
      const beforePulse=await page.evaluate(()=>mockCommands.length);
      await page.evaluate(()=>{mockState.blackout=true;apply(structuredClone(mockState));});
      assert.equal(await page.locator('#blackout').evaluate(e=>getComputedStyle(e).animationName),'blackout-glow');
      assert((await page.locator('#blackout').textContent()).includes('BLACKOUT ACTIVE'));
      await page.emulateMedia({reducedMotion:'reduce'});
      assert.equal(await page.locator('#blackout').evaluate(e=>getComputedStyle(e).animationName),'none');
      assert.equal(await page.locator('#blackout').getAttribute('aria-pressed'),'true');
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.evaluate(()=>{mockState.blackout=false;apply(structuredClone(mockState));});
      assert((await page.locator('#blackout').textContent()).includes('Blackout = Off'));
      assert.equal(await page.evaluate(()=>mockCommands.length),beforePulse,'The warning pulse sends no commands');
      await page.screenshot({path:path.join(root,`tmp/live-check/compact-${width}.png`),fullPage:true});
      await page.evaluate(()=>scrollTo(0,200));assert.equal(Math.round(await page.locator('.pinned-header').evaluate(e=>e.getBoundingClientRect().top)),0);
      const headerGeometry=()=>{
        const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return ['x','y','width','height'].map(k=>Math.round(r[k]));};
        return ['.pinned-header','#controlSource','#outputMonitor','#blackout','.app-nav'].map(box);
      };
      await page.evaluate(()=>scrollTo(0,0));const liveHeader=await page.evaluate(headerGeometry),commands=await page.evaluate(()=>mockCommands.length);
      for(const [area,section]of [['operate',null],['program','scenes'],['setup','network'],['setup','fixtures'],['setup','system'],['setup','backup'],['live',null]]){
        await page.evaluate(([area,section])=>{openWorkspace(area,section);scrollTo(0,0);},[area,section]);
        await page.waitForTimeout(70);
        assert.deepEqual(await page.evaluate(headerGeometry),liveHeader,`${area}/${section} header must match Live at ${width}px`);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
      }
      await page.evaluate(()=>{mockState.mode='artnet';apply(structuredClone(mockState));openWorkspace('live');scrollTo(0,0);});
      const takeover=()=>{
        const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return ['x','y','width','height'].map(k=>Math.round(r[k]));};
        return {row:box('#sourceContext'),button:box('#takeManual')};
      };
      const liveTakeover=await page.evaluate(takeover);
      assert(await page.locator('#takeManual').isVisible());
      for(const area of ['operate','program','setup','live']){
        await page.evaluate(area=>{openWorkspace(area,area==='setup'?'network':area==='program'?'scenes':undefined);scrollTo(0,0);},area);
        assert.deepEqual(await page.evaluate(takeover),liveTakeover,`${area} takeover must match Live at ${width}px`);
        assert.equal(await page.locator('#controlSource option[value=artnet]').textContent(),'Art-Net');
        assert(!(await page.locator('body').innerText()).includes('QLC+'));
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
        if(width===550)await page.screenshot({path:path.join(root,`tmp/live-check/takeover-${area}-${width}.png`)});
      }
      assert.equal(await page.evaluate(()=>mockCommands.length),commands,'Navigation must not send output commands');
      assert.deepEqual(errors,[]);console.log(JSON.stringify({width,...measured}));await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

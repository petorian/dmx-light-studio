/* Local production assets + website demo. Never talks to a device. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(process.argv[3]),prefix='/dmx-light-studio/';
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith(prefix)){res.writeHead(404).end();return;}const f=path.resolve(root,u.pathname.slice(prefix.length)||'index.html');if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}try{res.setHeader('content-type',({html:'text/html',js:'application/javascript',css:'text/css',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp'})[f.split('.').pop()]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}${prefix}`;const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});try{
for(const width of [1280,768,390,320]){
 const page=await browser.newPage({viewport:{width,height:1000}}),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));page.on('dialog',d=>d.accept());
 await page.goto(base+'demo/index.html');try{await page.waitForFunction(()=>typeof online!=='undefined'&&online&&typeof studioData!=='undefined'&&studioData&&!studioLoading,{},{timeout:10000});}catch(e){console.error(JSON.stringify({errors,requests,text:(await page.locator('body').innerText()).slice(0,1200)}));throw e;}
 for(const [area,sub]of [['live',null],['operate',null],['program','scenes'],['program','chases'],['program','movement'],['program','sequences'],['program','pads'],['setup','network'],['setup','fixtures'],['setup','system'],['setup','backup']]){
  await page.evaluate(([area,sub])=>openWorkspace(area,sub),[area,sub]);if(area==='setup')await page.waitForFunction(k=>setupViews.get(k)?.ready,sub);
  assert(await page.locator('.mini-preview').isVisible(),`${area} output swatch missing at ${width}`);
  if(area==='live')assert.equal(await page.locator('#padGrid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),width>=520?4:width>=390?3:2);
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)){console.error(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>({tag:e.tagName,id:e.id,cls:e.className,right:e.getBoundingClientRect().right}))));throw Error(`${area}/${sub} overflow at ${width}`);}
  if(width===1280||width===390)await page.screenshot({path:`tmp/stage-app-${area}-${sub||'main'}-${width}.png`,fullPage:true});
 }
 await page.evaluate(()=>openWorkspace('live'));await page.locator('#padGrid .launch-pad').first().click();await page.waitForFunction(()=>mockState.studio.playbacks.length===1);await page.locator('#padGrid .launch-pad').first().click();await page.waitForFunction(()=>mockState.studio.playbacks.length===0);
 await page.evaluate(()=>openWorkspace('operate'));await page.locator('#picker').fill('#ab2233');await page.locator('#picker').dispatchEvent('input');await page.waitForTimeout(150);
 assert.deepEqual(errors,[]);assert(requests.every(u=>u.startsWith(base)),requests.filter(u=>!u.startsWith(base)));assert(requests.every(u=>!u.includes('/api/')),'Demo made a real API request');
 if(width===1280){await page.evaluate(()=>openWorkspace('live'));await page.locator('#padGrid .launch-pad').nth(4).click();await page.waitForFunction(()=>!studioBusy&&padPending===-1);await page.locator('#padGrid .launch-pad').nth(7).click();await page.waitForFunction(()=>!studioBusy&&padPending===-1);assert.equal(await page.locator('#padGrid .is-active').count(),2);await page.screenshot({path:'installer/assets/app-overview.jpg',type:'jpeg',quality:88,clip:{x:0,y:0,width:1280,height:940}});}
 console.log(JSON.stringify({width,workspaces:4,setupShadowViews:4,padToggle:true,networkIsolation:true,errors}));await page.close();
}
const page=await browser.newPage();await page.goto(base+'preview.html');await page.frameLocator('iframe').locator('#padGrid .launch-pad').first().waitFor();console.log(JSON.stringify({websiteIframe:true,projectSubdirectory:true}));
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

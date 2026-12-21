/* Check the generated project site without touching a controller or USB port. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(process.argv[3]||'tmp/project-site-menu');
const projectPath='/dmx-light-studio/';
const server=http.createServer((req,res)=>{const incoming=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(!incoming.startsWith(projectPath)){res.writeHead(404).end();return;}const pathname='/'+incoming.slice(projectPath.length);const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}try{res.setHeader('content-type',({html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',jpg:'image/jpeg',svg:'image/svg+xml',webp:'image/webp',xml:'application/xml',pdf:'application/pdf'})[file.split('.').pop()]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}${projectPath}`,browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});try{
 const links=new Set();
 for(const width of [1280,768,390,320])for(const name of ['index.html','hardware.html','flash.html','docs.html','help.html','preview.html']){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+name);
  assert.equal(await page.locator('.site-nav a').count(),6);assert.equal(await page.locator('.site-nav [aria-current=page]').count(),1);assert.equal(await page.locator('.site-nav [aria-current=page]').getAttribute('href'),name);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${name} overflow at ${width}`);
  if(name==='hardware.html'){assert.equal(await page.locator('.hardware-figure img').count(),2);assert.equal(await page.locator('tbody tr').count(),7);}
  const targets=await page.locator('a[href]').evaluateAll(elements=>elements.map(e=>e.getAttribute('href')));targets.filter(h=>!/^https?:/.test(h)).forEach(h=>links.add(h));
  if(name==='flash.html'){await page.waitForFunction(()=>customElements.get('esp-web-install-button'));assert.equal(await page.locator('button[slot=activate]:disabled').count(),2);await page.locator('#board').check();assert.equal(await page.locator('button[slot=activate]:enabled').count(),2);const manifests=await page.locator('esp-web-install-button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('manifest')));for(const file of manifests){const m=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));const update=file.startsWith('manifest-update-');assert.equal(m.new_install_prompt_erase,update);
    const [build]=m.builds;assert.equal(m.builds.length,1);assert.equal(build.chipFamily,'ESP32-S3');
    assert.deepEqual(build.parts.map(part=>part.offset),update?[0x10000]:[0,0x8000,0xe000,0x10000]);
    for(const part of build.parts)assert(fs.existsSync(path.join(root,part.path)));}}
  else assert.equal(await page.locator('esp-web-install-button').count(),0);
  if(name==='help.html'){await page.locator('summary').first().click();assert.equal(await page.locator('details[open]').count(),1);}
  if(name==='index.html'||name==='hardware.html'){for(const img of await page.locator('img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(i=>i.decode());}await page.evaluate(()=>scrollTo(0,0));}
  if(width===1280){
   const contrast=await page.evaluate(()=>{
    const rgb=c=>(c.match(/[\d.]+/g)||[]).map(Number),luminance=c=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return a[0]*.2126+a[1]*.7152+a[2]*.0722;};
    const background=e=>{let color=[0,0,0,0];for(let p=e;p;p=p.parentElement){const c=rgb(getComputedStyle(p).backgroundColor),a=color[3],b=c[3]??1,alpha=a+b*(1-a);if(alpha)color=[0,1,2].map(i=>(color[i]*a+c[i]*b*(1-a))/alpha).concat(alpha);if(color[3]>=.999)return color;}return [255,255,255];};
    return [...document.querySelectorAll('p,li,a,h1,h2,h3,summary,label')].filter(e=>e.getClientRects().length&&e.textContent.trim()).flatMap(e=>{const css=getComputedStyle(e),fg=luminance(rgb(css.color)),bg=luminance(background(e)),ratio=(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05),large=parseFloat(css.fontSize)>=24||parseFloat(css.fontSize)>=18.66&&parseInt(css.fontWeight)>=700;return ratio<(large?3:4.5)?[{text:e.textContent.slice(0,55),ratio:Math.round(ratio*100)/100}]:[];});
   });assert.deepEqual(contrast,[],name+' text contrast');
  }
  assert.deepEqual(errors,[]);await page.screenshot({path:path.resolve(`tmp/site-${name.replace('.html','')}-${width}.png`),fullPage:true});console.log(JSON.stringify({name,width,activeMenu:true,overflow:false}));await page.close();
 }
 for(const link of links){const [file,fragment]=link.split('#');if(file)assert(fs.existsSync(path.join(root,file)),link);if(fragment&&file)assert(fs.readFileSync(path.join(root,file),'utf8').includes(`id="${fragment}"`),link);}
 for(const language of ['en','nl'])for(const width of [1000,390]){
  const page=await browser.newPage({viewport:{width,height:900}});const failures=[];page.on('requestfailed',r=>failures.push(r.url()));
  await page.goto(base+'manuals/guide-'+language+'.html');assert.equal(await page.locator('html').getAttribute('lang'),language);
  assert.equal(await page.locator('h1').count(),1);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const img=page.locator('img').first();await img.scrollIntoViewIfNeeded();await img.evaluate(i=>i.decode());await page.evaluate(()=>scrollTo(0,0));
  assert.deepEqual(failures,[]);await page.screenshot({path:path.resolve(`tmp/site-manual-${language}-${width}.png`)});await page.close();
  console.log(JSON.stringify({manual:language,width,projectSubdirectory:true,overflow:false}));
 }
 const page=await browser.newPage();await page.goto(base);await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('href')),'#content');for(const name of ['hardware.html','flash.html','docs.html','help.html','index.html']){await page.locator(`.site-nav a[href="${name}"]`).click();await page.waitForURL(base+name);assert.equal(await page.locator('.site-nav [aria-current=page]').getAttribute('href'),name);}await page.goBack();assert.equal(await page.locator('.site-nav [aria-current=page]').getAttribute('href'),'help.html');
 console.log(JSON.stringify({internalLinksChecked:links.size,navigationAndBack:true,usbOperations:0}));
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

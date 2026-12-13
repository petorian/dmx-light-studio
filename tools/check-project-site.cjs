/* Check the generated project site without touching a controller or USB port. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const pw=require(process.argv[2]||'playwright'),root=path.resolve(process.argv[3]||'tmp/project-site-menu');
const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}try{res.setHeader('content-type',({html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',jpg:'image/jpeg',svg:'image/svg+xml'})[file.split('.').pop()]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/`,browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});try{
 const links=new Set();
 for(const width of [1280,768,390,320])for(const name of ['index.html','hardware.html','flash.html','docs.html','help.html']){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(base+name);
  assert.equal(await page.locator('.site-nav a').count(),5);assert.equal(await page.locator('.site-nav [aria-current=page]').count(),1);assert.equal(await page.locator('.site-nav [aria-current=page]').getAttribute('href'),name);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${name} overflow at ${width}`);
  if(name==='hardware.html'){assert.equal(await page.locator('.hardware-figure img').count(),2);assert.equal(await page.locator('tbody tr').count(),7);}
  const targets=await page.locator('a[href]').evaluateAll(elements=>elements.map(e=>e.getAttribute('href')));targets.filter(h=>!/^https?:/.test(h)).forEach(h=>links.add(h));
  if(name==='flash.html'){await page.waitForFunction(()=>customElements.get('esp-web-install-button'));assert.equal(await page.locator('button[slot=activate]:disabled').count(),2);await page.locator('#board').check();assert.equal(await page.locator('button[slot=activate]:enabled').count(),2);const manifests=await page.locator('esp-web-install-button').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('manifest')));for(const file of manifests){const m=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));assert.equal(m.new_install_prompt_erase,file.includes('update'));for(const part of m.builds[0].parts)assert(fs.existsSync(path.join(root,part.path)));}}
  else assert.equal(await page.locator('esp-web-install-button').count(),0);
  if(name==='help.html'){await page.locator('summary').first().click();assert.equal(await page.locator('details[open]').count(),1);}
  if(name==='index.html'||name==='hardware.html'){await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));}
  assert.deepEqual(errors,[]);await page.screenshot({path:path.resolve(`tmp/site-${name.replace('.html','')}-${width}.png`),fullPage:true});console.log(JSON.stringify({name,width,activeMenu:true,overflow:false}));await page.close();
 }
 for(const link of links){const [file,fragment]=link.split('#');if(file)assert(fs.existsSync(path.join(root,file)),link);if(fragment&&file)assert(fs.readFileSync(path.join(root,file),'utf8').includes(`id="${fragment}"`),link);}
 const page=await browser.newPage();await page.goto(base);for(const name of ['hardware.html','flash.html','docs.html','help.html','index.html']){await page.locator(`.site-nav a[href="${name}"]`).click();await page.waitForURL(base+name);assert.equal(await page.locator('.site-nav [aria-current=page]').getAttribute('href'),name);}await page.goBack();assert.equal(await page.locator('.site-nav [aria-current=page]').getAttribute('href'),'help.html');
 console.log(JSON.stringify({internalLinksChecked:links.size,navigationAndBack:true,usbOperations:0}));
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

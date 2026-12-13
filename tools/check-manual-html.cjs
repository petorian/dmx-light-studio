/* Check the standalone guide without a server or connected controller. */
const path=require('node:path'),{pathToFileURL}=require('node:url');
const pw=require(process.argv[2]||'playwright'),catalog=require('./manual_en.json');
const expectedFigures=Object.keys(catalog).filter(k=>/^shot\..+\.title$/.test(k)).length,expectedChapters=Object.keys(catalog).filter(k=>/^chapter\.\d+\.title$/.test(k)).length;
const root=path.resolve(__dirname,'..'),version=require('node:fs').readFileSync(path.join(root,'tools/manual_content.py'),'utf8').match(/^VERSION = '([^']+)'/m)[1];
(async()=>{
  const browser=await pw.chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  for(const language of ['NL','EN'])for(const width of [1000,390]){
    const page=await browser.newPage({viewport:{width,height:900}});const external=[];
    await page.route('**/*',r=>{if(r.request().url().startsWith('file:'))r.continue();else{external.push(r.request().url());r.abort();}});
    await page.goto(pathToFileURL(path.join(root,`output/html/DMX-Light-Studio-${language==='NL'?'Handleiding-NL':'User-Guide-EN'}-v${version}.html`)).href);
    await page.evaluate(()=>document.querySelectorAll('details').forEach(el=>el.open=true));
    // Load every embedded image, including images normally below the viewport.
    await page.evaluate(()=>document.querySelectorAll('img').forEach(im=>im.loading='eager'));
    await page.waitForFunction(()=>[...document.images].every(im=>im.complete&&im.naturalWidth>0));
    const data=await page.evaluate(()=>({figures:document.images.length,chapters:document.querySelectorAll('section[id^="chapter-"]').length,overflow:document.documentElement.scrollWidth>innerWidth+1}));
    if(data.figures!==expectedFigures||data.chapters!==expectedChapters||data.overflow||external.length)throw Error(JSON.stringify({language,width,...data,external}));
    await page.screenshot({path:path.join(root,`tmp/pdfs/manual-${language.toLowerCase()}-html-${width}.png`)});
    console.log(JSON.stringify({language,width,...data,externalRequests:external.length}));await page.close();
  }
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});

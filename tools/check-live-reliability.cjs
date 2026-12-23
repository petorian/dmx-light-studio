const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require(process.argv[2] || 'playwright');
const root = path.resolve(process.argv[3]);
const baseline = process.argv.includes('--baseline');
const server = http.createServer(async (req, res) => {
  const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!file.startsWith(root + path.sep)) return res.writeHead(404).end();
  try {
    const type = {'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(file)];
    res.writeHead(200, {'Content-Type': type || 'application/octet-stream'}).end(await fs.readFile(file));
  } catch { res.end(); }
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
  try {
    for (const width of [320,375,389,390,430,519,520,768,1024,1366,1920]) {
      const page = await browser.newPage({viewport:{width,height:720},reducedMotion:width===320?'reduce':'no-preference'});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://127.0.0.1:'+server.address().port+'/demo/index.html#live');
      await page.waitForFunction(()=>online&&studioData?.pads[0]?.kind);
      const position = () => page.locator('#padGrid .launch-pad').evaluateAll(nodes=>nodes.map(node=>{
        const {x,y}=node.getBoundingClientRect();
        return [x+scrollX,y+scrollY];
      }));
      const before = await position();
      const first = page.locator('#padGrid .launch-pad').first();
      const nav = await page.locator('.app-nav').evaluate(nav=>Array.from(nav.children, item=>getComputedStyle(item).borderBottomColor));
      const empty = await page.locator('#padGrid .is-empty .pad-name').first().evaluate(node=>getComputedStyle(node).color);
      await first.focus();
      await first.press('Space');
      await page.waitForFunction(()=>padPending===-1&&activePadLayers().length===1);
      const focused = await first.evaluate(node=>document.activeElement===node);
      const after = await position();
      const displacement = Math.max(...before.flatMap((point,i)=>point.map((value,j)=>Math.abs(value-after[i][j]))));
      const transition = await first.evaluate(node=>getComputedStyle(node).transitionProperty);
      if (!baseline) {
        assert.deepEqual(nav.map(color=>color==='rgb(193, 206, 129)'),[true,false,false,false]);
        assert.equal(await page.locator('.app-nav [aria-current=page]').count(),1);
        assert(focused && displacement<=2 && transition==='none', JSON.stringify({width,focused,displacement,transition}));
        assert.match(await first.locator('.pad-status').innerText(),/APPLIED/);
        assert.equal(empty,'rgb(193, 206, 224)');
        await page.locator('#activeEffectsLabel').click();
        assert.deepEqual(await position(),before);
        assert(await page.locator('#padStop').evaluate(button=>{
          const box=button.getBoundingClientRect();
          return button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));
        }));
        await page.locator('#activeEffectsLabel').click();
        await page.locator('#blackout').click();
        await page.waitForFunction(()=>state.blackout&&!blackoutBusy);
        assert.deepEqual(await position(),before);
        assert.equal(await page.evaluate(()=>activePadLayers().length),1);
        await page.locator('#blackout').click();
        await page.waitForFunction(()=>!state.blackout&&!blackoutBusy);
      }
      if (width===1366) {
        for (const delay of [100,500,2000]) {
          await page.evaluate(delay=>{
            const fetchNow=window.testBaseFetch||=window.fetch;
            window.testStudioActions=[];
            window.testStateReads=0;
            window.fetch=async (input,options)=>{
              if(String(input).endsWith('/api/state'))window.testStateReads++;
              if(String(input).endsWith('/api/studio')&&options?.method==='POST'){
                const action=JSON.parse(options.body).action;
                window.testStudioActions.push(action);
                if(action==='launchPad')await new Promise(resolve=>setTimeout(resolve,delay));
              }
              return fetchNow(input,options);
            };
          },delay);
          await page.evaluate(()=>$('padGrid').children[3].click());
          await page.waitForFunction(()=>padPending===3);
          const stopAvailable = await page.locator('#padStop').isEnabled();
          if (!baseline) {
            assert(stopAvailable);
            await page.evaluate(()=>{$('padStop').click();$('padStop').click();});
            await page.waitForFunction(()=>!stopRequested&&!studioBusy&&!activePadLayers().length);
            assert.deepEqual(await page.evaluate(()=>window.testStudioActions),['launchPad','stopOutput']);
            assert.equal(await page.evaluate(()=>window.testStateReads),0,'Accepted Live commands carry their own state');
            assert(await page.evaluate(()=>state.output.every(value=>value===0)));
          } else {
            console.log(JSON.stringify({delay,stopAvailable}));
            await page.waitForFunction(()=>padPending===-1);
            break;
          }
        }
        if(!baseline){
          const contrast = await page.evaluate(()=>{
            const luminance = color => {
              const rgb = color.startsWith('#') ? color.slice(1).match(/../g).map(n=>parseInt(n,16)) : color.match(/[\d.]+/g).slice(0,3).map(Number);
              return rgb.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
                .reduce((sum,n,index)=>sum+n*[.2126,.7152,.0722][index],0);
            };
            const button=$('padGrid').children[0];
            button.classList.add('is-active');
            const values=padPalette.map(([,color])=>{
              button.style.setProperty('--pad-color',color);
              const background=luminance(getComputedStyle(button).backgroundColor);
              const foreground=luminance(getComputedStyle(button.querySelector('.pad-name')).color);
              return (Math.max(background,foreground)+.05)/(Math.min(background,foreground)+.05);
            });
            renderPads();
            return Math.min(...values);
          });
          assert(contrast>=4.5, 'Active pad contrast '+contrast);
          await page.evaluate(()=>{
            window.fetch=(input,options)=>String(input).endsWith('/api/studio')&&options?.method==='POST'
              ?Promise.resolve(new Response(JSON.stringify({message:'Simulated rejection'}),{status:503}))
              :window.testBaseFetch(input,options);
            $('padStop').click();
          });
          await page.waitForFunction(()=>!stopRequested&&$('padSourceNotice').textContent.includes('Stop unconfirmed'));
          // Check before the next simulated heartbeat can bring the demo online.
          assert(await page.evaluate(()=>{
            window.fetch=window.testBaseFetch;seen=0;connection();
            return !online&&$('padStop').disabled;
          }));
          console.log(JSON.stringify({contrast,latencyMs:[100,500,2000],stopRejection:true,offline:true}));
        }
      }
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({width,focused,displacement,transition,empty,nav}));
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());

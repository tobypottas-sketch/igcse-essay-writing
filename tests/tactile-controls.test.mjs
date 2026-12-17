import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
test('custom Essay controls give tactile feedback, and native controls support keyboard',async()=>{
 const html=await readFile(new URL('../essay-app.html',import.meta.url));
 const css=await readFile(new URL('../scripts/essay-suite-refresh.css',import.meta.url),'utf8');
 const server=createServer((req,res)=>{if(req.url==='/'){res.writeHead(200,{'content-type':'text/html'}).end(html);}else res.writeHead(404).end();});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.goto(origin);await page.addStyleTag({content:css});
  // Local static synthetic teacher panel only: no Hub sign-in or production calls.
  await page.evaluate(()=>{switchTab('teacher');});
  const toggle=page.locator('#toggleScaffolds');
  await toggle.waitFor({state:'visible'});
  assert.equal(await toggle.getAttribute('role'),'switch');
  const before=await toggle.getAttribute('aria-checked');
  await toggle.focus();await page.keyboard.press('Space');
  assert.notEqual(await toggle.getAttribute('aria-checked'),before);
  assert.equal(await toggle.evaluate(el=>el.getAttribute('aria-checked')===String(el.classList.contains('on'))),true);
  async function pressed(locator){
   await locator.scrollIntoViewIfNeeded();const b=await locator.boundingBox();assert.ok(b);
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();
   await page.waitForFunction(el=>getComputedStyle(el).transform!=='none',await locator.elementHandle());
   const style=await locator.evaluate(el=>({transform:getComputedStyle(el).transform,filter:getComputedStyle(el).filter}));
   assert.notEqual(style.transform,'none');assert.match(style.filter,/brightness/);await page.mouse.up();
  }
  await pressed(toggle);
  await page.evaluate(()=>{switchTab('drafts');document.querySelector('#saveDraftName').value='Synthetic draft';saveDraft();});
  const draft=page.getByRole('button',{name:'Synthetic draft',exact:true});await draft.waitFor({state:'visible'});await draft.focus();assert.equal(await draft.evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Enter');await pressed(draft);
  await page.evaluate(()=>{switchTab('task');openEssayStudio('practice');});
  const combo=page.locator('.practice-combo__btn');await combo.click();
  const option=page.locator('.practice-combo__list [role=option]').first();await option.waitFor({state:'visible'});await pressed(option);
  await page.emulateMedia({reducedMotion:'reduce'});await combo.click();const b=await option.boundingBox();assert.ok(b);await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();assert.equal(await option.evaluate(el=>getComputedStyle(el).transform),'none');await page.mouse.up();
 }finally{await browser.close();server.close();}
});

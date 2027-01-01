// CHROMIUM_PATH=/path/to/chrome node tests/languages.cjs
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({locale:'fr-FR',viewport:{width:375,height:667},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const html=readFileSync(resolve(__dirname,'..','.private/simulator.html'),'utf8').replace('const nativeEdition=false','const nativeEdition=true').replace('let premium=false','let premium=true');
  const errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html;charset=utf-8'}):r.abort());
  await page.goto('http://localhost/');
  const change=async value=>{
   await page.click('#versionBtn');
   await page.selectOption('#appLanguage',value);
   await page.click('#appSettings summary');
  };
  const locale=()=>page.locator('html').getAttribute('lang');
  const plan=()=>page.evaluate(()=>localStorage.getItem('elec-sim-v2'));
  assert.equal(await locale(),'fr');
  await page.click('.guideStart');
  await page.click('dialog .primary');
  assert.match(await page.innerText('#coach'),/deuxième pièce/);
  const original=await plan();
  await change('en');
  assert.equal(await locale(),'en');
  assert.match(await page.innerText('#coach'),/second room/);
  assert.equal(await plan(),original);
  await page.click('#learnBtn');
  await page.click('.tutorials > summary');
  assert.equal(await page.locator('.topic').count(),27);
  assert.equal(await page.locator('.shot').count(),54);
  await page.fill('.tutorials input','busbar');
  assert.ok(await page.locator('.topic:not([hidden])').count()>0);
  assert.match(await page.innerText('#view'),/NF C 15-100|French standards/);
  await page.reload();
  assert.equal(await locale(),'en');
  await change('auto');
  assert.equal(await locale(),'fr');
  await page.reload();
  assert.equal(await locale(),'fr');
  assert.equal(await plan(),original);
  assert.deepEqual(errors,[]);
  console.log('PASS: browser language, override, automatic mode, guide, search and persistence');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const read=f=>readFileSync(__dirname+'/../'+f,'utf8');
const shell=read('index.html'),app=read('.private/simulator.html');
assert.ok(!shell.includes('function renderPlan('));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({locale:'en-US',viewport:{width:390,height:844},serviceWorkers:'block'});
  page.setDefaultTimeout(7500);
  let paid=false,damaged=false,downloads=0,refresh=0;
  const errors=[];
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
  await page.route('**/*',async r=>{
   const req=r.request(),url=new URL(req.url());
   if(req.isNavigationRequest())return r.fulfill({contentType:'text/html;charset=utf-8',body:shell});
   if(!url.hostname.endsWith('.supabase.co'))return r.abort();
   const send=(json,status=200)=>r.fulfill({status,body:JSON.stringify(json),contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'}});
   if(url.pathname.endsWith('/token')){
    if(url.search.includes('refresh_token'))refresh++;
    return send({access_token:'example-only',refresh_token:'example-refresh',user:{id:'demo',email:'demo@example.org'}});
   }
   if(url.pathname.endsWith('/elec_web_release')){
    assert.equal(req.headers().authorization,'Bearer example-only');
    assert.equal(req.method(),'POST');
    if(!paid)return send({},403);
    if(req.postDataJSON().build==='status')return send('active');
    assert.equal(req.postDataJSON().build,JSON.parse(read('version.json')).version);
    downloads++;return send(damaged?'invalid':app);
   }
   return send({});
  });
  await page.goto('http://localhost/');
  assert.equal(downloads,0);
  await page.fill('#email','demo@example.org');await page.fill('#pw','example-only');
  await page.check('#remember');await page.click('#go');
  await page.getByText('Free mobile account',{exact:true}).waitFor();assert.equal(downloads,0);
  paid=true;damaged=true;await page.click('#go');
  await page.getByText(/could not be verified/).waitFor();
  damaged=false;await page.click('#go');await page.waitForSelector('.guideStart');
  await page.click('.guideStart');await page.click('dialog .primary');
  await page.waitForSelector('#saveBtn:visible');
  await page.reload();await page.waitForSelector('.guideStart');
  assert.equal(refresh,1);
  paid=false;await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await page.waitForSelector('#email:visible');
  assert.equal(await page.locator('.guideStart').count(),0);
  assert.ok(await page.evaluate(()=>!!localStorage.getItem('elec-sim-v2')));
  assert.deepEqual(errors,[]);console.log('PASS guest, free, integrity, Premium, reload, revoked, local data');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

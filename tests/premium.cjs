const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const checkLimits=()=>{
     function blocked(fn){fn();const dlg=document.querySelector('dialog[open]');if(!dlg)throw Error('Missing Premium notice '+fn);dlg.remove()}
     act('startPlan','studio');
     blocked(()=>act('lvAdd'));blocked(()=>addRect({x:840,y:0,w:300,h:300}));
     blocked(()=>splitRoom(data.rooms[0].id,'v',200));
     blocked(()=>act('swk','vr'));blocked(()=>act('pAdd','tele'));
     blocked(()=>act('importPlan'));blocked(()=>act('shareLib'));
     act('mode','stat');if(!document.querySelector('[data-act=detailsPremium]'))throw Error('No summary gate');
     openSave();saveToLib(false);blocked(()=>saveToLib(true));closeSheet();
     let n=0;try{window.elecBackup.exportData()}catch{n++}
     try{window.elecBackup.restore({format:'elec-library',version:1,plans:[]})}catch{n++}
     return [data.rooms.length,libLoad().filter(p=>!p.auto).length,n];
    };
const html=require('node:fs').readFileSync(__dirname+'/../.private/simulator.html','utf8');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(const native of [false,true]){
   let paid=false,requests=0;
   const page=await browser.newPage({locale:'en-US',viewport:{width:375,height:720},serviceWorkers:'block'});
   const errors=[];
   page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)});
   page.setDefaultTimeout(6000);
   await page.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(r.request().isNavigationRequest())return r.fulfill({contentType:'text/html;charset=utf-8',body:native?html.replace('const nativeEdition=false','const nativeEdition=true').replace('window.elecBackup={',()=> 'window.checkLimits='+checkLimits.toString()+';window.elecBackup={'):html});
    if(!url.hostname.endsWith('.supabase.co'))return r.abort();
    const send=json=>r.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
    if(url.pathname.endsWith('/elec_libraries'))requests++;
    if(url.pathname.endsWith('/elec_premium'))return send(paid?[{granted_at:'2026-01-01'}]:[]);
    return send({access_token:'sample',refresh_token:'sample',user:{id:'demo',email:'demo@example.org'}});
   });
   await page.goto('http://localhost/');
   const click=name=>page.getByRole('button',{name,exact:true}).click();
   if(native){
    await page.click('.guideStart');await page.click('dialog .primary');
    const result=await page.evaluate(()=>window.checkLimits());
    assert.deepEqual(result,[2,1,2]);
    await page.click('#versionBtn');await click('Account and backup');
   }else{
    assert.equal(await page.locator('.guideStart').count(),0);
    await click('Open my account');
   }
   await page.fill('dialog input[type=email]','demo@example.org');
   await page.fill('dialog input[type=password]','example-only');
   await page.check('#staySignedIn');await click('Sign in');await page.getByText(/Free mobile plan/).waitFor();
   assert.equal(await page.getByRole('button',{name:'Turn on sync'}).count(),0);
   assert.equal(requests,0);
   if(!native)assert.ok(await page.locator('#premiumWeb').isVisible());
   paid=true;await click('Check Premium status');await page.getByText('Lifetime Premium active').waitFor();
   assert.ok(await page.getByRole('button',{name:'Turn on sync'}).isVisible());
   if(!native)assert.ok(await page.locator('.guideStart').count());
   else assert.ok(await page.evaluate(()=>window.elecBackup.exportData().plans.length));
   await page.reload();
   await page.waitForFunction(()=>!document.querySelector('#premiumWeb')&&document.querySelector('#view button'));
   if(!native){
    paid=false;await page.evaluate(()=>window.dispatchEvent(new Event('online')));
    await page.locator('#premiumWeb').waitFor();
    await click('Open my account');
   }else{
    await page.click('#versionBtn');await click('Account and backup');
   }
   await click('Sign out');
   if(!native)await page.locator('#premiumWeb').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS',native?'native free limits and upgrade':'web sign-in gate, upgrade and sign-out');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

// CHROMIUM_PATH=/path/to/chrome node tests/languages.cjs
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({locale:'en-US',viewport:{width:375,height:667},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const html=readFileSync(resolve(__dirname,'..','.private/simulator.html'),'utf8').replace('const nativeEdition=false','const nativeEdition=true');
  const errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  let deletes=0,updates=0,reset=false,allow=false;
  await page.route('**/*',async r=>{
    const req=r.request(),url=new URL(req.url());
    if(req.isNavigationRequest())return r.fulfill({body:html,contentType:'text/html;charset=utf-8'});
    if(!url.hostname.endsWith('.supabase.co'))return r.abort();
    const send=json=>r.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
    if(url.pathname.endsWith('/recover')){reset=true;return send({})}
    if(url.pathname.endsWith('/user')){
      if(req.method()==='PUT'){updates++;assert.equal(req.postDataJSON().password,'changed-sample')}
      return send({id:'demo',email:'demo@example.org',created_at:'2026-01-10'});
    }
    if(url.pathname.endsWith('/logout'))return send({});
    if(url.pathname.endsWith('/delete-account')){
      deletes++;
      if(req.postDataJSON().password==='wrong')return r.fulfill({status:403,json:{},headers:{'Access-Control-Allow-Origin':'*'}});
      return send({deleted:true});
    }
    if(url.pathname.endsWith('/elec_premium'))return send([{granted_at:'2026-01-10'}]);
    if(url.pathname.endsWith('/token'))return send({access_token:'demo-token',user:{id:'demo',email:'demo@example.org'}});
    assert.equal(req.headers().authorization,'Bearer demo-token');
    if(url.pathname.endsWith('/logout'))return send({});
    if(req.method()==='POST')row={...req.postDataJSON(),revision:'one',saved_at:new Date().toISOString()};
    if(req.method()==='PATCH'&&conflict)return send([]);
    return send(row?[row]:[]);
  });
  page.setDefaultTimeout(9000);
  page.on('dialog',d=>allow?d.accept():d.dismiss());
  await page.goto('http://localhost/');
  await page.click('.guideStart');await page.click('dialog .primary');
  await page.click('#versionBtn');
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  await click('Account and backup');
  await page.fill('dialog input[type=email]','demo@example.org');
  const pw=()=>page.fill('dialog input[type=password]','example-only');
  await click('Forgot password?');await click('Send reset link');await page.getByText(/If this account exists/).waitFor();assert.ok(reset);
  const login=async()=>{
    await page.fill('dialog input[type=email]','demo@example.org');await pw();await click('Sign in');
    await page.getByText(/Lifetime Premium active/).waitFor();
  };
  const change=async()=>{
    await page.getByLabel('New password',{exact:true}).fill('changed-sample');
    await page.getByLabel('Confirm password',{exact:true}).fill('changed-sample');
    await click('Save password');await page.getByText(/Password updated/).waitFor();
  };
  await login();await click('Change password');await pw();await change();
  await login();await click('Delete my account');await pw();await click('Delete permanently');
  assert.equal(deletes,0);allow=true;
  await page.fill('dialog input[type=password]','wrong');await click('Delete permanently');
  await page.getByText(/Check your current password/).waitFor();
  await pw();await click('Delete permanently');await page.getByText(/Account deleted/).waitFor();
  assert.equal(deletes,2);
  await page.goto('http://localhost/?verify#access_token=sample-key&type=recovery');
  await change();assert.equal(updates,2);
  assert.ok(!page.url().includes('sample-key'));
  assert.ok(!await page.evaluate(()=>JSON.stringify(localStorage).includes('sample-key')));
  assert.deepEqual(errors,[]);console.log('PASS profile, password change, recovery and deletion with mocked accounts');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

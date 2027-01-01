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
  let row, conflict=false;
  await page.route('**/*',async r=>{
    const req=r.request(),url=new URL(req.url());
    if(req.isNavigationRequest())return r.fulfill({body:html,contentType:'text/html;charset=utf-8'});
    if(!url.hostname.endsWith('.supabase.co'))return r.abort();
    const send=json=>r.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
    if(url.pathname.endsWith('/signup'))return send({});
    if(url.pathname.endsWith('/token'))return send({access_token:'demo-token',user:{id:'demo',email:'demo@example.org'}});
    assert.equal(req.headers().authorization,'Bearer demo-token');
    if(url.pathname.endsWith('/elec_premium'))return send([{granted_at:'2026-01-01'}]);
    if(url.pathname.endsWith('/logout'))return send({});
    if(req.method()==='POST')row={...req.postDataJSON(),revision:'one',saved_at:new Date().toISOString()};
    if(req.method()==='PATCH'&&conflict)return send([]);
    return send(row?[row]:[]);
  });
  page.setDefaultTimeout(9000);
  page.on('dialog',d=>d.accept());
  await page.goto('http://localhost/');
  await page.click('.guideStart');await page.click('dialog .primary');
  await page.click('#versionBtn');
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  await click('Account and backup');
  await page.fill('dialog input[type=email]','demo@example.org');
  const pw=()=>page.fill('dialog input[type=password]','example-only');
  await pw();await click('Create account');await page.getByText(/Check your email to confirm/).waitFor();
  await pw();await click('Sign in');await click('Back up online');
  await page.getByText('Backup saved.').waitFor();
  assert.ok(JSON.parse(row.payload).plans.length);
  conflict=true;await click('Back up online');await page.getByText(/Backup changed/).waitFor();
  await click('Import from cloud');await page.getByText(/plan\(s\) added/).waitFor();
  await click('Sign out');await page.getByText('Create account',{exact:true}).waitFor();
  assert.ok(!await page.evaluate(()=>JSON.stringify(localStorage).includes('demo-token')));
  assert.deepEqual(errors,[]);console.log('PASS mocked account and library flows');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

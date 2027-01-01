// CHROMIUM_PATH=/path/to/chrome node tests/sync.cjs
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  let row,seq=0,refresh=0,stale=false;
  const errors=[];
  const html=readFileSync(resolve(__dirname,'..','.private/simulator.html'),'utf8').replace('const nativeEdition=false','const nativeEdition=true');
  const plans=()=>JSON.parse(row.payload).plans;
  async function device(){
   const p=await browser.newPage({locale:'en-US',viewport:{width:375,height:720},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   p.setDefaultTimeout(16000);
   p.on('pageerror',e=>errors.push(String(e)));
   p.on('dialog',d=>d.accept());
   await p.route('**/*',async r=>{
    const req=r.request(),url=new URL(req.url());
    if(req.isNavigationRequest())return r.fulfill({body:html,contentType:'text/html;charset=utf-8'});
    if(!url.hostname.endsWith('.supabase.co'))return r.abort();
    const send=json=>r.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
    if(url.pathname.endsWith('/token')){
     if(url.search.includes('refresh_token')){assert.ok(req.postDataJSON().refresh_token);refresh++}
     return send({access_token:'demo-token',refresh_token:'demo-refresh-'+refresh,user:{id:'demo',email:'demo@example.org'}});
    }
    assert.equal(req.headers().authorization,'Bearer demo-token');
    if(url.pathname.endsWith('/elec_premium'))return send([{granted_at:'2026-01-01'}]);
    if(url.pathname.endsWith('/logout'))return send({});
    if(req.method()==='PATCH'){
      if(stale){stale=false;row.revision=String(++seq);return send([])}
      if(url.searchParams.get('revision')!=='eq.'+row.revision)return send([]);
    }
    if(req.method()!=='GET')row={...req.postDataJSON(),revision:String(++seq),saved_at:new Date().toISOString()};
    return send(row?[row]:[]);
   });
   await p.goto('http://localhost/');return p;
  }
  const done=p=>p.waitForFunction(()=>document.querySelector('#syncBadge')?.title.startsWith('Synced'));
  async function enable(p){
   await p.click('#versionBtn');await p.getByText('Account and backup',{exact:true}).click();
   await p.fill('dialog input[type=email]','demo@example.org');
   await p.fill('dialog input[type=password]','example-only');
   await p.check('#staySignedIn');await p.getByText('Sign in',{exact:true}).click();
   await p.getByText('Turn on sync',{exact:true}).click();
   await done(p);await p.click('dialog .exit');
  }
  const edit=(p,name)=>p.evaluate(name=>{
   const lib=JSON.parse(localStorage.getItem('elec-sim-lib')||'[]');
   if(!lib.length)lib.push({id:'lib1',d:JSON.parse(localStorage.getItem('elec-sim-v2'))});
   lib[0].name=lib[0].d.name=name;lib[0].t=Date.now();
   localStorage.setItem('elec-sim-lib',JSON.stringify(lib));window.dispatchEvent(new Event('elec-change'));
  },name);
  const a=await device();
  await a.click('.guideStart');await a.click('dialog .primary');await edit(a,'Initial');
  await enable(a);assert.ok(plans().some(p=>p.name==='Initial'));
  const initial=seq;await a.reload();await done(a);assert.ok(refresh);assert.equal(seq,initial);
  const b=await device();await enable(b);
  assert.ok(await b.evaluate(()=>localStorage.getItem('elec-sim-lib').includes('Initial')));
  await a.context().setOffline(true);await edit(a,'Offline');
  await edit(b,'Other');stale=true;await done(b);assert.ok(plans().some(p=>p.name==='Other'));
  await a.context().setOffline(false);
  await a.waitForFunction(()=>document.querySelector('#syncBadge').title.includes('Both versions'));
  assert.ok(plans().some(p=>p.name==='Offline')&&plans().some(p=>p.name.startsWith('Other')));
  await a.click('#syncBadge');await a.getByText('Sign out',{exact:true}).click();
  await a.getByText('Sign in',{exact:true}).waitFor();
  assert.ok(!await a.evaluate(()=>localStorage.getItem('elec-auth-v1')));
  const last=seq;await a.reload();await edit(a,'Local only');await a.waitForTimeout(2000);
  assert.equal(last,seq);assert.ok(!plans().some(p=>p.name==='Local only'));
  assert.deepEqual(errors,[]);console.log('PASS two devices, refresh, offline, stale revision, conflict and sign-out');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

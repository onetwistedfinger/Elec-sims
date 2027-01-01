// CHROMIUM_PATH=/path/to/chrome node tests/release.cjs
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const read=name=>readFileSync(resolve(__dirname,'..',name),'utf8');

async function controls(){
  act('startPlan','blank');
  const switches=['s1','s2'].map((id,i)=>({id,r:'r1',s:'left',x:60+100*i,h:110,t:'interrupteur',k:'bp'}));
  data.placed.push(...switches);
  save();
  const valid=plain();
  const invalid=plain();
  invalid.levels[0].rooms=[null];
  const backup={format:'elec-library',version:1,plans:[{d:valid},{d:invalid}]};
  const before=localStorage.getItem(LIB);
  let rejected=false;
  try{window.elecBackup.restore(backup)}catch{rejected=true}
  if(!rejected||localStorage.getItem(LIB)!==before)throw Error('Partial import');
  testPress('s1');testPress('s2');
  await new Promise(resolve=>setTimeout(resolve,400));
  if(ui.pr.s1||ui.pr.s2)throw Error('Stuck button');
  testPress('s1');
  ui.on.s1=true;ui.tele.x=true;ui.tsw='s1';
  libSave([{id:'copy',name:'Copy',d:valid}]);
  openFromLib('copy');
  if(ui.on.s1||ui.tele.x||ui.tsw||buttonReleases.size||ui.pr.s1)throw Error('State leaked');
  localStorage.setItem(KEY,JSON.stringify(invalid));
  localStorage.setItem(LIB,JSON.stringify([{id:'copy',name:'Copy',d:valid},{id:'bad',name:'Broken',d:invalid}]));
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const html=read('.private/simulator.html').replace('let premium=false','let premium=true').replace('window.elecBackup={',()=> 'window.controls='+controls.toString()+';window.elecBackup={');
  await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html;charset=utf-8'}):r.abort());
  await page.goto('http://localhost/');
  await page.evaluate(()=>window.controls());
  await page.reload();
  const snap=await page.evaluate(()=>window.elecBackup.exportData());
  assert.equal(snap.unreadable.entries.length,1);
  assert.ok(snap.unreadable.raw['elec-sim-v2']);
  assert.ok(snap.plans.some(p=>p.name==='Copy'));
  assert.equal(await page.locator('[data-act=cont]').count(),1);
  await page.evaluate(()=>{localStorage.setItem('elec-sim-recovery','{')});
  await page.reload();
  assert.equal(await page.locator('[data-act=cont]').count(),0);
  assert.ok(await page.locator('#storageNotice').isVisible());
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await page.click('.guideStart');await page.click('dialog .primary');
  assert.ok((await page.locator('#planSvg').boundingBox()).height>155);
  assert.deepEqual(errors,[]);
  console.log('PASS: mixed backup, recovery, isolated entries, push buttons, project changes and landscape');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

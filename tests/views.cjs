// CHROMIUM_PATH=/path/to/chrome node tests/views.cjs [rooms]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function fixture(n){
 const d=buildPlan('blank');
 d.rooms=Array.from({length:n},(_,i)=>({id:'r'+(i+1),n:'Chambre '+i,x:i%4*380,y:Math.floor(i/4)*320,w:380,h:320}));
 adopt(d);histReset();resetSel();Object.assign(ui,{screen:'plan',mode:'test',tp:{},on:{},v3:false});
 const id=t=>t+data.nextId++;
 function link(a,t,b,u,color){
  const g=id('g'),spec={...defaultSpec(),fils:[{c:color,s:'1,5'}]};
  data.conduits.push({id:g,a,b,name:g,diam:16,color:0,spec,desc:specSummary(spec)});
  data.conns[cKey(a,g,0)]=t;data.conns[cKey(b,g,0)]=u;
 }
 data.rooms.forEach(r=>{
  const put=(t,s,x)=>{const a=id('s');data.placed.push({id:a,t,r:r.id,s,x,h:110,k:t==='interrupteur'?'sa':undefined});return a};
  const a=put('tableau','left',155),row=pnl(a).rows[0];row.dp=row.on=row.comb[0]=true;row.slots[0]={id:'1',a:10,on:true};
  for(let j=0;j<3;j++){
   const sw=put('interrupteur','top',65+120*j),l=id('p');data.points.push({id:l,t:'dcl',x:r.x+65+120*j,y:r.y+160});
   link(a,'B1L',sw,'E1','rouge');link(a,'B1N',l,'N1','bleu');link(sw,'R1',l,'L1','orange');ui.on[sw]=true;ui.tp[sw]='on';
  }
 });
 save();render();
 window.step3=(v)=>{
  const t=performance.now();act('cv',v);view.offsetWidth;
  const ms=Math.round(performance.now()-t);
  if(!window.firstScene&&T3)window.firstScene=T3.scene;
  return {ms,active:!!T3,reused:T3?.scene===window.firstScene,lamps:T3?.scene.children.reduce((sum,x)=>sum+(x.isPointLight?x.userData.count:0),0)};
 };
 window.edit3=()=>{act('testFace',data.placed[1].id)};
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'iPhone Mobile',serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(/shader error|WebGL.*INVALID|context lost/i.test(m.text()))errors.push(m.text().slice(0,200))});
  const html=fs.readFileSync(path.join(root,'.private/simulator.html'),'utf8').replace('const nativeEdition=false','const nativeEdition=true').replace('let premium=false','let premium=true').replace('window.elecBackup={',()=> 'window.fixture='+fixture.toString()+';window.elecBackup={');
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html;charset=utf-8'}):r.request().url().endsWith('three.min.js')?r.fulfill({path:path.join(root,'vendor/three.min.js')}):r.abort());
  await p.goto('http://localhost/');
  const n=Number(process.argv[2]||1);
  await p.evaluate(n=>window.fixture(n),n);
  const step=async v=>{const r=await p.evaluate(v=>window.step3(v),v);console.log(v,r);assert.equal(r.active,v==='3d');return r};
  assert.equal((await step('3d')).lamps,n*3);
  assert.deepEqual(errors,[]);
  await p.waitForTimeout(600);
  const pixels=()=>p.evaluate(()=>document.querySelector('#v3d canvas').toDataURL());
  const first=await pixels();
  assert.ok(first.length>5000);
  for(let i=0;i<3;i++){
   await step('2d');
   assert.equal((await step('3d')).reused,true);
  }
  assert.ok(first===await pixels(),'3D pixels changed after switching views');
  await step('2d');
  await p.evaluate(()=>window.edit3());
  const changed=await step('3d');
  assert.equal(changed.reused,false);assert.equal(changed.lamps,n*3-1);
  assert.ok(first!==await pixels(),'Switch did not change lighting');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

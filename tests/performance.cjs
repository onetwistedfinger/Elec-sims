// Exécuter avec Node et Playwright (Chromium). Aucun accès réseau ni plan personnel.
// node tests/performance.cjs [révision de référence] [nombre de mesures]
// CHROMIUM_PATH peut désigner un navigateur déjà installé.
const {chromium}=require('playwright');
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');

const root=resolve(__dirname,'..');
const base=process.argv[2]||'8887dfadc83596086d6e85e950fe2544a6143703';
const runs=Number(process.argv[3]||16);
assert(Number.isInteger(runs)&&runs>0);
const before=execFileSync('git',['show',base+':index.html'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024});
const after=readFileSync(resolve(root,'.private/simulator.html'),'utf8');

// Injecté uniquement en mémoire dans la copie de test.
function scenario(){
  const d=buildPlan('appart');
  const id=prefix=>prefix+d.nextId++;
  function place(t,r,s,x,h,k){
    const p={id:id('s'),t,r:r.id,s,x,h,k};
    d.placed.push(p);
    return p;
  }
  function link(a,b){
    const spec=defaultSpec();
    if(b.t==='prise'){
      spec.diam=20;
      spec.fils.forEach(f=>f.s='2,5');
    }
    const index=d.conduits.length;
    d.conduits.push({id:id('g'),a:a.id,b:b.id,spec,diam:spec.diam,desc:specSummary(spec),
      color:index%4,name:'G'+(index+1),via:null});
  }
  const main=place('tableau',d.rooms[0],'left',260,140);
  d.rooms.forEach((r,i)=>{
    const box=place('bd',r,'left',i?135:215,210);
    const sw=place('interrupteur',r,'right',i?120:183,110,['sa','da','voy'][i]);
    if(i===1)sw.leds=1;
    const lamp={id:id('p'),t:'dcl',x:r.x+r.w/2,y:r.y+r.h/2};
    d.points.push(lamp);
    link(main,box);link(box,sw);link(sw,lamp);
    let last=main;
    for(const [side,x] of [['top',40],['top',r.w-40],['right',r.h-35],['bottom',r.w-45],['left',45]]){
      const p=place('prise',r,side,x,30,x===40?'dbl':undefined);
      link(last,p);last=p;
    }
  });
  adopt(d);histReset();histPush();resetSel();
  Object.assign(ui,{screen:'plan',mode:'cond',selRoom:d.rooms[0].id,v3:false,clock:false,cw:false});
  autoMemo={}; // Le premier tracé automatique repart sans résultat mémorisé.
  render();
  const layout=()=>view.getBoundingClientRect().width;
  layout();
  const start=performance.now();
  act('selC',data.conduits[0].id);
  const handle=view.querySelector('[data-via]'),rect=handle.getBoundingClientRect();
  const pointer=(target,type,i)=>target.dispatchEvent(new PointerEvent(type,{
    bubbles:true,cancelable:true,pointerType:'touch',pointerId:1,button:0,
    clientX:rect.left+rect.width/2+6*i,clientY:rect.top+rect.height/2+3*i
  }));
  const selected=performance.now();
  pointer(handle,'pointerdown',0);
  // Exécuter les cinq mises à jour sans inclure l'attente de l'écran entre les images.
  for(let i=1;i<=5;i++){
    pointer(window,'pointermove',i);
    const redraw=rafFn;
    flush();
    redraw();
    layout();
  }
  const moved=performance.now();
  pointer(window,'pointerup',5);
  layout();
  const edited=performance.now();
  if(!data.conduits[0].via)throw Error('Déplacement manquant');
  act('autoAll');
  layout();
  const end=performance.now();
  if(data.conduits.length!==24||data.conduits.some(c=>!c.auto))throw Error('Tracé Auto incomplet');
  return {
    ms:{selection:selected-start,deplacement:moved-selected,validation:edited-moved,auto:end-edited,total:end-start},
    svg:view.querySelector('#planSvg').outerHTML
  };
}

function median(values){
  const a=values.slice().sort((x,y)=>x-y);
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  try{
    const pages=[],results=[[],[]],errors=[];
    for(const html of [before,after]){
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      page.on('pageerror',e=>errors.push(String(e)));
      const source=html.replace("let premium=false","let premium=true").replace('window.elecBackup={',()=> 'window.runBench='+scenario.toString()+';\nwindow.elecBackup={');
      await page.route('**/*',r=>r.request().isNavigationRequest()
        ?r.fulfill({contentType:'text/html; charset=utf-8',body:source}):r.abort());
      await page.goto('http://localhost/');
      await page.waitForFunction(()=>typeof window.runBench==='function');
      pages.push(page);
    }
    for(let i=-2;i<runs;i++){
      const svg=[];
      for(const j of i%2?[1,0]:[0,1]){
        await pages[j].bringToFront();
        const trial=await pages[j].evaluate(()=>window.runBench());
        svg[j]=trial.svg;
        if(i>=0)results[j].push(trial.ms);
      }
      assert(svg[0]===svg[1],'Le tracé final diffère de la version de référence');
    }
    assert.deepEqual(errors,[]);
    const rows={};
    for(const key of Object.keys(results[0][0])){
      const [a,b]=results.map(r=>median(r.map(v=>v[key])));
      rows[key]={avant_ms:a.toFixed(2),apres_ms:b.toFixed(2),gain_pct:(100*(1-b/a)).toFixed(1)};
    }
    console.log('Chromium',browser.version(),runs,'essais par version, médianes par étape et pour le scénario complet');
    console.table(rows);
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});

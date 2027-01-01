import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { dirname, join, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const www = resolve(dirname(dirname(fileURLToPath(import.meta.url))), 'www');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.webp':'image/webp', '.json':'application/json' };
const server = createServer(async (req,res) => {
  try {
    const path = resolve(www, '.' + (new URL(req.url,'http://localhost').pathname === '/' ? '/index.html' : new URL(req.url,'http://localhost').pathname));
    if (!path.startsWith(www + sep)) { res.writeHead(403); res.end(); return; }
    res.setHeader('content-type', mime[extname(path)] || 'application/octet-stream');
    res.end(await readFile(path));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH||undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ locale:"fr-FR", viewport: {width:390,height:844}, isMobile:true, hasTouch:true, acceptDownloads:true });
  const errors = [], remote = [];
  page.on('pageerror', e => errors.push(String(e)));
  const base = 'http://127.0.0.1:' + server.address().port;
  await page.route('**/*', route => {
    if (route.request().url().startsWith(base) || route.request().url().startsWith('data:') || route.request().url().startsWith('blob:')) return route.continue();
    remote.push(route.request().url()); return route.abort();
  });
  await page.goto(base);
  await page.waitForFunction(()=>window.elecBackup && window.elecNative && document.querySelector('#versionBtn') && window.THREE);
  assert.equal(await page.evaluate(()=>window.THREE.REVISION),'128');
  assert.ok((await page.locator('#view').innerText()).trim().length>0);
  const screenshots = join(dirname(www),'release-output','screenshots');
  await mkdir(screenshots,{recursive:true});
  await page.screenshot({path:join(screenshots,'01-home-browser-preview.png')});
  await page.locator('summary').filter({hasText:'Plans d’exemple'}).click();
  await page.locator('[data-act="startPlan"][data-arg="appart"]:visible').first().click();
  await page.locator('dialog[aria-label="Elec Sims Premium"] .exit').click();
  await page.locator('[data-act="startPlan"][data-arg="studio"]:visible').first().click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('elec-sim-v2')||'{}').rooms?.length>0);
  await page.screenshot({path:join(screenshots,'02-plan-browser-preview.png')});
  const threeToggle = page.locator('[data-act="v3"][data-arg="3d"]:visible').first();
  if (await threeToggle.count()) {
    await threeToggle.click();
    await page.waitForFunction(()=>document.querySelector('#v3d canvas') !== null, undefined, {timeout:15000});
    await page.screenshot({path:join(screenshots,'03-3d-browser-preview.png')});
    await page.locator('[data-act="v3"][data-arg="2d"]:visible').first().click();
  }
  await page.reload();
  await page.waitForFunction(()=>window.elecBackup && document.querySelector('#versionBtn'));
  assert.ok(JSON.parse(await page.evaluate(()=>localStorage.getItem('elec-sim-v2'))).rooms.length>0);
  await page.locator('#versionBtn').click();
  await page.selectOption('#appLanguage','en');
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert.equal(await page.getByText('Export library',{exact:true}).count(),1);
  await page.selectOption('#appLanguage','fr');
  await page.getByRole('button',{name:'Exporter la bibliothèque'}).click();
  await page.locator('dialog[aria-label="Elec Sims Premium"]').waitFor();
  assert.ok(await page.evaluate(()=>{try{window.elecBackup.exportData();return false}catch{return true}}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(remote,[]);
  console.log('Offline web bundle: app boot, local Three.js r128, Premium limits and no remote requests passed');
} finally { await browser.close(); await new Promise(ok=>server.close(ok)); }

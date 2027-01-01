import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';
import { transform } from './transform.mjs';
const mobile = dirname(dirname(fileURLToPath(import.meta.url))), root = dirname(mobile);
const original = await readFile(join(root,'index.html'),'utf8');
const { html, app } = transform(original);
const version = JSON.parse(await readFile(join(root,'version.json'),'utf8')).version;
const settings = (await readFile(join(mobile,'src/native-settings.js'),'utf8')).replace('__ELEC_VERSION__', version);
new Script(app);
assert.ok(app.includes('const nativeEdition=true;'));
new Script(settings);
assert.ok(html.includes('src="./three.min.js"'));
assert.ok(!html.includes('cdnjs.cloudflare.com'));
assert.ok(html.includes('src="./native-bridge.js"'));
assert.ok(!html.includes('serviceWorker.register') && !app.includes('serviceWorker.register'));
assert.ok(app.includes('window.elecBackup='));
assert.ok(app.includes('window.elecNative.shareBlob'));
assert.ok(app.includes('window.elecNative.copy'));
if (process.argv[2]) {
  const out = process.argv[2]; await mkdir(out,{recursive:true});
  await writeFile(join(out,'index.html'),html);
  await writeFile(join(out,'app.js'),app);
  await writeFile(join(out,'native-settings.js'),settings);
}
console.log('Verified source transformation and JS syntax against production HTML v'+version);

const offer = JSON.parse(await readFile(join(mobile,'store/premium.json'),'utf8'));
assert.equal(offer.appleType,'nonConsumable');
assert.equal(offer.googleType,'nonConsumable');
assert.deepEqual(offer.referencePrice,{country:'FR',currency:'EUR',minorUnits:1499});
assert.deepEqual(offer.access,['mobile','web']);
for (const lang of ['fr','en']) {
  const copy = offer.localizations[lang];
  assert.ok(copy.name.length <= 30 && copy.description.length <= 45 && copy.restore);
}

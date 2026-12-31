import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
const mobile = dirname(dirname(fileURLToPath(import.meta.url))), out = join(mobile, 'www');
const html = await readFile(join(out, 'index.html'), 'utf8'), app = await readFile(join(out, 'app.js'), 'utf8'), settings = await readFile(join(out,'native-settings.js'),'utf8');
const version = JSON.parse(await readFile(join(out,'version.json'),'utf8')).version;
assert.ok(html.includes('src="./three.min.js"'));
assert.ok(html.includes('src="./native-bridge.js"'));
assert.ok(!html.includes('cdnjs.cloudflare.com'));
assert.ok(!html.includes('serviceWorker.register'));
assert.ok(!settings.includes('__ELEC_VERSION__'));
assert.ok(settings.includes(version));
assert.ok(app.includes('window.elecBackup='));
assert.ok(app.includes('window.elecNative.shareBlob'));
assert.ok(app.includes('window.elecNative.copy'));
for (const f of ['three.min.js','THREE-LICENSE.txt','icon-512.png','native-bridge.js']) assert.ok((await stat(join(out,f))).size > 0);
for (const f of ['app.js','native-settings.js','native-bridge.js']) {
  const check = spawnSync(process.execPath,['--check',join(out,f)],{stdio:'inherit'});
  assert.equal(check.status,0, f + ' has syntax errors');
}
console.log('Native web asset checks passed');

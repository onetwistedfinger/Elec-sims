import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
const mobile = dirname(dirname(fileURLToPath(import.meta.url))), root = dirname(mobile);
const platform = process.argv[2];
if (!['ios','android'].includes(platform)) throw new Error('Specify ios or android');
if (platform === 'ios' && process.platform !== 'darwin') throw new Error('iOS generation and compilation require macOS/Xcode; use the CI workflow.');
const version = JSON.parse(readFileSync(join(root,'version.json'),'utf8')).version;
const parts = version.split('.').map(Number);
if (parts.length !== 3 || parts.some(p => !Number.isInteger(p) || p < 0 || p > 999)) throw new Error('Version must have three components from 0 to 999');
const code = parts[0] * 1000000 + parts[1] * 1000 + parts[2];
const buildNumber = Number(process.env.ELEC_BUILD_NUMBER || code);
if (!Number.isSafeInteger(buildNumber) || buildNumber < 1 || buildNumber > 2100000000) throw new Error('Invalid build number');
function npx(args) {
  execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['--no-install', ...args], { cwd: mobile, stdio: 'inherit', shell: process.platform === 'win32' });
}
if (!existsSync(join(mobile, platform))) npx(['cap','add',platform,...(platform === 'ios' ? ['--packagemanager','SPM'] : [])]);
npx(['cap','sync',platform]);
npx(['capacitor-assets','generate','--'+platform,'--iconBackgroundColor','#F4F1EA','--splashBackgroundColor','#F4F1EA']);
if (platform === 'android') {
  const file = join(mobile, 'android/app/build.gradle');
  let gradle = readFileSync(file, 'utf8');
  if (!/\bversionCode\s*(?:=\s*)?\d+/.test(gradle) || !/\bversionName\s*(?:=\s*)?["'][^"']+["']/.test(gradle)) throw new Error('Android version fields not found');
  gradle = gradle.replace(/\bversionCode\s*(?:=\s*)?\d+/, 'versionCode = ' + buildNumber).replace(/\bversionName\s*(?:=\s*)?["'][^"']+["']/, 'versionName = "' + version + '"');
  writeFileSync(file, gradle);
  const vars = readFileSync(join(mobile,'android/variables.gradle'),'utf8');
  const target = Number(vars.match(/targetSdkVersion\s*=\s*(\d+)/)?.[1]);
  if (target < 36 || !target) throw new Error('Android target API must be at least 36');
} else {
  const iosApp = join(mobile, 'ios/App/App');
  copyFileSync(join(mobile,'src/PrivacyInfo.xcprivacy'),join(iosApp,'PrivacyInfo.xcprivacy'));
  execFileSync('ruby',[join(mobile,'scripts/configure-ios.rb'), join(mobile,'ios/App/App.xcodeproj'), version, String(buildNumber)],{cwd:mobile,stdio:'inherit'});
}
console.log(platform + ' generated: ' + version + ' (' + buildNumber + ')');

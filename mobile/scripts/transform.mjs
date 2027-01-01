export function transform(html) {
function once(source, old, updated) {
  if (source.split(old).length !== 2) throw Error('Expected exactly one build marker: ' + old.slice(0, 150));
  return source.replace(old, () => updated);
}
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 2 || !scripts[0][1].includes('window.elecBackup=') || !scripts[1][1].includes('navigator.serviceWorker')) throw Error('Web source changed: review native transformation');
let app = scripts[0][1];
app = once(app, 'const nativeEdition=false;', 'const nativeEdition=true;');
app = once(app, 'await navigator.clipboard.writeText(ta.value)', 'await window.elecNative.copy(ta.value)');
app = once(app, "const link=document.createElement('a');\n          link.href=URL.createObjectURL(blob);link.download='Elec-Sims-3D.png';\n          link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);", "window.elecNative.shareBlob(blob,'Elec-Sims-3D.png').catch(e=>alert('Export impossible : '+e.message));");
html = once(html, scripts[1][0], '');
html = once(html, scripts[0][0], '<script src="./native-bridge.js" defer></script>');
html = once(html, './vendor/three.min.js', './three.min.js');
html = once(html, '<link rel="manifest" href="manifest.webmanifest">', '');
app = once(app, 'await navigator.clipboard.writeText(report)', 'await window.elecNative.copy(report)');
return { html, app };
}

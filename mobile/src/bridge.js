import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { Clipboard } from '@capacitor/clipboard';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const native = Capacitor.isNativePlatform();
const projectKeys = ['elec-sim-v2', 'elec-sim-lib', 'elec-sim-recovery', 'elec-sim-ts'];
const mirrorFile = 'elec-local-plans-v1.json';
let pending = Promise.resolve(), timeout, last = '';
const snapshot = () => Object.fromEntries(projectKeys.map(key => [key, localStorage.getItem(key)]));

async function restoreMirror() {
  if (!native) return;
  try {
    const { data } = await Filesystem.readFile({ path: mirrorFile, directory: Directory.LibraryNoCloud, encoding: Encoding.UTF8 });
    const parsed = JSON.parse(data);
    if (!parsed || parsed.format !== 1 || !parsed.values || typeof parsed.values !== 'object') return;
    // Recover missing storage only. Never replace current data from a stale mirror.
    if (!projectKeys.some(key => localStorage.getItem(key) !== null)) {
      for (const key of projectKeys) {
        if (typeof parsed.values[key] === 'string') localStorage.setItem(key, parsed.values[key]);
      }
    }
  } catch { /* No mirror on first launch, or unavailable storage. */ }
}

function flushMirror() {
  if (!native) return Promise.resolve();
  clearTimeout(timeout);
  let serialized;
  try { serialized = JSON.stringify({ format: 1, values: snapshot() }); }
  catch { return Promise.resolve(); }
  if (serialized === last) return pending;
  pending = pending.catch(() => {}).then(async () => {
    if (serialized === last) return;
    await Filesystem.writeFile({
      path: mirrorFile, data: serialized,
      directory: Directory.LibraryNoCloud, encoding: Encoding.UTF8
    });
    last = serialized;
  }).catch(error => console.warn('Elec Sims local recovery mirror unavailable:', error));
  return pending;
}

function watchStorage() {
  if (!native) return;
  const original = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    original.call(this, key, value);
    if (this === localStorage && projectKeys.includes(String(key))) {
      clearTimeout(timeout);
      timeout = setTimeout(flushMirror, 400);
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) void flushMirror(); });
  window.addEventListener('pagehide', () => void flushMirror());
}

function loadClassicScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Cannot load ' + src));
    document.body.appendChild(script);
  });
}

function blobBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function shareBlob(blob, filename) {
  if (!native) {
    const url = URL.createObjectURL(blob);
    const anchor = Object.assign(document.createElement('a'), { href: url, download: filename });
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return;
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) throw new Error('Nom de fichier invalide.');
  const result = await Filesystem.writeFile({
    path: filename, data: await blobBase64(blob), directory: Directory.Cache
  });
  await Share.share({ title: filename, files: [result.uri], dialogTitle: 'Partager / Enregistrer' });
}

window.elecNative = {
  shareBlob,
  copy: async (text) => native ? Clipboard.write({ string: text }) : navigator.clipboard.writeText(text),
  open: async (url) => {
    if (!/^https:\/\//.test(url)) throw new Error('Lien non sécurisé.');
    if (native) return Browser.open({ url });
    window.open(url, '_blank', 'noopener');
  }
};

// Explicitly route external HTTPS links to the system browser; do not navigate away from the editor.
document.addEventListener('click', event => {
  const link = event.target instanceof Element && event.target.closest('a[href]');
  if (!link || !native || !link.href.startsWith('https://') || new URL(link.href).origin === location.origin) return;
  event.preventDefault();
  window.elecNative.open(link.href).catch(() => alert('Impossible d’ouvrir ce lien.'));
}, true);

async function boot() {
  await restoreMirror();
  watchStorage();
  await loadClassicScript('./app.js');
  await loadClassicScript('./native-settings.js');
  void flushMirror();
}
boot().catch(error => {
  console.error(error);
  const view = document.getElementById('view');
  if (view) view.textContent = 'Impossible de démarrer Elec Sims. Fermez puis relancez l’application.';
});

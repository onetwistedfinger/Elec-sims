const CACHE = 'elec-pwa-v2';
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const CORE = ['./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png',THREE];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k=>k.startsWith('elec-pwa-') && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', e => { const r=e.request; if(r.method!=='GET')return; if(r.mode==='navigate'){e.respondWith(fetch(r).then(async res=>{if(res.ok){const c=await caches.open(CACHE);await c.put('./index.html',res.clone());}return res;}).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;} if(r.url===THREE || r.url.startsWith(self.registration.scope)){e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok)await c.put(r,res.clone());return res;}));}});

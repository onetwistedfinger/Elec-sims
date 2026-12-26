const CACHE = 'elec-pwa-v10.1.169';
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const CORE = ['./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE.map(path=>new Request(path,{cache:'reload'})));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  // La bibliothèque 3D est immuable et reste disponible après une mise à jour.
  const cache=await caches.open(CACHE);
  const old=await caches.match(THREE);
  if(old?.ok)await cache.put(THREE,old);
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('elec-pwa-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
  if(!old?.ok)await cache.add(THREE).catch(()=>{});
})()));

self.addEventListener('fetch', e => {
  const r=e.request;
  if(r.method!=='GET')return;
  if(new URL(r.url).pathname.endsWith('/version.json')){
    e.respondWith(fetch(r,{cache:'no-store'}));
    return;
  }
  // Afficher la réponse dès son arrivée, sans attendre la copie hors ligne.
  function remember(key,res){
    if(res.ok){
      const copy=res.clone();
      e.waitUntil(caches.open(CACHE).then(c=>c.put(key,copy)).catch(()=>{}));
    }
    return res;
  }
  if(r.mode==='navigate'){
    e.respondWith(fetch(r,{cache:'no-store'}).then(res=>remember('./index.html',res))
      .catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));
  }else if(r.url===THREE||r.url.startsWith(self.registration.scope)){
    e.respondWith(caches.open(CACHE).then(async cache=>{
      const hit=await cache.match(r);
      if(hit)return hit;
      const res=await fetch(r.url===THREE?THREE:r);
      return remember(r,res);
    }));
  }
});

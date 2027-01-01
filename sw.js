const CACHE = 'elec-pwa-v20.1.206';
const CORE = ['./vendor/three.min.js','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE.map(path=>new Request(path,{cache:'reload'})));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith('elec-pwa-')&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r=e.request;
  if(r.method!=='GET')return;
  // Marketing pages and their assets must never overwrite the simulator's offline entry.
  if(r.url.startsWith(new URL('site/',self.registration.scope).href))return;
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
  }else if(r.url.startsWith(self.registration.scope)){
    e.respondWith(caches.open(CACHE).then(async cache=>{
      const hit=await cache.match(r);
      if(hit)return hit;
      const res=await fetch(r);
      return remember(r,res);
    }));
  }
});

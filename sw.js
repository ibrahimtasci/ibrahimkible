// Uygulama kabuğunu saklar; internet yokken pusula ve vakitler çalışır. Harita karoları saklanmaz.
const AD='kible-v7', L='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
const KABUK=['./','hesap.js','cami.js','app.js','tema.css','manifest.webmanifest','icon.svg',L+'leaflet.min.js',L+'leaflet.min.css'];
self.addEventListener('install',e=>e.waitUntil(caches.open(AD).then(c=>c.addAll(KABUK.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kible-')&&x!==AD).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||(u.origin!==location.origin&&!u.href.startsWith(L))) return;
  e.respondWith((u.origin===location.origin?fetch(u.href,{cache:'no-cache'}):fetch(e.request)).then(r=>{ if(r.ok){ const k=r.clone(); e.waitUntil(caches.open(AD).then(c=>c.put(e.request,k))); } return r; })
    .catch(async()=>await caches.match(e.request,{ignoreSearch:true,ignoreVary:true})||(e.request.mode==='navigate'&&await caches.match('./'))||Response.error()));
});

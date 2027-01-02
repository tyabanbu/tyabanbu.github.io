// Science has a separate service-worker scope and cache. It never touches history data/caches.
const ROOT=new URL('./',self.location.href),PAGE=new URL('index.html',ROOT).href,CACHE='science4-study-v1:'+ROOT.pathname;
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE),r=await fetch(PAGE,{cache:'no-store'});if(!r.ok)throw Error('science offline page unavailable');await c.put(PAGE,r.clone());await c.put(ROOT.href,r);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.mode!=='navigate'||u.origin!==ROOT.origin||![ROOT.pathname,ROOT.pathname+'index.html'].includes(u.pathname))return;e.respondWith((async()=>{try{const r=await fetch(e.request,{cache:'no-store'});if(!r.ok)throw Error();return r}catch{return await caches.open(CACHE).then(c=>c.match(PAGE))||Response.error()}})())});

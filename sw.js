const CACHE='kindai-studio-v25';
const ROOT=new URL('./',self.location.href);const HOME=new URL('index.html',ROOT).href;const SOCIETY=new URL('society.html',ROOT).href;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll([ROOT.href,HOME,SOCIETY])));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kindai-studio-')&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(async()=>{const url=new URL(e.request.url);const society=url.pathname===new URL(SOCIETY).pathname||url.pathname===new URL(SOCIETY).pathname.replace(/\.html$/,'');return (await caches.match(society?SOCIETY:HOME))||(await caches.match(e.request,{ignoreSearch:true}))||Response.error()}))}});

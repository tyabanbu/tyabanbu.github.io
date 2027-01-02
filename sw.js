const CACHE='kindai-studio-v101';
const RELEASE=Number(CACHE.match(/v(\d+)$/)[1]);
const ROOT=new URL('./',self.location.href);const HOME=new URL('index.html',ROOT).href;const SOCIETY=new URL('society.html',ROOT).href;const BATTLE=new URL('battle.html',ROOT).href;const GLOBE=new URL('globe.html',ROOT).href;
const ART=new URL('history-art77-a87a08c8bf31582e.js',ROOT).href;
async function freshPage(url){const versioned=new URL(url);versioned.searchParams.set('__study_cache',String(RELEASE));const response=await fetch(versioned.href,{cache:'no-store'});if(!response.ok)throw new Error('Page unavailable');const html=await response.clone().text();if(!html.includes('<meta name="app-version" content="'+RELEASE+'">'))throw new Error('Waiting for matching site release');return response}
async function artResponse(){const old=await caches.match(ART);if(old)return old;const response=await fetch(ART,{cache:'force-cache'});if(!response.ok)throw new Error('Photo pack unavailable');return response}
self.addEventListener('install',event=>{event.waitUntil((async()=>{
 // Preserve the all-materials-offline contract. The photo pack is content-addressed and reused between releases.
 const [home,society,battle,globe,art]=await Promise.all([freshPage(HOME),freshPage(SOCIETY),freshPage(BATTLE),freshPage(GLOBE),artResponse()]);
 const cache=await caches.open(CACHE);await Promise.all([cache.put(ROOT.href,home.clone()),cache.put(HOME,home),cache.put(SOCIETY,society),cache.put(BATTLE,battle),cache.put(GLOBE,globe),cache.put(ART,art)]);await self.skipWaiting()
})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('kindai-studio-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})())});
function knownPage(raw){const p=new URL(raw).pathname;const sp=new URL(SOCIETY).pathname;const hp=new URL(HOME).pathname;const gp=new URL(GLOBE).pathname;if(p===gp||p===gp.replace(/\.html$/,''))return GLOBE;const bp=new URL(BATTLE).pathname;if(p===bp||p===bp.replace(/\.html$/,''))return BATTLE;if(p===sp||p===sp.replace(/\.html$/,''))return SOCIETY;if(p===new URL(ROOT).pathname||p===hp||p===hp.replace(/\.html$/,''))return HOME;return null}
function forceOnline(url){const q=new URL(url).searchParams;return q.has('__study_update')&&(!/^\d+$/.test(q.get('__study_update'))||Number(q.get('__study_update'))>RELEASE)}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);if(request.method!=='GET'||url.origin!==self.location.origin)return;
 if(url.href===ART){event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(ART);if(cached)return cached;const response=await artResponse();await cache.put(ART,response.clone());return response})());return}
 if(request.mode!=='navigate')return;const page=knownPage(request.url);if(!page)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const cached=await cache.match(page);
  // Normal opens use the locally cached release immediately; explicit refresh/newer release links bypass it.
  if(cached&&!forceOnline(request.url))return cached;
  try{const response=await fetch(request,{cache:'no-store'});if(!response.ok)throw new Error('Network response unavailable');return response}catch{return cached||Response.error()}
 })())
});

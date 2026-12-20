const CACHE = 'allvault-ui-preview';
const files = /* precache */[];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys
    .filter(k=>k!==CACHE && (k==='allvault-v1'||k.startsWith('allvault-ui-')))
    .map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==location.origin)return;
  const page=request.mode==='navigate' && (url.pathname==='/' || url.pathname==='/index.html');
  const path=page?'/index.html':url.pathname;
  if(!files.includes(path))return;
  event.respondWith(caches.open(CACHE).then(cache=>cache.match(path)).then(hit=>hit||fetch(request)));
});

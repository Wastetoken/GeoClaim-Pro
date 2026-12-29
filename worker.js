const packs='geoclaim-field-v1';
self.addEventListener('install',e=>e.waitUntil(caches.open(shell).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('geoclaim-app-')&&k!==shell)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url),path=url.pathname;
 if(url.origin!==self.location.origin||e.request.method!=='GET'||path.startsWith('/api/'))return;
 const name=path==='/'?'/index.html':path;
 if(files.includes(name)){
  e.respondWith(caches.open(shell).then(async c=>await c.match(name)||fetch(e.request)));return;
 }
 if(path.startsWith('/regions/')||path.startsWith('/history/')){
  e.respondWith((async()=>{
   const c=await caches.open(packs);
   const result=await c.match(path);
   if(result)return result;
   return fetch(e.request);
  })());
 }
});

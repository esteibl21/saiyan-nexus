const CACHE = 'saiyan-nexus-v1.3.1';
const scope = self.registration.scope;
const shell = new URL('index.html', scope).href;
const entries = ['index.html','manifest.json','icon-192.png','icon-512.png'].map(path=>new URL(path,scope).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(entries.map(url=>new Request(url,{cache:'reload'})));
    const documentText = await (await cache.match(shell)).text();
    const marker = 'const nexusMedia=';
    const start = documentText.indexOf(marker);
    const end = documentText.indexOf(';\nfunction nexusAsset', start);
    if (start < 0 || end < 0) throw new Error('Missing Nexus artwork');
    const media = JSON.parse(documentText.slice(start + marker.length, end));
    for (const [path, data] of Object.entries(media)) {
      const comma = data.indexOf(',');
      const bytes = Uint8Array.from(atob(data.slice(comma + 1)), c => c.charCodeAt(0));
      const type = data.slice(5, data.indexOf(';'));
      await cache.put(new URL(path, scope), new Response(bytes, {headers: {'Content-Type': type}}));
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('saiyan-nexus-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||!url.href.startsWith(scope))return;
  url.search='';
  const entry=url.href===scope?shell:url.href;
  if(!entries.includes(entry)&&! /\.(jpg|svg|webp|png|wav)$/i.test(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(req.mode==='navigate'){
      try{
        const response=await fetch(req,{cache:'no-cache'});
        if(response.ok){await cache.put(shell,response.clone());return response}
      }catch{}
    }
    return await cache.match(entry)||fetch(req);
  })());
});

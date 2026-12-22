'use strict';
const assets=["CormorantGaramond_400Regular.woff","DMSans_400Regular.woff","DMSans_700Bold.woff","affiche.webp","app.js","collection.css","collection.js","envol.svg","field.css","grain.png","index.html","logo.svg","manifest.webmanifest","math.js","offline.js","papillon-180.png","papillon-192.png","papillon-512.png","papillon.webp","photos.js","pocket.css","pocket.js","solar.js","studio.css","studio.js","style.css","welcome.css","welcome.js"];
const scope=new URL(self.registration.scope);
const prefix='imaginarium:'+scope.pathname+':';
const cacheName=prefix+'bleu-carnet-son-2026-12-22-r3';
const addr=name=>new URL(name,scope).href;
const shell=addr('index.html');
const urls=new Set(assets.map(addr));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll([...urls].map(u=>new Request(u,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==cacheName).map(n=>caches.delete(n)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const u=new URL(req.url);
 if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 u.search='';u.hash='';
 const url=u.href===scope.href?shell:u.href;
 if(!urls.has(url))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  return (await cache.match(url))||fetch(req);
 })());
});

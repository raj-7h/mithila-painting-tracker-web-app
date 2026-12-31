// Lets Mithilika open without internet. Online, the newest version always wins.
const C='mithilika-1',FILES=['./','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('mithilika-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
 if(q.mode==='navigate'){
  const net=fetch(q.url,{cache:'no-cache'}).then(r=>{const copy=r.clone();if(r.ok)e.waitUntil(caches.open(C).then(c=>c.put('./',copy)));return r});
  e.respondWith(Promise.race([net,new Promise((_,no)=>setTimeout(no,3500))]).catch(()=>caches.match('./').then(r=>r||net)));
 }else if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))
  e.respondWith(caches.match(q).then(hit=>hit||fetch(q).then(r=>{const copy=r.clone();if(r.ok)e.waitUntil(caches.open(C).then(c=>c.put(q,copy)));return r})));
});

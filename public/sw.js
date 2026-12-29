// Lets the app open without a connection. The network always comes first, so updates arrive at once.
// Prices and entries come from /api/ and are never kept here.
const KEEP='shell-1', SHELL=['/','/boot.js','/install.js','/app.js','/calc.js','/store.js','/scene.js','/vendor/three.min.js','/manifest.webmanifest','/icons/192.png'];
const good=r=>r.ok&&!r.redirected&&r.type==='basic';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(KEEP).then(c=>Promise.all(SHELL.map(u=>fetch(u).then(r=>good(r)&&c.put(u,r)).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==KEEP).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);
  if(q.method!=='GET'||u.origin!==location.origin)return;
  const key=q.mode==='navigate'&&u.pathname==='/'?'/':u.pathname;if(!SHELL.includes(key))return;
  e.respondWith(fetch(q).then(r=>{if(good(r)){const c=r.clone();e.waitUntil(caches.open(KEEP).then(s=>s.put(key,c)))}return r},async err=>{const r=await caches.match(key);if(r)return r;throw err}))});

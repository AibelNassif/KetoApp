const C='ketoduo-v17';const F=['./','index.html','foods.js','plan-macros.js','chat.js','avisos.js','voz.js','recipes.js','shopqty.js','curadas.js','mealprep.js','v2.js','v2.css','v3.js','sync.js','manifest.webmanifest','icon.svg','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request)))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('./'))});

self.addEventListener('push',e=>{let m={title:'KetoDuo',body:''};try{m=e.data.json()}catch(x){try{m.body=e.data.text()}catch(y){}}e.waitUntil(self.registration.showNotification(m.title||'KetoDuo',{body:m.body,tag:m.tag,icon:'icon-192.png',badge:'icon-192.png'}))});

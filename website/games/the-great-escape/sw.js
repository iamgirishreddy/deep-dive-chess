const cache='great-escape-8a',here='/games/the-great-escape/'
const files=[here,here+'escape.css',here+'escape.js','/games/room.css',...['w','b'].flatMap(c=>[...'KQRBNP'].map(p=>'/games/up-to-the-castle/pieces/'+c+p+'.svg'))]
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files))))
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||caches.match(here))))})

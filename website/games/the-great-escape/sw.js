const cache='great-escape-23',here='/games/the-great-escape/'
const files=[here,...['escape.css','escape.mjs','engine.mjs','layouts.mjs','paths.mjs'].map(f=>here+f),...['w','b'].flatMap(c=>[...'kqrbnp'].map(p=>'/games/up-to-the-castle/pieces/'+c+p+'.svg'))]
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.delete('great-escape-22').then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match(here):Response.error()))))})

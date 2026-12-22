/* Réseau d'abord : une mise à jour en ligne s'affiche dès l'ouverture suivante. Cache en secours, hors ligne. */
const CACHE='p-dot-v4',FILES=["./", "./index.html", "./core.css", "./core.js", "./art.js", "./app.css", "./app.js", "./manifest.webmanifest", "./fonts/ma-500.woff2", "./fonts/ma-600.woff2", "./fonts/ma-700.woff2", "./fonts/ma-800.woff2", "./fonts/ma-900.woff2", "./icons/logo.svg", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE&&n.startsWith('p-dot-')).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r,r.mode==='navigate'?{}:{cache:'no-cache'}).then(x=>{if(x.ok){const c=x.clone();caches.open(CACHE).then(k=>k.put(r,c))}return x}).catch(()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==='navigate'?caches.match('./index.html'):Response.error()))))});

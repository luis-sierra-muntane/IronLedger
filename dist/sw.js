// The Pages workflow stamps the deployed copy with the commit ID.
const prefix = 'ironledger-' + self.registration.scope + '-'
const version = prefix + 'local-v4'
const assets = [
  './', './index.html', './manifest.webmanifest', './style.css', './progress.css',
  './app.js', './ui.js', './data.js', './home.js', './workout.js', './forms.js', './progress.js',
  './assets/barbell.jpg', './assets/inter.woff2', './assets/barlow.woff2',
  './assets/icon.svg', './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png'
]

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    await cache.addAll(assets.map(path => new Request(path, {cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(n => n.startsWith(prefix) && n !== version).map(n => caches.delete(n)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(version)
    return await cache.match(req, {ignoreSearch:true}) || fetch(req)
  })())
})

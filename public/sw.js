self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  // Permite que el navegador reconozca la app como instalable sin cachear datos viejos de Firebase
  event.respondWith(fetch(event.request))
})

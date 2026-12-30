const CACHE_NAME = 'atn-v3.7'; // ഓരോ മാറ്റത്തിലും ഈ പേര് മാറ്റുക (v3.8, v3.9...)
const ASSETS = [
  './atn.html',
  './manifest-atn.json',
  './atn-icon-192.png',
  './icon-512.png'
];

// ഇൻസ്റ്റാൾ ചെയ്യുമ്പോൾ തന്നെ പഴയ വേർഷൻ സ്കിപ്പ് ചെയ്യാൻ
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

// പഴയ ക്യാഷ് ഡിലീറ്റ് ചെയ്ത് ഉടൻ കൺട്രോൾ ഏറ്റെടുക്കാൻ
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// HTML പേജുകൾക്ക് Network-First, ബാക്കി ഫയലുകൾക്ക് Cache-First
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith(self.location.origin)) return;

  const isHTML = event.request.mode === 'navigate' || event.request.url.includes('.html');

  if (isHTML) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkResponse;
        })
        .catch(() => caches.match(event.request).then((res) => res || caches.match('./atn.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});

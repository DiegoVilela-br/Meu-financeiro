const C = 'meu-financeiro-v5';
const A = ['./', 'index.html', 'css/style.css', 'js/app.js', 'manifest.json', 'assets/icons/icon.svg', 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/lucide/0.263.1/lucide.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(A.map(u => c.add(u).catch(() => 0)))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const sameOrigin = new URL(e.request.url).origin === self.location.origin;

  // App files are network-first so layout/code updates reach installed phones
  // promptly, while the cached copy still allows offline use.
  if (sameOrigin) {
    e.respondWith(
      fetch(e.request)
        .then(n => {
          const cp = n.clone();
          caches.open(C).then(c => c.put(e.request, cp));
          return n;
        })
        .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(n => {
      const cp = n.clone();
      caches.open(C).then(c => c.put(e.request, cp));
      return n;
    }))
  );
});

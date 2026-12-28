const CACHE_NAME = 'tycoon-gb-v12';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/themes.css?v=12',
  './css/main.css?v=12',
  './js/config.js',
  './js/portraits.js',
  './js/cardFronts.js',
  './js/rules.js',
  './js/ai.js',
  './js/audio.js',
  './js/state.js',
  './js/ui.js',
  './js/main.js?v=12',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './assets/cards/faro-ace-spades.webp',
  './assets/cards/faro-king.webp',
  './assets/cards/faro-queen.webp',
  './assets/cards/faro-paper.webp',
  './assets/portraits/t1_sam.webp',
  './assets/portraits/t1_nancy.webp',
  './assets/portraits/t1_queenie.webp',
  './assets/portraits/t2_sal.webp',
  './assets/portraits/t2_steve.webp',
  './assets/portraits/t2_cleo.webp',
  './assets/portraits/t3_frank.webp',
  './assets/portraits/t3_gina.webp',
  './assets/portraits/t3_rex.webp',
  './assets/portraits/t4_mike.webp',
  './assets/portraits/t4_barb.webp',
  './assets/portraits/t4_bandit.webp',
  './assets/portraits/t5_ben.webp',
  './assets/portraits/t5_vera.webp',
  './assets/portraits/t5_vince.webp',
  './assets/portraits/t6_walt.webp',
  './assets/portraits/t6_sue.webp',
  './assets/portraits/t6_badger.webp',
  './assets/portraits/t7_max.webp',
  './assets/portraits/t7_bella.webp',
  './assets/portraits/t7_hank.webp',
  './assets/portraits/t8_claire.webp',
  './assets/portraits/t8_felix.webp',
  './assets/portraits/t8_ivan.webp',
  './assets/portraits/t9_bea.webp',
  './assets/portraits/t9_monty.webp',
  './assets/portraits/t9_percy.webp',
  './assets/portraits/t10_diana.webp',
  './assets/portraits/t10_sid.webp',
  './assets/portraits/t10_leo.webp',
  './assets/portraits/t11_greg.webp',
  './assets/portraits/t11_hannah.webp',
  './assets/portraits/t11_blade.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('tycoon-gb-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function isCodeAsset(request, url) {
  if (request.mode === 'navigate') return true;
  const p = url.pathname;
  return p.endsWith('/') || p.endsWith('.html') || p.endsWith('.css') || p.endsWith('.js') || p.endsWith('.json');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    // Network-first for HTML/CSS/JS/manifest so deployments never mix old CSS with new HTML
    if (isCodeAsset(request, url)) {
      event.respondWith(
        fetch(request, { cache: 'no-cache' })
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return response;
          })
          .catch(() =>
            caches.match(request, { ignoreSearch: true }).then((cached) => {
              if (cached) return cached;
              if (request.mode === 'navigate') return caches.match('./index.html');
              return Response.error();
            })
          )
      );
      return;
    }

    // Cache-first for static image/icon assets
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return response;
          })
          .catch(() => Response.error());
      })
    );
    return;
  }

  // Best-effort stale-while-revalidate for Google Fonts without failing offline
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.match(request).then((cached) => {
        const netFetch = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return response;
          })
          .catch(() => cached || new Response('', { status: 204 }));
        return cached || netFetch;
      })
    );
  }
});

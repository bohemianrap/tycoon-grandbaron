const CACHE_NAME = 'tycoon-gb-v28';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/themes.css?v=28',
  './css/main.css?v=28',
  './js/config.js',
  './js/portraits.js',
  './js/avatar.js',
  './js/nameFilter.js',
  './js/cardFronts.js',
  './js/rules.js',
  './js/ai.js',
  './js/audio.js',
  './js/state.js',
  './js/multiplayer.js',
  './js/ui.js',
  './js/tutorial.js',
  './js/main.js?v=28',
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
  './assets/portraits/t11_blade.webp',
  './assets/player/m01_sheet.webp', './assets/player/m01_omask.png',
  './assets/player/m02_sheet.webp', './assets/player/m02_omask.png',
  './assets/player/m03_sheet.webp', './assets/player/m03_omask.png',
  './assets/player/m04_sheet.webp', './assets/player/m04_omask.png',
  './assets/player/m05_sheet.webp', './assets/player/m05_omask.png',
  './assets/player/m06_sheet.webp', './assets/player/m06_omask.png',
  './assets/player/m07_sheet.webp', './assets/player/m07_omask.png',
  './assets/player/m08_sheet.webp', './assets/player/m08_omask.png',
  './assets/player/m09_sheet.webp', './assets/player/m09_omask.png',
  './assets/player/m10_sheet.webp', './assets/player/m10_omask.png',
  './assets/player/m11_sheet.webp', './assets/player/m11_omask.png',
  './assets/player/m12_sheet.webp', './assets/player/m12_omask.png',
  './assets/player/m14_sheet.webp', './assets/player/m14_omask.png',
  './assets/player/f01_sheet.webp', './assets/player/f01_omask.png',
  './assets/player/f02_sheet.webp', './assets/player/f02_omask.png',
  './assets/player/f03_sheet.webp', './assets/player/f03_omask.png',
  './assets/player/f04_sheet.webp', './assets/player/f04_omask.png',
  './assets/player/f05_sheet.webp', './assets/player/f05_omask.png',
  './assets/player/f06_sheet.webp', './assets/player/f06_omask.png',
  './assets/player/f07_sheet.webp', './assets/player/f07_omask.png',
  './assets/player/f08_sheet.webp', './assets/player/f08_omask.png',
  './assets/player/f09_sheet.webp', './assets/player/f09_omask.png',
  './assets/player/f10_sheet.webp', './assets/player/f10_omask.png',
  './assets/player/a01_sheet.webp', './assets/player/a01_omask.png',
  './assets/player/a02_sheet.webp', './assets/player/a02_omask.png',
  './assets/player/a03_sheet.webp', './assets/player/a03_omask.png',
  './assets/player/a04_sheet.webp', './assets/player/a04_omask.png',
  './assets/player/a05_sheet.webp', './assets/player/a05_omask.png'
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

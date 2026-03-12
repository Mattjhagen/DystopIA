// ============================================================
// Service Worker – offline shell + static asset caching
// ============================================================
const CACHE_NAME = 'modelchat-v1';
const STATIC_ASSETS = [
    '/',
    '/manifest.json',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/sounds/send.mp3',
    '/sounds/receive.mp3',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) =>
            cache.addAll(STATIC_ASSETS).catch(() => {
                // Non-critical: continue if some assets miss
            }),
        ),
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((k) => k !== CACHE_NAME)
                    .map((k) => caches.delete(k)),
            ),
        ),
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Never cache API routes
    if (url.pathname.startsWith('/api/')) {
        // Let it through; if offline, respond with a clear error
        event.respondWith(
            fetch(event.request).catch(
                () =>
                    new Response(
                        JSON.stringify({ error: 'Offline – model calls require network.' }),
                        {
                            status: 503,
                            headers: { 'Content-Type': 'application/json' },
                        },
                    ),
            ),
        );
        return;
    }

    // Cache-first for static assets
    event.respondWith(
        caches.match(event.request).then((cached) => {
            if (cached) return cached;
            return fetch(event.request).then((response) => {
                // Cache successful static responses
                if (response.ok && event.request.method === 'GET') {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                }
                return response;
            });
        }),
    );
});

// Browser notification support
self.addEventListener('message', (event) => {
    if (event.data?.type === 'SHOW_NOTIFICATION') {
        const { title, body } = event.data;
        self.registration.showNotification(title, {
            body,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            tag: 'modelchat-reply',
        });
    }
});

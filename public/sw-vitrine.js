/**
 * Service Worker para Vitrine Virtual — compositor.top
 * Scope: /p/
 * Dinâmico: A Vitrine reflete SEMPRE os dados mais recentes do perfil público (Network-First).
 * Isolamento: Não controla nem intercepta requisições do Escritório Virtual ou rotas privadas.
 */

const CACHE_NAME = 'vitrine-static-v1';

const STATIC_PRECACHE = [
    '/images/icons/icon-vitrine-192.png',
    '/images/icons/icon-vitrine-512.png',
    '/images/icons/icon-vitrine-180.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_PRECACHE).catch((err) => {
                console.warn('[SW Vitrine] Falha no pré-cache:', err);
            });
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key.startsWith('vitrine-') && key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);

    if (request.method !== 'GET') {
        return;
    }

    // 1. Áudios e streams de música: ignora SW para permitir range requests nativos de mídia do navegador
    if (
        request.headers.get('range') ||
        url.pathname.endsWith('.mp3') ||
        url.pathname.endsWith('.wav') ||
        url.pathname.endsWith('.m4a') ||
        url.pathname.includes('/audio/')
    ) {
        return;
    }

    // 2. Requisições de navegação (HTML da Vitrine): SEMPRE NETWORK-FIRST
    // Garante que se o compositor mudar fotos, músicas, títulos ou bio, o visitante sempre veja a versão atualizada
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200) {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseClone);
                    });
                }
                return networkResponse;
            }).catch(() => {
                return caches.match(request).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    return new Response(
                        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Vitrine Virtual Offline</title><style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f172a;color:#f8fafc;text-align:center;padding:20px}h1{font-size:1.4rem;margin-bottom:8px;color:#a855f7}p{font-size:0.9rem;color:#94a3b8}button{margin-top:16px;padding:10px 20px;background:#744BD4;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer}</style></head><body><div><h1>Vitrine Virtual Offline</h1><p>Não foi possível carregar a Vitrine. Verifique sua conexão à internet.</p><button onclick="window.location.reload()">Recarregar</button></div></body></html>',
                        { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
                    );
                });
            })
        );
        return;
    }

    // 3. Assets estáticos versionados (/build/assets/...), ícones e fontes (Stale-While-Revalidate)
    if (
        url.pathname.startsWith('/build/assets/') ||
        url.pathname.startsWith('/images/icons/') ||
        url.pathname.startsWith('/icons/') ||
        url.pathname.startsWith('/fonts/')
    ) {
        event.respondWith(
            caches.match(request).then((cachedResponse) => {
                const fetchPromise = fetch(request).then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const responseClone = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(request, responseClone);
                        });
                    }
                    return networkResponse;
                }).catch(() => null);

                return cachedResponse || fetchPromise;
            })
        );
        return;
    }
});

// Comunicação controlada para atualização imediata (SKIP_WAITING / CLEAR_OLD_CACHES)
self.addEventListener('message', (event) => {
    if (!event.data) return;

    if (event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }

    if (event.data.type === 'CLEAR_OLD_CACHES') {
        event.waitUntil(
            caches.keys().then((keys) => {
                return Promise.all(
                    keys.filter((key) => key.startsWith('vitrine-') && key !== CACHE_NAME)
                        .map((key) => caches.delete(key))
                );
            })
        );
    }
});

/**
 * Service Worker para Escritório Virtual — compositor.top
 * Scope: /
 * Segurança: NUNCA armazena em cache dados privados, tokens, senhas, KYC, contratos ou respostas de páginas logadas.
 */

const CACHE_NAME = 'escritorio-static-v2';

const STATIC_PRECACHE = [
    '/images/icons/icon-escritorio-192.png',
    '/images/icons/icon-escritorio-512.png',
    '/images/icons/icon-escritorio-180.png',
    '/manifest-escritorio.json',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(STATIC_PRECACHE).catch((err) => {
                console.warn('[SW Escritório] Falha ao pré-cachear itens:', err);
            });
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key.startsWith('escritorio-') && key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);

    // 1. Apenas requisições GET
    if (request.method !== 'GET') {
        return;
    }

    // 2. Requisições de navegação (HTML das páginas privadas): NETWORK ONLY
    // Impede terminantemente servir HTML desatualizado ou de sessão expirada
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(() => {
                return new Response(
                    '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sem Conexão — Escritório Virtual</title><style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;color:#1e293b;text-align:center;padding:20px}h1{font-size:1.4rem;margin-bottom:8px;color:#744BD4}p{font-size:0.9rem;color:#64748b}button{margin-top:16px;padding:10px 20px;background:#744BD4;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer}</style></head><body><div><h1>Escritório Virtual Offline</h1><p>Não foi possível conectar ao servidor. Verifique sua conexão à internet.</p><button onclick="window.location.reload()">Tentar Novamente</button></div></body></html>',
                    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
                );
            })
        );
        return;
    }

    // 3. NUNCA armazenar em cache rotas da Vitrine (/p/), endpoints de API, dados financeiros, KYC, autenticação ou contratos
    if (
        url.pathname.startsWith('/p/') ||
        url.pathname.startsWith('/api/') ||
        url.pathname.includes('/kyc') ||
        url.pathname.includes('/contratos') ||
        url.pathname.includes('/saques') ||
        url.pathname.includes('/extrato') ||
        url.pathname.includes('/carteira') ||
        url.pathname.includes('/notas') ||
        url.pathname.includes('/profile') ||
        url.pathname.includes('/notificacoes')
    ) {
        return;
    }

    // 4. Cache seguro apenas para assets estáticos versionados e ícones
    if (
        url.pathname.startsWith('/build/assets/') ||
        url.pathname.startsWith('/images/icons/') ||
        url.pathname.startsWith('/icons/') ||
        url.pathname.startsWith('/fonts/')
    ) {
        event.respondWith(
            caches.match(request).then((cachedResponse) => {
                if (cachedResponse) {
                    return cachedResponse;
                }
                return fetch(request).then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const responseToCache = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(request, responseToCache);
                        });
                    }
                    return networkResponse;
                });
            })
        );
        return;
    }
});

// Suporte a Web Push Notifications integrado
self.addEventListener('push', (event) => {
    if (!event.data) return;
    let payload = {};
    try { payload = event.data.json(); } catch (e) {
        payload = { title: 'Escritório Virtual', body: event.data.text() };
    }
    const title = payload.title || 'Escritório Virtual';
    const options = {
        body: payload.body || '',
        icon: payload.icon || '/images/icons/icon-escritorio-192.png',
        badge: payload.badge || '/icons/badge.png',
        data: { url: payload.data?.url || payload.url || '/escritorio-virtual' }
    };
    event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const targetUrl = event.notification.data?.url || '/escritorio-virtual';
    const absoluteUrl = new URL(targetUrl, self.location.origin).href;
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    if (client.url === absoluteUrl) return client.focus();
                    if ('navigate' in client) return client.navigate(absoluteUrl).then((c) => c ? c.focus() : client.focus());
                }
            }
            if (clients.openWindow) return clients.openWindow(absoluteUrl);
        })
    );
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
                    keys.filter((key) => key.startsWith('escritorio-') && key !== CACHE_NAME)
                        .map((key) => caches.delete(key))
                );
            })
        );
    }
});

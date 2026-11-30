/**
 * Service Worker para Web Push Notifications — compositor.top
 */

// Instalação do Service Worker
self.addEventListener('install', (event) => {
    self.skipWaiting();
});

// Ativação e tomada de controle imediato
self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

// Evento PUSH recebido do servidor
self.addEventListener('push', (event) => {
    if (!event.data) {
        return;
    }

    let payload = {};
    try {
        payload = event.data.json();
    } catch (e) {
        payload = {
            title: 'compositor.top',
            body: event.data.text(),
        };
    }

    const title = payload.title || 'Notificação compositor.top';
    const options = {
        body: payload.body || '',
        icon: payload.icon || '/icons/icon-192.png',
        badge: payload.badge || '/icons/badge.png',
        image: payload.image || undefined,
        tag: payload.tag || ('notif_' + Date.now()),
        renotify: true,
        requireInteraction: false,
        vibrate: [150, 50, 100],
        data: {
            url: payload.data?.url || payload.url || '/escritorio-virtual',
            timestamp: payload.data?.timestamp || new Date().toISOString(),
            type: payload.data?.type || 'custom',
            metadata: payload.data || {},
        },
        actions: payload.actions && payload.actions.length > 0 ? payload.actions : [
            {
                action: 'open_url',
                title: 'Ver Detalhes'
            }
        ],
    };

    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});

// Clique na Notificação
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    const notifData = event.notification.data || {};
    let targetUrl = notifData.url || '/escritorio-virtual';

    // Se o clique foi no botão de ação
    if (event.action === 'open_url' || !event.action) {
        targetUrl = notifData.url || '/escritorio-virtual';
    }

    // Resolve URL absoluta
    const absoluteUrl = new URL(targetUrl, self.location.origin).href;

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            // 1. Procura aba já aberta no mesmo domínio
            for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    if (client.url === absoluteUrl) {
                        return client.focus();
                    } else if ('navigate' in client) {
                        return client.navigate(absoluteUrl).then((c) => c ? c.focus() : client.focus());
                    } else {
                        return client.focus();
                    }
                }
            }

            // 2. Se nenhuma aba estiver aberta, abre uma nova
            if (clients.openWindow) {
                return clients.openWindow(absoluteUrl);
            }
        })
    );
});

// Renovação automática de assinatura expirada pelo navegador
self.addEventListener('pushsubscriptionchange', (event) => {
    event.waitUntil(
        self.registration.pushManager.getSubscription().then((subscription) => {
            if (!subscription) return;
            
            return fetch('/api/push/subscribe', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify(subscription)
            });
        })
    );
});

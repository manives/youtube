import axios from 'axios';

/**
 * Converte a chave pública VAPID de base64url para Uint8Array.
 */
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
        .replace(/\-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export const webPushService = {
    /**
     * Verifica se o navegador atual suporta Service Worker e Push API.
     */
    isSupported() {
        return (
            typeof window !== 'undefined' &&
            'serviceWorker' in navigator &&
            'PushManager' in window &&
            'Notification' in window
        );
    },

    /**
     * Retorna o estado atual da permissão no navegador:
     * 'granted' | 'denied' | 'default' | 'unsupported'
     */
    getPermissionState() {
        if (!this.isSupported()) return 'unsupported';
        return Notification.permission;
    },

    /**
     * Verifica se o navegador atual possui uma inscrição de Push ativa localmente.
     */
    async isCurrentDeviceSubscribed() {
        if (!this.isSupported()) return false;
        if (this.getPermissionState() !== 'granted') return false;
        try {
            if (!('serviceWorker' in navigator)) return false;
            const registration = await navigator.serviceWorker.getRegistration();
            if (!registration || !registration.pushManager) return false;
            const subscription = await registration.pushManager.getSubscription();
            return !!subscription;
        } catch (e) {
            console.warn('Erro ao verificar inscrição local do dispositivo:', e);
            return false;
        }
    },

    /**
     * Registra o Service Worker (/sw.js)
     */
    async registerServiceWorker() {
        if (!this.isSupported()) {
            throw new Error('Push Notifications não são suportadas por este navegador.');
        }

        try {
            const registration = await navigator.serviceWorker.register('/sw.js', {
                scope: '/',
            });
            await navigator.serviceWorker.ready;
            return registration;
        } catch (error) {
            console.error('Erro ao registrar Service Worker:', error);
            throw error;
        }
    },

    /**
     * Consulta o status atual de push do backend e a chave VAPID pública.
     */
    async getStatus() {
        try {
            const response = await axios.get('/api/push/status');
            return response.data;
        } catch (error) {
            console.error('Erro ao consultar status de push:', error);
            throw new Error(error.response?.data?.message || 'Falha ao comunicar com o serviço de notificações.');
        }
    },

    /**
     * Ativa as notificações Push (solicita permissão ao usuário se necessário e registra).
     */
    async subscribe() {
        if (!this.isSupported()) {
            throw new Error('Navegador incompatível com notificações Push.');
        }

        // 1. Solicita permissão explícita
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
            throw new Error(
                permission === 'denied'
                    ? 'Permissão de notificações foi bloqueada no seu navegador. Acesse as configurações do site para permitir.'
                    : 'A permissão para notificações não foi autorizada.'
            );
        }

        // 2. Registra o Service Worker
        const registration = await this.registerServiceWorker();

        // 3. Obtém a chave pública VAPID do backend
        const statusData = await this.getStatus();
        const vapidPublicKey = statusData.vapid_public_key;

        if (!vapidPublicKey) {
            throw new Error('Chave VAPID pública não configurada no servidor.');
        }

        const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);

        // 4. Cria a PushSubscription no navegador
        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
            subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: applicationServerKey,
            });
        }

        const subJson = subscription.toJSON();

        // 5. Envia para o backend associar ao usuário
        try {
            const response = await axios.post('/api/push/subscribe', {
                endpoint: subJson.endpoint,
                keys: {
                    p256dh: subJson.keys?.p256dh,
                    auth: subJson.keys?.auth,
                },
                content_encoding: (PushManager.supportedContentEncodings || ['aes128gcm'])[0],
            });

            return response.data;
        } catch (error) {
            console.error('Erro ao salvar subscription no servidor:', error);
            throw new Error(error.response?.data?.message || 'Erro ao registrar dispositivo no servidor.');
        }
    },

    /**
     * Desativa as notificações no dispositivo atual.
     */
    async unsubscribe() {
        if (!this.isSupported()) return;

        try {
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();

            if (subscription) {
                const subJson = subscription.toJSON();
                await subscription.unsubscribe();

                await axios.delete('/api/push/unsubscribe', {
                    data: { endpoint: subJson.endpoint },
                });
            }
        } catch (error) {
            console.error('Erro ao desinscrever de push:', error);
            throw error;
        }
    },

    /**
     * Dispara um teste de notificação Web Push nativo.
     */
    async testPush() {
        const response = await axios.post('/api/push/test');
        return response.data;
    },

    /**
     * Salva as preferências de categorias de notificação.
     */
    async updatePreferences(preferences) {
        const response = await axios.post('/api/push/preferences', {
            preferences: preferences,
        });
        return response.data;
    },

};

export default webPushService;

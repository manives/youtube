/**
 * topAgendasSync.js
 * Utilitário para sincronização em tempo real e entre abas/janelas para TopAgendas (Vitrine e Escritório Virtual).
 * Dispara eventos via BroadcastChannel, localStorage (cross-tab fallback) e CustomEvent (mesma janela).
 */

const TOP_AGENDAS_CHANNEL_NAME = 'compositor_top_agendas_sync';
const TOP_AGENDAS_STORAGE_KEY = 'topagendas_sync_event';

let broadcastChannel = null;

if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    try {
        broadcastChannel = new BroadcastChannel(TOP_AGENDAS_CHANNEL_NAME);
    } catch (e) {
        // Fallback silencioso caso contexto do navegador restrinja BroadcastChannel
        broadcastChannel = null;
    }
}

/**
 * Notifica todas as abas e componentes locais que houve uma alteração nas agendas
 * (ex: nova agenda criada, atualizada, cancelada, remarcada ou presença confirmada).
 */
export function broadcastTopAgendaChange(detail = {}) {
    if (typeof window === 'undefined') return;

    const payload = {
        action: detail.action || 'updated',
        agendaId: detail.agendaId || null,
        timestamp: Date.now(),
        ...detail,
    };

    // 1. Notifica a aba local via CustomEvent
    try {
        window.dispatchEvent(new CustomEvent('topAgendaUpdated', { detail: payload }));
    } catch (e) {
        console.warn('[topAgendasSync] Erro ao disparar topAgendaUpdated local:', e);
    }

    // 2. Notifica outras abas via BroadcastChannel
    if (broadcastChannel) {
        try {
            broadcastChannel.postMessage(payload);
        } catch (e) {
            console.warn('[topAgendasSync] Erro ao enviar mensagem BroadcastChannel:', e);
        }
    }

    // 3. Notifica outras abas via StorageEvent (garantia adicional entre abas da mesma origem)
    try {
        window.localStorage.setItem(TOP_AGENDAS_STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
        // Ignora caso quota de localStorage ou modo anônimo estrito
    }
}

/**
 * Registra um callback para ouvir alterações de agendas (mesma aba ou outras abas).
 * Retorna uma função de limpeza (unsubscribe).
 */
export function subscribeTopAgendaSync(callback) {
    if (typeof window === 'undefined' || typeof callback !== 'function') {
        return () => {};
    }

    // Ouvinte para a mesma aba
    const handleLocalEvent = (e) => {
        try {
            callback(e.detail || {});
        } catch (err) {
            console.error('[topAgendasSync] Erro no callback local:', err);
        }
    };

    // Ouvinte para BroadcastChannel (outras abas)
    const handleBroadcastMessage = (e) => {
        try {
            if (e && e.data) {
                callback(e.data);
            }
        } catch (err) {
            console.error('[topAgendasSync] Erro no callback broadcast:', err);
        }
    };

    // Ouvinte para StorageEvent (fallback para outras abas)
    const handleStorageEvent = (e) => {
        try {
            if (e.key === TOP_AGENDAS_STORAGE_KEY && e.newValue) {
                const parsed = JSON.parse(e.newValue);
                callback(parsed);
            }
        } catch (err) {
            // Ignora falha de parse
        }
    };

    window.addEventListener('topAgendaUpdated', handleLocalEvent);

    if (broadcastChannel) {
        broadcastChannel.addEventListener('message', handleBroadcastMessage);
    }

    window.addEventListener('storage', handleStorageEvent);

    return () => {
        window.removeEventListener('topAgendaUpdated', handleLocalEvent);
        if (broadcastChannel) {
            broadcastChannel.removeEventListener('message', handleBroadcastMessage);
        }
        window.removeEventListener('storage', handleStorageEvent);
    };
}

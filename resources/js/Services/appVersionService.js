/**
 * Serviço de Gerenciamento e Detecção de Nova Versão — Compositor.top
 * 
 * Responsabilidades:
 * 1. Obter a versão/build local carregada inicialmente no bundle/HTML.
 * 2. Consultar periodicamente (e em momentos-chave) /version.json sem cache.
 * 3. Identificar com precisão e sem falsos positivos se uma nova versão está disponível.
 * 4. Sincronizar status entre múltiplas abas abertas usando BroadcastChannel.
 * 5. Gerenciar o adiamento temporário ("Depois").
 * 6. Executar o processo controlado de atualização (Service Worker, caches obsoletos, reload seguro).
 */

const CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutos
const THROTTLE_MIN_INTERVAL_MS = 60 * 1000; // Mínimo de 1 minuto entre checagens contextuais
const SNOOZE_DURATION_MS = 30 * 60 * 1000; // 30 minutos de adiamento ao clicar em "Depois"
const SNOOZE_STORAGE_KEY = 'compositor_update_snoozed_until';
const SNOOZED_VERSION_KEY = 'compositor_update_snoozed_build';
const BROADCAST_CHANNEL_NAME = 'compositor_app_updates';

let broadcastChannel = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    try {
        broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    } catch (_) {}
}

/**
 * Obtém a versão e build local injetados no carregamento inicial da página.
 */
export function getLocalVersion() {
    if (typeof window === 'undefined') {
        return { version: '1.0.0', build: 'default' };
    }

    let version = '';
    let build = '';

    if (window.__COMPOSITOR_VERSION__) {
        version = String(window.__COMPOSITOR_VERSION__.version || '').trim();
        build = String(window.__COMPOSITOR_VERSION__.build || '').trim();
    }

    if (!version) {
        version = String(document.querySelector('meta[name="app-version"]')?.getAttribute('content') || '').trim();
    }

    if (!build || build === 'default') {
        build = String(document.querySelector('meta[name="app-build"]')?.getAttribute('content') || '').trim();
    }

    // Inspeciona as tags de script do Vite para extrair o hash real de appV2 se ainda for default
    if (!build || build === 'default') {
        const scripts = document.querySelectorAll('script[src*="appV2-"]');
        for (const script of scripts) {
            const src = script.getAttribute('src') || '';
            const match = src.match(/appV2-([a-zA-Z0-9_\-]+)\.js/);
            if (match && match[1]) {
                build = match[1];
                break;
            }
        }
    }

    return {
        version: version || '1.0.0',
        build: build || 'default',
    };
}

/**
 * Consulta o endpoint /version.json com cache-busting rigoroso.
 */
export async function fetchRemoteVersion() {
    try {
        const cacheBuster = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const response = await fetch(`/version.json?_cb=${cacheBuster}`, {
            method: 'GET',
            cache: 'no-store',
            headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Accept': 'application/json',
            },
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        if (data && typeof data === 'object' && (data.build || data.version)) {
            return {
                version: String(data.version || '').trim(),
                build: String(data.build || '').trim(),
                timestamp: data.timestamp || null,
            };
        }

        return null;
    } catch (err) {
        // Falhas de rede transitórias ou offline são ignoradas silenciosamente
        return null;
    }
}

/**
 * Compara a versão local com a versão remota para determinar se há atualização real.
 */
export function isNewVersionAvailable(remote, local = getLocalVersion()) {
    if (!remote || !local) return false;

    // 1. Se ambos possuem build hash válido (gerado pelo Vite a partir do conteúdo dos arquivos)
    const remoteBuild = String(remote.build || '').trim();
    const localBuild = String(local.build || '').trim();

    if (remoteBuild && localBuild && remoteBuild !== 'default' && localBuild !== 'default') {
        // Se o build hash for idêntico, o frontend JÁ ESTÁ na versão exata mais recente!
        if (remoteBuild === localBuild) {
            return false;
        }
        // Se for diferente, há um novo build de assets compilado
        return true;
    }

    // 2. Fallback: se não houver build hash disponível em um dos lados, compara a versão semântica/timestamp
    const remoteVersion = String(remote.version || '').trim();
    const localVersion = String(local.version || '').trim();

    if (remoteVersion && localVersion && remoteVersion !== '1.0.0' && localVersion !== '1.0.0') {
        return remoteVersion !== localVersion;
    }

    return false;
}

/**
 * Verifica se a notificação está em período de adiamento ("Depois").
 */
export function isUpdateSnoozed(newBuild) {
    if (typeof window === 'undefined') return false;

    try {
        const snoozedUntil = parseInt(sessionStorage.getItem(SNOOZE_STORAGE_KEY) || '0', 10);
        const snoozedBuild = sessionStorage.getItem(SNOOZED_VERSION_KEY) || '';

        // Se uma versão ainda mais recente chegou, anula o adiamento anterior
        if (newBuild && snoozedBuild && newBuild !== snoozedBuild) {
            clearSnooze();
            return false;
        }

        return Date.now() < snoozedUntil;
    } catch (_) {
        return false;
    }
}

/**
 * Adia a notificação por 30 minutos.
 */
export function snoozeUpdate(newBuild) {
    if (typeof window === 'undefined') return;

    try {
        const until = Date.now() + SNOOZE_DURATION_MS;
        sessionStorage.setItem(SNOOZE_STORAGE_KEY, String(until));
        if (newBuild) {
            sessionStorage.setItem(SNOOZED_VERSION_KEY, String(newBuild));
        }

        broadcastChannel?.postMessage({
            type: 'UPDATE_SNOOZED',
            snoozedUntil: until,
        });
    } catch (_) {}
}

/**
 * Limpa o adiamento.
 */
export function clearSnooze() {
    if (typeof window === 'undefined') return;
    try {
        sessionStorage.removeItem(SNOOZE_STORAGE_KEY);
        sessionStorage.removeItem(SNOOZED_VERSION_KEY);
    } catch (_) {}
}

/**
 * Executa o processo controlado e seguro de atualização da aplicação:
 * 1. Notifica abas irmãs que a atualização começou.
 * 2. Atualiza Service Workers ativos, instruindo skipWaiting.
 * 3. Limpa caches obsoletos do Cache Storage (preservando cookies, sessão e dados de usuário).
 * 4. Recarrega a aplicação de forma limpa garantindo novos assets.
 */
export async function executeAppUpdate(remoteData = null) {
    try {
        broadcastChannel?.postMessage({ 
            type: 'VERSION_UPDATE_TRIGGERED',
            remote: remoteData 
        });
    } catch (_) {}

    // Registra no sessionStorage o build que estamos aplicando
    if (remoteData?.build) {
        try {
            sessionStorage.setItem('compositor_recently_applied_build', remoteData.build);
        } catch (_) {}
    }

    // 1. Service Worker: Forçar verificação de nova versão e skipWaiting
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
            const registrations = await navigator.serviceWorker.getRegistrations();
            
            for (const reg of registrations) {
                try {
                    await reg.update();
                } catch (_) {}

                // Notifica worker em waiting para assumir controle imediatamente
                if (reg.waiting) {
                    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                }

                // Se houver um worker instalando, escuta o momento em que passar a installed/waiting
                if (reg.installing) {
                    reg.installing.addEventListener('statechange', (e) => {
                        if (e.target && e.target.state === 'installed') {
                            if (reg.waiting) {
                                reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                            }
                        }
                    });
                }

                // Dispara limpeza de caches antigos no worker ativo
                if (reg.active) {
                    reg.active.postMessage({ type: 'CLEAR_OLD_CACHES' });
                }
            }
        } catch (swErr) {
            console.warn('[AppUpdate] Aviso no Service Worker:', swErr);
        }
    }

    // 2. Limpeza do Cache Storage (apaga apenas caches estáticos do SW, NÃO afeta cookies/sessão)
    if (typeof window !== 'undefined' && 'caches' in window) {
        try {
            const cacheKeys = await caches.keys();
            await Promise.all(
                cacheKeys.map((key) => caches.delete(key))
            );
        } catch (cacheErr) {
            console.warn('[AppUpdate] Aviso na limpeza de caches:', cacheErr);
        }
    }

    // 3. Notificar conclusão para outras abas
    try {
        broadcastChannel?.postMessage({ 
            type: 'VERSION_UPDATE_COMPLETED',
            remote: remoteData 
        });
    } catch (_) {}

    // 4. Limpa marcas de adiamento
    clearSnooze();

    // 5. Recarrega a janela garantindo que o navegador busque HTML novo sem cache
    setTimeout(() => {
        try {
            const currentUrl = new URL(window.location.href);
            currentUrl.searchParams.set('_upd', Date.now().toString());
            window.location.replace(currentUrl.toString());
        } catch (_) {
            window.location.reload();
        }
    }, 200);
}

/**
 * Cria um listener para canais de broadcast e sincronização entre abas.
 */
export function subscribeToAppUpdates(onMessage) {
    if (!broadcastChannel) return () => {};

    const handler = (event) => {
        if (event && event.data) {
            onMessage(event.data);
        }
    };

    broadcastChannel.addEventListener('message', handler);
    return () => {
        try {
            broadcastChannel.removeEventListener('message', handler);
        } catch (_) {}
    };
}

export function broadcastNewVersion(remoteVersion) {
    try {
        broadcastChannel?.postMessage({
            type: 'NEW_VERSION_AVAILABLE',
            remote: remoteVersion,
        });
    } catch (_) {}
}

export { CHECK_INTERVAL_MS, THROTTLE_MIN_INTERVAL_MS };

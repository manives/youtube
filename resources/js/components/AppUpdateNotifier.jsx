import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    getLocalVersion,
    fetchRemoteVersion,
    isNewVersionAvailable,
    isUpdateSnoozed,
    snoozeUpdate,
    executeAppUpdate,
    subscribeToAppUpdates,
    broadcastNewVersion,
    CHECK_INTERVAL_MS,
    THROTTLE_MIN_INTERVAL_MS,
} from '@/Services/appVersionService';

export default function AppUpdateNotifier() {
    const [isAvailable, setIsAvailable] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);
    const [updatedInOtherTab, setUpdatedInOtherTab] = useState(false);
    const [remoteData, setRemoteData] = useState(null);

    const lastCheckTimeRef = useRef(0);
    const checkingRef = useRef(false);

    // Limpa parâmetro temporário de cache-buster da URL (_upd) se presente
    useEffect(() => {
        if (typeof window !== 'undefined' && window.location.search.includes('_upd=')) {
            try {
                const cleanUrl = new URL(window.location.href);
                cleanUrl.searchParams.delete('_upd');
                window.history.replaceState({}, document.title, cleanUrl.pathname + (cleanUrl.search ? cleanUrl.search : '') + cleanUrl.hash);
            } catch (_) {}
        }
    }, []);

    // Função central de checagem
    const checkForUpdates = useCallback(async (forced = false) => {
        if (checkingRef.current) return;

        const now = Date.now();
        if (!forced && now - lastCheckTimeRef.current < THROTTLE_MIN_INTERVAL_MS) {
            return;
        }

        checkingRef.current = true;
        lastCheckTimeRef.current = now;

        try {
            const remote = await fetchRemoteVersion();
            if (!remote) {
                checkingRef.current = false;
                return;
            }

            const local = getLocalVersion();
            const hasUpdate = isNewVersionAvailable(remote, local);

            if (hasUpdate) {
                setRemoteData(remote);
                // Notifica outras abas abertas
                broadcastNewVersion(remote);

                if (!isUpdateSnoozed(remote.build)) {
                    setIsAvailable(true);
                    setIsDismissed(false);
                }
            } else {
                setIsAvailable(false);
            }
        } catch (_) {
        } finally {
            checkingRef.current = false;
        }
    }, []);

    useEffect(() => {
        // 1. Checagem inicial retardada (8 segundos após carregar para não competir com render inicial)
        const initialTimer = setTimeout(() => {
            checkForUpdates(false);
        }, 8000);

        // 2. Intervalo periódico (a cada 5 minutos)
        const periodicInterval = setInterval(() => {
            checkForUpdates(false);
        }, CHECK_INTERVAL_MS);

        // 3. Checagem ao recuperar foco ou alternar para a aba
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                checkForUpdates(false);
            }
        };

        const handleFocus = () => {
            checkForUpdates(false);
        };

        window.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleFocus);

        // 4. Sincronização entre múltiplas abas abertas
        const unsubscribe = subscribeToAppUpdates((message) => {
            if (!message || !message.type) return;

            const local = getLocalVersion();

            if (message.type === 'NEW_VERSION_AVAILABLE') {
                // Valida se a versão anunciada é realmente mais nova que o build local desta aba
                if (message.remote && isNewVersionAvailable(message.remote, local)) {
                    setRemoteData(message.remote);
                    if (!isUpdateSnoozed(message.remote?.build)) {
                        setIsAvailable(true);
                        setIsDismissed(false);
                    }
                } else {
                    // Já estamos nessa versão ou mais recente
                    setIsAvailable(false);
                }
            } else if (message.type === 'VERSION_UPDATE_TRIGGERED') {
                // Outra aba está atualizando
            } else if (message.type === 'VERSION_UPDATE_COMPLETED') {
                // Outra aba completou a atualização.
                // Verifica se esta aba realmente ainda precisa atualizar
                if (message.remote && isNewVersionAvailable(message.remote, local)) {
                    setUpdatedInOtherTab(true);
                    setIsAvailable(true);
                    setIsDismissed(false);
                } else {
                    setIsAvailable(false);
                }
            } else if (message.type === 'UPDATE_SNOOZED') {
                setIsDismissed(true);
            }
        });

        return () => {
            clearTimeout(initialTimer);
            clearInterval(periodicInterval);
            window.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleFocus);
            unsubscribe();
        };
    }, [checkForUpdates]);

    // Ação: Atualizar Agora
    const handleUpdateNow = async () => {
        if (isUpdating) return;
        setIsUpdating(true);
        try {
            await executeAppUpdate(remoteData);
        } catch (err) {
            console.error('[AppUpdateNotifier] Falha na atualização:', err);
            setIsUpdating(false);
        }
    };

    // Ação: Depois (Adiar por 30 minutos)
    const handleSnooze = () => {
        setIsDismissed(true);
        snoozeUpdate(remoteData?.build);
    };

    if (!isAvailable || isDismissed) {
        return null;
    }

    return (
        <aside
            aria-label="Aviso de atualização da aplicação"
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[999999] w-[92%] max-w-lg animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-auto"
        >
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:py-3.5 bg-slate-900/95 backdrop-blur-md text-white border border-purple-500/40 rounded-2xl shadow-2xl shadow-purple-950/40">
                {/* Ícone e Texto */}
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0 shadow-inner">
                        {isUpdating ? (
                            <i className="fas fa-spinner fa-spin text-sm text-purple-400"></i>
                        ) : updatedInOtherTab ? (
                            <i className="fas fa-rotate text-sm text-emerald-400 animate-spin-slow"></i>
                        ) : (
                            <i className="fas fa-cloud-arrow-down text-sm text-purple-400"></i>
                        )}
                    </div>

                    <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
                            {updatedInOtherTab 
                                ? 'Nova versão ativada em outra aba.' 
                                : 'Uma nova versão do Compositor.top está disponível.'
                            }
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                            {updatedInOtherTab
                                ? 'Recarregue esta aba para sincronizar.'
                                : 'Atualize para carregar os recursos mais recentes.'
                            }
                        </p>
                    </div>
                </div>

                {/* Botões de Ação */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {!updatedInOtherTab && (
                        <button
                            type="button"
                            onClick={handleSnooze}
                            disabled={isUpdating}
                            className="px-2.5 py-1.5 text-[11px] sm:text-xs font-medium text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        >
                            Depois
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleUpdateNow}
                        disabled={isUpdating}
                        className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-95 rounded-xl shadow-md shadow-purple-900/30 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {isUpdating ? (
                            <>
                                <i className="fas fa-circle-notch fa-spin text-[10px]"></i>
                                <span>Atualizando...</span>
                            </>
                        ) : (
                            <>
                                <i className="fas fa-rotate-right text-[10px]"></i>
                                <span>{updatedInOtherTab ? 'Sincronizar' : 'Atualizar agora'}</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </aside>
    );
}

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Swal from 'sweetalert2';

const PLATFORMS = [
    {
        id: 'instagram',
        name: 'Instagram',
        icon: 'fab fa-instagram',
        color: 'from-pink-500 via-purple-500 to-orange-400',
        textColor: 'text-pink-600',
        bgColor: 'bg-pink-50',
        borderColor: 'border-pink-200',
        badgeColor: 'bg-gradient-to-r from-pink-500 to-purple-600 text-white',
        desc: 'Reels, Posts e Stories automáticos de lançamentos',
    },
    {
        id: 'tiktok',
        name: 'TikTok',
        icon: 'fab fa-tiktok',
        color: 'from-neutral-900 to-neutral-700',
        textColor: 'text-neutral-900',
        bgColor: 'bg-neutral-100',
        borderColor: 'border-neutral-200',
        badgeColor: 'bg-neutral-900 text-white',
        desc: 'Vídeos curtos e áudios virais de suas obras',
    },
    {
        id: 'facebook',
        name: 'Facebook',
        icon: 'fab fa-facebook-f',
        color: 'from-blue-600 to-blue-500',
        textColor: 'text-blue-600',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        badgeColor: 'bg-blue-600 text-white',
        desc: 'Páginas e perfis oficiais com links diretos',
    },
    {
        id: 'twitter',
        name: 'X (Twitter)',
        icon: 'fab fa-x-twitter',
        color: 'from-slate-900 to-slate-800',
        textColor: 'text-slate-900',
        bgColor: 'bg-slate-100',
        borderColor: 'border-slate-200',
        badgeColor: 'bg-slate-900 text-white',
        desc: 'Tweets de anúncios e novidades em tempo real',
    },
    {
        id: 'youtube',
        name: 'YouTube',
        icon: 'fab fa-youtube',
        color: 'from-red-600 to-red-500',
        textColor: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        badgeColor: 'bg-red-600 text-white',
        desc: 'Divulgação de clipes e trechos em Shorts',
    },
];

// Componente para renderizar os ícones das redes com fallback oficial em SVG para o X (Twitter),
// garantindo que apareça perfeitamente independentemente de versão ou cache de fontes
function PlatformIcon({ platform, className = "", svgSize = "w-5 h-5" }) {
    const platformId = typeof platform === 'string' ? platform : (platform?.id || platform?.name?.toLowerCase());

    if (platformId === 'twitter' || platformId === 'x') {
        return (
            <svg
                viewBox="0 0 298 272"
                className={`${svgSize} fill-current inline-block shrink-0`}
                fill="currentColor"
                aria-hidden="true"
            >
                <path
                    d="M98.744 6.25C101.448 9.688 115.915 28.803 130.892 48.729C145.87 68.656 158.504 85.193 158.968 85.48C159.824 86.009 165.491 79.861 188.052 53.928C194.956 45.993 208.372 30.612 217.867 19.75L235.13 0H257.565C269.904 0 280 0.355 280 0.789C280 1.223 271.38 11.46 260.844 23.539C250.309 35.617 228.259 60.887 211.844 79.694C195.43 98.5 182 114.498 182 115.244C182 115.99 187.749 124.228 194.776 133.55C201.803 142.873 226.855 176.15 250.449 207.5C274.042 238.85 294.393 265.772 295.673 267.327C296.953 268.881 298 270.569 298 271.077C298 271.628 279.475 272 252.061 272H206.122L179.344 236.75C164.617 217.362 148.55 196.213 143.64 189.75C138.73 183.287 134.392 178 133.999 178C133.028 178 125.002 187.027 85.991 232C67.623 253.175 52.124 270.831 51.548 271.235C49.93 272.369 5.774 272.173 6.167 271.033C6.35 270.5 13.295 262.288 21.599 252.783C29.904 243.277 43.563 227.625 51.953 218C60.343 208.375 69.573 197.8 72.464 194.5C103.109 159.522 110.231 151.288 110.956 150C111.571 148.906 108.102 143.632 98.128 130.5C79.359 105.787 42.503 57.348 30.031 41C9.865 14.567 0 1.317 0 0.663C0 0.299 21.111 0 46.914 0H93.828L98.744 6.25ZM54.405 27.149C54.186 27.505 72.681 52.255 95.504 82.149C118.327 112.042 155.473 160.688 178.052 190.25L219.103 244H231.159C240.392 244 243.102 243.707 242.734 242.75C242.277 241.558 221.415 213.697 179.274 158C168.663 143.975 148.113 116.75 133.609 97.5C119.104 78.25 101.288 54.625 94.017 45L80.797 27.5L67.8 27C60.652 26.725 54.624 26.792 54.405 27.149Z"
                    fillRule="evenodd"
                    clipRule="evenodd"
                    fill="currentColor"
                />
            </svg>
        );
    }

    const iconClass = typeof platform === 'string'
        ? (PLATFORMS.find(p => p.id === platform)?.icon || 'fas fa-share-alt')
        : (platform?.icon || 'fas fa-share-alt');

    return <i className={`${iconClass} ${className}`}></i>;
}

export default function SocialConnectionCard({ initialConnections = [] }) {
    const [connections, setConnections] = useState(initialConnections);
    const [loading, setLoading] = useState(false);
    const [actionLoadingId, setActionLoadingId] = useState(null);
    const [showConnectModal, setShowConnectModal] = useState(false);
    const [connectingPlatform, setConnectingPlatform] = useState(null);

    // Toast helper
    const showToast = (icon, title) => {
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3500,
            timerProgressBar: true,
        });
        Toast.fire({ icon, title });
    };

    // Buscar conexões atualizadas via API
    const fetchConnections = async () => {
        setLoading(true);
        try {
            const res = await window.axios.get('/api/social-connections/me');
            if (res.data?.connections) {
                setConnections(res.data.connections);
            }
        } catch (err) {
            console.error('Erro ao buscar conexões sociais:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!initialConnections || initialConnections.length === 0) {
            fetchConnections();
        }
    }, []);

    // Conectar rede social via Plataforma
    const handleConnect = async (platformId) => {
        setConnectingPlatform(platformId);
        try {
            const res = await window.axios.post('/api/social-connections/connect', {
                platform: platformId,
                return_to: window.location.pathname,
            });

            if (res.data?.authUrl) {
                window.location.href = res.data.authUrl;
            } else {
                throw new Error('URL de autorização não retornada');
            }
        } catch (err) {
            console.error('Erro ao iniciar conexão:', err);
            const msg = err.response?.data?.message || err.message || 'Falha ao conectar';
            Swal.fire({
                icon: 'error',
                title: 'Não foi possível conectar',
                text: msg,
                confirmButtonColor: '#4f46e5',
            });
            setConnectingPlatform(null);
        }
    };

    // Alternar publicação automatizada (toggle)
    const handleToggle = async (connection) => {
        setActionLoadingId(connection.id);
        const nextState = !connection.auto_publish_enabled;

        // Otimistic update
        setConnections(prev => prev.map(c => c.id === connection.id ? { ...c, auto_publish_enabled: nextState } : c));

        try {
            const res = await window.axios.patch(`/api/social-connections/${connection.id}/toggle`, {
                auto_publish_enabled: nextState,
            });

            if (res.data?.connection) {
                setConnections(prev => prev.map(c => c.id === connection.id ? res.data.connection : c));
            }

            showToast(
                nextState ? 'success' : 'info',
                res.data?.message || (nextState ? 'Publicação automática ativada!' : 'Publicação automática pausada.')
            );
        } catch (err) {
            console.error('Erro ao alternar publicação:', err);
            // Reverter
            setConnections(prev => prev.map(c => c.id === connection.id ? { ...c, auto_publish_enabled: !nextState } : c));
            showToast('error', 'Falha ao atualizar publicação automatizada.');
        } finally {
            setActionLoadingId(null);
        }
    };

    // Desconectar rede social com modal de confirmação
    const handleDisconnect = async (connection) => {
        const platformObj = PLATFORMS.find(p => p.id === connection.platform) || { name: connection.platform };

        const result = await Swal.fire({
            title: `Desconectar ${platformObj.name}?`,
            html: `
                <div class="text-left text-sm text-slate-600 space-y-2">
                    <p>Ao desconectar a conta <strong>${connection.profile_handle}</strong>:</p>
                    <ul class="list-disc pl-5 space-y-1 text-slate-500">
                        <li>Todas as postagens <strong>agendadas</strong> para esta conta serão <strong>canceladas imediatamente</strong>.</li>
                        <li>A plataforma não terá mais autorização para realizar publicações.</li>
                        <li>Você pode reconectar sua conta a qualquer momento.</li>
                    </ul>
                </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-unlink mr-1.5"></i> Sim, desconectar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            reverseButtons: true,
            focusCancel: true,
            customClass: {
                popup: 'rounded-3xl shadow-xl',
                confirmButton: 'rounded-xl font-bold px-5 py-2.5',
                cancelButton: 'rounded-xl font-bold px-5 py-2.5',
            }
        });

        if (!result.isConfirmed) return;

        setActionLoadingId(connection.id);
        try {
            const res = await window.axios.delete(`/api/social-connections/${connection.id}`);
            // Remover da lista
            setConnections(prev => prev.filter(c => c.id !== connection.id));
            Swal.fire({
                icon: 'success',
                title: 'Conta desconectada',
                text: res.data?.message || 'Sua rede social foi desvinculada e os envios pendentes foram cancelados.',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-3xl' }
            });
        } catch (err) {
            console.error('Erro ao desconectar:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro ao desconectar',
                text: err.response?.data?.message || 'Não foi possível desconectar a conta.',
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setActionLoadingId(null);
        }
    };

    // Contas ativas ou pausadas (excluindo revocadas)
    const activeConnections = connections.filter(c => c.status !== 'revoked');
    const hasConnections = activeConnections.length > 0;

    return (
        <div className="bg-white rounded-[32px] sm:rounded-[36px] p-5 sm:p-7 border border-slate-100 shadow-sm shadow-slate-200/50 mb-6 transition-all duration-300 relative overflow-hidden">
            {/* Header: Title + Subtitle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-5 border-b border-slate-100">
                <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-md shadow-indigo-200 shrink-0">
                        <i className="fas fa-bullhorn text-xl"></i>
                    </div>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                                Conexões & Publicação Automática
                            </h2>
                            {hasConnections ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                    {activeConnections.length} conectada{activeConnections.length > 1 ? 's' : ''}
                                </span>
                            ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-500">
                                    Não conectado
                                </span>
                            )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 font-medium mt-0.5">
                            Autorize a plataforma a divulgar lançamentos no seu feed. Você mantém o controle total para pausar ou revogar.
                        </p>
                    </div>
                </div>

                {hasConnections && (
                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                        <button
                            onClick={fetchConnections}
                            disabled={loading}
                            title="Sincronizar redes sociais com a plataforma"
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-2xl text-xs font-bold transition-all border border-slate-200 cursor-pointer disabled:opacity-60"
                        >
                            <i className={`fas fa-sync-alt ${loading ? 'fa-spin text-indigo-600' : ''}`}></i>
                            <span className="hidden sm:inline">Sincronizar</span>
                        </button>
                        <button
                            onClick={() => setShowConnectModal(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 border border-slate-200 hover:border-indigo-200 rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                            <i className="fas fa-plus text-indigo-500"></i>
                            Conectar outra rede
                        </button>
                    </div>
                )}
            </div>

            {/* ESTADO 1: SEM CONEXÃO */}
            {!hasConnections ? (
                <div className="bg-gradient-to-br from-slate-50 via-indigo-50/30 to-violet-50/40 rounded-3xl p-6 sm:p-8 border border-indigo-100/60 relative overflow-hidden">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                        <div className="md:col-span-8 space-y-3">
                            <div className="flex items-center gap-2 text-indigo-600 font-black text-sm tracking-wide uppercase">
                                <i className="fas fa-sparkles"></i> Potencialize seus Lançamentos
                            </div>
                            <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-snug">
                                Conecte suas redes para postagens automáticas administradas pela plataforma
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed">
                                Ao autorizar, nossa equipe administrativa pode disparar novidades, prévias e lançamentos musicais diretamente nas suas redes sociais vinculadas, ampliando o alcance do seu catálogo.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                                <div className="bg-white/80 backdrop-blur-xs p-3 rounded-2xl border border-slate-100 shadow-2xs flex items-center gap-2.5 text-xs font-semibold text-slate-700">
                                    <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                        <i className="fas fa-shield-alt text-xs"></i>
                                    </div>
                                    <span>Segurança oficial via OAuth da Plataforma</span>
                                </div>
                                <div className="bg-white/80 backdrop-blur-xs p-3 rounded-2xl border border-slate-100 shadow-2xs flex items-center gap-2.5 text-xs font-semibold text-slate-700">
                                    <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                                        <i className="fas fa-pause text-xs"></i>
                                    </div>
                                    <span>Pause envios quando quiser</span>
                                </div>
                                <div className="bg-white/80 backdrop-blur-xs p-3 rounded-2xl border border-slate-100 shadow-2xs flex items-center gap-2.5 text-xs font-semibold text-slate-700">
                                    <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                                        <i className="fas fa-rocket text-xs"></i>
                                    </div>
                                    <span>Mais visualizações e ouvintes</span>
                                </div>
                            </div>
                        </div>

                        <div className="md:col-span-4 flex flex-col items-center justify-center gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm text-center">
                            <div className="flex items-center justify-center -space-x-2">
                                <div className="w-10 h-10 rounded-full bg-pink-500 text-white flex items-center justify-center shadow-md ring-2 ring-white">
                                    <PlatformIcon platform="instagram" className="text-lg" />
                                </div>
                                <div className="w-10 h-10 rounded-full bg-neutral-900 text-white flex items-center justify-center shadow-md ring-2 ring-white">
                                    <PlatformIcon platform="tiktok" className="text-lg" />
                                </div>
                                <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md ring-2 ring-white">
                                    <PlatformIcon platform="facebook" className="text-lg" />
                                </div>
                                <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md ring-2 ring-white">
                                    <PlatformIcon platform="twitter" svgSize="w-4 h-4" />
                                </div>
                            </div>

                            <div>
                                <h4 className="text-sm font-bold text-slate-800">Pronto para começar?</h4>
                                <p className="text-xs text-slate-400 mt-0.5">Leva menos de 1 minuto</p>
                            </div>

                            <button
                                onClick={() => setShowConnectModal(true)}
                                className="w-full py-3 px-5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold rounded-2xl shadow-md shadow-indigo-200 hover:shadow-lg transition-all flex items-center justify-center gap-2 text-sm active:scale-95"
                            >
                                <i className="fas fa-plug"></i>
                                Conectar Rede Social
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                /* ESTADO 2: CONECTADO */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {activeConnections.map((connection) => {
                        const platform = PLATFORMS.find(p => p.id === connection.platform) || {
                            name: connection.platform,
                            icon: 'fas fa-share-alt',
                            textColor: 'text-indigo-600',
                            bgColor: 'bg-indigo-50',
                            borderColor: 'border-indigo-100',
                            badgeColor: 'bg-indigo-600 text-white',
                        };

                        const isPaused = !connection.auto_publish_enabled;
                        const isExpired = connection.status === 'expired_token';
                        const isBusy = actionLoadingId === connection.id;

                        return (
                            <div
                                key={connection.id}
                                className={`rounded-3xl p-5 border transition-all duration-300 relative flex flex-col justify-between ${
                                    isPaused
                                        ? 'bg-slate-50/70 border-slate-200'
                                        : isExpired
                                        ? 'bg-rose-50/40 border-rose-200'
                                        : 'bg-white border-slate-200/90 shadow-sm hover:shadow-md'
                                }`}
                            >
                                {/* Top: Avatar + Handle + Platform Icon + Status */}
                                <div>
                                    <div className="flex items-start justify-between gap-3 mb-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            {/* Avatar com badge da rede social */}
                                            <div className="relative shrink-0">
                                                {connection.profile_avatar_url ? (
                                                    <img
                                                        src={connection.profile_avatar_url}
                                                        alt={connection.profile_handle}
                                                        className="w-13 h-13 rounded-2xl object-cover border-2 border-white shadow-xs"
                                                    />
                                                ) : (
                                                    <div className="w-13 h-13 rounded-2xl bg-indigo-100 text-indigo-700 font-black text-lg flex items-center justify-center border-2 border-white shadow-xs">
                                                        {(connection.profile_handle || '@').replace('@', '').charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                                <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-lg ${platform.badgeColor} flex items-center justify-center shadow-xs text-xs`}>
                                                    <PlatformIcon platform={platform} svgSize="w-3 h-3" className="text-xs" />
                                                </div>
                                            </div>

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <h4 className="font-black text-slate-800 text-base truncate">
                                                        {connection.profile_handle}
                                                    </h4>
                                                </div>
                                                <p className="text-xs font-semibold text-slate-400 capitalize flex items-center gap-1">
                                                    <span>{platform.name}</span>
                                                    <span className="text-[10px] text-slate-300">•</span>
                                                    <span className="text-[11px] font-normal text-slate-400">
                                                        {connection.user_role}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>

                                        {/* Badge de status */}
                                        <div>
                                            {isExpired ? (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-100 text-rose-700 border border-rose-200">
                                                    <i className="fas fa-exclamation-triangle text-[10px]"></i> Token Expirado
                                                </span>
                                            ) : isPaused ? (
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Pausado
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Ativo
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Feedback de postagem automática */}
                                    <div className="my-3 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-slate-700">Publicação Automatizada</span>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={connection.auto_publish_enabled}
                                                    disabled={isBusy || isExpired}
                                                    onChange={() => handleToggle(connection)}
                                                    className="sr-only peer"
                                                />
                                                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                                            </label>
                                        </div>
                                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                                            {connection.auto_publish_enabled
                                                ? 'Campanhas dos administradores serão postadas automaticamente.'
                                                : 'Postagens automáticas pausadas. Nenhum disparo será feito.'}
                                        </p>
                                    </div>
                                </div>

                                {/* Bottom Controls: Reconnect se expirado OU Desconectar */}
                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                    {isExpired ? (
                                        <button
                                            onClick={() => handleConnect(connection.platform)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
                                        >
                                            <i className="fas fa-sync-alt"></i> Reconectar Conta
                                        </button>
                                    ) : (
                                        <span className="text-[11px] text-slate-400">
                                            Vínculo seguro ativo
                                        </span>
                                    )}

                                    <button
                                        onClick={() => handleDisconnect(connection)}
                                        disabled={isBusy}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold transition-all ml-auto"
                                    >
                                        <i className="fas fa-unlink text-[11px]"></i>
                                        Desconectar
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* MODAL: SELETOR DE PLATAFORMA PARA CONECTAR */}
            {showConnectModal && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
                    onClick={(e) => { if (e.target === e.currentTarget) setShowConnectModal(false); }}
                >
                    <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                                    <i className="fas fa-share-alt"></i>
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 text-lg">Conectar Rede Social</h3>
                                    <p className="text-xs text-slate-400">Escolha a plataforma para vincular</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowConnectModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-all cursor-pointer"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {activeConnections.length >= 2 && (
                            <div className="mt-4 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-2.5 text-xs text-amber-800">
                                <i className="fas fa-info-circle text-amber-600 mt-0.5 text-sm shrink-0"></i>
                                <span>
                                    Você já possui <strong>{activeConnections.length} contas conectadas</strong> (limite do plano). Para conectar outra plataforma, desconecte uma das contas ativas primeiro ou faça upgrade na Zernio.
                                </span>
                            </div>
                        )}

                        <div className="space-y-2.5 my-5">
                            {PLATFORMS.map((platform) => {
                                const isConnecting = connectingPlatform === platform.id;
                                return (
                                    <button
                                        key={platform.id}
                                        disabled={Boolean(connectingPlatform)}
                                        onClick={() => handleConnect(platform.id)}
                                        className="w-full p-3.5 rounded-2xl border border-slate-200/80 hover:border-indigo-400 hover:bg-slate-50 transition-all flex items-center justify-between text-left group active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`w-11 h-11 rounded-xl ${platform.bgColor} ${platform.textColor} flex items-center justify-center text-xl shrink-0 group-hover:scale-105 transition-transform`}>
                                                <PlatformIcon platform={platform} svgSize="w-5 h-5" className="text-xl" />
                                            </div>
                                            <div>
                                                <h4 className="font-black text-slate-800 text-sm">{platform.name}</h4>
                                                <p className="text-xs text-slate-400">{platform.desc}</p>
                                            </div>
                                        </div>

                                        <div className="text-slate-300 group-hover:text-indigo-600 transition-colors">
                                            {isConnecting ? (
                                                <i className="fas fa-spinner fa-spin text-indigo-600"></i>
                                            ) : (
                                                <i className="fas fa-chevron-right text-xs"></i>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] text-slate-500 flex items-start gap-2">
                            <i className="fas fa-info-circle text-indigo-500 mt-0.5 shrink-0"></i>
                            <span>Você será redirecionado para autorizar o acesso de forma segura através do protocolo oficial da rede social.</span>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

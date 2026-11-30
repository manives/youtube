import React, { useState, useEffect } from 'react';
import webPushService from '@/Services/webPushService';
import Swal from 'sweetalert2';

export default function WebPushSettingsCard() {
    const [isSupported, setIsSupported] = useState(true);
    const [permission, setPermission] = useState('default');
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [devicesCount, setDevicesCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [testLoading, setTestLoading] = useState(false);
    const [showPreferences, setShowPreferences] = useState(false);

    const [preferences, setPreferences] = useState({
        wallet_verified: true,
        identity_verified: true,
        new_opportunity: true,
        new_message: true,
        music_approved: true,
        profile_view: true,
        platform_news: true,
    });

    const checkStatus = async () => {
        if (!webPushService.isSupported()) {
            setIsSupported(false);
            return;
        }

        setPermission(webPushService.getPermissionState());

        try {
            const isLocalSubscribed = await webPushService.isCurrentDeviceSubscribed();
            const data = await webPushService.getStatus();
            setIsSubscribed(isLocalSubscribed);
            setDevicesCount(data.subscriptions_count || 0);
            if (data.preferences) {
                setPreferences(data.preferences);
            }
        } catch (err) {
            console.error('Erro ao verificar status do push:', err);
        }
    };

    useEffect(() => {
        checkStatus();
    }, []);

    const handleSubscribe = async () => {
        setLoading(true);
        try {
            await webPushService.subscribe();
            setIsSubscribed(true);
            setPermission('granted');
            await checkStatus();

            Swal.fire({
                title: 'Notificações Ativadas! 🎉',
                text: 'Você receberá alertas importantes da plataforma mesmo quando o site estiver fechado.',
                icon: 'success',
                confirmButtonText: 'Ótimo!',
                customClass: {
                    popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                    confirmButton: 'bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:bg-emerald-700 transition-all',
                },
                buttonsStyling: false,
            });
        } catch (err) {
            console.error(err);
            Swal.fire({
                title: 'Permissão Necessária',
                text: err.message || 'Erro ao registrar notificações.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Ver Passo a Passo (Dicas)',
                cancelButtonText: 'Fechar',
                customClass: {
                    popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                    confirmButton: 'bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold text-xs shadow-md hover:bg-indigo-700 transition-all',
                    cancelButton: 'bg-slate-100 text-slate-700 px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-slate-200 transition-all ml-2',
                },
                buttonsStyling: false,
            }).then((result) => {
                if (result.isConfirmed) {
                    window.dispatchEvent(new CustomEvent('openPushPermissionGuideModal'));
                }
            });
        } finally {
            setLoading(false);
        }
    };


    const handleUnsubscribe = async () => {
        setLoading(true);
        try {
            await webPushService.unsubscribe();
            setIsSubscribed(false);
            await checkStatus();
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleTestPush = async () => {
        setTestLoading(true);
        try {
            const res = await webPushService.testPush();
            Swal.fire({
                title: 'Notificação Enviada! 🔔',
                text: res.message || 'Verifique se o seu navegador exibiu o alerta nativo.',
                icon: 'info',
                confirmButtonText: 'Confirmar',
                customClass: {
                    popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                    confirmButton: 'bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:bg-emerald-700 transition-all',
                },
                buttonsStyling: false,
            });
        } catch (err) {
            Swal.fire({
                title: 'Erro no Teste',
                text: err.response?.data?.message || err.message || 'Falha ao disparar teste.',
                icon: 'warning',
                confirmButtonText: 'Ok',
                customClass: {
                    popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                    confirmButton: 'bg-slate-900 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:bg-slate-800 transition-all',
                },
                buttonsStyling: false,
            });
        } finally {
            setTestLoading(false);
        }
    };

    const handleTogglePreference = async (key) => {
        const updated = {
            ...preferences,
            [key]: !preferences[key],
        };
        setPreferences(updated);

        try {
            await webPushService.updatePreferences(updated);
        } catch (err) {
            console.error('Erro ao salvar preferência:', err);
        }
    };

    const PREF_OPTIONS = [
        { key: 'wallet_verified', label: 'Carteira e Autenticidade', desc: 'Alertas quando alguém escanear seu QR Code CMP', icon: 'fas fa-shield-halved', color: 'text-emerald-500' },
        { key: 'new_opportunity', label: 'Oportunidades e Demandas', desc: 'Novos projetos e oportunidades para seu perfil', icon: 'fas fa-sparkles', color: 'text-amber-500' },
        { key: 'new_message', label: 'Mensagens e Suporte', desc: 'Respostas de chamados e avisos diretos', icon: 'fas fa-comment-alt-lines', color: 'text-blue-500' },
        { key: 'music_approved', label: 'Músicas e Obras', desc: 'Aprovações de curadoria e novidades das faixas', icon: 'fas fa-music', color: 'text-purple-500' },
        { key: 'profile_view', label: 'Visualizações de Perfil', desc: 'Visitas recebidas na sua vitrine pública', icon: 'fas fa-eye', color: 'text-indigo-500' },
        { key: 'platform_news', label: 'Novidades da Plataforma', desc: 'Atualizações de recursos e avisos gerais', icon: 'fas fa-bullhorn', color: 'text-rose-500' },
    ];

    if (!isSupported) {
        return (
            <div className="bg-white rounded-[32px] p-5 border border-slate-100 shadow-sm text-center">
                <div className="w-10 h-10 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-2 text-base">
                    <i className="fas fa-bell-slash"></i>
                </div>
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider mb-1">
                    Push Não Suportado
                </h4>
                <p className="text-[11px] text-slate-400">
                    Seu navegador atual não suporta Web Push Notifications nativo.
                </p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-[32px] p-5 border border-slate-100 shadow-sm space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-base flex-shrink-0 ${
                        isSubscribed ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'
                    }`}>
                        <i className="fas fa-bell"></i>
                    </div>
                    <div className="min-w-0">
                        <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider truncate">
                            Push no Navegador
                        </h4>
                        <span className="text-[11px] text-slate-500 font-medium truncate block">
                            {isSubscribed 
                                ? `${devicesCount} ${devicesCount === 1 ? 'dispositivo ativo' : 'dispositivos ativos'}` 
                                : 'Receba alertas com a aba fechada'}
                        </span>
                    </div>
                </div>

                {isSubscribed ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase tracking-wider whitespace-nowrap flex-shrink-0 shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        <span>Ativado ✓</span>
                    </span>
                ) : (
                    <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-black uppercase whitespace-nowrap flex-shrink-0">
                        Desativado
                    </span>
                )}
            </div>


            {/* Permission Denied Warning */}
            {permission === 'denied' && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-800 text-[11px] font-medium leading-relaxed">
                    <i className="fas fa-exclamation-circle mr-1.5 text-rose-600"></i>
                    A permissão de notificações está bloqueada nas configurações do seu navegador. Clique no cadeado na barra de endereços para permitir.
                </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-2 pt-1">
                {!isSubscribed ? (
                    <button
                        onClick={handleSubscribe}
                        disabled={loading}
                        className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        <i className={`fas ${loading ? 'fa-circle-notch fa-spin' : 'fa-bell'}`}></i>
                        Ativar Notificações
                    </button>
                ) : (
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={handleTestPush}
                            disabled={testLoading}
                            className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                            title="Disparar push de teste no seu navegador"
                        >
                            <i className={`fas ${testLoading ? 'fa-circle-notch fa-spin' : 'fa-paper-plane'} text-[10px]`}></i>
                            Testar Push
                        </button>

                        <button
                            onClick={handleUnsubscribe}
                            disabled={loading}
                            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                            <i className="fas fa-bell-slash text-[10px]"></i>
                            Desativar
                        </button>
                    </div>
                )}

                {/* Dicas de Como Permitir */}
                <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('openPushPermissionGuideModal'))}

                    className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 text-[11px] font-bold border border-slate-200/60 transition-all flex items-center justify-center gap-1.5"
                >
                    <i className="fas fa-lightbulb text-amber-500 text-xs"></i>
                    <span>Dicas de Como Permitir</span>
                </button>

                {/* Preferences Toggle Button */}
                <button
                    onClick={() => setShowPreferences(!showPreferences)}

                    className="w-full py-2 px-3 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 text-[11px] font-bold transition-all flex items-center justify-between mt-1"
                >
                    <span className="flex items-center gap-1.5">
                        <i className="fas fa-sliders-h text-[10px]"></i>
                        Preferências de Notificações
                    </span>
                    <i className={`fas fa-chevron-${showPreferences ? 'up' : 'down'} text-[10px]`}></i>
                </button>
            </div>

            {/* Expandable Preferences Section */}
            {showPreferences && (
                <div className="pt-3 border-t border-slate-100 space-y-2 animate-in fade-in duration-300">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                        Categorias de Alerta
                    </p>

                    <div className="space-y-1.5">
                        {PREF_OPTIONS.map((opt) => (
                            <div
                                key={opt.key}
                                onClick={() => handleTogglePreference(opt.key)}
                                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className={`w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-xs flex-shrink-0 ${opt.color}`}>
                                        <i className={opt.icon}></i>
                                    </div>
                                    <div className="min-w-0">
                                        <h5 className="text-[11px] font-bold text-slate-800 truncate">
                                            {opt.label}
                                        </h5>
                                        <p className="text-[9px] text-slate-400 truncate">
                                            {opt.desc}
                                        </p>
                                    </div>
                                </div>

                                <div className={`w-8 h-4 rounded-full transition-colors relative flex-shrink-0 p-0.5 ${
                                    preferences[opt.key] ? 'bg-emerald-500' : 'bg-slate-200'
                                }`}>
                                    <div className={`w-3 h-3 rounded-full bg-white transition-transform ${
                                        preferences[opt.key] ? 'translate-x-4' : 'translate-x-0'
                                    }`} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

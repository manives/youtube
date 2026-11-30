import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { usePage } from '@inertiajs/react';
import ModalHeader from '@/components/ModalHeader';
import QRCode from 'qrcode';
import axios from 'axios';
import webPushService from '@/Services/webPushService';
import Swal from 'sweetalert2';

export default function CarteiraModal({ user, isOpen: controlledIsOpen, onClose: controlledOnClose }) {
    const { auth } = usePage().props;
    const currentUser = user || auth?.user;

    const [isOpenInternal, setIsOpenInternal] = useState(false);
    const [copied, setCopied] = useState(false);
    const [pushLoading, setPushLoading] = useState(false);
    const [subscribing, setSubscribing] = useState(false);
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [devicesCount, setDevicesCount] = useState(0);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [validations, setValidations] = useState([]);
    const [totalValidations, setTotalValidations] = useState(0);
    const canvasRef = useRef(null);

    const isControlled = typeof controlledIsOpen !== 'undefined';
    const isOpen = isControlled ? controlledIsOpen : isOpenInternal;

    const composerCode = currentUser?.composer_code || (currentUser ? `CMP-${String(currentUser.id).padStart(5, '0')}` : '');
    const validationUrl = typeof window !== 'undefined' && currentUser ? `${window.location.origin}/carteira/validar/${composerCode}` : '';

    const prevIsOpenRef = useRef(false);
    useEffect(() => {
        if (prevIsOpenRef.current && !isOpen) {
            window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
        }
        prevIsOpenRef.current = isOpen;
    }, [isOpen]);

    const onClose = () => {
        if (controlledOnClose) {
            controlledOnClose();
        }
        setIsOpenInternal(false);
        window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
    };

    useEffect(() => {
        const handleOpen = () => setIsOpenInternal(true);
        window.addEventListener('openCarteiraModal', handleOpen);
        return () => window.removeEventListener('openCarteiraModal', handleOpen);
    }, []);

    const checkPushStatus = async () => {
        try {
            if (webPushService.isSupported()) {
                const isLocalSubscribed = await webPushService.isCurrentDeviceSubscribed();
                const st = await webPushService.getStatus();
                const userHasSubscriptions = (st.subscriptions_count || 0) > 0;

                // Se o navegador já tem permissão/inscrição local (ex: outro usuário usou este navegador anteriormente),
                // mas este usuário atual ainda não tem dispositivos vinculados na conta, auto-sincroniza a inscrição.
                if (isLocalSubscribed && !userHasSubscriptions) {
                    try {
                        await webPushService.subscribe();
                        const refreshedSt = await webPushService.getStatus();
                        setIsSubscribed(true);
                        setDevicesCount(refreshedSt.subscriptions_count || 1);
                        window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
                        return;
                    } catch (syncErr) {
                        console.warn('Auto-sync push subscription failed:', syncErr);
                    }
                }

                setIsSubscribed(isLocalSubscribed && userHasSubscriptions);
                setDevicesCount(st.subscriptions_count || 0);
            }
        } catch (e) {
            console.error('Erro ao verificar status de push na carteira:', e);
        }
    };

    const fetchHistory = async () => {
        setHistoryLoading(true);
        try {
            const res = await axios.get('/escritorio-virtual/carteira/history');
            if (res.data?.success) {
                setValidations(res.data.validations || []);
                setTotalValidations(res.data.total || 0);
            }
        } catch (err) {
            console.error('Erro ao buscar histórico de validações:', err);
        } finally {
            setHistoryLoading(false);
        }
    };

    // Renderiza o QR Code no Canvas
    useEffect(() => {
        if (isOpen && canvasRef.current && validationUrl) {
            QRCode.toCanvas(canvasRef.current, validationUrl, {
                width: 140,
                margin: 1,
                color: { dark: '#0f172a', light: '#ffffff' },
            }).catch((err) => console.error('QR Code error:', err));
        }
    }, [validationUrl, isOpen]);

    // Carrega o histórico de consultas e status de push ao abrir
    useEffect(() => {
        if (isOpen) {
            fetchHistory();
            checkPushStatus();
        }
    }, [isOpen]);

    const handleCopy = () => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(validationUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    const handleSubscribe = async () => {
        setSubscribing(true);
        try {
            await webPushService.subscribe();
            setIsSubscribed(true);
            await checkPushStatus();
            window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
            Swal.fire({
                title: 'Notificações Ativadas! 🎉',
                text: 'Este dispositivo foi conectado com sucesso. Agora você receberá alertas instantâneos sempre que seu QR Code for consultado.',
                icon: 'success',
                confirmButtonText: 'Excelente',
                customClass: {
                    popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                    confirmButton: 'bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:bg-emerald-700 transition-all',
                },
                buttonsStyling: false,
            });
        } catch (err) {
            Swal.fire({
                title: 'Permissão no Navegador',
                text: err.message || 'Por favor, autorize as notificações no seu navegador para conectar este aparelho.',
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
            setSubscribing(false);
        }
    };


    const handleTestPush = async () => {
        setPushLoading(true);
        try {
            const res = await webPushService.testPush();
            Swal.fire({
                title: 'Push Enviado! 🔔',
                text: res.message || 'Verifique se o seu dispositivo exibiu a notificação.',
                icon: 'success',
                confirmButtonText: 'OK',
                customClass: {
                    popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                    confirmButton: 'bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:bg-emerald-700 transition-all',
                },
                buttonsStyling: false,
            });
        } catch (err) {
            Swal.fire({
                title: 'Aviso de Push',
                text: err.response?.data?.message || err.message || 'Ative as notificações para receber os alertas push.',
                icon: 'info',
                confirmButtonText: 'Entendido',
                customClass: {
                    popup: 'rounded-[32px] p-6 border border-slate-100 shadow-xl',
                    confirmButton: 'bg-slate-900 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md hover:bg-slate-800 transition-all',
                },
                buttonsStyling: false,
            });
        } finally {
            setPushLoading(false);
        }
    };

    if (!isOpen || !currentUser) return null;


    return createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                onClick={onClose}
                aria-hidden="true"
            />

            {/* Modal Body */}
            <div 
                className="relative bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-300 border border-slate-100"
                role="dialog"
                aria-modal="true"
            >
                <ModalHeader
                    title="Carteira Digital do Compositor"
                    subtitle="Credencial oficial de identidade musical e validação de autenticidade."
                    icon="fas fa-id-card"
                    iconBgColor="bg-emerald-50"
                    iconTextColor="text-emerald-600"
                    iconBorderColor="border-emerald-100/60"
                    onClose={onClose}
                />

                <div className="flex-1 overflow-y-auto px-6 sm:px-8 pb-8 space-y-6 custom-scrollbar">
                    {/* Cartão de Identidade Digital */}
                    <div className="relative rounded-[28px] overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white p-6 shadow-xl border border-slate-700/60">
                        {/* Glowing Background Orbs */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

                        {/* Top Bar */}
                        <div className="flex items-center justify-between relative z-10 mb-6">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                                    <i className="fas fa-music text-sm" />
                                </div>
                                <div>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 block">
                                        compositor.top
                                    </span>
                                    <span className="text-[11px] font-semibold text-slate-300">
                                        Identidade Musical Oficial
                                    </span>
                                </div>
                            </div>

                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[9px] font-black uppercase tracking-wider">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                Ativo & Autenticado
                            </span>
                        </div>

                        {/* Profile Info + QR Code Row */}
                        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 relative z-10">
                            {/* Profile Info */}
                            <div className="flex items-center sm:items-start gap-4 text-center sm:text-left min-w-0">
                                {currentUser.photo_url ? (
                                    <img
                                        src={currentUser.photo_url}
                                        alt={currentUser.name}
                                        className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-white/10 shadow-lg flex-shrink-0"
                                    />
                                ) : (
                                    <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center text-2xl font-black ring-4 ring-white/10 shadow-lg flex-shrink-0">
                                        {currentUser.name?.charAt(0) || 'C'}
                                    </div>
                                )}

                                <div className="min-w-0">
                                    <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">
                                        Compositor Titular
                                    </span>
                                    <h3 className="text-base sm:text-lg font-black text-white truncate">
                                        {currentUser.nome_artistico || currentUser.name}
                                    </h3>
                                    {(currentUser.cidade || currentUser.estado) ? (
                                        <p className="text-[11px] text-slate-300 truncate mt-0.5 flex items-center gap-1.5">
                                            <i className="fas fa-map-marker-alt text-emerald-400 text-[10px]" />
                                            <span>{[currentUser.cidade, currentUser.estado].filter(Boolean).join(' - ')}</span>
                                        </p>
                                    ) : (
                                        <p className="text-[11px] text-slate-400/80 truncate mt-0.5 flex items-center gap-1.5">
                                            <i className="fas fa-map-marker-alt text-emerald-400/60 text-[10px]" />
                                            <span>Brasil</span>
                                        </p>
                                    )}

                                    <div className="mt-3 inline-flex items-center gap-2">
                                        <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-mono font-black text-emerald-300">
                                            {composerCode}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* QR Code Container */}
                            <div className="flex flex-col items-center flex-shrink-0">
                                <div className="p-2.5 rounded-2xl bg-white shadow-md border border-slate-100">
                                    <canvas ref={canvasRef} className="rounded-lg w-[110px] h-[110px]" />
                                </div>
                                <span className="text-[9px] text-slate-400 font-mono font-bold mt-1.5">
                                    Escaneie para validar
                                </span>
                            </div>
                        </div>

                        {/* Card Bottom Meta */}
                        <div className="relative z-10 mt-5 pt-3.5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-slate-400">
                            <span className="truncate max-w-xs font-mono text-slate-300">
                                {validationUrl}
                            </span>
                            <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                                <i className="fas fa-shield-halved" />
                                <span>Certificado Oficial</span>
                            </div>
                        </div>
                    </div>

                    {/* Quick Action Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <button
                            onClick={handleCopy}
                            type="button"
                            className="py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 transition-all flex items-center justify-center gap-2"
                        >
                            <i className={`fas ${copied ? 'fa-check text-emerald-500' : 'fa-copy'}`} />
                            <span>{copied ? 'Link Copiado!' : 'Copiar Link'}</span>
                        </button>

                        <a
                            href={validationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-sm shadow-emerald-500/20"
                        >
                            <i className="fas fa-external-link-alt text-[10px]" />
                            <span>Validar Agora</span>
                        </a>

                        {!isSubscribed ? (
                            <button
                                onClick={handleSubscribe}
                                disabled={subscribing}
                                type="button"
                                className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-sm shadow-emerald-500/20 disabled:opacity-50"
                            >
                                <i className={`fas ${subscribing ? 'fa-circle-notch fa-spin' : 'fa-bell'} text-[11px]`} />
                                <span>{subscribing ? 'Conectando...' : 'Ativar Push'}</span>
                            </button>
                        ) : (
                            <button
                                onClick={handleTestPush}
                                disabled={pushLoading}
                                type="button"
                                className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                <i className={`fas ${pushLoading ? 'fa-circle-notch fa-spin' : 'fa-bell'} text-[10px] text-emerald-400`} />
                                <span>Testar Push</span>
                            </button>
                        )}
                    </div>

                    {/* Real-Time Push Notification Alert Banner */}
                    <div className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                        isSubscribed ? 'bg-emerald-50/70 border-emerald-100' : 'bg-amber-50/70 border-amber-100'
                    }`}>
                        <div className="flex items-start gap-3">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-sm ${
                                isSubscribed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                            }`}>
                                <i className={`fas ${isSubscribed ? 'fa-bell' : 'fa-bell-slash'}`} />
                            </div>
                            <div className="text-xs text-slate-800 leading-relaxed font-medium">
                                <strong className={`font-bold block mb-0.5 ${
                                    isSubscribed ? 'text-emerald-900' : 'text-amber-900'
                                }`}>
                                    {isSubscribed 
                                        ? `Notificações Push Ativas neste Aparelho ✓ (${devicesCount} ${devicesCount === 1 ? 'dispositivo conectado' : 'dispositivos conectados'})`
                                        : devicesCount > 0
                                            ? `Este Aparelho Não Está Conectado (${devicesCount} ${devicesCount === 1 ? 'outro dispositivo conectado' : 'outros dispositivos conectados'})`
                                            : 'Notificações Push Não Ativadas neste Aparelho'}
                                </strong>
                                {isSubscribed 
                                    ? 'Sempre que alguém escanear seu QR Code CMP, você receberá um alerta push instantâneo no navegador.'
                                    : 'Ative as notificações neste dispositivo para receber alertas em tempo real sempre que seu QR Code ou link for consultado.'}

                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new CustomEvent('openPushPermissionGuideModal'))}
                                    className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-black text-indigo-600 hover:text-indigo-800 transition-colors bg-white/80 hover:bg-white px-2.5 py-1 rounded-lg border border-indigo-100 shadow-xs"
                                >
                                    <i className="fas fa-lightbulb text-amber-500" />
                                    <span>Ver Dicas de Como Permitir no Navegador</span>
                                </button>
                            </div>
                        </div>

                        {!isSubscribed && (
                            <button
                                onClick={handleSubscribe}
                                disabled={subscribing}
                                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-[10px] uppercase tracking-wider flex-shrink-0 transition-all shadow-sm"
                            >
                                {subscribing ? 'Ativando...' : 'Ativar Agora'}
                            </button>
                        )}
                    </div>



                    {/* Validation History Section */}
                    <div className="space-y-3 pt-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                                    Histórico de Consultas
                                </h4>
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-black">
                                    {totalValidations} {totalValidations === 1 ? 'consulta' : 'consultas'}
                                </span>
                            </div>

                            <button
                                onClick={fetchHistory}
                                disabled={historyLoading}
                                className="text-[11px] font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1"
                            >
                                <i className={`fas fa-sync-alt text-[9px] ${historyLoading ? 'animate-spin' : ''}`} />
                                Atualizar
                            </button>
                        </div>

                        {historyLoading ? (
                            <div className="p-8 flex flex-col items-center justify-center gap-2">
                                <i className="fas fa-circle-notch fa-spin text-emerald-500 text-xl" />
                                <span className="text-xs text-slate-400 font-bold">Carregando consultas...</span>
                            </div>
                        ) : validations && validations.length > 0 ? (
                            <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden max-h-48 overflow-y-auto custom-scrollbar">
                                {validations.map((item) => (
                                    <div key={item.id} className="p-3 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 text-xs">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-xs flex-shrink-0">
                                                <i className="fas fa-shield-halved" />
                                            </div>
                                            <div className="min-w-0">
                                                <span className="font-bold text-slate-800 block truncate">
                                                    Identidade validada
                                                </span>
                                                <span className="text-[10px] text-slate-400">
                                                    Código: {item.composer_code}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="text-right flex-shrink-0">
                                            <span className="font-bold text-slate-700 block text-[11px]">
                                                {item.relative_time}
                                            </span>
                                            <span className="text-[9px] text-slate-400">
                                                {item.validated_at}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-6 text-center border border-dashed border-slate-200 rounded-2xl">
                                <i className="fas fa-shield-alt text-slate-300 text-xl mb-1.5" />
                                <p className="text-xs font-bold text-slate-500">
                                    Nenhuma consulta registrada ainda
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                    Apresente seu QR Code para começar a acompanhar as validações.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 sm:px-8 py-4 border-t border-slate-100 bg-slate-50/60 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="py-2.5 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs uppercase tracking-wider transition-all"
                    >
                        Fechar
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

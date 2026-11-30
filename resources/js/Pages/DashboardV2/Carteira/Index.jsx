import React, { useState, useEffect, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import QRCode from 'qrcode';
import webPushService from '@/Services/webPushService';

export default function Index({ auth, composer, validationUrl, validations, totalValidations }) {
    const [copied, setCopied] = useState(false);
    const [pushLoading, setPushLoading] = useState(false);
    const [pushMessage, setPushMessage] = useState('');
    const canvasRef = useRef(null);

    useEffect(() => {
        if (canvasRef.current && validationUrl) {
            QRCode.toCanvas(canvasRef.current, validationUrl, {
                width: 160,
                margin: 1,
                color: { dark: '#0f172a', light: '#ffffff' },
            }).catch((err) => console.error('QR Code error:', err));
        }
    }, [validationUrl]);


    const handleCopy = () => {
        if (navigator.clipboard && validationUrl) {
            navigator.clipboard.writeText(validationUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    const handleTestPush = async () => {
        setPushLoading(true);
        setPushMessage('');
        try {
            const res = await webPushService.testPush();
            setPushMessage(res.message || 'Notificação enviada com sucesso!');
        } catch (err) {
            setPushMessage(err.response?.data?.message || err.message || 'Erro ao enviar notificação.');
        } finally {
            setPushLoading(false);
        }
    };

    return (
        <AuthenticatedLayout 
            user={auth.user}
            header="Carteira Virtual"
            headerSubtitle="IDENTIDADE DIGITAL DO COMPOSITOR E HISTÓRICO DE AUTENTICIDADE."
        >
            <Head title="Carteira Virtual do Compositor — compositor.top" />

            <div className="space-y-8">
                {/* Grid: Virtual Card + QR Code */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Left: Digital Identity Card */}
                    <div className="lg:col-span-7 space-y-4">
                        <div className="relative rounded-[32px] overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white p-6 sm:p-8 shadow-2xl border border-slate-700/50">
                            {/* Decorative Background Elements */}
                            <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
                            <div className="absolute bottom-0 left-0 w-60 h-60 bg-teal-500/10 rounded-full blur-2xl pointer-events-none"></div>

                            {/* Card Top */}
                            <div className="flex items-center justify-between relative z-10 mb-8">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                                        <i className="fas fa-music text-lg"></i>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block">
                                            compositor.top
                                        </span>
                                        <span className="text-xs font-semibold text-slate-300">
                                            Cartão Oficial de Registro Autoral
                                        </span>
                                    </div>
                                </div>

                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase tracking-wider">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                    Ativo
                                </span>
                            </div>

                            {/* Card Middle: Profile */}
                            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10 mb-8">
                                {composer.photo_url ? (
                                    <img
                                        src={composer.photo_url}
                                        alt={composer.name}
                                        className="w-24 h-24 rounded-2xl object-cover ring-4 ring-white/10 shadow-xl flex-shrink-0"
                                    />
                                ) : (
                                    <div className="w-24 h-24 rounded-2xl bg-emerald-600 text-white flex items-center justify-center text-3xl font-black ring-4 ring-white/10 shadow-xl flex-shrink-0">
                                        {composer.name?.charAt(0) || 'C'}
                                    </div>
                                )}

                                <div className="text-center sm:text-left flex-1 min-w-0">
                                    <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider block">
                                        Compositor Titular
                                    </span>
                                    <h2 className="text-xl sm:text-2xl font-black text-white truncate">
                                        {composer.nome_artistico || composer.name}
                                    </h2>
                                    {(composer.cidade || composer.estado) ? (
                                        <p className="text-xs text-slate-300 truncate mt-0.5 flex items-center justify-center sm:justify-start gap-1.5">
                                            <i className="fas fa-map-marker-alt text-emerald-400 text-[11px]" />
                                            <span>{[composer.cidade, composer.estado].filter(Boolean).join(' - ')}</span>
                                        </p>
                                    ) : (
                                        <p className="text-xs text-slate-400/80 truncate mt-0.5 flex items-center justify-center sm:justify-start gap-1.5">
                                            <i className="fas fa-map-marker-alt text-emerald-400/60 text-[11px]" />
                                            <span>Brasil</span>
                                        </p>
                                    )}

                                    <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                        <div className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-mono font-bold text-emerald-300">
                                            {composer.composer_code}
                                        </div>
                                        <div className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-300 font-medium">
                                            Membro desde {composer.member_since}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Card Bottom Meta */}
                            <div className="relative z-10 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
                                <div className="flex items-center gap-2">
                                    <i className="fas fa-fingerprint text-emerald-400"></i>
                                    <span>Identificador Digital Criptografado</span>
                                </div>
                                <span className="text-[11px] font-mono text-slate-400 truncate">
                                    URL: {validationUrl}
                                </span>
                            </div>
                        </div>

                        {/* Botões de Ação Abaixo da Carteira */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            <button
                                onClick={handleCopy}
                                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white text-slate-700 text-xs font-bold border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
                            >
                                <i className={`fas ${copied ? 'fa-check text-emerald-500' : 'fa-link'}`}></i>
                                <span>{copied ? 'Link Copiado com Sucesso!' : 'Copiar Link de Validação'}</span>
                            </button>

                            <a
                                href={validationUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-emerald-600 text-white text-xs font-black uppercase tracking-wider hover:bg-emerald-700 transition-all shadow-md shadow-emerald-500/20 active:scale-[0.98] cursor-pointer"
                            >
                                <i className="fas fa-external-link-alt text-[11px]"></i>
                                <span>Validar Agora</span>
                            </a>
                        </div>
                    </div>

                    {/* Right: QR Code & Fast Validation */}
                    <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
                        <div className="bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm text-center">
                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider mb-1">
                                QR Code de Autenticidade
                            </h3>
                            <p className="text-xs text-slate-500 mb-6">
                                Apresente para artistas, produtoras ou contratantes para validação imediata da sua identidade musical.
                            </p>

                            <div className="inline-flex p-4 rounded-2xl bg-white border border-slate-100 shadow-md mb-6">
                                <canvas ref={canvasRef} className="rounded-xl" />
                            </div>

                            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs text-emerald-900 font-medium">
                                <i className="fas fa-bell text-emerald-600 mr-1.5"></i>
                                Ao ser escaneado, você recebe um alerta <strong>Push no navegador</strong> em tempo real.
                            </div>
                        </div>

                        {/* Push Notification quick action */}
                        <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-sm flex items-center justify-between gap-4">
                            <div>
                                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                                    Notificações Push
                                </h4>
                                <p className="text-[11px] text-slate-500">
                                    Receba alertas de validações mesmo com a aba fechada.
                                </p>
                                {pushMessage && (
                                    <p className="text-[10px] font-bold text-emerald-600 mt-1">
                                        {pushMessage}
                                    </p>
                                )}
                            </div>

                            <button
                                onClick={handleTestPush}
                                disabled={pushLoading}
                                className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-all flex items-center gap-2 flex-shrink-0 disabled:opacity-50"
                            >
                                <i className={`fas ${pushLoading ? 'fa-circle-notch fa-spin' : 'fa-bell'}`}></i>
                                Testar Push
                            </button>
                        </div>
                    </div>
                </div>

                {/* Section: Validation History */}
                <div className="bg-white rounded-[32px] border border-slate-100 p-6 sm:p-8 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">
                                    Histórico de Validações
                                </h3>
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-black">
                                    {totalValidations} {totalValidations === 1 ? 'consulta' : 'consultas'}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Registro em tempo real de cada leitura de QR Code ou consulta à sua carteira.
                            </p>
                        </div>

                        <Link
                            href={route('notifications.index')}
                            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5"
                        >
                            Ver Central de Notificações
                            <i className="fas fa-arrow-right text-[10px]"></i>
                        </Link>
                    </div>

                    {validations && validations.length > 0 ? (
                        <div className="divide-y divide-slate-100">
                            {validations.map((item) => (
                                <div key={item.id} className="py-4 flex items-center justify-between gap-4 hover:bg-slate-50/60 px-3 rounded-xl transition-colors">
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                                            <i className="fas fa-shield-halved text-lg"></i>
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="text-xs font-bold text-slate-900 truncate">
                                                🔐 Identidade validada
                                            </h4>
                                            <p className="text-[11px] text-slate-500 truncate">
                                                Seu ID <span className="font-mono font-bold text-slate-700">{item.composer_code}</span> foi consultado na compositor.top.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-right flex-shrink-0">
                                        <span className="text-xs font-bold text-slate-700 block">
                                            {item.relative_time}
                                        </span>
                                        <span className="text-[10px] text-slate-400">
                                            {item.validated_at}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center">
                            <div className="w-16 h-16 rounded-full bg-slate-50 text-slate-300 flex items-center justify-center mx-auto text-2xl mb-3">
                                <i className="fas fa-shield-alt"></i>
                            </div>
                            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                Nenhuma consulta registrada ainda
                            </h4>
                            <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                Compartilhe o seu QR Code ou link de validação para começar a acompanhar as consultas em tempo real.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

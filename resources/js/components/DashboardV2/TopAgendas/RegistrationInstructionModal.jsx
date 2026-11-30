import React from 'react';
import { router } from '@inertiajs/react';

export default function RegistrationInstructionModal({
    isOpen,
    onClose,
    agenda
}) {
    if (!isOpen || !agenda) return null;

    const targetUrl = `/escritorio-virtual/topagendas?agenda=${agenda.id}&action=aceitar&open_checkout=1`;

    const handleGoToRegister = () => {
        try {
            if (typeof window !== 'undefined' && window.sessionStorage) {
                window.sessionStorage.setItem('post_login_redirect', targetUrl);
            }
        } catch {
            // Ignora se localStorage/sessionStorage bloqueado
        }
        window.location.href = `/login?tab=register&redirect=${encodeURIComponent(targetUrl)}`;
    };

    const handleGoToLogin = () => {
        try {
            if (typeof window !== 'undefined' && window.sessionStorage) {
                window.sessionStorage.setItem('post_login_redirect', targetUrl);
            }
        } catch {
            // Ignora se localStorage/sessionStorage bloqueado
        }
        window.location.href = `/login?redirect=${encodeURIComponent(targetUrl)}`;
    };

    const gerenteNome = agenda.gerente?.nome_artistico || agenda.gerente?.name || 'Facilitador';
    const dataHoraFormatada = agenda.data ? new Date(agenda.data + 'T00:00:00').toLocaleDateString('pt-BR') : '';
    const horaFormatada = agenda.hora ? agenda.hora.substring(0, 5) : '';

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                className="bg-slate-900 border border-white/15 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Accent glow bar */}
                <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 shrink-0"></div>

                {/* Header */}
                <div className="p-5 sm:p-6 border-b border-white/10 flex items-start justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-2">
                            <i className="fas fa-sparkles text-[9px] text-indigo-400"></i>
                            <span>Participe da Roda de Composição</span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                            Efetue seu Cadastro na Plataforma
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors shrink-0 border border-white/10 cursor-pointer"
                        title="Fechar"
                    >
                        <i className="fas fa-times text-sm"></i>
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 sm:p-6 space-y-4">
                    {/* Card da Roda Selecionada */}
                    <div className="p-4 rounded-2xl bg-slate-950/60 border border-indigo-500/30">
                        <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider block mb-1">
                            Roda Selecionada
                        </span>
                        <h4 className="text-sm sm:text-base font-bold text-white line-clamp-1">
                            {agenda.titulo}
                        </h4>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                            {dataHoraFormatada && (
                                <span className="flex items-center gap-1.5">
                                    <i className="fas fa-calendar-alt text-indigo-400"></i>
                                    {dataHoraFormatada} às {horaFormatada}
                                </span>
                            )}
                            <span className="flex items-center gap-1.5">
                                <i className="fas fa-user-circle text-purple-400"></i>
                                Facilitador: <strong className="text-slate-200">{gerenteNome}</strong>
                            </span>
                            {agenda.custo_roda_creditos > 0 && (
                                <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                                    <i className="fas fa-coins"></i>
                                    {agenda.custo_roda_creditos} créditos
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Instruções Claras */}
                    <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/20 text-slate-300 text-xs sm:text-sm space-y-2.5 leading-relaxed">
                        <div className="flex items-start gap-2.5">
                            <div className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0 mt-0.5 font-bold text-[11px]">
                                1
                            </div>
                            <p>
                                <strong>Cadastre-se na plataforma:</strong> Para participar das rodas de composição do ecossistema <span className="text-white font-semibold">compositor.top</span>, crie sua conta gratuita em poucos segundos. Após cadastrado, você estará plenamente apto a participar de todas as rodadas abertas!
                            </p>
                        </div>
                        <div className="flex items-start gap-2.5">
                            <div className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0 mt-0.5 font-bold text-[11px]">
                                2
                            </div>
                            <p>
                                <strong>Checkout de Créditos Automático:</strong> Como o seu objetivo é participar desta roda, ao concluir o cadastro você será redirecionado imediatamente para o <span className="text-white font-semibold">TopAgendas</span> e o checkout de créditos abrirá automaticamente para você dar seguimento à sua inscrição.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer Buttons */}
                <div className="p-5 sm:p-6 border-t border-white/10 bg-slate-950/50 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={handleGoToLogin}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-2xl border border-white/20 hover:border-white/40 text-slate-300 hover:text-white text-xs font-bold transition-all text-center"
                    >
                        Já tenho conta (Entrar)
                    </button>

                    <div className="w-full sm:w-auto flex items-center gap-2 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2.5 rounded-2xl border border-transparent hover:bg-white/5 text-slate-400 hover:text-slate-200 text-xs font-semibold transition-all"
                        >
                            Voltar
                        </button>
                        <button
                            type="button"
                            onClick={handleGoToRegister}
                            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
                        >
                            <span>Cadastrar-se e Participar</span>
                            <i className="fas fa-arrow-right text-[11px]"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

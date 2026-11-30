import React, { useState, useRef, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';
import SaqueModal from '@/Components/DashboardV2/Modals/SaqueModal';

const STATUS_CONFIG = {
    EM_ANÁLISE:        { label: 'Em Análise', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    SAQUE_SOLICITADO:  { label: 'Em Análise', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    PAGO:              { label: 'Pago', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    CANCELADO:         { label: 'Cancelado', color: 'bg-rose-50 text-rose-700 border-rose-250' },
};

const CardHelpTooltip = ({ text, iconClass = "text-slate-400" }) => {
    const [isOpen, setIsOpen] = useState(false);
    const tooltipRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (e) => {
            if (tooltipRef.current && !tooltipRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('touchstart', handleClickOutside, { passive: true });
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('touchstart', handleClickOutside);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div 
            ref={tooltipRef}
            className="relative inline-flex items-center"
            onMouseEnter={() => setIsOpen(true)}
            onMouseLeave={() => setIsOpen(false)}
        >
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen((prev) => !prev);
                }}
                className={`cursor-pointer shrink-0 focus:outline-none transition-transform active:scale-95 p-0.5 ${iconClass}`}
                aria-label="Ajuda"
            >
                <i className="far fa-question-circle text-xs"></i>
            </button>
            
            {isOpen && (
                <div 
                    role="tooltip"
                    className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 bottom-full mb-2 z-50 w-52 sm:w-60 p-2.5 bg-slate-900/95 text-white text-[11px] font-medium leading-relaxed rounded-xl shadow-xl backdrop-blur-xs border border-slate-700/60 pointer-events-none animate-in fade-in zoom-in-95 duration-150"
                >
                    <div className="text-left sm:text-center">
                        {text}
                    </div>
                    {/* Seta indicativa */}
                    <div className="absolute top-full left-3 sm:left-1/2 sm:-translate-x-1/2 border-4 border-transparent border-t-slate-900/95"></div>
                </div>
            )}
        </div>
    );
};

export default function Index({ user, stats, withdrawals, minWithdrawal = 50.00, analysisTimeMinutes = 4320 }) {
    const formatAnalysisTime = (minutes) => {
        if (!minutes) return 'até 3 dias úteis';
        if (minutes < 60) return `até ${minutes} minuto${minutes > 1 ? 's' : ''}`;
        if (minutes < 1440) {
            const hours = Math.floor(minutes / 60);
            return `até ${hours} hora${hours > 1 ? 's' : ''}`;
        }
        const days = Math.floor(minutes / 1440);
        return `até ${days} dia${days > 1 ? 's úteis' : ' útil'}`;
    };
    const formatMoney = (value) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

    const handleInitiateWithdrawal = () => {
        window.dispatchEvent(new CustomEvent('openSaqueModal'));
    };

    const headerActions = (
        <button 
            onClick={() => {
                Swal.fire({
                    title: 'Como funciona?',
                    text: `Nosso financeiro audita e processa todas as retiradas em ${formatAnalysisTime(analysisTimeMinutes)}. Certifique-se de que seus dados cadastrais (KYC) e bancários estão corretos antes de solicitar.`,
                    icon: 'info',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
            }}
            className="bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-800 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border border-slate-200 shadow-sm flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
        >
            <i className="far fa-question-circle"></i>
            Como funciona?
        </button>
    );

    return (
        <AuthenticatedLayout user={user} headerActions={headerActions}>
            <Head title="Saque de Royalties" />

            <style>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>

            <div className="space-y-8 animate-in fade-in duration-300">
                {/* Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Card 1: Saldo Disponível */}
                    {(() => {
                        const isNeg = Number(stats.saldo_disponivel || 0) < 0;
                        return (
                            <div className={`bg-white border ${isNeg ? 'border-rose-200/80 bg-gradient-to-b from-white to-rose-50/20' : 'border-slate-100'} rounded-[32px] p-6 flex justify-between items-center shadow-sm hover:shadow-md transition-all`}>
                                <div className="space-y-1">
                                    <span className={`text-[10px] font-black ${isNeg ? 'text-rose-600' : 'text-slate-450'} uppercase tracking-widest flex items-center gap-1.5`}>
                                        Saldo disponível
                                        <CardHelpTooltip 
                                            text={isNeg ? "Saldo devedor a compensar" : "Valor livre para saque imediato"} 
                                            iconClass={isNeg ? "text-rose-400" : "text-slate-350"}
                                        />
                                    </span>
                                    <h3 className={`text-2xl font-black ${isNeg ? 'text-rose-600' : 'text-emerald-600'} tracking-tight`}>{formatMoney(stats.saldo_disponivel)}</h3>
                                    <span className={`text-[10px] ${isNeg ? 'text-rose-500 font-bold' : 'text-slate-400 font-bold'} block mt-1`}>
                                        {isNeg ? "Saldo devedor (a compensar)" : "Disponível para saque"}
                                    </span>
                                </div>
                                <div className={`w-12 h-12 ${isNeg ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'} rounded-2xl flex items-center justify-center text-lg`}>
                                    <i className={isNeg ? "fas fa-exclamation" : "fas fa-wallet"}></i>
                                </div>
                            </div>
                        );
                    })()}

                    {/* Card 2: Saques Solicitados */}
                    <div className="bg-white border border-slate-100 rounded-[32px] p-6 flex justify-between items-center shadow-sm hover:shadow-md transition-all">
                        <div className="space-y-1">
                            <span className="text-[10px] font-black text-slate-455 uppercase tracking-widest flex items-center gap-1.5">
                                Saques solicitados
                                <CardHelpTooltip 
                                    text="Saques em análise de repasse" 
                                    iconClass="text-slate-350"
                                />
                            </span>
                            <h3 className="text-2xl font-black text-blue-600 tracking-tight">{formatMoney(stats.saques_solicitados)}</h3>
                            <span className="text-[10px] text-slate-400 font-bold block mt-1">Aguardando pagamento</span>
                        </div>
                        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-lg">
                            <i className="far fa-clock"></i>
                        </div>
                    </div>

                    {/* Card 3: Total Recebido */}
                    <div className="bg-white border border-slate-100 rounded-[32px] p-6 flex justify-between items-center shadow-sm hover:shadow-md transition-all">
                        <div className="space-y-1">
                            <span className="text-[10px] font-black text-slate-455 uppercase tracking-widest flex items-center gap-1.5">
                                Total recebido
                                <CardHelpTooltip 
                                    text="Total sacado historicamente" 
                                    iconClass="text-slate-350"
                                />
                            </span>
                            <h3 className="text-2xl font-black text-indigo-650 tracking-tight">{formatMoney(stats.total_recebido)}</h3>
                            <span className="text-[10px] text-slate-400 font-bold block mt-1">Desde o início</span>
                        </div>
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-lg">
                            <i className="fas fa-chart-line"></i>
                        </div>
                    </div>
                </div>

                {/* Process Stepper */}
                <div className="bg-white border border-slate-100 rounded-[28px] sm:rounded-[32px] p-5 sm:p-8 shadow-sm space-y-5 sm:space-y-6">
                    <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm sm:text-base font-black text-slate-800 uppercase tracking-widest">
                            Como funciona o processo de saque
                        </h3>
                        <span className="md:hidden text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100/80 px-2.5 py-1 rounded-full flex items-center gap-1.5 shrink-0">
                            <i className="fas fa-arrows-left-right text-[9px]"></i> Deslize
                        </span>
                    </div>
                    
                    {/* Horizontal Scroll Track (como Aptidão Operacional) */}
                    <div className="relative w-full overflow-x-auto no-scrollbar pb-3 pt-1 -mx-1 px-1">
                        <div className="min-w-[580px] md:min-w-full flex items-start justify-between gap-1 sm:gap-2 relative">
                            {/* Step 1 */}
                            <div className="flex flex-col items-center text-center space-y-1.5 sm:space-y-2 w-28 md:w-36 shrink-0 group">
                                <div className="relative mb-1">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white border border-slate-200 text-indigo-600 rounded-full flex items-center justify-center shadow-xs group-hover:bg-indigo-50/50 group-hover:border-indigo-300 transition-all duration-300">
                                        <i className="fas fa-user-check text-base sm:text-lg"></i>
                                    </div>
                                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs bg-indigo-600 text-white">
                                        1
                                    </span>
                                </div>
                                <span className="text-xs font-black text-slate-800">Solicitação</span>
                                <span className="text-[10px] text-slate-400 font-bold leading-tight">Você inicia seu saque</span>
                            </div>
                            
                            {/* Arrow 1 */}
                            <div className="flex items-center justify-center flex-1 min-w-[20px] mt-6 shrink-0">
                                <svg className="w-full max-w-[44px] sm:max-w-[60px] h-3.5 sm:h-4 text-slate-200" fill="none" viewBox="0 0 48 16">
                                    <path d="M0 8H46M46 8L40 3M46 8L40 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>
                            
                            {/* Step 2 */}
                            <div className="flex flex-col items-center text-center space-y-1.5 sm:space-y-2 w-28 md:w-36 shrink-0 group">
                                <div className="relative mb-1">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white border border-slate-200 text-indigo-600 rounded-full flex items-center justify-center shadow-xs group-hover:bg-indigo-50/50 group-hover:border-indigo-300 transition-all duration-300">
                                        <i className="far fa-file-alt text-base sm:text-lg"></i>
                                    </div>
                                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs bg-indigo-600 text-white">
                                        2
                                    </span>
                                </div>
                                <span className="text-xs font-black text-slate-800">Validação</span>
                                <span className="text-[10px] text-slate-400 font-bold leading-tight">Analisamos seus dados e KYC</span>
                            </div>

                            {/* Arrow 2 */}
                            <div className="flex items-center justify-center flex-1 min-w-[20px] mt-6 shrink-0">
                                <svg className="w-full max-w-[44px] sm:max-w-[60px] h-3.5 sm:h-4 text-slate-200" fill="none" viewBox="0 0 48 16">
                                    <path d="M0 8H46M46 8L40 3M46 8L40 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>

                            {/* Step 3 */}
                            <div className="flex flex-col items-center text-center space-y-1.5 sm:space-y-2 w-28 md:w-36 shrink-0 group">
                                <div className="relative mb-1">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white border border-slate-200 text-indigo-600 rounded-full flex items-center justify-center shadow-xs group-hover:bg-indigo-50/50 group-hover:border-indigo-300 transition-all duration-300">
                                        <i className="fas fa-hourglass-half text-base sm:text-lg"></i>
                                    </div>
                                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs bg-indigo-600 text-white">
                                        3
                                    </span>
                                </div>
                                <span className="text-xs font-black text-slate-800">Aprovação</span>
                                <span className="text-[10px] text-slate-400 font-bold leading-tight">Saque aprovado</span>
                            </div>

                            {/* Arrow 3 */}
                            <div className="flex items-center justify-center flex-1 min-w-[20px] mt-6 shrink-0">
                                <svg className="w-full max-w-[44px] sm:max-w-[60px] h-3.5 sm:h-4 text-slate-200" fill="none" viewBox="0 0 48 16">
                                    <path d="M0 8H46M46 8L40 3M46 8L40 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>

                            {/* Step 4 */}
                            <div className="flex flex-col items-center text-center space-y-1.5 sm:space-y-2 w-28 md:w-36 shrink-0 group">
                                <div className="relative mb-1">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white border border-slate-200 text-indigo-600 rounded-full flex items-center justify-center shadow-xs group-hover:bg-indigo-50/50 group-hover:border-indigo-300 transition-all duration-300">
                                        <i className="fas fa-wallet text-base sm:text-lg"></i>
                                    </div>
                                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs bg-indigo-600 text-white">
                                        4
                                    </span>
                                </div>
                                <span className="text-xs font-black text-slate-800">Transferência</span>
                                <span className="text-[10px] text-slate-400 font-bold leading-tight">Enviamos o valor para sua conta</span>
                            </div>

                            {/* Arrow 4 */}
                            <div className="flex items-center justify-center flex-1 min-w-[20px] mt-6 shrink-0">
                                <svg className="w-full max-w-[44px] sm:max-w-[60px] h-3.5 sm:h-4 text-slate-200" fill="none" viewBox="0 0 48 16">
                                    <path d="M0 8H46M46 8L40 3M46 8L40 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>

                            {/* Step 5 */}
                            <div className="flex flex-col items-center text-center space-y-1.5 sm:space-y-2 w-28 md:w-36 shrink-0 group">
                                <div className="relative mb-1">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white border border-slate-200 text-emerald-600 rounded-full flex items-center justify-center shadow-xs group-hover:bg-emerald-50/50 group-hover:border-emerald-300 transition-all duration-300">
                                        <i className="fas fa-check-circle text-base sm:text-lg"></i>
                                    </div>
                                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs bg-emerald-500 text-white">
                                        5
                                    </span>
                                </div>
                                <span className="text-xs font-black text-slate-800">Concluído</span>
                                <span className="text-[10px] text-slate-400 font-bold leading-tight">Você recebe o pagamento</span>
                            </div>
                        </div>
                    </div>

                    {/* Banner Informativo */}
                    <div className="bg-indigo-50/50 border border-[#c5d0f1] rounded-[24px] p-5 flex items-start gap-4 mt-6">
                        <i className="fas fa-circle-info text-indigo-500 text-base mt-0.5"></i>
                        <div className="space-y-1 text-xs font-semibold text-indigo-900 leading-relaxed">
                            <span className="font-black text-indigo-950 uppercase tracking-widest block mb-0.5">Segurança em primeiro lugar</span>
                            Todas as transferências são realizadas apenas para contas cadastradas e validadas por você. Não compartilhamos seus dados bancários com terceiros.
                        </div>
                    </div>
                </div>

                {/* Call To Action Box */}
                <div className="bg-white border border-slate-100 rounded-[32px] p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-12 max-w-4xl mx-auto">
                    {/* Visual Wallet Illustration */}
                    <div className="shrink-0 flex items-center justify-center">
                        <img 
                            src="/images/ilustracao-saque.png" 
                            alt="Ilustração Saque" 
                            className="w-60 h-60 md:w-80 md:h-80 object-contain hover:scale-105 transition-transform duration-300"
                        />
                    </div>

                    {/* Info and button */}
                    <div className="flex-1 space-y-6 text-center md:text-left">
                        <div className="space-y-2">
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Inicie seu saque com segurança</h2>
                            <p className="text-slate-450 text-sm font-semibold">Transfira seus ganhos de forma segura para sua conta bancária.</p>
                        </div>

                        <ul className="space-y-2.5 text-xs text-slate-600 font-bold inline-block text-left">
                            <li className="flex items-center gap-2">
                                <i className="fas fa-circle-check text-emerald-500"></i>
                                Você escolhe o valor e a conta para receber
                            </li>
                            <li className="flex items-center gap-2">
                                <i className="fas fa-circle-check text-emerald-500"></i>
                                Analisamos seus dados e KYC
                            </li>
                            <li className="flex items-center gap-2">
                                <i className="fas fa-circle-check text-emerald-500"></i>
                                Após aprovação, enviamos o valor para você
                            </li>
                        </ul>

                        <div className="pt-2">
                            <button
                                onClick={handleInitiateWithdrawal}
                                className="w-full md:w-auto px-10 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl shadow-indigo-150 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                            >
                                <i className="fas fa-paper-plane"></i>
                                Iniciar saque
                            </button>
                            <span className="text-[10px] text-slate-400 font-bold block mt-2.5">É rápido, seguro e simples</span>
                        </div>
                    </div>
                </div>

                {/* History List */}
                <div className="bg-white border border-slate-100 rounded-[32px] p-8 shadow-sm space-y-6">
                    <div className="flex justify-between items-center border-b border-slate-50 pb-4">
                        <h3 className="text-base font-black text-slate-800 uppercase tracking-widest">Histórico de saques</h3>
                        <Link 
                            href="/escritorio-virtual/extrato-financeiro?status=saque_solicitado"
                            className="text-xs font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-wider flex items-center gap-1"
                        >
                            Ver todos
                            <i className="fas fa-arrow-right text-[10px]"></i>
                        </Link>
                    </div>

                    {withdrawals && withdrawals.length > 0 ? (
                        <div className="divide-y divide-slate-50">
                            {withdrawals.map((item) => (
                                <div key={item.id} className="py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 first:pt-0 last:pb-0">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm shadow-inner shrink-0 ${
                                            item.status === 'PAGO' ? 'bg-emerald-50 text-emerald-500' : 'bg-amber-50 text-amber-500'
                                        }`}>
                                            <i className={item.status === 'PAGO' ? 'fas fa-check' : 'fas fa-spinner fa-spin'}></i>
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2.5">
                                                <span className="text-sm font-black text-slate-800">{formatMoney(item.amount)}</span>
                                                <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border ${
                                                    STATUS_CONFIG[item.status]?.color || 'bg-slate-50 border-slate-200 text-slate-500'
                                                }`}>
                                                    {STATUS_CONFIG[item.status]?.label || item.status}
                                                </span>
                                            </div>
                                            <p className="text-[10px] text-slate-400 font-bold mt-0.5">
                                                Solicitado em {item.created_at}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end text-right">
                                        <span className="text-xs font-black text-slate-700">{item.bank_name}</span>
                                        <span className="text-[10px] text-slate-400 font-bold mt-0.5">{item.bank_account}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-8 text-center space-y-3">
                            <div className="w-16 h-16 bg-slate-50 border border-slate-100 rounded-3xl flex items-center justify-center text-slate-300 mx-auto shadow-inner">
                                <i className="fas fa-file-invoice-dollar text-2xl"></i>
                            </div>
                            <h4 className="text-sm font-black text-slate-800">Nenhum saque solicitado</h4>
                            <p className="text-xs text-slate-450 font-bold max-w-xs mx-auto leading-relaxed">Você ainda não possui solicitações de saque registradas no sistema.</p>
                        </div>
                    )}
                </div>

                {/* Footer details */}
                <div className="bg-slate-50/50 border border-slate-100 rounded-[32px] p-8 shadow-sm space-y-6">
                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Entenda sobre os saques</h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Tip 1 */}
                        <div className="space-y-1.5">
                            <div className="w-8 h-8 bg-white shadow-sm border border-slate-100 rounded-xl flex items-center justify-center text-indigo-600">
                                <i className="far fa-clock text-xs"></i>
                            </div>
                            <h4 className="text-xs font-black text-slate-800">Prazos de análise</h4>
                            <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">Nossa equipe tem {formatAnalysisTime(analysisTimeMinutes)} para analisar e aprovar seu saque.</p>
                        </div>

                        {/* Tip 2 */}
                        <div className="space-y-1.5">
                            <div className="w-8 h-8 bg-white shadow-sm border border-slate-100 rounded-xl flex items-center justify-center text-indigo-600">
                                <i className="fas fa-history text-xs"></i>
                            </div>
                            <h4 className="text-xs font-black text-slate-800">Horários de processamento</h4>
                            <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">Transferências realizadas em dias úteis até 17h.</p>
                        </div>

                        {/* Tip 3 */}
                        <div className="space-y-1.5">
                            <div className="w-8 h-8 bg-white shadow-sm border border-slate-100 rounded-xl flex items-center justify-center text-indigo-600">
                                <i className="fas fa-user-shield text-xs"></i>
                            </div>
                            <h4 className="text-xs font-black text-slate-800">KYC obrigatório</h4>
                            <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">É necessário ter seu cadastro completo e validado.</p>
                        </div>

                        {/* Tip 4 */}
                        <div className="space-y-1.5">
                            <div className="w-8 h-8 bg-white shadow-sm border border-slate-100 rounded-xl flex items-center justify-center text-indigo-600">
                                <i className="fas fa-credit-card text-xs"></i>
                            </div>
                            <h4 className="text-xs font-black text-slate-800">Contas aceitas</h4>
                            <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">Só transferimos para contas de sua titularidade.</p>
                        </div>
                    </div>

                    <div className="border-t border-slate-100 pt-6 flex items-center gap-3">
                        <div className="w-9 h-9 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center text-sm shadow-inner shrink-0">
                            <i className="fas fa-shield text-xs"></i>
                        </div>
                        <p className="text-[10px] text-slate-450 font-bold">
                            <strong>Proteção garantida:</strong> Utilizamos criptografia e seguimos as normas da LGPD para garantir a segurança dos seus dados e transações.
                        </p>
                    </div>
                </div>
            </div>
            <SaqueModal 
                user={user} 
                availableBalance={stats.saldo_disponivel} 
                minWithdrawal={minWithdrawal}
                analysisTimeMinutes={analysisTimeMinutes}
                onWithdrawalSubmitted={() => router.reload()} 
            />
        </AuthenticatedLayout>
    );
}

import React, { useState } from 'react';
import ModalHeader from '@/components/ModalHeader';

export default function AditivoDetailsModal({ isOpen, onClose, aditivo, pagamento, onBack }) {
    const [viewingPdf, setViewingPdf] = useState(null);
    const [pdfUrl, setPdfUrl] = useState(null);
    const [iframeLoading, setIframeLoading] = useState(true);

    const handleViewPdf = (url, title) => {
        setIframeLoading(true);
        setPdfUrl(null);
        setViewingPdf({ url, title });

        fetch(url)
            .then(res => {
                if (!res.ok) throw new Error('Falha ao carregar PDF');
                return res.blob();
            })
            .then(blob => {
                const localUrl = URL.createObjectURL(blob);
                setPdfUrl(localUrl);
            })
            .catch(() => {
                setPdfUrl(url);
            });
    };

    const handleClosePdf = () => {
        setViewingPdf(null);
        if (pdfUrl && pdfUrl.startsWith('blob:')) {
            URL.revokeObjectURL(pdfUrl);
        }
        setPdfUrl(null);
        setIframeLoading(true);
    };

    if (!isOpen || !aditivo) return null;

    const finance = aditivo.finance_details;
    const isExclusivity = aditivo.type === 'exclusividade';

    const fmt = (val) =>
        new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val || 0);

    // Derived financial values
    const valorAVista    = finance?.investimento_total || 0;
    const temParcelas    = !!(finance?.tem_parcelas && finance?.parcelas > 1);
    const parcelas       = finance?.parcelas || 1;
    const valorParcela   = finance?.valor_parcela || 0;
    const totalParcelado = valorParcela * parcelas;
    const encargos       = temParcelas ? (totalParcelado - valorAVista) : 0;
    const totalPago      = temParcelas ? totalParcelado : valorAVista;

    const totalTimeline =
        parseInt(aditivo.timeline_data?.original_vigencia_months || 0) +
        parseInt(aditivo.timeline_data?.aditivo_months || 0);

    // Use numeric DB IDs: parent payment = pagamento original, pagamento_id = pagamento do aditivo
    const parentId = aditivo.parent_pagamento_id || pagamento?.id || '—';
    const aditivoId = aditivo.pagamento_id || '—';

    return (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-3 sm:p-5">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />

            {/* Modal Panel — max-w-5xl ≈ 20% wider than max-w-4xl */}
            <div className="relative bg-white w-full max-w-5xl max-h-[92vh] rounded-[2rem] shadow-2xl flex flex-col overflow-hidden">

                <ModalHeader
                    title={`Licenciamento #${parentId} / Aditivo #${aditivoId}`}
                    subtitle={`Realizada em ${aditivo.created_at}`}
                    icon={isExclusivity ? "fas fa-star" : "fas fa-lock"}
                    iconBgColor={isExclusivity ? 'bg-purple-50' : 'bg-indigo-50'}
                    iconTextColor={isExclusivity ? 'text-purple-600' : 'text-indigo-600'}
                    iconBorderColor={isExclusivity ? 'border-purple-100/60' : 'border-indigo-100/60'}
                    onClose={onClose}
                    roundedTop="rounded-t-[2rem]"
                >
                    {onBack && (
                        <button
                            type="button"
                            onClick={onBack}
                            className="px-3.5 py-2 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-[11px] uppercase tracking-wider transition-colors flex items-center gap-1.5 mr-2 shadow-xs"
                            title="Voltar para Opções da Licença"
                        >
                            <i className="fas fa-arrow-left text-xs"></i> Voltar às Opções
                        </button>
                    )}
                    <button
                        onClick={() => handleViewPdf(`/comprovante-licenciamento/${aditivo.order_id}`, 'Comprovante de Licenciamento')}
                        className="px-4 py-2 rounded-full border border-indigo-600 text-indigo-600 hover:bg-indigo-50 font-bold text-[11px] uppercase tracking-wider transition-colors flex items-center gap-1.5 mr-2"
                    >
                        <i className="fas fa-file-invoice text-xs"></i> Comprovante
                    </button>
                </ModalHeader>

                {/* ── Body ── */}
                <div className="flex-1 overflow-y-auto custom-scrollbar px-8 pb-8">

                    {/* Two-column: Resumo Financeiro | Vigência Contratual */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">

                        {/* ── LEFT: Resumo Financeiro ── */}
                        <div>
                            {/* Section header */}
                            <div className="flex items-start gap-3 mb-5">
                                <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 flex-shrink-0">
                                    <i className="fas fa-file-invoice-dollar"></i>
                                </div>
                                <div>
                                    <p className="text-sm font-black text-slate-900 uppercase tracking-widest">Resumo Financeiro</p>
                                    <p className="text-[12px] text-slate-400 font-medium mt-0.5">Veja como seu investimento foi calculado</p>
                                </div>
                            </div>

                            {/* Big payment highlight card */}
                            <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-0 shadow-sm">
                                {temParcelas ? (
                                    <>
                                        <p className="text-xs font-black text-indigo-500 uppercase tracking-widest mb-2">{parcelas}X DE</p>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center flex-shrink-0">
                                                <i className="fas fa-credit-card text-indigo-600 text-lg"></i>
                                            </div>
                                            <p className="text-4xl font-black text-indigo-700 tracking-tight">R$ {fmt(valorParcela)}</p>
                                            <span className="text-[10px] font-black text-slate-500 border border-slate-200 px-2.5 py-1 rounded-full">MENSAL</span>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <p className="text-xs font-black text-emerald-500 uppercase tracking-widest mb-2">TOTAL À VISTA</p>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                                                <i className="fas fa-money-bill-wave text-emerald-600 text-lg"></i>
                                            </div>
                                            <p className="text-4xl font-black text-emerald-700 tracking-tight">R$ {fmt(valorAVista)}</p>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Breakdown rows — clean separated lines, no backgrounds */}
                            <div className="border border-slate-200 rounded-2xl overflow-hidden mt-3">
                                {isExclusivity && (
                                    <>
                                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                                            <span className="text-sm font-semibold text-slate-600">Valor original do pacote</span>
                                            <span className="text-sm font-bold text-slate-900">R$ {fmt(finance?.valor_base || valorAVista)}</span>
                                        </div>

                                        {finance?.desconto_progressivo > 0 && (
                                            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                                                <span className="text-sm font-semibold text-rose-500">Economia Progressiva ({finance?.desconto_progressivo_pct}%)</span>
                                                <span className="text-sm font-bold text-rose-500">- R$ {fmt(finance.desconto_progressivo)}</span>
                                            </div>
                                        )}

                                        {finance?.desconto_roleta > 0 && (
                                            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                                                <span className="text-sm font-semibold text-amber-500">Bônus da Roleta ({finance?.desconto_roleta_pct}%)</span>
                                                <span className="text-sm font-bold text-amber-500">- R$ {fmt(finance.desconto_roleta)}</span>
                                            </div>
                                        )}

                                        {finance?.credito_migracao > 0 && (
                                            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                                                <span className="text-sm font-semibold text-emerald-500">Crédito de Migração (Pró-rata)</span>
                                                <span className="text-sm font-bold text-emerald-500">- R$ {fmt(finance.credito_migracao)}</span>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-indigo-50/30">
                                            <span className="text-sm font-black text-slate-800 uppercase">Valor à vista (após descontos)</span>
                                            <span className="text-sm font-black text-indigo-700">R$ {fmt(valorAVista)}</span>
                                        </div>
                                    </>
                                )}

                                {temParcelas && (
                                    <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                                        <span className="text-sm font-semibold text-slate-600">Encargos do parcelamento (juros)</span>
                                        <span className="text-sm font-bold text-slate-900">R$ {fmt(encargos)}</span>
                                    </div>
                                )}

                                {/* Total Pago row */}
                                <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50/70">
                                    <div className="flex items-center gap-3">
                                        <div className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center">
                                            <i className="fas fa-receipt text-indigo-600 text-xs"></i>
                                        </div>
                                        <span className="text-sm font-black text-slate-800 uppercase tracking-wide">Total Pago</span>
                                    </div>
                                    <span className="text-base font-black text-indigo-700">R$ {fmt(totalPago)}</span>
                                </div>
                            </div>
                        </div>

                        {/* ── RIGHT: Vigência Contratual ── */}
                        <div>
                            <div className="flex items-start gap-3 mb-5">
                                <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 flex-shrink-0">
                                    <i className="fas fa-calendar-alt"></i>
                                </div>
                                <div>
                                    <p className="text-sm font-black text-slate-900 uppercase tracking-widest">Vigência Contratual</p>
                                    <p className="text-[12px] text-slate-400 font-medium mt-0.5">Acompanhe o período de validade da licença</p>
                                </div>
                            </div>

                            {/* Timeline */}
                            <div className="relative pl-1">
                                {/* Vertical line */}
                                <div className="absolute left-[20px] top-5 bottom-[88px] w-0.5 bg-slate-200 z-0"></div>

                                {/* Step 1: Início */}
                                <div className="relative flex items-center justify-between mb-5 z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 border-2 border-white shadow-sm flex items-center justify-center text-slate-500 flex-shrink-0">
                                            <i className="fas fa-calendar-day text-sm"></i>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-slate-500">Início do licenciamento</p>
                                            <p className="text-sm font-black text-slate-900">{aditivo.timeline_data?.original_start_date}</p>
                                        </div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[8px] font-black uppercase tracking-widest flex-shrink-0">
                                        CONTRATO ORIGINAL
                                    </span>
                                </div>

                                {/* Step 2: Vigência Original */}
                                <div className="relative flex items-center justify-between mb-5 z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 border-2 border-white shadow-sm flex items-center justify-center text-slate-500 flex-shrink-0">
                                            <i className="fas fa-calendar-week text-sm"></i>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-slate-500">Vigência original</p>
                                            <p className="text-sm font-black text-slate-900">até {aditivo.timeline_data?.previous_end_date}</p>
                                        </div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700 text-[9px] font-black uppercase tracking-widest flex-shrink-0">
                                        {aditivo.timeline_data?.original_vigencia_months} MESES
                                    </span>
                                </div>

                                {/* Step 3: Aditivo */}
                                <div className="relative flex items-center justify-between mb-4 z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-emerald-100 border-2 border-white shadow-sm flex items-center justify-center text-emerald-600 flex-shrink-0">
                                            <i className="fas fa-file-signature text-sm"></i>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-slate-500">Aditivo #{aditivo.index} – Prorrogação</p>
                                            <p className="text-sm font-black text-slate-900">Assinado em {aditivo.created_at}</p>
                                        </div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-widest flex-shrink-0">
                                        +{aditivo.timeline_data?.aditivo_months} MESES
                                    </span>
                                </div>

                                {/* Step 4: Vigência Atual */}
                                <div className="relative bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between shadow-sm z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="w-11 h-11 rounded-xl bg-emerald-500 shadow-md shadow-emerald-200 flex items-center justify-center text-white flex-shrink-0">
                                            <i className="fas fa-calendar-check text-base"></i>
                                        </div>
                                        <div>
                                            <p className="text-sm font-black text-slate-900">Vigência atual</p>
                                            <p className="text-sm font-black text-emerald-700">até {aditivo.timeline_data?.new_end_date}</p>
                                        </div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full bg-emerald-200 text-emerald-800 text-[9px] font-black uppercase tracking-widest flex-shrink-0">
                                        {totalTimeline} MESES TOTAIS
                                    </span>
                                </div>

                                {/* Info note */}
                                <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-slate-400 px-1">
                                    <i className="fas fa-info-circle text-indigo-400"></i>
                                    A prorrogação mantém todas as condições do contrato original.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── Aditivos Contratuais (composers) ── */}
                    {aditivo.composers && aditivo.composers.length > 0 && (
                        <div>
                            <p className="text-sm font-black text-slate-900 uppercase tracking-widest mb-4">Aditivos Contratuais</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {aditivo.composers.map(comp => {
                                    const isEditora = !!(comp.used_editora_contract || comp.is_editora);
                                    return (
                                        <div key={comp.id} className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 flex items-center gap-3">
                                            {/* Composer Photo */}
                                            <div className="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm overflow-hidden flex-shrink-0 flex items-center justify-center">
                                                {comp.foto_url
                                                    ? <img src={comp.foto_url} alt={comp.artista_nome} className="w-full h-full object-cover" />
                                                    : <i className="fas fa-user text-slate-400 text-sm"></i>
                                                }
                                            </div>

                                            {/* PDF icon */}
                                            <div
                                                className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm transition-colors ${comp.arquivo ? 'bg-emerald-500 hover:bg-emerald-600 cursor-pointer' : 'bg-slate-300 cursor-not-allowed'} text-white`}
                                                onClick={() => comp.arquivo && handleViewPdf(comp.arquivo, `Contrato de Aditivo - ${comp.artista_nome}`)}
                                                title={comp.arquivo ? 'Ver contrato PDF' : 'Contrato ainda não gerado'}
                                            >
                                                <i className="fas fa-file-alt text-sm"></i>
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 justify-between">
                                                    <p className="text-sm font-black text-slate-800 truncate" title={comp.artista_nome}>{comp.artista_nome}</p>
                                                    {isEditora && (
                                                        <span
                                                            className="inline-flex items-center gap-1 px-2 py-[2.5px] bg-[#FAFFFB] border border-[#29E229] text-[#008000] rounded-full text-[8px] font-black uppercase tracking-wider shrink-0 shadow-xs"
                                                            title={comp.editora_name || 'Editora Musical'}
                                                        >
                                                            <i className="fas fa-building text-[7.5px] leading-none shrink-0"></i>
                                                            Editora
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1 mt-0.5">
                                                    <div className={`w-1.5 h-1.5 rounded-full ${comp.arquivo ? 'bg-emerald-500' : 'bg-amber-400'}`}></div>
                                                    <span className={`text-[9px] font-black uppercase tracking-widest ${comp.arquivo ? 'text-emerald-600' : 'text-amber-600'}`}>
                                                        {comp.arquivo ? 'Gerado' : 'Pendente'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ── Modal Visualizador de PDF de Aditivo ── */}
            {viewingPdf && (
                <div className="fixed inset-0 z-[2100] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        onClick={handleClosePdf}
                    ></div>
                    <div className="relative bg-white w-full max-w-4xl h-[85vh] rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 z-10">
                        {/* Header */}
                        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white/95 backdrop-blur-md z-10">
                            <div>
                                <h3 className="font-black text-slate-800 flex items-center gap-2.5 text-base sm:text-lg uppercase tracking-tight font-outfit">
                                    <i className="fas fa-file-signature text-indigo-600 text-xl"></i>
                                    {viewingPdf.title}
                                </h3>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider rounded-md border border-indigo-100/50">Aditivo Contratual PDF</span>
                                    <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Auditoria Verificada</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <a 
                                    href={pdfUrl || viewingPdf.url}
                                    download="contrato_aditivo.pdf"
                                    className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-100 transition-all border border-indigo-100/50"
                                    title="Baixar PDF"
                                >
                                    <i className="fas fa-download text-sm"></i>
                                </a>
                                <button 
                                    onClick={handleClosePdf} 
                                    className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 transition-colors"
                                >
                                    <i className="fas fa-times text-sm"></i>
                                </button>
                            </div>
                        </div>

                        {/* PDF iFrame Body */}
                        <div className="flex-1 overflow-hidden bg-slate-100 p-4 relative">
                            {iframeLoading && (
                                <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md flex flex-col items-center justify-center gap-4 z-50 transition-all duration-300">
                                    <div className="relative w-16 h-16 flex items-center justify-center">
                                        <div className="absolute inset-0 rounded-full border-4 border-slate-200/30"></div>
                                        <div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
                                    </div>
                                    <p className="text-xs font-black text-white uppercase tracking-widest animate-pulse">
                                        Carregando documento...
                                    </p>
                                </div>
                            )}
                            {pdfUrl && (
                                <iframe 
                                    src={pdfUrl} 
                                    onLoad={() => setIframeLoading(false)}
                                    className="w-full h-full rounded-2xl border border-slate-200 bg-white animate-in fade-in duration-300" 
                                    title={viewingPdf.title}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

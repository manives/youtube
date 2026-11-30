import React, { useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

export default function ShareProposalReviewModal({
    isOpen,
    onClose,
    music,
    proposal,
    currentUserId,
    onVoted = null
}) {
    const [rejectionReason, setRejectionReason] = useState('');
    const [showRejectInput, setShowRejectInput] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!isOpen || !proposal) return null;

    const requester = proposal.requester_data;
    const approvals = proposal.approvals || [];
    const proposedShares = proposal.proposed_shares || [];
    const originalShares = proposal.original_shares || [];
    const newComposers = proposal.new_composers || [];

    // Localizar se o usuário atual tem voto pendente
    const userApproval = approvals.find(a => a.user_id === currentUserId);
    const canVote = userApproval && userApproval.status === 'pending' && proposal.status === 'pending';

    const handleVote = async (decision) => {
        if (decision === 'rejected' && !rejectionReason.trim()) {
            Swal.fire({
                title: 'Motivo obrigatório',
                text: 'Por favor, informe a justificativa para a rejeição da proposta.',
                icon: 'warning',
                customClass: { popup: 'rounded-[32px]' }
            });
            return;
        }

        const composersListHtml = proposedShares.map(c => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: #f8fafc; border-radius: 12px; margin-bottom: 6px; font-size: 13px; border: 1px solid #f1f5f9;">
                <span style="font-weight: 700; color: #1e293b;">${c.name || 'Compositor'}</span>
                <span style="font-weight: 800; color: #b45309; background: #fef3c7; padding: 2px 8px; border-radius: 8px; font-size: 12px;">${parseFloat(c.share || 0).toFixed(2)}%</span>
            </div>
        `).join('');

        const htmlContent = decision === 'approved' ? `
            <div style="text-align: left; margin-top: 8px;">
                <p style="font-size: 13px; color: #64748b; margin-bottom: 12px; line-height: 1.4;">
                    Você está aceitando e aprovando a seguinte divisão de participações para a obra <strong>"${music?.title || 'Música'}"</strong>:
                </p>
                <div style="border: 1px solid #e2e8f0; border-radius: 16px; padding: 8px; background: #ffffff; margin-bottom: 12px; max-height: 200px; overflow-y: auto;">
                    ${composersListHtml}
                </div>
                <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 12px; padding: 8px 12px; font-size: 11px; color: #065f46; display: flex; align-items: center; gap: 6px;">
                    <i class="fas fa-check-circle" style="color: #059669;"></i>
                    <span>Após a aprovação de todos os coautores, estes percentuais passarão a vigorar automaticamente.</span>
                </div>
            </div>
        ` : `
            <div style="text-align: left; margin-top: 8px;">
                <p style="font-size: 13px; color: #64748b; margin-bottom: 12px; line-height: 1.4;">
                    Deseja realmente <strong>recusar</strong> esta proposta? A divisão de participações anterior continuará em vigor.
                </p>
                <div style="border: 1px solid #fecdd3; border-radius: 14px; padding: 10px 12px; background: #fff1f2; color: #9f1239; font-size: 12px; line-height: 1.4;">
                    <strong>Motivo informado:</strong> "${rejectionReason}"
                </div>
            </div>
        `;

        const result = await Swal.fire({
            title: decision === 'approved' ? 'Aprovar Participações?' : 'Recusar Proposta?',
            html: htmlContent,
            icon: decision === 'approved' ? 'question' : 'warning',
            showCancelButton: true,
            confirmButtonText: decision === 'approved' ? '<i class="fas fa-check mr-1.5"></i>Sim, Aprovar' : '<i class="fas fa-times mr-1.5"></i>Sim, Recusar',
            cancelButtonText: 'Voltar',
            buttonsStyling: false,
            customClass: {
                popup: 'rounded-[32px] p-6 max-w-lg',
                confirmButton: decision === 'approved'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md mr-2 text-sm'
                    : 'bg-rose-600 hover:bg-rose-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md mr-2 text-sm',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-700 px-6 py-2.5 rounded-xl font-bold transition-all text-sm',
            }
        });

        if (!result.isConfirmed) return;

        setIsSubmitting(true);
        try {
            const res = await axios.post(`/escritorio-virtual/propostas-percentual/${proposal.id}/responder`, {
                decision: decision,
                reason: decision === 'rejected' ? rejectionReason : null,
            });

            if (res.data.success) {
                await Swal.fire({
                    title: 'Resposta Registrada!',
                    text: res.data.message || 'Seu voto foi processado com sucesso.',
                    icon: 'success',
                    timer: 2500,
                    showConfirmButton: false,
                    customClass: { popup: 'rounded-[32px]' }
                });

                if (onVoted && typeof onVoted === 'function') {
                    onVoted(res.data.proposal);
                }
                onClose();
            }
        } catch (err) {
            Swal.fire({
                title: 'Erro ao registrar resposta',
                text: err.response?.data?.message || 'Ocorreu um erro ao processar seu voto.',
                icon: 'error',
                customClass: { popup: 'rounded-[32px]' }
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-3xl rounded-[40px] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-200">
                
                {/* Header Padronizado com Microinteração */}
                <ModalHeader
                    title="Aprovação Conjunta de Participações"
                    subtitle={`Obra: "${music?.title || 'Música'}"`}
                    icon="fas fa-user-check"
                    iconBgColor="bg-amber-50"
                    iconTextColor="text-amber-600"
                    iconBorderColor="border-amber-200"
                    onClose={onClose}
                    roundedTop="rounded-t-[40px]"
                />

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
                    
                    {/* Card do Solicitante com Status e ID da Proposta */}
                    <div className="p-5 rounded-3xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-xs flex items-center justify-center text-base font-black text-slate-700 shrink-0">
                                {requester?.photo ? (
                                    <img src={requester.photo} alt={requester.name} className="w-full h-full object-cover" />
                                ) : (
                                    (requester?.name || 'C').charAt(0).toUpperCase()
                                )}
                            </div>
                            <div className="min-w-0">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Solicitado por:</span>
                                <h4 className="text-sm sm:text-base font-black text-slate-800 truncate">{requester?.name}</h4>
                                <span className="text-xs text-slate-400 font-medium">{proposal.formatted_date}</span>
                            </div>
                        </div>
                        <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60">
                            <span className="px-3.5 py-1 rounded-xl text-xs font-black bg-amber-100 text-amber-800 border border-amber-200">
                                Proposta #{proposal.id}
                            </span>
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${
                                proposal.status === 'approved' 
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                    : proposal.status === 'rejected' 
                                    ? 'bg-rose-50 text-rose-700 border-rose-200' 
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}>
                                <i className={`fas ${
                                    proposal.status === 'approved' ? 'fa-check-circle' : proposal.status === 'rejected' ? 'fa-times-circle' : 'fa-hourglass-half'
                                } text-[11px]`}></i>
                                {proposal.status === 'pending' ? 'Aguardando Aprovação' : (proposal.status === 'approved' ? 'Aprovada' : 'Recusada')}
                            </span>
                        </div>
                    </div>

                    {/* Comparativo de Partilha: Atual vs Proposta */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Partilha Anterior/Vigente */}
                        <div className="p-5 rounded-3xl bg-slate-50 border border-slate-200/80">
                            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                <i className="fas fa-history text-slate-400"></i>
                                Divisão Atual (Vigente):
                            </h4>
                            <div className="space-y-2">
                                {originalShares.map((c, i) => (
                                    <div key={i} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-200/60 last:border-0">
                                        <span className="font-bold text-slate-700 truncate max-w-[140px]">{c.name || 'Compositor'}</span>
                                        <span className="font-black text-slate-500">{parseFloat(c.share || 0).toFixed(2)}%</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Nova Partilha Proposta */}
                        <div className="p-5 rounded-3xl bg-amber-50/50 border border-amber-200">
                            <h4 className="text-xs font-black text-amber-800 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                <i className="fas fa-sparkles text-amber-600"></i>
                                Nova Partilha Proposta:
                            </h4>
                            <div className="space-y-2">
                                {proposedShares.map((c, i) => (
                                    <div key={i} className="flex items-center justify-between text-xs py-1.5 border-b border-amber-200/60 last:border-0">
                                        <span className="font-bold text-slate-800 truncate max-w-[140px]">{c.name || 'Compositor'}</span>
                                        <span className="font-black text-amber-700">{parseFloat(c.share || 0).toFixed(2)}%</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Status das Aprovações dos Participantes (com direito a voto) */}
                    <div className="space-y-3">
                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center justify-between px-1">
                            <span>Status das Aprovações ({approvals.filter(a => a.status === 'approved').length}/{approvals.length}):</span>
                        </h4>

                        <div className="space-y-2.5">
                            {approvals.map((appr) => {
                                const u = appr.user_data;
                                const isApproved = (appr.status === 'approved');
                                const isRejected = (appr.status === 'rejected');

                                return (
                                    <div 
                                        key={appr.id}
                                        className={`p-4 rounded-3xl border flex items-center justify-between gap-3 ${
                                            isApproved 
                                                ? 'bg-emerald-50/50 border-emerald-200' 
                                                : isRejected 
                                                    ? 'bg-rose-50/50 border-rose-200' 
                                                    : 'bg-slate-50 border-slate-200/80'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-2xl overflow-hidden bg-white border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700 shrink-0">
                                                {u?.photo ? (
                                                    <img src={u.photo} alt={u.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    (u?.name || 'C').charAt(0).toUpperCase()
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-black text-slate-800 truncate">{u?.name}</p>
                                                <p className="text-[10px] text-slate-400 font-medium">
                                                    {isApproved ? `Aceito em ${appr.responded_at || '—'}` : isRejected ? `Recusado em ${appr.responded_at || '—'}` : 'Aguardando resposta'}
                                                </p>
                                            </div>
                                        </div>

                                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border shrink-0 ${
                                            isApproved 
                                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200' 
                                                : isRejected 
                                                    ? 'bg-rose-100 text-rose-800 border-rose-200' 
                                                    : 'bg-amber-100 text-amber-800 border-amber-200'
                                        }`}>
                                            {isApproved ? (
                                                <>
                                                    <i className="fas fa-check-circle text-emerald-600 text-[11px]"></i>
                                                    <span>Aprovado</span>
                                                </>
                                            ) : isRejected ? (
                                                <>
                                                    <i className="fas fa-times-circle text-rose-600 text-[11px]"></i>
                                                    <span>Recusado</span>
                                                </>
                                            ) : (
                                                <>
                                                    <i className="fas fa-hourglass-half text-amber-600 text-[11px]"></i>
                                                    <span>Pendente</span>
                                                </>
                                            )}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Compositores Novos: apenas informados, sem direito a voto */}
                    {newComposers.length > 0 && (
                        <div className="space-y-3">
                            <h4 className="text-xs font-black text-indigo-400 uppercase tracking-widest px-1 flex items-center gap-1.5">
                                <i className="fas fa-user-plus text-[10px]"></i>
                                <span>Novos Compositores Propostos:</span>
                            </h4>
                            <div className="space-y-2">
                                {newComposers.map((c, i) => (
                                    <div key={i} className="p-4 rounded-3xl border border-indigo-100 bg-indigo-50/40 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0">
                                                {(c.name || 'N').charAt(0).toUpperCase()}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-black text-slate-800 truncate">{c.name || 'Compositor'}</p>
                                                <p className="text-[10px] text-slate-400 font-medium">Sendo incluído nesta proposta</p>
                                            </div>
                                        </div>
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border bg-indigo-100 text-indigo-700 border-indigo-200 shrink-0">
                                            <i className="fas fa-info-circle text-indigo-500 text-[11px]"></i>
                                            <span>Informado</span>
                                        </span>
                                    </div>
                                ))}
                                <p className="text-[10px] text-slate-400 font-medium px-1 pt-1">
                                    <i className="fas fa-info-circle mr-1"></i>
                                    Compositores novos são apenas informados sobre a proposta e não participam do processo de votação.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Caixa de Justificativa de Rejeição */}
                    {showRejectInput && (
                        <div className="p-5 rounded-3xl bg-rose-50/70 border border-rose-200 space-y-3 animate-fade-in">
                            <label className="block text-xs font-black text-rose-900 uppercase tracking-wider">
                                Informe o motivo da recusa da proposta (obrigatório):
                            </label>
                            <textarea
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                placeholder="Descreva por que discorda desta divisão proposta..."
                                rows="3"
                                className="w-full p-3.5 text-xs rounded-2xl border border-rose-300 focus:ring-4 focus:ring-rose-500/20 focus:border-rose-500 bg-white font-medium"
                            ></textarea>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowRejectInput(false)}
                                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleVote('rejected')}
                                    disabled={isSubmitting || !rejectionReason.trim()}
                                    className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black transition-all disabled:opacity-50"
                                >
                                    {isSubmitting ? 'Processando...' : 'Confirmar Recusa'}
                                </button>
                            </div>
                        </div>
                    )}

                </div>

                {/* Footer com Ações de Votação */}
                <div className="p-6 md:p-8 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-3 rounded-2xl bg-white border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-100 transition-all"
                    >
                        Fechar
                    </button>

                    {canVote && !showRejectInput && (
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setShowRejectInput(true)}
                                disabled={isSubmitting}
                                className="px-5 py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-sm transition-all border border-rose-200 active:scale-95"
                            >
                                <i className="fas fa-times mr-1.5"></i>
                                Recusar
                            </button>
                            <button
                                type="button"
                                onClick={() => handleVote('approved')}
                                disabled={isSubmitting}
                                className="px-7 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {isSubmitting ? (
                                    <i className="fas fa-spinner fa-spin"></i>
                                ) : (
                                    <i className="fas fa-check"></i>
                                )}
                                <span>Aprovar Solicitação</span>
                            </button>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

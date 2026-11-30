import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { broadcastTopAgendaChange } from '@/Utils/topAgendasSync';

export default function MicroCheckoutModal({
    isOpen,
    onClose,
    agenda,
    userBalance = { credits: 0, creditos_rodas: 0, saldo_rodas_total: 0 },
    onSuccess,
}) {
    if (!isOpen || !agenda) return null;

    const { auth } = usePage().props;
    const currentUser = auth?.user || null;
    const isGerente = currentUser && Number(agenda.gerente_id) === Number(currentUser.id);
    const isAdmin = Boolean(currentUser?.is_admin || ['admin', 'super-admin'].includes(auth?.activeRole) || currentUser?.roles?.some(r => ['admin', 'super-admin'].includes(r.slug || r.name)));
    const isExempt = isGerente || isAdmin;

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [confirmedData, setConfirmedData] = useState(null);

    const custoOriginal = Number(agenda.custo_roda_creditos || 0);
    const custoRoda = isExempt ? 0 : custoOriginal;
    const saldoAtual = Number(userBalance.saldo_rodas_total || 0);
    const novoSaldo = Math.max(0, saldoAtual - custoRoda);

    const usarRodas = Math.min(custoRoda, Number(userBalance.creditos_rodas || 0));
    const usarNormais = Math.max(0, custoRoda - usarRodas);

    const diasPrazo = Number(agenda.prazo_cancelamento_dias || 2);
    const textoPrazoDias = diasPrazo === 1 ? '1 dia antes' : `${diasPrazo} dias antes`;
    const custoGuia = Number(agenda.custo_guia_estimado || 150);
    const dataRodaObj = agenda.data_hora ? new Date(agenda.data_hora) : null;
    const prazoCancelamentoObj = agenda.prazo_cancelamento
        ? new Date(agenda.prazo_cancelamento)
        : (dataRodaObj ? new Date(dataRodaObj.getTime() - diasPrazo * 24 * 60 * 60 * 1000) : null);
    const prazoFormatado = prazoCancelamentoObj
        ? prazoCancelamentoObj.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
        : `${textoPrazoDias} da roda`;

    const gerenteNome = agenda.gerente?.nome_artistico || agenda.gerente?.name || 'Facilitador';
    const dataFormatada = agenda.data ? new Date(agenda.data + 'T00:00:00').toLocaleDateString('pt-BR') : '';
    const horaFormatada = agenda.hora ? agenda.hora.substring(0, 5) : '';

    const handleConfirmar = async () => {
        setIsSubmitting(true);
        try {
            const res = await axios.post(`/escritorio-virtual/topagendas/${agenda.id}/aceitar`);
            if (res.data?.success) {
                setConfirmedData(res.data);
                const actualCredits = typeof res.data.credits !== 'undefined'
                    ? Number(res.data.credits)
                    : (typeof res.data.available !== 'undefined' ? Number(res.data.available) : novoSaldo);
                const actualSaldoTotal = typeof res.data.saldo_rodas_total !== 'undefined'
                    ? Number(res.data.saldo_rodas_total)
                    : (typeof res.data.available !== 'undefined' ? Number(res.data.available) : novoSaldo);

                window.dispatchEvent(new CustomEvent('creditsUpdated', {
                    detail: {
                        credits: actualCredits,
                        creditos_rodas: Number(res.data.creditos_rodas || 0),
                        saldo_rodas_total: actualSaldoTotal,
                        agendaId: agenda.id,
                    }
                }));
                broadcastTopAgendaChange({ action: 'participacao_confirmada', agendaId: agenda.id });
                onSuccess?.(res.data);
            }
        } catch (err) {
            const data = err.response?.data;
            if (data?.insufficient_credits) {
                onClose();
                window.dispatchEvent(new CustomEvent('openCreditModal', {
                    detail: {
                        agendaContext: {
                            agendaId: agenda.id,
                            titulo: agenda.titulo,
                            required: data.required,
                            available: data.available,
                            missing: data.missing,
                        },
                    },
                }));
            } else {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção',
                    text: data?.message || 'Não foi possível confirmar sua participação.',
                    confirmButtonColor: '#4f46e5',
                });
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
            onClick={confirmedData ? onClose : undefined}
        >
            <div
                className="bg-slate-900 border border-white/15 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Accent glow bar */}
                <div className={`h-1.5 shrink-0 ${confirmedData ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500'}`}></div>

                {confirmedData ? (
                    /* Tela de Sucesso */
                    <div className="p-6 sm:p-8 text-center space-y-5 animate-in fade-in duration-300">
                        <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500/50 flex items-center justify-center mx-auto text-emerald-400 text-2xl shadow-lg shadow-emerald-500/20">
                            <i className="fas fa-check"></i>
                        </div>

                        <div>
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 mb-2">
                                <span>🎉 Presença Confirmada!</span>
                            </div>
                            <h3 className="text-xl sm:text-2xl font-black text-white">
                                Inscrição Realizada com Sucesso!
                            </h3>
                            <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                                Seu investimento de <strong className="text-emerald-400">
                                    {confirmedData && typeof confirmedData.creditos_rodas_debited !== 'undefined' && typeof confirmedData.creditos_normais_debited !== 'undefined'
                                        ? (confirmedData.creditos_rodas_debited + confirmedData.creditos_normais_debited)
                                        : custoRoda} créditos
                                </strong> foi abatido com sucesso e enviamos um <strong>e-mail de boas-vindas com todas as informações da roda de composição</strong> para a sua caixa de entrada.
                            </p>
                        </div>

                        {/* Card Resumo da Confirmação */}
                        <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 text-left text-xs space-y-2">
                            <div className="font-bold text-white text-sm line-clamp-1">{agenda.titulo}</div>
                            <div className="flex flex-wrap items-center gap-3 text-slate-400">
                                <span><i className="fas fa-calendar-alt text-indigo-400 mr-1"></i> {dataFormatada} às {horaFormatada}</span>
                                <span><i className="fas fa-crown text-purple-400 mr-1"></i> Facilitador: {gerenteNome}</span>
                            </div>
                            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-slate-300">
                                <span>Novo saldo de créditos:</span>
                                <span className="font-black text-white text-sm">
                                    {confirmedData && typeof confirmedData.saldo_rodas_total !== 'undefined'
                                        ? confirmedData.saldo_rodas_total
                                        : (confirmedData && typeof confirmedData.available !== 'undefined' ? confirmedData.available : novoSaldo)} créditos
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                            <a
                                href={`/escritorio-virtual/topagendas?agenda=${agenda.id}`}
                                className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all"
                            >
                                <i className="fas fa-calendar-alt"></i>
                                <span>Ver no Escritório Virtual</span>
                            </a>
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-full sm:w-auto px-5 py-2.5 rounded-2xl border border-white/20 hover:border-white/40 text-slate-300 hover:text-white text-xs font-semibold transition-colors"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                ) : isGerente ? (
                    /* Facilitador já faz parte da roda e é isento */
                    <div className="p-6 sm:p-8 text-center space-y-5 animate-in fade-in duration-300">
                        <div className="w-16 h-16 rounded-full bg-indigo-500/20 border-2 border-indigo-500/50 flex items-center justify-center mx-auto text-indigo-400 text-2xl shadow-lg shadow-indigo-500/20">
                            <i className="fas fa-crown text-amber-300"></i>
                        </div>

                        <div>
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-2">
                                <span>Facilitador da Roda</span>
                            </div>
                            <h3 className="text-xl sm:text-2xl font-black text-white">
                                Você já faz parte desta roda!
                            </h3>
                            <p className="mt-2 text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                                Você abriu esta roda de composição e já está confirmado como facilitador com <strong>isenção total de qualquer taxa</strong>. Não é necessário realizar checkout.
                            </p>
                        </div>

                        <div className="pt-2 flex justify-center">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md cursor-pointer"
                            >
                                Entendido
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Tela do Micro Checkout */
                    <>
                        {/* Header */}
                        <div className="p-5 sm:p-6 border-b border-white/10 flex items-start justify-between gap-4">
                            <div>
                                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-2">
                                    <i className="fas fa-coins text-[9px] text-indigo-400"></i>
                                    <span>Micro Checkout • Inscrição</span>
                                </div>
                                <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                                    Confirmar Participação na Roda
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
                            {/* Card da Roda */}
                            <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/10">
                                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                                    Roda de Composição
                                </span>
                                <h4 className="text-sm sm:text-base font-bold text-white line-clamp-1">
                                    {agenda.titulo}
                                </h4>
                                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                                    {dataFormatada && (
                                        <span className="flex items-center gap-1.5">
                                            <i className="fas fa-calendar-alt text-indigo-400"></i>
                                            {dataFormatada} às {horaFormatada} ({agenda.duracao_minutos} min)
                                        </span>
                                    )}
                                    <span className="flex items-center gap-1.5">
                                        <i className="fas fa-crown text-purple-400"></i>
                                        Facilitador: <strong className="text-slate-200">{gerenteNome}</strong>
                                    </span>
                                </div>
                            </div>

                            {/* Resumo Financeiro (Quanto tem de crédito, investimento e quanto vai ficar de saldo) */}
                            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-950/60 via-slate-900 to-purple-950/60 border border-indigo-500/30 shadow-inner space-y-3">
                                <div className="text-[11px] font-black uppercase tracking-wider text-indigo-300 flex items-center gap-2">
                                    <i className="fas fa-wallet text-indigo-400"></i>
                                    <span>Resumo Financeiro do Investimento</span>
                                </div>

                                <div className="space-y-2 text-xs">
                                    {/* Quanto ele tem de crédito */}
                                    <div className="flex items-center justify-between text-slate-300">
                                        <span className="flex items-center gap-1.5">
                                            <i className="fas fa-coins text-amber-400 text-xs"></i>
                                            <span>Seu crédito atual:</span>
                                        </span>
                                        <span className="font-bold text-white text-sm">
                                            {saldoAtual} {saldoAtual === 1 ? 'crédito' : 'créditos'}
                                        </span>
                                    </div>

                                    {/* Qual o investimento */}
                                    <div className="flex items-center justify-between text-slate-300">
                                        <span className="flex items-center gap-1.5">
                                            <i className={`fas ${isAdmin ? 'fa-shield-alt text-emerald-400' : 'fa-arrow-down text-rose-400'} text-xs`}></i>
                                            <span>Investimento na roda:</span>
                                        </span>
                                        {isAdmin ? (
                                            <span className="font-bold text-emerald-400 text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                                                0 créditos (Isenção Administrador)
                                            </span>
                                        ) : (
                                            <span className="font-black text-rose-400 text-sm">
                                                - {custoRoda} {custoRoda === 1 ? 'crédito' : 'créditos'}
                                            </span>
                                        )}
                                    </div>

                                    {/* Sub-detalhamento se usar creditos_rodas */}
                                    {custoRoda > 0 && usarRodas > 0 && (
                                        <div className="text-[11px] text-slate-400 pl-4 py-0.5 border-l-2 border-indigo-500/40 space-y-0.5">
                                            <div>• {usarRodas} crédito(s) do saldo exclusivo de rodas</div>
                                            {usarNormais > 0 && <div>• {usarNormais} crédito(s) do saldo regular</div>}
                                        </div>
                                    )}

                                    {/* Linha Divisória */}
                                    <div className="border-t border-white/10 pt-2 flex items-center justify-between text-slate-200">
                                        <span className="font-bold text-xs uppercase tracking-wide flex items-center gap-1.5 text-emerald-300">
                                            <i className="fas fa-piggy-bank"></i>
                                            <span>Saldo restante após confirmação:</span>
                                        </span>
                                        <span className="font-black text-emerald-400 text-base">
                                            = {novoSaldo} {novoSaldo === 1 ? 'crédito' : 'créditos'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Detalhes de Guia e Regra de Prazo */}
                            <div className="p-3.5 rounded-xl bg-slate-800/50 border border-white/10 space-y-1.5 text-[11px] text-slate-400 leading-relaxed">
                                <div className="text-slate-300 font-semibold flex items-center gap-1.5">
                                    <i className="fas fa-microphone-alt text-indigo-400"></i>
                                    <span>Guia estimada: {custoGuia} créditos (infraestrutura + produção musical).</span>
                                </div>
                                <div className="text-amber-300/90 flex items-start gap-1.5">
                                    <i className="fas fa-exclamation-triangle text-amber-400 shrink-0 mt-0.5"></i>
                                    <span>
                                        <strong>Regra de Cancelamento ({textoPrazoDias}):</strong> Você tem até <strong>{prazoFormatado}</strong> para cancelar sem penalidade integral. Em caso de cancelamento no prazo, 50% é retido e 50% retorna como créditos exclusivos para futuras rodas.
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-5 sm:p-6 border-t border-white/10 bg-slate-950/50 flex items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSubmitting}
                                className="px-4 py-2.5 rounded-2xl border border-white/20 hover:border-white/40 text-slate-300 hover:text-white text-xs font-semibold transition-all disabled:opacity-50"
                            >
                                Voltar
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmar}
                                disabled={isSubmitting}
                                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 via-indigo-600 to-purple-600 hover:from-emerald-500 hover:via-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all cursor-pointer active:scale-98 disabled:opacity-60"
                            >
                                {isSubmitting ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin text-xs"></i>
                                        <span>{isAdmin ? 'Confirmando presença...' : 'Confirmando e debitando...'}</span>
                                    </>
                                ) : (
                                    <>
                                        <span>{isAdmin ? 'Confirmar Presença (Isento)' : 'Avançar e Confirmar Inscrição'}</span>
                                        <i className="fas fa-arrow-right text-[11px]"></i>
                                    </>
                                )}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

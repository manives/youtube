import React, { useState, useMemo } from 'react';
import { router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import { broadcastTopAgendaChange } from '@/Utils/topAgendasSync';
import ModalHeader from '@/components/ModalHeader';

export default function BulkCancelModal({
    isOpen,
    onClose,
    onSuccess,
    selectedAgendas: rawSelectedAgendas = []
}) {
    const [motivo, setMotivo] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Garante que a lista de agendas seja estritamente única por ID
    const selectedAgendas = useMemo(() => {
        const map = new Map();
        (rawSelectedAgendas || []).forEach(ag => {
            if (ag && ag.id != null) {
                const idNum = Number(ag.id);
                if (!map.has(idNum)) {
                    map.set(idNum, ag);
                }
            }
        });
        return Array.from(map.values());
    }, [rawSelectedAgendas]);

    // Métricas financeiras e de participantes das agendas selecionadas
    const stats = useMemo(() => {
        let participantesPagosCount = 0;
        let totalCreditosEstorno = 0;
        let agendasComPagamento = 0;
        let agendasSemPagamento = 0;

        selectedAgendas.forEach(ag => {
            const pagos = (ag.participantes || []).filter(
                p => p.status_financeiro === 'pago' && Number(p.creditos_investidos) > 0
            );

            if (pagos.length > 0) {
                agendasComPagamento++;
                participantesPagosCount += pagos.length;
                totalCreditosEstorno += pagos.reduce((sum, p) => sum + Number(p.creditos_investidos || 0), 0);
            } else {
                agendasSemPagamento++;
            }
        });

        return {
            totalAgendas: selectedAgendas.length,
            agendasComPagamento,
            agendasSemPagamento,
            participantesPagosCount,
            totalCreditosEstorno,
        };
    }, [selectedAgendas]);

    if (!isOpen || selectedAgendas.length === 0) return null;
    if (typeof document === 'undefined') return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmitting(true);

        const agendaIds = Array.from(new Set(selectedAgendas.map(a => Number(a.id))));

        router.post(route('topagendas.cancelar-lote'), {
            agenda_ids: agendaIds,
            motivo: motivo.trim() || null,
        }, {
            onSuccess: () => {
                setSubmitting(false);
                if (typeof onSuccess === 'function') {
                    onSuccess();
                } else {
                    onClose();
                }

                window.dispatchEvent(new CustomEvent('creditsUpdated'));
                broadcastTopAgendaChange({ action: 'bulk_cancelled', agendaIds });

                let msgText = `${stats.totalAgendas} agenda(s) cancelada(s) com sucesso.`;
                if (stats.totalCreditosEstorno > 0) {
                    msgText += ` Foram estornados ${stats.totalCreditosEstorno} créditos para ${stats.participantesPagosCount} participante(s). Todos foram notificados.`;
                } else {
                    msgText += ` As agendas futuras foram canceladas e os convidados vinculados foram informados.`;
                }

                Swal.fire({
                    icon: 'success',
                    title: 'Agendas Canceladas!',
                    text: msgText,
                    confirmButtonColor: '#4f46e5',
                });
            },
            onError: (err) => {
                setSubmitting(false);
                const errorMsg = err?.agenda_ids || err?.message || 'Ocorreu um erro ao cancelar as agendas selecionadas.';
                Swal.fire({
                    icon: 'error',
                    title: 'Falha no Cancelamento',
                    text: errorMsg,
                    confirmButtonColor: '#4f46e5',
                });
            },
        });
    };

    return (
        <div 
            className="fixed inset-0 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200"
            style={{ zIndex: 100050 }}
            onClick={(e) => {
                if (e.target === e.currentTarget && !submitting) {
                    onClose();
                }
            }}
        >
            <div 
                className="bg-[#FAF8FE] rounded-3xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-200/80 overflow-hidden relative animate-in zoom-in-95 duration-150"
                style={{ zIndex: 100051 }}
                onClick={e => e.stopPropagation()}
            >
                <ModalHeader
                    title="Cancelar Agendas em Lote"
                    subtitle={`Cancelamento simultâneo de ${stats.totalAgendas} roda(s) de composição`}
                    icon="fas fa-ban"
                    iconBgColor="bg-rose-50"
                    iconTextColor="text-rose-600"
                    iconBorderColor="border-rose-100"
                    onClose={onClose}
                    roundedTop="rounded-t-3xl"
                />

                <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
                    {/* Alerta de Estorno se houver participantes com créditos deduzidos */}
                    {stats.participantesPagosCount > 0 ? (
                        <div className="p-4 bg-emerald-50/90 rounded-2xl border border-emerald-200 text-xs text-emerald-950 flex items-start gap-3 shadow-xs">
                            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                                <i className="fas fa-coins text-sm"></i>
                            </div>
                            <div className="space-y-1">
                                <p className="font-bold text-emerald-900">Estorno Automático Integral Garantido</p>
                                <p className="text-[11px] leading-relaxed text-emerald-800">
                                    <strong>{stats.participantesPagosCount} participante(s)</strong> que já haviam confirmado presença e tiveram dedução de saldo receberão imediatamente o estorno integral de <strong>{stats.totalCreditosEstorno} créditos</strong> de volta em suas contas.
                                </p>
                            </div>
                        </div>
                    ) : null}

                    {/* Alerta de Notificação geral */}
                    <div className="p-4 bg-rose-50/80 rounded-2xl border border-rose-200/80 text-xs text-rose-950 flex items-start gap-3 shadow-xs">
                        <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                            <i className="fas fa-bell text-sm"></i>
                        </div>
                        <div className="space-y-1">
                            <p className="font-bold text-rose-900">Comunicação Oficial nos 3 Canais</p>
                            <p className="text-[11px] leading-relaxed text-rose-800">
                                {stats.agendasSemPagamento > 0 && stats.participantesPagosCount === 0 ? (
                                    <>Todos os compositores e convidados vinculados serão comunicados por <strong>E-mail</strong>, <strong>Sino</strong> e <strong>WebPush</strong> de que as agendas futuras foram canceladas.</>
                                ) : (
                                    <>Todos os participantes serão notificados do cancelamento. Aqueles com inscrição confirmada receberão a comunicação oficial com a confirmação da devolução dos créditos.</>
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Lista Prévia das Agendas Selecionadas */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                                Agendas Selecionadas ({stats.totalAgendas})
                            </label>
                            <span className="text-[10px] text-slate-400 font-medium">
                                {stats.agendasComPagamento > 0 ? `${stats.agendasComPagamento} com inscritos pagos` : 'Sem inscrições pagas'}
                            </span>
                        </div>

                        <div className="max-h-44 overflow-y-auto space-y-2 pr-1 rounded-2xl border border-slate-200/80 bg-white p-3">
                            {selectedAgendas.map((ag) => {
                                const pagosDaAgenda = (ag.participantes || []).filter(
                                    p => p.status_financeiro === 'pago' && Number(p.creditos_investidos) > 0
                                );
                                const dataFmt = ag.data 
                                    ? new Date(String(ag.data).substring(0, 10) + 'T00:00:00').toLocaleDateString('pt-BR') 
                                    : '';

                                return (
                                    <div 
                                        key={ag.id}
                                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3 text-xs"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="font-bold text-slate-800 truncate">
                                                {ag.titulo}
                                            </div>
                                            <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                                <span>📅 {dataFmt} às {ag.hora?.substring(0, 5)}</span>
                                                {ag.projeto && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="truncate">{ag.projeto.name}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            {pagosDaAgenda.length > 0 ? (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                                    <i className="fas fa-undo-alt text-[9px]"></i>
                                                    Estorno: {pagosDaAgenda.reduce((s, p) => s + Number(p.creditos_investidos || 0), 0)} cr
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                                                    Sem débito
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Motivo do Cancelamento */}
                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                                Motivo do Cancelamento <span className="text-slate-400 font-normal">(opcional)</span>
                            </label>
                            <span className="text-[10px] text-slate-400 font-medium">
                                {motivo.length}/500 caracteres
                            </span>
                        </div>
                        <textarea
                            rows={3}
                            maxLength={500}
                            placeholder="Ex: Imprevisto de agenda do facilitador, reagrupamento de cronograma..."
                            value={motivo}
                            onChange={e => setMotivo(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs text-slate-800 placeholder-slate-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none resize-none transition-all shadow-xs"
                        ></textarea>
                    </div>

                    {/* Ações do Rodapé */}
                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                            Voltar
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-rose-600/30 flex items-center gap-2 disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {submitting ? (
                                <>
                                    <i className="fas fa-spinner fa-spin text-xs"></i>
                                    <span>Cancelando...</span>
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-ban text-xs"></i>
                                    <span>Cancelar {stats.totalAgendas} Agenda(s)</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

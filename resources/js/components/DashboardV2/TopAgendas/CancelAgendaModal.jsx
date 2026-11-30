import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';
import { broadcastTopAgendaChange } from '@/Utils/topAgendasSync';

export default function CancelAgendaModal({ isOpen, onClose, onSuccess, agenda }) {
    if (!isOpen || !agenda) return null;
    if (typeof document === 'undefined') return null;

    const [motivo, setMotivo] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const participantesPagos = (agenda.participantes || []).filter(
        p => p.status_financeiro === 'pago' && Number(p.creditos_investidos) > 0
    );
    const creditosEstornar = participantesPagos.reduce(
        (sum, p) => sum + Number(p.creditos_investidos || 0), 0
    );

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!motivo.trim()) return;

        setSubmitting(true);

        router.post(route('topagendas.cancelar', agenda.id), {
            motivo: motivo.trim(),
        }, {
            onSuccess: () => {
                setSubmitting(false);
                broadcastTopAgendaChange({ action: 'cancelled', agendaId: agenda.id });
                if (typeof onSuccess === 'function') {
                    onSuccess();
                } else {
                    onClose();
                }
                Swal.fire({
                    icon: 'warning',
                    title: 'Roda Cancelada!',
                    text: 'A roda foi cancelada com sucesso. Todos os participantes vinculados foram notificados em todos os canais da plataforma com o motivo informado.',
                    timer: 4000,
                    showConfirmButton: false,
                });
            },
            onError: () => setSubmitting(false),
        });
    };

    const modalContent = (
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
                className="bg-[#FAF8FE] rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200/80 overflow-hidden relative animate-in zoom-in-95 duration-150"
                style={{ zIndex: 100051 }}
                onClick={e => e.stopPropagation()}
            >
                <ModalHeader
                    title="Cancelar Roda de Composição"
                    subtitle={agenda.titulo}
                    icon="fas fa-ban"
                    iconBgColor="bg-rose-50"
                    iconTextColor="text-rose-600"
                    iconBorderColor="border-rose-100"
                    onClose={onClose}
                    roundedTop="rounded-t-3xl"
                />

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Notice informativo de estorno e canais */}
                    {participantesPagos.length > 0 ? (
                        <div className="p-4 bg-emerald-50/90 rounded-2xl border border-emerald-200 text-xs text-emerald-950 flex items-start gap-3 shadow-xs">
                            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                                <i className="fas fa-coins text-sm"></i>
                            </div>
                            <div className="space-y-1">
                                <p className="font-bold text-emerald-900">Estorno Automático Integral</p>
                                <p className="text-[11px] leading-relaxed text-emerald-800">
                                    <strong>{participantesPagos.length} participante(s)</strong> confirmados receberão estorno integral de <strong>{creditosEstornar} créditos</strong> de volta em suas contas imediatamente.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-800 flex items-start gap-3 shadow-xs">
                            <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                                <i className="fas fa-info-circle text-sm"></i>
                            </div>
                            <div className="space-y-1">
                                <p className="font-bold text-slate-900">Agenda Futura Sem Deduções</p>
                                <p className="text-[11px] leading-relaxed text-slate-600">
                                    Esta agenda não possui participantes com créditos deduzidos. Todos os convidados vinculados serão avisados do cancelamento da sessão futura.
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="p-4 bg-rose-50/80 rounded-2xl border border-rose-200/80 text-xs text-rose-900 flex items-start gap-3 shadow-xs">
                        <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                            <i className="fas fa-bell"></i>
                        </div>
                        <div className="space-y-1">
                            <p className="font-bold text-rose-950">Notificação Automática nos 3 Canais</p>
                            <p className="text-[11px] leading-relaxed text-rose-800">
                                Ao confirmar o cancelamento, <strong>todos os usuários vinculados</strong> receberão imediatamente a notificação pelo <strong>Sino da Plataforma</strong>, <strong>WebPush</strong> e <strong>E-mail</strong>.
                            </p>
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                                Motivo do Cancelamento <span className="text-rose-500">*</span>
                            </label>
                            <span className="text-[10px] text-slate-400 font-medium">
                                {motivo.length}/500 caracteres
                            </span>
                        </div>
                        <textarea
                            required
                            rows={4}
                            maxLength={500}
                            autoFocus
                            placeholder="Informe detalhadamente o motivo para conhecimento dos compositores participantes..."
                            value={motivo}
                            onChange={e => setMotivo(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs text-slate-800 placeholder-slate-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none resize-none transition-all shadow-xs"
                        ></textarea>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors disabled:opacity-50"
                        >
                            Voltar
                        </button>
                        <button
                            type="submit"
                            disabled={submitting || !motivo.trim()}
                            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-rose-600/30 flex items-center gap-2 disabled:opacity-50 transition-all"
                        >
                            {submitting ? (
                                <>
                                    <i className="fas fa-spinner fa-spin"></i>
                                    <span>Cancelando e Notificando...</span>
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-ban"></i>
                                    <span>Confirmar Cancelamento</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}

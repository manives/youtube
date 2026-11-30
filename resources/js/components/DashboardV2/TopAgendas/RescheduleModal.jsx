import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';
import { broadcastTopAgendaChange } from '@/Utils/topAgendasSync';

export default function RescheduleModal({ isOpen, onClose, onSuccess, agenda }) {
    if (!isOpen || !agenda) return null;
    if (typeof document === 'undefined') return null;

    const [novaData, setNovaData] = useState(agenda.data ? agenda.data.split('T')[0] : '');
    const [novaHora, setNovaHora] = useState(agenda.hora ? agenda.hora.substring(0, 5) : '');
    const [motivo, setMotivo] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmitting(true);

        router.post(route('topagendas.remarcar', agenda.id), {
            nova_data: novaData,
            nova_hora: novaHora,
            motivo: motivo,
        }, {
            onSuccess: () => {
                setSubmitting(false);
                broadcastTopAgendaChange({ action: 'rescheduled', agendaId: agenda.id });
                if (typeof onSuccess === 'function') {
                    onSuccess();
                } else {
                    onClose();
                }
                Swal.fire({
                    icon: 'success',
                    title: 'Roda Remarcada!',
                    text: 'Apenas os participantes ativos vinculados foram notificados sobre o novo horário.',
                    timer: 3000,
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
                className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden relative animate-in zoom-in-95 duration-150"
                style={{ zIndex: 100051 }}
                onClick={e => e.stopPropagation()}
            >
                <ModalHeader
                    title="Remarcar Roda de Composição"
                    subtitle={agenda.titulo}
                    icon="fas fa-clock"
                    iconBgColor="bg-amber-50"
                    iconTextColor="text-amber-600"
                    iconBorderColor="border-amber-100/60"
                    onClose={onClose}
                    roundedTop="rounded-t-3xl"
                />

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Notice */}
                    <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2.5">
                        <i className="fas fa-info-circle text-amber-600 mt-0.5 shrink-0"></i>
                        <span>
                            <strong>Regra de Remarcação:</strong> Apenas os <strong>usuários ativos</strong> (que não tenham sido removidos e nem declinado o convite) serão notificados sobre a nova data.
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Nova Data</label>
                            <input
                                type="date"
                                required
                                min={new Date().toISOString().split('T')[0]}
                                value={novaData}
                                onChange={e => setNovaData(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:border-amber-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold uppercase text-slate-700 mb-1">Novo Horário</label>
                            <input
                                type="time"
                                required
                                value={novaHora}
                                onChange={e => setNovaHora(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:border-amber-500 outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold uppercase text-slate-700 mb-1">
                            Motivo da Remarcação (opcional)
                        </label>
                        <textarea
                            rows={2}
                            placeholder="Ex: Ajuste para conciliar a agenda do produtor musical..."
                            value={motivo}
                            onChange={e => setMotivo(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:border-amber-500 outline-none resize-none"
                        ></textarea>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50"
                        >
                            Voltar
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-md shadow-amber-500/30 flex items-center gap-1.5 disabled:opacity-50"
                        >
                            {submitting ? 'Remarcando...' : 'Confirmar e Notificar Ativos'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}

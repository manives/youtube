import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { 
    RotateCcw, ShieldAlert, CheckCircle2, AlertTriangle, 
    X, DollarSign, ArrowRight, Loader2, Info, Building, Music, Users
} from 'lucide-react';

const REASON_OPTIONS = [
    { value: 'CUSTOMER_REQUEST', label: 'Solicitação do Cliente (Desistência)' },
    { value: 'CONTRACT_CANCELLATION', label: 'Cancelamento Contratual (Regra dos 7 Dias)' },
    { value: 'LICENSING_CANCELLED', label: 'Licenciamento Cancelado' },
    { value: 'DUPLICATE_PAYMENT', label: 'Pagamento em Duplicidade' },
    { value: 'INCORRECT_AMOUNT', label: 'Valor Cobrado Incorretamente' },
    { value: 'ORDER_CANCELLED', label: 'Pedido Cancelado' },
    { value: 'SERVICE_NOT_DELIVERED', label: 'Serviço Não Entregue' },
    { value: 'ADMINISTRATIVE_ERROR', label: 'Erro Operacional / Administrativo' },
    { value: 'FRAUD', label: 'Suspeita de Fraude' },
    { value: 'OTHER', label: 'Outro (Justificativa Obrigatória)' }
];

export default function RefundModal({ isOpen, onClose, transaction, onSuccess }) {
    if (!isOpen || !transaction) return null;

    const availableAmount = transaction.available_refund_amount ?? (transaction.amount - (transaction.total_refunded_amount || 0));
    
    const [refundType, setRefundType] = useState('FULL');
    const [amount, setAmount] = useState(availableAmount.toFixed(2));
    const [reasonCode, setReasonCode] = useState('CONTRACT_CANCELLATION');
    const [reasonDescription, setReasonDescription] = useState('');
    const [policyType, setPolicyType] = useState('PROPORTIONAL');
    const [simulation, setSimulation] = useState(null);
    const [isSimulating, setIsSimulating] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    // Ajusta o valor quando muda de Total para Parcial
    const handleTypeChange = (type) => {
        setRefundType(type);
        if (type === 'FULL') {
            setAmount(availableAmount.toFixed(2));
        }
    };

    // Efeito para simular o impacto financeiro sempre que o valor ou política mudar
    useEffect(() => {
        const numAmount = parseFloat(amount);
        if (!numAmount || numAmount <= 0 || numAmount > availableAmount) {
            setSimulation(null);
            return;
        }

        const debounce = setTimeout(async () => {
            setIsSimulating(true);
            setErrorMsg('');
            try {
                const response = await axios.post(`/admin/financeiro/transacoes/${transaction.id}/refund/simulate`, {
                    amount: numAmount,
                    policy_type: policyType
                });
                if (response.data.success) {
                    setSimulation(response.data.simulation);
                }
            } catch (err) {
                setSimulation(null);
                if (err.response?.data?.message) {
                    setErrorMsg(err.response.data.message);
                }
            } finally {
                setIsSimulating(false);
            }
        }, 300);

        return () => clearTimeout(debounce);
    }, [amount, policyType, transaction.id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const numAmount = parseFloat(amount);

        if (!numAmount || numAmount <= 0) {
            Swal.fire('Atenção', 'Informe um valor válido para o estorno.', 'warning');
            return;
        }

        if (numAmount > availableAmount + 0.001) {
            Swal.fire('Valor Excedido', `O valor solicitado ultrapassa o saldo disponível de R$ ${availableAmount.toFixed(2)}`, 'error');
            return;
        }

        if (reasonCode === 'OTHER' && !reasonDescription.trim()) {
            Swal.fire('Justificativa Obrigatória', 'Para o motivo "Outro", é obrigatório preencher a descrição detalhada.', 'warning');
            return;
        }

        const confirm = await Swal.fire({
            title: 'Confirmar Estorno Financeiro?',
            html: `
                <div class="text-left text-sm space-y-2">
                    <p>Esta operação é definitiva e iniciará o estorno de <strong>R$ ${numAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>.</p>
                    <p class="text-xs text-amber-600 dark:text-amber-400 font-medium">
                        ⚠️ O estorno será enviado ao gateway PagBank e a distribuição interna será revertida de forma imutável no Ledger da plataforma.
                    </p>
                </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, Executar Estorno',
            cancelButtonText: 'Cancelar'
        });

        if (!confirm.isConfirmed) return;

        setIsSubmitting(true);
        try {
            const response = await axios.post(`/admin/financeiro/transacoes/${transaction.id}/refund`, {
                amount: numAmount,
                reason_code: reasonCode,
                reason_description: reasonDescription,
                policy_type: policyType
            });

            if (response.data.success) {
                await Swal.fire({
                    title: 'Estorno Concluído!',
                    text: response.data.message || 'O estorno foi processado e registrado com sucesso.',
                    icon: 'success',
                    timer: 2500,
                    showConfirmButton: false
                });
                onSuccess?.();
                onClose();
            }
        } catch (err) {
            const msg = err.response?.data?.message || 'Erro ao processar solicitação de estorno.';
            Swal.fire('Falha no Estorno', msg, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-900/60 backdrop-blur-sm overflow-hidden">
            <div className="relative w-full max-w-2xl bg-white dark:bg-slate-800 rounded-3xl sm:rounded-[32px] shadow-2xl border border-slate-200/80 dark:border-slate-700 overflow-hidden flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] animate-in fade-in zoom-in-95 duration-200">
                
                {/* Header */}
                <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/90 shrink-0">
                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-2xl bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                            <RotateCcw className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                                Solicitar Estorno Financeiro
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono" title={`Transação: ${transaction.order_id}`}>
                                Transação: <span className="font-medium">{transaction.order_id}</span>
                            </p>
                        </div>
                    </div>
                    <button 
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-all cursor-pointer shrink-0"
                        title="Fechar modal"
                        aria-label="Fechar"
                    >
                        <X className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
                    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 flex-1 overflow-y-auto custom-scrollbar">
                        {/* Cards de Resumo de Valores */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                        <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-center">
                            <span className="text-xs text-slate-500 dark:text-slate-400 block mb-0.5">Valor Original</span>
                            <span className="text-base font-bold text-slate-800 dark:text-slate-200">
                                R$ {transaction.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                        <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-center">
                            <span className="text-xs text-slate-500 dark:text-slate-400 block mb-0.5">Já Estornado</span>
                            <span className="text-base font-bold text-amber-600 dark:text-amber-400">
                                R$ {(transaction.total_refunded_amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                        <div className="p-3 sm:p-3.5 bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl text-center">
                            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium block mb-0.5">Disponível</span>
                            <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                                R$ {availableAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                    </div>

                    {/* Tipo de Estorno & Valor */}
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Tipo de Estorno
                            </label>
                            <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                                <button
                                    type="button"
                                    onClick={() => handleTypeChange('FULL')}
                                    className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                                        refundType === 'FULL' 
                                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                                    }`}
                                >
                                    Total (R$ {availableAmount.toFixed(2)})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTypeChange('PARTIAL')}
                                    className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                                        refundType === 'PARTIAL' 
                                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                                    }`}
                                >
                                    Parcial
                                </button>
                            </div>
                        </div>

                        {refundType === 'PARTIAL' && (
                            <div>
                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                    Valor a ser Estornado (R$)
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-sm">
                                        R$
                                    </span>
                                    <input 
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        max={availableAmount}
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 font-semibold focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                                        placeholder="0,00"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Motivo do Estorno */}
                    <div className="space-y-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                Motivo do Estorno <span className="text-red-500">*</span>
                            </label>
                            <select
                                value={reasonCode}
                                onChange={(e) => setReasonCode(e.target.value)}
                                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                            >
                                {REASON_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                Justificativa / Observações {reasonCode === 'OTHER' && <span className="text-red-500">(Obrigatória)</span>}
                            </label>
                            <textarea
                                rows="2"
                                value={reasonDescription}
                                onChange={(e) => setReasonDescription(e.target.value)}
                                placeholder="Informe os detalhes ou justificativa para este estorno..."
                                className="w-full px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all resize-none"
                            />
                        </div>
                    </div>

                    {/* Impacto Financeiro da Reversão (Split) */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/80 rounded-xl space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                                <DollarSign className="w-4 h-4 text-emerald-500" />
                                Impacto Financeiro Interno (Reversão)
                            </span>
                            {isSimulating && (
                                <span className="flex items-center gap-1 text-[11px] text-slate-400">
                                    <Loader2 className="w-3 h-3 animate-spin" /> Calculando...
                                </span>
                            )}
                        </div>

                        {simulation ? (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                                <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700">
                                    <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                                        <Building className="w-3.5 h-3.5" /> Plataforma
                                    </div>
                                    <span className="font-bold text-red-600 dark:text-red-400">
                                        -R$ {simulation.platform_reversal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>

                                <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700">
                                    <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                                        <Music className="w-3.5 h-3.5" /> Compositores
                                    </div>
                                    <span className="font-bold text-red-600 dark:text-red-400">
                                        -R$ {simulation.composer_reversal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>

                                <div className="p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-100 dark:border-slate-700">
                                    <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-[11px] mb-1">
                                        <Users className="w-3.5 h-3.5" /> Promoter
                                    </div>
                                    <span className="font-bold text-red-600 dark:text-red-400">
                                        -R$ {simulation.promoter_reversal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400">Informe um valor válido para calcular a reversão contábil do split.</p>
                        )}
                    </div>

                    {/* Alerta de Conformidade e Auditoria */}
                    <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 rounded-xl flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                            Esta operação iniciará o estorno no PagBank e a reversão contábil no Ledger interno. O histórico contratual e financeiro será preservado de forma imutável para fins de auditoria e conformidade jurídica.
                        </p>
                    </div>

                    </div>

                    {/* Botões de Ação (Footer Fixo) */}
                    <div className="flex items-center justify-end space-x-3 px-4 sm:px-6 py-3.5 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 shrink-0">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-all"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !simulation}
                            className="px-5 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 active:scale-[0.98] rounded-xl shadow-lg shadow-red-600/20 transition-all flex items-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Processando Estorno...
                                </>
                            ) : (
                                <>
                                    <RotateCcw className="w-4 h-4" />
                                    Confirmar Estorno
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

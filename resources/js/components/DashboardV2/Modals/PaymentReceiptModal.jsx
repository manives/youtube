import React from 'react';
import { createPortal } from 'react-dom';
import ModalHeader from '@/components/ModalHeader';

const CATEGORY_STYLES = {
    lucky_unlock: { icon: 'fa-dharmachakra', accent: 'from-amber-400 via-orange-400 to-amber-500', badge: 'bg-amber-100 text-amber-800' },
    credits:      { icon: 'fa-coins', accent: 'from-emerald-400 via-teal-500 to-emerald-600', badge: 'bg-emerald-100 text-emerald-800' },
    audition:     { icon: 'fa-headphones', accent: 'from-sky-400 via-indigo-400 to-sky-500', badge: 'bg-sky-100 text-sky-800' },
    other:        { icon: 'fa-receipt', accent: 'from-slate-400 via-slate-500 to-slate-600', badge: 'bg-slate-100 text-slate-700' },
};

function formatMoney(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

export default function PaymentReceiptModal({ receipt, loading, onClose }) {
    if (!receipt && !loading) return null;

    const style = CATEGORY_STYLES[receipt?.category] || CATEGORY_STYLES.other;
    const isPaid = receipt?.status === 'PAID';

    return createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                onClick={onClose}
                aria-hidden="true"
            />

            <div
                className="relative bg-white w-full max-w-lg rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
                role="dialog"
                aria-modal="true"
                aria-labelledby="payment-receipt-title"
            >
                {loading ? (
                    <div className="p-16 flex flex-col items-center justify-center gap-4">
                        <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-500 rounded-full animate-spin" />
                        <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Carregando comprovante…</p>
                    </div>
                ) : receipt && (
                    <>
                        <ModalHeader
                            title={receipt.title}
                            subtitle="Comprovante oficial de repasse e transação financeira."
                            icon="fas fa-file-invoice-dollar"
                            iconBgColor="bg-teal-50"
                            iconTextColor="text-teal-600"
                            iconBorderColor="border-teal-100/60"
                            onClose={onClose}
                        />

                        <div className="px-8 pb-2">
                            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${style.badge}`}>
                                <i className={`fas ${style.icon}`} />
                                {receipt.subtitle}
                            </div>
                            <span className={`ml-2 text-[10px] font-black uppercase tracking-wider ${isPaid ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {receipt.status_label}
                            </span>
                        </div>

                        <div className="mx-8 my-4 rounded-2xl bg-gradient-to-br from-slate-50 to-teal-50/40 border border-slate-100 p-6 text-center">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Valor pago</p>
                            <p className="text-4xl font-black text-slate-900 tracking-tight">{formatMoney(receipt.amount)}</p>
                            {receipt.installments > 1 && receipt.installment_value && (
                                <p className="text-sm font-bold text-slate-500 mt-2">
                                    {receipt.installments}x de {formatMoney(receipt.installment_value)}
                                </p>
                            )}
                            {receipt.credits > 0 && (
                                <p className="text-sm font-bold text-emerald-600 mt-2">
                                    +{receipt.credits} créditos creditados
                                </p>
                            )}
                        </div>

                        <div className="px-8 pb-6 flex-1 overflow-y-auto custom-scrollbar">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200 rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                                {[
                                    { label: 'Pagador', value: receipt.customer_name },
                                    { label: 'Forma', value: receipt.payment_method },
                                    { label: 'Data da operação', value: receipt.paid_at },
                                    { label: 'Referência', value: receipt.reference_id },
                                    receipt.order_id && { label: 'Pedido', value: receipt.order_id },
                                    receipt.landpage_slug && { label: 'Perfil', value: '@' + receipt.landpage_slug },
                                ].filter(Boolean).map((row, i) => (
                                    <div key={i} className="bg-white p-4">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{row.label}</p>
                                        <p className="text-sm font-bold text-slate-800 break-all">{row.value || '—'}</p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 space-y-2">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resumo financeiro</p>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500 font-medium">Valor original</span>
                                    <span className="font-bold text-slate-700">{formatMoney(receipt.valor_base || receipt.amount)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500 font-medium">Desconto roleta</span>
                                    <span className="font-bold text-amber-600">− {formatMoney(receipt.discounts?.roleta || 0)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500 font-medium">Desconto progressivo</span>
                                    <span className="font-bold text-indigo-600">− {formatMoney(receipt.discounts?.progressivo || 0)}</span>
                                </div>
                                {receipt.discounts?.cupom > 0 && (
                                    <div className="flex justify-between text-sm">
                                        <span className="text-slate-500 font-medium">Cupom</span>
                                        <span className="font-bold text-emerald-600">− {formatMoney(receipt.discounts.cupom)}</span>
                                    </div>
                                )}
                            </div>

                            {receipt.verification_hash && (
                                <p className="mt-4 text-[10px] text-slate-400 font-mono text-center">
                                    Hash de verificação: {receipt.verification_hash}
                                </p>
                            )}

                            <p className="mt-6 text-[10px] text-slate-400 text-center leading-relaxed">
                                Documento informativo da transação processada via PagBank.
                                <br />Compositor.top — tecnologia para o mercado musical.
                            </p>
                        </div>

                        <div className="px-8 py-5 border-t border-slate-100 bg-slate-50/50 flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="flex-1 py-3 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white font-black text-xs uppercase tracking-widest transition-colors"
                            >
                                Fechar
                            </button>
                            {receipt.pdf_url && (
                                <a
                                    href={receipt.pdf_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs uppercase tracking-widest text-center transition-colors"
                                >
                                    <i className="fas fa-file-pdf mr-2" /> PDF
                                </a>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>,
        document.body
    );
}

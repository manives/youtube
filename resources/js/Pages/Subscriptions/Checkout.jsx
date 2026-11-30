import React, { useState, useEffect, useRef } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { 
    Check, 
    ShieldCheck, 
    Coins, 
    CreditCard, 
    QrCode, 
    Copy, 
    CheckCircle2, 
    ArrowRight, 
    Lock, 
    Info, 
    Sparkles, 
    FileText, 
    AlertCircle, 
    RefreshCw 
} from 'lucide-react';
import axios from 'axios';
import Swal from 'sweetalert2';

function formatMoney(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

export default function SubscriptionCheckout({ 
    auth, 
    selectedPlan, 
    features = [], 
    legalTerms = {}, 
    currentSubscription = null, 
    isUpgrade = false, 
    userCredits = 0,
    user = {}
}) {
    // 1. Snapshot do plano (pode vir de sessionStorage se for plano customizado)
    const [planData, setPlanData] = useState(() => {
        if (selectedPlan?.is_custom) {
            try {
                const stored = sessionStorage.getItem('compositor_custom_plan');
                if (stored) {
                    return JSON.parse(stored);
                }
            } catch (e) {
                console.error(e);
            }
        }
        return {
            plan_id: selectedPlan.id,
            name: selectedPlan.name,
            is_custom: Boolean(selectedPlan.is_custom),
            price: Number(selectedPlan.price) || 0,
            total_credits: Number(selectedPlan.total_credits) || 0,
            features: selectedPlan.features || [],
        };
    });

    // 2. Termos e Aceite Jurídico
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [showFullTermsModal, setShowFullTermsModal] = useState(false);

    // 3. Forma de Pagamento (Dois botões largos: 'pix' ou 'credit_card')
    const [paymentMethod, setPaymentMethod] = useState('pix');

    // Estado do formulário de cartão de crédito
    const [cardData, setCardData] = useState({
        number: '',
        name: user?.name || '',
        expiry: '',
        cvv: '',
        cpf: user?.cpf || '',
    });

    // Estados de processamento e PIX
    const [isProcessing, setIsProcessing] = useState(false);
    const [pixData, setPixData] = useState(null);
    const [copiedPix, setCopiedPix] = useState(false);
    const [pollingInterval, setPollingInterval] = useState(null);

    // 4. Comprovante de Contratação (Etapa 4)
    const [receiptData, setReceiptData] = useState(null);
    const [currentStep, setCurrentStep] = useState(1); // 1 = Config/Resumo, 2 = Termos, 3 = Pagamento, 4 = Comprovante

    // Efeito para sincronizar etapa ativa
    useEffect(() => {
        if (receiptData) {
            setCurrentStep(4);
        } else if (acceptedTerms) {
            setCurrentStep(3);
        } else {
            setCurrentStep(2);
        }
    }, [acceptedTerms, receiptData]);

    // Polling do PIX
    const startPixPolling = (orderId) => {
        if (pollingInterval) clearInterval(pollingInterval);

        const interval = setInterval(async () => {
            try {
                const res = await axios.get(`/api/subscriptions/check-pix/${orderId}`);
                if (res.data.success && res.data.status === 'PAID') {
                    clearInterval(interval);
                    setPollingInterval(null);
                    setReceiptData(res.data.receipt);
                    Swal.fire({
                        title: 'Assinatura Confirmada!',
                        text: 'Seu pagamento via Pix foi aprovado e seus créditos já foram liberados.',
                        icon: 'success',
                        timer: 2500,
                        showConfirmButton: false,
                    });
                }
            } catch (err) {
                console.warn('Erro no polling do PIX:', err);
            }
        }, 3000);

        setPollingInterval(interval);
    };

    useEffect(() => {
        return () => {
            if (pollingInterval) clearInterval(pollingInterval);
        };
    }, [pollingInterval]);

    // Mascaramento de cartão de crédito
    const handleCardNumberChange = (e) => {
        let val = e.target.value.replace(/\D/g, '').slice(0, 16);
        val = val.replace(/(\d{4})/g, '$1 ').trim();
        setCardData(prev => ({ ...prev, number: val }));
    };

    const handleCardExpiryChange = (e) => {
        let val = e.target.value.replace(/\D/g, '').slice(0, 4);
        if (val.length >= 3) {
            val = val.slice(0, 2) + '/' + val.slice(2);
        }
        setCardData(prev => ({ ...prev, expiry: val }));
    };

    const handleCardCvvChange = (e) => {
        const val = e.target.value.replace(/\D/g, '').slice(0, 4);
        setCardData(prev => ({ ...prev, cvv: val }));
    };

    const handleCardCpfChange = (e) => {
        let val = e.target.value.replace(/\D/g, '').slice(0, 11);
        val = val.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        setCardData(prev => ({ ...prev, cpf: val }));
    };

    // Submissão do Pagamento (PIX ou Cartão)
    const handleInitiatePayment = async () => {
        if (!acceptedTerms) {
            Swal.fire({
                title: 'Aceite Obrigatório',
                text: 'Por favor, leia e marque o aceite dos Termos de Uso Gerais da Assinatura antes de prosseguir.',
                icon: 'warning',
                confirmButtonColor: '#059669',
            });
            return;
        }

        if (paymentMethod === 'credit_card') {
            if (!cardData.number || !cardData.name || !cardData.expiry || !cardData.cvv) {
                Swal.fire('Campos Incompletos', 'Preencha todos os dados do cartão de crédito.', 'warning');
                return;
            }
        }

        setIsProcessing(true);

        try {
            const payload = {
                plan_id: selectedPlan.id,
                payment_method: paymentMethod,
                accepted_terms: true,
                is_upgrade: isUpgrade,
                plan_snapshot: planData,
                card_data: paymentMethod === 'credit_card' ? {
                    ...cardData,
                    number: cardData.number.replace(/\s/g, ''),
                } : null,
            };

            const res = await axios.post('/api/subscriptions/process', payload);

            if (res.data.success) {
                if (paymentMethod === 'pix') {
                    setPixData(res.data);
                    startPixPolling(res.data.order_id);
                } else if (paymentMethod === 'credit_card') {
                    setReceiptData(res.data.receipt);
                    Swal.fire({
                        title: 'Assinatura Ativada!',
                        text: 'Sua assinatura recorrente foi aprovada com sucesso!',
                        icon: 'success',
                        timer: 2500,
                        showConfirmButton: false,
                    });
                }
            } else {
                Swal.fire('Não foi possível concluir', res.data.message || 'Verifique seus dados de pagamento.', 'error');
            }
        } catch (err) {
            console.error(err);
            Swal.fire('Ops!', err.response?.data?.message || 'Erro ao processar transação com o PagBank.', 'error');
        } finally {
            setIsProcessing(false);
        }
    };

    const copyPixToClipboard = () => {
        if (pixData?.qr_code) {
            navigator.clipboard.writeText(pixData.qr_code);
            setCopiedPix(true);
            setTimeout(() => setCopiedPix(false), 2500);
        }
    };

    // ── ETAPA 4: COMPROVANTE DE CONTRATAÇÃO (PADRÃO DA PLATAFORMA) ──
    if (receiptData) {
        return (
            <AuthenticatedLayout user={auth.user}>
                <Head title="Comprovante de Assinatura — Compositor.top" />
                <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-2xl mx-auto">
                    <div className="bg-white rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden">
                        {/* Header Oficial do Comprovante */}
                        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 px-8 py-7 text-white text-center relative">
                            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center mx-auto mb-3 shadow-inner">
                                <CheckCircle2 className="w-8 h-8 text-white" />
                            </div>
                            <span className="inline-block text-[10px] font-black uppercase tracking-[0.2em] bg-white/20 px-3 py-1 rounded-full mb-1">
                                Transação Aprovada & Registrada
                            </span>
                            <h2 className="text-2xl font-black tracking-tight">{receiptData.title}</h2>
                            <p className="text-emerald-100 text-xs font-semibold mt-1">{receiptData.subtitle}</p>
                        </div>

                        {/* Bloco de Valor e Créditos */}
                        <div className="mx-6 my-6 p-6 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Valor Contratado</p>
                            <p className="text-4xl font-black text-slate-900 tracking-tight">{formatMoney(receiptData.amount)}</p>
                            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                                <Coins className="w-3.5 h-3.5" />
                                +{receiptData.credits} créditos liberados imediatamente
                            </div>
                            <p className="text-xs font-bold text-slate-500 mt-2">
                                Validade do ciclo: <span className="text-slate-800 font-black">30 dias</span> (Vencimento: {receiptData.expires_at})
                            </p>
                        </div>

                        {/* Dados da Operação */}
                        <div className="px-8 pb-6 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-slate-200 rounded-2xl overflow-hidden border border-slate-200">
                                {[
                                    { label: 'Assinante / Titular', value: receiptData.customer_name },
                                    { label: 'Forma de Pagamento', value: receiptData.payment_method },
                                    { label: 'Data da Operação', value: receiptData.paid_at },
                                    { label: 'Código de Referência', value: receiptData.reference_id },
                                    { label: 'Identificador PagBank', value: receiptData.order_id },
                                    { label: 'Status da Assinatura', value: receiptData.status_label },
                                ].map((row, idx) => (
                                    <div key={idx} className="bg-white p-3.5">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{row.label}</p>
                                        <p className="text-xs font-bold text-slate-800 break-all">{row.value || '—'}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Hash Criptográfico */}
                            {receiptData.verification_hash && (
                                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-0.5">Hash de Validação Jurídica</p>
                                    <p className="text-[10px] font-mono text-slate-600 break-all">{receiptData.verification_hash}</p>
                                </div>
                            )}

                            <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                                Documento comprobatório de contratação e liberação de franquia de créditos emitido por Compositor.top.
                                <br />Processamento seguro homologado via PagBank Pagamentos S.A.
                            </p>
                        </div>

                        {/* Botão de Acesso Direto à Área Minha Assinatura */}
                        <div className="px-8 py-5 border-t border-slate-100 bg-slate-50 flex gap-3">
                            <a
                                href="/escritorio-virtual/minha-assinatura"
                                className="flex-1 h-[52px] rounded-2xl bg-slate-900 hover:bg-black text-white font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.98]"
                            >
                                <span>Acessar Minha Assinatura</span>
                                <ArrowRight className="w-4 h-4 text-emerald-400" />
                            </a>
                        </div>
                    </div>
                </div>
            </AuthenticatedLayout>
        );
    }

    return (
        <AuthenticatedLayout user={auth.user}>
            <Head title={`Checkout — ${planData.name} — Compositor.top`} />

            <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
                {/* Header do Checkout */}
                <div className="mb-8 text-center sm:text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-black uppercase tracking-wider mb-2">
                            <Lock className="w-3.5 h-3.5 text-emerald-600" /> Checkout Seguro PagBank
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                            Contratação de Assinatura
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 font-medium">
                            Revise os detalhes, leia os termos e confirme seu plano em etapas sequenciais na mesma tela.
                        </p>
                    </div>

                    {isUpgrade && (
                        <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black px-4 py-2 rounded-2xl">
                            <Sparkles className="w-4 h-4 text-amber-600" />
                            Upgrade Imediato (+30 dias e créditos somados)
                        </div>
                    )}
                </div>

                <div className="space-y-6">
                    {/* ── ETAPA 1: RESUMO DO PLANO E VALORES ── */}
                    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-xs">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <span className="w-7 h-7 rounded-full bg-slate-900 text-white font-black text-xs flex items-center justify-center">1</span>
                                <h3 className="text-base font-black text-slate-900">Resumo do Plano e Valores</h3>
                            </div>
                            <span className="text-xs font-bold text-slate-500">Validade: 30 dias</span>
                        </div>

                        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Bloco 1: Identificação do Pacote */}
                            <div className="md:col-span-1 p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col justify-between">
                                <div>
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pacote Selecionado</span>
                                    <h4 className="text-lg font-black text-slate-900 mt-1">{planData.name}</h4>
                                    {planData.is_custom && (
                                        <span className="mt-1 inline-block text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md">
                                            Composição Sob Medida
                                        </span>
                                    )}
                                </div>
                                <div className="mt-4 pt-3 border-t border-slate-200/60">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total em Real (R$)</span>
                                    <div className="text-2xl font-black text-slate-900">
                                        {formatMoney(planData.price)}
                                        <span className="text-xs font-bold text-slate-500 ml-1">/mês</span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 mt-0.5">Cobrança única por ciclo de 30 dias.</p>
                                </div>
                            </div>

                            {/* Bloco 2: Franquia e Recursos Inclusos */}
                            <div className="md:col-span-2">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                                        <Coins className="w-4 h-4 text-amber-500" /> Franquia Total Liberada:
                                    </span>
                                    <span className="text-sm font-black text-slate-900 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-xl border border-emerald-200/60">
                                        {planData.total_credits} créditos
                                    </span>
                                </div>

                                <div className="mt-3 max-h-48 overflow-y-auto pr-1 space-y-2 custom-scrollbar">
                                    {(planData.features || []).map((feat, idx) => (
                                        <div key={idx} className="flex items-center justify-between py-2 px-3 rounded-xl bg-slate-50/70 border border-slate-100 text-xs">
                                            <span className="font-semibold text-slate-700 flex items-center gap-2">
                                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                {feat.name}
                                            </span>
                                            <span className="font-black text-emerald-700 shrink-0">
                                                {feat.credits} créditos
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ── ETAPA 2: TERMOS E CONDIÇÕES DA ASSINATURA (ESTEIRA JURÍDICA) ── */}
                    <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-xs">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <span className={`w-7 h-7 rounded-full font-black text-xs flex items-center justify-center transition-colors ${
                                    acceptedTerms ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'
                                }`}>2</span>
                                <div>
                                    <h3 className="text-base font-black text-slate-900">Termos e Condições da Assinatura</h3>
                                    <span className="text-xs text-slate-500">Esteira Jurídica &mdash; Versão {legalTerms.version || '3.0'}</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowFullTermsModal(true)}
                                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                            >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Ver Termos Completos</span>
                            </button>
                        </div>

                        {/* Caixa de Leitura Rápida das Cláusulas Específicas de Assinatura */}
                        <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/70 max-h-44 overflow-y-auto text-xs text-slate-600 leading-relaxed custom-scrollbar">
                            <p className="font-bold text-slate-800 mb-1.5">
                                Cláusula 19 dos Termos Gerais de Uso — Assinaturas, Planos Personalizados, Créditos e Pagamentos:
                            </p>
                            <p className="mb-2">
                                <strong>19.1. Objeto:</strong> A contratação concede acesso aos recursos contratados e/ou franquia de créditos ({planData.total_credits} créditos) para uso exclusivo na plataforma durante o ciclo vigente.
                            </p>
                            <p className="mb-2">
                                <strong>19.3. Validade:</strong> Os créditos possuem validade de 30 (trinta) dias corridos a partir da confirmação do pagamento, expirando automaticamente ao final do ciclo caso não utilizados (exceto para perfis com isenção interna ou na hipótese de upgrade).
                            </p>
                            <p className="mb-2">
                                <strong>19.4. Pagamentos:</strong> O Cartão de Crédito opera sob renovação automática a cada 30 dias até o cancelamento. O Pix opera como ciclo avulso de 30 dias com notificações de renovação manual.
                            </p>
                            <p>
                                <strong>19.6. Cancelamento:</strong> O cancelamento da renovação pode ser realizado a qualquer momento na área "Minha Assinatura", preservando o acesso aos créditos restantes até o encerramento dos 30 dias já pagos.
                            </p>
                        </div>

                        {/* Checkbox de Aceite Jurídico Obrigatório */}
                        <div className="mt-4 pt-3 flex items-start gap-3">
                            <input
                                id="terms_acceptance"
                                type="checkbox"
                                checked={acceptedTerms}
                                onChange={(e) => setAcceptedTerms(e.target.checked)}
                                className="mt-1 w-5 h-5 rounded-lg text-emerald-600 focus:ring-emerald-500 border-slate-300 cursor-pointer"
                            />
                            <label htmlFor="terms_acceptance" className="text-xs text-slate-700 leading-tight font-medium cursor-pointer">
                                Li, compreendi e concordo integralmente com os <strong>Termos Gerais de Uso (v{legalTerms.version || '3.0'})</strong>, com a Cláusula 19 sobre Assinaturas e Créditos, e autorizo o registro desta evidência jurídica vinculada à contratação do plano <strong>{planData.name}</strong> ({formatMoney(planData.price)}).
                            </label>
                        </div>
                    </div>

                    {/* ── ETAPA 3: SELEÇÃO DA FORMA DE PAGAMENTO (PAGBANK) ── */}
                    <div className={`bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-xs transition-opacity duration-300 ${
                        !acceptedTerms ? 'opacity-50 pointer-events-none' : 'opacity-100'
                    }`}>
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <span className="w-7 h-7 rounded-full bg-slate-900 text-white font-black text-xs flex items-center justify-center">3</span>
                                <div>
                                    <h3 className="text-base font-black text-slate-900">Seleção da Forma de Pagamento (PagBank)</h3>
                                    <span className="text-xs text-slate-500">Escolha como deseja pagar seu ciclo de assinatura</span>
                                </div>
                            </div>
                        </div>

                        {/* REQUISITO: Dois botões largos de seleção na mesma etapa (sem abas separadas) */}
                        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Botão 1 — Pix (Aprovação imediata) */}
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('pix')}
                                className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                                    paymentMethod === 'pix'
                                        ? 'border-teal-500 ring-2 ring-teal-500/20 bg-teal-50/40 shadow-sm'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                                            <i className="fa-brands fa-pix text-lg" />
                                        </div>
                                        <span className="font-black text-sm text-slate-900">Pix (Aprovação imediata)</span>
                                    </div>
                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                                        paymentMethod === 'pix' ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300'
                                    }`}>
                                        {paymentMethod === 'pix' && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>
                                </div>
                                {/* Linha de apoio no limite mínimo legível */}
                                <p className="mt-3 text-[11px] text-slate-600 font-medium leading-tight">
                                    Validade de 30 dias. Você será notificado próximo ao vencimento para renovar.
                                </p>
                            </button>

                            {/* Botão 2 — Cartão de Crédito */}
                            <button
                                type="button"
                                onClick={() => setPaymentMethod('credit_card')}
                                className={`p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                                    paymentMethod === 'credit_card'
                                        ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/40 shadow-sm'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                                            <CreditCard className="w-4 h-4 text-indigo-700" />
                                        </div>
                                        <span className="font-black text-sm text-slate-900">Cartão de Crédito</span>
                                    </div>
                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                                        paymentMethod === 'credit_card' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'
                                    }`}>
                                        {paymentMethod === 'credit_card' && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>
                                </div>
                                {/* Linha de apoio no limite mínimo legível */}
                                <p className="mt-3 text-[11px] text-slate-600 font-medium leading-tight">
                                    Renovação automática a cada 30 dias até o cancelamento.
                                </p>
                            </button>
                        </div>

                        {/* Renderização Dinâmica Abaixo dos Botões Largos */}
                        <div className="mt-6 pt-5 border-t border-slate-100">
                            {/* FLUXO PIX */}
                            {paymentMethod === 'pix' && (
                                <div className="space-y-4">
                                    {!pixData ? (
                                        <div className="text-center py-4">
                                            <p className="text-xs text-slate-500 mb-4">
                                                Ao clicar no botão abaixo, geraremos o QR Code e código Copia e Cola via PagBank. A liberação dos créditos e início do ciclo de 30 dias ocorrem de forma imediata após a compensação.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={handleInitiatePayment}
                                                disabled={isProcessing}
                                                className="w-full sm:w-auto px-8 h-[52px] rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs uppercase tracking-widest inline-flex items-center justify-center gap-2 shadow-md shadow-teal-600/20 active:scale-[0.98] transition-all cursor-pointer"
                                            >
                                                {isProcessing ? (
                                                    <>
                                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                                        <span>Gerando PIX no PagBank...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className="fa-brands fa-pix text-lg" />
                                                        <span>Gerar QR Code PIX &mdash; {formatMoney(planData.price)}</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    ) : (
                                        /* QR Code PIX Ativo */
                                        <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 flex flex-col items-center text-center max-w-md mx-auto">
                                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider mb-4 animate-pulse">
                                                <RefreshCw className="w-3 h-3 animate-spin" />
                                                Aguardando Pagamento &mdash; Sincronizando com o PagBank
                                            </div>

                                            {pixData.qr_code_base64 && (
                                                <img
                                                    src={pixData.qr_code_base64}
                                                    alt="QR Code PIX"
                                                    className="w-48 h-48 rounded-2xl border border-slate-200 p-2 bg-white shadow-xs"
                                                />
                                            )}

                                            <div className="w-full mt-4">
                                                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                                                    Código Copia e Cola
                                                </p>
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="text"
                                                        readOnly
                                                        value={pixData.qr_code}
                                                        className="w-full text-xs font-mono bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-700 select-all truncate"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={copyPixToClipboard}
                                                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-black shrink-0 transition-colors cursor-pointer"
                                                    >
                                                        {copiedPix ? 'Copiado!' : 'Copiar'}
                                                    </button>
                                                </div>
                                            </div>

                                            <p className="text-[11px] text-slate-500 mt-4 leading-relaxed">
                                                Abra o app do seu banco, escolha a opção <strong>PIX Copia e Cola</strong> e confirme o pagamento de <strong>{formatMoney(planData.price)}</strong>. Esta tela atualizará automaticamente após a confirmação.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* FLUXO CARTÃO DE CRÉDITO */}
                            {paymentMethod === 'credit_card' && (
                                <div className="max-w-md mx-auto space-y-4">
                                    <div className="space-y-3">
                                        <div>
                                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                                Número do Cartão
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="0000 0000 0000 0000"
                                                value={cardData.number}
                                                onChange={handleCardNumberChange}
                                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-white"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                                Nome Impresso no Cartão
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Nome Completo do Titular"
                                                value={cardData.name}
                                                onChange={(e) => setCardData(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-white uppercase"
                                            />
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                                    Validade (MM/AA)
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="MM/AA"
                                                    value={cardData.expiry}
                                                    onChange={handleCardExpiryChange}
                                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                                    Código CVV
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="123"
                                                    value={cardData.cvv}
                                                    onChange={handleCardCvvChange}
                                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-white"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1">
                                                CPF do Titular
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="000.000.000-00"
                                                value={cardData.cpf}
                                                onChange={handleCardCpfChange}
                                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-white"
                                            />
                                        </div>
                                    </div>

                                    {/* Botão de Confirmação com Altura Reforçada */}
                                    <div className="pt-2">
                                        <button
                                            type="button"
                                            onClick={handleInitiatePayment}
                                            disabled={isProcessing}
                                            className="w-full h-[52px] rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 active:scale-[0.98] transition-all cursor-pointer"
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <RefreshCw className="w-4 h-4 animate-spin" />
                                                    <span>Processando com PagBank...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Lock className="w-4 h-4" />
                                                    <span>Confirmar Assinatura Recorrente &mdash; {formatMoney(planData.price)}</span>
                                                </>
                                            )}
                                        </button>

                                        {/* REQUISITO: Microtexto abaixo do botão de confirmação */}
                                        <p className="mt-2 text-center text-[10px] text-slate-500 font-medium leading-tight">
                                            Autorizo a cobrança recorrente automática de {formatMoney(planData.price)} a cada 30 dias no cartão informado.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal de Leitura Integral dos Termos Gerais de Uso (v3.0) */}
            {showFullTermsModal && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[85vh] overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <div>
                                <h3 className="text-base font-black text-slate-900">{legalTerms.title || 'Termos Gerais de Uso'}</h3>
                                <span className="text-[11px] font-bold text-slate-500">Versão {legalTerms.version || '3.0'} &mdash; Vigente</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowFullTermsModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-200/70 text-slate-700 flex items-center justify-center hover:bg-slate-300 transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div 
                            className="p-6 overflow-y-auto text-xs text-slate-700 leading-relaxed space-y-4 legal-content custom-scrollbar"
                            dangerouslySetInnerHTML={{ __html: legalTerms.content_html || '' }}
                        />
                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                            <button
                                type="button"
                                onClick={() => {
                                    setAcceptedTerms(true);
                                    setShowFullTermsModal(false);
                                }}
                                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
                            >
                                Concordar e Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

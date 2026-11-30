import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { 
    ShieldCheck, 
    Coins, 
    Calendar, 
    CreditCard, 
    QrCode, 
    AlertCircle, 
    Check, 
    ArrowRight, 
    RefreshCw, 
    ArrowUpCircle, 
    ArrowDownCircle, 
    XCircle, 
    Sliders, 
    Sparkles, 
    Clock, 
    CheckCircle2, 
    X 
} from 'lucide-react';
import axios from 'axios';
import Swal from 'sweetalert2';

function formatMoney(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

export default function MySubscription({ 
    auth, 
    subscription = null, 
    availablePlans = [], 
    features = [], 
    userCredits = 0, 
    creditsExpiresAt = null,
    isAdmin = false 
}) {
    const [isChangePaymentModalOpen, setIsChangePaymentModalOpen] = useState(false);
    const [isMigrateModalOpen, setIsMigrateModalOpen] = useState(false);
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form de troca de pagamento
    const [newPaymentMethod, setNewPaymentMethod] = useState(subscription?.payment_method === 'credit_card' ? 'pix' : 'credit_card');
    const [newCardData, setNewCardData] = useState({
        number: '',
        name: auth?.user?.name || '',
        expiry: '',
        cvv: '',
    });

    const isPix = subscription?.payment_method === 'pix';
    const isCard = subscription?.payment_method === 'credit_card';
    const isFreePlan = subscription?.payment_method === 'free' || Number(subscription?.price || 0) === 0;
    const isScheduledDowngrade = subscription?.status === 'scheduled_downgrade';
    const isCanceled = subscription?.status === 'canceled';
    const isActive = subscription?.status === 'active' || isScheduledDowngrade;

    // Mascaramentos de cartão
    const handleCardNumberChange = (e) => {
        let val = e.target.value.replace(/\D/g, '').slice(0, 16);
        val = val.replace(/(\d{4})/g, '$1 ').trim();
        setNewCardData(prev => ({ ...prev, number: val }));
    };

    const handleCardExpiryChange = (e) => {
        let val = e.target.value.replace(/\D/g, '').slice(0, 4);
        if (val.length >= 3) {
            val = val.slice(0, 2) + '/' + val.slice(2);
        }
        setNewCardData(prev => ({ ...prev, expiry: val }));
    };

    // Ação: Trocar Forma de Pagamento
    const handleChangePayment = async () => {
        if (newPaymentMethod === 'credit_card') {
            if (!newCardData.number || !newCardData.name || !newCardData.expiry || !newCardData.cvv) {
                Swal.fire('Campos Incompletos', 'Preencha todos os dados do cartão de crédito.', 'warning');
                return;
            }
        }

        setIsSubmitting(true);
        try {
            const res = await axios.post('/api/subscriptions/change-payment', {
                payment_method: newPaymentMethod,
                card_data: newPaymentMethod === 'credit_card' ? {
                    ...newCardData,
                    number: newCardData.number.replace(/\s/g, ''),
                } : null,
            });

            if (res.data.success) {
                setIsChangePaymentModalOpen(false);
                Swal.fire('Atualizado!', res.data.message, 'success').then(() => {
                    router.reload();
                });
            } else {
                Swal.fire('Erro', res.data.message || 'Não foi possível alterar a forma de pagamento.', 'error');
            }
        } catch (err) {
            Swal.fire('Erro', err.response?.data?.message || 'Falha de comunicação com o servidor.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Ação: Downgrade Agendado
    const handleDowngrade = async (newPlan) => {
        Swal.fire({
            title: `Confirmar Downgrade?`,
            text: `Seu plano atual continuará ativo com todos os recursos e créditos até o final dos 30 dias já pagos. O plano "${newPlan.name}" passará a vigorar na próxima renovação.`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#4f46e5',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, agendar downgrade',
            cancelButtonText: 'Voltar',
        }).then(async (result) => {
            if (result.isConfirmed) {
                setIsSubmitting(true);
                try {
                    const res = await axios.post('/api/subscriptions/downgrade', {
                        new_plan_id: newPlan.id,
                    });
                    if (res.data.success) {
                        setIsMigrateModalOpen(false);
                        Swal.fire('Agendado!', res.data.message, 'success').then(() => {
                            router.reload();
                        });
                    }
                } catch (err) {
                    Swal.fire('Erro', err.response?.data?.message || 'Falha ao agendar downgrade.', 'error');
                } finally {
                    setIsSubmitting(false);
                }
            }
        });
    };

    // Ação: Cancelamento da Assinatura
    const handleCancelSubscription = async () => {
        setIsSubmitting(true);
        try {
            const res = await axios.post('/api/subscriptions/cancel', {
                reason: cancelReason || 'Cancelado pelo usuário em Minha Assinatura',
            });
            if (res.data.success) {
                setIsCancelModalOpen(false);
                Swal.fire('Cancelada!', res.data.message, 'success').then(() => {
                    router.reload();
                });
            } else {
                Swal.fire('Erro', res.data.message || 'Não foi possível cancelar a assinatura.', 'error');
            }
        } catch (err) {
            Swal.fire('Erro', err.response?.data?.message || 'Falha de comunicação.', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthenticatedLayout 
            user={auth.user}
            header="Minha Assinatura"
            headerSubtitle="Gerencie seu plano de assinatura, renovação e saldo de créditos."
            headerActions={
                <a
                    href="/planos"
                    className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-2xs transition-colors"
                >
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <span>Ver Todos os Planos</span>
                </a>
            }
        >
            <Head title="Minha Assinatura — Compositor.top" />

            <div className="space-y-8">
                {/* Se o usuário não tem nenhuma assinatura */}
                {!subscription ? (
                    <div className="bg-white rounded-3xl p-10 border border-slate-200/90 shadow-xs text-center max-w-xl mx-auto">
                        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200">
                            <Coins className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-black text-slate-900">Você ainda não possui um plano ativo</h3>
                        <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            Assine um plano de assinatura para liberar sua franquia de créditos e desbloquear todas as ferramentas do ecossistema Compositor.top.
                        </p>
                        <div className="mt-6">
                            <a
                                href="/planos"
                                className="h-[52px] px-8 rounded-2xl bg-slate-900 hover:bg-black text-white font-black text-xs uppercase tracking-widest inline-flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.98]"
                            >
                                <span>Conhecer os Planos</span>
                                <ArrowRight className="w-4 h-4 text-emerald-400" />
                            </a>
                        </div>
                    </div>
                ) : (
                    /* Dashboard da Assinatura Ativa */
                    <div className="space-y-6">
                        {/* CARD 1: Detalhes do Plano Contratado */}
                        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs relative overflow-hidden">
                            {/* Alerta de Downgrade Agendado se houver */}
                            {isScheduledDowngrade && subscription.next_plan && (
                                <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                                    <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                                    <div>
                                        <h5 className="text-xs font-black text-amber-900">Downgrade Agendado para o Próximo Ciclo</h5>
                                        <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                                            Seu plano atual ({subscription.plan?.name}) continua ativo até{' '}
                                            <strong>{subscription.current_cycle_ends_at ? new Date(subscription.current_cycle_ends_at).toLocaleDateString('pt-BR') : 'o término dos 30 dias'}</strong>.
                                            Na renovação seguinte, o plano passará a ser <strong>{subscription.next_plan?.name}</strong> ({formatMoney(subscription.next_plan?.price)}/mês).
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Alerta de Cancelamento se houver */}
                            {isCanceled && (
                                <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                                    <div>
                                        <h5 className="text-xs font-black text-rose-900">Assinatura Cancelada</h5>
                                        <p className="text-xs text-rose-700 mt-0.5 leading-relaxed">
                                            A renovação automática e cobranças futuras foram canceladas. Seus créditos e recursos permanecem disponíveis até{' '}
                                            <strong>{subscription.current_cycle_ends_at ? new Date(subscription.current_cycle_ends_at).toLocaleDateString('pt-BR') : 'o final do ciclo já pago'}</strong>.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl shadow-sm shrink-0">
                                        <i className={subscription.plan?.icon || 'fas fa-crown'} />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h3 className="text-2xl font-black text-slate-900">
                                                {subscription.plan?.name || 'Plano Contratado'}
                                            </h3>
                                            <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                                                isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                                            }`}>
                                                {subscription.status_label || 'Ativa'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 font-medium mt-1">
                                            {subscription.plan?.description || 'Plano de assinatura mensal com franquia de créditos.'}
                                        </p>
                                    </div>
                                </div>

                                <div className="text-left md:text-right">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Valor Contratado</span>
                                    <div className="text-3xl font-black text-slate-900">
                                        {formatMoney(subscription.price)}
                                        <span className="text-xs font-bold text-slate-500 ml-1">/mês</span>
                                    </div>
                                    <span className="text-xs font-bold text-emerald-600 block mt-0.5">
                                        {subscription.credits_allocated} créditos por ciclo
                                    </span>
                                </div>
                            </div>

                            {/* Informações do Ciclo e Saldos */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                    <div className="flex items-center gap-2 text-slate-500 text-xs font-bold mb-1">
                                        <Coins className="w-4 h-4 text-amber-500" />
                                        <span>Saldo Atual de Créditos</span>
                                    </div>
                                    <div className="text-2xl font-black text-slate-900">
                                        {userCredits} <span className="text-xs font-bold text-slate-500">créditos</span>
                                    </div>
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                    <div className="flex items-center gap-2 text-slate-500 text-xs font-bold mb-1">
                                        <Calendar className="w-4 h-4 text-indigo-500" />
                                        <span>Validade do Ciclo Atual</span>
                                    </div>
                                    <div className="text-lg font-black text-slate-900">
                                        {subscription.current_cycle_ends_at 
                                            ? new Date(subscription.current_cycle_ends_at).toLocaleDateString('pt-BR') 
                                            : (isFreePlan ? 'Acesso Contínuo' : '30 dias')}
                                    </div>
                                    <span className="text-[10px] text-slate-500 font-medium">
                                        {subscription.current_cycle_ends_at 
                                            ? `${subscription.days_remaining} dia(s) restante(s)` 
                                            : (isFreePlan ? 'Plano Gratuito Ativo' : 'Ciclo vigente')}
                                    </span>
                                </div>

                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                    <div className="flex items-center gap-2 text-slate-500 text-xs font-bold mb-1">
                                        {isPix ? <QrCode className="w-4 h-4 text-teal-600" /> : <CreditCard className="w-4 h-4 text-indigo-600" />}
                                        <span>Forma de Pagamento</span>
                                    </div>
                                    <div className="text-sm font-black text-slate-900">
                                        {isFreePlan 
                                            ? 'Plano Gratuito de Boas-Vindas'
                                            : (isPix ? 'PIX (Ciclo Avulso)' : `Cartão (${subscription.card_brand || 'Crédito'} final ${subscription.card_last_four || '****'})`)}
                                    </div>
                                    <span className="text-[10px] text-slate-500 font-medium">
                                        {isFreePlan 
                                            ? 'Acesso Gratuito Disponibilizado'
                                            : (subscription.auto_renew ? 'Renovação Automática PagBank' : 'Renovação Manual via Pix')}
                                    </span>
                                </div>
                            </div>

                            {/* Recursos Contratados */}
                            <div className="mt-6 pt-5 border-t border-slate-100">
                                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
                                    Recursos e Franquias do Plano Contratado:
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                    {(subscription.plan_snapshot?.features || subscription.plan?.features || []).map((feat, idx) => (
                                        <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                                            <span className="font-semibold text-slate-700 flex items-center gap-2 truncate">
                                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                <span className="truncate">{feat.name}</span>
                                            </span>
                                            {feat.credits > 0 && (
                                                <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 shrink-0 ml-2">
                                                    {feat.credits} cr
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* CARD 2: Painel de Ações de Gestão */}
                        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-xs">
                            <h3 className="text-base font-black text-slate-900 mb-4">
                                Gerenciamento da Assinatura
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {/* Ação 1: Migrar de Plano (Upgrade ou Downgrade) */}
                                <button
                                    type="button"
                                    onClick={() => setIsMigrateModalOpen(true)}
                                    className="p-4 rounded-2xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/20 text-left transition-all flex flex-col justify-between group cursor-pointer"
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                                            <Sparkles className="w-5 h-5" />
                                        </div>
                                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                                    </div>
                                    <div>
                                        <h5 className="font-black text-sm text-slate-900">
                                            {isFreePlan ? 'Fazer Upgrade de Plano' : 'Migrar de Plano'}
                                        </h5>
                                        <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-tight">
                                            {isFreePlan 
                                                ? 'Escolha um plano com maior franquia de créditos e desbloqueie ferramentas avançadas.'
                                                : 'Faça um upgrade imediato com créditos somados ou agende um downgrade.'}
                                        </p>
                                    </div>
                                </button>

                                {/* Ação 2: Alterar Forma de Pagamento (Cartão <-> Pix) */}
                                <button
                                    type="button"
                                    onClick={() => !isFreePlan && setIsChangePaymentModalOpen(true)}
                                    disabled={isFreePlan}
                                    className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between group ${
                                        isFreePlan 
                                            ? 'opacity-60 border-slate-200 bg-slate-50 cursor-not-allowed'
                                            : 'border-slate-200 hover:border-teal-400 hover:bg-teal-50/20 cursor-pointer'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
                                            <CreditCard className="w-5 h-5" />
                                        </div>
                                        {!isFreePlan && <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 transition-colors" />}
                                    </div>
                                    <div>
                                        <h5 className="font-black text-sm text-slate-900">Alterar Pagamento</h5>
                                        <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-tight">
                                            {isFreePlan 
                                                ? 'Disponível na contratação de planos pagos.'
                                                : 'Alterne entre Cartão e Pix ou atualize o cartão cadastrado no PagBank.'}
                                        </p>
                                    </div>
                                </button>

                                {/* Ação 3: Cancelar Assinatura */}
                                <button
                                    type="button"
                                    onClick={() => !isFreePlan && setIsCancelModalOpen(true)}
                                    disabled={isCanceled || isFreePlan}
                                    className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between group ${
                                        isCanceled || isFreePlan
                                            ? 'opacity-60 border-slate-200 bg-slate-50 cursor-not-allowed' 
                                            : 'border-slate-200 hover:border-rose-400 hover:bg-rose-50/20 cursor-pointer'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                                            <XCircle className="w-5 h-5" />
                                        </div>
                                        {!isCanceled && !isFreePlan && <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-rose-600 transition-colors" />}
                                    </div>
                                    <div>
                                        <h5 className="font-black text-sm text-slate-900">
                                            {isFreePlan ? 'Plano Gratuito Isento' : (isCanceled ? 'Assinatura Cancelada' : 'Cancelar Assinatura')}
                                        </h5>
                                        <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-tight">
                                            {isFreePlan 
                                                ? 'O Plano Gratuito não possui renovações ou cobranças.'
                                                : (isCanceled ? 'Acesso garantido até o fim do ciclo pago.' : 'Interrompa renovações sem taxas ou multas rescisórias.')}
                                        </p>
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL 1: ALTERAR FORMA DE PAGAMENTO */}
            {isChangePaymentModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
                        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <div>
                                <h3 className="text-base font-black text-slate-900">Alterar Forma de Pagamento</h3>
                                <p className="text-xs text-slate-500">Alterne entre Cartão e Pix ou atualize o cartão cadastrado.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsChangePaymentModalOpen(false)}
                                className="w-8 h-8 rounded-full bg-slate-200/70 text-slate-700 flex items-center justify-center hover:bg-slate-300 transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            {/* Seleção do Meio de Pagamento */}
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => setNewPaymentMethod('pix')}
                                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                        newPaymentMethod === 'pix' 
                                            ? 'border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/20' 
                                            : 'border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <i className="fa-brands fa-pix text-teal-600 text-base" />
                                        <span className="text-xs font-black text-slate-900">Mudar para Pix</span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 leading-tight">
                                        Cancela a cobrança automática no cartão e mantém o plano até o vencimento.
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setNewPaymentMethod('credit_card')}
                                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                                        newPaymentMethod === 'credit_card' 
                                            ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20' 
                                            : 'border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 mb-1">
                                        <CreditCard className="w-4 h-4 text-indigo-600" />
                                        <span className="text-xs font-black text-slate-900">Cartão de Crédito</span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 leading-tight">
                                        Cadastra cartão para renovação automática a cada 30 dias.
                                    </p>
                                </button>
                            </div>

                            {/* Formulário de Cartão se Cartão for Selecionado */}
                            {newPaymentMethod === 'credit_card' && (
                                <div className="space-y-3 pt-2">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                                            Número do Novo Cartão
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="0000 0000 0000 0000"
                                            value={newCardData.number}
                                            onChange={handleCardNumberChange}
                                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                                            Nome do Titular
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Nome Impresso no Cartão"
                                            value={newCardData.name}
                                            onChange={(e) => setNewCardData(prev => ({ ...prev, name: e.target.value.toUpperCase() }))}
                                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white uppercase"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                                                Validade (MM/AA)
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="MM/AA"
                                                value={newCardData.expiry}
                                                onChange={handleCardExpiryChange}
                                                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                                                CVV
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="123"
                                                value={newCardData.cvv}
                                                onChange={(e) => setNewCardData(prev => ({ ...prev, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                                                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:border-indigo-500 bg-white"
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setIsChangePaymentModalOpen(false)}
                                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleChangePayment}
                                disabled={isSubmitting}
                                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                            >
                                {isSubmitting ? 'Salvando...' : 'Confirmar Alteração'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 2: MIGRAR DE PLANO (UPGRADE OU DOWNGRADE) */}
            {isMigrateModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] overflow-hidden">
                        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                            <div>
                                <h3 className="text-base font-black text-slate-900">Migração de Plano</h3>
                                <p className="text-xs text-slate-500">Escolha o novo plano para realizar upgrade imediato ou agendar downgrade.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsMigrateModalOpen(false)}
                                className="w-8 h-8 rounded-full bg-slate-200/70 text-slate-700 flex items-center justify-center hover:bg-slate-300 transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto space-y-4">
                            {availablePlans.filter(p => p.id !== subscription?.plan_id).map((p) => {
                                const currentPrice = Number(subscription?.price || 0);
                                const isUpgradePlan = Number(p.price) > currentPrice || p.is_custom;

                                return (
                                    <div
                                        key={p.id}
                                        className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 text-slate-800 flex items-center justify-center text-xl shadow-2xs">
                                                <i className={p.icon || 'fas fa-crown'} />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-black text-sm text-slate-900">{p.name}</h4>
                                                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                                        isUpgradePlan ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'
                                                    }`}>
                                                        {isUpgradePlan ? 'Upgrade Imediato' : 'Downgrade Agendado'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-500 font-medium mt-0.5">{p.description}</p>
                                                <span className="text-xs font-bold text-emerald-600 mt-1 block">
                                                    Franquia: {p.total_credits} créditos
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                                            <div className="text-lg font-black text-slate-900">
                                                {p.is_custom ? 'Sob Medida' : `${formatMoney(p.price)}/mês`}
                                            </div>

                                            {isUpgradePlan ? (
                                                <a
                                                    href={`/assinaturas/checkout?plan_id=${p.id}&upgrade=1${p.is_custom ? '&custom=1' : ''}`}
                                                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all"
                                                >
                                                    <ArrowUpCircle className="w-4 h-4" />
                                                    <span>Fazer Upgrade</span>
                                                </a>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDowngrade(p)}
                                                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                                                >
                                                    <ArrowDownCircle className="w-4 h-4" />
                                                    <span>Agendar Downgrade</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setIsMigrateModalOpen(false)}
                                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL 3: CANCELAR ASSINATURA */}
            {isCancelModalOpen && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
                        <div className="px-6 py-5 border-b border-slate-100 bg-rose-50/60 flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                                <AlertCircle className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-black text-rose-950">Cancelar Renovação da Assinatura</h3>
                                <p className="text-xs text-rose-700">Sem multas rescisórias.</p>
                            </div>
                        </div>

                        <div className="p-6 space-y-4">
                            <p className="text-xs text-slate-600 leading-relaxed">
                                Ao cancelar, as cobranças futuras no PagBank serão interrompidas imediatamente. Você continuará podendo utilizar todos os recursos e créditos restantes do seu plano até o encerramento do ciclo de 30 dias já pago (em <strong>{subscription?.current_cycle_ends_at ? new Date(subscription.current_cycle_ends_at).toLocaleDateString('pt-BR') : '30 dias'}</strong>).
                            </p>

                            <div>
                                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1">
                                    Motivo do cancelamento (opcional):
                                </label>
                                <textarea
                                    rows={3}
                                    placeholder="Conte-nos o que motivou o cancelamento..."
                                    value={cancelReason}
                                    onChange={(e) => setCancelReason(e.target.value)}
                                    className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:border-rose-500 focus:ring-1 focus:ring-rose-500 bg-white"
                                />
                            </div>
                        </div>

                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setIsCancelModalOpen(false)}
                                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                Manter Assinatura
                            </button>
                            <button
                                type="button"
                                onClick={handleCancelSubscription}
                                disabled={isSubmitting}
                                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                            >
                                {isSubmitting ? 'Cancelando...' : 'Confirmar Cancelamento'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

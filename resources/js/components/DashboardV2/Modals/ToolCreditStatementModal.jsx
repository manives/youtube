import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { usePage } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import {
    Receipt,
    Coins,
    X,
    ArrowUpRight,
    ArrowDownRight,
    Plus,
    RefreshCw,
    Wallet,
    QrCode,
    CheckCircle2,
    Sparkles,
    Calendar,
    HelpCircle,
    ArrowLeft,
    Copy,
    Check,
    Tag
} from 'lucide-react';

export default function ToolCreditStatementModal({
    isOpen,
    onClose,
    toolSlug,
    initialData = null,
    onCreditsUpdated = null,
    initialViewMode = 'statement',
    initialCredits = null,
}) {
    if (!isOpen) return null;

    const pageProps = usePage()?.props || {};
    const isProduction = pageProps.is_production ?? (import.meta.env.PROD && typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname));

    const [loading, setLoading] = useState(true);
    const [statementData, setStatementData] = useState(null);
    const [viewMode, setViewMode] = useState(initialViewMode || 'statement'); // 'statement' | 'recharge' | 'checkout' | 'success'
    const [filterType, setFilterType] = useState('all'); // 'all' | 'credit' | 'debit'
    
    const presetPackages = [10, 20, 50, 100];
    const initialReq = (initialCredits && Number(initialCredits) > 0) ? parseInt(initialCredits, 10) : null;

    // Recarga states
    const [selectedCredits, setSelectedCredits] = useState(() => {
        if (initialReq) {
            return presetPackages.includes(initialReq) ? initialReq : 0;
        }
        return 20;
    });
    const [customCredits, setCustomCredits] = useState(() => {
        if (initialReq) {
            return presetPackages.includes(initialReq) ? '' : String(initialReq);
        }
        return '';
    });
    const paymentMethod = 'pix';
    const [isSubmittingRecharge, setIsSubmittingRecharge] = useState(false);
    const [orderData, setOrderData] = useState(null);
    const [copiedPix, setCopiedPix] = useState(false);
    const [statusIdx, setStatusIdx] = useState(0);
    const pollingRef = useRef(null);

    const activeSlug = toolSlug || 'topmidia';

    const statusMessages = [
        "Aguardando Pagamento",
        "Verificando status do PIX",
        "Sincronizando com o Banco",
        "Aguardando confirmação...",
        "Processando pedido"
    ];

    const fetchStatement = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`/api/tool-credits/${activeSlug}/statement`);
            if (res.data?.success) {
                setStatementData(res.data.data);
            }
        } catch (error) {
            console.error('Erro ao buscar extrato da ferramenta:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchStatement();
            setViewMode(initialViewMode || 'statement');
            setOrderData(null);

            if (initialCredits && Number(initialCredits) > 0) {
                const req = parseInt(initialCredits, 10);
                if (presetPackages.includes(req)) {
                    setSelectedCredits(req);
                    setCustomCredits('');
                } else {
                    setSelectedCredits(0);
                    setCustomCredits(String(req));
                }
            } else {
                setSelectedCredits(20);
                setCustomCredits('');
            }
        }
    }, [isOpen, activeSlug, initialViewMode, initialCredits]);

    // Animação de status na etapa de checkout
    useEffect(() => {
        if (viewMode === 'checkout') {
            const interval = setInterval(() => {
                setStatusIdx(prev => (prev + 1) % statusMessages.length);
            }, 3000);
            return () => clearInterval(interval);
        }
    }, [viewMode]);

    // Limpar polling ao sair do checkout ou fechar
    useEffect(() => {
        if ((!isOpen || viewMode !== 'checkout') && pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
        }
    }, [isOpen, viewMode]);

    const feature = statementData?.feature || initialData?.feature || {
        name: 'Ferramenta',
        slug: activeSlug,
        price_per_credit: 2.0,
        formatted_price_per_credit: 'R$ 2,00',
    };

    const pricePerCredit = Number(feature.price_per_credit || 2.00);

    const formatCurrency = (val) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
        }).format(Number(val || 0));
    };

    // Quantidade efetiva selecionada ou digitada
    const effectiveCredits = customCredits && Number(customCredits) > 0 
        ? Math.max(1, parseInt(customCredits, 10)) 
        : selectedCredits;

    // Regra: desconto de 20% para pacotes fechados ou >= 10 créditos
    const hasDiscount = effectiveCredits >= 10;
    const rawTotal = effectiveCredits * pricePerCredit;
    const discountAmount = hasDiscount ? rawTotal * 0.20 : 0;
    const finalPrice = rawTotal - discountAmount;

    // Inicia o processo de checkout abrindo a visualização PIX com QR Code
    const handleStartCheckout = async () => {
        if (effectiveCredits <= 0) {
            Swal.fire('Atenção', 'Selecione uma quantidade válida de créditos.', 'warning');
            return;
        }

        setIsSubmittingRecharge(true);
        try {
            const res = await axios.post('/credits/buy', {
                feature_slug: activeSlug,
                credits: effectiveCredits,
            });

            if (res.data?.success) {
                setOrderData(res.data);
                setViewMode('checkout');
                startPolling(res.data.id || res.data.order_id);
            } else {
                Swal.fire('Erro', res.data?.error || res.data?.message || 'Falha ao gerar cobrança PIX.', 'error');
            }
        } catch (error) {
            console.error('Erro ao gerar PIX de recarga:', error);
            Swal.fire('Ops!', error.response?.data?.error || error.response?.data?.message || 'Não foi possível gerar a cobrança PIX.', 'error');
        } finally {
            setIsSubmittingRecharge(false);
        }
    };

    // Polling ativo a cada 3s verificando confirmação do pagamento
    const startPolling = (orderId) => {
        if (pollingRef.current) clearInterval(pollingRef.current);

        pollingRef.current = setInterval(async () => {
            try {
                const res = await axios.get(`/credits/status/${orderId}`);
                if (res.data?.success && res.data.status === 'PAID') {
                    if (pollingRef.current) {
                        clearInterval(pollingRef.current);
                        pollingRef.current = null;
                    }
                    handlePaymentSuccess(res.data);
                }
            } catch (error) {
                console.warn('Erro no polling do PIX:', error);
            }
        }, 3000);
    };

    // Simulação instantânea para testes em desenvolvimento
    const handleSimulatePayment = async () => {
        const oId = orderData?.id || orderData?.order_id;
        if (!oId) return;
        setIsSubmittingRecharge(true);
        try {
            const res = await axios.post(`/credits/simulate/${oId}`);
            if (res.data?.success) {
                if (pollingRef.current) {
                    clearInterval(pollingRef.current);
                    pollingRef.current = null;
                }
                handlePaymentSuccess(res.data);
            } else {
                Swal.fire('Erro', res.data?.error || res.data?.message || 'Erro ao simular.', 'error');
            }
        } catch (error) {
            console.error('Erro na simulação:', error);
            Swal.fire('Ops!', 'Erro ao simular pagamento.', 'error');
        } finally {
            setIsSubmittingRecharge(false);
        }
    };

    // Pagamento confirmado
    const handlePaymentSuccess = async (data = {}) => {
        const newToolBalance = data.tool_balance;

        // Atualiza extrato
        await fetchStatement();

        // Notifica globalmente o ecossistema
        window.dispatchEvent(new CustomEvent('toolCreditsUpdated', {
            detail: {
                slug: activeSlug,
                credits: newToolBalance,
            }
        }));
        window.dispatchEvent(new CustomEvent('creditsUpdated'));

        if (typeof onCreditsUpdated === 'function' && newToolBalance !== undefined) {
            onCreditsUpdated(newToolBalance);
        }

        setViewMode('success');
    };

    const copyToClipboard = (text) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopiedPix(true);
        setTimeout(() => setCopiedPix(false), 2500);
        Swal.fire({
            title: 'Copiado!',
            text: 'Código PIX copiado para a sua área de transferência.',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
        });
    };

    const transactions = statementData?.transactions || [];
    const filteredTransactions = transactions.filter(tx => {
        if (filterType === 'credit') return tx.type === 'credit';
        if (filterType === 'debit') return tx.type === 'debit';
        return true;
    });

    const currentBalance = statementData?.remaining_balance ?? statementData?.current_balance ?? 0;
    const estimatedValue = statementData?.formatted_estimated_value || `R$ ${(currentBalance * pricePerCredit).toFixed(2).replace('.', ',')}`;

    // Largura dinâmica com o conteúdo: compacta no checkout do PIX e ampla no extrato/pacotes
    const modalMaxWidth = viewMode === 'checkout' 
        ? 'max-w-[410px]' 
        : (viewMode === 'success' ? 'max-w-md' : 'max-w-2xl');

    return createPortal(
        <div className="fixed inset-0 z-[100050] overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
            <div className={`relative w-full ${modalMaxWidth} bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[90vh] transition-all duration-300 ease-in-out`}>
                
                {/* CABEÇALHO DO MODAL */}
                <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 via-white to-indigo-50/40">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 border border-indigo-200/60 flex items-center justify-center text-indigo-600 shadow-xs shrink-0">
                            <Receipt className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">
                                    {viewMode === 'checkout' ? 'Pagamento PIX' : 'Extrato de Créditos'}
                                </h3>
                                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-black border border-indigo-200 truncate">
                                    {feature.name}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium truncate">
                                Custo diferenciado: <strong className="text-indigo-600">{feature.formatted_price_per_credit || `R$ ${pricePerCredit.toFixed(2).replace('.', ',')}`}</strong> por crédito • Custo: <strong className="text-indigo-600">{feature.action_cost ?? 1} Cr</strong> por ação
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer shrink-0 ml-2"
                        title="Fechar extrato"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* CORPO DO MODAL */}
                <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
                    
                    {/* SELEÇÃO DE ABAS: EXTRATO OU RECARGA (Oculto durante o checkout e success) */}
                    {(viewMode === 'statement' || viewMode === 'recharge') && (
                        <div className="flex items-center justify-between gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200/80">
                            <button
                                type="button"
                                onClick={() => setViewMode('statement')}
                                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                    viewMode === 'statement'
                                        ? 'bg-white text-indigo-700 shadow-xs border border-indigo-100'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <Receipt className="w-3.5 h-3.5" />
                                <span>Movimentações & Extrato</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('recharge')}
                                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                    viewMode === 'recharge'
                                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                                        : 'text-emerald-700 hover:text-emerald-800'
                                }`}
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Recarregar Créditos</span>
                            </button>
                        </div>
                    )}

                    {/* VISTA 1: EXTRATO DE INTERAÇÕES E SALDO REMANESCENTE */}
                    {viewMode === 'statement' && (
                        <div className="space-y-4">
                            
                            {/* CARDS DE RESUMO DO SALDO */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-purple-50/50 border border-indigo-100/80">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">Saldo Atual</span>
                                        <Coins className="w-3.5 h-3.5 text-indigo-500" />
                                    </div>
                                    <div className="text-xl font-black text-slate-900 flex items-baseline gap-1">
                                        {currentBalance} <span className="text-xs font-bold text-slate-500">cr</span>
                                    </div>
                                    <span className="text-[10px] font-semibold text-indigo-600 block mt-0.5">
                                        ≈ {estimatedValue}
                                    </span>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100/80">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Total de Entradas</span>
                                        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                                    </div>
                                    <div className="text-xl font-black text-emerald-700 flex items-baseline gap-1">
                                        +{statementData?.total_credited ?? 0} <span className="text-xs font-bold text-emerald-600/70">cr</span>
                                    </div>
                                    <span className="text-[10px] font-semibold text-emerald-600 block mt-0.5">
                                        Franquias & Recargas
                                    </span>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-rose-50/50 border border-rose-100/80">
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-rose-700">Total de Usos</span>
                                        <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
                                    </div>
                                    <div className="text-xl font-black text-rose-700 flex items-baseline gap-1">
                                        -{statementData?.total_debited ?? 0} <span className="text-xs font-bold text-rose-600/70">cr</span>
                                    </div>
                                    <span className="text-[10px] font-semibold text-rose-600 block mt-0.5">
                                        Interações na ferramenta
                                    </span>
                                </div>
                            </div>

                            {/* FILTROS DO EXTRATO */}
                            <div className="flex items-center justify-between gap-2 pt-1">
                                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                                    Histórico de Interações:
                                </span>
                                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
                                    <button
                                        type="button"
                                        onClick={() => setFilterType('all')}
                                        className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                                            filterType === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                                        }`}
                                    >
                                        Todas ({transactions.length})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFilterType('credit')}
                                        className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                                            filterType === 'credit' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-700 hover:text-emerald-900'
                                        }`}
                                    >
                                        Entradas
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFilterType('debit')}
                                        className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                                            filterType === 'debit' ? 'bg-rose-600 text-white shadow-xs' : 'text-rose-700 hover:text-rose-900'
                                        }`}
                                    >
                                        Saídas
                                    </button>
                                </div>
                            </div>

                            {/* LISTA DE TRANSAÇÕES */}
                            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                                {loading ? (
                                    <div className="p-8 text-center text-slate-400">
                                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
                                        <p className="text-xs font-bold">Carregando extrato...</p>
                                    </div>
                                ) : filteredTransactions.length === 0 ? (
                                    <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                                        <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                        <p className="text-sm font-bold text-slate-700">Nenhum lançamento encontrado</p>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            As interações e recargas para {feature.name} aparecerão listadas aqui.
                                        </p>
                                    </div>
                                ) : (
                                    filteredTransactions.map((tx) => {
                                        const isCredit = tx.type === 'credit';
                                        return (
                                            <div
                                                key={tx.id}
                                                className="p-3.5 rounded-2xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-xs transition-all flex items-center justify-between gap-3"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                                        isCredit ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                                                    }`}>
                                                        {isCredit ? (
                                                            <ArrowUpRight className="w-4 h-4" />
                                                        ) : (
                                                            <ArrowDownRight className="w-4 h-4" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h5 className="text-xs font-black text-slate-800 truncate">
                                                            {tx.description}
                                                        </h5>
                                                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold mt-0.5">
                                                            <span className="flex items-center gap-1">
                                                                <Calendar className="w-3 h-3" />
                                                                {tx.created_at}
                                                            </span>
                                                            {tx.balance_after !== undefined && (
                                                                <>
                                                                    <span>•</span>
                                                                    <span>Saldo: {tx.balance_after} cr</span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="text-right shrink-0">
                                                    <span className={`text-xs font-black px-2 py-0.5 rounded-lg ${
                                                        isCredit
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                                            : 'bg-rose-50 text-rose-700 border border-rose-200/80'
                                                    }`}>
                                                        {isCredit ? `+${tx.amount}` : `-${tx.amount}`} cr
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            {/* BARRA FIXA DE AÇÃO RÁPIDA: RECARGA */}
                            <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between gap-4 shadow-lg shadow-indigo-950/20">
                                <div>
                                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 block">
                                        Saldo Remanescente da Ferramenta
                                    </span>
                                    <div className="text-xl font-black flex items-baseline gap-1.5 mt-0.5">
                                        <span>{currentBalance}</span>
                                        <span className="text-xs font-bold text-indigo-300">créditos disponíveis</span>
                                    </div>
                                    <p className="text-[11px] text-indigo-200/80 mt-0.5">
                                        Valor correspondente: <strong>{estimatedValue}</strong> ({feature.formatted_price_per_credit}/crédito)
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('recharge')}
                                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Recarregar Saldo</span>
                                </button>
                            </div>

                        </div>
                    )}

                    {/* VISTA 2: NOVA RECARGA DE CRÉDITOS COM DESCONTO DE 20% */}
                    {viewMode === 'recharge' && (
                        <div className="space-y-4">
                            
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('statement')}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                                    title="Voltar ao extrato"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                </button>
                                <div>
                                    <h4 className="text-sm font-black text-slate-800">
                                        Nova Recarga para {feature.name}
                                    </h4>
                                    <p className="text-xs text-slate-500 font-medium">
                                        Cada crédito custa {feature.formatted_price_per_credit || `R$ ${pricePerCredit.toFixed(2).replace('.', ',')}`}. A recarga será creditada imediatamente no saldo específico.
                                    </p>
                                    {initialCredits && Number(initialCredits) > 0 && (
                                        <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-bold shadow-2xs">
                                            <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                            <span>Quantidade sugerida para sua ação atual: <strong className="text-indigo-900">{initialCredits} {Number(initialCredits) === 1 ? 'crédito' : 'créditos'}</strong></span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* PACOTES PRESET DE CRÉDITOS COM 20% DE DESCONTO VISÍVEL */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-black uppercase tracking-wider text-slate-500 block">
                                        Escolha a quantidade de créditos:
                                    </label>
                                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                                        <Sparkles className="w-3 h-3 text-emerald-600" />
                                        20% OFF em todos os pacotes
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                    {[10, 20, 50, 100].map((qty) => {
                                        const isSelected = !customCredits && selectedCredits === qty;
                                        const rawPkgPrice = qty * pricePerCredit;
                                        const discountedPkgPrice = rawPkgPrice * 0.80;
                                        const savings = rawPkgPrice - discountedPkgPrice;

                                        return (
                                            <button
                                                key={qty}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedCredits(qty);
                                                    setCustomCredits('');
                                                }}
                                                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer relative ${
                                                    isSelected
                                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/30'
                                                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-xs'
                                                }`}
                                            >
                                                {qty === 20 && (
                                                    <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase px-2 py-0.5 rounded-full shadow-xs ${
                                                        isSelected ? 'bg-amber-400 text-slate-900' : 'bg-indigo-600 text-white'
                                                    }`}>
                                                        Popular
                                                    </span>
                                                )}
                                                
                                                {/* Badge 20% OFF */}
                                                <span className={`absolute top-1.5 right-1.5 text-[8px] font-black uppercase px-1.5 py-0.2 rounded-md ${
                                                    isSelected ? 'bg-emerald-400 text-slate-900' : 'bg-emerald-100 text-emerald-800'
                                                }`}>
                                                    -20%
                                                </span>

                                                <div className="text-base font-black mt-1">{qty} cr</div>
                                                
                                                {/* Preço original riscado */}
                                                <div className={`text-[11px] font-bold line-through ${
                                                    isSelected ? 'text-indigo-200' : 'text-slate-400'
                                                }`}>
                                                    {formatCurrency(rawPkgPrice)}
                                                </div>

                                                {/* Preço com 20% de desconto em destaque */}
                                                <div className={`text-sm font-black ${
                                                    isSelected ? 'text-white' : 'text-emerald-600'
                                                }`}>
                                                    {formatCurrency(discountedPkgPrice)}
                                                </div>

                                                <div className={`text-[9px] font-semibold mt-0.5 ${
                                                    isSelected ? 'text-emerald-200' : 'text-emerald-700'
                                                }`}>
                                                    Economize {formatCurrency(savings)}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* QUANTIDADE PERSONALIZADA COM DESCONTO ACIMA DE 10 */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-black uppercase tracking-wider text-slate-500 block">
                                    Ou digite outra quantidade de créditos:
                                </label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        min="1"
                                        max="5000"
                                        placeholder="Ex: 35"
                                        value={customCredits}
                                        onChange={(e) => setCustomCredits(e.target.value)}
                                        className="w-full pl-3.5 pr-20 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm font-bold text-slate-800 no-spinner [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                    />
                                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400 pointer-events-none select-none">
                                        créditos
                                    </span>
                                </div>
                            </div>

                            {/* FORMA DE PAGAMENTO EXCLUSIVA: PIX */}
                            <div className="space-y-2">
                                <label className="text-xs font-black uppercase tracking-wider text-slate-500 block">
                                    Forma de Pagamento:
                                </label>
                                <div className="p-3.5 rounded-2xl border border-teal-500 bg-teal-50/70 text-teal-950 flex items-center justify-between gap-3 shadow-2xs">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-teal-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                                            <QrCode className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <div className="text-xs font-black text-teal-950">
                                                PIX Instantâneo
                                            </div>
                                            <div className="text-[11px] text-teal-700 font-medium mt-0.5">
                                                Créditos liberados instantaneamente após a confirmação
                                            </div>
                                        </div>
                                    </div>
                                    <div className="w-6 h-6 rounded-full bg-teal-500 text-white flex items-center justify-center shrink-0 text-xs">
                                        <Check className="w-3.5 h-3.5" />
                                    </div>
                                </div>
                            </div>

                            {/* RESUMO DO VALOR E MICROCHECKOUT COM DESCONTO */}
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-semibold text-slate-600">Quantidade a recarregar:</span>
                                    <span className="font-black text-slate-900">{effectiveCredits} créditos</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-semibold text-slate-600">Custo unitário por crédito:</span>
                                    <span className="font-bold text-slate-700">{feature.formatted_price_per_credit}</span>
                                </div>

                                {hasDiscount && (
                                    <>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-slate-600">Subtotal original:</span>
                                            <span className="font-bold text-slate-400 line-through">
                                                {formatCurrency(rawTotal)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-xs text-emerald-700 font-bold bg-emerald-100/70 px-3 py-1.5 rounded-xl border border-emerald-200">
                                            <span className="flex items-center gap-1.5">
                                                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                                <span>Desconto de 20% aplicado:</span>
                                            </span>
                                            <span className="font-black text-emerald-700">
                                                - {formatCurrency(discountAmount)}
                                            </span>
                                        </div>
                                    </>
                                )}

                                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                                    <span className="text-sm font-black text-slate-800">Total a Pagar:</span>
                                    <span className="text-2xl font-black text-emerald-600">{formatCurrency(finalPrice)}</span>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleStartCheckout}
                                    disabled={isSubmittingRecharge || effectiveCredits <= 0}
                                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm shadow-md shadow-emerald-950/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 active:scale-98"
                                >
                                    {isSubmittingRecharge ? (
                                        <>
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                            <span>Gerando Cobrança PIX...</span>
                                        </>
                                    ) : (
                                        <>
                                            <QrCode className="w-4 h-4" />
                                            <span>Pagar {formatCurrency(finalPrice)} via PIX {hasDiscount ? '(20% OFF)' : ''}</span>
                                        </>
                                    )}
                                </button>
                            </div>

                        </div>
                    )}

                    {/* VISTA 3: CHECKOUT PIX COMPLETO COM QR CODE (IDÊNTICO À RECARGA AVULSA) */}
                    {viewMode === 'checkout' && orderData && (
                        <div className="py-1 animate-in fade-in zoom-in-95 duration-200">
                            <div className="w-full max-w-[360px] mx-auto bg-slate-50 rounded-[36px] p-4 sm:p-5 border border-slate-200 relative overflow-hidden shadow-xs">
                                
                                {/* Status Polling Badge */}
                                <div className="flex justify-center mb-4 h-8">
                                    <div className="bg-white px-4 py-1.5 rounded-full border border-slate-200 shadow-xs flex items-center gap-3 transition-all">
                                        <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse shadow-sm"></div>
                                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest min-w-[150px] text-center">
                                            {statusMessages[statusIdx]}
                                        </span>
                                    </div>
                                </div>

                                {/* QR Code Canvas com Laser Overlay */}
                                <div className="bg-white aspect-square rounded-[32px] p-4 shadow-xl mb-4 flex flex-col items-center justify-center border border-slate-100 relative group overflow-hidden animate-pulse-soft">
                                    <div className="absolute inset-x-6 top-6 bottom-14 pointer-events-none z-10">
                                        <div className="animate-scan"></div>
                                    </div>

                                    <img 
                                        src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(orderData.qr_code || orderData.copy_paste || '')}`} 
                                        alt="PIX QR Code" 
                                        className="w-full max-w-[200px] h-auto rounded-xl opacity-90 grayscale-[0.2] transition-all group-hover:grayscale-0"
                                    />
                                    <p className="mt-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] max-w-[200px] text-center leading-relaxed">
                                        Escaneie com o app do seu banco
                                    </p>
                                </div>

                                {/* PIX Copia e Cola */}
                                <div className="space-y-3">
                                    <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs group">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">
                                            Ou copie o código PIX
                                        </p>
                                        <div className="flex items-center gap-2">
                                            <input 
                                                type="text" 
                                                readOnly 
                                                value={orderData.copy_paste || orderData.qr_code || ''} 
                                                className="flex-1 bg-slate-50 border-0 rounded-2xl text-[10px] p-3 font-mono text-slate-500 focus:ring-0 select-all"
                                            />
                                            <button 
                                                type="button"
                                                onClick={() => copyToClipboard(orderData.copy_paste || orderData.qr_code)}
                                                className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-colors shadow-lg active:scale-95 cursor-pointer shrink-0"
                                                title="Copiar Código PIX"
                                            >
                                                {copiedPix ? <Check className="w-5 h-5 text-emerald-300" /> : <Copy className="w-5 h-5" />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Detalhes do Pedido */}
                                    <div className="flex items-center justify-between px-6 py-4 bg-white rounded-3xl border border-slate-200">
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total a Pagar</span>
                                            <span className="text-xl font-black text-slate-800">
                                                {formatCurrency(Number(orderData.amount))}
                                            </span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Créditos</span>
                                            <div className="flex items-center gap-2 justify-end">
                                                <Coins className="w-4 h-4 text-amber-500" />
                                                <span className="text-xl font-black text-amber-500">{orderData.credits}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Simulation Mode Button (Apenas em ambiente de desenvolvimento) */}
                                    {!isProduction && orderData?.is_simulation && (
                                        <button 
                                            type="button"
                                            onClick={handleSimulatePayment}
                                            disabled={isSubmittingRecharge}
                                            className="w-full py-3.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 rounded-3xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all group flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
                                        >
                                            <RefreshCw className={`w-3.5 h-3.5 ${isSubmittingRecharge ? 'animate-spin' : 'group-hover:rotate-180 transition-transform'}`} />
                                            <span>[DEV] Simular Pagamento</span>
                                        </button>
                                    )}
                                    
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            if (pollingRef.current) {
                                                clearInterval(pollingRef.current);
                                                pollingRef.current = null;
                                            }
                                            setViewMode('recharge');
                                        }}
                                        className="w-full py-3 text-slate-400 font-bold text-[11px] uppercase tracking-widest hover:text-slate-600 transition-colors cursor-pointer text-center"
                                    >
                                        Escolher outro pacote
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* VISTA 4: SUCESSO DO PAGAMENTO */}
                    {viewMode === 'success' && orderData && (
                        <div className="text-center py-8 sm:py-12 max-w-md mx-auto animate-in fade-in zoom-in-95 duration-200">
                            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-[28px] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-500/10 animate-bounce">
                                <CheckCircle2 className="w-10 h-10" />
                            </div>
                            <h3 className="text-2xl font-black text-slate-800 mb-2">Pagamento Confirmado!</h3>
                            <p className="text-slate-500 text-sm font-medium mb-8 leading-relaxed px-4">
                                Parabéns! Seus <span className="font-black text-slate-800">{orderData.credits} créditos</span> já foram adicionados ao saldo do <strong className="text-indigo-600">{feature.name}</strong> e estão prontos para uso.
                            </p>
                            
                            <button 
                                type="button"
                                onClick={() => setViewMode('statement')}
                                className="px-10 py-4 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-full font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-500/20 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                            >
                                Ver Extrato Atualizado
                            </button>
                        </div>
                    )}

                </div>

            </div>
        </div>,
        document.body
    );
}

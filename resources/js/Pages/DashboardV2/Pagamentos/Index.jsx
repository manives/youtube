import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Pagination from '@/Components/DashboardV2/Pagination';
import ReleaseCountdown from '@/Components/DashboardV2/ReleaseCountdown';
import Checkout from '@/components/Checkout';
import Swal from 'sweetalert2';
import axios from 'axios';
import { customLoaderHtml } from '@/Utils/paymentAnimations';

const STATUS_CONFIG = {
    A_COMPENSAR:      { label: 'A Compensar', color: 'bg-slate-100 text-slate-600 border-slate-200' },
    EM_PROCESSAMENTO: { label: 'Em Processamento', color: 'bg-amber-50 text-amber-700 border-amber-200' },
    LIBERADO:         { label: 'Liberado', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    SAQUE_SOLICITADO: { label: 'Saque Solicitado', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    PAGO:             { label: 'Pago', color: 'bg-emerald-800 text-white border-emerald-850' },
    CANCELADO:        { label: 'Cancelado', color: 'bg-rose-50 text-rose-700 border-rose-250' },
    REEMBOLSADO:      { label: 'Reembolsado', color: 'bg-red-50 text-red-750 border-red-200' },
    ESTORNADO:        { label: 'Estornado', color: 'bg-rose-50 text-rose-700 border-rose-200' },
    CONCLUIDO:        { label: 'Concluído', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    PROCESSADO:       { label: 'Processado', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    COMPENSADA:       { label: 'Compensada', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    QUITADA:          { label: 'Quitada', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

const CardHelpTooltip = ({ text, iconClass = "text-slate-400" }) => {
    const [isOpen, setIsOpen] = useState(false);
    const tooltipRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (e) => {
            if (tooltipRef.current && !tooltipRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('touchstart', handleClickOutside, { passive: true });
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('touchstart', handleClickOutside);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div 
            ref={tooltipRef}
            className="relative inline-flex items-center"
            onMouseEnter={() => setIsOpen(true)}
            onMouseLeave={() => setIsOpen(false)}
        >
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen((prev) => !prev);
                }}
                className={`cursor-pointer shrink-0 focus:outline-none transition-transform active:scale-95 p-0.5 ${iconClass}`}
                aria-label="Ajuda"
            >
                <i className="far fa-question-circle text-xs"></i>
            </button>
            
            {isOpen && (
                <div 
                    role="tooltip"
                    className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 bottom-full mb-2 z-50 w-52 sm:w-60 p-2.5 bg-slate-900/95 text-white text-[11px] font-medium leading-relaxed rounded-xl shadow-xl backdrop-blur-xs border border-slate-700/60 pointer-events-none animate-in fade-in zoom-in-95 duration-150"
                >
                    <div className="text-left sm:text-center">
                        {text}
                    </div>
                    {/* Seta indicativa */}
                    <div className="absolute top-full left-3 sm:left-1/2 sm:-translate-x-1/2 border-4 border-transparent border-t-slate-900/95"></div>
                </div>
            )}
        </div>
    );
};

export default function Index({ user, pagamentos, aquisicoes = [], stats, active_role, can_view_acquisitions, compositores, currentFilters, cobrancas, chargeFilters }) {
    const { url } = usePage();

    const canViewAcquisitions = can_view_acquisitions !== undefined
        ? Boolean(can_view_acquisitions)
        : !['compositor', 'promoter', 'padrinho'].includes(active_role?.toLowerCase?.());

    const [activeFinancialTab, setActiveFinancialTab] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('tab') === 'cobrancas') return 'cobrancas';
            if (params.get('tab') === 'aquisicoes' && canViewAcquisitions) return 'aquisicoes';
        }
        return 'extrato';
    });

    useEffect(() => {
        if (url.includes('tab=cobrancas')) {
            setActiveFinancialTab('cobrancas');
        } else if (url.includes('tab=aquisicoes')) {
            setActiveFinancialTab(canViewAcquisitions ? 'aquisicoes' : 'extrato');
        } else if (!url.includes('tab=')) {
            setActiveFinancialTab('extrato');
        }
    }, [url, canViewAcquisitions]);

    const handleSwitchFinancialTab = (tab) => {
        if (tab === 'aquisicoes' && !canViewAcquisitions) {
            tab = 'extrato';
        }
        setActiveFinancialTab(tab);
        if (typeof window !== 'undefined') {
            const currentUrl = new URL(window.location.href);
            if (tab === 'extrato') {
                currentUrl.searchParams.delete('tab');
            } else {
                currentUrl.searchParams.set('tab', tab);
            }
            window.history.replaceState({}, '', currentUrl.pathname + (currentUrl.search ? currentUrl.search : ''));
        }
    };
    const [chargeStatusFilter, setChargeStatusFilter] = useState(chargeFilters?.charge_status || 'all');
    const [selectedChargeDetail, setSelectedChargeDetail] = useState(null);

    // Seleção múltipla e Checkout de Faturas
    const [selectedChargeIds, setSelectedChargeIds] = useState([]);
    const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
    const [checkoutPaymentView, setCheckoutPaymentView] = useState('options'); // 'options' | 'pix' | 'card'
    const [checkoutPaymentData, setCheckoutPaymentData] = useState(null);
    const [isPixLoading, setIsPixLoading] = useState(false);
    const [isCardProcessing, setIsCardProcessing] = useState(false);
    const [isBalanceProcessing, setIsBalanceProcessing] = useState(false);
    const pollingIntervalRef = useRef(null);

    const isPayableCharge = (item) => ['effective', 'pending', 'awaiting_event'].includes(item?.status);

    const isAwaitingEventCharge = (item) => Boolean(
        item &&
        item.billing_moment !== 'future_date' &&
        item.trigger_event !== 'DATA_FUTURA' &&
        (
            item.billing_moment === 'event_conditioned' ||
            item.trigger_event === 'LICENCIAMENTO_DA_OBRA' ||
            (item.status === 'awaiting_event' && item.billing_moment !== 'future_date')
        )
    );

    const isDirectlyPayableCharge = (item) => isPayableCharge(item) && !isAwaitingEventCharge(item);

    const filteredCobrancas = useMemo(() => {
        if (!cobrancas || !Array.isArray(cobrancas)) return [];
        return cobrancas.filter(c => {
            if (chargeStatusFilter === 'all') return true;
            if (chargeStatusFilter === 'future') return ['pending', 'awaiting_event'].includes(c.status);
            if (chargeStatusFilter === 'effective') return c.status === 'effective';
            if (chargeStatusFilter === 'paid') return c.status === 'paid';
            if (chargeStatusFilter === 'canceled') return ['canceled', 'refunded'].includes(c.status);
            return c.status === chargeStatusFilter;
        });
    }, [cobrancas, chargeStatusFilter]);

    const payableFilteredCobrancas = useMemo(() => {
        return filteredCobrancas.filter(isDirectlyPayableCharge);
    }, [filteredCobrancas]);

    const selectedChargesList = useMemo(() => {
        if (!cobrancas || !Array.isArray(cobrancas)) return [];
        return cobrancas.filter(c => selectedChargeIds.includes(c.id));
    }, [cobrancas, selectedChargeIds]);

    const selectedChargesOverdueSummary = useMemo(() => {
        let principal = 0;
        let lateFee = 0;
        let dailyInterest = 0;
        let totalOverdue = 0;
        let hasOverdue = false;

        selectedChargesList.forEach(c => {
            const p = parseFloat(c.my_amount) || 0;
            principal += p;
            if (c.is_overdue) {
                hasOverdue = true;
                const lf = parseFloat(c.late_fee_amount) || 0;
                const di = parseFloat(c.daily_interest_amount) || 0;
                lateFee += lf;
                dailyInterest += di;
                totalOverdue += (lf + di);
            }
        });

        const totalCorrected = Math.round((principal + totalOverdue) * 100) / 100;
        return {
            principal: Math.round(principal * 100) / 100,
            lateFee: Math.round(lateFee * 100) / 100,
            dailyInterest: Math.round(dailyInterest * 100) / 100,
            totalOverdue: Math.round(totalOverdue * 100) / 100,
            hasOverdue,
            totalCorrected,
        };
    }, [selectedChargesList]);

    const totalSelectedAmount = useMemo(() => {
        return selectedChargesOverdueSummary.totalCorrected;
    }, [selectedChargesOverdueSummary]);

    useEffect(() => {
        return () => {
            if (pollingIntervalRef.current) {
                clearInterval(pollingIntervalRef.current);
                pollingIntervalRef.current = null;
            }
        };
    }, []);

    const closeCheckoutModal = () => {
        if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
        }
        setIsCheckoutModalOpen(false);
        setCheckoutPaymentData(null);
        setCheckoutPaymentView('options');
    };

    const handleToggleSelectCharge = (chargeId) => {
        const item = (cobrancas || []).find(c => c.id === chargeId);
        if (item && isAwaitingEventCharge(item)) return;
        setSelectedChargeIds(prev => 
            prev.includes(chargeId) ? prev.filter(id => id !== chargeId) : [...prev, chargeId]
        );
    };

    const handleSelectAllPayable = () => {
        const payableIds = payableFilteredCobrancas.map(c => c.id);
        const allSelected = payableIds.length > 0 && payableIds.every(id => selectedChargeIds.includes(id));
        if (allSelected) {
            setSelectedChargeIds(prev => prev.filter(id => !payableIds.includes(id)));
        } else {
            setSelectedChargeIds(prev => Array.from(new Set([...prev, ...payableIds])));
        }
    };

    const handleOpenCheckoutForSingle = (charge) => {
        if (!charge || isAwaitingEventCharge(charge)) return;
        setSelectedChargeIds([charge.id]);
        setCheckoutPaymentData(null);
        setCheckoutPaymentView('options');
        setIsCheckoutModalOpen(true);
    };

    const handleOpenCheckoutForSelected = () => {
        const payableSelected = selectedChargeIds.filter(id => {
            const charge = (cobrancas || []).find(c => c.id === id);
            return charge && !isAwaitingEventCharge(charge);
        });
        if (payableSelected.length === 0) return;
        setSelectedChargeIds(payableSelected);
        setCheckoutPaymentData(null);
        setCheckoutPaymentView('options');
        setIsCheckoutModalOpen(true);
    };

    const startPollingStatus = (orderId) => {
        if (!orderId) return;
        if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
        }

        pollingIntervalRef.current = setInterval(async () => {
            try {
                const res = await axios.get(`/api/v3/pagamento/status/${orderId}`);
                if (res.data.success && res.data.status === 'PAID') {
                    if (pollingIntervalRef.current) {
                        clearInterval(pollingIntervalRef.current);
                        pollingIntervalRef.current = null;
                    }
                    handlePaymentSuccess();
                }
            } catch (e) {
                // Polling retry
            }
        }, 2500);
    };

    const handlePaymentSuccess = () => {
        if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
        }
        Swal.fire({
            title: 'Pagamento Confirmado!',
            text: 'A quitação da(s) fatura(s) foi processada com sucesso e o saldo foi regularizado.',
            icon: 'success',
            confirmButtonColor: '#10B981',
            confirmButtonText: 'Concluir',
        }).then(() => {
            setIsCheckoutModalOpen(false);
            setSelectedChargeIds([]);
            router.reload();
        });
    };

    const handlePayWithBalance = async () => {
        const chargesToPay = (cobrancas || []).filter(c => selectedChargeIds.includes(c.id));
        if (chargesToPay.length === 0) return;

        const saldoVal = Math.max(0, Number(stats?.saldo_disponivel || 0));
        const result = await Swal.fire({
            title: 'Confirmar Liquidação com Saldo?',
            text: `O valor de ${formatMoney(totalSelectedAmount)} será debitado do seu saldo disponível (${formatMoney(saldoVal)}) para quitar ${chargesToPay.length > 1 ? `${chargesToPay.length} faturas` : `a fatura #${chargesToPay[0]?.invoice_number}`}.`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#10B981',
            cancelButtonColor: '#64748B',
            confirmButtonText: 'Sim, liquidar agora',
            cancelButtonText: 'Cancelar',
        });

        if (!result.isConfirmed) return;

        setIsBalanceProcessing(true);
        try {
            const res = await axios.post('/api/v3/pagamento/saldo', {
                charge_ids: chargesToPay.map(c => c.id),
            });

            if (res.data.success) {
                Swal.fire({
                    title: 'Fatura(s) Quitada(s)!',
                    text: res.data.message || 'Liquidação efetuada com sucesso utilizando seu saldo em conta.',
                    icon: 'success',
                    confirmButtonColor: '#10B981',
                    confirmButtonText: 'Concluir',
                }).then(() => {
                    setIsCheckoutModalOpen(false);
                    setSelectedChargeIds([]);
                    router.reload();
                });
            } else {
                Swal.fire({
                    title: 'Erro na Liquidação',
                    text: res.data.message || 'Não foi possível liquidar a fatura com saldo.',
                    icon: 'error',
                });
            }
        } catch (err) {
            Swal.fire({
                title: 'Erro na Liquidação',
                text: err.response?.data?.message || 'Erro ao processar a liquidação com saldo.',
                icon: 'error',
            });
        } finally {
            setIsBalanceProcessing(false);
        }
    };

    const handlePaymentRequest = async (method, cardPayload = null) => {
        const chargesToPay = (cobrancas || []).filter(c => selectedChargeIds.includes(c.id));
        if (chargesToPay.length === 0) {
            Swal.fire({
                title: 'Nenhuma fatura selecionada',
                text: 'Selecione ao menos uma fatura para realizar o pagamento.',
                icon: 'warning',
            });
            return;
        }

        if (chargesToPay.some(isAwaitingEventCharge)) {
            Swal.fire({
                title: 'Operação não permitida',
                text: 'Faturas condicionadas ao licenciamento dependem da liberação de recebíveis da obra e não podem ser quitadas manualmente.',
                icon: 'warning',
            });
            return;
        }

        const reference = `FATURA-${user.id}-${Date.now()}`;
        const items = [];
        chargesToPay.forEach(c => {
            const pCentavos = Math.round((parseFloat(c.my_amount) || 0) * 100);
            items.push({
                reference_id: `INVOICE-CHARGE-${c.id}`,
                name: `Fatura #${c.invoice_number} - ${c.description || 'Produção Musical'}${c.is_overdue ? ' (Principal)' : ''}`,
                unit_amount: pCentavos,
                quantity: 1,
                charge_id: c.id,
                invoice_id: c.invoice_id,
            });

            if (c.is_overdue && c.late_fee_amount > 0) {
                items.push({
                    reference_id: `INVOICE-CHARGE-${c.id}-MULTA`,
                    name: `Multa Moratória (${c.late_fee_rate}%) - Fatura #${c.invoice_number}`,
                    unit_amount: Math.round(parseFloat(c.late_fee_amount) * 100),
                    quantity: 1,
                    charge_id: c.id,
                    invoice_id: c.invoice_id,
                    is_fee: true,
                });
            }

            if (c.is_overdue && c.daily_interest_amount > 0) {
                items.push({
                    reference_id: `INVOICE-CHARGE-${c.id}-JUROS`,
                    name: `Juros de Mora (${c.days_overdue}d a ${c.daily_interest_rate}%/dia) - Fatura #${c.invoice_number}`,
                    unit_amount: Math.round(parseFloat(c.daily_interest_amount) * 100),
                    quantity: 1,
                    charge_id: c.id,
                    invoice_id: c.invoice_id,
                    is_fee: true,
                });
            }
        });

        if (method === 'pix') {
            setIsPixLoading(true);
            Swal.fire({
                title: 'Gerando PIX...',
                html: customLoaderHtml('Conectando ao PagBank para gerar o QR Code...'),
                showConfirmButton: false,
                allowOutsideClick: false,
                customClass: { container: '!z-[9999]' },
                didOpen: () => {
                    document.querySelector('.swal2-container')?.style.setProperty('z-index', '99999', 'important');
                }
            });
            try {
                const res = await axios.post('/api/v3/pagamento/pix', {
                    reference,
                    customer_name: user.name,
                    customer_email: user.email,
                    customer_cpf: user.cpf || user.document || '00000000000',
                    target_context: 'invoice_settlement',
                    is_invoice: true,
                    charge_ids: chargesToPay.map(c => c.id),
                    items,
                });

                if (res.data.success) {
                    Swal.close();
                    setCheckoutPaymentData(res.data.data || res.data);
                    setCheckoutPaymentView('pix');
                    startPollingStatus(res.data.order_id);
                } else {
                    Swal.fire({
                        title: 'Erro ao gerar PIX',
                        text: res.data.message || 'Não foi possível gerar o código PIX.',
                        icon: 'error',
                    });
                }
            } catch (err) {
                Swal.fire({
                    title: 'Erro',
                    text: err.response?.data?.message || 'Erro ao comunicar com a plataforma de pagamento.',
                    icon: 'error',
                });
            } finally {
                setIsPixLoading(false);
            }
        } else if (method === 'card') {
            setIsCardProcessing(true);
            try {
                const res = await axios.post('/api/v3/pagamento/cartao', {
                    reference,
                    customer_name: user.name,
                    customer_email: user.email,
                    customer_cpf: cardPayload?.cpf || user.cpf || user.document || '00000000000',
                    card_number: cardPayload?.number,
                    card_holder: cardPayload?.name,
                    card_expiry: cardPayload?.expiry,
                    card_cvv: cardPayload?.cvv,
                    installments: cardPayload?.installments || 1,
                    target_context: 'invoice_settlement',
                    is_invoice: true,
                    charge_ids: chargesToPay.map(c => c.id),
                    items,
                });

                if (res.data.success && res.data.status === 'PAID') {
                    handlePaymentSuccess();
                } else if (res.data.success && res.data.order_id) {
                    startPollingStatus(res.data.order_id);
                } else {
                    Swal.fire({
                        title: 'Pagamento não aprovado',
                        text: res.data.message || 'Verifique os dados do cartão e tente novamente.',
                        icon: 'error',
                    });
                }
            } catch (err) {
                Swal.fire({
                    title: 'Erro no pagamento',
                    text: err.response?.data?.message || 'Erro ao processar o cartão de crédito.',
                    icon: 'error',
                });
            } finally {
                setIsCardProcessing(false);
            }
        }
    };

    const [filters, setFilters] = useState({
        start_date: currentFilters?.start_date || '',
        end_date: currentFilters?.end_date || '',
        category: currentFilters?.category || 'all',
        status: currentFilters?.status || 'all',
        music_title: currentFilters?.music_title || '',
        license_id: currentFilters?.license_id || '',
        transaction_id: currentFilters?.transaction_id || '',
        payment_method: currentFilters?.payment_method || 'all',
        user_id: currentFilters?.user_id || 'all',
    });

    useEffect(() => {
        if (currentFilters) {
            setFilters(prev => ({
                ...prev,
                start_date: currentFilters.start_date || '',
                end_date: currentFilters.end_date || '',
                category: currentFilters.category || 'all',
                status: currentFilters.status || 'all',
                music_title: currentFilters.music_title || '',
                license_id: currentFilters.license_id || '',
                transaction_id: currentFilters.transaction_id || '',
                payment_method: currentFilters.payment_method || 'all',
                user_id: currentFilters.user_id || 'all',
            }));
        }
    }, [currentFilters]);

    const [collapsedDays, setCollapsedDays] = useState({});
    const [expandedRows, setExpandedRows] = useState({});
    const [isFiltersCollapsed, setIsFiltersCollapsed] = useState(false);
    const [viewingPdf, setViewingPdf] = useState(null);

    useEffect(() => {
        const handleModalCloseMsg = (event) => {
            if (event.data?.type === 'CLOSE_MODAL' || event.data?.action === 'closeModal') {
                setViewingPdf(null);
            }
        };
        window.addEventListener('message', handleModalCloseMsg);
        return () => window.removeEventListener('message', handleModalCloseMsg);
    }, []);

    const retentionDays = user?.withdrawal_retention_days || 0;
    const totalDays = 7 + retentionDays;

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const applyFilters = (e) => {
        e.preventDefault();
        const queryParams = { ...filters };
        if (activeFinancialTab && activeFinancialTab !== 'extrato') {
            queryParams.tab = activeFinancialTab;
        }
        router.get('/escritorio-virtual/extrato-financeiro', queryParams, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const clearFilters = () => {
        const resetFilters = {
            start_date: '',
            end_date: '',
            category: 'all',
            status: 'all',
            music_title: '',
            license_id: '',
            transaction_id: '',
            payment_method: 'all',
            user_id: 'all',
        };
        if (activeFinancialTab && activeFinancialTab !== 'extrato') {
            resetFilters.tab = activeFinancialTab;
        }
        setFilters(resetFilters);
        router.get('/escritorio-virtual/extrato-financeiro', resetFilters, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const formatMoney = (value) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

    const getStatValueSizeClass = (value, isCurrency = true) => {
        const text = isCurrency ? formatMoney(value) : String(value ?? 0);
        const len = text.length;
        if (len > 15) return 'text-base sm:text-lg xl:text-base 2xl:text-lg';
        if (len > 12) return 'text-lg sm:text-xl xl:text-lg 2xl:text-xl';
        if (len > 9) return 'text-xl sm:text-2xl xl:text-xl 2xl:text-2xl';
        return 'text-2xl sm:text-3xl xl:text-2xl 2xl:text-3xl';
    };

    const formatDateTime = (dateTimeStr) => {
        if (!dateTimeStr || dateTimeStr === '—') return '—';
        return dateTimeStr.replace(' ', ' às ');
    };

    const getMovementIcon = (typeLabel) => {
        const label = typeLabel?.toLowerCase() || '';
        if (label.includes('audição') || label.includes('audicao')) {
            return {
                bg: 'bg-blue-50',
                color: 'text-blue-600',
                icon: 'fas fa-headphones'
            };
        } else if (label.includes('compra') || label.includes('upgrade')) {
            return {
                bg: 'bg-emerald-50',
                color: 'text-emerald-600',
                icon: 'fas fa-shopping-cart'
            };
        } else if (label.includes('reembolso') || label.includes('cancelamento') || label.includes('estorno')) {
            return {
                bg: 'bg-blue-50',
                color: 'text-blue-600',
                icon: 'fas fa-sync'
            };
        } else {
            return {
                bg: 'bg-orange-50',
                color: 'text-orange-600',
                icon: 'fas fa-sync'
            };
        }
    };

    const renderPaymentMethod = (method) => {
        const isPix = method?.toLowerCase() === 'pix';
        return (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-[11px] font-black uppercase tracking-wider text-slate-700">
                {isPix ? (
                    <>
                        <img 
                            src="/images/icons-pay/pix.svg" 
                            alt="PIX" 
                            className="w-4 h-4 object-contain flex-shrink-0" 
                        />
                        <span>PIX</span>
                    </>
                ) : (
                    <>
                        <span className="w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[9px]">
                            <i className="fas fa-credit-card"></i>
                        </span>
                        <span>Cartão</span>
                    </>
                )}
            </div>
        );
    };

    const renderStatusBadge = (status) => {
        const st = status?.toUpperCase();
        let bg = 'bg-slate-50';
        let dot = 'bg-slate-400';
        let text = 'text-slate-650';
        let label = 'Pendente';
        
        if (st === 'A_COMPENSAR' || st === 'A COMPENSAR') {
            bg = 'bg-rose-50/70 border border-rose-100/50';
            dot = 'bg-rose-500';
            text = 'text-rose-700';
            label = 'A Compensar';
        } else if (st === 'PAID' || st === 'concluido' || st === 'CONCLUÍDO') {
            bg = 'bg-emerald-50/70 border border-emerald-100/50';
            dot = 'bg-emerald-500';
            text = 'text-emerald-700';
            label = 'Concluído';
        } else if (st === 'PROCESSED' || st === 'processado' || st === 'PROCESSADO') {
            bg = 'bg-blue-50/70 border border-blue-100/50';
            dot = 'bg-blue-600';
            text = 'text-blue-700';
            label = 'Processado';
        } else if (st === 'REEMBOLSADO' || st === 'REFUNDED') {
            bg = 'bg-amber-50/70 border border-amber-100/50';
            dot = 'bg-amber-500';
            text = 'text-amber-700';
            label = 'Reembolsado';
        } else {
            bg = 'bg-slate-50 border border-slate-100';
            dot = 'bg-slate-400';
            text = 'text-slate-700';
            label = status || 'Pendente';
        }

        return (
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${bg} ${text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${dot}`}></span>
                {label}
            </span>
        );
    };

    const toggleDayCollapse = (dateStr) => {
        setCollapsedDays(prev => ({ ...prev, [dateStr]: !prev[dateStr] }));
    };

    const toggleRowExpand = (rowId) => {
        setExpandedRows(prev => ({ ...prev, [rowId]: !prev[rowId] }));
    };

    const items = pagamentos?.data || [];

    const aquisicoesList = useMemo(() => {
        if (!aquisicoes) return [];
        return Array.isArray(aquisicoes) ? aquisicoes : (aquisicoes?.data || []);
    }, [aquisicoes]);

    // Soma dos lançamentos exibidos com status A Compensar
    const aCompensarFromEntries = useMemo(() => {
        return items
            .filter(item => (item.status?.toUpperCase() === 'A_COMPENSAR' || item.status === 'A_COMPENSAR'))
            .reduce((acc, item) => acc + Math.abs(Number(item.net_amount || item.amount || 0)), 0);
    }, [items]);

    // Agrupa os itens por data diária no frontend com regime de Caixa Efetivo
    const dailyGroups = useMemo(() => {
        const groups = {};
        items.forEach(item => {
            const dateStr = new Date(item.created_at).toLocaleDateString('pt-BR');
            if (!groups[dateStr]) {
                groups[dateStr] = {
                    items: [],
                    entradas: 0,
                    saidas: 0,
                    variacao: 0,
                    saldo_do_dia: Math.max(0, parseFloat(item.balance_after || 0)),
                };
            }
            groups[dateStr].items.push(item);

            // Caixa Efetivo:
            // Entradas: apenas créditos já liberados/liquidados no saldo disponível (exclui EM_PROCESSAMENTO e A_COMPENSAR)
            // Saídas: apenas débitos efetivamente pagos/liquidados/compensados (exclui A_COMPENSAR / retenções programadas para receitas futuras)
            const isSettledCredit = item.type === 'credit' && ['LIBERADO', 'PAGO', 'CONCLUIDO'].includes(item.status);
            const isSettledDebit = item.type === 'debit' && ['PAGO', 'CONCLUIDO', 'COMPENSADA', 'QUITADA'].includes(item.status);

            if (isSettledCredit) {
                groups[dateStr].entradas += parseFloat(item.amount || 0);
            }
            if (isSettledDebit) {
                groups[dateStr].saidas += parseFloat(item.amount || 0);
            }
        });
        
        Object.keys(groups).forEach(dateStr => {
            groups[dateStr].variacao = groups[dateStr].entradas - groups[dateStr].saidas;
            groups[dateStr].saldo_do_dia = Math.max(0, groups[dateStr].variacao);
        });
        
        return groups;
    }, [items]);

    const showArrependimentoAlert = (e) => {
        e.preventDefault();
        Swal.fire({
            title: 'Prazo Legal de Licenciamento',
            html: `
                <div class="text-left text-sm text-slate-600 space-y-3 leading-relaxed">
                    <p>De acordo com o <strong>Artigo 49 do Código de Defesa do Consumidor (CDC)</strong>, o cliente possui até 7 dias corridos para desistir de qualquer compra realizada pela internet.</p>
                    <p>Por este motivo, para manter a segurança e paridade contábil em caso de reembolsos, os saldos provenientes de licenciamentos ficam retidos no estado <strong>Em Processamento</strong> durante esse intervalo legal, acrescido do período de carência da sua conta (${retentionDays} dias). O período total de retenção atual do seu perfil é de <strong>${totalDays} dias</strong>.</p>
                    <p>Após esse prazo, o saldo é migrado automaticamente para a sua carteira de <strong>Saldo Disponível</strong> para saque.</p>
                </div>
            `,
            icon: 'info',
            buttonsStyling: false,
            customClass: {
                confirmButton: 'bg-indigo-600 hover:bg-indigo-750 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-md',
                popup: 'rounded-[30px] p-6'
            }
        });
    };

    const showStatusHelpModal = (e) => {
        if (e) e.preventDefault();
        Swal.fire({
            title: 'Entenda os Status dos Lançamentos',
            html: `
                <div class="text-left text-sm text-slate-600 space-y-4 leading-relaxed max-h-[400px] overflow-y-auto pr-2">
                    <div class="pb-3 border-b border-slate-100">
                        <span class="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 mb-1.5">
                            A Compensar
                        </span>
                        <p class="font-semibold text-slate-500">
                            Débito de cobrança ou fatura lançado na conta do compositor, a ser compensado com receitas futuras ou liquidação contábil.
                        </p>
                    </div>

                    <div class="pb-3 border-b border-slate-100">
                        <span class="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-250 mb-1.5">
                            Em Processamento
                        </span>
                        <p class="font-semibold text-slate-500">
                            Recebimento aprovado, aguardando o prazo regulamentar do consumidor acrescido da carência do seu perfil (Total: ${totalDays} dias).
                        </p>
                    </div>

                    <div class="pb-3 border-b border-slate-100">
                        <span class="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 mb-1.5">
                            Liberado
                        </span>
                        <p class="font-semibold text-slate-500">
                            Valor liberado após os ${totalDays} dias, disponível em saldo para solicitação de saque imediata.
                        </p>
                    </div>

                    <div class="pb-3 border-b border-slate-100">
                        <span class="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200 mb-1.5">
                            Saque Solicitado
                        </span>
                        <p class="font-semibold text-slate-500">
                            Saque solicitado pelo compositor, aguardando o processamento bancário da transferência.
                        </p>
                    </div>

                    <div class="pb-3 border-b border-slate-100">
                        <span class="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-850 text-white border border-emerald-850 mb-1.5">
                            Pago
                        </span>
                        <p class="font-semibold text-slate-500">
                            Saque concluído com sucesso e enviado à conta bancária de repasse do compositor.
                        </p>
                    </div>

                    <div class="pb-3 border-b border-slate-100">
                        <span class="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-250 mb-1.5">
                            Cancelado
                        </span>
                        <p class="font-semibold text-slate-500">
                            O licenciamento foi cancelado antes do prazo de compensação e repasse de valores.
                        </p>
                    </div>

                    <div>
                        <span class="inline-block px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-red-50 text-red-750 border border-red-200 mb-1.5">
                            Reembolsado
                        </span>
                        <p class="font-semibold text-slate-500">
                            Valor estornado integralmente ao comprador da licença musical.
                        </p>
                    </div>
                </div>
            `,
            icon: 'info',
            buttonsStyling: false,
            customClass: {
                confirmButton: 'bg-indigo-600 hover:bg-indigo-750 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-md mt-2',
                popup: 'rounded-[30px] p-6 max-w-md w-full'
            }
        });
    };

    const hasNoTransactions = useMemo(() => {
        return !pagamentos?.data || pagamentos?.data?.length === 0;
    }, [pagamentos]);

    const handleExport = () => {
        if (hasNoTransactions) return;
        window.open(`/escritorio-virtual/extrato-financeiro?export=1&start_date=${filters.start_date}&end_date=${filters.end_date}`, '_blank');
    };

    const exportButton = (
        <div className="flex items-center gap-2">
            <Link
                href="/escritorio-virtual/saques"
                className="bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-black text-xs uppercase tracking-wider px-4 py-2.5 rounded-2xl flex items-center gap-2 shadow-md shadow-emerald-100 transition-all cursor-pointer"
                title="Acessar painel de Saque de Royalties"
            >
                <i className="fas fa-hand-holding-usd text-sm"></i>
                Solicitar Saque
            </Link>
            <button 
                type="button"
                onClick={handleExport}
                disabled={hasNoTransactions}
                className="bg-indigo-50 border border-indigo-150 text-indigo-600 hover:bg-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-indigo-50 disabled:hover:border-indigo-150 px-5 py-2.5 rounded-2xl font-bold text-sm transition-all flex items-center gap-2 shadow-sm cursor-pointer"
                title={hasNoTransactions ? "Sem movimentações para exportar" : "Exportar extrato"}
            >
                <i className="fas fa-download"></i>
                Exportar Extrato
            </button>
        </div>
    );

    // ────────────────────────────────────────────────────────────────────────
    // RENDERIZADOR DA ABA: LICENÇAS ADQUIRIDAS (COMPRADOR / PRODUTOR MUSICAL)
    // ────────────────────────────────────────────────────────────────────────
    const renderAquisicoesTabContent = () => (
        <div className="space-y-6">
            {/* 4 CARDS ADQUIRENTE */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
                    {/* CARD 1: TOTAL INVESTIDO */}
                    <div className="bg-white rounded-3xl p-4 sm:p-5 lg:p-6 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                            <span className="text-slate-500 font-bold text-[11px] xl:text-xs uppercase tracking-wider truncate" title="Total Investido">
                                Total Investido
                            </span>
                            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-indigo-50 text-indigo-500 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                                <i className="fas fa-wallet text-sm sm:text-base"></i>
                            </div>
                        </div>
                        <div className="my-1 sm:my-1.5 min-w-0">
                            <div 
                                className={`${getStatValueSizeClass(stats?.total_investido)} font-black text-indigo-600 tracking-tight truncate`}
                                title={formatMoney(stats?.total_investido)}
                            >
                                {formatMoney(stats?.total_investido)}
                            </div>
                        </div>
                        <div className="pt-2 mt-auto border-t border-slate-100/80 min-w-0">
                            <span className="text-[10px] text-slate-400 font-bold truncate block" title="Valor total investido em licenciamentos">
                                Total investido em licenciamentos
                            </span>
                        </div>
                    </div>

                    {/* CARD 2: LICENCIAMENTOS ATIVOS */}
                    <div className="bg-white rounded-3xl p-4 sm:p-5 lg:p-6 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                            <span className="text-slate-500 font-bold text-[11px] xl:text-xs uppercase tracking-wider truncate" title="Licenciamentos Ativos">
                                Licenciamentos Ativos
                            </span>
                            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                                <i className="fas fa-shield-halved text-sm sm:text-base"></i>
                            </div>
                        </div>
                        <div className="my-1 sm:my-1.5 min-w-0">
                            <div 
                                className={`${getStatValueSizeClass(stats?.licenciamentos_ativos, false)} font-black text-emerald-600 tracking-tight truncate`}
                                title={stats?.licenciamentos_ativos}
                            >
                                {stats?.licenciamentos_ativos}
                            </div>
                        </div>
                        <div className="pt-2 mt-auto border-t border-slate-100/80 min-w-0">
                            <span className="text-[10px] text-slate-400 font-bold truncate block" title="Licenças atualmente vigentes">
                                Licenças atualmente vigentes
                            </span>
                        </div>
                    </div>

                    {/* CARD 3: LICENCIAMENTOS EXPIRADOS */}
                    <div className="bg-white rounded-3xl p-4 sm:p-5 lg:p-6 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                            <span className="text-slate-500 font-bold text-[11px] xl:text-xs uppercase tracking-wider truncate" title="Licenciamentos Expirados">
                                Licenciamentos Expirados
                            </span>
                            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                                <i className="fas fa-hourglass-half text-sm sm:text-base"></i>
                            </div>
                        </div>
                        <div className="my-1 sm:my-1.5 min-w-0">
                            <div 
                                className={`${getStatValueSizeClass(stats?.licenciamentos_expirados, false)} font-black text-amber-500 tracking-tight truncate`}
                                title={stats?.licenciamentos_expirados}
                            >
                                {stats?.licenciamentos_expirados}
                            </div>
                        </div>
                        <div className="pt-2 mt-auto border-t border-slate-100/80 min-w-0">
                            <span className="text-[10px] text-slate-400 font-bold truncate block" title="Licenças com vigência encerrada">
                                Licenças com vigência encerrada
                            </span>
                        </div>
                    </div>

                    {/* CARD 4: TOTAL DE LICENCIAMENTOS */}
                    <div className="bg-white rounded-3xl p-4 sm:p-5 lg:p-6 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                            <span className="text-slate-500 font-bold text-[11px] xl:text-xs uppercase tracking-wider truncate" title="Total de Licenciamentos">
                                Total de Licenciamentos
                            </span>
                            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-slate-50 text-slate-500 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                                <i className="fas fa-file-signature text-sm sm:text-base"></i>
                            </div>
                        </div>
                        <div className="my-1 sm:my-1.5 min-w-0">
                            <div 
                                className={`${getStatValueSizeClass(stats?.total_licenciamentos, false)} font-black text-slate-800 tracking-tight truncate`}
                                title={stats?.total_licenciamentos}
                            >
                                {stats?.total_licenciamentos}
                            </div>
                        </div>
                        <div className="pt-2 mt-auto border-t border-slate-100/80 min-w-0">
                            <span className="text-[10px] text-slate-400 font-bold truncate block" title="Total de licenças adquiridas desde o início">
                                Adquiridas desde o início
                            </span>
                        </div>
                    </div>
                </div>

                {/* INFORMATIVO */}
                <div className="bg-indigo-50/60 p-4 rounded-2xl border border-indigo-100 flex items-center gap-3 mb-8">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-info-circle"></i>
                    </div>
                    <p className="text-xs font-semibold text-indigo-700/90 leading-relaxed">
                        Todas as movimentações financeiras referentes às aquisições de licenciamentos, renovações, reembolsos e pagamentos ficam registradas neste extrato.
                    </p>
                </div>

                {/* FILTROS ADQUIRENTE */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden mb-6">
                    <div className="bg-slate-50/60 px-6 py-4 border-b border-slate-100">
                        <h3 className="font-black text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
                            <i className="fas fa-filter text-indigo-500"></i>
                            Filtros de Busca
                        </h3>
                    </div>
                    <div className="p-6">
                        <form onSubmit={applyFilters} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="flex gap-2">
                                    <div className="flex-1">
                                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Período De:</label>
                                        <input 
                                            type="date" 
                                            name="start_date" 
                                            value={filters.start_date} 
                                            onChange={handleFilterChange}
                                            className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 bg-white" 
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Período Até:</label>
                                        <input 
                                            type="date" 
                                            name="end_date" 
                                            value={filters.end_date} 
                                            onChange={handleFilterChange}
                                            className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 bg-white" 
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Tipo de movimentação:</label>
                                    <select 
                                        name="category" 
                                        value={filters.category} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 bg-white"
                                    >
                                        <option value="all">Todos os tipos de movimentação</option>
                                        <option value="compra">Compra de Licenciamento</option>
                                        <option value="audicao">Compra de Audição</option>
                                        <option value="renovacao">Renovação</option>
                                        <option value="upgrade">Upgrade de Licença</option>
                                        <option value="reembolso">Reembolso</option>
                                        <option value="estorno">Estorno</option>
                                        <option value="cancelamento">Cancelamento</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Forma de pagamento:</label>
                                    <select 
                                        name="payment_method" 
                                        value={filters.payment_method} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-700 bg-white"
                                    >
                                        <option value="all">Todas as formas de pagamento</option>
                                        <option value="pix">PIX</option>
                                        <option value="credit_card">Cartão de Crédito</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-slate-50">
                                <button 
                                    type="button" 
                                    onClick={clearFilters}
                                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs transition-colors"
                                >
                                    Limpar
                                </button>
                                <button 
                                    type="submit" 
                                    className="bg-indigo-600 hover:bg-indigo-750 text-white px-6 py-2 rounded-xl font-black text-xs uppercase tracking-wider transition-colors shadow-sm"
                                >
                                    Buscar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                {/* GRID DO EXTRATO ADQUIRENTE */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden w-full max-w-full min-w-0">
                    {aquisicoesList.length === 0 ? (
                        <div className="text-center py-20 bg-white">
                            <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
                                <i className="fas fa-folder-open"></i>
                            </div>
                            <h3 className="text-lg font-bold text-slate-700">Nenhuma movimentação encontrada</h3>
                            <p className="text-slate-500 mt-1 max-w-md mx-auto">Você ainda não realizou aquisições de licenciamentos ou não existem movimentações para os filtros selecionados.</p>
                        </div>
                    ) : (
                        <div className="w-full max-w-full overflow-x-auto min-w-0 touch-pan-x scrollbar-thin scrollbar-thumb-slate-200">
                            <div className="sm:hidden px-4 py-2 bg-indigo-50/70 border-b border-indigo-100 text-[10px] font-bold text-indigo-600 flex items-center justify-between">
                                <span><i className="fas fa-arrows-left-right mr-1.5 text-indigo-500"></i> Deslize para os lados para ver todos os detalhes</span>
                                <i className="fas fa-chevron-right text-indigo-400 text-[10px]"></i>
                            </div>
                            <table className="w-full text-left text-sm border-collapse min-w-[800px]">
                                <thead>
                                    <tr className="bg-slate-50/80 text-slate-400 font-bold uppercase text-[9px] tracking-wider border-b border-slate-100">
                                        <th className="px-4 py-4 w-10"></th>
                                        <th className="px-4 py-4">Data</th>
                                        <th className="px-4 py-4">Tipo de movimentação</th>
                                        <th className="px-4 py-4">Música</th>
                                        <th className="px-4 py-4">Compositor</th>
                                        <th className="px-4 py-4">Forma de pagamento</th>
                                        <th className="px-4 py-4">Valor</th>
                                        <th className="px-4 py-4">Status</th>
                                        <th className="px-4 py-4 text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                                    {aquisicoesList.map(item => {
                                        const isExpanded = expandedRows[item.id] || false;
                                        const config = STATUS_CONFIG[item.status?.toUpperCase()] || STATUS_CONFIG[item.status] || { label: item.status, color: 'bg-slate-50 text-slate-600' };
                                        const isRefund = item.type_label === 'Reembolso' || item.type_label === 'Estorno' || item.type_label === 'Cancelamento';
                                        const isWaiting = item.status?.toUpperCase() === 'WAITING_PAYMENT';
                                        return (
                                            <React.Fragment key={item.id}>
                                                <tr className="hover:bg-slate-50/30 transition-colors group">
                                                    <td className="px-4 py-4 text-center">
                                                        <button 
                                                            type="button"
                                                            onClick={() => !isWaiting && toggleRowExpand(item.id)}
                                                            disabled={isWaiting}
                                                            className={isWaiting ? 'text-slate-200 cursor-not-allowed' : 'text-slate-400 hover:text-indigo-600'}
                                                            title={isWaiting ? 'Aguardando pagamento — detalhamento indisponível' : 'Ver detalhes'}
                                                        >
                                                            <i className={`fas text-xs ${isExpanded ? 'fa-chevron-down' : 'fa-chevron-right'}`}></i>
                                                        </button>
                                                    </td>
                                                    <td className="px-4 py-4 text-xs font-bold text-slate-600">
                                                        {formatDateTime(item.date_payment)}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {(() => {
                                                            const cfg = getMovementIcon(item.type_label);
                                                            return (
                                                                <div className="flex items-center gap-2">
                                                                    <div className={`w-7 h-7 rounded-full ${cfg.bg} ${cfg.color} flex items-center justify-center flex-shrink-0 text-xs`}>
                                                                        <i className={cfg.icon}></i>
                                                                    </div>
                                                                    <div>
                                                                        <span className="block font-black text-slate-800 text-xs uppercase tracking-wider">{item.type_label}</span>
                                                                        <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-widest">{item.license_type || 'Licença Simples'}</span>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })()}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="text-sm font-bold text-slate-700 block max-w-[180px] truncate">{item.music_title}</span>
                                                    </td>
                                                    <td className="px-4 py-4 text-xs text-slate-600">
                                                        {item.composer_name}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {renderPaymentMethod(item.payment_method)}
                                                    </td>
                                                    <td className="px-4 py-4 whitespace-nowrap">
                                                        <span className={`text-sm font-black ${isRefund ? 'text-slate-800' : 'text-red-500'} whitespace-nowrap`}>
                                                            {isRefund ? '+' : '-'}{formatMoney(item.amount)}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4 text-xs">
                                                        {renderStatusBadge(item.status)}
                                                    </td>
                                                    <td className="px-4 py-4 text-right">
                                                        <div className="flex justify-end gap-2">
                                                            {isWaiting ? (
                                                                <>
                                                                    <span
                                                                        className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-300 flex items-center justify-center cursor-not-allowed"
                                                                        title="Aguardando pagamento — documentos indisponíveis"
                                                                    >
                                                                        <i className="far fa-eye text-xs"></i>
                                                                    </span>
                                                                    <span
                                                                        className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-300 flex items-center justify-center cursor-not-allowed"
                                                                        title="Aguardando pagamento — documentos indisponíveis"
                                                                    >
                                                                        <i className="fas fa-download text-xs"></i>
                                                                    </span>
                                                                </>
                                                            ) : item.is_audition ? (
                                                                <>
                                                                    <button 
                                                                        type="button"
                                                                        onClick={() => setViewingPdf({
                                                                            url: item.receipt_preview_url || `/comprovante-preview/${item.transaction_id}`,
                                                                            title: 'Recibo de Pagamento da Audição',
                                                                            subtitle: `Documento comprobatório • ${item.license_code || item.transaction_id}`
                                                                        })}
                                                                        className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 shadow-sm transition-all flex items-center justify-center cursor-pointer"
                                                                        title="Visualizar Recibo da Audição"
                                                                    >
                                                                        <i className="far fa-eye text-xs"></i>
                                                                    </button>
                                                                    <a 
                                                                        href={item.receipt_download_url || `/comprovante-licenciamento/${item.transaction_id}`}
                                                                        download
                                                                        className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 shadow-sm transition-all flex items-center justify-center cursor-pointer"
                                                                        title="Baixar Recibo da Audição"
                                                                    >
                                                                        <i className="fas fa-download text-xs"></i>
                                                                    </a>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <button 
                                                                        type="button"
                                                                        onClick={() => setViewingPdf({
                                                                            url: item.receipt_preview_url || `/comprovante-preview/${item.transaction_id}`,
                                                                            title: 'Recibo de Pagamento do Licenciamento',
                                                                            subtitle: `Comprovante oficial • ${item.license_code || item.transaction_id}`
                                                                        })}
                                                                        className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 shadow-sm transition-all flex items-center justify-center cursor-pointer"
                                                                        title="Visualizar Recibo"
                                                                    >
                                                                        <i className="far fa-eye text-xs"></i>
                                                                    </button>
                                                                    <a 
                                                                        href={item.receipt_download_url || `/comprovante-licenciamento/${item.transaction_id}`}
                                                                        download
                                                                        className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 shadow-sm transition-all flex items-center justify-center cursor-pointer"
                                                                        title="Baixar Comprovante"
                                                                    >
                                                                        <i className="fas fa-download text-xs"></i>
                                                                    </a>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>

                                                {/* EXPANSÃO DE PRODUTOR / COMPRADOR */}
                                                {isExpanded && (
                                                    <tr className="bg-slate-50/50">
                                                        <td colSpan="9" className="px-6 py-4">
                                                            <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1.5fr_240px] gap-6 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                                                                {/* Bloco 1: Licenciamento ou Audição */}
                                                                <div>
                                                                    <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 pb-1.5 border-b border-slate-100 flex items-center gap-1.5">
                                                                        <i className={`${item.is_audition ? 'fas fa-headphones' : 'fas fa-folder-open'} text-indigo-600`}></i> {item.is_audition ? 'Audição' : 'Licenciamento'}
                                                                    </h4>
                                                                    <div className="space-y-3 text-xs font-semibold text-slate-700">
                                                                        {/* Código */}
                                                                        <div className="flex items-center justify-between py-1 border-b border-slate-50">
                                                                            <div className="flex items-center gap-2.5">
                                                                                <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                                                                                    <i className="fas fa-shield-alt text-[10px]"></i>
                                                                                </div>
                                                                                <span className="text-slate-450">{item.is_audition ? 'Código da audição' : 'Código da licença'}</span>
                                                                            </div>
                                                                            <span className="font-bold text-slate-900">{item.license_code}</span>
                                                                        </div>
                                                                        {/* Tipo / Modalidade */}
                                                                        <div className="flex items-center justify-between py-1 border-b border-slate-50">
                                                                            <div className="flex items-center gap-2.5">
                                                                                <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                                                                                    <i className="fas fa-certificate text-[10px]"></i>
                                                                                </div>
                                                                                <span className="text-slate-450">{item.is_audition ? 'Modalidade' : 'Tipo da licença'}</span>
                                                                            </div>
                                                                            <span className="font-bold text-slate-900">{item.license_type}</span>
                                                                        </div>
                                                                        {/* Titular dos direitos / Adquirente */}
                                                                        <div className="flex items-center justify-between py-1 border-b border-slate-50">
                                                                            <div className="flex items-center gap-2.5">
                                                                                <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                                                                                    <i className="fas fa-user-shield text-[10px]"></i>
                                                                                </div>
                                                                                <span className="text-slate-450">{item.is_audition ? 'Adquirente' : 'Titular dos direitos'}</span>
                                                                            </div>
                                                                            <span className="font-bold text-slate-900 text-right max-w-[200px] truncate" title={(item.composers || []).join(', ')}>
                                                                                {item.is_audition ? (item.rights_holder || '—') : ((item.composers || []).join(', ') || '—')}
                                                                            </span>
                                                                        </div>
                                                                        {/* Vigência */}
                                                                        <div className="flex items-center justify-between py-1">
                                                                            <div className="flex items-center gap-2.5">
                                                                                <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
                                                                                    <i className="far fa-clock text-[10px]"></i>
                                                                                </div>
                                                                                <span className="text-slate-450">Vigência</span>
                                                                            </div>
                                                                            <div className="flex items-center gap-2">
                                                                                <span className="font-bold text-slate-900">
                                                                                    {item.is_audition ? item.date_acquisition : `${item.date_acquisition} até ${item.date_expiration}`}
                                                                                </span>
                                                                                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider rounded-md border border-indigo-100/50">
                                                                                    {item.vigencia}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Bloco 2: Financeiro */}
                                                                <div>
                                                                    <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 pb-1.5 border-b border-slate-100 flex items-center gap-1.5">
                                                                        <i className="fas fa-coins text-indigo-600"></i> Financeiro
                                                                    </h4>
                                                                    <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr] gap-4 text-xs font-semibold text-slate-700">
                                                                        {/* Box Esquerda: Detalhamento Financeiro */}
                                                                        <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-100 flex flex-col justify-between">
                                                                            <div className="space-y-2.5">
                                                                                <div className="flex justify-between">
                                                                                    <span className="text-slate-450">Valor bruto</span>
                                                                                    <span className="font-bold text-slate-900">{formatMoney(item.value_bruto)}</span>
                                                                                </div>
                                                                                <div className="flex justify-between">
                                                                                    <span className="text-slate-450">Descontos</span>
                                                                                    <span className="font-bold text-red-500">
                                                                                        {item.descounts > 0 ? `- ${formatMoney(item.descounts)}` : '—'}
                                                                                    </span>
                                                                                </div>
                                                                                <div className="flex justify-between">
                                                                                    <span className="text-slate-450">Encargos do parcelamento</span>
                                                                                    <span className="font-bold text-slate-900">{formatMoney(item.taxes)}</span>
                                                                                </div>
                                                                            </div>
                                                                            <div className="border-t border-slate-200/60 my-2.5"></div>
                                                                            <div className="flex justify-between items-center font-black">
                                                                                <span className="text-indigo-600 uppercase tracking-wider">Valor pago</span>
                                                                                <span className="text-base text-indigo-600 font-black">{formatMoney(item.value_paid)}</span>
                                                                            </div>
                                                                        </div>

                                                                        {/* Box Direita: Informações Adicionais */}
                                                                        <div className="flex flex-col justify-between gap-3">
                                                                            {/* Card Forma de Pagamento */}
                                                                            <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                                                                                <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0 text-xs p-1.5">
                                                                                    {item.payment_method?.toLowerCase() === 'pix' ? (
                                                                                        <img src="/images/icons-pay/pix.svg" alt="PIX" className="w-full h-full object-contain" />
                                                                                    ) : (
                                                                                        <i className="fas fa-credit-card"></i>
                                                                                    )}
                                                                                </div>
                                                                                <div>
                                                                                    <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Forma de pagamento</span>
                                                                                    <span className="block text-xs font-black text-slate-800 uppercase">
                                                                                        {item.payment_method?.toLowerCase() === 'pix' ? 'PIX' : 'CARTÃO'}
                                                                                    </span>
                                                                                </div>
                                                                            </div>

                                                                            {/* Card ID da Transação */}
                                                                            <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-3">
                                                                                <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0 text-xs">
                                                                                    <i className="fas fa-receipt"></i>
                                                                                </div>
                                                                                <div>
                                                                                    <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">ID da transação</span>
                                                                                    <span className="block text-xs font-black text-slate-800 font-mono truncate max-w-[120px]" title={item.transaction_id}>
                                                                                        {item.transaction_id}
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Bloco 3: Documentos */}
                                                                <div>
                                                                    <h4 className="text-xs font-black text-indigo-600 uppercase tracking-widest mb-3 pb-1.5 border-b border-slate-100 flex items-center gap-1.5">
                                                                        <i className="fas fa-folder-open text-indigo-600"></i> Documentos
                                                                    </h4>
                                                                    {isWaiting ? (
                                                                        <div className="flex flex-col gap-3">
                                                                            <div className="flex items-center justify-between border border-slate-100 p-3 rounded-2xl bg-slate-50 opacity-50 cursor-not-allowed">
                                                                                <div className="flex items-center gap-3">
                                                                                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-300 flex items-center justify-center flex-shrink-0 text-lg">
                                                                                        <i className="far fa-file-pdf"></i>
                                                                                    </div>
                                                                                    <div>
                                                                                        <span className="block text-xs font-black text-slate-400">{item.is_audition ? 'Termo de Aceite' : 'Contrato'}</span>
                                                                                        <span className="block text-[9px] font-bold text-slate-300 uppercase tracking-wider">Aguardando pagamento</span>
                                                                                    </div>
                                                                                </div>
                                                                                <i className="fas fa-lock text-slate-300 text-xs"></i>
                                                                            </div>
                                                                            <div className="flex items-center justify-between border border-slate-100 p-3 rounded-2xl bg-slate-50 opacity-50 cursor-not-allowed">
                                                                                <div className="flex items-center gap-3">
                                                                                    <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-300 flex items-center justify-center flex-shrink-0 text-lg">
                                                                                        <i className="far fa-file-lines"></i>
                                                                                    </div>
                                                                                    <div>
                                                                                        <span className="block text-xs font-black text-slate-400">Recibo</span>
                                                                                        <span className="block text-[9px] font-bold text-slate-300 uppercase tracking-wider">Aguardando pagamento</span>
                                                                                    </div>
                                                                                </div>
                                                                                <i className="fas fa-lock text-slate-300 text-xs"></i>
                                                                            </div>
                                                                        </div>
                                                                    ) : (
                                                                        <div className="grid grid-cols-1 gap-3">
                                                                            {item.is_audition ? (
                                                                                <>
                                                                                    <button 
                                                                                        type="button"
                                                                                        onClick={() => setViewingPdf({
                                                                                            url: item.terms_preview_url || `/termos-audicao-preview/${item.transaction_id}`,
                                                                                            title: 'Termo de Aceite para Audição Integral',
                                                                                            subtitle: `Aceite eletrônico registrado sob o ID ${item.license_code || item.transaction_id}`
                                                                                        })}
                                                                                        className="w-full flex items-center justify-between border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 p-3 rounded-2xl transition-all bg-white text-left cursor-pointer"
                                                                                        title="Visualizar Termo de Aceite da Audição"
                                                                                    >
                                                                                        <div className="flex items-center gap-3">
                                                                                            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center flex-shrink-0 text-lg">
                                                                                                <i className="far fa-file-pdf"></i>
                                                                                            </div>
                                                                                            <div>
                                                                                                <span className="block text-xs font-black text-slate-800">Termo de Aceite</span>
                                                                                                <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">PDF • Termos Aceitos</span>
                                                                                            </div>
                                                                                        </div>
                                                                                        <i className="fas fa-chevron-right text-slate-350 text-xs"></i>
                                                                                    </button>
                                                                                    <button 
                                                                                        type="button"
                                                                                        onClick={() => setViewingPdf({
                                                                                            url: item.receipt_preview_url || `/comprovante-preview/${item.transaction_id}`,
                                                                                            title: 'Recibo de Pagamento da Audição',
                                                                                            subtitle: `Comprovante oficial • ${item.license_code || item.transaction_id}`
                                                                                        })}
                                                                                        className="w-full flex items-center justify-between border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 p-3 rounded-2xl transition-all bg-white text-left cursor-pointer"
                                                                                        title="Visualizar Recibo de Pagamento"
                                                                                    >
                                                                                        <div className="flex items-center gap-3">
                                                                                            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center flex-shrink-0 text-lg">
                                                                                                <i className="far fa-file-lines"></i>
                                                                                            </div>
                                                                                            <div>
                                                                                                <span className="block text-xs font-black text-slate-800">Recibo</span>
                                                                                                <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">PDF • Comprovante</span>
                                                                                            </div>
                                                                                        </div>
                                                                                        <i className="fas fa-chevron-right text-slate-350 text-xs"></i>
                                                                                    </button>
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <a 
                                                                                        href={`/escritorio-virtual/licenciamentos/${item.id}#contratos`}
                                                                                        className="flex items-center justify-between border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 p-3 rounded-2xl transition-all bg-white"
                                                                                        title="Visualizar Contratos no Licenciamento"
                                                                                    >
                                                                                        <div className="flex items-center gap-3">
                                                                                            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center flex-shrink-0 text-lg">
                                                                                                <i className="far fa-file-pdf"></i>
                                                                                            </div>
                                                                                            <div>
                                                                                                <span className="block text-xs font-black text-slate-800">Contrato</span>
                                                                                                <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">PDF • Licenciamento</span>
                                                                                            </div>
                                                                                        </div>
                                                                                        <i className="fas fa-chevron-right text-slate-350 text-xs"></i>
                                                                                    </a>
                                                                                    <button 
                                                                                        type="button"
                                                                                        onClick={() => setViewingPdf({
                                                                                            url: item.receipt_preview_url || `/comprovante-preview/${item.transaction_id}`,
                                                                                            title: 'Recibo de Pagamento do Licenciamento',
                                                                                            subtitle: `Comprovante oficial • ${item.license_code || item.transaction_id}`
                                                                                        })}
                                                                                        className="w-full flex items-center justify-between border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 p-3 rounded-2xl transition-all bg-white text-left cursor-pointer"
                                                                                        title="Visualizar Recibo de Pagamento"
                                                                                    >
                                                                                        <div className="flex items-center gap-3">
                                                                                            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center flex-shrink-0 text-lg">
                                                                                                <i className="far fa-file-lines"></i>
                                                                                            </div>
                                                                                            <div>
                                                                                                <span className="block text-xs font-black text-slate-800">Recibo</span>
                                                                                                <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">PDF • Comprovante</span>
                                                                                            </div>
                                                                                        </div>
                                                                                        <i className="fas fa-chevron-right text-slate-350 text-xs"></i>
                                                                                    </button>
                                                                                </>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="p-4 border-t border-slate-100 bg-slate-50/20">
                        <Pagination links={aquisicoes?.links} />
                    </div>
                </div>
        </div>
    );

    // ────────────────────────────────────────────────────────────────────────
    // LAYOUT ORIGINAL DO COMPOSITOR
    // ────────────────────────────────────────────────────────────────────────
    return (
        <AuthenticatedLayout 
            user={user} 
            header={
                activeFinancialTab === 'cobrancas' 
                    ? "Cobranças Futuras" 
                    : (activeFinancialTab === 'aquisicoes' && canViewAcquisitions)
                        ? "Licenças Adquiridas"
                        : "Extrato Financeiro"
            }
            headerSubtitle={
                activeFinancialTab === 'cobrancas' 
                    ? "Acompanhe suas cobranças futuras condicionadas a eventos (como licenciamento) e faturas emitidas." 
                    : (activeFinancialTab === 'aquisicoes' && canViewAcquisitions)
                        ? "Acompanhe todas as suas aquisições de licenciamentos musicais, contratos, termos e comprovantes."
                        : "Acompanhe seus recebimentos, licenciamentos financeiros e solicitações de saque."
            }
            headerActions={activeFinancialTab === 'extrato' ? exportButton : null}
        >
            <Head title={
                activeFinancialTab === 'cobrancas' 
                    ? "Cobranças Futuras" 
                    : (activeFinancialTab === 'aquisicoes' && canViewAcquisitions)
                        ? "Licenças Adquiridas"
                        : "Extrato Financeiro"
            } />

            {/* TABS DE NAVEGAÇÃO: EXTRATO CONTÁBIL vs LICENÇAS ADQUIRIDAS vs COBRANÇAS FUTURAS */}
            <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100/80 rounded-2xl w-fit mb-6 border border-slate-200/60">
                <button
                    type="button"
                    onClick={() => handleSwitchFinancialTab('extrato')}
                    className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                        activeFinancialTab === 'extrato'
                            ? 'bg-white text-slate-800 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                    <i className="fas fa-book-open text-xs"></i>
                    Extrato Contábil
                </button>
                {canViewAcquisitions && (
                    <button
                        type="button"
                        onClick={() => handleSwitchFinancialTab('aquisicoes')}
                        className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                            activeFinancialTab === 'aquisicoes'
                                ? 'bg-white text-indigo-700 shadow-sm'
                                : 'text-slate-500 hover:text-slate-800'
                        }`}
                    >
                        <i className="fas fa-file-signature text-xs"></i>
                        Licenças Adquiridas
                        {(stats?.total_licenciamentos > 0 || aquisicoesList.length > 0) && (
                            <span className="bg-indigo-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                                {stats?.total_licenciamentos ?? aquisicoesList.length}
                            </span>
                        )}
                    </button>
                )}
                <button
                    type="button"
                    onClick={() => handleSwitchFinancialTab('cobrancas')}
                    className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                        activeFinancialTab === 'cobrancas'
                            ? 'bg-white text-violet-700 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                    <i className="fas fa-file-invoice-dollar text-xs"></i>
                    Cobranças Futuras
                    {cobrancas?.filter(c => ['pending', 'awaiting_event'].includes(c.status))?.length > 0 && (
                        <span className="bg-violet-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                            {cobrancas.filter(c => ['pending', 'awaiting_event'].includes(c.status)).length}
                        </span>
                    )}
                </button>
            </div>

            {/* 6 CARDS SUPERIORES FINANCEIROS (EXTRATO CONTÁBIL) */}
            {activeFinancialTab === 'extrato' && (
                <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {/* CARD 1: SALDO DISPONÍVEL */}
                {(() => {
                    const saldoVal = Math.max(0, Number(stats?.saldo_disponivel || 0));
                    return (
                        <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="text-slate-500 font-bold text-xs uppercase tracking-wider truncate" title="Saldo Disponível">
                                        Saldo Disponível
                                    </span>
                                    <CardHelpTooltip 
                                        text="Valor real liberado que pode ser sacado agora." 
                                        iconClass="text-slate-400"
                                    />
                                </div>
                                <div className="w-8 h-8 sm:w-9 sm:h-9 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                                    <i className="fas fa-receipt text-sm"></i>
                                </div>
                            </div>
                            <div className="my-1 sm:my-1.5 min-w-0">
                                <div 
                                    className={`${getStatValueSizeClass(saldoVal)} font-black text-emerald-600 tracking-tight truncate`}
                                    title={formatMoney(saldoVal)}
                                >
                                    {formatMoney(saldoVal)}
                                </div>
                            </div>
                            <div className="pt-2 mt-auto border-t border-slate-100/80 flex items-center justify-between gap-1.5 min-w-0">
                                <span className="text-[10px] text-slate-400 font-bold truncate" title="Disponível para saque">
                                    Disponível para saque
                                </span>
                                {saldoVal > 0 ? (
                                    <Link 
                                        href="/escritorio-virtual/saques" 
                                        className="shrink-0 inline-flex items-center gap-1 text-[10px] font-black text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md transition-all whitespace-nowrap"
                                    >
                                        Sacar <i className="fas fa-arrow-right text-[8px]"></i>
                                    </Link>
                                ) : (
                                    <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md whitespace-nowrap">
                                        R$ 0,00
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* CARD 2: RETENÇÕES / A COMPENSAR */}
                {(() => {
                    const aCompensarVal = Number(stats?.a_compensar !== undefined ? stats.a_compensar : aCompensarFromEntries);
                    const hasACompensar = aCompensarVal > 0;
                    return (
                        <div className={`bg-white rounded-3xl p-4 sm:p-5 shadow-sm border ${hasACompensar ? 'border-amber-200/80 bg-gradient-to-b from-white to-amber-50/20' : 'border-slate-100'} flex flex-col justify-between transition-all hover:shadow-md min-w-0`}>
                            <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className={`${hasACompensar ? 'text-amber-800' : 'text-slate-500'} font-bold text-xs uppercase tracking-wider truncate`} title="Retenções / A Compensar">
                                        Retenções / A Compensar
                                    </span>
                                    <CardHelpTooltip 
                                        text="Valores que serão deduzidos assim que houver receita liberada na conta (faturas e despesas vinculadas)." 
                                        iconClass={hasACompensar ? "text-amber-500" : "text-slate-400"}
                                    />
                                </div>
                                <div className={`w-8 h-8 sm:w-9 sm:h-9 ${hasACompensar ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-400'} rounded-xl flex items-center justify-center shadow-inner shrink-0`}>
                                    <i className="fas fa-scale-unbalanced text-sm"></i>
                                </div>
                            </div>
                            <div className="my-1 sm:my-1.5 min-w-0">
                                <div 
                                    className={`${getStatValueSizeClass(aCompensarVal)} font-black ${hasACompensar ? 'text-amber-600' : 'text-slate-700'} tracking-tight truncate`}
                                    title={formatMoney(aCompensarVal)}
                                >
                                    {formatMoney(aCompensarVal)}
                                </div>
                            </div>
                            <div className="pt-2 mt-auto border-t border-slate-100/80 flex items-center justify-between gap-1.5 min-w-0">
                                <span className={`text-[10px] ${hasACompensar ? 'text-amber-600 font-bold' : 'text-slate-400 font-bold'} truncate`} title={hasACompensar ? "Retenções a abater com receitas futuras" : "Nenhuma retenção pendente"}>
                                    {hasACompensar ? "A compensar em receitas" : "Nenhuma retenção pendente"}
                                </span>
                                {hasACompensar ? (
                                    <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-black text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md whitespace-nowrap">
                                        Pendente
                                    </span>
                                ) : (
                                    <span className="text-[10px] text-slate-300 font-bold truncate">
                                        R$ 0,00
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* CARD 3: EM PROCESSAMENTO */}
                <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider truncate" title="Em Processamento">
                                Em Processamento
                            </span>
                            <CardHelpTooltip 
                                text={`Receitas brutas em prazo de carência legal e contratual (${totalDays} dias / Arrependimento Art. 49 CDC).`} 
                                iconClass="text-slate-400"
                            />
                        </div>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center shadow-inner shrink-0 animate-pulse">
                            <i className="fas fa-hourglass-half text-sm"></i>
                        </div>
                    </div>
                    <div className="my-1 sm:my-1.5 min-w-0">
                        <div 
                            className={`${getStatValueSizeClass(stats?.em_processamento)} font-black text-amber-500 tracking-tight truncate`}
                            title={formatMoney(stats?.em_processamento)}
                        >
                            {formatMoney(stats?.em_processamento)}
                        </div>
                    </div>
                    <div className="pt-2 mt-auto border-t border-slate-100/80 flex items-center justify-between gap-1.5 min-w-0">
                        <span className="text-[10px] text-amber-500/80 font-bold truncate" title={`Aguardando liberação (${totalDays} dias)`}>
                            Aguardando liberação ({totalDays} dias)
                        </span>
                    </div>
                </div>

                {/* CARD 4: SAQUES SOLICITADOS */}
                <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider truncate" title="Saques Solicitados">
                                Saques Solicitados
                            </span>
                            <CardHelpTooltip 
                                text="Valores aguardando transferência ou processamento bancário." 
                                iconClass="text-slate-400"
                            />
                        </div>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-blue-50 text-blue-500 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                            <i className="fas fa-upload text-sm"></i>
                        </div>
                    </div>
                    <div className="my-1 sm:my-1.5 min-w-0">
                        <div 
                            className={`${getStatValueSizeClass(stats?.saques_solicitados)} font-black text-blue-500 tracking-tight truncate`}
                            title={formatMoney(stats?.saques_solicitados)}
                        >
                            {formatMoney(stats?.saques_solicitados)}
                        </div>
                    </div>
                    <div className="pt-2 mt-auto border-t border-slate-100/80 flex items-center justify-between gap-1.5 min-w-0">
                        <span className="text-[10px] text-slate-400 font-bold truncate" title="Aguardando repasse bancário">
                            Aguardando repasse
                        </span>
                    </div>
                </div>

                {/* CARD 5: TOTAL RECEBIDO */}
                <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-slate-500 font-bold text-xs uppercase tracking-wider truncate" title="Total Recebido">
                                Total Recebido
                            </span>
                            <CardHelpTooltip 
                                text="Soma total das receitas líquidas já liquidadas e compensadas nesta conta (exclui valores em carência de arrependimento)." 
                                iconClass="text-slate-400"
                            />
                        </div>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-purple-50 text-purple-500 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                            <i className="fas fa-chart-line text-sm"></i>
                        </div>
                    </div>
                    <div className="my-1 sm:my-1.5 min-w-0">
                        <div 
                            className={`${getStatValueSizeClass(stats?.total_recebido)} font-black text-purple-600 tracking-tight truncate`}
                            title={formatMoney(stats?.total_recebido)}
                        >
                            {formatMoney(stats?.total_recebido)}
                        </div>
                    </div>
                    <div className="pt-2 mt-auto border-t border-slate-100/80 flex items-center justify-between gap-1.5 min-w-0">
                        <span className="text-[10px] text-slate-400 font-bold truncate" title="Receitas liquidadas e compensadas">
                            Total compensado
                        </span>
                    </div>
                </div>

                {/* CARD 6: FATURAS AGENDADAS */}
                <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-violet-100 flex flex-col justify-between transition-all hover:shadow-md min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-violet-600 font-bold text-xs uppercase tracking-wider truncate" title="Faturas Agendadas">
                                Faturas Agendadas
                            </span>
                            <CardHelpTooltip 
                                text="Valores de faturas agendadas por data de vencimento futura. Não afetam seu saldo disponível até a efetivação." 
                                iconClass="text-violet-400"
                            />
                        </div>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center shadow-inner shrink-0">
                            <i className="fas fa-file-invoice-dollar text-sm"></i>
                        </div>
                    </div>
                    <div className="my-1 sm:my-1.5 min-w-0">
                        <div 
                            className={`${getStatValueSizeClass(stats?.cobrancas_futuras)} font-black text-violet-600 tracking-tight truncate`}
                            title={formatMoney(stats?.cobrancas_futuras)}
                        >
                            {formatMoney(stats?.cobrancas_futuras)}
                        </div>
                    </div>
                    <div className="pt-2 mt-auto border-t border-violet-100/80 flex items-center justify-between gap-1.5 min-w-0">
                        <span className="text-[10px] text-violet-400 font-bold truncate" title="Agendadas por data de vencimento">
                            Aguardando vencimento
                        </span>
                        <button
                            type="button"
                            onClick={() => handleSwitchFinancialTab('cobrancas')}
                            className="shrink-0 inline-flex items-center gap-1 text-[10px] font-black text-violet-600 hover:text-violet-700 bg-violet-50 hover:bg-violet-100 px-2 py-0.5 rounded-md transition-all cursor-pointer whitespace-nowrap"
                        >
                            Ver Faturas <i className="fas fa-arrow-right text-[8px]"></i>
                        </button>
                    </div>
                </div>
            </div>

            {/* AVISO DE PROTEÇÃO AO CONSUMIDOR */}
            <div className="bg-indigo-50/60 p-4 rounded-2xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0">
                        <i className="fas fa-info-circle"></i>
                    </div>
                    <p className="text-xs font-semibold text-indigo-700/90 leading-relaxed">
                        Os valores ficam disponíveis para saque após o prazo legal de arrependimento, acrescidos do período de carência de {retentionDays} dias referente à regra de negócio do seu perfil (Total: {totalDays} dias).
                    </p>
                </div>
                <a href="#" onClick={showArrependimentoAlert} className="text-xs font-black text-indigo-600 hover:underline flex-shrink-0 pr-2">
                    Saiba mais
                </a>
            </div>
            </>
            )}

            {activeFinancialTab === 'cobrancas' ? (
                /* SEÇÃO DE FATURAS E COBRANÇAS FUTURAS DO COMPOSITOR */
                <div className="space-y-6">
                    {/* BANNER EXPLICATIVO */}
                    <div className="bg-violet-50/70 border border-violet-100 rounded-3xl p-6 shadow-sm">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                                <i className="fas fa-info-circle text-lg"></i>
                            </div>
                            <div>
                                <h4 className="text-sm font-black text-violet-950 uppercase tracking-wider">
                                    Como funcionam as Cobranças Futuras
                                </h4>
                                <p className="text-xs font-medium text-violet-900/80 leading-relaxed mt-1">
                                    Quando uma nova guia musical ou serviço é produzido para uma obra sua na plataforma, o valor é dividido igualmente entre os compositores parceiros.
                                    A cobrança permanece como <strong>futura</strong> e <span className="underline font-bold">não debita do seu saldo disponível</span> até que o evento condicionador aconteça (por exemplo, o <strong>licenciamento comercial da obra</strong>).
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* FILTRO RÁPIDO DE STATUS DE COBRANÇAS */}
                    <div className="flex flex-wrap items-center gap-2 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-2">Filtrar por:</span>
                        {[
                            { id: 'all', label: 'Todas as Cobranças' },
                            { id: 'future', label: 'Cobranças Futuras' },
                            { id: 'effective', label: 'Débitos Lançados' },
                            { id: 'paid', label: 'Quitadas' },
                            { id: 'canceled', label: 'Canceladas / Estornadas' },
                        ].map((btn) => (
                            <button
                                key={btn.id}
                                type="button"
                                onClick={() => setChargeStatusFilter(btn.id)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    chargeStatusFilter === btn.id
                                        ? 'bg-violet-600 text-white shadow-sm'
                                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                {btn.label}
                            </button>
                        ))}
                    </div>

                    {/* BARRA DE AÇÃO FLUTUANTE / RESUMO DE FATURAS SELECIONADAS */}
                    {selectedChargeIds.length > 0 && (
                        <div className="bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-5 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-violet-500/30 animate-in slide-in-from-top-2 duration-300">
                            <div className="flex items-center gap-4 w-full sm:w-auto">
                                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0 border border-white/20">
                                    <i className="fas fa-receipt text-xl text-emerald-400"></i>
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider">
                                            {selectedChargeIds.length} {selectedChargeIds.length === 1 ? 'fatura selecionada' : 'faturas selecionadas'}
                                        </span>
                                    </div>
                                    <div className="text-lg sm:text-xl font-black mt-0.5 flex items-baseline gap-2">
                                        <span className="text-slate-300 text-xs font-medium">Total a quitar:</span>
                                        <span className="font-mono text-emerald-400">{formatMoney(totalSelectedAmount)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 w-full sm:w-auto">
                                <button
                                    type="button"
                                    onClick={() => setSelectedChargeIds([])}
                                    className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
                                >
                                    Limpar Seleção
                                </button>
                                <button
                                    type="button"
                                    onClick={handleOpenCheckoutForSelected}
                                    className="flex-1 sm:flex-initial px-6 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/25 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <i className="fas fa-credit-card text-sm"></i>
                                    <span>Quitar {selectedChargeIds.length > 1 ? 'Faturas Selecionadas' : 'Fatura'}</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* LISTAGEM DE COBRANÇAS */}
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                        {filteredCobrancas.length === 0 ? (
                            <div className="py-16 text-center text-slate-400">
                                <i className="fas fa-file-invoice text-4xl mb-3 text-slate-300 block"></i>
                                <p className="text-sm font-bold text-slate-600">Nenhuma cobrança encontrada.</p>
                                <p className="text-xs text-slate-400 mt-1">
                                    {chargeStatusFilter === 'all' 
                                        ? 'Você não possui cobranças ou faturas registradas no momento.' 
                                        : 'Nenhuma cobrança com o filtro selecionado.'}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50/70 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                            <th className="py-4 px-4 w-12 text-center">
                                                <input
                                                    type="checkbox"
                                                    checked={payableFilteredCobrancas.length > 0 && payableFilteredCobrancas.every(c => selectedChargeIds.includes(c.id))}
                                                    onChange={handleSelectAllPayable}
                                                    disabled={payableFilteredCobrancas.length === 0}
                                                    className="w-4 h-4 rounded text-violet-600 focus:ring-violet-500 border-slate-300 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                                    title="Selecionar todas as faturas elegíveis para pagamento"
                                                />
                                            </th>
                                            <th className="py-4 px-6 min-w-[170px]">Fatura / Serviço</th>
                                            <th className="py-4 px-6 min-w-[150px]">Obra Musical</th>
                                            <th className="py-4 px-6 min-w-[140px]">Seu Valor Individual</th>
                                            <th className="py-4 px-6 min-w-[140px]">Emissão</th>
                                            <th className="py-4 px-6 min-w-[180px]">Condição de Efetivação</th>
                                            <th className="py-4 px-6 min-w-[140px]">Status</th>
                                            <th className="py-4 px-6 text-right min-w-[170px] w-44">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                                        {filteredCobrancas.map((item) => {
                                            const isFuture = ['pending', 'awaiting_event'].includes(item.status);
                                            const isEffective = item.status === 'effective';
                                            const isPayable = isPayableCharge(item);
                                            const isSelected = selectedChargeIds.includes(item.id);

                                            return (
                                                <tr 
                                                    key={item.id} 
                                                    className={`transition-colors ${isSelected ? 'bg-violet-50/60' : 'hover:bg-slate-50/80'}`}
                                                >
                                                    {/* 1. CHECKBOX / SELEÇÃO */}
                                                    <td className="py-4 px-4 text-center">
                                                        {isPayable ? (
                                                            <input
                                                                type="checkbox"
                                                                checked={isSelected}
                                                                disabled={isAwaitingEventCharge(item)}
                                                                onChange={() => !isAwaitingEventCharge(item) && handleToggleSelectCharge(item.id)}
                                                                className={`w-4 h-4 rounded text-violet-600 focus:ring-violet-500 border-slate-300 ${
                                                                    isAwaitingEventCharge(item) ? 'opacity-30 cursor-not-allowed bg-slate-100' : 'cursor-pointer'
                                                                }`}
                                                                title={
                                                                    isAwaitingEventCharge(item)
                                                                        ? "Aguardando liberação dos recebíveis da obra."
                                                                        : "Selecionar para quitar"
                                                                }
                                                            />
                                                        ) : item.status === 'paid' ? (
                                                            <span className="text-emerald-500 text-sm" title="Fatura já quitada">
                                                                <i className="fas fa-check-circle"></i>
                                                            </span>
                                                        ) : (
                                                            <span className="text-slate-300 text-xs">
                                                                <i className="fas fa-minus"></i>
                                                            </span>
                                                        )}
                                                    </td>

                                                    {/* 2. FATURA / SERVIÇO */}
                                                    <td className="py-4 px-6">
                                                        <div className="font-black text-slate-800">#{item.invoice_number}</div>
                                                        <div className="text-[11px] text-slate-500 font-medium line-clamp-1">{item.description}</div>
                                                        <span className="inline-block text-[9px] font-extrabold uppercase px-2 py-0.5 mt-1 rounded bg-slate-100 text-slate-600">
                                                            {item.service_type_label || item.service_type}
                                                        </span>
                                                    </td>

                                                    {/* 3. OBRA MUSICAL */}
                                                    <td className="py-4 px-6">
                                                        <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
                                                            <i className="fas fa-music text-indigo-500 text-xs"></i>
                                                            <span>{item.music_title}</span>
                                                        </div>
                                                        {item.music_id && (
                                                            <span className="text-[10px] text-slate-400 block mt-0.5">
                                                                ID Obra #{item.music_id}
                                                            </span>
                                                        )}
                                                    </td>

                                                    {/* 4. SEU VALOR INDIVIDUAL */}
                                                    <td className="py-4 px-6">
                                                        {item.is_overdue ? (
                                                            <div>
                                                                <div className="font-mono font-black text-rose-600 text-sm flex items-center gap-1.5">
                                                                    <span>{formatMoney(item.total_amount_corrected ?? item.my_amount)}</span>
                                                                    <span 
                                                                        className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200"
                                                                        title={`Principal: ${formatMoney(item.my_amount)} | Multa: ${formatMoney(item.late_fee_amount)} | Juros: ${formatMoney(item.daily_interest_amount)}`}
                                                                    >
                                                                        + Mora
                                                                    </span>
                                                                </div>
                                                                <span className="text-[10px] text-slate-400 block line-through">
                                                                    Principal: {formatMoney(item.my_amount)}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <div>
                                                                <div className="font-mono font-black text-slate-900 text-sm">
                                                                    {formatMoney(item.my_amount)}
                                                                </div>
                                                                <span className="text-[10px] text-slate-400 block">
                                                                    Total fatura: {formatMoney(item.total_invoice_amount)}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </td>

                                                    {/* 5. EMISSÃO */}
                                                    <td className="py-4 px-6">
                                                        <div className="text-[11px] text-slate-700 font-bold whitespace-nowrap">
                                                            {item.created_at}
                                                        </div>
                                                    </td>

                                                    {/* 6. CONDIÇÃO DE EFETIVAÇÃO */}
                                                    <td className="py-4 px-6">
                                                        {item.is_overdue ? (
                                                            <div>
                                                                <div className="flex items-center gap-1.5 text-xs font-black text-rose-700">
                                                                    <i className="fas fa-exclamation-triangle text-rose-500 text-xs"></i>
                                                                    <span>Vencida há {item.days_overdue} {item.days_overdue === 1 ? 'dia' : 'dias'}</span>
                                                                </div>
                                                                <span className="text-[10px] text-slate-500 block mt-0.5">
                                                                    Venceu em {item.due_date_formatted}
                                                                </span>
                                                            </div>
                                                        ) : item.billing_moment === 'already_paid' ? (
                                                            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                                                                <i className="fas fa-check-double text-xs"></i> Já Quitada (Ajuste)
                                                            </span>
                                                        ) : item.billing_moment === 'future_date' || item.trigger_event === 'DATA_FUTURA' ? (
                                                            <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700">
                                                                <i className="fas fa-calendar-alt text-blue-500 text-xs"></i>
                                                                <span>{item.trigger_event_label || 'Data Futura'}</span>
                                                            </div>
                                                        ) : (item.billing_moment === 'event_conditioned' || item.trigger_event === 'LICENCIAMENTO_DA_OBRA') ? (
                                                            <div>
                                                                <span className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
                                                                    <i className="fas fa-clock text-amber-500 text-xs"></i> Saldo de Licenciamento
                                                                </span>
                                                                <span className="text-[10px] text-slate-500 block mt-0.5">
                                                                    {item.trigger_event_label || 'Licenciamento da obra'}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs font-bold text-indigo-700 flex items-center gap-1.5">
                                                                <i className="fas fa-bolt text-xs"></i> Imediata (Débito em conta)
                                                            </span>
                                                        )}
                                                    </td>

                                                    {/* 7. STATUS */}
                                                    <td className="py-4 px-6">
                                                        {item.status === 'paid' ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                                <i className="fas fa-check-double"></i> Quitada
                                                            </span>
                                                        ) : isEffective ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                <i className="fas fa-file-invoice"></i> Débito Lançado
                                                            </span>
                                                        ) : (item.billing_moment === 'future_date' || item.trigger_event === 'DATA_FUTURA') ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                                                                <i className="fas fa-hourglass-start"></i> Pendente
                                                            </span>
                                                        ) : isFuture ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                                                                <i className="fas fa-clock"></i> Aguardando Evento
                                                            </span>
                                                        ) : item.status === 'canceled' ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                                                                <i className="fas fa-times-circle"></i> Cancelada
                                                            </span>
                                                        ) : item.status === 'refunded' ? (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                                                                <i className="fas fa-undo"></i> Estornada
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                                                                {item.status_label || item.status}
                                                            </span>
                                                        )}
                                                    </td>

                                                    {/* 8. AÇÕES */}
                                                    <td className="py-4 px-6 text-right whitespace-nowrap min-w-[170px] w-44">
                                                        <div className="flex items-center justify-end gap-2">
                                                            {isPayable && (
                                                                isAwaitingEventCharge(item) ? (
                                                                    <button
                                                                        type="button"
                                                                        disabled
                                                                        className="px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed opacity-60 flex items-center gap-1.5 shadow-none"
                                                                        title="Aguardando liberação dos recebíveis da obra."
                                                                    >
                                                                        <i className="fas fa-clock text-[10px] text-slate-400"></i>
                                                                        <span>Quitar</span>
                                                                    </button>
                                                                ) : (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleOpenCheckoutForSingle(item)}
                                                                        className="px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
                                                                        title="Pague agora com saldo em conta, PIX ou Cartão de Crédito para antecipar a liquidação."
                                                                    >
                                                                        <i className="fas fa-credit-card text-[10px]"></i>
                                                                        <span>Quitar</span>
                                                                    </button>
                                                                )
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedChargeDetail(item)}
                                                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                                                            >
                                                                Detalhes
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* MODAL DETALHE COBRANÇA */}
                    {selectedChargeDetail && typeof document !== 'undefined' && createPortal(
                        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-300">
                            <div className="bg-white rounded-[32px] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 my-6 relative">
                                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                                    <div>
                                        <h4 className="text-base font-black text-slate-800">
                                            Fatura #{selectedChargeDetail.invoice_number}
                                        </h4>
                                        <p className="text-xs text-slate-500">{selectedChargeDetail.description}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedChargeDetail(null)}
                                        className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 cursor-pointer"
                                    >
                                        <i className="fas fa-times text-lg"></i>
                                    </button>
                                </div>

                                <div className="space-y-4 my-6 text-xs">
                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-slate-500 font-bold">Seu valor individual:</span>
                                            <span className="font-mono font-black text-slate-900 text-sm">
                                                {formatMoney(selectedChargeDetail.my_amount)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500 font-bold">Valor total do serviço:</span>
                                            <span className="font-mono font-bold text-slate-700">
                                                {formatMoney(selectedChargeDetail.total_invoice_amount)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500 font-bold">Obra musical:</span>
                                            <span className="font-bold text-slate-800">{selectedChargeDetail.music_title}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-slate-500 font-bold">Condição de efetivação:</span>
                                            <span className="font-bold text-amber-700">{selectedChargeDetail.trigger_event_label}</span>
                                        </div>
                                    </div>

                                    <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4 text-indigo-900 leading-relaxed text-[11px]">
                                        <strong className="block mb-1 text-indigo-950 font-black">Regra de Rateio Musical:</strong>
                                        O custo de produção é dividido igualmente entre os compositores da obra. O autor que solicitou o lançamento é excluído da cobrança e não paga nada.
                                        {isAwaitingEventCharge(selectedChargeDetail) ? (
                                            <div className="mt-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-300/60 text-amber-900">
                                                <span className="font-black flex items-center gap-1.5 text-amber-900">
                                                    <i className="fas fa-clock text-amber-600"></i>
                                                    Status: Aguardando Evento (Licenciamento da Obra)
                                                </span>
                                                <p className="mt-1 text-[11px] text-amber-800 leading-normal">
                                                    Esta modalidade de fatura espera o saldo do respectivo licenciamento ficar disponível na conta do compositor para liquidar a cobrança automaticamente. O pagamento manual permanece desabilitado.
                                                </p>
                                            </div>
                                        ) : ['pending'].includes(selectedChargeDetail.status) ? (
                                            <span className="block mt-2 font-bold text-amber-800">
                                                Status: Cobrança futura (Aguardando data de vencimento). Nenhum débito foi realizado em sua conta.
                                            </span>
                                        ) : selectedChargeDetail.status === 'effective' ? (
                                            <span className="block mt-2 font-bold text-indigo-800">
                                                Status: Débito lançado no livro-caixa{selectedChargeDetail.wallet_transaction_id ? ` (Lançamento #${selectedChargeDetail.wallet_transaction_id})` : ''}.
                                            </span>
                                        ) : selectedChargeDetail.status === 'paid' ? (
                                            <span className="block mt-2 font-bold text-emerald-800">
                                                Status: Fatura quitada (Ajuste contábil regularizado).
                                            </span>
                                        ) : (
                                            <span className="block mt-2 font-bold text-rose-800">
                                                Status: {selectedChargeDetail.status_label || selectedChargeDetail.status}.
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                                    {isPayableCharge(selectedChargeDetail) ? (
                                        isAwaitingEventCharge(selectedChargeDetail) ? (
                                            <button
                                                type="button"
                                                disabled
                                                className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-400 border border-slate-200/80 font-black text-xs uppercase tracking-wider flex items-center gap-2 cursor-not-allowed opacity-60 shadow-none"
                                                title="Aguardando liberação dos recebíveis da obra."
                                            >
                                                <i className="fas fa-clock text-xs text-slate-400"></i>
                                                <span>Quitar Fatura Agora</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const charge = selectedChargeDetail;
                                                    setSelectedChargeDetail(null);
                                                    handleOpenCheckoutForSingle(charge);
                                                }}
                                                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-sm hover:shadow"
                                                title="Pague agora com saldo em conta, PIX ou Cartão de Crédito para antecipar a liquidação."
                                            >
                                                <i className="fas fa-credit-card text-xs"></i>
                                                <span>Quitar Fatura Agora</span>
                                            </button>
                                        )
                                    ) : (
                                        <div></div>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedChargeDetail(null)}
                                        className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase cursor-pointer"
                                    >
                                        Fechar
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}

                    {/* MODAL DE CHECKOUT UNIFICADO PARA QUITAÇÃO DE FATURAS */}
                    {isCheckoutModalOpen && typeof document !== 'undefined' && createPortal(
                        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md overflow-y-auto animate-in fade-in duration-300">
                            <div className="bg-white rounded-[32px] sm:rounded-[36px] max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden my-6 relative flex flex-col max-h-[92vh]">
                                {/* Header do Modal */}
                                <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 sticky top-0 z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold shrink-0">
                                            <i className="fas fa-receipt text-lg"></i>
                                        </div>
                                        <div>
                                            <h3 className="text-sm sm:text-base font-black text-slate-900 uppercase tracking-wide">
                                                {selectedChargesList.length === 1 
                                                    ? `Quitar Fatura #${selectedChargesList[0]?.invoice_number}`
                                                    : `Quitar ${selectedChargesList.length} Faturas Selecionadas`}
                                            </h3>
                                            <p className="text-[11px] text-slate-500 font-medium">
                                                {checkoutPaymentView === 'pix'
                                                    ? 'Pagamento via PIX com aprovação instantânea'
                                                    : checkoutPaymentView === 'card'
                                                    ? 'Pagamento via Cartão de Crédito'
                                                    : 'Liquidação com saldo em conta, PIX ou Cartão de Crédito'}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={closeCheckoutModal}
                                        className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                                        title="Fechar checkout"
                                    >
                                        <i className="fas fa-times text-sm"></i>
                                    </button>
                                </div>

                                {/* Conteúdo rolável */}
                                <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
                                    {/* Resumo detalhado dos débitos selecionados */}
                                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
                                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                                            Faturas incluídas nesta quitação:
                                        </div>
                                        <div className="divide-y divide-slate-200/60 max-h-48 overflow-y-auto pr-1 space-y-2">
                                            {selectedChargesList.map((c) => (
                                                <div key={c.id} className="pt-2 first:pt-0 space-y-1">
                                                    <div className="flex items-center justify-between text-xs">
                                                        <div className="pr-2 flex items-center gap-1.5 flex-wrap">
                                                            <span className="font-extrabold text-slate-800">#{c.invoice_number}</span>
                                                            <span className="text-slate-500 text-[11px] line-clamp-1">{c.music_title || c.description}</span>
                                                            {c.is_overdue ? (
                                                                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1">
                                                                    <i className="fas fa-exclamation-triangle text-[8px]"></i>
                                                                    Vencida há {c.days_overdue} {c.days_overdue === 1 ? 'dia' : 'dias'}
                                                                </span>
                                                            ) : c.due_date_formatted ? (
                                                                <span className="text-[9px] font-bold text-slate-400">
                                                                    Vence em {c.due_date_formatted}
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                        <span className="font-mono font-black text-slate-900 shrink-0">
                                                            {formatMoney(c.is_overdue && c.total_amount_corrected !== undefined ? c.total_amount_corrected : c.my_amount)}
                                                        </span>
                                                    </div>

                                                    {/* Especificação individual de encargos quando a fatura está vencida */}
                                                    {c.is_overdue && (
                                                        <div className="bg-white/90 rounded-xl p-2.5 border border-rose-100/80 text-[11px] space-y-1 font-medium">
                                                            <div className="flex justify-between text-slate-600">
                                                                <span>Valor original (Principal):</span>
                                                                <span className="font-mono font-bold">{formatMoney(c.my_amount)}</span>
                                                            </div>
                                                            <div className="flex justify-between text-amber-700">
                                                                <span>Multa moratória ({c.late_fee_rate}%):</span>
                                                                <span className="font-mono font-bold">+ {formatMoney(c.late_fee_amount)}</span>
                                                            </div>
                                                            <div className="flex justify-between text-rose-700">
                                                                <span>Juros de mora ({c.days_overdue}d a {c.daily_interest_rate}%/dia):</span>
                                                                <span className="font-mono font-bold">+ {formatMoney(c.daily_interest_amount)}</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        {/* Subtotais e Total Geral */}
                                        <div className="pt-2.5 border-t border-slate-200 space-y-1">
                                            {selectedChargesOverdueSummary.hasOverdue && (
                                                <>
                                                    <div className="flex justify-between items-center text-[11px] text-slate-500 font-semibold">
                                                        <span>Subtotal Principal:</span>
                                                        <span className="font-mono font-bold">{formatMoney(selectedChargesOverdueSummary.principal)}</span>
                                                    </div>
                                                    <div className="flex justify-between items-center text-[11px] text-amber-600 font-semibold">
                                                        <span>Total Multa Moratória:</span>
                                                        <span className="font-mono font-bold">+ {formatMoney(selectedChargesOverdueSummary.lateFee)}</span>
                                                    </div>
                                                    <div className="flex justify-between items-center text-[11px] text-rose-600 font-semibold">
                                                        <span>Total Juros de Mora:</span>
                                                        <span className="font-mono font-bold">+ {formatMoney(selectedChargesOverdueSummary.dailyInterest)}</span>
                                                    </div>
                                                </>
                                            )}
                                            <div className="flex justify-between items-baseline pt-1">
                                                <span className="text-xs font-bold text-slate-700">
                                                    {selectedChargesOverdueSummary.hasOverdue ? "Total Corrigido a Pagar:" : "Total a Pagar:"}
                                                </span>
                                                <span className="font-mono font-black text-emerald-600 text-base">{formatMoney(totalSelectedAmount)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Opção 1: Quitar com Saldo Disponível em Conta (Ocultada quando avança para PIX ou Cartão) */}
                                    {checkoutPaymentView === 'options' && (() => {
                                        const saldoVal = Math.max(0, Number(stats?.saldo_disponivel || 0));
                                        const hasEnoughBalance = saldoVal >= totalSelectedAmount && totalSelectedAmount > 0;

                                        return (
                                            <div className="bg-gradient-to-br from-slate-50 to-slate-100/70 rounded-2xl p-4 border border-slate-200/80 space-y-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-sm shrink-0">
                                                            <i className="fas fa-wallet"></i>
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                                                                <span>Saldo Disponível em Conta</span>
                                                                {hasEnoughBalance ? (
                                                                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                                                        Disponível
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                                                        Insuficiente
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                                                                Seu saldo atual: <strong className="font-mono text-emerald-700 font-bold">{formatMoney(saldoVal)}</strong>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {hasEnoughBalance ? (
                                                    <button
                                                        type="button"
                                                        disabled={isBalanceProcessing}
                                                        onClick={handlePayWithBalance}
                                                        className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        <i className="fas fa-check-circle text-xs"></i>
                                                        <span>{isBalanceProcessing ? "Processando Quitação..." : `Liquidar com Saldo em Conta (${formatMoney(totalSelectedAmount)})`}</span>
                                                    </button>
                                                ) : (
                                                    <div className="text-[11px] text-slate-600 bg-white/80 rounded-xl p-2.5 border border-slate-200/60 flex items-center gap-2">
                                                        <i className="fas fa-info-circle text-amber-500 shrink-0 text-xs"></i>
                                                        <span>
                                                            Saldo insuficiente para quitar o total com saldo. Utilize <strong>PIX</strong> ou <strong>Cartão de Crédito</strong> abaixo.
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}

                                    {/* Divisor Visual para Métodos Alternativos (Ocultado quando avança para PIX ou Cartão) */}
                                    {checkoutPaymentView === 'options' && (
                                        <div className="relative flex py-1 items-center">
                                            <div className="flex-grow border-t border-slate-200"></div>
                                            <span className="flex-shrink mx-3 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                                Pagar via PIX ou Cartão de Crédito
                                            </span>
                                            <div className="flex-grow border-t border-slate-200"></div>
                                        </div>
                                    )}

                                    {/* Componente Checkout Padrão da Plataforma */}
                                    <Checkout
                                        total={Math.round(totalSelectedAmount * 100)}
                                        productLabel={selectedChargesList.length > 1 ? "Quitação de Faturas" : "Quitação de Fatura"}
                                        productName={selectedChargesList.length === 1 
                                            ? `Fatura #${selectedChargesList[0]?.invoice_number}` 
                                            : `${selectedChargesList.length} Faturas Selecionadas`}
                                        ctaLabel="Confirmar Pagamento"
                                        releaseLabel="A quitação das faturas e regularização contábil do saldo serão processadas instantaneamente"
                                        paymentData={checkoutPaymentData}
                                        pixLoading={isPixLoading}
                                        paymentProcessing={isCardProcessing}
                                        paymentView={checkoutPaymentView}
                                        setPaymentView={setCheckoutPaymentView}
                                        showLicensingTerms={false}
                                        termsAccepted={true}
                                        user={user}
                                        onPaymentRequest={handlePaymentRequest}
                                    />
                                </div>
                            </div>
                        </div>,
                        document.body
                    )}
                </div>
            ) : activeFinancialTab === 'aquisicoes' && canViewAcquisitions ? (
                /* SEÇÃO DE LICENÇAS ADQUIRIDAS */
                renderAquisicoesTabContent()
            ) : (
                /* GRID PRINCIPAL: FILTROS + TABELAS E LEGENDA (EXTRATO CONTÁBIL) */
                <div className="space-y-6">
                    
                    {/* CARD DE FILTROS EXPANDIDOS */}
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden transition-all w-full max-w-full min-w-0">
                        <div 
                            onClick={() => setIsFiltersCollapsed(!isFiltersCollapsed)}
                            className="bg-slate-50/60 hover:bg-slate-50 px-6 py-4 flex items-center justify-between cursor-pointer select-none border-b border-slate-100 rounded-t-[23px] active:rounded-[22px] active:bg-slate-200/40 transition-all"
                        >
                            <h3 className="font-black text-slate-800 text-sm uppercase tracking-wider flex items-center gap-2">
                                <i className="fas fa-filter text-indigo-500"></i>
                                Filtros de Busca
                            </h3>
                            <i className={`fas fa-chevron-down text-slate-450 transition-transform duration-300 ${isFiltersCollapsed ? '' : 'rotate-180'}`}></i>
                        </div>
                        
                        <div className={`transition-all duration-300 overflow-hidden ${isFiltersCollapsed ? 'max-h-0' : 'max-h-[1000px]'}`}>
                            <div className="p-6">
                                <form onSubmit={applyFilters} className="space-y-4">
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">De:</label>
                                    <input 
                                        type="date" 
                                        name="start_date" 
                                        value={filters.start_date} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Até:</label>
                                    <input 
                                        type="date" 
                                        name="end_date" 
                                        value={filters.end_date} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Categoria:</label>
                                    <select 
                                        name="category" 
                                        value={filters.category} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    >
                                        <option value="all">Todas</option>
                                        <option value="lucky_unlock">Roleta</option>
                                        <option value="license">Licenciamento</option>
                                        <option value="audition">Audição</option>
                                        <option value="credits">Compra de Créditos</option>
                                        <option value="referral_bonus">Bônus de Indicação</option>
                                        <option value="other">Outros</option>
                                    </select>
                                </div>
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Status:</label>
                                        <button 
                                            type="button"
                                            onClick={showStatusHelpModal}
                                            className="text-[10px] font-bold text-indigo-600 hover:text-indigo-750 flex items-center gap-0.5 transition-colors"
                                        >
                                            <i className="far fa-question-circle"></i> Ajuda
                                        </button>
                                    </div>
                                    <select 
                                        name="status" 
                                        value={filters.status} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    >
                                        <option value="all">Todos</option>
                                        <option value="A_COMPENSAR">A Compensar</option>
                                        <option value="EM_PROCESSAMENTO">Em Processamento</option>
                                        <option value="LIBERADO">Liberado</option>
                                        <option value="SAQUE_SOLICITADO">Saque Solicitado</option>
                                        <option value="PAGO">Pago</option>
                                        <option value="CANCELADO">Cancelado</option>
                                        <option value="REEMBOLSADO">Reembolsado</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-1">
                                <div className="sm:col-span-2">
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Música:</label>
                                    <input 
                                        type="text" 
                                        name="music_title" 
                                        placeholder="Nome da música..."
                                        value={filters.music_title} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">ID Licença:</label>
                                    <input 
                                        type="text" 
                                        name="license_id" 
                                        placeholder="Ex: ORDE_..."
                                        value={filters.license_id} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Meio de Pagamento:</label>
                                    <select 
                                        name="payment_method" 
                                        value={filters.payment_method} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    >
                                        <option value="all">Todos</option>
                                        <option value="pix">PIX</option>
                                        <option value="credit_card">Cartão de Crédito</option>
                                        <option value="credits">Créditos</option>
                                        <option value="free">Saldo Cortesia</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-2">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">ID da Transação (Ledger):</label>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <input 
                                        type="text" 
                                        name="transaction_id" 
                                        placeholder="Código UUID da transação..."
                                        value={filters.transaction_id} 
                                        onChange={handleFilterChange}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                    />
                                    <div className="flex gap-2 flex-shrink-0">
                                        <button 
                                            type="button" 
                                            onClick={clearFilters}
                                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold text-xs transition-colors"
                                        >
                                            Limpar
                                        </button>
                                        <button 
                                            type="submit" 
                                            className="bg-indigo-600 hover:bg-indigo-750 text-white px-6 py-2 rounded-xl font-black text-xs uppercase tracking-wider transition-colors shadow-sm"
                                        >
                                            Filtrar
                                        </button>
                                    </div>
                                </div>
                            </div>
                            </form>
                        </div>
                    </div>
                </div>

                {/* LISTAGEM DE LANÇAMENTOS POR DATA */}
                <div className="space-y-6">
                    {Object.keys(dailyGroups).length === 0 ? (
                        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                            <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
                                <i className="fas fa-university"></i>
                            </div>
                            <h3 className="text-lg font-bold text-slate-700">Nenhum lançamento encontrado</h3>
                            <p className="text-slate-500 mt-1 max-w-md mx-auto">Ajuste os filtros ou aguarde novas distribuições para ver o extrato atualizado.</p>
                        </div>
                    ) : (
                        Object.keys(dailyGroups).map(dateStr => {
                            const group = dailyGroups[dateStr];
                            const isCollapsed = collapsedDays[dateStr] || false;
                            return (
                                <div key={dateStr} className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden transition-all w-full max-w-full min-w-0">
                                    
                                    {/* Cabeçalho do Grupo Diário */}
                                    <div 
                                        onClick={() => toggleDayCollapse(dateStr)}
                                        style={{ backgroundColor: '#fff' }}
                                        className="hover:bg-slate-50 px-6 py-4 flex items-center justify-between cursor-pointer select-none border-b border-slate-100 rounded-t-[31px] active:rounded-[30px] active:bg-slate-200/40 transition-all"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="bg-indigo-50 text-indigo-600 w-10 h-10 rounded-xl flex items-center justify-center">
                                                <i className="far fa-calendar-alt text-lg"></i>
                                            </div>
                                            <span className="font-black text-slate-800 text-xl">{dateStr}</span>
                                            <span className="bg-indigo-50 text-indigo-700 text-[11px] px-3 py-1 rounded-full font-bold ml-1">
                                                {group.items.length} {group.items.length === 1 ? 'lançamento' : 'lançamentos'}
                                            </span>
                                        </div>
                                        
                                        <div className="flex items-center gap-3 hidden xl:flex">
                                            <div className="flex items-center gap-2 bg-emerald-50/50 border border-emerald-100 rounded-xl px-3 py-1.5">
                                                <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                                    <i className="fas fa-arrow-up text-[10px]"></i>
                                                </div>
                                                <div className="text-left">
                                                    <span className="block text-[9px] font-bold text-slate-500">Entradas</span>
                                                    <span className="block text-[11px] font-black text-emerald-600">{group.entradas > 0 ? '+' : ''}{formatMoney(group.entradas)}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 bg-rose-50/50 border border-rose-100 rounded-xl px-3 py-1.5">
                                                <div className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                                                    <i className="fas fa-arrow-down text-[10px]"></i>
                                                </div>
                                                <div className="text-left">
                                                    <span className="block text-[9px] font-bold text-slate-500">Saídas</span>
                                                    <span className="block text-[11px] font-black text-rose-600">{Math.abs(Number(group.saidas || 0)) === 0 ? formatMoney(0) : `-${formatMoney(group.saidas)}`}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 bg-blue-50/50 border border-blue-100 rounded-xl px-3 py-1.5">
                                                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                                                    <i className="fas fa-chart-line text-[10px]"></i>
                                                </div>
                                                <div className="text-left">
                                                    <span className="block text-[9px] font-bold text-slate-500">Variação do dia</span>
                                                    <span className={`block text-[11px] font-black ${group.variacao >= 0 ? 'text-blue-600' : 'text-slate-800'}`}>{group.variacao > 0 ? '+' : ''}{formatMoney(group.variacao)}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-1.5 ml-2">
                                                <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                                    <i className="fas fa-receipt text-[10px]"></i>
                                                </div>
                                                <div className="text-left">
                                                    <span className="block text-[9px] font-bold text-slate-500">Saldo do dia</span>
                                                    <span className="block text-[11px] font-black text-emerald-600">{formatMoney(group.saldo_do_dia)}</span>
                                                </div>
                                            </div>
                                            <i className={`fas fa-chevron-down text-slate-800 transition-transform duration-300 ml-4 text-lg ${isCollapsed ? '' : 'rotate-180'}`}></i>
                                        </div>
                                    </div>

                                    {/* Tabela de Lançamentos do Dia */}
                                    <div className={`transition-all duration-300 overflow-auto ${isCollapsed ? 'max-h-0' : 'max-h-[650px]'}`}>
                                        <table className="w-full text-left text-sm border-collapse min-w-[700px]">
                                            <thead className="sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                                                <tr style={{ backgroundColor: '#F9F9FD' }} className="text-slate-400 font-bold uppercase text-[9px] tracking-wider border-b border-slate-100">
                                                    <th className="px-6 py-3 whitespace-nowrap">Hora</th>
                                                    <th className="px-6 py-3">Descrição</th>
                                                    <th className="px-6 py-3">Detalhes</th>
                                                    <th className="px-6 py-3 text-center whitespace-nowrap">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <span>Status</span>
                                                            <button 
                                                                type="button" 
                                                                onClick={showStatusHelpModal}
                                                                className="text-slate-400 hover:text-indigo-650 transition-colors"
                                                                title="Entenda os status"
                                                            >
                                                                <i className="far fa-question-circle text-[10px]"></i>
                                                            </button>
                                                        </div>
                                                    </th>
                                                    <th className="px-6 py-3 whitespace-nowrap">Licenciamento</th>
                                                    <th className="px-6 py-3 text-right whitespace-nowrap">Valor Líquido</th>
                                                    <th className="px-6 py-3"></th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                                                {group.items.map(item => {
                                                    const isExpanded = expandedRows[item.id] || false;
                                                    const config = STATUS_CONFIG[item.status] || { label: item.status, color: 'bg-slate-50 text-slate-600' };
                                                    const isCredit = item.type === 'credit';
                                                    return (
                                                        <React.Fragment key={item.id}>
                                                            <tr 
                                                                onClick={() => toggleRowExpand(item.id)}
                                                                className="hover:bg-slate-50/30 transition-colors cursor-pointer select-none group"
                                                            >
                                                                <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                                                                    {item.hora}
                                                                </td>
                                                                <td className="px-6 py-4">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${item.is_invoice_charge ? 'bg-rose-50 text-rose-600' : (item.is_partner_compensation ? 'bg-violet-50 text-violet-600' : (item.description === 'Compra de Créditos' ? 'bg-indigo-50 text-indigo-500' : (item.description.includes('Bônus de Indicação') ? 'bg-amber-50 text-amber-500' : (item.description.includes('Comissão') ? (item.is_audition ? 'bg-cyan-50 text-cyan-600' : 'bg-blue-50 text-blue-500') : (item.type === 'credit' ? 'bg-purple-50 text-purple-500' : 'bg-rose-50 text-rose-500')))))}`}>
                                                                            <i className={`fas text-xs ${item.is_invoice_charge ? 'fa-file-invoice-dollar' : (item.is_partner_compensation ? 'fa-user-clock' : (item.description === 'Compra de Créditos' ? 'fa-credit-card' : (item.description.includes('Bônus de Indicação') ? 'fa-handshake' : (item.description.includes('Comissão') ? (item.is_audition ? 'fa-hand-holding-dollar' : 'fa-sack-dollar') : (item.type === 'credit' ? 'fa-music' : 'fa-hand-holding-usd')))))}`}></i>
                                                                        </div>
                                                                        <div className="min-w-0 max-w-[280px]">
                                                                            <div className="font-bold text-slate-800 group-hover:text-indigo-650 transition-colors whitespace-normal break-words">{item.description}</div>
                                                                            {item.is_partner_compensation ? (
                                                                                <div className="flex items-center gap-1.5 mt-1">
                                                                                    {item.partner_photo ? (
                                                                                        <img src={item.partner_photo} alt={item.partner_name} className="w-4 h-4 rounded-full object-cover border border-slate-200 shrink-0" />
                                                                                    ) : (
                                                                                        <div className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[8px] font-bold shrink-0">
                                                                                            {(item.partner_artistic_name || item.partner_name || 'P').charAt(0).toUpperCase()}
                                                                                        </div>
                                                                                    )}
                                                                                    <span className="text-[10px] text-slate-500 font-medium truncate">
                                                                                        {item.partner_artistic_name || item.partner_name}
                                                                                    </span>
                                                                                </div>
                                                                            ) : item.is_invoice_charge && (item.creator_artistic_name || item.creator_name) ? (
                                                                                <div className="flex items-center gap-1.5 mt-1">
                                                                                    {item.creator_photo ? (
                                                                                        <img src={item.creator_photo} alt={item.creator_artistic_name || item.creator_name} className="w-4 h-4 rounded-full object-cover border border-slate-200 shrink-0" />
                                                                                    ) : (
                                                                                        <div className="w-4 h-4 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center text-[8px] font-bold shrink-0">
                                                                                            {(item.creator_artistic_name || item.creator_name || 'B').charAt(0).toUpperCase()}
                                                                                        </div>
                                                                                    )}
                                                                                    <span className="text-[10px] text-slate-500 font-medium truncate">
                                                                                        {item.creator_artistic_name || item.creator_name}
                                                                                    </span>
                                                                                </div>
                                                                            ) : (
                                                                                item.type === 'credit' && (
                                                                                    <span className="text-[10px] text-slate-400 block font-medium mt-0.5 truncate">{item.buyer_name}</span>
                                                                                )
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 text-xs">
                                                                    {item.is_invoice_charge ? (
                                                                        <>
                                                                            <div className="text-slate-700 font-semibold whitespace-normal max-w-[200px] break-words">
                                                                                {item.music_title || item.service_type_label || 'Produção Musical'}
                                                                            </div>
                                                                            <span 
                                                                                className="text-[10px] mt-0.5 inline-block max-w-[200px] truncate" 
                                                                                style={{
                                                                                    border: '1px solid #fee2e2',
                                                                                    padding: '5px 11px',
                                                                                    borderRadius: '20px',
                                                                                    background: '#fff1f2',
                                                                                    color: '#e11d48'
                                                                                }}
                                                                                title={`Fatura: #${item.invoice_number || item.charge_id || item.id}`}
                                                                            >
                                                                                <strong>Fatura:</strong> #{item.invoice_number || item.charge_id || item.id}
                                                                            </span>
                                                                        </>
                                                                    ) : item.type === 'debit' ? (
                                                                        <>
                                                                            <div className="text-slate-700 font-semibold">
                                                                                {item.bank_name === 'PIX' ? 'Saque via PIX' : (item.is_credit_purchase ? 'Compra de Créditos' : 'Transferência Bancária')}
                                                                            </div>
                                                                            <span className="text-[10px] font-bold text-slate-400 bg-slate-50 border border-slate-150 px-1.5 py-0.2 rounded mt-0.5 inline-block">
                                                                                {item.is_credit_purchase ? 'Recarga via Saldo' : `Banco: ${item.bank_name || 'Transferência'}`}
                                                                            </span>
                                                                        </>
                                                                    ) : item.is_partner_compensation ? (
                                                                        <>
                                                                            <div className="text-slate-700 font-semibold whitespace-normal max-w-[200px] break-words">{item.music_title || 'Produção Musical'}</div>
                                                                            <span 
                                                                                className="text-[10px] mt-0.5 inline-block max-w-[200px] truncate" 
                                                                                style={{
                                                                                    border: '1px solid #edf1ff',
                                                                                    padding: '5px 11px',
                                                                                    borderRadius: '20px',
                                                                                    background: '#fafbff',
                                                                                    color: '#968bf2'
                                                                                }}
                                                                                title={`Cobrança do Parceiro: #${item.partner_charge_id}`}
                                                                            >
                                                                                <strong>Cota:</strong> #{item.partner_charge_id || item.id}
                                                                            </span>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <div className="text-slate-700 font-semibold whitespace-normal max-w-[200px] break-words">{item.music_title}</div>
                                                                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                                                                <span 
                                                                                    className="text-[10px] inline-block max-w-[200px] truncate" 
                                                                                    style={{
                                                                                        border: '1px solid #edf1ff',
                                                                                        padding: '4px 10px',
                                                                                        borderRadius: '20px',
                                                                                        background: '#fafbff',
                                                                                        color: '#968bf2'
                                                                                    }}
                                                                                    title={`Licenciamento: ${item.license_id}`}
                                                                                >
                                                                                    <strong>ID:</strong> {item.license_id && item.license_id !== '—' ? `#${item.license_id}` : '—'}
                                                                                </span>
                                                                                {item.is_publisher_settled && (
                                                                                    <span
                                                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-2xs"
                                                                                        title={item.publisher_settled_at ? `Quitado pela editora em ${item.publisher_settled_at}` : 'Licenciamento quitado pela editora'}
                                                                                    >
                                                                                        <i className="fas fa-check-circle text-emerald-500"></i>
                                                                                        Quitado
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        </>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 text-center whitespace-nowrap">
                                                                    <span style={{ padding: '5px 12px' }} className={`inline-block border rounded-full text-[10px] font-black uppercase tracking-wider ${config.color}`}>
                                                                        {config.label}
                                                                    </span>
                                                                </td>
                                                                 <td className="px-6 py-4 text-xs whitespace-nowrap">
                                                                    {item.is_partner_compensation ? (
                                                                        item.status === 'LIBERADO' ? (
                                                                            <span className="text-emerald-600 font-bold flex items-center gap-1">
                                                                                <i className="fas fa-check-circle text-xs"></i> Quitado e liberado
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-amber-600 font-bold flex items-center gap-1">
                                                                                <i className="fas fa-hourglass-half text-xs"></i> Aguardando quitação
                                                                            </span>
                                                                        )
                                                                    ) : item.status === 'COMPENSADA' ? (
                                                                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                                                                            <i className="fas fa-check-circle text-xs"></i> Compensada via Licenciamento
                                                                        </span>
                                                                    ) : item.status === 'LIBERADO' ? (
                                                                        <span className="text-emerald-600 font-bold">Disponível para saque</span>
                                                                    ) : item.status === 'A_COMPENSAR' ? (
                                                                        <span className="text-slate-500 font-bold flex items-center gap-1">
                                                                            <i className="fas fa-clock-rotate-left text-xs text-slate-400"></i> A compensar em receitas
                                                                        </span>
                                                                    ) : (
                                                                        item.status === 'EM_PROCESSAMENTO' && item.release_date_iso ? (
                                                                            <ReleaseCountdown releaseDateIso={item.release_date_iso} />
                                                                        ) : (
                                                                            <span className="text-slate-400 font-bold">
                                                                                {item.release_date}
                                                                            </span>
                                                                        )
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 text-right whitespace-nowrap">
                                                                    {isCredit ? (
                                                                        <div>
                                                                            {item.status === 'EM_PROCESSAMENTO' ? (
                                                                                <span className="text-sm font-bold text-amber-600 inline-flex items-center gap-1.5" title="Crédito em carência (prazo legal de arrependimento)">
                                                                                    <i className="far fa-clock text-[11px] text-amber-500"></i>
                                                                                    +{formatMoney(item.amount)}
                                                                                </span>
                                                                            ) : (
                                                                                <span className="text-sm font-black text-emerald-600">
                                                                                    +{formatMoney(item.amount)}
                                                                                </span>
                                                                            )}
                                                                            {item.has_publisher_split && (
                                                                                <div className="mt-1 flex flex-col items-end gap-0.5 text-[10px] leading-tight">
                                                                                    <span className="font-bold text-emerald-700 bg-emerald-50/80 px-1.5 py-0.5 rounded border border-emerald-100">
                                                                                        Compositor ({item.composer_share}%): {formatMoney(item.composer_amount_after_publisher)}
                                                                                    </span>
                                                                                    <span className="font-bold text-indigo-700 bg-indigo-50/80 px-1.5 py-0.5 rounded border border-indigo-100" title={`Editora: ${item.publisher_name}`}>
                                                                                        Editora ({item.publisher_share}%): {formatMoney(item.publisher_amount)}
                                                                                    </span>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    ) : (
                                                                        item.status === 'A_COMPENSAR' ? (
                                                                            <span className="text-sm font-bold text-slate-500 inline-flex items-center gap-1.5" title="Previsão de dedução contra receitas futuras">
                                                                                <i className="fas fa-clock-rotate-left text-[10px] text-slate-400"></i>
                                                                                -{formatMoney(item.amount)}
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-sm font-black text-rose-600">
                                                                                -{formatMoney(item.amount)}
                                                                            </span>
                                                                        )
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 text-center">
                                                                    <i className={`fas fa-chevron-right text-slate-350 transition-transform duration-200 ${isExpanded ? 'rotate-90 text-indigo-500' : 'group-hover:translate-x-0.5'}`}></i>
                                                                </td>
                                                            </tr>

                                                            {/* DETALHAMENTO EXPANSÍVEL (ACCORDION) */}
                                                            {isExpanded && (
                                                                <tr style={{ backgroundColor: '#f0f0f8' }}>
                                                                    <td colSpan="7" className="px-6 py-4 border-b border-slate-100">
                                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-2xl border border-slate-100 shadow-inner animate-in fade-in slide-in-from-top-2 duration-200">
                                                                            
                                                                            {item.is_invoice_charge ? (
                                                                                // Coluna 1: Dados da Cobrança / Fatura
                                                                                <div>
                                                                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-1 border-b border-slate-50 flex items-center gap-1.5">
                                                                                        <i className="fas fa-file-invoice-dollar text-rose-500"></i>
                                                                                        Dados da Cobrança
                                                                                    </h5>
                                                                                    <div className="space-y-3">
                                                                                        {(item.creator_name || item.creator_artistic_name) && (
                                                                                            <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                                                                                                {item.creator_photo ? (
                                                                                                    <img src={item.creator_photo} alt={item.creator_artistic_name || item.creator_name} className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm" />
                                                                                                ) : (
                                                                                                    <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-sm shadow-sm">
                                                                                                        {(item.creator_artistic_name || item.creator_name || 'B').charAt(0).toUpperCase()}
                                                                                                    </div>
                                                                                                )}
                                                                                                <div className="min-w-0">
                                                                                                    <div className="text-xs font-bold text-slate-800 truncate">{item.creator_artistic_name || item.creator_name}</div>
                                                                                                    <span className="text-[10px] text-slate-400 font-medium">Beneficiário da Produção</span>
                                                                                                </div>
                                                                                            </div>
                                                                                        )}
                                                                                        <div className="space-y-2 text-xs font-semibold text-slate-700">
                                                                                            <div className="flex justify-between">
                                                                                                <span className="text-slate-450">Fatura:</span>
                                                                                                <span className="font-mono font-bold text-slate-900">#{item.invoice_number || item.invoice_id}</span>
                                                                                            </div>
                                                                                            {item.music_title && (
                                                                                                <div className="flex justify-between">
                                                                                                    <span className="text-slate-450">Obra / Música:</span>
                                                                                                    <span className="font-bold text-slate-900">{item.music_title}</span>
                                                                                                </div>
                                                                                            )}
                                                                                            {item.service_type_label && (
                                                                                                <div className="flex justify-between">
                                                                                                    <span className="text-slate-450">Serviço:</span>
                                                                                                    <span className="text-slate-800">{item.service_type_label}</span>
                                                                                                </div>
                                                                                            )}
                                                                                            <div className="flex justify-between">
                                                                                                <span className="text-slate-450">Valor do Débito:</span>
                                                                                                <span className="font-bold text-rose-600">-{formatMoney(item.amount)}</span>
                                                                                            </div>
                                                                                            <div className="flex justify-between">
                                                                                                <span className="text-slate-450">Forma de Liquidação:</span>
                                                                                                <span className="text-slate-800">
                                                                                                    {item.status === 'COMPENSADA' ? 'Compensada com receitas de licenciamento' : (item.status === 'A_COMPENSAR' ? 'Débito a compensar com receitas futuras' : 'Saldo em conta')}
                                                                                                </span>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            ) : item.type === 'debit' ? (
                                                                                // Coluna 1: Dados do Saque
                                                                                <div>
                                                                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-1 border-b border-slate-50 flex items-center gap-1.5">
                                                                                        <i className={`fas ${item.is_credit_purchase ? 'fa-credit-card text-indigo-500' : 'fa-hand-holding-usd text-indigo-500'}`}></i>
                                                                                        {item.is_credit_purchase ? 'Dados da Recarga de Créditos' : 'Dados do Saque'}
                                                                                    </h5>
                                                                                    <div className="space-y-2 text-xs font-semibold text-slate-700">
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">{item.is_credit_purchase ? 'Valor Pago:' : 'Valor Solicitado:'}</span>
                                                                                            <span className="font-bold text-slate-900">{formatMoney(item.amount)}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">{item.is_credit_purchase ? 'Forma de Pagamento:' : 'Banco / Forma de Recebimento:'}</span>
                                                                                            <span>{item.bank_name || 'Transferência'}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">{item.is_credit_purchase ? 'Créditos Adquiridos:' : 'Conta / Chave PIX:'}</span>
                                                                                            <span className="font-mono text-slate-800">{item.bank_account || 'Conta Cadastrada'}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">{item.is_credit_purchase ? 'Titular:' : 'Favorecido:'}</span>
                                                                                            <span>{user.name}</span>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            ) : item.is_partner_compensation ? (
                                                                                // Coluna 1: Dados da Compensação de Parceiro
                                                                                <div>
                                                                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-1 border-b border-slate-50 flex items-center gap-1.5">
                                                                                        <i className="fas fa-handshake-angle text-indigo-500"></i>
                                                                                        Compensação de Produção Musical
                                                                                    </h5>
                                                                                    <div className="space-y-3">
                                                                                        <div className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                                                                                            {item.partner_photo ? (
                                                                                                <img src={item.partner_photo} alt={item.partner_name} className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm" />
                                                                                            ) : (
                                                                                                <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm shadow-sm">
                                                                                                    {(item.partner_artistic_name || item.partner_name || 'P').charAt(0).toUpperCase()}
                                                                                                </div>
                                                                                            )}
                                                                                            <div className="min-w-0">
                                                                                                <div className="text-xs font-bold text-slate-800 truncate">{item.partner_artistic_name || item.partner_name}</div>
                                                                                                <span className="text-[10px] text-slate-400 font-medium">Parceiro Responsável pela Cota</span>
                                                                                            </div>
                                                                                        </div>
                                                                                        <div className="space-y-2 text-xs font-semibold text-slate-700">
                                                                                            <div className="flex justify-between">
                                                                                                <span className="text-slate-450">Música / Obra:</span>
                                                                                                <span className="font-bold text-slate-900">{item.music_title || 'Produção Musical'}</span>
                                                                                            </div>
                                                                                            <div className="flex justify-between">
                                                                                                <span className="text-slate-450">Valor da Cota:</span>
                                                                                                <span className="font-bold text-emerald-600">{formatMoney(item.amount)}</span>
                                                                                            </div>
                                                                                            <div className="flex justify-between">
                                                                                                <span className="text-slate-450">Cobrança Vinculada:</span>
                                                                                                <span className="text-slate-800 font-mono">#{item.partner_charge_id}</span>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            ) : (
                                                                                // Coluna 1: Licenciamento
                                                                                <div>
                                                                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-1 border-b border-slate-50 flex items-center gap-1.5">
                                                                                        <i className="fas fa-folder-open text-indigo-500"></i>
                                                                                        Dados da Licença
                                                                                    </h5>
                                                                                    <div className="space-y-2 text-xs font-semibold text-slate-700">
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">ID do Licenciamento:</span>
                                                                                            <span className="text-slate-800">#{item.license_id}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">{item.is_audition ? 'Música(s) Licenciada(s) para Audição:' : 'Música Licenciada:'}</span>
                                                                                            <span className="font-bold text-slate-900">{item.music_title}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Comprador:</span>
                                                                                            <span>{item.buyer_name}</span>
                                                                                        </div>
                                                                                        {item.has_publisher_split && (
                                                                                            <div className="mt-3 pt-3 border-t border-slate-100 bg-slate-50/80 p-3 rounded-xl space-y-1.5">
                                                                                                <div className="flex items-center justify-between">
                                                                                                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 flex items-center gap-1">
                                                                                                        <i className="fas fa-building"></i> Editora: {item.publisher_name}
                                                                                                    </span>
                                                                                                    {item.is_publisher_settled ? (
                                                                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-300">
                                                                                                            <i className="fas fa-check-circle"></i> Licenciamento Quitado
                                                                                                        </span>
                                                                                                    ) : item.status === 'EM_PROCESSAMENTO' ? (
                                                                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                                                                                                            <i className="far fa-clock"></i> Aguardando Liberação
                                                                                                        </span>
                                                                                                    ) : (
                                                                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                                                                                                            Em Aberto na Editora
                                                                                                        </span>
                                                                                                    )}
                                                                                                </div>
                                                                                                <div className="flex justify-between text-[11px]">
                                                                                                    <span className="text-slate-500">
                                                                                                        {item.status === 'EM_PROCESSAMENTO' ? 'Valor Líquido Previsto:' : 'Valor Total Recebido:'}
                                                                                                    </span>
                                                                                                    <span className="font-bold text-slate-800">{formatMoney(item.amount)}</span>
                                                                                                </div>
                                                                                                <div className="flex justify-between text-[11px]">
                                                                                                    <span className="text-emerald-700 font-bold">
                                                                                                        {item.status === 'EM_PROCESSAMENTO' ? `Sua parte após liberação (${item.composer_share}%):` : `Quanto você recebeu (${item.composer_share}%):`}
                                                                                                    </span>
                                                                                                    <span className="font-black text-emerald-600">{formatMoney(item.composer_amount_after_publisher)}</span>
                                                                                                </div>
                                                                                                <div className="flex justify-between text-[11px]">
                                                                                                    <span className="text-indigo-700 font-bold">Quanto a editora receberá ({item.publisher_share}%):</span>
                                                                                                    <span className="font-black text-indigo-600">{formatMoney(item.publisher_amount)}</span>
                                                                                                </div>
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            )}

                                                                            {item.is_invoice_charge ? (
                                                                                // Coluna 2: Rastreabilidade Cobrança / Fatura
                                                                                <div>
                                                                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-1 border-b border-slate-50 flex items-center gap-1.5">
                                                                                        <i className="fas fa-shield-alt text-purple-500"></i>
                                                                                        Rastreabilidade Contábil
                                                                                    </h5>
                                                                                    <div className="space-y-2 text-xs font-semibold text-slate-700">
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Data do Lançamento:</span>
                                                                                            <span>{new Date(item.created_at).toLocaleDateString('pt-BR')} {item.hora}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Status da Cobrança:</span>
                                                                                            <span style={{ padding: '5px 12px' }} className={`inline-block border rounded-full text-[9px] font-black uppercase tracking-wider ${config.color}`}>
                                                                                                {config.label}
                                                                                            </span>
                                                                                        </div>
                                                                                        {item.charge_id && (
                                                                                            <div className="flex justify-between">
                                                                                                <span className="text-slate-450">Cobrança Individual:</span>
                                                                                                <span className="font-mono text-slate-800">#{item.charge_id}</span>
                                                                                            </div>
                                                                                        )}
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Regra de Cobrança:</span>
                                                                                            <span className="text-slate-600 text-[11px]">
                                                                                                {item.status === "COMPENSADA" ? "Compensada na liberação do licenciamento" : "Compensação com créditos e receitas"}
                                                                                            </span>
                                                                                        </div>
                                                                                        <div className="flex flex-col pt-1 border-t border-slate-50">
                                                                                            <span className="text-[9px] text-slate-450 uppercase tracking-wider mb-0.5">ID da Transação (Ledger):</span>
                                                                                            <span className="font-mono text-[9px] text-slate-500 select-all truncate" title={item.transaction_id}>{item.transaction_id}</span>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            ) : item.type === 'debit' ? (
                                                                                // Coluna 2: Rastreabilidade Saque
                                                                                <div>
                                                                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-1 border-b border-slate-50 flex items-center gap-1.5">
                                                                                        <i className="fas fa-shield-alt text-purple-500"></i>
                                                                                        Rastreabilidade Contábil
                                                                                    </h5>
                                                                                    <div className="space-y-2 text-xs font-semibold text-slate-700">
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">{item.is_credit_purchase ? 'Data da Operação:' : 'Data da Solicitação:'}</span>
                                                                                            <span>{new Date(item.created_at).toLocaleDateString('pt-BR')} {item.hora}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Status Atual:</span>
                                                                                            <span style={{ padding: '5px 12px' }} className={`inline-block border rounded-full text-[9px] font-black uppercase tracking-wider ${config.color}`}>
                                                                                                {config.label}
                                                                                            </span>
                                                                                        </div>
                                                                                        <div className="flex flex-col pt-1 border-t border-slate-50">
                                                                                            <span className="text-[9px] text-slate-450 uppercase tracking-wider mb-0.5">ID da Transação (Ledger):</span>
                                                                                            <span className="font-mono text-[9px] text-slate-500 select-all truncate" title={item.transaction_id}>{item.transaction_id}</span>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            ) : item.is_partner_compensation ? (
                                                                                // Coluna 2: Rastreabilidade Compensação
                                                                                <div>
                                                                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-1 border-b border-slate-50 flex items-center gap-1.5">
                                                                                        <i className="fas fa-coins text-purple-500"></i>
                                                                                        Rastreabilidade & Baixa Parcial
                                                                                    </h5>
                                                                                    <div className="space-y-2 text-xs font-semibold text-slate-700">
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Data do Lançamento:</span>
                                                                                            <span>{new Date(item.created_at).toLocaleDateString('pt-BR')} {item.hora}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Situação da Baixa:</span>
                                                                                            {item.status === 'LIBERADO' ? (
                                                                                                <span className="text-emerald-600 font-bold text-xs flex items-center gap-1">
                                                                                                    <i className="fas fa-check-circle"></i> Quitado (Saldo Disponível)
                                                                                                </span>
                                                                                            ) : (
                                                                                                <span className="text-amber-600 font-bold text-xs flex items-center gap-1">
                                                                                                    <i className="fas fa-clock"></i> Pendente de Baixa Parcial
                                                                                                </span>
                                                                                            )}
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Regra de Liberação:</span>
                                                                                            <span className="text-slate-500 text-[11px]">Baixa automática individual por parceiro</span>
                                                                                        </div>
                                                                                        <div className="flex flex-col pt-1 border-t border-slate-50">
                                                                                            <span className="text-[9px] text-slate-450 uppercase tracking-wider mb-0.5">ID da Transação (Ledger):</span>
                                                                                            <span className="font-mono text-[9px] text-slate-500 select-all truncate" title={item.transaction_id}>{item.transaction_id}</span>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            ) : (
                                                                                // Coluna 2: Rastreabilidade Licenciamento
                                                                                <div>
                                                                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-1 border-b border-slate-50 flex items-center gap-1.5">
                                                                                        <i className="fas fa-coins text-purple-500"></i>
                                                                                        Rastreabilidade Contábil
                                                                                    </h5>
                                                                                    <div className="space-y-2 text-xs font-semibold text-slate-700">
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Data da Compra:</span>
                                                                                            <span>{new Date(item.created_at).toLocaleDateString('pt-BR')} {item.hora}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Meio de Pagamento:</span>
                                                                                            <span>{item.payment_method}</span>
                                                                                        </div>
                                                                                        <div className="flex justify-between">
                                                                                            <span className="text-slate-450">Previsão Licenciamento:</span>
                                                                                            <span className={item.status === 'EM_PROCESSAMENTO' ? 'text-amber-500 font-bold' : (item.status === 'A_COMPENSAR' ? 'text-rose-500 font-bold' : 'text-slate-800')}>
                                                                                                {item.status === 'A_COMPENSAR' ? 'A compensar com receitas futuras' : item.release_date}
                                                                                            </span>
                                                                                        </div>
                                                                                        <div className="flex flex-col pt-1 border-t border-slate-50">
                                                                                            <span className="text-[9px] text-slate-450 uppercase tracking-wider mb-0.5">ID da Transação (Ledger):</span>
                                                                                            <span className="font-mono text-[9px] text-slate-500 select-all truncate" title={item.transaction_id}>{item.transaction_id}</span>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            )}

                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            )}
                                                        </React.Fragment>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                        <div style={{ backgroundColor: '#F8F7FE' }} className="sticky bottom-0 z-10 shadow-[0_-2px_4px_rgba(0,0,0,0.02)] px-6 py-4 border-t border-slate-100 flex flex-col xl:flex-row xl:justify-between items-center gap-4 rounded-b-[31px]">
                                            <div className="flex items-center gap-3">
                                                <div style={{ backgroundColor: '#A88EE9' }} className="text-white w-8 h-8 rounded-lg flex items-center justify-center">
                                                    <i className="fas fa-calculator text-sm"></i>
                                                </div>
                                                <span className="text-[12px] font-black text-slate-800 uppercase tracking-widest">Total do dia</span>
                                            </div>
                                            <div className="flex flex-wrap items-center justify-center xl:justify-end gap-3 w-full xl:w-auto">
                                                <div className="flex items-center gap-2 px-2 py-1.5">
                                                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                                        <i className="fas fa-arrow-up text-[10px]"></i>
                                                    </div>
                                                    <div className="text-left">
                                                        <span className="block text-[9px] font-bold text-slate-500">Entradas</span>
                                                        <span className="block text-[11px] font-black text-emerald-600">{group.entradas > 0 ? '+' : ''}{formatMoney(group.entradas)}</span>
                                                    </div>
                                                </div>
                                                <div className="w-px h-6 bg-slate-200 hidden xl:block"></div>
                                                <div className="flex items-center gap-2 px-2 py-1.5">
                                                    <div className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                                                        <i className="fas fa-arrow-down text-[10px]"></i>
                                                    </div>
                                                    <div className="text-left">
                                                        <span className="block text-[9px] font-bold text-slate-500">Saídas</span>
                                                        <span className="block text-[11px] font-black text-rose-600">{Math.abs(Number(group.saidas || 0)) === 0 ? formatMoney(0) : `-${formatMoney(group.saidas)}`}</span>
                                                    </div>
                                                </div>
                                                <div className="w-px h-6 bg-slate-200 hidden xl:block"></div>
                                                <div className="flex items-center gap-2 px-2 py-1.5">
                                                    <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                                                        <i className="fas fa-chart-line text-[10px]"></i>
                                                    </div>
                                                    <div className="text-left">
                                                        <span className="block text-[9px] font-bold text-slate-500">Variação do dia</span>
                                                        <span className={`block text-[11px] font-black ${group.variacao >= 0 ? 'text-blue-600' : 'text-slate-800'}`}>{group.variacao > 0 ? '+' : ''}{formatMoney(group.variacao)}</span>
                                                    </div>
                                                </div>
                                                <div className="w-px h-6 bg-slate-200 hidden xl:block"></div>
                                                <div className="flex items-center gap-2 px-2 py-1.5">
                                                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                                        <i className="fas fa-receipt text-[10px]"></i>
                                                    </div>
                                                    <div className="text-left">
                                                        <span className="block text-[9px] font-bold text-slate-500">Saldo do dia</span>
                                                        <span className="block text-[11px] font-black text-emerald-600">{formatMoney(group.saldo_do_dia)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <div className="pt-4">
                    <Pagination links={pagamentos?.links} />
                </div>
            </div>
            )}

            {/* MODAL PARA VISUALIZAR PDF COMPLEMENTAR (COMPARTILHADO EM TODAS AS ABAS) */}
            {viewingPdf && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-5xl h-[88vh] rounded-[30px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        <ModalHeader
                            title={typeof viewingPdf === 'object' ? viewingPdf.title : 'Visualização do Documento'}
                            subtitle={typeof viewingPdf === 'object' ? viewingPdf.subtitle : 'Documento oficial anexado à transação.'}
                            icon="fas fa-file-pdf"
                            onClose={() => setViewingPdf(null)}
                        />
                        <div className="flex-1 bg-slate-100 relative">
                            <iframe 
                                src={typeof viewingPdf === 'object' ? viewingPdf.url : viewingPdf} 
                                className="w-full h-full border-none" 
                                title="Document Viewer"
                            />
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </AuthenticatedLayout>
    );
}

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

export default function CreditPurchaseModal() {
    const pageProps = usePage()?.props || {};
    const isProduction = pageProps.is_production ?? (import.meta.env.PROD && typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname));
    const [isOpen, setIsOpen] = useState(false);
    const [packages, setPackages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState('plans'); // plans, method_select, checkout, success
    const [orderData, setOrderData] = useState(null);
    const [statusIdx, setStatusIdx] = useState(0);
    const pollingRef = useRef(null);
    const successTriggeredRef = useRef(false);
    const [walletBalance, setWalletBalance] = useState(0);
    const [selectedPackage, setSelectedPackage] = useState(null);
    const [agendaContext, setAgendaContext] = useState(null);
    const agendaContextRef = useRef(null);

    const statusMessages = [
        "Aguardando Pagamento",
        "Verificando status do PIX",
        "Sincronizando com o Banco",
        "Aguardando confirmação...",
        "Processando pedido"
    ];

    useEffect(() => {
        if (step === 'checkout') {
            const interval = setInterval(() => {
                setStatusIdx(prev => (prev + 1) % statusMessages.length);
            }, 3000);
            return () => clearInterval(interval);
        }
    }, [step]);

    useEffect(() => {
        const handleOpen = (e) => {
            // Área de créditos avulso descontinuada: redireciona automaticamente para a Área de Créditos por Ferramenta
            window.dispatchEvent(new CustomEvent('openToolCreditsModal', { detail: e?.detail }));
        };
        window.addEventListener('openCreditModal', handleOpen);
        return () => window.removeEventListener('openCreditModal', handleOpen);
    }, []);

    // Limpar polling ao fechar ou desmontar
    useEffect(() => {
        if (!isOpen && pollingRef.current) {
            clearInterval(pollingRef.current);
        }
    }, [isOpen]);

    const fetchBalance = async () => {
        try {
            const res = await axios.get('/credits/balance');
            if (res.data.success) {
                setWalletBalance(res.data.wallet_balance || 0);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchPackages = async () => {
        if (packages.length > 0) return;
        setLoading(true);
        try {
            const res = await axios.get('/api/credits/packages');
            setPackages(res.data.packages || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handlePackageClick = (pkg) => {
        setSelectedPackage(pkg);
        handlePurchase(pkg.id);
    };

    const handlePurchase = async (pkgId) => {
        const pkg = packages.find(p => p.id === pkgId);
        setLoading(true);
        try {
            const res = await axios.post('/credits/buy', { package_id: pkgId });
            if (res.data.success) {
                setOrderData({
                    ...res.data,
                    credits: pkg.credits,
                    amount: pkg.price
                });
                setStep('checkout');
                startPolling(res.data.id);
            } else {
                Swal.fire('Erro', res.data.error || 'Não foi possível gerar seu PIX.', 'error');
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Ops!', 'Erro de conexão com o gateway de pagamento.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const startPolling = (orderId) => {
        successTriggeredRef.current = false;
        if (pollingRef.current) clearInterval(pollingRef.current);
        
        pollingRef.current = setInterval(async () => {
            try {
                const res = await axios.get(`/credits/status/${orderId}`);
                if (res.data.success && res.data.status === 'PAID') {
                    clearInterval(pollingRef.current);
                    handlePaymentSuccess();
                }
            } catch (error) {
                console.warn('Polling error:', error);
            }
        }, 3000);
    };

    const dispatchCompletionAndResumeAgenda = (messageText) => {
        const ctx = agendaContextRef.current;
        window.dispatchEvent(new CustomEvent('creditsUpdated', {
            detail: ctx ? { agendaContext: ctx } : undefined,
        }));
        router.reload({ only: ['auth'] });

        setTimeout(() => {
            Swal.fire({
                title: 'Créditos Recebidos!',
                text: ctx
                    ? 'Seu saldo foi atualizado. Retomando aceitação da Roda de Composição...'
                    : messageText,
                icon: 'success',
                timer: 1800,
                showConfirmButton: false
            });
            if (ctx) {
                setIsOpen(false);
                setAgendaContext(null);
                agendaContextRef.current = null;
            }
        }, 400);
    };

    const handlePaymentSuccess = () => {
        if (successTriggeredRef.current) return;
        successTriggeredRef.current = true;

        if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
        }

        setStep('success');
        dispatchCompletionAndResumeAgenda('Seu saldo foi atualizado com sucesso.');
    };

    const handlePayWithBalance = async () => {
        if (!selectedPackage) return;
        setLoading(true);
        try {
            const res = await axios.post('/credits/buy-with-balance', { package_id: selectedPackage.id });
            if (res.data.success) {
                setOrderData({
                    credits: selectedPackage.credits,
                    amount: selectedPackage.price
                });
                setStep('success');
                dispatchCompletionAndResumeAgenda('Sua compra com saldo foi efetuada com sucesso.');
            } else {
                Swal.fire('Erro', res.data.error || 'Não foi possível concluir a compra.', 'error');
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Ops!', error.response?.data?.error || 'Erro ao processar a compra com saldo.', 'error');
        } finally {
            setLoading(false);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        Swal.fire({
            title: 'Copiado!',
            text: 'Código PIX copiado para o seu celular.',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false,
            toast: true,
            position: 'top-end'
        });
    };

    const handleSimulatePayment = async () => {
        if (!orderData?.id) return;
        setLoading(true);
        try {
            const res = await axios.post(`/credits/simulate/${orderData.id}`);
            if (res.data.success) {
                // O fulfillPayment no backend já foi chamado pela rota de simulação
                // O polling deve detectar o status 'PAID' logo em seguida, mas vamos forçar aqui
                handlePaymentSuccess();
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsOpen(false)}></div>
            <div className={`relative bg-white w-full ${step === 'plans' ? 'max-w-4xl' : 'max-w-lg'} max-h-[90vh] overflow-hidden rounded-[32px] shadow-2xl animate-in fade-in zoom-in-95 duration-200 flex flex-col`}>
                <ModalHeader
                    title="Recarregue seu Saldo"
                    subtitle="Adquira pacotes de créditos para utilizar recursos e ferramentas na plataforma."
                    icon="fas fa-coins"
                    iconBgColor="bg-amber-50"
                    iconTextColor="text-amber-500"
                    iconBorderColor="border-amber-100/60"
                    onClose={() => setIsOpen(false)}
                />

                <div className="p-6 sm:p-8 overflow-y-auto flex-1 custom-scrollbar">

                {agendaContext && (
                    <div className="mb-5 bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                            <i className="fas fa-music text-sm"></i>
                        </div>
                        <div className="text-xs text-indigo-950 leading-relaxed">
                            <p className="font-bold text-indigo-800 mb-0.5">
                                Recarga para aceitar Roda de Composição: {agendaContext.titulo}
                            </p>
                            <p>
                                Necessário: <strong>{agendaContext.required} créditos</strong> • Saldo atual: <strong>{agendaContext.available}</strong> • Faltam: <strong>{agendaContext.missing} créditos</strong>. Após confirmar o pagamento, retornaremos automaticamente para o aceite da roda.
                            </p>
                        </div>
                    </div>
                )}

                {/* ETAPA 1: SELEÇÃO DE PACOTES */}
                {step === 'plans' && (
                    <>
                        {loading ? (
                            <div className="flex flex-col justify-center items-center py-20 text-slate-400 gap-4">
                                <i className="fas fa-circle-notch fa-spin text-4xl text-indigo-500"></i>
                                <span className="font-bold text-xs uppercase tracking-widest">Iniciando seu pedido...</span>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {packages.map((pkg) => {
                                    const is240 = pkg.credits === 240;
                                    const isPopular = pkg.credits === 100;
                                    const hasBadge = is240 || isPopular;

                                    return (
                                        <div key={pkg.id} className={`relative bg-white border-2 rounded-[40px] p-8 transition-all flex flex-col items-center text-center group ${
                                            is240 ? 'border-emerald-500 shadow-xl shadow-emerald-500/10 scale-105 z-10' : 
                                            isPopular ? 'border-amber-500 shadow-xl shadow-amber-500/10' : 
                                            'border-slate-100 hover:border-slate-300'
                                        }`}>
                                            {hasBadge && (
                                                <div className={`absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-white z-20 shadow-lg ${
                                                    is240 ? 'bg-emerald-500' : 'bg-amber-500'
                                                }`}>
                                                    {is240 ? 'Compositor Top' : 'Mais Popular'}
                                                </div>
                                            )}
                                            
                                            <div className="mb-4">
                                                {pkg.icon ? (
                                                    <i className={`${pkg.icon} text-4xl transition-all group-hover:scale-110 ${
                                                        is240 ? 'text-emerald-500' : isPopular ? 'text-amber-500' : 'text-slate-400'
                                                    }`}></i>
                                                ) : (
                                                    <i className="fas fa-coins text-amber-400 text-3xl"></i>
                                                )}
                                            </div>

                                            <h3 className="text-slate-800 font-black text-xl mb-1">{pkg.credits} Créditos</h3>
                                            
                                            <div className="text-4xl font-black text-amber-500 mb-6 font-mono">
                                                <span className="text-lg mr-1 text-slate-400 font-sans">R$</span>
                                                {Math.floor(pkg.price)}
                                            </div>

                                            <div className="flex-1 w-full mb-8">
                                                <ul className="space-y-3 px-2">
                                                    {(pkg.description ? pkg.description.split('\n') : []).map((line, i) => (
                                                        <li key={i} className="flex items-center gap-2 text-[11px] font-bold text-slate-500 text-left leading-tight">
                                                            <i className={`fas fa-check-circle text-[12px] opacity-80 ${is240 ? 'text-emerald-500' : isPopular ? 'text-amber-500' : 'text-slate-300'}`}></i>
                                                            {line}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            <button 
                                                onClick={() => handlePackageClick(pkg)} 
                                                className={`w-full py-4 rounded-full font-black text-xs uppercase tracking-widest transition-all border-2 active:scale-95 ${
                                                    is240 ? 'bg-emerald-500 border-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20' : 
                                                    isPopular ? 'bg-amber-500 border-amber-500 text-white hover:bg-amber-600 shadow-lg shadow-amber-500/20' : 
                                                    'bg-white border-slate-200 text-slate-700 hover:border-slate-800 hover:bg-slate-800 hover:text-white'
                                                }`}
                                            >
                                                Comprar Agora
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}

                {/* ETAPA EXTRA: SELEÇÃO DE MÉTODO DE PAGAMENTO (SALDO VS PIX) */}
                {step === 'method_select' && selectedPackage && (
                    <div className="max-w-[340px] mx-auto bg-slate-50 rounded-[40px] p-5 border border-slate-200">
                        <h3 className="text-sm font-black text-slate-800 text-center mb-2 uppercase tracking-wider">Forma de Pagamento</h3>
                        <p className="text-slate-500 text-center text-[11px] font-bold mb-6">
                            Você possui <span className="text-emerald-600 font-black">R$ {walletBalance.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span> de saldo disponível em sua conta.
                        </p>
                        
                        <div className="space-y-3">
                            {/* OPÇÃO 1: SALDO */}
                            <button
                                onClick={handlePayWithBalance}
                                disabled={loading}
                                className="w-full bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-500 rounded-3xl p-4 text-left transition-all flex items-center justify-between shadow-sm active:scale-95 group disabled:opacity-50"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center text-lg group-hover:scale-105 transition-transform flex-shrink-0">
                                        <i className="fas fa-wallet"></i>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="block font-black text-slate-800 text-xs">Pagar com Saldo</span>
                                        <span className="block text-[9px] font-bold text-slate-400 truncate">Desconto do saldo em conta</span>
                                    </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                    <span className="block font-black text-emerald-600 text-xs">- R$ {Number(selectedPackage.price).toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                                </div>
                            </button>

                            {/* OPÇÃO 2: PIX */}
                            <button
                                onClick={() => handlePurchase(selectedPackage.id)}
                                disabled={loading}
                                className="w-full bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-500 rounded-3xl p-4 text-left transition-all flex items-center justify-between shadow-sm active:scale-95 group disabled:opacity-50"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center text-lg group-hover:scale-105 transition-transform flex-shrink-0">
                                        <i className="fab fa-pix"></i>
                                    </div>
                                    <div className="min-w-0">
                                        <span className="block font-black text-slate-800 text-xs">Pagar com PIX</span>
                                        <span className="block text-[9px] font-bold text-slate-400 truncate">Gerar QR Code e pagar no banco</span>
                                    </div>
                                </div>
                                <div className="text-right flex-shrink-0">
                                    <span className="block font-black text-slate-800 text-xs">R$ {Number(selectedPackage.price).toLocaleString('pt-BR', {minimumFractionDigits: 2})}</span>
                                </div>
                            </button>
                        </div>

                        <button 
                            onClick={() => setStep('plans')}
                            className="w-full mt-5 py-3 text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:text-slate-600"
                        >
                            Voltar para Pacotes
                        </button>
                    </div>
                )}

                {/* ETAPA 2: CHECKOUT PIX */}
                {step === 'checkout' && orderData && (
                    <div className="max-w-[340px] mx-auto bg-slate-50 rounded-[40px] p-5 border border-slate-200 relative overflow-hidden">
                        {/* Status Polling Badge */}
                        <div className="flex justify-center mb-4 h-8">
                            <div className="bg-white px-4 py-1.5 rounded-full border border-slate-200 shadow-sm flex items-center gap-3 transition-all">
                                <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse shadow-sm"></div>
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest min-w-[150px] text-center">
                                    {statusMessages[statusIdx]}
                                </span>
                            </div>
                        </div>

                        {/* QR Code Canvas */}
                        <div className="bg-white aspect-square rounded-[32px] p-4 shadow-xl mb-4 flex flex-col items-center justify-center border border-slate-100 relative group overflow-hidden animate-pulse-soft">
                            {/* Scanner Laser Overlay */}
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

                        {/* PIX Copy & Paste */}
                        <div className="space-y-3">
                            <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm group">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">Ou copie o código PIX</p>
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="text" 
                                        readOnly 
                                        value={orderData.copy_paste || ''} 
                                        className="flex-1 bg-slate-50 border-0 rounded-2xl text-[10px] p-3 font-mono text-slate-500 focus:ring-0"
                                    />
                                    <button 
                                        onClick={() => copyToClipboard(orderData.copy_paste)}
                                        className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 transition-colors shadow-lg active:scale-95"
                                    >
                                        <i className="far fa-copy"></i>
                                    </button>
                                </div>
                            </div>

                            {/* Detalhes do Pedido */}
                            <div className="flex items-center justify-between px-6 py-4 bg-white rounded-3xl border border-slate-200">
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total a Pagar</span>
                                    <span className="text-xl font-black text-slate-800">R$ {Number(orderData.amount).toFixed(2)}</span>
                                </div>
                                <div className="text-right">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Créditos</span>
                                    <div className="flex items-center gap-2 justify-end">
                                        <i className="fas fa-coins text-amber-400 text-xs"></i>
                                        <span className="text-xl font-black text-amber-500">{orderData.credits}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Simulation Mode Button (Apenas em ambiente de desenvolvimento) */}
                            {!isProduction && orderData?.is_simulation && (
                                <button 
                                    onClick={handleSimulatePayment}
                                    className="w-full py-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 rounded-3xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all group"
                                >
                                    <i className="fas fa-vial mr-2 group-hover:rotate-12 transition-transform"></i>
                                    [DEV] Simular Pagamento Instantâneo
                                </button>
                            )}
                            
                            <button 
                                onClick={() => setStep('plans')}
                                className="w-full py-3 text-slate-400 font-bold text-[11px] uppercase tracking-widest hover:text-slate-600"
                            >
                                Escolher outro pacote
                            </button>
                        </div>
                    </div>
                )}

                {/* ETAPA 3: SUCESSO */}
                {step === 'success' && orderData && (
                    <div className="text-center py-12 max-w-md mx-auto">
                        <div className="w-24 h-24 bg-emerald-100 text-emerald-500 rounded-[32px] flex items-center justify-center text-4xl mx-auto mb-8 shadow-xl shadow-emerald-500/10 animate-bounce">
                            <i className="fas fa-check"></i>
                        </div>
                        <h3 className="text-3xl font-black text-slate-800 mb-3">Pagamento Confirmado!</h3>
                        <p className="text-slate-500 font-medium mb-10 leading-relaxed px-4">
                            Parabéns! Seus <span className="font-black text-slate-800">{orderData.credits} créditos</span> já foram adicionados ao seu saldo e estão prontos para uso.
                        </p>
                        
                        <button 
                            onClick={() => setIsOpen(false)}
                            className="px-12 py-5 bg-indigo-600 text-white rounded-full font-black text-sm uppercase tracking-widest shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all hover:scale-105 active:scale-95"
                        >
                            Fechar
                        </button>
                    </div>
                )}
                </div>
            </div>
        </div>,
        document.body
    );
}

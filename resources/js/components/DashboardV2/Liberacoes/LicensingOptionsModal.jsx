import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';
import Checkout from '@/components/Checkout';
import { customLoaderHtml } from '@/utils/paymentAnimations';

export default function LicensingOptionsModal({ isOpen, onClose, stats, pagamento, user, track, onSelectAditivo }) {
    const [actionType, setActionType] = useState(null); // 'extension' or 'exclusivity'
    const [extensionMonths, setExtensionMonths] = useState(3);
    const [exclusivityMonths, setExclusivityMonths] = useState(12);
    
    // Checkout states
    const [paymentView, setPaymentView] = useState('summary');
    const [paymentData, setPaymentData] = useState(null);
    const [pixLoading, setPixLoading] = useState(false);
    const [paymentProcessing, setPaymentProcessing] = useState(false);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [migrationCredit, setMigrationCredit] = useState(0);
    const [isPricingLoading, setIsPricingLoading] = useState(false);
    const pollingRef = useRef(null);

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setActionType(null);
            setPaymentView('summary');
            setPaymentData(null);
            setTermsAccepted(false);
            setExtensionMonths(3);
            setExclusivityMonths(12);
            setMigrationCredit(0);
            setIsPricingLoading(false);
        }
    }, [isOpen]);

    // Polling do status do PIX para conclusão automática
    useEffect(() => {
        if (paymentView === 'pix' && paymentData?.order_id) {
            const orderId = paymentData.order_id;
            pollingRef.current = setInterval(async () => {
                try {
                    const res = await axios.get(`/api/v3/pagamento/status/${orderId}`);
                    if (res.data?.success && res.data?.status === 'PAID') {
                        if (pollingRef.current) {
                            clearInterval(pollingRef.current);
                            pollingRef.current = null;
                        }
                        onClose();
                        const finalAditivoId = res.data?.payment_id || res.data?.aditivo_id || paymentData?.payment_id || paymentData?.id || 'true';
                        Swal.fire({
                            icon: 'success',
                            title: 'Pagamento Aprovado!',
                            text: 'Sua licença foi atualizada com sucesso.',
                            timer: 1500,
                            showConfirmButton: false,
                            customClass: { container: '!z-[9999]' }
                        }).then(() => {
                            window.location.href = window.location.pathname + '?aditivo_success=' + finalAditivoId;
                        });
                    }
                } catch (_) {}
            }, 3000);
        }
        return () => {
            if (pollingRef.current) {
                clearInterval(pollingRef.current);
                pollingRef.current = null;
            }
        };
    }, [paymentView, paymentData?.order_id]);

    // Fetch migration credit when exclusivity is chosen
    useEffect(() => {
        // If it's already exclusive, we are EXTENDING the exclusivity, so no migration credit applies
        const isExclusive = track?.is_exclusive || pagamento?.release_type?.toLowerCase().includes('exclusiva');
        
        if (actionType === 'exclusivity' && track && !isExclusive) {
            setIsPricingLoading(true);
            axios.get(`/escritorio-virtual/licenciamentos/exclusividade/credito/${track.id}`)
                .then(res => {
                    if (res.data.success && res.data.data) {
                        setMigrationCredit(res.data.data.credito_migracao_musica || 0);
                    }
                })
                .catch(err => console.error('Erro ao buscar crédito:', err))
                .finally(() => setIsPricingLoading(false));
        } else {
            setMigrationCredit(0);
            setIsPricingLoading(false);
        }
    }, [actionType, track, pagamento]);

    if (!isOpen || !track) return null;

    const extensionPrices = stats?.extension_prices || {};
    const exclusivityPrices = stats?.exclusivity_prices || {};
    const hasExclusivity = Object.keys(exclusivityPrices).length > 0;

    const isExclusive = track?.is_exclusive || 
                        pagamento?.release_type?.toLowerCase().includes('exclusiva');

    const currentPrice = actionType === 'exclusivity' 
        ? (exclusivityPrices[exclusivityMonths] || 0) 
        : (extensionPrices[extensionMonths] || 0);

    // Calculate savings for exclusivity
    const baseExclusivityPrice = exclusivityPrices['12'] || 0;
    let savings = 0;
    let subtotal = currentPrice;
    
    if (actionType === 'exclusivity') {
        if (exclusivityMonths > 12) {
            const years = exclusivityMonths / 12;
            subtotal = baseExclusivityPrice * years;
            savings = subtotal - currentPrice;
        }

        // Add migration credit to savings and deduct from total
        if (migrationCredit > 0) {
            savings += migrationCredit;
        }
    }

    const finalPrice = Math.max(0, currentPrice - (actionType === 'exclusivity' ? migrationCredit : 0));

    const handlePaymentRequest = async (method, cardInfo = null) => {
        if (method === 'pix') {
            setPixLoading(true);
            Swal.fire({
                title: 'Gerando PIX...',
                html: customLoaderHtml('Conectando ao PagBank para gerar o QR Code...'),
                showConfirmButton: false,
                allowOutsideClick: false,
                customClass: { container: '!z-[9999]' },
                didOpen: () => { document.querySelector('.swal2-container')?.style.setProperty('z-index', '99999', 'important'); }
            });
        } else {
            setPaymentProcessing(true);
            Swal.fire({
                title: 'Processando Pagamento...',
                html: customLoaderHtml('Autorizando pagamento com a operadora...'),
                showConfirmButton: false,
                allowOutsideClick: false,
                customClass: { container: '!z-[9999]' },
                didOpen: () => { document.querySelector('.swal2-container')?.style.setProperty('z-index', '99999', 'important'); }
            });
        }

        const isExclusivityAction = actionType === 'exclusivity';
        const timestamp = Date.now();
        const parentPaymentId = pagamento?.id || '';
        const referenceId = isExclusivityAction 
            ? `EXCLUSIVIDADE-${track.id}-${parentPaymentId}-${timestamp}` 
            : `EXTENSAO-${track.id}-${parentPaymentId}-${timestamp}`;
        const isAlreadyExclusive = isExclusive;
        const productName = isExclusivityAction 
            ? `${isAlreadyExclusive ? 'Extensão' : 'Conversão'} de Exclusividade (${exclusivityMonths} meses) - ${track.title}` 
            : `Extensão de Licenciamento (${extensionMonths} meses) - ${track.title}`;

        const paymentDetails = {
            customer_name: user?.name || 'Cliente',
            customer_email: user?.email || 'email@exemplo.com',
            customer_cpf: (user?.cpf || '12345678909').replace(/\D/g, ''),
            customer_phone: (user?.phone || '71999999999').replace(/\D/g, ''),
            reference: referenceId,
            parent_payment_id: parentPaymentId,
            amount: finalPrice / 100,
            payment_type: method === 'pix' ? 'pix' : 'credit_card',
            items: [{
                reference_id: referenceId,
                name: productName,
                quantity: 1,
                unit_amount: finalPrice
            }],
            extension_months: isExclusivityAction ? exclusivityMonths : extensionMonths
        };

        if (method === 'card' && cardInfo) {
            paymentDetails.card_number = cardInfo.number;
            paymentDetails.card_expiry = cardInfo.expiry;
            paymentDetails.card_cvv = cardInfo.cvv;
            paymentDetails.card_holder = cardInfo.name;
            if (cardInfo.name) {
                paymentDetails.customer_name = cardInfo.name;
            }
            if (cardInfo.cpf) {
                paymentDetails.customer_cpf = cardInfo.cpf.replace(/\D/g, '');
            }
            paymentDetails.installments = cardInfo.installments || 1;
        }

        const payload = {
            pagamento: paymentDetails,
            ...paymentDetails
        };

        try {
            const endpoint = method === 'pix' ? '/api/v3/pagamento/pix' : '/api/v3/pagamento/cartao';
            const res = await axios.post(endpoint, payload, {
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-No-Loader': 'true'
                }
            });

            if (res.data.success) {
                if (method === 'pix') {
                    Swal.close();
                    setPaymentData(res.data.data || res.data);
                    setPaymentView('pix');
                    setPixLoading(false);
                    setPaymentProcessing(false);
                } else {
                    onClose();
                    const finalAditivoId = res.data?.payment_id || res.data?.aditivo_id || 'true';
                    Swal.fire({
                        icon: 'success',
                        title: 'Pagamento Aprovado!',
                        text: 'Sua licença foi atualizada com sucesso.',
                        timer: 1500,
                        showConfirmButton: false,
                        customClass: { container: '!z-[9999]' }
                    }).then(() => {
                        window.location.href = window.location.pathname + '?aditivo_success=' + finalAditivoId;
                    });
                }
            } else {
                throw new Error(res.data.message || 'Erro ao processar pagamento');
            }
        } catch (err) {
            console.error('Erro no checkout:', err);
            setPixLoading(false);
            setPaymentProcessing(false);
            Swal.fire({
                icon: 'error',
                title: 'Erro no Pagamento',
                text: err.response?.data?.message || err.message || 'Não foi possível processar o pagamento',
                confirmButtonColor: '#FF6061',
                customClass: { container: '!z-[9999]' },
                didOpen: () => { document.querySelector('.swal2-container')?.style.setProperty('z-index', '99999', 'important'); }
            });
        }
    };

    // Render option selection
    if (!actionType) {
        const showExtension = Object.keys(extensionPrices).length > 0 && !isExclusive;
        const showExclusivity = hasExclusivity;

        return (
            <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={onClose}></div>
                <div className="relative bg-white w-full max-w-2xl rounded-[40px] shadow-2xl flex flex-col overflow-hidden">
                    <ModalHeader
                        title="Opções da Licença"
                        subtitle="Expanda seus direitos e prazos sobre a obra."
                        icon="fas fa-key"
                        onClose={onClose}
                        roundedTop="rounded-t-[40px]"
                    />
                    
                    <div className="p-8 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
                        {/* Extensão */}
                        {showExtension && (
                            <div 
                                className="border border-slate-200 rounded-[32px] p-6 transition-colors group bg-slate-50 hover:border-indigo-300 cursor-pointer" 
                                onClick={() => setActionType('extension')}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm transition-transform bg-indigo-100 text-indigo-600 group-hover:scale-110">
                                        <i className="fas fa-calendar-plus text-2xl"></i>
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-black text-slate-800 leading-tight">Estender Licenciamento</h3>
                                        <p className="text-slate-500 font-medium text-sm">
                                            Adicione 3, 6 ou 12 meses ao período de uso da sua licença.
                                        </p>
                                    </div>
                                    <i className="fas fa-chevron-right text-slate-300 group-hover:text-indigo-600"></i>
                                </div>
                            </div>
                        )}

                        {/* Exclusividade */}
                        {showExclusivity && (
                            <div className="bg-amber-50 border border-amber-200 rounded-[32px] p-6 hover:border-amber-400 transition-colors cursor-pointer group" onClick={() => setActionType('exclusivity')}>
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 shadow-sm group-hover:scale-110 transition-transform">
                                        <i className="fas fa-crown text-2xl"></i>
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-black text-slate-800 leading-tight">
                                            {isExclusive ? 'Ampliar Exclusividade' : 'Converter em Exclusividade'}
                                        </h3>
                                        <p className="text-slate-500 font-medium text-sm">
                                            {isExclusive ? 'Adicione 1, 2 ou 3 anos ao seu período de exclusividade.' : 'Torne sua licença exclusiva e bloqueie novos licenciamentos para esta obra.'}
                                        </p>
                                    </div>
                                    <i className="fas fa-chevron-right text-amber-300 group-hover:text-amber-600"></i>
                                </div>
                            </div>
                        )}

                        {/* Aditivos Existentes Desta Obra */}
                        {track?.aditivos && track.aditivos.length > 0 && (
                            <div className="pt-6 border-t border-slate-100">
                                <div className="flex items-center justify-between mb-3">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                                        <i className="fas fa-file-contract text-indigo-500"></i>
                                        Aditivos Desta Obra ({track.aditivos.length})
                                    </h4>
                                    <span className="text-[10px] font-bold text-slate-400">Clique para detalhamento</span>
                                </div>
                                <div className="space-y-2.5">
                                    {track.aditivos.map((aditivo, idx) => (
                                        <div
                                            key={aditivo.id}
                                            onClick={() => {
                                                if (onSelectAditivo) {
                                                    onSelectAditivo(aditivo);
                                                }
                                            }}
                                            className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/80 transition-all cursor-pointer flex items-center justify-between gap-3 group hover:border-indigo-300 hover:shadow-sm"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${aditivo.type === 'exclusividade' ? 'bg-purple-100 text-purple-600' : 'bg-indigo-100 text-indigo-600'}`}>
                                                    #{idx + 1}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs font-black text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                                                        {aditivo.type === 'exclusividade' ? 'Exclusividade' : 'Extensão - Simples'}
                                                        {aditivo.validity_period ? ` (+${aditivo.validity_period} meses)` : ''}
                                                    </div>
                                                    <div className="text-[11px] text-slate-500 font-medium">
                                                        Vigência até <strong className="text-slate-700">{aditivo.nova_vigencia_date}</strong> • {aditivo.document_id || `LIC - #${aditivo.pagamento_id}`}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                                                    Ativo
                                                </span>
                                                <span className="text-[11px] font-bold text-indigo-600 group-hover:underline flex items-center gap-1">
                                                    Detalhes <i className="fas fa-chevron-right text-[10px] group-hover:translate-x-0.5 transition-transform"></i>
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm" onClick={onClose}></div>
            <div className="relative bg-white w-full max-w-2xl rounded-[40px] shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                    <button onClick={() => {
                        if (paymentView === 'pix' || paymentView === 'card') {
                            setPaymentView('options');
                        } else if (paymentView === 'options') {
                            setPaymentView('summary');
                        } else {
                            setActionType(null);
                        }
                    }} className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 font-bold text-sm">
                        <i className="fas fa-arrow-left"></i> Voltar
                    </button>
                    <button onClick={onClose} className="btn-close-modal shrink-0" title="Fechar">
                        <i className="fas fa-times"></i>
                    </button>
                </div>

                <div className="overflow-y-auto custom-scrollbar flex-1 pb-10">
                    {actionType === 'extension' && paymentView === 'summary' && (
                        <div className="p-8 pb-0">
                            <h2 className="text-2xl font-black text-slate-800 mb-6">Selecione o período de extensão</h2>
                            <div className="grid grid-cols-3 gap-4 mb-8">
                                {[3, 6, 12].map(months => (
                                    <button 
                                        key={months}
                                        onClick={() => setExtensionMonths(months)}
                                        className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${extensionMonths === months ? 'border-indigo-600 bg-indigo-50 shadow-lg shadow-indigo-100' : 'border-slate-100 bg-white hover:border-indigo-300'}`}
                                    >
                                        <span className={`text-2xl font-black ${extensionMonths === months ? 'text-indigo-600' : 'text-slate-800'}`}>{months}</span>
                                        <span className={`text-xs font-bold uppercase tracking-widest ${extensionMonths === months ? 'text-indigo-400' : 'text-slate-400'}`}>Meses</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {actionType === 'exclusivity' && paymentView === 'summary' && (
                        <div className="p-8 pb-0">
                            <h2 className="text-2xl font-black text-slate-800 mb-6">Selecione o período da exclusividade</h2>
                            <div className="grid grid-cols-3 gap-4 mb-8">
                                {[12, 24, 36].map(months => (
                                    <button 
                                        key={months}
                                        onClick={() => setExclusivityMonths(months)}
                                        className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${exclusivityMonths === months ? 'border-amber-600 bg-amber-50 shadow-lg shadow-amber-100' : 'border-slate-100 bg-white hover:border-amber-300'}`}
                                    >
                                        <span className={`text-2xl font-black ${exclusivityMonths === months ? 'text-amber-600' : 'text-slate-800'}`}>{months / 12}</span>
                                        <span className={`text-xs font-bold uppercase tracking-widest ${exclusivityMonths === months ? 'text-amber-400' : 'text-slate-400'}`}>{months === 12 ? 'Ano' : 'Anos'}</span>
                                    </button>
                                ))}
                            </div>
                            
                            {migrationCredit > 0 && (
                                <div className="mb-4 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
                                    <i className="fas fa-money-bill-wave text-emerald-500 mt-1"></i>
                                    <div>
                                        <p className="text-sm font-bold text-emerald-800">Crédito Financeiro Aproveitado</p>
                                        <p className="text-xs text-emerald-600">O saldo restante do seu licenciamento simples ({(migrationCredit / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}) foi abatido do valor final.</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                    
                    <div className="px-4">
                        <Checkout
                            isPricingLoading={isPricingLoading}
                            total={subtotal}
                            productLabel={actionType === 'exclusivity' ? (isExclusive ? "Extensão de Exclusividade" : "Conversão em Exclusividade") : "Extensão de Licença"}
                            productName={track.title}
                            ctaLabel="Confirmar e Pagar"
                            paymentData={paymentData}
                            pixLoading={pixLoading}
                            paymentProcessing={paymentProcessing}
                            onPaymentRequest={handlePaymentRequest}
                            paymentView={paymentView}
                            setPaymentView={setPaymentView}
                            pricing={{
                                total: finalPrice,
                                subtotal: subtotal,
                                savings: savings,
                                lucky_bonus: { value: 0, percent: 0 },
                                rule_id: 'STANDARD',
                                migration_credit: actionType === 'exclusivity' ? migrationCredit : 0
                            }}
                            termsAccepted={termsAccepted}
                            setTermsAccepted={setTermsAccepted}
                            showLicensingTerms={true}
                            termsLabel={(openTerms) => (
                                <>Declaro que li e concordo com os <button type="button" onClick={() => openTerms('contract')} className="text-indigo-400 font-bold hover:underline">termos de {actionType === 'exclusivity' ? 'exclusividade' : 'extensão'}</button></>
                            )}
                            user={user}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

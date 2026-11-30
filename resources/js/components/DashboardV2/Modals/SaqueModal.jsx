import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

export default function SaqueModal({ user, availableBalance = 0, minWithdrawal = 50.00, analysisTimeMinutes = 4320, onWithdrawalSubmitted }) {
    const formatAnalysisTime = (minutes) => {
        if (!minutes) return 'até 3 dias úteis';
        if (minutes < 60) return `até ${minutes} minuto${minutes > 1 ? 's' : ''}`;
        if (minutes < 1440) {
            const hours = Math.floor(minutes / 60);
            return `até ${hours} hora${hours > 1 ? 's' : ''}`;
        }
        const days = Math.floor(minutes / 1440);
        return `até ${days} dia${days > 1 ? 's úteis' : ' útil'}`;
    };
    const [isOpen, setIsOpen] = useState(false);
    const [step, setStep] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    
    // Available Balance
    const balance = parseFloat(availableBalance || 0);

    // Form states
    const [selectedAccount, setSelectedAccount] = useState('pix'); // 'pix' or 'bank'
    const [amount, setAmount] = useState(Math.min(minWithdrawal, balance));

    // Register event listener to open modal
    useEffect(() => {
        const handleOpen = () => {
            setIsOpen(true);
            setStep(1);
            setAmount(Math.min(minWithdrawal, balance));
            
            // Choose default account type based on availability
            if (user?.pix_key) {
                setSelectedAccount('pix');
            } else if (user?.bank_name) {
                setSelectedAccount('bank');
            } else {
                setSelectedAccount('pix');
            }
        };
        window.addEventListener('openSaqueModal', handleOpen);
        return () => window.removeEventListener('openSaqueModal', handleOpen);
    }, [balance, user, minWithdrawal]);

    if (!isOpen) return null;

    const onClose = () => {
        setIsOpen(false);
    };

    const formatMoney = (value) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

    const maskAccount = (acc) => {
        if (!acc) return 'Sem conta cadastrada';
        if (acc.length <= 4) return acc;
        return '**** ' + acc.substring(acc.length - 5);
    };

    // Payout methods check
    const hasPix = !!user?.pix_key;
    const hasBank = !!user?.bank_name && !!user?.bank_account;
    const hasAnyAccount = hasPix || hasBank;

    const handleContinue = () => {
        if (step === 1) {
            if (balance < minWithdrawal) {
                Swal.fire({
                    title: 'Saldo Insuficiente',
                    text: `O saldo mínimo para saque é de ${formatMoney(minWithdrawal)}.`,
                    icon: 'warning',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                });
                return;
            }
            setStep(2);
        } else if (step === 2) {
            if (!hasAnyAccount) {
                Swal.fire({
                    title: 'Dados Bancários Ausentes',
                    text: 'Você precisa configurar uma chave PIX ou conta bancária antes de solicitar um saque.',
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Configurar Agora',
                    cancelButtonText: 'Cancelar',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' }
                }).then((result) => {
                    if (result.isConfirmed) {
                        onClose();
                        window.dispatchEvent(new CustomEvent('openProfileModal'));
                    }
                });
                return;
            }
            if (selectedAccount === 'pix' && !hasPix) {
                Swal.fire('Atenção', 'Você selecionou PIX mas não possui uma chave PIX cadastrada.', 'warning');
                return;
            }
            if (selectedAccount === 'bank' && !hasBank) {
                Swal.fire('Atenção', 'Você selecionou Conta Bancária mas não possui uma conta cadastrada.', 'warning');
                return;
            }
            setStep(3);
        } else if (step === 3) {
            if (amount < minWithdrawal) {
                Swal.fire('Atenção', `O valor mínimo para saque é de ${formatMoney(minWithdrawal)}.`, 'warning');
                return;
            }
            if (amount > balance) {
                Swal.fire('Atenção', 'O valor inserido é maior do que o seu saldo disponível.', 'warning');
                return;
            }
            setStep(4);
        }
    };

    const handleBack = () => {
        if (step > 1) {
            setStep(prev => prev - 1);
        }
    };

    const handleRequestWithdrawal = async () => {
        setIsLoading(true);
        try {
            const payload = {
                amount: amount,
                bank_name: selectedAccount === 'bank' ? user.bank_name : 'PIX',
                bank_account: selectedAccount === 'bank' ? user.bank_account : user.pix_key,
            };

            const response = await axios.post('/escritorio-virtual/saques', payload);
            if (response.data.success) {
                setStep(5);
                if (onWithdrawalSubmitted) {
                    onWithdrawalSubmitted();
                }
            } else {
                throw new Error(response.data.message || 'Erro ao processar saque');
            }
        } catch (err) {
            console.error(err);
            Swal.fire({
                title: 'Erro ao Processar Saque',
                text: err.response?.data?.message || 'Houve um problema ao solicitar o seu saque. Verifique seu saldo e tente novamente.',
                icon: 'error',
                confirmButtonColor: '#e11d48',
                customClass: { popup: 'rounded-[30px]' }
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSliderChange = (e) => {
        const val = parseFloat(e.target.value);
        setAmount(Math.round(val));
    };

    const handleQuickSelect = (value) => {
        if (value === 'max') {
            setAmount(balance);
        } else {
            setAmount(Math.min(value, balance));
        }
    };

    const getAccountDetailsText = (type) => {
        if (type === 'pix') {
            return `PIX (${user?.pix_key_type?.toUpperCase() || 'CPF'}): ${user?.pix_key || ''}`;
        } else {
            return `${user?.bank_name || ''} - Ag: ${user?.bank_agency || ''} / Cc: ${maskAccount(user?.bank_account)}`;
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
                onClick={step !== 5 ? onClose : undefined}
            ></div>

            {/* Modal Box */}
            <div className="relative bg-white w-full max-w-2xl rounded-[28px] sm:rounded-[40px] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 flex flex-col max-h-[90vh]">
                
                <ModalHeader
                    title="Saque"
                    subtitle="Solicite uma transferência dos seus saldos disponíveis."
                    icon="fas fa-hand-holding-usd"
                    onClose={step !== 5 ? onClose : null}
                    roundedTop="rounded-t-[28px] sm:rounded-t-[40px]"
                />

                {/* Wizard Steps Stepper */}
                <div className="px-4 sm:px-8 py-2 shrink-0">
                    <div className="flex items-start justify-between relative max-w-xl mx-auto">
                        {/* Line connector */}
                        <div 
                            className="absolute top-4 -translate-y-1/2 h-[2px] bg-slate-100 z-0"
                            style={{ left: '10%', right: '10%' }}
                        >
                            {/* Active progress line */}
                            <div 
                                className="h-full bg-indigo-500 transition-all duration-300"
                                style={{ width: `${((step - 1) / 4) * 100}%` }}
                            ></div>
                        </div>

                        {/* Steps */}
                        {[
                            { stepNum: 1, label: 'Saldo' },
                            { stepNum: 2, label: 'Conta' },
                            { stepNum: 3, label: 'Valor' },
                            { stepNum: 4, label: 'Revisão' },
                            { stepNum: 5, label: 'Conclusão' }
                        ].map((s) => {
                            const isCompleted = step > s.stepNum;
                            const isActive = step === s.stepNum;
                            
                            return (
                                <div key={s.stepNum} className="flex flex-col items-center w-1/5 relative z-10">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                                        isCompleted 
                                            ? 'bg-emerald-500 text-white' 
                                            : isActive 
                                                ? 'bg-indigo-600 text-white ring-4 ring-indigo-550/10' 
                                                : 'bg-slate-100 text-slate-400'
                                    }`}>
                                        {isCompleted ? <i className="fas fa-check"></i> : s.stepNum}
                                    </div>
                                    <span className={`text-[10px] font-black uppercase tracking-wider mt-1.5 ${
                                        isActive ? 'text-indigo-600' : isCompleted ? 'text-emerald-500' : 'text-slate-400'
                                    }`}>
                                        {s.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Wizard Step Content */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-4 sm:py-6 custom-scrollbar">
                    
                    {/* STEP 1: SALDO */}
                    {step === 1 && (
                        <div className="space-y-6 flex flex-col items-center text-center animate-in fade-in duration-300">
                            <img 
                                src="/images/ilustracao-saque.png" 
                                alt="Visual Wallet" 
                                className="w-56 h-56 object-contain"
                            />
                            
                            <div className="space-y-1">
                                <h4 className="text-xl font-black text-slate-800">Seu saldo disponível</h4>
                                <p className="text-slate-400 text-xs font-bold leading-relaxed max-w-sm">
                                    O valor mínimo para saque é de {formatMoney(minWithdrawal)}.
                                </p>
                            </div>

                            <div className="bg-slate-50 border border-slate-100 rounded-[28px] p-6 w-full max-w-sm space-y-1 shadow-inner">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
                                    Saldo disponível atual
                                </span>
                                <h3 className="text-3xl font-black text-emerald-600 tracking-tight">{formatMoney(balance)}</h3>
                            </div>
                        </div>
                    )}

                    {/* STEP 2: CONTA */}
                    {step === 2 && (
                        <div className="space-y-6 animate-in fade-in duration-300">
                            <div className="space-y-1">
                                <h4 className="text-lg font-black text-slate-800">Selecione a conta para receber</h4>
                                <p className="text-slate-450 text-xs font-bold">Escolha uma das suas contas cadastradas.</p>
                            </div>

                            {!hasAnyAccount ? (
                                <div className="p-8 text-center space-y-4 border border-dashed border-slate-200 rounded-[32px] bg-slate-50/50">
                                    <div className="w-14 h-14 bg-white border border-slate-150 rounded-full flex items-center justify-center text-slate-300 mx-auto shadow-sm">
                                        <i className="fas fa-university text-xl"></i>
                                    </div>
                                    <div className="space-y-1">
                                        <h5 className="text-sm font-black text-slate-800">Nenhuma conta cadastrada</h5>
                                        <p className="text-xs text-slate-400 font-bold max-w-xs mx-auto leading-relaxed">
                                            Você precisa cadastrar dados de PIX ou Conta Bancária antes de realizar o primeiro saque.
                                        </p>
                                    </div>
                                    <button 
                                        onClick={() => {
                                            onClose();
                                            window.dispatchEvent(new CustomEvent('openProfileModal'));
                                        }}
                                        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-md"
                                    >
                                        Cadastrar Conta / PIX
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Minhas contas cadastradas</span>
                                    
                                    {/* PIX Key Option */}
                                    {hasPix && (
                                        <div 
                                            onClick={() => setSelectedAccount('pix')}
                                            className={`cursor-pointer rounded-2xl p-5 border-2 transition-all flex items-center justify-between group relative ${
                                                selectedAccount === 'pix' 
                                                    ? 'border-indigo-600 bg-indigo-50/20 text-indigo-650' 
                                                    : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm transition-colors ${
                                                    selectedAccount === 'pix' ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-100'
                                                }`}>
                                                    <i className="fas fa-bolt"></i>
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-black text-slate-800 text-xs">PIX ({user.pix_key_type?.toUpperCase() || 'CPF'})</span>
                                                    <span className="text-[10px] font-bold text-slate-400 mt-0.5">{user.pix_key}</span>
                                                </div>
                                            </div>
                                            
                                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                                selectedAccount === 'pix' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white'
                                            }`}>
                                                {selectedAccount === 'pix' && <i className="fas fa-circle text-[6px]"></i>}
                                            </div>
                                        </div>
                                    )}

                                    {/* Bank Account Option */}
                                    {hasBank && (
                                        <div 
                                            onClick={() => setSelectedAccount('bank')}
                                            className={`cursor-pointer rounded-2xl p-5 border-2 transition-all flex items-center justify-between group relative ${
                                                selectedAccount === 'bank' 
                                                    ? 'border-indigo-600 bg-indigo-50/20 text-indigo-650' 
                                                    : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                                            }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm transition-colors ${
                                                    selectedAccount === 'bank' ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-100'
                                                }`}>
                                                    <i className="fas fa-university"></i>
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-black text-slate-800 text-xs">{user.bank_name}</span>
                                                    <span className="text-[10px] font-bold text-slate-400 mt-0.5">
                                                        {user.bank_account_type === 'poupanca' ? 'Conta Poupança' : 'Conta Corrente'} • Ag: {user.bank_agency} / Cc: {maskAccount(user.bank_account)}
                                                    </span>
                                                </div>
                                            </div>
                                            
                                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                                                selectedAccount === 'bank' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white'
                                            }`}>
                                                {selectedAccount === 'bank' && <i className="fas fa-circle text-[6px]"></i>}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Safe notice */}
                            <div className="bg-indigo-50/40 border border-indigo-100 rounded-2xl p-4 flex items-start gap-3">
                                <i className="fas fa-user-shield text-indigo-500 text-xs mt-0.5"></i>
                                <p className="text-[10px] text-indigo-900 font-bold leading-normal">
                                    Todas as contas são validadas e seguras. A transferência será realizada apenas para contas de sua titularidade sob o mesmo CPF cadastrado no KYC.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: VALOR */}
                    {step === 3 && (
                        <div className="space-y-6 animate-in fade-in duration-300">
                            <div className="space-y-1">
                                <h4 className="text-lg font-black text-slate-800">Informe o valor do saque</h4>
                                <p className="text-slate-450 text-xs font-bold">Utilize o controle abaixo para escolher o valor.</p>
                            </div>

                            {/* Current Available Balance info card */}
                            <div className="flex justify-between items-center bg-slate-50 border border-slate-100 rounded-2xl p-4 shadow-sm">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Saldo disponível</span>
                                <span className="text-sm font-black text-slate-700">{formatMoney(balance)}</span>
                            </div>

                            {/* Large Display Value */}
                            <div className="text-center py-6 space-y-1 bg-indigo-50/15 border border-dashed border-indigo-100 rounded-3xl">
                                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Valor solicitado</span>
                                <h2 className="text-4xl font-black text-indigo-700 tracking-tight">{formatMoney(amount)}</h2>
                            </div>

                            {/* Slider control */}
                            <div className="space-y-2">
                                <input 
                                    type="range" 
                                    min={minWithdrawal} 
                                    max={balance} 
                                    step="1"
                                    value={amount} 
                                    onChange={handleSliderChange}
                                    className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-650"
                                />
                                <div className="flex justify-between text-[10px] text-slate-400 font-bold">
                                    <span>{formatMoney(minWithdrawal)}</span>
                                    <span>{formatMoney(balance)}</span>
                                </div>
                            </div>

                            {/* Quick options */}
                            <div className="space-y-2">
                                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Atalhos de valor</span>
                                <div className="grid grid-cols-4 gap-3">
                                    {[100, 500, 1000].map((val) => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => handleQuickSelect(val)}
                                            className={`h-11 rounded-xl font-black text-xs transition-all border ${
                                                amount === val 
                                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' 
                                                    : 'bg-white text-slate-650 border-slate-200 hover:bg-slate-50'
                                            }`}
                                            disabled={balance < val}
                                        >
                                            {formatMoney(val)}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => handleQuickSelect('max')}
                                        className={`h-11 rounded-xl font-black text-xs transition-all border ${
                                            amount === balance 
                                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' 
                                                : 'bg-white text-slate-650 border-slate-200 hover:bg-slate-50'
                                        }`}
                                    >
                                        Máximo
                                    </button>
                                </div>
                            </div>

                            {/* Alert min */}
                            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center gap-2 text-[10px] text-slate-450 font-bold">
                                <i className="fas fa-circle-info text-slate-400"></i>
                                <span>Valor mínimo permitido: {formatMoney(minWithdrawal)}</span>
                            </div>
                        </div>
                    )}

                    {/* STEP 4: REVISÃO */}
                    {step === 4 && (
                        <div className="space-y-6 animate-in fade-in duration-300">
                            <div className="space-y-1">
                                <h4 className="text-lg font-black text-slate-800">Revise os dados do seu saque</h4>
                                <p className="text-slate-455 text-xs font-bold">Confira todas as informações antes de solicitar.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Destination account details */}
                                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4 flex flex-col justify-between">
                                    <div className="space-y-3">
                                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Conta de destino</span>
                                        <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                                            <div className="w-10 h-10 bg-white border border-slate-150 text-indigo-600 rounded-xl flex items-center justify-center text-base shrink-0">
                                                <i className={selectedAccount === 'pix' ? 'fas fa-bolt' : 'fas fa-university'}></i>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h5 className="text-xs font-black text-slate-800">
                                                    {selectedAccount === 'pix' ? 'PIX' : user.bank_name}
                                                </h5>
                                                <p className="text-[10px] text-slate-400 font-bold truncate mt-0.5">
                                                    {selectedAccount === 'pix' ? user.pix_key : maskAccount(user.bank_account)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50/50 border border-slate-100 rounded-xl p-3 flex items-start gap-2.5">
                                        <i className="fas fa-shield text-slate-400 text-[10px] mt-0.5"></i>
                                        <p className="text-[9px] text-slate-450 font-bold leading-normal">
                                            O saque será analisado pela nossa equipe. Após a aprovação, o valor será enviado para sua conta.
                                        </p>
                                    </div>
                                </div>

                                {/* Payout Summary */}
                                <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 shadow-inner space-y-4">
                                    <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Resumo do saque</span>
                                    
                                    <div className="space-y-3 text-xs font-bold text-slate-650">
                                        <div className="flex justify-between">
                                            <span>Valor do saque</span>
                                            <span className="text-slate-800">{formatMoney(amount)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="flex items-center gap-1">
                                                Tarifa da plataforma
                                                <i className="far fa-question-circle text-slate-350 cursor-pointer" title="A plataforma não cobra taxas de transferência."></i>
                                            </span>
                                            <span className="text-slate-800">{formatMoney(0)}</span>
                                        </div>
                                        
                                        <hr className="border-slate-200" />
                                        
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-850 font-black">Você receberá</span>
                                            <span className="text-indigo-650 font-black">{formatMoney(amount)}</span>
                                        </div>

                                        <hr className="border-slate-200" />

                                        <div className="flex justify-between text-[10px]">
                                            <span className="text-slate-400 font-bold">Saldo restante após o saque</span>
                                            <span className="text-slate-500 font-bold">{formatMoney(balance - amount)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 5: CONCLUSÃO */}
                    {step === 5 && (
                        <div className="space-y-6 flex flex-col items-center text-center animate-in fade-in duration-350">
                            {/* Checkmark animation success */}
                            <div className="relative w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 shadow-inner">
                                <div className="absolute inset-0 rounded-full border-4 border-dashed border-emerald-100 animate-spin duration-[4000ms]"></div>
                                <i className="fas fa-check-circle text-4xl"></i>
                            </div>

                            <div className="space-y-1.5">
                                <h4 className="text-xl font-black text-slate-850">Solicitação realizada com sucesso!</h4>
                                <p className="text-slate-400 text-xs font-bold leading-relaxed max-w-md">
                                    Seu saque foi solicitado e está em análise. Você receberá uma notificação assim que for aprovado.
                                </p>
                            </div>

                            {/* Summary info box */}
                            <div className="bg-slate-50 border border-slate-100 rounded-3xl p-6 w-full max-w-md text-left text-xs font-bold text-slate-650 space-y-3 shadow-inner">
                                <div className="flex justify-between">
                                    <span>Valor do saque</span>
                                    <span className="text-slate-850">{formatMoney(amount)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Conta de destino</span>
                                    <span className="text-slate-850 truncate max-w-[200px]">
                                        {selectedAccount === 'pix' ? 'PIX • ' + user.pix_key : user.bank_name + ' • ' + maskAccount(user.bank_account)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Previsão de análise</span>
                                    <span className="text-indigo-650 font-black">{formatAnalysisTime(analysisTimeMinutes)}</span>
                                </div>
                            </div>
                        </div>
                    )}

                </div>

                {/* Modal Footer */}
                <div className="py-3.5 sm:py-6 px-[20px] sm:px-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 sm:gap-3 shrink-0">
                    {/* Left side actions (Back buttons etc) */}
                    <div>
                        {step > 1 && step < 5 && (
                            <button 
                                type="button"
                                onClick={handleBack}
                                disabled={isLoading}
                                className="bg-white hover:bg-slate-100 text-slate-600 px-2.5 sm:px-5 py-2 sm:py-3 rounded-2xl font-black text-xs uppercase tracking-wider border border-slate-200 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap shadow-xs"
                            >
                                <i className="fas fa-arrow-left text-[11px] text-slate-400"></i>
                                <span>Voltar</span>
                            </button>
                        )}
                    </div>

                    {/* Right side actions */}
                    <div className="flex items-center gap-2 sm:gap-3">
                        {step < 4 ? (
                            <>
                                <button 
                                    type="button"
                                    onClick={onClose}
                                    className="bg-white hover:bg-slate-100 text-slate-600 px-2.5 sm:px-5 py-2 sm:py-3 rounded-2xl font-black text-xs uppercase tracking-wider border border-slate-200 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap shadow-xs"
                                >
                                    <i className="fas fa-times text-[11px] text-slate-400"></i>
                                    <span>Cancelar</span>
                                </button>
                                <button 
                                    type="button"
                                    onClick={handleContinue}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 sm:px-7 py-2 sm:py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-150 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                                >
                                    <span>Continuar</span>
                                    <i className="fas fa-arrow-right text-[10px]"></i>
                                </button>
                            </>
                        ) : step === 4 ? (
                            <button 
                                type="button"
                                onClick={handleRequestWithdrawal}
                                disabled={isLoading}
                                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-4 sm:px-8 py-2 sm:py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-150 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
                            >
                                {isLoading ? (
                                    <>
                                        <i className="fas fa-spinner animate-spin text-xs"></i>
                                        <span>Enviando...</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-paper-plane text-xs"></i>
                                        <span>Solicitar saque</span>
                                    </>
                                )}
                            </button>
                        ) : (
                            <button 
                                type="button"
                                onClick={onClose}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 sm:px-10 py-2.5 sm:py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-150 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
                            >
                                <i className="fas fa-check text-xs"></i>
                                <span>Entendi, fechar</span>
                            </button>
                        )}
                    </div>
                </div>

            </div>
        </div>,
        document.body
    );
}

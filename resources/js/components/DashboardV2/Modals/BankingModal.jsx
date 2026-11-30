import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import BankInput from '@/components/DashboardV2/Form/BankInput';
import ModalHeader from '@/components/ModalHeader';

// Helper masks for PIX keys
export const formatPixKey = (value = '', type = 'cpf') => {
    if (!value) return '';
    const clean = String(value);

    switch (type) {
        case 'cpf': {
            const digits = clean.replace(/\D/g, '').substring(0, 11);
            if (digits.length <= 3) return digits;
            if (digits.length <= 6) return digits.replace(/(\d{3})(\d+)/, '$1.$2');
            if (digits.length <= 9) return digits.replace(/(\d{3})(\d{3})(\d+)/, '$1.$2.$3');
            return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{1,2})/, '$1.$2.$3-$4');
        }
        case 'cnpj': {
            const digits = clean.replace(/\D/g, '').substring(0, 14);
            if (digits.length <= 2) return digits;
            if (digits.length <= 5) return digits.replace(/(\d{2})(\d+)/, '$1.$2');
            if (digits.length <= 8) return digits.replace(/(\d{2})(\d{3})(\d+)/, '$1.$2.$3');
            if (digits.length <= 12) return digits.replace(/(\d{2})(\d{3})(\d{3})(\d+)/, '$1.$2.$3/$4');
            return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{1,2})/, '$1.$2.$3/$4-$5');
        }
        case 'telefone': {
            const digits = clean.replace(/\D/g, '').substring(0, 11);
            if (digits.length <= 2) return digits.length ? `(${digits}` : '';
            if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
            if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
            return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
        }
        case 'email':
            return clean.trim().toLowerCase();
        case 'aleatoria':
            return clean.trim();
        default:
            return clean;
    }
};

// Validate CPF algorithm
const isValidCPF = (cpf) => {
    const clean = String(cpf).replace(/\D/g, '');
    if (clean.length !== 11 || /^(\d)\1{10}$/.test(clean)) return false;
    let sum = 0, rest;
    for (let i = 1; i <= 9; i++) sum += parseInt(clean.substring(i - 1, i)) * (11 - i);
    rest = (sum * 10) % 11;
    if (rest === 10 || rest === 11) rest = 0;
    if (rest !== parseInt(clean.substring(9, 10))) return false;
    sum = 0;
    for (let i = 1; i <= 10; i++) sum += parseInt(clean.substring(i - 1, i)) * (12 - i);
    rest = (sum * 10) % 11;
    if (rest === 10 || rest === 11) rest = 0;
    return rest === parseInt(clean.substring(10, 11));
};

export default function BankingModal({ user }) {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const pixKeyInputRef = useRef(null);

    // Form states
    const [formData, setFormData] = useState({
        bank_name: '',
        bank_agency: '',
        bank_account: '',
        bank_account_type: 'corrente',
        pix_key: '',
        pix_key_type: 'cpf',
        preferred_payout_method: 'pix'
    });

    const onClose = () => {
        setIsOpen(false);
        window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
    };

    // Register event listener to open modal
    useEffect(() => {
        const handleOpen = () => {
            setIsOpen(true);
        };
        window.addEventListener('openBankingModal', handleOpen);
        return () => window.removeEventListener('openBankingModal', handleOpen);
    }, []);

    // Populate data when modal opens or user updates
    useEffect(() => {
        if (isOpen && user) {
            const initialType = user.pix_key_type || 'cpf';
            setFormData({
                bank_name: user.bank_name || '',
                bank_agency: user.bank_agency || '',
                bank_account: user.bank_account || '',
                bank_account_type: user.bank_account_type || 'corrente',
                pix_key: formatPixKey(user.pix_key || '', initialType),
                pix_key_type: initialType,
                preferred_payout_method: user.preferred_payout_method || 'pix'
            });
            setErrors({});
        }
    }, [isOpen, user]);

    if (!isOpen) return null;

    const handlePixTypeChange = (e) => {
        const newType = e.target.value;
        setFormData(prev => ({
            ...prev,
            pix_key_type: newType,
            pix_key: formatPixKey(prev.pix_key, newType)
        }));
        if (errors.pix_key) {
            setErrors(prev => ({ ...prev, pix_key: null }));
        }
        setTimeout(() => {
            pixKeyInputRef.current?.focus();
        }, 50);
    };

    const handlePixKeyChange = (e) => {
        const formatted = formatPixKey(e.target.value, formData.pix_key_type);
        setFormData(prev => ({
            ...prev,
            pix_key: formatted
        }));
        if (errors.pix_key) {
            setErrors(prev => ({ ...prev, pix_key: null }));
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: null }));
        }
    };

    const handleMethodSelect = (method) => {
        setFormData(prev => ({
            ...prev,
            preferred_payout_method: method
        }));
    };

    const getPixPlaceholder = () => {
        switch (formData.pix_key_type) {
            case 'cpf':
                return '000.000.000-00';
            case 'cnpj':
                return '00.000.000/0000-00';
            case 'telefone':
                return '(00) 00000-0000';
            case 'email':
                return 'seuemail@exemplo.com';
            case 'aleatoria':
                return 'Ex: 123e4567-e89b-12d3-a456-426614174000';
            default:
                return 'Digite a chave PIX correspondente';
        }
    };

    const validateForm = () => {
        const newErrors = {};

        // Validation for PIX
        if (formData.preferred_payout_method === 'pix' || formData.pix_key) {
            const cleanKey = (formData.pix_key || '').trim();
            if (!cleanKey && formData.preferred_payout_method === 'pix') {
                newErrors.pix_key = 'Chave PIX é obrigatória para repasses via PIX.';
            } else if (cleanKey) {
                switch (formData.pix_key_type) {
                    case 'cpf': {
                        const raw = cleanKey.replace(/\D/g, '');
                        if (raw.length !== 11) {
                            newErrors.pix_key = 'CPF deve conter 11 dígitos.';
                        } else if (!isValidCPF(raw)) {
                            newErrors.pix_key = 'CPF inválido. Verifique os dígitos digitados.';
                        }
                        break;
                    }
                    case 'cnpj': {
                        const raw = cleanKey.replace(/\D/g, '');
                        if (raw.length !== 14) {
                            newErrors.pix_key = 'CNPJ deve conter 14 dígitos.';
                        }
                        break;
                    }
                    case 'telefone': {
                        const raw = cleanKey.replace(/\D/g, '');
                        if (raw.length < 10 || raw.length > 11) {
                            newErrors.pix_key = 'Celular deve conter DDD + 8 ou 9 dígitos.';
                        }
                        break;
                    }
                    case 'email': {
                        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                        if (!emailRegex.test(cleanKey)) {
                            newErrors.pix_key = 'Formato de e-mail inválido.';
                        }
                        break;
                    }
                    case 'aleatoria': {
                        if (cleanKey.length < 20) {
                            newErrors.pix_key = 'Chave aleatória inválida (mínimo 20 caracteres).';
                        }
                        break;
                    }
                }
            }
        }

        // Validation for Bank Account
        if (formData.preferred_payout_method === 'bank') {
            if (!formData.bank_name) newErrors.bank_name = 'Nome do banco é obrigatório para repasses bancários';
            if (!formData.bank_agency) newErrors.bank_agency = 'Agência é obrigatória';
            if (!formData.bank_account) newErrors.bank_account = 'Número da conta é obrigatório';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        
        if (!validateForm()) {
            Swal.fire({
                title: 'Campos Pendentes',
                text: 'Por favor, corrija os erros apontados no formulário antes de salvar.',
                icon: 'warning',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md',
                    popup: 'rounded-[30px] p-6'
                }
            });
            return;
        }

        setIsLoading(true);

        try {
            const response = await axios.post('/profile/banking', formData);
            
            if (response.data?.success || response.status === 200) {
                Swal.fire({
                    title: 'Dados Atualizados! 💰',
                    text: 'Seus dados bancários e preferências de repasse foram atualizados com sucesso.',
                    icon: 'success',
                    buttonsStyling: false,
                    customClass: {
                        confirmButton: 'bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-md',
                        popup: 'rounded-[30px] p-6'
                    }
                }).then(() => {
                    window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
                    router.reload({
                        only: ['auth', 'aptidao_operacional'],
                        preserveScroll: true,
                        preserveState: true
                    });
                    onClose();
                });
            }
        } catch (err) {
            console.error(err);
            const serverErrors = err.response?.data?.errors || {};
            setErrors(serverErrors);
            
            Swal.fire({
                title: 'Erro ao Salvar',
                text: err.response?.data?.message || 'Houve um problema ao salvar seus dados bancários.',
                icon: 'error',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-rose-600 hover:bg-rose-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md',
                    popup: 'rounded-[30px] p-6'
                }
            });
        } finally {
            setIsLoading(false);
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300"
                onClick={onClose}
            ></div>

            {/* Modal Box */}
            <div className="relative bg-white w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 flex flex-col max-h-[90vh]">
                
                <ModalHeader
                    title="Dados Bancários e Repasses"
                    subtitle="Segurança jurídica & repasses de direitos autorais"
                    icon="fas fa-university"
                    onClose={onClose}
                    roundedTop="rounded-t-[40px]"
                />

                {/* Modal Form Content */}
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-8 py-4 space-y-6 custom-scrollbar">
                    
                    {/* Method Selector */}
                    <div>
                        <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">
                            Conta Preferencial para Recebimento de Repasses
                        </label>
                        <div className="grid grid-cols-2 gap-4">
                            {/* PIX Option */}
                            <div 
                                onClick={() => handleMethodSelect('pix')}
                                className={`cursor-pointer rounded-3xl p-5 border-2 transition-all flex flex-col items-center justify-center text-center gap-2 group relative ${
                                    formData.preferred_payout_method === 'pix' 
                                        ? 'border-indigo-600 bg-indigo-50/40 text-indigo-600 shadow-lg shadow-indigo-100/50' 
                                        : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                                }`}
                            >
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-colors ${
                                    formData.preferred_payout_method === 'pix' ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-100'
                                }`}>
                                    <i className="fas fa-bolt"></i>
                                </div>
                                <span className="font-black text-slate-800 text-sm mt-1">Chave PIX</span>
                                <span className="text-[10px] font-bold text-slate-400 max-w-[200px]">Repasses automáticos instantâneos</span>

                                {formData.preferred_payout_method === 'pix' && (
                                    <div className="absolute top-4 right-4 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">
                                        <i className="fas fa-check"></i>
                                    </div>
                                )}
                            </div>

                            {/* Bank Option */}
                            <div 
                                onClick={() => handleMethodSelect('bank')}
                                className={`cursor-pointer rounded-3xl p-5 border-2 transition-all flex flex-col items-center justify-center text-center gap-2 group relative ${
                                    formData.preferred_payout_method === 'bank' 
                                        ? 'border-indigo-600 bg-indigo-50/40 text-indigo-600 shadow-lg shadow-indigo-100/50' 
                                        : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                                }`}
                            >
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-colors ${
                                    formData.preferred_payout_method === 'bank' ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-100'
                                }`}>
                                    <i className="fas fa-wallet"></i>
                                </div>
                                <span className="font-black text-slate-800 text-sm mt-1">Conta Bancária</span>
                                <span className="text-[10px] font-bold text-slate-400 max-w-[200px]">Depósito tradicional em conta corrente</span>

                                {formData.preferred_payout_method === 'bank' && (
                                    <div className="absolute top-4 right-4 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">
                                        <i className="fas fa-check"></i>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* PIX Form Section */}
                    <div className={`p-6 rounded-[32px] border transition-all duration-300 ${
                        formData.preferred_payout_method === 'pix' ? 'border-indigo-100 bg-indigo-50/10' : 'border-slate-100 bg-slate-50/20'
                    }`}>
                        <div className="flex items-center gap-2 mb-4">
                            <i className="fas fa-bolt text-indigo-500"></i>
                            <h4 className="font-black text-slate-800 text-sm uppercase tracking-wider">Dados do PIX</h4>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Tipo de Chave</label>
                                <select 
                                    name="pix_key_type"
                                    value={formData.pix_key_type}
                                    onChange={handlePixTypeChange}
                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                                >
                                    <option value="cpf">CPF</option>
                                    <option value="cnpj">CNPJ</option>
                                    <option value="email">E-mail</option>
                                    <option value="telefone">Celular</option>
                                    <option value="aleatoria">Chave Aleatória</option>
                                </select>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                                    Chave PIX {formData.preferred_payout_method === 'pix' && <span className="text-rose-500">*</span>}
                                </label>
                                <input 
                                    ref={pixKeyInputRef}
                                    type={formData.pix_key_type === 'email' ? 'email' : 'text'}
                                    name="pix_key"
                                    value={formData.pix_key}
                                    onChange={handlePixKeyChange}
                                    placeholder={getPixPlaceholder()}
                                    className={`w-full bg-white border rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                                        errors.pix_key ? 'border-rose-300 focus:ring-rose-500/10 focus:border-rose-500' : 'border-slate-200'
                                    }`}
                                />
                                {errors.pix_key && (
                                    <span className="text-[10px] font-bold text-rose-500 mt-1 block">{errors.pix_key}</span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Traditional Bank Form Section */}
                    <div className={`p-6 rounded-[32px] border transition-all duration-300 ${
                        formData.preferred_payout_method === 'bank' ? 'border-indigo-100 bg-indigo-50/10' : 'border-slate-100 bg-slate-50/20'
                    }`}>
                        <div className="flex items-center gap-2 mb-4">
                            <i className="fas fa-university text-indigo-500"></i>
                            <h4 className="font-black text-slate-800 text-sm uppercase tracking-wider">Dados Bancários</h4>
                        </div>
                        
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <BankInput 
                                        label="Nome do Banco/Código"
                                        value={formData.bank_name}
                                        onChange={val => {
                                            setFormData(prev => ({ ...prev, bank_name: val }));
                                            if (errors.bank_name) setErrors(prev => ({ ...prev, bank_name: null }));
                                        }}
                                        error={errors.bank_name}
                                        required={formData.preferred_payout_method === 'bank'}
                                        heightClass="h-[42px]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Tipo de Conta</label>
                                    <select 
                                        name="bank_account_type"
                                        value={formData.bank_account_type}
                                        onChange={handleChange}
                                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                                    >
                                        <option value="corrente">Conta Corrente</option>
                                        <option value="poupanca">Conta Poupança</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                                        Agência {formData.preferred_payout_method === 'bank' && <span className="text-rose-500">*</span>}
                                    </label>
                                    <input 
                                        type="text"
                                        name="bank_agency"
                                        value={formData.bank_agency}
                                        onChange={handleChange}
                                        placeholder="Ex: 0001"
                                        className={`w-full bg-white border rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                                            errors.bank_agency ? 'border-rose-300 focus:ring-rose-500/10 focus:border-rose-500' : 'border-slate-200'
                                        }`}
                                    />
                                    {errors.bank_agency && (
                                        <span className="text-[10px] font-bold text-rose-500 mt-1 block">{errors.bank_agency}</span>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">
                                        Conta com Dígito {formData.preferred_payout_method === 'bank' && <span className="text-rose-500">*</span>}
                                    </label>
                                    <input 
                                        type="text"
                                        name="bank_account"
                                        value={formData.bank_account}
                                        onChange={handleChange}
                                        placeholder="Ex: 12345-6"
                                        className={`w-full bg-white border rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                                            errors.bank_account ? 'border-rose-300 focus:ring-rose-500/10 focus:border-rose-500' : 'border-slate-200'
                                        }`}
                                    />
                                    {errors.bank_account && (
                                        <span className="text-[10px] font-bold text-rose-500 mt-1 block">{errors.bank_account}</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Notice details */}
                    <div className="flex gap-3 p-4 bg-slate-50 rounded-2xl text-[11px] text-slate-400 font-bold tracking-tight">
                        <i className="fas fa-lock text-slate-400 mt-0.5 text-xs"></i>
                        <span>
                            Seus dados financeiros são tratados sob a égide da LGPD e protegidos por criptografia simétrica AES-256 no banco de dados. Os repasses serão gerados automaticamente para o destino preferencial selecionado no momento da apuração de receitas.
                        </span>
                    </div>

                </form>

                {/* Modal Footer */}
                <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                    <button 
                        type="button"
                        onClick={onClose}
                        disabled={isLoading}
                        className="bg-white hover:bg-slate-100 text-slate-500 px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-wider border border-slate-200 transition-all active:scale-95"
                    >
                        Cancelar
                    </button>
                    <button 
                        type="button"
                        onClick={handleSubmit}
                        disabled={isLoading}
                        className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-8 py-3 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center gap-2"
                    >
                        {isLoading ? (
                            <>
                                <i className="fas fa-spinner animate-spin"></i>
                                Salvando...
                            </>
                        ) : (
                            <>
                                <i className="fas fa-save"></i>
                                Salvar Dados
                            </>
                        )}
                    </button>
                </div>

            </div>
        </div>,
        document.body
    );
}

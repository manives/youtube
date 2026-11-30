import React, { useState, useEffect, useRef } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import PhoneInput from '@/Components/DashboardV2/Form/PhoneInput';
import PasswordStrength from './PasswordStrength';
import { capitalizeProperName } from '@/Utils/NameFormatter';
import { isValidCpf } from '@/Utils/profileValidation';
import { validateFullName } from '@/Utils/nameValidation';
import { validateMobilePhone } from '@/Utils/phoneValidation';
import InconsistencySupportModal from './InconsistencySupportModal';

const getInitials = (name) => {
    if (!name) return 'CP';
    const parts = name.trim().split(' ');
    if (parts.length > 1) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

const formatCnpj = (value) => {
    if (!value) return '';
    const digits = value.replace(/\D/g, '').slice(0, 14);
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
    if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
};

const formatCpf = (value) => {
    if (!value) return '';
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
};

/**
 * Step-by-Step Wizard Register Form
 * Matches the official Compositor.top design mockups.
 * Dynamic steps and crossfade support between Editora (PJ) and Artist/Composer.
 */
export default function RegisterForm({ 
    onSuccess, 
    onSwitch, 
    onClose,
    initialEmail = '',
    isEditora: parentIsEditora = false,
    onEditoraChange,
    authRole = null
}) {
    const { flash } = usePage().props;
    const promoterComposer = flash?.promoter_signup_composer;

    const queryParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const emailFromQuery = queryParams ? (queryParams.get('email') || queryParams.get('e') || '') : '';
    const defaultEmail = initialEmail || emailFromQuery || '';

    const rawRoleParam = (queryParams?.get('role') || authRole || '').toLowerCase();
    const isTargetCantor = rawRoleParam === 'cantor' || rawRoleParam === 'singer' || rawRoleParam === 'artista';
    const isTargetProdutor = rawRoleParam === 'produtor' || rawRoleParam === 'producer' || rawRoleParam === 'produtor-musical';
    const isTargetSpecificRole = isTargetCantor || isTargetProdutor;

    const [currentStep, setCurrentStep] = useState(promoterComposer || isTargetSpecificRole ? 2 : 1);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [showStrength, setShowStrength] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isValidatingCpf, setIsValidatingCpf] = useState(false);
    const [showInconsistencyModal, setShowInconsistencyModal] = useState(false);
    const [inconsistencyDetails, setInconsistencyDetails] = useState({ message: '', details: '' });
    const [localErrors, setLocalErrors] = useState({});

    const activeInputRef = useRef(null);

    const { data, setData, processing, errors, setError, clearErrors } = useForm({
        name: '',
        cpf: '',
        phone: '',
        email: defaultEmail,
        email_confirmation: defaultEmail,
        password: '',
        password_confirmation: '',
        is_compositor: isTargetSpecificRole ? false : (promoterComposer ? false : true),
        is_singer: isTargetCantor ? true : (isTargetProdutor ? false : (promoterComposer ? false : true)),
        is_producer: isTargetProdutor ? true : false,
        is_manager: promoterComposer ? true : false,
        is_editora: parentIsEditora,
        razao_social: '',
        nome_fantasia: '',
        cnpj: '',
    });

    const totalSteps = data.is_editora ? 8 : 7;
    const isLastStep = currentStep === totalSteps;

    // Foco automático no input principal de cada etapa (apenas em desktop)
    useEffect(() => {
        if (typeof window !== 'undefined' && window.innerWidth >= 768) {
            const timer = setTimeout(() => {
                if (activeInputRef.current) {
                    activeInputRef.current.focus();
                }
            }, 120);
            return () => clearTimeout(timer);
        }
    }, [currentStep, data.is_editora]);

    // Sincroniza escolha de editora com o componente pai (para o crossfade suave de background)
    const handleSelectRoleType = (isEdit) => {
        setLocalErrors({});
        if (isEdit) {
            setData(prev => ({
                ...prev,
                is_editora: true,
                is_compositor: false,
                is_singer: false,
                is_producer: false,
            }));
            onEditoraChange?.(true);
        } else {
            setData(prev => ({
                ...prev,
                is_editora: false,
                is_compositor: true,
                is_singer: true,
                is_producer: false,
            }));
            onEditoraChange?.(false);
        }
    };

    const toggleRole = (roleKey) => {
        setLocalErrors(prev => ({ ...prev, roles: null }));
        setData(prev => ({
            ...prev,
            [roleKey]: !prev[roleKey]
        }));
    };

    const validateStep = (step) => {
        const newErrors = {};

        if (data.is_editora) {
            switch (step) {
                case 1:
                    // Gatekeeper: sempre válido
                    break;
                case 2:
                    if (!data.razao_social || data.razao_social.trim().length < 3) {
                        newErrors.razao_social = 'Informe a Razão Social da editora (mínimo 3 caracteres).';
                    }
                    break;
                case 3:
                    if (!data.nome_fantasia || data.nome_fantasia.trim().length < 2) {
                        newErrors.nome_fantasia = 'Informe o Nome Fantasia da editora.';
                    }
                    break;
                case 4:
                    const cleanCnpj = (data.cnpj || '').replace(/\D/g, '');
                    if (cleanCnpj.length !== 14) {
                        newErrors.cnpj = 'Informe um CNPJ válido com 14 dígitos.';
                    }
                    break;
                case 5:
                    const repNameValidation = validateFullName(data.name);
                    if (!repNameValidation.valid) {
                        newErrors.name = repNameValidation.message;
                    }
                    break;
                case 6:
                    const editoraPhoneValidation = validateMobilePhone(data.phone);
                    if (!editoraPhoneValidation.valid) {
                        newErrors.phone = editoraPhoneValidation.message;
                    }
                    break;
                case 7:
                    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
                        newErrors.email = 'Informe um e-mail corporativo válido.';
                    } else if (data.email.toLowerCase() !== (data.email_confirmation || '').toLowerCase()) {
                        newErrors.email_confirmation = 'Os e-mails informados não conferem.';
                    }
                    break;
                case 8:
                    if (!data.password || data.password.length < 6) {
                        newErrors.password = 'A senha deve conter no mínimo 6 caracteres.';
                    } else if (data.password !== data.password_confirmation) {
                        newErrors.password_confirmation = 'As senhas não conferem.';
                    }
                    break;
                default:
                    break;
            }
        } else {
            switch (step) {
                case 1:
                    // Gatekeeper: sempre válido
                    break;
                case 2:
                    const nameValidation = validateFullName(data.name);
                    if (!nameValidation.valid) {
                        newErrors.name = nameValidation.message;
                    }
                    break;
                case 3:
                    const cleanCpf = (data.cpf || '').replace(/\D/g, '');
                    if (!cleanCpf) {
                        newErrors.cpf = 'Informe o seu CPF.';
                    } else if (cleanCpf.length !== 11 || !isValidCpf(cleanCpf)) {
                        newErrors.cpf = 'Informe um CPF válido com 11 dígitos.';
                    }
                    break;
                case 4:
                    if (!data.is_compositor && !data.is_singer && !data.is_producer && !data.is_manager) {
                        newErrors.roles = 'Selecione pelo menos uma área de atuação musical.';
                    }
                    break;
                case 5:
                    const phoneValidation = validateMobilePhone(data.phone);
                    if (!phoneValidation.valid) {
                        newErrors.phone = phoneValidation.message;
                    }
                    break;
                case 6:
                    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
                        newErrors.email = 'Informe um e-mail válido.';
                    } else if (data.email.toLowerCase() !== (data.email_confirmation || '').toLowerCase()) {
                        newErrors.email_confirmation = 'Os e-mails informados não conferem.';
                    }
                    break;
                case 7:
                    if (!data.password || data.password.length < 6) {
                        newErrors.password = 'A senha deve conter no mínimo 6 caracteres.';
                    } else if (data.password !== data.password_confirmation) {
                        newErrors.password_confirmation = 'As senhas não conferem.';
                    }
                    break;
                default:
                    break;
            }
        }

        setLocalErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNextStep = async () => {
        if (!validateStep(currentStep)) return;

        // Se estiver na etapa de CPF (Pessoa Física):
        if (!data.is_editora && currentStep === 3) {
            setIsSubmitting(true);
            setIsValidatingCpf(false); // NÃO ativa "Consultando Informações..." antes de verificar cadastro prévio

            const checkUrl = (typeof route === 'function' && route().has?.('hitmaker.dev.check-cpf')) 
                ? route('hitmaker.dev.check-cpf') 
                : '/auth/check-cpf';

            // 1. ANTES DE CONSULTAR A API EXTERNA: Valida se o usuário já está cadastrado no sistema
            try {
                await window.axios.post(checkUrl, { 
                    cpf: data.cpf,
                    check_registered_only: true
                }, {
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json',
                    }
                });
            } catch (err) {
                setIsSubmitting(false);
                setIsValidatingCpf(false);
                const resData = err.response?.data;
                const msg = resData?.message || resData?.errors?.cpf?.[0] || 'Este CPF já está cadastrado na plataforma.';
                setLocalErrors({ 
                    cpf: msg,
                    isRegistered: resData?.registered || false
                });
                return;
            }

            // 2. SOMENTE SE O USUÁRIO NÃO ESTIVER CADASTRADO: Ativa status e consulta a API externa DirectData
            setIsValidatingCpf(true);
            try {
                await window.axios.post(checkUrl, { 
                    cpf: data.cpf,
                    name: data.name
                }, {
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json',
                    }
                });
                setIsSubmitting(false);
                setIsValidatingCpf(false);
            } catch (err) {
                setIsSubmitting(false);
                setIsValidatingCpf(false);
                const resData = err.response?.data;
                if (resData?.inconsistent) {
                    setInconsistencyDetails({
                        message: resData.message || 'Existe inconsistência nos dados e por esse motivo o cadastro não poderá seguir para as próximas fases.',
                        details: resData.details || 'Se você acredita que foi um equívoco de validação das informações abra um chamado para contato@compositor.top informando o ocorrido. Que nosso time de especialistas irão dar tratativa.'
                    });
                    setShowInconsistencyModal(true);
                    return;
                }
                const msg = resData?.message || resData?.errors?.cpf?.[0] || 'Este CPF já está cadastrado na plataforma.';
                setLocalErrors({ 
                    cpf: msg,
                    isRegistered: resData?.registered || false
                });
                return;
            }
        }

        if (isLastStep) {
            handleSubmit();
        } else {
            setLocalErrors({});
            clearErrors();
            if (promoterComposer && currentStep === 2) {
                setCurrentStep(3); // Nome -> CPF
            } else if (promoterComposer && currentStep === 3) {
                setCurrentStep(5); // CPF -> WhatsApp (pula Perfis Artísticos)
            } else {
                setCurrentStep(prev => Math.min(prev + 1, totalSteps));
            }
        }
    };

    const handlePrevStep = () => {
        if (promoterComposer && currentStep === 5) {
            setLocalErrors({});
            clearErrors();
            setCurrentStep(3);
        } else if (promoterComposer && currentStep === 3) {
            setLocalErrors({});
            clearErrors();
            setCurrentStep(2);
        } else if (promoterComposer && currentStep <= 2) {
            onSwitch?.('login');
        } else if (isTargetSpecificRole && currentStep === 2) {
            onSwitch?.('login');
        } else if (currentStep > 1) {
            setLocalErrors({});
            clearErrors();
            setCurrentStep(prev => prev - 1);
        } else {
            onSwitch?.('login');
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleNextStep();
        }
    };

    const handleSubmit = (e) => {
        if (e) e.preventDefault();
        
        setIsSubmitting(true);
        clearErrors();
        setLocalErrors({});

        const url = route('hitmaker.dev.register') === '#' ? '/hitmaker/auth/register' : route('hitmaker.dev.register');
        
        window.axios.post(url, data, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json',
            }
        })
        .then(res => {
            setIsSubmitting(false);

            if (res.data.needs_profile_selection) {
                onSuccess?.(res.data);
                return;
            }

            if (res.data.redirect || res.headers['x-inertia-location']) {
                const target = res.data.redirect || res.headers['x-inertia-location'];
                window.location.href = target;
                return;
            }

            onSuccess?.(res.data);
        })
        .catch(err => {
            setIsSubmitting(false);
            if (err.response?.status === 409) {
                window.location.reload();
                return;
            }
            if (err.response?.status === 422) {
                if (err.response.data?.inconsistent) {
                    setInconsistencyDetails({
                        message: err.response.data.message || 'Existe inconsistência nos dados e por esse motivo o cadastro não poderá seguir para as próximas fases.',
                        details: err.response.data.details || 'Se você acredita que foi um equívoco de validação das informações abra um chamado para contato@compositor.top informando o ocorrido. Que nosso time de especialistas irão dar tratativa.'
                    });
                    setShowInconsistencyModal(true);
                    return;
                }
                const validationErrors = err.response.data.errors || {};
                Object.keys(validationErrors).forEach(key => {
                    setError(key, validationErrors[key][0]);
                });

                // Posiciona o usuário na etapa correspondente ao erro recebido do backend
                const errorKeys = Object.keys(validationErrors);
                if (errorKeys.length > 0) {
                    const firstErr = errorKeys[0];
                    if (data.is_editora) {
                        if (firstErr === 'razao_social') setCurrentStep(2);
                        else if (firstErr === 'nome_fantasia') setCurrentStep(3);
                        else if (firstErr === 'cnpj') setCurrentStep(4);
                        else if (firstErr === 'name') setCurrentStep(5);
                        else if (firstErr === 'phone') setCurrentStep(6);
                        else if (firstErr === 'email') setCurrentStep(7);
                        else if (firstErr === 'password') setCurrentStep(8);
                    } else {
                        if (firstErr === 'name') setCurrentStep(2);
                        else if (firstErr === 'cpf') setCurrentStep(3);
                        else if (firstErr === 'roles') setCurrentStep(4);
                        else if (firstErr === 'phone') setCurrentStep(5);
                        else if (firstErr === 'email') setCurrentStep(6);
                        else if (firstErr === 'password') setCurrentStep(7);
                    }
                }
            } else {
                console.error('Erro no registro:', err);
            }
        });
    };

    // Textos informativos de cada etapa
    const getStepInfo = () => {
        if (data.is_editora) {
            switch (currentStep) {
                case 1: return { label: '1 de 8 — Perfil de Editora' };
                case 2: return { label: '2 de 8 — Razão Social' };
                case 3: return { label: '3 de 8 — Nome Fantasia' };
                case 4: return { label: '4 de 8 — CNPJ da Empresa' };
                case 5: return { label: '5 de 8 — Responsável Legal' };
                case 6: return { label: '6 de 8 — WhatsApp Oficial' };
                case 7: return { label: '7 de 8 — E-mail Corporativo' };
                case 8: return { label: '8 de 8 — Senha de Acesso' };
                default: return { label: `${currentStep} de 8` };
            }
        } else if (promoterComposer) {
            switch (currentStep) {
                case 1:
                case 2: return { label: '1 de 5 — Seu Nome' };
                case 3: return { label: '2 de 5 — Seu CPF' };
                case 5: return { label: '3 de 5 — WhatsApp' };
                case 6: return { label: '4 de 5 — E-mail de Acesso' };
                case 7: return { label: '5 de 5 — Senha de Acesso' };
                default: return { label: 'Cadastro de Promoter' };
            }
        } else if (isTargetSpecificRole) {
            switch (currentStep) {
                case 1: return { label: '1 de 6 — Tipo de Cadastro' };
                case 2: return { label: isTargetCantor ? '1 de 6 — Cadastro de Cantor' : '1 de 6 — Cadastro de Produtor' };
                case 3: return { label: '2 de 6 — Seu CPF' };
                case 4: return { label: '3 de 6 — Seu Perfil Artístico' };
                case 5: return { label: '4 de 6 — WhatsApp' };
                case 6: return { label: '5 de 6 — E-mail de Acesso' };
                case 7: return { label: '6 de 6 — Senha de Acesso' };
                default: return { label: `${currentStep} de 6` };
            }
        } else {
            switch (currentStep) {
                case 1: return { label: '1 de 7 — Tipo de Cadastro' };
                case 2: return { label: '2 de 7 — Vamos começar!' };
                case 3: return { label: '3 de 7 — Seu CPF' };
                case 4: return { label: '4 de 7 — Seu Perfil Artístico' };
                case 5: return { label: '5 de 7 — WhatsApp' };
                case 6: return { label: '6 de 7 — E-mail de Acesso' };
                case 7: return { label: '7 de 7 — Senha de Acesso' };
                default: return { label: `${currentStep} de 7` };
            }
        }
    };

    const stepInfo = getStepInfo();
    const isPromoterFirstPhase = Boolean(promoterComposer && currentStep <= 2);

    return (
        <div className="w-full flex-1 flex flex-col relative z-10 font-['Outfit'] select-none">
            {/* BARRA DE NAVEGAÇÃO FIXA NO TOPO DO FLUXO: BOTÃO VOLTAR | TEXTO DA ETAPA | BOTÃO FECHAR + INDICADORES (Oculta na primeira fase do promoter) */}
            {!isPromoterFirstPhase && (
                <div className="w-full shrink-0 pb-4 mb-6 sm:mb-8 border-b border-[#e8e2f6]/80">
                    <div className="w-full flex items-center justify-between mb-3">
                        <button
                            type="button"
                            onClick={handlePrevStep}
                            className="w-10 h-10 rounded-full border-[1.5px] border-[#6e57ab] text-[#6e57ab] bg-white flex items-center justify-center hover:bg-[#6e57ab]/10 active:scale-95 transition-all cursor-pointer shadow-xs shrink-0"
                            title={currentStep === 1 || (promoterComposer && currentStep === 2) || (isTargetSpecificRole && currentStep === 2) ? "Voltar ao login" : "Etapa anterior"}
                        >
                            <i className="fas fa-arrow-left text-sm"></i>
                        </button>

                        <div className="flex-1 text-center px-2">
                            <span className="text-[13px] md:text-[14px] font-bold text-[#2a2143] tracking-tight">
                                {stepInfo.label}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={onClose || (() => { window.location.href = '/'; })}
                            className="w-10 h-10 rounded-full border-[1.5px] border-[#6e57ab] text-[#6e57ab] bg-white flex items-center justify-center hover:bg-[#6e57ab] hover:text-white active:scale-95 transition-all cursor-pointer shadow-xs shrink-0"
                            title="Fechar"
                        >
                            <i className="fas fa-times text-sm"></i>
                        </button>
                    </div>

                    {/* STEPPER DOTS (Indicadores de progresso) */}
                    <div className="w-full flex items-center justify-center gap-1.5">
                        {promoterComposer ? (
                            [2, 3, 5, 6, 7].map((stepNum) => {
                                const isActive = stepNum === currentStep;
                                const isCompleted = stepNum < currentStep;
                                return (
                                    <div 
                                        key={stepNum}
                                        className={`transition-all duration-300 rounded-full ${
                                            isActive 
                                                ? 'w-6 h-2 bg-[#6e57ab]' 
                                                : isCompleted 
                                                    ? 'w-2 h-2 bg-[#6e57ab]' 
                                                    : 'w-2 h-2 border border-slate-300 bg-white'
                                        }`}
                                    />
                                );
                            })
                        ) : isTargetSpecificRole ? (
                            [2, 3, 4, 5, 6, 7].map((stepNum) => {
                                const isActive = stepNum === currentStep;
                                const isCompleted = stepNum < currentStep;
                                return (
                                    <div 
                                        key={stepNum}
                                        className={`transition-all duration-300 rounded-full ${
                                            isActive 
                                                ? 'w-6 h-2 bg-[#6e57ab]' 
                                                : isCompleted 
                                                    ? 'w-2 h-2 bg-[#6e57ab]' 
                                                    : 'w-2 h-2 border border-slate-300 bg-white'
                                        }`}
                                    />
                                );
                            })
                        ) : (
                            Array.from({ length: totalSteps }).map((_, idx) => {
                                const stepNum = idx + 1;
                                const isActive = stepNum === currentStep;
                                const isCompleted = stepNum < currentStep;
                                return (
                                    <div 
                                        key={stepNum}
                                        className={`transition-all duration-300 rounded-full ${
                                            isActive 
                                                ? 'w-6 h-2 bg-[#6e57ab]' 
                                                : isCompleted 
                                                    ? 'w-2 h-2 bg-[#6e57ab]' 
                                                    : 'w-2 h-2 border border-slate-300 bg-white'
                                        }`}
                                    />
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {/* ÁREA DE CONTEÚDO SEMPRE ABAIXO DA NAVEGAÇÃO COM RESPIRO CONFORTÁVEL */}
            <div className="w-full flex-1 flex flex-col justify-center pt-1 sm:pt-2 pb-2">
                {/* CONVITE DE PROMOTER (SE APLICÁVEL) */}
                {promoterComposer && (
                    <div className={`${isPromoterFirstPhase ? 'mb-8 sm:mb-10' : 'mb-6 sm:mb-7 mt-0.5 sm:mt-1'} flex flex-col items-center w-full animate-in fade-in duration-300 font-['Outfit'] select-none`}>
                        {/* Ícone e Título Promoter (Exibido apenas na primeira fase do promoter, com espaçamento reduzido em 55px = 65px até o compositor) */}
                        {isPromoterFirstPhase && (
                            <div className="flex flex-col items-center text-center mb-[65px]">
                                <img 
                                    src="/images/icon-promoter.svg" 
                                    alt="Promoter" 
                                    className="w-[88px] sm:w-[98px] h-auto object-contain mb-1.5 select-none pointer-events-none" 
                                />
                                <h3 className="flex flex-col items-center text-center leading-tight">
                                    <span className="text-[16px] sm:text-[18px] font-normal tracking-[0.16em] text-[#8461ee] uppercase">
                                        CADASTRO DE
                                    </span>
                                    <span className="text-[21px] sm:text-[24px] font-black tracking-wider text-[#8461ee] uppercase mt-0.5">
                                        PROMOTER
                                    </span>
                                </h3>
                            </div>
                        )}

                        {/* Relação Compositor <-> Promoter (+20% de tamanho nas imagens/ícones) */}
                        <div className="w-full max-w-[365px] sm:max-w-[410px] mx-auto flex items-start justify-between px-1">
                            {/* Esquerda: Compositor (Nome Artístico 100% Visível) */}
                            <div className="flex flex-col items-center w-[120px] sm:w-[136px] flex-shrink-0 text-center">
                                <div className="h-[88px] sm:h-[98px] flex items-center justify-center">
                                    {promoterComposer.photo ? (
                                        <div className="w-[86px] h-[86px] sm:w-[96px] sm:h-[96px] rounded-full border-[2.5px] border-[#6b50d4] overflow-hidden shadow-[0_4px_16px_rgba(107,80,212,0.2)] bg-slate-100 flex-shrink-0">
                                            <img 
                                                src={promoterComposer.photo} 
                                                alt={promoterComposer.name} 
                                                className="w-full h-full object-cover" 
                                            />
                                        </div>
                                    ) : (
                                        <div className="w-[86px] h-[86px] sm:w-[96px] sm:h-[96px] rounded-full border-[2.5px] border-[#6b50d4] bg-[#f1edfc] flex items-center justify-center shadow-[0_4px_16px_rgba(107,80,212,0.2)] flex-shrink-0">
                                            <span className="text-2xl sm:text-3xl font-bold text-[#6b50d4]">
                                                {getInitials(promoterComposer.name)}
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <h4 className="text-[13px] sm:text-[14px] font-bold text-[#6b50d4] leading-tight mt-1.5 sm:mt-2 text-center break-words w-full" title={promoterComposer.name}>
                                    {promoterComposer.name}
                                </h4>
                                <span className="text-[10px] sm:text-[11px] font-bold text-[#6b50d4] tracking-wider uppercase mt-0.5">
                                    COMPOSITOR
                                </span>
                            </div>

                            {/* Centro: Ponte Handshake */}
                            <div className="flex-1 flex items-center justify-center h-[88px] sm:h-[98px] -mx-3 sm:-mx-4 min-w-0">
                                <img 
                                    src="/images/hand-promoter.svg" 
                                    alt="Parceria" 
                                    className="w-full max-h-[66px] sm:max-h-[78px] object-contain pointer-events-none select-none" 
                                />
                            </div>

                            {/* Direita: Promoter (+20% no ícone) */}
                            <div className="flex flex-col items-center w-[120px] sm:w-[136px] flex-shrink-0 text-center">
                                <div className="h-[88px] sm:h-[98px] flex items-center justify-center">
                                    <img 
                                        src="/images/promoter-cad.svg" 
                                        alt="Você Promoter" 
                                        className="w-[101px] sm:w-[113px] h-auto object-contain pointer-events-none select-none flex-shrink-0" 
                                    />
                                </div>
                                <h4 className="text-[13px] sm:text-[14px] font-bold text-[#6b50d4] leading-tight mt-1.5 sm:mt-2 w-full">
                                    Você
                                </h4>
                                <span className="text-[10px] sm:text-[11px] font-bold text-[#6b50d4] tracking-wider uppercase mt-0.5">
                                    PROMOTER
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* FORMULÁRIO DO WIZARD */}
                <form onSubmit={(e) => { e.preventDefault(); handleNextStep(); }} className="w-full">
                
                {/* ────────────────────────────────────────────────────────
                    ETAPA 1 (COMUM): VOCÊ É UMA EDITORA MUSICAL?
                   ──────────────────────────────────────────────────────── */}
                {currentStep === 1 && (
                    <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                        <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                            Você é uma editora musical?
                        </h2>
                        <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                            Selecione o tipo de conta que melhor descreve você para personalizarmos sua experiência na plataforma.
                        </p>

                        <div className="space-y-3 w-full">
                            {/* OPÇÃO 1: SIM (EDITORA MUSICAL) */}
                            <div 
                                onClick={() => handleSelectRoleType(true)}
                                className={`w-full p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5 select-none ${
                                    data.is_editora 
                                        ? 'border-[#7c3aed] bg-purple-50/70 shadow-sm ring-2 ring-[#7c3aed]/10' 
                                        : 'border-slate-200 bg-white hover:border-purple-300 hover:bg-slate-50/60'
                                }`}
                            >
                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg flex-shrink-0 transition-colors ${
                                    data.is_editora 
                                        ? 'bg-[#7c3aed] text-white shadow-sm' 
                                        : 'bg-purple-100/80 text-[#7c3aed]'
                                }`}>
                                    <i className="fas fa-building"></i>
                                </div>
                                <div className="flex-1 text-left">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-[15px] text-[#1e1b4b]">
                                            Sim, sou uma Editora Musical
                                        </span>
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                                            data.is_editora 
                                                ? 'border-[#7c3aed] bg-[#7c3aed] text-white' 
                                                : 'border-slate-300 bg-white'
                                        }`}>
                                            {data.is_editora && <i className="fas fa-check text-[10px]"></i>}
                                        </div>
                                    </div>
                                    <p className="text-[12px] text-slate-500 mt-1 leading-relaxed">
                                        Pessoa Jurídica (PJ) para gestão de catálogo, licenciamento de obras e contratos fonográficos.
                                    </p>
                                </div>
                            </div>

                            {/* OPÇÃO 2: NÃO (ARTISTA / COMPOSITOR) */}
                            <div 
                                onClick={() => handleSelectRoleType(false)}
                                className={`w-full p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5 select-none ${
                                    !data.is_editora 
                                        ? 'border-[#7c3aed] bg-purple-50/70 shadow-sm ring-2 ring-[#7c3aed]/10' 
                                        : 'border-slate-200 bg-white hover:border-purple-300 hover:bg-slate-50/60'
                                }`}
                            >
                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-lg flex-shrink-0 transition-colors ${
                                    !data.is_editora 
                                        ? 'bg-[#7c3aed] text-white shadow-sm' 
                                        : 'bg-purple-100/80 text-[#7c3aed]'
                                }`}>
                                    <i className="fas fa-guitar"></i>
                                </div>
                                <div className="flex-1 text-left">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-[15px] text-[#1e1b4b]">
                                            Não, sou Artista / Compositor
                                        </span>
                                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                                            !data.is_editora 
                                                ? 'border-[#7c3aed] bg-[#7c3aed] text-white' 
                                                : 'border-slate-300 bg-white'
                                        }`}>
                                            {!data.is_editora && <i className="fas fa-check text-[10px]"></i>}
                                        </div>
                                    </div>
                                    <p className="text-[12px] text-slate-500 mt-1 leading-relaxed">
                                        Compositores, cantores, intérpretes e produtores musicais independentes.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ────────────────────────────────────────────────────────
                    FLUXO B: NÃO EDITORA (ARTISTA / COMPOSITOR) - 7 ETAPAS
                   ──────────────────────────────────────────────────────── */}
                {!data.is_editora && (
                    <>
                        {/* ETAPA 2: NOME COMPLETO */}
                        {currentStep === 2 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                {isTargetCantor && (
                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-100/80 text-[#7c3aed] rounded-full text-[12px] font-bold mb-3 self-start">
                                        <i className="fas fa-microphone text-[11px]"></i>
                                        <span>Perfil Selecionado: Cantor / Intérprete</span>
                                    </div>
                                )}
                                {isTargetProdutor && (
                                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-100/80 text-[#7c3aed] rounded-full text-[12px] font-bold mb-3 self-start">
                                        <i className="fas fa-sliders-h text-[11px]"></i>
                                        <span>Perfil Selecionado: Produtor Musical</span>
                                    </div>
                                )}
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é o seu nome completo?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Informe seu nome completo exatamente igual ao que consta no seu documento de identidade.
                                </p>

                                <div className="relative w-full">
                                    <i className="fas fa-user absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                    <input 
                                        ref={activeInputRef}
                                        type="text"
                                        value={data.name}
                                        onChange={e => {
                                            setLocalErrors(prev => ({ ...prev, name: null }));
                                            setData('name', capitalizeProperName(e.target.value));
                                        }}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Nome completo"
                                        autoComplete="name"
                                        className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                    />
                                </div>
                                {(localErrors.name || errors.name) && (
                                    <p className="text-[12px] font-bold text-rose-500 px-5 mt-2 animate-in fade-in duration-200">
                                        {localErrors.name || errors.name}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* ETAPA 3: CPF (PESSOA FÍSICA) */}
                        {currentStep === 3 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é o seu CPF?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Necessário para identificação única do titular das obras, contratos e direitos autorais.
                                </p>

                                <div className="relative w-full">
                                    <i className="fas fa-id-card absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                    <input 
                                        ref={activeInputRef}
                                        type="text"
                                        value={data.cpf}
                                        onChange={e => {
                                            setLocalErrors(prev => ({ ...prev, cpf: null }));
                                            setData('cpf', formatCpf(e.target.value));
                                        }}
                                        onKeyDown={handleKeyDown}
                                        placeholder="000.000.000-00"
                                        maxLength={14}
                                        inputMode="numeric"
                                        className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                    />
                                </div>
                                {isValidatingCpf && (
                                    <div className="flex items-center gap-2.5 px-4 py-2.5 mt-3 bg-purple-50 border border-purple-200/80 rounded-2xl text-[#7c3aed] text-[13px] font-semibold animate-pulse">
                                        <div className="w-4 h-4 border-2 border-[#7c3aed]/30 border-t-[#7c3aed] rounded-full animate-spin"></div>
                                        <span>Consultando Informações...</span>
                                    </div>
                                )}
                                {(localErrors.cpf || errors.cpf) && (
                                    <div className="mt-2 animate-in fade-in duration-200">
                                        <p className="text-[12px] font-bold text-rose-500 px-5">
                                            {localErrors.cpf || errors.cpf}
                                        </p>
                                        {localErrors.isRegistered && (
                                            <div className="px-5 mt-2 flex items-center">
                                                <button
                                                    type="button"
                                                    onClick={() => onSwitch?.('login')}
                                                    className="text-[12px] font-bold text-[#7c3aed] hover:underline flex items-center gap-1.5 cursor-pointer bg-purple-50 hover:bg-purple-100/70 px-3 py-1.5 rounded-full transition-all border border-purple-200/60"
                                                >
                                                    <i className="fas fa-right-to-bracket text-[11px]"></i>
                                                    <span>Você já tem uma conta! Clique aqui para entrar</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ETAPA 4: PERFIS MUSICAIS */}
                        {currentStep === 4 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Como você atua na música?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Selecione uma ou mais opções para personalizarmos os recursos da plataforma.
                                </p>

                                <div className="space-y-2.5 w-full">
                                    {/* COMPOSITOR */}
                                    <div 
                                        onClick={() => toggleRole('is_compositor')}
                                        className={`w-full p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3.5 select-none ${
                                            data.is_compositor 
                                                ? 'border-[#7c3aed] bg-purple-50/70 shadow-xs ring-1 ring-[#7c3aed]/10' 
                                                : 'border-slate-200 bg-white hover:border-purple-300'
                                        }`}
                                    >
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base flex-shrink-0 ${
                                            data.is_compositor ? 'bg-[#7c3aed] text-white' : 'bg-purple-100/70 text-[#7c3aed]'
                                        }`}>
                                            <i className="fas fa-feather-pointed"></i>
                                        </div>
                                        <div className="flex-1 text-left">
                                            <p className="font-bold text-[15px] text-[#1e1b4b]">Compositor</p>
                                            <p className="text-[12px] text-slate-500">Crio letras, melodias ou harmonias</p>
                                        </div>
                                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                                            data.is_compositor ? 'border-[#7c3aed] bg-[#7c3aed] text-white' : 'border-slate-300 bg-white'
                                        }`}>
                                            {data.is_compositor && <i className="fas fa-check text-[10px]"></i>}
                                        </div>
                                    </div>

                                    {/* CANTOR */}
                                    <div 
                                        onClick={() => toggleRole('is_singer')}
                                        className={`w-full p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3.5 select-none ${
                                            data.is_singer 
                                                ? 'border-[#7c3aed] bg-purple-50/70 shadow-xs ring-1 ring-[#7c3aed]/10' 
                                                : 'border-slate-200 bg-white hover:border-purple-300'
                                        }`}
                                    >
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base flex-shrink-0 ${
                                            data.is_singer ? 'bg-[#7c3aed] text-white' : 'bg-purple-100/70 text-[#7c3aed]'
                                        }`}>
                                            <i className="fas fa-microphone-lines"></i>
                                        </div>
                                        <div className="flex-1 text-left">
                                            <p className="font-bold text-[15px] text-[#1e1b4b]">Cantor / Intérprete</p>
                                            <p className="text-[12px] text-slate-500">Gravo vocais e interpreto canções</p>
                                        </div>
                                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                                            data.is_singer ? 'border-[#7c3aed] bg-[#7c3aed] text-white' : 'border-slate-300 bg-white'
                                        }`}>
                                            {data.is_singer && <i className="fas fa-check text-[10px]"></i>}
                                        </div>
                                    </div>

                                    {/* PRODUTOR MUSICAL */}
                                    <div 
                                        onClick={() => toggleRole('is_producer')}
                                        className={`w-full p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3.5 select-none ${
                                            data.is_producer 
                                                ? 'border-[#7c3aed] bg-purple-50/70 shadow-xs ring-1 ring-[#7c3aed]/10' 
                                                : 'border-slate-200 bg-white hover:border-purple-300'
                                        }`}
                                    >
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base flex-shrink-0 ${
                                            data.is_producer ? 'bg-[#7c3aed] text-white' : 'bg-purple-100/70 text-[#7c3aed]'
                                        }`}>
                                            <i className="fas fa-sliders"></i>
                                        </div>
                                        <div className="flex-1 text-left">
                                            <p className="font-bold text-[15px] text-[#1e1b4b]">Produtor Musical</p>
                                            <p className="text-[12px] text-slate-500">Arranjos, gravação, mixagem e beats</p>
                                        </div>
                                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                                            data.is_producer ? 'border-[#7c3aed] bg-[#7c3aed] text-white' : 'border-slate-300 bg-white'
                                        }`}>
                                            {data.is_producer && <i className="fas fa-check text-[10px]"></i>}
                                        </div>
                                    </div>
                                </div>
                                {localErrors.roles && (
                                    <p className="text-[12px] font-bold text-rose-500 px-2 mt-2 animate-in fade-in duration-200">
                                        {localErrors.roles}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* ETAPA 5: WHATSAPP */}
                        {currentStep === 5 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é o seu WhatsApp?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Usaremos este contato para suporte e notificações importantes sobre suas obras.
                                </p>

                                <div className="relative w-full" onKeyDown={handleKeyDown}>
                                    <PhoneInput 
                                        value={data.phone}
                                        onChange={val => {
                                            setLocalErrors(prev => ({ ...prev, phone: null }));
                                            setData('phone', val.toLowerCase());
                                        }}
                                        hasError={Boolean(localErrors.phone || errors.phone)}
                                        hideErrorText={true}
                                        placeholder="DDD + Telefone / WhatsApp"
                                        autoComplete="tel"
                                        className="bg-white text-slate-800 rounded-full border border-purple-200/80 shadow-xs"
                                    />
                                </div>
                                {(localErrors.phone || errors.phone) && (
                                    <p className="text-[12px] font-bold text-rose-500 px-5 mt-2 animate-in fade-in duration-200">
                                        {localErrors.phone || errors.phone}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* ETAPA 6: E-MAIL */}
                        {currentStep === 6 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é o seu e-mail?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Informe seu e-mail de acesso e confirme para evitar erros de digitação.
                                </p>

                                <div className="space-y-3 w-full">
                                    <div className="relative w-full">
                                        <i className="fas fa-envelope absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                        <input 
                                            ref={activeInputRef}
                                            type="email"
                                            value={data.email}
                                            onChange={e => {
                                                setLocalErrors(prev => ({ ...prev, email: null }));
                                                setData('email', e.target.value.toLowerCase());
                                            }}
                                            onKeyDown={handleKeyDown}
                                            placeholder="Seu e-mail"
                                            autoComplete="email"
                                            className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                        />
                                    </div>
                                    {(localErrors.email || errors.email) && (
                                        <p className="text-[12px] font-bold text-rose-500 px-5 mt-1 animate-in fade-in duration-200">
                                            {localErrors.email || errors.email}
                                        </p>
                                    )}

                                    <div className="relative w-full">
                                        <i className="fas fa-envelope-circle-check absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                        <input 
                                            type="email"
                                            value={data.email_confirmation}
                                            onChange={e => {
                                                setLocalErrors(prev => ({ ...prev, email_confirmation: null }));
                                                setData('email_confirmation', e.target.value.toLowerCase());
                                            }}
                                            onKeyDown={handleKeyDown}
                                            placeholder="Confirmar e-mail"
                                            autoComplete="email"
                                            className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                        />
                                    </div>
                                    {localErrors.email_confirmation && (
                                        <p className="text-[12px] font-bold text-rose-500 px-5 mt-1 animate-in fade-in duration-200">
                                            {localErrors.email_confirmation}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ETAPA 7: SENHA & TERMOS */}
                        {currentStep === 7 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Crie sua senha de acesso
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Escolha uma senha forte para proteger suas obras e direitos autorais.
                                </p>

                                <div className="space-y-3 w-full">
                                    <div className="relative w-full">
                                        <i className="fas fa-lock absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                        <input 
                                            ref={activeInputRef}
                                            type={showPassword ? "text" : "password"}
                                            value={data.password}
                                            onChange={e => {
                                                setLocalErrors(prev => ({ ...prev, password: null }));
                                                setData('password', e.target.value);
                                            }}
                                            onFocus={() => setShowStrength(true)}
                                            onBlur={() => setShowStrength(false)}
                                            onKeyDown={handleKeyDown}
                                            placeholder="Senha (mínimo 6 caracteres)"
                                            autoComplete="new-password"
                                            className="w-full h-[54px] pl-13 pr-12 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors bg-transparent border-none p-1 cursor-pointer"
                                        >
                                            <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                                        </button>

                                        <PasswordStrength password={data.password} visible={showStrength} />
                                    </div>
                                    {(localErrors.password || errors.password) && (
                                        <p className="text-[12px] font-bold text-rose-500 px-5 mt-1 animate-in fade-in duration-200">
                                            {localErrors.password || errors.password}
                                        </p>
                                    )}

                                    <div className="relative w-full">
                                        <i className="fas fa-shield-halved absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                        <input 
                                            type={showConfirmPassword ? "text" : "password"}
                                            value={data.password_confirmation}
                                            onChange={e => {
                                                setLocalErrors(prev => ({ ...prev, password_confirmation: null }));
                                                setData('password_confirmation', e.target.value);
                                            }}
                                            onKeyDown={handleKeyDown}
                                            placeholder="Repetir Senha"
                                            autoComplete="new-password"
                                            className="w-full h-[54px] pl-13 pr-12 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors bg-transparent border-none p-1 cursor-pointer"
                                        >
                                            <i className={`fas ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                                        </button>
                                    </div>
                                    {(localErrors.password_confirmation || errors.password_confirmation) && (
                                        <p className="text-[12px] font-bold text-rose-500 px-5 mt-1 animate-in fade-in duration-200">
                                            {localErrors.password_confirmation || errors.password_confirmation}
                                        </p>
                                    )}

                                    <p className="text-[12px] text-slate-400 font-medium mt-3 text-center leading-relaxed">
                                        Os Termos de Uso e a Política de Privacidade serão apresentados na próxima etapa.
                                    </p>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* ────────────────────────────────────────────────────────
                    FLUXO A: EDITORA MUSICAL (PJ) - 8 ETAPAS DEDICADAS
                    Cada campo vira uma fase com ícone ilustrado e texto explicativo.
                   ──────────────────────────────────────────────────────── */}
                {data.is_editora && (
                    <>
                        {/* EDITORA ETAPA 2: RAZÃO SOCIAL */}
                        {currentStep === 2 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-100 to-indigo-100 border border-purple-200/80 flex items-center justify-center text-[#6e57ab] text-2xl shadow-xs mb-3">
                                    <i className="fas fa-building"></i>
                                </div>
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é a Razão Social da editora?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Informe a denominação oficial registrada na Receita Federal e constante no contrato social ou cartão CNPJ da empresa.
                                </p>

                                <div className="relative w-full">
                                    <i className="fas fa-building absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                    <input 
                                        ref={activeInputRef}
                                        type="text"
                                        value={data.razao_social}
                                        onChange={e => {
                                            setLocalErrors(prev => ({ ...prev, razao_social: null }));
                                            setData('razao_social', e.target.value);
                                        }}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Ex: Sonora Edições Musicais Ltda"
                                        className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                    />
                                </div>
                                {(localErrors.razao_social || errors.razao_social) && (
                                    <p className="text-[12px] font-bold text-rose-500 px-5 mt-2 animate-in fade-in duration-200">
                                        {localErrors.razao_social || errors.razao_social}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* EDITORA ETAPA 3: NOME FANTASIA */}
                        {currentStep === 3 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-100 to-indigo-100 border border-purple-200/80 flex items-center justify-center text-[#6e57ab] text-2xl shadow-xs mb-3">
                                    <i className="fas fa-store"></i>
                                </div>
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é o Nome Fantasia?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Este é o nome comercial ou marca pelo qual sua editora musical é reconhecida no mercado fonográfico e pelos compositores.
                                </p>

                                <div className="relative w-full">
                                    <i className="fas fa-store absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                    <input 
                                        ref={activeInputRef}
                                        type="text"
                                        value={data.nome_fantasia}
                                        onChange={e => {
                                            setLocalErrors(prev => ({ ...prev, nome_fantasia: null }));
                                            setData('nome_fantasia', e.target.value);
                                        }}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Ex: Sonora Edições"
                                        className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                    />
                                </div>
                                {(localErrors.nome_fantasia || errors.nome_fantasia) && (
                                    <p className="text-[12px] font-bold text-rose-500 px-5 mt-2 animate-in fade-in duration-200">
                                        {localErrors.nome_fantasia || errors.nome_fantasia}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* EDITORA ETAPA 4: CNPJ */}
                        {currentStep === 4 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-100 to-indigo-100 border border-purple-200/80 flex items-center justify-center text-[#6e57ab] text-2xl shadow-xs mb-3">
                                    <i className="fas fa-id-card"></i>
                                </div>
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é o CNPJ da editora?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Utilizaremos o CNPJ para emissão e validação jurídica de contratos societários, cessões de direitos e repasse de direitos autorais.
                                </p>

                                <div className="relative w-full">
                                    <i className="fas fa-id-card absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                    <input 
                                        ref={activeInputRef}
                                        type="text"
                                        value={data.cnpj}
                                        onChange={e => {
                                            setLocalErrors(prev => ({ ...prev, cnpj: null }));
                                            setData('cnpj', formatCnpj(e.target.value));
                                        }}
                                        onKeyDown={handleKeyDown}
                                        placeholder="00.000.000/0000-00"
                                        maxLength={18}
                                        className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                    />
                                </div>
                                {(localErrors.cnpj || errors.cnpj) && (
                                    <p className="text-[12px] font-bold text-rose-500 px-5 mt-2 animate-in fade-in duration-200">
                                        {localErrors.cnpj || errors.cnpj}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* EDITORA ETAPA 5: RESPONSÁVEL LEGAL */}
                        {currentStep === 5 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-100 to-indigo-100 border border-purple-200/80 flex items-center justify-center text-[#6e57ab] text-2xl shadow-xs mb-3">
                                    <i className="fas fa-user-tie"></i>
                                </div>
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Quem é o Responsável Legal?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Nome completo do sócio-administrador, diretor ou procurador legalmente autorizado a assinar contratos e responder pela editora.
                                </p>

                                <div className="relative w-full">
                                    <i className="fas fa-user-tie absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                    <input 
                                        ref={activeInputRef}
                                        type="text"
                                        value={data.name}
                                        onChange={e => {
                                            setLocalErrors(prev => ({ ...prev, name: null }));
                                            setData('name', capitalizeProperName(e.target.value));
                                        }}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Nome completo do responsável"
                                        autoComplete="name"
                                        className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                    />
                                </div>
                                {(localErrors.name || errors.name) && (
                                    <p className="text-[12px] font-bold text-rose-500 px-5 mt-2 animate-in fade-in duration-200">
                                        {localErrors.name || errors.name}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* EDITORA ETAPA 6: WHATSAPP OFICIAL */}
                        {currentStep === 6 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-100 to-indigo-100 border border-purple-200/80 flex items-center justify-center text-[#6e57ab] text-2xl shadow-xs mb-3">
                                    <i className="fab fa-whatsapp"></i>
                                </div>
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é o WhatsApp da editora?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Canal direto corporativo para comunicados contratuais urgentes, alinhamentos e suporte prioritário da plataforma.
                                </p>

                                <div className="relative w-full" onKeyDown={handleKeyDown}>
                                    <PhoneInput 
                                        value={data.phone}
                                        onChange={val => {
                                            setLocalErrors(prev => ({ ...prev, phone: null }));
                                            setData('phone', val.toLowerCase());
                                        }}
                                        hasError={Boolean(localErrors.phone || errors.phone)}
                                        hideErrorText={true}
                                        placeholder="DDD + WhatsApp Institucional"
                                        autoComplete="tel"
                                        className="bg-white text-slate-800 rounded-full border border-purple-200/80 shadow-xs"
                                    />
                                </div>
                                {(localErrors.phone || errors.phone) && (
                                    <p className="text-[12px] font-bold text-rose-500 px-5 mt-2 animate-in fade-in duration-200">
                                        {localErrors.phone || errors.phone}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* EDITORA ETAPA 7: E-MAIL CORPORATIVO */}
                        {currentStep === 7 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-100 to-indigo-100 border border-purple-200/80 flex items-center justify-center text-[#6e57ab] text-2xl shadow-xs mb-3">
                                    <i className="fas fa-envelope-open-text"></i>
                                </div>
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Qual é o e-mail corporativo?
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Endereço eletrônico oficial para acesso ao painel da editora, notificações jurídicas e envio de contratos assinados.
                                </p>

                                <div className="space-y-3 w-full">
                                    <div className="relative w-full">
                                        <i className="fas fa-envelope absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                        <input 
                                            ref={activeInputRef}
                                            type="email"
                                            value={data.email}
                                            onChange={e => {
                                                setLocalErrors(prev => ({ ...prev, email: null }));
                                                setData('email', e.target.value.toLowerCase());
                                            }}
                                            onKeyDown={handleKeyDown}
                                            placeholder="contato@suaeditora.com.br"
                                            autoComplete="email"
                                            className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                        />
                                    </div>
                                    {(localErrors.email || errors.email) && (
                                        <p className="text-[12px] font-bold text-rose-500 px-5 mt-1 animate-in fade-in duration-200">
                                            {localErrors.email || errors.email}
                                        </p>
                                    )}

                                    <div className="relative w-full">
                                        <i className="fas fa-envelope-circle-check absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                        <input 
                                            type="email"
                                            value={data.email_confirmation}
                                            onChange={e => {
                                                setLocalErrors(prev => ({ ...prev, email_confirmation: null }));
                                                setData('email_confirmation', e.target.value.toLowerCase());
                                            }}
                                            onKeyDown={handleKeyDown}
                                            placeholder="Confirmar e-mail corporativo"
                                            autoComplete="email"
                                            className="w-full h-[54px] pl-13 pr-5 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                        />
                                    </div>
                                    {localErrors.email_confirmation && (
                                        <p className="text-[12px] font-bold text-rose-500 px-5 mt-1 animate-in fade-in duration-200">
                                            {localErrors.email_confirmation}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* EDITORA ETAPA 8: SENHA & TERMOS */}
                        {currentStep === 8 && (
                            <div className="w-full flex flex-col animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-100 to-indigo-100 border border-purple-200/80 flex items-center justify-center text-[#6e57ab] text-2xl shadow-xs mb-3">
                                    <i className="fas fa-shield-halved"></i>
                                </div>
                                <h2 className="text-[22px] md:text-[25px] font-bold text-[#1e1b4b] leading-tight">
                                    Crie sua senha de acesso
                                </h2>
                                <p className="text-[13px] md:text-[14px] text-slate-500 mt-1 mb-5 leading-relaxed font-normal">
                                    Defina uma senha segura para proteger o catálogo musical, minutas de contratos e informações societárias da sua editora.
                                </p>

                                <div className="space-y-3 w-full">
                                    <div className="relative w-full">
                                        <i className="fas fa-lock absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                        <input 
                                            ref={activeInputRef}
                                            type={showPassword ? "text" : "password"}
                                            value={data.password}
                                            onChange={e => {
                                                setLocalErrors(prev => ({ ...prev, password: null }));
                                                setData('password', e.target.value);
                                            }}
                                            onFocus={() => setShowStrength(true)}
                                            onBlur={() => setShowStrength(false)}
                                            onKeyDown={handleKeyDown}
                                            placeholder="Senha (mínimo 6 caracteres)"
                                            autoComplete="new-password"
                                            className="w-full h-[54px] pl-13 pr-12 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors bg-transparent border-none p-1 cursor-pointer"
                                        >
                                            <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                                        </button>

                                        <PasswordStrength password={data.password} visible={showStrength} />
                                    </div>
                                    {(localErrors.password || errors.password) && (
                                        <p className="text-[12px] font-bold text-rose-500 px-5 mt-1 animate-in fade-in duration-200">
                                            {localErrors.password || errors.password}
                                        </p>
                                    )}

                                    <div className="relative w-full">
                                        <i className="fas fa-shield-halved absolute left-5 top-1/2 -translate-y-1/2 text-[#7c3aed] text-base pointer-events-none opacity-80"></i>
                                        <input 
                                            type={showConfirmPassword ? "text" : "password"}
                                            value={data.password_confirmation}
                                            onChange={e => {
                                                setLocalErrors(prev => ({ ...prev, password_confirmation: null }));
                                                setData('password_confirmation', e.target.value);
                                            }}
                                            onKeyDown={handleKeyDown}
                                            placeholder="Repetir Senha"
                                            autoComplete="new-password"
                                            className="w-full h-[54px] pl-13 pr-12 border border-purple-200/80 rounded-full focus:border-[#7c3aed] focus:ring-4 focus:ring-purple-500/10 outline-none transition-all font-bold text-[15px] bg-white text-slate-800 placeholder:font-normal placeholder:text-slate-400 shadow-xs"
                                        />
                                        <button 
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600 transition-colors bg-transparent border-none p-1 cursor-pointer"
                                        >
                                            <i className={`fas ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                                        </button>
                                    </div>
                                    {(localErrors.password_confirmation || errors.password_confirmation) && (
                                        <p className="text-[12px] font-bold text-rose-500 px-5 mt-1 animate-in fade-in duration-200">
                                            {localErrors.password_confirmation || errors.password_confirmation}
                                        </p>
                                    )}

                                    <p className="text-[12px] text-slate-400 font-medium mt-3 text-center leading-relaxed">
                                        Os Termos de Uso e a Política de Privacidade serão apresentados na próxima etapa.
                                    </p>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* ────────────────────────────────────────────────────────
                    BOTÕES DE AÇÃO: LAYOUT DESKTOP E MOBILE
                   ──────────────────────────────────────────────────────── */}
                {/* Desktop (Lado a Lado: Voltar à esquerda, Continuar à direita) */}
                <div className="hidden sm:flex items-center justify-between w-full mt-7 gap-3">
                    <button
                        type="button"
                        onClick={handlePrevStep}
                        className="h-[48px] px-8 rounded-full border-[1.5px] border-[#7c3aed] text-[#7c3aed] font-bold text-[15px] bg-white hover:bg-purple-50 active:scale-95 transition-all cursor-pointer"
                    >
                        {currentStep === 1 || (promoterComposer && currentStep === 2) || (isTargetSpecificRole && currentStep === 2) ? 'Já tenho conta' : 'Voltar'}
                    </button>

                    <button
                        type="button"
                        onClick={handleNextStep}
                        disabled={isSubmitting}
                        className="h-[48px] px-8 rounded-full bg-gradient-to-r from-[#6019ea] to-[#7c3aed] text-white font-bold text-[15px] shadow-md shadow-purple-600/20 hover:shadow-lg hover:shadow-purple-600/30 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? (
                            <div className="flex items-center gap-2">
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                {isValidatingCpf && <span>Consultando Informações...</span>}
                            </div>
                        ) : (
                            <>
                                <span>{isLastStep ? (data.is_editora ? 'Concluir Cadastro' : 'Cadastrar Agora') : 'Continuar'}</span>
                                <i className="fas fa-arrow-right text-xs"></i>
                            </>
                        )}
                    </button>
                </div>

                {/* Mobile (Empilhado: Continuar em cima, Voltar/Já tenho conta embaixo) */}
                <div className="flex sm:hidden flex-col w-full mt-6 gap-2.5">
                    <button
                        type="button"
                        onClick={handleNextStep}
                        disabled={isSubmitting}
                        className="w-full h-[50px] rounded-full bg-gradient-to-r from-[#6019ea] to-[#7c3aed] text-white font-bold text-[16px] shadow-md shadow-purple-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {isSubmitting ? (
                            <div className="flex items-center gap-2">
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                {isValidatingCpf && <span>Consultando Informações...</span>}
                            </div>
                        ) : (
                            <>
                                <span>{isLastStep ? (data.is_editora ? 'Concluir Cadastro' : 'Cadastrar Agora') : 'Continuar'}</span>
                                <i className="fas fa-arrow-right text-xs"></i>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={handlePrevStep}
                        className="w-full h-[50px] rounded-full border-[1.5px] border-[#7c3aed] text-[#7c3aed] font-bold text-[15px] bg-white hover:bg-purple-50 active:scale-95 transition-all cursor-pointer"
                    >
                        {currentStep === 1 || (promoterComposer && currentStep === 2) || (isTargetSpecificRole && currentStep === 2) ? 'Já tenho conta' : 'Voltar'}
                    </button>
                </div>
            </form>

            {/* Modal de Inconsistência nos Dados e Abertura de Chamado */}
            <InconsistencySupportModal
                isOpen={showInconsistencyModal}
                onClose={() => setShowInconsistencyModal(false)}
                userName={data.name}
                userCpf={data.cpf}
                userEmail={data.email}
            />
            </div>
        </div>
    );
}

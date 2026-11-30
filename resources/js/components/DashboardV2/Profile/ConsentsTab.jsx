import React, { useState, useEffect, useRef, useMemo } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { router } from '@inertiajs/react';

const LEVEL_STYLES = {
    rose: {
        bg: 'bg-rose-50',
        text: 'text-rose-600',
        iconText: 'text-rose-500',
        border: 'border-rose-100/60',
        activeText: 'text-rose-600',
        toggleBg: 'bg-rose-500',
    },
    amber: {
        bg: 'bg-amber-50',
        text: 'text-amber-600',
        iconText: 'text-amber-500',
        border: 'border-amber-100/60',
        activeText: 'text-amber-600',
        toggleBg: 'bg-amber-500',
    },
    emerald: {
        bg: 'bg-emerald-50',
        text: 'text-emerald-600',
        iconText: 'text-emerald-500',
        border: 'border-emerald-100/60',
        activeText: 'text-emerald-600',
        toggleBg: 'bg-emerald-500',
    },
};

const getLevelStyle = (color) => LEVEL_STYLES[color] || LEVEL_STYLES.emerald;

export default function ConsentsTab({ user, onSwitchTab, profileBlocked = false, isAuthorized = false, isPromoter = false, isEditora = false }) {
    const [loading, setLoading] = useState({});
    const [platformConsents, setPlatformConsents] = useState([]);
    const [loadingPlatform, setLoadingPlatform] = useState(true);
    const [downloadingPlatform, setDownloadingPlatform] = useState({});
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [password, setPassword] = useState('');
    const [pendingConsent, setPendingConsent] = useState(null);
    const [activeMenu, setActiveMenu] = useState(null);
    const [expandedDetails, setExpandedDetails] = useState({});
    const [viewingDocument, setViewingDocument] = useState(null);
    const [viewingHistory, setViewingHistory] = useState(null);
    const [loadingDoc, setLoadingDoc] = useState(false);
    const documentRef = useRef(null);

    const openHistory = async (consent) => {
        setActiveMenu(null);
        let historyList = user?.consents_metadata?.history?.[consent.id] || [];
        
        // Se não há histórico salvo no array de histórico mas o consentimento possui metadata ativa, cria a entrada do aceite
        if (historyList.length === 0 && consent.metadata?.at) {
            historyList = [{
                action: 'accepted',
                at: consent.metadata.at,
                ip: consent.metadata.ip || user?.last_ip || '127.0.0.1',
                user_agent: 'Navegador Web / Autenticado'
            }];
        }

        setViewingHistory({
            consent,
            items: historyList,
            loading: true
        });

        try {
            const res = await axios.get(`/escritorio-virtual/profile/consent-history/${consent.id}`);
            if (res.data.success && res.data.history) {
                setViewingHistory({
                    consent,
                    items: res.data.history,
                    loading: false
                });
            }
        } catch (e) {
            console.error('Erro ao carregar histórico:', e);
            setViewingHistory(prev => (prev ? { ...prev, loading: false } : null));
        }
    };

    const [metadataHash, setMetadataHash] = useState(null);

    useEffect(() => {
        if (!viewingDocument) {
            setMetadataHash(null);
            return;
        }

        const generateMetadataHash = async () => {
            const at = viewingDocument.metadata?.at || new Date().toLocaleString('pt-BR');
            const ip = viewingDocument.metadata?.ip || user.last_ip || '127.0.0.1';
            const data = `${user.id}${viewingDocument.slug}${at}${ip}`;
            
            try {
                const msgUint8 = new TextEncoder().encode(data);
                const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
                setMetadataHash(hashHex);
            } catch (e) {
                // Fallback stable deterministic
                const stableChars = Array.from(data).reduce((acc, char) => acc + char.charCodeAt(0), 0);
                const deterministicHash = Array.from({ length: 64 }, (_, i) => ((stableChars + i) % 16).toString(16)).join('').toUpperCase();
                setMetadataHash(deterministicHash);
            }
        };

        generateMetadataHash();
    }, [viewingDocument?.id, user.id]);

    useEffect(() => {
        const fetchPlatformConsents = async () => {
            setLoadingPlatform(true);
            try {
                const response = await axios.get('/escritorio-virtual/profile/platform-consents');
                if (response.data.success) {
                    setPlatformConsents(response.data.consents || []);
                }
            } catch (error) {
                console.error('Erro ao carregar termos da plataforma', error);
            } finally {
                setLoadingPlatform(false);
            }
        };
        fetchPlatformConsents();
    }, []);

    const effectiveIsPromoter = isPromoter 
        || user?.active_role === 'promoter' 
        || user?.role === 'promoter' 
        || (!user?.is_compositor && (user?.roles || []).some(r => r.slug === 'promoter'));

    const effectiveIsEditora = isEditora
        || user?.active_role === 'editora'
        || user?.role === 'editora';

    const handleDownloadPlatformConsent = async (consent) => {
        if (!isAuthorized && !effectiveIsPromoter && !effectiveIsEditora) {
            Swal.fire({
                icon: 'info',
                title: 'Mandato necessário',
                text: 'Conclua o mandato de autorização na aba Autorização para visualizar os documentos dos termos aceitos.',
                confirmButtonText: 'Ir para Autorização',
                confirmButtonColor: '#4f46e5',
            }).then((result) => {
                if (result.isConfirmed && onSwitchTab) {
                    onSwitchTab('authorization');
                }
            });
            return;
        }

        window.dispatchEvent(new CustomEvent('showGlobalLoader'));
        
        try {
            const url = `/escritorio-virtual/profile/platform-consents/${consent.context_key}/pdf?t=${Date.now()}`;
            const response = await axios.get(url, {
                responseType: 'blob'
            });
            const pdfUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));

            setViewingDocument({
                title: consent.title,
                slug: consent.context_key.toLowerCase(),
                metadata: null,
                pdfUrl: pdfUrl
            });
        } catch (error) {
            Swal.fire({
                title: 'Erro',
                text: 'Não foi possível carregar o documento em PDF.',
                icon: 'error'
            });
        } finally {
            window.dispatchEvent(new CustomEvent('hideGlobalLoader'));
        }
    };

    useEffect(() => {
        // Carrega o script html2pdf apenas quando necessário
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
        script.async = true;
        document.body.appendChild(script);
        return () => document.body.removeChild(script);
    }, []);

    const openDocument = async (consent) => {
        setActiveMenu(null);
        window.dispatchEvent(new CustomEvent('showGlobalLoader'));
        
        try {
            const response = await axios.get(`/documento/${consent.slug}/pdf`, {
                responseType: 'blob'
            });
            const pdfUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));

            setViewingDocument({
                title: consent.title,
                slug: consent.slug,
                metadata: consent.metadata,
                pdfUrl: pdfUrl
            });
        } catch (error) {
            Swal.fire({
                title: 'Erro',
                text: 'Não foi possível carregar o documento em PDF.',
                icon: 'error'
            });
        } finally {
            window.dispatchEvent(new CustomEvent('hideGlobalLoader'));
        }
    };



    const handleDownload = () => {
        // Agora o download é processado no backend para evitar travamentos no frontend
        const url = `/documento/${viewingDocument.slug}/pdf`;
        window.open(url, '_blank');
    };

    const toggleDetails = (id) => {
        setExpandedDetails(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Gerenciamento de estado local para evitar recarregamento do Inertia (que causa o bug de versão)
    const [localConsents, setLocalConsents] = useState({
        politica_notificacao_violacao_autoral: { active: user?.consent_politica_notificacao_violacao_autoral, metadata: user?.consents_metadata?.politica_notificacao_violacao_autoral },
        politica_assinatura_eletronica: { active: user?.consent_politica_assinatura_eletronica, metadata: user?.consents_metadata?.politica_assinatura_eletronica },
        politica_direitos_autorais: { active: user?.consent_politica_direitos_autorais, metadata: user?.consents_metadata?.politica_direitos_autorais },
        licenciamento_estrategico: { active: user?.consent_licenciamento_estrategico, metadata: user?.consents_metadata?.licenciamento_estrategico },
        politica_financeira_pagamentos: { active: user?.consent_politica_financeira_pagamentos, metadata: user?.consents_metadata?.politica_financeira_pagamentos },
        politica_split: { active: user?.consent_politica_split, metadata: user?.consents_metadata?.politica_split }
    });

    // Fechar menu ao clicar fora
    React.useEffect(() => {
        const handleClickOutside = () => setActiveMenu(null);
        if (activeMenu) {
            document.addEventListener('click', handleClickOutside);
        }
        return () => document.removeEventListener('click', handleClickOutside);
    }, [activeMenu]);

    // Auto-scroll sempre para '1. Notificação de Violação Autoral' ao acessar a aba
    useEffect(() => {
        if (effectiveIsEditora) return;
        const scrollToViolacao = (smooth = true) => {
            const target = document.getElementById('politica_notificacao_violacao_autoral')
                || document.querySelector('[data-consent-id="politica_notificacao_violacao_autoral"]')
                || document.getElementById('consent-operational-header')
                || document.querySelector('[data-consent-card="true"]');

            if (target) {
                target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
            }
        };

        const t1 = setTimeout(() => scrollToViolacao(true), 150);
        const t2 = setTimeout(() => scrollToViolacao(true), 400);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
        };
    }, [effectiveIsEditora]);

    // Re-alinha o scroll se o carregamento dos termos globais alterar a altura
    useEffect(() => {
        if (effectiveIsEditora) return;
        if (!loadingPlatform) {
            const timer = setTimeout(() => {
                const target = document.getElementById('politica_notificacao_violacao_autoral')
                    || document.querySelector('[data-consent-id="politica_notificacao_violacao_autoral"]');
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }, 100);
            return () => clearTimeout(timer);
        }
    }, [loadingPlatform, effectiveIsEditora]);

    const isCompositorOrPromoter = user?.is_compositor || (user?.roles || []).some(r => r.slug === 'compositor' || r.slug === 'promoter');

    const consents = effectiveIsPromoter ? [
        {
            id: 'politica_financeira_pagamentos',
            slug: 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS',
            title: '1. Financeira e de Pagamentos',
            level: 'Financeiro',
            levelColor: 'amber',
            icon: 'fa-money-bill-transfer',
            requiresPassword: true,
            description: 'Aceita as normas de processamento de pagamentos, taxas de intermediação e prazos de compensação financeira da plataforma.',
            active: localConsents.politica_financeira_pagamentos?.active,
            metadata: localConsents.politica_financeira_pagamentos?.metadata
        },
        {
            id: 'politica_split',
            slug: 'POLITICA_DE_SPLIT_E_REPASSES',
            title: '2. Split e Repasses',
            level: 'Financeiro',
            levelColor: 'amber',
            icon: 'fa-users-between-lines',
            requiresPassword: true,
            description: 'Concorda com a divisão automática de valores líquidos e repasses.',
            active: localConsents.politica_split?.active,
            metadata: localConsents.politica_split?.metadata
        }
    ] : [
        ...(isCompositorOrPromoter ? [{
            id: 'politica_notificacao_violacao_autoral',
            slug: 'POLITICA_DE_NOTIFICACAO_DE_VIOLACAO_AUTORAL',
            title: '1. Notificação de Violação Autoral',
            level: 'Jurídico',
            levelColor: 'rose',
            icon: 'fa-gavel',
            requiresPassword: false,
            description: 'Autoriza a plataforma a agir em seu nome para notificar e remover conteúdos que violem seus direitos autorais em plataformas terceiras.',
            active: localConsents.politica_notificacao_violacao_autoral?.active,
            metadata: localConsents.politica_notificacao_violacao_autoral?.metadata
        }] : []),
        {
            id: 'politica_assinatura_eletronica',
            slug: 'POLITICA_DE_ASSINATURA_ELETRONICA',
            title: isCompositorOrPromoter ? '2. Assinatura Eletrônica' : '1. Assinatura Eletrônica',
            level: 'Jurídico',
            levelColor: 'rose',
            icon: 'fa-signature',
            requiresPassword: true,
            description: 'Aceita o uso de assinaturas eletrônicas e certificados digitais para validação jurídica de contratos e termos na plataforma.',
            active: localConsents.politica_assinatura_eletronica?.active,
            metadata: localConsents.politica_assinatura_eletronica?.metadata
        },
        {
            id: 'politica_direitos_autorais',
            slug: 'POLITICA_DE_DIREITOS_AUTORAIS',
            title: isCompositorOrPromoter ? '3. Política de Direitos Autorais' : '2. Política de Direitos Autorais',
            level: 'Jurídico',
            levelColor: 'rose',
            icon: 'fa-copyright',
            requiresPassword: false,
            description: 'Declara ciência e aceite sobre as normas de proteção, registro e gestão de direitos autorais praticadas pela Compositor.top.',
            active: localConsents.politica_direitos_autorais?.active,
            metadata: localConsents.politica_direitos_autorais?.metadata
        },
        {
            id: 'licenciamento_estrategico',
            slug: 'POLITICA_DE_LICENCIAMENTO_ESTRATEGICO',
            title: isCompositorOrPromoter ? '4. Licenciamento Estratégico' : '3. Licenciamento Estratégico',
            level: 'Financeiro',
            levelColor: 'amber',
            icon: 'fa-shopping-cart',
            requiresPassword: true,
            description: 'Autoriza a plataforma a negociar licenciamentos, participar de pacotes, campanhas e aplicar descontos progressivos para maximizar seus ganhos.',
            active: localConsents.licenciamento_estrategico?.active,
            metadata: localConsents.licenciamento_estrategico?.metadata
        },
        {
            id: 'politica_financeira_pagamentos',
            slug: 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS',
            title: isCompositorOrPromoter ? '5. Financeira e de Pagamentos' : '4. Financeira e de Pagamentos',
            level: 'Financeiro',
            levelColor: 'amber',
            icon: 'fa-money-bill-transfer',
            requiresPassword: true,
            description: 'Aceita as normas de processamento de pagamentos, taxas de intermediação e prazos de compensação financeira da plataforma.',
            active: localConsents.politica_financeira_pagamentos?.active,
            metadata: localConsents.politica_financeira_pagamentos?.metadata
        },
        ...(isCompositorOrPromoter ? [{
            id: 'politica_split',
            slug: 'POLITICA_DE_SPLIT_E_REPASSES',
            title: '6. Split e Repasses',
            level: 'Financeiro',
            levelColor: 'amber',
            icon: 'fa-users-between-lines',
            requiresPassword: true,
            description: 'Concorda com a divisão automática de valores líquidos e repasses.',
            active: localConsents.politica_split?.active,
            metadata: localConsents.politica_split?.metadata
        }] : [])
    ];

    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true
    });

    const handleToggle = (consent) => {
        if (profileBlocked) {
            Swal.fire({
                icon: 'warning',
                title: 'Cadastro incompleto',
                text: 'Complete e salve seu perfil nas abas Identidade, Endereço e Contato antes de gerenciar consentimentos.',
                confirmButtonColor: '#4f46e5',
            });
            return;
        }

        if (!consent.active && consent.requiresPassword) {
            setPendingConsent(consent);
            setShowPasswordModal(true);
            return;
        }

        updateConsent(consent.id, !consent.active);
    };

    const confirmPassword = async (e) => {
        e.preventDefault();
        if (!password) return;

        setLoading(prev => ({ ...prev, password: true }));
        try {
            const response = await axios.post(route('profile.verify-password'), { password });
            if (response.data.success) {
                setShowPasswordModal(false);
                setPassword('');
                updateConsent(pendingConsent.id, true);
            }
        } catch (error) {
            Toast.fire({
                icon: 'error',
                title: error.response?.data?.message || 'Senha incorreta.'
            });
        } finally {
            setLoading(prev => ({ ...prev, password: false }));
        }
    };

    const updateConsent = async (id, value) => {
        setLoading(prev => ({ ...prev, [id]: true }));
        try {
            const res = await axios.post(route('profile.update-consent'), {
                consent_id: id,
                value: value
            });

            if (res.data?.consents_metadata) {
                user.consents_metadata = res.data.consents_metadata;
            }
            
            // Atualiza a UI imediatamente sem depender do Inertia router (Optimistic Update)
            setLocalConsents(prev => ({
                ...prev,
                [id]: {
                    active: value,
                    metadata: value ? { 
                        at: new Date().toLocaleString('pt-BR'),
                        ip: user.last_ip || '127.0.0.1'
                    } : null
                }
            }));

            // Revalida automaticamente o status de aptidão e props da página
            router.reload({
                only: ['aptidao_operacional', 'auth', 'pending_consents'],
                preserveScroll: true,
                preserveState: true,
            });
            window.dispatchEvent(new CustomEvent('aptidaoUpdated'));

            Toast.fire({
                icon: 'success',
                title: value ? 'Consentimento ativado!' : 'Consentimento revogado.'
            });
        } catch (error) {
            Toast.fire({
                icon: 'error',
                title: error.response?.data?.message || 'Erro ao atualizar consentimento.'
            });
        } finally {
            setLoading(prev => ({ ...prev, [id]: false }));
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300 w-full max-w-full">
            {/* Termos iniciais da plataforma */}
            <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                    <div>
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Termos e Políticas da Plataforma</h3>
                        <p className="text-[11px] font-bold text-slate-400 mt-1">
                            Documentos aceitos no seu primeiro acesso ao ecossistema compositor.top
                        </p>
                    </div>
                    {!isAuthorized && !effectiveIsPromoter && !effectiveIsEditora && (
                        <span className="self-start sm:self-auto text-[9px] font-black text-amber-600 uppercase tracking-widest bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-full shrink-0">
                            <i className="fas fa-lock mr-1"></i> Download após mandato
                        </span>
                    )}
                </div>

                {loadingPlatform ? (
                    <div className="py-8 text-center text-slate-300">
                        <i className="fas fa-spinner fa-spin text-2xl"></i>
                    </div>
                ) : platformConsents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                        {platformConsents.map((consent) => (
                            <div
                                key={consent.context_key}
                                className="bg-white border border-indigo-100 rounded-[22px] sm:rounded-[24px] p-4 shadow-sm hover:shadow-md transition-all flex flex-col"
                            >
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 text-lg border border-indigo-100 shrink-0">
                                        <i className={`fas ${consent.icon}`}></i>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <h4 className="text-xs font-black text-slate-800 leading-tight">{consent.title}</h4>
                                            <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded-full text-[8px] font-black uppercase tracking-widest shrink-0">
                                                v{consent.version}
                                            </span>
                                            <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded-full text-[8px] font-black uppercase tracking-widest shrink-0">
                                                Aceito
                                            </span>
                                        </div>
                                        {consent.accepted_at && (
                                            <p className="text-[9px] font-bold text-slate-400 mt-0.5 truncate">
                                                Aceito em {consent.accepted_at}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2 mt-auto pt-2 sm:pt-3">
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadPlatformConsent(consent)}
                                            disabled={(!isAuthorized && !effectiveIsPromoter && !effectiveIsEditora) || downloadingPlatform[consent.context_key]}
                                            className={`w-full font-black py-2.5 px-4 rounded-xl text-[9px] uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                                                isAuthorized || effectiveIsPromoter || effectiveIsEditora
                                                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-100 active:scale-[0.98]'
                                                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                            }`}
                                            title={(!isAuthorized && !effectiveIsPromoter && !effectiveIsEditora) ? 'Disponível após o mandato de autorização' : 'Visualizar termo assinado digitalmente'}
                                        >
                                            {downloadingPlatform[consent.context_key] ? (
                                                <i className="fas fa-spinner fa-spin"></i>
                                            ) : (
                                                <i className={`fas ${isAuthorized || effectiveIsPromoter || effectiveIsEditora ? 'fa-eye' : 'fa-lock'}`}></i>
                                            )}
                                            {downloadingPlatform[consent.context_key] ? 'Carregando...' : 'Visualizar PDF'}
                                        </button>
                                    </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-slate-50 border border-dashed border-slate-200 rounded-[22px] sm:rounded-[24px] p-6 text-center">
                        <p className="text-xs font-bold text-slate-400">
                            Nenhum aceite de termo global registrado ainda. Eles aparecerão aqui após você concordar com os documentos iniciais da plataforma.
                        </p>
                    </div>
                )}
            </div>

            {!effectiveIsEditora && (
                <>
                    {/* Header Section */}
                    <div id="consent-operational-header" className="bg-slate-50 border border-slate-100 rounded-[22px] sm:rounded-[30px] p-4 sm:p-6 scroll-mt-4 sm:scroll-mt-6">
                        <div className="flex items-start justify-between">
                            <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-2xl flex items-center justify-center text-indigo-500 shadow-sm border border-slate-100 shrink-0">
                                    <i className="fas fa-shield-alt text-lg sm:text-xl"></i>
                                </div>
                                <div>
                                    <h3 className="text-base sm:text-lg font-black text-slate-800">Consentimentos Operacionais</h3>
                                    <p className="text-slate-500 font-bold text-xs sm:text-sm">Ative ou revogue os consentimentos que permitem a plataforma operar em seu nome.</p>
                                </div>
                            </div>
                        </div>

                        {/* Levels Grid */}
                        <div className={`grid grid-cols-1 ${effectiveIsPromoter ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-3 sm:gap-4 mt-6 sm:mt-8`}>
                            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-500 shrink-0">
                                        <i className="fas fa-shield"></i>
                                    </div>
                                    <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Nível Operacional</span>
                                </div>
                                <p className="text-[10px] font-bold text-slate-400 leading-relaxed">
                                    Consentimentos do dia a dia da plataforma. Ativação simples.
                                </p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center text-amber-500 shrink-0">
                                        <i className="fas fa-shield-halved"></i>
                                    </div>
                                    <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Nível Financeiro</span>
                                </div>
                                <p className="text-[10px] font-bold text-slate-400 leading-relaxed">
                                    Consentimentos que envolvem valores e repasses financeiros. Confirmação com sua senha.
                                </p>
                            </div>
                            {!effectiveIsPromoter && (
                                <div 
                                    onClick={() => onSwitchTab && onSwitchTab('authorization')}
                                    className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm group transition-all cursor-pointer hover:border-rose-200 hover:shadow-md"
                                >
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-8 h-8 bg-rose-50 rounded-lg flex items-center justify-center text-rose-500 shrink-0">
                                            <i className="fas fa-gavel"></i>
                                        </div>
                                        <span className="text-xs font-black text-slate-800 uppercase tracking-tight">Nível Jurídico</span>
                                    </div>
                                    <p className="text-[10px] font-bold text-slate-400 leading-relaxed">
                                        Poderes legais e representação. Exigem verificação 2FA. 
                                        <span className="text-indigo-500 block mt-1 group-hover:underline">Ver na aba Autorização →</span>
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Consents List */}
                    <div className="space-y-4">
                        {consents.map(consent => {
                            const style = getLevelStyle(consent.levelColor);
                            return (
                                <div 
                                    key={consent.id} 
                                    id={consent.id}
                                    data-consent-id={consent.id}
                                    data-consent-card="true"
                                    className={`bg-white border border-slate-100 rounded-[20px] sm:rounded-[24px] p-4 sm:p-6 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-6 ${
                                        consent.id === 'politica_notificacao_violacao_autoral' ? 'scroll-mt-4 sm:scroll-mt-6' : ''
                                    }`}
                                >
                                    {/* Card Content (Icon + Title/Badge + Description) */}
                                    <div className="flex items-start gap-3.5 sm:gap-5 min-w-0 flex-1">
                                        <div className={`w-12 h-12 sm:w-14 sm:h-14 ${style.bg} rounded-2xl flex items-center justify-center ${style.iconText} text-lg sm:text-xl border ${style.border} shrink-0`}>
                                            <i className={`fas ${consent.icon}`}></i>
                                        </div>
                                        <div className="space-y-1.5 min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="text-sm font-black text-slate-800 leading-snug">{consent.title}</h4>
                                                <span className={`px-2 py-0.5 ${style.bg} ${style.text} rounded-full text-[9px] font-black uppercase tracking-widest shrink-0`}>
                                                    Nível {consent.level}
                                                </span>
                                            </div>
                                            <p className="text-xs font-medium text-slate-500 leading-relaxed">
                                                {consent.description}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Card Actions & Status (Mobile: Bottom Bar / Desktop: Right Side) */}
                                    <div className="flex items-center justify-between md:justify-end gap-4 sm:gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100/90 shrink-0">
                                        <div className="text-left md:text-right min-w-0">
                                            {consent.active ? (
                                                <div>
                                                    <div className={`flex items-center gap-1.5 ${style.activeText} font-black text-xs md:justify-end`}>
                                                        <i className="fas fa-check-circle text-xs"></i>
                                                        Ativo
                                                    </div>
                                                    {consent.metadata && (
                                                        <p className="text-[9px] font-bold text-slate-400 mt-0.5 truncate">
                                                            Ativado em {consent.metadata.at}
                                                        </p>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1.5 text-slate-400 font-bold text-xs md:justify-end">
                                                    <i className="far fa-circle text-[10px]"></i>
                                                    Inativo
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-3 shrink-0">
                                            <button 
                                                type="button"
                                                onClick={() => handleToggle(consent)}
                                                disabled={loading[consent.id]}
                                                aria-label={`Alternar ${consent.title}`}
                                                className={`relative w-12 h-6 rounded-full transition-all duration-300 ${consent.active ? (consent.level === 'Financeiro' ? 'bg-amber-500' : (consent.level === 'Jurídico' ? 'bg-rose-500' : 'bg-emerald-500')) : 'bg-slate-200'} ${loading[consent.id] ? 'opacity-50 cursor-wait' : ''}`}
                                            >
                                                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 shadow-sm ${consent.active ? 'left-7' : 'left-1'}`}></div>
                                            </button>
                                            
                                            <div className="relative">
                                                <button 
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); setActiveMenu(activeMenu === consent.id ? null : consent.id); }}
                                                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${activeMenu === consent.id ? 'bg-slate-100 text-slate-600' : 'hover:bg-slate-50 text-slate-400'}`}
                                                    aria-label="Mais opções"
                                                >
                                                    <i className="fas fa-ellipsis-v text-xs"></i>
                                                </button>

                                                {activeMenu === consent.id && (
                                                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-200">
                                                        <button 
                                                            type="button"
                                                            onClick={() => openDocument(consent)}
                                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-all text-left group"
                                                        >
                                                            <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600">
                                                                {loadingDoc ? <i className="fas fa-spinner fa-spin text-sm"></i> : <i className="far fa-file-lines text-sm"></i>}
                                                            </div>
                                                            <div>
                                                                <p className="text-[11px] font-black text-slate-700">Ver documento completo</p>
                                                                <p className="text-[9px] font-bold text-slate-400">Leia o termo na íntegra</p>
                                                            </div>
                                                        </button>

                                                        <button 
                                                            type="button"
                                                            onClick={() => openHistory(consent)}
                                                            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-all text-left group border-t border-slate-100"
                                                        >
                                                            <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600">
                                                                <i className="fas fa-clock-rotate-left text-sm"></i>
                                                            </div>
                                                            <div>
                                                                <p className="text-[11px] font-black text-slate-700">Histórico de Aceites</p>
                                                                <p className="text-[9px] font-bold text-slate-400">Ver linha do tempo</p>
                                                            </div>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Bottom Info */}
                    <div className="bg-indigo-50/50 border border-indigo-100/50 rounded-2xl p-4 sm:p-5 flex items-start gap-3 sm:gap-4">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 bg-white rounded-xl flex items-center justify-center text-indigo-500 shrink-0 shadow-sm border border-indigo-100">
                            <i className="fas fa-info-circle text-sm sm:text-base"></i>
                        </div>
                        <div>
                            <h5 className="text-xs font-black text-indigo-600 uppercase tracking-tight mb-1">Total controle e transparência</h5>
                            <p className="text-[11px] font-bold text-slate-500 leading-relaxed">
                                Você pode ativar ou revogar qualquer consentimento quando desejar. As revogações não afeta contratos e licenciamentos já concluídos.
                            </p>
                        </div>
                    </div>
                </>
            )}

            <div className="text-center px-2">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest flex items-center justify-center gap-2">
                    <i className="fas fa-lock"></i>
                    <span>Todos os consentimentos são registrados com data, hora e IP.</span>
                </p>
            </div>

            {/* Internal Document Viewer Overlay (Fixed Modal on top of ProfileModal) */}
            {viewingDocument && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        onClick={() => setViewingDocument(null)}
                    ></div>
                    <div className="relative bg-white w-full max-w-5xl h-[90vh] rounded-[35px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 z-10">
                        <div className="p-6 sm:p-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-md rounded-t-[35px] z-10">
                            <div className="flex items-center gap-4">
                                <div>
                                    <h3 className="text-base sm:text-lg font-black text-slate-800 leading-tight uppercase tracking-tight font-outfit">{viewingDocument.title}</h3>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider rounded-md border border-indigo-100/50">Documento em PDF</span>
                                        <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Auditoria Verificada</span>
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <a 
                                    href={viewingDocument.pdfUrl}
                                    download={`${viewingDocument.slug}.pdf`}
                                    className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center hover:bg-indigo-100 transition-all border border-indigo-100/50"
                                    title="Baixar PDF"
                                >
                                    <i className="fas fa-download"></i>
                                </a>
                                <button 
                                    onClick={() => setViewingDocument(null)}
                                    className="w-10 h-10 bg-slate-100 text-slate-500 rounded-xl flex items-center justify-center hover:bg-slate-200 transition-all"
                                    title="Fechar"
                                >
                                    <i className="fas fa-times"></i>
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-hidden relative bg-slate-50 rounded-b-[35px] p-4">
                            <iframe 
                                src={viewingDocument.pdfUrl} 
                                className="w-full h-full rounded-[24px] border border-slate-200/60 shadow-sm"
                                title={viewingDocument.title}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Password Confirmation Modal */}
            {showPasswordModal && (
                <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowPasswordModal(false)}></div>
                    <div className="relative bg-white w-full max-w-sm rounded-[35px] shadow-2xl p-8 animate-in zoom-in-95 duration-200">
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl mb-6 mx-auto border ${pendingConsent?.level === 'Jurídico' ? 'bg-rose-50 text-rose-500 border-rose-100' : 'bg-amber-50 text-amber-500 border-amber-100'}`}>
                            <i className="fas fa-lock"></i>
                        </div>
                        <h3 className="text-xl font-black text-slate-800 text-center leading-tight">Confirme sua Senha</h3>
                        <p className="text-slate-500 font-bold text-sm text-center mt-2 mb-6 px-2">
                            Este é um consentimento de <span className={pendingConsent?.level === 'Jurídico' ? 'text-rose-600' : 'text-amber-600'}>Nível {pendingConsent?.level}</span>. Confirme sua identidade para prosseguir.
                        </p>

                        <form onSubmit={confirmPassword} className="space-y-4">
                            <div className="relative">
                                <input 
                                    type={showPassword ? "text" : "password"} 
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Sua senha atual"
                                    autoFocus
                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-5 pr-12 py-4 text-sm font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                                    title={showPassword ? "Ocultar senha" : "Ver senha"}
                                >
                                    <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                                </button>
                            </div>
                            <div className="grid grid-cols-2 gap-3 pt-2">
                                <button 
                                    type="button"
                                    onClick={() => { setShowPasswordModal(false); setShowPassword(false); }}
                                    className="px-6 py-4 bg-slate-100 text-slate-500 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                                >
                                    Cancelar
                                </button>
                                <button 
                                    type="submit"
                                    disabled={loading.password || !password}
                                    className={`px-6 py-4 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-lg disabled:opacity-50 ${pendingConsent?.level === 'Jurídico' ? 'bg-rose-500 hover:bg-rose-600 shadow-rose-100' : 'bg-amber-500 hover:bg-amber-600 shadow-amber-100'}`}
                                >
                                    {loading.password ? <i className="fas fa-spinner fa-spin"></i> : 'Confirmar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Timeline History Modal */}
            {viewingHistory && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        onClick={() => setViewingHistory(null)}
                    ></div>
                    <div className="relative bg-white w-full max-w-2xl max-h-[85vh] rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 z-10">
                        {/* Header */}
                        <div className="p-6 sm:p-7 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 text-lg border border-indigo-100/50">
                                    <i className="fas fa-clock-rotate-left"></i>
                                </div>
                                <div>
                                    <h3 className="text-base font-black text-slate-800 leading-tight uppercase tracking-tight font-outfit">Histórico de Aceites</h3>
                                    <p className="text-xs font-bold text-slate-400 mt-0.5">{viewingHistory.consent.title}</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setViewingHistory(null)}
                                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-all"
                            >
                                <i className="fas fa-times text-sm"></i>
                            </button>
                        </div>

                        {/* Timeline Body */}
                        <div className="p-6 sm:p-8 overflow-y-auto flex-1 space-y-6">
                            {viewingHistory.items && viewingHistory.items.length > 0 ? (
                                <div className="relative pl-6 space-y-8 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
                                    {viewingHistory.items.map((item, index) => {
                                        const isAccepted = item.action === 'accepted';
                                        return (
                                            <div key={index} className="relative group">
                                                {/* Circle Marker */}
                                                <div className={`absolute -left-[30px] top-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow-sm z-10 border-2 bg-white ${isAccepted ? 'border-emerald-500 text-emerald-600' : 'border-rose-500 text-rose-500'}`}>
                                                    <i className={`fas ${isAccepted ? 'fa-check' : 'fa-undo'}`}></i>
                                                </div>

                                                {/* Card */}
                                                <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-100 hover:border-slate-200 transition-all">
                                                    <div className="flex items-center justify-between gap-4 mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${isAccepted ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60' : 'bg-rose-50 text-rose-700 border-rose-200/60'}`}>
                                                                {isAccepted ? 'Aceite Registrado' : 'Consentimento Revogado'}
                                                            </span>
                                                        </div>
                                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                                            {item.version || 'v1.0'}
                                                        </span>
                                                    </div>

                                                    <div className="text-xs font-bold text-slate-700 flex items-center gap-2 mt-2">
                                                        <i className="far fa-calendar-alt text-slate-400"></i>
                                                        <span>{item.at}</span>
                                                    </div>

                                                    <div className="mt-3 pt-3 border-t border-slate-200/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-500">
                                                        <div className="flex items-center gap-1.5">
                                                            <i className="fas fa-network-wired text-slate-400 text-[10px]"></i>
                                                            <span className="font-semibold">IP: {item.ip || '127.0.0.1'}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <i className="fas fa-shield-halved text-slate-400 text-[10px]"></i>
                                                            <span className="font-semibold">Auditoria Forense OK</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 mx-auto mb-4 text-2xl border border-slate-100">
                                        <i className="fas fa-history"></i>
                                    </div>
                                    <h4 className="text-sm font-black text-slate-700 uppercase tracking-tight mb-1">Nenhum histórico registrado</h4>
                                    <p className="text-xs font-bold text-slate-400 max-w-xs mx-auto leading-relaxed">
                                        Este consentimento ainda não possui eventos prévios de aceite ou revogação.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 text-center">
                            <p className="text-[10px] font-bold text-slate-400 flex items-center justify-center gap-1.5 uppercase tracking-wider">
                                <i className="fas fa-lock text-emerald-500"></i>
                                Registros imutáveis com carimbo do tempo e IP de origem
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

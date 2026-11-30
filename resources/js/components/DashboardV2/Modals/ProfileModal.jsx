import React, { useState, useEffect, useRef, useMemo } from 'react';
import axios from 'axios';
import { router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import PhoneInput from '@/components/DashboardV2/Form/PhoneInput';
import NationalityInput from '@/components/DashboardV2/Form/NationalityInput';
import { capitalizeProperName } from '@/Utils/NameFormatter';
import { countriesData } from '@/Utils/countries';
import ConsentsTab from '@/components/DashboardV2/Profile/ConsentsTab';
import KycTab from '@/components/DashboardV2/Profile/KycTab';
import AptidaoTab from '@/components/DashboardV2/Profile/AptidaoTab';
import ModalHeader from '@/components/ModalHeader';
import UserProfileImage from '@/Components/Common/UserProfileImage';
import SocialNetworksEditor from '@/components/DashboardV2/Profile/SocialNetworksEditor';
import { parseSocialNetworks, validateSocialHandle } from '@/Utils/socialPlatforms';
import {
    isProfileFormComplete,
    getIncompleteProfileLabels,
    getFirstIncompleteProfileTab,
    getProfileFieldErrors,
} from '@/Utils/profileValidation';

const LOCKED_COMPOSITOR_TABS = ['authorization', 'revocation'];
const VALID_PROFILE_TABS = ['identity', 'address', 'contact', 'kyc', 'aptidao', 'consents', 'authorization', 'revocation'];

const PROFILE_TAB_ALIASES = [
    'identity', 'identidade', 'photo', 'foto',
    'address', 'endereco', 'endereço',
    'contact', 'contato',
    'kyc', 'aptidao', 'aptidão',
    'consents', 'consentimentos',
    'authorization', 'autorizacao', 'autorizacoes', 'autorizações',
    'revocation', 'revogacao', 'revogação'
];

export const isRecognizedProfileTab = (tab) => {
    if (!tab) return false;
    const cleanTab = String(tab).toLowerCase().trim();
    return PROFILE_TAB_ALIASES.includes(cleanTab) || VALID_PROFILE_TABS.includes(cleanTab);
};

export const normalizeProfileTab = (tab) => {
    if (!tab) return 'identity';
    const cleanTab = String(tab).toLowerCase().trim();
    if (cleanTab === 'photo' || cleanTab === 'foto') return 'identity';
    if (cleanTab === 'identidade') return 'identity';
    if (cleanTab === 'endereco' || cleanTab === 'endereço') return 'address';
    if (cleanTab === 'contato') return 'contact';
    if (cleanTab === 'consentimentos') return 'consents';
    if (cleanTab === 'autorizacao' || cleanTab === 'autorizacoes' || cleanTab === 'autorizações') return 'authorization';
    if (cleanTab === 'revogacao' || cleanTab === 'revogação') return 'revocation';
    if (VALID_PROFILE_TABS.includes(cleanTab)) return cleanTab;
    return 'identity';
};

const ProfileTabLockBanner = ({ labels, onGoToProfile }) => (
    <div className="bg-amber-50 border border-amber-100 rounded-[32px] p-8 text-center mb-6">
        <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-4 shadow-lg shadow-amber-100">
            <i className="fas fa-lock text-2xl"></i>
        </div>
        <h3 className="text-lg font-black text-amber-900 mb-2">Cadastro incompleto</h3>
        <p className="text-sm text-amber-800 font-medium leading-relaxed mb-4">
            Preencha e salve todas as informações obrigatórias nas abas Identidade, Endereço e Contato antes de continuar.
        </p>
        {labels?.length > 0 && (
            <p className="text-[11px] font-bold text-amber-700 mb-4">
                Pendências: {labels.join(', ')}
            </p>
        )}
        <button
            type="button"
            onClick={onGoToProfile}
            className="bg-amber-600 hover:bg-amber-700 text-white font-black px-8 py-3 rounded-2xl text-xs uppercase tracking-widest transition-all"
        >
            Completar cadastro
        </button>
    </div>
);

export default function ProfileModal({ user: initialUser, isMandatory = false }) {
    const { pending_consents = [], auth } = usePage().props;
    const user = auth?.user || initialUser;
    const [isOpen, setIsOpen] = useState(() => {
        if (isMandatory) return true;
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const isPerfilRoute = window.location.pathname.includes('/escritorio-virtual/perfil') || window.location.pathname.includes('/escritorio-virtual/profile');
            if (params.has('openProfile') || isPerfilRoute) {
                return true;
            }
        }
        return false;
    });
    const prevIsOpenRef = useRef(isMandatory);

    useEffect(() => {
        if (prevIsOpenRef.current && !isOpen) {
            window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
            if (typeof window !== 'undefined' && (
                window.location.pathname.includes('/escritorio-virtual/perfil') ||
                window.location.pathname.includes('/escritorio-virtual/profile')
            )) {
                window.history.replaceState({}, document.title, '/escritorio-virtual');
            }
        }
        prevIsOpenRef.current = isOpen;
    }, [isOpen]);

    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const isPerfilRoute = window.location.pathname.includes('/escritorio-virtual/perfil') || window.location.pathname.includes('/escritorio-virtual/profile');
            const tabParam = params.get('tab');
            if ((isPerfilRoute || params.has('openProfile')) && isRecognizedProfileTab(tabParam)) {
                return normalizeProfileTab(tabParam);
            }
        }
        return 'identity';
    });
    const [loading, setLoading] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [errors, setErrors] = useState({});
    const numeroRef = useRef(null);
    const tabRefs = useRef({});
    const formContentRef = useRef(null);

    // Sempre que a aba mudar ou o modal abrir, centraliza o título da aba na barra horizontal
    useEffect(() => {
        if (isOpen && tabRefs.current[activeTab]) {
            tabRefs.current[activeTab].scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center'
            });
        }
        if (formContentRef.current) {
            if (activeTab === 'consents' && activeRole !== 'editora') {
                const timer = setTimeout(() => {
                    const target = document.getElementById('politica_notificacao_violacao_autoral')
                        || document.querySelector('[data-consent-id="politica_notificacao_violacao_autoral"]');
                    if (target) {
                        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }, 200);
                return () => clearTimeout(timer);
            } else {
                formContentRef.current.scrollTop = 0;
            }
        }
    }, [activeTab, isOpen]);

    const [showCustomPronoun, setShowCustomPronoun] = useState(
        user?.pronomes && !['Ela / Dela', 'Ele / Dele', 'Elu / Delu'].includes(user?.pronomes)
    );

    const [isNationalityOpen, setIsNationalityOpen] = useState(false);
    const [nationalitySearch, setNationalitySearch] = useState('');
    const nationalityDropdownRef = useRef(null);

    const getNationalityText = (country) => {
        const mapping = {
            br: "Brasileiro(a)",
            pt: "Português(a)",
            ao: "Angolano(a)",
            mz: "Moçambicano(a)",
            cv: "Cabo-verdiano(a)",
            gw: "Guineense",
            st: "Santomense",
            tl: "Timorense",
            ar: "Argentino(a)",
            us: "Norte-americano(a)",
            uy: "Uruguaio(a)",
            py: "Paraguaio(a)",
            cl: "Chileno(a)",
            co: "Colombiano(a)",
            pe: "Peruano(a)",
            ve: "Venezuelano(a)",
            bo: "Boliviano(a)",
            ec: "Equadoriano(a)",
            mx: "Mexicano(a)",
            es: "Espanhol(a)",
            fr: "Francês(a)",
            it: "Italiano(a)",
            de: "Alemão(ã)",
            gb: "Britânico(a)",
            ca: "Canadense",
            jp: "Japonês(a)",
            cn: "Chinês(a)"
        };
        return mapping[country.iso2.toLowerCase()] || `${country.name}`;
    };


    // Configuração do Toast (definido cedo para ser usado em handleGenerateAiSuggestions)
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
        }
    });




    // Funções de formatação reutilizáveis
    const formatCPF = (val) => val?.replace(/\D/g, '').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4').substring(0, 14) || '';
    const formatCNPJ = (val) => val?.replace(/\D/g, '').replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5').substring(0, 18) || val || '';
    const formatCEP = (val) => val?.replace(/\D/g, '').replace(/(\d{5})(\d{3})/, '$1-$2').substring(0, 9) || '';

    // Estados do Formulário
    const [formData, setFormData] = useState({
        name: user?.name || '',
        tipo_pessoa: user?.tipo_pessoa || 'pf',
        razao_social: user?.razao_social || '',
        nome_fantasia: user?.nome_fantasia || '',
        cnpj: formatCNPJ(user?.cnpj),
        nome_artistico: user?.nome_artistico || '',
        genero_tratamento: user?.genero_tratamento || '',
        pronomes: user?.pronomes || '',
        cpf: formatCPF(user?.cpf),
        rg: user?.rg || '',
        org_expeditor: user?.org_expeditor || '',
        data_nascimento: user?.data_nascimento || '',
        nacionalidade: user?.nacionalidade || 'Brasileira',
        cep: formatCEP(user?.cep),
        logradouro: user?.logradouro || '',
        numero: user?.numero || '',
        complemento: user?.complemento || '',
        bairro: user?.bairro || '',
        cidade: user?.cidade || '',
        estado: user?.estado || '',
        phone: user?.phone || '',
        whatsapp: user?.whatsapp || '',
        redes_sociais: parseSocialNetworks(user?.redes_sociais_array || user?.redes_sociais),
    });

    const selectedNationalityCountry = useMemo(() => {
        if (!formData.nacionalidade || typeof formData.nacionalidade !== 'string') {
            return countriesData.find(c => c.iso2 === 'br'); // Default to Brazil
        }
        const cleanText = formData.nacionalidade.toLowerCase().trim();
        
        // Direct matches for common variations
        if (cleanText.includes('brasil') || cleanText.includes('brazil') || cleanText.includes('brasileir')) {
            return countriesData.find(c => c.iso2 === 'br');
        }
        if (cleanText.includes('portug') || cleanText.includes('portual')) {
            return countriesData.find(c => c.iso2 === 'pt');
        }
        if (cleanText.includes('angola') || cleanText.includes('angolan')) {
            return countriesData.find(c => c.iso2 === 'ao');
        }
        if (cleanText.includes('moçamb') || cleanText.includes('mocamb')) {
            return countriesData.find(c => c.iso2 === 'mz');
        }
        if (cleanText.includes('cabo') || cleanText.includes('verd')) {
            return countriesData.find(c => c.iso2 === 'cv');
        }
        if (cleanText.includes('guine') || cleanText.includes('bissau')) {
            return countriesData.find(c => c.iso2 === 'gw');
        }
        if (cleanText.includes('argentin')) {
            return countriesData.find(c => c.iso2 === 'ar');
        }
        if (cleanText.includes('estad') || cleanText.includes('unid') || cleanText.includes('american') || cleanText.includes('usa') || cleanText.includes('norte-american')) {
            return countriesData.find(c => c.iso2 === 'us');
        }
        
        // Fallback search in countries names
        return countriesData.find(c => 
            cleanText.includes(c.name.toLowerCase()) || 
            c.name.toLowerCase().includes(cleanText)
        ) || countriesData.find(c => c.iso2 === 'br');
    }, [formData.nacionalidade]);

    const [authorizationStatus, setAuthorizationStatus] = useState(null);
    const [authLoading, setAuthLoading] = useState(false);
    
    // Estados Autorização
    const [hasReadTerm, setHasReadTerm] = useState(false);
    const [acceptedTerm, setAcceptedTerm] = useState(false);
    const [codeSent, setCodeSent] = useState(false);
    const [authCode, setAuthCode] = useState(['', '', '', '', '', '']);
    const [codeExpiresIn, setCodeExpiresIn] = useState(null);

    const formatRemainingTime = (seconds) => {
        const totalSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
        if (totalSeconds <= 0) return '00:00';
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    // Estados Revogação
    const [hasReadRevocationTerm, setHasReadRevocationTerm] = useState(false);
    const [acceptedRevocationTerm, setAcceptedRevocationTerm] = useState(false);
    const [revocationCodeSent, setRevocationCodeSent] = useState(false);
    const [revocationCode, setRevocationCode] = useState(['', '', '', '', '', '']);
    const [revocationSuccess, setRevocationSuccess] = useState(null);

    const termRef = useRef(null);
    const revocationTermRef = useRef(null);
    const codeInputsRef = useRef([]);
    const revocationCodeInputsRef = useRef([]);

    const activeRole = auth?.activeRole || auth?.user?.active_role || user?.active_role || user?.role || 'compositor';
    const isPromoter = activeRole === 'promoter' || activeRole === 'empresario' || activeRole === 'manager';
    const isEditora = activeRole === 'editora';
    const isPj = !!(formData.cnpj?.replace(/\D/g, '')) || !!(user?.cnpj?.replace(/\D/g, '')) || isEditora;
    const isCompositor = !isPromoter && !isEditora && (activeRole === 'compositor' || activeRole === 'admin' || activeRole === 'super-admin' || (!activeRole && !!user?.is_compositor));
    const hasConsentsTab = isCompositor || isPromoter || isEditora || (pending_consents && pending_consents.length > 0);

    const validationData = useMemo(() => ({ ...formData, is_editora: isEditora }), [formData, isEditora]);
    const incompleteLabels = useMemo(() => getIncompleteProfileLabels(validationData), [validationData]);
    const clientFieldErrors = useMemo(() => getProfileFieldErrors(validationData), [validationData]);
    const maxBirthDate = useMemo(() => {
        const d = new Date();
        d.setFullYear(d.getFullYear() - 18);
        return d.toISOString().split('T')[0];
    }, []);
    const isFormComplete = incompleteLabels.length === 0;
    const canAccessComposerTabs = isFormComplete || !!user?.todos_dados_completos;
    const hasPendingConsents = pending_consents && pending_consents.length > 0;
    const isSetupComplete = !!user?.todos_dados_completos && !hasPendingConsents;
    const isProfileTab = ['identity', 'address', 'contact'].includes(activeTab);

    const showProfileLockAlert = (targetTab = null, customLabels = null) => {
        const labels = customLabels || incompleteLabels;
        const tab = targetTab || getFirstIncompleteProfileTab(validationData);
        
        if (labels && labels.length > 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Complete seu cadastro',
                html: `Preencha todos os campos obrigatórios antes de acessar esta etapa.<br/><br/><b>Pendências:</b> ${labels.join(', ')}.`,
                confirmButtonText: 'Ir para o cadastro',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' },
            }).then(() => setActiveTab(tab));
        } else {
            Swal.fire({
                icon: 'info',
                title: 'Salve suas alterações',
                html: `Suas informações de perfil precisam ser salvas antes de prosseguir com a autorização.`,
                confirmButtonText: 'Ir para o cadastro',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' },
            }).then(() => setActiveTab('identity'));
        }
    };


    const handleTabChange = (tabId, e) => {
        const normalized = normalizeProfileTab(tabId);
        if (isPromoter && (normalized === 'authorization' || normalized === 'revocation')) {
            setActiveTab('identity');
            return;
        }
        if (isEditora && (normalized === 'kyc' || normalized === 'authorization' || normalized === 'revocation')) {
            setActiveTab('identity');
            return;
        }
        if (isCompositor && LOCKED_COMPOSITOR_TABS.includes(normalized) && !canAccessComposerTabs) {
            showProfileLockAlert();
            return;
        }
        setActiveTab(normalized);
        if (isCompositor && !isPromoter && normalized === 'authorization') {
            fetchAuthStatus();
        }

        const target = e?.currentTarget || tabRefs.current[normalized];
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center'
            });
        }

        if (normalized === 'consents' && !isEditora) {
            setTimeout(() => {
                const consentTarget = document.getElementById('politica_notificacao_violacao_autoral')
                    || document.querySelector('[data-consent-id="politica_notificacao_violacao_autoral"]');
                if (consentTarget) {
                    consentTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }, 150);
        }
    };

    const handleAttemptClose = () => {
        if (isSetupComplete) {
            setIsOpen(false);
            return;
        }

        const currentIncomplete = getIncompleteProfileLabels(validationData);
        const isFormFilled = currentIncomplete.length === 0;
        const fieldNames = currentIncomplete.map(msg => msg.replace(/ é obrigatório/g, '').replace(/ inválido/g, ''));

        Swal.fire({
            icon: 'info',
            title: 'Deseja concluir mais tarde?',
            html: `
                <p class="text-xs sm:text-sm text-slate-500 leading-relaxed mb-3 text-center">
                    Identificamos que seu cadastro ainda não está completo. Você pode sair agora se preferir, mas os recursos da plataforma só serão liberados após a conclusão.
                </p>
                ${hasPendingConsents ? '<div class="bg-amber-50 border border-amber-200/80 rounded-xl p-2.5 text-xs font-semibold text-amber-700 text-center mb-2">Há termos e políticas pendentes de aceite.</div>' : ''}
                ${!user?.todos_dados_completos
                    ? (isFormFilled
                        ? '<div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs font-semibold text-emerald-700 text-center">🎉 Todos os campos foram preenchidos! Clique em <strong>"Salvar agora"</strong> para finalizar.</div>'
                        : `
                            <div class="bg-slate-50 border border-slate-200/70 rounded-xl p-3 text-left my-2">
                                <p class="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                                    <i class="fas fa-clipboard-list text-indigo-500"></i> Informações pendentes (${fieldNames.length}):
                                </p>
                                <p class="text-xs text-slate-500 leading-relaxed">
                                    ${fieldNames.slice(0, 4).join(', ')}${fieldNames.length > 4 ? ` e mais ${fieldNames.length - 4} dados` : '.'}
                                </p>
                            </div>
                          `
                      )
                    : ''
                }
            `,
            showCancelButton: true,
            confirmButtonText: isFormFilled && !user?.todos_dados_completos ? 'Salvar agora' : 'Continuar preenchendo',
            cancelButtonText: 'Sair por enquanto',
            reverseButtons: true,
            buttonsStyling: false,
            customClass: {
                popup: 'rounded-3xl p-5 sm:p-6 max-w-sm sm:max-w-md border border-slate-100 shadow-xl',
                title: 'text-lg sm:text-xl font-bold text-slate-800 pt-1',
                htmlContainer: 'text-xs sm:text-sm text-slate-500 m-0 my-1',
                actions: 'flex gap-2.5 w-full mt-4 justify-center',
                confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow active:scale-95 cursor-pointer',
                cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition-all active:scale-95 cursor-pointer',
            },
        }).then((result) => {
            if (result.isConfirmed && isFormFilled && !user?.todos_dados_completos) {
                handleSave(new Event('submit'));
            } else if (result.dismiss === Swal.DismissReason.cancel) {
                window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Finalizando sua sessão...' } }));
                window.dispatchEvent(new CustomEvent('showGlobalLoader'));
                axios.post('/logout', {}, {
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'Accept': 'application/json',
                    }
                }).then(res => {
                    window.location.href = res?.data?.redirect || '/login';
                }).catch(() => {
                    window.location.href = '/login';
                });
            }
        });
    };

    useEffect(() => {
        const handleOpen = (e) => {
            setIsOpen(true);
            if (e.detail?.tab) {
                const normalized = normalizeProfileTab(e.detail.tab);
                if (isPromoter && (normalized === 'authorization' || normalized === 'revocation')) {
                    setActiveTab('identity');
                } else if (isEditora && (normalized === 'kyc' || normalized === 'authorization' || normalized === 'revocation')) {
                    setActiveTab('identity');
                } else {
                    setActiveTab(normalized);
                }
                if (normalized === 'consents' && !isEditora) {
                    setTimeout(() => {
                        const target = document.getElementById('politica_notificacao_violacao_autoral')
                            || document.querySelector('[data-consent-id="politica_notificacao_violacao_autoral"]');
                        if (target) {
                            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                    }, 300);
                }
            }
            if (isCompositor && !isPromoter) {
                fetchAuthStatus();
            }
        };
        window.addEventListener('openProfileModal', handleOpen);

        // Busca status de autorização se for compositor
        if (isCompositor && !isPromoter) {
            fetchAuthStatus();
        }

        // Auto-abertura via URL ?openProfile=1 ou rota /escritorio-virtual/perfil
        const urlParams = new URLSearchParams(window.location.search);
        const isPerfilRoute = typeof window !== 'undefined' && (
            window.location.pathname.includes('/escritorio-virtual/perfil') ||
            window.location.pathname.includes('/escritorio-virtual/profile')
        );
        const urlTab = urlParams.get('tab');
        const hasValidProfileTab = isPerfilRoute || urlParams.has('openProfile');

        if (urlParams.has('openProfile') || isPerfilRoute) {
            setIsOpen(true);
            if (urlTab && isRecognizedProfileTab(urlTab)) {
                const normalized = normalizeProfileTab(urlTab);
                if (isPromoter && (normalized === 'authorization' || normalized === 'revocation')) {
                    setActiveTab('identity');
                } else if (isEditora && (normalized === 'kyc' || normalized === 'authorization' || normalized === 'revocation')) {
                    setActiveTab('identity');
                } else {
                    setActiveTab(normalized);
                }
            }
            if (urlParams.has('openProfile')) {
                // Limpa o parâmetro openProfile da URL para não reabrir no refresh caso queira
                const newParams = new URLSearchParams(window.location.search);
                newParams.delete('openProfile');
                const newQuery = newParams.toString() ? `?${newParams.toString()}` : '';
                window.history.replaceState({}, document.title, `${window.location.pathname}${newQuery}`);
            }
        } else if (isMandatory) {
            setIsOpen(true);
        }

        return () => window.removeEventListener('openProfileModal', handleOpen);
    }, [isMandatory, isCompositor, isPromoter, isEditora]);

    useEffect(() => {
        if (isPromoter && (activeTab === 'authorization' || activeTab === 'revocation')) {
            setActiveTab('identity');
        }
        if (isEditora && (activeTab === 'kyc' || activeTab === 'authorization' || activeTab === 'revocation')) {
            setActiveTab('identity');
        }
    }, [isPromoter, isEditora, activeTab]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (nationalityDropdownRef.current && !nationalityDropdownRef.current.contains(event.target)) {
                setIsNationalityOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchAuthStatus = async () => {
        try {
            const response = await axios.get('/escritorio-virtual/composer/authorization-status');
            const data = response.data;
            setAuthorizationStatus(data);

            if (data.has_pending_code && !data.authorized) {
                setHasReadTerm(true);
                setAcceptedTerm(true);
                setCodeSent(true);
                if (data.expires_in_seconds !== undefined && data.expires_in_seconds !== null) {
                    setCodeExpiresIn(Math.floor(Number(data.expires_in_seconds) || 0));
                }
            } else if (!data.authorized) {
                setCodeSent(false);
                setCodeExpiresIn(null);
            }
        } catch (error) {
            console.error("Erro ao buscar status de autorização", error);
        }
    };

    // Timer regressivo da validade do código de autorização
    useEffect(() => {
        if (!codeSent || codeExpiresIn === null) return;

        if (codeExpiresIn <= 0) {
            setCodeSent(false);
            setCodeExpiresIn(null);
            Toast.fire({
                icon: 'warning',
                title: 'O código de verificação expirou. Por favor, solicite um novo código.'
            });
            fetchAuthStatus();
            return;
        }

        const timer = setInterval(() => {
            setCodeExpiresIn(prev => (prev !== null && prev > 0 ? Math.floor(prev) - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [codeSent, codeExpiresIn]);

    // Recarregar status ao alternar para a aba de autorização
    useEffect(() => {
        if (isOpen && activeTab === 'authorization' && isCompositor && !isPromoter) {
            fetchAuthStatus();
        }
    }, [isOpen, activeTab, isCompositor, isPromoter]);

    // Recarregar status ao retornar para a janela ou aba do navegador
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible' && isOpen && activeTab === 'authorization' && isCompositor && !isPromoter) {
                fetchAuthStatus();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', handleVisibilityChange);
        };
    }, [isOpen, activeTab, isCompositor, isPromoter]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        let finalValue = value;

        // Máscaras simples
        if (name === 'cpf') {
            finalValue = value.replace(/\D/g, '')
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
                .substring(0, 14);
        } else if (name === 'cnpj') {
            finalValue = value.replace(/\D/g, '')
                .replace(/^(\d{2})(\d)/, '$1.$2')
                .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
                .replace(/\.(\d{3})(\d)/, '.$1/$2')
                .replace(/(\d{4})(\d)/, '$1-$2')
                .substring(0, 18);
        } else if (name === 'cep') {
            finalValue = value.replace(/\D/g, '')
                .replace(/(\d{5})(\d)/, '$1-$2')
                .substring(0, 9);
        } else if (name === 'name') {
            finalValue = capitalizeProperName(value, true);
        } else if (name === 'nome_artistico') {
            finalValue = capitalizeProperName(value, false, true);
        }

        setFormData(prev => ({ ...prev, [name]: finalValue }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
    };

    const handleCepBlur = async () => {
        const cep = formData.cep.replace(/\D/g, '');
        if (cep.length === 8) {
            try {
                const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const data = await response.json();
                if (!data.erro) {
                    setFormData(prev => ({
                        ...prev,
                        logradouro: data.logradouro,
                        bairro: data.bairro,
                        cidade: data.localidade,
                        estado: data.uf
                    }));
                    
                    // Focar automaticamente no campo número após preencher o endereço
                    setTimeout(() => {
                        numeroRef.current?.focus();
                    }, 100);
                }
            } catch (error) {
                console.error("Erro ao buscar CEP", error);
            }
        }
    };

    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();

        if (!isFormComplete) {
            const validationErrors = getProfileFieldErrors(validationData);
            const formattedErrors = Object.keys(validationErrors).reduce((acc, key) => {
                acc[key] = [validationErrors[key]];
                return acc;
            }, {});
            setErrors(formattedErrors);

            const firstIncompleteTab = getFirstIncompleteProfileTab(validationData);
            setActiveTab(firstIncompleteTab);

            Swal.fire({
                icon: 'warning',
                title: 'Complete seu cadastro',
                html: `Por favor, preencha todos os campos obrigatórios em destaque.<br/><br/><b>Pendências:</b> ${incompleteLabels.join(', ')}.`,
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' },
            });
            return;
        }

        // Validação em tempo real dos perfis de redes sociais preenchidos
        const socialErrors = {};
        if (formData.redes_sociais && typeof formData.redes_sociais === 'object') {
            Object.entries(formData.redes_sociais).forEach(([plat, val]) => {
                if (val && String(val).trim() !== '') {
                    const res = validateSocialHandle(plat, val);
                    if (!res.valid) {
                        socialErrors[`redes_sociais.${plat}`] = res.error;
                    }
                }
            });
        }

        if (Object.keys(socialErrors).length > 0) {
            setErrors(prev => ({ ...prev, ...socialErrors }));
            setActiveTab('contact');
            Swal.fire({
                icon: 'error',
                title: 'Rede social inválida',
                html: 'Existe pelo menos um perfil de rede social informado com formato inválido.<br/>Verifique os campos destacados em vermelho na aba Contato.',
                confirmButtonText: 'Revisar',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' },
            });
            return;
        }

        setLoading(true);
        setErrors({});
        setSaveSuccess(false);

        try {
            const response = await axios.post('/escritorio-virtual/profile/update', formData);
            if (response.data.success) {
                setSaveSuccess(true);
                
                Toast.fire({
                    icon: 'success',
                    title: 'Dados salvos com sucesso!'
                });

                setTimeout(() => {
                    setSaveSuccess(false);
                    if (pending_consents?.length > 0) {
                        setActiveTab('consents');
                    } else {
                        setIsOpen(false);
                    }
                    router.reload({ only: ['auth', 'aptidao_operacional', 'pending_consents'] });
                    window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
                }, 1200);
            }
        } catch (error) {
            if (error.response?.status === 422) {
                const formErrors = error.response.data.errors || {};
                setErrors(formErrors);
                
                const tabFields = {
                    identity: ['name', 'nome_artistico', 'genero_tratamento', 'pronomes', 'cpf', 'rg', 'org_expeditor', 'data_nascimento', 'nacionalidade'],
                    address: ['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'estado'],
                    contact: ['phone', 'whatsapp', 'redes_sociais']
                };

                for (const [tab, fields] of Object.entries(tabFields)) {
                    if (fields.some(field => formErrors[field])) {
                        setActiveTab(tab);
                        break;
                    }
                }

                Swal.fire({
                    title: 'Verifique os Dados',
                    text: 'Existem erros de preenchimento em uma ou mais abas.',
                    icon: 'error',
                    customClass: { popup: 'rounded-[30px]', confirmButton: 'bg-indigo-600 px-6 py-2 rounded-xl text-white font-bold' }
                });
            } else {
                console.error(error);
                Swal.fire('Erro', 'Ocorreu um erro ao salvar o perfil.', 'error');
            }
        } finally {
            setLoading(false);
        }
    };


    const handleScrollTerm = (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target;
        if (scrollHeight - scrollTop <= clientHeight + 50) {
            setHasReadTerm(true);
        }
    };

    const handleRevocationTermScroll = (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target;
        if (scrollTop + clientHeight >= scrollHeight - 50) {
            setHasReadRevocationTerm(true);
        }
    };

    const handleSendAuthCode = async () => {
        if (!acceptedTerm) return;
        if (!canAccessComposerTabs) {
            showProfileLockAlert();
            return;
        }
        setAuthLoading(true);
        try {
            const termContent = termRef.current?.innerText || '';
            const response = await axios.post('/escritorio-virtual/composer/send-code', { term_content: termContent });
            if (response.data.success) {
                setCodeSent(true);
                if (response.data.expires_in_seconds) {
                    setCodeExpiresIn(Math.floor(Number(response.data.expires_in_seconds) || 0));
                }
                Toast.fire({ icon: 'success', title: 'Código enviado para seu e-mail!' });
                fetchAuthStatus();
            }
        } catch (error) {
            const msg = error.response?.data?.message || 'Não foi possível enviar o código.';
            const missingFields = error.response?.data?.missing_fields;

            if (missingFields && missingFields.length > 0) {
                const tab = getFirstIncompleteProfileTab(formData);
                Swal.fire({
                    icon: 'warning',
                    title: 'Complete seu cadastro',
                    html: `Preencha todos os campos obrigatórios antes de assinar o mandato.<br/><br/><b>Pendências:</b> ${missingFields.join(', ')}.`,
                    confirmButtonText: 'Ir para o cadastro',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' },
                }).then(() => setActiveTab(tab));
            } else if (msg.includes('KYC') || msg.includes('Verificação') || msg.includes('identidade') || msg.includes('CPF')) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Verificação KYC Necessária',
                    html: `<p class="text-sm text-slate-600 mb-2">${msg}</p>`,
                    confirmButtonText: 'Ir para Verificação KYC',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' },
                }).then(() => setActiveTab('kyc'));
            } else {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção',
                    text: msg,
                    confirmButtonText: 'Entendido',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' },
                });
            }
        } finally {
            setAuthLoading(false);
        }

    };

    const handleVerifyAuthCode = async () => {
        const code = authCode.join('');
        if (code.length < 6) return;
        setAuthLoading(true);
        try {
            const response = await axios.post('/escritorio-virtual/composer/verify-code', { code });
            if (response.data.success) {
                setAuthorizationStatus(prev => ({ ...prev, authorized: true, details: response.data.details }));
                
                Swal.fire({
                    title: 'Autorização Concluída!',
                    text: 'Sua autorização foi assinada e registrada com sucesso.',
                    icon: 'success',
                    confirmButtonColor: '#4352AF',
                    customClass: { popup: 'rounded-[30px]' }
                });
                
                // Limpa estados e mantém na aba para ver o sucesso
                setCodeSent(false);
                setCodeExpiresIn(null);
                setAuthCode(['', '', '', '', '', '']);
                fetchAuthStatus();
            }
        } catch (error) {
            const isExpired = error.response?.data?.code_expired;
            Toast.fire({ icon: 'error', title: error.response?.data?.message || 'Código inválido.' });
            if (isExpired) {
                setCodeSent(false);
                setCodeExpiresIn(null);
                setAuthCode(['', '', '', '', '', '']);
                fetchAuthStatus();
            }
        } finally {
            setAuthLoading(false);
        }
    };

    const handleSendRevocationCode = async () => {
        if (!acceptedRevocationTerm) return;
        setAuthLoading(true);
        try {
            const response = await axios.post('/escritorio-virtual/composer/send-revocation-code');
            if (response.data.success) {
                setRevocationCodeSent(true);
                Toast.fire({ icon: 'success', title: 'Código de revogação enviado!' });
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: 'Erro ao enviar código.' });
        } finally {
            setAuthLoading(false);
        }
    };

    const handleVerifyRevocationCode = async () => {
        const code = revocationCode.join('');
        if (code.length < 6) return;
        setAuthLoading(true);
        try {
            const response = await axios.post('/escritorio-virtual/composer/verify-revocation-code', { code });
            if (response.data.success) {
                setRevocationSuccess({
                    pdf_url: response.data.pdf_url,
                    hash: response.data.hash,
                    date: response.data.date,
                    content: response.data.content,
                    title: response.data.title
                });
                
                Toast.fire({
                    icon: 'success',
                    title: 'Autorização Revogada com Sucesso!'
                });
                
                setRevocationCodeSent(false);
                setRevocationCode(['', '', '', '', '', '']);
                fetchAuthStatus();
            }
        } catch (error) {
            Toast.fire({ icon: 'error', title: error.response?.data?.message || 'Código inválido.' });
        } finally {
            setAuthLoading(false);
        }
    };

    const handleCodeChange = (index, value) => {
        if (!/^\d*$/.test(value)) return;
        const newCode = [...authCode];
        newCode[index] = value.substring(value.length - 1);
        setAuthCode(newCode);

        // Mover para o próximo input
        if (value && index < 5) {
            codeInputsRef.current[index + 1]?.focus();
        }
    };

    const handleRevocationCodeChange = (index, value) => {
        if (!/^\d*$/.test(value)) return;
        const newCode = [...revocationCode];
        newCode[index] = value.substring(value.length - 1);
        setRevocationCode(newCode);

        if (value && index < 5) {
            revocationCodeInputsRef.current[index + 1]?.focus();
        }
    };

    const handlePaste = (e) => {
        const pasteData = e.clipboardData.getData('text').trim().slice(0, 6).replace(/[^0-9]/g, '');
        if (pasteData.length > 0) {
            const newCode = [...authCode];
            pasteData.split('').forEach((char, i) => {
                if (i < 6) newCode[i] = char;
            });
            setAuthCode(newCode);
            
            const nextIndex = Math.min(pasteData.length, 5);
            codeInputsRef.current[nextIndex]?.focus();
            e.preventDefault();
        }
    };

    const handleRevocationPaste = (e) => {
        const pasteData = e.clipboardData.getData('text').trim().slice(0, 6).replace(/[^0-9]/g, '');
        if (pasteData.length > 0) {
            const newCode = [...revocationCode];
            pasteData.split('').forEach((char, i) => {
                if (i < 6) newCode[i] = char;
            });
            setRevocationCode(newCode);
            
            const nextIndex = Math.min(pasteData.length, 5);
            revocationCodeInputsRef.current[nextIndex]?.focus();
            e.preventDefault();
        }
    };

    const handleKeyDown = (index, e, type) => {
        if (e.key === 'Backspace' || e.key === 'Delete') {
            const code = type === 'auth' ? authCode : revocationCode;
            const setCode = type === 'auth' ? setAuthCode : setRevocationCode;
            const refs = type === 'auth' ? codeInputsRef : revocationCodeInputsRef;

            if (code[index] === '' && index > 0) {
                const newCode = [...code];
                newCode[index - 1] = '';
                setCode(newCode);
                refs.current[index - 1]?.focus();
            }
        }
    };

    if (!isOpen) return null;

    const tabs = [
        { id: 'identity', label: 'Identidade', icon: 'fa-id-card' },
        { id: 'address', label: 'Endereço', icon: 'fa-location-dot' },
        { id: 'contact', label: 'Contato', icon: 'fa-share-nodes' },
        ...(!isEditora ? [{ id: 'kyc', label: 'Verificação KYC', icon: 'fa-user-shield' }] : []),
        { id: 'aptidao', label: 'Validação APO', icon: 'fa-clipboard-check' },
    ];

    const handlePhotoClick = () => {
        // Mantra o modal aberto enquanto seleciona a foto
        window.dispatchEvent(new CustomEvent('triggerPhotoUpdate'));
    };

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            <div 
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
                onClick={handleAttemptClose}
            ></div>
            <div className="relative bg-white w-full max-w-4xl rounded-[40px] shadow-2xl animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh] overflow-hidden">
                
                <ModalHeader
                    title="Configurações de Perfil"
                    subtitle="Mantenha seus dados atualizados para documentos jurídicos e personalização da plataforma."
                    icon="fas fa-user-cog"
                    onClose={handleAttemptClose}
                    roundedTop="rounded-t-[40px]"
                />


                {/* Tabs Navigation */}
                <div className="shrink-0 w-full max-w-full overflow-x-auto pt-2 pb-4 custom-scrollbar-hide mt-2 scroll-smooth">
                    <div className="flex items-center gap-2">
                        {/* Left indent as first flex item — always included in scroll width */}
                        <div className="shrink-0 w-4 sm:w-8" aria-hidden="true"></div>
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                ref={el => tabRefs.current[tab.id] = el}
                                type="button"
                                onClick={(e) => handleTabChange(tab.id, e)}
                                className={`shrink-0 flex items-center justify-center gap-2 px-4 sm:px-5 h-[44px] sm:h-[46px] rounded-2xl font-bold text-xs sm:text-sm transition-all focus:outline-none focus:ring-0 ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-slate-50 text-slate-400 hover:bg-slate-100'}`}
                            >
                                <i className={`fas ${tab.icon} text-xs`}></i>
                                {tab.label}
                            </button>
                        ))}
                        {hasConsentsTab && (
                            <button 
                                ref={el => tabRefs.current['consents'] = el}
                                type="button"
                                onClick={(e) => handleTabChange('consents', e)} 
                                className={`shrink-0 flex items-center justify-center gap-2 px-4 sm:px-5 h-[44px] sm:h-[46px] rounded-2xl font-bold text-xs sm:text-sm transition-all focus:outline-none focus:ring-0 ${activeTab === 'consents' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                            >
                                <i className={`fas fa-shield-halved text-xs`}></i>
                                Consentimentos
                            </button>
                        )}
                        {isCompositor && !isPromoter && (
                            <button 
                                ref={el => tabRefs.current['authorization'] = el}
                                type="button"
                                onClick={(e) => handleTabChange('authorization', e)} 
                                className={`shrink-0 flex items-center justify-center gap-2 px-4 sm:px-5 h-[44px] sm:h-[46px] rounded-2xl font-bold text-xs sm:text-sm transition-all focus:outline-none focus:ring-0 ${activeTab === 'authorization' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : (!canAccessComposerTabs ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100')}`}
                            >
                                <i className={`fas ${!canAccessComposerTabs ? 'fa-lock' : 'fa-file-contract'} text-xs`}></i>
                                Autorização
                            </button>
                        )}
                        {isCompositor && !isPromoter && (authorizationStatus?.authorized || authorizationStatus?.revoked || revocationSuccess) && (
                            <button 
                                ref={el => tabRefs.current['revocation'] = el}
                                type="button"
                                onClick={(e) => handleTabChange('revocation', e)} 
                                className={`shrink-0 flex items-center justify-center gap-2 px-4 sm:px-5 h-[44px] sm:h-[46px] rounded-2xl font-bold text-xs sm:text-sm transition-all focus:outline-none focus:ring-0 ${activeTab === 'revocation' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : (!canAccessComposerTabs ? 'bg-slate-100 text-slate-300 cursor-not-allowed' : 'bg-rose-50 text-rose-600 hover:bg-rose-100')}`}
                            >
                                <i className={`fas ${!canAccessComposerTabs ? 'fa-lock' : 'fa-file-signature'} text-xs`}></i>
                                Revogação
                            </button>
                        )}
                        {/* Right spacer as last flex item — always included in scroll width, never clipped */}
                        <div className="shrink-0 w-4 sm:w-8" aria-hidden="true"></div>
                    </div>
                </div>

                {/* Form Content */}
                <div ref={formContentRef} className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 md:p-8 custom-scrollbar">
                    {activeTab === 'identity' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            {/* Avatar/Photo Section */}
                            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 p-4 sm:p-6 bg-slate-50 rounded-[24px] sm:rounded-[30px] border border-slate-100 mb-2">
                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-indigo-600 border-4 border-white shadow-xl flex items-center justify-center text-white text-2xl sm:text-3xl font-black overflow-hidden shrink-0">
                                    {user?.photo_url ? (
                                        <UserProfileImage user={user} alt={user.name} className="w-full h-full object-cover" sizes="80px" />
                                    ) : (
                                        user?.name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'U'
                                    )}
                                </div>
                                <div className="flex-1 text-center sm:text-left">
                                    <h4 className="font-black text-slate-800 leading-tight">Sua Foto de Perfil</h4>
                                    <p className="text-xs text-slate-400 font-bold mt-0.5">Visível em contratos e no dashboard.</p>
                                    <button 
                                        type="button" 
                                        onClick={handlePhotoClick}
                                        className="mt-3 text-xs font-black bg-white text-indigo-600 border border-slate-200 px-4 py-2.5 rounded-xl shadow-sm hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all active:scale-95 cursor-pointer"
                                    >
                                        <i className="fas fa-camera mr-2"></i> Alterar Foto de Perfil
                                    </button>
                                </div>
                            </div>

                            {/* Nova Seção: Identidade na Plataforma */}
                            {!isEditora && (
                                <>
                                    <div className="px-1">
                                        <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">Identidade</h3>
                                        <p className="text-slate-400 text-xs sm:text-sm font-medium mt-1">
                                            Informe como deseja ser identificado(a) na plataforma. Esses dados são usados na comunicação e na exibição do seu perfil.
                                        </p>
                                    </div>
                                    <div className="p-4 sm:p-6 md:p-8 bg-[#f8f9ff] border border-[#e5e8ff] rounded-[24px] sm:rounded-[30px] shadow-sm">
                                        <div className="grid grid-cols-12 gap-5 sm:gap-6 items-start">
                                            {/* Campo 1: Como deseja ser identificado(a)? */}
                                            <div className="col-span-12 md:col-span-6 lg:col-span-5">
                                                <label className="block text-[11px] font-black text-[#5a6e85] uppercase tracking-wider mb-2.5 px-1 md:whitespace-nowrap">
                                                    Como deseja ser identificado(a)?
                                                </label>
                                                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                                                    {['Feminino', 'Masculino', 'Neutro'].map((opt) => {
                                                        const value = opt.toLowerCase();
                                                        const isSelected = formData.genero_tratamento === value;
                                                        return (
                                                            <button
                                                                key={opt}
                                                                type="button"
                                                                onClick={() => setFormData(prev => ({ ...prev, genero_tratamento: value }))}
                                                                className={`w-full flex items-center justify-center h-[46px] sm:h-[48px] px-1 sm:px-3 rounded-xl sm:rounded-2xl font-bold text-[11px] sm:text-[13px] transition-all border ${
                                                                    isSelected 
                                                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100/50' 
                                                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 cursor-pointer'
                                                                }`}
                                                            >
                                                                {opt === 'Feminino' && (
                                                                    <svg className={`w-3.5 h-3.5 mr-1 sm:mr-1.5 shrink-0 ${isSelected ? 'text-white' : 'text-indigo-600'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                        <circle cx="12" cy="10" r="6"></circle>
                                                                        <line x1="12" y1="16" x2="12" y2="22"></line>
                                                                        <line x1="9" y1="19" x2="15" y2="19"></line>
                                                                    </svg>
                                                                )}
                                                                {opt === 'Masculino' && (
                                                                    <svg className={`w-3.5 h-3.5 mr-1 sm:mr-1.5 shrink-0 ${isSelected ? 'text-white' : 'text-indigo-600'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                        <circle cx="10" cy="14" r="6"></circle>
                                                                        <line x1="14" y1="10" x2="19" y2="5"></line>
                                                                        <polyline points="14 5 19 5 19 10"></polyline>
                                                                    </svg>
                                                                )}
                                                                {opt === 'Neutro' && (
                                                                    <svg className={`w-3 h-3 mr-1 sm:mr-1.5 shrink-0 ${isSelected ? 'text-white' : 'text-indigo-600'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                        <circle cx="12" cy="12" r="9"></circle>
                                                                    </svg>
                                                                )}
                                                                <span className="truncate">{opt}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                                <span className="block text-[11px] text-slate-400 font-medium leading-relaxed mt-2 px-1">Isso define a forma de tratamento na plataforma (ex.: compositora, bem-vinda).</span>
                                            </div>

                                            {/* Campo 2: Pronomes (Opcional) */}
                                            <div className="col-span-12 md:col-span-3 lg:col-span-3">
                                                <label className="block text-[11px] font-black text-[#5a6e85] uppercase tracking-wider mb-3 px-1 md:whitespace-nowrap">
                                                    Pronomes (Opcional)
                                                </label>
                                                <div className="relative">
                                                    <select
                                                        name="pronomes-select"
                                                        value={showCustomPronoun ? 'Personalizado' : formData.pronomes}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            if (val === 'Personalizado') {
                                                                setShowCustomPronoun(true);
                                                                setFormData(prev => ({ ...prev, pronomes: '' }));
                                                            } else {
                                                                setShowCustomPronoun(false);
                                                                setFormData(prev => ({ ...prev, pronomes: val }));
                                                            }
                                                        }}
                                                        className="w-full h-[48px] border border-slate-200 rounded-2xl pl-5 pr-10 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white appearance-none cursor-pointer"
                                                    >
                                                        <option value="">Selecione...</option>
                                                        <option value="Ela / Dela">Ela / Dela</option>
                                                        <option value="Ele / Dele">Ele / Dele</option>
                                                        <option value="Elu / Delu">Elu / Delu</option>
                                                        <option value="Personalizado">Personalizado...</option>
                                                    </select>
                                                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-slate-400">
                                                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                            <polyline points="6 9 12 15 18 9"></polyline>
                                                        </svg>
                                                    </div>
                                                </div>
                                                
                                                {showCustomPronoun && (
                                                    <input
                                                        type="text"
                                                        placeholder="Digite seus pronomes (ex: Ela/Dela/Eles)"
                                                        value={formData.pronomes}
                                                        onChange={(e) => setFormData(prev => ({ ...prev, pronomes: e.target.value }))}
                                                        className="w-full h-[48px] border border-slate-200 rounded-2xl px-5 mt-2 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                                                    />
                                                )}
                                                <span className="block text-[11px] text-slate-400 font-medium leading-relaxed mt-2.5 px-1">Usaremos seus pronomes em mensagens e interações.</span>
                                            </div>

                                            {/* Campo 3: Nome Artístico / Nome Público */}
                                            <div className="col-span-12 md:col-span-3 lg:col-span-4">
                                                <label className="block text-[11px] font-black text-[#5a6e85] uppercase tracking-wider mb-3 px-1 md:whitespace-nowrap">
                                                    Nome Artístico / Nome Público
                                                </label>
                                                <input 
                                                    name="nome_artistico" 
                                                    type="text" 
                                                    value={formData.nome_artistico} 
                                                    onChange={handleChange} 
                                                    className={`w-full h-[48px] border ${errors.nome_artistico ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all`} 
                                                    placeholder="Nome usado publicamente" 
                                                />
                                                {errors.nome_artistico && <p className="text-[10px] text-rose-500 font-bold mt-1 px-1">{errors.nome_artistico[0]}</p>}
                                                <span className="block text-[11px] text-slate-400 font-medium leading-relaxed mt-2.5 px-1">Nome usado publicamente na plataforma.</span>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}


                            {/* Seção: Dados Civis / PJ */}
                            <div className="pt-2 space-y-4">
                                <div className="px-1 border-b border-slate-100 pb-2">
                                    <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest px-1">
                                        {isPj ? 'Dados da Empresa / Editora' : 'Dados de Cadastro Civil'}
                                    </h3>
                                    <p className="text-slate-400 text-xs font-medium mt-1 px-1">
                                        {isPj ? 'Dados cadastrais da editora utilizados na emissão de contratos e parcerias.' : 'Utilizados exclusivamente para emissão de contratos e documentos oficiais.'}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {isPj && (
                                        <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 p-4 sm:p-5 bg-indigo-50/50 border border-indigo-100 rounded-2xl mb-1">
                                            <div className="md:col-span-2 flex items-center justify-between">
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-indigo-600 text-white uppercase tracking-wider">
                                                    <i className="fas fa-building text-[11px]"></i> Cadastro de Pessoa Jurídica
                                                </span>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Razão Social</label>
                                                <input 
                                                    name="razao_social" 
                                                    type="text" 
                                                    value={formData.razao_social} 
                                                    onChange={handleChange} 
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                                    placeholder="Razão Social completa" 
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nome Fantasia</label>
                                                <input 
                                                    name="nome_fantasia" 
                                                    type="text" 
                                                    value={formData.nome_fantasia} 
                                                    onChange={handleChange} 
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                                    placeholder="Nome Fantasia" 
                                                />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">CNPJ</label>
                                                <input 
                                                    name="cnpj" 
                                                    type="text" 
                                                    value={formData.cnpj} 
                                                    onChange={handleChange} 
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white" 
                                                    placeholder="00.000.000/0000-00" 
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">
                                            {isPj ? 'Nome do Responsável' : 'Nome Completo (nome civil)'}
                                        </label>
                                        <input 
                                            name="name" 
                                            type="text" 
                                            value={formData.name} 
                                            onChange={handleChange} 
                                            className={`w-full border ${errors.name ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all`} 
                                            placeholder={isPj ? 'Nome completo do responsável pela editora' : 'Seu nome completo civil'} 
                                        />
                                        {errors.name && <p className="text-[10px] text-rose-500 font-bold mt-1 px-1">{errors.name[0]}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">
                                            {isPj ? 'CPF do Responsável (opcional)' : 'CPF'}
                                        </label>
                                        <input name="cpf" type="text" value={formData.cpf} onChange={handleChange} className={`w-full border ${(errors.cpf || clientFieldErrors.cpf) ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all`} placeholder="000.000.000-00" />
                                        {(errors.cpf || clientFieldErrors.cpf) && (
                                            <p className="text-[10px] text-rose-500 font-bold mt-1 px-1">
                                                {errors.cpf?.[0] || clientFieldErrors.cpf}
                                            </p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">RG</label>
                                            <input name="rg" type="text" value={formData.rg} onChange={handleChange} className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Órgão Expedidor</label>
                                            <input name="org_expeditor" type="text" value={formData.org_expeditor} onChange={handleChange} className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all" placeholder="SSP/SP" />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">
                                            {isPj ? 'Data de Nascimento do Responsável' : 'Data de Nascimento'}
                                        </label>
                                        <input
                                            name="data_nascimento"
                                            type="date"
                                            value={formData.data_nascimento}
                                            onChange={handleChange}
                                            max={maxBirthDate}
                                            className={`w-full border ${(errors.data_nascimento || (!isPj && clientFieldErrors.data_nascimento)) ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all`}
                                        />
                                        {(errors.data_nascimento || (!isPj && clientFieldErrors.data_nascimento)) && (
                                            <p className="text-[10px] text-rose-500 font-bold mt-1 px-1">
                                                {errors.data_nascimento?.[0] || clientFieldErrors.data_nascimento}
                                            </p>
                                        )}
                                    </div>

                                    <div className="relative font-['Outfit']" ref={nationalityDropdownRef}>
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nacionalidade</label>
                                        
                                        <div className={`flex items-stretch border transition-all overflow-hidden bg-white border-slate-200 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 rounded-2xl`}>
                                            <button
                                                type="button"
                                                onClick={() => setIsNationalityOpen(!isNationalityOpen)}
                                                className="flex items-center gap-2 pl-6 pr-4 border-r border-slate-100 bg-slate-50 hover:bg-slate-100 transition-colors shrink-0 focus:outline-none"
                                            >
                                                <div className="w-6 h-4 rounded-[3px] overflow-hidden border border-slate-200/60 shadow-[0_1px_2px_rgba(0,0,0,0.05)] flex-shrink-0">
                                                    <img 
                                                        src={selectedNationalityCountry?.flagSvg} 
                                                        alt={selectedNationalityCountry?.iso2} 
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                                <i className={`fas fa-chevron-down text-[10px] text-slate-400 transition-transform ${isNationalityOpen ? 'rotate-180' : ''}`}></i>
                                            </button>

                                            <input 
                                                name="nacionalidade" 
                                                type="text" 
                                                value={formData.nacionalidade} 
                                                onChange={handleChange} 
                                                onClick={() => setIsNationalityOpen(true)}
                                                className="w-full h-[52px] px-5 outline-none border-none bg-transparent font-bold text-[15px] text-slate-800 placeholder:text-slate-300 placeholder:font-normal"
                                                placeholder="Selecione ou digite sua nacionalidade"
                                            />
                                        </div>

                                        {isNationalityOpen && (
                                            <div className="absolute top-[calc(100%+8px)] left-0 right-0 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-[100] animate-in fade-in zoom-in-95 duration-200">
                                                <div className="p-3 bg-slate-50 border-b border-slate-100">
                                                    <div className="relative">
                                                        <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                                        <input
                                                            type="text"
                                                            value={nationalitySearch}
                                                            onChange={e => setNationalitySearch(e.target.value)}
                                                            placeholder="Procurar país/nacionalidade..."
                                                            className="w-full h-10 pl-9 pr-4 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-indigo-500"
                                                            autoFocus
                                                        />
                                                    </div>
                                                </div>
                                                <div className="max-h-[200px] overflow-y-auto no-scrollbar py-1">
                                                    {countriesData
                                                        .filter(c => 
                                                            c.name.toLowerCase().includes(nationalitySearch.toLowerCase()) || 
                                                            c.iso2.toLowerCase().includes(nationalitySearch.toLowerCase()) ||
                                                            (c.iso2 === 'br' && 'brasileira'.includes(nationalitySearch.toLowerCase())) ||
                                                            (c.iso2 === 'br' && 'brasileiro'.includes(nationalitySearch.toLowerCase()))
                                                        )
                                                        .map(country => {
                                                            const text = getNationalityText(country);
                                                            return (
                                                                <button
                                                                    key={country.iso2}
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setFormData(prev => ({ ...prev, nacionalidade: text }));
                                                                        setIsNationalityOpen(false);
                                                                        setNationalitySearch('');
                                                                    }}
                                                                    className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors ${selectedNationalityCountry?.iso2 === country.iso2 ? 'bg-indigo-50' : ''}`}
                                                                >
                                                                    <div className="w-6 h-4 rounded-[2px] overflow-hidden border border-slate-200/60 flex-shrink-0">
                                                                        <img src={country.flagSvg} className="w-full h-full object-cover" />
                                                                    </div>
                                                                    <span className="text-sm font-medium text-slate-700 flex-1 text-left">{country.name}</span>
                                                                    <span className="text-sm font-bold text-indigo-600">{text}</span>
                                                                </button>
                                                            );
                                                        })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Informação Importante Info Box */}
                            {!isEditora && (
                                <div className="flex gap-4 p-5 bg-blue-50 border border-blue-100 rounded-[24px] items-start">
                                    <div className="w-10 h-10 rounded-xl bg-blue-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-100">
                                        <i className="fas fa-info-circle text-lg"></i>
                                    </div>
                                    <div className="text-xs text-blue-800 leading-relaxed font-medium">
                                        O campo <strong>“Como deseja ser identificado(a)”</strong> será usado para personalizar sua experiência na plataforma, incluindo mensagens, certificados, contratos e materiais oficiais.
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'address' && (
                        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="grid grid-cols-3 gap-5">
                                <div className="col-span-1">
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">CEP</label>
                                    <input name="cep" type="text" value={formData.cep} onChange={handleChange} onBlur={handleCepBlur} className={`w-full border ${errors.cep ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all`} placeholder="00000-000" />
                                    {errors.cep && <p className="text-[10px] text-rose-500 font-bold mt-1 px-1">{errors.cep[0]}</p>}
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2px-1">Logradouro</label>
                                    <input name="logradouro" type="text" value={formData.logradouro} onChange={handleChange} className={`w-full border ${errors.logradouro ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all`} placeholder="Rua, Avenida, etc" />
                                </div>
                                <div className="col-span-1">
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Número</label>
                                    <input ref={numeroRef} name="numero" type="text" value={formData.numero} onChange={handleChange} className={`w-full border ${errors.numero ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all`} />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Bairro</label>
                                    <input name="bairro" type="text" value={formData.bairro} onChange={handleChange} className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Cidade</label>
                                    <input name="cidade" type="text" value={formData.cidade} onChange={handleChange} className={`w-full border ${errors.cidade ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all`} />
                                </div>
                                <div className="col-span-1">
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Estado (UF)</label>
                                    <input name="estado" type="text" maxLength="2" value={formData.estado.toUpperCase()} onChange={handleChange} className={`w-full border ${errors.estado ? 'border-rose-300 bg-rose-50' : 'border-slate-200'} rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all`} placeholder="Ex: BA" />
                                </div>
                                <div className="col-span-3">
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Complemento</label>
                                    <input name="complemento" type="text" value={formData.complemento} onChange={handleChange} className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all" placeholder="Apto, Sala, Referência..." />
                                </div>
                            </div>
                        </div>
                    )}

                    {!isEditora && activeTab === 'kyc' && (
                        <KycTab user={user} onReloadUser={() => router.reload({ only: ['auth'] })} />
                    )}

                    {activeTab === 'aptidao' && (
                        <AptidaoTab user={user} onReloadUser={() => router.reload({ only: ['auth'] })} />
                    )}

                    {activeTab === 'contact' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div>
                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">E-mail de Login (Não alterável)</label>
                                <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3.5 text-slate-400 font-bold text-sm">
                                    <i className="fas fa-lock text-[10px]"></i>
                                    {user?.email}
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <PhoneInput 
                                    label="Celular Principal" 
                                    name="phone" 
                                    value={formData.phone} 
                                    onChange={(val) => handleChange({ target: { name: 'phone', value: val } })} 
                                    error={errors.phone ? errors.phone[0] : null}
                                    disabled={true}
                                />
                                <PhoneInput 
                                    label="WhatsApp" 
                                    name="whatsapp" 
                                    value={formData.whatsapp} 
                                    onChange={(val) => handleChange({ target: { name: 'whatsapp', value: val } })} 
                                    error={errors.whatsapp ? errors.whatsapp[0] : null}
                                />
                            </div>
                            {/* Seção Completa de Redes Sociais Zernio */}
                            <div className="pt-2 border-t border-slate-100">
                                <SocialNetworksEditor
                                    value={formData.redes_sociais}
                                    onChange={(updated) => setFormData(prev => ({ ...prev, redes_sociais: updated }))}
                                    serverErrors={errors}
                                />
                            </div>

                            {/* Espaçador inferior */}
                            <div className="h-16"></div>
                        </div>
                    )}

                    {!isPromoter && isCompositor && activeTab === 'authorization' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300 pb-12">
                            {!canAccessComposerTabs && (
                                <ProfileTabLockBanner
                                    labels={incompleteLabels}
                                    onGoToProfile={() => setActiveTab(getFirstIncompleteProfileTab(formData))}
                                />
                            )}
                            {canAccessComposerTabs && authorizationStatus?.authorized ? (
                                <div className="bg-emerald-50 border border-emerald-100 p-8 rounded-[40px] text-center mb-8">
                                    <div className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center text-white mx-auto mb-6 shadow-xl shadow-emerald-100">
                                        <i className="fas fa-check-double text-3xl"></i>
                                    </div>
                                    <h3 className="text-2xl font-black text-emerald-900 mb-2 tracking-tight">Autorização Ativa</h3>
                                    <p className="text-emerald-600 font-bold text-sm mb-8">Sua assinatura digital está validada e pronta para uso.</p>
                                    
                                    <div className="bg-white rounded-[30px] p-6 text-left border-2 border-emerald-100/50 mb-4 max-h-[400px] overflow-y-auto custom-scrollbar shadow-sm">
                                        <div className="flex items-center justify-center gap-3 border-b border-slate-200 pb-4 mb-6">
                                            <span className="bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm">
                                                {authorizationStatus?.platform?.term_version || 'v1.0'}
                                            </span>
                                            <h4 className="font-black text-slate-800 uppercase text-center tracking-tight">
                                                {authorizationStatus?.platform?.term_title || 'TERMO DE AUTORIZAÇÃO'}
                                            </h4>
                                        </div>
                                        <div 
                                            className="prose prose-indigo max-w-none legal-content"
                                            dangerouslySetInnerHTML={{ 
                                                __html: authorizationStatus?.platform?.auth_term_content
                                                    ?.replace(/\{\{user_name\}\}/g, formData.name || user.name)
                                                    ?.replace(/\{\{user_cpf\}\}/g, formData.cpf || user.cpf)
                                                    ?.replace(/\{\{user_email\}\}/g, user.email)
                                                    ?.replace(/\{\{razao_social_plataforma\}\}/g, authorizationStatus?.platform?.razao_social)
                                                    ?.replace(/\{\{nome_fantasia_plataforma\}\}/g, authorizationStatus?.platform?.nome_fantasia)
                                                    ?.replace(/\{\{cnpj_plataforma\}\}/g, authorizationStatus?.platform?.cnpj)
                                                    ?.replace(/\{\{endereco_plataforma\}\}/g, authorizationStatus?.platform?.address)
                                                    ?.replace(/\{\{protocolo\}\}/g, `#AUT-${String(authorizationStatus?.details?.id).padStart(6, '0')}`)
                                                    ?.replace(/\{\{hash_assinatura\}\}/g, authorizationStatus?.details?.hash)
                                                    ?.replace(/\{\{\s*data_assinatura_formatada\s*\}\}/g, authorizationStatus?.details?.verified_at)
                                                    ?.replace(/\{\{\s*assinatura_autorizante\s*\}\}/g, `
                                                        <div class="mt-8 p-6 border-2 border-emerald-100 bg-emerald-50/50 rounded-3xl text-left shadow-sm">
                                                            <div class="flex items-center gap-4 mb-4 pb-4 border-b border-emerald-100/50">
                                                                <div class="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-100">
                                                                    <i class="fas fa-certificate text-lg"></i>
                                                                </div>
                                                                <div>
                                                                    <div class="text-[11px] font-black text-emerald-800 uppercase tracking-widest">Assinado Digitalmente</div>
                                                                    <div class="text-[9px] font-bold text-emerald-600 uppercase tracking-tighter">Documento com Validade Jurídica (Lei 14.063/20)</div>
                                                                </div>
                                                            </div>
                                                            <div class="grid grid-cols-2 gap-6">
                                                                <div>
                                                                    <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Data e Hora</div>
                                                                    <div class="text-[11px] font-bold text-slate-700">${authorizationStatus?.details?.verified_at}</div>
                                                                </div>
                                                                <div>
                                                                    <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Endereço IP</div>
                                                                    <div class="text-[11px] font-bold text-slate-700">${authorizationStatus?.details?.ip_address || '---'}</div>
                                                                </div>
                                                                <div class="col-span-2">
                                                                    <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Protocolo / Hash de Segurança</div>
                                                                    <div class="text-[10px] font-mono font-bold text-emerald-700 break-all leading-relaxed">${authorizationStatus?.details?.hash}</div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    `)
                                            }} 
                                        />
                                    </div>

                                    <div className="flex flex-col gap-3">
                                        {authorizationStatus?.details?.pdf_url && (
                                            <a 
                                                href={authorizationStatus.details.pdf_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full px-5 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl text-[11px] sm:text-xs uppercase tracking-wider shadow-xl shadow-emerald-100 transition-all flex items-center justify-center gap-3 active:scale-[0.98] text-center"
                                            >
                                                <i className="fas fa-file-pdf text-lg shrink-0"></i>
                                                <span>Baixar Cópia do Mandato (PDF)</span>
                                            </a>
                                        )}
                                        
                                        <button 
                                            onClick={() => setActiveTab('identity')}
                                            className="w-full px-5 py-4 bg-white border-2 border-emerald-100 text-emerald-700 font-black rounded-2xl text-[11px] sm:text-xs uppercase tracking-wider hover:bg-emerald-50 transition-all flex items-center justify-center gap-2 text-center"
                                        >
                                            Verificar Meus Dados
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-center gap-2 mt-4 text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                                        <i className="fas fa-shield-alt text-xs"></i>
                                        Documento assinado digitalmente com validade jurídica
                                    </div>
                                </div>
                            ) : canAccessComposerTabs ? (
                                <>
                                    {authorizationStatus?.revoked && (
                                        <div className="bg-rose-50 border border-rose-100 p-6 rounded-[30px] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left mb-8 animate-in fade-in slide-in-from-top-2 duration-500">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-rose-100">
                                                    <i className="fas fa-ban text-xl"></i>
                                                </div>
                                                <div>
                                                    <h4 className="font-black text-rose-900 text-sm uppercase tracking-wide">Mandato Revogado</h4>
                                                    <p className="text-[10px] text-rose-700 font-bold opacity-80 uppercase tracking-tight mt-0.5">Revogado em: {authorizationStatus?.details?.revoked_at}</p>
                                                </div>
                                            </div>
                                            {authorizationStatus?.details?.revocation_pdf_url && (
                                                <a 
                                                    href={authorizationStatus.details.revocation_pdf_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] rounded-xl uppercase tracking-wider transition-all shadow-md shadow-rose-100 active:scale-95 shrink-0"
                                                >
                                                    <i className="fas fa-file-pdf text-sm"></i>
                                                    Baixar Distrato (PDF)
                                                </a>
                                            )}
                                        </div>
                                    )}

                                    <div className="bg-slate-50 rounded-[30px] border border-slate-100 p-1 overflow-hidden">
                                        <div 
                                            ref={termRef}
                                            onScroll={handleScrollTerm}
                                            className="h-64 overflow-y-auto p-6 text-sm text-slate-600 leading-relaxed custom-scrollbar font-medium"
                                        >
                                            {authorizationStatus?.platform?.term_content ? (
                                                <>
                                                    <div className="flex items-center justify-center gap-3 border-b border-slate-200 pb-4 mb-6">
                                                        <span className="bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm">
                                                            {authorizationStatus?.platform?.term_version || 'v1.0'}
                                                        </span>
                                                        <h4 className="font-black text-slate-800 uppercase text-center tracking-tight">
                                                            {authorizationStatus?.platform?.term_title || 'TERMO DE AUTORIZAÇÃO PARA REPRESENTAÇÃO E ASSINATURA DIGITAL'}
                                                        </h4>
                                                    </div>
                                                    <div 
                                                        className="prose prose-indigo max-w-none legal-content"
                                                        dangerouslySetInnerHTML={{ 
                                                            __html: authorizationStatus.platform.term_content
                                                                .replace(/\{\{user_name\}\}/g, formData.name || user.name)
                                                                .replace(/\{\{user_cpf\}\}/g, formData.cpf || user.cpf)
                                                                .replace(/\{\{user_email\}\}/g, user.email)
                                                                .replace(/\{\{razao_social_plataforma\}\}/g, authorizationStatus.platform.razao_social)
                                                                .replace(/\{\{nome_fantasia_plataforma\}\}/g, authorizationStatus.platform.nome_fantasia)
                                                                .replace(/\{\{cnpj_plataforma\}\}/g, authorizationStatus.platform.cnpj)
                                                                .replace(/\{\{endereco_plataforma\}\}/g, authorizationStatus.platform.address)
                                                        }} 
                                                    />
                                                </>
                                            ) : (
                                                <>
                                                    <div className="flex items-center justify-center gap-3 border-b border-slate-200 pb-4 mb-6">
                                                        <span className="bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm">
                                                            {authorizationStatus?.platform?.term_version || 'v1.0'}
                                                        </span>
                                                        <h4 className="font-black text-slate-800 uppercase text-center tracking-tight">
                                                            {authorizationStatus?.platform?.term_title || 'TERMO DE AUTORIZAÇÃO PARA REPRESENTAÇÃO E ASSINATURA DIGITAL'}
                                                        </h4>
                                                    </div>

                                                    <div id="composer-auth-term-content" className="space-y-6 text-left">
                                                        {authorizationStatus?.platform?.auth_term_content ? (
                                                            <div 
                                                                className="prose prose-indigo max-w-none legal-content"
                                                                dangerouslySetInnerHTML={{ 
                                                                    __html: authorizationStatus.platform.auth_term_content
                                                                        .replace(/\{\{user_name\}\}/g, formData.name || user.name)
                                                                        .replace(/\{\{user_cpf\}\}/g, formData.cpf || user.cpf)
                                                                        .replace(/\{\{user_email\}\}/g, user.email)
                                                                        .replace(/\{\{razao_social_plataforma\}\}/g, authorizationStatus.platform.razao_social)
                                                                        .replace(/\{\{nome_fantasia_plataforma\}\}/g, authorizationStatus.platform.nome_fantasia)
                                                                        .replace(/\{\{cnpj_plataforma\}\}/g, authorizationStatus.platform.cnpj)
                                                                        .replace(/\{\{endereco_plataforma\}\}/g, authorizationStatus.platform.address)
                                                                }} 
                                                            />
                                                        ) : (
                                                            <div className="text-slate-400 text-center py-12 italic font-medium">
                                                                Conteúdo do termo não disponível.
                                                            </div>
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <div 
                                        onClick={() => hasReadTerm && setAcceptedTerm(!acceptedTerm)}
                                        className={`flex items-center gap-3 p-2 ${hasReadTerm ? 'cursor-pointer' : ''}`}
                                    >
                                        <div 
                                            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all 
                                                ${acceptedTerm ? 'bg-emerald-500 border-emerald-500 text-white' : (hasReadTerm ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white')} 
                                                ${!hasReadTerm ? 'opacity-30 cursor-not-allowed' : ''}`}
                                        >
                                            {acceptedTerm && <i className="fas fa-check text-[10px]"></i>}
                                        </div>
                                        <p className={`text-xs font-bold select-none ${acceptedTerm ? 'text-emerald-600' : (hasReadTerm ? 'text-amber-600' : 'text-slate-400 italic')}`}>
                                            {hasReadTerm ? 'Li e aceito os termos de autorização acima.' : 'Por favor, role o termo até o final para ler e aceitar.'}
                                        </p>
                                    </div>

                                    {!codeSent ? (
                                        <button 
                                            type="button"
                                            disabled={!acceptedTerm || authLoading}
                                            onClick={handleSendAuthCode}
                                            className={`w-full font-black py-5 rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 
                                                ${acceptedTerm ? 'bg-emerald-600 text-white shadow-emerald-100 hover:bg-emerald-700' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                                        >
                                            {authLoading ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-paper-plane mr-2"></i>}
                                            {authLoading ? 'Enviando...' : 'Enviar Código para meu E-mail'}
                                        </button>
                                    ) : (
                                        <div className="animate-in fade-in zoom-in-95 duration-300">
                                            <p className="text-center text-[10px] font-black text-indigo-600 uppercase mb-2 tracking-widest">
                                                Insira o código de 6 dígitos enviado ao seu e-mail
                                            </p>

                                            {codeExpiresIn !== null && codeExpiresIn > 0 && (
                                                <div className="flex items-center justify-center gap-1.5 mb-4 text-xs font-bold text-amber-600 bg-amber-50 py-1.5 px-3 rounded-full w-fit mx-auto border border-amber-200">
                                                    <i className="far fa-clock"></i>
                                                    <span>Código válido por mais {formatRemainingTime(codeExpiresIn)}</span>
                                                </div>
                                            )}

                                            <div className="flex justify-center gap-3 mb-8">
                                                {authCode.map((digit, index) => (
                                                    <input 
                                                        key={index}
                                                        ref={el => codeInputsRef.current[index] = el}
                                                        type="text"
                                                        maxLength="1"
                                                        value={digit}
                                                        onChange={(e) => handleCodeChange(index, e.target.value)}
                                                        onKeyDown={(e) => handleKeyDown(index, e, 'auth')}
                                                        onPaste={handlePaste}
                                                        className="w-12 h-14 border-2 border-slate-200 rounded-xl text-center text-xl font-black text-indigo-600 focus:border-indigo-500 outline-none transition-all"
                                                    />
                                                ))}
                                            </div>

                                            <button 
                                                type="button"
                                                disabled={authCode.join('').length < 6 || authLoading}
                                                onClick={handleVerifyAuthCode}
                                                className={`w-full font-black py-5 rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all flex items-center justify-center gap-2 
                                                    ${authCode.join('').length < 6 || authLoading
                                                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none scale-100 pointer-events-none' 
                                                        : 'bg-emerald-600 text-white shadow-emerald-100 hover:bg-emerald-700 active:scale-[0.98]'}`}
                                            >
                                                {authLoading ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-signature mr-2"></i>}
                                                {authLoading ? 'Validando...' : 'Validar e Assinar Digitalmente'}
                                            </button>

                                            <button 
                                                type="button"
                                                onClick={() => {
                                                    setCodeSent(false);
                                                    setCodeExpiresIn(null);
                                                }}
                                                className="w-full mt-4 text-[10px] font-black text-slate-400 hover:text-indigo-600 transition-colors uppercase tracking-widest"
                                            >
                                                Não recebeu? Reenviar código
                                            </button>
                                        </div>
                                    )}
                                </>
                            ) : null}
                        </div>
                    )}

                    {activeTab === 'consents' && (
                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <ConsentsTab
                                user={user}
                                onSwitchTab={handleTabChange}
                                profileBlocked={false}
                                isAuthorized={!!user?.is_authorized || !!authorizationStatus?.authorized}
                                isPromoter={isPromoter}
                                isEditora={isEditora}
                            />
                        </div>
                    )}

                    {!isPromoter && isCompositor && activeTab === 'revocation' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300 pb-12">
                            {!canAccessComposerTabs && (
                                <ProfileTabLockBanner
                                    labels={incompleteLabels}
                                    onGoToProfile={() => setActiveTab(getFirstIncompleteProfileTab(formData))}
                                />
                            )}
                            {canAccessComposerTabs && (revocationSuccess || authorizationStatus?.revoked) ? (
                                <div className="animate-in fade-in zoom-in-95 duration-500">
                                    <div className="bg-rose-50 border border-rose-100 p-8 rounded-[40px] text-center mb-8">
                                        <div className="w-20 h-20 bg-rose-500 rounded-3xl flex items-center justify-center text-white mx-auto mb-6 shadow-xl shadow-rose-200">
                                            <i className="fas fa-check-double text-3xl"></i>
                                        </div>
                                        <h3 className="text-2xl font-black text-rose-900 mb-2 tracking-tight">Autorização Revogada</h3>
                                        <p className="text-rose-600 font-bold text-sm mb-8">Seu mandato para representação digital foi encerrado com sucesso.</p>
                                        
                                        <div className="bg-white rounded-[30px] p-6 text-left border-2 border-rose-100/50 mb-8 max-h-[400px] overflow-y-auto custom-scrollbar shadow-sm">
                                            <div className="flex items-center justify-center gap-3 border-b border-slate-200 pb-4 mb-6">
                                                <span className="bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm">
                                                    {revocationSuccess?.version || authorizationStatus?.details?.version || authorizationStatus?.platform?.revocation_term_version || 'v1.0'}
                                                </span>
                                                <h4 className="font-black text-slate-800 uppercase text-center tracking-tight">
                                                    {revocationSuccess?.title || authorizationStatus?.platform?.revocation_term_title || 'DISTRATO DE AUTORIZAÇÃO'}
                                                </h4>
                                            </div>
                                            <div 
                                                className="prose prose-sm prose-rose max-w-none legal-content text-[11px]"
                                                dangerouslySetInnerHTML={{ 
                                                    __html: (revocationSuccess?.content || authorizationStatus?.platform?.revocation_term_content || '')
                                                        .replace(/\{\{user_name\}\}/g, formData.name || user.name)
                                                        .replace(/\{\{user_cpf\}\}/g, formData.cpf || user.cpf)
                                                        .replace(/\{\{user_email\}\}/g, user.email)
                                                        .replace(/\{\{razao_social_plataforma\}\}/g, authorizationStatus?.platform?.razao_social)
                                                        .replace(/\{\{nome_fantasia_plataforma\}\}/g, authorizationStatus?.platform?.nome_fantasia)
                                                        .replace(/\{\{cnpj_plataforma\}\}/g, authorizationStatus?.platform?.cnpj)
                                                        .replace(/\{\{endereco_plataforma\}\}/g, authorizationStatus?.platform?.address)
                                                }} 
                                            />
                                        </div>

                                        <div className="flex flex-col gap-3">
                                            {(revocationSuccess?.pdf_url || authorizationStatus?.details?.revocation_pdf_url) && (
                                                <a 
                                                    href={revocationSuccess?.pdf_url || authorizationStatus?.details?.revocation_pdf_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="w-full px-5 py-4 bg-rose-700 hover:bg-rose-800 text-white font-black rounded-2xl text-[11px] sm:text-xs uppercase tracking-wider shadow-xl shadow-rose-100 transition-all flex items-center justify-center gap-3 active:scale-[0.98] text-center"
                                                >
                                                    <i className="fas fa-file-pdf text-lg shrink-0"></i>
                                                    <span>Baixar Cópia do Distrato (PDF)</span>
                                                </a>
                                            )}

                                            {revocationSuccess && (
                                                <button 
                                                    onClick={() => {
                                                        setRevocationSuccess(null);
                                                        setActiveTab('authorization');
                                                    }}
                                                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-black py-5 rounded-2xl text-xs uppercase tracking-widest shadow-xl shadow-rose-100 transition-all flex items-center justify-center gap-2 mt-2"
                                                >
                                                    Voltar para Autorização
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-center gap-2 mt-6 text-[10px] font-black text-rose-600 uppercase tracking-widest">
                                            <i className="fas fa-shield-alt text-xs"></i>
                                            Documento assinado digitalmente com validade jurídica
                                        </div>
                                    </div>
                                </div>
                            ) : canAccessComposerTabs ? (
                                <>
                                    <div className="bg-rose-50 border border-rose-100 p-6 rounded-[30px] mb-8 flex items-start gap-4">
                                        <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-rose-100">
                                            <i className="fas fa-exclamation-triangle text-xl"></i>
                                        </div>
                                        <div>
                                            <h4 className="font-black text-rose-900 text-sm uppercase tracking-wide">Revogação de Autorização</h4>
                                            <p className="text-xs text-rose-700 font-bold mt-1 leading-relaxed">
                                                Ao revogar este termo, a plataforma deixará de ter poderes para assinar contratos em seu nome imediatamente.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="bg-white border-2 border-slate-100 rounded-[30px] p-6 mb-8">
                                        <div className="flex items-center justify-center gap-3 border-b border-slate-200 pb-4 mb-6">
                                            <span className="bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm">
                                                {authorizationStatus?.platform?.revocation_term_version || 'v1.0'}
                                            </span>
                                            <h4 className="font-black text-slate-800 uppercase text-center tracking-tight">
                                                {authorizationStatus?.platform?.revocation_term_title || 'TERMO DE REVOGAÇÃO DE AUTORIZAÇÃO'}
                                            </h4>
                                        </div>
                                        <div 
                                            ref={revocationTermRef}
                                            onScroll={handleRevocationTermScroll}
                                            className="max-h-[300px] overflow-y-auto pr-4 custom-scrollbar"
                                        >
                                            {authorizationStatus?.platform?.revocation_term_content ? (
                                                <div 
                                                    className="prose prose-indigo max-w-none legal-content"
                                                    dangerouslySetInnerHTML={{ 
                                                        __html: authorizationStatus.platform.revocation_term_content
                                                            .replace(/\{\{user_name\}\}/g, formData.name || user.name)
                                                            .replace(/\{\{user_cpf\}\}/g, formData.cpf || user.cpf)
                                                            .replace(/\{\{user_email\}\}/g, user.email)
                                                            .replace(/\{\{razao_social_plataforma\}\}/g, authorizationStatus.platform.razao_social)
                                                            .replace(/\{\{nome_fantasia_plataforma\}\}/g, authorizationStatus.platform.nome_fantasia)
                                                            .replace(/\{\{cnpj_plataforma\}\}/g, authorizationStatus.platform.cnpj)
                                                            .replace(/\{\{endereco_plataforma\}\}/g, authorizationStatus.platform.address)
                                                    }} 
                                                />
                                            ) : (
                                                <div className="text-[13px] text-slate-600 space-y-6 leading-relaxed text-center py-10">
                                                    <div className="animate-pulse flex flex-col items-center">
                                                        <div className="w-12 h-12 bg-slate-100 rounded-full mb-4 flex items-center justify-center">
                                                            <i className="fas fa-file-contract text-slate-300"></i>
                                                        </div>
                                                        <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Carregando Termo de Revogação...</p>
                                                    </div>
                                                </div>
                                            )}
                                            <div className="h-20 flex items-center justify-center text-slate-300 italic text-xs font-bold border-t border-dashed border-slate-200 mt-8">
                                                Fim do documento. Role até aqui para habilitar a revogação.
                                            </div>
                                        </div>
                                    </div>

                                    <div 
                                        onClick={() => hasReadRevocationTerm && setAcceptedRevocationTerm(!acceptedRevocationTerm)}
                                        className={`flex items-center gap-3 p-2 ${hasReadRevocationTerm ? 'cursor-pointer' : ''}`}
                                    >
                                        <div 
                                            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all 
                                                ${acceptedRevocationTerm ? 'bg-rose-500 border-rose-500 text-white' : (hasReadRevocationTerm ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white')} 
                                                ${!hasReadRevocationTerm ? 'opacity-30 cursor-not-allowed' : ''}`}
                                        >
                                            {acceptedRevocationTerm && <i className="fas fa-check text-[10px]"></i>}
                                        </div>
                                        <p className={`text-xs font-bold select-none ${acceptedRevocationTerm ? 'text-rose-600' : (hasReadRevocationTerm ? 'text-amber-600' : 'text-slate-400 italic')}`}>
                                            {hasReadRevocationTerm ? 'Confirmo que desejo revogar os poderes.' : 'Por favor, role o termo até o final para ler e aceitar.'}
                                        </p>
                                    </div>

                                    {!revocationCodeSent ? (
                                        <button 
                                            type="button"
                                            disabled={!acceptedRevocationTerm || authLoading}
                                            onClick={handleSendRevocationCode}
                                            className={`w-full font-black py-5 rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 
                                                ${acceptedRevocationTerm ? 'bg-rose-600 text-white shadow-rose-100 hover:bg-rose-700' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                                        >
                                            {authLoading ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-ban mr-2"></i>}
                                            {authLoading ? 'Enviando...' : 'Enviar Código de Revogação'}
                                        </button>
                                    ) : (
                                        <div className="animate-in fade-in zoom-in-95 duration-300">
                                            <p className="text-center text-[10px] font-black text-rose-600 uppercase mb-4 tracking-widest">
                                                Insira o código de revogação enviado ao seu e-mail
                                            </p>
                                            <div className="flex justify-center gap-3 mb-8">
                                                {revocationCode.map((digit, index) => (
                                                    <input 
                                                        key={index}
                                                        ref={el => revocationCodeInputsRef.current[index] = el}
                                                        type="text"
                                                        maxLength="1"
                                                        value={digit}
                                                        onChange={(e) => handleRevocationCodeChange(index, e.target.value)}
                                                        onKeyDown={(e) => handleKeyDown(index, e, 'revocation')}
                                                        onPaste={index === 0 ? handleRevocationPaste : undefined}
                                                        className="w-12 h-14 border-2 border-slate-200 rounded-xl text-center text-xl font-black text-rose-600 focus:border-rose-500 outline-none transition-all"
                                                    />
                                                ))}
                                            </div>

                                            <button 
                                                type="button"
                                                disabled={revocationCode.join('').length < 6 || authLoading}
                                                onClick={handleVerifyRevocationCode}
                                                className={`w-full font-black py-5 rounded-2xl text-xs uppercase tracking-widest shadow-xl transition-all flex items-center justify-center gap-2 
                                                    ${revocationCode.join('').length < 6 || authLoading
                                                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none scale-100' 
                                                        : 'bg-rose-600 text-white shadow-rose-100 hover:bg-rose-700 active:scale-[0.98]'}`}
                                            >
                                                {authLoading ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-trash-alt mr-2"></i>}
                                                {authLoading ? 'Revogando...' : 'Confirmar Revogação Imediata'}
                                            </button>

                                            <button 
                                                type="button"
                                                onClick={() => setRevocationCodeSent(false)}
                                                className="w-full mt-4 text-[10px] font-black text-slate-400 hover:text-rose-600 transition-colors uppercase tracking-widest text-center"
                                            >
                                                Não recebeu? Reenviar código
                                            </button>
                                        </div>
                                    )}
                                </>
                            ) : null}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="shrink-0 px-6 py-4 md:px-8 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-4">
                    <div className="flex-1">
                        {isProfileTab && activeTab !== 'contact' ? (
                            <button 
                                type="button"
                                onClick={() => setActiveTab(activeTab === 'identity' ? 'address' : 'contact')}
                                className="text-sm font-semibold text-slate-500 hover:text-indigo-600 flex items-center gap-2 transition-colors cursor-pointer"
                            >
                                <span>Próxima Etapa</span>
                                <i className="fas fa-arrow-right text-[11px]"></i>
                            </button>
                        ) : isProfileTab ? (
                             <button 
                                type="button"
                                onClick={() => setActiveTab('identity')}
                                className="text-sm font-semibold text-slate-400 hover:text-slate-600 flex items-center gap-2 transition-colors cursor-pointer"
                            >
                                <i className="fas fa-arrow-left text-[11px]"></i>
                                <span>Voltar ao início</span>
                            </button>
                        ) : !canAccessComposerTabs ? (
                            <p className="text-[11px] font-semibold text-amber-600">
                                Salve o cadastro para desbloquear as demais abas
                            </p>
                        ) : null}
                    </div>
                    {isProfileTab && (
                    <button 
                        type="button"
                        onClick={handleSave}
                        disabled={loading || saveSuccess} 
                        className={`${saveSuccess ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'} text-sm font-semibold px-6 py-2.5 sm:px-7 sm:py-3 rounded-xl transition-all shadow-sm hover:shadow active:scale-[0.98] flex justify-center items-center min-w-[140px] sm:min-w-[160px] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer`}
                    >
                        {loading ? (
                            <i className="fas fa-spinner fa-spin mr-2 text-xs"></i>
                        ) : saveSuccess ? (
                            <i className="fas fa-check mr-2 text-xs"></i>
                        ) : (
                            <i className="fas fa-check-circle mr-2 text-xs"></i>
                        )}
                        <span>{loading ? 'Salvando...' : saveSuccess ? 'Dados Salvos!' : 'Salvar Perfil'}</span>
                    </button>
                    )}
                </div>
            </div>
        </div>
    );
}

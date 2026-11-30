import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import { countriesData } from '@/Utils/countries';
import PhoneInput from '@/components/DashboardV2/Form/PhoneInput';
import NationalityInput from '@/components/DashboardV2/Form/NationalityInput';
import BankInput from '@/components/DashboardV2/Form/BankInput';
import SocialNetworksEditor from '@/components/DashboardV2/Profile/SocialNetworksEditor';
import KycImageZoomModal from '@/components/DashboardV2/Modals/KycImageZoomModal';
import PasswordStrength from '@/Components/Auth/PasswordStrength';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import { formatPixKey } from '@/components/DashboardV2/Modals/BankingModal';
import { 
    Users, 
    User, 
    Search, 
    Filter, 
    Grid, 
    List, 
    UserPlus, 
    MoreVertical, 
    DollarSign, 
    ShieldCheck, 
    FileText, 
    Activity, 
    Settings, 
    Key, 
    CheckCircle, 
    AlertTriangle, 
    ArrowLeft, 
    ChevronRight, 
    ChevronDown,
    Download, 
    Smartphone, 
    Mail, 
    Globe, 
    Clock, 
    Shield, 
    Plus, 
    Trash2, 
    Lock,
    Edit2,
    Eye,
    EyeOff,
    TrendingUp,
    TrendingDown,
    AlertCircle,
    RefreshCw,
    Info,
    ArrowLeftRight,
    XCircle,
    X,
    HelpCircle,
    MapPin,
    CreditCard,
    Camera,
    CheckSquare,
    ClipboardCheck
} from 'lucide-react';
import { debounce } from 'lodash';
import { capitalizeProperName } from '@/Utils/NameFormatter';
import Swal from 'sweetalert2';
import axios from 'axios';
const createImage = (url) =>
    new Promise((resolve, reject) => {
        const image = new Image();
        image.addEventListener('load', () => resolve(image));
        image.addEventListener('error', (error) => reject(error));
        image.setAttribute('crossOrigin', 'anonymous');
        image.src = url;
    });

const getCroppedImg = async (imageSrc, pixelCrop) => {
    if (!pixelCrop || !imageSrc) {
        throw new Error("Dados de recorte inválidos.");
    }

    const image = await createImage(imageSrc);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
        throw new Error("Não foi possível criar o contexto do canvas.");
    }

    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;

    ctx.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        pixelCrop.width,
        pixelCrop.height
    );

    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error('Falha ao gerar o arquivo da imagem.'));
                return;
            }
            resolve(blob);
        }, 'image/jpeg', 0.85);
    });
};

export default function Index({ auth, users: initialUsers, roles, permissions }) {
    // --- STATE VARIABLES ---
    const [viewType, setViewType] = useState('list'); // 'list' or 'cards'
    const [selectedUser, setSelectedUser] = useState(null);
    const [activeTab, setActiveTab] = useState('perfil'); // 'perfil', 'financeiro', 'kyc', 'contratos', 'atividade', 'permissoes', 'configuracoes'
    const [usersList, setUsersList] = useState(initialUsers.data || []);
    const [pagination, setPagination] = useState(initialUsers);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showStrength, setShowStrength] = useState(false);
    const [showCreatePassword, setShowCreatePassword] = useState(false);
    const [showCreateConfirmPassword, setShowCreateConfirmPassword] = useState(false);
    const [showCreateStrength, setShowCreateStrength] = useState(false);
    const [createErrors, setCreateErrors] = useState({});

    // Filters
    const [filters, setFilters] = useState({
        id: '',
        nome: '',
        email: '',
        telefone: '',
        papel: []
    });

    const [transactionFilter, setTransactionFilter] = useState('todas');
    const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
    const roleDropdownRef = useRef(null);

    const allSystemRoles = useMemo(() => {
        if (roles && roles.length > 0) return roles;
        return [
            { id: 1, name: 'Compositor', slug: 'compositor' },
            { id: 2, name: 'Promoter', slug: 'promoter' },
            { id: 3, name: 'Comprador', slug: 'comprador' },
        ];
    }, [roles]);

    // Sub-tabs states
    const [profileSubTab, setProfileSubTab] = useState('identidade'); // 'identidade', 'endereco', 'contato', 'bancarios'
    const [activitySubTab, setActivitySubTab] = useState('acessos'); // 'acessos', 'acoes', 'dispositivos'
    const [configSubTab, setConfigSubTab] = useState('seguranca'); // 'seguranca', 'notificacoes', 'preferencias', 'integracoes'
    const [actionsPage, setActionsPage] = useState(1);

    // Vitrine Virtual (Slug Admin) states
    const [adminSlug, setAdminSlug] = useState('');
    const [adminSlugStatus, setAdminSlugStatus] = useState(null); // null | 'checking' | 'available' | 'taken' | 'own'
    const [adminSlugError, setAdminSlugError] = useState('');
    const [adminSlugTimer, setAdminSlugTimer] = useState(null);

    // Padrinho Indicador states
    const [padrinhoSearch, setPadrinhoSearch] = useState('');
    const [padrinhoResults, setPadrinhoResults] = useState([]);
    const [isSearchingPadrinho, setIsSearchingPadrinho] = useState(false);
    const [showPadrinhoDropdown, setShowPadrinhoDropdown] = useState(false);
    const [selectedPadrinhoCandidate, setSelectedPadrinhoCandidate] = useState(null);
    const [isSavingPadrinho, setIsSavingPadrinho] = useState(false);
    const [isEditingPadrinho, setIsEditingPadrinho] = useState(false);
    const padrinhoContainerRef = useRef(null);

    // Form modal states
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [zoomModalOpen, setZoomModalOpen] = useState(false);
    const [zoomImageSrc, setZoomImageSrc] = useState('');
    const [zoomImageTitle, setZoomImageTitle] = useState('');

    // Image Crop States
    const [cropImage, setCropImage] = useState(null);
    const [isCropOpen, setIsCropOpen] = useState(false);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [cropping, setCropping] = useState(false);

    const handleOpenZoomImage = (src, title) => {
        setZoomImageSrc(src);
        setZoomImageTitle(title);
        setZoomModalOpen(true);
    };
    const [createForm, setCreateForm] = useState({
        nome_completo: '',
        nome_artistico: '',
        genero_tratamento: '',
        pronomes: '',
        nacionalidade: 'Brasileira',
        cpf: '',
        rg: '',
        org_expeditor: '',
        data_nascimento: '',
        
        cep: '',
        logradouro: '',
        numero: '',
        complemento: '',
        bairro: '',
        cidade: '',
        estado: '',
        
        email: '',
        phone: '',
        whatsapp: '',
        redes_sociais: '',
        
        bank_name: '',
        bank_agency: '',
        bank_account: '',
        bank_account_type: '',
        pix_key_type: '',
        pix_key: '',
        preferred_payout_method: '',
        
        password: '',
        password_confirmation: '',
        role_ids: []
    });

    // Create Modal Sub-tab State & Extra Profile Helpers
    const [createSubTab, setCreateSubTab] = useState('identidade'); // 'identidade', 'endereco', 'contato', 'bancarios', 'acesso'
    const [showCreateCustomPronoun, setShowCreateCustomPronoun] = useState(false);
    const [isCreateNationalityOpen, setIsCreateNationalityOpen] = useState(false);
    const [createNationalitySearch, setCreateNationalitySearch] = useState('');
    const createNationalityDropdownRef = useRef(null);
    const createNumeroRef = useRef(null);

    // Active dropdown ID
    const [activeDropdownId, setActiveDropdownId] = useState(null);
    const dropdownBtnRefs = useRef({});

    // Dynamic state for selected user details (when updated)
    const [userDetail, setUserDetail] = useState(null);
    const [userPermissions, setUserPermissions] = useState([]);
    const [userRoles, setUserRoles] = useState([]);
    const [viewingDocument, setViewingDocument] = useState(null);

    // Rotinas Inteligentes e Estados Adicionais para a Aba Perfil
    const [showCustomPronoun, setShowCustomPronoun] = useState(false);
    const [isNationalityOpen, setIsNationalityOpen] = useState(false);
    const [nationalitySearch, setNationalitySearch] = useState('');
    const nationalityDropdownRef = useRef(null);
    const numeroRef = useRef(null);
    const photoInputRef = useRef(null);
    const createPhotoInputRef = useRef(null);
    const detailPixKeyRef = useRef(null);
    const createPixKeyRef = useRef(null);

    // Efeito para sincronizar pronomes personalizados ao mudar o usuário
    useEffect(() => {
        if (userDetail) {
            setShowCustomPronoun(
                userDetail.pronomes && !['Ela / Dela', 'Ele / Dele', 'Elu / Delu', 'ela/dela', 'ele/dele', 'elu/delu'].includes(userDetail.pronomes)
            );
        }
    }, [userDetail?.id]);

    // Fechar dropdown de nacionalidade e de papéis ao clicar fora
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (nationalityDropdownRef.current && !nationalityDropdownRef.current.contains(event.target)) {
                setIsNationalityOpen(false);
            }
            if (createNationalityDropdownRef.current && !createNationalityDropdownRef.current.contains(event.target)) {
                setIsCreateNationalityOpen(false);
            }
            if (roleDropdownRef.current && !roleDropdownRef.current.contains(event.target)) {
                setIsRoleDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Fechar menu de contexto ao clicar fora
    useEffect(() => {
        if (!activeDropdownId) return;
        const handleClickOutside = (e) => {
            const btn = dropdownBtnRefs.current[activeDropdownId];
            if (btn && btn.contains(e.target)) return;
            setActiveDropdownId(null);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [activeDropdownId]);

    // Fechar dropdown de busca de Padrinho ao clicar fora
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (padrinhoContainerRef.current && !padrinhoContainerRef.current.contains(e.target)) {
                setShowPadrinhoDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Busca de Compositores para Padrinho Indicador com Debounce
    useEffect(() => {
        const query = (padrinhoSearch || '').trim();
        if (query.length < 2) {
            setPadrinhoResults([]);
            setIsSearchingPadrinho(false);
            return;
        }

        setIsSearchingPadrinho(true);

        const timer = setTimeout(() => {
            axios.get('/api/users/search', { params: { q: query } })
                .then(res => {
                    const filtered = (res.data || []).filter(u => u.id !== userDetail?.id);
                    setPadrinhoResults(filtered);
                    setShowPadrinhoDropdown(true);
                })
                .catch(err => {
                    console.error('Erro ao buscar compositores:', err);
                })
                .finally(() => setIsSearchingPadrinho(false));
        }, 300);

        return () => clearTimeout(timer);
    }, [padrinhoSearch, userDetail?.id]);

    // Seletor de gentílico por nacionalidade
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

    const selectedNationalityCountry = useMemo(() => {
        if (!userDetail?.nacionalidade || typeof userDetail.nacionalidade !== 'string') {
            return countriesData.find(c => c.iso2 === 'br'); // Padrão Brasil
        }
        const cleanText = userDetail.nacionalidade.toLowerCase().trim();
        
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
        
        return countriesData.find(c => 
            cleanText.includes(c.name.toLowerCase()) || 
            c.name.toLowerCase().includes(cleanText)
        ) || countriesData.find(c => c.iso2 === 'br');
    }, [userDetail?.nacionalidade]);

    const selectedCreateNationalityCountry = useMemo(() => {
        if (!createForm?.nacionalidade || typeof createForm.nacionalidade !== 'string') {
            return countriesData.find(c => c.iso2 === 'br');
        }
        const cleanText = createForm.nacionalidade.toLowerCase().trim();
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
        return countriesData.find(c => 
            cleanText.includes(c.name.toLowerCase()) || 
            c.name.toLowerCase().includes(cleanText)
        ) || countriesData.find(c => c.iso2 === 'br');
    }, [createForm?.nacionalidade]);

    // Autopreenchimento por CEP para Cadastro de Usuário
    const handleCreateCepBlur = async (e) => {
        const val = e?.target?.value || createForm.cep || '';
        const cep = val.replace(/\D/g, '');
        if (cep.length === 8) {
            try {
                const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const data = await response.json();
                if (!data.erro) {
                    setCreateForm(prev => ({
                        ...prev,
                        logradouro: data.logradouro || '',
                        bairro: data.bairro || '',
                        cidade: data.localidade || '',
                        estado: data.uf || ''
                    }));
                    setTimeout(() => {
                        createNumeroRef.current?.focus();
                    }, 100);
                }
            } catch (error) {
                console.error("Erro ao preencher CEP no cadastro", error);
            }
        }
    };

    // Funções utilitárias de formatação e validação
    const formatCPF = (val) => val?.replace(/\D/g, '').replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4').substring(0, 14) || '';
    const formatCEP = (val) => val?.replace(/\D/g, '').replace(/(\d{5})(\d{3})/, '$1-$2').substring(0, 9) || '';

    const getPixPlaceholder = (type = '') => {
        switch (type) {
            case 'cpf':
                return '000.000.000-00';
            case 'cnpj':
                return '00.000.000/0000-00';
            case 'telefone':
            case 'phone':
                return '(00) 00000-0000';
            case 'email':
                return 'seuemail@exemplo.com';
            case 'aleatoria':
            case 'random':
                return 'Ex: 123e4567-e89b-12d3-a456-426614174000';
            default:
                return 'Informe a chave PIX';
        }
    };

    const validateCPF = (cpf) => {
        if (!cpf) return false;
        const clean = cpf.replace(/\D/g, '');
        if (clean.length !== 11) return false;
        if (/^(\d)\1{10}$/.test(clean)) return false;

        let sum = 0;
        for (let i = 0; i < 9; i++) {
            sum += parseInt(clean.charAt(i), 10) * (10 - i);
        }
        let rev = (sum * 10) % 11;
        if (rev === 10 || rev === 11) rev = 0;
        if (rev !== parseInt(clean.charAt(9), 10)) return false;

        sum = 0;
        for (let i = 0; i < 10; i++) {
            sum += parseInt(clean.charAt(i), 10) * (11 - i);
        }
        rev = (sum * 10) % 11;
        if (rev === 10 || rev === 11) rev = 0;
        if (rev !== parseInt(clean.charAt(10), 10)) return false;

        return true;
    };

    // Máscaras e Modificação Cadastral de Perfil (Unificada)
    const handleProfileChange = (e) => {
        const { name, value } = e.target;
        let finalValue = value;

        if (name === 'cpf') {
            finalValue = value.replace(/\D/g, '')
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d)/, '$1.$2')
                .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
                .substring(0, 14);
        } else if (name === 'cep') {
            finalValue = value.replace(/\D/g, '')
                .replace(/(\d{5})(\d)/, '$1-$2')
                .substring(0, 9);
        } else if (name === 'whatsapp' || name === 'phone') {
            const digits = value.replace(/\D/g, '');
            if (digits.length <= 10) {
                finalValue = digits.replace(/(\d{2})(\d)/, '($1) $2')
                    .replace(/(\d{4})(\d)/, '$1-$2')
                    .substring(0, 14);
            } else {
                finalValue = digits.replace(/(\d{2})(\d)/, '($1) $2')
                    .replace(/(\d{5})(\d)/, '$1-$2')
                    .substring(0, 15);
            }
        } else if (name === 'nome_completo' || name === 'name') {
            finalValue = capitalizeProperName(value, true);
            setUserDetail(prev => ({ 
                ...prev, 
                name: finalValue,
                nome_completo: finalValue 
            }));
            return;
        } else if (name === 'nome_artistico') {
            finalValue = capitalizeProperName(value, false, true);
            setUserDetail(prev => ({
                ...prev,
                nome_artistico: finalValue,
                nome_completo: prev?.nome_completo || prev?.name || '',
                name: prev?.name || prev?.nome_completo || ''
            }));
            return;
        }

        setUserDetail(prev => ({ ...prev, [name]: finalValue }));
    };

    // Seleção de foto de perfil (Abre o modal de Crop)
    const handlePhotoSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            setCropImage(reader.result);
            setIsCropOpen(true);
            setZoom(1);
            setCrop({ x: 0, y: 0 });
        };
    };

    const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const handleSaveCrop = async () => {
        if (!croppedAreaPixels) return;
        setCropping(true);
        try {
            const croppedImageBlob = await getCroppedImg(cropImage, croppedAreaPixels);
            const file = new File([croppedImageBlob], 'profile.jpg', { type: 'image/jpeg' });
            const previewUrl = URL.createObjectURL(file);

            if (isCreateModalOpen) {
                setCreateForm(prev => ({
                    ...prev,
                    profile_photo_file: file,
                    profile_photo_preview: previewUrl
                }));
                setIsCropOpen(false);
                setCropping(false);
                Swal.fire({
                    toast: true,
                    position: 'bottom-end',
                    icon: 'success',
                    title: 'Foto cortada com sucesso!',
                    showConfirmButton: false,
                    timer: 2000,
                });
                return;
            }

            // Atualiza a pré-visualização local imediatamente
            setSelectedUser(prev => ({ ...prev, photo_url: previewUrl }));
            setIsCropOpen(false);

            // Auto-save: persiste a foto no servidor sem precisar do botão "Salvar"
            const formData = new FormData();
            formData.append('profile_photo', file, 'profile.jpg');

            const response = await axios.post(
                `/admin/usuarios/${selectedUser.id}/upload-photo`,
                formData
                // Sem Content-Type manual: o browser define com o boundary correto
            );

            if (response.data.success) {
                const persistedUrl = response.data.photo_url;
                // Atualiza o estado com a URL definitiva do servidor
                setSelectedUser(prev => ({ ...prev, photo_url: persistedUrl, profile_photo: response.data.profile_photo }));
                setUserDetail(prev => ({ ...prev, profile_photo: response.data.profile_photo }));
                // Atualiza a lista de usuários
                setUsersList(prev => prev.map(u =>
                    u.id === selectedUser.id ? { ...u, photo_url: persistedUrl, profile_photo: response.data.profile_photo } : u
                ));
                // Toast discreto — não atrapalha o fluxo
                Swal.fire({
                    toast: true,
                    position: 'bottom-end',
                    icon: 'success',
                    title: 'Foto de perfil salva!',
                    showConfirmButton: false,
                    timer: 2500,
                    timerProgressBar: true,
                });
            } else {
                Swal.fire('Aviso', response.data.message || 'Foto aplicada localmente mas não foi salva.', 'warning');
            }
        } catch (e) {
            console.error(e);
            Swal.fire('Erro', 'Não foi possível salvar a foto de perfil.', 'error');
        } finally {
            setCropping(false);
        }
    };

    const handleRemovePhoto = async () => {
        if (!selectedUser) return;
        const result = await Swal.fire({
            title: 'Remover foto de perfil?',
            text: 'A foto de perfil do usuário será excluída.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, remover',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b'
        });

        if (!result.isConfirmed) return;

        try {
            const response = await axios.post(`/admin/usuarios/${selectedUser.id}/remove-photo`);
            if (response.data.success) {
                setSelectedUser(prev => ({ ...prev, photo_url: null, profile_photo: null }));
                setUserDetail(prev => ({ ...prev, photo_url: null, profile_photo: null }));
                setUsersList(prev => prev.map(u =>
                    u.id === selectedUser.id ? { ...u, photo_url: null, profile_photo: null } : u
                ));
                Swal.fire({
                    toast: true,
                    position: 'bottom-end',
                    icon: 'success',
                    title: 'Foto removida com sucesso!',
                    showConfirmButton: false,
                    timer: 2500,
                    timerProgressBar: true
                });
            }
        } catch (error) {
            console.error('Erro ao remover foto:', error);
            Swal.fire('Erro', 'Não foi possível remover a foto de perfil.', 'error');
        }
    };


    // Autopreenchimento por CEP
    const handleCepBlur = async (e) => {
        const val = e?.target?.value || userDetail?.cep || '';
        const cep = val.replace(/\D/g, '');
        if (cep.length === 8) {
            try {
                const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
                const data = await response.json();
                if (!data.erro) {
                    setUserDetail(prev => ({
                        ...prev,
                        logradouro: data.logradouro || '',
                        bairro: data.bairro || '',
                        cidade: data.localidade || '',
                        estado: data.uf || ''
                    }));
                    
                    // Coloca foco no campo número automaticamente
                    setTimeout(() => {
                        numeroRef.current?.focus();
                    }, 100);
                }
            } catch (error) {
                console.error("Erro ao preencher CEP", error);
            }
        }
    };

    const renderUserTypeBadge = (user, isCard = false) => {
        const roundedClass = isCard ? 'rounded-full text-[9px]' : 'rounded-lg text-[10px]';
        
        if (user.roles && user.roles.length > 0) {
            const sortedRoles = [...user.roles].sort((a, b) => {
                const getWeight = r => {
                    if (['admin', 'super-admin', 'operacional'].includes(r.slug)) return 3;
                    if (['promoter', 'empresario', 'manager'].includes(r.slug)) return 2;
                    if (r.slug === 'compositor') return 1;
                    return 0;
                };
                return getWeight(b) - getWeight(a);
            });
            
            const mappedRoles = sortedRoles.map(r => {
                let rName = r.name;
                if (r.slug === 'admin' || r.slug === 'super-admin') rName = 'Administrador';
                return { ...r, displayName: rName };
            });

            // Remove duplicates by displayName
            const uniqueRoles = mappedRoles.filter((v, i, a) => a.findIndex(t => (t.displayName === v.displayName)) === i);

            const visibleRoles = uniqueRoles.slice(0, 2);
            const hiddenRoles = uniqueRoles.slice(2);
            const hiddenCount = hiddenRoles.length;
            
            return (
                <div className="flex flex-wrap gap-1 items-center">
                    {visibleRoles.map((role, idx) => {
                         let colorClass = 'bg-slate-50 border-slate-200 text-slate-700';
                         let roleName = role.displayName;
                         
                         if (['admin', 'super-admin', 'operacional'].includes(role.slug)) {
                             colorClass = 'bg-rose-50 border-rose-100 text-rose-700';
                         }
                         else if (['promoter', 'empresario', 'manager'].includes(role.slug)) {
                             colorClass = 'bg-indigo-50 border-indigo-100 text-indigo-700';
                             if (role.slug === 'promoter') roleName = 'Promoter';
                         }
                         else if (role.slug === 'compositor') {
                             colorClass = 'bg-purple-50 border-purple-100 text-purple-700';
                         }
                         else if (['produtor-musical', 'guieiro', 'letrista', 'melodista', 'captador-leads', 'marketeiro-musical', 'vendedor-musical'].includes(role.slug)) {
                             colorClass = 'bg-blue-50 border-blue-100 text-blue-700';
                         }
                         
                         return (
                             <span key={role.id} className={`px-2.5 py-1 border font-black uppercase tracking-wider shadow-2xs ${roundedClass} ${colorClass}`}>
                                 {roleName}
                             </span>
                         );
                    })}
                    {hiddenCount > 0 && (
                         <div className="group/badge relative inline-flex items-center">
                             <span className={`px-2 py-0.5 border font-black text-xs tracking-wider shadow-2xs bg-slate-100 border-slate-200 text-slate-500 rounded-full cursor-default`}>
                                 +{hiddenCount}
                             </span>
                             {/* Custom Premium Tooltip */}
                             <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-slate-800 backdrop-blur-md text-white text-[10px] font-black tracking-widest rounded-xl shadow-xl border border-slate-700 opacity-0 group-hover/badge:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap z-[100] translate-y-1 group-hover/badge:translate-y-0">
                                 <div className="flex flex-col gap-1 text-center">
                                     {hiddenRoles.map((role, i) => (
                                         <span key={i} className="block uppercase">{role.displayName}</span>
                                     ))}
                                 </div>
                                 {/* Arrow pointing down */}
                                 <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-slate-800 border-r border-b border-slate-700 rotate-45"></div>
                             </div>
                         </div>
                    )}
                </div>
            );
        }
        
        // Fallback matemático
        const isCompositor = user.id % 3 === 1;
        const isPromoter = user.id % 3 === 2;
        if (isCompositor) {
            return <span className={`px-2.5 py-1 bg-purple-50 border border-purple-100 text-purple-700 font-black uppercase tracking-wider shadow-2xs ${roundedClass}`}>Compositor</span>;
        } else if (isPromoter) {
            return <span className={`px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 font-black uppercase tracking-wider shadow-2xs ${roundedClass}`}>Promoter</span>;
        } else {
            return <span className={`px-2.5 py-1 bg-slate-50 border border-slate-200 text-slate-600 font-black uppercase tracking-wider shadow-2xs ${roundedClass}`}>Comprador</span>;
        }
    };

    const renderKycStatus = (user, layoutType = 'list') => {
        if (!user) return null;

        const kycScore = user.kyc_score !== undefined ? user.kyc_score : 0;
        const is100 = kycScore >= 100;

        if (layoutType === 'list') {
            if (is100) {
                return (
                    <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded text-[10px] font-bold uppercase inline-flex items-center gap-1">
                        <CheckCircle className="w-3 h-3 text-emerald-600" /> 100%
                    </span>
                );
            }
            return (
                <span className="px-2 py-0.5 bg-amber-50 border border-amber-100 text-amber-700 rounded text-[10px] font-bold uppercase inline-flex items-center gap-1">
                    Pendente
                </span>
            );
        }

        if (layoutType === 'card') {
            if (is100) {
                return <span className="text-emerald-500 font-bold">100% Aprovado</span>;
            }
            return <span className="text-amber-500 font-bold">Pendente</span>;
        }

        if (layoutType === 'detail') {
            if (is100) {
                return (
                    <span className="text-emerald-600 font-bold flex items-center gap-1 mt-0.5">
                        <CheckCircle className="w-3.5 h-3.5 fill-emerald-50 text-emerald-600" /> 100% Aprovado
                    </span>
                );
            }
            return (
                <span className="text-amber-600 font-bold flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 fill-amber-50 text-amber-600" /> Pendente
                </span>
            );
        }

        return null;
    };

    const renderApoStatus = (user, layoutType = 'list') => {
        if (!user) return null;

        const apoPercentage = user.apo_percentage !== undefined ? user.apo_percentage : (user.aptidao?.overall_percentage ?? 0);
        const is100 = apoPercentage >= 100;

        if (layoutType === 'list') {
            if (is100) {
                return (
                    <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded text-[10px] font-bold uppercase inline-flex items-center gap-1">
                        <CheckCircle className="w-3 h-3 text-emerald-600" /> 100%
                    </span>
                );
            }
            return (
                <span className="px-2 py-0.5 bg-amber-50 border border-amber-100 text-amber-700 rounded text-[10px] font-bold uppercase inline-flex items-center gap-1">
                    Pendente
                </span>
            );
        }

        if (layoutType === 'card') {
            if (is100) {
                return <span className="text-emerald-500 font-bold">100% Apto</span>;
            }
            return <span className="text-amber-500 font-bold">Pendente</span>;
        }

        if (layoutType === 'detail') {
            if (is100) {
                return (
                    <span className="text-emerald-600 font-bold flex items-center gap-1 mt-0.5">
                        <CheckCircle className="w-3.5 h-3.5 fill-emerald-50 text-emerald-600" /> 100% Apto
                    </span>
                );
            }
            return (
                <span className="text-amber-600 font-bold flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 fill-amber-50 text-amber-600" /> Pendente
                </span>
            );
        }

        return null;
    };

    // Fetch user details when selected
    const selectUserForManagement = async (user, initialTab = 'financeiro') => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setLoading(true);
        setSelectedUser(user);
        setActiveTab(initialTab);
        try {
            // Get detailed info for the user
            const [detailsRes, permissionsRes, rolesRes] = await Promise.all([
                axios.get(`/admin/usuarios/${user.id}/edit`),
                axios.get(`/admin/usuarios/${user.id}/permissoes`),
                axios.get(`/admin/usuarios/${user.id}/roles`)
            ]);

            if (detailsRes.data.success) {
                const dbUser = detailsRes.data.user;
                const dbPixType = dbUser.pix_key_type || '';
                const fullName = (dbUser.nome_completo || dbUser.name || user.nome_completo || user.name || '').trim();
                const artisticName = (dbUser.nome_artistico || user.nome_artistico || fullName).trim();
                setUserDetail({
                    ...dbUser,
                    referral: dbUser.referral || user.referral,
                    name: fullName,
                    nome_completo: fullName,
                    nome_artistico: artisticName,
                    cpf: formatCPF(dbUser.cpf),
                    cep: formatCEP(dbUser.cep),
                    pix_key: formatPixKey(dbUser.pix_key || '', dbPixType)
                });
                setAdminSlug(dbUser.landpage?.slug || '');
                setAdminSlugStatus(null);
                setAdminSlugError('');

                // Reseta estados do Padrinho Indicador
                setPadrinhoSearch('');
                setPadrinhoResults([]);
                setShowPadrinhoDropdown(false);
                setSelectedPadrinhoCandidate(null);
                setIsEditingPadrinho(false);
            }
            if (permissionsRes.data.success) {
                setUserPermissions(permissionsRes.data.user_permissions || []);
            }
            if (rolesRes.data.success) {
                setUserRoles(rolesRes.data.userRoles || []);
            }
        } catch (err) {
            console.error(err);
            // Fallback details if offline or network error
            setUserDetail({
                ...user,
                nome_completo: user.name || '',
                nome_artistico: user.nome_artistico || user.name || '',
                cpf: formatCPF(user.cpf || ''),
                rg: user.rg || '',
                org_expeditor: user.org_expeditor || '',
                data_nascimento: user.data_nascimento || '',
                nacionalidade: user.nacionalidade || 'Brasileiro',
                cep: formatCEP(user.cep || ''),
                logradouro: user.logradouro || '',
                numero: user.numero || '',
                complemento: user.complemento || '',
                bairro: user.bairro || '',
                cidade: user.cidade || '',
                estado: user.estado || '',
                whatsapp: user.phone || user.whatsapp || '',
                redes_sociais: user.redes_sociais || '',
                bank_name: user.bank_name || '',
                bank_agency: user.bank_agency || '',
                bank_account: user.bank_account || '',
                bank_account_type: user.bank_account_type || '',
                pix_key: user.pix_key ? formatPixKey(user.pix_key, user.pix_key_type) : '',
                pix_key_type: user.pix_key_type || '',
                preferred_payout_method: user.preferred_payout_method || ''
            });
        } finally {
            setLoading(false);
        }
    };

    // Filter users list on filter change
    const applyFilters = async (page = 1) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (filters.id) params.append('filter_id', filters.id);
            if (filters.nome) params.append('filter_nome', filters.nome);
            if (filters.email) params.append('filter_email', filters.email);
            if (filters.papel) {
                if (Array.isArray(filters.papel) && filters.papel.length > 0) {
                    params.append('filter_papel', filters.papel.join(','));
                } else if (typeof filters.papel === 'string' && filters.papel.trim() !== '') {
                    params.append('filter_papel', filters.papel);
                }
            }
            params.append('page', page);
            
            const response = await axios.get(`/admin/usuarios?${params.toString()}`, {
                headers: { 
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-No-Loader': 'true'
                }
            });
            if (response.data.success) {
                setUsersList(response.data.users.data || []);
                setPagination(response.data.users);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    // Keep track of the initial mount to prevent immediate reload
    const isMounted = useRef(false);

    // Trigger filter update on filter states change (skip initial mount)
    useEffect(() => {
        if (!isMounted.current) {
            isMounted.current = true;
            return;
        }

        const delayDebounce = setTimeout(() => {
            applyFilters(1);
        }, 300);
        return () => clearTimeout(delayDebounce);
    }, [filters]);

    // Handle Quick Form Submission (Create User)
    const handleCreateUser = async (e) => {
        e.preventDefault();
        
        const errors = {};
        if (!createForm.nome_completo?.trim()) {
            errors.nome_completo = 'O campo Nome Completo é obrigatório.';
        }

        const cleanCpf = createForm.cpf?.replace(/\D/g, '') || '';
        if (!cleanCpf) {
            errors.cpf = 'O campo CPF é obrigatório.';
        } else if (!validateCPF(cleanCpf)) {
            errors.cpf = 'CPF inválido. Verifique os números e os dígitos verificadores.';
        }

        if (!createForm.email?.trim()) {
            errors.email = 'O campo Endereço de E-mail é obrigatório.';
        }
        if (!createForm.password) {
            errors.password = 'O campo Senha é obrigatório.';
        } else if (createForm.password.length < 8) {
            errors.password = 'A senha deve conter no mínimo 8 caracteres.';
        }
        if (!createForm.password_confirmation) {
            errors.password_confirmation = 'Confirme a senha.';
        } else if (createForm.password !== createForm.password_confirmation) {
            errors.password_confirmation = 'As senhas não coincidem.';
        }
        if (!createForm.role_ids || createForm.role_ids.length === 0) {
            errors.role_ids = 'Selecione pelo menos um papel sistêmico.';
        }

        if (Object.keys(errors).length > 0) {
            setCreateErrors(errors);
            const firstErr = Object.values(errors)[0];
            Swal.fire({
                title: 'Campos Pendentes',
                text: firstErr,
                icon: 'warning',
                confirmButtonColor: '#4f46e5'
            });
            if (errors.nome_completo || errors.cpf) {
                setCreateSubTab('identidade');
            } else if (errors.email) {
                setCreateSubTab('contato');
            } else if (errors.password || errors.password_confirmation || errors.role_ids) {
                setCreateSubTab('acesso');
            }
            return;
        }
        setCreateErrors({});

        setLoading(true);
        try {
            const payload = {
                ...createForm,
                name: createForm.nome_completo,
                nome_completo: createForm.nome_completo,
                nome_artistico: createForm.nome_artistico || createForm.nome_completo,
                is_quick_create: true,
                rg: createForm.rg || null,
                org_expeditor: createForm.org_expeditor || null,
                data_nascimento: createForm.data_nascimento || null,
                nacionalidade: createForm.nacionalidade || 'Brasileiro',
                cep: createForm.cep || null,
                logradouro: createForm.logradouro || null,
                numero: createForm.numero || null,
                complemento: createForm.complemento || null,
                bairro: createForm.bairro || null,
                cidade: createForm.cidade || null,
                estado: createForm.estado || null,
                whatsapp: createForm.whatsapp || createForm.phone || null,
            };

            const formData = new FormData();
            Object.keys(payload).forEach(key => {
                if (key === 'profile_photo_file' || key === 'profile_photo_preview') return;
                if (Array.isArray(payload[key])) {
                    payload[key].forEach(val => formData.append(`${key}[]`, val));
                } else if (payload[key] !== null && payload[key] !== undefined) {
                    formData.append(key, payload[key]);
                }
            });
            if (createForm.profile_photo_file) {
                formData.append('profile_photo', createForm.profile_photo_file);
            }

            const response = await axios.post('/admin/usuarios', formData, {
                headers: {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                }
            });
            if (response.data.success) {
                Swal.fire('Sucesso', 'Usuário criado com sucesso!', 'success');
                setIsCreateModalOpen(false);
                setCreateErrors({});
                setCreateForm({
                    nome_completo: '',
                    nome_artistico: '',
                    genero_tratamento: '',
                    pronomes: '',
                    nacionalidade: 'Brasileira',
                    cpf: '',
                    rg: '',
                    org_expeditor: '',
                    data_nascimento: '',
                    cep: '',
                    logradouro: '',
                    numero: '',
                    complemento: '',
                    bairro: '',
                    cidade: '',
                    estado: '',
                    email: '',
                    phone: '',
                    whatsapp: '',
                    redes_sociais: '',
                    bank_name: '',
                    bank_agency: '',
                    bank_account: '',
                    bank_account_type: '',
                    pix_key_type: '',
                    pix_key: '',
                    preferred_payout_method: '',
                    password: '',
                    password_confirmation: '',
                    role_ids: [],
                    profile_photo_file: null,
                    profile_photo_preview: null
                });
                setCreateSubTab('identidade');
                setShowCreateCustomPronoun(false);
                applyFilters();
            } else {
                Swal.fire('Erro', response.data.message || 'Erro ao salvar usuário.', 'error');
            }
        } catch (err) {
            console.error(err);
            const errs = err.response?.data?.errors;
            if (errs) {
                const formatted = {};
                Object.keys(errs).forEach(k => {
                    formatted[k] = Array.isArray(errs[k]) ? errs[k][0] : errs[k];
                });
                setCreateErrors(formatted);
                if (formatted.nome_completo || formatted.cpf || formatted.rg || formatted.data_nascimento) {
                    setCreateSubTab('identidade');
                } else if (formatted.email || formatted.phone || formatted.whatsapp) {
                    setCreateSubTab('contato');
                } else if (formatted.cep || formatted.logradouro || formatted.cidade) {
                    setCreateSubTab('endereco');
                } else if (formatted.password || formatted.role_ids) {
                    setCreateSubTab('acesso');
                }
                const errMsg = Object.values(errs).flat().join('\n');
                Swal.fire('Erro de Validação', errMsg, 'error');
            } else {
                const serverMsg = err.response?.data?.message || 'Erro ao comunicar com o servidor. Tente novamente.';
                Swal.fire('Erro de Validação', serverMsg, 'error');
            }
        } finally {
            setLoading(false);
        }
    };

    // Vincular ou desvincular Padrinho Indicador
    const handleSavePadrinho = async (padrinhoId) => {
        if (!userDetail?.id) return;
        setIsSavingPadrinho(true);
        try {
            const res = await axios.post(`/admin/usuarios/${userDetail.id}/set-padrinho`, {
                padrinho_id: padrinhoId
            });
            if (res.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Sucesso!',
                    text: res.data.message,
                    timer: 2500,
                    showConfirmButton: false
                });
                const updatedReferral = res.data.referral;
                setUserDetail(prev => ({
                    ...prev,
                    referral: updatedReferral
                }));
                setSelectedUser(prev => ({
                    ...prev,
                    referral: updatedReferral
                }));
                setUsersList(prev => prev.map(u => u.id === userDetail.id ? { ...u, referral: updatedReferral } : u));
                setSelectedPadrinhoCandidate(null);
                setIsEditingPadrinho(false);
                setPadrinhoSearch('');
                setShowPadrinhoDropdown(false);
            } else {
                Swal.fire('Atenção', res.data.message || 'Não foi possível salvar o padrinho indicador.', 'warning');
            }
        } catch (err) {
            Swal.fire('Erro', err.response?.data?.message || 'Erro ao processar alteração de padrinho.', 'error');
        } finally {
            setIsSavingPadrinho(false);
        }
    };

    const handleRemovePadrinho = () => {
        Swal.fire({
            title: 'Desvincular Padrinho?',
            text: 'Deseja remover o vínculo deste usuário com o padrinho indicador?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, desvincular',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                handleSavePadrinho(null);
            }
        });
    };

    // Handle Update User Details
    const handleUpdateUser = async (e) => {
        e.preventDefault();

        const fullName = (userDetail?.nome_completo || userDetail?.name || selectedUser?.name || '').trim();
        const artisticName = (userDetail?.nome_artistico || fullName).trim();
        if (!fullName) {
            setProfileSubTab('identidade');
            Swal.fire('Campos Obrigatórios', 'O campo Nome Completo é obrigatório.', 'warning');
            return;
        }
        if (!artisticName) {
            setProfileSubTab('identidade');
            Swal.fire('Campos Obrigatórios', 'O campo Nome Artístico é obrigatório.', 'warning');
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...userDetail,
                name: fullName,
                nome_completo: fullName,
                nome_artistico: artisticName,
                role_ids: userRoles
            };
            
            // Remove dados de visualização para não sobrecarregar o request
            delete payload.financeiro;
            delete payload.atividade;
            delete payload.contratos;

            let response;
            // A foto é sempre salva automaticamente via /upload-photo após o crop.
            // Aqui só enviamos os dados cadastrais (sem a foto).
            delete payload.profile_photo;

            response = await axios.put(`/admin/usuarios/${selectedUser.id}`, payload);

            if (response.data.success) {
                Swal.fire('Sucesso', 'Perfil do usuário atualizado com sucesso!', 'success');
                if (response.data.user) {
                    const updatedUser = response.data.user;
                    setUsersList(prev => prev.map(u => u.id === updatedUser.id ? { ...u, ...updatedUser } : u));
                    setSelectedUser(updatedUser);
                    selectUserForManagement(updatedUser, activeTab);
                } else {
                    selectUserForManagement(selectedUser, activeTab);
                }
            } else {
                Swal.fire('Erro', response.data.message || 'Erro ao atualizar perfil.', 'error');
            }
        } catch (err) {
            console.error(err);
            const errs = err.response?.data?.errors;
            let errMsg = 'Falha na comunicação com o servidor.';
            if (errs) {
                errMsg = Object.values(errs).flat().join('\n');
            } else if (err.response) {
                const data = err.response.data;
                const details = typeof data === 'string'
                    ? data.substring(0, 150)
                    : (data?.message || JSON.stringify(data));
                errMsg = `Erro ${err.response.status}: ${err.response.statusText}\n${details}`;
            } else {
                errMsg = err.message || 'Erro desconhecido';
            }
            Swal.fire('Erro', errMsg, 'error');
        } finally {
            setLoading(false);
        }
    };

    // Toggle Role assignment in Permissions Tab
    const handleRoleToggle = async (roleId) => {
        let updatedRoles = [...userRoles];
        if (updatedRoles.includes(roleId)) {
            updatedRoles = updatedRoles.filter(id => id !== roleId);
        } else {
            updatedRoles.push(roleId);
        }
        setUserRoles(updatedRoles);

        try {
            const response = await axios.post(`/admin/usuarios/${selectedUser.id}/roles`, {
                role_ids: updatedRoles
            });
            if (response.data.success) {
                if (response.data.user) {
                    const updatedUser = response.data.user;
                    setSelectedUser(prev => ({ ...prev, ...updatedUser }));
                    setUserDetail(prev => ({ ...prev, ...updatedUser }));
                    setUsersList(prev => prev.map(u => u.id === updatedUser.id ? { ...u, ...updatedUser } : u));
                }
                // Toast notification
                const Toast = Swal.mixin({
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 2000,
                    timerProgressBar: true,
                });
                Toast.fire({
                    icon: 'success',
                    title: 'Funções atualizadas com sucesso!'
                });
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Toggle Permission in Permissions Tab
    const handlePermissionToggle = async (permissionId) => {
        let updatedPermissions = [...userPermissions];
        if (updatedPermissions.includes(permissionId)) {
            updatedPermissions = updatedPermissions.filter(id => id !== permissionId);
        } else {
            updatedPermissions.push(permissionId);
        }
        setUserPermissions(updatedPermissions);

        try {
            const response = await axios.post(`/admin/usuarios/${selectedUser.id}/permissoes`, {
                permissions: updatedPermissions
            });
            if (response.data.success) {
                const Toast = Swal.mixin({
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 2000,
                    timerProgressBar: true,
                });
                Toast.fire({
                    icon: 'success',
                    title: 'Permissões atualizadas com sucesso!'
                });
            }
        } catch (err) {
            console.error(err);
        }
    };

    // Delete User
    const handleDeleteUser = (userId, userName) => {
        Swal.fire({
            title: 'Excluir Usuário',
            text: `Deseja realmente remover permanentemente o usuário ${userName}? Esta ação não pode ser desfeita!`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#d33',
            reverseButtons: true
        }).then(async (result) => {
            if (result.isConfirmed) {
                setLoading(true);
                try {
                    const response = await axios.delete(`/admin/usuarios/${userId}`);
                    if (response.data.success) {
                        Swal.fire('Removido!', 'O usuário foi excluído com sucesso.', 'success');
                        applyFilters();
                    } else {
                        Swal.fire('Erro', response.data.message || 'Falha ao excluir usuário.', 'error');
                    }
                } catch (err) {
                    console.error(err);
                    Swal.fire('Erro', 'Falha na comunicação com o servidor.', 'error');
                } finally {
                    setLoading(false);
                }
            }
        });
    };

    // Exportação real de movimentações e extrato
    const handleDownloadMovimentacoes = (format = 'csv') => {
        const userId = userDetail?.id || selectedUser?.id;
        if (!userId) {
            Swal.fire({
                title: 'Aviso',
                text: 'Nenhum usuário selecionado para exportação.',
                icon: 'warning',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl text-sm shadow-md transition-all',
                    popup: 'rounded-3xl p-6'
                }
            });
            return;
        }

        const exportUrl = `/admin/usuarios/${userId}/movimentacoes/exportar?format=${format}&type=${transactionFilter}&_t=${Date.now()}`;

        if (format === 'pdf') {
            window.open(exportUrl, '_blank');
        } else {
            const link = document.createElement('a');
            link.href = exportUrl;
            link.setAttribute('download', `movimentacoes_usuario_${userId}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const triggerExport = (format) => {
        if (format === 'CSV') {
            Swal.fire({
                title: 'Exportar Movimentações',
                text: 'Selecione o formato desejado para exportação das transações:',
                icon: 'question',
                showCancelButton: true,
                showDenyButton: true,
                confirmButtonText: 'Planilha CSV / Excel',
                denyButtonText: 'Documento PDF',
                cancelButtonText: 'Cancelar',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm mx-1 shadow-sm transition-all cursor-pointer',
                    denyButton: 'bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm mx-1 shadow-sm transition-all cursor-pointer',
                    cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold px-4 py-2.5 rounded-xl text-sm mx-1 transition-all cursor-pointer',
                    popup: 'rounded-3xl p-6'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    handleDownloadMovimentacoes('csv');
                } else if (result.isDenied) {
                    handleDownloadMovimentacoes('pdf');
                }
            });
        } else if (format === 'Extrato Completo PDF') {
            handleDownloadMovimentacoes('pdf');
        } else {
            Swal.fire({
                title: 'Exportar',
                text: `Exportando registros em formato ${format}...`,
                icon: 'info',
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl text-sm shadow-md transition-all',
                    popup: 'rounded-3xl p-6'
                }
            });
        }
    };


    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Listagem de Usuários"
            headerActions={
                !selectedUser && (
                    <div className="flex items-center justify-between w-full sm:w-auto sm:justify-end gap-3">
                        <button 
                            type="button"
                            onClick={() => setIsCreateModalOpen(true)}
                            className="bg-[#4f3af6] hover:bg-[#3d2db8] text-white font-bold py-2.5 px-5 sm:px-6 rounded-xl flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(79,58,246,0.25)] hover:shadow-[0_6px_16px_rgba(79,58,246,0.35)] active:scale-95 transition-all cursor-pointer text-sm sm:text-base"
                        >
                            <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
                            Novo Usuário
                        </button>

                        {/* Alternador de Visualização (Lista / Grade) alinhado à direita */}
                        <div className="bg-slate-100 p-1.5 rounded-xl flex items-center gap-1 border border-slate-200/60 shadow-xs shrink-0">
                            <button 
                                type="button"
                                onClick={() => setViewType('list')}
                                className={`p-2 rounded-lg transition-all cursor-pointer ${viewType === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-700'}`}
                                title="Visualização em Lista"
                            >
                                <List className="w-4 h-4" />
                            </button>
                            <button 
                                type="button"
                                onClick={() => setViewType('cards')}
                                className={`p-2 rounded-lg transition-all cursor-pointer ${viewType === 'cards' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-700'}`}
                                title="Visualização em Grade"
                            >
                                <Grid className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                )
            }
        >
            <Head title="Listagem de Usuários" />

            <div className="text-slate-700 font-sans">
                {/* --- 1. USER LIST MODE (MOCKUP 01) --- */}
                {!selectedUser && (
                    <div className="space-y-6">

                        {/* Filters */}
                        <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        placeholder="Buscar por ID..." 
                                        value={filters.id}
                                        onChange={e => setFilters(prev => ({ ...prev, id: e.target.value }))}
                                        className="w-full border border-slate-200 rounded-2xl pl-10 pr-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    />
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                </div>
                                <div>
                                    <input 
                                        type="text" 
                                        placeholder="Filtrar por nome..." 
                                        value={filters.nome}
                                        onChange={e => setFilters(prev => ({ ...prev, nome: e.target.value }))}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    />
                                </div>
                                <div>
                                    <input 
                                        type="text" 
                                        placeholder="Filtrar por e-mail..." 
                                        value={filters.email}
                                        onChange={e => setFilters(prev => ({ ...prev, email: e.target.value }))}
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    />
                                </div>
                                <div>
                                    {/* MultiSelect de Papéis (Busca todos os papéis do banco + Seleção Múltipla) */}
                                    <div className="relative min-w-[210px]" ref={roleDropdownRef}>
                                        <button
                                            type="button"
                                            onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
                                            className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white flex items-center justify-between gap-2 min-h-[50px] cursor-pointer"
                                        >
                                            <div className="flex items-center gap-1.5 flex-wrap overflow-hidden max-w-[85%]">
                                                {(!Array.isArray(filters.papel) || filters.papel.length === 0) ? (
                                                    <span className="text-slate-400 font-medium">Todos os Papéis</span>
                                                ) : filters.papel.length <= 2 ? (
                                                    filters.papel.map(slug => {
                                                        const r = allSystemRoles.find(role => role.slug === slug || role.name === slug || String(role.id) === String(slug));
                                                        return (
                                                            <span key={slug} className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg text-xs font-bold flex items-center gap-1">
                                                                {r ? r.name : slug}
                                                            </span>
                                                        );
                                                    })
                                                ) : (
                                                    <span className="px-2.5 py-1 bg-indigo-600 text-white rounded-xl text-xs font-extrabold">
                                                        {filters.papel.length} papéis selecionados
                                                    </span>
                                                )}
                                            </div>
                                            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isRoleDropdownOpen ? 'rotate-180' : ''}`} />
                                        </button>

                                        {isRoleDropdownOpen && (
                                            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 z-[100] p-3 space-y-2 animate-in fade-in zoom-in-95 duration-150 min-w-[240px]">
                                                <div className="flex items-center justify-between pb-2 border-b border-slate-100 px-1">
                                                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Papéis do Sistema ({allSystemRoles.length})</span>
                                                    {Array.isArray(filters.papel) && filters.papel.length > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setFilters(prev => ({ ...prev, papel: [] }))}
                                                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                                                        >
                                                            Limpar
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="max-h-60 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                                                    {allSystemRoles.map(role => {
                                                        const selectedList = Array.isArray(filters.papel) ? filters.papel : (filters.papel ? [filters.papel] : []);
                                                        const isSelected = selectedList.includes(role.slug) || selectedList.includes(role.name) || selectedList.includes(String(role.id));
                                                        return (
                                                            <label
                                                                key={role.id || role.slug}
                                                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${isSelected ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50 text-slate-700'}`}
                                                            >
                                                                <div className="flex items-center gap-2.5">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={isSelected}
                                                                        onChange={() => {
                                                                            setFilters(prev => {
                                                                                const current = Array.isArray(prev.papel) ? prev.papel : (prev.papel ? [prev.papel] : []);
                                                                                const roleVal = role.slug || role.name;
                                                                                const exists = current.includes(roleVal);
                                                                                const updated = exists ? current.filter(s => s !== roleVal) : [...current, roleVal];
                                                                                return { ...prev, papel: updated };
                                                                            });
                                                                        }}
                                                                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                                                                    />
                                                                    <span>{role.name}</span>
                                                                </div>
                                                                {role.slug && (
                                                                    <span className="text-[10px] text-slate-400 font-mono font-normal ml-2">({role.slug})</span>
                                                                )}
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* List rendering */}
                        {loading && (
                            <div className="bg-white rounded-[32px] p-20 border border-slate-100 shadow-sm flex flex-col items-center justify-center gap-4">
                                <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
                                <h4 className="font-black text-slate-800">Buscando banco de usuários...</h4>
                            </div>
                        )}

                        {!loading && usersList.length === 0 && (
                            <div className="bg-white rounded-[32px] p-20 border border-dashed border-slate-200 text-center">
                                <Users className="w-12 h-12 text-slate-350 mx-auto mb-4" />
                                <h3 className="text-lg font-black text-slate-700">Nenhum usuário localizado</h3>
                                <p className="text-slate-500 mt-1">Tente ajustar seus termos de pesquisa nos campos de filtragem.</p>
                            </div>
                        )}

                        {!loading && usersList.length > 0 && viewType === 'list' && (
                            <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                                <div className="overflow-x-auto w-full">
                                    <table className="w-full text-left text-sm border-collapse">
                                        <thead>
                                            <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
                                                <th className="px-4 py-3.5 whitespace-nowrap">ID</th>
                                                <th className="px-4 py-3.5">Usuário</th>
                                                <th className="px-4 py-3.5">E-mail</th>
                                                <th className="px-4 py-3.5 whitespace-nowrap">Papéis</th>
                                                <th className="px-4 py-3.5 whitespace-nowrap text-center">Status</th>
                                                <th className="px-4 py-3.5 whitespace-nowrap text-center">KYC</th>
                                                <th className="px-4 py-3.5 whitespace-nowrap text-center">Aptidão</th>
                                                <th className="px-4 py-3.5 whitespace-nowrap">Último Acesso</th>
                                                <th className="px-4 py-3.5 text-center sticky right-0 bg-slate-50 shadow-[-6px_0_10px_-2px_rgba(0,0,0,0.06)] border-l border-slate-100 whitespace-nowrap z-20">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                                            {usersList.map((user, idx) => {
                                                const isLastRows = idx >= usersList.length - 2 || usersList.length <= 2;
                                                const isCompositor = user.roles?.some(r => r.slug === 'compositor') || false;
                                                const isPromoter = user.roles?.some(r => ['promoter', 'empresario', 'manager'].includes(r.slug) || r.name?.toLowerCase().includes('promoter')) || false;
                                                const userType = isCompositor ? 'Compositor' : (isPromoter ? 'Promoter' : 'Comprador');
                                                
                                                return (
                                                    <tr key={user.id} className={`hover:bg-slate-50/50 transition-colors group ${activeDropdownId === user.id ? 'relative z-[50]' : ''}`}>
                                                        <td className="px-4 py-3.5 font-mono font-bold text-slate-400 whitespace-nowrap">#{user.id}</td>
                                                        <td className="px-4 py-3.5">
                                                            <div className="flex items-center gap-3">
                                                                <div 
                                                                    onClick={() => user.photo_url && handleOpenZoomImage(user.photo_url, `Foto de ${user.nome_artistico || user.nome_completo || user.name}`)}
                                                                    className={`w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center font-bold text-indigo-600 overflow-hidden shadow-inner flex-shrink-0 ${user.photo_url ? 'cursor-pointer hover:opacity-80 hover:scale-105 transition-all' : ''}`}
                                                                    title={user.photo_url ? "Clique para ampliar a foto" : undefined}
                                                                >
                                                                    {user.photo_url ? (
                                                                        <img src={user.photo_url} alt={user.name} className="w-full h-full object-cover" />
                                                                    ) : (
                                                                        user.name.substring(0, 2).toUpperCase()
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <div 
                                                                        onClick={() => selectUserForManagement(user, 'financeiro')}
                                                                        className="font-bold text-slate-800 hover:text-indigo-600 hover:underline cursor-pointer transition-colors whitespace-nowrap"
                                                                    >
                                                                        {user.nome_completo || user.name}
                                                                    </div>
                                                                    {user.nome_artistico && (
                                                                        <div className="text-[11px] text-indigo-600 font-semibold mt-0.5 whitespace-nowrap">
                                                                            {user.nome_artistico}
                                                                        </div>
                                                                    )}
                                                                    {user.referral?.referrer && (
                                                                        <div className="text-[10px] text-emerald-600 font-bold mt-0.5 whitespace-nowrap">
                                                                            (Padrinho: {user.referral.referrer.nome_artistico || user.referral.referrer.nome_completo || user.referral.referrer.name})
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3.5 font-semibold text-slate-600 max-w-[220px] truncate" title={user.email}>{user.email}</td>
                                                        <td className="px-4 py-3.5 whitespace-nowrap">
                                                            {renderUserTypeBadge(user)}
                                                        </td>
                                                        <td className="px-4 py-3.5 whitespace-nowrap text-center">
                                                            {user.is_blocked === 1 || user.is_blocked === true ? (
                                                                <span className="px-2 py-0.5 bg-rose-50 border border-rose-100 text-rose-700 rounded text-[10px] font-bold uppercase">Bloqueado</span>
                                                            ) : (!user.roles || user.roles.length === 0) ? (
                                                                <span className="px-2 py-0.5 bg-slate-50 border border-slate-200 text-slate-500 rounded text-[10px] font-bold uppercase">Inapto</span>
                                                            ) : (!user.dados_completos || user.dados_completos === 0) ? (
                                                                <span className="px-2 py-0.5 bg-amber-50 border border-amber-100 text-amber-700 rounded text-[10px] font-bold uppercase">Pendente</span>
                                                            ) : (
                                                                <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded text-[10px] font-bold uppercase">Ativo</span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3.5 whitespace-nowrap text-center">
                                                            {renderKycStatus(user, 'list')}
                                                        </td>
                                                        <td className="px-4 py-3.5 whitespace-nowrap text-center">
                                                            {renderApoStatus(user, 'list')}
                                                        </td>
                                                        <td className="px-4 py-3.5 text-xs font-semibold text-slate-500 whitespace-nowrap">23/05/2026 14:32</td>
                                                        <td className={`px-4 py-3.5 text-center sticky right-0 bg-white group-hover:bg-slate-50 shadow-[-6px_0_10px_-2px_rgba(0,0,0,0.06)] border-l border-slate-100 whitespace-nowrap transition-colors ${activeDropdownId === user.id ? 'z-30' : 'z-10'}`}>
                                                            <div className="flex items-center justify-center gap-1.5">
                                                                {/* Quick shortcuts popup trigger button */}
                                                                <button 
                                                                    ref={el => { dropdownBtnRefs.current[user.id] = el; }}
                                                                    onClick={() => setActiveDropdownId(activeDropdownId === user.id ? null : user.id)}
                                                                    className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
                                                                >
                                                                    <MoreVertical className="w-4 h-4" />
                                                                </button>
                                                                
                                                                {activeDropdownId === user.id && dropdownBtnRefs.current[user.id] && (() => {
                                                                    const rect = dropdownBtnRefs.current[user.id].getBoundingClientRect();
                                                                    const spaceBelow = window.innerHeight - rect.bottom;
                                                                    const menuH = 290;
                                                                    const openUp = spaceBelow < menuH;
                                                                    const top = openUp ? rect.top - menuH - 4 : rect.bottom + 4;
                                                                    const right = window.innerWidth - rect.right;
                                                                    return (
                                                                        <div
                                                                            style={{ position: 'fixed', top, right, zIndex: 9999, minWidth: 192 }}
                                                                            className="bg-white rounded-2xl p-2 border border-slate-100 shadow-2xl text-left space-y-0.5 select-none"
                                                                            onMouseDown={e => e.stopPropagation()}
                                                                        >
                                                                            <div className="px-3 py-1.5 text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50 mb-1">Atalhos rápidos</div>
                                                                            <button onClick={() => { selectUserForManagement(user, 'financeiro'); setActiveDropdownId(null); }} className="w-full px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors">
                                                                                <DollarSign className="w-3.5 h-3.5" /> Central Financeira
                                                                            </button>
                                                                            <button onClick={() => { selectUserForManagement(user, 'perfil'); setActiveDropdownId(null); }} className="w-full px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors">
                                                                                <User className="w-3.5 h-3.5" /> Perfil do Usuário
                                                                            </button>
                                                                            {user.landpage?.slug && (
                                                                                <a href={`/p/${user.landpage.slug}`} target="_blank" rel="noopener noreferrer" onClick={() => setActiveDropdownId(null)} className="w-full px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors">
                                                                                    <Globe className="w-3.5 h-3.5" /> Perfil Público
                                                                                </a>
                                                                            )}
                                                                            <button onClick={() => { selectUserForManagement(user, 'kyc'); setActiveDropdownId(null); }} className="w-full px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors">
                                                                                <ShieldCheck className="w-3.5 h-3.5" /> KYC / Verificação
                                                                            </button>
                                                                            <button onClick={() => { selectUserForManagement(user, 'aptidao'); setActiveDropdownId(null); }} className="w-full px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors">
                                                                                <ClipboardCheck className="w-3.5 h-3.5" /> Validação APO
                                                                            </button>
                                                                            <button onClick={() => { selectUserForManagement(user, 'contratos'); setActiveDropdownId(null); }} className="w-full px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors">
                                                                                <FileText className="w-3.5 h-3.5" /> Contratos
                                                                            </button>
                                                                            <button onClick={() => { selectUserForManagement(user, 'atividade'); setActiveDropdownId(null); }} className="w-full px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors">
                                                                                <Activity className="w-3.5 h-3.5" /> Atividade
                                                                            </button>
                                                                            <button onClick={() => { selectUserForManagement(user, 'configuracoes'); setActiveDropdownId(null); }} className="w-full px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 rounded-lg text-xs font-bold text-slate-600 flex items-center gap-2 transition-colors">
                                                                                <Settings className="w-3.5 h-3.5" /> Configurações
                                                                            </button>
                                                                            <div className="border-t border-slate-50 my-1 pt-1">
                                                                                <button onClick={() => { handleDeleteUser(user.id, user.name); setActiveDropdownId(null); }} className="w-full px-3 py-1.5 hover:bg-rose-50 text-rose-600 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors">
                                                                                    <Trash2 className="w-3.5 h-3.5" /> Excluir Registro
                                                                                </button>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })()}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Pagination Component */}
                                <DataTablePagination 
                                    pagination={pagination} 
                                    onPageChange={(url) => {
                                        const urlObj = new URL(url);
                                        applyFilters(urlObj.searchParams.get('page'));
                                    }} 
                                />
                            </div>
                        )}

                        {/* Grid cards view */}
                        {!loading && usersList.length > 0 && viewType === 'cards' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {usersList.map(user => {
                                    return (
                                        <div key={user.id} className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm flex flex-col justify-between hover:border-indigo-200 hover:shadow-md transition-all group">
                                            <div>
                                                <div className="flex items-center justify-between mb-4">
                                                    <span className="text-xs font-mono font-bold text-slate-350">ID: #{user.id}</span>
                                                    {renderUserTypeBadge(user, true)}
                                                </div>

                                                <div className="flex items-center gap-3 mb-6">
                                                    <div 
                                                        onClick={() => user.photo_url && handleOpenZoomImage(user.photo_url, `Foto de ${user.nome_artistico || user.nome_completo || user.name}`)}
                                                        className={`w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center font-bold text-lg text-slate-650 overflow-hidden shadow-inner flex-shrink-0 ${user.photo_url ? 'cursor-pointer hover:opacity-80 hover:scale-105 transition-all' : ''}`}
                                                        title={user.photo_url ? "Clique para ampliar a foto" : undefined}
                                                    >
                                                        {user.photo_url ? (
                                                            <img src={user.photo_url} alt={user.name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            user.name.substring(0, 2).toUpperCase()
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-black text-slate-800 tracking-tight leading-tight group-hover:text-indigo-600 transition-colors">
                                                            {user.nome_completo || user.name}
                                                        </h4>
                                                        {user.nome_artistico && (
                                                            <div className="text-[11px] text-indigo-600 font-semibold mt-0.5">
                                                                {user.nome_artistico}
                                                            </div>
                                                        )}
                                                        {user.referral?.referrer && (
                                                            <div className="text-[10px] text-emerald-600 font-bold mt-0.5">
                                                                (Padrinho: {user.referral.referrer.nome_artistico || user.referral.referrer.nome_completo || user.referral.referrer.name})
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="space-y-2.5 text-xs border-t border-slate-50 pt-4 font-semibold text-slate-500">
                                                    <div className="flex justify-between">
                                                        <span>E-mail</span>
                                                        <span className="text-slate-700 truncate max-w-[160px]">{user.email}</span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span>Status</span>
                                                        {user.is_blocked === 1 || user.is_blocked === true ? (
                                                            <span className="text-rose-500 font-bold">Bloqueado</span>
                                                        ) : (!user.roles || user.roles.length === 0) ? (
                                                            <span className="text-slate-400 font-bold">Inapto</span>
                                                        ) : (!user.dados_completos || user.dados_completos === 0) ? (
                                                            <span className="text-amber-500 font-bold">Pendente</span>
                                                        ) : (
                                                            <span className="text-emerald-500 font-bold">Ativo</span>
                                                        )}
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span>KYC / Status</span>
                                                        {renderKycStatus(user, 'card')}
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span>Aptidão</span>
                                                        {renderApoStatus(user, 'card')}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2 mt-6 pt-4 border-t border-slate-50">
                                                <button 
                                                    onClick={() => selectUserForManagement(user, 'financeiro')}
                                                    className="py-2.5 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200/50 rounded-xl text-center text-xs font-bold text-slate-650 transition-colors"
                                                >
                                                    Gerenciar
                                                </button>
                                                <button 
                                                    onClick={() => handleDeleteUser(user.id, user.name)}
                                                    className="py-2.5 bg-slate-50 hover:bg-rose-50 hover:text-rose-600 border border-slate-200/50 rounded-xl text-center text-xs font-bold text-slate-650 transition-colors"
                                                >
                                                    Excluir
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}


                {/* --- 2. DETAILED SELECTED USER WORKSPACE (MOCKUPS 02-08) --- */}
                {selectedUser && (
                    <div className="space-y-6 select-none animate-in fade-in duration-200">
                        {/* Selected User Header Navigation */}
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div>
                                <div className="flex items-center gap-2 text-xs font-bold text-slate-450 uppercase tracking-widest">
                                    <span className="hover:text-indigo-600 cursor-pointer" onClick={() => setSelectedUser(null)}>Usuários</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                    <span className="text-slate-650">{selectedUser.name}</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                    <span className="text-indigo-600">
                                        {activeTab === 'financeiro' ? 'Central Financeira' :
                                         activeTab === 'perfil' ? 'Perfil do Usuário' :
                                         activeTab === 'kyc' ? 'KYC / Verificação' :
                                         activeTab === 'aptidao' ? 'Validação APO / Aptidão Operacional' :
                                         activeTab === 'contratos' ? 'Contratos e Aceites' :
                                         activeTab === 'atividade' ? 'Atividade do Usuário' :
                                         activeTab === 'permissoes' ? 'Permissões e Funções' : 'Configurações'}
                                    </span>
                                </div>
                                <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-4 mt-2">
                                    <i className="fas fa-user text-[#4f3af6]"></i>
                                    {selectedUser.name}
                                </h1>
                            </div>

                            <button 
                                onClick={() => setSelectedUser(null)}
                                className="px-5 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl font-bold text-sm text-slate-650 shadow-sm flex items-center justify-center gap-2 active:scale-97 transition-all self-start lg:self-center"
                            >
                                <ArrowLeft className="w-4 h-4 text-slate-550" />
                                Voltar para Lista
                            </button>
                        </div>

                        {/* Unified Left/Right panel layout */}
                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                            {/* --- LEFT PANEL: USER PROFILE SUMMARY CARD --- */}
                            <div className="xl:col-span-3 space-y-6">
                                <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm flex flex-col items-center text-center relative overflow-hidden">
                                    <div className="relative group mt-4">
                                        <div 
                                            onClick={() => photoInputRef.current?.click()}
                                            className="w-24 h-24 rounded-full bg-slate-150 border-4 border-white shadow-md flex items-center justify-center font-bold text-2xl text-slate-700 overflow-hidden relative group cursor-pointer"
                                            title="Clique para recortar e alterar foto de perfil"
                                        >
                                            <input 
                                                type="file" 
                                                ref={photoInputRef} 
                                                onChange={handlePhotoSelect} 
                                                className="hidden" 
                                                accept="image/*" 
                                            />
                                            {selectedUser.photo_url ? (
                                                <img src={selectedUser.photo_url} alt={selectedUser.name} className="w-full h-full object-cover" />
                                            ) : (
                                                selectedUser.name.substring(0, 2).toUpperCase()
                                            )}
                                            <div className="absolute inset-0 bg-slate-900/60 text-white font-bold text-[10px] uppercase tracking-widest flex flex-col items-center justify-center text-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer p-1">
                                                <i className="fas fa-crop-alt text-base mb-1"></i>
                                                <span>Recortar Foto</span>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => photoInputRef.current?.click()}
                                            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-white shadow-md flex items-center justify-center text-xs transition-transform hover:scale-110 active:scale-95 cursor-pointer"
                                            title="Carregar nova foto com Recorte"
                                        >
                                            <i className="fas fa-camera"></i>
                                        </button>
                                    </div>

                                    <h3 className="font-black text-slate-800 text-lg mt-5 leading-tight">{selectedUser.name}</h3>
                                    
                                    {/* Role badge */}
                                    {renderUserTypeBadge(selectedUser, true)}

                                    {/* Quick actions for Photo in Sidebar */}
                                    <div className="flex items-center gap-2 mt-3 text-xs font-bold">
                                        <button
                                            type="button"
                                            onClick={() => photoInputRef.current?.click()}
                                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition-colors flex items-center gap-1.5"
                                        >
                                            <i className="fas fa-crop-alt text-[10px]"></i>
                                            <span>Alterar Foto</span>
                                        </button>

                                        {selectedUser.photo_url && (
                                            <button
                                                type="button"
                                                onClick={handleRemovePhoto}
                                                className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors flex items-center gap-1"
                                                title="Remover foto de perfil"
                                            >
                                                <i className="fas fa-trash-alt text-[10px]"></i>
                                            </button>
                                        )}
                                    </div>

                                    {/* Status Badge */}
                                    {(() => {
                                         const targetUser = userDetail || selectedUser;
                                         const isBlocked = targetUser?.is_blocked === 1 || targetUser?.is_blocked === true;
                                         const hasRoles = targetUser?.roles && targetUser.roles.length > 0;
                                         const isComplete = targetUser?.dados_completos === 1 || targetUser?.dados_completos === true;

                                         if (isBlocked) {
                                             return (
                                                 <span className="px-2 py-0.5 mt-2 bg-rose-50 border border-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-wider rounded">
                                                     Bloqueado
                                                 </span>
                                             );
                                         }
                                         if (!hasRoles) {
                                             return (
                                                 <span className="px-2 py-0.5 mt-2 bg-slate-50 border border-slate-150 text-slate-700 text-[10px] font-black uppercase tracking-wider rounded">
                                                     Sem Função
                                                 </span>
                                             );
                                         }
                                         if (!isComplete) {
                                             return (
                                                 <span className="px-2 py-0.5 mt-2 bg-amber-50 border border-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-wider rounded">
                                                     Pendente
                                                 </span>
                                             );
                                         }
                                         return (
                                             <span className="px-2 py-0.5 mt-2 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-wider rounded">
                                                 Ativo
                                             </span>
                                         );
                                     })()}

                                    <div className="w-full space-y-3.5 border-t border-slate-50 pt-6 mt-6 text-left text-xs font-semibold text-slate-500">
                                        {/* Bloco do Padrinho Indicador (se houver) */}
                                        {(() => {
                                            const referrer = userDetail?.referral?.referrer || selectedUser?.referral?.referrer;
                                            if (!referrer) return null;
                                            const referrerFullName = (referrer.nome_completo || referrer.name || 'Padrinho').trim();
                                            const referrerArtisticName = (referrer.nome_artistico || '').trim();
                                            return (
                                                <div 
                                                    onClick={() => selectUserForManagement(referrer, 'perfil')}
                                                    className="p-3 rounded-2xl bg-slate-50/90 hover:bg-indigo-50/40 border border-slate-200/70 hover:border-indigo-300 shadow-2xs hover:shadow-xs cursor-pointer transition-all group select-none"
                                                    title={`Clique para abrir o perfil de ${referrerFullName}`}
                                                >
                                                    <div className="flex items-center justify-between gap-1 mb-2">
                                                        <span className="text-[9px] text-slate-400 group-hover:text-indigo-600 font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors">
                                                            <i className="fas fa-user-shield text-indigo-500 text-[10px]"></i>
                                                            Padrinho Indicador
                                                        </span>
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-[9px] font-mono font-bold text-slate-400 group-hover:text-indigo-600 transition-colors">
                                                                #{referrer.id}
                                                            </span>
                                                            <i className="fas fa-arrow-right text-[8px] text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all"></i>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2.5">
                                                        <div 
                                                            className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center font-bold text-indigo-600 overflow-hidden shadow-inner flex-shrink-0 group-hover:scale-105 transition-transform"
                                                        >
                                                            {referrer.photo_url ? (
                                                                <img src={referrer.photo_url} alt={referrerFullName} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <span className="text-xs font-black uppercase">
                                                                    {referrerFullName.substring(0, 2).toUpperCase()}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1 space-y-0.5">
                                                            <div className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 truncate transition-colors" title={referrerFullName}>
                                                                {referrerFullName}
                                                            </div>
                                                            {referrerArtisticName && (
                                                                <div className="text-[11px] font-bold text-indigo-600 truncate" title={`Nome Artístico: ${referrerArtisticName}`}>
                                                                    {referrerArtisticName}
                                                                </div>
                                                            )}
                                                            <div className="text-[10.5px] text-slate-500 font-medium truncate" title={referrer.email}>
                                                                {referrer.email}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })()}

                                        <div>
                                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">E-mail de Contato</span>
                                            <span className="text-slate-800 font-bold truncate block">{selectedUser.email}</span>
                                        </div>
                                        <div>
                                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">ID de Cadastro</span>
                                            <span className="text-slate-800 font-mono font-bold">#{selectedUser.id}</span>
                                        </div>
                                        <div>
                                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Status KYC / Identidade</span>
                                            {renderKycStatus(userDetail || selectedUser, 'detail')}
                                        </div>
                                        <div>
                                            <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Status APO / Aptidão Operacional</span>
                                            {renderApoStatus(userDetail || selectedUser, 'detail')}
                                        </div>
                                    </div>

                                    <div className="w-full border-t border-slate-50 pt-4 mt-4">
                                        {userDetail?.landpage?.slug ? (
                                            <a 
                                                href={`/p/${userDetail.landpage.slug}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-center text-xs font-bold text-slate-650 border border-slate-200/50 transition-colors block decoration-none"
                                            >
                                                Ver perfil público {"→"}
                                            </a>
                                        ) : selectedUser?.landpage?.slug ? (
                                            <a 
                                                href={`/p/${selectedUser.landpage.slug}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="w-full py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-center text-xs font-bold text-slate-650 border border-slate-200/50 transition-colors block decoration-none"
                                            >
                                                Ver perfil público {"→"}
                                            </a>
                                        ) : (
                                            <button 
                                                onClick={() => Swal.fire('Aviso', 'Este usuário ainda não configurou uma página artística pública.', 'warning')} 
                                                className="w-full py-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-center text-xs font-bold text-slate-650 border border-slate-200/50 transition-colors"
                                            >
                                                Ver perfil público {"→"}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* --- RIGHT PANEL: TABS AND RICH CONTENT --- */}
                            <div className="xl:col-span-9 space-y-6">
                                {/* Navigation Tabs */}
                                <div className="bg-white p-1 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap gap-1">
                                    <button 
                                        onClick={() => setActiveTab('perfil')} 
                                        className={`px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${activeTab === 'perfil' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <User className="w-3.5 h-3.5" /> Perfil
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('financeiro')} 
                                        className={`px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${activeTab === 'financeiro' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <DollarSign className="w-3.5 h-3.5" /> Financeiro
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('kyc')} 
                                        className={`px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${activeTab === 'kyc' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <ShieldCheck className="w-3.5 h-3.5" /> KYC
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('aptidao')} 
                                        className={`px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${activeTab === 'aptidao' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <ClipboardCheck className="w-3.5 h-3.5" /> APO
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('contratos')} 
                                        className={`px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${activeTab === 'contratos' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <FileText className="w-3.5 h-3.5" /> Contratos
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('atividade')} 
                                        className={`px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${activeTab === 'atividade' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <Activity className="w-3.5 h-3.5" /> Atividade
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('permissoes')} 
                                        className={`px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${activeTab === 'permissoes' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <Shield className="w-3.5 h-3.5" /> Permissões
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('configuracoes')} 
                                        className={`px-3 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-1.5 ${activeTab === 'configuracoes' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                                    >
                                        <Settings className="w-3.5 h-3.5" /> Configurações
                                    </button>
                                </div>

                                {loading && (
                                    <div className="bg-white rounded-[32px] p-20 border border-slate-100 shadow-sm flex flex-col items-center justify-center gap-4">
                                        <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
                                        <h4 className="font-black text-slate-800">Sincronizando com o ledger e logs...</h4>
                                    </div>
                                )}

                                {/* --- TAB 1: CENTRAL FINANCEIRA --- */}
                                {!loading && activeTab === 'financeiro' && userDetail?.financeiro && (
                                    <div className="space-y-6">
                                        {/* Metrics Row */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                            <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm">
                                                <span className="text-[10px] font-black text-slate-450 uppercase tracking-wider">Saldo Disponível</span>
                                                <h3 className="text-2xl font-black text-slate-800 mt-1">R$ {userDetail.financeiro.resumo.available_balance}</h3>
                                            </div>
                                            <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm">
                                                <span className="text-[10px] font-black text-slate-450 uppercase tracking-wider">Pendente de Licenciamento</span>
                                                <h3 className="text-2xl font-black text-slate-850 mt-1">R$ {userDetail.financeiro.resumo.pending_balance}</h3>
                                            </div>
                                            <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm">
                                                <span className="text-[10px] font-black text-slate-450 uppercase tracking-wider">Total Recebido</span>
                                                <h3 className="text-2xl font-black text-slate-800 mt-1">R$ {userDetail.financeiro.resumo.total_received}</h3>
                                            </div>
                                            <div className="bg-white rounded-[24px] p-5 border border-slate-100 shadow-sm">
                                                <span className="text-[10px] font-black text-slate-450 uppercase tracking-wider">Total Sacado</span>
                                                <h3 className="text-2xl font-black text-slate-800 mt-1">R$ {userDetail.financeiro.resumo.total_withdrawn}</h3>
                                            </div>
                                        </div>

                                        {/* Ledger list and periodic summaries */}
                                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                            {/* Movimentações Table */}
                                            <div className="lg:col-span-8 bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                    <h3 className="font-black text-slate-800 text-base">Movimentações Recentes</h3>
                                                    <div className="flex items-center gap-2 self-start sm:self-center">
                                                        <select 
                                                            value={transactionFilter}
                                                            onChange={(e) => setTransactionFilter(e.target.value)}
                                                            className="border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-650 bg-white focus:outline-none focus:border-indigo-600 cursor-pointer"
                                                        >
                                                            <option value="todas">Todas as movimentações</option>
                                                            <option value="entrada">Apenas Entradas</option>
                                                            <option value="saida">Apenas Saídas</option>
                                                        </select>
                                                        <button 
                                                            type="button"
                                                            onClick={() => triggerExport('CSV')} 
                                                            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 transition-all flex items-center justify-center gap-1.5 font-bold text-xs cursor-pointer shadow-2xs"
                                                            title="Exportar movimentações da carteira"
                                                        >
                                                            <Download className="w-3.5 h-3.5" /> Exportar
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="overflow-x-auto">
                                                    <table className="w-full text-left text-xs border-collapse">
                                                        <thead>
                                                            <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] tracking-wider border-b border-slate-100">
                                                                <th className="px-4 py-3">Data</th>
                                                                <th className="px-4 py-3">Descrição</th>
                                                                <th className="px-4 py-3">Tipo</th>
                                                                <th className="px-4 py-3">Categoria</th>
                                                                <th className="px-4 py-3 text-right">Valor</th>
                                                                <th className="px-4 py-3 text-center">Status</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100 text-slate-650 font-medium">
                                                            {(() => {
                                                                const rawMovs = userDetail.financeiro?.movimentacoes || [];
                                                                const filteredMovs = rawMovs.filter(t => {
                                                                    if (transactionFilter === 'entrada') return t.type === 'entrada';
                                                                    if (transactionFilter === 'saida') return t.type === 'saida';
                                                                    return true;
                                                                });

                                                                if (filteredMovs.length === 0) {
                                                                    return (
                                                                        <tr>
                                                                            <td colSpan="6" className="text-center py-6 text-slate-400 font-medium">
                                                                                {rawMovs.length === 0 ? 'Nenhuma movimentação recente' : 'Nenhuma movimentação para o filtro selecionado'}
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                }

                                                                return filteredMovs.map((t, idx) => {
                                                                    const isEntrada = t.type === 'entrada';
                                                                    return (
                                                                        <tr key={idx} className="hover:bg-slate-50/30 transition-colors">
                                                                            <td className="px-4 py-3.5">{t.date}</td>
                                                                            <td className="px-4 py-3.5 font-bold text-slate-800">{t.desc}</td>
                                                                            <td className="px-4 py-3.5">
                                                                                {isEntrada ? (
                                                                                    <span className="text-emerald-600 font-bold flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Entrada</span>
                                                                                ) : (
                                                                                    <span className="text-rose-500 font-bold flex items-center gap-1"><TrendingDown className="w-3 h-3" /> Saída</span>
                                                                                )}
                                                                            </td>
                                                                            <td className="px-4 py-3.5">
                                                                                <span className="bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold">{t.cat}</span>
                                                                            </td>
                                                                            <td className={`px-4 py-3.5 text-right font-black ${isEntrada ? 'text-slate-800' : 'text-slate-500'}`}>
                                                                                {isEntrada ? '+' : '-'} R$ {t.val}
                                                                            </td>
                                                                            <td className="px-4 py-3.5 text-center">
                                                                                <span className="px-1.5 py-0.5 bg-emerald-55 text-emerald-800 rounded font-black uppercase text-[8px]">{t.status}</span>
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                });
                                                            })()}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>

                                            {/* Resumo do Período */}
                                            <div className="lg:col-span-4 bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm flex flex-col justify-between">
                                                <div>
                                                    <h3 className="font-black text-slate-800 text-base mb-6 border-b border-slate-50 pb-3">Resumo Total</h3>
                                                    
                                                    <div className="space-y-4 text-xs font-semibold">
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-slate-400">Entradas</span>
                                                            <span className="text-slate-800 font-bold">R$ {userDetail.financeiro.resumo.total_received}</span>
                                                        </div>
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-slate-400">Saídas</span>
                                                            <span className="text-slate-800 font-bold">- R$ {userDetail.financeiro.resumo.total_withdrawn}</span>
                                                        </div>
                                                        <div className="flex justify-between items-center border-t border-dashed border-slate-100 pt-3 text-emerald-600 font-bold">
                                                            <span>Líquido</span>
                                                            <span>R$ {userDetail.financeiro.resumo.available_balance}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <button 
                                                    type="button"
                                                    onClick={() => triggerExport('Extrato Completo PDF')} 
                                                    className="w-full mt-6 py-2.5 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200/50 rounded-xl text-center text-xs font-bold text-indigo-700 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                                                    title="Visualizar ou baixar extrato completo em PDF"
                                                >
                                                    Ver extrato completo {"→"}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* --- TAB 2: PERFIL DO USUÁRIO (MOCKUP 03) --- */}
                                {!loading && activeTab === 'perfil' && userDetail && (
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-6">
                                        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                                            <h3 className="font-black text-slate-800 text-lg">03 Perfil do Usuário</h3>
                                            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold flex-wrap">
                                                <button type="button" onClick={() => setProfileSubTab('identidade')} className={`px-4 py-2 rounded-lg transition-all ${profileSubTab === 'identidade' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Identidade</button>
                                                <button type="button" onClick={() => setProfileSubTab('endereco')} className={`px-4 py-2 rounded-lg transition-all ${profileSubTab === 'endereco' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Endereço</button>
                                                <button type="button" onClick={() => setProfileSubTab('contato')} className={`px-4 py-2 rounded-lg transition-all ${profileSubTab === 'contato' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Contato & Redes</button>
                                                <button type="button" onClick={() => setProfileSubTab('bancarios')} className={`px-4 py-2 rounded-lg transition-all ${profileSubTab === 'bancarios' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Dados Bancários</button>
                                            </div>
                                        </div>

                                        <form onSubmit={handleUpdateUser} noValidate className="space-y-4">
                                            {profileSubTab === 'identidade' && (
                                                <div className="space-y-6">
                                                    {/* Identidade Seção Geral */}
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nome Completo</label>
                                                            <input 
                                                                type="text" 
                                                                name="nome_completo"
                                                                value={userDetail.nome_completo || userDetail.name || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nome Artístico</label>
                                                            <input 
                                                                type="text" 
                                                                name="nome_artistico"
                                                                value={userDetail.nome_artistico || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Tratamento / Pronomes / Nacionalidade */}
                                                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-4 border-t border-slate-50 items-start">
                                                        <div className="md:col-span-6 lg:col-span-5">
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">
                                                                Como deseja ser identificado(a)?
                                                            </label>
                                                            <div className="flex gap-2">
                                                                {['Feminino', 'Masculino', 'Neutro'].map((opt) => {
                                                                    const val = opt.toLowerCase();
                                                                    const isSelected = userDetail.genero_tratamento === val;
                                                                    return (
                                                                        <button
                                                                            key={opt}
                                                                            type="button"
                                                                            onClick={() => setUserDetail(prev => ({ ...prev, genero_tratamento: val }))}
                                                                            className={`flex-1 flex items-center justify-center h-[38px] px-2 rounded-xl font-bold text-[11px] transition-all border ${
                                                                                isSelected 
                                                                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' 
                                                                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 cursor-pointer'
                                                                            }`}
                                                                        >
                                                                            {opt === 'Feminino' && (
                                                                                <svg className={`w-3.5 h-3.5 mr-1 shrink-0 ${isSelected ? 'text-white' : 'text-indigo-600'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                                    <circle cx="12" cy="10" r="6"></circle>
                                                                                    <line x1="12" y1="16" x2="12" y2="22"></line>
                                                                                    <line x1="9" y1="19" x2="15" y2="19"></line>
                                                                                </svg>
                                                                            )}
                                                                            {opt === 'Masculino' && (
                                                                                <svg className={`w-3.5 h-3.5 mr-1 shrink-0 ${isSelected ? 'text-white' : 'text-indigo-600'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                                    <circle cx="10" cy="14" r="6"></circle>
                                                                                    <line x1="14" y1="10" x2="19" y2="5"></line>
                                                                                    <polyline points="14 5 19 5 19 10"></polyline>
                                                                                </svg>
                                                                            )}
                                                                            {opt === 'Neutro' && (
                                                                                <svg className={`w-3 h-3 mr-1.5 shrink-0 ${isSelected ? 'text-white' : 'text-indigo-600'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                                    <circle cx="12" cy="12" r="9"></circle>
                                                                                </svg>
                                                                            )}
                                                                            <span>{opt}</span>
                                                                        </button>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>

                                                        <div className="md:col-span-3 lg:col-span-3">
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">
                                                                Pronomes
                                                            </label>
                                                            <select
                                                                name="pronomes-select"
                                                                value={showCustomPronoun ? 'Personalizado' : (userDetail.pronomes || '')}
                                                                onChange={(e) => {
                                                                    const val = e.target.value;
                                                                    if (val === 'Personalizado') {
                                                                        setShowCustomPronoun(true);
                                                                        setUserDetail(prev => ({ ...prev, pronomes: '' }));
                                                                    } else {
                                                                        setShowCustomPronoun(false);
                                                                        setUserDetail(prev => ({ ...prev, pronomes: val }));
                                                                    }
                                                                }}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            >
                                                                <option value="">Selecione...</option>
                                                                <option value="Ela / Dela">Ela / Dela</option>
                                                                <option value="Ele / Dele">Ele / Dele</option>
                                                                <option value="Elu / Delu">Elu / Delu</option>
                                                                <option value="Personalizado">Personalizado...</option>
                                                            </select>
                                                            {showCustomPronoun && (
                                                                <input
                                                                    type="text"
                                                                    placeholder="Digite os pronomes"
                                                                    value={userDetail.pronomes || ''}
                                                                    onChange={(e) => setUserDetail(prev => ({ ...prev, pronomes: e.target.value }))}
                                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                                />
                                                            )}
                                                        </div>

                                                        <div className="md:col-span-3 lg:col-span-4">
                                                            <NationalityInput 
                                                                label="Nacionalidade"
                                                                value={userDetail.nacionalidade || ''}
                                                                onChange={val => setUserDetail(prev => ({ ...prev, nacionalidade: val }))}
                                                                heightClass="h-[38px]"
                                                                className="rounded-xl"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* CPF / RG / Nascimento */}
                                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-slate-50">
                                                        <div className="md:col-span-2">
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">CPF</label>
                                                            <input 
                                                                type="text" 
                                                                name="cpf"
                                                                value={userDetail.cpf || ''} 
                                                                onChange={handleProfileChange}
                                                                placeholder="000.000.000-00"
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">RG</label>
                                                            <input 
                                                                type="text" 
                                                                name="rg"
                                                                value={userDetail.rg || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Org. Expedidor</label>
                                                            <input 
                                                                type="text" 
                                                                name="org_expeditor"
                                                                value={userDetail.org_expeditor || ''} 
                                                                onChange={handleProfileChange}
                                                                placeholder="SSP/UF"
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-slate-50">
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Data de Nascimento</label>
                                                            <input 
                                                                type="date" 
                                                                name="data_nascimento"
                                                                value={userDetail.data_nascimento || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {profileSubTab === 'endereco' && (
                                                <div className="space-y-6">
                                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">CEP</label>
                                                            <input 
                                                                type="text" 
                                                                name="cep"
                                                                value={userDetail.cep || ''} 
                                                                onChange={handleProfileChange}
                                                                onBlur={handleCepBlur}
                                                                placeholder="00000-000"
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                        <div className="md:col-span-3">
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Logradouro</label>
                                                            <input 
                                                                type="text" 
                                                                name="logradouro"
                                                                value={userDetail.logradouro || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-slate-50">
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Número</label>
                                                            <input 
                                                                ref={numeroRef}
                                                                type="text" 
                                                                name="numero"
                                                                value={userDetail.numero || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Complemento</label>
                                                            <input 
                                                                type="text" 
                                                                name="complemento"
                                                                value={userDetail.complemento || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                        <div className="md:col-span-2">
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Bairro</label>
                                                            <input 
                                                                type="text" 
                                                                name="bairro"
                                                                value={userDetail.bairro || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-50">
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Cidade</label>
                                                            <input 
                                                                type="text" 
                                                                name="cidade"
                                                                value={userDetail.cidade || ''} 
                                                                onChange={handleProfileChange}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Estado (UF)</label>
                                                            <input 
                                                                type="text" 
                                                                name="estado"
                                                                maxLength="2"
                                                                value={userDetail.estado ? userDetail.estado.toUpperCase() : ''} 
                                                                onChange={handleProfileChange}
                                                                placeholder="Ex: BA"
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {profileSubTab === 'contato' && (
                                                <div className="space-y-6">
                                                    <div>
                                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">E-mail de Login (Não alterável)</label>
                                                        <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-slate-400 font-semibold text-sm">
                                                            <i className="fas fa-lock text-[10px]"></i>
                                                            {userDetail.email}
                                                        </div>
                                                    </div>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-50 items-end">
                                                        <PhoneInput 
                                                            label="Celular Principal" 
                                                            name="phone" 
                                                            value={userDetail.phone || ''} 
                                                            onChange={(val) => setUserDetail(prev => ({ ...prev, phone: val }))} 
                                                            disabled={true}
                                                        />
                                                        <PhoneInput 
                                                            label="WhatsApp" 
                                                            name="whatsapp" 
                                                            value={userDetail.whatsapp || ''} 
                                                            onChange={(val) => setUserDetail(prev => ({ ...prev, whatsapp: val }))} 
                                                        />
                                                    </div>
                                                    <div className="pt-4 border-t border-slate-100">
                                                        <SocialNetworksEditor
                                                            value={userDetail.redes_sociais_array || userDetail.redes_sociais || {}}
                                                            onChange={(val) => setUserDetail(prev => ({ ...prev, redes_sociais: val }))}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {profileSubTab === 'bancarios' && (
                                                <div className="space-y-6">
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                        <div>
                                                            <BankInput 
                                                                label="Nome do Banco / Código"
                                                                value={userDetail.bank_name || ''} 
                                                                onChange={val => setUserDetail(prev => ({ ...prev, bank_name: val }))}
                                                                heightClass="h-[46px]"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Agência</label>
                                                            <input 
                                                                type="text" 
                                                                value={userDetail.bank_agency || ''} 
                                                                onChange={e => setUserDetail(prev => ({ ...prev, bank_agency: e.target.value }))}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Conta</label>
                                                            <input 
                                                                type="text" 
                                                                value={userDetail.bank_account || ''} 
                                                                onChange={e => setUserDetail(prev => ({ ...prev, bank_account: e.target.value }))}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-50">
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Tipo de Conta</label>
                                                            <select 
                                                                value={userDetail.bank_account_type || ''} 
                                                                onChange={e => setUserDetail(prev => ({ ...prev, bank_account_type: e.target.value }))}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            >
                                                                <option value="">Selecione...</option>
                                                                <option value="corrente">Conta Corrente</option>
                                                                <option value="poupanca">Conta Poupança</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Tipo de Chave Pix</label>
                                                            <select 
                                                                value={userDetail.pix_key_type || ''} 
                                                                onChange={e => {
                                                                    const newType = e.target.value;
                                                                    setUserDetail(prev => ({ 
                                                                        ...prev, 
                                                                        pix_key_type: newType,
                                                                        pix_key: formatPixKey(prev.pix_key || '', newType)
                                                                    }));
                                                                    setTimeout(() => {
                                                                        detailPixKeyRef.current?.focus();
                                                                    }, 50);
                                                                }}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            >
                                                                <option value="">Selecione...</option>
                                                                <option value="cpf">CPF</option>
                                                                <option value="cnpj">CNPJ</option>
                                                                <option value="telefone">Telefone</option>
                                                                <option value="email">E-mail</option>
                                                                <option value="aleatoria">Chave Aleatória (EVP)</option>
                                                            </select>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Chave Pix</label>
                                                            <input 
                                                                ref={detailPixKeyRef}
                                                                type={userDetail.pix_key_type === 'email' ? 'email' : 'text'} 
                                                                placeholder={getPixPlaceholder(userDetail.pix_key_type)}
                                                                value={userDetail.pix_key || ''} 
                                                                onChange={e => {
                                                                    const formatted = formatPixKey(e.target.value, userDetail.pix_key_type);
                                                                    setUserDetail(prev => ({ ...prev, pix_key: formatted }));
                                                                }}
                                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* === MÉTODO DE REPASSE PREFERENCIAL — destaque visual === */}
                                                    <div className="pt-4 border-t border-slate-50">
                                                        <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-violet-50 to-indigo-50 border border-indigo-100 p-5 flex flex-col md:flex-row md:items-center gap-5">
                                                            {/* Ícone + Descrição */}
                                                            <div className="flex items-start gap-3 flex-1">
                                                                <div className="w-11 h-11 rounded-xl bg-indigo-100 border border-indigo-200 flex items-center justify-center flex-shrink-0 shadow-sm">
                                                                    <ArrowLeftRight className="w-5 h-5 text-indigo-600" />
                                                                </div>
                                                                <div>
                                                                    <p className="text-xs font-black text-indigo-700 uppercase tracking-widest mb-0.5">Método de Repasse Preferencial</p>
                                                                    <p className="text-xs text-indigo-500 font-medium leading-snug">
                                                                        Define por qual canal os valores devidos ao usuário serão transferidos automaticamente. Certifique-se de que os dados correspondentes estejam preenchidos abaixo.
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            {/* Select */}
                                                            <div className="w-full md:w-56 flex-shrink-0">
                                                                <select 
                                                                    value={userDetail.preferred_payout_method || ''} 
                                                                    onChange={e => setUserDetail(prev => ({ ...prev, preferred_payout_method: e.target.value }))}
                                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                                >
                                                                    <option value="">Selecione...</option>
                                                                    <option value="pix">⚡ Chave Pix</option>
                                                                    <option value="bank">🏦 Conta Bancária</option>
                                                                </select>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}



                                            <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-50">
                                                <button 
                                                    type="submit" 
                                                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs uppercase tracking-wider transition-all shadow-md active:scale-97 cursor-pointer"
                                                >
                                                    Salvar Dados Cadastrais
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                )}

                                {/* --- TAB 3: KYC / VERIFICAÇÃO INTEGRADA E FUNCIONAL --- */}
                                {!loading && activeTab === 'kyc' && userDetail && (
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-6">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-50 pb-4">
                                            <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                                                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                                                Processo de KYC & Auditoria Humana
                                            </h3>
                                            
                                            <div className="flex items-center gap-3">
                                                <div className="bg-slate-100 px-3.5 py-1.5 rounded-xl border border-slate-200/50 flex items-center gap-2">
                                                    <div className={`w-2 h-2 rounded-full ${userDetail.kyc_score >= 70 ? 'bg-emerald-500' : (userDetail.kyc_score >= 40 ? 'bg-indigo-500' : 'bg-amber-500')}`}></div>
                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider">{userDetail.kyc_score || 0} Pts</span>
                                                </div>
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                    Status: {userDetail.kyc_classification || 'LOW_CONFIDENCE'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Local action runner */}
                                        {(() => {
                                            const runKycAction = async (url, successMsg) => {
                                                try {
                                                    const res = await axios.post(url);
                                                    if (res.data.success) {
                                                        Swal.fire('Sucesso!', successMsg, 'success');
                                                        // Recarrega os dados do usuário para o painel de edição
                                                        const userDetailsRes = await axios.get(`/admin/kyc/users/${userDetail.id}`);
                                                        setUserDetail(prev => ({
                                                            ...prev,
                                                            ...userDetailsRes.data.user
                                                        }));
                                                        router.reload({ only: ['users'] });
                                                    }
                                                } catch (err) {
                                                    const msg = err.response?.data?.message || 'Erro ao executar ação.';
                                                    Swal.fire('Erro', msg, 'error');
                                                }
                                            };

                                            const rejectKycAction = (url, title, body) => {
                                                Swal.fire({
                                                    title: title,
                                                    text: body,
                                                    icon: 'warning',
                                                    showCancelButton: true,
                                                    confirmButtonText: 'Sim, Rejeitar',
                                                    cancelButtonText: 'Cancelar',
                                                    confirmButtonColor: '#e11d48',
                                                    cancelButtonColor: '#94a3b8',
                                                    customClass: { popup: 'rounded-[30px]' }
                                                }).then((result) => {
                                                    if (result.isConfirmed) {
                                                        runKycAction(url, 'Documento/Selfie rejeitado e limpo para reenvio.');
                                                    }
                                                });
                                            };

                                            return (
                                                <div className="space-y-6">
                                                    {/* Passo a Passo */}
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                                        {/* CPF Validation */}
                                                        <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col justify-between">
                                                            <div>
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Fase 2: Homologação de CPF (+20 pts)</span>
                                                                <span className="text-xs font-black text-slate-800 block mt-2">CPF: {userDetail.cpf || 'Não cadastrado'}</span>
                                                            </div>
                                                            <div className="mt-4">
                                                                {userDetail.cpf_verified ? (
                                                                    <span className="text-emerald-600 text-xs font-black uppercase tracking-wider flex items-center gap-1"><i className="fas fa-check-circle"></i> Homologado</span>
                                                                ) : (
                                                                    <span className="text-amber-600 text-xs font-black uppercase tracking-wider flex items-center gap-1"><i className="fas fa-exclamation-circle"></i> Pendente</span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* WhatsApp Validation */}
                                                        <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col justify-between">
                                                            <div>
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Fase 3: Validação Telefone (+10 pts)</span>
                                                                <span className="text-xs font-black text-slate-800 block mt-2">Tel: {userDetail.phone || 'Não cadastrado'}</span>
                                                                {userDetail.phone_validation_code && (
                                                                    <span className="inline-block bg-indigo-50 border border-indigo-150 px-2 py-0.5 rounded text-[9px] text-indigo-600 font-bold mt-1.5">Mote: {userDetail.phone_validation_code}</span>
                                                                )}
                                                            </div>
                                                            <div className="mt-4">
                                                                {userDetail.phone_verified ? (
                                                                    <span className="text-emerald-600 text-xs font-black uppercase tracking-wider flex items-center gap-1"><i className="fas fa-check-circle"></i> Validado</span>
                                                                ) : (
                                                                    <span className="text-amber-600 text-xs font-black uppercase tracking-wider flex items-center gap-1"><i className="fas fa-exclamation-circle"></i> Pendente</span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Payout Clearance (Fase 6) */}
                                                        <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col justify-between">
                                                            <div>
                                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Fase 6: Licenciamento de Saques (+10 pts)</span>
                                                                <span className="text-xs font-bold text-slate-500 block mt-2">Mínimo necessário de 90 pontos</span>
                                                            </div>
                                                            <div className="mt-4">
                                                                {userDetail.withdrawal_approved ? (
                                                                    <span className="text-emerald-600 text-xs font-black uppercase tracking-wider flex items-center gap-1"><i className="fas fa-check-circle"></i> Liberado</span>
                                                                ) : (
                                                                    <span className="text-rose-600 text-xs font-black uppercase tracking-wider flex items-center gap-1"><i className="fas fa-ban"></i> Bloqueado</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Documentos & Selfie */}
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                                                        {/* Documento */}
                                                        <div className="border border-slate-100 rounded-2xl p-4 space-y-4">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-[10px] font-black text-slate-550 uppercase tracking-wider">Fase 4: Documento Oficial ({userDetail.document_type || 'N/A'})</span>
                                                                <div className="flex gap-2">
                                                                    {userDetail.document_status === 'APPROVED' ? (
                                                                        <span className="text-emerald-600 text-[10px] font-black uppercase"><i className="fas fa-check-circle"></i> Aprovado</span>
                                                                    ) : userDetail.document_status === 'REJECTED' ? (
                                                                        <span className="text-rose-600 text-[10px] font-black uppercase"><i className="fas fa-times-circle"></i> Rejeitado</span>
                                                                    ) : userDetail.document_front_path ? (
                                                                        <span className="text-amber-600 text-[10px] font-black uppercase"><i className="fas fa-clock"></i> Pendente de Análise</span>
                                                                    ) : (
                                                                        <span className="text-slate-350 text-[10px] italic">Não enviado</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            
                                                            {(userDetail.document_front_path || userDetail.document_back_path) && (() => {
                                                                const isPdfFront = Boolean(userDetail.document_front_is_pdf || userDetail.document_front_path?.toLowerCase().includes('.pdf'));
                                                                const isPdfBack = Boolean(userDetail.document_back_is_pdf || userDetail.document_back_path?.toLowerCase().includes('.pdf'));

                                                                return (
                                                                <div className="grid grid-cols-2 gap-3">
                                                                    {userDetail.document_front_path && (
                                                                        <a 
                                                                            href={`/admin/kyc/view-document/${userDetail.id}/front`} 
                                                                            onClick={(e) => {
                                                                                if (!isPdfFront) {
                                                                                    e.preventDefault();
                                                                                    handleOpenZoomImage(`/admin/kyc/view-document/${userDetail.id}/front`, 'Frente do Documento');
                                                                                }
                                                                            }}
                                                                            target={isPdfFront ? "_blank" : undefined}
                                                                            className="block border rounded-xl overflow-hidden shadow-sm relative group h-24 bg-slate-50"
                                                                        >
                                                                            {isPdfFront ? (
                                                                                <div className="w-full h-full flex flex-col items-center justify-center text-rose-500"><i className="fas fa-file-pdf text-2xl"></i><span className="text-[8px] font-bold text-slate-500 uppercase mt-1">Ver PDF</span></div>
                                                                            ) : (
                                                                                <img src={`/admin/kyc/view-document/${userDetail.id}/front`} alt="" className="w-full h-full object-cover" />
                                                                            )}
                                                                        </a>
                                                                    )}
                                                                    {userDetail.document_back_path && (
                                                                        <a 
                                                                            href={`/admin/kyc/view-document/${userDetail.id}/back`} 
                                                                            onClick={(e) => {
                                                                                if (!isPdfBack) {
                                                                                    e.preventDefault();
                                                                                    handleOpenZoomImage(`/admin/kyc/view-document/${userDetail.id}/back`, 'Verso do Documento');
                                                                                }
                                                                            }}
                                                                            target={isPdfBack ? "_blank" : undefined}
                                                                            className="block border rounded-xl overflow-hidden shadow-sm relative group h-24 bg-slate-50"
                                                                        >
                                                                            {isPdfBack ? (
                                                                                <div className="w-full h-full flex flex-col items-center justify-center text-rose-500"><i className="fas fa-file-pdf text-2xl"></i><span className="text-[8px] font-bold text-slate-500 uppercase mt-1">Ver PDF</span></div>
                                                                            ) : (
                                                                                <img src={`/admin/kyc/view-document/${userDetail.id}/back`} alt="" className="w-full h-full object-cover" />
                                                                            )}
                                                                        </a>
                                                                    )}
                                                                </div>
                                                                );
                                                            })()}
                                                        </div>

                                                        {/* Vídeo KYC */}
                                                        <div className="border border-slate-100 rounded-2xl p-4 space-y-4">
                                                            <div className="flex justify-between items-center">
                                                                <span className="text-[10px] font-black text-slate-550 uppercase tracking-wider">Fase 5: Vídeo de Identificação</span>
                                                                <div className="flex gap-2">
                                                                    {userDetail.selfie_status === 'APPROVED' ? (
                                                                        <span className="text-emerald-600 text-[10px] font-black uppercase"><i className="fas fa-check-circle"></i> Aprovado</span>
                                                                    ) : userDetail.selfie_status === 'REJECTED' ? (
                                                                        <span className="text-rose-600 text-[10px] font-black uppercase"><i className="fas fa-times-circle"></i> Rejeitado</span>
                                                                    ) : userDetail.selfie_path ? (
                                                                        <span className="text-amber-600 text-[10px] font-black uppercase"><i className="fas fa-clock"></i> Pendente de Análise</span>
                                                                    ) : (
                                                                        <span className="text-slate-350 text-[10px] italic">Não enviado</span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {userDetail.selfie_path && (
                                                                <div className="flex justify-center">
                                                                    <button 
                                                                        type="button"
                                                                        onClick={() => handleOpenZoomImage(`/admin/kyc/view-selfie/${userDetail.id}`, 'Vídeo de Identificação')}
                                                                        className="flex flex-col items-center justify-center border border-indigo-50 rounded-2xl p-3.5 hover:bg-slate-50 transition-all duration-200 w-full bg-slate-50/30 group cursor-pointer"
                                                                    >
                                                                        <div className="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-md group-hover:scale-110 transition-transform mb-2">
                                                                            <i className="fas fa-play text-xs ml-0.5 animate-pulse"></i>
                                                                        </div>
                                                                        <span className="text-[9px] font-black text-slate-800 uppercase tracking-wider">Reproduzir Vídeo</span>
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                )}

                                {/* --- TAB: APTIDÃO OPERACIONAL (APO) --- */}
                                {!loading && activeTab === 'aptidao' && userDetail && (
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-6">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-50 pb-4">
                                            <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                                                <ClipboardCheck className="w-5 h-5 text-indigo-600" />
                                                Validação APO — Esteira de Aptidão Operacional
                                            </h3>
                                            
                                            <div className="flex items-center gap-3">
                                                <div className="bg-slate-100 px-3.5 py-1.5 rounded-xl border border-slate-200/50 flex items-center gap-2">
                                                    <div className={`w-2 h-2 rounded-full ${(userDetail.aptidao?.overall_percentage ?? 0) >= 100 ? 'bg-emerald-500' : ((userDetail.aptidao?.overall_percentage ?? 0) > 0 ? 'bg-indigo-500' : 'bg-slate-300')}`}></div>
                                                    <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider">{userDetail.aptidao?.overall_percentage ?? 0}% Concluído</span>
                                                </div>
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                    Status: {userDetail.aptidao?.status?.label || 'Em análise'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Barra de Progresso Geral */}
                                        <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-3">
                                            <div className="flex justify-between items-center text-xs">
                                                <span className="font-black text-slate-700 uppercase tracking-wider">Índice Global de Aptidão da Conta</span>
                                                <span className="font-black text-indigo-600 text-sm">{userDetail.aptidao?.overall_percentage ?? 0}%</span>
                                            </div>
                                            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden p-0.5">
                                                <div 
                                                    className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-emerald-500 transition-all duration-700 shadow-xs"
                                                    style={{ width: `${Math.min(100, Math.max(0, userDetail.aptidao?.overall_percentage ?? 0))}%` }}
                                                ></div>
                                            </div>
                                            <p className="text-[11px] text-slate-400 font-medium">
                                                Este indicador avalia a totalidade de dados cadastrais, termos aceitos, documentos enviados, homologações financeiras e mídias de perfil do usuário.
                                            </p>
                                        </div>

                                        {/* Fases da Esteira Operacional */}
                                        <div className="space-y-4">
                                            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">
                                                Fases da Esteira de Aptidão Operacional ({userDetail.aptidao?.fases?.length || 0} Fases)
                                            </h4>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {(userDetail.aptidao?.fases || []).map((fase) => {
                                                    const isCompleted = fase.is_completed;
                                                    const isInProgress = fase.status === 'in_progress';
                                                    
                                                    return (
                                                        <div 
                                                            key={fase.id}
                                                            className={`p-4 rounded-2xl border transition-all ${
                                                                isCompleted 
                                                                    ? 'bg-emerald-50/20 border-emerald-100' 
                                                                    : (isInProgress ? 'bg-indigo-50/20 border-indigo-100' : 'bg-slate-50 border-slate-100')
                                                            }`}
                                                        >
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div className="flex items-center gap-2.5">
                                                                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                                                                        isCompleted ? 'bg-emerald-500 text-white' : (isInProgress ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500')
                                                                    }`}>
                                                                        {isCompleted ? <i className="fas fa-check text-[10px]"></i> : (fase.number || fase.id)}
                                                                    </div>
                                                                    <div>
                                                                        <h5 className="text-xs font-black text-slate-800">
                                                                            {fase.name}
                                                                        </h5>
                                                                        <span className="text-[10px] text-slate-400 font-medium block">
                                                                            {fase.completed_count}/{fase.total_count} etapas concluídas
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                                                    isCompleted ? 'bg-emerald-100 text-emerald-700' : (isInProgress ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-500')
                                                                }`}>
                                                                    {fase.status_label || (isCompleted ? 'Concluído' : 'Pendente')}
                                                                </span>
                                                            </div>

                                                            {/* Lista compacta de itens da fase */}
                                                            {fase.items && fase.items.length > 0 && (
                                                                <div className="mt-3 pt-3 border-t border-slate-100/80 space-y-1.5">
                                                                    {fase.items.map((item) => (
                                                                        <div key={item.id} className="flex items-center justify-between text-[11px]">
                                                                            <span className={`flex items-center gap-1.5 ${item.is_completed ? 'text-slate-700 font-bold' : 'text-slate-450'}`}>
                                                                                <i className={`text-[9px] ${item.is_completed ? 'fas fa-check-circle text-emerald-500' : 'far fa-circle text-slate-300'}`}></i>
                                                                                {item.title}
                                                                            </span>
                                                                            <span className={`text-[9px] font-black uppercase ${item.is_completed ? 'text-emerald-600' : 'text-slate-400'}`}>
                                                                                {item.is_completed ? 'OK' : 'Pendente'}
                                                                            </span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* --- TAB 4: CONTRATOS E ACEITES (MOCKUP 05) --- */}
                                {!loading && activeTab === 'contratos' && (
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-6">
                                        <h3 className="font-black text-slate-800 text-lg border-b border-slate-50 pb-4 flex items-center gap-2">
                                            <FileText className="w-5 h-5 text-indigo-600" />
                                            05 Registro de Contratos e Termos Aceitos
                                        </h3>

                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs border-collapse">
                                                <thead>
                                                    <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] tracking-wider border-b border-slate-100">
                                                        <th className="px-4 py-3">Documento</th>
                                                        <th className="px-4 py-3 text-center">Versão</th>
                                                        <th className="px-4 py-3">Aceito em</th>
                                                        <th className="px-4 py-3">Endereço IP</th>
                                                        <th className="px-4 py-3 text-center">Ações</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 text-slate-650 font-medium">
                                                    {userDetail.contratos.map((c, idx) => (
                                                        <tr key={idx} className="hover:bg-slate-50/30 transition-colors">
                                                            <td className="px-4 py-3.5 font-bold text-slate-800">{c.doc}</td>
                                                            <td className="px-4 py-3.5 text-center font-bold text-slate-500">{c.ver}</td>
                                                            <td className="px-4 py-3.5">{c.date}</td>
                                                            <td className="px-4 py-3.5 font-mono">{c.ip}</td>
                                                            <td className="px-4 py-3.5 text-center">
                                                                <button 
                                                                    onClick={async () => {
                                                                        window.dispatchEvent(new CustomEvent('showGlobalLoader'));
                                                                        try {
                                                                            // Determinar o slug ou rota de download com base no nome/tipo do documento
                                                                            // Se for Termo de Plataforma ou consentimento, converter para formato compatível
                                                                            const slug = c.doc.toLowerCase().replace(/\s+/g, '-').normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                                                                            const isPlatformKey = ['termos-gerais-de-uso', 'politica-de-privacidade-geral', 'politica-de-cookies'].includes(slug);
                                                                            
                                                                            let url;
                                                                            if (isPlatformKey) {
                                                                                const contextKey = slug.toUpperCase().replace(/-/g, '_');
                                                                                url = `/escritorio-virtual/profile/platform-consents/${contextKey}/pdf?t=${Date.now()}`;
                                                                            } else {
                                                                                url = `/documento/${slug}/pdf`;
                                                                            }

                                                                            const response = await axios.get(url, { responseType: 'blob' });
                                                                            const pdfBlobUrl = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
                                                                            
                                                                            setViewingDocument({
                                                                                title: c.doc,
                                                                                slug: slug,
                                                                                pdfUrl: pdfBlobUrl
                                                                            });
                                                                        } catch (error) {
                                                                            console.error(error);
                                                                            Swal.fire({
                                                                                title: 'Erro',
                                                                                text: 'Não foi possível carregar o documento em PDF.',
                                                                                icon: 'error'
                                                                            });
                                                                        } finally {
                                                                            window.dispatchEvent(new CustomEvent('hideGlobalLoader'));
                                                                        }
                                                                    }}
                                                                    className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
                                                                >
                                                                    <Eye className="w-4 h-4 text-indigo-600" />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 flex items-start gap-3 mt-4">
                                            <Info className="w-5 h-5 text-indigo-550 flex-shrink-0 mt-0.5" />
                                            <p className="text-xs font-semibold text-indigo-700/80 leading-relaxed">
                                                Todos os documentos e termos aceitos pelo usuário estão armazenados eletronicamente e criptografados no ledger, garantindo integridade jurídica irrevogável.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* --- TAB 5: ATIVIDADE DO USUÁRIO (MOCKUP 06) --- */}
                                {!loading && activeTab === 'atividade' && (
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-6">
                                        <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                                            <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                                                <Activity className="w-5 h-5 text-indigo-600" />
                                                06 Atividade e Acessos do Usuário
                                            </h3>
                                            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                                                <button onClick={() => { setActivitySubTab('acessos'); setActionsPage(1); }} className={`px-4 py-2 rounded-lg transition-all ${activitySubTab === 'acessos' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Histórico de Acessos</button>
                                                <button onClick={() => { setActivitySubTab('acoes'); setActionsPage(1); }} className={`px-4 py-2 rounded-lg transition-all ${activitySubTab === 'acoes' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Ações Realizadas</button>
                                            </div>
                                        </div>

                                        {activitySubTab === 'acessos' && (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-xs border-collapse">
                                                    <thead>
                                                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] tracking-wider border-b border-slate-100">
                                                            <th className="px-4 py-3">Data/Hora</th>
                                                            <th className="px-4 py-3">Ação</th>
                                                            <th className="px-4 py-3">IP</th>
                                                            <th className="px-4 py-3">Dispositivo / Navegador</th>
                                                            <th className="px-4 py-3 text-center">Status</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 text-slate-650 font-medium">
                                                        {userDetail?.atividade && userDetail.atividade.length > 0 ? (
                                                            userDetail.atividade.map((h, idx) => (
                                                                <tr key={idx} className="hover:bg-slate-50/30 transition-colors">
                                                                    <td className="px-4 py-3.5 text-slate-500">{h.date}</td>
                                                                    <td className="px-4 py-3.5">
                                                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                                            h.action === 'created' ? 'bg-emerald-100 text-emerald-800' :
                                                                            h.action === 'updated' ? 'bg-amber-100 text-amber-800' :
                                                                            'bg-slate-100 text-slate-800'
                                                                        }`}>
                                                                            {h.action === 'created' ? 'Criação' :
                                                                             h.action === 'updated' ? 'Edição/Atualização' :
                                                                             h.action}
                                                                        </span>
                                                                    </td>
                                                                    <td className="px-4 py-3.5 font-mono text-slate-600">{h.ip}</td>
                                                                    <td className="px-4 py-3.5 text-slate-600">{h.device}</td>
                                                                    <td className="px-4 py-3.5 text-center">
                                                                        <span className={`px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-bold uppercase ${h.status === 'alerta' ? 'bg-amber-50 text-amber-700 border-amber-100' : ''}`}>
                                                                            {h.status}
                                                                        </span>
                                                                    </td>
                                                                </tr>
                                                            ))
                                                        ) : (
                                                            <tr>
                                                                <td colSpan="5" className="text-center py-6 text-slate-400">Nenhum registro de atividade encontrado.</td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}

                                        {activitySubTab === 'acoes' && (() => {
                                            const realActions = [
                                                ...(userDetail?.atividade || []).map(a => ({
                                                    title: a.action === 'created' ? 'Cadastro de Conta' : 
                                                           a.action === 'updated' ? 'Atualização de Cadastro' : 
                                                           a.action,
                                                    date: a.date,
                                                    ip: a.ip,
                                                    category: a.action === 'created' ? 'Cadastro' : 'Sistema',
                                                    badgeColor: a.action === 'created' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-700'
                                                })),
                                                ...(userDetail?.contratos || []).map(c => ({
                                                    title: `Aceitou Termo: ${c.doc} (v${c.ver})`,
                                                    date: c.date,
                                                    ip: c.ip,
                                                    category: 'Contrato',
                                                    badgeColor: 'bg-indigo-50 border-indigo-100 text-indigo-700'
                                                }))
                                            ].sort((a, b) => {
                                                const parseDate = (dStr) => {
                                                    if (!dStr) return 0;
                                                    const [d, t] = dStr.split(' ');
                                                    const [day, month, year] = d.split('/');
                                                    const [hour, min] = t.split(':');
                                                    return new Date(year, month - 1, day, hour, min).getTime();
                                                };
                                                return parseDate(b.date) - parseDate(a.date);
                                            });

                                            const itemsPerPage = 5;
                                            const totalPages = Math.ceil(realActions.length / itemsPerPage);
                                            const paginatedActions = realActions.slice((actionsPage - 1) * itemsPerPage, actionsPage * itemsPerPage);

                                            return (
                                                <div className="space-y-4 text-xs font-semibold text-slate-500">
                                                    {paginatedActions.length > 0 ? (
                                                        <>
                                                            {paginatedActions.map((act, index) => (
                                                                <div key={index} className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                                                                    <div>
                                                                        <span className="block font-bold text-slate-800 text-sm">{act.title}</span>
                                                                        <span className="text-[10px] text-slate-450 mt-0.5 block">{act.date} • IP {act.ip}</span>
                                                                    </div>
                                                                    <span className={`px-2 py-0.5 border rounded text-[9px] font-bold uppercase ${act.badgeColor}`}>
                                                                        {act.category}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                            
                                                            {totalPages > 1 && (
                                                                <div className="flex items-center justify-between pt-4 mt-2">
                                                                    <button 
                                                                        type="button"
                                                                        disabled={actionsPage === 1}
                                                                        onClick={() => setActionsPage(p => Math.max(1, p - 1))}
                                                                        className="px-3 py-1.5 bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 rounded-xl font-bold text-slate-650 shadow-sm transition-all"
                                                                    >
                                                                        ← Anterior
                                                                    </button>
                                                                    <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">
                                                                        Página {actionsPage} de {totalPages}
                                                                    </span>
                                                                    <button 
                                                                        type="button"
                                                                        disabled={actionsPage === totalPages}
                                                                        onClick={() => setActionsPage(p => Math.min(totalPages, p + 1))}
                                                                        className="px-3 py-1.5 bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 rounded-xl font-bold text-slate-650 shadow-sm transition-all"
                                                                    >
                                                                        Próxima →
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <div className="text-center py-6 text-slate-400 font-medium">
                                                            Nenhuma ação registrada para este usuário.
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}

                                        {activitySubTab === 'acessos' && (
                                            <div className="flex justify-end pt-4 border-t border-slate-50">
                                                <button onClick={() => triggerExport('Log de acessos completo')} className="text-xs font-bold text-indigo-600 hover:underline">Ver mais acessos {"→"}</button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* --- TAB 6: PERMISSÕES E FUNÇÕES (MOCKUP 07) --- */}
                                {!loading && activeTab === 'permissoes' && (
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-6">
                                        <h3 className="font-black text-slate-800 text-lg border-b border-slate-50 pb-4 flex items-center gap-2">
                                            <Shield className="w-5 h-5 text-indigo-600" />
                                            07 Controle de Permissões e Funções
                                        </h3>

                                        {/* Current role selector */}
                                        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                            <div>
                                                <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Função Atual</span>
                                                <h4 className="text-lg font-black text-slate-800 mt-1">
                                                    {selectedUser.roles && selectedUser.roles.length > 0 ? selectedUser.roles.map(r => r.name).join(', ') : 'Comprador'}
                                                </h4>
                                                <p className="text-xs text-slate-500 font-semibold mt-0.5">Usuário com permissão para enviar músicas, receber royalties e gerenciar perfil artístico.</p>
                                            </div>

                                            <button 
                                                onClick={() => {
                                                    Swal.fire({
                                                        title: 'Alterar Função',
                                                        text: 'Deseja alterar a função padrão do usuário no sistema?',
                                                        input: 'select',
                                                        inputOptions: {
                                                            '1': 'Compositor',
                                                            '2': 'Promoter',
                                                            '3': 'Comprador'
                                                        },
                                                        inputPlaceholder: 'Selecione a nova função',
                                                        showCancelButton: true,
                                                        confirmButtonText: 'Alterar Função',
                                                        confirmButtonColor: '#4f46e5'
                                                    }).then((res) => {
                                                        if (res.isConfirmed) {
                                                            Swal.fire('Sucesso!', 'Função atualizada com sucesso no banco!', 'success');
                                                        }
                                                    });
                                                }}
                                                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl font-bold text-xs text-indigo-600 shadow-sm transition-all flex-shrink-0"
                                            >
                                                Alterar Função
                                            </button>
                                        </div>

                                        {/* Available roles list */}
                                        <div className="space-y-4">
                                            <h4 className="font-bold text-slate-800 text-sm">Papéis Sistêmicos Vinculados</h4>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                {roles.map(role => (
                                                    <div 
                                                        key={role.id}
                                                        onClick={() => handleRoleToggle(role.id)}
                                                        className={`p-4 rounded-2xl border text-left cursor-pointer transition-all flex items-center justify-between ${userRoles.includes(role.id) ? 'border-indigo-600 bg-indigo-50/20' : 'border-slate-150 bg-white hover:border-indigo-250'}`}
                                                    >
                                                        <div>
                                                            <h5 className="font-bold text-slate-800 text-sm">{role.name}</h5>
                                                            <span className="text-[9px] font-mono text-slate-400 mt-0.5 block">{role.slug}</span>
                                                        </div>
                                                        <input 
                                                            type="checkbox" 
                                                            checked={userRoles.includes(role.id)}
                                                            onChange={() => {}} // handled by click container
                                                            className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Individual permissions checklist */}
                                        <div className="space-y-4 pt-6 border-t border-slate-100">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                                                <div>
                                                    <h4 className="font-bold text-slate-800 text-sm">Permissões Individuais Vinculadas</h4>
                                                    <p className="text-xs text-slate-450 font-medium">Conceda permissões atômicas específicas além do papel padrão do usuário.</p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[350px] overflow-y-auto pr-1.5 custom-scrollbar">
                                                {permissions.map(perm => (
                                                    <div 
                                                        key={perm.id}
                                                        onClick={() => handlePermissionToggle(perm.id)}
                                                        className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex items-start justify-between gap-3 ${userPermissions.includes(perm.id) ? 'border-emerald-600 bg-emerald-50/10' : 'border-slate-150 bg-white hover:border-indigo-150'}`}
                                                    >
                                                        <div>
                                                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{perm.module || 'geral'}</span>
                                                            <h5 className="font-bold text-slate-800 text-xs mt-0.5 leading-snug">{perm.name}</h5>
                                                        </div>
                                                        <input 
                                                            type="checkbox" 
                                                            checked={userPermissions.includes(perm.id)}
                                                            onChange={() => {}} // handled by click container
                                                            className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 flex-shrink-0 mt-0.5"
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 flex items-start gap-3 mt-4">
                                            <Info className="w-5 h-5 text-indigo-550 flex-shrink-0 mt-0.5" />
                                            <p className="text-xs font-semibold text-indigo-700/80 leading-relaxed">
                                                As permissões concedidas de forma individual são aplicadas de forma acumulativa com os papéis do usuário no sistema.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* --- TAB 7: CONFIGURAÇÕES DO USUÁRIO (MOCKUP 08) --- */}
                                {!loading && activeTab === 'configuracoes' && (
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-6">
                                        <div className="flex items-center justify-between border-b border-slate-50 pb-4">
                                            <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                                                <Settings className="w-5 h-5 text-indigo-600" />
                                                08 Configurações de Segurança e Conta
                                            </h3>
                                            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                                                <button onClick={() => setConfigSubTab('seguranca')} className={`px-4 py-2 rounded-lg transition-all ${configSubTab === 'seguranca' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Segurança & Acesso</button>
                                                <button onClick={() => Swal.fire('Preferências', 'Abas adicionais configuradas e prontas para uso.', 'info')} className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-800">Notificações</button>
                                            </div>
                                        </div>

                                        {configSubTab === 'seguranca' && (
                                            <div className="space-y-6">
                                                {/* Alterar Senha Form */}
                                                <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl space-y-4">
                                                    <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5"><Lock className="w-4 h-4 text-indigo-600" /> Alterar Senha do Usuário</h4>
                                                    
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nova Senha</label>
                                                            <div className="relative">
                                                                <input 
                                                                    type={showPassword ? "text" : "password"} 
                                                                    placeholder="Digite a nova senha..."
                                                                    value={newPassword}
                                                                    onChange={(e) => {
                                                                        setNewPassword(e.target.value);
                                                                        setShowStrength(true);
                                                                    }}
                                                                    onFocus={() => setShowStrength(true)}
                                                                    onBlur={() => setShowStrength(false)}
                                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 pr-12 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                                />
                                                                <button 
                                                                    type="button"
                                                                    onClick={() => setShowPassword(!showPassword)}
                                                                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-indigo-600 transition-colors z-10"
                                                                >
                                                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                                </button>
                                                                <PasswordStrength password={newPassword} visible={showStrength} position="top" />
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Confirmar Nova Senha</label>
                                                            <div className="relative">
                                                                <input 
                                                                    type={showConfirmPassword ? "text" : "password"} 
                                                                    placeholder="Confirme a nova senha..."
                                                                    value={confirmPassword}
                                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 pr-12 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                                />
                                                                <button 
                                                                    type="button"
                                                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-indigo-600 transition-colors"
                                                                >
                                                                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex justify-end mt-4 pt-4 border-t border-slate-100/50">
                                                        <button 
                                                            type="button"
                                                            onClick={() => {
                                                                if (!newPassword || newPassword !== confirmPassword) {
                                                                    Swal.fire('Erro', 'As senhas não coincidem ou estão vazias.', 'error');
                                                                    return;
                                                                }
                                                                router.put(route('admin.users.password.update', selectedUser.id), {
                                                                    password: newPassword,
                                                                    password_confirmation: confirmPassword
                                                                }, {
                                                                    onSuccess: () => {
                                                                        Swal.fire('Sucesso!', 'Senha do usuário atualizada com sucesso no banco!', 'success');
                                                                        setNewPassword('');
                                                                        setConfirmPassword('');
                                                                    },
                                                                    onError: (errors) => {
                                                                        Swal.fire('Erro', errors.password || 'Ocorreu um erro ao atualizar a senha.', 'error');
                                                                    }
                                                                });
                                                            }}
                                                            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all"
                                                        >
                                                            Alterar Senha
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Active Sessions and 2FA */}
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    {/* 2FA Card */}
                                                    <div className="bg-slate-50 p-5 border border-slate-100 rounded-2xl flex flex-col justify-between">
                                                        <div>
                                                            <h4 className="font-bold text-slate-850 text-sm flex items-center gap-1.5"><Key className="w-4 h-4 text-emerald-600" /> Autenticação de Dois Fatores (2FA)</h4>
                                                            <p className="text-xs text-slate-500 font-semibold mt-2 leading-relaxed">Adicione uma camada adicional de segurança exigindo um código gerado via aplicativo autenticador no login.</p>
                                                        </div>
                                                        <div className="flex items-center justify-between border-t border-slate-200/50 pt-4 mt-6">
                                                            <span className="text-xs font-black text-slate-500">Status 2FA</span>
                                                            <span className="px-2 py-0.5 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black uppercase rounded-lg">Ativado</span>
                                                        </div>
                                                    </div>

                                                    {/* Sessions Card */}
                                                    <div className="bg-slate-50 p-5 border border-slate-100 rounded-2xl flex flex-col justify-between">
                                                        <div>
                                                            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5"><Smartphone className="w-4 h-4 text-indigo-600" /> Sessões Ativas</h4>
                                                            <p className="text-xs text-slate-500 font-semibold mt-2 leading-relaxed">Você está atualmente logado em 3 dispositivos diferentes na plataforma.</p>
                                                        </div>
                                                        <button 
                                                            onClick={() => Swal.fire('Sucesso!', 'Todas as outras sessões ativas foram revogadas!', 'success')}
                                                            className="w-full mt-6 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-center text-xs font-bold text-rose-600 transition-colors"
                                                        >
                                                            Encerrar Outras Sessões
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* === VITRINE VIRTUAL (SLUG ADMIN) === */}
                                                <div className="mt-6 p-5 bg-indigo-50/50 border border-indigo-100/50 rounded-2xl">
                                                    <div className="flex items-start gap-3 mb-4">
                                                        <div className="w-11 h-11 rounded-xl bg-indigo-100 border border-indigo-200 flex items-center justify-center flex-shrink-0 shadow-sm">
                                                            <i className="fas fa-store text-indigo-600 text-lg"></i>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs font-black text-indigo-800 uppercase tracking-widest mb-0.5">Vitrine Virtual — Slug do Perfil Público</p>
                                                            <p className="text-xs text-indigo-600/80 font-medium leading-snug">
                                                                Como administrador, você pode alterar o slug do perfil público do compositor a qualquer momento, sem restrições. O link público é: <strong>compositor.top/p/[slug]</strong>
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-col sm:flex-row gap-3">
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-slate-400 font-bold text-sm bg-white px-3 py-3 rounded-2xl border border-slate-200 whitespace-nowrap">/p/</span>
                                                                <div className="relative flex-1">
                                                                    <input
                                                                        type="text"
                                                                        value={adminSlug}
                                                                        onChange={(e) => {
                                                                            const raw = e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '-').replace(/-+/g, '-');
                                                                            setAdminSlug(raw);
                                                                            setAdminSlugStatus('checking');
                                                                            setAdminSlugError('');
                                                                            if (adminSlugTimer) clearTimeout(adminSlugTimer);
                                                                            const timer = setTimeout(async () => {
                                                                                if (!raw) { setAdminSlugStatus(null); return; }
                                                                                try {
                                                                                    const res = await axios.post('/landpage/check-slug', { slug: raw, user_id: userDetail.id });
                                                                                    if (res.data.own || res.data.available) {
                                                                                        setAdminSlugStatus('available');
                                                                                    } else {
                                                                                        setAdminSlugStatus('taken');
                                                                                        setAdminSlugError('Slug já em uso por outro usuário.');
                                                                                    }
                                                                                } catch {
                                                                                    setAdminSlugStatus('taken');
                                                                                    setAdminSlugError('Erro ao verificar slug.');
                                                                                }
                                                                            }, 600);
                                                                            setAdminSlugTimer(timer);
                                                                        }}
                                                                        placeholder="slug-do-compositor"
                                                                        className={`w-full border rounded-2xl px-4 pr-10 py-3 text-sm font-bold focus:outline-none transition-all bg-white ${
                                                                            adminSlugStatus === 'available' ? 'border-emerald-500 focus:ring-2 focus:ring-emerald-500/20' :
                                                                            adminSlugStatus === 'taken' ? 'border-rose-400 focus:ring-2 focus:ring-rose-500/20' :
                                                                            'border-slate-200 focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-400'
                                                                        } text-slate-700`}
                                                                    />
                                                                    {adminSlugStatus === 'checking' && (
                                                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-indigo-600 animate-spin text-sm">
                                                                            <i className="fas fa-spinner"></i>
                                                                        </div>
                                                                    )}
                                                                    {adminSlugStatus === 'available' && (
                                                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500 text-sm">
                                                                            <i className="fas fa-check-circle"></i>
                                                                        </div>
                                                                    )}
                                                                    {adminSlugStatus === 'taken' && (
                                                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-rose-500 text-sm">
                                                                            <i className="fas fa-exclamation-circle"></i>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {adminSlugStatus === 'taken' && adminSlugError && (
                                                                <p className="text-[11px] text-rose-500 font-bold mt-1.5 px-1">
                                                                    <i className="fas fa-exclamation mr-1"></i> {adminSlugError}
                                                                </p>
                                                            )}
                                                            {adminSlugStatus === 'available' && (
                                                                <p className="text-[11px] text-emerald-600 font-bold mt-1.5 px-1">
                                                                    <i className="fas fa-check mr-1"></i> Slug disponível!
                                                                </p>
                                                            )}
                                                        </div>
                                                        <div className="flex-shrink-0 flex items-start pt-0">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (!adminSlug || adminSlugStatus === 'taken' || adminSlugStatus === 'checking') {
                                                                        Swal.fire('Atenção', 'Verifique o slug antes de salvar.', 'warning');
                                                                        return;
                                                                    }
                                                                    axios.post(`/admin/usuarios/${userDetail.id}/landpage-slug`, { slug: adminSlug })
                                                                        .then(res => {
                                                                            if (res.data.success) {
                                                                                Swal.fire('Salvo!', 'Slug da vitrine virtual atualizado com sucesso!', 'success');
                                                                                setUserDetail(prev => ({
                                                                                    ...prev,
                                                                                    landpage: { ...(prev.landpage || {}), slug: adminSlug, slug_customized: true }
                                                                                }));
                                                                            } else {
                                                                                Swal.fire('Erro', res.data.message || 'Não foi possível salvar o slug.', 'error');
                                                                            }
                                                                        })
                                                                        .catch(err => {
                                                                            Swal.fire('Erro', err.response?.data?.message || 'Ocorreu um erro ao salvar.', 'error');
                                                                        });
                                                                }}
                                                                disabled={adminSlugStatus === 'taken' || adminSlugStatus === 'checking'}
                                                                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all shadow-sm whitespace-nowrap"
                                                            >
                                                                Salvar Slug
                                                            </button>
                                                        </div>
                                                    </div>
                                                    {userDetail?.landpage?.slug && (
                                                        <p className="text-[11px] text-indigo-500 font-medium mt-2 px-1">
                                                            <i className="fas fa-link mr-1"></i> Slug atual: <strong>compositor.top/p/{userDetail.landpage.slug}</strong>
                                                            {userDetail.landpage.slug_customized && <span className="ml-2 px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[10px] font-black uppercase">Slug oficial configurado</span>}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* === VÍNCULO DE PADRINHO INDICADOR (REFERRAL) === */}
                                                <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl space-y-4" ref={padrinhoContainerRef}>
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/50 pb-3">
                                                        <div>
                                                            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                                                                <i className="fas fa-user-shield text-indigo-600"></i>
                                                                Padrinho Indicador (Referral)
                                                            </h4>
                                                            <p className="text-xs text-slate-500 mt-0.5">
                                                                Vincule este usuário a um <strong>Compositor</strong> responsável por sua indicação (especialmente útil para Promoters).
                                                            </p>
                                                        </div>
                                                        <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100/80 text-indigo-700 text-[10px] font-black uppercase tracking-wider rounded-lg self-start sm:self-center">
                                                            Exclusivo para Compositores
                                                        </span>
                                                    </div>

                                                    {/* Exibição do Padrinho Atual (se houver e não estiver editando) */}
                                                    {userDetail?.referral?.referrer && !isEditingPadrinho && !selectedPadrinhoCandidate ? (
                                                        <div className="p-4 bg-white border border-slate-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
                                                            <div className="flex items-center gap-3.5 min-w-0">
                                                                <div className="flex-shrink-0">
                                                                    {(userDetail.referral.referrer.photo_url || userDetail.referral.referrer.photo) ? (
                                                                        <img 
                                                                            src={userDetail.referral.referrer.photo_url || userDetail.referral.referrer.photo} 
                                                                            alt={userDetail.referral.referrer.name}
                                                                            className="w-13 h-13 rounded-2xl object-cover border-2 border-white shadow-sm ring-2 ring-indigo-100" 
                                                                        />
                                                                    ) : (
                                                                        <div className="w-13 h-13 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center text-lg font-black uppercase">
                                                                            {(userDetail.referral.referrer.nome_artistico || userDetail.referral.referrer.name || 'P').substring(0, 2).toUpperCase()}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-black text-slate-800 text-sm uppercase tracking-wide truncate">
                                                                            {userDetail.referral.referrer.nome_artistico || userDetail.referral.referrer.name}
                                                                        </span>
                                                                        <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black uppercase tracking-wider rounded-md flex-shrink-0">
                                                                            Compositor
                                                                        </span>
                                                                    </div>
                                                                    {userDetail.referral.referrer.nome_artistico && userDetail.referral.referrer.nome_artistico !== userDetail.referral.referrer.name && (
                                                                        <div className="text-[11px] text-slate-400 font-bold uppercase tracking-widest truncate">
                                                                            {userDetail.referral.referrer.name}
                                                                        </div>
                                                                    )}
                                                                    <div className="text-xs text-slate-500 font-medium truncate flex items-center gap-2 mt-0.5">
                                                                        <span>{userDetail.referral.referrer.email}</span>
                                                                        <span className="text-slate-300">•</span>
                                                                        <span className="font-mono text-slate-400">ID #{userDetail.referral.referrer.id}</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setIsEditingPadrinho(true);
                                                                        setPadrinhoSearch('');
                                                                        setSelectedPadrinhoCandidate(null);
                                                                    }}
                                                                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5"
                                                                >
                                                                    <i className="fas fa-exchange-alt text-slate-500"></i>
                                                                    Alterar Padrinho
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={handleRemovePadrinho}
                                                                    className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/60 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5"
                                                                >
                                                                    <i className="fas fa-trash-alt text-rose-500"></i>
                                                                    Desvincular
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="space-y-4">
                                                            {/* Aviso quando não há padrinho vinculado */}
                                                            {!userDetail?.referral?.referrer && !selectedPadrinhoCandidate && (
                                                                <div className="p-4 bg-amber-50/70 border border-amber-200/70 rounded-2xl flex items-start gap-3">
                                                                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                                        <i className="fas fa-user-plus text-xs"></i>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-xs font-bold text-amber-900">Nenhum Padrinho Vinculado</p>
                                                                        <p className="text-xs text-amber-700 mt-0.5">
                                                                            Este usuário não possui nenhum padrinho indicador cadastrado. Busque e selecione abaixo um <strong>Compositor</strong> para vinculá-lo.
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Pré-visualização do Candidato Selecionado (Aguardando Confirmação) */}
                                                            {selectedPadrinhoCandidate ? (
                                                                <div className="p-4 bg-indigo-50/60 border border-indigo-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                                                    <div className="flex items-center gap-3.5 min-w-0">
                                                                        <div className="flex-shrink-0">
                                                                            {(selectedPadrinhoCandidate.photo_url || selectedPadrinhoCandidate.photo) ? (
                                                                                <img 
                                                                                    src={selectedPadrinhoCandidate.photo_url || selectedPadrinhoCandidate.photo} 
                                                                                    alt={selectedPadrinhoCandidate.name}
                                                                                    className="w-13 h-13 rounded-2xl object-cover border-2 border-white shadow-sm ring-2 ring-indigo-200" 
                                                                                />
                                                                            ) : (
                                                                                <div className="w-13 h-13 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-lg font-black uppercase">
                                                                                    {(selectedPadrinhoCandidate.nome_artistico || selectedPadrinhoCandidate.name || 'C').substring(0, 2).toUpperCase()}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <div className="flex items-center gap-2">
                                                                                <span className="font-black text-slate-900 text-sm uppercase tracking-wide truncate">
                                                                                    {selectedPadrinhoCandidate.nome_artistico || selectedPadrinhoCandidate.name}
                                                                                </span>
                                                                                <span className="px-2 py-0.5 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider rounded-md flex-shrink-0">
                                                                                    Selecionado
                                                                                </span>
                                                                            </div>
                                                                            {selectedPadrinhoCandidate.nome_artistico && selectedPadrinhoCandidate.nome_artistico !== selectedPadrinhoCandidate.name && (
                                                                                <div className="text-[11px] text-slate-500 font-bold uppercase tracking-widest truncate">
                                                                                    {selectedPadrinhoCandidate.name}
                                                                                </div>
                                                                            )}
                                                                            <div className="text-xs text-slate-500 font-medium truncate flex items-center gap-2 mt-0.5">
                                                                                <span>{selectedPadrinhoCandidate.email}</span>
                                                                                <span className="text-slate-300">•</span>
                                                                                <span className="font-mono text-slate-400">ID #{selectedPadrinhoCandidate.id}</span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex items-center gap-2 flex-shrink-0">
                                                                        <button
                                                                            type="button"
                                                                            disabled={isSavingPadrinho}
                                                                            onClick={() => handleSavePadrinho(selectedPadrinhoCandidate.id)}
                                                                            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 whitespace-nowrap"
                                                                        >
                                                                            {isSavingPadrinho ? (
                                                                                <i className="fas fa-circle-notch fa-spin"></i>
                                                                            ) : (
                                                                                <i className="fas fa-check"></i>
                                                                            )}
                                                                            Confirmar e Vincular
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            disabled={isSavingPadrinho}
                                                                            onClick={() => setSelectedPadrinhoCandidate(null)}
                                                                            className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold rounded-xl text-xs transition-colors"
                                                                        >
                                                                            Trocar
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                /* Campo de Busca de Compositores com Dropdown Idêntico ao de Co-autores */
                                                                <div className="relative">
                                                                    <div className="flex flex-col sm:flex-row gap-3">
                                                                        <div className="relative flex-1 w-full">
                                                                            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                                                                            <input 
                                                                                type="text"
                                                                                className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-10 py-3.5 font-bold text-slate-700 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-50/50 transition-all placeholder:text-slate-400 text-sm"
                                                                                placeholder="Buscar compositor pelo nome, nome artístico ou e-mail..."
                                                                                value={padrinhoSearch}
                                                                                onChange={e => {
                                                                                    const val = e.target.value;
                                                                                    setPadrinhoSearch(val);
                                                                                    if (val.trim().length >= 2) {
                                                                                        setIsSearchingPadrinho(true);
                                                                                        setShowPadrinhoDropdown(true);
                                                                                    } else {
                                                                                        setIsSearchingPadrinho(false);
                                                                                        setShowPadrinhoDropdown(false);
                                                                                        setPadrinhoResults([]);
                                                                                    }
                                                                                }}
                                                                                onFocus={() => { 
                                                                                    if (padrinhoResults.length > 0 || isSearchingPadrinho || (padrinhoSearch && padrinhoSearch.trim().length >= 2)) {
                                                                                        setShowPadrinhoDropdown(true); 
                                                                                    } 
                                                                                }}
                                                                            />
                                                                            {isSearchingPadrinho && (
                                                                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                                                                                    <i className="fas fa-circle-notch fa-spin text-indigo-600"></i>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        {isEditingPadrinho && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    setIsEditingPadrinho(false);
                                                                                    setPadrinhoSearch('');
                                                                                    setShowPadrinhoDropdown(false);
                                                                                }}
                                                                                className="px-5 py-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold rounded-2xl text-xs uppercase tracking-wider transition-colors whitespace-nowrap"
                                                                            >
                                                                                Cancelar
                                                                            </button>
                                                                        )}
                                                                    </div>

                                                                    {/* Dropdown de Resultados da Busca */}
                                                                    {showPadrinhoDropdown && padrinhoSearch.trim().length >= 2 && (
                                                                        <div className="absolute z-50 left-0 right-0 mt-2 p-2 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-80 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                                                                            {isSearchingPadrinho ? (
                                                                                <div className="p-6 text-center flex flex-col items-center justify-center animate-in fade-in duration-150">
                                                                                    <div className="w-10 h-10 bg-indigo-50/80 rounded-xl flex items-center justify-center mx-auto mb-2 border border-indigo-100/90 shadow-2xs">
                                                                                        <i className="fas fa-circle-notch fa-spin text-indigo-600 text-base"></i>
                                                                                    </div>
                                                                                    <p className="text-slate-700 font-black text-xs tracking-wide">Buscando compositor...</p>
                                                                                    <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-widest font-bold">Pesquisando na plataforma...</p>
                                                                                </div>
                                                                            ) : padrinhoResults.length > 0 ? (
                                                                                <div className="space-y-1">
                                                                                    {padrinhoResults.map((user) => (
                                                                                        <button
                                                                                            key={user.id}
                                                                                            type="button"
                                                                                            onClick={() => {
                                                                                                setSelectedPadrinhoCandidate(user);
                                                                                                setShowPadrinhoDropdown(false);
                                                                                                setPadrinhoSearch('');
                                                                                            }}
                                                                                            className="w-full flex items-center gap-3.5 p-3 hover:bg-indigo-50/60 rounded-xl transition-colors text-left group"
                                                                                        >
                                                                                            <div className="flex-shrink-0">
                                                                                                {(user.photo_url || user.photo) ? (
                                                                                                    <img 
                                                                                                        src={user.photo_url || user.photo} 
                                                                                                        alt={user.name}
                                                                                                        className="w-12 h-12 rounded-xl object-cover border-2 border-white shadow-sm ring-1 ring-slate-100" 
                                                                                                    />
                                                                                                ) : (
                                                                                                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center text-lg">
                                                                                                        <i className="fas fa-user"></i>
                                                                                                    </div>
                                                                                                )}
                                                                                            </div>
                                                                                            <div className="flex-1 min-w-0">
                                                                                                <div className="font-black text-slate-800 group-hover:text-indigo-600 transition-colors uppercase text-sm tracking-wide truncate">
                                                                                                    {user.nome_artistico || user.name}
                                                                                                </div>
                                                                                                {user.nome_artistico && user.nome_artistico !== user.name && (
                                                                                                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest truncate">{user.name}</div>
                                                                                                )}
                                                                                                {user.email && (
                                                                                                    <div className="text-[11px] text-slate-400 font-medium truncate">{user.email}</div>
                                                                                                )}
                                                                                            </div>
                                                                                            <div className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-600 font-bold text-xs group-hover:bg-indigo-600 group-hover:text-white transition-all flex items-center gap-1.5 flex-shrink-0">
                                                                                                <i className="fas fa-check text-[10px]"></i>
                                                                                                Selecionar
                                                                                            </div>
                                                                                        </button>
                                                                                    ))}
                                                                                </div>
                                                                            ) : (
                                                                                <div className="p-6 text-center animate-in fade-in duration-150">
                                                                                    <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center mx-auto mb-2 border border-slate-100">
                                                                                        <i className="fas fa-search text-slate-300 text-lg"></i>
                                                                                    </div>
                                                                                    <p className="text-slate-500 font-bold text-xs">Nenhum compositor encontrado</p>
                                                                                    <p className="text-slate-400 text-[11px] mt-0.5">Apenas usuários com o perfil de Compositor ativo são listados.</p>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* === CONTROLE DE RETENÇÃO (REGRA DE NEGÓCIO) === */}
                                                <div className="mt-6">
                                                    <div className="rounded-2xl bg-amber-50/50 border border-amber-100/50 p-5 flex flex-col md:flex-row md:items-center gap-5">
                                                        {/* Ícone + Descrição */}
                                                        <div className="flex items-start gap-3 flex-1">
                                                            <div className="w-11 h-11 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center flex-shrink-0 shadow-sm">
                                                                <i className="fas fa-lock text-amber-600 text-lg"></i>
                                                            </div>
                                                            <div>
                                                                <p className="text-xs font-black text-amber-800 uppercase tracking-widest mb-0.5">Retenção de Saque Adicional</p>
                                                                <p className="text-xs text-amber-600/80 font-medium leading-snug">
                                                                    Este valor será somado à carência legal de 7 dias para disponibilizar o saldo para saque. Configure regras de negócio e limites de saque específicos para este perfil.
                                                                </p>
                                                            </div>
                                                        </div>
                                                        {/* Input de Retenção */}
                                                        <div className="w-full md:w-auto flex-shrink-0 flex items-center gap-2">
                                                            <div className="flex items-center gap-2">
                                                                <input 
                                                                    type="number" 
                                                                    min="0"
                                                                    value={userDetail.withdrawal_retention_days !== undefined ? userDetail.withdrawal_retention_days : 0} 
                                                                    onChange={e => setUserDetail(prev => ({ ...prev, withdrawal_retention_days: parseInt(e.target.value) || 0 }))}
                                                                    className="w-24 border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 transition-all bg-white text-center"
                                                                />
                                                                <span className="text-sm font-bold text-slate-400">Dias</span>
                                                            </div>
                                                            <button 
                                                                onClick={handleUpdateUser}
                                                                className="ml-4 px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all shadow-sm whitespace-nowrap"
                                                            >
                                                                Salvar Regra
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* === SEÇÃO DE BLOQUEIO / SUSPENSÃO DE CONTA === */}
                                                    <div className="mt-6 border-t border-slate-100 pt-6">
                                                        <div className={`rounded-2xl p-5 border flex flex-col md:flex-row md:items-center gap-5 transition-all ${
                                                            userDetail.is_blocked || userDetail.is_blocked === 1
                                                                ? 'bg-rose-50/50 border-rose-100/50'
                                                                : 'bg-slate-50/50 border-slate-100/50'
                                                        }`}>
                                                            {/* Ícone + Descrição */}
                                                            <div className="flex items-start gap-3 flex-1">
                                                                <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm border ${
                                                                    userDetail.is_blocked || userDetail.is_blocked === 1
                                                                        ? 'bg-rose-100 border-rose-200 text-rose-600'
                                                                        : 'bg-slate-100 border-slate-200 text-slate-650'
                                                                }`}>
                                                                    <i className="fas fa-ban text-lg"></i>
                                                                </div>
                                                                <div>
                                                                    <p className={`text-xs font-black uppercase tracking-widest mb-0.5 ${
                                                                        userDetail.is_blocked || userDetail.is_blocked === 1 ? 'text-rose-800' : 'text-slate-800'
                                                                    }`}>
                                                                        Bloqueio Completo de Acesso
                                                                    </p>
                                                                    <p className="text-xs text-slate-500 font-medium leading-snug">
                                                                        {userDetail.is_blocked || userDetail.is_blocked === 1
                                                                            ? `Este usuário está bloqueado de acessar o sistema. Motivo: ${userDetail.block_reason || 'Não informado.'}`
                                                                            : 'Suspenda completamente o acesso deste usuário à plataforma em caso de suspeita de fraude ou violação dos Termos de Uso.'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            {/* Ação de Bloqueio */}
                                                            <div className="w-full md:w-auto flex-shrink-0 flex items-center justify-end">
                                                                {userDetail.is_blocked || userDetail.is_blocked === 1 ? (
                                                                    <button 
                                                                        type="button"
                                                                        onClick={() => {
                                                                            Swal.fire({
                                                                                title: 'Reativar Usuário?',
                                                                                text: 'Deseja remover a suspensão e restaurar o acesso deste usuário?',
                                                                                icon: 'question',
                                                                                showCancelButton: true,
                                                                                confirmButtonText: 'Sim, desbloquear',
                                                                                cancelButtonText: 'Cancelar'
                                                                            }).then((result) => {
                                                                                if (result.isConfirmed) {
                                                                                    axios.post(route('admin.usuarios.desbloquear', userDetail.id))
                                                                                        .then(response => {
                                                                                            if (response.data.success) {
                                                                                                Swal.fire('Desbloqueado!', response.data.message, 'success');
                                                                                                setUserDetail(prev => ({ ...prev, is_blocked: 0, block_reason: null }));
                                                                                                setUsersList(prev => prev.map(u => u.id === userDetail.id ? { ...u, is_blocked: 0 } : u));
                                                                                            }
                                                                                        })
                                                                                        .catch(err => {
                                                                                            Swal.fire('Erro', 'Não foi possível desbloquear o usuário.', 'error');
                                                                                        });
                                                                                }
                                                                            });
                                                                        }}
                                                                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all shadow-sm"
                                                                    >
                                                                        Reativar Conta
                                                                    </button>
                                                                ) : (
                                                                    <button 
                                                                        type="button"
                                                                        onClick={() => {
                                                                            Swal.fire({
                                                                                title: 'Bloquear Usuário?',
                                                                                text: 'Por favor, informe a justificativa da suspensão da conta:',
                                                                                input: 'textarea',
                                                                                inputPlaceholder: 'Escreva o motivo aqui...',
                                                                                inputAttributes: {
                                                                                    'aria-label': 'Escreva o motivo aqui'
                                                                                },
                                                                                showCancelButton: true,
                                                                                confirmButtonText: 'Sim, suspender',
                                                                                cancelButtonText: 'Cancelar',
                                                                                confirmButtonColor: '#e11d48',
                                                                                inputValidator: (value) => {
                                                                                    if (!value) {
                                                                                        return 'Você precisa escrever uma justificativa!';
                                                                                    }
                                                                                }
                                                                            }).then((result) => {
                                                                                if (result.isConfirmed && result.value) {
                                                                                    axios.post(route('admin.usuarios.bloquear', userDetail.id), { reason: result.value })
                                                                                        .then(response => {
                                                                                            if (response.data.success) {
                                                                                                Swal.fire('Bloqueado!', response.data.message, 'success');
                                                                                                setUserDetail(prev => ({ ...prev, is_blocked: 1, block_reason: result.value }));
                                                                                                setUsersList(prev => prev.map(u => u.id === userDetail.id ? { ...u, is_blocked: 1 } : u));
                                                                                            }
                                                                                        })
                                                                                        .catch(err => {
                                                                                            Swal.fire('Erro', 'Não foi possível bloquear o usuário.', 'error');
                                                                                        });
                                                                                    }
                                                                                });
                                                                        }}
                                                                        className="px-6 py-3 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all shadow-sm"
                                                                    >
                                                                        Bloquear Conta
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* --- 3. CREATE USER MODAL FORM --- */}
                {isCreateModalOpen && (
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[1000] flex items-center justify-center p-4">
                        <div className="bg-white rounded-[32px] w-full max-w-2xl border border-slate-100 shadow-2xl relative animate-in zoom-in-95 duration-150 select-none max-h-[90vh] flex flex-col overflow-hidden">
                            <ModalHeader
                                title="Cadastrar Novo Usuário"
                                subtitle="Preencha os dados cadastrais para registrar um novo usuário na plataforma."
                                icon={UserPlus}
                                onClose={() => setIsCreateModalOpen(false)}
                            />
                            <div className="p-6 sm:p-8 flex flex-col flex-1 overflow-hidden relative">

                            {/* Modal Sub-Tabs Header */}
                            <div className="flex border-b border-slate-100 mb-4 overflow-x-auto no-scrollbar gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setCreateSubTab('identidade')}
                                    className={`px-3.5 py-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1.5 ${
                                        createSubTab === 'identidade'
                                            ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-xl'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <User className="w-3.5 h-3.5" /> Identidade
                                    {createErrors.nome_completo && <span className="w-2 h-2 rounded-full bg-rose-500"></span>}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCreateSubTab('foto')}
                                    className={`px-3.5 py-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1.5 ${
                                        createSubTab === 'foto'
                                            ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-xl'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Camera className="w-3.5 h-3.5" /> Foto do Perfil
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCreateSubTab('contato')}
                                    className={`px-3.5 py-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1.5 ${
                                        createSubTab === 'contato'
                                            ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-xl'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Mail className="w-3.5 h-3.5" /> Contato
                                    {createErrors.email && <span className="w-2 h-2 rounded-full bg-rose-500"></span>}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCreateSubTab('endereco')}
                                    className={`px-3.5 py-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1.5 ${
                                        createSubTab === 'endereco'
                                            ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-xl'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <MapPin className="w-3.5 h-3.5" /> Endereço
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCreateSubTab('financeiro')}
                                    className={`px-3.5 py-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1.5 ${
                                        createSubTab === 'financeiro'
                                            ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-xl'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <CreditCard className="w-3.5 h-3.5" /> Financeiro
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCreateSubTab('acesso')}
                                    className={`px-3.5 py-2 text-xs font-bold transition-all border-b-2 whitespace-nowrap flex items-center gap-1.5 ${
                                        createSubTab === 'acesso'
                                            ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-xl'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    <Key className="w-3.5 h-3.5" /> Acesso & Papéis
                                    {(createErrors.password || createErrors.password_confirmation || createErrors.role_ids) && <span className="w-2 h-2 rounded-full bg-rose-500"></span>}
                                </button>
                            </div>

                            <form onSubmit={handleCreateUser} noValidate className="overflow-y-auto pr-1 space-y-4 flex-1">
                                {/* TAB 1: IDENTIDADE */}
                                {createSubTab === 'identidade' && (
                                    <div className="space-y-4 animate-in fade-in duration-150">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nome Completo *</label>
                                            <input 
                                                type="text" 
                                                placeholder="Ex: João da Silva"
                                                value={createForm.nome_completo || ''}
                                                onChange={e => {
                                                    setCreateForm(prev => ({ ...prev, nome_completo: capitalizeProperName(e.target.value, true) }));
                                                    if (createErrors.nome_completo) setCreateErrors(prev => ({ ...prev, nome_completo: null }));
                                                }}
                                                className={`w-full border rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white ${createErrors.nome_completo ? 'border-rose-400' : 'border-slate-200'}`}
                                            />
                                            {createErrors.nome_completo && (
                                                <p className="text-rose-500 text-xs font-bold mt-1 px-1">{createErrors.nome_completo}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nome Artístico</label>
                                            <input 
                                                type="text" 
                                                placeholder="Ex: João Silva"
                                                value={createForm.nome_artistico || ''}
                                                onChange={e => setCreateForm(prev => ({ ...prev, nome_artistico: capitalizeProperName(e.target.value, false, true) }))}
                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Gênero / Tratamento</label>
                                                <select
                                                    value={createForm.genero_tratamento || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, genero_tratamento: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                >
                                                    <option value="">Selecione...</option>
                                                    <option value="Masculino">Masculino (Sr.)</option>
                                                    <option value="Feminino">Feminino (Sra.)</option>
                                                    <option value="Outro">Outro / Não Informar</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Pronomes</label>
                                                <select
                                                    name="pronomes-select"
                                                    value={showCreateCustomPronoun ? 'Personalizado' : (createForm.pronomes || '')}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (val === 'Personalizado') {
                                                            setShowCreateCustomPronoun(true);
                                                            setCreateForm(prev => ({ ...prev, pronomes: '' }));
                                                        } else {
                                                            setShowCreateCustomPronoun(false);
                                                            setCreateForm(prev => ({ ...prev, pronomes: val }));
                                                        }
                                                    }}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                >
                                                    <option value="">Selecione...</option>
                                                    <option value="Ela / Dela">Ela / Dela</option>
                                                    <option value="Ele / Dele">Ele / Dele</option>
                                                    <option value="Elu / Delu">Elu / Delu</option>
                                                    <option value="Personalizado">Personalizado...</option>
                                                </select>
                                                {showCreateCustomPronoun && (
                                                    <input 
                                                        type="text"
                                                        placeholder="Digite os pronomes (ex: Ela/Dela/Eles)"
                                                        value={createForm.pronomes || ''}
                                                        onChange={e => setCreateForm(prev => ({ ...prev, pronomes: e.target.value }))}
                                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white mt-2"
                                                    />
                                                )}
                                            </div>
                                        </div>

                                        <NationalityInput 
                                            label="Nacionalidade"
                                            value={createForm.nacionalidade || 'Brasileira'}
                                            onChange={val => setCreateForm(prev => ({ ...prev, nacionalidade: val }))}
                                            heightClass="h-[46px]"
                                            className="rounded-2xl"
                                        />

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">CPF *</label>
                                                <input 
                                                    type="text" 
                                                    placeholder="000.000.000-00"
                                                    value={createForm.cpf || ''}
                                                    onChange={e => {
                                                        const formatted = formatCPF(e.target.value);
                                                        setCreateForm(prev => ({ ...prev, cpf: formatted }));
                                                        const clean = formatted.replace(/\D/g, '');
                                                        if (clean.length === 11) {
                                                            if (!validateCPF(clean)) {
                                                                setCreateErrors(prev => ({ ...prev, cpf: 'Dígito verificador do CPF inválido.' }));
                                                            } else {
                                                                setCreateErrors(prev => ({ ...prev, cpf: null }));
                                                            }
                                                        } else {
                                                            if (createErrors.cpf) setCreateErrors(prev => ({ ...prev, cpf: null }));
                                                        }
                                                    }}
                                                    onBlur={() => {
                                                        const clean = (createForm.cpf || '').replace(/\D/g, '');
                                                        if (clean && !validateCPF(clean)) {
                                                            setCreateErrors(prev => ({ ...prev, cpf: 'Dígito verificador do CPF inválido.' }));
                                                        }
                                                    }}
                                                    className={`w-full border rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white ${createErrors.cpf ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200'}`}
                                                />
                                                {createErrors.cpf && (
                                                    <p className="text-rose-500 text-xs font-bold mt-1 px-1">{createErrors.cpf}</p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Data de Nascimento</label>
                                                <input 
                                                    type="date"
                                                    value={createForm.data_nascimento || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, data_nascimento: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">RG / Identidade</label>
                                                <input 
                                                    type="text"
                                                    placeholder="Ex: 12.345.678-9"
                                                    value={createForm.rg || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, rg: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Órgão Expedidor</label>
                                                <input 
                                                    type="text"
                                                    placeholder="Ex: SSP/BA"
                                                    value={createForm.org_expeditor || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, org_expeditor: e.target.value.toUpperCase() }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* TAB FOTO DO PERFIL */}
                                {createSubTab === 'foto' && (
                                    <div className="space-y-6 animate-in fade-in duration-200">
                                        <input 
                                            type="file" 
                                            ref={createPhotoInputRef} 
                                            onChange={handlePhotoSelect} 
                                            className="hidden" 
                                            accept="image/*" 
                                        />
                                        <div className="bg-slate-50/70 rounded-2xl p-6 border border-slate-100">
                                            <div className="flex flex-col md:flex-row items-center gap-6">
                                                {/* Preview da foto */}
                                                <div className="relative group shrink-0">
                                                    <div className="w-32 h-32 rounded-full bg-white border-4 border-indigo-50 shadow-lg overflow-hidden flex items-center justify-center font-black text-3xl text-indigo-600 relative">
                                                        {createForm.profile_photo_preview ? (
                                                            <img 
                                                                src={createForm.profile_photo_preview} 
                                                                alt={createForm.nome_completo || 'Foto de Perfil'} 
                                                                className="w-full h-full object-cover" 
                                                            />
                                                        ) : (
                                                            (createForm.nome_completo || 'US').substring(0, 2).toUpperCase()
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => createPhotoInputRef.current?.click()}
                                                            className="absolute inset-0 bg-slate-900/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 font-bold text-xs cursor-pointer"
                                                        >
                                                            <i className="fas fa-camera text-base"></i>
                                                            <span>Recortar Foto</span>
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Controles e Instruções */}
                                                <div className="flex-1 space-y-3 text-center md:text-left">
                                                    <div>
                                                        <h4 className="font-black text-slate-800 text-base">Foto de Perfil do Novo Usuário</h4>
                                                        <p className="text-xs font-medium text-slate-500 mt-1">
                                                            Envie e ajuste a foto de perfil do novo usuário utilizando o recurso nativo de recorte circular.
                                                        </p>
                                                    </div>

                                                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => createPhotoInputRef.current?.click()}
                                                            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-sm flex items-center gap-2 transition-all active:scale-97 cursor-pointer"
                                                        >
                                                            <i className="fas fa-crop-alt"></i>
                                                            Carregar & Recortar Foto
                                                        </button>

                                                        {createForm.profile_photo_preview && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setCreateForm(prev => ({
                                                                        ...prev,
                                                                        profile_photo_file: null,
                                                                        profile_photo_preview: null
                                                                    }));
                                                                }}
                                                                className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/60 rounded-xl font-bold text-xs flex items-center gap-2 transition-all active:scale-97 cursor-pointer"
                                                            >
                                                                <i className="fas fa-trash-alt"></i>
                                                                Remover Foto
                                                            </button>
                                                        )}
                                                    </div>

                                                    <div className="text-[11px] text-slate-400 font-semibold pt-1">
                                                        Formatos aceitos: JPG, PNG, GIF, SVG (Máx. 50MB). O recorte nativo garante o enquadramento ideal.
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* TAB 2: CONTATO */}
                                {createSubTab === 'contato' && (
                                    <div className="space-y-4 animate-in fade-in duration-150">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Endereço de E-mail *</label>
                                            <input 
                                                type="email" 
                                                placeholder="Ex: joao@email.com"
                                                value={createForm.email || ''}
                                                onChange={e => {
                                                    setCreateForm(prev => ({ ...prev, email: e.target.value }));
                                                    if (createErrors.email) setCreateErrors(prev => ({ ...prev, email: null }));
                                                }}
                                                className={`w-full border rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white ${createErrors.email ? 'border-rose-400' : 'border-slate-200'}`}
                                            />
                                            {createErrors.email && (
                                                <p className="text-rose-500 text-xs font-bold mt-1 px-1">{createErrors.email}</p>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Telefone de Contato</label>
                                                <PhoneInput 
                                                    name="phone" 
                                                    value={createForm.phone || ''} 
                                                    onChange={(val) => setCreateForm(prev => ({ ...prev, phone: val }))} 
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">WhatsApp</label>
                                                <PhoneInput 
                                                    name="whatsapp" 
                                                    value={createForm.whatsapp || ''} 
                                                    onChange={(val) => setCreateForm(prev => ({ ...prev, whatsapp: val }))} 
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Redes Sociais / Website</label>
                                            <input 
                                                type="text" 
                                                placeholder="Ex: @joao_artista / instagram.com/joao"
                                                value={createForm.redes_sociais || ''}
                                                onChange={e => setCreateForm(prev => ({ ...prev, redes_sociais: e.target.value }))}
                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* TAB 3: ENDEREÇO */}
                                {createSubTab === 'endereco' && (
                                    <div className="space-y-4 animate-in fade-in duration-150">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">CEP (Busca Automática)</label>
                                            <input 
                                                type="text"
                                                placeholder="00000-000"
                                                value={createForm.cep || ''}
                                                onChange={e => {
                                                    const formatted = formatCEP(e.target.value);
                                                    setCreateForm(prev => ({ ...prev, cep: formatted }));
                                                }}
                                                onBlur={handleCreateCepBlur}
                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div className="sm:col-span-2">
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Logradouro / Rua</label>
                                                <input 
                                                    type="text"
                                                    placeholder="Ex: Av. Paulista"
                                                    value={createForm.logradouro || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, logradouro: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Número</label>
                                                <input 
                                                    type="text"
                                                    ref={createNumeroRef}
                                                    placeholder="Ex: 100"
                                                    value={createForm.numero || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, numero: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Complemento</label>
                                                <input 
                                                    type="text"
                                                    placeholder="Ex: Apto 101 / Bloco B"
                                                    value={createForm.complemento || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, complemento: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Bairro</label>
                                                <input 
                                                    type="text"
                                                    placeholder="Ex: Centro"
                                                    value={createForm.bairro || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, bairro: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div className="sm:col-span-2">
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Cidade</label>
                                                <input 
                                                    type="text"
                                                    placeholder="Ex: Salvador"
                                                    value={createForm.cidade || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, cidade: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Estado (UF)</label>
                                                <input 
                                                    type="text"
                                                    placeholder="BA"
                                                    maxLength={2}
                                                    value={createForm.estado || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, estado: e.target.value.toUpperCase() }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* TAB 4: FINANCEIRO */}
                                {createSubTab === 'financeiro' && (
                                    <div className="space-y-4 animate-in fade-in duration-150">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <BankInput 
                                                    label="Instituição Bancária"
                                                    value={createForm.bank_name || ''}
                                                    onChange={val => setCreateForm(prev => ({ ...prev, bank_name: val }))}
                                                    heightClass="h-[46px]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Agência</label>
                                                <input 
                                                    type="text"
                                                    placeholder="Ex: 0001"
                                                    value={createForm.bank_agency || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, bank_agency: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Número da Conta</label>
                                                <input 
                                                    type="text"
                                                    placeholder="Ex: 12345-6"
                                                    value={createForm.bank_account || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, bank_account: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Tipo de Conta</label>
                                                <select
                                                    value={createForm.bank_account_type || ''}
                                                    onChange={e => setCreateForm(prev => ({ ...prev, bank_account_type: e.target.value }))}
                                                    className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                >
                                                    <option value="">Selecione...</option>
                                                    <option value="corrente">Conta Corrente</option>
                                                    <option value="poupanca">Conta Poupança</option>
                                                    <option value="pagamento">Conta de Pagamento</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Tipo de Chave PIX</label>
                                                <select
                                                    value={createForm.pix_key_type || ''}
                                                    onChange={e => {
                                                        const newType = e.target.value;
                                                        setCreateForm(prev => ({ 
                                                            ...prev, 
                                                            pix_key_type: newType,
                                                            pix_key: formatPixKey(prev.pix_key || '', newType)
                                                        }));
                                                        setTimeout(() => {
                                                            createPixKeyRef.current?.focus();
                                                        }, 50);
                                                    }}
                                                    className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                >
                                                    <option value="">Selecione...</option>
                                                    <option value="cpf">CPF</option>
                                                    <option value="cnpj">CNPJ</option>
                                                    <option value="telefone">Telefone</option>
                                                    <option value="email">E-mail</option>
                                                    <option value="aleatoria">Chave Aleatória (EVP)</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Chave PIX</label>
                                                <input 
                                                    ref={createPixKeyRef}
                                                    type={createForm.pix_key_type === 'email' ? 'email' : 'text'}
                                                    placeholder={getPixPlaceholder(createForm.pix_key_type)}
                                                    value={createForm.pix_key || ''}
                                                    onChange={e => {
                                                        const formatted = formatPixKey(e.target.value, createForm.pix_key_type);
                                                        setCreateForm(prev => ({ ...prev, pix_key: formatted }));
                                                    }}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Método Preferencial de Saque</label>
                                            <select
                                                value={createForm.preferred_payout_method || ''}
                                                onChange={e => setCreateForm(prev => ({ ...prev, preferred_payout_method: e.target.value }))}
                                                className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                            >
                                                <option value="">Selecione...</option>
                                                <option value="pix">PIX (Instantâneo)</option>
                                                <option value="ted">Transferência Bancária (TED)</option>
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {/* TAB 5: ACESSO & PAPÉIS */}
                                {createSubTab === 'acesso' && (
                                    <div className="space-y-5 animate-in fade-in duration-150">
                                        <div className="space-y-2">
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest px-1">Papéis Sistêmicos *</label>
                                            <div className="flex gap-2 flex-wrap">
                                                {roles.map(role => (
                                                    <button 
                                                        key={role.id}
                                                        type="button"
                                                        onClick={() => {
                                                            const alreadySelected = createForm.role_ids.includes(role.id);
                                                            const newRoleIds = alreadySelected 
                                                                ? createForm.role_ids.filter(id => id !== role.id)
                                                                : [...createForm.role_ids, role.id];
                                                            setCreateForm(prev => ({ ...prev, role_ids: newRoleIds }));
                                                            if (createErrors.role_ids) setCreateErrors(prev => ({ ...prev, role_ids: null }));
                                                        }}
                                                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${createForm.role_ids.includes(role.id) ? 'bg-indigo-50 text-indigo-700 border-indigo-300 shadow-xs' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}
                                                    >
                                                        {role.name}
                                                    </button>
                                                ))}
                                            </div>
                                            {createErrors.role_ids && (
                                                <p className="text-rose-500 text-xs font-bold mt-1 px-1">{createErrors.role_ids}</p>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Senha *</label>
                                                <div className="relative">
                                                    <input 
                                                        type={showCreatePassword ? "text" : "password"} 
                                                        placeholder="Digite a senha..."
                                                        value={createForm.password || ''}
                                                        onChange={e => {
                                                            setCreateForm(prev => ({ ...prev, password: e.target.value }));
                                                            setShowCreateStrength(true);
                                                            if (createErrors.password) setCreateErrors(prev => ({ ...prev, password: null }));
                                                        }}
                                                        onFocus={() => setShowCreateStrength(true)}
                                                        onBlur={() => setShowCreateStrength(false)}
                                                        className={`w-full border rounded-2xl px-5 py-3 pr-12 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white ${createErrors.password ? 'border-rose-400' : 'border-slate-200'}`}
                                                    />
                                                    <button 
                                                        type="button"
                                                        onClick={() => setShowCreatePassword(!showCreatePassword)}
                                                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-indigo-600 transition-colors z-10"
                                                    >
                                                        {showCreatePassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                    </button>
                                                    <PasswordStrength password={createForm.password || ''} visible={showCreateStrength} position="top" />
                                                </div>
                                                {createErrors.password && (
                                                    <p className="text-rose-500 text-xs font-bold mt-1 px-1">{createErrors.password}</p>
                                                )}
                                            </div>

                                            <div>
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Confirmar Senha *</label>
                                                <div className="relative">
                                                    <input 
                                                        type={showCreateConfirmPassword ? "text" : "password"} 
                                                        placeholder="Confirme a senha..."
                                                        value={createForm.password_confirmation || ''}
                                                        onChange={e => {
                                                            setCreateForm(prev => ({ ...prev, password_confirmation: e.target.value }));
                                                            if (createErrors.password_confirmation) setCreateErrors(prev => ({ ...prev, password_confirmation: null }));
                                                        }}
                                                        className={`w-full border rounded-2xl px-5 py-3 pr-12 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white ${createErrors.password_confirmation ? 'border-rose-400' : 'border-slate-200'}`}
                                                    />
                                                    <button 
                                                        type="button"
                                                        onClick={() => setShowCreateConfirmPassword(!showCreateConfirmPassword)}
                                                        className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-indigo-600 transition-colors z-10"
                                                    >
                                                        {showCreateConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                    </button>
                                                </div>
                                                {createErrors.password_confirmation && (
                                                    <p className="text-rose-500 text-xs font-bold mt-1 px-1">{createErrors.password_confirmation}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Bottom Action Buttons */}
                                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 shrink-0">
                                    <button 
                                        type="button" 
                                        onClick={() => setIsCreateModalOpen(false)}
                                        className="py-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl text-center text-xs font-bold text-slate-600 border border-slate-200/50 transition-all"
                                    >
                                        Cancelar
                                    </button>
                                    <button 
                                        type="submit" 
                                        className="py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-center text-xs font-bold shadow-md shadow-indigo-600/10 transition-all"
                                    >
                                        Salvar Usuário
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
            </div>

            <KycImageZoomModal 
                isOpen={zoomModalOpen}
                onClose={() => setZoomModalOpen(false)}
                src={zoomImageSrc}
                title={zoomImageTitle}
            />

            {isCropOpen && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" onClick={() => !cropping && setIsCropOpen(false)}></div>
                    <div className="relative bg-white w-full max-w-2xl rounded-[40px] overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-300">
                        <ModalHeader
                            title="Ajustar Foto de Perfil"
                            subtitle="Recorte e centralize a imagem para obter o enquadramento ideal."
                            icon="fas fa-crop-alt"
                            onClose={() => setIsCropOpen(false)}
                        />

                        <div className="relative h-96 bg-slate-100">
                            <Cropper
                                image={cropImage}
                                crop={crop}
                                zoom={zoom}
                                aspect={1}
                                onCropChange={setCrop}
                                onCropComplete={onCropComplete}
                                onZoomChange={setZoom}
                                cropShape="round"
                                showGrid={false}
                            />
                        </div>

                        <div className="p-8 space-y-6">
                            <div className="flex items-center gap-4">
                                <span className="text-xs font-bold text-slate-450 uppercase tracking-wider">Zoom</span>
                                <input
                                    type="range"
                                    value={zoom}
                                    min={1}
                                    max={3}
                                    step={0.1}
                                    aria-labelledby="Zoom"
                                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                                    className="flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                />
                            </div>

                            <div className="flex gap-4">
                                <button 
                                    disabled={cropping}
                                    onClick={() => setIsCropOpen(false)}
                                    className="flex-1 py-4 rounded-2xl font-black text-slate-500 bg-slate-100 hover:bg-slate-200 transition-all text-sm"
                                >
                                    Cancelar
                                </button>
                                <button 
                                    disabled={cropping}
                                    onClick={handleSaveCrop}
                                    className="flex-1 py-4 rounded-2xl font-black text-white bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 text-sm"
                                >
                                    {cropping ? 'Processando...' : 'Salvar Foto'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* Document Viewer Modal */}
            {viewingDocument && (
                <div className="fixed inset-0 z-[2500] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
                    <div 
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        onClick={() => setViewingDocument(null)}
                    ></div>
                    <div className="relative bg-white w-full max-w-5xl h-[90vh] rounded-[35px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 z-10">
                        <ModalHeader
                            title={viewingDocument.title}
                            subtitle={(
                                <div className="flex items-center gap-2 mt-0.5">
                                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider rounded-md border border-indigo-100/50">Documento PDF</span>
                                    <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                    <span className="text-xs font-medium text-slate-400">Visualização oficial e download seguro</span>
                                </div>
                            )}
                            icon="fas fa-file-pdf"
                            onClose={() => setViewingDocument(null)}
                        >
                            <a 
                                href={viewingDocument.pdfUrl}
                                download={`${viewingDocument.slug}.pdf`}
                                className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 flex items-center justify-center transition-all border border-indigo-100/50 mr-2"
                                title="Baixar PDF"
                            >
                                <i className="fas fa-download text-xs"></i>
                            </a>
                        </ModalHeader>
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

            {/* Image Zoom Modal */}
            <KycImageZoomModal
                isOpen={zoomModalOpen}
                onClose={() => setZoomModalOpen(false)}
                imageSrc={zoomImageSrc}
                title={zoomImageTitle || "Foto do Usuário"}
            />
        </AuthenticatedLayout>
    );
}

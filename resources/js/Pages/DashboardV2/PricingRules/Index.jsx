import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Swal from 'sweetalert2';

export default function Index({ auth, rules, categories = [] }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingRule, setEditingRule] = useState(null);
    const [viewMode, setViewMode] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'));

    // Campaign Banners Modal State
    const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
    const [campaignModalRule, setCampaignModalRule] = useState(null);
    const [desktopFile, setDesktopFile] = useState(null);
    const [mobileFile, setMobileFile] = useState(null);
    const [desktopPreview, setDesktopPreview] = useState(null);
    const [mobilePreview, setMobilePreview] = useState(null);
    const [campaignName, setCampaignName] = useState('');
    const [setAsActive, setSetAsActive] = useState(true);
    const [isUploadingBanner, setIsUploadingBanner] = useState(false);

    // Keep campaignModalRule synchronized when rules prop updates
    useEffect(() => {
        if (campaignModalRule) {
            const updated = rules.find(r => r.id === campaignModalRule.id);
            if (updated) setCampaignModalRule(updated);
        }
    }, [rules]);

    const [isGenreDropdownOpen, setIsGenreDropdownOpen] = useState(false);
    const [genreSearch, setGenreSearch] = useState('');
    const genreDropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (genreDropdownRef.current && !genreDropdownRef.current.contains(event.target)) {
                setIsGenreDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const allGenres = useMemo(() => {
        const popular = ['Sertanejo', 'Arrocha', 'Pagode', 'Forró', 'Funk', 'Pop', 'MPB', 'Samba', 'Agronejo', 'Axé', 'Rap', 'Trap', 'Gospel', 'Eletrônica', 'Reggae', 'Bossa Nova', 'Piseiro'];
        const dbNames = (categories || []).map(c => c.name);
        return Array.from(new Set([...popular, ...dbNames])).sort();
    }, [categories]);

    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: '',
        type: 'progressive',
        priority: 0,
        is_active: true,
        start_at: '',
        end_at: '',
        conditions: {
            minItems: null,
            maxItems: null,
            firstPurchase: false,
            genre: [],
        },
        config: {
            basePrice: 1000,
            discountStep: 15, // for progressive
            buy: 2, // for bundle
            get: 3, // for bundle
            free: 1, // for unit_incentive
            percent: 10, // for discounts
        },
        id: null,
    });

    const defaultConfig = useMemo(() => ({
        basePrice: 100000,
        discountStep: 15,
        buy: 2,
        get: 3,
        free: 1,
        percent: 10,
    }), []);

    const formatForDatetimeInput = (dateStr) => {
        if (!dateStr) return '';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return '';
            const pad = (n) => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        } catch (e) {
            return '';
        }
    };

    const openModal = (rule = null) => {
        if (rule) {
            setEditingRule(rule);
            let rawGenre = rule.conditions?.genre;
            let parsedGenre = [];
            if (Array.isArray(rawGenre)) {
                parsedGenre = rawGenre;
            } else if (typeof rawGenre === 'string' && rawGenre.trim() !== '') {
                parsedGenre = rawGenre.split(',').map(g => g.trim()).filter(Boolean);
            }

            const ruleConfig = rule.config || {};
            const mergedConfig = {
                ...defaultConfig,
                ...ruleConfig,
                percent: ruleConfig.percent ?? ruleConfig.discountPercent ?? defaultConfig.percent,
                basePrice: ruleConfig.basePrice ?? (ruleConfig.unitPrice ? ruleConfig.unitPrice * 100 : defaultConfig.basePrice),
            };

            setData({
                name: rule.name || '',
                type: rule.type || 'progressive',
                priority: rule.priority ?? 0,
                is_active: !!rule.is_active,
                start_at: formatForDatetimeInput(rule.start_at),
                end_at: formatForDatetimeInput(rule.end_at),
                conditions: {
                    minItems: rule.conditions?.minItems ?? null,
                    maxItems: rule.conditions?.maxItems ?? null,
                    firstPurchase: !!rule.conditions?.firstPurchase,
                    genre: parsedGenre,
                    target_context: rule.conditions?.target_context || 'all',
                },
                config: mergedConfig,
                id: rule.id,
            });
        } else {
            setEditingRule(null);
            setData({
                name: '',
                type: 'progressive',
                priority: 0,
                is_active: true,
                start_at: '',
                end_at: '',
                conditions: { minItems: null, maxItems: null, firstPurchase: false, genre: [], target_context: 'all' },
                config: { ...defaultConfig },
                id: null,
            });
        }
        setIsModalOpen(true);
    };

    const handleDuplicate = (rule) => {
        Swal.fire({
            title: 'Duplicar Regra?',
            text: `Deseja criar uma nova cópia inativa da regra "${rule.name}"? Isso permite configurar novos valores mantendo a regra original inalterada para fins de auditoria.`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, Duplicar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#10b981',
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('dashboard.pricing-rules.duplicate', { pricing_rule: rule.id }), {}, {
                    onSuccess: () => {
                        Swal.fire('Duplicada!', 'Uma nova cópia foi gerada e está pronta para edição.', 'success');
                    }
                });
            }
        });
    };

    const openCampaignModal = (rule) => {
        setCampaignModalRule(rule);
        setDesktopFile(null);
        setMobileFile(null);
        setDesktopPreview(null);
        setMobilePreview(null);
        setCampaignName('');
        setSetAsActive(true);
        setIsCampaignModalOpen(true);
    };

    const handleDesktopFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setDesktopFile(file);
            setDesktopPreview(URL.createObjectURL(file));
        }
    };

    const handleMobileFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setMobileFile(file);
            setMobilePreview(URL.createObjectURL(file));
        }
    };

    const handleUploadCampaignImage = (e) => {
        e.preventDefault();
        if (!desktopFile || !mobileFile) {
            Swal.fire('Campos obrigatórios', 'Por favor, selecione tanto a imagem para Desktop quanto a para Mobile.', 'warning');
            return;
        }

        const formData = new FormData();
        formData.append('desktop_image', desktopFile);
        formData.append('mobile_image', mobileFile);
        if (campaignName) formData.append('name', campaignName);
        formData.append('set_as_active', setAsActive ? '1' : '0');

        setIsUploadingBanner(true);
        router.post(route('dashboard.pricing-rules.campaign-images.store', { pricing_rule: campaignModalRule.id }), formData, {
            forceFormData: true,
            onSuccess: () => {
                setIsUploadingBanner(false);
                setDesktopFile(null);
                setMobileFile(null);
                setDesktopPreview(null);
                setMobilePreview(null);
                setCampaignName('');
                Swal.fire({
                    title: 'Sucesso!',
                    text: 'Imagens da campanha adicionadas com sucesso ao histórico desta regra.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                });
            },
            onError: (err) => {
                setIsUploadingBanner(false);
                const errMsg = Object.values(err)[0] || 'Falha ao enviar imagem. Verifique o formato e tamanho (máx. 5MB).';
                Swal.fire('Erro', errMsg, 'error');
            }
        });
    };

    const handleSelectCampaignImage = (ruleId, imageId) => {
        router.post(route('dashboard.pricing-rules.campaign-images.select', { pricing_rule: ruleId, campaign_image: imageId }), {}, {
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    title: 'Banner Ativo Alterado!',
                    text: 'Esta arte agora é a exibida no checkout quando esta regra estiver vigente.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                });
            }
        });
    };

    const handleDeleteCampaignImage = (ruleId, imageId) => {
        Swal.fire({
            title: 'Excluir esta arte?',
            text: 'A imagem será removida do histórico da regra permanentemente.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir!',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('dashboard.pricing-rules.campaign-images.destroy', { pricing_rule: ruleId, campaign_image: imageId }), {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire('Excluída!', 'A arte foi removida do histórico.', 'success');
                    }
                });
            }
        });
    };

    const handleTypeChange = (newType) => {
        setData((prev) => ({
            ...prev,
            type: newType,
            config: {
                ...defaultConfig,
                ...(prev.config || {}),
            }
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (data.id) {
            post(route('dashboard.pricing-rules.update', { pricing_rule: data.id }), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    Swal.fire('Sucesso', 'Regra atualizada com sucesso!', 'success');
                },
            });
        } else {
            post(route('dashboard.pricing-rules.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    Swal.fire('Sucesso', 'Regra criada com sucesso!', 'success');
                },
            });
        }
    };

    const handleDelete = (id) => {
        Swal.fire({
            title: 'Tem certeza?',
            text: "Esta regra será removida permanentemente!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Sim, excluir!',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('dashboard.pricing-rules.destroy', { pricing_rule: id }), {
                    onSuccess: () => Swal.fire('Excluído!', 'A regra foi removida.', 'success')
                });
            }
        });
    };

    const toggleStatus = (id) => {
        router.post(route('dashboard.pricing-rules.toggle', { pricing_rule: id }));
    };

    const getRuleTypeBadge = (type) => {
        const types = {
            progressive: { label: 'Progressivo', color: 'bg-blue-100 text-blue-700' },
            bundle: { label: 'Pacote (Bundle)', color: 'bg-purple-100 text-purple-700' },
            unit_incentive: { label: 'Incentivo Unitário', color: 'bg-amber-100 text-amber-700' },
            first_purchase_discount: { label: 'Primeira Compra', color: 'bg-emerald-100 text-emerald-700' },
            genre_rule: { label: 'Por Gênero', color: 'bg-rose-100 text-rose-700' },
        };
        const config = types[type] || { label: type, color: 'bg-slate-100 text-slate-700' };
        return (
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap shrink-0 ${config.color}`}>
                {config.label}
            </span>
        );
    };

    const formatRuleValue = (rule) => {
        const config = rule.config || {};
        const basePrice = (config.basePrice ?? (config.unitPrice ? config.unitPrice * 100 : 100000)) / 100;
        const formattedBase = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(basePrice);

        switch (rule.type) {
            case 'progressive':
                return (
                    <div className="flex flex-col whitespace-nowrap">
                        <span className="text-xs font-black text-slate-800">{formattedBase}</span>
                        <span className="text-[10px] text-blue-600 font-bold">-{config.discountStep ?? 15}% por faixa</span>
                    </div>
                );
            case 'bundle':
                return (
                    <div className="flex flex-col whitespace-nowrap">
                        <span className="text-xs font-black text-purple-700">Leve {config.get ?? 3}, Pague {config.buy ?? 2}</span>
                        <span className="text-[10px] text-slate-400 font-medium">Base: {formattedBase}</span>
                    </div>
                );
            case 'unit_incentive':
                return (
                    <div className="flex flex-col whitespace-nowrap">
                        <span className="text-xs font-black text-amber-700">+{config.free ?? 1} Grátis</span>
                        <span className="text-[10px] text-slate-400 font-medium">Base: {formattedBase}</span>
                    </div>
                );
            case 'first_purchase_discount':
                return (
                    <div className="flex flex-col whitespace-nowrap">
                        <span className="text-xs font-black text-emerald-600">{config.percent ?? config.discountPercent ?? 10}% OFF</span>
                        <span className="text-[10px] text-slate-400 font-medium">Base: {formattedBase}</span>
                    </div>
                );
            case 'genre_rule':
                return (
                    <div className="flex flex-col whitespace-nowrap">
                        <span className="text-xs font-black text-rose-600">{config.percent ?? config.discountPercent ?? 10}% OFF</span>
                        <span className="text-[10px] text-slate-400 font-medium">Base: {formattedBase}</span>
                    </div>
                );
            default:
                return (
                    <div className="flex flex-col whitespace-nowrap">
                        <span className="text-xs font-black text-slate-800">{formattedBase}</span>
                    </div>
                );
        }
    };

    const headerActions = (
        <button 
            onClick={() => openModal()}
            className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
            <i className="fas fa-plus text-xs"></i>
            <span>Nova Regra</span>
        </button>
    );

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Regras de Preços"
            headerSubtitle="Gerencie as regras dinâmicas do checkout e critérios de precificação."
            headerActions={headerActions}
        >
            <Head title="Gestão de Regras de Preço — Hitmaker" />

            <div className="max-w-7xl mx-auto space-y-6">
                {/* Rules Container */}
                <div className="bg-white rounded-[32px] shadow-sm border border-slate-100 overflow-hidden">
                    {/* Top Toolbar / Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm sm:text-base font-black text-slate-800 tracking-tight">Motor de Precificação</h3>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-600 border border-indigo-100">
                                    {rules.length} {rules.length === 1 ? 'regra' : 'regras'}
                                </span>
                            </div>
                            <p className="text-[11px] text-slate-400 font-medium mt-0.5">Regras dinâmicas e critérios de checkout ativos</p>
                        </div>

                        {/* View Switcher Toggle */}
                        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl shrink-0 self-start sm:self-auto">
                            <button
                                type="button"
                                onClick={() => setViewMode('cards')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    viewMode === 'cards'
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-500 hover:text-slate-800'
                                }`}
                                title="Visualização em Cartões"
                            >
                                <i className="fas fa-th-large text-xs"></i>
                                <span className="text-xs font-bold">Cartões</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    viewMode === 'table'
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-500 hover:text-slate-800'
                                }`}
                                title="Visualização em Tabela"
                            >
                                <i className="fas fa-table text-xs"></i>
                                <span className="text-xs font-bold">Tabela</span>
                            </button>
                        </div>
                    </div>

                    {rules.length === 0 ? (
                        <div className="px-6 py-20 text-center text-slate-400 font-medium italic">
                            Nenhuma regra cadastrada no momento.
                        </div>
                    ) : viewMode === 'cards' ? (
                        /* CARDS VIEW (Ideal for mobile & touch, guarantees all columns & actions are visible) */
                        <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                            {rules.map((rule) => (
                                <div 
                                    key={rule.id}
                                    className="bg-white rounded-3xl border border-slate-200/80 hover:border-indigo-200 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4 group relative"
                                >
                                    {/* Card Header: Name + Status */}
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="font-bold text-slate-800 text-sm leading-tight">{rule.name}</span>
                                                {rule.has_been_used && (
                                                    <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0" title="Esta regra foi utilizada em transações e seu histórico de auditoria está preservado.">
                                                        <i className="fas fa-shield-alt text-[9px]"></i> Auditada
                                                    </span>
                                                )}
                                                {rule.campaign_images?.some(i => i.is_selected) && (
                                                    <span className="px-2 py-0.5 bg-purple-50 border border-purple-200 text-purple-700 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0" title="Possui banner de campanha ativo no checkout">
                                                        <i className="fas fa-image text-[9px]"></i> Com Banner
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-[11px] text-slate-400 font-medium flex items-center gap-2 mt-1.5 flex-wrap">
                                                <span>ID: #{rule.id}</span>
                                                {rule.conditions?.target_context === 'audition' && <span className="text-indigo-500 font-bold">• Apenas Audições</span>}
                                                {rule.conditions?.target_context === 'sacola' && <span className="text-emerald-500 font-bold">• Apenas Sacola de Hits</span>}
                                            </div>
                                        </div>

                                        {/* Status Switch */}
                                        <div className="flex flex-col items-end shrink-0">
                                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 mb-1">
                                                {rule.is_active ? 'Ativa' : 'Inativa'}
                                            </span>
                                            <button 
                                                type="button"
                                                onClick={() => toggleStatus(rule.id)}
                                                className={`w-11 h-6 rounded-full p-0.5 transition-all relative cursor-pointer ${rule.is_active ? 'bg-emerald-500' : 'bg-slate-200'}`}
                                                title={rule.is_active ? 'Desativar regra' : 'Ativar regra'}
                                            >
                                                <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-all ${rule.is_active ? 'translate-x-5' : 'translate-x-0'}`}></div>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Tipo de Regra */}
                                    <div className="pt-0.5">
                                        {getRuleTypeBadge(rule.type)}
                                    </div>

                                    {/* Micro grid de detalhes */}
                                    <div className="grid grid-cols-2 gap-2.5 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-100 text-xs">
                                        <div className="space-y-0.5">
                                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Valor</span>
                                            <div>{formatRuleValue(rule)}</div>
                                        </div>
                                        <div className="space-y-0.5 text-right">
                                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Prioridade</span>
                                            <span className="inline-block font-black text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg text-xs">
                                                P: {rule.priority}
                                            </span>
                                        </div>
                                        <div className="col-span-2 pt-2 border-t border-slate-200/60 space-y-0.5">
                                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Vigência</span>
                                            {rule.start_at || rule.end_at ? (
                                                <div className="text-[11px] font-bold text-slate-600">
                                                    {rule.start_at ? new Date(rule.start_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '∞'} 
                                                    <i className="fas fa-arrow-right mx-1.5 text-[8px] opacity-30"></i>
                                                    {rule.end_at ? new Date(rule.end_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '∞'}
                                                </div>
                                            ) : (
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sempre Ativa</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Coluna / Barra de Ações */}
                                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Ações:</span>
                                        <div className="flex items-center gap-1.5">
                                            <button 
                                                title="Banners da Campanha"
                                                onClick={() => openCampaignModal(rule)}
                                                className={`px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer text-xs font-bold ${
                                                    rule.campaign_images?.some(i => i.is_selected) 
                                                        ? 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200/80 shadow-xs' 
                                                        : 'bg-slate-100 hover:bg-purple-50 text-slate-600 hover:text-purple-700'
                                                }`}
                                            >
                                                <i className="fas fa-images text-xs"></i>
                                                <span className="text-[11px]">Banners</span>
                                                {rule.campaign_images?.some(i => i.is_selected) && (
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                                )}
                                            </button>
                                            <button 
                                                title="Duplicar Regra"
                                                onClick={() => handleDuplicate(rule)}
                                                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 transition-all flex items-center gap-1.5 cursor-pointer text-xs font-bold"
                                            >
                                                <i className="fas fa-copy text-xs"></i>
                                                <span className="text-[11px]">Duplicar</span>
                                            </button>
                                            <button 
                                                title="Editar Regra"
                                                onClick={() => openModal(rule)}
                                                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 transition-all flex items-center gap-1.5 cursor-pointer text-xs font-bold"
                                            >
                                                <i className="fas fa-edit text-xs"></i>
                                                <span className="text-[11px]">Editar</span>
                                            </button>
                                            <button 
                                                title="Excluir Regra"
                                                onClick={() => handleDelete(rule.id)}
                                                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-all flex items-center justify-center cursor-pointer text-xs"
                                            >
                                                <i className="fas fa-trash text-xs"></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        /* TABLE VIEW (with horizontal scroll and min-width so columns & actions are NEVER cropped) */
                        <div className="relative">
                            {/* Mobile swipe hint banner */}
                            <div className="md:hidden px-4 py-2 bg-indigo-50/70 border-b border-indigo-100 text-[11px] font-bold text-indigo-700 flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                    <i className="fas fa-arrows-left-right text-xs"></i>
                                    Deslize para o lado para ver todas as colunas e ações
                                </span>
                                <i className="fas fa-chevron-right text-[10px] animate-pulse"></i>
                            </div>

                            <div className="overflow-x-auto w-full custom-scrollbar">
                                <table className="w-full min-w-[850px] text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50 border-b border-slate-100">
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Regra</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Tipo</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Valor</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Prioridade</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Vigência</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</th>
                                            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {rules.map((rule) => (
                                            <tr key={rule.id} className="hover:bg-slate-50/50 transition-colors group">
                                                <td className="px-6 py-5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-slate-700">{rule.name}</span>
                                                        {rule.has_been_used && (
                                                            <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0" title="Esta regra foi utilizada em transações e seu histórico de auditoria está preservado.">
                                                                <i className="fas fa-shield-alt text-[9px]"></i> Auditada
                                                            </span>
                                                        )}
                                                        {rule.campaign_images?.some(i => i.is_selected) && (
                                                            <span className="px-2 py-0.5 bg-purple-50 border border-purple-200 text-purple-700 rounded-md text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0" title="Possui banner de campanha ativo no checkout">
                                                                <i className="fas fa-image text-[9px]"></i> Com Banner
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 font-medium flex items-center gap-2 mt-0.5">
                                                        <span>ID: #{rule.id}</span>
                                                        {rule.conditions?.target_context === 'audition' && <span className="text-indigo-500 font-bold">• Apenas Audições</span>}
                                                        {rule.conditions?.target_context === 'sacola' && <span className="text-emerald-500 font-bold">• Apenas Sacola de Hits</span>}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    {getRuleTypeBadge(rule.type)}
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    {formatRuleValue(rule)}
                                                </td>
                                                <td className="px-6 py-5 text-center">
                                                    <span className="font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg">{rule.priority}</span>
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    {rule.start_at || rule.end_at ? (
                                                        <div className="text-[11px] font-bold text-slate-500">
                                                            {rule.start_at ? new Date(rule.start_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '∞'} 
                                                            <i className="fas fa-arrow-right mx-2 text-[8px] opacity-30"></i>
                                                            {rule.end_at ? new Date(rule.end_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '∞'}
                                                        </div>
                                                    ) : (
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Sempre Ativa</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-5 text-center">
                                                    <button 
                                                        onClick={() => toggleStatus(rule.id)}
                                                        className={`w-12 h-6 rounded-full p-1 transition-all relative cursor-pointer ${rule.is_active ? 'bg-emerald-500' : 'bg-slate-200'}`}
                                                        title={rule.is_active ? 'Desativar regra' : 'Ativar regra'}
                                                    >
                                                        <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-all ${rule.is_active ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                                    </button>
                                                </td>
                                                <td className="px-6 py-5 text-right whitespace-nowrap">
                                                    <div className="flex justify-end gap-2">
                                                        <button 
                                                            title="Banners da Campanha"
                                                            onClick={() => openCampaignModal(rule)}
                                                            className={`w-10 h-10 rounded-xl transition-all flex items-center justify-center cursor-pointer relative ${
                                                                rule.campaign_images?.some(i => i.is_selected) 
                                                                    ? 'bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-600 hover:text-white' 
                                                                    : 'bg-slate-100 text-slate-600 hover:bg-purple-600 hover:text-white'
                                                            }`}
                                                        >
                                                            <i className="fas fa-images text-sm"></i>
                                                            {rule.campaign_images?.some(i => i.is_selected) && (
                                                                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 border border-white"></span>
                                                            )}
                                                        </button>
                                                        <button 
                                                            title="Duplicar Regra"
                                                            onClick={() => handleDuplicate(rule)}
                                                            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 hover:bg-emerald-600 hover:text-white transition-all flex items-center justify-center cursor-pointer"
                                                        >
                                                            <i className="fas fa-copy text-sm"></i>
                                                        </button>
                                                        <button 
                                                            title="Editar Regra"
                                                            onClick={() => openModal(rule)}
                                                            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center cursor-pointer"
                                                        >
                                                            <i className="fas fa-edit text-sm"></i>
                                                        </button>
                                                        <button 
                                                            title="Excluir Regra"
                                                            onClick={() => handleDelete(rule.id)}
                                                            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center cursor-pointer"
                                                        >
                                                            <i className="fas fa-trash text-sm"></i>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal de Cadastro/Edição */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setIsModalOpen(false)}></div>
                    <div className="relative bg-white w-full max-w-2xl rounded-[32px] shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
                        <ModalHeader
                            title={editingRule ? 'Editar Regra de Preços' : 'Nova Regra de Preços'}
                            subtitle={editingRule ? 'Atualize as condições, vigência e critérios desta regra de precificação.' : 'Defina taxas, percentuais e critérios de precificação dinâmica do checkout.'}
                            icon="fas fa-tags"
                            iconBgColor="bg-indigo-50"
                            iconTextColor="text-indigo-600"
                            iconBorderColor="border-indigo-100/60"
                            onClose={() => setIsModalOpen(false)}
                            roundedTop="rounded-t-[32px]"
                        />

                        <form id="pricing-form" onSubmit={handleSubmit} className="p-5 sm:p-8 overflow-y-auto custom-scrollbar space-y-6 sm:space-y-8 flex-1">
                            {editingRule?.has_been_used && (
                                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-amber-800 text-xs font-semibold">
                                    <i className="fas fa-shield-alt text-amber-500 text-base mt-0.5 shrink-0"></i>
                                    <div className="flex-1 space-y-1">
                                        <p className="font-bold">🔒 Regra com Histórico de Vendas Auditado</p>
                                        <p className="text-amber-700">Esta regra já foi utilizada em pagamentos realizados e seu histórico contratual está preservado. Para alterar parâmetros sem afetar o histórico auditável, recomendamos criar uma cópia utilizando a opção <strong>Duplicar</strong>.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsModalOpen(false);
                                            handleDuplicate(editingRule);
                                        }}
                                        className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-[11px] uppercase tracking-wider shrink-0 transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                                    >
                                        <i className="fas fa-copy text-xs"></i> Duplicar
                                    </button>
                                </div>
                            )}

                            {/* Campos Básicos */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                                <div className="sm:col-span-2 space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Nome da Regra</label>
                                    <input 
                                        type="text" 
                                        value={data.name}
                                        onChange={e => setData('name', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-400 transition-all"
                                        placeholder="Ex: Promoção de Verão"
                                    />
                                    {errors.name && <p className="text-xs text-rose-500 font-bold px-1">{errors.name}</p>}
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Tipo de Regra</label>
                                    <select 
                                        value={data.type}
                                        onChange={e => handleTypeChange(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-400 transition-all appearance-none cursor-pointer"
                                    >
                                        <option value="progressive">Progressivo (Padrão)</option>
                                        <option value="bundle">Pacote (Leve X, Pague Y)</option>
                                        <option value="unit_incentive">Incentivo Unitário</option>
                                        <option value="first_purchase_discount">Desconto 1ª Compra</option>
                                        <option value="genre_rule">Desconto por Gênero</option>
                                    </select>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Prioridade (Maior vence)</label>
                                    <input 
                                        type="number" 
                                        value={data.priority}
                                        onChange={e => setData('priority', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-400 transition-all"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Data e Hora Início</label>
                                    <input 
                                        type="datetime-local" 
                                        value={data.start_at}
                                        onChange={e => setData('start_at', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-400 transition-all cursor-pointer"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Data e Hora Fim</label>
                                    <input 
                                        type="datetime-local" 
                                        value={data.end_at}
                                        onChange={e => setData('end_at', e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-400 transition-all cursor-pointer"
                                    />
                                </div>
                            </div>

                            {/* Condições Dinâmicas */}
                            <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-600 px-1 flex items-center gap-2">
                                    <i className="fas fa-filter"></i> Gatilhos e Condições
                                </h4>
                                <div className="bg-slate-50 rounded-2xl sm:rounded-3xl p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 border border-slate-100">
                                    <div className="space-y-2 sm:col-span-2">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Aplicação da Regra (Destino)</label>
                                        <select 
                                            value={data.conditions.target_context || 'all'}
                                            onChange={e => setData('conditions', { ...data.conditions, target_context: e.target.value })}
                                            className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none cursor-pointer"
                                        >
                                            <option value="all">🌐 Ambas (Sacola de Hits e Checkout de Audições)</option>
                                            <option value="sacola">🛍️ Apenas Sacola de Hits</option>
                                            <option value="audition">🎧 Apenas Checkout de Audições</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Mínimo de Itens</label>
                                        <input 
                                            type="number" 
                                            value={data.conditions.minItems || ''}
                                            onChange={e => setData('conditions', { ...data.conditions, minItems: parseInt(e.target.value) || null })}
                                            className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none"
                                            placeholder="Nenhum"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Máximo de Itens</label>
                                        <input 
                                            type="number" 
                                            value={data.conditions.maxItems || ''}
                                            onChange={e => setData('conditions', { ...data.conditions, maxItems: parseInt(e.target.value) || null })}
                                            className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none"
                                            placeholder="Ilimitado"
                                        />
                                    </div>
                                    <div className="space-y-2 relative" ref={genreDropdownRef}>
                                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Gênero(s) Específico(s)</label>
                                        
                                        <button
                                            type="button"
                                            onClick={() => setIsGenreDropdownOpen(!isGenreDropdownOpen)}
                                            className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none flex items-center justify-between gap-2 min-h-[44px] cursor-pointer"
                                        >
                                            <div className="flex items-center gap-1 flex-wrap overflow-hidden max-w-[88%]">
                                                {(!Array.isArray(data.conditions.genre) || data.conditions.genre.length === 0) ? (
                                                    <span className="text-slate-400 font-medium">Todos os Gêneros</span>
                                                ) : (
                                                    data.conditions.genre.map((g, idx) => (
                                                        <span key={idx} className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg text-xs font-bold flex items-center gap-1">
                                                            {g}
                                                            <i
                                                                className="fas fa-times text-[10px] text-indigo-400 hover:text-indigo-900 cursor-pointer ml-0.5"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    const updated = data.conditions.genre.filter(item => item !== g);
                                                                    setData('conditions', { ...data.conditions, genre: updated });
                                                                }}
                                                            />
                                                        </span>
                                                    ))
                                                )}
                                            </div>
                                            <i className={`fas fa-chevron-down text-slate-400 text-xs transition-transform duration-200 ${isGenreDropdownOpen ? 'rotate-180' : ''}`} />
                                        </button>

                                        {isGenreDropdownOpen && (
                                            <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 z-[100] p-3 space-y-2 animate-in fade-in zoom-in-95 duration-150 max-h-64 flex flex-col min-w-[240px]">
                                                <div className="flex items-center justify-between pb-2 border-b border-slate-100 px-1">
                                                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Selecione os Gêneros</span>
                                                    {Array.isArray(data.conditions.genre) && data.conditions.genre.length > 0 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setData('conditions', { ...data.conditions, genre: [] })}
                                                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                                                        >
                                                            Limpar
                                                        </button>
                                                    )}
                                                </div>

                                                <div className="relative">
                                                    <input
                                                        type="text"
                                                        placeholder="Buscar gênero..."
                                                        value={genreSearch}
                                                        onChange={(e) => setGenreSearch(e.target.value)}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
                                                    />
                                                </div>

                                                <div className="overflow-y-auto custom-scrollbar space-y-1 pr-1 flex-1">
                                                    {allGenres
                                                        .filter(g => g.toLowerCase().includes(genreSearch.toLowerCase()))
                                                        .slice(0, 100)
                                                        .map((g) => {
                                                            const selectedList = Array.isArray(data.conditions.genre) ? data.conditions.genre : [];
                                                            const isSelected = selectedList.includes(g);
                                                            return (
                                                                <label
                                                                    key={g}
                                                                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${isSelected ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50 text-slate-700'}`}
                                                                >
                                                                    <div className="flex items-center gap-2.5">
                                                                        <input
                                                                            type="checkbox"
                                                                            checked={isSelected}
                                                                            onChange={() => {
                                                                                const current = Array.isArray(data.conditions.genre) ? data.conditions.genre : [];
                                                                                const exists = current.includes(g);
                                                                                const updated = exists ? current.filter(item => item !== g) : [...current, g];
                                                                                setData('conditions', { ...data.conditions, genre: updated });
                                                                            }}
                                                                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                                                                        />
                                                                        <span>{g}</span>
                                                                    </div>
                                                                </label>
                                                            );
                                                        })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3 pt-6">
                                        <button 
                                            type="button"
                                            onClick={() => setData('conditions', { ...data.conditions, firstPurchase: !data.conditions.firstPurchase })}
                                            className={`w-10 h-5 rounded-full relative transition-all ${data.conditions.firstPurchase ? 'bg-indigo-600' : 'bg-slate-300'}`}
                                        >
                                            <div className={`w-3 h-3 bg-white rounded-full absolute top-1 transition-all ${data.conditions.firstPurchase ? 'left-6' : 'left-1'}`}></div>
                                        </button>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Apenas 1ª Compra</span>
                                    </div>
                                </div>
                            </div>

                            {/* Configurações de Preço */}
                            <div className="space-y-4 pb-8">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-600 px-1 flex items-center gap-2">
                                    <i className="fas fa-coins"></i> Configuração de Valores
                                </h4>
                                <div className="bg-emerald-50/30 rounded-3xl p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 border border-emerald-100/50">
                                    <div className="space-y-2">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Preço Base (R$)</label>
                                        <div className="relative">
                                            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">R$</span>
                                            <input 
                                                type="text" 
                                                value={new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(data.config.basePrice / 100)}
                                                onChange={e => {
                                                    const val = e.target.value.replace(/\D/g, '');
                                                    setData('config', { ...data.config, basePrice: parseInt(val) || 0 });
                                                }}
                                                className="w-full bg-white border border-slate-100 rounded-xl pl-12 pr-4 py-3 text-xs font-bold text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                                                placeholder="0,00"
                                            />
                                        </div>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase">Valor Real: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(data.config.basePrice / 100)}</p>
                                    </div>

                                    {data.type === 'progressive' && (
                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Passo de Desconto (%)</label>
                                            <input 
                                                type="number" 
                                                value={data.config.discountStep}
                                                onChange={e => setData('config', { ...data.config, discountStep: parseInt(e.target.value) })}
                                                className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none"
                                            />
                                        </div>
                                    )}

                                    {data.type === 'bundle' && (
                                        <>
                                            <div className="space-y-2">
                                                <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Leve (Qtd Total no Pacote)</label>
                                                <input 
                                                    type="number" 
                                                    min="1"
                                                    value={data.config?.get ?? 3}
                                                    onChange={e => setData('config', { ...data.config, get: Math.max(1, parseInt(e.target.value) || 1) })}
                                                    className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none"
                                                    placeholder="Ex: 3"
                                                />
                                                <p className="text-[9px] font-semibold text-slate-400">Ex: 3 músicas totais na promoção</p>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Pague Por (Qtd Cobrada)</label>
                                                <input 
                                                    type="number" 
                                                    min="1"
                                                    value={data.config?.buy ?? 2}
                                                    onChange={e => setData('config', { ...data.config, buy: Math.max(1, parseInt(e.target.value) || 1) })}
                                                    className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none"
                                                    placeholder="Ex: 2"
                                                />
                                                <p className="text-[9px] font-semibold text-slate-400">Ex: 2 músicas efetivamente cobradas</p>
                                            </div>
                                        </>
                                    )}

                                    {data.type === 'unit_incentive' && (
                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Unidades Gratuitas</label>
                                            <input 
                                                type="number" 
                                                value={data.config.free}
                                                onChange={e => setData('config', { ...data.config, free: parseInt(e.target.value) })}
                                                className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none"
                                            />
                                        </div>
                                    )}

                                    {(data.type === 'first_purchase_discount' || data.type === 'genre_rule') && (
                                        <div className="space-y-2">
                                            <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Desconto Percentual (%)</label>
                                            <input 
                                                type="number" 
                                                value={data.config.percent}
                                                onChange={e => setData('config', { ...data.config, percent: parseInt(e.target.value) })}
                                                className="w-full bg-white border border-slate-100 rounded-xl px-4 py-3 text-xs font-bold text-slate-600 focus:outline-none"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </form>

                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0 rounded-b-[32px]">
                            <button 
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-slate-600 hover:bg-slate-200/60 transition-all cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button 
                                disabled={processing}
                                type="submit"
                                form="pricing-form"
                                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                            >
                                {processing ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin text-xs"></i>
                                        <span>Salvando...</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-save text-xs"></i>
                                        <span>{editingRule ? 'Atualizar Regra' : 'Salvar Regra'}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Gerenciamento de Banners da Campanha */}
            {isCampaignModalOpen && campaignModalRule && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setIsCampaignModalOpen(false)}></div>
                    <div className="relative bg-white w-full max-w-4xl rounded-[32px] shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
                        <ModalHeader
                            title={`Banners da Campanha — ${campaignModalRule.name}`}
                            subtitle="Gerencie o histórico de artes (Desktop e Mobile) desta regra e escolha qual será exibida no checkout."
                            icon="fas fa-images"
                            iconBgColor="bg-purple-50"
                            iconTextColor="text-purple-600"
                            iconBorderColor="border-purple-100/60"
                            onClose={() => setIsCampaignModalOpen(false)}
                            roundedTop="rounded-t-[32px]"
                        />

                        <div className="p-5 sm:p-8 overflow-y-auto custom-scrollbar space-y-8 flex-1">
                            {/* Bloco 1: Upload de Novo Par de Banners */}
                            <div className="bg-slate-50/80 rounded-3xl p-5 sm:p-6 border border-slate-200/80 space-y-5">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
                                            <i className="fas fa-cloud-upload-alt text-indigo-600"></i>
                                            Adicionar Nova Arte de Campanha
                                        </h4>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            Envie uma versão para Desktop e uma para Mobile para compor o histórico desta regra.
                                        </p>
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                                        ID #{campaignModalRule.id}
                                    </span>
                                </div>

                                <form onSubmit={handleUploadCampaignImage} className="space-y-5">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                                        {/* Dropzone Desktop */}
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1 flex items-center justify-between">
                                                <span>Banner Desktop <strong className="text-rose-500">*</strong></span>
                                                <span className="text-slate-400 font-normal">Horizontal (1200x600)</span>
                                            </label>
                                            <div className="relative border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-white rounded-2xl p-4 transition-all flex flex-col items-center justify-center min-h-[160px] text-center overflow-hidden group">
                                                {desktopPreview ? (
                                                    <div className="relative w-full h-36 rounded-xl overflow-hidden group/preview">
                                                        <img src={desktopPreview} alt="Desktop Preview" className="w-full h-full object-cover" />
                                                        <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover/preview:opacity-100 transition-all flex items-center justify-center gap-2">
                                                            <label className="px-3 py-1.5 rounded-xl bg-white text-slate-800 text-[11px] font-bold cursor-pointer hover:bg-slate-100 shadow-sm">
                                                                Trocar
                                                                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleDesktopFileChange} className="hidden" />
                                                            </label>
                                                            <button 
                                                                type="button" 
                                                                onClick={() => { setDesktopFile(null); setDesktopPreview(null); }}
                                                                className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-[11px] font-bold hover:bg-rose-600 shadow-sm cursor-pointer"
                                                            >
                                                                Remover
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-4">
                                                        <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                                            <i className="fas fa-desktop text-lg"></i>
                                                        </div>
                                                        <span className="text-xs font-bold text-slate-700">Clique para selecionar</span>
                                                        <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG ou WEBP (até 5MB)</span>
                                                        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleDesktopFileChange} className="hidden" />
                                                    </label>
                                                )}
                                            </div>
                                        </div>

                                        {/* Dropzone Mobile */}
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 px-1 flex items-center justify-between">
                                                <span>Banner Mobile <strong className="text-rose-500">*</strong></span>
                                                <span className="text-slate-400 font-normal">Vertical (600x800)</span>
                                            </label>
                                            <div className="relative border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-white rounded-2xl p-4 transition-all flex flex-col items-center justify-center min-h-[160px] text-center overflow-hidden group">
                                                {mobilePreview ? (
                                                    <div className="relative w-full h-36 rounded-xl overflow-hidden group/preview">
                                                        <img src={mobilePreview} alt="Mobile Preview" className="w-full h-full object-cover" />
                                                        <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover/preview:opacity-100 transition-all flex items-center justify-center gap-2">
                                                            <label className="px-3 py-1.5 rounded-xl bg-white text-slate-800 text-[11px] font-bold cursor-pointer hover:bg-slate-100 shadow-sm">
                                                                Trocar
                                                                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleMobileFileChange} className="hidden" />
                                                            </label>
                                                            <button 
                                                                type="button" 
                                                                onClick={() => { setMobileFile(null); setMobilePreview(null); }}
                                                                className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-[11px] font-bold hover:bg-rose-600 shadow-sm cursor-pointer"
                                                            >
                                                                Remover
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer p-4">
                                                        <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                                                            <i className="fas fa-mobile-alt text-lg"></i>
                                                        </div>
                                                        <span className="text-xs font-bold text-slate-700">Clique para selecionar</span>
                                                        <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG ou WEBP (até 5MB)</span>
                                                        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleMobileFileChange} className="hidden" />
                                                    </label>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Nome descritivo e Checkbox */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                                        <div>
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1 block mb-1.5">Identificador / Título da Arte (Opcional)</label>
                                            <input 
                                                type="text" 
                                                value={campaignName}
                                                onChange={e => setCampaignName(e.target.value)}
                                                placeholder="Ex: Campanha Especial de Verão 2026"
                                                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                            />
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-4 pt-4 sm:pt-4">
                                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                                <input 
                                                    type="checkbox"
                                                    checked={setAsActive}
                                                    onChange={e => setSetAsActive(e.target.checked)}
                                                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                                                />
                                                <span className="text-xs font-bold text-slate-700">Tornar banner ativo agora</span>
                                            </label>

                                            <button 
                                                type="submit"
                                                disabled={isUploadingBanner || !desktopFile || !mobileFile}
                                                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-600/20 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-40 cursor-pointer"
                                            >
                                                {isUploadingBanner ? (
                                                    <>
                                                        <i className="fas fa-spinner fa-spin text-xs"></i>
                                                        <span>Enviando...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className="fas fa-upload text-xs"></i>
                                                        <span>Salvar Banner</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </div>

                            {/* Bloco 2: Histórico de Banners */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                                    <div className="flex items-center gap-2">
                                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">
                                            Histórico de Banners Vinculados
                                        </h4>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-600">
                                            {campaignModalRule.campaign_images?.length || 0}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 font-medium">
                                        Escolha uma arte dentre o histórico para ser a vigente no checkout
                                    </p>
                                </div>

                                {(!campaignModalRule.campaign_images || campaignModalRule.campaign_images.length === 0) ? (
                                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                                        <div className="w-12 h-12 rounded-2xl bg-white text-slate-400 flex items-center justify-center mx-auto shadow-xs border border-slate-100">
                                            <i className="fas fa-images text-xl"></i>
                                        </div>
                                        <p className="text-xs font-bold text-slate-600">Nenhum banner cadastrado para esta regra.</p>
                                        <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                                            Quando não houver artes personalizadas no histórico, o checkout utiliza o banner padrão de desconto progressivo.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {campaignModalRule.campaign_images.map((img) => (
                                            <div 
                                                key={img.id}
                                                className={`rounded-3xl p-4 transition-all border relative flex flex-col justify-between gap-3 ${
                                                    img.is_selected
                                                        ? 'bg-emerald-50/40 border-emerald-300 ring-2 ring-emerald-500/20 shadow-md'
                                                        : 'bg-white border-slate-200/80 hover:border-slate-300 shadow-xs'
                                                }`}
                                            >
                                                {/* Header do card do histórico */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0 flex-1">
                                                        <span className="text-xs font-black text-slate-800 truncate block">
                                                            {img.name || `Arte #${img.id}`}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                                                            Cadastrado em {new Date(img.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                                                        </span>
                                                    </div>

                                                    {img.is_selected ? (
                                                        <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm shrink-0">
                                                            <i className="fas fa-check-circle text-[9px]"></i> Em Uso
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSelectCampaignImage(campaignModalRule.id, img.id)}
                                                            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 text-[10px] font-bold uppercase tracking-wider transition-all border border-slate-200/60 cursor-pointer shrink-0"
                                                        >
                                                            Selecionar
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Miniaturas Desktop e Mobile */}
                                                <div className="grid grid-cols-2 gap-2.5 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                                                    <div className="space-y-1">
                                                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Desktop</span>
                                                        <div className="h-20 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/60 relative group/thumb">
                                                            <img src={img.desktop_url} alt="Desktop" className="w-full h-full object-cover" />
                                                            <a href={img.desktop_url} target="_blank" rel="noreferrer" className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white text-xs">
                                                                <i className="fas fa-external-link-alt"></i>
                                                            </a>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-1">
                                                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">Mobile</span>
                                                        <div className="h-20 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/60 relative group/thumb">
                                                            <img src={img.mobile_url} alt="Mobile" className="w-full h-full object-cover" />
                                                            <a href={img.mobile_url} target="_blank" rel="noreferrer" className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center text-white text-xs">
                                                                <i className="fas fa-external-link-alt"></i>
                                                            </a>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Footer com Ações */}
                                                <div className="flex items-center justify-between pt-1 text-xs">
                                                    <span className="text-[10px] text-slate-400 font-medium">
                                                        {img.is_selected ? 'Exibido no Checkout vigente' : 'Disponível no histórico'}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteCampaignImage(campaignModalRule.id, img.id)}
                                                        className="text-slate-400 hover:text-rose-600 transition-colors p-1.5 rounded-lg hover:bg-rose-50 cursor-pointer"
                                                        title="Excluir arte do histórico"
                                                    >
                                                        <i className="fas fa-trash text-xs"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end shrink-0 rounded-b-[32px]">
                            <button
                                type="button"
                                onClick={() => setIsCampaignModalOpen(false)}
                                className="px-6 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style dangerouslySetInnerHTML={{ __html: `
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}} />
        </AuthenticatedLayout>
    );
}

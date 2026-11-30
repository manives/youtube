import React, { useState, useEffect } from 'react';
import { Head, router, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import axios from 'axios';
import Swal from 'sweetalert2';

export default function Index({ user, landpage: initialLandpage, stats }) {
    const { auth } = usePage().props;
    const [landpage, setLandpage] = useState(initialLandpage || {});
    const [isSlugLocked, setIsSlugLocked] = useState(!!initialLandpage?.slug_customized);

    useEffect(() => {
        if (initialLandpage?.slug_customized) {
            setIsSlugLocked(true);
        }
    }, [initialLandpage?.slug_customized]);

    const [activeTab, setActiveTab] = useState('identidade');
    const [isSaving, setIsSaving] = useState(false);
    const [isGeneratingBio, setIsGeneratingBio] = useState(false);

    // Estados para validação do slug do perfil
    const [isSlugAvailable, setIsSlugAvailable] = useState(null);
    const [isCheckingSlug, setIsCheckingSlug] = useState(false);
    const [slugSuggestions, setSlugSuggestions] = useState([]);
    const [slugError, setSlugError] = useState(null);
    // Estados para geração de sugestões via IA
    const [slugAiLoading, setSlugAiLoading] = useState(false);
    const [slugAiGenerated, setSlugAiGenerated] = useState((initialLandpage?.slug_ai_generations_count ?? 0) > 0);
    const [slugAiGenerationCount, setSlugAiGenerationCount] = useState(initialLandpage?.slug_ai_generations_count ?? 0);
    const [showBioModal, setShowBioModal] = useState(false);

    useEffect(() => {
        // Se slug já foi fixado, não verificar disponibilidade
        if (isSlugLocked) {
            setIsCheckingSlug(false);
            setIsSlugAvailable(null);
            return;
        }

        if (!landpage || !landpage.slug) {
            setIsCheckingSlug(false);
            setIsSlugAvailable(null);
            setSlugSuggestions([]);
            setSlugError(null);
            return;
        }

        // Se for o slug original do banco, considera disponível
        if (initialLandpage && initialLandpage.slug === landpage.slug) {
            setIsSlugAvailable(true);
            setSlugError(null);
            setSlugSuggestions([]);
            return;
        }

        setIsCheckingSlug(true);
        setIsSlugAvailable(null);
        setSlugSuggestions([]);
        setSlugError(null);

        const timer = setTimeout(async () => {
            try {
                const response = await axios.post(route('landpage.check-slug'), { slug: landpage.slug });
                if (response.data.available) {
                    setIsSlugAvailable(true);
                    setSlugError(null);
                    setSlugSuggestions([]);
                } else {
                    setIsSlugAvailable(false);
                    setSlugError(response.data.message || 'Este slug de perfil já está em uso.');
                    setSlugSuggestions(response.data.suggestions || []);
                }
            } catch (err) {
                console.error('Erro ao verificar disponibilidade do slug:', err);
                setSlugError('Erro ao validar o slug no sistema.');
            } finally {
                setIsCheckingSlug(false);
            }
        }, 2000); // 2 segundos de debounce

        return () => clearTimeout(timer);
    }, [landpage?.slug, isSlugLocked]);

    const handleGenerateAiSuggestions = async () => {
        if (slugAiLoading) return;
        const isFirst = !slugAiGenerated;
        const userCredits = user?.credits ?? 0;

        if (!isFirst) {
            if (userCredits < 1) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Saldo insuficiente',
                    text: 'Você precisa de pelo menos 1 crédito para gerar novas sugestões.',
                    confirmButtonText: 'Recarregar créditos',
                    showCancelButton: true,
                    cancelButtonText: 'Cancelar',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-[30px]' },
                }).then((r) => { if (r.isConfirmed) window.dispatchEvent(new CustomEvent('openCreditModal')); });
                return;
            }
            const confirm = await Swal.fire({
                icon: 'info',
                title: 'Gerar novas sugestões',
                html: `Esta operação irá consumir <strong>1 crédito</strong> do seu saldo atual de <strong>${userCredits}</strong>.<br/><br/>Deseja continuar?`,
                showCancelButton: true,
                confirmButtonText: 'Sim, gerar',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-[30px]' },
            });
            if (!confirm.isConfirmed) return;
        }

        setSlugAiLoading(true);
        try {
            const response = await axios.post(route('landpage.auto.slug-suggestions'), {
                requested_slug: landpage.slug || '',
                is_first: isFirst,
            });
            const data = response.data;
            if (data.success && data.suggestions?.length > 0) {
                setSlugSuggestions(data.suggestions);
                setIsSlugAvailable(false);
                setSlugAiGenerated(data.generation_number > 0);
                setSlugAiGenerationCount(data.generation_number);
                if (!isFirst && data.credits_remaining !== undefined) {
                    window.dispatchEvent(new CustomEvent('updateBalance', { detail: { credits: data.credits_remaining } }));
                }
            } else {
                Swal.fire({ icon: 'error', title: data.message || 'Não foi possível gerar sugestões.' });
            }
        } catch (err) {
            const msg = err.response?.data?.message || 'Erro ao gerar sugestões. Tente novamente.';
            if (err.response?.status === 402) {
                Swal.fire({
                    title: 'Créditos Insuficientes',
                    text: msg,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Comprar Créditos',
                    cancelButtonText: 'Depois',
                    confirmButtonColor: '#4f46e5',
                }).then((r) => { if (r.isConfirmed) window.dispatchEvent(new CustomEvent('openCreditModal')); });
            } else {
                Swal.fire({ icon: 'error', title: 'Erro', text: msg });
            }
        } finally {
            setSlugAiLoading(false);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            // Se o slug já está bloqueado, nunca enviar o slug no payload
            const payload = { ...landpage };
            if (isSlugLocked) {
                delete payload.slug;
            }

            const response = await axios.post(route('landpage.update'), payload);
            if (response.data.success) {
                // Remove local preferences so the author can see their newly saved theme on the public page
                if (typeof window !== 'undefined') {
                    localStorage.removeItem('theme_global');
                    localStorage.removeItem(`theme_${landpage.slug}`);
                }

                // Atualiza o estado local para refletir slug_customized=true imediatamente
                if (response.data.landpage) {
                    setLandpage(prev => ({
                        ...prev,
                        ...response.data.landpage,
                    }));
                    if (response.data.landpage.slug_customized) {
                        setIsSlugLocked(true);
                    }
                }

                Swal.fire({
                    icon: 'success',
                    title: 'Salvo com Sucesso!',
                    text: 'As configurações da sua Vitrine Virtual foram atualizadas.',
                    timer: 2000,
                    showConfirmButton: false
                });
            }
        } catch (err) {
            const msg = err.response?.data?.message;
            if (msg) {
                Swal.fire('Erro', msg, 'error');
            } else {
                Swal.fire('Erro', 'Ocorreu um problema ao salvar as configurações.', 'error');
            }
        } finally {
            setIsSaving(false);
        }
    };

    const handleGenerateBio = async () => {
        setIsGeneratingBio(true);
        try {
            const response = await axios.post(route('landpage.auto.bio'), {
                tone: landpage.emotive_tone || 'Inspirador',
                style: landpage.emotional_parameters?.estilo || 'Poético',
                genres: landpage.genres && landpage.genres.length > 0 ? landpage.genres : ['MPB', 'Pop']
            });

            if (response.data.success) {
                setLandpage({ 
                    ...landpage, 
                    bio: response.data.bio,
                    bio_options: response.data.bio_options 
                });
                
                // Atualizar saldo visualmente se retornado
                if (response.data.credits_remaining !== undefined) {
                    // Atualizar o estado local ou disparar evento se necessário
                    window.dispatchEvent(new CustomEvent('updateBalance', { detail: { credits: response.data.credits_remaining } }));
                }

                Swal.fire({
                    icon: 'success',
                    title: 'Gerado!',
                    text: response.data.message || 'Sua biografia foi atualizada com sucesso.',
                    timer: 2000,
                    showConfirmButton: false
                });
            }
        } catch (err) {
            console.error('[Landpage] Error generating bio:', err);
            
            if (err.response?.status === 402) {
                // Saldo insuficiente
                Swal.fire({
                    title: 'Créditos Insuficientes',
                    text: err.response.data.message || 'Você precisa de créditos para gerar uma biografia artística.',
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Comprar Créditos',
                    cancelButtonText: 'Depois',
                    confirmButtonColor: '#4f46e5',
                }).then((result) => {
                    if (result.isConfirmed) {
                        window.dispatchEvent(new CustomEvent('openCreditModal'));
                    }
                });
            } else {
                const errorMsg = err.response?.data?.message || 'O sistema não conseguiu gerar sua bio no momento. Tente novamente em alguns instantes.';
                Swal.fire({
                    icon: 'error',
                    title: 'Erro na Geração',
                    text: errorMsg
                });
            }
        } finally {
            setIsGeneratingBio(false);
        }
    };

    const updateConfig = (section, key, value) => {
        setLandpage({
            ...landpage,
            [section]: {
                ...landpage[section],
                [key]: value
            }
        });
    };

    // Estilos completos de cada tema (idênticos ao Show.jsx)
    const themeStyles = {
        'royal-standard': {
            wrapperBg: '#0B1220',
            wrapperText: '#E5E7EB',
            cardBg: 'rgba(59, 130, 246, 0.08)',
            cardBorder: 'rgba(59, 130, 246, 0.25)',
            accentText: '#60A5FA',
            buttonBg: '#3B82F6',
            buttonText: '#FFFFFF',
            trackBg: '#0A1A3A',
            trackActiveBg: '#1D4ED8',
            trackActiveBorder: '#3B82F6',
            trackActiveText: '#FFFFFF',
        },
        'luz-serena': {
            wrapperBg: '#fffffd',
            wrapperText: '#374151',
            cardBg: '#ffffffb4',
            cardBorder: 'rgba(253, 230, 138, 0.35)',
            accentText: '#F59E0B',
            buttonBg: '#FBBF24',
            buttonText: '#000000',
            trackBg: '#FEF3C7',
            trackActiveBg: '#ffeab2',
            trackActiveBorder: '#F59E0B',
            trackActiveText: '#000000',
        },
        'energia-indigo': {
            wrapperBg: '#0F172A',
            wrapperText: '#E0E7FF',
            cardBg: 'rgba(99, 102, 241, 0.08)',
            cardBorder: 'rgba(99, 102, 241, 0.3)',
            accentText: '#818CF8',
            buttonBg: '#6366F1',
            buttonText: '#FFFFFF',
            trackBg: '#1E1B4B',
            trackActiveBg: '#4338CA',
            trackActiveBorder: '#6366F1',
            trackActiveText: '#FFFFFF',
        },
        'ouro-minimalista': {
            wrapperBg: '#0A0A0A',
            wrapperText: '#FAFAFA',
            cardBg: 'rgba(212, 175, 55, 0.08)',
            cardBorder: 'rgba(212, 175, 55, 0.25)',
            accentText: '#FBBF24',
            buttonBg: '#D4AF37',
            buttonText: '#000000',
            trackBg: '#1C1917',
            trackActiveBg: '#D4AF37',
            trackActiveBorder: '#FBBF24',
            trackActiveText: '#000000',
        },
        'esmeralda-noturna': {
            wrapperBg: '#022C22',
            wrapperText: '#D1FAE5',
            cardBg: 'rgba(16, 185, 129, 0.08)',
            cardBorder: 'rgba(16, 185, 129, 0.25)',
            accentText: '#34D399',
            buttonBg: '#10B981',
            buttonText: '#022C22',
            trackBg: '#064E3B',
            trackActiveBg: '#047857',
            trackActiveBorder: '#10B981',
            trackActiveText: '#D1FAE5',
        },
        'rosa-por-do-sol': {
            wrapperBg: '#fcbdc6',
            wrapperText: '#fbf1f6',
            cardBg: '#be5967',
            cardBorder: 'rgba(251, 113, 133, 0.25)',
            accentText: '#ffffff',
            buttonBg: '#F43F5E',
            buttonText: '#FFFFFF',
            trackBg: '#9b5a63',
            trackActiveBg: '#F43F5E',
            trackActiveBorder: '#FB7185',
            trackActiveText: '#FFFFFF',
        },
        'gelo-nordico': {
            wrapperBg: '#ECFEFF',
            wrapperText: '#0F172A',
            cardBg: 'rgba(103, 232, 249, 0.2)',
            cardBorder: 'rgba(103, 232, 249, 0.35)',
            accentText: '#158193',
            buttonBg: '#06B6D4',
            buttonText: '#FFFFFF',
            trackBg: '#CFFAFE',
            trackActiveBg: '#06B6D4',
            trackActiveBorder: '#67E8F9',
            trackActiveText: '#FFFFFF',
        },
        'futuro-neon': {
            wrapperBg: '#000000',
            wrapperText: '#ffffff',
            cardBg: 'rgba(255, 255, 255, 0.05)',
            cardBorder: 'rgba(34, 197, 94, 0.2)',
            accentText: '#4ade80',
            buttonBg: '#22c55e',
            buttonText: '#000000',
            trackBg: '#052E16',
            trackActiveBg: '#16A34A',
            trackActiveBorder: '#4ade80',
            trackActiveText: '#000000',
        },
        'tom-de-terra': {
            wrapperBg: '#1C1917',
            wrapperText: '#F5F5F4',
            cardBg: 'rgba(161, 98, 7, 0.08)',
            cardBorder: 'rgba(161, 98, 7, 0.25)',
            accentText: '#CA8A04',
            buttonBg: '#A16207',
            buttonText: '#FFFFFF',
            trackBg: '#292524',
            trackActiveBg: '#A16207',
            trackActiveBorder: '#CA8A04',
            trackActiveText: '#FFFFFF',
        },
        'veludo-real': {
            wrapperBg: '#1E1B4B',
            wrapperText: '#EDE9FE',
            cardBg: '#ffffff14',
            cardBorder: 'rgba(124, 58, 237, 0.3)',
            accentText: '#A78BFA',
            buttonBg: '#7C3AED',
            buttonText: '#FFFFFF',
            trackBg: '#2E1065',
            trackActiveBg: '#5B21B6',
            trackActiveBorder: '#7C3AED',
            trackActiveText: '#FFFFFF',
        }
    };

    const editorIdToDbId = {
        'dark-premium': 'royal-standard',
        'light-clean': 'luz-serena',
        'vibrant-indigo': 'energia-indigo',
        'minimal-gold': 'ouro-minimalista',
        'midnight-emerald': 'esmeralda-noturna',
        'sunset-rose': 'rosa-por-do-sol',
        'nordic-ice': 'gelo-nordico',
        'neon-future': 'futuro-neon',
        'earth-tone': 'tom-de-terra',
        'royal-velvet': 'veludo-real'
    };

    const themeDbToEditorId = {
        'royal-standard': 'dark-premium',
        'luz-serena': 'light-clean',
        'energia-indigo': 'vibrant-indigo',
        'ouro-minimalista': 'minimal-gold',
        'esmeralda-noturna': 'midnight-emerald',
        'rosa-por-do-sol': 'sunset-rose',
        'gelo-nordico': 'nordic-ice',
        'futuro-neon': 'neon-future',
        'tom-de-terra': 'earth-tone',
        'veludo-real': 'royal-velvet',
    };

    const currentEditorThemeId = themeDbToEditorId[landpage.visual_config?.theme] || landpage.visual_config?.theme || 'dark-premium';
    const currentDbThemeId = editorIdToDbId[currentEditorThemeId] || 'royal-standard';
    const activeThemeStyle = themeStyles[currentDbThemeId] || themeStyles['royal-standard'];
    const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.nome_artistico || user.name)}&color=7F9CF5&background=EBF4FF`;

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Visual Vitrine"
        >
            <Head title="Visual Vitrine — Hitmaker" />
                        

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 min-h-[80vh] w-full max-w-full items-start">
                
                {/* ── PAINEL DE CONFIGURAÇÃO (ESQUERDA) ── */}
                <div className="lg:col-span-1 space-y-6 w-full max-w-full lg:sticky lg:top-4">
                    <div className="bg-white rounded-[40px] p-4 sm:p-6 shadow-sm border border-slate-100 flex flex-col gap-4 w-full max-w-full overflow-hidden lg:h-[580px] lg:sm:h-[650px] lg:lg:h-[720px] lg:xl:h-[760px]">
                        
                        {/* Tabs de Navegação */}
                        <div className="flex items-center gap-1 p-1.5 bg-slate-50 rounded-3xl border border-slate-100 overflow-x-auto no-scrollbar shrink-0">
                            {['visual', 'identidade'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-4 py-3 rounded-2xl font-black text-[9px] uppercase tracking-widest transition-all whitespace-nowrap ${activeTab === tab ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-slate-600'}`}
                                >
                                    {tab === 'visual' ? '🎨 Visual' : '✏️ Identidade'}
                                </button>
                            ))}
                        </div>

                        {/* Conteúdo das Tabs com Rolagem Interna */}
                        <div className="space-y-6 py-2 flex-1 overflow-y-auto no-scrollbar pr-1">
                            {activeTab === 'identidade' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-300">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between px-1">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Slug da Vitrine Pública</label>
                                            {isSlugLocked && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                                                    <i className="fas fa-lock text-[9px] text-amber-700"></i>
                                                    Bloqueado
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`font-bold text-sm px-3 py-3 rounded-2xl border ${isSlugLocked ? 'bg-slate-100 text-slate-400 border-slate-200' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>/p/</span>
                                            <div className="flex-1 relative flex items-center">
                                                <input 
                                                    type="text" 
                                                    value={landpage.slug || ''}
                                                    onChange={(e) => {
                                                        if (isSlugLocked) return;
                                                        const rawVal = e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '').replace(/-+/g, '-');
                                                        setLandpage({ ...landpage, slug: rawVal });
                                                    }}
                                                    disabled={isSlugLocked}
                                                    readOnly={isSlugLocked}
                                                    className={`w-full ${
                                                        isSlugLocked 
                                                            ? 'bg-slate-100/80 text-slate-600 font-bold cursor-not-allowed border-slate-200 pr-12 select-none' 
                                                            : 'bg-white text-slate-700 font-bold border-slate-200 pr-10'
                                                    } border ${
                                                        !isSlugLocked && isSlugAvailable === true ? 'border-emerald-500 focus:ring-emerald-500/20 focus:border-emerald-500' :
                                                        !isSlugLocked && isSlugAvailable === false ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500' :
                                                        !isSlugLocked ? 'focus:ring-indigo-500/20 focus:border-indigo-400' : ''
                                                    } rounded-2xl pl-4 py-3 text-sm focus:outline-none transition-all`}
                                                />
                                                {isSlugLocked && (
                                                    <div className="absolute right-4 text-amber-600 flex items-center" title="Slug fixado e bloqueado para edições">
                                                        <i className="fas fa-lock text-sm"></i>
                                                    </div>
                                                )}
                                                {!isSlugLocked && isCheckingSlug && (
                                                    <div className="absolute right-4 text-indigo-600 animate-spin">
                                                        <i className="fas fa-spinner"></i>
                                                    </div>
                                                )}
                                                {!isSlugLocked && isSlugAvailable === true && !isCheckingSlug && (
                                                    <div className="absolute right-4 text-emerald-500 animate-in zoom-in duration-200" title="Slug disponível!">
                                                        <i className="fas fa-check-circle"></i>
                                                    </div>
                                                )}
                                                {!isSlugLocked && isSlugAvailable === false && !isCheckingSlug && (
                                                    <div className="absolute right-4 text-rose-500 animate-in zoom-in duration-200" title="Slug em uso!">
                                                        <i className="fas fa-exclamation-circle"></i>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Status message cards */}
                                        {isSlugLocked ? (
                                            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-amber-900 animate-in fade-in duration-200 flex items-start gap-3">
                                                <div className="w-7 h-7 rounded-xl bg-amber-200/60 border border-amber-300/80 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                    <i className="fas fa-lock text-amber-700 text-xs"></i>
                                                </div>
                                                <div className="text-xs">
                                                    <p className="font-black text-amber-900 leading-tight">Slug Oficial Definido</p>
                                                    <p className="text-[11px] text-amber-800/90 mt-1 leading-relaxed">
                                                        O slug da sua vitrine pública já foi configurado e não pode mais ser alterado. Link oficial: <strong className="underline">compositor.top/p/{landpage.slug}</strong>. Caso necessite de alteração, solicite à administração.
                                                    </p>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/70 text-indigo-900 animate-in fade-in duration-200 flex items-start gap-3">
                                                    <div className="w-7 h-7 rounded-xl bg-indigo-200/60 border border-indigo-300/80 flex items-center justify-center flex-shrink-0 mt-0.5">
                                                        <i className="fas fa-pen-nib text-indigo-700 text-xs"></i>
                                                    </div>
                                                    <div className="text-xs">
                                                        <p className="font-black text-indigo-900 leading-tight">Configuração Única do Slug</p>
                                                        <p className="text-[11px] text-indigo-700/90 mt-1 leading-relaxed">
                                                            Você pode definir o slug da sua vitrine pela primeira vez. <strong>Após salvar, este slug será fixado permanentemente e não poderá mais ser alterado.</strong>
                                                        </p>
                                                    </div>
                                                </div>
                                                {isSlugAvailable === true && !isCheckingSlug && (
                                                    <span className="block text-[11px] text-emerald-600 font-bold px-1 animate-in fade-in duration-200">
                                                        <i className="fas fa-check-circle mr-1"></i> Slug disponível! Link será: <strong>compositor.top/p/{landpage.slug}</strong>
                                                    </span>
                                                )}
                                                {isSlugAvailable === false && !isCheckingSlug && (
                                                    <span className="block text-[11px] text-rose-500 font-bold px-1 animate-in fade-in duration-200">
                                                        <i className="fas fa-exclamation-circle mr-1"></i> {slugError || 'Este slug já está em uso.'}
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                        {/* Suggestions + botão IA */}
                                        {isSlugAvailable === false && slugSuggestions.length > 0 && (
                                            <div className="space-y-3 mt-3 p-4 bg-rose-50/50 rounded-3xl border border-rose-100/50 animate-in fade-in duration-300">
                                                <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest block">Sugestões de nomes disponíveis:</span>
                                                <div className="flex flex-wrap gap-2">
                                                    {slugSuggestions.map((suggestion) => (
                                                        <button
                                                            key={suggestion}
                                                            type="button"
                                                            onClick={() => {
                                                                setLandpage({ ...landpage, slug: suggestion });
                                                                setSlugSuggestions([]);
                                                                setIsSlugAvailable(null);
                                                            }}
                                                            className="px-3 py-1.5 bg-white text-indigo-600 border border-indigo-100 rounded-xl text-xs font-bold hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all active:scale-95 cursor-pointer"
                                                        >
                                                            @ {suggestion}
                                                        </button>
                                                    ))}
                                                </div>

                                                {/* Botão gerar via IA */}
                                                <div className="pt-2 border-t border-rose-100">
                                                    <button
                                                        type="button"
                                                        disabled={slugAiLoading}
                                                        onClick={handleGenerateAiSuggestions}
                                                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-black text-[11px] transition-all active:scale-95 disabled:cursor-wait
                                                            bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-indigo-200
                                                            hover:from-violet-700 hover:to-indigo-700
                                                            disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none"
                                                    >
                                                        {slugAiLoading ? (
                                                            <>
                                                                <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                                                                </svg>
                                                                Gerando sugestões criativas...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
                                                                </svg>
                                                                {slugAiGenerated ? 'Gerar novas sugestões' : 'Gerar sugestões com IA'}
                                                                {slugAiGenerated ? (
                                                                    <span className="inline-flex items-center gap-0.5 bg-white/20 px-1.5 py-0.5 rounded-lg text-[9px] font-black">
                                                                        <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>
                                                                        1 crédito
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-flex items-center bg-emerald-400/30 text-emerald-100 px-1.5 py-0.5 rounded-lg text-[9px] font-black">
                                                                        GRÁTIS
                                                                    </span>
                                                                )}
                                                            </>
                                                        )}
                                                    </button>
                                                    <p className="text-[10px] text-slate-400 font-medium mt-1.5">
                                                        {slugAiGenerated
                                                            ? `Geração #${slugAiGenerationCount + 1} custará 1 crédito do seu saldo.`
                                                            : 'A IA cria sugestões criativas baseadas no seu nome artístico. Primeira geração grátis!'}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-4 hidden">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Biografia</label>
                                            <button 
                                                onClick={handleGenerateBio}
                                                disabled={isGeneratingBio}
                                                className="text-[10px] font-black uppercase text-indigo-600 hover:text-indigo-700 transition-all flex items-center gap-2 bg-indigo-50 px-3 py-1.5 rounded-full"
                                            >
                                                <i className={`fas fa-magic ${isGeneratingBio ? 'animate-spin' : ''}`}></i>
                                                Gerar Automaticamente
                                            </button>
                                        </div>
                                        <textarea 
                                            rows="6"
                                            value={landpage.bio || ''}
                                            onChange={(e) => setLandpage({ ...landpage, bio: e.target.value })}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-3xl px-6 py-4 text-sm font-medium text-slate-600 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-300 transition-all shadow-inner"
                                            placeholder="Conte sua história artística..."
                                        ></textarea>

                                        {/* Variantes de Bio (Inspirador) */}
                                        {landpage.bio_options && landpage.bio_options.length > 0 && (
                                            <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
                                                <div className="flex items-center gap-2 px-1">
                                                    <i className="fas fa-lightbulb text-amber-400 text-xs text-indigo-400"></i>
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Variantes Sugeridas ({landpage.bio_options.length})</label>
                                                </div>
                                                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                                                    {landpage.bio_options.map((option, idx) => (
                                                        <div 
                                                            key={idx}
                                                            className={`min-w-[240px] max-w-[240px] p-4 rounded-2xl border-2 transition-all cursor-pointer group relative ${landpage.bio === option ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                                                        >
                                                            <div 
                                                                onClick={() => setLandpage({ ...landpage, bio: option })}
                                                                className="h-full"
                                                            >
                                                                <div className="text-[10px] font-black text-slate-300 group-hover:text-slate-400 mb-2 uppercase">Opção {idx + 1}</div>
                                                                <p className="text-[11px] line-clamp-3 text-slate-500 font-medium leading-relaxed">
                                                                    {option}
                                                                </p>
                                                            </div>

                                                            {/* Botão de Remover */}
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    const newOptions = [...landpage.bio_options];
                                                                    newOptions.splice(idx, 1);
                                                                    setLandpage({ ...landpage, bio_options: newOptions });
                                                                }}
                                                                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-slate-100 text-slate-400 hover:bg-rose-50 hover:text-rose-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all z-10"
                                                                title="Remover esta opção"
                                                            >
                                                                <i className="fas fa-times text-[10px]"></i>
                                                            </button>

                                                            {landpage.bio === option && (
                                                                <div className="absolute bottom-3 right-3 w-4 h-4 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg animate-in zoom-in duration-300">
                                                                    <i className="fas fa-check text-[8px] text-white"></i>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                                <p className="text-[9px] text-slate-400 italic px-1 font-bold">Dica: Clique em uma opção para usá-la ou no 'X' para remover.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}


                            {activeTab === 'visual' && (
                                <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-300">
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between px-1">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Atmosfera Visual (Temas Elite)</label>
                                            <span className="text-[9px] font-bold text-indigo-500 bg-indigo-50 px-2 py-1 rounded-md uppercase tracking-tighter">10 Opções</span>
                                        </div>
                                        <div className="grid grid-cols-1 gap-2">
                                            {[
                                                { id: 'dark-premium',     dbId: 'royal-standard',     name: 'Padrão Royal',       desc: 'Elegância e profundidade' },
                                                { id: 'light-clean',      dbId: 'luz-serena',         name: 'Luz Serena',          desc: 'Minimalismo contemporâneo' },
                                                { id: 'vibrant-indigo',   dbId: 'energia-indigo',     name: 'Energia Índigo',      desc: 'Energia e presença' },
                                                { id: 'minimal-gold',     dbId: 'ouro-minimalista',   name: 'Ouro Minimalista',    desc: 'Refinamento e Luxo' },
                                                { id: 'midnight-emerald', dbId: 'esmeralda-noturna',  name: 'Esmeralda Noturna',   desc: 'Misterioso e Profundo' },
                                                { id: 'sunset-rose',      dbId: 'rosa-por-do-sol',    name: 'Rosa Pôr do Sol',     desc: 'Calor e Emoção' },
                                                { id: 'nordic-ice',       dbId: 'gelo-nordico',       name: 'Gelo Nórdico',        desc: 'Gélido e Organizado' },
                                                { id: 'neon-future',      dbId: 'futuro-neon',        name: 'Futuro Neon',         desc: 'Cyberpunk e Moderno' },
                                                { id: 'earth-tone',       dbId: 'tom-de-terra',       name: 'Tom de Terra',        desc: 'Orgânico e Natural' },
                                                { id: 'royal-velvet',     dbId: 'veludo-real',        name: 'Veludo Real',         desc: 'Nobreza e Arte' }
                                            ].map(theme => {
                                                const tStyle = themeStyles[theme.dbId];
                                                return (
                                                    <button
                                                        key={theme.id}
                                                        onClick={() => updateConfig('visual_config', 'theme', theme.id)}
                                                        className={`w-full p-4 rounded-3xl border-2 flex items-center gap-4 transition-all text-left ${currentEditorThemeId === theme.id ? 'border-indigo-600 bg-indigo-50/10' : 'border-slate-100 hover:border-slate-200 bg-white'}`}
                                                    >
                                                        {/* Swatch realista com a cor real do tema */}
                                                        <div 
                                                            className="w-10 h-10 rounded-2xl shadow-sm border flex items-center justify-center relative overflow-hidden flex-shrink-0"
                                                            style={{ 
                                                                backgroundColor: tStyle.wrapperBg, 
                                                                borderColor: tStyle.cardBorder || 'rgba(0,0,0,0.1)',
                                                                borderWidth: '1px',
                                                                borderStyle: 'solid'
                                                            }}
                                                        >
                                                            {/* Círculo interno mostrando a cor do botão/destaque do tema */}
                                                            <div 
                                                                className="w-4 h-4 rounded-full shadow-inner"
                                                                style={{ backgroundColor: tStyle.buttonBg }}
                                                            ></div>
                                                        </div>
                                                        <div>
                                                            <div className={`text-xs font-black uppercase tracking-tight ${currentEditorThemeId === theme.id ? 'text-indigo-600' : 'text-slate-600'}`}>{theme.name}</div>
                                                            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{theme.desc}</div>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Botão Salvar */}
                        <div className="pt-3 border-t border-slate-100 shrink-0">
                            <button
                                onClick={handleSave}
                                disabled={isSaving || isCheckingSlug || isSlugAvailable === false}
                                className={`w-full ${(isSaving || isCheckingSlug || isSlugAvailable === false) ? 'bg-slate-300 cursor-not-allowed shadow-none' : 'bg-slate-900 hover:bg-slate-800'} text-white py-4 rounded-2xl font-black text-xs uppercase tracking-[0.15em] shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2.5 cursor-pointer`}
                            >
                                <i className={`fas ${isSaving ? 'fa-spinner fa-spin' : 'fa-check'}`}></i>
                                {isSaving ? 'Salvando...' : 'Salvar Alterações'}
                            </button>
                            <p className="text-center text-[9px] text-slate-400 mt-2 font-bold uppercase tracking-widest">
                                Versão publicada em: {new Date(landpage.updated_at).toLocaleDateString()}
                            </p>
                        </div>
                    </div>
                </div>

                {/* ── PREVIEW EM TEMPO REAL (DIREITA) ── */}
                <div className="lg:col-span-2 space-y-4 w-full max-w-full px-1 pb-8">
                    <div className="flex items-center justify-between px-2">
                        <div className="flex items-center gap-3">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Live Preview</span>
                        </div>
                        <Link 
                            href={route('public.profile', { slug: landpage.slug })}
                            target="_blank"
                            className="text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:underline"
                        >
                            Ver página pública <i className="fas fa-external-link-alt ml-1"></i>
                        </Link>
                    </div>

                    <div className="bg-slate-200 rounded-[50px] p-2 sm:p-4 h-[580px] sm:h-[650px] lg:h-[720px] xl:h-[760px] border-8 border-slate-100 shadow-2xl relative overflow-hidden group w-full max-w-full">
                        {/* Simulação de Navegador ou Mobile Frame */}
                        <div 
                            className="w-full h-full rounded-[40px] overflow-hidden shadow-inner transition-all duration-700 relative flex flex-col" 
                            style={{ 
                                backgroundColor: activeThemeStyle.wrapperBg, 
                                color: activeThemeStyle.wrapperText 
                            }}
                        >
                            
                            {/* Layout Interno da Landpage (Mockup do Renderizador) - Conteúdo rolável */}
                            <div className="flex-1 overflow-y-auto no-scrollbar pb-24">

                                {/* Header Mockup - estilo página pública */}
                                <div className="px-5 py-4 flex items-center justify-between border-b border-white/5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-[38px] h-[38px] rounded-full border-2 border-white/10 overflow-hidden bg-slate-700">
                                            <img src={user.photo_url || defaultAvatar} alt="Profile" className="w-full h-full object-cover" />
                                        </div>
                                        <div>
                                            <div className="text-[8px] font-black uppercase opacity-40 leading-none mb-0.5">Perfil de</div>
                                            <div 
                                                onClick={() => setShowBioModal(true)}
                                                className="text-[11px] font-black uppercase tracking-tight truncate max-w-[80px] leading-none cursor-pointer hover:underline"
                                                title="Ver Biografia"
                                            >
                                                {user.nome_artistico || user.name}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="w-8 h-8 rounded-full overflow-hidden bg-black flex items-center justify-center">
                                        <img src="/images/logocompositortop.svg" alt="logo" className="w-5 h-5 opacity-80" />
                                    </div>
                                </div>

                                {/* Card principal com perfil */}
                                <div className="px-4 pt-4 pb-2">
                                    <div 
                                        className="rounded-3xl px-4 py-3 flex items-center gap-3 transition-all duration-300" 
                                        style={{ 
                                            backgroundColor: activeThemeStyle.cardBg, 
                                            borderColor: activeThemeStyle.cardBorder,
                                            borderWidth: '1px',
                                            borderStyle: 'solid'
                                        }}
                                    >
                                        <div className="w-[48px] h-[48px] rounded-full border-2 border-white/20 overflow-hidden flex-shrink-0">
                                            <img src={user.photo_url || defaultAvatar} alt="Profile" className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div 
                                                onClick={() => setShowBioModal(true)}
                                                className="text-[18px] font-black italic tracking-tighter uppercase leading-none truncate cursor-pointer hover:underline"
                                                title="Ver Biografia"
                                            >
                                                {user.nome_artistico || user.name}
                                            </div>

                                        </div>
                                        <div 
                                            className="px-2 h-7 rounded-xl flex items-center gap-1 text-[10px] font-black transition-all duration-300" 
                                            style={{ 
                                                backgroundColor: 'rgba(239, 234, 252, 0.16)',
                                                color: activeThemeStyle.textMuted
                                            }}
                                        >
                                            <i className="fas fa-music text-[8px]" style={{ color: activeThemeStyle.textMuted }}></i>
                                            <span style={{ color: activeThemeStyle.textMuted }}>{stats?.obras_registradas ?? '0'}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Lista de músicas fake (mockup realista) */}
                                <div className="px-4 space-y-2 mt-2">
                                    {[
                                        { title: 'Teste de Verão', genre: 'Pagonejo', dur: '1:31' },
                                        { title: 'Amor em Silêncio', genre: 'MPB', dur: '4:15' },
                                        { title: 'Bateu Saudade', genre: 'Pagode', dur: '3:28' },
                                        { title: 'Chama do Norte', genre: 'Forró', dur: '3:55' },
                                        { title: 'Melodia da Alma', genre: 'Pop', dur: '4:02' },
                                    ].map((fakeTrack, i) => (
                                        <div
                                            key={i}
                                            className="flex items-center gap-3 p-3 rounded-2xl transition-all duration-300"
                                            style={i === 0 ? {
                                                backgroundColor: activeThemeStyle.trackActiveBg,
                                                borderColor: activeThemeStyle.trackActiveBorder || activeThemeStyle.accentText,
                                                borderWidth: '1px',
                                                borderStyle: 'solid',
                                                color: activeThemeStyle.trackActiveText
                                            } : {
                                                backgroundColor: activeThemeStyle.trackBg,
                                                borderColor: activeThemeStyle.cardBorder,
                                                borderWidth: '1px',
                                                borderStyle: 'solid',
                                                color: activeThemeStyle.wrapperText
                                            }}
                                        >
                                            <div 
                                                className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center" 
                                                style={{ 
                                                    backgroundColor: i === 0 ? 'rgba(255,255,255,0.15)' : activeThemeStyle.cardBg 
                                                }}
                                            >
                                                {i === 0 && user.photo_url ? (
                                                    <img src={user.photo_url} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center">
                                                        <i className="fas fa-music text-[9px] opacity-30"></i>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-[11px] font-black uppercase tracking-tight truncate leading-none">{fakeTrack.title}</div>
                                                <div 
                                                    className="text-[9px] font-bold uppercase tracking-widest mt-0.5" 
                                                    style={{ color: i === 0 ? 'rgba(255,255,255,0.6)' : activeThemeStyle.accentText }}
                                                >
                                                    {fakeTrack.genre}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5" style={{ opacity: i === 0 ? 0.95 : 0.85 }}>
                                                {/* Heart Button Mockup */}
                                                <div 
                                                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] transition-all duration-300"
                                                    style={{
                                                        backgroundColor: i === 0 
                                                            ? 'rgba(255, 255, 255, 0.15)' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(currentDbThemeId) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'),
                                                        color: i === 0 
                                                            ? 'white' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(currentDbThemeId) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)')
                                                    }}
                                                >
                                                    <i className="fas fa-heart"></i>
                                                </div>

                                                {/* Shopping Bag Button Mockup */}
                                                <div 
                                                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] transition-all duration-300"
                                                    style={{
                                                        backgroundColor: i === 0 
                                                            ? 'rgba(255, 255, 255, 0.15)' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(currentDbThemeId) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'),
                                                        color: i === 0 
                                                            ? 'white' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(currentDbThemeId) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)')
                                                    }}
                                                >
                                                    <i className="fas fa-shopping-bag"></i>
                                                </div>

                                                {/* Headphones Button Mockup */}
                                                <div 
                                                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] transition-all duration-300"
                                                    style={{
                                                        backgroundColor: i === 0 
                                                            ? 'rgba(255, 255, 255, 0.15)' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(currentDbThemeId) ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.08)'),
                                                        color: i === 0 
                                                            ? 'white' 
                                                            : (['luz-serena', 'gelo-nordico', 'rosa-por-do-sol'].includes(currentDbThemeId) ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)')
                                                    }}
                                                >
                                                    <i className="fas fa-headphones"></i>
                                                </div>

                                                <span className="text-[9px] font-black ml-1 opacity-60">{fakeTrack.dur}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                            </div>

                            {/* BOTTOM NAV MOCKUP (FLOATING CAPSULE) - Idêntico ao da Landpage */}
                            <div className="absolute bottom-[16px] left-1/2 -translate-x-1/2 w-[calc(100%-32px)] lg:w-[50%] max-w-md z-40 h-[64px] rounded-full flex items-center justify-between px-5 pointer-events-auto shadow-[0_8px_30px_rgba(0,0,0,0.25)] bg-white/95 backdrop-blur-md border border-white/20">
                                
                                {/* 1. Vinyl / Mode Toggle */}
                                <button className="w-10 h-10 flex items-center justify-center bg-slate-100 rounded-full shadow-sm hover:scale-105 active:scale-95 transition-all">
                                    <i className="fas fa-compact-disc text-slate-500 text-base"></i>
                                </button>

                                {/* 2. Heart (Favorites) */}
                                <button className="w-10 h-10 flex items-center justify-center bg-slate-100 rounded-full shadow-sm hover:scale-105 active:scale-95 transition-all">
                                    <i className="fas fa-heart text-slate-400 text-base"></i>
                                </button>

                                {/* 3. Search overlap placeholder */}
                                <div className="w-12 shrink-0"></div>

                                {/* 4. Headphones */}
                                <button className="w-10 h-10 flex items-center justify-center bg-slate-100 rounded-full shadow-sm hover:scale-105 active:scale-95 transition-all">
                                    <i className="fas fa-headphones text-slate-500 text-base"></i>
                                </button>

                                {/* 5. Profile / Bio Button */}
                                <button 
                                    onClick={() => setShowBioModal(true)}
                                    className="w-10 h-10 flex items-center justify-center bg-slate-100 rounded-full shadow-sm active:scale-95 transition-all hover:scale-105"
                                    title="Ver Biografia"
                                >
                                    <i className="fas fa-user-tie text-slate-500 text-base"></i>
                                </button>

                                {/* Center Search Overlap */}
                                <div 
                                    className="absolute left-1/2 -translate-x-1/2 -top-3 w-14 h-14 rounded-full p-[4px] bg-white shadow-lg pointer-events-auto active:scale-95 transition-all cursor-pointer hover:scale-105"
                                    onClick={() => setShowBioModal(true)}
                                >
                                     <div 
                                        className="w-full h-full rounded-full flex items-center justify-center transition-all duration-300"
                                        style={{ backgroundColor: activeThemeStyle.accentColor || activeThemeStyle.buttonBg }}
                                    >
                                        <i className="fas fa-search text-white text-base"></i>
                                    </div>
                                </div>
                            </div>

                            {/* BIOGRAPHY MODAL MOCKUP (REFLECTS THE PUBLIC LANDPAGE BIO MODAL) */}
                            {showBioModal && (
                                <div className="absolute inset-0 z-50 flex items-center justify-center p-5">
                                    {/* Backdrop click to close */}
                                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowBioModal(false)}></div>
                                    
                                    {/* Modal Card */}
                                    <div 
                                        className="relative w-full max-w-[280px] p-6 rounded-[32px] border-2 shadow-2xl backdrop-blur-xl animate-in zoom-in-95 duration-300 z-10 text-center"
                                        style={{ 
                                            backgroundColor: activeThemeStyle.cardBg, 
                                            borderColor: activeThemeStyle.cardBorder,
                                            color: activeThemeStyle.wrapperText
                                        }}
                                    >
                                        <button 
                                            onClick={() => setShowBioModal(false)}
                                            className="absolute top-4 right-4 text-xs opacity-60 hover:opacity-100 transition-all w-6 h-6 rounded-full flex items-center justify-center bg-white/10"
                                        >
                                            <i className="fas fa-times"></i>
                                        </button>
                                        
                                        {/* Large Avatar */}
                                        <div 
                                            className="w-[84px] h-[84px] rounded-full overflow-hidden mx-auto mb-4 border-[3px] shadow-md flex-shrink-0"
                                            style={{ borderColor: activeThemeStyle.accentText || activeThemeStyle.buttonBg }}
                                        >
                                            <img src={user.photo_url || defaultAvatar} className="w-full h-full object-cover" />
                                        </div>
                                        
                                        <h2 className="text-sm font-black mb-0.5 italic tracking-tighter uppercase truncate">
                                            {user.nome_artistico || user.name}
                                        </h2>
                                        
                                        <div 
                                            className="text-[8px] font-black uppercase tracking-[0.25em] mb-4"
                                            style={{ color: activeThemeStyle.accentText }}
                                        >
                                            {user.genero_tratamento?.toLowerCase() === 'feminino' ? 'Compositora Premium' : 'Compositor Premium'}
                                        </div>
                                        
                                        <p className="text-[10px] leading-relaxed text-center opacity-85 mb-5 max-h-[120px] overflow-y-auto no-scrollbar px-1">
                                            {landpage.bio || 'Música é vida. Bem-vindo a minha vitrine musical.'}
                                        </p>
                                        
                                        <button 
                                            className="w-full py-3 rounded-full text-[9px] font-black uppercase tracking-widest text-white transition-all active:scale-95 flex items-center justify-center gap-2"
                                            style={{ 
                                                background: `linear-gradient(to right, ${activeThemeStyle.buttonBg}, ${activeThemeStyle.trackActiveBg || activeThemeStyle.buttonBg})`,
                                                boxShadow: `0 4px 12px rgba(0,0,0,0.15)`
                                            }}
                                            onClick={() => {
                                                Swal.fire({
                                                    icon: 'info',
                                                    title: 'Escritório Virtual',
                                                    text: 'No perfil público real do compositor, os visitantes e parceiros podem acessar o escritório virtual através deste botão.',
                                                    confirmButtonText: 'Entendi',
                                                    confirmButtonColor: '#4f46e5',
                                                    customClass: { popup: 'rounded-[30px]' }
                                                });
                                            }}
                                        >
                                            <i className="fas fa-desktop text-[10px]"></i>
                                            <span>Acessar Escritório Virtual</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Botão de Publicar Flutuante no Preview */}
                        <div className="absolute bottom-10 left-1/2 -translate-x-1/2">
                            <button 
                                onClick={async () => {
                                    const newStatus = !landpage.is_published;
                                    const updatedLandpage = {...landpage, is_published: newStatus};
                                    setLandpage(updatedLandpage);
                                    
                                    // Salvamento imediato para status de publicação
                                    setIsSaving(true);
                                    try {
                                        const response = await axios.post(route('landpage.update'), updatedLandpage);
                                        if (response.data.success) {
                                            Swal.fire({
                                                icon: 'success',
                                                title: newStatus ? 'Perfil Publicado!' : 'Perfil em Rascunho',
                                                text: newStatus ? 'Agora todos podem ver sua página.' : 'Seu perfil agora está invisível para visitantes.',
                                                timer: 2000,
                                                showConfirmButton: false
                                            });
                                        }
                                    } catch (err) {
                                        Swal.fire('Erro', 'Não foi possível alterar o status de publicação.', 'error');
                                        // Reverter em caso de erro
                                        setLandpage(landpage);
                                    } finally {
                                        setIsSaving(false);
                                    }
                                }}
                                disabled={isSaving}
                                className={`px-6 py-3 rounded-full font-black text-[10px] uppercase tracking-widest shadow-2xl transition-all ${landpage.is_published ? 'bg-emerald-500 text-white' : 'bg-white text-slate-800 border-2 border-slate-100 hover:border-indigo-500'}`}
                            >
                                <i className={`fas ${landpage.is_published ? 'fa-globe' : 'fa-eye-slash'} mr-2`}></i>
                                {landpage.is_published ? 'Público: Online' : 'Privado: Rascunho'}
                            </button>
                        </div>
                    </div>
                </div>

            </div>
        </AuthenticatedLayout>
    );
}

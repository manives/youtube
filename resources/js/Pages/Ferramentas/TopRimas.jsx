import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import TopRimasSearch from '@/components/TopRimas/TopRimasSearch';
import TopRimasGrid from '@/components/TopRimas/TopRimasGrid';
import LemaModal from '@/components/TopRimas/LemaModal';
import ExpressionModal from '@/components/TopRimas/ExpressionModal';
import LyricalNotepad from '@/components/TopRimas/LyricalNotepad';
import PurpuraAnimatedLogo from '@/components/PurpuraAnimatedLogo';
import AuthCard from '@/components/Auth/AuthCard';
import { Feather, Sparkles, BookOpen, PenTool, ArrowRight, History, Check, ShieldCheck, Flame, Compass, Radio, LogOut } from 'lucide-react';

export default function TopRimas({
    auth = {},
    isPublic = false,
    labhitsFolders = [],
    popularWords = []
}) {
    // Modal de Autenticação Unificado da Plataforma (Idêntico à Home)
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [authModalView, setAuthModalView] = useState('login'); // 'login' | 'register'

    const openLogin = () => {
        setAuthModalView('login');
        setShowAuthModal(true);
    };

    const openRegister = () => {
        setAuthModalView('register');
        setShowAuthModal(true);
    };

    // Parâmetros de Busca e Filtros
    const [termo, setTermo] = useState('');
    const [modo, setModo] = useState('perfeita');
    const [tipo, setTipo] = useState('geral');
    const [silabas, setSilabas] = useState('');
    const [regiao, setRegiao] = useState('Todas');
    const [somenteColoquiais, setSomenteColoquiais] = useState(false);
    const [buscaModo, setBuscaModo] = useState('palavra'); // 'palavra' | 'expressao' | 'tudo'
    const [tipoExpressao, setTipoExpressao] = useState('todas'); // 'todas' | 'idiomatica' | 'giria' | 'proverbio' | 'locucao'

    // Estados de Dados da API
    const [resultados, setResultados] = useState([]);
    const [meta, setMeta] = useState({});
    const [loading, setLoading] = useState(false);

    // Modal de Verbete Lema & Expressão
    const [selectedWordModal, setSelectedWordModal] = useState(null); // { id, palavra }
    const [selectedExpressionModal, setSelectedExpressionModal] = useState(null); // Expressão selecionada

    // Bloco de Notas do Compositor e Campo de Referência para Estudo
    const [notepadOpen, setNotepadOpen] = useState(false);
    const [notepadSide, setNotepadSide] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('toprimas_notepad_side') || 'right';
        }
        return 'right';
    });
    const [referenceOpen, setReferenceOpen] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('toprimas_reference_open') === '1';
        }
        return false;
    });

    // Largura da janela para gerenciar o deslocamento responsivo do layout
    const [windowWidth, setWindowWidth] = useState(() => {
        if (typeof window !== 'undefined') return window.innerWidth;
        return 1440;
    });

    useEffect(() => {
        const handleResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const handleNotepadSideChange = useCallback((newSide) => {
        setNotepadSide(newSide);
        if (typeof window !== 'undefined') {
            localStorage.setItem('toprimas_notepad_side', newSide);
        }
    }, []);

    const handleReferenceOpenChange = useCallback((newOpen) => {
        setReferenceOpen(newOpen);
        if (typeof window !== 'undefined') {
            localStorage.setItem('toprimas_reference_open', newOpen ? '1' : '0');
        }
    }, []);

    // Deslocamento dinâmico lateral do site para que todos os elementos continuem visíveis e desobstruídos
    const pageShiftStyle = useMemo(() => {
        // Em telas mobile ou menores que 1024px, os blocos sobrepõem como slide-over para não comprimir a interface
        if (!notepadOpen || windowWidth < 1024) {
            return {
                marginLeft: 0,
                marginRight: 0,
                width: '100%',
                maxWidth: '100%',
                transition: 'margin-left 300ms cubic-bezier(0.4, 0, 0.2, 1), margin-right 300ms cubic-bezier(0.4, 0, 0.2, 1), width 300ms cubic-bezier(0.4, 0, 0.2, 1), max-width 300ms cubic-bezier(0.4, 0, 0.2, 1)',
            };
        }

        // Largura combinada dos painéis: Bloco (480px) + Referência (440px) = 920px
        const dockWidth = referenceOpen ? 920 : 480;

        if (notepadSide === 'left') {
            return {
                marginLeft: `${dockWidth}px`,
                marginRight: 0,
                width: `calc(100% - ${dockWidth}px)`,
                maxWidth: `calc(100% - ${dockWidth}px)`,
                transition: 'margin-left 300ms cubic-bezier(0.4, 0, 0.2, 1), margin-right 300ms cubic-bezier(0.4, 0, 0.2, 1), width 300ms cubic-bezier(0.4, 0, 0.2, 1), max-width 300ms cubic-bezier(0.4, 0, 0.2, 1)',
            };
        } else {
            return {
                marginLeft: 0,
                marginRight: `${dockWidth}px`,
                width: `calc(100% - ${dockWidth}px)`,
                maxWidth: `calc(100% - ${dockWidth}px)`,
                transition: 'margin-left 300ms cubic-bezier(0.4, 0, 0.2, 1), margin-right 300ms cubic-bezier(0.4, 0, 0.2, 1), width 300ms cubic-bezier(0.4, 0, 0.2, 1), max-width 300ms cubic-bezier(0.4, 0, 0.2, 1)',
            };
        }
    }, [notepadOpen, notepadSide, referenceOpen, windowWidth]);

    const [draftText, setDraftText] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('top_rimas_draft_text') || '';
        }
        return '';
    });

    // Histórico de Pesquisas Recentes
    const [recentSearches, setRecentSearches] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                return JSON.parse(localStorage.getItem('top_rimas_recent_searches') || '[]');
            } catch (e) {
                return [];
            }
        }
        return [];
    });

    // Controle de Scroll para transição e docking da logo na Top Bar
    const [scrollY, setScrollY] = useState(0);
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY || document.documentElement.scrollTop || 0;
            setScrollY(currentScrollY);
            setIsScrolled(currentScrollY > 70);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();

        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Feedback visual (Toast)
    const [toastMessage, setToastMessage] = useState(null);
    const toastTimerRef = useRef(null);

    const showToast = useCallback((msg) => {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setToastMessage(msg);
        toastTimerRef.current = setTimeout(() => {
            setToastMessage(null);
        }, 2600);
    }, []);

    // Sincroniza rascunho com localStorage
    const handleDraftChange = useCallback((newText) => {
        setDraftText(newText);
        if (typeof window !== 'undefined') {
            localStorage.setItem('top_rimas_draft_text', newText);
        }
    }, []);

    // Insere palavra do card diretamente no rascunho
    const handleInsertWordIntoDraft = useCallback((palavra) => {
        setDraftText((prev) => {
            const trimmed = prev.trim();
            const updated = trimmed ? `${trimmed} ${palavra}` : palavra;
            if (typeof window !== 'undefined') {
                localStorage.setItem('top_rimas_draft_text', updated);
            }
            return updated;
        });
        setNotepadOpen(true);
    }, []);

    // Executa a busca na API
    const executarBusca = useCallback(async (termoAlvo, overrides = {}) => {
        const queryTermo = (termoAlvo !== undefined ? termoAlvo : termo).trim();
        if (!queryTermo) return;

        const currentModo = overrides.modo !== undefined ? overrides.modo : modo;
        const currentTipo = overrides.tipo !== undefined ? overrides.tipo : tipo;
        const currentSilabas = overrides.silabas !== undefined ? overrides.silabas : silabas;
        const currentRegiao = overrides.regiao !== undefined ? overrides.regiao : regiao;
        const currentColoquiais = overrides.somenteColoquiais !== undefined ? overrides.somenteColoquiais : somenteColoquiais;
        const currentBuscaModo = overrides.buscaModo !== undefined ? overrides.buscaModo : buscaModo;
        const currentTipoExpressao = overrides.tipoExpressao !== undefined ? overrides.tipoExpressao : tipoExpressao;

        setLoading(true);

        const params = new URLSearchParams({
            termo: queryTermo,
            modo: currentModo,
            tipo: currentTipo,
            busca_modo: currentBuscaModo,
        });

        if (currentTipoExpressao && currentTipoExpressao !== 'todas') params.set('tipo_expressao', currentTipoExpressao);
        if (currentSilabas) params.set('silabas', currentSilabas);
        if (currentColoquiais && currentRegiao && currentRegiao !== 'Todas') params.set('regiao', currentRegiao);
        if (currentColoquiais) params.set('somente_coloquiais', '1');

        try {
            const res = await fetch(`/api/v1/top-rimas/buscar?${params.toString()}`);
            if (!res.ok) throw new Error('Falha ao consultar rimas');
            const data = await res.json();

            setResultados(data.resultados || []);
            setMeta(data.meta || {});

            // Salvar no histórico recente
            setRecentSearches((prev) => {
                const filtered = prev.filter(item => item.toLowerCase() !== queryTermo.toLowerCase());
                const updated = [queryTermo, ...filtered].slice(0, 8);
                if (typeof window !== 'undefined') {
                    localStorage.setItem('top_rimas_recent_searches', JSON.stringify(updated));
                }
                return updated;
            });
        } catch (err) {
            console.error('Erro ao buscar rimas:', err);
            showToast('Erro ao realizar a busca. Tente novamente.');
        } finally {
            setLoading(false);
        }
    }, [termo, modo, tipo, silabas, regiao, somenteColoquiais, buscaModo, tipoExpressao, showToast]);

    // Tratar mudanças nos filtros disparando busca imediata se já houver um termo
    const handleModoChange = (newModo) => {
        setModo(newModo);
        if (termo.trim()) executarBusca(termo, { modo: newModo });
    };

    // Busca inicial a partir dos parâmetros de URL (se fornecidos)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            const query = urlParams.get('termo') || urlParams.get('q');
            if (query && query.trim()) {
                setTermo(query.trim());
                executarBusca(query.trim());
            }
        }
    }, [executarBusca]);

    const handleTipoChange = (newTipo) => {
        setTipo(newTipo);
        if (termo.trim()) executarBusca(termo, { tipo: newTipo });
    };

    const handleSilabasChange = (newSilabas) => {
        setSilabas(newSilabas);
        if (termo.trim()) executarBusca(termo, { silabas: newSilabas });
    };

    const handleRegiaoChange = (newRegiao) => {
        setRegiao(newRegiao);
        if (termo.trim()) executarBusca(termo, { regiao: newRegiao });
    };

    const handleSomenteColoquiaisChange = (newColoquiais) => {
        setSomenteColoquiais(newColoquiais);
        let updatedRegiao = regiao;
        if (!newColoquiais && regiao !== 'Todas') {
            setRegiao('Todas');
            updatedRegiao = 'Todas';
        }
        if (termo.trim()) executarBusca(termo, { somenteColoquiais: newColoquiais, regiao: updatedRegiao });
    };

    const handleBuscaModoChange = (newBuscaModo) => {
        setBuscaModo(newBuscaModo);
        if (termo.trim()) executarBusca(termo, { buscaModo: newBuscaModo });
    };

    const handleTipoExpressaoChange = (newTipoExp) => {
        setTipoExpressao(newTipoExp);
        if (termo.trim()) executarBusca(termo, { tipoExpressao: newTipoExp });
    };

    // Conteúdo principal comum da ferramenta
    const renderToolContent = (isLight = false) => {
        // Redução dinâmica e progressiva do tamanho da logo no hero conforme o scroll para baixo
        const heroScale = Math.max(0.68, 1 - Math.min(scrollY, 160) * 0.002);
        const heroOpacity = Math.max(0, 1 - Math.min(scrollY, 160) * 0.0055);
        const heroTranslateY = -Math.min(scrollY, 160) * 0.2;

        return (
            <div className="w-full max-w-6xl mx-auto space-y-8 pb-16">
                {/* Header da Ferramenta */}
                <div className="text-center space-y-4 pt-2 flex flex-col items-center">
                    {isLight ? (
                        <div 
                            className="py-1 flex items-center justify-center transition-transform duration-100 ease-out will-change-transform"
                            style={{
                                transform: `scale(${heroScale}) translateY(${heroTranslateY}px)`,
                                opacity: heroOpacity
                            }}
                        >
                            <img 
                                src="/images/ferramentas/logo-toprimas.svg" 
                                alt="Top Rimas" 
                                className="h-14 sm:h-16 md:h-20 w-auto object-contain" 
                            />
                        </div>
                    ) : (
                        <>
                            <div 
                                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold tracking-wide transition-all duration-150"
                                style={{
                                    opacity: Math.max(0, 1 - Math.min(scrollY, 100) * 0.01),
                                    transform: `translateY(${-Math.min(scrollY, 100) * 0.25}px)`
                                }}
                            >
                                <img src="/images/ferramentas/icom-toprimas.svg" alt="Ícone Top Rimas" className="w-4 h-4 object-contain" />
                                <span>DICIONÁRIO DE RIMAS, SINÔNIMOS E MÉTRICA POÉTICA</span>
                            </div>
                            <div 
                                className="py-1 flex items-center justify-center transition-transform duration-100 ease-out will-change-transform"
                                style={{
                                    transform: `scale(${heroScale}) translateY(${heroTranslateY}px)`,
                                    opacity: heroOpacity
                                }}
                            >
                                <img 
                                    src="/images/ferramentas/logo-toprimas-white.svg" 
                                    alt="Top Rimas" 
                                    className="h-16 sm:h-20 md:h-24 w-auto object-contain drop-shadow-[0_8px_30px_rgba(244,188,30,0.18)]" 
                                />
                            </div>
                        </>
                    )}
                    <p 
                        className={`text-sm sm:text-base max-w-2xl mx-auto leading-relaxed transition-all duration-150 ${
                            isLight ? 'text-slate-600' : 'text-slate-400'
                        }`}
                        style={{
                            opacity: Math.max(0, 1 - Math.min(scrollY, 130) * 0.0075),
                            transform: `translateY(${-Math.min(scrollY, 130) * 0.15}px)`
                        }}
                    >
                        Motor léxico inteligente para compositores. Encontre rimas ricas, toantes modernas, 
                        expressões regionais e a métrica exata de sílabas poéticas para suas canções.
                    </p>
                </div>

            {/* Painel de Busca e Filtros */}
            <div className={`p-4 sm:p-6 rounded-3xl transition-all duration-300 ${
                isLight 
                    ? 'bg-white border border-slate-200/90 shadow-sm shadow-slate-200/50' 
                    : 'bg-slate-900/90 border border-slate-800 shadow-xl backdrop-blur-xl'
            }`}>
                <TopRimasSearch
                    termo={termo}
                    onTermoChange={setTermo}
                    modo={modo}
                    onModoChange={handleModoChange}
                    tipo={tipo}
                    onTipoChange={handleTipoChange}
                    silabas={silabas}
                    onSilabasChange={handleSilabasChange}
                    regiao={regiao}
                    onRegiaoChange={handleRegiaoChange}
                    somenteColoquiais={somenteColoquiais}
                    onSomenteColoquiaisChange={handleSomenteColoquiaisChange}
                    buscaModo={buscaModo}
                    onBuscaModoChange={handleBuscaModoChange}
                    tipoExpressao={tipoExpressao}
                    onTipoExpressaoChange={handleTipoExpressaoChange}
                    onBuscar={executarBusca}
                    popularWords={popularWords}
                    loading={loading}
                    isLight={isLight}
                />

                {/* Histórico Recente de Buscas */}
                {recentSearches.length > 0 && (
                    <div className={`mt-4 pt-4 border-t flex flex-wrap items-center gap-2 text-xs transition-colors ${
                        isLight ? 'border-slate-100 text-slate-500' : 'border-slate-800/80 text-slate-400'
                    }`}>
                        <span className={`flex items-center gap-1 font-semibold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                            <History className="w-3.5 h-3.5" /> Buscas recentes:
                        </span>
                        {recentSearches.map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => {
                                    setTermo(item);
                                    executarBusca(item);
                                }}
                                className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                                    isLight 
                                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-200/80 font-medium' 
                                        : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border-slate-700/60'
                                }`}
                            >
                                {item}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Grid de Resultados */}
            <div className="min-h-[300px]">
                <TopRimasGrid
                    resultados={resultados}
                    meta={meta}
                    loading={loading}
                    modoRima={modo}
                    buscaModo={buscaModo}
                    onOpenLema={(id, palavra) => setSelectedWordModal({ id, palavra })}
                    onOpenExpressionDetails={(expr) => setSelectedExpressionModal(expr)}
                    onInsertIntoDraft={handleInsertWordIntoDraft}
                    onToast={showToast}
                    isLight={isLight}
                />
            </div>

            {/* Modal de Verbete Lema */}
            {selectedWordModal && (
                <LemaModal
                    lemaId={selectedWordModal.id}
                    palavra={selectedWordModal.palavra}
                    onClose={() => setSelectedWordModal(null)}
                    onSearchWord={(word) => {
                        setSelectedWordModal(null);
                        setTermo(word);
                        executarBusca(word);
                    }}
                    onToast={showToast}
                    isLight={isLight}
                />
            )}

            {/* Modal de Detalhes da Expressão / Gíria */}
            {selectedExpressionModal && (
                <ExpressionModal
                    expression={selectedExpressionModal}
                    onClose={() => setSelectedExpressionModal(null)}
                    onInsertIntoDraft={handleInsertWordIntoDraft}
                    onUpdateExpression={(data) => {
                        setResultados(prev => prev.map(item => {
                            if (item.is_expressao && (item.id === data.id || item.palavra === data.expressao)) {
                                return {
                                    ...item,
                                    significado: data.significado,
                                    exemplo_uso: data.exemplo_uso || item.exemplo_uso,
                                    tipo: data.tipo || item.tipo,
                                    is_enriquecido: true
                                };
                            }
                            return item;
                        }));
                    }}
                    onToast={showToast}
                    isLight={isLight}
                />
            )}

            {/* Bloco de Notas Retrátil do Compositor e Campo de Referência */}
            <LyricalNotepad
                isOpen={notepadOpen}
                onToggle={() => setNotepadOpen(!notepadOpen)}
                draftText={draftText}
                onDraftChange={handleDraftChange}
                initialFolders={labhitsFolders}
                isAuthenticated={!!auth?.user}
                onToast={showToast}
                isLight={isLight}
                inDashboard={!isPublic && !!auth?.user}
                sidePosition={notepadSide}
                onSidePositionChange={handleNotepadSideChange}
                referenceOpen={referenceOpen}
                onReferenceOpenChange={handleReferenceOpenChange}
            />

            {/* Toast Notificação Flutuante */}
            {toastMessage && (
                <div className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200 ${
                    isLight 
                        ? 'bg-white border border-emerald-500/40 text-slate-900 shadow-slate-300' 
                        : 'bg-slate-900 border border-amber-500/50 text-white shadow-black'
                }`}>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span>{toastMessage}</span>
                </div>
            )}
        </div>
    );
};

    // Se estiver no contexto autenticado do Escritório Virtual:
    if (!isPublic && auth?.user) {
        return (
            <AuthenticatedLayout 
                user={auth.user}
                header="Top Rimas"
                headerSubtitle="DICIONÁRIO DE RIMAS, SINÔNIMOS E MÉTRICA POÉTICA"
            >
                <Head>
                    <title>TopRimas - Dicionário de Rimas, Sinônimos e Métrica Poética</title>
                    <link rel="icon" type="image/png" href="/images/ferramentas/favicon.png" />
                    <link rel="shortcut icon" href="/images/ferramentas/favicon.png" />
                </Head>
                <div 
                    className="w-full text-slate-800 font-sans pb-12 transition-all duration-300 ease-in-out"
                    style={pageShiftStyle}
                >
                    {renderToolContent(true)}
                </div>
            </AuthenticatedLayout>
        );
    }

    // Se for rota pública ({dominio}/top-rimas):
    return (
        <div className="min-h-screen bg-[#0d0d12] text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950 overflow-x-clip">
            <Head>
                <title>TopRimas — Dicionário de Rimas e Métrica Musical | Compositor.top</title>
                <link rel="icon" type="image/png" href="/images/ferramentas/favicon.png" />
                <link rel="shortcut icon" href="/images/ferramentas/favicon.png" />
                <meta name="description" content="Dicionário inteligente de rimas perfeitas, ricas e métrica poética para compositores. Escreva letras marcantes com análise silábica no Bloco do Compositor." />
                <meta property="og:site_name" content="TopRimas • Compositor.top" />
                <meta property="og:title" content="TopRimas — Dicionário de Rimas e Métrica Musical" />
                <meta property="og:description" content="Dicionário inteligente de rimas perfeitas, ricas e métrica poética para compositores. Escreva letras marcantes com análise silábica no Bloco do Compositor." />
                <meta property="og:type" content="website" />
                <meta property="og:image" content="/images/ferramentas/og-toprimas.png" />
                <meta property="og:image:width" content="1200" />
                <meta property="og:image:height" content="630" />
                <meta property="og:image:type" content="image/png" />
                <link rel="image_src" href="/images/ferramentas/og-toprimas.png" />
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content="TopRimas — Dicionário de Rimas e Métrica Musical" />
                <meta name="twitter:description" content="Dicionário inteligente de rimas perfeitas, ricas e métrica poética para compositores. Escreva letras marcantes com análise silábica no Bloco do Compositor." />
                <meta name="twitter:image" content="/images/ferramentas/og-toprimas.png" />
            </Head>

            {/* Conteúdo com Deslocamento Lateral Suave para Manter Todos os Elementos 100% Visíveis */}
            <div 
                className="min-h-screen flex flex-col flex-1 transition-all duration-300 ease-in-out"
                style={pageShiftStyle}
            >
                {/* Header Público Fixo no Topo com PurpuraAnimatedLogo e Botões Oficiais */}
                <header className="sticky top-0 z-50 w-full bg-[#070913]/90 backdrop-blur-xl border-b border-white/[0.08] transition-all duration-300 shadow-md shadow-black/30">
                <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 transition-all duration-300 ${
                    isScrolled ? 'h-16 sm:h-20' : 'h-20'
                }`}>
                    {/* Logo Oficial com Pontos Lilases Animados + Logo da Ferramenta (exibida apenas após scroll) */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <Link href="/" className="flex items-center group">
                            <PurpuraAnimatedLogo className="h-8 sm:h-10 w-auto object-contain transition-transform group-hover:scale-105 shrink-0" />
                        </Link>

                        {/* Logo TopRimas na Top Bar: Oculta no topo, reduzida e posicionada ao scrollar para baixo */}
                        <div 
                            className={`flex items-center transition-all duration-300 ease-out overflow-hidden ${
                                isScrolled 
                                    ? 'opacity-100 max-w-[200px] scale-100 translate-x-0 pl-2.5 sm:pl-3 border-l border-white/10 pointer-events-auto' 
                                    : 'opacity-0 max-w-0 scale-75 -translate-x-3 pl-0 border-l-0 border-transparent pointer-events-none'
                            }`}
                        >
                            <Link 
                                href="/top-rimas" 
                                onClick={(e) => {
                                    if (window.scrollY > 0) {
                                        e.preventDefault();
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }
                                }}
                                className="flex items-center group/logo py-1 cursor-pointer"
                                title="Voltar ao topo"
                            >
                                <img 
                                    src="/images/ferramentas/logo-toprimas-white.svg" 
                                    alt="Top Rimas" 
                                    className="h-6 sm:h-7 w-auto object-contain transition-transform duration-200 group-hover/logo:scale-105" 
                                />
                            </Link>
                        </div>
                    </div>

                    {/* Botões Direitos (Login / Criar Conta Gratuita / Escritório Virtual) */}
                    <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                        {auth?.user ? (
                            <div className="flex items-center gap-2 sm:gap-3">
                                {/* Foto ou avatar do usuário */}
                                <div className="flex items-center shrink-0">
                                    {auth.user.profile_photo_url ? (
                                        <img
                                            src={auth.user.profile_photo_url}
                                            alt={auth.user.name || 'Usuário'}
                                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border-2 border-indigo-500/50 shadow-md shadow-indigo-500/20"
                                        />
                                    ) : (
                                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-black text-xs flex items-center justify-center border-2 border-indigo-500/40 shadow-sm uppercase">
                                            {auth.user.name ? auth.user.name.charAt(0) : 'U'}
                                        </div>
                                    )}
                                </div>

                                <Link
                                    href="/escritorio-virtual"
                                    className="px-3 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 sm:gap-2 transition-all transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                                >
                                    <Radio className="w-3.5 h-3.5 shrink-0" />
                                    <span>
                                        <span className="hidden sm:inline">Escritório Virtual</span>
                                        <span className="inline sm:hidden">Escritório</span>
                                    </span>
                                </Link>
                                <Link
                                    href="/logout"
                                    method="post"
                                    as="button"
                                    title="Sair da conta"
                                    className="p-1.5 sm:p-2 text-slate-400 hover:text-red-400 transition-colors flex items-center justify-center rounded-lg hover:bg-white/[0.05] shrink-0"
                                >
                                    <LogOut className="w-4 h-4" />
                                </Link>
                            </div>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="px-2.5 sm:px-4 py-2 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                    Entrar
                                </Link>
                                <Link
                                    href="/login?tab=register"
                                    className="relative group px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:via-purple-500 hover:to-pink-500 text-white text-xs font-extrabold shadow-lg shadow-purple-600/30 border border-white/15 flex items-center gap-1.5 sm:gap-2 transition-all transform hover:-translate-y-0.5 active:scale-95 cursor-pointer shrink-0 whitespace-nowrap overflow-hidden"
                                >
                                    {/* Efeito luminoso de brilho sobre o botão */}
                                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

                                    {/* Ícone Atraente com micro-badge reluzente */}
                                    <span className="relative flex items-center justify-center w-5 h-5 rounded-lg bg-white/20 shadow-inner shrink-0 group-hover:scale-110 group-hover:rotate-6 transition-transform">
                                        <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300/40 drop-shadow-[0_0_6px_rgba(252,211,77,0.7)]" />
                                    </span>

                                    {/* Texto adaptável em linha única */}
                                    <span className="tracking-tight whitespace-nowrap">
                                        Criar Conta<span className="hidden sm:inline"> Gratuita</span>
                                    </span>
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* Conteúdo Principal */}
            <main className="flex-1 px-4 sm:px-6 pt-6 sm:pt-8">
                {renderToolContent()}
            </main>

            {/* Rodapé Público */}
            <footer className="border-t border-white/10 bg-black/40 py-8 px-4 text-center text-xs text-slate-400 space-y-2">
                <p>© {new Date().getFullYear()} Compositor.top — O ecossistema definitivo para compositores e produtores musicais.</p>
                <p className="text-[11px] text-slate-400">
                    Processamento fonético, poético e léxico 100% autônomo.
                </p>
            </footer>
            </div>

            {/* Modal de Autenticação Unificado da Home */}
            {showAuthModal && (
                <AuthCard
                    mode="modal"
                    onClose={() => setShowAuthModal(false)}
                    initialView={authModalView}
                />
            )}
        </div>
    );
}

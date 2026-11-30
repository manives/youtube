import React, { useState, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    Music, 
    Play, 
    Pause, 
    Users, 
    Sparkles, 
    ChevronRight, 
    ChevronLeft,
    Disc3, 
    Headphones,
    SlidersHorizontal,
    Share2,
    ExternalLink,
    ShieldCheck,
    Eye
} from 'lucide-react';

export default function ProjectLanding({ project, composers = [], tracks = [], stats = {} }) {
    const [currentPlayingId, setCurrentPlayingId] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef(new Audio());

    const handlePlayPause = (track) => {
        const audioUrl = track.audio_file ? `/storage/${track.audio_file}` : track.url;
        if (!audioUrl) return;

        if (currentPlayingId === track.id) {
            if (isPlaying) {
                audioRef.current.pause();
                setIsPlaying(false);
            } else {
                audioRef.current.play();
                setIsPlaying(true);
            }
        } else {
            audioRef.current.src = audioUrl;
            audioRef.current.play();
            setCurrentPlayingId(track.id);
            setIsPlaying(true);
        }
    };

    audioRef.current.onended = () => {
        setIsPlaying(false);
        setCurrentPlayingId(null);
    };

    // Obter artes ativas do carrossel/slider do projeto com seus links de destino
    const activeSliderArts = Array.isArray(project.arts)
        ? project.arts.filter(a => a.is_active_in_slider).map(a => ({
            url: a.art_url,
            link_url: a.link_url || null,
        }))
        : [];

    const banners = activeSliderArts.length > 0
        ? activeSliderArts
        : ((Array.isArray(project.banner_images) && project.banner_images.length > 0)
            ? project.banner_images.map(url => ({ url, link_url: null }))
            : (project.banner ? [{ url: `/storage/${project.banner}`, link_url: null }] : []));

    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

    React.useEffect(() => {
        if (banners.length <= 1) return;
        const interval = setInterval(() => {
            setCurrentSlideIndex(prev => (prev + 1) % banners.length);
        }, 6000);
        return () => clearInterval(interval);
    }, [banners.length]);

    const isFullWidth = project.hero_banner_width === 'full';
    const desktopHeight = project.hero_banner_height_desktop || 520;
    const showOverlay = project.hero_show_overlay !== undefined && project.hero_show_overlay !== null
        ? Boolean(project.hero_show_overlay)
        : true;
    const showHeroContent = project.hero_show_content !== undefined && project.hero_show_content !== null
        ? Boolean(project.hero_show_content)
        : true;
    const showStats = project.hero_show_stats !== undefined && project.hero_show_stats !== null
        ? Boolean(project.hero_show_stats)
        : true;
    const overlayColor = project.banner_overlay_color || '#000000';
    const overlayOpacity = (project.banner_overlay_opacity !== undefined && project.banner_overlay_opacity !== null)
        ? Number(project.banner_overlay_opacity) / 100
        : 0.5;

    const statsPosition = project.stats_position || 'bottom';

    // Barra de Estatísticas Flutuante no Estilo da Imagem 4
    const renderStatsBar = () => {
        if (!showStats) return null;

        return (
            <div 
                className={`w-full flex items-center justify-center relative z-20 ${
                    statsPosition === 'top' 
                        ? 'order-first mb-6' 
                        : (statsPosition === 'center' ? 'my-6' : 'mt-8 sm:mt-12')
                }`}
            >
                <style dangerouslySetInnerHTML={{
                    __html: `
                        .stats-floating-pill {
                            margin-top: ${project.stats_margin_top_mobile ?? 0}px;
                            margin-bottom: ${project.stats_margin_bottom_mobile ?? 0}px;
                        }
                        @media (min-width: 640px) {
                            .stats-floating-pill {
                                margin-top: ${project.stats_margin_top_desktop ?? 0}px;
                                margin-bottom: ${project.stats_margin_bottom_desktop ?? 0}px;
                            }
                        }
                    `
                }} />
                <div className="stats-floating-pill inline-flex items-center gap-2.5 sm:gap-5 px-5 sm:px-8 py-3 rounded-full bg-slate-950/85 border border-slate-800/90 backdrop-blur-xl shadow-2xl text-xs sm:text-sm font-black flex-wrap justify-center">
                    <div className="flex items-center gap-1.5 text-emerald-400">
                        <Music className="w-4 h-4" />
                        <span>{stats.total_tracks ?? tracks.length ?? 4} Músicas</span>
                    </div>
                    <span className="text-slate-700 hidden sm:inline">•</span>
                    <div className="flex items-center gap-1.5 text-indigo-400">
                        <Users className="w-4 h-4" />
                        <span>{stats.total_composers ?? composers.length ?? 55} Compositores</span>
                    </div>
                    <span className="text-slate-700 hidden sm:inline">•</span>
                    <div className="flex items-center gap-1.5 text-sky-400">
                        <Headphones className="w-4 h-4" />
                        <span>{stats.month_plays ?? 445} Audições Mês</span>
                    </div>
                    <span className="text-slate-700 hidden sm:inline">•</span>
                    <div className="flex items-center gap-1.5 text-amber-400">
                        <Eye className="w-4 h-4" />
                        <span>{stats.daily_views ?? 488} Views Dia</span>
                    </div>
                    <span className="text-slate-700 hidden sm:inline">•</span>
                    <div className="flex items-center gap-1.5 text-emerald-400">
                        <ShieldCheck className="w-4 h-4" />
                        <span>{stats.licenciamentos ?? 55} Licenciamentos</span>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white font-sans">
            <Head title={`${project.name} | Plataforma de Projetos Musicais`} />

            {/* Header / Navbar */}
            <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        {project.logo_horizontal ? (
                            <img 
                                src={`/storage/${project.logo_horizontal}`} 
                                alt={project.name} 
                                className="h-10 w-auto object-contain"
                            />
                        ) : project.logo ? (
                            <img 
                                src={`/storage/${project.logo}`} 
                                alt={project.name} 
                                className="h-10 w-auto object-contain"
                            />
                        ) : (
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-black text-white text-lg shadow-lg shadow-indigo-600/30">
                                    {project.name.substring(0, 1).toUpperCase()}
                                </div>
                                <span className="text-lg font-black tracking-tight text-white hidden sm:inline-block">
                                    {project.name}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            href={`/${project.slug}/vitrinemusical`}
                            className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 font-black text-xs px-4 py-2 rounded-full border border-indigo-500/40 transition-all flex items-center gap-1.5"
                        >
                            <Headphones className="w-3.5 h-3.5" />
                            Vitrine Musical
                        </Link>
                        <Link
                            href={`/${project.slug}/login`}
                            className="text-xs font-bold text-slate-300 hover:text-white px-4 py-2 rounded-full transition-colors"
                        >
                            Entrar
                        </Link>
                        <Link
                            href="/register"
                            className="bg-white hover:bg-slate-100 text-slate-950 font-black text-xs px-5 py-2.5 rounded-full shadow-md transition-all active:scale-95"
                        >
                            Cadastrar-se
                        </Link>
                    </div>
                </div>
            </header>

            {/* Container Principal do Hero: Full Width ou Grid do Sistema (max-w-7xl) */}
            <div className={isFullWidth ? 'w-full px-0 py-0' : 'w-full max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 py-0 sm:py-6'}>
                {/* Hero Section com Slider Carrossel Panorâmico */}
                <section 
                    className={`relative overflow-hidden w-full hero-dynamic-height ${
                        isFullWidth 
                            ? 'rounded-none border-0' 
                            : 'rounded-none sm:rounded-3xl border-0 sm:border border-slate-800/80 shadow-2xl'
                    } ${
                        showHeroContent 
                            ? 'min-h-[100dvh] sm:min-h-0 flex items-center py-12 sm:py-0' 
                            : 'h-[100dvh] sm:h-auto flex items-end justify-center pb-6'
                    }`}
                    style={{
                        '--hero-desktop-h': `${desktopHeight}px`
                    }}
                >
                    <style dangerouslySetInnerHTML={{
                        __html: `
                            @media (min-width: 640px) {
                                .hero-dynamic-height {
                                    height: ${desktopHeight}px !important;
                                    min-height: ${desktopHeight}px !important;
                                }
                            }
                        `
                    }} />
                    {/* Background Slider Carrossel */}
                    {banners.length > 0 && (
                        <div className="absolute inset-0 z-0 overflow-hidden">
                            {banners.map((bannerItem, idx) => {
                                const isCurrent = idx === currentSlideIndex;
                                const content = (
                                    <img
                                        src={bannerItem.url}
                                        alt={`Banner ${idx + 1}`}
                                        className={`w-full h-full object-cover ${showHeroContent ? 'transform scale-105' : ''}`}
                                        style={{
                                            animation: (showHeroContent && isCurrent) ? 'kenburns 12s ease-out infinite alternate' : 'none'
                                        }}
                                    />
                                );

                                return (
                                    <div
                                        key={idx}
                                        className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                                            isCurrent ? 'opacity-100' : 'opacity-0 pointer-events-none'
                                        }`}
                                    >
                                        {bannerItem.link_url && !showHeroContent ? (
                                            <a
                                                href={bannerItem.link_url}
                                                target={bannerItem.link_url.startsWith('http') ? '_blank' : '_self'}
                                                rel="noopener noreferrer"
                                                className="block w-full h-full cursor-pointer group"
                                                title="Clique para acessar o link deste banner"
                                            >
                                                {content}
                                            </a>
                                        ) : (
                                            content
                                        )}
                                    </div>
                                );
                            })}

                            {/* Overlay Personalizado do Projeto (Apenas se a película estiver ativada) */}
                            {showOverlay && (
                                <>
                                    <div
                                        className="absolute inset-0 transition-all z-[1] pointer-events-none"
                                        style={{
                                            backgroundColor: overlayColor,
                                            opacity: overlayOpacity
                                        }}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-slate-950/70 z-[2] pointer-events-none" />
                                </>
                            )}

                            {/* Controles de Navegação Anterior / Próximo no Banner */}
                            {banners.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setCurrentSlideIndex(prev => (prev === 0 ? banners.length - 1 : prev - 1));
                                        }}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-all z-20 cursor-pointer shadow-lg active:scale-95"
                                        title="Banner Anterior"
                                    >
                                        <ChevronLeft className="w-5 h-5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setCurrentSlideIndex(prev => (prev + 1) % banners.length);
                                        }}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-md transition-all z-20 cursor-pointer shadow-lg active:scale-95"
                                        title="Próximo Banner"
                                    >
                                        <ChevronRight className="w-5 h-5" />
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    {/* Background Glows Fallback se não houver banner */}
                    {banners.length === 0 && (
                        <>
                            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-indigo-600/20 blur-[140px] rounded-full pointer-events-none"></div>
                            <div className="absolute top-1/3 right-10 w-[400px] h-[250px] bg-purple-600/15 blur-[120px] rounded-full pointer-events-none"></div>
                        </>
                    )}

                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full flex flex-col items-center">
                        {/* Se posição for TOP, renderiza a barra no topo */}
                        {statsPosition === 'top' && renderStatsBar()}

                        {showHeroContent ? (
                            <div className="text-center max-w-3xl mx-auto space-y-6 w-full">
                                <div className="inline-flex items-center gap-2 bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 px-4 py-1.5 rounded-full text-xs font-black tracking-wide uppercase shadow-sm backdrop-blur-md">
                                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                                    Hub Musical & Vitrine Oficial
                                </div>

                                <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight drop-shadow-md">
                                    {project.hero_title || project.name}
                                </h1>

                                {/* Se posição for CENTER, renderiza a barra no centro */}
                                {statsPosition === 'center' && renderStatsBar()}

                                <p className="text-base sm:text-lg text-slate-200 font-medium leading-relaxed drop-shadow-sm max-w-2xl mx-auto">
                                    {project.hero_description || project.description || 'Conectando os maiores compositores e obras exclusivas em um ecossistema musical de alto nível.'}
                                </p>

                                <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                                    <Link
                                        href={`/${project.slug}/vitrinemusical`}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm px-8 py-4 rounded-full shadow-xl shadow-indigo-600/30 transition-all hover:scale-105 active:scale-95"
                                    >
                                        <Headphones className="w-4 h-4" />
                                        Acessar Vitrine Musical Completa
                                    </Link>
                                    <Link
                                        href={`/${project.slug}/login`}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-800 font-bold text-sm px-8 py-4 rounded-full transition-all hover:border-slate-700 backdrop-blur-md"
                                    >
                                        Área de Membros
                                        <ChevronRight className="w-4 h-4" />
                                    </Link>
                                </div>

                                {/* Indicadores de Slide do Hero se houver mais de 1 banner */}
                                {banners.length > 1 && (
                                    <div className="flex items-center justify-center gap-2 pt-2">
                                        {banners.map((_, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => setCurrentSlideIndex(idx)}
                                                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                                    idx === currentSlideIndex ? 'w-8 bg-indigo-500' : 'w-2 bg-white/40'
                                                }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* Modo Banner Limpo: apenas controles de slider discretos se houver mais de 1 arte */
                            banners.length > 1 && (
                                <div className="flex items-center justify-center gap-2 pt-2">
                                    {banners.map((bannerItem, idx) => (
                                        <button
                                            key={idx}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setCurrentSlideIndex(idx);
                                            }}
                                            className={`h-2 rounded-full transition-all cursor-pointer shadow-lg ${
                                                idx === currentSlideIndex ? 'w-10 bg-white shadow-white/30' : 'w-2.5 bg-white/50 hover:bg-white/80'
                                            }`}
                                        />
                                    ))}
                                </div>
                            )
                        )}

                        {/* Se posição for BOTTOM (padrão) ou se estiver no modo banner limpo e não for top */}
                        {(statsPosition === 'bottom' || (!showHeroContent && statsPosition !== 'top')) && renderStatsBar()}
                    </div>
                </section>
            </div>

            {/* Músicas do Projeto */}
            <section id="musicas" className="py-16 bg-slate-900/40 border-t border-slate-900">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                        <div>
                            <div className="flex items-center gap-2 text-indigo-400 text-xs font-black uppercase tracking-widest mb-1.5">
                                <Disc3 className="w-4 h-4 animate-spin" style={{ animationDuration: '6s' }} />
                                Catálogo Exclusivo
                            </div>
                            <h2 className="text-2xl sm:text-3xl font-black text-white">Músicas Vinculadas</h2>
                        </div>
                        <div className="flex items-center gap-3">
                            <Link
                                href={`/${project.slug}/vitrinemusical`}
                                className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider bg-indigo-500/10 px-4 py-2 rounded-full border border-indigo-500/20"
                            >
                                <Headphones className="w-3.5 h-3.5" />
                                Ver Vitrine Completa
                                <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    </div>

                    {tracks.length === 0 ? (
                        <div className="text-center py-16 bg-slate-900/30 rounded-3xl border border-dashed border-slate-800 p-8">
                            <Music className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                            <h3 className="text-base font-bold text-slate-300">Nenhuma música vinculada no momento</h3>
                            <p className="text-xs text-slate-500 mt-1">As faixas adicionadas ao projeto por administradores serão exibidas aqui.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {tracks.map((track) => {
                                const isCurrent = currentPlayingId === track.id;
                                return (
                                    <div 
                                        key={track.id}
                                        className={`rounded-3xl border transition-all p-5 backdrop-blur-md flex flex-col justify-between ${
                                            isCurrent 
                                                ? 'bg-indigo-950/40 border-indigo-500/50 shadow-xl shadow-indigo-500/10' 
                                                : 'bg-slate-900/50 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/80'
                                        }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-16 h-16 rounded-2xl bg-slate-800 overflow-hidden relative flex-shrink-0 flex items-center justify-center border border-slate-700/60 shadow-inner">
                                                {track.cover_image ? (
                                                    <img 
                                                        src={`/storage/${track.cover_image}`} 
                                                        alt="" 
                                                        className="w-full h-full object-cover" 
                                                    />
                                                ) : (
                                                    <Music className="w-7 h-7 text-indigo-400" />
                                                )}
                                                
                                                <button
                                                    onClick={() => handlePlayPause(track)}
                                                    className={`absolute inset-0 flex items-center justify-center transition-all ${
                                                        isCurrent ? 'bg-indigo-600/80 opacity-100' : 'bg-slate-950/60 opacity-0 hover:opacity-100'
                                                    }`}
                                                >
                                                    {isCurrent && isPlaying ? (
                                                        <Pause className="w-6 h-6 text-white fill-current" />
                                                    ) : (
                                                        <Play className="w-6 h-6 text-white fill-current ml-0.5" />
                                                    )}
                                                </button>
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold text-sm text-white truncate">{track.title}</h4>
                                                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                                    {track.composers && Array.isArray(track.composers) 
                                                        ? track.composers.map(c => c.name || c).join(', ')
                                                        : (track.uploader?.name || 'Compositor')}
                                                </p>
                                                {track.category && (
                                                    <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[9px] font-black uppercase">
                                                        {track.category.name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-end">
                                            <Link
                                                href={`/${project.slug}/vitrinemusical`}
                                                className="text-[10px] font-black uppercase text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
                                            >
                                                Ouvir na Vitrine <ChevronRight className="w-3 h-3" />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Seção Sobre o Projeto */}
            {(project.about_title || project.about_description) && (
                <section className="py-20 border-t border-slate-900 bg-slate-950/60">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
                        <div className="inline-flex items-center gap-2 text-indigo-400 text-xs font-black uppercase tracking-widest bg-indigo-500/10 px-4 py-1.5 rounded-full border border-indigo-500/20">
                            <Sparkles className="w-3.5 h-3.5" />
                            {project.about_subtitle || 'Nossa Proposta'}
                        </div>
                        <h2 className="text-3xl sm:text-4xl font-black text-white">
                            {project.about_title || `Sobre o Projeto ${project.name}`}
                        </h2>
                        <div className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl mx-auto whitespace-pre-line font-medium">
                            {project.about_description}
                        </div>
                    </div>
                </section>
            )}

            {/* Compositores do Projeto */}
            <section className="py-16 border-t border-slate-900">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                        <div>
                            <div className="flex items-center gap-2 text-purple-400 text-xs font-black uppercase tracking-widest mb-1.5">
                                <Users className="w-4 h-4" />
                                Time & Parceiros
                            </div>
                            <h2 className="text-2xl sm:text-3xl font-black text-white">Compositores Membros</h2>
                        </div>
                        <span className="text-xs font-bold text-slate-400">
                            {composers.length} compositor{composers.length === 1 ? '' : 'es'}
                        </span>
                    </div>

                    {composers.length === 0 ? (
                        <div className="text-center py-16 bg-slate-900/30 rounded-3xl border border-dashed border-slate-800 p-8">
                            <Users className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                            <h3 className="text-base font-bold text-slate-300">Nenhum compositor associado ainda</h3>
                            <p className="text-xs text-slate-500 mt-1">Os compositores adicionados pela administração aparecerão nesta seção.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                            {composers.map((composer) => (
                                <div 
                                    key={composer.id}
                                    className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-5 text-center flex flex-col items-center hover:border-slate-700 transition-all group"
                                >
                                    <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-800 border-2 border-indigo-500/30 group-hover:border-indigo-500 transition-all mb-3 flex items-center justify-center">
                                        {composer.profile_photo ? (
                                            <img 
                                                src={`/storage/${composer.profile_photo}`} 
                                                alt="" 
                                                className="w-full h-full object-cover" 
                                            />
                                        ) : (
                                            <span className="text-indigo-300 font-black text-lg">
                                                {composer.name?.substring(0, 2).toUpperCase()}
                                            </span>
                                        )}
                                    </div>
                                    <h4 className="font-bold text-xs text-white truncate w-full">
                                        {composer.nome_artistico || composer.name}
                                    </h4>
                                    <span className="text-[9px] uppercase font-black tracking-wider text-slate-500 mt-1">
                                        Compositor
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* CTA Final para a Vitrine */}
            <section className="py-20 border-t border-slate-900 bg-gradient-to-b from-slate-950 to-indigo-950/30">
                <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
                    <h2 className="text-3xl sm:text-5xl font-black text-white">
                        Pronto para ouvir as melhores canções?
                    </h2>
                    <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto">
                        Acesse a vitrine virtual exclusiva do projeto {project.name}, ouça prévias e refrões, e encontre o próximo hit para o seu repertório.
                    </p>
                    <div className="pt-2">
                        <Link
                            href={`/${project.slug}/vitrinemusical`}
                            className="inline-flex items-center gap-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black text-sm px-10 py-5 rounded-full shadow-2xl shadow-indigo-600/40 transition-all hover:scale-105 active:scale-95"
                        >
                            <Headphones className="w-5 h-5" />
                            Acessar Vitrine Musical Agora
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-slate-950 border-t border-slate-900 py-12">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-3">
                        <span className="font-black text-lg text-white">{project.name}</span>
                        <span className="text-xs text-slate-500 font-medium">© {new Date().getFullYear()} — Todos os direitos reservados.</span>
                    </div>
                    <div className="flex items-center gap-6 text-xs text-slate-400 font-bold">
                        <Link href={`/${project.slug}/vitrinemusical`} className="hover:text-white transition-colors">Vitrine Musical</Link>
                        <Link href={`/${project.slug}/login`} className="hover:text-white transition-colors">Entrar</Link>
                        <Link href="/" className="hover:text-white transition-colors">Compositor Top</Link>
                        <Link href="/termos-de-uso" className="hover:text-white transition-colors">Termos</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}

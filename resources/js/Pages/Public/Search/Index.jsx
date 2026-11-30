import { useState, useCallback, useRef, useEffect } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { getBrowserSessionId } from '@/utils/browserSession';

// ─── CONSTANTES DE FILTRO ────────────────────────────────────────────────────
const DURATION_OPTIONS = [
    { value: '', label: 'Qualquer duração' },
    { value: 'short', label: '< 1 min (Curta)', icon: '⚡' },
    { value: 'medium', label: '1 – 1.5 min (Média)', icon: '🎵' },
    { value: 'long', label: '> 1.5 min (Longa)', icon: '🎶' },
];

const MOOD_OPTIONS = [
    { value: '', label: 'Qualquer mood' },
    { value: 'Alegre', label: 'Alegre', emoji: '😄' },
    { value: 'Romântica', label: 'Romântica', emoji: '💕' },
    { value: 'Melancólica', label: 'Melancólica', emoji: '😢' },
    { value: 'Épica', label: 'Épica', emoji: '🦅' },
    { value: 'Sofrença', label: 'Sofrença', emoji: '💔' },
    { value: 'Balada', label: 'Balada', emoji: '🌙' },
    { value: 'Festa', label: 'Festa', emoji: '🎉' },
];

const ENERGY_OPTIONS = [
    { value: '', label: 'Qualquer energia' },
    { value: 'Alta', label: 'Alta (Explosiva)', icon: '🔥' },
    { value: 'Baixa', label: 'Baixa (Intimista)', icon: '🕯️' },
];

const VOCAL_OPTIONS = [
    { value: 'Masculina', label: 'Masculina', icon: '🎤' },
    { value: 'Feminina', label: 'Feminina', icon: '🎙️' },
    { value: 'Dueto', label: 'Dueto', icon: '👥' },
    { value: 'Grupo', label: 'Grupo', icon: '🎶' },
    { value: 'Coral', label: 'Coral', icon: '🎼' },
    { value: 'Infantil', label: 'Infantil', icon: '👶' },
    { value: 'Falada', label: 'Falada', icon: '🗣️' },
];

const COMPLEXITY_OPTIONS = [
    { value: 'Baixa', label: 'Simples / Baixa', icon: '✨' },
    { value: 'Média', label: 'Média', icon: '📝' },
    { value: 'Alta', label: 'Poética / Alta', icon: '📖' },
];

const CHORUS_OPTIONS = [
    { value: '', label: 'Qualquer tamanho' },
    { value: 'small', label: 'Refrão Pequeno', icon: '▪' },
    { value: 'medium', label: 'Refrão Médio', icon: '▫' },
    { value: 'large', label: 'Refrão Longo', icon: '⬜' },
];

const LICENSING_OPTIONS = [
    { value: '', label: 'Todas as músicas' },
    { value: 'virgin', label: 'Nunca Licenciadas', icon: '⭐' },
    { value: 'licensed', label: 'Já Licenciadas', icon: '🏆' },
];

const SORT_OPTIONS = [
    { value: 'recent', label: 'Mais Recentes' },
    { value: 'popular', label: 'Mais Populares' },
    { value: 'az', label: 'A → Z' },
];

// ─── HELPER: formata segundos para m:ss ──────────────────────────────────────
function formatDuration(seconds) {
    if (!seconds) return '--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}

// ─── COMPONENTE: Mini Player de Áudio ────────────────────────────────────────
function MiniPlayer({ track, isPlaying, onToggle }) {
    const barCount = 5;
    return (
        <button
            id={`play-btn-${track.id}`}
            onClick={onToggle}
            disabled={!track.audio_url}
            className="flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 active:scale-90"
            style={{
                background: isPlaying
                    ? 'linear-gradient(135deg, #f43f5e, #e11d48)'
                    : 'rgba(255,255,255,0.12)',
                boxShadow: isPlaying ? '0 0 20px rgba(244,63,94,0.5)' : 'none',
            }}
            title={track.audio_url ? (isPlaying ? 'Pausar' : 'Ouvir prévia') : 'Sem áudio disponível'}
        >
            {isPlaying ? (
                <span className="flex gap-[2px] items-end h-4">
                    {Array.from({ length: barCount }).map((_, i) => (
                        <span
                            key={i}
                            className="w-[3px] rounded-full bg-white"
                            style={{
                                animation: `equalizer 0.8s ease-in-out infinite alternate`,
                                animationDelay: `${i * 0.12}s`,
                                minHeight: '4px',
                            }}
                        />
                    ))}
                </span>
            ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-white translate-x-px">
                    <path d="M8 5v14l11-7z" />
                </svg>
            )}
        </button>
    );
}

// ─── COMPONENTE: Card de Música ───────────────────────────────────────────────
function TrackCard({ track, playingId, onPlay }) {
    const isPlaying = playingId === track.id;
    const isVirgin = track.external_releases_count === 0;

    return (
        <div
            id={`track-card-${track.id}`}
            className="group relative rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
            {/* Capa */}
            <div className="relative aspect-square w-full bg-gradient-to-br from-slate-800 to-slate-900 overflow-hidden">
                {track.cover_url ? (
                    <img src={track.cover_url} alt={track.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="w-16 h-16 text-slate-600">
                            <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" />
                            <line x1="12" y1="3" x2="12" y2="9" /><line x1="12" y1="15" x2="12" y2="21" />
                            <line x1="3" y1="12" x2="9" y2="12" /><line x1="15" y1="12" x2="21" y2="12" />
                        </svg>
                    </div>
                )}
                {/* Overlay play */}
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                    <MiniPlayer track={track} isPlaying={isPlaying} onToggle={() => onPlay(track)} />
                </div>
                {/* Badges */}
                <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
                    {isVirgin && (
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500 text-white shadow">
                            Inédita
                        </span>
                    )}
                    {track.is_featured && (
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400 text-black shadow">
                            ⭐ Destaque
                        </span>
                    )}
                </div>
                {/* Duração */}
                <span className="absolute bottom-2 right-2 text-[10px] font-mono bg-black/60 text-white px-1.5 py-0.5 rounded">
                    {formatDuration(track.duration)}
                </span>
            </div>

            {/* Info */}
            <div className="p-3">
                <h3 className="font-bold text-white text-sm truncate leading-tight" title={track.title}>
                    {track.title}
                </h3>
                {track.uploader && (
                    <p className="text-xs text-white/50 mt-0.5 truncate">{track.uploader.name}</p>
                )}
                {track.category && (
                    <span
                        className="inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                        style={{
                            background: `${track.category.color || '#6366f1'}22`,
                            color: track.category.color || '#818cf8',
                            border: `1px solid ${track.category.color || '#6366f1'}44`,
                        }}
                    >
                        {track.category.name}
                    </span>
                )}

                {/* Indicadores IA */}
                {track.indicator && (
                    <div className="mt-2 flex gap-1 flex-wrap">
                        {track.indicator.mood && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/8 text-white/60">
                                {MOOD_OPTIONS.find(m => m.value === track.indicator.mood)?.emoji} {track.indicator.mood}
                            </span>
                        )}
                        {track.indicator.energy && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/8 text-white/60">
                                {track.indicator.energy === 'Alta' ? '🔥' : '🕯️'} {track.indicator.energy}
                            </span>
                        )}
                        {track.metadata?.vocal_genders?.length > 0 && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/8 text-white/60">
                                🎤 {track.metadata.vocal_genders.join(', ')}
                            </span>
                        )}
                    </div>
                )}

                {/* Plays */}
                <div className="mt-2 flex items-center justify-between">
                    <span className="text-[10px] text-white/30 flex items-center gap-1">
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3"><path d="M8 5v14l11-7z" /></svg>
                        {track.play_count ?? 0}
                    </span>
                    <MiniPlayer track={track} isPlaying={isPlaying} onToggle={() => onPlay(track)} />
                </div>
            </div>
        </div>
    );
}

// ─── COMPONENTE: Chip de Filtro ───────────────────────────────────────────────
function FilterChip({ label, active, onClick }) {
    return (
        <button
            onClick={onClick}
            className={`text-xs px-3 py-1.5 rounded-full font-semibold transition-all duration-150 whitespace-nowrap ${
                active
                    ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                    : 'bg-white/8 text-white/60 hover:bg-white/15 hover:text-white'
            }`}
        >
            {label}
        </button>
    );
}

// ─── COMPONENTE: Seção de Filtro ──────────────────────────────────────────────
function FilterSection({ title, children }) {
    const [open, setOpen] = useState(true);
    return (
        <div className="border-b border-white/8 pb-4 mb-4 last:border-0 last:pb-0 last:mb-0">
            <button
                onClick={() => setOpen(o => !o)}
                className="flex items-center justify-between w-full text-left mb-3"
            >
                <span className="text-xs font-black uppercase tracking-widest text-white/40">{title}</span>
                <svg
                    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    className={`w-3.5 h-3.5 text-white/30 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>
            {open && <div className="flex flex-wrap gap-2">{children}</div>}
        </div>
    );
}

const MOOD_CATEGORIES = [
    {
        name: 'Positivos',
        moods: [
            { key: 'alegre', label: 'Alegre', icon: '😄' },
            { key: 'animado', label: 'Animado', icon: '🎉' },
            { key: 'inspirador', label: 'Inspirador', icon: '✨' },
            { key: 'motivacional', label: 'Motivacional', icon: '💪' },
            { key: 'festivo', label: 'Festivo', icon: '🎊' }
        ]
    },
    {
        name: 'Emocionais',
        moods: [
            { key: 'romantico', label: 'Romântico', icon: '❤️' },
            { key: 'emocional', label: 'Emocional', icon: '🥺' },
            { key: 'nostalgico', label: 'Nostálgico', icon: '🕰️' },
            { key: 'reflexivo', label: 'Reflexivo', icon: '🤔' }
        ]
    },
    {
        name: 'Negativos',
        moods: [
            { key: 'triste', label: 'Triste', icon: '😢' },
            { key: 'melancolico', label: 'Melancólico', icon: '🌧️' },
            { key: 'sombrio', label: 'Sombrio', icon: '🌑' },
            { key: 'raivoso', label: 'Raivoso', icon: '🔥' }
        ]
    },
    {
        name: 'Espirituais',
        moods: [
            { key: 'adorador', label: 'Adorador', icon: '🙌' },
            { key: 'contemplativo', label: 'Contemplativo', icon: '🙏' },
            { key: 'reverente', label: 'Reverente', icon: '⛪' }
        ]
    },
    {
        name: 'Intensos',
        moods: [
            { key: 'epico', label: 'Épico', icon: '🦅' },
            { key: 'dramatico', label: 'Dramático', icon: '🎭' },
            { key: 'poderoso', label: 'Poderoso', icon: '⚡' },
            { key: 'misterioso', label: 'Misterioso', icon: '🕵️' }
        ]
    },
    {
        name: 'Relaxantes',
        moods: [
            { key: 'calmo', label: 'Calmo', icon: '😌' },
            { key: 'sereno', label: 'Sereno', icon: '🕊️' },
            { key: 'relaxante', label: 'Relaxante', icon: '🍃' }
        ]
    },
    {
        name: 'Urbanos',
        moods: [
            { key: 'confiante', label: 'Confiante', icon: '😎' },
            { key: 'rebelde', label: 'Rebelde', icon: '🎸' },
            { key: 'sensual', label: 'Sensual', icon: '💋' }
        ]
    }
];

const INITIAL_MOODS = MOOD_CATEGORIES.flatMap(c => c.moods).reduce((acc, m) => { acc[m.key] = 0; return acc; }, {});

// ─── PÁGINA PRINCIPAL ─────────────────────────────────────────────────────────
export default function MusicSearchIndex({ tracks, genres, globalEmotions = {}, filters: initialFilters }) {
    const [filters, setFilters] = useState({
        q: initialFilters?.q ?? '',
        genre_id: initialFilters?.genre_id ? (Array.isArray(initialFilters.genre_id) ? initialFilters.genre_id : String(initialFilters.genre_id).split(',')) : [],
        duration: initialFilters?.duration ?? '',
        mood: (typeof initialFilters?.mood === 'object' && initialFilters.mood !== null) 
            ? { ...INITIAL_MOODS, ...initialFilters.mood } 
            : INITIAL_MOODS,
        energy: initialFilters?.energy ?? '',
        vocal_gender: Array.isArray(initialFilters?.vocal_gender) ? initialFilters.vocal_gender : (initialFilters?.vocal_gender ? [initialFilters.vocal_gender] : []),
        complexity: initialFilters?.complexity ?? '',
        chorus: initialFilters?.chorus ?? '',
        licensing: initialFilters?.licensing ?? '',
        sort: initialFilters?.sort ?? 'recent',
    });

    const [playingId, setPlayingId] = useState(null);
    const audioRef = useRef(null);
    const searchTimeout = useRef(null);

    // Controle do player global
    function handlePlay(track) {
        if (!track.audio_url) return;

        if (playingId === track.id) {
            audioRef.current?.pause();
            setPlayingId(null);
            return;
        }

        if (audioRef.current) {
            audioRef.current.pause();
        }

        audioRef.current = new Audio(track.audio_url);
        audioRef.current.play().catch(() => {});
        audioRef.current.onended = () => setPlayingId(null);
        setPlayingId(track.id);
    }

    // Para o áudio ao navegar
    useEffect(() => {
        return () => {
            audioRef.current?.pause();
        };
    }, []);

    // Envia para o backend com debounce no campo de texto
    const applyFilters = useCallback((newFilters) => {
        // Normalizar vocal_gender: array -> string separada por vírgula para URL
        const params = { ...newFilters };
        if (Array.isArray(params.vocal_gender)) {
            params.vocal_gender = params.vocal_gender.join(',');
        }
        // Inclui o browser session UUID para correlacionar com audições
        params.browser_session_uuid = getBrowserSessionId();
        router.get(route('public.music.search'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }, []);

    const updateFilter = (key, value) => {
        const newFilters = { ...filters, [key]: value };
        setFilters(newFilters);
        
        if (key === 'q') {
            clearTimeout(searchTimeout.current);
            searchTimeout.current = setTimeout(() => applyFilters(newFilters), 400);
        } else {
            applyFilters(newFilters);
        }
    };

    const toggleGenre = (genreId) => {
        const strId = String(genreId);
        const currentGenres = Array.isArray(filters.genre_id) ? filters.genre_id : [];
        const isSelected = currentGenres.some(id => String(id) === strId);
        const newGenres = isSelected 
            ? currentGenres.filter(id => String(id) !== strId)
            : [...currentGenres, strId];
        updateFilter('genre_id', newGenres);
    };

    function clearAllFilters() {
        const clean = { q: '', genre_id: '', duration: '', mood: INITIAL_MOODS, energy: '', vocal_gender: [], complexity: '', chorus: '', licensing: '', sort: 'recent' };
        setFilters(clean);
        applyFilters(clean);
    }

    const hasActiveFilters = Object.entries(filters).some(([k, v]) => {
        if (k === 'sort') return false;
        if (Array.isArray(v)) return v.length > 0;
        if (typeof v === 'object' && v !== null) return Object.values(v).some(x => x > 0);
        return v !== '';
    });

    return (
        <>
            <Head>
                <title>Explorar Músicas — Compositor.top</title>
                <meta name="description" content="Encontre a música perfeita. Use filtros avançados por gênero, mood, duração, refrão e muito mais." />
            </Head>

            {/* CSS para o equalizador animado */}
            <style>{`
                @keyframes equalizer {
                    from { height: 4px; }
                    to { height: 14px; }
                }
                .bg-white\\/8 { background-color: rgba(255,255,255,0.08); }
            `}</style>

            <div className="min-h-screen bg-[#0d0d12] text-white" style={{ fontFamily: "'Inter', sans-serif" }}>

                {/* ── HEADER ──────────────────────────────────────────────── */}
                <header className="sticky top-0 z-40 border-b border-white/8 backdrop-blur-xl bg-[#0d0d12]/80">
                    <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center gap-4">
                        <a href="/" className="flex items-center gap-2 shrink-0">
                            <img src="/images/logo-white.svg" alt="Compositor.top" className="h-7" onError={e => e.target.style.display='none'} />
                            <span className="font-black text-sm tracking-tight">compositor.top</span>
                        </a>

                        {/* Busca principal */}
                        <div className="flex-1 relative">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none"
                            >
                                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                            </svg>
                            <input
                                id="search-input"
                                type="text"
                                value={filters.q}
                                onChange={e => updateFilter('q', e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        applyFilters(filters);
                                    }
                                }}
                                placeholder="Buscar por título ou letra..."
                                className="w-full bg-white/8 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-rose-500/50 focus:bg-white/12 transition-all"
                            />
                            {filters.q && (
                                <button onClick={() => updateFilter('q', '')} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white">
                                    ✕
                                </button>
                            )}
                        </div>

                        {/* Sort */}
                        <select
                            id="sort-select"
                            value={filters.sort}
                            onChange={e => updateFilter('sort', e.target.value)}
                            className="bg-white/8 border border-white/10 rounded-xl px-3 py-2 text-sm text-white/80 focus:outline-none focus:border-rose-500/50 shrink-0"
                        >
                            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </div>
                </header>

                <div className="max-w-screen-xl mx-auto px-4 py-6 flex gap-6">

                    {/* ── SIDEBAR DE FILTROS ───────────────────────────────── */}
                    <aside className="hidden lg:block w-64 shrink-0">
                        <div
                            className="sticky top-20 rounded-2xl p-5 overflow-y-auto max-h-[calc(100vh-6rem)]"
                            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
                        >
                            <div className="flex items-center justify-between mb-5">
                                <h2 className="font-black text-sm">Filtros</h2>
                                {hasActiveFilters && (
                                    <button onClick={clearAllFilters} className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold">
                                        Limpar tudo
                                    </button>
                                )}
                            </div>

                            {/* Gênero */}
                            <div className="mb-6">
                                <h4 className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-3 flex items-center justify-between">
                                    <span>Gênero</span>
                                    {filters.genre_id && filters.genre_id.length > 0 && (
                                        <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-black">
                                            {filters.genre_id.length} ativos
                                        </span>
                                    )}
                                </h4>
                                <div className="flex flex-col gap-2">
                                    <div 
                                        className={`px-3 py-2 text-[10px] font-bold uppercase tracking-widest cursor-pointer rounded-lg border border-slate-700/50 transition-colors ${!filters.genre_id || filters.genre_id.length === 0 ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-800'}`}
                                        onClick={() => updateFilter('genre_id', [])}
                                    >
                                        Todos os Gêneros
                                    </div>
                                    {genres.map(parent => {
                                        const isParentActive = Array.isArray(filters.genre_id) && filters.genre_id.some(id => String(id) === String(parent.id));
                                        return (
                                        <details key={parent.id} className="group bg-slate-800/50 rounded-lg border border-slate-700/50 [&_summary::-webkit-details-marker]:hidden">
                                            <summary className="flex items-center justify-between px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer list-none select-none hover:bg-slate-800">
                                                <div className="flex items-center gap-2 flex-1" onClick={(e) => { e.preventDefault(); toggleGenre(parent.id); }}>
                                                    <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${isParentActive ? 'bg-indigo-500 border-indigo-500' : 'bg-transparent border-slate-600'}`}>
                                                        {isParentActive && <i className="fas fa-check text-white text-[8px]" />}
                                                    </div>
                                                    <span className={`flex-1 ${isParentActive ? 'text-indigo-400 font-black' : ''}`}>
                                                        {parent.name} ({parent.count} música(s))
                                                    </span>
                                                </div>
                                                {parent.subgenres && parent.subgenres.length > 0 && (
                                                    <div className="p-1"><i className="fas fa-chevron-down text-slate-500 group-open:rotate-180 transition-transform" /></div>
                                                )}
                                            </summary>
                                            {parent.subgenres && parent.subgenres.length > 0 && (
                                                <div className="px-3 pb-3 flex flex-col gap-1.5 border-t border-slate-700/50 pt-2">
                                                    {parent.subgenres.map(sub => {
                                                        const isSubActive = Array.isArray(filters.genre_id) && filters.genre_id.some(id => String(id) === String(sub.id));
                                                        return (
                                                            <div key={sub.id} 
                                                                className="flex items-center gap-2 text-[10px] py-1 cursor-pointer hover:text-indigo-400 transition-colors pl-6"
                                                                onClick={() => toggleGenre(sub.id)}
                                                            >
                                                                <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${isSubActive ? 'bg-indigo-500 border-indigo-500' : 'bg-transparent border-slate-600'}`}>
                                                                    {isSubActive && <i className="fas fa-check text-white text-[8px]" />}
                                                                </div>
                                                                <span className={isSubActive ? 'text-indigo-400 font-black' : 'text-slate-500 font-semibold'}>
                                                                    {sub.name} ({sub.count} música(s))
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </details>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Duração */}
                            <FilterSection title="Duração">
                                {DURATION_OPTIONS.map(o => (
                                    <FilterChip key={o.value} label={o.label} active={filters.duration === o.value} onClick={() => updateFilter('duration', o.value === filters.duration ? '' : o.value)} />
                                ))}
                            </FilterSection>

                            {/* Mood */}
                            <div className="mb-6">
                                <h4 className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-3 flex items-center justify-between">
                                    <span>Mood / Sentimento</span>
                                    {Object.values(filters.mood).some(v => v > 0) && (
                                        <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-black">
                                            {Object.values(filters.mood).filter(v => v > 0).length} ativos
                                        </span>
                                    )}
                                </h4>
                                <div className="flex flex-col gap-2">
                                    {MOOD_CATEGORIES.map(category => {
                                        const visibleMoods = category.moods.filter(m => globalEmotions[m.key] > 0);
                                        if (visibleMoods.length === 0) return null;

                                        const activeCount = visibleMoods.filter(m => filters.mood[m.key] > 0).length;
                                        return (
                                            <details key={category.name} className="group bg-slate-800/50 rounded-lg border border-slate-700/50 [&_summary::-webkit-details-marker]:hidden">
                                                <summary className="flex items-center justify-between px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer list-none select-none hover:bg-slate-800">
                                                    <div className="flex items-center gap-2">
                                                        {category.name}
                                                        {activeCount > 0 && <span className="bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded font-black">{activeCount}</span>}
                                                    </div>
                                                    <i className="fas fa-chevron-down text-slate-500 group-open:rotate-180 transition-transform pointer-events-none" />
                                                </summary>
                                                <div className="px-3 pb-3 flex flex-col gap-3 border-t border-slate-700/50 pt-3">
                                                    {visibleMoods.map(mood => (
                                                        <div key={mood.key} className="flex flex-col gap-1.5">
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-xs font-semibold text-slate-300">{mood.icon} {mood.label} ({globalEmotions[mood.key] || 0})</span>
                                                                <span className="text-[10px] font-black text-slate-500">{filters.mood[mood.key]}%</span>
                                                            </div>
                                                            <input 
                                                                type="range" 
                                                                min="0" max="100" step="10" 
                                                                value={filters.mood[mood.key] || 0} 
                                                                onChange={e => updateFilter('mood', { ...filters.mood, [mood.key]: parseInt(e.target.value) })}
                                                                className="w-full accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </details>
                                        );
                                    })}
                                    <p className="text-[10px] text-slate-500 mt-1 leading-tight">
                                        Defina o limite <strong className="text-slate-400">mínimo</strong> desejado para cada emoção.
                                    </p>
                                </div>
                            </div>

                            {/* Energia */}
                            <FilterSection title="Energia">
                                {ENERGY_OPTIONS.map(o => (
                                    <FilterChip key={o.value} label={o.icon ? `${o.icon} ${o.label}` : o.label} active={filters.energy === o.value} onClick={() => updateFilter('energy', o.value === filters.energy ? '' : o.value)} />
                                ))}
                            </FilterSection>

                            {/* Voz */}
                            <FilterSection title="Gênero Vocal">
                                {VOCAL_OPTIONS.map(o => {
                                    const isActive = filters.vocal_gender.includes(o.value);
                                    return (
                                        <FilterChip 
                                            key={o.value} 
                                            label={o.icon ? `${o.icon} ${o.label}` : o.label} 
                                            active={isActive} 
                                            onClick={() => {
                                                const current = filters.vocal_gender;
                                                const next = isActive
                                                    ? current.filter(v => v !== o.value)
                                                    : [...current, o.value];
                                                updateFilter('vocal_gender', next);
                                            }} 
                                        />
                                    );
                                })}
                            </FilterSection>

                            {/* Complexidade */}
                            <FilterSection title="Complexidade da Letra">
                                {COMPLEXITY_OPTIONS.map(o => (
                                    <FilterChip key={o.value} label={o.icon ? `${o.icon} ${o.label}` : o.label} active={filters.complexity === o.value} onClick={() => updateFilter('complexity', o.value === filters.complexity ? '' : o.value)} />
                                ))}
                            </FilterSection>

                            {/* Refrão */}
                            <FilterSection title="Tamanho do Refrão">
                                {CHORUS_OPTIONS.map(o => (
                                    <FilterChip key={o.value} label={o.icon ? `${o.icon} ${o.label}` : o.label} active={filters.chorus === o.value} onClick={() => updateFilter('chorus', o.value === filters.chorus ? '' : o.value)} />
                                ))}
                            </FilterSection>

                            {/* Licenciamento */}
                            <FilterSection title="Licenciamento">
                                {LICENSING_OPTIONS.map(o => (
                                    <FilterChip key={o.value} label={o.icon ? `${o.icon} ${o.label}` : o.label} active={filters.licensing === o.value} onClick={() => updateFilter('licensing', o.value === filters.licensing ? '' : o.value)} />
                                ))}
                            </FilterSection>
                        </div>
                    </aside>

                    {/* ── ÁREA DE RESULTADOS ───────────────────────────────── */}
                    <main className="flex-1 min-w-0">
                        {/* Contador e chips de filtros ativos */}
                        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                            <p className="text-sm text-white/50">
                                <span className="font-bold text-white">{tracks.total}</span> {tracks.total === 1 ? 'música encontrada' : 'músicas encontradas'}
                            </p>

                            {/* Chips de filtros ativos (mobile) */}
                            {hasActiveFilters && (
                                <div className="flex gap-2 flex-wrap lg:hidden">
                                    {typeof filters.mood === 'object' && Object.values(filters.mood).some(v => v > 0) && (
                                        <span className="text-xs bg-rose-500/20 text-rose-300 px-2 py-1 rounded-full">
                                            Mood: {Object.values(filters.mood).filter(v => v > 0).length} ativos
                                        </span>
                                    )}
                                    {filters.energy && <span className="text-xs bg-rose-500/20 text-rose-300 px-2 py-1 rounded-full">{ENERGY_OPTIONS.find(m => m.value === filters.energy)?.label}</span>}
                                    {filters.licensing && <span className="text-xs bg-rose-500/20 text-rose-300 px-2 py-1 rounded-full">{LICENSING_OPTIONS.find(m => m.value === filters.licensing)?.label}</span>}
                                    <button onClick={clearAllFilters} className="text-xs text-white/30 hover:text-white px-2 py-1 rounded-full border border-white/10">
                                        Limpar
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Grid de Músicas */}
                        {tracks.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-24 text-center">
                                <div className="text-6xl mb-4">🎵</div>
                                <h3 className="text-xl font-black mb-2">Nenhuma música encontrada</h3>
                                <p className="text-white/40 text-sm max-w-xs">Tente ajustar os filtros ou buscar por outro termo.</p>
                                {hasActiveFilters && (
                                    <button onClick={clearAllFilters} className="mt-4 text-sm text-rose-400 hover:text-rose-300 font-semibold">
                                        Limpar filtros
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                                {tracks.data.map(track => (
                                    <TrackCard
                                        key={track.id}
                                        track={track}
                                        playingId={playingId}
                                        onPlay={handlePlay}
                                    />
                                ))}
                            </div>
                        )}

                        {/* Paginação */}
                        {tracks.last_page > 1 && (
                            <div className="mt-8 flex justify-center gap-2">
                                {tracks.links.map((link, i) => (
                                    <button
                                        key={i}
                                        disabled={!link.url || link.active}
                                        onClick={() => link.url && router.get(link.url, {}, { preserveState: true, preserveScroll: false })}
                                        className={`min-w-[38px] h-9 px-3 rounded-lg text-sm font-semibold transition-all ${
                                            link.active
                                                ? 'bg-rose-500 text-white cursor-default'
                                                : link.url
                                                    ? 'bg-white/8 text-white/60 hover:bg-white/15 hover:text-white'
                                                    : 'opacity-30 cursor-not-allowed bg-white/5 text-white/30'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </>
    );
}

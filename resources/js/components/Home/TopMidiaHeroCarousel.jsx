import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, VolumeX, ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * TopMidiaHeroCarousel Component
 * 16:9 Video Carousel natively rendered in React for the Homepage.
 * Features:
 * - Fluid 16:9 aspect ratio with centered active card and side peeking neighbors
 * - Infinite / cyclic auto-advance on clip completion (onEnded)
 * - Muted autoplay with intuitive sound toggle
 * - Floating center play/pause controller & bottom progress bar
 * - Interactive invisible composer hotspots redirecting directly to Vitrine Virtual (/p/{slug})
 * - Clean pagination indicator pills positioned safely below the stage (no border overlap)
 * - Touch swipe support for mobile devices
 */
export default function TopMidiaHeroCarousel({ videos = [] }) {
    if (!videos || videos.length === 0) return null;

    const total = videos.length;
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isMuted, setIsMuted] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);

    const videoRefs = useRef({});
    const touchStartX = useRef(0);

    // Normaliza a diferença de índices para posicionamento cíclico em torno do centro: [-total/2, total/2]
    const getDiff = (index) => {
        let diff = index - currentIndex;
        while (diff > total / 2) diff -= total;
        while (diff < -total / 2) diff += total;
        return diff;
    };

    const goToSlide = (newIndex) => {
        const nextIdx = ((newIndex % total) + total) % total;
        setCurrentIndex(nextIdx);
        setProgress(0);
    };

    const nextSlide = () => goToSlide(currentIndex + 1);
    const prevSlide = () => goToSlide(currentIndex - 1);

    // Gerencia reprodução e pausa dos vídeos ao alternar slides
    useEffect(() => {
        videos.forEach((video, idx) => {
            const el = videoRefs.current[idx];
            if (!el) return;

            if (idx === currentIndex) {
                el.muted = isMuted;
                const promise = el.play();
                if (promise !== undefined) {
                    promise
                        .then(() => setIsPlaying(true))
                        .catch(() => setIsPlaying(false));
                }
            } else {
                el.pause();
                el.currentTime = 0;
            }
        });
    }, [currentIndex]);

    // Atualiza mute em tempo real
    useEffect(() => {
        const activeVideo = videoRefs.current[currentIndex];
        if (activeVideo) {
            activeVideo.muted = isMuted;
        }
    }, [isMuted, currentIndex]);

    // Toggle de som
    const handleSoundToggle = (e) => {
        e.stopPropagation();
        setIsMuted((prev) => !prev);
        const activeVideo = videoRefs.current[currentIndex];
        if (activeVideo && activeVideo.paused) {
            activeVideo.play().then(() => setIsPlaying(true)).catch(() => {});
        }
    };

    // Toggle de play/pause no centro
    const handlePlayPause = (e) => {
        e.stopPropagation();
        const activeVideo = videoRefs.current[currentIndex];
        if (!activeVideo) return;

        if (activeVideo.paused) {
            activeVideo.muted = isMuted;
            activeVideo.play()
                .then(() => setIsPlaying(true))
                .catch(() => {});
        } else {
            activeVideo.pause();
            setIsPlaying(false);
        }
    };

    // Touch Swipe Handlers
    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
    };

    const handleTouchEnd = (e) => {
        const diffX = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(diffX) > 45) {
            if (diffX < 0) nextSlide();
            else prevSlide();
        }
    };

    return (
        <section className="relative w-full overflow-hidden bg-[#08070e] select-none py-6 sm:py-10 border-b border-white/[0.08]">
            {/* Background Radial Glow */}
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_50%_40%,rgba(124,58,237,0.12)_0%,rgba(8,7,14,0.95)_75%)]" />

            {/* Stage Container */}
            <div
                className="relative w-full max-w-[100vw] h-[240px] xs:h-[280px] sm:h-[380px] md:h-[460px] lg:h-[520px] flex items-center justify-center overflow-hidden"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
            >
                {/* Carousel Track */}
                <div className="relative w-full h-full">
                    {videos.map((video, index) => {
                        const diff = getDiff(index);
                        const isActive = diff === 0;
                        const isNext = diff === 1;
                        const isPrev = diff === -1;
                        const isVisible = isActive || isNext || isPrev;

                        // Estilos dinâmicos de transformação 3D
                        let transformStyle = '';
                        let opacityStyle = 0;
                        let zIndexStyle = 1;
                        let pointerEvents = 'none';

                        if (isActive) {
                            transformStyle = 'translate3d(-50%, -50%, 0) scale(1)';
                            opacityStyle = 1;
                            zIndexStyle = 20;
                            pointerEvents = 'auto';
                        } else if (isNext) {
                            transformStyle = 'translate3d(calc(-50% + clamp(260px, 45vw, 680px)), -50%, 0) scale(0.92)';
                            opacityStyle = 0.52;
                            zIndexStyle = 10;
                            pointerEvents = 'auto';
                        } else if (isPrev) {
                            transformStyle = 'translate3d(calc(-50% - clamp(260px, 45vw, 680px)), -50%, 0) scale(0.92)';
                            opacityStyle = 0.52;
                            zIndexStyle = 10;
                            pointerEvents = 'auto';
                        } else {
                            const dir = diff > 0 ? 1 : -1;
                            transformStyle = `translate3d(calc(-50% + ${dir * 1100}px), -50%, 0) scale(0.8)`;
                            opacityStyle = 0;
                            zIndexStyle = 1;
                        }

                        return (
                            <div
                                key={`video-card-${video.track_id}-${index}`}
                                onClick={() => {
                                    if (isPrev) prevSlide();
                                    else if (isNext) nextSlide();
                                }}
                                style={{
                                    transform: transformStyle,
                                    opacity: opacityStyle,
                                    zIndex: zIndexStyle,
                                    pointerEvents,
                                    transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.65s ease, filter 0.65s ease, box-shadow 0.65s ease',
                                }}
                                className={`absolute top-1/2 left-1/2 w-[88vw] sm:w-[58vw] max-w-[860px] aspect-video rounded-2xl sm:rounded-3xl overflow-hidden box-border bg-black transition-all duration-500 ${
                                    isActive
                                        ? 'border-2 border-purple-500/65 shadow-[0_25px_60px_-10px_rgba(0,0,0,0.95),0_0_35px_rgba(168,85,247,0.28)] cursor-default brightness-100'
                                        : 'border border-white/10 shadow-[0_15px_35px_rgba(0,0,0,0.8)] cursor-pointer brightness-85 hover:brightness-100 hover:border-purple-400/40'
                                }`}
                            >
                                <div className="relative w-full h-full overflow-hidden rounded-[inherit] bg-black flex items-center justify-center">
                                    {/* Vídeo MP4 TopMídia */}
                                    <video
                                        ref={(el) => (videoRefs.current[index] = el)}
                                        playsInline
                                        muted={isMuted}
                                        preload={index === 0 ? 'auto' : 'metadata'}
                                        src={video.video_url}
                                        poster={video.cover_url || undefined}
                                        onEnded={() => {
                                            if (isActive) nextSlide();
                                        }}
                                        onTimeUpdate={(e) => {
                                            if (isActive && e.target.duration > 0) {
                                                const pct = (e.target.currentTime / e.target.duration) * 100;
                                                setProgress(pct);
                                            }
                                        }}
                                        className="w-full h-full object-contain block bg-black"
                                    />

                                    {/* Botão Central de Play / Pause */}
                                    <button
                                        type="button"
                                        onClick={handlePlayPause}
                                        aria-label={isPlaying ? 'Pausar Vídeo' : 'Reproduzir Vídeo'}
                                        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-[0_10px_30px_rgba(168,85,247,0.6)] backdrop-blur-sm z-15 transition-all duration-300 cursor-pointer ${
                                            isPlaying
                                                ? 'opacity-0 hover:opacity-90 bg-slate-900/80'
                                                : 'opacity-100 scale-100 hover:scale-110'
                                        }`}
                                    >
                                        {isPlaying ? (
                                            <Pause className="w-6 h-6 fill-white" />
                                        ) : (
                                            <Play className="w-6 h-6 fill-white ml-0.5" />
                                        )}
                                    </button>

                                    {/* Hotspots Interativos: Foto e Nome dos Compositores -> Redirecionamento para a Vitrine Virtual */}
                                    {video.composers && video.composers.length > 0 && (
                                        <div
                                            className={`absolute inset-0 w-full h-full z-14 ${
                                                isActive ? 'pointer-events-auto' : 'pointer-events-none'
                                            }`}
                                        >
                                            {video.composers.map((comp) => {
                                                if (!comp.profile_url || !comp.hotspot) return null;
                                                return (
                                                    <a
                                                        key={`hotspot-${video.track_id}-${comp.id}`}
                                                        href={comp.profile_url}
                                                        onClick={(e) => {
                                                            if (!isActive) {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                goToSlide(index);
                                                                return;
                                                            }
                                                            e.stopPropagation();
                                                            window.location.href = comp.profile_url;
                                                        }}
                                                        style={{
                                                            left: `${comp.hotspot.left}%`,
                                                            top: `${comp.hotspot.top}%`,
                                                            width: `${comp.hotspot.width}%`,
                                                            height: `${comp.hotspot.height}%`,
                                                        }}
                                                        aria-label={`Vitrine Virtual de ${comp.name}`}
                                                        className="absolute rounded-2xl cursor-pointer bg-transparent border-0 outline-none z-14 hover:bg-transparent"
                                                    />
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Botão de Ativação / Desativação de Som (Canto Inferior Direito) */}
                                    <button
                                        type="button"
                                        onClick={handleSoundToggle}
                                        aria-label={isMuted ? 'Ativar Som' : 'Desativar Som'}
                                        className="absolute bottom-3 sm:bottom-4 right-3 sm:right-4 flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-slate-950/85 backdrop-blur-md border border-white/15 text-slate-100 text-[10px] sm:text-xs font-bold z-15 shadow-lg hover:bg-purple-600/90 hover:border-purple-400 transition-all cursor-pointer"
                                    >
                                        {isMuted ? (
                                            <>
                                                <VolumeX className="w-3.5 h-3.5 text-slate-300" />
                                                <span className="hidden xs:inline">Ativar Som</span>
                                            </>
                                        ) : (
                                            <>
                                                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                                                <span className="hidden xs:inline">Som Ativo</span>
                                            </>
                                        )}
                                    </button>

                                    {/* Barra de Progresso do Vídeo */}
                                    <div className="absolute bottom-0 left-0 right-0 h-[3.5px] bg-white/15 z-15 overflow-hidden">
                                        <div
                                            style={{ width: `${progress}%` }}
                                            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-[width] duration-100"
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Setas Flutuantes de Navegação (Desktop & Mobile) */}
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        prevSlide();
                    }}
                    aria-label="Vídeo anterior"
                    className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-purple-600 hover:border-purple-500 hover:scale-110 active:scale-95 transition-all shadow-xl z-30 cursor-pointer"
                >
                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>

                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        nextSlide();
                    }}
                    aria-label="Próximo vídeo"
                    className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-purple-600 hover:border-purple-500 hover:scale-110 active:scale-95 transition-all shadow-xl z-30 cursor-pointer"
                >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
            </div>

            {/* Indicadores de Paginação (Pills) Posicionados Abaixo do Palco - Sem Sobreposição com a Borda */}
            <div className="relative mt-4 sm:mt-5 flex items-center justify-center gap-2 z-30">
                {videos.map((_, dotIdx) => (
                    <button
                        key={`dot-${dotIdx}`}
                        type="button"
                        onClick={() => goToSlide(dotIdx)}
                        aria-label={`Ir para animação ${dotIdx + 1}`}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                            dotIdx === currentIndex
                                ? 'w-7 bg-purple-500 shadow-[0_0_12px_#a855f7]'
                                : 'w-2.5 bg-white/25 hover:bg-white/50'
                        }`}
                    />
                ))}
            </div>
        </section>
    );
}

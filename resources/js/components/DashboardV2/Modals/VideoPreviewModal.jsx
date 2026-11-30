import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function VideoPreviewModal({ isOpen, onClose, video }) {
    const [isLoading, setIsLoading] = useState(true);
    const videoRef = useRef(null);

    // Reset loading state when video changes or modal opens
    useEffect(() => {
        if (isOpen) {
            setIsLoading(true);
        }
    }, [isOpen, video?.id]);

    if (!isOpen || !video) return null;

    // Extração robusta de dimensões (funciona com 1080x1920, 1920*1080, 1080 x 1920, etc)
    const dimensions = video.resolution ? video.resolution.match(/\d+/g) : null;
    const width = dimensions && dimensions.length >= 2 ? parseInt(dimensions[0]) : 1920;
    const height = dimensions && dimensions.length >= 2 ? parseInt(dimensions[1]) : 1080;
    const isVertical = height > width;
    const aspectRatio = `${width} / ${height}`;

    const videoUrl = video.download_url || `/api/video/download/${video.video_id}`;
    const directDownloadUrl = videoUrl.includes('?') ? `${videoUrl}&download=1` : `${videoUrl}?download=1`;

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-950/95 backdrop-blur-md transition-opacity duration-500 ease-in-out"
                onClick={onClose}
            ></div>

            {/* Modal Content */}
            <div 
                className={`relative bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/10 flex flex-col transition-all duration-500 ease-out transform group ${
                    isVertical ? 'max-w-[420px]' : 'max-w-6xl'
                } w-full ${isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}
                style={{ aspectRatio, maxHeight: '90vh' }}
            >
                {/* Header Overlay */}
                <div className="absolute top-0 left-0 right-0 p-6 bg-gradient-to-b from-black/80 via-black/40 to-transparent z-30 flex justify-between items-start pointer-events-none group">
                    <div className="pointer-events-auto">
                        <h3 className="text-white font-black text-lg tracking-tight drop-shadow-md truncate max-w-md">
                            {video.music_name || video.prompt || 'Visualização do Clipe'}
                        </h3>
                        {video.resolution && (
                            <span className="text-white/50 text-[10px] uppercase font-bold tracking-widest mt-1 block">
                                {video.resolution} • {isVertical ? 'Vertical' : 'Horizontal'}
                            </span>
                        )}
                    </div>
                    <button 
                        onClick={onClose}
                        className="btn-close-modal shrink-0 pointer-events-auto"
                        title="Fechar"
                    >
                        <i className="fas fa-times text-xl"></i>
                    </button>
                </div>

                {/* Loading Container */}
                {isLoading && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-pulse-slow">
                        <div className="relative w-20 h-20">
                            {/* Premium Spinner */}
                            <div className="absolute inset-0 border-4 border-white/5 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-t-indigo-500 rounded-full animate-spin"></div>
                            <div className="absolute inset-4 bg-indigo-500/10 rounded-full blur-xl"></div>
                        </div>
                        <p className="mt-6 text-white/60 text-xs font-black uppercase tracking-[0.2em] animate-pulse">
                            Carregando Experiência...
                        </p>
                    </div>
                )}

                {/* Video Player */}
                <video 
                    ref={videoRef}
                    src={videoUrl} 
                    controls 
                    autoPlay 
                    onLoadStart={() => setIsLoading(true)}
                    onWaiting={() => setIsLoading(true)}
                    onCanPlay={() => setIsLoading(false)}
                    onPlaying={() => setIsLoading(false)}
                    className={`w-full h-full object-contain transition-opacity duration-1000 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
                >
                    Seu navegador não suporta a reprodução de vídeos.
                </video>

                {/* Center Action Overlay (Download) */}
                {!isLoading && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
                        <a 
                            href={directDownloadUrl} 
                            download 
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                                e.stopPropagation();
                            }}
                            className="bg-white/10 hover:bg-white/20 backdrop-blur-xl border border-white/20 text-white px-8 py-4 rounded-3xl font-black text-sm uppercase tracking-[0.2em] flex items-center gap-3 shadow-2xl transition-all hover:scale-105 active:scale-95 pointer-events-auto"
                        >
                            <i className="fas fa-download text-lg"></i>
                            Baixar Original
                        </a>
                    </div>
                )}
            </div>

            <style>{`
                @keyframes pulse-slow {
                    0%, 100% { opacity: 0.8; }
                    50% { opacity: 0.4; }
                }
                .animate-pulse-slow {
                    animation: pulse-slow 3s ease-in-out infinite;
                }
            `}</style>
        </div>,
        document.body
    );
}

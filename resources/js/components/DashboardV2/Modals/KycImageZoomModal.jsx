import React, { useState, useRef, useEffect } from 'react';
import ModalHeader from '@/components/ModalHeader';

const DEFAULT_VIDEO_PARAMS = {
    exposure: 100,      // Exposição: 50 a 150
    contrast: 100,      // Contraste: 50 a 150
    saturation: 100,    // Saturação: 0 a 200
    temperature: 0,     // Temperatura: -50 a 50
    tint: 0,            // Tonalidade: -50 a 50
    highlights: 0,      // Altas Luzes: -50 a 50
    shadows: 0,         // Sombras: -50 a 50
};

export default function KycImageZoomModal({ isOpen, onClose, src, title }) {
    const [zoomLevel, setZoomLevel] = useState(2.5);
    const [showMagnifier, setShowMagnifier] = useState(false);
    const [[x, y], setXY] = useState([0, 0]);
    const [[imgWidth, imgHeight], setImgSize] = useState([0, 0]);
    const imgRef = useRef(null);

    // Controles de ajuste de vídeo para auditoria KYC
    const [videoParams, setVideoParams] = useState(DEFAULT_VIDEO_PARAMS);
    const [activePreset, setActivePreset] = useState('default');

    useEffect(() => {
        if (isOpen) {
            setZoomLevel(2.5);
            setVideoParams(DEFAULT_VIDEO_PARAMS);
            setActivePreset('default');
        }
    }, [isOpen, src]);

    if (!isOpen || !src) return null;

    // Detect if source is a video file
    const isVideo = src.toLowerCase().match(/\.(mp4|webm|ogg|mov|quicktime|3gp)$/) || 
                    src.startsWith('blob:') || 
                    src.includes('selfie_') || 
                    src.includes('view-selfie');

    const updateVideoParam = (key, val) => {
        setVideoParams(prev => ({ ...prev, [key]: val }));
        setActivePreset('custom');
    };

    const resetVideoParams = () => {
        setVideoParams(DEFAULT_VIDEO_PARAMS);
        setActivePreset('default');
    };

    const applyPreset = (presetName) => {
        setActivePreset(presetName);
        switch (presetName) {
            case 'brighten':
                setVideoParams({
                    ...DEFAULT_VIDEO_PARAMS,
                    exposure: 130,
                    shadows: 25,
                });
                break;
            case 'high_contrast':
                setVideoParams({
                    ...DEFAULT_VIDEO_PARAMS,
                    contrast: 135,
                    exposure: 110,
                    highlights: -10,
                });
                break;
            case 'clarity':
                setVideoParams({
                    ...DEFAULT_VIDEO_PARAMS,
                    exposure: 110,
                    contrast: 120,
                    highlights: -15,
                    shadows: 20,
                });
                break;
            default:
                setVideoParams(DEFAULT_VIDEO_PARAMS);
                break;
        }
    };

    const hasNonDefaultVideoParams = Object.keys(DEFAULT_VIDEO_PARAMS).some(
        key => videoParams[key] !== DEFAULT_VIDEO_PARAMS[key]
    );

    const getVideoFilterString = (params) => {
        const {
            exposure = 100,
            contrast = 100,
            saturation = 100,
            temperature = 0,
            tint = 0,
            highlights = 0,
            shadows = 0
        } = params;

        const totalBrightness = Math.max(10, Math.min(200, exposure + highlights * 0.3 + shadows * 0.2));
        const totalContrast = Math.max(10, Math.min(200, contrast - highlights * 0.15 + shadows * 0.25));
        const totalSaturation = Math.max(0, Math.min(250, saturation + (temperature > 0 ? temperature * 0.2 : 0)));
        const totalHue = tint + (temperature < 0 ? temperature * 0.3 : 0);
        const sepiaVal = temperature > 0 ? Math.min(50, temperature * 0.5) : 0;

        let filterStr = `brightness(${totalBrightness}%) contrast(${totalContrast}%) saturate(${totalSaturation}%)`;
        if (totalHue !== 0) {
            filterStr += ` hue-rotate(${totalHue}deg)`;
        }
        if (sepiaVal > 0) {
            filterStr += ` sepia(${sepiaVal}%)`;
        }
        return filterStr;
    };

    const handleMouseEnter = (e) => {
        if (isVideo) return;
        const elem = e.currentTarget;
        const { width, height } = elem.getBoundingClientRect();
        setImgSize([width, height]);
        setShowMagnifier(true);
    };

    const handleMouseMove = (e) => {
        if (isVideo) return;
        const elem = e.currentTarget;
        const { top, left } = elem.getBoundingClientRect();
        const x = e.clientX - left;
        const y = e.clientY - top;
        setXY([x, y]);
    };

    const handleMouseLeave = () => {
        setShowMagnifier(false);
    };

    const magnifierWidth = 160;
    const magnifierHeight = 160;

    return (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div 
                className="absolute inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity duration-350" 
                onClick={onClose}
            ></div>
            
            {/* Modal Body */}
            <div className={`relative bg-white w-full ${isVideo ? 'max-w-4xl' : 'max-w-3xl'} rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 select-none border border-slate-100 max-h-[92vh]`}>
                
                <ModalHeader
                    title={title || (isVideo ? 'Visualizar Vídeo KYC' : 'Visualizar Documento')}
                    subtitle={isVideo ? 'Reproduza o vídeo e ajuste os filtros de imagem para inspecionar os detalhes faciais e do documento.' : 'Passe o mouse sobre a imagem para usar a lupa de alta resolução.'}
                    icon={isVideo ? "fas fa-video" : "fas fa-search-plus"}
                    onClose={onClose}
                />
                
                {/* Content Area */}
                <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-slate-900 min-h-[320px]">
                    {isVideo ? (
                        <div className="relative max-h-[48vh] w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl bg-black border border-slate-700/50 flex items-center justify-center">
                            <video 
                                src={src} 
                                controls 
                                autoPlay 
                                style={{ filter: getVideoFilterString(videoParams) }}
                                className="w-full h-full object-contain max-h-[45vh] transition-all"
                            />

                            {hasNonDefaultVideoParams && (
                                <div className="absolute top-3 left-3 bg-indigo-600/90 backdrop-blur-md text-white px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-md pointer-events-none z-10">
                                    <i className="fas fa-sliders text-[8px]"></i>
                                    Filtros Aplicados
                                </div>
                            )}
                        </div>
                    ) : (
                        <div 
                            className="relative max-h-[60vh] max-w-full overflow-hidden rounded-2xl border border-slate-700/50 shadow-inner flex items-center justify-center"
                            style={{ cursor: 'crosshair' }}
                        >
                            <img 
                                ref={imgRef}
                                src={src} 
                                alt={title}
                                onMouseEnter={handleMouseEnter}
                                onMouseMove={handleMouseMove}
                                onMouseLeave={handleMouseLeave}
                                className="max-h-[55vh] max-w-full object-contain pointer-events-auto rounded-xl"
                            />
                            
                            {/* Loupe Lens overlay */}
                            {showMagnifier && (
                                <div 
                                    style={{
                                        position: 'absolute',
                                        pointerEvents: 'none',
                                        height: `${magnifierHeight}px`,
                                        width: `${magnifierWidth}px`,
                                        top: `${y - magnifierHeight / 2}px`,
                                        left: `${x - magnifierWidth / 2}px`,
                                        borderRadius: '50%',
                                        border: '4px solid rgba(255, 255, 255, 0.95)',
                                        boxShadow: '0 15px 35px -5px rgba(0, 0, 0, 0.5), inset 0 0 15px rgba(0, 0, 0, 0.25)',
                                        backgroundColor: '#0c0f1d',
                                        backgroundImage: `url('${src}')`,
                                        backgroundRepeat: 'no-repeat',
                                        backgroundSize: `${imgWidth * zoomLevel}px ${imgHeight * zoomLevel}px`,
                                        backgroundPosition: `${-x * zoomLevel + magnifierWidth / 2}px ${-y * zoomLevel + magnifierHeight / 2}px`
                                    }}
                                />
                            )}
                        </div>
                    )}
                </div>

                {/* Footer Toolbar para Vídeo (Controles de Imagem do Vídeo) */}
                {isVideo ? (
                    <div className="p-5 bg-slate-50 border-t border-slate-100 space-y-3.5">
                        {/* Header dos Controles com Presets e Botão Redefinir */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-200">
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                                    <i className="fas fa-sliders text-indigo-600 text-xs"></i>
                                    Aprimoramento de Vídeo
                                </span>
                                <span className="text-[10px] text-slate-400 font-bold hidden md:inline">
                                    (Ajuste em tempo real)
                                </span>
                            </div>

                            {/* Presets Rápidos e Botão Redefinir */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mr-1 hidden sm:inline">Presets:</span>
                                
                                <button
                                    type="button"
                                    onClick={() => applyPreset('default')}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                                        activePreset === 'default'
                                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    Padrão
                                </button>

                                <button
                                    type="button"
                                    onClick={() => applyPreset('brighten')}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                                        activePreset === 'brighten'
                                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <i className="fas fa-sun text-amber-500 mr-1"></i> Iluminar
                                </button>

                                <button
                                    type="button"
                                    onClick={() => applyPreset('high_contrast')}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                                        activePreset === 'high_contrast'
                                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <i className="fas fa-circle-half-stroke text-indigo-500 mr-1"></i> Contraste
                                </button>

                                <button
                                    type="button"
                                    onClick={() => applyPreset('clarity')}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                                        activePreset === 'clarity'
                                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <i className="fas fa-wand-magic-sparkles text-emerald-500 mr-1"></i> Nitidez
                                </button>

                                {hasNonDefaultVideoParams && (
                                    <button
                                        type="button"
                                        onClick={resetVideoParams}
                                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 px-2.5 py-1 rounded-lg transition-colors uppercase tracking-wider flex items-center gap-1 cursor-pointer ml-1"
                                        title="Redefinir para valores padrão"
                                    >
                                        <i className="fas fa-rotate-left text-[9px]"></i>
                                        Redefinir
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Grid dos 7 Controles Solicitados */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-2.5">
                            {/* 1. Exposição (Exposure) */}
                            <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                                <span className="w-20 font-bold text-slate-700 text-[11px] select-none shrink-0 truncate" title="Exposição">Exposição</span>
                                <input
                                    type="range"
                                    min="50"
                                    max="150"
                                    value={videoParams.exposure}
                                    onChange={(e) => updateVideoParam('exposure', Number(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                                />
                                <span className="w-9 text-right font-mono text-[10px] text-slate-500 font-bold shrink-0">{videoParams.exposure}%</span>
                            </div>

                            {/* 2. Contraste (Contrast) */}
                            <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                                <span className="w-20 font-bold text-slate-700 text-[11px] select-none shrink-0 truncate" title="Contraste">Contraste</span>
                                <input
                                    type="range"
                                    min="50"
                                    max="150"
                                    value={videoParams.contrast}
                                    onChange={(e) => updateVideoParam('contrast', Number(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                                />
                                <span className="w-9 text-right font-mono text-[10px] text-slate-500 font-bold shrink-0">{videoParams.contrast}%</span>
                            </div>

                            {/* 3. Saturação (Saturation) */}
                            <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                                <span className="w-20 font-bold text-slate-700 text-[11px] select-none shrink-0 truncate" title="Saturação">Saturação</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="200"
                                    value={videoParams.saturation}
                                    onChange={(e) => updateVideoParam('saturation', Number(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                                />
                                <span className="w-9 text-right font-mono text-[10px] text-slate-500 font-bold shrink-0">{videoParams.saturation}%</span>
                            </div>

                            {/* 4. Temperatura (Temperature) */}
                            <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                                <span className="w-20 font-bold text-slate-700 text-[11px] select-none shrink-0 truncate" title="Temperatura">Temperatura</span>
                                <input
                                    type="range"
                                    min="-50"
                                    max="50"
                                    value={videoParams.temperature}
                                    onChange={(e) => updateVideoParam('temperature', Number(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                                />
                                <span className="w-9 text-right font-mono text-[10px] text-slate-500 font-bold shrink-0">{videoParams.temperature > 0 ? `+${videoParams.temperature}` : videoParams.temperature}</span>
                            </div>

                            {/* 5. Tonalidade (Tint) */}
                            <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                                <span className="w-20 font-bold text-slate-700 text-[11px] select-none shrink-0 truncate" title="Tonalidade">Tonalidade</span>
                                <input
                                    type="range"
                                    min="-50"
                                    max="50"
                                    value={videoParams.tint}
                                    onChange={(e) => updateVideoParam('tint', Number(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                                />
                                <span className="w-9 text-right font-mono text-[10px] text-slate-500 font-bold shrink-0">{videoParams.tint > 0 ? `+${videoParams.tint}` : videoParams.tint}</span>
                            </div>

                            {/* 6. Altas Luzes (Highlights) */}
                            <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
                                <span className="w-20 font-bold text-slate-700 text-[11px] select-none shrink-0 truncate" title="Altas Luzes">Altas Luzes</span>
                                <input
                                    type="range"
                                    min="-50"
                                    max="50"
                                    value={videoParams.highlights}
                                    onChange={(e) => updateVideoParam('highlights', Number(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                                />
                                <span className="w-9 text-right font-mono text-[10px] text-slate-500 font-bold shrink-0">{videoParams.highlights > 0 ? `+${videoParams.highlights}` : videoParams.highlights}</span>
                            </div>

                            {/* 7. Sombras (Shadows) */}
                            <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs sm:col-span-2 md:col-span-1">
                                <span className="w-20 font-bold text-slate-700 text-[11px] select-none shrink-0 truncate" title="Sombras">Sombras</span>
                                <input
                                    type="range"
                                    min="-50"
                                    max="50"
                                    value={videoParams.shadows}
                                    onChange={(e) => updateVideoParam('shadows', Number(e.target.value))}
                                    className="w-full h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
                                />
                                <span className="w-9 text-right font-mono text-[10px] text-slate-500 font-bold shrink-0">{videoParams.shadows > 0 ? `+${videoParams.shadows}` : videoParams.shadows}</span>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Footer Toolbar para Imagens (Lupa / Zoom) */
                    <div className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                        {/* Zoom Power Slider */}
                        <div className="flex items-center gap-4 w-full sm:w-auto flex-1 max-w-md">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">
                                <i className="fas fa-search-plus mr-1.5 text-indigo-500"></i> Zoom da Lupa
                            </span>
                            <input 
                                type="range" 
                                min="1.5" 
                                max="4.5" 
                                step="0.1" 
                                value={zoomLevel}
                                onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
                                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-none"
                            />
                            <span className="text-xs font-black text-slate-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 shrink-0">
                                {zoomLevel.toFixed(1)}x
                            </span>
                        </div>

                        {/* Quick zoom shortcuts */}
                        <div className="flex items-center gap-1.5 shrink-0">
                            {[2.0, 3.0, 4.0].map((level) => (
                                <button
                                    key={level}
                                    onClick={() => setZoomLevel(level)}
                                    className={`px-3 py-1.5 rounded-xl font-bold text-[10px] tracking-wider uppercase border transition-all cursor-pointer ${
                                        Math.abs(zoomLevel - level) < 0.05
                                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm font-black'
                                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-800'
                                    }`}
                                >
                                    {level.toFixed(0)}x
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

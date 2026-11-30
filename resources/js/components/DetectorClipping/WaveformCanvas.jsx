import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2 } from 'lucide-react';
import { formatTimeWithMs, formatTime, dbToLinear } from '../../Audio/clipping/audioMath';

const DB_LEVELS = [
    { db: 0, label: '0 dB', linear: 1.0 },
    { db: -1, label: '-1 dB', linear: 0.891 },
    { db: -3, label: '-3 dB', linear: 0.707 },
    { db: -6, label: '-6 dB', linear: 0.500 },
    { db: -12, label: '-12 dB', linear: 0.251 },
    { db: -18, label: '-18 dB', linear: 0.125 },
];

export default function WaveformCanvas({
    audioBuffer,
    waveformPeaks,
    clippingEvents = [],
    currentTime = 0,
    duration = 0,
    sampleRate = 44100,
    onSeek,
    selectionRange = null,
    onSelectionChange = null,
    thresholdDbfs = -0.1,
    isRepaired = false,
}) {
    const containerRef = useRef(null);
    const canvasRef = useRef(null);

    // Zoom e Navegação
    const [zoom, setZoom] = useState(1);
    const [scrollOffset, setScrollOffset] = useState(0);
    const [isDraggingPan, setIsDraggingPan] = useState(false);
    const [panStartX, setPanStartX] = useState(0);
    const [panStartOffset, setPanStartOffset] = useState(0);

    // Tooltip de Hover no Clipping
    const [hoveredEvent, setHoveredEvent] = useState(null);
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

    // Seleção de Região
    const [isSelecting, setIsSelecting] = useState(false);
    const [selectionStartSec, setSelectionStartSec] = useState(null);

    // Converte coordenada X do Canvas para tempo em segundos
    const xToTime = useCallback((x, width) => {
        if (!duration || width <= 0) return 0;
        const visibleDuration = duration / zoom;
        const startTime = scrollOffset * (duration - visibleDuration);
        const time = startTime + (x / width) * visibleDuration;
        return Math.max(0, Math.min(duration, time));
    }, [duration, zoom, scrollOffset]);

    // Converte tempo em segundos para coordenada X no Canvas
    const timeToX = useCallback((time, width) => {
        if (!duration || width <= 0) return 0;
        const visibleDuration = duration / zoom;
        const startTime = scrollOffset * (duration - visibleDuration);
        return ((time - startTime) / visibleDuration) * width;
    }, [duration, zoom, scrollOffset]);

    // Ajusta o scroll para manter o playhead visível durante playback com zoom
    useEffect(() => {
        if (zoom <= 1 || !duration) return;
        const visibleDuration = duration / zoom;
        const currentStartTime = scrollOffset * (duration - visibleDuration);
        const currentEndTime = currentStartTime + visibleDuration;

        if (currentTime < currentStartTime || currentTime > currentEndTime) {
            const newOffset = Math.max(0, Math.min(1, (currentTime - visibleDuration * 0.2) / (duration - visibleDuration)));
            setScrollOffset(newOffset);
        }
    }, [currentTime, zoom, duration]);

    // Desenhar Waveform no Canvas (Visual LIGHT Moderno)
    const render = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;

        if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
            canvas.width = width * dpr;
            canvas.height = height * dpr;
        }

        ctx.save();
        ctx.scale(dpr, dpr);

        // Fundo Claro (Light Theme)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);

        const centerY = height / 2;
        const maxAmpHeight = (height - 38) / 2;

        // 1. Linhas horizontais de referência de dB (amplitude)
        ctx.lineWidth = 1;
        DB_LEVELS.forEach(level => {
            const yTop = centerY - level.linear * maxAmpHeight;
            const yBottom = centerY + level.linear * maxAmpHeight;

            // Linha superior
            ctx.beginPath();
            ctx.strokeStyle = level.db === 0 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(203, 213, 225, 0.7)';
            ctx.setLineDash(level.db === 0 ? [] : [4, 4]);
            ctx.moveTo(34, yTop);
            ctx.lineTo(width, yTop);
            ctx.stroke();

            // Linha inferior
            ctx.beginPath();
            ctx.moveTo(34, yBottom);
            ctx.lineTo(width, yBottom);
            ctx.stroke();

            // Rótulo de dB
            ctx.fillStyle = level.db === 0 ? '#ef4444' : '#64748b';
            ctx.font = '500 9px monospace';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(level.label, 30, yTop);
        });

        // Linha central (Zero)
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)';
        ctx.setLineDash([]);
        ctx.moveTo(34, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();

        // 2. Desenhar a forma de onda
        if (waveformPeaks && waveformPeaks.minPeaks) {
            const minPeaks = waveformPeaks.minPeaks;
            const maxPeaks = waveformPeaks.maxPeaks;
            const totalBins = minPeaks.length;

            const visibleDuration = duration / zoom;
            const startTime = scrollOffset * (duration - visibleDuration);
            const startRatio = duration > 0 ? startTime / duration : 0;
            const endRatio = duration > 0 ? (startTime + visibleDuration) / duration : 1;

            const startBin = Math.floor(startRatio * totalBins);
            const endBin = Math.ceil(endRatio * totalBins);
            const visibleBins = Math.max(1, endBin - startBin);

            const clipLinearThreshold = dbToLinear(thresholdDbfs);

            // Gradientes no modo Light
            const normalGradient = ctx.createLinearGradient(0, centerY - maxAmpHeight, 0, centerY + maxAmpHeight);
            if (isRepaired) {
                normalGradient.addColorStop(0, '#059669');
                normalGradient.addColorStop(0.5, '#0d9488');
                normalGradient.addColorStop(1, '#059669');
            } else {
                normalGradient.addColorStop(0, '#7c3aed');
                normalGradient.addColorStop(0.5, '#6366f1');
                normalGradient.addColorStop(1, '#7c3aed');
            }

            const clipColor = '#ef4444';
            const barWidth = Math.max(1, width / visibleBins);

            for (let bin = startBin; bin < endBin; bin++) {
                if (bin < 0 || bin >= totalBins) continue;

                const min = minPeaks[bin];
                const max = maxPeaks[bin];

                const x = ((bin - startBin) / visibleBins) * width;
                const topY = centerY - Math.max(0, max) * maxAmpHeight;
                const bottomY = centerY - Math.min(0, min) * maxAmpHeight;
                const barHeight = Math.max(1.5, bottomY - topY);

                const isClipped = Math.max(Math.abs(min), Math.abs(max)) >= clipLinearThreshold;

                ctx.fillStyle = isClipped ? clipColor : normalGradient;
                ctx.fillRect(x, topY, barWidth + 0.5, barHeight);
            }
        }

        // 3. Marcações verticais de eventos de Clipping
        if (clippingEvents && clippingEvents.length > 0) {
            clippingEvents.forEach(evt => {
                const xStart = timeToX(evt.startTime, width);
                const xEnd = timeToX(evt.endTime, width);

                if (xEnd >= 0 && xStart <= width) {
                    const markWidth = Math.max(2, xEnd - xStart);

                    // Faixa semi-transparente no intervalo do clip
                    ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
                    ctx.fillRect(xStart, 0, markWidth, height);

                    // Marcador de topo
                    ctx.fillStyle = '#ef4444';
                    ctx.fillRect(xStart, 0, markWidth, 4);

                    // Marcador de base
                    ctx.fillRect(xStart, height - 4, markWidth, 4);
                }
            });
        }

        // 4. Região de Seleção
        if (selectionRange && selectionRange.start !== null && selectionRange.end !== null) {
            const selX1 = timeToX(Math.min(selectionRange.start, selectionRange.end), width);
            const selX2 = timeToX(Math.max(selectionRange.start, selectionRange.end), width);
            ctx.fillStyle = 'rgba(147, 51, 234, 0.12)';
            ctx.fillRect(selX1, 0, selX2 - selX1, height);
            ctx.strokeStyle = '#9333ea';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(selX1, 0, selX2 - selX1, height);
        }

        // 5. Régua de Tempo no Topo
        ctx.fillStyle = '#64748b';
        ctx.font = '500 10px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const visibleDuration = duration / zoom;
        const startTime = scrollOffset * (duration - visibleDuration);
        const tickIntervalSec = zoom > 10 ? 0.5 : (zoom > 4 ? 2 : (duration > 180 ? 30 : 10));

        const firstTick = Math.ceil(startTime / tickIntervalSec) * tickIntervalSec;
        for (let t = firstTick; t <= startTime + visibleDuration; t += tickIntervalSec) {
            const x = timeToX(t, width);
            if (x >= 0 && x <= width) {
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(203, 213, 225, 0.8)';
                ctx.moveTo(x, 0);
                ctx.lineTo(x, 6);
                ctx.stroke();

                ctx.fillText(zoom > 10 ? formatTimeWithMs(t) : formatTime(t), x + 4, 3);
            }
        }

        // 6. Cursor de Reprodução (Playhead)
        if (duration > 0 && currentTime >= 0) {
            const playheadX = timeToX(currentTime, width);
            if (playheadX >= 0 && playheadX <= width) {
                // Linha vertical de alta visibilidade
                ctx.beginPath();
                ctx.strokeStyle = '#4f46e5';
                ctx.lineWidth = 1.5;
                ctx.shadowColor = 'rgba(79, 70, 229, 0.35)';
                ctx.shadowBlur = 4;
                ctx.moveTo(playheadX, 0);
                ctx.lineTo(playheadX, height);
                ctx.stroke();
                ctx.shadowBlur = 0;

                // Indicador de cabeça de reprodução no topo
                ctx.fillStyle = '#4f46e5';
                ctx.beginPath();
                ctx.moveTo(playheadX - 5, 0);
                ctx.lineTo(playheadX + 5, 0);
                ctx.lineTo(playheadX, 7);
                ctx.closePath();
                ctx.fill();

                // Tag com tempo atual
                ctx.fillStyle = '#1e1b4b';
                const timeText = formatTimeWithMs(currentTime);
                const textWidth = ctx.measureText(timeText).width + 8;
                const tagX = Math.min(width - textWidth, Math.max(0, playheadX - textWidth / 2));
                
                // Pílula arredondada do tempo
                ctx.beginPath();
                ctx.roundRect(tagX, height - 17, textWidth, 15, 3);
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.font = '600 9px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(timeText, tagX + textWidth / 2, height - 9.5);
            }
        }

        ctx.restore();
    }, [waveformPeaks, clippingEvents, currentTime, duration, zoom, scrollOffset, selectionRange, thresholdDbfs, isRepaired, timeToX]);

    useEffect(() => {
        let animId;
        const loop = () => {
            render();
            animId = requestAnimationFrame(loop);
        };
        animId = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(animId);
    }, [render]);

    // Manipulação de Mouse (Seek e Navegação)
    const handleMouseDown = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;

        if (e.shiftKey) {
            setIsSelecting(true);
            const time = xToTime(x, rect.width);
            setSelectionStartSec(time);
            if (onSelectionChange) onSelectionChange({ start: time, end: time });
        } else if (e.button === 1 || (e.button === 0 && e.altKey)) {
            setIsDraggingPan(true);
            setPanStartX(e.clientX);
            setPanStartOffset(scrollOffset);
        } else {
            const targetTime = xToTime(x, rect.width);
            if (onSeek) onSeek(targetTime);
            if (onSelectionChange && selectionRange) onSelectionChange(null);
        }
    };

    const handleMouseMove = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (isDraggingPan) {
            const dx = e.clientX - panStartX;
            const deltaRatio = -dx / (rect.width * zoom);
            setScrollOffset(prev => Math.max(0, Math.min(1, prev + deltaRatio)));
            return;
        }

        if (isSelecting && selectionStartSec !== null) {
            const currentTimeAtX = xToTime(x, rect.width);
            if (onSelectionChange) {
                onSelectionChange({
                    start: Math.min(selectionStartSec, currentTimeAtX),
                    end: Math.max(selectionStartSec, currentTimeAtX)
                });
            }
            return;
        }

        // Detecção de Hover sobre Clipping Event
        const timeAtCursor = xToTime(x, rect.width);
        const hitToleranceSec = (duration / zoom) * 0.015;

        const hit = clippingEvents.find(evt => 
            (timeAtCursor >= evt.startTime - hitToleranceSec && timeAtCursor <= evt.endTime + hitToleranceSec)
        );

        if (hit) {
            setHoveredEvent(hit);
            setTooltipPos({ x: e.clientX, y: e.clientY });
        } else {
            setHoveredEvent(null);
        }
    };

    const handleMouseUp = () => {
        setIsDraggingPan(false);
        setIsSelecting(false);
    };

    // Zoom via Scroll do Mouse
    const handleWheel = (e) => {
        e.preventDefault();
        const rect = canvasRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const timeBeforeZoom = xToTime(mouseX, rect.width);

        const zoomFactor = e.deltaY < 0 ? 1.25 : 0.8;
        const newZoom = Math.max(1, Math.min(60, zoom * zoomFactor));

        if (newZoom === zoom) return;

        const newVisibleDuration = duration / newZoom;
        const mouseRatio = mouseX / rect.width;
        const newStartTime = timeBeforeZoom - mouseRatio * newVisibleDuration;
        const newOffset = duration > newVisibleDuration 
            ? Math.max(0, Math.min(1, newStartTime / (duration - newVisibleDuration)))
            : 0;

        setZoom(newZoom);
        setScrollOffset(newOffset);
    };

    return (
        <div ref={containerRef} className="w-full flex flex-col bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm relative select-none">
            {/* Barra Superior com Controles de Zoom e Info (Light) */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 text-xs text-slate-700">
                <div className="flex items-center gap-3">
                    <span className="font-mono text-slate-600 font-medium">
                        {formatTimeWithMs(currentTime)} / {formatTimeWithMs(duration)}
                    </span>
                    {zoom > 1 && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-mono text-[10px] font-semibold border border-purple-200">
                            Zoom {zoom.toFixed(1)}x
                        </span>
                    )}
                    {isRepaired && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px] border border-emerald-200 flex items-center gap-1.5 shadow-xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            Áudio Corrigido Ativo
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => setZoom(prev => Math.min(60, prev * 1.5))}
                        title="Aumentar Zoom (Scroll Up)"
                        className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
                    >
                        <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setZoom(prev => Math.max(1, prev / 1.5))}
                        title="Diminuir Zoom (Scroll Down)"
                        className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
                    >
                        <ZoomOut className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setZoom(1);
                            setScrollOffset(0);
                        }}
                        title="Ajustar à Tela"
                        className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
                    >
                        <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                </div>
            </div>

            {/* Canvas Principal da Waveform */}
            <div className="w-full h-56 md:h-72 relative cursor-crosshair">
                <canvas
                    ref={canvasRef}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={() => {
                        handleMouseUp();
                        setHoveredEvent(null);
                    }}
                    onWheel={handleWheel}
                    className="w-full h-full block"
                />

                {/* Floating Tooltip no Clipping Hover (Light) */}
                {hoveredEvent && (
                    <div
                        style={{
                            position: 'fixed',
                            left: `${tooltipPos.x + 12}px`,
                            top: `${tooltipPos.y + 12}px`,
                            pointerEvents: 'none',
                            zIndex: 100
                        }}
                        className="bg-white/95 border border-red-200 rounded-xl p-3 shadow-xl backdrop-blur-md text-xs text-slate-800 min-w-[210px] animate-fadeIn"
                    >
                        <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-100">
                            <span className="font-bold text-red-600 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                                CLIPPING #{hoveredEvent.id}
                            </span>
                            <span className="text-[10px] font-mono font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                {hoveredEvent.channelLabel}
                            </span>
                        </div>
                        <div className="space-y-1 font-mono text-[11px]">
                            <div className="flex justify-between text-slate-600">
                                <span className="text-slate-400">Tempo:</span>
                                <span className="font-semibold text-slate-800">{formatTimeWithMs(hoveredEvent.startTime)}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span className="text-slate-400">Duração:</span>
                                <span>{hoveredEvent.durationMs.toFixed(2)} ms</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span className="text-slate-400">Samples:</span>
                                <span className="text-purple-600 font-bold">{hoveredEvent.lengthSamples} smp</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span className="text-slate-400">Posição:</span>
                                <span>{hoveredEvent.startSample.toLocaleString()} - {hoveredEvent.endSample.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span className="text-slate-400">Pico:</span>
                                <span className="text-red-600 font-bold">{hoveredEvent.peakDbfs.toFixed(1)} dBFS</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Scrollbar quando houver zoom */}
            {zoom > 1 && (
                <div className="w-full h-3 bg-slate-100 border-t border-slate-200 px-2 flex items-center">
                    <div className="w-full h-1.5 bg-slate-200 rounded-full relative">
                        <div
                            style={{
                                width: `${(1 / zoom) * 100}%`,
                                left: `${scrollOffset * (1 - 1 / zoom) * 100}%`
                            }}
                            className="h-full bg-purple-500 rounded-full cursor-grab active:cursor-grabbing hover:bg-purple-600 transition-colors"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

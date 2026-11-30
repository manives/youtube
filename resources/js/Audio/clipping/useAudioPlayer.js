import { useState, useRef, useEffect, useCallback } from 'react';
import { getAudioContext } from './audioDecoder';

export function useAudioPlayer() {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1.0);
    const [isMuted, setIsMuted] = useState(false);

    // Buffers de áudio
    const originalBufferRef = useRef(null);
    const repairedBufferRef = useRef(null);
    const [activeSource, setActiveSource] = useState('original'); // 'original' | 'repaired'

    // Nós de áudio Web Audio API
    const sourceNodeRef = useRef(null);
    const gainNodeRef = useRef(null);
    const startTimeRef = useRef(0);
    const startOffsetRef = useRef(0);
    const animFrameRef = useRef(null);

    // Loop de Seleção
    const selectionRangeRef = useRef(null);
    const [isLoopingSelection, setIsLoopingSelection] = useState(false);

    // Inicializar GainNode
    const getGainNode = useCallback(() => {
        const ctx = getAudioContext();
        if (!gainNodeRef.current) {
            gainNodeRef.current = ctx.createGain();
            gainNodeRef.current.connect(ctx.destination);
        }
        return gainNodeRef.current;
    }, []);

    // Atualizar volume no GainNode
    useEffect(() => {
        const gainNode = getGainNode();
        if (gainNode) {
            gainNode.gain.setValueAtTime(isMuted ? 0 : volume, getAudioContext().currentTime);
        }
    }, [volume, isMuted, getGainNode]);

    // Obter o buffer de áudio atualmente ativo
    const getActiveBuffer = useCallback(() => {
        if (activeSource === 'repaired' && repairedBufferRef.current) {
            return repairedBufferRef.current;
        }
        return originalBufferRef.current;
    }, [activeSource]);

    // Parar reprodução
    const stop = useCallback(() => {
        if (sourceNodeRef.current) {
            try {
                sourceNodeRef.current.stop();
                sourceNodeRef.current.disconnect();
            } catch (e) {
                // Silencioso se já parado
            }
            sourceNodeRef.current = null;
        }
        if (animFrameRef.current) {
            cancelAnimationFrame(animFrameRef.current);
            animFrameRef.current = null;
        }
        setIsPlaying(false);
    }, []);

    // Tocar a partir de um ponto
    const playFrom = useCallback((offsetTime) => {
        const ctx = getAudioContext();
        const buffer = getActiveBuffer();
        if (!buffer) return;

        stop();

        const safeOffset = Math.max(0, Math.min(buffer.duration, offsetTime));
        const source = ctx.createBufferSource();
        source.buffer = buffer;

        const gain = getGainNode();
        source.connect(gain);

        sourceNodeRef.current = source;
        startTimeRef.current = ctx.currentTime;
        startOffsetRef.current = safeOffset;
        setCurrentTime(safeOffset);

        source.start(0, safeOffset);
        setIsPlaying(true);

        // Loop de atualização contínua de tempo via requestAnimationFrame
        const updatePlayhead = () => {
            if (!sourceNodeRef.current) return;
            const elapsed = ctx.currentTime - startTimeRef.current;
            const current = startOffsetRef.current + elapsed;

            // Verificar se há seleção com loop
            if (isLoopingSelection && selectionRangeRef.current) {
                const { start, end } = selectionRangeRef.current;
                if (current >= end) {
                    playFrom(start);
                    return;
                }
            }

            if (current >= buffer.duration) {
                setCurrentTime(buffer.duration);
                stop();
                return;
            }

            setCurrentTime(current);
            animFrameRef.current = requestAnimationFrame(updatePlayhead);
        };

        animFrameRef.current = requestAnimationFrame(updatePlayhead);

        source.onended = () => {
            if (sourceNodeRef.current === source) {
                setIsPlaying(false);
            }
        };
    }, [getActiveBuffer, getGainNode, isLoopingSelection, stop]);

    // Play / Pause toggle
    const togglePlayPause = useCallback(() => {
        if (isPlaying) {
            stop();
        } else {
            playFrom(currentTime >= duration ? 0 : currentTime);
        }
    }, [isPlaying, currentTime, duration, playFrom, stop]);

    // Seek para uma posição específica
    const seek = useCallback((time) => {
        const buffer = getActiveBuffer();
        const safeTime = buffer ? Math.max(0, Math.min(buffer.duration, time)) : time;
        setCurrentTime(safeTime);
        if (isPlaying) {
            playFrom(safeTime);
        }
    }, [getActiveBuffer, isPlaying, playFrom]);

    // Alternar entre Original e Corrigido (A/B) preservando o timestamp de reprodução
    const switchSource = useCallback((sourceType) => {
        if (sourceType === activeSource) return;
        const wasPlaying = isPlaying;
        const currentPos = currentTime;

        stop();
        setActiveSource(sourceType);

        if (wasPlaying) {
            setTimeout(() => {
                playFrom(currentPos);
            }, 20);
        }
    }, [activeSource, isPlaying, currentTime, playFrom, stop]);

    // Carregar novos buffers
    const setAudioBuffers = useCallback((originalBuf, repairedBuf = null) => {
        stop();
        originalBufferRef.current = originalBuf;
        repairedBufferRef.current = repairedBuf;
        if (originalBuf) {
            setDuration(originalBuf.duration);
        }
        setCurrentTime(0);
        setActiveSource('original');
    }, [stop]);

    // Definir buffer corrigido quando finalizada a reconstrução
    const setRepairedAudioBuffer = useCallback((repairedBuf) => {
        repairedBufferRef.current = repairedBuf;
    }, []);

    // Limpar tudo
    const clear = useCallback(() => {
        stop();
        originalBufferRef.current = null;
        repairedBufferRef.current = null;
        setCurrentTime(0);
        setDuration(0);
        setActiveSource('original');
    }, [stop]);

    return {
        isPlaying,
        currentTime,
        duration,
        volume,
        setVolume,
        isMuted,
        setIsMuted: (val) => setIsMuted(typeof val === 'function' ? val : !!val),
        toggleMute: () => setIsMuted(prev => !prev),
        activeSource,
        switchSource,
        togglePlayPause,
        seek,
        setAudioBuffers,
        setRepairedAudioBuffer,
        clear,
        selectionRangeRef,
        isLoopingSelection,
        setIsLoopingSelection,
        toggleLoopSelection: () => setIsLoopingSelection(prev => !prev),
    };
}

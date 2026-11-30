import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { router, usePage } from '@inertiajs/react';
import Swal from 'sweetalert2';
import axios from 'axios';
import {
    renderVideoCanvasFrame,
    loadImage,
    ensureFontLoaded,
    FORMAT_CONFIGS,
    THEME_PRESETS,
    hexToTheme,
    extractDominantCoverColor,
    getCustomThemes,
    saveCustomTheme,
    removeCustomTheme,
    validateLayout,
    computeMagneticGuides,
    TEMPLATES_CONFIG,
    TEMPLATE_IDS,
    getCustomTemplateById,
    applyCustomTemplateToFormat,
} from './VideoCanvasEngine';
import TemplateSelector from './TemplateSelector';
import AccordionSection from './AccordionSection';
import TemplateDraftModal from './TemplateDraftModal';
import {
    normalizeComposerString,
    isSameComposer,
} from './CanvasEngine';
import {
    exportVideoDeterministic,
    isWebCodecsSupported,
} from './VideoMuxerEngine';
import VideoQueueMonitoringModal from './VideoQueueMonitoringModal';
import { getToolCredits, openToolRecharge, showInsufficientCreditsAlert, checkToolCredits } from '@/Utils/toolCredits';

/**
 * Exibe alertas elegantes no padrão do sistema com SweetAlert2 estilizado
 */
const showSystemAlert = ({ title = 'Atenção', text, icon = 'info', timer = null }) => {
    return Swal.fire({
        title,
        text,
        icon,
        timer,
        showConfirmButton: !timer,
        buttonsStyling: false,
        customClass: {
            confirmButton: icon === 'success'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md cursor-pointer'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md cursor-pointer',
            popup: 'rounded-[30px] p-6 bg-slate-900 text-slate-100 border border-slate-800 shadow-2xl',
            title: 'text-white font-black text-lg',
            htmlContainer: 'text-slate-300 text-sm',
        }
    });
};

/**
 * Formata segundos em mm:ss
 */
const formatSeconds = (sec) => {
    if (isNaN(sec) || sec < 0) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/**
 * Verifica se o compositor da música corresponde ao usuário atualmente logado
 */
const isComposerCurrentUser = (comp, user) => {
    if (!comp || !user) return false;
    if (comp.id && user.id && String(comp.id) === String(user.id)) return true;

    const cName = normalizeComposerString(comp.name);
    if (!cName) return false;

    if (user.nome_artistico && normalizeComposerString(user.nome_artistico) === cName) return true;
    if (user.name && normalizeComposerString(user.name) === cName) return true;
    if (user.nome_artistico_normalizado && normalizeComposerString(user.nome_artistico_normalizado) === cName) return true;

    return false;
};

/**
 * Normaliza letras transcritas colocando o texto em linha única e quebrando
 * a partir das ocorrências de caracteres maiúsculos precedidos de espaço (padrão oficial Show.jsx da vitrine virtual).
 */
export function formatLyricsClean(rawLyrics) {
    if (!rawLyrics || typeof rawLyrics !== 'string') return '';

    // 1. Remove tags HTML e timestamps de sincronia [00:00.00]
    let cleaned = String(rawLyrics)
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\[\d{2}:\d{2}(?:\.\d{1,3})?\]/g, ' ');

    // Se já possuir quebras de linha legítimas de versos (ao menos 2 linhas), preserva a formatação
    const existingLines = cleaned.split('\n').map(l => l.trim()).filter(Boolean);
    if (existingLines.length >= 2) {
        return existingLines.join('\n');
    }

    // Caso contrário (texto corrido em linha única sem quebras), quebra por maiúsculas precedidas de espaço
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    cleaned = cleaned.replace(/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/g, '\n$1');

    return cleaned.trim();
}

/**
 * Helper universal e seguro para extrair o ponto inicial e final do refrão em segundos
 * idêntico ao padrão adotado em Show.jsx da vitrine virtual.
 */
export const getChorusSettings = (track) => {
    if (!track) return { start: 0, end: 0, hasChorus: false };
    let settings = track.chorus_settings;
    if (typeof settings === 'string') {
        try { settings = JSON.parse(settings); } catch (_) {}
    }
    if (!settings || typeof settings !== 'object') {
        return { start: 0, end: 0, hasChorus: false };
    }

    const prodStart = Number(settings.prod?.start);
    const prodEnd = Number(settings.prod?.end);
    const preStart = Number(settings.pre?.start);
    const preEnd = Number(settings.pre?.end);

    if (track.track_type === 'pre' && isFinite(preStart) && preStart > 0) {
        return {
            start: preStart,
            end: isFinite(preEnd) && preEnd > preStart ? preEnd : preStart + 30,
            hasChorus: true,
        };
    }

    if (isFinite(prodStart) && prodStart > 0) {
        return {
            start: prodStart,
            end: isFinite(prodEnd) && prodEnd > prodStart ? prodEnd : prodStart + 30,
            hasChorus: true,
        };
    }

    if (isFinite(preStart) && preStart > 0) {
        return {
            start: preStart,
            end: isFinite(preEnd) && preEnd > preStart ? preEnd : preStart + 30,
            hasChorus: true,
        };
    }

    return { start: 0, end: 0, hasChorus: false };
};

/**
 * Extrai a letra da mídia refletindo fielmente o cadastro da música
 * conforme a área de audições da vitrine virtual (Show.jsx).
 */
export const extractMediaLyrics = (music, startTime = 0, duration = 15, totalDuration = 0) => {
    if (!music) return '';

    // 1. Parsing robusto de metadados
    let metadata = music.metadata;
    if (typeof metadata === 'string') {
        try { metadata = JSON.parse(metadata); } catch (_) { metadata = {}; }
    }
    metadata = metadata || {};

    // 2. Prioridade máxima: transcrição sincronizada com timestamps (metadata ou objeto da música)
    let transcription = metadata.transcription || metadata.transcription_data || music.transcription || music.transcription_data;
    if (typeof transcription === 'string') {
        try { transcription = JSON.parse(transcription); } catch (_) { transcription = null; }
    }

    if (Array.isArray(transcription) && transcription.length > 0) {
        const endTime = startTime + duration;
        const matched = transcription.filter(p => {
            const s = Number(p.startTime ?? p.start ?? 0);
            const e = Number(p.endTime ?? p.end ?? (s + 3));
            return (s >= startTime - 1.0 && s < endTime) || (e > startTime && e <= endTime + 1.0);
        });
        if (matched.length > 0) {
            return matched.map(p => p.text?.trim()).filter(Boolean).join('\n');
        }
    }

    // 3. Letra cadastrada na música
    let raw = music.lyrics || metadata.lyrics || metadata.pre_guia_transcript || '';
    if (typeof raw !== 'string') {
        raw = String(raw || '');
    }

    // Se a letra cadastrada estiver vazia, mas tiver transcrição sem match exato, extrai o texto completo da transcrição
    if (!raw.trim() && Array.isArray(transcription) && transcription.length > 0) {
        raw = transcription.map(p => p.text?.trim()).filter(Boolean).join('\n');
    }

    if (!raw.trim()) return '';

    // 4. Verifica se o trecho coincide com o refrão oficial cadastrado
    const chorus = getChorusSettings(music);
    const isAtChorus = chorus.hasChorus && Math.abs(startTime - chorus.start) <= 6;

    if (isAtChorus) {
        // Se contiver marcador explícito [Refrão] ou (Refrão), isola o bloco do refrão
        const lines = raw.split('\n');
        let inChorus = false;
        const chorusLines = [];
        for (let line of lines) {
            const trimmed = line.trim();
            if (/^\[?\(?refr[aã]o\)?\]?:?$/i.test(trimmed)) {
                inChorus = true;
                continue;
            }
            if (inChorus) {
                if (/^\[?\(?(verso|ponte|intro|solo|outro|estrofe)\)?\]?:?$/i.test(trimmed)) {
                    break;
                }
                if (trimmed) {
                    chorusLines.push(trimmed);
                } else if (chorusLines.length > 0) {
                    break;
                }
            }
        }

        if (chorusLines.length > 0) {
            return formatLyricsClean(chorusLines.join('\n'));
        }
    }

    // 5. Mapeamento dinâmico proporcional da letra inteira ao longo da música
    const cleanFull = formatLyricsClean(raw);
    const cleanLines = cleanFull.split('\n').map(l => l.trim()).filter(Boolean);
    if (cleanLines.length === 0) return '';

    const dur = (totalDuration && totalDuration > 0)
        ? totalDuration
        : (Number(music.duration) > 0 ? Number(music.duration) : 180);

    const progress = Math.min(1.0, Math.max(0, startTime / dur));
    // Duração de 15s pega 2 a 3 versos; duração de 40s pega 4 a 5 versos
    const linesToTake = duration >= 30 ? 4 : 2;
    const maxStartIdx = Math.max(0, cleanLines.length - linesToTake);
    const targetIdx = Math.min(maxStartIdx, Math.floor(progress * cleanLines.length));

    return cleanLines.slice(targetIdx, targetIdx + linesToTake).join('\n');
};

/**
 * Extrai palavras sincronizadas da transcrição — idêntico ao extractAllSyncedWords da vitrine (Show.jsx)
 */
const extractAllSyncedWords = (transcriptionData) => {
    if (!transcriptionData) return [];
    let list = transcriptionData;
    if (typeof list === 'string') {
        try { list = JSON.parse(list); } catch (_) { return []; }
    }
    if (!Array.isArray(list)) return [];

    const wordsList = [];
    list.forEach(segment => {
        if (segment.words && Array.isArray(segment.words) && segment.words.length > 0) {
            segment.words.forEach(w => {
                const text = (w.text || w.word || '').trim();
                if (text) {
                    wordsList.push({
                        text,
                        start: Number(w.start || 0),
                        end: Number(w.end || 0),
                    });
                }
            });
        } else if (segment.text && String(segment.text).trim().length > 0) {
            const segWords = String(segment.text).trim().split(/\s+/).filter(Boolean);
            const segStart = Number(segment.startTime || 0);
            const segEnd = Number(segment.endTime || (segStart + 2));
            const step = Math.max(0.1, (segEnd - segStart)) / Math.max(1, segWords.length);
            segWords.forEach((wordText, idx) => {
                wordsList.push({
                    text: wordText,
                    start: Number((segStart + idx * step).toFixed(2)),
                    end: Number((segStart + (idx + 1) * step).toFixed(2)),
                });
            });
        }
    });
    return wordsList;
};

/**
 * Port idêntico de buildKaraokeLyrics (Show.jsx) — processa a letra COMPLETA da música
 * com timestamps reais de cada palavra. A seleção de qual palavra exibir acontece em
 * tempo de execução no VideoCanvasEngine.js usando o currentTime absoluto do áudio.
 */
export const buildTimedLyrics = (music) => {
    if (!music) return [];

    let metadata = music.metadata;
    if (typeof metadata === 'string') {
        try { metadata = JSON.parse(metadata); } catch (_) { metadata = {}; }
    }
    metadata = metadata || {};

    const rawTranscription = metadata.transcription || metadata.transcription_data
        || music.transcription || music.transcription_data || null;
    let transcription = rawTranscription;
    if (typeof transcription === 'string') {
        try { transcription = JSON.parse(transcription); } catch (_) { transcription = null; }
    }

    const allSyncedWords = extractAllSyncedWords(transcription);

    // Texto da letra cadastrada (prioridade); fallback: texto da transcrição
    let lyricsText = (typeof music.lyrics === 'string' && music.lyrics.trim()) ? music.lyrics.trim() : '';
    if (!lyricsText && Array.isArray(transcription) && transcription.length > 0) {
        lyricsText = transcription.map(s => (s.text || '').trim()).filter(Boolean).join('\n');
    }
    if (!lyricsText) return [];

    const dur = (Number(music.duration) > 0) ? Number(music.duration) : 180;

    const rawLines = lyricsText.split(/\r?\n/);
    let wordIndexCursor = 0;
    const result = [];

    rawLines.forEach((rawLine, lineIdx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
            result.push({ id: `line-${lineIdx}`, isEmpty: true, text: '', words: [], startTime: 0, endTime: 0 });
            return;
        }

        const tokens = trimmed.split(/\s+/).filter(Boolean);
        const lineWords = tokens.map((token) => {
            let synced = null;
            if (allSyncedWords.length > 0 && wordIndexCursor < allSyncedWords.length) {
                synced = allSyncedWords[wordIndexCursor];
                wordIndexCursor++;
            }
            return {
                text: token,
                start: synced ? Number(synced.start || 0) : 0,
                end:   synced ? Number(synced.end   || 0) : 0,
                confidence: synced ? (synced.confidence ?? 1.0) : 1.0,
            };
        });

        const lineStart = lineWords.length > 0 ? lineWords[0].start : 0;
        const lineEnd   = lineWords.length > 0 ? lineWords[lineWords.length - 1].end : 0;

        result.push({ id: `line-${lineIdx}`, isEmpty: false, text: trimmed, words: lineWords, startTime: lineStart, endTime: lineEnd });
    });

    // Fallback: sem transcrição — interpola uniformemente pela duração total
    if (allSyncedWords.length === 0 && result.length > 0) {
        const nonEmptyLines = result.filter(l => !l.isEmpty);
        if (nonEmptyLines.length > 0) {
            const lineDur = dur / nonEmptyLines.length;
            let currentSec = 0;
            result.forEach(l => {
                if (l.isEmpty) { l.startTime = currentSec; l.endTime = currentSec; return; }
                const lStart = currentSec;
                const lEnd   = currentSec + lineDur;
                currentSec = lEnd;
                l.startTime = lStart;
                l.endTime   = lEnd;
                if (l.words.length > 0) {
                    const wDur = lineDur / l.words.length;
                    l.words.forEach((w, wIdx) => {
                        w.start = lStart + wIdx * wDur;
                        w.end   = lStart + (wIdx + 1) * wDur;
                    });
                }
            });
        }
    } else if (allSyncedWords.length > 0) {
        // Ajuste fino: preenche palavras excedentes sem tempo zerado
        let lastKnownEnd = 0;
        result.forEach(l => {
            if (l.isEmpty) return;
            l.words.forEach(w => {
                if (w.start === 0 && w.end === 0 && lastKnownEnd > 0) {
                    w.start = lastKnownEnd;
                    w.end   = lastKnownEnd + 0.35;
                    lastKnownEnd = w.end;
                } else if (w.end > 0) {
                    lastKnownEnd = Math.max(lastKnownEnd, w.end);
                }
            });
            if (l.words.length > 0) {
                l.startTime = l.words[0].start;
                l.endTime   = l.words[l.words.length - 1].end;
            }
        });
    }

    return result;
};

/**
 * Extrai a transcrição profissional (ou letra sincronizada) do cadastro da música.
 * Prioridade 1: music.metadata.transcription (exatamente como na área de audições em Show.jsx)
 * Fallback: buildTimedLyrics com interpolação
 */
export const extractTimedLyrics = (music) => {
    if (!music) return [];

    let metadata = music.metadata;
    if (typeof metadata === 'string') {
        try { metadata = JSON.parse(metadata); } catch (_) { metadata = {}; }
    }
    metadata = metadata || {};

    const rawTranscription = metadata.transcription || metadata.transcription_data
        || music.transcription || music.transcription_data || null;
    let transcription = rawTranscription;
    if (typeof transcription === 'string') {
        try { transcription = JSON.parse(transcription); } catch (_) { transcription = null; }
    }

    // Prioridade 1: Transcrição Profissional cadastrada (Whisper) — idêntico à Área de Audições
    if (Array.isArray(transcription) && transcription.length > 0) {
        return transcription.map((seg, sIdx) => {
            const sTime = Number(seg.startTime ?? seg.start ?? 0);
            const eTime = Number(seg.endTime ?? seg.end ?? (sTime + 2.5));
            let words = null;
            if (seg.words && Array.isArray(seg.words) && seg.words.length > 0) {
                words = seg.words.map((w, wIdx) => ({
                    text: (w.text || w.word || '').trim(),
                    start: Number(w.start ?? (w.startTime ?? 0)),
                    end: Number(w.end ?? (w.endTime ?? (w.start + 0.3))),
                    confidence: w.confidence ?? 1.0,
                    wIdx,
                    sIdx,
                })).filter(w => w.text.length > 0);
            }
            return {
                id: seg.id || `phrase-${sIdx}`,
                text: (seg.text || '').trim(),
                startTime: sTime,
                endTime: eTime,
                words,
                sIdx,
            };
        }).filter(seg => seg.text.length > 0 || (seg.words && seg.words.length > 0));
    }

    // Fallback: se não tiver transcrição profissional, gera a partir da letra
    return buildTimedLyrics(music);
};

/**
 * Executa seek assíncrono seguro aguardando o evento 'seeked' do elemento HTML5 Audio
 */
export const seekAudioAsync = (audio, targetTime) => {
    return new Promise((resolve) => {
        if (!audio || !isFinite(targetTime)) return resolve();

        const doSeek = () => {
            if (Math.abs(audio.currentTime - targetTime) < 0.08) return resolve();

            let resolved = false;
            const done = () => {
                if (!resolved) {
                    resolved = true;
                    audio.removeEventListener('seeked', done);
                    resolve();
                }
            };

            audio.addEventListener('seeked', done, { once: true });
            try {
                audio.currentTime = targetTime;
            } catch (_) {}
            setTimeout(done, 1500); // Timeout de salvaguarda
        };

        if (audio.readyState < 1) {
            const onLoaded = () => {
                audio.removeEventListener('loadedmetadata', onLoaded);
                doSeek();
            };
            audio.addEventListener('loadedmetadata', onLoaded, { once: true });
            setTimeout(doSeek, 1500);
        } else {
            doSeek();
        }
    });
};

/**
 * Baixa o áudio como Blob e retorna um Blob URL estável.
 * Idêntico ao cacheAudioBlob da vitrine (Show.jsx) — elimina problemas de
 * Range header em S3/CDN que impedem seek preciso no refrão.
 */
const AUDIO_CACHE_NAME = 'compositortop-video-studio-audio-v1';

const cacheAudioBlob = async (audioUrl) => {
    if (!audioUrl || typeof window === 'undefined') return null;
    try {
        if ('caches' in window) {
            try {
                const cache = await caches.open(AUDIO_CACHE_NAME);
                const match = await cache.match(audioUrl);
                if (match) {
                    const blob = await match.blob();
                    if (blob && blob.size > 1000) return URL.createObjectURL(blob);
                }
            } catch (_) {}
        }
        const res = await fetch(audioUrl);
        if (!res.ok) return null;
        if ('caches' in window) {
            try {
                const cache = await caches.open(AUDIO_CACHE_NAME);
                await cache.put(audioUrl, res.clone());
            } catch (_) {}
        }
        const blob = await res.blob();
        if (blob && blob.size > 1000) return URL.createObjectURL(blob);
    } catch (_) {}
    return null;
};

const DEFAULT_FILTERS = {
    exposure: 0,
    contrast: 0,
    saturation: 0,
    temperature: 0,
    tint: 0,
    highlights: 0,
    shadows: 0,
};

export const getDefaultVideoFormatState = (fmt = '1:1', chorusStart = 0) => ({
    positionTemplateId: 'classico',
    position_template_id: 'classico',
    position_template_version: 1,
    customPositions: {},
    titlePosition: 'top-left',
    titleScale: 1.0,
    composersScale: 1.0,
    secondaryScaleRatio: 0.60,
    logoAlign: 'right',
    filters: { ...DEFAULT_FILTERS },
    bgSpeed: 1.0,
    bgZoom: 1.0,
    bgPanX: 0,
    bgPanY: 0,
    theme: null,
    showProgressBar: true,
    progressBarOrientation: 'horizontal',
    progressDirection: 'crescente',
    showEqualizer: false,
    audioFade: true,
    isStaticMode: false,
    showLyrics: true,
    lyricsMode: 'por_palavra',
    lyricsFontSize: 28,
    clipDuration: 15,
    audioStartTime: chorusStart,
});

const hasCustomFilters = (f) => {
    if (!f || typeof f !== 'object') return false;
    return Object.values(f).some(val => Number(val) !== 0);
};

export const loadInitialVideoFormatStates = (music, chorusStart = 0, canEdit = false) => {
    const initial = {
        '1:1': getDefaultVideoFormatState('1:1', chorusStart),
        '4:5': getDefaultVideoFormatState('4:5', chorusStart),
        '9:16': getDefaultVideoFormatState('9:16', chorusStart),
        '16:9': getDefaultVideoFormatState('16:9', chorusStart),
    };

    // 1. Configurações de vídeo: unifica banco com localStorage mais recente
    const serverVideoStates = music?.topmidia_video_settings?.video_format_states || null;
    let localVideoStates = null;
    if (canEdit && typeof window !== 'undefined') {
        try {
            const raw = localStorage.getItem(`topmidia_video_state_${music?.id}`);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    localVideoStates = parsed;
                }
            }
        } catch (_) {}
    }

    let savedVideoStates = serverVideoStates;
    if (localVideoStates) {
        const localTime = localVideoStates._saved_at ? new Date(localVideoStates._saved_at).getTime() : 0;
        const serverTime = music?.topmidia_video_settings?.updated_at ? new Date(music.topmidia_video_settings.updated_at).getTime() : 0;

        if (serverTime > localTime && localTime > 0) {
            savedVideoStates = serverVideoStates;
        } else {
            savedVideoStates = localVideoStates;
        }
    }

    // 2. Base de imagens para herança inicial sem corromper
    const imageStates = music?.topmidia_settings?.format_states || {};

    // Procura filtros e temas ativos em qualquer formato de vídeo ou imagem para harmonização
    let referenceFilters = null;
    let referenceTheme = null;

    ['1:1', '16:9', '9:16', '4:5'].forEach((f) => {
        if (!referenceFilters) {
            if (hasCustomFilters(savedVideoStates?.[f]?.filters)) {
                referenceFilters = { ...savedVideoStates[f].filters };
            } else if (hasCustomFilters(imageStates?.[f]?.filters)) {
                referenceFilters = { ...imageStates[f].filters };
            }
        }
        if (!referenceTheme) {
            if (savedVideoStates?.[f]?.theme) {
                referenceTheme = savedVideoStates[f].theme;
            } else if (imageStates?.[f]?.theme) {
                referenceTheme = imageStates[f].theme;
            }
        }
    });

    Object.keys(initial).forEach((fmt) => {
        const imgFmt = imageStates[fmt] || {};
        const vidFmt = savedVideoStates?.[fmt] || {};

        const activeFilters = (vidFmt.filters && hasCustomFilters(vidFmt.filters))
            ? { ...vidFmt.filters }
            : ((imgFmt.filters && hasCustomFilters(imgFmt.filters))
                ? { ...imgFmt.filters }
                : (referenceFilters ? { ...referenceFilters } : { ...DEFAULT_FILTERS }));

        const activeTheme = vidFmt.theme || imgFmt.theme || referenceTheme || null;

        const templateId = vidFmt.position_template_id
            || vidFmt.positionTemplateId
            || imgFmt.position_template_id
            || imgFmt.positionTemplateId
            || 'classico';

        initial[fmt] = {
            ...initial[fmt],
            positionTemplateId: templateId,
            position_template_id: templateId,
            position_template_version: 1,
            customPositions: vidFmt.customPositions !== undefined 
                ? vidFmt.customPositions 
                : (imgFmt.customPositions ? { ...imgFmt.customPositions } : {}),
            titlePosition: vidFmt.titlePosition || imgFmt.titlePosition || 'top-left',
            titleScale: vidFmt.titleScale !== undefined ? vidFmt.titleScale : (imgFmt.titleScale !== undefined ? imgFmt.titleScale : 1.0),
            composersScale: vidFmt.composersScale !== undefined ? vidFmt.composersScale : (imgFmt.composersScale !== undefined ? imgFmt.composersScale : 1.0),
            secondaryScaleRatio: vidFmt.secondaryScaleRatio !== undefined ? vidFmt.secondaryScaleRatio : (imgFmt.secondaryScaleRatio !== undefined ? imgFmt.secondaryScaleRatio : 0.60),
            logoAlign: vidFmt.logoAlign || imgFmt.logoAlign || 'right',
            filters: activeFilters,
            bgSpeed: vidFmt.bgSpeed !== undefined ? vidFmt.bgSpeed : 1.0,
            bgZoom: vidFmt.bgZoom !== undefined ? vidFmt.bgZoom : (imgFmt.bgZoom !== undefined ? imgFmt.bgZoom : 1.0),
            bgPanX: vidFmt.bgPanX !== undefined ? vidFmt.bgPanX : (imgFmt.bgPanX !== undefined ? imgFmt.bgPanX : 0),
            bgPanY: vidFmt.bgPanY !== undefined ? vidFmt.bgPanY : (imgFmt.bgPanY !== undefined ? imgFmt.bgPanY : 0),
            theme: activeTheme,
            showProgressBar: vidFmt.showProgressBar !== undefined ? vidFmt.showProgressBar : true,
            progressBarOrientation: vidFmt.progressBarOrientation || 'horizontal',
            progressDirection: vidFmt.progressDirection || 'crescente',
            showEqualizer: vidFmt.showEqualizer !== undefined ? vidFmt.showEqualizer : false,
            audioFade: vidFmt.audioFade !== undefined ? vidFmt.audioFade : true,
            isStaticMode: vidFmt.isStaticMode !== undefined ? vidFmt.isStaticMode : false,
            showLyrics: vidFmt.showLyrics !== undefined ? vidFmt.showLyrics : true,
            lyricsMode: vidFmt.lyricsMode || 'por_palavra',
            lyricsFontSize: vidFmt.lyricsFontSize || 28,
            clipDuration: vidFmt.clipDuration || 15,
            audioStartTime: (chorusStart > 0) ? chorusStart : (vidFmt.audioStartTime !== undefined ? vidFmt.audioStartTime : 0),
        };
    });

    return initial;
};

export default function GenerateVideoModal({
    isOpen,
    onClose,
    onQueueCreated,
    music,
    isAdmin = false,
    currentUser = null,
    onSettingsUpdated = null,
    initialMode = 'composer',
    hasGeneratedVideos: hasGeneratedVideosProp = null,
}) {
    if (!isOpen || !music) return null;

    const pageProps = usePage()?.props || {};
    const isPromoterMode = initialMode === 'promoter';

    const hasGeneratedVideos = useMemo(() => {
        if (hasGeneratedVideosProp !== null) return Boolean(hasGeneratedVideosProp);
        if (music?.has_video_assets !== undefined) return Boolean(music.has_video_assets);
        if (!music?.topmidia_videos || typeof music.topmidia_videos !== 'object') return false;
        if (isPromoterMode) {
            const prom = music.topmidia_videos['promoter'];
            return Boolean(prom && typeof prom === 'object' && Object.values(prom).some(f => f && Object.values(f).some(d => d?.url)));
        }
        const myComp = (music.enriched_composers || []).find(c => isComposerCurrentUser(c, currentUser));
        const compId = myComp?.id || currentUser?.id;
        if (!compId) return false;
        const compVideos = music.topmidia_videos[compId] || music.topmidia_videos[String(compId)];
        if (!compVideos || typeof compVideos !== 'object') return false;
        return Object.values(compVideos).some(f => f && Object.values(f).some(d => d?.url));
    }, [hasGeneratedVideosProp, music, currentUser, isPromoterMode]);

    const canEdit = isAdmin ? true : !hasGeneratedVideos;

    // Identifica configurações universais do refrão cadastrado na música
    const chorusSettings = useMemo(() => {
        return getChorusSettings(music);
    }, [music]);
    const chorusStartTime = chorusSettings.start;

    // Referências de Canvas e Áudio
    const canvasRef = useRef(null);
    const audioRef = useRef(null);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const audioSourceRef = useRef(null);
    const audioDestRef = useRef(null);
    const speakerGainRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const animationFrameRef = useRef(null);

    // Auto-Save System
    const autoSaveTimerRef = useRef(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saveFeedback, setSaveFeedback] = useState('');
    const reportChorusTimerRef = useRef(null);
    const [chorusReportStatus, setChorusReportStatus] = useState('');
    const loadedVideoMusicIdRef = useRef(null);
    const loadedVideoAssetsMusicIdRef = useRef(null);

    // Estados por Formato (1:1, 4:5, 9:16, 16:9) isolados do gerador de imagens
    const [videoFormatStates, setVideoFormatStates] = useState(() => loadInitialVideoFormatStates(music, chorusStartTime, canEdit));
    const [format, setFormat] = useState('1:1'); // '1:1', '4:5', '9:16', '16:9'

    // Estados de Download em Lote (Sem ZIP) e Monitoramento da Fila
    const [isDownloadingAllVideos, setIsDownloadingAllVideos] = useState(false);
    const [downloadAllVideoStatus, setDownloadAllVideoStatus] = useState('');
    const [deletingFormat, setDeletingFormat] = useState(null);
    const [videosVersion, setVideosVersion] = useState(0);
    const [showQueueModal, setShowQueueModal] = useState(false);
    const [showDraftModal, setShowDraftModal] = useState(false);

    // Estados de Formato e Duração do Vídeo com sincronização imediata no refrão
    const [clipDuration, setClipDuration] = useState(() => {
        const initialSaved = loadInitialVideoFormatStates(music, chorusStartTime, canEdit);
        return initialSaved?.['1:1']?.clipDuration || 15;
    });
    const [bgSpeed, setBgSpeed] = useState(1.0); // 0.5x a 3.0x
    const [bgZoom, setBgZoom] = useState(1.0);
    const [bgPanX, setBgPanX] = useState(0);
    const [bgPanY, setBgPanY] = useState(0);

    // Refs para garantir leitura imediata a 60 FPS no loop de renderização do canvas
    const bgSpeedRef = useRef(1.0);
    const bgZoomRef = useRef(1.0);
    const bgPanXRef = useRef(0);
    const bgPanYRef = useRef(0);

    useEffect(() => {
        bgSpeedRef.current = bgSpeed;
    }, [bgSpeed]);

    useEffect(() => {
        bgZoomRef.current = bgZoom;
    }, [bgZoom]);

    useEffect(() => {
        bgPanXRef.current = bgPanX;
    }, [bgPanX]);

    useEffect(() => {
        bgPanYRef.current = bgPanY;
    }, [bgPanY]);
    const [audioStartTime, setAudioStartTime] = useState(() => {
        return chorusStartTime > 0 ? chorusStartTime : 0;
    });
    const [audioDuration, setAudioDuration] = useState(0);

    // Tema Cromático
    const [currentTheme, setCurrentTheme] = useState(THEME_PRESETS[0]);
    const [customColorHex, setCustomColorHex] = useState('#a855f7');
    const [customThemes, setCustomThemes] = useState(() => getCustomThemes(music));
    const customThemesRef = useRef([]);

    // Sincroniza temas personalizados globalmente quando atualizados
    useEffect(() => {
        const handleThemesUpdate = (e) => {
            if (Array.isArray(e.detail)) {
                setCustomThemes(e.detail);
                customThemesRef.current = e.detail;
            } else {
                const refreshed = getCustomThemes(music);
                setCustomThemes(refreshed);
                customThemesRef.current = refreshed;
            }
        };
        window.addEventListener('topmidia_custom_themes_updated', handleThemesUpdate);
        return () => window.removeEventListener('topmidia_custom_themes_updated', handleThemesUpdate);
    }, [music]);

    // Barra de Progresso
    const [showProgressBar, setShowProgressBar] = useState(true);
    const [progressBarOrientation, setProgressBarOrientation] = useState('horizontal'); // 'horizontal' | 'vertical'
    const [progressDirection, setProgressDirection] = useState('crescente'); // 'crescente' | 'decrescente'

    // Recursos de Áudio (Equalizador e Suavização ativos por padrão)
    const [showEqualizer, setShowEqualizer] = useState(true);
    const [audioFade, setAudioFade] = useState(true);
    const isStaticMode = false;

    // Imagem de Fundo Customizada
    const [customBgUrl, setCustomBgUrl] = useState(null);
    const bgFileInputRef = useRef(null);

    // Timeline Interativa
    const timelineTrackRef = useRef(null);
    const isDraggingTimelineRef = useRef(false);

    // Letra da Mídia
    const [showLyrics, setShowLyrics] = useState(true);
    const [lyricsMode, setLyricsMode] = useState('por_palavra'); // 'por_palavra' | 'por_frase' | 'bloco_inteiro'
    const [lyricsFontSize, setLyricsFontSize] = useState(28);

    // Letra da Mídia dinâmica calculada em tempo real com base no corte selecionado
    const dynamicLyrics = useMemo(() => {
        return extractMediaLyrics(music, audioStartTime, clipDuration, audioDuration || music.duration || 120);
    }, [music, audioStartTime, clipDuration, audioDuration]);

    // Letra com timestamps reais (palavra por palavra) — prioridade absoluta para a transcrição da área de audições
    const timedLyrics = useMemo(() => {
        return extractTimedLyrics(music);
    }, [music]);

    // Estados de Reprodução e Gravação
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentAudioTime, setCurrentAudioTime] = useState(0);
    const lastReportedTimeRef = useRef(0);
    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [exportStatusText, setExportStatusText] = useState('');
    const [batchStepText, setBatchStepText] = useState('');
    const [exportElapsed, setExportElapsed] = useState(0);

    // Estados de Imagem, Textos e Diagramação
    const [customTitle, setCustomTitle] = useState('');
    const [customSubtitle, setCustomSubtitle] = useState('');
    const [titleScale, setTitleScale] = useState(1.0);
    const [composersScale, setComposersScale] = useState(1.0);
    const [secondaryScaleRatio, setSecondaryScaleRatio] = useState(0.60);
    const [titlePosition, setTitlePosition] = useState('top-left');
    const [logoAlign, setLogoAlign] = useState('right');
    const [filters, setFilters] = useState({ ...DEFAULT_FILTERS });
    const [customPositions, setCustomPositions] = useState({});
    const customPositionsRef = useRef({});
    const [positionTemplateId, setPositionTemplateId] = useState('classico');
    const [isCustomizing, setIsCustomizing] = useState(false);
    const [validationResult, setValidationResult] = useState(null);

    // Controle exclusivo de Accordion para os Parâmetros (apenas 1 aberto por vez)
    const [openSection, setOpenSection] = useState('template');
    const toggleSection = (sectionId) => {
        setOpenSection(prev => prev === sectionId ? null : sectionId);
    };
    const persistActiveStateRef = useRef(null);
    const hasExplicitThemeRef = useRef(false);

    // Compositor em Destaque
    const [composersList, setComposersList] = useState([]);
    const [activeHighlightId, setActiveHighlightId] = useState(null);
    const [activeHighlightName, setActiveHighlightName] = useState(null);

    // Cache de imagens carregadas
    const loadedImagesRef = useRef({
        cover: null,
        composers: {},
        logo: null,
    });
    const [assetsLoaded, setAssetsLoaded] = useState(false);

    // Bounding Boxes e Guias Magnéticas para Arraste e Solte de Elementos
    const boundingBoxesRef = useRef({});
    const dragTargetRef = useRef(null);
    const dragOffsetRef = useRef({ x: 0, y: 0 });
    const dragBoxRef = useRef(null);
    const magneticGuidesRef = useRef([]);

    // Variáveis de controle de áudio, exportação e animação fluida (60 FPS)
    const timeRef = useRef(0);
    const prevBeatRef = useRef(0);
    const exportCancelRef = useRef(false);
    const isExportingRef = useRef(false);
    const isMediaRecorderActiveRef = useRef(false);
    const audioTimeSyncRef = useRef({
        lastAudioTime: null,
        anchorAudioTime: 0,
        anchorTimestamp: 0,
    });
    // Blob URL do áudio em cache local — garante seek preciso sem problemas de Range header em CDN/S3
    const audioBlobUrlRef = useRef(null);

    // Determina URL de áudio da obra
    const audioUrl = useMemo(() => {
        return music.audio_url || music.file_url || music.audio_file_url || music.pre_guia_file_url || null;
    }, [music]);

    // Verifica se já existe vídeo gerado para o compositor logado nesta resolução/duração (ou versão promoter)
    const preGeneratedVideoUrl = useMemo(() => {
        if (!music?.topmidia_videos) return null;
        let compId = null;
        if (activeHighlightId === 'promoter' || isPromoterMode) {
            compId = 'promoter';
        } else {
            const myComp = (music.enriched_composers || []).find(c => isComposerCurrentUser(c, currentUser));
            compId = (isAdmin && activeHighlightId) ? activeHighlightId : (myComp?.id || currentUser?.id);
        }
        const compVideos = music.topmidia_videos[compId] || music.topmidia_videos[String(compId)];
        if (!compVideos) return null;

        const fmtVideos = compVideos[format];
        if (!fmtVideos) return null;

        return fmtVideos[clipDuration]?.url || fmtVideos[15]?.url || null;
    }, [music, currentUser, format, clipDuration, activeHighlightId, isAdmin, isPromoterMode, videosVersion]);

    // Durações que realmente possuem vídeo gerado para o compositor no formato selecionado
    const availableDurations = useMemo(() => {
        if (isPromoterMode || activeHighlightId === 'promoter') {
            const promoterVideos = music?.topmidia_videos?.['promoter'] || {};
            const fmtVideos = promoterVideos[format];
            if (!fmtVideos) return [15];
            const durs = [];
            if (fmtVideos[15]?.url) durs.push(15);
            if (fmtVideos[40]?.url) durs.push(40);
            return durs.length > 0 ? durs : [15];
        }
        if (canEdit) return [15, 40];
        if (!music?.topmidia_videos || !currentUser) return [15];
        const myComp = (music.enriched_composers || []).find(c => isComposerCurrentUser(c, currentUser));
        const compId = myComp?.id || currentUser.id;
        const compVideos = music.topmidia_videos[compId] || music.topmidia_videos[String(compId)];
        if (!compVideos) return [15];

        const fmtVideos = compVideos[format];
        if (!fmtVideos) return [15];

        const durs = [];
        if (fmtVideos[15]?.url) durs.push(15);
        if (fmtVideos[40]?.url) durs.push(40);
        return durs.length > 0 ? durs : [15];
    }, [canEdit, isAdmin, music, currentUser, format, isPromoterMode, activeHighlightId]);

    // Sincroniza clipDuration se a duração atual não estiver disponível para o compositor
    useEffect(() => {
        if ((!canEdit || isPromoterMode) && availableDurations.length > 0 && !availableDurations.includes(clipDuration)) {
            setClipDuration(availableDurations[0]);
        }
    }, [canEdit, availableDurations, clipDuration, isPromoterMode]);

    // Define se a prévia exibida deve ser o vídeo MP4 renderizado oficial (visão do compositor ou promoter)
    const isShowingRenderedVideo = (isPromoterMode || !canEdit) && !!preGeneratedVideoUrl;
    const isCurrentFormatReady = Boolean(preGeneratedVideoUrl);

    // Mapeamento de status e contagem de resoluções com vídeo gerado
    const formatReadyMap = useMemo(() => {
        let compId = null;
        if (activeHighlightId === 'promoter' || isPromoterMode) {
            compId = 'promoter';
        } else {
            const myComp = (music?.enriched_composers || []).find(c => isComposerCurrentUser(c, currentUser));
            compId = (isAdmin && activeHighlightId) ? activeHighlightId : (myComp?.id || currentUser?.id);
        }
        const compVideos = music?.topmidia_videos?.[compId] || music?.topmidia_videos?.[String(compId)] || {};
        const map = {};
        ['1:1', '4:5', '9:16', '16:9'].forEach(fmt => {
            const fmtVideos = compVideos?.[fmt];
            const hasUrl = Boolean(fmtVideos?.[clipDuration]?.url || fmtVideos?.[15]?.url || (fmtVideos && Object.values(fmtVideos).some(d => d?.url)));
            map[fmt] = hasUrl;
        });
        return map;
    }, [music, currentUser, clipDuration, activeHighlightId, isAdmin, isPromoterMode, videosVersion]);

    const availableVideosCount = useMemo(() => {
        return Object.values(formatReadyMap).filter(Boolean).length;
    }, [formatReadyMap]);

    // Auto-polling quando houver vídeos em renderização no modo de download (não-admin)
    useEffect(() => {
        if (!isOpen || !music?.id || canEdit || availableVideosCount >= 4) return;

        const timer = setInterval(() => {
            if (typeof window !== 'undefined' && document.visibilityState === 'visible') {
                router.reload({
                    only: ['musicas', 'activeQueueCount', 'mediaStats'],
                    preserveScroll: true,
                    preserveState: true,
                });
            }
        }, 4000);

        return () => clearInterval(timer);
    }, [isOpen, music?.id, canEdit, availableVideosCount]);

    // URL de Capa / Poster para o player de vídeo oficial
    const coverPosterUrl = useMemo(() => {
        return music?.cover_url || music?.cover_image_url || null;
    }, [music]);

    // Estados e Referência do Player de Vídeo Oficial Renderizado
    const renderedVideoRef = useRef(null);
    const [renderedVideoLoading, setRenderedVideoLoading] = useState(true);
    const [renderedVideoPlaying, setRenderedVideoPlaying] = useState(false);
    const [renderedVideoError, setRenderedVideoError] = useState(null);

    // Reseta estados do player ao alternar resolução ou duração
    useEffect(() => {
        setRenderedVideoLoading(true);
        setRenderedVideoPlaying(false);
        setRenderedVideoError(null);
    }, [preGeneratedVideoUrl]);

    // Alterna reprodução do vídeo oficial renderizado
    const handleToggleRenderedPlay = useCallback(() => {
        const vid = renderedVideoRef.current;
        if (!vid) return;
        if (vid.paused) {
            vid.play().catch(err => {
                console.warn('Erro ao reproduzir vídeo renderizado:', err);
            });
        } else {
            vid.pause();
        }
    }, []);

    // Notificação de divergência no refrão para Compositores
    const handleComposerChorusChange = useCallback((newStart) => {
        if (isAdmin) return;
        if (!music || !music.id) return;

        // Se o refrão for virtualmente idêntico ao cadastrado na música, não dispara alerta
        if (chorusSettings.hasChorus && Math.abs(newStart - chorusSettings.start) <= 0.5) {
            return;
        }

        if (reportChorusTimerRef.current) {
            clearTimeout(reportChorusTimerRef.current);
        }

        setChorusReportStatus('Sinalizando administradores...');

        reportChorusTimerRef.current = setTimeout(async () => {
            try {
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
                const response = await fetch(`/escritorio-virtual/topmidia/report-chorus-issue/${music.id}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken || '',
                    },
                    body: JSON.stringify({
                        suggested_start: newStart,
                        notes: `Ajuste do refrão no Estúdio de Vídeos para ${formatSeconds(newStart)}s (cadastro atual: ${formatSeconds(chorusSettings.start)}s)`,
                    }),
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    music.needs_chorus_review = true;
                    music.chorus_review_suggested_start = newStart;
                    setChorusReportStatus(`✓ Alerta enviado aos administradores (${formatSeconds(newStart)})`);
                } else {
                    setChorusReportStatus('');
                }
            } catch (err) {
                console.error('[TopMidia] Erro ao reportar refrão:', err);
                setChorusReportStatus('');
            } finally {
                setTimeout(() => setChorusReportStatus(''), 5000);
            }
        }, 1200);
    }, [music, isAdmin, chorusSettings]);

    // Salvamento síncrono/imediato no Banco de Dados com keepalive (usado para fechar modal ou ações críticas)
    const flushSaveToDatabase = async (statesToSave) => {
        if (!canEdit) return;
        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            const adminHighlightId = activeHighlightId || currentUser?.id;
            const adminHighlightName = activeHighlightName || currentUser?.nome_artistico || currentUser?.name;

            const payloadData = {
                video_format_states: statesToSave,
                custom_title: customTitle,
                custom_subtitle: customSubtitle,
                custom_themes: customThemesRef.current?.length ? customThemesRef.current : customThemes,
                admin_highlight_id: adminHighlightId,
                admin_highlight_name: adminHighlightName,
                audio_start_time: statesToSave[format]?.audioStartTime !== undefined ? statesToSave[format].audioStartTime : audioStartTime,
                clip_duration: statesToSave[format]?.clipDuration !== undefined ? statesToSave[format].clipDuration : clipDuration,
            };

            if (music) {
                music.topmidia_video_settings = {
                    ...(music.topmidia_video_settings || {}),
                    ...payloadData,
                    updated_at: new Date().toISOString(),
                };
            }

            if (onSettingsUpdated) {
                onSettingsUpdated(music.id, music.topmidia_video_settings, 'video');
            }

            await fetch(`/escritorio-virtual/topmidia/save-video-settings/${music.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken || '',
                },
                body: JSON.stringify(payloadData),
                keepalive: true,
            });
        } catch (_) {}
    };

    // Fechamento seguro do modal com flush de qualquer salvamento pendente
    const handleClose = () => {
        loadedVideoMusicIdRef.current = null;
        loadedVideoAssetsMusicIdRef.current = null;
        if (autoSaveTimerRef.current) {
            clearTimeout(autoSaveTimerRef.current);
            autoSaveTimerRef.current = null;
            flushSaveToDatabase(videoFormatStates);
        }
        onClose();
    };

    // Dispara salvamento no Banco de Dados com debounce automático
    const triggerAutoSaveToDatabase = useCallback((mergedVideoStates, delay = 800) => {
        if (!canEdit) return;

        setIsSaving(true);
        setSaveFeedback('Salvando no banco...');

        // Atualização imediata em memória do objeto da música e notificação do componente pai
        if (music) {
            music.topmidia_video_settings = {
                ...(music.topmidia_video_settings || {}),
                video_format_states: mergedVideoStates,
                custom_title: customTitle,
                custom_subtitle: customSubtitle,
                updated_at: new Date().toISOString(),
            };
        }
        if (onSettingsUpdated) {
            onSettingsUpdated(music.id, music.topmidia_video_settings, 'video');
        }

        if (autoSaveTimerRef.current) {
            clearTimeout(autoSaveTimerRef.current);
        }

        autoSaveTimerRef.current = setTimeout(async () => {
            try {
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
                const adminHighlightId = activeHighlightId || currentUser?.id;
                const adminHighlightName = activeHighlightName || currentUser?.nome_artistico || currentUser?.name;

                const response = await fetch(`/escritorio-virtual/topmidia/save-video-settings/${music.id}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken || '',
                    },
                    body: JSON.stringify({
                        video_format_states: mergedVideoStates,
                        custom_title: customTitle,
                        custom_subtitle: customSubtitle,
                        custom_themes: customThemesRef.current?.length ? customThemesRef.current : customThemes,
                        admin_highlight_id: adminHighlightId,
                        admin_highlight_name: adminHighlightName,
                        audio_start_time: mergedVideoStates[format]?.audioStartTime !== undefined ? mergedVideoStates[format].audioStartTime : audioStartTime,
                        clip_duration: mergedVideoStates[format]?.clipDuration !== undefined ? mergedVideoStates[format].clipDuration : clipDuration,
                    }),
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    setSaveFeedback('✓ Salvo no banco');
                    if (data.topmidia_video_settings) {
                        music.topmidia_video_settings = data.topmidia_video_settings;
                        if (onSettingsUpdated) {
                            onSettingsUpdated(music.id, data.topmidia_video_settings, 'video');
                        }
                    }
                    if (data.chorus_settings) {
                        music.chorus_settings = data.chorus_settings;
                    }
                    if (data.needs_chorus_review !== undefined) {
                        music.needs_chorus_review = data.needs_chorus_review;
                    }
                } else {
                    setSaveFeedback('✓ Salvo local');
                }
            } catch (err) {
                setSaveFeedback('✓ Salvo local');
            } finally {
                setIsSaving(false);
                setTimeout(() => setSaveFeedback(''), 3500);
            }
        }, delay);
    }, [music, customTitle, customSubtitle, activeHighlightId, activeHighlightName, currentUser, format, audioStartTime, clipDuration, isAdmin, onSettingsUpdated]);

    // Sincroniza estado do formato ativo com o dicionário de videoFormatStates e com o cache local + banco
    const persistActiveState = (newValues = {}, applyToAllFormats = false) => {
        setVideoFormatStates(prev => {
            const currentFormatState = prev[format] || getDefaultVideoFormatState(format, chorusStartTime);
            const currentActive = {
                ...currentFormatState,
                positionTemplateId: newValues.positionTemplateId !== undefined ? newValues.positionTemplateId : positionTemplateId,
                position_template_id: newValues.positionTemplateId !== undefined ? newValues.positionTemplateId : positionTemplateId,
                position_template_version: 1,
                customPositions: newValues.customPositions !== undefined ? newValues.customPositions : (customPositionsRef.current || {}),
                titlePosition: newValues.titlePosition !== undefined ? newValues.titlePosition : titlePosition,
                titleScale: newValues.titleScale !== undefined ? newValues.titleScale : titleScale,
                composersScale: newValues.composersScale !== undefined ? newValues.composersScale : composersScale,
                secondaryScaleRatio: newValues.secondaryScaleRatio !== undefined ? newValues.secondaryScaleRatio : secondaryScaleRatio,
                logoAlign: newValues.logoAlign !== undefined ? newValues.logoAlign : logoAlign,
                filters: newValues.filters !== undefined ? newValues.filters : filters,
                bgSpeed: newValues.bgSpeed !== undefined ? newValues.bgSpeed : bgSpeed,
                bgZoom: newValues.bgZoom !== undefined ? newValues.bgZoom : bgZoom,
                bgPanX: newValues.bgPanX !== undefined ? newValues.bgPanX : bgPanX,
                bgPanY: newValues.bgPanY !== undefined ? newValues.bgPanY : bgPanY,
                theme: newValues.theme !== undefined ? newValues.theme : currentTheme,
                showProgressBar: newValues.showProgressBar !== undefined ? newValues.showProgressBar : showProgressBar,
                progressBarOrientation: newValues.progressBarOrientation !== undefined ? newValues.progressBarOrientation : progressBarOrientation,
                progressDirection: newValues.progressDirection !== undefined ? newValues.progressDirection : progressDirection,
                showEqualizer: newValues.showEqualizer !== undefined ? newValues.showEqualizer : showEqualizer,
                audioFade: newValues.audioFade !== undefined ? newValues.audioFade : audioFade,
                isStaticMode: newValues.isStaticMode !== undefined ? newValues.isStaticMode : isStaticMode,
                showLyrics: newValues.showLyrics !== undefined ? newValues.showLyrics : showLyrics,
                lyricsMode: newValues.lyricsMode !== undefined ? newValues.lyricsMode : lyricsMode,
                lyricsFontSize: newValues.lyricsFontSize !== undefined ? newValues.lyricsFontSize : lyricsFontSize,
                clipDuration: newValues.clipDuration !== undefined ? newValues.clipDuration : clipDuration,
                audioStartTime: newValues.audioStartTime !== undefined ? newValues.audioStartTime : audioStartTime,
                ...newValues,
            };

            const updated = {
                ...prev,
                [format]: currentActive,
                _saved_at: new Date().toISOString(),
            };

            // Vivacidade e iluminação da foto sincronizam em todas as 4 resoluções de vídeo
            if (newValues.filters !== undefined || applyToAllFormats) {
                const targetF = newValues.filters !== undefined ? newValues.filters : filters;
                Object.keys(updated).forEach(fmt => {
                    updated[fmt] = {
                        ...updated[fmt],
                        filters: { ...targetF },
                    };
                });
            }

            if (canEdit && typeof window !== 'undefined') {
                try {
                    localStorage.setItem(`topmidia_video_state_${music.id}`, JSON.stringify(updated));
                } catch (_) {}
            }

            if (canEdit) {
                triggerAutoSaveToDatabase(updated, 800);
            } else if (newValues.audioStartTime !== undefined) {
                handleComposerChorusChange(newValues.audioStartTime);
            }

            return updated;
        });
    };
    persistActiveStateRef.current = persistActiveState;

    // Inicialização ao abrir modal ou trocar música
    useEffect(() => {
        if (!isOpen || !music) {
            loadedVideoMusicIdRef.current = null;
            return;
        }

        if (loadedVideoMusicIdRef.current === music.id) {
            return;
        }
        loadedVideoMusicIdRef.current = music.id;

        const chorusStart = chorusSettings.start > 0 ? chorusSettings.start : 0;
        const initialStates = loadInitialVideoFormatStates(music, chorusStart, canEdit);
        setVideoFormatStates(initialStates);

        const currentActive = initialStates[format] || initialStates['1:1'];

        const savedSettings = music.topmidia_settings || {};
        const savedVideoSettings = music.topmidia_video_settings || {};

        setCustomTitle(savedVideoSettings.custom_title || savedSettings.custom_title || music.title || '');
        const defaultSub = savedVideoSettings.custom_subtitle || savedSettings.custom_subtitle || (music.genre_name
            ? `UMA CANÇÃO • ${music.genre_name.toUpperCase()}`
            : 'UMA CANÇÃO, MUITAS HISTÓRIAS');
        setCustomSubtitle(defaultSub);

        setTitleScale(currentActive.titleScale !== undefined ? currentActive.titleScale : 1.0);
        setComposersScale(currentActive.composersScale !== undefined ? currentActive.composersScale : 1.0);
        setSecondaryScaleRatio(currentActive.secondaryScaleRatio !== undefined ? currentActive.secondaryScaleRatio : 0.60);
        setTitlePosition(currentActive.titlePosition || 'top-left');
        setLogoAlign(currentActive.logoAlign || 'right');
        setFilters(currentActive.filters || { ...DEFAULT_FILTERS });
        const initialPos = currentActive.customPositions || {};
        customPositionsRef.current = initialPos;
        setCustomPositions(initialPos);
        setPositionTemplateId(currentActive.positionTemplateId || currentActive.position_template_id || 'classico');
        const nextSpeed = currentActive.bgSpeed !== undefined ? currentActive.bgSpeed : 1.0;
        const nextZoom = currentActive.bgZoom !== undefined ? currentActive.bgZoom : 1.0;
        const nextPanX = currentActive.bgPanX !== undefined ? currentActive.bgPanX : 0;
        const nextPanY = currentActive.bgPanY !== undefined ? currentActive.bgPanY : 0;
        bgSpeedRef.current = nextSpeed;
        bgZoomRef.current = nextZoom;
        bgPanXRef.current = nextPanX;
        bgPanYRef.current = nextPanY;
        setBgSpeed(nextSpeed);
        setBgZoom(nextZoom);
        setBgPanX(nextPanX);
        setBgPanY(nextPanY);

        if (currentActive.theme) {
            setCurrentTheme(currentActive.theme);
            if (currentActive.theme.primary) setCustomColorHex(currentActive.theme.primary);
            hasExplicitThemeRef.current = true;
        } else {
            hasExplicitThemeRef.current = false;
        }

        setShowProgressBar(currentActive.showProgressBar !== undefined ? currentActive.showProgressBar : true);
        setProgressBarOrientation(currentActive.progressBarOrientation || 'horizontal');
        setProgressDirection(currentActive.progressDirection || 'crescente');
        setShowEqualizer(currentActive.showEqualizer !== undefined ? currentActive.showEqualizer : false);
        setAudioFade(currentActive.audioFade !== undefined ? currentActive.audioFade : true);

        setShowLyrics(currentActive.showLyrics !== undefined ? currentActive.showLyrics : true);
        setLyricsMode(currentActive.lyricsMode || 'por_palavra');
        setLyricsFontSize(currentActive.lyricsFontSize || 28);
        setClipDuration(currentActive.clipDuration || 15);

        const targetStart = chorusStart > 0 ? chorusStart : (currentActive.audioStartTime !== undefined ? currentActive.audioStartTime : 0);
        setAudioStartTime(targetStart);
        timeRef.current = targetStart;
        setCurrentAudioTime(targetStart);

        // Lista enriquecida de compositores
        const initialComposers = (music.enriched_composers || []).map(c => {
            const cleanSlug = c.slug || (c.name ? c.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "") : null);
            const profUrl = c.profile_url || (cleanSlug ? `https://compositor.top/p/${cleanSlug}` : null);
            return {
                ...c,
                avatar: c.avatar || c.photo || c.photo_url || c.foto || null,
                photo: c.photo || c.avatar || c.photo_url || c.foto || null,
                slug: cleanSlug,
                profile_url: profUrl,
                is_current_user: isComposerCurrentUser(c, currentUser),
            };
        });

        // Destaque inicial: o modo promoter fixa o destaque no promoter; caso contrário o usuário logado / compositor
        if (isAdmin && isPromoterMode) {
            setActiveHighlightId('promoter');
            setActiveHighlightName('Promoter');
        } else {
            let highlight = initialComposers.find(c => c.is_current_user);
            if (!highlight && (savedVideoSettings.admin_highlight_id || savedSettings.admin_highlight_id)) {
                const hId = savedVideoSettings.admin_highlight_id || savedSettings.admin_highlight_id;
                if (isAdmin || String(hId) !== 'promoter') {
                    highlight = initialComposers.find(c => String(c.id) === String(hId));
                }
            }
            if (!highlight) {
                highlight = initialComposers.find(c => c.is_main) || initialComposers[0];
            }

            if (highlight) {
                setActiveHighlightId(highlight.id || null);
                setActiveHighlightName(highlight.name || null);
            }
        }

        setComposersList(initialComposers);

        setIsPlaying(false);
        setExportProgress(0);
        setIsExporting(false);
        // Limpa o cache de Blob ao trocar de música para forçar novo download
        audioBlobUrlRef.current = null;

        const loadedCustom = getCustomThemes(music);
        setCustomThemes(loadedCustom);
        customThemesRef.current = loadedCustom;

        return () => {
            loadedVideoMusicIdRef.current = null;
        };
    }, [isOpen, music?.id, currentUser, isAdmin, isPromoterMode]);

    // Pré-carregamento dos assets gráficos e sugestão automática de cor
    useEffect(() => {
        if (!isOpen || !music) {
            loadedVideoAssetsMusicIdRef.current = null;
            return;
        }

        if (loadedVideoAssetsMusicIdRef.current === music.id) {
            return;
        }
        loadedVideoAssetsMusicIdRef.current = music.id;

        let isMounted = true;
        setAssetsLoaded(false);

        const loadAll = async () => {
            // Inicia cache do áudio em segundo plano imediatamente para seek e exportação instantâneos
            if (audioUrl) {
                cacheAudioBlob(audioUrl).then(blobUrl => {
                    if (isMounted && blobUrl) {
                        audioBlobUrlRef.current = blobUrl;
                    }
                }).catch(() => {});
            }

            await ensureFontLoaded();

            const coverUrl = music.cover_url || music.cover_image_url;
            const coverImg = coverUrl ? await loadImage(coverUrl) : null;
            const logoImg = await loadImage('/images/logo-branca-1000.svg');

            const compImgs = {};
            for (const comp of (music.enriched_composers || [])) {
                if (comp.photo) {
                    const loaded = await loadImage(comp.photo);
                    if (comp.id) compImgs[comp.id] = loaded;
                    if (comp.name) compImgs[comp.name] = loaded;
                }
            }

            if (isMounted) {
                loadedImagesRef.current = {
                    cover: coverImg,
                    composers: compImgs,
                    logo: logoImg,
                };

                // Sugere cor de tema a partir da capa se não houver tema prévio configurado
                if (coverImg && !hasExplicitThemeRef.current) {
                    const suggestedTheme = extractDominantCoverColor(coverImg);
                    if (suggestedTheme && suggestedTheme.primary) {
                        setCurrentTheme(suggestedTheme);
                        setCustomColorHex(suggestedTheme.primary);
                    }
                }

                setAssetsLoaded(true);
            }
        };

        loadAll();

        return () => {
            isMounted = false;
            loadedVideoAssetsMusicIdRef.current = null;
        };
    }, [isOpen, music?.id]);

    // Inicialização do Web Audio API para análise de batida
    const initWebAudio = () => {
        if (audioContextRef.current) return;

        try {
            const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtxClass) return;

            const ctx = new AudioCtxClass();
            audioContextRef.current = ctx;

            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.8;
            analyserRef.current = analyser;

            if (audioRef.current) {
                const source = ctx.createMediaElementSource(audioRef.current);
                audioSourceRef.current = source;
                source.connect(analyser);

                // Controla o volume dos alto-falantes para silenciamento absoluto durante a geração de vídeos
                const speakerGain = ctx.createGain();
                speakerGain.gain.value = 1.0;
                speakerGainRef.current = speakerGain;
                analyser.connect(speakerGain);
                speakerGain.connect(ctx.destination);
            }
        } catch (err) {
            console.warn('[TopMidia Video] Web Audio API fallback:', err);
        }
    };

    const handleAudioLoadedMetadata = () => {
        if (audioRef.current) {
            const dur = audioRef.current.duration;
            setAudioDuration(dur);
            const initialStart = chorusStartTime > 0 ? chorusStartTime : 0;
            const targetStart = (initialStart + clipDuration > dur)
                ? Math.max(0, dur - clipDuration)
                : initialStart;
            setAudioStartTime(targetStart);
            timeRef.current = targetStart;
            setCurrentAudioTime(targetStart);
            try {
                audioRef.current.currentTime = targetStart;
            } catch (_) {}
        }
    };

    // Alternar Reprodução Confiável (HyperFrames Player ou Áudio de fallback)
    const handleTogglePlay = async () => {
        const audio = audioRef.current;
        if (!audio || !audioUrl) {
            setIsPlaying(prev => !prev);
            return;
        }

        initWebAudio();

        if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
            try { await audioContextRef.current.resume(); } catch (_) {}
        }

        // Se o áudio estiver tocando (ou estado isPlaying=true), pausa imediatamente
        if (!audio.paused || isPlaying) {
            audio.pause();
            setIsPlaying(false);
            return;
        }

        // Garante o Blob URL em cache (baixa apenas na primeira vez, depois reutiliza)
        if (!audioBlobUrlRef.current) {
            try {
                audioBlobUrlRef.current = await cacheAudioBlob(audioUrl);
            } catch (_) {}
        }

        const srcToUse = audioBlobUrlRef.current || audioUrl;

        // Troca o src para o Blob (ou URL original como fallback)
        // Depois aguarda onloadedmetadata para fazer o seek e iniciar o play —
        // EXATAMENTE o padrão da vitrine que elimina problemas de Range header
        audio.pause();
        audio.src = srcToUse;
        audio.load();

        await new Promise((resolve) => {
            const onReady = () => {
                audio.removeEventListener('loadedmetadata', onReady);
                audio.removeEventListener('error', onReady);
                resolve();
            };
            audio.addEventListener('loadedmetadata', onReady, { once: true });
            audio.addEventListener('error', onReady, { once: true });
            // Salvaguarda: se o evento não disparar em 3s, continua
            setTimeout(resolve, 3000);
        });

        // Agora o áudio está carregado — seek exato e confiável
        const target = Math.min(audio.duration || audioStartTime, Math.max(0, audioStartTime));
        try { audio.currentTime = target; } catch (_) {}
        timeRef.current = target;
        lastReportedTimeRef.current = target;
        setCurrentAudioTime(target);

        try {
            await audio.play();
            setIsPlaying(true);
        } catch (err) {
            console.warn('[TopMidia] Erro ao reproduzir:', err);
            setIsPlaying(false);
        }
    };

    // Upload de Imagem de Fundo Customizada
    const handleBgImageUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            const dataUrl = event.target.result;
            setCustomBgUrl(dataUrl);

            const img = await loadImage(dataUrl);
            if (img) {
                loadedImagesRef.current.cover = img;
                const suggested = extractDominantCoverColor(img);
                if (suggested && suggested.primary) {
                    setCurrentTheme(suggested);
                    setCustomColorHex(suggested.primary);
                }
                showSystemAlert({
                    title: 'Fundo Personalizado Aplicado!',
                    text: 'A nova imagem de fundo foi definida para a geração do vídeo.',
                    icon: 'success',
                    timer: 2000,
                });
            }
        };
        reader.readAsDataURL(file);
    };

    // Restaurar Capa Original da Música
    const handleRestoreOriginalCover = async () => {
        setCustomBgUrl(null);
        const coverUrl = music.cover_url || music.cover_image_url;
        const coverImg = coverUrl ? await loadImage(coverUrl) : null;
        loadedImagesRef.current.cover = coverImg;
        if (coverImg) {
            const suggested = extractDominantCoverColor(coverImg);
            if (suggested && suggested.primary) {
                setCurrentTheme(suggested);
                setCustomColorHex(suggested.primary);
            }
        }
        showSystemAlert({
            title: 'Capa Restaurada!',
            text: 'A imagem de capa oficial da música foi restabelecida como fundo.',
            icon: 'info',
            timer: 1800,
        });
    };

    // Movimentação Livre da Área Delimitada na Linha do Tempo
    const handleTimelineScrub = (clientX) => {
        if (!timelineTrackRef.current) return;
        const rect = timelineTrackRef.current.getBoundingClientRect();
        const totalDur = audioDuration || 120;
        const maxStart = Math.max(0, totalDur - clipDuration);
        if (rect.width <= 0 || maxStart <= 0) return;

        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const targetSecond = Math.round(ratio * totalDur);
        const newStart = Math.max(0, Math.min(maxStart, Math.round(targetSecond - clipDuration / 2)));

        setAudioStartTime(newStart);
        setCurrentAudioTime(newStart);
        timeRef.current = newStart;
        if (audioRef.current) {
            audioRef.current.currentTime = newStart;
        }
    };

    const handleTimelinePointerDown = (e) => {
        isDraggingTimelineRef.current = true;
        const clientX = e.clientX ?? e.touches?.[0]?.clientX;
        if (clientX !== undefined) {
            handleTimelineScrub(clientX);
        }
    };

    const handleTimelinePointerMove = (e) => {
        if (!isDraggingTimelineRef.current) return;
        const clientX = e.clientX ?? e.touches?.[0]?.clientX;
        if (clientX !== undefined) {
            handleTimelineScrub(clientX);
        }
    };

    const handleTimelinePointerUp = () => {
        if (isDraggingTimelineRef.current) {
            isDraggingTimelineRef.current = false;
            persistActiveState({ audioStartTime: timeRef.current });
        }
    };

    // Listeners globais para movimento suave de arraste na linha do tempo e canvas
    useEffect(() => {
        const handleGlobalMove = (e) => {
            if (isDraggingTimelineRef.current) {
                const clientX = e.clientX ?? e.touches?.[0]?.clientX;
                if (clientX !== undefined) {
                    handleTimelineScrub(clientX);
                }
            }
        };

        const handleGlobalUp = () => {
            if (isDraggingTimelineRef.current) {
                isDraggingTimelineRef.current = false;
                if (persistActiveStateRef.current) {
                    persistActiveStateRef.current({ audioStartTime: timeRef.current });
                }
            }
            if (dragTargetRef.current) {
                dragTargetRef.current = null;
                if (persistActiveStateRef.current) {
                    persistActiveStateRef.current({ customPositions: customPositionsRef.current });
                }
            }
        };

        window.addEventListener('mousemove', handleGlobalMove);
        window.addEventListener('mouseup', handleGlobalUp);
        window.addEventListener('touchmove', handleGlobalMove);
        window.addEventListener('touchend', handleGlobalUp);

        return () => {
            window.removeEventListener('mousemove', handleGlobalMove);
            window.removeEventListener('mouseup', handleGlobalUp);
            window.removeEventListener('touchmove', handleGlobalMove);
            window.removeEventListener('touchend', handleGlobalUp);
        };
    }, []);

    // Sugerir cor da capa manualmente
    const handleSuggestColorFromCover = () => {
        if (loadedImagesRef.current.cover) {
            const suggested = extractDominantCoverColor(loadedImagesRef.current.cover);
            const savedTheme = saveCustomTheme(suggested.primary, music);
            const applied = savedTheme || suggested;
            setCurrentTheme(applied);
            setCustomColorHex(applied.primary);
            hasExplicitThemeRef.current = true;
            const updated = getCustomThemes(music);
            setCustomThemes(updated);
            customThemesRef.current = updated;
            persistActiveState({ theme: applied });
            showSystemAlert({
                title: 'Cor Sugerida Aplicada!',
                text: `Aplicamos o tom dominante identificado na capa da música (${applied.primary}).`,
                icon: 'success',
                timer: 2000,
            });
        }
    };

    // Atualização de filtro individual sincronizada para todos os formatos de vídeo
    const handleFilterChange = (filterKey, value) => {
        const nextFilters = {
            ...filters,
            [filterKey]: Number(value),
        };
        setFilters(nextFilters);
        persistActiveState({ filters: nextFilters }, true);
    };

    // Reset de todos os 7 filtros sincronizado
    const handleResetFilters = () => {
        setFilters({ ...DEFAULT_FILTERS });
        persistActiveState({ filters: { ...DEFAULT_FILTERS } }, true);
    };

    // Troca de formato (1:1, 4:5, 9:16, 16:9) isolando configurações de cada dimensão
    const handleFormatChange = (newFmt) => {
        if (newFmt === format) return;

        // 1. Salva estado da dimensão atual antes de trocar
        const currentActive = {
            positionTemplateId,
            position_template_id: positionTemplateId,
            position_template_version: 1,
            customPositions: customPositionsRef.current || {},
            titlePosition,
            titleScale,
            composersScale,
            secondaryScaleRatio,
            logoAlign,
            filters,
            bgSpeed: bgSpeedRef.current !== undefined ? bgSpeedRef.current : bgSpeed,
            bgZoom: bgZoomRef.current !== undefined ? bgZoomRef.current : bgZoom,
            bgPanX: bgPanXRef.current !== undefined ? bgPanXRef.current : bgPanX,
            bgPanY: bgPanYRef.current !== undefined ? bgPanYRef.current : bgPanY,
            theme: currentTheme,
            showProgressBar,
            progressBarOrientation,
            progressDirection,
            showEqualizer,
            audioFade,
            isStaticMode,
            showLyrics,
            lyricsMode,
            lyricsFontSize,
            clipDuration,
            audioStartTime: audioStartTime,
        };

        const updatedStates = {
            ...videoFormatStates,
            [format]: currentActive,
        };

        // 2. Carrega configurações do novo formato selecionado
        const nextState = updatedStates[newFmt] || getDefaultVideoFormatState(newFmt, chorusStartTime);

        setVideoFormatStates(updatedStates);
        setFormat(newFmt);

        // 3. Aplica todos os parâmetros do novo formato aos estados do canvas
        const nextTemplateId = nextState.positionTemplateId || nextState.position_template_id || positionTemplateId || 'classico';
        setPositionTemplateId(nextTemplateId);

        let nextPositions = nextState.customPositions || {};
        if (typeof nextTemplateId === 'string' && nextTemplateId.startsWith('custom_') && (!nextState.customPositions || Object.keys(nextState.customPositions).length === 0)) {
            const customTmpl = getCustomTemplateById(nextTemplateId, 'video');
            if (customTmpl) {
                const applied = applyCustomTemplateToFormat(customTmpl, newFmt, nextState);
                if (applied.customPositions) {
                    nextPositions = applied.customPositions;
                }
                if (applied.titlePosition) nextState.titlePosition = applied.titlePosition;
                if (applied.titleScale !== undefined) nextState.titleScale = applied.titleScale;
                if (applied.composersScale !== undefined) nextState.composersScale = applied.composersScale;
                if (applied.secondaryScaleRatio !== undefined) nextState.secondaryScaleRatio = applied.secondaryScaleRatio;
                if (applied.logoAlign) nextState.logoAlign = applied.logoAlign;
                if (applied.videoFields) {
                    if (applied.videoFields.showProgressBar !== undefined) nextState.showProgressBar = applied.videoFields.showProgressBar;
                    if (applied.videoFields.progressBarOrientation) nextState.progressBarOrientation = applied.videoFields.progressBarOrientation;
                    if (applied.videoFields.progressDirection) nextState.progressDirection = applied.videoFields.progressDirection;
                    if (applied.videoFields.showEqualizer !== undefined) nextState.showEqualizer = applied.videoFields.showEqualizer;
                    if (applied.videoFields.showLyrics !== undefined) nextState.showLyrics = applied.videoFields.showLyrics;
                    if (applied.videoFields.lyricsMode) nextState.lyricsMode = applied.videoFields.lyricsMode;
                }
            }
        }
        customPositionsRef.current = nextPositions;
        setCustomPositions(nextPositions);

        setTitlePosition(nextState.titlePosition || 'top-left');
        setTitleScale(nextState.titleScale !== undefined ? nextState.titleScale : 1.0);
        setComposersScale(nextState.composersScale !== undefined ? nextState.composersScale : 1.0);
        setSecondaryScaleRatio(nextState.secondaryScaleRatio !== undefined ? nextState.secondaryScaleRatio : 0.60);
        setLogoAlign(nextState.logoAlign || 'right');
        
        // Garante que o novo formato mantenha a vivacidade ativa calibrada
        const targetFilters = (nextState.filters && hasCustomFilters(nextState.filters))
            ? { ...nextState.filters }
            : (hasCustomFilters(filters) ? { ...filters } : { ...DEFAULT_FILTERS });
        setFilters(targetFilters);
        const nextSpeed = nextState.bgSpeed !== undefined ? nextState.bgSpeed : 1.0;
        const nextZoom = nextState.bgZoom !== undefined ? nextState.bgZoom : 1.0;
        const nextPanX = nextState.bgPanX !== undefined ? nextState.bgPanX : 0;
        const nextPanY = nextState.bgPanY !== undefined ? nextState.bgPanY : 0;
        bgSpeedRef.current = nextSpeed;
        bgZoomRef.current = nextZoom;
        bgPanXRef.current = nextPanX;
        bgPanYRef.current = nextPanY;
        setBgSpeed(nextSpeed);
        setBgZoom(nextZoom);
        setBgPanX(nextPanX);
        setBgPanY(nextPanY);

        if (nextState.theme) {
            setCurrentTheme(nextState.theme);
            if (nextState.theme.primary) setCustomColorHex(nextState.theme.primary);
            hasExplicitThemeRef.current = true;
        }

        setShowProgressBar(nextState.showProgressBar !== undefined ? nextState.showProgressBar : true);
        setProgressBarOrientation(nextState.progressBarOrientation || 'horizontal');
        setProgressDirection(nextState.progressDirection || 'crescente');
        setShowEqualizer(nextState.showEqualizer !== undefined ? nextState.showEqualizer : false);
        setAudioFade(nextState.audioFade !== undefined ? nextState.audioFade : true);

        setShowLyrics(nextState.showLyrics !== undefined ? nextState.showLyrics : true);
        setLyricsMode(nextState.lyricsMode || 'por_palavra');
        setLyricsFontSize(nextState.lyricsFontSize || 28);
        setClipDuration(nextState.clipDuration || 15);

        const targetStart = nextState.audioStartTime !== undefined ? nextState.audioStartTime : chorusStartTime;
        setAudioStartTime(targetStart);
        timeRef.current = targetStart;
        setCurrentAudioTime(targetStart);
        if (audioRef.current) {
            audioRef.current.currentTime = targetStart;
        }

        // 4. Salva localmente e dispara auto-save para o banco
        if (canEdit) {
            if (typeof window !== 'undefined') {
                try {
                    localStorage.setItem(`topmidia_video_state_${music.id}`, JSON.stringify(updatedStates));
                } catch (_) {}
            }
            triggerAutoSaveToDatabase(updatedStates, 500);
        }
    };

    // Seleção de Template de Posicionamento aplicando como base determinística para todos os 4 formatos de vídeo
    const handleSelectTemplate = (tmplId) => {
        setPositionTemplateId(tmplId);

        const allFormats = ['1:1', '4:5', '9:16', '16:9'];
        const updatedStates = { ...videoFormatStates };

        // Se for template customizado, aplicamos as posições pré-definidas para cada formato
        if (typeof tmplId === 'string' && tmplId.startsWith('custom_')) {
            const customTmpl = getCustomTemplateById(tmplId, 'video');
            if (customTmpl) {
                allFormats.forEach(fmt => {
                    const prevFmtState = updatedStates[fmt] || getDefaultVideoFormatState(fmt, chorusStartTime);
                    const appliedFmt = applyCustomTemplateToFormat(customTmpl, fmt, {
                        ...prevFmtState,
                        format: fmt,
                    });
                    if (appliedFmt) {
                        updatedStates[fmt] = {
                            ...prevFmtState,
                            positionTemplateId: tmplId,
                            position_template_id: tmplId,
                            position_template_version: 1,
                            customPositions: appliedFmt.customPositions ? { ...appliedFmt.customPositions } : {},
                            titlePosition: appliedFmt.titlePosition || prevFmtState.titlePosition || 'top-left',
                            titleScale: appliedFmt.titleScale !== undefined ? appliedFmt.titleScale : (prevFmtState.titleScale || 1.0),
                            composersScale: appliedFmt.composersScale !== undefined ? appliedFmt.composersScale : (prevFmtState.composersScale || 1.0),
                            secondaryScaleRatio: appliedFmt.secondaryScaleRatio !== undefined ? appliedFmt.secondaryScaleRatio : (prevFmtState.secondaryScaleRatio || 0.60),
                            logoAlign: appliedFmt.logoAlign || prevFmtState.logoAlign || 'right',
                            ...(appliedFmt.videoFields || {}),
                        };
                    } else {
                        updatedStates[fmt] = {
                            ...prevFmtState,
                            positionTemplateId: tmplId,
                            position_template_id: tmplId,
                            customPositions: {},
                        };
                    }
                });

                setVideoFormatStates(updatedStates);

                // Aplica imediatamente para a resolução atualmente ativa na tela
                const currentApplied = updatedStates[format] || getDefaultVideoFormatState(format, chorusStartTime);
                setCustomPositions(currentApplied.customPositions ? { ...currentApplied.customPositions } : {});
                customPositionsRef.current = currentApplied.customPositions ? { ...currentApplied.customPositions } : {};
                if (currentApplied.titlePosition) setTitlePosition(currentApplied.titlePosition);
                if (currentApplied.titleScale !== undefined) setTitleScale(currentApplied.titleScale);
                if (currentApplied.composersScale !== undefined) setComposersScale(currentApplied.composersScale);
                if (currentApplied.secondaryScaleRatio !== undefined) setSecondaryScaleRatio(currentApplied.secondaryScaleRatio);
                if (currentApplied.logoAlign) setLogoAlign(currentApplied.logoAlign);

                if (currentApplied.showProgressBar !== undefined) setShowProgressBar(currentApplied.showProgressBar);
                if (currentApplied.progressBarOrientation) setProgressBarOrientation(currentApplied.progressBarOrientation);
                if (currentApplied.progressDirection) setProgressDirection(currentApplied.progressDirection);
                if (currentApplied.showEqualizer !== undefined) setShowEqualizer(currentApplied.showEqualizer);
                if (currentApplied.showLyrics !== undefined) setShowLyrics(currentApplied.showLyrics);
                if (currentApplied.lyricsMode) setLyricsMode(currentApplied.lyricsMode);

                if (canEdit && typeof window !== 'undefined') {
                    try {
                        localStorage.setItem(`topmidia_video_state_${music.id}`, JSON.stringify(updatedStates));
                    } catch (_) {}
                    triggerAutoSaveToDatabase(updatedStates, 400);
                }
                return;
            }
        }

        // Se for template padrão do sistema
        allFormats.forEach(fmt => {
            const prevFmtState = updatedStates[fmt] || getDefaultVideoFormatState(fmt, chorusStartTime);
            updatedStates[fmt] = {
                ...prevFmtState,
                positionTemplateId: tmplId,
                position_template_id: tmplId,
                position_template_version: 1,
                customPositions: {},
            };
        });

        setVideoFormatStates(updatedStates);
        setCustomPositions({});
        customPositionsRef.current = {};
        if (canEdit && typeof window !== 'undefined') {
            try {
                localStorage.setItem(`topmidia_video_state_${music.id}`, JSON.stringify(updatedStates));
            } catch (_) {}
            triggerAutoSaveToDatabase(updatedStates, 400);
        }
    };

    // Restauração das posições e dimensões padrão calculadas pelo template ativo
    const handleResetPositions = () => {
        if (typeof positionTemplateId === 'string' && positionTemplateId.startsWith('custom_')) {
            const customTmpl = getCustomTemplateById(positionTemplateId, 'video');
            const applied = customTmpl ? applyCustomTemplateToFormat(customTmpl, format, {
                titlePosition,
                titleScale,
                composersScale,
                secondaryScaleRatio,
                logoAlign,
                customPositions: {},
                videoFields: {
                    showProgressBar,
                    progressBarOrientation,
                    progressDirection,
                    showEqualizer,
                    showLyrics,
                    lyricsMode,
                }
            }) : null;

            if (applied) {
                const newPos = applied.customPositions ? { ...applied.customPositions } : {};
                setCustomPositions(newPos);
                customPositionsRef.current = newPos;
                if (applied.titlePosition) setTitlePosition(applied.titlePosition);
                if (applied.titleScale !== undefined) setTitleScale(applied.titleScale);
                if (applied.composersScale !== undefined) setComposersScale(applied.composersScale);
                if (applied.secondaryScaleRatio !== undefined) setSecondaryScaleRatio(applied.secondaryScaleRatio);
                if (applied.logoAlign) setLogoAlign(applied.logoAlign);
                if (applied.videoFields) {
                    if (applied.videoFields.showProgressBar !== undefined) setShowProgressBar(applied.videoFields.showProgressBar);
                    if (applied.videoFields.progressBarOrientation) setProgressBarOrientation(applied.videoFields.progressBarOrientation);
                    if (applied.videoFields.progressDirection) setProgressDirection(applied.videoFields.progressDirection);
                    if (applied.videoFields.showEqualizer !== undefined) setShowEqualizer(applied.videoFields.showEqualizer);
                    if (applied.videoFields.showLyrics !== undefined) setShowLyrics(applied.videoFields.showLyrics);
                    if (applied.videoFields.lyricsMode) setLyricsMode(applied.videoFields.lyricsMode);
                }

                persistActiveState({
                    customPositions: newPos,
                    titlePosition: applied.titlePosition || titlePosition,
                    titleScale: applied.titleScale ?? titleScale,
                    composersScale: applied.composersScale ?? composersScale,
                    secondaryScaleRatio: applied.secondaryScaleRatio ?? secondaryScaleRatio,
                    logoAlign: applied.logoAlign || logoAlign,
                    showProgressBar: applied.videoFields?.showProgressBar ?? showProgressBar,
                    progressBarOrientation: applied.videoFields?.progressBarOrientation ?? progressBarOrientation,
                    progressDirection: applied.videoFields?.progressDirection ?? progressDirection,
                    showEqualizer: applied.videoFields?.showEqualizer ?? showEqualizer,
                    showLyrics: applied.videoFields?.showLyrics ?? showLyrics,
                    lyricsMode: applied.videoFields?.lyricsMode ?? lyricsMode,
                });
                return;
            }
        }

        setCustomPositions({});
        customPositionsRef.current = {};
        persistActiveState({
            customPositions: {},
        });
    };

    // Alterna o destaque visual dos compositores (Admin ou Simulação de Destaque)
    const handleSetHighlight = (comp) => {
        const compId = comp.id || null;
        const compName = comp.name || null;
        setActiveHighlightId(compId);
        setActiveHighlightName(compName);
        setComposersList(prev => prev.map(c => ({
            ...c,
            is_current_user: isSameComposer(c, comp),
        })));
        persistActiveState({ activeHighlightId: compId, activeHighlightName: compName });
    };

    // Sistema de Arraste e Solte no Canvas com Detecção Magnética de Alinhamento (Snapping)
    const handleCanvasPointerDown = (e) => {
        if (!canEdit) return; // Apenas admin ou compositor em edição pode reposicionar elementos no template
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
        const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);
        if (clientX === undefined || clientY === undefined) return;

        const canvasX = (clientX - rect.left) * scaleX;
        const canvasY = (clientY - rect.top) * scaleY;

        const boxes = boundingBoxesRef.current;

        // 1. Verifica colisão: Logomarca (Prioridade Máxima: nada fica por cima da logo)
        if (boxes.logoBox) {
            const lb = boxes.logoBox;
            if (canvasX >= lb.x && canvasX <= lb.x + lb.width && canvasY >= lb.y && canvasY <= lb.y + lb.height) {
                dragTargetRef.current = 'logo';
                dragOffsetRef.current = { x: canvasX - lb.x, y: canvasY - lb.y };
                dragBoxRef.current = { ...lb, isCenterBased: false };
                return;
            }
        }

        // 2. Verifica colisão: Barra de Progresso
        if (boxes.progressBarBox) {
            const pb = boxes.progressBarBox;
            if (canvasX >= pb.x && canvasX <= pb.x + pb.width && canvasY >= pb.y && canvasY <= pb.y + pb.height) {
                dragTargetRef.current = 'progressBar';
                dragOffsetRef.current = { x: canvasX - pb.x, y: canvasY - pb.y };
                dragBoxRef.current = { ...pb, isCenterBased: false };
                return;
            }
        }

        // 3. Verifica colisão: Letra da Mídia
        if (boxes.lyricsBox) {
            const lb = boxes.lyricsBox;
            if (canvasX >= lb.x && canvasX <= lb.x + lb.width && canvasY >= lb.y && canvasY <= lb.y + lb.height) {
                dragTargetRef.current = 'lyrics';
                dragOffsetRef.current = { x: canvasX - lb.cx, y: canvasY - lb.cy };
                dragBoxRef.current = { ...lb, isCenterBased: true };
                return;
            }
        }

        // 4. Verifica colisão: Equalizador Sonoro
        if (boxes.equalizerBox) {
            const eb = boxes.equalizerBox;
            if (canvasX >= eb.x && canvasX <= eb.x + eb.width && canvasY >= eb.y && canvasY <= eb.y + eb.height) {
                dragTargetRef.current = 'equalizer';
                dragOffsetRef.current = { x: canvasX - (eb.x + eb.width / 2), y: canvasY - (eb.y + eb.height / 2) };
                dragBoxRef.current = { ...eb, isCenterBased: true, cx: eb.x + eb.width / 2, cy: eb.y + eb.height / 2 };
                return;
            }
        }

        // 5. Verifica colisão: Título e Subtítulo
        if (boxes.titleBox) {
            const tb = boxes.titleBox;
            if (canvasX >= tb.x && canvasX <= tb.x + tb.width && canvasY >= tb.y && canvasY <= tb.y + tb.height) {
                dragTargetRef.current = 'title';
                dragOffsetRef.current = { x: canvasX - tb.x, y: canvasY - tb.y };
                dragBoxRef.current = { ...tb, isCenterBased: false };
                return;
            }
        }

        // 6. Verifica colisão: Compositores (Avatares circulares)
        if (boxes.composers && boxes.composers.length > 0) {
            for (const cBox of boxes.composers) {
                const dist = Math.hypot(canvasX - cBox.cx, canvasY - cBox.cy);
                if (dist <= cBox.radius + 18) {
                    const slotKey = cBox.slotKey || `slot_${cBox.slotIndex}`;
                    dragTargetRef.current = slotKey;
                    dragOffsetRef.current = { x: canvasX - cBox.cx, y: canvasY - cBox.cy };
                    dragBoxRef.current = { ...cBox, isCenterBased: true };
                    return;
                }
            }
        }
    };

    const handleCanvasPointerMove = (e) => {
        if (!canEdit) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const clientX = e.clientX || (e.touches && e.touches[0]?.clientX);
        const clientY = e.clientY || (e.touches && e.touches[0]?.clientY);
        if (clientX === undefined || clientY === undefined) return;

        const canvasX = (clientX - rect.left) * scaleX;
        const canvasY = (clientY - rect.top) * scaleY;

        if (!dragTargetRef.current) {
            const boxes = boundingBoxesRef.current;
            let hit = false;
            if (boxes) {
                if (boxes.logoBox && canvasX >= boxes.logoBox.x && canvasX <= boxes.logoBox.x + boxes.logoBox.width && canvasY >= boxes.logoBox.y && canvasY <= boxes.logoBox.y + boxes.logoBox.height) hit = true;
                else if (boxes.progressBarBox && canvasX >= boxes.progressBarBox.x && canvasX <= boxes.progressBarBox.x + boxes.progressBarBox.width && canvasY >= boxes.progressBarBox.y && canvasY <= boxes.progressBarBox.y + boxes.progressBarBox.height) hit = true;
                else if (boxes.lyricsBox && Math.abs(canvasX - boxes.lyricsBox.cx) <= (boxes.lyricsBox.width || 200)/2 && Math.abs(canvasY - boxes.lyricsBox.cy) <= (boxes.lyricsBox.height || 60)/2) hit = true;
                else if (boxes.equalizerBox && canvasX >= boxes.equalizerBox.x && canvasX <= boxes.equalizerBox.x + boxes.equalizerBox.width && canvasY >= boxes.equalizerBox.y && canvasY <= boxes.equalizerBox.y + boxes.equalizerBox.height) hit = true;
                else if (boxes.titleBox && canvasX >= boxes.titleBox.x && canvasX <= boxes.titleBox.x + boxes.titleBox.width && canvasY >= boxes.titleBox.y && canvasY <= boxes.titleBox.y + boxes.titleBox.height) hit = true;
                else if (boxes.composers && boxes.composers.some(c => Math.hypot(canvasX - c.cx, canvasY - c.cy) <= c.radius + 18)) hit = true;
            }
            canvas.style.cursor = hit ? 'grab' : 'default';
            return;
        }

        canvas.style.cursor = 'grabbing';

        const target = dragTargetRef.current;
        const offset = dragOffsetRef.current;
        const dragBox = dragBoxRef.current;

        let targetX = Math.round(canvasX - offset.x);
        let targetY = Math.round(canvasY - offset.y);

        const guides = [];
        const cWidth = canvas.width;
        const cHeight = canvas.height;

        if (dragBox) {
            const isCenterBased = !!dragBox.isCenterBased;
            const boxW = dragBox.width || (isCenterBased ? (dragBox.radius ? dragBox.radius * 2 : 120) : 120);
            const boxH = dragBox.height || (isCenterBased ? (dragBox.radius ? dragBox.radius * 2 : 60) : 60);

            const boxCenterX = isCenterBased ? targetX : (targetX + boxW / 2);
            const boxCenterY = isCenterBased ? targetY : (targetY + boxH / 2);

            const snapThreshold = 18; // Tolerância magnética de 18px

            // Coleta os demais elementos da tela para alinhamento entre elementos
            const otherBoxes = [];
            const boxes = boundingBoxesRef.current;
            if (boxes) {
                if (boxes.logoBox && target !== 'logo') otherBoxes.push({ ...boxes.logoBox, isCenterBased: false, id: 'logo' });
                if (boxes.titleBox && target !== 'title') otherBoxes.push({ ...boxes.titleBox, isCenterBased: false, id: 'title' });
                if (boxes.progressBarBox && target !== 'progressBar') otherBoxes.push({ ...boxes.progressBarBox, isCenterBased: false, id: 'progressBar' });
                if (boxes.lyricsBox && target !== 'lyrics') otherBoxes.push({ ...boxes.lyricsBox, isCenterBased: true, id: 'lyrics' });
                if (boxes.equalizerBox && target !== 'equalizer') otherBoxes.push({ ...boxes.equalizerBox, isCenterBased: true, cx: boxes.equalizerBox.x + boxes.equalizerBox.width / 2, cy: boxes.equalizerBox.y + boxes.equalizerBox.height / 2, id: 'equalizer' });
                if (Array.isArray(boxes.composers)) {
                    boxes.composers.forEach(c => {
                        const sKey = c.slotKey || `slot_${c.slotIndex}`;
                        if (target !== sKey) {
                            otherBoxes.push({ ...c, isCenterBased: true, id: sKey });
                        }
                    });
                }
            }

            // Alvos de Snapping X: centro do canvas e centros dos outros elementos
            const snapTargetsX = [
                { x: cWidth / 2, id: 'canvas_center_x' }
            ];
            otherBoxes.forEach(other => {
                const oCenterX = other.isCenterBased ? other.cx : (other.x + (other.width || 0) / 2);
                if (isFinite(oCenterX)) {
                    snapTargetsX.push({ x: oCenterX, id: other.id || 'other_x' });
                }
            });

            let bestTargetX = null;
            let minDiffX = snapThreshold + 1;
            for (const st of snapTargetsX) {
                const diff = Math.abs(boxCenterX - st.x);
                if (diff <= snapThreshold && diff < minDiffX) {
                    minDiffX = diff;
                    bestTargetX = st.x;
                }
            }

            if (bestTargetX !== null) {
                if (isCenterBased) {
                    targetX = Math.round(bestTargetX);
                } else {
                    targetX = Math.round(bestTargetX - boxW / 2);
                }
                guides.push({ type: 'vertical', x: bestTargetX });
            }

            // Alvos de Snapping Y: centro do canvas e centros dos outros elementos
            const snapTargetsY = [
                { y: cHeight / 2, id: 'canvas_center_y' }
            ];
            otherBoxes.forEach(other => {
                const oCenterY = other.isCenterBased ? other.cy : (other.y + (other.height || 0) / 2);
                if (isFinite(oCenterY)) {
                    snapTargetsY.push({ y: oCenterY, id: other.id || 'other_y' });
                }
            });

            let bestTargetY = null;
            let minDiffY = snapThreshold + 1;
            for (const st of snapTargetsY) {
                const diff = Math.abs(boxCenterY - st.y);
                if (diff <= snapThreshold && diff < minDiffY) {
                    minDiffY = diff;
                    bestTargetY = st.y;
                }
            }

            if (bestTargetY !== null) {
                if (isCenterBased) {
                    targetY = Math.round(bestTargetY);
                } else {
                    targetY = Math.round(bestTargetY - boxH / 2);
                }
                guides.push({ type: 'horizontal', y: bestTargetY });
            }
        }

        // BOUNDARY CLAMPING RIGOROSO: Nenhum elemento pode ser arrastado para fora da área da imagem/vídeo
        if (target === 'logo') {
            const logoW = dragBox?.width || (cWidth * (cWidth > cHeight ? 0.30 * 0.75 : 0.30));
            const logoH = dragBox?.height || (logoW * 0.16);
            targetX = Math.max(0, Math.min(cWidth - logoW, targetX));
            targetY = Math.max(0, Math.min(cHeight - logoH, targetY));
        } else if (target === 'title') {
            const titleW = dragBox?.width || (cWidth * 0.50);
            const titleH = dragBox?.height || 180;
            targetX = Math.max(0, Math.min(cWidth - titleW, targetX));
            targetY = Math.max(0, Math.min(cHeight - titleH, targetY));
        } else if (target === 'progressBar') {
            const pbW = dragBox?.width || (cWidth * 0.85);
            const pbH = dragBox?.height || 40;
            targetX = Math.max(0, Math.min(cWidth - pbW, targetX));
            targetY = Math.max(0, Math.min(cHeight - pbH, targetY));
        } else if (target === 'lyrics') {
            const lW = dragBox?.width || (cWidth * 0.85);
            const lH = dragBox?.height || 100;
            const minLx = lW / 2;
            const maxLx = cWidth - lW / 2;
            const minLy = lH / 2;
            const maxLy = cHeight - lH / 2;
            targetX = Math.max(minLx, Math.min(maxLx, targetX));
            targetY = Math.max(minLy, Math.min(maxLy, targetY));
        } else if (target === 'equalizer') {
            const eqW = dragBox?.width || Math.round(cWidth * 0.42);
            const eqH = dragBox?.height || Math.round(cHeight * 0.055);
            const minEqX = eqW / 2;
            const maxEqX = cWidth - eqW / 2;
            const minEqY = eqH / 2;
            const maxEqY = cHeight - eqH / 2;
            targetX = Math.max(minEqX, Math.min(maxEqX, targetX));
            targetY = Math.max(minEqY, Math.min(maxEqY, targetY));
        } else if (target.startsWith('slot_') || dragBox?.type === 'composer') {
            const compRadius = dragBox?.radius || 120;
            const compWidth = dragBox?.width || (compRadius + 18) * 2;
            const compHeight = dragBox?.height || 260;
            const minCx = Math.max(compRadius + 10, compWidth / 2);
            const maxCx = cWidth - minCx;
            const minCy = compRadius + 15;
            const maxCy = cHeight - (compHeight - compRadius - 15);
            targetX = Math.max(minCx, Math.min(maxCx, targetX));
            targetY = Math.max(minCy, Math.min(maxCy, targetY));
        } else {
            if (dragBox?.isCenterBased) {
                const halfW = (dragBox?.width || 100) / 2;
                const halfH = (dragBox?.height || 60) / 2;
                targetX = Math.max(halfW, Math.min(cWidth - halfW, targetX));
                targetY = Math.max(halfH, Math.min(cHeight - halfH, targetY));
            } else {
                const elemW = dragBox?.width || 100;
                const elemH = dragBox?.height || 60;
                targetX = Math.max(0, Math.min(cWidth - elemW, targetX));
                targetY = Math.max(0, Math.min(cHeight - elemH, targetY));
            }
        }

        magneticGuidesRef.current = guides;

        const newPos = {
            x: targetX,
            y: targetY,
        };

        const nextPositions = {
            ...(customPositionsRef.current || {}),
            [target]: newPos,
        };
        customPositionsRef.current = nextPositions;
        setCustomPositions(nextPositions);
    };

    const handleCanvasPointerUp = () => {
        magneticGuidesRef.current = [];
        dragBoxRef.current = null;
        if (canvasRef.current) canvasRef.current.style.cursor = 'default';
        if (dragTargetRef.current) {
            dragTargetRef.current = null;
            persistActiveState({ customPositions: customPositionsRef.current });
        }
    };

    // Garante liberação do arraste mesmo se o ponteiro sair da área do canvas
    useEffect(() => {
        const handleGlobalPointerUp = () => {
            if (dragTargetRef.current) {
                handleCanvasPointerUp();
            }
        };
        window.addEventListener('mouseup', handleGlobalPointerUp);
        window.addEventListener('touchend', handleGlobalPointerUp);
        return () => {
            window.removeEventListener('mouseup', handleGlobalPointerUp);
            window.removeEventListener('touchend', handleGlobalPointerUp);
        };
    }, []);

    // Loop de Animação e Renderização Contínua no Canvas (Preview a 30/60 fps)
    useEffect(() => {
        if (!isOpen || !assetsLoaded) return;

        let lastTimestamp = performance.now();

        const renderLoop = (timestamp) => {
            // Se estiver em exportação determinística WebCodecs, pausa o renderLoop para não disputar GPU
            // Se o fallback MediaRecorder estiver ativo, PERMITE o renderLoop rodar para alimentar o canvasStream
            if (isExportingRef.current && !isMediaRecorderActiveRef.current) {
                animationFrameRef.current = requestAnimationFrame(renderLoop);
                return;
            }

            const dt = (timestamp - lastTimestamp) / 1000;
            lastTimestamp = timestamp;

            let beatIntensity = 0;
            let currentSec = 0;

            if (isPlaying && audioRef.current && !audioRef.current.paused && audioUrl) {
                const rawAudioTime = audioRef.current.currentTime;
                const sync = audioTimeSyncRef.current;

                // Interpolação contínua a 60 FPS calibrada com os ticks do áudio HTML5 (~4Hz)
                if (sync.lastAudioTime === null || Math.abs(rawAudioTime - sync.lastAudioTime) > 0.04) {
                    sync.lastAudioTime = rawAudioTime;
                    sync.anchorAudioTime = rawAudioTime;
                    sync.anchorTimestamp = timestamp;
                }

                const elapsedSinceAnchor = (timestamp - sync.anchorTimestamp) / 1000;
                currentSec = sync.anchorAudioTime + elapsedSinceAnchor;

                // Se houver desvio além de 120ms em relação ao hardware de áudio, resincroniza imediatamente
                if (Math.abs(currentSec - rawAudioTime) > 0.12) {
                    currentSec = rawAudioTime;
                    sync.anchorAudioTime = rawAudioTime;
                    sync.anchorTimestamp = timestamp;
                }

                timeRef.current = currentSec;

                // Throttle de atualização de estado no React para ~4fps (0.25s) para não engargalar o event loop
                if (Math.abs(currentSec - lastReportedTimeRef.current) >= 0.25) {
                    lastReportedTimeRef.current = currentSec;
                    setCurrentAudioTime(currentSec);
                }

                // Quando atingir o final da janela de corte (15s ou 40s):
                // Se estiver gravando/exportando, mantém no frame final sem resetar para não poluir o arquivo gravado
                // No modo preview livre, reinicia o clipe suavemente em loop
                if (currentSec >= audioStartTime + clipDuration) {
                    if (isExportingRef.current) {
                        currentSec = audioStartTime + clipDuration;
                        timeRef.current = currentSec;
                    } else {
                        audioRef.current.currentTime = audioStartTime;
                        currentSec = audioStartTime;
                        timeRef.current = audioStartTime;
                        sync.lastAudioTime = audioStartTime;
                        sync.anchorAudioTime = audioStartTime;
                        sync.anchorTimestamp = timestamp;
                    }
                }

                if (analyserRef.current) {
                    const freqData = new Uint8Array(analyserRef.current.frequencyBinCount);
                    analyserRef.current.getByteFrequencyData(freqData);

                    let bassSum = 0;
                    const sampleBins = 6;
                    for (let i = 1; i <= sampleBins; i++) {
                        bassSum += freqData[i];
                    }
                    const instantBass = bassSum / (sampleBins * 255);
                    beatIntensity = Math.max(instantBass, prevBeatRef.current * 0.84);
                    prevBeatRef.current = beatIntensity;
                }
            } else if (isPlaying && !audioUrl) {
                timeRef.current += dt;
                if (timeRef.current >= audioStartTime + clipDuration) {
                    timeRef.current = audioStartTime;
                }
                currentSec = timeRef.current;

                if (Math.abs(currentSec - lastReportedTimeRef.current) >= 0.25) {
                    lastReportedTimeRef.current = currentSec;
                    setCurrentAudioTime(currentSec);
                }

                const bpmFactor = ((currentSec - audioStartTime) * 2.08) % 1;
                const synthBeat = Math.pow(Math.max(0, 1 - bpmFactor), 3);
                beatIntensity = synthBeat * 0.75;
                prevBeatRef.current = beatIntensity;
            } else {
                // Quando pausado: compositores e elementos ficam completamente parados (zero pulsação/jitter)
                currentSec = timeRef.current;
                if (Math.abs(currentSec - lastReportedTimeRef.current) >= 0.05) {
                    lastReportedTimeRef.current = currentSec;
                    setCurrentAudioTime(currentSec);
                }

                beatIntensity = 0;
                prevBeatRef.current = 0;
            }

            const canvas = canvasRef.current;
            if (canvas) {
                // Razão de progresso dentro do clipe (0.0 a 1.0), válida tanto quando tocando quanto pausado
                const progressRatio = Math.min(1.0, Math.max(0, (currentSec - audioStartTime) / clipDuration));

                renderVideoCanvasFrame(canvas, {
                    format,
                    templateId: positionTemplateId,
                    positionTemplateId,
                    coverImage: loadedImagesRef.current.cover,
                    logoImage: loadedImagesRef.current.logo,
                    music,
                    composers: composersList,
                    composerImages: loadedImagesRef.current.composers,
                    activeHighlightId,
                    activeHighlightName,
                    titlePosition,
                    titleScale,
                    composersScale,
                    secondaryScaleRatio,
                    customTitle,
                    customSubtitle,
                    logoAlign,
                    customPositions,
                    filters,
                    currentTime: currentSec,
                    audioStartTime,
                    clipDuration,
                    beatIntensity,
                    bgSpeed: bgSpeedRef.current !== undefined ? bgSpeedRef.current : bgSpeed,
                    bgZoom: bgZoomRef.current !== undefined ? bgZoomRef.current : bgZoom,
                    bgPanX: bgPanXRef.current !== undefined ? bgPanXRef.current : bgPanX,
                    bgPanY: bgPanYRef.current !== undefined ? bgPanYRef.current : bgPanY,
                    theme: currentTheme,
                    showProgressBar: (activeHighlightId === 'promoter' || isPromoterMode) ? true : showProgressBar,
                    progressBarOrientation,
                    progressBarDirection: progressDirection,
                    showEqualizer: (activeHighlightId === 'promoter' || isPromoterMode) ? false : showEqualizer,
                    isStatic: isStaticMode,
                    progressRatio,
                    showLyrics,
                    lyricsMode,
                    lyricsText: dynamicLyrics,
                    timedLyrics,
                    lyricsFontSize,
                    magneticGuides: magneticGuidesRef.current,
                }).then((boxes) => {
                    if (boxes) {
                        boundingBoxesRef.current = boxes;
                        const vRes = validateLayout({
                            canvasWidth: activeConfig.width,
                            canvasHeight: activeConfig.height,
                            boxes: boxes || [],
                        });
                        setValidationResult(vRes);
                    }
                });
            }

            animationFrameRef.current = requestAnimationFrame(renderLoop);
        };

        animationFrameRef.current = requestAnimationFrame(renderLoop);

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [
        isOpen,
        assetsLoaded,
        format,
        positionTemplateId,
        music,
        composersList,
        activeHighlightId,
        activeHighlightName,
        titlePosition,
        titleScale,
        composersScale,
        secondaryScaleRatio,
        customTitle,
        customSubtitle,
        logoAlign,
        customPositions,
        filters,
        bgSpeed,
        bgZoom,
        bgPanX,
        bgPanY,
        audioStartTime,
        clipDuration,
        audioUrl,
        currentTheme,
        showProgressBar,
        progressBarOrientation,
        progressDirection,
        showEqualizer,
        showLyrics,
        lyricsMode,
        dynamicLyrics,
        timedLyrics,
        lyricsFontSize,
        isPlaying,
    ]);

    // Função de Gravação Interna para um Compositor Específico
    const recordClipForComposer = (comp) => {
        return new Promise(async (resolve, reject) => {
            try {
                // 1. Pausa imediatamente qualquer áudio em reprodução na tela e silencia alto-falantes
                if (audioRef.current) {
                    audioRef.current.pause();
                    audioRef.current.muted = true;
                    setIsPlaying(false);
                }
                if (speakerGainRef.current) {
                    speakerGainRef.current.gain.value = 0.0;
                }

                // 2. Ativa flag de exportação
                isExportingRef.current = true;

                // 3. Define o compositor como destaque ativo
                setActiveHighlightId(comp.id || null);
                setActiveHighlightName(comp.name || null);

                // Força renderização do novo compositor no frame
                await new Promise(r => setTimeout(r, 60));

                // Garante que o áudio do refrão esteja pré-carregado em Blob para seek determinístico e zero CORS
                if (!audioBlobUrlRef.current && audioUrl) {
                    setExportStatusText('Carregando áudio do refrão...');
                    try {
                        audioBlobUrlRef.current = await cacheAudioBlob(audioUrl);
                    } catch (_) {}
                }

                // 4. Se o navegador suporta WebCodecs, usa a RENDERIZAÇÃO DETERMINÍSTICA A 30 FPS NATIVOS (ENGINE HITMAKER)
                if (isWebCodecsSupported()) {
                    try {
                        const result = await exportVideoDeterministic({
                            canvas: canvasRef.current,
                            audioSourceUrl: audioBlobUrlRef.current || audioUrl,
                            audioStartTime,
                            clipDuration,
                            fps: 30, // 30 FPS nativo (renderiza 15s em ~6 a 10 segundos)
                            bitrate: 8_000_000,
                            audioFadeIn: audioFade,
                            audioFadeOut: audioFade,
                            isStatic: isStaticMode,
                            checkCancelled: () => exportCancelRef.current,
                            onProgress: (percent, statusText, elapsed) => {
                                setExportProgress(percent);
                                setExportStatusText(statusText);
                                if (elapsed !== undefined) setExportElapsed(elapsed);
                            },
                            renderFrameFn: async (curTime, progRatio, beatInt) => {
                                await renderVideoCanvasFrame(canvasRef.current, {
                                    format,
                                    templateId: positionTemplateId,
                                    positionTemplateId,
                                    coverImage: loadedImagesRef.current.cover,
                                    logoImage: loadedImagesRef.current.logo,
                                    music,
                                    composers: composersList,
                                    composerImages: loadedImagesRef.current.composers,
                                    activeHighlightId: comp.id || null,
                                    activeHighlightName: comp.name || null,
                                    titlePosition,
                                    titleScale,
                                    composersScale,
                                    secondaryScaleRatio,
                                    customTitle,
                                    customSubtitle,
                                    logoAlign,
                                    customPositions: customPositionsRef.current,
                                    filters,
                                    currentTime: curTime,
                                    audioStartTime,
                                    clipDuration,
                                    beatIntensity: beatInt,
                                    bgSpeed,
                                    bgZoom,
                                    bgPanX,
                                    bgPanY,
                                    theme: currentTheme,
                                    showProgressBar,
                                    progressBarOrientation,
                                    progressBarDirection: progressDirection,
                                    showEqualizer,
                                    isStatic: isStaticMode,
                                    progressRatio: progRatio,
                                    showLyrics,
                                    lyricsMode,
                                    lyricsText: dynamicLyrics,
                                    timedLyrics,
                                    lyricsFontSize,
                                    magneticGuides: [],
                                });
                            },
                        });

                        if (result) {
                            const blob = result?.blob || result;
                            const thumbnail = result?.thumbnail || null;
                            isExportingRef.current = false;
                            isMediaRecorderActiveRef.current = false;
                            if (audioRef.current) {
                                audioRef.current.muted = false;
                                audioRef.current.pause();
                            }
                            if (speakerGainRef.current) speakerGainRef.current.gain.value = 1.0;
                            resolve({ blob, thumbnail, mimeType: 'video/mp4' });
                            return;
                        }
                    } catch (webCodecsErr) {
                        if (exportCancelRef.current) {
                            isExportingRef.current = false;
                            isMediaRecorderActiveRef.current = false;
                            if (audioRef.current) {
                                audioRef.current.muted = false;
                                audioRef.current.pause();
                            }
                            if (speakerGainRef.current) speakerGainRef.current.gain.value = 1.0;
                            reject(webCodecsErr);
                            return;
                        }
                        console.error('[TopMidia Video] WebCodecs falhou, iniciando fallback MediaRecorder:', webCodecsErr);
                    }
                }

                // 5. FALLBACK PARA MEDIARECORDER (Caso WebCodecs não esteja disponível, totalmente silencioso)
                isMediaRecorderActiveRef.current = true;
                let mimeType = 'video/webm;codecs=vp9,opus';
                if (typeof MediaRecorder !== 'undefined') {
                    if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1,mp4a.40.2')) {
                        mimeType = 'video/mp4;codecs=avc1,mp4a.40.2';
                    } else if (MediaRecorder.isTypeSupported('video/mp4')) {
                        mimeType = 'video/mp4';
                    } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
                        mimeType = 'video/webm;codecs=vp9,opus';
                    } else if (MediaRecorder.isTypeSupported('video/webm')) {
                        mimeType = 'video/webm';
                    }
                }

                // Captura o stream do canvas cravado em 60 FPS
                const canvasStream = canvasRef.current.captureStream(60);
                const tracks = [...canvasStream.getVideoTracks()];

                if (audioRef.current && audioContextRef.current && audioSourceRef.current) {
                    if (!audioDestRef.current) {
                        audioDestRef.current = audioContextRef.current.createMediaStreamDestination();
                        audioSourceRef.current.connect(audioDestRef.current);
                    }
                    const audioTracks = audioDestRef.current.stream.getAudioTracks();
                    if (audioTracks.length > 0) {
                        tracks.push(audioTracks[0]);
                    }
                }

                const combinedStream = new MediaStream(tracks);
                const recorder = new MediaRecorder(combinedStream, {
                    mimeType,
                    videoBitsPerSecond: 10000000,
                });

                const chunks = [];
                recorder.ondataavailable = (e) => {
                    if (e.data && e.data.size > 0) chunks.push(e.data);
                };

                recorder.onstop = () => {
                    isExportingRef.current = false;
                    isMediaRecorderActiveRef.current = false;
                    if (audioRef.current) {
                        audioRef.current.muted = false;
                        audioRef.current.pause();
                    }
                    if (speakerGainRef.current) speakerGainRef.current.gain.value = 1.0;
                    const blob = new Blob(chunks, { type: mimeType });
                    resolve({ blob, mimeType });
                };

                // Assegura silenciamento total dos alto-falantes durante a gravação
                if (speakerGainRef.current) {
                    speakerGainRef.current.gain.value = 0.0;
                }

                if (audioRef.current) {
                    audioRef.current.muted = false; // Necessário para WebAudio MediaStreamDestination capturar o áudio
                    if (audioBlobUrlRef.current && audioRef.current.src !== audioBlobUrlRef.current) {
                        audioRef.current.src = audioBlobUrlRef.current;
                        audioRef.current.load();
                    }
                    await seekAudioAsync(audioRef.current, audioStartTime);
                    audioTimeSyncRef.current = {
                        lastAudioTime: null,
                        anchorAudioTime: audioStartTime,
                        anchorTimestamp: performance.now(),
                    };
                    try {
                        await audioRef.current.play();
                    } catch (e) {
                        console.warn('[TopMidia] Erro no áudio ao gravar:', e);
                    }
                }

                if (audioRef.current && !audioRef.current.paused) {
                    await new Promise(resolvePlay => {
                        if (audioRef.current.currentTime >= audioStartTime && !audioRef.current.paused) {
                            resolvePlay();
                        } else {
                            const onPlaying = () => {
                                audioRef.current?.removeEventListener('playing', onPlaying);
                                resolvePlay();
                            };
                            audioRef.current?.addEventListener('playing', onPlaying, { once: true });
                            setTimeout(resolvePlay, 500);
                        }
                    });
                }

                await new Promise(r => setTimeout(r, 60));
                recorder.start(100);

                const fallbackWallStartTime = performance.now();
                let isStopping = false;

                const timer = setInterval(async () => {
                    if (exportCancelRef.current) {
                        clearInterval(timer);
                        isExportingRef.current = false;
                        isMediaRecorderActiveRef.current = false;
                        if (audioRef.current) {
                            audioRef.current.muted = false;
                            audioRef.current.pause();
                        }
                        if (speakerGainRef.current) speakerGainRef.current.gain.value = 1.0;
                        if (recorder.state === 'recording') recorder.stop();
                        reject(new Error('Cancelado pelo usuário'));
                        return;
                    }

                    if (isStopping) return;

                    const elapsedWall = (performance.now() - fallbackWallStartTime) / 1000;
                    const playedDuration = Math.min(clipDuration, elapsedWall);

                    const percent = Math.min(100, Math.round((playedDuration / clipDuration) * 100));
                    setExportProgress(percent);
                    const curS = playedDuration.toFixed(1);
                    setExportStatusText(`${curS}s / ${clipDuration}s (${percent}%)`);

                    const isFinished = (elapsedWall >= clipDuration) || (audioRef.current && audioRef.current.ended);

                    if (isFinished) {
                        isStopping = true;
                        clearInterval(timer);

                        if (audioRef.current) {
                            audioRef.current.pause();
                            audioRef.current.muted = false;
                        }
                        if (speakerGainRef.current) {
                            speakerGainRef.current.gain.value = 1.0;
                        }

                        setExportProgress(100);
                        setExportStatusText(`${clipDuration.toFixed(1)}s / ${clipDuration}s (100%)`);

                        const canvas = canvasRef.current;
                        if (canvas) {
                            await renderVideoCanvasFrame(canvas, {
                                format,
                                templateId: positionTemplateId,
                                positionTemplateId,
                                coverImage: loadedImagesRef.current.cover,
                                logoImage: loadedImagesRef.current.logo,
                                music,
                                composers: composersList,
                                composerImages: loadedImagesRef.current.composers,
                                activeHighlightId: comp.id || null,
                                activeHighlightName: comp.name || null,
                                titlePosition,
                                titleScale,
                                composersScale,
                                secondaryScaleRatio,
                                customTitle,
                                customSubtitle,
                                logoAlign,
                                customPositions: customPositionsRef.current,
                                filters,
                                currentTime: audioStartTime + clipDuration,
                                beatIntensity: 0,
                                bgSpeed,
                                bgZoom,
                                bgPanX,
                                bgPanY,
                                theme: currentTheme,
                                showProgressBar,
                                progressBarOrientation,
                                progressBarDirection: progressDirection,
                                showEqualizer,
                                isStatic: isStaticMode,
                                progressRatio: 1.0,
                                showLyrics,
                                lyricsMode,
                                lyricsText: dynamicLyrics,
                                timedLyrics,
                                lyricsFontSize,
                                magneticGuides: [],
                            });
                        }

                        await new Promise(r => setTimeout(r, 120));

                        isExportingRef.current = false;
                        isMediaRecorderActiveRef.current = false;
                        if (recorder.state === 'recording') {
                            recorder.stop();
                        }
                    }
                }, 50);

            } catch (e) {
                isExportingRef.current = false;
                isMediaRecorderActiveRef.current = false;
                if (speakerGainRef.current) speakerGainRef.current.gain.value = 1.0;
                reject(e);
            }
        });
    };

    // Upload do Vídeo Gravado para o Backend (Sobrescrevendo Versões Anteriores)
    const uploadVideoToServer = async (blob, mimeType, comp) => {
        const formData = new FormData();
        const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
        const file = new File([blob], `video_${comp.id}_${format}_${clipDuration}s.${ext}`, { type: mimeType });

        formData.append('video_file', file);
        formData.append('composer_id', comp.id || comp.name);
        formData.append('format', format);
        formData.append('duration', clipDuration);

        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

        const res = await fetch(`/escritorio-virtual/topmidia/save-video/${music.id}`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'X-CSRF-TOKEN': csrfToken || '',
            },
            body: formData,
        });

        if (!res.ok) {
            throw new Error(`Falha no upload para o compositor ${comp.name}`);
        }

        return await res.json();
    };

    // Coleta todas as configurações visuais e sonoras do vídeo para o payload do Job
    const collectVideoSettings = (customHighlightId = null, targetFormat = null) => {
        const rawComps = composersList.length > 0 ? composersList : (music?.enriched_composers || []);
        const composersToInclude = rawComps.filter(c => c && c.name);
        const highlightId = customHighlightId || activeHighlightId;
        const isPromoterMode = highlightId === 'promoter';

        const reordered = isPromoterMode ? [] : composersToInclude.map(c => {
            const cleanSlug = c.slug || (c.name ? c.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "") : null);
            const profUrl = c.profile_url || (cleanSlug ? `https://compositor.top/p/${cleanSlug}` : null);
            return {
                id: c.id,
                name: c.name,
                avatar: c.avatar || c.photo || c.photo_url || c.foto || null,
                photo: c.photo || c.avatar || c.photo_url || c.foto || null,
                slug: cleanSlug,
                profile_url: profUrl,
                role: c.role || null,
                is_main: highlightId ? String(c.id) === String(highlightId) : false
            };
        });

        const lyricsToUse = dynamicLyrics || (timedLyrics?.lines ? timedLyrics.lines.map(l => l.text).join('\n') : '') || music?.lyrics || '';

        // Se targetFormat for fornecido e diferente do formato atualmente aberto,
        // carrega as configurações específicas salvas daquele formato em videoFormatStates[targetFormat]
        const fmtState = (targetFormat && targetFormat !== format && videoFormatStates[targetFormat])
            ? videoFormatStates[targetFormat]
            : null;

        return {
            format: targetFormat || format,
            title: music?.title || '',
            custom_title: customTitle || '',
            custom_subtitle: customSubtitle || '',
            genre: music?.genre_name || 'TopMídia',
            audio_url: audioUrl || '',
            cover_url: music?.cover_url || music?.cover_image_url || '/images/logo-1000.png',
            logo_url: '/images/logo-branca-1000.png',
            audio_start_time: (isPromoterMode && chorusStartTime > 0) ? chorusStartTime : (fmtState ? fmtState.audioStartTime : audioStartTime),
            duration: isPromoterMode ? 15 : (fmtState ? fmtState.clipDuration : clipDuration),
            audio_fade: fmtState ? (fmtState.audioFade !== undefined ? fmtState.audioFade : true) : (audioFade !== undefined ? audioFade : true),
            composers: reordered,
            active_highlight_id: highlightId,
            is_promoter: isPromoterMode,
            hide_composer_photo: isPromoterMode,
            hide_composer_url: isPromoterMode,
            theme: (fmtState && fmtState.theme) ? fmtState.theme : currentTheme,
            filters: (fmtState && fmtState.filters) ? fmtState.filters : filters,
            bg_speed: (fmtState && fmtState.bgSpeed !== undefined) ? fmtState.bgSpeed : bgSpeed,
            bg_zoom: (fmtState && fmtState.bgZoom !== undefined) ? fmtState.bgZoom : (bgZoom || 1.0),
            bg_pan_x: (fmtState && fmtState.bgPanX !== undefined) ? fmtState.bgPanX : (bgPanX || 0),
            bg_pan_y: (fmtState && fmtState.bgPanY !== undefined) ? fmtState.bgPanY : (bgPanY || 0),
            bgZoom: (fmtState && fmtState.bgZoom !== undefined) ? fmtState.bgZoom : (bgZoom || 1.0),
            bgPanX: (fmtState && fmtState.bgPanX !== undefined) ? fmtState.bgPanX : (bgPanX || 0),
            bgPanY: (fmtState && fmtState.bgPanY !== undefined) ? fmtState.bgPanY : (bgPanY || 0),
            title_position: (fmtState && fmtState.titlePosition) ? fmtState.titlePosition : (titlePosition || 'top'),
            title_scale: (fmtState && fmtState.titleScale !== undefined) ? fmtState.titleScale : (titleScale || 1.0),
            composers_scale: (fmtState && fmtState.composersScale !== undefined) ? fmtState.composersScale : (composersScale || 1.0),
            secondary_scale_ratio: (fmtState && fmtState.secondaryScaleRatio !== undefined) ? fmtState.secondaryScaleRatio : (secondaryScaleRatio || 0.60),
            secondaryScaleRatio: (fmtState && fmtState.secondaryScaleRatio !== undefined) ? fmtState.secondaryScaleRatio : (secondaryScaleRatio || 0.60),
            logo_align: (fmtState && fmtState.logoAlign) ? fmtState.logoAlign : (logoAlign || 'right'),
            show_progress_bar: isPromoterMode ? true : (fmtState ? (fmtState.showProgressBar !== undefined ? fmtState.showProgressBar : true) : showProgressBar),
            progress_bar_orientation: (fmtState && fmtState.progressBarOrientation) ? fmtState.progressBarOrientation : progressBarOrientation,
            progress_direction: (fmtState && fmtState.progressDirection) ? fmtState.progressDirection : progressDirection,
            show_equalizer: isPromoterMode ? false : (fmtState ? (fmtState.showEqualizer !== undefined ? fmtState.showEqualizer : false) : showEqualizer),
            show_lyrics: isPromoterMode ? true : (fmtState ? (fmtState.showLyrics !== undefined ? fmtState.showLyrics : true) : showLyrics),
            lyrics_mode: (fmtState && fmtState.lyricsMode) ? fmtState.lyricsMode : (lyricsMode || 'por_palavra'),
            lyrics_font_size: (fmtState && fmtState.lyricsFontSize) ? fmtState.lyricsFontSize : (lyricsFontSize || 28),
            lyrics: lyricsToUse,
            timed_lyrics: timedLyrics,
            custom_positions: (fmtState && fmtState.customPositions) ? fmtState.customPositions : (customPositionsRef.current || customPositions),
            position_template_id: (fmtState && (fmtState.position_template_id || fmtState.positionTemplateId)) ? (fmtState.position_template_id || fmtState.positionTemplateId) : positionTemplateId,
        };
    };

    // Monitora a fila de renderização até que os jobs sejam finalizados pelo Worker
    const pollJobCompletion = (jobId, onComplete) => {
        const checkInterval = setInterval(async () => {
            try {
                const res = await axios.get(`/escritorio-virtual/topmidia/jobs/${music.id}`);
                const jobs = res.data?.jobs || [];
                const currentJob = jobs.find(j => String(j.id) === String(jobId) || String(j.uuid) === String(jobId));

                if (currentJob) {
                    if (currentJob.status === 'completed' && currentJob.output_url) {
                        clearInterval(checkInterval);
                        onComplete(null, currentJob);
                    } else if (currentJob.status === 'failed') {
                        clearInterval(checkInterval);
                        onComplete(new Error(currentJob.error_message || 'Falha na renderização pelo Worker.'));
                    }
                }
            } catch (e) {
                console.warn('[TopMidia] Erro ao consultar status da fila:', e);
            }
        }, 3500);

        // Limite de segurança de 15 minutos
        setTimeout(() => clearInterval(checkInterval), 15 * 60 * 1000);
    };

    // Geração em Lote de Vídeos para Promoter (4 resoluções • 1:1, 4:5, 9:16, 16:9 • somente legenda)
    const handleGeneratePromoterVideos = async () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.muted = true;
            setIsPlaying(false);
        }

        if (!isAdmin) {
            const creditInfo = await getToolCredits('topmidia', pageProps);
            const actionCost = Math.max(1, Number(creditInfo?.actionCost ?? 1));
            const hasCred = await checkToolCredits({
                toolSlug: 'topmidia',
                requiredCredits: 4 * actionCost,
                toolName: 'TopMídia — Videoclipes (Promoter)',
                user: currentUser,
                pageProps,
            });
            if (!hasCred) return;
        }

        try {
            setIsExporting(true);

            // Se disparado a partir do Estúdio de Criação (Admin), envia o snapshot exato de cada formato
            // herdando 100% da estética/posicionamentos do vídeo do compositor (apenas sem fotos/URLs e sem wave)
            let payload = {};
            if (!isPromoterMode && isAdmin) {
                persistActiveState();
                const allFormats = ['1:1', '4:5', '9:16', '16:9'];
                const formatSettings = {};
                allFormats.forEach(fmt => {
                    formatSettings[fmt] = collectVideoSettings('promoter', fmt);
                });
                payload = { format_settings: formatSettings };
            }

            const res = await axios.post(`/escritorio-virtual/topmidia/queue-promoter/${music.id}`, payload);
            if (res.data?.success) {
                const queuedCount = Array.isArray(res.data?.jobs) ? res.data.jobs.length : 4;

                if (onQueueCreated) {
                    onQueueCreated(music.id, {
                        type: 'promoter',
                        jobsCount: queuedCount,
                        activeQueueCount: res.data?.active_queue_count,
                    });
                }

                await showSystemAlert({
                    title: 'Fila de Promoter Criada!',
                    text: `${queuedCount} vídeos para promoter (1:1, 4:5, 9:16, 16:9 • 15s • somente legenda, sem fotos/URLs de vitrine) foram adicionados à fila de renderização do Worker Local Remotion!`,
                    icon: 'success',
                });

                if (onClose) {
                    onClose();
                } else if (!onQueueCreated) {
                    router.reload({ preserveScroll: true, preserveState: true });
                }
            }
        } catch (err) {
            console.error('[TopMidia Promoter Queue] Erro:', err);
            const errorMsg = err.response?.data?.error
                || (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null)
                || err.message
                || 'Ocorreu um erro ao enviar para a fila.';
            showSystemAlert({
                title: 'Erro ao Enfileirar Vídeos de Promoter',
                text: errorMsg,
                icon: 'error',
            });
        } finally {
            setIsExporting(false);
        }
    };

    // Geração em Lote de Vídeos para Todos os Compositores (Enfileira todos os 4 formatos para o Worker Remotion)
    const handleGenerateAllComposersVideos = async () => {
        if (composersList.length === 0) return;

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.muted = true;
            setIsPlaying(false);
        }

        // Garante que o estado ativo atual seja salvo
        persistActiveState();

        const allFormats = ['1:1', '4:5', '9:16', '16:9'];
        const formatSettings = {};
        allFormats.forEach(fmt => {
            formatSettings[fmt] = collectVideoSettings(null, fmt);
        });

        // Obtém informações de créditos e custo por ação dinâmico da ferramenta TopMídia
        const creditInfo = await getToolCredits('topmidia', pageProps);
        const actionCost = Math.max(1, Number(creditInfo?.actionCost ?? 1));
        const currentCredits = Number(creditInfo?.credits ?? 0);

        // Identifica compositor logado e outros compositores da obra
        const myComp = composersList.find(c => isComposerCurrentUser(c, currentUser))
            || (music?.enriched_composers || []).find(c => isComposerCurrentUser(c, currentUser))
            || { id: currentUser?.id, name: currentUser?.nome_artistico || currentUser?.name || 'Você' };

        const otherComposers = composersList.filter(c => !isComposerCurrentUser(c, currentUser));
        const otherNames = otherComposers.map(c => c.artistic_name || c.nome_artistico || c.name).filter(Boolean);
        const otherNamesStr = otherNames.join(', ');

        const costPerComp = allFormats.length * actionCost; // Dinâmico: 4 resoluções x actionCost da ferramenta
        const totalCost = composersList.length * costPerComp; // Total para toda a música (ex: 3 comp x 4 cr = 12 créditos)
        const costMyVideo = costPerComp; // Custo do vídeo do próprio compositor (ex: 4 cr)

        // Função de envio à fila Remotion
        const executeQueueRequest = async ({ isBatch, targetComposers, targetComposerId = null }) => {
            try {
                setIsExporting(true);
                const totalVideos = targetComposers.length * allFormats.length;

                const payload = {
                    all_formats: true,
                    formats: allFormats,
                    duration: Number(clipDuration || 15),
                    batch: Boolean(isBatch),
                    settings: collectVideoSettings(targetComposerId),
                    format_settings: formatSettings,
                };
                if (!isBatch && targetComposerId) {
                    payload.composer_id = String(targetComposerId);
                }

                const res = await axios.post(`/escritorio-virtual/topmidia/queue-job/${music.id}`, payload);

                if (res.data?.success) {
                    const queuedVideos = Array.isArray(res.data?.jobs) ? res.data.jobs.length : totalVideos;

                    // Atualiza saldo local emitindo evento
                    const usedCredits = isBatch ? totalCost : costMyVideo;
                    const prevCredits = creditInfo?.credits ?? 0;
                    window.dispatchEvent(new CustomEvent('toolCreditsUpdated', {
                        detail: { slug: 'topmidia', credits: Math.max(0, prevCredits - usedCredits) }
                    }));

                    if (onQueueCreated) {
                        onQueueCreated(music.id, {
                            type: 'composer',
                            jobsCount: queuedVideos,
                            activeQueueCount: res.data?.active_queue_count,
                        });
                    }

                    const messageSubject = isBatch
                        ? `${targetComposers.length} compositor(es)`
                        : `você (${myComp.artistic_name || myComp.name || 'Compositor'})`;

                    await showSystemAlert({
                        title: 'Fila de Renderização Criada!',
                        text: `Foram adicionadas ${queuedVideos} versões do vídeo para ${messageSubject} (${allFormats.join(', ')} • ${clipDuration}s). O Worker Local Remotion irá renderizar cada vídeo em background e salvá-los no servidor!`,
                        icon: 'success',
                    });

                    if (onClose) {
                        onClose();
                    } else if (!onQueueCreated) {
                        router.reload({ preserveScroll: true, preserveState: true });
                    }
                }
            } catch (err) {
                console.error('[TopMidia Batch Queue] Erro:', err);
                const errorMsg = err.response?.data?.error
                    || (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null)
                    || err.message
                    || 'Ocorreu um erro ao enviar para a fila.';
                showSystemAlert({
                    title: 'Erro ao Enfileirar Vídeos',
                    text: errorMsg,
                    icon: 'error',
                });
            } finally {
                setIsExporting(false);
            }
        };

        // Administrador tem bypass de saldo
        if (isAdmin) {
            return await executeQueueRequest({ isBatch: true, targetComposers: composersList });
        }

        // Se houver outros compositores na música além do usuário logado
        if (otherComposers.length > 0) {
            // Pergunta exigida:
            // "Deseja gerar os vídeos para, {nome_artistico} de todos os outros compositores da música separados por vírgula. O custo total será, a soma de todos os compositores créditos. Deseja continuar?"
            const confirmResult = await Swal.fire({
                icon: 'question',
                title: '<span class="text-slate-900 font-extrabold text-lg sm:text-xl">Gerar Vídeos para Outros Compositores?</span>',
                html: `
                    <div class="text-left py-2 space-y-3 font-sans text-slate-700 text-xs sm:text-sm">
                        <p class="leading-relaxed">
                            Deseja gerar os vídeos para, <b>${otherNamesStr}</b>?
                        </p>
                        <div class="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3 text-xs space-y-1.5">
                            <div class="flex justify-between items-center text-slate-600">
                                <span>Vídeo para você (${myComp.artistic_name || myComp.name || 'Você'}):</span>
                                <span class="font-bold text-slate-800">${costMyVideo} créditos</span>
                            </div>
                            <div class="flex justify-between items-center text-slate-600">
                                <span>Vídeos dos parceiros (${otherNamesStr}):</span>
                                <span class="font-bold text-slate-800">${totalCost - costMyVideo} créditos</span>
                            </div>
                            <div class="h-px bg-indigo-200/60 my-1"></div>
                            <div class="flex justify-between items-center font-extrabold text-indigo-900 text-sm">
                                <span>O custo total será:</span>
                                <span class="text-indigo-600 font-black">${totalCost} créditos</span>
                            </div>
                        </div>
                        <p class="text-slate-700 font-semibold text-center pt-1">
                            Deseja continuar?
                        </p>
                    </div>
                `,
                showCancelButton: true,
                confirmButtonText: 'Sim, Gerar para Todos',
                cancelButtonText: 'Não, Gerar Apenas o Meu',
                confirmButtonColor: '#4f46e5',
                cancelButtonColor: '#64748b',
                reverseButtons: true,
                customClass: {
                    popup: 'rounded-3xl shadow-2xl p-6 border border-slate-100',
                    confirmButton: 'rounded-xl font-bold px-5 py-2.5 shadow-md shadow-indigo-500/20 text-xs sm:text-sm cursor-pointer',
                    cancelButton: 'rounded-xl font-bold px-4 py-2.5 text-xs sm:text-sm cursor-pointer hover:bg-slate-700',
                }
            });

            if (confirmResult.isConfirmed) {
                // Usuário respondeu SIM:
                // Valida se tem créditos suficientes para iniciar a geração para todos os outros compositores
                if (currentCredits >= totalCost) {
                    return await executeQueueRequest({ isBatch: true, targetComposers: composersList });
                } else if (currentCredits >= costMyVideo) {
                    // "Se ele não tiver créditos suficientes para gerar o vídeo para os outros compositores mas tiver para gerar o seu . Emita um novo alerta convidando ele a efetuar uma recarga"
                    const rechargeChoice = await Swal.fire({
                        icon: 'warning',
                        title: '<span class="text-slate-900 font-extrabold text-lg sm:text-xl">Saldo Insuficiente para Todos</span>',
                        html: `
                            <div class="text-center py-2 space-y-3 font-sans text-slate-700 text-xs sm:text-sm">
                                <p class="leading-relaxed">
                                    Você possui <strong class="text-rose-600 font-black">${currentCredits} créditos</strong> disponíveis, mas são necessários <strong class="text-indigo-600 font-black">${totalCost} créditos</strong> para gerar para todos os parceiros (<b>${otherNamesStr}</b>).
                                </p>
                                <div class="bg-emerald-50 text-emerald-800 border border-emerald-200/80 p-2.5 rounded-xl font-medium text-xs">
                                    Você possui saldo suficiente para gerar apenas o seu vídeo (<strong class="font-extrabold">${costMyVideo} créditos</strong>).
                                </div>
                                <p class="text-slate-500 text-xs">
                                    Deseja efetuar uma recarga para incluir todos os parceiros ou gerar apenas o seu vídeo agora?
                                </p>
                            </div>
                        `,
                        showCancelButton: true,
                        showDenyButton: true,
                        confirmButtonText: '<i class="fas fa-bolt mr-1.5"></i> Efetuar Recarga',
                        denyButtonText: '<i class="fas fa-user-check mr-1.5"></i> Gerar Apenas o Meu',
                        cancelButtonText: 'Fechar',
                        confirmButtonColor: '#4f46e5',
                        denyButtonColor: '#059669',
                        cancelButtonColor: '#64748b',
                        customClass: {
                            popup: 'rounded-3xl shadow-2xl p-6 border border-slate-100',
                            confirmButton: 'rounded-xl font-bold px-4 py-2.5 text-xs sm:text-sm cursor-pointer shadow-md shadow-indigo-500/20',
                            denyButton: 'rounded-xl font-bold px-4 py-2.5 text-xs sm:text-sm cursor-pointer shadow-md shadow-emerald-500/20',
                            cancelButton: 'rounded-xl font-bold px-3 py-2.5 text-xs sm:text-sm cursor-pointer',
                        }
                    });

                    if (rechargeChoice.isConfirmed) {
                        setTimeout(() => {
                            openToolRecharge('topmidia', totalCost);
                        }, 50);
                        return;
                    } else if (rechargeChoice.isDenied) {
                        return await executeQueueRequest({
                            isBatch: false,
                            targetComposers: [myComp],
                            targetComposerId: myComp.id
                        });
                    }
                    return;
                } else {
                    // Não tem saldo nem para o seu próprio vídeo e tentou gerar para todos
                    await showInsufficientCreditsAlert({
                        toolSlug: 'topmidia',
                        requiredCredits: totalCost,
                        currentCredits,
                        toolName: 'TopMídia — Videoclipes',
                        customTitle: 'Saldo Insuficiente',
                        customMessage: `
                            <div class="text-center py-2 space-y-3 font-sans">
                                <p class="text-slate-600 text-sm leading-relaxed">
                                    Saldo insuficiente para gerar os vídeos de todos os compositores (<strong class="text-slate-900">${otherNamesStr}</strong>).
                                </p>
                                <div class="inline-flex items-center gap-3 bg-slate-50 border border-slate-200/80 px-4 py-2.5 rounded-2xl text-xs sm:text-sm">
                                    <div>
                                        <span class="text-slate-500 block text-[11px] font-semibold uppercase tracking-wider">Saldo Atual</span>
                                        <span class="font-extrabold text-rose-600 text-base">${currentCredits} ${currentCredits === 1 ? 'crédito' : 'créditos'}</span>
                                    </div>
                                    <div class="h-6 w-px bg-slate-200"></div>
                                    <div>
                                        <span class="text-slate-500 block text-[11px] font-semibold uppercase tracking-wider">Necessário</span>
                                        <span class="font-extrabold text-indigo-600 text-base">${totalCost} créditos</span>
                                    </div>
                                </div>
                                <p class="text-slate-500 text-xs">
                                    Efetue uma recarga rápida via PIX para liberar a renderização de todos os vídeos instantaneamente.
                                </p>
                            </div>
                        `,
                    });
                    return;
                }
            } else if (confirmResult.dismiss === Swal.DismissReason.cancel) {
                // Usuário respondeu NÃO: quer gerar apenas o seu próprio vídeo!
                if (currentCredits >= costMyVideo) {
                    return await executeQueueRequest({
                        isBatch: false,
                        targetComposers: [myComp],
                        targetComposerId: myComp.id
                    });
                } else {
                    await showInsufficientCreditsAlert({
                        toolSlug: 'topmidia',
                        requiredCredits: costMyVideo,
                        currentCredits,
                        toolName: 'TopMídia — Videoclipes',
                        customTitle: 'Saldo Insuficiente',
                    });
                    return;
                }
            } else {
                return;
            }
        } else {
            // Apenas 1 compositor na música (ele próprio)
            if (currentCredits >= costMyVideo) {
                return await executeQueueRequest({
                    isBatch: false,
                    targetComposers: [myComp],
                    targetComposerId: myComp.id
                });
            } else {
                await showInsufficientCreditsAlert({
                    toolSlug: 'topmidia',
                    requiredCredits: costMyVideo,
                    currentCredits,
                    toolName: 'TopMídia — Videoclipes',
                    customTitle: 'Saldo Insuficiente',
                });
                return;
            }
        }
    };

    // Dispara download direto do arquivo de vídeo convertido via Blob
    const triggerVideoDirectDownload = async (url, filename) => {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error('Falha ao obter arquivo do servidor');
            const blob = await response.blob();
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = blobUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(blobUrl);
            }, 10000);
        } catch (e) {
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = filename;
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => document.body.removeChild(a), 200);
        }
    };

    // Download Sequencial de Todos os Vídeos Disponíveis (1:1, 4:5, 9:16, 16:9) sem ZIP
    const handleDownloadAllVideos = async () => {
        if (isDownloadingAllVideos) return;

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.muted = true;
            setIsPlaying(false);
        }

        const compId = (activeHighlightId === 'promoter' || isPromoterMode)
            ? 'promoter'
            : (composersList.find(c => String(c.id) === String(activeHighlightId))?.id || activeHighlightId || 'principal');

        const compVideos = music.topmidia_videos?.[compId] || {};
        const allFormats = ['1:1', '4:5', '9:16', '16:9'];
        
        // Mapeia os vídeos existentes para a duração atual ou primeira duração disponível
        const downloadableVideos = [];
        allFormats.forEach(fmt => {
            const fmtVids = compVideos[fmt];
            if (fmtVids) {
                const vidData = fmtVids[clipDuration] || fmtVids[15] || Object.values(fmtVids)[0];
                if (vidData?.url) {
                    downloadableVideos.push({
                        format: fmt,
                        duration: vidData.duration || clipDuration,
                        url: vidData.url,
                    });
                }
            }
        });

        if (downloadableVideos.length === 0) {
            showSystemAlert({
                title: 'Vídeos Não Encontrados',
                text: 'Nenhum vídeo foi disponibilizado para esta obra ainda. Aguarde a finalização pela curadoria.',
                icon: 'info',
            });
            return;
        }

        setIsDownloadingAllVideos(true);
        const safeTitle = (customTitle || music.title || 'video')
            .toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]/g, '_')
            .replace(/_+/g, '_');

        try {
            for (let i = 0; i < downloadableVideos.length; i++) {
                const item = downloadableVideos[i];
                const fmtName = item.format.replace(':', 'x');
                const filename = (activeHighlightId === 'promoter' || isPromoterMode)
                    ? `${safeTitle}_promoter_${fmtName}.mp4`
                    : `${safeTitle}_${fmtName}_${item.duration}s.mp4`;

                setDownloadAllVideoStatus(`Baixando ${i + 1} de ${downloadableVideos.length} (${item.format})...`);
                await triggerVideoDirectDownload(item.url, filename);

                // Intervalo de segurança para não travar downloads no navegador
                if (i < downloadableVideos.length - 1) {
                    await new Promise(r => setTimeout(r, 700));
                }
            }

            showSystemAlert({
                title: 'Downloads Concluídos! 🎉',
                text: `${downloadableVideos.length} vídeos foram baixados diretamente para o seu dispositivo com sucesso!`,
                icon: 'success',
            });
        } catch (err) {
            showSystemAlert({
                title: 'Aviso no Download',
                text: 'Ocorreu uma instabilidade ao baixar alguns arquivos sequencialmente.',
                icon: 'warning',
            });
        } finally {
            setIsDownloadingAllVideos(false);
            setDownloadAllVideoStatus('');
        }
    };

    // Download Direto de uma Resolução Específica pelo Card de Resolução
    const handleDownloadSpecificFormat = async (targetFormat) => {
        if (isDownloadingAllVideos) return;
        const compId = (isPromoterMode || activeHighlightId === 'promoter')
            ? 'promoter'
            : (composersList.find(c => String(c.id) === String(activeHighlightId))?.id || activeHighlightId || 'principal');

        const compVideos = music.topmidia_videos?.[compId] || {};
        const fmtVids = compVideos[targetFormat];
        const vidData = fmtVids?.[clipDuration] || fmtVids?.[15] || (fmtVids ? Object.values(fmtVids)[0] : null);

        if (!vidData?.url) {
            showSystemAlert({
                title: 'Vídeo Não Disponível',
                text: `O vídeo na resolução ${targetFormat} ainda não está pronto para download.`,
                icon: 'warning',
            });
            return;
        }

        const safeTitle = (customTitle || music.title || 'video')
            .toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]/g, '_')
            .replace(/_+/g, '_');
        const fmtName = targetFormat.replace(':', 'x');
        const filename = (isPromoterMode || activeHighlightId === 'promoter')
            ? `${safeTitle}_promoter_${fmtName}.mp4`
            : `${safeTitle}_${fmtName}_${vidData.duration || clipDuration}s.mp4`;

        try {
            showSystemAlert({
                title: 'Iniciando Download...',
                text: `Baixando resolução ${targetFormat}...`,
                icon: 'info',
                timer: 2000,
            });
            await triggerVideoDirectDownload(vidData.url, filename);
        } catch (err) {
            const a = document.createElement('a');
            a.href = vidData.url;
            a.download = filename;
            a.target = '_blank';
            document.body.appendChild(a);
            a.click();
            setTimeout(() => document.body.removeChild(a), 200);
        }
    };

    // Excluir permanentemente uma resolução já gerada (Admin)
    const handleDeleteSpecificFormat = async (targetFormat) => {
        if (!isAdmin || deletingFormat) return;
        const compId = (isPromoterMode || activeHighlightId === 'promoter')
            ? 'promoter'
            : (composersList.find(c => String(c.id) === String(activeHighlightId))?.id || activeHighlightId || 'principal');

        const confirm = await Swal.fire({
            title: 'Excluir Vídeo Gerado?',
            text: `Deseja excluir permanentemente o vídeo ${compId === 'promoter' ? 'Promoter' : 'do Compositor'} na resolução ${targetFormat}? O arquivo MP4 será removido do servidor.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, Excluir Vídeo',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#475569',
            background: '#0f172a',
            color: '#f8fafc',
            customClass: { popup: 'rounded-3xl border border-slate-700' },
        });

        if (!confirm.isConfirmed) return;

        setDeletingFormat(targetFormat);
        try {
            const res = await axios.delete(`/escritorio-virtual/topmidia/delete-video/${music.id}`, {
                data: {
                    composer_id: String(compId),
                    format: targetFormat,
                    duration: Number(clipDuration || 15),
                },
            });

            if (res.data?.success) {
                if (music) {
                    music.topmidia_videos = res.data.topmidia_videos || {};
                }
                setVideosVersion(v => v + 1);
                showSystemAlert({
                    title: 'Vídeo Excluído',
                    text: res.data.message || `Vídeo (${targetFormat}) removido permanentemente!`,
                    icon: 'success',
                    timer: 2500,
                });
                router.reload({
                    only: ['musicas', 'activeQueueCount', 'mediaStats'],
                    preserveScroll: true,
                    preserveState: true,
                });
            }
        } catch (err) {
            showSystemAlert({
                title: 'Erro ao Excluir Vídeo',
                text: err.response?.data?.error || 'Não foi possível excluir o vídeo.',
                icon: 'error',
            });
        } finally {
            setDeletingFormat(null);
        }
    };

    // Download Direto pelo Compositor ou Download de Preview (Enfileira no Laravel para Worker Remotion)
    const handleDownloadCurrentPreview = async () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.muted = true;
            setIsPlaying(false);
        }

        const currentComp = composersList.find(c => String(c.id) === String(activeHighlightId)) || composersList[0];
        const compId = (activeHighlightId === 'promoter' || isPromoterMode)
            ? 'promoter'
            : (currentComp?.id || activeHighlightId || 'principal');

        const safeName = (customTitle || music.title || 'video')
            .toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]/g, '_')
            .replace(/_+/g, '_');
        const fmtName = (format || '1:1').replace(':', 'x');
        const downloadFileName = (activeHighlightId === 'promoter' || isPromoterMode)
            ? `${safeName}_promoter_${fmtName}.mp4`
            : `${safeName}_${fmtName}_${clipDuration}s.mp4`;

        // Se o vídeo já foi renderizado previamente no servidor, faz o download direto
        if (preGeneratedVideoUrl) {
            try {
                showSystemAlert({
                    title: 'Iniciando Download...',
                    text: `Baixando vídeo no formato ${format} (${clipDuration}s)...`,
                    icon: 'info',
                    timer: 2000,
                });
                await triggerVideoDirectDownload(preGeneratedVideoUrl, downloadFileName);
                return;
            } catch (err) {
                console.warn('Fallback para download direto via link...', err);
                const a = document.createElement('a');
                a.href = preGeneratedVideoUrl;
                a.download = downloadFileName;
                a.target = '_blank';
                document.body.appendChild(a);
                a.click();
                setTimeout(() => document.body.removeChild(a), 200);
                return;
            }
        }

        // Se for parceiro/compositor com vídeos já gerados ou modo promoter e o vídeo ainda não estiver pronto
        if (!canEdit || isPromoterMode) {
            showSystemAlert({
                title: isPromoterMode ? 'Vídeo Promoter em Preparação' : 'Vídeo em Preparação',
                text: isPromoterMode
                    ? `O vídeo promoter na resolução ${format} ainda não foi processado pela fila. Aguarde alguns instantes!`
                    : 'O vídeo promocional neste formato ainda não foi gerado pela curadoria. Em breve estará disponível para download!',
                icon: 'info',
            });
            return;
        }

        if (!isAdmin) {
            const creditInfo = await getToolCredits('topmidia', pageProps);
            const actionCost = Math.max(1, Number(creditInfo?.actionCost ?? 1));
            const hasCredit = await checkToolCredits({
                toolSlug: 'topmidia',
                requiredCredits: actionCost,
                toolName: 'TopMídia — Videoclipes',
                user: currentUser,
                pageProps,
            });
            if (!hasCredit) return;
        }

        setIsExporting(true);

        try {
            const res = await axios.post(`/escritorio-virtual/topmidia/queue-job/${music.id}`, {
                format: String(format || '1:1'),
                duration: Number(clipDuration || 15),
                composer_id: String(compId),
                batch: false,
                settings: collectVideoSettings(compId)
            });

            if (res.data?.success) {
                if (onQueueCreated) {
                    onQueueCreated(music.id, {
                        type: compId === 'promoter' ? 'promoter' : 'composer',
                        jobsCount: res.data?.jobs?.length || 1,
                        activeQueueCount: res.data?.active_queue_count,
                    });
                }

                await showSystemAlert({
                    title: 'Vídeo Adicionado à Fila Remotion!',
                    text: `O vídeo (${format} • ${clipDuration}s) foi enfileirado para renderização pelo Worker Remotion em background. Acompanhe o processamento pela Central de Filas!`,
                    icon: 'success',
                });
            } else {
                throw new Error(res.data?.error || 'Não foi possível enfileirar o vídeo.');
            }
        } catch (err) {
            console.error('[TopMidia Queue] Erro ao enfileirar:', err);
            const errorMsg = err.response?.data?.error
                || (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null)
                || err.message
                || 'Falha ao solicitar renderização ao servidor.';
            showSystemAlert({
                title: 'Erro ao Enfileirar',
                text: errorMsg,
                icon: 'error',
            });
        } finally {
            setIsExporting(false);
        }
    };

    const handleCancelExport = () => {
        exportCancelRef.current = true;
        if (speakerGainRef.current) {
            speakerGainRef.current.gain.value = 1.0;
        }
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.muted = false;
            setIsPlaying(false);
        }
        setIsExporting(false);
        setExportProgress(0);
        setBatchStepText('');
    };

    const activeConfig = FORMAT_CONFIGS[format] || FORMAT_CONFIGS['1:1'];

    // Estilo responsivo proporcional para o contêiner de vídeo/canvas em todos os 4 formatos (1:1, 4:5, 9:16, 16:9),
    // garantindo exibição total sem cortes verticais ou horizontais no mobile e desktop
    const videoContainerStyle = useMemo(() => {
        const ratio = activeConfig.width / activeConfig.height;
        const ratioStr = `${activeConfig.width} / ${activeConfig.height}`;
        const isPortrait = activeConfig.height > activeConfig.width;
        const isSquare = activeConfig.width === activeConfig.height;

        let maxVh = 46;
        let maxPx = 440;

        if (isPortrait) {
            maxVh = 48;
            maxPx = 460;
        } else if (isSquare) {
            maxVh = 44;
            maxPx = 400;
        } else {
            // Landscape 16:9
            maxVh = 44;
            maxPx = 340;
        }

        const maxVhVal = Number((maxVh * ratio).toFixed(2));
        const maxPxVal = Math.round(maxPx * ratio);

        return {
            aspectRatio: ratioStr,
            width: '100%',
            maxWidth: `min(100%, ${maxVhVal}vh, ${maxPxVal}px)`,
            maxHeight: `min(${maxVh}vh, ${maxPx}px)`,
            height: 'auto',
        };
    }, [activeConfig]);

    const modalContent = (
        <div className="fixed inset-0 z-[99999] overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
            {audioUrl && (
                <audio
                    ref={audioRef}
                    src={audioUrl}
                    crossOrigin="anonymous"
                    preload="auto"
                    onLoadedMetadata={handleAudioLoadedMetadata}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                />
            )}

            <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-3xl w-full max-w-7xl shadow-2xl overflow-hidden flex flex-col max-h-[96vh]">
                
                {/* Header */}
                <div className="px-3.5 sm:px-6 py-2.5 sm:py-4 border-b border-slate-800/90 flex items-center justify-between bg-gradient-to-r from-slate-900 via-purple-950/40 to-slate-900 flex-shrink-0">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 mr-2">
                        <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${
                            isPromoterMode
                                ? 'bg-gradient-to-br from-amber-500 via-orange-600 to-amber-700 shadow-amber-500/25'
                                : 'bg-gradient-to-br from-purple-500 via-pink-600 to-rose-500 shadow-purple-500/25'
                        }`}>
                            <i className={`fas ${isPromoterMode ? 'fa-bullhorn' : 'fa-video'} text-white text-sm sm:text-base`}></i>
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                                <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 border ${
                                    isPromoterMode
                                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                        : 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                }`}>
                                    {isPromoterMode ? (
                                        <>TopMídia Vídeo <span className="hidden sm:inline">• Promoter</span></>
                                    ) : isAdmin ? (
                                        <>TopMídia Video Studio <span className="hidden sm:inline">• Admin</span></>
                                    ) : canEdit ? (
                                        <>TopMídia Video Studio <span className="hidden sm:inline">• Editor</span></>
                                    ) : (
                                        <>TopMídia Vídeo <span className="hidden sm:inline">• Compositor</span></>
                                    )}
                                </span>
                                <span className="text-xs text-slate-400 font-medium truncate whitespace-nowrap min-w-0">
                                    {music.title}
                                </span>
                            </div>
                            <h2 className="text-sm sm:text-lg font-black text-white mt-0.5 truncate whitespace-nowrap">
                                {isPromoterMode ? 'Vídeo Promocional para Promoters' : canEdit ? 'Estúdio de Criação de Vídeos Musicais' : 'Vídeo Promocional da Sua Canção'}
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        {/* Indicador de Status do Auto-Save */}
                        {canEdit && (
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-900/80 border border-slate-700/60 shadow-inner">
                                {isSaving ? (
                                    <>
                                        <i className="fas fa-circle-notch fa-spin text-purple-400 text-[11px]"></i>
                                        <span className="text-purple-300 font-medium text-[11px]">Salvando no banco...</span>
                                    </>
                                ) : saveFeedback ? (
                                    <>
                                        <i className="fas fa-check text-emerald-400 text-[11px]"></i>
                                        <span className="text-emerald-400 font-medium text-[11px]">{saveFeedback}</span>
                                    </>
                                ) : (
                                    <>
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)] animate-pulse"></span>
                                        <span className="text-slate-400 text-[11px] font-medium hidden sm:inline">Auto-save ativo</span>
                                        <span className="text-slate-400 text-[11px] font-medium sm:hidden">Salvo</span>
                                    </>
                                )}
                            </div>
                        )}

                        {isAdmin && (
                            <button
                                type="button"
                                onClick={() => setShowQueueModal(true)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-slate-900/80 hover:bg-purple-900/40 border border-purple-500/30 text-purple-300 transition-all cursor-pointer shadow-sm"
                                title="Monitorar fila do Worker Remotion"
                            >
                                <i className="fas fa-list-check text-xs text-purple-400"></i>
                                <span className="hidden sm:inline">Fila de Vídeos</span>
                            </button>
                        )}

                        <button
                            onClick={handleClose}
                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
                            title="Fechar estúdio"
                        >
                            <i className="fas fa-times text-xs sm:text-sm"></i>
                        </button>
                    </div>
                </div>

                {/* Conteúdo Principal */}
                <div className="flex-1 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0">
                    
                    {/* Área da Esquerda: Preview Interativo do Vídeo */}
                    <div className="lg:col-span-7 bg-slate-950/90 p-3 sm:p-6 flex flex-col items-center justify-start lg:justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80 overflow-y-visible lg:overflow-y-auto">
                        
                        {/* Seletor de Formato */}
                        <div className="w-full max-w-lg mb-3 flex items-center justify-center gap-1.5 p-1 bg-slate-900/90 rounded-2xl border border-slate-800 shrink-0">
                            {[
                                { id: '1:1', label: '1:1 Feed', icon: 'fa-square' },
                                { id: '4:5', label: '4:5 Retrato', icon: 'fa-rectangle-vertical' },
                                { id: '9:16', label: '9:16 Stories/Reels', icon: 'fa-mobile-screen' },
                                { id: '16:9', label: '16:9 Vídeo', icon: 'fa-tv' },
                            ].map((fmt) => {
                                const isFmtReady = formatReadyMap[fmt.id];
                                return (
                                    <button
                                        key={fmt.id}
                                        type="button"
                                        onClick={() => handleFormatChange(fmt.id)}
                                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                            format === fmt.id
                                                ? isPromoterMode
                                                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                                                    : 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                                                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                                        }`}
                                    >
                                        <i className={`fas ${fmt.icon} text-[11px]`}></i>
                                        <span className="hidden sm:inline">{fmt.label}</span>
                                        <span className="sm:hidden">{fmt.id}</span>
                                        {!canEdit && (
                                            <span
                                                className={`w-2 h-2 rounded-full flex-shrink-0 transition-all ${
                                                    isFmtReady
                                                        ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                                                        : 'bg-amber-400/80 animate-pulse'
                                                }`}
                                                title={isFmtReady ? `${fmt.label}: Vídeo pronto para download` : `${fmt.label}: Em processamento...`}
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Viewport do Vídeo: Player MP4 Oficial Renderizado OU Canvas do Editor */}
                        {isShowingRenderedVideo ? (
                            <div className="w-full flex-1 flex items-center justify-center my-2 sm:my-3 min-h-0">
                                <div
                                    className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-800/80 bg-slate-950 transition-all duration-300 group/video flex items-center justify-center"
                                    style={videoContainerStyle}
                                >
                                    <video
                                        ref={renderedVideoRef}
                                        key={preGeneratedVideoUrl}
                                        src={preGeneratedVideoUrl}
                                        poster={coverPosterUrl}
                                        controls={renderedVideoPlaying}
                                        playsInline
                                        preload="auto"
                                        onClick={!renderedVideoPlaying ? handleToggleRenderedPlay : undefined}
                                        onLoadStart={() => setRenderedVideoLoading(true)}
                                        onLoadedData={() => setRenderedVideoLoading(false)}
                                        onCanPlay={() => setRenderedVideoLoading(false)}
                                        onPlaying={() => {
                                            setRenderedVideoLoading(false);
                                            setRenderedVideoPlaying(true);
                                        }}
                                        onPause={() => setRenderedVideoPlaying(false)}
                                        onEnded={() => setRenderedVideoPlaying(false)}
                                        onWaiting={() => setRenderedVideoLoading(true)}
                                        onError={(e) => {
                                            console.warn('Erro ao carregar vídeo no player:', e);
                                            setRenderedVideoLoading(false);
                                            setRenderedVideoError('Não foi possível reproduzir a prévia diretamente no navegador. O download continua disponível normalmente.');
                                        }}
                                        className="w-full h-full object-contain block bg-black cursor-pointer"
                                        style={{ width: '100%', height: '100%' }}
                                    />

                                    {/* Regra CSS para ocultar botão nativo branco de play no Android/WebKit */}
                                    <style>{`
                                        video::-webkit-media-controls-start-playback-button,
                                        video::-webkit-media-controls-overlay-play-button {
                                            display: none !important;
                                            -webkit-appearance: none !important;
                                            opacity: 0 !important;
                                            visibility: hidden !important;
                                            pointer-events: none !important;
                                            width: 0 !important;
                                            height: 0 !important;
                                        }
                                    `}</style>

                                    {/* Spinner de Carregamento / Buffering */}
                                    {renderedVideoLoading && !renderedVideoError && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-[2px] z-20 pointer-events-none transition-all duration-300">
                                            <div className="w-12 h-12 rounded-full border-3 border-purple-500/20 border-t-purple-400 animate-spin flex items-center justify-center shadow-lg shadow-purple-500/30">
                                                <i className="fas fa-film text-purple-400 text-xs"></i>
                                            </div>
                                            <span className="text-[11px] font-bold text-purple-200 mt-2.5 tracking-wide drop-shadow">
                                                Carregando vídeo em alta definição...
                                            </span>
                                        </div>
                                    )}

                                    {/* Botão Central de Play (quando pausado/pronto e sem erro) */}
                                    {!renderedVideoLoading && !renderedVideoPlaying && !renderedVideoError && (
                                        <button
                                            type="button"
                                            onClick={handleToggleRenderedPlay}
                                            className="absolute inset-0 m-auto w-16 h-16 rounded-full text-white flex items-center justify-center shadow-2xl backdrop-blur-md transition-all hover:scale-110 cursor-pointer z-10 group/playbtn"
                                            style={{
                                                backgroundColor: `${currentTheme.primary}ee`,
                                                boxShadow: `0 10px 30px ${currentTheme.glow}66`,
                                            }}
                                            title="Reproduzir vídeo promocional"
                                        >
                                            <i className="fas fa-play ml-1 text-xl text-white drop-shadow group-hover/playbtn:scale-110 transition-transform"></i>
                                        </button>
                                    )}

                                    {/* Tela de Erro com Fallback Amigável */}
                                    {renderedVideoError && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center z-20">
                                            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-2.5">
                                                <i className="fas fa-circle-exclamation text-lg"></i>
                                            </div>
                                            <p className="text-xs text-rose-200 font-semibold mb-3 max-w-xs leading-relaxed">
                                                {renderedVideoError}
                                            </p>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setRenderedVideoError(null);
                                                        setRenderedVideoLoading(true);
                                                        if (renderedVideoRef.current) {
                                                            renderedVideoRef.current.load();
                                                        }
                                                    }}
                                                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer"
                                                >
                                                    <i className="fas fa-rotate-right mr-1.5"></i>Tentar novamente
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleDownloadCurrentPreview}
                                                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all cursor-pointer shadow-md shadow-purple-600/30"
                                                >
                                                    <i className="fas fa-download mr-1.5"></i>Baixar Arquivo
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none z-10">
                                        <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 backdrop-blur-md border border-emerald-500/30 text-[10px] font-black text-emerald-300 flex items-center gap-1.5 shadow-lg">
                                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                            Vídeo Renderizado Oficial • {format} • {clipDuration}s
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ) : !canEdit && !preGeneratedVideoUrl ? (
                            /* Viewport Informativo quando o vídeo ainda não foi renderizado para o compositor */
                            <div className="w-full flex-1 flex items-center justify-center my-2 sm:my-3 min-h-0">
                                <div
                                    className="flex flex-col items-center justify-center p-6 text-center bg-slate-900/60 rounded-2xl border border-slate-800 w-full"
                                    style={videoContainerStyle}
                                >
                                    <div className="w-14 h-14 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-3 animate-pulse">
                                        <i className="fas fa-video text-xl"></i>
                                    </div>
                                    <h4 className="text-sm font-black text-white mb-1">Vídeo em Processamento</h4>
                                    <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                                        A versão oficial deste formato ({format}, {clipDuration}s) está sendo renderizada pela equipe de curadoria e estará disponível para você em instantes.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            /* Viewport do Canvas Animado com Arraste e Edição */
                            <div className="w-full flex-1 flex items-center justify-center my-2 sm:my-3 min-h-0">
                                <div
                                    className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-800/80 bg-slate-950 transition-all duration-300 select-none cursor-grab active:cursor-grabbing group/canvas"
                                    style={videoContainerStyle}
                                    onMouseDown={handleCanvasPointerDown}
                                    onMouseMove={handleCanvasPointerMove}
                                    onMouseUp={handleCanvasPointerUp}
                                    onTouchStart={handleCanvasPointerDown}
                                    onTouchMove={handleCanvasPointerMove}
                                    onTouchEnd={handleCanvasPointerUp}
                                >
                                    <canvas
                                        ref={canvasRef}
                                        width={activeConfig.width}
                                        height={activeConfig.height}
                                        className="w-full h-full object-contain block"
                                        style={{ width: '100%', height: '100%', display: 'block' }}
                                    />

                                    <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
                                        <span className="px-2.5 py-1 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/10 text-[10px] font-black text-purple-300 flex items-center gap-1.5 shadow-lg">
                                            <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: currentTheme.primary }}></span>
                                            Preview • {format} • {activeConfig.width}x{activeConfig.height}
                                        </span>
                                    </div>

                                    {/* Botão Central de Play / Pause */}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleTogglePlay();
                                        }}
                                        className={`absolute inset-0 m-auto w-14 h-14 rounded-full text-white flex items-center justify-center shadow-xl backdrop-blur-sm transition-all hover:scale-110 cursor-pointer ${
                                            isPlaying ? 'opacity-0 group-hover/canvas:opacity-90 bg-slate-900/80' : 'opacity-100'
                                        }`}
                                        style={{
                                            backgroundColor: isPlaying ? undefined : currentTheme.primary,
                                            boxShadow: isPlaying ? '0 10px 25px rgba(0,0,0,0.6)' : `0 10px 25px ${currentTheme.glow}55`
                                        }}
                                        title={isPlaying ? "Pausar preview" : "Reproduzir preview"}
                                    >
                                        <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play ml-1'} text-lg`}></i>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Barra de Controles de Reprodução (Exibida no modo de edição do Canvas) */}
                        {!isShowingRenderedVideo && (canEdit || preGeneratedVideoUrl) && (
                            <div className="w-full max-w-lg mt-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-3 flex items-center justify-between gap-3 shrink-0">
                                <div className="flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={handleTogglePlay}
                                        className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs transition-all cursor-pointer text-white shadow-md hover:scale-105"
                                        style={{ backgroundColor: isPlaying ? '#f59e0b' : currentTheme.primary }}
                                        title={isPlaying ? 'Pausar reprodução' : 'Iniciar reprodução'}
                                    >
                                        <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'} ${!isPlaying ? 'ml-0.5' : ''}`}></i>
                                    </button>

                                    <div>
                                        <div className="text-[11px] font-bold text-white flex items-center gap-1.5">
                                            <span>{formatSeconds(isPlaying ? currentAudioTime : audioStartTime)}</span>
                                            <span className="text-slate-500">/</span>
                                            <span className="text-slate-400">{formatSeconds(audioStartTime + clipDuration)}</span>
                                        </div>
                                        <span className="text-[9px] uppercase tracking-wider font-extrabold" style={{ color: currentTheme.glow }}>
                                            {isPlaying ? 'Reproduzindo' : 'Pausado'} • Trecho do Refrão ({clipDuration}s)
                                        </span>
                                    </div>
                                </div>

                                {/* Badge Interativo do Status do Refrão */}
                                {chorusSettings.hasChorus && (
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            const totalDur = audioDuration || 120;
                                            const target = Math.min(chorusSettings.start, Math.max(0, totalDur - clipDuration));
                                            setAudioStartTime(target);
                                            setCurrentAudioTime(target);
                                            timeRef.current = target;
                                            if (audioRef.current) {
                                                await seekAudioAsync(audioRef.current, target);
                                            }
                                        }}
                                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
                                        title="Clique para alinhar ao refrão do cadastro e atualizar a letra da mídia"
                                    >
                                        <i className="fas fa-fire text-amber-400"></i>
                                        <span>Refrão ({formatSeconds(chorusSettings.start)})</span>
                                    </button>
                                )}
                            </div>
                        )}

                    </div>

                    {/* Área da Direita: Painel Administrativo ou Visualizador do Compositor */}
                    <div className="lg:col-span-5 flex flex-col h-full overflow-hidden bg-slate-900/40">
                        
                        {/* Conteúdo Rolável das Configurações */}
                        <div className="flex-1 p-3.5 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto">
                            
                            {/* SE FOR MODO PROMOTER */}
                            {isPromoterMode ? (
                                <div className="space-y-4 sm:space-y-5">
                                    {/* Banner Informativo do Promoter */}
                                    <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 space-y-2">
                                        <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
                                            <i className="fas fa-bullhorn text-amber-400"></i>
                                            <span>Versão para Divulgação / Promoters</span>
                                        </div>
                                        <h4 className="text-base font-black text-white">
                                            Vídeos Oficiais sem Identificação
                                        </h4>
                                        <p className="text-xs text-amber-200/80 leading-relaxed">
                                            Esta versão foi gerada exclusivamente com as legendas sincronizadas da canção, sem fotos ou perfis de compositores. Perfeita para promoters, produtores de eventos e influenciadores utilizarem nas redes sociais.
                                        </p>
                                    </div>

                                    {/* Status das 4 Resoluções e Downloads Diretos */}
                                    <div className="space-y-2.5">
                                        <label className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center justify-between">
                                            <span className="flex items-center gap-1.5">
                                                <i className="fas fa-layer-group text-amber-400"></i>
                                                <span>Resoluções Disponíveis:</span>
                                            </span>
                                            <span className="text-[10px] text-amber-400 font-semibold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                                4 Formatos
                                            </span>
                                        </label>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            {[
                                                { id: '1:1', label: '1:1 Feed', icon: 'fa-square', desc: 'Instagram & Facebook' },
                                                { id: '4:5', label: '4:5 Retrato', icon: 'fa-rectangle-vertical', desc: 'Feed Vertical' },
                                                { id: '9:16', label: '9:16 Stories/Reels', icon: 'fa-mobile-screen', desc: 'Stories, Reels & TikTok' },
                                                { id: '16:9', label: '16:9 Vídeo', icon: 'fa-tv', desc: 'YouTube & Telão' },
                                            ].map((item) => {
                                                const promoterVids = music?.topmidia_videos?.['promoter'] || {};
                                                const hasVideo = !!promoterVids[item.id]?.[15]?.url || !!promoterVids[item.id]?.[40]?.url || !!Object.values(promoterVids[item.id] || {})[0]?.url;
                                                const isCurrent = format === item.id;

                                                return (
                                                    <div
                                                        key={item.id}
                                                        className={`p-3 rounded-2xl border transition-all ${
                                                            isCurrent
                                                                ? 'bg-amber-950/40 border-amber-500/60 shadow-lg shadow-amber-900/20'
                                                                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between mb-2">
                                                            <div className="flex items-center gap-2">
                                                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs ${
                                                                    isCurrent ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300'
                                                                }`}>
                                                                    <i className={`fas ${item.icon}`}></i>
                                                                </div>
                                                                <div>
                                                                    <div className="text-xs font-black text-white">{item.label}</div>
                                                                    <div className="text-[10px] text-slate-400">{item.desc}</div>
                                                                </div>
                                                            </div>
                                                            <div>
                                                                {hasVideo ? (
                                                                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                                        <i className="fas fa-check text-[9px]"></i> Pronto
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                                        <i className="fas fa-clock text-[9px]"></i> Pendente
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-2 pt-1 border-t border-slate-800/80">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleFormatChange(item.id)}
                                                                className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                                                    isCurrent
                                                                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                                                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white'
                                                                }`}
                                                            >
                                                                <i className="fas fa-eye text-[10px]"></i>
                                                                <span>Ver Prévia</span>
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => handleDownloadSpecificFormat(item.id)}
                                                                disabled={!hasVideo || isDownloadingAllVideos}
                                                                className={`py-1.5 px-3 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                                                    hasVideo
                                                                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/30'
                                                                        : 'bg-slate-800 text-slate-500'
                                                                }`}
                                                                title={hasVideo ? `Baixar resolução ${item.id}` : 'Vídeo ainda não disponível'}
                                                            >
                                                                <i className="fas fa-download text-[10px]"></i>
                                                                <span>Baixar</span>
                                                            </button>

                                                            {isAdmin && hasVideo && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteSpecificFormat(item.id)}
                                                                    disabled={deletingFormat === item.id || isDownloadingAllVideos}
                                                                    className="py-1.5 px-2.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 hover:text-rose-200 text-[11px] font-bold transition-all flex items-center justify-center cursor-pointer disabled:opacity-40"
                                                                    title={`Excluir vídeo promoter (${item.id}) permanentemente`}
                                                                >
                                                                    <i className={`fas ${deletingFormat === item.id ? 'fa-spinner fa-spin' : 'fa-trash-can'} text-[10px]`}></i>
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Duração Padrão do Clipe (15s) */}
                                    <div className="space-y-2 bg-slate-950/40 border border-slate-800/80 rounded-2xl p-3.5">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                                                <i className="fas fa-stopwatch text-amber-400"></i>
                                                <span>Duração Oficial do Refrão:</span>
                                            </span>
                                            <span className="text-xs font-black text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                                                15 Segundos
                                            </span>
                                        </div>
                                        <p className="text-[11px] text-slate-400 leading-relaxed">
                                            Otimizado para o tempo ideal de engajamento no Stories, TikTok e Reels com refrão marcante.
                                        </p>
                                    </div>

                                    {/* Ação de Regerar na Fila (caso Admin) */}
                                    {isAdmin && (
                                        <div className="pt-2">
                                            <button
                                                type="button"
                                                onClick={handleGeneratePromoterVideos}
                                                disabled={isExporting || isDownloadingAllVideos}
                                                className="w-full py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-amber-400 hover:text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                                            >
                                                <i className={`fas ${isExporting ? 'fa-spinner fa-spin' : 'fa-rotate'} text-xs`}></i>
                                                <span>Regerar 4 Vídeos Promoter na Fila</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : !canEdit ? (
                                <div className="space-y-4 sm:space-y-6">
                                    <div className="hidden lg:block p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 space-y-2">
                                        <div className="flex items-center gap-2 text-purple-300 font-bold text-xs uppercase tracking-wider">
                                            {isCurrentFormatReady ? (
                                                <>
                                                    <i className="fas fa-circle-check text-emerald-400"></i>
                                                    <span>Versão Personalizada Pronta</span>
                                                </>
                                            ) : (
                                                <>
                                                    <i className="fas fa-spinner fa-spin text-amber-400"></i>
                                                    <span className="text-amber-300">Vídeo em Processamento</span>
                                                </>
                                            )}
                                        </div>
                                        <h4 className="text-base font-black text-white">
                                            {isCurrentFormatReady ? 'Seu Vídeo Promocional Exclusivo' : 'Renderizando Versão Oficial'}
                                        </h4>
                                        <p className="text-xs text-purple-200/80 leading-relaxed">
                                            {isCurrentFormatReady
                                                ? 'Esta versão destaca você como compositor principal. Você pode alternar entre os 4 formatos acima (Feed, Stories, Vídeo) e efetuar o download direto para postar em suas redes sociais!'
                                                : `A versão deste formato (${format}, ${clipDuration}s) está sendo processada no servidor. Assim que a renderização for concluída, o download será liberado automaticamente.`}
                                        </p>
                                    </div>

                                    <div className="space-y-2.5">
                                        <label className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                                            <i className="fas fa-stopwatch text-purple-400"></i>
                                            <span>Duração do Clipe:</span>
                                        </label>
                                        <div className={`grid ${availableDurations.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
                                            {availableDurations.map((dur) => (
                                                <button
                                                    key={dur}
                                                    type="button"
                                                    onClick={() => {
                                                        setClipDuration(dur);
                                                        persistActiveState({ clipDuration: dur });
                                                    }}
                                                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                                        clipDuration === dur
                                                            ? 'bg-purple-600/20 border-purple-500 text-white shadow-md shadow-purple-600/20'
                                                            : 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:text-white'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="text-sm font-black text-white">{dur} Segundos</div>
                                                        {isCurrentFormatReady ? (
                                                            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                                <i className="fas fa-check text-[9px]"></i> Pronto
                                                            </span>
                                                        ) : (
                                                            <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                                                                <i className="fas fa-spinner fa-spin text-[9px]"></i> Processando
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 mt-0.5">
                                                        {dur === 15 ? 'Stories / TikTok' : 'Reels / Shorts'}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* SE FOR VISÃO DO ADMINISTRADOR / SUPER-ADMIN */
                                <div className="space-y-3">

                                    {/* Template de Posicionamento Compartilhado */}
                                    <TemplateSelector
                                        activeTemplateId={positionTemplateId}
                                        onSelectTemplate={handleSelectTemplate}
                                        hasCustomOverrides={Object.keys(customPositions).length > 0}
                                        onResetPositions={handleResetPositions}
                                        isCustomizing={isCustomizing}
                                        onToggleCustomizing={() => setIsCustomizing(prev => !prev)}
                                        validation={validationResult}
                                        totalComposers={composersList.length}
                                        type="video"
                                        format={format}
                                        onOpenDraftModal={() => setShowDraftModal(true)}
                                        isOpen={openSection === 'template'}
                                        onToggle={() => toggleSection('template')}
                                    />
                                
                                    {/* 1. Duração do Vídeo */}
                                    <AccordionSection
                                        id="duration"
                                        title="1. Duração do Vídeo"
                                        icon="fa-stopwatch"
                                        iconColor="text-purple-400"
                                        accentColor="purple"
                                        badge={`${clipDuration}s`}
                                        isOpen={openSection === 'duration'}
                                        onToggle={toggleSection}
                                    >
                                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                                            {[
                                                { dur: 15, label: '15s (Stories / TikTok)' },
                                                { dur: 40, label: '40s (Reels / Feed / Shorts)' },
                                            ].map(item => (
                                                <button
                                                    key={item.dur}
                                                    type="button"
                                                    onClick={() => {
                                                        setClipDuration(item.dur);
                                                        persistActiveState({ clipDuration: item.dur });
                                                    }}
                                                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                                        clipDuration === item.dur
                                                            ? 'bg-purple-600/20 border-purple-500 text-white'
                                                            : 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:text-white'
                                                    }`}
                                                >
                                                    {item.label}
                                                </button>
                                            ))}
                                        </div>
                                    </AccordionSection>

                                    {/* Ajuste de Escala do Título da Música */}
                                    <AccordionSection
                                        id="titleScale"
                                        title="Tamanho do Título"
                                        icon="fa-font"
                                        iconColor="text-purple-400"
                                        accentColor="purple"
                                        badge={`${Math.round(titleScale * 100)}%`}
                                        isOpen={openSection === 'titleScale'}
                                        onToggle={toggleSection}
                                    >
                                        <div className="pt-1">
                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
                                                <span>Escala Proporcional:</span>
                                                <span className="text-purple-300 font-bold">{Math.round(titleScale * 100)}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0.20"
                                                max="1.40"
                                                step="0.05"
                                                value={titleScale}
                                                onChange={(e) => {
                                                    const val = parseFloat(e.target.value);
                                                    setTitleScale(val);
                                                    persistActiveState({ titleScale: val });
                                                }}
                                                className="w-full accent-purple-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                            />
                                        </div>
                                    </AccordionSection>

                                    {/* Destaque e Escala dos Compositores e Coautores */}
                                    <AccordionSection
                                        id="composers"
                                        title={`Compositores (${composersList.length})`}
                                        icon="fa-users"
                                        iconColor="text-purple-400"
                                        accentColor="purple"
                                        badge="Destaque e Escala"
                                        isOpen={openSection === 'composers'}
                                        onToggle={toggleSection}
                                    >
                                        <div className="text-xs space-y-3 pt-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] text-slate-400 font-bold">Fotos & Vitrine</span>
                                                <span className="text-[10px] text-purple-400 font-bold bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/20">
                                                    Clique p/ Simular Destaque
                                                </span>
                                            </div>

                                    {/* Escala Proporcional de Todos os Compositores (Tamanho das Fotos) */}
                                    <div>
                                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
                                            <span>Tamanho das Fotos:</span>
                                            <span className="text-purple-300 font-bold">{Math.round(composersScale * 100)}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0.50"
                                            max="1.50"
                                            step="0.05"
                                            value={composersScale}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                setComposersScale(val);
                                                persistActiveState({ composersScale: val });
                                            }}
                                            className="w-full accent-purple-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                        />
                                    </div>

                                    {/* Escala dos Coautores (quando há 3 ou mais compositores) */}
                                    {composersList.length >= 3 && (
                                        <div>
                                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1">
                                                <span>Tamanho dos Coautores:</span>
                                                <span className="text-purple-300 font-bold">{Math.round(secondaryScaleRatio * 100)}%</span>
                                            </div>
                                            <input
                                                type="range"
                                                min="0.40"
                                                max="0.80"
                                                step="0.05"
                                                value={secondaryScaleRatio}
                                                onChange={(e) => {
                                                    const val = parseFloat(e.target.value);
                                                    setSecondaryScaleRatio(val);
                                                    persistActiveState({ secondaryScaleRatio: val });
                                                }}
                                                className="w-full accent-purple-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                            />
                                        </div>
                                    )}

                                    {/* Lista de Compositores com Simulação de Destaque */}
                                    {composersList.length > 0 && (
                                        <div className="space-y-2 pt-1">
                                            {composersList.map((comp, idx) => {
                                                const isHighlighted = (activeHighlightId && comp.id && String(comp.id) === String(activeHighlightId))
                                                    || (activeHighlightName && comp.name && comp.name.toLowerCase() === activeHighlightName.toLowerCase())
                                                    || (!activeHighlightId && !activeHighlightName && comp.is_current_user);

                                                return (
                                                    <div
                                                        key={idx}
                                                        onClick={() => handleSetHighlight(comp)}
                                                        className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                                                            isHighlighted
                                                                ? 'bg-purple-950/40 border-purple-500/60 ring-1 ring-purple-500/50'
                                                                : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800/80 hover:border-slate-700'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                            {comp.photo || comp.avatar ? (
                                                                <img 
                                                                    src={comp.photo || comp.avatar} 
                                                                    alt={comp.name} 
                                                                    className="w-8 h-8 rounded-full object-cover border border-purple-400/40 flex-shrink-0" 
                                                                />
                                                            ) : (
                                                                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0">
                                                                    {(comp.name || 'C').charAt(0)}
                                                                </div>
                                                            )}
                                                            <div className="min-w-0">
                                                                <div className="font-bold text-slate-200 text-xs truncate" style={{ fontFamily: "'Playball', cursive" }}>
                                                                    {comp.name}
                                                                </div>
                                                                {comp.profile_url && (
                                                                    <div className="text-[10px] text-indigo-400 truncate">
                                                                        {comp.profile_url}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <span className={`text-[9px] px-2.5 py-1 rounded-lg font-black uppercase tracking-wider transition-all flex-shrink-0 ${
                                                            isHighlighted
                                                                ? 'bg-pink-500 text-white shadow-sm'
                                                                : 'bg-slate-800 text-slate-400'
                                                        }`}>
                                                            {isHighlighted ? 'Destaque' : 'Destacar'}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                        </div>
                                    </AccordionSection>

                                    {/* 2. Cor do Tema (Paleta + Sugestão da Capa + Custom) */}
                                    <AccordionSection
                                        id="theme"
                                        title="2. Cor do Tema"
                                        icon="fa-palette"
                                        iconColor="text-purple-400"
                                        accentColor="purple"
                                        badge={
                                            <span className="flex items-center gap-1.5">
                                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: currentTheme.primary }} />
                                                <span className="truncate max-w-[80px]">{currentTheme.name || 'Personalizado'}</span>
                                            </span>
                                        }
                                        isOpen={openSection === 'theme'}
                                        onToggle={toggleSection}
                                        headerRight={
                                            <button
                                                type="button"
                                                onClick={handleSuggestColorFromCover}
                                                className="px-2.5 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-[10px] font-black flex items-center gap-1 transition-all cursor-pointer"
                                            >
                                                <i className="fas fa-wand-magic-sparkles text-[9px]"></i>
                                                <span>Sugerir da Capa</span>
                                            </button>
                                        }
                                    >

                                    {/* Paleta Rápida de Cores */}
                                    <div className="flex items-center gap-2 flex-wrap pt-1">
                                        {THEME_PRESETS.map((t) => {
                                            const isSelected = currentTheme.id === t.id || currentTheme.primary?.toLowerCase() === t.primary?.toLowerCase();
                                            return (
                                                <button
                                                    key={t.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setCurrentTheme(t);
                                                        setCustomColorHex(t.primary);
                                                        hasExplicitThemeRef.current = true;
                                                        persistActiveState({ theme: t });
                                                    }}
                                                    className={`w-7 h-7 rounded-full transition-all cursor-pointer relative flex items-center justify-center ${
                                                        isSelected ? 'scale-115 ring-2 ring-white shadow-lg' : 'hover:scale-105'
                                                    }`}
                                                    style={{ backgroundColor: t.primary }}
                                                    title={t.name}
                                                >
                                                    {isSelected && (
                                                        <span className="w-2 h-2 rounded-full bg-white"></span>
                                                    )}
                                                </button>
                                            );
                                        })}

                                        {/* Cores Personalizadas Adicionadas Permanentemente */}
                                        {customThemes.map((t) => {
                                            const isSelected = currentTheme.id === t.id || currentTheme.primary?.toLowerCase() === t.primary?.toLowerCase();
                                            return (
                                                <div key={t.id || t.primary} className="relative group">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setCurrentTheme(t);
                                                            setCustomColorHex(t.primary);
                                                            hasExplicitThemeRef.current = true;
                                                            persistActiveState({ theme: t });
                                                        }}
                                                        className={`w-7 h-7 rounded-full transition-all cursor-pointer relative flex items-center justify-center ${
                                                            isSelected ? 'scale-115 ring-2 ring-white shadow-lg' : 'hover:scale-105'
                                                        }`}
                                                        style={{ backgroundColor: t.primary }}
                                                        title={`${t.name || 'Cor Personalizada'} (Salva Permanentemente)`}
                                                    >
                                                        {isSelected && (
                                                            <span className="w-2 h-2 rounded-full bg-white"></span>
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            const updated = removeCustomTheme(t.primary);
                                                            setCustomThemes(updated);
                                                            customThemesRef.current = updated;
                                                            if (isSelected) {
                                                                setCurrentTheme(THEME_PRESETS[0]);
                                                                setCustomColorHex(THEME_PRESETS[0].primary);
                                                                persistActiveState({ theme: THEME_PRESETS[0] });
                                                            }
                                                        }}
                                                        className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-slate-900 border border-slate-700 rounded-full text-[8px] text-slate-400 hover:text-rose-400 hidden group-hover:flex items-center justify-center cursor-pointer transition-colors shadow-sm"
                                                        title="Remover esta cor permanente"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            );
                                        })}

                                        {/* Color Picker Customizado */}
                                        <label className="w-7 h-7 rounded-full border border-slate-600 flex items-center justify-center cursor-pointer overflow-hidden hover:scale-105 transition-transform" title="Escolher cor personalizada (adiciona permanentemente aos temas)">
                                            <input
                                                type="color"
                                                value={customColorHex}
                                                onChange={(e) => {
                                                    const hex = e.target.value;
                                                    setCustomColorHex(hex);
                                                    const savedTheme = saveCustomTheme(hex, music);
                                                    if (savedTheme) {
                                                        setCurrentTheme(savedTheme);
                                                        hasExplicitThemeRef.current = true;
                                                        const updated = getCustomThemes(music);
                                                        setCustomThemes(updated);
                                                        customThemesRef.current = updated;
                                                        persistActiveState({ theme: savedTheme });
                                                    }
                                                }}
                                                className="opacity-0 w-0 h-0 cursor-pointer"
                                            />
                                            <i className="fas fa-eye-dropper text-[10px] text-slate-300"></i>
                                        </label>
                                    </div>
                                    </AccordionSection>

                                    {/* 3. Barra de Progresso Minimalista (Sem tempo numérico, com bolinha no tema) */}
                                    <AccordionSection
                                        id="progressBar"
                                        title="3. Barra de Progresso"
                                        icon="fa-lines-leaning"
                                        iconColor="text-emerald-400"
                                        accentColor="purple"
                                        badge={showProgressBar ? (progressBarOrientation === 'vertical' ? 'Vertical' : 'Horizontal') : 'Oculta'}
                                        badgeColor={showProgressBar ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}
                                        isOpen={openSection === 'progressBar'}
                                        onToggle={toggleSection}
                                    >
                                        <div className="flex items-center justify-between py-1">
                                            <span className="text-xs text-slate-300 font-medium">Exibir Barra de Progresso no Vídeo:</span>
                                            <input
                                                type="checkbox"
                                                checked={showProgressBar}
                                                onChange={(e) => {
                                                    const val = e.target.checked;
                                                    setShowProgressBar(val);
                                                    persistActiveState({ showProgressBar: val });
                                                }}
                                                className="w-4 h-4 accent-purple-500 cursor-pointer"
                                            />
                                        </div>

                                    {showProgressBar && (
                                        <div className="space-y-2.5 pt-1">
                                            {/* Orientação */}
                                            <div>
                                                <div className="text-[10px] font-semibold text-slate-400 mb-1 flex items-center justify-between">
                                                    <span>Orientação:</span>
                                                    <span className="text-purple-300 font-bold uppercase text-[9px]">
                                                        {progressBarOrientation === 'vertical' ? 'Vertical' : 'Horizontal'}
                                                    </span>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setProgressBarOrientation('horizontal');
                                                            persistActiveState({ progressBarOrientation: 'horizontal' });
                                                        }}
                                                        className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                                                            progressBarOrientation === 'horizontal'
                                                                ? 'bg-purple-600/20 border-purple-500 text-white'
                                                                : 'bg-slate-800/40 border-slate-700/60 text-slate-400'
                                                        }`}
                                                    >
                                                        <i className="fas fa-arrows-left-right mr-1.5"></i>
                                                        <span>Horizontal</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setProgressBarOrientation('vertical');
                                                            persistActiveState({ progressBarOrientation: 'vertical' });
                                                        }}
                                                        className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                                                            progressBarOrientation === 'vertical'
                                                                ? 'bg-purple-600/20 border-purple-500 text-white'
                                                                : 'bg-slate-800/40 border-slate-700/60 text-slate-400'
                                                        }`}
                                                    >
                                                        <i className="fas fa-arrows-up-down mr-1.5"></i>
                                                        <span>Vertical</span>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Sentido do Progresso: Crescente vs Decrescente */}
                                            <div>
                                                <div className="text-[10px] font-semibold text-slate-400 mb-1 flex items-center justify-between">
                                                    <span>Sentido do Progresso:</span>
                                                    <span className="text-purple-300 font-bold uppercase text-[9px]">
                                                        {progressDirection === 'decrescente' ? 'Decrescente (100% ➔ 0%)' : 'Crescente (0% ➔ 100%)'}
                                                    </span>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setProgressDirection('crescente');
                                                            persistActiveState({ progressDirection: 'crescente' });
                                                        }}
                                                        className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                                            progressDirection === 'crescente'
                                                                ? 'bg-purple-600/20 border-purple-500 text-white'
                                                                : 'bg-slate-800/40 border-slate-700/60 text-slate-400'
                                                        }`}
                                                    >
                                                        <i className="fas fa-arrow-trend-up text-[10px]"></i>
                                                        <span>Crescente</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setProgressDirection('decrescente');
                                                            persistActiveState({ progressDirection: 'decrescente' });
                                                        }}
                                                        className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                                            progressDirection === 'decrescente'
                                                                ? 'bg-purple-600/20 border-purple-500 text-white'
                                                                : 'bg-slate-800/40 border-slate-700/60 text-slate-400'
                                                        }`}
                                                    >
                                                        <i className="fas fa-arrow-trend-down text-[10px]"></i>
                                                        <span>Decrescente</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    </AccordionSection>

                                    {/* 4. Letra da Mídia (Sincronizada Dinamicamente com a Timeline) */}
                                    <AccordionSection
                                        id="lyrics"
                                        title="4. Letra da Mídia"
                                        icon="fa-closed-captioning"
                                        iconColor="text-pink-400"
                                        accentColor="purple"
                                        badge={showLyrics ? (lyricsMode === 'por_palavra' ? 'Palavra' : lyricsMode === 'por_frase' ? 'Frase' : 'Completo') : 'Oculta'}
                                        badgeColor={showLyrics ? 'bg-pink-500/10 text-pink-300 border-pink-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}
                                        isOpen={openSection === 'lyrics'}
                                        onToggle={toggleSection}
                                    >
                                        <div className="flex items-center justify-between py-1">
                                            <span className="text-xs text-slate-300 font-medium">Legendas / Letra Dinâmica no Vídeo:</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                                                    {showLyrics ? 'Exibindo no vídeo' : 'Oculta'}
                                                </span>
                                                <input
                                                    type="checkbox"
                                                    checked={showLyrics}
                                                    onChange={(e) => {
                                                        const val = e.target.checked;
                                                        setShowLyrics(val);
                                                        persistActiveState({ showLyrics: val });
                                                    }}
                                                    className="w-4 h-4 accent-purple-500 cursor-pointer"
                                                    title="Ativar ou desativar a legenda no vídeo"
                                                />
                                            </div>
                                        </div>

                                    {showLyrics && (
                                        <div className="space-y-3 pt-1">
                                            {/* Modos de Exibição da Letra */}
                                            <div>
                                                <div className="text-[11px] font-bold text-slate-400 mb-1.5 flex items-center justify-between">
                                                    <span>Tipo de Exibição:</span>
                                                    <span className="text-[10px] text-purple-400 font-mono">
                                                        {lyricsMode === 'por_palavra' ? 'Uma palavra por vez' : lyricsMode === 'por_frase' ? 'Uma frase por vez' : 'Texto Completo'}
                                                    </span>
                                                </div>
                                                <div className="grid grid-cols-3 gap-1.5">
                                                    {[
                                                        { id: 'por_palavra', label: 'Por Palavra', icon: 'fa-font' },
                                                        { id: 'por_frase', label: 'Por Frase', icon: 'fa-align-center' },
                                                        { id: 'bloco_inteiro', label: 'Bloco Inteiro', icon: 'fa-bars-staggered' },
                                                    ].map(m => (
                                                        <button
                                                            key={m.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setLyricsMode(m.id);
                                                                persistActiveState({ lyricsMode: m.id });
                                                            }}
                                                            className={`py-1.5 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                                                lyricsMode === m.id
                                                                    ? 'bg-purple-600/25 border-purple-500 text-purple-200 shadow-sm shadow-purple-500/20'
                                                                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                                                            }`}
                                                        >
                                                            <i className={`fas ${m.icon} text-[10px]`}></i>
                                                            <span>{m.label}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Configuração do Tamanho da Fonte */}
                                            <div className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-2.5 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                                                        <i className="fas fa-text-height text-purple-400 text-[10px]"></i>
                                                        <span>Tamanho da Fonte:</span>
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setLyricsFontSize(prev => {
                                                                    const next = Math.max(16, prev - 2);
                                                                    persistActiveState({ lyricsFontSize: next });
                                                                    return next;
                                                                });
                                                            }}
                                                            className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
                                                            title="Diminuir tamanho da fonte"
                                                        >
                                                            -
                                                        </button>
                                                        <span className="px-2 py-0.5 rounded-md bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-black font-mono">
                                                            {lyricsFontSize}px
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setLyricsFontSize(prev => {
                                                                    const next = Math.min(54, prev + 2);
                                                                    persistActiveState({ lyricsFontSize: next });
                                                                    return next;
                                                                });
                                                            }}
                                                            className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
                                                            title="Aumentar tamanho da fonte"
                                                        >
                                                            +
                                                        </button>
                                                    </div>
                                                </div>

                                                <input
                                                    type="range"
                                                    min={16}
                                                    max={54}
                                                    step={1}
                                                    value={lyricsFontSize}
                                                    onChange={(e) => {
                                                        const val = Number(e.target.value);
                                                        setLyricsFontSize(val);
                                                        persistActiveState({ lyricsFontSize: val });
                                                    }}
                                                    className="w-full accent-purple-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                                                />

                                                {/* Presets Rápidos de Tamanho */}
                                                <div className="grid grid-cols-4 gap-1 pt-0.5">
                                                    {[
                                                        { label: 'Pequena', size: 20 },
                                                        { label: 'Média', size: 28 },
                                                        { label: 'Grande', size: 36 },
                                                        { label: 'Destaque', size: 44 },
                                                    ].map(preset => (
                                                        <button
                                                            key={preset.size}
                                                            type="button"
                                                            onClick={() => {
                                                                setLyricsFontSize(preset.size);
                                                                persistActiveState({ lyricsFontSize: preset.size });
                                                            }}
                                                            className={`py-0.5 px-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer text-center ${
                                                                lyricsFontSize === preset.size
                                                                    ? 'bg-purple-600/30 text-purple-200 border border-purple-500/40'
                                                                    : 'bg-slate-800/40 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                                            }`}
                                                        >
                                                            {preset.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Visualização Dinâmica dos Versos Atuais (Somente Leitura) */}
                                            <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-3 space-y-1.5">
                                                <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                                                    <span className="flex items-center gap-1 text-purple-300">
                                                        <i className="fas fa-sparkles text-[9px] text-pink-400"></i>
                                                        Versos Inseridos Dinamicamente
                                                    </span>
                                                    <span className="font-mono text-slate-500 text-[9px]">
                                                        {formatSeconds(audioStartTime)} - {formatSeconds(audioStartTime + clipDuration)}
                                                    </span>
                                                </div>

                                                {dynamicLyrics ? (
                                                    <div className="text-xs text-slate-200 font-medium italic leading-relaxed whitespace-pre-line border-l-2 border-purple-500/50 pl-2.5 py-0.5 select-none max-h-28 overflow-y-auto">
                                                        {dynamicLyrics}
                                                    </div>
                                                ) : (
                                                    <div className="text-[11px] text-slate-500 italic flex items-center gap-1.5 py-1">
                                                        <i className="fas fa-info-circle text-[10px] text-slate-600"></i>
                                                        <span>Nenhuma letra ou transcrição cadastrada para esta obra neste trecho.</span>
                                                    </div>
                                                )}
                                                <p className="text-[9px] text-slate-500 leading-tight pt-0.5">
                                                     A letra sincroniza automaticamente ao movimentar o trecho do vídeo na linha do tempo.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                    </AccordionSection>

                                    {/* 5. Trecho Musical e Refrão */}
                                    <AccordionSection
                                        id="audio"
                                        title="5. Trecho Musical e Refrão"
                                        icon="fa-scissors"
                                        iconColor="text-pink-400"
                                        accentColor="purple"
                                        badge={`${formatSeconds(audioStartTime)} - ${formatSeconds(audioStartTime + clipDuration)}`}
                                        isOpen={openSection === 'audio'}
                                        onToggle={toggleSection}
                                    >
                                    {/* Alerta de Revisão de Refrão */}
                                    {music.needs_chorus_review && (
                                        <div className="bg-amber-500/15 border border-amber-500/30 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-200">
                                            <div className="flex items-start gap-2.5">
                                                <i className="fas fa-exclamation-triangle text-amber-400 text-sm mt-0.5 shrink-0"></i>
                                                <div>
                                                    <span className="font-bold text-amber-300">
                                                        {isAdmin ? 'Revisão de Refrão Solicitada pelo Compositor:' : 'Aguardando Revisão de Refrão pela Equipe:'}
                                                    </span>
                                                    <span className="ml-1 text-slate-200">
                                                        Ponto sugerido: <strong className="font-mono text-amber-300">{formatSeconds(music.chorus_review_suggested_start ?? audioStartTime)}</strong>
                                                    </span>
                                                    {music.chorus_review_notes && (
                                                        <span className="text-[11px] text-amber-300/80 block mt-0.5 font-medium italic">
                                                            "{music.chorus_review_notes}"
                                                        </span>
                                                    )}
                                                    {isAdmin && (
                                                        <span className="text-[10px] text-slate-400 block mt-1">
                                                            Ao alterar ou salvar um novo ponto, as alterações serão persistidas diretamente no cadastro da música e as prévias regeradas.
                                                        </span>
                                                    )}
                                                    {!isAdmin && (
                                                        <span className="text-[10px] text-slate-400 block mt-1">
                                                            Os administradores já foram notificados via sino, e-mail e push. O seu vídeo será gerado com o ponto que você escolheu.
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            {isAdmin && music.chorus_review_suggested_start !== undefined && music.chorus_review_suggested_start !== null && (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        const target = Number(music.chorus_review_suggested_start);
                                                        setAudioStartTime(target);
                                                        setCurrentAudioTime(target);
                                                        timeRef.current = target;
                                                        persistActiveState({ audioStartTime: target });
                                                        if (audioRef.current) await seekAudioAsync(audioRef.current, target);
                                                    }}
                                                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] shrink-0 transition-all cursor-pointer shadow-sm flex items-center gap-1.5 self-start sm:self-center"
                                                    title="Posicionar e aplicar o refrão sugerido pelo compositor"
                                                >
                                                    <i className="fas fa-check-circle text-xs"></i>
                                                    <span>Aplicar Sugestão ({formatSeconds(music.chorus_review_suggested_start)})</span>
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {/* Feedback de notificação para Compositor */}
                                    {chorusReportStatus && (
                                        <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-xl px-3 py-1.5 text-xs text-emerald-400 flex items-center gap-2 font-bold animate-in fade-in">
                                            <i className="fas fa-check-circle text-xs"></i>
                                            <span>{chorusReportStatus}</span>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                                            <i className="fas fa-scissors text-pink-400"></i>
                                            <span>Início do Corte:</span>
                                        </label>
                                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                            {/* Micro-ajustes finos de precisão */}
                                            <div className="flex items-center gap-0.5 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        const target = Math.max(0, audioStartTime - 1.0);
                                                        setAudioStartTime(target);
                                                        setCurrentAudioTime(target);
                                                        timeRef.current = target;
                                                        persistActiveState({ audioStartTime: target });
                                                        if (audioRef.current) await seekAudioAsync(audioRef.current, target);
                                                    }}
                                                    className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
                                                    title="Retroceder 1 segundo"
                                                >
                                                    -1s
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        const target = Math.max(0, audioStartTime - 0.5);
                                                        setAudioStartTime(target);
                                                        setCurrentAudioTime(target);
                                                        timeRef.current = target;
                                                        persistActiveState({ audioStartTime: target });
                                                        if (audioRef.current) await seekAudioAsync(audioRef.current, target);
                                                    }}
                                                    className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
                                                    title="Retroceder 0.5 segundo"
                                                >
                                                    -0.5s
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        const totalDur = audioDuration || 120;
                                                        const target = Math.min(totalDur - clipDuration, audioStartTime + 0.5);
                                                        setAudioStartTime(target);
                                                        setCurrentAudioTime(target);
                                                        timeRef.current = target;
                                                        persistActiveState({ audioStartTime: target });
                                                        if (audioRef.current) await seekAudioAsync(audioRef.current, target);
                                                    }}
                                                    className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
                                                    title="Avançar 0.5 segundo"
                                                >
                                                    +0.5s
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        const totalDur = audioDuration || 120;
                                                        const target = Math.min(totalDur - clipDuration, audioStartTime + 1.0);
                                                        setAudioStartTime(target);
                                                        setCurrentAudioTime(target);
                                                        timeRef.current = target;
                                                        persistActiveState({ audioStartTime: target });
                                                        if (audioRef.current) await seekAudioAsync(audioRef.current, target);
                                                    }}
                                                    className="px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
                                                    title="Avançar 1 segundo"
                                                >
                                                    +1s
                                                </button>
                                            </div>

                                            {chorusSettings.hasChorus && (
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        const totalDur = audioDuration || 120;
                                                        const target = Math.min(chorusSettings.start, Math.max(0, totalDur - clipDuration));
                                                        setAudioStartTime(target);
                                                        setCurrentAudioTime(target);
                                                        timeRef.current = target;
                                                        persistActiveState({ audioStartTime: target });
                                                        if (audioRef.current) {
                                                            await seekAudioAsync(audioRef.current, target);
                                                        }
                                                    }}
                                                    className="px-2 py-0.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-black flex items-center gap-1 border border-amber-500/30 transition-all cursor-pointer"
                                                    title="Alinhar corte ao refrão do cadastro da música"
                                                >
                                                    <i className="fas fa-fire text-amber-400"></i>
                                                    <span>Ir p/ Refrão ({formatSeconds(chorusSettings.start)})</span>
                                                </button>
                                            )}
                                            <span className="text-xs font-extrabold text-purple-400 font-mono">
                                                {formatSeconds(audioStartTime)} - {formatSeconds(audioStartTime + clipDuration)}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Linha do Tempo Gráfica com Demarcação Visual do Refrão e Arraste Livre */}
                                    <div className="space-y-1.5">
                                        <div
                                            ref={timelineTrackRef}
                                            onPointerDown={handleTimelinePointerDown}
                                            className="relative h-9 bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden cursor-pointer select-none group touch-none"
                                            title="Clique ou arraste para mover o trecho do vídeo pela música"
                                        >
                                            {/* Trilha do Refrão Destacada em Dourado / Âmbar */}
                                            {chorusSettings.hasChorus && (
                                                <div
                                                    className="absolute top-0 bottom-0 bg-amber-500/25 border-x border-amber-400/40 pointer-events-none flex items-center justify-center"
                                                    style={{
                                                        left: `${(chorusSettings.start / (audioDuration || 120)) * 100}%`,
                                                        width: `${Math.max(3, (chorusSettings.duration / (audioDuration || 120)) * 100)}%`,
                                                    }}
                                                >
                                                    <span className="text-[9px] font-black text-amber-300 tracking-wider uppercase opacity-80 select-none">
                                                        Refrão
                                                    </span>
                                                </div>
                                            )}

                                            {/* Janela Ativa do Clipe (Arrastável) */}
                                            <div
                                                className="absolute top-1 bottom-1 rounded-lg bg-gradient-to-r from-purple-600/50 to-pink-600/50 border-2 border-purple-400 shadow-lg shadow-purple-500/20 backdrop-blur-sm pointer-events-none flex items-center justify-between px-2 transition-all"
                                                style={{
                                                    left: `${(audioStartTime / (audioDuration || 120)) * 100}%`,
                                                    width: `${(clipDuration / (audioDuration || 120)) * 100}%`,
                                                }}
                                            >
                                                <i className="fas fa-grip-lines-vertical text-[10px] text-purple-200"></i>
                                                <span className="text-[10px] font-black text-white drop-shadow">
                                                    {clipDuration}s
                                                </span>
                                                <i className="fas fa-grip-lines-vertical text-[10px] text-purple-200"></i>
                                            </div>

                                            {/* Indicador de Reprodução Atual */}
                                            {isPlaying && (
                                                <div
                                                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_#ffffff] z-10 pointer-events-none"
                                                    style={{
                                                        left: `${(currentAudioTime / (audioDuration || 120)) * 100}%`,
                                                    }}
                                                />
                                            )}
                                        </div>

                                        {/* Legenda Informativa */}
                                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium px-0.5">
                                            <span className="flex items-center gap-1 text-slate-400">
                                                <i className="fas fa-arrows-left-right text-[9px] text-purple-400"></i>
                                                Arraste a janela roxa para qualquer região da música
                                            </span>
                                            {chorusSettings.hasChorus && (
                                                <span className="text-amber-400 font-semibold flex items-center gap-1">
                                                    <span className="w-2 h-2 rounded-full bg-amber-400 inline-block"></span>
                                                    Área do Refrão ({formatSeconds(chorusSettings.start)})
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Slider Fino de Precisão */}
                                    <div className="space-y-1 pt-1">
                                        <input
                                            type="range"
                                            min={0}
                                            max={Math.max(0, (audioDuration || 120) - clipDuration)}
                                            step={1}
                                            value={audioStartTime}
                                            onChange={async (e) => {
                                                const val = Number(e.target.value);
                                                setAudioStartTime(val);
                                                setCurrentAudioTime(val);
                                                timeRef.current = val;
                                                if (audioRef.current) {
                                                    await seekAudioAsync(audioRef.current, val);
                                                }
                                            }}
                                            onPointerUp={() => {
                                                persistActiveState({ audioStartTime: timeRef.current });
                                            }}
                                            className="w-full accent-purple-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
                                        />

                                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono px-0.5">
                                            <span>00:00</span>
                                            {chorusSettings.hasChorus && (
                                                <span className="text-amber-400/90 font-bold flex items-center gap-1">
                                                    <i className="fas fa-bookmark text-[9px]"></i>
                                                    Refrão: {formatSeconds(chorusSettings.start)}
                                                </span>
                                            )}
                                            <span>{formatSeconds(audioDuration || 120)}</span>
                                        </div>
                                    </div>
                                    </AccordionSection>

                                    {/* 6. Imagem de Fundo do Vídeo (Capa da Música ou Imagem Customizada) */}
                                    <AccordionSection
                                        id="bgImage"
                                        title="6. Imagem de Fundo do Vídeo"
                                        icon="fa-image"
                                        iconColor="text-indigo-400"
                                        accentColor="purple"
                                        badge={customBgUrl ? 'Personalizada' : 'Capa da Música'}
                                        isOpen={openSection === 'bgImage'}
                                        onToggle={toggleSection}
                                    >

                                    {/* Thumbnail Preview & Ações de Upload / Restauração */}
                                    <div className="flex items-center gap-3 p-2 bg-slate-900/90 rounded-xl border border-slate-800">
                                        <div className="w-14 h-14 rounded-lg overflow-hidden border border-slate-700 bg-slate-950 flex-shrink-0 relative">
                                            <img
                                                src={customBgUrl || music.cover_url || music.cover_image_url || '/images/default-cover.jpg'}
                                                alt="Fundo do vídeo"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 space-y-1.5">
                                            <input
                                                type="file"
                                                ref={bgFileInputRef}
                                                accept="image/*"
                                                onChange={handleBgImageUpload}
                                                className="hidden"
                                            />
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <button
                                                    type="button"
                                                    onClick={() => bgFileInputRef.current?.click()}
                                                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                                                >
                                                    <i className="fas fa-upload text-[10px]"></i>
                                                    <span>Escolher Imagem de Fundo</span>
                                                </button>
                                                {customBgUrl && (
                                                    <button
                                                        type="button"
                                                        onClick={handleRestoreOriginalCover}
                                                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700"
                                                        title="Voltar a usar a capa oficial da música"
                                                    >
                                                        <i className="fas fa-rotate-left text-[10px]"></i>
                                                        <span>Restaurar Capa</span>
                                                    </button>
                                                )}
                                            </div>
                                            <p className="text-[10px] text-slate-400">
                                                Selecione uma imagem alternativa para o fundo animado do vídeo.
                                            </p>
                                        </div>
                                    </div>
                                    </AccordionSection>

                                    {/* 7. Velocidade da Animação do Fundo */}
                                    <AccordionSection
                                        id="bgSpeed"
                                        title="7. Velocidade da Animação do Fundo"
                                        icon="fa-gauge-high"
                                        iconColor="text-cyan-400"
                                        accentColor="purple"
                                        badge={`${bgSpeed.toFixed(1)}x`}
                                        isOpen={openSection === 'bgSpeed'}
                                        onToggle={toggleSection}
                                    >

                                    <input
                                        type="range"
                                        min={0.5}
                                        max={3.0}
                                        step={0.1}
                                        value={bgSpeed}
                                        onChange={(e) => {
                                            const val = Number(e.target.value);
                                            bgSpeedRef.current = val;
                                            setBgSpeed(val);
                                            persistActiveState({ bgSpeed: val });
                                        }}
                                        className="w-full accent-cyan-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
                                    />
                                    </AccordionSection>

                                    {/* 8. Enquadramento e Zoom do Fundo */}
                                    <AccordionSection
                                        id="bgZoomPan"
                                        title="8. Enquadramento e Zoom do Fundo"
                                        icon="fa-magnifying-glass-plus"
                                        iconColor="text-indigo-400"
                                        accentColor="purple"
                                        badge={`${Math.round(bgZoom * 100)}%`}
                                        isOpen={openSection === 'bgZoomPan'}
                                        onToggle={toggleSection}
                                        headerRight={
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    bgZoomRef.current = 1.0;
                                                    bgPanXRef.current = 0;
                                                    bgPanYRef.current = 0;
                                                    setBgZoom(1.0);
                                                    setBgPanX(0);
                                                    setBgPanY(0);
                                                    persistActiveState({ bgZoom: 1.0, bgPanX: 0, bgPanY: 0 });
                                                }}
                                                className="text-[10px] text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer px-2 py-0.5 rounded-lg bg-slate-800/80 border border-slate-700/50"
                                                title="Centralizar enquadramento e redefinir zoom para 100%"
                                            >
                                                Centralizar
                                            </button>
                                        }
                                    >

                                    {/* Zoom da Foto de Fundo */}
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                            <span>Zoom da Foto de Fundo:</span>
                                            <span className="text-indigo-400 font-mono font-bold">{Math.round(bgZoom * 100)}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="1.00"
                                            max="3.00"
                                            step="0.05"
                                            value={bgZoom}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                bgZoomRef.current = val;
                                                setBgZoom(val);
                                                persistActiveState({ bgZoom: val });
                                            }}
                                            className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                        />
                                        <div className="flex justify-between text-[9px] text-slate-500 font-mono px-0.5">
                                            <span>100% (Padrão)</span>
                                            <span>200%</span>
                                            <span>300%</span>
                                        </div>
                                    </div>

                                    {/* Posição Horizontal (X) */}
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                            <span>Posição Horizontal (X):</span>
                                            <span className="text-indigo-400 font-mono font-bold">
                                                {bgPanX === 0 ? 'Centro' : `${Math.round(bgPanX * 100)}%`}
                                            </span>
                                        </div>
                                        <input
                                            type="range"
                                            min="-1.00"
                                            max="1.00"
                                            step="0.02"
                                            value={bgPanX}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                bgPanXRef.current = val;
                                                setBgPanX(val);
                                                persistActiveState({ bgPanX: val });
                                            }}
                                            className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                        />
                                        <div className="flex justify-between text-[9px] text-slate-500 font-mono px-0.5">
                                            <span>Esquerda (-100%)</span>
                                            <span>Centro</span>
                                            <span>Direita (+100%)</span>
                                        </div>
                                    </div>

                                    {/* Posição Vertical (Y) */}
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                            <span>Posição Vertical (Y):</span>
                                            <span className="text-indigo-400 font-mono font-bold">
                                                {bgPanY === 0 ? 'Centro' : `${Math.round(bgPanY * 100)}%`}
                                            </span>
                                        </div>
                                        <input
                                            type="range"
                                            min="-1.00"
                                            max="1.00"
                                            step="0.02"
                                            value={bgPanY}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                bgPanYRef.current = val;
                                                setBgPanY(val);
                                                persistActiveState({ bgPanY: val });
                                            }}
                                            className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                        />
                                        <div className="flex justify-between text-[9px] text-slate-500 font-mono px-0.5">
                                            <span>Cima (-100%)</span>
                                            <span>Centro</span>
                                            <span>Baixo (+100%)</span>
                                        </div>
                                    </div>
                                    </AccordionSection>

                                    {/* 9. Ajustes de Iluminação e Vivacidade da Imagem de Fundo */}
                                    <AccordionSection
                                        id="filters"
                                        title="9. Iluminação e Vivacidade"
                                        icon="fa-sliders"
                                        iconColor="text-indigo-400"
                                        accentColor="purple"
                                        badge={hasCustomFilters(filters) ? 'Personalizado' : 'Padrão'}
                                        badgeColor={hasCustomFilters(filters) ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}
                                        isOpen={openSection === 'filters'}
                                        onToggle={toggleSection}
                                        headerRight={
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 hidden sm:inline" title="Ajustes de vivacidade aplicam-se a todas as resoluções da obra">
                                                    Todos os Formatos
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={handleResetFilters}
                                                    className="text-[10px] text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer px-2 py-0.5 rounded-lg bg-slate-800/80 border border-slate-700/50"
                                                    title="Zerar todos os filtros fotográficos"
                                                >
                                                    Redefinir
                                                </button>
                                            </div>
                                        }
                                    >

                                    <div className="space-y-2.5 pt-1">
                                        {[
                                            { key: 'exposure', label: 'Exposição' },
                                            { key: 'contrast', label: 'Contraste' },
                                            { key: 'saturation', label: 'Saturação' },
                                            { key: 'temperature', label: 'Temperatura' },
                                            { key: 'tint', label: 'Matiz' },
                                            { key: 'highlights', label: 'Altas Luzes' },
                                            { key: 'shadows', label: 'Sombras' },
                                        ].map(({ key, label }) => {
                                            const val = filters[key] || 0;
                                            return (
                                                <div key={key} className="space-y-0.5">
                                                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                                        <span>{label}</span>
                                                        <span className={`font-mono ${val !== 0 ? 'text-indigo-400' : 'text-slate-500'}`}>
                                                            {val > 0 ? `+${val}` : val}
                                                        </span>
                                                    </div>
                                                    <input
                                                        type="range"
                                                        min="-100"
                                                        max="100"
                                                        step="1"
                                                        value={val}
                                                        onChange={(e) => handleFilterChange(key, e.target.value)}
                                                        className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>
                                    </AccordionSection>

                                </div>
                            )}
                        </div>

                        {/* Barra de Ações Travada na Base (Sticky / Fixed Bottom Bar no Desktop e Tablets) */}
                        <div className="p-4 sm:p-5 border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-md shadow-2xl flex-shrink-0 space-y-2.5 z-10">
                            {isPromoterMode ? (
                                <div className="space-y-2.5">
                                    {/* Botão Principal: Baixar Todas as 4 Resoluções Promoter em 1 Clique sem ZIP */}
                                    <button
                                        type="button"
                                        onClick={handleDownloadAllVideos}
                                        disabled={isExporting || isDownloadingAllVideos || availableVideosCount === 0}
                                        className={`w-full py-3.5 px-6 rounded-2xl font-black text-sm flex items-center justify-center gap-2.5 transition-all shadow-xl ${
                                            availableVideosCount === 0
                                                ? 'bg-slate-900/80 border border-slate-800 text-slate-500 cursor-not-allowed opacity-50 shadow-none'
                                                : 'bg-gradient-to-r from-amber-500 via-orange-600 to-amber-600 hover:from-amber-400 hover:via-orange-500 hover:to-amber-500 text-white shadow-amber-600/30 cursor-pointer disabled:opacity-50'
                                        }`}
                                        title={
                                            availableVideosCount === 0
                                                ? 'Nenhuma resolução promoter foi finalizada ainda. Aguarde a conclusão da renderização.'
                                                : availableVideosCount < 4
                                                    ? `Baixar as ${availableVideosCount} resoluções promoter que já finalizaram a renderização.`
                                                    : 'Baixar todas as 4 resoluções promoter finalizadas.'
                                        }
                                    >
                                        <i className={`fas ${isDownloadingAllVideos ? 'fa-spinner fa-spin' : availableVideosCount === 0 ? 'fa-clock' : 'fa-download'} text-base`}></i>
                                        <span>
                                            {isDownloadingAllVideos
                                                ? downloadAllVideoStatus
                                                : availableVideosCount === 0
                                                    ? 'Vídeos Promoter em Processamento...'
                                                    : availableVideosCount === 4
                                                        ? 'Baixar Todos os Vídeos Promoter (4 Resoluções)'
                                                        : `Baixar Vídeos Promoter Prontos (${availableVideosCount} de 4)`}
                                        </span>
                                    </button>

                                    {/* Botão Secundário: Baixar Formato Atual */}
                                    <button
                                        type="button"
                                        onClick={handleDownloadCurrentPreview}
                                        disabled={isExporting || isDownloadingAllVideos || !isCurrentFormatReady}
                                        className={`w-full py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                                            !isCurrentFormatReady
                                                ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed opacity-50'
                                                : 'bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 text-slate-300 hover:text-white cursor-pointer disabled:opacity-50'
                                        }`}
                                        title={
                                            !isCurrentFormatReady
                                                ? `A resolução ${format} promoter ainda está sendo processada pela fila.`
                                                : `Baixar vídeo promoter na resolução ${format}`
                                        }
                                    >
                                        <i className={`fas ${!isCurrentFormatReady ? 'fa-hourglass-half text-amber-500/80 animate-pulse' : 'fa-film text-amber-400'} text-xs`}></i>
                                        <span>
                                            {!isCurrentFormatReady
                                                ? `Formato em Processamento (${format})`
                                                : `Baixar Vídeo Deste Formato (${format})`}
                                        </span>
                                    </button>
                                </div>
                            ) : canEdit ? (
                                <>
                                    {/* Botão de Geração Multicompositor ou Promoter conforme seleção ativa */}
                                    {activeHighlightId === 'promoter' ? (
                                        <button
                                            type="button"
                                            onClick={handleGeneratePromoterVideos}
                                            disabled={isExporting || isDownloadingAllVideos}
                                            className={`w-full py-3.5 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-xl cursor-pointer ${
                                                isExporting || isDownloadingAllVideos
                                                    ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                                    : 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 hover:from-amber-500 hover:via-orange-500 hover:to-amber-600 text-white shadow-amber-600/30'
                                            }`}
                                        >
                                            <i className={`fas ${isExporting ? 'fa-spinner fa-spin' : 'fa-bullhorn'} text-base`}></i>
                                            <span>
                                                {isExporting ? 'Processando Vídeos...' : 'Gerar Vídeos para Promoter (4 Resoluções)'}
                                            </span>
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={handleGenerateAllComposersVideos}
                                            disabled={isExporting || isDownloadingAllVideos}
                                            className={`w-full py-3.5 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-xl cursor-pointer ${
                                                isExporting || isDownloadingAllVideos
                                                    ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                                    : 'bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 hover:from-purple-500 hover:via-pink-500 hover:to-rose-500 text-white shadow-purple-600/30'
                                            }`}
                                        >
                                            <i className={`fas ${isExporting ? 'fa-spinner fa-spin' : 'fa-clapperboard'} text-base`}></i>
                                            <span>
                                                {isExporting ? 'Processando Vídeos...' : `Gerar Vídeos para Compositores (${composersList.length})`}
                                            </span>
                                        </button>
                                    )}

                                    {/* Botão Baixar Todos os Vídeos Disponíveis (Sem ZIP) */}
                                    <button
                                        type="button"
                                        onClick={handleDownloadAllVideos}
                                        disabled={isExporting || isDownloadingAllVideos || availableVideosCount === 0}
                                        className={`w-full py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                                            availableVideosCount === 0
                                                ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed opacity-50'
                                                : 'bg-purple-900/40 hover:bg-purple-800/60 border-purple-700/50 text-purple-200 cursor-pointer disabled:opacity-50'
                                        }`}
                                    >
                                        <i className={`fas ${isDownloadingAllVideos ? 'fa-spinner fa-spin' : availableVideosCount === 0 ? 'fa-clock' : 'fa-download'} text-xs`}></i>
                                        <span>
                                            {isDownloadingAllVideos
                                                ? downloadAllVideoStatus
                                                : availableVideosCount === 0
                                                    ? 'Nenhum Vídeo Renderizado Ainda'
                                                    : (activeHighlightId === 'promoter' ? 'Baixar 4 Resoluções Promoter (Sem ZIP)' : `Baixar Resoluções Prontas (${availableVideosCount} de 4)`)}
                                        </span>
                                    </button>

                                    {/* Botão de Download de Teste / Preview */}
                                    <button
                                        type="button"
                                        onClick={handleDownloadCurrentPreview}
                                        disabled={isExporting || isDownloadingAllVideos}
                                        className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                                    >
                                        <i className="fas fa-video text-xs"></i>
                                        <span>{preGeneratedVideoUrl ? `Baixar Vídeo Deste Formato (${format})` : `Baixar Preview Deste Formato (${format})`}</span>
                                    </button>
                                </>
                            ) : (
                                <div className="space-y-2.5">
                                    {/* Botão Principal: Baixar Todas as Resoluções em 1 Clique sem ZIP */}
                                    <button
                                        type="button"
                                        onClick={handleDownloadAllVideos}
                                        disabled={isExporting || isDownloadingAllVideos || availableVideosCount === 0}
                                        className={`w-full py-3.5 px-6 rounded-2xl font-black text-sm flex items-center justify-center gap-2.5 transition-all shadow-xl ${
                                            availableVideosCount === 0
                                                ? 'bg-slate-900/80 border border-slate-800 text-slate-500 cursor-not-allowed opacity-50 shadow-none'
                                                : 'bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 hover:from-purple-500 hover:via-pink-500 hover:to-rose-500 text-white shadow-purple-600/30 cursor-pointer disabled:opacity-50'
                                        }`}
                                        title={
                                            availableVideosCount === 0
                                                ? 'Nenhuma resolução foi finalizada ainda. Aguarde a conclusão da renderização.'
                                                : availableVideosCount < 4
                                                    ? `Baixar as ${availableVideosCount} resoluções que já finalizaram a renderização.`
                                                    : 'Baixar todas as 4 resoluções finalizadas.'
                                        }
                                    >
                                        <i className={`fas ${isDownloadingAllVideos ? 'fa-spinner fa-spin' : availableVideosCount === 0 ? 'fa-clock' : 'fa-download'} text-base`}></i>
                                        <span>
                                            {isDownloadingAllVideos
                                                ? downloadAllVideoStatus
                                                : availableVideosCount === 0
                                                    ? 'Vídeos em Processamento...'
                                                    : availableVideosCount === 4
                                                        ? 'Baixar Todos os Vídeos (4 Resoluções)'
                                                        : `Baixar Vídeos Prontos (${availableVideosCount} de 4)`}
                                        </span>
                                    </button>

                                    {/* Botão Secundário: Baixar Formato Atual */}
                                    <button
                                        type="button"
                                        onClick={handleDownloadCurrentPreview}
                                        disabled={isExporting || isDownloadingAllVideos || !isCurrentFormatReady}
                                        className={`w-full py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                                            !isCurrentFormatReady
                                                ? 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed opacity-50'
                                                : 'bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 text-slate-300 hover:text-white cursor-pointer disabled:opacity-50'
                                        }`}
                                        title={
                                            !isCurrentFormatReady
                                                ? `A versão oficial deste formato (${format}, ${clipDuration}s) está sendo renderizada pela equipe de curadoria e estará disponível em instantes.`
                                                : `Baixar versão oficial do vídeo (${format} • ${clipDuration}s)`
                                        }
                                    >
                                        <i className={`fas ${!isCurrentFormatReady ? 'fa-hourglass-half text-amber-500/80 animate-pulse' : 'fa-film text-purple-400'} text-xs`}></i>
                                        <span>
                                            {!isCurrentFormatReady
                                                ? `Formato em Processamento (${format} • ${clipDuration}s)`
                                                : `Baixar Apenas Formato Atual (${format} • ${clipDuration}s)`}
                                        </span>
                                    </button>
                                </div>
                            )}
                        </div>

                    </div>

                </div>

                {/* Modal de Monitoramento da Fila de Vídeos Remotion */}
                <VideoQueueMonitoringModal
                    isOpen={showQueueModal}
                    isAdmin={isAdmin}
                    onClose={() => setShowQueueModal(false)}
                    onQueueUpdated={() => {
                        router.reload({
                            only: ['musicas', 'activeQueueCount', 'mediaStats'],
                            preserveScroll: true,
                            preserveState: true,
                        });
                    }}
                />

                {/* Modal de Rascunho e Conversão de Templates de Vídeo */}
                {isAdmin && (
                    <TemplateDraftModal
                        isOpen={showDraftModal}
                        onClose={() => setShowDraftModal(false)}
                        type="video"
                        activeFormat={format}
                        formatStates={videoFormatStates}
                        currentPositions={customPositions}
                        currentTitlePosition={titlePosition}
                        currentTitleScale={titleScale}
                        currentComposersScale={composersScale}
                        currentSecondaryScaleRatio={secondaryScaleRatio}
                        currentLogoAlign={logoAlign}
                        videoFields={{
                            showProgressBar,
                            progressBarOrientation,
                            progressDirection,
                            showEqualizer,
                            showLyrics,
                            lyricsMode,
                        }}
                        boundingBoxes={boundingBoxesRef.current}
                        totalComposers={composersList.length}
                        imageSourceForVideo={music?.topmidia_settings?.format_states || {}}
                        onSwitchFormat={handleFormatChange}
                        onTemplateCreated={(newTmpl) => handleSelectTemplate(newTmpl.id)}
                    />
                )}

            </div>
        </div>
    );

    return typeof document !== 'undefined'
        ? createPortal(modalContent, document.body)
        : null;
}

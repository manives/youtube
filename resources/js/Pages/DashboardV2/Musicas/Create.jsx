import React, { useState, useRef, useEffect, useCallback, useLayoutEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Head, useForm, usePage, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';
import axios from 'axios';
import AudioValidator from '@/Utils/AudioValidator';
import InvitePartnerModal, { getUnregisteredComposers } from '@/components/DashboardV2/Modals/InvitePartnerModal';
import MusicChangeHistoryModal from '@/components/DashboardV2/Modals/MusicChangeHistoryModal';
import ShareProposalModal from '@/components/DashboardV2/Modals/ShareProposalModal';
import ShareProposalReviewModal from '@/components/DashboardV2/Modals/ShareProposalReviewModal';
import ValidateLyricsNoticeModal from '@/components/DashboardV2/Modals/ValidateLyricsNoticeModal';
import PromptPresetMenu from '@/components/Common/PromptPresetMenu';
import { FOTO_REALISTA_8K_PROMPT } from '@/constants/promptPresets';
const normalizeLyricsByUppercase = (rawText, title = '', composers = null) => {
    if (!rawText || typeof rawText !== 'string') return '';

    const lines = rawText.split(/\r?\n/).map(l => l.trim());

    const isComposerLine = (l) => {
        if (!l) return false;
        if (/^(?:compositores?|autores?|letra(?:\s+e\s+m[uú]sica)?|m[uú]sica|composi[cç][aã]o|int[eé]rprete|cantor(?:a)?|banda|artista|writers?|written\s+by|composers?|lyrics(?:\s+by)?|music(?:\s+by)?|by)\s*:/i.test(l)) {
            return true;
        }
        if (Array.isArray(composers) && composers.length > 0) {
            const lower = l.toLowerCase();
            const matchesAll = composers.every(c => {
                const name = (typeof c === 'string' ? c : c?.name || '').toLowerCase().trim();
                return name && lower.includes(name);
            });
            if (matchesAll) return true;
        }
        return false;
    };

    const isTitleLine = (l, isFirstContentLine = false, nextIsSection = false) => {
        if (!l) return false;
        if (/^(?:t[ií]tulo|title)\s*:/i.test(l)) return true;
        const cleanL = l.replace(/^["'«“]|["'»”]$/g, '').trim();
        if (title && typeof title === 'string') {
            const cleanTitle = title.trim().toLowerCase();
            if (cleanTitle && cleanL.toLowerCase() === cleanTitle) return true;
        }
        // Heurística de título isolado no topo antes de uma seção
        if (isFirstContentLine && nextIsSection) {
            if (cleanL.length < 60 && !/[.,;!?]$/.test(cleanL)) {
                return true;
            }
        }
        return false;
    };

    const isSectionHeader = (l) => {
        const clean = l.trim();
        if (!clean) return false;
        if (/^\[[^\]]+\]$/.test(clean) || /^\([^\)]+\)$/.test(clean)) {
            const words = clean.replace(/[\[\]\(\)]/g, '').trim().split(/\s+/).length;
            if (words <= 6) return true;
        }
        return /^(?:parte\s+[a-z0-9ivx]+|part\s+[a-z0-9ivx]+|verso\s+[a-z0-9ivx]*|verse\s+[a-z0-9ivx]*|estrofe\s+[a-z0-9ivx]*|stanza\s+[a-z0-9ivx]*|pr[eé][- ]?refr[aã]o.*|pre[- ]?chorus.*|refr[aã]o.*|chorus.*|hook.*|ponte.*|bridge.*|intro(?:du[cç][aã]o)?.*|introduction.*|solo.*|interl[uú]dio.*|interlude.*|break(?:down)?.*|drop.*|final.*|outro.*|coda.*|fim.*|ending.*|passagem.*|instrumental.*|repete(?:\s+o)?\s+refr[aã]o.*|repeat(?:\s+the)?\s+chorus.*|2x|bis)$/i.test(clean);
    };

    const isChorusHeader = (l) => {
        const clean = l.trim();
        if (!clean) return false;
        return /^(?:\[|\(|\s)*(?:refr[aã]o|chorus|hook)(?:\s*\d*|\s*final|\s*\(?2x\)?|\s*\(?bis\)?)*(?:\]|\)|\s|:)*$/i.test(clean);
    };

    const breakLineByUppercase = (l) => {
        // Remove marcações de repetição no final da linha (ex: (2x), (bis))
        const cleaned = l.replace(/\s*\((?:2x|bis|x2)\)\s*$/i, '');
        return cleaned
            .replace(/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇÀ])/g, '\n$1')
            .split('\n')
            .map(s => s.trim())
            .filter(s => s.length > 0);
    };

    // Identifica cabeçalhos no topo (compositores, título)
    let startIndex = 0;
    for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        if (!l) {
            startIndex = i + 1;
            continue;
        }
        if (isComposerLine(l)) {
            startIndex = i + 1;
            continue;
        }
        // Verifica se a próxima linha não vazia é uma seção musical
        let nextNonEmpty = '';
        for (let j = i + 1; j < lines.length; j++) {
            if (lines[j]) { nextNonEmpty = lines[j]; break; }
        }
        const nextIsSec = isSectionHeader(nextNonEmpty);
        if (isTitleLine(l, true, nextIsSec)) {
            startIndex = i + 1;
            continue;
        }
        break;
    }

    const contentLines = lines.slice(startIndex);
    const sections = [];
    let currentSection = { isChorus: false, lines: [] };

    for (let i = 0; i < contentLines.length; i++) {
        const l = contentLines[i];
        if (!l) continue;

        if (isComposerLine(l) || isTitleLine(l)) continue;
        if (/^(?:tom|key|bpm|afina[cç][aã]o|tuning|capo(?:traste)?|ritmo|compasso)\s*:/i.test(l)) continue;

        if (isSectionHeader(l)) {
            if (currentSection.lines.length > 0) {
                sections.push(currentSection);
            }
            const isChorus = isChorusHeader(l);
            currentSection = { isChorus, lines: [] };
            continue;
        }

        const broken = breakLineByUppercase(l);
        currentSection.lines.push(...broken);
    }

    if (currentSection.lines.length > 0) {
        sections.push(currentSection);
    }

    const finalLines = [];
    for (const sec of sections) {
        if (sec.isChorus) {
            const chorusLines = sec.lines;
            const len = chorusLines.length;
            let alreadyDuplicated = false;
            if (len >= 2 && len % 2 === 0) {
                const half = len / 2;
                const firstHalf = chorusLines.slice(0, half).join('\n').toLowerCase();
                const secondHalf = chorusLines.slice(half).join('\n').toLowerCase();
                if (firstHalf === secondHalf) {
                    alreadyDuplicated = true;
                }
            }
            if (!alreadyDuplicated) {
                finalLines.push(...chorusLines);
                finalLines.push(...chorusLines);
            } else {
                finalLines.push(...chorusLines);
            }
        } else {
            finalLines.push(...sec.lines);
        }
    }

    return finalLines.join('\n');
};

const getLevenshteinSimilarity = (str1, str2) => {
    if (!str1 || !str2) return 0;
    
    const norm = (str) => {
        return str
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "") // remove acentos
            .replace(/[.,!?;:()[\]{}\'"\-_\/\\|]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    };
    
    const s1 = norm(str1);
    const s2 = norm(str2);
    
    if (s1 === s2) return 100;
    if (!s1 || !s2) return 0;
    
    const l1 = s1.length;
    const l2 = s2.length;
    
    let prevRow = Array(l1 + 1).fill(0);
    let currRow = Array(l1 + 1).fill(0);
    
    for (let i = 0; i <= l1; i++) {
        prevRow[i] = i;
    }
    
    for (let j = 1; j <= l2; j++) {
        currRow[0] = j;
        for (let i = 1; i <= l1; i++) {
            const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
            currRow[i] = Math.min(
                prevRow[i] + 1,      // Deletion
                currRow[i - 1] + 1,  // Insertion
                prevRow[i - 1] + cost // Substitution
            );
        }
        for (let i = 0; i <= l1; i++) {
            prevRow[i] = currRow[i];
        }
    }
    
    const distance = prevRow[l1];
    const maxLength = Math.max(l1, l2);
    return ((maxLength - distance) / maxLength) * 100;
};
const checkPreGuiaContainment = (preGuiaText, guiaProduzidaText) => {
    if (!preGuiaText) return { passed: true, ratio: 1.0 };
    if (!guiaProduzidaText) return { passed: false, ratio: 0.0 };

    const norm = (str) => {
        return str
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "") // remove acentos
            .replace(/[.,!?;:()[\]{}\'"\-_\/\\|]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    };

    const sPre = norm(preGuiaText);
    const sGuia = norm(guiaProduzidaText);

    // Se a guia produzida contém a pré-guia inteira diretamente, sucesso total
    if (sGuia.includes(sPre)) {
        return { passed: true, ratio: 1.0 };
    }

    // Dividimos a pré-guia em linhas/versos significantes
    const lines = preGuiaText
        .split('\n')
        .map(line => norm(line))
        .filter(line => line.length > 8); // Desconsidera trechos muito curtos

    if (lines.length === 0) {
        // Se não houver linhas significantes, usa a similaridade Levenshtein global
        const sim = getLevenshteinSimilarity(preGuiaText, guiaProduzidaText) / 100;
        return { passed: sim >= 0.40, ratio: sim };
    }

    let matchedChunks = 0;
    for (const line of lines) {
        // 1. Match exato na guia produzida
        if (sGuia.includes(line)) {
            matchedChunks++;
            continue;
        }

        // 2. Fuzzy match do trecho usando janela de palavras
        const lineWords = line.split(' ');
        const lineWordsCount = lineWords.length;
        if (lineWordsCount <= 2) {
            continue;
        }

        const guiaWords = sGuia.split(' ');
        let maxChunkSimilarity = 0;
        const windowSize = lineWordsCount;
        for (let i = 0; i <= guiaWords.length - windowSize; i++) {
            const windowStr = guiaWords.slice(i, i + windowSize).join(' ');
            const sim = getLevenshteinSimilarity(line, windowStr);
            if (sim > maxChunkSimilarity) {
                maxChunkSimilarity = sim;
            }
            if (maxChunkSimilarity >= 80) break;
        }

        if (maxChunkSimilarity >= 70) { // 70% de similaridade do trecho
            matchedChunks++;
        }
    }

    const ratio = matchedChunks / lines.length;
    // O objetivo foi cumprido se a pré-guia está contida na guia produzida.
    // Bloqueia quando for completamente diferente (ratio muito baixo, ex: < 0.60)
    return {
        passed: ratio >= 0.60,
        ratio: ratio
    };
};

const HoldStepButton = ({ onStep, onRelease, className, children, title, disabled = false }) => {
    const timerRef = useRef(null);
    const intervalRef = useRef(null);
    const countRef = useRef(0);
    const isInteractingRef = useRef(false);
    const pointerIdRef = useRef(null);
    const onStepRef = useRef(onStep);
    onStepRef.current = onStep;
    const onReleaseRef = useRef(onRelease);
    onReleaseRef.current = onRelease;
    const disabledRef = useRef(disabled);
    disabledRef.current = disabled;

    const stop = useCallback((e) => {
        if (timerRef.current) clearTimeout(timerRef.current);
        if (intervalRef.current) clearTimeout(intervalRef.current);
        timerRef.current = null;
        intervalRef.current = null;
        countRef.current = 0;

        if (e && e.currentTarget && pointerIdRef.current !== null) {
            try {
                e.currentTarget.releasePointerCapture(pointerIdRef.current);
            } catch (err) {}
            pointerIdRef.current = null;
        }

        if (isInteractingRef.current) {
            isInteractingRef.current = false;
            if (onReleaseRef.current && !disabledRef.current) {
                onReleaseRef.current();
            }
        }
    }, []);

    const start = useCallback((e) => {
        if (disabledRef.current) return;
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointerIdRef.current = e.pointerId;
        } catch (err) {}

        if (timerRef.current) clearTimeout(timerRef.current);
        if (intervalRef.current) clearTimeout(intervalRef.current);
        timerRef.current = null;
        intervalRef.current = null;

        isInteractingRef.current = true;

        // 1. Passo imediato no primeiro toque/clique (exatamente 0.01s)
        if (onStepRef.current && !disabledRef.current) onStepRef.current(0.01);
        countRef.current = 0;

        // 2. Aceleração contínua ao manter pressionado
        timerRef.current = setTimeout(() => {
            const run = () => {
                if (disabledRef.current) return;
                countRef.current += 1;
                const c = countRef.current;

                // Mantém incremento inicial de 0.01s e acelera gradualmente
                let step = 0.01;
                let nextDelay = 60;

                if (c >= 30) {
                    step = 0.10;
                    nextDelay = 25;
                } else if (c >= 15) {
                    step = 0.05;
                    nextDelay = 35;
                } else if (c >= 6) {
                    step = 0.02;
                    nextDelay = 45;
                }

                if (onStepRef.current && !disabledRef.current) onStepRef.current(step);

                if (intervalRef.current) clearTimeout(intervalRef.current);
                intervalRef.current = setTimeout(run, nextDelay);
            };

            run();
        }, 220);
    }, []);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            if (intervalRef.current) clearTimeout(intervalRef.current);
        };
    }, []);

    return (
        <button
            type="button"
            disabled={disabled}
            onPointerDown={start}
            onPointerUp={stop}
            onPointerCancel={stop}
            onContextMenu={(e) => e.preventDefault()}
            className={`${className || ''} ${disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''}`}
            title={title}
            style={{ touchAction: 'none', userSelect: 'none' }}
        >
            {children}
        </button>
    );
};

const AutoResizeTextarea = ({ value, onChange, placeholder, className, style, ...props }) => {
    const textareaRef = useRef(null);

    const adjustHeight = useCallback(() => {
        const node = textareaRef.current;
        if (node) {
            node.style.height = 'auto';
            node.style.height = `${Math.max(node.scrollHeight, 28)}px`;
        }
    }, []);

    useLayoutEffect(() => {
        adjustHeight();
    }, [value, adjustHeight]);

    useEffect(() => {
        adjustHeight();
        window.addEventListener('resize', adjustHeight);
        return () => window.removeEventListener('resize', adjustHeight);
    }, [adjustHeight]);

    return (
        <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => {
                onChange?.(e);
                adjustHeight();
            }}
            onInput={adjustHeight}
            placeholder={placeholder}
            className={className}
            style={{
                ...style,
                minHeight: '28px',
                resize: 'none',
                overflow: 'hidden'
            }}
            rows={1}
            {...props}
        />
    );
};

const showLyricsComparisonModal = (preLyrics, prodLyrics, similarity) => {
    Swal.fire({
        title: 'Divergência de Conteúdo',
        html: `
            <div class="text-left space-y-4">
                <div class="bg-rose-50 border border-rose-100 p-5 rounded-[24px] mb-4 text-center">
                    <span class="text-2xl font-black text-rose-600">${similarity.toFixed(1)}%</span>
                    <p class="text-xs font-bold text-rose-900 mt-1">Presença da Pré-guia Encontrada</p>
                    <p class="text-[10px] font-bold text-slate-500 mt-2">A pré-guia deve estar contida na guia produzida com pelo menos 60% dos seus trechos principais presentes.</p>
                </div>
                
                <p class="text-xs text-slate-500 font-bold mb-3">Compare abaixo os textos transcritos de ambos os áudios:</p>
                
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-1">
                    <div class="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                        <span class="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2"><i class="fas fa-microphone mr-1 text-slate-400"></i> 1. Letra da Pré-guia</span>
                        <div class="text-xs text-slate-700 whitespace-pre-line font-medium leading-relaxed">${preLyrics || 'Nenhuma transcrição disponível.'}</div>
                    </div>
                    <div class="bg-indigo-50/30 p-4 rounded-2xl border border-indigo-100/50">
                        <span class="text-[9px] font-black text-indigo-500 uppercase tracking-widest block mb-2"><i class="fas fa-music mr-1 text-indigo-500"></i> 3. Letra da Guia Produzida</span>
                        <div class="text-xs text-slate-700 whitespace-pre-line font-medium leading-relaxed">${prodLyrics || 'Nenhuma transcrição disponível.'}</div>
                    </div>
                </div>
                
                <div class="bg-slate-50/50 border border-dashed border-slate-200 p-4 rounded-2xl text-[10px] font-bold text-slate-500 leading-normal flex items-start gap-3 mt-4">
                    <i class="fas fa-info-circle text-indigo-500 text-xs mt-0.5"></i>
                    <span>Sua pré-guia não está refletindo a guia produzida. Revise ambos os áudios ou ajuste a letra transcrita correspondente.</span>
                </div>
            </div>
        `,
        width: '750px',
        confirmButtonText: 'Entendi, Vou Ajustar',
        confirmButtonColor: '#ef4444',
        customClass: {
            popup: 'rounded-[32px] border-0 shadow-2xl',
            title: 'text-2xl font-black text-slate-800',
            confirmButton: 'rounded-full px-8 py-3 font-black text-[11px] uppercase tracking-wider shadow-lg hover:scale-105 transition-all'
        }
    }).then(() => {
        // Redireciona para a seção de upload e rola até o topo
        // NOTA: como esta função está fora do componente React, usamos o evento customizado
        window.dispatchEvent(new CustomEvent('navigate-to-audio-section'));
    });
};


const ShareStepper = ({ value, onChange, disabled, id }) => {
    const [isFocused, setIsFocused] = useState(false);
    const [tempValue, setTempValue] = useState(parseFloat(value || 0).toFixed(2));
    const timerRef = useRef(null);
    const intervalRef = useRef(null);

    useEffect(() => {
        if (!isFocused) {
            setTempValue(parseFloat(value || 0).toFixed(2));
        }
    }, [value, isFocused]);

    // Limpar timers ao desmontar
    useEffect(() => {
        return () => stopRepeating();
    }, []);

    const handleIncrement = useCallback(() => {
        const newVal = Math.min(100, parseFloat(value || 0) + 1);
        const formatted = newVal.toFixed(2);
        setTempValue(formatted);
        onChange(formatted);
    }, [onChange, value]);

    const handleDecrement = useCallback(() => {
        const newVal = Math.max(0, parseFloat(value || 0) - 1);
        const formatted = newVal.toFixed(2);
        setTempValue(formatted);
        onChange(formatted);
    }, [onChange, value]);

    const handleIncrementRef = useRef(handleIncrement);
    const handleDecrementRef = useRef(handleDecrement);

    useEffect(() => {
        handleIncrementRef.current = handleIncrement;
    }, [handleIncrement]);

    useEffect(() => {
        handleDecrementRef.current = handleDecrement;
    }, [handleDecrement]);

    const startRepeating = (actionRef) => {
        if (disabled) return;
        actionRef.current(); // Primeiro clique
        timerRef.current = setTimeout(() => {
            intervalRef.current = setInterval(() => {
                actionRef.current();
            }, 80);
        }, 500);
    };

    const stopRepeating = () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        if (intervalRef.current) clearInterval(intervalRef.current);
    };

    const handleInputChange = (e) => {
        let val = e.target.value.replace(/[^0-9]/g, '');
        if (val.length > 4) val = val.slice(-4);
        
        while(val.length < 3) val = '0' + val;

        const integerPart = val.slice(0, val.length - 2);
        const decimalPart = val.slice(val.length - 2);
        const formatted = `${integerPart}.${decimalPart}`;
        
        const numeric = parseFloat(formatted);
        if (!isNaN(numeric) && numeric <= 100) {
            setTempValue(formatted);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            handleIncrement();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            handleDecrement();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            e.target.blur();
        }
    };

    const handleBlur = () => {
        setIsFocused(false);
        onChange(parseFloat(tempValue).toFixed(2));
    };

    if (disabled) {
        return (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 w-32 flex items-center justify-center opacity-60">
                <span className="text-slate-400 font-black text-sm">{parseFloat(value || 0).toFixed(2)}%</span>
            </div>
        );
    }

    if (!isFocused) {
        return (
            <div 
                id={id}
                onClick={() => setIsFocused(true)}
                className="cursor-pointer bg-white border border-indigo-200 rounded-3xl px-6 py-4 w-40 flex items-center justify-between group hover:border-indigo-500 hover:shadow-lg hover:shadow-indigo-50 transition-all duration-300 active:scale-95"
            >
                <span className="text-indigo-600 font-black text-lg">{parseFloat(value || 0).toFixed(2)}%</span>
                <i className="fas fa-pencil-alt text-indigo-300 group-hover:text-indigo-500 text-xs transition-colors"></i>
            </div>
        )
    }

    return (
        <div className="flex items-center gap-3 bg-white border border-indigo-200 rounded-[28px] p-2 shadow-sm focus-within:ring-4 focus-within:ring-indigo-50 transition-all">
            <button 
                type="button" 
                className="w-10 h-10 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center hover:bg-rose-100 active:scale-90 transition-all cursor-pointer"
                onMouseDown={(e) => { e.preventDefault(); startRepeating(handleDecrementRef); }}
                onMouseUp={stopRepeating}
                onMouseLeave={stopRepeating}
                onTouchStart={(e) => { e.preventDefault(); startRepeating(handleDecrementRef); }}
                onTouchEnd={stopRepeating}
            >
                <i className="fas fa-minus text-xs"></i>
            </button>
            <div className="relative group/input flex-1 min-w-[80px]">
                <input 
                    type="text"
                    autoFocus
                    className="w-full bg-transparent border-none p-0 text-center font-black text-slate-800 text-lg focus:outline-none"
                    value={isFocused ? tempValue : parseFloat(value || 0).toFixed(2)}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setIsFocused(true)}
                    onBlur={handleBlur}
                />
                <span className="absolute right-0 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-300 pointer-events-none">%</span>
            </div>
            <button 
                type="button" 
                className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center hover:bg-indigo-100 active:scale-90 transition-all cursor-pointer"
                onMouseDown={(e) => { e.preventDefault(); startRepeating(handleIncrementRef); }}
                onMouseUp={stopRepeating}
                onMouseLeave={stopRepeating}
                onTouchStart={(e) => { e.preventDefault(); startRepeating(handleIncrementRef); }}
                onTouchEnd={stopRepeating}
            >
                <i className="fas fa-plus text-xs"></i>
            </button>
        </div>
    );
};
// ─────────────────────────────────────────────────────────────────────────────
// Algoritmo de Autocorrelação & Detecção de Pitch (Frequência Fundamental)
// ─────────────────────────────────────────────────────────────────────────────
function autoCorrelate(buf, sampleRate) {
    let SIZE = buf.length;
    let rms = 0;
    for (let i = 0; i < SIZE; i++) {
        let val = buf[i];
        rms += val * val;
    }
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.012) return -1; // Silêncio ou ruído irrelevante

    let r1 = 0, r2 = SIZE - 1, thres = 0.2;
    for (let i = 0; i < SIZE / 2; i++) {
        if (Math.abs(buf[i]) < thres) { r1 = i; break; }
    }
    for (let i = 1; i < SIZE / 2; i++) {
        if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; }
    }

    buf = buf.slice(r1, r2);
    SIZE = buf.length;
    if (SIZE <= 0) return -1;

    let c = new Array(SIZE).fill(0);
    for (let i = 0; i < SIZE; i++) {
        for (let j = 0; j < SIZE - i; j++) {
            c[i] = c[i] + buf[j] * buf[j + i];
        }
    }

    let d = 0;
    while (c[d] > c[d + 1] && d < SIZE - 1) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < SIZE; i++) {
        if (c[i] > maxval) {
            maxval = c[i];
            maxpos = i;
        }
    }
    let T0 = maxpos;
    if (T0 <= 0) return -1;
    return sampleRate / T0;
}

const KARAOKE_NOTE_STRINGS = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];
function noteFromPitch(frequency) {
    if (!frequency || frequency <= 0) return '';
    const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2));
    const midi = Math.round(noteNum) + 69;
    if (midi < 0 || midi > 127) return '';
    const noteName = KARAOKE_NOTE_STRINGS[midi % 12];
    const octave = Math.floor(midi / 12) - 1;
    return `${noteName}${octave}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// GlobalKaraokeBall — Única bolinha viva para toda a letra da música.
// Salta arqueada de palavra em palavra como um obstáculo, e da última palavra
// da linha atual pula suavemente para a primeira palavra da linha de baixo.
// Fica estática e visível quando pousada sobre a palavra atual (inclusive na pausa).
// ─────────────────────────────────────────────────────────────────────────────
// GlobalKaraokeBall — Bolinha saltitante do Karaokê em salto arqueado
// Posiciona-se com ANTECIPAÇÃO de +1 palavra em relação à posição real do áudio
// para que o cantor consiga se preparar visualmente com antecedência.
// ─────────────────────────────────────────────────────────────────────────────
const GlobalKaraokeBall = ({ linesData, transcriptionData, currentPlaybackTime, isAnyAudioPlaying, innerContainerRef }) => {
    const dataList = linesData || transcriptionData || [];
    const [ballState, setBallState] = useState(null);
    const prevPosRef = useRef({ sIdx: -1, wIdx: -1 });
    const hasPlaybackStarted = (currentPlaybackTime > 0) || isAnyAudioPlaying;

    useEffect(() => {
        if (!hasPlaybackStarted || !dataList || dataList.length === 0 || !innerContainerRef.current) {
            setBallState(null);
            prevPosRef.current = { sIdx: -1, wIdx: -1 };
            return;
        }

        let activeSIdx = -1;
        let activeWIdx = -1;

        for (let s = 0; s < dataList.length; s++) {
            const item = dataList[s];
            if (item.isEmpty) continue;

            if (item.words && item.words.length > 0) {
                const wIndex = item.words.findIndex((w, idx) => {
                    const start = Number(w.start || 0);
                    const end = Number(w.end || 0);
                    const nextW = item.words[idx + 1];
                    const wEnd = nextW ? Number(nextW.start || end) : end;
                    return currentPlaybackTime >= (start - 0.05) && currentPlaybackTime < (wEnd + 0.05);
                });

                if (wIndex !== -1) {
                    activeSIdx = s;
                    activeWIdx = wIndex;
                    break;
                }
            } else {
                const nextSegment = dataList.slice(s + 1).find(l => !l.isEmpty);
                const segEnd = nextSegment ? Number(nextSegment.startTime || item.endTime) : Number(item.endTime || 0);
                if (currentPlaybackTime >= (item.startTime - 0.05) && currentPlaybackTime < (segEnd + 0.05)) {
                    activeSIdx = s;
                    activeWIdx = 0;
                    break;
                }
            }
        }

        if (activeSIdx === -1) {
            const validItems = dataList.filter(l => !l.isEmpty);
            if (validItems.length > 0) {
                const firstItem = validItems[0];
                const lastItem = validItems[validItems.length - 1];
                if (currentPlaybackTime < (firstItem.startTime || 0)) {
                    activeSIdx = dataList.indexOf(firstItem);
                    activeWIdx = 0;
                } else if (currentPlaybackTime >= (lastItem.endTime || 0)) {
                    activeSIdx = dataList.indexOf(lastItem);
                    activeWIdx = (lastItem.words?.length || 1) - 1;
                }
            }
        }

        // Antecipar SEMPRE 1 posição à frente da posição real para preparação prévia do cantor
        let targetSIdx = activeSIdx;
        let targetWIdx = activeWIdx;

        if (activeSIdx !== -1 && activeWIdx !== -1) {
            const currentItem = dataList[activeSIdx];
            const wordsCount = currentItem?.words?.length || 1;

            if (activeWIdx < wordsCount - 1) {
                targetWIdx = activeWIdx + 1;
            } else {
                // Se está na última palavra do verso, antecipa para a primeira palavra do próximo verso
                const nextItemIdx = dataList.findIndex((item, idx) => idx > activeSIdx && !item.isEmpty && item.words && item.words.length > 0);
                if (nextItemIdx !== -1) {
                    targetSIdx = nextItemIdx;
                    targetWIdx = 0;
                } else {
                    targetSIdx = activeSIdx;
                    targetWIdx = activeWIdx;
                }
            }
        }

        if (targetSIdx !== -1 && targetWIdx !== -1) {
            const wordEl = document.getElementById(`karaoke-word-${targetSIdx}-${targetWIdx}`);
            const innerEl = innerContainerRef.current;

            if (wordEl && innerEl) {
                const iRect = innerEl.getBoundingClientRect();
                const wRect = wordEl.getBoundingClientRect();

                const targetX = (wRect.left - iRect.left) + (wRect.width / 2);
                const targetY = (wRect.top - iRect.top) - 16;

                const isLineJump = prevPosRef.current.sIdx !== -1 && prevPosRef.current.sIdx !== targetSIdx;
                const isWordJump = prevPosRef.current.wIdx !== -1 && prevPosRef.current.wIdx !== targetWIdx;
                const isJump = isLineJump || isWordJump;

                prevPosRef.current = { sIdx: targetSIdx, wIdx: targetWIdx };

                setBallState({
                    x: targetX,
                    y: targetY,
                    key: `${targetSIdx}-${targetWIdx}`,
                    isJump,
                    isLineJump
                });
            }
        }
    }, [currentPlaybackTime, isAnyAudioPlaying, dataList, innerContainerRef, hasPlaybackStarted]);

    if (!hasPlaybackStarted || !ballState) return null;

    return (
        <div
            className="pointer-events-none absolute z-30 transform -translate-x-1/2 -translate-y-1/2"
            style={{
                left: `${ballState.x}px`,
                top: `${ballState.y}px`,
                transition: ballState.isLineJump
                    ? 'left 0.35s cubic-bezier(0.25, 1, 0.5, 1), top 0.38s cubic-bezier(0.25, 1, 0.5, 1)'
                    : 'left 0.24s cubic-bezier(0.25, 1, 0.5, 1), top 0.22s ease-out'
            }}
        >
            <div
                key={ballState.key}
                className="w-4 h-4 rounded-full bg-gradient-to-tr from-amber-400 via-orange-500 to-amber-500 shadow-lg shadow-orange-500/60 flex items-center justify-center animate-karaoke-obstacle-jump ring-2 ring-white/80"
            >
                <div className="w-1.5 h-1.5 bg-white rounded-full -mt-0.5 -ml-0.5"></div>
            </div>
        </div>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// getSegmentLyricsText — Retorna a letra real de um segmento extraída
// prioritariamente das palavras/células ativas (segment.words), garantindo
// sincronia com o que o usuário realmente vê e edita na tela.
// ─────────────────────────────────────────────────────────────────────────────
const getSegmentLyricsText = (segment) => {
    if (!segment) return '';
    if (segment.words && Array.isArray(segment.words) && segment.words.length > 0) {
        const wordsJoined = segment.words
            .map(w => (typeof w?.text === 'string' ? w.text : ''))
            .map(t => t.trim())
            .filter(Boolean)
            .join(' ')
            .trim();
        return wordsJoined;
    }
    return (segment.text || '').trim();
};

const normalizeLyricsText = (str) => {
    return (str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'’]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
};

const calculateLyricsSimilarity = (textA, textB) => {
    const s1 = normalizeLyricsText(textA);
    const s2 = normalizeLyricsText(textB);
    if (!s1 && !s2) return 1.0;
    if (!s1 || !s2) return 0.0;
    if (s1 === s2) return 1.0;

    // Distância de Levenshtein para granularidade fina de caracteres
    const track = Array(s2.length + 1).fill(null).map(() =>
        Array(s1.length + 1).fill(null));
    for (let i = 0; i <= s1.length; i += 1) track[0][i] = i;
    for (let j = 0; j <= s2.length; j += 1) track[j][0] = j;

    for (let j = 1; j <= s2.length; j += 1) {
        for (let i = 1; i <= s1.length; i += 1) {
            const indicator = s1[i - 1] === s2[j - 1] ? 0 : 1;
            track[j][i] = Math.min(
                track[j][i - 1] + 1,
                track[j - 1][i] + 1,
                track[j - 1][i - 1] + indicator,
            );
        }
    }
    const distance = track[s2.length][s1.length];
    const maxLen = Math.max(s1.length, s2.length);
    const charSim = maxLen > 0 ? (1 - distance / maxLen) : 1;

    // Comparação por tokens de palavras
    const words1 = s1.split(/\s+/).filter(Boolean);
    const words2 = s2.split(/\s+/).filter(Boolean);
    let matchedWords = 0;
    const w2Copy = [...words2];
    for (const w of words1) {
        const idx = w2Copy.indexOf(w);
        if (idx !== -1) {
            matchedWords++;
            w2Copy.splice(idx, 1);
        }
    }
    const wordSim = Math.max(words1.length, words2.length) > 0 
        ? matchedWords / Math.max(words1.length, words2.length) 
        : 1;

    return Math.max(charSim, wordSim);
};

// ─────────────────────────────────────────────────────────────────────────────
// redistributeWordsToFitSegment — Distribui uniformemente as durações das palavras
// para cobrir 100% da duração da frase de forma equilibrada, respeitando
// rigorosamente as palavras marcadas como congeladas (locked: true).
// ─────────────────────────────────────────────────────────────────────────────
const redistributeWordsToFitSegment = (wordsList, startTime, endTime) => {
    if (!wordsList || wordsList.length === 0) return [];
    
    // Se TODAS as palavras estiverem congeladas, preserva 100% da lista sem qualquer alteração
    if (wordsList.every(w => w.locked)) {
        return wordsList;
    }

    const Tmin = Number(startTime || 0);
    const Tmax = Number(endTime || (Tmin + 1));
    const totalDur = Math.max(0.05, Number((Tmax - Tmin).toFixed(2)));
    const N = wordsList.length;

    if (N === 1) {
        return [{
            ...wordsList[0],
            start: Tmin,
            end: Tmax
        }];
    }

    const lockedWords = wordsList.filter(w => w.locked);
    const unlockedWords = wordsList.filter(w => !w.locked);

    // Se nenhuma palavra estiver congelada, distribui uniformemente
    if (lockedWords.length === 0) {
        const step = totalDur / N;
        let currentCursor = Tmin;
        const adjusted = wordsList.map((w, idx) => {
            const wStart = Number(currentCursor.toFixed(2));
            if (idx === N - 1) {
                return {
                    ...w,
                    start: wStart,
                    end: Tmax
                };
            }
            const wEnd = Number((Tmin + (idx + 1) * step).toFixed(2));
            currentCursor = wEnd;
            return {
                ...w,
                start: wStart,
                end: wEnd
            };
        });

        if (adjusted.length > 1) {
            adjusted[adjusted.length - 1].start = adjusted[adjusted.length - 2].end;
            adjusted[adjusted.length - 1].end = Tmax;
        }
        return adjusted;
    }

    // Se houver palavras congeladas, calcula a duração das congeladas e divide o restante pelas descongeladas
    const lockedTotalDur = lockedWords.reduce((acc, w) => acc + Math.max(0.05, Number(((w.end || 0) - (w.start || 0)).toFixed(2))), 0);
    const remainingDur = Math.max(unlockedWords.length * 0.05, totalDur - lockedTotalDur);
    const unlockedStep = unlockedWords.length > 0 ? (remainingDur / unlockedWords.length) : 0;

    let currentCursor = Tmin;
    const adjusted = wordsList.map((w, idx) => {
        const wStart = Number(currentCursor.toFixed(2));
        if (idx === N - 1) {
            return {
                ...w,
                start: wStart,
                end: Tmax
            };
        }
        const wDur = w.locked 
            ? Math.max(0.05, Number(((w.end || 0) - (w.start || 0)).toFixed(2))) 
            : unlockedStep;

        const wEnd = Number((wStart + wDur).toFixed(2));
        currentCursor = wEnd;
        return {
            ...w,
            start: wStart,
            end: wEnd
        };
    });

    if (adjusted.length > 1) {
        adjusted[adjusted.length - 1].start = adjusted[adjusted.length - 2].end;
        adjusted[adjusted.length - 1].end = Tmax;
    }

    return adjusted;
};

// ─────────────────────────────────────────────────────────────────────────────
// rebalanceWordsProportionally — Ajusta proporcionalmente as durações das palavras
// restantes ao remover uma palavra, preservando integralmente o perfil de durações
// e proporções customizadas previamente configuradas pelo usuário, respeitando
// palavras congeladas (locked: true) e cobrindo 100% do trecho de forma contígua.
// ─────────────────────────────────────────────────────────────────────────────
const rebalanceWordsProportionally = (wordsList, startTime, endTime) => {
    if (!wordsList || wordsList.length === 0) return [];

    const Tmin = Number(Number(startTime || 0).toFixed(2));
    const Tmax = Number(Number(endTime || (Tmin + 1)).toFixed(2));
    const totalDur = Math.max(0.05, Number((Tmax - Tmin).toFixed(2)));
    const N = wordsList.length;

    if (N === 1) {
        return [{
            ...wordsList[0],
            start: Tmin,
            end: Tmax,
            confidence: wordsList[0]?.confidence ?? 1.0,
            userAdjusted: true
        }];
    }

    // Calcula a duração anterior individual de cada palavra
    const wordDurations = wordsList.map(w => {
        const rawDur = Number(((w.end ?? 0) - (w.start ?? 0)).toFixed(2));
        return Math.max(0.05, (isNaN(rawDur) || rawDur <= 0) ? (totalDur / N) : rawDur);
    });

    const lockedWords = wordsList.filter(w => w.locked);
    const unlockedWords = wordsList.filter(w => !w.locked);

    let targetDurations = [];

    // Se houver palavras congeladas e palavras desbloqueadas
    if (lockedWords.length > 0 && unlockedWords.length > 0) {
        const lockedTotalDur = wordsList.reduce((acc, w, idx) => {
            return w.locked ? acc + wordDurations[idx] : acc;
        }, 0);

        const availableForUnlocked = totalDur - lockedTotalDur;

        // Se o espaço disponível for suficiente para as desbloqueadas
        if (availableForUnlocked >= unlockedWords.length * 0.05) {
            const unlockedTotalDur = wordsList.reduce((acc, w, idx) => {
                return !w.locked ? acc + wordDurations[idx] : acc;
            }, 0);

            const ratio = unlockedTotalDur > 0 ? (availableForUnlocked / unlockedTotalDur) : 1;

            targetDurations = wordsList.map((w, idx) => {
                if (w.locked) return wordDurations[idx];
                return Math.max(0.05, Number((wordDurations[idx] * ratio).toFixed(3)));
            });
        } else {
            // Se as congeladas ocuparem quase tudo, ajusta todas proporcionalmente
            const sumAll = wordDurations.reduce((acc, d) => acc + d, 0);
            const ratio = sumAll > 0 ? (totalDur / sumAll) : 1;
            targetDurations = wordDurations.map(d => Math.max(0.05, Number((d * ratio).toFixed(3))));
        }
    } else {
        // Nenhuma palavra congelada (ou todas congeladas) -> ajuste puramente proporcional
        const sumAll = wordDurations.reduce((acc, d) => acc + d, 0);
        const ratio = sumAll > 0 ? (totalDur / sumAll) : 1;
        targetDurations = wordDurations.map(d => Math.max(0.05, Number((d * ratio).toFixed(3))));
    }

    // Monta os blocos sequenciais contíguos de Tmin até Tmax
    let cursor = Tmin;
    const adjusted = wordsList.map((w, idx) => {
        const isLast = idx === N - 1;
        const wStart = Number(cursor.toFixed(2));
        if (isLast) {
            return {
                ...w,
                start: wStart,
                end: Tmax,
                confidence: w.confidence ?? 1.0,
                userAdjusted: true
            };
        }
        const dur = targetDurations[idx];
        const remainingCount = N - 1 - idx;
        const maxEnd = Number((Tmax - remainingCount * 0.05).toFixed(2));
        const wEnd = Number(Math.min(maxEnd, Math.max(wStart + 0.05, wStart + dur)).toFixed(2));
        cursor = wEnd;
        return {
            ...w,
            start: wStart,
            end: wEnd,
            confidence: w.confidence ?? 1.0,
            userAdjusted: true
        };
    });

    if (adjusted.length > 1) {
        adjusted[adjusted.length - 1].start = adjusted[adjusted.length - 2].end;
        adjusted[adjusted.length - 1].end = Tmax;
        if (adjusted[adjusted.length - 1].start >= Tmax) {
            adjusted[adjusted.length - 1].start = Number((Tmax - 0.05).toFixed(2));
            adjusted[adjusted.length - 2].end = adjusted[adjusted.length - 1].start;
        }
    }

    return adjusted;
};

// ─────────────────────────────────────────────────────────────────────────────
// estimateWordPhoneticWeight — Estima peso fonético/silábico proporcional em
// português para palavras individuais (ex: monossílabos 'A', 'é' têm peso menor,
// enquanto polissílabos como 'segurança' recebem peso compatível com sua pronúncia).
// ─────────────────────────────────────────────────────────────────────────────
const estimateWordPhoneticWeight = (wordText) => {
    if (!wordText) return 1.0;
    const clean = wordText.toLowerCase().replace(/[^a-záàâãéêíóôõúüç]/gi, '');
    if (!clean) return 1.0;
    // Agrupamentos vocálicos (núcleos silábicos)
    const vowelClusters = clean.match(/[aeiouyáàâãéêíóôõúü]+/gi);
    const syllables = vowelClusters ? vowelClusters.length : 1;
    // Pequeno ajuste para palavras longas (consoantes adicionais / comprimento)
    const lenBonus = Math.min(1.5, clean.length * 0.12);
    return Math.max(0.6, syllables + lenBonus);
};

// ─────────────────────────────────────────────────────────────────────────────
// adjustWordsPreservingNaturalTiming — Alinha as palavras dentro do intervalo da
// frase respeitando as durações acústicas reais da IA, ou calculando pesos silábicos
// fonéticos proporcionais (evitando a divisão simplista em partes iguais).
// ─────────────────────────────────────────────────────────────────────────────
const adjustWordsPreservingNaturalTiming = (wordsList, startTime, endTime, origWordsList = null) => {
    if (!wordsList || wordsList.length === 0) return [];

    if (wordsList.every(w => w.locked)) {
        return wordsList;
    }

    const Tmin = Number(startTime || 0);
    const Tmax = Number(endTime || (Tmin + 1));
    const totalDur = Math.max(0.1, Number((Tmax - Tmin).toFixed(2)));
    const N = wordsList.length;

    if (N === 1) {
        return [{
            ...wordsList[0],
            start: Tmin,
            end: Tmax,
            confidence: 1.0,
            userAdjusted: true
        }];
    }

    const lockedWords = wordsList.filter(w => w.locked);
    const unlockedWords = wordsList.filter(w => !w.locked);

    const lockedTotalDur = lockedWords.reduce((acc, w) => acc + Math.max(0.05, Number(((w.end || 0) - (w.start || 0)).toFixed(2))), 0);
    const availableDur = Math.max(unlockedWords.length * 0.05, totalDur - lockedTotalDur);

    // Verificar se as durações atuais da lista já estão achatadas (todas praticamente iguais)
    const currentDurs = wordsList.map(w => Math.max(0.01, Number(((w.end || 0) - (w.start || 0)).toFixed(2))));
    const maxDur = Math.max(...currentDurs);
    const minDur = Math.min(...currentDurs);
    const isCurrentlyFlattened = wordsList.length > 2 && ((maxDur - minDur) < 0.04);

    // Extrair duração ou peso natural de cada palavra
    const rawDurations = wordsList.map((w, idx) => {
        if (w.locked) {
            return Math.max(0.05, Number(((w.end || 0) - (w.start || 0)).toFixed(2)));
        }

        const wCleanText = (w.text || w.word || '').toLowerCase().trim();

        // 1. Tentar pegar a duração acústica real do JSON da IA se disponível
        if (origWordsList && Array.isArray(origWordsList) && origWordsList.length > 0) {
            const orig = origWordsList[idx] || origWordsList.find(ow => (ow.text || ow.word || '').toLowerCase().trim() === wCleanText);
            if (orig && typeof orig.start === 'number' && typeof orig.end === 'number' && orig.end > orig.start) {
                const oDur = Number((orig.end - orig.start).toFixed(2));
                if (oDur >= 0.05) return oDur;
            }
        }

        // 2. Se a lista atual NÃO estiver artificialmente achatada em fatias iguais, aproveitar as durações existentes
        if (!isCurrentlyFlattened && typeof w.start === 'number' && typeof w.end === 'number' && w.end > w.start) {
            const curDur = Number((w.end - w.start).toFixed(2));
            if (curDur >= 0.05) return curDur;
        }

        // 3. Fallback inteligente: Peso fonético/silábico proporcional
        return estimateWordPhoneticWeight(w.text || w.word);
    });

    const sumUnlockedRaw = wordsList.reduce((acc, w, idx) => {
        return w.locked ? acc : acc + rawDurations[idx];
    }, 0);

    const scale = (sumUnlockedRaw > 0 && unlockedWords.length > 0)
        ? (availableDur / sumUnlockedRaw)
        : 1;

    let cursor = Tmin;
    const adjusted = wordsList.map((w, idx) => {
        const isLast = idx === N - 1;
        let dur = w.locked ? rawDurations[idx] : (rawDurations[idx] * scale);
        dur = Math.max(0.06, Number(dur.toFixed(2)));

        const wStart = Number(cursor.toFixed(2));
        const wEnd = isLast ? Tmax : Number((cursor + dur).toFixed(2));
        cursor = wEnd;

        return {
            ...w,
            start: wStart,
            end: Number(Math.max(wStart + 0.05, wEnd).toFixed(2)),
            confidence: 1.0,
            userAdjusted: true
        };
    });

    if (adjusted.length > 1) {
        adjusted[adjusted.length - 1].start = adjusted[adjusted.length - 2].end;
        adjusted[adjusted.length - 1].end = Tmax;
    }

    return adjusted;
};

// ─────────────────────────────────────────────────────────────────────────────
// InteractiveWordsTimeline — Timeline de palavras interativa com divisores arrastáveis.
// Permite ajustar a duração das palavras diretamente na régua visual da frase:
// - A 1ª palavra só pode ser redimensionada pelo final da sua célula (Divisor 0).
// - A última palavra só pode ser redimensionada pelo início da sua célula (Divisor N-2).
// - As palavras do meio podem ser redimensionadas pelo início e pelo final.
// ─────────────────────────────────────────────────────────────────────────────
const InteractiveWordsTimeline = ({
    sIdx,
    segment,
    playingId,
    isAnyAudioPlaying,
    currentPlaybackTime,
    onUpdateWordDivider,
    playAudioSegment,
    getWordSyncDetails,
    disabled = false
}) => {
    const timelineRef = useRef(null);
    const [activeDivider, setActiveDivider] = useState(null);
    const activeDividerRef = useRef(null);
    const didDragRef = useRef(false);
    const words = segment.words || [];
    const phraseDuration = Math.max(0.1, Number((segment.endTime - segment.startTime).toFixed(2)));

    // Guarda referências atualizadas para os event listeners sem recriá-los durante o arrasto
    const wordsRef = useRef(words);
    wordsRef.current = words;
    const segmentRef = useRef(segment);
    segmentRef.current = segment;
    const sIdxRef = useRef(sIdx);
    sIdxRef.current = sIdx;
    const phraseDurationRef = useRef(phraseDuration);
    phraseDurationRef.current = phraseDuration;
    const onUpdateWordDividerRef = useRef(onUpdateWordDivider);
    onUpdateWordDividerRef.current = onUpdateWordDivider;
    const playAudioSegmentRef = useRef(playAudioSegment);
    playAudioSegmentRef.current = playAudioSegment;

    const handlePointerDown = (e, dIdx) => {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation();

        const currentWords = wordsRef.current;
        const leftWord = currentWords[dIdx];
        const rightWord = currentWords[dIdx + 1];

        // Se qualquer uma das células adjacentes estiver congelada, não permite arrastar!
        if (leftWord?.locked || rightWord?.locked) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'info',
                title: 'Célula Congelada ❄️',
                text: 'Descongele a célula para poder redimensionar sua divisória.',
                showConfirmButton: false,
                timer: 2000,
                timerProgressBar: true
            });
            return;
        }

        // Se houver qualquer áudio tocando, interrompe imediatamente antes de iniciar o ajuste
        if (playAudioSegmentRef.current) {
            playAudioSegmentRef.current(0, 0, null);
        }

        didDragRef.current = false;
        const info = { dIdx, pointerId: e.pointerId, startX: e.clientX };
        activeDividerRef.current = info;
        setActiveDivider(info);
    };

    useEffect(() => {
        const handleGlobalPointerMove = (e) => {
            const curActive = activeDividerRef.current;
            if (!curActive || !timelineRef.current) return;

            if (Math.abs(e.clientX - curActive.startX) > 3) {
                didDragRef.current = true;
            }

            const rect = timelineRef.current.getBoundingClientRect();
            if (rect.width <= 0) return;

            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const calculatedSplit = segmentRef.current.startTime + (ratio * phraseDurationRef.current);

            onUpdateWordDividerRef.current(sIdxRef.current, curActive.dIdx, calculatedSplit, false);
        };

        const handleGlobalPointerUp = () => {
            const curActive = activeDividerRef.current;
            if (!curActive) return;

            const dIdx = curActive.dIdx;
            const wasDragged = didDragRef.current;
            const currentWords = wordsRef.current;
            const splitPoint = Number(currentWords[dIdx]?.end || 0);

            activeDividerRef.current = null;
            setActiveDivider(null);

            // Bloqueia o "click" que o navegador dispara logo após soltar (evita seek na timeline/bloco)
            didDragRef.current = true;
            setTimeout(() => {
                didDragRef.current = false;
            }, 250);

            if (wasDragged) {
                onUpdateWordDividerRef.current(sIdxRef.current, dIdx, splitPoint, true);
            }

            // Executa estritamente e apenas o áudio da palavra à esquerda (start até a posição de corte)
            const curSeg = segmentRef.current;
            const leftWord = currentWords[dIdx];
            const wordLeftStart = Number(leftWord?.start ?? curSeg.startTime);
            const wordLeftEnd = splitPoint;

            if (isFinite(wordLeftStart) && isFinite(wordLeftEnd) && wordLeftEnd > (wordLeftStart + 0.02) && playAudioSegmentRef.current) {
                playAudioSegmentRef.current(wordLeftStart, wordLeftEnd, `word-drag-preview-${sIdxRef.current}-${dIdx}-${Date.now()}`);
            }
        };

        window.addEventListener('pointermove', handleGlobalPointerMove);
        window.addEventListener('pointerup', handleGlobalPointerUp);
        window.addEventListener('pointercancel', handleGlobalPointerUp);

        return () => {
            window.removeEventListener('pointermove', handleGlobalPointerMove);
            window.removeEventListener('pointerup', handleGlobalPointerUp);
            window.removeEventListener('pointercancel', handleGlobalPointerUp);
        };
    }, []);

    return (
        <div className="w-full space-y-1.5 select-none">
            <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold px-1">
                <span className="flex items-center gap-1.5">
                    <i className="fas fa-arrows-left-right text-indigo-500"></i>
                    <span>Arraste as divisórias para redimensionar a duração das palavras</span>
                </span>
                <span className="font-mono text-indigo-600 font-black">{phraseDuration.toFixed(2)}s</span>
            </div>

            <div
                ref={timelineRef}
                className="w-full bg-slate-100/90 rounded-2xl p-1 relative h-12 border border-slate-200/80 shadow-inner overflow-hidden select-none"
            >

                {words.map((w, idx) => {
                    const prevW = words[idx - 1];
                    const nextW = words[idx + 1];
                    const wordSync = getWordSyncDetails ? getWordSyncDetails(w, prevW, segment, nextW) : { isDesynced: false, issue: null };
                    const wStart = Number(w.start ?? segment.startTime);
                    const wEnd = Number(w.end ?? segment.endTime);
                    const wordLen = Math.max(0.01, wEnd - wStart);
                    const leftPct = Math.max(0, Math.min(99, ((wStart - segment.startTime) / phraseDuration) * 100));
                    const rightPct = Math.max(leftPct + 1, Math.min(100, ((wEnd - segment.startTime) / phraseDuration) * 100));
                    const widthPct = Math.max(2, rightPct - leftPct);
                    const isWordActive = (playingId === `word-${sIdx}-${idx}`) || 
                        ((currentPlaybackTime >= (wStart - 0.05)) && (currentPlaybackTime <= (wEnd + 0.05)));

                    const labelText = (w.text && w.text.trim().length > 0) ? w.text : `Palavra ${idx + 1}`;
                    const isPlaceholder = !w.text || w.text.trim().length === 0;

                    return (
                        <div
                            key={idx}
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            onClick={() => !disabled && !activeDividerRef.current && !didDragRef.current && playAudioSegment(wStart, wEnd, `word-${sIdx}-${idx}`)}
                            className={`absolute top-1 bottom-1 rounded-xl px-2 flex items-center justify-between transition-colors cursor-pointer overflow-hidden z-10 select-none ${
                                isWordActive
                                    ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-300 z-20 scale-[1.01]'
                                    : (isPlaceholder 
                                        ? 'bg-amber-50/90 hover:bg-amber-100 text-amber-900 border border-amber-300/80 border-dashed'
                                        : (wordSync.isDesynced
                                            ? 'bg-amber-100/95 hover:bg-amber-200 text-amber-950 border-2 border-amber-400 ring-1 ring-amber-300/90 shadow-2xs'
                                            : 'bg-indigo-50/90 hover:bg-indigo-100 text-indigo-900 border border-indigo-200/70'))
                            }`}
                            title={wordSync.isDesynced ? `⚠️ DISSINCRONIZADA (${wordSync.issue}): "${labelText}" [${wStart.toFixed(2)}s → ${wEnd.toFixed(2)}s]` : `"${labelText}": ${wStart.toFixed(2)}s → ${wEnd.toFixed(2)}s (${wordLen.toFixed(2)}s)`}
                        >
                            <span className="flex items-center gap-1 min-w-0 truncate">
                                {wordSync.isDesynced && (
                                    <i className="fas fa-triangle-exclamation text-[9px] text-amber-600 shrink-0" title={`Dissincronizada: ${wordSync.issue}`}></i>
                                )}
                                <span className={`font-black text-xs truncate drop-shadow-2xs ${isPlaceholder ? 'italic text-amber-700 font-bold' : ''}`}>
                                    {labelText}
                                </span>
                            </span>
                            <span className="text-[9px] font-mono opacity-80 shrink-0 ml-1 font-bold flex items-center gap-1">
                                {w.locked && <i className="fas fa-snowflake text-[8px] text-sky-300" title="Duração Congelada ❄️"></i>}
                                <span>{wordLen.toFixed(2)}s</span>
                            </span>
                        </div>
                    );
                })}

                {/* Divisores Arrastáveis entre células consecutivas */}
                {words.length > 1 && words.slice(0, -1).map((w, dIdx) => {
                    const splitTime = Number(w.end || 0);
                    const leftPct = Math.max(0, Math.min(100, ((splitTime - segment.startTime) / phraseDuration) * 100));
                    const isDragging = activeDivider?.dIdx === dIdx;
                    const isLockedDivider = Boolean(words[dIdx]?.locked || words[dIdx + 1]?.locked);
                    const isDividerDesynced = (words[dIdx]?.end > (words[dIdx + 1]?.start + 0.05)) || (words[dIdx]?.start >= words[dIdx]?.end);

                    return (
                        <div
                            key={dIdx}
                            onPointerDown={(e) => !disabled && handlePointerDown(e, dIdx)}
                            onClick={(e) => e.stopPropagation()}
                            style={{ left: `${leftPct}%` }}
                            className={`absolute top-0 bottom-0 -translate-x-1/2 w-6 z-30 flex items-center justify-center group touch-none select-none ${
                                disabled 
                                    ? 'cursor-not-allowed pointer-events-none opacity-40' 
                                    : (isLockedDivider ? 'cursor-not-allowed' : 'cursor-col-resize')
                            }`}
                            title={
                                isLockedDivider
                                    ? `Divisória Bloqueada ❄️: "${words[dIdx]?.text || `#${dIdx+1}`}" ou "${words[dIdx + 1]?.text || `#${dIdx+2}`}" está congelada. Descongele para redimensionar.`
                                    : (isDividerDesynced
                                        ? `⚠️ Atenção: Divisória entre "${words[dIdx]?.text || `#${dIdx+1}`}" e "${words[dIdx + 1]?.text || `#${dIdx+2}`}" possui sobreposição temporal. Arraste para corrigir!`
                                        : `Divisória: ${words[dIdx]?.text || `#${dIdx+1}`} | ${words[dIdx + 1]?.text || `#${dIdx+2}`} (${splitTime.toFixed(2)}s). Arraste para ajustar.`)
                            }
                        >
                            <div className={`w-3.5 h-8 rounded-lg flex items-center justify-center transition-all shadow-md ${
                                isDragging 
                                    ? 'bg-indigo-600 border-2 border-white scale-125 ring-4 ring-indigo-300' 
                                    : (isLockedDivider
                                        ? 'bg-sky-50 border-2 border-sky-300 opacity-90'
                                        : (isDividerDesynced
                                            ? 'bg-amber-500 border-2 border-white ring-2 ring-amber-300 shadow-amber-200 scale-105'
                                            : 'bg-white border-2 border-indigo-400 group-hover:border-indigo-600 group-hover:scale-110'))
                            }`}>
                                <div className="flex flex-col gap-0.5 items-center">
                                    {isLockedDivider ? (
                                        <i className="fas fa-snowflake text-[7px] text-sky-500"></i>
                                    ) : (isDividerDesynced ? (
                                        <i className="fas fa-exclamation text-[8px] text-white font-black"></i>
                                    ) : (
                                        <span className={`w-0.5 h-2 rounded-full ${isDragging ? 'bg-white' : 'bg-indigo-500'}`}></span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// Paleta vibrante e contrastante para blocos de palavras (Estilo Subtitle Timeline)
// ─────────────────────────────────────────────────────────────────────────────
const WORD_COLOR_THEMES = [
    {
        name: 'Coral',
        bg: 'rgba(239, 68, 68, 0.30)',
        bgHover: 'rgba(239, 68, 68, 0.45)',
        border: '#ef4444',
        headerBg: '#dc2626',
        textColor: '#ffffff',
        glow: 'rgba(239, 68, 68, 0.4)'
    },
    {
        name: 'Oliva/Ouro',
        bg: 'rgba(202, 138, 4, 0.30)',
        bgHover: 'rgba(202, 138, 4, 0.45)',
        border: '#eab308',
        headerBg: '#ca8a04',
        textColor: '#ffffff',
        glow: 'rgba(234, 179, 8, 0.4)'
    },
    {
        name: 'Teal/Ciano',
        bg: 'rgba(20, 184, 166, 0.30)',
        bgHover: 'rgba(20, 184, 166, 0.45)',
        border: '#14b8a6',
        headerBg: '#0d9488',
        textColor: '#ffffff',
        glow: 'rgba(20, 184, 166, 0.4)'
    },
    {
        name: 'Azul',
        bg: 'rgba(14, 165, 233, 0.30)',
        bgHover: 'rgba(14, 165, 233, 0.45)',
        border: '#0ea5e9',
        headerBg: '#0284c7',
        textColor: '#ffffff',
        glow: 'rgba(14, 165, 233, 0.4)'
    },
    {
        name: 'Púrpura',
        bg: 'rgba(139, 92, 246, 0.30)',
        bgHover: 'rgba(139, 92, 246, 0.45)',
        border: '#8b5cf6',
        headerBg: '#7c3aed',
        textColor: '#ffffff',
        glow: 'rgba(139, 92, 246, 0.4)'
    },
    {
        name: 'Rosa/Pink',
        bg: 'rgba(236, 72, 153, 0.30)',
        bgHover: 'rgba(236, 72, 153, 0.45)',
        border: '#ec4899',
        headerBg: '#db2777',
        textColor: '#ffffff',
        glow: 'rgba(236, 72, 153, 0.4)'
    },
    {
        name: 'Esmeralda',
        bg: 'rgba(16, 185, 129, 0.30)',
        bgHover: 'rgba(16, 185, 129, 0.45)',
        border: '#10b981',
        headerBg: '#059669',
        textColor: '#ffffff',
        glow: 'rgba(16, 185, 129, 0.4)'
    },
    {
        name: 'Laranja/Âmbar',
        bg: 'rgba(249, 115, 22, 0.30)',
        bgHover: 'rgba(249, 115, 22, 0.45)',
        border: '#f97316',
        headerBg: '#ea580c',
        textColor: '#ffffff',
        glow: 'rgba(249, 115, 22, 0.4)'
    },
    {
        name: 'Verde Limão',
        bg: 'rgba(132, 204, 22, 0.30)',
        bgHover: 'rgba(132, 204, 22, 0.45)',
        border: '#84cc16',
        headerBg: '#65a30d',
        textColor: '#ffffff',
        glow: 'rgba(132, 204, 22, 0.4)'
    },
    {
        name: 'Fúcsia',
        bg: 'rgba(217, 70, 239, 0.30)',
        bgHover: 'rgba(217, 70, 239, 0.45)',
        border: '#d946ef',
        headerBg: '#c026d3',
        textColor: '#ffffff',
        glow: 'rgba(217, 70, 239, 0.4)'
    }
];

// ─────────────────────────────────────────────────────────────────────────────
// WaveformWordsTimeline — Opção 2: Timeline estilo Subtitle Timeline com
// onda sonora real desenhada no canvas, blocos coloridos translúcidos para
// cada palavra, alças centrais arrastáveis de divisória e playhead dinâmico.
// ─────────────────────────────────────────────────────────────────────────────
const WaveformWordsTimeline = ({
    sIdx,
    segment,
    playingId,
    isAnyAudioPlaying,
    currentPlaybackTime,
    setCurrentPlaybackTime = null,
    onUpdateWordDivider,
    onUpdateWordText,
    onDeleteWord = null,
    onAddWord,
    playAudioSegment,
    getWordSyncDetails,
    getDecodedAudioBuffer,
    disabled = false
}) => {
    const timelineRef = useRef(null);
    const canvasRef = useRef(null);
    const [audioPeaks, setAudioPeaks] = useState(null);
    const [isLoadingPeaks, setIsLoadingPeaks] = useState(false);
    const [activeDivider, setActiveDivider] = useState(null);
    const activeDividerRef = useRef(null);
    const didDragRef = useRef(false);

    const words = segment.words || [];
    const phraseDuration = Math.max(0.1, Number((segment.endTime - segment.startTime).toFixed(2)));

    // Refs para os event listeners de arraste sem recriação
    const wordsRef = useRef(words);
    wordsRef.current = words;
    const segmentRef = useRef(segment);
    segmentRef.current = segment;
    const sIdxRef = useRef(sIdx);
    sIdxRef.current = sIdx;
    const phraseDurationRef = useRef(phraseDuration);
    phraseDurationRef.current = phraseDuration;
    const onUpdateWordDividerRef = useRef(onUpdateWordDivider);
    onUpdateWordDividerRef.current = onUpdateWordDivider;
    const playAudioSegmentRef = useRef(playAudioSegment);
    playAudioSegmentRef.current = playAudioSegment;

    // Extração real dos picos de áudio para a frase via Web Audio API
    useEffect(() => {
        let isCancelled = false;
        const extractPeaks = async () => {
            if (!getDecodedAudioBuffer) return;
            try {
                setIsLoadingPeaks(true);
                const buffer = await getDecodedAudioBuffer();
                if (isCancelled || !buffer) return;

                const sr = buffer.sampleRate;
                const startSample = Math.max(0, Math.floor(Number(segment.startTime || 0) * sr));
                const endSample = Math.min(buffer.length, Math.ceil(Number(segment.endTime || 0) * sr));
                const length = endSample - startSample;
                if (length <= 0) return;

                const chan0 = buffer.getChannelData(0);
                const hasChan1 = buffer.numberOfChannels > 1;
                const chan1 = hasChan1 ? buffer.getChannelData(1) : null;

                const numBars = 320;
                const samplesPerBar = Math.max(1, Math.floor(length / numBars));
                const peaks = new Float32Array(numBars);

                let maxAbs = 0.001;
                for (let i = 0; i < numBars; i++) {
                    let max = 0;
                    const bStart = startSample + (i * samplesPerBar);
                    const bEnd = Math.min(bStart + samplesPerBar, endSample);
                    for (let s = bStart; s < bEnd; s += 4) {
                        const v0 = Math.abs(chan0[s] || 0);
                        const v = hasChan1 ? Math.max(v0, Math.abs(chan1[s] || 0)) : v0;
                        if (v > max) max = v;
                    }
                    peaks[i] = max;
                    if (max > maxAbs) maxAbs = max;
                }

                // Normalização para amplitude visual nítida
                const normalized = new Float32Array(numBars);
                const normFactor = maxAbs > 0.05 ? (1.0 / maxAbs) : 1.0;
                for (let i = 0; i < numBars; i++) {
                    normalized[i] = Math.min(1.0, peaks[i] * normFactor);
                }

                if (!isCancelled) {
                    setAudioPeaks(normalized);
                    setIsLoadingPeaks(false);
                }
            } catch (err) {
                if (!isCancelled) {
                    setIsLoadingPeaks(false);
                }
            }
        };

        extractPeaks();
        return () => {
            isCancelled = true;
        };
    }, [segment.startTime, segment.endTime, getDecodedAudioBuffer]);

    // Peaks ativos: usa áudio decodificado real ou sintetiza envelope de voz
    const activePeaks = useMemo(() => {
        if (audioPeaks && audioPeaks.length > 0) return audioPeaks;
        const numBars = 260;
        const peaks = new Float32Array(numBars);
        const wordsList = segment.words || [];
        const phraseDur = Math.max(0.1, Number(segment.endTime - segment.startTime));

        for (let i = 0; i < numBars; i++) {
            const relTime = (i / numBars) * phraseDur;
            const absTime = Number(segment.startTime) + relTime;
            const inWord = wordsList.some(w => absTime >= (w.start || 0) && absTime <= (w.end || 0));
            const base = inWord ? 0.48 : 0.09;
            const wobble = 0.32 * Math.sin(i * 0.35) * Math.cos(i * 0.18);
            peaks[i] = Math.max(0.04, Math.min(0.95, base + wobble));
        }
        return peaks;
    }, [audioPeaks, segment.startTime, segment.endTime, segment.words]);

    // Desenhar Waveform no Canvas com visual idêntico à Subtitle Timeline
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const width = Math.floor(rect.width);
        const height = Math.floor(rect.height || 140);
        if (width <= 0 || height <= 0) return;

        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.scale(dpr, dpr);

        // Fundo escuro estúdio
        ctx.fillStyle = '#0f141c';
        ctx.fillRect(0, 0, width, height);

        const midY = height / 2;

        // Linha central horizontal
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
        ctx.stroke();

        // Linhas de segundo
        const phraseDur = Math.max(0.1, Number(segment.endTime - segment.startTime));
        const numSeconds = Math.ceil(phraseDur);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        for (let sec = 1; sec <= numSeconds; sec++) {
            const x = (sec / phraseDur) * width;
            if (x < width) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, height);
                ctx.stroke();
            }
        }

        // Desenho das barras da forma de onda
        const peaks = activePeaks;
        const numBars = peaks.length;
        const barWidth = Math.max(1.8, (width / numBars) * 0.85);

        const waveGrad = ctx.createLinearGradient(0, 0, 0, height);
        waveGrad.addColorStop(0, '#38bdf8');   // Ciano Sky
        waveGrad.addColorStop(0.5, '#67e8f9'); // Ciano Ice Neon
        waveGrad.addColorStop(1, '#38bdf8');
        ctx.fillStyle = waveGrad;

        for (let i = 0; i < numBars; i++) {
            const x = (i / numBars) * width;
            const peak = Math.min(1.0, Math.max(0.04, peaks[i]));
            const barHeight = Math.max(3, peak * (height * 0.76));
            const y = midY - (barHeight / 2);
            ctx.fillRect(x, y, barWidth, barHeight);
        }
    }, [activePeaks, segment.startTime, segment.endTime]);

    // Eventos de arraste das divisórias entre as palavras
    const handlePointerDown = (e, dIdx) => {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation();

        const currentWords = wordsRef.current;
        const leftWord = currentWords[dIdx];
        const rightWord = currentWords[dIdx + 1];

        if (leftWord?.locked || rightWord?.locked) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'info',
                title: 'Célula Congelada ❄️',
                text: 'Descongele a célula para poder redimensionar sua divisória.',
                showConfirmButton: false,
                timer: 2000,
                timerProgressBar: true
            });
            return;
        }

        // Se houver qualquer áudio tocando, interrompe imediatamente antes de iniciar o ajuste
        if (playAudioSegmentRef.current) {
            playAudioSegmentRef.current(0, 0, null);
        }

        didDragRef.current = false;
        const info = { dIdx, pointerId: e.pointerId, startX: e.clientX };
        activeDividerRef.current = info;
        setActiveDivider(info);
    };

    useEffect(() => {
        const handleGlobalPointerMove = (e) => {
            const curActive = activeDividerRef.current;
            if (!curActive || !timelineRef.current) return;

            if (Math.abs(e.clientX - curActive.startX) > 3) {
                didDragRef.current = true;
            }

            const rect = timelineRef.current.getBoundingClientRect();
            if (rect.width <= 0) return;

            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const calculatedSplit = segmentRef.current.startTime + (ratio * phraseDurationRef.current);

            onUpdateWordDividerRef.current(sIdxRef.current, curActive.dIdx, calculatedSplit, false);
        };

        const handleGlobalPointerUp = () => {
            const curActive = activeDividerRef.current;
            if (!curActive) return;

            const dIdx = curActive.dIdx;
            const wasDragged = didDragRef.current;
            const currentWords = wordsRef.current;
            const splitPoint = Number(currentWords[dIdx]?.end || 0);

            activeDividerRef.current = null;
            setActiveDivider(null);

            // Bloqueia o "click" que o navegador dispara logo após soltar (evita seek na timeline/bloco)
            didDragRef.current = true;
            setTimeout(() => {
                didDragRef.current = false;
            }, 250);

            if (wasDragged) {
                onUpdateWordDividerRef.current(sIdxRef.current, dIdx, splitPoint, true);
            }

            // Executa estritamente e apenas o áudio da palavra à esquerda (start até a posição de corte)
            const curSeg = segmentRef.current;
            const leftWord = currentWords[dIdx];
            const wordLeftStart = Number(leftWord?.start ?? curSeg.startTime);
            const wordLeftEnd = splitPoint;

            if (isFinite(wordLeftStart) && isFinite(wordLeftEnd) && wordLeftEnd > (wordLeftStart + 0.02) && playAudioSegmentRef.current) {
                playAudioSegmentRef.current(wordLeftStart, wordLeftEnd, `word-drag-preview-${sIdxRef.current}-${dIdx}-${Date.now()}`);
            }
        };

        window.addEventListener('pointermove', handleGlobalPointerMove);
        window.addEventListener('pointerup', handleGlobalPointerUp);
        window.addEventListener('pointercancel', handleGlobalPointerUp);

        return () => {
            window.removeEventListener('pointermove', handleGlobalPointerMove);
            window.removeEventListener('pointerup', handleGlobalPointerUp);
            window.removeEventListener('pointercancel', handleGlobalPointerUp);
        };
    }, []);

    // Estado de reprodução da frase
    const isPhrasePlaying = (playingId === `phrase-${sIdx}`) || (playingId === `s-phrase-${sIdx}`);
    const isPlaybackInsidePhrase = currentPlaybackTime >= (segment.startTime - 0.05) && currentPlaybackTime <= (segment.endTime + 0.05);
    const playheadPct = Math.max(0, Math.min(100, ((currentPlaybackTime - segment.startTime) / phraseDuration) * 100));

    // Formatação de tempo mm:ss.SS
    const formatTimeTag = (sec) => {
        if (!isFinite(sec) || isNaN(sec) || sec < 0) return '00:00.00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        const cs = Math.floor((sec % 1) * 100);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    };

    // Ticks para a régua inferior
    const rulerTicks = useMemo(() => {
        const step = phraseDuration <= 3 ? 0.5 : (phraseDuration <= 8 ? 1.0 : 2.0);
        const ticks = [];
        for (let t = 0; t <= phraseDuration; t += step) {
            ticks.push({
                relTime: t,
                absTime: Number(segment.startTime) + t,
                pct: (t / phraseDuration) * 100
            });
        }
        return ticks;
    }, [phraseDuration, segment.startTime]);

    // Clique na linha do tempo para buscar (seek)
    const handleTimelineClick = (e) => {
        if (activeDivider || activeDividerRef.current || didDragRef.current) return;
        if (!timelineRef.current) return;
        const rect = timelineRef.current.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const seekTime = Number((Number(segment.startTime) + (ratio * phraseDuration)).toFixed(2));
        playAudioSegment(seekTime, Number(segment.endTime), `phrase-${sIdx}`);
    };

    const phraseSentenceText = (segment.text && segment.text.trim().length > 0)
        ? segment.text
        : (words.map(w => w.text).filter(Boolean).join(' ') || 'Frase sem texto');

    return (
        <div className="w-full bg-[#121620] border border-slate-700/80 rounded-2xl p-3 sm:p-4 text-white space-y-3 shadow-2xl select-none">
            {/* Top Bar: Current Sentence Editor (Estilo Imagem 1) */}
            <div className="bg-[#181d2a] border border-slate-700/70 rounded-xl p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-inner">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                            <i className="fas fa-pen-to-square text-[9px]"></i>
                            Current Sentence Editor
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-950/80 text-cyan-300 font-mono border border-cyan-800/60 font-bold">
                            Frase #{sIdx + 1}
                        </span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-slate-100 tracking-wide break-words">
                        {phraseSentenceText}
                    </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-800/80 px-2 py-1 rounded-lg border border-slate-700">
                        {words.length} palavras • {phraseDuration.toFixed(2)}s
                    </span>
                </div>
            </div>

            {/* Timeline Header Bar (Estilo Subtitle Timeline da Imagem 1) */}
            <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-black tracking-wide text-slate-200 flex items-center gap-1.5">
                        <i className="fas fa-wave-square text-cyan-400"></i>
                        Subtitle Timeline
                    </span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black border border-emerald-500/40 uppercase tracking-wider">
                        Opção 2 • Waveform
                    </span>
                </div>

                {/* Controles de Reprodução Central / Direita */}
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            playAudioSegment(0, 0, null);
                            if (typeof setCurrentPlaybackTime === 'function') {
                                setCurrentPlaybackTime(Number(segment.startTime));
                            }
                        }}
                        className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer border border-slate-700 shadow-xs active:scale-95"
                        title="Ir para o início da frase (|◀)"
                    >
                        <i className="fas fa-backward-step text-[10px]"></i>
                    </button>
                    <button
                        type="button"
                        onClick={() => playAudioSegment(Number(segment.startTime), Number(segment.endTime), `phrase-${sIdx}`)}
                        className={`px-3 h-7 rounded-lg text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
                            isPhrasePlaying
                                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                                : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-900/40'
                        }`}
                        title={isPhrasePlaying ? "Pausar frase" : "Executar frase"}
                    >
                        <i className={`fas ${isPhrasePlaying ? 'fa-pause' : 'fa-play'} text-[10px]`}></i>
                        <span>{isPhrasePlaying ? 'Pausar' : 'Play'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            playAudioSegment(0, 0, null);
                            if (typeof setCurrentPlaybackTime === 'function') {
                                setCurrentPlaybackTime(Number(segment.startTime));
                            }
                        }}
                        className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-400 flex items-center justify-center transition-all cursor-pointer border border-slate-700 shadow-xs active:scale-95"
                        title="Parar áudio e voltar ao início (■)"
                    >
                        <i className="fas fa-stop text-[10px]"></i>
                    </button>

                    <div className="h-4 w-px bg-slate-700 mx-1"></div>

                    <div className="flex items-center gap-1 text-[11px] font-mono font-black text-cyan-300 bg-slate-900 px-2 py-1 rounded-lg border border-slate-700">
                        <i className="fas fa-clock text-[9px] text-cyan-500 mr-1"></i>
                        {formatTimeTag(currentPlaybackTime)}
                    </div>
                </div>
            </div>

            {/* Container Central da Onda Sonora e Blocos Coloridos das Palavras */}
            <div
                ref={timelineRef}
                onClick={handleTimelineClick}
                className="relative w-full h-44 sm:h-48 bg-[#0c1017] rounded-xl border border-slate-700/80 shadow-2xl overflow-hidden cursor-crosshair select-none"
            >
                {/* 1. Canvas com a Onda Sonora ao Fundo */}
                <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full pointer-events-none"
                />

                {/* 2. Colunas / Blocos Coloridos para cada Palavra (Sobrepostos à Waveform) */}
                {words.map((w, idx) => {
                    const prevW = words[idx - 1];
                    const nextW = words[idx + 1];
                    const wordSync = getWordSyncDetails ? getWordSyncDetails(w, prevW, segment, nextW) : { isDesynced: false, issue: null };
                    const wStart = Number(w.start ?? segment.startTime);
                    const wEnd = Number(w.end ?? segment.endTime);
                    const wordLen = Math.max(0.01, wEnd - wStart);
                    const leftPct = Math.max(0, Math.min(99.5, ((wStart - segment.startTime) / phraseDuration) * 100));
                    const rightPct = Math.max(leftPct + 0.5, Math.min(100, ((wEnd - segment.startTime) / phraseDuration) * 100));
                    const widthPct = Math.max(1, rightPct - leftPct);

                    const isWordActive = (playingId === `word-${sIdx}-${idx}`) || 
                        ((currentPlaybackTime >= (wStart - 0.05)) && (currentPlaybackTime <= (wEnd + 0.05)));

                    const labelText = (w.text && w.text.trim().length > 0) ? w.text : `Palavra ${idx + 1}`;
                    const theme = WORD_COLOR_THEMES[idx % WORD_COLOR_THEMES.length];

                    return (
                        <div
                            key={idx}
                            style={{
                                left: `${leftPct}%`,
                                width: `${widthPct}%`,
                                backgroundColor: isWordActive ? theme.bgHover : theme.bg,
                                borderColor: theme.border
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (activeDividerRef.current || didDragRef.current) return;
                                if (!disabled) {
                                    playAudioSegment(wStart, wEnd, `word-${sIdx}-${idx}`);
                                }
                            }}
                            className={`absolute top-0 bottom-0 border-l border-r transition-all flex flex-col justify-between cursor-pointer group z-10 select-none overflow-hidden ${
                                isWordActive
                                    ? 'ring-2 ring-white shadow-lg scale-[1.01] z-20'
                                    : 'hover:brightness-125'
                            } ${wordSync.isDesynced ? 'ring-2 ring-amber-400' : ''}`}
                            title={`Ouvir palavra "${labelText}": ${wStart.toFixed(2)}s → ${wEnd.toFixed(2)}s (${wordLen.toFixed(2)}s)`}
                        >
                            {/* Cabeçalho do Bloco da Palavra com o Texto Editável e Exclusão */}
                            <div
                                style={{ backgroundColor: theme.headerBg }}
                                className="w-full py-0.5 px-1 text-center flex items-center justify-between min-w-0 shadow-sm relative z-30 gap-0.5"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <input
                                    type="text"
                                    disabled={disabled || w.locked}
                                    value={w.text ?? ''}
                                    placeholder={labelText}
                                    onChange={(e) => {
                                        if (onUpdateWordText) {
                                            onUpdateWordText(sIdx, idx, e.target.value);
                                        }
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') e.currentTarget.blur();
                                        e.stopPropagation();
                                    }}
                                    style={{
                                        backgroundColor: 'rgba(15, 23, 42, 0.85)',
                                        color: '#ffffff',
                                        caretColor: '#38bdf8'
                                    }}
                                    className="w-full min-w-0 !bg-slate-900/90 !text-white placeholder:!text-slate-400 font-black text-xs sm:text-sm text-center rounded px-1 py-0.5 outline-none border border-white/20 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 drop-shadow-md transition-all truncate select-text cursor-text"
                                    title={`Editar texto da palavra: "${w.text || ''}"`}
                                />
                                {w.locked ? (
                                    <i className="fas fa-snowflake text-[8px] text-sky-200 shrink-0 ml-0.5" title="Congelada ❄️"></i>
                                ) : (
                                    onDeleteWord && (
                                        <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (disabled) return;
                                                onDeleteWord(sIdx, idx);
                                            }}
                                            className="w-4 h-4 rounded flex items-center justify-center text-slate-300 hover:text-white hover:bg-rose-600/90 transition-all shrink-0 cursor-pointer opacity-70 group-hover:opacity-100"
                                            title={`Excluir palavra "${labelText}"`}
                                        >
                                            <i className="fas fa-times text-[9px]"></i>
                                        </button>
                                    )
                                )}
                            </div>

                            {/* Centro Transparente mostrando a Onda Sonora + Indicador ao Passar o Mouse */}
                            <div className="flex-1 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center shadow-md">
                                    <i className="fas fa-play text-[8px] ml-0.5"></i>
                                </div>
                            </div>

                            {/* Rodapé do Bloco com a Duração */}
                            <div className="p-1 flex items-center justify-center">
                                <span className="text-[9px] font-mono font-black text-white/95 bg-black/50 px-1.5 py-0.5 rounded-md backdrop-blur-xs shadow-xs border border-white/20">
                                    {wordLen.toFixed(2)}s
                                </span>
                            </div>
                        </div>
                    );
                })}

                {/* Botão Redondo '+' ANTES da 1ª Palavra */}
                {words.length > 0 && (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (onAddWord) onAddWord(sIdx, -1);
                        }}
                        className={`absolute left-1 top-8 z-40 w-5 h-5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-white/80 shadow-lg flex items-center justify-center transition-all cursor-pointer hover:scale-125 active:scale-95 ${
                            disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''
                        }`}
                        title="Adicionar palavra antes da 1ª palavra (+)"
                    >
                        <i className="fas fa-plus text-[7px] font-black pointer-events-none"></i>
                    </button>
                )}

                {/* 3. Divisórias Arrastáveis Entre as Palavras (com Botão '+' e Alça Central '||') */}
                {words.length > 1 && words.slice(0, -1).map((w, dIdx) => {
                    const splitTime = Number(w.end || 0);
                    const leftPct = Math.max(0, Math.min(100, ((splitTime - segment.startTime) / phraseDuration) * 100));
                    const isDragging = activeDivider?.dIdx === dIdx;
                    const isLockedDivider = Boolean(words[dIdx]?.locked || words[dIdx + 1]?.locked);
                    const isDividerDesynced = (words[dIdx]?.end > (words[dIdx + 1]?.start + 0.05)) || (words[dIdx]?.start >= words[dIdx]?.end);

                    return (
                        <div
                            key={dIdx}
                            onPointerDown={(e) => handlePointerDown(e, dIdx)}
                            onClick={(e) => e.stopPropagation()}
                            style={{ left: `${leftPct}%` }}
                            className={`absolute top-0 bottom-0 -translate-x-1/2 w-7 z-30 flex flex-col items-center justify-center group touch-none select-none ${
                                disabled
                                    ? 'cursor-not-allowed pointer-events-none opacity-40'
                                    : (isLockedDivider ? 'cursor-not-allowed' : 'cursor-col-resize')
                            }`}
                            title={`Divisória: ${words[dIdx]?.text || `#${dIdx+1}`} | ${words[dIdx + 1]?.text || `#${dIdx+2}`} (${splitTime.toFixed(2)}s). Arraste para redimensionar.`}
                        >
                            {/* Linha Vertical da Divisória */}
                            <div className={`absolute inset-y-0 w-0.5 transition-colors ${
                                isDragging 
                                    ? 'bg-cyan-400 shadow-[0_0_8px_#38bdf8]' 
                                    : (isDividerDesynced ? 'bg-amber-400' : 'bg-white/80 group-hover:bg-cyan-300')
                            }`}></div>

                            {/* Botão Redondo '+' para Adicionar Palavra Entre dIdx e dIdx + 1 */}
                            <button
                                type="button"
                                disabled={disabled}
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (onAddWord) onAddWord(sIdx, dIdx);
                                }}
                                className={`absolute top-8 z-40 w-5 h-5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-white/80 shadow-md flex items-center justify-center transition-all cursor-pointer hover:scale-125 active:scale-95 ${
                                    disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''
                                }`}
                                title={`Adicionar palavra entre "${words[dIdx]?.text || `#${dIdx+1}`}" e "${words[dIdx + 1]?.text || `#${dIdx+2}`}" (+)`}
                            >
                                <i className="fas fa-plus text-[7px] font-black pointer-events-none"></i>
                            </button>

                            {/* Alça Central em Pílula Branca com Ícone '||' (Idêntica à Imagem 1) */}
                            <div className={`relative w-4 h-7 rounded-md flex items-center justify-center transition-all shadow-xl select-none mt-6 ${
                                isDragging
                                    ? 'bg-cyan-400 text-slate-950 scale-125 ring-4 ring-cyan-300/60 shadow-cyan-500/50'
                                    : (isLockedDivider
                                        ? 'bg-slate-300 text-slate-700 opacity-80'
                                        : (isDividerDesynced
                                            ? 'bg-amber-400 text-slate-950 scale-110 ring-2 ring-amber-300'
                                            : 'bg-white text-slate-800 border border-slate-300 group-hover:scale-115 group-hover:border-cyan-400'))
                            }`}>
                                <div className="flex items-center gap-0.5 pointer-events-none">
                                    {isLockedDivider ? (
                                        <i className="fas fa-snowflake text-[7px] text-sky-700"></i>
                                    ) : (
                                        <>
                                            <span className={`w-0.5 h-3 rounded-full ${isDragging ? 'bg-slate-950' : 'bg-slate-600'}`}></span>
                                            <span className={`w-0.5 h-3 rounded-full ${isDragging ? 'bg-slate-950' : 'bg-slate-600'}`}></span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}

                {/* Botão Redondo '+' APÓS a Última Palavra */}
                {words.length > 0 && (
                    <button
                        type="button"
                        disabled={disabled}
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (onAddWord) onAddWord(sIdx, null);
                        }}
                        className={`absolute right-1 top-8 z-40 w-5 h-5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white border border-white/80 shadow-lg flex items-center justify-center transition-all cursor-pointer hover:scale-125 active:scale-95 ${
                            disabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''
                        }`}
                        title="Adicionar palavra após a última palavra (+)"
                    >
                        <i className="fas fa-plus text-[7px] font-black pointer-events-none"></i>
                    </button>
                )}

                {/* 4. Playhead em Tempo Real com Badge de Tempo */}
                {isPlaybackInsidePhrase && (
                    <div
                        style={{ left: `${playheadPct}%` }}
                        className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.9)] z-40 pointer-events-none flex flex-col justify-end items-center"
                    >
                        <div className="mb-1.5 px-1.5 py-0.5 rounded bg-black/90 text-white font-mono text-[9px] font-black border border-white/40 shadow-md whitespace-nowrap">
                            {formatTimeTag(currentPlaybackTime)}
                        </div>
                    </div>
                )}
            </div>

            {/* Régua de Tempo Inferior (Estilo 0:00, 0:01, 0:02... da Imagem 1) */}
            <div className="relative w-full h-5 text-slate-400 font-mono text-[9px] select-none px-0.5">
                {rulerTicks.map((tick, tIdx) => (
                    <div
                        key={tIdx}
                        style={{ left: `${tick.pct}%` }}
                        className="absolute top-0 -translate-x-1/2 flex flex-col items-center cursor-pointer hover:text-cyan-400 transition-colors"
                        onClick={(e) => {
                            e.stopPropagation();
                            playAudioSegment(tick.absTime, Number(segment.endTime), `phrase-${sIdx}`);
                        }}
                    >
                        <div className="w-px h-1.5 bg-slate-600 mb-0.5"></div>
                        <span className="font-bold">
                            {Math.floor(tick.relTime / 60)}:{String(Math.floor(tick.relTime % 60)).padStart(2, '0')}
                        </span>
                    </div>
                ))}
            </div>

            {/* Dica de Uso */}
            <div className="flex flex-wrap items-center justify-between text-[10px] text-slate-400 font-medium px-1 pt-1 border-t border-slate-800">
                <span className="flex items-center gap-1.5">
                    <i className="fas fa-circle-info text-cyan-400"></i>
                    <span>Arraste as alças brancas centrais para redefinir as divisórias • Clique no bloco para ouvir a palavra isolada</span>
                </span>
                <span className="font-mono text-cyan-300 font-bold">
                    Início: {Number(segment.startTime).toFixed(2)}s | Fim: {Number(segment.endTime).toFixed(2)}s
                </span>
            </div>
        </div>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// PrecisionPhraseTimingModal — Modal de alta precisão com a mesma waveform da
// música e delimitadores interativos arrastáveis de Início e Fim do trecho.
// ─────────────────────────────────────────────────────────────────────────────
const PrecisionPhraseTimingModal = ({
    isOpen,
    onClose,
    sIdx,
    segment,
    prevSegment,
    nextSegment,
    onApplyTiming,
    getDecodedAudioBuffer,
    playAudioSegment,
    stopAllAudioPlayback,
    currentPlaybackTime = 0,
    playingId = null,
    totalDuration = 300,
}) => {
    if (!isOpen || !segment) return null;

    const initialStart = Number(Number(segment.startTime || 0).toFixed(2));
    const initialEnd = Number(Number(segment.endTime || (initialStart + 3)).toFixed(2));

    const [modalStart, setModalStart] = useState(initialStart);
    const [modalEnd, setModalEnd] = useState(initialEnd);
    const [contextPadding, setContextPadding] = useState(4); // segundos ao redor da frase
    const [showFullSong, setShowFullSong] = useState(false);
    const [audioPeaks, setAudioPeaks] = useState(null);
    const [isLoadingPeaks, setIsLoadingPeaks] = useState(false);

    // Sincroniza estado quando o segmento mudar
    useEffect(() => {
        if (segment) {
            setModalStart(Number(Number(segment.startTime || 0).toFixed(2)));
            setModalEnd(Number(Number(segment.endTime || 0).toFixed(2)));
        }
    }, [segment]);

    // Tecla ESC para fechar
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (stopAllAudioPlayback) stopAllAudioPlayback();
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose, stopAllAudioPlayback]);

    // Limites de visualização da janela na Waveform
    const viewStart = showFullSong 
        ? 0 
        : Math.max(0, Number((Math.min(modalStart, initialStart) - contextPadding).toFixed(2)));
    const viewEnd = showFullSong 
        ? Math.max(viewStart + 1, totalDuration) 
        : Math.min(totalDuration, Number((Math.max(modalEnd, initialEnd) + contextPadding).toFixed(2)));
    const viewDur = Math.max(0.1, Number((viewEnd - viewStart).toFixed(2)));

    // Extrai picos reais do áudio decodificado via Web Audio API para o intervalo em exibição
    useEffect(() => {
        let isCancelled = false;
        const extractPeaks = async () => {
            if (!getDecodedAudioBuffer) return;
            try {
                setIsLoadingPeaks(true);
                const buffer = await getDecodedAudioBuffer();
                if (isCancelled || !buffer) return;

                const sr = buffer.sampleRate;
                const startSample = Math.max(0, Math.floor(viewStart * sr));
                const endSample = Math.min(buffer.length, Math.ceil(viewEnd * sr));
                const length = endSample - startSample;
                if (length <= 0) return;

                const chan0 = buffer.getChannelData(0);
                const hasChan1 = buffer.numberOfChannels > 1;
                const chan1 = hasChan1 ? buffer.getChannelData(1) : null;

                const numBars = 450;
                const samplesPerBar = Math.max(1, Math.floor(length / numBars));
                const peaks = new Float32Array(numBars);

                let maxAbs = 0.001;
                for (let i = 0; i < numBars; i++) {
                    let max = 0;
                    const bStart = startSample + (i * samplesPerBar);
                    const bEnd = Math.min(bStart + samplesPerBar, endSample);
                    const step = Math.max(1, Math.floor((bEnd - bStart) / 40));
                    for (let s = bStart; s < bEnd; s += step) {
                        const v0 = Math.abs(chan0[s] || 0);
                        const v = hasChan1 ? Math.max(v0, Math.abs(chan1[s] || 0)) : v0;
                        if (v > max) max = v;
                    }
                    peaks[i] = max;
                    if (max > maxAbs) maxAbs = max;
                }

                const normalized = new Float32Array(numBars);
                const normFactor = maxAbs > 0.05 ? (1.0 / maxAbs) : 1.0;
                for (let i = 0; i < numBars; i++) {
                    normalized[i] = Math.min(1.0, peaks[i] * normFactor);
                }

                if (!isCancelled) {
                    setAudioPeaks(normalized);
                    setIsLoadingPeaks(false);
                }
            } catch (err) {
                if (!isCancelled) setIsLoadingPeaks(false);
            }
        };

        extractPeaks();
        return () => { isCancelled = true; };
    }, [viewStart, viewEnd, getDecodedAudioBuffer]);

    // Peaks sintéticos suaves de fallback caso ainda não tenha áudio decodificado
    const activePeaks = useMemo(() => {
        if (audioPeaks && audioPeaks.length > 0) return audioPeaks;
        const numBars = 350;
        const peaks = new Float32Array(numBars);
        for (let i = 0; i < numBars; i++) {
            const rel = (i / numBars) * viewDur;
            const absT = viewStart + rel;
            const inSeg = (absT >= modalStart && absT <= modalEnd);
            const base = inSeg ? 0.5 : 0.12;
            const wobble = 0.28 * Math.sin(i * 0.42) * Math.cos(i * 0.18);
            peaks[i] = Math.max(0.05, Math.min(0.95, base + wobble));
        }
        return peaks;
    }, [audioPeaks, viewStart, viewEnd, viewDur, modalStart, modalEnd]);

    // Desenho do Canvas (Mesma estilização da Waveform do modal de pronúncia)
    const canvasRef = useRef(null);
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const width = Math.floor(rect.width);
        const height = Math.floor(rect.height || 180);
        if (width <= 0 || height <= 0) return;

        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.scale(dpr, dpr);

        // Fundo escuro estúdio
        ctx.fillStyle = '#0f141c';
        ctx.fillRect(0, 0, width, height);

        const midY = height / 2;

        // Linha central
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
        ctx.stroke();

        // Linhas de segundo e legendas
        const firstSec = Math.ceil(viewStart);
        const lastSec = Math.floor(viewEnd);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';

        for (let sec = firstSec; sec <= lastSec; sec++) {
            const x = ((sec - viewStart) / viewDur) * width;
            if (x >= 0 && x <= width) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, height);
                ctx.stroke();
                ctx.fillText(`${sec}s`, x, 14);
            }
        }

        // Barras da waveform com gradiente ciano neon idêntico
        const peaks = activePeaks;
        const numBars = peaks.length;
        const barWidth = Math.max(1.8, (width / numBars) * 0.85);

        const waveGrad = ctx.createLinearGradient(0, 0, 0, height);
        waveGrad.addColorStop(0, '#38bdf8');   // Ciano Sky
        waveGrad.addColorStop(0.5, '#67e8f9'); // Ciano Ice Neon
        waveGrad.addColorStop(1, '#38bdf8');
        ctx.fillStyle = waveGrad;

        for (let i = 0; i < numBars; i++) {
            const x = (i / numBars) * width;
            const peak = Math.min(1.0, Math.max(0.04, peaks[i]));
            const barHeight = Math.max(3, peak * (height * 0.74));
            const y = midY - (barHeight / 2);
            ctx.fillRect(x, y, barWidth, barHeight);
        }
    }, [activePeaks, viewStart, viewEnd, viewDur]);

    // Cálculo das porcentagens das posições na viewport da waveform
    const xStartPct = Math.max(0, Math.min(100, ((modalStart - viewStart) / viewDur) * 100));
    const xEndPct = Math.max(xStartPct, Math.min(100, ((modalEnd - viewStart) / viewDur) * 100));
    const isPlayingThis = (playingId === `precision-phrase-${sIdx}`) || (playingId === `phrase-${sIdx}`);
    const isPlaybackInsideView = currentPlaybackTime >= viewStart && currentPlaybackTime <= viewEnd;
    const playheadPct = isPlaybackInsideView ? Math.max(0, Math.min(100, ((currentPlaybackTime - viewStart) / viewDur) * 100)) : null;

    // Arraste com ponteiro dos delimitadores
    const waveformAreaRef = useRef(null);
    const draggingRef = useRef(null);
    const dragStartXRef = useRef(0);
    const dragInitStartRef = useRef(0);
    const dragInitEndRef = useRef(0);

    const handlePointerDown = (e, type) => {
        e.preventDefault();
        e.stopPropagation();
        if (stopAllAudioPlayback) stopAllAudioPlayback();

        draggingRef.current = type;
        dragStartXRef.current = e.clientX;
        dragInitStartRef.current = modalStart;
        dragInitEndRef.current = modalEnd;

        const handlePointerMove = (moveEvent) => {
            if (!draggingRef.current || !waveformAreaRef.current) return;
            const rect = waveformAreaRef.current.getBoundingClientRect();
            if (rect.width <= 0) return;

            const clientX = moveEvent.clientX;
            const clampedX = Math.max(0, Math.min(rect.width, clientX - rect.left));
            const pct = clampedX / rect.width;
            const targetTime = Number((viewStart + (pct * viewDur)).toFixed(2));

            if (draggingRef.current === 'start') {
                const safeStart = Math.max(0, Math.min(modalEnd - 0.05, targetTime));
                setModalStart(safeStart);
            } else if (draggingRef.current === 'end') {
                const safeEnd = Math.max(modalStart + 0.05, Math.min(totalDuration, targetTime));
                setModalEnd(safeEnd);
            } else if (draggingRef.current === 'body') {
                const deltaX = clientX - dragStartXRef.current;
                const deltaTime = (deltaX / rect.width) * viewDur;
                const dur = dragInitEndRef.current - dragInitStartRef.current;
                let newS = Number(Math.max(0, dragInitStartRef.current + deltaTime).toFixed(2));
                let newE = Number((newS + dur).toFixed(2));
                if (newE > totalDuration) {
                    newE = totalDuration;
                    newS = Number((totalDuration - dur).toFixed(2));
                }
                setModalStart(newS);
                setModalEnd(newE);
            }
        };

        const handlePointerUp = () => {
            const dragType = draggingRef.current;
            draggingRef.current = null;
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);

            // Pré-escuta de 1.2s ao soltar delimitador para audição imediata do corte
            if (dragType === 'start' && playAudioSegment) {
                playAudioSegment(modalStart, modalStart + 1.2, `preview-start-${sIdx}`);
            } else if (dragType === 'end' && playAudioSegment) {
                playAudioSegment(Math.max(modalStart, modalEnd - 1.2), modalEnd, `preview-end-${sIdx}`);
            }
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
    };

    // Ajustes de passo rápido
    const stepStart = (delta) => {
        setModalStart(prev => {
            const next = Number(Math.max(0, Math.min(modalEnd - 0.05, prev + delta)).toFixed(2));
            return next;
        });
    };

    const stepEnd = (delta) => {
        setModalEnd(prev => {
            const next = Number(Math.max(modalStart + 0.05, Math.min(totalDuration, prev + delta)).toFixed(2));
            return next;
        });
    };

    const phraseDuration = Number(Math.max(0.05, modalEnd - modalStart).toFixed(2));

    const handleApply = () => {
        if (stopAllAudioPlayback) stopAllAudioPlayback();
        onApplyTiming(sIdx, modalStart, modalEnd);
    };

    return (
        <div 
            className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 select-none"
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    if (stopAllAudioPlayback) stopAllAudioPlayback();
                    onClose();
                }
            }}
        >
            <div 
                className="relative w-full max-w-5xl bg-slate-900 border border-slate-700/80 rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100 max-h-[96vh] animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* 1. Header do Modal */}
                <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-900/90 shrink-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-cyan-500/20 shrink-0">
                            <i className="fas fa-crosshairs text-sm"></i>
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/80 font-mono font-black text-[10px]">
                                    Frase #{sIdx + 1}
                                </span>
                                <h3 className="text-sm sm:text-base font-black text-white uppercase tracking-tight truncate">
                                    Posicionamento Preciso do Trecho
                                </h3>
                            </div>
                            <p className="text-xs text-slate-400 italic truncate mt-0.5">
                                "{segment.text || 'Sem letra definida'}"
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {/* Opções de Zoom / Janela de Contexto */}
                        <div className="hidden sm:flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800 text-[10px] font-bold">
                            <span className="text-slate-400 px-1.5 uppercase tracking-wider text-[9px]">Contexto:</span>
                            <button
                                type="button"
                                onClick={() => { setShowFullSong(false); setContextPadding(2); }}
                                className={`px-2 py-0.5 rounded-lg transition-all ${
                                    !showFullSong && contextPadding === 2 
                                        ? 'bg-cyan-500 text-slate-950 font-black shadow-xs' 
                                        : 'text-slate-400 hover:text-white'
                                }`}
                                title="Zoom fechado: 2s antes e depois"
                            >
                                ±2s
                            </button>
                            <button
                                type="button"
                                onClick={() => { setShowFullSong(false); setContextPadding(4); }}
                                className={`px-2 py-0.5 rounded-lg transition-all ${
                                    !showFullSong && contextPadding === 4 
                                        ? 'bg-cyan-500 text-slate-950 font-black shadow-xs' 
                                        : 'text-slate-400 hover:text-white'
                                }`}
                                title="Zoom padrão: 4s antes e depois"
                            >
                                ±4s
                            </button>
                            <button
                                type="button"
                                onClick={() => { setShowFullSong(false); setContextPadding(8); }}
                                className={`px-2 py-0.5 rounded-lg transition-all ${
                                    !showFullSong && contextPadding === 8 
                                        ? 'bg-cyan-500 text-slate-950 font-black shadow-xs' 
                                        : 'text-slate-400 hover:text-white'
                                }`}
                                title="Visão mais ampla: 8s antes e depois"
                            >
                                ±8s
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowFullSong(prev => !prev)}
                                className={`px-2 py-0.5 rounded-lg transition-all ${
                                    showFullSong 
                                        ? 'bg-indigo-600 text-white font-black shadow-xs' 
                                        : 'text-slate-400 hover:text-white'
                                }`}
                                title="Ver música completa na timeline"
                            >
                                Geral
                            </button>
                        </div>

                        {/* Botão Fechar */}
                        <button
                            type="button"
                            onClick={() => {
                                if (stopAllAudioPlayback) stopAllAudioPlayback();
                                onClose();
                            }}
                            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                            title="Fechar sem salvar (Esc)"
                        >
                            <i className="fas fa-times text-xs"></i>
                        </button>
                    </div>
                </div>

                {/* 2. Área Central: Waveform com Delimitadores */}
                <div className="p-3 sm:p-5 flex flex-col gap-3 overflow-y-auto custom-scrollbar">
                    {/* Barra de Instrução e Resumo */}
                    <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                        <div className="flex items-center gap-2 text-slate-300">
                            <i className="fas fa-arrows-left-right text-cyan-400"></i>
                            <span>Arraste os delimitadores <strong className="text-emerald-400">Início</strong> e <strong className="text-rose-400">Fim</strong> para definir a janela de voz exata.</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px] font-bold">
                            <span className="text-emerald-400">Início: {modalStart.toFixed(2)}s</span>
                            <span className="text-rose-400">Fim: {modalEnd.toFixed(2)}s</span>
                            <span className="px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/80">
                                Duração: {phraseDuration.toFixed(2)}s
                            </span>
                        </div>
                    </div>

                    {/* Container da Waveform */}
                    <div
                        ref={waveformAreaRef}
                        className="relative w-full h-[180px] bg-[#0f141c] rounded-2xl border border-slate-700/80 overflow-hidden shadow-inner cursor-crosshair select-none"
                    >
                        {/* Canvas com a Onda Sonora Real da Música */}
                        <canvas
                            ref={canvasRef}
                            className="w-full h-full block pointer-events-none"
                        />

                        {/* Indicador de Carregando Picos */}
                        {isLoadingPeaks && (
                            <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/60 text-[9px] text-cyan-300 backdrop-blur-xs pointer-events-none border border-cyan-500/30">
                                <i className="fas fa-spinner fa-spin text-[8px]"></i>
                                <span>Lendo áudio...</span>
                            </div>
                        )}

                        {/* Área Sombreada à Esquerda (Antes do Início) */}
                        <div
                            style={{ left: 0, width: `${xStartPct}%` }}
                            className="absolute top-0 bottom-0 bg-slate-950/75 border-r border-emerald-500/50 backdrop-blur-[1px] pointer-events-none flex items-center justify-center overflow-hidden"
                        >
                            {xStartPct > 12 && (
                                <span className="text-[9px] font-mono font-bold text-slate-500/70 uppercase tracking-widest truncate px-1">
                                    Antes da Frase
                                </span>
                            )}
                        </div>

                        {/* Área Sombreada à Direita (Depois do Fim) */}
                        <div
                            style={{ left: `${xEndPct}%`, right: 0 }}
                            className="absolute top-0 bottom-0 bg-slate-950/75 border-l border-rose-500/50 backdrop-blur-[1px] pointer-events-none flex items-center justify-center overflow-hidden"
                        >
                            {(100 - xEndPct) > 12 && (
                                <span className="text-[9px] font-mono font-bold text-slate-500/70 uppercase tracking-widest truncate px-1">
                                    Após a Frase
                                </span>
                            )}
                        </div>

                        {/* Área Ativa da Frase Selecionada (Permite arrastar a frase inteira) */}
                        <div
                            style={{ left: `${xStartPct}%`, width: `${Math.max(0, xEndPct - xStartPct)}%` }}
                            onPointerDown={(e) => handlePointerDown(e, 'body')}
                            className="absolute top-0 bottom-0 bg-cyan-500/10 border-t-2 border-b-2 border-cyan-400/60 shadow-[inset_0_0_24px_rgba(6,182,212,0.18)] cursor-grab active:cursor-grabbing group/trecho"
                            title="Clique e arraste para mover o trecho inteiro sem alterar sua duração"
                        >
                            <div className="w-full h-full flex flex-col justify-between p-1.5 pointer-events-none">
                                <div className="flex items-center justify-center">
                                    <span className="opacity-0 group-hover/trecho:opacity-100 transition-opacity px-2 py-0.5 rounded-full bg-slate-900/90 text-cyan-300 font-mono text-[9px] font-black border border-cyan-500/40 shadow-xs flex items-center gap-1">
                                        <i className="fas fa-arrows-left-right text-[8px]"></i>
                                        <span>Arrastar Trecho Inteiro</span>
                                    </span>
                                </div>
                                <div className="flex items-center justify-center">
                                    <span className="px-2 py-0.5 rounded-md bg-black/60 text-white/90 font-mono text-[9px] font-black backdrop-blur-xs border border-white/10">
                                        {phraseDuration.toFixed(2)}s
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Delimitador de INÍCIO (Emerald) */}
                        <div
                            style={{ left: `${xStartPct}%` }}
                            className="absolute top-0 bottom-0 z-30 pointer-events-none"
                        >
                            {/* Linha vertical brilhante */}
                            <div className="absolute top-0 bottom-0 -translate-x-1/2 w-0.5 bg-emerald-400 shadow-[0_0_12px_#34d399]"></div>

                            {/* Alça Superior Arrastável */}
                            <div
                                onPointerDown={(e) => handlePointerDown(e, 'start')}
                                className="absolute top-1.5 -translate-x-1/2 pointer-events-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider shadow-lg shadow-emerald-500/30 flex items-center gap-1 cursor-ew-resize border-2 border-white select-none active:scale-110 transition-transform"
                                title="Arrastar para ajustar início da frase"
                            >
                                <i className="fas fa-grip-lines-vertical text-[8px] opacity-70"></i>
                                <span>Início {modalStart.toFixed(2)}s</span>
                            </div>

                            {/* Marcador inferior */}
                            <div className="absolute bottom-1 -translate-x-1/2 w-2.5 h-2.5 bg-emerald-400 rotate-45 border border-white"></div>
                        </div>

                        {/* Delimitador de FIM (Rose) */}
                        <div
                            style={{ left: `${xEndPct}%` }}
                            className="absolute top-0 bottom-0 z-30 pointer-events-none"
                        >
                            {/* Linha vertical brilhante */}
                            <div className="absolute top-0 bottom-0 -translate-x-1/2 w-0.5 bg-rose-400 shadow-[0_0_12px_#fb7185]"></div>

                            {/* Alça Superior Arrastável */}
                            <div
                                onPointerDown={(e) => handlePointerDown(e, 'end')}
                                className="absolute top-1.5 -translate-x-1/2 pointer-events-auto bg-rose-500 hover:bg-rose-400 text-white px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider shadow-lg shadow-rose-500/30 flex items-center gap-1 cursor-ew-resize border-2 border-white select-none active:scale-110 transition-transform"
                                title="Arrastar para ajustar fim da frase"
                            >
                                <span>Fim {modalEnd.toFixed(2)}s</span>
                                <i className="fas fa-grip-lines-vertical text-[8px] opacity-70"></i>
                            </div>

                            {/* Marcador inferior */}
                            <div className="absolute bottom-1 -translate-x-1/2 w-2.5 h-2.5 bg-rose-400 rotate-45 border border-white"></div>
                        </div>

                        {/* Playhead Dinâmico ao Reproduzir */}
                        {playheadPct !== null && (
                            <div
                                style={{ left: `${playheadPct}%` }}
                                className="absolute inset-y-0 -translate-x-1/2 w-0.5 bg-white shadow-[0_0_12px_#ffffff] z-40 pointer-events-none flex flex-col justify-end items-center"
                            >
                                <div className="mb-2 px-1.5 py-0.5 rounded bg-black/90 text-white font-mono text-[9px] font-black border border-white/50 shadow-md whitespace-nowrap">
                                    {currentPlaybackTime.toFixed(2)}s
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 3. Painéis de Precisão: Início e Fim Lado a Lado */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1">
                        {/* Painel do Início */}
                        <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block shadow-[0_0_6px_#34d399]"></span>
                                    Início da Frase
                                </span>
                                {prevSegment && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const snap = Number((Number(prevSegment.endTime || 0) + 0.01).toFixed(2));
                                            if (snap < modalEnd) setModalStart(snap);
                                        }}
                                        className="text-[9px] font-bold text-slate-400 hover:text-cyan-300 underline cursor-pointer"
                                        title={`Colar no fim da frase anterior (${Number(prevSegment.endTime).toFixed(2)}s)`}
                                    >
                                        Colar na Frase Anterior
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-xl border border-slate-700">
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max={modalEnd - 0.05}
                                        value={modalStart}
                                        onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            if (!isNaN(val) && val >= 0 && val < modalEnd) {
                                                setModalStart(Number(val.toFixed(2)));
                                            }
                                        }}
                                        className="w-16 bg-transparent text-center font-mono font-black text-sm text-emerald-400 outline-none"
                                    />
                                    <span className="text-xs font-mono text-slate-500">s</span>
                                </div>

                                <div className="flex items-center gap-1 flex-wrap">
                                    <button
                                        type="button"
                                        onClick={() => stepStart(-0.50)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Adiantar 0.5s"
                                    >
                                        -0.5s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepStart(-0.10)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Adiantar 0.1s"
                                    >
                                        -0.1s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepStart(-0.01)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Adiantar 0.01s (ajuste fino)"
                                    >
                                        -0.01s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepStart(0.01)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Atrasar 0.01s (ajuste fino)"
                                    >
                                        +0.01s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepStart(0.10)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Atrasar 0.1s"
                                    >
                                        +0.1s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepStart(0.50)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Atrasar 0.5s"
                                    >
                                        +0.5s
                                    </button>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    if (playAudioSegment) {
                                        playAudioSegment(modalStart, modalStart + 1.2, `preview-start-${sIdx}`);
                                    }
                                }}
                                className="mt-1 w-full py-1 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-800/80 font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-98"
                                title="Ouvir 1.2 segundos a partir do início para testar o corte"
                            >
                                <i className="fas fa-play text-[8px]"></i>
                                <span>Ouvir Ataque Inicial (1.2s)</span>
                            </button>
                        </div>

                        {/* Painel do Fim */}
                        <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-rose-400 inline-block shadow-[0_0_6px_#fb7185]"></span>
                                    Fim da Frase
                                </span>
                                {nextSegment && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const snap = Number((Number(nextSegment.startTime || 0) - 0.01).toFixed(2));
                                            if (snap > modalStart) setModalEnd(snap);
                                        }}
                                        className="text-[9px] font-bold text-slate-400 hover:text-cyan-300 underline cursor-pointer"
                                        title={`Colar no início da próxima frase (${Number(nextSegment.startTime).toFixed(2)}s)`}
                                    >
                                        Colar na Próxima Frase
                                    </button>
                                )}
                            </div>

                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-xl border border-slate-700">
                                    <input
                                        type="number"
                                        step="0.01"
                                        min={modalStart + 0.05}
                                        max={totalDuration}
                                        value={modalEnd}
                                        onChange={(e) => {
                                            const val = parseFloat(e.target.value);
                                            if (!isNaN(val) && val > modalStart && val <= totalDuration) {
                                                setModalEnd(Number(val.toFixed(2)));
                                            }
                                        }}
                                        className="w-16 bg-transparent text-center font-mono font-black text-sm text-rose-400 outline-none"
                                    />
                                    <span className="text-xs font-mono text-slate-500">s</span>
                                </div>

                                <div className="flex items-center gap-1 flex-wrap">
                                    <button
                                        type="button"
                                        onClick={() => stepEnd(-0.50)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Encurtar 0.5s"
                                    >
                                        -0.5s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepEnd(-0.10)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Encurtar 0.1s"
                                    >
                                        -0.1s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepEnd(-0.01)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Encurtar 0.01s (ajuste fino)"
                                    >
                                        -0.01s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepEnd(0.01)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Esticar 0.01s (ajuste fino)"
                                    >
                                        +0.01s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepEnd(0.10)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Esticar 0.1s"
                                    >
                                        +0.1s
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => stepEnd(0.50)}
                                        className="px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[9px] font-bold border border-slate-700 cursor-pointer active:scale-95"
                                        title="Esticar 0.5s"
                                    >
                                        +0.5s
                                    </button>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    if (playAudioSegment) {
                                        playAudioSegment(Math.max(modalStart, modalEnd - 1.2), modalEnd, `preview-end-${sIdx}`);
                                    }
                                }}
                                className="mt-1 w-full py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 text-rose-300 border border-rose-800/80 font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-98"
                                title="Ouvir os últimos 1.2 segundos para testar o final da frase"
                            >
                                <i className="fas fa-play text-[8px]"></i>
                                <span>Ouvir Cauda Final (1.2s)</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* 4. Rodapé do Modal com Ações */}
                <div className="flex items-center justify-between flex-wrap gap-2 px-4 sm:px-6 py-3.5 border-t border-slate-800 bg-slate-900/90 shrink-0">
                    <div className="flex items-center gap-2">
                        {/* Play/Stop Trecho Completo */}
                        <button
                            type="button"
                            onClick={() => {
                                if (isPlayingThis) {
                                    if (stopAllAudioPlayback) stopAllAudioPlayback();
                                } else if (playAudioSegment) {
                                    playAudioSegment(modalStart, modalEnd, `precision-phrase-${sIdx}`);
                                }
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-md ${
                                isPlayingThis
                                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30'
                                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30 active:scale-95'
                            }`}
                        >
                            <i className={`fas ${isPlayingThis ? 'fa-pause' : 'fa-play'} text-xs`}></i>
                            <span>{isPlayingThis ? 'Pausar' : `Ouvir Trecho (${phraseDuration.toFixed(2)}s)`}</span>
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                if (stopAllAudioPlayback) stopAllAudioPlayback();
                                onClose();
                            }}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                        >
                            Cancelar
                        </button>
                        <button
                            type="button"
                            onClick={handleApply}
                            className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
                        >
                            <i className="fas fa-check text-xs"></i>
                            <span>Atribuir Valores ({modalStart.toFixed(2)}s → {modalEnd.toFixed(2)}s)</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// AudioPlayerUI — Player customizado premium que compartilha o mesmo audioRef
// com playAudioSegment, garantindo UI sincronizada com o áudio real.
// ─────────────────────────────────────────────────────────────────────────────
const AudioPlayerUI = ({ 
    audioRef, 
    disabled = false, 
    chorusStart = 0, 
    chorusEnd = 0, 
    onChorusChange = null,
    minStart = 0,
    maxDuration = 40,
    selectedStartOffset = null
}) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(() => (chorusStart > 0 ? chorusStart : 0));
    const [duration, setDuration] = useState(0);
    const [isDragging, setIsDragging] = useState(null); // 'progress', 'chorus-block', 'chorus-start', 'chorus-end'
    const [dragChorus, setDragChorus] = useState(null);
    const barRef = useRef(null);

    // Refs para controle de arraste unificado (mouse e touch)
    const dragInfo = useRef({
        start: 0,
        end: 0,
        width: 40,
        clickRatio: 0,
        duration: 0,
        lastCalculated: null
    });

    const fmt = (s) => {
        if (!s || isNaN(s) || !isFinite(s)) return '0:00';
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60).toString().padStart(2, '0');
        return `${m}:${sec}`;
    };

    // Sincronizar posição inicial do marcador na UI quando o chorusStart mudar
    useEffect(() => {
        const audio = audioRef?.current;
        if (!audio) return;
        if (audio.paused && (audio.currentTime === 0 || (chorusStart > 0 && audio.currentTime < chorusStart && !audio._isExternalPlayback))) {
            if (chorusStart > 0) {
                setCurrentTime(chorusStart);
            }
        }
    }, [chorusStart, audioRef]);

    useEffect(() => {
        const audio = audioRef?.current;
        if (!audio) return;

        const onTime = () => { 
            if (!isDragging) {
                const cur = audio.currentTime;
                setCurrentTime(cur);

                // Execução estrita da área demarcada SOMENTE se a reprodução ativa for do próprio player de refrão
                if (audio._isChorusPreview && chorusEnd > chorusStart && cur >= chorusEnd) {
                    audio.pause();
                    audio.currentTime = chorusStart;
                    setCurrentTime(chorusStart);
                    setIsPlaying(false);
                    audio._isChorusPreview = false;
                }
            }
        };
        const onMeta = () => {
            const d = audio.duration || 0;
            if (d > 0 && isFinite(d)) {
                setDuration(d);
            }
            if (chorusStart > 0 && audio.paused && audio.currentTime === 0) {
                setCurrentTime(chorusStart);
            }
        };
        const onPlay = () => {
            setIsPlaying(true);
            document.querySelectorAll('audio').forEach(a => {
                if (a !== audio) a.pause();
            });
        };
        const onPause = () => {
            setIsPlaying(false);
        };
        const onEnded = () => {
            setIsPlaying(false);
            if (!audio._isChorusPreview) {
                const resetTime = (chorusEnd > chorusStart) ? chorusStart : 0;
                if (audio) audio.currentTime = resetTime;
                setCurrentTime(resetTime); 
                audio._isChorusPreview = false;
            }
        };

        audio.addEventListener('timeupdate', onTime);
        audio.addEventListener('loadedmetadata', onMeta);
        audio.addEventListener('durationchange', onMeta);
        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPause);
        audio.addEventListener('ended', onEnded);

        if (audio.duration && isFinite(audio.duration)) {
            setDuration(audio.duration);
        }
        setIsPlaying(!audio.paused);

        return () => {
            audio.removeEventListener('timeupdate', onTime);
            audio.removeEventListener('loadedmetadata', onMeta);
            audio.removeEventListener('durationchange', onMeta);
            audio.removeEventListener('play', onPlay);
            audio.removeEventListener('pause', onPause);
            audio.removeEventListener('ended', onEnded);
        };
    }, [audioRef, isDragging, chorusStart, chorusEnd]);

    const togglePlay = () => {
        if (disabled) return;
        const audio = audioRef?.current;
        if (!audio) return;
        
        if (audio.paused) {
            // Se houver card selecionado na métrica, toca continuamente a partir dele
            if (typeof selectedStartOffset === 'number' && selectedStartOffset >= 0) {
                audio.currentTime = selectedStartOffset;
                setCurrentTime(selectedStartOffset);
                audio._isChorusPreview = false;
                audio._isExternalPlayback = true;
            } else {
                const targetStart = dragChorus ? dragChorus.start : chorusStart;
                const targetEnd = dragChorus ? dragChorus.end : chorusEnd;
                const hasChorus = targetEnd > targetStart;
                if (hasChorus) {
                    // Se estiver fora da área demarcada ou no final dela, posiciona no início da área demarcada
                    if (audio.currentTime < targetStart || audio.currentTime >= (targetEnd - 0.3)) {
                        audio.currentTime = targetStart;
                        setCurrentTime(targetStart);
                    }
                    audio._isChorusPreview = true;
                } else {
                    if (audio.duration && audio.currentTime >= audio.duration - 0.5) {
                        audio.currentTime = 0;
                        setCurrentTime(0);
                    }
                    audio._isChorusPreview = false;
                }
            }
            audio.play().catch(e => console.warn('Erro ao reproduzir áudio:', e));
        } else {
            audio.pause();
        }
    };

    const seekTo = (ratio) => {
        if (disabled) return;
        const audio = audioRef?.current;
        if (!audio) return;
        
        const targetDuration = audio.duration && isFinite(audio.duration) ? audio.duration : duration;
        if (!targetDuration || targetDuration <= 0) return;

        const newTime = Math.max(0, Math.min(targetDuration, ratio * targetDuration));
        
        try {
            audio.currentTime = newTime;
            setCurrentTime(newTime);
        } catch (e) {
            console.error("Erro ao fazer seek", e);
        }
    };

    const getClientX = (e) => {
        if (e.touches && e.touches.length > 0) return e.touches[0].clientX;
        if (e.changedTouches && e.changedTouches.length > 0) return e.changedTouches[0].clientX;
        if (typeof e.clientX === 'number') return e.clientX;
        return 0;
    };

    const getBarRatioFromClientX = (clientX) => {
        const bar = barRef.current;
        if (!bar) return 0;
        const rect = bar.getBoundingClientRect();
        if (rect.width <= 0) return 0;
        return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    };

    const startDragging = (e, type) => {
        if (disabled) return;
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();

        const clientX = getClientX(e);
        const ratio = getBarRatioFromClientX(clientX);
        const effectiveDuration = (audioRef?.current?.duration && isFinite(audioRef.current.duration)) 
            ? audioRef.current.duration 
            : (duration > 0 ? duration : 180);

        const currentBlockWidth = (chorusEnd > chorusStart) ? (chorusEnd - chorusStart) : Math.min(maxDuration, 40);

        dragInfo.current = {
            type,
            start: chorusStart,
            end: chorusEnd,
            width: currentBlockWidth,
            clickRatio: ratio,
            duration: effectiveDuration,
            lastCalculated: { start: chorusStart, end: chorusEnd }
        };

        setIsDragging(type);

        if (type === 'progress') {
            seekTo(ratio);
        }
    };

    // Gerenciador centralizado de arraste com limpeza automática garantida
    useEffect(() => {
        if (!isDragging) return;

        const handleMove = (ev) => {
            if (ev.cancelable) ev.preventDefault();
            const moveX = getClientX(ev);
            const r = getBarRatioFromClientX(moveX);
            const dur = dragInfo.current.duration;
            const type = dragInfo.current.type || isDragging;

            if (type === 'progress') {
                seekTo(r);
            } else if (onChorusChange && dur > 0) {
                const deltaRatio = r - dragInfo.current.clickRatio;
                const deltaTime = deltaRatio * dur;
                const blockWidth = dragInfo.current.width;

                let newStart = dragInfo.current.start;
                let newEnd = dragInfo.current.end;

                if (type === 'chorus-block' || type === 'chorus') {
                    newStart = dragInfo.current.start + deltaTime;
                    newEnd = newStart + blockWidth;

                    // Clamping
                    if (newStart < 0) {
                        newStart = 0;
                        newEnd = Math.min(dur, blockWidth);
                    }
                    if (newEnd > dur) {
                        newEnd = dur;
                        newStart = Math.max(0, dur - blockWidth);
                    }
                } else if (type === 'chorus-start') {
                    newStart = Math.max(0, Math.min(dragInfo.current.end - 5, dragInfo.current.start + deltaTime));
                    if (dragInfo.current.end - newStart > maxDuration) {
                        newStart = dragInfo.current.end - maxDuration;
                    }
                    newEnd = dragInfo.current.end;
                } else if (type === 'chorus-end') {
                    newEnd = Math.min(dur, Math.max(dragInfo.current.start + 5, dragInfo.current.end + deltaTime));
                    if (newEnd - dragInfo.current.start > maxDuration) {
                        newEnd = dragInfo.current.start + maxDuration;
                    }
                    newStart = dragInfo.current.start;
                }

                const clampedStart = Math.round(newStart);
                const clampedEnd = Math.round(newEnd);
                dragInfo.current.lastCalculated = { start: clampedStart, end: clampedEnd };
                setDragChorus({ start: clampedStart, end: clampedEnd });
            }
        };

        const handleEnd = () => {
            dragInfo.current.type = null;
            setIsDragging(null);

            const finalChorus = dragInfo.current.lastCalculated;
            setDragChorus(null);

            if (finalChorus && onChorusChange) {
                onChorusChange(finalChorus);
                if (audioRef?.current) {
                    try {
                        audioRef.current.currentTime = finalChorus.start;
                        setCurrentTime(finalChorus.start);
                    } catch (_) {}
                }
            }
        };

        window.addEventListener('mousemove', handleMove);
        window.addEventListener('mouseup', handleEnd);
        window.addEventListener('touchmove', handleMove, { passive: false });
        window.addEventListener('touchend', handleEnd);
        window.addEventListener('touchcancel', handleEnd);
        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleEnd);
        window.addEventListener('pointercancel', handleEnd);

        return () => {
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleEnd);
            window.removeEventListener('touchmove', handleMove);
            window.removeEventListener('touchend', handleEnd);
            window.removeEventListener('touchcancel', handleEnd);
            window.removeEventListener('pointermove', handleMove);
            window.removeEventListener('pointerup', handleEnd);
            window.removeEventListener('pointercancel', handleEnd);
        };
    }, [isDragging, duration, chorusStart, chorusEnd, onChorusChange]);

    const activeChorusStart = dragChorus ? dragChorus.start : chorusStart;
    const activeChorusEnd   = dragChorus ? dragChorus.end : chorusEnd;
    const effectiveDur = duration > 0 ? duration : (activeChorusEnd > 0 ? activeChorusEnd + 30 : 100);
    const progress = effectiveDur > 0 ? (currentTime / effectiveDur) * 100 : 0;
    const startPos = effectiveDur > 0 ? (activeChorusStart / effectiveDur) * 100 : 0;
    const endPos   = effectiveDur > 0 ? (activeChorusEnd / effectiveDur) * 100 : 100;

    return (
        <div className="w-full flex flex-col gap-1.5 min-w-0">
            <div className={`flex items-center gap-2 sm:gap-4 w-full min-w-0 select-none pr-2 ${disabled ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
                {/* Botão Play/Pause estilo Premium */}
                <div className="relative group/btn shrink-0">
                    <div className="absolute inset-0 bg-indigo-500 rounded-full blur-md opacity-20 group-hover/btn:opacity-40 transition-opacity"></div>
                    <button
                        type="button"
                        onClick={togglePlay}
                        disabled={disabled}
                        className="relative w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-xl shadow-indigo-200/50 hover:shadow-indigo-300/50 hover:scale-105 active:scale-95 transition-all duration-200 z-10 cursor-pointer"
                    >
                        <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'} text-xs ${!isPlaying ? 'ml-0.5' : ''}`} />
                    </button>
                </div>

                {/* Tempo atual */}
                <span className="text-[10px] font-mono font-black text-slate-700 w-9 text-right tabular-nums shrink-0">
                    {fmt(currentTime)}
                </span>

                {/* Barra de Progresso + Seletor de Refrão */}
                <div
                    ref={barRef}
                    onMouseDown={(e) => startDragging(e, 'progress')}
                    onTouchStart={(e) => startDragging(e, 'progress')}
                    onPointerDown={(e) => startDragging(e, 'progress')}
                    className="flex-1 min-w-0 h-2.5 bg-slate-200/80 rounded-full relative cursor-pointer touch-none"
                >
                    {/* Segmento do Refrão (Gradiente - Draggable como bloco) */}
                    <div 
                        onMouseDown={(e) => startDragging(e, 'chorus-block')}
                        onTouchStart={(e) => startDragging(e, 'chorus-block')}
                        onPointerDown={(e) => startDragging(e, 'chorus-block')}
                        className="absolute h-full rounded-full shadow-[0_0_8px_rgba(99,102,241,0.3)] transition-all duration-75 cursor-grab active:cursor-grabbing flex items-center justify-center overflow-visible touch-none z-10 bg-gradient-to-r from-indigo-500 to-purple-500"
                        style={{ left: `${startPos}%`, width: `${Math.max(2, endPos - startPos)}%` }}
                    >
                        {/* Label de Duração (Tooltip fixo) */}
                        {onChorusChange && (
                            <div className="absolute -top-7 left-1/2 -translate-x-1/2 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-lg pointer-events-none whitespace-nowrap z-30 flex items-center gap-1 bg-slate-800 shadow-slate-200/50">
                                <span>{Math.round(activeChorusEnd - activeChorusStart)}s ({fmt(activeChorusStart)})</span>
                                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rotate-45 bg-slate-800"></div>
                            </div>
                        )}
                    </div>

                    {/* Marcador de Playback (Linha Branca) */}
                    <div 
                        className="absolute top-0 bottom-0 w-1 bg-white shadow-md z-10 transition-all duration-100 pointer-events-none rounded-full"
                        style={{ left: `${progress}%` }}
                    />

                    {/* Handle Início (Bolinha Branca com borda Índigo) */}
                    {onChorusChange && (
                        <div 
                            onMouseDown={(e) => startDragging(e, 'chorus-start')}
                            onTouchStart={(e) => startDragging(e, 'chorus-start')}
                            onPointerDown={(e) => startDragging(e, 'chorus-start')}
                            className="absolute top-1/2 -translate-y-1/2 -ml-3.5 w-7 h-7 sm:w-6 sm:h-6 bg-white border-[3px] border-indigo-500 shadow-lg shadow-indigo-200/50 rounded-full cursor-ew-resize hover:scale-110 active:scale-125 transition-transform z-20 touch-none flex items-center justify-center"
                            style={{ left: `${startPos}%` }}
                        >
                            <div className="w-1.5 h-1.5 rounded-full pointer-events-none bg-indigo-500" />
                        </div>
                    )}

                    {/* Handle Fim (Bolinha Branca com borda Roxa) */}
                    {onChorusChange && (
                        <div 
                            onMouseDown={(e) => startDragging(e, 'chorus-end')}
                            onTouchStart={(e) => startDragging(e, 'chorus-end')}
                            onPointerDown={(e) => startDragging(e, 'chorus-end')}
                            className="absolute top-1/2 -translate-y-1/2 -ml-3.5 w-7 h-7 sm:w-6 sm:h-6 bg-white border-[3px] border-purple-600 rounded-full shadow-lg shadow-purple-200/50 cursor-ew-resize hover:scale-110 active:scale-125 transition-transform z-20 touch-none flex items-center justify-center"
                            style={{ left: `${endPos}%` }}
                        >
                            <div className="w-1.5 h-1.5 bg-purple-600 rounded-full pointer-events-none" />
                        </div>
                    )}
                </div>

                {/* Tempo Total */}
                <span className="text-[10px] font-mono font-black text-slate-400 w-9 tabular-nums shrink-0">
                    {fmt(duration)}
                </span>
            </div>

            {/* Alerta contextual quando o refrão iniciar abaixo do mínimo */}
            {onChorusChange && chorusStart < minStart && (
                <div className="flex items-center gap-2 bg-amber-50/90 border border-amber-200 text-amber-800 px-3 py-1.5 rounded-xl text-[11px] font-semibold animate-in fade-in">
                    <i className="fas fa-triangle-exclamation text-amber-500 text-xs shrink-0"></i>
                    <span>
                        O refrão está iniciando em <strong>{fmt(chorusStart)}</strong>. Por favor, ajuste o marcador de início para a posição correta (a partir de <strong>00:{String(minStart).padStart(2,'0')}</strong>).
                    </span>
                </div>
            )}
        </div>
    );
};

const vocalGenderConfig = [
    { name: 'Masculina', icon: 'fas fa-mars' },
    { name: 'Feminina', icon: 'fas fa-venus' },
    { name: 'Dueto', icon: 'fas fa-user-friends' },
    { name: 'Grupo', icon: 'fas fa-users' },
    { name: 'Coral', icon: 'fas fa-people-group' },
    { name: 'Infantil', icon: 'fas fa-child' },
    { name: 'Falada', icon: 'fas fa-comment-dots' }
];

export default function Create({ categories, settings, music }) {

    const { auth } = usePage().props;
    const isAdmin = ['admin', 'super-admin'].includes(auth?.activeRole)
        || (Array.isArray(auth?.availableRoles) && auth.availableRoles.some(r => ['admin', 'super-admin'].includes(r.slug)))
        || auth?.user?.role === 'admin'
        || auth?.user?.role === 'super-admin'
        || !!auth?.user?.is_admin;
    const [isExpanded, setIsExpanded] = useState(() => {
        try {
            return localStorage.getItem('compositortop_music_form_expanded') === 'true';
        } catch {
            return false;
        }
    });

    const toggleExpanded = () => {
        setIsExpanded(prev => {
            const next = !prev;
            try {
                localStorage.setItem('compositortop_music_form_expanded', String(next));
            } catch {}
            return next;
        });
    };
    const [activeSection, setActiveSection] = useState(() => {
        if (music?.id) {
            try {
                const saved = localStorage.getItem(`music_last_section_${music.id}`);
                const validSections = ['licensing', 'basic', 'authorship', 'audio', 'design'];
                if (saved && validSections.includes(saved)) {
                    return saved;
                }
            } catch(e) {}
        }
        return 'licensing';
    });
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [unregisteredComposersList, setUnregisteredComposersList] = useState([]);
    const [previews, setPreviews] = useState({
        cover: music?.cover_image_url || null,
        audio: music?.audio_file_url || null,
        preGuia: music?.pre_guia_file_url || null,
        playback: music?.playback_file_url || null
    });
    const [isCoverLoaded, setIsCoverLoaded] = useState(false);

    const [parentSearch, setParentSearch] = useState('');
    const [showParentDropdown, setShowParentDropdown] = useState(false);
    const [tempSubgenres, setTempSubgenres] = useState([]);
    const [addedGenreGroups, setAddedGenreGroups] = useState([]);
    const [availableSubgenres, setAvailableSubgenres] = useState([]);
    const [loadingSubgenres, setLoadingSubgenres] = useState(false);
    const [parentCategoryId, setParentCategoryId] = useState('');
    const [subSearch, setSubSearch] = useState('');
    const [activeParentIndex, setActiveParentIndex] = useState(-1);
    const [activeSubIndex, setActiveSubIndex] = useState(-1);

    // Estados de Validação Técnica
    const parsedMetadata = (() => {
        if (!music?.metadata) return null;
        if (typeof music.metadata === 'string') {
            try { return JSON.parse(music.metadata); } catch(e) { return null; }
        }
        return music.metadata;
    })();

    const [licensingConfirmed, setLicensingConfirmed] = useState(() => {
        if (music?.status === 'published') return true;
        if (parsedMetadata?.licensing_confirmed) return true;
        if (music?.has_exclusive_license !== null && music?.has_exclusive_license !== undefined) return true;
        const savedSection = music?.id ? localStorage.getItem(`music_last_section_${music.id}`) : localStorage.getItem('music_last_section_new');
        if (savedSection && savedSection !== 'licensing') return true;
        const storageKey = music?.id ? `music_licensing_confirmed_${music.id}` : 'music_licensing_confirmed_new';
        if (localStorage.getItem(storageKey) === 'true') return true;
        return false;
    });

    const [authorshipConfirmed, setAuthorshipConfirmed] = useState(() => {
        if (music?.status === 'published') return true;
        if (parsedMetadata?.authorship_confirmed) return true;
        // Se a obra já foi salva no banco e possui compositores cadastrados
        if (music?.id && music?.composers) {
            try {
                const cList = typeof music.composers === 'string' ? JSON.parse(music.composers) : music.composers;
                if (Array.isArray(cList) && cList.length > 0) return true;
            } catch(e) {}
        }
        // Se a última seção salva em localStorage for posterior a autoria ('audio' ou 'design'), o usuário já passou por autoria
        const savedSection = music?.id ? localStorage.getItem(`music_last_section_${music.id}`) : localStorage.getItem('music_last_section_new');
        if (savedSection === 'audio' || savedSection === 'design') return true;
        // Se foi confirmado no localStorage
        const storageKey = music?.id ? `music_authorship_confirmed_${music.id}` : 'music_authorship_confirmed_new';
        if (localStorage.getItem(storageKey) === 'true') return true;
        return false;
    });

    const [validation, setValidation] = useState(() => {
        const persisted = parsedMetadata?.validation;
        const initSlot = (field, file) => {
            const slotState = persisted?.[field];
            if (file) {
                if (music?.id || !slotState || slotState.status === 'loading' || slotState.status === 'pending') {
                    return { status: 'success', results: { success: true, ...(slotState?.results || {}) } };
                }
                return slotState;
            }
            return { status: 'pending', results: null };
        };

        return {
            preGuia: initSlot('preGuia', music?.pre_guia_file),
            playback: initSlot('playback', music?.playback_file),
            audio: initSlot('audio', music?.audio_file)
        };
    });

    const [analyzing, setAnalyzing] = useState({
        preGuia: false,
        playback: false,
        audio: false
    });

    const [uploadProgress, setUploadProgress] = useState({
        preGuia: 0,
        playback: 0,
        audio: 0
    });

    const [dragOverSlot, setDragOverSlot] = useState(null); // 'pre_guia_file' | 'playback_file' | 'audio_file' | null
    const dragCounters = useRef({ pre_guia_file: 0, playback_file: 0, audio_file: 0 });

    const [activeTransTab, setActiveTransTab] = useState('words');
    const [transcriptionVersion, setTranscriptionVersion] = useState(0); // incrementa a cada transcrição concluída → força re-render das abas
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [transcriptionData, setTranscriptionData] = useState(() => {
        if (parsedMetadata?.transcription && Array.isArray(parsedMetadata.transcription) && parsedMetadata.transcription.length > 0) {
            return parsedMetadata.transcription;
        }
        return null;
    });
    const [preGuiaTranscript, setPreGuiaTranscript] = useState(parsedMetadata?.pre_guia_transcript || null);
    const [duplicityWarning, setDuplicityWarning] = useState(music?.status === 'revision_pending' || parsedMetadata?.duplicity_detected || false);
    const [maxSimilarity, setMaxSimilarity] = useState(parsedMetadata?.max_similarity_percent || 0);
    const [playingId, setPlayingId] = useState(null); // 'phrase-{idx}' ou 'word-{sIdx}-{wIdx}'
    // ─── Histórico de transcrições ─────────────────────────────────────────────
    const [transcriptionHistory, setTranscriptionHistory] = useState([]);
    const [showHistoryPanel, setShowHistoryPanel] = useState(false);
    const [historyCompareEntry, setHistoryCompareEntry] = useState(null); // entrada do histórico para comparar
    const [historyLoading, setHistoryLoading] = useState(false);
    // ──────────────────────────────────────────────────────────────────────────
    const [maximizedTimingSegment, setMaximizedTimingSegment] = useState(null);
    const [precisionTimingSegmentIndex, setPrecisionTimingSegmentIndex] = useState(null);
    const [copiedSegmentTiming, setCopiedSegmentTiming] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = sessionStorage.getItem('composer_copied_segment_timing');
                return saved ? JSON.parse(saved) : null;
            } catch (e) {
                return null;
            }
        }
        return null;
    });
    const [timingTimelineMode, setTimingTimelineMode] = useState('both'); // 'both' (ambas para comparar) | 'waveform' (opção 2 nova) | 'classic' (opção 1 clássica)
    const [currentPlaybackTime, setCurrentPlaybackTime] = useState(0);
    const [isAnyAudioPlaying, setIsAnyAudioPlaying] = useState(false);
    const playbackAnimFrameRef = useRef(null);
    const [saveStatus, setSaveStatus] = useState('idle'); // 'idle', 'saving', 'saved', 'error'
    const [headerIsVisible, setHeaderIsVisible] = useState(true);
    const [lastSection, setLastSection] = useState(null);
    const headerRef = useRef(null);
    const lastSavedData = useRef(null);
    const lastSavedFiles = useRef({
        pre_guia_file: null,
        audio_file: null,
        playback_file: null,
        cover_image: null
    });
    const [musicId, setMusicId] = useState(music?.id || null);
    const [localOriginalNames, setLocalOriginalNames] = useState({});

    // Fechar modal maximizado com ESC e travar scroll da página
    useEffect(() => {
        if (maximizedTimingSegment === null) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setMaximizedTimingSegment(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = originalOverflow;
            if (stopAllAudioPlaybackRef.current) {
                stopAllAudioPlaybackRef.current();
            }
        };
    }, [maximizedTimingSegment]);

    // Backup da pré-guia existente para permitir reversão limpa caso o usuário rejeite a divergência
    const backupPreGuiaRef = useRef({
        file: music?.pre_guia_file || null,
        preview: music?.pre_guia_file_url || null,
        name: music?.metadata?.original_names?.pre_guia_file || '',
        transcript: parsedMetadata?.pre_guia_transcript || null,
        validation: null
    });
    const isPreGuiaPendingDecisionRef = useRef(false);
    const divergenceAcceptedRef = useRef(false);
    
    const phrasesScrollContainerRef = useRef(null);
    const phrasesTab2ScrollContainerRef = useRef(null);
    const fullLyricsScrollRef = useRef(null);
    const fullLyricsInnerRef = useRef(null);
    const activePhraseIndexRef = useRef(-1);
    const [fullLyricsMode, setFullLyricsMode] = useState('karaoke'); // 'karaoke' ou 'edit'
    const [continuousPhrasePlay, setContinuousPhrasePlay] = useState(false); // Execução sucessiva/contínua na aba Por Frase
    
    // States do Karaokê Profissional & Avaliação Vocal
    const [karaokeAudioMode, setKaraokeAudioMode] = useState('guide'); // 'guide' (com voz) ou 'playback' (sem voz)
    const [isVocalEvalActive, setIsVocalEvalActive] = useState(false);
    const [vocalLiveFeedback, setVocalLiveFeedback] = useState(null); // { text, color, note, energy }
    const [vocalScoreSummary, setVocalScoreSummary] = useState(null); // { totalScore, rhythmScore, pitchScore, hits, totalWords, isSaving, saved }
    const [isVocalScoreModalOpen, setIsVocalScoreModalOpen] = useState(false);
    const micStreamRef = useRef(null);
    const micAudioContextRef = useRef(null);
    const micAnalyserRef = useRef(null);
    const vocalSessionHitsRef = useRef({ hits: 0, offbeat: 0, totalDetected: 0, lastEvaluatedWordKey: '' });
    
    // States do Modal de Gerar Capa com IA
    const [isValidateLyricsModalOpen, setIsValidateLyricsModalOpen] = useState(false);
    const [isCoverAiModalOpen, setIsCoverAiModalOpen] = useState(false);
    const [isGeneratingCoverAi, setIsGeneratingCoverAi] = useState(false);
    const [coverPrompt, setCoverPrompt] = useState('');
    const [includeCoverProfilePhoto, setIncludeCoverProfilePhoto] = useState(false);
    const [includeCoverLyrics, setIncludeCoverLyrics] = useState(false);
    const [coverCustomImages, setCoverCustomImages] = useState([]);
    const [isLicensingTextExpanded, setIsLicensingTextExpanded] = useState(false);
    const aiCoverCost = settings?.ai_cover_cost || 1;
    
    const getInitialTranscriptionFileId = () => {
        if (parsedMetadata?.transcription && Array.isArray(parsedMetadata.transcription) && parsedMetadata.transcription.length > 0) {
            const f = music?.audio_file || music?.pre_guia_file;
            return f || null;
        }
        return null;
    };
    const transcriptionAttemptedForRef = useRef(getInitialTranscriptionFileId());

    // Guard para evitar que o efeito de `is_instrumental` dispare no mount inicial (edição)
    const isInstrumentalMountRef = useRef(true);


    // Refs estáveis para os players de áudio persistentes (nunca desmontados)
    const audioRef = useRef(null);
    const preGuiaRef = useRef(null);
    const playbackRef = useRef(null);

    const dropdownRef = useRef(null);
    const subDropdownRef = useRef(null);
    const phraseStartClickTimerRef = useRef(null);
    const lastPhraseStartClickTimeRef = useRef({ idx: -1, time: 0 });
    const phraseEndClickTimerRef = useRef(null);
    const lastPhraseEndClickTimeRef = useRef({ idx: -1, time: 0 });
    const wordStartClickTimerRef = useRef(null);
    const lastWordStartClickTimeRef = useRef({ sIdx: -1, wIdx: -1, time: 0, origStart: 0, origEnd: 0 });
    const wordEndClickTimerRef = useRef(null);
    const lastWordEndClickTimeRef = useRef({ sIdx: -1, wIdx: -1, time: 0 });

    // Defesas para configurações
    const safeSettings = {
        chorus_min_start: Number(settings?.chorus_min_start ?? 0),
        chorus_max_duration: settings?.chorus_max_duration ?? 40,
        max_genres: settings?.max_genres ?? 3,
        transcribe_cost: settings?.transcribe_cost ?? 2,
        registration_rules: settings?.registration_rules ?? 'Siga as regras da plataforma.',
        registration_subtitle: settings?.registration_subtitle ?? 'Revise o termo para garantir a aprovação de sua obra.',
        registration_cost: settings?.registration_cost ?? 0,
        maintenance_cost: settings?.maintenance_cost ?? 0,
        registration_term_type: settings?.registration_term_type ?? 'termo',
        registration_term_title: settings?.registration_term_title ?? 'Termo de Cadastramento de Músicas',
        registration_term_version: settings?.registration_term_version ?? '1.0',
        registration_term_key: settings?.registration_term_key ?? 'TERMO_DE_CADASTRAMENTO_DE_MUSICAS',
    };

    const { data, setData, post, processing, errors, reset, patch, transform } = useForm({
        id: music?.id || null,
        title: music?.title || '',
        is_instrumental: music?.is_instrumental ?? false,
        category_ids: music?.categories?.map(c => c.id) || [],
        external_releases_count: music?.external_releases_count || 0,
        track_type: music?.track_type || 'produzida',
        has_exclusive_license: (() => {
            if (music?.status === 'published') return Boolean(music.has_exclusive_license);
            if (parsedMetadata?.licensing_confirmed) return Boolean(music?.has_exclusive_license);
            return null;
        })(),
        exclusive_license_expiration: music?.exclusive_license_expiration ? music.exclusive_license_expiration.split(' ')[0].split('T')[0] : '',
        audio_file: music?.audio_file || null, // Strings com o basename podem ser injetadas aqui
        pre_guia_file: music?.pre_guia_file || null,
        playback_file: music?.playback_file || null,
        cover_image: music?.cover_image || null,
        lyrics: music?.lyrics || '',
        vocal_genders: parsedMetadata?.vocal_genders || [],
        composers: (() => {
            let list = [];
            try { 
                list = typeof music?.composers === 'string' ? JSON.parse(music.composers) : (music?.composers || []);
            } catch(e) { 
                list = [];
            }
            if (!list || !Array.isArray(list) || list.length === 0) {
                list = [{ id: auth.user.id, name: auth.user.nome_artistico || auth.user.name, share: 100, photo: auth.user.photo_url || auth.user.photo || null }];
            }
            const isEqual = music?.equal_shares !== undefined ? !!music.equal_shares : true;
            if (isEqual && list.length > 0) {
                const count = list.length;
                if (count === 1) {
                    list = [{ ...list[0], share: 100.00 }];
                } else {
                    const baseShare = Math.floor((100 / count) * 100) / 100;
                    const totalInitialCents = Math.round(baseShare * 100) * count;
                    const residualCents = 10000 - totalInitialCents;
                    list = list.map((c, i) => {
                        const shareVal = (i < residualCents)
                            ? Number(((baseShare * 100 + 1) / 100).toFixed(2))
                            : Number(baseShare.toFixed(2));
                        return { ...c, share: shareVal };
                    });
                }
            }
            return list;
        })(),
        equal_shares: music?.equal_shares !== undefined ? !!music.equal_shares : true,
        chorus_settings: (() => {
            const minStartVal = Math.max(0, Number(safeSettings.chorus_min_start) || 0);
            const defaultSettings = {
                pre: { start: minStartVal, end: minStartVal + safeSettings.chorus_max_duration },
                prod: { start: minStartVal, end: minStartVal + safeSettings.chorus_max_duration }
            };
            if (!music?.chorus_settings) return defaultSettings;
            try {
                const parsed = typeof music.chorus_settings === 'string' ? JSON.parse(music.chorus_settings) : music.chorus_settings;
                return parsed && parsed.pre && parsed.prod ? parsed : defaultSettings;
            } catch(e) {
                return defaultSettings;
            }
        })()
    });

    const validationRef = useRef(validation);
    validationRef.current = validation;

    const preGuiaTranscriptRef = useRef(preGuiaTranscript);
    preGuiaTranscriptRef.current = preGuiaTranscript;

    const dataRef = useRef(data);
    dataRef.current = data;

    const transcriptionDataRef = useRef(transcriptionData);
    transcriptionDataRef.current = transcriptionData;

    // ─────────────────────────────────────────────────────────────────────────
    // DSP & Web Audio API: Áudio 100% em Memória (RAM)
    // Mantém o PCM decodificado integralmente em memória para manipulações
    // instantâneas de palavras/frases, evitando acesso direto ao arquivo e
    // eliminando qualquer reset para 0:00 no HTML5 Audio.
    // ─────────────────────────────────────────────────────────────────────────
    const audioBufferCacheRef = useRef(null);
    const audioBufferPromiseRef = useRef(null);
    const currentAudioIdentifierRef = useRef(null);
    const webAudioCtxRef = useRef(null);
    const webAudioSourceRef = useRef(null);
    const webAudioEndTimeoutRef = useRef(null);
    const stopAllAudioPlaybackRef = useRef(null);

    const getWebAudioCtx = useCallback(() => {
        const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
        if (!webAudioCtxRef.current || webAudioCtxRef.current.state === 'closed') {
            webAudioCtxRef.current = new AudioCtxClass();
        }
        return webAudioCtxRef.current;
    }, []);

    const getAudioIdentifier = useCallback(() => {
        if (data.audio_file instanceof File) {
            return `file-${data.audio_file.name}-${data.audio_file.size}-${data.audio_file.lastModified}`;
        }
        if (previews.audio) {
            return `preview-${previews.audio}`;
        }
        if (typeof data.audio_file === 'string' && data.audio_file.length > 0) {
            return `url-${data.audio_file}`;
        }
        if (audioRef.current?.src) {
            return `audiosrc-${audioRef.current.src}`;
        }
        if (preGuiaRef.current?.src) {
            return `preguiasrc-${preGuiaRef.current.src}`;
        }
        return null;
    }, [data.audio_file, previews.audio]);

    const getDecodedAudioBuffer = useCallback(async () => {
        // Se já temos o buffer carregado e válido em memória (RAM), retorna imediatamente
        if (audioBufferCacheRef.current) {
            return audioBufferCacheRef.current;
        }
        if (audioBufferPromiseRef.current) {
            return audioBufferPromiseRef.current;
        }

        // Determinação segura da fonte de áudio:
        // Prioriza File/Blob local ou previews.audio (URL blob válida)
        let audioSrc = null;
        if (data.audio_file instanceof File || data.audio_file instanceof Blob) {
            audioSrc = URL.createObjectURL(data.audio_file);
        } else if (previews.audio) {
            audioSrc = previews.audio;
        } else if (typeof data.audio_file === 'string' && data.audio_file.trim().length > 0) {
            const raw = data.audio_file.trim();
            if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('blob:') || raw.startsWith('/')) {
                audioSrc = raw;
            } else {
                audioSrc = `/storage/${raw}`;
            }
        } else if (audioRef.current?.src) {
            audioSrc = audioRef.current.src;
        } else if (preGuiaRef.current?.src) {
            audioSrc = preGuiaRef.current.src;
        }

        if (!audioSrc) {
            throw new Error('Nenhum áudio carregado para decodificação em memória.');
        }

        audioBufferPromiseRef.current = (async () => {
            try {
                const response = await fetch(audioSrc);
                if (!response.ok) {
                    throw new Error(`Erro ao baixar áudio: ${response.statusText}`);
                }
                const arrayBuffer = await response.arrayBuffer();
                const ctx = getWebAudioCtx();
                const decoded = await new Promise((resolve, reject) => {
                    const res = ctx.decodeAudioData(arrayBuffer, resolve, reject);
                    if (res && typeof res.then === 'function') {
                        res.then(resolve).catch(reject);
                    }
                });
                audioBufferCacheRef.current = decoded;
                currentAudioIdentifierRef.current = getAudioIdentifier();
                return decoded;
            } finally {
                audioBufferPromiseRef.current = null;
            }
        })();

        return audioBufferPromiseRef.current;
    }, [data.audio_file, previews.audio, getWebAudioCtx, getAudioIdentifier]);

    // Pré-carregamento imediato do áudio na memória RAM.
    // NUNCA descarta o buffer já decodificado se o áudio não foi substituído por outro arquivo!
    useEffect(() => {
        const newId = getAudioIdentifier();
        if (!newId) return;

        // Se o usuário fez upload de um NOVO arquivo com identificador diferente:
        if (currentAudioIdentifierRef.current && currentAudioIdentifierRef.current !== newId && data.audio_file instanceof File) {
            audioBufferCacheRef.current = null;
            audioBufferPromiseRef.current = null;
            currentAudioIdentifierRef.current = newId;
            getDecodedAudioBuffer().catch(() => {});
        } else if (!audioBufferCacheRef.current && !audioBufferPromiseRef.current) {
            // Carregamento inicial único
            currentAudioIdentifierRef.current = newId;
            getDecodedAudioBuffer().catch(() => {});
        }
    }, [getAudioIdentifier, getDecodedAudioBuffer, data.audio_file]);

    // 1. Todas as palavras cronológicas do modo "Por Palavra" (com seus timings exatos e durações)
    const allSyncedWords = useMemo(() => {
        if (!transcriptionData || !Array.isArray(transcriptionData)) return [];
        const wordsList = [];
        transcriptionData.forEach(segment => {
            if (segment.words && Array.isArray(segment.words) && segment.words.length > 0) {
                segment.words.forEach(w => {
                    wordsList.push({
                        text: w.text || w.word || '',
                        start: Number(w.start || 0),
                        end: Number(w.end || 0),
                        confidence: w.confidence ?? 1.0
                    });
                });
            } else if (segment.text && segment.text.trim().length > 0) {
                const segWords = segment.text.trim().split(/\s+/);
                const segStart = Number(segment.startTime || 0);
                const segEnd = Number(segment.endTime || (segStart + 2));
                const segDur = Math.max(0.1, segEnd - segStart);
                const step = segDur / Math.max(1, segWords.length);
                segWords.forEach((wordText, idx) => {
                    wordsList.push({
                        text: wordText,
                        start: Number((segStart + idx * step).toFixed(2)),
                        end: Number((segStart + (idx + 1) * step).toFixed(2)),
                        confidence: segment.confidence ?? 1.0
                    });
                });
            }
        });
        return wordsList;
    }, [transcriptionData]);

    // 2. Estrutura a Letra Completa em Linhas/Versos com base no texto editado e normatizado,
    // obtendo a duração/timing individual de cada palavra a partir de allSyncedWords
    const structuredFullLyrics = useMemo(() => {
        const currentLyricsText = data?.lyrics ?? (transcriptionData ? normalizeLyricsByUppercase(transcriptionData.map(s => s.text.trim()).join(' '), data?.title, data?.composers) : '');
        if (!currentLyricsText || typeof currentLyricsText !== 'string' || !currentLyricsText.trim()) {
            return [];
        }

        const lines = currentLyricsText.split(/\r?\n/);
        let wordIndexCursor = 0;
        const result = [];

        lines.forEach((rawLine, lineIdx) => {
            const trimmed = rawLine.trim();
            if (!trimmed) {
                // Linha vazia de separação de estrofe
                result.push({
                    lineIndex: lineIdx,
                    isEmpty: true,
                    text: '',
                    words: [],
                    startTime: 0,
                    endTime: 0
                });
                return;
            }

            const tokens = trimmed.split(/\s+/).filter(t => t.length > 0);
            const lineWords = [];

            tokens.forEach((token) => {
                let synced = null;
                if (wordIndexCursor < allSyncedWords.length) {
                    synced = allSyncedWords[wordIndexCursor];
                    wordIndexCursor++;
                }

                lineWords.push({
                    text: token,
                    start: synced ? synced.start : 0,
                    end: synced ? synced.end : 0,
                    confidence: synced ? synced.confidence : 1.0,
                    syncedIdx: wordIndexCursor - 1
                });
            });

            const lineStart = lineWords.length > 0 ? lineWords[0].start : 0;
            const lineEnd = lineWords.length > 0 ? lineWords[lineWords.length - 1].end : 0;

            result.push({
                lineIndex: lineIdx,
                isEmpty: false,
                text: trimmed,
                words: lineWords,
                startTime: lineStart,
                endTime: lineEnd
            });
        });

        return result;
    }, [data?.lyrics, transcriptionData, allSyncedWords]);

    // Função utilitária para centralizar o elemento ativo exatamente no meio do seu container de scroll interno (sem saltos de página)
    const scrollToCenterCard = useCallback((containerEl, targetCardEl) => {
        if (!containerEl || !targetCardEl) return;
        const containerRect = containerEl.getBoundingClientRect();
        const cardRect = targetCardEl.getBoundingClientRect();
        const relativeTop = cardRect.top - containerRect.top;
        const targetScrollTop = containerEl.scrollTop + relativeTop - (containerEl.clientHeight / 2) + (cardRect.height / 2);
        
        containerEl.scrollTo({
            top: Math.max(0, targetScrollTop),
            behavior: 'smooth'
        });
    }, []);

    // Resetar índice ativo ao trocar de aba para reposicionar imediatamente o card ativo
    useEffect(() => {
        activePhraseIndexRef.current = -1;
    }, [activeTransTab]);

    // Auto-Scroll Suave para o Card da Frase ou Linha da Letra Completa que está tocando
    useEffect(() => {
        if (!isAnyAudioPlaying) {
            activePhraseIndexRef.current = -1;
            return;
        }

        if (activeTransTab === 'words') {
            if (transcriptionData && transcriptionData.length > 0) {
                const currentIdx = transcriptionData.findIndex((segment, idx) => {
                    const nextSeg = transcriptionData[idx + 1];
                    const end = nextSeg ? Number(nextSeg.startTime || segment.endTime) : Number(segment.endTime || 0);
                    return currentPlaybackTime >= (segment.startTime - 0.05) && currentPlaybackTime < (end + 0.05);
                });

                if (currentIdx !== -1 && currentIdx !== activePhraseIndexRef.current) {
                    activePhraseIndexRef.current = currentIdx;
                    const cardEl = document.getElementById(`transcription-phrase-card-${currentIdx}`);
                    const containerEl = phrasesScrollContainerRef.current;
                    if (cardEl && containerEl) {
                        scrollToCenterCard(containerEl, cardEl);
                    }
                }
            }
        } else if (activeTransTab === 'phrases') {
            if (transcriptionData && transcriptionData.length > 0) {
                const currentIdx = transcriptionData.findIndex((segment, idx) => {
                    const nextSeg = transcriptionData[idx + 1];
                    const end = nextSeg ? Number(nextSeg.startTime || segment.endTime) : Number(segment.endTime || 0);
                    return currentPlaybackTime >= (segment.startTime - 0.05) && currentPlaybackTime < (end + 0.05);
                });

                if (currentIdx !== -1 && currentIdx !== activePhraseIndexRef.current) {
                    activePhraseIndexRef.current = currentIdx;
                    const cardEl = document.getElementById(`transcription-phrase-card-tab2-${currentIdx}`);
                    const containerEl = phrasesTab2ScrollContainerRef.current;
                    if (cardEl && containerEl) {
                        scrollToCenterCard(containerEl, cardEl);
                    }
                }
            }
        } else if (activeTransTab === 'full') {
            if (structuredFullLyrics && structuredFullLyrics.length > 0) {
                const currentLineIdx = structuredFullLyrics.findIndex((line, idx) => {
                    if (line.isEmpty) return false;
                    const nextLine = structuredFullLyrics.slice(idx + 1).find(l => !l.isEmpty);
                    const end = nextLine ? Number(nextLine.startTime || line.endTime) : Number(line.endTime || 0);
                    return currentPlaybackTime >= (line.startTime - 0.05) && currentPlaybackTime < (end + 0.05);
                });

                if (currentLineIdx !== -1 && currentLineIdx !== activePhraseIndexRef.current) {
                    activePhraseIndexRef.current = currentLineIdx;
                    const cardEl = document.getElementById(`full-lyrics-line-${currentLineIdx}`);
                    const containerEl = fullLyricsScrollRef.current;
                    if (cardEl && containerEl) {
                        scrollToCenterCard(containerEl, cardEl);
                    }
                }
            }
        }
    }, [currentPlaybackTime, isAnyAudioPlaying, activeTransTab, transcriptionData, structuredFullLyrics, scrollToCenterCard]);

    // Reconstruir addedGenreGroups a partir do music.categories
    useEffect(() => {
        if (music?.categories && categories.length > 0) {
            const groupMap = new Map();

            music.categories.forEach(cat => {
                if (!cat.parent_id) {
                    // É um gênero principal (categoria raiz)
                    const pId = String(cat.id);
                    if (!groupMap.has(pId)) {
                        groupMap.set(pId, {
                            parent: { id: cat.id, name: cat.name },
                            subgenres: []
                        });
                    }
                } else {
                    // É um subgênero, achar o pai
                    const pId = String(cat.parent_id);
                    const parentCategory = categories.find(p => String(p.id) === pId);
                    if (parentCategory) {
                        if (!groupMap.has(pId)) {
                            groupMap.set(pId, {
                                parent: { id: parentCategory.id, name: parentCategory.name },
                                subgenres: []
                            });
                        }
                        const group = groupMap.get(pId);
                        if (!group.subgenres.some(s => String(s.id) === String(cat.id))) {
                            group.subgenres.push({ id: cat.id, name: cat.name });
                        }
                    }
                }
            });

            setAddedGenreGroups(Array.from(groupMap.values()));
        }
    }, [music?.id, categories]);

    // Sincronizar parentCategoryId e tempSubgenres com addedGenreGroups no mount/edição
    useEffect(() => {
        if (addedGenreGroups.length > 0 && !parentCategoryId) {
            const firstGroup = addedGenreGroups[0];
            if (firstGroup.parent) {
                setParentCategoryId(firstGroup.parent.id);
                setTempSubgenres(firstGroup.subgenres || []);
            }
        }
    }, [addedGenreGroups, parentCategoryId]);
    
    // Inicializar arquivos e validações se estiver editando
    useEffect(() => {
        if (music) {
            // Helper para baixar o áudio do servidor e transformá-lo num Blob Local
            // Isso resolve um bug famoso em servidores locais (php artisan serve) que 
            // falham ao pular a música porque não respondem com Partial Content.
            const fetchAsBlobURL = async (url) => {
                if (!url) return null;
                try {
                    const res = await fetch(url);
                    if (!res.ok) throw new Error('Network error');
                    const blob = await res.blob();
                    return URL.createObjectURL(blob);
                } catch (e) {
                    console.warn(`Fallback para URL original do player. Erro no blob de ${url}`, e);
                    return url; // Fallback se der erro de CORS
                }
            };

            const initPreviews = async () => {
                // Se a URL do servidor existir, tenta converter. 
                // Colocamos inicialmente a URL string e depois sobrescrevemos com Blob.
                setPreviews(prev => ({
                    ...prev,
                    audio: music.audio_file_url,
                    preGuia: music.pre_guia_file_url,
                    playback: music.playback_file_url,
                    cover: music.cover_image_url
                }));

                // Promise.all(settled) para baixar em paralelo e não travar a GUI
                const [audioP, preGuiaP, playbackP] = await Promise.allSettled([
                    fetchAsBlobURL(music.audio_file_url),
                    fetchAsBlobURL(music.pre_guia_file_url),
                    fetchAsBlobURL(music.playback_file_url)
                ]);

                setPreviews(prev => ({
                    ...prev,
                    audio: audioP.status === 'fulfilled' && audioP.value ? audioP.value : prev.audio,
                    preGuia: preGuiaP.status === 'fulfilled' && preGuiaP.value ? preGuiaP.value : prev.preGuia,
                    playback: playbackP.status === 'fulfilled' && playbackP.value ? playbackP.value : prev.playback
                }));
            };

            initPreviews();

            // Restaurar estado assumindo que, se o arquivo está no servidor, é válido. (Evita falsos-positivos em metadados cacheados de rascunhos antigos)
            setValidation(prev => {
                const restoreSlot = (field, file) => {
                    if (!file) return { status: 'pending', results: null };
                    const slotState = prev[field];
                    if (!slotState || slotState.status === 'loading' || slotState.status === 'pending') {
                        return { status: 'success', results: { success: true } };
                    }
                    return slotState;
                };

                return {
                    preGuia: restoreSlot('preGuia', music.pre_guia_file),
                    playback: restoreSlot('playback', music.playback_file),
                    audio: restoreSlot('audio', music.audio_file),
                };
            });

            // Sincronizar rastreadores para evitar auto-save imediato no load
            lastSavedFiles.current = {
                pre_guia_file: music.pre_guia_file,
                audio_file: music.audio_file,
                playback_file: music.playback_file,
                cover_image: music.cover_image
            };
        }
    }, [music]);


    const handleChorusChange = (slot, settings) => {
        const newSettings = { ...data.chorus_settings, [slot]: settings };
        
        // Sincronização em tempo real: O Playback e a Produzida já compartilham o slot 'prod' no JSX
        if (slot === 'prod') {
            [playbackRef.current, audioRef.current].forEach(player => {
                if (player && player.paused) {
                    try { player.currentTime = settings.start; } catch (_) {}
                }
            });
        }
        
        setData('chorus_settings', newSettings);
    };

    // Refs auxiliares para rastrear o último src definido nos players persistentes
    // (evita comparar via .src do DOM que retorna URL absoluta normalizada, causando resets)
    const lastPreGuiaSrc = useRef(null);
    const lastPlaybackSrc = useRef(null);
    const lastAudioSrc = useRef(null);

    useEffect(() => {
        if (preGuiaRef.current && previews.preGuia && lastPreGuiaSrc.current !== previews.preGuia) {
            preGuiaRef.current.src = previews.preGuia;
            lastPreGuiaSrc.current = previews.preGuia;
        }
        if (playbackRef.current && previews.playback && lastPlaybackSrc.current !== previews.playback) {
            playbackRef.current.src = previews.playback;
            lastPlaybackSrc.current = previews.playback;
        }
        if (audioRef.current && previews.audio && lastAudioSrc.current !== previews.audio) {
            audioRef.current.src = previews.audio;
            lastAudioSrc.current = previews.audio;
        }
    }, [previews.preGuia, previews.playback, previews.audio]);



    const handlePasteFromClipboard = async (e) => {
        if (e) e.stopPropagation();
        try {
            const clipboardItems = await navigator.clipboard.read();
            for (const item of clipboardItems) {
                for (const type of item.types) {
                    if (type.startsWith('image/')) {
                        const blob = await item.getType(type);
                        const file = new File([blob], "copiado-area-transferencia.png", { type: blob.type });
                        setData('cover_image', file);
                        const reader = new FileReader();
                        reader.onloadend = () => setPreviews(prev => ({ ...prev, cover: reader.result }));
                        reader.readAsDataURL(file);
                        setIsCoverLoaded(false);
                        Swal.fire({
                            icon: 'success',
                            title: 'Capa Colada!',
                            text: 'A imagem da área de transferência foi adicionada à capa.',
                            timer: 1500,
                            showConfirmButton: false
                        });
                        return;
                    }
                }
            }
            Swal.fire({
                icon: 'warning',
                title: 'Nenhuma Imagem Encontrada',
                text: 'Copie uma imagem para a área de transferência antes de colar.',
                confirmButtonColor: '#ef4444'
            });
        } catch (err) {
            console.error("Failed to read clipboard:", err);
            Swal.fire({
                icon: 'error',
                title: 'Erro de Permissão',
                text: 'Não foi possível acessar a área de transferência automaticamente. Use o atalho Ctrl + V / Cmd + V diretamente na tela.',
                confirmButtonColor: '#ef4444'
            });
        }
    };

    useEffect(() => {
        const handleGlobalPaste = (e) => {
            const activeTag = document.activeElement?.tagName;
            if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || document.activeElement?.isContentEditable) {
                return; // Permite digitação/colagem normal em inputs de texto
            }
            const items = e.clipboardData?.items;
            if (!items) return;
            for (let i = 0; i < items.length; i++) {
                if (items[i].type.indexOf('image') !== -1) {
                    const blob = items[i].getAsFile();
                    if (blob) {
                        const file = new File([blob], "copiado-area-transferencia.png", { type: blob.type });
                        setData('cover_image', file);
                        const reader = new FileReader();
                        reader.onloadend = () => setPreviews(prev => ({ ...prev, cover: reader.result }));
                        reader.readAsDataURL(file);
                        setIsCoverLoaded(false);
                        Swal.fire({
                            icon: 'success',
                            title: 'Capa Colada!',
                            text: 'A imagem da área de transferência foi adicionada à capa.',
                            timer: 1500,
                            showConfirmButton: false
                        });
                        break;
                    }
                }
            }
        };

        window.addEventListener('paste', handleGlobalPaste);
        return () => {
            window.removeEventListener('paste', handleGlobalPaste);
        };
    }, [setData]);


    // Garantir que no cadastro de nova música o scroll fique sempre no topo absoluto da página
    useLayoutEffect(() => {
        if (!musicId) {
            if (typeof window !== 'undefined') {
                if ('scrollRestoration' in window.history) {
                    try {
                        window.history.scrollRestoration = 'manual';
                    } catch (e) {}
                }
                window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                if (document.documentElement) document.documentElement.scrollTop = 0;
                if (document.body) document.body.scrollTop = 0;
            }
        }
    }, [musicId]);

    useEffect(() => {
        if (!musicId) {
            // Reforça o scroll no topo após montagem do DOM e renderização
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
            if (document.documentElement) document.documentElement.scrollTop = 0;
            if (document.body) document.body.scrollTop = 0;

            const t1 = setTimeout(() => {
                window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                if (document.documentElement) document.documentElement.scrollTop = 0;
                if (document.body) document.body.scrollTop = 0;
            }, 60);

            const t2 = setTimeout(() => {
                window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                if (document.documentElement) document.documentElement.scrollTop = 0;
                if (document.body) document.body.scrollTop = 0;
            }, 200);

            return () => {
                clearTimeout(t1);
                clearTimeout(t2);
            };
        } else {
            const saved = localStorage.getItem(`music_last_section_${musicId}`);
            if (saved && saved !== activeSection) {
                setLastSection(saved);
            }
            if (activeSection && activeSection !== 'licensing') {
                setTimeout(() => {
                    document.getElementById(`section-${activeSection}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 350);
            }
        }
    }, [musicId]);

    // Listener para o evento customizado disparado pelo showLyricsComparisonModal
    // (que está fora do escopo React e não tem acesso direto a setActiveSection)
    useEffect(() => {
        const handleNavigateToAudio = () => {
            setActiveSection('audio');
            setTimeout(() => {
                document.getElementById('section-audio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 300);
        };
        window.addEventListener('navigate-to-audio-section', handleNavigateToAudio);
        return () => window.removeEventListener('navigate-to-audio-section', handleNavigateToAudio);
    }, []);



    useEffect(() => {
        if (musicId && activeSection) {
            localStorage.setItem(`music_last_section_${musicId}`, activeSection);
            if (activeSection === lastSection) {
                setLastSection(null);
            }
        }
    }, [activeSection, musicId, lastSection]);

    // Carregar subgêneros quando os gêneros pais mudarem
    const parentGroupIdsStr = addedGenreGroups.map(g => g.parent.id).sort().join(',');
    useEffect(() => {
        const parentIds = addedGenreGroups.map(g => g.parent.id);
        if (parentIds.length > 0) {
            setLoadingSubgenres(true);
            Promise.all(
                parentIds.map(id => 
                    axios.get(`/escritorio-virtual/musicas/categorias/${id}/filhos`)
                        .then(res => (res.data || []).map(sub => ({ ...sub, parent_id: sub.parent_id || id })))
                        .catch(() => [])
                )
            ).then(results => {
                const combined = [];
                const seen = new Set();
                results.flat().forEach(sub => {
                    if (sub && sub.id && !seen.has(sub.id)) {
                        seen.add(sub.id);
                        combined.push(sub);
                    }
                });
                setAvailableSubgenres(combined);
            }).finally(() => setLoadingSubgenres(false));
        } else {
            setAvailableSubgenres([]);
        }
    }, [parentGroupIdsStr]);

    // Modais de Histórico de Alterações e Propostas de Percentuais
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [historyModalArea, setHistoryModalArea] = useState('all');
    const [shareProposalModalOpen, setShareProposalModalOpen] = useState(false);
    const [shareProposalReviewModalOpen, setShareProposalReviewModalOpen] = useState(false);
    const [activePendingProposal, setActivePendingProposal] = useState(music?.pending_share_proposal || null);

    const openHistoryModal = (area = 'all', e = null) => {
        if (e) e.stopPropagation();
        setHistoryModalArea(area);
        setHistoryModalOpen(true);
    };

    // Pesquisa de Compositores
    const [composerSearch, setComposerSearch] = useState('');
    const [composerResults, setComposerResults] = useState([]);
    const [isSearchingComposers, setIsSearchingComposers] = useState(false);
    const [showComposerDropdown, setShowComposerDropdown] = useState(false);
    const [composerSelectedIndex, setComposerSelectedIndex] = useState(-1);
    const composerDropdownRef = useRef(null);
    const composerResultsContainerRef = useRef(null);
    const composerItemRefs = useRef([]);
    const composerSearchInputRef = useRef(null);

    // Efeito para buscar compositores
    useEffect(() => {
        const query = (composerSearch || '').trim();
        if (query.length < 2) {
            setComposerResults([]);
            setIsSearchingComposers(false);
            return;
        }

        setIsSearchingComposers(true);

        const delayDebounceFn = setTimeout(() => {
            axios.get('/api/users/search', { params: { q: query } })
                .then(res => {
                    setComposerResults(res.data || []);
                    setShowComposerDropdown(true);
                })
                .catch(err => {
                    console.error('[Composers] Erro na busca:', err);
                    setComposerResults([]);
                })
                .finally(() => {
                    setIsSearchingComposers(false);
                });
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [composerSearch]);

    // Resetar índice de seleção ao atualizar resultados
    useEffect(() => {
        setComposerSelectedIndex(-1);
    }, [composerResults]);

    // Rolar automaticamente para o item selecionado pelo teclado
    useEffect(() => {
        if (composerSelectedIndex >= 0 && composerItemRefs.current[composerSelectedIndex]) {
            composerItemRefs.current[composerSelectedIndex]?.scrollIntoView({
                block: 'nearest',
                behavior: 'smooth'
            });
        }
    }, [composerSelectedIndex]);

    const calculateEqualShares = (composersList) => {
        const count = (composersList || []).length;
        if (count === 0) return composersList;
        if (count === 1) {
            return [{ ...composersList[0], share: 100.00 }];
        }
        const baseShare = Math.floor((100 / count) * 100) / 100;
        const totalInitialCents = Math.round(baseShare * 100) * count;
        const residualCents = 10000 - totalInitialCents;
        return composersList.map((c, i) => {
            const shareVal = (i < residualCents)
                ? Number(((baseShare * 100 + 1) / 100).toFixed(2))
                : Number(baseShare.toFixed(2));
            return { ...c, share: shareVal };
        });
    };

    // Recalcular percentuais iguais
    useEffect(() => {
        if (data.equal_shares) {
            const count = data.composers.length;
            if (count === 0) return;
            
            const newComposers = calculateEqualShares(data.composers);
            const isDifferent = newComposers.some((c, i) => Math.abs((c.share || 0) - (data.composers[i]?.share || 0)) > 0.001);
            if (isDifferent) {
                setData('composers', newComposers);
            }
        }
    }, [data.equal_shares, data.composers.length]);

    // Selecionar compositor pesquisado
    const handleSelectComposer = (user) => {
        const existsIndex = data.composers.findIndex(c => c.id === user.id);
        if (existsIndex !== -1) {
            const newName = user.nome_artistico || user.name;
            const newPhoto = user.photo_url || user.photo || null;
            if (data.composers[existsIndex].name !== newName || (newPhoto && data.composers[existsIndex].photo !== newPhoto)) {
                const updated = [...data.composers];
                updated[existsIndex] = {
                    ...updated[existsIndex],
                    name: newName,
                    photo: newPhoto || updated[existsIndex].photo,
                };
                setData('composers', updated);
                setComposerSearch('');
                setShowComposerDropdown(false);
                setComposerSelectedIndex(-1);
                setTimeout(() => {
                    composerSearchInputRef.current?.focus();
                }, 50);
                Swal.fire({
                    icon: 'success',
                    title: 'Dados do parceiro atualizados',
                    text: `O nome deste parceiro foi atualizado para "${newName}".`,
                    timer: 2500,
                    showConfirmButton: false,
                });
                return;
            }
            Swal.fire({
                icon: 'warning',
                title: 'Compositor já adicionado',
                text: 'Este parceiro já está na lista!',
                confirmButtonText: 'Entendi'
            }).then(() => {
                setTimeout(() => {
                    composerSearchInputRef.current?.focus();
                }, 50);
            });
            return;
        }
        const newComposer = {
            id: user.id,
            name: user.nome_artistico || user.name,
            share: 0,
            photo: user.photo_url || user.photo || null
        };
        const updated = [...data.composers, newComposer];
        const newComposers = data.equal_shares ? calculateEqualShares(updated) : updated;
        setData('composers', newComposers);
        setComposerSearch('');
        setShowComposerDropdown(false);
        setComposerSelectedIndex(-1);
        setTimeout(() => {
            composerSearchInputRef.current?.focus();
        }, 50);
    };

    // Adicionar compositor avulso/personalizado
    const handleAddCustomComposer = () => {
        if (!composerSearch.trim()) return;
        const exists = data.composers.find(c => c.name.toLowerCase() === composerSearch.trim().toLowerCase());
        if (exists) {
            Swal.fire({
                icon: 'warning',
                title: 'Compositor já adicionado',
                text: 'Este parceiro já está na lista!',
                confirmButtonText: 'Entendi'
            }).then(() => {
                setTimeout(() => {
                    composerSearchInputRef.current?.focus();
                }, 50);
            });
            return;
        }
        const updated = [...data.composers, { id: null, name: composerSearch.trim(), share: 0, photo: null }];
        const newComposers = data.equal_shares ? calculateEqualShares(updated) : updated;
        setData('composers', newComposers);
        setComposerSearch('');
        setShowComposerDropdown(false);
        setComposerSelectedIndex(-1);
        setTimeout(() => {
            composerSearchInputRef.current?.focus();
        }, 50);
    };

    // Navegação por teclado na busca de compositores (Seta para cima/baixo, Enter, Esc)
    const handleComposerKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            if (!showComposerDropdown && composerResults.length > 0) {
                setShowComposerDropdown(true);
                setComposerSelectedIndex(0);
                e.preventDefault();
                return;
            }
            if (showComposerDropdown && composerResults.length > 0) {
                e.preventDefault();
                setComposerSelectedIndex(prev => (prev < composerResults.length - 1 ? prev + 1 : 0));
            }
        } else if (e.key === 'ArrowUp') {
            if (showComposerDropdown && composerResults.length > 0) {
                e.preventDefault();
                setComposerSelectedIndex(prev => (prev > 0 ? prev - 1 : composerResults.length - 1));
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (showComposerDropdown && composerSelectedIndex >= 0 && composerSelectedIndex < composerResults.length) {
                handleSelectComposer(composerResults[composerSelectedIndex]);
            } else if (showComposerDropdown && composerSelectedIndex === -1 && composerResults.length === 1) {
                handleSelectComposer(composerResults[0]);
            } else if (composerSearch.trim()) {
                handleAddCustomComposer();
            }
        } else if (e.key === 'Escape') {
            setShowComposerDropdown(false);
            setComposerSelectedIndex(-1);
        }
    };

    // Fechar dropdown ao clicar fora
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowParentDropdown(false);
            }
            if (composerDropdownRef.current && !composerDropdownRef.current.contains(event.target)) {
                setShowComposerDropdown(false);
                setComposerSelectedIndex(-1);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Sincronizar category_ids com os grupos adicionados (gêneros principais + subgêneros)
    useEffect(() => {
        const allIds = [];
        addedGenreGroups.forEach(group => {
            if (group.parent && group.parent.id) {
                allIds.push(group.parent.id);
            }
            if (group.subgenres && group.subgenres.length > 0) {
                group.subgenres.forEach(sub => allIds.push(sub.id));
            }
        });
        // Remover duplicados e atualizar useForm
        setData('category_ids', [...new Set(allIds)]);
    }, [addedGenreGroups]);

    const normalizeString = (str) => {
        if (!str) return '';
        return str
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    };

    const selectedParentIds = addedGenreGroups.map(g => g.parent.id);
    const parentSearchTerms = parentSearch
        .split(/[,;/]+/)
        .map(t => normalizeString(t.trim()))
        .filter(Boolean);

    const filteredParents = categories.filter(cat => {
        if (cat.parent_id || selectedParentIds.includes(cat.id)) return false;
        if (parentSearchTerms.length === 0) return true;
        const normName = normalizeString(cat.name);
        return parentSearchTerms.some(term => normName.includes(term));
    });

    const subSearchTerms = subSearch
        .split(/[,;/]+/)
        .map(t => normalizeString(t.trim()))
        .filter(Boolean);

    const filteredSubgenres = availableSubgenres.filter(sub => {
        if (subSearchTerms.length === 0) return true;
        const normName = normalizeString(sub.name);
        return subSearchTerms.some(term => normName.includes(term));
    });

    const selectParentCategory = (cat) => {
        const newGroup = {
            parent: { id: cat.id, name: cat.name },
            subgenres: []
        };

        setAddedGenreGroups(prev => {
            if (prev.some(g => String(g.parent.id) === String(cat.id))) return prev;
            return [...prev, newGroup];
        });
        setParentSearch('');
        setShowParentDropdown(false);
        setActiveParentIndex(-1);
    };

    const handleParentKeyDown = (e) => {
        if (!showParentDropdown) {
            if (e.key === 'ArrowDown') setShowParentDropdown(true);
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveParentIndex(prev => (prev + 1) % filteredParents.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveParentIndex(prev => (prev - 1 + filteredParents.length) % filteredParents.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (activeParentIndex >= 0 && activeParentIndex < filteredParents.length) {
                selectParentCategory(filteredParents[activeParentIndex]);
            }
        } else if (e.key === 'Escape') {
            setShowParentDropdown(false);
        }
    };

    const handleSubKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveSubIndex(prev => (prev + 1) % filteredSubgenres.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveSubIndex(prev => (prev - 1 + filteredSubgenres.length) % filteredSubgenres.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (activeSubIndex >= 0 && activeSubIndex < filteredSubgenres.length) {
                toggleTempGenre(filteredSubgenres[activeSubIndex]);
            } else if (tempSubgenres.length > 0) {
                addGenreGroup();
            }
        }
    };

    // Ajustar scroll do dropdown quando o index mudar
    useEffect(() => {
        if (activeParentIndex >= 0 && dropdownRef.current) {
            const list = dropdownRef.current.querySelector('.dropdown-list');
            const item = list?.children[activeParentIndex];
            if (item) item.scrollIntoView({ block: 'nearest' });
        }
    }, [activeParentIndex]);

    useEffect(() => {
        if (activeSubIndex >= 0 && subDropdownRef.current) {
            const list = subDropdownRef.current;
            const item = list?.children[activeSubIndex];
            if (item) item.scrollIntoView({ block: 'nearest' });
        }
    }, [activeSubIndex]);

    const isAuthorshipFormValid = () => {
        const totalShare = data.composers.reduce((acc, curr) => acc + parseFloat(curr.share || 0), 0);
        const namesFilled = data.composers.every(c => c.name.trim().length > 0);
        return Math.abs(totalShare - 100) <= 0.01 && namesFilled;
    };

    const isSectionComplete = (section, silent = true) => {
        let issues = [];
        
        switch(section) {
            case 'licensing':
                const isLicConfirmed = licensingConfirmed || 
                    Boolean(parsedMetadata?.licensing_confirmed) || 
                    (music?.id && music?.has_exclusive_license !== null && music?.has_exclusive_license !== undefined) ||
                    (lastSection && lastSection !== 'licensing') ||
                    (activeSection && activeSection !== 'licensing');

                if (!isLicConfirmed || data.has_exclusive_license === null) {
                    issues.push("Responda se existe um licenciamento exclusivo vigente.");
                }
                if (data.has_exclusive_license === true && !data.exclusive_license_expiration) {
                    issues.push("Informe a vigência do licenciamento exclusivo.");
                }
                break;
            case 'basic':
                if (!data.title.trim()) issues.push("Título da música é obrigatório.");
                if (data.category_ids.length === 0) issues.push("Selecione pelo menos um gênero.");
                if (!data.is_instrumental && (!data.vocal_genders || data.vocal_genders.length === 0)) {
                    issues.push("Selecione pelo menos um tipo de voz da guia.");
                }
                break;
            case 'authorship':
                const totalShare = data.composers.reduce((acc, curr) => acc + parseFloat(curr.share || 0), 0);
                const namesFilled = data.composers.every(c => c.name.trim().length > 0);
                if (Math.abs(totalShare - 100) > 0.01) issues.push("A soma da autoria deve ser exatamente 100%.");
                if (!namesFilled) issues.push("Preencha o nome de todos os compositores.");

                const isAutConfirmed = authorshipConfirmed || 
                    Boolean(parsedMetadata?.authorship_confirmed) ||
                    (music?.id && Math.abs(totalShare - 100) <= 0.01 && namesFilled) ||
                    (lastSection === 'audio' || lastSection === 'design') ||
                    (activeSection === 'audio' || activeSection === 'design') ||
                    (music?.id && localStorage.getItem(`music_authorship_confirmed_${music.id}`) === 'true') ||
                    (localStorage.getItem(`music_authorship_confirmed_new`) === 'true');

                if (!isAutConfirmed) issues.push("Confirme a autoria e os percentuais da obra.");
                break;
            case 'audio':
                const isExistingActiveMusic = !!music?.id;
                const techValid = data.track_type === 'produzida' 
                    ? (data.is_instrumental 
                        ? (validation.preGuia.status === 'success' || (isExistingActiveMusic && music?.pre_guia_file)) && 
                          (validation.audio.status === 'success' || (isExistingActiveMusic && music?.audio_file))
                        : (validation.preGuia.status === 'success' || (isExistingActiveMusic && music?.pre_guia_file)) && 
                          (validation.playback.status === 'success' || (isExistingActiveMusic && music?.playback_file)) && 
                          (validation.audio.status === 'success' || (isExistingActiveMusic && music?.audio_file)))
                    : (validation.preGuia.status === 'success' || (isExistingActiveMusic && music?.pre_guia_file));
                
                if (!techValid) issues.push("Aguarde a validação técnica de todos os áudios.");
                const hasLyricsOrTranscription = !!(transcriptionData || (data.lyrics && data.lyrics.trim().length > 0) || (music?.lyrics && music.lyrics.trim().length > 0) || isExistingActiveMusic);
                if (data.track_type === 'produzida' && !data.is_instrumental && !hasLyricsOrTranscription) {
                    issues.push("Gere a transcrição automática para sua música.");
                }

                // Validação de início do refrão (somente se configurado > 0)
                const chorusMinStart = Number(safeSettings.chorus_min_start) || 0;
                if (chorusMinStart > 0) {
                    if (data.chorus_settings?.pre?.start !== undefined && data.chorus_settings.pre.start < chorusMinStart) {
                        const m = Math.floor(data.chorus_settings.pre.start / 60);
                        const s = Math.floor(data.chorus_settings.pre.start % 60).toString().padStart(2, '0');
                        issues.push(`O início do refrão da Pré-guia (${m}:${s}) deve ser a partir de 00:${String(chorusMinStart).padStart(2,'0')}. Ajuste o marcador de início.`);
                    }
                    if (data.track_type === 'produzida' && data.chorus_settings?.prod?.start !== undefined && data.chorus_settings.prod.start < chorusMinStart) {
                        const m = Math.floor(data.chorus_settings.prod.start / 60);
                        const s = Math.floor(data.chorus_settings.prod.start % 60).toString().padStart(2, '0');
                        issues.push(`O início do refrão da Guia Produzida (${m}:${s}) deve ser a partir de 00:${String(chorusMinStart).padStart(2,'0')}. Ajuste o marcador de início.`);
                    }
                }
                break;
            case 'design':
                if (!data.cover_image && !previews.cover) issues.push("Envie uma capa para sua obra.");
                break;
        }

        if (!silent && issues.length > 0) {
            Swal.fire({
                title: 'Etapa Incompleta',
                html: `<div class="text-left text-sm space-y-2">${issues.map(i => `<div>• ${i}</div>`).join('')}</div>`,
                icon: 'warning',
                confirmButtonText: 'Entendi'
            });
        }

        return issues.length === 0;
    };

    const scrollToSection = (sectionKey) => {
        setTimeout(() => {
            const el = document.getElementById(`section-${sectionKey}`);
            if (el) {
                const headerOffset = 90;
                const elementPosition = el.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                
                window.scrollTo({
                    top: Math.max(0, offsetPosition),
                    behavior: 'smooth'
                });
            }
        }, 120);
    };

    const shouldShowLyricsNotice = () => {
        try {
            const key = auth?.user?.id ? `lyrics_notice_seen_count_${auth.user.id}` : 'lyrics_notice_seen_count';
            const count = parseInt(localStorage.getItem(key) || '0', 10);
            return count < 2;
        } catch (e) {
            return false;
        }
    };

    const handleNextSection = (current, skipLyricsNotice = false) => {
        const order = ['licensing', 'basic', 'authorship', 'audio', 'design'];
        const idx = order.indexOf(current);
        if (idx !== -1 && idx < order.length - 1) {
            const next = order[idx + 1];
            if (next === 'design' && current === 'audio' && !skipLyricsNotice && shouldShowLyricsNotice()) {
                setIsValidateLyricsModalOpen(true);
                return;
            }
            setActiveSection(next);
            scrollToSection(next);
        }
    };

    const handleConfirmAdvanceToDesign = () => {
        setIsValidateLyricsModalOpen(false);
        setActiveSection('design');
        scrollToSection('design');
    };

    const handleReviewLyrics = () => {
        setIsValidateLyricsModalOpen(false);
        setActiveSection('audio');
        scrollToSection('audio');
    };

    const proceedAfterAuthorshipCheck = () => {
        const zeroComposers = data.composers.filter(c => parseFloat(c.share || 0) === 0);

        if (zeroComposers.length > 0) {
            Swal.fire({
                title: 'Compositor com 0% Detectado',
                html: `
                    <div class="text-left space-y-4">
                        <p class="text-sm text-slate-500 font-bold mb-4">Identificamos compositor(es) com participação zerada (<span class="text-rose-500 font-black">0.00%</span>). Deseja continuar?</p>
                        
                        <div class="space-y-3 max-h-[220px] overflow-y-auto pr-1 custom-scrollbar">
                            ${zeroComposers.map(composer => {
                                const photoUrl = composer.photo || (composer.id === auth.user.id ? auth.user.photo_url : null);
                                const initial = composer.name?.charAt(0).toUpperCase() || '?';
                                return `
                                    <div class="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                        <div class="flex-shrink-0">
                                            ${photoUrl ? `
                                                <img src="${photoUrl}" class="w-12 h-12 rounded-xl object-cover border-2 border-white shadow-sm ring-1 ring-slate-100" />
                                            ` : `
                                                <div class="w-12 h-12 rounded-xl bg-slate-200 text-slate-500 flex items-center justify-center font-black text-lg">
                                                    ${initial}
                                                </div>
                                            `}
                                        </div>
                                        <div class="flex-1 min-w-0">
                                            <p class="text-sm font-black text-slate-800 uppercase tracking-wide truncate">${composer.name}</p>
                                            <p class="text-[10px] text-rose-500 font-bold uppercase tracking-widest mt-0.5">Participação Zerada</p>
                                        </div>
                                        <div class="bg-rose-50 border border-rose-100 text-rose-600 font-black text-xs px-3.5 py-1.5 rounded-full shadow-sm">
                                            0.00%
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Continuar Mesmo Assim',
                cancelButtonText: 'Ajustar',
                reverseButtons: true,
                buttonsStyling: false,
                returnFocus: false,
                padding: '2rem 2rem 50px',
                customClass: {
                    popup: 'rounded-[32px] border-0 shadow-2xl',
                    title: 'text-xl font-black text-slate-800 mb-2',
                    icon: '!mt-[10px] !mb-2',
                    htmlContainer: '!m-0 !p-0 w-full',
                    actions: 'gap-4 mt-6',
                    confirmButton: 'rounded-full px-7 py-3.5 font-black text-[11px] uppercase tracking-widest bg-indigo-600 text-white shadow-lg hover:bg-indigo-700 hover:scale-105 transition-all cursor-pointer',
                    cancelButton: 'rounded-full px-7 py-3.5 font-black text-[11px] uppercase tracking-widest bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-all cursor-pointer'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    handleNextSection('authorship');
                } else if (result.dismiss === Swal.DismissReason.cancel) {
                    setTimeout(() => {
                        const firstZeroComposerShare = document.getElementById('first-zero-composer-share');
                        if (firstZeroComposerShare) {
                            firstZeroComposerShare.click();
                        }
                    }, 150);
                }
            });
        } else {
            handleNextSection('authorship');
        }
    };

    const handleAuthorshipNext = () => {
        const totalShare = data.composers.reduce((acc, curr) => acc + parseFloat(curr.share || 0), 0);
        const namesFilled = data.composers.every(c => c.name.trim().length > 0);
        if (Math.abs(totalShare - 100) > 0.01) {
            Swal.fire({ icon: 'warning', title: 'Atenção', text: 'A soma da autoria deve ser exatamente 100%.' });
            return;
        }
        if (!namesFilled) {
            Swal.fire({ icon: 'warning', title: 'Atenção', text: 'Preencha o nome de todos os compositores.' });
            return;
        }

        const unregistered = getUnregisteredComposers(data.composers, auth.user.id);
        if (unregistered.length > 0) {
            setUnregisteredComposersList(unregistered);
            setIsInviteModalOpen(true);
            return;
        }

        setAuthorshipConfirmed(true);
        const storageKey = musicId ? `music_authorship_confirmed_${musicId}` : 'music_authorship_confirmed_new';
        try { localStorage.setItem(storageKey, 'true'); } catch(e) {}
        handleAutoSave({
            ...dataRef.current,
            _authorshipConfirmed: true
        });

        proceedAfterAuthorshipCheck();
    };


    // --- LÓGICA DE AUTO-SAVE ---
    const handleAutoSave = useCallback(async (dataToSave) => {
        // Agora permitimos salvar sem título (o backend gera um temporário)
        // se tivermos arquivos ou outras informações
        
        setSaveStatus('saving');
        // Declarado FORA do try para ser acessível no catch
        let currentValidation = dataToSave._validationState || validationRef.current;
        try {
            const currentMusicId = musicId;
            const endpoint = currentMusicId 
                ? `/escritorio-virtual/musicas/${currentMusicId}/partial-update`
                : `/escritorio-virtual/musicas/partial-store`;
            
            // Usar FormData para permitir upload de arquivos
            const formData = new FormData();
            
            // Campos de Texto/JSON
            formData.append('title', dataToSave.title || '');
            formData.append('lyrics', dataToSave.lyrics || '');
            formData.append('track_type', dataToSave.track_type || '');
            formData.append('is_instrumental', dataToSave.is_instrumental ? '1' : '0');
            formData.append('equal_shares', dataToSave.equal_shares ? '1' : '0');
            formData.append('external_releases_count', dataToSave.external_releases_count || '0');
            
            if (dataToSave.has_exclusive_license !== null && dataToSave.has_exclusive_license !== undefined) {
                formData.append('has_exclusive_license', dataToSave.has_exclusive_license ? '1' : '0');
                if (dataToSave.has_exclusive_license && dataToSave.exclusive_license_expiration) {
                    formData.append('exclusive_license_expiration', dataToSave.exclusive_license_expiration);
                }
            }
            
            // Garantir que category_ids seja sempre enviado como array
            const categoryIds = Array.isArray(dataToSave.category_ids) ? dataToSave.category_ids : [];
            categoryIds.forEach(id => formData.append('category_ids[]', id));
            
            if (dataToSave.composers) {
                formData.append('composers', JSON.stringify(dataToSave.composers));
            }
            
            if (dataToSave.chorus_settings) {
                formData.append('chorus_settings', JSON.stringify(dataToSave.chorus_settings));
            }

            if (currentMusicId) {
                formData.append('music_id', currentMusicId);
            }

            const currentPreGuiaTranscript = dataToSave._preGuiaTranscript ?? preGuiaTranscriptRef.current;



            // Persistir estado de validação técnica no metadata
            // IMPORTANTE: nunca salvar 'loading' no banco — se o slot estiver em transição,
            // persistir como 'pending'. Além disso, se não houver arquivo para o slot, o status NUNCA pode ser 'success'.
            const sanitizeSlot = (slot, file) => {
                if (!file) return { status: 'pending', results: null };
                if (!slot || slot.status === 'loading') {
                    return { status: 'pending', results: null };
                }
                return slot;
            };
            const validationSnapshot = {
                preGuia: sanitizeSlot(currentValidation?.preGuia, dataToSave.pre_guia_file),
                playback: sanitizeSlot(currentValidation?.playback, dataToSave.playback_file),
                audio: sanitizeSlot(currentValidation?.audio, dataToSave.audio_file),
            };
            
            formData.append('metadata', JSON.stringify({ 
                validation: validationSnapshot,
                transcription: dataToSave._transcriptionData ?? transcriptionData ?? (parsedMetadata?.transcription || null),
                pre_guia_transcript: dataToSave._preGuiaTranscript ?? preGuiaTranscript ?? (parsedMetadata?.pre_guia_transcript || null),
                vocal_genders: dataToSave.vocal_genders ?? [],
                licensing_confirmed: Boolean(dataToSave._licensingConfirmed || licensingConfirmed || parsedMetadata?.licensing_confirmed || (dataToSave.has_exclusive_license !== null && dataToSave.has_exclusive_license !== undefined)),
                authorship_confirmed: Boolean(dataToSave._authorshipConfirmed || authorshipConfirmed || parsedMetadata?.authorship_confirmed || (musicId && isAuthorshipFormValid())),
            }));

            // Arquivos Binários (SÓ ENVIA SE MUDOU E NÃO FALHOU NA VALIDAÇÃO)
            const fileFields = ['pre_guia_file', 'audio_file', 'playback_file', 'cover_image'];
            let filesChanged = false;
            const uploadedFields = [];

            fileFields.forEach(field => {
                const file = dataToSave[field];
                if (file instanceof File) {
                    const slot = field === 'audio_file' ? 'audio' :
                                 field === 'pre_guia_file' ? 'preGuia' :
                                 field === 'playback_file' ? 'playback' : null;
                                 
                    // Só bloquear upload se o arquivo tiver falha técnica real (duração, formato, hash duplicado).
                    // Erros de similaridade/divergência de conteúdo NÃO devem bloquear — o arquivo ainda
                    // precisa ser salvo para que o LOG de auditoria seja gerado corretamente.
                    const isSimilarityError = slot && 
                        currentValidation?.[slot]?.results?.reasons?.[0]?.includes('refletindo');
                    const isFailed = !isSimilarityError && slot && currentValidation?.[slot]?.status === 'error';
                    
                    if (!isFailed) {
                        const fileIdentifier = `${file.name}-${file.size}-${file.lastModified}`;
                        if (lastSavedFiles.current[field] !== fileIdentifier || dataToSave._forceFiles?.includes(field)) {
                            formData.append(field, file);
                            uploadedFields.push(field);
                            filesChanged = true;
                        }
                    }
                } else if (field === 'cover_image' && typeof file === 'string' && file.length > 0) {
                    if (lastSavedFiles.current[field] !== file) {
                        formData.append(field, file);
                        lastSavedFiles.current[field] = file;
                        filesChanged = true;
                    }
                }
            });

            // Se nada mudou (metadados e arquivos), não faz nada
            // Mas o useEffect ja cuida disso.

            const response = await axios.post(endpoint, formData, {
                headers: { 
                    'Content-Type': 'multipart/form-data',
                    'X-No-Loader': 'true'
                }
            });

            if (response.data.success) {
                const savedMusic = response.data.music;
                if (!currentMusicId) setMusicId(savedMusic.id);
                setSaveStatus('saved');
                
                // Mapear os arquivos salvos de volta para strings para evitar que File permaneça no estado local
                setData(prev => {
                    const next = { ...prev };
                    if (savedMusic.audio_file && prev.audio_file instanceof File) {
                        next.audio_file = savedMusic.audio_file;
                    }
                    if (savedMusic.pre_guia_file && prev.pre_guia_file instanceof File) {
                        next.pre_guia_file = savedMusic.pre_guia_file;
                    }
                    if (savedMusic.playback_file && prev.playback_file instanceof File) {
                        next.playback_file = savedMusic.playback_file;
                    }
                    if (savedMusic.cover_image && prev.cover_image instanceof File) {
                        next.cover_image = savedMusic.cover_image;
                    }
                    return next;
                });

                // Atualizar rastreador canônico para evitar disparos falsos de auto-save
                const updatedSavedData = {
                    ...dataToSave,
                    pre_guia_file: savedMusic.pre_guia_file || dataToSave.pre_guia_file,
                    audio_file: savedMusic.audio_file || dataToSave.audio_file,
                    playback_file: savedMusic.playback_file || dataToSave.playback_file,
                    cover_image: savedMusic.cover_image || dataToSave.cover_image,
                };
                lastSavedData.current = serializeDataState(
                    updatedSavedData, 
                    currentValidation, 
                    dataToSave._transcriptionData ?? transcriptionData, 
                    dataToSave._preGuiaTranscript ?? preGuiaTranscript
                );

                // Apenas marcar como salvo os arquivos que realmente foram enviados nesta requisição
                uploadedFields.forEach(field => {
                    const file = dataToSave[field];
                    if (file instanceof File) {
                        lastSavedFiles.current[field] = `${file.name}-${file.size}-${file.lastModified}`;
                    }
                });
                fileFields.forEach(field => {
                    if (savedMusic[field] && !(dataToSave[field] instanceof File)) {
                        lastSavedFiles.current[field] = savedMusic[field];
                    }
                });

                // Se era um rascunho sem ID e agora ganhou um, atualiza a URL sem refresh para o modo de edição
                if (!currentMusicId && savedMusic.id) {
                    const editUrl = `/escritorio-virtual/musicas/${savedMusic.id}/editar`;
                    window.history.replaceState({}, '', editUrl);
                }

                // Atualizar previews com as URLs persistidas pelo servidor
                setPreviews(prev => ({
                    ...prev,
                    audio: savedMusic.audio_file_url || prev.audio,
                    preGuia: savedMusic.pre_guia_file_url || prev.preGuia,
                    playback: savedMusic.playback_file_url || prev.playback,
                    cover: savedMusic.cover_image_url || prev.cover
                }));
            }
        } catch (error) {
            console.error('Erro no auto-save:', error);
            setSaveStatus('error');
            
            const errorMsg = error.response?.data?.message;
            if (errorMsg) {
                // Se for um erro de duplicidade de arquivo (hash duplicado no backend ou mesma música em pré-guia e guia produzida)
                if (errorMsg.includes("já foi cadastrado") || errorMsg.includes("duplicado") || errorMsg.includes("não podem ser o mesmo") || errorMsg.includes("Pré-guia e a Guia Produzida")) {
                    const isPreGuiaNew = dataToSave.pre_guia_file instanceof File || errorMsg.includes("não podem ser o mesmo") || errorMsg.includes("Pré-guia e a Guia Produzida");
                    const isAudioNew = dataToSave.audio_file instanceof File || errorMsg.includes("não podem ser o mesmo") || errorMsg.includes("Pré-guia e a Guia Produzida");
                    const isPlaybackNew = dataToSave.playback_file instanceof File;
                    
                    setValidation(prev => {
                        const next = { ...prev };
                        if (isPreGuiaNew) {
                            next.preGuia = {
                                status: 'error',
                                results: { passed: false, reasons: [errorMsg] }
                            };
                        }
                        if (isAudioNew) {
                            next.audio = {
                                status: 'error',
                                results: { passed: false, reasons: [errorMsg] }
                            };
                        }
                        if (isPlaybackNew) {
                            next.playback = {
                                status: 'error',
                                results: { passed: false, reasons: [errorMsg] }
                            };
                        }
                        return next;
                    });
                }

                if (!Swal.isVisible()) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Ops!',
                        text: errorMsg,
                        confirmButtonColor: '#ef4444'
                    }).then(() => {
                        const txt = String(errorMsg || '');
                        if (txt.includes('não podem ser o mesmo') || txt.includes('Playback') || txt.includes('duplicado') || txt.includes('já foi cadastrado')) {
                            setActiveSection('audio');
                            setTimeout(() => {
                                document.getElementById('section-audio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 300);
                        }
                    });
                }
            }

            // Sincronizar lastSavedData.current em caso de erros de validação (422)
            // Isso impede que o useEffect agende novas requisições de salvamento automático para a mesma entrada inválida
            if (error.response?.status === 422) {
                const failedValidation = {
                    preGuia: currentValidation?.preGuia?.status ?? dataToSave._validationState?.preGuia?.status,
                    playback: currentValidation?.playback?.status ?? dataToSave._validationState?.playback?.status,
                    audio: currentValidation?.audio?.status ?? dataToSave._validationState?.audio?.status,
                };

                // Se o erro foi sobre duplicidade entre pré-guia e guia produzida, marca ambas no tracker de salvamento
                if (errorMsg && (errorMsg.includes("não podem ser o mesmo") || errorMsg.includes("Pré-guia e a Guia Produzida"))) {
                    failedValidation.preGuia = 'error';
                    failedValidation.audio = 'error';
                }

                lastSavedData.current = JSON.stringify({
                    title: dataToSave.title,
                    lyrics: dataToSave.lyrics,
                    category_ids: dataToSave.category_ids,
                    composers: dataToSave.composers,
                    is_instrumental: dataToSave.is_instrumental,
                    equal_shares: dataToSave.equal_shares,
                    external_releases_count: dataToSave.external_releases_count,
                    track_type: dataToSave.track_type,
                    chorus_settings: dataToSave.chorus_settings,
                    pre_guia_file: dataToSave.pre_guia_file instanceof File ? `${dataToSave.pre_guia_file.name}-${dataToSave.pre_guia_file.size}` : (typeof dataToSave.pre_guia_file === 'string' ? dataToSave.pre_guia_file : null),
                    audio_file: dataToSave.audio_file instanceof File ? `${dataToSave.audio_file.name}-${dataToSave.audio_file.size}` : (typeof dataToSave.audio_file === 'string' ? dataToSave.audio_file : null),
                    playback_file: dataToSave.playback_file instanceof File ? `${dataToSave.playback_file.name}-${dataToSave.playback_file.size}` : (typeof dataToSave.playback_file === 'string' ? dataToSave.playback_file : null),
                    cover_image: dataToSave.cover_image instanceof File ? `${dataToSave.cover_image.name}-${dataToSave.cover_image.size}` : (typeof dataToSave.cover_image === 'string' ? dataToSave.cover_image : null),
                    validation_status: failedValidation,
                    transcription_data: !!dataToSave._transcriptionData,
                    pre_guia_transcript: !!dataToSave._preGuiaTranscript
                });
            }
        }
    }, [musicId]);

    // Efeito para sincronizar estado instrumental (ocultar e limpar playback e transcrição)
    // IMPORTANTE: O guard `isInstrumentalMountRef` evita que este efeito apague letra/playback
    // ao abrir a tela de edição de uma música que NÃO é instrumental (o valor já está correto no banco).
    useEffect(() => {
        if (isInstrumentalMountRef.current) {
            isInstrumentalMountRef.current = false;
            return;
        }
        if (data.is_instrumental) {
            setData(prev => ({ ...prev, playback_file: null, lyrics: '' }));
            setPreviews(prev => ({ ...prev, playback: null }));
            setTranscriptionData(null);
            setValidation(prev => ({ ...prev, playback: { status: 'success', results: { passed: true, reasons: [] } } }));
        } else {
            if (!data.playback_file) {
                setValidation(prev => ({ ...prev, playback: { status: 'pending', results: null } }));
            }
        }
    }, [data.is_instrumental]);

    // Serializador canônico do estado de dados para comparação no auto-save
    const serializeDataState = useCallback((d, vState, txData, preTxData) => {
        if (!d) return '';
        return JSON.stringify({
            title: d.title || '',
            lyrics: d.lyrics || '',
            category_ids: (Array.isArray(d.category_ids) ? d.category_ids : []).map(String).sort(),
            composers: Array.isArray(d.composers) ? d.composers : [],
            is_instrumental: !!d.is_instrumental,
            equal_shares: !!d.equal_shares,
            external_releases_count: String(d.external_releases_count || '0'),
            track_type: d.track_type || '',
            chorus_settings: d.chorus_settings || null,
            has_exclusive_license: !!d.has_exclusive_license,
            exclusive_license_expiration: d.exclusive_license_expiration || null,
            pre_guia_file: d.pre_guia_file instanceof File 
                ? `${d.pre_guia_file.name}-${d.pre_guia_file.size}` 
                : (typeof d.pre_guia_file === 'string' ? d.pre_guia_file : null),
            audio_file: d.audio_file instanceof File 
                ? `${d.audio_file.name}-${d.audio_file.size}` 
                : (typeof d.audio_file === 'string' ? d.audio_file : null),
            playback_file: d.playback_file instanceof File 
                ? `${d.playback_file.name}-${d.playback_file.size}` 
                : (typeof d.playback_file === 'string' ? d.playback_file : null),
            cover_image: d.cover_image instanceof File 
                ? `${d.cover_image.name}-${d.cover_image.size}` 
                : (typeof d.cover_image === 'string' ? d.cover_image : null),
            validation_status: {
                preGuia: vState?.preGuia?.status || null,
                playback: vState?.playback?.status || null,
                audio: vState?.audio?.status || null,
            },
            transcription_data: txData ? JSON.stringify(txData) : null,
            pre_guia_transcript: preTxData ? String(preTxData) : null
        });
    }, []);

    // Inicialização do lastSavedData.current no mount para evitar auto-save espúrio sem edições
    useEffect(() => {
        if (lastSavedData.current === null && data) {
            lastSavedData.current = serializeDataState(data, validation, transcriptionData, preGuiaTranscript);
        }
    }, [serializeDataState]);

    // Efeito de Monitoramento para Auto-Save
    useEffect(() => {
        const hasFiles = data.audio_file instanceof File || 
                         data.pre_guia_file instanceof File || 
                         data.playback_file instanceof File || 
                         data.cover_image instanceof File;

        if (!data.title?.trim() && !hasFiles && !musicId) return;

        const currentSerialized = serializeDataState(data, validation, transcriptionData, preGuiaTranscript);
        if (currentSerialized === lastSavedData.current) return;

        const isFirstMeaningfulChange = lastSavedData.current !== null && !musicId;

        const timer = setTimeout(() => {
            handleAutoSave({ 
                ...data, 
                _validationState: validation, 
                _transcriptionData: transcriptionData,
                _preGuiaTranscript: preGuiaTranscript
            });
        }, isFirstMeaningfulChange ? 500 : 2000); // 500ms para o primeiro save, 2s para os outros

        return () => clearTimeout(timer);
    }, [data, handleAutoSave, validation, transcriptionData, preGuiaTranscript, serializeDataState]);
    // ----------------------------

    const submit = (e) => {
        e.preventDefault();
        
        // Validação de Duração entre Pré-guia e Guia Produzida
        const durPre = validation.preGuia?.results?.duration;
        const durAud = validation.audio?.results?.duration;
        if (durPre && durAud && durAud < durPre - 5) {
            Swal.fire({
                icon: 'error',
                title: 'Diferença de Duração',
                text: 'Mesmo com mudanças de andamento uma guia produzida não pode ter mais do que 5 segundos a menos do que um pré-guia.',
                confirmButtonColor: '#ef4444'
            });
            setValidation(prev => ({
                ...prev,
                audio: {
                    status: 'error',
                    results: { passed: false, reasons: ['Mesmo com mudanças de andamento uma guia produzida não pode ter mais do que 5 segundos a menos do que um pré-guia.'] }
                },
                preGuia: {
                    status: 'error',
                    results: { passed: false, reasons: ['Mesmo com mudanças de andamento uma guia produzida não pode ter mais do que 5 segundos a menos do que um pré-guia.'] }
                }
            }));
            return;
        }
        
        if (data.track_type === 'produzida' && !data.is_instrumental && preGuiaTranscript && data.lyrics) {
            const isDivergenceAccepted = divergenceAcceptedRef.current || 
                validation.preGuia?.results?.divergenceAccepted === true;

            if (!isDivergenceAccepted) {
                const containment = checkPreGuiaContainment(preGuiaTranscript, data.lyrics);
                if (!containment.passed) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Divergência de Conteúdo',
                        text: 'Sua pré-guia não está refletindo a guia produzida. Revise ambos os áudios ou ajuste a letra transcrita correspondente.',
                        confirmButtonColor: '#ef4444'
                    }).then(() => {
                        setActiveSection('audio');
                        setTimeout(() => {
                            document.getElementById('section-audio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 300);
                    });
                    
                    setValidation(prev => ({
                        ...prev,
                        audio: {
                            status: 'error',
                            results: { passed: false, reasons: ['Sua pré-guia não está refletindo a guia produzida. Revise ambos os áudios ou ajuste a letra transcrita correspondente.'] }
                        },
                        preGuia: {
                            status: 'error',
                            results: { passed: false, reasons: ['Sua pré-guia não está refletindo a guia produzida. Revise ambos os áudios ou ajuste a letra transcrita correspondente.'] }
                        }
                    }));
                    return;
                }
            }
        }
        
        const totalShare = data.composers.reduce((acc, curr) => acc + parseFloat(curr.share || 0), 0);
        if (Math.abs(totalShare - 100) > 0.01) {
            Swal.fire({
                icon: 'warning',
                title: 'Ajuste os percentuais',
                text: `A soma das participações deve ser exatamente 100%. Atualmente está em ${totalShare.toFixed(2)}%.`,
                confirmButtonColor: '#6366f1'
            });
            return;
        }

        if (data.category_ids.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione um gênero',
                text: 'Escolha pelo menos um gênero musical para sua obra.',
                confirmButtonColor: '#6366f1'
            });
            return;
        }

        const cost = parseInt(safeSettings.registration_cost ?? 0);
        const userCredits = parseInt(auth.user.credits || 0);
        const isEditingPublished = music && music.status === 'published';

        if (!isEditingPublished && cost > 0 && userCredits < cost) {
            Swal.fire({
                title: 'Saldo Insuficiente',
                text: `${auth.user.name.split(' ')[0]}! Olha, vi que você não tá com créditos suficientes para efetuar o cadastro da sua música. Você pode:`,
                icon: 'warning',
                showDenyButton: true,
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-shopping-cart mr-2"></i> Comprar Créditos',
                denyButtonText: '<i class="fas fa-list mr-2"></i> Minhas Músicas',
                cancelButtonText: 'Cancelar',
                buttonsStyling: false,
                customClass: {
                    popup: 'rounded-[32px] border-0 shadow-2xl',
                    title: 'text-2xl font-black text-slate-800 mb-2',
                    htmlContainer: 'text-slate-500 font-medium mb-6',
                    confirmButton: 'rounded-full px-7 py-3 font-black text-[13px] uppercase tracking-[0.1em] bg-[#6366f1] text-white shadow-xl shadow-indigo-100 hover:bg-indigo-700 hover:scale-105 transition-all mx-2 mb-[10px] cursor-pointer',
                    denyButton: 'rounded-full px-7 py-3 font-black text-[13px] uppercase tracking-[0.1em] bg-[#94a3b8] text-white shadow-lg hover:bg-slate-500 hover:scale-105 transition-all mx-2 mb-[10px] cursor-pointer',
                    cancelButton: 'rounded-full px-7 py-3 font-black text-[13px] uppercase tracking-[0.1em] bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-all mx-2 mb-[10px] shadow-sm cursor-pointer'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    window.dispatchEvent(new CustomEvent('openCreditModal'));
                } else if (result.isDenied) {
                    router.visit('/escritorio-virtual?v=musicas');
                }
            });
            return;
        }

        transform((dataToSubmit) => {
            const transformed = { ...dataToSubmit };
            const fileFields = ['pre_guia_file', 'audio_file', 'playback_file', 'cover_image'];
            
            fileFields.forEach(field => {
                if (typeof transformed[field] === 'string') {
                    delete transformed[field]; // Remove strings para o laravel não acusar o erro "Must be a file"
                }
            });

            if (musicId) {
                transformed.music_id = musicId;
            }

            // Injetar o metadata atualizado com transcrições e validações para não perder no banco ao cadastrar/atualizar
            transformed.metadata = JSON.stringify({
                validation: validation,
                transcription: transcriptionData,
                pre_guia_transcript: preGuiaTranscript,
                vocal_genders: data.vocal_genders ?? []
            });

            ['composers', 'category_ids', 'chorus_settings'].forEach(key => {
                if (transformed[key]) transformed[key] = JSON.stringify(transformed[key]);
            });

            return transformed;
        });

        post('/escritorio-virtual/musicas', {
            forceFormData: true,
            onSuccess: (page) => {
                // Notificar o componente de saldo da atualização dos créditos
                window.dispatchEvent(new CustomEvent('creditsUpdated'));

                const hasAudioChanged = data.audio_file instanceof File || data.pre_guia_file instanceof File || data.playback_file instanceof File;
                const willBeAudited = !music || music.status !== 'published' || hasAudioChanged;
                const targetId = page?.props?.saved_music_id || musicId || music?.id;

                Swal.fire({
                    title: music ? 'Obra Atualizada!' : 'Obra Cadastrada!',
                    text: willBeAudited 
                        ? (music ? 'Sua música foi atualizada com sucesso e entrou em estado de aprovação manual. O que deseja fazer agora?' : 'Sua música foi salva com sucesso e entrou em estado de aprovação manual. O que deseja fazer agora?')
                        : 'Alterações salvas com sucesso no catálogo. O que deseja fazer agora?',
                    icon: 'success',
                    showCancelButton: true,
                    showDenyButton: true,
                    confirmButtonText: '<i class="fas fa-check-double mr-2"></i> Ir para a Curadoria',
                    denyButtonText: '<i class="fas fa-list mr-2"></i> Ir para o Catálogo',
                    cancelButtonText: '<i class="fas fa-pen-to-square mr-2"></i> Permanecer no Cadastro',
                    buttonsStyling: false,
                    reverseButtons: false,
                    customClass: {
                        popup: 'rounded-[32px] border-0 shadow-2xl p-6',
                        title: 'text-2xl font-black text-slate-800 mb-2',
                        htmlContainer: 'text-slate-500 font-medium mb-6',
                        actions: 'gap-3 flex-wrap justify-center',
                        confirmButton: 'rounded-2xl px-6 py-3 font-black text-[11px] uppercase tracking-wider bg-cyan-600 hover:bg-cyan-700 text-white shadow-lg shadow-cyan-200/50 hover:scale-105 active:scale-95 transition-all cursor-pointer',
                        denyButton: 'rounded-2xl px-6 py-3 font-black text-[11px] uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200/50 hover:scale-105 active:scale-95 transition-all cursor-pointer',
                        cancelButton: 'rounded-2xl px-6 py-3 font-black text-[11px] uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-700 hover:scale-105 active:scale-95 transition-all cursor-pointer'
                    }
                }).then((result) => {
                    if (result.isConfirmed) {
                        // Acessar Curadoria (painel de curadoria para admin ou histórico para compositor)
                        router.visit(isAdmin ? '/admin/curadoria' : '/escritorio-virtual/musicas/history');
                    } else if (result.isDenied) {
                        // Ir para o catálogo (Minhas Músicas)
                        router.visit('/escritorio-virtual?v=musicas');
                    } else {
                        // Permanecer no cadastro: não redireciona para a listagem
                        if (targetId && !music) {
                            window.history.replaceState(null, '', `/escritorio-virtual/musicas/${targetId}/editar`);
                        }
                    }
                });
            },
            onError: (err) => {
                console.error('Erro ao cadastrar:', err);
                const firstErrorText = Object.values(err)[0];
                Swal.fire({
                    icon: 'error',
                    title: 'Ops!',
                    text: firstErrorText || 'Verifique todos os campos obrigatórios.',
                    confirmButtonColor: '#ef4444'
                }).then(() => {
                    const txt = String(firstErrorText || '');
                    if (txt.includes('não podem ser o mesmo') || txt.includes('Playback') || txt.includes('duplicado') || txt.includes('já foi cadastrado')) {
                        setActiveSection('audio');
                        setTimeout(() => {
                            document.getElementById('section-audio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 300);
                    }
                });
            }
        });
    };


    const isValidAudioFile = (file) => {
        if (!file) return false;
        if (file.type && file.type.startsWith('audio/')) return true;
        const ext = file.name ? file.name.split('.').pop().toLowerCase() : '';
        return ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'webm', 'wma', 'aiff', 'alac'].includes(ext);
    };

    const isSlotLocked = (slot) => {
        if (slot === 'pre_guia_file') {
            return Boolean(analyzing.preGuia || validation.preGuia.status === 'loading');
        }
        if (slot === 'playback_file') {
            return Boolean(
                (!data.pre_guia_file && !previews.preGuia) || 
                validation.preGuia.status !== 'success' || 
                analyzing.playback || 
                validation.playback.status === 'loading'
            );
        }
        if (slot === 'audio_file') {
            return Boolean(
                analyzing.audio || 
                validation.audio.status === 'loading' || (
                    data.is_instrumental
                        ? ((!data.pre_guia_file && !previews.preGuia) || validation.preGuia.status !== 'success')
                        : ((!data.playback_file && !previews.playback) || validation.playback.status !== 'success')
                )
            );
        }
        return false;
    };

    const handleSlotDragEnter = (e, slot) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounters.current[slot] = (dragCounters.current[slot] || 0) + 1;
        if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
            setDragOverSlot(slot);
        }
    };

    const handleSlotDragOver = (e, slot) => {
        e.preventDefault();
        e.stopPropagation();
        if (isSlotLocked(slot)) {
            e.dataTransfer.dropEffect = 'none';
        } else {
            e.dataTransfer.dropEffect = 'copy';
        }
    };

    const handleSlotDragLeave = (e, slot) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounters.current[slot] = Math.max(0, (dragCounters.current[slot] || 1) - 1);
        if (dragCounters.current[slot] === 0) {
            setDragOverSlot(prev => prev === slot ? null : prev);
        }
    };

    const handleSlotDrop = (e, slot) => {
        e.preventDefault();
        e.stopPropagation();
        dragCounters.current[slot] = 0;
        setDragOverSlot(null);

        if (isSlotLocked(slot)) {
            Swal.fire({
                icon: 'info',
                title: 'Etapa Bloqueada',
                text: 'Suba os arquivos na ordem indicada para desbloquear as próximas etapas.',
                confirmButtonColor: '#4f46e5'
            });
            return;
        }

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            const file = files[0];
            if (isValidAudioFile(file)) {
                handleFileChange(file, slot);
            } else {
                Swal.fire({
                    icon: 'warning',
                    title: 'Formato Não Suportado',
                    text: 'Por favor, arraste um arquivo de áudio válido (MP3, WAV, M4A, etc.).',
                    confirmButtonColor: '#f59e0b'
                });
            }
        }
    };

    const handleFileChange = async (eOrFile, field) => {
        let file = null;
        let inputTarget = null;

        if (eOrFile instanceof File) {
            file = eOrFile;
        } else if (eOrFile?.target?.files?.[0]) {
            file = eOrFile.target.files[0];
            inputTarget = eOrFile.target;
        }

        if (!file) return;

        // Verificar se é o mesmo arquivo já selecionado em outro slot do mesmo cadastro (exceto se track_type for pre-guia)
        const otherSlots = {
            pre_guia_file: { name: 'Pré-guia', key: 'preGuia' },
            audio_file: { name: 'Guia Produzida', key: 'audio' },
            playback_file: { name: 'Playback', key: 'playback' }
        };

        let isDuplicateInternal = false;
        let duplicateSlotName = '';
        let duplicateSlotKey = '';
        
        if (field !== 'cover_image') {
            Object.keys(otherSlots).forEach(otherKey => {
                if (otherKey !== field) {
                    // Se for comparação entre pre_guia e audio, só valida se for track_type produzida
                    const isPreGuiaVsAudio = (field === 'pre_guia_file' && otherKey === 'audio_file') || 
                                             (field === 'audio_file' && otherKey === 'pre_guia_file');
                    
                    if (isPreGuiaVsAudio && data.track_type !== 'produzida') {
                        return;
                    }

                    const otherFile = data[otherKey];
                    if (otherFile instanceof File) {
                        if (otherFile.name === file.name && otherFile.size === file.size) {
                            isDuplicateInternal = true;
                            duplicateSlotName = otherSlots[otherKey].name;
                            duplicateSlotKey = otherSlots[otherKey].key;
                        }
                    } else if (typeof otherFile === 'string') {
                        const originalName = music?.metadata?.original_names?.[otherKey];
                        if (originalName && originalName === file.name) {
                            isDuplicateInternal = true;
                            duplicateSlotName = otherSlots[otherKey].name;
                            duplicateSlotKey = otherSlots[otherKey].key;
                        }
                    }
                }
            });
        }

        if (isDuplicateInternal) {
            // Mensagem contextual: descreve o problema do ponto de vista de quem está sendo enviado agora
            const currentSlotName = otherSlots[field]?.name ?? field;
            let msg = `O arquivo selecionado para "${currentSlotName}" já está em uso no slot "${duplicateSlotName}". Por favor, selecione arquivos diferentes para cada slot.`;

            const isPreGuiaVsAudio = (field === 'pre_guia_file' && duplicateSlotName === 'Guia Produzida') || 
                                     (field === 'audio_file' && duplicateSlotName === 'Pré-guia');
            if (isPreGuiaVsAudio) {
                msg = 'A Pré-guia e a Guia Produzida não podem ser o mesmo arquivo de áudio.';
            } else if (field === 'playback_file') {
                msg = 'O Playback deve ser estritamente instrumental e não pode ser o mesmo arquivo que a Pré-guia ou a Guia Produzida.';
            } else if (duplicateSlotName === 'Playback') {
                msg = `O arquivo selecionado para "${currentSlotName}" já está sendo usado como Playback. Selecione um arquivo diferente.`;
            }

            // ⚠️ IMPORTANTE: Marcar com erro APENAS o slot que está sendo enviado agora.
            // O slot que já estava validado (duplicateSlotKey) NÃO deve ser invalidado —
            // ele já passou pela validação anteriormente e continua correto.
            const currentSlotKey = otherSlots[field]?.key ?? field;
            setValidation(prev => ({
                ...prev,
                [currentSlotKey]: {
                    status: 'error',
                    results: { passed: false, reasons: [msg] }
                }
            }));

            Swal.fire({
                icon: 'error',
                title: 'Arquivo Duplicado',
                text: msg,
                confirmButtonColor: '#ef4444'
            }).then(() => {
                setActiveSection('audio');
                setTimeout(() => {
                    document.getElementById('section-audio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 300);
            });
            if (inputTarget) inputTarget.value = '';
            return;
        }

        // Apenas a Guia Produzida (audio_file) pode disparar o diálogo de substituição/novo arranjo.
        // O envio de playback ou pré-guia NÃO deve exibir esse alerta travando o fluxo.
        const isAudioSlot = field === 'audio_file';
        const hasExistingAudioInSlot = Boolean(
            music?.id && (
                music[field] || 
                data[field] || 
                (field === 'audio_file' && previews.audio)
            )
        );

        let skipTranscription = false;

        if (isAudioSlot && hasExistingAudioInSlot) {
            const slotTitle = otherSlots[field]?.name || 'Áudio';

            // ALERTA 1: Pergunta se é o mesmo áudio com ajustes de edição ou um novo arranjo
            const choice = await Swal.fire({
                title: 'Substituição de Áudio',
                html: `
                    <div class="text-left space-y-4">
                        <div class="bg-indigo-50/80 border border-indigo-100 p-4 rounded-2xl">
                            <p class="text-xs text-indigo-950 font-bold leading-relaxed">
                                Você está substituindo o arquivo de <strong>${slotTitle}</strong> desta música já cadastrada.
                            </p>
                        </div>
                        <p class="text-sm font-black text-slate-800 leading-snug">
                            O áudio é o mesmo do atual e o que mudou foram apenas aspectos de edição como efeitos e equalizações ou se trata de um novo arranjo?
                        </p>
                        <div class="space-y-2 mt-3">
                            <div class="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                                <span class="text-xs font-black text-slate-800 block">🎧 Apenas Ajustes de Edição (Mesmo Áudio)</span>
                                <span class="text-[11px] text-slate-500 block mt-0.5">Efeitos, equalizações e mixagens. Mantém as letras, cifras e sincronizações atuais sem reprocessar transcrição.</span>
                            </div>
                            <div class="p-3 bg-purple-50 border border-purple-200 rounded-xl">
                                <span class="text-xs font-black text-purple-900 block">🎼 Novo Arranjo</span>
                                <span class="text-[11px] text-purple-700 block mt-0.5">Mudança melódica, nova gravação vocal/instrumental ou alteração estrutural no áudio.</span>
                            </div>
                        </div>
                    </div>
                `,
                icon: 'question',
                showCancelButton: true,
                showDenyButton: true,
                confirmButtonText: '<i class="fas fa-sliders-h mr-1.5"></i> Apenas Ajustes de Edição',
                denyButtonText: '<i class="fas fa-wand-magic-sparkles mr-1.5"></i> Novo Arranjo',
                buttonsStyling: false,
                customClass: {
                    popup: 'rounded-[32px] border-0 shadow-2xl p-6 sm:p-8',
                    actions: 'gap-3 mt-6 flex flex-wrap items-center justify-center',
                    confirmButton: 'rounded-full px-6 py-3.5 font-black text-xs uppercase tracking-wider bg-indigo-600 text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700 hover:scale-105 transition-all cursor-pointer',
                    denyButton: 'rounded-full px-6 py-3.5 font-black text-xs uppercase tracking-wider bg-purple-600 text-white shadow-lg shadow-purple-100 hover:bg-purple-700 hover:scale-105 transition-all cursor-pointer',
                    cancelButton: 'rounded-full px-6 py-3.5 font-black text-xs uppercase tracking-wider bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-all cursor-pointer'
                }
            });

            if (choice.isDismissed) {
                // Usuário cancelou ou fechou o modal
                if (inputTarget) inputTarget.value = '';
                return;
            }

            if (choice.isDenied) {
                // Usuário marcou "Novo Arranjo" -> ALERTA 2 informando nova transcrição e perda de alterações
                const confirmNewArrangement = await Swal.fire({
                    title: 'Atenção: Nova Transcrição',
                    html: `
                        <div class="text-left space-y-3">
                            <div class="bg-amber-50 border border-amber-200 p-4 rounded-2xl text-amber-900 text-xs leading-relaxed font-medium">
                                <p class="font-black text-amber-950 mb-1 flex items-center gap-1.5">
                                    <i class="fas fa-exclamation-triangle text-amber-600"></i>
                                    Alterações anteriores serão perdidas
                                </p>
                                Esse processo irá efetuar uma <strong>nova transcrição do áudio</strong> e as alterações serão perdidas.
                            </div>
                            <p class="text-xs text-slate-600 font-medium">
                                Quaisquer edições manuais anteriores na letra, marcações e sincronizações serão substituídas pela nova transcrição gerada pela IA.
                            </p>
                            <p class="text-xs font-bold text-slate-800">
                                Deseja realmente prosseguir com o novo arranjo?
                            </p>
                        </div>
                    `,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Sim, Iniciar Nova Transcrição',
                    cancelButtonText: 'Cancelar',
                    buttonsStyling: false,
                    customClass: {
                        popup: 'rounded-[32px] border-0 shadow-2xl p-6 sm:p-8',
                        actions: 'gap-3 mt-6 flex flex-wrap items-center justify-center',
                        confirmButton: 'rounded-full px-7 py-3.5 font-black text-xs uppercase tracking-wider bg-rose-600 text-white shadow-lg shadow-rose-100 hover:bg-rose-700 hover:scale-105 transition-all cursor-pointer',
                        cancelButton: 'rounded-full px-7 py-3.5 font-black text-xs uppercase tracking-wider bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-all cursor-pointer'
                    }
                });

                if (!confirmNewArrangement.isConfirmed) {
                    // Cancelou no alerta 2
                    if (inputTarget) inputTarget.value = '';
                    return;
                }

                skipTranscription = false;
            } else if (choice.isConfirmed) {
                // Usuário escolheu "Apenas Ajustes de Edição (Mesmo Áudio)"
                skipTranscription = true;
            }
        }

        if (field === 'pre_guia_file') {
            backupPreGuiaRef.current = {
                file: data.pre_guia_file,
                preview: previews.preGuia,
                name: localOriginalNames.pre_guia_file || (music?.metadata?.original_names?.pre_guia_file) || '',
                transcript: preGuiaTranscriptRef.current,
                validation: validationRef.current?.preGuia
            };
            isPreGuiaPendingDecisionRef.current = false;
            divergenceAcceptedRef.current = false;
        }

        setLocalOriginalNames(prev => ({ ...prev, [field]: file.name }));
        setData(field, file);
        
        // Gerar previews
        if (field === 'cover_image') {
            const reader = new FileReader();
            reader.onloadend = () => setPreviews(prev => ({ ...prev, cover: reader.result }));
            reader.readAsDataURL(file);
        } else {
            const previewField = field === 'audio_file' ? 'audio' :
                                field === 'pre_guia_file' ? 'preGuia' : 'playback';
            const internalSlot = field === 'audio_file' ? 'audio' :
                                field === 'pre_guia_file' ? 'preGuia' : 'playback';
            
            setPreviews(prev => ({ ...prev, [previewField]: URL.createObjectURL(file) }));

            // Iniciar Validação Técnica (repassando se deve pular transcrição)
            runTechnicalValidation(internalSlot, file, { skipTranscription });
        }
    };

    const showPreGuiaDivergenceModal = async (newTranscript, prodLyrics, similarityRatio) => {
        const similarityPct = (similarityRatio * 100).toFixed(1);

        const result = await Swal.fire({
            title: 'Divergência de Conteúdo',
            html: `
                <div class="text-left space-y-4">
                    <div class="bg-amber-50 border border-amber-200/80 p-5 rounded-[24px] mb-4 text-center">
                        <span class="text-3xl font-black text-amber-600">${similarityPct}%</span>
                        <p class="text-xs font-bold text-amber-900 mt-1">Presença da Pré-guia na Guia Produzida</p>
                        <p class="text-[11px] font-medium text-slate-500 mt-2">
                            A letra cantada na nova pré-guia diverge da letra gravada na guia produzida.
                        </p>
                    </div>
                    
                    <p class="text-xs text-slate-500 font-bold mb-2">Compare abaixo os textos transcritos de ambos os áudios:</p>
                    
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[240px] overflow-y-auto pr-1 custom-scrollbar">
                        <div class="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                            <span class="text-[10px] font-black text-indigo-600 uppercase tracking-wider block mb-2">
                                <i class="fas fa-microphone mr-1.5"></i> 1. Nova Pré-guia Enviada
                            </span>
                            <div class="text-xs text-slate-700 whitespace-pre-line font-medium leading-relaxed">
                                ${newTranscript || 'Nenhuma transcrição identificada.'}
                            </div>
                        </div>
                        <div class="bg-purple-50/50 p-4 rounded-2xl border border-purple-100">
                            <span class="text-[10px] font-black text-purple-600 uppercase tracking-wider block mb-2">
                                <i class="fas fa-music mr-1.5"></i> 3. Guia Produzida Gravada
                            </span>
                            <div class="text-xs text-slate-700 whitespace-pre-line font-medium leading-relaxed">
                                ${prodLyrics || 'Nenhuma transcrição disponível.'}
                            </div>
                        </div>
                    </div>
                    
                    <div class="bg-indigo-50/50 border border-indigo-200/60 p-4 rounded-2xl text-xs font-bold text-indigo-950 leading-normal flex items-start gap-3 mt-4">
                        <i class="fas fa-question-circle text-indigo-600 text-base mt-0.5 shrink-0"></i>
                        <div>
                            <span class="block font-black text-indigo-900 text-xs mb-0.5">Deseja manter a nova pré-guia mesmo com a diferença?</span>
                            <span class="text-[11px] text-slate-600 font-normal">
                                Se confirmar, o novo arquivo será mantido, versionado e a alteração entrará para o histórico (LOG) da obra. Caso contrário, a pré-guia anterior continuará ativa.
                            </span>
                        </div>
                    </div>
                </div>
            `,
            width: '720px',
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-check mr-2"></i> Sim, Manter Nova Pré-guia',
            cancelButtonText: '<i class="fas fa-times mr-2"></i> Não, Manter Pré-guia Anterior',
            confirmButtonColor: '#4f46e5',
            cancelButtonColor: '#64748b',
            reverseButtons: true,
            allowOutsideClick: false,
            allowEscapeKey: false,
            customClass: {
                popup: 'rounded-[32px] border-0 shadow-2xl p-6 sm:p-8',
                title: 'text-2xl font-black text-slate-800 pt-2',
                confirmButton: 'rounded-2xl px-6 py-3.5 font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-100 hover:scale-105 transition-all cursor-pointer',
                cancelButton: 'rounded-2xl px-6 py-3.5 font-black text-xs uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all cursor-pointer'
            }
        });

        return result.isConfirmed;
    };

    // ─── Histórico de transcrições ─────────────────────────────────────────────
    const fetchTranscriptionHistory = useCallback(async () => {
        const mid = musicId || music?.id;
        if (!mid) return;
        setHistoryLoading(true);
        try {
            const res = await axios.get(`/escritorio-virtual/musicas/${mid}/transcription-history`, {
                headers: { 'X-No-Loader': 'true' }
            });
            if (res.data.success) {
                setTranscriptionHistory(res.data.history || []);
            }
        } catch (e) {
            console.warn('[History] Falha ao buscar histórico:', e);
        } finally {
            setHistoryLoading(false);
        }
    }, [musicId, music?.id]);

    const handleTranscribe = useCallback(async (explicitFile = null, isValidationOnly = false, showSuccessAlert = false) => {
        const currentData = dataRef.current;
        if (currentData.is_instrumental) {
            Swal.fire({ icon: 'error', title: 'Erro', text: 'Esta música é instrumental. Não é possível fazer a transcrição.' });
            return;
        }

        const validExplicit = (explicitFile instanceof File || typeof explicitFile === 'string') ? explicitFile : null;
        const activeFile = validExplicit || currentData.audio_file;

        if (!activeFile && currentData.track_type === 'produzida') {
            Swal.fire({ icon: 'warning', title: 'Atenção', text: 'Faça o upload da Guia Produzida primeiro.' });
            return;
        }

        setIsTranscribing(true);

        const cost = 0; // Transcrição inclusa no cadastro
        const formData = new FormData();
        const fileToTranscribe = isValidationOnly 
            ? (validExplicit || currentData.pre_guia_file || music?.pre_guia_file)
            : (currentData.track_type === 'produzida' ? (validExplicit || currentData.audio_file || music?.audio_file) : (validExplicit || currentData.pre_guia_file || music?.pre_guia_file));
        
        if (!fileToTranscribe) {
            setIsTranscribing(false);
            return;
        }

        if (typeof fileToTranscribe === 'string') {
            let cleanPath = fileToTranscribe.replace(/^https?:\/\/[^\/]+/, '');
            cleanPath = cleanPath.replace(/^\/?storage\//i, '');
            formData.append('audio_path', cleanPath);
        } else if (fileToTranscribe instanceof File || fileToTranscribe instanceof Blob) {
            formData.append('audio', fileToTranscribe);
        }
        formData.append('title', currentData.title || 'Música sem título');
        formData.append('track_type', currentData.track_type);
        formData.append('is_instrumental', currentData.is_instrumental ? '1' : '0');
        formData.append('is_validation_only', isValidationOnly ? '1' : '0');
        formData.append('slot', isValidationOnly ? 'preGuia' : (currentData.track_type === 'produzida' ? 'audio' : 'preGuia'));
        if (musicId || music?.id) {
            formData.append('music_id', musicId || music?.id);
        }

        // 🎵 Parâmetros para melhorar acurácia da transcrição
        // word_boost: palavras únicas da letra já salva (para o modelo priorizar termos conhecidos)
        const existingLyrics = currentData.lyrics || '';
        if (existingLyrics.trim().length > 10) {
            const words = existingLyrics
                .toLowerCase()
                .replace(/[^a-záàâãéèêíïóôõöúüçñ\s]/gi, ' ')
                .split(/\s+/)
                .filter(w => w.length > 3)
                .filter((w, i, arr) => arr.indexOf(w) === i)
                .slice(0, 200); // máximo 200 palavras únicas
            if (words.length > 0) {
                formData.append('word_boost', JSON.stringify(words));
            }
        }
        // context_prompt: contexto textual para o modelo Universal-3.5 Pro
        const titleForPrompt = currentData.title || 'música';
        formData.append('context_prompt', `Esta é uma letra de música chamada "${titleForPrompt}" em português brasileiro. As palavras devem ser reconhecidas como letras de música, com expressões típicas do cancioneiro popular brasileiro.`);

        try {
            const response = await axios.post('/escritorio-virtual/musicas/transcribe', formData, {
                headers: { 'X-No-Loader': 'true' },
                timeout: 300000 // 5 minutos — AssemblyAI pode levar alguns minutos para músicas longas
            });
            if (response.data.success) {
                // O sistema de IA retorna 'subtitles' ou 'transcript'
                const transcriptData = response.data.subtitles || [];
                let transcriptText = response.data.transcript || transcriptData.map(c => c.text).join('\n');
                transcriptText = normalizeLyricsByUppercase(transcriptText, currentData?.title, currentData?.composers);
                
                let isDivergent = false;

                if (!currentData.is_instrumental && transcriptText.trim().length < 3) {
                    const isAudioSlot = !isValidationOnly;
                    const isDemo = currentData.track_type === 'demo';
                    const slotKey = isValidationOnly ? 'preGuia' : (isDemo ? 'preGuia' : 'audio');
                    const slotName = slotKey === 'preGuia' ? 'Pré-guia' : 'Guia Produzida';
                    const errorMsg = `A ${slotName} não contém letra/voz identificável. Por favor, envie um arquivo cantado.`;
                    
                    Swal.fire({
                        icon: 'error',
                        title: 'Arquivo sem Voz',
                        text: errorMsg,
                        confirmButtonColor: '#ef4444'
                    });

                    let next = { ...validationRef.current };
                    next[slotKey] = {
                        status: 'error',
                        results: { passed: false, reasons: [errorMsg] }
                    };
                    setValidation(next);

                    if (isAudioSlot) {
                        setTranscriptionData([]);
                        setData('lyrics', '');
                    } else {
                        setPreGuiaTranscript('');
                    }

                    handleAutoSave({
                        ...currentData,
                        _validationState: next
                    });
                    
                    setIsTranscribing(false);
                    return;
                }

                if (isValidationOnly) {
                    let next = { ...validationRef.current };

                    if (currentData.lyrics) {
                        const containment = checkPreGuiaContainment(transcriptText, currentData.lyrics);
                        console.log(`[Lyrics Containment] PreGuia finished. Containment: ${(containment.ratio * 100).toFixed(2)}%`);
                        if (!containment.passed) {
                            isDivergent = true;

                            // Perguntar ao usuário se ele deseja manter mesmo com a diferença
                            const keepNewPreGuia = await showPreGuiaDivergenceModal(
                                transcriptText, 
                                currentData.lyrics, 
                                containment.ratio
                            );

                            if (keepNewPreGuia) {
                                // Usuário escolheu SIM: manter e versionar no histórico (LOG)
                                divergenceAcceptedRef.current = true;
                                isPreGuiaPendingDecisionRef.current = false;
                                setPreGuiaTranscript(transcriptText);

                                next.preGuia = {
                                    status: 'success',
                                    results: {
                                        ...next.preGuia?.results,
                                        passed: true,
                                        reasons: [],
                                        divergenceAccepted: true
                                    }
                                };
                                if (next.audio?.results?.reasons?.[0]?.includes('refletindo') || next.audio?.status === 'loading' || next.audio?.status === 'error') {
                                    next.audio = {
                                        status: 'success',
                                        results: { ...next.audio?.results, passed: true, reasons: [] }
                                    };
                                }
                                setValidation(next);

                                // Forçar envio da nova pré-guia para o backend versionar e registrar no log
                                await handleAutoSave({
                                    ...dataRef.current,
                                    pre_guia_file: fileToTranscribe,
                                    _validationState: next,
                                    _transcriptionData: transcriptionDataRef.current,
                                    _preGuiaTranscript: transcriptText,
                                    _forceFiles: ['pre_guia_file']
                                });

                                Swal.fire({
                                    icon: 'success',
                                    title: 'Pré-guia Atualizada',
                                    text: 'A nova pré-guia foi mantida e versionada com sucesso no histórico da música.',
                                    timer: 3000,
                                    showConfirmButton: false
                                });
                            } else {
                                // Usuário escolheu NÃO: nada deve acontecer, o arquivo existente continua
                                isPreGuiaPendingDecisionRef.current = false;
                                const backup = backupPreGuiaRef.current;

                                setData('pre_guia_file', backup.file);
                                setPreviews(prev => ({ ...prev, preGuia: backup.preview }));
                                if (backup.name) {
                                    setLocalOriginalNames(prev => ({ ...prev, pre_guia_file: backup.name }));
                                }
                                setPreGuiaTranscript(backup.transcript);

                                const restoredValidation = {
                                    ...validationRef.current,
                                    preGuia: backup.validation || { status: 'success', results: { passed: true, reasons: [] } },
                                    audio: {
                                        status: 'success',
                                        results: { ...validationRef.current.audio?.results, passed: true, reasons: [] }
                                    }
                                };
                                setValidation(restoredValidation);

                                const fileInput = document.getElementById('preGuiaInput');
                                if (fileInput) fileInput.value = '';

                                if (preGuiaRef.current && backup.preview) {
                                    preGuiaRef.current.src = backup.preview;
                                    lastPreGuiaSrc.current = backup.preview;
                                }

                                lastSavedFiles.current['pre_guia_file'] = backup.file;

                                Swal.fire({
                                    icon: 'info',
                                    title: 'Alteração Cancelada',
                                    text: 'A pré-guia anterior foi mantida sem alterações.',
                                    timer: 2500,
                                    showConfirmButton: false
                                });
                            }

                            setIsTranscribing(false);
                            return;
                        } else {
                            // Não houve divergência, pré-guia reflete a guia produzida
                            isPreGuiaPendingDecisionRef.current = false;
                            setPreGuiaTranscript(transcriptText);

                            if (next.audio?.results?.reasons?.[0]?.includes('refletindo') || next.audio?.status === 'loading') {
                                next.audio = { status: 'success', results: { ...next.audio?.results, passed: true, reasons: [] } };
                            }
                            if (next.preGuia?.results?.reasons?.[0]?.includes('refletindo') || next.preGuia?.status === 'loading') {
                                next.preGuia = { status: 'success', results: { ...next.preGuia?.results, passed: true, reasons: [] } };
                            }
                            setValidation(next);

                            handleAutoSave({
                                ...currentData,
                                pre_guia_file: fileToTranscribe,
                                _validationState: next,
                                _transcriptionData: transcriptionDataRef.current,
                                _preGuiaTranscript: transcriptText,
                                _forceFiles: ['pre_guia_file']
                            });
                        }
                    } else {
                        // Sem letra da guia produzida ainda
                        isPreGuiaPendingDecisionRef.current = false;
                        setPreGuiaTranscript(transcriptText);

                        if (next.preGuia?.status === 'loading') {
                            next.preGuia = { status: 'success', results: { ...next.preGuia?.results, passed: true, reasons: [] } };
                        }
                        setValidation(next);

                        handleAutoSave({
                            ...currentData,
                            pre_guia_file: fileToTranscribe,
                            _validationState: next,
                            _transcriptionData: transcriptionDataRef.current,
                            _preGuiaTranscript: transcriptText,
                            _forceFiles: ['pre_guia_file']
                        });
                    }
                } else {
                    rawTranscriptionRef.current = JSON.parse(JSON.stringify(transcriptData));
                    setTranscriptionData(transcriptData);
                    setData('lyrics', transcriptText);
                    setTranscriptionVersion(v => v + 1); // força re-render + reset das abas por palavra/frase/completa
                    fetchTranscriptionHistory();
                    
                    let next = { ...validationRef.current };
                    if (preGuiaTranscriptRef.current) {
                        const containment = checkPreGuiaContainment(preGuiaTranscriptRef.current, transcriptText);
                        console.log(`[Lyrics Containment] Produced Guide finished. Containment: ${(containment.ratio * 100).toFixed(2)}%`);
                        if (!containment.passed) {
                            isDivergent = true;
                            showLyricsComparisonModal(preGuiaTranscriptRef.current, transcriptText, containment.ratio * 100);
                            next = {
                                ...next,
                                audio: {
                                    status: 'error',
                                    results: { passed: false, reasons: ['Sua pré-guia não está refletindo a guia produzida. Revise ambos os áudios ou ajuste a letra transcrita correspondente.'] }
                                },
                                preGuia: {
                                    status: 'error',
                                    results: { passed: false, reasons: ['Sua pré-guia não está refletindo a guia produzida. Revise ambos os áudios ou ajuste a letra transcrita correspondente.'] }
                                }
                            };
                            setValidation(next);
                        } else {
                            if (next.audio?.results?.reasons?.[0]?.includes('refletindo') || next.audio?.status === 'loading') {
                                next.audio = { status: 'success', results: { ...next.audio?.results, passed: true, reasons: [] } };
                            }
                            if (next.preGuia?.results?.reasons?.[0]?.includes('refletindo') || next.preGuia?.status === 'loading') {
                                next.preGuia = { status: 'success', results: { ...next.preGuia?.results, passed: true, reasons: [] } };
                            }
                            setValidation(next);
                        }
                    } else {
                        if (next.audio?.status === 'loading') {
                            next.audio = { status: 'success', results: { ...next.audio?.results, passed: true, reasons: [] } };
                        }
                        setValidation(next);
                    }

                    // Forçar persistência imediata para evitar perda de estado em reloads
                    handleAutoSave({
                        ...currentData,
                        lyrics: transcriptText,
                        _validationState: next,
                        _transcriptionData: transcriptData,
                        _preGuiaTranscript: preGuiaTranscriptRef.current
                    });
                }
                
                if (response.data.duplicity_detected && !isValidationOnly && currentData.track_type === 'produzida') {
                    setDuplicityWarning(true);
                    setMaxSimilarity(response.data.max_similarity_percent || 85.0);
                    Swal.fire({
                        icon: 'warning',
                        title: 'Possível Duplicidade de Letra',
                        text: 'Atenção: Detectamos uma música já cadastrada com esta mesma letra. Sua obra passará por uma revisão humana.',
                        confirmButtonColor: '#6366f1'
                    });
                } else {
                    setDuplicityWarning(false);
                    setMaxSimilarity(0);
                    
                    if (!isValidationOnly && !isDivergent && showSuccessAlert) {
                        Swal.fire({
                            icon: 'success',
                            title: 'Transcrição Concluída!',
                            text: 'A letra e os timestamps foram gerados com sucesso.',
                            timer: 3000,
                            showConfirmButton: false
                        });
                    }
                }
            } else {
                if (!isValidationOnly) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro na Transcrição',
                        text: response.data.message || response.data.error || 'Não foi possível completar a transcrição.'
                    });
                } else {
                    // isValidationOnly=true: transcrição da pré-guia falhou no servidor.
                    // Não bloquear o fluxo — a análise espectral local já passou, então liberar o slot.
                    console.warn('[handleTranscribe] Transcrição da pré-guia falhou (success=false). Liberando slot com fallback gracioso.');
                    isPreGuiaPendingDecisionRef.current = false;
                    setValidation(prev => {
                        const next = { ...prev };
                        if (next.preGuia?.status === 'loading') {
                            next.preGuia = { status: 'success', results: { ...next.preGuia?.results, passed: true, reasons: [] } };
                        }
                        return next;
                    });
                }
            }
        } catch (error) {
            console.error('Erro na transcrição:', error);
            if (!isValidationOnly) {
                const errorMsg = error.response?.data?.message || error.response?.data?.error || 'Falha ao processar a transcrição. Tente novamente mais tarde.';
                Swal.fire({
                    icon: 'error',
                    title: 'Ops!',
                    text: errorMsg,
                });
            } else {
                // isValidationOnly=true: erro de rede/timeout na transcrição da pré-guia.
                // Não bloquear o fluxo — liberar o slot com fallback gracioso.
                console.warn('[handleTranscribe] Erro/timeout na transcrição da pré-guia (isValidationOnly). Liberando slot com fallback gracioso.', error?.message);
                isPreGuiaPendingDecisionRef.current = false;
                setValidation(prev => {
                    const next = { ...prev };
                    if (next.preGuia?.status === 'loading') {
                        next.preGuia = { status: 'success', results: { ...next.preGuia?.results, passed: true, reasons: [] } };
                    }
                    return next;
                });
            }
        } finally {
            setIsTranscribing(false);
        }
    }, [setData, handleAutoSave, fetchTranscriptionHistory]);

    const handleOpenHistory = useCallback(() => {
        setShowHistoryPanel(true);
        fetchTranscriptionHistory();
    }, [fetchTranscriptionHistory]);

    const handleRestoreHistory = useCallback((entry) => {
        if (!entry?.transcript_data || !entry?.transcript_text) return;
        rawTranscriptionRef.current = JSON.parse(JSON.stringify(entry.transcript_data));
        setTranscriptionData(entry.transcript_data);
        setData('lyrics', entry.transcript_text);
        setTranscriptionVersion(v => v + 1);
        setShowHistoryPanel(false);
        setHistoryCompareEntry(null);
        Swal.fire({
            icon: 'success',
            title: 'Versão Restaurada',
            text: `Transcrição de ${entry.created_at} restaurada com sucesso.`,
            timer: 3000,
            showConfirmButton: false
        });
    }, [setData]);
    // Carregar histórico de transcrições automaticamente ao carregar a página ou quando o ID da música estiver disponível
    useEffect(() => {
        if (musicId || music?.id) {
            fetchTranscriptionHistory();
        }
    }, [musicId, music?.id, fetchTranscriptionHistory]);
    // ──────────────────────────────────────────────────────────────────────────

    // Auto-transcription: dispara no mount da edição se houver arquivo salvo no servidor, mas sem transcrição JSON
    useEffect(() => {
        if (transcriptionData || isTranscribing || data.is_instrumental) return;

        // Se houver qualquer upload/análise ou validação técnica em andamento, NÃO disparar auto-transcrição por polling
        if (analyzing.audio || analyzing.preGuia || analyzing.playback) return;
        if (validation.audio?.status === 'loading' || validation.preGuia?.status === 'loading' || validation.playback?.status === 'loading') return;
        if (data.audio_file instanceof File || data.pre_guia_file instanceof File || data.playback_file instanceof File) return;

        const activeFile = data.track_type === 'produzida' ? data.audio_file : data.pre_guia_file;
        
        if (!activeFile || activeFile instanceof File) return;
        
        if (transcriptionAttemptedForRef.current === activeFile) return;
        transcriptionAttemptedForRef.current = activeFile;
        
        const showAlert = (data.track_type === 'produzida' && activeFile === data.audio_file);
        const timer = setTimeout(() => { handleTranscribe(activeFile, false, showAlert); }, 300);
        return () => clearTimeout(timer);
    }, [transcriptionData, isTranscribing, data.is_instrumental, data.track_type, data.audio_file, data.pre_guia_file, data.playback_file, analyzing, validation, handleTranscribe, music]);

    // Handlers para Geração de Capa com IA
    const openCoverAiModal = (e) => {
        if (e && typeof e.stopPropagation === 'function') {
            e.stopPropagation();
        }
        const defaultPrompt = `Desenvolva uma composição visual com forte apelo de produto fonográfico, transmitindo a sensação de um lançamento musical oficial, sofisticado e desejável.\nTrabalhe o impacto através de efeitos visuais atraentes, acabamento premium, composição, iluminação, contraste, profundidade, texturas e tratamento gráfico profissional.`;
        setCoverPrompt(prev => prev ? prev : defaultPrompt);
        setIsCoverAiModalOpen(true);
    };

    const handleCoverImagePaste = (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const blob = items[i].getAsFile();
                if (blob) {
                    if (coverCustomImages.length >= 3) {
                        Swal.fire({ icon: 'warning', title: 'Limite Atingido', text: 'Você pode anexar no máximo 3 imagens de referência.' });
                        return;
                    }
                    const reader = new FileReader();
                    reader.onload = (evt) => {
                        setCoverCustomImages(prev => [...prev, evt.target.result].slice(0, 3));
                    };
                    reader.readAsDataURL(blob);
                    e.preventDefault();
                    break;
                }
            }
        }
    };

    const handleCoverImageUpload = (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        files.forEach(file => {
            if (coverCustomImages.length >= 3) return;
            const reader = new FileReader();
            reader.onload = (evt) => {
                setCoverCustomImages(prev => [...prev, evt.target.result].slice(0, 3));
            };
            reader.readAsDataURL(file);
        });
    };

    const validatePromptContactInfo = (text) => {
        if (!text) return null;
        const lower = text.toLowerCase();

        // E-mails convencionais e camuflados (user@domain.com, joaoarrobagmailcom, etc.)
        if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(lower) ||
            /[a-z0-9._%+-]+(?:arroba|\(arroba\)|\[arroba\])[a-z0-9.-]+(?:ponto|\.)[a-z]{2,}/i.test(lower) ||
            /[a-z0-9._%+-]+arroba[a-z0-9.-]+(gmail|hotmail|yahoo|outlook|live|icloud|bol|uol)/i.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir endereços de e-mail no prompt.';
        }

        // URLs / links
        if (/(https?:\/\/|www\.)[a-z0-9.-]+\.[a-z]{2,}/i.test(lower) ||
            /\b(facebook|instagram|tiktok|youtube|twitter|x\.com|linkedin|whatsapp|telegram|kwai|spotify|deezer)\.(com|com\.br|net|me|gg|link|app)\b/i.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir links ou URLs no prompt.';
        }

        // Perfis de redes sociais
        if (/(?:@|insta\s*:|instagram\s*:|fb\s*:|facebook\s*:|tiktok\s*:|zap\s*:|whats\s*:|whatsapp\s*:)\s*@?[a-z0-9._]{3,30}/i.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir nomes de perfil em redes sociais (@usuário) no prompt.';
        }

        // Números de telefone (dígitos)
        if (/(?:\+?55\s*)?(?:\(?\b[1-9]{2}\)?\s*)?(?:9\s*)?[6-9]\d{3}[-\s\.]?\d{4}\b/.test(lower) || /\b[6-9]\d{7,10}\b/.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir números de telefone no prompt.';
        }

        // Números de telefone por extenso em português (sequência contígua de 5 ou mais palavras de números)
        if (/(?:\b(?:zero|dois|duas|três|tres|quatro|cinco|seis|meia|sete|oito|nove|um|uma)\b[\s,\.-]*){5,}/i.test(lower)) {
            return 'Por motivos de segurança e privacidade, não é permitido incluir números de telefone por extenso no prompt.';
        }

        return null;
    };

    const handleGenerateCoverWithAI = async () => {
        const contactError = validatePromptContactInfo(coverPrompt);
        if (contactError) {
            Swal.fire({
                icon: 'warning',
                title: 'Dados de Contato Detectados',
                text: contactError,
                confirmButtonColor: '#9333ea'
            });
            return;
        }

        if (auth.user.credits < aiCoverCost) {
            Swal.fire({
                icon: 'warning',
                title: 'Saldo Insuficiente',
                html: `Você possui <b>${auth.user.credits || 0} crédito(s)</b> e a geração de capa por IA requer <b>${aiCoverCost} crédito(s)</b>.`,
                showCancelButton: true,
                confirmButtonText: '<i class="fas fa-coins mr-1.5 text-amber-300"></i> Recarregar Créditos',
                cancelButtonText: '<i class="fas fa-arrow-left mr-1.5"></i> Entendi',
                buttonsStyling: false,
                customClass: {
                    container: '!z-[1000000]',
                    popup: 'rounded-[28px] p-6 max-w-sm sm:max-w-md',
                    title: 'text-xl font-black text-slate-800 pt-2',
                    htmlContainer: 'text-sm text-slate-600 my-2',
                    actions: 'flex flex-col gap-2.5 w-full mt-5',
                    confirmButton: 'w-full py-3 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-black text-sm uppercase tracking-wide shadow-lg shadow-indigo-500/25 transition-all cursor-pointer inline-flex items-center justify-center',
                    cancelButton: 'w-full py-2.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-[0.98] text-slate-700 font-bold text-sm transition-all cursor-pointer inline-flex items-center justify-center border border-slate-200',
                },
            }).then((result) => {
                if (result.isConfirmed) {
                    window.dispatchEvent(new CustomEvent('openCreditModal'));
                }
            });
            return;
        }

        setIsGeneratingCoverAi(true);
        window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Gerando capa de alta qualidade com IA...' } }));

        try {
            const response = await axios.post('/escritorio-virtual/musicas/generate-cover', {
                song_title: data.title || music?.titulo || 'Música sem título',
                custom_prompt: coverPrompt,
                include_profile_photo: includeCoverProfilePhoto,
                include_lyrics: true,
                lyrics: data.lyrics || '',
                custom_images: coverCustomImages
            });

            if (response.data.success && response.data.cover_url) {
                const generatedUrl = response.data.cover_url;
                
                setData('cover_image', generatedUrl);
                setPreviews(prev => ({ ...prev, cover: generatedUrl }));
                setIsCoverLoaded(false);

                setIsCoverAiModalOpen(false);

                Swal.fire({
                    icon: 'success',
                    title: 'Capa Gerada!',
                    text: 'A capa da sua música foi criada e aplicada com sucesso.',
                    confirmButtonColor: '#9333ea'
                });

                handleAutoSave({
                    ...dataRef.current,
                    cover_image: generatedUrl
                });
            } else {
                throw new Error(response.data.error || 'Falha ao gerar capa com IA.');
            }
        } catch (err) {
            console.error('Erro ao gerar capa com IA:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Geração',
                text: err.response?.data?.error || err.message || 'Ocorreu um erro ao gerar a capa com IA. Tente novamente.'
            });
        } finally {
            setIsGeneratingCoverAi(false);
            window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: '' } }));
        }
    };

    // Ativar / Desativar Microfone para Avaliação Vocal no Karaokê
    const toggleVocalEvaluation = async () => {
        if (isVocalEvalActive) {
            if (micStreamRef.current) {
                micStreamRef.current.getTracks().forEach(track => track.stop());
                micStreamRef.current = null;
            }
            if (micAudioContextRef.current && micAudioContextRef.current.state !== 'closed') {
                micAudioContextRef.current.close();
                micAudioContextRef.current = null;
            }
            micAnalyserRef.current = null;
            setIsVocalEvalActive(false);
            setVocalLiveFeedback(null);
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
            micStreamRef.current = stream;
            
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const audioCtx = new AudioCtx();
            micAudioContextRef.current = audioCtx;
            
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 2048;
            source.connect(analyser);
            micAnalyserRef.current = analyser;

            vocalSessionHitsRef.current = { hits: 0, offbeat: 0, totalDetected: 0, lastEvaluatedWordKey: '' };
            setIsVocalEvalActive(true);

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Microfone Conectado! 🎙️',
                text: 'Cante no ritmo para avaliar sua métrica e afinação.',
                showConfirmButton: false,
                timer: 3000
            });
        } catch (err) {
            console.error('Erro ao acessar microfone:', err);
            Swal.fire({
                icon: 'error',
                title: 'Microfone Indisponível',
                text: 'Não foi possível acessar seu microfone. Verifique as permissões no navegador.',
                confirmButtonColor: '#6366f1'
            });
        }
    };

    // Salvar Pontuação do Karaokê no Banco de Dados
    const handleSaveKaraokeScore = async () => {
        const currentMusicId = musicId || music?.id;
        if (!vocalScoreSummary || !currentMusicId) {
            Swal.fire({
                icon: 'warning',
                title: 'Aviso',
                text: 'Salve a música antes de gravar o score do Karaokê.'
            });
            return;
        }
        setVocalScoreSummary(prev => ({ ...prev, isSaving: true }));
        try {
            const res = await axios.post(`/escritorio-virtual/musicas/${currentMusicId}/karaoke-score`, {
                score: vocalScoreSummary.totalScore,
                rhythm_score: vocalScoreSummary.rhythmScore,
                pitch_score: vocalScoreSummary.pitchScore,
                details: {
                    totalWords: vocalScoreSummary.totalWords,
                    hits: vocalScoreSummary.hits,
                    audio_mode: karaokeAudioMode,
                    date: new Date().toISOString()
                }
            });
            if (res.data.success) {
                setVocalScoreSummary(prev => ({ ...prev, isSaving: false, saved: true }));
                Swal.fire({
                    icon: 'success',
                    title: 'Pontuação Gravada! 🏆',
                    text: `Sua pontuação de ${vocalScoreSummary.totalScore} pontos foi salva com sucesso no seu perfil!`,
                    confirmButtonColor: '#6366f1'
                });
            }
        } catch (err) {
            console.error('Erro ao salvar pontuação:', err);
            setVocalScoreSummary(prev => ({ ...prev, isSaving: false }));
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Salvar',
                text: err.response?.data?.message || 'Não foi possível salvar a pontuação.'
            });
        }
    };

    const stopAllAudioPlayback = useCallback(() => {
        // Cancela timeout de segurança do Web Audio se houver
        if (webAudioEndTimeoutRef.current) {
            clearTimeout(webAudioEndTimeoutRef.current);
            webAudioEndTimeoutRef.current = null;
        }

        // 1. Interrompe Web Audio em RAM imediatamente com desconexão garantida
        if (webAudioSourceRef.current) {
            const curSource = webAudioSourceRef.current;
            webAudioSourceRef.current = null;
            try { curSource.onended = null; } catch (_) {}
            try { curSource.stop(); } catch (_) {}
            try { curSource.disconnect(); } catch (_) {}
        }

        // 2. Interrompe HTML5 Audio (Karaokê instrumental / Fallbacks)
        [audioRef.current, preGuiaRef.current, playbackRef.current].forEach(p => {
            if (!p) return;
            if (p._stopAtEnd) {
                p.removeEventListener('timeupdate', p._stopAtEnd);
                p._stopAtEnd = null;
            }
            if (p._seekedPlay) {
                p.removeEventListener('seeked', p._seekedPlay);
                p._seekedPlay = null;
            }
            if (p._timeoutFallback) {
                clearTimeout(p._timeoutFallback);
                p._timeoutFallback = null;
            }
            if (!p.paused) p.pause();
        });

        // 3. Cancela loop de animação do playhead
        if (playbackAnimFrameRef.current) {
            cancelAnimationFrame(playbackAnimFrameRef.current);
            playbackAnimFrameRef.current = null;
        }

        setPlayingId(null);
        setIsAnyAudioPlaying(false);
    }, []);
    stopAllAudioPlaybackRef.current = stopAllAudioPlayback;

    const playViaWebAudio = useCallback(async (buffer, safeStart, safeEnd, id) => {
        if (!buffer) return;

        // Limpa timeout anterior de segurança
        if (webAudioEndTimeoutRef.current) {
            clearTimeout(webAudioEndTimeoutRef.current);
            webAudioEndTimeoutRef.current = null;
        }

        // Limpa reprodução anterior com desconexão garantida
        if (webAudioSourceRef.current) {
            const oldSource = webAudioSourceRef.current;
            webAudioSourceRef.current = null;
            try { oldSource.onended = null; } catch (_) {}
            try { oldSource.stop(); } catch (_) {}
            try { oldSource.disconnect(); } catch (_) {}
        }
        [audioRef.current, preGuiaRef.current, playbackRef.current].forEach(p => {
            if (p && !p.paused) p.pause();
        });
        if (playbackAnimFrameRef.current) {
            cancelAnimationFrame(playbackAnimFrameRef.current);
            playbackAnimFrameRef.current = null;
        }

        let ctx;
        try {
            ctx = getWebAudioCtx();
            if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
                await ctx.resume();
            }
        } catch (ctxErr) {
            console.error('[WebAudio] Erro ao obter/resumir AudioContext:', ctxErr);
            setPlayingId(null);
            setIsAnyAudioPlaying(false);
            return;
        }

        const bufDur = buffer.duration;
        const clampedOffset = Math.max(0, Math.min(Math.max(0, bufDur - 0.02), safeStart));
        const rawDur = safeEnd - safeStart;
        const clampedDuration = Math.max(0.02, Math.min(bufDur - clampedOffset, rawDur));
        const targetEndTime = clampedOffset + clampedDuration;

        let source;
        try {
            source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
        } catch (srcErr) {
            console.error('[WebAudio] Erro ao criar BufferSource:', srcErr);
            setPlayingId(null);
            setIsAnyAudioPlaying(false);
            return;
        }

        const playbackStartTime = ctx.currentTime;

        const handleStopWebAudio = () => {
            if (webAudioEndTimeoutRef.current) {
                clearTimeout(webAudioEndTimeoutRef.current);
                webAudioEndTimeoutRef.current = null;
            }
            if (webAudioSourceRef.current === source) {
                webAudioSourceRef.current = null;
            }
            try { source.onended = null; } catch (_) {}
            try { source.stop(); } catch (_) {}
            try { source.disconnect(); } catch (_) {}

            if (playbackAnimFrameRef.current) {
                cancelAnimationFrame(playbackAnimFrameRef.current);
                playbackAnimFrameRef.current = null;
            }
            setPlayingId(null);
            setIsAnyAudioPlaying(false);
            setCurrentPlaybackTime(targetEndTime);

            // Exibir pontuação final da sessão de canto se aplicável
            try {
                if (isVocalEvalActive && id === 'full-lyrics') {
                    const totalWordsCount = (transcriptionDataRef.current || []).reduce((acc, s) => acc + (s.words?.length || 1), 0);
                    const hits = vocalSessionHitsRef.current.hits;
                    const rScore = Math.min(100, Math.max(25, Math.round((hits / Math.max(1, totalWordsCount)) * 100)));
                    const pScore = Math.min(100, Math.max(30, Math.round(70 + (hits / Math.max(1, totalWordsCount)) * 30)));
                    const totScore = Math.round((rScore * 0.6) + (pScore * 0.4));
                    setVocalScoreSummary({
                        totalScore: totScore,
                        rhythmScore: rScore,
                        pitchScore: pScore,
                        hits,
                        totalWords: totalWordsCount,
                        isSaving: false,
                        saved: false
                    });
                    setIsVocalScoreModalOpen(true);
                }
            } catch (evalErr) {
                console.error('[WebAudio] Erro na avaliação vocal:', evalErr);
            }
        };

        source.onended = () => {
            handleStopWebAudio();
        };

        const trackLoop = () => {
            const elapsed = ctx.currentTime - playbackStartTime;
            const curTime = clampedOffset + elapsed;
            setCurrentPlaybackTime(curTime);

            // Avaliação Vocal em Tempo Real com Microfone
            if (isVocalEvalActive && micAnalyserRef.current && micAudioContextRef.current) {
                try {
                    const analyser = micAnalyserRef.current;
                    const buf = new Float32Array(analyser.fftSize);
                    analyser.getFloatTimeDomainData(buf);

                    let rms = 0;
                    for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
                    rms = Math.sqrt(rms / buf.length);

                    if (rms > 0.015) {
                        const pitch = autoCorrelate(buf, micAudioContextRef.current.sampleRate);
                        const note = noteFromPitch(pitch);

                        let activeWord = null;
                        let activeKey = '';
                        const currentTrans = transcriptionDataRef.current;
                        if (currentTrans) {
                            for (let s = 0; s < currentTrans.length; s++) {
                                const seg = currentTrans[s];
                                if (seg.words) {
                                    const wIdx = seg.words.findIndex(w => curTime >= (w.start - 0.2) && curTime <= (w.end + 0.2));
                                    if (wIdx !== -1) {
                                        activeWord = seg.words[wIdx];
                                        activeKey = `${s}-${wIdx}`;
                                        break;
                                    }
                                }
                            }
                        }

                        if (activeWord) {
                            if (vocalSessionHitsRef.current.lastEvaluatedWordKey !== activeKey) {
                                vocalSessionHitsRef.current.hits += 1;
                                vocalSessionHitsRef.current.lastEvaluatedWordKey = activeKey;
                            }
                            setVocalLiveFeedback({
                                text: 'Perfeito! 🎯',
                                color: 'text-emerald-400',
                                note: note || 'Afinado',
                                energy: Math.min(1, rms * 15)
                            });
                        } else {
                            setVocalLiveFeedback({
                                text: 'No compasso ⏱️',
                                color: 'text-amber-400',
                                note: note || '',
                                energy: Math.min(1, rms * 12)
                            });
                        }
                    } else {
                        setVocalLiveFeedback(null);
                    }
                } catch (_) {}
            }

            if (elapsed >= clampedDuration) {
                handleStopWebAudio();
                return;
            }
            playbackAnimFrameRef.current = requestAnimationFrame(trackLoop);
        };

        try {
            source.start(0, clampedOffset, clampedDuration);
            webAudioSourceRef.current = source;
            setPlayingId(id);
            setIsAnyAudioPlaying(true);
            setCurrentPlaybackTime(clampedOffset);
            playbackAnimFrameRef.current = requestAnimationFrame(trackLoop);

            // Timer de backup incondicional para garantir que os botões voltem a ser habilitados
            // mesmo se a aba perder o foco ou o navegador pausar animações e suprimir onended.
            const fallbackDelayMs = Math.max(100, Math.ceil(clampedDuration * 1000) + 60);
            webAudioEndTimeoutRef.current = setTimeout(() => {
                handleStopWebAudio();
            }, fallbackDelayMs);
        } catch (err) {
            console.error('[WebAudio] Erro ao iniciar source.start:', err);
            handleStopWebAudio();
        }
    }, [getWebAudioCtx, isVocalEvalActive]);

    const playViaHtml5 = (player, safeStart, safeEnd, id) => {
        if (!player) return;

        // Limpar listeners e timeouts anteriores
        if (player._stopAtEnd) {
            player.removeEventListener('timeupdate', player._stopAtEnd);
            player._stopAtEnd = null;
        }
        if (player._seekedPlay) {
            player.removeEventListener('seeked', player._seekedPlay);
            player._seekedPlay = null;
        }
        if (player._timeoutFallback) {
            clearTimeout(player._timeoutFallback);
            player._timeoutFallback = null;
        }
        if (playbackAnimFrameRef.current) {
            cancelAnimationFrame(playbackAnimFrameRef.current);
            playbackAnimFrameRef.current = null;
        }
        player.pause();

        const stopPlayback = () => {
            player.pause();
            setPlayingId(null);
            setIsAnyAudioPlaying(false);
            setCurrentPlaybackTime(player.currentTime || safeEnd);
            if (playbackAnimFrameRef.current) {
                cancelAnimationFrame(playbackAnimFrameRef.current);
                playbackAnimFrameRef.current = null;
            }
            if (player._stopAtEnd) {
                player.removeEventListener('timeupdate', player._stopAtEnd);
                player._stopAtEnd = null;
            }

            // Exibir pontuação final da sessão de canto
            if (isVocalEvalActive && id === 'full-lyrics') {
                const totalWordsCount = (transcriptionDataRef.current || []).reduce((acc, s) => acc + (s.words?.length || 1), 0);
                const hits = vocalSessionHitsRef.current.hits;
                const rScore = Math.min(100, Math.max(25, Math.round((hits / Math.max(1, totalWordsCount)) * 100)));
                const pScore = Math.min(100, Math.max(30, Math.round(70 + (hits / Math.max(1, totalWordsCount)) * 30)));
                const totScore = Math.round((rScore * 0.6) + (pScore * 0.4));
                setVocalScoreSummary({
                    totalScore: totScore,
                    rhythmScore: rScore,
                    pitchScore: pScore,
                    hits,
                    totalWords: totalWordsCount,
                    isSaving: false,
                    saved: false
                });
                setIsVocalScoreModalOpen(true);
            }
        };

        const stopAtEnd = () => {
            setCurrentPlaybackTime(player.currentTime);
            if (player.currentTime >= safeEnd) {
                stopPlayback();
            }
        };

        const startPlayback = () => {
            if (player._stopAtEnd) {
                player.removeEventListener('timeupdate', player._stopAtEnd);
            }
            player._stopAtEnd = stopAtEnd;
            player.addEventListener('timeupdate', stopAtEnd);
            if (id) {
                setPlayingId(id);
                player.onpause = () => {
                    setPlayingId(null);
                    setIsAnyAudioPlaying(false);
                    if (playbackAnimFrameRef.current) {
                        cancelAnimationFrame(playbackAnimFrameRef.current);
                        playbackAnimFrameRef.current = null;
                    }
                };
            }

            // Se o áudio estiver longe do início pretendido (ex: em 0:00 e safeStart > 0.05s),
            // força a posição antes de chamar play para nunca executar do início
            if (safeStart > 0.05 && Math.abs(player.currentTime - safeStart) > 0.15) {
                try {
                    player.currentTime = safeStart;
                } catch (_) {}
            }

            player.play().then(() => {
                setIsAnyAudioPlaying(true);
                setCurrentPlaybackTime(player.currentTime);
                if (playbackAnimFrameRef.current) {
                    cancelAnimationFrame(playbackAnimFrameRef.current);
                }
                const trackLoop = () => {
                    if (!player.paused) {
                        const curTime = player.currentTime;
                        setCurrentPlaybackTime(curTime);

                        if (curTime >= safeEnd) {
                            stopPlayback();
                            return;
                        }
                        playbackAnimFrameRef.current = requestAnimationFrame(trackLoop);
                    } else {
                        setIsAnyAudioPlaying(false);
                    }
                };
                playbackAnimFrameRef.current = requestAnimationFrame(trackLoop);
            }).catch(err => {
                console.error('[Seek] Erro ao iniciar play:', err);
                setPlayingId(null);
                setIsAnyAudioPlaying(false);
            });
        };

        const doSeekAndPlay = () => {
            const targetPos = safeStart;

            if (Math.abs(player.currentTime - targetPos) < 0.05) {
                startPlayback();
                return;
            }

            let hasStarted = false;
            const onSeeked = () => {
                if (hasStarted) return;
                hasStarted = true;
                if (player._seekedPlay) {
                    player.removeEventListener('seeked', player._seekedPlay);
                    player._seekedPlay = null;
                }
                if (player._timeoutFallback) {
                    clearTimeout(player._timeoutFallback);
                    player._timeoutFallback = null;
                }
                if (Math.abs(player.currentTime - targetPos) > 0.25) {
                    try { player.currentTime = targetPos; } catch (_) {}
                }
                setCurrentPlaybackTime(player.currentTime || targetPos);
                startPlayback();
            };

            player._seekedPlay = onSeeked;
            player.addEventListener('seeked', onSeeked, { once: true });

            try {
                player.pause();
                player.currentTime = targetPos;
                setCurrentPlaybackTime(targetPos);
            } catch (err) {
                console.warn('[Seek] Erro ao atribuir player.currentTime:', err);
            }

            player._timeoutFallback = setTimeout(() => {
                if (!hasStarted) {
                    hasStarted = true;
                    if (player._seekedPlay) {
                        player.removeEventListener('seeked', player._seekedPlay);
                        player._seekedPlay = null;
                    }
                    if (Math.abs(player.currentTime - targetPos) > 0.25) {
                        try { player.currentTime = targetPos; } catch (_) {}
                    }
                    setCurrentPlaybackTime(player.currentTime || targetPos);
                    startPlayback();
                }
            }, 800);
        };

        if (player.readyState >= 1) {
            doSeekAndPlay();
        } else {
            player.addEventListener('loadedmetadata', doSeekAndPlay, { once: true });
            player.load();
        }
    };

    const playAudioSegment = (start, end, id = null) => {
        // Comando explícito de PARADA: playAudioSegment(0, 0, null)
        if (id === null && !(Number(end) > Number(start))) {
            stopAllAudioPlayback();
            return;
        }

        // Sanitização estrita de start e end:
        let safeStart = Math.max(0, Number(start || 0));
        let safeEnd = Number(end);

        // Se for id de frase (individual ou contínua) e safeStart for <= 0.05 mas for frase > 0:
        if (id && id.includes('phrase-')) {
            const rawIdxStr = id.replace('phrase-cont-', '').replace('phrase-', '').replace('s-phrase-', '');
            const segIdx = parseInt(rawIdxStr, 10);
            if (!isNaN(segIdx) && segIdx > 0) {
                const prevSeg = transcriptionDataRef.current?.[segIdx - 1];
                if (prevSeg && Number(prevSeg.endTime) > 0 && safeStart <= 0.05) {
                    safeStart = Number((Number(prevSeg.endTime) + 0.01).toFixed(2));
                }
            }
        } else if (id && id.startsWith('word-')) {
            const parts = id.replace('word-', '').split('-');
            const segIdx = parseInt(parts[0], 10);
            const wordIdx = parseInt(parts[1], 10);
            if (!isNaN(segIdx) && !isNaN(wordIdx)) {
                const seg = transcriptionDataRef.current?.[segIdx];
                if (safeStart <= 0.05) {
                    if (wordIdx > 0 && seg?.words?.[wordIdx - 1]?.end > 0) {
                        safeStart = Number((Number(seg.words[wordIdx - 1].end) + 0.01).toFixed(2));
                    } else if (segIdx > 0) {
                        const prevSeg = transcriptionDataRef.current?.[segIdx - 1];
                        if (prevSeg && Number(prevSeg.endTime) > 0) {
                            safeStart = Number((Number(prevSeg.endTime) + 0.01).toFixed(2));
                        }
                    }
                }
            }
        }

        if (!isFinite(safeEnd) || isNaN(safeEnd) || safeEnd <= safeStart) {
            if (id && id.startsWith('phrase-cont-')) {
                const fullEnd = Number(
                    transcriptionDataRef.current?.[transcriptionDataRef.current.length - 1]?.endTime || 
                    audioBufferCacheRef.current?.duration ||
                    audioRef.current?.duration || 
                    9999
                );
                safeEnd = fullEnd > safeStart ? fullEnd : safeStart + 3;
            } else if (id && id.startsWith('phrase-')) {
                const segIdx = parseInt(id.replace('phrase-', ''), 10);
                const seg = transcriptionDataRef.current?.[segIdx];
                if (seg) {
                    const raw = Number(seg.endTime);
                    const wEnd = seg.words?.length ? Number(seg.words[seg.words.length - 1]?.end) : null;
                    safeEnd = (isFinite(raw) && raw > safeStart) ? raw : (wEnd && wEnd > safeStart ? wEnd : safeStart + 3);
                }
            } else if (id && id.startsWith('word-')) {
                const parts = id.replace('word-', '').split('-');
                const segIdx = parseInt(parts[0], 10);
                const wordIdx = parseInt(parts[1], 10);
                const word = transcriptionDataRef.current?.[segIdx]?.words?.[wordIdx];
                if (word && Number(word.end) > safeStart) {
                    safeEnd = Number(word.end);
                }
            }
        }
        if (!isFinite(safeEnd) || isNaN(safeEnd) || safeEnd <= safeStart) {
            safeEnd = safeStart + 3;
        }

        // Se clicar no que já está tocando, pausa incondicionalmente e reseta estado
        const isCurrentMatch = (playingId === id) || 
            (id && playingId && (
                (id.startsWith('phrase-') && playingId.startsWith('s-phrase-') && id.replace('phrase-', '') === playingId.replace('s-phrase-', '')) ||
                (id.startsWith('s-phrase-') && playingId.startsWith('phrase-') && id.replace('s-phrase-', '') === playingId.replace('phrase-', ''))
            ));

        if (isCurrentMatch && id !== null) {
            stopAllAudioPlayback();
            return;
        }

        // Se for modo Karaokê com Playback Instrumental selecionado
        const isPlaybackTarget = (id === 'full-lyrics' && karaokeAudioMode === 'playback');
        if (isPlaybackTarget) {
            const player = (data.playback_file || previews.playback || playbackRef.current?.src) 
                ? playbackRef.current 
                : null;
            
            if (!player) {
                Swal.fire({
                    icon: 'info',
                    title: 'Playback Não Disponível',
                    text: 'Nenhum arquivo de playback instrumental cadastrado para esta música. Faça o upload do playback na etapa de Arquivos para cantar sem voz.',
                    confirmButtonColor: '#6366f1'
                });
                return;
            }
            playViaHtml5(player, safeStart, safeEnd, id);
            return;
        }

        // ─────────────────────────────────────────────────────────────────────
        // Áudio 100% em Memória (RAM) via Web Audio API:
        // Execução sub-milissegundo com PCM sem tocar o arquivo em disco/rede,
        // garantindo que NUNCA execute do início (0:00) ao ajustar palavras.
        // ─────────────────────────────────────────────────────────────────────
        if (audioBufferCacheRef.current) {
            playViaWebAudio(audioBufferCacheRef.current, safeStart, safeEnd, id);
        } else {
            getDecodedAudioBuffer().then(buffer => {
                if (buffer) {
                    playViaWebAudio(buffer, safeStart, safeEnd, id);
                } else {
                    stopAllAudioPlayback();
                }
            }).catch(err => {
                console.error('[WebAudio] Erro ao carregar áudio em memória RAM:', err);
                stopAllAudioPlayback();
            });
        }
    };

    const playAudioFromPosition = (start, id = null) => {
        const fullEnd = Number(
            transcriptionData?.[transcriptionData.length - 1]?.endTime || 
            audioRef.current?.duration || 
            preGuiaRef.current?.duration || 
            data.audio_duration || 
            9999
        );
        return playAudioSegment(start, fullEnd, id);
    };

    const debouncePlaySnippetTimer = useRef(null);

    const playSnippetDebounced = useCallback((start, end, id, delay = 80) => {
        if (debouncePlaySnippetTimer.current) {
            clearTimeout(debouncePlaySnippetTimer.current);
        }
        debouncePlaySnippetTimer.current = setTimeout(() => {
            playAudioSegment(start, end, id);
        }, delay);
    }, [data.audio_file, previews.audio]);

    const playSegmentSnippetOnRelease = useCallback((segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) {
            return;
        }
        const seg = transcriptionDataRef.current?.[segmentIndex];
        if (seg && seg.endTime > seg.startTime) {
            playAudioSegment(seg.startTime, seg.endTime, `phrase-${segmentIndex}`);
        }
    }, [data.audio_file, previews.audio, playingId]);

    const playWordSnippetOnRelease = useCallback((segmentIndex, wordIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) {
            return;
        }
        const seg = transcriptionDataRef.current?.[segmentIndex];
        const word = seg?.words?.[wordIndex];
        if (word && word.end > word.start) {
            playAudioSegment(word.start, word.end, `word-${segmentIndex}-${wordIndex}`);
        }
    }, [data.audio_file, previews.audio, playingId]);

    // Sincronização global do player com highlight e cronômetro em tempo real
    useEffect(() => {
        let globalLoopId = null;

        const startLoop = (targetAudio) => {
            if (globalLoopId) cancelAnimationFrame(globalLoopId);
            const loop = () => {
                if (targetAudio && !targetAudio.paused) {
                    setCurrentPlaybackTime(targetAudio.currentTime);
                    setIsAnyAudioPlaying(true);
                    globalLoopId = requestAnimationFrame(loop);
                }
            };
            globalLoopId = requestAnimationFrame(loop);
        };

        const stopLoop = () => {
            if (globalLoopId) {
                cancelAnimationFrame(globalLoopId);
                globalLoopId = null;
            }
        };

        const handleTime = (e) => {
            const a = e.target;
            if (!a.paused) {
                setCurrentPlaybackTime(a.currentTime);
                setIsAnyAudioPlaying(true);
            }
        };
        const handlePlay = (e) => {
            setCurrentPlaybackTime(e.target.currentTime);
            setIsAnyAudioPlaying(true);
            startLoop(e.target);
        };
        const handlePause = () => {
            stopLoop();
            const a1 = audioRef.current?.paused ?? true;
            const a2 = preGuiaRef.current?.paused ?? true;
            const a3 = playbackRef.current?.paused ?? true;
            if (a1 && a2 && a3 && !webAudioSourceRef.current) {
                setIsAnyAudioPlaying(false);
            }
        };

        const audios = [audioRef.current, preGuiaRef.current, playbackRef.current].filter(Boolean);
        audios.forEach(a => {
            a.addEventListener('timeupdate', handleTime);
            a.addEventListener('play', handlePlay);
            a.addEventListener('pause', handlePause);
            a.addEventListener('ended', handlePause);
        });

        return () => {
            stopLoop();
            audios.forEach(a => {
                a.removeEventListener('timeupdate', handleTime);
                a.removeEventListener('play', handlePlay);
                a.removeEventListener('pause', handlePause);
                a.removeEventListener('ended', handlePause);
            });
            if (playbackAnimFrameRef.current) {
                cancelAnimationFrame(playbackAnimFrameRef.current);
                playbackAnimFrameRef.current = null;
            }
        };
    }, [data.audio_file, data.pre_guia_file, previews.audio, previews.pre_guia]);


    // Os formatos de transcrição (Palavra, Frase e Letra Completa)
    // funcionam de maneira 100% independente, conforme requisitos da plataforma.

    const handleUpdateWord = (segmentIndex, wordIndex, newText) => {
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const newWords = (segment.words || []).map((word, wIdx) => {
                    if (wIdx !== wordIndex) return word;
                    return { 
                        ...word, 
                        text: newText,
                        confidence: 1.0,
                        userAdjusted: true
                    };
                });
                return { 
                    ...segment, 
                    words: newWords,
                    confidence: 1.0,
                    userAdjusted: true,
                    text: getSegmentLyricsText({ ...segment, words: newWords })
                };
            });
            return updated;
        });
    };

    // ─────────────────────────────────────────────────────────────────────────
    // Funções de Congelamento de Células de Palavras (Freeze / Floco de Neve ❄️)
    // ─────────────────────────────────────────────────────────────────────────
    const handleToggleWordLock = (segmentIndex, wordIndex) => {
        setTranscriptionData(prev => {
            if (!prev) return prev;
            return prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = (segment.words || []).map((w, wIdx) => {
                    if (wIdx !== wordIndex) return w;
                    return { 
                        ...w, 
                        locked: !w.locked,
                        confidence: 1.0,
                        userAdjusted: true
                    };
                });
                return { ...segment, words, confidence: 1.0, userAdjusted: true };
            });
        });
    };

    const handleFreezeAllWords = (segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        setTranscriptionData(prev => {
            if (!prev) return prev;
            return prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = (segment.words || []).map(w => ({ 
                    ...w, 
                    locked: true,
                    confidence: 1.0,
                    userAdjusted: true
                }));
                return { ...segment, words, confidence: 1.0, userAdjusted: true };
            });
        });
    };

    const handleUnfreezeAllWords = (segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        setTranscriptionData(prev => {
            if (!prev) return prev;
            return prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = (segment.words || []).map(w => ({ ...w, locked: false }));
                return { ...segment, words };
            });
        });
    };

    const handleAddWord = (segmentIndex, insertAfterWordIndex = null) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                
                // 1. Todas as palavras existentes são congeladas para proteger seus tempos 100%
                const existingWords = (segment.words || []).map(w => ({
                    ...w,
                    locked: true,
                    start: Number(Number(w.start).toFixed(2)),
                    end: Number(Number(w.end).toFixed(2))
                }));

                const Tmin = Number(segment.startTime || 0);
                const currentTmax = Number(segment.endTime || (Tmin + 5));
                const newWordDuration = 2.00; // Adiciona +2s ao final do card para comportar a nova palavra com folga
                const newTmax = Number((currentTmax + newWordDuration).toFixed(2));

                const newWord = { 
                    text: 'Nova', 
                    start: Tmin, 
                    end: Number((Tmin + newWordDuration).toFixed(2)), 
                    confidence: 1.0, 
                    locked: false // A nova palavra nasce descongelada para ajustes
                };

                let newWordsList = [];

                if (existingWords.length === 0) {
                    newWord.start = Tmin;
                    newWord.end = newTmax;
                    newWordsList = [newWord];
                } else if (insertAfterWordIndex === -1) {
                    // Inserção no início: nova palavra no início (2s), e palavras existentes deslocadas para a direita mantendo durações exatas
                    newWord.start = Tmin;
                    newWord.end = Number((Tmin + newWordDuration).toFixed(2));
                    
                    let cursor = newWord.end;
                    const shiftedExisting = existingWords.map(w => {
                        const dur = Math.max(0.05, Number((w.end - w.start).toFixed(2)));
                        const wStart = Number(cursor.toFixed(2));
                        const wEnd = Number((wStart + dur).toFixed(2));
                        cursor = wEnd;
                        return { ...w, start: wStart, end: wEnd };
                    });

                    newWordsList = [newWord, ...shiftedExisting];
                } else if (typeof insertAfterWordIndex === 'number' && insertAfterWordIndex >= 0 && insertAfterWordIndex < existingWords.length) {
                    // Inserção no meio: palavras anteriores (0 até insertAfterWordIndex) permanecem 100% INTACTAS
                    const beforeWords = existingWords.slice(0, insertAfterWordIndex + 1);
                    const afterWords = existingWords.slice(insertAfterWordIndex + 1);

                    const insertPoint = beforeWords[beforeWords.length - 1].end;
                    newWord.start = Number(insertPoint.toFixed(2));
                    newWord.end = Number((newWord.start + newWordDuration).toFixed(2));

                    let cursor = newWord.end;
                    const shiftedAfter = afterWords.map(w => {
                        const dur = Math.max(0.05, Number((w.end - w.start).toFixed(2)));
                        const wStart = Number(cursor.toFixed(2));
                        const wEnd = Number((wStart + dur).toFixed(2));
                        cursor = wEnd;
                        return { ...w, start: wStart, end: wEnd };
                    });

                    newWordsList = [...beforeWords, newWord, ...shiftedAfter];
                } else {
                    // Inserção no final: palavras existentes permanecem 100% INTACTAS
                    const lastWordEnd = existingWords[existingWords.length - 1].end;
                    newWord.start = Number(lastWordEnd.toFixed(2));
                    newWord.end = Number((newWord.start + newWordDuration).toFixed(2));
                    newWordsList = [...existingWords, newWord];
                }

                // Ajusta o endTime final para cobrir a última palavra
                const calculatedEnd = newWordsList[newWordsList.length - 1].end;

                return { 
                    ...segment, 
                    endTime: Number(calculatedEnd.toFixed(2)),
                    words: newWordsList,
                    text: getSegmentLyricsText({ ...segment, words: newWordsList })
                };
            });

            return updated;
        });
    };

    const handleDeleteWord = (segmentIndex, wordIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        if (playingId === `word-${segmentIndex}-${wordIndex}`) {
            playAudioSegment(0, 0, null);
        }
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const remainingWords = (segment.words || []).filter((_, wIdx) => wIdx !== wordIndex);

                // Ao remover uma palavra, as palavras restantes mantêm suas posições e durações exatas
                // sem tentar se auto-ajustar ou redistribuir o tempo
                return { 
                    ...segment, 
                    words: remainingWords,
                    confidence: 1.0,
                    userAdjusted: true,
                    text: getSegmentLyricsText({ ...segment, words: remainingWords })
                };
            });
            return updated;
        });
    };

    const handleAdjustSegmentTiming = (segmentIndex, deltaStart = 0, deltaEnd = 0) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) {
            return;
        }
        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;

            // Exceto a primeira frase, o início não pode ser menor que o final da frase anterior + 0.01s
            const minAllowedStart = segmentIndex > 0 && prev[segmentIndex - 1]
                ? Number((prev[segmentIndex - 1].endTime + 0.01).toFixed(2))
                : 0.00;

            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                let newStart = Number(Math.max(minAllowedStart, segment.startTime + deltaStart).toFixed(2));
                let newEnd = Number(Math.max(newStart + 0.05, segment.endTime + deltaEnd).toFixed(2));

                // Preserva as palavras e seus tempos individuais intactos sem redistribuir
                let words = segment.words || [];
                if (words.length > 0) {
                    words = words.map((w, wIdx) => {
                        let wStart = w.start;
                        let wEnd = w.end;
                        // Se o início da frase avançou além do início da primeira palavra
                        if (wIdx === 0 && wStart < newStart) {
                            wStart = newStart;
                            if (wEnd <= wStart) wEnd = Number((wStart + 0.05).toFixed(2));
                        }
                        // Se o fim da frase encurtou aquém do fim da última palavra
                        if (wIdx === words.length - 1 && wEnd > newEnd) {
                            wEnd = newEnd;
                            if (wStart >= wEnd) wStart = Number(Math.max(newStart, wEnd - 0.05).toFixed(2));
                        }
                        return { ...w, start: wStart, end: wEnd };
                    });
                }

                return {
                    ...segment,
                    startTime: newStart,
                    endTime: newEnd,
                    words: words
                };
            });
            return updated;
        });
    };

    const handleApplyPrecisionTiming = (segmentIndex, newStart, newEnd) => {
        stopAllAudioPlayback();
        const safeStart = Number(Number(newStart).toFixed(2));
        const safeEnd = Number(Number(newEnd).toFixed(2));

        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;

            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;

                const oldStart = Number(segment.startTime || 0);
                const oldEnd = Number(segment.endTime || (oldStart + 1));

                let words = segment.words || [];
                if (words.length > 0) {
                    // Se a frase como um todo foi transladada no tempo
                    const timeShift = safeStart - oldStart;
                    const isOverallShift = Math.abs(timeShift) > 0.4 && 
                        (words[0]?.start < safeStart - 0.5 || words[0]?.start > safeEnd);

                    if (isOverallShift) {
                        words = words.map(w => ({
                            ...w,
                            start: Number((w.start + timeShift).toFixed(2)),
                            end: Number((w.end + timeShift).toFixed(2))
                        }));
                    }

                    // Ajusta e ancora palavras de borda
                    words = words.map((w, wIdx) => {
                        let wStart = Number(w.start);
                        let wEnd = Number(w.end);
                        if (wIdx === 0) {
                            if (wStart < safeStart || Math.abs(wStart - oldStart) < 0.05) {
                                wStart = safeStart;
                            }
                            if (wEnd <= wStart) wEnd = Number((wStart + 0.05).toFixed(2));
                        }
                        if (wIdx === words.length - 1) {
                            if (wEnd > safeEnd || Math.abs(wEnd - oldEnd) < 0.05) {
                                wEnd = safeEnd;
                            }
                            if (wStart >= wEnd) wStart = Number(Math.max(safeStart, wEnd - 0.05).toFixed(2));
                        }
                        return { ...w, start: wStart, end: wEnd };
                    });
                }

                return {
                    ...segment,
                    startTime: safeStart,
                    endTime: safeEnd,
                    words: words
                };
            });

            return updated;
        });

        setPrecisionTimingSegmentIndex(null);

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Posicionamento Atribuído!',
            text: `Início: ${safeStart.toFixed(2)}s | Fim: ${safeEnd.toFixed(2)}s`,
            showConfirmButton: false,
            timer: 2200,
            timerProgressBar: true
        });
    };

    const handleCopySegmentTiming = (segmentIndex) => {
        const segment = transcriptionData?.[segmentIndex];
        if (!segment || !segment.words || segment.words.length === 0) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'warning',
                title: 'Esta célula não possui palavras para copiar.',
                showConfirmButton: false,
                timer: 2000
            });
            return;
        }

        const rawText = getSegmentLyricsText(segment);
        const normalizedText = normalizeLyricsText(rawText);
        const segStart = Number(segment.startTime);
        const segEnd = Number(segment.endTime);
        const totalDuration = Number(Math.max(0.1, segEnd - segStart).toFixed(2));

        const wordsData = segment.words.map((w, idx) => {
            const prevEnd = idx === 0 ? segStart : Number(segment.words[idx - 1].end);
            const wStart = Number(w.start);
            const wEnd = Number(w.end);
            return {
                text: w.text || w.word || '',
                duration: Number(Math.max(0.05, wEnd - wStart).toFixed(2)),
                gapFromPrev: Number(Math.max(0, wStart - prevEnd).toFixed(2)),
                offsetFromStart: Number(Math.max(0, wStart - segStart).toFixed(2)),
                endOffsetFromStart: Number(Math.max(0.05, wEnd - segStart).toFixed(2)),
            };
        });

        const structure = {
            sourceIndex: segmentIndex,
            rawText,
            normalizedText,
            totalDuration,
            words: wordsData
        };

        setCopiedSegmentTiming(structure);
        try {
            sessionStorage.setItem('composer_copied_segment_timing', JSON.stringify(structure));
        } catch (e) {
            // Silencioso
        }

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: `Estrutura da célula #${segmentIndex + 1} copiada!`,
            text: `${wordsData.length} palavras • ${totalDuration}s`,
            showConfirmButton: false,
            timer: 2200,
            timerProgressBar: true
        });
    };

    const handlePasteSegmentTiming = (targetIndex) => {
        if (!copiedSegmentTiming) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'info',
                title: 'Nenhuma estrutura copiada.',
                text: 'Clique no botão Copiar de uma célula primeiro.',
                showConfirmButton: false,
                timer: 2500
            });
            return;
        }

        const targetSegment = transcriptionData?.[targetIndex];
        if (!targetSegment) return;

        const targetRawText = getSegmentLyricsText(targetSegment);

        // 1. Verificação de Similaridade de 90%
        const similarity = calculateLyricsSimilarity(copiedSegmentTiming.rawText, targetRawText);

        if (similarity < 0.90) {
            Swal.fire({
                title: 'Incompatibilidade entre as Informações',
                html: `
                    <div class="text-left space-y-3 font-sans">
                        <p class="text-sm text-slate-600">
                            Não há compatibilidade entre as informações. A similaridade das palavras é de apenas <b class="text-rose-600">${Math.round(similarity * 100)}%</b> (o mínimo exigido é de <b>90%</b>).
                        </p>
                        <div class="text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2 font-mono">
                            <div>
                                <span class="font-bold text-slate-800">Frase Copiada (#${copiedSegmentTiming.sourceIndex + 1}):</span>
                                <div class="text-slate-600 mt-0.5 font-sans italic">"${copiedSegmentTiming.rawText}"</div>
                            </div>
                            <div class="pt-1.5 border-t border-slate-200">
                                <span class="font-bold text-slate-800">Frase de Destino (#${targetIndex + 1}):</span>
                                <div class="text-slate-600 mt-0.5 font-sans italic">"${targetRawText}"</div>
                            </div>
                        </div>
                        <p class="text-[11px] text-slate-500">
                            A colagem de durações e ritmo de palavras só pode ser realizada entre trechos idênticos ou com no mínimo 90% de equivalência textual.
                        </p>
                    </div>
                `,
                icon: 'warning',
                confirmButtonText: 'Entendido',
                customClass: {
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all cursor-pointer',
                    popup: 'rounded-2xl p-6 max-w-md'
                },
                buttonsStyling: false
            });
            return;
        }

        // 2. Aplicação das durações no novo ponto da música
        stopAllAudioPlayback();

        setTranscriptionData(prev => {
            if (!prev || !prev[targetIndex]) return prev;

            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== targetIndex) return segment;

                // Guarda backup do estado anterior para permitir desfazer a colagem
                const backupBeforePaste = {
                    startTime: segment.startTime,
                    endTime: segment.endTime,
                    words: JSON.parse(JSON.stringify(segment.words || [])),
                    confidence: segment.confidence,
                    userAdjusted: segment.userAdjusted
                };

                const targetStart = Number(segment.startTime);
                const nextSegment = prev[sIdx + 1];
                const maxAllowedEnd = nextSegment
                    ? Number((nextSegment.startTime - 0.01).toFixed(2))
                    : (data?.audio_duration ? Number(data.audio_duration) : 9999);

                const targetWords = segment.words || [];
                const copiedWords = copiedSegmentTiming.words || [];

                // Aplica a duração de cada palavra e os intervalos relativos a partir do targetStart
                let currentTime = Number((targetStart + (copiedWords[0]?.offsetFromStart || 0)).toFixed(2));
                let newWords = [];

                for (let i = 0; i < targetWords.length; i++) {
                    const tw = targetWords[i];
                    const copiedW = copiedWords[i];
                    const dur = copiedW 
                        ? copiedW.duration 
                        : Number(Math.max(0.05, (tw.end - tw.start) || 0.30).toFixed(2));
                    
                    const gap = (i > 0 && copiedW) ? copiedW.gapFromPrev : 0.02;

                    const wStart = Number((currentTime + gap).toFixed(2));
                    const wEnd = Number((wStart + dur).toFixed(2));
                    currentTime = wEnd;

                    newWords.push({
                        ...tw,
                        start: wStart,
                        end: wEnd,
                        confidence: 1.0,
                        userAdjusted: true
                    });
                }

                let newSegmentEnd = newWords.length > 0 
                    ? Number(newWords[newWords.length - 1].end.toFixed(2))
                    : segment.endTime;

                // Se o tempo total estourar o início da próxima frase, escala proporcionalmente
                if (maxAllowedEnd && newSegmentEnd > maxAllowedEnd && (maxAllowedEnd - targetStart) > 0.5) {
                    const availableDuration = maxAllowedEnd - targetStart;
                    const totalSpan = newSegmentEnd - targetStart;
                    const scale = availableDuration / totalSpan;

                    let cur = targetStart;
                    for (let i = 0; i < newWords.length; i++) {
                        const origDur = newWords[i].end - newWords[i].start;
                        const origGap = i === 0 ? 0 : Math.max(0, newWords[i].start - newWords[i - 1].end);
                        const scaledDur = Math.max(0.05, Number((origDur * scale).toFixed(2)));
                        const scaledGap = i === 0 ? 0 : Math.max(0, Number((origGap * scale).toFixed(2)));
                        
                        const s = Number((cur + scaledGap).toFixed(2));
                        const e = Number((s + scaledDur).toFixed(2));
                        newWords[i].start = s;
                        newWords[i].end = e;
                        cur = e;
                    }
                    newSegmentEnd = Math.min(maxAllowedEnd, newWords[newWords.length - 1].end);
                }

                return {
                    ...segment,
                    startTime: targetStart,
                    endTime: Number(Math.max(targetStart + 0.1, newSegmentEnd).toFixed(2)),
                    words: newWords,
                    confidence: 1.0,
                    userAdjusted: true,
                    backupBeforePaste: backupBeforePaste
                };
            });

            return updated;
        });

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Estrutura aplicada com sucesso!',
            text: `Similaridade: ${Math.round(similarity * 100)}% • Célula #${targetIndex + 1}`,
            showConfirmButton: false,
            timer: 2500,
            timerProgressBar: true
        });
    };

    const handleUndoPasteSegmentTiming = (targetIndex) => {
        stopAllAudioPlayback();

        setTranscriptionData(prev => {
            if (!prev || !prev[targetIndex]) return prev;

            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== targetIndex || !segment.backupBeforePaste) return segment;

                const backup = segment.backupBeforePaste;

                const restored = {
                    ...segment,
                    startTime: backup.startTime,
                    endTime: backup.endTime,
                    words: backup.words,
                    confidence: backup.confidence,
                    userAdjusted: backup.userAdjusted
                };
                delete restored.backupBeforePaste;
                return restored;
            });

            return updated;
        });

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'info',
            title: 'Colagem desfeita!',
            text: `A célula #${targetIndex + 1} foi restaurada aos tempos e durações anteriores.`,
            showConfirmButton: false,
            timer: 2500,
            timerProgressBar: true
        });
    };

    const handleAddSegment = (insertAfterIdx = -1) => {
        setTranscriptionData(prev => {
            const currentList = prev || [];
            let newStartTime = 0;
            let newEndTime = 3;

            if (insertAfterIdx >= 0 && insertAfterIdx < currentList.length) {
                const prevSeg = currentList[insertAfterIdx];
                newStartTime = Number((prevSeg.endTime + 0.01).toFixed(2));

                if (insertAfterIdx < currentList.length - 1) {
                    const nextSeg = currentList[insertAfterIdx + 1];
                    if (nextSeg.startTime > newStartTime + 0.1) {
                        newEndTime = Number(Math.min(nextSeg.startTime - 0.01, newStartTime + 2.0).toFixed(2));
                    } else {
                        newEndTime = Number((newStartTime + 1.0).toFixed(2));
                    }
                } else {
                    newEndTime = Number((newStartTime + 2.5).toFixed(2));
                }
            } else if (currentList.length > 0) {
                const last = currentList[currentList.length - 1];
                newStartTime = Number((last.endTime + 0.01).toFixed(2));
                newEndTime = Number((newStartTime + 2.5).toFixed(2));
            }

            const midTime = Number((newStartTime + (newEndTime - newStartTime) / 2).toFixed(2));
            const newWords = [
                { text: 'Nova', start: newStartTime, end: midTime, confidence: 1.0 },
                { text: 'frase', start: Number((midTime + 0.01).toFixed(2)), end: newEndTime, confidence: 1.0 }
            ];

            const newSegment = {
                text: 'Nova frase',
                startTime: newStartTime,
                endTime: newEndTime,
                confidence: 1.0,
                words: newWords
            };

            let updated;
            if (insertAfterIdx >= 0 && insertAfterIdx < currentList.length) {
                updated = [...currentList];
                updated.splice(insertAfterIdx + 1, 0, newSegment);
            } else {
                updated = [...currentList, newSegment];
            }

            return updated;
        });
    };

    const handleDeleteSegment = (segmentIndex) => {
        setMaximizedTimingSegment(prev => prev === segmentIndex ? null : prev);
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.filter((_, idx) => idx !== segmentIndex);
            return updated;
        });
    };

    const confirmDeleteSegment = (segmentIndex) => {
        Swal.fire({
            title: 'Excluir frase?',
            text: 'Deseja realmente remover esta frase da transcrição?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            customClass: {
                popup: 'rounded-[32px]',
                confirmButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider shadow-lg shadow-rose-100',
                cancelButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider'
            }
        }).then((result) => {
            if (result.isConfirmed) {
                handleDeleteSegment(segmentIndex);
            }
        });
    };

    const handleAdjustWordTiming = (segmentIndex, wordIndex, targetStart, targetEnd) => {
        let targetWordStart = 0;
        let targetWordEnd = 0;
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = [...(segment.words || [])];
                if (!words[wordIndex]) return segment;

                // Se a palavra estiver congelada, não permite alterar sua duração!
                if (words[wordIndex].locked) return segment;

                const Tmin = Number(segment.startTime || 0);
                const Tmax = Number(segment.endTime || (Tmin + 5));

                let start = Number(Math.max(Tmin, Math.min(targetStart, Tmax - 0.1)).toFixed(2));
                let end = Number(Math.max(start + 0.1, Math.min(targetEnd, Tmax)).toFixed(2));

                if (wordIndex > 0 && words[wordIndex - 1]) {
                    start = Number(Math.max(words[wordIndex - 1].end, start).toFixed(2));
                    if (end <= start) end = Number(Math.min(Tmax, start + 0.2).toFixed(2));
                }

                words[wordIndex] = {
                    ...words[wordIndex],
                    start,
                    end,
                    confidence: 1.0,
                    userAdjusted: true
                };

                // Efeito cascata para as palavras seguintes dentro do limite Tmax da frase
                let currentEnd = end;
                for (let k = wordIndex + 1; k < words.length; k++) {
                    const dur = Math.max(0.1, words[k].end - words[k].start);
                    if (words[k].start < currentEnd) {
                        words[k].start = Number(Math.min(Tmax - 0.1, currentEnd).toFixed(2));
                        words[k].end = Number(Math.min(Tmax, words[k].start + dur).toFixed(2));
                        words[k].confidence = 1.0;
                        words[k].userAdjusted = true;
                    }
                    currentEnd = words[k].end;
                }

                targetWordStart = start;
                targetWordEnd = end;

                return { ...segment, words, confidence: 1.0, userAdjusted: true };
            });
            return updated;
        });

        if (targetWordEnd > targetWordStart) {
            playSnippetDebounced(targetWordStart, targetWordEnd, `word-${segmentIndex}-${wordIndex}`);
        }
    };

    const handleDistributeWordsEvenly = async (segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        let updatedState = null;
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = [...(segment.words || [])];
                if (words.length === 0) return segment;

                // Se todas as palavras estiverem congeladas, não altera nada!
                if (words.every(w => w.locked)) return segment;

                const Tmin = Number(segment.startTime || 0);
                const Tmax = Number(segment.endTime || (Tmin + 5));

                const distributedWords = redistributeWordsToFitSegment(words, Tmin, Tmax);

                return { ...segment, words: distributedWords };
            });
            updatedState = updated;
            return updated;
        });

        // Gravação assíncrona imediata para persistir a distribuição (SEM auto-play indevido)
        if (updatedState) {
            await handleAutoSave({
                ...dataRef.current,
                _transcriptionData: updatedState
            });
            lastSavedData.current = serializeDataState({
                ...dataRef.current,
                _transcriptionData: updatedState
            });
        }

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Palavras distribuídas uniformemente!',
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true
        });
    };

    const handleDistributeAllWordsUniformly = () => {
        Swal.fire({
            title: 'Auto-Distribuir Todas as Palavras?',
            text: 'Deseja redistribuir o tempo das palavras descongeladas dentro dos limites de cada frase? Células congeladas (com floco de neve) serão 100% preservadas.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#6366f1',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, distribuir palavras',
            cancelButtonText: 'Cancelar',
            customClass: {
                popup: 'rounded-[32px]',
                confirmButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-100',
                cancelButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider'
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                let updatedState = null;
                setTranscriptionData(prev => {
                    if (!prev) return prev;
                    const updated = prev.map(segment => {
                        const words = [...(segment.words || [])];
                        if (words.length === 0) return segment;
                        if (words.every(w => w.locked)) return segment;

                        const Tmin = Number(segment.startTime || 0);
                        const Tmax = Number(segment.endTime || (Tmin + 5));

                        const distributedWords = redistributeWordsToFitSegment(words, Tmin, Tmax);

                        return { ...segment, words: distributedWords };
                    });
                    updatedState = updated;
                    return updated;
                });

                if (updatedState) {
                    await handleAutoSave({
                        ...dataRef.current,
                        _transcriptionData: updatedState
                    });
                    lastSavedData.current = serializeDataState({
                        ...dataRef.current,
                        _transcriptionData: updatedState
                    });
                }

                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Palavras redistribuídas (células congeladas preservadas)!',
                    showConfirmButton: false,
                    timer: 2500,
                    timerProgressBar: true
                });
            }
        });
    };

    // ─────────────────────────────────────────────────────────────────────────
    // Distribuir por Transcrição (Aplica durações reais das palavras do JSON)
    // ─────────────────────────────────────────────────────────────────────────
    const rawTranscriptionRef = useRef(
        (parsedMetadata?.transcription && Array.isArray(parsedMetadata.transcription) && parsedMetadata.transcription.length > 0)
            ? JSON.parse(JSON.stringify(parsedMetadata.transcription))
            : null
    );

    const applyWordDurationsFromTranscript = (segment, originalSegment) => {
        const words = [...(segment.words || [])];
        if (words.length === 0) return segment;

        // Se todas as palavras estiverem congeladas, preserva 100%
        if (words.every(w => w.locked)) return segment;

        const origWords = originalSegment?.words || [];
        const Tmin = Number(segment.startTime || 0);
        const Tmax = Number(segment.endTime || (Tmin + 5));
        const phraseDur = Math.max(0.1, Number((Tmax - Tmin).toFixed(2)));

        const lockedWords = words.filter(w => w.locked);
        const unlockedWords = words.filter(w => !w.locked);

        const lockedTotalDur = lockedWords.reduce((acc, w) => acc + Math.max(0.05, Number(((w.end || 0) - (w.start || 0)).toFixed(2))), 0);
        const availableDurForUnlocked = Math.max(unlockedWords.length * 0.05, phraseDur - lockedTotalDur);

        // Extrair durações de cada palavra do JSON original (preservando duração exata de palavras congeladas)
        const rawDurations = words.map((w, idx) => {
            if (w.locked) {
                return Math.max(0.05, Number(((w.end || 0) - (w.start || 0)).toFixed(2)));
            }
            const orig = origWords[idx] || origWords.find(ow => ow.text?.toLowerCase().trim() === w.text?.toLowerCase().trim());
            if (orig && typeof orig.start === 'number' && typeof orig.end === 'number' && orig.end > orig.start) {
                return Math.max(0.08, orig.end - orig.start);
            }
            if (typeof w.start === 'number' && typeof w.end === 'number' && w.end > w.start) {
                return Math.max(0.08, w.end - w.start);
            }
            return Math.max(0.08, phraseDur / words.length);
        });

        const rawUnlockedDur = words.reduce((acc, w, idx) => {
            return w.locked ? acc : acc + rawDurations[idx];
        }, 0);

        const scaleUnlocked = (rawUnlockedDur > 0 && unlockedWords.length > 0)
            ? (availableDurForUnlocked / rawUnlockedDur)
            : 1;

        let cursor = Tmin;
        const newWords = words.map((w, idx) => {
            const isLast = idx === words.length - 1;
            let dur;
            if (w.locked) {
                dur = rawDurations[idx];
            } else {
                dur = rawDurations[idx] * scaleUnlocked;
            }

            const start = Number(cursor.toFixed(2));
            const end = isLast ? Number(Tmax.toFixed(2)) : Number((cursor + dur).toFixed(2));
            cursor = end;
            return {
                ...w,
                start,
                end: Number(Math.max(start + 0.05, end).toFixed(2))
            };
        });

        if (newWords.length > 1) {
            newWords[newWords.length - 1].start = newWords[newWords.length - 2].end;
            newWords[newWords.length - 1].end = Tmax;
        }

        return { ...segment, words: newWords };
    };

    const handleDistributeAllByTranscription = () => {
        const sourceTranscript = rawTranscriptionRef.current || transcriptionData;
        if (!sourceTranscript || !Array.isArray(sourceTranscript) || sourceTranscript.length === 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Transcrição não encontrada',
                text: 'Não há dados de transcrição em JSON disponíveis no momento. Transcreva o áudio primeiro.'
            });
            return;
        }

        Swal.fire({
            title: 'Distribuir por Transcrição?',
            html: '<p class="text-xs text-slate-600 leading-relaxed">Deseja aplicar a duração original de cada palavra registrada no retorno em JSON da IA em toda a música?</p>',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#6366f1',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, aplicar durações da transcrição',
            cancelButtonText: 'Cancelar',
            customClass: {
                popup: 'rounded-[32px]',
                confirmButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-100',
                cancelButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider'
            }
        }).then(async (result) => {
            if (result.isConfirmed) {
                let updatedState = null;
                setTranscriptionData(prev => {
                    if (!prev) return prev;
                    const updated = prev.map((segment, sIdx) => {
                        const originalSeg = sourceTranscript[sIdx] || sourceTranscript.find(st => st.text?.trim() === segment.text?.trim());
                        return applyWordDurationsFromTranscript(segment, originalSeg);
                    });
                    updatedState = updated;
                    return updated;
                });

                if (updatedState) {
                    await handleAutoSave({
                        ...dataRef.current,
                        _transcriptionData: updatedState
                    });
                    lastSavedData.current = serializeDataState({
                        ...dataRef.current,
                        _transcriptionData: updatedState
                    });
                }

                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: 'Durações da transcrição aplicadas em toda a música!',
                    showConfirmButton: false,
                    timer: 2500,
                    timerProgressBar: true
                });
            }
        });
    };

    const handleDistributePhraseByTranscription = async (segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        const sourceTranscript = rawTranscriptionRef.current || transcriptionData;
        const originalSeg = sourceTranscript?.[segmentIndex];
        let updatedState = null;

        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((seg, idx) => {
                if (idx !== segmentIndex) return seg;
                return applyWordDurationsFromTranscript(seg, originalSeg);
            });
            updatedState = updated;
            return updated;
        });

        if (updatedState) {
            await handleAutoSave({
                ...dataRef.current,
                _transcriptionData: updatedState
            });
            lastSavedData.current = serializeDataState({
                ...dataRef.current,
                _transcriptionData: updatedState
            });
        }

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Durações da transcrição aplicadas nesta frase!',
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true
        });
    };

    // ─────────────────────────────────────────────────────────────────────────
    // Análise de Sincronização e Detecção de Células/Frases Desalinhadas
    // ─────────────────────────────────────────────────────────────────────────
    const getWordSyncDetails = useCallback((word, prevWord = null, segment = null, nextWord = null) => {
        if (!word) return { isDesynced: false, issue: null, isStartIssue: false, isEndIssue: false };
        let issue = null;
        let isStartIssue = false;
        let isEndIssue = false;

        const dur = Number(((word.end || 0) - (word.start || 0)).toFixed(3));
        const wText = (word.text || word.word || '').trim();

        if (word.start >= word.end) {
            issue = 'Tempo invertido (início ≥ fim)';
            isStartIssue = true;
            isEndIssue = true;
        } else if (prevWord && word.start < (prevWord.end - 0.08)) {
            const overlap = (prevWord.end - word.start).toFixed(2);
            issue = `Sobreposição de ${overlap}s com a palavra anterior`;
            isStartIssue = true;
        } else if (nextWord && word.end > (nextWord.start + 0.08)) {
            const overlap = (word.end - nextWord.start).toFixed(2);
            issue = `Sobreposição de ${overlap}s com a próxima palavra`;
            isEndIssue = true;
        } else if (segment && word.start < (segment.startTime - 0.1)) {
            issue = 'Início antes do começo da frase';
            isStartIssue = true;
        } else if (segment && word.end > (segment.endTime + 0.1)) {
            issue = 'Fim após o término da frase';
            isEndIssue = true;
        } else if (dur < 0.05 && !word.syncConfirmed && !word.durationConfirmed && !word.locked) {
            issue = 'Duração muito curta (<0.05s)';
            isEndIssue = true;
        } else if (dur > 6.0 && !word.syncConfirmed && !word.durationConfirmed && !word.locked && !word.userAdjusted) {
            issue = 'Duração excessiva (>6s)';
        } else if (word.confidence && word.confidence < 0.75) {
            // Se a palavra já foi ajustada/validada manualmente pelo usuário ou congelada,
            // ou se o timing difere da transcrição original da IA, a análise de baixa confiança
            // da IA não deve preponderar ou marcar a palavra como dissincronizada.
            const isManuallyAdjusted = Boolean(
                word.userAdjusted || 
                word.locked || 
                word.is_custom || 
                word.confidence === 1.0 ||
                word.syncConfirmed ||
                word.durationConfirmed
            );

            let isTimingModifiedFromRaw = false;
            if (rawTranscriptionRef.current && Array.isArray(rawTranscriptionRef.current)) {
                const rawSeg = rawTranscriptionRef.current.find(rs => 
                    (segment?.id && rs.id === segment.id) || 
                    (rs.startTime === segment?.startTime && rs.endTime === segment?.endTime) ||
                    (rs.text?.trim() === segment?.text?.trim())
                );
                if (rawSeg && Array.isArray(rawSeg.words)) {
                    const rawWord = rawSeg.words.find(rw => 
                        (rw.text || rw.word || '').trim().toLowerCase() === wText.toLowerCase() &&
                        Math.abs((rw.start || 0) - (word.start || 0)) < 2.0
                    );
                    if (rawWord) {
                        const rawDur = Number(((rawWord.end || 0) - (rawWord.start || 0)).toFixed(2));
                        const curDur = Number(((word.end || 0) - (word.start || 0)).toFixed(2));
                        if (Math.abs(curDur - rawDur) >= 0.02 || Math.abs((word.start || 0) - (rawWord.start || 0)) >= 0.02 || Math.abs((word.end || 0) - (rawWord.end || 0)) >= 0.02) {
                            isTimingModifiedFromRaw = true;
                        }
                    }
                }
            }

            if (!isManuallyAdjusted && !isTimingModifiedFromRaw) {
                issue = `Baixa confiança IA (${Math.round(word.confidence * 100)}%)`;
            }
        } else if (!wText || wText === '...' || /\[\?\]|\?\?\?|\[inaud[íi]vel\]/i.test(wText)) {
            issue = 'Problema na transcrição do texto';
        }

        return {
            isDesynced: Boolean(issue),
            issue,
            isStartIssue,
            isEndIssue
        };
    }, []);

    const getWordSyncIssue = useCallback((word, prevWord = null, segment = null, nextWord = null) => {
        return getWordSyncDetails(word, prevWord, segment, nextWord).issue;
    }, [getWordSyncDetails]);

    const getSegmentSyncStatus = useCallback((segment, prevSegment = null) => {
        if (!segment) return { isDesynced: false, issues: [] };
        const issues = [];

        if (!segment.words || segment.words.length === 0) {
            issues.push('Sem palavras mapeadas nesta frase');
            return { isDesynced: true, issues, reason: 'Sem palavras mapeadas', desyncedWordsCount: 0 };
        }

        if (segment.startTime >= segment.endTime) {
            issues.push('Início após o fim da frase');
        }

        if (prevSegment && segment.startTime < (prevSegment.endTime - 0.10)) {
            const overlapSec = (prevSegment.endTime - segment.startTime).toFixed(2);
            issues.push(`Sobreposição de ${overlapSec}s com a frase anterior`);
        }

        const firstWord = segment.words[0];
        const lastWord = segment.words[segment.words.length - 1];

        if (firstWord && (firstWord.start < segment.startTime - 0.15)) {
            issues.push('1ª palavra começa antes do início da frase');
        }
        if (lastWord && (lastWord.end > segment.endTime + 0.15)) {
            issues.push('Última palavra termina após o fim da frase');
        }

        // Detecção de baixa confiança da IA (problema de transcrição)
        const hasUserModifications = segment.userAdjusted || segment.words?.some(w => w.userAdjusted || w.locked || w.confidence === 1.0);
        if (segment.confidence && segment.confidence < 0.80 && !hasUserModifications) {
            issues.push(`Baixa confiança da transcrição (${Math.round(segment.confidence * 100)}%)`);
        }

        // Problema de texto/conteúdo da transcrição
        const phraseText = (segment.text || segment.words.map(w => w.text || w.word || '').join(' ')).trim();
        if (!phraseText || phraseText === '...' || /\[\?\]|\?\?\?|\[inaud[íi]vel\]/i.test(phraseText)) {
            issues.push('Transcrição inaudível ou incompleta');
        }

        // Análise individual de cada palavra
        let desyncedWordsCount = 0;
        const desyncedWordSummaries = [];

        for (let i = 0; i < segment.words.length; i++) {
            const w = segment.words[i];
            const pw = segment.words[i - 1] || null;
            const nw = segment.words[i + 1] || null;
            const detail = getWordSyncDetails(w, pw, segment, nw);

            if (detail.isDesynced) {
                desyncedWordsCount++;
                if (desyncedWordSummaries.length < 3) {
                    const wText = (w.text || w.word || 'palavra').trim();
                    desyncedWordSummaries.push(`"${wText}": ${detail.issue}`);
                }
            }
        }

        if (desyncedWordsCount > 0) {
            issues.push(`${desyncedWordsCount} palavra${desyncedWordsCount > 1 ? 's' : ''} com problema (${desyncedWordSummaries.join('; ')}${desyncedWordsCount > 3 ? '...' : ''})`);
        }

        return {
            isDesynced: issues.length > 0,
            issues,
            reason: issues[0] || null,
            desyncedWordsCount
        };
    }, [getWordSyncDetails]);

    const handleConfirmWordSync = useCallback((segmentIndex, wordIndex) => {
        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = (segment.words || []).map((w, wIdx) => {
                    if (wIdx !== wordIndex) return w;
                    return {
                        ...w,
                        confidence: 1.0,
                        userAdjusted: true,
                        syncConfirmed: true,
                        durationConfirmed: true
                    };
                });
                return {
                    ...segment,
                    words,
                    confidence: 1.0,
                    userAdjusted: true
                };
            });
            handleAutoSave({ ...dataRef.current, _transcriptionData: updated });
            lastSavedData.current = serializeDataState(dataRef.current, validationRef.current, updated, preGuiaTranscriptRef.current);
            return updated;
        });
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Sincronização confirmada!',
            showConfirmButton: false,
            timer: 1500
        });
    }, [handleAutoSave, serializeDataState]);

    const handleConfirmAllWordsInPhrase = useCallback((segmentIndex) => {
        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = (segment.words || []).map(w => ({
                    ...w,
                    confidence: 1.0,
                    userAdjusted: true,
                    syncConfirmed: true,
                    durationConfirmed: true
                }));
                return {
                    ...segment,
                    words,
                    confidence: 1.0,
                    userAdjusted: true
                };
            });
            handleAutoSave({ ...dataRef.current, _transcriptionData: updated });
            lastSavedData.current = serializeDataState(dataRef.current, validationRef.current, updated, preGuiaTranscriptRef.current);
            return updated;
        });
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Frase confirmada!',
            showConfirmButton: false,
            timer: 1500
        });
    }, [handleAutoSave, serializeDataState]);

    const [lastJumpedModalWordIdx, setLastJumpedModalWordIdx] = useState(-1);

    const handleJumpToNextModalWord = useCallback((sIdx) => {
        if (!transcriptionData || !transcriptionData[sIdx]) return;
        const segment = transcriptionData[sIdx];
        const desyncedWords = (segment.words || []).map((w, wIdx) => {
            const pw = segment.words[wIdx - 1];
            const nw = segment.words[wIdx + 1];
            return getWordSyncDetails(w, pw, segment, nw).isDesynced ? wIdx : null;
        }).filter(idx => idx !== null);

        if (desyncedWords.length === 0) return;
        const nextWIdx = desyncedWords.find(idx => idx > lastJumpedModalWordIdx) ?? desyncedWords[0];
        setLastJumpedModalWordIdx(nextWIdx);
        const el = document.getElementById(`modal-word-row-${sIdx}-${nextWIdx}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('ring-4', 'ring-amber-400');
            setTimeout(() => {
                el.classList.remove('ring-4', 'ring-amber-400');
            }, 2000);
        }
    }, [transcriptionData, getWordSyncDetails, lastJumpedModalWordIdx]);

    const desyncedIndices = useMemo(() => {
        if (!transcriptionData || transcriptionData.length === 0) return [];
        const list = [];
        transcriptionData.forEach((seg, idx) => {
            const prev = transcriptionData[idx - 1];
            if (getSegmentSyncStatus(seg, prev).isDesynced) {
                list.push(idx);
            }
        });
        return list;
    }, [transcriptionData, getSegmentSyncStatus]);

    const [lastJumpedDesyncIdx, setLastJumpedDesyncIdx] = useState(-1);

    const handleJumpToNextDesynced = () => {
        if (desyncedIndices.length === 0) return;
        const nextIdx = desyncedIndices.find(idx => idx > lastJumpedDesyncIdx) ?? desyncedIndices[0];
        setLastJumpedDesyncIdx(nextIdx);
        const el = document.getElementById(`transcription-phrase-card-${nextIdx}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('ring-4', 'ring-amber-400');
            setTimeout(() => {
                el.classList.remove('ring-4', 'ring-amber-400');
            }, 2500);
        }
    };

    const [filterOnlyDesynced, setFilterOnlyDesynced] = useState(false);

    // ─────────────────────────────────────────────────────────────────────────
    // Algoritmo de Correção Automática de Problemas e Sincronização Inteligente
    // ─────────────────────────────────────────────────────────────────────────
    const fixTranscriptionSyncList = useCallback((segmentsList, targetIdx = null) => {
        if (!segmentsList || segmentsList.length === 0) return segmentsList;

        const list = segmentsList.map(s => ({
            ...s,
            words: (s.words || []).map(w => ({ ...w }))
        }));

        const startIndex = targetIdx !== null ? Math.max(0, targetIdx - 1) : 0;
        const endIndex = targetIdx !== null ? Math.min(list.length - 1, targetIdx + 1) : list.length - 1;

        for (let i = startIndex; i <= endIndex; i++) {
            const seg = list[i];
            if (!seg) continue;

            // 1. Sanitização do texto e das palavras
            if ((!seg.words || seg.words.length === 0) && seg.text) {
                const tokens = seg.text.trim().split(/\s+/).filter(Boolean);
                if (tokens.length > 0) {
                    seg.words = tokens.map(t => ({ word: t, text: t, start: seg.startTime, end: seg.endTime, confidence: 1.0 }));
                }
            }

            // Marcar a frase como corrigida/validada e remover flag de baixa confiança
            seg.confidence = 1.0;
            seg.manually_adjusted = true;
            seg.validated = true;

            let sStart = Number(Number(seg.startTime || 0).toFixed(2));
            let sEnd = Number(Number(seg.endTime || (sStart + 2.0)).toFixed(2));

            if (sEnd <= sStart + 0.20) {
                sEnd = Number((sStart + Math.max(1.0, (seg.words?.length || 1) * 0.35)).toFixed(2));
            }

            // 2. Resolução de sobreposição entre frases consecutivas
            if (i > 0 && list[i - 1]) {
                const prev = list[i - 1];
                let pEnd = Number(Number(prev.endTime || 0).toFixed(2));

                if (sStart < pEnd - 0.02) {
                    const prevWords = prev.words || [];
                    const prevLastWord = prevWords.length > 0 ? prevWords[prevWords.length - 1] : null;
                    const prevWordsEnd = prevLastWord ? Number(Number(prevLastWord.end || 0).toFixed(2)) : 0;

                    const currWords = seg.words || [];
                    const currFirstWord = currWords.length > 0 ? currWords[0] : null;
                    const currWordsStart = currFirstWord ? Number(Number(currFirstWord.start || 0).toFixed(2)) : sStart;

                    if (prevWordsEnd > 0 && prevWordsEnd <= currWordsStart && prevWordsEnd <= sStart) {
                        prev.endTime = Number((prevWordsEnd + 0.04).toFixed(2));
                        pEnd = prev.endTime;
                        if (sStart < pEnd) {
                            sStart = Number((pEnd + 0.02).toFixed(2));
                        }
                    } else if (currWordsStart >= prev.startTime + 0.4 && currWordsStart < pEnd) {
                        const newSplit = Number((currWordsStart - 0.02).toFixed(2));
                        if (newSplit >= Number((prev.startTime + 0.25).toFixed(2))) {
                            prev.endTime = newSplit;
                            const prevOrigSeg = (rawTranscriptionRef.current && Array.isArray(rawTranscriptionRef.current))
                                ? (rawTranscriptionRef.current[i - 1] || rawTranscriptionRef.current.find(st => st.text?.trim() === prev.text?.trim()))
                                : null;
                            prev.words = adjustWordsPreservingNaturalTiming(prev.words, prev.startTime, prev.endTime, prevOrigSeg?.words || null);
                            sStart = Number((newSplit + 0.02).toFixed(2));
                        } else {
                            const shift = Number((pEnd + 0.04).toFixed(2)) - sStart;
                            sStart = Number((pEnd + 0.04).toFixed(2));
                            sEnd = Number((sEnd + Math.max(0.3, shift)).toFixed(2));
                        }
                    } else {
                        const shift = Number((pEnd + 0.04).toFixed(2)) - sStart;
                        sStart = Number((pEnd + 0.04).toFixed(2));
                        sEnd = Number((sEnd + Math.max(0.3, shift)).toFixed(2));
                    }
                }
            }

            // Checagem de sobreposição com a próxima frase se alvo específico for selecionado
            if (targetIdx !== null && i === targetIdx && i < list.length - 1 && list[i + 1]) {
                const next = list[i + 1];
                const nStart = Number(Number(next.startTime || 0).toFixed(2));
                if (sEnd > nStart - 0.02) {
                    sEnd = Number(Math.max(sStart + 0.3, nStart - 0.04).toFixed(2));
                }
            }

            seg.startTime = sStart;
            seg.endTime = sEnd;

            // 3. Alinhamento inteligente, sanitização e ajuste natural das palavras nos limites da frase
            if (seg.words && seg.words.length > 0) {
                const origSeg = (rawTranscriptionRef.current && Array.isArray(rawTranscriptionRef.current))
                    ? (rawTranscriptionRef.current[i] || rawTranscriptionRef.current.find(st => st.text?.trim() === seg.text?.trim()))
                    : null;
                const origWords = origSeg?.words || null;

                seg.words = seg.words.map((w, wIdx) => {
                    let cleanedText = (w.text || w.word || `palavra${wIdx + 1}`).trim();
                    cleanedText = cleanedText.replace(/\[\?\]|\?\?\?|\[inaud[íi]vel\]/gi, '').trim();
                    if (!cleanedText) cleanedText = (w.text || w.word || `palavra${wIdx + 1}`).trim();

                    return {
                        ...w,
                        text: cleanedText,
                        confidence: 1.0 // Confiança validada como corrigida
                    };
                });

                // Alinhamento proporcional inteligente (evita fatiamento simplista em partes iguais)
                seg.words = adjustWordsPreservingNaturalTiming(seg.words, sStart, sEnd, origWords);
            }

            if (seg.text) {
                seg.text = seg.text.replace(/\[\?\]|\?\?\?|\[inaud[íi]vel\]/gi, '').trim();
            }
        }

        return list;
    }, []);

    const handleAutoFixSegmentSync = useCallback(async (segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        if (!transcriptionData || !transcriptionData[segmentIndex]) return;

        try {
            const updated = fixTranscriptionSyncList(transcriptionData, segmentIndex);
            setTranscriptionData(updated);
            transcriptionDataRef.current = updated;

            await handleAutoSave({
                ...dataRef.current,
                _transcriptionData: updated
            });

            lastSavedData.current = serializeDataState(
                dataRef.current,
                validationRef.current,
                updated,
                preGuiaTranscriptRef.current
            );

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: `Frase #${segmentIndex + 1} corrigida e salva!`,
                showConfirmButton: false,
                timer: 2200,
                timerProgressBar: true
            });
        } catch (error) {
            console.error('Erro ao salvar correção da frase:', error);
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'error',
                title: 'Erro ao salvar alterações no servidor',
                showConfirmButton: false,
                timer: 3000
            });
        }
    }, [transcriptionData, fixTranscriptionSyncList, handleAutoSave, serializeDataState]);

    const handleAutoFixAllSyncIssues = useCallback(async () => {
        if (!transcriptionData || transcriptionData.length === 0) return;

        const desyncedCount = desyncedIndices.length;

        const confirm = await Swal.fire({
            title: 'Corrigir Problemas de Sincronia?',
            html: `
                <div class="text-left text-xs text-slate-600 space-y-2">
                    <p class="font-bold text-slate-800">Esta ação irá corrigir e sincronizar ${desyncedCount > 0 ? `as <b>${desyncedCount}</b> células dissincronizadas` : 'todas as células'}:</p>
                    <ul class="list-disc pl-4 space-y-1 text-slate-600">
                        <li>Elimina <strong>sobreposições de tempo</strong> entre frases consecutivas;</li>
                        <li>Ajusta os limites das palavras aos tempos exatos da frase;</li>
                        <li>Corrige durações invertidas, vazias ou fora de ordem;</li>
                        <li>Valida palavras e transcrição, marcando as células como sincronizadas;</li>
                        <li>Redistribui harmonicamente as palavras preservando células congeladas.</li>
                    </ul>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#6366f1',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, corrigir e salvar',
            cancelButtonText: 'Cancelar',
            customClass: {
                popup: 'rounded-[32px]',
                confirmButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-100',
                cancelButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider'
            }
        });

        if (!confirm.isConfirmed) return;

        Swal.fire({
            title: 'Corrigindo e Salvando...',
            text: 'Ajustando sobreposições e gravando no servidor...',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        try {
            const updated = fixTranscriptionSyncList(transcriptionData);
            setTranscriptionData(updated);
            transcriptionDataRef.current = updated;

            await handleAutoSave({
                ...dataRef.current,
                _transcriptionData: updated
            });

            lastSavedData.current = serializeDataState(
                dataRef.current,
                validationRef.current,
                updated,
                preGuiaTranscriptRef.current
            );

            Swal.fire({
                icon: 'success',
                title: 'Problemas Corrigidos e Salvos!',
                text: desyncedCount > 0 
                    ? `${desyncedCount} células foram alinhadas, sincronizadas e salvas com sucesso!`
                    : 'Todas as células foram verificadas, alinhadas e salvas com sucesso.',
                confirmButtonColor: '#6366f1',
                customClass: {
                    popup: 'rounded-[32px]',
                    confirmButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-100'
                }
            });
        } catch (error) {
            console.error('Erro ao salvar correções globais:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Salvar',
                text: 'As alterações foram aplicadas em tela, mas ocorreu uma falha ao gravar no servidor.',
                confirmButtonColor: '#ef4444'
            });
        }
    }, [transcriptionData, desyncedIndices, fixTranscriptionSyncList, handleAutoSave, serializeDataState]);

    // ─────────────────────────────────────────────────────────────────────────
    // DSP & Web Audio API: Detecção de Picos e Transientes Vocais
    // ─────────────────────────────────────────────────────────────────────────
    const [isAnalyzingPeaks, setIsAnalyzingPeaks] = useState(false);

    const extractVocalOnsets = (audioBuffer, startTime, endTime) => {
        const sampleRate = audioBuffer.sampleRate;
        const startSample = Math.max(0, Math.floor(startTime * sampleRate));
        const endSample = Math.min(audioBuffer.length, Math.ceil(endTime * sampleRate));
        const length = endSample - startSample;

        if (length <= 0) return [];

        const numChannels = audioBuffer.numberOfChannels;
        const chan0 = audioBuffer.getChannelData(0);
        const chan1 = numChannels > 1 ? audioBuffer.getChannelData(1) : null;

        // 1. Extração Mono
        const raw = new Float32Array(length);
        if (chan1) {
            for (let i = 0; i < length; i++) {
                raw[i] = (chan0[startSample + i] + chan1[startSample + i]) * 0.5;
            }
        } else {
            for (let i = 0; i < length; i++) {
                raw[i] = chan0[startSample + i];
            }
        }

        // 2. Filtro Passa-Faixa de Voz (~250Hz - 3500Hz) via Biquad IIR
        const f0 = 1400;
        const Q = 0.85;
        const w0 = (2 * Math.PI * f0) / sampleRate;
        const alpha = Math.sin(w0) / (2 * Q);
        const b0 = alpha;
        const b2 = -alpha;
        const a0 = 1 + alpha;
        const a1 = -2 * Math.cos(w0);
        const a2 = 1 - alpha;

        const normB0 = b0 / a0;
        const normB2 = b2 / a0;
        const normA1 = a1 / a0;
        const normA2 = a2 / a0;

        const filtered = new Float32Array(length);
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (let i = 0; i < length; i++) {
            const x0 = raw[i];
            const y0 = normB0 * x0 + normB2 * x2 - normA1 * y1 - normA2 * y2;
            filtered[i] = y0;
            x2 = x1;
            x1 = x0;
            y2 = y1;
            y1 = y0;
        }

        // 3. Janelamento RMS (janela de 20ms com hop de 8ms)
        const windowSize = Math.max(16, Math.floor(0.020 * sampleRate));
        const hopSize = Math.max(8, Math.floor(0.008 * sampleRate));
        const numFrames = Math.floor((length - windowSize) / hopSize);

        if (numFrames <= 2) return [];

        const energies = new Float32Array(numFrames);
        for (let f = 0; f < numFrames; f++) {
            const offset = f * hopSize;
            let sum = 0;
            for (let j = 0; j < windowSize; j++) {
                const val = filtered[offset + j];
                sum += val * val;
            }
            energies[f] = Math.sqrt(sum / windowSize);
        }

        // 4. Onset Strength (Diferença positiva de energia / Spectral flux aproximado)
        const onsets = new Float32Array(numFrames);
        let maxOnset = 0;
        for (let f = 1; f < numFrames; f++) {
            const diff = Math.max(0, energies[f] - energies[f - 1]);
            onsets[f] = diff;
            if (diff > maxOnset) maxOnset = diff;
        }

        if (maxOnset <= 0.00001) return [];

        // 5. Detecção de Picos com Limiar Adaptativo
        const threshold = maxOnset * 0.12;
        const peaks = [];
        for (let f = 1; f < numFrames - 1; f++) {
            if (onsets[f] > threshold && onsets[f] >= onsets[f - 1] && onsets[f] >= onsets[f + 1]) {
                const timeOffset = (f * hopSize) / sampleRate;
                const peakTime = Number((startTime + timeOffset).toFixed(2));
                peaks.push({
                    time: peakTime,
                    strength: onsets[f]
                });
            }
        }

        return peaks;
    };

    const alignWordsToVocalOnsets = (words, segmentStartTime, segmentEndTime, peaks) => {
        const N = words.length;
        if (N === 0) return [];
        if (N === 1) {
            return [{
                ...words[0],
                start: Number(segmentStartTime.toFixed(2)),
                end: Number(segmentEndTime.toFixed(2))
            }];
        }

        // Se todas as palavras estiverem congeladas, preserva 100% da lista
        if (words.every(w => w.locked)) {
            return words;
        }

        const totalDur = Math.max(0.1, Number((segmentEndTime - segmentStartTime).toFixed(2)));
        const lockedWords = words.filter(w => w.locked);
        const unlockedWords = words.filter(w => !w.locked);

        // Se nenhuma palavra estiver congelada, executa o alinhamento padrão por picos de voz
        if (lockedWords.length === 0) {
            const step = totalDur / N;
            const alignedStarts = [Number(segmentStartTime.toFixed(2))];

            for (let i = 1; i < N; i++) {
                const idealTime = segmentStartTime + i * step;
                const prevStart = alignedStarts[i - 1];
                const minAllowed = prevStart + 0.08;
                const maxAllowed = segmentEndTime - (N - i) * 0.08;

                const searchMin = Math.max(minAllowed, idealTime - step * 0.45);
                const searchMax = Math.min(maxAllowed, idealTime + step * 0.45);

                const candidates = peaks.filter(p => p.time >= searchMin && p.time <= searchMax);

                if (candidates.length > 0) {
                    let bestScore = -Infinity;
                    let bestTime = idealTime;
                    for (const cand of candidates) {
                        const dist = Math.abs(cand.time - idealTime);
                        const score = cand.strength / (1 + dist * 4);
                        if (score > bestScore) {
                            bestScore = score;
                            bestTime = cand.time;
                        }
                    }
                    alignedStarts.push(Number(Math.max(minAllowed, Math.min(maxAllowed, bestTime)).toFixed(2)));
                } else {
                    const fallbackTime = Math.max(minAllowed, Math.min(maxAllowed, idealTime));
                    alignedStarts.push(Number(fallbackTime.toFixed(2)));
                }
            }

            return words.map((w, idx) => {
                const start = alignedStarts[idx];
                const end = (idx === N - 1) ? Number(segmentEndTime.toFixed(2)) : alignedStarts[idx + 1];
                return {
                    ...w,
                    start: Number(start.toFixed(2)),
                    end: Number(Math.max(start + 0.05, end).toFixed(2))
                };
            });
        }

        // Se houver palavras congeladas, calcula a duração das congeladas e ajusta apenas as descongeladas
        const lockedTotalDur = lockedWords.reduce((acc, w) => acc + Math.max(0.05, Number(((w.end || 0) - (w.start || 0)).toFixed(2))), 0);
        const remainingDur = Math.max(unlockedWords.length * 0.05, totalDur - lockedTotalDur);
        const unlockedStep = unlockedWords.length > 0 ? (remainingDur / unlockedWords.length) : 0;

        let cursor = segmentStartTime;
        return words.map((w, idx) => {
            const isLast = idx === N - 1;
            const wStart = Number(cursor.toFixed(2));
            if (isLast) {
                return { ...w, start: wStart, end: Number(segmentEndTime.toFixed(2)) };
            }

            let wDur;
            if (w.locked) {
                wDur = Math.max(0.05, Number(((w.end || 0) - (w.start || 0)).toFixed(2)));
            } else {
                const idealEnd = wStart + unlockedStep;
                const candidates = peaks.filter(p => p.time >= (idealEnd - unlockedStep * 0.4) && p.time <= (idealEnd + unlockedStep * 0.4));
                if (candidates.length > 0) {
                    let bestPeak = candidates[0].time;
                    wDur = Math.max(0.08, Number((bestPeak - wStart).toFixed(2)));
                } else {
                    wDur = unlockedStep;
                }
            }

            const wEnd = Number((wStart + wDur).toFixed(2));
            cursor = wEnd;
            return { ...w, start: wStart, end: wEnd };
        });
    };

    const handleAlignWordsToVoicePeaks = async (segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        try {
            setIsAnalyzingPeaks(true);
            const audioBuffer = await getDecodedAudioBuffer();
            const segment = transcriptionData[segmentIndex];
            if (!segment || !segment.words || segment.words.length === 0) return;

            const Tmin = Number(segment.startTime || 0);
            const Tmax = Number(segment.endTime || (Tmin + 5));
            const peaks = extractVocalOnsets(audioBuffer, Tmin, Tmax);
            const alignedWords = alignWordsToVocalOnsets(segment.words, Tmin, Tmax, peaks);
            let updatedState = null;

            setTranscriptionData(prev => {
                if (!prev) return prev;
                const updated = prev.map((s, idx) => idx === segmentIndex ? { ...s, words: alignedWords } : s);
                updatedState = updated;
                return updated;
            });

            if (updatedState) {
                await handleAutoSave({
                    ...dataRef.current,
                    _transcriptionData: updatedState
                });
                lastSavedData.current = serializeDataState({
                    ...dataRef.current,
                    _transcriptionData: updatedState
                });
            }

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Frase alinhada aos picos de voz!',
                showConfirmButton: false,
                timer: 2000,
                timerProgressBar: true
            });
        } catch (error) {
            console.error('Erro ao analisar picos de voz:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Análise de Áudio',
                text: 'Não foi possível analisar os picos de áudio. Certifique-se de que o arquivo de áudio foi carregado.'
            });
        } finally {
            setIsAnalyzingPeaks(false);
        }
    };

    const handleAlignAllWordsToVoicePeaks = async () => {
        try {
            const confirm = await Swal.fire({
                title: 'Alinhar por Picos de Voz?',
                html: '<p class="text-xs text-slate-600 leading-relaxed">O algoritmo analisará o áudio da música, filtrará as frequências da voz e ajustará o início de cada palavra exatamente no momento em que a voz entra.</p>',
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#6366f1',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Sim, alinhar com picos de voz',
                cancelButtonText: 'Cancelar',
                customClass: {
                    popup: 'rounded-[32px]',
                    confirmButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-100',
                    cancelButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider'
                }
            });

            if (!confirm.isConfirmed) return;

            setIsAnalyzingPeaks(true);
            Swal.fire({
                title: 'Processando Áudio...',
                text: 'Analisando transientes e frequências vocais de cada frase...',
                allowOutsideClick: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });

            const audioBuffer = await getDecodedAudioBuffer();
            let updatedState = null;

            setTranscriptionData(prev => {
                if (!prev) return prev;
                const updated = prev.map(segment => {
                    const words = [...(segment.words || [])];
                    if (words.length === 0) return segment;

                    const Tmin = Number(segment.startTime || 0);
                    const Tmax = Number(segment.endTime || (Tmin + 5));
                    const peaks = extractVocalOnsets(audioBuffer, Tmin, Tmax);
                    const alignedWords = alignWordsToVocalOnsets(words, Tmin, Tmax, peaks);

                    return { ...segment, words: alignedWords };
                });
                updatedState = updated;
                return updated;
            });

            if (updatedState) {
                await handleAutoSave({
                    ...dataRef.current,
                    _transcriptionData: updatedState
                });
                lastSavedData.current = serializeDataState({
                    ...dataRef.current,
                    _transcriptionData: updatedState
                });
            }

            Swal.fire({
                icon: 'success',
                title: 'Alinhamento Concluído!',
                text: 'Todas as palavras foram sincronizadas com os picos de ataque vocal do cantor.',
                confirmButtonColor: '#6366f1',
                customClass: {
                    popup: 'rounded-[32px]',
                    confirmButton: 'rounded-2xl px-6 py-3 font-bold text-xs uppercase tracking-wider shadow-lg shadow-indigo-100'
                }
            });
        } catch (error) {
            console.error('Erro no alinhamento global de picos:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Análise',
                text: error.message || 'Não foi possível analisar o áudio.'
            });
        } finally {
            setIsAnalyzingPeaks(false);
        }
    };

    const handleDeltaWordTiming = (segmentIndex, wordIndex, type, delta) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) {
            return;
        }
        let targetWordStart = 0;
        let targetWordEnd = 0;
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = [...(segment.words || [])];
                if (!words[wordIndex]) return segment;

                // Se a palavra estiver congelada, não permite alterar por delta!
                if (words[wordIndex].locked) return segment;

                const Tmin = Number(segment.startTime || 0);
                const Tmax = Number(segment.endTime || (Tmin + 5));

                let curStart = Number(words[wordIndex].start || 0);
                let curEnd = Number(words[wordIndex].end || 0);

                if (type === 'start') {
                    curStart = Number(Math.max(Tmin, Math.min(curStart + delta, Tmax - 0.01)).toFixed(2));
                    if (wordIndex > 0 && words[wordIndex - 1]) {
                        curStart = Number(Math.max(words[wordIndex - 1].end, curStart).toFixed(2));
                    }
                    if (curEnd <= curStart) {
                        curEnd = Number(Math.min(Tmax, curStart + 0.01).toFixed(2));
                    }
                } else if (type === 'end') {
                    curEnd = Number(Math.max(curStart + 0.01, Math.min(curEnd + delta, Tmax)).toFixed(2));
                }

                words[wordIndex] = {
                    ...words[wordIndex],
                    start: curStart,
                    end: curEnd,
                    confidence: 1.0,
                    userAdjusted: true
                };

                // Efeito cascata para as palavras seguintes dentro do limite Tmax da frase
                let currentEnd = curEnd;
                for (let k = wordIndex + 1; k < words.length; k++) {
                    const dur = Math.max(0.01, words[k].end - words[k].start);
                    if (words[k].start < currentEnd) {
                        words[k].start = Number(Math.min(Tmax - 0.01, currentEnd).toFixed(2));
                        words[k].end = Number(Math.min(Tmax, words[k].start + dur).toFixed(2));
                        words[k].confidence = 1.0;
                        words[k].userAdjusted = true;
                    }
                    currentEnd = words[k].end;
                }

                targetWordStart = curStart;
                targetWordEnd = curEnd;

                return { ...segment, words, confidence: 1.0, userAdjusted: true };
            });
            return updated;
        });
    };

    const handleUpdateWordDivider = (segmentIndex, dividerIndex, newSplitTime, shouldSave = false) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) {
            return;
        }
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                const words = (segment.words || []).map(w => ({ ...w }));
                if (dividerIndex < 0 || dividerIndex >= words.length - 1) return segment;

                // Não altera se uma das células estiver congelada
                if (words[dividerIndex]?.locked || words[dividerIndex + 1]?.locked) return segment;

                const Tmin = Number(segment.startTime || 0);
                const Tmax = Number(segment.endTime || (Tmin + 5));

                // Limite à esquerda: início da palavra à esquerda + 0.05s
                const leftStart = Number(words[dividerIndex].start ?? Tmin);
                const prevLimit = Number((leftStart + 0.05).toFixed(2));
                
                // Limite à direita: fim da palavra à direita - 0.05s
                const rightEnd = Number(words[dividerIndex + 1].end ?? Tmax);
                const nextLimit = Number((rightEnd - 0.05).toFixed(2));

                if (prevLimit >= nextLimit) return segment;

                const clampedSplit = Number(Math.max(prevLimit, Math.min(nextLimit, newSplitTime)).toFixed(2));

                words[dividerIndex] = {
                    ...words[dividerIndex],
                    end: clampedSplit,
                    confidence: 1.0,
                    userAdjusted: true
                };

                words[dividerIndex + 1] = {
                    ...words[dividerIndex + 1],
                    start: clampedSplit,
                    confidence: 1.0,
                    userAdjusted: true
                };

                return { 
                    ...segment, 
                    words, 
                    confidence: 1.0, 
                    userAdjusted: true 
                };
            });

            if (shouldSave) {
                handleAutoSave({ ...dataRef.current, _transcriptionData: updated });
            }

            return updated;
        });
    };


    const handleUpdatePhrase = (segmentIndex, newText) => {
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== segmentIndex) return segment;
                return { ...segment, text: newText };
            });
            return updated;
        });
    };

    const getActiveAudioTime = () => {
        const primary = (data?.audio_file || previews?.audio || audioRef.current?.src)
            ? audioRef.current
            : (preGuiaRef.current || playbackRef.current || audioRef.current);

        const players = [
            primary,
            audioRef.current,
            preGuiaRef.current,
            playbackRef.current,
            typeof document !== 'undefined' ? document.getElementById('player-audio') : null,
            typeof document !== 'undefined' ? document.getElementById('player-preGuia') : null,
            typeof document !== 'undefined' ? document.getElementById('player-playback') : null
        ].filter(Boolean);

        // 1. Prioriza Web Audio em RAM caso esteja reproduzindo
        if (webAudioSourceRef.current && typeof currentPlaybackTime === 'number' && !isNaN(currentPlaybackTime) && currentPlaybackTime > 0) {
            return Number(Number(currentPlaybackTime).toFixed(2));
        }

        // 2. Prioriza qualquer player que esteja reproduzindo ativamente (!paused)
        const playing = players.find(p => !p.paused && typeof p.currentTime === 'number' && !isNaN(p.currentTime));
        if (playing) {
            return Number(Number(playing.currentTime).toFixed(2));
        }

        // 2. Se o player principal estiver com currentTime > 0
        if (primary && typeof primary.currentTime === 'number' && !isNaN(primary.currentTime) && primary.currentTime > 0) {
            return Number(Number(primary.currentTime).toFixed(2));
        }

        // 3. Se currentPlaybackTime for > 0
        if (typeof currentPlaybackTime === 'number' && !isNaN(currentPlaybackTime) && currentPlaybackTime > 0) {
            return Number(Number(currentPlaybackTime).toFixed(2));
        }

        // 4. Qualquer player com currentTime > 0
        const withTime = players.find(p => typeof p.currentTime === 'number' && !isNaN(p.currentTime) && p.currentTime > 0);
        if (withTime) {
            return Number(Number(withTime.currentTime).toFixed(2));
        }

        // 5. Fallbacks
        if (primary && typeof primary.currentTime === 'number' && !isNaN(primary.currentTime)) {
            return Number(Number(primary.currentTime).toFixed(2));
        }

        if (typeof currentPlaybackTime === 'number' && !isNaN(currentPlaybackTime)) {
            return Number(Number(currentPlaybackTime).toFixed(2));
        }

        return 0.00;
    };

    const handleCapturePhraseTime = (segmentIndex, type, customTime = null) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        const capturedTime = (customTime !== null && customTime !== undefined && !isNaN(customTime))
            ? Number(Number(customTime).toFixed(2))
            : getActiveAudioTime();

        // Se o áudio NÃO estiver tocando no momento:
        // Clicar em Início / Fim aplica snap (cola sem gap) e nunca pega o final ou zero da música!
        if (!isAnyAudioPlaying) {
            if (type === 'start') {
                if (segmentIndex > 0) {
                    handleSnapPhraseToPrevious(segmentIndex);
                }
            } else if (type === 'end') {
                handleSnapPhraseToNext(segmentIndex);
            }
            return;
        }

        if (capturedTime <= 0.05) {
            if (type === 'start' && segmentIndex > 0) {
                handleSnapPhraseToPrevious(segmentIndex);
            }
            return;
        }

        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;

            const prevSegment = segmentIndex > 0 ? prev[segmentIndex - 1] : null;
            const minAllowedStart = segmentIndex > 0 && prevSegment
                ? Number((Number(prevSegment.endTime || 0) + 0.01).toFixed(2))
                : 0.00;

            const segment = prev[segmentIndex];
            let newStart = Number(segment.startTime || 0);
            let newEnd = Number(segment.endTime || 0);

            if (type === 'start') {
                newStart = Math.max(minAllowedStart, capturedTime);
                if (newEnd <= newStart) {
                    newEnd = Number((newStart + 0.50).toFixed(2));
                }
            } else if (type === 'end') {
                const nextSeg = segmentIndex < prev.length - 1 ? prev[segmentIndex + 1] : null;
                const maxAllowedEnd = nextSeg
                    ? Number((Number(nextSeg.startTime || 0) - 0.01).toFixed(2))
                    : (audioBufferCacheRef.current?.duration || audioRef.current?.duration || (data.audio_duration ? Number(data.audio_duration) : 99999));
                newEnd = Math.max(newStart + 0.05, Math.min(capturedTime, maxAllowedEnd));
            }

            const updated = prev.map((s, idx) => {
                if (idx !== segmentIndex) return s;
                return {
                    ...s,
                    startTime: newStart,
                    endTime: newEnd,
                    words: s.words || []
                };
            });

            return updated;
        });
    };

    const handleSnapPhraseToPrevious = (segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;

            const prevSegment = segmentIndex > 0 ? prev[segmentIndex - 1] : null;
            const prevEndTime = prevSegment ? Number(prevSegment.endTime || 0) : 0;
            const newStart = segmentIndex > 0 && prevSegment
                ? Number((prevEndTime + 0.01).toFixed(2))
                : 0.00;

            const segment = prev[segmentIndex];
            let newEnd = Number(segment.endTime || 0);
            if (newEnd <= newStart) {
                newEnd = Number((newStart + 0.50).toFixed(2));
            }

            const updated = prev.map((s, idx) => {
                if (idx !== segmentIndex) return s;
                return {
                    ...s,
                    startTime: newStart,
                    endTime: newEnd,
                    words: s.words || []
                };
            });

            return updated;
        });
    };

    const handleSnapPhraseToNext = (segmentIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;

            const nextSegment = segmentIndex < prev.length - 1 ? prev[segmentIndex + 1] : null;
            const segment = prev[segmentIndex];
            const start = Number(segment.startTime || 0);

            let newEnd;
            if (nextSegment) {
                // Cola no início da próxima frase (-0.01s)
                newEnd = Number((Number(nextSegment.startTime || 0) - 0.01).toFixed(2));
            } else {
                // Última frase da música: limita ao final do áudio
                const audioDur = Number(
                    audioBufferCacheRef.current?.duration ||
                    audioRef.current?.duration ||
                    preGuiaRef.current?.duration ||
                    data?.audio_duration ||
                    0
                );
                newEnd = audioDur > start ? Number(audioDur.toFixed(2)) : Number((start + 2.0).toFixed(2));
            }

            if (newEnd <= start) {
                newEnd = Number((start + 0.50).toFixed(2));
            }

            const updated = prev.map((s, idx) => {
                if (idx !== segmentIndex) return s;
                return {
                    ...s,
                    endTime: newEnd,
                    words: s.words || []
                };
            });

            return updated;
        });
    };

    const handlePhraseStartClick = (segmentIndex, e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;

        const now = Date.now();
        const last = lastPhraseStartClickTimeRef.current;
        const isQuickDouble = (last.idx === segmentIndex && (now - last.time) < 320) || (e && e.detail >= 2);

        if (isQuickDouble) {
            if (phraseStartClickTimerRef.current) {
                clearTimeout(phraseStartClickTimerRef.current);
                phraseStartClickTimerRef.current = null;
            }
            lastPhraseStartClickTimeRef.current = { idx: -1, time: 0 };
            handleSnapPhraseToPrevious(segmentIndex);
            return;
        }

        lastPhraseStartClickTimeRef.current = { idx: segmentIndex, time: now };

        // Se o áudio NÃO estiver tocando no momento:
        // Clicar em "Início" de uma frase > 0 dá snap com o fim da anterior (cola sem gap)
        // e nunca zera para 0.00s!
        if (!isAnyAudioPlaying) {
            if (segmentIndex > 0) {
                handleSnapPhraseToPrevious(segmentIndex);
            }
            return;
        }

        const instantTime = getActiveAudioTime();
        handleCapturePhraseTime(segmentIndex, 'start', instantTime);
    };

    const handlePhraseEndClick = (segmentIndex, e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;

        const now = Date.now();
        const last = lastPhraseEndClickTimeRef.current;
        const isQuickDouble = (last.idx === segmentIndex && (now - last.time) < 320) || (e && e.detail >= 2);

        if (isQuickDouble) {
            if (phraseEndClickTimerRef.current) {
                clearTimeout(phraseEndClickTimerRef.current);
                phraseEndClickTimerRef.current = null;
            }
            lastPhraseEndClickTimeRef.current = { idx: -1, time: 0 };
            handleSnapPhraseToNext(segmentIndex);
            return;
        }

        lastPhraseEndClickTimeRef.current = { idx: segmentIndex, time: now };

        // Se o áudio NÃO estiver tocando no momento:
        // Clicar em "Fim" cola no início da próxima frase (snap) e nunca pega o fim da música!
        if (!isAnyAudioPlaying) {
            handleSnapPhraseToNext(segmentIndex);
            return;
        }

        const instantTime = getActiveAudioTime();
        handleCapturePhraseTime(segmentIndex, 'end', instantTime);
    };

    const handleSnapWordToPrevious = (segmentIndex, wordIndex, origStartParam = null, origEndParam = null) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;

            const segment = prev[segmentIndex];
            const words = (segment.words || []).map(w => ({ ...w }));
            if (!words[wordIndex]) return prev;

            // Se a palavra estiver congelada, não altera
            if (words[wordIndex].locked) return prev;

            // Determina o valor final da célula (palavra) anterior
            let prevEndTime = null;

            if (wordIndex > 0 && words[wordIndex - 1]) {
                // Célula anterior dentro da mesma frase
                prevEndTime = Number(words[wordIndex - 1].end || 0);
            } else if (segmentIndex > 0 && prev[segmentIndex - 1]) {
                // Primeira célula da frase: obtém o final da última célula da frase anterior (ou endTime da frase anterior)
                const prevSegment = prev[segmentIndex - 1];
                if (prevSegment.words && prevSegment.words.length > 0) {
                    const prevLastWord = prevSegment.words[prevSegment.words.length - 1];
                    prevEndTime = Number(prevLastWord.end || prevSegment.endTime || 0);
                } else {
                    prevEndTime = Number(prevSegment.endTime || 0);
                }
            }

            // Calcula o novo início: valor final da célula anterior + 0.01s
            const newStart = prevEndTime !== null
                ? Number((prevEndTime + 0.01).toFixed(2))
                : 0.00;

            const targetWord = words[wordIndex];
            const baseStart = (origStartParam !== null && origStartParam !== undefined && !isNaN(origStartParam))
                ? origStartParam
                : Number(targetWord.start || 0);
            const baseEnd = (origEndParam !== null && origEndParam !== undefined && !isNaN(origEndParam))
                ? origEndParam
                : Number(targetWord.end || 0);
            const origDur = Math.max(0.10, Number((baseEnd - baseStart).toFixed(2)));

            let newEnd = baseEnd;
            if (newEnd <= newStart) {
                newEnd = Number((newStart + origDur).toFixed(2));
            }

            words[wordIndex] = {
                ...targetWord,
                start: newStart,
                end: newEnd,
                confidence: 1.0,
                userAdjusted: true
            };

            // Ajuste em cascata para as palavras seguintes da mesma frase, caso haja sobreposição
            let currentEnd = newEnd;
            for (let k = wordIndex + 1; k < words.length; k++) {
                const dur = Math.max(0.05, Number((words[k].end - words[k].start).toFixed(2)));
                if (words[k].start < currentEnd) {
                    words[k].start = Number(currentEnd.toFixed(2));
                    words[k].end = Number((words[k].start + dur).toFixed(2));
                    words[k].confidence = 1.0;
                    words[k].userAdjusted = true;
                }
                currentEnd = words[k].end;
            }

            // Garante que o intervalo da frase cubra as palavras ajustadas
            const calculatedEnd = words[words.length - 1].end;
            let updatedStartTime = Number(segment.startTime || 0);
            if (wordIndex === 0) {
                updatedStartTime = newStart;
            } else if (newStart < updatedStartTime) {
                updatedStartTime = newStart;
            }
            const updatedEndTime = Math.max(Number(segment.endTime || 0), calculatedEnd);

            const updated = prev.map((s, idx) => {
                if (idx !== segmentIndex) return s;
                return {
                    ...s,
                    startTime: Number(updatedStartTime.toFixed(2)),
                    endTime: Number(updatedEndTime.toFixed(2)),
                    words,
                    confidence: 1.0,
                    userAdjusted: true,
                    text: getSegmentLyricsText({ ...s, words })
                };
            });

            return updated;
        });
    };

    const handleWordStartClick = (segmentIndex, wordIndex, e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;

        const seg = transcriptionDataRef.current?.[segmentIndex] || transcriptionData?.[segmentIndex];
        const word = seg?.words?.[wordIndex];
        if (word && word.locked) return;

        const now = Date.now();
        const last = lastWordStartClickTimeRef.current;
        const isQuickDouble = (last.sIdx === segmentIndex && last.wIdx === wordIndex && (now - last.time) < 320) || (e && e.detail >= 2);

        if (isQuickDouble) {
            if (wordStartClickTimerRef.current) {
                clearTimeout(wordStartClickTimerRef.current);
                wordStartClickTimerRef.current = null;
            }
            const origStart = last.origStart;
            const origEnd = last.origEnd;
            lastWordStartClickTimeRef.current = { sIdx: -1, wIdx: -1, time: 0, origStart: 0, origEnd: 0 };
            handleSnapWordToPrevious(segmentIndex, wordIndex, origStart, origEnd);
            return;
        }

        lastWordStartClickTimeRef.current = {
            sIdx: segmentIndex,
            wIdx: wordIndex,
            time: now,
            origStart: word ? word.start : 0,
            origEnd: word ? word.end : 0
        };

        // Se o áudio NÃO estiver tocando no momento:
        // Clicar em "Início" de uma palavra cola na anterior (snap) e nunca zera para 0.00s!
        if (!isAnyAudioPlaying) {
            handleSnapWordToPrevious(segmentIndex, wordIndex, word ? word.start : 0, word ? word.end : 0);
            return;
        }

        const instantTime = getActiveAudioTime();
        handleCaptureWordTime(segmentIndex, wordIndex, 'start', instantTime);
    };

    const handleSnapWordToNext = (segmentIndex, wordIndex) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;

            const segment = prev[segmentIndex];
            const words = (segment.words || []).map(w => ({ ...w }));
            if (!words[wordIndex]) return prev;
            if (words[wordIndex].locked) return prev;

            const targetWord = words[wordIndex];
            const curStart = Number(targetWord.start || 0);
            let targetEndTime;

            if (wordIndex < words.length - 1 && words[wordIndex + 1]) {
                // Há uma próxima palavra nesta mesma frase: cola no início dela (-0.01s)
                const nextWordStart = Number(words[wordIndex + 1].start || 0);
                targetEndTime = Number((nextWordStart - 0.01).toFixed(2));
            } else {
                // É a última palavra da frase: cola exatamente no fim da frase aberta (segment.endTime)
                targetEndTime = Number(Number(segment.endTime || (curStart + 1.0)).toFixed(2));
            }

            if (targetEndTime <= curStart) {
                targetEndTime = Number((curStart + 0.10).toFixed(2));
            }

            words[wordIndex] = {
                ...targetWord,
                end: targetEndTime,
                confidence: 1.0,
                userAdjusted: true
            };

            let updatedEndTime = Number(segment.endTime || 0);
            if (wordIndex === words.length - 1 && targetEndTime > updatedEndTime) {
                updatedEndTime = targetEndTime;
            }

            const updated = prev.map((s, idx) => {
                if (idx !== segmentIndex) return s;
                return {
                    ...s,
                    endTime: Number(updatedEndTime.toFixed(2)),
                    words,
                    confidence: 1.0,
                    userAdjusted: true,
                    text: getSegmentLyricsText({ ...s, words })
                };
            });

            return updated;
        });
    };

    const handleWordEndClick = (segmentIndex, wordIndex, e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;

        const seg = transcriptionDataRef.current?.[segmentIndex] || transcriptionData?.[segmentIndex];
        const word = seg?.words?.[wordIndex];
        if (word && word.locked) return;

        const now = Date.now();
        const last = lastWordEndClickTimeRef.current;
        const isQuickDouble = (last.sIdx === segmentIndex && last.wIdx === wordIndex && (now - last.time) < 320) || (e && e.detail >= 2);

        if (isQuickDouble) {
            if (wordEndClickTimerRef.current) {
                clearTimeout(wordEndClickTimerRef.current);
                wordEndClickTimerRef.current = null;
            }
            lastWordEndClickTimeRef.current = { sIdx: -1, wIdx: -1, time: 0 };
            handleSnapWordToNext(segmentIndex, wordIndex);
            return;
        }

        lastWordEndClickTimeRef.current = {
            sIdx: segmentIndex,
            wIdx: wordIndex,
            time: now
        };

        // Se o áudio NÃO estiver tocando no momento:
        // Clicar em "Fim" de uma palavra cola na próxima / fim da frase (snap) e nunca pega o fim da música!
        if (!isAnyAudioPlaying) {
            handleSnapWordToNext(segmentIndex, wordIndex);
            return;
        }

        const instantTime = getActiveAudioTime();
        handleCaptureWordTime(segmentIndex, wordIndex, 'end', instantTime);
    };

    const handleCaptureWordTime = (segmentIndex, wordIndex, type, customTime = null) => {
        if (playingId === `phrase-${segmentIndex}` || playingId === `s-phrase-${segmentIndex}`) return;
        const capturedTime = (customTime !== null && customTime !== undefined && !isNaN(customTime))
            ? Number(Number(customTime).toFixed(2))
            : getActiveAudioTime();

        // Se o áudio NÃO estiver tocando no momento:
        if (!isAnyAudioPlaying) {
            if (type === 'start') {
                handleSnapWordToPrevious(segmentIndex, wordIndex);
            } else if (type === 'end') {
                handleSnapWordToNext(segmentIndex, wordIndex);
            }
            return;
        }

        if (capturedTime <= 0.05 && type === 'start') {
            handleSnapWordToPrevious(segmentIndex, wordIndex);
            return;
        }

        setTranscriptionData(prev => {
            if (!prev || !prev[segmentIndex]) return prev;
            const segment = prev[segmentIndex];
            const words = (segment.words || []).map(w => ({ ...w }));
            if (!words[wordIndex]) return prev;

            // Se a palavra estiver congelada, não permite capturar tempo!
            if (words[wordIndex].locked) return prev;

            const prevSeg = segmentIndex > 0 ? prev[segmentIndex - 1] : null;
            const minSegStart = segmentIndex > 0 && prevSeg
                ? Number((Number(prevSeg.endTime || 0) + 0.01).toFixed(2))
                : 0.00;
            const Tmin = Math.max(minSegStart, Number(segment.startTime || 0));
            const Tmax = Number(segment.endTime || (Tmin + 5));

            let curStart = Number(words[wordIndex].start || 0);
            let curEnd = Number(words[wordIndex].end || 0);

            if (type === 'start') {
                const minAllowedWordStart = wordIndex > 0 && words[wordIndex - 1]
                    ? Number((Number(words[wordIndex - 1].end || 0) + 0.01).toFixed(2))
                    : Tmin;
                curStart = Number(Math.max(minAllowedWordStart, Math.min(capturedTime, Tmax - 0.01)).toFixed(2));
                if (curEnd <= curStart) {
                    curEnd = Number((curStart + 0.10).toFixed(2));
                }
            } else if (type === 'end') {
                const maxAllowedWordEnd = (wordIndex < words.length - 1 && words[wordIndex + 1])
                    ? Number((Number(words[wordIndex + 1].start || 0) - 0.01).toFixed(2))
                    : Tmax;
                curEnd = Number(Math.max(curStart + 0.01, Math.min(capturedTime, maxAllowedWordEnd)).toFixed(2));
            }

            words[wordIndex] = {
                ...words[wordIndex],
                start: curStart,
                end: curEnd,
                confidence: 1.0,
                userAdjusted: true
            };

            let currentEnd = curEnd;
            for (let k = wordIndex + 1; k < words.length; k++) {
                const dur = Math.max(0.01, words[k].end - words[k].start);
                if (words[k].start < currentEnd) {
                    words[k].start = Number(currentEnd.toFixed(2));
                    words[k].end = Number((words[k].start + dur).toFixed(2));
                    words[k].confidence = 1.0;
                    words[k].userAdjusted = true;
                }
                currentEnd = words[k].end;
            }

            const calculatedEnd = words[words.length - 1].end;
            let updatedStartTime = Number(segment.startTime || 0);
            if (wordIndex === 0 && curStart < updatedStartTime) {
                updatedStartTime = curStart;
            }
            const updatedEndTime = Math.max(Number(segment.endTime || 0), calculatedEnd);

            const updated = prev.map((s, idx) => {
                if (idx !== segmentIndex) return s;
                return {
                    ...s,
                    startTime: Number(updatedStartTime.toFixed(2)),
                    endTime: Number(updatedEndTime.toFixed(2)),
                    words,
                    confidence: 1.0,
                    userAdjusted: true,
                    text: getSegmentLyricsText({ ...s, words })
                };
            });
            return updated;
        });
    };

    const handleNormalizeLyrics = () => {
        const currentText = data.lyrics || (transcriptionData ? transcriptionData.map(s => s.text.trim()).join(' ') : '');
        if (!currentText || !currentText.trim()) {
            Swal.fire({
                icon: 'info',
                title: 'Letra Vazia',
                text: 'Não há texto de letra para normatizar.',
                confirmButtonColor: '#6366f1'
            });
            return;
        }

        const normalized = normalizeLyricsByUppercase(currentText, data?.title, data?.composers);
        setData('lyrics', normalized);

        handleAutoSave({
            ...dataRef.current,
            lyrics: normalized
        });

        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Letra normatizada!',
            text: 'Notações removidas, refrão repetido e quebras aplicadas com sucesso.',
            showConfirmButton: false,
            timer: 2500,
            timerProgressBar: true
        });
    };

    const handleUpdateFullLyrics = (fullText) => {
        setData('lyrics', fullText);
    };

    const handleUpdateSegment = (index, newText) => {
        setTranscriptionData(prev => {
            if (!prev) return prev;
            const updated = prev.map((segment, sIdx) => {
                if (sIdx !== index) return segment;
                return { ...segment, text: newText };
            });
            return updated;
        });
    };

    const runTechnicalValidation = useCallback(async (internalSlot, file, options = {}) => {
        setAnalyzing(prev => ({ ...prev, [internalSlot]: true }));
        setUploadProgress(prev => ({ ...prev, [internalSlot]: 0 }));
        setValidation(prev => ({ ...prev, [internalSlot]: { status: 'loading', results: null } }));

        const currentData = dataRef.current;

        try {
            const results = await AudioValidator.analyze(file, internalSlot, currentData.is_instrumental);
            
            // Validar via motor de transcrição (Oráculo IA) apenas para o slot 'playback' ou quando a música for declarada instrumental.
            // Para 'audio' (Guia Produzida) e 'preGuia', a transcrição de voz/letra é feita pela auto-transcrição.
            // Se o usuário selecionou apenas ajustes de edição (skipTranscription), pula também a chamada do Oráculo.
            const needsPlaybackOracle = !options?.skipTranscription && ((internalSlot === 'playback') || currentData.is_instrumental);

            if (results.passed && needsPlaybackOracle) {
                console.log(`[Análise IA - ${internalSlot}] Análise espectral passou. Chamando verificação de voz...`);

                // Ler duração total do arquivo localmente pelo navegador
                let audioDurationSeconds = null;
                try {
                    const objectUrl = URL.createObjectURL(file);
                    await new Promise((resolve) => {
                        const tempAudio = new Audio(objectUrl);
                        tempAudio.onloadedmetadata = () => {
                            audioDurationSeconds = tempAudio.duration;
                            URL.revokeObjectURL(objectUrl);
                            resolve();
                        };
                        tempAudio.onerror = () => { URL.revokeObjectURL(objectUrl); resolve(); };
                    });
                } catch (_) { /* silencioso: fallback no backend */ }

                const formData = new FormData();
                formData.append('audio', file);
                if (audioDurationSeconds && audioDurationSeconds > 0) {
                    formData.append('audio_duration', audioDurationSeconds);
                }

                try {
                    const oracleResponse = await axios.post('/escritorio-virtual/musicas/validate-playback-oracle', formData, {
                        headers: { 
                            'Content-Type': 'multipart/form-data',
                            'X-No-Loader': 'true'
                        },
                        timeout: 300000, // 5 minutos — AssemblyAI pode levar alguns minutos
                        onUploadProgress: (progressEvent) => {
                            if (progressEvent.total) {
                                const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                                setUploadProgress(prev => ({ ...prev, [internalSlot]: percent }));
                            }
                        }
                    });

                    const oracleData = oracleResponse.data;

                    if (oracleData.success) {
                        if (currentData.is_instrumental) {
                            if (oracleData.hasVoice) {
                                results.passed = false;
                                let errorMessage = `Análise: Voz/Letra detectada no áudio: "${oracleData.transcript}". Como a obra foi declarada como instrumental, este arquivo não deve conter voz.`;
                                if (internalSlot === 'playback') {
                                    errorMessage = `Análise: Voz/Letra detectada no áudio: "${oracleData.transcript}". O playback deve ser estritamente instrumental.`;
                                } else if (internalSlot === 'preGuia') {
                                    errorMessage = `Análise: Voz/Letra detectada no áudio: "${oracleData.transcript}". Como a obra foi declarada como instrumental, a Pré-guia não deve conter voz.`;
                                } else if (internalSlot === 'audio') {
                                    errorMessage = `Análise: Voz/Letra detectada no áudio: "${oracleData.transcript}". Como a obra foi declarada como instrumental, a Guia Produzida não deve conter voz.`;
                                }
                                results.reasons.push(errorMessage);
                                results.metrics.aiLabel = "VOZ";
                            }
                        } else {
                            if (internalSlot === 'playback') {
                                if (oracleData.hasVoice) {
                                    results.passed = false;
                                    results.reasons.push(
                                        `Análise: Voz/Letra detectada no áudio: "${oracleData.transcript}". O playback deve ser estritamente instrumental.`
                                    );
                                    results.metrics.aiLabel = "VOZ";
                                }
                            }
                        }
                    }
                } catch (oracleError) {
                    console.error(`[Análise IA - ${internalSlot}] Erro ou timeout na API para o slot [${internalSlot}]. Mantendo validação espectral local:`, oracleError);
                }
            }
            // Comparação de Duração entre Pré-guia e Guia Produzida
            const currentValidation = validationRef.current;
            const durPre = internalSlot === 'preGuia' ? results.duration : currentValidation.preGuia?.results?.duration;
            const durAud = internalSlot === 'audio' ? results.duration : currentValidation.audio?.results?.duration;
            
            let durationMismatch = false;
            if (durPre && durAud && results.passed) {
                if (durAud < durPre - 5) {
                    durationMismatch = true;
                    results.passed = false;
                    results.reasons.push("Mesmo com mudanças de andamento uma guia produzida não pode ter mais do que 5 segundos a menos do que um pré-guia.");
                    
                    Swal.fire({
                        icon: 'error',
                        title: 'Diferença de Duração',
                        text: 'Mesmo com mudanças de andamento uma guia produzida não pode ter mais do que 5 segundos a menos do que um pré-guia.',
                        confirmButtonColor: '#ef4444'
                    });
                }
            }

            // Se passou na validação técnica e vai rodar transcrição de similaridade,
            // manter o slot como 'loading' para não piscar verde antes do resultado final.
            const willTranscribe = !options?.skipTranscription && (internalSlot === 'audio' || internalSlot === 'preGuia') && results.passed && !currentData.is_instrumental;
            
            setValidation(prev => {
                const next = {
                    ...prev,
                    [internalSlot]: { 
                        status: willTranscribe ? 'loading' : (results.passed ? 'success' : 'error'), 
                        results 
                    }
                };
                if (durationMismatch) {
                    const otherSlot = internalSlot === 'audio' ? 'preGuia' : 'audio';
                    next[otherSlot] = {
                        status: 'error',
                        results: {
                            passed: false,
                            reasons: ["Mesmo com mudanças de andamento uma guia produzida não pode ter mais do que 5 segundos a menos do que um pré-guia."]
                        }
                    };
                }
                return next;
            });

            // Se detectou clipping/saturação, abre o modal de validação técnica com atalho de redirecionamento
            if (!results.passed && results.reasons?.some(r => 
                r.toLowerCase().includes('clipping') || 
                r.toLowerCase().includes('0db') || 
                r.toLowerCase().includes('saturação') || 
                r.toLowerCase().includes('saturacao')
            )) {
                setTimeout(() => showTechRejection(internalSlot, results), 300);
            }

            // Se o usuário solicitou apenas a troca de arquivo (mesmo áudio com ajustes de edição):
            // Persiste o novo arquivo diretamente sem reprocessar IA nem sobrescrever letras/sincronizações
            if (options?.skipTranscription && results.passed) {
                const fileField = internalSlot === 'audio' ? 'audio_file' : (internalSlot === 'preGuia' ? 'pre_guia_file' : 'playback_file');
                const currentValidationState = {
                    ...validationRef.current,
                    [internalSlot]: { status: 'success', results }
                };
                handleAutoSave({
                    ...dataRef.current,
                    [fileField]: file,
                    _forceFiles: [fileField],
                    _validationState: currentValidationState
                });

                const Toast = Swal.mixin({
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3500,
                    timerProgressBar: true,
                });
                Toast.fire({
                    icon: 'success',
                    title: 'Áudio substituído com sucesso! Letra e sincronizações mantidas.'
                });
            }

            // Auto-transcrição premium iniciada após validação de áudio bem-sucedida
            if (willTranscribe) {
                const isValidationOnly = (internalSlot === 'preGuia' && currentData.track_type === 'produzida');
                console.log(`[Auto Transcribe] Slot [${internalSlot}] validado com sucesso. Disparando transcrição (somente validação: ${isValidationOnly}) de forma assíncrona...`);
                const showAlert = (internalSlot === 'audio'); // somente Guia Produzida exibe o alerta de conclusão
                handleTranscribe(file, isValidationOnly, showAlert);

                // ⏱️ Timeout de segurança: se após 45s o slot ainda estiver em 'loading',
                // libera o fluxo para que o usuário não fique bloqueado indefinidamente.
                if (isValidationOnly) {
                    setTimeout(() => {
                        setValidation(prev => {
                            if (prev[internalSlot]?.status === 'loading') {
                                console.warn(`[Safety Timeout] Slot [${internalSlot}] ainda em 'loading' após 45s. Liberando com fallback gracioso.`);
                                return {
                                    ...prev,
                                    [internalSlot]: {
                                        status: 'success',
                                        results: { ...prev[internalSlot]?.results, passed: true, reasons: [] }
                                    }
                                };
                            }
                            return prev;
                        });
                    }, 45000);
                }
            }
        } catch (error) {
            console.error('Erro na análise técnica do áudio:', error);
            const specificReason = error?.message || 'Falha técnica ao processar o áudio. Verifique se o arquivo está íntegro e em um formato suportado (.mp3, .wav, .m4a).';
            setValidation(prev => ({ 
                ...prev, 
                [internalSlot]: { 
                    status: 'error', 
                    results: { passed: false, reasons: [specificReason] } 
                } 
            }));
        } finally {
            setAnalyzing(prev => ({ ...prev, [internalSlot]: false }));
            setUploadProgress(prev => ({ ...prev, [internalSlot]: 0 }));
        }
    }, [handleTranscribe, handleAutoSave]);

    const showTechRejection = (slot, overrideResults = null) => {
        const v = overrideResults ? { results: overrideResults } : validation[slot];
        if (!v || !v.results || v.results.passed) return;

        if (v.results.reasons?.[0]?.includes('refletindo')) {
            const containment = checkPreGuiaContainment(preGuiaTranscript, data.lyrics);
            showLyricsComparisonModal(preGuiaTranscript, data.lyrics, containment.ratio * 100);
            return;
        }

        const isClippingError = v.results.reasons?.some(r => 
            r.toLowerCase().includes('clipping') || 
            r.toLowerCase().includes('0db') || 
            r.toLowerCase().includes('saturação') || 
            r.toLowerCase().includes('saturacao')
        );

        Swal.fire({
            title: 'Validação Técnica',
            html: `
                <div class="text-left space-y-4">
                    <p class="text-sm text-slate-500 mb-4">Seu arquivo não atende aos requisitos mínimos:</p>
                    ${v.results.reasons.map(r => `
                        <div class="flex items-start gap-4 bg-rose-50 p-5 rounded-[24px] border border-rose-100 mb-3 animate-in slide-in-from-left-4 duration-300">
                            <div class="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center flex-shrink-0 text-[10px] shadow-lg shadow-rose-100">
                                <i class="fas fa-times-circle"></i>
                            </div>
                            <span class="text-xs font-bold text-rose-900 leading-relaxed">${r}</span>
                        </div>
                    `).join('')}
                    <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-6 px-1">
                        ${isClippingError 
                            ? 'Clique abaixo para abrir o Detector de Clipping e normalizar o áudio.' 
                            : 'Por favor, ajuste o arquivo e tente novamente.'}
                    </p>
                </div>
            `,
            confirmButtonText: isClippingError ? 'Ir para Detector de Clipping' : 'Entendi, Vou Ajustar',
            confirmButtonColor: '#6366f1',
            showCancelButton: isClippingError,
            cancelButtonText: 'Permanecer aqui',
            cancelButtonColor: '#94a3b8',
            customClass: {
                popup: 'rounded-[40px]',
                confirmButton: 'rounded-2xl px-8 py-4 font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100',
                cancelButton: 'rounded-2xl px-6 py-4 font-black text-xs uppercase tracking-widest'
            }
        }).then((result) => {
            if (isClippingError && result.isConfirmed) {
                window.location.href = '/escritorio-virtual/detector-clipping';
            }
        });
    };

    const isAllValid = () => {
        return ['licensing', 'basic', 'authorship', 'audio', 'design'].every(section => isSectionComplete(section));
    };

    const getDisplayFileName = (fileData, field) => {
        if (fileData instanceof File) return fileData.name;
        if (localOriginalNames[field]) return localOriginalNames[field];
        if (typeof fileData === 'string') {
            if (music?.metadata?.original_names?.[field]) {
                return music.metadata.original_names[field];
            }
            const parts = fileData.split('/');
            return parts[parts.length - 1];
        }
        return 'Arquivo salvo no servidor';
    };

    const toggleTempGenre = (sub) => {
        setAddedGenreGroups(prev => {
            const targetParentId = sub.parent_id;
            const groupExists = prev.some(g => g.parent.id == targetParentId);
            return prev.map(group => {
                const isTarget = groupExists 
                    ? (group.parent.id == targetParentId) 
                    : (prev.length === 1 || group === prev[0]);
                if (isTarget) {
                    const exists = group.subgenres.some(s => s.id === sub.id);
                    const newSubs = exists
                        ? group.subgenres.filter(s => s.id !== sub.id)
                        : [...group.subgenres, { id: sub.id, name: sub.name }];
                    return { ...group, subgenres: newSubs };
                }
                return group;
            });
        });
        setActiveSubIndex(-1);
    };

    const removeParentCategory = (parentId) => {
        setAddedGenreGroups(prev => prev.filter(g => String(g.parent.id) !== String(parentId)));
        setActiveParentIndex(-1);
        setActiveSubIndex(-1);
    };

    // Observar visibilidade do cabeçalho para o indicador flutuante
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => setHeaderIsVisible(entry.isIntersecting),
            { threshold: 0, rootMargin: '-75px 0px 0px 0px' } // 75px é a altura do Header do layout
        );

        if (headerRef.current) {
            observer.observe(headerRef.current);
        }

        return () => observer.disconnect();
    }, []);

    const addComposer = () => {
        if (data.composers.length >= 10) return;
        setData('composers', [...data.composers, { name: '', share: 0 }]);
    };

    const removeComposer = (index) => {
        const newComposers = data.composers.filter((_, i) => i !== index);
        setData('composers', newComposers);
    };

    const updateComposer = (index, field, value) => {
        const newComposers = [...data.composers];
        newComposers[index][field] = value;
        setData('composers', newComposers);
    };

    const toggleSection = (section, skipLyricsNotice = false) => {
        const order = ['licensing', 'basic', 'authorship', 'audio', 'design'];
        const sectionIdx = order.indexOf(section);
        
        // Impedir abertura amigável se a anterior não estiver pronta
        if (sectionIdx > 0) {
            const prevSection = order[sectionIdx - 1];
            if (!isSectionComplete(prevSection)) {
                Swal.fire({
                    title: 'Etapa Bloqueada',
                    text: 'Para poder acessar essa etapa, é necessário concluir a anterior.',
                    icon: 'info',
                    confirmButtonText: 'Entendi'
                });
                return;
            }
        }

        if (section === 'design' && activeSection === 'audio' && !skipLyricsNotice && shouldShowLyricsNotice()) {
            setIsValidateLyricsModalOpen(true);
            return;
        }

        const nextSection = activeSection === section ? null : section;
        setActiveSection(nextSection);
        if (nextSection) {
            scrollToSection(nextSection);
        }
    };

    const renderTimingDrawerContent = (sIdx, isModal = false) => {
        if (!transcriptionData || !transcriptionData[sIdx]) return null;
        const segment = transcriptionData[sIdx];
        const phraseDuration = Math.max(0.1, Number((segment.endTime - segment.startTime).toFixed(2)));
        const isThisPhrasePlaying = (playingId === `phrase-${sIdx}`) || (playingId === `s-phrase-${sIdx}`);

        return (
            <div className={
                isModal 
                    ? "flex flex-col h-full min-h-0 overflow-hidden select-none" 
                    : "mt-4 pt-4 border-t border-slate-200/80 bg-white p-3.5 sm:p-5 rounded-2xl border border-indigo-100 shadow-sm space-y-4 animate-fadeIn"
            }>
                {/* Header da Gaveta / Modal */}
                <div className={`flex flex-col md:flex-row md:items-center justify-between gap-3 ${isModal ? 'pb-3 border-b border-slate-100 shrink-0 mb-3' : ''}`}>
                    <div className="flex items-center gap-3 min-w-0">
                        {/* Botão de Play da Frase (visível somente quando maximizado para executar todas as palavras sucessivamente) */}
                        {isModal && (() => {
                            const prevSeg = sIdx > 0 ? transcriptionData[sIdx - 1] : null;
                            const minValidStart = sIdx > 0 && prevSeg ? Number((Number(prevSeg.endTime) + 0.01).toFixed(2)) : 0;
                            let segStart = Math.max(0, Number(segment.startTime ?? 0));
                            if (sIdx > 0 && segStart <= 0.05 && minValidStart > 0) {
                                segStart = minValidStart;
                            }
                            const rawEnd = Number(segment.endTime);
                            const lastWordEnd = (segment.words && segment.words.length > 0)
                                ? Number(segment.words[segment.words.length - 1]?.end)
                                : null;
                            const segEnd = (isFinite(rawEnd) && rawEnd > segStart)
                                ? rawEnd
                                : (lastWordEnd && lastWordEnd > segStart ? lastWordEnd : segStart + 3);

                            return (
                                <button
                                    type="button"
                                    onClick={() => playAudioSegment(segStart, segEnd, `phrase-${sIdx}`)}
                                    className={`h-10 px-3.5 sm:px-4 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-md active:scale-95 shrink-0 ${
                                        isThisPhrasePlaying 
                                            ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-200 ring-2 ring-rose-300 animate-pulse' 
                                            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200 hover:shadow-lg'
                                    }`}
                                    title={isThisPhrasePlaying ? "Pausar reprodução da frase" : "Executar todas as palavras uma atrás da outra"}
                                >
                                    <i className={`fas ${isThisPhrasePlaying ? 'fa-pause' : 'fa-play'} text-xs ${!isThisPhrasePlaying ? 'ml-0.5' : ''}`}></i>
                                    <span className="whitespace-nowrap">{isThisPhrasePlaying ? 'Pausar' : 'Executar Palavras'}</span>
                                </button>
                            );
                        })()}

                        <div className="min-w-0">
                            {(() => {
                                const prevSegment = sIdx > 0 ? transcriptionData[sIdx - 1] : null;
                                const segSync = getSegmentSyncStatus(segment, prevSegment);
                                const desyncedWordsCount = (segment.words || []).filter((w, wIdx) => {
                                    const pw = segment.words[wIdx - 1];
                                    const nw = segment.words[wIdx + 1];
                                    return getWordSyncDetails(w, pw, segment, nw).isDesynced;
                                }).length;

                                return (
                                    <>
                                        <div className="flex flex-col gap-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                {isModal && (
                                                    <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 font-mono font-black text-xs shrink-0">
                                                        Frase #{sIdx + 1}
                                                    </span>
                                                )}
                                                <h6 className={`${isModal ? 'text-sm sm:text-base' : 'text-xs'} font-black text-slate-800 uppercase tracking-tight flex items-center gap-2 truncate`}>
                                                    <i className="fas fa-sliders-h text-indigo-500"></i>
                                                    Ajuste de Sincronia da Pronúncia ({isModal ? `Duração: ${phraseDuration}s` : `Frase: ${phraseDuration}s`})
                                                </h6>
                                                {!isModal && (
                                                    <button
                                                        type="button"
                                                        disabled={isThisPhrasePlaying}
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (isThisPhrasePlaying) return;
                                                            setPrecisionTimingSegmentIndex(sIdx);
                                                        }}
                                                        className={`px-2 py-0.5 rounded-lg bg-cyan-50 hover:bg-cyan-600 text-cyan-700 hover:text-white border border-cyan-200/80 font-black text-[9px] uppercase tracking-wider flex items-center gap-1 transition-all ${
                                                            isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer active:scale-95 shadow-2xs'
                                                        }`}
                                                        title="Abrir Waveform com delimitadores de início e fim para posicionamento de alta precisão"
                                                    >
                                                        <i className="fas fa-crosshairs text-[8px]"></i>
                                                        <span>Precisão</span>
                                                    </button>
                                                )}
                                            </div>

                                            {isModal && (
                                                segSync.isDesynced ? (
                                                    <div className="flex items-center gap-2 flex-wrap mt-0.5">
                                                        <span
                                                            className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 font-bold text-[10px] uppercase tracking-wider shadow-2xs flex items-center gap-1.5 shrink-0"
                                                            title={`Problemas detectados:\n• ${segSync.issues.join('\n• ')}`}
                                                        >
                                                            <i className="fas fa-triangle-exclamation text-[10px] text-amber-600"></i>
                                                            <span>Dissincronizada ({segSync.issues[0]})</span>
                                                        </span>

                                                        {desyncedWordsCount > 0 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleJumpToNextModalWord(sIdx)}
                                                                className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[10px] uppercase tracking-wider shadow-xs flex items-center gap-1 shrink-0 transition-all cursor-pointer active:scale-95 animate-pulse"
                                                                title="Clique para rolar até a próxima palavra dissincronizada nesta frase"
                                                            >
                                                                <i className="fas fa-arrow-down text-[9px]"></i>
                                                                <span>Ver Palavra ({desyncedWordsCount})</span>
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => handleConfirmAllWordsInPhrase(sIdx)}
                                                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] uppercase tracking-wider shadow-xs flex items-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95"
                                                            title="Confirmar que as palavras desta frase já foram ajustadas e remover alertas de baixa confiança"
                                                        >
                                                            <i className="fas fa-check text-[9px]"></i>
                                                            <span>Confirmar Ajustes da Frase</span>
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] uppercase tracking-wider shadow-2xs flex items-center gap-1.5 shrink-0 select-none">
                                                            <i className="fas fa-check text-[10px] text-emerald-600"></i>
                                                            <span>Todas as Palavras Sincronizadas</span>
                                                        </span>
                                                    </div>
                                                )
                                            )}

                                            {isModal && isThisPhrasePlaying && (
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-300 font-bold text-[10px] uppercase tracking-wider shadow-2xs flex items-center gap-1.5 shrink-0 select-none animate-pulse">
                                                        <i className="fas fa-lock text-[10px] text-amber-600"></i>
                                                        <span>Reproduzindo Frase — Ajustes bloqueados até o término ou pausa</span>
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </>
                                );
                            })()}
                            <p className={`${isModal ? 'text-xs' : 'text-[10px]'} text-slate-400 font-medium mt-0.5 truncate`}>
                                O ajuste é restrito a este intervalo ({new Date(segment.startTime * 1000).toISOString().substr(14, 5)} a {new Date(segment.endTime * 1000).toISOString().substr(14, 5)}) e não afeta frases futuras.
                            </p>

                            {/* Controles de Início e Fim da Frase no Modal Maximizado */}
                            {isModal && (
                                <div className="flex items-center gap-2 flex-wrap mt-2 select-none">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 shrink-0">
                                        Tempo da Frase:
                                    </span>
                                    <div className="flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-xl border border-slate-200/90 shadow-2xs">
                                        <button
                                            type="button"
                                            disabled={isThisPhrasePlaying}
                                            onClick={(e) => !isThisPhrasePlaying && handlePhraseStartClick(sIdx, e)}
                                            onDoubleClick={(e) => {
                                                if (isThisPhrasePlaying) return;
                                                if (e && e.preventDefault) e.preventDefault();
                                                lastPhraseStartClickTimeRef.current = { idx: -1, time: 0 };
                                                handleSnapPhraseToPrevious(sIdx);
                                            }}
                                            className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-200/80 transition-all flex items-center gap-1 select-none ${
                                                isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer shadow-2xs active:scale-95'
                                            }`}
                                            title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Clique: captura tempo atual da música | Duplo clique: cola no final da frase anterior (+0.01s)"}
                                        >
                                            <i className="fas fa-crosshairs text-[7px]"></i>
                                            Início
                                        </button>
                                        <HoldStepButton
                                            disabled={isThisPhrasePlaying}
                                            onStep={(step) => handleAdjustSegmentTiming(sIdx, -step, 0)}
                                            onRelease={() => playSegmentSnippetOnRelease(sIdx)}
                                            className="w-5 h-5 rounded bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs flex items-center justify-center border border-slate-200/60 shadow-xs"
                                            title="Adiantar início da frase (-0.01s)"
                                        >
                                            -
                                        </HoldStepButton>
                                        <span className="text-[9px] font-mono tabular-nums font-black text-slate-700 w-[48px] text-center inline-block shrink-0 select-none">
                                            {segment.startTime.toFixed(2)}s
                                        </span>
                                        <HoldStepButton
                                            disabled={isThisPhrasePlaying}
                                            onStep={(step) => handleAdjustSegmentTiming(sIdx, step, 0)}
                                            onRelease={() => playSegmentSnippetOnRelease(sIdx)}
                                            className="w-5 h-5 rounded bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs flex items-center justify-center border border-slate-200/60 shadow-xs"
                                            title="Atrasar início da frase (+0.01s)"
                                        >
                                            +
                                        </HoldStepButton>
                                    </div>

                                    <div className="flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded-xl border border-slate-200/90 shadow-2xs">
                                        <button
                                            type="button"
                                            disabled={isThisPhrasePlaying}
                                            onClick={(e) => !isThisPhrasePlaying && handlePhraseEndClick(sIdx, e)}
                                            onDoubleClick={(e) => {
                                                if (isThisPhrasePlaying) return;
                                                if (e && e.preventDefault) e.preventDefault();
                                                lastPhraseEndClickTimeRef.current = { idx: -1, time: 0 };
                                                handleSnapPhraseToNext(sIdx);
                                            }}
                                            className={`text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-200/80 transition-all flex items-center gap-1 select-none ${
                                                isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer shadow-2xs active:scale-95'
                                            }`}
                                            title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Clique: captura tempo atual da música | Duplo clique: cola no início da próxima frase (-0.01s)"}
                                        >
                                            <i className="fas fa-crosshairs text-[7px]"></i>
                                            Fim
                                        </button>
                                        <HoldStepButton
                                            disabled={isThisPhrasePlaying}
                                            onStep={(step) => handleAdjustSegmentTiming(sIdx, 0, -step)}
                                            onRelease={() => playSegmentSnippetOnRelease(sIdx)}
                                            className="w-5 h-5 rounded bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs flex items-center justify-center border border-slate-200/60 shadow-xs"
                                            title="Encurtar fim da frase (-0.01s)"
                                        >
                                            -
                                        </HoldStepButton>
                                        <span className="text-[9px] font-mono tabular-nums font-black text-slate-700 w-[48px] text-center inline-block shrink-0 select-none">
                                            {segment.endTime.toFixed(2)}s
                                        </span>
                                        <HoldStepButton
                                            disabled={isThisPhrasePlaying}
                                            onStep={(step) => handleAdjustSegmentTiming(sIdx, 0, step)}
                                            onRelease={() => playSegmentSnippetOnRelease(sIdx)}
                                            className="w-5 h-5 rounded bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs flex items-center justify-center border border-slate-200/60 shadow-xs"
                                            title="Esticar fim da frase (+0.01s)"
                                        >
                                            +
                                        </HoldStepButton>
                                    </div>

                                    {/* Botão de Posicionamento Preciso na Waveform */}
                                    <button
                                        type="button"
                                        disabled={isThisPhrasePlaying}
                                        onClick={() => {
                                            if (isThisPhrasePlaying) return;
                                            setPrecisionTimingSegmentIndex(sIdx);
                                        }}
                                        className={`flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-indigo-700 hover:from-cyan-500 hover:to-indigo-600 text-white font-black text-[9px] uppercase tracking-wider shadow-xs hover:shadow-md transition-all select-none ${
                                            isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer active:scale-95'
                                        }`}
                                        title="Abrir Waveform com delimitadores de início e fim para posicionamento de precisão do trecho"
                                    >
                                        <i className="fas fa-crosshairs text-[10px] text-cyan-200"></i>
                                        <span>Precisão Waveform</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col items-start md:items-end gap-1.5 shrink-0">
                        {/* Linha 1: Botão de Transcrição + Concluir / Fechar */}
                        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                            <button
                                type="button"
                                disabled={isThisPhrasePlaying}
                                onClick={() => !isThisPhrasePlaying && handleDistributePhraseByTranscription(sIdx)}
                                className={`px-3 py-1.5 rounded-xl text-[9px] font-bold uppercase tracking-wider bg-white hover:bg-indigo-600 text-indigo-700 hover:text-white border border-slate-200/90 shadow-2xs transition-all flex items-center gap-1.5 whitespace-nowrap ${
                                    isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer active:scale-95'
                                }`}
                                title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Aplicar as durações originais da transcrição em JSON nesta frase"}
                            >
                                <i className="fas fa-file-lines text-[9px] text-indigo-500"></i>
                                <span>Transcrição</span>
                            </button>

                            {/* Botão de Fechar / Concluir */}
                            <div className="flex items-center gap-1.5 ml-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleConfirmAllWordsInPhrase(sIdx);
                                        setMaximizedTimingSegment(null);
                                    }}
                                    className="px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white border border-indigo-600 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm hover:shadow whitespace-nowrap shrink-0"
                                    title="Concluir e salvar ajustes da frase"
                                >
                                    <i className="fas fa-check text-[10px]"></i>
                                    <span>Concluir</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMaximizedTimingSegment(null)}
                                    className="w-7 h-7 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                    title="Fechar (Esc)"
                                >
                                    <i className="fas fa-times text-xs"></i>
                                </button>
                            </div>
                        </div>

                        {/* Linha 2 (Abaixo): Botões de Congelar Tudo e Descongelar Tudo */}
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={isThisPhrasePlaying}
                                onClick={() => !isThisPhrasePlaying && handleFreezeAllWords(sIdx)}
                                className={`px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider bg-sky-50 hover:bg-sky-600 text-sky-600 hover:text-white border border-sky-200 transition-all flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0 ${
                                    isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                                }`}
                                title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Congelar a duração de todas as palavras desta frase para proteger seus tempos"}
                            >
                                <i className="fas fa-snowflake text-[9px]"></i>
                                <span className="whitespace-nowrap">Congelar Tudo</span>
                            </button>

                            <button
                                type="button"
                                disabled={isThisPhrasePlaying}
                                onClick={() => !isThisPhrasePlaying && handleUnfreezeAllWords(sIdx)}
                                className={`px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider bg-slate-50 hover:bg-slate-200 text-slate-600 border border-slate-200 transition-all flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0 ${
                                    isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                                }`}
                                title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Descongelar todas as palavras para permitir reajustes livres"}
                            >
                                <i className="fas fa-snowflake text-[9px] text-slate-400"></i>
                                <span className="whitespace-nowrap">Descongelar Tudo</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Barra de Seleção de Modos de Visualização para Validação */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 shrink-0">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                            <i className="fas fa-sliders text-indigo-500"></i>
                            Modo Visual de Ajuste:
                        </span>
                        <div className="inline-flex rounded-xl p-0.5 bg-slate-100 border border-slate-200 shadow-2xs">
                            <button
                                type="button"
                                onClick={() => setTimingTimelineMode('both')}
                                className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                                    timingTimelineMode === 'both' 
                                        ? 'bg-white text-indigo-700 shadow-xs' 
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Exibir as duas opções uma abaixo da outra para comparação direta"
                            >
                                <i className="fas fa-layer-group text-indigo-500"></i>
                                <span>Exibir Ambas (Comparar)</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setTimingTimelineMode('waveform')}
                                className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                                    timingTimelineMode === 'waveform' 
                                        ? 'bg-slate-900 text-white shadow-xs' 
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Exibir apenas a nova opção com onda sonora e blocos coloridos"
                            >
                                <i className="fas fa-wave-square text-cyan-400"></i>
                                <span>Opção 2: Waveform (Nova)</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setTimingTimelineMode('classic')}
                                className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                                    timingTimelineMode === 'classic' 
                                        ? 'bg-white text-indigo-700 shadow-xs' 
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                                title="Exibir apenas a barra clássica de arrastar"
                            >
                                <i className="fas fa-bars-staggered text-slate-500"></i>
                                <span>Opção 1: Barras</span>
                            </button>
                        </div>
                    </div>

                    <div className="text-[10px] font-mono text-slate-400">
                        {timingTimelineMode === 'both' ? 'Comparando Opção 1 e Opção 2 simultaneamente' : (timingTimelineMode === 'waveform' ? 'Exibindo Opção 2 (Waveform)' : 'Exibindo Opção 1 (Barras Tradicionais)')}
                    </div>
                </div>

                {/* Opção 1: Linha do Tempo Visual Interativa das Palavras (Arrastável / Redimensionável Tradicional) */}
                {(timingTimelineMode === 'classic' || timingTimelineMode === 'both') && (
                    <div className={`shrink-0 ${isModal ? 'mb-3' : 'mb-2'}`}>
                        {timingTimelineMode === 'both' && (
                            <div className="flex items-center gap-1.5 text-[9px] font-black uppercase text-indigo-700 mb-1 px-1">
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 border border-indigo-200">Opção 1</span>
                                <span>Componente de Barras Tradicionais (Arrastar e Soltar)</span>
                            </div>
                        )}
                        <InteractiveWordsTimeline
                            sIdx={sIdx}
                            segment={segment}
                            playingId={playingId}
                            isAnyAudioPlaying={isAnyAudioPlaying}
                            currentPlaybackTime={currentPlaybackTime}
                            onUpdateWordDivider={handleUpdateWordDivider}
                            playAudioSegment={playAudioSegment}
                            getWordSyncDetails={getWordSyncDetails}
                            disabled={isThisPhrasePlaying}
                        />
                    </div>
                )}

                {/* Opção 2: Subtitle Timeline com Waveform e Blocos Coloridos (Estilo Edição Ultra Rápida) */}
                {(timingTimelineMode === 'waveform' || timingTimelineMode === 'both') && (
                    <div className={`shrink-0 ${isModal ? 'mb-4' : 'mb-3'}`}>
                        {timingTimelineMode === 'both' && (
                            <div className="flex items-center gap-1.5 text-[9px] font-black uppercase text-cyan-600 mb-1.5 px-1">
                                <span className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-700">Opção 2 (Nova)</span>
                                <span>Subtitle Timeline com Onda Sonora e Blocos Coloridos</span>
                            </div>
                        )}
                        <WaveformWordsTimeline
                            sIdx={sIdx}
                            segment={segment}
                            playingId={playingId}
                            isAnyAudioPlaying={isAnyAudioPlaying}
                            currentPlaybackTime={currentPlaybackTime}
                            setCurrentPlaybackTime={setCurrentPlaybackTime}
                            onUpdateWordDivider={handleUpdateWordDivider}
                            onUpdateWordText={handleUpdateWord}
                            onDeleteWord={handleDeleteWord}
                            onAddWord={handleAddWord}
                            playAudioSegment={playAudioSegment}
                            getWordSyncDetails={getWordSyncDetails}
                            getDecodedAudioBuffer={getDecodedAudioBuffer}
                            disabled={isThisPhrasePlaying}
                        />
                    </div>
                )}

                {/* Linhas de cada palavra para ajuste fino com botões -0.1s / +0.1s (Oculto na Opção 2 Waveform) */}
                {timingTimelineMode !== 'waveform' && (
                    <div className={
                        isModal 
                            ? "space-y-2 flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-2" 
                            : "space-y-2 max-h-[300px] overflow-y-auto custom-scrollbar pr-1"
                    }>
                    {/* Botão Redondo para Adicionar Célula no Início das Células */}
                    <div className="relative flex items-center justify-center py-1 group/insert-first">
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                            <div className="w-full border-t border-dashed border-slate-200 group-hover/insert-first:border-emerald-300 transition-colors"></div>
                        </div>
                        <button
                            type="button"
                            disabled={isThisPhrasePlaying}
                            onClick={() => !isThisPhrasePlaying && handleAddWord(sIdx, -1)}
                            className={`relative z-10 w-7 h-7 rounded-full bg-white hover:bg-emerald-600 text-emerald-600 hover:text-white border-2 border-emerald-300 hover:border-emerald-600 shadow-sm flex items-center justify-center transition-all text-xs group-hover/insert-first:shadow-md ${
                                isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer hover:scale-110 active:scale-95'
                            }`}
                            title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Adicionar célula no início da frase (+2s)"}
                        >
                            <i className="fas fa-plus text-[9px]"></i>
                        </button>
                    </div>

                    {segment.words.map((word, wIdx) => {
                        const prevWord = segment.words[wIdx - 1];
                        const nextWord = segment.words[wIdx + 1];
                        const wordSync = getWordSyncDetails(word, prevWord, segment, nextWord);
                        const isWordPlaying = (playingId === `word-${sIdx}-${wIdx}`) || (isAnyAudioPlaying && (currentPlaybackTime >= (word.start - 0.05)) && (currentPlaybackTime <= (word.end + 0.05)));
                        const dur = Math.max(0.1, Number((word.end - word.start).toFixed(2)));
                        return (
                            <div 
                                key={wIdx} 
                                id={`modal-word-row-${sIdx}-${wIdx}`}
                                className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-2 rounded-xl border transition-all ${
                                    isWordPlaying
                                        ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-100 shadow-sm'
                                        : (word.locked 
                                            ? 'bg-sky-50/40 border-sky-200/80 hover:border-sky-300' 
                                            : (wordSync.isDesynced
                                                ? 'bg-amber-50/70 border-amber-300 hover:border-amber-400 ring-1 ring-amber-200/70 shadow-xs'
                                                : 'bg-slate-50 border-slate-100 hover:border-indigo-200'))
                                }`}
                            >
                                {/* Texto da Palavra */}
                                <div className="flex items-center gap-1.5 min-w-[150px] flex-1 sm:flex-initial">
                                    <span 
                                        className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1 rounded-md font-mono font-black text-[9px] shrink-0 border ${
                                            wordSync.isDesynced 
                                                ? 'bg-amber-500 text-white border-amber-600 shadow-xs' 
                                                : 'bg-slate-200/80 text-slate-700 border-slate-300/80'
                                        }`} 
                                        title={wordSync.isDesynced ? `Palavra #${wIdx + 1} - ${wordSync.issue}` : `Palavra #${wIdx + 1}`}
                                    >
                                        #{wIdx + 1}
                                    </span>

                                    {/* Botão Quadrado com Ícone de Floco de Neve para Congelar Duração */}
                                    <button
                                        type="button"
                                        disabled={isThisPhrasePlaying}
                                        onClick={() => !isThisPhrasePlaying && handleToggleWordLock(sIdx, wIdx)}
                                        className={`w-6 h-6 rounded-md flex items-center justify-center transition-all shrink-0 border ${
                                            isThisPhrasePlaying 
                                                ? 'opacity-40 cursor-not-allowed pointer-events-none' 
                                                : (word.locked 
                                                    ? 'bg-sky-600 text-white border-sky-700 shadow-xs scale-105 cursor-pointer' 
                                                    : 'bg-sky-50 hover:bg-sky-100 text-sky-400 hover:text-sky-600 border-sky-200 cursor-pointer')
                                        }`}
                                        title={word.locked ? "Duração Congelada ❄️ (clique para descongelar)" : "Congelar Duração Desta Palavra ❄️"}
                                    >
                                        <i className="fas fa-snowflake text-[9px]"></i>
                                    </button>

                                    <button 
                                        type="button" 
                                        disabled={isThisPhrasePlaying}
                                        onClick={() => !isThisPhrasePlaying && playAudioSegment(word.start, word.end, `word-${sIdx}-${wIdx}`)}
                                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all shrink-0 ${
                                            isThisPhrasePlaying 
                                                ? 'opacity-40 cursor-not-allowed pointer-events-none' 
                                                : (isWordPlaying ? 'bg-indigo-600 text-white' : 'bg-white text-blue-600 hover:bg-indigo-600 hover:text-white border border-blue-100 cursor-pointer')
                                        }`}
                                        title={isWordPlaying ? "Pausar" : "Ouvir"}
                                    >
                                        <i className={`fas ${isWordPlaying ? 'fa-pause' : 'fa-play'} text-[9px]`}></i>
                                    </button>
                                    <input 
                                        type="text"
                                        value={word.text || ''}
                                        disabled={isThisPhrasePlaying}
                                        readOnly={isThisPhrasePlaying}
                                        placeholder={`Palavra ${wIdx + 1}`}
                                        onChange={(e) => !isThisPhrasePlaying && handleUpdateWord(sIdx, wIdx, e.target.value)}
                                        className={`w-28 border rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 outline-none focus:ring-2 placeholder:text-slate-300 placeholder:font-normal transition-all shadow-2xs ${
                                            isThisPhrasePlaying 
                                                ? 'bg-slate-100/70 border-slate-200 opacity-60 cursor-not-allowed'
                                                : (wordSync.isDesynced 
                                                    ? 'bg-amber-50/20 border-amber-300 focus:ring-amber-400' 
                                                    : 'bg-white border-slate-200 focus:ring-indigo-400')
                                        }`}
                                    />

                                    {wordSync.isDesynced && (
                                        <button 
                                            type="button"
                                            disabled={isThisPhrasePlaying}
                                            onClick={() => !isThisPhrasePlaying && handleConfirmWordSync(sIdx, wIdx)}
                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider bg-amber-100 hover:bg-emerald-100 text-amber-800 hover:text-emerald-800 border border-amber-300 hover:border-emerald-300 shadow-2xs shrink-0 cursor-pointer transition-all active:scale-95 group/confirm"
                                            title={wordSync.issue?.includes('Baixa confiança IA') 
                                                ? `⚠️ ${wordSync.issue}. Palavra já ajustada? Clique aqui para confirmar o ajuste e remover o alerta.` 
                                                : `Atenção: ${wordSync.issue}. Clique para confirmar o ajuste.`}
                                        >
                                            <i className="fas fa-triangle-exclamation text-[8px] text-amber-600 group-hover/confirm:hidden"></i>
                                            <i className="fas fa-check text-[8px] text-emerald-600 hidden group-hover/confirm:inline"></i>
                                            <span className="hidden sm:inline group-hover/confirm:hidden">Dissincronizada</span>
                                            <span className="hidden sm:group-hover/confirm:inline">Validar Ajuste</span>
                                        </button>
                                    )}
                                </div>

                                {/* Controles de Início */}
                                <div className="flex items-center gap-1 text-[10px] font-mono select-none">
                                    <button
                                        type="button"
                                        disabled={isThisPhrasePlaying || word.locked}
                                        onClick={(e) => !isThisPhrasePlaying && handleWordStartClick(sIdx, wIdx, e)}
                                        onDoubleClick={(e) => {
                                            if (isThisPhrasePlaying) return;
                                            if (e && e.preventDefault) e.preventDefault();
                                            const orig = lastWordStartClickTimeRef.current;
                                            lastWordStartClickTimeRef.current = { sIdx: -1, wIdx: -1, time: 0, origStart: 0, origEnd: 0 };
                                            handleSnapWordToPrevious(sIdx, wIdx, orig.origStart, orig.origEnd);
                                        }}
                                        className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded transition-colors ${
                                            (isThisPhrasePlaying || word.locked)
                                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed opacity-50 pointer-events-none' 
                                                : (wordSync.isStartIssue 
                                                    ? 'bg-amber-100 hover:bg-amber-600 text-amber-800 hover:text-white cursor-pointer active:scale-95 shadow-2xs border border-amber-300' 
                                                    : 'bg-slate-100 hover:bg-indigo-600 text-slate-600 hover:text-white cursor-pointer active:scale-95 shadow-2xs')
                                        }`}
                                        title={word.locked ? "Palavra congelada ❄️ Descongele para capturar tempo" : (wordSync.isStartIssue ? `Alerta no Início: ${wordSync.issue}` : "Clique: captura tempo atual da música | Duplo clique: cola no final da palavra anterior (+0.01s)")}
                                    >
                                        Início
                                    </button>
                                    <HoldStepButton
                                        disabled={isThisPhrasePlaying || word.locked}
                                        onStep={(step) => handleDeltaWordTiming(sIdx, wIdx, 'start', -step)}
                                        onRelease={() => playWordSnippetOnRelease(sIdx, wIdx)}
                                        className={`w-6 h-6 rounded-md font-black flex items-center justify-center select-none transition-colors ${
                                            (isThisPhrasePlaying || word.locked)
                                                ? 'bg-slate-100 text-slate-300 border border-slate-200 cursor-not-allowed opacity-50'
                                                : 'bg-white hover:bg-indigo-50 active:bg-indigo-100 border border-slate-200 text-slate-600 hover:text-indigo-600 cursor-pointer active:scale-95'
                                        }`}
                                        title={word.locked ? "Palavra congelada ❄️" : "Adiantar início da palavra (-0.01s)"}
                                    >
                                        -
                                    </HoldStepButton>
                                    <span className={`w-12 text-center font-bold px-1.5 py-0.5 rounded border ${
                                        word.locked 
                                            ? 'bg-sky-50 text-sky-800 border-sky-200' 
                                            : (wordSync.isStartIssue
                                                ? 'bg-amber-50 text-amber-900 border-amber-300 ring-1 ring-amber-200 font-black'
                                                : 'bg-white text-slate-700 border-slate-200')
                                    }`} title={wordSync.isStartIssue ? wordSync.issue : undefined}>
                                        {word.start.toFixed(2)}s
                                    </span>
                                    <HoldStepButton
                                        disabled={isThisPhrasePlaying || word.locked}
                                        onStep={(step) => handleDeltaWordTiming(sIdx, wIdx, 'start', step)}
                                        onRelease={() => playWordSnippetOnRelease(sIdx, wIdx)}
                                        className={`w-6 h-6 rounded-md font-black flex items-center justify-center select-none transition-colors ${
                                            (isThisPhrasePlaying || word.locked)
                                                ? 'bg-slate-100 text-slate-300 border border-slate-200 cursor-not-allowed opacity-50'
                                                : 'bg-white hover:bg-indigo-50 active:bg-indigo-100 border border-slate-200 text-slate-600 hover:text-indigo-600 cursor-pointer active:scale-95'
                                        }`}
                                        title={word.locked ? "Palavra congelada ❄️" : "Atrasar início da palavra (+0.01s)"}
                                    >
                                        +
                                    </HoldStepButton>
                                </div>

                                {/* Controles de Fim */}
                                <div className="flex items-center gap-1 text-[10px] font-mono select-none">
                                    <button
                                        type="button"
                                        disabled={isThisPhrasePlaying || word.locked}
                                        onClick={(e) => !isThisPhrasePlaying && handleWordEndClick(sIdx, wIdx, e)}
                                        onDoubleClick={(e) => {
                                            if (isThisPhrasePlaying || word.locked) return;
                                            if (e && e.preventDefault) e.preventDefault();
                                            lastWordEndClickTimeRef.current = { sIdx: -1, wIdx: -1, time: 0 };
                                            handleSnapWordToNext(sIdx, wIdx);
                                        }}
                                        className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded transition-colors ${
                                            (isThisPhrasePlaying || word.locked)
                                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed opacity-50 pointer-events-none' 
                                                : (wordSync.isEndIssue
                                                    ? 'bg-amber-100 hover:bg-amber-600 text-amber-800 hover:text-white cursor-pointer active:scale-95 shadow-2xs border border-amber-300'
                                                    : 'bg-slate-100 hover:bg-indigo-600 text-slate-600 hover:text-white cursor-pointer active:scale-95 shadow-2xs')
                                        }`}
                                        title={word.locked ? "Palavra congelada ❄️ Descongele para capturar tempo" : (wordSync.isEndIssue ? `Alerta no Fim: ${wordSync.issue}` : "Clique: captura tempo atual da música | Duplo clique: cola no início da próxima palavra ou no final do trecho aberto")}
                                    >
                                        Fim
                                    </button>
                                    <HoldStepButton
                                        disabled={isThisPhrasePlaying || word.locked}
                                        onStep={(step) => handleDeltaWordTiming(sIdx, wIdx, 'end', -step)}
                                        onRelease={() => playWordSnippetOnRelease(sIdx, wIdx)}
                                        className={`w-6 h-6 rounded-md font-black flex items-center justify-center select-none transition-colors ${
                                            (isThisPhrasePlaying || word.locked)
                                                ? 'bg-slate-100 text-slate-300 border border-slate-200 cursor-not-allowed opacity-50'
                                                : 'bg-white hover:bg-indigo-50 active:bg-indigo-100 border border-slate-200 text-slate-600 hover:text-indigo-600 cursor-pointer active:scale-95'
                                        }`}
                                        title={word.locked ? "Palavra congelada ❄️" : "Encurtar fim da palavra (-0.01s)"}
                                    >
                                        -
                                    </HoldStepButton>
                                    <span className={`w-12 text-center font-bold px-1.5 py-0.5 rounded border ${
                                        word.locked 
                                            ? 'bg-sky-50 text-sky-800 border-sky-200' 
                                            : (wordSync.isEndIssue
                                                ? 'bg-amber-50 text-amber-900 border-amber-300 ring-1 ring-amber-200 font-black'
                                                : 'bg-white text-slate-700 border-slate-200')
                                    }`} title={wordSync.isEndIssue ? wordSync.issue : undefined}>
                                        {word.end.toFixed(2)}s
                                    </span>
                                    <HoldStepButton
                                        disabled={isThisPhrasePlaying || word.locked}
                                        onStep={(step) => handleDeltaWordTiming(sIdx, wIdx, 'end', step)}
                                        onRelease={() => playWordSnippetOnRelease(sIdx, wIdx)}
                                        className={`w-6 h-6 rounded-md font-black flex items-center justify-center select-none transition-colors ${
                                            (isThisPhrasePlaying || word.locked)
                                                ? 'bg-slate-100 text-slate-300 border border-slate-200 cursor-not-allowed opacity-50'
                                                : 'bg-white hover:bg-indigo-50 active:bg-indigo-100 border border-slate-200 text-slate-600 hover:text-indigo-600 cursor-pointer active:scale-95'
                                        }`}
                                        title={word.locked ? "Palavra congelada ❄️" : "Esticar fim da palavra (+0.01s)"}
                                    >
                                        +
                                    </HoldStepButton>
                                </div>

                                {/* Duração & Ações */}
                                <div className="flex items-center gap-2">
                                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                                        word.locked
                                            ? 'bg-sky-100 text-sky-800 border-sky-300 shadow-2xs'
                                            : (wordSync.isDesynced
                                                ? 'bg-amber-100 text-amber-800 border-amber-300 font-black shadow-2xs'
                                                : 'bg-indigo-50 text-indigo-600 border-indigo-100')
                                    }`} title={wordSync.isDesynced ? `Alerta: ${wordSync.issue}` : undefined}>
                                        {word.locked && <i className="fas fa-snowflake text-[8px] text-sky-500"></i>}
                                        {wordSync.isDesynced && !word.locked && <i className="fas fa-triangle-exclamation text-[8px] text-amber-600"></i>}
                                        <span>{dur.toFixed(2)}s</span>
                                    </span>
                                    {wordSync.isDesynced && (
                                        <button
                                            type="button"
                                            disabled={isThisPhrasePlaying}
                                            onClick={() => !isThisPhrasePlaying && handleConfirmWordSync(sIdx, wIdx)}
                                            className={`w-6 h-6 rounded-md bg-white hover:bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center transition-colors cursor-pointer shadow-2xs active:scale-95 ${
                                                isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''
                                            }`}
                                            title="Confirmar ajuste desta palavra (validar duração / remover aviso de dissincronia)"
                                        >
                                            <i className="fas fa-check text-[9px]"></i>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        disabled={isThisPhrasePlaying}
                                        onClick={() => !isThisPhrasePlaying && handleAddWord(sIdx, wIdx)}
                                        className={`w-6 h-6 rounded-md bg-white hover:bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center ${
                                            isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                                        }`}
                                        title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Inserir palavra após esta"}
                                    >
                                        <i className="fas fa-plus text-[8px]"></i>
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isThisPhrasePlaying}
                                        onClick={() => !isThisPhrasePlaying && handleDeleteWord(sIdx, wIdx)}
                                        className={`w-6 h-6 rounded-md bg-white hover:bg-rose-50 text-rose-500 border border-rose-100 flex items-center justify-center ${
                                            isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                                        }`}
                                        title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Excluir palavra"}
                                    >
                                        <i className="fas fa-trash-alt text-[8px]"></i>
                                    </button>
                                </div>
                            </div>
                        );
                    })}

                    {/* Botão Redondo para Adicionar Célula no Final das Células */}
                    <div className="relative flex items-center justify-center py-1 group/insert-last">
                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                            <div className="w-full border-t border-dashed border-slate-200 group-hover/insert-last:border-emerald-300 transition-colors"></div>
                        </div>
                        <button
                            type="button"
                            disabled={isThisPhrasePlaying}
                            onClick={() => !isThisPhrasePlaying && handleAddWord(sIdx, null)}
                            className={`relative z-10 w-7 h-7 rounded-full bg-white hover:bg-emerald-600 text-emerald-600 hover:text-white border-2 border-emerald-300 hover:border-emerald-600 shadow-sm flex items-center justify-center transition-all text-xs group-hover/insert-last:shadow-md ${
                                isThisPhrasePlaying ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer hover:scale-110 active:scale-95'
                            }`}
                            title={isThisPhrasePlaying ? "Ajuste bloqueado durante a reprodução" : "Adicionar célula no final da frase"}
                        >
                            <i className="fas fa-plus text-[9px]"></i>
                        </button>
                    </div>
                </div>
                )}
            </div>
        );
    };

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header={false}
            fullWidth={isExpanded}
            guidelinesConfig={music?.accepted_guidelines ? null : safeSettings}
        >
            <Head title="Cadastrar Nova Obra" />
                        

            <div className={`${isExpanded ? 'w-full max-w-full' : 'max-w-4xl mx-auto'} py-4 sm:py-8 px-2 sm:px-0 w-full min-w-0 transition-all duration-300`}>
                {/*
                  * PLAYERS PERSISTENTES - Sempre no DOM para evitar reset de posição.
                  * São gerenciados por useEffect e refs; nunca desmontados.
                  * Usamos dimensionamento nulo e position absolute em vez de display:none (hidden)
                  * para garantir que o navegador faça o preload="auto" e dispare metadados.
                  */}
                <div className="absolute w-0 h-0 overflow-hidden opacity-0 pointer-events-none">
                    <audio ref={preGuiaRef} id="player-preGuia" preload="auto" />
                    <audio ref={playbackRef} id="player-playback" preload="auto" />
                    <audio ref={audioRef} id="player-audio" preload="auto" />
                </div>

                {/* Header Navigation */}
                {/* Floating Auto-Save Indicator (Top Center) */}
                {!headerIsVisible && (
                    <div className="fixed top-[85px] left-1/2 -translate-x-1/2 z-[40] pointer-events-none animate-in fade-in slide-in-from-top-4 duration-300 flex items-center gap-2">
                        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 shadow-xl pointer-events-auto">
                            {saveStatus === 'error' ? (
                                <>
                                    <div className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0"></div>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-rose-500 font-bold">Erro ao salvar</span>
                                </>
                            ) : (
                                <>
                                    <span className="relative flex h-2.5 w-2.5 items-center justify-center flex-shrink-0">
                                        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                    </span>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-800">Salvamento Automático</span>
                                </>
                            )}
                        </div>

                        {/* Botão de alternância flutuante */}
                        <button
                            type="button"
                            onClick={toggleExpanded}
                            className={`pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full backdrop-blur-md text-[10px] font-black uppercase tracking-wider border shadow-xl transition-all duration-300 active:scale-95 cursor-pointer ${
                                isExpanded
                                    ? 'bg-indigo-600/95 text-white border-indigo-500 shadow-indigo-500/20'
                                    : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white'
                            }`}
                            title={isExpanded ? 'Alternar para Edição Normal' : 'Alternar para Edição Ampliada'}
                        >
                            <i className={`fas ${isExpanded ? 'fa-compress-alt' : 'fa-expand-alt'}`}></i>
                            <span>{isExpanded ? 'edição normal' : 'edição ampliada'}</span>
                        </button>
                    </div>
                )}

                <div ref={headerRef} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-10 overflow-visible">
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1 flex-wrap">
                        <Link 
                            href="/escritorio-virtual?v=musicas" 
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-all shadow-sm flex-shrink-0"
                        >
                            <i className="fas fa-arrow-left text-base sm:text-lg"></i>
                        </Link>
                        <div className="animate-in slide-in-from-left-4 duration-500 min-w-0 flex items-center gap-3 sm:gap-4 flex-wrap">
                            <h2 className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight leading-tight truncate">
                                {music?.id ? 'Editar Obra' : 'Cadastrar Obra'}
                            </h2>

                            {/* Botão Edição Ampliada / Edição Normal */}
                            <button
                                type="button"
                                onClick={toggleExpanded}
                                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold transition-all duration-300 shadow-sm border active:scale-95 cursor-pointer shrink-0 select-none ${
                                    isExpanded
                                        ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700 shadow-indigo-200 ring-2 ring-indigo-200/50'
                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-900'
                                }`}
                                title={isExpanded ? 'Alternar para Edição Normal' : 'Alternar para Edição Ampliada'}
                            >
                                <i className={`fas ${isExpanded ? 'fa-compress-alt text-indigo-200' : 'fa-expand-alt text-indigo-500'} text-xs sm:text-sm transition-transform duration-300`}></i>
                                <span>{isExpanded ? 'edição normal' : 'edição ampliada'}</span>
                            </button>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0 self-start sm:self-center">
                        {/* Indicador de Auto-Save compacto e estável */}
                        <div className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-100 shadow-sm transition-all duration-300 text-center whitespace-nowrap">
                            {saveStatus === 'error' ? (
                                <>
                                    <div className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0"></div>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-rose-500 font-bold">Erro</span>
                                </>
                            ) : (
                                <>
                                    <span className="relative flex h-2.5 w-2.5 items-center justify-center flex-shrink-0">
                                        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping"></span>
                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                    </span>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-700">Salvamento Automático</span>
                                </>
                            )}
                        </div>

                        {/* Shortcut: Continue Editing */}
                        {lastSection && activeSection !== lastSection && (
                            <button
                                type="button"
                                onClick={() => {
                                    setActiveSection(lastSection);
                                    setTimeout(() => {
                                        document.getElementById(`section-${lastSection}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                    }, 300);
                                    setLastSection(null);
                                }}
                                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest border-b-[4px] border-indigo-900 shadow-[0_4px_10px_rgba(79,70,229,0.3)] hover:bg-indigo-500 hover:border-b-[2px] hover:translate-y-[2px] active:border-b-0 active:translate-y-[4px] active:shadow-none transition-all flex items-center gap-2 animate-in fade-in slide-in-from-right-4 duration-500 group"
                            >
                                <i className="fas fa-history text-[8px] group-hover:-rotate-45 transition-transform duration-300"></i>
                                Continuar na aba {lastSection === 'basic' ? 'Básica' : lastSection === 'authorship' ? 'Autoria' : lastSection === 'audio' ? 'Upload' : 'Design'}
                            </button>
                        )}
                    </div>
                </div>

                {music?.status === 'rejected' && parsedMetadata?.rejection_reason && (
                    <div className="mb-8 p-6 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-4">
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-rose-500 shadow-sm shrink-0">
                            <i className="fas fa-exclamation-triangle text-xl"></i>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-rose-800 font-bold text-lg mb-1">Música Rejeitada na Curadoria</h3>
                            <p className="text-rose-700 text-sm mb-3">
                                Sua música foi analisada, mas precisa de algumas correções antes de ser publicada. Leia o motivo abaixo e ajuste os dados da obra.
                            </p>
                            <div className="bg-white p-4 rounded-xl border border-rose-100 shadow-inner">
                                <span className="block text-xs font-bold text-rose-400 uppercase tracking-wider mb-2">Motivo da Rejeição:</span>
                                <p className="text-gray-700 font-medium text-sm whitespace-pre-wrap">{parsedMetadata.rejection_reason}</p>
                            </div>
                        </div>
                    </div>
                )}

                <form 
                    onSubmit={submit} 
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
                            e.preventDefault();
                        }
                    }}
                    className="space-y-6 pb-32"
                    lang="pt-BR"
                >
                    {/* Sessão 0: Licenciamento Exclusivo */}
                    <div id="section-licensing" style={{ scrollMarginTop: '100px' }} className={`bg-white rounded-[40px] shadow-sm border transition-all duration-500 ${activeSection === 'licensing' ? 'border-rose-100 ring-4 ring-rose-50/50 opacity-100' : 'border-slate-100 opacity-60 grayscale-[30%] hover:opacity-100'}`}>
                        <div 
                            className="p-4 sm:p-8 flex items-center justify-between cursor-pointer hover:bg-slate-50/5 transition-colors"
                            onClick={() => toggleSection('licensing')}
                        >
                            <div className="flex items-center gap-3 sm:gap-5 min-w-0 flex-1">
                                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl sm:rounded-3xl flex-shrink-0 flex items-center justify-center text-xl sm:text-2xl transition-all duration-500 ${isSectionComplete('licensing') ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200' : (activeSection === 'licensing' ? 'bg-rose-500 text-white shadow-xl shadow-rose-200 rotate-3' : 'bg-slate-50 text-slate-400')}`}>
                                    <i className={`fas ${isSectionComplete('licensing') ? 'fa-check' : 'fa-file-signature'}`}></i>
                                </div>
                                <div className="text-left min-w-0 flex-1">
                                    <h3 className="text-base sm:text-xl font-bold text-slate-800 leading-tight flex items-center gap-2 flex-wrap min-w-0">
                                        <span>Licenciamento Exclusivo</span>
                                        {isSectionComplete('licensing') && <span className="text-[9px] bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full font-black uppercase tracking-widest shrink-0">Validado</span>}
                                    </h3>
                                    <p className="text-[10px] sm:text-xs text-slate-400 font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] mt-1 truncate">Declaração de Vigência</p>
                                </div>
                            </div>
                            <i className={`fas fa-chevron-down transition-transform duration-500 shrink-0 ml-2 ${activeSection === 'licensing' ? 'rotate-180 text-rose-500' : 'text-slate-300'}`}></i>
                        </div>

                        {activeSection === 'licensing' && (
                            <div className="p-4 sm:p-8 pt-0 border-t border-slate-50 animate-in fade-in slide-in-from-top-4 duration-500">
                                <div className="mt-8 space-y-6">
                                    <div className="bg-rose-50 p-4 sm:p-6 rounded-2xl sm:rounded-[32px] border border-rose-100">
                                        <h4 className="text-rose-800 font-bold text-sm sm:text-lg mb-2 flex items-start sm:items-center gap-2.5">
                                            <i className="fas fa-exclamation-triangle text-rose-500 bg-[#ffdddd] p-2 sm:p-[12px] text-sm sm:text-[29px] rounded-lg sm:rounded-[10px] shrink-0 mt-0.5 sm:mt-0"></i>
                                            <span>Existe algum licenciamento exclusivo vigente para essa música feita por fora da gestão da plataforma?</span>
                                        </h4>
                                        <p className="text-rose-700 text-xs sm:text-sm leading-relaxed text-left sm:text-justify mb-4 sm:mb-6 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                            Você compositor, é responsável
                                            {!isLicensingTextExpanded && (
                                                <button
                                                    type="button"
                                                    onClick={() => setIsLicensingTextExpanded(true)}
                                                    className="inline text-rose-900 font-extrabold underline hover:text-black ml-1 text-xs sm:hidden cursor-pointer bg-transparent border-0 p-0"
                                                >
                                                    [leia mais...]
                                                </button>
                                            )}
                                            <span className={isLicensingTextExpanded ? 'inline' : 'hidden sm:inline'}>
                                                {' '}a qualquer tempo em informar na plataforma que sua música está com um licenciamento exclusivo vigente fora da gestão da plataforma e informar o período desta vigência, pois a plataforma poderá operar negociações de forma autonôma e legalmente o responsável/artista não poderá arcar com o ônus de uma ação judicial caso exista de um licenciamento exclusivo efetuado por fora da gestão da plataforma que não tenha sido parametrizado pelo compositor responsável.
                                            </span>
                                            {isLicensingTextExpanded && (
                                                <button
                                                    type="button"
                                                    onClick={() => setIsLicensingTextExpanded(false)}
                                                    className="inline text-rose-900 font-extrabold underline hover:text-black ml-1.5 text-xs sm:hidden cursor-pointer bg-transparent border-0 p-0"
                                                >
                                                    [recolher]
                                                </button>
                                            )}
                                        </p>
                                        
                                        <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                                            <label className={`w-full border-2 rounded-2xl p-3 sm:p-4 cursor-pointer transition-all flex items-center justify-center gap-2 sm:gap-3 ${data.has_exclusive_license === false ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-md' : 'border-slate-200 bg-white hover:border-emerald-200 text-slate-700'}`}>
                                                <input 
                                                    type="radio" 
                                                    className="hidden" 
                                                    name="has_exclusive_license" 
                                                    checked={data.has_exclusive_license === false}
                                                    onChange={() => {
                                                        setData(prev => ({...prev, has_exclusive_license: false, exclusive_license_expiration: ''}));
                                                        setLicensingConfirmed(true);
                                                        const storageKey = musicId ? `music_licensing_confirmed_${musicId}` : 'music_licensing_confirmed_new';
                                                        try { localStorage.setItem(storageKey, 'true'); } catch(e) {}
                                                    }}
                                                />
                                                <div className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${data.has_exclusive_license === false ? 'border-emerald-500' : 'border-slate-300'}`}>
                                                    {data.has_exclusive_license === false && <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-emerald-500 rounded-full"></div>}
                                                </div>
                                                <span className="font-bold text-xs sm:text-base whitespace-nowrap">Não, está livre</span>
                                            </label>
                                            
                                            <label className={`w-full border-2 rounded-2xl p-3 sm:p-4 cursor-pointer transition-all flex items-center justify-center gap-2 sm:gap-3 ${data.has_exclusive_license === true ? 'border-rose-500 bg-rose-50 text-rose-700 shadow-md' : 'border-slate-200 bg-white hover:border-rose-200 text-slate-700'}`}>
                                                <input 
                                                    type="radio" 
                                                    className="hidden" 
                                                    name="has_exclusive_license" 
                                                    checked={data.has_exclusive_license === true}
                                                    onChange={() => {
                                                        setData('has_exclusive_license', true);
                                                    }}
                                                />
                                                <div className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${data.has_exclusive_license === true ? 'border-rose-500' : 'border-slate-300'}`}>
                                                    {data.has_exclusive_license === true && <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-rose-500 rounded-full"></div>}
                                                </div>
                                                <span className="font-bold text-xs sm:text-base whitespace-nowrap">Sim, possui</span>
                                            </label>
                                        </div>
                                    </div>

                                    {data.has_exclusive_license === true && (
                                        <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Informe a Vigência / Validade</label>
                                            <div className="relative group max-w-sm">
                                                <input 
                                                    type="date" 
                                                    className="w-full bg-slate-50 border border-slate-100 rounded-3xl p-5 font-bold text-slate-700 focus:outline-none focus:border-rose-500 focus:bg-white transition-all shadow-inner group-hover:border-slate-200"
                                                    value={data.exclusive_license_expiration || ''}
                                                    onChange={e => {
                                                        setData('exclusive_license_expiration', e.target.value);
                                                        if (e.target.value) {
                                                            setLicensingConfirmed(true);
                                                            const storageKey = musicId ? `music_licensing_confirmed_${musicId}` : 'music_licensing_confirmed_new';
                                                            try { localStorage.setItem(storageKey, 'true'); } catch(e) {}
                                                        }
                                                    }}
                                                />
                                                <i className="fas fa-calendar absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none"></i>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="pt-10 flex flex-col sm:flex-row justify-end gap-3">
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            if (data.has_exclusive_license === null) {
                                                Swal.fire({ icon: 'warning', title: 'Atenção', text: 'Responda se existe um licenciamento exclusivo vigente.' });
                                                return;
                                            }
                                            if (data.has_exclusive_license === true && !data.exclusive_license_expiration) {
                                                Swal.fire({ icon: 'warning', title: 'Atenção', text: 'Informe a vigência do licenciamento exclusivo.' });
                                                return;
                                            }
                                            setLicensingConfirmed(true);
                                            const storageKey = musicId ? `music_licensing_confirmed_${musicId}` : 'music_licensing_confirmed_new';
                                            try { localStorage.setItem(storageKey, 'true'); } catch(e) {}
                                            handleAutoSave({ ...dataRef.current, _licensingConfirmed: true });
                                            handleNextSection('licensing');
                                        }}
                                        className={`px-8 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center gap-4 group ${data.has_exclusive_license !== null && (data.has_exclusive_license === false || !!data.exclusive_license_expiration) ? 'bg-rose-500 text-white shadow-xl shadow-rose-100 hover:bg-rose-600 hover:-translate-y-1' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-70'}`}
                                    >
                                        Próxima Etapa: Básica
                                        <i className="fas fa-arrow-right text-[10px] group-hover:translate-x-1 transition-transform"></i>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Sessão 1: Informações Básicas */}
                    <div id="section-basic" style={{ scrollMarginTop: '100px' }} className={`bg-white rounded-[40px] shadow-sm border transition-all duration-500 ${activeSection === 'basic' ? 'border-indigo-100 ring-4 ring-indigo-50/50 opacity-100' : 'border-slate-100 opacity-60 grayscale-[30%] hover:opacity-100'}`}>
                        <div 
                            className="p-4 sm:p-8 flex items-center justify-between cursor-pointer hover:bg-slate-50/5 transition-colors"
                            onClick={() => toggleSection('basic')}
                        >
                            <div className="flex items-center gap-3 sm:gap-5 min-w-0 flex-1">
                                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl sm:rounded-3xl flex-shrink-0 flex items-center justify-center text-xl sm:text-2xl transition-all duration-500 ${isSectionComplete('basic') ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200' : (activeSection === 'basic' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-200 rotate-3' : 'bg-slate-50 text-slate-400')}`}>
                                    <i className={`fas ${isSectionComplete('basic') ? 'fa-check' : 'fa-tag'}`}></i>
                                </div>
                                <div className="text-left min-w-0 flex-1">
                                    <h3 className="text-base sm:text-xl font-bold text-slate-800 leading-tight flex items-center gap-2 flex-wrap min-w-0">
                                        <span>Informações Básicas</span>
                                        {isSectionComplete('basic') && <span className="text-[9px] bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full font-black uppercase tracking-widest shrink-0">Validado</span>}
                                    </h3>
                                    <p className="text-[10px] sm:text-xs text-slate-400 font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] mt-1 truncate">Identidade da Obra</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {music?.id && (music?.change_logs_count > 0 || (music?.change_logs && music.change_logs.length > 0)) && (
                                    <button
                                        type="button"
                                        onClick={(e) => openHistoryModal('dados_basicos', e)}
                                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
                                        title="Ver histórico de alterações de dados básicos"
                                    >
                                        <i className="fas fa-history text-[10px]"></i>
                                        <span className="hidden sm:inline">Histórico</span>
                                    </button>
                                )}
                                <i className={`fas fa-chevron-down transition-transform duration-500 shrink-0 ml-2 ${activeSection === 'basic' ? 'rotate-180 text-indigo-500' : 'text-slate-300'}`}></i>
                            </div>
                        </div>

                        {activeSection === 'basic' && (
                            <div className="p-4 sm:p-8 pt-0 border-t border-slate-50 animate-in fade-in slide-in-from-top-4 duration-500">
                                <div className="grid grid-cols-2 gap-8 mt-8">
                                    {/* Título da Música */}
                                    <div className="col-span-2 md:col-span-1">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Título da Música</label>
                                        <div className="relative group">
                                            <input 
                                                type="text" 
                                                className="w-full bg-slate-50 border border-slate-100 rounded-3xl p-5 font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all shadow-inner group-hover:border-slate-200"
                                                placeholder="Pisa Na Maldade"
                                                value={data.title}
                                                onChange={e => setData('title', e.target.value)}
                                            />
                                            <i className="fas fa-music absolute right-6 top-1/2 -translate-y-1/2 text-slate-300"></i>
                                        </div>
                                        {errors.title && <p className="text-rose-500 text-xs font-bold mt-2 px-1">{errors.title}</p>}
                                    </div>

                                    {/* Já lançou fora da plataforma? */}
                                    <div className="col-span-2 md:col-span-1">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Já lançou fora da plataforma?</label>
                                        <div className="flex items-center gap-6 bg-slate-50 border border-slate-100 rounded-3xl p-3.5 w-full sm:w-[240px] justify-between">
                                            <button 
                                                type="button" 
                                                className="w-10 h-10 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-600 hover:bg-indigo-50 active:scale-95 transition-all shadow-sm cursor-pointer"
                                                onClick={() => setData('external_releases_count', Math.max(0, data.external_releases_count - 1))}
                                            >
                                                <i className="fas fa-minus text-slate-400 text-xs"></i>
                                            </button>
                                            <div className="flex-1 text-center select-none">
                                                <span className="text-2xl font-black text-slate-800 leading-none">{data.external_releases_count}</span>
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">LICENCIAMENTOS</p>
                                            </div>
                                            <button 
                                                type="button" 
                                                className="w-10 h-10 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-600 hover:bg-indigo-50 active:scale-95 transition-all shadow-sm cursor-pointer"
                                                onClick={() => setData('external_releases_count', data.external_releases_count + 1)}
                                            >
                                                <i className="fas fa-plus text-slate-400 text-xs"></i>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Instrumental Switch Box */}
                                    <div className="col-span-2 md:col-span-1 flex flex-col justify-end">
                                        <div className="bg-indigo-50/30 p-5 rounded-3xl border border-indigo-100/50 flex items-center justify-between h-[66px] hover:bg-indigo-50/50 transition-colors">
                                            <div>
                                                <h4 className="font-bold text-indigo-950 mb-0.5 flex items-center gap-2 text-sm">
                                                    🎹 Instrumental?
                                                </h4>
                                                <p className="text-[10px] text-indigo-500/70 font-black uppercase tracking-wider">A obra não possui letra</p>
                                            </div>
                                            <button 
                                                type="button"
                                                onClick={() => setData('is_instrumental', !data.is_instrumental)}
                                                className={`w-14 h-8 rounded-full relative transition-all duration-300 p-1 cursor-pointer ${data.is_instrumental ? 'bg-indigo-600' : 'bg-slate-300'}`}
                                            >
                                                <div className={`w-6 h-6 bg-white rounded-full transition-all duration-300 shadow-sm ${data.is_instrumental ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Voz da Guia */}
                                    {!data.is_instrumental && (
                                        <div className="col-span-2 animate-in fade-in duration-300">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Voz da Guia</label>
                                            <div className="flex flex-wrap gap-2.5 sm:gap-3 items-center">
                                                {vocalGenderConfig.map(option => {
                                                    const isSelected = data.vocal_genders.includes(option.name);
                                                    return (
                                                        <button
                                                            key={option.name}
                                                            type="button"
                                                            title={option.name}
                                                            onClick={() => {
                                                                const newGenders = isSelected 
                                                                    ? data.vocal_genders.filter(g => g !== option.name)
                                                                    : [...data.vocal_genders, option.name];
                                                                setData('vocal_genders', newGenders);
                                                            }}
                                                            className={`h-11 py-2.5 rounded-full text-sm font-bold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer shadow-sm ${
                                                                isSelected 
                                                                    ? 'px-4 sm:px-5 bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                                                                    : 'w-11 px-0 bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800'
                                                            }`}
                                                        >
                                                            <i className={`${option.icon} text-sm shrink-0 ${isSelected ? 'text-white' : 'text-slate-500'}`}></i>
                                                            {isSelected && (
                                                                <span className="animate-in fade-in zoom-in-95 duration-200 whitespace-nowrap">
                                                                    {option.name}
                                                                </span>
                                                            )}
                                                            {isSelected && <i className="fas fa-check text-[10px] ml-0.5 text-indigo-200 shrink-0"></i>}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Pesquisar Gênero */}
                                    <div className="col-span-2 md:col-span-1 relative" ref={dropdownRef}>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block px-1">Pesquisar Gênero</label>
                                        <div className="relative group">
                                            <input 
                                                type="text"
                                                className="w-full bg-slate-50 border border-slate-100 rounded-3xl p-5 font-bold text-slate-700 focus:outline-none focus:border-indigo-500 focus:bg-white transition-all shadow-inner group-hover:border-slate-200"
                                                placeholder="Ex: Gospel, Sertanejo, Reggae..."
                                                value={parentSearch}
                                                onChange={(e) => {
                                                    setParentSearch(e.target.value);
                                                    setShowParentDropdown(true);
                                                    setActiveParentIndex(0);
                                                }}
                                                onFocus={() => {
                                                    setShowParentDropdown(true);
                                                    setActiveParentIndex(0);
                                                }}
                                                onKeyDown={handleParentKeyDown}
                                            />
                                            <i className="fas fa-search absolute right-6 top-1/2 -translate-y-1/2 text-slate-300"></i>
                                        </div>

                                        {showParentDropdown && (
                                            <div className="absolute z-[150] left-0 right-0 mt-2 bg-white rounded-3xl shadow-xl border border-slate-100 max-h-[250px] overflow-y-auto custom-scrollbar animate-in fade-in zoom-in-95 duration-200 dropdown-list">
                                                {filteredParents.length > 0 ? (
                                                    filteredParents.map((cat, idx) => (
                                                        <div 
                                                            key={cat.id}
                                                            className={`p-4 hover:bg-slate-50 cursor-pointer transition-colors flex items-center justify-between group ${activeParentIndex === idx ? 'bg-indigo-50' : ''}`}
                                                            onClick={() => selectParentCategory(cat)}
                                                        >
                                                            <span className={`font-bold ${activeParentIndex === idx ? 'text-indigo-600' : 'text-slate-600'}`}>{cat.name}</span>
                                                            <i className={`fas fa-plus text-xs ${activeParentIndex === idx ? 'text-indigo-600' : 'text-slate-400'}`}></i>
                                                        </div>
                                                    ))
                                                ) : (
                                                    <div className="p-8 text-center text-slate-400 font-medium">Nenhum gênero encontrado.</div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Gênero Principal Section */}
                                {addedGenreGroups.length > 0 && (
                                    <div className="animate-in fade-in slide-in-from-top-2 duration-500 bg-white p-4 sm:p-8 rounded-2xl sm:rounded-[40px] border border-slate-100 mt-8">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-lg shadow-indigo-100/50" style={{ backgroundColor: '#e3e9fd', color: '#4f3af6' }}>
                                                <i className="fas fa-star text-lg"></i>
                                            </div>
                                            <div className="text-left">
                                                <h4 className="text-lg font-bold text-slate-800 leading-tight">
                                                    {addedGenreGroups.length > 1 ? 'Gêneros Principais' : 'Gênero Principal'}
                                                </h4>
                                                <p className="text-xs text-slate-400 font-medium mt-0.5 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>Gêneros selecionados que melhor representam sua obra.</p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-3 items-center mt-6">
                                            {addedGenreGroups.map(group => (
                                                <div key={group.parent.id} className="bg-indigo-50 border border-indigo-200 rounded-2xl px-5 py-3.5 flex items-center gap-3 font-bold text-indigo-600 text-sm shadow-sm select-none animate-in scale-in duration-300">
                                                    <span>{group.parent.name}</span>
                                                    <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px]">
                                                        <i className="fas fa-check"></i>
                                                    </div>
                                                    <button 
                                                        type="button" 
                                                        onClick={() => removeParentCategory(group.parent.id)}
                                                        className="text-xs text-slate-400 hover:text-rose-500 transition-colors ml-1 cursor-pointer"
                                                        title="Remover gênero"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Subgêneros relacionados Section */}
                                {addedGenreGroups.length > 0 && availableSubgenres.length > 0 && (
                                    <div className="animate-in fade-in slide-in-from-top-2 duration-500 bg-white p-[10px] sm:p-8 rounded-2xl sm:rounded-[40px] border border-slate-100 mt-8">
                                        <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
                                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full shrink-0 flex-shrink-0 aspect-square bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-100">
                                                <i className="fas fa-layer-group text-sm sm:text-lg"></i>
                                            </div>
                                            <div className="text-left flex-1 min-w-0">
                                                <h4 className="text-base sm:text-lg font-bold text-slate-800 leading-tight">
                                                    Subgêneros relacionados
                                                </h4>
                                                <p 
                                                    className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5 leading-relaxed text-justify sm:text-left" 
                                                    lang="pt-BR" 
                                                    style={{ 
                                                        hyphens: 'manual', 
                                                        WebkitHyphens: 'manual', 
                                                        msHyphens: 'manual',
                                                        textJustify: 'inter-word' 
                                                    }}
                                                >
                                                    {'Ajude na re\u00ADco\u00ADmen\u00ADda\u00ADção da sua obra se\u00ADle\u00ADci\u00ADo\u00ADnan\u00ADdo va\u00ADri\u00ADa\u00ADções do gê\u00ADne\u00ADro e sub\u00ADgê\u00ADne\u00ADro cor\u00ADre\u00ADta\u00ADmen\u00ADte. (Op\u00ADci\u00ADo\u00ADnal)'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center mb-4 sm:mb-6">
                                            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 bg-slate-50 border border-slate-100 rounded-xl sm:rounded-2xl text-xs font-bold text-slate-600 shadow-sm cursor-default">
                                                <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></span>
                                                <span>{addedGenreGroups.reduce((acc, g) => acc + g.subgenres.length, 0)} selecionados</span>
                                            </div>
                                        </div>

                                        <div className="bg-slate-50/50 p-3 sm:p-6 rounded-xl sm:rounded-[32px] border border-slate-100 space-y-4 sm:space-y-6 min-w-0">
                                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 min-w-0">
                                                <div className="relative flex-1 min-w-0 max-w-full sm:max-w-xs group">
                                                    <input 
                                                        type="text"
                                                        className="w-full bg-white border border-slate-200 rounded-2xl py-3 pl-4 pr-10 font-bold text-xs text-slate-700 placeholder-slate-400 shadow-sm focus:outline-none focus:border-indigo-500 transition-all"
                                                        placeholder="Buscar subgênero..."
                                                        value={subSearch}
                                                        onChange={e => setSubSearch(e.target.value)}
                                                    />
                                                    <i className="fas fa-search absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 text-xs"></i>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                                    <button 
                                                        type="button" 
                                                        onClick={() => { 
                                                            setSubSearch(''); 
                                                            setAddedGenreGroups(prev => prev.map(g => ({ ...g, subgenres: [] })));
                                                        }} 
                                                        className="text-xs text-slate-400 font-bold hover:text-indigo-600 transition-colors flex items-center gap-1.5 ml-2 cursor-pointer"
                                                    >
                                                        <i className="fas fa-undo-alt text-[10px]"></i> Limpar subgêneros
                                                    </button>
                                                </div>
                                            </div>

                                            {loadingSubgenres ? (
                                                <div className="py-10 flex flex-col items-center justify-center text-slate-400 gap-3">
                                                    <i className="fas fa-circle-notch animate-spin text-2xl"></i>
                                                    <span className="text-[10px] font-black uppercase tracking-widest">Carregando variações...</span>
                                                </div>
                                            ) : (
                                                <div className="flex flex-wrap gap-2.5 max-h-[300px] overflow-y-auto custom-scrollbar p-1" ref={subDropdownRef}>
                                                    {filteredSubgenres.length > 0 ? (
                                                        filteredSubgenres.map((sub) => {
                                                            const isSelected = addedGenreGroups.some(g => g.subgenres.some(s => s.id === sub.id));
                                                            const parentName = categories.find(c => c.id == sub.parent_id)?.name;
                                                            return (
                                                                <button
                                                                    key={sub.id}
                                                                    type="button"
                                                                    onClick={() => toggleTempGenre(sub)}
                                                                    className={`px-4 py-2.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer ${isSelected ? 'bg-indigo-50 border border-indigo-200 text-indigo-600 hover:bg-indigo-100' : 'bg-white border border-slate-100 text-slate-500 hover:border-slate-200'}`}
                                                                >
                                                                    <span>{sub.name}</span>
                                                                    {parentName && addedGenreGroups.length > 1 && (
                                                                        <span className="text-[9px] font-semibold opacity-60">({parentName})</span>
                                                                    )}
                                                                    {isSelected ? (
                                                                        <div className="w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[8px] flex-shrink-0">
                                                                            <i className="fas fa-check"></i>
                                                                        </div>
                                                                    ) : (
                                                                        <i className="fas fa-plus text-[10px] text-slate-400 flex-shrink-0"></i>
                                                                    )}
                                                                </button>
                                                            );
                                                        })
                                                    ) : (
                                                        <div className="py-8 text-center text-slate-400 italic text-sm w-full">Nenhum subgênero disponível.</div>
                                                    )}
                                                </div>
                                            )}

                                            <div className="flex items-center gap-3 bg-indigo-50/40 p-4 rounded-2xl border border-indigo-100/30 text-indigo-900 animate-in fade-in duration-300">
                                                <i className="fas fa-info-circle text-indigo-500 shrink-0"></i> 
                                                <span className="text-xs font-bold leading-tight hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>Os subgêneros são opcionais mas servem para melhorar as recomendações e ajudar o artista a encontrar sua música mais facilmente.</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                    
                                    {activeSection === 'basic' && (
                                        <div className="col-span-2 pt-6 flex flex-col sm:flex-row justify-end gap-3">
                                            <button 
                                                type="button"
                                                onClick={() => isSectionComplete('basic', false) && handleNextSection('basic')}
                                                className={`px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-3 ${isSectionComplete('basic') ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700 hover:-translate-y-1' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-70'}`}
                                            >
                                                Próxima Etapa: Autoria
                                                <i className="fas fa-arrow-right text-[10px]"></i>
                                            </button>
                                        </div>
                                    )}
                            </div>
                        )}
                    </div>

                    {/* Sessão 2: Autoria e Participações */}
                    <div id="section-authorship" style={{ scrollMarginTop: '100px' }} className={`bg-white rounded-[40px] shadow-sm border transition-all duration-500 ${activeSection === 'authorship' ? 'border-indigo-100 ring-4 ring-indigo-50/50 opacity-100' : 'border-slate-100 opacity-60 grayscale-[30%] hover:opacity-100'}`}>
                        <div 
                            className="p-4 sm:p-8 flex items-center justify-between cursor-pointer hover:bg-slate-50/5 transition-colors"
                            onClick={() => toggleSection('authorship')}
                        >
                            <div className="flex items-center gap-3 sm:gap-5 min-w-0 flex-1">
                                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl sm:rounded-3xl flex-shrink-0 flex items-center justify-center text-xl sm:text-2xl transition-all duration-500 ${isSectionComplete('authorship') ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200' : (activeSection === 'authorship' ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-200 rotate-3' : 'bg-slate-50 text-slate-400')}`}>
                                    <i className={`fas ${isSectionComplete('authorship') ? 'fa-check' : 'fa-users'}`}></i>
                                </div>
                                <div className="text-left min-w-0 flex-1">
                                    <h3 className="text-base sm:text-xl font-bold text-slate-800 leading-tight flex items-center gap-2 flex-wrap min-w-0">
                                        <span>Autoria e Participações</span>
                                        {isSectionComplete('authorship') && <span className="text-[9px] bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full font-black uppercase tracking-widest shrink-0">Validado</span>}
                                        {music?.status === 'published' && (
                                            <span className="text-[9px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-black uppercase tracking-widest flex items-center gap-1 shrink-0">
                                                <i className="fas fa-lock text-[8px]"></i> Protegida
                                            </span>
                                        )}
                                    </h3>
                                    <p className="text-[10px] sm:text-xs text-slate-400 font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] mt-1 truncate">Divisão de Royalties</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {music?.id && (music?.change_logs_count > 0 || (music?.change_logs && music.change_logs.length > 0)) && (
                                    <button
                                        type="button"
                                        onClick={(e) => openHistoryModal('autorias', e)}
                                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
                                        title="Ver histórico de alterações de autoria"
                                    >
                                        <i className="fas fa-history text-[10px]"></i>
                                        <span className="hidden sm:inline">Histórico</span>
                                    </button>
                                )}
                                <i className={`fas fa-chevron-down transition-transform duration-500 shrink-0 ml-2 ${activeSection === 'authorship' ? 'rotate-180 text-indigo-500' : 'text-slate-300'}`}></i>
                            </div>
                        </div>

                        {activeSection === 'authorship' && (
                            <div className="p-4 sm:p-8 pt-0 border-t border-slate-50 animate-in fade-in slide-in-from-top-4 duration-500">
                                <div className="mt-8 space-y-6">
                                    
                                    {/* Banner de Proteção com Cadeado para Músicas Publicadas */}
                                    {music?.status === 'published' && (
                                        <div className="bg-amber-50/80 border-2 border-amber-200/80 rounded-3xl p-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                                            <div className="flex items-start gap-3.5">
                                                <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-lg shrink-0 shadow-md shadow-amber-200">
                                                    <i className="fas fa-lock"></i>
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-black text-amber-900">Área de Participações Protegida</h4>
                                                    <p className="text-xs text-amber-800 leading-relaxed mt-0.5 max-w-xl font-medium">
                                                        Como esta obra já foi aprovada e publicada, qualquer alteração na lista de compositores ou nos percentuais de participação depende da <strong>aprovação conjunta de todos os participantes</strong> (Cláusula 12 do Termo).
                                                    </p>
                                                    {activePendingProposal && (
                                                        <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 bg-amber-200/70 rounded-xl text-xs font-black text-amber-900">
                                                            <span className="w-2 h-2 rounded-full bg-amber-600 animate-ping"></span>
                                                            Existe uma proposta de partilha em análise conjunta para esta obra.
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                                {activePendingProposal ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setShareProposalReviewModalOpen(true)}
                                                        className="px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-md shadow-amber-200"
                                                    >
                                                        <i className="fas fa-user-check text-xs"></i>
                                                        <span>Ver Proposta Pendente</span>
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setShareProposalModalOpen(true)}
                                                        className="px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-md shadow-amber-200"
                                                    >
                                                        <i className="fas fa-pen-fancy text-xs"></i>
                                                        <span>Solicitar Alteração de Participações</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                                        <div>
                                            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest leading-none mb-3">Opções de Divisão</p>
                                            <div className="flex items-center gap-6">
                                                <label className="flex items-center gap-2 cursor-pointer group">
                                                    <input 
                                                        type="radio" 
                                                        name="equal_shares" 
                                                        checked={data.equal_shares === true}
                                                        onChange={() => {
                                                            setData(prev => ({
                                                                ...prev,
                                                                equal_shares: true,
                                                                composers: calculateEqualShares(prev.composers)
                                                            }));
                                                        }}
                                                        className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                                                    />
                                                    <span className={`text-sm font-bold transition-colors ${data.equal_shares ? 'text-indigo-600' : 'text-slate-500 group-hover:text-slate-700'}`}>Percentuais Iguais</span>
                                                </label>
                                                <label className="flex items-center gap-2 cursor-pointer group">
                                                    <input 
                                                        type="radio" 
                                                        name="equal_shares" 
                                                        checked={data.equal_shares === false}
                                                        onChange={() => setData('equal_shares', false)}
                                                        className="w-4 h-4 text-indigo-600 border-slate-300 focus:ring-indigo-500 cursor-pointer"
                                                    />
                                                    <span className={`text-sm font-bold transition-colors ${!data.equal_shares ? 'text-indigo-600' : 'text-slate-500 group-hover:text-slate-700'}`}>Personalizado</span>
                                                </label>
                                            </div>
                                        </div>
                                        <div className={`px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-3 transition-all duration-300 shadow-sm ${Math.abs(data.composers.reduce((a,c) => a+parseFloat(c.share||0),0) - 100) < 0.02 ? 'bg-emerald-50 text-emerald-600 border-2 border-emerald-100' : 'bg-rose-50 text-rose-600 border-2 border-rose-100 animate-pulse'}`}>
                                            <div className={`w-2 h-2 rounded-full ${Math.abs(data.composers.reduce((a,c) => a+parseFloat(c.share||0),0) - 100) < 0.02 ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></div>
                                            TOTAL: {data.composers.reduce((a,c)=>a+parseFloat(c.share||0),0).toFixed(2)}%
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        {(() => {
                                            const firstZeroIndex = data.composers.findIndex(c => parseFloat(c.share || 0) === 0);
                                            return data.composers.map((composer, idx) => (
                                                <div key={idx} className={`p-4 sm:p-6 rounded-2xl sm:rounded-[32px] border-2 transition-all flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 group hover:shadow-xl hover:shadow-slate-100/50 ${idx === 0 ? 'bg-indigo-50/30 border-indigo-100 shadow-md shadow-indigo-50/50' : 'bg-white border-slate-100 hover:border-indigo-100'}`}>
                                                    <div className="flex items-center gap-4 flex-1 min-w-0">
                                                        <div className="flex-shrink-0 relative">
                                                            {(composer.photo || (composer.id === auth.user.id && auth.user.photo_url)) ? (
                                                                <img src={composer.photo || (composer.id === auth.user.id ? auth.user.photo_url : null)} className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl object-cover shadow-md border-2 border-white ring-1 ring-slate-100" />
                                                            ) : (
                                                                <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center text-lg sm:text-xl shadow-md border-2 border-white ring-1 ring-slate-100 ${idx === 0 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                                                                    {composer.name?.charAt(0).toUpperCase() || '?'}
                                                                </div>
                                                            )}
                                                            {idx === 0 && (
                                                                <div className="absolute -top-1.5 -right-1.5 bg-indigo-600 text-white w-5 h-5 rounded-lg flex items-center justify-center shadow-lg border-2 border-white">
                                                                    <i className="fas fa-star text-[7px]"></i>
                                                                </div>
                                                            )}
                                                        </div>
                                                        
                                                        <div className="min-w-0 flex-1 text-left">
                                                            <span className="block text-[10px] sm:text-xs font-black text-slate-400 uppercase tracking-widest mb-0.5">{idx === 0 ? 'Compositor Principal' : 'Parceiro de Obra'}</span>
                                                            <span className="block text-base sm:text-lg font-black text-slate-800 truncate">{composer.name}</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between sm:justify-end gap-3 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100/60">
                                                        <ShareStepper 
                                                            value={composer.share}
                                                            disabled={data.equal_shares}
                                                            id={idx === firstZeroIndex ? 'first-zero-composer-share' : undefined}
                                                            onChange={(newVal) => {
                                                                const newComposers = [...data.composers];
                                                                newComposers[idx].share = newVal;
                                                                setData('composers', newComposers);
                                                            }}
                                                        />

                                                        {idx !== 0 && (
                                                            <button 
                                                                type="button"
                                                                onClick={() => {
                                                                    const remaining = data.composers.filter((_, i) => i !== idx);
                                                                    const newComposers = data.equal_shares ? calculateEqualShares(remaining) : remaining;
                                                                    setData('composers', newComposers);
                                                                }}
                                                                className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-300 hover:bg-rose-50 hover:text-rose-500 transition-all flex items-center justify-center group/btn"
                                                            >
                                                                <i className="fas fa-trash-alt transition-transform group-hover/btn:scale-110"></i>
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ));
                                        })()}
                                    </div>

                                    {/* Busca de Novo Compositor */}
                                    <div className="pt-8 border-t border-slate-50">

                                        {/* Banner de bloqueio quando há proposta pendente */}
                                        {activePendingProposal && music?.status === 'published' ? (
                                            <div className="flex items-start gap-3 bg-amber-50/80 border border-amber-200 rounded-2xl px-4 py-3.5 text-sm text-amber-800 font-medium">
                                                <i className="fas fa-lock text-amber-500 mt-0.5 shrink-0"></i>
                                                <span>
                                                    A busca e adição de compositores está <strong>bloqueada</strong> enquanto há uma proposta de alteração de percentuais em análise. Resolva a proposta pendente antes de adicionar novas alterações.
                                                </span>
                                            </div>
                                        ) : (
                                        <div className="relative" ref={composerDropdownRef}>
                                            <div className="flex flex-col sm:flex-row items-center gap-3">
                                                <div className="relative flex-1 w-full">
                                                    <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-300"></i>
                                                    <input 
                                                        ref={composerSearchInputRef}
                                                        type="text"
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-3xl pl-12 pr-5 py-4 font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50/50 transition-all placeholder:text-slate-300"
                                                        placeholder="Buscar compositor na plataforma..."
                                                        value={composerSearch}
                                                        onChange={e => {
                                                            const val = e.target.value;
                                                            setComposerSearch(val);
                                                            if (val.trim().length >= 2) {
                                                                setIsSearchingComposers(true);
                                                                setShowComposerDropdown(true);
                                                            } else {
                                                                setIsSearchingComposers(false);
                                                                setShowComposerDropdown(false);
                                                                setComposerResults([]);
                                                            }
                                                        }}
                                                        onFocus={() => { 
                                                            if (composerResults.length > 0 || isSearchingComposers || (composerSearch && composerSearch.trim().length >= 2)) {
                                                                setShowComposerDropdown(true); 
                                                            } 
                                                        }}
                                                        onKeyDown={handleComposerKeyDown}
                                                    />
                                                    {isSearchingComposers && (
                                                        <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                                                            <i className="fas fa-circle-notch fa-spin text-indigo-500 text-base"></i>
                                                        </div>
                                                    )}
                                                </div>
                                                <button 
                                                    type="button"
                                                    disabled={!composerSearch.trim()}
                                                    onClick={handleAddCustomComposer}
                                                    className={`w-full sm:w-auto px-10 py-4 rounded-[24px] font-black text-xs uppercase tracking-widest transition-all ${!composerSearch.trim() ? 'bg-slate-100 text-slate-300' : 'bg-slate-800 text-white shadow-lg shadow-slate-200 hover:bg-black hover:-translate-y-0.5'}`}
                                                >
                                                    Adicionar Personalizado
                                                </button>
                                            </div>

                                            {showComposerDropdown && (
                                                <div 
                                                    ref={composerResultsContainerRef}
                                                    className="absolute z-[60] left-0 right-0 mt-3 p-3 bg-white border border-slate-100 rounded-[32px] shadow-2xl shadow-indigo-200/50 max-h-80 overflow-y-auto animate-in fade-in slide-in-from-top-4 duration-300"
                                                >
                                                    {isSearchingComposers ? (
                                                        <div className="p-8 text-center flex flex-col items-center justify-center animate-in fade-in duration-150">
                                                            <div className="w-14 h-14 bg-indigo-50/80 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-indigo-100/90 shadow-xs">
                                                                <i className="fas fa-circle-notch fa-spin text-indigo-600 text-xl"></i>
                                                            </div>
                                                            <p className="text-slate-700 font-black text-sm tracking-wide">Buscando compositor...</p>
                                                            <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-bold">
                                                                Pesquisando na plataforma...
                                                            </p>
                                                        </div>
                                                    ) : composerResults.length > 0 ? (
                                                        <div className="space-y-1">
                                                            {composerResults.map((user, idx) => {
                                                                const isSelected = idx === composerSelectedIndex;
                                                                return (
                                                                    <button
                                                                        key={user.id}
                                                                        ref={el => composerItemRefs.current[idx] = el}
                                                                        type="button"
                                                                        onMouseDown={(e) => e.preventDefault()}
                                                                        onMouseEnter={() => setComposerSelectedIndex(idx)}
                                                                        onClick={() => handleSelectComposer(user)}
                                                                        className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all text-left group cursor-pointer ${
                                                                            isSelected
                                                                                ? 'bg-indigo-50/90 border border-indigo-200 ring-2 ring-indigo-400/20'
                                                                                : 'hover:bg-indigo-50/50 border border-transparent'
                                                                        }`}
                                                                    >
                                                                        <div className="flex-shrink-0">
                                                                            {(user.photo_url || user.photo) ? (
                                                                                <img 
                                                                                    src={user.photo_url || user.photo} 
                                                                                    className={`w-12 h-12 rounded-xl object-cover border-2 border-white shadow-sm ring-1 ${
                                                                                        isSelected ? 'ring-indigo-400' : 'ring-slate-100'
                                                                                    }`} 
                                                                                />
                                                                            ) : (
                                                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg ${
                                                                                    isSelected ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400'
                                                                                }`}>
                                                                                    <i className="fas fa-user"></i>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                        <div className="flex-1 min-w-0">
                                                                            <div className={`font-black uppercase text-sm tracking-wide truncate transition-colors ${
                                                                                isSelected ? 'text-indigo-600' : 'text-slate-800 group-hover:text-indigo-600'
                                                                            }`}>
                                                                                {user.nome_artistico || user.name}
                                                                            </div>
                                                                            {user.nome_artistico && user.nome_artistico !== user.name && (
                                                                                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest truncate">{user.name}</div>
                                                                            )}
                                                                        </div>
                                                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${
                                                                            isSelected
                                                                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                                                                : 'bg-slate-50 text-slate-300 border border-slate-100 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600'
                                                                        }`}>
                                                                            <i className="fas fa-plus text-[10px]"></i>
                                                                        </div>
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    ) : (
                                                        <div className="p-8 text-center animate-in fade-in duration-150">
                                                            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-100">
                                                                <i className="fas fa-search text-slate-200 text-xl"></i>
                                                            </div>
                                                            <p className="text-slate-400 font-bold text-sm tracking-wide">Nenhum compositor encontrado</p>
                                                            <p className="text-xs text-slate-300 mt-1 uppercase tracking-widest font-black">Tente buscar por outro nome ou adicione como personalizado</p>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        )} {/* fim ternário activePendingProposal */}

                                        <div className="mt-8 p-4 sm:p-6 rounded-2xl sm:rounded-[32px] bg-indigo-50/50 border-2 border-indigo-100 flex items-center gap-4 sm:gap-5">
                                            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-indigo-500 shadow-sm border border-indigo-100 shrink-0 aspect-square">
                                                <i className="fas fa-info-circle text-base"></i>
                                            </div>
                                            <div className="text-sm flex-1 min-w-0">
                                                <p className="text-indigo-900 font-black tracking-tight leading-tight">Dica de Royalties</p>
                                                <p className="text-indigo-600/70 font-bold tracking-tight mt-0.5 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>Mantenha os percentuais somando <span className="font-black text-indigo-700">100%</span> para habilitar o próximo passo.</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                
                                {activeSection === 'authorship' && (
                                    <div className="pt-10 flex flex-col sm:flex-row justify-end gap-3">
                                        <button 
                                            type="button"
                                            onClick={handleAuthorshipNext}
                                            className={`px-8 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center gap-4 group ${isAuthorshipFormValid() ? 'bg-amber-500 text-white shadow-xl shadow-amber-100 hover:bg-amber-600 hover:-translate-y-1' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-70'}`}
                                        >
                                            Próxima Etapa: Áudios
                                            <i className="fas fa-arrow-right text-[10px] group-hover:translate-x-1 transition-transform"></i>
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Sessão 3: Identificação e Upload (Áudios) */}
                    <div id="section-audio" style={{ scrollMarginTop: '100px' }} className={`bg-white rounded-[40px] shadow-sm border transition-all duration-500 ${activeSection === 'audio' ? 'border-amber-100 ring-4 ring-amber-50/50 opacity-100' : 'border-slate-100 opacity-60 grayscale-[30%] hover:opacity-100'}`}>
                        <div 
                            className="p-4 sm:p-8 flex items-center justify-between cursor-pointer hover:bg-slate-50/5 transition-colors"
                            onClick={() => toggleSection('audio')}
                        >
                            <div className="flex items-center gap-3 sm:gap-5 min-w-0 flex-1">
                                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl sm:rounded-3xl flex-shrink-0 flex items-center justify-center text-xl sm:text-2xl transition-all duration-500 ${isSectionComplete('audio') ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200' : (activeSection === 'audio' ? 'bg-amber-500 text-white shadow-xl shadow-amber-200 -rotate-3' : 'bg-slate-50 text-slate-400')}`}>
                                    <i className={`fas ${isSectionComplete('audio') ? 'fa-check' : 'fa-microphone-lines'}`}></i>
                                </div>
                                <div className="text-left min-w-0 flex-1">
                                    <h3 className="text-base sm:text-xl font-bold text-slate-800 leading-tight flex items-center gap-2 flex-wrap min-w-0">
                                        <span>Identificação e Upload</span>
                                        {isSectionComplete('audio') && <span className="text-[9px] bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full font-black uppercase tracking-widest shrink-0">Validado</span>}
                                    </h3>
                                    <p className="text-[10px] sm:text-xs text-slate-400 font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] mt-1 truncate">Arquivos e Validação Técnica</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {music?.id && (music?.change_logs_count > 0 || (music?.change_logs && music.change_logs.length > 0)) && (
                                    <button
                                        type="button"
                                        onClick={(e) => openHistoryModal('arquivos', e)}
                                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
                                        title="Ver histórico de alterações de arquivos e áudios"
                                    >
                                        <i className="fas fa-history text-[10px]"></i>
                                        <span className="hidden sm:inline">Histórico</span>
                                    </button>
                                )}
                                <i className={`fas fa-chevron-down transition-transform duration-500 shrink-0 ml-2 ${activeSection === 'audio' ? 'rotate-180 text-amber-500' : 'text-slate-300'}`}></i>
                            </div>
                        </div>

                        {activeSection === 'audio' && (
                            <div className="p-4 sm:p-8 pt-0 border-t border-slate-50 space-y-6 pt-4 sm:pt-8 animate-in fade-in slide-in-from-top-4 duration-500 min-w-0">
                                <div className="bg-amber-50 p-4 sm:p-6 rounded-2xl sm:rounded-[32px] border border-amber-100 mb-4 flex items-start gap-3 sm:gap-4 min-w-0">
                                    <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center text-amber-600 flex-shrink-0 shadow-sm">
                                        <i className="fas fa-shield-alt"></i>
                                    </div>
                                    <p className="text-xs text-amber-900/70 font-bold leading-relaxed min-w-0 flex-1 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                        Sua obra passará por uma análise técnica automática. <br />
                                        <span className="text-amber-600">Suba os arquivos na ordem indicada para desbloquear as próximas etapas. Você pode arrastar e soltar os arquivos de áudio diretamente em cada área.</span>
                                    </p>
                                </div>

                                {/* Bloco: Pré-Guia */}
                                <div 
                                    onDragEnter={(e) => handleSlotDragEnter(e, 'pre_guia_file')}
                                    onDragOver={(e) => handleSlotDragOver(e, 'pre_guia_file')}
                                    onDragLeave={(e) => handleSlotDragLeave(e, 'pre_guia_file')}
                                    onDrop={(e) => handleSlotDrop(e, 'pre_guia_file')}
                                    className={`relative overflow-hidden p-4 sm:p-8 rounded-2xl sm:rounded-[40px] border-2 transition-all duration-300 group min-w-0 ${
                                        dragOverSlot === 'pre_guia_file'
                                            ? 'border-emerald-500 bg-emerald-50/70 scale-[1.01] shadow-2xl ring-4 ring-emerald-500/20'
                                            : (validation.preGuia.status === 'error' ? 'bg-rose-50/20 border-rose-500 shadow-xl shadow-rose-100/50' 
                                            : (data.pre_guia_file || previews.preGuia ? 'bg-emerald-50/30 border-emerald-100' : 'bg-slate-50 border-slate-100 hover:border-emerald-200'))
                                    }`}
                                >
                                    {/* Overlay visual ao arrastar sobre a Pré-guia */}
                                    {dragOverSlot === 'pre_guia_file' && (
                                        <div className="absolute inset-0 bg-emerald-500/10 border-2 border-dashed border-emerald-500 rounded-2xl sm:rounded-[40px] flex items-center justify-center backdrop-blur-[1px] z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                                            <div className="bg-white/95 px-6 py-3.5 rounded-2xl shadow-xl border border-emerald-200 flex items-center gap-3 text-emerald-700 font-black text-sm">
                                                <i className="fas fa-cloud-upload-alt text-xl text-emerald-600 animate-bounce"></i>
                                                <span>Solte o áudio da Pré-guia aqui</span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex flex-col md:flex-row items-center gap-4 sm:gap-8 min-w-0">
                                        <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl flex items-center justify-center text-2xl sm:text-3xl shrink-0 shadow-sm transition-transform duration-500 group-hover:scale-110 ${
                                            data.pre_guia_file || previews.preGuia ? 'bg-emerald-500 text-white shadow-emerald-200' : 'bg-white text-slate-200'
                                        }`}>
                                            <i className="fas fa-microphone"></i>
                                        </div>
                                        <div className="flex-1 min-w-0 text-center md:text-left w-full">
                                            <div className="flex items-center gap-2 justify-center md:justify-start">
                                                <h4 className="text-lg sm:text-xl font-black text-slate-800 whitespace-nowrap">1. Pré-guia</h4>
                                                {validation.preGuia.status === 'success' && <div className="bg-emerald-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow-lg shadow-emerald-100 flex-shrink-0"><i className="fas fa-check"></i></div>}
                                                {validation.preGuia.status === 'error' && (
                                                    <button 
                                                        type="button" 
                                                        onClick={() => showTechRejection('preGuia')}
                                                        className="bg-rose-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow-lg shadow-rose-100 animate-bounce flex-shrink-0"
                                                    >
                                                        <i className="fas fa-exclamation-triangle"></i>
                                                    </button>
                                                )}
                                            </div>
                                            {validation.preGuia.status === 'loading' && (
                                                <div className="mt-2 flex justify-center md:justify-start w-full">
                                                    <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black uppercase tracking-wider rounded-full flex items-center gap-1.5 animate-pulse shadow-sm">
                                                        <i className="fas fa-circle-notch fa-spin text-amber-500"></i>
                                                        Verificando...
                                                    </span>
                                                </div>
                                            )}
                                            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                                A gravação inicial de referência para sua obra.
                                                <span className="hidden sm:inline text-[11px] text-slate-400 font-normal ml-1.5">• Arraste e solte o áudio aqui ou clique no botão</span>
                                            </p>

                                            {/* Barra de Progresso de Upload/Análise */}
                                            {(analyzing.preGuia || validation.preGuia.status === 'loading') && (
                                                <div className="mt-3 space-y-1.5 animate-in fade-in duration-300">
                                                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-amber-600">
                                                        <span className="flex items-center gap-1.5">
                                                            <i className={`fas ${analyzing.preGuia ? 'fa-cloud-upload-alt animate-bounce' : 'fa-cog animate-spin'}`}></i>
                                                            {analyzing.preGuia ? 'Enviando Pré-guia...' : 'Efetuando Processamento... Aguarde.'}
                                                        </span>
                                                        <span>{analyzing.preGuia ? (uploadProgress.preGuia > 0 ? `${uploadProgress.preGuia}%` : 'Enviando...') : ''}</span>
                                                    </div>
                                                    <div className="w-full h-2 bg-amber-50 rounded-full overflow-hidden border border-amber-200">
                                                        <div 
                                                            className="h-full bg-gradient-to-r from-amber-500 via-indigo-500 to-amber-400 rounded-full transition-all duration-300 shadow-sm animate-pulse"
                                                            style={{ width: analyzing.preGuia ? `${Math.max(8, uploadProgress.preGuia || 35)}%` : '92%' }}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {(data.pre_guia_file || previews.preGuia) && (
                                                <div className="mt-4 flex flex-col gap-3 bg-slate-50 p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-slate-100 min-w-0">
                                                        {/* badge de IA removido — processamento transparente para pré-guia */}
                                                        {/* Player Customizado Premium com Seletor Integrado */}
                                                        <div className="w-full py-2 min-w-0">
                                                            <AudioPlayerUI 
                                                                audioRef={preGuiaRef} 
                                                                disabled={analyzing.preGuia || validation.preGuia.status === 'loading'} 
                                                                chorusStart={data.chorus_settings.pre.start}
                                                                chorusEnd={data.chorus_settings.pre.end}
                                                                onChorusChange={(sets) => handleChorusChange('pre', sets)}
                                                                minStart={safeSettings.chorus_min_start}
                                                                maxDuration={safeSettings.chorus_max_duration}
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-2 bg-white/50 px-3 py-1.5 rounded-xl border border-dashed border-slate-200 min-w-0">
                                                            <i className="fas fa-file-audio text-slate-400 text-xs shrink-0"></i>
                                                            <span className="text-[9px] font-bold text-slate-500 truncate min-w-0 flex-1">
                                                                {getDisplayFileName(data.pre_guia_file, 'pre_guia_file')}
                                                            </span>
                                                        </div>
                                                    </div>
                                            )}
                                        </div>
                                        <input 
                                            type="file" 
                                            id="preGuiaInput"
                                            className="hidden"
                                            accept="audio/*"
                                            disabled={analyzing.preGuia || validation.preGuia.status === 'loading'}
                                            onChange={e => handleFileChange(e, 'pre_guia_file')}
                                        />
                                        <button 
                                            type="button" 
                                            disabled={analyzing.preGuia || validation.preGuia.status === 'loading'}
                                            onClick={() => {
                                                if (analyzing.preGuia || validation.preGuia.status === 'loading') return;
                                                document.getElementById('preGuiaInput')?.click();
                                            }}
                                            className={`w-full md:w-auto px-8 py-4 rounded-[20px] font-black text-sm transition-all border-2 flex items-center justify-center gap-3 ${
                                                (analyzing.preGuia || validation.preGuia.status === 'loading') ? 'opacity-85 pointer-events-none cursor-not-allowed bg-amber-50 border-amber-300 text-amber-700 shadow-md animate-pulse' :
                                                validation.preGuia.status === 'success' ? 'bg-white border-emerald-200 text-emerald-600 shadow-sm hover:bg-emerald-50' 
                                                : (validation.preGuia.status === 'error' ? 'bg-rose-50 border-rose-200 text-rose-600' 
                                                : 'bg-indigo-600 border-indigo-600 text-white shadow-xl shadow-indigo-100 hover:bg-indigo-700')
                                            }`}
                                        >
                                            {(analyzing.preGuia || validation.preGuia.status === 'loading') ? (
                                                <>
                                                    <i className="fas fa-circle-notch fa-spin"></i>
                                                    <span>{analyzing.preGuia ? 'Enviando...' : 'Processando...'}</span>
                                                </>
                                            ) : (data.pre_guia_file || previews.preGuia) ? (
                                                <>
                                                    <i className="fas fa-sync-alt"></i>
                                                    <span>Trocar Áudio</span>
                                                </>
                                            ) : (
                                                <>
                                                    <i className="fas fa-cloud-upload-alt"></i>
                                                    <span>Selecionar Áudio</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                {/* Bloco: Playback */}
                                {!data.is_instrumental && (
                                <div 
                                    onDragEnter={(e) => handleSlotDragEnter(e, 'playback_file')}
                                    onDragOver={(e) => handleSlotDragOver(e, 'playback_file')}
                                    onDragLeave={(e) => handleSlotDragLeave(e, 'playback_file')}
                                    onDrop={(e) => handleSlotDrop(e, 'playback_file')}
                                    className={`relative overflow-hidden p-6 sm:p-8 rounded-2xl sm:rounded-[40px] border-2 transition-all duration-300 group ${
                                        dragOverSlot === 'playback_file'
                                            ? 'border-blue-500 bg-blue-50/70 scale-[1.01] shadow-2xl ring-4 ring-blue-500/20'
                                            : (!data.playback_file && !previews.playback && !analyzing.playback && validation.playback.status !== 'loading') && ((!data.pre_guia_file && !previews.preGuia) || validation.preGuia.status !== 'success')
                                                ? 'opacity-30 grayscale pointer-events-none' 
                                                : (validation.playback.status === 'error' ? 'bg-rose-50/20 border-rose-500 shadow-xl shadow-rose-100/50' 
                                                : (data.playback_file || previews.playback ? 'bg-blue-50/30 border-blue-100' : 'bg-slate-50 border-slate-100 hover:border-blue-200'))
                                    }`}
                                >
                                    {/* Overlay visual ao arrastar sobre o Playback */}
                                    {dragOverSlot === 'playback_file' && (
                                        <div className="absolute inset-0 bg-blue-500/10 border-2 border-dashed border-blue-500 rounded-2xl sm:rounded-[40px] flex items-center justify-center backdrop-blur-[1px] z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                                            <div className="bg-white/95 px-6 py-3.5 rounded-2xl shadow-xl border border-blue-200 flex items-center gap-3 text-blue-700 font-black text-sm">
                                                <i className="fas fa-cloud-upload-alt text-xl text-blue-600 animate-bounce"></i>
                                                <span>Solte o áudio do Playback aqui</span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex flex-col md:flex-row items-center gap-8">
                                        <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl flex items-center justify-center text-2xl sm:text-3xl shrink-0 shadow-sm transition-transform duration-500 group-hover:scale-110 ${
                                            data.playback_file || previews.playback ? 'bg-blue-500 text-white shadow-blue-200' : 'bg-white text-slate-200'
                                        }`}>
                                            <i className="fas fa-guitar"></i>
                                        </div>
                                        <div className="flex-1 min-w-0 text-center md:text-left w-full">
                                            <div className="flex items-center gap-2 justify-center md:justify-start">
                                                <h4 className="text-lg sm:text-xl font-black text-slate-800 whitespace-nowrap">2. Playback</h4>
                                                {(!data.pre_guia_file && !previews.preGuia) && <i className="fas fa-lock text-slate-300 flex-shrink-0"></i>}
                                                {validation.playback.status === 'success' && <div className="bg-emerald-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow-lg shadow-emerald-100 flex-shrink-0"><i className="fas fa-check"></i></div>}
                                                {validation.playback.status === 'error' && (
                                                    <button 
                                                        type="button" 
                                                        onClick={() => showTechRejection('playback')}
                                                        className="bg-rose-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow-lg shadow-rose-100 animate-bounce flex-shrink-0"
                                                    >
                                                        <i className="fas fa-exclamation-triangle"></i>
                                                    </button>
                                                )}
                                            </div>
                                            {validation.playback.status === 'loading' && (
                                                <div className="mt-2 flex justify-center md:justify-start w-full">
                                                    <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black uppercase tracking-wider rounded-full flex items-center gap-1.5 animate-pulse shadow-sm">
                                                        <i className="fas fa-circle-notch fa-spin text-amber-500"></i>
                                                        Verificando...
                                                    </span>
                                                </div>
                                            )}
                                            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                                Instrumental completo (sem voz) para gravações futuras.
                                                <span className="hidden sm:inline text-[11px] text-slate-400 font-normal ml-1.5">• Arraste e solte o áudio aqui ou clique no botão</span>
                                            </p>

                                            {/* Barra de Progresso de Upload/Análise */}
                                            {(analyzing.playback || validation.playback.status === 'loading') && (
                                                <div className="mt-3 space-y-1.5 animate-in fade-in duration-300">
                                                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-amber-600">
                                                        <span className="flex items-center gap-1.5">
                                                            <i className={`fas ${analyzing.playback ? 'fa-cloud-upload-alt animate-bounce' : 'fa-cog animate-spin'}`}></i>
                                                            {analyzing.playback ? 'Enviando Playback...' : 'Efetuando Processamento... Aguarde.'}
                                                        </span>
                                                        <span>{analyzing.playback ? (uploadProgress.playback > 0 ? `${uploadProgress.playback}%` : 'Enviando...') : ''}</span>
                                                    </div>
                                                    <div className="w-full h-2 bg-amber-50 rounded-full overflow-hidden border border-amber-200">
                                                        <div 
                                                            className="h-full bg-gradient-to-r from-amber-500 via-indigo-500 to-amber-400 rounded-full transition-all duration-300 shadow-sm animate-pulse"
                                                            style={{ width: analyzing.playback ? `${Math.max(8, uploadProgress.playback || 35)}%` : '92%' }}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {(data.playback_file || previews.playback) && (
                                                <div className="mt-4 flex flex-col gap-3 bg-slate-50 p-4 rounded-3xl border border-slate-100">
                                                        {/* Player Customizado Premium com Seletor Integrado */}
                                                        <div className="w-full py-2">
                                                            <AudioPlayerUI 
                                                                audioRef={playbackRef} 
                                                                disabled={analyzing.playback || validation.playback.status === 'loading'} 
                                                                chorusStart={data.chorus_settings.prod.start}
                                                                chorusEnd={data.chorus_settings.prod.end}
                                                                onChorusChange={(sets) => handleChorusChange('prod', sets)}
                                                                minStart={safeSettings.chorus_min_start}
                                                                maxDuration={safeSettings.chorus_max_duration}
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-2 bg-white/50 px-3 py-1.5 rounded-xl border border-dashed border-slate-200">
                                                            <i className="fas fa-file-audio text-slate-400 text-xs"></i>
                                                            <span className="text-[9px] font-bold text-slate-500 truncate max-w-[300px]">
                                                                {getDisplayFileName(data.playback_file, 'playback_file')}
                                                            </span>
                                                        </div>
                                                    </div>
                                            )}
                                        </div>
                                        <input 
                                            type="file" 
                                            id="playbackInput"
                                            className="hidden"
                                            accept="audio/*"
                                            disabled={analyzing.playback || validation.playback.status === 'loading'}
                                            onChange={e => handleFileChange(e, 'playback_file')}
                                        />
                                        <button 
                                            type="button" 
                                            disabled={(!data.pre_guia_file && !previews.preGuia) || validation.preGuia.status !== 'success' || analyzing.playback || validation.playback.status === 'loading'}
                                            onClick={() => {
                                                if (analyzing.playback || validation.playback.status === 'loading') return;
                                                document.getElementById('playbackInput')?.click();
                                            }}
                                            className={`w-full md:w-auto px-8 py-4 rounded-[20px] font-black text-sm transition-all border-2 flex items-center justify-center gap-3 ${
                                                (analyzing.playback || validation.playback.status === 'loading') ? 'opacity-85 pointer-events-none cursor-not-allowed bg-amber-50 border-amber-300 text-amber-700 shadow-md animate-pulse' :
                                                validation.playback.status === 'success' ? 'bg-white border-blue-200 text-blue-600 shadow-sm hover:bg-blue-50' : (validation.playback.status === 'error' ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-slate-800 border-slate-800 text-white shadow-xl shadow-slate-200 hover:bg-black')
                                            }`}
                                        >
                                            {(analyzing.playback || validation.playback.status === 'loading') ? (
                                                <>
                                                    <i className="fas fa-circle-notch fa-spin"></i>
                                                    <span>{analyzing.playback ? 'Enviando...' : 'Processando...'}</span>
                                                </>
                                            ) : (data.playback_file || previews.playback) ? (
                                                <>
                                                    <i className="fas fa-sync-alt"></i>
                                                    <span>Trocar Áudio</span>
                                                </>
                                            ) : (
                                                <>
                                                    <i className="fas fa-cloud-upload-alt"></i>
                                                    <span>Selecionar Áudio</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                                )}

                                {/* Bloco: Guia Produzida */}
                                <div 
                                    onDragEnter={(e) => handleSlotDragEnter(e, 'audio_file')}
                                    onDragOver={(e) => handleSlotDragOver(e, 'audio_file')}
                                    onDragLeave={(e) => handleSlotDragLeave(e, 'audio_file')}
                                    onDrop={(e) => handleSlotDrop(e, 'audio_file')}
                                    className={`relative overflow-hidden p-6 sm:p-8 rounded-2xl sm:rounded-[40px] border-2 transition-all duration-300 group ${
                                        dragOverSlot === 'audio_file'
                                            ? 'border-purple-500 bg-purple-50/70 scale-[1.01] shadow-2xl ring-4 ring-purple-500/20'
                                            : (!data.audio_file && !previews.audio && !analyzing.audio && validation.audio.status !== 'loading') && (
                                                data.is_instrumental
                                                    ? ((!data.pre_guia_file && !previews.preGuia) || validation.preGuia.status !== 'success')
                                                    : ((!data.playback_file && !previews.playback) || validation.playback.status !== 'success')
                                            ) ? 'opacity-30 grayscale pointer-events-none' : ''
                                    } ${
                                        dragOverSlot !== 'audio_file' ? (
                                            validation.audio.status === 'error' ? 'bg-rose-50/20 border-rose-500 shadow-xl shadow-rose-100/50' 
                                            : (data.audio_file || previews.audio ? 'bg-purple-50/30 border-purple-100' : 'bg-slate-50 border-slate-100 hover:border-purple-200')
                                        ) : ''
                                    }`}
                                >
                                    {/* Overlay visual ao arrastar sobre a Guia Produzida */}
                                    {dragOverSlot === 'audio_file' && (
                                        <div className="absolute inset-0 bg-purple-500/10 border-2 border-dashed border-purple-500 rounded-2xl sm:rounded-[40px] flex items-center justify-center backdrop-blur-[1px] z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                                            <div className="bg-white/95 px-6 py-3.5 rounded-2xl shadow-xl border border-purple-200 flex items-center gap-3 text-purple-700 font-black text-sm">
                                                <i className="fas fa-cloud-upload-alt text-xl text-purple-600 animate-bounce"></i>
                                                <span>Solte o áudio da Guia Produzida aqui</span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex flex-col md:flex-row items-center gap-8">
                                        <div className={`w-20 h-20 rounded-3xl flex items-center justify-center text-3xl shadow-sm transition-transform duration-500 group-hover:scale-110 ${
                                            data.audio_file || previews.audio ? 'bg-purple-500 text-white shadow-purple-200' : 'bg-white text-slate-200'
                                        }`}>
                                            <i className="fas fa-compact-disc"></i>
                                        </div>
                                        <div className="flex-1 min-w-0 text-center md:text-left w-full">
                                            <div className="flex items-center gap-2 justify-center md:justify-start">
                                                <h4 className="text-lg sm:text-xl font-black text-slate-800 whitespace-nowrap">{data.is_instrumental ? '2. Guia Produzida' : '3. Guia Produzida'}</h4>
                                                {data.is_instrumental 
                                                    ? ((!data.pre_guia_file && !previews.preGuia) && <i className="fas fa-lock text-slate-300 flex-shrink-0"></i>)
                                                    : ((!data.playback_file && !previews.playback) && <i className="fas fa-lock text-slate-300 flex-shrink-0"></i>)
                                                }
                                                {validation.audio.status === 'success' && <div className="bg-emerald-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow-lg shadow-emerald-100 flex-shrink-0"><i className="fas fa-check"></i></div>}
                                                {validation.audio.status === 'error' && (
                                                    <button 
                                                        type="button" 
                                                        onClick={() => showTechRejection('audio')}
                                                        className="bg-rose-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow-lg shadow-rose-100 animate-bounce flex-shrink-0"
                                                    >
                                                        <i className="fas fa-exclamation-triangle"></i>
                                                    </button>
                                                )}
                                            </div>
                                            {validation.audio.status === 'loading' && (
                                                <div className="mt-2 flex justify-center md:justify-start w-full">
                                                    <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black uppercase tracking-wider rounded-full flex items-center gap-1.5 animate-pulse shadow-sm">
                                                        <i className="fas fa-circle-notch fa-spin text-amber-500"></i>
                                                        Processando IA...
                                                    </span>
                                                </div>
                                            )}
                                            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                                A versão final "masterizada" com voz e instrumentos.
                                                <span className="hidden sm:inline text-[11px] text-slate-400 font-normal ml-1.5">• Arraste e solte o áudio aqui ou clique no botão</span>
                                            </p>

                                            {/* Barra de Progresso de Upload/Análise */}
                                            {(analyzing.audio || validation.audio.status === 'loading') && (
                                                <div className="mt-3 space-y-1.5 animate-in fade-in duration-300">
                                                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-amber-600">
                                                        <span className="flex items-center gap-1.5">
                                                            <i className={`fas ${analyzing.audio ? 'fa-cloud-upload-alt animate-bounce' : 'fa-brain animate-pulse'}`}></i>
                                                            {analyzing.audio ? 'Enviando Guia Produzida...' : 'Transcrevendo & Alinhando Letra com IA...'}
                                                        </span>
                                                        <span>{analyzing.audio ? (uploadProgress.audio > 0 ? `${uploadProgress.audio}%` : 'Enviando...') : ''}</span>
                                                    </div>
                                                    <div className="w-full h-2 bg-amber-50 rounded-full overflow-hidden border border-amber-200">
                                                        <div 
                                                            className={`h-full rounded-full transition-all duration-300 shadow-sm ${analyzing.audio ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-purple-500 via-amber-500 to-indigo-500 animate-pulse'}`}
                                                            style={{ width: analyzing.audio ? `${Math.max(8, uploadProgress.audio || 35)}%` : '92%' }}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {(data.audio_file || previews.audio) && (
                                                <div className="mt-4 flex flex-col gap-3 bg-slate-50 p-4 rounded-3xl border border-slate-100">
                                                        {/* Player Customizado Premium com Seletor Integrado */}
                                                        <div className="w-full py-2">
                                                            <AudioPlayerUI 
                                                                audioRef={audioRef} 
                                                                disabled={analyzing.audio || validation.audio.status === 'loading'} 
                                                                chorusStart={data.chorus_settings.prod.start}
                                                                chorusEnd={data.chorus_settings.prod.end}
                                                                onChorusChange={(sets) => handleChorusChange('prod', sets)}
                                                                minStart={safeSettings.chorus_min_start}
                                                                maxDuration={safeSettings.chorus_max_duration}
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-2 bg-white/50 px-3 py-1.5 rounded-xl border border-dashed border-slate-200">
                                                            <i className="fas fa-file-audio text-slate-400 text-xs"></i>
                                                            <span className="text-[9px] font-bold text-slate-500 truncate max-w-[300px]">
                                                                {getDisplayFileName(data.audio_file, 'audio_file')}
                                                            </span>
                                                        </div>
                                                    </div>
                                            )}
                                        </div>
                                        <input 
                                            type="file" 
                                            id="audioInput"
                                            className="hidden"
                                            accept="audio/*"
                                            disabled={analyzing.audio}
                                            onChange={e => handleFileChange(e, 'audio_file')}
                                        />
                                        <button 
                                            type="button"
                                            disabled={
                                                analyzing.audio || validation.audio.status === 'loading' || (
                                                    data.is_instrumental
                                                        ? ((!data.pre_guia_file && !previews.preGuia) || validation.preGuia.status !== 'success')
                                                        : ((!data.playback_file && !previews.playback) || validation.playback.status !== 'success')
                                                )
                                            }
                                            onClick={() => {
                                                if (analyzing.audio || validation.audio.status === 'loading') return;
                                                document.getElementById('audioInput')?.click();
                                            }}
                                            className={`w-full md:w-auto px-8 py-4 rounded-[20px] font-black text-sm transition-all border-2 flex items-center justify-center gap-3 ${
                                                (analyzing.audio || validation.audio.status === 'loading') ? 'opacity-85 pointer-events-none cursor-not-allowed bg-amber-50 border-amber-300 text-amber-700 shadow-md animate-pulse' :
                                                validation.audio.status === 'success' ? 'bg-white border-purple-200 text-purple-600 shadow-sm hover:bg-purple-50' : (validation.audio.status === 'error' ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-slate-800 border-slate-800 text-white shadow-xl shadow-slate-200 hover:bg-black')
                                            }`}
                                        >
                                            {(analyzing.audio || validation.audio.status === 'loading') ? (
                                                <>
                                                    <i className="fas fa-circle-notch fa-spin"></i>
                                                    <span>{analyzing.audio ? 'Enviando...' : 'Processando...'}</span>
                                                </>
                                            ) : (data.audio_file || previews.audio) ? (
                                                <>
                                                    <i className="fas fa-sync-alt"></i>
                                                    <span>Trocar Áudio</span>
                                                </>
                                            ) : (
                                                <>
                                                    <i className="fas fa-cloud-upload-alt"></i>
                                                    <span>Selecionar Áudio</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                                {/* NOVO: Bloco de Transcrição */}
                                {(data.track_type === 'produzida' ? (validation.audio.status === 'success' || (music?.id && music?.audio_file)) : (validation.preGuia.status === 'success' || (music?.id && music?.pre_guia_file))) && !data.is_instrumental && (
                                    <div className="mt-8 pt-8 border-t border-slate-100 animate-in slide-in-from-top-4 duration-500">
                                        <div className="bg-indigo-50/50 rounded-2xl sm:rounded-[32px] p-4 sm:p-8 border border-indigo-100 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-8 group/transcribe relative overflow-hidden min-w-0">
                                            {/* Efeito Visual de Fundo */}
                                            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-indigo-100/30 rounded-full blur-3xl group-hover/transcribe:scale-150 transition-transform duration-1000"></div>
                                            
                                            <div className="flex items-center gap-4 sm:gap-6 min-w-0 flex-1 z-10">
                                                <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl flex items-center justify-center text-2xl sm:text-3xl shrink-0 shadow-sm transition-all duration-500 ${transcriptionData ? 'bg-emerald-500 text-white animate-pulse' : 'bg-white text-indigo-500 shadow-indigo-100 group-hover/transcribe:scale-110 group-hover/transcribe:rotate-3'}`}>
                                                    <i className={`fas ${transcriptionData ? 'fa-quote-left' : 'fa-closed-captioning'}`}></i>
                                                </div>

                                                <div className="flex-1 text-left min-w-0">
                                                    <div className="flex items-center gap-3 flex-wrap">
                                                        <h4 className="text-xl font-black text-slate-800">4. Transcrição e Letra</h4>
                                                        {transcriptionData && <div className="bg-emerald-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-[10px] shadow-lg shadow-emerald-100"><i className="fas fa-check"></i></div>}
                                                    </div>
                                                    <p className="text-sm text-slate-500 font-medium mt-1 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                                        {transcriptionData 
                                                            ? 'Transcrição concluída! Você pode revisar e editar as legendas abaixo.' 
                                                            : (isTranscribing ? 'Processando transcrição com Inteligência Artificial...' : 'Gere ou reinicie a transcrição da sua letra com inteligência artificial.')}
                                                    </p>
                                                    
                                                    {transcriptionData && (
                                                        <div className="mt-3 flex items-center gap-2">
                                                            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-100 px-3 py-1 rounded-full">Pronto para Revisão</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                disabled={isTranscribing}
                                                onClick={() => {
                                                    const activeFile = (data.track_type === 'produzida' ? data.audio_file : data.pre_guia_file)
                                                        || (data.track_type === 'produzida' ? music?.audio_file : music?.pre_guia_file)
                                                        || music?.audio_file_url;
                                                    if (activeFile) {
                                                        handleTranscribe(activeFile, false, true);
                                                    } else {
                                                        Swal.fire({ icon: 'warning', title: 'Áudio não encontrado', text: 'Suba o arquivo de áudio antes de transcrever.' });
                                                    }
                                                }}
                                                className={`px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-3 shrink-0 z-10 shadow-lg ${isTranscribing ? 'bg-amber-500 text-white animate-pulse cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:-translate-y-0.5'}`}
                                            >
                                                {isTranscribing ? (
                                                    <>
                                                        <i className="fas fa-circle-notch fa-spin"></i>
                                                        <span>Transcrevendo...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <i className="fas fa-wand-magic-sparkles"></i>
                                                        <span>{transcriptionData ? 'Refazer Transcrição' : 'Gerar Transcrição'}</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>

                                        {/* Botão Histórico de Transcrições: posicionado à direita com margin-top: 20px, visível apenas se houver 2 ou mais versões */}
                                        {transcriptionHistory && transcriptionHistory.length >= 2 && (
                                            <div className="flex justify-end mt-[20px]">
                                                <button
                                                    type="button"
                                                    onClick={handleOpenHistory}
                                                    className="px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2.5 shrink-0 bg-white text-slate-700 hover:bg-slate-50 hover:text-indigo-600 hover:-translate-y-0.5 shadow-sm border border-slate-200"
                                                    title="Ver histórico de transcrições"
                                                >
                                                    <i className="fas fa-history text-indigo-500"></i>
                                                    <span>Histórico</span>
                                                    <span className="bg-indigo-600 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
                                                        {transcriptionHistory.length}
                                                    </span>
                                                </button>
                                            </div>
                                        )}
                                        {/* NOVO: Editor de Legendas Multi-Abas */}
                                        {transcriptionData && (
                                            <div className="mt-6 sm:mt-8 space-y-4 sm:space-y-6 animate-in fade-in slide-in-from-top-4 duration-700 min-w-0 w-full max-w-full overflow-hidden">
                                                {duplicityWarning && (
                                                    <div className="p-6 bg-rose-50 border border-rose-200 rounded-[24px] flex items-start gap-4 shadow-sm animate-in slide-in-from-top-2 duration-300">
                                                        <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center text-xl shadow-lg shadow-rose-100 flex-shrink-0">
                                                            <i className="fas fa-exclamation-triangle"></i>
                                                        </div>
                                                        <div>
                                                            <h5 className="text-sm font-black text-rose-800 uppercase tracking-tight">possível duplicidade de cadastro</h5>
                                                            <p className="text-xs text-rose-700 font-medium mt-1 leading-relaxed hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                                                Isso pode ocorrer quando um dos parceiros de composição já enviou a música. Consulte seu catálogo e veja se a música já existe.
                                                            </p>
                                                            <p className="text-xs text-rose-700 font-semibold mt-2 hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                                                Se você acredita que sua música ainda não foi cadastrada, solicite uma revisão humana.
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}
                                                {/* Tab Switcher Premium */}
                                                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full min-w-0">
                                                    <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-2xl border border-slate-200 w-full sm:w-auto sm:flex gap-1 min-w-0">
                                                        {[
                                                            { id: 'words', shortLabel: 'Palavra', label: 'Por Palavra', icon: 'fa-font' },
                                                            { id: 'phrases', shortLabel: 'Frase', label: 'Por Frase', icon: 'fa-align-left' },
                                                            { id: 'full', shortLabel: 'Completa', label: 'Letra Completa', icon: 'fa-file-alt' }
                                                        ].map(tab => (
                                                            <button
                                                                key={tab.id}
                                                                type="button"
                                                                onClick={() => setActiveTransTab(tab.id)}
                                                                className={`flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-6 py-2 rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-wider transition-all duration-300 whitespace-nowrap min-w-0 ${activeTransTab === tab.id ? 'bg-white text-indigo-600 shadow-sm border border-indigo-100' : 'text-slate-400 hover:text-slate-600'}`}
                                                            >
                                                                <i className={`fas ${tab.icon} text-[9px] sm:text-[10px] shrink-0`}></i>
                                                                <span className="inline sm:hidden">{tab.shortLabel}</span>
                                                                <span className="hidden sm:inline">{tab.label}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100 whitespace-nowrap shrink-0">
                                                            {transcriptionData.length} segmentos • {transcriptionData.reduce((acc, s) => acc + s.words.length, 0)} palavras
                                                        </span>
                                                        {/* Cronômetro da Música em Tempo Real em Segundos */}
                                                        <div className="flex items-center gap-2 bg-slate-900 text-white px-3 py-1 rounded-xl border border-slate-800 shadow-sm shrink-0">
                                                            <span className={`w-2 h-2 rounded-full shrink-0 ${isAnyAudioPlaying ? 'bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400' : 'bg-slate-500'}`}></span>
                                                            <span className="text-[8px] font-black uppercase tracking-wider text-slate-400 font-sans">Tempo:</span>
                                                            <span className="text-xs font-mono font-black tracking-wider text-emerald-400">
                                                                {Number(currentPlaybackTime || 0).toFixed(2)}s
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div key={transcriptionVersion} className="bg-white rounded-2xl sm:rounded-[32px] border border-slate-100 shadow-sm overflow-hidden min-h-[350px] sm:min-h-[400px] flex flex-col min-w-0">
                                                    {/* ABA 1: EDIÇÃO POR PALAVRA E CONTROLE DE TIMING */}
                                                    {activeTransTab === 'words' && (
                                                        <>
                                                            {/* Barra Superior com Ações Globais de Sincronização (FIXA, FORA DO CONTAINER DE SCROLL) */}
                                                            <div className="p-3.5 sm:p-5 bg-gradient-to-r from-indigo-50/90 via-blue-50/50 to-slate-50 border-b border-indigo-100/90 space-y-3 shrink-0">
                                                                {/* Texto Explicativo ACIMA dos botões */}
                                                                <div className="flex items-center gap-2.5 min-w-0">
                                                                    <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xs shadow-sm shadow-indigo-200 shrink-0">
                                                                        <i className="fas fa-wave-square"></i>
                                                                    </div>
                                                                    <div className="min-w-0">
                                                                        <h6 className="text-xs font-black text-slate-800 uppercase tracking-tight flex items-center gap-1.5">
                                                                            Sincronização de Palavras
                                                                            <span className="text-[9px] bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.2 rounded-md shrink-0">IA</span>
                                                                        </h6>
                                                                        <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium">Ajuste individual de tempo ou sincronização pela transcrição</p>
                                                                    </div>
                                                                </div>

                                                                {/* Grupo de Botões em apenas uma linha horizontal abaixo do texto */}
                                                                <div className="flex items-center gap-2 sm:gap-2.5 flex-nowrap overflow-x-auto custom-scrollbar pt-0.5 pb-1">
                                                                    {/* Botão Play Geral para tocar todas sucessivamente */}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            if (!transcriptionData || transcriptionData.length === 0) return;
                                                                            if (playingId === 'words-continuous-play' && isAnyAudioPlaying) {
                                                                                stopAllAudioPlayback();
                                                                            } else {
                                                                                const start = Number(transcriptionData[0]?.startTime || 0);
                                                                                const end = Number(transcriptionData[transcriptionData.length - 1]?.endTime || 0);
                                                                                playAudioSegment(start, end, 'words-continuous-play');
                                                                            }
                                                                        }}
                                                                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap shrink-0 ${
                                                                            playingId === 'words-continuous-play'
                                                                                ? 'bg-rose-500 hover:bg-rose-600 text-white ring-2 ring-rose-300 shadow-rose-200'
                                                                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100'
                                                                        }`}
                                                                        title={playingId === 'words-continuous-play' ? 'Pausar Reprodução' : 'Tocar todas as palavras sucessivamente da música'}
                                                                    >
                                                                        <i className={`fas ${playingId === 'words-continuous-play' ? 'fa-pause' : 'fa-play'} text-[9px]`}></i>
                                                                        <span className="whitespace-nowrap">{playingId === 'words-continuous-play' ? 'PAUSE' : 'PLAY GERAL'}</span>
                                                                    </button>

                                                                    {/* Grupo Agrupado de Distribuição */}
                                                                    <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/90 shadow-2xs gap-1 shrink-0">
                                                                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 px-1.5 py-0.5 flex items-center gap-1 select-none shrink-0" title="Distribuição de Tempo">
                                                                            <i className="fas fa-sliders text-[9px] text-slate-400"></i>
                                                                            <span>Distribuir:</span>
                                                                        </span>

                                                                        <button
                                                                            type="button"
                                                                            onClick={handleDistributeAllByTranscription}
                                                                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-white hover:bg-indigo-600 text-indigo-700 hover:text-white border border-slate-200/70 shadow-2xs hover:shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
                                                                            title="Transcrição: Aplicar a duração original de cada palavra da transcrição em toda a música"
                                                                        >
                                                                            <i className="fas fa-file-lines text-[9px] text-indigo-500"></i>
                                                                            <span>Transcrição</span>
                                                                        </button>
                                                                    </div>

                                                                    {/* Opção para Visualizar Somente as Células Dissincronizadas */}
                                                                    <div className="inline-flex items-center bg-slate-100/90 p-1 rounded-xl border border-slate-200/90 shadow-2xs gap-1 shrink-0">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setFilterOnlyDesynced(false)}
                                                                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap ${
                                                                                !filterOnlyDesynced
                                                                                    ? 'bg-white text-slate-800 shadow-2xs border border-slate-200 font-black'
                                                                                    : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
                                                                            }`}
                                                                            title="Visualizar todas as células da música"
                                                                        >
                                                                            <i className="fas fa-list text-[9px]"></i>
                                                                            <span>Todas ({transcriptionData.length})</span>
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                if (desyncedIndices.length > 0) {
                                                                                    setFilterOnlyDesynced(prev => !prev);
                                                                                }
                                                                            }}
                                                                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap ${
                                                                                filterOnlyDesynced
                                                                                    ? 'bg-amber-500 text-white shadow-xs ring-1 ring-amber-300'
                                                                                    : (desyncedIndices.length > 0
                                                                                        ? 'bg-amber-100/90 hover:bg-amber-200 text-amber-800 border border-amber-300/80 animate-pulse'
                                                                                        : 'text-slate-400 hover:bg-white/40 cursor-default')
                                                                            }`}
                                                                            title={desyncedIndices.length > 0 ? (filterOnlyDesynced ? "Exibindo somente dissincronizadas. Clique para ver todas." : "Filtrar para ver somente as células dissincronizadas") : "Nenhuma célula dissincronizada"}
                                                                        >
                                                                            <i className={`fas fa-triangle-exclamation text-[9px] ${filterOnlyDesynced ? 'text-white' : (desyncedIndices.length > 0 ? 'text-amber-600' : 'text-slate-400')}`}></i>
                                                                            <span>Somente Dissincronizadas</span>
                                                                            {desyncedIndices.length > 0 && (
                                                                                <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-mono font-black ${
                                                                                    filterOnlyDesynced ? 'bg-amber-700/60 text-white' : 'bg-amber-200 text-amber-900'
                                                                                }`}>
                                                                                    {desyncedIndices.length}
                                                                                </span>
                                                                            )}
                                                                        </button>
                                                                    </div>

                                                                    {desyncedIndices.length === 0 && (
                                                                        <div className="px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs flex items-center gap-1.5 whitespace-nowrap shrink-0 select-none">
                                                                            <i className="fas fa-circle-check text-xs text-emerald-600"></i>
                                                                            <span className="whitespace-nowrap">Todas Sincronizadas</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Container Rolável com os Cards das Frases */}
                                                            <div ref={phrasesScrollContainerRef} className="p-3 sm:p-6 pt-5 sm:pt-6 space-y-4 sm:space-y-6 max-h-[600px] overflow-y-auto custom-scrollbar scroll-smooth min-w-0">
                                                                {filterOnlyDesynced && (
                                                                    <div className="flex items-center justify-between p-3.5 px-4 bg-amber-50/90 border border-amber-300/80 rounded-2xl text-[11px] text-amber-900 shadow-2xs mb-6 sm:mb-8">
                                                                        <span className="font-bold flex items-center gap-2">
                                                                            <i className="fas fa-filter text-amber-600 text-xs"></i>
                                                                            <span>Exibindo somente as <strong>{desyncedIndices.length}</strong> células dissincronizadas ou com problemas de transcrição.</span>
                                                                        </span>
                                                                        <div className="flex items-center gap-2 shrink-0">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => setFilterOnlyDesynced(false)}
                                                                                className="text-[10px] font-black text-amber-800 hover:text-amber-950 uppercase tracking-wider bg-white/90 hover:bg-white px-2.5 py-1 rounded-lg border border-amber-300 shadow-2xs cursor-pointer transition-all active:scale-95"
                                                                            >
                                                                                Ver Todas ({transcriptionData.length})
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                {filterOnlyDesynced && desyncedIndices.length === 0 ? (
                                                                    <div className="p-8 text-center bg-emerald-50/60 rounded-3xl border border-emerald-200 space-y-3">
                                                                        <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xl shadow-xs">
                                                                            <i className="fas fa-circle-check"></i>
                                                                        </div>
                                                                        <h5 className="text-sm font-black text-emerald-950 uppercase tracking-wider">Todas as Células Sincronizadas!</h5>
                                                                        <p className="text-xs text-emerald-700">Nenhuma célula dissincronizada ou com problema encontrada nesta música.</p>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setFilterOnlyDesynced(false)}
                                                                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-xs cursor-pointer transition-all active:scale-95"
                                                                        >
                                                                            Ver Todas as Células
                                                                        </button>
                                                                    </div>
                                                                ) : (
                                                                    transcriptionData.map((segment, sIdx) => {
                                                                        const phraseDuration = Math.max(0.1, Number((segment.endTime - segment.startTime).toFixed(2)));
                                                                        const nextSegment = transcriptionData[sIdx + 1];
                                                                        const prevSegment = transcriptionData[sIdx - 1];
                                                                        const syncStatus = getSegmentSyncStatus(segment, prevSegment);

                                                                        if (filterOnlyDesynced && !syncStatus.isDesynced) {
                                                                            return null;
                                                                        }

                                                                        const phraseWindowEnd = nextSegment ? Number(nextSegment.startTime || segment.endTime) : Number(segment.endTime || 0);
                                                                        const hasPlaybackStarted = (currentPlaybackTime > 0) || isAnyAudioPlaying;
                                                                        const isThisPhraseActive = hasPlaybackStarted && (currentPlaybackTime >= (segment.startTime - 0.05)) && (currentPlaybackTime < (phraseWindowEnd + 0.05));
                                                                        return (
                                                                            <React.Fragment key={sIdx}>
                                                                            <div
                                                                                id={`transcription-phrase-card-${sIdx}`}
                                                                                className={`relative p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl border group/row transition-all duration-300 min-w-0 ${
                                                                                    isThisPhraseActive
                                                                                        ? 'bg-indigo-50/90 border-indigo-400 ring-2 ring-indigo-300 shadow-lg scale-[1.01]'
                                                                                        : (syncStatus.isDesynced
                                                                                            ? 'bg-amber-50/35 border-amber-300/80 hover:bg-amber-50/60 hover:border-amber-400 ring-1 ring-amber-200/50 shadow-xs'
                                                                                            : 'bg-slate-50/60 border-slate-100/90 hover:bg-white hover:border-indigo-100/80 shadow-xs')
                                                                                }`}
                                                                            >
                                                                            {/* Badge Flutuante no Canto Superior Direito da Borda da Célula */}
                                                                            {syncStatus.isDesynced && (
                                                                                <span 
                                                                                    className="absolute -top-3 right-6 z-10 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300 shadow-xs cursor-help select-none"
                                                                                    title={`Atenção aos tempos:\n• ${syncStatus.issues.join('\n• ')}`}
                                                                                >
                                                                                    <i className="fas fa-triangle-exclamation text-[9px] text-amber-600"></i>
                                                                                    <span>Dissincronizada</span>
                                                                                </span>
                                                                            )}

                                                                            {/* Linha 1 do Header da Frase: Tempos, Play Celular, Início e Fim */}
                                                                            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 pb-2.5 border-b border-slate-100/80">
                                                                                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                                                                                    {/* Badge Indexador Numérico da Frase */}
                                                                                    <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-lg bg-slate-900 text-white font-mono font-black text-[10px] shadow-xs shrink-0 border border-slate-700/50" title={`Frase #${sIdx + 1}`}>
                                                                                        #{sIdx + 1}
                                                                                    </span>

                                                                                    <span className="text-[10px] font-mono tabular-nums font-black text-blue-600 bg-blue-50/90 px-2.5 py-1 rounded-xl border border-blue-100 shadow-xs flex items-center gap-1.5 shrink-0">
                                                                                        <i className="fas fa-clock text-[9px] text-blue-400"></i>
                                                                                        <span>{new Date(segment.startTime * 1000).toISOString().substr(14, 5)} → {new Date(segment.endTime * 1000).toISOString().substr(14, 5)}</span>
                                                                                        <span className="text-[9px] text-blue-400 font-semibold min-w-[38px] text-right inline-block">({phraseDuration}s)</span>
                                                                                    </span>
                                                                                    
                                                                                    {/* Play Celular (Individual) e Play Contínuo (Verde a partir da Célula em Diante) */}
                                                                                    {(() => {
                                                                                        const isPhraseCellPlaying = ((playingId === `phrase-${sIdx}`) || (playingId === `s-phrase-${sIdx}`)) && isAnyAudioPlaying;
                                                                                        const isContinuousMode = isAnyAudioPlaying && Boolean(
                                                                                            playingId && (
                                                                                                playingId.startsWith('phrase-cont-') || 
                                                                                                playingId === 'phrases-continuous-play' || 
                                                                                                playingId === 'words-continuous-play' || 
                                                                                                playingId === 'full-lyrics'
                                                                                            )
                                                                                        );
                                                                                        const isPhraseContPlaying = isAnyAudioPlaying && (
                                                                                            (isContinuousMode && isThisPhraseActive) ||
                                                                                            (playingId === `phrase-cont-${sIdx}` && (currentPlaybackTime <= (phraseWindowEnd + 0.05)))
                                                                                        );
                                                                                        const prevSeg = sIdx > 0 ? transcriptionData[sIdx - 1] : null;
                                                                                        const minValidStart = sIdx > 0 && prevSeg ? Number((Number(prevSeg.endTime || 0) + 0.01).toFixed(2)) : 0;
                                                                                        let segStart = Math.max(0, Number(segment.startTime ?? 0));
                                                                                        if (sIdx > 0 && segStart <= 0.05 && minValidStart > 0) {
                                                                                            segStart = minValidStart;
                                                                                        }
                                                                                        const rawEnd = Number(segment.endTime);
                                                                                        const lastWordEnd = (segment.words && segment.words.length > 0)
                                                                                            ? Number(segment.words[segment.words.length - 1]?.end)
                                                                                            : null;
                                                                                        const segEnd = (isFinite(rawEnd) && rawEnd > segStart)
                                                                                            ? rawEnd
                                                                                            : (lastWordEnd && lastWordEnd > segStart ? lastWordEnd : segStart + 3);

                                                                                        const fullEnd = Number(
                                                                                            transcriptionData?.[transcriptionData.length - 1]?.endTime || 
                                                                                            audioRef.current?.duration || 
                                                                                            preGuiaRef.current?.duration || 
                                                                                            data.audio_duration || 
                                                                                            9999
                                                                                        );

                                                                                        return (
                                                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                                                {/* 1. Play Individual da Célula */}
                                                                                                <button 
                                                                                                    type="button" 
                                                                                                    onClick={() => {
                                                                                                        if (isPhraseCellPlaying) {
                                                                                                            stopAllAudioPlayback();
                                                                                                        } else {
                                                                                                            playAudioSegment(segStart, segEnd, `phrase-${sIdx}`);
                                                                                                        }
                                                                                                    }}
                                                                                                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                                                                                                        isPhraseCellPlaying 
                                                                                                            ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 ring-2 ring-indigo-200 scale-105' 
                                                                                                            : 'bg-white text-indigo-600 hover:bg-indigo-600 hover:text-white border border-indigo-100'
                                                                                                    }`}
                                                                                                    title={isPhraseCellPlaying ? `Pausar célula #${sIdx + 1}` : `Ouvir somente esta célula #${sIdx + 1} (${phraseDuration}s)`}
                                                                                                >
                                                                                                    <i className={`fas ${isPhraseCellPlaying ? 'fa-pause' : 'fa-play'} text-[10px] ${!isPhraseCellPlaying ? 'ml-0.5' : ''}`}></i>
                                                                                                </button>

                                                                                                {/* 2. Segundo Play (Verde): Toca a partir desta célula em diante até o fim da música */}
                                                                                                <button 
                                                                                                    type="button" 
                                                                                                    onClick={() => {
                                                                                                        if (isPhraseContPlaying) {
                                                                                                            stopAllAudioPlayback();
                                                                                                        } else {
                                                                                                            playAudioSegment(segStart, fullEnd, `phrase-cont-${sIdx}`);
                                                                                                        }
                                                                                                    }}
                                                                                                    className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                                                                                                        isPhraseContPlaying 
                                                                                                            ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200 ring-2 ring-emerald-300 scale-105 animate-pulse' 
                                                                                                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200/80'
                                                                                                    }`}
                                                                                                    title={isPhraseContPlaying ? `Pausar execução contínua (Célula #${sIdx + 1})` : `Executar a partir da célula #${sIdx + 1} em diante até o final da música`}
                                                                                                >
                                                                                                    <i className={`fas ${isPhraseContPlaying ? 'fa-pause' : 'fa-forward-step'} text-[10px]`}></i>
                                                                                                </button>
                                                                                            </div>
                                                                                        );
                                                                                    })()}

                                                                                    {/* Controles de Início e Fim da Frase (sem botões + e -, mantidos no modal maximizar) */}
                                                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                                                        <div className="flex items-center gap-1.5 bg-white px-2 py-0.5 rounded-xl border border-slate-200/80 shadow-2xs">
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={(e) => handlePhraseStartClick(sIdx, e)}
                                                                                                onDoubleClick={(e) => {
                                                                                                    if (e && e.preventDefault) e.preventDefault();
                                                                                                    lastPhraseStartClickTimeRef.current = { idx: -1, time: 0 };
                                                                                                    handleSnapPhraseToPrevious(sIdx);
                                                                                                }}
                                                                                                className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-200/80 transition-all cursor-pointer shadow-2xs active:scale-95 flex items-center gap-1 select-none"
                                                                                                title="Clique: captura tempo atual da música | Duplo clique: cola no final da frase anterior (+0.01s)"
                                                                                            >
                                                                                                <i className="fas fa-crosshairs text-[7px]"></i>
                                                                                                Início
                                                                                            </button>
                                                                                            <span className="text-[9px] font-mono tabular-nums font-black text-slate-700 min-w-[42px] text-center inline-block shrink-0 select-none">{segment.startTime.toFixed(2)}s</span>
                                                                                        </div>

                                                                                        <div className="flex items-center gap-1.5 bg-white px-2 py-0.5 rounded-xl border border-slate-200/80 shadow-2xs">
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={(e) => handlePhraseEndClick(sIdx, e)}
                                                                                                onDoubleClick={(e) => {
                                                                                                    if (e && e.preventDefault) e.preventDefault();
                                                                                                    lastPhraseEndClickTimeRef.current = { idx: -1, time: 0 };
                                                                                                    handleSnapPhraseToNext(sIdx);
                                                                                                }}
                                                                                                className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-200/80 transition-all cursor-pointer shadow-2xs active:scale-95 flex items-center gap-1 select-none"
                                                                                                title="Clique: captura tempo atual da música | Duplo clique: cola no início da próxima frase (-0.01s)"
                                                                                            >
                                                                                                <i className="fas fa-crosshairs text-[7px]"></i>
                                                                                                Fim
                                                                                            </button>
                                                                                            <span className="text-[9px] font-mono tabular-nums font-black text-slate-700 min-w-[42px] text-center inline-block shrink-0 select-none">{segment.endTime.toFixed(2)}s</span>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>

                                                                                {/* Ações da Frase: Ajustar, Lixeira e Confiança da IA */}
                                                                                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">


                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => setMaximizedTimingSegment(sIdx)}
                                                                                        className={`px-2.5 py-1 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all flex items-center gap-1 shadow-2xs cursor-pointer active:scale-95 ${
                                                                                            syncStatus.isDesynced
                                                                                                ? 'bg-amber-500 hover:bg-amber-600 text-white border border-amber-500 shadow-amber-200 ring-1 ring-amber-300'
                                                                                                : 'bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 border border-slate-200/80 hover:border-indigo-200'
                                                                                        }`}
                                                                                        title={syncStatus.isDesynced ? `Ajustar tempos desta frase (${syncStatus.issues.join(' • ')})` : "Ajustar início e fim da pronúncia das palavras (Modo Maximizado)"}
                                                                                    >
                                                                                        <i className={`fas fa-sliders-h text-[8px] ${syncStatus.isDesynced ? 'text-white' : 'text-indigo-500'}`}></i>
                                                                                        <span>Ajustar</span>
                                                                                    </button>

                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => confirmDeleteSegment(sIdx)}
                                                                                        className="w-7 h-7 rounded-xl flex items-center justify-center bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-500 border border-slate-200 transition-all cursor-pointer shadow-2xs active:scale-95"
                                                                                        title="Excluir esta frase"
                                                                                    >
                                                                                        <i className="fas fa-trash-alt text-[9px]"></i>
                                                                                    </button>

                                                                                    <div 
                                                                                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${segment.confidence > 0.8 ? 'bg-emerald-400' : (segment.confidence > 0.5 ? 'bg-amber-400' : 'bg-rose-400')}`} 
                                                                                        title={`Confiança da IA no áudio: ${Math.round((segment.confidence || 1) * 100)}% (Verde: >80%, Amarelo: 50-80%, Vermelho: <50%)`}
                                                                                    ></div>

                                                                                    {/* Botões Copiar e Colar Estrutura e Durações da Célula */}
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => handleCopySegmentTiming(sIdx)}
                                                                                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-2xs active:scale-95 border ${
                                                                                            copiedSegmentTiming?.sourceIndex === sIdx
                                                                                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-indigo-100 ring-2 ring-indigo-200'
                                                                                                : 'bg-white hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 border-slate-200'
                                                                                        }`}
                                                                                        title={
                                                                                            copiedSegmentTiming?.sourceIndex === sIdx
                                                                                                ? `Estrutura desta célula #${sIdx + 1} copiada na memória`
                                                                                                : `Copiar estrutura de palavras e durações da célula #${sIdx + 1}`
                                                                                        }
                                                                                    >
                                                                                        <i className={`fas fa-copy text-[10px] ${copiedSegmentTiming?.sourceIndex === sIdx ? 'text-white' : ''}`}></i>
                                                                                    </button>

                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={() => handlePasteSegmentTiming(sIdx)}
                                                                                        disabled={!copiedSegmentTiming}
                                                                                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all shadow-2xs border ${
                                                                                            !copiedSegmentTiming
                                                                                                ? 'bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed opacity-50'
                                                                                                : 'bg-white hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 border-slate-200 cursor-pointer active:scale-95'
                                                                                        }`}
                                                                                        title={
                                                                                            copiedSegmentTiming
                                                                                                ? `Colar estrutura de durações copiada da célula #${copiedSegmentTiming.sourceIndex + 1} nesta célula #${sIdx + 1}`
                                                                                                : 'Copie primeiro a estrutura de outra célula para habilitar a colagem'
                                                                                        }
                                                                                    >
                                                                                        <i className="fas fa-paste text-[10px]"></i>
                                                                                    </button>

                                                                                    {/* Botão Desfazer Colagem (Apenas na célula onde a colagem foi efetuada) */}
                                                                                    {segment.backupBeforePaste && (
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => handleUndoPasteSegmentTiming(sIdx)}
                                                                                            className="w-7 h-7 rounded-xl flex items-center justify-center bg-amber-50 hover:bg-amber-100 text-amber-600 hover:text-amber-700 border border-amber-300 transition-all cursor-pointer shadow-2xs active:scale-95 animate-fadeIn"
                                                                                            title={`Desfazer colagem e restaurar tempos e durações originais da célula #${sIdx + 1}`}
                                                                                        >
                                                                                            <i className="fas fa-undo-alt text-[10px]"></i>
                                                                                        </button>
                                                                                    )}
                                                                                </div>
                                                                            </div>

                                                                            {/* Lista de Palavras em Pills */}
                                                                            <div className="flex flex-wrap gap-2 sm:gap-2.5 items-center">
                                                                                {segment.words.map((word, wIdx) => {
                                                                                    const prevWord = segment.words[wIdx - 1];
                                                                                    const wordIssue = getWordSyncIssue(word, prevWord, segment);
                                                                                    const isExplicitWordPlaying = playingId === `word-${sIdx}-${wIdx}`;
                                                                                    const isCurrentTimeInWord = hasPlaybackStarted && (currentPlaybackTime >= (word.start - 0.05)) && (currentPlaybackTime <= (word.end + 0.05));
                                                                                    const isWordActive = isExplicitWordPlaying || isCurrentTimeInWord;

                                                                                    return (
                                                                                        <div 
                                                                                            key={wIdx} 
                                                                                            className={`group/word relative flex items-center gap-1.5 rounded-xl sm:rounded-2xl px-2.5 py-1.5 transition-all duration-150 border ${
                                                                                                isWordActive
                                                                                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-200 scale-105 z-10 ring-2 ring-indigo-300'
                                                                                                    : (wordIssue
                                                                                                        ? 'bg-amber-50/70 border-amber-300 text-slate-800 shadow-2xs hover:border-amber-400'
                                                                                                        : 'bg-white hover:bg-blue-50/60 focus-within:bg-blue-50 border-slate-200/80 hover:border-blue-200 focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-100 shadow-xs')
                                                                                            }`}
                                                                                            title={wordIssue ? `Alerta de Sincronia: ${wordIssue}` : undefined}
                                                                                        >
                                                                                            {wordIssue && !isWordActive && (
                                                                                                <i className="fas fa-circle-exclamation text-[9px] text-amber-500 shrink-0" title={wordIssue}></i>
                                                                                            )}
                                                                                            <input 
                                                                                                type="text"
                                                                                                value={word.text}
                                                                                                onChange={(e) => handleUpdateWord(sIdx, wIdx, e.target.value)}
                                                                                                className={`transcription-word-input w-auto min-w-[24px] bg-transparent border-0 p-0 text-sm font-black outline-none focus:outline-none focus:ring-0 focus:border-0 ${
                                                                                                    isWordActive ? 'text-white' : 'text-slate-800'
                                                                                                }`}
                                                                                                style={{ 
                                                                                                    width: `${Math.max(word.text.length, 1)}ch`,
                                                                                                    outline: 'none',
                                                                                                    boxShadow: 'none',
                                                                                                    border: 'none',
                                                                                                    WebkitTapHighlightColor: 'transparent'
                                                                                                }}
                                                                                            />
                                                                                            
                                                                                            <button 
                                                                                                type="button" 
                                                                                                onClick={() => playAudioSegment(word.start, word.end, `word-${sIdx}-${wIdx}`)}
                                                                                                className={`w-5 h-5 rounded-lg flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                                                                                                    isWordActive 
                                                                                                        ? 'bg-white/20 text-white border border-white/40 shadow-xs' 
                                                                                                        : 'bg-blue-50 text-blue-600 hover:bg-indigo-600 hover:text-white border border-blue-100'
                                                                                                }`}
                                                                                                title={isWordActive ? "Pausar Palavra" : `Ouvir Palavra (${word.start}s - ${word.end}s)`}
                                                                                            >
                                                                                                <i className={`fas ${isWordActive ? 'fa-volume-high animate-pulse' : 'fa-volume-up'} text-[8px]`}></i>
                                                                                            </button>
                                                                                        </div>
                                                                                    );
                                                                                })}
                                                                            </div>

                                                                        </div>

                                                                        {/* Botão Circular + para Adicionar Linha Entre as Frases */}
                                                                        {!filterOnlyDesynced && sIdx < transcriptionData.length - 1 && (
                                                                            <div className="relative flex items-center justify-center my-0.5 py-0.5 mb-[18px] group/insert">
                                                                                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                                                                    <div className="w-full border-t border-dashed border-slate-200/90 group-hover/insert:border-indigo-300 transition-colors"></div>
                                                                                </div>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => handleAddSegment(sIdx)}
                                                                                    className="relative z-10 w-7 h-7 rounded-full bg-white hover:bg-indigo-600 text-slate-400 hover:text-white border border-slate-200 hover:border-indigo-600 shadow-2xs hover:shadow-md flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95 group-hover/insert:scale-110"
                                                                                    title="Adicionar nova linha aqui"
                                                                                >
                                                                                    <i className="fas fa-plus text-[10px]"></i>
                                                                                </button>
                                                                            </div>
                                                                        )}
                                                                    </React.Fragment>
                                                                );
                                                            })
                                                        )}

                                                            {/* Botão para Adicionar Nova Frase / Segmento no Final */}
                                                            {!filterOnlyDesynced && (
                                                                <div className="pt-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleAddSegment()}
                                                                        className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/50 hover:bg-indigo-50 text-indigo-600 font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98"
                                                                    >
                                                                        <i className="fas fa-plus-circle text-sm"></i>
                                                                        Adicionar Nova Frase / Segmento no Final
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </>
                                                )}

                                                    {/* ABA 2: VISÃO POR FRASE (Editável e Unificada com Execução Sucessiva) */}
                                                    {activeTransTab === 'phrases' && (() => {
                                                        const activePlayer = (data.audio_file || previews.audio || audioRef.current?.src) ? audioRef.current : preGuiaRef.current;
                                                        const rawDuration = (activePlayer?.duration && isFinite(activePlayer.duration) && activePlayer.duration > 0)
                                                            ? activePlayer.duration
                                                            : (transcriptionData && transcriptionData.length > 0 ? Number(transcriptionData[transcriptionData.length - 1]?.endTime || 0) : 0);
                                                        const fullTrackDuration = rawDuration > 0 ? rawDuration : (data.audio_duration ? Number(data.audio_duration) : 180);

                                                        return (
                                                            <>
                                                                {/* Barra Superior com Ações de Execução Contínua e Configurações */}
                                                                <div className="p-3.5 sm:p-5 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-slate-50 border-b border-indigo-100/90 space-y-3 shrink-0">
                                                                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 min-w-0">
                                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                                            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xs shadow-sm shadow-indigo-200 shrink-0">
                                                                                <i className="fas fa-align-left"></i>
                                                                            </div>
                                                                            <div className="min-w-0">
                                                                                <h6 className="text-xs font-black text-slate-800 uppercase tracking-tight flex items-center gap-1.5">
                                                                                    Visão por Frases & Encadeamento Rítmico
                                                                                    <span className="text-[9px] bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.2 rounded-md shrink-0">TEMPO REAL</span>
                                                                                </h6>
                                                                                <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium">Edite versos, ajuste entradas/saídas e ouça em sequência contínua com auto-scroll</p>
                                                                            </div>
                                                                        </div>

                                                                        {/* Controles de Play Global e Toggle de Modo Contínuo */}
                                                                        <div className="flex items-center gap-2 flex-wrap shrink-0">
                                                                            {/* Switch de Modo Contínuo */}
                                                                            <label className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/90 shadow-2xs cursor-pointer select-none hover:border-indigo-300 transition-all" title="Ao clicar no play de qualquer frase, continua tocando as frases seguintes sem parar">
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={continuousPhrasePlay}
                                                                                    onChange={(e) => setContinuousPhrasePlay(e.target.checked)}
                                                                                    className="w-3.5 h-3.5 text-indigo-600 rounded focus:ring-0 border-slate-300 cursor-pointer"
                                                                                />
                                                                                <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">
                                                                                    Execução Contínua
                                                                                </span>
                                                                            </label>

                                                                            {/* Botão Play Sucessivo Global */}
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    if (!transcriptionData || transcriptionData.length === 0) return;
                                                                                    if (playingId === 'phrases-continuous-play') {
                                                                                        playAudioSegment(0, fullTrackDuration, 'phrases-continuous-play');
                                                                                    } else {
                                                                                        const start = (currentPlaybackTime > 0 && currentPlaybackTime < (fullTrackDuration - 0.2)) 
                                                                                            ? currentPlaybackTime 
                                                                                            : Number(transcriptionData[0]?.startTime || 0);
                                                                                        const end = Number(transcriptionData[transcriptionData.length - 1]?.endTime || fullTrackDuration);
                                                                                        playAudioSegment(start, end, 'phrases-continuous-play');
                                                                                    }
                                                                                }}
                                                                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-md active:scale-95 whitespace-nowrap shrink-0 ${
                                                                                    playingId === 'phrases-continuous-play'
                                                                                        ? 'bg-rose-500 hover:bg-rose-600 text-white ring-2 ring-rose-300 shadow-rose-200'
                                                                                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200 hover:shadow-lg'
                                                                                }`}
                                                                                title={playingId === 'phrases-continuous-play' ? 'Pausar Reprodução' : 'Executar todas as frases sucessivamente em sequência'}
                                                                            >
                                                                                <i className={`fas ${playingId === 'phrases-continuous-play' ? 'fa-pause' : 'fa-play'} text-xs`}></i>
                                                                                <span>{playingId === 'phrases-continuous-play' ? 'PAUSE' : 'Executar Todas as Frases'}</span>
                                                                            </button>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                <div ref={phrasesTab2ScrollContainerRef} className="p-3 sm:p-6 space-y-3 sm:space-y-4 max-h-[600px] overflow-y-auto custom-scrollbar scroll-smooth min-w-0">
                                                                    {transcriptionData.map((segment, idx) => {
                                                                        const nextSegment = transcriptionData[idx + 1];
                                                                        const phraseEndThreshold = nextSegment ? Number(nextSegment.startTime || segment.endTime) : Number(segment.endTime || 0);
                                                                        const isPhrasePlaying = (isAnyAudioPlaying && (currentPlaybackTime >= segment.startTime - 0.05) && (currentPlaybackTime < phraseEndThreshold + 0.05))
                                                                            || (playingId === `phrase-${idx}` && isAnyAudioPlaying)
                                                                            || (playingId === `phrase-cont-${idx}` && isAnyAudioPlaying && (currentPlaybackTime < phraseEndThreshold + 0.05));
                                                                        const phraseDuration = (Math.max(0, segment.endTime - segment.startTime)).toFixed(2);

                                                                        return (
                                                                            <React.Fragment key={idx}>
                                                                                <div 
                                                                                    id={`transcription-phrase-card-tab2-${idx}`}
                                                                                    className={`flex flex-col gap-2.5 p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl transition-all border ${
                                                                                        isPhrasePlaying
                                                                                            ? 'bg-indigo-50 border-indigo-200 ring-2 ring-indigo-100 shadow-sm scale-[1.01]'
                                                                                            : 'bg-white hover:bg-blue-50/60 focus-within:bg-blue-50 border-slate-200/80 hover:border-blue-200 focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-100 shadow-xs'
                                                                                    }`}
                                                                                >
                                                                                    {/* Linha Superior: Controles de Tempo, Badges, Play e Excluir */}
                                                                                    <div className="flex items-center justify-between gap-2.5 flex-wrap pb-2.5 border-b border-slate-100">
                                                                                        {/* Lado Esquerdo: Badge Numérico da Frase + Timestamp de Início */}
                                                                                        <div className="flex items-center gap-2 shrink-0">
                                                                                            <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-lg bg-slate-900 text-white font-mono font-black text-[10px] shadow-xs shrink-0 border border-slate-700/50" title={`Frase #${idx + 1}`}>
                                                                                                #{idx + 1}
                                                                                            </span>
                                                                                            <span className="text-[10px] sm:text-[11px] font-black text-blue-600/70 font-mono tracking-tight bg-blue-50 px-2.5 py-1 rounded-xl border border-blue-100/60 shadow-xs">
                                                                                                {new Date(segment.startTime * 1000).toISOString().substr(14, 5)}
                                                                                            </span>
                                                                                        </div>

                                                                                        {/* Lado Direito: Início, Fim, Duração, Play e Excluir */}
                                                                                        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 flex-wrap">
                                                                                            {/* Controles de Início e Fim com precisão de HoldStepButton (0.01s) */}
                                                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                                                <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-xl border border-slate-200/80 shadow-2xs">
                                                                                                    <button
                                                                                                        type="button"
                                                                                                        onClick={(e) => handlePhraseStartClick(idx, e)}
                                                                                                        onDoubleClick={(e) => {
                                                                                                            if (e && e.preventDefault) e.preventDefault();
                                                                                                            lastPhraseStartClickTimeRef.current = { idx: -1, time: 0 };
                                                                                                            handleSnapPhraseToPrevious(idx);
                                                                                                        }}
                                                                                                        className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-200/80 transition-all cursor-pointer shadow-2xs active:scale-95 flex items-center gap-1 select-none"
                                                                                                        title="Clique: captura tempo atual da música | Duplo clique: cola no final da frase anterior (+0.01s)"
                                                                                                    >
                                                                                                        <i className="fas fa-crosshairs text-[7px]"></i>
                                                                                                        Início
                                                                                                    </button>
                                                                                                    <HoldStepButton
                                                                                                        onStep={(step) => handleAdjustSegmentTiming(idx, -step, 0)}
                                                                                                        onRelease={() => playSegmentSnippetOnRelease(idx)}
                                                                                                        className="w-5 h-5 rounded bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs flex items-center justify-center cursor-pointer border border-slate-200/60 shadow-xs"
                                                                                                        title="Adiantar início da frase (-0.01s)"
                                                                                                    >
                                                                                                        -
                                                                                                    </HoldStepButton>
                                                                                                    <span className="text-[9px] font-mono tabular-nums font-black text-slate-700 w-[48px] text-center inline-block shrink-0 select-none">{segment.startTime.toFixed(2)}s</span>
                                                                                                    <HoldStepButton
                                                                                                        onStep={(step) => handleAdjustSegmentTiming(idx, step, 0)}
                                                                                                        onRelease={() => playSegmentSnippetOnRelease(idx)}
                                                                                                        className="w-5 h-5 rounded bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs flex items-center justify-center cursor-pointer border border-slate-200/60 shadow-xs"
                                                                                                        title="Atrasar início da frase (+0.01s)"
                                                                                                    >
                                                                                                        +
                                                                                                    </HoldStepButton>
                                                                                                </div>

                                                                                                <div className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-xl border border-slate-200/80 shadow-2xs">
                                                                                                    <button
                                                                                                        type="button"
                                                                                                        onClick={(e) => handlePhraseEndClick(idx, e)}
                                                                                                        onDoubleClick={(e) => {
                                                                                                            if (e && e.preventDefault) e.preventDefault();
                                                                                                            lastPhraseEndClickTimeRef.current = { idx: -1, time: 0 };
                                                                                                            handleSnapPhraseToNext(idx);
                                                                                                        }}
                                                                                                        className="text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-200/80 transition-all cursor-pointer shadow-2xs active:scale-95 flex items-center gap-1 select-none"
                                                                                                        title="Clique: captura tempo atual da música | Duplo clique: cola no início da próxima frase (-0.01s)"
                                                                                                    >
                                                                                                        <i className="fas fa-crosshairs text-[7px]"></i>
                                                                                                        Fim
                                                                                                    </button>
                                                                                                    <HoldStepButton
                                                                                                        onStep={(step) => handleAdjustSegmentTiming(idx, 0, -step)}
                                                                                                        onRelease={() => playSegmentSnippetOnRelease(idx)}
                                                                                                        className="w-5 h-5 rounded bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs flex items-center justify-center cursor-pointer border border-slate-200/60 shadow-xs"
                                                                                                        title="Encurtar fim da frase (-0.01s)"
                                                                                                    >
                                                                                                        -
                                                                                                    </HoldStepButton>
                                                                                                    <span className="text-[9px] font-mono tabular-nums font-black text-slate-700 w-[48px] text-center inline-block shrink-0 select-none">{segment.endTime.toFixed(2)}s</span>
                                                                                                    <HoldStepButton
                                                                                                        onStep={(step) => handleAdjustSegmentTiming(idx, 0, step)}
                                                                                                        onRelease={() => playSegmentSnippetOnRelease(idx)}
                                                                                                        className="w-5 h-5 rounded bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold text-xs flex items-center justify-center cursor-pointer border border-slate-200/60 shadow-xs"
                                                                                                        title="Esticar fim da frase (+0.01s)"
                                                                                                    >
                                                                                                        +
                                                                                                    </HoldStepButton>
                                                                                                </div>

                                                                                                <span className="text-[9px] font-mono font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-xl border border-slate-200/60 shadow-2xs" title="Duração da frase">
                                                                                                    {phraseDuration}s
                                                                                                </span>
                                                                                            </div>

                                                                                            {/* Botão Play / Pause da Frase (Individual ou Contínuo) */}
                                                                                            {(() => {
                                                                                                const prevSeg = idx > 0 ? transcriptionData[idx - 1] : null;
                                                                                                const minValidStart = idx > 0 && prevSeg ? Number((Number(prevSeg.endTime) + 0.01).toFixed(2)) : 0;
                                                                                                let segStart = Math.max(0, Number(segment.startTime ?? 0));
                                                                                                if (idx > 0 && segStart <= 0.05 && minValidStart > 0) {
                                                                                                    segStart = minValidStart;
                                                                                                }
                                                                                                const rawEnd = Number(segment.endTime);
                                                                                                const lastWordEnd = (segment.words && segment.words.length > 0)
                                                                                                    ? Number(segment.words[segment.words.length - 1]?.end)
                                                                                                    : null;
                                                                                                const segEnd = (isFinite(rawEnd) && rawEnd > segStart)
                                                                                                    ? rawEnd
                                                                                                    : (lastWordEnd && lastWordEnd > segStart ? lastWordEnd : segStart + 3);

                                                                                                return (
                                                                                                    <button 
                                                                                                        type="button" 
                                                                                                        onClick={() => {
                                                                                                            if (isPhrasePlaying && isAnyAudioPlaying) {
                                                                                                                stopAllAudioPlayback();
                                                                                                            } else if (continuousPhrasePlay) {
                                                                                                                const end = Number(transcriptionData[transcriptionData.length - 1]?.endTime || fullTrackDuration);
                                                                                                                playAudioSegment(segStart, end, `phrase-cont-${idx}`);
                                                                                                            } else {
                                                                                                                playAudioSegment(segStart, segEnd, `phrase-${idx}`);
                                                                                                            }
                                                                                                        }}
                                                                                                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                                                                                                            isPhrasePlaying 
                                                                                                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-105 ring-2 ring-indigo-300' 
                                                                                                                : 'bg-white text-blue-600 hover:bg-indigo-600 hover:text-white border border-blue-100 shadow-xs'
                                                                                                        }`}
                                                                                                        title={isPhrasePlaying ? "Pausar Frase" : (continuousPhrasePlay ? "Ouvir em sequência contínua a partir desta frase" : "Ouvir Frase Individual")}
                                                                                                    >
                                                                                                        <i className={`fas ${isPhrasePlaying ? 'fa-pause' : 'fa-play'} text-xs ${!isPhrasePlaying ? 'ml-0.5' : ''}`}></i>
                                                                                                    </button>
                                                                                                );
                                                                                            })()}

                                                                                            {/* Botão Excluir Frase */}
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => confirmDeleteSegment(idx)}
                                                                                                className="w-8 h-8 rounded-xl flex items-center justify-center bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-500 border border-slate-200 transition-all cursor-pointer shadow-xs shrink-0"
                                                                                                title="Excluir esta frase"
                                                                                            >
                                                                                                <i className="fas fa-trash-alt text-[10px]"></i>
                                                                                            </button>
                                                                                        </div>
                                                                                    </div>

                                                                                    {/* Linha Inferior: Letra da Frase (Largura Total para Leitura Fluida) */}
                                                                                    <div className="w-full min-w-0 pt-0.5">
                                                                                        <AutoResizeTextarea
                                                                                            value={segment.text}
                                                                                            onChange={(e) => handleUpdatePhrase(idx, e.target.value)}
                                                                                            className="transcription-phrase-input w-full bg-transparent border-0 p-1 sm:p-1.5 text-base sm:text-lg font-bold text-slate-800 placeholder:text-blue-300 leading-relaxed outline-none focus:outline-none focus:ring-0 focus:border-0"
                                                                                            placeholder="Escreva a frase..."
                                                                                            style={{ outline: 'none', boxShadow: 'none', border: 'none', WebkitTapHighlightColor: 'transparent' }}
                                                                                        />
                                                                                    </div>
                                                                                </div>

                                                                                {/* Botão Circular + para Adicionar Linha Entre as Frases */}
                                                                                {idx < transcriptionData.length - 1 && (
                                                                                    <div className="relative flex items-center justify-center my-0.5 py-0.5 mb-[18px] group/insert">
                                                                                        <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                                                                            <div className="w-full border-t border-dashed border-slate-200/90 group-hover/insert:border-indigo-300 transition-colors"></div>
                                                                                        </div>
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={() => handleAddSegment(idx)}
                                                                                            className="relative z-10 w-7 h-7 rounded-full bg-white hover:bg-indigo-600 text-slate-400 hover:text-white border border-slate-200 hover:border-indigo-600 shadow-2xs hover:shadow-md flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95 group-hover/insert:scale-110"
                                                                                            title="Adicionar nova linha aqui"
                                                                                        >
                                                                                            <i className="fas fa-plus text-[10px]"></i>
                                                                                        </button>
                                                                                    </div>
                                                                                )}
                                                                            </React.Fragment>
                                                                        );
                                                                    })}

                                                                    {/* Botão para Adicionar Nova Frase na aba Phrases */}
                                                                    <div className="pt-2">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleAddSegment()}
                                                                            className="w-full py-3.5 px-4 rounded-2xl border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/50 hover:bg-indigo-50 text-indigo-600 font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer active:scale-98"
                                                                        >
                                                                            <i className="fas fa-plus-circle text-sm"></i>
                                                                            Adicionar Nova Frase / Segmento no Final
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </>
                                                        );
                                                    })()}

                                                    {/* ABA 3: LETRA COMPLETA (Visualização Karaokê Sincronizada + Barra de Progresso + Edição) */}
                                                    {activeTransTab === 'full' && (() => {
                                                        const activePlayer = (data.audio_file || previews.audio || audioRef.current?.src) ? audioRef.current : preGuiaRef.current;
                                                        const rawDuration = (activePlayer?.duration && isFinite(activePlayer.duration) && activePlayer.duration > 0)
                                                            ? activePlayer.duration
                                                            : (transcriptionData && transcriptionData.length > 0 ? Number(transcriptionData[transcriptionData.length - 1]?.endTime || 0) : 0);
                                                        const fullTrackDuration = rawDuration > 0 ? rawDuration : (data.audio_duration ? Number(data.audio_duration) : 180);
                                                        const progressPercent = fullTrackDuration > 0 ? Math.min(100, Math.max(0, (currentPlaybackTime / fullTrackDuration) * 100)) : 0;

                                                        const fmtTime = (secs) => {
                                                            if (isNaN(secs) || secs === null || secs === undefined) return '00:00';
                                                            const m = Math.floor(secs / 60);
                                                            const s = Math.floor(secs % 60);
                                                            return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                                                        };

                                                        return (
                                                            <div className="flex-1 flex flex-col p-4 sm:p-8 min-w-0">
                                                                {/* Cabeçalho */}
                                                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-100 min-w-0">
                                                                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                                                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-lg sm:text-xl shadow-lg shadow-indigo-100 shrink-0">
                                                                            <i className="fas fa-music"></i>
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <h6 className="text-sm sm:text-base font-black text-slate-800 uppercase tracking-tight truncate">{data.title || 'Música sem título'}</h6>
                                                                            <p className="text-[9px] sm:text-[10px] text-slate-400 font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] mt-0.5 truncate">Versão Final Transcrita</p>
                                                                        </div>
                                                                    </div>

                                                                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
                                                                        {/* Alternador de Modo: Karaokê vs Editar */}
                                                                        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-[10px] font-black uppercase tracking-wider">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => setFullLyricsMode('karaoke')}
                                                                                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                                                                                    fullLyricsMode === 'karaoke'
                                                                                        ? 'bg-white text-indigo-600 shadow-xs'
                                                                                        : 'text-slate-500 hover:text-slate-700'
                                                                                }`}
                                                                                title="Modo Karaokê com Sincronismo e Animação"
                                                                            >
                                                                                <i className="fas fa-microphone-lines text-xs"></i>
                                                                                <span>Karaokê</span>
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => setFullLyricsMode('edit')}
                                                                                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                                                                                    fullLyricsMode === 'edit'
                                                                                        ? 'bg-white text-indigo-600 shadow-xs'
                                                                                        : 'text-slate-500 hover:text-slate-700'
                                                                                }`}
                                                                                title="Modo Edição de Texto"
                                                                            >
                                                                                <i className="fas fa-pen-to-square text-xs"></i>
                                                                                <span>Editar</span>
                                                                            </button>
                                                                        </div>

                                                                        {/* Seletor de Áudio: Guia com Voz vs Playback Instrumental */}
                                                                        {fullLyricsMode === 'karaoke' && (
                                                                            <div className="flex items-center bg-indigo-50/80 p-1 rounded-xl border border-indigo-200/80 text-[10px] font-black uppercase tracking-wider">
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setKaraokeAudioMode('guide')}
                                                                                    className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                                                                                        karaokeAudioMode === 'guide'
                                                                                            ? 'bg-indigo-600 text-white shadow-xs'
                                                                                            : 'text-indigo-600 hover:text-indigo-800'
                                                                                    }`}
                                                                                    title="Executar áudio original / guia com voz"
                                                                                >
                                                                                    <i className="fas fa-volume-high text-[10px]"></i>
                                                                                    <span>Voz</span>
                                                                                </button>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setKaraokeAudioMode('playback')}
                                                                                    className={`px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                                                                                        karaokeAudioMode === 'playback'
                                                                                            ? 'bg-indigo-600 text-white shadow-xs'
                                                                                            : 'text-indigo-600 hover:text-indigo-800'
                                                                                    }`}
                                                                                    title="Executar somente a base instrumental sem voz (Playback)"
                                                                                >
                                                                                    <i className="fas fa-guitar text-[10px]"></i>
                                                                                    <span>Playback</span>
                                                                                </button>
                                                                            </div>
                                                                        )}

                                                                        {/* Botão Avaliação Vocal / Microfone */}
                                                                        {fullLyricsMode === 'karaoke' && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={toggleVocalEvaluation}
                                                                                className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 ${
                                                                                    isVocalEvalActive
                                                                                        ? 'bg-emerald-600 text-white ring-2 ring-emerald-300 shadow-emerald-200 animate-pulse'
                                                                                        : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                                                                                }`}
                                                                                title={isVocalEvalActive ? "Desativar Microfone de Avaliação" : "Ativar Microfone para Avaliar Afinação e Ritmo em Tempo Real"}
                                                                            >
                                                                                <i className={`fas fa-microphone ${isVocalEvalActive ? 'text-white' : 'text-emerald-500'} text-xs`}></i>
                                                                                <span>{isVocalEvalActive ? 'Microfone Ativo' : 'Avaliar Canto'}</span>
                                                                            </button>
                                                                        )}

                                                                        {/* Botão Normatizar Letra */}
                                                                        <button 
                                                                            type="button" 
                                                                            onClick={handleNormalizeLyrics}
                                                                            className="w-10 h-10 rounded-xl font-black bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center border border-indigo-100 shadow-xs cursor-pointer active:scale-95 shrink-0"
                                                                            title="Normatizar Letra (Quebrar em linhas por ocorrência de letra maiúscula)"
                                                                        >
                                                                            <i className="fas fa-wand-magic-sparkles text-sm"></i>
                                                                        </button>

                                                                        {/* Botão Copiar Letra */}
                                                                        <button 
                                                                            type="button" 
                                                                            onClick={() => {
                                                                                const text = normalizeLyricsByUppercase(data.lyrics || transcriptionData.map(s => s.text.trim()).join(' '), data.title, data.composers);
                                                                                const textArea = document.createElement("textarea");
                                                                                textArea.value = text;
                                                                                document.body.appendChild(textArea);
                                                                                textArea.select();
                                                                                try {
                                                                                    document.execCommand('copy');
                                                                                    Swal.fire({
                                                                                        toast: true,
                                                                                        position: 'top-end',
                                                                                        icon: 'success',
                                                                                        title: 'Letra copiada!',
                                                                                        showConfirmButton: false,
                                                                                        timer: 2000,
                                                                                        timerProgressBar: true,
                                                                                    });
                                                                                } catch (err) {
                                                                                    console.error('Erro ao copiar', err);
                                                                                }
                                                                                document.body.removeChild(textArea);
                                                                            }}
                                                                            className="w-10 h-10 rounded-xl font-black bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-all flex items-center justify-center border border-emerald-100 shadow-xs cursor-pointer active:scale-95 shrink-0"
                                                                            title="Copiar Letra Completa"
                                                                        >
                                                                            <i className="fas fa-copy text-sm"></i>
                                                                        </button>
                                                                        
                                                                        {/* Botão Ouvir / PAUSE */}
                                                                        <button 
                                                                            type="button" 
                                                                            onClick={() => {
                                                                                if (playingId === 'full-lyrics') {
                                                                                    playAudioSegment(0, fullTrackDuration, 'full-lyrics');
                                                                                } else {
                                                                                    const start = (currentPlaybackTime > 0 && currentPlaybackTime < (fullTrackDuration - 0.2)) 
                                                                                        ? currentPlaybackTime 
                                                                                        : 0;
                                                                                    const end = fullTrackDuration;
                                                                                    playAudioSegment(start, end, 'full-lyrics');
                                                                                }
                                                                            }}
                                                                            className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95 shrink-0 ${
                                                                                playingId === 'full-lyrics'
                                                                                    ? 'bg-rose-500 text-white hover:bg-rose-600 ring-2 ring-rose-300'
                                                                                    : 'bg-slate-900 text-white hover:bg-black'
                                                                            }`}
                                                                        >
                                                                            <i className={`fas ${playingId === 'full-lyrics' ? 'fa-pause' : 'fa-play'} text-xs`}></i>
                                                                            <span>{playingId === 'full-lyrics' ? 'PAUSE' : (karaokeAudioMode === 'playback' ? 'Cantar no Playback' : 'Ouvir no Karaokê')}</span>
                                                                        </button>
                                                                    </div>
                                                                </div>

                                                                {/* MODO KARAOKÊ COM BOLINHA EM SALTO ARQUEADO, MONTSERRAT EXTRABOLD E ESPAÇAMENTO MODERNO */}
                                                                {fullLyricsMode === 'karaoke' ? (
                                                                    <div 
                                                                        ref={fullLyricsScrollRef}
                                                                        className="flex-1 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 text-white rounded-3xl p-6 sm:p-10 border border-slate-800 shadow-xl max-h-[560px] overflow-y-auto custom-scrollbar scroll-smooth text-center select-none"
                                                                        style={{ fontFamily: "'Montserrat', sans-serif" }}
                                                                    >
                                                                        {/* HUD de Avaliação Vocal ao Vivo */}
                                                                        {isVocalEvalActive && (
                                                                            <div className="sticky top-0 z-20 mb-6 -mt-2 p-3 rounded-2xl bg-slate-800/90 backdrop-blur-md border border-slate-700/80 shadow-lg flex flex-wrap items-center justify-between gap-3">
                                                                                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-400">
                                                                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                                                                                    <span>Microfone Ao Vivo</span>
                                                                                </div>
                                                                                {vocalLiveFeedback ? (
                                                                                    <div className="flex items-center gap-3">
                                                                                        <span className={`text-xs sm:text-sm font-black ${vocalLiveFeedback.color} animate-pulse drop-shadow-md`}>
                                                                                            {vocalLiveFeedback.text}
                                                                                        </span>
                                                                                        {vocalLiveFeedback.note && (
                                                                                            <span className="text-[10px] font-black bg-indigo-950 text-indigo-300 border border-indigo-700 px-2 py-0.5 rounded-lg">
                                                                                                🎵 {vocalLiveFeedback.note}
                                                                                            </span>
                                                                                        )}
                                                                                    </div>
                                                                                ) : (
                                                                                    <span className="text-[11px] font-bold text-slate-400">
                                                                                        Aguardando sua voz... Cante junto!
                                                                                    </span>
                                                                                )}
                                                                                <div className="flex items-center gap-2">
                                                                                    <div className="w-20 h-2 bg-slate-700 rounded-full overflow-hidden">
                                                                                        <div 
                                                                                            className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-75"
                                                                                            style={{ width: `${Math.min(100, ((vocalLiveFeedback?.energy || 0.1) * 100))}%` }}
                                                                                        ></div>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        )}

                                                                        <div ref={fullLyricsInnerRef} className="relative space-y-6">
                                                                            {/* Bolinha Única Global com Antecipação (+1 Palavra) */}
                                                                            <GlobalKaraokeBall
                                                                                linesData={structuredFullLyrics}
                                                                                currentPlaybackTime={currentPlaybackTime}
                                                                                isAnyAudioPlaying={isAnyAudioPlaying}
                                                                                innerContainerRef={fullLyricsInnerRef}
                                                                            />

                                                                            {structuredFullLyrics && structuredFullLyrics.length > 0 ? (
                                                                                structuredFullLyrics.map((line, lIdx) => {
                                                                                    if (line.isEmpty) {
                                                                                        return <div key={lIdx} className="h-4" />;
                                                                                    }

                                                                                    const nextLine = structuredFullLyrics.slice(lIdx + 1).find(l => !l.isEmpty);
                                                                                    const phraseWindowEnd = nextLine ? Number(nextLine.startTime || line.endTime) : Number(line.endTime || 0);
                                                                                    const hasPlaybackStarted = (currentPlaybackTime > 0) || isAnyAudioPlaying;
                                                                                    const isThisPhraseActive = hasPlaybackStarted && (currentPlaybackTime >= (line.startTime - 0.05)) && (currentPlaybackTime < (phraseWindowEnd + 0.05));

                                                                                    return (
                                                                                        <div
                                                                                            key={lIdx}
                                                                                            id={`full-lyrics-line-${lIdx}`}
                                                                                            className={`relative transition-all duration-300 py-4 px-4 sm:px-6 rounded-3xl ${
                                                                                                isThisPhraseActive
                                                                                                    ? 'bg-gradient-to-r from-amber-500/15 via-orange-500/20 to-amber-500/15 border border-amber-400/40 shadow-lg scale-[1.01]'
                                                                                                    : 'opacity-50 hover:opacity-85'
                                                                                            }`}
                                                                                        >
                                                                                            {/* Flexbox moderno com Montserrat ExtraBold e espaçamento amplo que nunca gruda */}
                                                                                            <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-2.5">
                                                                                                {line.words && line.words.length > 0 ? (
                                                                                                    line.words.map((w, wIdx) => {
                                                                                                        const wordText = w.text || '';
                                                                                                        if (!wordText) return null;
                                                                                                        const isWordActive = hasPlaybackStarted && (currentPlaybackTime >= ((w.start || 0) - 0.05)) && (currentPlaybackTime <= ((w.end || 0) + 0.05));

                                                                                                        return (
                                                                                                            <span
                                                                                                                key={wIdx}
                                                                                                                id={`karaoke-word-${lIdx}-${wIdx}`}
                                                                                                                className={`relative inline-block transition-all duration-200 cursor-pointer font-extrabold text-lg sm:text-2xl tracking-normal select-none px-1 py-0.5 rounded-lg ${
                                                                                                                    isWordActive
                                                                                                                        ? 'text-amber-400 font-black drop-shadow-[0_0_16px_rgba(251,191,36,0.85)] scale-105 transform -translate-y-0.5'
                                                                                                                        : isThisPhraseActive
                                                                                                                            ? 'text-white/90 hover:text-amber-200'
                                                                                                                            : 'text-slate-400 hover:text-slate-200'
                                                                                                                }`}
                                                                                                                onClick={() => {
                                                                                                                    playAudioSegment(w.start, fullTrackDuration, 'full-lyrics');
                                                                                                                }}
                                                                                                                title={`Palavra: ${wordText} (${Number(w.start || 0).toFixed(2)}s - ${Number(w.end || 0).toFixed(2)}s)`}
                                                                                                            >
                                                                                                                {wordText}
                                                                                                            </span>
                                                                                                        );
                                                                                                    })
                                                                                                ) : (
                                                                                                    <span className={`font-extrabold text-lg sm:text-2xl ${isThisPhraseActive ? 'text-amber-400 font-black' : 'text-slate-400'}`}>
                                                                                                        {line.text}
                                                                                                    </span>
                                                                                                )}
                                                                                            </div>
                                                                                        </div>
                                                                                    );
                                                                                })
                                                                            ) : (
                                                                                <div className="py-12 text-slate-500 font-bold">
                                                                                    Nenhuma transcrição sincronizada disponível. Transcreva a música ou digite a letra.
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <div className="flex-1 bg-slate-50/50 rounded-3xl p-4 sm:p-8 border border-dashed border-slate-200">
                                                                        <div className="max-w-2xl mx-auto h-full flex flex-col gap-3">
                                                                            <div className="flex items-center justify-between">
                                                                                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Editor de Letra</span>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={handleNormalizeLyrics}
                                                                                    className="px-3.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-xs border border-indigo-100/80 active:scale-95"
                                                                                    title="Quebrar linhas por maiúsculas automaticamente"
                                                                                >
                                                                                    <i className="fas fa-wand-magic-sparkles text-[11px]"></i>
                                                                                    <span>Normatizar Letra</span>
                                                                                </button>
                                                                            </div>
                                                                            <textarea
                                                                                className="w-full h-full min-h-[420px] bg-white rounded-2xl p-6 border border-slate-200 text-sm sm:text-base leading-[2] text-slate-700 text-left focus:ring-4 focus:ring-indigo-50/50 focus:border-indigo-400 custom-scrollbar resize-y transition-all shadow-sm font-medium focus:outline-none"
                                                                                value={data.lyrics ?? (transcriptionData ? normalizeLyricsByUppercase(transcriptionData.map(s => s.text.trim()).join(' '), data.title, data.composers) : '')}
                                                                                onChange={(e) => handleUpdateFullLyrics(e.target.value)}
                                                                                placeholder="Digite ou edite a letra completa da música..."
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })()}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeSection === 'audio' && (
                                    <div className="pt-10 flex flex-col sm:flex-row justify-end gap-3">
                                        <button 
                                            type="button"
                                            onClick={() => isSectionComplete('audio', false) && handleNextSection('audio')}
                                            className={`px-8 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center gap-4 group ${isSectionComplete('audio') ? 'bg-pink-500 text-white shadow-xl shadow-pink-100 hover:bg-pink-600 hover:-translate-y-1' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-70'}`}
                                        >
                                            Próxima Etapa: Design e Capa
                                            <i className="fas fa-arrow-right text-[10px] group-hover:translate-x-1 transition-transform"></i>
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Sessão 4: Design e Mockup */}
                    <div id="section-design" style={{ scrollMarginTop: '100px' }} className={`bg-white rounded-[40px] shadow-sm border transition-all duration-500 ${activeSection === 'design' ? 'border-purple-100 ring-4 ring-purple-50/50 opacity-100' : 'border-slate-100 opacity-60 grayscale-[30%] hover:opacity-100'}`}>
                        <div 
                            className="p-4 sm:p-8 flex items-center justify-between cursor-pointer hover:bg-slate-50/5 transition-colors"
                            onClick={() => toggleSection('design')}
                        >
                            <div className="flex items-center gap-3 sm:gap-5 min-w-0 flex-1">
                                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl sm:rounded-3xl flex-shrink-0 flex items-center justify-center text-xl sm:text-2xl transition-all duration-500 ${isSectionComplete('design') ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-200' : (activeSection === 'design' ? 'bg-purple-600 text-white shadow-xl shadow-purple-200 -rotate-3' : 'bg-slate-50 text-slate-400')}`}>
                                    <i className={`fas ${isSectionComplete('design') ? 'fa-check' : 'fa-palette'}`}></i>
                                </div>
                                <div className="text-left min-w-0 flex-1">
                                    <h3 className="text-base sm:text-xl font-bold text-slate-800 leading-tight flex items-center gap-2 flex-wrap min-w-0">
                                        <span>Design e Capa</span>
                                        {isSectionComplete('design') && <span className="text-[9px] bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full font-black uppercase tracking-widest shrink-0">Validado</span>}
                                    </h3>
                                    <p className="text-[10px] sm:text-xs text-slate-400 font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] mt-1 truncate">Selo e Identidade</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {music?.id && (music?.change_logs_count > 0 || (music?.change_logs && music.change_logs.length > 0)) && (
                                    <button
                                        type="button"
                                        onClick={(e) => openHistoryModal('arquivos', e)}
                                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
                                        title="Ver histórico de alterações de capa e design"
                                    >
                                        <i className="fas fa-history text-[10px]"></i>
                                        <span className="hidden sm:inline">Histórico</span>
                                    </button>
                                )}
                                <i className={`fas fa-chevron-down transition-transform duration-500 shrink-0 ml-2 ${activeSection === 'design' ? 'rotate-180 text-purple-500' : 'text-slate-300'}`}></i>
                            </div>
                        </div>

                        {activeSection === 'design' && (
                            <div className="p-4 sm:p-8 pt-0 border-t border-slate-50 animate-in fade-in slide-in-from-top-4 duration-500">
                                <div className="mt-10 transition-all duration-700">
                                    {!data.cover_image && !previews.cover ? (
                                        <div className="max-w-xl mx-auto animate-in fade-in zoom-in-95 duration-500">
                                            <div className="space-y-6">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block text-center">Capa da Obra (1280x1280px)</label>
                                                <div 
                                                    className="w-full min-h-[480px] bg-slate-50 rounded-[48px] border-4 border-dashed border-slate-100 flex flex-col items-center justify-center text-center p-6 sm:p-12 transition-all hover:border-purple-300 hover:bg-purple-50/50 group cursor-pointer overflow-hidden relative shadow-inner"
                                                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                                    onDrop={(e) => {
                                                        e.preventDefault();
                                                        e.stopPropagation();
                                                        if (e.dataTransfer.files?.[0]) {
                                                            handleFileChange(e.dataTransfer.files[0], 'cover_image');
                                                        }
                                                    }}
                                                    onClick={(e) => {
                                                        if (e.target.closest('button')) return;
                                                        document.getElementById('coverInput')?.click();
                                                    }}
                                                >
                                                    <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center text-slate-200 text-4xl mb-6 shadow-sm group-hover:text-purple-400 group-hover:shadow-md transition-all group-hover:-translate-y-2">
                                                        <i className="fas fa-image"></i>
                                                    </div>
                                                    
                                                    <div 
                                                        className="flex flex-wrap items-center justify-center gap-3 mb-6"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                openCoverAiModal(e);
                                                            }}
                                                            className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full font-black text-[10px] uppercase tracking-widest shadow-lg shadow-purple-200 hover:from-purple-700 hover:to-indigo-700 transition-all duration-300 flex items-center gap-2 transform active:scale-95 z-20 text-center"
                                                        >
                                                            <i className="fas fa-wand-magic-sparkles text-xs"></i>
                                                            <span className="flex flex-col items-center leading-tight">
                                                                <span>Gerar Capa com IA</span>
                                                                <span className="text-[9px] font-extrabold opacity-90">(-1 Crédito)</span>
                                                            </span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handlePasteFromClipboard(e);
                                                            }}
                                                            className="px-5 py-2.5 bg-white text-purple-600 rounded-full font-black text-[10px] uppercase tracking-widest border border-purple-100 shadow-sm hover:bg-purple-600 hover:text-white hover:border-transparent transition-all duration-300 flex items-center gap-2 transform active:scale-95 z-20"
                                                        >
                                                            <i className="fas fa-paste text-xs"></i>
                                                            Colar Imagem
                                                        </button>
                                                    </div>

                                                    <h5 className="text-xl font-black text-slate-800 mb-2">Sua Capa Aqui</h5>
                                                    <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-4">Arraste ou clique para selecionar</p>
                                                    
                                                    <div className="flex gap-3 mb-4">
                                                        <span className="px-4 py-2 bg-white rounded-xl text-[10px] font-black text-slate-400 border border-slate-100 shadow-sm uppercase tracking-widest">JPEG</span>
                                                        <span className="px-4 py-2 bg-white rounded-xl text-[10px] font-black text-slate-400 border border-slate-100 shadow-sm uppercase tracking-widest">PNG</span>
                                                    </div>
                                                </div>

                                                <div className="bg-purple-50 p-6 rounded-3xl flex items-start gap-4 border border-purple-100">
                                                    <i className="fas fa-info-circle text-purple-400 mt-1 shrink-0"></i>
                                                    <p className="text-[11px] text-purple-900/60 font-bold leading-relaxed hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                                        Recomendamos o uso de artes quadradas com alta resolução. <br />
                                                        Isso melhora o destaque da sua música em nossa vitrine.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (() => {
                                        const title = data.title || 'SUA OBRA';
                                        const t = title.trim().toUpperCase();
                                        let line1 = t;
                                        let line2 = '';
                                        if (t.length > 11) {
                                            const words = t.split(' ');
                                            if (words.length > 1) {
                                                let bestSplitIndex = 1;
                                                let minDiff = Infinity;
                                                for (let i = 1; i < words.length; i++) {
                                                    const l1 = words.slice(0, i).join(' ').length;
                                                    const l2 = words.slice(i).join(' ').length;
                                                    const diff = Math.abs(l1 - l2);
                                                    if (diff < minDiff) {
                                                        minDiff = diff;
                                                        bestSplitIndex = i;
                                                    }
                                                }
                                                line1 = words.slice(0, bestSplitIndex).join(' ');
                                                line2 = words.slice(bestSplitIndex).join(' ');
                                            }
                                        }

                                        const displayL1 = line1;
                                        const displayL2 = line2;

                                        // Calcular tamanho de fonte dinâmico com base nos comprimentos para não estourar
                                        const maxLineLength = Math.max(displayL1.length, displayL2.length);
                                        let fs2Lines = 6.5;
                                        if (maxLineLength > 16) fs2Lines = 4.2;
                                        else if (maxLineLength > 13) fs2Lines = 5.0;
                                        else if (maxLineLength > 11) fs2Lines = 5.8;

                                        let fs1Line = 7.5;
                                        if (displayL1.length > 16) fs1Line = 4.8;
                                        else if (displayL1.length > 13) fs1Line = 5.8;
                                        else if (displayL1.length > 11) fs1Line = 6.8;

                                        return (
                                            <div className="flex flex-col items-center justify-center py-6 animate-in fade-in slide-in-from-bottom-8 duration-700 overflow-visible">
                                                <div className="vinyl-mockup-root group/vinyl mb-6 sm:mb-12 transition-transform duration-500 relative flex justify-center items-center py-4 sm:py-10 overflow-visible w-full scale-[0.70] sm:scale-100 origin-center my-[-30px] sm:my-0">
                                                    {/* O Disco de Vinil */}
                                                    <div className="vinyl-disc-wrapper z-0 transform translate-x-[20px] group-hover/vinyl:translate-x-[30px] group-hover/vinyl:rotate-[25deg] transition-all duration-700 ease-out">
                                                        <img src="/images/disco-vinil.svg" className="vinyl-disc-svg drop-shadow-2xl" alt="Vinyl" />
                                                        <div className="vinyl-label shadow-inner overflow-hidden">
                                                            <svg viewBox="0 0 100 100" className="w-full h-full select-none" preserveAspectRatio="xMidYMid meet">
                                                                <g transform="rotate(90 50 50)">
                                                                    <circle cx="50" cy="50" r="50" fill="white" />
                                                                    {displayL2 ? (
                                                                        <>
                                                                            <text x="50" y="19" textAnchor="middle" fontSize={fs2Lines} fontWeight="900" fill="black" className="uppercase">{displayL1}</text>
                                                                            <text x="50" y="26" textAnchor="middle" fontSize={fs2Lines} fontWeight="900" fill="black" className="uppercase">{displayL2}</text>
                                                                            <text x="50" y="34" textAnchor="middle" fontSize="5" fontWeight="700" fill="#94a3b8" className="uppercase">{categories.find(c => c.id == data.category_ids[0])?.name || 'Gênero'}</text>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <text x="50" y="22" textAnchor="middle" fontSize={fs1Line} fontWeight="900" fill="black" className="uppercase">{displayL1}</text>
                                                                            <text x="50" y="30" textAnchor="middle" fontSize="6" fontWeight="700" fill="#94a3b8" className="uppercase">{categories.find(c => c.id == data.category_ids[0])?.name || 'Gênero'}</text>
                                                                        </>
                                                                    )}
                                                                    <circle cx="50" cy="50" r="4" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="0.5" />
                                                                    <image href="/images/logocompositortop.svg" x="25" y="58" width="50" height="15" opacity="0.8" />
                                                                </g>
                                                            </svg>
                                                        </div>
                                                    </div>
                                                    
                                                    {/* O Envelope/Sleeve */}
                                                    <div className="vinyl-sleeve z-10 transform -translate-x-[40px] -rotate-1 group-hover/vinyl:-translate-x-[70px] group-hover/vinyl:rotate-0 transition-all duration-700 ease-out">
                                                    <div className="vinyl-sleeve-inner">
                                                        <div className="absolute inset-0 w-full h-full">
                                                            {previews.cover && !isCoverLoaded && (
                                                                <div className="absolute inset-0 bg-slate-200 animate-pulse flex items-center justify-center z-0">
                                                                    <i className="fas fa-image text-slate-300 text-4xl"></i>
                                                                </div>
                                                            )}
                                                            {previews.cover && (
                                                                <img 
                                                                    src={previews.cover} 
                                                                    className={`vinyl-cover-img relative z-10 transition-opacity duration-500 ${isCoverLoaded ? 'opacity-100' : 'opacity-0'}`} 
                                                                    alt="Cover" 
                                                                    onLoad={() => setIsCoverLoaded(true)}
                                                                />
                                                            )}
                                                            {/* Botão Interativo Trocar Capa */}
                                                            <div 
                                                                className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 opacity-0 group-hover/vinyl:opacity-100 transition-opacity duration-300 bg-black/60 z-50 rounded-xl p-4"
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                <button 
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        openCoverAiModal(e);
                                                                    }}
                                                                    className="group/btn min-h-[2.5rem] py-1.5 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full font-black text-[9px] uppercase tracking-widest shadow-2xl hover:from-purple-700 hover:to-indigo-700 transition-all duration-300 flex items-center justify-center gap-2 transform active:scale-95 w-full max-w-[200px] text-center"
                                                                >
                                                                    <i className="fas fa-wand-magic-sparkles text-xs"></i>
                                                                    <span className="flex flex-col items-center leading-tight">
                                                                        <span>Gerar Capa com IA</span>
                                                                        <span className="text-[8px] font-extrabold opacity-90">(-1 Crédito)</span>
                                                                    </span>
                                                                </button>

                                                                <button 
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        document.getElementById('coverInput')?.click();
                                                                    }}
                                                                    className="group/btn h-10 px-5 bg-white text-slate-900 rounded-full font-black text-[9px] uppercase tracking-widest shadow-2xl hover:bg-slate-100 transition-all duration-300 flex items-center justify-center gap-2 transform active:scale-95 w-full max-w-[200px]"
                                                                >
                                                                    <i className="fas fa-sync-alt text-xs"></i>
                                                                    Selecionar Arquivo
                                                                </button>
                                                                <button 
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handlePasteFromClipboard(e);
                                                                    }}
                                                                    className="group/btn h-10 px-5 bg-slate-800 text-white rounded-full font-black text-[9px] uppercase tracking-widest shadow-2xl hover:bg-slate-900 transition-all duration-300 flex items-center justify-center gap-2 transform active:scale-95 w-full max-w-[200px]"
                                                                >
                                                                    <i className="fas fa-paste text-xs"></i>
                                                                    Colar do Clipboard
                                                                </button>
                                                            </div>

                                                            <div className="flex justify-between items-start">
                                                                <img src="/images/logo-branca-1000.svg" className="w-20 opacity-80" alt="Top Brand" />
                                                                <div className="px-2 py-0.5 bg-white/20 backdrop-blur-md rounded-full text-[6px] font-black text-white tracking-widest border border-white/10">HQ AUDIO</div>
                                                            </div>
                                                            
                                                            <div className="space-y-1">
                                                                <p className="text-[8px] font-black text-white/60 uppercase tracking-widest">
                                                                    {categories.find(c => c.id == data.category_ids[0])?.name || 'Gênero Automático'}
                                                                </p>
                                                                <h4 className="text-white font-black text-lg sm:text-xl uppercase truncate leading-tight shadow-sm">{data.title || 'Sua Música Aqui'}</h4>
                                                                <p className="text-white/80 text-[10px] font-bold truncate">
                                                                    Compositores: {data.composers.map(c => c.name).join(' • ') || auth.user.name}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })()}

                                    <input 
                                        type="file" 
                                        id="coverInput"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={e => handleFileChange(e, 'cover_image')}
                                    />
                                </div>

                                {/* Ação de finalizar removida daqui para evitar duplicidade com a barra fixa */}
                            </div>
                        )}
                    </div>

                    {/* Submit Bar Fixed */}
                    <div className="fixed bottom-0 left-0 right-0 sm:left-auto sm:right-auto sm:sticky sm:bottom-8 bg-white/95 backdrop-blur-2xl border-t sm:border border-slate-100 sm:rounded-[32px] p-[20px] sm:p-6 flex flex-row items-center justify-between gap-3 shadow-[0_-10px_30px_rgba(0,0,0,0.08)] sm:shadow-2xl z-[100] transition-all duration-500 w-full max-w-full">
                        <div className="hidden sm:flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white text-lg shadow-lg transition-all duration-500 ${processing ? 'bg-indigo-400 animate-pulse' : (isAllValid() ? 'bg-emerald-500 shadow-emerald-200 animate-in zoom-in-50' : 'bg-slate-300 shadow-none scale-90 opacity-40')}`}>
                                <i className={`fas ${processing ? 'fa-circle-notch fa-spin' : 'fa-check-double'}`}></i>
                            </div>
                            <div>
                                <p className="text-base font-black text-slate-800 leading-tight">{music && music.status !== 'draft' ? 'Atualizar Obra?' : 'Obra pronta?'}</p>
                                <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider mt-0.5">Clique para {music && music.status !== 'draft' ? 'atualizar o cadastro' : 'finalizar o cadastro'}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5 w-full sm:w-auto">
                            <Link 
                                href="/escritorio-virtual?v=musicas"
                                className="px-4 sm:px-6 py-3 sm:py-3.5 bg-slate-100 text-slate-500 rounded-xl sm:rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-slate-200 transition-all flex-1 sm:flex-none text-center active:scale-95"
                            >
                                Cancelar
                            </Link>
                            <button 
                                type="button"
                                onClick={submit}
                                disabled={processing || !isAllValid()}
                                className={`px-5 sm:px-8 py-3 sm:py-3.5 bg-indigo-600 text-white rounded-xl sm:rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-0.5 transition-all flex-1 sm:flex-none flex items-center justify-center gap-2 active:scale-95 ${processing || !isAllValid() ? 'opacity-50 cursor-not-allowed grayscale' : ''}`}
                            >
                                {processing ? (
                                    <>
                                        Salvando...
                                    </>
                                ) : !isAllValid() ? (
                                    <>
                                        Aguardando Validação
                                        <i className="fas fa-lock text-[10px]"></i>
                                    </>
                                ) : (
                                    <>
                                        {music && music.status !== 'draft' ? (
                                            <>
                                                <span className="sm:hidden">Atualizar</span>
                                                <span className="hidden sm:inline">Atualizar Cadastro</span>
                                            </>
                                        ) : (
                                            <>
                                                <span className="sm:hidden">Finalizar</span>
                                                <span className="hidden sm:inline">Finalizar Cadastro</span>
                                            </>
                                        )}
                                        <i className="fas fa-rocket text-[10px] animate-bounce"></i>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                </form>
            </div>

            <style>{`
                @keyframes spin-slow {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .animate-spin-slow {
                    animation: spin-slow 15s linear infinite;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #e2e8f0;
                    border-radius: 10px;
                }

                #section-licensing p,
                #section-basic p,
                #section-authorship p,
                #section-audio p,
                #section-design p {
                    hyphens: auto;
                    -webkit-hyphens: auto;
                    -ms-hyphens: auto;
                    overflow-wrap: break-word;
                }

                .transcription-word-input,
                .transcription-phrase-input {
                    outline: none !important;
                    box-shadow: none !important;
                    border: none !important;
                    -webkit-appearance: none !important;
                    -webkit-tap-highlight-color: transparent !important;
                }
                .transcription-word-input:focus,
                .transcription-phrase-input:focus {
                    outline: none !important;
                    box-shadow: none !important;
                    border: none !important;
                }
                
                /* PREMIUM VINYL MOCKUP */
                .vinyl-mockup-root {
                    position: relative;
                    width: 100%;
                    max-width: 650px;
                    margin: 0 auto;
                    aspect-ratio: 16/11;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    perspective: 1500px;
                    overflow: visible;
                }

                .vinyl-sleeve {
                    position: relative;
                    width: 70%;
                    aspect-ratio: 1/1;
                    z-index: 20;
                    transition: all 0.7s cubic-bezier(0.4, 0, 0.2, 1);
                    /* Shadow Grounding Layer */
                }

                .vinyl-sleeve::after {
                    content: '';
                    position: absolute;
                    bottom: -20px;
                    left: 2%;
                    width: 96%;
                    height: 15px;
                    background: rgba(0,0,0,0.2);
                    filter: blur(12px);
                    border-radius: 50%;
                    z-index: -1;
                }

                .vinyl-sleeve-inner {
                    position: absolute;
                    inset: 0;
                    background: #fff;
                    border-radius: 8px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.1), inset 0 0 1px rgba(0,0,0,0.2);
                    overflow: hidden;
                    display: flex;
                    flex-direction: column;
                }

                .vinyl-cover-img {
                    position: absolute;
                    top: 0; left: 0; right: 0; bottom: 0;
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    transform: scale(1.01);
                    filter: brightness(0.95) contrast(1.05);
                }

                .vinyl-sleeve-content {
                    position: relative;
                    z-index: 30;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    background: linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(0,0,0,0.85) 100%);
                    text-shadow: 0 4px 8px rgba(0,0,0,0.5);
                }

                .vinyl-disc-wrapper {
                    position: absolute;
                    right: 0;
                    top: 5%;
                    bottom: 5%;
                    width: 65%;
                    aspect-ratio: 1/1;
                    z-index: 10;
                    transform: translateX(15px);
                    transition: all 0.7s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                    animation: spinDisc 20s linear infinite;
                }


                .vinyl-disc-svg {
                    width: 100%;
                    height: 100%;
                }

                .vinyl-label {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    width: 32%;
                    height: 32%;
                    border-radius: 50%;
                    z-index: 15;
                    overflow: hidden;
                    container-type: size;
                    container-name: vinyl-label;
                }

                @keyframes spinDisc {
                    from { transform: translateX(var(--tw-translate-x, 15px)) rotate(0deg); }
                    to { transform: translateX(var(--tw-translate-x, 15px)) rotate(360deg); }
                }

                .group-hover\/vinyl .vinyl-disc-wrapper {
                    transform: translateX(65px) rotate(25deg);
                }
            `}</style>

            <InvitePartnerModal 
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                musicTitle={data.title}
                unregisteredComposers={unregisteredComposersList}
                onContinue={() => proceedAfterAuthorshipCheck()}
            />

            {/* MODAL INFORMATIVO DE VALIDAÇÃO DE LEGENDA */}
            <ValidateLyricsNoticeModal 
                isOpen={isValidateLyricsModalOpen}
                onClose={handleReviewLyrics}
                onConfirm={handleConfirmAdvanceToDesign}
                userId={auth?.user?.id}
            />

            {/* MODAL GENERATE COVER WITH AI */}
            {isCoverAiModalOpen && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-[18px] overflow-y-auto bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
                    <style>{`
                        .swal2-container {
                            z-index: 1000000 !important;
                        }
                    `}</style>
                    <div 
                        className="relative w-full max-w-2xl bg-white rounded-[32px] sm:rounded-[40px] shadow-2xl border border-slate-100 overflow-hidden flex flex-col my-auto max-h-[calc(100vh-36px)] animate-in zoom-in-95 duration-300"
                        onPaste={handleCoverImagePaste}
                    >
                        {/* Header do Modal */}
                        <div className="p-5 sm:p-8 pb-4 flex items-center justify-between border-b border-slate-100 relative shrink-0">
                            <div className="flex items-center gap-3 min-w-0 flex-1 mr-3">
                                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center text-lg font-black shrink-0 border border-purple-100">
                                    <i className="fas fa-terminal text-sm"></i>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-base sm:text-xl font-black text-slate-800 leading-tight truncate" title="Gerar Arte com Prompt Livre...">
                                        Gerar Arte com Prompt Livre...
                                    </h3>
                                    <p className="text-xs text-slate-400 font-medium mt-0.5 truncate hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>
                                        Escreva as instruções em texto para a IA gerar a imagem diretamente.
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCoverAiModalOpen(false)}
                                className="w-9 h-9 rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 flex items-center justify-center transition-colors text-sm shrink-0"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {/* Corpo do Modal */}
                        <div className="p-5 sm:p-8 space-y-6 flex-1 overflow-y-auto custom-scrollbar min-h-0">
                            {/* CAMPO 1: INSTRUÇÕES DA ARTE (PROMPT PARA A IA) */}
                            <div>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                        INSTRUÇÕES DA ARTE (PROMPT PARA A IA)
                                    </label>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mr-1">Estilos Rápidos:</span>
                                        <button
                                            type="button"
                                            onClick={() => setCoverPrompt(FOTO_REALISTA_8K_PROMPT)}
                                            className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-purple-50 text-[10px] font-bold text-slate-600 hover:text-purple-600 transition-all border border-slate-200"
                                        >
                                            📸 Foto Realista 8K
                                        </button>
                                        <PromptPresetMenu onSelectPreset={(prompt) => setCoverPrompt(prompt)} />
                                        <button
                                            type="button"
                                            onClick={() => setCoverPrompt('')}
                                            className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-[10px] font-bold text-slate-600 hover:text-rose-600 transition-all border border-slate-200"
                                        >
                                            ✍️ Limpar
                                        </button>
                                    </div>
                                </div>
                                <div className="relative">
                                    <textarea
                                        rows={5}
                                        value={coverPrompt}
                                        onChange={(e) => setCoverPrompt(e.target.value)}
                                        placeholder="Descreva como deseja a capa da música (ou escolha um estilo rápido acima)..."
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs font-mono text-slate-700 focus:bg-white focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition-all resize-y leading-relaxed"
                                    />
                                </div>
                                <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                                    <i className="fas fa-sparkles text-purple-600 flex-shrink-0"></i>
                                    <span>
                                        <strong>Liberdade Total:</strong> Digite qualquer instrução. Para fotografias de pessoas reais, inclua <em>"fotografia realista 8k, live action"</em>.
                                    </span>
                                </div>
                            </div>

                            {/* CAMPO 2: IMAGENS DE REFERÊNCIA (0/3) */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                        IMAGENS DE REFERÊNCIA ({coverCustomImages.length}/3)
                                    </label>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            try {
                                                const items = await navigator.clipboard.read();
                                                for (const item of items) {
                                                    const imageType = item.types.find(t => t.startsWith('image/'));
                                                    if (imageType) {
                                                        const blob = await item.getType(imageType);
                                                        const reader = new FileReader();
                                                        reader.onload = (evt) => {
                                                            setCoverCustomImages(prev => [...prev, evt.target.result].slice(0, 3));
                                                        };
                                                        reader.readAsDataURL(blob);
                                                        break;
                                                    }
                                                }
                                            } catch (err) {
                                                console.warn('Clipboard read failed', err);
                                            }
                                        }}
                                        className="text-[10px] font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1.5"
                                    >
                                        <i className="fas fa-paste text-xs"></i>
                                        Colar Imagem Copiada
                                    </button>
                                </div>

                                <div className="grid grid-cols-4 gap-3">
                                    <input 
                                        type="file" 
                                        id="coverRefInput"
                                        className="hidden"
                                        accept="image/*"
                                        multiple
                                        onChange={handleCoverImageUpload}
                                    />

                                    {coverCustomImages.length < 3 && (
                                        <button
                                            type="button"
                                            onClick={() => document.getElementById('coverRefInput')?.click()}
                                            className="aspect-square bg-slate-50 border-2 border-dashed border-slate-200 hover:border-purple-300 hover:bg-purple-50/50 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:text-purple-600 transition-all text-xs font-bold gap-1 group"
                                        >
                                            <i className="fas fa-image text-base text-slate-300 group-hover:text-purple-500 transition-colors"></i>
                                            <span className="text-[9px] uppercase tracking-wider font-black">+ Anexar</span>
                                        </button>
                                    )}

                                    {coverCustomImages.map((img, idx) => (
                                        <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 group/img shadow-sm">
                                            <img src={img} className="w-full h-full object-cover" alt={`Ref ${idx + 1}`} />
                                            <button
                                                type="button"
                                                onClick={() => setCoverCustomImages(prev => prev.filter((_, i) => i !== idx))}
                                                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center text-[10px] opacity-0 group-hover/img:opacity-100 transition-opacity shadow-md"
                                            >
                                                <i className="fas fa-times"></i>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* OPÇÕES ADICIONAIS (TOGGLES & STATUS) */}
                            <div className="space-y-3 pt-2">
                                {/* Status: Integração com a Letra da Música */}
                                <div className="bg-purple-50/60 border border-purple-100 rounded-2xl p-4 flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center text-sm font-bold shrink-0">
                                            <i className="fas fa-file-alt"></i>
                                        </div>
                                        <div>
                                            <h5 className="text-xs font-black text-slate-800 flex items-center gap-2">
                                                Inspiração pela Letra da Música
                                                {data.lyrics && data.lyrics.trim().length > 0 ? (
                                                    <span className="text-[9px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-100/70 border border-emerald-200 px-2 py-0.5 rounded-full">
                                                        Vinculada ({data.lyrics.trim().length} caracteres)
                                                    </span>
                                                ) : (
                                                    <span className="text-[9px] font-black uppercase tracking-wider text-amber-600 bg-amber-100/70 border border-amber-200 px-2 py-0.5 rounded-full">
                                                        Letra Não Preenchida
                                                    </span>
                                                )}
                                            </h5>
                                            <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                                                {data.lyrics && data.lyrics.trim().length > 0 
                                                    ? 'A IA interpretará a narrativa, sentimentos e cenários da letra para criar a arte.'
                                                    : 'Para a IA se inspirar na história da música, preencha a letra ou transcreva o áudio.'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Toggle: Enviar Foto do Meu Perfil */}
                                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold shrink-0">
                                            <i className="fas fa-user-circle"></i>
                                        </div>
                                        <div>
                                            <h5 className="text-xs font-black text-slate-800">Enviar Foto do Meu Perfil</h5>
                                            <p className="text-[10px] text-slate-400 font-medium hyphens-auto break-words" lang="pt-BR" style={{ hyphens: 'auto', WebkitHyphens: 'auto' }}>Enviar sua imagem de perfil como referência para a IA.</p>
                                        </div>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                        <input 
                                            type="checkbox"
                                            checked={includeCoverProfilePhoto}
                                            onChange={(e) => setIncludeCoverProfilePhoto(e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                                    </label>
                                </div>
                            </div>

                            {/* CUSTO EM CRÉDITOS - EXIBIDO SOMENTE NO DESKTOP */}
                            <div className="hidden sm:flex bg-indigo-50/70 border border-indigo-100 rounded-2xl p-4 items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-sm font-bold shrink-0">
                                    <i className="fas fa-coins"></i>
                                </div>
                                <p className="text-xs text-slate-700 font-bold">
                                    Custo: <span className="font-black text-indigo-700">{aiCoverCost} crédito(s)</span> <span className="text-slate-400 font-medium">(Seu saldo: <strong className="text-slate-700">{auth.user?.credits || 0}</strong>)</span>
                                </p>
                            </div>
                        </div>

                        {/* Footer do Modal */}
                        <div className="p-5 sm:p-8 pt-4 border-t border-slate-100 flex items-center justify-end bg-slate-50/50 shrink-0">
                            <button
                                type="button"
                                disabled={isGeneratingCoverAi}
                                onClick={handleGenerateCoverWithAI}
                                className={`w-full sm:w-auto px-6 sm:px-8 py-3.5 rounded-2xl font-black text-xs text-white uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-xl cursor-pointer ${isGeneratingCoverAi ? 'bg-purple-400 cursor-not-allowed animate-pulse' : 'bg-slate-900 hover:bg-black hover:-translate-y-0.5 shadow-slate-200'}`}
                            >
                                {isGeneratingCoverAi ? (
                                    <>
                                        <i className="fas fa-circle-notch fa-spin"></i>
                                        <span>Gerando Arte...</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-paper-plane text-xs"></i>
                                        <span>Gerar Arte (-1 Crédito)</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL DE RESULTADO / PONTUAÇÃO DO KARAOKÊ */}
            {isVocalScoreModalOpen && vocalScoreSummary && (
                <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl sm:rounded-[36px] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 flex flex-col items-center text-center relative overflow-hidden animate-in zoom-in-95 duration-200" style={{ fontFamily: "'Montserrat', sans-serif" }}>
                        {/* Brilho de Fundo */}
                        <div className="absolute -top-24 -right-24 w-60 h-60 bg-amber-400/20 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

                        {/* Botão Fechar */}
                        <button
                            type="button"
                            onClick={() => setIsVocalScoreModalOpen(false)}
                            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-all cursor-pointer z-10"
                        >
                            <i className="fas fa-times"></i>
                        </button>

                        {/* Ícone de Troféu */}
                        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 via-orange-500 to-amber-500 text-white flex items-center justify-center text-3xl shadow-xl shadow-amber-400/30 mb-4 animate-bounce">
                            <i className="fas fa-trophy"></i>
                        </div>

                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 mb-2">
                            Avaliação Vocal Concluída
                        </span>

                        <h3 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mb-1">
                            {vocalScoreSummary.totalScore >= 90 ? 'Show Impecável! 🌟' : vocalScoreSummary.totalScore >= 70 ? 'Muito Bem Cantado! 👏' : 'Bom Ensaio! Continue! 🎵'}
                        </h3>
                        <p className="text-xs text-slate-500 font-medium mb-6">
                            {data.title || 'Sua música'} ({karaokeAudioMode === 'playback' ? 'Modo Playback' : 'Modo Guia'})
                        </p>

                        {/* Placar Gigante */}
                        <div className="w-full bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-5 flex items-center justify-around">
                            <div>
                                <div className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
                                    {vocalScoreSummary.totalScore}
                                    <span className="text-xl text-slate-400 font-bold">/100</span>
                                </div>
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Pontuação Geral</span>
                            </div>
                        </div>

                        {/* Barras de Desempenho Rítmico e Afinação */}
                        <div className="w-full space-y-3 mb-6 text-left">
                            <div>
                                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                                    <span className="flex items-center gap-1.5">
                                        <i className="fas fa-stopwatch text-indigo-500"></i> Métrica Rítmica (Timing)
                                    </span>
                                    <span className="font-black text-indigo-600">{vocalScoreSummary.rhythmScore}%</span>
                                </div>
                                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 rounded-full transition-all duration-1000"
                                        style={{ width: `${vocalScoreSummary.rhythmScore}%` }}
                                    ></div>
                                </div>
                            </div>

                            <div>
                                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                                    <span className="flex items-center gap-1.5">
                                        <i className="fas fa-music text-purple-500"></i> Afinação & Presença Tonal
                                    </span>
                                    <span className="font-black text-purple-600">{vocalScoreSummary.pitchScore}%</span>
                                </div>
                                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-1000"
                                        style={{ width: `${vocalScoreSummary.pitchScore}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>

                        {/* Botões de Ação */}
                        <div className="w-full flex flex-col sm:flex-row gap-2.5">
                            <button
                                type="button"
                                disabled={vocalScoreSummary.isSaving || vocalScoreSummary.saved}
                                onClick={handleSaveKaraokeScore}
                                className={`flex-1 py-3.5 px-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 ${
                                    vocalScoreSummary.saved
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200'
                                }`}
                            >
                                {vocalScoreSummary.isSaving ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin"></i>
                                        <span>Gravando...</span>
                                    </>
                                ) : vocalScoreSummary.saved ? (
                                    <>
                                        <i className="fas fa-check-circle"></i>
                                        <span>Pontuação Salva!</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-save"></i>
                                        <span>Salvar Pontuação</span>
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsVocalScoreModalOpen(false);
                                    playAudioSegment(0, (transcriptionData ? Number(transcriptionData[transcriptionData.length - 1]?.endTime || 180) : 180), 'full-lyrics');
                                }}
                                className="py-3.5 px-5 rounded-2xl font-black text-xs uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                            >
                                <i className="fas fa-rotate-left"></i>
                                <span>Cantar de Novo</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Histórico de Alterações Particular */}
            <MusicChangeHistoryModal
                isOpen={historyModalOpen}
                onClose={() => setHistoryModalOpen(false)}
                musicId={music?.id}
                musicTitle={music?.title || data.title}
                initialArea={historyModalArea}
                onRestored={(updatedMusic) => {
                    if (updatedMusic) {
                        setData(prev => ({
                            ...prev,
                            title: updatedMusic.title || prev.title,
                            lyrics: updatedMusic.lyrics || prev.lyrics,
                            composers: updatedMusic.composers || prev.composers,
                            is_instrumental: updatedMusic.is_instrumental ?? prev.is_instrumental,
                            track_type: updatedMusic.track_type || prev.track_type,
                            category_ids: updatedMusic.categories?.map(c => c.id) || prev.category_ids,
                            audio_file: updatedMusic.audio_file || prev.audio_file,
                            pre_guia_file: updatedMusic.pre_guia_file || prev.pre_guia_file,
                            playback_file: updatedMusic.playback_file || prev.playback_file,
                            cover_image: updatedMusic.cover_image || prev.cover_image,
                            chorus_settings: updatedMusic.chorus_settings || prev.chorus_settings,
                        }));
                    }
                }}
            />

            {/* Modal para Propor Alteração de Percentuais */}
            <ShareProposalModal
                isOpen={shareProposalModalOpen}
                onClose={() => setShareProposalModalOpen(false)}
                musicId={music?.id}
                musicTitle={music?.title || data.title}
                currentComposers={data.composers}
                currentUser={auth?.user}
                onProposalCreated={(newProposal) => {
                    setActivePendingProposal(newProposal);
                }}
            />

            {/* Modal de Revisão/Votação de Proposta de Percentuais */}
            <ShareProposalReviewModal
                isOpen={shareProposalReviewModalOpen}
                onClose={() => setShareProposalReviewModalOpen(false)}
                music={music}
                proposal={activePendingProposal}
                currentUserId={auth?.user?.id}
                onVoted={(updatedProposal) => {
                    setActivePendingProposal(updatedProposal.status === 'pending' ? updatedProposal : null);
                    if (updatedProposal.status === 'approved') {
                        setData(prev => ({
                            ...prev,
                            composers: updatedProposal.proposed_shares || prev.composers
                        }));
                    }
                    router.reload({ preserveScroll: true });
                }}
            />

            {/* MODAL MAXIMIZADO DE AJUSTE DE SINCRONIA DA PRONÚNCIA */}
            {maximizedTimingSegment !== null && transcriptionData && transcriptionData[maximizedTimingSegment] && (typeof document !== 'undefined') && createPortal(
                <div 
                    className="fixed inset-0 z-[99998] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setMaximizedTimingSegment(null);
                        }
                    }}
                >
                    <div 
                        className="relative w-full max-w-[1500px] h-[92vh] max-h-[96vh] bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-indigo-100 flex flex-col p-4 sm:p-6 overflow-hidden animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {renderTimingDrawerContent(maximizedTimingSegment, true)}
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL DE ALTA PRECISÃO DE POSICIONAMENTO NA WAVEFORM */}
            {precisionTimingSegmentIndex !== null && transcriptionData && transcriptionData[precisionTimingSegmentIndex] && (typeof document !== 'undefined') && createPortal(
                <PrecisionPhraseTimingModal
                    isOpen={precisionTimingSegmentIndex !== null}
                    onClose={() => setPrecisionTimingSegmentIndex(null)}
                    sIdx={precisionTimingSegmentIndex}
                    segment={transcriptionData[precisionTimingSegmentIndex]}
                    prevSegment={precisionTimingSegmentIndex > 0 ? transcriptionData[precisionTimingSegmentIndex - 1] : null}
                    nextSegment={precisionTimingSegmentIndex < (transcriptionData.length - 1) ? transcriptionData[precisionTimingSegmentIndex + 1] : null}
                    onApplyTiming={handleApplyPrecisionTiming}
                    getDecodedAudioBuffer={getDecodedAudioBuffer}
                    playAudioSegment={playAudioSegment}
                    stopAllAudioPlayback={stopAllAudioPlayback}
                    currentPlaybackTime={currentPlaybackTime}
                    playingId={playingId}
                    totalDuration={Number(
                        (audioRef.current?.duration && isFinite(audioRef.current.duration)) 
                            ? audioRef.current.duration 
                            : (audioBufferCacheRef.current?.duration || (data.audio_duration ? Number(data.audio_duration) : (transcriptionData?.length ? transcriptionData[transcriptionData.length - 1].endTime + 10 : 300)))
                    )}
                />,
                document.body
            )}
            {/* ─── PAINEL DE HISTÓRICO DE TRANSCRIÇÕES ──────────────────────────── */}
            {showHistoryPanel && typeof document !== 'undefined' && createPortal(
                <div
                    className="fixed inset-0 z-[99997] flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={(e) => { if (e.target === e.currentTarget) { setShowHistoryPanel(false); setHistoryCompareEntry(null); } }}
                >
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-slate-50 shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-200">
                                    <i className="fas fa-history text-sm"></i>
                                </div>
                                <div>
                                    <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">Histórico de Transcrições</h3>
                                    <p className="text-xs text-slate-500 mt-0.5">Últimas {transcriptionHistory.length} versões • Clique para comparar ou restaurar</p>
                                </div>
                            </div>
                            <button onClick={() => { setShowHistoryPanel(false); setHistoryCompareEntry(null); }} className="w-8 h-8 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition-all">
                                <i className="fas fa-times text-xs"></i>
                            </button>
                        </div>

                        <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
                            {/* Lista de versões */}
                            <div className="md:w-72 border-r border-slate-100 overflow-y-auto shrink-0">
                                {historyLoading ? (
                                    <div className="flex items-center justify-center py-12">
                                        <i className="fas fa-circle-notch fa-spin text-indigo-500 text-xl"></i>
                                    </div>
                                ) : transcriptionHistory.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
                                        <i className="fas fa-inbox text-3xl"></i>
                                        <p className="text-xs font-medium">Nenhum histórico salvo ainda</p>
                                        <p className="text-xs text-center px-4">Realize uma transcrição para que ela apareça aqui</p>
                                    </div>
                                ) : (
                                    <div className="p-3 space-y-2">
                                        {transcriptionHistory.map((entry, idx) => (
                                            <div
                                                key={entry.id}
                                                onClick={() => setHistoryCompareEntry(entry)}
                                                className={`p-3 rounded-2xl border cursor-pointer transition-all ${historyCompareEntry?.id === entry.id ? 'border-indigo-400 bg-indigo-50' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'}`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wide">
                                                        {idx === 0 ? '🟢 Mais recente' : `Versão ${transcriptionHistory.length - idx}`}
                                                    </span>
                                                    {entry.speech_model_used && (
                                                        <span className="text-[9px] bg-violet-100 text-violet-700 font-bold px-1.5 py-0.5 rounded-md">
                                                            {entry.speech_model_used.replace('universal-', 'U-')}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs font-medium text-slate-700 mt-1">{entry.created_at}</p>
                                                <div className="flex gap-3 mt-1.5 text-[10px] text-slate-400">
                                                    <span><i className="fas fa-font mr-1"></i>{entry.word_count} palavras</span>
                                                    {entry.confidence_avg != null && (
                                                        <span><i className="fas fa-check-circle mr-1"></i>{(entry.confidence_avg * 100).toFixed(0)}% conf.</span>
                                                    )}
                                                </div>
                                                <div className="flex gap-1.5 mt-2">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => { e.stopPropagation(); handleRestoreHistory(entry); }}
                                                        className="flex-1 text-[10px] font-bold bg-indigo-600 text-white py-1 rounded-lg hover:bg-indigo-700 transition-all"
                                                    >
                                                        <i className="fas fa-undo mr-1"></i>Restaurar
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => { e.stopPropagation(); setHistoryCompareEntry(entry); }}
                                                        className="flex-1 text-[10px] font-bold bg-slate-100 text-slate-600 py-1 rounded-lg hover:bg-slate-200 transition-all"
                                                    >
                                                        <i className="fas fa-columns mr-1"></i>Comparar
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Painel de comparação */}
                            <div className="flex-1 overflow-y-auto p-5 min-h-0">
                                {!historyCompareEntry ? (
                                    <div className="flex flex-col items-center justify-center h-full text-slate-300 gap-3">
                                        <i className="fas fa-columns text-4xl"></i>
                                        <p className="text-sm font-medium">Selecione uma versão para comparar</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-3">
                                            <h4 className="text-sm font-black text-slate-700">Comparando: versão de {historyCompareEntry.created_at}</h4>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {/* Versão do histórico */}
                                            <div className="space-y-2">
                                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                                                    <span className="w-2 h-2 rounded-full bg-violet-500 inline-block"></span>
                                                    Versão histórica ({historyCompareEntry.created_at})
                                                </p>
                                                <div className="bg-violet-50 border border-violet-100 rounded-2xl p-4 text-xs text-slate-700 leading-relaxed max-h-[50vh] overflow-y-auto whitespace-pre-wrap font-mono">
                                                    {historyCompareEntry.transcript_text || '—'}
                                                </div>
                                            </div>
                                            {/* Versão atual */}
                                            <div className="space-y-2">
                                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                                                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                                                    Versão atual (em uso)
                                                </p>
                                                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-xs text-slate-700 leading-relaxed max-h-[50vh] overflow-y-auto whitespace-pre-wrap font-mono">
                                                    {data.lyrics || transcriptionData?.map(s => s.text).join('\n') || '— Sem transcrição atual —'}
                                                </div>
                                            </div>
                                        </div>
                                        {/* Diff de palavras */}
                                        {(() => {
                                            const oldWords = new Set((historyCompareEntry.transcript_text || '').toLowerCase().split(/\s+/).filter(Boolean));
                                            const newWords = new Set((data.lyrics || '').toLowerCase().split(/\s+/).filter(Boolean));
                                            const added = [...newWords].filter(w => !oldWords.has(w));
                                            const removed = [...oldWords].filter(w => !newWords.has(w));
                                            if (added.length === 0 && removed.length === 0) return (
                                                <p className="text-xs text-center text-slate-400 py-3">✅ As transcrições são idênticas.</p>
                                            );
                                            return (
                                                <div className="grid grid-cols-2 gap-3">
                                                    {removed.length > 0 && (
                                                        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-3">
                                                            <p className="text-[10px] font-black text-rose-600 uppercase mb-2">Removidas da versão atual ({removed.length})</p>
                                                            <div className="flex flex-wrap gap-1">
                                                                {removed.slice(0, 40).map((w, i) => <span key={i} className="text-[10px] bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded-md">{w}</span>)}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {added.length > 0 && (
                                                        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3">
                                                            <p className="text-[10px] font-black text-emerald-600 uppercase mb-2">Adicionadas na versão atual ({added.length})</p>
                                                            <div className="flex flex-wrap gap-1">
                                                                {added.slice(0, 40).map((w, i) => <span key={i} className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-md">{w}</span>)}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
            {/* ─────────────────────────────────────────────────────────────────── */}

        </AuthenticatedLayout>
    );
}

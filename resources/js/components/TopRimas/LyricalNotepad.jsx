import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
    PenTool, X, Copy, Check, FilePlus, Download, Share2, 
    FolderPlus, Folder, Plus, Sparkles, ExternalLink, Loader2,
    RotateCcw, Save, PanelLeft, PanelRight, BookOpen, Trash2
} from 'lucide-react';
import { 
    escandirVersoClient, 
    METRIC_NAMES,
    separarSilabasGramaticais,
    separarSilabasPoeticas,
    restaurarGrafiaNormal
} from './metricHelper';
import VerseMeaningModal from './VerseMeaningModal';

// Altura rigorosamente idêntica para cada linha do editor e seu respectivo indicador métrico
const ROW_HEIGHT = 30; // Altura exata em pixels de cada linha de texto e de cada indicador
const TOP_PADDING = 12; // Padding vertical superior do textarea e do gutter

export default function LyricalNotepad({
    isOpen,
    onToggle,
    draftText = '',
    onDraftChange,
    initialFolders = [],
    isAuthenticated = false,
    onToast,
    isLight = false,
    inDashboard = false,
    sidePosition: propSidePosition,
    onSidePositionChange,
    referenceOpen: propReferenceOpen,
    onReferenceOpenChange
}) {
    const [mounted, setMounted] = useState(false);
    const [copied, setCopied] = useState(false);
    const textareaRef = useRef(null);
    const gutterRef = useRef(null);
    const verseActionsRef = useRef(null);
    const refVerseActionsRef = useRef(null);

    // Estado do Modal de Consulta de Significado do Verso
    const [verseMeaningModal, setVerseMeaningModal] = useState({
        isOpen: false,
        verso: '',
        targetLineIdx: null
    });

    const handleOpenVerseMeaning = (line, lineIdx = null) => {
        const cleanVerse = restaurarGrafiaNormal(line).trim();
        if (!cleanVerse) return;
        setVerseMeaningModal({
            isOpen: true,
            verso: cleanVerse,
            targetLineIdx: lineIdx
        });
    };

    const handleInsertVerseSuggestion = (suggestion) => {
        if (!suggestion) return;
        if (verseMeaningModal.targetLineIdx !== null && verseMeaningModal.targetLineIdx !== undefined) {
            const draftLines = draftText.split('\n');
            draftLines.splice(verseMeaningModal.targetLineIdx + 1, 0, suggestion);
            const updated = draftLines.join('\n');
            onDraftChange(updated);
            if (typeof window !== 'undefined') {
                localStorage.setItem('top_rimas_draft_text', updated);
            }
        } else {
            const updated = draftText.trim() ? `${draftText.trim()}\n${suggestion}` : suggestion;
            onDraftChange(updated);
            if (typeof window !== 'undefined') {
                localStorage.setItem('top_rimas_draft_text', updated);
            }
        }
    };

    // Detecta se está sendo renderizado no contexto do Escritório Virtual
    const isVirtualOffice = useMemo(() => {
        if (inDashboard || isLight) return true;
        if (typeof window !== 'undefined') {
            const path = window.location.pathname || '';
            return path.includes('escritorio') || path.includes('dashboard') || path.includes('ferramentas');
        }
        return false;
    }, [inDashboard, isLight]);

    // Ouvir se há notas importantes ativas no mobile (para ajustar o empilhamento vertical do FAB)
    const [hasMobileNotes, setHasMobileNotes] = useState(false);

    useEffect(() => {
        const handleNotesCount = (e) => {
            setHasMobileNotes(Boolean(e.detail?.count > 0));
        };
        window.addEventListener('importantNotesCountUpdated', handleNotesCount);
        return () => window.removeEventListener('importantNotesCountUpdated', handleNotesCount);
    }, []);

    // Estado do Modal de Salvamento no LabHits (usuário logado)
    const [showLabHitsModal, setShowLabHitsModal] = useState(false);
    const [folders, setFolders] = useState(initialFolders || []);
    const [noteTitle, setNoteTitle] = useState('');
    const [selectedFolderId, setSelectedFolderId] = useState('');
    const [isCreatingFolder, setIsCreatingFolder] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [isManualSaving, setIsManualSaving] = useState(false);
    const [isCreatingFolderLoading, setIsCreatingFolderLoading] = useState(false);

    // Constrói árvore hierárquica de pastas com indentação para visualização estruturada
    const hierarchicalFolders = useMemo(() => {
        if (!folders || !Array.isArray(folders) || folders.length === 0) {
            return [];
        }

        const byParent = new Map();
        const idMap = new Map();

        folders.forEach((f) => {
            idMap.set(f.id, f);
        });

        folders.forEach((f) => {
            const pid = f.parent_id && idMap.has(f.parent_id) && f.parent_id !== f.id ? f.parent_id : 'root';
            if (!byParent.has(pid)) {
                byParent.set(pid, []);
            }
            byParent.get(pid).push(f);
        });

        const result = [];
        const visited = new Set();

        const traverse = (parentId, depth) => {
            const children = byParent.get(parentId) || [];
            children.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR', { sensitivity: 'base' }));

            children.forEach((child) => {
                if (visited.has(child.id)) return;
                visited.add(child.id);

                result.push({
                    ...child,
                    depth,
                });

                traverse(child.id, depth + 1);
            });
        };

        traverse('root', 0);

        // Pastas órfãs ou ciclos de fallback
        folders.forEach((f) => {
            if (!visited.has(f.id)) {
                result.push({
                    ...f,
                    depth: 0,
                });
            }
        });

        return result;
    }, [folders]);

    const selectedFolder = useMemo(() => {
        return folders.find((f) => String(f.id) === String(selectedFolderId)) || null;
    }, [folders, selectedFolderId]);

    // Identificador da nota ativa no LabHits (se já foi salva para autosave no mesmo arquivo)
    const [savedNoteId, setSavedNoteId] = useState(() => {
        if (typeof window !== 'undefined') {
            const stored = localStorage.getItem('toprimas_notepad_note_id');
            return stored ? Number(stored) : null;
        }
        return null;
    });
    const [savedNoteTitle, setSavedNoteTitle] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('toprimas_notepad_note_title') || '';
        }
        return '';
    });
    const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
    const [lastSavedTime, setLastSavedTime] = useState(null);
    const [isSaveAsModal, setIsSaveAsModal] = useState(false);
    const lastSavedContentRef = useRef(draftText);

    // Modo de divisão de sílabas do rascunho: 'normal' | 'gramatical' | 'poetica'
    const [syllableMode, setSyllableMode] = useState('normal');
    const normalDraftCacheRef = useRef(draftText);

    // Posição de alinhamento do bloco: 'left' | 'right' (persistida no localStorage)
    const [internalSidePosition, setInternalSidePosition] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('toprimas_notepad_side') || 'right';
        }
        return 'right';
    });

    const [internalReferenceOpen, setInternalReferenceOpen] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('toprimas_reference_open') === '1';
        }
        return false;
    });

    const sidePosition = propSidePosition !== undefined ? propSidePosition : internalSidePosition;
    const referenceOpen = propReferenceOpen !== undefined ? propReferenceOpen : internalReferenceOpen;

    const toggleSidePosition = () => {
        const nextSide = sidePosition === 'right' ? 'left' : 'right';
        if (onSidePositionChange) {
            onSidePositionChange(nextSide);
        } else {
            setInternalSidePosition(nextSide);
            if (typeof window !== 'undefined') {
                localStorage.setItem('toprimas_notepad_side', nextSide);
            }
        }
        if (onToast) {
            onToast(nextSide === 'left' ? 'Bloco do Compositor fixado à esquerda' : 'Bloco do Compositor fixado à direita');
        }
    };

    const toggleReferenceOpen = () => {
        const nextOpen = !referenceOpen;
        if (onReferenceOpenChange) {
            onReferenceOpenChange(nextOpen);
        } else {
            setInternalReferenceOpen(nextOpen);
            if (typeof window !== 'undefined') {
                localStorage.setItem('toprimas_reference_open', nextOpen ? '1' : '0');
            }
        }
        if (nextOpen) {
            setMobileActiveTab('reference');
        }
        if (onToast) {
            onToast(nextOpen ? 'Campo de referência aberto para estudo' : 'Campo de referência fechado');
        }
    };

    // ── TEXTO DE REFERÊNCIA / ESTUDO DE POEMAS (persistido em localStorage) ──
    const [referenceText, setReferenceText] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('toprimas_reference_text') || '';
        }
        return '';
    });
    const [refSyllableMode, setRefSyllableMode] = useState('normal');
    const refNormalCacheRef = useRef(referenceText);
    const refTextareaRef = useRef(null);
    const refGutterRef = useRef(null);
    const [refCopied, setRefCopied] = useState(false);
    const [mobileActiveTab, setMobileActiveTab] = useState('draft'); // 'draft' | 'reference'

    // Linhas do texto de referência
    const refLines = useMemo(() => {
        return referenceText.split('\n');
    }, [referenceText]);

    // Cálculo métrico em tempo real por verso para o texto de referência
    const refLineMetrics = useMemo(() => {
        return refLines.map((line) => {
            if (!line.trim()) return null;
            const count = escandirVersoClient(restaurarGrafiaNormal(line));
            return {
                count,
                name: METRIC_NAMES[count] || `${count} sílabas poéticas`
            };
        });
    }, [refLines]);

    const refActiveVersesCount = useMemo(() => {
        return refLines.filter(l => l.trim()).length;
    }, [refLines]);

    const refTotalWords = useMemo(() => {
        const trimmed = referenceText.trim();
        return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    }, [referenceText]);

    const refTotalPoeticSyllables = useMemo(() => {
        return refLineMetrics.reduce((acc, m) => acc + (m ? m.count : 0), 0);
    }, [refLineMetrics]);

    const handleReferenceTextChange = (e) => {
        const val = e.target.value;
        setReferenceText(val);
        if (typeof window !== 'undefined') {
            localStorage.setItem('toprimas_reference_text', val);
        }
        if (refSyllableMode === 'normal') {
            refNormalCacheRef.current = val;
        } else if (!val.includes('-') && !val.includes('(') && !val.includes('/') && !val.includes('_')) {
            setRefSyllableMode('normal');
            refNormalCacheRef.current = val;
        }
    };

    const handleRefSepararSilabas = () => {
        if (!referenceText.trim()) return;
        if (
            refSyllableMode === 'normal' ||
            !refNormalCacheRef.current ||
            refNormalCacheRef.current.includes('/') ||
            refNormalCacheRef.current.includes('-')
        ) {
            refNormalCacheRef.current = restaurarGrafiaNormal(referenceText);
        }
        const convertido = separarSilabasGramaticais(referenceText);
        setReferenceText(convertido);
        if (typeof window !== 'undefined') {
            localStorage.setItem('toprimas_reference_text', convertido);
        }
        setRefSyllableMode('gramatical');
        if (onToast) onToast('Texto de referência separado em sílabas gramaticais!');
    };

    const handleRefSepararPoeticas = () => {
        if (!referenceText.trim()) return;
        if (
            refSyllableMode === 'normal' ||
            !refNormalCacheRef.current ||
            refNormalCacheRef.current.includes('/') ||
            refNormalCacheRef.current.includes('-')
        ) {
            refNormalCacheRef.current = restaurarGrafiaNormal(referenceText);
        }
        const convertido = separarSilabasPoeticas(referenceText);
        setReferenceText(convertido);
        if (typeof window !== 'undefined') {
            localStorage.setItem('toprimas_reference_text', convertido);
        }
        setRefSyllableMode('poetica');
        if (onToast) onToast('Texto de referência separado em sílabas poéticas!');
    };

    const handleRefVoltarGrafiaNormal = () => {
        if (!referenceText.trim()) return;
        const cache = refNormalCacheRef.current;
        if (
            cache &&
            !cache.includes('/') &&
            !cache.includes('_') &&
            !cache.includes('-') &&
            cache.trim() !== referenceText.trim()
        ) {
            setReferenceText(cache);
            if (typeof window !== 'undefined') {
                localStorage.setItem('toprimas_reference_text', cache);
            }
            setRefSyllableMode('normal');
            if (onToast) onToast('Grafia normal restaurada na referência!');
            return;
        }
        const normalizado = restaurarGrafiaNormal(referenceText);
        setReferenceText(normalizado);
        refNormalCacheRef.current = normalizado;
        if (typeof window !== 'undefined') {
            localStorage.setItem('toprimas_reference_text', normalizado);
        }
        setRefSyllableMode('normal');
        if (onToast) onToast('Grafia normal restaurada na referência!');
    };

    const isRefGrafiaNormalDisabled = useMemo(() => {
        if (!referenceText.trim()) return true;
        if (refSyllableMode === 'gramatical' || refSyllableMode === 'poetica') return false;
        if (referenceText.includes('/') || referenceText.includes('-') || referenceText.includes('_') || referenceText.includes('(')) {
            return false;
        }
        return true;
    }, [referenceText, refSyllableMode]);

    const handleRefCopy = async () => {
        if (!referenceText.trim()) return;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(referenceText);
                setRefCopied(true);
                setTimeout(() => setRefCopied(false), 2000);
                if (onToast) onToast('Texto de referência copiado!');
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleRefClear = () => {
        setReferenceText('');
        refNormalCacheRef.current = '';
        if (typeof window !== 'undefined') {
            localStorage.setItem('toprimas_reference_text', '');
        }
        setRefSyllableMode('normal');
        if (onToast) onToast('Texto de referência limpo.');
    };

    const handleLoadExample = () => {
        const example = "De tudo ao meu amor serei atento\nAntes, e com tal zelo, e sempre, e tanto\nQue mesmo em face do maior encanto\nDele se encante mais meu pensamento";
        setReferenceText(example);
        refNormalCacheRef.current = example;
        if (typeof window !== 'undefined') {
            localStorage.setItem('toprimas_reference_text', example);
        }
        setRefSyllableMode('normal');
        if (onToast) onToast('Poema de exemplo carregado para estudo!');
    };

    const handleInsertRefIntoDraft = () => {
        if (!referenceText.trim()) return;
        const trimmedRef = referenceText.trim();
        const updated = draftText.trim() ? `${draftText.trim()}\n\n${trimmedRef}` : trimmedRef;
        onDraftChange(updated);
        if (typeof window !== 'undefined') {
            localStorage.setItem('top_rimas_draft_text', updated);
        }
        if (onToast) onToast('Texto de referência adicionado ao seu Bloco de Letras!');
    };

    const handleRefScroll = (e) => {
        if (refGutterRef.current) {
            refGutterRef.current.scrollTop = e.target.scrollTop;
        }
        if (refVerseActionsRef.current) {
            refVerseActionsRef.current.scrollTop = e.target.scrollTop;
        }
    };

    const handleRefGutterWheel = (e) => {
        if (refTextareaRef.current) {
            refTextareaRef.current.scrollTop += e.deltaY;
        }
    };

    // Autosave com debounce (1500ms) quando houver nota ativa salva no LabHits
    useEffect(() => {
        if (!isAuthenticated || !savedNoteId) return;
        if (!draftText.trim()) return;
        if (draftText === lastSavedContentRef.current) return;

        setSaveStatus('saving');

        const timeoutId = setTimeout(async () => {
            try {
                const res = await fetch('/ferramentas/top-rimas/labhits/salvar', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        note_id: savedNoteId,
                        content: draftText,
                        title: savedNoteTitle || undefined,
                    })
                });

                if (!res.ok) throw new Error('Falha no salvamento automático');
                const data = await res.json();

                if (data.success) {
                    lastSavedContentRef.current = draftText;
                    setSaveStatus('saved');
                    setLastSavedTime(data.updated_at || new Date().toLocaleTimeString().slice(0, 5));
                } else {
                    setSaveStatus('error');
                }
            } catch (err) {
                console.error('Erro no autosave:', err);
                setSaveStatus('error');
            }
        }, 1500);

        return () => clearTimeout(timeoutId);
    }, [draftText, savedNoteId, isAuthenticated, savedNoteTitle]);

    const handleSepararSilabas = () => {
        if (!draftText.trim()) return;
        if (
            syllableMode === 'normal' ||
            !normalDraftCacheRef.current ||
            normalDraftCacheRef.current.includes('/') ||
            normalDraftCacheRef.current.includes('-')
        ) {
            normalDraftCacheRef.current = restaurarGrafiaNormal(draftText);
        }
        const convertido = separarSilabasGramaticais(draftText);
        onDraftChange(convertido);
        setSyllableMode('gramatical');
        if (onToast) onToast('Texto separado em sílabas gramaticais!');
    };

    const handleSepararPoeticas = () => {
        if (!draftText.trim()) return;
        if (
            syllableMode === 'normal' ||
            !normalDraftCacheRef.current ||
            normalDraftCacheRef.current.includes('/') ||
            normalDraftCacheRef.current.includes('-')
        ) {
            normalDraftCacheRef.current = restaurarGrafiaNormal(draftText);
        }
        const convertido = separarSilabasPoeticas(draftText);
        onDraftChange(convertido);
        setSyllableMode('poetica');
        if (onToast) onToast('Texto separado em sílabas poéticas (escansão musical)!');
    };

    const handleVoltarGrafiaNormal = () => {
        if (!draftText.trim()) return;

        const cache = normalDraftCacheRef.current;
        if (
            cache &&
            !cache.includes('/') &&
            !cache.includes('_') &&
            !cache.includes('-') &&
            cache.trim() !== draftText.trim()
        ) {
            onDraftChange(cache);
            setSyllableMode('normal');
            if (onToast) onToast('Grafia normal restaurada!');
            return;
        }

        const normalizado = restaurarGrafiaNormal(draftText);
        onDraftChange(normalizado);
        normalDraftCacheRef.current = normalizado;
        setSyllableMode('normal');
        if (onToast) onToast('Grafia normal restaurada!');
    };

    const handleTextareaChange = (e) => {
        const val = e.target.value;
        onDraftChange(val);
        if (syllableMode === 'normal') {
            normalDraftCacheRef.current = val;
        } else if (!val.includes('-') && !val.includes('(') && !val.includes('/') && !val.includes('_')) {
            setSyllableMode('normal');
            normalDraftCacheRef.current = val;
        }
    };

    useEffect(() => {
        setMounted(true);
    }, []);

    // Sincroniza pastas iniciais se mudarem via props
    useEffect(() => {
        if (initialFolders && initialFolders.length > 0) {
            setFolders(initialFolders);
        }
    }, [initialFolders]);

    // Linhas do rascunho
    const lines = useMemo(() => {
        return draftText.split('\n');
    }, [draftText]);

    // Cálculo métrico em tempo real por verso
    const lineMetrics = useMemo(() => {
        return lines.map((line) => {
            if (!line.trim()) return null;
            const count = escandirVersoClient(restaurarGrafiaNormal(line));
            return {
                count,
                name: METRIC_NAMES[count] || `${count} sílabas poéticas`
            };
        });
    }, [lines]);

    const activeVersesCount = useMemo(() => {
        return lines.filter(l => l.trim()).length;
    }, [lines]);

    const totalWords = useMemo(() => {
        const trimmed = draftText.trim();
        return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    }, [draftText]);

    // Total acumulado de sílabas poéticas de todos os versos escandidos
    const totalPoeticSyllables = useMemo(() => {
        return lineMetrics.reduce((acc, m) => acc + (m ? m.count : 0), 0);
    }, [lineMetrics]);

    // Sincroniza a rolagem vertical do contador métrico com o textarea
    const handleScroll = (e) => {
        if (gutterRef.current) {
            gutterRef.current.scrollTop = e.target.scrollTop;
        }
        if (verseActionsRef.current) {
            verseActionsRef.current.scrollTop = e.target.scrollTop;
        }
    };

    // Permite rolar o textarea com a roda do mouse também sobre a barra lateral de métrica
    const handleGutterWheel = (e) => {
        if (textareaRef.current) {
            textareaRef.current.scrollTop += e.deltaY;
        }
    };

    // O botão de Grafia Normal sempre deve estar habilitado ao clicar em qualquer botão de separação
    const isGrafiaNormalDisabled = useMemo(() => {
        if (!draftText.trim()) return true;
        if (syllableMode === 'gramatical' || syllableMode === 'poetica') return false;
        if (draftText.includes('/') || draftText.includes('-') || draftText.includes('_') || draftText.includes('(')) {
            return false;
        }
        return true;
    }, [draftText, syllableMode]);

    // Ação: Copiar letra
    const handleCopy = async () => {
        if (!draftText.trim()) return;

        let success = false;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(draftText);
                success = true;
            }
        } catch (err) {
            // fallback
        }

        if (!success) {
            try {
                const tempTextArea = document.createElement('textarea');
                tempTextArea.value = draftText;
                tempTextArea.style.position = 'fixed';
                tempTextArea.style.left = '-9999px';
                tempTextArea.style.top = '0';
                document.body.appendChild(tempTextArea);
                tempTextArea.focus();
                tempTextArea.select();
                success = document.execCommand('copy');
                document.body.removeChild(tempTextArea);
            } catch (e) {
                success = false;
            }
        }

        if (success) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
            if (onToast) onToast('Letra copiada para a área de transferência! ✨');
        } else {
            if (onToast) onToast('Não foi possível copiar automaticamente.');
        }
    };

    // Ação: Baixar .txt
    const handleDownload = () => {
        if (!draftText.trim()) return;
        const blob = new Blob([draftText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const timestamp = new Date().toISOString().slice(0, 10);
        link.download = `minha-letra-compositor-top-${timestamp}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        if (onToast) onToast('Download do rascunho iniciado (.txt)! 📄');
    };

    // Ação: Nova nota (limpa rascunho com confirmação)
    const handleNewNote = () => {
        if (!draftText.trim()) return;
        if (window.confirm('Deseja iniciar um novo rascunho? O texto atual será limpo (certifique-se de ter salvo antes).')) {
            onDraftChange('');
            setSavedNoteId(null);
            setSavedNoteTitle('');
            setSaveStatus('idle');
            setLastSavedTime(null);
            if (typeof window !== 'undefined') {
                localStorage.removeItem('toprimas_notepad_note_id');
                localStorage.removeItem('toprimas_notepad_note_title');
            }
            if (onToast) onToast('Novo rascunho pronto!');
        }
    };

    // Ação: Compartilhar nativo ou copiar link
    const handleShare = async () => {
        if (!draftText.trim()) return;
        if (typeof navigator !== 'undefined' && navigator.share) {
            try {
                await navigator.share({
                    title: 'Minha Composição - Compositor.top',
                    text: draftText,
                });
                return;
            } catch (err) {
                if (err.name !== 'AbortError') {
                    console.error('Erro ao compartilhar:', err);
                }
            }
        }
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(draftText);
            if (onToast) onToast('Letra copiada para compartilhar!');
        }
    };

    // Obtém CSRF token do Laravel
    const getCsrfToken = () => {
        if (typeof document === 'undefined') return '';
        return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    };

    // Carrega pastas do LabHits se necessário
    const fetchLabhitsFolders = async () => {
        try {
            const res = await fetch('/ferramentas/top-rimas/labhits/pastas');
            if (res.ok) {
                const data = await res.json();
                if (data.folders) setFolders(data.folders);
            }
        } catch (e) {
            console.error('Erro ao buscar pastas do LabHits:', e);
        }
    };

    // Ação: Botão Salvar (Semelhante a editor de texto)
    const handleSaveClick = async () => {
        if (!draftText.trim()) return;

        // Se a nota JÁ possui um ID salvo, executa salvamento imediato no mesmo arquivo
        if (savedNoteId) {
            setIsManualSaving(true);
            try {
                const res = await fetch('/ferramentas/top-rimas/labhits/salvar', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': getCsrfToken(),
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        note_id: savedNoteId,
                        content: draftText,
                        title: savedNoteTitle || undefined,
                    })
                });

                if (!res.ok) throw new Error('Falha ao salvar no LabHits');
                const data = await res.json();

                if (data.success) {
                    lastSavedContentRef.current = draftText;
                    setSaveStatus('saved');
                    setLastSavedTime(data.updated_at || new Date().toLocaleTimeString().slice(0, 5));
                    if (onToast) onToast('Alterações salvas no LabHits! 📁✨');
                } else {
                    if (onToast) onToast('Erro ao salvar no LabHits.');
                }
            } catch (err) {
                console.error(err);
                if (onToast) onToast('Erro ao salvar no LabHits. Tente novamente.');
            } finally {
                setIsManualSaving(false);
            }
            return;
        }

        // Se é a PRIMEIRA VEZ que o conteúdo vai ser salvo, abre modal para nomear e escolher pasta
        setIsSaveAsModal(false);
        const firstLine = lines.find(l => l.trim()) || '';
        const defaultTitle = firstLine.trim().slice(0, 45) || 'Nova Composição TopRimas';
        setNoteTitle(defaultTitle);
        setIsCreatingFolder(false);
        setNewFolderName('');
        fetchLabhitsFolders();
        setShowLabHitsModal(true);
    };

    // Ação: Botão Salvar Como (Abre sempre o modal para salvar como novo arquivo independente)
    const handleSaveAsClick = () => {
        if (!draftText.trim()) return;

        setIsSaveAsModal(true);
        const firstLine = lines.find(l => l.trim()) || '';
        const defaultTitle = (savedNoteTitle ? `${savedNoteTitle} (Cópia)` : (firstLine.trim().slice(0, 40) || 'Nova Composição')).slice(0, 50);
        setNoteTitle(defaultTitle);
        setIsCreatingFolder(false);
        setNewFolderName('');
        fetchLabhitsFolders();
        setShowLabHitsModal(true);
    };

    // Cria nova pasta inline no LabHits (se houver pasta selecionada, cria como subpasta)
    const handleCreateFolder = async () => {
        const trimmed = newFolderName.trim();
        if (!trimmed) return;

        setIsCreatingFolderLoading(true);
        try {
            const parentId = selectedFolderId ? Number(selectedFolderId) : null;
            const res = await fetch('/ferramentas/top-rimas/labhits/criar-pasta', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({ 
                    name: trimmed,
                    parent_id: parentId
                })
            });

            if (!res.ok) throw new Error('Falha ao criar pasta');
            const data = await res.json();

            if (data.folder) {
                setFolders((prev) => [...prev, data.folder]);
                setSelectedFolderId(data.folder.id);
                setIsCreatingFolder(false);
                setNewFolderName('');
                const parentFolder = folders.find(f => String(f.id) === String(parentId));
                if (onToast) {
                    if (parentFolder) {
                        onToast(`Subpasta "${trimmed}" criada em "${parentFolder.name}"! 📁`);
                    } else {
                        onToast(`Pasta "${trimmed}" criada no LabHits! 📁`);
                    }
                }
            }
        } catch (err) {
            console.error(err);
            if (onToast) onToast('Erro ao criar pasta no LabHits.');
        } finally {
            setIsCreatingFolderLoading(false);
        }
    };

    // Salva a anotação no LabHits através do modal (1º Salvamento ou "Salvar Como")
    const handleSaveToLabHits = async () => {
        if (!draftText.trim()) return;

        setIsSaving(true);
        try {
            const parentId = selectedFolderId ? Number(selectedFolderId) : null;
            const payload = {
                title: noteTitle.trim(),
                content: draftText,
                folder_id: selectedFolderId ? Number(selectedFolderId) : null,
                parent_id: parentId,
                new_folder_name: isCreatingFolder && newFolderName.trim() ? newFolderName.trim() : null
            };

            // Se NÃO for Salvar Como e já houver savedNoteId, atualiza a mesma nota
            if (!isSaveAsModal && savedNoteId) {
                payload.note_id = savedNoteId;
            }

            const res = await fetch('/ferramentas/top-rimas/labhits/salvar', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error('Falha ao salvar no LabHits');
            const data = await res.json();

            if (data.success) {
                lastSavedContentRef.current = draftText;
                setSavedNoteId(data.note_id);
                setSavedNoteTitle(data.title || noteTitle.trim());
                if (typeof window !== 'undefined') {
                    localStorage.setItem('toprimas_notepad_note_id', String(data.note_id));
                    localStorage.setItem('toprimas_notepad_note_title', data.title || noteTitle.trim());
                }
                setSaveStatus('saved');
                setLastSavedTime(data.updated_at || new Date().toLocaleTimeString().slice(0, 5));
                setShowLabHitsModal(false);
                if (onToast) onToast(isSaveAsModal ? 'Nova cópia salva no LabHits! 📁✨' : 'Letra salva no LabHits! 📁✨');
            }
        } catch (err) {
            console.error(err);
            if (onToast) onToast('Erro ao salvar no LabHits. Tente novamente.');
        } finally {
            setIsSaving(false);
        }
    };

    if (!mounted || typeof document === 'undefined') return null;

    const buttonPositionClasses = isVirtualOffice
        ? (hasMobileNotes
            ? 'bottom-64 right-6 lg:bottom-28 ' + (sidePosition === 'left' ? 'lg:left-[304px] lg:right-auto' : 'lg:right-8')
            : 'bottom-44 right-6 lg:bottom-28 ' + (sidePosition === 'left' ? 'lg:left-[304px] lg:right-auto' : 'lg:right-8'))
        : 'bottom-6 right-6 sm:bottom-8 ' + (sidePosition === 'left' ? 'sm:left-8 sm:right-auto' : 'sm:right-8');

    const notepadContent = (
        <>
            {/* ── BOTÃO FLUTUANTE PARA ABRIR O BLOCO DE NOTAS (Mobile: Posicionado à direita, apenas ícone da caneta) ── */}
            {!isOpen && (
                <button
                    type="button"
                    onClick={onToggle}
                    title="Bloco de Letras"
                    className={`fixed z-[150] flex items-center justify-center gap-2.5 w-12 h-12 sm:w-auto sm:h-auto sm:px-4 sm:py-3 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold shadow-2xl shadow-amber-500/30 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer ${buttonPositionClasses}`}
                >
                    <PenTool className="w-5 h-5 shrink-0" />
                    <span className="hidden sm:inline">Bloco de Letras</span>
                    {draftText.trim().length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-slate-950 animate-ping absolute top-2.5 right-2.5 sm:relative sm:top-auto sm:right-auto" />
                    )}
                </button>
            )}

            {/* ── PAINEL DOCK / SLIDE-OVER DO BLOCO DE NOTAS (z-[230], SEM BACKDROP PARA PERMITIR PESQUISA SIMULTÂNEA) ── */}
            <div
                className={`fixed top-0 bottom-0 z-[230] w-full sm:w-[480px] shadow-2xl flex flex-col transition-all duration-300 ease-in-out ${
                    sidePosition === 'left' 
                        ? 'left-0 border-r ' + (isLight ? 'border-slate-200 shadow-[12px_0_35px_rgba(0,0,0,0.08)]' : 'border-slate-800 shadow-[15px_0_45px_rgba(0,0,0,0.7)]')
                        : (referenceOpen
                            ? 'right-0 sm:right-[440px] sm:w-[480px] border-l sm:border-r ' + (isLight ? 'border-slate-200 shadow-[-12px_0_35px_rgba(0,0,0,0.08)]' : 'border-slate-800 shadow-[-15px_0_45px_rgba(0,0,0,0.7)]')
                            : 'right-0 sm:w-[480px] border-l ' + (isLight ? 'border-slate-200 shadow-[-12px_0_35px_rgba(0,0,0,0.08)]' : 'border-slate-800 shadow-[-15px_0_45px_rgba(0,0,0,0.7)]'))
                } ${
                    isLight 
                        ? 'bg-white text-slate-800' 
                        : 'bg-slate-900 text-white'
                } ${
                    isOpen 
                        ? 'translate-x-0 pointer-events-auto' 
                        : sidePosition === 'left' 
                            ? '-translate-x-full pointer-events-none' 
                            : 'translate-x-full pointer-events-none'
                } ${
                    referenceOpen && mobileActiveTab === 'reference' ? 'hidden sm:flex' : 'flex'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Switcher no mobile quando ambos estão ativos */}
                {referenceOpen && (
                    <div className="flex sm:hidden items-center border-b border-slate-800/80 bg-slate-950 p-1 shrink-0">
                        <button
                            type="button"
                            onClick={() => setMobileActiveTab('draft')}
                            className="flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 bg-amber-500 text-slate-950"
                        >
                            <PenTool className="w-3.5 h-3.5" />
                            <span>Bloco do Compositor</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMobileActiveTab('reference')}
                            className="flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 text-slate-400 hover:text-white"
                        >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Texto de Referência</span>
                        </button>
                    </div>
                )}

                {/* Header do Bloco */}
                <div className={`flex items-end justify-between px-5 py-3.5 border-b ${
                    isLight ? 'border-slate-100 bg-white' : 'border-slate-800 bg-slate-900'
                }`}>
                    <div className="flex items-start gap-2.5 min-w-0">
                        <div className={`p-2 rounded-xl border shrink-0 mt-0.5 ${
                            isLight 
                                ? 'bg-amber-50 text-amber-600 border-amber-200' 
                                : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        }`}>
                            <PenTool className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <h3 className={`font-extrabold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 ${
                                isLight ? 'text-slate-900' : 'text-white'
                            }`}>
                                <span className="whitespace-nowrap">Bloco do Compositor</span>
                                <span 
                                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border cursor-help whitespace-nowrap shrink-0 ${
                                        isLight 
                                            ? 'bg-amber-50 text-amber-700 border-amber-200' 
                                            : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                    }`}
                                    title="Métrica Poética Ativa: A escansão musical conta as sílabas até a última tônica do verso e aplica sinalefas (junção de vogais entre palavras)."
                                >
                                    Métrica Poética
                                </span>
                            </h3>
                            <p className={`text-[11px] flex items-center gap-1.5 flex-wrap ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                <span>{activeVersesCount} {activeVersesCount === 1 ? 'verso' : 'versos'}</span>
                                <span>•</span>
                                <span>{totalWords} {totalWords === 1 ? 'palavra' : 'palavras'}</span>
                                <span>•</span>
                                <span className={`font-semibold ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
                                    {totalPoeticSyllables} {totalPoeticSyllables === 1 ? 'sílaba poética' : 'sílabas poéticas'}
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end">
                        {/* Botão de alternar Campo de Referência para Estudo */}
                        <button
                            type="button"
                            onClick={toggleReferenceOpen}
                            className={`p-1.5 px-2.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold ${
                                referenceOpen
                                    ? isLight
                                        ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-2xs'
                                        : 'bg-amber-500/25 text-amber-300 border-amber-500/40 shadow-2xs'
                                    : isLight
                                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                                        : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border-slate-700/60'
                            }`}
                            title={referenceOpen ? 'Fechar campo de texto de referência' : 'Adicionar campo de texto ou poema de referência para estudo'}
                            aria-label={referenceOpen ? 'Fechar referência' : 'Abrir referência'}
                        >
                            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                            <span className="hidden sm:inline">{referenceOpen ? 'Referência' : '+ Referência'}</span>
                        </button>

                        {/* Botão de alternar alinhamento (Esquerda / Direita) */}
                        <button
                            type="button"
                            onClick={toggleSidePosition}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                                isLight 
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200' 
                                    : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-amber-400 border-slate-700/60'
                            }`}
                            title={sidePosition === 'right' ? 'Mover bloco para a esquerda da tela' : 'Mover bloco para a direita da tela'}
                            aria-label={sidePosition === 'right' ? 'Alinhar à esquerda' : 'Alinhar à direita'}
                        >
                            {sidePosition === 'right' ? (
                                <PanelLeft className="w-4 h-4" />
                            ) : (
                                <PanelRight className="w-4 h-4" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={onToggle}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                                isLight 
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200' 
                                    : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border-slate-700/60'
                            }`}
                            title="Fechar bloco de notas"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Toolbar de Ações Rápidas do Cabeçalho */}
                <div className={`flex items-center justify-between px-4 py-2 border-b text-xs ${
                    isLight ? 'bg-slate-50 border-slate-100' : 'bg-slate-950/60 border-slate-800/80'
                }`}>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={handleCopy}
                            disabled={!draftText.trim()}
                            className={`p-1.5 rounded-lg disabled:opacity-40 transition-all duration-200 active:scale-95 cursor-pointer flex items-center justify-center ${
                                copied
                                    ? isLight
                                        ? 'bg-emerald-100 text-emerald-800 font-bold'
                                        : 'bg-emerald-500/20 text-emerald-400 font-bold'
                                    : isLight
                                        ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                            }`}
                            title={copied ? 'Copiado!' : 'Copiar'}
                            aria-label="Copiar"
                        >
                            {copied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500 animate-in zoom-in-75 duration-150 stroke-[2.5]" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleDownload}
                            disabled={!draftText.trim()}
                            className={`p-1.5 rounded-lg disabled:opacity-40 transition-colors cursor-pointer flex items-center justify-center ${
                                isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                            }`}
                            title="Salvar .txt"
                            aria-label="Salvar .txt"
                        >
                            <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                            type="button"
                            onClick={handleShare}
                            disabled={!draftText.trim()}
                            className={`p-1.5 rounded-lg disabled:opacity-40 transition-colors cursor-pointer flex items-center justify-center ${
                                isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                            }`}
                            title="Compartilhar"
                            aria-label="Compartilhar"
                        >
                            <Share2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                            type="button"
                            onClick={toggleReferenceOpen}
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer text-xs font-bold ${
                                referenceOpen
                                    ? isLight
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs'
                                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-2xs'
                                    : isLight
                                        ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                            }`}
                            title={referenceOpen ? 'Ocultar Referência' : 'Exibir Texto de Referência'}
                            aria-label={referenceOpen ? 'Ocultar Referência' : 'Referência'}
                        >
                            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                            <span>{referenceOpen ? 'Ocultar Referência' : 'Referência'}</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={handleNewNote}
                        disabled={!draftText.trim()}
                        className={`p-1.5 rounded-lg disabled:opacity-40 transition-colors cursor-pointer flex items-center justify-center ${
                            isLight 
                                ? 'text-slate-400 hover:text-amber-600 hover:bg-amber-50' 
                                : 'text-slate-400 hover:text-amber-400 hover:bg-amber-500/10'
                        }`}
                        title="Nova nota (Limpar rascunho)"
                        aria-label="Nova nota"
                    >
                        <FilePlus className="w-3.5 h-3.5" />
                    </button>
                </div>

                {/* Sub-toolbar: Conversão de Sílabas Gramaticais, Poéticas e Grafia Normal */}
                <div className={`flex items-center justify-between px-4 py-2 border-b text-xs select-none ${
                    isLight ? 'bg-slate-100/70 border-slate-200' : 'bg-slate-950/40 border-slate-800/60'
                }`}>
                    <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 custom-scrollbar w-full">
                        <span className={`text-[10px] font-bold uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1 ${
                            isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}>
                            <Sparkles className="w-3 h-3 text-amber-400" />
                            <span>Divisão:</span>
                        </span>

                        {/* Botão 1: Separar por Sílabas (Gramaticais) */}
                        <button
                            type="button"
                            onClick={handleSepararSilabas}
                            disabled={!draftText.trim()}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                syllableMode === 'gramatical'
                                    ? isLight
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-xs'
                                        : 'bg-amber-500/25 text-amber-300 border border-amber-500/40 shadow-xs'
                                    : isLight
                                        ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                                        : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700/60'
                            }`}
                            title="Separar palavras por sílabas gramaticais (ex: a-mor bo-la ca-sa-co)"
                        >
                            <span>Separar Sílabas</span>
                        </button>

                        {/* Botão 2: Separar por Sílabas Poéticas */}
                        <button
                            type="button"
                            onClick={handleSepararPoeticas}
                            disabled={!draftText.trim()}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                syllableMode === 'poetica'
                                    ? isLight
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-xs'
                                        : 'bg-amber-500/25 text-amber-300 border border-amber-500/40 shadow-xs'
                                    : isLight
                                        ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                                        : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700/60'
                            }`}
                            title="Separar por sílabas poéticas com escansão musical e sinalefas (ex: E / la_a / pren / de / fá / cil / a_a / mar)"
                        >
                            <span>Sílabas Poéticas</span>
                        </button>

                        {/* Botão 3: Voltar à Grafia Normal */}
                        <button
                            type="button"
                            onClick={handleVoltarGrafiaNormal}
                            disabled={isGrafiaNormalDisabled}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ml-auto disabled:opacity-30 disabled:cursor-not-allowed ${
                                isGrafiaNormalDisabled
                                    ? isLight
                                        ? 'bg-slate-200 text-slate-500 border border-slate-300'
                                        : 'bg-slate-850 text-slate-500 border border-slate-800'
                                    : isLight
                                        ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300 shadow-xs active:scale-95'
                                        : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700/60 hover:border-slate-600 shadow-xs active:scale-95'
                            }`}
                            title="Voltar à grafia normal sem hífens ou separações (ex: amor bola casaco)"
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>Grafia Normal</span>
                        </button>
                    </div>
                </div>

                {/* Faixa Explicativa de Métrica Poética */}
                <div className={`flex items-center justify-between px-4 py-1.5 border-b text-xs select-none ${
                    isLight ? 'bg-amber-50/50 border-slate-200/90 text-slate-700' : 'bg-slate-950/40 border-slate-800/80 text-slate-300'
                }`}>
                    <div className="flex items-center gap-1.5 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        <span className={`font-bold ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>
                            Sílabas Poéticas:
                        </span>
                        <span className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                            indicadores laterais linha a linha
                        </span>
                    </div>
                    <div className={`text-[11px] font-bold ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>
                        Total: {totalPoeticSyllables} {totalPoeticSyllables === 1 ? 'sílaba' : 'sílabas'}
                    </div>
                </div>

                {/* Área de Edição com Métrica Lateral por Linha (Alinhamento rigoroso 1:1) */}
                <div className="flex-1 min-w-0 flex overflow-hidden p-3 gap-2">
                    {/* Indicadores de Métrica por Verso */}
                    <div 
                        ref={gutterRef}
                        onWheel={handleGutterWheel}
                        className="w-16 sm:w-20 shrink-0 flex flex-col gap-0 select-none font-mono text-[11px] overflow-y-hidden overflow-x-hidden"
                        style={{
                            paddingTop: `${TOP_PADDING + 1}px`,
                            paddingBottom: `${TOP_PADDING}px`,
                        }}
                    >
                        {lineMetrics.map((m, idx) => (
                            <div
                                key={idx}
                                style={{ height: `${ROW_HEIGHT}px` }}
                                className="flex items-center justify-center shrink-0 w-full"
                            >
                                {m ? (
                                    <div
                                        className={`h-[24px] w-full flex items-center justify-center rounded-lg transition-all cursor-help select-none ${
                                            isLight 
                                                ? 'bg-amber-50 text-amber-900 border border-amber-200/90 font-bold hover:bg-amber-100 shadow-2xs' 
                                                : 'bg-slate-800 text-amber-300 border border-slate-700/60 font-bold hover:bg-slate-750 shadow-2xs'
                                        }`}
                                        title={m ? `${m.count} sílabas poéticas (${m.name}) • Escansão musical até a última tônica do verso` : ''}
                                    >
                                        <div className="flex items-baseline justify-center gap-0.5">
                                            <span className="font-extrabold text-[12px] leading-none">{m.count}</span>
                                            <span className={`text-[9px] font-bold tracking-tight leading-none ${
                                                isLight ? 'text-amber-800/80' : 'text-amber-400/80'
                                            }`}>
                                                síl.
                                            </span>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        ))}
                    </div>

                    {/* Editor de Texto do Rascunho */}
                    <div className="flex-1 min-w-0 relative flex flex-col overflow-hidden">
                        <textarea
                            ref={textareaRef}
                            wrap="off"
                            value={draftText}
                            onChange={handleTextareaChange}
                            onScroll={handleScroll}
                            placeholder="Escreva sua letra aqui... As sílabas poéticas serão contadas automaticamente linha por linha ao lado."
                            className={`dark-field w-full min-w-0 flex-1 border rounded-xl text-sm resize-none focus:outline-none transition-colors font-sans overflow-x-auto no-scrollbar ${
                                isLight 
                                    ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:text-slate-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 selection:bg-amber-500/20 selection:text-slate-900' 
                                    : '!bg-slate-950/80 border-slate-800 !text-white placeholder-slate-500 focus:!bg-slate-950 focus:!text-white focus:!border-amber-500/60 focus:!ring-2 focus:!ring-amber-500/20 selection:bg-amber-500/30 selection:text-white'
                            }`}
                            style={{ 
                                lineHeight: `${ROW_HEIGHT}px`,
                                paddingTop: `${TOP_PADDING}px`,
                                paddingBottom: `${TOP_PADDING}px`,
                                paddingLeft: '12px',
                                paddingRight: '48px',
                                whiteSpace: 'pre',
                            }}
                        />

                        {/* Botões Discretos de Informação por Verso (Consulta de Significado) */}
                        <div
                            ref={verseActionsRef}
                            onWheel={(e) => {
                                if (textareaRef.current) {
                                    textareaRef.current.scrollTop += e.deltaY;
                                }
                            }}
                            className="absolute top-0 right-3 bottom-0 w-7 pointer-events-none overflow-y-hidden overflow-x-hidden flex flex-col gap-0 select-none z-10"
                            style={{
                                paddingTop: `${TOP_PADDING}px`,
                                paddingBottom: `${TOP_PADDING}px`,
                            }}
                        >
                            {lines.map((line, idx) => {
                                const hasText = Boolean(line && line.trim());
                                return (
                                    <div
                                        key={idx}
                                        style={{ height: `${ROW_HEIGHT}px` }}
                                        className="flex items-center justify-center shrink-0 w-full"
                                    >
                                        {hasText ? (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleOpenVerseMeaning(line, idx);
                                                }}
                                                className="pointer-events-auto w-5 h-5 rounded-full bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-black flex items-center justify-center shadow-md shadow-amber-500/30 hover:scale-110 transition-all cursor-pointer group"
                                                title={`Consultar significado de: "${line.trim()}"`}
                                                aria-label={`Consultar significado de: ${line.trim()}`}
                                            >
                                                <span className="font-sans font-black text-[11px] leading-none select-none text-slate-950">
                                                    i
                                                </span>
                                            </button>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* ── RODAPÉ DINÂMICO CONFORME ESTADO DE AUTENTICAÇÃO ── */}
                <div className={`p-4 border-t flex flex-col gap-3 ${
                    isLight ? 'border-slate-100 bg-white' : 'border-slate-800 bg-slate-900'
                }`}>
                    {isAuthenticated ? (
                        <>
                            {/* Notificação LabHits com Logo */}
                            <div className={`px-3 py-2 rounded-xl border flex items-center gap-2.5 ${
                                isLight 
                                ? 'bg-amber-50/70 border-amber-200/80 text-slate-800' 
                                : 'bg-slate-950/80 border-amber-500/25 text-slate-200'
                            }`}>
                                <img 
                                    src="/images/icon-logo-labhits.svg" 
                                    alt="LabHits" 
                                    className="w-5 h-5 shrink-0 object-contain" 
                                />
                                <div className="flex-1 min-w-0">
                                    <p className={`text-[11px] leading-tight font-medium ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                                        Suas alterações são salvas automaticamente no <span className="font-bold text-amber-500">LabHits</span>
                                    </p>
                                    {savedNoteTitle ? (
                                        <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                            Arquivo: <span className="text-amber-400 font-semibold">"{savedNoteTitle}"</span>
                                        </p>
                                    ) : null}
                                </div>
                            </div>

                            {/* Botões Salvar e Salvar Como */}
                            <div className="flex items-center gap-2 w-full">
                                <button
                                    type="button"
                                    onClick={handleSaveClick}
                                    disabled={!draftText.trim() || isManualSaving}
                                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 active:scale-98 transition-all cursor-pointer disabled:opacity-40"
                                    title={savedNoteId ? 'Salvar alterações no LabHits' : 'Salvar no LabHits'}
                                >
                                    {isManualSaving ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-950" />
                                    ) : (
                                        <Save className="w-3.5 h-3.5 text-slate-950" />
                                    )}
                                    <span>Salvar</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleSaveAsClick}
                                    disabled={!draftText.trim()}
                                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs border transition-all cursor-pointer disabled:opacity-40 ${
                                        isLight
                                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                                            : 'bg-slate-800 hover:bg-slate-750 text-white border-slate-700'
                                    }`}
                                    title="Salvar como um novo arquivo no LabHits"
                                >
                                    <FolderPlus className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Salvar Como</span>
                                </button>
                            </div>

                            {/* Indicador de Salvamento Automático com bolinha verde pulsante */}
                            <div className="flex items-center justify-center gap-2 pt-0.5">
                                {saveStatus === 'error' ? (
                                    <>
                                        <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                                        <span className="text-[9px] font-black uppercase tracking-widest text-rose-500">
                                            Erro ao salvar automaticamente
                                        </span>
                                    </>
                                ) : saveStatus === 'saving' ? (
                                    <>
                                        <Loader2 className="w-2.5 h-2.5 animate-spin text-amber-400 shrink-0" />
                                        <span className="text-[9px] font-black uppercase tracking-widest text-amber-400">
                                            Salvando alterações...
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <span className="relative flex h-2.5 w-2.5 items-center justify-center shrink-0">
                                            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                                        </span>
                                        <span className={`text-[9px] font-black uppercase tracking-widest ${
                                            isLight ? 'text-slate-600' : 'text-slate-400'
                                        }`}>
                                            {lastSavedTime
                                                ? `Salvo automaticamente às ${lastSavedTime}`
                                                : 'Salvamento Automático Ativo'}
                                        </span>
                                    </>
                                )}
                            </div>
                        </>
                    ) : (
                        /* Usuário Não Logado: Simplesmente e somente Baixar ou Compartilhar */
                        <div className="flex items-center gap-2.5 w-full">
                            <button
                                type="button"
                                onClick={handleDownload}
                                disabled={!draftText.trim()}
                                className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-bold text-xs border transition-all cursor-pointer disabled:opacity-40 ${
                                    isLight
                                        ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                                        : 'bg-slate-800 hover:bg-slate-750 text-white border-slate-700'
                                }`}
                                title="Baixar rascunho em arquivo .txt"
                            >
                                <Download className="w-4 h-4 text-amber-400" />
                                <span>Baixar .txt</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleShare}
                                disabled={!draftText.trim()}
                                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 active:scale-98 transition-all cursor-pointer disabled:opacity-40"
                                title="Compartilhar rascunho"
                            >
                                <Share2 className="w-4 h-4 text-slate-950" />
                                <span>Compartilhar</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* ── PAINEL DOCK DO CAMPO DE REFERÊNCIA PARA ESTUDO (z-[225]) ── */}
            <div
                className={`fixed top-0 bottom-0 z-[225] w-full sm:w-[440px] shadow-2xl flex flex-col transition-all duration-300 ease-in-out ${
                    sidePosition === 'left'
                        ? 'left-0 sm:left-[480px] border-r ' + (isLight ? 'border-slate-200 shadow-[12px_0_35px_rgba(0,0,0,0.08)]' : 'border-slate-800 shadow-[15px_0_45px_rgba(0,0,0,0.7)]')
                        : 'right-0 border-l ' + (isLight ? 'border-slate-200 shadow-[-12px_0_35px_rgba(0,0,0,0.08)]' : 'border-slate-800 shadow-[-15px_0_45px_rgba(0,0,0,0.7)]')
                } ${
                    isLight 
                        ? 'bg-white text-slate-800' 
                        : 'bg-slate-900 text-white'
                } ${
                    isOpen && referenceOpen
                        ? 'translate-x-0 opacity-100 pointer-events-auto' 
                        : sidePosition === 'left' 
                            ? '-translate-x-full opacity-0 pointer-events-none' 
                            : 'translate-x-full opacity-0 pointer-events-none'
                } ${
                    referenceOpen && mobileActiveTab === 'draft' ? 'hidden sm:flex' : 'flex'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Switcher no mobile quando ambos estão ativos */}
                <div className="flex sm:hidden items-center border-b border-slate-800/80 bg-slate-950 p-1 shrink-0">
                    <button
                        type="button"
                        onClick={() => setMobileActiveTab('draft')}
                        className="flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 text-slate-400 hover:text-white"
                    >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>Bloco do Compositor</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setMobileActiveTab('reference')}
                        className="flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 bg-amber-500 text-slate-950"
                    >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Texto de Referência</span>
                    </button>
                </div>

                {/* Header do Campo de Referência */}
                <div className={`flex items-end justify-between px-5 py-3.5 border-b shrink-0 ${
                    isLight ? 'border-slate-100 bg-white' : 'border-slate-800 bg-slate-900'
                }`}>
                    <div className="flex items-start gap-2.5 min-w-0">
                        <div className={`p-2 rounded-xl border shrink-0 mt-0.5 ${
                            isLight 
                                ? 'bg-amber-50 text-amber-600 border-amber-200' 
                                : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        }`}>
                            <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <h3 className={`font-extrabold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 ${
                                isLight ? 'text-slate-900' : 'text-white'
                            }`}>
                                <span className="whitespace-nowrap">Texto de Referência</span>
                                <span 
                                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border cursor-help whitespace-nowrap shrink-0 ${
                                        isLight 
                                            ? 'bg-amber-50 text-amber-700 border-amber-200' 
                                            : 'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                    }`}
                                    title="Painel de Estudo: Cole poemas, estrofes clássicas ou letras de referência para analisar métrica poética paralelamente ao seu rascunho."
                                >
                                    Estudo & Métrica
                                </span>
                            </h3>
                            <p className={`text-[11px] flex items-center gap-1.5 flex-wrap ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                <span>{refActiveVersesCount} {refActiveVersesCount === 1 ? 'verso' : 'versos'}</span>
                                <span>•</span>
                                <span>{refTotalWords} {refTotalWords === 1 ? 'palavra' : 'palavras'}</span>
                                <span>•</span>
                                <span className={`font-semibold ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
                                    {refTotalPoeticSyllables} {refTotalPoeticSyllables === 1 ? 'sílaba poética' : 'sílabas poéticas'}
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end">
                        <button
                            type="button"
                            onClick={toggleReferenceOpen}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                                isLight 
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200' 
                                    : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border-slate-700/60'
                            }`}
                            title="Fechar campo de referência"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Toolbar de Ações Rápidas do Campo de Referência */}
                <div className={`flex items-center justify-between px-4 py-2 border-b text-xs shrink-0 ${
                    isLight ? 'bg-slate-50 border-slate-100' : 'bg-slate-950/60 border-slate-800/80'
                }`}>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={handleRefCopy}
                            disabled={!referenceText.trim()}
                            className={`p-1.5 rounded-lg disabled:opacity-40 transition-all duration-200 active:scale-95 cursor-pointer flex items-center justify-center ${
                                refCopied
                                    ? isLight
                                        ? 'bg-emerald-100 text-emerald-800 font-bold'
                                        : 'bg-emerald-500/20 text-emerald-400 font-bold'
                                    : isLight
                                        ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                            }`}
                            title={refCopied ? 'Copiado!' : 'Copiar texto de referência'}
                            aria-label="Copiar"
                        >
                            {refCopied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5]" />
                            ) : (
                                <Copy className="w-3.5 h-3.5" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleInsertRefIntoDraft}
                            disabled={!referenceText.trim()}
                            className={`p-1.5 rounded-lg disabled:opacity-40 transition-colors cursor-pointer flex items-center justify-center ${
                                isLight 
                                    ? 'text-amber-700 hover:text-amber-900 hover:bg-amber-100/70' 
                                    : 'text-amber-400 hover:text-amber-300 hover:bg-amber-500/10'
                            }`}
                            title="Puxar para Rascunho (Inserir no Bloco do Compositor)"
                            aria-label="Puxar para Rascunho"
                        >
                            <Plus className="w-3.5 h-3.5" />
                        </button>

                        <button
                            type="button"
                            onClick={handleRefClear}
                            disabled={!referenceText.trim()}
                            className={`p-1.5 rounded-lg disabled:opacity-40 transition-colors cursor-pointer flex items-center justify-center ${
                                isLight ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50' : 'text-slate-400 hover:text-rose-400 hover:bg-rose-500/10'
                            }`}
                            title="Limpar texto de referência"
                            aria-label="Limpar"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    {!referenceText.trim() && (
                        <button
                            type="button"
                            onClick={handleLoadExample}
                            className="text-[11px] font-bold text-amber-400 hover:text-amber-300 underline cursor-pointer"
                            title="Carregar estrofe de exemplo de Vinicius de Moraes"
                        >
                            Exemplo Poético
                        </button>
                    )}
                </div>

                {/* Sub-toolbar: Divisão de Sílabas no Texto de Referência */}
                <div className={`flex items-center justify-between px-4 py-2 border-b text-xs select-none shrink-0 ${
                    isLight ? 'bg-slate-100/70 border-slate-200' : 'bg-slate-950/40 border-slate-800/60'
                }`}>
                    <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 custom-scrollbar w-full">
                        <span className={`text-[10px] font-bold uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1 ${
                            isLight ? 'text-slate-500' : 'text-slate-400'
                        }`}>
                            <Sparkles className="w-3 h-3 text-amber-400" />
                            <span>Divisão:</span>
                        </span>

                        <button
                            type="button"
                            onClick={handleRefSepararSilabas}
                            disabled={!referenceText.trim()}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                refSyllableMode === 'gramatical'
                                    ? isLight
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                        : 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                                    : isLight
                                        ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                                        : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700/60'
                            }`}
                            title="Separar por sílabas gramaticais"
                        >
                            <span>Sílabas</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleRefSepararPoeticas}
                            disabled={!referenceText.trim()}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                refSyllableMode === 'poetica'
                                    ? isLight
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                        : 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                                    : isLight
                                        ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                                        : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700/60'
                            }`}
                            title="Separar por sílabas poéticas (escansão musical)"
                        >
                            <span>Poéticas</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleRefVoltarGrafiaNormal}
                            disabled={isRefGrafiaNormalDisabled}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 flex items-center gap-1 cursor-pointer ml-auto disabled:opacity-30 disabled:cursor-not-allowed ${
                                isRefGrafiaNormalDisabled
                                    ? isLight
                                        ? 'bg-slate-200 text-slate-500 border border-slate-300'
                                        : 'bg-slate-850 text-slate-500 border border-slate-800'
                                    : isLight
                                        ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                                        : 'bg-slate-800/80 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700/60'
                            }`}
                            title="Voltar à grafia normal"
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>Normal</span>
                        </button>
                    </div>
                </div>

                {/* Faixa Explicativa de Métrica Poética no Campo de Referência */}
                <div className={`flex items-center justify-between px-4 py-1.5 border-b text-xs select-none shrink-0 ${
                    isLight ? 'bg-amber-50/50 border-slate-200/90 text-slate-700' : 'bg-slate-950/40 border-slate-800/80 text-slate-300'
                }`}>
                    <div className="flex items-center gap-1.5 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                        <span className={`font-bold ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>
                            Métrica do Poema / Referência:
                        </span>
                    </div>
                    <div className={`text-[11px] font-bold ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>
                        Total: {refTotalPoeticSyllables} {refTotalPoeticSyllables === 1 ? 'sílaba' : 'sílabas'}
                    </div>
                </div>

                {/* Área de Edição com Métrica Lateral por Linha */}
                <div className="flex-1 min-w-0 flex overflow-hidden p-3 gap-2">
                    {/* Indicadores de Métrica por Verso do Campo de Referência */}
                    <div 
                        ref={refGutterRef}
                        onWheel={handleRefGutterWheel}
                        className="w-16 sm:w-20 shrink-0 flex flex-col gap-0 select-none font-mono text-[11px] overflow-y-hidden overflow-x-hidden"
                        style={{
                            paddingTop: `${TOP_PADDING + 1}px`,
                            paddingBottom: `${TOP_PADDING}px`,
                        }}
                    >
                        {refLineMetrics.map((m, idx) => (
                            <div
                                key={idx}
                                style={{ height: `${ROW_HEIGHT}px` }}
                                className="flex items-center justify-center shrink-0 w-full"
                            >
                                {m ? (
                                    <div
                                        className={`h-[24px] w-full flex items-center justify-center rounded-lg transition-all cursor-help select-none ${
                                            isLight 
                                                ? 'bg-amber-50 text-amber-900 border border-amber-200/90 font-bold hover:bg-amber-100 shadow-2xs' 
                                                : 'bg-slate-800 text-amber-300 border border-slate-700/60 font-bold hover:bg-slate-750 shadow-2xs'
                                        }`}
                                        title={m ? `${m.count} sílabas poéticas (${m.name})` : ''}
                                    >
                                        <div className="flex items-baseline justify-center gap-0.5">
                                            <span className="font-extrabold text-[12px] leading-none">{m.count}</span>
                                            <span className={`text-[9px] font-bold tracking-tight leading-none ${
                                                isLight ? 'text-amber-800/80' : 'text-amber-400/80'
                                            }`}>
                                                síl.
                                            </span>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        ))}
                    </div>

                    {/* Editor de Texto do Campo de Referência */}
                    <div className="flex-1 min-w-0 relative flex flex-col overflow-hidden">
                        <textarea
                            ref={refTextareaRef}
                            wrap="off"
                            value={referenceText}
                            onChange={handleReferenceTextChange}
                            onScroll={handleRefScroll}
                            placeholder="Cole aqui o poema ou texto de referência para estudo e comparação de métrica..."
                            className={`dark-field w-full min-w-0 flex-1 border rounded-xl text-sm resize-none focus:outline-none transition-colors font-sans overflow-x-auto no-scrollbar ${
                                isLight 
                                    ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:text-slate-900 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 selection:bg-amber-500/20 selection:text-slate-900' 
                                    : '!bg-slate-950/80 border-slate-800 !text-white placeholder-slate-500 focus:!bg-slate-950 focus:!text-white focus:!border-amber-500/60 focus:!ring-2 focus:!ring-amber-500/20 selection:bg-amber-500/30 selection:text-white'
                            }`}
                            style={{ 
                                lineHeight: `${ROW_HEIGHT}px`,
                                paddingTop: `${TOP_PADDING}px`,
                                paddingBottom: `${TOP_PADDING}px`,
                                paddingLeft: '12px',
                                paddingRight: '48px',
                                whiteSpace: 'pre',
                            }}
                        />

                        {/* Botões Discretos de Informação por Verso no Texto de Referência */}
                        <div
                            ref={refVerseActionsRef}
                            onWheel={(e) => {
                                if (refTextareaRef.current) {
                                    refTextareaRef.current.scrollTop += e.deltaY;
                                }
                            }}
                            className="absolute top-0 right-3 bottom-0 w-7 pointer-events-none overflow-y-hidden overflow-x-hidden flex flex-col gap-0 select-none z-10"
                            style={{
                                paddingTop: `${TOP_PADDING}px`,
                                paddingBottom: `${TOP_PADDING}px`,
                            }}
                        >
                            {refLines.map((line, idx) => {
                                const hasText = Boolean(line && line.trim());
                                return (
                                    <div
                                        key={idx}
                                        style={{ height: `${ROW_HEIGHT}px` }}
                                        className="flex items-center justify-center shrink-0 w-full"
                                    >
                                        {hasText ? (
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleOpenVerseMeaning(line);
                                                }}
                                                className="pointer-events-auto w-5 h-5 rounded-full bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-black flex items-center justify-center shadow-md shadow-amber-500/30 hover:scale-110 transition-all cursor-pointer group"
                                                title={`Consultar significado de: "${line.trim()}"`}
                                                aria-label={`Consultar significado de: ${line.trim()}`}
                                            >
                                                <span className="font-sans font-black text-[11px] leading-none select-none text-slate-950">
                                                    i
                                                </span>
                                            </button>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Rodapé Informativo do Campo de Referência */}
                <div className={`p-3 border-t flex items-center justify-between text-xs shrink-0 ${
                    isLight ? 'border-slate-100 bg-slate-50 text-slate-500' : 'border-slate-800 bg-slate-950 text-slate-400'
                }`}>
                    <div className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="text-[11px]">Texto de estudo salvo no navegador</span>
                    </div>
                    <button
                        type="button"
                        onClick={handleInsertRefIntoDraft}
                        disabled={!referenceText.trim()}
                        className="text-[11px] font-bold text-amber-400 hover:text-amber-300 transition-colors disabled:opacity-40 cursor-pointer"
                    >
                        + Inserir no meu rascunho
                    </button>
                </div>
            </div>

            {/* ── MODAL: SALVAR DIRETAMENTE NO LABHITS (USUÁRIO LOGADO) ── */}
            {showLabHitsModal && (
                <div 
                    className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setShowLabHitsModal(false)}
                >
                    <div 
                        className={`relative w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4 border ${
                            isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-slate-900 border-slate-700 text-white'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header do Modal */}
                        <div className="flex items-center justify-between border-b pb-3 border-slate-800/80">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
                                    <FolderPlus className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className={`font-black text-base flex items-center gap-1.5 ${
                                        isLight ? 'text-slate-900' : 'text-white'
                                    }`}>
                                        {isSaveAsModal ? 'Salvar Como no LabHits' : 'Salvar no LabHits'}
                                    </h3>
                                    <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                        {isSaveAsModal
                                            ? 'Salva uma nova anotação independente no seu caderno do LabHits'
                                            : 'Sua letra será arquivada no seu caderno de composições'}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowLabHitsModal(false)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                    isLight ? 'text-slate-400 hover:text-slate-700' : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Campo: Título da Letra */}
                        <div className="space-y-1.5">
                            <label className={`text-xs font-bold block ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                                Título da Anotação / Composição:
                            </label>
                            <input
                                type="text"
                                value={noteTitle}
                                onChange={(e) => setNoteTitle(e.target.value)}
                                placeholder="Ex: Minha Nova Composição, Refrão 2026..."
                                className={`dark-field w-full px-3 py-2 rounded-xl text-sm border focus:outline-none transition-colors ${
                                    isLight 
                                        ? 'bg-slate-50 border-slate-200 text-slate-900 focus:border-amber-500 focus:bg-white' 
                                        : '!bg-slate-950/70 border-slate-700 !text-white focus:!bg-slate-950 focus:!text-white focus:border-amber-500'
                                }`}
                            />
                        </div>

                        {/* Campo: Pasta de Destino com Criação Inline */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className={`text-xs font-bold block ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                                    Pasta de Destino:
                                </label>
                                {!isCreatingFolder && (
                                    <button
                                        type="button"
                                        onClick={() => setIsCreatingFolder(true)}
                                        className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                                        title={selectedFolder ? `Criar subpasta dentro de "${selectedFolder.name}"` : 'Criar nova pasta no LabHits'}
                                    >
                                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                                        <span>Criar Nova Pasta</span>
                                    </button>
                                )}
                            </div>

                            {!isCreatingFolder ? (
                                <>
                                    <select
                                        value={selectedFolderId}
                                        onChange={(e) => setSelectedFolderId(e.target.value)}
                                        className={`dark-field w-full px-3 py-2 rounded-xl text-sm border focus:outline-none transition-colors cursor-pointer ${
                                            isLight 
                                                ? 'bg-slate-50 border-slate-200 text-slate-900 focus:border-amber-500' 
                                                : '!bg-slate-950/70 border-slate-700 !text-white focus:!bg-slate-950 focus:!text-white focus:border-amber-500'
                                        }`}
                                    >
                                        <option value="" className="bg-slate-900 text-white font-medium">📁 Raiz do LabHits (Sem pasta específica)</option>
                                        {hierarchicalFolders && hierarchicalFolders.map((f) => {
                                            const indent = f.depth > 0 ? '\u00A0'.repeat(f.depth * 3) + '|-- ' : '';
                                            return (
                                                <option key={f.id} value={f.id} className="bg-slate-900 text-white">
                                                    {indent}📁 {f.name}
                                                </option>
                                            );
                                        })}
                                    </select>
                                    {selectedFolder && selectedFolder.parent_id && (
                                        <p className="text-[10px] text-amber-400/80 font-mono flex items-center gap-1 pl-1">
                                            <span>↳ Subpasta em:</span>
                                            <span className="font-semibold text-white">
                                                {folders.find(f => f.id === selectedFolder.parent_id)?.name || 'Pasta Superior'}
                                            </span>
                                        </p>
                                    )}
                                </>
                            ) : (
                                <div className={`p-3 rounded-xl border space-y-2.5 ${
                                    isLight ? 'bg-amber-50/60 border-amber-200' : 'bg-slate-950/90 border-amber-500/40'
                                }`}>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1.5 truncate">
                                            <FolderPlus className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />
                                            {selectedFolder ? (
                                                <span className="truncate">
                                                    Nova subpasta dentro de: <strong className="text-white underline decoration-amber-500/40 font-semibold">{selectedFolder.name}</strong>
                                                </span>
                                            ) : (
                                                <span>
                                                    Nova pasta na: <strong className="text-white font-semibold">Raiz do LabHits</strong>
                                                </span>
                                            )}
                                        </span>
                                        {selectedFolder && (
                                            <button
                                                type="button"
                                                onClick={() => setSelectedFolderId('')}
                                                className="text-[10px] text-amber-300/80 hover:text-amber-200 underline cursor-pointer flex-shrink-0"
                                                title="Criar na raiz em vez de subpasta"
                                            >
                                                (Mudar para Raiz)
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={newFolderName}
                                            onChange={(e) => setNewFolderName(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleCreateFolder();
                                                }
                                            }}
                                            placeholder={selectedFolder ? `Ex: Subpasta de ${selectedFolder.name}...` : 'Ex: Álbum 2026, Sertanejo, Ideias...'}
                                            className={`dark-field flex-1 px-3 py-1.5 rounded-lg text-xs border focus:outline-none ${
                                                isLight 
                                                    ? 'bg-white border-slate-300 text-slate-900 focus:border-amber-500' 
                                                    : '!bg-slate-900 border-slate-700 !text-white focus:!bg-slate-900 focus:!text-white focus:border-amber-500'
                                            }`}
                                            autoFocus
                                        />
                                        <button
                                            type="button"
                                            onClick={handleCreateFolder}
                                            disabled={!newFolderName.trim() || isCreatingFolderLoading}
                                            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1"
                                        >
                                            {isCreatingFolderLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Criar'}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsCreatingFolder(false);
                                                setNewFolderName('');
                                            }}
                                            className="px-2 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
                                        >
                                            Voltar
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Prévia do Rascunho */}
                        <div className={`p-3 rounded-xl border text-xs space-y-1 ${
                            isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-950/40 border-slate-800 text-slate-400'
                        }`}>
                            <div className="flex items-center justify-between font-mono text-[10px] uppercase text-slate-400">
                                <span>Conteúdo a ser salvo:</span>
                                <span>{lines.filter(l => l.trim()).length} versos • {totalWords} palavras</span>
                            </div>
                            <p className="line-clamp-2 italic text-slate-300 font-sans">
                                "{draftText.trim().slice(0, 140)}..."
                            </p>
                        </div>

                        {/* Ações do Modal */}
                        <div className="pt-2 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setShowLabHitsModal(false)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 text-white'
                                }`}
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveToLabHits}
                                disabled={isSaving || !draftText.trim()}
                                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 active:scale-98 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                                {isSaving ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>Salvando no LabHits...</span>
                                    </>
                                ) : (
                                    <>
                                        <FolderPlus className="w-3.5 h-3.5" />
                                        <span>{isSaveAsModal ? 'Salvar Como' : 'Salvar no LabHits'}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Consulta de Significado do Verso */}
            <VerseMeaningModal
                isOpen={verseMeaningModal.isOpen}
                verso={verseMeaningModal.verso}
                onClose={() => setVerseMeaningModal({ isOpen: false, verso: '', targetLineIdx: null })}
                onInsertSuggestion={handleInsertVerseSuggestion}
                onToast={onToast}
                isLight={isLight}
            />
        </>
    );

    return createPortal(notepadContent, document.body);
}

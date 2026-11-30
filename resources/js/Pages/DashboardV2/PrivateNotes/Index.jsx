import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Swal from 'sweetalert2';

function UserAvatar({ user, size = 'w-6 h-6', textSize = 'text-[9px]', className = '' }) {
    const [imgError, setImgError] = useState(false);
    const photoUrl = user?.profile_photo_url || (user?.profile_photo ? `/storage/${user.profile_photo}` : null);
    const displayName = user?.nome_artistico || user?.name || user?.email || 'U';
    const initial = displayName.charAt(0).toUpperCase();

    if (photoUrl && !imgError) {
        return (
            <img
                src={photoUrl}
                alt={displayName}
                onError={() => setImgError(true)}
                className={`${size} rounded-full object-cover ring-2 ring-white shadow-xs shrink-0 ${className}`}
                title={displayName}
            />
        );
    }

    return (
        <div 
            className={`${size} rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white font-black ${textSize} flex items-center justify-center ring-2 ring-white shadow-xs uppercase shrink-0 select-none ${className}`}
            title={displayName}
        >
            {initial}
        </div>
    );
}

function ChatVoicePlayer({ src, duration: initialDuration = null, isMe = false }) {
    const audioRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(initialDuration || 0);
    const [playbackRate, setPlaybackRate] = useState(1);

    useEffect(() => {
        if (initialDuration && (!duration || duration === 0)) {
            setDuration(initialDuration);
        }
    }, [initialDuration]);

    const formatSeconds = (sec) => {
        if (!sec || isNaN(sec)) return '0:00';
        const mins = Math.floor(sec / 60);
        const secs = Math.floor(sec % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            audioRef.current.play().then(() => {
                setIsPlaying(true);
            }).catch(e => {
                console.error("Erro ao reproduzir áudio:", e);
                setIsPlaying(false);
            });
        }
    };

    const handleTimeUpdate = () => {
        if (!audioRef.current) return;
        setCurrentTime(audioRef.current.currentTime);
    };

    const handleLoadedMetadata = () => {
        if (!audioRef.current) return;
        if (audioRef.current.duration && !isNaN(audioRef.current.duration) && isFinite(audioRef.current.duration)) {
            setDuration(Math.round(audioRef.current.duration));
        }
    };

    const handleSeek = (e) => {
        const newTime = parseFloat(e.target.value);
        if (audioRef.current) {
            audioRef.current.currentTime = newTime;
            setCurrentTime(newTime);
        }
    };

    const handleEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
    };

    const cyclePlaybackRate = () => {
        const nextRates = { 1: 1.5, 1.5: 2, 2: 1 };
        const next = nextRates[playbackRate] || 1;
        setPlaybackRate(next);
        if (audioRef.current) {
            audioRef.current.playbackRate = next;
        }
    };

    const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

    return (
        <div className="flex flex-col gap-1.5 w-full min-w-[210px] sm:min-w-[250px] max-w-[300px]">
            <audio
                ref={audioRef}
                src={src}
                preload="metadata"
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={handleEnded}
            />

            <div className="flex items-center gap-2.5">
                {/* Botão Play / Pause */}
                <button
                    type="button"
                    onClick={togglePlay}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 shadow-sm transition-all active:scale-95 cursor-pointer ${
                        isMe
                            ? 'bg-white text-indigo-600 hover:bg-indigo-50'
                            : 'bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                    title={isPlaying ? 'Pausar áudio' : 'Reproduzir áudio'}
                >
                    <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play pl-0.5'} text-xs sm:text-sm`}></i>
                </button>

                {/* Barra e info */}
                <div className="flex-1 flex flex-col justify-center gap-1 min-w-0">
                    <div className="relative flex items-center h-4 cursor-pointer">
                        <input
                            type="range"
                            min="0"
                            max={duration || 100}
                            step="0.1"
                            value={currentTime}
                            onChange={handleSeek}
                            className="absolute inset-0 w-full h-full opacity-0 z-10 cursor-pointer"
                        />
                        <div className="w-full h-1.5 rounded-full bg-white/30 overflow-hidden">
                            <div
                                className="h-full bg-white rounded-full transition-all duration-75"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-bold text-white/90 leading-none">
                        <span>{formatSeconds(currentTime)} / {formatSeconds(duration)}</span>
                        <button
                            type="button"
                            onClick={cyclePlaybackRate}
                            className="px-1.5 py-0.5 rounded-md bg-white/20 hover:bg-white/35 text-[9px] font-black tracking-wide text-white transition-all active:scale-90 cursor-pointer"
                            title="Velocidade"
                        >
                            {playbackRate}x
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function Index({ auth, folders, rootNotes, trashedNotes, trashedFolders, activeRole, isAdmin = false, availableProjects = [] }) {
    const { user } = auth;
    const userIsAdmin = Boolean(
        isAdmin || 
        ['admin', 'super-admin'].includes(activeRole) || 
        (auth?.user?.roles && auth.user.roles.some(r => ['admin', 'super-admin'].includes(r.name || r.slug)))
    );
    const [currentFolderId, setCurrentFolderId] = useState(null);
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
    const [isChecklistMode, setIsChecklistMode] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
    const [editingNote, setEditingNote] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('labhits_view_mode') || 'grid';
        }
        return 'grid';
    });

    const handleSetViewMode = (mode) => {
        setViewMode(mode);
        if (typeof window !== 'undefined') {
            localStorage.setItem('labhits_view_mode', mode);
        }
    };

    const [isTrashView, setIsTrashView] = useState(false);
    const [selectedNotes, setSelectedNotes] = useState([]);
    const [selectedFolders, setSelectedFolders] = useState([]);
    const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
    const [dragOverFolderId, setDragOverFolderId] = useState(null);

    // Estados de Compartilhamento
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [sharingNote, setSharingNote] = useState(null);
    const [userSearchQuery, setUserSearchQuery] = useState('');
    const [userSearchResults, setUserSearchResults] = useState([]);
    const [isSearchingUsers, setIsSearchingUsers] = useState(false);
    const [selectedUserToShare, setSelectedUserToShare] = useState(null);
    const [shareNoEdit, setShareNoEdit] = useState(false);
    const [isSubmittingShare, setIsSubmittingShare] = useState(false);
    const searchTimeoutRef = useRef(null);

    // Estados do Chat & Comentários da Nota Compartilhada
    const [isCommentsOpen, setIsCommentsOpen] = useState(false);
    const [noteComments, setNoteComments] = useState([]);
    const [commentInput, setCommentInput] = useState('');
    const [isSendingComment, setIsSendingComment] = useState(false);
    const [isDeletingCommentId, setIsDeletingCommentId] = useState(null);
    const chatScrollRef = useRef(null);

    // Rastreamento de chats de notas lidas nesta sessão (para atualização reativa imediata das badges)
    const [readNoteIds, setReadNoteIds] = useState(() => new Set());

    // Helper para obter comentários não lidos de uma nota específica
    const getNoteUnreadCount = useCallback((note) => {
        if (!note || !note.id) return 0;
        if (readNoteIds.has(note.id)) return 0;
        return Number(note.unread_comments_count) || 0;
    }, [readNoteIds]);

    // Cálculo recursivo memoizado de mensagens não lidas de chat para cada pasta
    const folderUnreadMap = useMemo(() => {
        if (!folders || !Array.isArray(folders)) return {};
        const map = {};

        const calculateFolderUnread = (folderId, visited = new Set()) => {
            if (!folderId || visited.has(folderId)) return 0;
            visited.add(folderId);

            const folder = folders.find(f => f.id == folderId);
            if (!folder) return 0;

            // 1. Mensagens não lidas das notas diretas desta pasta
            const direct = (folder.notes || []).reduce((acc, n) => {
                return acc + getNoteUnreadCount(n);
            }, 0);

            // 2. Mensagens não lidas das subpastas diretas recursivamente
            const children = folders.filter(f => f.parent_id == folderId);
            const subTotal = children.reduce((acc, sub) => acc + calculateFolderUnread(sub.id, visited), 0);

            const total = direct + subTotal;
            map[folderId] = total;
            return total;
        };

        folders.forEach(f => {
            if (map[f.id] === undefined) {
                calculateFolderUnread(f.id);
            }
        });

        return map;
    }, [folders, getNoteUnreadCount]);

    // Marcar chat de uma nota como lido
    const markNoteChatAsRead = useCallback(async (noteId) => {
        if (!noteId) return;
        setReadNoteIds(prev => {
            if (prev.has(noteId)) return prev;
            const next = new Set(prev);
            next.add(noteId);
            return next;
        });
        try {
            await axios.post(route('dashboard.private-notes.comments.mark-read', { privateNote: noteId }));
        } catch (e) {
            // silencioso
        }
    }, []);

    // Total de comentários não lidos em todo o LabHits (para atualizar badge na sidebar em tempo real)
    const totalLabHitsUnread = useMemo(() => {
        let total = 0;
        if (rootNotes && Array.isArray(rootNotes)) {
            total += rootNotes.reduce((acc, n) => acc + getNoteUnreadCount(n), 0);
        }
        if (folders && Array.isArray(folders)) {
            folders.forEach(f => {
                if (f.notes && Array.isArray(f.notes)) {
                    total += f.notes.reduce((acc, n) => acc + getNoteUnreadCount(n), 0);
                }
            });
        }
        return total;
    }, [rootNotes, folders, getNoteUnreadCount]);

    useEffect(() => {
        window.dispatchEvent(new CustomEvent('labhitsUnreadCountUpdated', { detail: totalLabHitsUnread }));
    }, [totalLabHitsUnread]);

    // Gravação e Envio de Áudio / Imagem no Chat
    const [isChatRecording, setIsChatRecording] = useState(false);
    const [chatRecordingTime, setChatRecordingTime] = useState(0);
    const [chatAudioFile, setChatAudioFile] = useState(null);
    const [chatAudioUrl, setChatAudioUrl] = useState(null);
    const [chatAudioDuration, setChatAudioDuration] = useState(0);
    const [chatImageFile, setChatImageFile] = useState(null);
    const [chatImageUrl, setChatImageUrl] = useState(null);
    const chatMediaRecorderRef = useRef(null);
    const chatStreamRef = useRef(null);
    const chatAudioChunksRef = useRef([]);
    const chatTimerRef = useRef(null);
    const chatRecordingTimeRef = useRef(0);
    const chatFileInputRef = useRef(null);
    const shouldSendImmediatelyRef = useRef(false);

    // Estados para Gravação
    const [isRecording, setIsRecording] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [recordingMode, setRecordingMode] = useState(null); // 'audio' ou 'video'
    const [recordingTime, setRecordingTime] = useState(0);
    const [audioHistory, setAudioHistory] = useState(Array(50).fill(5));
    
    // Playback / Preview
    const [previewUrl, setPreviewUrl] = useState(null);
    const [previewType, setPreviewType] = useState('audio'); // 'audio' ou 'video'
    const [previewFileName, setPreviewFileName] = useState('');
    const [isPreviewing, setIsPreviewing] = useState(false);
    const previewAudioRef = useRef(null);
    const videoPreviewRef = useRef(null);

    const mediaRecorderRef = useRef(null);
    const streamRef = useRef(null);
    const chunksRef = useRef([]);
    const timerRef = useRef(null);
    const shouldSaveRef = useRef(true);
    
    // Web Audio API refs
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const animationFrameRef = useRef(null);

    // Form for Notes
    const { data, setData, post, put, processing, reset, errors } = useForm({
        id: null,
        title: '',
        content: '',
        folder_id: null,
        project_id: null,
        color: 'white',
        is_pinned: false,
        is_important: false,
        attachments: [],
        pasted_images: []
    });

    const isReadOnly = Boolean(editingNote && editingNote.can_edit === false);
    const isOwner = Boolean(!editingNote || editingNote.is_owner !== false);

    // Textarea auto-sizing & Checklist Logic
    const textareaRef = useRef(null);
    const contentScrollRef = useRef(null);
    const attachmentsRef = useRef(null);
    const [isAttachmentsScrolledDown, setIsAttachmentsScrolledDown] = useState(false);

    const totalAttachmentsCount = (editingNote?.attachments?.length || 0) + (data.attachments?.length || 0);

    const adjustTextareaHeight = () => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${Math.max(140, textareaRef.current.scrollHeight)}px`;
        }
    };

    const checkAttachmentsVisibility = useCallback(() => {
        const scrollContainer = contentScrollRef.current;
        const attachmentsEl = attachmentsRef.current;
        const totalAtts = (editingNote?.attachments?.length || 0) + (data?.attachments?.length || 0);

        if (!scrollContainer || !attachmentsEl || totalAtts === 0) {
            setIsAttachmentsScrolledDown(false);
            return;
        }

        const hasScrollOverflow = scrollContainer.scrollHeight > scrollContainer.clientHeight + 15;
        if (!hasScrollOverflow) {
            setIsAttachmentsScrolledDown(false);
            return;
        }

        const containerRect = scrollContainer.getBoundingClientRect();
        const attachmentsRect = attachmentsEl.getBoundingClientRect();
        const isBelowFold = attachmentsRect.top > containerRect.bottom - 40;
        const isScrolledAway = (scrollContainer.scrollTop + scrollContainer.clientHeight) < (scrollContainer.scrollHeight - 50);

        setIsAttachmentsScrolledDown(isBelowFold || isScrolledAway);
    }, [editingNote?.attachments, data?.attachments]);

    const scrollToAttachments = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (attachmentsRef.current) {
            attachmentsRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else if (contentScrollRef.current) {
            contentScrollRef.current.scrollTo({
                top: contentScrollRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    };

    useEffect(() => {
        if (!isNoteModalOpen) return;

        adjustTextareaHeight();

        const timer = setTimeout(() => {
            adjustTextareaHeight();
            checkAttachmentsVisibility();
        }, 120);

        const scrollContainer = contentScrollRef.current;
        if (scrollContainer) {
            scrollContainer.addEventListener('scroll', checkAttachmentsVisibility, { passive: true });
        }
        window.addEventListener('resize', checkAttachmentsVisibility);

        return () => {
            clearTimeout(timer);
            if (scrollContainer) {
                scrollContainer.removeEventListener('scroll', checkAttachmentsVisibility);
            }
            window.removeEventListener('resize', checkAttachmentsVisibility);
        };
    }, [isNoteModalOpen, data.content, data.attachments, editingNote?.attachments, isChecklistMode, checkAttachmentsVisibility]);

    const convertSelectionToChecklist = () => {
        if (isReadOnly) return;
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = data.content || '';

        // Get the selected text block
        const selectedText = text.substring(start, end);
        if (!selectedText) {
            // If nothing is selected, convert the current line or add a new checklist item at cursor
            const before = text.substring(0, start);
            
            // Find current line start
            const lastNewline = before.lastIndexOf('\n');
            const lineStart = lastNewline === -1 ? 0 : lastNewline + 1;
            
            const lineText = text.substring(lineStart, start);
            if (lineText.startsWith('[ ] ') || lineText.startsWith('[x] ')) {
                // Remove checklist prefix
                const cleanLine = lineText.replace(/^\[[ x]\]\s*/, '');
                const newContent = text.substring(0, lineStart) + cleanLine + text.substring(start);
                setData('content', newContent);
            } else {
                // Add checklist prefix
                const newContent = text.substring(0, lineStart) + '[ ] ' + lineText + text.substring(start);
                setData('content', newContent);
            }
            return;
        }

        // Split selected text by lines
        const lines = selectedText.split('\n');
        const convertedLines = lines.map(line => {
            if (line.startsWith('[ ] ') || line.startsWith('[x] ')) {
                // Convert back to normal text (remove prefix)
                return line.replace(/^\[[ x]\]\s*/, '');
            } else {
                // Convert to checkbox item
                return `[ ] ${line}`;
            }
        });

        const newSelectedText = convertedLines.join('\n');
        const newContent = text.substring(0, start) + newSelectedText + text.substring(end);
        setData('content', newContent);
    };

    const toggleChecklistItem = (lineIndex) => {
        if (isReadOnly) return;
        const lines = (data.content || '').split('\n');
        const line = lines[lineIndex];
        if (line.startsWith('[ ] ')) {
            lines[lineIndex] = '[x] ' + line.substring(4);
        } else if (line.startsWith('[x] ')) {
            lines[lineIndex] = '[ ] ' + line.substring(4);
        }
        const newContent = lines.join('\n');
        setData('content', newContent);
    };

    const [copiedLineIdx, setCopiedLineIdx] = useState(null);
    const [isCopiedContent, setIsCopiedContent] = useState(false);

    const handleCopyContent = async () => {
        const fullText = (data.title ? data.title + '\n\n' : '') + (data.content || '');
        if (!fullText.trim()) {
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'info',
                title: 'Não há conteúdo para copiar.',
                showConfirmButton: false,
                timer: 2000,
                customClass: {
                    container: '!z-[999999]'
                }
            });
            return;
        }

        let success = false;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(fullText);
                success = true;
            }
        } catch (err) {
            // fallback
        }

        if (!success) {
            try {
                const tempTextArea = document.createElement('textarea');
                tempTextArea.value = fullText;
                tempTextArea.style.position = 'fixed';
                tempTextArea.style.left = '-9999px';
                tempTextArea.style.top = '0';
                document.body.appendChild(tempTextArea);
                tempTextArea.focus();
                tempTextArea.select();
                success = document.execCommand('copy');
                document.body.removeChild(tempTextArea);
            } catch (e) {
                console.error('Falha ao copiar:', e);
            }
        }

        if (success) {
            setIsCopiedContent(true);
            setTimeout(() => setIsCopiedContent(false), 2500);

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Conteúdo copiado com sucesso!',
                showConfirmButton: false,
                timer: 2000,
                timerProgressBar: true,
                customClass: {
                    container: '!z-[999999]'
                }
            });
        }
    };

    const handleCopyChecklistLine = async (e, text, idx) => {
        e.stopPropagation();
        let success = false;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
                success = true;
            }
        } catch (err) {}
        if (!success) {
            try {
                const tempTextArea = document.createElement('textarea');
                tempTextArea.value = text;
                tempTextArea.style.position = 'fixed';
                tempTextArea.style.left = '-9999px';
                tempTextArea.style.top = '0';
                document.body.appendChild(tempTextArea);
                tempTextArea.focus();
                tempTextArea.select();
                success = document.execCommand('copy');
                document.body.removeChild(tempTextArea);
            } catch (e) {}
        }
        if (success) {
            setCopiedLineIdx(idx);
            setTimeout(() => setCopiedLineIdx(null), 2000);
        }
    };

    // Auto-save logic
    const autoSaveTimerRef = useRef(null);
    const lastSavedDataRef = useRef(null);

    useEffect(() => {
        if (!isNoteModalOpen || isRecording || isReadOnly) return;
        if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);

        const currentDataString = JSON.stringify({
            title: data.title,
            content: data.content,
            color: data.color,
            is_pinned: data.is_pinned,
            is_important: data.is_important,
            folder_id: data.folder_id,
            project_id: data.project_id,
            attachments_count: data.attachments.length,
            pasted_images_count: data.pasted_images.length
        });

        if (lastSavedDataRef.current === currentDataString) return;

        autoSaveTimerRef.current = setTimeout(() => {
            handleAutoSave();
            lastSavedDataRef.current = currentDataString;
        }, 1000);

        return () => { if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current); };
    }, [data.title, data.content, data.color, data.is_pinned, data.is_important, data.folder_id, data.project_id, data.attachments, data.pasted_images, isNoteModalOpen, isRecording, isReadOnly]);

    const isSavingRef = useRef(false);

    const findNoteById = (props, id) => {
        if (!id) return null;
        // Check rootNotes
        let found = props.rootNotes?.find(n => n.id == id);
        if (found) return found;
        // Check folders and nested subfolders
        if (props.folders) {
            const searchFolder = (folder) => {
                let note = folder.notes?.find(n => n.id == id);
                if (note) return note;
                if (folder.subfolders) {
                    for (const sub of folder.subfolders) {
                        note = searchFolder(sub);
                        if (note) return note;
                    }
                }
                return null;
            };
            for (const folder of props.folders) {
                found = searchFolder(folder);
                if (found) return found;
            }
        }
        return null;
    };

    const handleAutoSave = () => {
        if (isSavingRef.current || processing || !isNoteModalOpen || isReadOnly || (!data.title && !data.content)) return;
        
        isSavingRef.current = true;

        if (editingNote && editingNote.id) {
            router.post(route('dashboard.private-notes.update', { privateNote: editingNote.id }), {
                ...data,
                _method: 'put'
            }, {
                preserveScroll: true,
                preserveState: true,
                forceFormData: true,
                onSuccess: (page) => {
                    const updatedNote = findNoteById(page.props, editingNote.id);
                    if (updatedNote) setEditingNote(updatedNote);
                    setData(prev => ({ ...prev, attachments: [], pasted_images: [] }));
                    window.dispatchEvent(new Event('importantNotesUpdated'));
                },
                onFinish: () => {
                    isSavingRef.current = false;
                }
            });
        } else {
            // New Note
            post(route('dashboard.private-notes.store'), {
                preserveScroll: true,
                onSuccess: (page) => {
                    const nid = page.props.flash?.newNoteId;
                    if (nid) {
                        const newNote = findNoteById(page.props, nid);
                        if (newNote) {
                            setEditingNote(newNote);
                            setData('id', newNote.id);
                            window.dispatchEvent(new Event('importantNotesUpdated'));
                        }
                    }
                    setData(prev => ({ ...prev, attachments: [], pasted_images: [] }));
                },
                onFinish: () => {
                    isSavingRef.current = false;
                }
            });
        }
    };

    // Compartilhamento - Métodos e Handlers
    const handleSearchUsers = (query) => {
        setUserSearchQuery(query);
        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
        if (!query || query.trim().length < 2) {
            setUserSearchResults([]);
            setIsSearchingUsers(false);
            return;
        }

        setIsSearchingUsers(true);
        searchTimeoutRef.current = setTimeout(async () => {
            try {
                const res = await fetch(route('dashboard.private-notes.users.search', { q: query.trim() }), {
                    headers: { 'Accept': 'application/json' }
                });
                const data = await res.json();
                setUserSearchResults(Array.isArray(data) ? data : []);
            } catch (err) {
                console.error("Erro ao buscar usuários:", err);
                setUserSearchResults([]);
            } finally {
                setIsSearchingUsers(false);
            }
        }, 300);
    };

    const updateNoteSharesInState = (noteId, newShares) => {
        setSharingNote(prev => (prev && prev.id === noteId ? { ...prev, shares: newShares } : prev));
        setEditingNote(prev => (prev && prev.id === noteId ? { ...prev, shares: newShares } : prev));
        if (rootNotes) {
            const rn = rootNotes.find(n => n.id === noteId);
            if (rn) rn.shares = newShares;
        }
        if (folders) {
            folders.forEach(f => {
                const fn = f.notes?.find(n => n.id === noteId);
                if (fn) fn.shares = newShares;
            });
        }
    };

    const openShareModal = (note) => {
        const targetNote = note || editingNote;
        setSharingNote(targetNote);
        setSelectedUserToShare(null);
        setUserSearchQuery('');
        setUserSearchResults([]);
        setShareNoEdit(false);
        setIsShareModalOpen(true);
    };

    const handleAddShare = async (userToShare = selectedUserToShare, noEdit = shareNoEdit, callbackOnSuccess = null) => {
        const targetUser = userToShare;
        if (!sharingNote?.id || !targetUser?.id) return;
        setIsSubmittingShare(true);

        try {
            const response = await axios.post(route('dashboard.private-notes.share', { privateNote: sharingNote.id }), {
                user_id: targetUser.id,
                nao_permitir_editar: noEdit
            });

            if (response.data?.success) {
                const newShares = response.data.shares || [];
                updateNoteSharesInState(sharingNote.id, newShares);
                setSelectedUserToShare(null);
                setUserSearchQuery('');
                setUserSearchResults([]);
                setShareNoEdit(false);

                router.reload({ only: ['rootNotes', 'folders'] });

                Swal.fire({
                    icon: 'success',
                    title: 'Compartilhado!',
                    text: 'Acesso concedido com sucesso.',
                    timer: 1600,
                    showConfirmButton: false
                });

                if (typeof callbackOnSuccess === 'function') {
                    callbackOnSuccess();
                }
            }
        } catch (err) {
            const errorMsg = err.response?.data?.message || Object.values(err.response?.data?.errors || {})[0] || 'Não foi possível compartilhar a anotação.';
            Swal.fire({
                icon: 'error',
                title: 'Atenção',
                text: Array.isArray(errorMsg) ? errorMsg[0] : errorMsg
            });
        } finally {
            setIsSubmittingShare(false);
        }
    };

    const handleUpdateSharePermission = async (share, currentCanEdit) => {
        if (!sharingNote?.id || !share?.user?.id) return;
        try {
            const response = await axios.post(route('dashboard.private-notes.share', { privateNote: sharingNote.id }), {
                user_id: share.user.id,
                nao_permitir_editar: currentCanEdit // inverte a permissão
            });
            if (response.data?.success) {
                updateNoteSharesInState(sharingNote.id, response.data.shares || []);
                router.reload({ only: ['rootNotes', 'folders'] });
            }
        } catch (err) {
            console.error('Erro ao alternar permissão:', err);
        }
    };

    const handleRemoveShare = (share) => {
        if (!sharingNote?.id || !share?.user?.id) return;
        Swal.fire({
            title: `Remover acesso de ${share.user.name}?`,
            text: "O usuário não terá mais acesso a esta anotação.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            confirmButtonText: 'Sim, remover',
            cancelButtonText: 'Cancelar'
        }).then(async (result) => {
            if (result.isConfirmed) {
                try {
                    const response = await axios.delete(route('dashboard.private-notes.unshare', { 
                        privateNote: sharingNote.id, 
                        user: share.user.id 
                    }));
                    if (response.data?.success) {
                        updateNoteSharesInState(sharingNote.id, response.data.shares || []);
                        router.reload({ only: ['rootNotes', 'folders'] });
                        Swal.fire({
                            icon: 'success',
                            title: 'Removido',
                            text: 'Acesso revogado com sucesso.',
                            timer: 1600,
                            showConfirmButton: false
                        });
                    }
                } catch (err) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: 'Não foi possível remover o compartilhamento.'
                    });
                }
            }
        });
    };

    const handleConcludeShareModal = async () => {
        if (selectedUserToShare) {
            await handleAddShare(selectedUserToShare, shareNoEdit, () => {
                setIsShareModalOpen(false);
            });
        } else {
            setIsShareModalOpen(false);
        }
    };

    // Helper que identifica se a nota atual é compartilhada (proprietário com compartilhamentos OU convidado)
    const isNoteShared = Boolean(
        editingNote?.id && (
            editingNote?.is_owner === false || 
            (editingNote?.shares && editingNote.shares.length > 0)
        )
    );

    const formatCommentDateLabel = (dateString) => {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            const now = new Date();
            const isToday = date.toDateString() === now.toDateString();
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            const isYesterday = date.toDateString() === yesterday.toDateString();

            if (isToday) return 'Hoje';
            if (isYesterday) return 'Ontem';
            return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
        } catch {
            return '';
        }
    };

    const formatCommentTime = (dateString) => {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        } catch {
            return '';
        }
    };

    const fetchComments = async (noteId, silent = true) => {
        if (!noteId) return;
        try {
            const response = await axios.get(route('dashboard.private-notes.comments.index', { privateNote: noteId }));
            if (response.data?.comments) {
                setNoteComments(response.data.comments);
                setEditingNote(prev => (prev && prev.id === noteId ? { ...prev, comments: response.data.comments } : prev));
            }
        } catch (err) {
            if (!silent) console.error('Erro ao buscar comentários da nota:', err);
        }
    };

    const formatAudioSeconds = (sec) => {
        if (!sec || isNaN(sec)) return '00:00';
        const mins = Math.floor(sec / 60);
        const secs = Math.floor(sec % 60);
        return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    const startChatRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            chatStreamRef.current = stream;

            let mimeType = 'audio/webm';
            if (typeof MediaRecorder !== 'undefined') {
                if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
                    mimeType = 'audio/webm;codecs=opus';
                } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
                    mimeType = 'audio/mp4';
                } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
                    mimeType = 'audio/ogg';
                }
            }

            const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
            chatMediaRecorderRef.current = recorder;
            chatAudioChunksRef.current = [];
            chatRecordingTimeRef.current = 0;

            recorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    chatAudioChunksRef.current.push(e.data);
                }
            };

            recorder.onstop = () => {
                const duration = Math.max(1, chatRecordingTimeRef.current);
                const recordedChunks = [...chatAudioChunksRef.current];
                if (stream) {
                    stream.getTracks().forEach(t => t.stop());
                }
                setIsChatRecording(false);
                if (chatTimerRef.current) clearInterval(chatTimerRef.current);

                if (recordedChunks.length > 0) {
                    const blob = new Blob(recordedChunks, { type: recorder.mimeType || 'audio/webm' });
                    if (blob.size > 0) {
                        const ext = (recorder.mimeType || '').includes('mp4') ? 'm4a' : 'webm';
                        const file = new File([blob], `audio_${Date.now()}.${ext}`, { type: blob.type });

                        if (shouldSendImmediatelyRef.current) {
                            shouldSendImmediatelyRef.current = false;
                            handleSendComment(null, file, duration);
                        } else {
                            const url = URL.createObjectURL(blob);
                            setChatAudioFile(file);
                            setChatAudioUrl(url);
                            setChatAudioDuration(duration);
                        }
                        return;
                    }
                }
                shouldSendImmediatelyRef.current = false;
            };

            recorder.start(100);
            setIsChatRecording(true);
            setChatRecordingTime(0);
            chatTimerRef.current = setInterval(() => {
                chatRecordingTimeRef.current += 1;
                setChatRecordingTime(chatRecordingTimeRef.current);
            }, 1000);
        } catch (err) {
            console.error("Microphone error:", err);
            Swal.fire({
                icon: 'error',
                title: 'Microfone inacessível',
                text: 'Não foi possível acessar seu microfone. Verifique as permissões de áudio do navegador.'
            });
        }
    };

    const stopChatRecording = () => {
        if (chatMediaRecorderRef.current && chatMediaRecorderRef.current.state !== 'inactive') {
            shouldSendImmediatelyRef.current = false;
            chatMediaRecorderRef.current.stop();
        }
    };

    const sendAudioImmediately = () => {
        if (chatMediaRecorderRef.current && chatMediaRecorderRef.current.state !== 'inactive') {
            shouldSendImmediatelyRef.current = true;
            chatMediaRecorderRef.current.stop();
        }
    };

    const cancelChatRecording = () => {
        shouldSendImmediatelyRef.current = false;
        if (chatMediaRecorderRef.current && chatMediaRecorderRef.current.state !== 'inactive') {
            chatAudioChunksRef.current = [];
            chatMediaRecorderRef.current.stop();
        }
        if (chatStreamRef.current) {
            chatStreamRef.current.getTracks().forEach(t => t.stop());
        }
        if (chatTimerRef.current) clearInterval(chatTimerRef.current);
        setIsChatRecording(false);
        setChatRecordingTime(0);
        chatRecordingTimeRef.current = 0;
    };

    const discardStagedAudio = () => {
        if (chatAudioUrl) {
            URL.revokeObjectURL(chatAudioUrl);
        }
        setChatAudioFile(null);
        setChatAudioUrl(null);
        setChatAudioDuration(0);
    };

    const discardStagedImage = () => {
        if (chatImageUrl) {
            URL.revokeObjectURL(chatImageUrl);
        }
        setChatImageFile(null);
        setChatImageUrl(null);
    };

    const discardAllStagedChatMedia = () => {
        discardStagedAudio();
        discardStagedImage();
    };

    const handleChatFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const fileName = (file.name || '').toLowerCase();
        const fileType = (file.type || '').toLowerCase();

        const isImage = fileType.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(fileName);
        const isAudio = fileType.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)$/i.test(fileName);
        const isWebm = fileName.endsWith('.webm') || fileType.includes('webm');

        if (isImage) {
            const url = URL.createObjectURL(file);
            setChatImageFile(file);
            setChatImageUrl(url);
        } else if (isAudio) {
            const url = URL.createObjectURL(file);
            setChatAudioFile(file);
            setChatAudioUrl(url);

            const tempAudio = new Audio(url);
            tempAudio.onloadedmetadata = () => {
                if (tempAudio.duration && !isNaN(tempAudio.duration)) {
                    setChatAudioDuration(Math.round(tempAudio.duration));
                }
            };
        } else if (isWebm) {
            // webm pode ser áudio ou imagem animada / vídeo
            const url = URL.createObjectURL(file);
            if (fileType.includes('audio')) {
                setChatAudioFile(file);
                setChatAudioUrl(url);
                const tempAudio = new Audio(url);
                tempAudio.onloadedmetadata = () => {
                    if (tempAudio.duration && !isNaN(tempAudio.duration)) {
                        setChatAudioDuration(Math.round(tempAudio.duration));
                    }
                };
            } else {
                setChatImageFile(file);
                setChatImageUrl(url);
            }
        } else {
            Swal.fire({
                icon: 'warning',
                title: 'Arquivo incompatível',
                text: 'Selecione um arquivo de áudio ou imagem válido (PNG, JPEG, JPG, WEBM, GIF, MP3, WAV, M4A, etc).'
            });
            return;
        }

        e.target.value = '';
    };

    const handleSendComment = async (e, directAudioFile = null, directDuration = null) => {
        if (e) {
            if (typeof e.preventDefault === 'function') e.preventDefault();
            if (typeof e.stopPropagation === 'function') e.stopPropagation();
        }
        if (isSendingComment || !editingNote?.id) return;

        const audioToSend = directAudioFile || chatAudioFile;
        const durationToSend = directDuration !== null ? directDuration : chatAudioDuration;
        const imageToSend = chatImageFile;
        const content = commentInput.trim();

        if (!content && !audioToSend && !imageToSend) return;

        setIsSendingComment(true);

        try {
            const formData = new FormData();
            if (content) {
                formData.append('content', content);
            }
            if (audioToSend) {
                formData.append('audio', audioToSend);
                if (durationToSend) {
                    formData.append('audio_duration', durationToSend);
                }
            }
            if (imageToSend) {
                formData.append('image', imageToSend);
            }

            const response = await axios.post(
                route('dashboard.private-notes.comments.store', { privateNote: editingNote.id }),
                formData,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );

            if (response.data?.success && response.data?.comment) {
                const newComment = response.data.comment;
                setNoteComments(prev => [...prev, newComment]);
                setCommentInput('');
                discardAllStagedChatMedia();

                // Marca esta nota como lida pelo autor do comentário
                markNoteChatAsRead(editingNote.id);

                setEditingNote(prev => prev ? {
                    ...prev,
                    comments: [...(prev.comments || []), newComment]
                } : prev);

                // Atualiza em memória para rootNotes e folders
                if (rootNotes) {
                    const rn = rootNotes.find(n => n.id === editingNote.id);
                    if (rn) rn.comments = [...(rn.comments || []), newComment];
                }
                if (folders) {
                    folders.forEach(f => {
                        const fn = f.notes?.find(n => n.id === editingNote.id);
                        if (fn) fn.comments = [...(fn.comments || []), newComment];
                    });
                }

                setTimeout(() => {
                    if (chatScrollRef.current) {
                        chatScrollRef.current.scrollTo({
                            top: chatScrollRef.current.scrollHeight,
                            behavior: 'smooth'
                        });
                    }
                }, 100);
            }
        } catch (err) {
            console.error('Erro ao enviar comentário:', err);
            Swal.fire({
                icon: 'error',
                title: 'Atenção',
                text: err.response?.data?.message || 'Não foi possível enviar sua mensagem.'
            });
        } finally {
            setIsSendingComment(false);
        }
    };

    const handleDeleteComment = async (commentId) => {
        if (!commentId) return;
        Swal.fire({
            title: 'Excluir comentário?',
            text: 'Esta mensagem será removida do histórico desta nota.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar'
        }).then(async (result) => {
            if (result.isConfirmed) {
                setIsDeletingCommentId(commentId);
                try {
                    const response = await axios.delete(route('dashboard.private-notes.comments.destroy', { comment: commentId }));
                    if (response.data?.success) {
                        setNoteComments(prev => prev.filter(c => c.id !== commentId));
                        setEditingNote(prev => prev ? {
                            ...prev,
                            comments: (prev.comments || []).filter(c => c.id !== commentId)
                        } : prev);

                        // Atualiza em memória para rootNotes e folders
                        if (rootNotes) {
                            const rn = rootNotes.find(n => n.id === editingNote.id);
                            if (rn) rn.comments = (rn.comments || []).filter(c => c.id !== commentId);
                        }
                        if (folders) {
                            folders.forEach(f => {
                                const fn = f.notes?.find(n => n.id === editingNote.id);
                                if (fn) fn.comments = (fn.comments || []).filter(c => c.id !== commentId);
                            });
                        }
                    }
                } catch (err) {
                    console.error('Erro ao excluir comentário:', err);
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: 'Não foi possível excluir o comentário.'
                    });
                } finally {
                    setIsDeletingCommentId(null);
                }
            }
        });
    };

    const handleCommentKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendComment();
        }
    };

    // Auto-scroll, marcação de leitura e Polling de Comentários a cada 5 segundos quando o chat estiver aberto
    useEffect(() => {
        if (!isNoteModalOpen || !isCommentsOpen || !editingNote?.id || !isNoteShared) return;

        // Ao abrir o chat de uma nota compartilhada, marca como lido imediatamente
        markNoteChatAsRead(editingNote.id);

        setTimeout(() => {
            if (chatScrollRef.current) {
                chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
            }
        }, 150);

        fetchComments(editingNote.id, true);

        // Polling a cada 5 segundos exatos conforme solicitado
        const timer = setInterval(() => {
            fetchComments(editingNote.id, true);
        }, 5000);

        return () => clearInterval(timer);
    }, [isNoteModalOpen, isCommentsOpen, editingNote?.id, isNoteShared, markNoteChatAsRead]);

    const getFileIcon = (fileName) => {
        if (!fileName) return { icon: 'fa-file', color: 'text-slate-400', bg: 'bg-slate-50' };
        const lower = fileName.toLowerCase();
        const ext = lower.split('.').pop();
        
        if (lower.startsWith('video') || lower.includes('video') || ext === 'mp4' || (ext === 'webm' && (lower.startsWith('video') || lower.includes('video')))) {
            return { icon: 'fa-file-video', color: 'text-amber-500', bg: 'bg-amber-50', isVideo: true };
        }
        if (lower.startsWith('audio') || lower.includes('audio') || ext === 'mp3' || ext === 'wav' || ext === 'ogg' || ext === 'm4a' || (ext === 'webm' && !lower.startsWith('video') && !lower.includes('video'))) {
            return { icon: 'fa-file-audio', color: 'text-indigo-500', bg: 'bg-indigo-50', isAudio: true };
        }
        const map = {
            pdf: { icon: 'fa-file-pdf', color: 'text-rose-500', bg: 'bg-rose-50' },
            doc: { icon: 'fa-file-word', color: 'text-blue-500', bg: 'bg-blue-50' },
            docx: { icon: 'fa-file-word', color: 'text-blue-500', bg: 'bg-blue-50' },
            xls: { icon: 'fa-file-excel', color: 'text-emerald-500', bg: 'bg-emerald-50' },
            xlsx: { icon: 'fa-file-excel', color: 'text-emerald-500', bg: 'bg-emerald-50' },
            zip: { icon: 'fa-file-archive', color: 'text-purple-500', bg: 'bg-purple-50' },
            rar: { icon: 'fa-file-archive', color: 'text-purple-500', bg: 'bg-purple-50' },
            png: { icon: 'fa-image', color: 'text-sky-500', bg: 'bg-sky-50', isImage: true },
            jpg: { icon: 'fa-image', color: 'text-sky-500', bg: 'bg-sky-50', isImage: true },
            jpeg: { icon: 'fa-image', color: 'text-sky-500', bg: 'bg-sky-50', isImage: true },
            gif: { icon: 'fa-image', color: 'text-pink-500', bg: 'bg-pink-50', isImage: true },
            webp: { icon: 'fa-image', color: 'text-sky-500', bg: 'bg-sky-50', isImage: true },
        };
        return map[ext] || { icon: 'fa-file', color: 'text-slate-400', bg: 'bg-slate-50', ext };
    };

    const handleOpenAttachment = (att) => {
        const isFileObject = att instanceof File || att instanceof Blob;
        const fileName = isFileObject ? att.name : (att.file_name || '');
        const fileType = isFileObject ? att.type : (att.file_type || '');
        const lowerName = fileName.toLowerCase();
        
        setPreviewFileName(fileName);
        
        const isVideo = fileType.includes('video') || lowerName.includes('video') || lowerName.endsWith('.mp4') || (lowerName.endsWith('.webm') && lowerName.startsWith('video'));
        const isAudio = fileType.includes('audio') || lowerName.includes('audio') || lowerName.endsWith('.mp3') || lowerName.endsWith('.wav') || (lowerName.endsWith('.webm') && !lowerName.startsWith('video'));
        const isImage = fileType.includes('image') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(lowerName);
        
        let url = null;
        if (isFileObject) {
            url = URL.createObjectURL(att);
        } else if (att.file_path) {
            url = `/storage/${att.file_path}`;
        }
        if (!url) return;

        if (isVideo) {
            setPreviewUrl(url);
            setPreviewType('video');
            setIsPreviewing(true);
        } else if (isAudio) {
            setPreviewUrl(url);
            setPreviewType('audio');
            setIsPreviewing(true);
        } else if (isImage) {
            setPreviewUrl(url);
            setPreviewType('image');
            setIsPreviewing(true);
        } else {
            window.open(url, '_blank');
        }
    };

    const deleteAttachment = (attId) => {
        if (!isOwner) {
            Swal.fire({
                icon: 'warning',
                title: 'Permissão Negada',
                text: 'Apenas o proprietário da anotação pode remover anexos.',
                timer: 2500,
                showConfirmButton: false,
                customClass: { container: '!z-[999999]' }
            });
            return;
        }

        Swal.fire({
            title: 'Excluir anexo?',
            text: "Esta ação removerá o arquivo permanentemente da nota.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            customClass: { container: '!z-[999999]' }
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('dashboard.private-notes.attachments.destroy', { attachment: attId }), {
                    preserveScroll: true,
                    onSuccess: () => {
                        if (editingNote) {
                            setEditingNote(prev => ({
                                ...prev,
                                attachments: prev.attachments.filter(a => a.id !== attId)
                            }));
                        }
                    }
                });
            }
        });
    };

    const handlePaste = (e) => {
        if (!isOwner) return; // Apenas o proprietário anexa arquivos/imagens
        const items = e.clipboardData.items;
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const blob = items[i].getAsFile();
                const reader = new FileReader();
                reader.onload = (event) => {
                    setData('pasted_images', [...data.pasted_images, event.target.result]);
                };
                reader.readAsDataURL(blob);
            }
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const stopAudioAnalysis = () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        if (audioContextRef.current) audioContextRef.current.close();
        audioContextRef.current = null; analyserRef.current = null;
    };

    const initAudioAnalysis = (stream) => {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const analyser = audioContext.createAnalyser();
        const source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);
        analyser.fftSize = 256;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        audioContextRef.current = audioContext;
        analyserRef.current = analyser;
        const updateWaveform = () => {
            if (!analyserRef.current) return;
            if (mediaRecorderRef.current?.state === 'paused') { animationFrameRef.current = requestAnimationFrame(updateWaveform); return; }
            analyserRef.current.getByteFrequencyData(dataArray);
            let sum = 0;
            const slice = dataArray.slice(0, bufferLength / 2);
            for (let i = 0; i < slice.length; i++) sum += slice[i];
            const average = sum / slice.length;
            const level = Math.max(8, Math.min(100, (average / 128) * 100));
            setAudioHistory(prev => [...prev.slice(1), level]);
            animationFrameRef.current = requestAnimationFrame(updateWaveform);
        };
        updateWaveform();
    };

    const isFolderDescendant = (candidateDescendantId, ancestorId) => {
        if (!candidateDescendantId || !ancestorId) return false;
        if (String(candidateDescendantId) === String(ancestorId)) return true;
        const allFolders = [...(folders || []), ...(trashedFolders || [])];
        let cur = allFolders.find(f => String(f.id) === String(candidateDescendantId));
        const visited = new Set();
        while (cur && cur.parent_id && !visited.has(cur.id)) {
            visited.add(cur.id);
            if (String(cur.parent_id) === String(ancestorId)) return true;
            cur = allFolders.find(f => String(f.id) === String(cur.parent_id));
        }
        return false;
    };

    const handleDropOnFolder = (e, targetFolderId) => {
        e.preventDefault();
        setDragOverFolderId(null);

        const noteId = e.dataTransfer.getData('noteId');
        const noteIdsJson = e.dataTransfer.getData('noteIds');
        const folderId = e.dataTransfer.getData('folderId');
        const folderIdsJson = e.dataTransfer.getData('folderIds');

        let noteIds = [];
        if (noteIdsJson) {
            try { noteIds = JSON.parse(noteIdsJson); } catch (err) {}
        } else if (noteId) {
            noteIds = [noteId];
        }

        let folderIds = [];
        if (folderIdsJson) {
            try { folderIds = JSON.parse(folderIdsJson); } catch (err) {}
        } else if (folderId) {
            folderIds = [folderId];
        }

        if (noteIds.length === 0 && folderIds.length === 0) return;

        // Validar movimentação de pastas
        if (folderIds.length > 0 && targetFolderId !== null) {
            const hasSelf = folderIds.some(fId => String(fId) === String(targetFolderId));
            if (hasSelf) {
                return; // drop sobre si mesma, cancela silenciosamente
            }

            const hasDescendant = folderIds.some(fId => isFolderDescendant(targetFolderId, fId));
            if (hasDescendant) {
                Swal.fire({
                    title: 'Movimentação Inválida',
                    text: 'Não é possível mover uma pasta para dentro de uma subpasta sua.',
                    icon: 'warning',
                    confirmButtonText: 'Entendi',
                    customClass: { popup: 'rounded-3xl' }
                });
                return;
            }
        }

        router.post(route('dashboard.private-notes.bulk-move-folder'), {
            ids: noteIds.length > 0 ? noteIds : undefined,
            folder_ids: folderIds.length > 0 ? folderIds : undefined,
            folder_id: targetFolderId
        }, {
            preserveScroll: true,
            onSuccess: () => {
                if (noteIds.length > 0) {
                    setSelectedNotes(prev => prev.filter(id => !noteIds.includes(id)));
                }
                if (folderIds.length > 0) {
                    setSelectedFolders(prev => prev.filter(id => !folderIds.includes(id)));
                }
            }
        });
    };

    const handleDropOnTrash = (e) => {
        e.preventDefault();
        setDragOverFolderId(null);

        const noteId = e.dataTransfer.getData('noteId');
        const noteIdsJson = e.dataTransfer.getData('noteIds');
        const folderId = e.dataTransfer.getData('folderId');
        const folderIdsJson = e.dataTransfer.getData('folderIds');

        let noteIds = [];
        if (noteIdsJson) {
            try { noteIds = JSON.parse(noteIdsJson); } catch (err) {}
        } else if (noteId) {
            noteIds = [noteId];
        }

        let folderIds = [];
        if (folderIdsJson) {
            try { folderIds = JSON.parse(folderIdsJson); } catch (err) {}
        } else if (folderId) {
            folderIds = [folderId];
        }

        if (noteIds.length === 0 && folderIds.length === 0) return;

        if (folderIds.length > 0) {
            Swal.fire({
                title: 'Mover pasta para a lixeira?',
                text: "A pasta e todas as suas anotações serão movidas para a lixeira.",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Sim, mover',
                cancelButtonText: 'Cancelar',
                customClass: { popup: 'rounded-3xl' }
            }).then((result) => {
                if (result.isConfirmed) {
                    if (folderIds.length === 1) {
                        router.delete(route('dashboard.private-notes.folders.destroy', { privateNoteFolder: folderIds[0] }), {
                            preserveScroll: true,
                            onSuccess: () => setSelectedFolders(prev => prev.filter(id => id !== folderIds[0]))
                        });
                    } else {
                        router.post('/escritorio-virtual/notas/move-all-to-trash', {
                            folder_ids: folderIds
                        }, {
                            preserveScroll: true,
                            onSuccess: () => setSelectedFolders(prev => prev.filter(id => !folderIds.includes(id)))
                        });
                    }
                }
            });
            return;
        }

        Swal.fire({
            title: 'Mover para a lixeira?',
            text: "Você poderá restaurar esta ideia depois.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, mover',
            cancelButtonText: 'Cancelar',
            customClass: { popup: 'rounded-3xl' }
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('dashboard.private-notes.bulk-trash'), {
                    ids: noteIds
                }, {
                    preserveScroll: true,
                    onSuccess: () => setSelectedNotes(prev => prev.filter(id => !noteIds.includes(id)))
                });
            }
        });
    };

    useEffect(() => {
        if (isRecording && recordingMode === 'video' && videoPreviewRef.current && streamRef.current) {
            videoPreviewRef.current.srcObject = streamRef.current;
        }
    }, [isRecording, recordingMode]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const editId = params.get('edit_note');
        const shouldOpenChat = params.get('open_chat') === '1' || window.location.hash === '#chat';
        if (editId) {
            const note = findNoteById({ rootNotes, folders }, parseInt(editId, 10));
            if (note) {
                openEditNote(note, shouldOpenChat);
                // Remove param from URL cleanly
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        }
    }, [rootNotes, folders]);

    const startRecording = async (mode) => {
        try {
            const constraints = mode === 'video' ? { 
                audio: { echoCancellation: true, noiseSuppression: true }, 
                video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } 
            } : { audio: true };
            
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            streamRef.current = stream;
            initAudioAnalysis(stream);
            
            // Tenta usar um mimeType mais compatível para vídeo + áudio
            const options = mode === 'video' 
                ? { mimeType: 'video/webm;codecs=vp8,opus' } 
                : { mimeType: 'audio/webm' };
            
            // Verifica suporte, senão usa o padrão
            const recorder = MediaRecorder.isTypeSupported(options.mimeType)
                ? new MediaRecorder(stream, options)
                : new MediaRecorder(stream);

            mediaRecorderRef.current = recorder;
            chunksRef.current = [];
            shouldSaveRef.current = true;
            setPreviewUrl(null);
            setAudioHistory(Array(50).fill(5));
            recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
                if (shouldSaveRef.current) {
                    const extension = recorder.mimeType.includes('video') ? 'webm' : 'webm';
                    const pad = (n) => String(n).padStart(2, '0');
                    const now = new Date();
                    const timeStr = `${pad(now.getHours())}h${pad(now.getMinutes())}m${pad(now.getSeconds())}s`;
                    const fileName = `${mode === 'video' ? 'video' : 'audio'}_gravacao_${timeStr}.${extension}`;
                    const file = new File([blob], fileName, { type: blob.type });
                    setData(prev => ({ ...prev, attachments: [...prev.attachments, file] }));
                }
                stream.getTracks().forEach(track => track.stop());
                stopAudioAnalysis();
                setIsRecording(false);
                setIsPaused(false);
                setRecordingMode(null);
                setRecordingTime(0);
                clearInterval(timerRef.current);
            };
            recorder.start(100); // Coleta dados a cada 100ms para evitar perda
            setIsRecording(true);
            setIsPaused(false);
            setRecordingMode(mode);
            timerRef.current = setInterval(() => { setRecordingTime(prev => prev + 1); }, 1000);
        } catch (err) { 
            console.error(err); 
            Swal.fire('Erro', 'Não foi possível acessar a câmera ou microfone. Verifique as permissões.'); 
        }
    };

    const togglePause = () => {
        if (!mediaRecorderRef.current) return;
        if (isPaused) { mediaRecorderRef.current.resume(); setIsPaused(false); timerRef.current = setInterval(() => { setRecordingTime(prev => prev + 1); }, 1000); }
        else { mediaRecorderRef.current.pause(); setIsPaused(true); clearInterval(timerRef.current); }
    };

    const finalizeRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            shouldSaveRef.current = true;
            mediaRecorderRef.current.stop();
        }
    };

    const cancelRecording = () => {
        shouldSaveRef.current = false;
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') mediaRecorderRef.current.stop();
        setPreviewUrl(null);
    };

    const handleRestoreItem = (item, type = 'note') => {
        const parentId = type === 'note' ? item.folder_id : item.parent_id;
        
        // Check if parent folder exists in active folders
        const parentExists = !parentId || folders.find(f => f.id == parentId);

        if (!parentExists) {
            Swal.fire({
                title: 'Pasta de origem não encontrada',
                text: 'A pasta original deste item foi excluída permanentemente. Para onde deseja restaurar?',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: 'Escolher nova pasta',
                cancelButtonText: 'Cancelar'
            }).then((result) => {
                if (result.isConfirmed) {
                    // Pre-select the item to be moved
                    if (type === 'note') {
                        setSelectedNotes([item.id]);
                    } else {
                        setSelectedFolders([item.id]); 
                    }
                    setIsMoveModalOpen(true);
                }
            });
            return;
        }

        // Parent exists or is root, restore directly
        if (type === 'note') {
            router.post(route('dashboard.private-notes.restore', { id: item.id }));
        } else {
            router.post(route('dashboard.private-notes.folders.restore', { id: item.id }));
        }
    };

    const handleMove = (targetFolderId) => {
        if (selectedNotes.length === 0 && selectedFolders.length === 0) return;
        
        // Validar movimentação de pastas no modal
        if (selectedFolders.length > 0 && targetFolderId !== null) {
            const hasInvalid = selectedFolders.some(fId => {
                return String(fId) === String(targetFolderId) || isFolderDescendant(targetFolderId, fId);
            });

            if (hasInvalid) {
                Swal.fire({
                    title: 'Movimentação Inválida',
                    text: 'Não é possível mover uma pasta para dentro dela mesma ou de uma subpasta sua.',
                    icon: 'warning',
                    confirmButtonText: 'Entendi',
                    customClass: { popup: 'rounded-3xl' }
                });
                return;
            }
        }

        router.post(route('dashboard.private-notes.bulk-move-folder'), {
            ids: selectedNotes,
            folder_ids: selectedFolders,
            folder_id: targetFolderId
        }, {
            onSuccess: () => {
                setIsMoveModalOpen(false);
                setSelectedNotes([]);
                setSelectedFolders([]);
            }
        });
    };

    const restoreFolderRecursive = (folderId) => {
        router.post(route('dashboard.private-notes.folders.restore', { id: folderId }));
    };

    const openEditNote = (note, openChat = false) => {
        if (isTrashView) {
            return;
        }
        setEditingNote(note);
        setNoteComments(note.comments || []);
        setIsCommentsOpen(openChat);
        setCommentInput('');
        discardAllStagedChatMedia();
        cancelChatRecording();
        if (openChat && note.id) {
            markNoteChatAsRead(note.id);
        }
        if (note.id && (note.is_owner === false || (note.shares && note.shares.length > 0))) {
            fetchComments(note.id, true);
        }
        setData({
            id: note.id,
            title: note.title || '',
            content: note.content || '',
            color: note.color || 'white',
            is_pinned: note.is_pinned || false,
            is_important: note.is_important || false,
            folder_id: note.folder_id,
            project_id: note.project_id || null,
            attachments: [],
            pasted_images: []
        });
        const hasChecklist = note.content && (note.content.includes('[ ]') || note.content.includes('[x]'));
        setIsChecklistMode(!!hasChecklist);
        setIsNoteModalOpen(true);
    };

    const toggleImportantDirectly = (note) => {
        router.put(route('dashboard.private-notes.update', { privateNote: note.id }), {
            title: note.title,
            content: note.content,
            color: note.color,
            is_pinned: note.is_pinned,
            folder_id: note.folder_id,
            is_important: !note.is_important
        }, {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                window.dispatchEvent(new Event('importantNotesUpdated'));
            }
        });
    };

    const toggleSelectNote = (id) => {
        setSelectedNotes(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const toggleSelectFolder = (id) => {
        setSelectedFolders(prev => 
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const handleSelectAll = (notesToSelect, foldersToSelect = []) => {
        if (selectedNotes.length === notesToSelect.length && selectedFolders.length === foldersToSelect.length) {
            setSelectedNotes([]);
            setSelectedFolders([]);
        } else {
            setSelectedNotes(notesToSelect.map(n => n.id));
            setSelectedFolders(foldersToSelect.map(f => f.id));
        }
    };

    const handleBulkTrash = () => {
        if (selectedNotes.length === 0 && selectedFolders.length === 0) return;
        
        Swal.fire({
            title: `Mover selecionados para a lixeira?`,
            text: "Você poderá restaurá-los depois.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, mover',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.post('/escritorio-virtual/notas/move-all-to-trash', {
                    ids: selectedNotes,
                    folder_ids: selectedFolders
                }, {
                    onSuccess: () => {
                        setSelectedNotes([]);
                        setSelectedFolders([]);
                    }
                });
            }
        });
    };

    const handleBulkForceDelete = () => {
        if (selectedNotes.length === 0 && selectedFolders.length === 0) return;

        Swal.fire({
            title: `Excluir selecionados permanentemente?`,
            text: "Esta ação é irreversível!",
            icon: 'error',
            showCancelButton: true,
            confirmButtonText: 'Sim, excluir para sempre',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.post('/escritorio-virtual/notas/bulk-force', {
                    ids: selectedNotes,
                    folder_ids: selectedFolders
                }, {
                    onSuccess: () => {
                        setSelectedNotes([]);
                        setSelectedFolders([]);
                    }
                });
            }
        });
    };

    const handleBulkMoveToFolder = (folderId) => {
        handleMove(folderId);
    };

    const handleEmptyTrash = () => {
        Swal.fire({
            title: 'Esvaziar Lixeira?',
            text: "Todas as ideias na lixeira serão excluídas permanentemente. Esta ação é irreversível!",
            icon: 'error',
            showCancelButton: true,
            confirmButtonText: 'Sim, esvaziar agora',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed) {
                router.post('/escritorio-virtual/notas/clear-trash', {
                    onSuccess: () => setSelectedNotes([])
                });
            }
        });
    };

    const deleteNote = (note) => {
        if (!note?.id) return;
        Swal.fire({
            title: 'Excluir anotação?',
            text: "Esta ação não pode ser desfeita.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            confirmButtonText: 'Sim, excluir'
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('dashboard.private-notes.destroy', { privateNote: note.id }));
            }
        });
    };

    const deleteFolder = (folder) => {
        if (!folder?.id) return;
        Swal.fire({
            title: `Excluir pasta "${folder.name}"?`,
            text: "Todas as notas e subpastas serão excluídas também!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            confirmButtonText: 'Sim, excluir'
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('dashboard.private-notes.folders.destroy', { privateNoteFolder: folder.id }));
            }
        });
    };

    const [editingFolder, setEditingFolder] = useState(null);
    const folderForm = useForm({ name: '', parent_id: null, color: 'white', is_pinned: false, project_id: null });

    const openCreateFolder = () => {
        setEditingFolder(null);
        folderForm.setData({
            name: '',
            parent_id: currentFolderId,
            color: 'white',
            is_pinned: false,
            project_id: null
        });
        setIsFolderModalOpen(true);
    };

    const openEditFolder = (folder) => {
        setEditingFolder(folder);
        folderForm.setData({
            name: folder.name || '',
            parent_id: folder.parent_id,
            color: folder.color || 'white',
            is_pinned: Boolean(folder.is_pinned),
            project_id: folder.project_id || null
        });
        setIsFolderModalOpen(true);
    };

    const togglePinFolder = (folder) => {
        router.post(route('dashboard.private-notes.folders.toggle-pin', folder.id), {}, {
            preserveScroll: true,
            preserveState: true
        });
    };

    const colors = [
        { name: 'white', bg: 'bg-white', text: 'text-slate-800' },
        { name: 'rose', bg: 'bg-rose-100', text: 'text-rose-900' },
        { name: 'amber', bg: 'bg-amber-100', text: 'text-amber-900' },
        { name: 'emerald', bg: 'bg-emerald-100', text: 'text-emerald-900' },
        { name: 'sky', bg: 'bg-sky-100', text: 'text-sky-900' },
        { name: 'indigo', bg: 'bg-indigo-100', text: 'text-indigo-900' },
        { name: 'purple', bg: 'bg-purple-100', text: 'text-purple-900' },
    ];

    const allAvailableFolders = [...folders, ...trashedFolders];
    
    const currentFolder = allAvailableFolders.find(f => f.id == currentFolderId);
    
    const rawSubfolders = isTrashView
        ? trashedFolders.filter(f => {
            if (currentFolderId) return f.parent_id == currentFolderId;
            // Root trash view: show items whose parent is NOT trashed
            return !trashedFolders.some(tf => tf.id === f.parent_id);
        })
        : folders.filter(f => f.parent_id == currentFolderId);

    const subfolders = [...rawSubfolders].sort((a, b) => {
        if (a.is_pinned && !b.is_pinned) return -1;
        if (!a.is_pinned && b.is_pinned) return 1;
        return (a.name || '').localeCompare(b.name || '');
    });

    const currentNotes = isTrashView
        ? trashedNotes.filter(n => {
            if (currentFolderId) return n.folder_id == currentFolderId;
            // Root trash view: show items whose parent folder is NOT trashed
            return !trashedFolders.some(tf => tf.id === n.folder_id);
        })
        : (currentFolderId ? (currentFolder?.notes || []) : rootNotes);
    
    // Breadcrumbs logic
    const getBreadcrumbs = () => {
        const crumbs = [];
        let tempId = currentFolderId;
        while (tempId) {
            const f = allAvailableFolders.find(folder => folder.id == tempId);
            if (f) {
                crumbs.unshift(f);
                tempId = f.parent_id;
            } else {
                break;
            }
        }
        return crumbs;
    };
    const breadcrumbs = getBreadcrumbs();

    const filteredNotes = currentNotes.filter(n => (n.title?.toLowerCase().includes(searchQuery.toLowerCase()) || n.content?.toLowerCase().includes(searchQuery.toLowerCase())));

    return (
        <AuthenticatedLayout user={user}>
            <Head title="Anotações Privadas" />

            {/* ── HEADER CARD ── */}
            <div className="mb-10">
                    <div className="bg-white p-6 sm:p-8 rounded-[40px] shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 md:gap-8 transition-all hover:shadow-md">
                        <div className="flex items-center gap-6">
                            <div className={`hidden sm:flex w-20 h-20 rounded-[28px] items-center justify-center shadow-inner overflow-hidden flex-shrink-0 ${isTrashView ? 'bg-rose-50' : 'bg-indigo-50'}`}>
                                {isTrashView ? (
                                    <i className="fas fa-trash-alt text-3xl text-rose-500"></i>
                                ) : (
                                    <img src="/images/icon-logo-labhits.svg" className="w-12 h-12 object-contain" alt="LabHits" />
                                )}
                            </div>
                            <div>
                                {isTrashView ? (
                                    <h1 className="flex items-center gap-3 text-3xl font-black text-slate-800 mb-1 uppercase tracking-tighter"><i className="fas fa-sticky-note text-[#4f3af6]"></i>
                    Lixeira</h1>
                                ) : (
                                    <img src="/images/logo-labhits.svg" className="h-10 w-auto mb-2" alt="LabHits" />
                                )}
                                <p className="text-slate-400 text-sm font-medium tracking-tight leading-relaxed">{isTrashView ? 'Itens excluídos que podem ser restaurados.' : 'Organize suas ideias, suas rimas, rascunhos e inspirações em um ambiente seguro e privativo.'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                            {!isTrashView ? (
                                <>
                                    <button onClick={openCreateFolder} className="whitespace-nowrap flex-1 sm:flex-initial flex items-center justify-center px-4 sm:px-6 py-3 rounded-2xl border border-slate-200 bg-white text-slate-600 font-bold text-xs uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm"><i className="fas fa-folder-plus mr-2"></i>Nova Pasta</button>
                                    <button onClick={() => { setEditingNote(null); setNoteComments([]); setIsCommentsOpen(false); setCommentInput(''); reset(); setData('folder_id', currentFolderId); setIsChecklistMode(false); setIsNoteModalOpen(true); }} className="whitespace-nowrap flex-1 sm:flex-initial flex items-center justify-center bg-indigo-600 text-white px-4 sm:px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all"><i className="fas fa-plus mr-2"></i>Criar Nota</button>
                                </>
                            ) : (
                                (trashedNotes.length > 0 || trashedFolders.length > 0) && (
                                    <button onClick={handleEmptyTrash} className="whitespace-nowrap flex-1 sm:flex-initial flex items-center justify-center bg-rose-600 text-white px-6 sm:px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-rose-100 hover:bg-rose-700 transition-all"><i className="fas fa-trash-restore mr-2"></i>Esvaziar Lixeira</button>
                                )
                            )}
                        </div>
                    </div>
                </div>

                {/* ── BARRA DE FERRAMENTAS ── */}
                <div className="mb-4 sm:mb-6">
                    <div className="bg-white p-3 sm:p-4 rounded-[28px] sm:rounded-[32px] shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center gap-3">
                        {/* Controles de Navegação (Início, Voltar, Lixeira) */}
                        <div className="flex items-center justify-between md:justify-start gap-2 shrink-0">
                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                <button 
                                    onClick={() => { setCurrentFolderId(null); setIsTrashView(false); }} 
                                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${!currentFolderId && !isTrashView ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-indigo-50 text-indigo-400 hover:bg-indigo-100'}`} 
                                    title="Página Inicial"
                                >
                                    <i className="fas fa-home text-xs sm:text-base"></i>
                                </button>

                                {(currentFolderId || isTrashView) && (
                                    <button 
                                        onClick={() => {
                                            if (isTrashView) {
                                                setIsTrashView(false);
                                            } else if (currentFolder?.parent_id) {
                                                setCurrentFolderId(currentFolder.parent_id);
                                            } else {
                                                setCurrentFolderId(null);
                                            }
                                        }} 
                                        onDragOver={(e) => {
                                            if (!isTrashView && currentFolderId) {
                                                e.preventDefault();
                                                setDragOverFolderId('parent');
                                            }
                                        }}
                                        onDragLeave={() => setDragOverFolderId(prev => prev === 'parent' ? null : prev)}
                                        onDrop={(e) => {
                                            setDragOverFolderId(null);
                                            if (!isTrashView && currentFolderId) {
                                                handleDropOnFolder(e, currentFolder?.parent_id || null);
                                            }
                                        }}
                                        className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border transition-all shadow-sm flex items-center justify-center ${
                                            dragOverFolderId === 'parent'
                                                ? 'bg-indigo-600 text-white ring-4 ring-indigo-300 scale-105 border-indigo-600'
                                                : 'bg-white border-slate-100 text-slate-400 hover:bg-slate-50 hover:text-indigo-600'
                                        }`} 
                                        title="Voltar / Mover para o nível acima"
                                    >
                                        <i className="fas fa-arrow-left text-xs sm:text-base"></i>
                                    </button>
                                )}

                                <button 
                                    onDragOver={(e) => {
                                        e.preventDefault();
                                        setDragOverFolderId('trash');
                                    }}
                                    onDragLeave={() => setDragOverFolderId(prev => prev === 'trash' ? null : prev)}
                                    onDrop={handleDropOnTrash}
                                    onClick={() => { setIsTrashView(true); setCurrentFolderId(null); }} 
                                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${
                                        dragOverFolderId === 'trash'
                                            ? 'bg-rose-600 text-white ring-4 ring-rose-400 scale-105 shadow-lg'
                                            : isTrashView 
                                                ? 'bg-rose-600 text-white shadow-lg' 
                                                : 'bg-rose-50 text-rose-400 hover:bg-rose-100'
                                    }`} 
                                    title="Lixeira"
                                >
                                    <i className="fas fa-trash-alt text-xs sm:text-base"></i>
                                </button>
                            </div>

                            {/* Controles Mobile (Alternar Visão e Seleção) */}
                            <div className="flex md:hidden items-center gap-1.5 ml-auto shrink-0">
                                <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/60 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleSetViewMode('grid')}
                                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-400'}`}
                                        title="Exibir em Cards"
                                    >
                                        <i className="fas fa-th-large text-[11px]"></i>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSetViewMode('list')}
                                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${viewMode === 'list' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-400'}`}
                                        title="Exibir em Lista"
                                    >
                                        <i className="fas fa-list-ul text-[11px]"></i>
                                    </button>
                                </div>

                                {(filteredNotes.length > 0 || subfolders.length > 0) && (
                                    <button onClick={() => handleSelectAll(filteredNotes, subfolders)} className={`whitespace-nowrap px-3 py-2 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all shrink-0 ${((selectedNotes.length + selectedFolders.length) === (filteredNotes.length + subfolders.length) && (filteredNotes.length + subfolders.length) > 0) ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' : 'bg-slate-100 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600'}`}>
                                        {((selectedNotes.length + selectedFolders.length) === (filteredNotes.length + subfolders.length) && (filteredNotes.length + subfolders.length) > 0) ? 'Desmarcar' : 'Selecionar'}
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Campo de Pesquisa Expandido */}
                        <div className="flex-1 w-full min-w-0 relative group">
                            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 transition-colors group-focus-within:text-indigo-500 text-xs sm:text-sm"></i>
                            <input 
                                type="text" 
                                placeholder="Pesquisar..." 
                                value={searchQuery} 
                                onChange={(e) => setSearchQuery(e.target.value)} 
                                className="w-full pl-10 sm:pl-12 pr-4 sm:pr-6 py-2.5 sm:py-3 bg-slate-50 border-none rounded-2xl text-xs sm:text-sm font-bold text-slate-600 focus:ring-2 focus:ring-indigo-500/10 transition-all" 
                            />
                        </div>
                        
                        {/* Controles Desktop: Alternar Modo de Visualização (Cards / Lista) */}
                        <div className="hidden md:flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200/60 shrink-0">
                            <button
                                type="button"
                                onClick={() => handleSetViewMode('grid')}
                                className={`px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                                    viewMode === 'grid'
                                        ? 'bg-white text-indigo-600 shadow-sm'
                                        : 'text-slate-400 hover:text-slate-600'
                                }`}
                                title="Visualização em Cards"
                            >
                                <i className="fas fa-th-large text-xs"></i>
                                <span className="text-[10px]">Cards</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleSetViewMode('list')}
                                className={`px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                                    viewMode === 'list'
                                        ? 'bg-white text-indigo-600 shadow-sm'
                                        : 'text-slate-400 hover:text-slate-600'
                                }`}
                                title="Visualização em Lista"
                            >
                                <i className="fas fa-list-ul text-xs"></i>
                                <span className="text-[10px]">Lista</span>
                            </button>
                        </div>

                        {/* Botão Selecionar Tudo (Desktop) */}
                        {(filteredNotes.length > 0 || subfolders.length > 0) && (
                            <button onClick={() => handleSelectAll(filteredNotes, subfolders)} className={`hidden md:flex whitespace-nowrap px-4 py-2.5 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all shrink-0 ${((selectedNotes.length + selectedFolders.length) === (filteredNotes.length + subfolders.length) && (filteredNotes.length + subfolders.length) > 0) ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-slate-100 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600'}`}>
                                {((selectedNotes.length + selectedFolders.length) === (filteredNotes.length + subfolders.length) && (filteredNotes.length + subfolders.length) > 0) ? 'Desmarcar Tudo' : 'Selecionar Tudo'}
                            </button>
                        )}
                    </div>
                </div>

                {/* ── BREADCRUMBS DE NAVEGAÇÃO (Abaixo da Barra de Ferramentas) ── */}
                <div className="mb-6 -mt-1 sm:-mt-2 px-2 sm:px-4 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
                    <nav className="flex items-center gap-1.5 py-1 min-w-0" aria-label="Navegação em Pastas">
                        {/* Botão Início */}
                        <button 
                            type="button"
                            onClick={() => { setCurrentFolderId(null); setIsTrashView(false); }}
                            onDragOver={(e) => {
                                if (!isTrashView && currentFolderId !== null) {
                                    e.preventDefault();
                                    setDragOverFolderId('root');
                                }
                            }}
                            onDragLeave={() => setDragOverFolderId(prev => prev === 'root' ? null : prev)}
                            onDrop={(e) => {
                                setDragOverFolderId(null);
                                if (!isTrashView && currentFolderId !== null) {
                                    handleDropOnFolder(e, null);
                                }
                            }}
                            className={`flex items-center gap-1.5 text-xs font-black uppercase tracking-wider px-3.5 py-2 rounded-xl transition-all shrink-0 ${
                                dragOverFolderId === 'root'
                                    ? 'text-white bg-indigo-600 ring-4 ring-indigo-400 scale-105 shadow-md'
                                    : !currentFolderId && !isTrashView 
                                        ? 'text-indigo-600 bg-indigo-50/90 border border-indigo-100/80 shadow-xs' 
                                        : 'text-slate-500 hover:text-indigo-600 hover:bg-white bg-slate-50/80 border border-slate-100'
                            }`}
                            title="Página Inicial (Raiz)"
                        >
                            <i className="fas fa-home text-[11px] text-indigo-500"></i>
                            <span>Início</span>
                        </button>

                        {/* Indicador de Lixeira */}
                        {isTrashView && (
                            <>
                                <i className="fas fa-chevron-right text-[8px] text-slate-300 shrink-0"></i>
                                <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider px-3.5 py-2 rounded-xl text-rose-600 bg-rose-50 border border-rose-100 shadow-xs shrink-0">
                                    <i className="fas fa-trash-alt text-[10px]"></i>
                                    <span>Lixeira</span>
                                </div>
                            </>
                        )}

                        {/* Caminho das Pastas Navegadas */}
                        {!isTrashView && breadcrumbs.map((crumb, idx) => {
                            const isLast = idx === breadcrumbs.length - 1;
                            return (
                                <React.Fragment key={crumb.id}>
                                    <i className="fas fa-chevron-right text-[8px] text-slate-300 shrink-0"></i>
                                    <button 
                                        type="button"
                                        onClick={() => setCurrentFolderId(crumb.id)}
                                        onDragOver={(e) => {
                                            if (!isTrashView && !isLast) {
                                                e.preventDefault();
                                                setDragOverFolderId(crumb.id);
                                            }
                                        }}
                                        onDragLeave={() => setDragOverFolderId(prev => prev === crumb.id ? null : prev)}
                                        onDrop={(e) => {
                                            setDragOverFolderId(null);
                                            if (!isTrashView && !isLast) {
                                                handleDropOnFolder(e, crumb.id);
                                            }
                                        }}
                                        className={`flex items-center gap-1.5 text-xs font-black uppercase tracking-wider px-3.5 py-2 rounded-xl transition-all whitespace-nowrap shrink-0 ${
                                            dragOverFolderId === crumb.id
                                                ? 'text-white bg-indigo-600 ring-4 ring-indigo-400 scale-105 shadow-md'
                                                : isLast 
                                                    ? 'text-indigo-600 bg-indigo-50/90 border border-indigo-100/80 shadow-xs ring-1 ring-indigo-200/50' 
                                                    : 'text-slate-500 hover:text-indigo-600 hover:bg-white bg-slate-50/80 border border-slate-100'
                                        }`}
                                        title={`Ir para ${crumb.name}`}
                                    >
                                        <i className={`fas ${isLast ? 'fa-folder-open text-indigo-600' : 'fa-folder text-indigo-400'} text-[11px]`}></i>
                                        <span>{crumb.name}</span>
                                        {!isTrashView && (folderUnreadMap[crumb.id] || 0) > 0 && (
                                            <span className="min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center border border-white shrink-0 ml-0.5 shadow-xs" title={`${folderUnreadMap[crumb.id]} comentário(s) não lido(s)`}>
                                                {folderUnreadMap[crumb.id]}
                                            </span>
                                        )}
                                    </button>
                                </React.Fragment>
                            );
                        })}
                    </nav>

                    {/* Resumo do escopo atual */}
                    <div className="hidden sm:flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-bold text-slate-400 bg-white/80 border border-slate-100 px-3 py-1.5 rounded-xl shadow-2xs">
                            {isTrashView 
                                ? `${trashedNotes.length + trashedFolders.length} itens na lixeira`
                                : currentFolder 
                                    ? `${(currentFolder?.subfolders?.length || 0) + (currentFolder?.notes?.length || 0)} itens nesta pasta`
                                    : `${folders.length + rootNotes.length} itens no total`
                            }
                        </span>
                    </div>
                </div>

                {/* ── ACTION BAR (Floating/Contextual) ── */}
                {(selectedNotes.length > 0 || selectedFolders.length > 0) && (
                    <div className="mb-6 sm:mb-8 animate-in fade-in slide-in-from-top-4 duration-300">
                        <div className="bg-slate-900 p-4 sm:px-6 rounded-[24px] sm:rounded-[28px] shadow-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 border border-white/5 ring-1 ring-black/10">
                            <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white text-xs font-black shrink-0">
                                        {selectedNotes.length + selectedFolders.length}
                                    </div>
                                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                                        {(selectedNotes.length + selectedFolders.length) === 1 ? 'item selecionado' : 'itens selecionados'}
                                    </span>
                                </div>
                                <div className="hidden sm:block h-4 w-[1px] bg-white/10"></div>
                                <button onClick={() => { setSelectedNotes([]); setSelectedFolders([]); }} className="text-slate-400 hover:text-white text-[10px] font-bold uppercase tracking-widest transition-all px-2 py-1 rounded-lg hover:bg-white/5">Cancelar</button>
                            </div>
                            
                            <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                                {!isTrashView && (
                                    <button onClick={() => setIsMoveModalOpen(true)} className="flex-1 sm:flex-initial whitespace-nowrap px-3 sm:px-5 py-2.5 rounded-xl font-black text-[9px] sm:text-[10px] uppercase tracking-widest bg-white/10 text-white hover:bg-white/20 border border-white/10 transition-all flex items-center justify-center">
                                        <i className="fas fa-folder-open mr-1.5 sm:mr-2 text-indigo-400"></i>
                                        Mover para Pasta
                                    </button>
                                )}
                                <button 
                                    onClick={() => isTrashView ? handleBulkForceDelete() : handleBulkTrash()} 
                                    className={`flex-1 sm:flex-initial whitespace-nowrap px-3 sm:px-5 py-2.5 rounded-xl font-black text-[9px] sm:text-[10px] uppercase tracking-widest text-white shadow-lg transition-all flex items-center justify-center ${isTrashView ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                                >
                                    {isTrashView ? (
                                        <><i className="fas fa-trash-alt mr-1.5 sm:mr-2"></i>Excluir</>
                                    ) : (
                                        <><i className="fas fa-trash-alt mr-1.5 sm:mr-2"></i>Mover para Lixeira</>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── CONTENT ── */}
                <div>
                    {filteredNotes.length === 0 && subfolders.length === 0 ? (
                        <div className="py-20 text-center flex flex-col items-center justify-center">
                            <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-300 mb-4">
                                <i className="fas fa-folder-open text-2xl"></i>
                            </div>
                            <p className="text-sm font-bold text-slate-400">
                                {searchQuery ? 'Nenhum resultado encontrado para a pesquisa.' : (isTrashView ? 'A lixeira está vazia.' : 'Nenhuma anotação ou pasta por aqui.')}
                            </p>
                        </div>
                    ) : viewMode === 'grid' ? (
                        /* ── MODO CARDS (GRID) ── */
                        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-8 space-y-8">
                            {subfolders.map(folder => (
                                <div 
                                    key={folder.id} 
                                    onClick={() => { setCurrentFolderId(folder.id); setSearchQuery(''); }}
                                    draggable={!isTrashView && folder.is_owner !== false}
                                    onDragStart={(e) => {
                                        e.stopPropagation();
                                        const idsToMove = (selectedFolders.includes(folder.id) && selectedFolders.length > 1)
                                            ? selectedFolders
                                            : [folder.id];
                                        e.dataTransfer.setData('folderIds', JSON.stringify(idsToMove));
                                        e.dataTransfer.setData('folderId', String(folder.id));
                                        e.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onDragOver={(e) => {
                                        if (!isTrashView) {
                                            e.preventDefault();
                                            setDragOverFolderId(folder.id);
                                        }
                                    }}
                                    onDragLeave={() => {
                                        setDragOverFolderId(prev => prev === folder.id ? null : prev);
                                    }}
                                    onDrop={(e) => {
                                        setDragOverFolderId(null);
                                        if (!isTrashView) handleDropOnFolder(e, folder.id);
                                    }}
                                    className={`break-inside-avoid relative group rounded-[32px] border transition-all cursor-pointer select-none hover:shadow-2xl p-6 flex flex-col items-center justify-center min-h-[170px] text-center ${
                                        isTrashView ? 'grayscale opacity-60' : ''
                                    } ${
                                        selectedFolders.includes(folder.id) ? 'ring-4 ring-indigo-600/20 !border-indigo-600' : ''
                                    } ${
                                        dragOverFolderId === folder.id 
                                            ? 'ring-4 ring-indigo-500 bg-indigo-50/80 !border-indigo-500 scale-[1.03] shadow-2xl' 
                                            : 'border-slate-100 bg-white'
                                    }`}
                                >
                                    {/* Overlay Visual de Drop */}
                                    {dragOverFolderId === folder.id && (
                                        <div className="absolute inset-0 z-40 rounded-[32px] bg-indigo-600/10 border-2 border-dashed border-indigo-500 flex flex-col items-center justify-center pointer-events-none backdrop-blur-[1px] animate-in fade-in duration-150">
                                            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30 scale-110 animate-bounce">
                                                <i className="fas fa-arrow-down text-lg"></i>
                                            </div>
                                            <span className="text-[11px] font-black text-indigo-700 uppercase tracking-widest mt-2 bg-white/95 px-3 py-1 rounded-full shadow-xs">
                                                Soltar aqui
                                            </span>
                                        </div>
                                    )}

                                    {/* Checkbox for Selection - apenas se for o proprietário */}
                                    {folder.is_owner !== false && (
                                        <div 
                                            draggable={false}
                                            onDragStart={(e) => e.stopPropagation()}
                                            onClick={(e) => { e.stopPropagation(); toggleSelectFolder(folder.id); }} 
                                            className={`absolute top-4 left-4 w-7 h-7 rounded-lg flex items-center justify-center transition-all z-30 border-2 ${selectedFolders.includes(folder.id) ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white/50 border-slate-100 text-transparent group-hover:text-slate-200 group-hover:bg-white'}`}
                                        >
                                            <i className="fas fa-check text-[8px]"></i>
                                        </div>
                                    )}

                                    {/* Pinned Folder Badge */}
                                    {!!folder.is_pinned && (
                                        <div className={`absolute top-4 ${folder.is_owner !== false ? 'left-13' : 'left-4'} w-7 h-7 bg-indigo-600 text-white rounded-lg flex items-center justify-center shadow-xs z-20`} title="Pasta Fixada no Início">
                                            <i className="fas fa-thumbtack text-[9px]"></i>
                                        </div>
                                    )}

                                    {/* Folder Icon */}
                                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-2 transition-all relative ${isTrashView ? 'bg-slate-100 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600' : 'bg-indigo-50 text-indigo-500 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white group-hover:rotate-6'}`}>
                                        <i className="fas fa-folder text-3xl"></i>
                                        {!isTrashView && (folderUnreadMap[folder.id] || 0) > 0 && (
                                            <span 
                                                className="absolute -top-2 -right-2 min-w-[22px] h-[22px] px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-black flex items-center justify-center shadow-lg shadow-rose-500/40 border-2 border-white ring-2 ring-rose-200 z-30 animate-in zoom-in-75 duration-200"
                                                title={`${folderUnreadMap[folder.id]} chat(s) não lido(s) nesta pasta e subpastas`}
                                            >
                                                {folderUnreadMap[folder.id]}
                                            </span>
                                        )}
                                    </div>

                                    {/* Logo do projeto abaixo do ícone da pasta na visão cards */}
                                    {folder.project && (
                                        <div className="mb-2 flex items-center justify-center" title={`Projeto: ${folder.project.name}`}>
                                            <img 
                                                src={folder.project.logo_url || '/images/logocompositortop.svg'} 
                                                alt={folder.project.name} 
                                                className="h-5 max-w-[85px] object-contain drop-shadow-xs" 
                                                onError={(e) => { e.target.src = '/images/logocompositortop.svg'; }}
                                            />
                                        </div>
                                    )}

                                    <h4 className="font-black text-slate-800 truncate w-full px-2 uppercase tracking-widest text-sm">{folder.name}</h4>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-1">
                                        {isTrashView ? (folder.notes_count + folder.subfolders_count) : (folder.subfolders?.length + folder.notes?.length || 0)} Itens
                                    </span>

                                    {/* Pill com contador recursivo de mensagens não lidas */}
                                    {!isTrashView && (folderUnreadMap[folder.id] || 0) > 0 && (
                                        <div 
                                            className="mt-2.5 flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-600 text-[10px] font-black uppercase tracking-wider shadow-xs" 
                                            title={`${folderUnreadMap[folder.id]} mensagem(ns) de chat não lida(s) nesta pasta e subpastas`}
                                        >
                                            <i className="fas fa-comment-dots text-[11px] animate-pulse"></i>
                                            <span>{folderUnreadMap[folder.id]} {folderUnreadMap[folder.id] === 1 ? 'não lido' : 'não lidos'}</span>
                                        </div>
                                    )}
                                    
                                    {isTrashView ? (
                                        <>
                                            <div className="mt-3 flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-rose-500 bg-rose-50 px-3 py-1.5 rounded-full">
                                                <i className="fas fa-clock"></i>
                                                {new Date(folder.deleted_at).toLocaleDateString('pt-BR')}
                                            </div>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); handleRestoreItem(folder, 'folder'); }}
                                                className="mt-4 opacity-0 group-hover:opacity-100 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200"
                                            >
                                                <i className="fas fa-trash-restore mr-2"></i>Restaurar
                                            </button>
                                        </>
                                    ) : (
                                        <div className="absolute top-4 right-4 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all z-20">
                                            {/* Fixar Pasta no Topo */}
                                            {(folder.is_owner !== false || userIsAdmin) && (
                                                <button 
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); togglePinFolder(folder); }} 
                                                    className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border transition-all ${folder.is_pinned ? 'bg-indigo-50 text-indigo-600 border-indigo-200' : 'bg-white text-slate-400 border-slate-100 hover:text-indigo-600 hover:bg-indigo-50'}`}
                                                    title={folder.is_pinned ? "Desafixar Pasta" : "Fixar Pasta no Topo"}
                                                >
                                                    <i className="fas fa-thumbtack text-xs"></i>
                                                </button>
                                            )}

                                            {/* Editar Pasta */}
                                            {(folder.is_owner !== false || userIsAdmin) && (
                                                <button 
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); openEditFolder(folder); }} 
                                                    className="w-8 h-8 rounded-full bg-white text-slate-400 flex items-center justify-center hover:text-indigo-600 hover:bg-indigo-50 shadow-sm border border-slate-100"
                                                    title="Editar Pasta"
                                                >
                                                    <i className="fas fa-pen text-xs"></i>
                                                </button>
                                            )}

                                            {/* Excluir Pasta (apenas proprietário) */}
                                            {folder.is_owner !== false && (
                                                <button 
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); deleteFolder(folder); }} 
                                                    className="w-8 h-8 rounded-full bg-white text-rose-400 flex items-center justify-center hover:bg-rose-500 hover:text-white shadow-sm border border-slate-100"
                                                    title="Excluir Pasta"
                                                >
                                                    <i className="fas fa-trash text-xs"></i>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}

                            {/* Render Notes */}
                            {filteredNotes.map(note => (
                                <div 
                                    key={note.id} 
                                    draggable={!isTrashView}
                                    onDragStart={(e) => {
                                        const idsToMove = (selectedNotes.includes(note.id) && selectedNotes.length > 1)
                                            ? selectedNotes
                                            : [note.id];
                                        e.dataTransfer.setData('noteIds', JSON.stringify(idsToMove));
                                        e.dataTransfer.setData('noteId', String(note.id));
                                        e.dataTransfer.effectAllowed = 'move';
                                    }}
                                    onClick={() => openEditNote(note)} 
                                    className={`break-inside-avoid relative group rounded-[32px] border transition-all cursor-pointer hover:shadow-2xl p-6 ${colors.find(c => c.name === note.color)?.bg || 'bg-white'} ${colors.find(c => c.name === note.color)?.border || 'border-slate-100'} ${selectedNotes.includes(note.id) ? 'ring-4 ring-indigo-600/20 !border-indigo-600' : ''}`}
                                >
                                    {/* Checkbox for Selection - apenas notas do proprietário podem ser selecionadas para exclusão */}
                                    {note.is_owner !== false && (
                                        <div onClick={(e) => { e.stopPropagation(); toggleSelectNote(note.id); }} className={`absolute top-4 left-4 w-7 h-7 rounded-lg flex items-center justify-center transition-all z-30 border-2 ${selectedNotes.includes(note.id) ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white/50 border-slate-100 text-transparent group-hover:text-slate-200 group-hover:bg-white'}`}>
                                            <i className="fas fa-check text-[8px]"></i>
                                        </div>
                                    )}

                                    {!isTrashView && (
                                        <div className="absolute top-4 right-4 flex items-center gap-2 z-20">
                                            {/* Botão de Compartilhar (visível para o proprietário) */}
                                            {note.is_owner !== false && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => { e.stopPropagation(); openShareModal(note); }}
                                                    className="w-8 h-8 rounded-full bg-white text-slate-400 flex items-center justify-center hover:text-indigo-600 hover:bg-indigo-50 shadow-sm border border-slate-100 opacity-0 group-hover:opacity-100 transition-all"
                                                    title="Compartilhar Nota"
                                                >
                                                    <i className="fas fa-share-nodes text-xs"></i>
                                                </button>
                                            )}

                                            {/* Star / Favorite button */}
                                            <button 
                                                type="button" 
                                                onClick={(e) => { e.stopPropagation(); toggleImportantDirectly(note); }} 
                                                className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm border transition-all ${note.is_important ? 'bg-amber-100 text-amber-500 border-amber-200 hover:bg-amber-200 hover:text-amber-600' : 'bg-white text-slate-400 border-slate-100 hover:text-amber-400 opacity-0 group-hover:opacity-100'}`} 
                                                title={note.is_important ? "Remover de Importantes" : "Marcar como Importante"}
                                            >
                                                <i className="fas fa-star text-xs"></i>
                                            </button>

                                            {/* Pinned Badge */}
                                            {!!note.is_pinned && (
                                                <div className="w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-md border-2 border-white" title="Nota Fixada">
                                                    <i className="fas fa-thumbtack text-[10px]"></i>
                                                </div>
                                            )}

                                            {/* Fullscreen Edit Button */}
                                            <button 
                                                type="button" 
                                                onClick={(e) => { e.stopPropagation(); openEditNote(note); setIsFullscreen(true); }} 
                                                className="w-8 h-8 rounded-full bg-white text-slate-400 flex items-center justify-center hover:text-indigo-600 shadow-sm border border-slate-100 opacity-0 group-hover:opacity-100 transition-all" 
                                                title="Editar em Tela Cheia"
                                            >
                                                <i className="fas fa-expand-alt text-xs"></i>
                                            </button>
                                        </div>
                                    )}

                                    {/* Data de criação com ícone adequado e Logo do Projeto */}
                                    <div className="flex items-center justify-between gap-2 mt-8 mb-2">
                                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400" title={`Criada em ${new Date(note.created_at).toLocaleString('pt-BR')}`}>
                                            <i className="far fa-calendar-alt text-[11px] text-slate-400"></i>
                                            <span>{new Date(note.created_at).toLocaleDateString('pt-BR')}</span>
                                        </div>

                                        {(note.project || note.is_owner === false) && (
                                            <div className="flex items-center shrink-0" title={`Projeto: ${note.project?.name || 'Compositor Top'}`}>
                                                <img 
                                                    src={note.project?.logo_url || '/images/logocompositortop.svg'} 
                                                    alt={note.project?.name || 'Projeto'} 
                                                    className="h-4 sm:h-5 max-w-[75px] object-contain drop-shadow-xs" 
                                                    onError={(e) => { e.target.src = '/images/logocompositortop.svg'; }}
                                                />
                                            </div>
                                        )}
                                    </div>

                                    <h4 className="font-black text-slate-800 mb-2 truncate text-lg">{note.title || 'Sem Título'}</h4>
                                    <div className="text-slate-600 text-sm line-clamp-3 leading-relaxed">{note.content}</div>

                                    {/* Rodapé da Nota: Exibição de Colaboradores e Avatares */}
                                    {!isTrashView && (
                                        <>
                                            {/* Caso 1: Proprietário vendo a nota compartilhada com outros usuários */}
                                            {note.is_owner !== false && note.shares && note.shares.length > 0 && (
                                                <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0" title={`Compartilhado com ${note.shares.length} colaborador(es)`}>
                                                        <div className="flex -space-x-2 overflow-hidden py-0.5 shrink-0">
                                                            {note.shares.slice(0, 3).map(share => (
                                                                <div key={share.id} className="relative group/avatar" title={`${share.user?.name || 'Colaborador'} (${share.can_edit ? 'Pode editar' : 'Somente leitura'})`}>
                                                                    <UserAvatar user={share.user} size="w-7 h-7" textSize="text-[9px]" />
                                                                    {!share.can_edit && (
                                                                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-amber-500 text-white rounded-full flex items-center justify-center text-[7px] border border-white" title="Somente leitura">
                                                                            <i className="fas fa-lock"></i>
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            ))}
                                                            {note.shares.length > 3 && (
                                                                <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 font-black text-[9px] flex items-center justify-center ring-2 ring-white shrink-0">
                                                                    +{note.shares.length - 3}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <span className="text-[10px] font-bold text-slate-400 truncate">
                                                            {note.shares.length === 1 ? '1 compartilhado' : `${note.shares.length} compartilhados`}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        {getNoteUnreadCount(note) > 0 ? (
                                                            <span 
                                                                onClick={(e) => { e.stopPropagation(); openEditNote(note, true); }}
                                                                className="flex items-center gap-1 text-[10px] font-black text-white bg-rose-600 hover:bg-rose-700 border border-rose-500 px-2 py-0.5 rounded-lg shadow-sm animate-pulse hover:scale-105 transition-all cursor-pointer" 
                                                                title={`${getNoteUnreadCount(note)} comentário(s) não lido(s). Clique para abrir o chat.`}
                                                            >
                                                                <i className="fas fa-comment-dots text-[9px]"></i>
                                                                {getNoteUnreadCount(note)}
                                                            </span>
                                                        ) : note.comments?.length > 0 ? (
                                                            <span 
                                                                onClick={(e) => { e.stopPropagation(); openEditNote(note, true); }}
                                                                className="flex items-center gap-1 text-[10px] font-black text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100/90 px-1.5 py-0.5 rounded-lg transition-all cursor-pointer" 
                                                                title={`${note.comments.length} comentário(s). Clique para abrir o chat.`}
                                                            >
                                                                <i className="fas fa-comments text-[9px]"></i>
                                                                {note.comments.length}
                                                            </span>
                                                        ) : null}
                                                        <button
                                                            type="button"
                                                            onClick={(e) => { e.stopPropagation(); openShareModal(note); }}
                                                            className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white flex items-center justify-center text-xs transition-all opacity-0 group-hover:opacity-100 shrink-0"
                                                            title="Gerenciar compartilhamento"
                                                        >
                                                            <i className="fas fa-user-plus text-[10px]"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Caso 2: Nota recebida por compartilhamento (usuário não é o proprietário) */}
                                            {note.is_owner === false && (
                                                <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0" title={`Compartilhado por ${note.user?.nome_artistico || note.user?.name || 'Autor'}`}>
                                                        <UserAvatar user={note.user} size="w-7 h-7" textSize="text-[9px]" />
                                                        <div className="truncate">
                                                            <span className="text-[10px] font-bold text-slate-500 truncate block">
                                                                {note.user?.nome_artistico || note.user?.name || 'Autor'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-1.5 shrink-0">
                                                        {getNoteUnreadCount(note) > 0 ? (
                                                            <span 
                                                                onClick={(e) => { e.stopPropagation(); openEditNote(note, true); }}
                                                                className="flex items-center gap-1 text-[10px] font-black text-white bg-rose-600 hover:bg-rose-700 border border-rose-500 px-2 py-0.5 rounded-lg shadow-sm animate-pulse hover:scale-105 transition-all cursor-pointer" 
                                                                title={`${getNoteUnreadCount(note)} comentário(s) não lido(s). Clique para abrir o chat.`}
                                                            >
                                                                <i className="fas fa-comment-dots text-[9px]"></i>
                                                                {getNoteUnreadCount(note)}
                                                            </span>
                                                        ) : note.comments?.length > 0 ? (
                                                            <span 
                                                                onClick={(e) => { e.stopPropagation(); openEditNote(note, true); }}
                                                                className="flex items-center gap-1 text-[10px] font-black text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100/90 px-1.5 py-0.5 rounded-lg transition-all cursor-pointer" 
                                                                title={`${note.comments.length} comentário(s). Clique para abrir o chat.`}
                                                            >
                                                                <i className="fas fa-comments text-[9px]"></i>
                                                                {note.comments.length}
                                                            </span>
                                                        ) : null}
                                                        {!note.can_edit ? (
                                                            <span className="text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200/80 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs" title="Modo somente leitura (edição desabilitada)">
                                                                <i className="fas fa-lock text-[8px]"></i> Leitura
                                                            </span>
                                                        ) : (
                                                            <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200/80 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs" title="Você tem permissão para editar esta nota">
                                                                <i className="fas fa-edit text-[8px]"></i> Editor
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}

                                    {isTrashView && (
                                        <div className="mt-6 flex flex-col items-center gap-3">
                                            <div className="text-[9px] font-black uppercase tracking-widest text-rose-400 flex items-center gap-1">
                                                <i className="fas fa-clock"></i> 
                                                {new Date(note.deleted_at).toLocaleDateString()}
                                            </div>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); handleRestoreItem(note, 'note'); }}
                                                className="px-6 py-2.5 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 w-full"
                                            >
                                                <i className="fas fa-trash-restore mr-2"></i>Restaurar
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        /* ── MODO LISTA ── */
                        <div className="flex flex-col gap-2.5 w-full">
                            {/* Pastas em Lista */}
                            {subfolders.length > 0 && (
                                <div className="flex flex-col gap-2 mb-3">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">
                                        Pastas ({subfolders.length})
                                    </span>
                                    <div className="flex flex-col gap-2">
                                        {subfolders.map(folder => (
                                            <div 
                                                key={folder.id} 
                                                onClick={() => { setCurrentFolderId(folder.id); setSearchQuery(''); }}
                                                draggable={!isTrashView && folder.is_owner !== false}
                                                onDragStart={(e) => {
                                                    e.stopPropagation();
                                                    const idsToMove = (selectedFolders.includes(folder.id) && selectedFolders.length > 1)
                                                        ? selectedFolders
                                                        : [folder.id];
                                                    e.dataTransfer.setData('folderIds', JSON.stringify(idsToMove));
                                                    e.dataTransfer.setData('folderId', String(folder.id));
                                                    e.dataTransfer.effectAllowed = 'move';
                                                }}
                                                onDragOver={(e) => {
                                                    if (!isTrashView) {
                                                        e.preventDefault();
                                                        setDragOverFolderId(folder.id);
                                                    }
                                                }}
                                                onDragLeave={() => {
                                                    setDragOverFolderId(prev => prev === folder.id ? null : prev);
                                                }}
                                                onDrop={(e) => {
                                                    setDragOverFolderId(null);
                                                    if (!isTrashView) handleDropOnFolder(e, folder.id);
                                                }}
                                                className={`relative group rounded-2xl border transition-all cursor-pointer hover:shadow-md p-3.5 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 select-none ${
                                                    isTrashView ? 'grayscale opacity-60' : ''
                                                } ${
                                                    selectedFolders.includes(folder.id) ? 'ring-2 ring-indigo-600/30 !border-indigo-600 bg-indigo-50/20' : ''
                                                } ${
                                                    dragOverFolderId === folder.id 
                                                        ? 'ring-2 ring-indigo-500 bg-indigo-50/80 !border-indigo-500 scale-[1.01] shadow-md' 
                                                        : 'border-slate-100 bg-white hover:border-indigo-200'
                                                }`}
                                            >
                                                {/* Overlay Visual de Drop em Lista */}
                                                {dragOverFolderId === folder.id && (
                                                    <div className="absolute inset-0 z-40 rounded-2xl bg-indigo-600/10 border-2 border-dashed border-indigo-500 flex items-center justify-center pointer-events-none backdrop-blur-[1px] animate-in fade-in duration-150">
                                                        <span className="text-xs font-black text-indigo-700 uppercase tracking-widest bg-white/95 px-3 py-1 rounded-full shadow-xs flex items-center gap-2">
                                                            <i className="fas fa-arrow-down text-indigo-600"></i>
                                                            Soltar dentro de {folder.name}
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                                                    {/* Checkbox (apenas proprietário) */}
                                                    {folder.is_owner !== false ? (
                                                        <div 
                                                            draggable={false}
                                                            onDragStart={(e) => e.stopPropagation()}
                                                            onClick={(e) => { e.stopPropagation(); toggleSelectFolder(folder.id); }} 
                                                            className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all shrink-0 border-2 ${selectedFolders.includes(folder.id) ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs' : 'bg-white border-slate-200 text-transparent group-hover:border-indigo-400'}`}
                                                        >
                                                            <i className="fas fa-check text-[8px] font-black"></i>
                                                        </div>
                                                    ) : (
                                                        <div className="w-6 h-6 shrink-0 flex items-center justify-center" title="Pasta Compartilhada">
                                                            <i className="fas fa-folder-open text-xs text-indigo-400"></i>
                                                        </div>
                                                    )}

                                                    {/* Pinned Badge */}
                                                    {!!folder.is_pinned && (
                                                        <div className="w-6 h-6 bg-indigo-600 text-white rounded-lg flex items-center justify-center shrink-0 shadow-xs" title="Pasta Fixada no Início">
                                                            <i className="fas fa-thumbtack text-[8px]"></i>
                                                        </div>
                                                    )}

                                                    {/* Folder Icon */}
                                                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform relative ${isTrashView ? 'bg-slate-100 text-slate-400' : 'bg-indigo-50 text-indigo-500 group-hover:scale-105 group-hover:bg-indigo-600 group-hover:text-white'}`}>
                                                        <i className="fas fa-folder text-sm sm:text-base"></i>
                                                        {!isTrashView && (folderUnreadMap[folder.id] || 0) > 0 && (
                                                            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center shadow-md border-2 border-white ring-1 ring-rose-200 z-20">
                                                                {folderUnreadMap[folder.id]}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Ao lado do ícone da pasta na visão lista a logo do projeto deve ser carregada */}
                                                    {folder.project && (
                                                        <div className="shrink-0 flex items-center justify-center px-1" title={`Projeto: ${folder.project.name}`}>
                                                            <img 
                                                                src={folder.project.logo_url || '/images/logocompositortop.svg'} 
                                                                alt={folder.project.name} 
                                                                className="h-5 max-w-[70px] object-contain drop-shadow-xs" 
                                                                onError={(e) => { e.target.src = '/images/logocompositortop.svg'; }}
                                                            />
                                                        </div>
                                                    )}

                                                    {/* Folder Info */}
                                                    <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <h4 className="font-black text-slate-800 truncate text-xs sm:text-sm uppercase tracking-wider group-hover:text-indigo-600 transition-colors">
                                                                {folder.name}
                                                            </h4>
                                                            {!isTrashView && (folderUnreadMap[folder.id] || 0) > 0 && (
                                                                <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-rose-50 border border-rose-200 text-rose-600 px-2 py-0.5 rounded-full shrink-0 shadow-xs" title={`${folderUnreadMap[folder.id]} comentário(s) não lido(s)`}>
                                                                    <i className="fas fa-comment-dots text-[8px] animate-pulse"></i>
                                                                    {folderUnreadMap[folder.id]} {folderUnreadMap[folder.id] === 1 ? 'não lido' : 'não lidos'}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                                                            {isTrashView ? (folder.notes_count + folder.subfolders_count) : (folder.subfolders?.length + folder.notes?.length || 0)} Itens
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Actions */}
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    {isTrashView ? (
                                                        <>
                                                            <div className="hidden sm:flex items-center gap-1.5 text-[8px] font-black uppercase tracking-widest text-rose-500 bg-rose-50 px-2.5 py-1 rounded-full">
                                                                <i className="fas fa-clock"></i>
                                                                {new Date(folder.deleted_at).toLocaleDateString('pt-BR')}
                                                            </div>
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); handleRestoreItem(folder, 'folder'); }}
                                                                className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-indigo-700 transition-all shadow-xs flex items-center gap-1.5"
                                                            >
                                                                <i className="fas fa-trash-restore text-[10px]"></i>
                                                                <span className="hidden sm:inline">Restaurar</span>
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            {/* Fixar Pasta */}
                                                            {(folder.is_owner !== false || userIsAdmin) && (
                                                                <button 
                                                                    type="button"
                                                                    onClick={(e) => { e.stopPropagation(); togglePinFolder(folder); }} 
                                                                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all ${folder.is_pinned ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 opacity-0 group-hover:opacity-100'}`}
                                                                    title={folder.is_pinned ? "Desafixar Pasta" : "Fixar Pasta no Topo"}
                                                                >
                                                                    <i className="fas fa-thumbtack text-xs"></i>
                                                                </button>
                                                            )}

                                                            {/* Editar Pasta */}
                                                            {(folder.is_owner !== false || userIsAdmin) && (
                                                                <button 
                                                                    type="button"
                                                                    onClick={(e) => { e.stopPropagation(); openEditFolder(folder); }} 
                                                                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
                                                                    title="Editar Pasta"
                                                                >
                                                                    <i className="fas fa-pen text-xs"></i>
                                                                </button>
                                                            )}

                                                            {/* Excluir Pasta (apenas proprietário) */}
                                                            {folder.is_owner !== false && (
                                                                <button 
                                                                    onClick={(e) => { e.stopPropagation(); deleteFolder(folder); }} 
                                                                    className="w-8 h-8 rounded-xl bg-slate-50 text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
                                                                    title="Excluir Pasta"
                                                                >
                                                                    <i className="fas fa-trash text-xs"></i>
                                                                </button>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Anotações em Lista */}
                            {filteredNotes.length > 0 && (
                                <div className="flex flex-col gap-2">
                                    {subfolders.length > 0 && (
                                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1 mt-1">
                                            Anotações ({filteredNotes.length})
                                        </span>
                                    )}
                                    <div className="flex flex-col gap-2">
                                        {filteredNotes.map(note => (
                                            <div 
                                                key={note.id} 
                                                draggable={!isTrashView}
                                                onDragStart={(e) => {
                                                    const idsToMove = (selectedNotes.includes(note.id) && selectedNotes.length > 1)
                                                        ? selectedNotes
                                                        : [note.id];
                                                    e.dataTransfer.setData('noteIds', JSON.stringify(idsToMove));
                                                    e.dataTransfer.setData('noteId', String(note.id));
                                                    e.dataTransfer.effectAllowed = 'move';
                                                }}
                                                onClick={() => openEditNote(note)} 
                                                className={`group rounded-2xl border transition-all cursor-pointer hover:shadow-md p-3.5 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 select-none ${colors.find(c => c.name === note.color)?.bg || 'bg-white'} ${colors.find(c => c.name === note.color)?.border || 'border-slate-100'} ${selectedNotes.includes(note.id) ? 'ring-2 ring-indigo-600/30 !border-indigo-600' : ''}`}
                                            >
                                                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                                                    {/* Checkbox for Selection (apenas notas do proprietário) */}
                                                    {note.is_owner !== false ? (
                                                        <div 
                                                            onClick={(e) => { e.stopPropagation(); toggleSelectNote(note.id); }} 
                                                            className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all shrink-0 border-2 ${selectedNotes.includes(note.id) ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs' : 'bg-white border-slate-200 text-transparent group-hover:border-indigo-400'}`}
                                                        >
                                                            <i className="fas fa-check text-[8px] font-black"></i>
                                                        </div>
                                                    ) : (
                                                        <div className="w-6 h-6 shrink-0 flex items-center justify-center" title="Nota compartilhada">
                                                            <i className="fas fa-user-friends text-xs text-indigo-400"></i>
                                                        </div>
                                                    )}

                                                    {/* Pinned Icon */}
                                                    {!!note.is_pinned && (
                                                        <div className="w-6 h-6 bg-indigo-600 text-white rounded-lg flex items-center justify-center shrink-0 shadow-xs" title="Nota Fixada">
                                                            <i className="fas fa-thumbtack text-[8px]"></i>
                                                        </div>
                                                    )}

                                                    {/* Note Title, Date, Project & Content Preview */}
                                                    <div className="min-w-0 flex-1 flex flex-col md:flex-row md:items-center gap-1 md:gap-4">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <h4 className="font-black text-slate-800 truncate text-xs sm:text-sm group-hover:text-indigo-600 transition-colors">
                                                                {note.title || 'Sem Título'}
                                                            </h4>
                                                            {note.attachments?.length > 0 && (
                                                                <span className="flex items-center gap-1 text-[9px] font-bold text-slate-400 bg-black/5 px-1.5 py-0.5 rounded-md shrink-0" title={`${note.attachments.length} anexo(s)`}>
                                                                    <i className="fas fa-paperclip text-[8px]"></i>
                                                                    {note.attachments.length}
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Data de Criação da Nota */}
                                                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 shrink-0" title={`Criada em ${new Date(note.created_at).toLocaleString('pt-BR')}`}>
                                                            <i className="far fa-calendar-alt text-[9px] text-slate-400"></i>
                                                            {new Date(note.created_at).toLocaleDateString('pt-BR')}
                                                        </span>

                                                        {/* Logo do Projeto */}
                                                        {(note.project || note.is_owner === false) && (
                                                            <div className="shrink-0 flex items-center justify-center px-1" title={`Projeto: ${note.project?.name || 'Compositor Top'}`}>
                                                                <img 
                                                                    src={note.project?.logo_url || '/images/logocompositortop.svg'} 
                                                                    alt={note.project?.name || 'Projeto'} 
                                                                    className="h-4 max-w-[65px] object-contain drop-shadow-xs" 
                                                                    onError={(e) => { e.target.src = '/images/logocompositortop.svg'; }}
                                                                />
                                                            </div>
                                                        )}

                                                        <p className="text-slate-500 text-xs truncate max-w-md hidden md:block">
                                                            {note.content || 'Sem conteúdo.'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Right Info: Collaborators / Badges / Star / Actions */}
                                                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                                                    {!isTrashView && (
                                                        <>
                                                            {/* Case 1: Owner note shared with others */}
                                                            {note.is_owner !== false && note.shares && note.shares.length > 0 && (
                                                                <div className="hidden sm:flex -space-x-1.5 overflow-hidden py-0.5 shrink-0" title={`Compartilhado com ${note.shares.length} colaborador(es)`}>
                                                                    {note.shares.slice(0, 3).map(share => (
                                                                        <div key={share.id} className="relative">
                                                                            <UserAvatar user={share.user} size="w-6 h-6" textSize="text-[8px]" />
                                                                        </div>
                                                                    ))}
                                                                    {note.shares.length > 3 && (
                                                                        <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 font-black text-[8px] flex items-center justify-center ring-2 ring-white shrink-0">
                                                                            +{note.shares.length - 3}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}

                                                            {/* Case 2: Note received from someone else */}
                                                            {note.is_owner === false && (
                                                                <div className="flex items-center gap-1.5 shrink-0">
                                                                    <UserAvatar user={note.user} size="w-6 h-6" textSize="text-[8px]" />
                                                                    <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${note.can_edit ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-amber-100 text-amber-800 border border-amber-200'}`}>
                                                                        {note.can_edit ? 'Editor' : 'Leitura'}
                                                                    </span>
                                                                </div>
                                                            )}

                                                            {/* Comment count badge / Unread badge */}
                                                            {getNoteUnreadCount(note) > 0 ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => { e.stopPropagation(); openEditNote(note, true); }}
                                                                    className="flex items-center gap-1.5 text-[10px] font-black text-white bg-rose-600 hover:bg-rose-700 border border-rose-500 px-2.5 py-1 rounded-xl shadow-sm animate-pulse shrink-0 transition-all hover:scale-105" 
                                                                    title={`${getNoteUnreadCount(note)} comentário(s) não lido(s). Clique para abrir o chat.`}
                                                                >
                                                                    <i className="fas fa-comment-dots text-[10px]"></i>
                                                                    <span>{getNoteUnreadCount(note)}</span>
                                                                </button>
                                                            ) : note.comments?.length > 0 ? (
                                                                <span className="flex items-center gap-1 text-[10px] font-black text-indigo-600 bg-indigo-50 border border-indigo-100/90 px-2 py-1 rounded-xl shrink-0" title={`${note.comments.length} comentário(s)`}>
                                                                    <i className="fas fa-comments text-[9px]"></i>
                                                                    <span>{note.comments.length}</span>
                                                                </span>
                                                            ) : null}

                                                            {/* Star / Favorite button */}
                                                            <button 
                                                                type="button" 
                                                                onClick={(e) => { e.stopPropagation(); toggleImportantDirectly(note); }} 
                                                                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-all ${note.is_important ? 'bg-amber-100 text-amber-500 shadow-xs' : 'bg-slate-100/60 text-slate-300 hover:text-amber-400 hover:bg-amber-50'}`} 
                                                                title={note.is_important ? "Remover de Importantes" : "Marcar como Importante"}
                                                            >
                                                                <i className="fas fa-star text-xs"></i>
                                                            </button>

                                                            {/* Share button (owner) */}
                                                            {note.is_owner !== false && (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => { e.stopPropagation(); openShareModal(note); }}
                                                                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100/60 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100"
                                                                    title="Compartilhar Nota"
                                                                >
                                                                    <i className="fas fa-share-nodes text-xs"></i>
                                                                </button>
                                                            )}

                                                            {/* Fullscreen edit button */}
                                                            <button 
                                                                type="button" 
                                                                onClick={(e) => { e.stopPropagation(); openEditNote(note); setIsFullscreen(true); }} 
                                                                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100/60 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 hidden sm:flex" 
                                                                title="Editar em Tela Cheia"
                                                            >
                                                                <i className="fas fa-expand-alt text-xs"></i>
                                                            </button>
                                                        </>
                                                    )}

                                                    {isTrashView && (
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[9px] font-black uppercase text-rose-400 hidden sm:inline">
                                                                {new Date(note.deleted_at).toLocaleDateString()}
                                                            </span>
                                                            <button 
                                                                type="button"
                                                                onClick={(e) => { e.stopPropagation(); handleRestoreItem(note, 'note'); }}
                                                                className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-indigo-700 transition-all shadow-xs flex items-center gap-1.5"
                                                            >
                                                                <i className="fas fa-trash-restore text-[10px]"></i>
                                                                <span className="hidden sm:inline">Restaurar</span>
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

            {/* ── MODAL NOTA ── */}
            {isNoteModalOpen && (
                <div className={`fixed inset-0 flex flex-col ${isFullscreen ? 'p-0 z-[100000]' : 'p-3 sm:p-6 z-[9999]'} items-center justify-center overflow-hidden`} style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: isFullscreen ? 100000 : 9999 }}>
                    {!isFullscreen && <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => { setIsNoteModalOpen(false); setIsFullscreen(false); }}></div>}
                    <div className={`relative w-full ${isFullscreen ? 'max-w-full h-full rounded-none' : (isCommentsOpen && isNoteShared ? 'max-w-5xl lg:max-w-6xl' : 'max-w-4xl') + ' h-[92vh] sm:h-auto sm:max-h-[90vh] rounded-[32px] sm:rounded-[48px]'} bg-white shadow-2xl overflow-hidden transition-all duration-500 transform ${colors.find(c => c.name === data.color)?.bg} flex flex-col`}>
                        <form onPaste={handlePaste} onSubmit={e => e.preventDefault()} className="flex flex-col flex-1 min-h-0 w-full overflow-hidden">
                            {/* ── ESCOPO FIXO: Cabeçalho até o Título ── */}
                            <div className="shrink-0 p-5 sm:p-8 pb-3 sm:pb-4 flex flex-col border-b border-black/5 bg-inherit z-20">
                                <div className="flex items-center justify-between gap-2 sm:gap-4 mb-4 sm:mb-6">
                                        <div className="flex items-center gap-2.5 sm:gap-5 min-w-0">
                                            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center bg-white shadow-inner border border-slate-100 text-slate-400 shrink-0">
                                                <i className="fas fa-edit text-base sm:text-2xl"></i>
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 sm:gap-2">
                                                    <h2 className="text-base sm:text-2xl font-black text-slate-800 tracking-tight truncate">
                                                        {editingNote ? (editingNote.is_owner === false ? 'Nota Compartilhada' : 'Editar Nota') : 'Nova Nota'}
                                                    </h2>
                                                    {processing && <i className="fas fa-circle-notch fa-spin text-indigo-400 text-xs sm:text-sm shrink-0"></i>}
                                                </div>
                                                <p className="text-slate-400 text-[8px] sm:text-[10px] font-black uppercase tracking-widest truncate">
                                                    {isReadOnly ? 'Somente Leitura' : 'Salvamento Automático'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
                                            {/* Botão Compartilhar (visível para o proprietário em notas salvas) */}
                                            {editingNote?.id && editingNote?.is_owner !== false && (
                                                <button 
                                                    type="button" 
                                                    onClick={() => openShareModal(editingNote)} 
                                                    className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white relative shadow-sm" 
                                                    title="Compartilhar Nota"
                                                >
                                                    <i className="fas fa-share-nodes text-xs sm:text-sm"></i>
                                                    {editingNote?.shares?.length > 0 && (
                                                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] font-black flex items-center justify-center border-2 border-white">
                                                            {editingNote.shares.length}
                                                        </span>
                                                    )}
                                                </button>
                                            )}
                                            {/* Botão Chat / Comentários da Nota (disponível quando a nota for compartilhada) */}
                                            {isNoteShared && (
                                                <button 
                                                    type="button" 
                                                    onClick={() => {
                                                        const next = !isCommentsOpen;
                                                        setIsCommentsOpen(next);
                                                        if (next && editingNote?.id) {
                                                            markNoteChatAsRead(editingNote.id);
                                                        }
                                                    }} 
                                                    className={`w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all relative ${
                                                        isCommentsOpen 
                                                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 ring-2 ring-indigo-400' 
                                                            : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white shadow-sm'
                                                    }`} 
                                                    title={isCommentsOpen ? "Ocultar Comentários & Chat" : "Abrir Comentários & Chat"}
                                                >
                                                    <i className="fas fa-comments text-xs sm:text-sm"></i>
                                                    {getNoteUnreadCount(editingNote) > 0 ? (
                                                        <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full text-[9px] font-black flex items-center justify-center border-2 border-white bg-rose-600 text-white animate-pulse shadow-sm">
                                                            {getNoteUnreadCount(editingNote)}
                                                        </span>
                                                    ) : noteComments?.length > 0 ? (
                                                        <span className={`absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full text-[9px] font-black flex items-center justify-center border-2 border-white ${
                                                            isCommentsOpen ? 'bg-amber-400 text-slate-900' : 'bg-indigo-600 text-white'
                                                        }`}>
                                                            {noteComments.length}
                                                        </span>
                                                    ) : null}
                                                </button>
                                            )}
                                            <button 
                                                type="button" 
                                                onClick={() => setIsChecklistMode(!isChecklistMode)} 
                                                className={`w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${isChecklistMode ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-slate-100 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600'}`}
                                                title={isChecklistMode ? "Modo Editor de Texto" : "Modo Gerenciador de Tarefas"}
                                            >
                                                <i className="fas fa-tasks text-xs sm:text-sm"></i>
                                            </button>
                                            <button 
                                                type="button" 
                                                onClick={() => setIsFullscreen(!isFullscreen)} 
                                                className={`hidden sm:flex w-12 h-12 rounded-2xl items-center justify-center transition-all ${isFullscreen ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`} 
                                                title="Alternar Tela Cheia"
                                            >
                                                <i className={`fas ${isFullscreen ? 'fa-compress-arrows-alt' : 'fa-expand-alt'} text-sm`}></i>
                                            </button>
                                            <button 
                                                type="button" 
                                                onClick={() => !isReadOnly && setData('is_important', !data.is_important)} 
                                                disabled={isReadOnly}
                                                className={`w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${data.is_important ? 'bg-amber-100 text-amber-500 shadow-lg' : 'bg-slate-100 text-slate-400 hover:bg-amber-50 hover:text-amber-400'} ${isReadOnly ? 'opacity-60 cursor-not-allowed' : ''}`} 
                                                title="Marcar como Importante"
                                            >
                                                <i className="fas fa-star text-xs sm:text-sm"></i>
                                            </button>
                                            <button 
                                                type="button" 
                                                onClick={() => !isReadOnly && setData('is_pinned', !data.is_pinned)} 
                                                disabled={isReadOnly}
                                                className={`w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${data.is_pinned ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'} ${isReadOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
                                                title="Fixar Nota"
                                            >
                                                <i className="fas fa-thumbtack text-xs sm:text-sm"></i>
                                            </button>
                                            <button 
                                                type="button" 
                                                onClick={handleCopyContent}
                                                className={`w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all ${
                                                    isCopiedContent 
                                                        ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200 scale-105 ring-2 ring-emerald-300 animate-in fade-in zoom-in-95 duration-200' 
                                                        : 'bg-slate-100 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600'
                                                }`}
                                                title={isCopiedContent ? "Conteúdo copiado!" : "Copiar Conteúdo da Nota"}
                                            >
                                                <i className={`fas ${isCopiedContent ? 'fa-check text-white animate-bounce' : 'fa-copy'} text-xs sm:text-sm`}></i>
                                            </button>
                                            <button 
                                                type="button" 
                                                onClick={() => { setIsNoteModalOpen(false); setIsFullscreen(false); setIsCommentsOpen(false); }} 
                                                className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-rose-500 hover:text-white hover:rotate-90 transition-all"
                                                title="Fechar"
                                            >
                                                <i className="fas fa-times text-xs sm:text-sm"></i>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Banners Informativos de Compartilhamento */}
                                    {editingNote?.is_owner === false && (
                                        <div className={`mb-4 sm:mb-6 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
                                            isReadOnly 
                                                ? 'bg-amber-50/90 border-amber-200/90 text-amber-900' 
                                                : 'bg-indigo-50/90 border-indigo-200/90 text-indigo-900'
                                        }`}>
                                            <div className="flex items-center gap-3">
                                                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                                    isReadOnly ? 'bg-amber-200/80 text-amber-800' : 'bg-indigo-200/80 text-indigo-700'
                                                }`}>
                                                    <i className={`fas ${isReadOnly ? 'fa-lock' : 'fa-pen-to-square'} text-sm`}></i>
                                                </div>
                                                <div>
                                                    <div className="text-xs font-black uppercase tracking-wider">
                                                        {isReadOnly ? 'Nota em Somente Leitura' : 'Nota Compartilhada (Colaborativa)'}
                                                    </div>
                                                    <div className="text-xs font-medium opacity-85">
                                                        {isReadOnly 
                                                            ? 'O proprietário desabilitou edições para você ("Não permitir editar").' 
                                                            : 'Você pode editar o título e o texto desta anotação (anexos gerenciados exclusivamente pelo proprietário).'}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                                                <div className="flex items-center gap-2 bg-white/80 px-3 py-1.5 rounded-xl border border-black/5 shrink-0">
                                                    <UserAvatar user={editingNote.user} size="w-6 h-6" textSize="text-[8px]" />
                                                    <span className="text-xs font-bold truncate max-w-[150px]">
                                                        {editingNote.user?.nome_artistico || editingNote.user?.name}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const next = !isCommentsOpen;
                                                        setIsCommentsOpen(next);
                                                        if (next && editingNote?.id) {
                                                            markNoteChatAsRead(editingNote.id);
                                                        }
                                                    }}
                                                    className={`text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl border shadow-xs flex items-center gap-1.5 shrink-0 transition-all ${
                                                        isCommentsOpen
                                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                                            : 'bg-white text-indigo-600 hover:text-indigo-800 border-indigo-100 hover:bg-indigo-50'
                                                    }`}
                                                >
                                                    <i className="fas fa-comments text-xs"></i>
                                                    <span className="hidden sm:inline">{isCommentsOpen ? 'Ocultar Chat' : 'Chat & Comentários'}</span>
                                                    <span className="sm:hidden">{isCommentsOpen ? 'Chat' : 'Chat'}</span>
                                                    {getNoteUnreadCount(editingNote) > 0 ? (
                                                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-600 text-white animate-pulse">
                                                            {getNoteUnreadCount(editingNote)} novo{getNoteUnreadCount(editingNote) > 1 ? 's' : ''}
                                                        </span>
                                                    ) : noteComments?.length > 0 ? (
                                                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                                                            isCommentsOpen ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                                                        }`}>
                                                            {noteComments.length}
                                                        </span>
                                                    ) : null}
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {editingNote?.is_owner !== false && editingNote?.shares && editingNote.shares.length > 0 && (
                                        <div className="mb-4 sm:mb-6 p-3 sm:p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100/90 flex items-center justify-between gap-3 shadow-xs">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 shrink-0 flex items-center gap-1.5">
                                                    <i className="fas fa-users text-indigo-500"></i>
                                                    Compartilhada com:
                                                </span>
                                                <div className="flex -space-x-2 py-0.5 overflow-hidden shrink-0">
                                                    {editingNote.shares.map(share => (
                                                        <div key={share.id} className="relative group/avatar cursor-pointer" onClick={() => openShareModal(editingNote)} title={`${share.user?.name} (${share.can_edit ? 'Pode editar' : 'Somente leitura'})`}>
                                                            <UserAvatar user={share.user} size="w-7 h-7" textSize="text-[9px]" />
                                                            {!share.can_edit && (
                                                                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-amber-500 text-white rounded-full flex items-center justify-center text-[7px] border border-white">
                                                                    <i className="fas fa-lock"></i>
                                                                </span>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                                <span className="text-[11px] font-bold text-slate-600 hidden sm:inline truncate">
                                                    {editingNote.shares.length === 1 
                                                        ? (editingNote.shares[0].user?.nome_artistico || editingNote.shares[0].user?.name)
                                                        : `${editingNote.shares.length} compositores`}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <button 
                                                    type="button" 
                                                    onClick={() => {
                                                        const next = !isCommentsOpen;
                                                        setIsCommentsOpen(next);
                                                        if (next && editingNote?.id) {
                                                            markNoteChatAsRead(editingNote.id);
                                                        }
                                                    }}
                                                    className={`text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl border shadow-xs flex items-center gap-1.5 shrink-0 transition-all ${
                                                        isCommentsOpen
                                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                                            : 'bg-white text-indigo-600 hover:text-indigo-800 border-indigo-100 shadow-xs hover:bg-indigo-50'
                                                    }`}
                                                >
                                                    <i className="fas fa-comments text-xs"></i>
                                                    <span className="hidden sm:inline">{isCommentsOpen ? 'Ocultar Chat' : 'Chat & Comentários'}</span>
                                                    <span className="sm:hidden">{isCommentsOpen ? 'Chat' : 'Chat'}</span>
                                                    {getNoteUnreadCount(editingNote) > 0 ? (
                                                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-rose-600 text-white animate-pulse">
                                                            {getNoteUnreadCount(editingNote)} novo{getNoteUnreadCount(editingNote) > 1 ? 's' : ''}
                                                        </span>
                                                    ) : noteComments?.length > 0 ? (
                                                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-black ${
                                                            isCommentsOpen ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                                                        }`}>
                                                            {noteComments.length}
                                                        </span>
                                                    ) : null}
                                                </button>
                                                <button 
                                                    type="button" 
                                                    onClick={() => openShareModal(editingNote)}
                                                    className="text-[11px] font-black uppercase tracking-wider text-indigo-600 hover:text-indigo-800 bg-white px-3 py-1.5 rounded-xl border border-indigo-100 shadow-xs flex items-center gap-1.5 shrink-0 transition-all hover:bg-indigo-50"
                                                >
                                                    <i className="fas fa-user-gear text-xs"></i> Gerenciar
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* Projeto vinculado (Apenas Admin/Super Admin) */}
                                    {userIsAdmin && availableProjects?.length > 0 && !isReadOnly && (
                                        <div className="mb-3 flex flex-wrap items-center gap-2">
                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 shrink-0">
                                                <i className="fas fa-layer-group text-indigo-500"></i> Vincular Projeto:
                                            </span>
                                            <div className="relative">
                                                <select
                                                    value={data.project_id || ''}
                                                    onChange={e => setData('project_id', e.target.value ? Number(e.target.value) : null)}
                                                    className="text-xs font-bold text-slate-700 bg-white/80 border border-slate-200 rounded-xl pl-3 pr-8 py-1.5 focus:ring-2 focus:ring-indigo-600 focus:outline-none appearance-none"
                                                >
                                                    <option value="">Nenhum Projeto</option>
                                                    {availableProjects.map(proj => (
                                                        <option key={proj.id} value={proj.id}>{proj.name}</option>
                                                    ))}
                                                </select>
                                                <div className="absolute inset-y-0 right-2.5 flex items-center pointer-events-none text-slate-400 text-[10px]">
                                                    <i className="fas fa-chevron-down"></i>
                                                </div>
                                            </div>
                                            {data.project_id && (
                                                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-xl flex items-center gap-1.5">
                                                    <i className="fas fa-check-circle text-[9px]"></i>
                                                    {availableProjects.find(p => p.id === data.project_id)?.name}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    <input 
                                        type="text" 
                                        placeholder="Título..." 
                                        value={data.title} 
                                        readOnly={isReadOnly}
                                        onChange={e => !isReadOnly && setData('title', e.target.value)} 
                                        className={`w-full bg-transparent border-none focus:ring-0 focus:outline-none text-xl sm:text-3xl font-black text-slate-800 placeholder-slate-300 p-0 ${isReadOnly ? 'cursor-default' : ''}`} 
                                    />
                                </div>
                                
                                {/* ── CORPO PRINCIPAL: EDITOR (ESQUERDA) + CHAT (DIREITA) ── */}
                                <div className="flex-1 flex flex-col md:flex-row min-h-0 w-full overflow-hidden relative">
                                    {/* Coluna da Esquerda: Conteúdo Rolável da Nota + Barra Inferior */}
                                    <div className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
                                        {/* ── ÁREA DE CONTEÚDO ROLÁVEL (Texto + Anexos) ── */}
                                        <div 
                                            ref={contentScrollRef} 
                                            className={`flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-8 pt-4 ${totalAttachmentsCount > 0 ? 'pb-0 sm:pb-0' : 'pb-6 sm:pb-8'} flex flex-col min-h-0 relative`}
                                >
                                    <div className="flex-1 flex flex-col justify-between min-h-full">
                                        <div className="w-full flex-1">
                                            {isChecklistMode ? (
                                                <div className="w-full flex flex-col gap-3 py-2 min-h-[200px]">
                                                    {(data.content || '').split('\n').map((line, idx) => {
                                                        const isCheckbox = line.startsWith('[ ] ') || line.startsWith('[x] ');
                                                        if (isCheckbox) {
                                                            const checked = line.startsWith('[x] ');
                                                            const text = line.substring(4);
                                                            return (
                                                                <div 
                                                                    key={idx} 
                                                                    onClick={() => toggleChecklistItem(idx)}
                                                                    className="flex items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl bg-white/60 hover:bg-white/90 border border-slate-100/80 hover:border-indigo-100/80 shadow-xs hover:shadow-sm transition-all cursor-pointer select-none group"
                                                                >
                                                                    <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                                                                        <div className={`w-5 h-5 sm:w-6.5 sm:h-6.5 rounded-lg flex items-center justify-center shrink-0 border-2 transition-all ${checked ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white border-slate-300 text-transparent group-hover:border-indigo-400'}`}>
                                                                            <i className="fas fa-check text-[8px] sm:text-[9px] font-black"></i>
                                                                        </div>
                                                                        <span className={`text-slate-700 font-semibold text-sm sm:text-base leading-snug break-words transition-all ${checked ? 'line-through text-slate-400 decoration-slate-400 decoration-2' : ''}`}>
                                                                            {text || 'Tarefa sem descrição'}
                                                                        </span>
                                                                    </div>

                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => handleCopyChecklistLine(e, text, idx)}
                                                                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all flex-shrink-0 ${
                                                                            copiedLineIdx === idx
                                                                                ? 'bg-emerald-100 text-emerald-700 shadow-xs'
                                                                                : 'bg-slate-100/70 hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 opacity-60 group-hover:opacity-100'
                                                                        }`}
                                                                        title={copiedLineIdx === idx ? 'Copiado!' : 'Copiar texto'}
                                                                    >
                                                                        <i className={`fas ${copiedLineIdx === idx ? 'fa-check text-emerald-600' : 'fa-copy'} text-xs`} />
                                                                    </button>
                                                                </div>
                                                            );
                                                        } else {
                                                            // Regular line
                                                            if (!line.trim()) return <div key={idx} className="h-2"></div>;
                                                            return (
                                                                <p key={idx} className="text-slate-800 font-bold text-base sm:text-lg leading-relaxed px-1">
                                                                    {line}
                                                                </p>
                                                            );
                                                        }
                                                    })}
                                                </div>
                                            ) : (
                                                <textarea 
                                                    ref={textareaRef} 
                                                    placeholder={isReadOnly ? 'Sem conteúdo.' : 'Comece a escrever...'} 
                                                    value={data.content} 
                                                    readOnly={isReadOnly}
                                                    onChange={e => {
                                                        if (!isReadOnly) {
                                                            setData('content', e.target.value);
                                                            adjustTextareaHeight();
                                                            checkAttachmentsVisibility();
                                                        }
                                                    }} 
                                                    className={`w-full bg-transparent border-none focus:ring-0 focus:outline-none text-slate-600 font-bold text-base sm:text-lg placeholder-slate-300 p-0 resize-none overflow-hidden min-h-[140px] sm:min-h-[180px] ${isReadOnly ? 'cursor-default' : ''}`}
                                                ></textarea>
                                            )}
                                        </div>

                                        {(editingNote?.attachments?.length > 0 || data.attachments.length > 0) && (
                                            <div 
                                                ref={attachmentsRef} 
                                                id="area-anexos" 
                                                className="mt-6 sm:mt-8 pt-4 pb-[23px] border-t border-black/5 shrink-0 scroll-mt-6"
                                            >
                                                <div className="flex items-center justify-between mb-3 sm:mb-4">
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Arquivos e Anexos</span>
                                                    <span className="text-[10px] font-bold text-slate-400 bg-black/5 px-2 py-0.5 rounded-full">
                                                        {(editingNote?.attachments?.length || 0) + (data.attachments?.length || 0)} anexo(s)
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap gap-3 sm:gap-4">
                                                    {editingNote?.attachments?.map((att) => {
                                                        const fileInfo = getFileIcon(att.file_name);
                                                        const isMedia = fileInfo.isVideo || fileInfo.isAudio;
                                                        const fileName = att.file_name || 'Anexo';

                                                        return (
                                                            <div key={att.id} className="group shrink-0 flex flex-col items-center w-[74px] sm:w-[80px]">
                                                                <div className="relative w-[70px] h-[70px]">
                                                                    {/* Delete Button (apenas se for o proprietário da nota) */}
                                                                    {isOwner && (
                                                                        <button 
                                                                            type="button" 
                                                                            onClick={(e) => { e.stopPropagation(); deleteAttachment(att.id); }} 
                                                                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md hover:bg-rose-600 active:scale-90 z-30 transition-all cursor-pointer"
                                                                            title="Excluir anexo"
                                                                        >
                                                                            <i className="fas fa-times text-[9px]"></i>
                                                                        </button>
                                                                    )}

                                                                    {/* Main Thumbnail Card - Direct Click to Preview/Play */}
                                                                    <div 
                                                                        onClick={() => handleOpenAttachment(att)} 
                                                                        className="w-full h-full rounded-2xl overflow-hidden border border-slate-100 bg-white shadow-sm hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer relative flex flex-col items-center justify-center"
                                                                        title={`Clique para ${isMedia ? 'reproduzir' : 'visualizar'}: ${fileName}`}
                                                                    >
                                                                        {att.file_type?.includes('image') ? (
                                                                            <img src={`/storage/${att.file_path}`} className="w-full h-full object-cover" />
                                                                        ) : (
                                                                            <div className={`w-full h-full ${fileInfo.bg} flex flex-col items-center justify-center gap-1 relative overflow-hidden`}>
                                                                                <div className="relative">
                                                                                    <i className={`fas ${fileInfo.icon} ${fileInfo.color} text-xl`}></i>
                                                                                    {isMedia && (
                                                                                        <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-white shadow-sm flex items-center justify-center">
                                                                                            <i className="fas fa-play text-[6px] text-slate-700 pl-0.5"></i>
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                                <span className={`text-[7px] font-black uppercase px-1 py-0.5 rounded-md ${fileInfo.bg} border border-black/5 truncate max-w-[60px]`}>
                                                                                    {fileName.split('.').pop()}
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Nome do Arquivo / Anexo */}
                                                                <span 
                                                                    onClick={() => handleOpenAttachment(att)}
                                                                    className="text-[10px] font-semibold text-slate-700 group-hover:text-indigo-600 line-clamp-2 text-center mt-1.5 w-full break-all leading-tight px-0.5 cursor-pointer select-none transition-colors"
                                                                    title={fileName}
                                                                >
                                                                    {fileName}
                                                                </span>
                                                            </div>
                                                        );
                                                    })}

                                                    {data.attachments?.map((file, idx) => {
                                                        const fileInfo = getFileIcon(file.name);
                                                        const isMedia = fileInfo.isVideo || fileInfo.isAudio;
                                                        const fileName = file.name || 'Anexo';

                                                        return (
                                                            <div key={`pending-${idx}`} className="group shrink-0 flex flex-col items-center w-[74px] sm:w-[80px]">
                                                                <div className="relative w-[70px] h-[70px]">
                                                                    {/* Delete Button */}
                                                                    {isOwner && (
                                                                        <button 
                                                                            type="button" 
                                                                            onClick={(e) => { e.stopPropagation(); setData('attachments', data.attachments.filter((_, i) => i !== idx)); }} 
                                                                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-md hover:bg-rose-600 active:scale-90 z-30 transition-all cursor-pointer"
                                                                            title="Remover anexo"
                                                                        >
                                                                            <i className="fas fa-times text-[9px]"></i>
                                                                        </button>
                                                                    )}

                                                                    {/* Main Thumbnail Card */}
                                                                    <div 
                                                                        onClick={() => handleOpenAttachment(file)} 
                                                                        className="w-full h-full rounded-2xl overflow-hidden border-2 border-dashed border-indigo-200 bg-indigo-50/30 flex flex-col items-center justify-center gap-1 hover:border-indigo-400 hover:bg-indigo-50 transition-all cursor-pointer relative"
                                                                        title={`Clique para ${isMedia ? 'reproduzir' : 'visualizar'}: ${fileName}`}
                                                                    >
                                                                        {(fileInfo.isImage || file.type?.includes('image') || /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName)) ? (
                                                                            <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                                                                        ) : (
                                                                            <>
                                                                                <div className="relative">
                                                                                    <i className={`fas ${fileInfo.icon} ${fileInfo.color} text-xl`}></i>
                                                                                    {isMedia && (
                                                                                        <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-white shadow-sm flex items-center justify-center">
                                                                                            <i className="fas fa-play text-[6px] text-slate-700 pl-0.5"></i>
                                                                                        </div>
                                                                                    )}
                                                                                </div>
                                                                                <span className="text-[7px] font-black uppercase bg-indigo-100 text-indigo-500 px-1 py-0.5 rounded-md truncate max-w-[60px]">
                                                                                    {fileName.split('.').pop()}
                                                                                </span>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Nome do Arquivo / Anexo */}
                                                                <span 
                                                                    onClick={() => handleOpenAttachment(file)}
                                                                    className="text-[10px] font-semibold text-slate-700 group-hover:text-indigo-600 line-clamp-2 text-center mt-1.5 w-full break-all leading-tight px-0.5 cursor-pointer select-none transition-colors"
                                                                    title={fileName}
                                                                >
                                                                    {fileName}
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                            {/* Barra Inferior da Nota */}
                            {isReadOnly ? (
                                <div className="p-4 sm:p-6 bg-black/5 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 shrink-0">
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                                            <i className="fas fa-lock text-amber-500"></i>
                                            <span>Modo somente leitura (edição desabilitada pelo proprietário)</span>
                                        </div>
                                        {totalAttachmentsCount > 0 && isAttachmentsScrolledDown && (
                                            <a
                                                href="#area-anexos"
                                                onClick={scrollToAttachments}
                                                className="px-2.5 sm:px-3 py-1.5 bg-white hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider border border-indigo-200/80 shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5 shrink-0 animate-in fade-in zoom-in-95 duration-200 cursor-pointer"
                                                title="Rolar para a área de anexos"
                                            >
                                                <i className="fas fa-paperclip text-xs"></i>
                                                <span>Exibir Anexo{totalAttachmentsCount > 1 ? 's' : ''}</span>
                                                <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 text-[9px] font-black flex items-center justify-center">
                                                    {totalAttachmentsCount}
                                                </span>
                                            </a>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleCopyContent}
                                        className={`px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider border shadow-xs transition-all duration-300 flex items-center gap-2 cursor-pointer select-none ${
                                            isCopiedContent
                                                ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-200/60 scale-105 ring-2 ring-emerald-300 animate-in fade-in zoom-in-95 duration-200'
                                                : 'bg-white text-slate-700 hover:text-indigo-600 hover:border-indigo-300 border-slate-200/80 hover:shadow-sm active:scale-95'
                                        }`}
                                        title={isCopiedContent ? 'Conteúdo copiado!' : 'Copiar título e conteúdo da anotação'}
                                    >
                                        <i className={`fas ${isCopiedContent ? 'fa-check text-white text-sm animate-bounce' : 'fa-copy text-sm transition-transform duration-200'}`}></i>
                                        <span>{isCopiedContent ? 'Copiado com Sucesso!' : 'Copiar Conteúdo'}</span>
                                    </button>
                                </div>
                            ) : (
                                <div className="p-3 sm:p-6 md:p-8 bg-black/5 flex flex-col gap-3 sm:gap-6 border-t border-black/5 shrink-0">
                                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 w-full">
                                        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar px-2 sm:px-2.5 py-2 sm:py-2.5">
                                            {/* Botão Condicional Exibir Anexo (lado esquerdo das cores) */}
                                            {totalAttachmentsCount > 0 && isAttachmentsScrolledDown && (
                                                <a
                                                    href="#area-anexos"
                                                    onClick={scrollToAttachments}
                                                    className="px-2.5 sm:px-3 py-1.5 bg-white hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider border border-indigo-200/80 shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5 shrink-0 mr-1 sm:mr-2 animate-in fade-in zoom-in-95 duration-200 cursor-pointer"
                                                    title="Rolar para a área de anexos"
                                                >
                                                    <i className="fas fa-paperclip text-xs"></i>
                                                    <span>Exibir Anexo{totalAttachmentsCount > 1 ? 's' : ''}</span>
                                                    <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 text-[9px] font-black flex items-center justify-center">
                                                        {totalAttachmentsCount}
                                                    </span>
                                                </a>
                                            )}

                                            {colors.map(color => (
                                                <button 
                                                    key={color.name} 
                                                    type="button" 
                                                    onClick={() => setData('color', color.name)} 
                                                    className={`w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl border-2 transition-all shadow-sm shrink-0 ${color.bg} ${data.color === color.name ? 'border-indigo-400 scale-110 ring-2 ring-indigo-100 ring-offset-1' : 'border-white hover:border-slate-100'}`}
                                                ></button>
                                            ))}
                                        </div>
                                        {isOwner && (
                                            <>
                                                <div className="hidden sm:block w-[1px] h-8 bg-slate-200 mx-2 sm:mx-4"></div>
                                                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto sm:ml-0">
                                                    <label className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white text-slate-400 flex items-center justify-center cursor-pointer hover:bg-indigo-600 hover:text-white transition-all shadow-sm border border-slate-100 group shrink-0" title="Anexar Arquivo">
                                                        <i className="fas fa-paperclip text-xs sm:text-sm"></i>
                                                        <input 
                                                            type="file" 
                                                            multiple 
                                                            accept="audio/*,image/*,.png,.jpeg,.jpg,.webm,.gif,.mp3,.wav,.ogg,.m4a,.aac" 
                                                            className="hidden" 
                                                            onChange={e => {
                                                                if (e.target.files && e.target.files.length > 0) {
                                                                    setData('attachments', [...data.attachments, ...Array.from(e.target.files)]);
                                                                    e.target.value = '';
                                                                }
                                                            }} 
                                                        />
                                                    </label>
                                                    <button type="button" onClick={() => startRecording('audio')} className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white text-slate-400 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all shadow-sm border border-slate-100 group shrink-0" title="Gravar Áudio">
                                                        <i className="fas fa-microphone text-xs sm:text-sm"></i>
                                                    </button>
                                                    <button type="button" onClick={() => startRecording('video')} className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white text-slate-400 flex items-center justify-center hover:bg-amber-600 hover:text-white transition-all shadow-sm border border-slate-100 group shrink-0" title="Gravar Vídeo">
                                                        <i className="fas fa-video text-xs sm:text-sm"></i>
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                        {!isChecklistMode && (
                                            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto sm:ml-0">
                                                <button type="button" onClick={convertSelectionToChecklist} className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white text-slate-400 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-sm border border-slate-100 group shrink-0" title="Converter Seleção para Checklist">
                                                    <i className="fas fa-tasks text-xs sm:text-sm"></i>
                                                </button>
                                            </div>
                                        )}
                                        <div className="hidden sm:block flex-1"></div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ── COLUNA DA DIREITA / OVERLAY: PAINEL DE CHAT & COMENTÁRIOS ── */}
                        {isCommentsOpen && isNoteShared && (
                            <div className="absolute inset-0 md:relative md:w-80 lg:w-96 flex flex-col shrink-0 min-h-0 border-t md:border-t-0 md:border-l border-black/10 bg-slate-50/98 backdrop-blur-md z-40 md:z-20 animate-in fade-in md:zoom-in-95 duration-200 overflow-hidden">
                                {/* Cabeçalho do Chat */}
                                <div className="p-3.5 sm:p-4 border-b border-black/5 bg-white/80 flex items-center justify-between gap-2 shrink-0">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => setIsCommentsOpen(false)}
                                            className="md:hidden w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all shrink-0"
                                            title="Voltar para a nota"
                                        >
                                            <i className="fas fa-arrow-left text-xs"></i>
                                        </button>
                                        <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                                            <i className="fas fa-comments text-xs"></i>
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-xs sm:text-sm font-black text-slate-800 truncate">
                                                Chat da Nota
                                            </h3>
                                            <p className="text-[10px] text-slate-400 font-bold truncate">
                                                {noteComments.length === 0 ? 'Nenhum comentário' : `${noteComments.length} comentário${noteComments.length > 1 ? 's' : ''}`}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => editingNote?.id && fetchComments(editingNote.id, false)}
                                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 flex items-center justify-center transition-all"
                                            title="Atualizar mensagens"
                                        >
                                            <i className="fas fa-rotate text-xs"></i>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsCommentsOpen(false)}
                                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-500 flex items-center justify-center transition-all"
                                            title="Fechar painel de comentários"
                                        >
                                            <i className="fas fa-times text-xs"></i>
                                        </button>
                                    </div>
                                </div>

                                {/* Lista de Mensagens / Comentários */}
                                <div 
                                    ref={chatScrollRef}
                                    className="flex-1 overflow-y-auto custom-scrollbar p-3.5 sm:p-4 min-h-0 bg-gradient-to-b from-slate-50/50 to-white/70 flex flex-col"
                                >
                                    {noteComments.length === 0 ? (
                                        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 my-auto">
                                            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-indigo-50 border border-indigo-100/80 text-indigo-500 flex items-center justify-center mb-3 shadow-xs">
                                                <i className="fas fa-comments text-xl sm:text-2xl"></i>
                                            </div>
                                            <h4 className="text-sm font-black text-slate-700 mb-1">Nenhum comentário ainda</h4>
                                            <p className="text-xs text-slate-500 max-w-[240px] leading-relaxed">
                                                Escreva ideias, sugestões de rimas ou observações sobre esta nota compartilhada.
                                            </p>
                                        </div>
                                    ) : (
                                        noteComments.map((comment, index) => {
                                            const prevComment = index > 0 ? noteComments[index - 1] : null;
                                            const currentDateLabel = formatCommentDateLabel(comment.created_at);
                                            const prevDateLabel = prevComment ? formatCommentDateLabel(prevComment.created_at) : null;
                                            const showDateDivider = !prevComment || currentDateLabel !== prevDateLabel;

                                            const isMe = Number(comment.user_id) === Number(user?.id);
                                            const isNoteAuthor = Number(comment.user_id) === Number(editingNote?.user_id);
                                            const canDelete = isMe || Number(editingNote?.user_id) === Number(user?.id) || userIsAdmin;

                                            return (
                                                <React.Fragment key={comment.id || `comment-${index}`}>
                                                    {showDateDivider && (
                                                        <div className="flex items-center justify-center my-2.5">
                                                            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 bg-slate-200/60 px-2.5 py-0.5 rounded-full">
                                                                {currentDateLabel}
                                                            </span>
                                                        </div>
                                                    )}
                                                    <div className={`flex flex-col mb-3 group/comment ${isMe ? 'items-end' : 'items-start'}`}>
                                                        {/* Cabeçalho da mensagem: Nome e horário */}
                                                        <div className={`flex items-center gap-1.5 mb-1 text-[11px] ${isMe ? 'flex-row-reverse text-right' : 'flex-row'}`}>
                                                            <span className="font-bold text-slate-700">
                                                                {isMe ? 'Você' : (comment.user?.nome_artistico || comment.user?.name || 'Compositor')}
                                                            </span>
                                                            {isNoteAuthor && !isMe && (
                                                                <span className="text-[8px] font-black uppercase tracking-wider text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded">
                                                                    Autor
                                                                </span>
                                                            )}
                                                            <span className="text-[10px] text-slate-400">
                                                                {formatCommentTime(comment.created_at)}
                                                            </span>
                                                            {canDelete && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleDeleteComment(comment.id)}
                                                                    disabled={isDeletingCommentId === comment.id}
                                                                    className="opacity-0 group-hover/comment:opacity-100 text-slate-400 hover:text-rose-500 p-0.5 transition-all text-[10px] ml-1"
                                                                    title="Excluir comentário"
                                                                >
                                                                    <i className={`fas ${isDeletingCommentId === comment.id ? 'fa-spinner fa-spin text-rose-500' : 'fa-trash-alt'}`}></i>
                                                                </button>
                                                            )}
                                                        </div>

                                                        {/* Balão da mensagem com a foto do usuário em ambos */}
                                                        <div className={`flex items-end gap-2 max-w-[92%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                                                            {/* Foto do Usuário (em quem envia e em quem lê) */}
                                                            <div className="shrink-0 mb-0.5">
                                                                <UserAvatar user={comment.user || (isMe ? user : null)} size="w-7 h-7 sm:w-8 sm:h-8" textSize="text-[9px]" />
                                                            </div>

                                                            {/* Balão de diálogo: cores sólidas e contrastantes, sem presuaves */}
                                                            <div className={`p-3 sm:p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-md ${
                                                                isMe 
                                                                    ? 'bg-indigo-600 text-white rounded-br-xs' 
                                                                    : 'bg-slate-800 text-white rounded-bl-xs'
                                                            }`}>
                                                                {/* Imagem se houver (PNG, JPEG, JPG, WEBM, GIF) */}
                                                                {comment.image_url && (
                                                                    <div className={`overflow-hidden rounded-xl mb-2.5 max-w-[280px] sm:max-w-[320px] ${comment.content || comment.audio_url ? 'pb-1' : ''}`}>
                                                                        {/\.(webm|mp4)$/i.test(comment.image_url) ? (
                                                                            <video
                                                                                src={comment.image_url}
                                                                                controls
                                                                                playsInline
                                                                                className="max-h-60 sm:max-h-72 w-full rounded-xl object-contain bg-black/40"
                                                                            />
                                                                        ) : (
                                                                            <img
                                                                                src={comment.image_url}
                                                                                alt="Anexo de imagem"
                                                                                onClick={() => {
                                                                                    setPreviewUrl(comment.image_url);
                                                                                    setPreviewType('image');
                                                                                }}
                                                                                className="max-h-60 sm:max-h-72 w-full rounded-xl object-cover cursor-pointer hover:opacity-95 active:scale-[0.99] transition-all bg-black/10"
                                                                                title="Clique para ampliar a imagem"
                                                                            />
                                                                        )}
                                                                    </div>
                                                                )}

                                                                {/* Áudio se houver */}
                                                                {comment.audio_url && (
                                                                    <div className={comment.content ? 'mb-2.5 pb-2 border-b border-white/20' : ''}>
                                                                        <ChatVoicePlayer
                                                                            src={comment.audio_url}
                                                                            duration={comment.audio_duration}
                                                                            isMe={isMe}
                                                                        />
                                                                    </div>
                                                                )}

                                                                {/* Texto se houver */}
                                                                {comment.content && (
                                                                    <div className="whitespace-pre-wrap break-words">
                                                                        {comment.content}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </React.Fragment>
                                            );
                                        })
                                    )}
                                </div>

                                {/* Rodapé de Envio de Mensagem */}
                                <div className="p-3 sm:p-3.5 bg-white border-t border-black/5 shrink-0">
                                    <div className="flex flex-col gap-1.5">
                                        {/* Áudio em estágio / aguardando envio */}
                                        {chatAudioUrl && (
                                            <div className="flex items-center justify-between gap-2 p-2 bg-indigo-50 border border-indigo-200/80 rounded-xl mb-1 text-xs">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                                                        <i className="fas fa-microphone text-xs"></i>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="font-bold text-slate-800 text-[11px] block truncate">
                                                            {chatAudioFile?.name || 'Mensagem de voz gravada'}
                                                        </span>
                                                        <span className="text-[10px] text-slate-500 font-medium">
                                                            {formatAudioSeconds(chatAudioDuration)} • Pronto para enviar
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={discardStagedAudio}
                                                        className="w-7 h-7 rounded-lg bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-500 flex items-center justify-center transition-all border border-slate-200"
                                                        title="Descartar áudio"
                                                    >
                                                        <i className="fas fa-trash-alt text-[10px]"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Imagem em estágio / aguardando envio */}
                                        {chatImageUrl && (
                                            <div className="flex items-center justify-between gap-2 p-2 bg-emerald-50 border border-emerald-200/80 rounded-xl mb-1 text-xs">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-emerald-200 bg-white shrink-0">
                                                        {/\.(webm|mp4)$/i.test(chatImageFile?.name || '') ? (
                                                            <video src={chatImageUrl} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <img src={chatImageUrl} alt="Preview" className="w-full h-full object-cover" />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <span className="font-bold text-slate-800 text-[11px] block truncate">
                                                            {chatImageFile?.name || 'Imagem selecionada'}
                                                        </span>
                                                        <span className="text-[10px] text-emerald-600 font-medium">
                                                            Anexo pronto para enviar
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={discardStagedImage}
                                                        className="w-7 h-7 rounded-lg bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-500 flex items-center justify-center transition-all border border-slate-200"
                                                        title="Descartar anexo"
                                                    >
                                                        <i className="fas fa-trash-alt text-[10px]"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Barra de gravação ativa ao vivo */}
                                        {isChatRecording ? (
                                            <div className="flex items-center justify-between gap-2 p-2.5 bg-rose-50 border border-rose-200 rounded-2xl animate-in fade-in duration-200">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="relative flex items-center justify-center w-8 h-8 rounded-full bg-rose-600 text-white shrink-0 shadow-sm shadow-rose-200">
                                                        <span className="absolute w-full h-full rounded-full bg-rose-400 animate-ping opacity-75"></span>
                                                        <i className="fas fa-microphone text-xs relative z-10"></i>
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="text-xs font-black text-rose-700 tracking-wider">
                                                            Gravando áudio...
                                                        </span>
                                                        <span className="text-[11px] font-bold text-rose-500 font-mono">
                                                            {formatAudioSeconds(chatRecordingTime)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={cancelChatRecording}
                                                        className="w-8 h-8 rounded-xl bg-white hover:bg-rose-100 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-all border border-rose-200 shadow-xs"
                                                        title="Cancelar gravação"
                                                    >
                                                        <i className="fas fa-trash-alt text-xs"></i>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={stopChatRecording}
                                                        className="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-all border border-slate-200 shadow-xs"
                                                        title="Parar e ouvir antes de enviar"
                                                    >
                                                        <i className="fas fa-stop text-xs"></i>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={sendAudioImmediately}
                                                        className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-all shadow-md shadow-indigo-200 active:scale-95"
                                                        title="Enviar agora"
                                                    >
                                                        <i className="fas fa-paper-plane text-xs"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-end gap-1.5 sm:gap-2">
                                                {/* Input de arquivo de áudio e imagem (png, jpeg, jpg, webm, gif) */}
                                                <input
                                                    type="file"
                                                    ref={chatFileInputRef}
                                                    accept="audio/*,image/*,.png,.jpeg,.jpg,.webm,.gif,.mp3,.wav,.ogg,.m4a,.aac"
                                                    onChange={handleChatFileSelect}
                                                    className="hidden"
                                                />

                                                {/* Botão de Anexo */}
                                                <button
                                                    type="button"
                                                    onClick={() => chatFileInputRef.current?.click()}
                                                    disabled={isSendingComment}
                                                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-100 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 active:scale-95 flex items-center justify-center transition-all border border-slate-200 shrink-0"
                                                    title="Anexar áudio ou imagem (PNG, JPG, WEBM, GIF, etc.)"
                                                >
                                                    <i className="fas fa-paperclip text-xs sm:text-sm"></i>
                                                </button>

                                                {/* Botão Gravar Áudio */}
                                                <button
                                                    type="button"
                                                    onClick={startChatRecording}
                                                    disabled={isSendingComment}
                                                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 active:scale-95 flex items-center justify-center transition-all border border-slate-200 shrink-0"
                                                    title="Gravar áudio com microfone"
                                                >
                                                    <i className="fas fa-microphone text-xs sm:text-sm"></i>
                                                </button>

                                                {/* Textarea */}
                                                <textarea
                                                    rows="2"
                                                    value={commentInput}
                                                    onChange={e => setCommentInput(e.target.value)}
                                                    onKeyDown={handleCommentKeyDown}
                                                    onPaste={e => e.stopPropagation()}
                                                    placeholder={chatAudioUrl ? "Adicionar legenda ao áudio (opcional)..." : chatImageUrl ? "Adicionar legenda à imagem (opcional)..." : "Escreva uma mensagem..."}
                                                    maxLength={3000}
                                                    className="flex-1 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-2xl px-3 py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 resize-none transition-all custom-scrollbar max-h-24"
                                                />

                                                {/* Botão Enviar */}
                                                <button
                                                    type="button"
                                                    onClick={handleSendComment}
                                                    disabled={(!commentInput.trim() && !chatAudioFile && !chatImageFile) || isSendingComment}
                                                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white flex items-center justify-center transition-all shadow-md shadow-indigo-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none shrink-0"
                                                    title="Enviar mensagem (Enter)"
                                                >
                                                    <i className={`fas ${isSendingComment ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-xs sm:text-sm`}></i>
                                                </button>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between text-[9px] text-slate-400 font-medium px-1">
                                            <span>Enter envia • Áudio e imagens (PNG, JPG, WEBM, GIF) suportados</span>
                                            {commentInput.length > 0 && <span>{commentInput.length}/3000</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </form>

                        {/* ── RECORDING OVERLAY ── */}
                        {isRecording && (
                            <div className="absolute inset-0 z-[10020] flex flex-col items-center justify-center p-4 sm:p-8 bg-slate-900/40 backdrop-blur-md animate-in fade-in duration-300">
                                {recordingMode === 'video' && (
                                    <div className="w-full max-w-xs sm:max-w-sm aspect-video rounded-[24px] sm:rounded-[32px] overflow-hidden bg-black mb-6 sm:mb-8 border-4 border-white shadow-2xl relative">
                                        <video ref={videoPreviewRef} autoPlay muted playsInline className="w-full h-full object-cover scale-x-[-1]"></video>
                                        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2 px-3 py-1 bg-rose-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest animate-pulse">
                                            <div className="w-2 h-2 bg-white rounded-full"></div> REC
                                        </div>
                                    </div>
                                )}
                                <div className={`${recordingMode === 'video' ? 'w-full' : 'w-full sm:w-[85%]'} bg-white rounded-3xl sm:rounded-full shadow-[0_30px_70px_rgba(0,0,0,0.15)] p-2 pr-3 sm:pr-4 flex items-center gap-2 sm:gap-4 border border-slate-200`}>
                                    <button onClick={cancelRecording} className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-rose-500 text-white flex items-center justify-center hover:bg-rose-600 shadow-lg ml-1 shrink-0 transition-all"><i className="fas fa-trash-alt text-xs sm:text-base"></i></button>
                                    <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 bg-rose-600 rounded-full shrink-0 ${!isPaused ? 'animate-pulse' : ''}`}></div>
                                    <div className="font-black text-sm sm:text-xl text-slate-800 w-12 sm:w-14 text-center shrink-0">{formatTime(recordingTime)}</div>
                                    <div className="flex-1 flex items-center gap-[2px] sm:gap-[3px] h-10 sm:h-12 px-1 sm:px-2 overflow-hidden">
                                        {audioHistory.map((level, i) => (<div key={i} className="w-[2px] sm:w-[2.5px] rounded-full transition-all duration-100" style={{ height: `${level}%`, backgroundColor: i > audioHistory.length - 8 ? '#f43f5e' : (i % 2 === 0 ? '#6366f1' : '#8b5cf6'), opacity: isPaused ? 0.2 : Math.max(0.4, (i / audioHistory.length)) }}></div>))}
                                    </div>
                                    <div className="flex items-center gap-2 sm:gap-3 pr-1 sm:pr-2 shrink-0">
                                        <button onClick={togglePause} className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-rose-600 text-white flex items-center justify-center hover:bg-rose-700 shadow-lg active:scale-90"><i className={`fas ${isPaused ? 'fa-play pl-0.5' : 'fa-pause'} text-xs sm:text-base`}></i></button>
                                        <button onClick={finalizeRecording} className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600 shadow-lg active:scale-90"><i className="fas fa-check text-sm sm:text-xl"></i></button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ── MULTIMEDIA PREVIEW PLAYER (FORCED Z-INDEX) ── */}
            {isPreviewing && previewUrl && (
                <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-xl animate-in fade-in duration-300 z-[999999]" style={{ zIndex: 999999 }} onClick={() => { setIsPreviewing(false); setPreviewUrl(null); setPreviewFileName(''); }}>
                    <div className={`w-full ${previewType === 'video' ? 'max-w-3xl' : (previewType === 'image' ? 'max-w-4xl' : 'max-w-md')} bg-white rounded-[32px] sm:rounded-[40px] p-6 sm:p-8 flex flex-col items-center gap-5 sm:gap-6 shadow-2xl scale-100 relative`} onClick={e => e.stopPropagation()}>
                        <button type="button" onClick={() => { setIsPreviewing(false); setPreviewUrl(null); setPreviewFileName(''); }} className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full bg-slate-100 text-slate-400 hover:text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-all active:scale-90 z-30"><i className="fas fa-times text-lg"></i></button>
                        
                        <div className="w-full flex flex-col items-center gap-3">
                            <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center shadow-inner ${previewType === 'video' ? 'bg-amber-50 text-amber-500' : (previewType === 'image' ? 'bg-sky-50 text-sky-500' : 'bg-indigo-50 text-indigo-600')}`}>
                                <i className={`fas ${previewType === 'video' ? 'fa-video' : (previewType === 'image' ? 'fa-image' : 'fa-music')} text-2xl sm:text-3xl`}></i>
                            </div>
                            <div className="text-center px-4 max-w-full">
                                <h3 className="text-lg sm:text-xl font-black text-slate-800 tracking-tight">
                                    {previewType === 'video' ? 'Execução de Vídeo' : (previewType === 'image' ? 'Visualização de Imagem' : 'Execução de Áudio')}
                                </h3>
                                {previewFileName ? (
                                    <p className="text-indigo-600 text-xs font-bold truncate max-w-md mx-auto mt-1" title={previewFileName}>
                                        {previewFileName}
                                    </p>
                                ) : (
                                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">
                                        Player de Mídia
                                    </p>
                                )}
                            </div>
                        </div>

                        {previewType === 'video' ? (
                            <div className="w-full aspect-video rounded-2xl sm:rounded-3xl overflow-hidden bg-black shadow-2xl border border-slate-100">
                                <video src={previewUrl} autoPlay playsInline controls className="w-full h-full object-contain"></video>
                            </div>
                        ) : previewType === 'image' ? (
                            <div className="w-full max-h-[65vh] rounded-2xl overflow-hidden bg-slate-100 flex items-center justify-center">
                                <img src={previewUrl} className="max-w-full max-h-[65vh] object-contain rounded-2xl" />
                            </div>
                        ) : (
                            <div className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-center">
                                <audio ref={previewAudioRef} src={previewUrl} autoPlay controls className="w-full accent-indigo-600"></audio>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* MODAL PASTA */}
            {isFolderModalOpen && (
                <div className="fixed inset-0 z-[200000] flex items-center justify-center p-4" style={{ zIndex: 200000 }}>
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => { setIsFolderModalOpen(false); setEditingFolder(null); }}></div>
                    <div className="relative w-full max-w-md bg-white rounded-[40px] shadow-2xl overflow-hidden">
                        <ModalHeader
                            title={editingFolder ? "Editar Pasta" : "Nova Pasta"}
                            subtitle={editingFolder ? "Atualize as configurações e projeto vinculado desta pasta." : "Crie uma nova pasta para organizar suas notas."}
                            icon={editingFolder ? "fas fa-folder-open" : "fas fa-folder-plus"}
                            onClose={() => { setIsFolderModalOpen(false); setEditingFolder(null); }}
                            roundedTop="rounded-t-[40px]"
                        />
                        <div className="p-6 sm:p-8">
                            <form onSubmit={e => {
                                e.preventDefault();
                                if (editingFolder) {
                                    folderForm.put(route('dashboard.private-notes.folders.update', { privateNoteFolder: editingFolder.id }), {
                                        onSuccess: () => {
                                            setIsFolderModalOpen(false);
                                            setEditingFolder(null);
                                            folderForm.reset();
                                        }
                                    });
                                } else {
                                    folderForm.post(route('dashboard.private-notes.folders.store'), {
                                        onSuccess: () => {
                                            setIsFolderModalOpen(false);
                                            setEditingFolder(null);
                                            folderForm.reset();
                                        }
                                    });
                                }
                            }}>
                                <div className="mb-4">
                                    <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">
                                        Nome da Pasta
                                    </label>
                                    <input 
                                        type="text" 
                                        autoFocus 
                                        value={folderForm.data.name} 
                                        onChange={e => folderForm.setData('name', e.target.value)} 
                                        placeholder="Nome da pasta..." 
                                        className="w-full px-5 py-4 rounded-2xl bg-slate-50 border border-slate-200 font-bold text-slate-700 text-base focus:ring-2 focus:ring-indigo-600 focus:outline-none" 
                                    />
                                </div>

                                {/* Vincular a Projeto (Apenas Admin/Super Admin) */}
                                {userIsAdmin && availableProjects?.length > 0 && (
                                    <div className="mb-4">
                                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">
                                            Vincular a um Projeto
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={folderForm.data.project_id || ''}
                                                onChange={e => folderForm.setData('project_id', e.target.value ? Number(e.target.value) : null)}
                                                className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 font-bold text-sm focus:ring-2 focus:ring-indigo-600 focus:outline-none appearance-none"
                                            >
                                                <option value="">Nenhum Projeto</option>
                                                {availableProjects.map(proj => (
                                                    <option key={proj.id} value={proj.id}>{proj.name}</option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                                <i className="fas fa-chevron-down text-xs"></i>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Fixar pasta no início da listagem */}
                                <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 cursor-pointer mb-6 border border-slate-100 hover:border-indigo-200 transition-all select-none">
                                    <input 
                                        type="checkbox"
                                        checked={Boolean(folderForm.data.is_pinned)}
                                        onChange={e => folderForm.setData('is_pinned', e.target.checked)}
                                        className="w-5 h-5 rounded-lg text-indigo-600 focus:ring-indigo-500 border-slate-300"
                                    />
                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                                        <i className="fas fa-thumbtack text-indigo-500"></i>
                                        <span>Fixar pasta no início da listagem</span>
                                    </div>
                                </label>

                                <button 
                                    type="submit" 
                                    disabled={folderForm.processing || !folderForm.data.name} 
                                    className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-indigo-700 disabled:opacity-50 transition-all"
                                >
                                    {editingFolder ? "Salvar Alterações" : "Criar Pasta"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.15); border-radius: 9999px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(0, 0, 0, 0.3); }
                .line-clamp-10 { display: -webkit-box; -webkit-line-clamp: 10; -webkit-box-orient: vertical; overflow: hidden; }
                .swal2-container { z-index: 1000000 !important; }
            `}</style>
            {/* ── MODAL MOVER PARA PASTA ── */}
            {isMoveModalOpen && (
                <div className="fixed inset-0 z-[200000] flex items-center justify-center p-4" style={{ zIndex: 200000 }}>
                    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setIsMoveModalOpen(false)}></div>
                    <div className="relative w-full max-w-md bg-white rounded-[40px] shadow-2xl overflow-hidden">
                        <ModalHeader
                            title="Mover para Pasta"
                            subtitle="Selecione o destino para as notas selecionadas."
                            icon="fas fa-folder-tree"
                            onClose={() => setIsMoveModalOpen(false)}
                            roundedTop="rounded-t-[40px]"
                        />
                        <div className="p-8">
                        
                        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
                            <button onClick={() => handleBulkMoveToFolder(null)} className="w-full p-4 rounded-2xl border border-slate-100 bg-slate-50 flex items-center gap-4 hover:border-indigo-600 transition-all group">
                                <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-all"><i className="fas fa-home"></i></div>
                                <span className="font-bold text-slate-600 group-hover:text-indigo-600">Raiz (Sem Pasta)</span>
                            </button>
                            
                            {folders.map(folder => {
                                const isSelfOrDescendant = selectedFolders.some(fId => String(fId) === String(folder.id) || isFolderDescendant(folder.id, fId));
                                return (
                                    <button 
                                        key={folder.id} 
                                        onClick={() => !isSelfOrDescendant && handleBulkMoveToFolder(folder.id)} 
                                        disabled={isSelfOrDescendant}
                                        title={isSelfOrDescendant ? "Não é possível mover para dentro de si mesma ou subpasta sua" : `Mover para ${folder.name}`}
                                        className={`w-full p-4 rounded-2xl border flex items-center gap-4 transition-all group ${
                                            isSelfOrDescendant 
                                                ? 'opacity-40 cursor-not-allowed border-slate-100 bg-slate-50' 
                                                : 'border-slate-100 bg-white hover:border-indigo-600'
                                        }`}
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-all"><i className="fas fa-folder"></i></div>
                                        <div className="text-left">
                                            <span className="block font-bold text-slate-600 group-hover:text-indigo-600">{folder.name}</span>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                                {isSelfOrDescendant ? 'Inválido (mesma pasta ou subpasta)' : `${folder.notes?.length || 0} Itens`}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
            )}

            {/* ── MODAL COMPARTILHAR NOTA ── */}
            {isShareModalOpen && sharingNote && (
                <div className="fixed inset-0 z-[200000] flex items-center justify-center p-3 sm:p-4" style={{ zIndex: 200000 }}>
                    <div 
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" 
                        onClick={() => setIsShareModalOpen(false)}
                    ></div>
                    <div className="relative w-full max-w-lg bg-white rounded-[36px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
                        <ModalHeader
                            title="Compartilhar Anotação"
                            subtitle={`Colabore na nota "${sharingNote.title || 'Sem título'}"`}
                            icon="fas fa-share-nodes"
                            onClose={() => setIsShareModalOpen(false)}
                            roundedTop="rounded-t-[36px]"
                        />

                        <div className="p-5 sm:p-7 overflow-y-auto custom-scrollbar flex flex-col gap-6">
                            {/* 1. Adicionar Pessoa */}
                            <div className="flex flex-col gap-3">
                                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                                    Adicionar Colaborador
                                </label>

                                {/* Input de Busca */}
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                        {isSearchingUsers ? (
                                            <i className="fas fa-circle-notch fa-spin text-xs text-indigo-500"></i>
                                        ) : (
                                            <i className="fas fa-search text-xs"></i>
                                        )}
                                    </div>
                                    <input
                                        type="text"
                                        value={userSearchQuery}
                                        onChange={(e) => handleSearchUsers(e.target.value)}
                                        placeholder="Buscar por nome, nome artístico ou e-mail..."
                                        className="w-full pl-9 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all outline-none"
                                    />

                                    {/* Dropdown de Resultados da Busca */}
                                    {userSearchResults.length > 0 && !selectedUserToShare && (
                                        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 max-h-48 overflow-y-auto custom-scrollbar z-30 p-1.5 space-y-1">
                                            {userSearchResults.map(u => {
                                                const isAlreadyShared = sharingNote.shares?.some(s => s.user_id === u.id || s.user?.id === u.id);
                                                return (
                                                    <div
                                                        key={u.id}
                                                        onClick={() => {
                                                            if (isAlreadyShared) return;
                                                            setSelectedUserToShare(u);
                                                            setUserSearchQuery('');
                                                            setUserSearchResults([]);
                                                        }}
                                                        className={`flex items-center justify-between p-2.5 rounded-xl transition-colors ${
                                                            isAlreadyShared 
                                                                ? 'opacity-50 cursor-not-allowed bg-slate-50' 
                                                                : 'hover:bg-indigo-50 cursor-pointer group'
                                                        }`}
                                                    >
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <UserAvatar user={u} size="w-8 h-8" textSize="text-xs" />
                                                            <div className="truncate">
                                                                <div className="text-xs font-bold text-slate-800 group-hover:text-indigo-600 truncate">
                                                                    {u.name} {u.nome_artistico ? `(${u.nome_artistico})` : ''}
                                                                </div>
                                                                <div className="text-[10px] text-slate-400 truncate">{u.email}</div>
                                                            </div>
                                                        </div>
                                                        {isAlreadyShared ? (
                                                            <span className="text-[10px] font-bold text-slate-400 bg-slate-200/60 px-2.5 py-1 rounded-lg">
                                                                Já adicionado
                                                            </span>
                                                        ) : (
                                                            <span className="text-[10px] font-bold text-indigo-600 bg-white group-hover:bg-indigo-600 group-hover:text-white px-2.5 py-1 rounded-lg border border-slate-100 transition-colors">
                                                                Selecionar
                                                            </span>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                    {userSearchQuery.trim().length >= 2 && !isSearchingUsers && userSearchResults.length === 0 && (
                                        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 text-center z-30">
                                            <span className="text-xs text-slate-400 font-medium">Nenhum usuário encontrado com "{userSearchQuery}".</span>
                                        </div>
                                    )}
                                </div>

                                {/* Usuário Selecionado Card */}
                                {selectedUserToShare && (
                                    <div className="p-3.5 bg-indigo-50/80 rounded-2xl border border-indigo-200/70 flex flex-col gap-3 animate-in fade-in zoom-in-95 duration-150">
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <UserAvatar user={selectedUserToShare} size="w-9 h-9" textSize="text-xs" />
                                                <div className="truncate">
                                                    <div className="text-xs font-black text-slate-800 truncate">
                                                        {selectedUserToShare.name} {selectedUserToShare.nome_artistico ? `(${selectedUserToShare.nome_artistico})` : ''}
                                                    </div>
                                                    <div className="text-[10px] text-slate-500 truncate">{selectedUserToShare.email}</div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedUserToShare(null)}
                                                className="w-7 h-7 rounded-lg bg-white/80 hover:bg-white text-slate-400 hover:text-rose-500 flex items-center justify-center transition-all shadow-xs"
                                                title="Desmarcar usuário"
                                            >
                                                <i className="fas fa-times text-xs"></i>
                                            </button>
                                        </div>

                                        {/* Opção Nova: Não permitir editar */}
                                        <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/90 border border-indigo-100 cursor-pointer transition-all select-none">
                                            <input
                                                type="checkbox"
                                                checked={shareNoEdit}
                                                onChange={(e) => setShareNoEdit(e.target.checked)}
                                                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 mt-0.5"
                                            />
                                            <div className="flex-1">
                                                <div className="text-[11px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                                                    <i className={`fas ${shareNoEdit ? 'fa-lock text-amber-500' : 'fa-lock-open text-slate-400'} text-[10px]`}></i>
                                                    Não permitir editar (Somente Leitura)
                                                </div>
                                                <p className="text-[10px] text-slate-500 leading-tight">
                                                    O colaborador poderá apenas visualizar o conteúdo sem salvar alterações.
                                                </p>
                                            </div>
                                        </label>

                                        {/* Botão de Conceder Acesso Imediato */}
                                        <button
                                            type="button"
                                            disabled={isSubmittingShare}
                                            onClick={() => handleAddShare()}
                                            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-md shadow-indigo-100 transition-all flex items-center justify-center gap-2"
                                        >
                                            {isSubmittingShare ? (
                                                <>
                                                    <i className="fas fa-circle-notch fa-spin text-xs"></i>
                                                    Compartilhando...
                                                </>
                                            ) : (
                                                <>
                                                    <i className="fas fa-user-plus text-xs"></i>
                                                    Adicionar à Nota
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* 2. Pessoas com Acesso */}
                            <div className="flex flex-col gap-3 pt-3 border-t border-slate-100">
                                <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                                        Pessoas com Acesso
                                    </label>
                                    <span className="text-[10px] font-bold text-slate-400">
                                        {(sharingNote.shares?.length || 0) + 1} membros
                                    </span>
                                </div>

                                <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                                    {/* Proprietário */}
                                    <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/70 border border-slate-100">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <UserAvatar user={user} size="w-8 h-8" textSize="text-xs" />
                                            <div className="truncate">
                                                <div className="text-xs font-bold text-slate-800 truncate">
                                                    {user.name} <span className="text-[10px] text-slate-400 font-normal">(Você)</span>
                                                </div>
                                                <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
                                            </div>
                                        </div>
                                        <span className="text-[9px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full shrink-0">
                                            Proprietário
                                        </span>
                                    </div>

                                    {/* Usuários Compartilhados */}
                                    {sharingNote.shares && sharingNote.shares.length > 0 ? (
                                        sharingNote.shares.map(share => (
                                            <div key={share.id} className="flex items-center justify-between p-3 rounded-2xl bg-white border border-slate-100 hover:border-slate-200 transition-all gap-2">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <UserAvatar user={share.user} size="w-8 h-8" textSize="text-xs" />
                                                    <div className="truncate">
                                                        <div className="text-xs font-bold text-slate-800 truncate">
                                                            {share.user?.name} {share.user?.nome_artistico ? `(${share.user.nome_artistico})` : ''}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 truncate">{share.user?.email}</div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    {/* Alternador de permissão */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleUpdateSharePermission(share, share.can_edit)}
                                                        className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all ${
                                                            share.can_edit
                                                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                                : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                                        }`}
                                                        title="Clique para alternar permissão"
                                                    >
                                                        <i className={`fas ${share.can_edit ? 'fa-edit' : 'fa-lock'} text-[9px]`}></i>
                                                        {share.can_edit ? 'Pode Editar' : 'Somente Leitura'}
                                                    </button>

                                                    {/* Botão Remover */}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveShare(share)}
                                                        className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-all"
                                                        title="Remover acesso"
                                                    >
                                                        <i className="fas fa-trash-alt text-xs"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-4 rounded-2xl bg-slate-50/50 border border-dashed border-slate-200 text-center">
                                            <p className="text-xs text-slate-400 font-medium">Esta nota ainda não foi compartilhada com ninguém.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                            <div className="text-[11px] text-slate-500 font-bold truncate">
                                {selectedUserToShare ? (
                                    <span className="text-indigo-600 flex items-center gap-1.5">
                                        <i className="fas fa-arrow-turn-down text-xs"></i>
                                        Clique em Concluir para confirmar adição
                                    </span>
                                ) : (
                                    <span>
                                        {sharingNote.shares?.length 
                                            ? `${sharingNote.shares.length} colaborador(es) com acesso` 
                                            : 'Nenhum colaborador adicionado'}
                                    </span>
                                )}
                            </div>
                            <button
                                type="button"
                                disabled={isSubmittingShare}
                                onClick={handleConcludeShareModal}
                                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md shadow-indigo-100 transition-all flex items-center gap-2 shrink-0"
                            >
                                {isSubmittingShare ? (
                                    <>
                                        <i className="fas fa-circle-notch fa-spin text-xs"></i>
                                        Salvando...
                                    </>
                                ) : selectedUserToShare ? (
                                    <>
                                        <i className="fas fa-check text-xs"></i>
                                        Adicionar e Concluir
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-check text-xs"></i>
                                        Concluir
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

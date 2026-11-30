import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const colors = [
    { name: 'white', bg: 'bg-white', border: 'border-slate-200', text: 'text-slate-800' },
    { name: 'rose', bg: 'bg-rose-100', border: 'border-rose-300', text: 'text-rose-900' },
    { name: 'amber', bg: 'bg-amber-100', border: 'border-amber-300', text: 'text-amber-900' },
    { name: 'emerald', bg: 'bg-emerald-100', border: 'border-emerald-300', text: 'text-emerald-900' },
    { name: 'sky', bg: 'bg-sky-100', border: 'border-sky-300', text: 'text-sky-900' },
    { name: 'indigo', bg: 'bg-indigo-100', border: 'border-indigo-300', text: 'text-indigo-900' },
    { name: 'purple', bg: 'bg-purple-100', border: 'border-purple-300', text: 'text-purple-900' },
];

const DashboardNoteModal = ({ note, onClose, onSave, onRemove }) => {
    const [data, setData] = useState({
        title: note.title || '',
        content: note.content || '',
        is_important: note.is_important,
        color: note.color || 'white'
    });

    const [isChecklistMode, setIsChecklistMode] = useState(
        note.content && (note.content.includes('[ ]') || note.content.includes('[x]'))
    );
    const [copiedIdx, setCopiedIdx] = useState(null);

    const handleCopyLine = (e, text, idx) => {
        e.stopPropagation();
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text);
            setCopiedIdx(idx);
            setTimeout(() => setCopiedIdx(null), 2000);
        }
    };

    const toggleChecklist = (lineIdx) => {
        const lines = data.content.split('\n');
        if (lines[lineIdx].trim().startsWith('[ ]')) {
            lines[lineIdx] = lines[lineIdx].replace('[ ]', '[x]');
        } else if (lines[lineIdx].trim().startsWith('[x]')) {
            lines[lineIdx] = lines[lineIdx].replace('[x]', '[ ]');
        }
        setData(prev => ({ ...prev, content: lines.join('\n') }));
    };

    // Auto-save logic
    useEffect(() => {
        const timer = setTimeout(() => {
            onSave(note.id, data);
        }, 1000);
        return () => clearTimeout(timer);
    }, [data.title, data.content, data.is_important, data.color]);

    const handleToggleStar = async () => {
        const newValue = !data.is_important;
        setData(prev => ({ ...prev, is_important: newValue }));
        
        await onSave(note.id, { ...data, is_important: newValue });
        
        if (!newValue) {
            onRemove(note.id);
            onClose();
        }
    };

    const theme = colors.find(c => c.name === data.color) || colors[0];

    return (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}></div>
            <div className={`relative w-full max-w-3xl ${theme.bg} rounded-[32px] shadow-2xl p-8 pb-6 flex flex-col max-h-[90vh] transition-colors`}>
                <div className="flex items-center justify-between mb-6">
                    <input 
                        className="text-3xl font-black text-slate-800 border-none focus:ring-0 w-full placeholder-slate-200"
                        value={data.title}
                        onChange={e => setData(prev => ({...prev, title: e.target.value}))}
                        placeholder="Título..."
                    />
                    <div className="flex items-center gap-2 shrink-0">
                        <button 
                            onClick={() => setIsChecklistMode(!isChecklistMode)}
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${isChecklistMode ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-400 hover:bg-indigo-50 hover:text-indigo-500'}`}
                            title="Modo Checklist"
                        >
                            <i className="fas fa-tasks"></i>
                        </button>
                        <button 
                            onClick={handleToggleStar}
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${data.is_important ? 'bg-amber-100 text-amber-500 shadow-md' : 'bg-slate-100 text-slate-400 hover:bg-amber-50 hover:text-amber-500'}`}
                            title="Remover das Notas Importantes"
                        >
                            <i className="fas fa-star"></i>
                        </button>
                        <button 
                            onClick={onClose}
                            className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 hover:bg-rose-500 hover:text-white transition-all"
                        >
                            <i className="fas fa-times"></i>
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 min-h-[300px]">
                    {isChecklistMode ? (
                        <div className="flex flex-col gap-2.5">
                            {data.content.split('\n').map((line, idx) => {
                                const isChecklist = line.trim().startsWith('[ ]') || line.trim().startsWith('[x]');
                                if (isChecklist) {
                                    const checked = line.trim().startsWith('[x]');
                                    const text = line.trim().substring(3).trim();
                                    return (
                                        <div 
                                            key={idx} 
                                            onClick={() => toggleChecklist(idx)}
                                            className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-white/70 hover:bg-white cursor-pointer select-none border border-slate-100/80 shadow-xs hover:shadow-sm transition-all group"
                                        >
                                            <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                                <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border-2 transition-all ${
                                                    checked ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' : 'bg-white border-slate-300 text-transparent group-hover:border-indigo-400'
                                                }`}>
                                                    <i className="fas fa-check text-[11px] font-black"></i>
                                                </div>
                                                <span className={`text-slate-700 font-bold text-sm sm:text-base leading-snug break-words ${
                                                    checked ? 'line-through text-slate-400' : ''
                                                }`}>
                                                    {text || 'Tarefa sem descrição'}
                                                </span>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={(e) => handleCopyLine(e, text, idx)}
                                                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all flex-shrink-0 ${
                                                    copiedIdx === idx
                                                        ? 'bg-emerald-100 text-emerald-700 shadow-xs'
                                                        : 'bg-slate-100/70 hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 opacity-60 group-hover:opacity-100'
                                                }`}
                                                title={copiedIdx === idx ? 'Copiado!' : 'Copiar texto'}
                                            >
                                                <i className={`fas ${copiedIdx === idx ? 'fa-check text-emerald-600' : 'fa-copy'} text-xs`} />
                                            </button>
                                        </div>
                                    );
                                } else {
                                    if (!line.trim()) return <div key={idx} className="h-4"></div>;
                                    return <p key={idx} className="text-slate-800 font-bold text-base px-1 leading-relaxed mb-2">{line}</p>;
                                }
                            })}
                        </div>
                    ) : (

                        <textarea 
                            value={data.content}
                            onChange={e => setData(prev => ({...prev, content: e.target.value}))}
                            placeholder="Comece a escrever..."
                            className="w-full h-full min-h-[300px] bg-transparent border-none focus:ring-0 text-slate-600 font-bold text-lg resize-none p-1"
                        ></textarea>
                    )}
                </div>

                {/* FOOTER CONTROLS */}
                <div className="mt-6 pt-6 border-t border-black/5 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2">
                        {colors.map(color => (
                            <button 
                                key={color.name}
                                onClick={() => {
                                    setData(prev => ({...prev, color: color.name}));
                                    onSave(note.id, { ...data, color: color.name });
                                }}
                                className={`w-8 h-8 rounded-xl border-2 transition-all shadow-sm ${color.bg} ${data.color === color.name ? 'border-indigo-400 scale-110 ring-2 ring-indigo-100 ring-offset-1' : 'border-black/5 hover:border-black/20'}`}
                                title={`Cor: ${color.name}`}
                            />
                        ))}
                    </div>
                    
                    <a href={`/escritorio-virtual/notas?edit_note=${note.id}`} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-indigo-200">
                        Abrir Nota Completa <i className="fas fa-external-link-alt ml-2"></i>
                    </a>
                </div>
            </div>
        </div>
    );
};


const clampPosition = (x, y, cardWidth = 240, cardHeight = 200) => {
    const sidebarEl = document.querySelector('aside');
    let minX = 16;
    if (sidebarEl && window.innerWidth >= 1024) {
        const rect = sidebarEl.getBoundingClientRect();
        if (rect.right > 0) {
            minX = rect.right + 16;
        }
    } else {
        minX = 16;
    }

    const maxX = Math.max(minX, window.innerWidth - cardWidth - 16);
    const minY = 84;
    const maxY = Math.max(minY, window.innerHeight - cardHeight - 20);

    return {
        x: Math.min(Math.max(x, minX), maxX),
        y: Math.min(Math.max(y, minY), maxY)
    };
};

const DraggableNote = ({ note, theme, onPositionChange, zIndex, setZIndex, onOpen }) => {
    const initialRawX = note.position_x !== null ? note.position_x : Math.floor(window.innerWidth / 2 - 100 + (Math.random() * 50));
    const initialRawY = note.position_y !== null ? note.position_y : Math.floor(window.innerHeight / 2 - 100 + (Math.random() * 50));

    const [position, setPosition] = useState(() => clampPosition(initialRawX, initialRawY));
    const [isDragging, setIsDragging] = useState(false);
    const dragRef = useRef({ startX: 0, startY: 0, initialX: 0, initialY: 0 });
    const [localZIndex, setLocalZIndex] = useState(zIndex || 50);

    const handleStart = (clientX, clientY) => {
        setIsDragging(true);
        const newZ = setZIndex();
        setLocalZIndex(newZ);

        dragRef.current = {
            startX: clientX,
            startY: clientY,
            initialX: position.x,
            initialY: position.y
        };
    };

    const handleMouseDown = (e) => handleStart(e.clientX, e.clientY);
    const handleTouchStart = (e) => {
        if (e.touches && e.touches[0]) {
            handleStart(e.touches[0].clientX, e.touches[0].clientY);
        }
    };

    const handleMove = (clientX, clientY) => {
        if (!isDragging) return;
        const deltaX = clientX - dragRef.current.startX;
        const deltaY = clientY - dragRef.current.startY;

        const rawX = dragRef.current.initialX + deltaX;
        const rawY = dragRef.current.initialY + deltaY;

        setPosition(clampPosition(rawX, rawY));
    };

    const handleMouseMove = (e) => handleMove(e.clientX, e.clientY);
    const handleTouchMove = (e) => {
        if (e.touches && e.touches[0]) {
            handleMove(e.touches[0].clientX, e.touches[0].clientY);
        }
    };

    const handleEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);
        onPositionChange(note.id, position.x, position.y);
    };

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleEnd);
            window.addEventListener('touchmove', handleTouchMove);
            window.addEventListener('touchend', handleEnd);
        } else {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleEnd);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleEnd);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleEnd);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleEnd);
        };
    }, [isDragging, position]);

    // Keep cards clamped if sidebar expands/collapses or screen resizes
    useEffect(() => {
        const updateBounds = () => {
            if (!isDragging) {
                setPosition(prev => {
                    const clamped = clampPosition(prev.x, prev.y);
                    if (clamped.x !== prev.x || clamped.y !== prev.y) {
                        onPositionChange(note.id, clamped.x, clamped.y);
                        return clamped;
                    }
                    return prev;
                });
            }
        };

        window.addEventListener('resize', updateBounds);
        const interval = setInterval(updateBounds, 300);

        return () => {
            window.removeEventListener('resize', updateBounds);
            clearInterval(interval);
        };
    }, [isDragging, note.id]);

    return (
        <div 
            style={{ 
                left: position.x,
                top: position.y,
                zIndex: localZIndex,
                position: 'fixed',
                width: '240px'
            }}
            className={`flex flex-col rounded-xl shadow-xl transition-shadow ${isDragging ? 'shadow-2xl opacity-90 scale-105' : ''} ${theme.bg} ${theme.border} border pointer-events-auto`}
        >
            {/* DRAG HANDLE */}
            <div 
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                className={`p-2 pt-3 flex justify-between items-center ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} select-none touch-none`}
            >
                <i className="fas fa-grip-horizontal text-black/20 text-xs pl-2"></i>
            </div>
            
            {/* CONTENT */}
            <div className="p-4 pt-0">
                <h4 className={`font-black text-sm mb-1 pr-4 ${theme.text} line-clamp-2 leading-tight`}>{note.title || 'Sem Título'}</h4>
                <p className={`${theme.text} text-xs opacity-80 line-clamp-6 leading-relaxed font-medium whitespace-pre-wrap`}>{note.content}</p>
                {note.attachments && note.attachments.length > 0 && (
                    <div className="mt-3 flex items-center gap-1">
                        <i className="fas fa-paperclip text-[10px] text-black/40"></i>
                        <span className="text-[10px] font-bold text-black/40">{note.attachments.length} anexo(s)</span>
                    </div>
                )}

                <div className="mt-4 flex justify-end">
                    <button 
                        onClick={() => onOpen(note)}
                        className="text-[10px] font-bold uppercase tracking-widest bg-white/50 hover:bg-white px-3 py-1.5 rounded-lg transition-all"
                    >
                        Abrir Nota <i className="fas fa-external-link-alt ml-1"></i>
                    </button>
                </div>
            </div>
        </div>
    );
};


export default function ImportantNotesSidebar() {
    const [importantNotes, setImportantNotes] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [editingNote, setEditingNote] = useState(null);
    const topZIndex = useRef(50);

    const getNextZIndex = () => {
        topZIndex.current += 1;
        return topZIndex.current;
    };

    const fetchImportantNotes = async () => {
        setIsLoading(true);
        try {
            const response = await axios.get('/escritorio-virtual/notas/importantes');
            if (response.data && response.data.notes) {
                setImportantNotes(response.data.notes);
                window.dispatchEvent(new CustomEvent('importantNotesCountUpdated', { detail: { count: response.data.notes.length } }));
            }
        } catch (error) {
            console.error('Erro ao carregar notas importantes', error);
        } finally {
            setIsLoading(false);
        }
    };

    const updateNoteData = async (noteId, updates) => {
        try {
            const note = importantNotes.find(n => n.id === noteId);
            if (!note) return;

            const payload = {
                title: note.title,
                content: note.content,
                color: note.color,
                is_pinned: note.is_pinned,
                folder_id: note.folder_id,
                is_important: note.is_important,
                position_x: note.position_x,
                position_y: note.position_y,
                ...updates,
                _method: 'put'
            };

            await axios.post(`/escritorio-virtual/notas/${noteId}`, payload);
            
            // Update local state
            setImportantNotes(prev => prev.map(n => n.id === noteId ? { ...n, ...updates } : n));
        } catch (error) {
            console.error('Erro ao atualizar nota', error);
        }
    };

    useEffect(() => {
        fetchImportantNotes();

        const handleUpdate = () => {
            fetchImportantNotes();
        };

        window.addEventListener('importantNotesUpdated', handleUpdate);
        return () => window.removeEventListener('importantNotesUpdated', handleUpdate);
    }, []);



    if (importantNotes.length === 0) {
        return null;
    }

    return (
        <>
            {/* Desktop Draggable Floating Notes */}
            <div className="hidden lg:block pointer-events-none fixed inset-0 z-[40]">
                {/* 
                  Pointer events none on the wrapper allows clicks to pass through to the dashboard below,
                  but pointer-events-auto on the DraggableNote itself allows it to be clicked.
                */}
                <div className="w-full h-full relative">
                    {importantNotes.map((note, index) => {
                        const theme = colors.find(c => c.name === note.color) || colors[0];
                        return (
                            <DraggableNote 
                                key={note.id} 
                                note={note} 
                                theme={theme} 
                                onPositionChange={(id, x, y) => updateNoteData(id, { position_x: x, position_y: y })} 
                                zIndex={50 + index}
                                setZIndex={getNextZIndex}
                                onOpen={setEditingNote}
                            />
                        );
                    })}
                </div>
            </div>

            {/* Dashboard Local Note Modal */}
            {editingNote && (
                <DashboardNoteModal 
                    note={editingNote}
                    onClose={() => setEditingNote(null)}
                    onSave={(id, updatedData) => {
                        updateNoteData(id, updatedData);
                    }}
                    onRemove={(id) => {
                        setImportantNotes(prev => prev.filter(n => n.id !== id));
                    }}
                />
            )}

            {/* Mobile FAB */}
            <div className="lg:hidden fixed bottom-44 right-8 z-40">
                <button
                    onClick={() => setIsOpen(true)}
                    className="w-14 h-14 bg-amber-400 hover:bg-amber-500 text-white rounded-2xl shadow-xl shadow-amber-200 flex items-center justify-center transition-all hover:scale-105 relative"
                >
                    <i className="fas fa-star text-xl"></i>
                    <span className="absolute -top-2 -right-2 w-6 h-6 bg-rose-500 text-white rounded-full text-[10px] font-black flex items-center justify-center shadow-md border-2 border-white">
                        {importantNotes.length}
                    </span>
                </button>
            </div>

            {/* Mobile Modal */}
            {isOpen && (
                <div className="fixed inset-0 z-[10000] lg:hidden flex items-end sm:items-center justify-center p-4">
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsOpen(false)}></div>
                    <div className="bg-slate-50 w-full max-w-md max-h-[85vh] rounded-[32px] shadow-2xl relative z-10 flex flex-col overflow-hidden animate-in slide-in-from-bottom-8">
                        <div className="p-6 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-500 flex items-center justify-center shadow-inner">
                                    <i className="fas fa-star"></i>
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 tracking-tight">Notas Importantes</h3>
                                </div>
                            </div>
                            <button onClick={() => setIsOpen(false)} className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 flex items-center justify-center hover:bg-rose-50 hover:text-rose-500 transition-all">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4 bg-slate-50">
                            {importantNotes.map(note => {
                                const theme = colors.find(c => c.name === note.color) || colors[0];
                                return (
                                    <div key={note.id} className={`p-5 rounded-2xl border shadow-sm ${theme.bg} ${theme.border} relative`}>
                                        <h4 className={`font-black text-base mb-2 pr-6 ${theme.text}`}>{note.title || 'Sem Título'}</h4>
                                        <p className={`${theme.text} text-sm opacity-80 leading-relaxed font-medium whitespace-pre-wrap`}>{note.content}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

import React, { useState, useRef } from 'react';
import { UploadCloud, Music, FileAudio, Disc, X, AlertCircle } from 'lucide-react';

export default function AudioUploader({ 
    onFileSelected, 
    onTrackSelected, 
    userMusics = [], 
    isLoading = false,
    loadingMessage = '',
    loadingPercent = 0,
    onCancel = null
}) {
    const [isDragging, setIsDragging] = useState(false);
    const [showLibraryModal, setShowLibraryModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const fileInputRef = useRef(null);

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            const file = files[0];
            if (isValidAudioFile(file)) {
                onFileSelected(file);
            } else {
                alert('Por favor, selecione um arquivo de áudio válido (WAV, MP3, OGG, FLAC ou AAC).');
            }
        }
    };

    const handleFileInputChange = (e) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            onFileSelected(files[0]);
        }
    };

    const isValidAudioFile = (file) => {
        if (!file) return false;
        const validTypes = ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/mp3', 'audio/mpeg', 'audio/ogg', 'audio/flac', 'audio/x-flac', 'audio/aac', 'audio/m4a', 'audio/x-m4a'];
        if (validTypes.includes(file.type.toLowerCase())) return true;
        const ext = file.name.split('.').pop().toLowerCase();
        return ['wav', 'mp3', 'ogg', 'flac', 'aac', 'm4a'].includes(ext);
    };

    const filteredMusics = userMusics.filter(m => 
        m.title?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="w-full">
            {isLoading ? (
                <div className="w-full p-8 md:p-14 rounded-3xl bg-white border border-purple-200 flex flex-col items-center justify-center text-center shadow-lg relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-50 via-transparent to-pink-50 animate-pulse pointer-events-none" />
                    
                    <div className="w-16 h-16 rounded-2xl bg-purple-100 border border-purple-200 flex items-center justify-center mb-5 text-purple-600 animate-spin">
                        <Disc className="w-8 h-8" />
                    </div>

                    <h3 className="text-xl font-bold text-slate-900 mb-2">
                        {loadingMessage || 'Processando Áudio...'}
                    </h3>
                    <p className="text-xs text-slate-500 mb-6 max-w-md">
                        Processando diretamente no seu navegador em alta fidelidade Float32Array PCM.
                    </p>

                    <div className="w-full max-w-md bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200 mb-3">
                        <div 
                            className="bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(5, loadingPercent)}%` }}
                        />
                    </div>
                    <span className="text-xs font-mono text-purple-700 font-bold mb-6">
                        {Math.round(loadingPercent)}%
                    </span>

                    {onCancel && (
                        <button
                            type="button"
                            onClick={onCancel}
                            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors cursor-pointer"
                        >
                            Cancelar
                        </button>
                    )}
                </div>
            ) : (
                <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`group relative w-full p-8 md:p-14 rounded-3xl border-2 border-dashed transition-all duration-300 cursor-pointer flex flex-col items-center justify-center text-center overflow-hidden ${
                        isDragging 
                            ? 'border-purple-600 bg-purple-50/70 scale-[1.008]' 
                            : 'border-slate-300 hover:border-purple-500 bg-white hover:bg-purple-50/20 shadow-sm hover:shadow-md'
                    }`}
                >
                    <input 
                        type="file" 
                        ref={fileInputRef}
                        onChange={handleFileInputChange}
                        accept="audio/*,.wav,.mp3,.ogg,.flac,.aac,.m4a"
                        className="hidden" 
                    />

                    <div className="w-16 h-16 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center mb-4 text-purple-600 group-hover:scale-110 group-hover:bg-purple-600 group-hover:text-white transition-all duration-300 shadow-xs">
                        <UploadCloud className="w-8 h-8" />
                    </div>

                    <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2">
                        Arraste seu áudio aqui ou <span className="text-purple-600 group-hover:underline">selecione um arquivo</span>
                    </h3>
                    <p className="text-xs md:text-sm text-slate-500 mb-4 max-w-md">
                        Suporta <strong className="text-slate-800">WAV</strong> e <strong className="text-slate-800">MP3</strong> em alta resolução. Processamento 100% local no seu navegador com Web Audio API.
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            WAV (PCM)
                        </span>
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            MP3
                        </span>
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            OGG / FLAC
                        </span>
                    </div>

                    {userMusics.length > 0 && (
                        <div className="mt-6 pt-5 border-t border-slate-200/80 w-full max-w-sm flex items-center justify-center">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowLibraryModal(true);
                                }}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 transition-all shadow-xs cursor-pointer"
                            >
                                <Music className="w-3.5 h-3.5" />
                                Escolher da Minha Biblioteca ({userMusics.length})
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Modal de Músicas Salvas (Light Mode) */}
            {showLibraryModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
                    <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
                                    <Music className="w-4 h-4" />
                                </div>
                                <h3 className="text-base font-bold text-slate-900">Minhas Obras Cadastradas</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowLibraryModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="mt-4 mb-3">
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar por título..."
                                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600"
                            />
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                            {filteredMusics.length === 0 ? (
                                <p className="text-xs text-slate-400 text-center py-8">Nenhuma obra encontrada.</p>
                            ) : (
                                filteredMusics.map(music => (
                                    <div
                                        key={music.id}
                                        onClick={() => {
                                            setShowLibraryModal(false);
                                            onTrackSelected(music);
                                        }}
                                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-purple-50/80 border border-slate-200/80 hover:border-purple-300 cursor-pointer transition-all group"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            {music.cover_image ? (
                                                <img 
                                                    src={music.cover_image} 
                                                    alt={music.title} 
                                                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                                                />
                                            ) : (
                                                <div className="w-10 h-10 rounded-lg bg-slate-200 flex items-center justify-center text-slate-500 flex-shrink-0">
                                                    <FileAudio className="w-5 h-5" />
                                                </div>
                                            )}
                                            <div className="truncate">
                                                <h4 className="text-xs font-semibold text-slate-900 group-hover:text-purple-700 transition-colors truncate">
                                                    {music.title}
                                                </h4>
                                                <span className="text-[10px] text-slate-500">
                                                    {music.duration ? `${music.duration}s` : 'Áudio disponível'}
                                                </span>
                                            </div>
                                        </div>

                                        <span className="text-[11px] font-semibold text-purple-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                            Analisar →
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

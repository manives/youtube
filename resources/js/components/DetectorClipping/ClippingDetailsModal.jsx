import React, { useState } from 'react';
import { X, Layers, Play, Search, Filter } from 'lucide-react';
import { formatTimeWithMs } from '../../Audio/clipping/audioMath';

export default function ClippingDetailsModal({
    isOpen,
    onClose,
    clippingEvents = [],
    onSelectEvent,
}) {
    const [channelFilter, setChannelFilter] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');

    if (!isOpen) return null;

    const filteredEvents = clippingEvents.filter(evt => {
        if (channelFilter === '0' && evt.channel !== 0) return false;
        if (channelFilter === '1' && evt.channel !== 1) return false;
        if (searchTerm) {
            const timeStr = formatTimeWithMs(evt.startTime);
            const idStr = String(evt.id);
            const term = searchTerm.toLowerCase();
            return timeStr.includes(term) || idStr.includes(term) || evt.channelLabel.toLowerCase().includes(term);
        }
        return true;
    });

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
            <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-red-100 text-red-600">
                            <Layers className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-slate-900">
                                Ocorrências de Clipping ({clippingEvents.length})
                            </h3>
                            <p className="text-xs text-slate-500">
                                Clique em qualquer evento para posicionar o cursor e ouvir o trecho.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Filtros e Busca */}
                <div className="flex flex-col sm:flex-row items-center gap-3 my-4">
                    <div className="relative flex-1 w-full">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar por ID, tempo ou canal..."
                            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-600"
                        />
                    </div>

                    <div className="flex items-center gap-1.5 w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={() => setChannelFilter('all')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                channelFilter === 'all'
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Todos ({clippingEvents.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setChannelFilter('0')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                channelFilter === '0'
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Canal L
                        </button>
                        <button
                            type="button"
                            onClick={() => setChannelFilter('1')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                channelFilter === '1'
                                    ? 'bg-purple-600 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Canal R
                        </button>
                    </div>
                </div>

                {/* Lista de Eventos */}
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                    {filteredEvents.length === 0 ? (
                        <div className="py-12 text-center text-slate-400 text-xs">
                            Nenhuma ocorrência encontrada para este filtro.
                        </div>
                    ) : (
                        filteredEvents.map(evt => (
                            <div
                                key={evt.id}
                                onClick={() => {
                                    onSelectEvent(evt);
                                    onClose();
                                }}
                                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-red-50/70 border border-slate-200/80 hover:border-red-300 cursor-pointer transition-all group"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 group-hover:border-red-300 group-hover:bg-red-100 flex items-center justify-center text-slate-600 group-hover:text-red-600 transition-colors shadow-xs">
                                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-bold text-slate-900 group-hover:text-red-700">
                                                CLIPPING #{evt.id}
                                            </span>
                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-200/80 text-slate-700">
                                                {evt.channelLabel}
                                            </span>
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                            {formatTimeWithMs(evt.startTime)} ({evt.durationMs.toFixed(2)} ms)
                                        </div>
                                    </div>
                                </div>

                                <div className="text-right">
                                    <div className="text-xs font-mono font-bold text-purple-700">
                                        {evt.lengthSamples} samples
                                    </div>
                                    <div className="text-[10px] font-mono text-slate-400">
                                        Pico: <span className="text-red-600 font-semibold">{evt.peakDbfs.toFixed(1)} dBFS</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

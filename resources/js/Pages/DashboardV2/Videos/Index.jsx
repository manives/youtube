import React, { useState } from 'react';
import { Head, router, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/DashboardV2/Pagination';
import VideoPreviewModal from '@/Components/DashboardV2/Modals/VideoPreviewModal';

export default function Index({ user, videos, availableResolutions, resolution, hitmaker_url }) {
    const [previewVideo, setPreviewVideo] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [viewMode, setViewMode] = useState('grid');
    const [searchTerm, setSearchTerm] = useState('');

    const handleFilterChange = (key, value) => {
        const params = { resolution, search: searchTerm, ...{ [key]: value } };
        router.get('/escritorio-virtual/videos', params, {
            preserveState: true,
            preserveScroll: true,
            replace: true
        });
    };

    const handleSearch = (e) => {
        const value = e.target.value;
        setSearchTerm(value);
        // Debounce simples ou trigger imediato conforme preferência. Aqui faremos via Enter ou blur para evitar muitas requisições
    };

    const onSearchKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleFilterChange('search', searchTerm);
        }
    };

    const handleDelete = (id) => {
        if (!confirm('Tem certeza que deseja remover este vídeo do seu histórico?')) return;
        router.delete(`/escritorio-virtual/videos/${id}`, {
            preserveScroll: true,
        });
    };

    const headerActions = (
        <div className="flex items-center gap-4">
            <div className="bg-white border border-slate-100 p-1.5 rounded-2xl flex items-center shadow-sm">
                <button 
                    onClick={() => setViewMode('list')}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
                    title="Visualização em Lista"
                >
                    <i className="fas fa-list-ul text-sm"></i>
                </button>
                <button 
                    onClick={() => setViewMode('grid')}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-50'}`}
                    title="Visualização em Grade"
                >
                    <i className="fas fa-th-large text-sm"></i>
                </button>
            </div>

            <a
                href={hitmaker_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all"
            >
                <i className="fas fa-plus"></i>
                Novo Vídeo
            </a>
        </div>
    );

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Vídeos Hitmaker"
            headerActions={headerActions}
        >
            <Head title="Vídeos Hitmaker" />

            {/* ── Filtros ── */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-6 flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                    <i className="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                    <input
                        type="text"
                        placeholder="Buscar vídeo..."
                        value={searchTerm}
                        onChange={handleSearch}
                        onKeyDown={onSearchKeyDown}
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
                    />
                </div>
                <select
                    value={resolution || ''}
                    onChange={e => handleFilterChange('resolution', e.target.value)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 bg-white min-w-[160px]"
                >
                    <option value="">Todas as resoluções</option>
                    {(availableResolutions || []).map(res => (
                        <option key={res} value={res}>{res}</option>
                    ))}
                </select>
            </div>

            {videos.data.length === 0 ? (
                 <div className="text-center py-16 sm:py-20 px-6 sm:px-10 bg-white shadow-sm border border-slate-100 rounded-3xl">
                     <div className="w-16 h-16 bg-indigo-50 text-indigo-400 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
                         <i className="fas fa-video-slash"></i>
                     </div>
                     <h3 className="text-xl font-bold text-slate-800">Nenhum vídeo ainda!</h3>
                     <p className="text-slate-500 max-w-sm mx-auto mt-2 text-sm leading-relaxed px-4">
                         Você ainda não gerou nenhum clipe com a I.A ou não há resultados para esse filtro.
                     </p>
                     <Link href="/hitmaker/pro-engine" className="mt-6 px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-600/30 hover:bg-indigo-700 active:scale-95 transition-all inline-block">
                         Gerar Meu Primeiro Vídeo
                     </Link>
                 </div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                    {videos.data.map(v => (
                        <div key={v.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 group flex flex-col transition-all hover:shadow-xl hover:shadow-indigo-900/5 hover:-translate-y-1">
                            <div 
                                className="aspect-video bg-slate-900 relative cursor-pointer group"
                                onClick={() => {
                                    if (v.video_id) {
                                        setPreviewVideo(v);
                                        setIsModalOpen(true);
                                    }
                                }}
                            >
                                {/* Thumbnail */}
                                {v.video_id ? (
                                    <img 
                                        src={v.thumbnail || `https://hitmaker-gen.s3.amazonaws.com/generated/${v.video_id}_thumb.jpg`} 
                                        alt="Thumbnail" 
                                        className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" 
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = 'https://placehold.co/600x400/1e293b/64748b?text=Preview+Indisponível';
                                        }}
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-700">
                                        <i className="fas fa-circle-notch fa-spin text-3xl"></i>
                                    </div>
                                )}

                                {/* Play Overlay */}
                                {v.video_id && (
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                                            <i className="fas fa-play ml-1"></i>
                                        </div>
                                    </div>
                                )}
                                
                                <div className="absolute top-3 left-3 flex gap-2">
                                     <span className="px-2 py-1 bg-black/60 backdrop-blur text-white text-[10px] font-bold uppercase rounded border border-white/10">
                                         {v.resolution || '1080p'}
                                     </span>
                                     <span className={`px-2 py-1 backdrop-blur text-white text-[10px] font-bold uppercase rounded border border-white/10 ${v.video_id ? 'bg-emerald-500/80' : 'bg-amber-500/80'}`}>
                                         {v.video_id ? 'Pronto' : 'Processando'}
                                     </span>
                                </div>
                            </div>
                            <div className="p-5 flex-1 flex flex-col justify-between">
                                <div>
                                    <h3 className="font-bold text-slate-800 line-clamp-1">{v.prompt || 'Clipe sem título'}</h3>
                                    <p className="text-xs text-slate-500 mt-1"><i className="far fa-clock mr-1"></i> {new Date(v.created_at).toLocaleDateString()}</p>
                                </div>
                                <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between items-center">
                                    <span className="text-xs font-semibold text-slate-400">ID: #{v.id}</span>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={() => handleDelete(v.id)}
                                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors"
                                            title="Excluir"
                                        >
                                            <i className="fas fa-trash-alt text-xs"></i>
                                        </button>
                                        <a 
                                            href={`/hitmaker/api/video/download/${v.video_id}`}
                                            download
                                            disabled={!v.video_id} 
                                            className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${v.video_id ? 'bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white' : 'bg-slate-50 text-slate-300 cursor-not-allowed'}`}
                                            title="Baixar"
                                        >
                                            <i className="fas fa-download"></i>
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                /* List View */
                <div className="grid gap-4">
                    {videos.data.map(v => (
                        <div
                            key={v.id}
                            className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-indigo-100 transition-all p-4 flex items-center gap-5 group relative overflow-hidden"
                        >
                             <div 
                                className="relative w-20 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-slate-900 flex items-center justify-center shadow-sm cursor-pointer group/play-list"
                                onClick={() => v.video_id && (setPreviewVideo(v), setIsModalOpen(true))}
                            >
                                {v.video_id ? (
                                    <img
                                        src={v.thumbnail || `https://hitmaker-gen.s3.amazonaws.com/generated/${v.video_id}_thumb.jpg`}
                                        alt={v.music_name}
                                        className="w-full h-full object-cover"
                                        onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/200x120/1e293b/64748b?text=Preview'; }}
                                    />
                                ) : (
                                    <i className="fas fa-circle-notch fa-spin text-indigo-400"></i>
                                )}

                                <div className={`absolute inset-0 flex items-center justify-center transition-all bg-black/30 backdrop-blur-[1px] opacity-0 group-hover/play-list:opacity-100`}>
                                    <div className="w-8 h-8 rounded-full bg-white text-indigo-600 flex items-center justify-center shadow-lg transform scale-75 group-hover/play-list:scale-90 transition-transform">
                                        <i className="fas fa-play text-[10px] ml-0.5"></i>
                                    </div>
                                </div>
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="font-black text-slate-800 text-base truncate">{v.music_name || v.prompt || 'Sem título'}</h3>
                                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${v.video_id ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
                                        {v.video_id ? 'Pronto' : 'Processando'}
                                    </span>
                                </div>
                                <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 font-medium">
                                    <span><i className="far fa-calendar-alt mr-1"></i> {new Date(v.created_at).toLocaleDateString()}</span>
                                    {v.resolution && (
                                        <span><i className="fas fa-expand mr-1"></i> {v.resolution}</span>
                                    )}
                                    <span><i className="fas fa-hashtag mr-1"></i> ID #{v.id}</span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                <button
                                    onClick={() => { setPreviewVideo(v); setIsModalOpen(true); }}
                                    className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-100 transition-colors"
                                    title="Visualizar"
                                >
                                    <i className="fas fa-eye text-sm"></i>
                                </button>
                                <a
                                    href={`/hitmaker/api/video/download/${v.video_id}`}
                                    download
                                    className="w-9 h-9 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center hover:bg-slate-100 transition-colors"
                                    title="Baixar"
                                >
                                    <i className="fas fa-download text-sm"></i>
                                </a>
                                <button
                                    onClick={() => handleDelete(v.id)}
                                    className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center hover:bg-rose-100 transition-colors"
                                    title="Excluir"
                                >
                                    <i className="fas fa-trash-alt text-sm"></i>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Pagination links={videos.links} />

            <VideoPreviewModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                video={previewVideo} 
            />
        </AuthenticatedLayout>
    );
}

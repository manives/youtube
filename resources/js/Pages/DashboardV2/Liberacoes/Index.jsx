import React, { useState, useMemo } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/DashboardV2/Pagination';

const STATUS_CONFIG = {
    'Aguardando Pagamento': { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: 'fa-clock' },
    'Contratos Gerados': { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: 'fa-check-double' },
    'Pendente': { color: 'bg-rose-100 text-rose-700 border-rose-200', icon: 'fa-triangle-exclamation' },
    'Parcialmente Gerado': { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: 'fa-spinner' },
    '🔴 Cancelado (Estornado)': { color: 'bg-rose-100 text-rose-700 border-rose-200 font-bold', icon: 'fa-ban' },
    '🔴 Cancelado': { color: 'bg-slate-100 text-slate-700 border-slate-200 font-bold', icon: 'fa-ban' },
    'Cancelado': { color: 'bg-slate-100 text-slate-700 border-slate-200 font-bold', icon: 'fa-ban' },
};

export default function Index({ user, musicas = [], liberacoes = {}, stats = {}, filters = {} }) {
    const { auth } = usePage().props;
    const activeRole = auth?.active_role || user?.role || 'compositor';
    const pageTitle = 'Minhas Licenças';

    const [viewMode, setViewMode] = useState(() => {
        if (typeof window !== 'undefined') {
            const isMobile = window.innerWidth < 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            return isMobile ? 'list' : 'grid';
        }
        return 'grid';
    });
    const [searchTerm, setSearchTerm] = useState(filters?.q || '');
    const [statusFilter, setStatusFilter] = useState('all');

    // Estado do Modal de Visualização de Documentos (Contratos, Aditivos, Comprovantes)
    const [modalDocUrl, setModalDocUrl] = useState(null);
    const [modalDocTitle, setModalDocTitle] = useState('');
    const [modalDocSubtitle, setModalDocSubtitle] = useState('');
    const [modalDocFilename, setModalDocFilename] = useState('');
    const [modalIsContract, setModalIsContract] = useState(false);
    const [pdfBlobUrl, setPdfBlobUrl] = useState(null);
    const [iframeLoading, setIframeLoading] = useState(true);

    // Lista principal: usa musicas se disponível, ou faz fallback para liberacoes.data
    const allTracks = useMemo(() => {
        if (musicas && musicas.length > 0) {
            return musicas;
        }
        return liberacoes?.data || [];
    }, [musicas, liberacoes]);

    // Filtragem em tempo real
    const filteredTracks = useMemo(() => {
        return allTracks.filter(item => {
            const term = searchTerm.toLowerCase().trim();
            const matchesSearch = !term || 
                (item.title && item.title.toLowerCase().includes(term)) ||
                (item.artista_nome && item.artista_nome.toLowerCase().includes(term)) ||
                (item.id && String(item.id).includes(term)) ||
                (item.pagamento_id && String(item.pagamento_id).includes(term)) ||
                (item.order_id && item.order_id.toLowerCase().includes(term)) ||
                (item.contratos && item.contratos.some(c => c.cedente_nome?.toLowerCase().includes(term)));

            if (!matchesSearch) return false;

            if (statusFilter === 'com_aditivos') {
                return item.aditivos && item.aditivos.length > 0;
            }
            if (statusFilter === 'exclusivo') {
                return (item.aditivos && item.aditivos.some(a => a.type === 'exclusividade')) || item.status_label?.toLowerCase().includes('exclusiv');
            }
            if (statusFilter === 'gerados') {
                return item.status_label === 'Contratos Gerados';
            }
            if (statusFilter === 'pendentes') {
                return item.status_label === 'Pendente' || item.status_label === 'Parcialmente Gerado';
            }

            return true;
        });
    }, [allTracks, searchTerm, statusFilter]);

    const handleOpenPdf = (url, title, subtitle, filename, isContract = true) => {
        setIframeLoading(true);
        setPdfBlobUrl(null);
        setModalDocUrl(url);
        setModalDocTitle(title);
        setModalDocSubtitle(subtitle);
        setModalDocFilename(filename);
        setModalIsContract(isContract);

        fetch(url)
            .then(res => {
                if (!res.ok) throw new Error('Falha ao carregar documento PDF');
                return res.blob();
            })
            .then(blob => {
                const local = URL.createObjectURL(blob);
                setPdfBlobUrl(local);
            })
            .catch(() => {
                setPdfBlobUrl(url);
            });
    };

    const handleClosePdfModal = () => {
        setModalDocUrl(null);
        if (pdfBlobUrl && pdfBlobUrl.startsWith('blob:')) {
            URL.revokeObjectURL(pdfBlobUrl);
        }
        setPdfBlobUrl(null);
        setIframeLoading(true);
    };

    const headerActions = (
        <div className="flex items-center gap-3">
            <div className="bg-white border border-slate-100 p-1 rounded-2xl flex items-center shadow-sm">
                <button 
                    onClick={() => setViewMode('grid')}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${viewMode === 'grid' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-400 hover:bg-slate-50'}`}
                    title="Visualização por Grade"
                >
                    <i className="fas fa-th-large text-sm"></i>
                </button>
                <button 
                    onClick={() => setViewMode('list')}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${viewMode === 'list' ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200' : 'text-slate-400 hover:bg-slate-50'}`}
                    title="Visualização em Lista"
                >
                    <i className="fas fa-list-ul text-sm"></i>
                </button>
            </div>
        </div>
    );

    return (
        <AuthenticatedLayout user={user} header={pageTitle} headerActions={headerActions}>
            <Head title={pageTitle} />

            {/* ── KPI Strip / Resumo de Licenças ───────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
                        <i className="fas fa-music text-xl"></i>
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Músicas Licenciadas</p>
                        <h4 className="text-2xl font-black text-slate-800 leading-tight truncate">
                            {stats?.total_musicas ?? allTracks.length}
                        </h4>
                    </div>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 flex-shrink-0">
                        <i className="fas fa-file-contract text-xl"></i>
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Contratos Emitidos</p>
                        <h4 className="text-2xl font-black text-slate-800 leading-tight truncate">
                            {stats?.total_contratos ?? 0}
                        </h4>
                    </div>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0">
                        <i className="fas fa-file-signature text-xl"></i>
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Aditivos Vinculados</p>
                        <h4 className="text-2xl font-black text-slate-800 leading-tight truncate">
                            {stats?.total_aditivos ?? 0}
                        </h4>
                    </div>
                </div>

                <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                        <i className="fas fa-compact-disc text-xl"></i>
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Arquivos de Áudio</p>
                        <h4 className="text-2xl font-black text-slate-800 leading-tight truncate">
                            {stats?.total_arquivos ?? 0}
                        </h4>
                    </div>
                </div>
            </div>

            {/* ── Barra de Busca e Filtros ────────────────────────────────────────── */}
            <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="relative w-full md:w-96">
                    <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                    <input 
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Buscar por música, artista ou código..."
                        className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl pl-11 pr-10 py-2.5 text-xs font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                    />
                    {searchTerm && (
                        <button 
                            onClick={() => setSearchTerm('')}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                        >
                            <i className="fas fa-times-circle text-sm"></i>
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                    <button 
                        onClick={() => setStatusFilter('all')}
                        className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${statusFilter === 'all' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                    >
                        Todas ({allTracks.length})
                    </button>
                    <button 
                        onClick={() => setStatusFilter('com_aditivos')}
                        className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${statusFilter === 'com_aditivos' ? 'bg-purple-600 text-white shadow-sm' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                    >
                        <i className="fas fa-file-signature text-xs"></i>
                        Com Aditivos
                    </button>
                    <button 
                        onClick={() => setStatusFilter('exclusivo')}
                        className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${statusFilter === 'exclusivo' ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                    >
                        <i className="fas fa-crown text-xs"></i>
                        Exclusivas
                    </button>
                    <button 
                        onClick={() => setStatusFilter('gerados')}
                        className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1.5 ${statusFilter === 'gerados' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                    >
                        <i className="fas fa-check-double text-xs"></i>
                        Contratos Gerados
                    </button>
                </div>
            </div>

            {/* ── Conteúdo Principal ──────────────────────────────────────────────── */}
            {filteredTracks.length === 0 ? (
                <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm p-16 text-center">
                    <div className="w-20 h-20 bg-slate-50 rounded-[30px] flex items-center justify-center mx-auto mb-5 text-slate-300">
                        <i className="fas fa-music text-3xl"></i>
                    </div>
                    <h3 className="text-xl font-black text-slate-700 mb-2">Nenhuma música licenciada encontrada</h3>
                    <p className="text-slate-400 font-medium max-w-md mx-auto text-sm mb-0">
                        {searchTerm || statusFilter !== 'all' 
                            ? 'Nenhum resultado corresponde aos filtros aplicados. Tente ajustar o termo de pesquisa.' 
                            : 'Quando o licenciamento de uma música for adquirido ou disponibilizado, ela aparecerá aqui para você gerenciar todos os contratos e aditivos.'}
                    </p>
                </div>
            ) : viewMode === 'grid' ? (
                /* ── VISUALIZAÇÃO POR GRADE (CARDS MODERNOS DE MÚSICAS LICENCIADAS) ── */
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-7">
                    {filteredTracks.map((item) => {
                        const statusConfig = STATUS_CONFIG[item.status_label] || STATUS_CONFIG['Contratos Gerados'];
                        const temAditivos = item.aditivos && item.aditivos.length > 0;
                        const aditivoCorrente = temAditivos ? item.aditivos.find(a => a.is_current) || item.aditivos[item.aditivos.length - 1] : null;

                        return (
                            <div 
                                key={`${item.id}-${item.pagamento_id || item.order_id}`} 
                                className="bg-white rounded-[32px] border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col group hover:shadow-xl hover:border-slate-200 transition-all duration-300"
                            >
                                {/* Top Header da Música */}
                                <div className="p-6 pb-5 border-b border-slate-100/80 bg-gradient-to-b from-slate-50/50 to-white">
                                    <div className="flex items-start gap-4">
                                        {/* Capa da Música */}
                                        <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200/70 overflow-hidden flex-shrink-0 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform duration-300 relative">
                                            {item.cover ? (
                                                <img src={item.cover} alt={item.title} className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 bg-slate-50">
                                                    <i className="fas fa-compact-disc text-3xl"></i>
                                                </div>
                                            )}
                                        </div>

                                        {/* Informações da Música e Licenciamento */}
                                        <div className="flex-1 min-w-0 pt-0.5">
                                            <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                                <span className="px-2.5 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black uppercase tracking-wider rounded-lg">
                                                    CÓD: #{item.id}
                                                </span>
                                                {item.pagamento_id && (
                                                    <span className="px-2.5 py-0.5 bg-slate-100 border border-slate-200/80 text-slate-600 text-[10px] font-black uppercase tracking-wider rounded-lg">
                                                        Licença #{item.pagamento_id}
                                                    </span>
                                                )}
                                                {aditivoCorrente?.type === 'exclusividade' && (
                                                    <span className="px-2.5 py-0.5 bg-purple-50 border border-purple-200 text-purple-700 text-[10px] font-black uppercase tracking-wider rounded-lg flex items-center gap-1">
                                                        <i className="fas fa-crown text-[9px]"></i>
                                                        Exclusivo
                                                    </span>
                                                )}
                                            </div>

                                            <h3 className="font-black text-slate-800 text-lg sm:text-xl leading-tight truncate mb-1" title={item.title}>
                                                {item.title}
                                            </h3>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <i className="fas fa-user-circle text-indigo-500 text-sm"></i>
                                                    <strong className="text-slate-700">{item.artista_nome || 'Artista'}</strong>
                                                </span>
                                                {item.data_formatada && (
                                                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                                                        <i className="fas fa-calendar-alt text-xs"></i>
                                                        {item.data_formatada}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Badge de Status do Licenciamento */}
                                        <div className="flex-shrink-0 flex flex-col items-end">
                                            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider ${statusConfig.color}`}>
                                                <i className={`fas ${statusConfig.icon}`}></i>
                                                <span>{item.status_label}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 flex-1 flex flex-col space-y-6">
                                    {/* ── CONTRATOS PRINCIPAIS DA MÚSICA ─────────────────────────────────── */}
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                <i className="fas fa-file-contract text-indigo-600"></i>
                                                Contratos da Obra ({item.contratos?.length || 0})
                                            </span>
                                            <span className="text-[10px] font-bold text-slate-400">
                                                {item.contratos?.filter(c => c.status === 'Gerado').length || 0} de {item.contratos?.length || 0} assinados
                                            </span>
                                        </div>

                                        {item.contratos && item.contratos.length > 0 ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {item.contratos.map((contrato) => (
                                                    <div 
                                                        key={contrato.id}
                                                        className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                                                            contrato.status === 'Gerado' 
                                                                ? 'bg-emerald-50/40 border-emerald-200/80 hover:bg-emerald-50/80 hover:border-emerald-300' 
                                                                : 'bg-amber-50/40 border-amber-200/80'
                                                        }`}
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="text-xs font-black text-slate-800 truncate block max-w-[140px]" title={contrato.cedente_nome}>
                                                                    {contrato.cedente_nome}
                                                                </span>
                                                                {contrato.is_editora && (
                                                                    <span className="px-1.5 py-[2px] bg-[#FAFFFB] border border-[#29E229] text-[#008000] text-[8px] font-black uppercase rounded-full">
                                                                        Editora
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                                <span className={`w-1.5 h-1.5 rounded-full ${contrato.status === 'Gerado' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                                                                <span className={`text-[9px] font-black uppercase tracking-wider ${contrato.status === 'Gerado' ? 'text-emerald-700' : 'text-amber-700'}`}>
                                                                    {contrato.status === 'Gerado' ? 'Contrato Gerado' : 'Pendente'}
                                                                </span>
                                                            </div>
                                                        </div>

                                                        {contrato.status === 'Gerado' && contrato.arquivo ? (
                                                            <button
                                                                onClick={() => handleOpenPdf(
                                                                    `/contrato-view/${contrato.arquivo}`,
                                                                    `Contrato: ${item.title}`,
                                                                    `Cedente: ${contrato.cedente_nome}`,
                                                                    contrato.arquivo,
                                                                    true
                                                                )}
                                                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-sm shadow-emerald-200 flex-shrink-0 cursor-pointer active:scale-95"
                                                                title="Visualizar Contrato em PDF"
                                                            >
                                                                <i className="fas fa-file-pdf"></i>
                                                                Ver PDF
                                                            </button>
                                                        ) : (
                                                            <span className="text-[10px] font-bold text-amber-600 italic flex-shrink-0">
                                                                Aguardando
                                                            </span>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs text-slate-400 text-center">
                                                Nenhum contrato gerado para esta música ainda.
                                            </div>
                                        )}
                                    </div>

                                    {/* ── ADITIVOS CONTRATUAIS VINCULADOS ───────────────────────────────── */}
                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                <i className="fas fa-file-signature text-purple-600"></i>
                                                Aditivos Vinculados ({item.aditivos?.length || 0})
                                            </span>
                                            {temAditivos && (
                                                <span className="text-[10px] font-bold text-purple-600 bg-purple-50 border border-purple-100 px-2 py-0.5 rounded-lg">
                                                    {item.aditivos.length} aditivo(s) registrado(s)
                                                </span>
                                            )}
                                        </div>

                                        {temAditivos ? (
                                            <div className="space-y-2.5">
                                                {item.aditivos.map((aditivo, idx) => {
                                                    const isExclusivo = aditivo.type === 'exclusividade';
                                                    return (
                                                        <div 
                                                            key={aditivo.id || idx}
                                                            className={`p-3.5 rounded-2xl border transition-all ${
                                                                isExclusivo 
                                                                    ? (aditivo.is_current ? 'bg-purple-50/60 border-purple-200 ring-1 ring-purple-300/40' : 'bg-purple-50/30 border-purple-100') 
                                                                    : (aditivo.is_current ? 'bg-blue-50/60 border-blue-200 ring-1 ring-blue-300/40' : 'bg-blue-50/30 border-blue-100')
                                                            }`}
                                                        >
                                                            <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                                                                <div className="flex items-center gap-2">
                                                                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-white text-[11px] font-black shadow-xs ${isExclusivo ? 'bg-purple-600' : 'bg-blue-600'}`}>
                                                                        {idx + 1}
                                                                    </span>
                                                                    <span className={`text-xs font-black ${isExclusivo ? 'text-purple-900' : 'text-blue-900'}`}>
                                                                        {aditivo.type_label || aditivo.label}
                                                                    </span>
                                                                    {aditivo.is_current && (
                                                                        <span className="px-2 py-0.5 bg-[#FAFFFB] border border-[#29E229] text-[#008000] text-[9px] font-black uppercase rounded-full flex items-center gap-1">
                                                                            <i className="fas fa-check-circle text-[8px]"></i>
                                                                            Licença Corrente
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {aditivo.nova_vigencia_date && (
                                                                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg bg-white border ${isExclusivo ? 'text-purple-700 border-purple-100' : 'text-blue-700 border-blue-100'}`}>
                                                                        Vigência: {aditivo.nova_vigencia_date} (+{aditivo.validity_period}m)
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {/* Lista de contratos deste aditivo por cedente */}
                                                            {aditivo.contratos && aditivo.contratos.length > 0 && (
                                                                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/50">
                                                                    {aditivo.contratos.map(ac => (
                                                                        <div key={ac.id} className="flex items-center gap-1.5 bg-white/90 border border-slate-200/80 px-2.5 py-1 rounded-xl text-[10px] font-bold text-slate-700">
                                                                            <span className="truncate max-w-[120px]">{ac.cedente_nome}</span>
                                                                            {ac.status === 'Gerado' && ac.arquivo ? (
                                                                                <button 
                                                                                    onClick={() => handleOpenPdf(
                                                                                        `/contrato-view/${ac.arquivo}`,
                                                                                        `${aditivo.type_label}: ${item.title}`,
                                                                                        `Cedente: ${ac.cedente_nome} • Aditivo #${aditivo.pagamento_id}`,
                                                                                        ac.arquivo,
                                                                                        true
                                                                                    )}
                                                                                    className="text-indigo-600 hover:text-indigo-800 ml-1 font-black underline cursor-pointer flex items-center gap-0.5"
                                                                                    title="Ver Aditivo em PDF"
                                                                                >
                                                                                    <i className="fas fa-file-pdf"></i>
                                                                                    PDF
                                                                                </button>
                                                                            ) : (
                                                                                <span className="text-amber-600 text-[9px] italic ml-1">Pendente</span>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-xs text-slate-400 text-center">
                                                Nenhum aditivo contratual vinculado a esta obra até o momento.
                                            </div>
                                        )}
                                    </div>

                                    {/* ── ARQUIVOS DE ÁUDIO DISPONÍVEIS ─────────────────────────────────── */}
                                    {item.audio_files && (item.audio_files.pre_guia || item.audio_files.playback || item.audio_files.guia) && (
                                        <div className="pt-2 border-t border-slate-100">
                                            <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                                                Arquivos Disponíveis
                                            </span>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                                {item.audio_files.pre_guia && (
                                                    <div className="flex items-center gap-3 bg-blue-50 rounded-2xl p-3 border border-blue-100">
                                                        <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                                                            <i className="fas fa-music text-blue-500 text-sm"></i>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-[11px] font-black text-slate-700 leading-none">Pré-guia</p>
                                                            <p className="text-slate-400 font-bold mt-0.5 text-[10px]">
                                                                {item.audio_files.pre_guia.ext || 'MP3'}{item.audio_files.pre_guia.size ? ` • ${(item.audio_files.pre_guia.size / 1048576).toFixed(1)} MB` : ''}
                                                            </p>
                                                        </div>
                                                        <a 
                                                            href={item.audio_files.pre_guia.url} 
                                                            download={`${item.title} - Pré-guia.${(item.audio_files.pre_guia.ext || 'mp3').toLowerCase()}`}
                                                            className="w-8 h-8 rounded-xl bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center flex-shrink-0 transition-colors shadow-sm shadow-blue-200"
                                                            title="Baixar Pré-guia"
                                                        >
                                                            <i className="fas fa-download text-xs"></i>
                                                        </a>
                                                    </div>
                                                )}
                                                {item.audio_files.playback && (
                                                    <div className="flex items-center gap-3 bg-emerald-50 rounded-2xl p-3 border border-emerald-100">
                                                        <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                                                            <i className="fas fa-wave-square text-emerald-500 text-sm"></i>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-[11px] font-black text-slate-700 leading-none">Playback</p>
                                                            <p className="text-slate-400 font-bold mt-0.5 text-[10px]">
                                                                {item.audio_files.playback.ext || 'MP3'}{item.audio_files.playback.size ? ` • ${(item.audio_files.playback.size / 1048576).toFixed(1)} MB` : ''}
                                                            </p>
                                                        </div>
                                                        <a 
                                                            href={item.audio_files.playback.url} 
                                                            download={`${item.title} - Playback.${(item.audio_files.playback.ext || 'mp3').toLowerCase()}`}
                                                            className="w-8 h-8 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 transition-colors shadow-sm shadow-emerald-200"
                                                            title="Baixar Playback"
                                                        >
                                                            <i className="fas fa-download text-xs"></i>
                                                        </a>
                                                    </div>
                                                )}
                                                {item.audio_files.guia && (
                                                    <div className="flex items-center gap-3 bg-purple-50 rounded-2xl p-3 border border-purple-100">
                                                        <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
                                                            <i className="fas fa-file-audio text-purple-500 text-sm"></i>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-[11px] font-black text-slate-700 leading-none">Guia produzida</p>
                                                            <p className="text-slate-400 font-bold mt-0.5 text-[10px]">
                                                                {item.audio_files.guia.ext || 'WAV'}{item.audio_files.guia.size ? ` • ${(item.audio_files.guia.size / 1048576).toFixed(1)} MB` : ''}
                                                            </p>
                                                        </div>
                                                        <a 
                                                            href={item.audio_files.guia.url} 
                                                            download={`${item.title} - Guia.${(item.audio_files.guia.ext || 'wav').toLowerCase()}`}
                                                            className="w-8 h-8 rounded-xl bg-purple-500 hover:bg-purple-600 text-white flex items-center justify-center flex-shrink-0 transition-colors shadow-sm shadow-purple-200"
                                                            title="Baixar Guia produzida"
                                                        >
                                                            <i className="fas fa-download text-xs"></i>
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Footer do Card com Ações Rápidas */}
                                <div className="p-5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3 flex-wrap">
                                    <div className="flex items-center gap-2">
                                        {item.order_id && (
                                            <button 
                                                onClick={() => handleOpenPdf(
                                                    `/comprovante-licenciamento/${item.order_id}`,
                                                    'Comprovante de Licenciamento',
                                                    `Pedido: ${item.order_id} • Obra: ${item.title}`,
                                                    'comprovante.pdf',
                                                    false
                                                )}
                                                className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                                                title="Visualizar Comprovante de Licenciamento"
                                            >
                                                <i className="fas fa-file-invoice text-indigo-600"></i>
                                                Comprovante
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {item.pagamento_id && (
                                            <Link 
                                                href={`/escritorio-virtual/licenciamentos/${item.pagamento_id}`}
                                                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer active:scale-95"
                                            >
                                                <i className="fas fa-eye text-xs"></i>
                                                Gerenciar Licença
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                /* ── VISUALIZAÇÃO EM LISTA (LINHAS ESTRUTURADAS E EXPANDIDAS) ────────── */
                <div className="space-y-4">
                    {filteredTracks.map((item) => {
                        const statusConfig = STATUS_CONFIG[item.status_label] || STATUS_CONFIG['Contratos Gerados'];
                        const temAditivos = item.aditivos && item.aditivos.length > 0;

                        return (
                            <div 
                                key={`list-${item.id}-${item.pagamento_id || item.order_id}`}
                                className="bg-white rounded-3xl border border-slate-100 shadow-sm p-4 sm:p-6 hover:shadow-md transition-all duration-200 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                            >
                                {/* Esquerda: Capa + Identificação da Música */}
                                <div className="flex items-center gap-4 min-w-0 sm:min-w-[280px]">
                                    <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200/70 overflow-hidden flex-shrink-0 flex items-center justify-center relative">
                                        {item.cover ? (
                                            <img src={item.cover} alt={item.title} className="w-full h-full object-cover" />
                                        ) : (
                                            <i className="fas fa-compact-disc text-2xl text-slate-300"></i>
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 mb-1">
                                            <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-[9px] font-black uppercase rounded-md">
                                                CÓD: #{item.id}
                                            </span>
                                            {item.pagamento_id && (
                                                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-black uppercase rounded-md">
                                                    #{item.pagamento_id}
                                                </span>
                                            )}
                                        </div>
                                        <h4 className="font-black text-slate-800 text-base leading-tight truncate" title={item.title}>
                                            {item.title}
                                        </h4>
                                        <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                                            Artista: <strong className="text-slate-700">{item.artista_nome || 'Artista'}</strong>
                                            {item.data_formatada && ` • ${item.data_formatada}`}
                                        </p>
                                    </div>
                                </div>

                                {/* Centro: Resumo dos Contratos e Aditivos */}
                                <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Contratos Principais */}
                                    <div className="bg-slate-50/70 border border-slate-100 rounded-2xl p-3">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                                <i className="fas fa-file-contract text-indigo-500"></i>
                                                Contratos ({item.contratos?.length || 0})
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {item.contratos && item.contratos.length > 0 ? (
                                                item.contratos.map(c => (
                                                    <button 
                                                        key={c.id}
                                                        onClick={() => c.status === 'Gerado' && c.arquivo && handleOpenPdf(
                                                            `/contrato-view/${c.arquivo}`,
                                                            `Contrato: ${item.title}`,
                                                            `Cedente: ${c.cedente_nome}`,
                                                            c.arquivo,
                                                            true
                                                        )}
                                                        disabled={c.status !== 'Gerado' || !c.arquivo}
                                                        className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-tight flex items-center gap-1 transition-all ${
                                                            c.status === 'Gerado' 
                                                                ? 'bg-emerald-100/70 text-emerald-800 hover:bg-emerald-200 cursor-pointer' 
                                                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                                        }`}
                                                    >
                                                        <i className="fas fa-file-pdf"></i>
                                                        <span className="truncate max-w-[90px]">{c.cedente_nome}</span>
                                                    </button>
                                                ))
                                            ) : (
                                                <span className="text-[10px] text-slate-400 italic">Nenhum</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Aditivos Vinculados */}
                                    <div className="bg-slate-50/70 border border-slate-100 rounded-2xl p-3">
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                                <i className="fas fa-file-signature text-purple-500"></i>
                                                Aditivos ({item.aditivos?.length || 0})
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {temAditivos ? (
                                                item.aditivos.map((a, idx) => (
                                                    <span 
                                                        key={a.id || idx}
                                                        className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-tight flex items-center gap-1 ${
                                                            a.type === 'exclusividade' 
                                                                ? 'bg-purple-100 text-purple-800 border border-purple-200' 
                                                                : 'bg-blue-100 text-blue-800 border border-blue-200'
                                                        }`}
                                                    >
                                                        <span>{a.label}</span>
                                                        {a.is_current && <i className="fas fa-check-circle text-emerald-500 text-[8px]" title="Licença Corrente"></i>}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-[10px] text-slate-400 italic">Sem aditivos</span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Direita: Status e Botões de Ação */}
                                <div className="flex items-center justify-between lg:justify-end gap-3 flex-shrink-0 flex-wrap sm:flex-nowrap">
                                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider ${statusConfig.color}`}>
                                        <i className={`fas ${statusConfig.icon}`}></i>
                                        <span>{item.status_label}</span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {item.order_id && (
                                            <button 
                                                onClick={() => handleOpenPdf(
                                                    `/comprovante-licenciamento/${item.order_id}`,
                                                    'Comprovante de Licenciamento',
                                                    `Pedido: ${item.order_id} • Obra: ${item.title}`,
                                                    'comprovante.pdf',
                                                    false
                                                )}
                                                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                                                title="Comprovante"
                                            >
                                                <i className="fas fa-file-invoice text-indigo-600"></i>
                                                Comprovante
                                            </button>
                                        )}
                                        {item.pagamento_id && (
                                            <Link 
                                                href={`/escritorio-virtual/licenciamentos/${item.pagamento_id}`}
                                                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                                            >
                                                <i className="fas fa-eye text-xs"></i>
                                                Detalhes
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Paginação */}
            <div className="mt-8">
                {liberacoes?.links && <Pagination links={liberacoes.links} />}
            </div>

            {/* ── MODAL UNIVERSAL DE VISUALIZAÇÃO DE DOCUMENTOS (PDF) ─────────────── */}
            {modalDocUrl && (
                <div 
                    className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-200" 
                    onClick={handleClosePdfModal}
                >
                    <div 
                        className="relative bg-white rounded-3xl overflow-hidden w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200" 
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Cabeçalho do Modal */}
                        <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100 bg-slate-50 flex-shrink-0">
                            <div>
                                <h3 className="font-black text-slate-800 flex items-center gap-2.5 text-base sm:text-lg uppercase tracking-tight">
                                    <i className={`fas ${modalIsContract ? 'fa-file-signature text-emerald-600' : 'fa-file-invoice text-indigo-600'} text-xl`}></i>
                                    {modalDocTitle || 'Visualizador de Documento'}
                                </h3>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider rounded-md border border-indigo-100/50">
                                        Documento em PDF
                                    </span>
                                    <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate max-w-xs">
                                        {modalDocSubtitle || 'Auditoria Verificada'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <a 
                                    href={pdfBlobUrl || `${modalDocUrl}?download=1`}
                                    download={modalDocFilename || "documento.pdf"}
                                    className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-100 transition-all border border-indigo-100/50"
                                    title="Baixar Arquivo PDF"
                                >
                                    <i className="fas fa-download text-sm"></i>
                                </a>
                                <button 
                                    onClick={handleClosePdfModal} 
                                    className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 transition-colors cursor-pointer"
                                    title="Fechar"
                                >
                                    <i className="fas fa-times text-sm"></i>
                                </button>
                            </div>
                        </div>

                        {/* Corpo com Iframe do PDF */}
                        <div className="flex-1 overflow-hidden bg-slate-100 p-4 min-h-[60vh] relative">
                            {iframeLoading && (
                                <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md flex flex-col items-center justify-center gap-4 z-50 transition-all duration-300">
                                    <div className="relative w-16 h-16 flex items-center justify-center">
                                        <div className="absolute inset-0 rounded-full border-4 border-slate-200/30"></div>
                                        <div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
                                    </div>
                                    <p className="text-xs font-black text-white uppercase tracking-widest animate-pulse">
                                        Carregando documento...
                                    </p>
                                </div>
                            )}
                            {pdfBlobUrl && (
                                <iframe 
                                    src={pdfBlobUrl} 
                                    onLoad={() => setIframeLoading(false)}
                                    className="w-full h-full min-h-[60vh] rounded-2xl border border-slate-200 bg-white animate-in fade-in duration-300" 
                                    title="Visualizador de PDF"
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

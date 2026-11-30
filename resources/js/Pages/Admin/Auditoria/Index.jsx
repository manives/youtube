import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage, router } from '@inertiajs/react';
import { Search, Filter, RefreshCw, Eye, ShieldCheck, Database, Calendar } from 'lucide-react';
import Swal from 'sweetalert2';

export default function Index({ auth }) {
    const { logs, subjectTypes, filters: initialFilters } = usePage().props;
    
    const [filters, setFilters] = useState({
        search: initialFilters.search || '',
        event: initialFilters.event || 'all',
        subject_type: initialFilters.subject_type || 'all',
        date_start: initialFilters.date_start || '',
        date_end: initialFilters.date_end || '',
    });

    const [isRefreshing, setIsRefreshing] = useState(false);

    // Apply filters with debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setIsRefreshing(true);
            router.get(route('admin.auditoria.index'), filters, {
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setIsRefreshing(false)
            });
        }, 500);
        return () => clearTimeout(timer);
    }, [filters.search, filters.event, filters.subject_type, filters.date_start, filters.date_end]);

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const clearFilters = () => {
        setFilters({ search: '', event: 'all', subject_type: 'all', date_start: '', date_end: '' });
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        }).format(new Date(dateString));
    };

    const showDetails = (log) => {
        const changes = log.attribute_changes || {};
        const oldVals = changes.old ? JSON.stringify(changes.old, null, 2) : 'Não aplicável / Não registrado';
        const newVals = changes.attributes ? JSON.stringify(changes.attributes, null, 2) : 'Não aplicável / Não registrado';

        Swal.fire({
            title: `Detalhes da Ação`,
            html: `
                <div class="text-left text-sm space-y-4">
                    <div class="p-3 bg-slate-50 rounded-lg" style="border: 1px solid #fcda9b;">
                        <strong>Log ID:</strong> ${log.id}<br/>
                        <strong>Data:</strong> ${formatDate(log.created_at)}<br/>
                        <strong>Agente:</strong> ${log.causer_name}<br/>
                        <strong>Ação:</strong> ${log.event.toUpperCase()} em <strong>${log.subject_name}</strong> (ID: ${log.subject_id})
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <h5 class="font-bold text-rose-600 mb-2">Valor Antigo</h5>
                            <pre class="bg-rose-50 text-rose-900 p-3 rounded overflow-x-auto text-xs border border-rose-200 whitespace-pre-wrap break-all" style="max-height: 400px;">${oldVals}</pre>
                        </div>
                        <div>
                            <h5 class="font-bold text-emerald-600 mb-2">Valor Novo</h5>
                            <pre class="bg-emerald-50 text-emerald-900 p-3 rounded overflow-x-auto text-xs border border-emerald-200 whitespace-pre-wrap break-all" style="max-height: 400px;">${newVals}</pre>
                        </div>
                    </div>
                </div>
            `,
            width: '800px',
            customClass: {
                popup: 'w-[95%] max-w-[800px]'
            },
            confirmButtonText: 'Fechar',
            confirmButtonColor: '#4f46e5'
        });
    };

    const getEventBadge = (event) => {
        switch(event) {
            case 'created': return <span className="px-2 py-1 bg-emerald-100 text-emerald-800 rounded-md text-xs font-medium">Criado</span>;
            case 'updated': return <span className="px-2 py-1 bg-amber-100 text-amber-800 rounded-md text-xs font-medium">Editado</span>;
            case 'deleted': return <span className="px-2 py-1 bg-rose-100 text-rose-800 rounded-md text-xs font-medium">Deletado</span>;
            default: return <span className="px-2 py-1 bg-slate-100 text-slate-800 rounded-md text-xs font-medium">{event}</span>;
        }
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="relative z-10 flex justify-between items-center mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div>
                        <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3 mb-2">
                            <ShieldCheck className="w-8 h-8 text-[#4f3af6]"/>
                            Logs do Sistema
                        </h1>
                        <p className="text-slate-500 font-medium uppercase tracking-widest text-[10px]">
                            REGISTRO COMPLETO DE ATIVIDADES E EVENTOS DA PLATAFORMA.
                        </p>
                    </div>
                </div>
            }
        >
            <Head title="Logs do Sistema" />

            <div className="space-y-6">
                    {/* Filters Header */}
                    <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md p-5 xl:p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 space-y-4">
                        <div className="flex flex-col xl:flex-row gap-4 xl:items-end">
                            <div className="flex-1 w-full min-w-[200px]">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 ml-1">Buscar Agente / Detalhe</label>
                                <div className="relative">
                                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input 
                                        type="text" 
                                        className="w-full border border-slate-200 rounded-2xl pl-10 pr-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white placeholder:text-slate-400 placeholder:font-medium"
                                        placeholder="Nome, e-mail, etc..."
                                        value={filters.search}
                                        onChange={e => handleFilterChange('search', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="w-full xl:w-48">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 ml-1">Evento</label>
                                <select 
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    value={filters.event}
                                    onChange={e => handleFilterChange('event', e.target.value)}
                                >
                                    <option value="all">Todos</option>
                                    <option value="created">Criação</option>
                                    <option value="updated">Edição</option>
                                    <option value="deleted">Exclusão</option>
                                </select>
                            </div>
                            <div className="w-full xl:w-56">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 ml-1">Tabela (Model)</label>
                                <select 
                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    value={filters.subject_type}
                                    onChange={e => handleFilterChange('subject_type', e.target.value)}
                                >
                                    <option value="all">Todas</option>
                                    {subjectTypes.map((t, idx) => (
                                        <option key={idx} value={t.value}>{t.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex items-center gap-2 w-full xl:w-auto">
                                <div className="flex-1">
                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 ml-1">Data Inicial</label>
                                    <input 
                                        type="date" 
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                        value={filters.date_start}
                                        onChange={e => handleFilterChange('date_start', e.target.value)}
                                    />
                                </div>
                                <div className="flex-1">
                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5 ml-1">Data Final</label>
                                    <input 
                                        type="date" 
                                        className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                        value={filters.date_end}
                                        onChange={e => handleFilterChange('date_end', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="flex gap-2 w-full xl:w-auto">
                                <button 
                                    onClick={clearFilters}
                                    title="Limpar Filtros"
                                    className="px-4 py-2 w-full xl:w-auto bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 rounded-xl transition-colors flex items-center justify-center gap-2 font-medium text-sm"
                                >
                                    <Filter className="w-4 h-4"/>
                                    <span className="xl:hidden">Limpar Filtros</span>
                                </button>
                                {isRefreshing && (
                                    <div className="flex items-center justify-center p-2 text-indigo-500">
                                        <RefreshCw className="w-5 h-5 animate-spin"/>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Data Table */}
                    <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-800/50">
                                    <tr>
                                        <th scope="col" className="px-6 py-4 text-left text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Data / Hora</th>
                                        <th scope="col" className="px-6 py-4 text-left text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Agente</th>
                                        <th scope="col" className="px-6 py-4 text-left text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ação</th>
                                        <th scope="col" className="px-6 py-4 text-left text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Alvo (Tabela e ID)</th>
                                        <th scope="col" className="px-6 py-4 text-right text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-100">
                                    {logs.data.length > 0 ? (
                                        logs.data.map((log) => (
                                            <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">
                                                    {formatDate(log.created_at)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="flex-shrink-0 h-8 w-8 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold text-xs">
                                                            {log.causer_name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div className="ml-3">
                                                            <p className="text-sm font-medium text-slate-900">{log.causer_name}</p>
                                                            {log.causer_id && <p className="text-xs text-slate-500">ID: {log.causer_id}</p>}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {getEventBadge(log.event)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <Database className="w-4 h-4 text-slate-400" />
                                                        <span className="text-sm font-medium text-slate-900">{log.subject_name}</span>
                                                        <span className="text-xs text-slate-500">#{log.subject_id}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <button 
                                                        onClick={() => showDetails(log)}
                                                        className="text-indigo-600 hover:text-indigo-900 flex items-center justify-end gap-1 ml-auto"
                                                    >
                                                        <Eye className="w-4 h-4" /> Detalhes
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                                <Database className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                                <p>Nenhum log encontrado para os filtros atuais.</p>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        
                        {/* Pagination Component (Simplified for brevity, assuming standard Laravel pagination links) */}
                        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-sm text-slate-700">Mostrando {logs.from || 0} até {logs.to || 0} de {logs.total} registros</span>
                            <div className="flex gap-1">
                                {logs.links.map((link, idx) => (
                                    <button 
                                        key={idx}
                                        disabled={!link.url || link.active}
                                        onClick={() => link.url && router.get(link.url, {}, {preserveState: true, preserveScroll: true})}
                                        className={`px-3 py-1 rounded-md text-sm ${link.active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'} ${!link.url && 'opacity-50 cursor-not-allowed'}`}
                                        dangerouslySetInnerHTML={{__html: link.label}}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
        </AuthenticatedLayout>
    );
}

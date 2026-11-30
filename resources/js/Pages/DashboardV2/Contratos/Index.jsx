import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Pagination from '@/Components/DashboardV2/Pagination';
import Swal from 'sweetalert2';

export default function Index({ user, contratos }) {
    const [currentFilter, setCurrentFilter] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        return params.get('filter') || 'todos';
    });
    const [viewingPdf, setViewingPdf] = useState(null);

    const handleFilterChange = (filter) => {
        setCurrentFilter(filter);
        router.get('/escritorio-virtual', { v: 'contratos', filter }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const statusColors = {
        'approved': 'bg-emerald-50 text-emerald-600 border-emerald-100',
        'pending': 'bg-amber-50 text-amber-600 border-amber-100',
        'cancelled': 'bg-rose-50 text-rose-600 border-rose-100',
        'default': 'bg-slate-50 text-slate-600 border-slate-200'
    };

    const statusLabels = {
        'approved': 'Aprovado',
        'pending': 'Pendente',
        'cancelled': 'Cancelado'
    };

    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
        }
    });

    const handleCopyLink = (token) => {
        const url = `${window.location.origin}/contratos/c/${token}`;
        navigator.clipboard.writeText(url).then(() => {
            Toast.fire({
                icon: 'success',
                title: 'Link copiado com sucesso!'
            });
        }).catch(() => {
            Toast.fire({
                icon: 'error',
                title: 'Erro ao copiar link.'
            });
        });
    };

    const generateDownloadName = (record, composerName, isAddendum) => {
        if (!record.arquivo) return 'Contrato.pdf';
        
        const match = record.arquivo.match(/(_\d+(_\d+)?\.pdf)$/i);
        const suffix = match ? match[1] : '.pdf';
        
        const artista = record.artista_nome_display || 'Artista';
        const musica = record.musica_nome || 'Licenciamento';
        const compositor = composerName || 'Compositor';
        
        if (isAddendum) {
            const tipoMap = {
                'exclusividade': 'Conversão Exclusiva',
                'extensao': 'Extensão Simples'
            };
            const tipo = tipoMap[record.addendum_type] || 'Aditivo';
            return `Aditivo_${tipo}_${artista}_${musica}_${compositor}${suffix}`;
        } else {
            return `Contrato_${artista}_${musica}_${compositor}${suffix}`;
        }
    };

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Contratos Avulsos"
        >
            <Head title="Contratos Avulsos" />
                        
            
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800">Contratos Assinados</h2>
                        <p className="text-slate-500 text-sm mt-1">Gerencie seus contratos de licenciamento, participação e fonogramas.</p>
                    </div>
                    
                    <div className="flex flex-wrap bg-slate-50 p-1 rounded-xl border border-slate-200/60 inline-flex w-fit gap-1">
                        {['todos', 'compositor', 'artista', 'responsavel', 'pagador'].map((f) => {
                            const filterLabels = { todos: 'Todos', compositor: 'Compositor', artista: 'Artista', responsavel: 'Responsavel', pagador: 'Pagador' };
                            return (
                            <button
                                key={f}
                                onClick={() => handleFilterChange(f)}
                                className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-lg transition-all ${
                                    currentFilter === f 
                                        ? 'bg-white text-indigo-600 shadow-sm shadow-slate-200 border border-slate-100' 
                                        : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100/50'
                                }`}
                            >
                                {filterLabels[f]}
                            </button>
                            );
                        })}

                    </div>
                </div>

                {contratos.data.length === 0 ? (
                    <div className="text-center py-20 px-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <div className="w-16 h-16 bg-slate-200 text-slate-400 rounded-full flex items-center justify-center text-3xl mx-auto mb-4">
                            <i className="far fa-folder-open"></i>
                        </div>
                        <h3 className="text-lg font-bold text-slate-700">Nenhum contrato encontrado</h3>
                        <p className="text-slate-500 max-w-md mx-auto mt-2">
                            {currentFilter === 'todos'
                                ? 'Você ainda não possui contratos gerados.'
                                : `Como ${({ compositor: 'Compositor', artista: 'Artista', responsavel: 'Responsavel', pagador: 'Pagador' })[currentFilter]} você ainda não possui contratos gerados.`
                            }
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100">
                                    <th className="pb-4 px-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-16">ID</th>
                                    <th className="pb-4 px-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Nome da Música</th>
                                    <th className="pb-4 px-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Nome Artístico</th>
                                    <th className="pb-4 px-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Seu Papel</th>
                                    <th className="pb-4 px-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Data</th>
                                    <th className="pb-4 px-4 text-right text-xs font-bold text-slate-400 uppercase tracking-wider">Ação</th>
                                </tr>
                            </thead>
                             <tbody className="divide-y divide-slate-50">
                                {contratos.data.map((c) => {
                                    return (
                                    <React.Fragment key={c.id}>
                                        <tr className="hover:bg-slate-50/50 transition-colors group">
                                            {/* ID */}
                                            <td className="py-4 px-4">
                                                <span className="font-bold text-slate-800">#{c.id}</span>
                                            </td>
                                            {/* Nome da Música */}
                                            <td className="py-4 px-4">
                                                <span className="text-sm font-semibold text-slate-700 block max-w-[180px] truncate" title={c.musica_nome || 'Licenciamento'}>
                                                    {c.musica_nome || 'Licenciamento Fonomecânica'}
                                                </span>
                                            </td>
                                            {/* Nome Artístico */}
                                            <td className="py-4 px-4">
                                                {c.cedente_artistico ? (
                                                    <div className="flex flex-col">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <span className="text-sm font-semibold text-indigo-700">{c.cedente_artistico}</span>
                                                            {(c.used_editora_contract || c.is_editora) && (
                                                                <span
                                                                    className="inline-flex items-center gap-1 px-2 py-[2.5px] bg-[#FAFFFB] border border-[#29E229] text-[#008000] rounded-full text-[8.5px] font-black uppercase tracking-wider shrink-0 shadow-xs"
                                                                    title="Editora"
                                                                >
                                                                    <i className="fas fa-building text-[7.5px] leading-none shrink-0"></i>
                                                                    Editora
                                                                </span>
                                                            )}
                                                        </div>
                                                        {c.cedente_nome && c.cedente_nome !== c.cedente_artistico && (
                                                            <span className="text-[11px] text-slate-400">{c.cedente_nome}</span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-slate-400 text-xs">—</span>
                                                        {(c.used_editora_contract || c.is_editora) && (
                                                            <span
                                                                className="inline-flex items-center gap-1 px-2 py-[2.5px] bg-[#FAFFFB] border border-[#29E229] text-[#008000] rounded-full text-[8.5px] font-black uppercase tracking-wider shrink-0 shadow-xs"
                                                                title="Editora"
                                                            >
                                                                <i className="fas fa-building text-[7.5px] leading-none shrink-0"></i>
                                                                Editora
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            {/* Seu Papel */}
                                            <td className="py-4 px-4">
                                                <div className="flex gap-1.5 flex-wrap">
                                                    {c.user_roles && c.user_roles.map((role, i) => (
                                                        <span key={i} className="px-2.5 py-1 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-md text-xs font-bold">
                                                            {role}
                                                        </span>
                                                    ))}
                                                </div>
                                            </td>
                                            {/* Data */}
                                            <td className="py-4 px-4">
                                                <div className="text-sm font-medium text-slate-600">
                                                    {new Date(c.created_at).toLocaleDateString('pt-BR')}
                                                </div>
                                            </td>
                                            {/* Ação */}
                                            <td className="py-4 px-4 text-right">
                                                <div className="flex justify-end gap-2">
                                                    {(c.user_roles?.includes('Compositor') || c.user_roles?.includes('Pagador')) && currentFilter !== 'responsavel' && currentFilter !== 'artista' && Boolean(c.acesso_token) && (
                                                        <button 
                                                            onClick={() => handleCopyLink(c.acesso_token)}
                                                            className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 hover:bg-emerald-500 hover:text-white shadow-sm transition-all flex items-center justify-center"
                                                            title="Copiar Link de Compartilhamento"
                                                        >
                                                            <i className="fas fa-link"></i>
                                                        </button>
                                                    )}
                                                    {(c.user_roles?.includes('Artista') || c.user_roles?.includes('Responsável') || c.user_roles?.includes('Compositor') || c.user_roles?.includes('Pagador')) && (
                                                        <>
                                                            <button 
                                                                onClick={(e) => { e.preventDefault(); setViewingPdf(`/contrato-view/${c.arquivo}`); }}
                                                                className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 shadow-sm transition-all flex items-center justify-center"
                                                                title="Visualizar Contrato"
                                                            >
                                                                <i className="far fa-eye"></i>
                                                            </button>
                                                            <a 
                                                                href={`/contrato-download/${c.arquivo}`}
                                                                download={`Contrato_${c.musica_nome || 'Licenciamento'}.pdf`}
                                                                className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 shadow-sm transition-all flex items-center justify-center"
                                                                title="Download PDF"
                                                            >
                                                                <i className="fas fa-download"></i>
                                                            </a>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                        {/* Addendums */}
                                        {c.addendums && c.addendums.length > 0 && c.addendums.map(aditivo => {
                                            return (
                                                <tr key={aditivo.id} className="bg-slate-50/40 hover:bg-slate-50 transition-colors group">
                                                    {/* ID Aditivo */}
                                                    <td className="py-3 px-4 pl-6 border-l-2 border-indigo-400 relative">
                                                        <div className="absolute left-0 top-1/2 w-4 h-px bg-indigo-200 -translate-y-1/2"></div>
                                                        <span className="font-bold text-slate-700 text-sm">#{aditivo.id}</span>
                                                        <span className="ml-1 text-[10px] px-1.5 py-0.5 bg-indigo-100 text-indigo-700 rounded-md font-bold whitespace-nowrap">
                                                            ADITIVO {aditivo.addendum_type === 'exclusividade' ? '- CONVERSÃO EXCLUSIVA' : (aditivo.addendum_type === 'extensao' ? '- EXTENSÃO SIMPLES' : '')}
                                                        </span>
                                                    </td>
                                                    {/* Nome da Música */}
                                                    <td className="py-3 px-4">
                                                        <span className="text-xs font-semibold text-slate-600 block max-w-[180px] truncate" title={aditivo.musica_nome || 'Licenciamento'}>
                                                            {aditivo.musica_nome || 'Licenciamento Fonomecânica'}
                                                        </span>
                                                    </td>
                                                    {/* Nome Artístico */}
                                                    <td className="py-3 px-4">
                                                        {aditivo.cedente_artistico ? (
                                                            <div className="flex flex-col">
                                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                                    <span className="text-xs font-semibold text-indigo-700">{aditivo.cedente_artistico}</span>
                                                                    {(aditivo.used_editora_contract || aditivo.is_editora) && (
                                                                        <span
                                                                            className="inline-flex items-center gap-1 px-2 py-[2px] bg-[#FAFFFB] border border-[#29E229] text-[#008000] rounded-full text-[8px] font-black uppercase tracking-wider shrink-0 shadow-xs"
                                                                            title="Editora"
                                                                        >
                                                                            <i className="fas fa-building text-[7px] leading-none shrink-0"></i>
                                                                            Editora
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                {aditivo.cedente_nome && aditivo.cedente_nome !== aditivo.cedente_artistico && (
                                                                    <span className="text-[10px] text-slate-400">{aditivo.cedente_nome}</span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-slate-400 text-xs">—</span>
                                                                {(aditivo.used_editora_contract || aditivo.is_editora) && (
                                                                    <span
                                                                        className="inline-flex items-center gap-1 px-2 py-[2px] bg-[#FAFFFB] border border-[#29E229] text-[#008000] rounded-full text-[8px] font-black uppercase tracking-wider shrink-0 shadow-xs"
                                                                        title="Editora"
                                                                    >
                                                                        <i className="fas fa-building text-[7px] leading-none shrink-0"></i>
                                                                        Editora
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                    {/* Papel */}
                                                    <td className="py-3 px-4">
                                                        <div className="flex gap-1.5 flex-wrap">
                                                            {aditivo.user_roles && aditivo.user_roles.map((role, i) => (
                                                                <span key={i} className="px-2 py-0.5 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-md text-[10px] font-bold">
                                                                    {role}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </td>
                                                    {/* Status */}
                                                    <td className="py-3 px-4">
                                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusColors[aditivo.payment_status?.toLowerCase()] || statusColors.default}`}>
                                                            {statusLabels[aditivo.payment_status?.toLowerCase()] || aditivo.payment_status || 'Em Processamento'}
                                                        </span>
                                                    </td>
                                                    {/* Data */}
                                                    <td className="py-3 px-4">
                                                        <div className="text-xs font-medium text-slate-600">
                                                            {new Date(aditivo.created_at).toLocaleDateString('pt-BR')}
                                                        </div>
                                                    </td>
                                                    {/* Ação */}
                                                    <td className="py-3 px-4 text-right">
                                                        <div className="flex justify-end gap-2">
                                                            {(aditivo.user_roles?.includes('Artista') || aditivo.user_roles?.includes('Responsável') || aditivo.user_roles?.includes('Compositor') || aditivo.user_roles?.includes('Pagador')) && (
                                                                <>
                                                                    <button 
                                                                        onClick={(e) => { e.preventDefault(); setViewingPdf(`/contrato-view/${aditivo.arquivo}`); }}
                                                                        className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 shadow-sm transition-all flex items-center justify-center"
                                                                        title="Visualizar Contrato"
                                                                    >
                                                                        <i className="far fa-eye text-xs"></i>
                                                                    </button>
                                                                    <a 
                                                                        href={`/contrato-download/${aditivo.arquivo}`}
                                                                        download={aditivo.arquivo && (aditivo.arquivo.startsWith('Aditivo_Conversão Exclusiva') || aditivo.arquivo.startsWith('Aditivo_Extensão Simples')) ? aditivo.arquivo : (aditivo.arquivo ? aditivo.arquivo.replace('Aditivo_', `Aditivo_${aditivo.addendum_type === 'exclusividade' ? 'Conversão Exclusiva' : 'Extensão Simples'}_`) : `Aditivo_${aditivo.addendum_type === 'exclusividade' ? 'Conversão Exclusiva' : 'Extensão Simples'}.pdf`)}
                                                                        className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 shadow-sm transition-all flex items-center justify-center"
                                                                        title="Download PDF"
                                                                    >
                                                                        <i className="fas fa-download text-xs"></i>
                                                                    </a>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </React.Fragment>
                                    );
                                })}
                            </tbody>

                        </table>
                    </div>
                )}
                
                <Pagination links={contratos.links} />
            </div>
            {viewingPdf && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6" onClick={() => setViewingPdf(null)}>
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                        <ModalHeader
                            title="Visualizar Contrato"
                            subtitle="Documento oficial assinado e registrado na plataforma."
                            icon="fas fa-file-contract"
                            onClose={() => setViewingPdf(null)}
                        />
                        <div className="flex-1 bg-slate-100/50">
                            <iframe src={viewingPdf} className="w-full h-full border-0" title="Contrato PDF"></iframe>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

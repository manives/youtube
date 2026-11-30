import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    Search, 
    FileText, 
    ExternalLink, 
    Download, 
    User, 
    Music,
    ShieldCheck,
    AlertTriangle,
    Eye
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';

const ContractsIndex = ({ auth, contracts, filters }) => {
    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Contratos Gerados"
            headerSubtitle="MONITORAMENTO E GESTÃO DE CONTRATOS REGISTRADOS NA PLATAFORMA"
            headerIcon="fas fa-file-contract"
        >
            <Head title="Contratos Gerados" />
            
            <div className="text-slate-700">

            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-wrap gap-4 items-center">
                <div className="relative flex-1 min-w-[300px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text" 
                        placeholder="Buscar por música, cedente ou artista..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                        defaultValue={filters.search}
                    />
                </div>
                <div className="flex gap-2">
                    <button className="flex items-center px-3 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors">
                        Pesquisar
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-semibold">
                        <tr>
                            <th className="px-6 py-4">Obra / Título</th>
                            <th className="px-6 py-4">Cedente (Compositor)</th>
                            <th className="px-6 py-4">Artista (Intérprete)</th>
                            <th className="px-6 py-4">Status / Versão</th>
                            <th className="px-6 py-4">Data</th>
                            <th className="px-6 py-4 text-right">Ações</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {contracts.data.map(contract => (
                            <tr key={contract.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center">
                                        <div className="p-2 bg-blue-50 rounded-lg mr-3">
                                            <Music className="w-4 h-4 text-blue-600" />
                                        </div>
                                        <div>
                                            <div className="font-bold text-gray-900">{contract.titulo}</div>
                                            <div className="text-xs text-indigo-600 font-bold uppercase tracking-tighter">{contract.tipo_liberacao}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-gray-700 font-medium">{contract.cedente_nome}</div>
                                    <div className="text-xs text-gray-400">{(contract.used_editora_contract || contract.is_pj || (contract.cedente_cpf && contract.cedente_cpf.replace(/\D/g, '').length === 14)) ? 'CNPJ' : 'CPF'}: ***.{contract.cedente_cpf_hash?.substring(0, 3)}...</div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-gray-700 font-medium">{contract.artista_nome}</div>
                                    <div className="text-xs text-gray-400">CPF: ***.{contract.artista_cpf_hash?.substring(0, 3)}...</div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col gap-1">
                                        {contract.arquivo === 'pendente.pdf' ? (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-700 w-fit">
                                                <AlertTriangle className="w-3 h-3 mr-1" />
                                                Pendente
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-700 w-fit">
                                                <ShieldCheck className="w-3 h-3 mr-1" />
                                                Gerado
                                            </span>
                                        )}
                                        <span className="text-[10px] text-gray-400 font-medium uppercase tracking-widest">
                                            v{contract.percentual}% CEDIDO
                                        </span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                                    {new Date(contract.created_at).toLocaleDateString('pt-BR')}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button 
                                            className="p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                                            title="Ver Detalhes"
                                        >
                                            <Eye className="w-5 h-5" />
                                        </button>
                                        {contract.arquivo !== 'pendente.pdf' && (
                                            <a 
                                                href={`/contrato-download/${encodeURIComponent(contract.arquivo)}`}
                                                target="_blank"
                                                className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                                                title="Baixar PDF"
                                            >
                                                <Download className="w-5 h-5" />
                                            </a>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Pagination */}
                <DataTablePagination pagination={contracts} />
                </div>
            </div>
        </AuthenticatedLayout>
    );
};

export default ContractsIndex;

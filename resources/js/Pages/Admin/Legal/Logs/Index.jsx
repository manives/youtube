import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    Search, 
    FileText, 
    User, 
    Activity, 
    Clock, 
    Globe, 
    Info
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';

const LogsIndex = ({ auth, logs, filters }) => {
    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Logs e Auditoria Jurídica"
        >
            <Head title="Logs e Auditoria" />
            
            <div className="text-slate-700">

            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text" 
                        placeholder="Buscar por ação, usuário ou entidade..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                        defaultValue={filters.search}
                    />
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-semibold">
                        <tr>
                            <th className="px-6 py-4">Ação</th>
                            <th className="px-6 py-4">Responsável</th>
                            <th className="px-6 py-4">Entidade</th>
                            <th className="px-6 py-4">Detalhes</th>
                            <th className="px-6 py-4">IP / Data</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {logs.data.map(log => (
                            <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider
                                        ${log.action === 'create' ? 'bg-green-100 text-green-700' : 
                                          log.action === 'edit' ? 'bg-blue-100 text-blue-700' : 
                                          log.action === 'delete' ? 'bg-red-100 text-red-700' : 
                                          'bg-gray-100 text-gray-700'}`}
                                    >
                                        {log.action}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center">
                                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center mr-2 text-indigo-600 font-bold text-[10px]">
                                            {log.user?.name?.[0] || 'A'}
                                        </div>
                                        <span className="font-medium text-gray-900">{log.user?.name || 'Sistema'}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-gray-600 font-medium">{log.entity_type}</div>
                                    <div className="text-xs text-gray-400">ID: #{log.entity_id || 'N/A'}</div>
                                </td>
                                <td className="px-6 py-4">
                                    <button 
                                        className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-medium"
                                        onClick={() => console.log(log.details)}
                                    >
                                        <Info className="w-4 h-4" />
                                        Ver JSON
                                    </button>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col">
                                        <span className="text-gray-900 font-medium">
                                            {new Date(log.created_at).toLocaleString('pt-BR')}
                                        </span>
                                        <span className="text-xs text-gray-400 flex items-center gap-1">
                                            <Globe className="w-3 h-3" />
                                            {log.ip_address}
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Pagination */}
                <DataTablePagination pagination={logs} />
                </div>
            </div>
        </AuthenticatedLayout>
    );
};

export default LogsIndex;

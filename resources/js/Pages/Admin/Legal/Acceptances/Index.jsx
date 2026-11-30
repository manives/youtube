import React from 'react';
import { Head, usePage, Link } from '@inertiajs/react';
import { 
    Search, 
    Filter, 
    Download, 
    User, 
    Globe, 
    Smartphone,
    Monitor,
    Calendar,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';

const AcceptancesIndex = ({ auth, acceptances, filters }) => {
    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Monitoramento de Aceites"
            headerActions={
                <button className="flex items-center px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors shadow-sm font-medium">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar CSV
                </button>
            }
        >
            <Head title="Monitoramento de Aceites" />
            
            <div className="text-slate-700">

            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-wrap gap-4 items-center">
                <div className="relative flex-1 min-w-[300px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text" 
                        placeholder="Buscar por nome ou e-mail..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                        defaultValue={filters.search}
                    />
                </div>
                <div className="flex gap-2">
                    <button className="flex items-center px-3 py-2 bg-gray-50 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors">
                        <Filter className="w-4 h-4 mr-2" />
                        Mais Filtros
                    </button>
                    <button className="flex items-center px-3 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors">
                        Aplicar
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-semibold">
                        <tr>
                            <th className="px-6 py-4">Usuário / Participante</th>
                            <th className="px-6 py-4">Documento</th>
                            <th className="px-6 py-4">Versão</th>
                            <th className="px-6 py-4">Dispositivo / IP</th>
                            <th className="px-6 py-4">Data do Aceite</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {acceptances.data.map(acceptance => (
                            <tr key={acceptance.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center">
                                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center mr-3">
                                            <User className="w-4 h-4 text-gray-400" />
                                        </div>
                                        <div>
                                            <div className="font-bold text-gray-900">{acceptance.user?.name || acceptance.participante?.nome || 'N/A'}</div>
                                            <div className="text-gray-500 text-xs">{acceptance.user?.email || 'Sem e-mail'}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="text-gray-700 font-medium capitalize">
                                        {acceptance.document_type.replace(/_/g, ' ')}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-bold">
                                        v{acceptance.document_version}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2 text-gray-600">
                                        {acceptance.user_agent?.toLowerCase().includes('mobile') ? (
                                            <Smartphone className="w-4 h-4" />
                                        ) : (
                                            <Monitor className="w-4 h-4" />
                                        )}
                                        <span className="text-xs">{acceptance.ip_address}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center text-gray-500">
                                        <Calendar className="w-4 h-4 mr-2 text-gray-300" />
                                        {new Date(acceptance.accepted_at).toLocaleString('pt-BR')}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Pagination */}
                <DataTablePagination pagination={acceptances} />
                </div>
            </div>
        </AuthenticatedLayout>
    );
};

export default AcceptancesIndex;

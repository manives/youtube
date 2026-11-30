import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    FileText, 
    CheckCircle, 
    Shield, 
    History, 
    FileSignature, 
    Settings,
    ArrowRight,
    Layout
} from 'lucide-react';

import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

const StatCard = ({ title, value, icon, color, link }) => (
    <div className="bg-white rounded-3xl p-6 shadow-sm shadow-slate-200/50 border border-slate-100 flex flex-col justify-between relative overflow-hidden group hover:border-indigo-100 hover:shadow-md transition-all">
        <div className="flex items-center justify-between mb-4 relative z-10">
            <div className={`w-12 h-12 ${color.bg} rounded-2xl flex items-center justify-center ${color.text} text-xl border ${color.border}`}>
                <i className={icon}></i>
            </div>
            {link && (
                <Link 
                    href={link} 
                    className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm"
                >
                    <ArrowRight className="w-3 h-3" />
                </Link>
            )}
        </div>
        <div className="relative z-10 mt-2">
            <h3 className="text-slate-500 text-[10px] font-black tracking-widest uppercase mb-1">{title}</h3>
            <div className="text-3xl font-black text-slate-800">{value}</div>
        </div>
        {/* Subtle background decoration */}
        <div className={`absolute -right-4 -bottom-4 opacity-[0.03] group-hover:scale-110 transition-transform duration-500 ${color.text}`}>
            <i className={`${icon} text-8xl`}></i>
        </div>
    </div>
);

const LegalDashboard = ({ auth, stats }) => {
    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Dashboard Jurídico"
            headerActions={
                <div className="flex gap-3">
                    <Link 
                        href={route('admin.legal.terms.index')}
                        className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-all shadow-sm font-bold text-sm flex items-center"
                    >
                        <History className="w-4 h-4 mr-2 text-purple-500" />
                        Gerenciar Termos
                    </Link>
                    <Link 
                        href={route('admin.legal.templates.index')}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all shadow-sm font-bold text-sm shadow-indigo-200 flex items-center"
                    >
                        <FileText className="w-4 h-4 mr-2" />
                        Gerenciar Templates
                    </Link>
                </div>
            }
        >
            <Head title="Dashboard Jurídico" />
            
            <div className="text-slate-700">

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                <StatCard 
                    title="Contratos Gerados" 
                    value={stats.total_contratos} 
                    icon="fas fa-file-contract" 
                    color={{ bg: 'bg-indigo-50', text: 'text-indigo-600', border: 'border-indigo-100' }}
                    link={route('admin.legal.contracts.index')}
                />
                <StatCard 
                    title="Aceites de Termos" 
                    value={stats.total_aceites} 
                    icon="fas fa-check-double" 
                    color={{ bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100' }}
                    link={route('admin.legal.acceptances.index')}
                />
                <StatCard 
                    title="Mandatos Ativos" 
                    value={stats.total_autorizacoes} 
                    icon="fas fa-file-signature" 
                    color={{ bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-100' }}
                />
                <StatCard 
                    title="Versões Publicadas" 
                    value={stats.termos_ativos} 
                    icon="fas fa-history" 
                    color={{ bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-100' }}
                    link={route('admin.legal.terms.index')}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Recent Activity: Acceptances */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-6 py-4 border-bottom border-gray-100 flex justify-between items-center">
                        <h3 className="font-bold text-gray-900">Últimos Aceites</h3>
                        <Link href={route('admin.legal.acceptances.index')} className="text-sm text-indigo-600 font-medium">Ver todos</Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-semibold">
                                <tr>
                                    <th className="px-6 py-3">Usuário</th>
                                    <th className="px-6 py-3">Versão</th>
                                    <th className="px-6 py-3">Data</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {stats.ultimos_aceites.map(acceptance => (
                                    <tr key={acceptance.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-gray-900">{acceptance.user?.name || 'Participante'}</div>
                                            <div className="text-gray-500 text-xs">{acceptance.ip_address}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-bold">v{acceptance.document_version}</span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-500">
                                            {new Date(acceptance.accepted_at).toLocaleDateString('pt-BR')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Recent Activity: Contracts */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="px-6 py-4 border-bottom border-gray-100 flex justify-between items-center">
                        <h3 className="font-bold text-gray-900">Últimos Contratos</h3>
                        <Link href={route('admin.legal.contracts.index')} className="text-sm text-indigo-600 font-medium">Ver todos</Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-semibold">
                                <tr>
                                    <th className="px-6 py-3">Música</th>
                                    <th className="px-6 py-3">Partes</th>
                                    <th className="px-6 py-3">Data</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {stats.ultimos_contratos.map(contract => (
                                    <tr key={contract.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-gray-900">{contract.titulo}</div>
                                            <div className="text-indigo-600 text-xs uppercase font-bold">{contract.tipo_liberacao}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-gray-600 text-xs">C: {contract.cedente_nome}</div>
                                            <div className="text-gray-600 text-xs">A: {contract.artista_nome}</div>
                                        </td>
                                        <td className="px-6 py-4 text-gray-500">
                                            {new Date(contract.created_at).toLocaleDateString('pt-BR')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
};

export default LegalDashboard;

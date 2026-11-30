import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    CheckCircle,
    XCircle,
    Music,
    User,
    Calendar,
    ArrowLeft
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';

export default function History({ auth, logs }) {
    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Histórico de Curadoria"
        >
            <Head title="Histórico de Curadoria" />
            
            <div className="text-slate-700">

                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Histórico de Curadoria</h1>
                        <p className="text-gray-600">Registro de todas as aprovações e rejeições realizadas na plataforma.</p>
                    </div>
                    <Link
                        href={route('admin.curatorship.index')}
                        className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg font-bold shadow-sm hover:bg-gray-50 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar para Curadoria
                    </Link>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-500 uppercase text-xs font-semibold">
                            <tr>
                                <th className="px-6 py-4">Música</th>
                                <th className="px-6 py-4">Ação / Motivo</th>
                                <th className="px-6 py-4">Avaliador</th>
                                <th className="px-6 py-4">Data</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {logs.data.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                                        Nenhum registro encontrado no histórico.
                                    </td>
                                </tr>
                            ) : logs.data.map(log => (
                                <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center">
                                            <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center mr-3 overflow-hidden shrink-0">
                                                {log.music_track?.cover_image ? (
                                                    <img src={`/storage/${log.music_track.cover_image}`} className="w-full h-full object-cover" alt="Capa" />
                                                ) : (
                                                    <Music className="w-5 h-5 text-gray-400" />
                                                )}
                                            </div>
                                            <div>
                                                <div className="font-bold text-gray-900 text-base max-w-xs truncate" title={log.music_track?.title}>
                                                    {log.music_track?.title || 'Música Removida'}
                                                </div>
                                                {log.music_track?.track_type && (
                                                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px] font-bold uppercase tracking-wider mt-1 inline-block">
                                                        {log.music_track.track_type.replace('-', ' ')}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col gap-1">
                                            {log.action === 'approved' ? (
                                                <div className="flex items-center text-green-600 font-bold">
                                                    <CheckCircle className="w-4 h-4 mr-1.5" />
                                                    Aprovada
                                                </div>
                                            ) : log.action === 'resubmitted' ? (
                                                <div className="flex items-center text-blue-600 font-bold">
                                                    <i className="fas fa-redo w-4 h-4 mr-1.5"></i>
                                                    Ressubmetida
                                                </div>
                                            ) : log.action === 'submitted' ? (
                                                <div className="flex items-center text-indigo-600 font-bold">
                                                    <i className="fas fa-paper-plane w-4 h-4 mr-1.5"></i>
                                                    Enviada
                                                </div>
                                            ) : (
                                                <div className="flex items-center text-red-600 font-bold">
                                                    <XCircle className="w-4 h-4 mr-1.5" />
                                                    Rejeitada
                                                </div>
                                            )}
                                            {log.reason && (
                                                <div className="text-gray-600 text-xs mt-1 max-w-sm" title={log.reason}>
                                                    <span className="font-semibold text-gray-500">Motivo:</span> {log.reason}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center">
                                            <User className="w-4 h-4 text-gray-400 mr-2" />
                                            <div className="font-medium text-gray-700">
                                                {log.admin?.name || 'Administrador'}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center text-gray-500">
                                            <Calendar className="w-4 h-4 mr-2 text-gray-300" />
                                            {new Date(log.created_at).toLocaleString('pt-BR')}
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
}

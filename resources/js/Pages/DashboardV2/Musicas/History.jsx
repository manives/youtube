import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/DashboardV2/Pagination';

const STATUS_LABELS = {
    draft: { label: 'Rascunho', color: 'bg-amber-100 text-amber-700' },
    in_analysis: { label: 'Em Análise', color: 'bg-orange-100 text-orange-700' },
    revision_pending: { label: 'Em Revisão', color: 'bg-orange-100 text-orange-700' },
    published: { label: 'Publicada', color: 'bg-emerald-100 text-emerald-700' },
    rejected: { label: 'Rejeitada', color: 'bg-rose-100 text-rose-700' },
};

const ACTION_LABELS = {
    approved: { label: 'Aprovada', icon: 'fa-check-circle', color: 'text-emerald-600', bg: 'bg-emerald-100' },
    rejected: { label: 'Rejeitada', icon: 'fa-times-circle', color: 'text-rose-600', bg: 'bg-rose-100' },
    revision_requested: { label: 'Revisão Solicitada', icon: 'fa-exclamation-circle', color: 'text-amber-600', bg: 'bg-amber-100' },
    resubmitted: { label: 'Ressubmetida', icon: 'fa-redo', color: 'text-blue-600', bg: 'bg-blue-100' },
    submitted: { label: 'Enviada', icon: 'fa-paper-plane', color: 'text-indigo-600', bg: 'bg-indigo-100' },
};

export default function History({ user, logs }) {
    const headerActions = (
        <Link
            href="/escritorio-virtual?v=musicas"
            className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-4 py-2.5 rounded-xl font-semibold transition-all shadow-sm flex items-center gap-2"
        >
            <i className="fas fa-arrow-left"></i>
            <span>Voltar para Músicas</span>
        </Link>
    );

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Histórico de Curadoria"
            headerSubtitle="Acompanhe as aprovações e rejeições das suas submissões"
            headerActions={headerActions}
        >
            <Head title="Histórico de Curadoria" />

            <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full whitespace-nowrap">
                        <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-xs uppercase font-bold tracking-wider">
                            <tr>
                                <th className="px-6 py-4 text-left rounded-tl-3xl">Música</th>
                                <th className="px-6 py-4 text-left">Ação</th>
                                <th className="px-6 py-4 text-left">Notas / Motivo</th>
                                <th className="px-6 py-4 text-left">Data</th>
                                <th className="px-6 py-4 text-center rounded-tr-3xl">Editar</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {logs.data.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                        <div className="flex flex-col items-center justify-center">
                                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                                <i className="fas fa-history text-2xl text-slate-400"></i>
                                            </div>
                                            <p className="text-lg font-medium text-slate-700">Nenhum histórico encontrado.</p>
                                            <p className="text-slate-500 mt-1">As aprovações e rejeições aparecerão aqui.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                logs.data.map(log => (
                                    <tr key={log.id} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="font-bold text-slate-800">
                                                    {log.music_track?.title || 'Música Removida'}
                                                </span>
                                                {log.music_track && (
                                                    <span className={`text-xs px-2 py-0.5 rounded-full inline-block mt-1 w-max ${STATUS_LABELS[log.music_track.status]?.color || 'bg-slate-100 text-slate-700'}`}>
                                                        {STATUS_LABELS[log.music_track.status]?.label || log.music_track.status}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${ACTION_LABELS[log.action]?.bg || 'bg-slate-100'}`}>
                                                    <i className={`fas ${ACTION_LABELS[log.action]?.icon || 'fa-info-circle'} ${ACTION_LABELS[log.action]?.color || 'text-slate-500'}`}></i>
                                                </div>
                                                <span className="font-medium text-slate-700">
                                                    {ACTION_LABELS[log.action]?.label || log.action}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-600 max-w-xs truncate" title={log.reason}>
                                            {log.reason || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {new Date(log.created_at).toLocaleDateString('pt-BR', {
                                                day: '2-digit', month: '2-digit', year: 'numeric',
                                                hour: '2-digit', minute: '2-digit'
                                            })}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            {log.music_track && log.music_track.status === 'rejected' && log.action === 'rejected' && (
                                                <Link
                                                    href={route('dashboard.musicas.edit', log.music_track_id)}
                                                    className="w-8 h-8 bg-white border border-slate-200 text-slate-600 rounded-xl flex items-center justify-center hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-all mx-auto"
                                                    title="Corrigir Música"
                                                >
                                                    <i className="fas fa-edit"></i>
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="mt-6">
                <Pagination links={logs.links} />
            </div>
        </AuthenticatedLayout>
    );
}

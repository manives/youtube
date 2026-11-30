import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Swal from 'sweetalert2';
import axios from 'axios';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';

export default function Index({ users, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [statusFilter, setStatusFilter] = useState(filters?.status || '');
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedUserApo, setSelectedUserApo] = useState(null);
    const [auditModalOpen, setAuditModalOpen] = useState(false);
    const [loadingAudit, setLoadingAudit] = useState(false);
    const [sendingReminderId, setSendingReminderId] = useState(null);

    // Toast configuration
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true
    });

    // Dispara manualmente o e-mail da esteira de aptidão operacional (mesma rotina do cron job)
    const handleSendReminder = async (user) => {
        if (!user) return;

        const currentScore = user.apo_percentage ?? 0;
        const remaining = Math.max(0, 100 - currentScore);

        const confirmResult = await Swal.fire({
            title: 'Disparar E-mail da Esteira?',
            html: `
                <div class="text-left text-xs space-y-3 text-slate-600 mt-2">
                    <p>Você está prestes a disparar manualmente a rotina do <b>Cron Job de Lembrete da Esteira</b> para o usuário:</p>
                    <div class="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                        <p class="font-black text-slate-800 text-sm">${user.nome_artistico || user.name}</p>
                        <p class="text-slate-500 font-medium">${user.email}</p>
                        <div class="flex items-center gap-2 mt-1">
                            <span class="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md font-bold text-[10px]">
                                <span class="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> ${currentScore}% concluído
                            </span>
                            <span class="text-slate-400 font-bold text-[10px]">(Faltam ${remaining}%)</span>
                        </div>
                    </div>
                    <div class="bg-amber-50/80 border border-amber-200/60 rounded-xl p-2.5 text-[11px] text-amber-800 space-y-1">
                        <p class="font-bold flex items-center gap-1"><i class="fas fa-info-circle text-amber-600"></i> O que será enviado:</p>
                        <ul class="list-disc list-inside space-y-0.5 text-amber-700 pl-1">
                            <li>E-mail oficial com espelho visual da esteira e modelo anti-fadiga</li>
                            <li>Notificação de alta prioridade no sino da plataforma</li>
                            <li>Notificação WebPush nativa (se habilitada pelo usuário)</li>
                        </ul>
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#4f46e5',
            cancelButtonColor: '#94a3b8',
            confirmButtonText: '<i class="fas fa-paper-plane mr-1.5"></i> Sim, Disparar Agora',
            cancelButtonText: 'Cancelar',
            reverseButtons: true,
            customClass: {
                popup: 'rounded-[28px]',
                confirmButton: 'rounded-xl font-black text-xs uppercase tracking-wider px-5 py-3',
                cancelButton: 'rounded-xl font-bold text-xs uppercase tracking-wider px-5 py-3'
            }
        });

        if (!confirmResult.isConfirmed) return;

        setSendingReminderId(user.id);
        try {
            const res = await axios.post(`/admin/apo/users/${user.id}/send-reminder`);
            if (res.data?.success) {
                Swal.fire({
                    title: 'Lembrete Disparado!',
                    text: res.data.message || `O e-mail e notificações da esteira foram enviados com sucesso para ${user.name}.`,
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    confirmButtonText: 'OK',
                    customClass: {
                        popup: 'rounded-[28px]',
                        confirmButton: 'rounded-xl font-black text-xs uppercase tracking-wider px-6 py-2.5'
                    }
                });
            } else {
                Swal.fire({
                    title: 'Atenção',
                    text: res.data?.message || 'Não foi possível disparar o lembrete.',
                    icon: 'warning',
                    confirmButtonColor: '#4f46e5',
                    customClass: {
                        popup: 'rounded-[28px]',
                        confirmButton: 'rounded-xl font-black text-xs uppercase tracking-wider px-6 py-2.5'
                    }
                });
            }
        } catch (err) {
            const errorMsg = err.response?.data?.message || 'Erro ao processar disparo do lembrete da esteira.';
            Swal.fire({
                title: 'Erro no Disparo',
                text: errorMsg,
                icon: 'error',
                confirmButtonColor: '#ef4444',
                customClass: {
                    popup: 'rounded-[28px]',
                    confirmButton: 'rounded-xl font-black text-xs uppercase tracking-wider px-6 py-2.5'
                }
            });
        } finally {
            setSendingReminderId(null);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/admin/apo', { search: searchTerm, status: statusFilter }, { preserveState: true });
    };

    const handleStatusFilterChange = (newStatus) => {
        setStatusFilter(newStatus);
        router.get('/admin/apo', { search: searchTerm, status: newStatus }, { preserveState: true });
    };

    // Abre modal lateral para auditoria de Aptidão Operacional do usuário
    const handleOpenAudit = async (user) => {
        setSelectedUser(user);
        setAuditModalOpen(true);
        setLoadingAudit(true);
        try {
            const res = await axios.get(`/admin/apo/users/${user.id}`);
            if (res.data?.success) {
                setSelectedUserApo(res.data.aptidao);
            }
        } catch (err) {
            Toast.fire({ icon: 'error', title: 'Erro ao carregar detalhes de APO.' });
        } finally {
            setLoadingAudit(false);
        }
    };

    const getScoreProgressColor = (score) => {
        if (score >= 100) return 'bg-emerald-500';
        if (score >= 50) return 'bg-indigo-500';
        return 'bg-amber-500';
    };

    const renderApoBadge = (percentage) => {
        if (percentage >= 100) {
            return (
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Apto
                </span>
            );
        }
        if (percentage > 0) {
            return (
                <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span> Em Curso
                </span>
            );
        }
        return (
            <span className="bg-slate-50 text-slate-500 border border-slate-200 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> Pendente
            </span>
        );
    };

    return (
        <AuthenticatedLayout header="Validação APO">
            <Head title="Validação APO — Aptidão Operacional" />

            <div className="space-y-8">
                {/* Search & Filters */}
                <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <form onSubmit={handleSearch} className="flex gap-3 w-full md:max-w-md">
                        <input
                            type="text"
                            placeholder="Buscar por ID, Nome ou E-mail..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="flex-1 h-[46px] border border-slate-200 rounded-2xl px-5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                        />
                        <button
                            type="submit"
                            className="h-[46px] px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg transition-all active:scale-95 cursor-pointer"
                        >
                            Buscar
                        </button>
                    </form>

                    {/* Filter tabs */}
                    <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0">
                        {[
                            { id: 'ALL', label: 'Todos' },
                            { id: 'COMPLETED', label: '100% Aptos' },
                            { id: 'IN_PROGRESS', label: 'Em Andamento' },
                            { id: 'PENDING', label: 'Pendentes' },
                        ].map(f => (
                            <button
                                key={f.id}
                                onClick={() => handleStatusFilterChange(f.id === 'ALL' ? '' : f.id)}
                                className={`shrink-0 h-[38px] px-4 rounded-xl font-bold text-xs transition-all uppercase tracking-wider border ${
                                    (f.id === 'ALL' && !statusFilter) || (statusFilter === f.id)
                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                                    : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 cursor-pointer'
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Users List */}
                <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 font-black uppercase tracking-widest text-[9px]">
                                    <th className="px-5 py-4">Usuário</th>
                                    <th className="px-3 py-4 text-center">Score APO</th>
                                    <th className="px-3 py-4 text-center">Status</th>
                                    <th className="px-2 py-4 text-center" title="Fase 1: Cadastro Básico">F1: Básico</th>
                                    <th className="px-2 py-4 text-center" title="Fase 2: Perfil Completo">F2: Perfil</th>
                                    <th className="px-2 py-4 text-center" title="Fase 3: Consentimentos">F3: Termos</th>
                                    <th className="px-2 py-4 text-center" title="Fase 4: Mandato de Autorização">F4: Mandato</th>
                                    <th className="px-2 py-4 text-center" title="Fase 5: Dados Bancários">F5: Bancário</th>
                                    <th className="px-2 py-4 text-center" title="Fase 6: Vitrine Virtual">F6: Vitrine</th>
                                    <th className="px-2 py-4 text-center" title="Fase 7: Notificações Push">F7: Push</th>
                                    <th className="px-2 py-4 text-center" title="Fase 8: Foto de Perfil">F8: Foto</th>
                                    <th className="px-2 py-4 text-center" title="Fase 9: Validação KYC">F9: KYC</th>
                                    <th className="px-5 py-4 text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                                {users.data.length > 0 ? (
                                    users.data.map(user => {
                                        // Helper para buscar status da fase pela chave canônica (key)
                                        const getFaseStatusByKey = (faseKey) => {
                                            const fasesList = Array.isArray(user.apo_fases) ? user.apo_fases : (user.apo_fases ? Object.values(user.apo_fases) : []);
                                            const fase = fasesList.find(f => f.key === faseKey);
                                            if (!fase) return { notApplicable: true, isCompleted: false, inProgress: false, label: 'Não aplicável' };
                                            return {
                                                notApplicable: false,
                                                isCompleted: fase.is_completed,
                                                inProgress: fase.status === 'in_progress',
                                                label: fase.status_label || (fase.is_completed ? 'Concluído' : 'Pendente')
                                            };
                                        };

                                        const renderFaseIndicatorByKey = (faseKey, title) => {
                                            const { notApplicable, isCompleted, inProgress, label } = getFaseStatusByKey(faseKey);
                                            if (notApplicable) {
                                                return (
                                                    <span className="text-slate-300 text-xs font-bold" title={`${title}: Não aplicável ao perfil`}>
                                                        —
                                                    </span>
                                                );
                                            }
                                            if (isCompleted) {
                                                return (
                                                    <span className="text-emerald-500 text-sm" title={`${title}: ${label}`}>
                                                        <i className="fas fa-check-circle"></i>
                                                    </span>
                                                );
                                            }
                                            if (inProgress) {
                                                return (
                                                    <span className="text-indigo-600 text-sm animate-pulse" title={`${title}: ${label}`}>
                                                        <i className="fas fa-spinner fa-spin"></i>
                                                    </span>
                                                );
                                            }
                                            return (
                                                <span className="text-slate-200 text-sm" title={`${title}: ${label}`}>
                                                    <i className="fas fa-circle-minus"></i>
                                                </span>
                                            );
                                        };

                                        return (
                                            <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-full bg-violet-600 text-white font-black flex items-center justify-center overflow-hidden border shadow-sm shrink-0">
                                                            {user.photo_url ? (
                                                                <img src={user.photo_url} alt="" className="w-full h-full object-cover" />
                                                            ) : (
                                                                user.name.charAt(0).toUpperCase()
                                                            )}
                                                        </div>
                                                        <div className="flex flex-col min-w-0">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="text-slate-800 leading-tight font-black truncate max-w-[140px]">{user.nome_artistico || user.name}</span>
                                                                {user.apo_role_title && (
                                                                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                                                                        user.apo_role === 'promoter' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-slate-100 text-slate-600'
                                                                    }`}>
                                                                        {user.apo_role_title}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-[10px] text-slate-400 font-medium mt-0.5 truncate max-w-[140px]">{user.email}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                
                                                <td className="px-3 py-4 text-center">
                                                    <div className="inline-flex items-center justify-center gap-1 bg-slate-100 border border-slate-200/50 px-2 py-0.5 rounded-lg">
                                                        <div className={`w-1.5 h-1.5 rounded-full ${getScoreProgressColor(user.apo_percentage)}`}></div>
                                                        <span className="text-slate-800 text-[10px] font-black">{user.apo_percentage}%</span>
                                                    </div>
                                                </td>

                                                <td className="px-3 py-4 text-center">
                                                    {renderApoBadge(user.apo_percentage)}
                                                </td>

                                                {/* 9 Fases Indicadoras mapeadas por Key */}
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('cadastro_basico', 'Fase 1: Cadastro Básico')}</td>
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('perfil_completo', 'Fase 2: Perfil Completo')}</td>
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('consentimentos', 'Fase 3: Consentimentos')}</td>
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('mandato_autorizacao', 'Fase 4: Mandato')}</td>
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('dados_bancarios', 'Fase 5: Dados Bancários')}</td>
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('vitrine', 'Fase 6: Vitrine Virtual')}</td>
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('push', 'Fase 7: Push')}</td>
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('foto', 'Fase 8: Foto')}</td>
                                                <td className="px-2 py-4 text-center">{renderFaseIndicatorByKey('kyc', 'Fase 9: KYC')}</td>

                                                <td className="px-5 py-4 text-center">
                                                    <div className="inline-flex items-center justify-center gap-1.5">
                                                        <button
                                                            onClick={() => handleOpenAudit(user)}
                                                            className="inline-flex items-center gap-1 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap"
                                                            title="Auditar Aptidão Operacional"
                                                        >
                                                            <i className="fas fa-clipboard-check text-[11px]"></i>
                                                            <span>Auditar</span>
                                                        </button>

                                                        <button
                                                            onClick={() => handleSendReminder(user)}
                                                            disabled={sendingReminderId === user.id}
                                                            className="inline-flex items-center gap-1 bg-violet-50 hover:bg-violet-600 text-violet-600 hover:text-white px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                                                            title="Disparar e-mail com a posição atual na esteira (Rotina do Cron Job)"
                                                        >
                                                            <i className={`fas ${sendingReminderId === user.id ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-[10px]`}></i>
                                                            <span>{sendingReminderId === user.id ? 'Enviando...' : 'Lembrete'}</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="13" className="px-6 py-12 text-center text-slate-400">
                                            Nenhum usuário encontrado com os filtros selecionados.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {users && users.links && (
                        <div className="p-4 border-t border-slate-100">
                            <DataTablePagination pagination={users} />
                        </div>
                    )}
                </div>
            </div>

            {/* AUDIT MODAL COM Z-INDEX SUPERIOR A SIDEBAR */}
            {auditModalOpen && selectedUser && (
                <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-white rounded-[32px] w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Header */}
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black flex items-center justify-center text-lg overflow-hidden border shadow-sm">
                                    {selectedUser.photo_url ? (
                                        <img src={selectedUser.photo_url} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        selectedUser.name.charAt(0).toUpperCase()
                                    )}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider">
                                            Validação APO
                                        </span>
                                        {selectedUserApo?.role_title && (
                                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${
                                                selectedUserApo.active_role === 'promoter' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200'
                                            }`}>
                                                {selectedUserApo.role_title}
                                            </span>
                                        )}
                                        <h3 className="text-lg font-black text-slate-800">{selectedUser.name}</h3>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-slate-400 font-semibold mt-0.5">
                                        <span>#{selectedUser.id}</span>
                                        <span>•</span>
                                        <span>{selectedUser.email}</span>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => { setAuditModalOpen(false); setSelectedUser(null); setSelectedUserApo(null); }}
                                className="w-9 h-9 rounded-xl bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <i className="fas fa-times text-sm"></i>
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-6 overflow-y-auto space-y-6 flex-1">
                            {loadingAudit ? (
                                <div className="py-12 text-center text-slate-400">
                                    <i className="fas fa-spinner fa-spin text-2xl mb-2 text-indigo-500"></i>
                                    <p className="text-xs font-bold uppercase tracking-wider">Carregando auditoria de APO...</p>
                                </div>
                            ) : selectedUserApo ? (
                                <>
                                    {/* Overall Readiness Card */}
                                    <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 space-y-3">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="font-black text-slate-700 uppercase tracking-wider">Índice Global de Aptidão Operacional</span>
                                            <span className="font-black text-indigo-600 text-sm">{selectedUserApo.overall_percentage}%</span>
                                        </div>
                                        <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden p-0.5">
                                            <div 
                                                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-emerald-500 transition-all duration-700 shadow-xs"
                                                style={{ width: `${Math.min(100, Math.max(0, selectedUserApo.overall_percentage))}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    {/* Fases */}
                                    <div className="space-y-4">
                                        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">
                                            Esteira de Fases Operacionais ({selectedUserApo.fases?.length || 0} Fases)
                                        </h4>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {(selectedUserApo.fases || []).map((fase) => {
                                                const isCompleted = fase.is_completed;
                                                const isInProgress = fase.status === 'in_progress';

                                                return (
                                                    <div 
                                                        key={fase.id}
                                                        className={`p-4 rounded-2xl border transition-all ${
                                                            isCompleted ? 'bg-emerald-50/20 border-emerald-100' : (isInProgress ? 'bg-indigo-50/20 border-indigo-100' : 'bg-slate-50 border-slate-100')
                                                        }`}
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="flex items-center gap-2.5">
                                                                <div className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                                                                    isCompleted ? 'bg-emerald-500 text-white' : (isInProgress ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-500')
                                                                }`}>
                                                                    {isCompleted ? <i className="fas fa-check text-[10px]"></i> : (fase.number || fase.id)}
                                                                </div>
                                                                <div>
                                                                    <h5 className="text-xs font-black text-slate-800">{fase.name}</h5>
                                                                    <span className="text-[10px] text-slate-400 font-medium block">
                                                                        {fase.completed_count}/{fase.total_count} requisitos
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                                                isCompleted ? 'bg-emerald-100 text-emerald-700' : (isInProgress ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-500')
                                                            }`}>
                                                                {fase.status_label || (isCompleted ? 'Concluído' : 'Pendente')}
                                                            </span>
                                                        </div>

                                                        {/* Items */}
                                                        {fase.items && fase.items.length > 0 && (
                                                            <div className="mt-3 pt-3 border-t border-slate-100/80 space-y-1.5">
                                                                {fase.items.map((item) => (
                                                                    <div key={item.id} className="flex items-center justify-between text-[11px]">
                                                                        <span className={`flex items-center gap-1.5 ${item.is_completed ? 'text-slate-700 font-bold' : 'text-slate-450'}`}>
                                                                            <i className={`text-[9px] ${item.is_completed ? 'fas fa-check-circle text-emerald-500' : 'far fa-circle text-slate-300'}`}></i>
                                                                            {item.title}
                                                                        </span>
                                                                        <span className={`text-[9px] font-black uppercase ${item.is_completed ? 'text-emerald-600' : 'text-slate-400'}`}>
                                                                            {item.is_completed ? 'OK' : 'Pendente'}
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </>
                            ) : null}
                        </div>

                        {/* Footer */}
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
                            <button
                                onClick={() => handleSendReminder(selectedUser)}
                                disabled={sendingReminderId === selectedUser.id}
                                className="inline-flex items-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Disparar e-mail com a posição atual na esteira (Rotina do Cron Job)"
                            >
                                <i className={`fas ${sendingReminderId === selectedUser.id ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-xs`}></i>
                                <span>{sendingReminderId === selectedUser.id ? 'Disparando...' : 'Disparar E-mail da Esteira'}</span>
                            </button>

                            <button
                                onClick={() => { setAuditModalOpen(false); setSelectedUser(null); setSelectedUserApo(null); }}
                                className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

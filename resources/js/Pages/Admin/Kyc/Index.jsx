import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import Swal from 'sweetalert2';
import axios from 'axios';
import KycImageZoomModal from '@/components/DashboardV2/Modals/KycImageZoomModal';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';

const REJECTION_OPTIONS = [
    {
        key: 'luminosidade',
        title: 'Baixa luminosidade no ambiente',
        motivo: 'Baixa luminosidade no ambiente.',
        ajuste: 'Opte pela luminosidade diurna. Luzes da casa muitas vezes principalmente quando é amarela não proporcionam um bom resultado de iluminação. Tente utilizar o flash do seu aparelho;',
        icon: 'fa-sun',
        colorBadge: 'bg-amber-50 text-amber-600 border-amber-200'
    },
    {
        key: 'foco',
        title: 'Documento sem foco / embaçado',
        motivo: 'O documento está sem foco, embaçado.',
        ajuste: 'Preste atenção na sua câmera quando ela está focando o documento e aguarde ela ajustar o foco. Para fotos do documento não é necessário estar segurando, você poderá colocar o documento sobre uma mesa e tirar a foto assim você conseguirá ajustar melhor o foco;',
        icon: 'fa-camera',
        colorBadge: 'bg-blue-50 text-blue-600 border-blue-200'
    },
    {
        key: 'validade',
        title: 'Documento fora da validade',
        motivo: 'Documento fora da validade.',
        ajuste: 'Você deverá tirar um novo documento, ou tirar a foto de um documento válido;',
        icon: 'fa-calendar-xmark',
        colorBadge: 'bg-rose-50 text-rose-600 border-rose-200'
    },
    {
        key: 'personalizado',
        title: 'Outro motivo (Personalizado)',
        motivo: '',
        ajuste: '',
        icon: 'fa-pen-to-square',
        colorBadge: 'bg-indigo-50 text-indigo-600 border-indigo-200'
    }
];

export default function Index({ users, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'PENDING_REVIEW');
    const [selectedUser, setSelectedUser] = useState(null);
    const [auditModalOpen, setAuditModalOpen] = useState(false);
    const [recentPhoneCodes, setRecentPhoneCodes] = useState([]);
    const [isRefreshingUser, setIsRefreshingUser] = useState(false);
    const [loadingAction, setLoadingAction] = useState(false);
    const [zoomModalOpen, setZoomModalOpen] = useState(false);
    const [zoomImageSrc, setZoomImageSrc] = useState('');
    const [zoomImageTitle, setZoomImageTitle] = useState('');

    // Modal de Rejeição de Documentos com Motivo e Ajuste
    const [docRejectModalOpen, setDocRejectModalOpen] = useState(false);
    const [selectedRejectKey, setSelectedRejectKey] = useState('luminosidade');
    const [customReason, setCustomReason] = useState('');
    const [customAdjustment, setCustomAdjustment] = useState('');

    const handleOpenZoomImage = (src, title) => {
        setZoomImageSrc(src);
        setZoomImageTitle(title);
        setZoomModalOpen(true);
    };

    // Toast configuration
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true
    });

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/admin/kyc', { search: searchTerm, status: statusFilter }, { preserveState: true });
    };

    const handleStatusFilterChange = (newStatus) => {
        setStatusFilter(newStatus);
        router.get('/admin/kyc', { search: searchTerm, status: newStatus }, { preserveState: true });
    };

    // Atualiza os dados do usuário selecionado a partir do backend
    const refreshSelectedUser = async (showFeedback = false) => {
        if (!selectedUser?.id) return;
        if (showFeedback) setIsRefreshingUser(true);
        try {
            const res = await axios.get(`/admin/kyc/users/${selectedUser.id}`);
            if (res.data?.success) {
                setSelectedUser(res.data.user);
                if (res.data.recent_phone_codes) {
                    setRecentPhoneCodes(res.data.recent_phone_codes);
                }
                if (showFeedback) {
                    Toast.fire({ icon: 'success', title: 'Dados sincronizados!' });
                }
            }
        } catch (e) {
            console.error('Erro ao atualizar usuário:', e);
        } finally {
            if (showFeedback) setIsRefreshingUser(false);
        }
    };

    // Abre modal lateral para auditoria do usuário carregando dados frescos imediatamente
    const handleOpenAudit = async (user) => {
        setSelectedUser(user);
        setRecentPhoneCodes([]);
        setAuditModalOpen(true);
        try {
            const res = await axios.get(`/admin/kyc/users/${user.id}`);
            if (res.data?.success) {
                setSelectedUser(res.data.user);
                if (res.data.recent_phone_codes) {
                    setRecentPhoneCodes(res.data.recent_phone_codes);
                }
            }
        } catch (e) {
            console.error('Erro ao obter detalhes frescos do usuário:', e);
        }
    };

    // Polling em tempo real enquanto o modal de auditoria estiver aberto
    useEffect(() => {
        if (!auditModalOpen || !selectedUser?.id) return;

        const interval = setInterval(() => {
            refreshSelectedUser(false);
        }, 3500);

        return () => clearInterval(interval);
    }, [auditModalOpen, selectedUser?.id]);

    const handleAction = async (actionUrl, successMessage) => {
        setLoadingAction(true);
        try {
            const response = await axios.post(actionUrl);
            if (response.data.success) {
                Toast.fire({ icon: 'success', title: successMessage });
                
                // Recarrega usuário selecionado para refletir o estado
                if (selectedUser) {
                    const userDetailsRes = await axios.get(`/admin/kyc/users/${selectedUser.id}`);
                    setSelectedUser(userDetailsRes.data.user);
                }
                
                // Recarrega lista
                router.reload({ only: ['users'] });
            }
        } catch (error) {
            const msg = error.response?.data?.message || 'Erro ao processar ação.';
            Swal.fire('Erro', msg, 'error');
        } finally {
            setLoadingAction(false);
        }
    };

    const handleReject = (actionUrl, title, promptText) => {
        Swal.fire({
            title: title,
            text: promptText,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, Rejeitar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#94a3b8',
            customClass: { popup: 'rounded-[30px]' }
        }).then((result) => {
            if (result.isConfirmed) {
                handleAction(actionUrl, 'Arquivo rejeitado e removido do cadastro.');
            }
        });
    };

    const handleConfirmDocReject = async () => {
        if (!selectedUser?.id) return;

        let finalReason = '';
        let finalAdjustment = '';

        if (selectedRejectKey === 'personalizado') {
            if (!customReason.trim()) {
                Swal.fire('Atenção', 'Por favor, informe o motivo da rejeição.', 'warning');
                return;
            }
            finalReason = customReason.trim();
            finalAdjustment = customAdjustment.trim();
        } else {
            const opt = REJECTION_OPTIONS.find(o => o.key === selectedRejectKey);
            finalReason = opt ? opt.motivo : '';
            finalAdjustment = opt ? opt.ajuste : '';
        }

        setLoadingAction(true);
        try {
            const response = await axios.post(`/admin/kyc/users/${selectedUser.id}/reject-document`, {
                reason: finalReason,
                adjustment: finalAdjustment
            });

            if (response.data.success) {
                Toast.fire({ icon: 'success', title: 'Documento rejeitado e usuário notificado com sucesso!' });
                setDocRejectModalOpen(false);

                // Recarrega usuário selecionado para refletir o estado
                const userDetailsRes = await axios.get(`/admin/kyc/users/${selectedUser.id}`);
                setSelectedUser(userDetailsRes.data.user);

                // Recarrega lista
                router.reload({ only: ['users'] });
            }
        } catch (error) {
            const msg = error.response?.data?.message || 'Erro ao rejeitar documento.';
            Swal.fire('Erro', msg, 'error');
        } finally {
            setLoadingAction(false);
        }
    };

    const getScoreProgressColor = (score) => {
        if (score >= 70) return 'bg-emerald-500';
        if (score >= 40) return 'bg-indigo-500';
        return 'bg-amber-500';
    };

    const getClassificationBadge = (classification) => {
        switch (classification) {
            case 'HIGH_CONFIDENCE':
                return <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider">Alta</span>;
            case 'MEDIUM_CONFIDENCE':
                return <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider">Média</span>;
            default:
                return <span className="bg-amber-50 text-amber-700 border border-amber-100 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider">Baixa</span>;
        }
    };

    const renderSimpleStatusBadge = (status) => {
        switch (status) {
            case 'APPROVED':
                return <span className="text-emerald-500"><i className="fas fa-check-circle"></i></span>;
            case 'PENDING_REVIEW':
                return <span className="text-indigo-600 animate-pulse" title="Em análise"><i className="fas fa-spinner fa-spin"></i></span>;
            case 'REJECTED':
                return <span className="text-rose-500" title="Rejeitado"><i className="fas fa-times-circle"></i></span>;
            default:
                return <span className="text-slate-200"><i className="fas fa-circle-minus"></i></span>;
        }
    };

    return (
        <AuthenticatedLayout header="Validação KYC">
            <Head title="Painel KYC" />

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
                            { id: 'PENDING_REVIEW', label: 'Em Análise' },
                            { id: 'LOW_CONFIDENCE', label: 'Low Conf.' },
                            { id: 'MEDIUM_CONFIDENCE', label: 'Medium Conf.' },
                            { id: 'HIGH_CONFIDENCE', label: 'High Conf.' },
                            { id: 'ALL', label: 'Todos' },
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
                                    <th className="px-6 py-4">Usuário</th>
                                    <th className="px-6 py-4 text-center">Score</th>
                                    <th className="px-6 py-4 text-center">Confiança</th>
                                    <th className="px-6 py-4 text-center">Email</th>
                                    <th className="px-6 py-4 text-center">CPF</th>
                                    <th className="px-6 py-4 text-center">WhatsApp</th>
                                    <th className="px-6 py-4 text-center">Documento</th>
                                    <th className="px-6 py-4 text-center">Vídeo KYC</th>
                                    <th className="px-6 py-4 text-center">Saques</th>
                                    <th className="px-6 py-4 text-right">Ação</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                                {users.data.length > 0 ? (
                                    users.data.map(user => (
                                        <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div 
                                                        onClick={() => user.photo_url && handleOpenZoomImage(user.photo_url, `Foto de Perfil - ${user.nome_artistico || user.name}`)}
                                                        className={`w-9 h-9 rounded-full bg-indigo-600 text-white font-black flex items-center justify-center overflow-hidden border shadow-sm ${
                                                            user.photo_url ? 'cursor-pointer hover:opacity-90 hover:scale-110 hover:ring-2 hover:ring-indigo-400 hover:ring-offset-1 transition-all active:scale-95 group/avatar relative' : ''
                                                        }`}
                                                        title={user.photo_url ? "Clique para ampliar a foto de perfil" : undefined}
                                                    >
                                                        {user.photo_url ? (
                                                            <>
                                                                <img src={user.photo_url} alt="" className="w-full h-full object-cover" />
                                                                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center transition-opacity">
                                                                    <i className="fas fa-search-plus text-white text-[10px]"></i>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            user.name.charAt(0).toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-slate-800 leading-tight font-black">{user.nome_artistico || user.name}</span>
                                                        <span className="text-[10px] text-slate-400 font-medium mt-0.5">{user.email}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            
                                            <td className="px-6 py-4 text-center">
                                                <div className="inline-flex items-center justify-center gap-1.5 bg-slate-100 border border-slate-200/50 px-2.5 py-1 rounded-lg">
                                                    <div className={`w-2 h-2 rounded-full ${getScoreProgressColor(user.kyc_score)}`}></div>
                                                    <span className="text-slate-800 text-[10px] font-black">{user.kyc_score} Pts</span>
                                                </div>
                                            </td>

                                            <td className="px-6 py-4 text-center">
                                                {getClassificationBadge(user.kyc_classification)}
                                            </td>

                                            <td className="px-6 py-4 text-center text-lg">
                                                {(user.email_verified || user.email_verified_at) ? <span className="text-emerald-500"><i className="fas fa-check-circle"></i></span> : <span className="text-slate-200"><i className="fas fa-circle-minus"></i></span>}
                                            </td>

                                            <td className="px-6 py-4 text-center text-lg">
                                                {user.cpf_verified ? <span className="text-emerald-500"><i className="fas fa-check-circle"></i></span> : <span className="text-slate-200"><i className="fas fa-circle-minus"></i></span>}
                                            </td>

                                            <td className="px-6 py-4 text-center text-lg">
                                                {(user.phone_verified || user.phone_verified_at) ? <span className="text-emerald-500"><i className="fas fa-check-circle"></i></span> : <span className="text-slate-200"><i className="fas fa-circle-minus"></i></span>}
                                            </td>

                                            <td className="px-6 py-4 text-center text-lg">
                                                {renderSimpleStatusBadge(user.document_status)}
                                            </td>

                                            <td className="px-6 py-4 text-center text-lg">
                                                {renderSimpleStatusBadge(user.selfie_status)}
                                            </td>

                                            <td className="px-6 py-4 text-center">
                                                {user.withdrawal_approved ? (
                                                    <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-black uppercase">Liberado</span>
                                                ) : (
                                                    <span className="bg-slate-50 text-slate-400 border border-slate-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase">Bloqueado</span>
                                                )}
                                            </td>

                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => handleOpenAudit(user)}
                                                    className="bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-100 px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95"
                                                >
                                                    Auditar KYC
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="10" className="px-6 py-12 text-center text-slate-400">
                                            <i className="fas fa-box-open text-3xl mb-2 block"></i>
                                            Nenhum registro encontrado para verificação.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <DataTablePagination pagination={users} />
                </div>
            </div>

            {/* AUDIT MODAL */}
            {auditModalOpen && selectedUser && (
                <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 sm:p-6">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setAuditModalOpen(false)}></div>
                    
                    <div className="relative bg-white w-full max-w-3xl max-h-[90vh] rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        <ModalHeader
                            title="Mesa de Auditoria de KYC"
                            subtitle={`Análise e validação dos documentos do usuário #${selectedUser.id}`}
                            icon="fas fa-shield-alt"
                            onClose={() => setAuditModalOpen(false)}
                        />

                        {/* Modal Content */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
                            {/* Profile Snapshot */}
                            <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-5 bg-white rounded-3xl border border-slate-100 shadow-sm gap-4">
                                <div className="flex items-center gap-4">
                                    <div 
                                        onClick={() => selectedUser.photo_url && handleOpenZoomImage(selectedUser.photo_url, `Foto de Perfil - ${selectedUser.nome_artistico || selectedUser.name}`)}
                                        className={`w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black flex items-center justify-center overflow-hidden shadow-sm shrink-0 text-xl border-2 border-white ring-2 ring-slate-50 ${
                                            selectedUser.photo_url ? 'cursor-pointer hover:opacity-90 hover:scale-105 hover:ring-indigo-400 transition-all active:scale-95 group/avatar relative' : ''
                                        }`}
                                        title={selectedUser.photo_url ? "Clique para ampliar a foto de perfil" : undefined}
                                    >
                                        {selectedUser.photo_url ? (
                                            <>
                                                <img src={selectedUser.photo_url} alt="" className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center transition-opacity">
                                                    <i className="fas fa-search-plus text-white text-xs"></i>
                                                </div>
                                            </>
                                        ) : (
                                            selectedUser.name.charAt(0).toUpperCase()
                                        )}
                                    </div>
                                    <div>
                                        <h4 className="font-black text-lg text-slate-800 leading-tight">{selectedUser.name}</h4>
                                        <span className="text-xs font-bold text-slate-400 block mt-0.5">CPF: {selectedUser.cpf || 'Não cadastrado'}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 bg-slate-50 px-5 py-3 rounded-2xl border border-slate-100 shrink-0">
                                    <div className={`w-3 h-3 rounded-full ${getScoreProgressColor(selectedUser.kyc_score)} shadow-sm`}></div>
                                    <div>
                                        <span className="text-[9px] font-black uppercase tracking-widest block text-slate-400 mb-0.5">Score KYC</span>
                                        <span className="text-xl font-black text-slate-700 leading-none">{selectedUser.kyc_score} Pts</span>
                                    </div>
                                </div>
                            </div>

                            {/* FASES AUDIT STEPS CHECKLIST */}
                            <div className="space-y-4">
                                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Checklist de Conformidade</h4>

                                {/* Fase 1: Email */}
                                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center border text-indigo-600 shadow-sm"><i className="fas fa-envelope text-xs"></i></div>
                                        <div>
                                            <span className="text-xs font-black text-slate-800 block">E-mail: {selectedUser.email}</span>
                                            <span className="text-[9px] font-bold text-slate-400 block uppercase mt-0.5">Fase 1 (+10 pts)</span>
                                        </div>
                                    </div>
                                    {(selectedUser.email_verified || selectedUser.email_verified_at) ? (
                                        <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider"><i className="fas fa-check-circle mr-1"></i> Verificado</span>
                                    ) : (
                                        <button
                                            onClick={() => handleAction(`/admin/kyc/users/${selectedUser.id}/verify-email`, 'E-mail validado e homologado com sucesso!')}
                                            disabled={loadingAction || !selectedUser.email}
                                            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md cursor-pointer transition-all active:scale-95"
                                        >
                                            Aprovar E-mail
                                        </button>
                                    )}
                                </div>

                                {/* Fase 2: CPF */}
                                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center border text-indigo-600 shadow-sm"><i className="fas fa-fingerprint text-xs"></i></div>
                                        <div>
                                            <span className="text-xs font-black text-slate-800 block">CPF: {selectedUser.cpf || 'Não cadastrado'}</span>
                                            <span className="text-[9px] font-bold text-slate-400 block uppercase mt-0.5">Fase 2 (+20 pts)</span>
                                        </div>
                                    </div>
                                    {selectedUser.cpf_verified ? (
                                        <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider"><i className="fas fa-check-circle mr-1"></i> Homologado</span>
                                    ) : (
                                        <button
                                            onClick={() => handleAction(`/admin/kyc/users/${selectedUser.id}/verify-cpf`, 'CPF verificado matematicamente e homologado!')}
                                            disabled={loadingAction || !selectedUser.cpf}
                                            className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md cursor-pointer transition-all active:scale-95"
                                        >
                                            Verificar CPF
                                        </button>
                                    )}
                                </div>

                                {/* Fase 3: Telefone WhatsApp */}
                                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex flex-col gap-3">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center border text-indigo-600 shadow-sm"><i className="fab fa-whatsapp text-xs"></i></div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-black text-slate-800 block">Telefone: {selectedUser.phone || 'Não informado'}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => refreshSelectedUser(true)}
                                                        title="Sincronizar código agora"
                                                        disabled={isRefreshingUser}
                                                        className="text-slate-400 hover:text-indigo-600 transition-colors p-1 cursor-pointer"
                                                    >
                                                        <i className={`fas fa-sync-alt text-[10px] ${isRefreshingUser ? 'fa-spin text-indigo-600' : ''}`}></i>
                                                    </button>
                                                </div>
                                                <span className="text-[9px] font-bold text-slate-400 block uppercase mt-0.5">Fase 3 (+10 pts)</span>
                                            </div>
                                        </div>
                                        {selectedUser.phone_verified ? (
                                            <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0"><i className="fas fa-check-circle mr-1"></i> Verificado</span>
                                        ) : (
                                            <button
                                                onClick={() => handleAction(`/admin/kyc/users/${selectedUser.id}/verify-phone`, 'WhatsApp validado com sucesso!')}
                                                disabled={loadingAction || !selectedUser.phone}
                                                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md cursor-pointer transition-all active:scale-95 shrink-0"
                                            >
                                                Aprovar Tel.
                                            </button>
                                        )}
                                    </div>

                                    {/* Bloco de Código Ativo e Códigos Recentes */}
                                    {(selectedUser.phone_validation_code || (recentPhoneCodes && recentPhoneCodes.length > 0)) && (
                                        <div className="bg-white p-3 rounded-xl border border-slate-150 space-y-2">
                                            {selectedUser.phone_validation_code && (
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Código Ativo Atual:</span>
                                                    <span className="bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg text-xs text-indigo-700 font-black tracking-wider select-all font-mono">
                                                        {selectedUser.phone_validation_code}
                                                    </span>
                                                </div>
                                            )}
                                            
                                            {recentPhoneCodes && recentPhoneCodes.length > 0 && (
                                                <div className="pt-2 border-t border-slate-100 space-y-1">
                                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                                                        Histórico Recente de Códigos:
                                                    </span>
                                                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                                                        {recentPhoneCodes.map((item, idx) => (
                                                            <div 
                                                                key={idx} 
                                                                className={`text-[10px] px-2 py-0.5 rounded-md border flex items-center gap-1.5 ${
                                                                    item.code === selectedUser.phone_validation_code
                                                                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold'
                                                                        : 'bg-slate-50 border-slate-200 text-slate-600'
                                                                }`}
                                                            >
                                                                <span className="font-mono font-bold select-all">{item.code}</span>
                                                                <span className="text-[8px] text-slate-400 font-medium">({item.time_ago})</span>
                                                                {item.code === selectedUser.phone_validation_code && (
                                                                    <span className="text-[8px] bg-indigo-200 text-indigo-800 px-1 rounded font-black uppercase">Ativo</span>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* DOCUMENT FILES AUDIT AREA */}
                            <div className="space-y-4">
                                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Fase 4: Documentos de Identidade (+25 pts)</h4>

                                <div className="border border-slate-100 rounded-3xl p-5 space-y-4">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-black text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">Tipo: {selectedUser.document_type || 'N/A'}</span>
                                        </div>
                                        <div className="flex gap-2">
                                            {selectedUser.document_status === 'APPROVED' ? (
                                                <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider"><i className="fas fa-check-circle mr-1"></i> Documentos Aprovados</span>
                                            ) : selectedUser.document_front_path ? (
                                                <>
                                                    <button
                                                        onClick={() => handleAction(`/admin/kyc/users/${selectedUser.id}/approve-document`, 'Documento aprovado!')}
                                                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95 transition-all cursor-pointer"
                                                        disabled={loadingAction}
                                                    >
                                                        Aprovar
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            setSelectedRejectKey('luminosidade');
                                                            setCustomReason('');
                                                            setCustomAdjustment('');
                                                            setDocRejectModalOpen(true);
                                                        }}
                                                        className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95 transition-all cursor-pointer"
                                                        disabled={loadingAction}
                                                    >
                                                        Rejeitar
                                                    </button>
                                                </>
                                            ) : (
                                                <span className="text-slate-400 font-bold text-xs uppercase tracking-wider italic">Nenhum upload feito</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Exibição do Último Motivo de Rejeição, se houver */}
                                    {selectedUser.document_rejection_reason && (
                                        <div className="bg-rose-50/90 border border-rose-200 rounded-2xl p-3.5 text-xs space-y-2 animate-in fade-in">
                                            <div className="text-[10px] font-black uppercase text-rose-800 flex items-center gap-1.5">
                                                <i className="fas fa-circle-xmark text-rose-600"></i> Último Motivo de Rejeição:
                                            </div>
                                            <p className="text-slate-800 font-bold">{selectedUser.document_rejection_reason}</p>
                                            {selectedUser.document_rejection_adjustment && (
                                                <div className="bg-emerald-50/90 border border-emerald-200/80 rounded-xl p-2.5">
                                                    <span className="text-[10px] font-black uppercase text-emerald-800 block mb-0.5">Como Corrigir (Ajuste):</span>
                                                    <p className="text-emerald-950 font-medium text-[11px] leading-relaxed">{selectedUser.document_rejection_adjustment}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Document Images Display */}
                                    {selectedUser.document_front_path && (() => {
                                        const isPdfFront = Boolean(selectedUser.document_front_is_pdf || selectedUser.document_front_path?.toLowerCase().includes('.pdf'));
                                        const isPdfBack = Boolean(selectedUser.document_back_is_pdf || selectedUser.document_back_path?.toLowerCase().includes('.pdf'));

                                        return (
                                        <div className="grid grid-cols-2 gap-4">
                                            {/* Frente */}
                                            <div className="space-y-1 text-center">
                                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Frente do Documento</span>
                                                <a 
                                                    href={`/admin/kyc/view-document/${selectedUser.id}/front`} 
                                                    onClick={(e) => {
                                                        if (!isPdfFront) {
                                                            e.preventDefault();
                                                            handleOpenZoomImage(`/admin/kyc/view-document/${selectedUser.id}/front`, 'Frente do Documento');
                                                        }
                                                    }}
                                                    target={isPdfFront ? "_blank" : undefined}
                                                    className="block border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:scale-[1.02] transition-transform duration-200 min-h-[140px] relative group"
                                                >
                                                    {isPdfFront ? (
                                                        <div className="w-full h-32 bg-slate-50 flex flex-col items-center justify-center text-rose-500">
                                                            <i className="fas fa-file-pdf text-4xl mb-2"></i>
                                                            <span className="text-[9px] font-black text-slate-600 uppercase tracking-wider">Visualizar PDF</span>
                                                        </div>
                                                    ) : (
                                                        <img 
                                                            src={`/admin/kyc/view-document/${selectedUser.id}/front`} 
                                                            alt="Frente" 
                                                            className="w-full h-32 object-cover" 
                                                        />
                                                    )}
                                                    <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10px] font-black uppercase tracking-widest transition-opacity duration-300">
                                                        Ampliar
                                                    </div>
                                                </a>
                                            </div>

                                            {/* Verso */}
                                            <div className="space-y-1 text-center">
                                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Verso do Documento</span>
                                                <a 
                                                    href={`/admin/kyc/view-document/${selectedUser.id}/back`} 
                                                    onClick={(e) => {
                                                        if (!isPdfBack) {
                                                            e.preventDefault();
                                                            handleOpenZoomImage(`/admin/kyc/view-document/${selectedUser.id}/back`, 'Verso do Documento');
                                                        }
                                                    }}
                                                    target={isPdfBack ? "_blank" : undefined}
                                                    className="block border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:scale-[1.02] transition-transform duration-200 min-h-[140px] relative group"
                                                >
                                                    {isPdfBack ? (
                                                        <div className="w-full h-32 bg-slate-50 flex flex-col items-center justify-center text-rose-500">
                                                            <i className="fas fa-file-pdf text-4xl mb-2"></i>
                                                            <span className="text-[9px] font-black text-slate-600 uppercase tracking-wider">Visualizar PDF</span>
                                                        </div>
                                                    ) : (
                                                        <img 
                                                            src={`/admin/kyc/view-document/${selectedUser.id}/back`} 
                                                            alt="Verso" 
                                                            className="w-full h-32 object-cover" 
                                                        />
                                                    )}
                                                    <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[10px] font-black uppercase tracking-widest transition-opacity duration-300">
                                                        Ampliar
                                                    </div>
                                                </a>
                                            </div>
                                        </div>
                                        );
                                    })()}
                                </div>
                            </div>

                            {/* VIDEO KYC AUDIT AREA */}
                            <div className="space-y-4">
                                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Fase 5: Vídeo de Identificação (+25 pts)</h4>

                                <div className="border border-slate-100 rounded-3xl p-5 space-y-4">
                                    <div className="flex justify-between items-center">
                                        <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Gravação do Usuário</span>
                                        <div className="flex gap-2">
                                            {selectedUser.selfie_status === 'APPROVED' ? (
                                                <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider"><i className="fas fa-check-circle mr-1"></i> Vídeo Aprovado</span>
                                            ) : selectedUser.selfie_path ? (
                                                <>
                                                    <button
                                                        onClick={() => handleAction(`/admin/kyc/users/${selectedUser.id}/approve-selfie`, 'Vídeo de identificação aprovado!')}
                                                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95 transition-all cursor-pointer"
                                                        disabled={loadingAction}
                                                    >
                                                        Aprovar
                                                    </button>
                                                    <button
                                                        onClick={() => handleReject(`/admin/kyc/users/${selectedUser.id}/reject-selfie`, 'Rejeitar Vídeo?', 'Deseja realmente rejeitar o vídeo deste usuário? O arquivo atual será excluído do storage.')}
                                                        className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider shadow-md active:scale-95 transition-all cursor-pointer"
                                                        disabled={loadingAction}
                                                    >
                                                        Rejeitar
                                                    </button>
                                                </>
                                            ) : (
                                                <span className="text-slate-400 font-bold text-xs uppercase tracking-wider italic">Nenhum vídeo enviado</span>
                                            )}
                                        </div>
                                    </div>

                                    {selectedUser.selfie_path && (
                                        <div className="flex justify-center">
                                            <button 
                                                type="button"
                                                onClick={() => handleOpenZoomImage(`/admin/kyc/view-selfie/${selectedUser.id}`, 'Vídeo de Identificação')}
                                                className="flex flex-col items-center justify-center border border-indigo-100 rounded-3xl p-5 hover:bg-slate-50 transition-all duration-200 max-w-sm w-full bg-slate-50/30 group cursor-pointer"
                                            >
                                                <div className="w-14 h-14 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform mb-3">
                                                    <i className="fas fa-play text-lg ml-0.5 animate-pulse"></i>
                                                </div>
                                                <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider">Reproduzir Gravação</span>
                                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Clique para assistir ao vídeo</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* FIRST WITHDRAWAL APPROVAL (Fase 6) */}
                            <div className="space-y-4 pt-4 border-t border-slate-100 pb-8">
                                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">Fase 6: Licenciamento de Saques (+10 pts)</h4>
                                
                                <div className="bg-slate-50 rounded-3xl p-5 border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
                                    <div className="flex-1 space-y-1">
                                        <span className="text-xs font-black text-slate-800 block">Homologação de Efetivação do 1º Saque</span>
                                        <span className="text-[10px] text-slate-450 leading-relaxed block">
                                            O licenciamento efetiva de qualquer saque requer a pontuação mínima de 90 pontos no KYC e a aprovação manual deste checkpoint de auditoria financeira.
                                        </span>
                                    </div>
                                    {selectedUser.withdrawal_approved ? (
                                        <span className="bg-emerald-500 text-white shadow-md px-3.5 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest shrink-0"><i className="fas fa-check-circle mr-1"></i> Auditado & Liberado</span>
                                    ) : (
                                        <button
                                            onClick={() => handleAction(`/admin/kyc/users/${selectedUser.id}/approve-withdrawal`, 'Primeiro saque liberado!')}
                                            disabled={loadingAction || selectedUser.kyc_score < 70}
                                            className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white disabled:text-slate-400 px-4 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-md transition-all active:scale-95 cursor-pointer shrink-0"
                                        >
                                            Liberar Saques
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL DE REJEIÇÃO DE DOCUMENTO (MOTIVO E AJUSTE) */}
            {docRejectModalOpen && selectedUser && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
                    <div className="bg-white rounded-[32px] max-w-2xl w-full p-6 sm:p-7 space-y-5 shadow-2xl border border-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
                        
                        {/* Header */}
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shadow-xs">
                                    <i className="fas fa-file-circle-xmark text-lg"></i>
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 text-base">Rejeitar Documentação de Identidade</h3>
                                    <p className="text-xs text-slate-400 font-medium">
                                        Usuário: <span className="font-bold text-slate-700">{selectedUser.nome_artistico || selectedUser.nome_completo || selectedUser.name}</span>
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDocRejectModalOpen(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                            >
                                <i className="fas fa-times text-xs"></i>
                            </button>
                        </div>

                        {/* Conteúdo com rolagem */}
                        <div className="space-y-4 overflow-y-auto pr-1">
                            <div>
                                <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                                    Selecione o Motivo da Rejeição:
                                </label>
                                <div className="space-y-2.5">
                                    {REJECTION_OPTIONS.map((opt) => {
                                        const isSelected = selectedRejectKey === opt.key;
                                        return (
                                            <div
                                                key={opt.key}
                                                onClick={() => setSelectedRejectKey(opt.key)}
                                                className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                                                    isSelected
                                                        ? 'border-rose-500 bg-rose-50/40 shadow-xs'
                                                        : 'border-slate-150 hover:border-slate-300 bg-white hover:bg-slate-50/50'
                                                }`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    <div className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center shrink-0 ${
                                                        isSelected ? 'border-rose-600 bg-rose-600' : 'border-slate-300 bg-white'
                                                    }`}>
                                                        {isSelected && <div className="w-2 h-2 rounded-full bg-white"></div>}
                                                    </div>

                                                    <div className="flex-1 space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${opt.colorBadge}`}>
                                                                <i className={`fas ${opt.icon} mr-1`}></i>
                                                                {opt.title}
                                                            </span>
                                                        </div>

                                                        {opt.key !== 'personalizado' ? (
                                                            <>
                                                                <p className="text-xs font-bold text-slate-800 leading-snug">
                                                                    {opt.motivo}
                                                                </p>
                                                                <div className="bg-emerald-50/70 border border-emerald-200/60 rounded-xl p-2.5 mt-1.5">
                                                                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block mb-0.5">
                                                                        Como Corrigir (Ajuste):
                                                                    </span>
                                                                    <p className="text-[11px] text-emerald-950 font-medium leading-relaxed">
                                                                        {opt.ajuste}
                                                                    </p>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <p className="text-[11px] text-slate-500">
                                                                Preencha abaixo um motivo e orientação específicos para este usuário.
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Campos se for personalizado */}
                            {selectedRejectKey === 'personalizado' && (
                                <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 animate-in fade-in">
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-600 uppercase tracking-wider mb-1">
                                            Motivo da Rejeição:
                                        </label>
                                        <input
                                            type="text"
                                            value={customReason}
                                            onChange={(e) => setCustomReason(e.target.value)}
                                            placeholder="Ex: Documento com parte dos dados ilegíveis..."
                                            className="w-full text-xs rounded-xl border border-slate-200 px-3 py-2 font-medium focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-600 uppercase tracking-wider mb-1">
                                            Como Corrigir (Ajuste Recomendado):
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={customAdjustment}
                                            onChange={(e) => setCustomAdjustment(e.target.value)}
                                            placeholder="Ex: Por favor, retire o documento do plástico protetor e fotografe em superfície plana..."
                                            className="w-full text-xs rounded-xl border border-slate-200 p-3 font-medium focus:ring-2 focus:ring-rose-500 focus:outline-none bg-white"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Preview da Mensagem */}
                            <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 space-y-2 border border-slate-800">
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                                        <i className="fas fa-eye text-xs"></i> Mensagem enviada por E-mail e Notificação Interna
                                    </span>
                                    <span className="text-[9px] text-slate-400 font-bold">Preview</span>
                                </div>

                                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-xs space-y-2 font-sans">
                                    <p className="text-slate-200 leading-relaxed">
                                        Oi <strong className="text-white font-bold">{selectedUser.nome_artistico || selectedUser.nome_completo || selectedUser.name}</strong>, tudo bem! Então, sua documentação foi rejeitada pelo motivo abaixo, e confira também como corrigir.
                                    </p>
                                    <div className="bg-rose-950/40 border border-rose-800/40 rounded-lg p-2.5">
                                        <span className="text-[10px] font-bold text-rose-300 uppercase block">Motivo:</span>
                                        <span className="text-rose-100 font-semibold text-xs leading-relaxed">
                                            {selectedRejectKey === 'personalizado' ? (customReason || '(Aguardando preenchimento...)') : REJECTION_OPTIONS.find(o => o.key === selectedRejectKey)?.motivo}
                                        </span>
                                    </div>
                                    <div className="bg-emerald-950/40 border border-emerald-800/40 rounded-lg p-2.5">
                                        <span className="text-[10px] font-bold text-emerald-300 uppercase block">Como Corrigir:</span>
                                        <span className="text-emerald-100 font-medium text-xs leading-relaxed">
                                            {selectedRejectKey === 'personalizado' ? (customAdjustment || '(Aguardando preenchimento...)') : REJECTION_OPTIONS.find(o => o.key === selectedRejectKey)?.ajuste}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 shrink-0">
                            <button
                                type="button"
                                onClick={() => setDocRejectModalOpen(false)}
                                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                                disabled={loadingAction}
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDocReject}
                                disabled={loadingAction}
                                className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                            >
                                {loadingAction ? (
                                    <>
                                        <i className="fas fa-spinner fa-spin"></i>
                                        <span>Processando...</span>
                                    </>
                                ) : (
                                    <>
                                        <i className="fas fa-paper-plane"></i>
                                        <span>Confirmar Rejeição e Notificar</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <KycImageZoomModal 
                isOpen={zoomModalOpen}
                onClose={() => setZoomModalOpen(false)}
                src={zoomImageSrc}
                title={zoomImageTitle}
            />
        </AuthenticatedLayout>
    );
}

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import SocialConnectionCard from '@/Components/DashboardV2/Social/SocialConnectionCard';
import Swal from 'sweetalert2';

export default function SocialIndex({ auth, socialConnections = [], dispatches = { data: [] } }) {
    const [dispatchList, setDispatchList] = useState(dispatches?.data || []);
    const [selectedDispatchForManualModal, setSelectedDispatchForManualModal] = useState(null);
    const [confirmingId, setConfirmingId] = useState(null);

    const getDispatchStatusBadge = (status) => {
        switch (status) {
            case 'published':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <i className="fas fa-check-circle text-emerald-600 text-[10px]"></i> Publicado
                    </span>
                );
            case 'queued':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-200">
                        <i className="fas fa-clock text-blue-600 text-[10px]"></i> Agendado / Fila
                    </span>
                );
            case 'manual_deletion_required':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
                        <i className="fas fa-exclamation-triangle text-amber-600 animate-pulse text-[11px]"></i> Exclusão Manual Necessária
                    </span>
                );
            case 'unpublished':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-700 border border-slate-200">
                        <i className="fas fa-trash-can text-slate-500 text-[10px]"></i> Despublicado
                    </span>
                );
            case 'cancelled_by_user':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-700 border border-slate-200">
                        <i className="fas fa-ban text-slate-500 text-[10px]"></i> Cancelado por Você
                    </span>
                );
            case 'failed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-200">
                        <i className="fas fa-times-circle text-rose-600 text-[10px]"></i> Falha
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                        {status}
                    </span>
                );
        }
    };

    const getPlatformIcon = (platform) => {
        switch (platform?.toLowerCase()) {
            case 'instagram':
                return <i className="fab fa-instagram text-pink-600"></i>;
            case 'youtube':
                return <i className="fab fa-youtube text-red-600"></i>;
            case 'tiktok':
                return <i className="fab fa-tiktok text-slate-900"></i>;
            case 'twitter':
            case 'x':
                return <i className="fab fa-x-twitter text-slate-900"></i>;
            case 'facebook':
                return <i className="fab fa-facebook text-blue-600"></i>;
            default:
                return <i className="fas fa-share-alt text-indigo-600"></i>;
        }
    };

    const handleConfirmManualDeletion = async (dispatchId) => {
        setConfirmingId(dispatchId);
        try {
            const res = await window.axios.post(`/api/social-connections/dispatches/${dispatchId}/confirm-manual-deletion`);
            if (res.data?.success) {
                setDispatchList((prev) =>
                    prev.map((d) => (d.id === dispatchId ? { ...d, status: 'unpublished', error_message: 'Exclusão manual confirmada no aplicativo.' } : d))
                );
                setSelectedDispatchForManualModal(null);
                Swal.fire({
                    icon: 'success',
                    title: 'Status Atualizado!',
                    text: 'O post foi marcado como despublicado no seu histórico.',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-3xl' },
                });
            }
        } catch (err) {
            console.error('Erro ao confirmar exclusão manual:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro ao confirmar',
                text: err.response?.data?.message || 'Falha ao atualizar status.',
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setConfirmingId(null);
        }
    };

    return (
        <AuthenticatedLayout
            user={auth?.user}
            header="Minhas Redes Sociais"
            headerSubtitle="Conecte suas contas, controle a publicação automática e visualize o histórico de postagens"
            headerIcon="fas fa-share-alt"
        >
            <Head title="Minhas Redes Sociais | Conexões & Publicação" />

            <div className="space-y-6">
                {/* Card Principal de Conexão e Gerenciamento */}
                <SocialConnectionCard initialConnections={socialConnections} />

                {/* SEÇÃO: HISTÓRICO DE POSTAGENS RECEBIDAS NO FEED DO USUÁRIO */}
                <div className="bg-white rounded-[32px] sm:rounded-[36px] p-6 sm:p-8 border border-slate-100 shadow-sm shadow-slate-200/50 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                            <h3 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                                <i className="fas fa-paper-plane text-indigo-600"></i>
                                Publicações Disparadas para suas Contas
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-400 font-medium">
                                Histórico de conteúdos oficiais publicados ou agendados pela plataforma nas suas redes conectadas.
                            </p>
                        </div>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 self-start sm:self-center">
                            {dispatchList.length} registro(s)
                        </span>
                    </div>

                    {dispatchList.length === 0 ? (
                        <div className="text-center py-10 text-slate-400 space-y-3">
                            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-400 flex items-center justify-center mx-auto text-2xl">
                                <i className="fas fa-bullhorn"></i>
                            </div>
                            <h4 className="font-bold text-slate-700 text-base">Nenhum disparo registrado ainda</h4>
                            <p className="text-xs text-slate-400 max-w-md mx-auto">
                                Quando os administradores da plataforma divulgarem lançamentos ou comunicados no seu perfil, eles aparecerão aqui com status e data.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {dispatchList.map((dispatch) => {
                                const isManualRequired = dispatch.status === 'manual_deletion_required';
                                const platformName = dispatch.connection?.platform === 'instagram' 
                                    ? 'Instagram' 
                                    : (dispatch.connection?.platform === 'tiktok' ? 'TikTok' : (dispatch.connection?.platform || 'Rede Social'));

                                return (
                                    <div
                                        key={dispatch.id}
                                        className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                                            isManualRequired
                                                ? 'border-amber-300 bg-amber-50/40 shadow-xs'
                                                : 'border-slate-100 hover:border-indigo-100 hover:shadow-xs bg-slate-50/50'
                                        }`}
                                    >
                                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                            <div className="flex items-start gap-3.5 min-w-0">
                                                {dispatch.campaign?.media_urls && dispatch.campaign.media_urls.length > 0 ? (
                                                    <img
                                                        src={dispatch.campaign.media_urls[0]}
                                                        alt=""
                                                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 shadow-2xs"
                                                    />
                                                ) : (
                                                    <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-base shrink-0">
                                                        <i className="fas fa-share-alt"></i>
                                                    </div>
                                                )}

                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <h4 className="font-black text-slate-800 text-sm truncate">
                                                            {dispatch.campaign?.title || 'Publicação Social'}
                                                        </h4>
                                                        {dispatch.connection && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white text-slate-600 border border-slate-200 shadow-2xs">
                                                                {getPlatformIcon(dispatch.connection.platform)}
                                                                <span>{dispatch.connection.profile_handle || dispatch.connection.platform}</span>
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                                                        {dispatch.campaign?.caption || 'Sem legenda'}
                                                    </p>
                                                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1 flex-wrap">
                                                        <span>
                                                            {dispatch.published_at 
                                                                ? `Publicado em ${new Date(dispatch.published_at).toLocaleString('pt-BR')}`
                                                                : `Criado em ${new Date(dispatch.created_at).toLocaleString('pt-BR')}`}
                                                        </span>
                                                        {dispatch.error_message && !isManualRequired && (
                                                            <span className="text-rose-500 font-semibold truncate max-w-xs" title={dispatch.error_message}>
                                                                • {dispatch.error_message}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="shrink-0 self-start sm:self-center">
                                                {getDispatchStatusBadge(dispatch.status)}
                                            </div>
                                        </div>

                                        {/* BANNER DE ALERTA: EXCLUSÃO MANUAL NECESSÁRIA */}
                                        {isManualRequired && (
                                            <div className="mt-3.5 p-3 rounded-xl bg-white border border-amber-300 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                                <div className="flex items-start sm:items-center gap-2.5 text-xs text-amber-900 min-w-0">
                                                    <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 text-sm font-bold">
                                                        <i className="fas fa-exclamation-triangle"></i>
                                                    </div>
                                                    <div className="leading-tight">
                                                        <span className="font-bold block text-amber-800">Postagem despublicada pelo painel administrativo</span>
                                                        <span className="text-amber-700/90 text-[11px]">
                                                            Como o {platformName} não permite exclusão via API por regra da Meta, você precisa remover este post manualmente no seu aplicativo.
                                                        </span>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => setSelectedDispatchForManualModal(dispatch)}
                                                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 cursor-pointer flex items-center gap-1.5 shadow-xs transition-all self-end sm:self-auto"
                                                >
                                                    <i className="fas fa-external-link-alt text-[10px]"></i>
                                                    Ver Detalhes / Como Excluir
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* CARD INFORMATIVO: COMO FUNCIONA A INTEGRAÇÃO */}
                <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-[32px] p-6 sm:p-8 relative overflow-hidden shadow-xl">
                    <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-6 translate-y-6">
                        <i className="fas fa-share-alt text-9xl"></i>
                    </div>

                    <div className="relative z-10 max-w-2xl space-y-3">
                        <span className="px-3 py-1 rounded-full text-xs font-black bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 uppercase tracking-wider">
                            Integração Oficial da Plataforma
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                            Segurança e Transparência em Primeiro Lugar
                        </h3>
                        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                            A Plataforma utiliza os protocolos oficiais OAuth 2.0 com segurança avançada. Redes como Instagram e TikTok protegem a integridade do seu perfil não permitindo que sistemas externos apaguem conteúdos já publicados. Você tem liberdade absoluta para gerenciar seus posts e conexões a qualquer momento.
                        </p>
                    </div>
                </div>
            </div>

            {/* MODAL: INSTRUÇÕES E EXCLUSÃO MANUAL NA REDE SOCIAL */}
            {selectedDispatchForManualModal && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn"
                    onClick={(e) => { if (e.target === e.currentTarget) setSelectedDispatchForManualModal(null); }}
                >
                    <div className="bg-white rounded-[32px] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-5">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-lg">
                                    <i className="fas fa-exclamation-triangle"></i>
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 text-base">
                                        Exclusão Manual no {selectedDispatchForManualModal.connection?.platform === 'instagram' ? 'Instagram' : (selectedDispatchForManualModal.connection?.platform === 'tiktok' ? 'TikTok' : 'Rede Social')}
                                    </h3>
                                    <p className="text-xs text-slate-400">
                                        Ação requerida diretamente na sua conta
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedDispatchForManualModal(null)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-all cursor-pointer"
                            >
                                <i className="fas fa-times text-xs"></i>
                            </button>
                        </div>

                        {/* Dados da Postagem e Conta */}
                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Conta Conectada</span>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-white text-slate-700 border border-slate-200">
                                    {getPlatformIcon(selectedDispatchForManualModal.connection?.platform)}
                                    {selectedDispatchForManualModal.connection?.profile_handle || '@minha-conta'}
                                </span>
                            </div>

                            <div className="flex items-start gap-3 pt-2 border-t border-slate-200/60">
                                {selectedDispatchForManualModal.campaign?.media_urls && selectedDispatchForManualModal.campaign.media_urls.length > 0 && (
                                    <img
                                        src={selectedDispatchForManualModal.campaign.media_urls[0]}
                                        alt=""
                                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                                    />
                                )}
                                <div className="min-w-0">
                                    <h5 className="font-bold text-slate-800 text-xs truncate">
                                        {selectedDispatchForManualModal.campaign?.title || 'Campanha'}
                                    </h5>
                                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                                        {selectedDispatchForManualModal.campaign?.caption || 'Sem legenda'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Explicação da Restrição da Plataforma */}
                        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 space-y-2">
                            <div className="font-bold flex items-center gap-1.5 text-amber-800">
                                <i className="fas fa-shield-alt text-amber-600"></i>
                                Por que a plataforma não pôde apagar automaticamente?
                            </div>
                            <p className="leading-relaxed text-[11px] text-amber-800/90">
                                A API oficial da Meta (Instagram) e TikTok proíbe que ferramentas externas excluam postagens já publicadas no feed. Por políticas de segurança dessas redes, apenas você tem autorização para deletar a publicação diretamente pelo app.
                            </p>
                        </div>

                        {/* Botão de Link Direto para a Publicação (se disponível) */}
                        {selectedDispatchForManualModal.platform_post_url ? (
                            <a
                                href={selectedDispatchForManualModal.platform_post_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
                            >
                                <i className="fab fa-instagram text-sm"></i>
                                Abrir Publicação no Instagram para Excluir
                                <i className="fas fa-external-link-alt text-[10px] ml-1"></i>
                            </a>
                        ) : (
                            <a
                                href={`https://www.instagram.com/${(selectedDispatchForManualModal.connection?.profile_handle || '').replace('@', '')}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
                            >
                                <i className="fab fa-instagram text-sm"></i>
                                Abrir Perfil no Instagram para Localizar o Post
                                <i className="fas fa-external-link-alt text-[10px] ml-1"></i>
                            </a>
                        )}

                        {/* Passo a Passo */}
                        <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs text-slate-600 space-y-1.5">
                            <span className="font-bold text-slate-700 block text-[11px] uppercase tracking-wider">Como Excluir:</span>
                            <div className="flex items-start gap-2 text-[11px]">
                                <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5">1</span>
                                <span>Abra o post no aplicativo do Instagram ou TikTok.</span>
                            </div>
                            <div className="flex items-start gap-2 text-[11px]">
                                <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5">2</span>
                                <span>Toque nos três pontinhos (<strong>···</strong>) no canto superior da postagem.</span>
                            </div>
                            <div className="flex items-start gap-2 text-[11px]">
                                <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-[9px] shrink-0 mt-0.5">3</span>
                                <span>Selecione a opção <strong>"Excluir"</strong> e confirme.</span>
                            </div>
                        </div>

                        {/* Ações do Rodapé do Modal */}
                        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                            <button
                                onClick={() => handleConfirmManualDeletion(selectedDispatchForManualModal.id)}
                                disabled={confirmingId === selectedDispatchForManualModal.id}
                                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                            >
                                {confirmingId === selectedDispatchForManualModal.id ? (
                                    <i className="fas fa-spinner fa-spin"></i>
                                ) : (
                                    <i className="fas fa-check"></i>
                                )}
                                Já excluí no aplicativo
                            </button>

                            <button
                                onClick={() => setSelectedDispatchForManualModal(null)}
                                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </AuthenticatedLayout>
    );
}

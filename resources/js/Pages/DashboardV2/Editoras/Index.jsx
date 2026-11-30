import React, { useState, useMemo } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import { validateMobilePhone } from '@/Utils/phoneValidation';
import { 
    Building2, 
    Music, 
    FileText, 
    Send, 
    Calendar, 
    Plus, 
    Trash2, 
    Edit3, 
    CheckCircle2, 
    Printer,
    Eye,
    Clock, 
    Sparkles, 
    RefreshCw, 
    AlertCircle, 
    Filter, 
    Layers, 
    ArrowRight, 
    Search,
    Mail,
    Phone,
    UserCheck,
    CheckSquare,
    Square,
    DollarSign,
    ExternalLink,
    Download,
    X,
    History,
    UserX,
    XCircle
} from 'lucide-react';
import Swal from 'sweetalert2';


export default function EditorasIndex({
    auth,
    publishers = [],
    pendingCatalogRequests = [],
    pendingTrackRequests = [],
    musicTracks = [],
    statements = [],
    linkHistories = [],
    linkHistory = [],
    stats = {},
}) {
    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (['editoras', 'vinculos', 'historico', 'historico_vinculos'].includes(tabParam)) {
                return tabParam;
            }
        }
        return 'editoras';
    }); // 'editoras' | 'vinculos' | 'historico' | 'historico_vinculos'
    const [searchQuery, setSearchQuery] = useState('');
    const [filterPublisher, setFilterPublisher] = useState('all'); // 'all' | publisher_id
    const [selectedTracks, setSelectedTracks] = useState([]);

    // Seleção em lote para solicitações de vínculo pendentes
    const [selectedPendingTrackIds, setSelectedPendingTrackIds] = useState([]);
    const [selectedPendingCatalogIds, setSelectedPendingCatalogIds] = useState([]);

    // Apenas editoras cujo vínculo foi efetivamente aceito/estabelecido são exibidas em "Minhas Editoras"
    const acceptedPublishers = useMemo(() => {
        return (publishers || []).filter(p => p.status === 'accepted');
    }, [publishers]);

    // Apenas obras cujo vínculo foi efetivamente aceito/estabelecido são exibidas na aba "Obras Vinculadas"
    const linkedMusicTracks = useMemo(() => {
        return (musicTracks || []).filter(track => Boolean(track.publisher_id && track.link_status === 'accepted'));
    }, [musicTracks]);

    const totalPendingCount = (pendingCatalogRequests?.length || 0) + (pendingTrackRequests?.length || 0);
    const selectedPendingCount = selectedPendingTrackIds.length + selectedPendingCatalogIds.length;
    const allPendingSelected = totalPendingCount > 0 && selectedPendingCount === totalPendingCount;

    const handleToggleTrackSelection = (id) => {
        setSelectedPendingTrackIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const handleToggleCatalogSelection = (id) => {
        setSelectedPendingCatalogIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const handleToggleSelectAllPending = () => {
        if (allPendingSelected) {
            setSelectedPendingTrackIds([]);
            setSelectedPendingCatalogIds([]);
        } else {
            setSelectedPendingTrackIds((pendingTrackRequests || []).map(r => r.id));
            setSelectedPendingCatalogIds((pendingCatalogRequests || []).map(r => r.id));
        }
    };

    const handleBatchRespond = (action) => {
        const isAccept = action === 'accept';
        const targetTrackIds = selectedPendingTrackIds.length > 0
            ? selectedPendingTrackIds
            : (selectedPendingCount === 0 ? (pendingTrackRequests || []).map(r => r.id) : []);
        const targetCatalogIds = selectedPendingCatalogIds.length > 0
            ? selectedPendingCatalogIds
            : (selectedPendingCount === 0 ? (pendingCatalogRequests || []).map(r => r.id) : []);

        const count = targetTrackIds.length + targetCatalogIds.length;
        if (count === 0) return;

        Swal.fire({
            title: isAccept ? `Autorizar ${count} Solicitação(ões) em Lote?` : `Recusar ${count} Solicitação(ões)?`,
            html: isAccept
                ? `<div class="text-sm text-slate-600 leading-relaxed">Você confirma a autorização em lote de <strong>${count} solicitação(ões)</strong> de vínculo? Todas as obras selecionadas passarão a ser gerenciadas pelas respectivas editoras conforme os percentuais estabelecidos.</div>`
                : `<div class="text-sm text-slate-600 leading-relaxed">Deseja realmente recusar em lote <strong>${count} solicitação(ões)</strong> de vínculo?</div>`,
            icon: isAccept ? 'question' : 'warning',
            showCancelButton: true,
            confirmButtonColor: isAccept ? '#059669' : '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: isAccept ? `Sim, Autorizar ${count} Solicitação(ões)` : `Sim, Recusar ${count}`,
            cancelButtonText: 'Cancelar',
        }).then((res) => {
            if (res.isConfirmed) {
                router.post(route('dashboard.editoras.batch-respond'), {
                    action,
                    track_request_ids: targetTrackIds,
                    catalog_request_ids: targetCatalogIds,
                }, {
                    preserveScroll: true,
                    onSuccess: (page) => {
                        setSelectedPendingTrackIds([]);
                        setSelectedPendingCatalogIds([]);
                        if (page?.props?.flash?.error) {
                            Swal.fire('Atenção', page.props.flash.error, 'error');
                            return;
                        }
                        Swal.fire({
                            icon: 'success',
                            title: isAccept ? 'Vínculos Autorizados!' : 'Solicitações Recusadas',
                            text: page?.props?.flash?.success || (isAccept ? `${count} solicitações autorizadas com sucesso.` : `${count} solicitações recusadas.`),
                            timer: 2500,
                            showConfirmButton: false,
                        });
                    },
                    onError: (errors) => {
                        const msg = errors?.error || errors?.message || Object.values(errors)[0] || 'Erro ao processar solicitações em lote.';
                        Swal.fire('Erro', msg, 'error');
                    }
                });
            }
        });
    };

    const handleRespondPublisherRequest = (pub, action) => {
        const isAccept = action === 'accept';
        Swal.fire({
            title: isAccept ? 'Autorizar Vínculo com Editora?' : 'Recusar Solicitação?',
            html: isAccept
                ? `<div class="text-sm text-slate-600 leading-relaxed">Você confirma a autorização para que a editora <strong>${pub.name}</strong> ${pub.is_full_catalog ? 'gerencie <strong>TODO O SEU CATÁLOGO</strong>' : 'se vincule ao seu perfil de compositor'} com participação de <strong class="text-indigo-600">${pub.default_share}%</strong> nos licenciamentos?</div>`
                : `<div class="text-sm text-slate-600">Deseja recusar a solicitação de vínculo da editora <strong>${pub.name}</strong>?</div>`,
            icon: isAccept ? 'question' : 'warning',
            showCancelButton: true,
            confirmButtonColor: isAccept ? '#059669' : '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: isAccept ? 'Sim, Autorizar Vínculo' : 'Sim, Recusar',
            cancelButtonText: 'Cancelar',
        }).then((res) => {
            if (res.isConfirmed) {
                router.post(`/escritorio-virtual/editoras/${pub.id}/respond`, { action }, {
                    preserveScroll: true,
                });
            }
        });
    };

    const handleRespondTrackRequest = (req, action) => {
        const isAccept = action === 'accept';
        Swal.fire({
            title: isAccept ? 'Autorizar Vínculo da Obra?' : 'Recusar Solicitação da Obra?',
            html: isAccept
                ? `<div class="text-sm text-slate-600 leading-relaxed">Autorizar a editora <strong>${req.publisher_name}</strong> a editar a obra <strong>"${req.music_title}"</strong> com percentual de <strong class="text-indigo-600">${req.publisher_share}%</strong> nos licenciamentos?</div>`
                : `<div class="text-sm text-slate-600">Deseja recusar o vínculo da obra <strong>"${req.music_title}"</strong> com a editora <strong>${req.publisher_name}</strong>?</div>`,
            icon: isAccept ? 'question' : 'warning',
            showCancelButton: true,
            confirmButtonColor: isAccept ? '#059669' : '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: isAccept ? 'Sim, Autorizar' : 'Sim, Recusar',
            cancelButtonText: 'Cancelar',
        }).then((res) => {
            if (res.isConfirmed) {
                router.post(`/escritorio-virtual/editoras/track-requests/${req.id}/respond`, { action }, {
                    preserveScroll: true,
                });
            }
        });
    };
    
    // Filtros do Histórico de Extratos
    const [searchStatementQuery, setSearchStatementQuery] = useState('');
    const [filterStatementPublisher, setFilterStatementPublisher] = useState('all');

    // Filtros do Histórico de Vínculos
    const [searchHistoryQuery, setSearchHistoryQuery] = useState('');
    const [filterHistoryRole, setFilterHistoryRole] = useState('all'); // 'all' | 'compositor' | 'editora'
    const [filterHistoryScope, setFilterHistoryScope] = useState('all'); // 'all' | 'catalog' | 'tracks'

    // Modais
    const [isPublisherModalOpen, setIsPublisherModalOpen] = useState(false);
    const [editingPublisher, setEditingPublisher] = useState(null);
    const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);
    const [statementPublisher, setStatementPublisher] = useState(null);
    const [viewingStatement, setViewingStatement] = useState(null);
    const [viewingTimbrado, setViewingTimbrado] = useState(null);
    const [viewingScopeHistory, setViewingScopeHistory] = useState(null);
    const [pdfLoading, setPdfLoading] = useState(true);



    // Form Editora
    const { data: pubData, setData: setPubData, post: postPub, put: putPub, processing: pubProcessing, reset: resetPub, errors: pubErrors } = useForm({
        name: '',
        email: '',
        document: '',
        phone: '',
        contact_person: '',
        statement_frequency: 'monthly',
        notes: '',
        assign_all_tracks: false,
        is_active: true,
    });

    // Form Envio Manual de Extrato
    const { data: stmtData, setData: setStmtData, post: postStmt, processing: stmtProcessing, reset: resetStmt } = useForm({
        start_date: '',
        end_date: '',
    });

    // Abrir Modal de Cadastro de Editora
    const handleOpenCreateModal = () => {
        setEditingPublisher(null);
        resetPub();
        setIsPublisherModalOpen(true);
    };

    // Abrir Modal de Edição de Editora
    const handleOpenEditModal = (pub) => {
        setEditingPublisher(pub);
        setPubData({
            name: pub.name,
            email: pub.email,
            document: pub.document || '',
            phone: pub.phone || '',
            contact_person: pub.contact_person || '',
            statement_frequency: pub.statement_frequency,
            notes: pub.notes || '',
            assign_all_tracks: false,
            is_active: pub.is_active,
        });
        setIsPublisherModalOpen(true);
    };

    // Salvar Editora (Criar ou Atualizar)
    const handleSavePublisher = (e) => {
        e.preventDefault();

        if (pubData.phone) {
            const val = validateMobilePhone(pubData.phone);
            if (!val.valid) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Telefone / WhatsApp Inválido',
                    text: val.message,
                    customClass: { container: 'z-[3000]' }
                });
                return;
            }
        }
        if (editingPublisher) {
            putPub(route('dashboard.editoras.update', editingPublisher.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setIsPublisherModalOpen(false);
                    resetPub();
                    Swal.fire({
                        icon: 'success',
                        title: 'Sucesso!',
                        text: 'Editora atualizada com sucesso.',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                },
            });
        } else {
            postPub(route('dashboard.editoras.store'), {
                preserveScroll: true,
                onSuccess: () => {
                    setIsPublisherModalOpen(false);
                    resetPub();
                    Swal.fire({
                        icon: 'success',
                        title: 'Editora Cadastrada!',
                        text: 'A nova editora foi cadastrada com sucesso.',
                        timer: 2000,
                        showConfirmButton: false,
                    });
                },
            });
        }
    };

    // Excluir Editora
    const handleDeletePublisher = (pub) => {
        Swal.fire({
            title: 'Desvincular Editora?',
            text: `Deseja realmente remover o vínculo com a editora "${pub.name}"? Todas as obras vinculadas perderão o vínculo automaticamente. A editora será notificada da ação.`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, desvincular',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('dashboard.editoras.destroy', pub.id), {
                    preserveScroll: true,
                    onSuccess: (page) => {
                        if (page?.props?.flash?.error) {
                            Swal.fire({
                                icon: 'error',
                                title: 'Não é possível desvincular',
                                text: page.props.flash.error,
                                confirmButtonColor: '#4f46e5',
                            });
                            return;
                        }
                        Swal.fire({
                            icon: 'success',
                            title: 'Desvinculada!',
                            text: page?.props?.flash?.success || 'Editora desvinculada com sucesso e todas as músicas foram desvinculadas.',
                            timer: 2500,
                            showConfirmButton: false,
                        });
                    },
                    onError: (errors) => {
                        const errorMsg = errors?.error || errors?.message || Object.values(errors)[0] || 'Não foi possível desvincular a editora.';
                        Swal.fire({
                            icon: 'error',
                            title: 'Não é possível desvincular',
                            text: errorMsg,
                            confirmButtonColor: '#4f46e5',
                        });
                    }
                });
            }
        });
    };

    // Vínculo individual de música
    const handleAssignSingleTrack = (musicTrackId, publisherId) => {
        router.post(route('dashboard.editoras.assign-track'), {
            music_track_id: musicTrackId,
            publisher_id: publisherId || null,
        }, {
            preserveScroll: true,
            onSuccess: (page) => {
                if (page?.props?.flash?.error) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Atenção',
                        text: page.props.flash.error,
                        confirmButtonColor: '#4f46e5',
                    });
                }
            },
            onError: (errors) => {
                const errorMsg = errors?.error || errors?.message || Object.values(errors)[0] || 'Erro na operação.';
                Swal.fire({
                    icon: 'error',
                    title: 'Atenção',
                    text: errorMsg,
                    confirmButtonColor: '#4f46e5',
                });
            }
        });
    };

    // Vínculo em lote / Seleção múltipla
    const handleToggleSelectTrack = (trackId) => {
        setSelectedTracks(prev => 
            prev.includes(trackId) ? prev.filter(id => id !== trackId) : [...prev, trackId]
        );
    };

    const handleSelectAllFilteredTracks = () => {
        if (selectedTracks.length === filteredTracks.length) {
            setSelectedTracks([]);
        } else {
            setSelectedTracks(filteredTracks.map(t => t.id));
        }
    };

    const handleBulkAssign = (publisherId, isAllCatalog = false) => {
        const targetCount = isAllCatalog ? musicTracks.length : selectedTracks.length;
        if (targetCount === 0) {
            Swal.fire('Aviso', 'Nenhuma música selecionada.', 'warning');
            return;
        }

        const pubName = publisherId 
            ? publishers.find(p => p.id === parseInt(publisherId))?.name || 'Editora'
            : 'Nenhuma (Desvincular)';

        Swal.fire({
            title: isAllCatalog ? 'Vincular Todo o Catálogo?' : 'Vincular Músicas Selecionadas?',
            text: isAllCatalog 
                ? `Todas as ${musicTracks.length} músicas do seu catálogo serão vinculadas à editora "${pubName}".`
                : `${selectedTracks.length} músicas selecionadas serão vinculadas à editora "${pubName}".`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#059669',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Confirmar Vínculo',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('dashboard.editoras.bulk-assign-tracks'), {
                    publisher_id: publisherId || null,
                    track_ids: isAllCatalog ? [] : selectedTracks,
                    all_tracks: isAllCatalog,
                }, {
                    preserveScroll: true,
                    onSuccess: (page) => {
                        if (page?.props?.flash?.error) {
                            Swal.fire({
                                icon: 'error',
                                title: 'Atenção',
                                text: page.props.flash.error,
                                confirmButtonColor: '#4f46e5',
                            });
                            return;
                        }
                        setSelectedTracks([]);
                        Swal.fire({
                            icon: 'success',
                            title: 'Sucesso!',
                            text: page?.props?.flash?.success || 'Vínculos atualizados com sucesso.',
                            timer: 2000,
                            showConfirmButton: false,
                        });
                    },
                    onError: (errors) => {
                        const errorMsg = errors?.error || errors?.message || Object.values(errors)[0] || 'Erro na operação.';
                        Swal.fire({
                            icon: 'error',
                            title: 'Atenção',
                            text: errorMsg,
                            confirmButtonColor: '#4f46e5',
                        });
                    }
                });
            }
        });
    };

    // Abrir Modal de Envio Manual de Extrato
    const handleOpenStatementModal = (pub) => {
        setStatementPublisher(pub);
        resetStmt();
        setIsStatementModalOpen(true);
    };

    // Executar Envio Manual de Extrato
    const handleSendManualStatement = (e) => {
        e.preventDefault();
        if (!statementPublisher) return;

        postStmt(route('dashboard.editoras.send-statement', statementPublisher.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsStatementModalOpen(false);
                resetStmt();
                Swal.fire({
                    icon: 'success',
                    title: 'Extrato Enviado!',
                    text: `O extrato timbrado foi gerado e enviado com sucesso para ${statementPublisher.email}.`,
                });
            },
        });
    };

    // Contagem de músicas vinculadas por editora
    const getPublisherTrackCount = (pubId) => {
        return linkedMusicTracks.filter(t => t.publisher_id === pubId).length;
    };

    // Filtros de Músicas Vinculadas (apenas obras com vínculo aceito/finalizado são exibidas nesta aba)
    const filteredTracks = useMemo(() => {
        return linkedMusicTracks.filter(track => {
            const matchesSearch = track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (track.genre && track.genre.toLowerCase().includes(searchQuery.toLowerCase()));

            if (!matchesSearch) return false;

            if (filterPublisher !== 'all') {
                return track.publisher_id === parseInt(filterPublisher);
            }

            return true;
        });
    }, [linkedMusicTracks, searchQuery, filterPublisher]);

    // Filtros de Extratos
    const filteredStatements = useMemo(() => {

        return statements.filter(st => {
            const query = searchStatementQuery.toLowerCase().trim();
            const matchesSearch = !query || 
                (st.publisher_name && st.publisher_name.toLowerCase().includes(query)) ||
                (st.sent_to_email && st.sent_to_email.toLowerCase().includes(query)) ||
                (st.statement_code && st.statement_code.toLowerCase().includes(query)) ||
                (st.period_start && st.period_start.includes(query)) ||
                (st.period_end && st.period_end.includes(query));

            const matchesPublisher = filterStatementPublisher === 'all' || 
                String(st.publisher_id) === String(filterStatementPublisher);

            return matchesSearch && matchesPublisher;
        });
    }, [statements, searchStatementQuery, filterStatementPublisher]);

    // Histórico de Vínculos do Compositor
    const composerLinkHistories = useMemo(() => {
        return linkHistories.length > 0 ? linkHistories : (linkHistory || []);
    }, [linkHistories, linkHistory]);

    const filteredHistories = useMemo(() => {
        return composerLinkHistories.filter(item => {
            const query = (searchHistoryQuery || '').toLowerCase().trim();
            const matchesSearch = !query || 
                (item.publisher_name && item.publisher_name.toLowerCase().includes(query)) ||
                (item.publisher_email && item.publisher_email.toLowerCase().includes(query)) ||
                (item.publisher_document && item.publisher_document.toLowerCase().includes(query)) ||
                (item.notes && item.notes.toLowerCase().includes(query));

            const matchesRole = filterHistoryRole === 'all' || item.unlinked_by_role === filterHistoryRole;

            const matchesScope = filterHistoryScope === 'all' || 
                (filterHistoryScope === 'catalog' && item.is_full_catalog) ||
                (filterHistoryScope === 'tracks' && !item.is_full_catalog);

            return matchesSearch && matchesRole && matchesScope;
        });
    }, [composerLinkHistories, searchHistoryQuery, filterHistoryRole, filterHistoryScope]);

    const handleResendStatement = (st) => {
        Swal.fire({
            title: 'Reenviar Extrato?',
            html: `<div class="text-sm text-slate-600">Deseja reenviar o extrato timbrado oficial para <strong>${st.sent_to_email}</strong>?</div>`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, Reenviar Agora',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#059669',
            customClass: { container: '!z-[50000]' },
        }).then((res) => {
            if (res.isConfirmed) {
                router.post(route('dashboard.editoras.statements.resend', st.id), {}, {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            icon: 'success',
                            title: 'Extrato Reenviado!',
                            text: `O extrato timbrado foi enviado com sucesso para ${st.sent_to_email}.`,
                            timer: 2500,
                            showConfirmButton: false,
                            customClass: { container: '!z-[50000]' },
                        });
                    },
                    onError: (err) => {
                        Swal.fire({
                            icon: 'error',
                            title: 'Falha no Reenvio',
                            text: 'Não foi possível reenviar o extrato.',
                            customClass: { container: '!z-[50000]' },
                        });
                    }
                });
            }
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Minhas Editoras"
            headerSubtitle="SOLICITAÇÕES DE VÍNCULO DE EDITORAS, PERCENTUAIS DE EDITORAÇÃO E EXTRATOS"
        >
            <Head title="Minhas Editoras & Vínculo de Obras — Compositor.Top" />

            <div className="space-y-6">
                
                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">

                    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 aspect-square shadow-xs">
                                <Building2 className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate" title="Editoras Autorizadas">Editoras Ativas</p>
                                <h3 className="text-lg sm:text-xl font-black text-slate-800 tracking-tight truncate">{stats.total_publishers || 0}</h3>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 aspect-square shadow-xs">
                                <Clock className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate" title="Solicitações Pendentes">Solicitações</p>
                                <h3 className="text-lg sm:text-xl font-black text-amber-600 tracking-tight truncate">{totalPendingCount}</h3>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 aspect-square shadow-xs">
                                <Music className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate" title="Obras Vinculadas">Obras Vinculadas</p>
                                <h3 className="text-lg sm:text-xl font-black text-emerald-600 tracking-tight truncate">
                                    {stats.linked_tracks || 0} <span className="text-[11px] sm:text-xs font-medium text-slate-400">/ {stats.total_tracks || 0}</span>
                                </h3>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 aspect-square shadow-xs">
                                <Send className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider truncate" title="Extratos Enviados">Extratos Enviados</p>
                                <h3 className="text-lg sm:text-xl font-black text-purple-600 tracking-tight truncate">{stats.total_statements_sent || 0}</h3>
                            </div>
                        </div>
                    </div>
                </div>

                {/* PAINEL DE SOLICITAÇÕES DE VINCULAÇÃO PENDENTES ENVIADAS PELAS EDITORAS */}
                {totalPendingCount > 0 && (
                    <div className="bg-amber-50/70 border-2 border-amber-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/60">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                                    <AlertCircle className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-900 text-sm sm:text-base">
                                        Solicitações de Vinculação de Editoras ({totalPendingCount})
                                    </h3>
                                    <p className="text-xs text-slate-600 font-medium">
                                        As editoras abaixo solicitaram permissão para gerenciar você ou suas obras. Confira o percentual proposto e autorize ou recuse.
                                    </p>
                                </div>
                            </div>

                            {/* Ações em Lote */}
                            <div className="flex items-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={handleToggleSelectAllPending}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-amber-300 text-slate-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                                    title={allPendingSelected ? 'Desmarcar todas' : 'Selecionar todas as solicitações'}
                                >
                                    {allPendingSelected ? (
                                        <>
                                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                                            <span>Desmarcar Todas</span>
                                        </>
                                    ) : (
                                        <>
                                            <Square className="w-4 h-4 text-slate-400" />
                                            <span>Selecionar Todas ({totalPendingCount})</span>
                                        </>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleBatchRespond('accept')}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider transition-all shadow-xs cursor-pointer"
                                >
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>
                                        {selectedPendingCount > 0
                                            ? `Autorizar Selecionadas (${selectedPendingCount})`
                                            : `Autorizar Todas (${totalPendingCount})`}
                                    </span>
                                </button>

                                {selectedPendingCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => handleBatchRespond('reject')}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Recusar ({selectedPendingCount})</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {pendingCatalogRequests.map((req) => {
                                const isSelected = selectedPendingCatalogIds.includes(req.id);
                                return (
                                    <div
                                        key={`cat-${req.id}`}
                                        className={`bg-white rounded-2xl p-5 border shadow-xs flex flex-col justify-between gap-4 transition-all ${
                                            isSelected
                                                ? 'border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-50/15'
                                                : 'border-amber-200 hover:border-amber-300'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleCatalogSelection(req.id)}
                                                            className="text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
                                                            title={isSelected ? 'Desmarcar' : 'Selecionar para ação em lote'}
                                                        >
                                                            {isSelected ? (
                                                                <CheckSquare className="w-4 h-4 text-emerald-600" />
                                                            ) : (
                                                                <Square className="w-4 h-4 text-slate-300 hover:text-slate-400" />
                                                            )}
                                                        </button>
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                            {req.is_full_catalog ? 'Vínculo de Catálogo Completo' : 'Vínculo de Compositor'}
                                                        </span>
                                                    </div>
                                                    <h4 className="font-black text-slate-800 text-base">{req.name}</h4>
                                                    <p className="text-xs text-slate-500">{req.email}</p>
                                                </div>
                                                <div className="text-right bg-indigo-50/80 border border-indigo-100 px-3 py-2 rounded-xl shrink-0">
                                                    <span className="block text-[9px] font-black uppercase tracking-wider text-indigo-400">Editora Receberá</span>
                                                    <span className="text-lg font-black text-indigo-700">{req.default_share}%</span>
                                                </div>
                                            </div>

                                            <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-1">
                                                <div className="flex justify-between">
                                                    <span>Escopo solicitado:</span>
                                                    <strong className="text-slate-800">
                                                        {req.is_full_catalog ? 'Todo o seu Catálogo Musical' : 'Cadastro de Compositor Parceiro'}
                                                    </strong>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Percentual da Editora nos Licenciamentos:</span>
                                                    <strong className="text-indigo-600">{req.default_share}%</strong>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Seu Percentual (Compositor):</span>
                                                    <strong className="text-emerald-600">{req.composer_share}%</strong>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                                            <button
                                                type="button"
                                                onClick={() => handleRespondPublisherRequest(req, 'accept')}
                                                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                                            >
                                                <CheckCircle2 className="w-4 h-4" /> Autorizar Vínculo
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleRespondPublisherRequest(req, 'reject')}
                                                className="py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer"
                                            >
                                                <X className="w-4 h-4" /> Recusar
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}

                            {pendingTrackRequests.map((req) => {
                                const isSelected = selectedPendingTrackIds.includes(req.id);
                                return (
                                    <div
                                        key={`trk-${req.id}`}
                                        className={`bg-white rounded-2xl p-5 border shadow-xs flex flex-col justify-between gap-4 transition-all ${
                                            isSelected
                                                ? 'border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-50/15'
                                                : 'border-amber-200 hover:border-amber-300'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleTrackSelection(req.id)}
                                                            className="text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
                                                            title={isSelected ? 'Desmarcar' : 'Selecionar para ação em lote'}
                                                        >
                                                            {isSelected ? (
                                                                <CheckSquare className="w-4 h-4 text-emerald-600" />
                                                            ) : (
                                                                <Square className="w-4 h-4 text-slate-300 hover:text-slate-400" />
                                                            )}
                                                        </button>
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                            Vínculo de Obra Musical
                                                        </span>
                                                    </div>
                                                    <h4 className="font-black text-slate-800 text-base">"{req.music_title}"</h4>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        Editora solicitante: <strong className="text-slate-700">{req.publisher_name}</strong>
                                                    </p>
                                                </div>
                                                <div className="text-right bg-indigo-50/80 border border-indigo-100 px-3 py-2 rounded-xl shrink-0">
                                                    <span className="block text-[9px] font-black uppercase tracking-wider text-indigo-400">Editora Receberá</span>
                                                    <span className="text-lg font-black text-indigo-700">{req.publisher_share}%</span>
                                                </div>
                                            </div>

                                            <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 space-y-1">
                                                <div className="flex justify-between">
                                                    <span>Obra solicitada:</span>
                                                    <strong className="text-slate-800">{req.music_title}</strong>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Percentual da Editora nos Licenciamentos:</span>
                                                    <strong className="text-indigo-600">{req.publisher_share}%</strong>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span>Seu Percentual (Compositor):</span>
                                                    <strong className="text-emerald-600">{req.composer_share}%</strong>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                                            <button
                                                type="button"
                                                onClick={() => handleRespondTrackRequest(req, 'accept')}
                                                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                                            >
                                                <CheckCircle2 className="w-4 h-4" /> Autorizar Obra
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleRespondTrackRequest(req, 'reject')}
                                                className="py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer"
                                            >
                                                <X className="w-4 h-4" /> Recusar
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Tabs de Navegação */}
                <div className="flex items-center border-b border-slate-200 gap-2 sm:gap-4 overflow-x-auto no-scrollbar scrollbar-none pb-px">
                    <button
                        onClick={() => setActiveTab('editoras')}
                        className={`pb-3.5 px-3 sm:px-4 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            activeTab === 'editoras'
                                ? 'border-emerald-600 text-emerald-600'
                                : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        <Building2 className="w-5 h-5 sm:w-5 sm:h-5 shrink-0" />
                        <span>Minhas Editoras</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black ${
                            activeTab === 'editoras' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                            {acceptedPublishers.length}
                        </span>
                    </button>

                    <button
                        onClick={() => setActiveTab('vinculos')}
                        className={`pb-3.5 px-3 sm:px-4 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            activeTab === 'vinculos'
                                ? 'border-emerald-600 text-emerald-600'
                                : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        <Music className="w-5 h-5 sm:w-5 sm:h-5 shrink-0" />
                        <span>Obras Vinculadas</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black ${
                            activeTab === 'vinculos' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                            {linkedMusicTracks.length}
                        </span>
                    </button>

                    <button
                        onClick={() => setActiveTab('historico')}
                        className={`pb-3.5 px-3 sm:px-4 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            activeTab === 'historico'
                                ? 'border-emerald-600 text-emerald-600'
                                : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        <FileText className="w-5 h-5 sm:w-5 sm:h-5 shrink-0" />
                        <span>Histórico de Extratos</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black ${
                            activeTab === 'historico' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                            {statements.length}
                        </span>
                    </button>

                    <button
                        onClick={() => setActiveTab('historico_vinculos')}
                        className={`pb-3.5 px-3 sm:px-4 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            activeTab === 'historico_vinculos'
                                ? 'border-emerald-600 text-emerald-600'
                                : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}
                    >
                        <History className="w-5 h-5 sm:w-5 sm:h-5 shrink-0" />
                        <span>Histórico de Vínculos</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-black ${
                            activeTab === 'historico_vinculos' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}>
                            {composerLinkHistories.length}
                        </span>
                    </button>
                </div>

                {/* ABA 1: MINHAS EDITORAS */}
                {activeTab === 'editoras' && (
                    <div className="space-y-4">
                        {acceptedPublishers.length === 0 ? (
                            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center shadow-sm">
                                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-300">
                                    <Building2 className="w-8 h-8" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-700 mb-1">Nenhuma editora vinculada</h3>
                                <p className="text-sm text-slate-500 max-w-md mx-auto">
                                    Quando uma editora solicitar vínculo com você ou com suas obras, a solicitação aparecerá na área de solicitações acima para sua autorização. Após o vínculo estabelecido, a editora aparecerá aqui.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {acceptedPublishers.map(pub => (
                                    <div key={pub.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:border-slate-200 transition-all flex flex-col justify-between">
                                        <div>
                                            <div className="flex items-start justify-between gap-4 mb-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-lg">
                                                        {pub.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <h3 className="font-black text-slate-800 text-lg leading-tight">{pub.name}</h3>
                                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-700">
                                                                Autorizada
                                                            </span>
                                                        </div>
                                                        <span className="text-xs text-slate-400 font-medium flex items-center gap-1 mt-0.5">
                                                            <Mail className="w-3.5 h-3.5" /> {pub.email}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="text-right bg-indigo-50/90 border border-indigo-100 px-3 py-1.5 rounded-2xl shrink-0">
                                                    <span className="block text-[9px] font-black uppercase tracking-wider text-indigo-400">Editoração</span>
                                                    <span className="text-base font-black text-indigo-700">{pub.default_share}%</span>
                                                </div>
                                            </div>

                                            {/* Detalhes da Editora */}
                                            <div className="grid grid-cols-2 gap-2.5 my-4 text-xs bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                                                <div>
                                                    <span className="text-slate-400 block font-medium">Tipo de Vínculo:</span>
                                                    <strong className="text-slate-800">
                                                        {pub.is_full_catalog ? 'Catálogo Completo' : 'Obras Específicas'}
                                                    </strong>
                                                </div>
                                                <div>
                                                    <span className="text-slate-400 block font-medium">Obras Vinculadas:</span>
                                                    <strong className="text-slate-700 text-sm">{pub.tracks_count} músicas</strong>
                                                </div>
                                                <div>
                                                    <span className="text-slate-400 block font-medium">Percentual da Editora:</span>
                                                    <strong className="text-indigo-600 font-black">{pub.default_share}% nos licenciamentos</strong>
                                                </div>
                                                <div>
                                                    <span className="text-slate-400 block font-medium">Seu Percentual:</span>
                                                    <strong className="text-emerald-600 font-black">{pub.composer_share}% nos licenciamentos</strong>
                                                </div>
                                                {pub.document && (
                                                    <div>
                                                        <span className="text-slate-400 block font-medium">CNPJ / Doc:</span>
                                                        <span className="text-slate-600">{pub.document}</span>
                                                    </div>
                                                )}
                                                {pub.last_statement_sent_at && (
                                                    <div>
                                                        <span className="text-slate-400 block font-medium">Último Extrato:</span>
                                                        <span className="text-slate-600">{pub.last_statement_sent_at}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Ações da Editora */}
                                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                                            <button
                                                onClick={() => handleOpenStatementModal(pub)}
                                                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-2 rounded-xl transition-all cursor-pointer"
                                            >
                                                <Send className="w-3.5 h-3.5" />
                                                Enviar Extrato Agora
                                            </button>

                                            <div className="flex items-center gap-1">
                                                <button
                                                    onClick={() => handleDeletePublisher(pub)}
                                                    className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                                                    title="Desvincular Editora"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ABA 2: OBRAS VINCULADAS */}
                {activeTab === 'vinculos' && (
                    <div className="space-y-4">
                        {linkedMusicTracks.length === 0 ? (
                            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center shadow-sm">
                                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-300">
                                    <Music className="w-8 h-8" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-700 mb-1">Nenhuma obra vinculada</h3>
                                <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                                    Quando uma editora solicitar vínculo com suas obras, as solicitações aparecerão na área de solicitações acima para sua autorização. As obras só aparecem nesta aba quando o processo de vínculo estiver finalizado.
                                </p>
                            </div>
                        ) : (
                            <>
                                {/* Barra de Filtro */}
                                <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <div className="relative min-w-[240px]">
                                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                placeholder="Buscar por título ou gênero..."
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                            />
                                        </div>

                                        {acceptedPublishers.length > 1 && (
                                            <select
                                                value={filterPublisher}
                                                onChange={(e) => setFilterPublisher(e.target.value)}
                                                className="bg-slate-50 border border-slate-200 rounded-xl text-xs py-2 px-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none font-medium text-slate-700 cursor-pointer"
                                            >
                                                <option value="all">Todas as Editoras ({linkedMusicTracks.length})</option>
                                                {acceptedPublishers.map(p => (
                                                    <option key={p.id} value={p.id}>
                                                        Editora: {p.name} ({getPublisherTrackCount(p.id)})
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                    <span className="text-xs text-slate-400 font-semibold">
                                        O gerenciamento de vínculos é iniciado pela editora e autorizado por você.
                                    </span>
                                </div>

                                {/* Lista de Músicas Vinculadas */}
                                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                                    {filteredTracks.length === 0 ? (
                                        <div className="p-12 text-center text-slate-400 font-medium text-sm">
                                            Nenhuma obra vinculada encontrada com os filtros atuais.
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-slate-100">
                                            {filteredTracks.map(track => (
                                                <div 
                                                    key={track.id} 
                                                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                                                >
                                                    <div className="flex items-center gap-3.5">
                                                        <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                                                            {track.cover_image ? (
                                                                <img src={`/storage/${track.cover_image}`} alt={track.title} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <Music className="w-5 h-5 text-slate-400" />
                                                            )}
                                                        </div>

                                                        <div>
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <h4 className="font-bold text-slate-800 text-sm leading-tight">{track.title}</h4>
                                                                {track.is_full_catalog && (
                                                                    <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
                                                                        Catálogo Completo
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-2 mt-0.5">
                                                                <span className="text-xs text-slate-400 font-medium">{track.genre}</span>
                                                                {track.created_at_formatted && (
                                                                    <>
                                                                        <span className="text-slate-300">•</span>
                                                                        <span className="text-[11px] text-slate-400">Cadastrada em {track.created_at_formatted}</span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3 self-end sm:self-center">
                                                        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-2xl">
                                                            <div>
                                                                <div className="text-xs font-black text-slate-800">{track.publisher_name}</div>
                                                                <div className="text-[10px] font-bold text-indigo-600">
                                                                    Editora: {track.publisher_share}% • Você: {track.composer_share}%
                                                                </div>
                                                            </div>
                                                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-100 text-emerald-800">
                                                                Autorizado
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* ABA 3: HISTÓRICO DE EXTRATOS */}
                {activeTab === 'historico' && (
                    <div className="space-y-4">
                        {/* Filtros e Busca de Extratos */}
                        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                            <div className="relative w-full sm:w-80">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                <input
                                    type="text"
                                    placeholder="Buscar por editora, e-mail, código..."
                                    value={searchStatementQuery}
                                    onChange={(e) => setSearchStatementQuery(e.target.value)}
                                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                />
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <Filter className="w-4 h-4 text-slate-400" />
                                <select
                                    value={filterStatementPublisher}
                                    onChange={(e) => setFilterStatementPublisher(e.target.value)}
                                    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:ring-2 focus:ring-emerald-500 focus:outline-none w-full sm:w-auto"
                                >
                                    <option value="all">Todas as Editoras ({statements.length})</option>
                                    {acceptedPublishers.map(pub => (
                                        <option key={pub.id} value={pub.id}>
                                            {pub.name} ({getPublisherTrackCount(pub.id)} obras vinculadas)
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>


                        {filteredStatements.length === 0 ? (
                            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center shadow-sm">
                                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-300">
                                    <FileText className="w-8 h-8" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-700 mb-1">
                                    {statements.length === 0 ? 'Nenhum extrato gerado ainda' : 'Nenhum extrato encontrado com os filtros selecionados'}
                                </h3>
                                <p className="text-sm text-slate-500 max-w-md mx-auto">
                                    {statements.length === 0 
                                        ? 'Assim que os extratos forem emitidos automaticamente pelo agendamento ou enviados manualmente, eles aparecerão aqui com todos os detalhes de auditoria.'
                                        : 'Tente alterar os termos de busca ou remover o filtro por editora.'}
                                </p>
                            </div>
                        ) : (
                            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
                                                <th className="py-3.5 px-4 whitespace-nowrap">Editora & Identificador</th>
                                                <th className="py-3.5 px-4 whitespace-nowrap">Período de Apuração</th>
                                                <th className="py-3.5 px-4 text-center whitespace-nowrap">Obras</th>
                                                <th className="py-3.5 px-4 text-center whitespace-nowrap">Licenças</th>
                                                <th className="py-3.5 px-4 text-center whitespace-nowrap">Aditivos</th>
                                                <th className="py-3.5 px-4 text-right whitespace-nowrap">Total Bruto</th>
                                                <th className="py-3.5 px-4 text-center whitespace-nowrap">Status de Envio</th>
                                                <th className="py-3.5 px-4 text-center whitespace-nowrap">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {filteredStatements.map(st => (
                                                <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                                                    <td className="py-3.5 px-4 font-bold text-slate-800">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-slate-900 font-extrabold whitespace-nowrap">{st.publisher_name}</span>
                                                            <span className="text-[10px] text-indigo-700 bg-indigo-50 font-bold px-2 py-0.5 rounded-full border border-indigo-100 whitespace-nowrap">
                                                                {st.frequency_label}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <span className="text-[11px] font-normal text-slate-500 whitespace-nowrap">{st.sent_to_email}</span>
                                                            <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded whitespace-nowrap">
                                                                #{st.statement_code}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-slate-700">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 text-slate-500">
                                                                <Calendar className="w-3.5 h-3.5" />
                                                            </div>
                                                            <div className="flex flex-col text-xs leading-tight whitespace-nowrap">
                                                                <span className="font-bold text-slate-800">{st.period_start}</span>
                                                                <span className="text-[10px] text-slate-400 font-semibold">a {st.period_end}</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                        <span className="font-black text-slate-800 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg">
                                                            {st.total_tracks}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 whitespace-nowrap shadow-xs">
                                                            <span className="font-extrabold">{st.total_licenses}</span>
                                                            <span className="text-[11px] font-medium">{st.total_licenses === 1 ? 'licença' : 'licenças'}</span>
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-purple-50 text-purple-700 border border-purple-200/70 whitespace-nowrap shadow-xs">
                                                            <span className="font-extrabold">{st.total_addendums}</span>
                                                            <span className="text-[11px] font-medium">{st.total_addendums === 1 ? 'aditivo' : 'aditivos'}</span>
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-right font-black text-slate-800 whitespace-nowrap">
                                                        R$ {st.total_gross_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                    </td>
                                                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 whitespace-nowrap shadow-xs">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                                            Enviado por E-mail
                                                        </span>
                                                        <span className="block text-[10px] text-slate-400 mt-1 font-medium whitespace-nowrap">
                                                            {st.sent_at}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setPdfLoading(true);
                                                                    setViewingTimbrado(st);
                                                                }}
                                                                className="w-8 h-8 rounded-xl flex items-center justify-center text-emerald-700 bg-emerald-50 hover:bg-emerald-100 hover:scale-105 active:scale-95 border border-emerald-200/60 shadow-xs transition-all cursor-pointer"
                                                                title="Ver Extrato"
                                                                data-tooltip="Ver Extrato"
                                                            >
                                                                <FileText className="w-4 h-4" />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => setViewingStatement(st)}
                                                                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-700 bg-slate-100 hover:bg-slate-200 hover:scale-105 active:scale-95 border border-slate-200 shadow-xs transition-all cursor-pointer"
                                                                title="Detalhes do Extrato"
                                                                data-tooltip="Detalhes do Extrato"
                                                            >
                                                                <Eye className="w-4 h-4" />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => handleResendStatement(st)}
                                                                className="w-8 h-8 rounded-xl flex items-center justify-center text-indigo-700 bg-indigo-50 hover:bg-indigo-100 hover:scale-105 active:scale-95 border border-indigo-200/60 shadow-xs transition-all cursor-pointer"
                                                                title="Reenviar por E-mail"
                                                                data-tooltip="Reenviar por E-mail"
                                                            >
                                                                <Send className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>


                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ABA 4: HISTÓRICO DE VÍNCULOS */}
                {activeTab === 'historico_vinculos' && (
                    <div className="space-y-4">
                        {/* Filtros e Busca de Histórico */}
                        <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                            <div className="relative w-full md:w-80">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                                <input
                                    type="text"
                                    value={searchHistoryQuery}
                                    onChange={(e) => setSearchHistoryQuery(e.target.value)}
                                    placeholder="Buscar por editora, e-mail, documento..."
                                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-medium"
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                                <select
                                    value={filterHistoryRole}
                                    onChange={(e) => setFilterHistoryRole(e.target.value)}
                                    className="bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm rounded-xl px-3 py-2 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 flex-1 md:flex-none cursor-pointer"
                                >
                                    <option value="all">Todas as Desvinculações</option>
                                    <option value="compositor">Desvinculado por Você</option>
                                    <option value="editora">Desvinculado pela Editora</option>
                                </select>

                                <select
                                    value={filterHistoryScope}
                                    onChange={(e) => setFilterHistoryScope(e.target.value)}
                                    className="bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm rounded-xl px-3 py-2 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 flex-1 md:flex-none cursor-pointer"
                                >
                                    <option value="all">Todos os Escopos</option>
                                    <option value="catalog">Catálogo Completo</option>
                                    <option value="tracks">Obras Específicas</option>
                                </select>
                            </div>
                        </div>

                        {filteredHistories.length === 0 ? (
                            <div className="bg-white rounded-3xl border border-slate-100 p-12 text-center shadow-sm">
                                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-300">
                                    <History className="w-8 h-8" />
                                </div>
                                <h3 className="text-lg font-bold text-slate-700 mb-1">
                                    {composerLinkHistories.length === 0 ? 'Nenhum histórico de vínculo registrado' : 'Nenhum registro encontrado'}
                                </h3>
                                <p className="text-sm text-slate-500 max-w-md mx-auto">
                                    {composerLinkHistories.length === 0 
                                        ? 'Quando você ou uma editora encerrarem um vínculo, o histórico completo com datas, percentuais e auditoria será preservado aqui.' 
                                        : 'Tente alterar os termos da busca ou ajustar os filtros.'}
                                </p>
                            </div>
                        ) : (
                            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                                <div className="overflow-x-auto scrollbar-none">
                                    <table className="w-full text-left text-xs text-slate-600">
                                        <thead className="bg-slate-50/75 border-b border-slate-100 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-400">
                                            <tr>
                                                <th className="py-3.5 pl-4 pr-3 font-bold">Editora</th>
                                                <th className="py-3.5 px-2 sm:px-3 font-bold text-center whitespace-nowrap">Escopo</th>
                                                <th className="py-3.5 px-2 sm:px-3 font-bold text-center whitespace-nowrap">Partilha</th>
                                                <th className="py-3.5 px-2 sm:px-3 font-bold text-center whitespace-nowrap">Início</th>
                                                <th className="py-3.5 px-2 sm:px-3 font-bold text-center whitespace-nowrap">Desvínculo</th>
                                                <th className="py-3.5 pl-2 pr-4 sm:pr-6 font-bold text-center whitespace-nowrap">Desvinculado Por</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {filteredHistories.map((item) => (
                                                <tr key={`history-${item.id}`} className="hover:bg-slate-50/60 transition-colors">
                                                    <td className="py-3 pl-4 pr-3">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs shrink-0 border border-indigo-100">
                                                                {item.publisher_photo ? (
                                                                    <img src={item.publisher_photo} alt={item.publisher_name} className="w-full h-full rounded-xl object-cover" />
                                                                ) : (
                                                                    item.publisher_name ? item.publisher_name.charAt(0).toUpperCase() : 'E'
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <span className="font-extrabold text-slate-800 block text-xs truncate max-w-[160px] sm:max-w-[200px] xl:max-w-xs">
                                                                    {item.publisher_name}
                                                                </span>
                                                                <span className="text-[11px] text-slate-400 block truncate max-w-[160px] sm:max-w-[200px] xl:max-w-xs leading-tight">
                                                                    {item.publisher_email}
                                                                </span>
                                                                {item.publisher_document && (
                                                                    <span className="text-[10px] text-slate-400/80 block truncate max-w-[160px] sm:max-w-[200px] xl:max-w-xs leading-none mt-0.5">
                                                                        {item.publisher_document}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="py-3 px-2 sm:px-3 text-center whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewingScopeHistory(item)}
                                                            className="group inline-flex items-center gap-1.5 transition-all duration-150 cursor-pointer hover:scale-105 active:scale-95 focus:outline-none"
                                                            title="Clique para ver a lista de músicas e percentuais vinculados"
                                                        >
                                                            {item.is_full_catalog ? (
                                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-50 group-hover:bg-purple-100 text-purple-700 border border-purple-200 shadow-2xs transition-colors">
                                                                    <Sparkles className="w-2.5 h-2.5 text-purple-500" />
                                                                    Catálogo Completo
                                                                    <Eye className="w-3 h-3 text-purple-400 group-hover:text-purple-600 ml-0.5" />
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 group-hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-2xs transition-colors">
                                                                    <Music className="w-2.5 h-2.5 text-slate-500" />
                                                                    {item.track_count > 0 ? `${item.track_count} obra(s)` : 'Obras Específicas'}
                                                                    <Eye className="w-3 h-3 text-slate-400 group-hover:text-slate-600 ml-0.5" />
                                                                </span>
                                                            )}
                                                        </button>
                                                    </td>

                                                    <td className="py-3 px-2 sm:px-3 text-center whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                                                            <span className="font-extrabold text-indigo-600">{item.default_share}%</span>
                                                            <span className="text-[9px] text-slate-400 font-bold uppercase">Ed.</span>
                                                            <span className="text-slate-300">/</span>
                                                            <span className="font-extrabold text-emerald-600">{item.composer_share}%</span>
                                                            <span className="text-[9px] text-slate-400 font-bold uppercase">Você</span>
                                                        </div>
                                                    </td>

                                                    <td className="py-3 px-2 sm:px-3 text-center whitespace-nowrap">
                                                        <span className="font-bold text-slate-700 block text-xs">
                                                            {item.accepted_at ? item.accepted_at.split(' ')[0] : (item.requested_at ? item.requested_at.split(' ')[0] : '—')}
                                                        </span>
                                                        {((item.accepted_at && item.accepted_at.split(' ')[1]) || (item.requested_at && item.requested_at.split(' ')[1])) && (
                                                            <span className="text-[10px] text-slate-400 block font-medium">
                                                                {item.accepted_at ? item.accepted_at.split(' ')[1] : item.requested_at.split(' ')[1]}
                                                            </span>
                                                        )}
                                                    </td>

                                                    <td className="py-3 px-2 sm:px-3 text-center whitespace-nowrap">
                                                        <span className="font-extrabold text-rose-600 block text-xs">
                                                            {item.unlinked_at ? item.unlinked_at.split(' ')[0] : '—'}
                                                        </span>
                                                        {item.unlinked_at && item.unlinked_at.split(' ')[1] && (
                                                            <span className="text-[10px] text-rose-400/90 block font-medium">
                                                                {item.unlinked_at.split(' ')[1]}
                                                            </span>
                                                        )}
                                                    </td>

                                                    <td className="py-3 pl-2 pr-4 sm:pr-6 text-center whitespace-nowrap">
                                                        {item.unlinked_by_role === 'compositor' ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
                                                                <UserX className="w-2.5 h-2.5 text-rose-500" />
                                                                Por Você
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs">
                                                                <Building2 className="w-2.5 h-2.5 text-amber-600" />
                                                                Pela Editora
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )}


                {/* MODAL: Cadastrar / Editar Editora */}
                {isPublisherModalOpen && (
                    <div className="fixed inset-0 z-[20000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-[32px] shadow-2xl max-w-lg w-full border border-slate-100 animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
                            <ModalHeader
                                title={editingPublisher ? 'Editar Editora' : 'Cadastrar Nova Editora'}
                                subtitle={editingPublisher ? 'Atualize os dados e periodicidade de extrato.' : 'Configure a editora para geração e envio automático de extratos.'}
                                icon="fas fa-building"
                                iconBgColor="bg-emerald-50"
                                iconTextColor="text-emerald-600"
                                iconBorderColor="border-emerald-100/60"
                                onClose={() => setIsPublisherModalOpen(false)}
                            />

                            <form onSubmit={handleSavePublisher} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                        Nome da Editora *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="Ex: Editora Musical Som Maior Ltda"
                                        value={pubData.name}
                                        onChange={(e) => setPubData('name', e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    />
                                    {pubErrors.name && <span className="text-xs text-rose-500 mt-1">{pubErrors.name}</span>}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                        E-mail para Envio de Extratos *
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        placeholder="editora@exemplo.com.br"
                                        value={pubData.email}
                                        onChange={(e) => setPubData('email', e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    />
                                    {pubErrors.email && <span className="text-xs text-rose-500 mt-1">{pubErrors.email}</span>}
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                            CNPJ / Documento
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="00.000.000/0001-00"
                                            value={pubData.document}
                                            onChange={(e) => setPubData('document', e.target.value)}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                            Telefone / WhatsApp
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="(00) 00000-0000"
                                            value={pubData.phone}
                                            onChange={(e) => setPubData('phone', e.target.value)}
                                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                        />
                                        {pubErrors.phone && (
                                            <p className="text-xs font-bold text-rose-500 mt-1 animate-in fade-in duration-200">{pubErrors.phone}</p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                        Periodicidade de Envio do Extrato *
                                    </label>
                                    <select
                                        value={pubData.statement_frequency}
                                        onChange={(e) => setPubData('statement_frequency', e.target.value)}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                    >
                                        <option value="daily">Diário (Todo dia)</option>
                                        <option value="weekly">Semanal (Toda semana)</option>
                                        <option value="biweekly">Quinzenal (A cada 15 dias)</option>
                                        <option value="monthly">Mensal (Todo mês)</option>
                                        <option value="quarterly">Trimestral (A cada 3 meses)</option>
                                        <option value="semiannual">Semestral (A cada 6 meses)</option>
                                    </select>
                                    <p className="text-[11px] text-slate-400 mt-1">
                                        O sistema emitirá e enviará o extrato timbrado no padrão visual oficial para o e-mail informado.
                                    </p>
                                </div>

                                {!editingPublisher && (
                                    <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-100 flex items-start gap-2.5">
                                        <input
                                            type="checkbox"
                                            id="assign_all"
                                            checked={pubData.assign_all_tracks}
                                            onChange={(e) => setPubData('assign_all_tracks', e.target.checked)}
                                            className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                                        />
                                        <label htmlFor="assign_all" className="text-xs text-emerald-900 font-medium leading-relaxed cursor-pointer">
                                            <strong>Vincular todo o meu catálogo atual ({musicTracks.length} músicas)</strong> imediatamente a esta editora.
                                        </label>
                                    </div>
                                )}

                                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setIsPublisherModalOpen(false)}
                                        className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={pubProcessing}
                                        className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all shadow-sm"
                                    >
                                        {pubProcessing ? 'Salvando...' : (editingPublisher ? 'Salvar Alterações' : 'Cadastrar Editora')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL: Enviar Extrato Manual */}
                {isStatementModalOpen && statementPublisher && (
                    <div className="fixed inset-0 z-[20000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-[32px] shadow-2xl max-w-md w-full border border-slate-100 animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
                            <ModalHeader
                                title="Enviar Extrato Timbrado"
                                subtitle={`Disparo oficial para ${statementPublisher.email}`}
                                icon="fas fa-paper-plane"
                                iconBgColor="bg-emerald-50"
                                iconTextColor="text-emerald-600"
                                iconBorderColor="border-emerald-100/60"
                                onClose={() => setIsStatementModalOpen(false)}
                            />

                            <form onSubmit={handleSendManualStatement} className="p-6 space-y-4">
                                <p className="text-xs text-slate-500">
                                    O extrato com as obras vinculadas, licenças emitidas e aditivos será gerado no padrão timbrado da plataforma e enviado para <strong className="text-slate-800">{statementPublisher.email}</strong>.
                                </p>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                            Data Inicial (Opcional)
                                        </label>
                                        <input
                                            type="date"
                                            value={stmtData.start_date}
                                            onChange={(e) => setStmtData('start_date', e.target.value)}
                                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                            Data Final (Opcional)
                                        </label>
                                        <input
                                            type="date"
                                            value={stmtData.end_date}
                                            onChange={(e) => setStmtData('end_date', e.target.value)}
                                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                                        />
                                    </div>
                                </div>
                                <p className="text-[10px] text-slate-400">
                                    * Deixe em branco para utilizar a periodicidade padrão cadastrada para a editora.
                                </p>

                                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setIsStatementModalOpen(false)}
                                        className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={stmtProcessing}
                                        className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                                    >
                                        {stmtProcessing ? (
                                            <>
                                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                                Gerando & Enviando...
                                            </>
                                        ) : (
                                            <>
                                                <Send className="w-3.5 h-3.5" />
                                                Confirmar & Enviar
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* MODAL: Visualizar Detalhes do Extrato */}
                {viewingStatement && (
                    <div className="fixed inset-0 z-[20000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-[32px] shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
                            <ModalHeader
                                title="Extrato de Editoramento"
                                subtitle={`${viewingStatement.publisher_name} • Período ${viewingStatement.period_start} a ${viewingStatement.period_end}`}
                                icon="fas fa-file-invoice-dollar"
                                iconBgColor="bg-emerald-50"
                                iconTextColor="text-emerald-600"
                                iconBorderColor="border-emerald-100/60"
                                onClose={() => setViewingStatement(null)}
                            />

                            <div className="p-6 overflow-y-auto space-y-4 text-xs">
                                {/* Resumo de Valores */}
                                <div className="grid grid-cols-4 gap-2 text-center">
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <span className="text-slate-400 text-[10px] uppercase font-bold block">Obras</span>
                                        <strong className="text-sm font-black text-slate-800">{viewingStatement.total_tracks}</strong>
                                    </div>
                                    <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                                        <span className="text-emerald-600 text-[10px] uppercase font-bold block">Licenças</span>
                                        <strong className="text-sm font-black text-emerald-700">{viewingStatement.total_licenses}</strong>
                                    </div>
                                    <div className="bg-purple-50 p-3 rounded-xl border border-purple-100">
                                        <span className="text-purple-600 text-[10px] uppercase font-bold block">Aditivos</span>
                                        <strong className="text-sm font-black text-purple-700">{viewingStatement.total_addendums}</strong>
                                    </div>
                                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-100">
                                        <span className="text-amber-600 text-[10px] uppercase font-bold block">Arrecadação</span>
                                        <strong className="text-xs font-black text-amber-800">R$ {viewingStatement.total_gross_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                                    </div>
                                </div>


                                {/* Licenças */}
                                <div>
                                    <h4 className="font-bold text-slate-800 uppercase text-[11px] mb-2 border-b pb-1">
                                        Licenças Comerciais Emitidas
                                    </h4>
                                    {viewingStatement.statement_payload?.licenses?.length > 0 ? (
                                        <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                                            {viewingStatement.statement_payload.licenses.map((lic, idx) => (
                                                <div key={idx} className="p-2.5 flex items-center justify-between text-slate-700">
                                                    <div>
                                                        <strong>{lic.music_title}</strong>
                                                        <span className="block text-[10px] text-slate-400">{lic.artist_name} • {lic.license_type}</span>
                                                    </div>
                                                    <div className="text-right">
                                                        <strong className="text-emerald-600">R$ {lic.price.toFixed(2)}</strong>
                                                        <span className="block text-[10px] text-slate-400">{lic.date}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-slate-400 italic">Nenhuma licença emitida no período.</p>
                                    )}
                                </div>

                                {/* Aditivos */}
                                <div>
                                    <h4 className="font-bold text-slate-800 uppercase text-[11px] mb-2 border-b pb-1">
                                        Aditivos Contratuais
                                    </h4>
                                    {viewingStatement.statement_payload?.addendums?.length > 0 ? (
                                        <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                                            {viewingStatement.statement_payload.addendums.map((add, idx) => (
                                                <div key={idx} className="p-2.5 flex items-center justify-between text-slate-700">
                                                    <div>
                                                        <strong>{add.music_title}</strong>
                                                        <span className="block text-[10px] text-slate-400">{add.addendum_type} (#{add.contract_number})</span>
                                                    </div>
                                                    <span className="text-[10px] text-slate-400">{add.date}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-slate-400 italic">Nenhum aditivo contratual registrado no período.</p>
                                    )}
                                </div>
                            </div>

                            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
                                <button
                                    onClick={() => setViewingStatement(null)}
                                    className="px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer"
                                >
                                    Fechar
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* MODAL: Visualizar Extrato Para Editoramento (PDF) */}
                {viewingTimbrado && (
                    <div className="fixed inset-0 z-[20000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6" onClick={() => setViewingTimbrado(null)}>
                        <div className="bg-white rounded-[32px] shadow-2xl max-w-5xl w-full h-[92vh] flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200 overflow-hidden" onClick={e => e.stopPropagation()}>
                            <ModalHeader
                                title="Extrato Para Editoramento"
                                subtitle={`${viewingTimbrado.publisher_name} • #${viewingTimbrado.statement_code} • Período ${viewingTimbrado.period_start} a ${viewingTimbrado.period_end}`}
                                icon="fas fa-file-invoice-dollar"
                                iconBgColor="bg-emerald-50"
                                iconTextColor="text-emerald-600"
                                iconBorderColor="border-emerald-100/60"
                                onClose={() => setViewingTimbrado(null)}
                            >
                                <div className="flex items-center gap-2 ml-auto mr-3">
                                    <a
                                        href={route('dashboard.editoras.statements.pdf', { statement: viewingTimbrado.id, download: 1 })}
                                        download
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-sm cursor-pointer"
                                        title="Baixar arquivo PDF automaticamente"
                                    >
                                        <Download className="w-3.5 h-3.5" /> Baixar PDF
                                    </a>
                                    <a
                                        href={route('dashboard.editoras.statements.pdf', { statement: viewingTimbrado.id, inline: 1 })}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer"
                                        title="Abrir PDF em nova aba para visualização e impressão"
                                    >
                                        <Printer className="w-3.5 h-3.5" /> Imprimir
                                    </a>
                                </div>
                            </ModalHeader>

                            <div className="flex-1 bg-slate-100 p-2 sm:p-4 overflow-hidden relative">
                                {pdfLoading && (
                                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs flex flex-col items-center justify-center gap-3 z-50 transition-all duration-300">
                                        <div className="relative w-12 h-12 flex items-center justify-center">
                                            <div className="absolute inset-0 rounded-full border-4 border-slate-200/30"></div>
                                            <div className="absolute inset-0 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin"></div>
                                        </div>
                                        <p className="text-xs font-black text-white uppercase tracking-widest animate-pulse">
                                            Carregando PDF do Extrato...
                                        </p>
                                    </div>
                                )}
                                <iframe
                                    id="timbrado-statement-iframe"
                                    src={route('dashboard.editoras.statements.pdf', { statement: viewingTimbrado.id, inline: 1 })}
                                    onLoad={() => setPdfLoading(false)}
                                    className="w-full h-full rounded-2xl bg-white border border-slate-200 shadow-inner"
                                    title="Extrato Para Editoramento"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* MODAL: Músicas e Percentuais Vinculados no Histórico */}
                {viewingScopeHistory && (
                    <div 
                        className="fixed inset-0 z-[20000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
                        onClick={() => setViewingScopeHistory(null)}
                    >
                        <div 
                            className="bg-white rounded-[32px] shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200 overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <ModalHeader
                                title="Obras e Percentuais Vinculados"
                                subtitle={`${viewingScopeHistory.publisher_name} • ${viewingScopeHistory.is_full_catalog ? 'Catálogo Completo' : `${viewingScopeHistory.tracks?.length || viewingScopeHistory.track_count} obra(s) vinculada(s)`}`}
                                icon="fas fa-music"
                                iconBgColor="bg-indigo-50"
                                iconTextColor="text-indigo-600"
                                iconBorderColor="border-indigo-100/60"
                                onClose={() => setViewingScopeHistory(null)}
                            />

                            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                                {/* Banner de Contexto da Editora e Partilha */}
                                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                    <div className="min-w-0">
                                        <div className="font-extrabold text-slate-800 text-sm truncate">
                                            {viewingScopeHistory.publisher_name}
                                        </div>
                                        <div className="text-slate-500 text-[11px] mt-0.5 truncate">
                                            {viewingScopeHistory.publisher_email}
                                            {viewingScopeHistory.publisher_document && ` • ${viewingScopeHistory.publisher_document}`}
                                        </div>
                                        <div className="text-slate-400 text-[10px] mt-1">
                                            Desvinculado em: <span className="font-bold text-rose-600">{viewingScopeHistory.unlinked_at}</span>
                                            {viewingScopeHistory.unlinked_by_role === 'compositor' ? ' (por você)' : ' (pela editora)'}
                                        </div>
                                    </div>

                                    <div className="bg-white border border-slate-200 px-3.5 py-2 rounded-xl shrink-0 text-center sm:text-right shadow-2xs">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                                            Partilha Acordada
                                        </span>
                                        <div className="text-xs font-black mt-0.5">
                                            <span className="text-indigo-600">{viewingScopeHistory.default_share}% Ed.</span>
                                            <span className="text-slate-300 mx-1">/</span>
                                            <span className="text-emerald-600">{viewingScopeHistory.composer_share}% Você</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Lista de todas as músicas e seus respectivos percentuais */}
                                <div>
                                    <div className="flex items-center justify-between mb-2.5">
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                                            <Music className="w-3.5 h-3.5 text-indigo-500" />
                                            Obras Vinculadas no Período ({viewingScopeHistory.tracks?.length || 0})
                                        </h4>
                                        <span className="text-[11px] text-slate-400 font-semibold">
                                            {viewingScopeHistory.is_full_catalog ? 'Catálogo Completo' : 'Obras Específicas'}
                                        </span>
                                    </div>

                                    {(!viewingScopeHistory.tracks || viewingScopeHistory.tracks.length === 0) ? (
                                        <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 text-slate-400 text-xs font-medium">
                                            Nenhum registro específico de obra encontrado para este histórico.
                                        </div>
                                    ) : (
                                        <div className="border border-slate-100 rounded-2xl overflow-hidden divide-y divide-slate-100 shadow-2xs bg-white">
                                            {viewingScopeHistory.tracks.map((track, idx) => (
                                                <div 
                                                    key={track.id ? `modal-track-${track.id}` : `modal-track-idx-${idx}`}
                                                    className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs shrink-0 border border-indigo-100/60 shadow-2xs">
                                                            {idx + 1}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <h5 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                                                                {track.title}
                                                            </h5>
                                                            <span className="text-[11px] text-slate-400 font-medium block truncate">
                                                                {track.genre || 'Geral'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs shadow-2xs">
                                                            <span className="font-extrabold text-indigo-600">
                                                                {track.publisher_share ?? viewingScopeHistory.default_share}%
                                                            </span>
                                                            <span className="text-[9px] font-bold text-slate-400 uppercase">Editora</span>
                                                            <span className="text-slate-300">/</span>
                                                            <span className="font-extrabold text-emerald-600">
                                                                {track.composer_share ?? viewingScopeHistory.composer_share}%
                                                            </span>
                                                            <span className="text-[9px] font-bold text-slate-400 uppercase">Você</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                                <span className="text-xs text-slate-500 font-medium">
                                    Total: <strong className="text-slate-800">{viewingScopeHistory.tracks?.length || 0}</strong> obra(s)
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setViewingScopeHistory(null)}
                                    className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                                >
                                    Fechar
                                </button>
                            </div>
                        </div>
                    </div>
                )}


            </div>
        </AuthenticatedLayout>
    );
}


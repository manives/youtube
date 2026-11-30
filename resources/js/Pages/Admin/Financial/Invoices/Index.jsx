import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import { 
    Search, 
    FileText, 
    Coins, 
    Clock, 
    CheckCircle, 
    XCircle, 
    RotateCcw, 
    Plus, 
    Calendar, 
    CalendarDays,
    Music, 
    Users, 
    AlertCircle, 
    Check, 
    Eye, 
    Sparkles, 
    Trash2, 
    X,
    Play,
    Pause,
    Percent,
    SlidersHorizontal,
    Volume2,
    Calculator,
    CreditCard,
    Info,
    ShieldCheck,
    TrendingUp
} from 'lucide-react';
import Swal from 'sweetalert2';
import axios from 'axios';

const formatBRL = (val) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);
};

const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
        if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            const [year, month, day] = dateStr.split('-');
            return `${day}/${month}/${year}`;
        }
        const d = new Date(dateStr);
        return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
        return dateStr;
    }
};

const formatDateTime = (dateStr) => {
    if (!dateStr) return '-';
    try {
        const d = new Date(dateStr);
        return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
        return dateStr;
    }
};

const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Gera o padrão de descrição do serviço solicitado
const generateServiceDescription = (track) => {
    if (!track) return 'Produção de guia musical';
    const parts = ['Produção de guia musical'];
    if (track.project_name && track.project_name.trim()) {
        parts.push(track.project_name.trim());
    }
    if (track.genre && track.genre.trim()) {
        parts.push(track.genre.trim());
    }
    if (track.title && track.title.trim()) {
        parts.push(track.title.trim());
    }
    return parts.join(', ');
};

export default function InvoicesIndex({ auth, invoices, stats, musicTracks, composers, filters, flash }) {
    const minFutureDate = getTomorrowDate();

    // Filtros
    const [statusFilter, setStatusFilter] = useState(filters?.status || 'all');
    const [musicTrackFilter, setMusicTrackFilter] = useState(filters?.music_track_id || 'all');
    const [userFilter, setUserFilter] = useState(filters?.user_id || 'all');
    const [serviceTypeFilter, setServiceTypeFilter] = useState(filters?.service_type || 'all');
    const [triggerEventFilter, setTriggerEventFilter] = useState(filters?.trigger_event || 'all');
    const [startDate, setStartDate] = useState(filters?.start_date || '');
    const [endDate, setEndDate] = useState(filters?.end_date || '');

    // Modais
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    // Audio player para prévias
    const [playingTrackId, setPlayingTrackId] = useState(null);
    const [isPlayingAudio, setIsPlayingAudio] = useState(false);
    const audioPlayerRef = useRef(null);

    // Estado do formulário de criação
    const [formData, setFormData] = useState({
        description: '',
        service_type: 'producao_musical',
        total_amount: '',
        daily_interest_rate: '0.0333',
        late_fee_rate: '2.00',
        billing_moment: 'future_date',
        due_date: '',
        trigger_event: 'LICENCIAMENTO_DA_OBRA',
        music_track_id: '',
        target_user_ids: [],
        issue_date: new Date().toISOString().split('T')[0],
        notes: '',
    });

    // Formatação do valor em moeda Real (BRL)
    const [displayTotalAmount, setDisplayTotalAmount] = useState('');

    // Busca e seleção de obra musical
    const [trackSearchQuery, setTrackSearchQuery] = useState('');
    const [isTrackDropdownOpen, setIsTrackDropdownOpen] = useState(false);
    const trackDropdownRef = useRef(null);

    // Compositores selecionados para a cobrança
    const [selectedComposers, setSelectedComposers] = useState([]);
    const [composerSearch, setComposerSearch] = useState('');
    const [composerSearchResults, setComposerSearchResults] = useState([]);
    const [isSearchingComposers, setIsSearchingComposers] = useState(false);
    const [showComposerDropdown, setShowComposerDropdown] = useState(false);
    const composerDropdownRef = useRef(null);

    const [splitPreview, setSplitPreview] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Obra selecionada atualmente no formulário
    const selectedTrack = musicTracks?.find(t => String(t.id) === String(formData.music_track_id));

    // Controle do reprodutor de áudio
    const handleToggleAudio = (e, track) => {
        e.stopPropagation();
        if (!track?.audio_url) {
            Swal.fire({
                title: 'Áudio Indisponível',
                text: 'Esta obra não possui arquivo de áudio para prévia.',
                icon: 'info',
                confirmButtonColor: '#6366f1',
                customClass: { popup: 'rounded-[30px]' }
            });
            return;
        }

        if (playingTrackId === track.id && isPlayingAudio) {
            if (audioPlayerRef.current) {
                audioPlayerRef.current.pause();
            }
            setIsPlayingAudio(false);
        } else {
            if (audioPlayerRef.current) {
                audioPlayerRef.current.pause();
            }
            const audio = new Audio(track.audio_url);
            audioPlayerRef.current = audio;
            audio.play().then(() => {
                setPlayingTrackId(track.id);
                setIsPlayingAudio(true);
            }).catch(() => {
                setIsPlayingAudio(false);
                setPlayingTrackId(null);
            });

            audio.onended = () => {
                setIsPlayingAudio(false);
                setPlayingTrackId(null);
            };
            audio.onpause = () => {
                setIsPlayingAudio(false);
            };
        }
    };

    // Parar áudio ao fechar modal ou desmontar
    useEffect(() => {
        if (!isCreateModalOpen && !isDetailModalOpen && audioPlayerRef.current) {
            audioPlayerRef.current.pause();
            setIsPlayingAudio(false);
            setPlayingTrackId(null);
        }
    }, [isCreateModalOpen, isDetailModalOpen]);

    // Alertas flash
    useEffect(() => {
        if (flash?.success) {
            Swal.fire({
                title: 'Sucesso!',
                text: flash.success,
                icon: 'success',
                confirmButtonColor: '#10b981',
                customClass: { popup: 'rounded-[30px]' }
            });
        }
        if (flash?.error) {
            Swal.fire({
                title: 'Erro!',
                text: flash.error,
                icon: 'error',
                confirmButtonColor: '#ef4444',
                customClass: { popup: 'rounded-[30px]' }
            });
        }
    }, [flash]);

    // Fechar dropdowns ao clicar fora
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (composerDropdownRef.current && !composerDropdownRef.current.contains(e.target)) {
                setShowComposerDropdown(false);
            }
            if (trackDropdownRef.current && !trackDropdownRef.current.contains(e.target)) {
                setIsTrackDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Busca de compositores no autocomplete
    useEffect(() => {
        const query = (composerSearch || '').trim();
        if (query.length < 2) {
            setComposerSearchResults([]);
            setIsSearchingComposers(false);
            return;
        }

        setIsSearchingComposers(true);

        const timer = setTimeout(async () => {
            try {
                const res = await axios.get('/api/users/search', { params: { q: query } });
                if (Array.isArray(res.data)) {
                    setComposerSearchResults(res.data);
                    setShowComposerDropdown(true);
                }
            } catch {
                if (composers && Array.isArray(composers)) {
                    const q = query.toLowerCase();
                    const filtered = composers.filter(c => 
                        c.name?.toLowerCase().includes(q) || 
                        (c.email && c.email.toLowerCase().includes(q))
                    );
                    setComposerSearchResults(filtered);
                    setShowComposerDropdown(true);
                }
            } finally {
                setIsSearchingComposers(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [composerSearch, composers]);

    // Filtragem de músicas no selector
    const filteredMusicTracks = (musicTracks || []).filter(t => {
        if (!trackSearchQuery.trim()) return true;
        const q = trackSearchQuery.toLowerCase();
        const titleMatch = t.title?.toLowerCase().includes(q);
        const genreMatch = t.genre?.toLowerCase().includes(q);
        const projectMatch = t.project_name?.toLowerCase().includes(q);
        const composersMatch = t.composers?.some(c => c.name?.toLowerCase().includes(q));
        return titleMatch || genreMatch || projectMatch || composersMatch;
    });

    // Seleção de obra musical
    const handleSelectTrack = (track) => {
        if (!track) {
            setFormData(prev => ({
                ...prev,
                music_track_id: '',
            }));
            setSelectedComposers([]);
            setIsTrackDropdownOpen(false);
            return;
        }

        const eligibleTrackComposers = (track.composers || []).filter(c => Number(c.id) !== Number(auth.user.id));
        const autoDescription = generateServiceDescription(track);

        setSelectedComposers(eligibleTrackComposers);
        setFormData(prev => ({
            ...prev,
            music_track_id: track.id,
            description: autoDescription,
            target_user_ids: eligibleTrackComposers.map(c => c.id),
        }));
        setIsTrackDropdownOpen(false);
        setTrackSearchQuery('');
    };

    const handleClearSelectedTrack = () => {
        setFormData(prev => ({
            ...prev,
            music_track_id: '',
        }));
        setSelectedComposers([]);
        setTrackSearchQuery('');
        if (audioPlayerRef.current) {
            audioPlayerRef.current.pause();
            setIsPlayingAudio(false);
            setPlayingTrackId(null);
        }
    };

    // Aplicação de filtros
    const handleApplyFilters = () => {
        router.get('/admin/financeiro/faturas', {
            status: statusFilter !== 'all' ? statusFilter : undefined,
            music_track_id: musicTrackFilter !== 'all' ? musicTrackFilter : undefined,
            user_id: userFilter !== 'all' ? userFilter : undefined,
            service_type: serviceTypeFilter !== 'all' ? serviceTypeFilter : undefined,
            trigger_event: triggerEventFilter !== 'all' ? triggerEventFilter : undefined,
            start_date: startDate || undefined,
            end_date: endDate || undefined,
        }, { preserveState: true });
    };

    const handleClearFilters = () => {
        setStatusFilter('all');
        setMusicTrackFilter('all');
        setUserFilter('all');
        setServiceTypeFilter('all');
        setTriggerEventFilter('all');
        setStartDate('');
        setEndDate('');
        router.get('/admin/financeiro/faturas', {}, { preserveState: true });
    };

    // Função centralizada para prévia do rateio sem disparar o loader global de tela cheia
    const fetchSplitPreview = async (amountToUse = null, trackIdToUse = null, userIdsToUse = null) => {
        const amountStr = amountToUse !== null ? amountToUse : formData.total_amount;
        const trackId = trackIdToUse !== null ? trackIdToUse : formData.music_track_id;
        const userIds = userIdsToUse !== null ? userIdsToUse : formData.target_user_ids;

        const amount = parseFloat(amountStr);
        if (!amount || amount <= 0 || (!trackId && (!userIds || userIds.length === 0))) {
            setSplitPreview(null);
            setPreviewError(null);
            return;
        }

        setPreviewLoading(true);
        setPreviewError(null);
        try {
            const response = await axios.post('/admin/financeiro/faturas/preview-split', {
                total_amount: amountStr,
                music_track_id: trackId || null,
                target_user_ids: userIds && userIds.length > 0 ? userIds : null,
            }, {
                headers: { 'X-No-Loader': 'true' },
                showLoader: false,
            });
            if (response.data.success) {
                setSplitPreview(response.data);
            }
        } catch (err) {
            setSplitPreview(null);
            setPreviewError(err.response?.data?.message || 'Erro ao calcular prévia de rateio');
        } finally {
            setPreviewLoading(false);
        }
    };

    // Atualiza a prévia de rateio de forma reativa com debounce ao digitar o valor ou alterar participantes
    useEffect(() => {
        if (!isCreateModalOpen) return;
        if (formData.total_amount && parseFloat(formData.total_amount) > 0) {
            const timer = setTimeout(() => {
                fetchSplitPreview(formData.total_amount, formData.music_track_id, formData.target_user_ids);
            }, 350);
            return () => clearTimeout(timer);
        } else {
            setSplitPreview(null);
            setPreviewError(null);
        }
    }, [formData.total_amount, formData.music_track_id, formData.target_user_ids, isCreateModalOpen]);

    // Adição manual de compositor
    const handleAddComposer = (user) => {
        if (selectedComposers.some(c => Number(c.id) === Number(user.id))) {
            Swal.fire({
                title: 'Atenção',
                text: 'Este compositor já está adicionado na cobrança.',
                icon: 'info',
                confirmButtonColor: '#6366f1',
                customClass: { popup: 'rounded-[30px]' }
            });
            return;
        }

        if (Number(user.id) === Number(auth.user.id)) {
            Swal.fire({
                title: 'Aviso',
                text: 'Você é o usuário emissor desta fatura e já está automaticamente isento da cobrança.',
                icon: 'warning',
                confirmButtonColor: '#6366f1',
                customClass: { popup: 'rounded-[30px]' }
            });
            return;
        }

        const updated = [...selectedComposers, {
            id: user.id,
            name: user.nome_artistico || user.name,
            email: user.email,
            photo: user.photo_url || user.photo || user.profile_photo || null,
        }];

        setSelectedComposers(updated);
        setFormData(prev => ({
            ...prev,
            target_user_ids: updated.map(c => c.id),
        }));
        setComposerSearch('');
        setShowComposerDropdown(false);
    };

    // Remoção de compositor da cobrança
    const handleRemoveComposer = (composerId) => {
        const updated = selectedComposers.filter(c => Number(c.id) !== Number(composerId));
        setSelectedComposers(updated);
        setFormData(prev => ({
            ...prev,
            target_user_ids: updated.map(c => c.id),
        }));
    };

    // Formatação de moeda Real (BRL) para o campo de Valor Total (apenas estado local durante a digitação)
    const handleTotalAmountChange = (e) => {
        const rawVal = e.target.value;
        const digits = rawVal.replace(/\D/g, '');

        if (!digits || Number(digits) === 0) {
            setDisplayTotalAmount('');
            setFormData(prev => ({ ...prev, total_amount: '' }));
            setSplitPreview(null);
            setPreviewError(null);
            return;
        }

        const cents = parseInt(digits, 10);
        const floatVal = (cents / 100).toFixed(2);
        const displayVal = (cents / 100).toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

        setDisplayTotalAmount(displayVal);
        setFormData(prev => ({ ...prev, total_amount: floatVal }));
    };

    // Dispara a prévia e salvamento do cálculo somente após o campo perder o foco (onBlur)
    const handleTotalAmountBlur = () => {
        fetchSplitPreview(formData.total_amount);
    };

    const handleTotalAmountPaste = (e) => {
        const text = e.clipboardData.getData('text').trim();
        let num = 0;

        if (text.includes(',') || text.includes('.')) {
            let normalized = text.replace(/[^\d.,]/g, '');
            if (normalized.includes(',') && normalized.includes('.')) {
                normalized = normalized.replace(/\./g, '').replace(',', '.');
            } else if (normalized.includes(',')) {
                normalized = normalized.replace(',', '.');
            }
            num = parseFloat(normalized);
        } else {
            const clean = text.replace(/\D/g, '');
            if (clean) {
                num = parseFloat(clean);
            }
        }

        if (!isNaN(num) && num > 0) {
            e.preventDefault();
            const floatVal = num.toFixed(2);
            const cents = Math.round(num * 100);
            const displayVal = (cents / 100).toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            });
            setDisplayTotalAmount(displayVal);
            setFormData(prev => ({ ...prev, total_amount: floatVal }));
            fetchSplitPreview(floatVal);
        }
    };

    const resetCreateForm = () => {
        setFormData({
            description: '',
            service_type: 'producao_musical',
            total_amount: '',
            daily_interest_rate: '0.0333',
            late_fee_rate: '2.00',
            billing_moment: 'future_date',
            due_date: '',
            trigger_event: 'LICENCIAMENTO_DA_OBRA',
            music_track_id: '',
            target_user_ids: [],
            issue_date: new Date().toISOString().split('T')[0],
            notes: '',
        });
        setDisplayTotalAmount('');
        setSelectedComposers([]);
        setComposerSearch('');
        setComposerSearchResults([]);
        setShowComposerDropdown(false);
        setTrackSearchQuery('');
        setIsTrackDropdownOpen(false);
        setSplitPreview(null);
        setPreviewError(null);
        if (audioPlayerRef.current) {
            audioPlayerRef.current.pause();
            setIsPlayingAudio(false);
            setPlayingTrackId(null);
        }
    };

    // Criação de Fatura
    const handleSubmitCreate = (e) => {
        e.preventDefault();

        const totalVal = parseFloat(formData.total_amount);
        if (!totalVal || totalVal <= 0) {
            Swal.fire({
                title: 'Valor Inválido',
                text: 'Por favor, informe um valor total válido para a fatura (maior que R$ 0,00).',
                icon: 'warning',
                confirmButtonColor: '#6366f1',
                customClass: { popup: 'rounded-[30px]' }
            });
            return;
        }

        if (formData.billing_moment === 'future_date' && !formData.due_date) {
            Swal.fire({
                title: 'Atenção',
                text: 'Por favor, informe a data futura de vencimento da cobrança.',
                icon: 'warning',
                confirmButtonColor: '#6366f1',
                customClass: { popup: 'rounded-[30px]' }
            });
            return;
        }

        if (formData.target_user_ids.length === 0 && !formData.music_track_id) {
            Swal.fire({
                title: 'Atenção',
                text: 'Selecione ao menos um compositor ou vincule uma obra com parceiros cadastrados.',
                icon: 'warning',
                confirmButtonColor: '#6366f1',
                customClass: { popup: 'rounded-[30px]' }
            });
            return;
        }

        setIsSubmitting(true);

        router.post('/admin/financeiro/faturas', formData, {
            onSuccess: () => {
                setIsCreateModalOpen(false);
                setIsSubmitting(false);
                resetCreateForm();
            },
            onError: (err) => {
                setIsSubmitting(false);
                Swal.fire({
                    title: 'Atenção',
                    text: Object.values(err)[0] || 'Verifique os dados informados.',
                    icon: 'warning',
                    confirmButtonColor: '#6366f1',
                    customClass: { popup: 'rounded-[30px]' }
                });
            }
        });
    };

    // Detalhes da Fatura
    const handleViewDetails = async (invoiceId) => {
        setLoadingDetails(true);
        setIsDetailModalOpen(true);
        try {
            const res = await axios.get(`/admin/financeiro/faturas/${invoiceId}`);
            if (res.data.success) {
                setSelectedInvoice(res.data.invoice);
            }
        } catch {
            Swal.fire('Erro', 'Não foi possível carregar os detalhes da fatura.', 'error');
            setIsDetailModalOpen(false);
        } finally {
            setLoadingDetails(false);
        }
    };

    // Cancelar Fatura
    const handleCancelInvoice = (invoice) => {
        const isEffective = invoice.status === 'effective';
        const titleText = isEffective ? 'Estornar Fatura Efetivada?' : 'Cancelar Fatura?';
        const warningDesc = isEffective 
            ? 'Esta fatura já gerou lançamentos no livro-caixa. Ao estorná-la, lançamentos de crédito correspondentes serão registrados nas carteiras dos compositores, preservando todo o histórico contábil.' 
            : 'Esta fatura não gerou lançamentos financeiros. Ela será marcada como cancelada sem impacto no livro-caixa.';

        Swal.fire({
            title: titleText,
            html: `
                <div class="text-left text-sm text-slate-600 space-y-3">
                    <p class="font-bold text-slate-800">Fatura: #${invoice.invoice_number}</p>
                    <p class="text-xs bg-amber-50 text-amber-800 border border-amber-200 p-3 rounded-xl">${warningDesc}</p>
                    <div class="mt-3">
                        <label class="block text-xs font-black text-slate-700 uppercase mb-1">Motivo do cancelamento/estorno *</label>
                        <textarea id="swal_cancel_reason" rows="3" class="w-full border border-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-red-400 focus:outline-none" placeholder="Informe a justificativa detalhada..."></textarea>
                    </div>
                </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: isEffective ? 'Sim, Estornar' : 'Sim, Cancelar',
            cancelButtonText: 'Voltar',
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#94a3b8',
            preConfirm: () => {
                const reason = document.getElementById('swal_cancel_reason')?.value?.trim();
                if (!reason) {
                    Swal.showValidationMessage('O motivo é obrigatório');
                    return false;
                }
                return reason;
            }
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(`/admin/financeiro/faturas/${invoice.id}/cancel`, {
                    reason: result.value
                }, {
                    preserveScroll: true
                });
            }
        });
    };

    // Efetivação manual
    const handleEffectuateInvoice = (invoice) => {
        Swal.fire({
            title: 'Efetivar Cobrança Manualmente?',
            html: `
                <div class="text-left text-sm text-slate-600 space-y-3">
                    <p>Você está prestes a efetivar a fatura <strong>#${invoice.invoice_number}</strong> no valor total de <strong class="text-emerald-600">${formatBRL(invoice.total_amount)}</strong>.</p>
                    <div class="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-xs text-indigo-800">
                        Os débitos serão imediatamente lançados nas carteiras dos compositores participantes no livro-caixa.
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sim, Efetivar Agora',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#10b981',
            cancelButtonColor: '#94a3b8'
        }).then((res) => {
            if (res.isConfirmed) {
                router.post(`/admin/financeiro/faturas/${invoice.id}/effectuate`, {}, {
                    preserveScroll: true
                });
            }
        });
    };

    const getStatusBadge = (status, billingMoment = null, dueDate = null) => {
        if (status === 'awaiting_event') {
            if (billingMoment === 'future_date') {
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                        <Calendar className="w-3.5 h-3.5" /> Data Futura {dueDate ? `(${formatDate(dueDate)})` : ''}
                    </span>
                );
            }
            return (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                    <Clock className="w-3.5 h-3.5" /> Aguardando Licenciamento
                </span>
            );
        }
        switch (status) {
            case 'pending':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                        <Clock className="w-3.5 h-3.5" /> Pendente
                    </span>
                );
            case 'effective':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <FileText className="w-3.5 h-3.5" /> Débito Lançado
                    </span>
                );
            case 'paid':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle className="w-3.5 h-3.5" /> Quitada
                    </span>
                );
            case 'canceled':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircle className="w-3.5 h-3.5" /> Cancelada
                    </span>
                );
            case 'refunded':
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                        <RotateCcw className="w-3.5 h-3.5" /> Estornada
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-slate-100 text-slate-700">
                        {status}
                    </span>
                );
        }
    };

    return (
        <AuthenticatedLayout header="Faturas & Cobranças">
            <Head title="Faturas & Cobranças Futuras (Admin)" />

            <div className="space-y-6 max-w-7xl mx-auto py-4">
                {/* Header & Ação Nova Fatura */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-xl font-black text-slate-800">Faturas e Cobranças Futuras</h1>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
                                Livro-Caixa Integrado
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                            Gerencie obrigações financeiras imediatas, com data futura agendada ou condicionadas a eventos (ex: licenciamento da obra).
                        </p>
                    </div>

                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-indigo-600/20 transition-all active:scale-95 cursor-pointer"
                    >
                        <Plus className="w-4 h-4" /> Nova Fatura
                    </button>
                </div>

                {/* Filtros de Pesquisa */}
                <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                            <Search className="w-3.5 h-3.5" /> Filtrar Faturas
                        </h2>
                        <button
                            onClick={handleClearFilters}
                            className="text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                        >
                            Limpar Filtros
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Status</label>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-indigo-600"
                            >
                                <option value="all">Todos os Status</option>
                                <option value="awaiting_event">Futuras / Aguardando Vencimento</option>
                                <option value="effective">Débitos Lançados</option>
                                <option value="paid">Já Quitadas (Ajustes)</option>
                                <option value="pending">Pendentes</option>
                                <option value="canceled">Canceladas</option>
                                <option value="refunded">Estornadas</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Obra Musical</label>
                            <select
                                value={musicTrackFilter}
                                onChange={(e) => setMusicTrackFilter(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-indigo-600 truncate"
                            >
                                <option value="all">Todas as Obras</option>
                                {musicTracks?.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.title} ({t.composers_count} comp.)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Compositor / Usuário</label>
                            <select
                                value={userFilter}
                                onChange={(e) => setUserFilter(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-indigo-600"
                            >
                                <option value="all">Todos os Compositores</option>
                                {composers?.map((u) => (
                                    <option key={u.id} value={u.id}>
                                        {u.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Tipo de Serviço</label>
                            <select
                                value={serviceTypeFilter}
                                onChange={(e) => setServiceTypeFilter(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-indigo-600"
                            >
                                <option value="all">Todos os Tipos</option>
                                <option value="producao_musical">Produção Musical</option>
                                <option value="mixagem_masterizacao">Mixagem & Masterização</option>
                                <option value="registro_juridico">Registro Jurídico</option>
                                <option value="marketing_lancamento">Marketing & Lançamento</option>
                                <option value="outro">Outro</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">De:</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-4 py-2 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-indigo-600"
                            />
                        </div>

                        <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Até:</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-4 py-2 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-indigo-600"
                            />
                        </div>

                        <div className="sm:col-span-2 flex items-end gap-3">
                            <button
                                onClick={handleApplyFilters}
                                className="w-full h-[42px] rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                            >
                                <Search className="w-3.5 h-3.5" /> Aplicar Filtros
                            </button>
                        </div>
                    </div>
                </div>

                {/* Cards de Métricas (Indicadores) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="bg-white rounded-[28px] p-5 border border-slate-100 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total de Faturas</span>
                            <div className="w-8 h-8 rounded-full bg-slate-50 text-slate-600 flex items-center justify-center">
                                <FileText className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-slate-800">{stats.total_faturas}</div>
                        <div className="text-xs font-bold text-slate-500 mt-1">
                            Volume: <span className="text-slate-700 font-extrabold">{formatBRL(stats.total_valor)}</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-[28px] p-5 border border-amber-100 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Cobranças Futuras</span>
                            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                                <Clock className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-amber-800">{stats.aguardando_evento_count}</div>
                        <div className="text-xs font-bold text-amber-600 mt-1">
                            Futuras: <span className="font-extrabold">{formatBRL(stats.aguardando_evento_valor)}</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-[28px] p-5 border border-indigo-100 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Débitos Lançados</span>
                            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                <Coins className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-indigo-800">{stats.efetivadas_count}</div>
                        <div className="text-xs font-bold text-indigo-600 mt-1">
                            Lançado: <span className="font-extrabold">{formatBRL(stats.efetivadas_valor)}</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-[28px] p-5 border border-emerald-100 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Já Quitadas (Ajustes)</span>
                            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                <CheckCircle className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-emerald-800">{stats.quitadas_count || 0}</div>
                        <div className="text-xs font-bold text-emerald-600 mt-1">
                            Quitado: <span className="font-extrabold">{formatBRL(stats.quitadas_valor || 0)}</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-[28px] p-5 border border-slate-100 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Canceladas / Estornadas</span>
                            <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
                                <RotateCcw className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="text-2xl font-black text-slate-700">{stats.canceladas_count}</div>
                        <div className="text-xs font-bold text-slate-400 mt-1">
                            Auditável
                        </div>
                    </div>
                </div>

                {/* Tabela de Faturas */}
                <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                    <th className="py-4 px-6">Fatura / Serviço</th>
                                    <th className="py-4 px-6">Obra Vinculada</th>
                                    <th className="py-4 px-6">Condição de Cobrança</th>
                                    <th className="py-4 px-6">Valor Total</th>
                                    <th className="py-4 px-6">Cobranças & Rateio</th>
                                    <th className="py-4 px-6">Status</th>
                                    <th className="py-4 px-6">Emissão / Efetivação</th>
                                    <th className="py-4 px-6 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {invoices?.data?.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-slate-400 font-bold">
                                            Nenhuma fatura encontrada com os filtros selecionados.
                                        </td>
                                    </tr>
                                ) : (
                                    invoices?.data?.map((inv) => (
                                        <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="py-4 px-6">
                                                <div className="font-black text-slate-800">#{inv.invoice_number}</div>
                                                <div className="text-[11px] font-bold text-slate-600 line-clamp-1">{inv.description}</div>
                                                <span className="inline-block text-[9px] font-extrabold uppercase px-2 py-0.5 mt-1 rounded bg-slate-100 text-slate-600">
                                                    {inv.service_type === 'producao_musical' ? 'Produção Musical' : inv.service_type}
                                                </span>
                                            </td>

                                            <td className="py-4 px-6">
                                                {inv.music_track ? (
                                                    <div className="flex items-center gap-2.5">
                                                        {inv.music_track.cover_image_url ? (
                                                            <img 
                                                                src={inv.music_track.cover_image_url} 
                                                                alt="" 
                                                                className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-100 shadow-xs" 
                                                            />
                                                        ) : (
                                                            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                                                <Music className="w-4 h-4" />
                                                            </div>
                                                        )}
                                                        <div className="min-w-0">
                                                            <div className="font-extrabold text-slate-800 truncate max-w-[170px]">{inv.music_track.title}</div>
                                                            <div className="text-[10px] text-slate-400">ID Obra: #{inv.music_track.id}</div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400 italic">Sem obra vinculada</span>
                                                )}
                                            </td>

                                            <td className="py-4 px-6">
                                                {inv.billing_moment === 'already_paid' ? (
                                                    <div>
                                                        <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                                                            <CheckCircle className="w-3.5 h-3.5" /> Já Quitada
                                                        </span>
                                                        <span className="text-[10px] text-slate-400">
                                                            Ajuste Contábil
                                                        </span>
                                                    </div>
                                                ) : inv.billing_moment === 'event_conditioned' ? (
                                                    <div>
                                                        <span className="text-xs font-bold text-amber-700 flex items-center gap-1">
                                                            <Clock className="w-3.5 h-3.5" /> Condicionada
                                                        </span>
                                                        <span className="text-[10px] font-mono text-slate-400">
                                                            {inv.trigger_event || 'LICENCIAMENTO_DA_OBRA'}
                                                        </span>
                                                    </div>
                                                ) : inv.billing_moment === 'future_date' ? (
                                                    <div>
                                                        <span className="text-xs font-bold text-purple-700 flex items-center gap-1">
                                                            <CalendarDays className="w-3.5 h-3.5" /> Data Futura
                                                        </span>
                                                        <span className="text-[10px] font-bold text-purple-900 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200 inline-block mt-0.5">
                                                            {formatDate(inv.due_date)}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs font-bold text-indigo-700 flex items-center gap-1">
                                                        <FileText className="w-3.5 h-3.5" /> Imediata
                                                    </span>
                                                )}
                                            </td>

                                            <td className="py-4 px-6">
                                                <div className="font-black text-slate-900 text-sm">
                                                    {formatBRL(inv.total_amount)}
                                                </div>
                                            </td>

                                            <td className="py-4 px-6">
                                                <div className="flex flex-col gap-1">
                                                    <div className="text-[11px] font-bold text-slate-700">
                                                        {inv.charges?.length || 0} compositor(es)
                                                    </div>
                                                    <div className="flex flex-wrap gap-1 max-w-[200px]">
                                                        {inv.charges?.slice(0, 3).map((c) => (
                                                            <span key={c.id} className="text-[10px] bg-slate-100 rounded px-1.5 py-0.5 text-slate-600 truncate max-w-[90px]" title={`${c.user?.nome_artistico || c.user?.name}: ${formatBRL(c.amount)}`}>
                                                                {c.user?.nome_artistico || c.user?.name?.split(' ')[0]}: {formatBRL(c.amount)}
                                                            </span>
                                                        ))}
                                                        {inv.charges?.length > 3 && (
                                                            <span className="text-[10px] text-slate-400">
                                                                +{inv.charges.length - 3}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-4 px-6">
                                                {getStatusBadge(inv.status, inv.billing_moment, inv.due_date)}
                                            </td>

                                            <td className="py-4 px-6">
                                                <div className="text-[11px] text-slate-600 font-bold">
                                                    Emissão: {formatDate(inv.issue_date)}
                                                </div>
                                                {inv.effective_date && (
                                                    <div className="text-[10px] text-emerald-600 font-bold mt-0.5">
                                                        Efetivada: {formatDateTime(inv.effective_date)}
                                                    </div>
                                                )}
                                            </td>

                                            <td className="py-4 px-6 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        onClick={() => handleViewDetails(inv.id)}
                                                        className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                                        title="Ver Detalhes e Rateio"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>

                                                    {['awaiting_event', 'pending'].includes(inv.status) && (
                                                        <button
                                                            onClick={() => handleEffectuateInvoice(inv)}
                                                            className="p-2 rounded-xl text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                                                            title="Efetivar Cobrança Manualmente"
                                                        >
                                                            <CheckCircle className="w-4 h-4" />
                                                        </button>
                                                    )}

                                                    {['awaiting_event', 'pending', 'effective'].includes(inv.status) && (
                                                        <button
                                                            onClick={() => handleCancelInvoice(inv)}
                                                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                                                            title={inv.status === 'effective' ? 'Estornar Fatura' : 'Cancelar Fatura'}
                                                        >
                                                            <RotateCcw className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Paginação */}
                    {invoices?.links?.length > 3 && (
                        <div className="p-4 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs text-slate-500 font-medium">
                                Mostrando {invoices.from || 0} a {invoices.to || 0} de {invoices.total} registros
                            </span>
                            <div className="flex gap-1">
                                {invoices.links.map((link, idx) => (
                                    <button
                                        key={idx}
                                        disabled={!link.url || link.active}
                                        onClick={() => link.url && router.visit(link.url, { preserveState: true })}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                            link.active
                                                ? 'bg-indigo-600 text-white'
                                                : link.url
                                                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                                : 'text-slate-300 cursor-not-allowed'
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal: Nova Fatura (Renderizado no portal sobre a sidebar e header) */}
            {isCreateModalOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
                    <div className="bg-white rounded-[32px] max-w-3xl w-full shadow-2xl border border-slate-100 my-8 max-h-[90vh] flex flex-col overflow-hidden">
                        <ModalHeader
                            title="Emitir Nova Fatura"
                            subtitle="Vincule a obra, defina encargos e configure o momento de efetivação."
                            icon={FileText}
                            onClose={() => {
                                setIsCreateModalOpen(false);
                                resetCreateForm();
                            }}
                        />

                        <form onSubmit={handleSubmitCreate} className="p-6 sm:p-8 space-y-5 overflow-y-auto flex-1">
                            {/* 1. OBRA MUSICAL VINCULADA (PRIMEIRA POSIÇÃO - com busca, capa e play/pause) */}
                            <div className="bg-slate-50/90 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                                        <Music className="w-4 h-4 text-indigo-600" />
                                        Obra Musical Vinculada (Opcional)
                                    </label>
                                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded-full">
                                        Auto-Preenchimento
                                    </span>
                                </div>

                                {selectedTrack ? (
                                    /* Card da Obra Selecionada com Capa e Play/Pause */
                                    <div className="flex items-center justify-between p-3.5 bg-white rounded-2xl border-2 border-indigo-200 shadow-sm transition-all">
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            {/* Capa com botão Play/Pause integrado */}
                                            <div className="relative group shrink-0">
                                                {selectedTrack.cover_image_url ? (
                                                    <img 
                                                        src={selectedTrack.cover_image_url} 
                                                        alt={selectedTrack.title} 
                                                        className="w-14 h-14 rounded-2xl object-cover border border-slate-100 shadow-xs" 
                                                    />
                                                ) : (
                                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-xs">
                                                        <Music className="w-6 h-6" />
                                                    </div>
                                                )}

                                                {/* Botão Play/Pause */}
                                                <button
                                                    type="button"
                                                    onClick={(e) => handleToggleAudio(e, selectedTrack)}
                                                    className={`absolute inset-0 m-auto w-8 h-8 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer ${
                                                        playingTrackId === selectedTrack.id && isPlayingAudio
                                                            ? 'bg-rose-600 text-white scale-105'
                                                            : 'bg-indigo-600/90 hover:bg-indigo-600 text-white'
                                                    }`}
                                                    title={playingTrackId === selectedTrack.id && isPlayingAudio ? 'Pausar áudio' : 'Ouvir prévia'}
                                                >
                                                    {playingTrackId === selectedTrack.id && isPlayingAudio ? (
                                                        <Pause className="w-4 h-4" />
                                                    ) : (
                                                        <Play className="w-4 h-4 ml-0.5" />
                                                    )}
                                                </button>
                                            </div>

                                            {/* Metadados da Música */}
                                            <div className="min-w-0">
                                                <div className="font-black text-sm text-slate-800 truncate">
                                                    {selectedTrack.title}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                                    {selectedTrack.project_name && (
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 border border-indigo-100">
                                                            Projeto: {selectedTrack.project_name}
                                                        </span>
                                                    )}
                                                    {selectedTrack.genre && (
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-amber-50 text-amber-800 border border-amber-100">
                                                            {selectedTrack.genre}
                                                        </span>
                                                    )}
                                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600">
                                                        {selectedTrack.composers_count} compositor(es)
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleClearSelectedTrack}
                                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors shrink-0 ml-3 cursor-pointer"
                                            title="Trocar ou remover obra"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ) : (
                                    /* Campo com Busca de Obra e Dropdown */
                                    <div className="relative" ref={trackDropdownRef}>
                                        <div className="relative">
                                            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                value={trackSearchQuery}
                                                onChange={(e) => {
                                                    setTrackSearchQuery(e.target.value);
                                                    setIsTrackDropdownOpen(true);
                                                }}
                                                onFocus={() => setIsTrackDropdownOpen(true)}
                                                placeholder="Pesquisar obra por título, gênero, projeto ou parceiro..."
                                                className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all placeholder:text-slate-400"
                                            />
                                        </div>

                                        {/* Dropdown com Capas, Play/Pause e Resultados */}
                                        {isTrackDropdownOpen && (
                                            <div className="absolute z-50 left-0 right-0 mt-2 p-2 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-64 overflow-y-auto animate-in fade-in duration-200">
                                                {filteredMusicTracks.length > 0 ? (
                                                    <div className="space-y-1">
                                                        {filteredMusicTracks.map((track) => (
                                                            <div
                                                                key={track.id}
                                                                onClick={() => handleSelectTrack(track)}
                                                                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-indigo-50/70 transition-colors cursor-pointer group"
                                                            >
                                                                <div className="flex items-center gap-3 min-w-0">
                                                                    {/* Capa com Play/Pause */}
                                                                    <div className="relative shrink-0">
                                                                        {track.cover_image_url ? (
                                                                            <img 
                                                                                src={track.cover_image_url} 
                                                                                alt="" 
                                                                                className="w-10 h-10 rounded-xl object-cover border border-slate-100 shadow-xs" 
                                                                            />
                                                                        ) : (
                                                                            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                                                                                <Music className="w-4 h-4" />
                                                                            </div>
                                                                        )}

                                                                        {track.audio_url && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={(e) => handleToggleAudio(e, track)}
                                                                                className={`absolute inset-0 m-auto w-6 h-6 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                                                                                    playingTrackId === track.id && isPlayingAudio
                                                                                        ? 'bg-rose-600 text-white'
                                                                                        : 'bg-slate-900/80 hover:bg-indigo-600 text-white'
                                                                                }`}
                                                                                title={playingTrackId === track.id && isPlayingAudio ? 'Pausar' : 'Ouvir prévia'}
                                                                            >
                                                                                {playingTrackId === track.id && isPlayingAudio ? (
                                                                                    <Pause className="w-3 h-3" />
                                                                                ) : (
                                                                                    <Play className="w-3 h-3 ml-0.5" />
                                                                                )}
                                                                            </button>
                                                                        )}
                                                                    </div>

                                                                    <div className="min-w-0">
                                                                        <div className="font-extrabold text-xs text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                                                                            {track.title}
                                                                        </div>
                                                                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5 truncate">
                                                                            {track.project_name && (
                                                                                <span className="font-bold text-indigo-600">
                                                                                    {track.project_name} •
                                                                                </span>
                                                                            )}
                                                                            {track.genre && <span>{track.genre} •</span>}
                                                                            <span>{track.composers_count} comp.</span>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleSelectTrack(track)}
                                                                    className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider text-indigo-600 bg-indigo-50 group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0 ml-2"
                                                                >
                                                                    Selecionar
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="p-4 text-center text-xs text-slate-400 font-bold">
                                                        Nenhuma obra encontrada com esse termo.
                                                    </div>
                                                )}

                                                <div className="pt-2 mt-1 border-t border-slate-100 flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSelectTrack(null)}
                                                        className="text-[10px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer"
                                                    >
                                                        Continuar sem vincular obra (lançamento avulso)
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                                <p className="text-[11px] text-slate-500 leading-tight">
                                    Ao selecionar uma música, os parceiros cadastrados serão incluídos no rateio e a Descrição do Serviço será preenchida automaticamente no padrão oficial.
                                </p>
                            </div>

                            {/* 2. DESCRIÇÃO DO SERVIÇO (Preenchida automaticamente pela Obra) */}
                            <div>
                                <div className="flex items-center justify-between mb-1">
                                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                                        Descrição do Serviço *
                                    </label>
                                    {selectedTrack && (
                                        <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                                            <Check className="w-3 h-3" /> Gerada a partir da obra selecionada
                                        </span>
                                    )}
                                </div>
                                <input
                                    type="text"
                                    required
                                    placeholder="Ex: Produção de guia musical, Eu + Um, Arrocha, Lárima Das Estrelas"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
                                />
                            </div>

                            {/* 3. TIPO DE SERVIÇO & VALOR TOTAL */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">
                                        Tipo de Serviço *
                                    </label>
                                    <select
                                        value={formData.service_type}
                                        onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                                        className="w-full border border-slate-200 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:border-indigo-600"
                                    >
                                        <option value="producao_musical">Produção Musical</option>
                                        <option value="mixagem_masterizacao">Mixagem & Masterização</option>
                                        <option value="registro_juridico">Registro Jurídico</option>
                                        <option value="marketing_lancamento">Marketing & Lançamento</option>
                                        <option value="outro">Outro Serviço</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">
                                        Valor Total (R$) *
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <span className="text-sm font-black text-slate-400 select-none">R$</span>
                                        </div>
                                        <input
                                            type="text"
                                            inputMode="numeric"
                                            required
                                            placeholder="0,00"
                                            value={displayTotalAmount}
                                            onChange={handleTotalAmountChange}
                                            onBlur={handleTotalAmountBlur}
                                            onPaste={handleTotalAmountPaste}
                                            className="w-full border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-sm font-black text-slate-800 placeholder:text-slate-300 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all bg-white"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* 4. JUROS DIÁRIOS E MULTA POR ATRASO */}
                            <div className="bg-slate-50/90 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                                        <Percent className="w-4 h-4 text-indigo-600" />
                                        Juros Diários e Multa por Atraso
                                    </label>
                                    <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                                        Padrão Contábil
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                                            Juros Diários (% ao dia) *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                step="0.0001"
                                                min="0"
                                                required
                                                value={formData.daily_interest_rate}
                                                onChange={(e) => setFormData({ ...formData, daily_interest_rate: e.target.value })}
                                                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-black text-slate-800 focus:outline-none focus:border-indigo-600"
                                                placeholder="0.0333"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400">% / dia</span>
                                        </div>
                                        <p className="text-[10px] text-slate-500 mt-1">
                                            Default: <span className="font-bold text-indigo-600">0,0333% ao dia</span> (~1,00% ao mês pro rata).
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                                            Multa por Atraso (%) *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                required
                                                value={formData.late_fee_rate}
                                                onChange={(e) => setFormData({ ...formData, late_fee_rate: e.target.value })}
                                                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-xs font-black text-slate-800 focus:outline-none focus:border-indigo-600"
                                                placeholder="2.00"
                                            />
                                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400">%</span>
                                        </div>
                                        <p className="text-[10px] text-slate-500 mt-1">
                                            Default: <span className="font-bold text-indigo-600">2,00%</span> sobre o saldo devedor em atraso.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* 5. MÉTODO DE COBRANÇA */}
                            <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                                        Método de Cobrança *
                                    </label>
                                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded-full">
                                        Contábil
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                    {/* Opção 1: Condicionada a Evento */}
                                    <label className={`flex flex-col justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${formData.billing_moment === 'event_conditioned' ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-400/20 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                        <div className="flex items-start gap-2.5">
                                            <input
                                                type="radio"
                                                name="billing_moment"
                                                value="event_conditioned"
                                                checked={formData.billing_moment === 'event_conditioned'}
                                                onChange={(e) => setFormData({ ...formData, billing_moment: e.target.value })}
                                                className="mt-0.5 text-amber-600 focus:ring-amber-500 cursor-pointer"
                                            />
                                            <div>
                                                <div className="text-xs font-black text-slate-800">Condicionada a Evento</div>
                                                <div className="text-[11px] text-slate-500 leading-tight mt-1">
                                                    Cobrança futura disparada pelo licenciamento da obra.
                                                </div>
                                            </div>
                                        </div>
                                    </label>

                                    {/* Opção 2: Data Futura */}
                                    <label className={`flex flex-col justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${formData.billing_moment === 'future_date' ? 'bg-purple-50/80 border-purple-300 ring-2 ring-purple-400/20 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                        <div className="flex items-start gap-2.5">
                                            <input
                                                type="radio"
                                                name="billing_moment"
                                                value="future_date"
                                                checked={formData.billing_moment === 'future_date'}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        billing_moment: val,
                                                        due_date: prev.due_date && prev.due_date >= minFutureDate ? prev.due_date : minFutureDate
                                                    }));
                                                }}
                                                className="mt-0.5 text-purple-600 focus:ring-purple-500 cursor-pointer"
                                            />
                                            <div>
                                                <div className="text-xs font-black text-slate-800">Data Futura</div>
                                                <div className="text-[11px] text-slate-500 leading-tight mt-1">
                                                    Cobrança agendada para uma data específica sempre futura.
                                                </div>
                                            </div>
                                        </div>
                                    </label>

                                    {/* Opção 3: Imediata */}
                                    <label className={`flex flex-col justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${formData.billing_moment === 'immediate' ? 'bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-400/20 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                        <div className="flex items-start gap-2.5">
                                            <input
                                                type="radio"
                                                name="billing_moment"
                                                value="immediate"
                                                checked={formData.billing_moment === 'immediate'}
                                                onChange={(e) => setFormData({ ...formData, billing_moment: e.target.value })}
                                                className="mt-0.5 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                            />
                                            <div>
                                                <div className="text-xs font-black text-slate-800">Imediata</div>
                                                <div className="text-[11px] text-slate-500 leading-tight mt-1">
                                                    Débito contábil lançado agora no livro-caixa.
                                                </div>
                                            </div>
                                        </div>
                                    </label>

                                    {/* Opção 4: Já Quitada (Ajuste) */}
                                    <label className={`flex flex-col justify-between p-3.5 rounded-2xl border cursor-pointer transition-all ${formData.billing_moment === 'already_paid' ? 'bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-400/20 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300'}`}>
                                        <div className="flex items-start gap-2.5">
                                            <input
                                                type="radio"
                                                name="billing_moment"
                                                value="already_paid"
                                                checked={formData.billing_moment === 'already_paid'}
                                                onChange={(e) => setFormData({ ...formData, billing_moment: e.target.value })}
                                                className="mt-0.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                            />
                                            <div>
                                                <div className="text-xs font-black text-slate-800">Já Quitada (Ajuste)</div>
                                                <div className="text-[11px] text-slate-500 leading-tight mt-1">
                                                    Fatura emitida já liquidada para ajuste de lançamentos.
                                                </div>
                                            </div>
                                        </div>
                                    </label>
                                </div>

                                {/* Informativo Imediata */}
                                {formData.billing_moment === 'immediate' && (
                                    <div className="pt-2 animate-in fade-in duration-200">
                                        <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-2xl text-indigo-900 text-xs flex items-start gap-2">
                                            <FileText className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold">Débito em Conta Automático</p>
                                                <p className="text-[11px] text-indigo-700 mt-0.5">
                                                    O valor individual será lançado imediatamente como débito no livro-caixa do compositor com status <strong>Débito Lançado</strong> (não quitado), gerando saldo devedor a regularizar.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Informativo Já Quitada */}
                                {formData.billing_moment === 'already_paid' && (
                                    <div className="pt-2 animate-in fade-in duration-200">
                                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs flex items-start gap-2">
                                            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="font-bold">Ajuste de Lançamentos Contábeis</p>
                                                <p className="text-[11px] text-emerald-700 mt-0.5">
                                                    A fatura e as cobranças nascerão com status <strong>Quitada</strong>. Não será efetuado nenhum débito devedor na conta do compositor, servindo para regularização histórica e conciliação.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Campo Data Futura */}
                                {formData.billing_moment === 'future_date' && (
                                    <div className="pt-2 animate-in fade-in duration-200">
                                        <label className="block text-xs font-black text-purple-900 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                                            <CalendarDays className="w-3.5 h-3.5 text-purple-600" />
                                            Data de Vencimento Futuro *
                                        </label>
                                        <input
                                            type="date"
                                            required
                                            min={minFutureDate}
                                            value={formData.due_date}
                                            onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                                            className="w-full border border-purple-200 rounded-2xl px-4 py-2.5 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-100"
                                        />
                                        <p className="text-[10px] text-purple-700/80 font-medium mt-1">
                                            A cobrança permanecerá registrada como futura e será processada na data programada.
                                        </p>
                                    </div>
                                )}

                                {/* Campo Evento Disparador */}
                                {formData.billing_moment === 'event_conditioned' && (
                                    <div className="pt-2 animate-in fade-in duration-200">
                                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
                                            Evento Disparador
                                        </label>
                                        <input
                                            type="text"
                                            disabled
                                            value="LICENCIAMENTO_DA_OBRA"
                                            className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-700 cursor-not-allowed"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* 6. COMPOSITORES DA COBRANÇA (RATEIO INDIVIDUAL) */}
                            <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                                            <Users className="w-4 h-4 text-indigo-600" /> Compositores da Cobrança ({selectedComposers.length})
                                        </h4>
                                        <p className="text-[11px] text-slate-500">
                                            Pesquise e selecione os compositores que participarão da divisão do valor.
                                        </p>
                                    </div>
                                    {selectedComposers.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedComposers([]);
                                                setFormData(prev => ({ ...prev, target_user_ids: [] }));
                                            }}
                                            className="text-[10px] font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer"
                                        >
                                            Limpar Todos
                                        </button>
                                    )}
                                </div>

                                {/* Campo de Busca com Dropdown Autocomplete */}
                                <div className="relative" ref={composerDropdownRef}>
                                    <div className="relative">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={composerSearch}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setComposerSearch(val);
                                                if (val.trim().length >= 2) {
                                                    setIsSearchingComposers(true);
                                                    setShowComposerDropdown(true);
                                                } else {
                                                    setIsSearchingComposers(false);
                                                    setShowComposerDropdown(false);
                                                    setComposerSearchResults([]);
                                                }
                                            }}
                                            onFocus={() => {
                                                if (composerSearchResults.length > 0 || isSearchingComposers || (composerSearch && composerSearch.trim().length >= 2)) {
                                                    setShowComposerDropdown(true);
                                                }
                                            }}
                                            placeholder="Buscar compositor por nome, nome artístico ou e-mail..."
                                            className="w-full bg-white border border-slate-200 rounded-2xl pl-11 pr-10 py-3 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all placeholder:text-slate-400"
                                        />
                                        {isSearchingComposers && (
                                            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
                                                <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Dropdown de Resultados de Compositores */}
                                    {showComposerDropdown && composerSearch.trim().length >= 2 && (
                                        <div className="absolute z-50 left-0 right-0 mt-2 p-2 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-64 overflow-y-auto animate-in fade-in duration-200">
                                            {isSearchingComposers ? (
                                                <div className="p-6 text-center flex flex-col items-center justify-center animate-in fade-in duration-150">
                                                    <div className="w-9 h-9 bg-indigo-50/80 rounded-xl flex items-center justify-center mx-auto mb-2 border border-indigo-100/90 shadow-2xs">
                                                        <i className="fas fa-circle-notch fa-spin text-indigo-600 text-sm"></i>
                                                    </div>
                                                    <p className="text-slate-700 font-black text-xs tracking-wide">Buscando compositor...</p>
                                                    <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-widest font-bold">Pesquisando na plataforma...</p>
                                                </div>
                                            ) : composerSearchResults.length > 0 ? (
                                                <div className="space-y-1">
                                                    {composerSearchResults.map((user) => {
                                                        const isAlreadyAdded = selectedComposers.some(c => Number(c.id) === Number(user.id));
                                                        const isCurrentUser = Number(user.id) === Number(auth.user.id);
                                                        return (
                                                            <button
                                                                key={user.id}
                                                                type="button"
                                                                disabled={isAlreadyAdded || isCurrentUser}
                                                                onClick={() => handleAddComposer(user)}
                                                                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors ${
                                                                    isAlreadyAdded || isCurrentUser 
                                                                        ? 'bg-slate-50 opacity-60 cursor-not-allowed' 
                                                                        : 'hover:bg-indigo-50/70 cursor-pointer'
                                                                }`}
                                                            >
                                                                <div className="flex items-center gap-3 min-w-0">
                                                                    {user.photo || user.photo_url || user.profile_photo ? (
                                                                        <img 
                                                                            src={user.photo || user.photo_url || user.profile_photo} 
                                                                            className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-100 shadow-sm"
                                                                            alt="" 
                                                                        />
                                                                    ) : (
                                                                        <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0">
                                                                            {(user.nome_artistico || user.name || '?')[0].toUpperCase()}
                                                                        </div>
                                                                    )}
                                                                    <div className="min-w-0">
                                                                        <div className="font-extrabold text-xs text-slate-800 truncate">
                                                                            {user.nome_artistico || user.name}
                                                                        </div>
                                                                        <div className="text-[10px] text-slate-400 truncate">
                                                                            {user.email}
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                <div className="shrink-0 ml-2">
                                                                    {isCurrentUser ? (
                                                                        <span className="text-[9px] font-bold uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                                                                            Emissor (Isento)
                                                                        </span>
                                                                    ) : isAlreadyAdded ? (
                                                                        <span className="text-[9px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md flex items-center gap-1">
                                                                            <Check className="w-3 h-3" /> Já Adicionado
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg flex items-center gap-1">
                                                                            <Plus className="w-3 h-3" /> Adicionar
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="p-4 text-center text-xs text-slate-400 font-bold animate-in fade-in duration-150">
                                                    Nenhum compositor encontrado para "{composerSearch}".
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Lista de Compositores Selecionados */}
                                {selectedComposers.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52 overflow-y-auto pr-1">
                                        {selectedComposers.map((comp) => (
                                            <div 
                                                key={comp.id}
                                                className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200/80 shadow-xs"
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    {comp.photo ? (
                                                        <img 
                                                            src={comp.photo} 
                                                            className="w-8 h-8 rounded-lg object-cover shrink-0 border border-slate-100"
                                                            alt="" 
                                                        />
                                                    ) : (
                                                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0">
                                                            {(comp.name || '?')[0].toUpperCase()}
                                                        </div>
                                                    )}
                                                    <div className="min-w-0">
                                                        <div className="font-extrabold text-xs text-slate-800 truncate">
                                                            {comp.name}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 truncate">
                                                            {comp.email}
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveComposer(comp.id)}
                                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors ml-2 shrink-0 cursor-pointer"
                                                    title="Remover da cobrança"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center bg-white">
                                        <p className="text-xs text-slate-400 font-bold">
                                            Nenhum compositor selecionado para esta cobrança.
                                        </p>
                                        <p className="text-[10px] text-slate-400 mt-0.5">
                                            Vincule uma obra musical acima ou busque parceiros pelo campo de pesquisa.
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* 7. PRÉVIA DE RATEIO DETERMINÍSTICO */}
                            {previewLoading && (
                                <div className="p-4 bg-slate-50 rounded-2xl text-center text-xs font-bold text-slate-500 animate-pulse">
                                    Calculando rateio determinístico...
                                </div>
                            )}

                            {previewError && (
                                <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 font-bold flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <span>{previewError}</span>
                                </div>
                            )}

                            {splitPreview && (
                                <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div className="text-xs font-black text-indigo-950 flex items-center gap-1.5">
                                            <Sparkles className="w-4 h-4 text-indigo-600" /> Prévia do Rateio Determinístico
                                        </div>
                                        <span className="text-[11px] font-mono font-extrabold text-indigo-700">
                                            Soma: {splitPreview.total_amount_formatted}
                                        </span>
                                    </div>

                                    {splitPreview.excluded_creator && (
                                        <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-3 text-xs flex items-center justify-between">
                                            <div>
                                                <span className="font-extrabold text-amber-900">{splitPreview.excluded_creator.name}</span>
                                                <span className="text-[10px] text-amber-700 block">{splitPreview.excluded_creator.reason}</span>
                                            </div>
                                            <span className="font-mono font-black text-amber-800">R$ 0,00</span>
                                        </div>
                                    )}

                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                        {splitPreview.splits.map((s) => (
                                            <div key={s.user_id} className="bg-white rounded-xl p-3 border border-indigo-100/70 text-xs shadow-xs space-y-1.5">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        {s.photo ? (
                                                            <img src={s.photo} alt="" className="w-6 h-6 rounded-full object-cover border border-slate-100" />
                                                        ) : (
                                                            <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px]">
                                                                {s.name?.charAt(0) || '?'}
                                                            </div>
                                                        )}
                                                        <div>
                                                            <span className="font-extrabold text-slate-800 block leading-tight">{s.name}</span>
                                                            <span className="text-[10px] text-slate-400 block">{s.email}</span>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Cobrança Nominal</span>
                                                        <span className="font-mono font-black text-indigo-900">{s.amount_formatted}</span>
                                                    </div>
                                                </div>

                                                {s.simulation && (
                                                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[11px]">
                                                        <span className="text-slate-500 font-medium flex items-center gap-1">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
                                                            Previsão líquida para você:
                                                        </span>
                                                        <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
                                                            ~{s.simulation.range_formatted}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    {/* SIMULAÇÃO PREDITIVA DE RECEBIMENTO LÍQUIDO (PÓS-SPLIT & GATEWAY) */}
                                    {splitPreview.payout_simulation && (
                                        <div className="bg-gradient-to-br from-emerald-50/90 via-white to-indigo-50/40 border border-emerald-200 rounded-2xl p-4 space-y-3.5 shadow-xs">
                                            {/* Topo do Card de Simulação */}
                                            <div className="flex items-center justify-between flex-wrap gap-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
                                                        <Calculator className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <h5 className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                                                            Simulação Preditiva de Recebimento Líquido
                                                        </h5>
                                                        <p className="text-[10px] text-emerald-700 font-medium">
                                                            Previsão do saldo líquido real que entrará na sua carteira após split e gateway
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/80 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
                                                    Split {splitPreview.payout_simulation.provider_percentage}% / {splitPreview.payout_simulation.platform_percentage}% Plataforma
                                                </span>
                                            </div>

                                            {/* Destaque das Projeções */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div className="bg-white rounded-xl p-3 border border-emerald-100 shadow-xs">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                                                        Previsão por Parcela / Cota
                                                    </span>
                                                    <div className="flex items-baseline gap-1.5">
                                                        <span className="text-base sm:text-lg font-black font-mono text-emerald-800">
                                                            ~{splitPreview.payout_simulation.per_quota_sample ? splitPreview.payout_simulation.per_quota_sample.range_formatted : 'R$ 0,00'}
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                                                        {splitPreview.payout_simulation.per_quota_sample?.margin > 0
                                                            ? `Margem de ± R$ ${Number(splitPreview.payout_simulation.per_quota_sample.margin).toFixed(2).replace('.', ',')} conforme o meio de pagamento`
                                                            : 'Valor líquido estimado por participante'}
                                                    </span>
                                                </div>

                                                <div className="bg-white rounded-xl p-3 border border-emerald-100 shadow-xs">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                                                        Total Líquido Estimado a Receber
                                                    </span>
                                                    <div className="flex items-baseline gap-1.5">
                                                        <span className="text-base sm:text-lg font-black font-mono text-emerald-950">
                                                            {splitPreview.payout_simulation.total_net_range_formatted}
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] text-slate-500 font-medium block mt-0.5">
                                                        (de {splitPreview.payout_simulation.total_nominal_formatted} cobrados no total de {splitPreview.payout_simulation.charges_count} {splitPreview.payout_simulation.charges_count === 1 ? 'cota' : 'cotas'})
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Cenários por Método de Pagamento */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                                {/* Cenário PIX */}
                                                <div className="bg-white/95 rounded-xl p-3 border border-slate-200/80 space-y-2">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-extrabold text-slate-800 flex items-center gap-1.5 text-xs whitespace-nowrap">
                                                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                                                            Se pago via PIX
                                                        </span>
                                                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 whitespace-nowrap shrink-0">
                                                            Taxa {splitPreview.payout_simulation.pix_scenario?.gateway_rate_label || '0,99%'}
                                                        </span>
                                                    </div>
                                                    <div className="space-y-1 text-[11px] text-slate-600">
                                                        <div className="flex justify-between items-center">
                                                            <span>Taxa PagBank (PIX):</span>
                                                            <span className="font-mono text-rose-600 font-medium">
                                                                -{splitPreview.payout_simulation.per_quota_sample?.pix?.gateway_fee_formatted || 'R$ 0,00'}
                                                            </span>
                                                        </div>
                                                        <div className="flex justify-between items-center">
                                                            <span>Comissão Plataforma ({splitPreview.payout_simulation.platform_percentage_formatted || `${splitPreview.payout_simulation.platform_percentage}%`}):</span>
                                                             <span className="font-mono text-rose-600 font-medium">
                                                                -{splitPreview.payout_simulation.per_quota_sample?.pix?.platform_fee_formatted || 'R$ 0,00'}
                                                            </span>
                                                        </div>
                                                        <div className="flex justify-between items-center pt-1.5 border-t border-slate-100 font-bold text-slate-900">
                                                            <span className="text-emerald-800 font-black">Você recebe por cota:</span>
                                                            <span className="font-mono font-black text-emerald-700">
                                                                {splitPreview.payout_simulation.per_quota_sample?.pix?.net_formatted || 'R$ 0,00'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Cenário Cartão */}
                                                <div className="bg-white/95 rounded-xl p-3 border border-slate-200/80 space-y-2">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-extrabold text-slate-800 flex items-center gap-1.5 text-xs whitespace-nowrap">
                                                            <CreditCard className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                                            Se pago no Cartão
                                                        </span>
                                                        <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 whitespace-nowrap shrink-0">
                                                            Taxa {splitPreview.payout_simulation.card_scenario?.gateway_rate_label || '3,99% + R$ 0,40'}
                                                        </span>
                                                    </div>
                                                    <div className="space-y-1 text-[11px] text-slate-600">
                                                        <div className="flex justify-between items-center">
                                                            <span>Taxa PagBank (Cartão):</span>
                                                            <span className="font-mono text-rose-600 font-medium">
                                                                -{splitPreview.payout_simulation.per_quota_sample?.credit_card?.gateway_fee_formatted || 'R$ 0,00'}
                                                            </span>
                                                        </div>
                                                        <div className="flex justify-between items-center">
                                                            <span>Comissão Plataforma ({splitPreview.payout_simulation.platform_percentage_formatted || `${splitPreview.payout_simulation.platform_percentage}%`}):</span>
                                                            <span className="font-mono text-rose-600 font-medium">
                                                                -{splitPreview.payout_simulation.per_quota_sample?.credit_card?.platform_fee_formatted || 'R$ 0,00'}
                                                            </span>
                                                        </div>
                                                        <div className="flex justify-between items-center pt-1.5 border-t border-slate-100 font-bold text-slate-900">
                                                            <span className="text-indigo-900 font-black">Você recebe por cota:</span>
                                                            <span className="font-mono font-black text-indigo-700">
                                                                {splitPreview.payout_simulation.per_quota_sample?.credit_card?.net_formatted || 'R$ 0,00'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Disclaimer / Aviso de Transparência */}
                                            <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-2.5 text-[10px] text-slate-600 flex items-start gap-2 leading-relaxed">
                                                <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                                <span>
                                                    {splitPreview.payout_simulation.disclaimer}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    <div className="text-[10px] text-indigo-900/80 leading-tight">
                                        * Regra de Produção Musical: Valor dividido em centavos exatos entre compositores elegíveis, com exclusão do solicitante.
                                    </div>
                                </div>
                            )}

                            {/* 8. OBSERVAÇÕES INTERNAS */}
                            <div>
                                <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-1">
                                    Observações Internas (Opcional)
                                </label>
                                <textarea
                                    rows="2"
                                    placeholder="Anotações de auditoria ou detalhes do contrato..."
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    className="w-full border border-slate-200 rounded-2xl p-3 text-xs text-slate-800 focus:outline-none focus:border-indigo-600"
                                />
                            </div>

                            {/* 9. BOTÕES DE AÇÃO */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsCreateModalOpen(false);
                                        resetCreateForm();
                                    }}
                                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 uppercase cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting || !!previewError}
                                    className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
                                >
                                    {isSubmitting ? 'Emitindo...' : 'Emitir Fatura'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal: Detalhes da Fatura & Cobranças */}
            {isDetailModalOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
                    <div className="bg-white rounded-[32px] max-w-3xl w-full shadow-2xl border border-slate-100 my-8 max-h-[90vh] flex flex-col overflow-hidden">
                        <ModalHeader
                            title={`Fatura #${selectedInvoice?.invoice_number || '...'}`}
                            subtitle={selectedInvoice?.description || 'Detalhes da fatura e rateio entre compositores.'}
                            icon={FileText}
                            onClose={() => setIsDetailModalOpen(false)}
                        >
                            {selectedInvoice && (
                                <div className="shrink-0 ml-1 sm:ml-2">
                                    {getStatusBadge(selectedInvoice.status, selectedInvoice.billing_moment, selectedInvoice.due_date)}
                                </div>
                            )}
                        </ModalHeader>

                        <div className="p-6 sm:p-8 overflow-y-auto flex-1">
                            {loadingDetails ? (
                            <div className="py-12 text-center text-xs font-bold text-slate-400 animate-pulse">
                                Carregando detalhes contábeis...
                            </div>
                        ) : selectedInvoice && (
                            <div className="space-y-6 mt-6">
                                {/* Informações gerais */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
                                    <div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Valor Total</span>
                                        <span className="text-sm font-black text-slate-900">{formatBRL(selectedInvoice.total_amount)}</span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Condição</span>
                                        <span className="font-bold text-slate-700">
                                            {selectedInvoice.billing_moment === 'already_paid'
                                                ? 'Já Quitada (Ajuste)'
                                                : selectedInvoice.billing_moment === 'event_conditioned' 
                                                ? 'Futura (Licenciamento)' 
                                                : selectedInvoice.billing_moment === 'future_date'
                                                ? `Data Futura (${formatDate(selectedInvoice.due_date)})`
                                                : 'Imediata (Débito em conta)'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Data Emissão</span>
                                        <span className="font-bold text-slate-700">{formatDate(selectedInvoice.issue_date)}</span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                                            {selectedInvoice.effective_date ? 'Data Efetivação' : 'Vencimento / Evento'}
                                        </span>
                                        <span className="font-bold text-slate-700">
                                            {selectedInvoice.effective_date 
                                                ? formatDateTime(selectedInvoice.effective_date) 
                                                : selectedInvoice.due_date 
                                                ? formatDate(selectedInvoice.due_date) 
                                                : selectedInvoice.trigger_event || '-'}
                                        </span>
                                    </div>
                                </div>

                                {/* Encargos: Juros e Multa */}
                                <div className="grid grid-cols-2 sm:grid-cols-2 gap-4 bg-indigo-50/40 p-4 rounded-2xl border border-indigo-100/70 text-xs">
                                    <div>
                                        <span className="text-[10px] font-black text-indigo-900 uppercase tracking-widest block">Juros Diários</span>
                                        <span className="font-mono font-black text-indigo-950">
                                            {selectedInvoice.daily_interest_rate ? Number(selectedInvoice.daily_interest_rate).toFixed(4) : '0.0333'}% ao dia
                                        </span>
                                        <span className="text-[10px] text-slate-500 block">(~1% ao mês pro rata)</span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-black text-indigo-900 uppercase tracking-widest block">Multa por Atraso</span>
                                        <span className="font-mono font-black text-indigo-950">
                                            {selectedInvoice.late_fee_rate ? Number(selectedInvoice.late_fee_rate).toFixed(2) : '2.00'}%
                                        </span>
                                        <span className="text-[10px] text-slate-500 block">sobre o saldo devedor</span>
                                    </div>
                                </div>

                                {/* Obra e Criador */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                                    <div className="border border-slate-100 p-4 rounded-2xl">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Obra Musical</span>
                                        {selectedInvoice.music_track ? (
                                            <div className="flex items-center gap-3">
                                                {selectedInvoice.music_track.cover_image_url ? (
                                                    <img 
                                                        src={selectedInvoice.music_track.cover_image_url} 
                                                        alt="" 
                                                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-100 shadow-xs" 
                                                    />
                                                ) : (
                                                    <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                                                        <Music className="w-5 h-5" />
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <div className="font-extrabold text-slate-800 truncate">{selectedInvoice.music_track.title}</div>
                                                    <div className="text-[11px] text-slate-500">ID #{selectedInvoice.music_track.id}</div>
                                                    {selectedInvoice.music_track.audio_file_url && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => handleToggleAudio(e, {
                                                                id: selectedInvoice.music_track.id,
                                                                audio_url: selectedInvoice.music_track.audio_file_url
                                                            })}
                                                            className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:text-indigo-800 mt-1 cursor-pointer"
                                                        >
                                                            {playingTrackId === selectedInvoice.music_track.id && isPlayingAudio ? (
                                                                <>
                                                                    <Pause className="w-3 h-3 text-rose-600" />
                                                                    <span className="text-rose-600 font-extrabold">Pausar áudio</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Play className="w-3 h-3 text-indigo-600" />
                                                                    <span>Ouvir prévia</span>
                                                                </>
                                                            )}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="text-slate-400 italic">Nenhuma obra vinculada</span>
                                        )}
                                    </div>

                                    <div className="border border-slate-100 p-4 rounded-2xl">
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Emitente / Criador</span>
                                        <div className="font-extrabold text-slate-800">{selectedInvoice.creator?.name || 'Administrador'}</div>
                                        <div className="text-[11px] text-slate-500">{selectedInvoice.creator?.email}</div>
                                    </div>
                                </div>

                                {/* Cobranças Individuais */}
                                <div>
                                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2 flex items-center justify-between">
                                        <span>Cobranças Individuais Congeladas ({selectedInvoice.charges?.length || 0})</span>
                                        <span className="text-[11px] text-slate-400 font-mono">
                                            Soma exata das cobranças: {formatBRL(selectedInvoice.charges?.reduce((acc, c) => acc + Number(c.amount), 0))}
                                        </span>
                                    </h4>

                                    {/* Simulação de Recebimento na Fatura Existente */}
                                    {selectedInvoice.payout_simulation && (
                                        <div className="mb-3 p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl flex items-center justify-between flex-wrap gap-2 text-xs">
                                            <div className="flex items-center gap-2">
                                                <Calculator className="w-4 h-4 text-emerald-600 shrink-0" />
                                                <div>
                                                    <span className="font-extrabold text-emerald-950 block">
                                                        Previsão Líquida ao Beneficiário: {selectedInvoice.payout_simulation.total_net_range_formatted}
                                                    </span>
                                                    <span className="text-[10px] text-emerald-700">
                                                        Projeção por parcela: ~{selectedInvoice.payout_simulation.per_quota_sample?.range_formatted || 'R$ 0,00'} (Split {selectedInvoice.payout_simulation.provider_percentage}% / {selectedInvoice.payout_simulation.platform_percentage}%)
                                                    </span>
                                                </div>
                                            </div>
                                            <span className="text-[10px] font-bold text-emerald-800 bg-white px-2 py-0.5 rounded-full border border-emerald-200">
                                                PIX: {selectedInvoice.payout_simulation.pix_scenario?.net_total_formatted} | Cartão: {selectedInvoice.payout_simulation.card_scenario?.net_total_formatted}
                                            </span>
                                        </div>
                                    )}

                                    <div className="border border-slate-100 rounded-2xl overflow-hidden">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                                <tr>
                                                    <th className="py-2.5 px-4">Compositor</th>
                                                    <th className="py-2.5 px-4">Valor Cobrado</th>
                                                    <th className="py-2.5 px-4">Previsão Líquida</th>
                                                    <th className="py-2.5 px-4">Status da Cobrança</th>
                                                    <th className="py-2.5 px-4">Lançamento Contábil</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {selectedInvoice.charges?.map((charge) => {
                                                    const quotaSim = selectedInvoice.payout_simulation?.quota_simulations?.[charge.user_id] 
                                                        || charge.metadata?.simulation;
                                                    return (
                                                        <tr key={charge.id}>
                                                            <td className="py-3 px-4">
                                                                <div className="font-extrabold text-slate-800">
                                                                    {charge.user?.nome_artistico || charge.user?.name}
                                                                </div>
                                                                <div className="text-[10px] text-slate-400">{charge.user?.email}</div>
                                                            </td>
                                                            <td className="py-3 px-4 font-mono font-black text-slate-900">
                                                                {formatBRL(charge.amount)}
                                                            </td>
                                                            <td className="py-3 px-4 font-mono">
                                                                {charge.status === 'paid' ? (
                                                                    <span className="text-emerald-700 font-bold text-[11px] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                                                                        {quotaSim ? quotaSim.pix?.net_formatted || formatBRL(Number(charge.amount) * 0.8) : 'Quitado'}
                                                                    </span>
                                                                ) : quotaSim ? (
                                                                    <span className="text-emerald-700 font-medium text-[11px]">
                                                                        ~{quotaSim.range_formatted}
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-slate-400 italic text-[11px]">-</span>
                                                                )}
                                                            </td>
                                                            <td className="py-3 px-4">
                                                                {getStatusBadge(charge.status, selectedInvoice.billing_moment, selectedInvoice.due_date)}
                                                            </td>
                                                            <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                                                                {charge.wallet_transaction_id ? (
                                                                    <span className="text-emerald-700 font-bold">
                                                                        Txn #{charge.wallet_transaction_id}
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-slate-400 italic">Sem lançamento ainda</span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                {/* Histórico de Auditoria */}
                                {selectedInvoice.audit_logs?.length > 0 && (
                                    <div>
                                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                                            Trilha de Auditoria Contábil
                                        </h4>
                                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                            {selectedInvoice.audit_logs.map((log) => (
                                                <div key={log.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs flex items-start justify-between">
                                                    <div>
                                                        <div className="font-extrabold text-slate-800">
                                                            {log.action} <span className="text-[10px] font-normal text-slate-500">por {log.user?.name || 'Sistema'}</span>
                                                        </div>
                                                        <div className="text-[11px] text-slate-600 mt-0.5">{log.description}</div>
                                                    </div>
                                                    <span className="text-[10px] text-slate-400 shrink-0">
                                                        {formatDateTime(log.created_at)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="pt-6 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setIsDetailModalOpen(false)}
                                className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            </div>,
            document.body
        )}
        </AuthenticatedLayout>
    );
}

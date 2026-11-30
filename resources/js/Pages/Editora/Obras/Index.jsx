import React, { useState, useMemo } from 'react';
import { Head, useForm, router, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Music,
    Layers,
    CheckCircle2,
    Clock,
    XCircle,
    Search,
    Percent,
    CheckSquare,
    Square,
    Trash2,
    Send,
    Bell,
    Mail,
    Smartphone,
    Sparkles,
    UserCheck,
    AlertTriangle,
    UserPlus,
    ArrowRight,
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function EditoraObrasIndex({
    auth,
    composers = [],
    hasLinkedComposer = false,
    pendingComposersCount = 0,
    fullCatalogLinks = [],
    trackLinks = [],
}) {
    const { flash } = usePage().props;
    const [composerSearch, setComposerSearch] = useState('');
    const [trackSearch, setTrackSearch] = useState('');
    const [listSearch, setListSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const { data, setData, post, processing, errors } = useForm({
        composer_id: '',
        is_full_catalog: false,
        publisher_share: '50',
        track_ids: [],
    });

    // Compositores filtrados pela busca
    const filteredComposers = useMemo(() => {
        const q = composerSearch.trim().toLowerCase();
        if (!q) return composers;
        return composers.filter(
            (c) =>
                (c.name && c.name.toLowerCase().includes(q)) ||
                (c.email && c.email.toLowerCase().includes(q))
        );
    }, [composers, composerSearch]);

    // Compositor atualmente selecionado
    const selectedComposer = useMemo(() => {
        if (!data.composer_id) return null;
        return composers.find((c) => String(c.id) === String(data.composer_id)) || null;
    }, [composers, data.composer_id]);

    // Músicas do compositor selecionado
    const composerTracks = useMemo(() => {
        if (!selectedComposer || !Array.isArray(selectedComposer.tracks)) return [];
        const q = trackSearch.trim().toLowerCase();
        if (!q) return selectedComposer.tracks;
        return selectedComposer.tracks.filter((t) =>
            t.title && t.title.toLowerCase().includes(q)
        );
    }, [selectedComposer, trackSearch]);

    const handleSelectComposer = (composerId) => {
        const found = composers.find((c) => String(c.id) === String(composerId));
        setData((prev) => ({
            ...prev,
            composer_id: composerId,
            publisher_share: found?.default_share ? String(found.default_share) : prev.publisher_share,
            track_ids: [],
        }));
    };

    const toggleTrackSelection = (trackId) => {
        const current = data.track_ids || [];
        if (current.includes(trackId)) {
            setData(
                'track_ids',
                current.filter((id) => id !== trackId)
            );
        } else {
            setData('track_ids', [...current, trackId]);
        }
    };

    const toggleSelectAllTracks = () => {
        const visibleIds = composerTracks.map((t) => t.id);
        const allSelected =
            visibleIds.length > 0 &&
            visibleIds.every((id) => (data.track_ids || []).includes(id));

        if (allSelected) {
            setData(
                'track_ids',
                (data.track_ids || []).filter((id) => !visibleIds.includes(id))
            );
        } else {
            const merged = Array.from(new Set([...(data.track_ids || []), ...visibleIds]));
            setData('track_ids', merged);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!data.composer_id) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione o Compositor',
                text: 'Escolha primeiro o compositor titular das obras.',
            });
            return;
        }

        if (!data.is_full_catalog && (!data.track_ids || data.track_ids.length === 0)) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione as Músicas',
                text: 'Selecione ao menos uma música para editorar ou marque a opção "Sim, gerenciar todo o catálogo".',
            });
            return;
        }

        post('/escritorio-virtual/editora/vincular-obras', {
            preserveScroll: true,
            onSuccess: () => {
                setData('track_ids', []);
                Swal.fire({
                    icon: 'success',
                    title: 'Solicitação de Vínculo Enviada!',
                    text: 'O compositor foi notificado pelos 3 canais (Sino, E-mail e Web Push) para autorizar a editoração.',
                });
            },
        });
    };

    const handleRemoveTrackLink = (item) => {
        Swal.fire({
            title: 'Remover vínculo da obra?',
            html: `<p class="text-sm text-slate-600">Deseja remover a obra <strong>"${item.music_title}"</strong> (${item.composer_name}) da sua editora?</p>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, remover',
            cancelButtonText: 'Cancelar',
        }).then((res) => {
            if (res.isConfirmed) {
                router.delete(`/escritorio-virtual/editora/vincular-obras/${item.id}`, {
                    preserveScroll: true,
                });
            }
        });
    };

    const filteredTrackLinks = useMemo(() => {
        return trackLinks.filter((item) => {
            if (statusFilter !== 'all' && item.status !== statusFilter) return false;
            const q = listSearch.trim().toLowerCase();
            if (!q) return true;
            return (
                (item.music_title && item.music_title.toLowerCase().includes(q)) ||
                (item.composer_name && item.composer_name.toLowerCase().includes(q))
            );
        });
    }, [trackLinks, listSearch, statusFilter]);

    const getStatusBadge = (status) => {
        if (status === 'accepted') {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Autorizado
                </span>
            );
        }
        if (status === 'pending') {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    Aguardando Compositor
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200">
                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                Recusado
            </span>
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Vincular Obras à Editora"
            headerSubtitle="SELECIONE O COMPOSITOR, DEFINA SE GERENCIARÁ TODO O CATÁLOGO OU ESCOLHA QUAIS MÚSICAS IRÁ EDITORAR"
        >
            <Head title="Vincular Obras — Editora | Compositor.Top" />

            <div className="space-y-6">
                {flash?.success && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl flex items-center gap-3 text-sm font-semibold">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {!hasLinkedComposer && composers.length === 0 ? (
                    <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 sm:p-8 shadow-sm">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                                    <AlertTriangle className="w-6 h-6" />
                                </div>
                                <div className="space-y-1.5">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-200/80 text-amber-900">
                                        Acesso Condicionado a Vínculo Ativo
                                    </span>
                                    <h2 className="text-lg font-black text-amber-950">
                                        Esta área só pode ser acessada quando um artista/compositor estiver vinculado à editora
                                    </h2>
                                    <p className="text-sm text-amber-900/90 leading-relaxed max-w-2xl">
                                        Para vincular obras musicais, sua editora precisa primeiro possuir ao menos um{' '}
                                        <strong>compositor vinculado e autorizado</strong>. Acesse a área{' '}
                                        <strong>Vincular Compositores</strong> para enviar a solicitação de vínculo ao compositor.
                                    </p>
                                    {pendingComposersCount > 0 && (
                                        <p className="text-xs font-bold text-amber-800 bg-amber-100/90 border border-amber-300/80 px-3 py-2 rounded-xl inline-flex items-center gap-2 mt-2">
                                            <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                                            Você possui {pendingComposersCount} solicitação(ões) de vínculo aguardando autorização do compositor.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <Link
                                href="/escritorio-virtual/editora/vincular-compositores"
                                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs uppercase tracking-wider shadow-sm transition-all shrink-0"
                            >
                                <UserPlus className="w-4 h-4" />
                                Ir para Vincular Compositores
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </div>
                ) : (
                <>
                {/* Formulário Principal de Vinculação de Obras */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <div className="bg-slate-50/70 border-b border-slate-100 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                                <Music className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-extrabold text-slate-900">
                                    Vincular Obras Musicais à Editora Logada
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Selecione o compositor, informe se gerenciará todo o catálogo ou escolha as músicas específicas e defina o percentual.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200/80">
                            <Bell className="w-3.5 h-3.5" />
                            <Mail className="w-3.5 h-3.5" />
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>Notificação em 3 Canais</span>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-6">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* PASSO 1: Selecionar o Compositor */}
                            <div className="lg:col-span-5 space-y-2">
                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                                    1. Selecione o Compositor *
                                </label>
                                <div className="relative">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={composerSearch}
                                        onChange={(e) => setComposerSearch(e.target.value)}
                                        placeholder="Buscar compositor por nome ou e-mail..."
                                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:border-emerald-500 focus:ring-emerald-500 mb-2"
                                    />
                                </div>
                                <select
                                    value={data.composer_id}
                                    onChange={(e) => handleSelectComposer(e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3.5 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:ring-emerald-500"
                                    required
                                >
                                    <option value="">— Escolha um Compositor —</option>
                                    {filteredComposers.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name} ({c.tracks?.length || 0}{' '}
                                            {(c.tracks?.length || 0) === 1 ? 'música' : 'músicas'})
                                        </option>
                                    ))}
                                </select>
                                {errors.composer_id && (
                                    <p className="text-xs text-rose-600 font-semibold">{errors.composer_id}</p>
                                )}
                            </div>

                            {/* PASSO 2: Gerenciar Todo o Catálogo? Sim ou Não */}
                            <div className="lg:col-span-4 space-y-2">
                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                                    2. Vai gerenciar todo o catálogo desse compositor? *
                                </label>
                                <div className="grid grid-cols-2 gap-3 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => setData('is_full_catalog', true)}
                                        className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                                            data.is_full_catalog
                                                ? 'border-emerald-600 bg-emerald-50/80 text-emerald-950 shadow-sm'
                                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-black uppercase tracking-wider">
                                                SIM
                                            </span>
                                            <Layers
                                                className={`w-4 h-4 ${
                                                    data.is_full_catalog ? 'text-emerald-600' : 'text-slate-400'
                                                }`}
                                            />
                                        </div>
                                        <p className="text-[11px] font-semibold leading-snug text-slate-600">
                                            Todo o catálogo do compositor
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setData('is_full_catalog', false)}
                                        className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                                            !data.is_full_catalog
                                                ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 shadow-sm'
                                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-black uppercase tracking-wider">
                                                NÃO
                                            </span>
                                            <Music
                                                className={`w-4 h-4 ${
                                                    !data.is_full_catalog ? 'text-indigo-600' : 'text-slate-400'
                                                }`}
                                            />
                                        </div>
                                        <p className="text-[11px] font-semibold leading-snug text-slate-600">
                                            Escolher quais músicas editorar
                                        </p>
                                    </button>
                                </div>
                            </div>

                            {/* PASSO 3: Percentual da Editora */}
                            <div className="lg:col-span-3 space-y-2">
                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                                    3. % da Editora nos Licenciamentos *
                                </label>
                                <div className="relative pt-1">
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        max="100"
                                        value={data.publisher_share}
                                        onChange={(e) => setData('publisher_share', e.target.value)}
                                        className="w-full pr-10 pl-4 py-3 rounded-xl border border-slate-300 text-lg font-black text-emerald-700 focus:border-emerald-500 focus:ring-emerald-500"
                                        required
                                    />
                                    <Percent className="w-4 h-4 text-emerald-600 absolute right-3.5 top-1/2 -translate-y-1/2" />
                                </div>
                                <p className="text-[11px] text-slate-500">
                                    Divisão: Editora{' '}
                                    <strong className="text-emerald-700">{data.publisher_share || 0}%</strong> •
                                    Compositor{' '}
                                    <strong className="text-slate-700">
                                        {Math.max(0, 100 - (parseFloat(data.publisher_share) || 0))
                                            .toFixed(2)
                                            .replace('.00', '')}
                                        %
                                    </strong>
                                </p>
                                {errors.publisher_share && (
                                    <p className="text-xs text-rose-600 font-semibold">{errors.publisher_share}</p>
                                )}
                            </div>
                        </div>

                        {/* PASSO 4: Seleção de Músicas (Exibido quando is_full_catalog === false) */}
                        {selectedComposer && !data.is_full_catalog && (
                            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/30 p-5 space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                    <div>
                                        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                                            <Music className="w-4 h-4 text-indigo-600" />
                                            4. Selecione quais músicas de {selectedComposer.display_name} a editora vai editorar
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {data.track_ids.length} de {selectedComposer.tracks?.length || 0} música(s) selecionada(s)
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <div className="relative">
                                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                value={trackSearch}
                                                onChange={(e) => setTrackSearch(e.target.value)}
                                                placeholder="Filtrar música..."
                                                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
                                            />
                                        </div>

                                        {composerTracks.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={toggleSelectAllTracks}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                                            >
                                                <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                                                Selecionar / Desmarcar Todas
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {composerTracks.length === 0 ? (
                                    <div className="bg-white rounded-xl p-6 text-center border border-slate-200/70">
                                        <p className="text-xs font-bold text-slate-600">
                                            Este compositor ainda não possui músicas cadastradas ou nenhuma música corresponde ao filtro.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
                                        {composerTracks.map((track) => {
                                            const isChecked = (data.track_ids || []).includes(track.id);
                                            return (
                                                <div
                                                    key={track.id}
                                                    onClick={() => toggleTrackSelection(track.id)}
                                                    className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                                                        isChecked
                                                            ? 'border-indigo-600 bg-indigo-50/90 text-indigo-950 shadow-sm'
                                                            : 'border-slate-200 bg-white hover:border-indigo-300 text-slate-800'
                                                    }`}
                                                >
                                                    {isChecked ? (
                                                        <CheckSquare className="w-4 h-4 text-indigo-600 shrink-0" />
                                                    ) : (
                                                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                                                    )}
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-xs font-extrabold truncate">
                                                            {track.title}
                                                        </p>
                                                        {track.created_at && (
                                                            <p className="text-[10px] text-slate-400">
                                                                Cadastrada em {track.created_at}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                                {errors.track_ids && (
                                    <p className="text-xs text-rose-600 font-semibold">{errors.track_ids}</p>
                                )}
                            </div>
                        )}

                        {selectedComposer && data.is_full_catalog && (
                            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 flex items-center gap-3.5">
                                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <div className="text-xs text-emerald-950">
                                    <p className="font-extrabold text-sm">
                                        Gestão de Catálogo Completo Selecionada para {selectedComposer.display_name}
                                    </p>
                                    <p className="text-emerald-800 mt-0.5">
                                        O compositor receberá a solicitação informando que sua editora gerenciará{' '}
                                        <strong>todo o catálogo musical ({selectedComposer.tracks?.length || 0} obras)</strong>{' '}
                                        com o percentual de <strong>{data.publisher_share || 0}%</strong>.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end pt-2 border-t border-slate-100">
                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer"
                            >
                                <Send className="w-4 h-4" />
                                {processing
                                    ? 'Enviando Solicitação...'
                                    : data.is_full_catalog
                                    ? 'Solicitar Vínculo ao Catálogo Completo'
                                    : `Solicitar Vínculo das Obras Selecionadas (${data.track_ids.length})`}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Resumo de Catálogos Completos Vinculados */}
                {fullCatalogLinks.length > 0 && (
                    <div className="bg-white rounded-2xl border border-purple-200/80 shadow-sm overflow-hidden">
                        <div className="px-5 py-4 bg-purple-50/60 border-b border-purple-100 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <Layers className="w-5 h-5 text-purple-600" />
                                <div>
                                    <h3 className="text-sm font-extrabold text-slate-900">
                                        Compositores com Vínculo de Catálogo Completo ({fullCatalogLinks.length})
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Todas as obras musicais desses compositores estão sob gestão da editora após autorização.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="divide-y divide-slate-100">
                            {fullCatalogLinks.map((fc) => (
                                <div
                                    key={fc.id}
                                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 font-black text-sm flex items-center justify-center">
                                            <UserCheck className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-extrabold text-slate-900">
                                                    {fc.composer_name}
                                                </span>
                                                {getStatusBadge(fc.status)}
                                            </div>
                                            <p className="text-xs text-slate-500">
                                                {fc.composer_email} • {fc.tracks_count} obra(s) no catálogo
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-black text-emerald-800">
                                            Editora: {fc.publisher_share}% | Compositor: {Math.max(0, 100 - Number(fc.publisher_share || 0))}%
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Tabela de Obras Específicas Vinculadas */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900">
                                Obras Específicas Vinculadas ({filteredTrackLinks.length})
                            </h3>
                            <p className="text-xs text-slate-500">
                                Músicas individuais solicitadas ou já autorizadas pelos compositores.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={listSearch}
                                    onChange={(e) => setListSearch(e.target.value)}
                                    placeholder="Buscar obra ou compositor..."
                                    className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                                />
                            </div>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="rounded-xl border border-slate-200 py-1.5 px-3 text-xs font-bold text-slate-700"
                            >
                                <option value="all">Todos os Status</option>
                                <option value="accepted">Autorizados</option>
                                <option value="pending">Aguardando Compositor</option>
                                <option value="rejected">Recusados</option>
                            </select>
                        </div>
                    </div>

                    {filteredTrackLinks.length === 0 ? (
                        <div className="p-10 text-center">
                            <Music className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm font-bold text-slate-700">
                                Nenhuma obra individual listada
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Use o formulário acima para vincular obras específicas ou o catálogo completo de um compositor.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                        <th className="py-3 px-4">Obra Musical</th>
                                        <th className="py-3 px-4">Compositor</th>
                                        <th className="py-3 px-4 text-center">Divisão (%)</th>
                                        <th className="py-3 px-4 text-center">Status da Solicitação</th>
                                        <th className="py-3 px-4 text-center">Data</th>
                                        <th className="py-3 px-4 text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-sm">
                                    {filteredTrackLinks.map((item) => (
                                        <tr key={item.id} className="hover:bg-slate-50/70">
                                            <td className="py-3.5 px-4 font-extrabold text-slate-900">
                                                {item.music_title}
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-700 font-semibold">
                                                {item.composer_name}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-black text-emerald-800">
                                                    Editora {item.publisher_share}% / Comp.{' '}
                                                    {Math.max(0, 100 - Number(item.publisher_share || 0))}%
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                {getStatusBadge(item.status)}
                                            </td>
                                            <td className="py-3.5 px-4 text-center text-xs text-slate-500">
                                                {item.assigned_at}
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveTrackLink(item)}
                                                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-all cursor-pointer"
                                                    title="Remover Obra"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
                </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}

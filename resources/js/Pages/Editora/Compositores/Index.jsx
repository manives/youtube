import React, { useState, useMemo } from 'react';
import { Head, useForm, router, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Users,
    UserPlus,
    Music,
    CheckCircle2,
    Clock,
    XCircle,
    Search,
    Percent,
    Layers,
    Trash2,
    Send,
    Bell,
    Mail,
    Smartphone,
    ArrowRight,
    Sparkles,
    History,
    UserX,
    Calendar,
    RotateCcw,
    ShieldAlert,
    Filter,
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function EditoraCompositoresIndex({
    auth,
    linkedPublishers = [],
    composers = [],
    linkHistories = [],
}) {
    const { flash } = usePage().props;
    const [composerSearch, setComposerSearch] = useState('');
    const [listSearch, setListSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // all | accepted | pending | rejected

    // Filtros do Histórico
    const [historySearch, setHistorySearch] = useState('');
    const [historyRoleFilter, setHistoryRoleFilter] = useState('all'); // all | compositor | editora

    const { data, setData, post, processing, reset, errors } = useForm({
        composer_id: '',
        default_share: '50',
        is_full_catalog: true,
        notes: '',
    });

    // Filtra compositores para o seletor de vínculo
    const filteredComposersForSelect = useMemo(() => {
        const q = composerSearch.trim().toLowerCase();
        if (!q) return composers;
        return composers.filter(
            (c) =>
                (c.name && c.name.toLowerCase().includes(q)) ||
                (c.email && c.email.toLowerCase().includes(q))
        );
    }, [composers, composerSearch]);

    const selectedComposerObj = useMemo(() => {
        if (!data.composer_id) return null;
        return composers.find((c) => String(c.id) === String(data.composer_id)) || null;
    }, [composers, data.composer_id]);

    // Filtra a lista de vínculos existentes
    const filteredLinked = useMemo(() => {
        return linkedPublishers.filter((item) => {
            if (statusFilter !== 'all' && item.status !== statusFilter) {
                return false;
            }
            const q = listSearch.trim().toLowerCase();
            if (!q) return true;
            return (
                (item.composer_name && item.composer_name.toLowerCase().includes(q)) ||
                (item.composer_email && item.composer_email.toLowerCase().includes(q)) ||
                (item.composer_document && item.composer_document.toLowerCase().includes(q))
            );
        });
    }, [linkedPublishers, listSearch, statusFilter]);

    // Filtra o histórico de vínculos encerrados
    const filteredHistories = useMemo(() => {
        return linkHistories.filter((item) => {
            if (historyRoleFilter !== 'all' && item.unlinked_by_role !== historyRoleFilter) {
                return false;
            }
            const q = historySearch.trim().toLowerCase();
            if (!q) return true;
            return (
                (item.composer_name && item.composer_name.toLowerCase().includes(q)) ||
                (item.composer_full_name && item.composer_full_name.toLowerCase().includes(q)) ||
                (item.composer_email && item.composer_email.toLowerCase().includes(q)) ||
                (item.composer_document && item.composer_document.toLowerCase().includes(q))
            );
        });
    }, [linkHistories, historySearch, historyRoleFilter]);

    const stats = useMemo(() => {
        return {
            total: linkedPublishers.length,
            accepted: linkedPublishers.filter((p) => p.status === 'accepted').length,
            pending: linkedPublishers.filter((p) => p.status === 'pending').length,
            fullCatalog: linkedPublishers.filter((p) => p.is_full_catalog && p.status === 'accepted').length,
            unlinked: linkHistories.length,
        };
    }, [linkedPublishers, linkHistories]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!data.composer_id) {
            Swal.fire({
                icon: 'warning',
                title: 'Selecione um Compositor',
                text: 'Escolha o compositor que deseja vincular à sua editora.',
            });
            return;
        }

        post('/escritorio-virtual/editora/vincular-compositores', {
            preserveScroll: true,
            onSuccess: () => {
                reset('composer_id', 'notes');
                Swal.fire({
                    icon: 'success',
                    title: 'Solicitação Enviada!',
                    text: 'O compositor foi notificado pelos 3 canais (Notificação na Plataforma, E-mail e Web Push) para autorizar o vínculo.',
                });
            },
        });
    };

    const handleRemoveLink = (pub) => {
        Swal.fire({
            title: 'Remover vínculo com compositor?',
            html: `<p class="text-sm text-slate-600">Deseja remover o vínculo da sua editora com <strong>${pub.composer_name}</strong>?</p><p class="text-xs text-slate-500 mt-2">O histórico desse relacionamento ficará registrado com as datas de solicitação, aceite e desvínculo.</p>`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, remover',
            cancelButtonText: 'Cancelar',
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(`/escritorio-virtual/editora/vincular-compositores/${pub.id}`, {
                    preserveScroll: true,
                    onSuccess: () => {
                        Swal.fire({
                            icon: 'success',
                            title: 'Vínculo Removido',
                            text: 'O registro foi arquivado no Histórico de Vínculos.',
                            timer: 2000,
                            showConfirmButton: false,
                        });
                    },
                });
            }
        });
    };

    // Reengajar ou propor novo vínculo para compositor que já foi desvinculado
    const handleReengage = (item) => {
        setData((prev) => ({
            ...prev,
            composer_id: String(item.composer_id),
            default_share: String(item.default_share || 50),
            is_full_catalog: item.is_full_catalog !== false,
            notes: `Nova proposta de vínculo após encerramento em ${item.unlinked_at || ''}`,
        }));
        setComposerSearch('');
        window.scrollTo({ top: 180, behavior: 'smooth' });

        Swal.fire({
            icon: 'info',
            title: 'Compositor Selecionado',
            text: `${item.composer_name} foi preenchido no formulário de envio acima. Ajuste os termos e clique em Solicitar Vínculo.`,
            timer: 3000,
            showConfirmButton: false,
        });
    };

    const getStatusBadge = (status) => {
        if (status === 'accepted') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Autorizado pelo Compositor
                </span>
            );
        }
        if (status === 'pending') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                    Aguardando Autorização
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200">
                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                Recusado
            </span>
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Vincular Compositores"
            headerSubtitle="SOLICITE VÍNCULO COM COMPOSITORES E DEFINA O PERCENTUAL DE EDITORAÇÃO NOS LICENCIAMENTOS"
        >
            <Head title="Vincular Compositores — Editora | Compositor.Top" />

            <div className="space-y-6">
                {flash?.success && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl flex items-center gap-3 text-sm font-semibold">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Ativos</p>
                            <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">{stats.total}</p>
                            <p className="text-xs text-slate-500 mt-0.5">Compositores na lista</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <Users className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Autorizados</p>
                            <p className="text-2xl sm:text-3xl font-black text-emerald-600 mt-1">{stats.accepted}</p>
                            <p className="text-xs text-slate-500 mt-0.5">Compositores ativos</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pendentes</p>
                            <p className="text-2xl sm:text-3xl font-black text-amber-600 mt-1">{stats.pending}</p>
                            <p className="text-xs text-slate-500 mt-0.5">Aguardando resposta</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <Clock className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Catálogo Completo</p>
                            <p className="text-2xl sm:text-3xl font-black text-purple-600 mt-1">{stats.fullCatalog}</p>
                            <p className="text-xs text-slate-500 mt-0.5">Gestão integral (100% obras)</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                            <Layers className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Desvinculados</p>
                            <p className="text-2xl sm:text-3xl font-black text-slate-600 mt-1">{stats.unlinked}</p>
                            <p className="text-xs text-slate-500 mt-0.5">Histórico arquivado</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center">
                            <History className="w-5 h-5" />
                        </div>
                    </div>
                </div>

                {/* Card de Solicitação de Novo Vínculo com Compositor */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <div className="bg-slate-50/70 border-b border-slate-100 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                                <UserPlus className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-base font-extrabold text-slate-900">
                                    Vincular Compositor à Editora Logada
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Ao enviar a solicitação, o compositor é notificado nos 3 canais (Sino, E-mail e Web Push) para autorizar o vínculo e o percentual.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200/80">
                            <Bell className="w-3.5 h-3.5" />
                            <Mail className="w-3.5 h-3.5" />
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>Disparo em 3 Canais</span>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-5">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                            {/* Seleção de Compositor */}
                            <div className="lg:col-span-6 space-y-2">
                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                                    1. Pesquisar e Selecionar Compositor *
                                </label>
                                <div className="relative">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={composerSearch}
                                        onChange={(e) => setComposerSearch(e.target.value)}
                                        placeholder="Filtrar compositor por nome artístico, nome ou e-mail..."
                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-emerald-500 focus:ring-emerald-500 mb-2"
                                    />
                                </div>
                                <select
                                    value={data.composer_id}
                                    onChange={(e) => setData('composer_id', e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 py-2.5 px-3.5 text-sm font-semibold text-slate-800 focus:border-emerald-500 focus:ring-emerald-500"
                                    required
                                >
                                    <option value="">— Selecione um Compositor ({filteredComposersForSelect.length} encontrados) —</option>
                                    {filteredComposersForSelect.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name} — {c.email} ({c.tracks_count} {c.tracks_count === 1 ? 'obra' : 'obras'})
                                        </option>
                                    ))}
                                </select>
                                {errors.composer_id && (
                                    <p className="text-xs text-rose-600 font-semibold">{errors.composer_id}</p>
                                )}
                            </div>

                            {/* Percentual da Editora */}
                            <div className="lg:col-span-3 space-y-2">
                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                                    2. Percentual da Editora (%) *
                                </label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        max="100"
                                        value={data.default_share}
                                        onChange={(e) => setData('default_share', e.target.value)}
                                        className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-300 text-base font-black text-emerald-700 focus:border-emerald-500 focus:ring-emerald-500"
                                        required
                                    />
                                    <Percent className="w-4 h-4 text-emerald-600 absolute right-3.5 top-1/2 -translate-y-1/2" />
                                </div>
                                <p className="text-[11px] text-slate-500 leading-relaxed">
                                    Percentual que a editora receberá nos licenciamentos. Compositor ficará com{' '}
                                    <strong className="text-slate-700">
                                        {Math.max(0, 100 - (parseFloat(data.default_share) || 0)).toFixed(2).replace('.00', '')}%
                                    </strong>.
                                </p>
                                {errors.default_share && (
                                    <p className="text-xs text-rose-600 font-semibold">{errors.default_share}</p>
                                )}
                            </div>

                            {/* Escopo Inicial (Todo o Catálogo ou Obras Específicas) */}
                            <div className="lg:col-span-3 space-y-2">
                                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                                    3. Escopo de Gestão
                                </label>
                                <div className="grid grid-cols-1 gap-2">
                                    <label
                                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                                            data.is_full_catalog
                                                ? 'border-emerald-500 bg-emerald-50/70 text-emerald-900'
                                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="is_full_catalog"
                                            checked={data.is_full_catalog === true}
                                            onChange={() => setData('is_full_catalog', true)}
                                            className="text-emerald-600 focus:ring-emerald-500"
                                        />
                                        <div className="text-xs">
                                            <span className="font-extrabold block">Todo o Catálogo do Compositor</span>
                                            <span className="text-[11px] text-slate-500">Gerenciar todas as obras atuais e futuras</span>
                                        </div>
                                    </label>

                                    <label
                                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                                            !data.is_full_catalog
                                                ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900'
                                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="is_full_catalog"
                                            checked={data.is_full_catalog === false}
                                            onChange={() => setData('is_full_catalog', false)}
                                            className="text-indigo-600 focus:ring-indigo-500"
                                        />
                                        <div className="text-xs">
                                            <span className="font-extrabold block">Vínculo de Obras Específicas</span>
                                            <span className="text-[11px] text-slate-500">Selecionar músicas depois em Vincular Obras</span>
                                        </div>
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* Observações e Botão de Envio */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4 pt-2 border-t border-slate-100">
                            <div className="flex-1">
                                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                                    Mensagem / Observação Contratual para o Compositor (Opcional)
                                </label>
                                <input
                                    type="text"
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="Ex.: Proposta de editoração conforme contrato de administração musical..."
                                    className="w-full rounded-xl border border-slate-200 py-2 px-3.5 text-sm focus:border-emerald-500 focus:ring-emerald-500"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider shadow-sm transition-all cursor-pointer shrink-0"
                            >
                                <Send className="w-4 h-4" />
                                {processing ? 'Enviando Solicitação...' : 'Solicitar Vínculo e Notificar Compositor'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Lista de Compositores Vinculados / Solicitados (Ativos e Pendentes) */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900">
                                Compositores Vinculados e Solicitações Enviadas
                            </h3>
                            <p className="text-xs text-slate-500">
                                Acompanhe o status da autorização de cada compositor e o percentual acordado nos licenciamentos.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={listSearch}
                                    onChange={(e) => setListSearch(e.target.value)}
                                    placeholder="Buscar compositor..."
                                    className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:border-emerald-500 focus:ring-emerald-500"
                                />
                            </div>

                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="rounded-xl border border-slate-200 py-1.5 px-3 text-xs font-bold text-slate-700"
                            >
                                <option value="all">Todos os Status</option>
                                <option value="accepted">Autorizados</option>
                                <option value="pending">Pendentes</option>
                                <option value="rejected">Recusados</option>
                            </select>
                        </div>
                    </div>

                    {filteredLinked.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                                <Users className="w-7 h-7" />
                            </div>
                            <h4 className="text-sm font-extrabold text-slate-700">
                                Nenhum compositor vinculado ainda
                            </h4>
                            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                                Utilize o formulário acima para selecionar um compositor, definir o percentual de editoração e disparar a solicitação de vínculo.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {filteredLinked.map((pub) => (
                                <div
                                    key={pub.id}
                                    className="p-5 hover:bg-slate-50/70 transition-all flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                                >
                                    <div className="flex items-start gap-3.5">
                                        <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 font-black text-base flex items-center justify-center shrink-0 uppercase">
                                            {pub.composer_name ? pub.composer_name.charAt(0) : 'C'}
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="text-sm font-extrabold text-slate-900">
                                                    {pub.composer_name}
                                                </h4>
                                                {getStatusBadge(pub.status)}
                                                {pub.is_full_catalog ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-100 text-purple-800 border border-purple-200">
                                                        <Sparkles className="w-3 h-3" />
                                                        Catálogo Completo
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                                                        <Music className="w-3 h-3" />
                                                        Obras Específicas
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500">
                                                {pub.composer_email}
                                                {pub.created_at && ` • Solicitado em ${pub.created_at}`}
                                                {pub.responded_at && ` • Respondido em ${pub.responded_at}`}
                                            </p>
                                            {pub.notes && (
                                                <p className="text-xs text-slate-600 italic bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60 mt-1">
                                                    "{pub.notes}"
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-4 lg:gap-6">
                                        {/* Percentual */}
                                        <div className="bg-emerald-50 border border-emerald-200/80 px-3.5 py-2 rounded-xl text-center min-w-[120px]">
                                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                                                % da Editora
                                            </p>
                                            <p className="text-base font-black text-emerald-800">
                                                {pub.default_share}%
                                            </p>
                                            <p className="text-[10px] text-emerald-600 font-semibold">
                                                Compositor: {Math.max(0, 100 - Number(pub.default_share || 0))}%
                                            </p>
                                        </div>

                                        {/* Obras Vinculadas */}
                                        <div className="bg-slate-50 border border-slate-200/80 px-3.5 py-2 rounded-xl text-center min-w-[120px]">
                                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                                                Obras Editoradas
                                            </p>
                                            <p className="text-base font-black text-slate-800">
                                                {pub.linked_tracks_count}{' '}
                                                <span className="text-xs font-semibold text-slate-400">
                                                    / {pub.total_composer_tracks}
                                                </span>
                                            </p>
                                            {pub.pending_tracks_count > 0 && (
                                                <p className="text-[10px] text-amber-600 font-bold">
                                                    +{pub.pending_tracks_count} pendente(s)
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <Link
                                                href="/escritorio-virtual/editora/vincular-obras"
                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold text-xs transition-all"
                                            >
                                                <Music className="w-3.5 h-3.5" />
                                                Vincular Obras
                                                <ArrowRight className="w-3.5 h-3.5" />
                                            </Link>

                                            <button
                                                type="button"
                                                onClick={() => handleRemoveLink(pub)}
                                                className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-all cursor-pointer"
                                                title="Remover Vínculo"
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

                {/* NOVO: CARD DE HISTÓRICO DE VÍNCULOS ENCERRADOS / DESVINCULADOS */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-50/60">
                        <div className="flex items-start sm:items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
                                <History className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-base font-extrabold text-slate-900">
                                        Histórico de Vínculos com Compositores
                                    </h3>
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-slate-200 text-slate-800">
                                        {linkHistories.length} {linkHistories.length === 1 ? 'registro' : 'registros'}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Auditoria de relações anteriores: acompanhe a <strong>data da solicitação</strong>, <strong>data do aceite</strong> e <strong>data do desvínculo</strong>.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={historySearch}
                                    onChange={(e) => setHistorySearch(e.target.value)}
                                    placeholder="Buscar no histórico..."
                                    className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-emerald-500 focus:ring-emerald-500"
                                />
                            </div>

                            <select
                                value={historyRoleFilter}
                                onChange={(e) => setHistoryRoleFilter(e.target.value)}
                                className="rounded-xl border border-slate-200 py-1.5 px-3 text-xs font-bold text-slate-700 bg-white"
                            >
                                <option value="all">Todas as Desvinculações</option>
                                <option value="compositor">Pelo Compositor</option>
                                <option value="editora">Pela Editora</option>
                            </select>
                        </div>
                    </div>

                    {filteredHistories.length === 0 ? (
                        <div className="p-10 text-center">
                            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                                <History className="w-6 h-6" />
                            </div>
                            <h4 className="text-sm font-extrabold text-slate-700">
                                {linkHistories.length === 0
                                    ? 'Nenhum histórico de desvínculo registrado'
                                    : 'Nenhum registro encontrado com os filtros selecionados'}
                            </h4>
                            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
                                {linkHistories.length === 0
                                    ? 'Quando um compositor ou a sua editora remover um vínculo, a relação completa será arquivada aqui automaticamente para fins contratuais e de auditoria.'
                                    : 'Tente alterar os termos da busca ou redefinir os filtros.'}
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {filteredHistories.map((item) => (
                                <div
                                    key={`hist-${item.id}`}
                                    className="p-5 hover:bg-slate-50/60 transition-all flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4"
                                >
                                    {/* Informações do Compositor e Badges */}
                                    <div className="flex items-start gap-3.5 flex-1 min-w-[280px]">
                                        <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-600 font-black text-base flex items-center justify-center shrink-0 uppercase border border-slate-200">
                                            {item.composer_name ? item.composer_name.charAt(0) : 'C'}
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h4 className="text-sm font-extrabold text-slate-900">
                                                    {item.composer_name}
                                                </h4>
                                                {item.composer_full_name && item.composer_full_name !== item.composer_name && (
                                                    <span className="text-xs text-slate-400">
                                                        ({item.composer_full_name})
                                                    </span>
                                                )}

                                                {/* Badge de quem realizou o desvínculo */}
                                                {item.unlinked_by_role === 'compositor' ? (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                                                        <UserX className="w-3 h-3 text-rose-600" />
                                                        Desvinculado pelo Compositor
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-300">
                                                        <UserX className="w-3 h-3 text-slate-500" />
                                                        Desvinculado pela Editora
                                                    </span>
                                                )}

                                                {/* Escopo */}
                                                {item.is_full_catalog ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                                                        <Sparkles className="w-2.5 h-2.5" />
                                                        Catálogo Completo
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                                                        <Music className="w-2.5 h-2.5" />
                                                        Obras Específicas
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-xs text-slate-500">
                                                {item.composer_email}
                                                {item.composer_document && ` • Doc: ${item.composer_document}`}
                                            </p>
                                            {item.notes && (
                                                <p className="text-xs text-slate-500 italic mt-0.5">
                                                    Nota: "{item.notes}"
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Linha do Tempo das 3 Datas Críticas */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 border border-slate-200/90 rounded-2xl p-3 text-xs xl:max-w-xl flex-1">
                                        <div className="px-2 py-1">
                                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                1. Data da Solicitação
                                            </span>
                                            <span className="font-extrabold text-slate-800 flex items-center gap-1.5 mt-1">
                                                <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                                <span>{item.requested_at || '—'}</span>
                                            </span>
                                        </div>

                                        <div className="px-2 py-1 border-t sm:border-t-0 sm:border-l border-slate-200/80">
                                            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                2. Data do Aceite
                                            </span>
                                            <span className="font-extrabold text-emerald-700 flex items-center gap-1.5 mt-1">
                                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                <span>{item.accepted_at || 'Não aceito'}</span>
                                            </span>
                                        </div>

                                        <div className="px-2 py-1 border-t sm:border-t-0 sm:border-l border-slate-200/80">
                                            <span className="block text-[10px] font-bold uppercase tracking-wider text-rose-500">
                                                3. Data do Desvínculo
                                            </span>
                                            <span className="font-extrabold text-rose-700 flex items-center gap-1.5 mt-1">
                                                <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                                <span>{item.unlinked_at || '—'}</span>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Percentuais e Ação de Propor Novo Vínculo */}
                                    <div className="flex items-center justify-between xl:justify-end gap-4 shrink-0">
                                        <div className="bg-slate-100/90 border border-slate-200 px-3.5 py-2 rounded-xl text-center min-w-[110px]">
                                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                                                Partilha Acordada
                                            </p>
                                            <p className="text-sm font-black text-slate-800">
                                                {item.default_share}% <span className="text-[10px] font-bold text-slate-400">Editora</span>
                                            </p>
                                            <p className="text-[10px] text-slate-500">
                                                {Math.max(0, 100 - Number(item.default_share || 0))}% Compositor
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleReengage(item)}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-xs transition-all shadow-xs cursor-pointer"
                                            title="Preencher o formulário para propor um novo vínculo a este compositor"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            <span>Propor Novo Vínculo</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

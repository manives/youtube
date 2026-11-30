import React, { useState, useMemo } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    FileText,
    Search,
    CheckCircle2,
    Clock,
    DollarSign,
    Music,
    User,
    Building2,
    Filter,
    RefreshCw,
    AlertCircle,
    Lock,
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function EditoraLicenciamentosIndex({
    auth,
    licenciamentos = [],
    stats = {},
    linkedComposers = [],
    filters = {},
}) {
    const { flash } = usePage().props;
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [composerFilter, setComposerFilter] = useState(filters.composer_id || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [processingKey, setProcessingKey] = useState(null);

    const formatBRL = (val) => {
        const num = Number(val || 0);
        return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    };

    // Filtro reativo local para resposta instantânea ao pesquisar por artista, compositor ou obra
    const filteredLicenciamentos = useMemo(() => {
        return licenciamentos.filter((item) => {
            if (composerFilter && String(item.composer_id) !== String(composerFilter)) {
                return false;
            }
            if (statusFilter === 'settled' && !item.is_settled) {
                return false;
            }
            if (statusFilter === 'pending' && (item.is_settled || item.can_settle === false)) {
                return false;
            }
            if (statusFilter === 'processing' && (item.is_settled || item.can_settle !== false)) {
                return false;
            }
            const q = searchQuery.trim().toLowerCase();
            if (!q) return true;
            return (
                (item.artist_name && item.artist_name.toLowerCase().includes(q)) ||
                (item.composer_name && item.composer_name.toLowerCase().includes(q)) ||
                (item.music_title && item.music_title.toLowerCase().includes(q)) ||
                String(item.payment_id).includes(q)
            );
        });
    }, [licenciamentos, searchQuery, composerFilter, statusFilter]);

    const handleToggleSettlement = (item) => {
        const isSettling = !item.is_settled;

        if (isSettling && item.can_settle === false) {
            Swal.fire({
                title: 'Pagamento em Processamento',
                html: `<div class="text-sm text-slate-600 space-y-2">
                        <p>O recebimento do licenciamento da obra <strong>"${item.music_title}"</strong> ainda está com status <strong>Em Processamento</strong> na carteira do compositor <strong>${item.composer_name}</strong>${item.release_date ? ` (liberação prevista em <strong>${item.release_date}</strong>)` : ''}.</p>
                        <p class="text-xs text-amber-700 font-semibold">Enquanto o valor não estiver liberado para o compositor, não é possível registrar a quitação do repasse à editora.</p>
                       </div>`,
                icon: 'info',
                confirmButtonColor: '#4f46e5',
                confirmButtonText: 'Entendi',
            });
            return;
        }

        Swal.fire({
            title: isSettling ? 'Marcar Obra Licenciada como Quitada?' : 'Reverter Quitação?',
            html: isSettling
                ? `<div class="text-sm text-slate-600 space-y-1">
                    <p>Confirma a quitação do licenciamento da obra <strong>"${item.music_title}"</strong> (Artista: <strong>${item.artist_name}</strong>)?</p>
                    <p class="text-xs text-emerald-700 font-bold mt-2">Um badge verde "Quitado" passará a ser exibido no extrato do compositor ${item.composer_name}.</p>
                   </div>`
                : `<p class="text-sm text-slate-600">Deseja reverter o status de quitação da obra <strong>"${item.music_title}"</strong> para pendente?</p>`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: isSettling ? '#059669' : '#64748b',
            cancelButtonColor: '#94a3b8',
            confirmButtonText: isSettling ? 'Sim, Marcar como Quitada' : 'Sim, Reverter',
            cancelButtonText: 'Cancelar',
        }).then((res) => {
            if (res.isConfirmed) {
                setProcessingKey(item.key);
                router.post(
                    '/escritorio-virtual/editora/licenciamentos/quitar',
                    {
                        payment_id: item.payment_id,
                        music_track_id: item.music_track_id,
                        publisher_id: item.publisher_id,
                        publisher_share: item.publisher_share,
                        gross_amount: item.gross_amount,
                        composer_amount: item.composer_amount,
                        publisher_amount: item.publisher_amount,
                    },
                    {
                        preserveScroll: true,
                        onFinish: () => setProcessingKey(null),
                    }
                );
            }
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Extrato de Licenciamentos da Editora"
            headerSubtitle="PESQUISE POR ARTISTA OU COMPOSITOR, ACOMPANHE OS PERCENTUAIS E MARQUE OBRAS LICENCIADAS COMO QUITADAS"
        >
            <Head title="Extrato de Licenciamentos — Editora | Compositor.Top" />

            <div className="space-y-6">
                {flash?.success && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl flex items-center gap-3 text-sm font-semibold">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {flash?.error && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-2xl flex items-center gap-3 text-sm font-semibold">
                        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                        <span>{flash.error}</span>
                    </div>
                )}

                {/* KPIs do Extrato da Editora */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                    <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Licenciamentos
                        </p>
                        <p className="text-2xl font-black text-slate-900 mt-1">
                            {stats.total_licenciamentos || 0}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Obras licenciadas</p>
                    </div>

                    <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Total Apurado
                        </p>
                        <p className="text-xl font-black text-slate-900 mt-1">
                            {formatBRL(stats.total_bruto)}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            Base líquida dos compositores
                        </p>
                    </div>

                    <div className="bg-white rounded-2xl p-4 border border-indigo-200/80 shadow-sm bg-indigo-50/20">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                            Parte dos Compositores
                        </p>
                        <p className="text-xl font-black text-indigo-900 mt-1">
                            {formatBRL(stats.total_compositor)}
                        </p>
                        <p className="text-[11px] text-indigo-600/80 mt-0.5">Repasse aos titulares</p>
                    </div>

                    <div className="bg-white rounded-2xl p-4 border border-emerald-200/80 shadow-sm bg-emerald-50/30">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                            Parte da Editora
                        </p>
                        <p className="text-xl font-black text-emerald-800 mt-1">
                            {formatBRL(stats.total_editora)}
                        </p>
                        <p className="text-[11px] text-emerald-700/80 mt-0.5">Comissão sobre cota autoral</p>
                    </div>

                    <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Status de Quitação
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase tracking-wider">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                {stats.quitados_count || 0} Quitados
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-black uppercase tracking-wider">
                                <Clock className="w-3.5 h-3.5 text-slate-500" />
                                {stats.pendentes_count || 0} Pend.
                            </span>
                            {(stats.em_processamento_count || 0) > 0 && (
                                <span
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black uppercase tracking-wider"
                                    title="Recebimentos ainda em carência na carteira do compositor"
                                >
                                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                                    {stats.em_processamento_count} Em Proc.
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Barra de Pesquisa por Artista / Compositor / Obra */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-5">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                        <div className="md:col-span-6">
                            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                                Pesquisar por Artista (Intérprete/Comprador), Compositor ou Obra Musical
                            </label>
                            <div className="relative">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Digite o nome do artista que licenciou, compositor ou título da música..."
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-500 focus:ring-emerald-500"
                                />
                            </div>
                        </div>

                        <div className="md:col-span-3">
                            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                                Filtrar por Compositor
                            </label>
                            <select
                                value={composerFilter}
                                onChange={(e) => setComposerFilter(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm font-semibold text-slate-700"
                            >
                                <option value="">Todos os Compositores</option>
                                {linkedComposers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-3">
                            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                                Status de Quitação
                            </label>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm font-semibold text-slate-700"
                            >
                                <option value="all">Todos os Licenciamentos</option>
                                <option value="settled">Somente Quitados</option>
                                <option value="pending">Pendentes de Quitação (Liberados)</option>
                                <option value="processing">Em Processamento (Em Carência)</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Tabela de Licenciamentos */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900">
                                Relação de Obras Licenciadas ({filteredLicenciamentos.length})
                            </h3>
                            <p className="text-xs text-slate-500">
                                Os valores abaixo são calculados exclusivamente sobre a cota autoral líquida do(s) compositor(es) vinculado(s) à editora. A quitação fica disponível assim que o recebimento é liberado na carteira do compositor.
                            </p>
                        </div>
                    </div>

                    {filteredLicenciamentos.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                                <FileText className="w-7 h-7" />
                            </div>
                            <h4 className="text-sm font-extrabold text-slate-700">
                                Nenhum licenciamento encontrado
                            </h4>
                            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                                Quando as obras vinculadas à sua editora forem licenciadas na plataforma, elas aparecerão automaticamente neste extrato com o cálculo dos percentuais.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider">
                                        <th className="py-3.5 px-4">Data</th>
                                        <th className="py-3.5 px-4">Obra Licenciada</th>
                                        <th className="py-3.5 px-4">Artista / Licenciante</th>
                                        <th className="py-3.5 px-4">Compositor</th>
                                        <th className="py-3.5 px-4 text-right">Parte Compositor</th>
                                        <th className="py-3.5 px-4 text-right">Editora Receberá</th>
                                        <th className="py-3.5 px-4 text-center">Status</th>
                                        <th className="py-3.5 px-4 text-right">Ação</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-sm">
                                    {filteredLicenciamentos.map((item) => {
                                        const isLockedProcessing = !item.is_settled && item.can_settle === false;
                                        return (
                                            <tr
                                                key={item.key}
                                                className={`transition-colors ${
                                                    item.is_settled
                                                        ? 'bg-emerald-50/30 hover:bg-emerald-50/60'
                                                        : 'hover:bg-slate-50'
                                                }`}
                                            >
                                                <td className="py-3.5 px-4 text-xs font-semibold text-slate-500 whitespace-nowrap">
                                                    {item.date}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <p className="font-extrabold text-slate-900">
                                                        {item.music_title}
                                                    </p>
                                                    <span className="text-[11px] text-slate-500">
                                                        {item.license_type} • Pedido #{item.payment_id}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                                                        <User className="w-3.5 h-3.5 text-indigo-600" />
                                                        {item.artist_name}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <p className="font-semibold text-slate-800">
                                                        {item.composer_name}
                                                    </p>
                                                    {item.author_share > 0 && (
                                                        <span className="inline-block mt-0.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                                                            {Number(item.author_share).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% da obra
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    <p className="font-extrabold text-indigo-700">
                                                        {formatBRL(item.composer_amount)}
                                                    </p>
                                                    <span className="text-[10px] font-bold text-indigo-500">
                                                        ({item.composer_share}%)
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    <p className="font-extrabold text-emerald-700">
                                                        {formatBRL(item.publisher_amount)}
                                                    </p>
                                                    <span className="text-[10px] font-bold text-emerald-600">
                                                        ({item.publisher_share}%)
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                    {item.is_settled ? (
                                                        <div className="inline-flex flex-col items-center">
                                                            <span style={{ padding: '5px 12px' }} className="inline-flex items-center gap-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                                Quitada
                                                            </span>
                                                            {item.settled_at && (
                                                                <span className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                                                                    {item.settled_at}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : isLockedProcessing ? (
                                                        <div className="inline-flex flex-col items-center">
                                                            <span style={{ padding: '5px 12px' }} className="inline-flex items-center gap-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                                                                <Clock className="w-3.5 h-3.5 text-amber-600" />
                                                                Em Processamento
                                                            </span>
                                                            {item.release_date && (
                                                                <span className="text-[10px] text-amber-600 font-bold mt-0.5">
                                                                    Liberação: {item.release_date}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span style={{ padding: '5px 12px' }} className="inline-flex items-center gap-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                                                            <Clock className="w-3.5 h-3.5 text-slate-500" />
                                                            Pendente
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    {isLockedProcessing ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleSettlement(item)}
                                                            title={`Transação em processamento na carteira do compositor (liberação em ${item.release_date || 'carência'}). A quitação só pode ser realizada após a liberação.`}
                                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                                                        >
                                                            <Lock className="w-3.5 h-3.5" />
                                                            Aguardando Liberação
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={processingKey === item.key}
                                                            onClick={() => handleToggleSettlement(item)}
                                                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                                                                item.is_settled
                                                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                                                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                                                            }`}
                                                        >
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                            {processingKey === item.key
                                                                ? 'Salvando...'
                                                                : item.is_settled
                                                                ? 'Reverter Quitação'
                                                                : 'Marcar como Quitada'}
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

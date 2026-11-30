import React, { useState, useMemo } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import {
    Calendar,
    Search,
    Filter,
    FileText,
    Eye,
    Download,
    Printer,
    DollarSign,
    Users,
    Layers,
    Percent,
    Building2,
    X,
    CheckCircle2,
    Music,
    Sparkles,
} from 'lucide-react';

export default function EditoraExtratosIndex({
    auth,
    statements = [],
    composersFilter = [],
    stats = {},
}) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedComposer, setSelectedComposer] = useState('all');

    // Modais
    const [viewingStatement, setViewingStatement] = useState(null);
    const [viewingTimbrado, setViewingTimbrado] = useState(null);
    const [pdfLoading, setPdfLoading] = useState(false);

    // Filtragem em tempo real
    const filteredStatements = useMemo(() => {
        return statements.filter((st) => {
            // Filtro por compositor
            if (selectedComposer !== 'all' && String(st.composer_id) !== String(selectedComposer)) {
                return false;
            }

            // Filtro por texto
            if (!searchQuery.trim()) return true;
            const q = searchQuery.trim().toLowerCase();
            const composerName = (st.composer_name || '').toLowerCase();
            const composerFullName = (st.composer_full_name || '').toLowerCase();
            const composerEmail = (st.composer_email || '').toLowerCase();
            const code = (st.statement_code || '').toLowerCase();

            return (
                composerName.includes(q) ||
                composerFullName.includes(q) ||
                composerEmail.includes(q) ||
                code.includes(q)
            );
        });
    }, [statements, searchQuery, selectedComposer]);

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Extrato"
            headerSubtitle="ACOMPANHE OS RELATÓRIOS PERIÓDICOS OFICIAIS DE EDITORAMENTO, LICENÇAS E PARTILHAS CONTRATUAIS"
        >
            <Head title="Extrato — Financeiro da Editora | Compositor.Top" />

            <div className="space-y-6">
                {/* KPI Cards Superiores */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total de Extratos</p>
                            <p className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">{stats.total_statements || 0}</p>
                            <p className="text-xs text-slate-500 mt-0.5">Emitidos no período</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <FileText className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cota Autoral</p>
                            <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                                R$ {(stats.total_gross || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">Base dos compositores</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <DollarSign className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Meu Faturamento</p>
                            <p className="text-xl sm:text-2xl font-black text-indigo-700 mt-1">
                                R$ {(stats.total_publisher_amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                            <p className="text-xs text-indigo-500 font-semibold mt-0.5">Fatia da Editora</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                            <Building2 className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Repasse Compositor</p>
                            <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
                                R$ {(stats.total_composer_amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </p>
                            <p className="text-xs text-emerald-600 font-semibold mt-0.5">Fatia dos Titulares</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <Users className="w-5 h-5" />
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Compositores</p>
                            <p className="text-2xl sm:text-3xl font-black text-purple-600 mt-1">{stats.total_composers || 0}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{stats.total_licenses || 0} licenças totais</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                            <Layers className="w-5 h-5" />
                        </div>
                    </div>
                </div>

                {/* Bloco de Busca, Filtros e Tabela de Extratos */}
                <div className="space-y-4">
                    {/* Barra de Busca e Filtro por Compositor */}
                    <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm">
                        <div className="relative w-full sm:w-96">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Buscar por compositor, e-mail, código..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <Filter className="w-4 h-4 text-slate-400" />
                            <select
                                value={selectedComposer}
                                onChange={(e) => setSelectedComposer(e.target.value)}
                                className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none w-full sm:w-auto"
                            >
                                <option value="all">Todos os Compositores ({composersFilter.length})</option>
                                {composersFilter.map((comp) => (
                                    <option key={comp.id} value={comp.id}>
                                        {comp.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Tabela de Extratos */}
                    {filteredStatements.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center shadow-sm">
                            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-300">
                                <FileText className="w-8 h-8" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-700 mb-1">
                                {statements.length === 0 ? 'Nenhum extrato gerado ainda' : 'Nenhum extrato encontrado com os filtros selecionados'}
                            </h3>
                            <p className="text-sm text-slate-500 max-w-md mx-auto">
                                {statements.length === 0
                                    ? 'Assim que os extratos periódicos oficiais forem emitidos pelo sistema ou enviados aos compositores, eles aparecerão aqui com todos os detalhes de partilha e auditoria.'
                                    : 'Tente alterar os termos de busca ou remover o filtro por compositor.'}
                            </p>
                        </div>
                    ) : (
                        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100 text-[11px]">
                                            <th className="py-3.5 px-4 whitespace-nowrap">Compositor & Identificador</th>
                                            <th className="py-3.5 px-4 whitespace-nowrap">Período de Apuração</th>
                                            <th className="py-3.5 px-4 text-center whitespace-nowrap">Obras</th>
                                            <th className="py-3.5 px-4 text-center whitespace-nowrap">Licenças</th>
                                            <th className="py-3.5 px-4 text-center whitespace-nowrap">Aditivos</th>
                                            <th className="py-3.5 px-4 text-center whitespace-nowrap bg-indigo-50/40 text-indigo-700">Meu Percentual</th>
                                            <th className="py-3.5 px-4 text-center whitespace-nowrap bg-emerald-50/40 text-emerald-700">Perc. Comp.</th>
                                            <th className="py-3.5 px-4 text-center whitespace-nowrap">Status de Envio</th>
                                            <th className="py-3.5 px-4 text-center whitespace-nowrap">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredStatements.map((st) => (
                                            <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                                                {/* Compositor & Identificador */}
                                                <td className="py-3.5 px-4 font-bold text-slate-800">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-slate-900 font-extrabold whitespace-nowrap">{st.composer_name}</span>
                                                        <span className="text-[10px] text-indigo-700 bg-indigo-50 font-bold px-2 py-0.5 rounded-full border border-indigo-100 whitespace-nowrap">
                                                            {st.frequency_label}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[11px] font-normal text-slate-500 whitespace-nowrap">{st.composer_email}</span>
                                                        <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded whitespace-nowrap">
                                                            #{st.statement_code}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Período de Apuração */}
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

                                                {/* Obras */}
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                    <span className="font-black text-slate-800 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg">
                                                        {st.total_tracks}
                                                    </span>
                                                </td>

                                                {/* Licenças */}
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 whitespace-nowrap shadow-xs">
                                                        <span className="font-extrabold">{st.total_licenses}</span>
                                                        <span className="text-[11px] font-medium">{st.total_licenses === 1 ? 'licença' : 'licenças'}</span>
                                                    </span>
                                                </td>

                                                {/* Aditivos */}
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-purple-50 text-purple-700 border border-purple-200/70 whitespace-nowrap shadow-xs">
                                                        <span className="font-extrabold">{st.total_addendums}</span>
                                                        <span className="text-[11px] font-medium">{st.total_addendums === 1 ? 'aditivo' : 'aditivos'}</span>
                                                    </span>
                                                </td>

                                                {/* Meu Percentual (Editora) */}
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap bg-indigo-50/30">
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-black bg-indigo-100/80 text-indigo-800 border border-indigo-200 shadow-2xs">
                                                        <Percent className="w-3 h-3 text-indigo-600" />
                                                        {st.publisher_share}%
                                                    </span>
                                                    <span className="block text-[11px] font-extrabold text-indigo-700 mt-1">
                                                        R$ {st.publisher_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                    </span>
                                                </td>

                                                {/* Perc. Comp. (Compositor) */}
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap bg-emerald-50/30">
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-black bg-emerald-100/80 text-emerald-800 border border-emerald-200 shadow-2xs">
                                                        <Percent className="w-3 h-3 text-emerald-600" />
                                                        {st.composer_share}%
                                                    </span>
                                                    <span className="block text-[11px] font-extrabold text-emerald-700 mt-1">
                                                        R$ {st.composer_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                    </span>
                                                </td>

                                                {/* Status de Envio */}
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 whitespace-nowrap shadow-xs">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                                        Enviado por E-mail
                                                    </span>
                                                    <span className="block text-[10px] text-slate-400 mt-1 font-medium whitespace-nowrap">
                                                        {st.sent_at}
                                                    </span>
                                                </td>

                                                {/* Ações (Sem o botão enviar) */}
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        {/* Ver Extrato Timbrado Oficial */}
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setPdfLoading(true);
                                                                setViewingTimbrado(st);
                                                            }}
                                                            className="w-8 h-8 rounded-xl flex items-center justify-center text-emerald-700 bg-emerald-50 hover:bg-emerald-100 hover:scale-105 active:scale-95 border border-emerald-200/60 shadow-xs transition-all cursor-pointer"
                                                            title="Ver Extrato Oficial (Timbrado)"
                                                        >
                                                            <FileText className="w-4 h-4" />
                                                        </button>

                                                        {/* Detalhes do Extrato */}
                                                        <button
                                                            type="button"
                                                            onClick={() => setViewingStatement(st)}
                                                            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-700 bg-slate-100 hover:bg-slate-200 hover:scale-105 active:scale-95 border border-slate-200 shadow-xs transition-all cursor-pointer"
                                                            title="Detalhes do Extrato"
                                                        >
                                                            <Eye className="w-4 h-4" />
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

                {/* MODAL: Visualizar Detalhes do Extrato */}
                {viewingStatement && (
                    <div className="fixed inset-0 z-[20000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                        <div className="bg-white rounded-[32px] shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
                            <ModalHeader
                                title="Extrato de Editoramento"
                                subtitle={`Compositor: ${viewingStatement.composer_name} • Período ${viewingStatement.period_start} a ${viewingStatement.period_end}`}
                                icon="fas fa-file-invoice-dollar"
                                iconBgColor="bg-indigo-50"
                                iconTextColor="text-indigo-600"
                                iconBorderColor="border-indigo-100/60"
                                onClose={() => setViewingStatement(null)}
                            />

                            <div className="p-6 overflow-y-auto space-y-4 text-xs">
                                {/* Resumo de Valores e Fatias */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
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
                                        <span className="text-amber-600 text-[10px] uppercase font-bold block">Cota Autoral</span>
                                        <strong className="text-xs font-black text-amber-800">
                                            R$ {viewingStatement.total_gross_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </strong>
                                    </div>
                                </div>

                                {/* Partilha Contratual */}
                                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                                    <div className="bg-white p-3 rounded-xl border border-indigo-100 text-center">
                                        <span className="text-[10px] font-black uppercase text-indigo-400 block">Minha Participação ({viewingStatement.publisher_share}%)</span>
                                        <strong className="text-sm font-black text-indigo-700 mt-1 block">
                                            R$ {viewingStatement.publisher_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </strong>
                                    </div>
                                    <div className="bg-white p-3 rounded-xl border border-emerald-100 text-center">
                                        <span className="text-[10px] font-black uppercase text-emerald-500 block">Compositor ({viewingStatement.composer_share}%)</span>
                                        <strong className="text-sm font-black text-emerald-700 mt-1 block">
                                            R$ {viewingStatement.composer_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </strong>
                                    </div>
                                </div>

                                {/* Licenças Comerciais Emitidas */}
                                <div>
                                    <h4 className="font-bold text-slate-800 uppercase text-[11px] mb-2 border-b pb-1">
                                        Licenças Comerciais no Período
                                    </h4>
                                    {viewingStatement.statement_payload?.licenses?.length > 0 ? (
                                        <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                                            {viewingStatement.statement_payload.licenses.map((lic, idx) => (
                                                <div key={idx} className="p-2.5 flex items-center justify-between text-slate-700">
                                                    <div>
                                                        <strong>{lic.music_title}</strong>
                                                        <span className="block text-[10px] text-slate-400">
                                                            {lic.artist_name} • {lic.license_type}
                                                            {lic.author_share ? ` • ${Number(lic.author_share).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% da obra` : ''}
                                                        </span>
                                                    </div>
                                                    <div className="text-right">
                                                        <strong className="text-emerald-700">
                                                            Editora: R$ {Number(lic.publisher_amount ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                        </strong>
                                                        <span className="block text-[10px] text-slate-500">
                                                            Cota: R$ {Number(lic.price ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} • {lic.is_settled ? 'Quitado' : (lic.financial_status === 'EM_PROCESSAMENTO' ? 'Em Processamento' : 'Em Aberto')}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-slate-400 italic">Nenhuma licença comercial emitida neste período.</p>
                                    )}
                                </div>

                                {/* Obras Vinculadas */}
                                <div>
                                    <h4 className="font-bold text-slate-800 uppercase text-[11px] mb-2 border-b pb-1">
                                        Obras Vinculadas no Período ({viewingStatement.statement_payload?.tracks?.length || 0})
                                    </h4>
                                    {viewingStatement.statement_payload?.tracks?.length > 0 ? (
                                        <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                                            {viewingStatement.statement_payload.tracks.map((trk, idx) => (
                                                <div key={idx} className="p-2.5 flex items-center justify-between text-slate-700">
                                                    <div className="flex items-center gap-2">
                                                        <Music className="w-3.5 h-3.5 text-slate-400" />
                                                        <div>
                                                            <strong className="text-slate-800">{trk.title}</strong>
                                                            <span className="block text-[10px] text-slate-400">{trk.genre} • Vinculada em {trk.assigned_at}</span>
                                                        </div>
                                                    </div>
                                                    <span className="font-bold text-indigo-600">{trk.share}%</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-slate-400 italic">Nenhuma obra vinculada listada.</p>
                                    )}
                                </div>
                            </div>

                            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const current = viewingStatement;
                                        setViewingStatement(null);
                                        setPdfLoading(true);
                                        setViewingTimbrado(current);
                                    }}
                                    className="px-4 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl cursor-pointer flex items-center gap-1.5"
                                >
                                    <FileText className="w-4 h-4" />
                                    Ver Extrato Timbrado
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setViewingStatement(null)}
                                    className="px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer"
                                >
                                    Fechar
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* MODAL: Visualizar Extrato Oficial Timbrado (PDF) */}
                {viewingTimbrado && (
                    <div className="fixed inset-0 z-[20000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6" onClick={() => setViewingTimbrado(null)}>
                        <div className="bg-white rounded-[32px] shadow-2xl max-w-5xl w-full h-[92vh] flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                            <ModalHeader
                                title="Extrato Oficial de Editoramento"
                                subtitle={`Compositor: ${viewingTimbrado.composer_name} • #${viewingTimbrado.statement_code} • Período ${viewingTimbrado.period_start} a ${viewingTimbrado.period_end}`}
                                icon="fas fa-file-invoice-dollar"
                                iconBgColor="bg-emerald-50"
                                iconTextColor="text-emerald-600"
                                iconBorderColor="border-emerald-100/60"
                                onClose={() => setViewingTimbrado(null)}
                            >
                                <div className="flex items-center gap-2 ml-auto mr-3">
                                    <a
                                        href={route('editora.extratos.pdf', { statement: viewingTimbrado.id, download: 1 })}
                                        download
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-sm cursor-pointer"
                                        title="Baixar arquivo PDF automaticamente"
                                    >
                                        <Download className="w-3.5 h-3.5" /> Baixar PDF
                                    </a>
                                    <a
                                        href={route('editora.extratos.pdf', { statement: viewingTimbrado.id, inline: 1 })}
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
                                    src={route('editora.extratos.pdf', { statement: viewingTimbrado.id, inline: 1 })}
                                    onLoad={() => setPdfLoading(false)}
                                    className="w-full h-full rounded-2xl bg-white border border-slate-200 shadow-inner"
                                    title="Extrato Oficial de Editoramento"
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}

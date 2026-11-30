import React, { useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/DashboardV2/Pagination';

export default function Extrato({ user, extrato, stats, filters }) {
    const { auth } = usePage().props;
    
    // Filter states
    const [searchValues, setSearchValues] = useState({
        start_date: filters?.start_date || '',
        end_date: filters?.end_date || '',
        music_title: filters?.music_title || '',
        license_id: filters?.license_id || '',
        transaction_id: filters?.transaction_id || '',
        status: filters?.status || '',
        payment_method: filters?.payment_method || '',
        license_type: filters?.license_type || '',
    });

    const [isFilterExpanded, setIsFilterExpanded] = useState(true);

    const handleFilterChange = (e) => {
        setSearchValues({ ...searchValues, [e.target.name]: e.target.value });
    };

    const applyFilters = (e) => {
        e?.preventDefault();
        router.get('/escritorio-virtual/licenciamentos/extrato', searchValues, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const clearFilters = () => {
        setSearchValues({
            start_date: '',
            end_date: '',
            music_title: '',
            license_id: '',
            transaction_id: '',
            status: '',
            payment_method: '',
            license_type: '',
        });
        router.get('/escritorio-virtual/licenciamentos/extrato', {}, { preserveState: true });
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
    };

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Extrato de Licenciamentos"
            headerSubtitle="Acompanhe suas compras, licenças adquiridas, contratos gerados e arquivos disponibilizados."
        >
            <Head title="Extrato de Licenciamentos" />

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-2 mb-6">
                <div className="bg-white rounded-[24px] p-6 border-2 border-slate-100 flex items-center gap-5">
                    <div className="w-14 h-14 rounded-[20px] bg-purple-50 flex flex-shrink-0 items-center justify-center border border-purple-100">
                        <i className="fas fa-clipboard-list text-2xl text-purple-600"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Licenças Adquiridas</p>
                        <h3 className="text-2xl font-black text-slate-800 leading-none">{stats?.licencas_adquiridas || 0}</h3>
                        <p className="text-[10px] text-slate-400 font-bold mt-1.5">Licenças compradas no período</p>
                    </div>
                </div>

                <div className="bg-white rounded-[24px] p-6 border-2 border-slate-100 flex items-center gap-5">
                    <div className="w-14 h-14 rounded-[20px] bg-emerald-50 flex flex-shrink-0 items-center justify-center border border-emerald-100">
                        <i className="fas fa-dollar-sign text-2xl text-emerald-600"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Valor Investido</p>
                        <h3 className="text-2xl font-black text-emerald-600 leading-none">{formatCurrency(stats?.valor_investido)}</h3>
                        <p className="text-[10px] text-slate-400 font-bold mt-1.5">Total gasto em licenciamento</p>
                    </div>
                </div>

                <div className="bg-white rounded-[24px] p-6 border-2 border-slate-100 flex items-center gap-5">
                    <div className="w-14 h-14 rounded-[20px] bg-orange-50 flex flex-shrink-0 items-center justify-center border border-orange-100">
                        <i className="fas fa-file-signature text-2xl text-orange-600"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Contratos Gerados</p>
                        <h3 className="text-2xl font-black text-slate-800 leading-none">{stats?.contratos_gerados || 0}</h3>
                        <p className="text-[10px] text-slate-400 font-bold mt-1.5">Instrumentos contratuais emitidos</p>
                    </div>
                </div>

                <div className="bg-white rounded-[24px] p-6 border-2 border-slate-100 flex items-center gap-5">
                    <div className="w-14 h-14 rounded-[20px] bg-blue-50 flex flex-shrink-0 items-center justify-center border border-blue-100">
                        <i className="fas fa-cloud-download-alt text-2xl text-blue-600"></i>
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Arquivos Disponíveis</p>
                        <h3 className="text-2xl font-black text-slate-800 leading-none">{stats?.arquivos_disponiveis || 0}</h3>
                        <p className="text-[10px] text-slate-400 font-bold mt-1.5">Pré-guias, playbacks e guias</p>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-[24px] border-2 border-slate-100 mb-8 overflow-hidden">
                <div 
                    className="flex items-center justify-between p-5 cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors border-b-2 border-slate-100"
                    onClick={() => setIsFilterExpanded(!isFilterExpanded)}
                >
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-800 flex items-center gap-2">
                        <i className="fas fa-filter text-indigo-500"></i> Filtros de Busca
                    </h3>
                    <i className={`fas fa-chevron-down text-slate-400 transition-transform ${isFilterExpanded ? 'rotate-180' : ''}`}></i>
                </div>
                
                {isFilterExpanded && (
                    <form onSubmit={applyFilters} className="p-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">De:</label>
                                <div className="relative">
                                    <i className="far fa-calendar-alt absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                                    <input 
                                        type="date" 
                                        name="start_date"
                                        value={searchValues.start_date}
                                        onChange={handleFilterChange}
                                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    />
                                </div>
                            </div>
                            
                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Até:</label>
                                <div className="relative">
                                    <i className="far fa-calendar-alt absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                                    <input 
                                        type="date" 
                                        name="end_date"
                                        value={searchValues.end_date}
                                        onChange={handleFilterChange}
                                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Música:</label>
                                <div className="relative">
                                    <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"></i>
                                    <input 
                                        type="text" 
                                        name="music_title"
                                        placeholder="Nome da música..."
                                        value={searchValues.music_title}
                                        onChange={handleFilterChange}
                                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Código da Licença:</label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        name="license_id"
                                        placeholder="Ex: LIC-00125"
                                        value={searchValues.license_id}
                                        onChange={handleFilterChange}
                                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Tipo de Licença:</label>
                                <select 
                                    name="license_type"
                                    value={searchValues.license_type}
                                    onChange={handleFilterChange}
                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all appearance-none cursor-pointer"
                                >
                                    <option value="">Todas</option>
                                    <option value="simples">Simples</option>
                                    <option value="exclusiva">Exclusiva</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Status:</label>
                                <select 
                                    name="status"
                                    value={searchValues.status}
                                    onChange={handleFilterChange}
                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all appearance-none cursor-pointer"
                                >
                                    <option value="">Todos</option>
                                    <option value="Ativa">Ativa</option>
                                    <option value="Concluída">Concluída</option>
                                    <option value="Expirada">Expirada</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Meio de Pagamento:</label>
                                <select 
                                    name="payment_method"
                                    value={searchValues.payment_method}
                                    onChange={handleFilterChange}
                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all appearance-none cursor-pointer"
                                >
                                    <option value="">Todos</option>
                                    <option value="PIX">PIX</option>
                                    <option value="CREDIT_CARD">Cartão de Crédito</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">ID da Operação:</label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        name="transaction_id"
                                        placeholder="Ex: OP-000123"
                                        value={searchValues.transaction_id}
                                        onChange={handleFilterChange}
                                        className="w-full px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 text-sm font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between mt-6 pt-6 border-t-2 border-slate-50">
                            <button 
                                type="button" 
                                onClick={clearFilters}
                                className="px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100 transition-colors"
                            >
                                Limpar filtros
                            </button>
                            <button 
                                type="submit"
                                className="px-8 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-600/30 transition-all transform hover:-translate-y-0.5 flex items-center gap-2"
                            >
                                <i className="fas fa-search"></i> Filtrar
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {/* History Table */}
            <div className="bg-white rounded-[24px] border-2 border-slate-100 overflow-hidden">
                <div className="p-5 border-b-2 border-slate-100 bg-slate-50">
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-800 flex items-center gap-2">
                        <i className="fas fa-history text-slate-400"></i> Histórico de Licenças
                    </h3>
                </div>

                <div className="w-full max-w-full overflow-x-auto min-w-0 touch-pan-x scrollbar-thin scrollbar-thumb-slate-200">
                    <div className="sm:hidden px-4 py-2 bg-indigo-50/70 border-b border-indigo-100 text-[10px] font-bold text-indigo-600 flex items-center justify-between">
                        <span><i className="fas fa-arrows-left-right mr-1.5 text-indigo-500"></i> Deslize para os lados para ver todos os detalhes</span>
                        <i className="fas fa-chevron-right text-indigo-400 text-[10px]"></i>
                    </div>
                    <table className="w-full text-left border-collapse min-w-[750px]">
                        <thead>
                            <tr>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b-2 border-slate-100 whitespace-nowrap w-[100px]">Data</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b-2 border-slate-100 min-w-[200px]">Música</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b-2 border-slate-100 w-[180px]">Licença</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b-2 border-slate-100 w-[140px]">Tipo da Licença</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b-2 border-slate-100 whitespace-nowrap w-[120px]">Valor Pago</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b-2 border-slate-100 whitespace-nowrap">Status</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b-2 border-slate-100 whitespace-nowrap text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-slate-50">
                            {extrato?.data?.length > 0 ? (
                                extrato.data.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                                        <td className="px-6 py-4 text-xs font-bold text-slate-700 whitespace-nowrap">{item.data}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                                                    {item.cover ? (
                                                        <img src={item.cover} alt="Capa" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <i className="fas fa-music text-slate-300"></i>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-black text-slate-800 truncate leading-tight" title={item.musica}>
                                                        {item.musica}
                                                    </p>
                                                    <p className="text-[10px] font-bold text-slate-400 truncate mt-0.5">
                                                        Licenciamento
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 align-middle">
                                            <p className="text-xs font-black text-slate-800 leading-tight max-w-[180px] truncate" title={item.licenca}>{item.licenca}</p>
                                            <p className="text-[9px] font-bold text-slate-400 mt-0.5 max-w-[180px] truncate" title={item.order_id}>{item.order_id}</p>
                                        </td>
                                        <td className="px-6 py-4 align-middle">
                                            <p className="text-xs font-bold text-slate-700 leading-tight max-w-[140px]">{item.tipo_licenca}</p>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-xs font-black text-slate-800">{formatCurrency(item.valor_pago)}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                                                item.status_color === 'success' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                                                item.status_color === 'warning' ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                                                item.status_color === 'danger' ? 'bg-rose-100 text-rose-700 border border-rose-200' :
                                                'bg-blue-100 text-blue-700 border border-blue-200'
                                            }`}>
                                                <div className={`w-1.5 h-1.5 rounded-full ${
                                                    item.status_color === 'success' ? 'bg-emerald-500' :
                                                    item.status_color === 'warning' ? 'bg-amber-500' :
                                                    item.status_color === 'danger' ? 'bg-rose-500' :
                                                    'bg-blue-500'
                                                }`}></div>
                                                {item.status_label}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                            <Link
                                                href={item.parent_payment_id ? `/escritorio-virtual/licenciamentos/${item.parent_payment_id}?open_aditivo=${item.id}` : `/escritorio-virtual/licenciamentos/${item.id}`}
                                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white border border-indigo-100 hover:border-indigo-600 transition-all group"
                                            >
                                                <i className="fas fa-eye group-hover:animate-pulse"></i> Detalhes
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="7" className="px-6 py-16 text-center">
                                        <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-4 border border-slate-100">
                                            <i className="fas fa-file-invoice text-2xl text-slate-300"></i>
                                        </div>
                                        <p className="text-sm font-black text-slate-800">Nenhum histórico encontrado</p>
                                        <p className="text-xs font-bold text-slate-400 mt-1 max-w-sm mx-auto">
                                            Ajuste os filtros ou aguarde novas licenças para ver o extrato atualizado.
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {extrato?.last_page > 1 && (
                    <div className="p-5 border-t-2 border-slate-100 bg-slate-50/50">
                        <Pagination 
                            data={extrato} 
                            filters={searchValues} 
                            routeName="escritorio-virtual.licenciamentos.extrato" 
                        />
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}

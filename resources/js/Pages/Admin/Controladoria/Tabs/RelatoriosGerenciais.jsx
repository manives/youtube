import React, { useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

export default function RelatoriosGerenciais({ metrics, period: globalPeriod }) {
    if (!metrics) return null;

    const [viewingPdf, setViewingPdf] = useState(null);
    const [loadingReport, setLoadingReport] = useState(null); // { id, type: 'pdf' | 'excel' }

    // Filtros de Extração locais
    const [filterPeriod, setFilterPeriod] = useState(globalPeriod || 'all');
    const [filterProduct, setFilterProduct] = useState('Todos');
    const [filterGateway, setFilterGateway] = useState('Todos Consolidado');

    const relatorios = [
        { id: 1, name: 'Demonstrativo Financeiro Consolidado', icon: 'fas fa-file-invoice-dollar', desc: 'DRE, Fluxo de Caixa e Balanço Patrimonial resumido.' },
        { id: 2, name: 'Relatório de Saúde Financeira', icon: 'fas fa-heartbeat', desc: 'Análise de margens, EBITDA e KPIs operacionais.' },
        { id: 3, name: 'Extrato de Reservas e Liquidez', icon: 'fas fa-piggy-bank', desc: 'Posição de caixa, fundos de chargeback e provisões.' },
        { id: 4, name: 'Rentabilidade por Produto/Autor', icon: 'fas fa-chart-pie', desc: 'Receita detalhada e margens segmentadas.' },
        { id: 5, name: 'Auditoria de Repasses (Resumo)', icon: 'fas fa-search-dollar', desc: 'Consolidação das regras aplicadas no período.' },
        { id: 6, name: 'Projeções e Cenários (D+180)', icon: 'fas fa-project-diagram', desc: 'Relatório preditivo de fluxo de caixa.' },
    ];

    const handleExportPdf = async (rel) => {
        setLoadingReport({ id: rel.id, type: 'pdf' });
        try {
            const response = await axios.post(route('admin.controladoria.export-pdf'), {
                report_id: rel.id,
                period: filterPeriod,
                product: filterProduct,
                gateway: filterGateway,
            }, {
                responseType: 'blob'
            });

            const blob = new Blob([response.data], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            setViewingPdf({ url: url, title: rel.name });
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Erro ao gerar PDF',
                text: 'Não foi possível compilar o relatório em PDF. Tente novamente.',
            });
        } finally {
            setLoadingReport(null);
        }
    };

    const handleExportExcel = async (rel) => {
        setLoadingReport({ id: rel.id, type: 'excel' });
        try {
            const response = await axios.post(route('admin.controladoria.export-excel'), {
                report_id: rel.id,
                period: filterPeriod,
                product: filterProduct,
                gateway: filterGateway,
            }, {
                responseType: 'blob'
            });

            const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${rel.name.replace(/ /g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            Swal.fire({
                icon: 'success',
                title: 'Download Concluído',
                text: `O arquivo ${rel.name}.csv foi baixado com sucesso.`,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 3000
            });
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Erro ao exportar Excel',
                text: 'Não foi possível gerar a planilha Excel. Tente novamente.',
            });
        } finally {
            setLoadingReport(null);
        }
    };

    const handleApplyFilters = () => {
        Swal.fire({
            icon: 'info',
            title: 'Filtros Atualizados',
            text: 'Os parâmetros foram aplicados para as próximas emissões de relatórios.',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2500
        });
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-[30px] p-8 shadow-sm border border-slate-100">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h3 className="text-xl font-black text-slate-800">Relatórios Gerenciais</h3>
                        <p className="text-slate-500 font-medium">Geração de documentos consolidados para Diretoria e Conselho.</p>
                    </div>
                </div>

                {/* Filtros de Extração */}
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 mb-8">
                    <h4 className="font-bold text-slate-800 mb-4 text-sm uppercase tracking-wider">Filtros de Extração</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Período</label>
                            <select 
                                value={filterPeriod}
                                onChange={(e) => setFilterPeriod(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white cursor-pointer"
                            >
                                <option value="all">Todo Histórico</option>
                                <option value="month">Este Mês</option>
                                <option value="quarter">Último Trimestre</option>
                                <option value="year">Este Ano (YTD)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Produto / Serviço</label>
                            <select 
                                value={filterProduct}
                                onChange={(e) => setFilterProduct(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white cursor-pointer"
                            >
                                <option value="Todos">Todos</option>
                                <option value="Licenciamentos">Licenciamentos</option>
                                <option value="Hitmaker (IA)">Hitmaker (IA)</option>
                                <option value="Direitos Autorais">Direitos Autorais</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Gateway</label>
                            <select 
                                value={filterGateway}
                                onChange={(e) => setFilterGateway(e.target.value)}
                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white cursor-pointer"
                            >
                                <option value="Todos Consolidado">Todos Consolidado</option>
                                <option value="PagBank">PagBank</option>
                                <option value="Stripe">Stripe</option>
                            </select>
                        </div>
                        <div className="flex items-end">
                            <button 
                                onClick={handleApplyFilters}
                                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3.5 px-5 rounded-2xl transition-colors flex items-center justify-center gap-2"
                            >
                                <i className="fas fa-filter text-xs"></i>
                                Aplicar Filtros
                            </button>
                        </div>
                    </div>
                </div>

                {/* Lista de Relatórios */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {relatorios.map((rel) => {
                        const isPdfLoading = loadingReport?.id === rel.id && loadingReport?.type === 'pdf';
                        const isExcelLoading = loadingReport?.id === rel.id && loadingReport?.type === 'excel';

                        return (
                            <div key={rel.id} className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-indigo-300 hover:shadow-lg transition-all group flex flex-col justify-between">
                                <div>
                                    <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center text-xl mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                                        <i className={rel.icon}></i>
                                    </div>
                                    <h4 className="font-black text-slate-800 mb-2">{rel.name}</h4>
                                    <p className="text-sm text-slate-500 font-medium mb-6 min-h-[40px]">{rel.desc}</p>
                                </div>
                                
                                <div className="flex gap-2 pt-2 border-t border-slate-100">
                                    {/* Botão PDF: Abre modal com preview */}
                                    <button 
                                        onClick={() => handleExportPdf(rel)}
                                        disabled={loadingReport !== null}
                                        className="flex-1 bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-50 font-bold py-2.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                                        title="Visualizar Relatório em PDF"
                                    >
                                        {isPdfLoading ? (
                                            <><i className="fas fa-spinner fa-spin text-xs"></i> Gerando...</>
                                        ) : (
                                            <><i className="fas fa-file-pdf"></i> PDF</>
                                        )}
                                    </button>

                                    {/* Botão Excel: Download direto */}
                                    <button 
                                        onClick={() => handleExportExcel(rel)}
                                        disabled={loadingReport !== null}
                                        className="flex-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 disabled:opacity-50 font-bold py-2.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                                        title="Download Direto em Excel / CSV"
                                    >
                                        {isExcelLoading ? (
                                            <><i className="fas fa-spinner fa-spin text-xs"></i> Baixando...</>
                                        ) : (
                                            <><i className="fas fa-file-excel"></i> Excel</>
                                        )}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Modal de Visualização de PDF Padrão da Plataforma */}
            {viewingPdf && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-5xl h-[90vh] overflow-hidden flex flex-col border border-slate-200">
                        <ModalHeader
                            title={viewingPdf.title}
                            subtitle="Visualização do Relatório Gerencial em PDF"
                            icon="fas fa-file-pdf"
                            onClose={() => {
                                URL.revokeObjectURL(viewingPdf.url);
                                setViewingPdf(null);
                            }}
                        >
                            <a 
                                href={viewingPdf.url} 
                                download={`${viewingPdf.title.replace(/ /g, "_")}.pdf`}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors flex items-center gap-2 text-xs font-bold mr-2 shadow-sm"
                                title="Baixar PDF para o dispositivo"
                            >
                                <i className="fas fa-download text-xs"></i>
                                Baixar PDF
                            </a>
                        </ModalHeader>
                        
                        <div className="flex-1 p-4 bg-slate-100 relative overflow-hidden">
                            <iframe 
                                src={viewingPdf.url} 
                                className="w-full h-full rounded-2xl border border-slate-200 bg-white shadow-inner" 
                                title="Visualização de Relatório PDF"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

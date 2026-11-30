import React, { useState } from 'react';
import { Head, usePage, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

import DashboardExecutivo from './Tabs/DashboardExecutivo';
import SaudeFinanceira from './Tabs/SaudeFinanceira';
import LiquidezReservas from './Tabs/LiquidezReservas';
import ReceitasRentabilidade from './Tabs/ReceitasRentabilidade';
import PlanejamentoFinanceiro from './Tabs/PlanejamentoFinanceiro';
import ProjecoesCenarios from './Tabs/ProjecoesCenarios';
import RiscosOperacionais from './Tabs/RiscosOperacionais';
import IndicadorISP from './Tabs/IndicadorISP';
import InteligenciaMercado from './Tabs/InteligenciaMercado';
import RelatoriosGerenciais from './Tabs/RelatoriosGerenciais';

export default function ControladoriaIndex() {
    const { auth, initialMetrics, initialPeriod } = usePage().props;
    const [activeTab, setActiveTab] = useState('dashboard');
    const [period, setPeriod] = useState(initialPeriod || 'all');
    const [metrics, setMetrics] = useState(initialMetrics);
    const [loading, setLoading] = useState(false);

    const tabs = [
        { id: 'dashboard', name: 'Dashboard Executivo', icon: 'fas fa-chart-pie' },
        { id: 'saude', name: 'Saúde Financeira', icon: 'fas fa-heartbeat' },
        { id: 'receitas', name: 'Receitas & DRE Waterfall', icon: 'fas fa-coins' },
        { id: 'liquidez', name: 'Liquidez & Reservas', icon: 'fas fa-piggy-bank' },
        { id: 'planejamento', name: 'Planejamento & Break-even', icon: 'fas fa-tasks' },
        { id: 'projecoes', name: 'Projeções', icon: 'fas fa-project-diagram' },
        { id: 'riscos', name: 'Riscos & Gateways', icon: 'fas fa-exclamation-triangle' },
        { id: 'isp', name: 'Indicador Estratégico (ISP)', icon: 'fas fa-star' },
        { id: 'inteligencia', name: 'Inteligência & BI', icon: 'fas fa-brain' },
        { id: 'relatorios', name: 'Relatórios Gerenciais', icon: 'fas fa-file-pdf' }
    ];

    const handlePeriodChange = async (newPeriod) => {
        setPeriod(newPeriod);
        setLoading(true);
        try {
            const res = await fetch(`/admin/controladoria/metrics?period=${newPeriod}`);
            const data = await res.json();
            if (data.success && data.data) {
                setMetrics(data.data);
            }
        } catch (error) {
            console.error('Erro ao buscar métricas filtradas:', error);
        } finally {
            setLoading(false);
        }
    };

    const renderTabContent = () => {
        switch (activeTab) {
            case 'dashboard': return <DashboardExecutivo metrics={metrics} period={period} onPeriodChange={handlePeriodChange} />;
            case 'saude': return <SaudeFinanceira metrics={metrics} />;
            case 'receitas': return <ReceitasRentabilidade metrics={metrics} />;
            case 'liquidez': return <LiquidezReservas metrics={metrics} />;
            case 'planejamento': return <PlanejamentoFinanceiro metrics={metrics} />;
            case 'projecoes': return <ProjecoesCenarios metrics={metrics} />;
            case 'riscos': return <RiscosOperacionais metrics={metrics} />;
            case 'isp': return <IndicadorISP metrics={metrics} />;
            case 'inteligencia': return <InteligenciaMercado metrics={metrics} />;
            case 'relatorios': return <RelatoriosGerenciais metrics={metrics} />;
            default: return <DashboardExecutivo metrics={metrics} period={period} onPeriodChange={handlePeriodChange} />;
        }
    };

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Controladoria & Inteligência Financeira"
        >
            <Head title="Controladoria & Inteligência Financeira" />

            {/* Header com Filtro Global de Período */}
            <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                <div>
                    <h1 className="text-xl font-black text-slate-800 flex items-center gap-2">
                        <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-base">
                            <i className="fas fa-chart-line"></i>
                        </span>
                        Controladoria Estratégica & Inteligência Financeira
                    </h1>
                    <p className="text-xs font-semibold text-slate-400 mt-1">
                        Sistemas de inteligência contábil, auditoria DRE, governança e projeções financeiras.
                    </p>
                </div>

                {/* Seletor de Período */}
                <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Período:</span>
                    {[
                        { id: 'month', label: 'Este Mês' },
                        { id: 'quarter', label: 'Trimestre' },
                        { id: 'year', label: 'Este Ano' },
                        { id: 'all', label: 'Todo Histórico' },
                    ].map((p) => (
                        <button
                            key={p.id}
                            onClick={() => handlePeriodChange(p.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                                period === p.id
                                    ? 'bg-white text-indigo-600 shadow-sm border border-slate-100'
                                    : 'text-slate-500 hover:text-indigo-600'
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="mb-8">
                <div className="flex overflow-x-auto hide-scrollbar gap-2 pb-2">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm whitespace-nowrap transition-all duration-300 ${
                                activeTab === tab.id
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                    : 'bg-white text-slate-500 hover:bg-slate-50 hover:text-indigo-600 border border-slate-100 shadow-sm'
                            }`}
                        >
                            <i className={tab.icon}></i>
                            {tab.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tab Content Area com estado de carregamento */}
            <div className={`transition-opacity duration-300 ${loading ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                {renderTabContent()}
            </div>
        </AuthenticatedLayout>
    );
}

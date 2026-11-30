import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ModalHeader from '@/components/ModalHeader';
import axios from 'axios';
import { 
    Play, 
    CheckCircle, 
    AlertTriangle, 
    Info, 
    RefreshCw, 
    FileText, 
    Download, 
    Cpu, 
    DollarSign, 
    Eye, 
    Settings, 
    ShieldCheck, 
    Search,
    ChevronRight,
    TrendingUp,
    Sliders,
    Layers,
    Minus,
    Star
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function SimulationAudit({ auth, bases, rules, ruleSets = [], recentEntries, initialAudit }) {
    const [activeTab, setActiveTab] = useState('simulador'); // 'simulador' or 'auditoria'
    const [viewMode, setViewMode] = useState('tree'); // 'tree' or 'list'
    const [selectedRuleSetId, setSelectedRuleSetId] = useState(ruleSets.length > 0 ? ruleSets[0].id : '');
    const [showScenariosModal, setShowScenariosModal] = useState(false);
    const [viewingPdf, setViewingPdf] = useState(null);
    const [savedScenarios, setSavedScenarios] = useState(() => {
        try {
            const stored = localStorage.getItem('compositortop_sim_scenarios');
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            return [];
        }
    });

    // Save to local storage whenever scenarios change
    useEffect(() => {
        localStorage.setItem('compositortop_sim_scenarios', JSON.stringify(savedScenarios));
    }, [savedScenarios]);

    const friendlyNames = {
        'GROSS_SALE': 'Receita Bruta de Venda',
        'AUDITION_GROSS_SALE': 'Receita Bruta de Audição',
        'AUTHOR_GROSS': 'Faturamento de Direitos Autorais',
        'SERVICE_GROSS': 'Faturamento de Serviços Prestados',
        'PLATFORM_GROSS': 'Faturamento Corporativo (Plataforma)',
        'AUTHOR_PAYABLE': 'Direitos de Autores (Compositores)',
        'SERVICE_PROVIDER_PAYABLE': 'Remuneração por Serviços Prestados',
        'PROMOTER_COMMISSION_PAYABLE': 'Comissão de Promoters (Divulgadores)',
        'TAX_PAYABLE': 'Provisão de Impostos e Tributos',
        'CHARGEBACK_RESERVE': 'Reserva para Chargebacks (Garantia)',
        'OPERATIONAL_RESERVE': 'Reserva de Custos Operacionais',
        'CHARITY_PAYABLE': 'Doações Sociais & Fundo ESG',
        'PLATFORM_NET_REVENUE': 'Receita Líquida Real da Plataforma',
        'REFERRAL_BONUS_PAYABLE': 'Bônus de Indicação (Padrinho)',
        'NET_AFTER_PROMOTER': 'Saldo Líquido',
        'AUDITION_NET_AFTER_PROMOTER': 'Saldo Líquido de Audição (Pós-Promoter)',
    };

    const friendlyDescriptions = {
        'GROSS_SALE': 'Valor total pago pelo cliente final na transação.',
        'AUDITION_GROSS_SALE': 'Valor total pago pelo cliente na audição (base 100%).',
        'AUTHOR_GROSS': 'Fração bruta destinada à coautoria de compositores.',
        'SERVICE_GROSS': 'Fração bruta destinada à prestação de serviços.',
        'PLATFORM_GROSS': 'Fração bruta da taxa de intermediação retida pela plataforma.',
        'AUTHOR_PAYABLE': 'Crédito repassado aos saldos individuais dos compositores participantes.',
        'SERVICE_PROVIDER_PAYABLE': 'Crédito repassado ao prestador de serviços / criador da fatura.',
        'PROMOTER_COMMISSION_PAYABLE': 'Comissão paga ao promoter que indicou a venda.',
        'TAX_PAYABLE': 'Provisão para impostos federais e taxas tributárias incidentes.',
        'CHARGEBACK_RESERVE': 'Fundo preventivo retido para lidar com contestações e fraudes.',
        'OPERATIONAL_RESERVE': 'Reserva destinada a cobrir custos de infraestrutura e taxas de pagamento.',
        'CHARITY_PAYABLE': 'Fundo corporativo destinado a projetos de caridade e ESG.',
        'PLATFORM_NET_REVENUE': 'Lucro líquido real da plataforma após todos os repasses e provisões.',
        'REFERRAL_BONUS_PAYABLE': 'Comissão extra destinada ao compositor que indicou o promoter.',
        'NET_AFTER_PROMOTER': 'Base residual após dedução da comissão do promoter.',
        'AUDITION_NET_AFTER_PROMOTER': 'Base residual da audição após dedução da comissão do promoter.',
    };

    const getFriendlyName = (code) => friendlyNames[code] || code;
    const getFriendlyDesc = (code) => friendlyDescriptions[code] || '';

    // --- STATE FOR SIMULATOR ---
    const [simInputs, setSimInputs] = useState({
        gross_amount: '1000.00',
        gateway_type: 'pagbank',
        pagbank_payment_method: 'CREDIT_CARD',
        pagbank_installments: '10',
        gateway_fee_enabled: true,
        use_net_as_base: true,
        with_promoter: true,
        with_promoter_referral: true,
        decimal_places: 2,
        operation_type: 'licensing',
    });
    const [simResults, setSimResults] = useState(null);
    const [simLoading, setSimLoading] = useState(false);

    // --- STATE FOR AUDITOR ---
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedAuditId, setSelectedAuditId] = useState(initialAudit?.transaction_info?.id || '');
    const [auditReport, setAuditReport] = useState(initialAudit);
    const [auditLoading, setAuditLoading] = useState(false);
    const [composersExpanded, setComposersExpanded] = useState(true);
    const [auditViewMode, setAuditViewMode] = useState('tree');

    // Handle Simulator Input Changes
    const handleSimInputChange = (name, value) => {
        setSimInputs(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSaveScenario = () => {
        Swal.fire({
            title: 'Salvar Cenário',
            input: 'text',
            inputLabel: 'Nome do cenário',
            inputPlaceholder: 'Ex: Simulação Cartão 12x c/ Taxa',
            showCancelButton: true,
            confirmButtonText: 'Salvar',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            if (result.isConfirmed && result.value) {
                const newScenario = {
                    id: Date.now().toString(),
                    name: result.value,
                    inputs: { ...simInputs },
                    date: new Date().toISOString()
                };
                setSavedScenarios(prev => [newScenario, ...prev]);
                Swal.fire('Salvo!', 'Cenário salvo com sucesso.', 'success');
            }
        });
    };

    const handleDeleteScenario = (id) => {
        setSavedScenarios(prev => prev.filter(s => s.id !== id));
    };

    const handleLoadScenario = (scenario) => {
        setSimInputs(scenario.inputs);
        setShowScenariosModal(false);
        Swal.fire({
            title: 'Carregado',
            text: `O cenário "${scenario.name}" foi carregado com sucesso!`,
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
        });
        // Wait for state update before triggering calculation
        setTimeout(() => {
            // Note: runSimulation reads from the state directly inside its scope, 
            // but the state update might be batched.
            // Ideally we'd pass the payload directly, but user can just click "Calcular".
        }, 100);
    };

    // Trigger dynamic simulation
    const runSimulation = async () => {
        setSimLoading(true);
        try {
            const payload = {
                ...simInputs,
                rule_set_id: selectedRuleSetId
            };
            const response = await axios.post('/admin/financeiro/simulador-auditoria/simulate', payload);
            if (response.data.success) {
                setSimResults(response.data);
            } else {
                Swal.fire('Erro', 'Não foi possível rodar a simulação.', 'error');
            }
        } catch (err) {
            console.error(err);
            Swal.fire('Erro', err.response?.data?.message || 'Falha na conexão com o servidor.', 'error');
        } finally {
            setSimLoading(false);
        }
    };

    // Trigger initial simulation on mount
    useEffect(() => {
        runSimulation();
    }, []);

    // Handle Auditor selection
    const runAudit = async (id) => {
        if (!id) return;
        setAuditLoading(true);
        try {
            const response = await axios.get(`/admin/financeiro/simulador-auditoria/audit/${id}`);
            if (response.data.success) {
                setAuditReport(response.data.audit);
                setSelectedAuditId(id);
            } else {
                Swal.fire('Erro', response.data.message || 'Erro ao auditar transação.', 'error');
            }
        } catch (err) {
            console.error(err);
            Swal.fire('Erro', err.response?.data?.message || 'Falha na conexão com o servidor.', 'error');
        } finally {
            setAuditLoading(false);
        }
    };

    const filteredRecentEntries = recentEntries.filter(entry => 
        entry.id.toString().includes(searchTerm) || 
        String(entry.financial_event_id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.description || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Export PDF/CSV Mocks
    const handleExport = (type, title, csvType = null) => {
        Swal.fire({
            title: `Exportar ${title}`,
            text: `Deseja exportar estes dados formatados em ${type}?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Exportar Agora',
            cancelButtonText: 'Cancelar',
            reverseButtons: true,
            confirmButtonColor: '#4f46e5'
        }).then((result) => {
            if (result.isConfirmed) {
                let isAudit = title.includes("Auditoria");
                let dataToExport = isAudit ? (auditReport?.tree || auditReport?.comparison) : simResults?.allocations;
                
                if (dataToExport && dataToExport.length > 0) {
                    if (type === 'CSV') {
                        let csvContent = "";
                        let downloadName = title;
                        if (csvType === 'audit_comparison') {
                            csvContent = "Conta Contábil,Esperado (R$),Executado (R$),Diferença (R$),Status\n";
                            let audData = auditReport?.comparison || [];
                            audData.forEach(row => {
                                let acc = getFriendlyName(row.account || 'Destino');
                                csvContent += `"${acc}","${row.expected}","${row.executed}","${row.difference}","${row.status}"\n`;
                            });
                            downloadName += " - Comparativo";
                        } else {
                            csvContent = "Base de Origem,Conta de Destino,Percentual,Valor (R$)\n";
                            let simData = [];
                            if (isAudit) {
                                simData = (auditReport?.tree || []).filter(a => a.is_leaf || !auditReport.tree.some(child => child.base_code === a.destination_account));
                            } else {
                                simData = (simResults?.allocations || []).filter(a => a.is_leaf);
                            }
                            simData.forEach(row => {
                                let base = getFriendlyName(row.base_code || row.source_base || 'Base');
                                let dest = getFriendlyName(row.destination_account || row.account || 'Destino');
                                let perc = row.is_residual ? 'Residual' : `${parseFloat(row.display_percentage || row.percentage || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
                                let val = row.allocated_amount || row.amount || 0;
                                csvContent += `"${base}","${dest}","${perc}","${val}"\n`;
                            });
                            if (isAudit) downloadName += " - Estrutura de Distribuicao";
                        }

                        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                        const link = document.createElement("a");
                        const url = URL.createObjectURL(blob);
                        link.setAttribute("href", url);
                        link.setAttribute("download", `${downloadName.replace(/ /g, "_")}.csv`);
                        link.style.visibility = 'hidden';
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        Swal.fire('Exportado!', `Os dados de ${title} foram gerados com sucesso no formato ${type}.`, 'success');
                    } else if (type === 'PDF') {
                        let pdfTables = [];
                        if (isAudit) {
                            let simRows = [];
                            
                            // Include top-level gateway & interest structure for Audit
                            let tInfo = auditReport?.transaction_info;
                            if (tInfo) {
                                let customerGross = parseFloat(tInfo.gross_amount_raw || 0);
                                let interestFee = parseFloat(tInfo.interest_fee_raw || 0);
                                let gatewayFee = parseFloat(tInfo.gateway_fee_raw || 0);
                                let netAmount = parseFloat(tInfo.net_amount_raw || 0);
                                let gatewayGross = customerGross - interestFee;
                                
                                if (interestFee > 0) {
                                    let interestPerc = customerGross > 0 ? (interestFee / customerGross * 100).toFixed(2) + '%' : '0.00%';
                                    simRows.push([
                                        '(Entrada do Cliente)', 
                                        'Valor Final Cobrado do Cliente', 
                                        '100.00%', 
                                        customerGross
                                    ]);
                                    simRows.push([
                                        'Valor Final Cobrado do Cliente', 
                                        'Juros de Parcelamento', 
                                        interestPerc, 
                                        interestFee
                                    ]);
                                }
                                
                                let labelBruto = interestFee > 0 ? 'Valor Bruto Gateway' : 'Valor Bruto da Venda';
                                let feePerc = gatewayGross > 0 ? (gatewayFee / gatewayGross * 100).toFixed(2) + '%' : '0.00%';
                                
                                if (interestFee <= 0) {
                                    simRows.push([
                                        '(Entrada do Cliente)',
                                        labelBruto,
                                        '100.00%',
                                        gatewayGross
                                    ]);
                                }
                                
                                if (gatewayFee > 0) {
                                    let gatewayName = tInfo.gateway === 'Pagbank' ? 'Taxa do Gateway (PagBank)' : `Taxa (${tInfo.gateway || 'Gateway'})`;
                                    simRows.push([
                                        labelBruto,
                                        gatewayName,
                                        feePerc,
                                        gatewayFee
                                    ]);
                                }
                                
                                simRows.push([
                                    labelBruto,
                                    'Base Líquida (Split) / Receita Líquida',
                                    '—',
                                    netAmount
                                ]);
                            }

                            let simData = (auditReport?.tree || []).filter(a => a.is_leaf || !auditReport.tree.some(child => child.base_code === a.destination_account));
                            simData.forEach(row => {
                                let base = getFriendlyName(row.base_code || row.source_base || 'Base');
                                let dest = getFriendlyName(row.destination_account || row.account || 'Destino');
                                let perc = row.is_residual ? 'Residual' : `${parseFloat(row.display_percentage || row.percentage || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
                                let val = row.allocated_amount || row.amount || 0;
                                simRows.push([base, dest, perc, val]);
                            });
                            pdfTables.push({
                                title: "1. Estrutura de Distribuição (Árvore de Bases e Repasses)",
                                headers: ['Base de Origem', 'Conta de Destino', 'Percentual', 'Valor (R$)'],
                                rows: simRows,
                                type: 'simulation'
                            });

                            let audRows = [];
                            let audData = auditReport?.comparison || [];
                            audData.forEach(row => {
                                let acc = getFriendlyName(row.account || 'Destino');
                                audRows.push([acc, row.expected, row.executed, row.difference, row.status]);
                            });
                            pdfTables.push({
                                title: "2. Comparativo de Auditoria (Esperado vs Executado)",
                                headers: ['Conta Contábil', 'Esperado (R$)', 'Executado (R$)', 'Diferença (R$)', 'Status'],
                                rows: audRows,
                                type: 'audit'
                            });

                            pdfTables.push({
                                title: "3. Auditoria da Transação (Resumo)",
                                type: 'audit_summary',
                                summary: {
                                    status: auditReport.summary.status,
                                    date: auditReport.summary.date,
                                    auditor: auditReport.summary.auditor,
                                    method: auditReport.summary.method,
                                    total_expected: auditReport.summary.total_expected,
                                    total_executed: auditReport.summary.total_executed,
                                    difference: auditReport.summary.difference,
                                    total_entries: auditReport.summary.total_entries,
                                    debits: auditReport.summary.debits,
                                    credits: auditReport.summary.credits,
                                    balanced: auditReport.summary.balanced ? 'Sim' : 'Não',
                                    observations: 'Nenhuma observação registrada pelo sistema.'
                                }
                            });
                        } else {
                            // 1. Estrutura de Distribuição
                            let simRows = [];
                            
                            // Include top-level gateway & interest structure
                            if (simInputs.gateway_fee_enabled) {
                                let customerGross = parseFloat(simResults?.summary?.customer_gross_amount || 0);
                                let interestFee = parseFloat(simResults?.summary?.interest_fee || 0);
                                let grossAmount = parseFloat(simResults?.summary?.gross_amount || 0);
                                let gatewayFee = parseFloat(simResults?.summary?.gateway_fee || 0);
                                
                                if (interestFee > 0) {
                                    let interestPerc = customerGross > 0 ? (interestFee / customerGross * 100).toFixed(2) + '%' : '0.00%';
                                    simRows.push([
                                        '(Entrada do Cliente)', 
                                        'Valor Final Cobrado do Cliente', 
                                        '100.00%', 
                                        customerGross
                                    ]);
                                    simRows.push([
                                        'Valor Final Cobrado do Cliente', 
                                        'Juros de Parcelamento', 
                                        interestPerc, 
                                        interestFee
                                    ]);
                                }
                                
                                if (simInputs.use_net_as_base) {
                                    let labelBruto = interestFee > 0 ? 'Valor Bruto Gateway' : 'Valor Bruto da Venda';
                                    let feePerc = grossAmount > 0 ? (gatewayFee / grossAmount * 100).toFixed(2) + '%' : '0.00%';
                                    
                                    if (interestFee <= 0) {
                                        simRows.push([
                                            '(Entrada do Cliente)',
                                            labelBruto,
                                            '100.00%',
                                            grossAmount
                                        ]);
                                    }
                                    
                                    if (gatewayFee > 0) {
                                        simRows.push([
                                            labelBruto,
                                            simInputs.gateway_type === 'pagbank' ? 'Taxa do Gateway (PagBank)' : `Taxa (${simInputs.gateway_type})`,
                                            feePerc,
                                            gatewayFee
                                        ]);
                                    }
                                    
                                    simRows.push([
                                        labelBruto,
                                        'Base Líquida (Split) / Receita Líquida',
                                        '—',
                                        parseFloat(simResults?.summary?.base_amount || 0)
                                    ]);
                                }
                            }

                            let simData = (simResults?.allocations || []).filter(a => a.is_leaf);
                            simData.forEach(row => {
                                let base = getFriendlyName(row.base_code || row.source_base || 'Base');
                                let dest = getFriendlyName(row.destination_account || row.account || 'Destino');
                                let perc = row.is_residual ? 'Residual' : `${parseFloat(row.display_percentage || row.percentage || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
                                let val = row.allocated_amount || row.amount || 0;
                                simRows.push([base, dest, perc, val]);
                            });
                            pdfTables.push({
                                title: "1. Estrutura de Distribuição (Árvore de Bases e Repasses)",
                                headers: ['Base de Origem', 'Conta de Destino', 'Percentual', 'Valor (R$)'],
                                rows: simRows,
                                type: 'simulation'
                            });

                            // 2. Detalhamento por Conta Contábil
                            let detailRows = [];
                            (simResults?.allocations || []).forEach(alloc => {
                                let isAuthor = alloc.destination_account === 'AUTHOR_PAYABLE' || alloc.destination_account === 'SERVICE_PROVIDER_PAYABLE';
                                let isPlatform = alloc.destination_account === 'PLATFORM_NET_REVENUE';
                                let typeDesc = isAuthor ? 'Repasse' : (isPlatform ? 'Receita' : 'Provisão / Reserva');
                                let perc = alloc.is_residual ? '— (Residual)' : `${parseFloat(alloc.display_percentage || alloc.percentage || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
                                detailRows.push([
                                    getFriendlyName(alloc.destination_account),
                                    typeDesc,
                                    alloc.base_code,
                                    perc,
                                    alloc.allocated_amount
                                ]);
                            });
                            pdfTables.push({
                                title: "2. Detalhamento por Conta Contábil",
                                headers: ['Conta Contábil', 'Tipo de Lançamento', 'Base Aplicada', 'Percentual', 'Valor (BRL)'],
                                rows: detailRows,
                                type: 'simulation_detail'
                            });

                            // 3. Resultado da Simulação
                            pdfTables.push({
                                title: "3. Resultado da Simulação",
                                type: 'audit_summary',
                                summary: {
                                    status: simResults?.summary?.status === 'balanced' ? 'SIMULADO_OK' : 'SIMULADO_ERRO',
                                    date: new Date().toLocaleDateString('pt-BR'),
                                    auditor: 'Simulador Financeiro',
                                    method: simInputs.gateway_type === 'pagbank' ? `PagBank (${simInputs.pagbank_payment_method})` : simInputs.gateway_type,
                                    total_expected: simResults?.summary?.base_amount || 0,
                                    total_executed: simResults?.summary?.total_distributed || 0,
                                    difference: simResults?.summary?.difference || 0,
                                    total_entries: (simResults?.allocations || []).filter(a => a.is_leaf).length,
                                    debits: 0,
                                    credits: 0,
                                    balanced: simResults?.summary?.status === 'balanced' ? 'Sim' : 'Não',
                                    observations: 'Valores baseados em regras ativas no momento da simulação.'
                                }
                            });
                        }

                        axios.post('/admin/financeiro/simulador-auditoria/export-pdf', {
                            title: title,
                            tables: pdfTables,
                            is_audit: isAudit
                        }, { responseType: 'blob' }).then(response => {
                            const blob = new Blob([response.data], { type: 'application/pdf' });
                            const url = URL.createObjectURL(blob);
                            setViewingPdf({ url: url, title: title });
                        }).catch(err => {
                            Swal.fire('Erro', 'Falha ao gerar o PDF.', 'error');
                        });
                    }
                } else {
                    Swal.fire('Aviso', 'Nenhum data disponível para exportar.', 'info');
                }
            }
        });
    };

    // Reprocess Audit (Refetch)
    const handleReprocessAudit = () => {
        if (!selectedAuditId) return;
        Swal.fire({
            title: 'Reprocessar Auditoria',
            text: 'Deseja auditar novamente esta transação no ledger?',
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Sim, auditar',
            cancelButtonText: 'Voltar',
            confirmButtonColor: '#10b981'
        }).then((result) => {
            if (result.isConfirmed) {
                runAudit(selectedAuditId).then(() => {
                    Swal.fire('Concluído', 'A auditoria foi reprocessada com sucesso.', 'success');
                });
            }
        });
    };

    const headerActions = (
        <div className="flex items-center gap-3">
            <div className="bg-white p-1.5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-1">
                <button
                    onClick={() => setActiveTab('simulador')}
                    className={`px-6 py-2.5 rounded-xl font-bold text-sm tracking-wide transition-all ${activeTab === 'simulador' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                >
                    Simulador
                </button>
                <button
                    onClick={() => setActiveTab('auditoria')}
                    className={`px-6 py-2.5 rounded-xl font-bold text-sm tracking-wide transition-all ${activeTab === 'auditoria' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10' : 'text-slate-500 hover:text-slate-800'}`}
                >
                    Auditoria
                </button>
            </div>
        </div>
    );

    return (
        <AuthenticatedLayout 
            user={auth.user} 
            header="Simulador & Auditoria de Distribuição"
            headerActions={headerActions}
        >
            <Head title="Simulador & Auditoria de Distribuição" />

            <div className="min-h-screen text-slate-700 pt-6">

                {/* ========================================================= */}
                {/* 1. SIMULATOR VIEW                                         */}
                {/* ========================================================= */}
                {activeTab === 'simulador' && (
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                        {/* LEFT COLUMN: SIMULATION CONTROLS */}
                        <div className="xl:col-span-4 space-y-6">
                            {/* Card 1: Informações da Simulação */}
                            <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm">
                                <div className="flex items-center gap-2 mb-6">
                                    <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center font-bold">1</div>
                                    <h3 className="font-black text-slate-800 tracking-tight text-lg">Informações da Simulação</h3>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Valor Bruto da Venda</label>
                                        <div className="relative">
                                            <input 
                                                type="number" 
                                                min="0.01" 
                                                step="0.01"
                                                value={simInputs.gross_amount} 
                                                onChange={e => handleSimInputChange('gross_amount', e.target.value)}
                                                className="w-full border border-slate-200 rounded-2xl pl-12 pr-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                            />
                                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">R$</span>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Moeda</label>
                                            <select className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white">
                                                <option>BRL - Real</option>
                                                <option>USD - Dólar</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Tipo de Operação</label>
                                            <select 
                                                value={simInputs.operation_type}
                                                onChange={e => handleSimInputChange('operation_type', e.target.value)}
                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                            >
                                                <option value="licensing">Licenciamento de Fonograma</option>
                                                <option value="audition">Audição de Música</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Meio de Pagamento</label>
                                            <select 
                                                value={simInputs.pagbank_payment_method}
                                                onChange={e => handleSimInputChange('pagbank_payment_method', e.target.value)}
                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                            >
                                                <option value="CREDIT_CARD">Cartão de Crédito</option>
                                                <option value="PIX">Pix</option>
                                                <option value="BOLETO">Boleto</option>
                                            </select>
                                        </div>
                                        {simInputs.pagbank_payment_method === 'CREDIT_CARD' && (
                                            <div className="mt-4">
                                                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Número de Parcelas</label>
                                                <select 
                                                    value={simInputs.pagbank_installments || '1'}
                                                    onChange={e => handleSimInputChange('pagbank_installments', e.target.value)}
                                                    className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                >
                                                    {[...Array(12)].map((_, i) => (
                                                        <option key={i+1} value={i+1}>{i+1}x</option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Gateway / Taxa (opcional)</label>
                                        <select 
                                            value={simInputs.gateway_type}
                                            onChange={e => handleSimInputChange('gateway_type', e.target.value)}
                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                        >
                                            <option value="stripe">Stripe (3,49% + R$ 0,40)</option>
                                            <option value="pagbank">PagBank (Integração API Real)</option>
                                            <option value="none">Nenhum (0,00%)</option>
                                        </select>
                                    </div>



                                    <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 flex items-start gap-3 mt-2">
                                        <Info className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" />
                                        <p className="text-xs font-semibold text-indigo-700/80 leading-relaxed">
                                            O valor líquido após taxas do gateway será usado como base, caso a regra esteja configurada para basear-se no líquido.
                                        </p>
                                    </div>

                                    {/* Botão de ação explícito solicitado pelo usuário */}
                                    <button
                                        type="button"
                                        onClick={runSimulation}
                                        className="w-full mt-4 bg-indigo-600 hover:bg-indigo-750 active:scale-[0.98] text-white py-3.5 px-6 rounded-2xl font-black text-xs tracking-widest uppercase transition-all shadow-md shadow-indigo-600/10 flex items-center justify-center gap-2 group"
                                    >
                                        {simLoading ? (
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Play className="w-4 h-4 fill-white group-hover:scale-110 transition-transform" />
                                        )}
                                        {simLoading ? 'Processando...' : 'Calcular Simulação'}
                                    </button>
                                </div>
                            </div>

                            {/* Card 2: Seleção de Regras */}
                            <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm">
                                <div className="flex items-center gap-2 mb-6">
                                    <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center font-bold">2</div>
                                    <h3 className="font-black text-slate-800 tracking-tight text-lg">Regras de Distribuição</h3>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Conjunto de Regras</label>
                                        <div className="space-y-2">
                                            <select 
                                                className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                value={selectedRuleSetId}
                                                onChange={(e) => setSelectedRuleSetId(e.target.value)}
                                            >
                                                {ruleSets && ruleSets.length > 0 ? (
                                                    ruleSets.map(set => (
                                                        <option key={set.id} value={set.id}>{set.name} ({set.version})</option>
                                                    ))
                                                ) : (
                                                    <option value="">Nenhum conjunto encontrado</option>
                                                )}
                                            </select>
                                            <button 
                                                type="button" 
                                                onClick={() => {
                                                    const selected = ruleSets.find(r => String(r.id) === String(selectedRuleSetId));
                                                    if(selected && selected.rules && selected.rules.length > 0) {
                                                        const ruleDetails = selected.rules.map(r => `${parseFloat(r.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% para ${r.destination_account}`).join('<br>');
                                                        Swal.fire(`Regras Ativas: ${selected.name}`, ruleDetails, 'info');
                                                    } else {
                                                        Swal.fire('Regras Ativas', 'Distribuição de Royalties de Autores (80%) e Taxa de Intermediação de Plataforma (20%).', 'info');
                                                    }
                                                }}
                                                className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 rounded-2xl font-bold text-sm text-slate-600 transition-colors text-center"
                                            >
                                                Ver Regras
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Período de Vigência da Regra</label>
                                        <input 
                                            type="text" 
                                            readOnly
                                            value={(() => {
                                                const selected = ruleSets.find(r => String(r.id) === String(selectedRuleSetId));
                                                if (selected && selected.valid_from) {
                                                    return `${new Date(selected.valid_from).toLocaleDateString('pt-BR')} - ${selected.valid_until ? new Date(selected.valid_until).toLocaleDateString('pt-BR') : 'Presente'}`;
                                                }
                                                return "01/05/2025 - 31/05/2025";
                                            })()} 
                                            disabled 
                                            className="w-full border border-slate-100 bg-slate-50 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-500 cursor-not-allowed"
                                        />
                                    </div>

                                    <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 flex items-center gap-3">
                                        <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                                        <p className="text-xs font-bold text-emerald-700">Regra ativa e válida para o período selecionado.</p>
                                    </div>
                                </div>
                            </div>

                            {/* Card 3: Configurações Avançadas */}
                            <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm">
                                <div className="flex items-center gap-2 mb-6">
                                    <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center font-bold">3</div>
                                    <h3 className="font-black text-slate-800 tracking-tight text-lg">Configurações Avançadas</h3>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <span className="block font-bold text-slate-700 text-sm">Considerar taxas do gateway</span>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Descontar taxa na receita total</span>
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            checked={simInputs.gateway_fee_enabled} 
                                            onChange={e => handleSimInputChange('gateway_fee_enabled', e.target.checked)}
                                            className="w-10 h-6 bg-slate-200 rounded-full appearance-none checked:bg-indigo-600 transition-colors relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-1 before:left-1 checked:before:left-5 before:transition-all cursor-pointer"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div>
                                            <span className="block font-bold text-slate-700 text-sm">Usar valor líquido como base</span>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Recalcular royalties sobre líquido</span>
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            checked={simInputs.use_net_as_base} 
                                            onChange={e => handleSimInputChange('use_net_as_base', e.target.checked)}
                                            className="w-10 h-6 bg-slate-200 rounded-full appearance-none checked:bg-indigo-600 transition-colors relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-1 before:left-1 checked:before:left-5 before:transition-all cursor-pointer"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div>
                                            <span className="block font-bold text-slate-700 text-sm text-indigo-700">Afiliado / Promoter Ativo</span>
                                            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">Comissão de 10% na Receita Líquida</span>
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            checked={simInputs.with_promoter} 
                                            onChange={e => handleSimInputChange('with_promoter', e.target.checked)}
                                            className="w-10 h-6 bg-slate-200 rounded-full appearance-none checked:bg-indigo-600 transition-colors relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-1 before:left-1 checked:before:left-5 before:transition-all cursor-pointer"
                                        />
                                    </div>

                                    {simInputs.with_promoter && (
                                        <div className="flex items-center justify-between bg-indigo-50/50 p-3 rounded-2xl border border-indigo-100/50 ml-4">
                                            <div>
                                                <span className="block font-bold text-slate-700 text-sm text-amber-600">Bônus de Indicação (Padrinho)</span>
                                                <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Divide a comissão: 9.5% / 0.5%</span>
                                            </div>
                                            <input 
                                                type="checkbox" 
                                                checked={simInputs.with_promoter_referral} 
                                                onChange={e => handleSimInputChange('with_promoter_referral', e.target.checked)}
                                                className="w-10 h-6 bg-slate-200 rounded-full appearance-none checked:bg-amber-500 transition-colors relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-1 before:left-1 checked:before:left-5 before:transition-all cursor-pointer"
                                            />
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between">
                                        <div>
                                            <span className="block font-bold text-slate-700 text-sm">Exibir contas ocultas</span>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Mostrar contas clearing inativas</span>
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            defaultChecked 
                                            className="w-10 h-6 bg-slate-200 rounded-full appearance-none checked:bg-indigo-600 transition-colors relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-1 before:left-1 checked:before:left-5 before:transition-all cursor-pointer"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div>
                                            <span className="block font-bold text-slate-700 text-sm">Simular com arredondamento</span>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Garantir paridade matemática</span>
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            defaultChecked 
                                            className="w-10 h-6 bg-slate-200 rounded-full appearance-none checked:bg-indigo-600 transition-colors relative before:content-[''] before:absolute before:h-4 before:w-4 before:bg-white before:rounded-full before:top-1 before:left-1 checked:before:left-5 before:transition-all cursor-pointer"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Casas Decimais</label>
                                        <select 
                                            value={simInputs.decimal_places}
                                            onChange={e => handleSimInputChange('decimal_places', e.target.value)}
                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                        >
                                            <option value="2">2 (padrão financeiro)</option>
                                            <option value="4">4 (precisão média)</option>
                                            <option value="8">8 (precisão total)</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT COLUMN: DISTRIBUTION TREE & BREAKDOWN */}
                        <div className="xl:col-span-8 space-y-6">
                            {simResults && (
                                <div className="flex items-center justify-end gap-3 mb-2">
                                    <button onClick={() => handleExport('PDF', 'Simulação de Distribuição')} className="py-2 px-4 bg-white border border-slate-200 shadow-sm font-bold text-xs text-slate-700 rounded-xl transition-all hover:bg-slate-50 hover:shadow flex items-center justify-center gap-2">
                                        <FileText className="w-4 h-4 text-indigo-600" />
                                        Exportar (PDF)
                                    </button>
                                    <button onClick={() => handleExport('CSV', 'Simulação de Distribuição')} className="py-2 px-4 bg-white border border-slate-200 shadow-sm font-bold text-xs text-slate-700 rounded-xl transition-all hover:bg-slate-50 hover:shadow flex items-center justify-center gap-2">
                                        <Download className="w-4 h-4 text-emerald-600" />
                                        Exportar (CSV)
                                    </button>
                                    <button 
                                        onClick={() => setShowScenariosModal(true)}
                                        className="py-2 px-4 bg-white border border-slate-200 shadow-sm font-bold text-xs text-slate-700 rounded-xl transition-all hover:bg-slate-50 hover:shadow flex items-center justify-center gap-2"
                                    >
                                        <Layers className="w-4 h-4 text-indigo-500" />
                                        Cenários Salvos
                                    </button>
                                    <div className="w-px h-6 bg-slate-200 mx-1"></div>
                                    <button 
                                        onClick={handleSaveScenario}
                                        className="py-2 px-4 bg-slate-900 hover:bg-slate-800 font-bold text-xs text-white shadow-sm rounded-xl transition-all flex items-center justify-center gap-2 hover:shadow-md active:scale-95"
                                    >
                                        <Star className="w-4 h-4 text-amber-400" />
                                        Salvar Cenário
                                    </button>
                                </div>
                            )}
                            {/* Card 4: Estrutura de Distribuição (Tree ou Lista) */}
                            <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm relative overflow-hidden">
                                <div className="flex items-center justify-between mb-8">
                                    <div className="flex items-center gap-2">
                                        <Layers className="w-5 h-5 text-indigo-600" />
                                        <h3 className="font-black text-slate-800 tracking-tight text-lg">4. Estrutura de Distribuição (Árvore de Bases e Repasses)</h3>
                                    </div>
                                    <button 
                                        onClick={() => setViewMode(prev => prev === 'tree' ? 'list' : 'tree')} 
                                        className="text-xs font-bold text-indigo-600 hover:underline bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-100 transition-all hover:bg-indigo-100"
                                    >
                                        {viewMode === 'tree' ? 'Ver como lista' : 'Ver como árvore'}
                                    </button>
                                </div>

                                {simLoading && (
                                    <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-50 flex items-center justify-center">
                                        <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
                                    </div>
                                )}

                                {/* MODO ÁRVORE VISUAL */}
                                {simResults && viewMode === 'tree' && (
                                    <div className="w-full space-y-8 py-4 relative overflow-x-auto min-w-[700px] select-none">
                                        {/* Optional: Show Gross Sale and Gateway Fee Subtraction when net is used */}
                                        {simInputs.gateway_fee_enabled && parseFloat(simResults.summary.interest_fee) > 0 && (
                                            <>
                                                <div className="flex justify-center">
                                                    <div className="flex flex-col items-center bg-slate-700 text-white rounded-3xl p-5 w-60 border border-slate-600 shadow-xl transition-all hover:scale-[1.02]">
                                                        <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">VALOR FINAL</span>
                                                        <h4 className="font-black text-center text-sm text-slate-200 mt-1 uppercase tracking-wider">COBRADO DO CLIENTE</h4>
                                                        <span className="text-xl font-black text-white mt-2">R$ {parseFloat(simResults.summary.customer_gross_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                                    </div>
                                                </div>
                                                <div className="flex justify-center h-12 relative my-2">
                                                    <div className="w-0.5 h-full bg-slate-200"></div>
                                                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-rose-200 text-rose-600 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm whitespace-nowrap flex items-center gap-1.5 z-10">
                                                        <Minus className="w-3 h-3" />
                                                        <span>
                                                            Juros de Parcelamento (R$ {parseFloat(simResults.summary.interest_fee).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                                                        </span>
                                                        <span className="bg-rose-500 text-white px-1.5 py-0.5 rounded text-[10px] ml-0.5 shadow-sm font-black tracking-wide">
                                                            {(parseFloat(simResults.summary.interest_fee) / parseFloat(simResults.summary.customer_gross_amount) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                                                        </span>
                                                    </div>
                                                </div>
                                            </>
                                        )}

                                        {simInputs.gateway_fee_enabled && simInputs.use_net_as_base && (
                                            <>
                                                <div className="flex justify-center">
                                                    <div className="flex flex-col items-center bg-slate-800 text-white rounded-3xl p-5 w-60 border border-slate-700 shadow-xl opacity-90 transition-all hover:scale-[1.02]">
                                                        <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">VALOR BRUTO</span>
                                                        <h4 className="font-black text-center text-sm text-slate-200 mt-1 uppercase tracking-wider">{parseFloat(simResults.summary.interest_fee) > 0 ? 'GATEWAY' : 'VENDA DO CLIENTE'}</h4>
                                                        <span className="text-xl font-black text-white mt-2">R$ {parseFloat(simResults.summary.gross_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                                    </div>
                                                </div>
                                                {parseFloat(simResults.summary.gateway_fee) > 0 && (
                                                    <div className="flex justify-center h-12 relative my-2">
                                                        <div className="w-0.5 h-full bg-slate-200"></div>
                                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-rose-200 text-rose-600 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm whitespace-nowrap flex items-center gap-1.5 z-10">
                                                            {simInputs.gateway_type === 'pagbank' ? (
                                                                <img src="/images/icons-pay/pagbank.svg" alt="PagBank" className="h-4 w-auto object-contain" />
                                                            ) : (
                                                                <Minus className="w-3 h-3" />
                                                            )}
                                                            <span>
                                                                {simInputs.gateway_type === 'pagbank' ? 'Taxa' : `Taxa ${simInputs.gateway_type === 'stripe' ? 'Stripe' : 'Gateway'}`} (R$ {parseFloat(simResults.summary.gateway_fee).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                                                            </span>
                                                            <span className="bg-rose-500 text-white px-1.5 py-0.5 rounded text-[10px] ml-0.5 shadow-sm font-black tracking-wide">
                                                                {parseFloat(simResults.summary.gross_amount) > 0 
                                                                    ? (parseFloat(simResults.summary.gateway_fee) / parseFloat(simResults.summary.gross_amount) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                                                                    : '0,00'}%
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        {/* Row 1: Root Base (GROSS_SALE) */}
                                        <div className="flex justify-center">
                                            <div className="flex flex-col items-center bg-slate-900 text-white rounded-3xl p-5 w-60 border-2 border-indigo-500/20 shadow-xl transition-all hover:scale-[1.02]">
                                                <span className="text-[10px] font-black tracking-widest text-indigo-300 uppercase">{simInputs.use_net_as_base && simInputs.gateway_fee_enabled ? 'BASE LÍQUIDA (SPLIT)' : 'BASE RAIZ'}</span>
                                                <h4 className="font-black text-center text-sm text-indigo-100 mt-1 uppercase tracking-wider">{simInputs.use_net_as_base && simInputs.gateway_fee_enabled ? 'RECEITA LÍQUIDA' : getFriendlyName('GROSS_SALE')}</h4>
                                                <span className="font-mono text-[9px] font-black text-slate-400 bg-slate-800 px-2 py-0.5 rounded mt-1.5 tracking-wider">GROSS_SALE</span>
                                                <span className="text-xl font-black text-emerald-400 mt-2">R$ {parseFloat(simResults.summary.base_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                            </div>
                                        </div>

                                        {/* Row 1.5: Gross Deductions (Dynamic - Only when NET_AFTER_PROMOTER exists) */}
                                        {simResults.base_amounts.NET_AFTER_PROMOTER !== undefined && simResults.allocations.filter(a => a.base_code === 'GROSS_SALE' && a.destination_account !== 'NET_AFTER_PROMOTER').map((alloc, idx) => (
                                            <div key={idx} className="flex justify-center h-12 relative my-2">
                                                <div className="w-0.5 h-full bg-slate-200"></div>
                                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-amber-200 text-amber-600 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm whitespace-nowrap flex items-center gap-1.5 z-10 hover:scale-105 transition-transform cursor-default">
                                                    <Minus className="w-3 h-3" />
                                                    <span>{getFriendlyName(alloc.destination_account)}</span>
                                                    <span>(R$ {parseFloat(alloc.allocated_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})</span>
                                                    <span className="bg-amber-500 text-white px-1.5 py-0.5 rounded text-[10px] ml-0.5 shadow-sm font-black tracking-wide">
                                                        {parseFloat(alloc.display_percentage || alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                        
                                        {/* Row 1.6: Net After Promoter (Dynamic Residual) */}
                                        {simResults.base_amounts.NET_AFTER_PROMOTER !== undefined && (
                                            <div className="flex justify-center">
                                                <div className="flex flex-col items-center bg-slate-800 text-white rounded-3xl p-5 w-60 border border-amber-500/20 shadow-xl transition-all hover:scale-[1.02]">
                                                    <span className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                                                        BASE DE CÁLCULO ({parseFloat(simResults.allocations.find(a => a.base_code === 'GROSS_SALE' && a.destination_account === 'NET_AFTER_PROMOTER')?.percentage || 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
                                                    </span>
                                                    <h4 className="font-black text-center text-sm text-slate-200 mt-1 uppercase tracking-wider">SALDO LÍQUIDO</h4>
                                                    <span className="font-mono text-[9px] font-black text-slate-400 bg-slate-700 px-2 py-0.5 rounded mt-1.5 tracking-wider">NET_AFTER_PROMOTER</span>
                                                    <span className="text-xl font-black text-emerald-400 mt-2">R$ {parseFloat(simResults.base_amounts.NET_AFTER_PROMOTER || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Connector Lines */}
                                        <div className="flex justify-center h-8 relative">
                                            <div className="w-0.5 h-full bg-slate-200 z-0"></div>
                                        </div>

                                        {/* Row 2: Derived Bases Split */}
                                        {(() => {
                                            const authorAlloc = simResults.allocations.find(a => 
                                                a.destination_account === 'SERVICE_PROVIDER_PAYABLE' || 
                                                a.destination_account === 'AUTHOR_PAYABLE'
                                            );
                                            const isService = Boolean(authorAlloc && authorAlloc.destination_account === 'SERVICE_PROVIDER_PAYABLE');
                                            const hasAuthor = Boolean(authorAlloc && (parseFloat(authorAlloc.allocated_amount || '0') > 0 || parseFloat(authorAlloc.percentage || '0') > 0));
                                            const authorPercent = authorAlloc ? parseFloat(authorAlloc.percentage || '0') : 0;
                                            const platformPercent = hasAuthor ? (100 - authorPercent) : 100;

                                            const leftAccountCode = isService ? 'SERVICE_PROVIDER_PAYABLE' : 'AUTHOR_PAYABLE';
                                            const leftBaseCode = isService ? 'SERVICE_GROSS' : 'AUTHOR_GROSS';
                                            const leftTitle = isService ? 'Faturamento de Serviços Prestados' : getFriendlyName('AUTHOR_GROSS');
                                            const leftLabel = isService ? 'Remuneração por Serviços Prestados' : getFriendlyName('AUTHOR_PAYABLE');

                                            return hasAuthor ? (
                                                <div className="grid grid-cols-2 gap-8 max-w-4xl mx-auto relative pt-4">
                                                    {/* Connector Bar */}
                                                    <div className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-slate-200"></div>
                                                    
                                                    {/* Derived Base Left: Author Gross / Service Gross */}
                                                    <div className="flex flex-col items-center">
                                                        <div className="absolute top-0 left-1/4 w-0.5 h-4 bg-slate-200"></div>
                                                        <div className="bg-white rounded-3xl p-5 w-60 border border-slate-100 shadow-md flex flex-col items-center transition-all hover:scale-[1.02] gap-1">
                                                            <span className="text-[9px] font-black text-slate-400 tracking-wider uppercase">
                                                                NÓ INTERMEDIÁRIO ({authorPercent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
                                                            </span>
                                                            <h4 className="font-black text-slate-800 text-center text-sm">{leftTitle}</h4>
                                                            <span className="font-mono text-[9px] text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">{leftBaseCode}</span>
                                                            <span className="text-lg font-black text-indigo-600 mt-1">
                                                                R$ {parseFloat(authorAlloc?.allocated_amount || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                            </span>
                                                            
                                                            {/* Leaf Splits directly */}
                                                            <div className="w-full border-t border-slate-100 pt-3 mt-2">
                                                                <div className="flex flex-col bg-emerald-50 text-emerald-800 px-3.5 py-2.5 rounded-2xl border border-emerald-100 text-xs font-bold space-y-1">
                                                                    <div className="flex items-center justify-between">
                                                                        <span>{leftLabel}</span>
                                                                        <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded text-[10px]">
                                                                            {authorPercent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                                                                        </span>
                                                                    </div>
                                                                    <span className="font-mono text-[8px] font-bold text-slate-400 uppercase tracking-wider">{leftAccountCode}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Derived Base Right: Platform Gross */}
                                                    <div className="flex flex-col items-center">
                                                        <div className="absolute top-0 right-1/4 w-0.5 h-4 bg-slate-200"></div>
                                                        <div className="bg-white rounded-3xl p-5 w-60 border border-slate-100 shadow-md flex flex-col items-center transition-all hover:scale-[1.02] gap-1">
                                                            <span className="text-[9px] font-black text-slate-400 tracking-wider uppercase">
                                                                NÓ INTERMEDIÁRIO ({platformPercent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
                                                            </span>
                                                            <h4 className="font-black text-slate-800 text-center text-sm">{getFriendlyName('PLATFORM_GROSS')}</h4>
                                                            <span className="font-mono text-[9px] text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">PLATFORM_GROSS</span>
                                                            <span className="text-lg font-black text-indigo-600 mt-1">
                                                                R$ {parseFloat(simResults.base_amounts.PLATFORM_GROSS || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                            </span>

                                                            {/* Leaf splits inside Platform Gross */}
                                                            <div className="w-full space-y-1.5 border-t border-slate-100 pt-3 mt-2">
                                                                {simResults.allocations.filter(a => a.base_code === 'PLATFORM_GROSS').map(alloc => (
                                                                    <div key={alloc.destination_account} className="flex flex-col bg-indigo-50/50 text-indigo-900 px-3 py-2 rounded-xl border border-indigo-100/30 text-[10px] font-bold space-y-0.5">
                                                                        <div className="flex items-center justify-between">
                                                                            <span className="truncate max-w-[150px]">{getFriendlyName(alloc.destination_account)}</span>
                                                                            <span className="text-indigo-600 bg-indigo-100/50 px-1.5 py-0.2 rounded text-[8px]">{alloc.is_residual ? 'Residual' : `${parseFloat(alloc.display_percentage || alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}</span>
                                                                        </div>
                                                                        <span className="font-mono text-[7px] font-bold text-slate-400 uppercase tracking-wider">{alloc.destination_account}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex justify-center max-w-xl mx-auto relative pt-4">
                                                    {/* Derived Base Single: Platform Gross */}
                                                    <div className="flex flex-col items-center">
                                                        <div className="bg-white rounded-3xl p-5 w-64 border border-slate-100 shadow-md flex flex-col items-center transition-all hover:scale-[1.02] gap-1">
                                                            <span className="text-[9px] font-black text-slate-400 tracking-wider uppercase">
                                                                NÓ INTERMEDIÁRIO (100,00%)
                                                            </span>
                                                            <h4 className="font-black text-slate-800 text-center text-sm">{getFriendlyName('PLATFORM_GROSS')}</h4>
                                                            <span className="font-mono text-[9px] text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">PLATFORM_GROSS</span>
                                                            <span className="text-lg font-black text-indigo-600 mt-1">
                                                                R$ {parseFloat(simResults.base_amounts.PLATFORM_GROSS || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                            </span>

                                                            {/* Leaf splits inside Platform Gross */}
                                                            <div className="w-full space-y-1.5 border-t border-slate-100 pt-3 mt-2">
                                                                {simResults.allocations.filter(a => a.base_code === 'PLATFORM_GROSS').map(alloc => (
                                                                    <div key={alloc.destination_account} className="flex flex-col bg-indigo-50/50 text-indigo-900 px-3 py-2 rounded-xl border border-indigo-100/30 text-[10px] font-bold space-y-0.5">
                                                                        <div className="flex items-center justify-between">
                                                                            <span className="truncate max-w-[150px]">{getFriendlyName(alloc.destination_account)}</span>
                                                                            <span className="text-indigo-600 bg-indigo-100/50 px-1.5 py-0.2 rounded text-[8px]">{alloc.is_residual ? 'Residual' : `${parseFloat(alloc.display_percentage || alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}</span>
                                                                        </div>
                                                                        <span className="font-mono text-[7px] font-bold text-slate-400 uppercase tracking-wider">{alloc.destination_account}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                )}

                                {/* MODO LISTA HIERÁRQUICA E ACESSÍVEL */}
                                {simResults && viewMode === 'list' && (
                                    <div className="space-y-6 py-2">
                                        {Object.keys(simResults.allocations.reduce((acc, alloc) => {
                                            if (!acc[alloc.base_code]) acc[alloc.base_code] = [];
                                            acc[alloc.base_code].push(alloc);
                                            return acc;
                                        }, {})).map((baseCode) => {
                                            const baseAllocations = simResults.allocations.filter(a => a.base_code === baseCode);
                                            return (
                                                <div key={baseCode} className="bg-slate-50 rounded-[24px] p-5 border border-slate-100 space-y-4">
                                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/60 pb-3.5 gap-2">
                                                        <div>
                                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Base de Origem</span>
                                                            <h4 className="font-black text-slate-800 text-sm flex items-center gap-2 mt-0.5">
                                                                {getFriendlyName(baseCode)}
                                                                <span className="font-mono text-[9px] text-slate-400 bg-white border border-slate-100 px-1.5 py-0.5 rounded">{baseCode}</span>
                                                            </h4>
                                                        </div>
                                                        <span className="text-sm font-black text-indigo-600 bg-indigo-50 border border-indigo-100 px-3.5 py-1.5 rounded-xl self-start sm:self-center">
                                                            R$ {parseFloat(simResults.base_amounts[baseCode] || simResults.summary.base_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                        </span>
                                                    </div>
                                                    
                                                    <div className="space-y-3">
                                                        {baseAllocations.map((alloc, idx) => {
                                                            const isDerived = Object.keys(simResults.base_amounts).includes(alloc.destination_account);
                                                            return (
                                                                <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm gap-4 hover:border-indigo-100 transition-all">
                                                                    <div className="flex items-start gap-3">
                                                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold flex-shrink-0 mt-0.5 ${isDerived ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                                                            {isDerived ? <ChevronRight className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                                                                        </div>
                                                                        <div>
                                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                                <span className="font-bold text-slate-800 text-sm">{getFriendlyName(alloc.destination_account)}</span>
                                                                                <span className="font-mono text-[9px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded uppercase tracking-wider">{alloc.destination_account}</span>
                                                                                {isDerived && (
                                                                                    <span className="text-[8px] font-bold uppercase tracking-widest bg-indigo-50 border border-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-md">Gera Nova Base</span>
                                                                                )}
                                                                            </div>
                                                                            <p className="text-xs text-slate-500 font-semibold mt-0.5">{getFriendlyDesc(alloc.destination_account)}</p>
                                                                        </div>
                                                                    </div>
                                                                    
                                                                    <div className="flex items-center justify-between sm:justify-end gap-8 border-t sm:border-t-0 border-slate-50 pt-3 sm:pt-0">
                                                                        <div className="text-left sm:text-right">
                                                                            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Percentual</span>
                                                                            <span className="text-xs font-bold text-slate-650">{alloc.is_residual ? 'Residual' : `${parseFloat(alloc.display_percentage || alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}</span>
                                                                        </div>
                                                                        <div className="text-right">
                                                                            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Valor Distribuído</span>
                                                                            <span className="text-sm font-black text-slate-800">
                                                                                R$ {parseFloat(alloc.allocated_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Card 5: Detalhamento por Conta (Table) */}
                            <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm overflow-hidden">
                                <div className="flex items-center gap-2 mb-6">
                                    <Sliders className="w-5 h-5 text-indigo-600" />
                                    <h3 className="font-black text-slate-800 tracking-tight text-lg">5. Detalhamento por Conta Contábil</h3>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm border-collapse">
                                        <thead>
                                            <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
                                                <th className="px-6 py-4">Conta Contábil</th>
                                                <th className="px-6 py-4">Tipo de Lançamento</th>
                                                <th className="px-6 py-4">Base Aplicada</th>
                                                <th className="px-6 py-4 text-center">Percentual</th>
                                                <th className="px-6 py-4 text-right">Valor (BRL)</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                                            {simResults?.allocations.map((alloc, idx) => {
                                                const isAuthor = alloc.destination_account === 'AUTHOR_PAYABLE' || alloc.destination_account === 'SERVICE_PROVIDER_PAYABLE';
                                                const isPlatform = alloc.destination_account === 'PLATFORM_NET_REVENUE';
                                                
                                                return (
                                                    <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                                        <td className="px-6 py-4">
                                                            <div className="font-bold text-slate-800">{getFriendlyName(alloc.destination_account)}</div>
                                                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                                                <span className="font-mono text-[9px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-1 py-0.2 rounded uppercase tracking-wider">{alloc.destination_account}</span>
                                                                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">• {alloc.rule_name}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            {isAuthor ? (
                                                                <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold uppercase tracking-wider">Repasse</span>
                                                            ) : isPlatform ? (
                                                                <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-lg text-xs font-bold uppercase tracking-wider">Receita</span>
                                                            ) : (
                                                                <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold uppercase tracking-wider">Provisão / Reserva</span>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <span className="bg-slate-100 text-slate-500 text-xs px-2 py-0.5 rounded font-bold">{alloc.base_code}</span>
                                                        </td>
                                                        <td className="px-6 py-4 text-center font-bold text-slate-600">
                                                            {alloc.is_residual ? '— (Residual)' : `${parseFloat(alloc.display_percentage || alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}
                                                        </td>
                                                        <td className="px-6 py-4 text-right font-black text-slate-800">
                                                            R$ {parseFloat(alloc.allocated_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                            {/* Total Row */}
                                            {simResults && (
                                                <tr className="bg-slate-50/50 font-black border-t-2 border-slate-100">
                                                    <td className="px-6 py-4 text-slate-800 font-black">TOTAL</td>
                                                    <td className="px-6 py-4"></td>
                                                    <td className="px-6 py-4"></td>
                                                    <td className="px-6 py-4 text-center text-slate-500">100,00%</td>
                                                    <td className="px-6 py-4 text-right text-indigo-600 text-lg">
                                                        R$ {parseFloat(simResults.summary.gross_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-4">
                                    * Os valores exibidos são simulados e podem sofrer variações devido a arredondamentos financeiros conforme sua configuração.
                                </p>
                            </div>

                            {/* Card 6: Resultado da Simulação */}
                            {simResults && (
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                    {/* Left: Summary Numbers */}
                                    <div className="md:col-span-12 bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                                        <div className="flex items-center gap-2 mb-2">
                                            <TrendingUp className="w-5 h-5 text-indigo-600" />
                                            <h3 className="font-black text-slate-800 tracking-tight text-lg">6. Resultado da Simulação</h3>
                                        </div>

                                        <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 flex items-start gap-3">
                                            <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                                            <div>
                                                <h4 className="font-bold text-emerald-800 text-sm">Simulação concluída com sucesso!</h4>
                                                <p className="text-xs font-semibold text-emerald-700/80 mt-0.5">A distribuição está balanceada sem sobras contábeis.</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2 border-t border-slate-100 pt-4">
                                            <div className="flex justify-between text-sm font-semibold">
                                                <span className="text-slate-500">Valor Bruto da Venda</span>
                                                <span className="text-slate-800">R$ {parseFloat(simResults.summary.gross_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            <div className="flex justify-between text-sm font-semibold">
                                                <span className="text-slate-500">Taxa do Gateway ({simInputs.gateway_type === 'pagbank' ? 'PagBank' : (simInputs.gateway_type === 'stripe' ? 'Stripe' : 'Nenhum')})</span>
                                                <span className="text-rose-500">- R$ {parseFloat(simResults.summary.gateway_fee).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            <div className="flex justify-between text-sm font-bold border-t border-dashed border-slate-100 pt-2 text-indigo-600">
                                                <span>Valor Líquido (Base da Distribuição)</span>
                                                <span>R$ {parseFloat(simResults.summary.base_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* 2. AUDIT VIEW                                             */}
                {/* ========================================================= */}
                {activeTab === 'auditoria' && (
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                        {/* LEFT COLUMN: TRANSACTION SELECTION */}
                        <div className="xl:col-span-4 space-y-6">
                            <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm">
                                <h3 className="font-black text-slate-800 tracking-tight text-lg mb-4 flex items-center gap-2">
                                    <Search className="w-5 h-5 text-indigo-600" />
                                    Selecionar Transação
                                </h3>

                                <div className="relative mb-4">
                                    <input 
                                        type="text" 
                                        placeholder="Buscar ID, Evento ou Descrição..." 
                                        value={searchTerm}
                                        onChange={e => setSearchTerm(e.target.value)}
                                        className="w-full border border-slate-200 rounded-2xl pl-12 pr-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                    />
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                </div>

                                <div className="space-y-2 max-h-[500px] overflow-y-auto custom-scrollbar pr-1">
                                    {filteredRecentEntries.length === 0 ? (
                                        <div className="text-center py-8 text-slate-400 font-medium text-xs">
                                            Nenhum lançamento contábil recente.
                                        </div>
                                    ) : (
                                        filteredRecentEntries.map(entry => (
                                            <button
                                                key={entry.id}
                                                onClick={() => runAudit(entry.id)}
                                                className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between group transition-all ${selectedAuditId === entry.id ? 'border-indigo-600 bg-indigo-50/30' : 'border-slate-100 hover:border-indigo-100 bg-slate-50/50'}`}
                                            >
                                                <div className="min-w-0">
                                                    <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">DIÁRIO ID: {entry.id}</span>
                                                    <h4 className="font-bold text-slate-800 truncate mt-0.5">{entry.description}</h4>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">{entry.financial_event_id}</span>
                                                        <span className="text-slate-400 text-[10px] font-medium">{entry.created_at}</span>
                                                    </div>
                                                </div>
                                                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 transition-colors flex-shrink-0 ml-2" />
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* RIGHT COLUMN: AUDIT COMPARISONS */}
                        <div className="xl:col-span-8 space-y-6">
                            {auditLoading && (
                                <div className="bg-white rounded-[32px] p-20 border border-slate-100 shadow-sm flex flex-col items-center justify-center gap-4">
                                    <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
                                    <h4 className="font-black text-slate-800">Processando auditoria profunda contábil...</h4>
                                </div>
                            )}

                            {!auditLoading && !auditReport && (
                                <div className="bg-white rounded-[32px] p-20 border border-dashed border-slate-200 text-center">
                                    <div className="w-16 h-16 bg-slate-50 border border-slate-100 text-slate-400 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 shadow-sm">
                                        <ShieldCheck className="w-10 h-10 text-slate-400" />
                                    </div>
                                    <h3 className="text-lg font-black text-slate-700">Selecione um lançamento ao lado</h3>
                                    <p className="text-slate-500 font-medium mt-1 max-w-md mx-auto">Selecione uma transação da lista para comparar os lançamentos do ledger com as regras de distribuição.</p>
                                </div>
                            )}

                            {!auditLoading && auditReport && (
                                <>
                                    {/* Export Top Actions */}
                                    <div className="flex items-center justify-end gap-3 mb-4">
                                        <button onClick={() => handleExport('PDF', 'Relatório de Auditoria')} className="py-2 px-4 bg-white border border-slate-200 shadow-sm font-bold text-xs text-slate-700 rounded-xl transition-all hover:bg-slate-50 hover:shadow flex items-center justify-center gap-2">
                                            <FileText className="w-4 h-4 text-indigo-600" />
                                            Exportar (PDF)
                                        </button>
                                        <button onClick={() => handleExport('CSV', 'Relatório de Auditoria', 'audit_structure')} className="py-2 px-4 bg-white border border-slate-200 shadow-sm font-bold text-xs text-slate-700 rounded-xl transition-all hover:bg-slate-50 hover:shadow flex items-center justify-center gap-2">
                                            <Download className="w-4 h-4 text-emerald-600" />
                                            Exportar Estrutura (CSV)
                                        </button>
                                        <button onClick={() => handleExport('CSV', 'Relatório de Auditoria', 'audit_comparison')} className="py-2 px-4 bg-white border border-slate-200 shadow-sm font-bold text-xs text-slate-700 rounded-xl transition-all hover:bg-slate-50 hover:shadow flex items-center justify-center gap-2">
                                            <Download className="w-4 h-4 text-emerald-600" />
                                            Exportar Comparativo (CSV)
                                        </button>
                                        <div className="w-px h-6 bg-slate-200 mx-1"></div>
                                        <button 
                                            onClick={handleReprocessAudit}
                                            className="py-2 px-4 bg-slate-900 hover:bg-slate-800 font-bold text-xs text-white shadow-sm rounded-xl transition-all flex items-center justify-center gap-2 hover:shadow-md active:scale-95"
                                        >
                                            <RefreshCw className="w-4 h-4 text-indigo-300" />
                                            Reprocessar
                                        </button>
                                    </div>

                                    {/* Row 1: Transaction Information & Rules Applied */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Card 1: Informações da Transação */}
                                        <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse"></div>
                                                <h3 className="font-black text-slate-800 tracking-tight text-lg">1. Informações da Transação</h3>
                                            </div>

                                            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm font-semibold">
                                                <div>
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">ID da Transação</span>
                                                    <span className="text-indigo-600 font-bold">{auditReport.transaction_info.financial_event_id}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Data da Transação</span>
                                                    <span className="text-slate-700">{auditReport.transaction_info.date}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Valor Cobrado do Cliente</span>
                                                    <span className="text-emerald-600 font-black">R$ {auditReport.transaction_info.gross_amount}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Meio de Pagamento</span>
                                                    <span className="text-slate-700">{auditReport.transaction_info.payment_method}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Card 2: Regras Aplicadas */}
                                        <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse"></div>
                                                <h3 className="font-black text-slate-800 tracking-tight text-lg">2. Regras Aplicadas</h3>
                                            </div>

                                            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm font-semibold">
                                                <div>
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Conjunto de Regras</span>
                                                    <span className="text-slate-700">{auditReport.rules_applied.name}</span>
                                                </div>
                                                <div>
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Versão da Regra</span>
                                                    <span className="px-2 py-0.5 bg-purple-50 border border-purple-100 text-purple-600 font-bold rounded text-xs">{auditReport.rules_applied.version}</span>
                                                </div>
                                                <div className="col-span-2">
                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Base Principal</span>
                                                    <span className="bg-slate-100 text-slate-500 text-xs px-2 py-0.5 rounded font-bold">{auditReport.rules_applied.base}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Row 1.5: Audit Tree View (Árvore de Bases e Repasses) */}
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm relative overflow-hidden">
                                        <div className="flex items-center justify-between mb-8">
                                            <div className="flex items-center gap-2">
                                                <Layers className="w-5 h-5 text-indigo-600" />
                                                <h3 className="font-black text-slate-800 tracking-tight text-lg">3. Estrutura de Distribuição (Árvore de Bases e Repasses)</h3>
                                            </div>
                                            <button 
                                                onClick={() => setAuditViewMode(prev => prev === 'tree' ? 'list' : 'tree')} 
                                                className="text-xs font-bold text-indigo-600 hover:underline bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-100 transition-all hover:bg-indigo-100"
                                            >
                                                {auditViewMode === 'tree' ? 'Ver como lista' : 'Ver como árvore'}
                                            </button>
                                        </div>

                                        {auditViewMode === 'tree' && auditReport.tree && (
                                            <div className="w-full space-y-8 py-4 relative overflow-x-auto min-w-[700px] select-none">
                                                {/* Show Gross Sale and Interest Fee Subtraction when applicable or for credit cards */}
                                                {(parseFloat(auditReport.transaction_info?.interest_fee_raw || '0') > 0 || auditReport.transaction_info?.payment_method === 'Cartão de Crédito') && (
                                                    <>
                                                        <div className="flex justify-center">
                                                            <div className="flex flex-col items-center bg-slate-800 text-white rounded-3xl p-5 w-60 border border-slate-700 shadow-xl opacity-90 transition-all hover:scale-[1.02]">
                                                                <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">VALOR FINAL</span>
                                                                <h4 className="font-black text-center text-sm text-slate-200 mt-1 uppercase tracking-wider">COBRADO DO CLIENTE</h4>
                                                                <span className="text-xl font-black text-white mt-2">R$ {parseFloat(auditReport.transaction_info.gross_amount_raw).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-center h-12 relative my-2">
                                                            <div className="w-0.5 h-full bg-slate-200"></div>
                                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-rose-200 text-rose-600 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm whitespace-nowrap flex items-center gap-1.5 z-10">
                                                                <Minus className="w-3 h-3" />
                                                                <span>
                                                                    Juros de Parcelamento (R$ {parseFloat(auditReport.transaction_info.interest_fee_raw).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                                                                </span>
                                                                <span className="bg-rose-500 text-white px-1.5 py-0.5 rounded text-[10px] ml-0.5 shadow-sm font-black tracking-wide">
                                                                    {parseFloat(auditReport.transaction_info.gross_amount_raw) > 0 
                                                                        ? (parseFloat(auditReport.transaction_info.interest_fee_raw) / parseFloat(auditReport.transaction_info.gross_amount_raw) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                                                                        : '0,00'}%
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </>
                                                )}
                                                {/* Optional: Show Intermediate Gateway Gross if Gateway Fee exists */}
                                                {parseFloat(auditReport.transaction_info?.gateway_fee_raw || '0') > 0 && (
                                                    <>
                                                        <div className="flex justify-center h-8 relative my-0">
                                                            <div className="w-0.5 h-full bg-slate-200"></div>
                                                        </div>
                                                        <div className="flex justify-center">
                                                            <div className="flex flex-col items-center bg-slate-800 text-white rounded-3xl p-4 w-56 border border-slate-700 shadow-md opacity-90 transition-all hover:scale-[1.02]">
                                                                <span className="text-[9px] font-black tracking-widest text-slate-400 uppercase">VALOR BRUTO</span>
                                                                <h4 className="font-black text-center text-xs text-slate-200 mt-1 uppercase tracking-wider">GATEWAY</h4>
                                                                <span className="text-lg font-black text-white mt-1">
                                                                    R$ {(parseFloat(auditReport.transaction_info?.net_amount_raw || '0') + parseFloat(auditReport.transaction_info?.gateway_fee_raw || '0')).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-center h-12 relative my-2">
                                                            <div className="w-0.5 h-full bg-slate-200"></div>
                                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-rose-200 text-rose-600 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm whitespace-nowrap flex items-center gap-1.5 z-10">
                                                                <img src="/images/icons-pay/pagbank.svg" alt="PagBank" className="h-4 w-auto object-contain" />
                                                                <span>
                                                                    Taxa (R$ {parseFloat(auditReport.transaction_info.gateway_fee_raw).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                                                                </span>
                                                                <span className="bg-rose-500 text-white px-1.5 py-0.5 rounded text-[10px] ml-0.5 shadow-sm font-black tracking-wide">
                                                                    {(parseFloat(auditReport.transaction_info.net_amount_raw) + parseFloat(auditReport.transaction_info.gateway_fee_raw)) > 0 
                                                                        ? (parseFloat(auditReport.transaction_info.gateway_fee_raw) / (parseFloat(auditReport.transaction_info.net_amount_raw) + parseFloat(auditReport.transaction_info.gateway_fee_raw)) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                                                                        : '0,00'}%
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </>
                                                )}

                                                {/* Row 1: Root Base (GROSS_SALE) */}
                                                <div className="flex justify-center">
                                                    <div className="flex flex-col items-center bg-slate-900 text-white rounded-3xl p-5 w-60 border-2 border-indigo-500/20 shadow-xl transition-all hover:scale-[1.02]">
                                                        <span className="text-[10px] font-black tracking-widest text-indigo-300 uppercase">{(parseFloat(auditReport.transaction_info?.gateway_fee_raw || '0') > 0) ? 'BASE LÍQUIDA (SPLIT)' : 'BASE RAIZ'}</span>
                                                        <h4 className="font-black text-center text-sm text-indigo-100 mt-1 uppercase tracking-wider">{(parseFloat(auditReport.transaction_info?.gateway_fee_raw || '0') > 0) ? 'RECEITA LÍQUIDA' : getFriendlyName('GROSS_SALE')}</h4>
                                                        <span className="font-mono text-[9px] font-black text-slate-400 bg-slate-800 px-2 py-0.5 rounded mt-1.5 tracking-wider">GROSS_SALE</span>
                                                        <span className="text-xl font-black text-emerald-400 mt-2">R$ {parseFloat(auditReport.transaction_info?.net_amount_raw || auditReport.transaction_info?.gross_amount_raw || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                                    </div>
                                                </div>

                                                {/* Row 1.5: Gross Deductions (Dynamic - Only when NET_AFTER_PROMOTER exists) */}
                                                {auditReport.tree.some(a => a.destination_account === 'NET_AFTER_PROMOTER' || a.base_code === 'NET_AFTER_PROMOTER') && auditReport.tree.filter(a => a.base_code === 'GROSS_SALE' && a.destination_account !== 'NET_AFTER_PROMOTER').map((alloc, idx) => (
                                                    <div key={idx} className="flex justify-center h-12 relative my-2">
                                                        <div className="w-0.5 h-full bg-slate-200"></div>
                                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white border border-amber-200 text-amber-600 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm whitespace-nowrap flex items-center gap-1.5 z-10 hover:scale-105 transition-transform cursor-default">
                                                            <Minus className="w-3 h-3" />
                                                            <span>{getFriendlyName(alloc.destination_account)}</span>
                                                            <span>(R$ {parseFloat(alloc.allocated_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})</span>
                                                            <span className="bg-amber-500 text-white px-1.5 py-0.5 rounded text-[10px] ml-0.5 shadow-sm font-black tracking-wide">
                                                                {parseFloat(alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                                
                                                {/* Row 1.6: Net After Promoter (Dynamic Residual) */}
                                                {auditReport.tree.some(a => a.base_code === 'GROSS_SALE' && a.destination_account === 'NET_AFTER_PROMOTER') && (
                                                    <div className="flex justify-center">
                                                        <div className="flex flex-col items-center bg-slate-800 text-white rounded-3xl p-5 w-60 border border-amber-500/20 shadow-xl transition-all hover:scale-[1.02]">
                                                            <span className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                                                                BASE DE CÁLCULO ({parseFloat(auditReport.tree.find(a => a.base_code === 'GROSS_SALE' && a.destination_account === 'NET_AFTER_PROMOTER')?.percentage || 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
                                                            </span>
                                                            <h4 className="font-black text-center text-sm text-slate-200 mt-1 uppercase tracking-wider">SALDO LÍQUIDO</h4>
                                                            <span className="font-mono text-[9px] font-black text-slate-400 bg-slate-700 px-2 py-0.5 rounded mt-1.5 tracking-wider">NET_AFTER_PROMOTER</span>
                                                            <span className="text-xl font-black text-emerald-400 mt-2">
                                                                R$ {parseFloat(auditReport.tree.find(a => a.base_code === 'GROSS_SALE' && a.destination_account === 'NET_AFTER_PROMOTER')?.allocated_amount || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Connector Lines */}
                                                <div className="flex justify-center h-8 relative">
                                                    <div className="w-0.5 h-full bg-slate-200 z-0"></div>
                                                </div>

                                                {/* Row 2: Derived Bases Split */}
                                                {(() => {
                                                    const authorAlloc = auditReport.tree.find(a => 
                                                        a.destination_account === 'SERVICE_PROVIDER_PAYABLE' || 
                                                        a.destination_account === 'AUTHOR_PAYABLE'
                                                    );
                                                    const isService = Boolean(authorAlloc && authorAlloc.destination_account === 'SERVICE_PROVIDER_PAYABLE');
                                                    const hasAuthor = Boolean(authorAlloc && (parseFloat(authorAlloc.allocated_amount || '0') > 0 || parseFloat(authorAlloc.percentage || '0') > 0));
                                                    const authorPercent = authorAlloc ? parseFloat(authorAlloc.percentage || '0') : 0;
                                                    const platformPercent = hasAuthor ? (100 - authorPercent) : 100;

                                                    const leftAccountCode = isService ? 'SERVICE_PROVIDER_PAYABLE' : 'AUTHOR_PAYABLE';
                                                    const leftBaseCode = isService ? 'SERVICE_GROSS' : 'AUTHOR_GROSS';
                                                    const leftTitle = isService ? 'Faturamento de Serviços Prestados' : getFriendlyName('AUTHOR_GROSS');
                                                    const leftLabel = isService ? 'Remuneração por Serviços Prestados' : getFriendlyName('AUTHOR_PAYABLE');

                                                    return hasAuthor ? (
                                                        <div className="grid grid-cols-2 gap-8 max-w-4xl mx-auto relative pt-4">
                                                            {/* Connector Bar */}
                                                            <div className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-slate-200"></div>
                                                            
                                                            {/* Derived Base Left: Author Gross / Service Gross */}
                                                            <div className="flex flex-col items-center">
                                                                <div className="absolute top-0 left-1/4 w-0.5 h-4 bg-slate-200"></div>
                                                                <div className="bg-white rounded-3xl p-5 w-60 border border-slate-100 shadow-md flex flex-col items-center transition-all hover:scale-[1.02] gap-1">
                                                                    <span className="text-[9px] font-black text-slate-400 tracking-wider uppercase">
                                                                        NÓ INTERMEDIÁRIO ({authorPercent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
                                                                    </span>
                                                                    <h4 className="font-black text-slate-800 text-center text-sm">{leftTitle}</h4>
                                                                    <span className="font-mono text-[9px] text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">{leftBaseCode}</span>
                                                                    <span className="text-lg font-black text-indigo-600 mt-1">
                                                                        R$ {parseFloat(authorAlloc?.allocated_amount || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                    </span>
                                                                    
                                                                    {/* Leaf Splits directly */}
                                                                    <div className="w-full border-t border-slate-100 pt-3 mt-2">
                                                                        <div className="flex flex-col bg-emerald-50 text-emerald-800 px-3.5 py-2.5 rounded-2xl border border-emerald-100 text-xs font-bold space-y-1">
                                                                             <div className="flex items-center justify-between">
                                                                                 <span>{leftLabel}</span>
                                                                                 <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded text-[10px]">
                                                                                     {authorPercent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                                                                                 </span>
                                                                             </div>
                                                                             <span className="font-mono text-[8px] font-bold text-slate-400 uppercase tracking-wider">{leftAccountCode}</span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Derived Base Right: Platform Gross */}
                                                            <div className="flex flex-col items-center">
                                                                <div className="absolute top-0 right-1/4 w-0.5 h-4 bg-slate-200"></div>
                                                                <div className="bg-white rounded-3xl p-5 w-60 border border-slate-100 shadow-md flex flex-col items-center transition-all hover:scale-[1.02] gap-1">
                                                                    <span className="text-[9px] font-black text-slate-400 tracking-wider uppercase">
                                                                        NÓ INTERMEDIÁRIO ({platformPercent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)
                                                                    </span>
                                                                    <h4 className="font-black text-slate-800 text-center text-sm">{getFriendlyName('PLATFORM_GROSS')}</h4>
                                                                    <span className="font-mono text-[9px] text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">PLATFORM_GROSS</span>
                                                                    <span className="text-lg font-black text-indigo-600 mt-1">
                                                                        R$ {parseFloat(auditReport.tree.find(a => a.destination_account === 'PLATFORM_GROSS' || a.base_code === 'PLATFORM_GROSS')?.allocated_amount || auditReport.tree.filter(a => a.base_code === 'PLATFORM_GROSS').reduce((acc, curr) => acc + parseFloat(curr.allocated_amount), 0) || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                    </span>

                                                                    {/* Leaf splits inside Platform Gross */}
                                                                    <div className="w-full space-y-1.5 border-t border-slate-100 pt-3 mt-2">
                                                                        {auditReport.tree.filter(a => a.base_code === 'PLATFORM_GROSS').map(alloc => (
                                                                            <div key={alloc.destination_account} className="flex flex-col bg-indigo-50/50 text-indigo-900 px-3 py-2 rounded-xl border border-indigo-100/30 text-[10px] font-bold space-y-0.5">
                                                                                <div className="flex items-center justify-between">
                                                                                    <span className="truncate max-w-[150px]">{getFriendlyName(alloc.destination_account)}</span>
                                                                                    <span className="text-indigo-600 bg-indigo-100/50 px-1.5 py-0.2 rounded text-[8px]">{alloc.is_residual ? 'Residual' : `${parseFloat(alloc.display_percentage || alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}</span>
                                                                                </div>
                                                                                <span className="font-mono text-[7px] font-bold text-slate-400 uppercase tracking-wider">{alloc.destination_account}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex justify-center max-w-xl mx-auto relative pt-4">
                                                            {/* Derived Base Single: Platform Gross */}
                                                            <div className="flex flex-col items-center">
                                                                <div className="bg-white rounded-3xl p-5 w-64 border border-slate-100 shadow-md flex flex-col items-center transition-all hover:scale-[1.02] gap-1">
                                                                    <span className="text-[9px] font-black text-slate-400 tracking-wider uppercase">
                                                                        NÓ INTERMEDIÁRIO (100,00%)
                                                                    </span>
                                                                    <h4 className="font-black text-slate-800 text-center text-sm">{getFriendlyName('PLATFORM_GROSS')}</h4>
                                                                    <span className="font-mono text-[9px] text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded">PLATFORM_GROSS</span>
                                                                    <span className="text-lg font-black text-indigo-600 mt-1">
                                                                        R$ {parseFloat(auditReport.tree.find(a => a.destination_account === 'PLATFORM_GROSS' || a.base_code === 'PLATFORM_GROSS')?.allocated_amount || auditReport.tree.filter(a => a.base_code === 'PLATFORM_GROSS').reduce((acc, curr) => acc + parseFloat(curr.allocated_amount), 0) || '0').toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                    </span>

                                                                    {/* Leaf splits inside Platform Gross */}
                                                                    <div className="w-full space-y-1.5 border-t border-slate-100 pt-3 mt-2">
                                                                        {auditReport.tree.filter(a => a.base_code === 'PLATFORM_GROSS').map(alloc => (
                                                                            <div key={alloc.destination_account} className="flex flex-col bg-indigo-50/50 text-indigo-900 px-3 py-2 rounded-xl border border-indigo-100/30 text-[10px] font-bold space-y-0.5">
                                                                                <div className="flex items-center justify-between">
                                                                                    <span className="truncate max-w-[150px]">{getFriendlyName(alloc.destination_account)}</span>
                                                                                    <span className="text-indigo-600 bg-indigo-100/50 px-1.5 py-0.2 rounded text-[8px]">{alloc.is_residual ? 'Residual' : `${parseFloat(alloc.display_percentage || alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}</span>
                                                                                </div>
                                                                                <span className="font-mono text-[7px] font-bold text-slate-400 uppercase tracking-wider">{alloc.destination_account}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        )}

                                        {/* MODO LISTA HIERÁRQUICA E ACESSÍVEL PARA AUDITORIA */}
                                        {auditViewMode === 'list' && auditReport.tree && (
                                            <div className="space-y-6 py-2 mt-4">
                                                {Object.keys(auditReport.tree.reduce((acc, alloc) => {
                                                    if (!acc[alloc.base_code]) acc[alloc.base_code] = [];
                                                    acc[alloc.base_code].push(alloc);
                                                    return acc;
                                                }, {})).map((baseCode) => {
                                                    const baseAllocations = auditReport.tree.filter(a => a.base_code === baseCode);
                                                    const baseAmount = baseCode === 'GROSS_SALE' 
                                                        ? parseFloat(auditReport.transaction_info?.net_amount_raw || auditReport.transaction_info?.gross_amount_raw || '0')
                                                        : parseFloat(auditReport.tree.find(a => a.destination_account === baseCode)?.allocated_amount || '0');
                                                    
                                                    return (
                                                        <div key={baseCode} className="bg-slate-50 rounded-[24px] p-5 border border-slate-100 space-y-4">
                                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/60 pb-3.5 gap-2">
                                                                <div>
                                                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Base de Origem</span>
                                                                    <h4 className="font-black text-slate-800 text-sm flex items-center gap-2 mt-0.5">
                                                                        {getFriendlyName(baseCode)}
                                                                        <span className="font-mono text-[9px] text-slate-400 bg-white border border-slate-100 px-1.5 py-0.5 rounded">{baseCode}</span>
                                                                    </h4>
                                                                </div>
                                                                <span className="text-sm font-black text-indigo-600 bg-indigo-50 border border-indigo-100 px-3.5 py-1.5 rounded-xl self-start sm:self-center">
                                                                    R$ {baseAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                </span>
                                                            </div>
                                                            
                                                            <div className="space-y-3">
                                                                {baseAllocations.map((alloc, idx) => {
                                                                    const isDerived = auditReport.tree.some(a => a.base_code === alloc.destination_account);
                                                                    return (
                                                                        <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white rounded-2xl border border-slate-100 shadow-sm gap-4 hover:border-indigo-100 transition-all">
                                                                            <div className="flex items-start gap-3">
                                                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold flex-shrink-0 mt-0.5 ${isDerived ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                                                                    {isDerived ? <ChevronRight className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                                                                                </div>
                                                                                <div>
                                                                                    <div className="flex items-center gap-2 flex-wrap">
                                                                                        <span className="font-bold text-slate-800 text-sm">{getFriendlyName(alloc.destination_account)}</span>
                                                                                        <span className="font-mono text-[9px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded uppercase tracking-wider">{alloc.destination_account}</span>
                                                                                        {isDerived && (
                                                                                            <span className="text-[8px] font-bold uppercase tracking-widest bg-indigo-50 border border-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-md">Gera Nova Base</span>
                                                                                        )}
                                                                                    </div>
                                                                                    <p className="text-xs text-slate-500 font-semibold mt-0.5">{getFriendlyDesc(alloc.destination_account)}</p>
                                                                                </div>
                                                                            </div>
                                                                            
                                                                            <div className="flex items-center justify-between sm:justify-end gap-8 border-t sm:border-t-0 border-slate-50 pt-3 sm:pt-0">
                                                                                <div className="text-left sm:text-right">
                                                                                    <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Percentual</span>
                                                                                    <span className="text-xs font-bold text-slate-650">{alloc.is_residual ? 'Residual' : `${parseFloat(alloc.display_percentage || alloc.percentage).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}</span>
                                                                                </div>
                                                                                <div className="text-right">
                                                                                    <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-widest">Valor Distribuído</span>
                                                                                    <span className="text-sm font-black text-slate-800">
                                                                                        R$ {parseFloat(alloc.allocated_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Row 2: Expected vs Executed Comparison Table */}
                                    <div className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm overflow-hidden">
                                        <div className="flex items-center gap-2 mb-6">
                                            <CheckCircle className="w-5 h-5 text-indigo-600" />
                                            <h3 className="font-black text-slate-800 tracking-tight text-lg">4. Comparativo: Esperado vs. Executado</h3>
                                        </div>

                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm border-collapse">
                                                <thead>
                                                    <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
                                                        <th className="px-6 py-4">Conta Contábil</th>
                                                        <th className="px-6 py-4 text-right">Esperado (BRL)</th>
                                                        <th className="px-6 py-4 text-right">Executado (BRL)</th>
                                                        <th className="px-6 py-4 text-right">Diferença (BRL)</th>
                                                        <th className="px-6 py-4 text-center">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                                                    {auditReport.comparison.map((row, idx) => {
                                                        const isOk = row.status === 'OK';
                                                        const hasSplits = (row.account === 'AUTHOR_PAYABLE' || row.account === 'SERVICE_PROVIDER_PAYABLE' || row.account === 'PROMOTER_COMMISSION_PAYABLE') && row.composer_splits && row.composer_splits.length > 0;
                                                        
                                                        return (
                                                            <React.Fragment key={idx}>
                                                                <tr className="hover:bg-slate-50/50 transition-colors">
                                                                    <td className="px-6 py-4">
                                                                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                                                                            {hasSplits ? (
                                                                                <button 
                                                                                    onClick={() => setComposersExpanded(!composersExpanded)} 
                                                                                    className="flex items-center gap-1.5 hover:text-indigo-650 transition-colors focus:outline-none text-left"
                                                                                    title={composersExpanded ? "Ocultar divisões" : "Mostrar divisões"}
                                                                                >
                                                                                    {getFriendlyName(row.account)}
                                                                                    <svg 
                                                                                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${composersExpanded ? 'rotate-90' : ''}`} 
                                                                                        fill="none" 
                                                                                        stroke="currentColor" 
                                                                                        strokeWidth="2.5" 
                                                                                        viewBox="0 0 24 24"
                                                                                    >
                                                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                                                                    </svg>
                                                                                </button>
                                                                            ) : (
                                                                                getFriendlyName(row.account)
                                                                            )}
                                                                        </div>
                                                                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                                                            <span className="font-mono text-[9px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-1.5 py-0.5 rounded inline-block uppercase tracking-wider">{row.account}</span>
                                                                            {hasSplits && (
                                                                                <button 
                                                                                    onClick={() => setComposersExpanded(!composersExpanded)}
                                                                                    className="font-sans text-[9px] font-black text-indigo-650 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 hover:text-indigo-700 px-1.5 py-0.5 rounded inline-block uppercase tracking-wider transition-colors"
                                                                                >
                                                                                    {composersExpanded ? 'Ocultar Detalhes' : 'Ver Detalhes'} ({row.composer_splits.length})
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-6 py-4 text-right text-slate-500">R$ {parseFloat(row.expected).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                                                    <td className="px-6 py-4 text-right text-slate-800 font-bold">R$ {parseFloat(row.executed).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                                                    <td className={`px-6 py-4 text-right font-black ${parseFloat(row.difference) !== 0 ? 'text-rose-500' : 'text-slate-400'}`}>
                                                                        R$ {parseFloat(row.difference).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                    </td>
                                                                    <td className="px-6 py-4 text-center">
                                                                        {isOk ? (
                                                                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-xl border border-emerald-100 text-xs font-bold uppercase tracking-wider">
                                                                                <CheckCircle className="w-3.5 h-3.5" /> OK
                                                                            </span>
                                                                        ) : (
                                                                            <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 px-2.5 py-1 rounded-xl border border-rose-100 text-xs font-bold uppercase tracking-wider">
                                                                                <AlertTriangle className="w-3.5 h-3.5 animate-bounce" /> Divergente
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                                {hasSplits && composersExpanded && row.composer_splits.map((split, sIdx) => {
                                                                    const isSplitOk = split.status === 'OK';
                                                                    const isPromoter = split.type === 'promoter';
                                                                    return (
                                                                        <tr key={`split-${sIdx}`} className="bg-slate-50/30 border-l-4 border-indigo-500/70 hover:bg-slate-100/50 transition-colors">
                                                                            <td className="pl-12 pr-6 py-3">
                                                                                <div className="flex items-center gap-2.5">
                                                                                    {isPromoter ? (
                                                                                        <svg className="w-4 h-4 text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                                                                                        </svg>
                                                                                    ) : (
                                                                                        <svg className="w-4 h-4 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v8a2 2 0 002 2h12m-3-3l3 3-3 3" />
                                                                                        </svg>
                                                                                    )}
                                                                                    <div>
                                                                                        <div className="font-bold text-slate-700 text-xs">{split.name}</div>
                                                                                        <div className="flex items-center gap-2 mt-0.5">
                                                                                            <span className={`text-[9px] font-bold border px-1 py-0.2 rounded inline-block uppercase tracking-wider ${isPromoter ? 'text-blue-500 bg-blue-50 border-blue-200/60' : 'text-slate-400 bg-slate-100 border-slate-200/60'}`}>
                                                                                                {isPromoter ? 'Comissão de Promoter' : 'Divisão de Royalties'}
                                                                                            </span>
                                                                                            {split.user_id && (
                                                                                                <a 
                                                                                                    href={route('minha-conta.pagamentos', { user_id: split.user_id })} 
                                                                                                    target="_blank"
                                                                                                    rel="noreferrer"
                                                                                                    className="inline-flex items-center gap-1 text-[9px] font-bold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-1 py-0.2 rounded transition-colors"
                                                                                                >
                                                                                                    <FileText className="w-2.5 h-2.5" />
                                                                                                    Ver Extrato
                                                                                                </a>
                                                                                            )}
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            </td>
                                                                            <td className="px-6 py-3 text-right text-slate-500 text-xs">R$ {parseFloat(split.expected).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                                                            <td className="px-6 py-3 text-right text-slate-700 font-bold text-xs">R$ {parseFloat(split.executed).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                                                            <td className={`px-6 py-3 text-right font-black text-xs ${parseFloat(split.difference) !== 0 ? 'text-rose-500' : 'text-slate-400'}`}>
                                                                                R$ {parseFloat(split.difference).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                                            </td>
                                                                            <td className="px-6 py-3 text-center">
                                                                                {isSplitOk ? (
                                                                                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-lg border border-emerald-100/50 text-[10px] font-bold uppercase tracking-wider">
                                                                                        <CheckCircle className="w-3 h-3" /> OK
                                                                                    </span>
                                                                                ) : (
                                                                                    <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 px-2 py-0.5 rounded-lg border border-rose-100/50 text-[10px] font-bold uppercase tracking-wider">
                                                                                        <AlertTriangle className="w-3 h-3 animate-pulse" /> Divergente
                                                                                    </span>
                                                                                )}
                                                                            </td>
                                                                        </tr>
                                                                    );
                                                                })}
                                                            </React.Fragment>
                                                        );
                                                    })}
                                                    {/* Total Row */}
                                                    <tr className="bg-slate-50/50 font-black border-t-2 border-slate-100">
                                                        <td className="px-6 py-4 text-slate-800 font-black">TOTAL</td>
                                                        <td className="px-6 py-4 text-right">R$ {parseFloat(auditReport.comparison.reduce((sum, r) => sum + parseFloat(r.expected), 0).toString()).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                                        <td className="px-6 py-4 text-right">R$ {parseFloat(auditReport.comparison.reduce((sum, r) => sum + parseFloat(r.executed), 0).toString()).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                                        <td className="px-6 py-4 text-right text-slate-400">R$ 0,00</td>
                                                        <td className="px-6 py-4 text-center">
                                                            <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-1 rounded-xl font-bold uppercase tracking-wider">COMPLETO</span>
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50 flex items-start gap-3 mt-6">
                                            <Info className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" />
                                            <p className="text-xs font-semibold text-indigo-700/80 leading-relaxed">
                                                Esta auditoria compara o resultado esperado (baseado nas regras vigentes) com o que foi efetivamente lançado no ledger da plataforma.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Row 3: Auditor Verdict Summary & Action Items */}
                                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                        {/* Verdict card */}
                                        <div className="md:col-span-12 bg-white rounded-[32px] p-6 border border-slate-100 shadow-sm space-y-4">
                                            <div className="flex items-center gap-2 mb-2">
                                                <ShieldCheck className="w-5 h-5 text-indigo-600" />
                                                <h3 className="font-black text-slate-800 tracking-tight text-lg">5. Auditoria da Transação</h3>
                                            </div>

                                            {auditReport.summary.status === 'VÁLIDO' ? (
                                                <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 flex items-start gap-3">
                                                    <CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                                                    <div>
                                                        <h4 className="font-bold text-emerald-800 text-sm">Todos os repasses estão corretos.</h4>
                                                        <p className="text-xs font-semibold text-emerald-700/80 mt-0.5">A distribuição executada está 100% conforme esperado.</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="bg-rose-50/50 p-4 rounded-2xl border border-rose-100 flex items-start gap-3">
                                                    <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                                                    <div>
                                                        <h4 className="font-bold text-rose-800 text-sm">Divergências encontradas no ledger!</h4>
                                                        <p className="text-xs font-semibold text-rose-700/80 mt-0.5">Algumas contas contábeis possuem valores diferentes do esperado.</p>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="grid grid-cols-2 gap-4 text-xs font-semibold border-t border-slate-100 pt-4">
                                                <div>
                                                    <span className="text-slate-400 block font-bold uppercase tracking-wider">Data da Auditoria</span>
                                                    <span className="text-slate-700">{auditReport.summary.date}</span>
                                                </div>
                                                <div>
                                                    <span className="text-slate-400 block font-bold uppercase tracking-wider">Auditor / Método</span>
                                                    <span className="text-slate-700">{auditReport.summary.auditor} ({auditReport.summary.method})</span>
                                                </div>
                                                <div className="col-span-2 grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100/50 text-center">
                                                    <div>
                                                        <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">Total Esperado</span>
                                                        <span className="text-slate-800 font-bold">R$ {auditReport.summary.total_expected}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">Total Executado</span>
                                                        <span className="text-slate-800 font-bold">R$ {auditReport.summary.total_executed}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">Diferença</span>
                                                        <span className="text-rose-500 font-black">R$ {auditReport.summary.difference}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="border-t border-slate-100 pt-4">
                                                <h4 className="font-bold text-slate-800 text-xs uppercase tracking-widest mb-3">Lançamentos (Ledger)</h4>
                                                <div className="grid grid-cols-4 gap-2 text-center text-xs font-bold">
                                                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100/50">
                                                        <span className="block text-[8px] text-slate-400 uppercase tracking-wider">Lançamentos</span>
                                                        <span className="text-slate-800 font-bold">{auditReport.summary.total_entries}</span>
                                                    </div>
                                                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100/50">
                                                        <span className="block text-[8px] text-slate-400 uppercase tracking-wider">Débitos</span>
                                                        <span className="text-slate-800 font-bold">R$ {auditReport.summary.debits}</span>
                                                    </div>
                                                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100/50">
                                                        <span className="block text-[8px] text-slate-400 uppercase tracking-wider">Créditos</span>
                                                        <span className="text-slate-800 font-bold">R$ {auditReport.summary.credits}</span>
                                                    </div>
                                                    <div className="bg-slate-50 p-2 rounded-xl border border-slate-100/50">
                                                        <span className="block text-[8px] text-slate-400 uppercase tracking-wider">Balanceado</span>
                                                        {auditReport.summary.balanced ? (
                                                            <span className="text-emerald-600 font-bold">Sim</span>
                                                        ) : (
                                                            <span className="text-rose-500 font-bold">Não</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="border-t border-slate-100 pt-4">
                                                <span className="text-slate-400 block font-bold text-xs uppercase tracking-widest mb-1">Observações</span>
                                                <p className="text-xs text-slate-500 font-semibold italic">Nenhuma observação registrada pelo sistema.</p>
                                            </div>
                                        </div>

                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
            {/* Saved Scenarios Modal */}
            {showScenariosModal && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                        <ModalHeader
                            title="Cenários Salvos"
                            subtitle="Gerencie suas simulações favoritas"
                            icon={Star}
                            onClose={() => setShowScenariosModal(false)}
                        />
                        <div className="p-6 overflow-y-auto flex-1 space-y-4">
                            {savedScenarios.length === 0 ? (
                                <div className="text-center py-12">
                                    <div className="w-16 h-16 bg-slate-100 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Info className="w-8 h-8" />
                                    </div>
                                    <h4 className="font-black text-slate-700">Nenhum cenário salvo</h4>
                                    <p className="text-sm font-semibold text-slate-500 mt-1">Crie e salve simulações para carregar rapidamente depois.</p>
                                </div>
                            ) : (
                                savedScenarios.map(scenario => (
                                    <div key={scenario.id} className="border border-slate-200 rounded-2xl p-4 flex items-center justify-between hover:border-indigo-300 transition-colors group">
                                        <div>
                                            <h4 className="font-black text-slate-800 text-sm">{scenario.name}</h4>
                                            <div className="flex items-center gap-3 mt-1 text-xs font-bold text-slate-500">
                                                <span>{new Date(scenario.date).toLocaleDateString('pt-BR')}</span>
                                                <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                                <span>R$ {parseFloat(scenario.inputs.gross_amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                                <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                                <span className="uppercase">{scenario.inputs.gateway_type}</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button 
                                                onClick={() => handleLoadScenario(scenario)}
                                                className="py-1.5 px-3 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-bold transition-colors"
                                            >
                                                Carregar
                                            </button>
                                            <button 
                                                onClick={() => handleDeleteScenario(scenario.id)}
                                                className="py-1.5 px-3 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-bold transition-colors"
                                            >
                                                Excluir
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
            
            {/* PDF Viewer Modal */}
            {viewingPdf && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                    <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-4xl h-[90vh] overflow-hidden flex flex-col">
                        <ModalHeader
                            title={viewingPdf.title}
                            subtitle="Visualização do Relatório Financeiro"
                            icon="fas fa-file-pdf"
                            onClose={() => {
                                URL.revokeObjectURL(viewingPdf.url);
                                setViewingPdf(null);
                            }}
                        >
                            <a 
                                href={viewingPdf.url} 
                                download={`${viewingPdf.title.replace(/ /g, "_")}.pdf`}
                                className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-colors border border-indigo-100 flex items-center gap-2 text-xs font-bold mr-2"
                                title="Baixar PDF"
                            >
                                <i className="fas fa-download text-xs"></i>
                                Baixar PDF
                            </a>
                        </ModalHeader>
                        <div className="flex-1 p-4 bg-slate-50 relative overflow-hidden">
                            <iframe 
                                src={viewingPdf.url} 
                                className="w-full h-full rounded-2xl border border-slate-200 bg-white" 
                                title="PDF"
                            />
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

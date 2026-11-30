import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, Link } from '@inertiajs/react';
import { 
    Save, 
    Plus, 
    Trash2, 
    Calendar, 
    AlertCircle, 
    GripVertical, 
    HelpCircle, 
    X, 
    ArrowLeft, 
    Copy, 
    CheckCircle2, 
    Sliders,
    Settings,
    Layers
} from 'lucide-react';
import Swal from 'sweetalert2';

// Modal de referência ESG
function EsgReferenceModal({ onClose }) {
    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
            <div
                className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md p-8"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-2xl flex items-center justify-center">
                            <span className="text-purple-600 text-lg">🌱</span>
                        </div>
                        <div>
                            <h3 className="font-black text-slate-800 text-base leading-tight">Destinação Assistencial / ESG</h3>
                            <p className="text-[11px] text-slate-400 font-medium mt-0.5">Referência para percentual sobre o faturamento corporativo</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400 hover:text-slate-600"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Níveis */}
                <div className="space-y-3">
                    {[
                        { pct: '0,50%', label: 'Fase mais conservadora', color: 'bg-slate-100 text-slate-700', badge: 'text-slate-500' },
                        { pct: '1,00%', label: 'Referência saudável', color: 'bg-purple-100 text-purple-800', badge: 'text-purple-700', current: true },
                        { pct: '1,50%', label: 'Maior compromisso social', color: 'bg-slate-100 text-slate-700', badge: 'text-slate-500' },
                        { pct: '2,00%', label: 'Empresa financeiramente mais madura', color: 'bg-slate-100 text-slate-700', badge: 'text-slate-500' },
                        { pct: '3,00%+', label: 'Decisão estratégica, não necessariamente recorrente', color: 'bg-slate-100 text-slate-700', badge: 'text-slate-500' },
                    ].map((item, i) => (
                        <div key={i} className={`flex items-center gap-4 p-3.5 rounded-2xl ${item.color} ${item.current ? 'ring-2 ring-purple-400 ring-offset-1' : ''}`}>
                            <span className={`font-black text-sm tabular-nums w-14 shrink-0 ${item.badge}`}>{item.pct}</span>
                            <span className="text-sm font-semibold leading-snug">{item.label}</span>
                            {item.current && (
                                <span className="ml-auto shrink-0 text-[10px] font-black uppercase bg-purple-200 text-purple-800 px-2 py-0.5 rounded-full">Atual</span>
                            )}
                        </div>
                    ))}
                </div>

                <p className="mt-5 text-[11px] text-slate-400 font-medium text-center">
                    Percentual aplicado sobre o <strong>Faturamento Corporativo (PLATFORM_GROSS)</strong>.
                </p>
            </div>
        </div>
    );
}

export default function RuleSetsEdit({ auth, initialRuleSet, ruleSets = [], bases = [], accounts = [] }) {
    const [selectedSet, setSelectedSet] = useState(initialRuleSet);
    const [showEsgModal, setShowEsgModal] = useState(false);
    
    const friendlyNames = {
        'GROSS_SALE': 'Receita Bruta de Venda',
        'AUTHOR_GROSS': 'Faturamento de Direitos Autorais',
        'PLATFORM_GROSS': 'Faturamento Corporativo (Plataforma)',
        'AUTHOR_PAYABLE': 'Direitos de Autores (Compositores)',
        'PROMOTER_COMMISSION_PAYABLE': 'Comissão de Promoters (Divulgadores)',
        'TAX_PAYABLE': 'Provisão de Impostos e Tributos',
        'CHARGEBACK_RESERVE': 'Reserva para Chargebacks (Garantia)',
        'OPERATIONAL_RESERVE': 'Reserva de Custos Operacionais',
        'CHARITY_PAYABLE': 'Doações Sociais & Fundo ESG',
        'PLATFORM_NET_REVENUE': 'Receita Líquida Real da Plataforma',
        'NET_AFTER_PROMOTER': 'Saldo Líquido Pós-Promoter',
        'GATEWAY_CLEARING': 'Conta de Compensação do Gateway',
        'PLATFORM_REVENUE': 'Receita da Plataforma',
        'REFUND_RESERVE': 'Fundo de Reserva para Reembolso',
        'USER_AVAILABLE': 'Saldo Disponível do Usuário',
        'USER_BLOCKED': 'Saldo Bloqueado do Usuário',
        'USER_PENDING': 'Saldo Pendente do Usuário',
        'WITHDRAWAL_HOLD': 'Saldo Retido para Saque',
        'REFERRAL_BONUS_PAYABLE': 'Bônus de Indicação (Padrinho)',
        'SERVICE_GROSS': 'Faturamento de Serviços Prestados',
        'SERVICE_PROVIDER_PAYABLE': 'Remuneração por Serviços Prestados'
    };

    const { data, setData, put, processing } = useForm({
        rules: []
    });

    const [draggedIndex, setDraggedIndex] = useState(null);

    const handleDragStart = (e, index) => {
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragEnter = (e, targetIndex) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === targetIndex) return;

        const newRules = [...data.rules];
        const draggedItem = newRules[draggedIndex];
        const targetItem = newRules[targetIndex];

        if (draggedItem.source_base !== targetItem.source_base) {
            draggedItem.source_base = targetItem.source_base;
        }

        newRules.splice(draggedIndex, 1);
        newRules.splice(targetIndex, 0, draggedItem);
        
        newRules.forEach((r, i) => r.priority = i);

        setDraggedIndex(targetIndex);
        setData('rules', newRules);
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
    };

    // Atualiza as regras quando o conjunto selecionado muda
    useEffect(() => {
        if (selectedSet) {
            const baseOrder = {
                'GROSS_SALE': 1,
                'NET_AFTER_PROMOTER': 2,
                'AUTHOR_GROSS': 3,
                'PLATFORM_GROSS': 4
            };

            const sortedRules = [...(selectedSet.rules || [])].sort((a, b) => {
                const orderA = baseOrder[a.source_base] || 99;
                const orderB = baseOrder[b.source_base] || 99;
                
                if (orderA !== orderB) return orderA - orderB;
                if (a.is_residual !== b.is_residual) return a.is_residual ? 1 : -1;
                return a.priority - b.priority;
            });
            
            setData('rules', sortedRules);
        }
    }, [selectedSet]);

    const handleSelectSetChange = (id) => {
        router.visit(`/admin/financial/rules/${id}/edit`);
    };

    const handleCreateSet = () => {
        Swal.fire({
            title: 'Novo Conjunto de Regras',
            html: `
                <div class="text-left space-y-3 px-1">
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Nome do Conjunto</label>
                        <input id="swal-name" class="swal2-input !m-0 !w-full" placeholder="Ex: Padrão V2">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Versão Única</label>
                        <input id="swal-version" class="swal2-input !m-0 !w-full" placeholder="Ex: v2.0.0">
                    </div>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Criar e Configurar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#4f46e5',
            preConfirm: () => {
                const name = document.getElementById('swal-name')?.value?.trim();
                const version = document.getElementById('swal-version')?.value?.trim();
                if (!name || !version) {
                    Swal.showValidationMessage('Informe o nome e a versão do conjunto.');
                    return false;
                }
                return { name, version };
            }
        }).then((result) => {
            if (result.isConfirmed) {
                Swal.fire({
                    title: 'Criando conjunto...',
                    text: 'Aguarde um instante...',
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });

                router.post('/admin/financial/rules', {
                    name: result.value.name,
                    version: result.value.version,
                    is_active: false
                }, {
                    onError: (errors) => {
                        const msg = Object.values(errors).flat().join('<br>') || 'Erro ao criar conjunto.';
                        Swal.fire({
                            title: 'Erro ao criar',
                            html: msg,
                            icon: 'error',
                        });
                    }
                });
            }
        });
    };

    const handleDuplicateCurrentSet = () => {
        if (!selectedSet) return;
        const suggestedName = `${selectedSet.name} (Cópia)`;
        const suggestedVersion = `${selectedSet.version}-copia`;

        Swal.fire({
            title: 'Duplicar Conjunto de Regras',
            text: `Uma cópia idêntica de "${selectedSet.name}" será criada com todas as ${selectedSet.rules?.length || 0} regras de distribuição clonadas.`,
            html: `
                <div class="text-left space-y-3 mt-4 px-1">
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Nome do Novo Conjunto</label>
                        <input id="swal-dup-name" class="swal2-input !m-0 !w-full text-sm" value="${suggestedName}">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Identificador de Versão</label>
                        <input id="swal-dup-version" class="swal2-input !m-0 !w-full text-sm" value="${suggestedVersion}">
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Duplicar e Abrir',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#4f46e5',
            focusConfirm: false,
            preConfirm: () => {
                const name = document.getElementById('swal-dup-name')?.value?.trim();
                const version = document.getElementById('swal-dup-version')?.value?.trim();
                if (!name || !version) {
                    Swal.showValidationMessage('Nome e versão são obrigatórios.');
                    return false;
                }
                return { name, version };
            }
        }).then((result) => {
            if (result.isConfirmed) {
                Swal.fire({
                    title: 'Duplicando conjunto...',
                    text: 'Clonando regras e configurações...',
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    }
                });

                router.post(`/admin/financial/rules/${selectedSet.id}/duplicate`, {
                    name: result.value.name,
                    version: result.value.version,
                }, {
                    onError: (errors) => {
                        const msg = Object.values(errors).flat().join('<br>') || 'Ocorreu um erro ao duplicar o conjunto.';
                        Swal.fire({
                            title: 'Erro ao duplicar',
                            html: msg,
                            icon: 'error',
                        });
                    }
                });
            }
        });
    };

    const handleEditSetMetadata = () => {
        if (!selectedSet) return;

        const formatDateForInput = (dateStr) => {
            if (!dateStr) return '';
            const d = new Date(dateStr);
            return !isNaN(d) ? d.toISOString().split('T')[0] : '';
        };

        Swal.fire({
            title: 'Editar Metadados do Conjunto',
            html: `
                <div class="text-left space-y-3 px-1">
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Nome do Conjunto</label>
                        <input id="swal-edit-name" class="swal2-input !m-0 !w-full" value="${selectedSet.name || ''}">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Versão</label>
                        <input id="swal-edit-version" class="swal2-input !m-0 !w-full" value="${selectedSet.version || ''}">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-600 mb-1">Descrição</label>
                        <textarea id="swal-edit-desc" class="swal2-textarea !m-0 !w-full !h-20 text-xs">${selectedSet.description || ''}</textarea>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 mb-1">Válido A Partir De</label>
                            <input type="date" id="swal-edit-from" class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" value="${formatDateForInput(selectedSet.valid_from)}">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 mb-1">Válido Até</label>
                            <input type="date" id="swal-edit-until" class="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs" value="${formatDateForInput(selectedSet.valid_until)}">
                        </div>
                    </div>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Salvar Dados',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#4f46e5',
            preConfirm: () => {
                const name = document.getElementById('swal-edit-name')?.value?.trim();
                const version = document.getElementById('swal-edit-version')?.value?.trim();
                const description = document.getElementById('swal-edit-desc')?.value?.trim();
                const valid_from = document.getElementById('swal-edit-from')?.value;
                const valid_until = document.getElementById('swal-edit-until')?.value;

                if (!name || !version) {
                    Swal.showValidationMessage('Nome e versão são obrigatórios.');
                    return false;
                }
                return { name, version, description, valid_from: valid_from || null, valid_until: valid_until || null };
            }
        }).then((result) => {
            if (result.isConfirmed) {
                router.put(`/admin/financial/rules/${selectedSet.id}`, {
                    name: result.value.name,
                    version: result.value.version,
                    description: result.value.description,
                    valid_from: result.value.valid_from,
                    valid_until: result.value.valid_until,
                    is_active: selectedSet.is_active,
                }, {
                    preserveScroll: true,
                    onSuccess: () => {
                        setSelectedSet(prev => ({ ...prev, ...result.value }));
                    }
                });
            }
        });
    };

    const handleAddRuleToBase = (base = '') => {
        setData('rules', [
            ...data.rules, 
            { 
                rule_name: '', 
                source_base: base, 
                destination_account: '', 
                percentage: 0, 
                is_residual: false, 
                priority: 1 
            }
        ]);

        setTimeout(() => {
            window.scrollTo({
                top: document.body.scrollHeight,
                behavior: 'smooth'
            });
        }, 100);
    };

    // Agrupa as regras por base de origem
    const groupedRulesMap = new Map();
    data.rules.forEach((rule, index) => {
        const base = rule.source_base || 'NOVA_BASE';
        if (!groupedRulesMap.has(base)) {
            groupedRulesMap.set(base, []);
        }
        groupedRulesMap.get(base).push({ rule, index });
    });

    const handleRemoveRule = (index) => {
        const newRules = [...data.rules];
        newRules.splice(index, 1);
        setData('rules', newRules);
    };

    const handleRuleChange = (index, field, value) => {
        const newRules = [...data.rules];
        newRules[index][field] = value;
        setData('rules', newRules);
    };

    const submitRules = (e) => {
        e.preventDefault();
        put(`/admin/financial/rules/${selectedSet.id}/rules`, {
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    title: 'Sucesso!',
                    text: 'Árvore de regras salva com sucesso.',
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                });
            }
        });
    };

    const toggleSetStatus = () => {
        if (!selectedSet) return;
        router.put(`/admin/financial/rules/${selectedSet.id}`, {
            name: selectedSet.name,
            version: selectedSet.version,
            valid_from: selectedSet.valid_from,
            valid_until: selectedSet.valid_until,
            is_active: !selectedSet.is_active
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setSelectedSet(prev => ({ ...prev, is_active: !prev.is_active }));
            }
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex items-center gap-3">
                    <Link
                        href="/admin/financial/rules"
                        className="p-2 hover:bg-slate-100 rounded-xl transition-all text-slate-500 hover:text-slate-800"
                        title="Voltar para a Listagem"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-xl font-black text-slate-800 tracking-tight">Editar Regras: {selectedSet.name}</span>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono">
                                {selectedSet.version}
                            </span>
                        </div>
                    </div>
                </div>
            }
            headerSubtitle="Gerenciamento da árvore de distribuição e percentuais da plataforma."
            headerActions={
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Botão Voltar para a Listagem */}
                    <Link
                        href="/admin/financial/rules"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 rounded-2xl font-bold text-xs shadow-sm hover:bg-slate-50 transition-all"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Listagem de Regras
                    </Link>

                    {/* Dropdown de troca rápida */}
                    {ruleSets.length > 1 && (
                        <select 
                            className="px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/10 shadow-sm transition-all cursor-pointer min-w-[180px]"
                            value={selectedSet.id}
                            onChange={e => handleSelectSetChange(e.target.value)}
                        >
                            {ruleSets.map(set => (
                                <option key={set.id} value={set.id}>
                                    {set.name} ({set.version}) {set.is_active ? '● Ativo' : ''}
                                </option>
                            ))}
                        </select>
                    )}

                    {/* Botão Duplicar */}
                    <button
                        onClick={handleDuplicateCurrentSet}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-2xl font-bold text-xs shadow-sm active:scale-95 transition-all cursor-pointer"
                        title="Duplicar este conjunto com todas as suas regras"
                    >
                        <Copy className="w-4 h-4" />
                        Duplicar
                    </button>

                    {/* Botão Novo Conjunto */}
                    <button
                        onClick={handleCreateSet}
                        className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-sm active:scale-95 transition-all cursor-pointer"
                    >
                        Novo Conjunto
                    </button>
                </div>
            }
        >
            <Head title={`Editar Regras - ${selectedSet.name}`} />

            <div className="space-y-6">
                {/* Top Status & Validity Card */}
                {selectedSet && (
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-3xl border border-slate-100 p-6 sm:p-8">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-6">
                                <div>
                                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Status</span>
                                    <div className="flex items-center gap-2">
                                        <span className={`w-2.5 h-2.5 rounded-full ${selectedSet.is_active ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`}></span>
                                        <span className="font-bold text-sm text-slate-800">{selectedSet.is_active ? 'Ativo e Vigente' : 'Inativo / Arquivado'}</span>
                                    </div>
                                </div>
                                <div className="h-8 border-r border-slate-200 hidden sm:block"></div>
                                <div>
                                    <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Período de Vigência</span>
                                    <div className="flex items-center gap-2 font-bold text-sm text-slate-700">
                                        <Calendar className="w-4 h-4 text-indigo-500" />
                                        {selectedSet.valid_from ? new Date(selectedSet.valid_from).toLocaleDateString() : 'Início da plataforma'} 
                                        <span className="text-slate-400">até</span> 
                                        {selectedSet.valid_until ? new Date(selectedSet.valid_until).toLocaleDateString() : 'Infinito'}
                                    </div>
                                </div>
                                {selectedSet.description && (
                                    <>
                                        <div className="h-8 border-r border-slate-200 hidden sm:block"></div>
                                        <div>
                                            <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Descrição</span>
                                            <span className="font-medium text-xs text-slate-600 line-clamp-1 max-w-sm">
                                                {selectedSet.description}
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="flex items-center gap-3">
                                <button 
                                    onClick={handleEditSetMetadata}
                                    className="px-4 py-2.5 rounded-2xl font-bold text-xs text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all flex items-center gap-2"
                                >
                                    <Settings className="w-4 h-4" />
                                    Metadados
                                </button>
                                <button 
                                    onClick={toggleSetStatus}
                                    className={`px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${selectedSet.is_active ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'}`}
                                >
                                    {selectedSet.is_active ? 'Desativar Conjunto' : 'Ativar Conjunto'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Rules Editor Card */}
                {selectedSet && (
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-3xl border border-slate-100 p-8">
                        <div className="mb-6 flex justify-between items-center">
                            <div>
                                <h3 className="text-lg font-black text-slate-800">Regras de Divisão</h3>
                                <p className="text-xs text-slate-400 font-medium mt-0.5">
                                    Configure as origens, destinos contábeis e percentuais para a liquidação.
                                </p>
                            </div>
                            <button 
                                onClick={() => handleAddRuleToBase('')}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold text-sm hover:bg-indigo-100 transition-colors"
                            >
                                <Plus className="w-4 h-4" /> Adicionar Regra Solta
                            </button>
                        </div>

                        <form onSubmit={submitRules}>
                            <div className="space-y-8 mb-8">
                                {Array.from(groupedRulesMap.entries()).map(([base, groupRules]) => (
                                    <div key={base} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                                        <div className="bg-slate-50 border-b border-slate-200 p-4 flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Base de Origem</span>
                                                <span className="px-3 py-1 bg-indigo-100 text-indigo-700 font-bold rounded-lg text-sm font-mono">{base}</span>
                                            </div>
                                            <button 
                                                type="button"
                                                onClick={() => handleAddRuleToBase(base === 'NOVA_BASE' ? '' : base)}
                                                className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-indigo-200 text-indigo-600 rounded-lg font-bold text-xs hover:bg-indigo-50 transition-colors"
                                            >
                                                <Plus className="w-3 h-3" /> Adicionar Regra
                                            </button>
                                        </div>
                                        <div className="p-6 space-y-4">
                                            {groupRules.map(({ rule, index }) => (
                                                <div 
                                                    key={index} 
                                                    draggable
                                                    onDragStart={(e) => handleDragStart(e, index)}
                                                    onDragEnter={(e) => handleDragEnter(e, index)}
                                                    onDragEnd={handleDragEnd}
                                                    onDragOver={(e) => e.preventDefault()}
                                                    className={`flex flex-col md:flex-row items-center gap-4 p-5 rounded-2xl bg-slate-50 border transition-all ${draggedIndex === index ? 'opacity-50 border-indigo-400 border-dashed' : 'border-slate-200 hover:border-indigo-300'}`}
                                                >
                                                    <div className="cursor-grab hover:text-indigo-600 text-slate-400 active:cursor-grabbing flex items-center justify-center">
                                                        <GripVertical className="w-5 h-5" />
                                                    </div>
                                                    
                                                    <div className="w-full md:w-1/4">
                                                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Nome da Regra</label>
                                                        <input
                                                            type="text"
                                                            value={rule.rule_name}
                                                            onChange={e => handleRuleChange(index, 'rule_name', e.target.value)}
                                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            placeholder="Ex: Royalty Autor"
                                                            required
                                                        />
                                                    </div>

                                                    <div className="w-full md:w-1/4">
                                                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Base de Origem (De)</label>
                                                        <select
                                                            value={rule.source_base}
                                                            onChange={e => handleRuleChange(index, 'source_base', e.target.value)}
                                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-indigo-600 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white font-mono"
                                                            required
                                                        >
                                                            <option value="">Selecione...</option>
                                                            {bases.map(b => (
                                                                <option key={b.base_code} value={b.base_code}>{b.base_code} - {friendlyNames[b.base_code] || b.name}</option>
                                                            ))}
                                                            {rule.source_base && !bases.find(b => b.base_code === rule.source_base) && (
                                                                <option value={rule.source_base}>{rule.source_base}</option>
                                                            )}
                                                        </select>
                                                    </div>

                                                    <div className="w-full md:w-1/4">
                                                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-1">Conta Destino (Para)</label>
                                                        <select
                                                            value={rule.destination_account}
                                                            onChange={e => handleRuleChange(index, 'destination_account', e.target.value)}
                                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-emerald-600 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white font-mono"
                                                            required
                                                        >
                                                            <option value="">Selecione...</option>
                                                            {accounts.map(a => (
                                                                <option key={a.code} value={a.code}>{a.code} - {friendlyNames[a.code] || a.name}</option>
                                                            ))}
                                                            {rule.destination_account && !accounts.find(a => a.code === rule.destination_account) && (
                                                                <option value={rule.destination_account}>{rule.destination_account}</option>
                                                            )}
                                                        </select>
                                                    </div>

                                                    <div className="w-full md:w-[15%]">
                                                        <div className="flex items-center gap-1.5 mb-2 px-1">
                                                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest">Percentual (%)</label>
                                                            {rule.destination_account === 'CHARITY_PAYABLE' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setShowEsgModal(true)}
                                                                    className="text-purple-500 hover:text-purple-700 transition-colors"
                                                                    title="Ver referências de percentual ESG"
                                                                >
                                                                    <HelpCircle className="w-3.5 h-3.5" />
                                                                </button>
                                                            )}
                                                        </div>
                                                        <input
                                                            type="number"
                                                            step="0.00000001"
                                                            value={rule.percentage}
                                                            onChange={e => handleRuleChange(index, 'percentage', e.target.value)}
                                                            className="w-full border border-slate-200 rounded-2xl px-5 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-white"
                                                            required
                                                        />
                                                    </div>

                                                    <div className="w-full md:w-auto flex items-center gap-3 pt-5">
                                                        <label className="flex items-center gap-2 cursor-pointer">
                                                            <input 
                                                                type="checkbox" 
                                                                checked={rule.is_residual}
                                                                onChange={e => handleRuleChange(index, 'is_residual', e.target.checked)}
                                                                className="rounded text-indigo-600 focus:ring-indigo-500" 
                                                            />
                                                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Residual</span>
                                                        </label>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveRule(index)}
                                                            className="p-3 text-rose-500 hover:bg-rose-100 rounded-xl transition-colors"
                                                            title="Remover Regra"
                                                        >
                                                            <Trash2 className="w-5 h-5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                                {data.rules.length === 0 && (
                                    <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                        <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                        <p className="text-slate-500 font-medium">Nenhuma regra cadastrada neste conjunto.</p>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between pt-6 border-t border-slate-100">
                                <Link
                                    href="/admin/financial/rules"
                                    className="text-xs font-bold text-slate-500 hover:text-slate-700 flex items-center gap-1.5"
                                >
                                    <ArrowLeft className="w-4 h-4" /> Voltar sem salvar
                                </Link>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center gap-2 px-8 py-3 bg-indigo-600 border border-transparent rounded-xl font-bold text-sm text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition ease-in-out duration-150 shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                                >
                                    <Save className="w-5 h-5" />
                                    {processing ? 'Salvando...' : 'Salvar Árvore de Regras'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </div>
            {showEsgModal && <EsgReferenceModal onClose={() => setShowEsgModal(false)} />}
        </AuthenticatedLayout>
    );
}

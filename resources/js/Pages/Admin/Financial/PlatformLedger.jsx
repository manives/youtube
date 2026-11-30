import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DataTablePagination from '@/Components/DashboardV2/DataTablePagination';
import { 
    DollarSign, Shield, ShieldCheck, Activity, Layers, Download,
    Wallet, Receipt, Users, ShieldAlert, Briefcase, 
    Heart, Music, TrendingUp, Building, 
    ShoppingCart, RefreshCw, Filter, FileText, List,
    MinusCircle, Info, ChevronDown, ChevronUp, PlusCircle, Equal,
    Eye, X, Copy, Check, User
} from 'lucide-react';

export default function PlatformLedger({ auth, balances, transactions, filters, filteredTotal }) {
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [copiedKey, setCopiedKey] = useState(null);

    const handleCopy = (text, key) => {
        if (!text) return;
        navigator.clipboard.writeText(String(text));
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const [localFilters, setLocalFilters] = useState({
        ledger_account: filters?.ledger_account || '',
        per_page: filters?.per_page || 20,
        sort_dir: filters?.sort_dir || 'desc'
    });

    const handleFilterChange = (key, value) => {
        setLocalFilters(prev => ({ ...prev, [key]: value }));
    };

    const applyFilters = () => {
        router.get(route('admin.financial.ledger'), localFilters, {
            preserveState: true,
            preserveScroll: true
        });
    };
    
    // Nomes amigáveis para as contas
    const friendlyNames = {
        'GROSS_SALE': 'Receita Bruta de Venda',
        'DEDUCTIONS_TOTAL': 'Deduções Totais',
        'AUTHOR_GROSS': 'Faturamento Autor',
        'PLATFORM_GROSS': 'Faturamento Corporativo',
        'AUTHOR_PAYABLE': 'Direitos Autorais (Pagar)',
        'PROMOTER_COMMISSION_PAYABLE': 'Comissão Promoters (Pagar)',
        'TAX_PAYABLE': 'Provisão de Impostos',
        'CHARGEBACK_RESERVE': 'Reserva para Chargebacks',
        'OPERATIONAL_RESERVE': 'Reserva Operacional',
        'CHARITY_PAYABLE': 'Fundo Social/Doações',
        'PLATFORM_NET_REVENUE': 'Receita Líquida (Plataforma)',
        'NET_AFTER_PROMOTER': 'Líquido Pós-Promoter',
        'REFERRAL_BONUS_PAYABLE': 'Bônus Padrinho (Pagar)',
        'SERVICE_GROSS': 'Faturamento Serviços',
        'SERVICE_PROVIDER_PAYABLE': 'Prestação de Serviços (Pagar)'
    };

    const accountDescriptions = {
        'GROSS_SALE': 'Total de vendas realizadas',
        'AUTHOR_GROSS': 'Valor destinado ao autor',
        'PLATFORM_GROSS': 'Receita da empresa',
        'AUTHOR_PAYABLE': 'Obrigações com terceiros',
        'PROMOTER_COMMISSION_PAYABLE': 'Comissões a pagar',
        'TAX_PAYABLE': 'Impostos provisionados',
        'CHARGEBACK_RESERVE': 'Reserva para devoluções',
        'OPERATIONAL_RESERVE': 'Reserva para operações',
        'CHARITY_PAYABLE': 'Destinado a causas sociais',
        'PLATFORM_NET_REVENUE': 'Resultado líquido da plataforma',
        'NET_AFTER_PROMOTER': 'Após comissões de promotores',
        'REFERRAL_BONUS_PAYABLE': 'Comissão extra do padrinho',
        'SERVICE_GROSS': 'Valor destinado à prestação de serviços',
        'SERVICE_PROVIDER_PAYABLE': 'Obrigações com prestadores de serviços'
    };

    const getFriendlyName = (accountName) => friendlyNames[accountName] || accountName;

    const accountIcons = {
        'PLATFORM_NET_REVENUE': <Wallet className="w-6 h-6 text-green-500" />,
        'TAX_PAYABLE': <Receipt className="w-6 h-6 text-orange-500" />,
        'PROMOTER_COMMISSION_PAYABLE': <Users className="w-6 h-6 text-blue-500" />,
        'CHARGEBACK_RESERVE': <Shield className="w-6 h-6 text-purple-500" />,
        'OPERATIONAL_RESERVE': <Briefcase className="w-6 h-6 text-indigo-500" />,
        'CHARITY_PAYABLE': <Heart className="w-6 h-6 text-pink-500" />,
        'AUTHOR_PAYABLE': <Music className="w-6 h-6 text-emerald-500" />,
        'AUTHOR_GROSS': <TrendingUp className="w-6 h-6 text-teal-500" />,
        'SERVICE_GROSS': <TrendingUp className="w-6 h-6 text-emerald-500" />,
        'SERVICE_PROVIDER_PAYABLE': <Briefcase className="w-6 h-6 text-emerald-500" />,
        'PLATFORM_GROSS': <Building className="w-6 h-6 text-cyan-500" />,
        'GROSS_SALE': <ShoppingCart className="w-6 h-6 text-yellow-500" />,
        'GATEWAY_CLEARING': <RefreshCw className="w-6 h-6 text-gray-500" />,
        'NET_AFTER_PROMOTER': <Filter className="w-6 h-6 text-slate-500" />,
        'REFERRAL_BONUS_PAYABLE': <Users className="w-6 h-6 text-emerald-400" />
    };

    const accountTheme = {
        'PLATFORM_NET_REVENUE': { borderColor: '#86efac', bgLight: 'bg-[#EBF7EE] dark:bg-green-900/20', textLight: 'text-green-500 dark:text-green-400' },
        'TAX_PAYABLE': { borderColor: '#fdba74', bgLight: 'bg-[#FFF0E6] dark:bg-orange-900/20', textLight: 'text-orange-500 dark:text-orange-400' },
        'PROMOTER_COMMISSION_PAYABLE': { borderColor: '#93c5fd', bgLight: 'bg-[#EFF6FF] dark:bg-blue-900/20', textLight: 'text-blue-500 dark:text-blue-400' },
        'CHARGEBACK_RESERVE': { borderColor: '#d8b4fe', bgLight: 'bg-[#F5F0FF] dark:bg-purple-900/20', textLight: 'text-purple-500 dark:text-purple-400' },
        'OPERATIONAL_RESERVE': { borderColor: '#a5b4fc', bgLight: 'bg-[#EDF2FA] dark:bg-indigo-900/20', textLight: 'text-indigo-500 dark:text-indigo-400' },
        'CHARITY_PAYABLE': { borderColor: '#f9a8d4', bgLight: 'bg-[#FFF0F5] dark:bg-pink-900/20', textLight: 'text-pink-500 dark:text-pink-400' },
        'AUTHOR_PAYABLE': { borderColor: '#6ee7b7', bgLight: 'bg-[#F0FDF4] dark:bg-emerald-900/20', textLight: 'text-emerald-500 dark:text-emerald-400' },
        'AUTHOR_GROSS': { borderColor: '#5eead4', bgLight: 'bg-[#F0FDF4] dark:bg-teal-900/20', textLight: 'text-teal-500 dark:text-teal-400' },
        'SERVICE_GROSS': { borderColor: '#5eead4', bgLight: 'bg-[#F0FDF4] dark:bg-teal-900/20', textLight: 'text-teal-500 dark:text-teal-400' },
        'SERVICE_PROVIDER_PAYABLE': { borderColor: '#6ee7b7', bgLight: 'bg-[#F0FDF4] dark:bg-emerald-900/20', textLight: 'text-emerald-500 dark:text-emerald-400' },
        'PLATFORM_GROSS': { borderColor: '#67e8f9', bgLight: 'bg-[#EBF7EE] dark:bg-cyan-900/20', textLight: 'text-cyan-500 dark:text-cyan-400' },
        'GROSS_SALE': { borderColor: '#fde047', bgLight: 'bg-[#FFF9E6] dark:bg-yellow-900/20', textLight: 'text-yellow-500 dark:text-yellow-400' },
        'GATEWAY_CLEARING': { borderColor: '#cbd5e1', bgLight: 'bg-gray-50 dark:bg-gray-900/20', textLight: 'text-gray-500 dark:text-gray-400' },
        'NET_AFTER_PROMOTER': { borderColor: '#cbd5e1', bgLight: 'bg-slate-50 dark:bg-slate-900/20', textLight: 'text-slate-500 dark:text-slate-400' },
        'REFERRAL_BONUS_PAYABLE': { borderColor: '#6ee7b7', bgLight: 'bg-[#F0FDF4] dark:bg-emerald-900/20', textLight: 'text-emerald-400 dark:text-emerald-300' },
        'DEDUCTIONS_TOTAL': { borderColor: '#fca5a5', bgLight: 'bg-[#FDEBEB] dark:bg-red-900/20', textLight: 'text-red-500 dark:text-red-400' }
    };

    const defaultTheme = { borderColor: 'transparent', bgLight: 'bg-slate-50 dark:bg-slate-900/20', textLight: 'text-slate-500 dark:text-slate-400' };
    const defaultIcon = <DollarSign className="w-6 h-6 text-slate-500" />;

    const cards = Object.keys(friendlyNames).map(account => {
        const theme = accountTheme[account] || defaultTheme;
        return {
            title: getFriendlyName(account),
            description: accountDescriptions[account] || '',
            account: account,
            icon: accountIcons[account] || defaultIcon,
            theme: theme
        };
    });

    const getTopBorderColor = (account) => {
        if (!account || !accountTheme[account]) return 'transparent';
        return accountTheme[account].borderColor;
    };

    const formatMoney = (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value || 0);
    };

    const getColSpanClass = (cardsInRow) => {
        switch(cardsInRow) {
            case 1: return 'xl:col-span-12';
            case 2: return 'xl:col-span-6';
            case 3: return 'xl:col-span-4';
            case 4: default: return 'xl:col-span-3';
        }
    };

    // Cálculos de totais
    const getBalance = (acc) => parseFloat(balances[acc] || 0);
    const totalDeductions = getBalance('TAX_PAYABLE') + getBalance('CHARGEBACK_RESERVE') + getBalance('OPERATIONAL_RESERVE') + getBalance('CHARITY_PAYABLE');
    
    let authorGross = getBalance('AUTHOR_GROSS');
    if (authorGross === 0) {
        authorGross = getBalance('AUTHOR_PAYABLE') + getBalance('PROMOTER_COMMISSION_PAYABLE') + getBalance('REFERRAL_BONUS_PAYABLE');
    }
    
    const totalRepasses = authorGross;
    const netPlatform = getBalance('PLATFORM_NET_REVENUE');
    
    // A Receita Bruta real na contabilidade de split é a soma de todos os repasses, deduções e líquido retido,
    // caso a conta GROSS_SALE não seja explicitamente lançada.
    let grossSale = getBalance('GROSS_SALE');
    if (grossSale === 0) {
        grossSale = totalDeductions + totalRepasses + netPlatform;
    }

    // Identifica o valor esperado (do card) para a conta filtrada atual
    let expectedCardValue = null;
    if (filters?.ledger_account) {
        if (filters.ledger_account === 'GROSS_SALE') {
            expectedCardValue = grossSale;
        } else if (filters.ledger_account === 'DEDUCTIONS_TOTAL') {
            expectedCardValue = totalDeductions;
        } else if (filters.ledger_account === 'AUTHOR_GROSS') {
            expectedCardValue = authorGross;
        } else {
            expectedCardValue = getBalance(filters.ledger_account);
        }
    }
    
    const isDivergent = expectedCardValue !== null && Math.abs(expectedCardValue - filteredTotal) > 0.01;

    // Componente interno para os Cards Reutilizáveis
    const LedgerCard = ({ account, title, description, amount, icon, theme, extraInfo, progress, iconOpacity = 'opacity-50 dark:opacity-50' }) => {
        const isSelected = localFilters?.ledger_account === account;

        const handleCardClick = () => {
            const newFilters = { ...localFilters, ledger_account: account };
            setLocalFilters(newFilters);
            router.get(route('admin.financial.ledger'), newFilters, {
                preserveState: true,
                preserveScroll: true
            });
        };

        return (
            <button 
                onClick={handleCardClick}
                className={`group relative bg-white/90 dark:bg-gray-800/90 backdrop-blur-md overflow-hidden shadow-sm rounded-2xl transition-all duration-300 flex-1 w-full text-left ${isSelected ? 'shadow-lg z-10 scale-[1.02]' : 'hover:shadow-lg hover:-translate-y-1'}`}
                style={{ border: isSelected ? `3px solid ${theme.borderColor}` : '3px solid transparent' }}
            >
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-800/80 text-white text-[9px] font-bold px-2 py-1 rounded shadow flex items-center gap-1 z-20">
                    <Filter className="w-3 h-3" />
                    FILTRAR
                </div>
                <div className={`absolute -bottom-6 -right-6 pointer-events-none ${iconOpacity}`}>
                    {React.cloneElement(icon, { className: `w-32 h-32 ${theme.textLight}` })}
                </div>

                <div className="p-5 relative z-10 flex flex-col h-full">
                    <div className="flex items-center gap-3 mb-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${theme.bgLight}`}>
                            {React.cloneElement(icon, { className: `w-5 h-5 ${theme.textLight.split(' ')[0]}` })}
                        </div>
                        <div className="text-gray-500 dark:text-gray-400 text-[10px] xl:text-[11px] font-bold uppercase tracking-wider line-clamp-1">
                            {title}
                        </div>
                    </div>
                    
                    <div className="text-xl xl:text-3xl font-extrabold text-gray-900 dark:text-white mb-2 tracking-tight">
                        {formatMoney(amount)}
                    </div>

                    <div className="text-[10px] text-gray-500 dark:text-gray-400 mb-2 line-clamp-2 leading-tight">
                        {description}
                    </div>
                    
                    {extraInfo && (
                        <div className={`text-[9px] font-bold mt-1 px-2 py-1 rounded inline-flex w-fit items-center gap-1 ${extraInfo.bg} ${extraInfo.text}`}>
                            {extraInfo.content}
                        </div>
                    )}
                    
                    {progress !== undefined && (
                        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                            <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1">
                                <div className={`h-1 rounded-full ${theme.textLight.split(' ').map(c => c.replace('text-', 'bg-')).join(' ')}`} style={{ width: `${progress}%` }}></div>
                            </div>
                        </div>
                    )}
                </div>
            </button>
        );
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex items-center gap-3">
                    <FileText className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                    <h2 className="font-semibold text-xl text-gray-800 dark:text-gray-200 leading-tight">Extrato da Plataforma</h2>
                </div>
            }
        >
            <Head title="Extrato da Plataforma" />

            {/* Background fixo que cobre a tela inteira (atrás do título, sidebar, etc) */}
            <div 
                className="fixed inset-0 w-[100vw] h-[100vh] bg-cover bg-center bg-no-repeat z-0 pointer-events-none"
                style={{ backgroundImage: "url('/images/backgrounds/background_financeiro.png')" }}
            >
                <div className="absolute inset-0 bg-white/40 dark:bg-black/60"></div>
            </div>

            {/* Container do conteúdo */}
            <div className="w-full flex flex-col relative z-10">
                <div className="flex-1 flex flex-col gap-8 w-full">
                    
                    {/* Resumo de Saldos em Cards e Tabela Centralizados */}
                    <div className="w-full flex flex-col gap-8">
                        <div className="flex flex-col gap-8">
                            <style>{`
                                @keyframes shake {
                                    0%, 100% { transform: translateX(0); }
                                    25% { transform: translateX(-4px); }
                                    50% { transform: translateX(4px); }
                                    75% { transform: translateX(-2px); }
                                }
                                .animate-shake {
                                    animation: shake 0.5s ease-in-out 1;
                                }
                            `}</style>
                            
                            {/* Nível Superior */}
                            <div className="flex flex-col md:flex-row items-center gap-4">
                                <LedgerCard 
                                    account="GROSS_SALE"
                                    title="Receita Bruta"
                                    description="Total de vendas realizadas"
                                    amount={grossSale}
                                    icon={<ShoppingCart />}
                                    theme={accountTheme['GROSS_SALE'] || defaultTheme}
                                    extraInfo={{ bg: 'bg-green-100 dark:bg-green-900/50', text: 'text-green-700 dark:text-green-400', content: '↑ 12% vs período anterior' }}
                                    iconOpacity="opacity-30 dark:opacity-30"
                                />
                                <div className="shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white dark:bg-gray-800 shadow flex items-center justify-center font-bold text-gray-400 text-2xl z-10 my-[-1rem] md:my-0">
                                    <MinusCircle className="w-5 h-5 md:w-6 md:h-6" />
                                </div>
                                <LedgerCard 
                                    account="DEDUCTIONS_TOTAL"
                                    title="Deduções Totais"
                                    description="Total de deduções e reservas"
                                    amount={totalDeductions}
                                    icon={<MinusCircle />}
                                    theme={accountTheme['DEDUCTIONS_TOTAL'] || defaultTheme}
                                    extraInfo={{ bg: 'bg-red-100 dark:bg-red-900/50', text: 'text-red-700 dark:text-red-400', content: '↓ 8% vs período anterior' }}
                                    iconOpacity="opacity-30 dark:opacity-30"
                                />
                                <div className="shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white dark:bg-gray-800 shadow flex items-center justify-center font-bold text-gray-400 text-2xl z-10 my-[-1rem] md:my-0">
                                    <Equal className="w-5 h-5 md:w-6 md:h-6" />
                                </div>
                                <LedgerCard 
                                    account="PLATFORM_NET_REVENUE"
                                    title="Receita Líquida (Plataforma)"
                                    description="Resultado líquido da plataforma"
                                    amount={netPlatform}
                                    icon={<Wallet />}
                                    theme={accountTheme['PLATFORM_NET_REVENUE'] || defaultTheme}
                                    extraInfo={{ bg: 'bg-green-100 dark:bg-green-900/50', text: 'text-green-700 dark:text-green-400', content: '↑ 16% vs período anterior' }}
                                    iconOpacity="opacity-30 dark:opacity-30"
                                />
                            </div>

                            {/* Composição das Deduções */}
                            <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
                                <div className="mb-6">
                                    <h3 className="font-bold text-gray-800 dark:text-gray-200 uppercase text-xs tracking-wider">Composição das Deduções</h3>
                                    <p className="text-gray-500 text-[10px]">Para onde foi o valor da receita bruta</p>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                    {['TAX_PAYABLE', 'CHARGEBACK_RESERVE', 'OPERATIONAL_RESERVE', 'CHARITY_PAYABLE'].map(acc => {
                                        const amount = getBalance(acc);
                                        const progress = grossSale > 0 ? (amount / grossSale) * 100 : 0;
                                        return (
                                            <LedgerCard 
                                                key={acc}
                                                account={acc}
                                                title={getFriendlyName(acc)}
                                                description={`${progress.toFixed(2)}% da receita bruta`}
                                                amount={amount}
                                                icon={accountIcons[acc] || defaultIcon}
                                                theme={accountTheme[acc] || defaultTheme}
                                                progress={progress}
                                                iconOpacity="opacity-20 dark:opacity-20"
                                            />
                                        );
                                    })}
                                </div>
                                <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center text-xs text-gray-500">
                                    <div>
                                        Total das Deduções <strong className="ml-2 text-gray-800 dark:text-gray-200 text-sm">{formatMoney(totalDeductions)}</strong>
                                    </div>
                                    <div className="hidden md:block">
                                        {grossSale > 0 ? ((totalDeductions / grossSale) * 100).toFixed(2) : '0.00'}% da receita bruta
                                    </div>
                                    <div className="text-blue-500 cursor-pointer flex items-center gap-1 hover:underline">Ver detalhes <ChevronDown className="w-3 h-3" /></div>
                                </div>
                            </div>

                            {/* Repasses a Terceiros */}
                            <div className="bg-white/50 dark:bg-gray-800/50 rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
                                <div className="mb-6">
                                    <h3 className="font-bold text-gray-800 dark:text-gray-200 uppercase text-xs tracking-wider">Repasses a Terceiros</h3>
                                    <p className="text-gray-500 text-[10px]">Valores destinados a terceiros</p>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {['AUTHOR_GROSS', 'PROMOTER_COMMISSION_PAYABLE', 'AUTHOR_PAYABLE'].map(acc => {
                                        const amount = acc === 'AUTHOR_GROSS' ? authorGross : getBalance(acc);
                                        const progress = grossSale > 0 ? (amount / grossSale) * 100 : 0;
                                        return (
                                            <LedgerCard 
                                                key={acc}
                                                account={acc}
                                                title={getFriendlyName(acc)}
                                                description={`${progress.toFixed(2)}% da receita bruta`}
                                                amount={amount}
                                                icon={accountIcons[acc] || defaultIcon}
                                                theme={accountTheme[acc] || defaultTheme}
                                                iconOpacity="opacity-10 dark:opacity-10"
                                            />
                                        );
                                    })}
                                </div>
                                {(getBalance('AUTHOR_GROSS') + getBalance('PROMOTER_COMMISSION_PAYABLE') + getBalance('AUTHOR_PAYABLE')) === 0 && (
                                    <div className="mt-4 flex items-center gap-2 text-blue-600 dark:text-blue-400 text-xs bg-blue-50 dark:bg-blue-900/30 px-3 py-2 rounded-lg border border-blue-100 dark:border-blue-800 w-fit">
                                        <Info className="w-4 h-4 shrink-0" /> Não há valores a repassar neste período.
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Extrato Histórico (Tabela) */}
                        <div 
                            className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md shadow-lg rounded-xl overflow-hidden border border-gray-100 dark:border-gray-700"
                            style={{ borderTop: `5px solid ${getTopBorderColor(filters?.ledger_account)}` }}
                        >
                            <div className="p-5 xl:p-6 border-b border-gray-100 dark:border-gray-700 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="flex items-center gap-4">
                                    <h3 className="text-lg font-medium text-gray-900 dark:text-white flex items-center gap-2">
                                        <List className="w-5 h-5 text-gray-500" />
                                        Histórico de Lançamentos Contábeis
                                    </h3>
                                    {filters?.ledger_account && (
                                        <div className={`border px-3 py-1 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm ${
                                            isDivergent 
                                                ? 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400' 
                                                : 'bg-teal-50 dark:bg-teal-900/30 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-400'
                                        }`}>
                                            {isDivergent && <ShieldAlert className="w-4 h-4" />}
                                            <span>Soma Filtrada:</span>
                                            <span className="text-base">{formatMoney(filteredTotal)}</span>
                                        </div>
                                    )}
                                </div>
                                
                                <div className="flex flex-col md:flex-row w-full md:w-auto items-center gap-3">
                                    <div className="flex items-center gap-2 w-full md:w-auto">
                                        <span className="text-xs font-medium text-gray-500 uppercase">Exibir:</span>
                                        <div className="relative w-20">
                                            <select
                                                value={localFilters?.per_page || 20}
                                                onChange={(e) => handleFilterChange('per_page', e.target.value)}
                                                className="w-full pl-3 pr-8 py-2 border border-gray-200 dark:border-gray-600 rounded-xl text-sm focus:ring-teal-500 focus:border-teal-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white appearance-none transition-all shadow-sm"
                                            >
                                                <option value="1">1</option>
                                                <option value="5">5</option>
                                                <option value="20">20</option>
                                                <option value="100">100</option>
                                                <option value="todos">Todos</option>
                                            </select>
                                            <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                                                <ChevronDown className="w-4 h-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="relative flex-1 w-full md:w-64">
                                        <select
                                            value={localFilters?.ledger_account || ''}
                                            onChange={(e) => handleFilterChange('ledger_account', e.target.value)}
                                            className="w-full pl-4 pr-10 py-2 border border-gray-200 dark:border-gray-600 rounded-xl text-sm focus:ring-teal-500 focus:border-teal-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white appearance-none transition-all shadow-sm"
                                        >
                                            <option value="">Todas as Contas</option>
                                            {Object.keys(friendlyNames).map(acc => (
                                                <option key={acc} value={acc}>{friendlyNames[acc]}</option>
                                            ))}
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                                            <ChevronDown className="w-4 h-4 text-gray-400" />
                                        </div>
                                    </div>
                                    <button
                                        onClick={applyFilters}
                                        className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 bg-teal-600 border border-transparent rounded-xl font-semibold text-xs text-white uppercase tracking-widest hover:bg-teal-500 active:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 transition ease-in-out duration-150 shadow-sm h-[38px]"
                                    >
                                        <Filter className="w-4 h-4" />
                                        Filtrar
                                    </button>
                                </div>
                            </div>
                            <div className="overflow-x-auto w-full">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                                            <th 
                                                className="w-[125px] min-w-[110px] px-3.5 py-3.5 font-bold text-gray-900 dark:text-white cursor-pointer hover:bg-gray-100/60 dark:hover:bg-gray-700/60 transition-colors group select-none whitespace-nowrap text-xs uppercase tracking-wider"
                                                onClick={() => {
                                                    const newSortDir = localFilters.sort_dir === 'asc' ? 'desc' : 'asc';
                                                    handleFilterChange('sort_dir', newSortDir);
                                                    router.get(route('admin.financial.ledger'), { ...localFilters, sort_dir: newSortDir }, { preserveState: true, preserveScroll: true });
                                                }}
                                            >
                                                <div className="flex items-center gap-1.5">
                                                    Data
                                                    {localFilters.sort_dir === 'asc' ? <ChevronUp className="w-3.5 h-3.5 text-teal-500" /> : <ChevronDown className="w-3.5 h-3.5 text-gray-400 group-hover:text-teal-500" />}
                                                </div>
                                            </th>
                                            <th className="px-3.5 py-3.5 font-bold text-gray-900 dark:text-white text-xs uppercase tracking-wider min-w-[180px]">
                                                Descrição
                                            </th>
                                            <th className="w-[160px] min-w-[130px] px-3 py-3.5 font-bold text-gray-900 dark:text-white text-xs uppercase tracking-wider whitespace-nowrap text-center">
                                                Conta
                                            </th>
                                            <th className="w-[85px] min-w-[75px] px-2.5 py-3.5 font-bold text-gray-900 dark:text-white text-xs uppercase tracking-wider text-center whitespace-nowrap">
                                                Tipo
                                            </th>
                                            <th className="w-[115px] min-w-[100px] px-3.5 py-3.5 font-bold text-gray-900 dark:text-white text-xs uppercase tracking-wider text-right whitespace-nowrap">
                                                Valor
                                            </th>
                                            <th className="w-[85px] min-w-[75px] px-2.5 py-3.5 font-bold text-gray-900 dark:text-white text-xs uppercase tracking-wider text-center whitespace-nowrap">
                                                Ações
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {transactions?.data?.length > 0 ? (
                                            transactions.data.map((transaction, idx) => {
                                                const icon = accountIcons[transaction.ledger_account] || defaultIcon;
                                                const theme = accountTheme[transaction.ledger_account] || defaultTheme;

                                                return (
                                                    <tr 
                                                        key={transaction.id || idx} 
                                                        onClick={() => setSelectedTransaction(transaction)}
                                                        className="hover:bg-teal-50/30 dark:hover:bg-gray-700/40 transition-colors cursor-pointer group"
                                                    >
                                                        <td className="px-3.5 py-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                                            <div className="flex items-center gap-2">
                                                                {React.cloneElement(icon, { className: `w-4 h-4 ${theme.textLight.split(' ')[0]} shrink-0 hidden sm:block` })}
                                                                <div>
                                                                    <div className="font-medium text-gray-900 dark:text-gray-100 text-xs">
                                                                        {new Date(transaction.created_at).toLocaleDateString('pt-BR')}
                                                                    </div>
                                                                    <div className="text-[10px] text-gray-400">
                                                                        {new Date(transaction.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-3.5 py-3 min-w-0">
                                                            <div 
                                                                className="text-xs sm:text-sm text-gray-900 dark:text-gray-100 font-medium line-clamp-2 leading-snug break-words"
                                                                title={transaction.journal_entry?.description || '-'}
                                                            >
                                                                {transaction.journal_entry?.description || '-'}
                                                            </div>
                                                            {transaction.beneficiary && (
                                                                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 shadow-2xs">
                                                                        {transaction.beneficiary.profile_photo_url ? (
                                                                            <img 
                                                                                src={transaction.beneficiary.profile_photo_url} 
                                                                                alt={transaction.beneficiary.nome_artistico} 
                                                                                className="w-3.5 h-3.5 rounded-full object-cover shrink-0 ring-1 ring-indigo-300 dark:ring-indigo-700" 
                                                                            />
                                                                        ) : (
                                                                            <User className="w-3 h-3 shrink-0 text-indigo-500" />
                                                                        )}
                                                                        <span>Beneficiário: <strong className="font-extrabold">{(transaction.beneficiary.formatted_label || '').replace(/[{}]/g, '')}</strong></span>
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {transaction.transaction_uuid && (
                                                                <div className="text-[10px] text-gray-400 font-mono truncate max-w-[180px] mt-0.5" title={transaction.transaction_uuid}>
                                                                    #{transaction.transaction_uuid.substring(0, 8)}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-3 whitespace-nowrap">
                                                            <span 
                                                                className="bg-gray-100 dark:bg-gray-700/80 px-2 py-1 rounded text-xs font-semibold text-gray-700 dark:text-gray-300 block truncate text-center max-w-[160px] mx-auto"
                                                                title={getFriendlyName(transaction.ledger_account)}
                                                            >
                                                                {getFriendlyName(transaction.ledger_account)}
                                                            </span>
                                                        </td>
                                                        <td className="px-2.5 py-3 text-center whitespace-nowrap">
                                                            <span className={`px-2 py-0.5 rounded text-[11px] font-bold inline-block ${
                                                                transaction.debit_credit_type === 'credit' 
                                                                ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400' 
                                                                : 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-400'
                                                            }`}>
                                                                {transaction.debit_credit_type === 'credit' ? 'Crédito' : 'Débito'}
                                                            </span>
                                                        </td>
                                                        <td className="px-3.5 py-3 text-right whitespace-nowrap">
                                                            <span className={`font-extrabold text-xs sm:text-sm ${
                                                                transaction.debit_credit_type === 'credit'
                                                                ? 'text-green-600 dark:text-green-400'
                                                                : 'text-gray-900 dark:text-gray-100'
                                                            }`}>
                                                                {formatMoney(transaction.amount)}
                                                            </span>
                                                        </td>
                                                        <td className="px-2.5 py-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                                            <button
                                                                type="button"
                                                                onClick={() => setSelectedTransaction(transaction)}
                                                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 dark:bg-teal-900/40 dark:text-teal-300 dark:hover:bg-teal-900/70 border border-teal-200/80 dark:border-teal-800 rounded-lg shadow-2xs hover:shadow-xs transition-all active:scale-95 cursor-pointer"
                                                                title="Ver Detalhes do Lançamento"
                                                            >
                                                                <Eye className="w-3.5 h-3.5" />
                                                                <span>Ver</span>
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan="6" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                                                    Nenhum lançamento contábil encontrado.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            {transactions?.data?.length > 0 && (
                                <DataTablePagination 
                                    pagination={transactions} 
                                    onPageChange={(url) => {
                                        router.get(url, localFilters, { preserveState: true, preserveScroll: true });
                                    }}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal de Detalhes do Lançamento Contábil */}
            {selectedTransaction && (
                <div 
                    className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-hidden animate-in fade-in duration-200"
                    onClick={() => setSelectedTransaction(null)}
                >
                    <div 
                        className="relative w-full max-w-2xl bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col max-h-[calc(100dvh-2rem)] animate-in zoom-in-95 duration-200"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-100 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800/80">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/40 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0 border border-teal-100 dark:border-teal-800/60">
                                    <FileText className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                                        Lançamento Contábil #{selectedTransaction.id}
                                    </h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {new Date(selectedTransaction.created_at).toLocaleString('pt-BR')}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedTransaction(null)}
                                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 flex items-center justify-center transition-all cursor-pointer"
                                title="Fechar"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
                            {/* Cards Resumo */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="p-3.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">Valor</span>
                                    <span className={`text-xl font-extrabold ${selectedTransaction.debit_credit_type === 'credit' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                        {selectedTransaction.debit_credit_type === 'credit' ? '+ ' : '- '}
                                        {formatMoney(selectedTransaction.amount)}
                                    </span>
                                </div>
                                <div className="p-3.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">Tipo de Operação</span>
                                    <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold ${
                                        selectedTransaction.debit_credit_type === 'credit'
                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-400'
                                        : 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-400'
                                    }`}>
                                        {selectedTransaction.debit_credit_type === 'credit' ? 'Crédito' : 'Débito'}
                                    </span>
                                </div>
                                <div className="p-3.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">Conta Contábil</span>
                                    <span className="text-xs font-bold text-gray-900 dark:text-gray-100 block truncate" title={getFriendlyName(selectedTransaction.ledger_account)}>
                                        {getFriendlyName(selectedTransaction.ledger_account)}
                                    </span>
                                    <span className="text-[10px] text-gray-400 font-mono">
                                        {selectedTransaction.ledger_account}
                                    </span>
                                </div>
                            </div>

                            {/* Beneficiário do Saldo (Caso destinado a um usuário) */}
                            {selectedTransaction.beneficiary && (
                                <div className="p-4 bg-gradient-to-r from-indigo-50/90 via-purple-50/40 to-white dark:from-indigo-950/40 dark:via-gray-900/60 dark:to-gray-800 rounded-2xl border border-indigo-100 dark:border-indigo-800/80 shadow-xs">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2.5 flex items-center gap-1.5">
                                        <Users className="w-3.5 h-3.5" />
                                        Beneficiário do Saldo
                                    </span>
                                    <div className="flex items-center gap-3.5">
                                        {selectedTransaction.beneficiary.profile_photo_url ? (
                                            <img 
                                                src={selectedTransaction.beneficiary.profile_photo_url} 
                                                alt={selectedTransaction.beneficiary.nome_artistico}
                                                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover shadow-sm border-2 border-white dark:border-gray-700 shrink-0 ring-2 ring-indigo-200/60 dark:ring-indigo-800"
                                            />
                                        ) : (
                                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-black text-lg sm:text-xl flex items-center justify-center shadow-sm shrink-0 border-2 border-white dark:border-gray-700">
                                                {selectedTransaction.beneficiary.nome_artistico ? selectedTransaction.beneficiary.nome_artistico.substring(0, 2).toUpperCase() : 'US'}
                                            </div>
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap mb-1">
                                                <h4 className="text-base sm:text-lg font-black text-gray-900 dark:text-white truncate">
                                                    {(selectedTransaction.beneficiary.formatted_label || '').replace(/[{}]/g, '')}
                                                </h4>
                                                {selectedTransaction.beneficiary.composer_code && (
                                                    <span className="text-[10px] font-mono font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100/70 dark:bg-indigo-900/60 px-2 py-0.5 rounded-full border border-indigo-200/60 dark:border-indigo-800">
                                                        {selectedTransaction.beneficiary.composer_code}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-600 dark:text-gray-300 font-medium truncate">
                                                <span className="text-gray-400">Nome civil:</span> {selectedTransaction.beneficiary.name}
                                            </p>
                                            {selectedTransaction.beneficiary.email && (
                                                <p className="text-[11px] text-gray-400 dark:text-gray-400 truncate mt-0.5 font-mono">
                                                    {selectedTransaction.beneficiary.email}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Descrição */}
                            <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1.5">Descrição do Diário</span>
                                <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed font-medium">
                                    {selectedTransaction.journal_entry?.description || 'Sem descrição informada.'}
                                </p>
                            </div>

                            {/* Rastreabilidade e Auditoria */}
                            <div className="space-y-3">
                                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Rastreabilidade Contábil</h4>
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                    {selectedTransaction.transaction_uuid && (
                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                            <span className="text-[10px] text-gray-400 block mb-1 font-semibold">UUID da Transação</span>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-mono text-[11px] text-gray-700 dark:text-gray-300 truncate" title={selectedTransaction.transaction_uuid}>
                                                    {selectedTransaction.transaction_uuid}
                                                </span>
                                                <button 
                                                    type="button"
                                                    onClick={() => handleCopy(selectedTransaction.transaction_uuid, 'uuid')}
                                                    className="shrink-0 p-1 text-gray-400 hover:text-teal-600 transition-colors"
                                                    title="Copiar UUID"
                                                >
                                                    {copiedKey === 'uuid' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {selectedTransaction.journal_entry?.journal_uuid && (
                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                            <span className="text-[10px] text-gray-400 block mb-1 font-semibold">UUID do Diário</span>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-mono text-[11px] text-gray-700 dark:text-gray-300 truncate" title={selectedTransaction.journal_entry.journal_uuid}>
                                                    {selectedTransaction.journal_entry.journal_uuid}
                                                </span>
                                                <button 
                                                    type="button"
                                                    onClick={() => handleCopy(selectedTransaction.journal_entry.journal_uuid, 'journal')}
                                                    className="shrink-0 p-1 text-gray-400 hover:text-teal-600 transition-colors"
                                                    title="Copiar UUID do Diário"
                                                >
                                                    {copiedKey === 'journal' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {selectedTransaction.ledger_sequence !== undefined && selectedTransaction.ledger_sequence !== null && (
                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                            <span className="text-[10px] text-gray-400 block mb-0.5 font-semibold">Sequência do Ledger</span>
                                            <span className="font-mono text-xs text-gray-800 dark:text-gray-200 font-bold">
                                                #{selectedTransaction.ledger_sequence}
                                            </span>
                                        </div>
                                    )}

                                    {selectedTransaction.balance_after !== undefined && selectedTransaction.balance_after !== null && (
                                        <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                            <span className="text-[10px] text-gray-400 block mb-0.5 font-semibold">Saldo Posterior da Conta</span>
                                            <span className="font-mono text-xs text-gray-800 dark:text-gray-200 font-bold">
                                                {formatMoney(selectedTransaction.balance_after)}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {selectedTransaction.ledger_hash && (
                                    <div className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                        <span className="text-[10px] text-gray-400 block mb-1 font-semibold">Assinatura Criptográfica (Hash)</span>
                                        <span className="font-mono text-[10px] text-gray-600 dark:text-gray-400 break-all select-all">
                                            {selectedTransaction.ledger_hash}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="px-5 sm:px-6 py-3.5 border-t border-gray-100 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-800/80 flex justify-between items-center">
                            <button
                                type="button"
                                onClick={() => {
                                    handleFilterChange('ledger_account', selectedTransaction.ledger_account);
                                    setSelectedTransaction(null);
                                    router.get(route('admin.financial.ledger'), { ...localFilters, ledger_account: selectedTransaction.ledger_account }, { preserveState: true, preserveScroll: true });
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/30 transition-colors cursor-pointer"
                            >
                                <Filter className="w-3.5 h-3.5" />
                                Filtrar por esta conta
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedTransaction(null)}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

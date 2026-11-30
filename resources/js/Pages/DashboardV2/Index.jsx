import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import Swal from 'sweetalert2';
import AptidaoOperacionalCard from '@/components/DashboardV2/AptidaoOperacional/AptidaoOperacionalCard';
import SocialConnectionCard from '@/Components/DashboardV2/Social/SocialConnectionCard';

export default function Index({ user, stats, adminStats, socialConnections }) {
    const { auth } = usePage().props;
    const activeRole = auth.activeRole || 'compositor';
    const isArtista = activeRole === 'cantor';
    const isProdutor = activeRole === 'produtor-musical';
    const isPromoter = activeRole === 'empresario' || activeRole === 'manager' || activeRole === 'promoter';
    const isAdminOrSuperAdmin = ['admin', 'super-admin', 'superadmin'].includes(activeRole)
        || Boolean(auth?.user?.is_admin || auth?.user?.is_super_admin);
    const hasOwnedSocialConnections = Array.isArray(socialConnections) && socialConnections.length > 0;
    const canViewSocialConnections = isAdminOrSuperAdmin || hasOwnedSocialConnections;

    const getGridCols = () => {
        if (isArtista || isPromoter) return 'lg:grid-cols-2';
        if (isProdutor) return 'lg:grid-cols-4';
        return 'lg:grid-cols-4';
    };

    return (
        <AuthenticatedLayout 
            user={user} 
            header="Escritório Virtual"
        >
            <Head title="Escritório Virtual" />
            
            {/* Aptidão Operacional Header Stepper Card */}
            <AptidaoOperacionalCard />

            {/* Central de Conexões Sociais & Publicação Automática (Visível apenas para o dono da integração ou administradores) */}
            {canViewSocialConnections && (
                <SocialConnectionCard initialConnections={socialConnections} />
            )}

            {/* Chamada para Desenvolvimento da Rede de Promoters (Minhas Divulgações) */}
            {(!isArtista && !isPromoter) && (
                <div className="mb-6 bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-900 border border-purple-500/30 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden text-white group">
                    <div className="absolute -right-6 -bottom-6 opacity-10 group-hover:scale-110 transition-transform duration-700 pointer-events-none">
                        <i className="fas fa-users-rays text-9xl text-purple-400"></i>
                    </div>

                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-3 max-w-2xl">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/30 shadow-sm">
                                <i className="fas fa-chart-line text-[10px]"></i>
                                <span>Rede de Promoters • Ganhe 5% em Todas as Liberações</span>
                            </div>

                            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white leading-tight">
                                Não perca tempo, comece já a desenvolver a sua rede de promoters!
                            </h2>

                            <p className="text-slate-300 text-xs sm:text-sm font-medium leading-relaxed">
                                Ganhe <strong className="text-amber-300 font-bold">5% em cima de todas as liberações</strong> da sua rede de promoters. Desenvolva seu time de divulgação com artes profissionais e links inteligentes para impulsionar suas músicas de forma recorrente e escalável.
                            </p>
                        </div>

                        <div className="shrink-0 flex flex-col sm:flex-row md:flex-col gap-3">
                            <Link
                                href="/escritorio-virtual/campanhas?nova=promoter"
                                className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider transition-all shadow-lg shadow-amber-500/25 active:scale-95 cursor-pointer whitespace-nowrap text-center"
                            >
                                <i className="fas fa-bullhorn text-sm"></i>
                                <span>Crie já suas campanhas de captação de promoters</span>
                                <i className="fas fa-arrow-right text-xs"></i>
                            </Link>
                        </div>
                    </div>
                </div>
            )}
                        
            <div className={`grid grid-cols-2 ${getGridCols()} gap-3 sm:gap-6`}>
                {!isArtista && (
                    <>
                        {/* Saldo de Créditos */}
                        <Link 
                            href={route('minha-conta.extrato')}
                            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm shadow-slate-200/50 border border-slate-100 flex flex-col justify-between relative overflow-hidden group hover:border-amber-100 hover:shadow-md transition-all"
                        >
                            <div className="absolute -right-3 -bottom-3 sm:-right-4 sm:-bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                                <i className="fas fa-coins text-6xl sm:text-8xl text-amber-600"></i>
                            </div>
                            <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
                                <div className="w-9 h-9 sm:w-12 sm:h-12 bg-amber-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-amber-500 text-sm sm:text-xl border border-amber-100 shrink-0">
                                    <i className="fas fa-coins"></i>
                                </div>
                                <div className="flex items-center gap-1.5 sm:gap-2">
                                    <span className="text-[9px] sm:text-xs font-bold bg-emerald-50 text-emerald-600 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full border border-emerald-100">Disponível</span>
                                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-amber-600 group-hover:text-white transition-all shrink-0">
                                        <i className="fas fa-arrow-right text-[8px] sm:text-[10px]"></i>
                                    </div>
                                </div>
                            </div>
                            <div className="relative z-10 mt-1 sm:mt-2">
                                <h3 className="text-slate-500 text-[10px] sm:text-xs md:text-sm font-bold tracking-tight sm:tracking-wide uppercase truncate">Saldo de Créditos</h3>
                                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-800 mt-0.5 sm:mt-1">{stats?.saldoCreditos || 0}</div>
                            </div>
                        </Link>
                    </>
                )}

                {/* Obras Registradas */}
                {(!isProdutor && !isPromoter) && (
                    <Link 
                        href={route('dashboard.musicas.index')}
                        className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm shadow-slate-200/50 border border-slate-100 flex flex-col justify-between relative overflow-hidden group hover:border-indigo-100 hover:shadow-md transition-all"
                    >
                    <div className="absolute -right-3 -bottom-3 sm:-right-4 sm:-bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                        <i className="fas fa-music text-6xl sm:text-8xl text-indigo-600"></i>
                    </div>
                    <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
                        <div className="w-9 h-9 sm:w-12 sm:h-12 bg-indigo-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-indigo-500 text-sm sm:text-xl border border-indigo-100 shrink-0">
                            <i className="fas fa-compact-disc"></i>
                        </div>
                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0">
                            <i className="fas fa-arrow-right text-[8px] sm:text-[10px]"></i>
                        </div>
                    </div>
                    <div className="relative z-10 mt-1 sm:mt-2">
                        <h3 className="text-slate-500 text-[10px] sm:text-xs md:text-sm font-bold tracking-tight sm:tracking-wide uppercase truncate">Obras no Catálogo</h3>
                        <div className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-800 mt-0.5 sm:mt-1">{stats?.obras_registradas || 0}</div>
                    </div>
                </Link>
                )}

                {(!isArtista && !isPromoter) && (
                    <>
                        {/* Vídeos Gerados */}
                        <Link 
                            href={route('escritorio-virtual.videos')}
                            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm shadow-slate-200/50 border border-slate-100 flex flex-col justify-between relative overflow-hidden group hover:border-rose-100 hover:shadow-md transition-all"
                        >
                            <div className="absolute -right-3 -bottom-3 sm:-right-4 sm:-bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                                <i className="fas fa-film text-6xl sm:text-8xl text-rose-600"></i>
                            </div>
                            <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
                                <div className="w-9 h-9 sm:w-12 sm:h-12 bg-rose-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-rose-500 text-sm sm:text-xl border border-rose-100 shrink-0">
                                    <i className="fas fa-video"></i>
                                </div>
                                <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-rose-600 group-hover:text-white transition-all shrink-0">
                                    <i className="fas fa-arrow-right text-[8px] sm:text-[10px]"></i>
                                </div>
                            </div>
                            <div className="relative z-10 mt-1 sm:mt-2">
                                <h3 className="text-slate-500 text-[10px] sm:text-xs md:text-sm font-bold tracking-tight sm:tracking-wide uppercase truncate">Vídeos Gerados</h3>
                                <div className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-800 mt-0.5 sm:mt-1">{stats?.total_videos || 0}</div>
                            </div>
                        </Link>
                    </>
                )}

                {/* Contratos Gerados */}
                <Link 
                    href="/escritorio-virtual?v=contratos"
                    className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm shadow-slate-200/50 border border-slate-100 flex flex-col justify-between relative overflow-hidden group hover:border-emerald-100 hover:shadow-md transition-all"
                >
                    <div className="absolute -right-3 -bottom-3 sm:-right-4 sm:-bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                        <i className="fas fa-file-signature text-6xl sm:text-8xl text-emerald-600"></i>
                    </div>
                    <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
                        <div className="w-9 h-9 sm:w-12 sm:h-12 bg-emerald-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-emerald-500 text-sm sm:text-xl border border-emerald-100 shadow-sm shrink-0">
                            <i className="fas fa-file-contract"></i>
                        </div>
                        <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-emerald-600 group-hover:text-white transition-all shrink-0">
                            <i className="fas fa-arrow-right text-[8px] sm:text-[10px]"></i>
                        </div>
                    </div>
                    <div className="relative z-10 mt-1 sm:mt-2">
                        <h3 className="text-slate-500 text-[10px] sm:text-xs md:text-sm font-bold tracking-tight sm:tracking-wide uppercase truncate">Contratos Gerados</h3>
                        <div className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-800 mt-0.5 sm:mt-1">{stats?.total_contratos || 0}</div>
                    </div>
                </Link>

                {/* Agendas Futuras (TopAgendas) */}
                <Link 
                    href="/escritorio-virtual/topagendas"
                    className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm shadow-slate-200/50 border border-slate-100 flex flex-col justify-between relative overflow-hidden group hover:border-indigo-200 hover:shadow-md transition-all"
                >
                    <div className="absolute -right-3 -bottom-3 sm:-right-4 sm:-bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                        <i className="fas fa-calendar-alt text-6xl sm:text-8xl text-indigo-600"></i>
                    </div>
                    <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
                        <div className="w-9 h-9 sm:w-12 sm:h-12 bg-indigo-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-indigo-600 text-sm sm:text-xl border border-indigo-100 shadow-sm shrink-0">
                            <i className="fas fa-calendar-check"></i>
                        </div>
                        <div className="flex items-center gap-1.5">
                            {(stats?.total_agendas_futuras || 0) > 0 && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 animate-pulse">
                                    Ao Vivo
                                </span>
                            )}
                            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0">
                                <i className="fas fa-arrow-right text-[8px] sm:text-[10px]"></i>
                            </div>
                        </div>
                    </div>
                    <div className="relative z-10 mt-1 sm:mt-2">
                        <h3 className="text-slate-500 text-[10px] sm:text-xs md:text-sm font-bold tracking-tight sm:tracking-wide uppercase truncate">Agendas Futuras</h3>
                        <div className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-800 mt-0.5 sm:mt-1 flex items-baseline gap-2">
                            <span>{stats?.total_agendas_futuras || 0}</span>
                            <span className="text-xs font-semibold text-slate-400">rodas</span>
                        </div>
                    </div>
                </Link>

                {/* Licenciamentos — exclusivo para produtor-musical */}
                {isProdutor && (
                    <Link
                        href={route('escritorio-virtual.liberacoes')}
                        className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm shadow-slate-200/50 border border-slate-100 flex flex-col justify-between relative overflow-hidden group hover:border-purple-100 hover:shadow-md transition-all"
                    >
                        <div className="absolute -right-3 -bottom-3 sm:-right-4 sm:-bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                            <i className="fas fa-shield-halved text-6xl sm:text-8xl text-purple-600"></i>
                        </div>
                        <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
                            <div className="w-9 h-9 sm:w-12 sm:h-12 bg-purple-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-purple-500 text-sm sm:text-xl border border-purple-100 shadow-sm shrink-0">
                                <i className="fas fa-shield-halved"></i>
                            </div>
                            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-purple-600 group-hover:text-white transition-all shrink-0">
                                <i className="fas fa-arrow-right text-[8px] sm:text-[10px]"></i>
                            </div>
                        </div>
                        <div className="relative z-10 mt-1 sm:mt-2">
                            <h3 className="text-slate-500 text-[10px] sm:text-xs md:text-sm font-bold tracking-tight sm:tracking-wide uppercase truncate">Licenciamentos</h3>
                            <div className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-800 mt-0.5 sm:mt-1">{stats?.total_licenciamentos || 0}</div>
                        </div>
                    </Link>
                )}

                {/* Card Músicas - exclusivo para Artista */}
                {isArtista && (
                    <a
                        href="/escritorio-virtual?v=musicas"
                        className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm shadow-slate-200/50 border border-slate-100 flex flex-col justify-between relative overflow-hidden group hover:border-purple-100 hover:shadow-md transition-all"
                    >
                        <div className="absolute -right-3 -bottom-3 sm:-right-4 sm:-bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500 pointer-events-none">
                            <i className="fas fa-microphone text-6xl sm:text-8xl text-purple-600"></i>
                        </div>
                        <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
                            <div className="w-9 h-9 sm:w-12 sm:h-12 bg-purple-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-purple-500 text-sm sm:text-xl border border-purple-100 shrink-0">
                                <i className="fas fa-microphone-lines"></i>
                            </div>
                            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-purple-600 group-hover:text-white transition-all shrink-0">
                                <i className="fas fa-arrow-right text-[8px] sm:text-[10px]"></i>
                            </div>
                        </div>
                        <div className="relative z-10 mt-1 sm:mt-2">
                            <h3 className="text-slate-500 text-[10px] sm:text-xs md:text-sm font-bold tracking-tight sm:tracking-wide uppercase truncate">Minhas Músicas</h3>
                            <div className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-800 mt-0.5 sm:mt-1">{stats?.obras_registradas || 0}</div>
                        </div>
                    </a>
                )}
            </div>



            {/* SEÇÃO ADMINISTRATIVA (Apenas se houver adminStats) */}
            {adminStats && (
                <div className="mt-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-10 h-10 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-lg">
                            <i className="fas fa-shield-alt text-sm"></i>
                        </div>
                        <div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Administração</h2>
                            <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">Controle Global do Sistema</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                        {/* Gerenciar Usuários */}
                        <Link 
                            href={route('admin.usuarios.index')}
                            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm border border-slate-100 group hover:border-indigo-100 transition-all flex flex-col justify-between"
                        >
                            <div className="flex items-center justify-between mb-3 sm:mb-6">
                                <div className="w-9 h-9 sm:w-12 sm:h-12 bg-indigo-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-indigo-600 text-sm sm:text-lg border border-indigo-100">
                                    <i className="fas fa-users"></i>
                                </div>
                                <span className="text-xl sm:text-2xl font-black text-slate-800 tracking-tighter">{adminStats.active_users}</span>
                            </div>
                            <div>
                                <h3 className="font-black text-slate-800 text-xs sm:text-base mb-0.5 sm:mb-1 truncate">Usuários</h3>
                                <p className="text-slate-400 text-[9px] sm:text-xs font-bold uppercase tracking-wider truncate">Gestão de acessos</p>
                            </div>
                        </Link>

                        {/* Relatórios */}
                        <Link 
                            href={route('admin.reports.index')}
                            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm border border-slate-100 group hover:border-sky-100 transition-all flex flex-col justify-between"
                        >
                            <div className="flex items-center justify-between mb-3 sm:mb-6">
                                <div className="w-9 h-9 sm:w-12 sm:h-12 bg-sky-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-sky-600 text-sm sm:text-lg border border-sky-100">
                                    <i className="fas fa-chart-bar"></i>
                                </div>
                                <span className="text-xl sm:text-2xl font-black text-slate-800 tracking-tighter">{adminStats.total_payments}</span>
                            </div>
                            <div>
                                <h3 className="font-black text-slate-800 text-xs sm:text-base mb-0.5 sm:mb-1 truncate">Pagamentos</h3>
                                <p className="text-slate-400 text-[9px] sm:text-xs font-bold uppercase tracking-wider truncate">Histórico financeiro</p>
                            </div>
                        </Link>

                        {/* Rifas */}
                        <Link 
                            href={route('admin.rifas.index')}
                            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm border border-slate-100 group hover:border-emerald-100 transition-all flex flex-col justify-between col-span-2 sm:col-span-1"
                        >
                            <div className="flex items-center justify-between mb-3 sm:mb-6">
                                <div className="w-9 h-9 sm:w-12 sm:h-12 bg-emerald-50 rounded-xl sm:rounded-2xl flex items-center justify-center text-emerald-600 text-sm sm:text-lg border border-emerald-100">
                                    <i className="fas fa-ticket-alt"></i>
                                </div>
                                <span className="text-xl sm:text-2xl font-black text-slate-800 tracking-tighter">{adminStats.total_rifas}</span>
                            </div>
                            <div>
                                <h3 className="font-black text-slate-800 text-xs sm:text-base mb-0.5 sm:mb-1 truncate">Rifas</h3>
                                <p className="text-slate-400 text-[9px] sm:text-xs font-bold uppercase tracking-wider truncate">Sorteios ativos</p>
                            </div>
                        </Link>
                    </div>

                    {/* Gráficos Financeiros da Plataforma */}
                    {(() => {
                        if (!adminStats.ledgerData || adminStats.ledgerData.length === 0) return null;

                        const friendlyNames = {
                            'GROSS_SALE': 'Venda Bruta',
                            'AUTHOR_GROSS': 'Fat. Autor',
                            'PLATFORM_GROSS': 'Fat. Plataforma',
                            'AUTHOR_PAYABLE': 'Dir. Autorais',
                            'PROMOTER_COMMISSION_PAYABLE': 'Comissão Promoters',
                            'TAX_PAYABLE': 'Impostos',
                            'CHARGEBACK_RESERVE': 'Res. Chargeback',
                            'OPERATIONAL_RESERVE': 'Res. Operacional',
                            'SOCIAL_DONATION_PAYABLE': 'Doações',
                            'CHARITY_PAYABLE': 'Doações (Caridade)',
                            'PLATFORM_NET_REVENUE': 'Receita Líquida',
                            'NET_AFTER_PROMOTER': 'Líquido Pós-Promoter',
                            'REFERRAL_BONUS_PAYABLE': 'Bônus Padrinho'
                        };

                        const formattedData = adminStats.ledgerData.map(item => ({
                            ...item,
                            name: friendlyNames[item.name] || item.name
                        }));

                        return (
                            <div className="mt-8">
                                <h3 className="text-xl font-black text-slate-800 mb-6 tracking-tight">Saúde Financeira da Plataforma</h3>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    
                                    {/* Donut Chart */}
                                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col items-center justify-center">
                                        <h4 className="font-bold text-slate-700 mb-4 self-start">Composição de Contas</h4>
                                        <div className="w-full h-80">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <PieChart>
                                                    <Pie
                                                        data={formattedData}
                                                        cx="50%"
                                                        cy="50%"
                                                        innerRadius={80}
                                                        outerRadius={110}
                                                        paddingAngle={5}
                                                        dataKey="value"
                                                        stroke="none"
                                                    >
                                                        {formattedData.map((entry, index) => (
                                                            <Cell 
                                                                key={`cell-${index}`} 
                                                                fill={['#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6', '#06b6d4', '#f97316', '#6366f1', '#ec4899'][index % 10]} 
                                                                style={{ outline: 'none' }}
                                                            />
                                                        ))}
                                                    </Pie>
                                                    <RechartsTooltip formatter={(value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)} />
                                                    <Legend />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>

                                    {/* Bar Chart */}
                                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col">
                                        <h4 className="font-bold text-slate-700 mb-4">Saldos por Conta</h4>
                                        <div className="w-full h-80">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <BarChart data={formattedData} margin={{ top: 10, right: 10, left: 20, bottom: 35 }}>
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                                    <XAxis dataKey="name" tick={{fontSize: 10}} interval={0} angle={-35} textAnchor="end" height={45} dy={10} />
                                                    <YAxis tickFormatter={(value) => `R$ ${value}`} tick={{fontSize: 12}} />
                                                    <RechartsTooltip formatter={(value) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)} />
                                                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                                        {formattedData.map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={['#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6', '#06b6d4', '#f97316', '#6366f1', '#ec4899'][index % 10]} />
                                                        ))}
                                                    </Bar>
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>

                                </div>
                            </div>
                        );
                    })()}
                </div>
            )}

        </AuthenticatedLayout>
    );
}

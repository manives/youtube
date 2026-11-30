import React from 'react';
import { X, Users, Settings, FileText, CheckSquare, Sparkles, Zap, Lock, Info, AlertTriangle, Bell, Mail, ShieldCheck, ArrowRight } from 'lucide-react';
import parse from 'html-react-parser';
import ModalHeader from '@/components/ModalHeader';

const ImpactAnalysisModal = ({ 
    isOpen, 
    onClose, 
    impactData, 
    isPublishing,
    onSaveDraft,
    onConfirmPublish 
}) => {
    if (!isOpen) return null;

    const totalUsers = Number(impactData?.users_impacted) || 0;
    const usersByProfile = Array.isArray(impactData?.users_by_profile) ? impactData.users_by_profile : [];
    const featuresAffected = Array.isArray(impactData?.features_affected) ? impactData.features_affected : [];

    const contractsRaw = impactData?.contracts;
    const contractsTotal = typeof contractsRaw?.total === 'number' 
        ? contractsRaw.total 
        : (Array.isArray(contractsRaw) ? contractsRaw.length : (Number(contractsRaw) || 0));
    const contractsDetails = Array.isArray(contractsRaw?.details) 
        ? contractsRaw.details 
        : (Array.isArray(contractsRaw) ? contractsRaw : []);

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
            
            <div className="bg-slate-50 rounded-3xl w-full max-w-[1200px] shadow-2xl relative flex flex-col max-h-[95vh] overflow-hidden">
                <ModalHeader
                    title="Análise de Impacto da Publicação"
                    subtitle="Verifique os impactos desta nova versão em todo o ecossistema da plataforma."
                    icon={Sparkles}
                    onClose={onClose}
                />

                <div className="flex-1 overflow-y-auto p-8 relative">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        
                        {/* 1. USUÁRIOS IMPACTADOS */}
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h3 className="font-bold text-slate-700 flex items-center gap-3 mb-6">
                                <Users className="w-5 h-5 text-indigo-500" />
                                USUÁRIOS IMPACTADOS
                            </h3>
                            <div className="mb-6">
                                <div className="text-3xl font-black text-slate-800">
                                    {totalUsers.toLocaleString('pt-BR')}
                                </div>
                                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                                    Total de usuários
                                </div>
                            </div>
                            
                            <div className="space-y-0">
                                <div className="flex items-center justify-between py-2 border-b border-slate-100 mb-2">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Perfil</span>
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Quantidade</span>
                                </div>
                                {usersByProfile.map((profile, idx) => (
                                    <div key={idx} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                                        <span className="text-sm font-semibold text-slate-600">{profile.name}</span>
                                        <span className="text-sm font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                                            {(Number(profile?.count) || 0).toLocaleString('pt-BR')}
                                        </span>
                                    </div>
                                ))}
                                {usersByProfile.length === 0 && (
                                    <div className="text-sm text-slate-400 italic py-2">Nenhum perfil afetado.</div>
                                )}
                            </div>
                        </div>

                        {/* 2. FUNCIONALIDADES AFETADAS */}
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h3 className="font-bold text-slate-700 flex items-center gap-3 mb-6">
                                <Settings className="w-5 h-5 text-indigo-500" />
                                FUNCIONALIDADES AFETADAS
                            </h3>
                            
                            <ul className="space-y-3">
                                {featuresAffected.map((feature, idx) => (
                                    <li key={idx} className="flex items-center justify-between border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                                        <div className="flex items-center gap-3">
                                            <Lock className="w-4 h-4 text-amber-500" />
                                            <span className="text-sm font-semibold text-slate-700">{feature.name}</span>
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md">
                                            {feature.message}
                                        </span>
                                    </li>
                                ))}
                                {featuresAffected.length === 0 && (
                                    <li className="text-sm text-slate-400 italic">Nenhuma funcionalidade vinculada.</li>
                                )}
                            </ul>
                            
                            {featuresAffected.length > 0 && (
                                <p className="text-[11px] font-semibold text-slate-500 mt-5 flex items-start gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100">
                                    <Info className="w-4 h-4 shrink-0 text-slate-400" /> 
                                    As funcionalidades acima ficarão bloqueadas para os usuários impactados até o novo aceite.
                                </p>
                            )}
                        </div>

                        {/* 3. CONTRATOS DEPENDENTES */}
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h3 className="font-bold text-slate-700 flex items-center gap-3 mb-6">
                                <FileText className="w-5 h-5 text-indigo-500" />
                                CONTRATOS DEPENDENTES
                            </h3>
                            <div className="mb-6">
                                <div className="text-3xl font-black text-slate-800">
                                    {(contractsTotal || 0).toLocaleString('pt-BR')}
                                </div>
                                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                                    Contratos ativos
                                </div>
                            </div>
                            
                            <ul className="space-y-3">
                                {contractsDetails.map((detail, idx) => (
                                    <li key={idx} className="flex items-center gap-3 border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                                        <span className="text-sm font-semibold text-slate-600 flex-1">{detail.label}</span>
                                        <span className="text-sm font-bold text-slate-700">
                                            {(Number(detail?.count) || 0).toLocaleString('pt-BR')}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* 4. ACEITE OBRIGATÓRIO */}
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h3 className="font-bold text-slate-700 flex items-center gap-3 mb-4">
                                <CheckSquare className="w-5 h-5 text-emerald-500" />
                                ACEITE OBRIGATÓRIO
                            </h3>
                            <div className="mb-5 flex items-center gap-3">
                                <div className="text-3xl font-black text-emerald-600 bg-emerald-50 px-4 py-1 rounded-xl border border-emerald-100">
                                    SIM
                                </div>
                            </div>
                            <ul className="space-y-2.5">
                                <li className="flex items-center gap-2 text-sm font-medium text-slate-600">
                                    <div className="w-4 h-4 rounded bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><CheckSquare className="w-3 h-3" /></div>
                                    Notificações internas serão criadas
                                </li>
                                <li className="flex items-center gap-2 text-sm font-medium text-slate-600">
                                    <div className="w-4 h-4 rounded bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><CheckSquare className="w-3 h-3" /></div>
                                    E-mails serão enviados
                                </li>
                                <li className="flex items-center gap-2 text-sm font-medium text-slate-600">
                                    <div className="w-4 h-4 rounded bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><CheckSquare className="w-3 h-3" /></div>
                                    Novo aceite será solicitado
                                </li>
                                <li className="flex items-center gap-2 text-sm font-medium text-slate-600">
                                    <div className="w-4 h-4 rounded bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><CheckSquare className="w-3 h-3" /></div>
                                    Trilhas de auditoria serão registradas
                                </li>
                                <li className="flex items-center gap-2 text-sm font-medium text-slate-600">
                                    <div className="w-4 h-4 rounded bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0"><CheckSquare className="w-3 h-3" /></div>
                                    Funcionalidades dependentes serão bloqueadas
                                </li>
                            </ul>
                        </div>

                        {/* 5. CLASSIFICAÇÃO DA ALTERAÇÃO */}
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h3 className="font-bold text-slate-700 flex items-center gap-3 mb-4">
                                <Sparkles className="w-5 h-5 text-indigo-500" />
                                CLASSIFICAÇÃO DA ALTERAÇÃO
                            </h3>
                            <div className="prose prose-sm max-w-none text-slate-600 font-medium">
                                {impactData?.classification ? (
                                    parse(impactData.classification)
                                ) : (
                                    <div className="flex items-center gap-2 text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                        <span className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-indigo-500 animate-spin" />
                                        Gerando análise com IA...
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 6. AÇÕES QUE SERÃO EXECUTADAS */}
                        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
                            <h3 className="font-bold text-slate-700 flex items-center gap-3 mb-6">
                                <Zap className="w-5 h-5 text-indigo-500" />
                                AÇÕES QUE SERÃO EXECUTADAS
                            </h3>
                            <ul className="space-y-4">
                                <li className="flex items-center justify-between">
                                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                                        <Bell className="w-4 h-4 text-slate-400" /> Notificações internas:
                                    </div>
                                    <span className="font-black text-slate-800">{totalUsers.toLocaleString('pt-BR')}</span>
                                </li>
                                <li className="flex items-center justify-between">
                                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                                        <Mail className="w-4 h-4 text-slate-400" /> E-mails:
                                    </div>
                                    <span className="font-black text-slate-800">{totalUsers.toLocaleString('pt-BR')}</span>
                                </li>
                                <li className="flex items-center justify-between">
                                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                                        <ShieldCheck className="w-4 h-4 text-slate-400" /> Registros de auditoria:
                                    </div>
                                    <span className="font-black text-slate-800">{totalUsers.toLocaleString('pt-BR')}</span>
                                </li>
                                <li className="flex items-center justify-between">
                                    <div className="flex items-center gap-3 text-sm font-semibold text-slate-700">
                                        <AlertTriangle className="w-4 h-4 text-slate-400" /> Solicitações de aceite:
                                    </div>
                                    <span className="font-black text-slate-800">{totalUsers.toLocaleString('pt-BR')}</span>
                                </li>
                            </ul>
                        </div>

                    </div>
                    
                    {/* BOTTOM YELLOW BANNER */}
                    <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-4">
                        <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <h4 className="font-black text-amber-900 uppercase tracking-tight text-sm mb-1">Atenção</h4>
                            <p className="text-sm text-amber-800 font-medium">
                                Esta operação publicará a nova versão; tornará a versão anterior obsoleta; e iniciará imediatamente o processo de bloqueio e notificação para todos os <strong>{totalUsers.toLocaleString('pt-BR')} usuários</strong> impactados.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-slate-100 bg-white z-10 relative flex items-center justify-between">
                    <button 
                        type="button"
                        onClick={onClose}
                        className="px-6 py-3 bg-white border-2 border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-95"
                    >
                        Voltar e Revisar
                    </button>
                    <div className="flex items-center gap-3">
                        <button 
                            type="button"
                            onClick={onSaveDraft}
                            disabled={isPublishing}
                            className="px-6 py-3 bg-white border-2 border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all active:scale-95"
                        >
                            Salvar como Rascunho
                        </button>
                        <button 
                            type="button"
                            onClick={onConfirmPublish}
                            disabled={isPublishing}
                            className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100"
                        >
                            {isPublishing ? (
                                <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                            ) : (
                                <>Confirmar Publicação <ArrowRight className="w-4 h-4 ml-1" /></>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ImpactAnalysisModal;

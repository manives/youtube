import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { 
    ArrowLeft, 
    Split, 
    FileText, 
    ArrowRightCircle,
    Info,
    Calendar,
    CheckCircle2,
    Clock,
    Image as ImageIcon
} from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

const EditoraContractCompare = ({ auth, v1, v2 }) => {
    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Comparador de Versões de Contratos"
            headerSubtitle="ANÁLISE COMPARATIVA DE ALTERAÇÕES CONTRATUAIS"
            headerIcon="fas fa-columns"
        >
            <Head title={`Comparar Contrato v${v1.version} vs v${v2.version}`} />
            
            <div className="text-slate-700 max-w-7xl mx-auto">
                {/* Barra de Navegação e Info */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div className="flex items-center">
                        <Link 
                            href={route('editora.contracts.index')}
                            className="p-2.5 bg-white rounded-xl border border-slate-200 text-slate-500 hover:text-indigo-600 mr-4 shadow-sm transition-all hover:bg-slate-50"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <div>
                            <h2 className="text-lg font-bold text-slate-800">
                                Comparativo de Versões do Contrato
                            </h2>
                            <p className="text-slate-500 text-xs flex items-center gap-1.5 mt-0.5">
                                <span>Versão Anterior:</span>
                                <span className="font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">v{v1.version}</span>
                                <ArrowRightCircle className="w-4 h-4 text-slate-400" />
                                <span>Versão Posterior:</span>
                                <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">v{v2.version}</span>
                            </p>
                        </div>
                    </div>
                    
                    <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200/80 flex items-center gap-2 text-xs text-slate-600 shadow-sm">
                        <Info className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                        <span>Visualização lado-a-lado para identificação de mudanças e cláusulas atualizadas.</span>
                    </div>
                </div>

                {/* Grid Lado a Lado */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-250px)] min-h-[600px]">
                    {/* Left: Older Version */}
                    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="bg-indigo-600 text-white px-6 py-3.5 flex justify-between items-center">
                            <div>
                                <span className="font-bold text-sm">Versão v{v1.version} (Anterior)</span>
                                <div className="text-[11px] text-indigo-200 flex items-center gap-1.5 mt-0.5">
                                    <Clock className="w-3 h-3" />
                                    <span>
                                        {v1.published_at 
                                            ? `Publicado em ${new Date(v1.published_at).toLocaleDateString('pt-BR')}` 
                                            : 'Rascunho não publicado'}
                                    </span>
                                </div>
                            </div>
                            <span className="text-xs bg-indigo-700/60 font-semibold px-2.5 py-1 rounded-lg">
                                ID: #{v1.id}
                            </span>
                        </div>

                        <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                            <div>
                                <strong className="text-slate-800">{v1.title}</strong>
                                {v1.context_key && (
                                    <span className="block font-mono text-[10px] text-slate-400 mt-0.5">{v1.context_key}</span>
                                )}
                            </div>
                            {v1.custom_logo_path && (
                                <span className="flex items-center gap-1 text-[11px] text-purple-600 font-semibold bg-purple-50 px-2 py-0.5 rounded">
                                    <ImageIcon className="w-3 h-3" />
                                    Logo Personalizada
                                </span>
                            )}
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 text-sm leading-relaxed text-slate-700 bg-white">
                            <div 
                                className="prose prose-sm max-w-none text-slate-700" 
                                dangerouslySetInnerHTML={{ __html: v1.content_html || '<p className="text-slate-400 italic">Sem conteúdo nesta versão.</p>' }}
                            />
                        </div>
                    </div>

                    {/* Right: Newer Version */}
                    <div className="flex flex-col h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="bg-emerald-600 text-white px-6 py-3.5 flex justify-between items-center">
                            <div>
                                <span className="font-bold text-sm">Versão v{v2.version} (Atual)</span>
                                <div className="text-[11px] text-emerald-100 flex items-center gap-1.5 mt-0.5">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>
                                        {v2.published_at 
                                            ? `Publicado em ${new Date(v2.published_at).toLocaleDateString('pt-BR')}` 
                                            : 'Rascunho em edição'}
                                    </span>
                                </div>
                            </div>
                            <span className="text-xs bg-emerald-700/60 font-semibold px-2.5 py-1 rounded-lg">
                                ID: #{v2.id}
                            </span>
                        </div>

                        <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                            <div>
                                <strong className="text-slate-800">{v2.title}</strong>
                                {v2.context_key && (
                                    <span className="block font-mono text-[10px] text-slate-400 mt-0.5">{v2.context_key}</span>
                                )}
                            </div>
                            {v2.custom_logo_path && (
                                <span className="flex items-center gap-1 text-[11px] text-purple-600 font-semibold bg-purple-50 px-2 py-0.5 rounded">
                                    <ImageIcon className="w-3 h-3" />
                                    Logo Personalizada
                                </span>
                            )}
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 text-sm leading-relaxed text-slate-800 bg-white">
                            <div 
                                className="prose prose-sm max-w-none text-slate-800" 
                                dangerouslySetInnerHTML={{ __html: v2.content_html || '<p className="text-slate-400 italic">Sem conteúdo nesta versão.</p>' }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
};

export default EditoraContractCompare;

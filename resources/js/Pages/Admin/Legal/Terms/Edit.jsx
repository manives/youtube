import React, { useEffect, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { 
    ArrowLeft, 
    Save, 
    ShieldCheck, 
    AlertCircle,
    FileText,
    History,
    LayoutDashboard,
    Sparkles,
    Loader2
} from 'lucide-react';
import axios from 'axios';
import RichTextEditor from '@/components/Admin/Legal/RichTextEditor';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';
import ImpactAnalysisModal from './ImpactAnalysisModal';

const TermsEdit = ({ auth, version, roles = [], features = [] }) => {
    // Para controlar qual botão está em estado de "carregando" de forma independente
    const [activeAction, setActiveAction] = useState(null);
    const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
    const [isImpactModalOpen, setIsImpactModalOpen] = useState(false);
    const [impactData, setImpactData] = useState(null);
    const [isAnalyzingImpact, setIsAnalyzingImpact] = useState(false);

    // Lógica para corrigir mix de dados (HTML na descrição)
    const looksLikeHtml = (str) => str && str.trim().startsWith('<');
    
    let initialContent = version.content_html || '';
    let initialDescription = version.description || '';

    if (looksLikeHtml(initialDescription) && !initialContent) {
        initialContent = initialDescription;
        initialDescription = 'Migrado do campo descrição.';
    }

    const { data, setData, post, processing, errors, transform } = useForm({
        id: version.id, 
        type: version.type,
        title: version.title || '',
        legal_template_id: version.legal_template_id || null,
        version: version.version,
        content_html: initialContent,
        summary: version.summary || '',
        description: initialDescription,
        is_global: !!version.is_global,
        is_v2_enabled: !!version.is_v2_enabled,
        context_key: version.context_key || '',
        action: 'draft',
        roles: version.roles ? version.roles.map(r => r.id) : [],
        features: version.features ? version.features.map(f => f.id) : [],
    });

    const submit = (actionType) => {
        setActiveAction(actionType);
        
        transform((data) => ({
            ...data,
            action: actionType,
        }));
        
        post('/admin/legal/terms', {
            preserveScroll: true,
            onFinish: () => setActiveAction(null),
            onError: (err) => {
                setActiveAction(null);
                setIsImpactModalOpen(false);
                console.error('Erro ao salvar documento:', err);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro ao Salvar',
                    text: 'Verifique os campos em destaque e tente novamente.',
                });
            },
        });
    };

    const generateAiSummary = async () => {
        if (!data.content_html || data.content_html.length < 50) {
            Swal.fire({
                icon: 'warning',
                title: 'Conteúdo insuficiente',
                text: 'Escreva pelo menos um parágrafo no Conteúdo Principal antes de gerar o resumo.',
            });
            return;
        }

        setIsGeneratingSummary(true);
        try {
            const response = await axios.post(route('admin.legal.terms.ai-summarize'), {
                content_html: data.content_html
            });

            if (response.data.success) {
                setData('summary', response.data.summary);
                Swal.fire({
                    icon: 'success',
                    title: 'Resumo Gerado!',
                    text: 'O resumo foi criado com base no conteúdo principal.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000
                });
            }
        } catch (error) {
            console.error('Erro ao gerar resumo:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro na IA',
                text: error.response?.data?.message || 'Não foi possível gerar o resumo agora.',
            });
        } finally {
            setIsGeneratingSummary(false);
        }
    };

    const handleAnalyzeImpact = async () => {
        if (!data.content_html || data.content_html.length < 50) {
            Swal.fire({
                icon: 'warning',
                title: 'Conteúdo insuficiente',
                text: 'Escreva o conteúdo antes de analisar o impacto.',
            });
            return;
        }

        setIsAnalyzingImpact(true);
        setImpactData(null);
        setIsImpactModalOpen(true);

        try {
            const response = await axios.post(route('admin.legal.terms.impact-analysis'), {
                id: version.id,
                content_html: data.content_html,
                type: data.type,
                roles: data.roles,
                features: data.features,
                context_key: data.context_key
            });

            if (response.data.success) {
                setImpactData(response.data.data);
            }
        } catch (error) {
            console.error('Erro ao analisar impacto:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro na Análise',
                text: 'Não foi possível concluir a análise de impacto.',
            });
            setIsImpactModalOpen(false);
        } finally {
            setIsAnalyzingImpact(false);
        }
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={`Editar ${version.title || version.type || 'Documento'}`}
            headerSubtitle={`VERSÃO ATUAL: ${version.version || '1.0'} • STATUS: ${version.published_at ? 'PUBLICADO' : 'RASCUNHO'}`}
            headerIcon="fas fa-file-contract"
            headerActions={
                <div className="flex items-center gap-2">
                    <Link 
                        href={route('admin.legal.terms.index')}
                        className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl transition-all font-semibold text-xs flex items-center gap-2 shadow-sm active:scale-95"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar
                    </Link>
                    <button 
                        type="button"
                        onClick={() => submit('draft')}
                        disabled={processing}
                        className={`flex justify-center items-center px-4 py-2.5 border rounded-xl transition-all font-bold text-xs active:scale-95 ${
                            processing && activeAction === 'draft' 
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed' 
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 shadow-sm'
                        }`}
                    >
                        <FileText className={`w-4 h-4 mr-1.5 ${processing && activeAction === 'draft' ? 'animate-pulse text-indigo-500' : ''}`} />
                        {processing && activeAction === 'draft' ? 'Salvando...' : 'Salvar no Rascunho'}
                    </button>
                    
                    <button 
                        type="button"
                        onClick={handleAnalyzeImpact}
                        disabled={processing || isAnalyzingImpact}
                        className={`flex justify-center items-center px-4 py-2.5 rounded-xl transition-all font-bold text-xs shadow-md active:scale-95 ${
                            (processing && activeAction === 'publish') || isAnalyzingImpact
                            ? 'bg-indigo-400 text-white cursor-not-allowed shadow-none'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200'
                        }`}
                    >
                        {(processing && activeAction === 'publish') || isAnalyzingImpact ? (
                            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                        ) : (
                            <Sparkles className="w-4 h-4 mr-1.5" />
                        )}
                        Análise de Impacto
                    </button>
                </div>
            }
        >
            <Head title="Editar Rascunho" />
            
            <style>{`
                .cke_notification_warning { display: none !important; }
            `}</style>
            <div>

            <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-1 gap-8 mb-12">
                    {Object.keys(errors).length > 0 && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-bold text-red-800 text-sm mb-1">Não foi possível salvar o documento. Corrija os seguintes erros:</h4>
                                <ul className="list-disc list-inside text-xs text-red-700 space-y-1">
                                    {Object.entries(errors).map(([field, message]) => (
                                        <li key={field}>{message}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    <div className="space-y-12">
                        {/* Alerta de Protocolo de Segurança */}
                        <div className="bg-indigo-900 rounded-3xl p-6 shadow-xl shadow-indigo-100 text-white flex items-center gap-6 border-b-4 border-indigo-500">
                            <div className="p-4 bg-white/10 rounded-2xl">
                                <ShieldCheck className="w-10 h-10 text-indigo-300" />
                            </div>
                            <div>
                                <h4 className="font-black uppercase tracking-tight text-xl leading-tight mb-1">Protocolo de Segurança</h4>
                                <p className="text-indigo-200 text-sm leading-relaxed opacity-90 max-w-3xl">
                                    Documentos publicados são imutáveis para garantir a validade jurídica. Qualquer alteração gera automaticamente um <strong>novo rascunho</strong> com um <strong>incremento automático de versão</strong> (índice sequencial).
                                </p>
                            </div>
                        </div>

                        {/* Card de Configurações Rápidas */}
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Título do Documento</label>
                                    <input 
                                        type="text" 
                                        value={data.title}
                                        onChange={e => setData('title', e.target.value)}
                                        className={`w-full p-3 bg-slate-50 border-none rounded-xl text-sm font-bold focus:ring-2 transition-all ${errors.title ? 'ring-2 ring-red-500 bg-red-50' : 'focus:ring-indigo-500'}`}
                                        placeholder="Ex: Termos de Uso"
                                    />
                                    {errors.title && <p className="mt-2 text-xs text-red-500 font-bold">{errors.title}</p>}
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Identificador da Versão</label>
                                    <div className="w-full p-3 bg-slate-100 border-none rounded-xl text-sm font-bold text-slate-400 flex items-center gap-2 cursor-not-allowed">
                                        <History className="w-4 h-4 text-slate-300" />
                                        {version.published_at ? 'Incremento Automático' : `Versão: ${version.version}`}
                                    </div>
                                    <p className="mt-1 text-[9px] text-slate-400 font-medium">
                                        {version.published_at 
                                            ? "Ao publicar, o sistema gerará a próxima versão sequencial." 
                                            : "Esta é a versão atual deste rascunho."
                                        }
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Descrição da Mudança</label>
                                    <input 
                                        type="text" 
                                        value={data.description}
                                        onChange={e => setData('description', e.target.value)}
                                        className="w-full p-3 bg-slate-50 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 transition-all"
                                        placeholder="Ex: Atualização da cláusula de foro"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8 border-t border-slate-50 pt-8">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Papéis Afetados</label>
                                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 bg-slate-50 border-2 border-transparent rounded-xl">
                                        {roles.map(role => (
                                            <label key={role.id} className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-slate-100">
                                                <input 
                                                    type="checkbox" 
                                                    className="rounded text-indigo-600 focus:ring-indigo-500"
                                                    checked={data.roles.includes(role.id)}
                                                    onChange={e => {
                                                        const newRoles = e.target.checked 
                                                            ? [...data.roles, role.id]
                                                            : data.roles.filter(id => id !== role.id);
                                                        setData('roles', newRoles);
                                                    }}
                                                />
                                                <span className="text-sm font-bold text-slate-700">{role.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Funcionalidades Vinculadas</label>
                                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-3 bg-slate-50 border-2 border-transparent rounded-xl">
                                        {features.map(feature => (
                                            <label key={feature.id} className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-slate-100">
                                                <input 
                                                    type="checkbox" 
                                                    className="rounded text-indigo-600 focus:ring-indigo-500"
                                                    checked={data.features.includes(feature.id)}
                                                    onChange={e => {
                                                        const newFeatures = e.target.checked 
                                                            ? [...data.features, feature.id]
                                                            : data.features.filter(id => id !== feature.id);
                                                        setData('features', newFeatures);
                                                    }}
                                                />
                                                <span className="text-sm font-bold text-slate-700">{feature.name}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 pt-8 border-t border-slate-50">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Escopo de Aplicação</label>
                                <div className="flex items-center gap-6">
                                    <button
                                        type="button"
                                        onClick={() => setData('is_global', true)}
                                        className={`flex-1 flex items-center gap-4 p-5 rounded-2xl border-2 transition-all ${
                                            data.is_global 
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-md' 
                                            : 'bg-slate-50 border-transparent text-slate-400 grayscale hover:bg-slate-100'
                                        }`}
                                    >
                                        <div className={`p-3 rounded-xl ${data.is_global ? 'bg-indigo-600 text-white' : 'bg-slate-200'}`}>
                                            <ShieldCheck className="w-6 h-6" />
                                        </div>
                                        <div className="text-left">
                                            <div className="text-sm font-black uppercase tracking-tight">Global (Padrão)</div>
                                            <div className="text-xs opacity-70 font-bold">Bloqueia o app até que o usuário aceite</div>
                                        </div>
                                    </button>
                                    
                                    <button
                                        type="button"
                                        onClick={() => setData('is_global', false)}
                                        className={`flex-1 flex items-center gap-4 p-5 rounded-2xl border-2 transition-all ${
                                            !data.is_global 
                                            ? 'bg-amber-50 border-amber-500 text-amber-700 shadow-md' 
                                            : 'bg-slate-50 border-transparent text-slate-400 grayscale hover:bg-slate-100'
                                        }`}
                                    >
                                        <div className={`p-3 rounded-xl ${!data.is_global ? 'bg-amber-600 text-white' : 'bg-slate-200'}`}>
                                            <FileText className="w-6 h-6" />
                                        </div>
                                        <div className="text-left">
                                            <div className="text-sm font-black uppercase tracking-tight">Específico / Contextual</div>
                                            <div className="text-xs opacity-70 font-bold">Aberto apenas em locais específicos</div>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            <div className="mt-8 pt-8 border-t border-slate-50">
                                <div className="flex items-center justify-between mb-4">
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Chave de Contexto (ID Técnico)</label>
                                    <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter">
                                        Identificador Imutável
                                    </span>
                                </div>
                                <div className="relative group">
                                    <input 
                                        type="text" 
                                        readOnly
                                        className="w-full p-4 bg-slate-100 border-2 border-slate-200 rounded-2xl text-sm font-black text-slate-400 uppercase tracking-widest cursor-not-allowed transition-all"
                                        value={data.context_key}
                                        placeholder="EX: TERMO_DISTRIBUICAO"
                                    />
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-30 pointer-events-none">
                                        <div className="w-1 h-8 bg-slate-200 rounded-full"></div>
                                        <span className="text-[9px] font-black uppercase text-slate-500 tracking-tighter">API Context</span>
                                    </div>
                                </div>
                                <p className="mt-2.5 text-[10px] text-slate-400 font-bold leading-relaxed px-1 italic">
                                    <span className="text-indigo-500 font-black">ℹ️ Nota:</span> Esta chave vincula todas as versões deste documento ao código do sistema e não pode ser alterada após a criação.
                                </p>
                            </div>
                        </div>

                        {/* Card do Conteúdo Principal */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <div className="space-y-6">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-xl ${version.type === 'terms' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'}`}>
                                        {version.type === 'terms' ? <ShieldCheck className="w-5 h-5" /> : <History className="w-5 h-5" />}
                                    </div>
                                    <div>
                                        <h3 className="font-black text-slate-800 uppercase tracking-tight">Conteúdo Principal</h3>
                                        <p className="text-slate-400 text-xs">Este conteúdo será o que o usuário visualizará para aceite.</p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="min-h-[700px]">
                                <RichTextEditor 
                                    value={data.content_html}
                                    onChange={(val) => setData('content_html', val)}
                                    height={700}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Card do Resumo */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                                <div className={`p-2 rounded-xl ${version.type === 'terms' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'}`}>
                                    <FileText className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 uppercase tracking-tight">Resumo do Documento (Simplificado)</h3>
                                    <p className="text-slate-400 text-xs">Versão curta e objetiva para facilitar a leitura do usuário.</p>
                                </div>
                            </div>
                            
                            <button
                                type="button"
                                onClick={generateAiSummary}
                                disabled={isGeneratingSummary}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-sm active:scale-95 ${
                                    isGeneratingSummary 
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-100'
                                }`}
                            >
                                {isGeneratingSummary ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        Gerando...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-3.5 h-3.5" />
                                        Gerar com IA
                                    </>
                                )}
                            </button>
                        </div>
                        
                        <div className="min-h-[350px]">
                            <RichTextEditor 
                                value={data.summary}
                                onChange={(val) => setData('summary', val)}
                                height={350}
                            />
                        </div>
                    </div>
                    </div>
                </div>
            </div>
            </div>
            
            <ImpactAnalysisModal 
                isOpen={isImpactModalOpen}
                onClose={() => setIsImpactModalOpen(false)}
                impactData={impactData}
                isPublishing={processing && activeAction === 'publish'}
                onSaveDraft={() => {
                    setIsImpactModalOpen(false);
                    submit('draft');
                }}
                onConfirmPublish={() => {
                    submit('publish');
                }}
            />
        </AuthenticatedLayout>
    );
};

export default TermsEdit;

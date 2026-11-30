import React, { useEffect, useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import { 
    ArrowLeft, 
    Save, 
    ShieldCheck, 
    AlertCircle,
    FileText,
    History,
    LayoutDashboard,
    Sparkles,
    Loader2,
    BookOpen,
    RefreshCw,
    XCircle
} from 'lucide-react';
import axios from 'axios';
import RichTextEditor from '@/components/Admin/Legal/RichTextEditor';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';
import ImpactAnalysisModal from './ImpactAnalysisModal';

const TermsCreate = ({ auth, template, templates = [], roles = [], features = [], initial_title }) => {
    const [activeAction, setActiveAction] = useState(null);
    const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
    const [isImpactModalOpen, setIsImpactModalOpen] = useState(false);
    const [impactData, setImpactData] = useState(null);
    const [isAnalyzingImpact, setIsAnalyzingImpact] = useState(false);

    const { data, setData, post, processing, errors, transform } = useForm({
        type: template?.type || 'termo',
        title: initial_title || '',
        legal_template_id: template?.id || null,
        version: '', // Removido controle manual, será calculado pelo servidor
        content_html: template?.content || '',
        summary: '',
        description: template ? `Criado a partir do template: ${template.title}` : '',
        is_global: true,
        is_v2_enabled: true,
        context_key: '',
        action: 'draft',
        roles: [],
        features: []
    });

    // Sincroniza o formulário quando o template mudar (via select)
    useEffect(() => {
        if (template) {
            setData({
                ...data,
                type: template.type || 'termo',
                title: template.title || '',
                legal_template_id: template.id,
                content_html: template.content || '',
                context_key: template.context_key || '',
                description: `Criado a partir do template: ${template.title}`
            });
        }
    }, [template]);

    const submit = (actionType) => {
        setActiveAction(actionType);
        
        transform((data) => ({
            ...data,
            action: actionType,
        }));
        
        post(route('admin.legal.terms.store'), {
            preserveScroll: true,
            onFinish: () => setActiveAction(null),
            onError: (err) => {
                setActiveAction(null);
                setIsImpactModalOpen(false); // Close the modal to reveal the form's global error banner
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

    const handleTemplateChange = (templateId) => {
        if (!templateId) return;
        router.get(route('admin.legal.terms.create'), { template_id: templateId }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Criar Novo Documento Legal"
            headerSubtitle="CADASTRE UM NOVO TERMO, CONTRATO OU POLÍTICA"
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
            <style>{`
                .cke_notification_warning { display: none !important; }
            `}</style>
            <div>
            <Head title="Novo Documento" />

            <div className="max-w-6xl mx-auto">
                {Object.keys(errors).length > 0 && (
                    <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl flex gap-3">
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

                <div className="grid grid-cols-1 gap-12">
                    {/* Configurações Iniciais */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-4">
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Tipo de Documento</label>
                                <select 
                                    className={`w-full px-5 py-3 bg-slate-50 border-2 rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-0 transition-all text-sm font-bold text-slate-700 ${errors.type ? 'border-red-500 bg-red-50' : 'border-transparent'}`}
                                    value={data.type}
                                    onChange={e => setData('type', e.target.value)}
                                >
                                    <option value="termo">Termo (Aceite e Adesão)</option>
                                    <option value="politica">Política (Diretrizes e Regras)</option>
                                    <option value="contrato">Contrato (Acordo de Vontades)</option>
                                    <option value="cookies">Cookies (Políticas de Cookies)</option>
                                </select>
                                {errors.type && <p className="mt-2 text-xs text-red-600 font-bold">{errors.type}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Título do Documento</label>
                                <input 
                                    type="text"
                                    className="w-full px-5 py-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-0 transition-all text-sm font-bold text-slate-700"
                                    value={data.title}
                                    onChange={e => setData('title', e.target.value)}
                                    placeholder="Ex: Termos de Uso"
                                />
                                {errors.title && <p className="mt-2 text-xs text-red-600 font-bold">{errors.title}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Versão</label>
                                <div className="w-full px-5 py-3 bg-slate-100 border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-400 flex items-center gap-2 cursor-not-allowed">
                                    <History className="w-4 h-4" />
                                    Gerada Automaticamente
                                </div>
                                <p className="mt-1 text-[9px] text-slate-400 font-medium">O sistema incrementará o índice automaticamente após a publicação.</p>
                            </div>
                            <div>
                                <label className="block text-xs font-black text-indigo-400 uppercase tracking-widest mb-2">Puxar de um Template</label>
                                <div className="relative">
                                    <select 
                                        className="w-full px-5 py-3 bg-indigo-50/50 border-2 border-dashed border-indigo-100 rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-0 transition-all text-sm font-bold text-indigo-700 appearance-none"
                                        value={template?.id || ''}
                                        onChange={e => handleTemplateChange(e.target.value)}
                                    >
                                        <option value="">-- Selecione um Template --</option>
                                        {templates.map(t => (
                                            <option key={t.id} value={t.id}>{t.title}</option>
                                        ))}
                                    </select>
                                    <BookOpen className="w-4 h-4 text-indigo-300 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-4 border-t border-slate-50 pt-6">
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Papéis Afetados</label>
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
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Funcionalidades Vinculadas</label>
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
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-6 pt-6 border-t border-slate-50">
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Escopo de Aplicação</label>
                                <div className="flex items-center gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setData('is_global', true)}
                                        className={`flex-1 flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                                            data.is_global 
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-sm' 
                                            : 'bg-slate-50 border-transparent text-slate-400 grayscale hover:bg-slate-100'
                                        }`}
                                    >
                                        <ShieldCheck className={`w-5 h-5 ${data.is_global ? 'text-indigo-600' : ''}`} />
                                        <div className="text-left">
                                            <div className="text-xs font-black uppercase tracking-tight">Global (Padrão)</div>
                                            <div className="text-[10px] opacity-70 font-bold">Bloqueia o app até o aceite</div>
                                        </div>
                                    </button>
                                    
                                    <button
                                        type="button"
                                        onClick={() => setData('is_global', false)}
                                        className={`flex-1 flex items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                                            !data.is_global 
                                            ? 'bg-amber-50 border-amber-500 text-amber-700 shadow-sm' 
                                            : 'bg-slate-50 border-transparent text-slate-400 grayscale hover:bg-slate-100'
                                        }`}
                                    >
                                        <FileText className={`w-5 h-5 ${!data.is_global ? 'text-amber-600' : ''}`} />
                                        <div className="text-left">
                                            <div className="text-xs font-black uppercase tracking-tight">Específico</div>
                                            <div className="text-[10px] opacity-70 font-bold">Uso em locais/ações específicas</div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Notas da Versão</label>
                                <textarea 
                                    className="w-full px-5 py-3 bg-slate-50 border-2 border-transparent rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-0 transition-all text-sm text-slate-600 min-h-[72px] resize-none"
                                    value={data.description}
                                    onChange={e => setData('description', e.target.value)}
                                    placeholder="Descreva brevemente o propósito desta nova versão..."
                                    rows={2}
                                />
                            </div>
                        </div>



                        <div className="md:col-span-2 pt-6 border-t border-slate-50">
                            <div className="flex items-center justify-between mb-3">
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest">Chave de Contexto (ID Técnico)</label>
                                {template && (
                                    <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter">
                                        Gerado via Template
                                    </span>
                                )}
                            </div>
                            <div className="relative group">
                                <input 
                                    type="text" 
                                    readOnly={!!template}
                                    className={`w-full px-5 py-3 border-2 rounded-xl text-sm font-bold uppercase tracking-wider transition-all ${
                                        template 
                                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' 
                                        : 'bg-slate-50 border-transparent text-indigo-600 focus:bg-white focus:border-indigo-500 focus:ring-0'
                                    }`}
                                    value={data.context_key}
                                    onChange={e => !template && setData('context_key', e.target.value.toUpperCase().replace(/\s+/g, '_'))}
                                    placeholder="EX: CHECKOUT_MODAL"
                                />
                                {errors.context_key && <p className="mt-2 text-xs text-red-600 font-bold">{errors.context_key}</p>}
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 opacity-40 pointer-events-none">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
                                    <span className="text-[9px] font-black uppercase text-indigo-600">ID Técnico</span>
                                </div>
                            </div>
                            <p className="mt-2 text-[10px] text-slate-400 font-medium italic">
                                {template 
                                    ? "Este identificador é fixo para este template e garante a integridade da aplicação."
                                    : "Use esta chave no código (React/PHP) para carregar este documento em um local específico."
                                }
                            </p>
                        </div>
                    </div>

                    {/* Card do Conteúdo Principal */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                        <div className="space-y-6">
                            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-xl ${data.type === 'terms' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'}`}>
                                        {data.type === 'terms' ? <ShieldCheck className="w-5 h-5" /> : <History className="w-5 h-5" />}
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
                                <div className={`p-2 rounded-xl ${data.type === 'terms' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'}`}>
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

export default TermsCreate;

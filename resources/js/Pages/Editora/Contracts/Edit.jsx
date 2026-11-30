import React, { useState, useRef } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { 
    ArrowLeft, 
    FileText,
    Sparkles,
    Loader2,
    BookOpen,
    AlertCircle,
    Eye,
    Clock,
    CheckCircle2
} from 'lucide-react';
import axios from 'axios';
import RichTextEditor from '@/components/Admin/Legal/RichTextEditor';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Swal from 'sweetalert2';
import ContractVariablesPanel from './ContractVariablesPanel';
import FinancialWarningBanner from './FinancialWarningBanner';
import ContractBrandingSection from './ContractBrandingSection';
import ContractPreviewModal from './ContractPreviewModal';

const EditoraContractsEdit = ({ auth, version, roles = [], features = [], user_branding = {} }) => {
    const editorRef = useRef(null);
    const [activeAction, setActiveAction] = useState(null);
    const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
    const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
    const [previewContent, setPreviewContent] = useState(null);

    const handleOpenPreview = () => {
        let currentContent = data.content_html;
        if (editorRef.current && typeof editorRef.current.getData === 'function') {
            const editorText = editorRef.current.getData();
            if (editorText) {
                currentContent = editorText;
                setData('content_html', editorText);
            }
        }
        setPreviewContent(currentContent);
        setIsPreviewModalOpen(true);
    };

    const isPublished = Boolean(version.published_at);

    const { data, setData, post, processing, errors, transform } = useForm({
        id: version.id,
        type: 'contrato',
        title: version.title || '',
        legal_template_id: version.legal_template_id || null,
        version: version.version,
        content_html: version.content_html || '',
        summary: version.summary || '',
        description: version.description || '',
        is_global: false,
        is_v2_enabled: Boolean(version.is_v2_enabled),
        context_key: version.context_key || '',
        roles: version.roles ? version.roles.map(r => r.id) : [],
        features: version.features ? version.features.map(f => f.id) : [],
        action: 'draft',
        // Branding
        custom_logo: null,
        custom_watermark: null,
        custom_logo_path: version.custom_logo_path || user_branding?.logo_path || '',
        custom_watermark_path: version.custom_watermark_path || user_branding?.watermark_path || '',
        custom_watermark_orientation: version.custom_watermark_orientation || user_branding?.watermark_orientation || 'diagonal',
        custom_watermark_opacity: version.custom_watermark_opacity ?? (user_branding?.watermark_opacity ?? 8),
        remove_custom_logo: false,
        remove_custom_watermark: false,
    });

    const submit = (actionType) => {
        setActiveAction(actionType);
        
        transform((prevData) => {
            const payload = {
                ...prevData,
                action: actionType,
            };

            // Se não for um arquivo File real selecionado pelo usuário, omite para evitar envio de null/string
            if (!(prevData.custom_logo instanceof File)) {
                delete payload.custom_logo;
            }
            if (!(prevData.custom_watermark instanceof File)) {
                delete payload.custom_watermark;
            }

            return payload;
        });
        
        post(route('editora.contracts.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                Swal.fire({
                    icon: 'success',
                    title: actionType === 'publish' ? 'Contrato Publicado!' : 'Rascunho Salvo!',
                    text: actionType === 'publish' ? 'O contrato foi atualizado e está vigente.' : 'Alterações salvas com sucesso no rascunho.',
                    timer: 3000,
                    showConfirmButton: false,
                    toast: true,
                    position: 'top-end'
                });
            },
            onError: () => {
                Swal.fire({
                    icon: 'error',
                    title: 'Atenção aos campos',
                    text: 'Revise os dados antes de prosseguir.',
                    confirmButtonColor: '#4f3af6'
                });
            },
            onFinish: () => {
                setActiveAction(null);
                setIsImpactModalOpen(false);
            }
        });
    };

    const generateAiSummary = async () => {
        if (!data.content_html || data.content_html.length < 50) {
            Swal.fire({
                icon: 'warning',
                title: 'Conteúdo insuficiente',
                text: 'Insira ao menos 50 caracteres no conteúdo do contrato para gerar o resumo.',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 4000
            });
            return;
        }

        setIsGeneratingSummary(true);

        try {
            const response = await axios.post(route('editora.contracts.ai-summarize'), {
                content_html: data.content_html
            });

            if (response.data.success && response.data.summary) {
                setData('summary', response.data.summary);
                Swal.fire({
                    icon: 'success',
                    title: 'Resumo IA Gerado!',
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
                title: 'Falha na IA',
                text: 'Não foi possível gerar o resumo do contrato no momento.',
                confirmButtonColor: '#4f3af6'
            });
        } finally {
            setIsGeneratingSummary(false);
        }
    };

    const handlePublish = () => {
        if (!data.title || !data.content_html) {
            Swal.fire({
                icon: 'warning',
                title: 'Campos Obrigatórios',
                text: 'Preencha o título e o conteúdo do contrato antes de realizar a publicação.',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 4000
            });
            return;
        }

        Swal.fire({
            title: isPublished ? 'Publicar Nova Versão?' : 'Publicar Contrato?',
            text: isPublished 
                ? 'Uma nova versão do contrato será publicada e ficará vigente para novos contratos da sua editora.'
                : 'O contrato ficará ativo e disponível para uso nos licenciamentos e vínculos da sua editora.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: isPublished ? 'Sim, Publicar Nova Versão' : 'Sim, Publicar Contrato',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#4f46e5',
            cancelButtonColor: '#94a3b8',
            reverseButtons: true,
        }).then((result) => {
            if (result.isConfirmed) {
                submit('publish');
            }
        });
    };

    const handleInsertTagIntoEditor = (tag) => {
        if (editorRef.current && editorRef.current.insertText) {
            editorRef.current.insertText(tag);
        } else {
            setData('content_html', (data.content_html || '') + ' ' + tag);
        }
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={`Gerador de Contratos (v${version.version})`}
            headerSubtitle={`EDITANDO MODELO CONTRATUAL • ${isPublished ? 'VERSÃO PUBLICADA' : 'RASCUNHO EM EDIÇÃO'}`}
            headerIcon="fas fa-file-contract"
            headerActions={
                <div className="flex items-center gap-2">
                    <Link 
                        href={route('editora.contracts.index')}
                        className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl transition-all font-semibold text-xs flex items-center gap-2 shadow-sm active:scale-95"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar
                    </Link>

                    <button 
                        type="button"
                        onClick={handleOpenPreview}
                        className="px-4 py-2.5 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded-xl transition-all font-bold text-xs flex items-center gap-1.5 shadow-sm active:scale-95"
                        title="Pré-visualizar contrato da editora com fundo branco"
                    >
                        <Eye className="w-4 h-4" />
                        Pré-visualizar
                    </button>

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
                        onClick={handlePublish}
                        disabled={processing}
                        className={`flex justify-center items-center px-4 py-2.5 rounded-xl transition-all font-bold text-xs shadow-md active:scale-95 ${
                            processing && activeAction === 'publish'
                            ? 'bg-indigo-400 text-white cursor-not-allowed shadow-none'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200'
                        }`}
                    >
                        {processing && activeAction === 'publish' ? (
                            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                        ) : (
                            <Sparkles className="w-4 h-4 mr-1.5" />
                        )}
                        {isPublished ? 'Publicar Nova Versão (Major)' : 'Publicar Contrato'}
                    </button>
                </div>
            }
        >
            <style>{`
                .cke_notification_warning { display: none !important; }
            `}</style>
            <div>
                <Head title={`Gerador de Contratos - Editar v${version.version}`} />

                <div className="w-full">
                    {/* Alerta Importante sobre Valores Financeiros */}
                    <FinancialWarningBanner />

                    {/* Aviso de Versionamento de Contrato */}
                    {isPublished ? (
                        <div className="mb-8 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs text-amber-900 shadow-sm">
                            <div className="flex items-center gap-3">
                                <Clock className="w-5 h-5 text-amber-600 flex-shrink-0" />
                                <div>
                                    <span className="font-bold">Esta versão v{version.version} já está publicada e ativa na plataforma.</span>
                                    <p className="text-[11px] text-amber-800 mt-0.5">
                                        Ao salvar como rascunho, um incremento menor será gerado. Ao publicar, uma nova versão principal (ex: v{(parseInt(version.version) + 1)}.0) será criada mantendo o histórico inalterado.
                                    </p>
                                </div>
                            </div>
                            <span className="font-bold text-[10px] bg-amber-200 text-amber-900 px-2.5 py-1 rounded-full uppercase tracking-wider">
                                Imutável
                            </span>
                        </div>
                    ) : (
                        <div className="mb-8 p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between text-xs text-blue-900 shadow-sm">
                            <div className="flex items-center gap-3">
                                <CheckCircle2 className="w-5 h-5 text-blue-600 flex-shrink-0" />
                                <div>
                                    <span className="font-bold">Você está editando o rascunho da versão v{version.version}.</span>
                                    <p className="text-[11px] text-blue-800 mt-0.5">
                                        Você pode salvar alterações no rascunho livremente ou publicar para torná-lo ativo imediatamente.
                                    </p>
                                </div>
                            </div>
                            <span className="font-bold text-[10px] bg-blue-200 text-blue-900 px-2.5 py-1 rounded-full uppercase tracking-wider">
                                Rascunho
                            </span>
                        </div>
                    )}

                    {Object.keys(errors).length > 0 && (
                        <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl flex gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-bold text-red-800 text-sm mb-1">Não foi possível salvar o contrato. Corrija os seguintes campos:</h4>
                                <ul className="list-disc list-inside text-xs text-red-700 space-y-1">
                                    {Object.entries(errors).map(([field, message]) => (
                                        <li key={field}>{message}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* Card de Configurações Básicas */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 mb-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Título do Contrato</label>
                                <input 
                                    type="text" 
                                    className={`w-full px-5 py-3.5 bg-slate-50 border-2 rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-0 transition-all text-sm font-bold text-slate-700 ${errors.title ? 'border-red-500 bg-red-50' : 'border-transparent'}`}
                                    placeholder="Ex: Contrato de Licenciamento Exclusivo"
                                    value={data.title}
                                    onChange={e => setData('title', e.target.value)}
                                />
                                {errors.title && <p className="mt-2 text-xs text-red-600 font-bold">{errors.title}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                                    Identificador Unificado (Context Key)
                                </label>
                                <input 
                                    type="text" 
                                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-700 uppercase focus:bg-white focus:border-indigo-500"
                                    value={data.context_key}
                                    onChange={e => setData('context_key', e.target.value)}
                                />
                                <p className="mt-1 text-[11px] text-slate-400">Identificador unificado no banco para versionamento progressivo deste contrato.</p>
                            </div>
                        </div>
                    </div>

                    {/* Seção de Identidade Visual (Logo e Marca d'água) */}
                    <ContractBrandingSection 
                        logoUrl={data.custom_logo ? URL.createObjectURL(data.custom_logo) : (version.custom_logo_url || user_branding?.logo_url || null)}
                        watermarkUrl={data.custom_watermark ? URL.createObjectURL(data.custom_watermark) : (version.custom_watermark_url || user_branding?.watermark_url || null)}
                        watermarkOrientation={data.custom_watermark_orientation}
                        watermarkOpacity={data.custom_watermark_opacity}
                        onLogoChange={(file) => {
                            setData(prev => ({
                                ...prev,
                                custom_logo: file,
                                remove_custom_logo: false,
                            }));
                        }}
                        onWatermarkChange={(file) => {
                            setData(prev => ({
                                ...prev,
                                custom_watermark: file,
                                remove_custom_watermark: false,
                            }));
                        }}
                        onWatermarkOrientationChange={(val) => {
                            setData('custom_watermark_orientation', val);
                        }}
                        onWatermarkOpacityChange={(val) => {
                            setData('custom_watermark_opacity', val);
                        }}
                        onRemoveLogo={() => {
                            setData(prev => ({
                                ...prev,
                                custom_logo: null,
                                custom_logo_path: '',
                                remove_custom_logo: true,
                            }));
                        }}
                        onRemoveWatermark={() => {
                            setData(prev => ({
                                ...prev,
                                custom_watermark: null,
                                custom_watermark_path: '',
                                remove_custom_watermark: true,
                            }));
                        }}
                    />

                    {/* Painel Completo de Variáveis Disponíveis com 1-Click Copy & Insert */}
                    <ContractVariablesPanel onInsertTag={handleInsertTagIntoEditor} />

                    {/* Card do Conteúdo Principal com RichTextEditor */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 mb-8">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                                    <FileText className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 uppercase tracking-tight">Cláusulas e Conteúdo do Contrato</h3>
                                    <p className="text-slate-400 text-xs">O editor é mantido com visual limpo para facilitar sua redação. A formatação final, logo e marca d'água são aplicadas na pré-visualização e documento final.</p>
                                </div>
                            </div>

                            <button 
                                type="button"
                                onClick={handleOpenPreview}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
                            >
                                <Eye className="w-3.5 h-3.5 text-indigo-600" />
                                Pré-visualizar
                            </button>
                        </div>

                        <RichTextEditor 
                            ref={editorRef}
                            value={data.content_html}
                            onChange={content => setData('content_html', content)}
                            error={errors.content_html}
                        />
                    </div>

                    {/* Card do Resumo Simplificado */}
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 mb-12">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                                    <BookOpen className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 uppercase tracking-tight">Resumo Executivo do Contrato</h3>
                                    <p className="text-slate-400 text-xs">Visão simplificada em tópicos para transparência jurídica aos contratantes.</p>
                                </div>
                            </div>
                            
                            <button
                                type="button"
                                onClick={generateAiSummary}
                                disabled={isGeneratingSummary}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-sm active:scale-95 ${
                                    isGeneratingSummary 
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                                }`}
                            >
                                {isGeneratingSummary ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                                        <span>Gerando com IA...</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                                        <span>Gerar Resumo com IA</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <textarea 
                            rows="4"
                            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-0 text-sm font-medium text-slate-700"
                            placeholder="Descreva de forma clara e objetiva o resumo das principais obrigações, prazos e percentuais deste contrato..."
                            value={data.summary || ''}
                            onChange={e => setData('summary', e.target.value)}
                        />
                    </div>
                </div>


                {/* Modal de Pré-visualização do Contrato da Editora (PDF Padrão da Plataforma) */}
                <ContractPreviewModal
                    isOpen={isPreviewModalOpen}
                    onClose={() => setIsPreviewModalOpen(false)}
                    contractId={data.id}
                    version={data.version}
                    contentHtml={previewContent !== null ? previewContent : data.content_html}
                    title={data.title}
                    customLogoPath={data.custom_logo_path}
                    customWatermarkPath={data.custom_watermark_path}
                    customLogoFile={data.custom_logo}
                    customWatermarkFile={data.custom_watermark}
                    customWatermarkOrientation={data.custom_watermark_orientation}
                    customWatermarkOpacity={data.custom_watermark_opacity}
                    removeCustomLogo={data.remove_custom_logo}
                    removeCustomWatermark={data.remove_custom_watermark}
                />
            </div>
        </AuthenticatedLayout>
    );
};

export default EditoraContractsEdit;

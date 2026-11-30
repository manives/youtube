import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { 
    Settings,
    Check,
    ArrowLeft, 
    Save, 
    Layout, 
    Info,
    Variable,
    Sparkles,
    ShieldCheck
} from 'lucide-react';
import RichTextEditor from '@/components/Admin/Legal/RichTextEditor';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

const TemplatesCreate = ({ auth, template }) => {
    const isEdit = !!template;
    const [copiedName, setCopiedName] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');

    const { data, setData, post, put, processing, errors } = useForm({
        title: template?.title || '',
        slug: template?.slug || '',
        context_key: template?.context_key || '',
        type: template?.type || 'contrato',
        content: template?.content || '',
        description: template?.description || '',
        is_active: template ? !!template.is_active : true,
        requires_acceptance: template ? !!template.requires_acceptance : false,
        is_mandatory: template ? !!template.is_mandatory : false,
        version: template?.version || '1.0'
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (isEdit) {
            put(route('admin.legal.templates.update', template.id));
        } else {
            post(route('admin.legal.templates.store'));
        }
    };

    const variables = [
        // Compositor (Cedente)
        { name: 'cedente_nome', desc: 'Nome do compositor' },
        { name: 'cedente_artistico', desc: 'Nome artístico do compositor' },
        { name: 'cedente_cpf', desc: 'CPF do compositor' },
        { name: 'cedente_rg', desc: 'RG do compositor' },
        { name: 'cedente_org_expeditor', desc: 'Órgão expedidor do RG do compositor' },
        { name: 'cedente_data_nascimento', desc: 'Data de nascimento do compositor' },
        { name: 'cedente_endereco', desc: 'Endereço do compositor' },
        { name: 'cedente_cep', desc: 'CEP do compositor' },
        { name: 'cedente_email', desc: 'E-mail do compositor' },
        { name: 'cedente_whatsapp', desc: 'WhatsApp do compositor' },
        { name: 'cedente_telefone', desc: 'Telefone do compositor' },
        { name: 'cedente_redes_sociais', desc: 'Redes sociais do compositor' },

        // Artista
        { name: 'artista_nome', desc: 'Nome do artista' },
        { name: 'artista_artistico', desc: 'Nome artístico do artista' },
        { name: 'artista_cpf', desc: 'CPF/CNPJ do artista' },
        { name: 'artista_data_nascimento', desc: 'Nascimento/Fundação do artista' },
        { name: 'artista_endereco', desc: 'Endereço do artista' },
        { name: 'artista_cep', desc: 'CEP do artista' },
        { name: 'artista_email', desc: 'E-mail do artista' },
        { name: 'artista_telefone', desc: 'Telefone do artista' },

        // Responsável
        { name: 'responsavel_nome', desc: 'Nome do responsável' },
        { name: 'responsavel_cpf', desc: 'CPF/CNPJ do responsável' },
        { name: 'responsavel_data_nascimento', desc: 'Data de nascimento do responsável' },
        { name: 'responsavel_endereco', desc: 'Endereço do responsável' },
        { name: 'responsavel_cep', desc: 'CEP do responsável' },
        { name: 'responsavel_email', desc: 'E-mail do responsável' },
        { name: 'responsavel_telefone', desc: 'Telefone do responsável' },
        
        // Obra Musical
        { name: 'titulo_musica', desc: 'Título da obra (Legado)' },
        { name: 'obra_titulo', desc: 'Título da obra' },
        { name: 'obra_tipo_liberacao', desc: 'Tipo de licenciamento' },
        { name: 'percentual', desc: 'Percentual cedido (Legado)' },
        { name: 'obra_percentual', desc: 'Percentual cedido da obra' },
        { name: 'obra_compositores_lista', desc: 'Lista de compositores da obra' },
        { name: 'obra_formato_disponibilidade', desc: 'Formato de disponibilidade' },
        { name: 'obra_periodo_gravacao', desc: 'Período de gravação' },
        { name: 'obra_vigencia', desc: 'Vigência do licenciamento' },
        { name: 'obra_letra', desc: 'Letra da obra' },

        // Lógica Condicional (Booleanos)
        { name: 'is_responsavel_cnpj', desc: 'O responsável é pessoa jurídica?' },
        { name: 'is_responsavel_cpf', desc: 'O responsável é pessoa física?' },
        { name: 'is_liberacao_simples', desc: 'É licenciamento simples?' },
        { name: 'is_instrumental', desc: 'A obra é instrumental?' },
        { name: 'tem_onus', desc: 'Possui valor pago (ônus)?' },

        // Datas e Local
        { name: 'data_atual', desc: 'Data atual' },
        { name: 'data_contrato', desc: 'Data do contrato' },
        { name: 'cidade_data_extenso', desc: 'Cidade e data por extenso' },
        { name: 'data_assinatura_formatada', desc: 'Data e hora da assinatura formatada' },

        // Dados de Plataforma / Usuário (Legado)
        { name: 'user_name', desc: 'Nome do usuário logado' },
        { name: 'user_cpf', desc: 'CPF/CNPJ do usuário logado' },
        { name: 'user_email', desc: 'E-mail do usuário logado' },
        { name: 'razao_social_plataforma', desc: 'Razão Social da Plataforma' },
        { name: 'nome_fantasia_plataforma', desc: 'Nome Fantasia da Plataforma' },
        { name: 'cnpj_plataforma', desc: 'CNPJ da Plataforma' },
        { name: 'endereco_plataforma', desc: 'Endereço da Plataforma' },

        // Blocos e Funcionalidades
        { name: 'assinatura_autorizante', desc: 'Bloco de Assinatura do Compositor' },
        { name: 'assinatura_liberacao', desc: 'Bloco de Assinatura do Licenciamento' },
        { name: 'assinatura_plataforma', desc: 'Bloco de Assinatura da Plataforma' },
        { name: 'quebra_pagina', desc: 'Quebra de Página Forçada' },

        // Dados de Transação e Licença
        { name: 'id_transacao', desc: 'ID Único da Transação' },
        { name: 'data_hora_transacao', desc: 'Data/Hora da Transação' },
        { name: 'codigo_licenca', desc: 'Código da Licença' },
        { name: 'codigo_nome', desc: 'Código da Licença (Alias)' },
        { name: 'versao_contratual', desc: 'Versão Contratual' },
        { name: 'identificador_operacao', desc: 'Identificador da Operação' },

        // 1) Identificação do aditivo
        { name: 'codigo_aditivo', desc: 'Código único do termo aditivo' },
        { name: 'id_operacao_aditivo', desc: 'ID da operação do aditivo' },
        { name: 'versao_contratual_aditivo', desc: 'Versão do template do aditivo' },
        { name: 'data_assinatura_aditivo', desc: 'Data da assinatura eletrônica' },
        { name: 'data_eficacia_aditivo', desc: 'Data de eficácia jurídica e operacional da conversão' },
        { name: 'cidade_assinatura', desc: 'Cidade do fechamento' },
        { name: 'uf_assinatura', desc: 'UF do fechamento' },
        
        // 2) Vínculo com o contrato originário
        { name: 'codigo_licenca_vinculada_original', desc: 'Código do contrato simples originário' },
        { name: 'id_operacao_vinculada_original', desc: 'ID da operação do contrato simples originário' },
        { name: 'versao_contratual_contrato_original', desc: 'Versão contratual do contrato simples originário' },
        
        // 3) Identificação da obra convertida
        { name: 'titulo_obra_convertida', desc: 'Título da música que está sendo convertida para exclusiva' },
        { name: 'id_obra_convertida', desc: 'Identificador sistêmico da música convertida' },
        
        // 4) Prazo e vigência
        { name: 'prazo_adicional_exclusivo', desc: 'Prazo adicional contratado para a exclusiva' },
        { name: 'nova_vigencia_final', desc: 'Nova data final da licença exclusiva da música convertida' },
        { name: 'prazo_licenca_simples_original_meses', desc: 'Prazo total da licença simples originária' },
        { name: 'meses_remanescentes_musica_convertida', desc: 'Meses ainda não fruídos da música convertida na data de eficácia' },
        
        // 5) Bloco financeiro da licença simples originária
        { name: 'valor_total_licenca_simples_original', desc: 'Valor total pago pelo pacote simples originário' },
        { name: 'quantidade_musicas_pacote_simples', desc: 'Quantidade de músicas licenciadas no pacote simples' },
        { name: 'valor_medio_por_musica_simples', desc: 'Valor médio individual da música dentro do pacote simples' },
        { name: 'valor_mensal_musica_simples', desc: 'Valor mensal da música convertida dentro da simples' },
        { name: 'credito_migracao_musica', desc: 'Crédito financeiro do saldo remanescente da música convertida' },
        
        // 6) Bloco financeiro da exclusiva
        { name: 'valor_licenca_exclusiva_bruto', desc: 'Valor bruto da licença exclusiva' },
        { name: 'desconto_comercial_exclusiva', desc: 'Desconto adicional além do crédito da simples' },
        { name: 'valor_licenca_exclusiva_final', desc: 'Valor final líquido da exclusiva após abatimentos' },
    ];

    const handleCopy = async (name) => {
        const tag = `{{${name}}}`;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(tag);
            } else {
                throw new Error('Clipboard API indisponível');
            }
        } catch {
            const textarea = document.createElement('textarea');
            textarea.value = tag;
            textarea.style.position = 'fixed';
            textarea.style.left = '-9999px';
            document.body.appendChild(textarea);
            textarea.focus();
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
        }
        setCopiedName(name);
        setTimeout(() => setCopiedName(null), 2000);
    };

    const filteredVariables = variables.filter(v => 
        v.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        v.desc.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const generateSlug = () => {
        if (!data.title) return;
        
        const slug = data.title
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '') // Remove acentos
            .replace(/[^a-z0-z0-9\s-]/g, '') // Remove caracteres especiais
            .trim()
            .replace(/\s+/g, '-') // Espaços para hífens
            .replace(/-+/g, '-'); // Remove hífens duplicados
            
        setData('slug', slug);
    };

    return (
        <AuthenticatedLayout
            user={auth.user}
            header="Novo Template de Contrato"
        >
            <Head title="Novo Template" />
            <div className="max-w-6xl mx-auto">
                <form onSubmit={handleSubmit}>
                    <div className="flex justify-between items-center mb-8">
                        <div className="flex items-center">
                            <Link 
                                href={route('admin.legal.templates.index')}
                                className="p-2 bg-white rounded-lg border border-gray-200 text-gray-500 hover:text-indigo-600 mr-4 shadow-sm transition-all"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </Link>

                        </div>
                        
                        <button 
                            type="submit"
                            disabled={processing}
                            className="flex items-center px-6 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 font-bold disabled:opacity-50"
                        >
                            <Save className="w-4 h-4 mr-2" />
                            {processing ? 'Salvando...' : 'Salvar Template'}
                        </button>
                    </div>

                    {/* Configurações do Modelo (Top Horizontal) */}
                    <div className="bg-white p-8 rounded-[32px] shadow-sm border border-slate-100 mb-8">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500 shadow-sm">
                                <Settings className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="font-black text-slate-800 uppercase tracking-tighter text-lg">Configurações Gerais</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Identificação e Comportamento do Template</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
                            <div className="md:col-span-4">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Título do Modelo</label>
                                <input 
                                    type="text"
                                    className={`w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 text-sm font-bold text-slate-700 ${errors.title ? 'ring-2 ring-red-500 bg-red-50' : 'focus:ring-indigo-500/20 shadow-inner'}`}
                                    value={data.title}
                                    onChange={e => setData('title', e.target.value)}
                                    placeholder="Ex: Contrato de Licenciamento Padrão"
                                />
                                {errors.title && <p className="mt-1 text-[10px] text-red-600 font-bold ml-2">{errors.title}</p>}
                            </div>

                            <div className="md:col-span-3">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Slug (Identificador)</label>
                                <div className="relative">
                                    <input 
                                        type="text"
                                        value={data.slug}
                                        onChange={e => setData('slug', e.target.value)}
                                        className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500/20 transition-all pr-24 shadow-inner"
                                        placeholder="ex: termos-gerais"
                                    />
                                    <button 
                                        type="button"
                                        onClick={generateSlug}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-2 bg-white border border-indigo-100 text-indigo-600 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-sm flex items-center gap-1.5 active:scale-95"
                                    >
                                        <Sparkles className="w-3 h-3" /> Gerar
                                    </button>
                                </div>
                                {errors.slug && <p className="text-[10px] text-red-500 font-bold mt-1 ml-2">{errors.slug}</p>}
                            </div>

                            <div className="md:col-span-3">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tipo de Documento</label>
                                <select 
                                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 text-sm font-bold text-slate-700 shadow-inner"
                                    value={data.type}
                                    onChange={e => setData('type', e.target.value)}
                                >
                                    <option value="contrato">Contrato (Acordo de Vontades)</option>
                                    <option value="termo">Termo (Aceite e Adesão)</option>
                                    <option value="politica">Política (Diretrizes e Regras)</option>
                                    {/* Outras opções podem ser adicionadas conforme necessário */}
                                </select>
                            </div>

                            <div className="md:col-span-2 flex flex-col gap-2 pb-1">
                                <label className="flex items-center gap-3 cursor-pointer group">
                                    <input 
                                        type="checkbox" 
                                        className="w-5 h-5 rounded border-slate-200 text-indigo-600 focus:ring-indigo-500 transition-all"
                                        checked={data.is_active}
                                        onChange={e => setData('is_active', e.target.checked)}
                                    />
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-indigo-600 transition-colors">Template Ativo</span>
                                </label>
                                <label className="flex items-center gap-3 cursor-pointer group">
                                    <input 
                                        type="checkbox" 
                                        className="w-5 h-5 rounded border-slate-200 text-indigo-600 focus:ring-indigo-500 transition-all"
                                        checked={data.is_mandatory}
                                        onChange={e => setData('is_mandatory', e.target.checked)}
                                    />
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-indigo-600 transition-colors">Obrigatório</span>
                                </label>
                                <label className="flex items-center gap-3 cursor-pointer group">
                                    <input 
                                        type="checkbox" 
                                        className="w-5 h-5 rounded border-slate-200 text-indigo-600 focus:ring-indigo-500 transition-all"
                                        checked={data.requires_acceptance}
                                        onChange={e => setData('requires_acceptance', e.target.checked)}
                                    />
                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest group-hover:text-indigo-600 transition-colors">Requer Aceite</span>
                                </label>
                            </div>

                            <div className="md:col-span-6 pt-2 border-t border-slate-100/60">
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Chave de Contexto (ID Técnico)</label>
                                <input 
                                    type="text"
                                    className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 uppercase focus:ring-2 focus:ring-indigo-500/20 shadow-inner placeholder:normal-case"
                                    value={data.context_key}
                                    onChange={e => setData('context_key', e.target.value.toUpperCase().replace(/\s+/g, '_'))}
                                    placeholder="Deixe em branco para auto-gerar a partir do slug"
                                />
                                <p className="mt-1 text-[9px] text-slate-400 italic">Vincule este modelo dinâmico a um escopo fixo do código.</p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Main Content: Editor */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className={`bg-white p-6 rounded-xl shadow-sm border transition-all ${errors.content ? 'border-red-300 ring-4 ring-red-50' : 'border-gray-100'}`}>
                                <div className="flex justify-between items-center mb-2">
                                    <label className={`block text-sm font-bold ${errors.content ? 'text-red-600' : 'text-gray-700'}`}>Conteúdo do Documento</label>
                                    {errors.content && <span className="text-xs font-bold text-red-500 uppercase tracking-widest">Obrigatório</span>}
                                </div>
                                <RichTextEditor 
                                    value={data.content}
                                    onChange={(val) => setData('content', val)}
                                    placeholder="Escreva as cláusulas do contrato aqui..."
                                />
                                {errors.content && <p className="mt-2 text-sm text-red-600 font-medium">{errors.content}</p>}
                            </div>

                            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                                <label className="block text-sm font-bold text-gray-700 mb-2">Descrição Interna</label>
                                <textarea 
                                    className="w-full p-4 bg-gray-50 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm h-32"
                                    placeholder="Notas sobre este template (uso exclusivo administrativo)..."
                                    value={data.description}
                                    onChange={e => setData('description', e.target.value)}
                                ></textarea>
                            </div>
                        </div>

                        <div className="lg:col-span-1 lg:sticky lg:top-8">
                            <div className="bg-indigo-900 rounded-[40px] p-8 shadow-xl shadow-indigo-100 flex flex-col h-[850px]">
                                <div className="flex items-center justify-between mb-6">
                                    <h3 className="font-black text-white uppercase tracking-widest text-xs flex items-center">
                                        <Variable className="w-4 h-4 mr-2 text-indigo-300" />
                                        Variáveis
                                    </h3>
                                    <span className="bg-white/10 text-indigo-200 text-[10px] font-black px-2 py-0.5 rounded-full border border-white/5">
                                        {filteredVariables.length}
                                    </span>
                                </div>

                                {/* Busca com Destaque */}
                                <div className="relative mb-6">
                                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
                                        <Sparkles className="w-4 h-4 text-indigo-300/50" />
                                    </div>
                                    <input 
                                        type="text"
                                        value={searchQuery}
                                        onChange={e => setSearchQuery(e.target.value)}
                                        placeholder="Pesquisar..."
                                        className="w-full bg-white/10 border border-white/10 rounded-2xl pl-12 pr-4 py-3 text-sm text-white placeholder-white/30 focus:bg-white/20 focus:ring-2 focus:ring-indigo-400 transition-all outline-none shadow-inner"
                                    />
                                </div>

                                <div className="h-px bg-white/5 mb-6 w-full" />

                                {/* Lista com Scroll */}
                                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-3 no-scrollbar">
                                    {filteredVariables.length > 0 ? (
                                        filteredVariables.map(v => (
                                            <div key={v.name} className={`p-4 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${copiedName === v.name ? 'bg-emerald-500/20 border-emerald-500/50' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}
                                                onClick={() => handleCopy(v.name)}
                                            >
                                                <div className="flex justify-between items-center mb-1">
                                                    <code className={`font-bold text-[11px] transition-colors ${copiedName === v.name ? 'text-emerald-300' : 'text-indigo-200'}`}>{`{{${v.name}}}`}</code>
                                                    <div className="flex items-center gap-1.5">
                                                        {copiedName === v.name ? (
                                                            <span className="text-[9px] text-emerald-400 uppercase font-black flex items-center gap-1 animate-in zoom-in-50">
                                                                Copiado!
                                                            </span>
                                                        ) : (
                                                            <span className="text-[9px] text-white/20 uppercase font-black opacity-0 group-hover:opacity-100 transition-opacity">Copiar</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <p className={`text-[10px] leading-tight transition-colors ${copiedName === v.name ? 'text-emerald-100/60' : 'text-white/40'}`}>{v.desc}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="flex flex-col items-center justify-center py-10 text-center">
                                            <p className="text-xs text-white/20 font-medium">Nenhuma variável encontrada para sua busca.</p>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-8 pt-8 border-t border-white/5 space-y-4">
                                    <h3 className="font-black text-white uppercase tracking-widest text-[10px] flex items-center opacity-60">
                                        <Layout className="w-3.5 h-3.5 mr-2" />
                                        Lógica Condicional
                                    </h3>
                                    
                                    <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-3">
                                        <p className="text-[10px] text-indigo-200/60 leading-relaxed italic">
                                            Use blocos condicionais para exibir partes do texto apenas se a variável existir.
                                        </p>
                                        
                                        <div className="space-y-2">
                                            <div 
                                                className="p-2.5 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 cursor-pointer transition-all group"
                                                onClick={() => {
                                                    navigator.clipboard.writeText('[[if variavel]]\n  O conteúdo aqui só aparece se "variavel" existir.\n[[endif]]');
                                                    setCopiedName('logic_if');
                                                    setTimeout(() => setCopiedName(null), 2000);
                                                }}
                                            >
                                                <code className="text-[10px] text-indigo-300 font-bold block mb-1">[[if ...]] [[endif]]</code>
                                                <span className="text-[9px] text-white/30 uppercase font-black">
                                                    {copiedName === 'logic_if' ? 'Copiado!' : 'Clique para copiar snippet'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-6 pt-6 border-t border-white/5 flex items-start gap-2 text-indigo-200/40">
                                    <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                    <p className="text-[10px] italic leading-relaxed">
                                        Clique para copiar e cole no editor.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
};

export default TemplatesCreate;

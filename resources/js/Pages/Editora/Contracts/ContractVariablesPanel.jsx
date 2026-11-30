import React, { useState, useMemo } from 'react';
import { 
    Search, 
    Copy, 
    Check, 
    Code, 
    PlusCircle, 
    Sparkles, 
    Info, 
    Tag, 
    Layers, 
    AlertTriangle,
    ChevronDown,
    ChevronUp,
    LayoutGrid,
    List
} from 'lucide-react';
import Swal from 'sweetalert2';

export const CONTRACT_VARIABLES = [
    // --- COMPOSITOR / CEDENTE / AUTORIZANTE ---
    {
        category: 'Compositor',
        tag: '{{cedente_nome}}',
        label: 'Nome Completo do Compositor',
        description: 'Nome civil completo cadastrado pelo compositor/cedente',
        example: 'João Carlos de Oliveira'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_artistico}}',
        label: 'Nome Artístico do Compositor',
        description: 'Pseudônimo ou nome artístico utilizado profissionalmente',
        example: 'Joãozinho do Forró'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_cpf}}',
        label: 'CPF do Compositor',
        description: 'Cadastro de Pessoa Física do compositor formatado',
        example: '123.456.789-00'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_rg}}',
        label: 'RG do Compositor',
        description: 'Número do documento de identidade do compositor',
        example: '12.345.678-9'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_org_expeditor}}',
        label: 'Órgão Expedidor do RG',
        description: 'Órgão e estado emissor do documento',
        example: 'SSP/BA'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_data_nascimento}}',
        label: 'Data de Nascimento',
        description: 'Data de nascimento do compositor formatada DD/MM/AAAA',
        example: '15/04/1988'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_nacionalidade}}',
        label: 'Nacionalidade do Compositor',
        description: 'Nacionalidade declarada no cadastro',
        example: 'Brasileira'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_endereco}}',
        label: 'Endereço Completo do Compositor',
        description: 'Logradouro, número, complemento, bairro e cidade/UF',
        example: 'Rua das Flores, 123 - Centro - Salvador/BA'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_cep}}',
        label: 'CEP do Compositor',
        description: 'Código de Endereçamento Postal formatado',
        example: '40000-000'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_email}}',
        label: 'E-mail do Compositor',
        description: 'Endereço eletrônico oficial verificado',
        example: 'joao.compositor@exemplo.com.br'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_whatsapp}}',
        label: 'WhatsApp do Compositor',
        description: 'Número do WhatsApp cadastrado',
        example: '(71) 98888-7777'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_telefone}}',
        label: 'Telefone do Compositor',
        description: 'Telefone de contato do compositor',
        example: '(71) 3222-1111'
    },
    {
        category: 'Compositor',
        tag: '{{cedente_redes_sociais}}',
        label: 'Redes Sociais / Instagram',
        description: 'Perfil de rede social ou @ do Instagram',
        example: '@joao_compositor'
    },

    // --- EDITORA / PLATAFORMA ---
    {
        category: 'Editora',
        tag: '{{razao_social_editora}}',
        label: 'Razão Social da Editora',
        description: 'Razão social oficial da sua editora musical',
        example: 'Top Music Editora Musical Ltda'
    },
    {
        category: 'Editora',
        tag: '{{nome_fantasia_editora}}',
        label: 'Nome Fantasia da Editora',
        description: 'Nome fantasia ou marca da editora',
        example: 'Editora Top Hitmaker'
    },
    {
        category: 'Editora',
        tag: '{{cnpj_editora}}',
        label: 'CNPJ da Editora',
        description: 'Número do Cadastro Nacional da Pessoa Jurídica da Editora',
        example: '52.279.912/0001-50'
    },
    {
        category: 'Editora',
        tag: '{{endereco_editora}}',
        label: 'Endereço da Editora',
        description: 'Endereço completo da sede da editora',
        example: 'Av. Tancredo Neves, 1200 - Salvador/BA'
    },
    {
        category: 'Editora',
        tag: '{{email_editora}}',
        label: 'E-mail Oficial da Editora',
        description: 'E-mail para comunicações e notificações contratuais',
        example: 'contato@editoratop.com.br'
    },
    {
        category: 'Editora',
        tag: '{{telefone_editora}}',
        label: 'Telefone da Editora',
        description: 'Telefone de contato da editora',
        example: '(71) 3000-0000'
    },

    // --- ARTISTA / RESPONSÁVEL ---
    {
        category: 'Artista',
        tag: '{{artista_nome}}',
        label: 'Nome do Artista / Intérprete',
        description: 'Nome completo da banda ou cantor que está licenciando a obra',
        example: 'Marcos Vinicius & Banda'
    },
    {
        category: 'Artista',
        tag: '{{artista_artistico}}',
        label: 'Nome Artístico do Intérprete',
        description: 'Nome artístico do cantor/intérprete',
        example: 'Marcos Vinicius'
    },
    {
        category: 'Artista',
        tag: '{{artista_cpf}}',
        label: 'CPF/CNPJ do Artista',
        description: 'Documento fiscal do artista ou escritório artístico',
        example: '987.654.321-99'
    },
    {
        category: 'Artista',
        tag: '{{artista_endereco}}',
        label: 'Endereço do Artista',
        description: 'Endereço do artista ou produtora responsável',
        example: 'Av. Atlântica, 450 - Rio de Janeiro/RJ'
    },
    {
        category: 'Artista',
        tag: '{{responsavel_nome}}',
        label: 'Nome do Responsável Legal',
        description: 'Nome do representante legal em caso de menor ou produtor',
        example: 'Marcos Vinicius'
    },
    {
        category: 'Artista',
        tag: '{{responsavel_cpf}}',
        label: 'Documento do Responsável',
        description: 'CPF ou CNPJ do representante legal',
        example: '987.654.321-99'
    },
    {
        category: 'Artista',
        tag: '{{responsavel_email}}',
        label: 'E-mail do Responsável',
        description: 'E-mail do responsável legal do licenciamento',
        example: 'marcos@banda.com'
    },

    // --- OBRA MUSICAL & FONOGRAMA ---
    {
        category: 'Obra',
        tag: '{{obra_titulo}}',
        label: 'Título da Obra Musical',
        description: 'Nome registrado da composição musical',
        example: 'Coração Cigano (Letra e Melodia)'
    },
    {
        category: 'Obra',
        tag: '{{obra_tipo_liberacao}}',
        label: 'Tipo de Liberação / Cessão',
        description: 'Modalidade de liberação (Exclusiva, Não-Exclusiva, etc.)',
        example: 'Exclusiva Comercial'
    },
    {
        category: 'Obra',
        tag: '{{obra_percentual}}',
        label: 'Percentual da Obra',
        description: 'Percentual titularizado ou cedido da composição',
        example: '100%'
    },
    {
        category: 'Obra',
        tag: '{{obra_compositores_lista}}',
        label: 'Lista de Compositores e Coautores',
        description: 'Relação com todos os autores e respectivos percentuais',
        example: 'João Carlos (50%), Roberto Lima (50%)'
    },
    {
        category: 'Obra',
        tag: '{{obra_formato_disponibilidade}}',
        label: 'Formato de Disponibilidade',
        description: 'Formato do arquivo disponibilizado (Áudio Guia, Acapella, etc.)',
        example: 'Digital / Streaming / Shows'
    },
    {
        category: 'Obra',
        tag: '{{obra_periodo_gravacao}}',
        label: 'Prazo para Gravação e Lançamento',
        description: 'Prazo concedido para o artista gravar e lançar a obra',
        example: '12 meses a contar da assinatura'
    },
    {
        category: 'Obra',
        tag: '{{obra_vigencia}}',
        label: 'Prazo de Vigência Contratual',
        description: 'Tempo total de vigência da cessão ou editoração',
        example: '5 (cinco) anos'
    },
    {
        category: 'Obra',
        tag: '{{obra_letra}}',
        label: 'Letra Integral da Obra',
        description: 'Texto completo com a letra da música formatada em linhas',
        example: 'Coração cigano que bate sem parar...'
    },

    // --- DATAS, LOCAL & CONTROLE ---
    {
        category: 'Datas',
        tag: '{{data_contrato}}',
        label: 'Data de Emissão do Contrato',
        description: 'Data no formato DD/MM/AAAA',
        example: '30/10/2026'
    },
    {
        category: 'Datas',
        tag: '{{cidade_data_extenso}}',
        label: 'Cidade e Data por Extenso',
        description: 'Linha com cidade e data por extenso',
        example: 'Salvador/BA, 30 de outubro de 2026'
    },
    {
        category: 'Datas',
        tag: '{{codigo_licenca}}',
        label: 'Código Único da Licença',
        description: 'Identificador alfanumérico da licença gerada',
        example: 'LIC-2026-X89J2'
    },
    {
        category: 'Datas',
        tag: '{{identificador_operacao}}',
        label: 'Identificador da Operação',
        description: 'Código de controle da transação jurídica',
        example: 'OP-EDITORA-8829'
    },
    {
        category: 'Datas',
        tag: '{{versao_contratual}}',
        label: 'Versão do Contrato',
        description: 'Número da versão (ex: 1.0, 2.0)',
        example: '1.0'
    },

    // --- ASSINATURA & SISTEMA ---
    {
        category: 'Assinatura',
        tag: '{{assinatura_editora}}',
        label: 'Bloco de Assinatura da Editora',
        description: 'Bloco oficial de assinatura eletrônica com Razão Social e CNPJ da Editora (infraestrutura Compositor.Top)',
        example: '[Bloco Gráfico de Assinatura Eletrônica da Editora]'
    },
    {
        category: 'Assinatura',
        tag: '{{assinatura_plataforma}}',
        label: 'Bloco de Assinatura (Alias Legado)',
        description: 'Exibe a assinatura da Editora com infraestrutura da Plataforma Compositor.Top',
        example: '[Bloco Gráfico de Assinatura da Editora]'
    },
    {
        category: 'Assinatura',
        tag: '{{protocolo}}',
        label: 'Protocolo de Assinatura',
        description: 'Código único de protocolo com timestamp',
        example: '#AUT-2026-004512'
    },
    {
        category: 'Assinatura',
        tag: '{{hash_assinatura}}',
        label: 'Hash Criptográfico (SHA-256)',
        description: 'Hash SHA-256 de autenticidade jurídica',
        example: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    },
    {
        category: 'Assinatura',
        tag: '{{data_assinatura_formatada}}',
        label: 'Data e Hora da Assinatura',
        description: 'Carimbo de data/hora oficial no fuso horário de Brasília',
        example: '30/10/2026 14:35:10 (UTC-3)'
    },
    {
        category: 'Assinatura',
        tag: '{{ip_address}}',
        label: 'Endereço IP da Assinatura',
        description: 'IP registrado no momento do aceite digital',
        example: '189.120.45.12'
    },
    {
        category: 'Assinatura',
        tag: '{{quebra_pagina}}',
        label: 'Quebra de Página no PDF',
        description: 'Insere uma nova página no documento impresso/PDF',
        example: '<pagebreak />'
    },

    // --- CONDICIONAIS LÓGICAS ---
    {
        category: 'Condicionais',
        tag: '[[if is_instrumental]] Obra Instrumental [[else]] Com Letra [[endif]]',
        label: 'Condicional: Obra Instrumental',
        description: 'Exibe determinado trecho caso a música seja apenas instrumental',
        example: '[[if is_instrumental]] ... [[endif]]'
    },
    {
        category: 'Condicionais',
        tag: '[[if tem_onus]] Cláusula de Ônus Financeiro [[endif]]',
        label: 'Condicional: Existência de Ônus',
        description: 'Exibe conteúdo se houver taxa de liberação acordada',
        example: '[[if tem_onus]] ... [[endif]]'
    },
    {
        category: 'Condicionais',
        tag: '[[if is_liberacao_simples]] Liberação Simples [[endif]]',
        label: 'Condicional: Liberação Simples',
        description: 'Exibe conteúdo se o tipo for liberação simples',
        example: '[[if is_liberacao_simples]] ... [[endif]]'
    }
];

export const CATEGORIES = [
    { id: 'all', label: 'Todas as Variáveis' },
    { id: 'Compositor', label: 'Compositor' },
    { id: 'Editora', label: 'Editora' },
    { id: 'Obra', label: 'Obra Musical' },
    { id: 'Artista', label: 'Artista' },
    { id: 'Datas', label: 'Datas & Local' },
    { id: 'Assinatura', label: 'Assinatura & PDF' },
    { id: 'Condicionais', label: 'Condicionais (Lógica)' },
];

const ContractVariablesPanel = ({ onInsertTag }) => {
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [copiedTag, setCopiedTag] = useState(null);
    const [isExpanded, setIsExpanded] = useState(true);
    const [viewMode, setViewMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('contract_variables_view_mode') || 'grid';
        }
        return 'grid';
    });

    const handleViewModeChange = (mode) => {
        setViewMode(mode);
        if (typeof window !== 'undefined') {
            localStorage.setItem('contract_variables_view_mode', mode);
        }
    };

    const getCategoryBadgeClass = (category) => {
        switch (category) {
            case 'Compositor':
                return 'bg-blue-50 text-blue-700 border-blue-200/60';
            case 'Editora':
                return 'bg-purple-50 text-purple-700 border-purple-200/60';
            case 'Obra':
                return 'bg-amber-50 text-amber-700 border-amber-200/60';
            case 'Artista':
                return 'bg-rose-50 text-rose-700 border-rose-200/60';
            case 'Datas':
                return 'bg-emerald-50 text-emerald-700 border-emerald-200/60';
            case 'Assinatura':
                return 'bg-sky-50 text-sky-700 border-sky-200/60';
            case 'Condicionais':
                return 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/60';
            default:
                return 'bg-slate-100 text-slate-600 border-slate-200/60';
        }
    };

    const filteredVariables = useMemo(() => {
        return CONTRACT_VARIABLES.filter(v => {
            const matchesCat = selectedCategory === 'all' || v.category === selectedCategory;
            const matchesSearch = !search || 
                v.tag.toLowerCase().includes(search.toLowerCase()) ||
                v.label.toLowerCase().includes(search.toLowerCase()) ||
                v.description.toLowerCase().includes(search.toLowerCase());
            return matchesCat && matchesSearch;
        });
    }, [search, selectedCategory]);

    const copyToClipboard = async (text) => {
        let successful = false;

        // 1. Tentar API nativa moderna (disponível em HTTPS/localhost)
        if (typeof window !== 'undefined' && navigator?.clipboard && typeof navigator.clipboard.writeText === 'function') {
            try {
                await navigator.clipboard.writeText(text);
                successful = true;
            } catch (err) {
                console.warn('API navigator.clipboard falhou, usando fallback:', err);
            }
        }

        // 2. Fallback universal via textarea + document.execCommand('copy') (funciona em HTTP e qualquer navegador)
        if (!successful && typeof document !== 'undefined') {
            try {
                const textarea = document.createElement('textarea');
                textarea.value = text;
                textarea.style.position = 'fixed';
                textarea.style.left = '-9999px';
                textarea.style.top = '-9999px';
                textarea.style.opacity = '0';
                textarea.setAttribute('readonly', '');
                document.body.appendChild(textarea);
                textarea.focus();
                textarea.select();
                textarea.setSelectionRange(0, 99999);
                successful = document.execCommand('copy');
                document.body.removeChild(textarea);
            } catch (fallbackErr) {
                console.error('Fallback execCommand falhou:', fallbackErr);
            }
        }

        return successful;
    };

    const handleCopy = async (tag) => {
        await copyToClipboard(tag);
        setCopiedTag(tag);
        setTimeout(() => setCopiedTag(prev => prev === tag ? null : prev), 2200);

        Swal.fire({
            icon: 'success',
            title: 'Tag copiada!',
            html: `<span class="font-mono font-bold text-indigo-700">${tag}</span> copiada para a área de transferência.`,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true
        });
    };

    const handleInsert = (tag) => {
        if (onInsertTag) {
            onInsertTag(tag);
            Swal.fire({
                icon: 'success',
                title: 'Inserido no editor!',
                text: tag,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 1500
            });
        } else {
            handleCopy(tag);
        }
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden mb-8 transition-all">
            {/* Header com Toggle */}
            <div 
                onClick={() => setIsExpanded(!isExpanded)}
                className="px-6 py-4 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-purple-50/20 border-b border-slate-200/80 flex items-center justify-between cursor-pointer select-none hover:bg-slate-100/50 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-600/30">
                        <Code className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-800 text-base">Variáveis Dinâmicas do Contrato</h3>
                            <span className="text-xs bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full">
                                {CONTRACT_VARIABLES.length} disponíveis
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Tags substituídas dinamicamente pelos dados reais cadastrados na plataforma.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                        {isExpanded ? 'Recolher painel' : 'Expandir painel'}
                    </span>
                    <button 
                        type="button"
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/60 transition-colors"
                        aria-label="Expandir ou recolher"
                    >
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {isExpanded && (
                <div className="p-6">
                    {/* Filtros e Busca */}
                    <div className="flex flex-col xl:flex-row gap-3 mb-5 items-stretch xl:items-center justify-between">
                        {/* Search Input */}
                        <div className="relative flex-1 min-w-[240px]">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input 
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Buscar variável (ex: nome, cpf, obra, vigência, assinatura)..."
                                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all placeholder:text-slate-400"
                            />
                        </div>

                        {/* Category Pills & View Mode Toggle */}
                        <div className="flex items-center gap-2 justify-between xl:justify-end overflow-x-auto pb-1 xl:pb-0 scrollbar-thin">
                            <div className="flex items-center gap-1.5 shrink-0">
                                {CATEGORIES.map(cat => (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setSelectedCategory(cat.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                                            selectedCategory === cat.id 
                                                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30' 
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800'
                                        }`}
                                    >
                                        {cat.label}
                                    </button>
                                ))}
                            </div>

                            <div className="h-6 w-px bg-slate-200 shrink-0 hidden sm:block"></div>

                            {/* Alternador de Visualização (Grade / Lista) */}
                            <div className="bg-slate-100 p-1 rounded-xl flex items-center border border-slate-200/80 shrink-0 shadow-xs">
                                <button
                                    type="button"
                                    onClick={() => handleViewModeChange('grid')}
                                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        viewMode === 'grid'
                                            ? 'bg-white text-indigo-600 shadow-sm'
                                            : 'text-slate-400 hover:text-slate-700'
                                    }`}
                                    title="Modo Grade"
                                >
                                    <LayoutGrid className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Grade</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleViewModeChange('list')}
                                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                        viewMode === 'list'
                                            ? 'bg-white text-indigo-600 shadow-sm'
                                            : 'text-slate-400 hover:text-slate-700'
                                    }`}
                                    title="Modo Lista"
                                >
                                    <List className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Lista</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Exibição de Variáveis: Vazio / Grade / Lista */}
                    {filteredVariables.length === 0 ? (
                        <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400">
                            <p className="text-sm">Nenhuma variável encontrada para "{search}".</p>
                        </div>
                    ) : viewMode === 'grid' ? (
                        /* MODO GRADE */
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[440px] overflow-y-auto pr-1">
                            {filteredVariables.map((item, idx) => {
                                const isCopied = copiedTag === item.tag;
                                return (
                                    <div 
                                        key={idx}
                                        className={`p-3 border rounded-xl transition-all duration-200 flex flex-col justify-between group ${
                                            isCopied 
                                                ? 'bg-emerald-50/50 border-emerald-300 ring-2 ring-emerald-200/60 shadow-sm' 
                                                : 'bg-slate-50/70 hover:bg-indigo-50/40 border-slate-200/80 hover:border-indigo-200'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2 mb-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(item.tag)}
                                                    className={`font-mono text-xs font-bold px-2 py-0.5 rounded border transition-all duration-200 flex items-center gap-1 cursor-pointer select-all ${
                                                        isCopied
                                                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 ring-1 ring-emerald-300 scale-105'
                                                            : 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100/80 border-indigo-200/60 active:scale-95'
                                                    }`}
                                                    title="Clique para copiar a tag"
                                                >
                                                    {isCopied && <Check className="w-3 h-3 text-emerald-600 animate-in zoom-in-75 duration-150" />}
                                                    <span>{item.tag}</span>
                                                </button>
                                                <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${getCategoryBadgeClass(item.category)}`}>
                                                    {item.category}
                                                </span>
                                            </div>
                                            <h4 className="text-xs font-bold text-slate-800 mb-0.5 line-clamp-1">
                                                {item.label}
                                            </h4>
                                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                                                {item.description}
                                            </p>
                                        </div>

                                        <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between gap-1.5">
                                            <span className="text-[10px] text-slate-400 italic truncate max-w-[120px]">
                                                Ex: {item.example}
                                            </span>

                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => handleCopy(item.tag)}
                                                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all duration-200 flex items-center gap-1.5 cursor-pointer ${
                                                        isCopied
                                                            ? 'bg-emerald-600 text-white font-bold shadow-xs scale-105 ring-2 ring-emerald-300/60'
                                                            : 'text-slate-600 hover:text-indigo-600 hover:bg-white bg-slate-200/60 active:scale-95'
                                                    }`}
                                                    title="Copiar tag para a área de transferência"
                                                >
                                                    {isCopied ? (
                                                        <>
                                                            <Check className="w-3.5 h-3.5 stroke-[2.5] text-white animate-in zoom-in-75 duration-150" />
                                                            <span className="tracking-wide">Copiado!</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="w-3.5 h-3.5" />
                                                            <span>Copiar</span>
                                                        </>
                                                    )}
                                                </button>

                                                {onInsertTag && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleInsert(item.tag)}
                                                        className="px-2 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-md transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                                                        title="Inserir tag na posição atual do cursor no editor"
                                                    >
                                                        <PlusCircle className="w-3 h-3" />
                                                        <span>Inserir</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        /* MODO LISTA */
                        <div className="border border-slate-200/80 rounded-xl overflow-hidden bg-white shadow-xs">
                            <div className="max-h-[440px] overflow-y-auto overflow-x-auto scrollbar-thin">
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-slate-50/95 backdrop-blur-xs text-[11px] font-bold text-slate-500 uppercase tracking-wider sticky top-0 z-10 border-b border-slate-200">
                                        <tr>
                                            <th className="py-2.5 px-4">Tag / Variável</th>
                                            <th className="py-2.5 px-3">Categoria</th>
                                            <th className="py-2.5 px-3">Identificação / Finalidade</th>
                                            <th className="py-2.5 px-3 hidden lg:table-cell">Exemplo de Saída</th>
                                            <th className="py-2.5 px-4 text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-xs">
                                        {filteredVariables.map((item, idx) => {
                                            const isCopied = copiedTag === item.tag;
                                            return (
                                                <tr 
                                                    key={idx}
                                                    className={`transition-colors duration-150 group ${
                                                        isCopied 
                                                            ? 'bg-emerald-50/70' 
                                                            : 'hover:bg-indigo-50/30 even:bg-slate-50/40'
                                                    }`}
                                                >
                                                    <td className="py-2.5 px-4 whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopy(item.tag)}
                                                            className={`font-mono text-xs font-bold px-2.5 py-1 rounded-md border transition-all duration-150 inline-flex items-center gap-1.5 cursor-pointer ${
                                                                isCopied
                                                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300 ring-1 ring-emerald-300'
                                                                    : 'text-indigo-700 bg-indigo-50/90 hover:bg-indigo-100 border-indigo-200/80 active:scale-95'
                                                            }`}
                                                            title="Clique para copiar a tag"
                                                        >
                                                            {isCopied && <Check className="w-3 h-3 text-emerald-600 animate-in zoom-in-75 duration-150" />}
                                                            <span>{item.tag}</span>
                                                        </button>
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md border ${getCategoryBadgeClass(item.category)}`}>
                                                            {item.category}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-3 min-w-[220px]">
                                                        <div className="font-bold text-slate-800 leading-snug">
                                                            {item.label}
                                                        </div>
                                                        <div className="text-[11px] text-slate-500 leading-tight mt-0.5 line-clamp-1">
                                                            {item.description}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 hidden lg:table-cell text-slate-400 italic text-[11px] max-w-[240px] truncate" title={`Ex: ${item.example}`}>
                                                        Ex: {item.example}
                                                    </td>
                                                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1.5 justify-end">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCopy(item.tag)}
                                                                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all duration-150 flex items-center gap-1 cursor-pointer ${
                                                                    isCopied
                                                                        ? 'bg-emerald-600 text-white font-bold ring-2 ring-emerald-300/60'
                                                                        : 'text-slate-600 hover:text-indigo-600 hover:bg-white bg-slate-100 border border-slate-200/70 active:scale-95'
                                                                }`}
                                                                title="Copiar tag para a área de transferência"
                                                            >
                                                                {isCopied ? (
                                                                    <>
                                                                        <Check className="w-3.5 h-3.5 text-white stroke-[2.5]" />
                                                                        <span>Copiado!</span>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Copy className="w-3.5 h-3.5" />
                                                                        <span>Copiar</span>
                                                                    </>
                                                                )}
                                                            </button>

                                                            {onInsertTag && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleInsert(item.tag)}
                                                                    className="px-2.5 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-md transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                                                                    title="Inserir tag na posição atual do cursor no editor"
                                                                >
                                                                    <PlusCircle className="w-3 h-3" />
                                                                    <span>Inserir</span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ContractVariablesPanel;

/**
 * Parser Inteligente de Dados - compositor.top
 * Analisa texto livre e identifica automaticamente tipos de informação
 */

class ParserDadosInteligente {
    constructor() {
        this.tiposLogradouro = [
            'rua', 'avenida', 'av', 'travessa', 'trav', 'alameda', 'al', 'praça', 'pç', 
            'largo', 'rodovia', 'estrada', 'via', 'viela', 'beco', 'quadra', 'qd',
            'conjunto', 'conj', 'residencial', 'res', 'vila', 'jardim', 'parque',
            'setor', 'loteamento', 'lot', 'distrito', 'fazenda', 'sítio', 'chácara'
        ];
        
        this.prefixosArtisticos = [
            'dj', 'mc', 'dr', 'dra', 'prof', 'professor', 'professora',
            'cantor', 'cantora', 'rapper', 'funkeiro', 'funkeira'
        ];
        
        this.orgaosExpedidores = [
            'ssp', 'pc', 'detran', 'iirgd', 'cgpi', 'dgpc', 'sesp', 'sejusp',
            'sds', 'sjs', 'sesds', 'pc', 'pm', 'cbm', 'eb', 'mar', 'aer'
        ];
        
        this.estadosBrasil = [
            'ac', 'al', 'ap', 'am', 'ba', 'ce', 'df', 'es', 'go', 'ma',
            'mt', 'ms', 'mg', 'pa', 'pb', 'pr', 'pe', 'pi', 'rj', 'rn',
            'rs', 'ro', 'rr', 'sc', 'sp', 'se', 'to'
        ];

        // Conectores para nomes próprios
        this.conectoresNomes = [
            'e', 'de', 'da', 'do', 'das', 'dos', 'del', 'della', 'di', 'du',
            'van', 'von', 'la', 'le', 'el', 'al', 'ibn', 'bin', 'ben'
        ];

        // Nacionalidades mais comuns
        this.nacionalidades = [
            'brasileiro', 'brasileira', 'argentino', 'argentina', 'americano', 'americana',
            'português', 'portuguesa', 'espanhol', 'espanhola', 'italiano', 'italiana',
            'francês', 'francesa', 'alemão', 'alemã', 'inglês', 'inglesa', 'japonês', 'japonesa',
            'chinês', 'chinesa', 'coreano', 'coreana', 'mexicano', 'mexicana', 'chileno', 'chilena',
            'uruguaio', 'uruguaia', 'paraguaio', 'paraguaia', 'boliviano', 'boliviana',
            'peruano', 'peruana', 'colombiano', 'colombiana', 'venezuelano', 'venezuelana',
            'equatoriano', 'equatoriana', 'canadense', 'russo', 'russa', 'ucraniano', 'ucraniana',
            'polonês', 'polonesa', 'holandês', 'holandesa', 'belga', 'suíço', 'suíça',
            'austríaco', 'austríaca', 'húngaro', 'húngara', 'tcheco', 'tcheca', 'grego', 'grega',
            'turco', 'turca', 'sírio', 'síria', 'libanês', 'libanesa', 'israelense', 'iraniano', 'iraniana',
            'iraquiano', 'iraquiana', 'saudita', 'egípcio', 'egípcia', 'marroquino', 'marroquina',
            'sul-africano', 'sul-africana', 'nigeriano', 'nigeriana', 'queniano', 'queniana',
            'angolano', 'angolana', 'moçambicano', 'moçambicana', 'cabo-verdiano', 'cabo-verdiana',
            'indiano', 'indiana', 'paquistanês', 'paquistanesa', 'tailandês', 'tailandesa',
            'vietnamita', 'filipinos', 'filipina', 'malaio', 'malaia', 'indonésio', 'indonésia',
            'australiano', 'australiana', 'neozelandês', 'neozelandesa'
        ];

        // Cidades brasileiras - carregadas dinamicamente
        this.cidadesBrasil = this.carregarCidadesBrasil();

        // Mapeamento de rótulos em português para campos
        this.rotulosCampos = {
            // Nome e identificação
            'nome': 'nome_completo',
            'nome completo': 'nome_completo',
            'nome artístico': 'nome_artistico',
            'nome artistico': 'nome_artistico',
            'pseudônimo': 'nome_artistico',
            'pseudonimo': 'nome_artistico',
            'apelido': 'nome_artistico',
            
            // Documentos
            'cpf': 'cpf',
            'rg': 'rg',
            'rg nº': 'rg',
            'rg n°': 'rg',
            'rg numero': 'rg',
            'org. exp': 'org_expeditor',
            'org exp': 'org_expeditor',
            'orgão expedidor': 'org_expeditor',
            'orgao expedidor': 'org_expeditor',
            
            // Dados pessoais
            'nacionalidade': 'nacionalidade',
            'nascimento': 'data_nascimento',
            'data de nascimento': 'data_nascimento',
            'data nascimento': 'data_nascimento',
            'nasc': 'data_nascimento',
            
            // Contato
            'email': 'email',
            'e-mail': 'email',
            'telefone': 'telefone',
            'celular': 'telefone',
            'whatsapp': 'whatsapp',
            
            // Endereço
            'endereço': 'logradouro',
            'endereco': 'logradouro',
            'logradouro': 'logradouro',
            'rua': 'logradouro',
            'avenida': 'logradouro',
            'nº': 'numero',
            'n°': 'numero',
            'numero': 'numero',
            'número': 'numero',
            'bairro': 'bairro',
            'cidade': 'cidade',
            'uf': 'estado',
            'estado': 'estado',
            'cep': 'cep',
            
            // Redes sociais
            'instagram': 'redes_sociais',
            'facebook': 'redes_sociais',
            'twitter': 'redes_sociais',
            'redes sociais': 'redes_sociais'
        };
        
        this.resultados = {
            nome_completo: null,
            nome_artistico: null,
            cpf: null,
            rg: null,
            org_expeditor: null,
            email: null,
            telefone: null,
            whatsapp: null,
            data_nascimento: null,
            cep: null,
            logradouro: null,
            numero: null,
            bairro: null,
            cidade: null,
            estado: null,
            complemento: null,
            redes_sociais: null,
            nacionalidade: 'brasileiro',
            nao_identificados: []
        };
    }

    /**
     * FASE 1: Pré-processamento do texto
     * Identifica campos misturados e os separa em linhas individuais
     */
    preProcessarTexto(texto) {
        debug.log('🔧 [PARSER] Iniciando pré-processamento...');
        let textoProcessado = texto;

        // ✅ NOVO: Correção automática de emails incompletos
        textoProcessado = textoProcessado.replace(
            /mail:\s*([^@\s]+@)(?!\w)/gi, 
            (match, emailParte) => {
                debug.log('📧 [PRÉ-PROCESSO] Completando email incompleto:', emailParte);
                return `E-mail: ${emailParte}hotmail.com`;
            }
        );

        // ✅ NOVO: Correção de telefones sem formatação
        textoProcessado = textoProcessado.replace(
            /Telefone:\s*\((\d{2})\)(\d{8,9})/gi,
            (match, ddd, numero) => {
                debug.log('📞 [PRÉ-PROCESSO] Formatando telefone:', match);
                const formatado = numero.length === 9 
                    ? `(${ddd}) ${numero.substring(0,5)}-${numero.substring(5)}`
                    : `(${ddd}) ${numero.substring(0,4)}-${numero.substring(4)}`;
                return `Telefone: ${formatado}`;
            }
        );

        // Padrões para identificar campos misturados que precisam ser separados
        const padroesCampos = [
            // ✅ MELHORADO: RG + Órgão Expeditor + outros campos misturados
            {
                regex: /RG\s*n[ºº°]?\s*:?\s*(\d{7,10})\s+Org\.\s*Exp\s*:?\s*([A-Z]+(?:\/[A-Z]{2})?)\s*(.*)$/gmi,
                replacer: (match, rg, orgao, resto) => {
                    debug.log('🔧 Separando RG + Órgão + resto:', { rg, orgao, resto });
                    let resultado = `RG nº: ${rg}\nOrg. Exp: ${orgao}`;
                    if (resto.trim()) resultado += `\n${resto.trim()}`;
                    return resultado;
                }
            },
            
            // ✅ NOVO: CPF + resto em uma linha
            {
                regex: /CPF:\s*(\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2})\s+(.+)/gi,
                replacer: (match, cpf, resto) => {
                    debug.log('🔧 Separando CPF + resto:', { cpf, resto });
                    return `CPF: ${cpf}\n${resto}`;
                }
            },
            
            // ✅ MELHORADO: Nome + Pseudônimo misturados
            {
                regex: /(Names?|Nomes?)\s*Completo?:\s*([^,]+),?\s*(?:Pseudônimo|Nome Artístico):\s*(.+)/gi,
                replacer: (match, rotuloNome, nome, pseudonimo) => {
                    debug.log('🔧 Separando Nome + Pseudônimo:', { nome, pseudonimo });
                    return `Nome Completo: ${nome.trim()}\nPseudônimo: ${pseudonimo.trim()}`;
                }
            },
            
            // Caso simples Nome: ... Pseudônimo: ...
            {
                regex: /(Names?|Nomes?):\s*([^,]+),?\s*(?:Pseudônimo|Nome Artístico):\s*(.+)/gi,
                replacer: (match, rotuloNome, nome, pseudonimo) => {
                    debug.log('🔧 Separando Nome (simples) + Pseudônimo:', { nome, pseudonimo });
                    return `Nome: ${nome.trim()}\nPseudônimo: ${pseudonimo.trim()}`;
                }
            },
            
            // ✅ NOVO: Data de nascimento misturada
            {
                regex: /Data\s+Nascimento:\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*(.+)/gi,
                replacer: (match, data, resto) => {
                    debug.log('🔧 Separando Data Nascimento + resto:', { data, resto });
                    return `Data Nascimento: ${data}\n${resto}`;
                }
            },
            
            // Bairro + Cidade + UF + CEP misturados
            {
                regex: /Bairro\s*:?\s*([^:]*?)\s*Cidade\s*:?\s*([^:]*?)\s*UF\s*:?\s*([A-Z]{2})?\s*CEP\s*:?\s*(\d{5}-?\d{3})?/gi,
                replacer: (match, bairro, cidade, uf, cep) => {
                    debug.log('🔧 Separando Bairro + Cidade + UF + CEP:', { bairro, cidade, uf, cep });
                    let resultado = '';
                    if (bairro && bairro.trim()) resultado += `Bairro: ${bairro.trim()}\n`;
                    if (cidade && cidade.trim()) resultado += `Cidade: ${cidade.trim()}\n`;
                    if (uf && uf.trim()) resultado += `UF: ${uf.trim()}\n`;
                    if (cep && cep.trim()) resultado += `CEP: ${cep.trim()}\n`;
                    return resultado;
                }
            },
            
            // ✅ NOVO: Complemento + resto misturados
            {
                regex: /Complemento\s*:\s*([^:]*?)\s+(Logradouro|Instagram|CEP|Bairro)\s*:\s*(.+)/gi,
                replacer: (match, complemento, proximoCampo, resto) => {
                    debug.log('🔧 Separando Complemento + outros:', { complemento, proximoCampo, resto });
                    return `Complemento: ${complemento.trim()}\n${proximoCampo}: ${resto.trim()}`;
                }
            },
            
            // Telefone misturado com outros campos
            {
                regex: /Telefone\s*:?\s*(\(?\d{2}\)?\s?\d{4,5}[-.]?\d{4})\s+(.+)/gi,
                replacer: (match, telefone, resto) => {
                    debug.log('🔧 Separando Telefone + resto:', { telefone, resto });
                    return `Telefone: ${telefone}\n${resto}`;
                }
            },
            
            // Email misturado com outros campos
            {
                regex: /E-?mail\s*:?\s*([^\s@]+@[^\s@]*\.[^\s@]*|[^\s@]+@)\s+(.+)/gi,
                replacer: (match, email, resto) => {
                    debug.log('🔧 Separando Email + resto:', { email, resto });
                    return `E-mail: ${email}\n${resto}`;
                }
            },
            
            // Múltiplos campos vazios concatenados
            {
                regex: /Nacionalidade\s*:?\s*Estado\s+Civil\s*:?\s*Profiss[ãa]o\s*:?\s*/gi,
                replacer: () => {
                    debug.log('🔧 Removendo campos vazios concatenados');
                    return 'Nacionalidade: \nEstado Civil: \nProfissão: \n';
                }
            }
        ];

        // Aplicar cada padrão sequencialmente
        padroesCampos.forEach((padrao, index) => {
            const textoAnterior = textoProcessado;
            textoProcessado = textoProcessado.replace(padrao.regex, padrao.replacer);
            
            if (textoAnterior !== textoProcessado) {
                debug.log(`✅ Padrão ${index + 1} aplicado com sucesso`);
            }
        });

        // Limpeza final: remover linhas vazias ou só com rótulos
        const linhasLimpas = textoProcessado
            .split('\n')
            .map(linha => linha.trim())
            .filter(linha => {
                // Manter linha se não estiver vazia e não for só rótulo
                if (!linha) return false;
                
                // Remover linhas que são apenas rótulos sem valor
                if (linha.match(/^[a-zA-ZÀ-ÿ\s\.°º]+:\s*$/)) {
                    debug.log('🗑️ Removendo linha vazia:', linha);
                    return false;
                }
                
                return true;
            });

        const textoFinal = linhasLimpas.join('\n');
        
        debug.log('✅ [PARSER] Pré-processamento concluído');
        debug.log('📝 Texto original:', texto.replace(/\n/g, ' | '));
        debug.log('🧹 Texto processado:', textoFinal.replace(/\n/g, ' | '));
        
        return textoFinal;
    }

    /**
     * Carrega a base de cidades brasileiras
     */
    carregarCidadesBrasil() {
        // Tentar usar a base do SESAB se disponível
        if (window.todasCidadesBrasil) {
            debug.log('🌍 [PARSER] Usando base de cidades SESAB:', window.todasCidadesBrasil.length, 'cidades');
            return window.todasCidadesBrasil;
        }

        // Fallback para lista básica
        debug.log('⚠️ [PARSER] Base SESAB não disponível, usando lista básica');
        return [
            'são paulo', 'rio de janeiro', 'brasília', 'salvador', 'fortaleza', 'belo horizonte',
            'manaus', 'curitiba', 'recife', 'goiânia', 'belém', 'porto alegre', 'guarulhos',
            'campinas', 'nova iguaçu', 'maceió', 'duque de caxias', 'natal', 'teresina',
            'são bernardo do campo', 'campo grande', 'osasco', 'santo andré', 'joão pessoa',
            'feira de santana', 'cuiabá', 'joinville', 'juiz de fora', 'londrina', 'aracaju',
            'vitória', 'vitória da conquista', 'camaçari', 'ilhéus', 'itabuna', 'paulo afonso',
            'jequié', 'lauro de freitas', 'simões filho', 'teixeira de freitas', 'santo antônio de jesus',
            'eunápolis', 'valença', 'candeias', 'guanambi', 'jacobina', 'porto seguro',
            'senhor do bonfim', 'dias d\'ávila', 'conceição do coité', 'santo amaro'
        ];
    }

    /**
     * Análise principal do texto
     * ✅ NOVA VERSÃO: Assíncrona com consulta ao backend
     */
    async analisar(texto) {
        debug.log('🔍 [PARSER] Iniciando análise do texto:', texto);
        
        // Validar entrada
        if (!texto || typeof texto !== 'string') {
            debug.error('❌ [PARSER] Texto inválido:', texto);
            return this.resultados;
        }
        
        // Resetar resultados
        this.resultados = {
            nome_completo: null,
            nome_artistico: null,
            cpf: null,
            rg: null,
            org_expeditor: null,
            email: null,
            telefone: null,
            whatsapp: null,
            data_nascimento: null,
            cep: null,
            logradouro: null,
            numero: null,
            bairro: null,
            cidade: null,
            estado: null,
            complemento: null,
            redes_sociais: null,
            nacionalidade: null,
            nao_identificados: []
        };

        // ===== FASE 1: PRÉ-PROCESSAMENTO - Identificar e separar campos =====
        const textoLimpo = this.preProcessarTexto(texto);
        debug.log('🧹 [PARSER] Texto após pré-processamento:', textoLimpo);

        // ===== FASE 2: ANÁLISE COM RÓTULOS =====
        this.analisarComRotulos(textoLimpo);

        // ===== FASE 3: ANÁLISE DE ELEMENTOS LIVRES =====
        const elementos = this.dividirTexto(textoLimpo);
        debug.log('📋 [PARSER] Elementos encontrados:', elementos);

        elementos.forEach((elemento, index) => {
            this.analisarElemento(elemento.trim(), index);
        });

        // ===== FASE 4: CONSULTA AO BACKEND PARA CIDADES E ESTADOS =====
        debug.log('🌐 [PARSER] Consultando backend para cidades e estados...');
        await this.consultarCidadesEstadosBackend(texto);

        // ===== FASE 5: PÓS-PROCESSAMENTO =====
        this.posProcessamento();

        // Garantir nacionalidade padrão se não identificada
        if (!this.resultados.nacionalidade) {
            this.resultados.nacionalidade = 'brasileiro';
        }

        debug.log('✅ [PARSER] Análise concluída:', this.resultados);
        return this.resultados;
    }

    /**
     * ✅ NOVO: Consulta ao backend para validação de cidades e estados
     */
    async consultarCidadesEstadosBackend(texto) {
        debug.log('🌐 [BACKEND] Iniciando consulta ao backend...');
        
        try {
            const response = await fetch('/api/consultar-cidades-estados', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({ texto: texto })
            });

            debug.log('📥 [BACKEND] Resposta recebida - Status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const resultado = await response.json();
            debug.log('✅ [BACKEND] Resultado:', resultado);
            
            if (resultado.success) {
                // ===== PROCESSAR CIDADES =====
                if (resultado.cidades && resultado.cidades.length > 0) {
                    // 🛡️ PROTEÇÃO: Só preencher se a cidade ainda não foi identificada por rótulos
                    if (!this.resultados.cidade) {
                        if (resultado.cidades.length === 1) {
                            // Cidade única - aplicar automaticamente
                            this.resultados.cidade = resultado.cidades[0].nome;
                            debug.log(`🏙️ [BACKEND] Cidade selecionada automaticamente: ${this.resultados.cidade}`);
                        } else {
                            // Múltiplas cidades - usar a primeira
                            this.resultados.cidade = resultado.cidades[0].nome;
                            debug.log(`🏙️ [BACKEND] Primeira cidade selecionada: ${this.resultados.cidade} (${resultado.cidades.length} encontradas)`);
                        }
                    } else {
                        debug.log(`⏭️ [BACKEND] Ignorando cidade do backend pois já temos: ${this.resultados.cidade}`);
                    }
                }

                // ===== PROCESSAR ESTADOS =====
                if (resultado.estados && resultado.estados.length > 0) {
                    // 🛡️ PROTEÇÃO: Só preencher se o estado ainda não foi identificado por rótulos
                    if (!this.resultados.estado) {
                        if (resultado.estados.length === 1) {
                            // Estado único - aplicar automaticamente
                            this.resultados.estado = resultado.estados[0].sigla;
                            debug.log(`🗺️ [BACKEND] Estado selecionado automaticamente: ${this.resultados.estado}`);
                        } else {
                            // Múltiplos estados - usar o primeiro
                            this.resultados.estado = resultado.estados[0].sigla;
                            debug.log(`🗺️ [BACKEND] Primeiro estado selecionado: ${this.resultados.estado} (${resultado.estados.length} encontrados)`);
                        }
                    } else {
                        debug.log(`⏭️ [BACKEND] Ignorando estado do backend pois já temos: ${this.resultados.estado}`);
                    }
                }

                debug.log(`📊 [BACKEND] Consulta concluída: ${resultado.total_cidades} cidades, ${resultado.total_estados} estados`);
                
            } else {
                debug.warn('⚠️ [BACKEND] Backend não retornou sucesso:', resultado.message || 'Erro desconhecido');
            }
            
        } catch (error) {
            debug.error('❌ [BACKEND] Erro na consulta:', error.message);
            debug.log('🔄 [BACKEND] Continuando sem consulta (fallback local)');
            // Não interromper o processamento - continuar sem a consulta ao backend
        }
    }

    /**
     * ✅ NOVO: Verificar se um valor de rótulo está vazio ou inválido
     */
    isRotuloVazio(valor) {
        if (!valor || valor.trim() === '') {
            return true;
        }
        
        // Verificar se é apenas texto de preenchimento vazio
        const textoLimpo = valor.toLowerCase().trim();
        const valoresVazios = [
            '', ' ', 'vazio', 'n/a', 'na', 'não informado', 'nao informado',
            'sem informação', 'sem informacao', '---', '...',
            'estado civil:', 'profissão:', 'nacionalidade:',
            'natural de:', 'uf:', 'org. exp:', 'cidade:', 'bairro:'
        ];
        
        return valoresVazios.includes(textoLimpo) || 
               textoLimpo.match(/^[:\s\-\.]+$/) ||  // Apenas pontuação
               textoLimpo.length < 2;               // Muito curto
    }

    /**
     * Detecta e extrai dados com rótulos em português
     */
    analisarComRotulos(texto) {
        debug.log('🏷️ [PARSER] Analisando texto com rótulos em português...');
        
        const rotulos = {
            // Dados pessoais
            'nome_completo': ['nome completo:', 'nome civil:', 'nome do cedente:', 'nome do responsável:', 'nome responsável:', 'cedente:', 'nome:', 'nome artista:', 'nome do compositor:', 'compositor:'],
            'nome_artistico': ['pseudônimo:', 'nome artístico:', 'apelido:', 'alcunha:'],
            'cpf': ['cpf:', 'cpf nº:', 'cpf n°:', 'cpf numero:'],
            'rg': ['rg:', 'rg nº:', 'rg n°:', 'rg numero:', 'identidade:'],
            'org_expeditor': ['órgão expedidor:', 'org. exp:', 'órgão exp:', 'expedidor:', 'org expeditor:', 'orgao expedidor:'],
            'data_nascimento': ['data nascimento:', 'data de nascimento:', 'nascimento:', 'data nasc:', 'nasc:'],
            
            // Contato
            'email': ['email:', 'e-mail:', 'mail:', 'correio:'],
            'telefone': ['telefone:', 'fone:', 'tel:', 'celular:'],
            'whatsapp': ['whatsapp:', 'whats:', 'wpp:', 'zap:'],
            'redes_sociais': ['redes sociais:', 'social:', 'instagram:', 'insta:', 'ig:', 'facebook:', 'fb:', 'twitter:'],
            
            // Endereço  
            'cep': ['cep:', 'código postal:'],
            'logradouro': ['logradouro:', 'endereço:', 'rua:', 'avenida:', 'av:', 'travessa:', 'alameda:'],
            'numero': ['número:', 'nº:', 'n°:', 'numero:', 'num:'],
            'complemento': ['complemento:', 'compl:', 'apt:', 'apartamento:', 'casa:', 'bloco:'],
            'bairro': ['bairro:', 'distrito:', 'região:'],
            'cidade': ['cidade:', 'município:', 'munic:'],
            'estado': ['estado:', 'uf:', 'unidade federativa:'],
            
            // Outros
            'nacionalidade': ['nacionalidade:', 'nacion:'],
            'profissao': ['profissão:', 'prof:', 'ocupação:']
        };
        
        Object.entries(rotulos).forEach(([campo, padroes]) => {
            if (this.resultados[campo]) return; // Já preenchido
            
            padroes.forEach(rotulo => {
                if (this.resultados[campo]) return; // Evita que outro padrão sobrescreva a captura boa
                
                // Tratar opcionalidade de espaço antes do ":" para maior flexibilidade
                let rotuloBase = rotulo.replace(/:$/, '');
                // Parar no final da linha ou em vírgulas, ponto-e-vírgula e pipes (caso o texto venha tudo numa linha)
                let regexPattern = rotulo.endsWith(':') ? `${rotuloBase}\\s*:?\\s*([^\\n\\r,;\\|]+)` : `${rotuloBase}\\s*([^\\n\\r,;\\|]+)`;
                
                const regex = new RegExp(regexPattern, 'gi');
                const matches = [...texto.matchAll(regex)];
                
                matches.forEach(match => {
                    if (match[1] && match[1].trim()) {
                        let valor = match[1].trim();
                        
                        // ✅ CORREÇÃO ESPECÍFICA: Logradouro deve incluir número se estiver junto
                        if (campo === 'logradouro') {
                            // Verificar se tem número junto no mesmo campo
                            const comNumero = valor.match(/^(.+?),?\s*(\d+)/);
                            if (comNumero) {
                                this.resultados.logradouro = comNumero[1].trim();
                                if (!this.resultados.numero && comNumero[2]) {
                                    this.resultados.numero = comNumero[2];
                                }
                            } else {
                                this.resultados.logradouro = valor;
                            }
                            debug.log(`✅ ${campo} (rótulo): ${this.resultados.logradouro}`);
                        }
                        // ✅ CORREÇÃO ESPECÍFICA: Redes sociais deve pegar @ corretamente
                        else if (campo === 'redes_sociais') {
                            // Procurar por @ no valor
                            const socialMatch = valor.match(/@[\w\.\-]+/);
                            if (socialMatch) {
                                this.resultados[campo] = socialMatch[0];
                                debug.log(`✅ ${campo} (rótulo): ${this.resultados[campo]}`);
                            } else if (valor.includes('@') && !valor.includes('.com')) {
                                // Se tem @ mas não é email
                                this.resultados[campo] = valor;
                                debug.log(`✅ ${campo} (rótulo): ${this.resultados[campo]}`);
                            }
                        }
                        // Processamento normal para outros campos
                        else {
                            valor = this.processarPorTipo(campo, valor);
                            if (valor) {
                                this.resultados[campo] = valor;
                                debug.log(`✅ ${campo} (rótulo): ${valor}`);
                            }
                        }
                    }
                });
            });
        });
    }

    /**
     * ✅ NOVO: Processar valor por tipo específico
     */
    processarPorTipo(campo, valor) {
        if (!valor || !valor.toString().trim()) return null;
        
        // Aplicar limpeza de caracteres especiais primeiro
        valor = this.limparCaracteresEspeciais(valor.toString().trim());
        
        // Se após limpeza ficou vazio, retornar null
        if (!valor) return null;
        
        switch (campo) {
            case 'nome_completo':
            case 'nome':
                // Nomes devem ter pelo menos 2 palavras
                return valor.split(' ').length >= 2 ? valor : null;
                
            case 'nome_artistico':
                return valor;
                
            case 'cpf':
                // Extrair apenas números e verificar tamanho
                const cpfLimpo = valor.replace(/\D/g, '');
                return cpfLimpo.length === 11 ? this.formatarCPF(cpfLimpo) : null;
                
            case 'rg':
                // RG pode ter vários formatos
                const rgLimpo = valor.replace(/[^\d]/g, '');
                return rgLimpo.length >= 6 ? rgLimpo : null;
                
            case 'org_expeditor':
                // Órgão expeditor deve ter padrão XXX/XX
                return valor.match(/[A-Z]{2,}/i) ? valor.toUpperCase() : null;
                
            case 'email':
                // Validar formato de email
                return valor.match(/\w+@\w+\.\w+/) ? valor.toLowerCase() : null;
                
            case 'telefone':
            case 'whatsapp':
                // Telefone deve ter DDD
                const telLimpo = valor.replace(/\D/g, '');
                return telLimpo.length >= 10 ? this.formatarTelefone(telLimpo) : null;
                
            case 'redes_sociais':
                // Redes sociais devem ter @ ou ser link
                if (valor.includes('@')) {
                    const match = valor.match(/@[\w\.\-]+/);
                    return match ? match[0] : valor;
                }
                return valor.includes('instagram') || valor.includes('facebook') ? valor : null;
                
            case 'data_nascimento':
                // Data deve estar em formato válido
                return this.formatarData(valor);
                
            case 'cep':
                // CEP deve ter 8 dígitos
                const cepLimpo = valor.replace(/\D/g, '');
                return cepLimpo.length === 8 ? this.formatarCEP(cepLimpo) : null;
                
            case 'logradouro':
            case 'bairro':
            case 'cidade':
            case 'complemento':
                // Campos de endereço - apenas limpar caracteres especiais
                return valor.length > 2 ? valor : null;
                
            case 'estado':
                // Estado deve ter 2 caracteres
                return valor.length === 2 ? valor.toUpperCase() : null;
                
            case 'numero':
                // Número pode ter letras (ex: 123A)
                return valor.match(/\d/) ? valor : null;
                
            default:
                return valor;
        }
    }

    /**
     * ✅ NOVO: Formatar telefone automaticamente
     */
    formatarTelefone(telefone) {
        const numeros = telefone.replace(/\D/g, '');
        
        if (numeros.length === 11) {
            // Celular: (XX) 9XXXX-XXXX
            return `(${numeros.substring(0,2)}) ${numeros.substring(2,7)}-${numeros.substring(7)}`;
        } else if (numeros.length === 10) {
            // Fixo: (XX) XXXX-XXXX
            return `(${numeros.substring(0,2)}) ${numeros.substring(2,6)}-${numeros.substring(6)}`;
        }
        
        return telefone; // Retornar original se não conseguir formatar
    }

    /**
     * ✅ NOVO: Converter nome de estado para sigla
     */
    converterEstadoParaSigla(nomeEstado) {
        const estados = {
            'acre': 'AC', 'alagoas': 'AL', 'amapá': 'AP', 'amazonas': 'AM',
            'bahia': 'BA', 'ceará': 'CE', 'distrito federal': 'DF',
            'espírito santo': 'ES', 'goiás': 'GO', 'maranhão': 'MA',
            'mato grosso': 'MT', 'mato grosso do sul': 'MS', 'minas gerais': 'MG',
            'pará': 'PA', 'paraíba': 'PB', 'paraná': 'PR', 'pernambuco': 'PE',
            'piauí': 'PI', 'rio de janeiro': 'RJ', 'rio grande do norte': 'RN',
            'rio grande do sul': 'RS', 'rondônia': 'RO', 'roraima': 'RR',
            'santa catarina': 'SC', 'são paulo': 'SP', 'sao paulo': 'SP',
            'sergipe': 'SE', 'tocantins': 'TO'
        };
        
        return estados[nomeEstado.toLowerCase()];
    }

    /**
     * Divide o texto em elementos individuais
     */
    dividirTexto(texto) {
        // Separadores: vírgula, ponto e vírgula, quebra de linha, pipe
        return texto.split(/[,;\n\|]/)
                  .map(item => item.trim())
                  .filter(item => item.length > 0);
    }

    /**
     * Analisa um elemento individual
     */
    analisarElemento(elemento, index) {
        debug.log(`🔎 [PARSER] Analisando elemento ${index + 1}: "${elemento}"`);

        // 1. CPF (prioridade alta)
        if (!this.resultados.cpf && this.isCPF(elemento)) {
            this.resultados.cpf = elemento;
            debug.log(`✅ CPF identificado: ${elemento}`);
            return;
        }

        // 2. Email (prioridade alta)
        if (!this.resultados.email && this.isEmail(elemento)) {
            this.resultados.email = elemento.toLowerCase();
            debug.log(`✅ Email identificado: ${elemento}`);
            return;
        }

        // 3. CEP (prioridade alta)
        if (!this.resultados.cep && this.isCEP(elemento)) {
            this.resultados.cep = elemento;
            debug.log(`✅ CEP identificado: ${elemento}`);
            return;
        }

        // 4. Telefone (prioridade alta)
        if (this.isTelefone(elemento)) {
            if (!this.resultados.telefone) {
                this.resultados.telefone = elemento;
                debug.log(`✅ Telefone identificado: ${elemento}`);
            } else if (!this.resultados.whatsapp) {
                this.resultados.whatsapp = elemento;
                debug.log(`✅ WhatsApp identificado: ${elemento}`);
            }
            return;
        }

        // 5. Data de nascimento
        if (!this.resultados.data_nascimento && this.isDataNascimento(elemento)) {
            this.resultados.data_nascimento = this.formatarData(elemento);
            debug.log(`✅ Data de nascimento identificada: ${elemento}`);
            return;
        }

        // 6. Rede social (Instagram/Facebook)
        if (!this.resultados.redes_sociais && this.isRedeSocial(elemento)) {
            this.resultados.redes_sociais = elemento;
            debug.log(`✅ Rede social identificada: ${elemento}`);
            return;
        }

        // 7. Órgão expeditor + Estado
        if (!this.resultados.org_expeditor && this.isOrgaoExpeditor(elemento)) {
            this.resultados.org_expeditor = elemento.toUpperCase();
            debug.log(`✅ Órgão expeditor identificado: ${elemento}`);
            return;
        }

        // 8. Estado isolado
        if (!this.resultados.estado && this.isEstado(elemento)) {
            this.resultados.estado = elemento.toUpperCase();
            debug.log(`✅ Estado identificado: ${elemento}`);
            return;
        }

        // 9. RG (apenas números)
        if (!this.resultados.rg && this.isRG(elemento)) {
            this.resultados.rg = elemento;
            debug.log(`✅ RG identificado: ${elemento}`);
            return;
        }

        // 10. Logradouro (contém tipo de logradouro)
        if (!this.resultados.logradouro && this.isLogradouro(elemento)) {
            this.resultados.logradouro = this.formatarLogradouro(elemento);
            debug.log(`✅ Logradouro identificado: ${elemento}`);
            return;
        }

        // 11. Número do endereço (apenas números, geralmente curto)
        if (!this.resultados.numero && this.isNumeroEndereco(elemento)) {
            this.resultados.numero = elemento;
            debug.log(`✅ Número do endereço identificado: ${elemento}`);
            return;
        }

        // 12. Nome artístico (contém prefixos como DJ, MC)
        if (!this.resultados.nome_artistico && this.isNomeArtistico(elemento)) {
            this.resultados.nome_artistico = this.formatarNome(elemento);
            debug.log(`✅ Nome artístico identificado: ${elemento}`);
            return;
        }

        // 13. Nome completo (2-4 palavras, sem números/símbolos)
        if (!this.resultados.nome_completo && this.isNomeCompleto(elemento)) {
            this.resultados.nome_completo = this.formatarNome(elemento);
            debug.log(`✅ Nome completo identificado: ${elemento}`);
            return;
        }

        // 14. Cidade (palavra única ou composta, sem números)
        if (!this.resultados.cidade && this.isCidade(elemento)) {
            this.resultados.cidade = this.formatarNome(elemento);
            debug.log(`✅ Cidade identificada: ${elemento}`);
            return;
        }

        // 15. Bairro (palavra única ou composta, sem números)
        if (!this.resultados.bairro && this.isBairro(elemento)) {
            this.resultados.bairro = this.formatarNome(elemento);
            debug.log(`✅ Bairro identificado: ${elemento}`);
            return;
        }

        // Se chegou até aqui, não foi identificado
        this.resultados.nao_identificados.push(elemento);
        debug.log(`❓ Não identificado: ${elemento}`);
    }

    // ==================== VALIDADORES MELHORADOS ====================

    isCPF(texto) {
        // Formato: 123.456.789-01 ou 12345678901
        const regex = /^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/;
        return regex.test(texto);
    }

    isEmail(texto) {
        // ✅ MELHORADO: Detectar emails incompletos e corrigir
        const textoLimpo = texto.toLowerCase().trim();
        
        // Email completo padrão
        if (textoLimpo.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
            debug.log(`📧 [PARSER] Email completo identificado: ${texto}`);
            return true;
        }
        
        // ✅ NOVO: Email incompleto (ex: "josearaujoandre@" sem domínio)
        if (textoLimpo.match(/^[^\s@]+@$/)) {
            debug.log(`📧 [PARSER] Email incompleto identificado: ${texto} - será completado`);
            return true;
        }
        
        // ✅ NOVO: Email com domínio comum brasileiro incompleto
        if (textoLimpo.match(/^[^\s@]+@(hotmail|gmail|yahoo|outlook|bol|terra|uol|ig)$/)) {
            debug.log(`📧 [PARSER] Email com domínio brasileiro incompleto: ${texto}`);
            return true;
        }
        
        return false;
    }

    isCEP(texto) {
        // Formato: 12345-678 ou 12345678
        const regex = /^\d{5}-?\d{3}$/;
        return regex.test(texto);
    }

    isTelefone(texto) {
        // Remover espaços e caracteres especiais para análise
        const textoLimpo = texto.replace(/[\s\-\.]/g, '');
        
        // ✅ MELHORADO: Múltiplos formatos de telefone brasileiro
        const padroesTelefone = [
            /^\(\d{2}\)\d{8,9}$/,           // (11)987654321 ou (11)12345678
            /^\(\d{2}\)\s?\d{4,5}[-.\s]?\d{4}$/, // (11) 98765-4321
            /^\d{2}\d{8,9}$/,               // 11987654321
            /^\d{2}\s\d{4,5}[-.\s]?\d{4}$/, // 11 98765-4321
            /^0?\d{2}\s?\d{4,5}[-.\s]?\d{4}$/, // Variações com 0
            /^\+55\s?\d{2}\s?\d{8,9}$/      // +55 11 987654321
        ];
        
        const ehTelefone = padroesTelefone.some(padrao => padrao.test(texto.trim()));
        
        if (ehTelefone) {
            debug.log(`📞 [PARSER] Telefone identificado: ${texto}`);
            return true;
        }
        
        // ✅ NOVO: Detectar números que parecem telefone por contexto
        if (textoLimpo.length >= 10 && textoLimpo.length <= 13) {
            // Verificar se começa com códigos de área válidos do Brasil
            const codigoArea = textoLimpo.substring(0, 2);
            const codigosValidos = [
                '11', '12', '13', '14', '15', '16', '17', '18', '19', // SP
                '21', '22', '24', // RJ
                '27', '28', // ES
                '31', '32', '33', '34', '35', '37', '38', // MG
                '41', '42', '43', '44', '45', '46', // PR
                '47', '48', '49', // SC
                '51', '53', '54', '55', // RS
                '61', // DF
                '62', '64', // GO
                '65', '66', // MT
                '67', // MS
                '68', // AC
                '69', // RO
                '71', '73', '74', '75', '77', // BA
                '79', // SE
                '81', '87', // PE
                '82', // AL
                '83', // PB
                '84', // RN
                '85', '88', // CE
                '86', '89', // PI
                '91', '93', '94', // PA
                '92', '97', // AM
                '95', // RR
                '96', // AP
                '98', '99'  // MA
            ];
            
            if (codigosValidos.includes(codigoArea)) {
                debug.log(`📞 [PARSER] Possível telefone por código de área: ${texto} (código: ${codigoArea})`);
                return true;
            }
        }
        
        return false;
    }

    isDataNascimento(texto) {
        // Formatos: 15/03/1985, 15-03-1985, 1985-03-15, 15.03.1985
        const regex = /^(\d{1,2}[\/\.\-]\d{1,2}[\/\.\-]\d{4})|(\d{4}[\/\.\-]\d{1,2}[\/\.\-]\d{1,2})$/;
        
        if (!regex.test(texto)) return false;
        
        // Validar se é uma data válida e pelo menos 3 anos no passado
        const dataAtual = new Date();
        const anoAtual = dataAtual.getFullYear();
        const anoMinimo = anoAtual - 3;
        
        // Extrair ano da data
        let ano;
        if (texto.match(/^\d{4}/)) {
            ano = parseInt(texto.substring(0, 4));
        } else {
            const partes = texto.split(/[\/\.\-]/);
            ano = parseInt(partes[2]);
        }
        
        // Verificar se o ano é válido (entre 1900 e ano mínimo)
        return ano >= 1900 && ano <= anoMinimo;
    }

    isRedeSocial(texto) {
        // Instagram, Facebook: @usuario ou apenas usuario
        return texto.startsWith('@') || 
               (texto.match(/^[a-zA-Z0-9._]+$/) && texto.length >= 3 && texto.length <= 30);
    }

    isOrgaoExpeditor(texto) {
        // Formato: SSP/SP, SSP-SP, SSPSP
        const partes = texto.split(/[\/\-]/);
        if (partes.length === 2) {
            const orgao = partes[0].toLowerCase();
            const estado = partes[1].toLowerCase();
            return this.orgaosExpedidores.includes(orgao) && this.estadosBrasil.includes(estado);
        }
        
        // Verificar se é apenas a sigla do órgão (SSP, DETRAN, etc.)
        const textoLimpo = texto.toLowerCase().trim();
        if (this.orgaosExpedidores.includes(textoLimpo)) {
            debug.log(`📋 [PARSER] Órgão expeditor reconhecido: ${texto}`);
            return true;
        }
        
        return false;
    }

    isEstado(texto) {
        return texto.length === 2 && this.estadosBrasil.includes(texto.toLowerCase());
    }

    isRG(texto) {
        // RG: apenas números, 7-10 dígitos
        const regex = /^\d{7,10}$/;
        return regex.test(texto) && !this.isCEP(texto) && !this.isTelefone(texto);
    }

    isLogradouro(texto) {
        const palavras = texto.toLowerCase().split(' ');
        return this.tiposLogradouro.some(tipo => palavras.includes(tipo));
    }

    isNumeroEndereco(texto) {
        // Número: apenas dígitos, 1-6 caracteres
        const regex = /^\d{1,6}$/;
        return regex.test(texto) && !this.isRG(texto) && !this.isCEP(texto);
    }

    isNomeArtistico(texto) {
        const textoLimpo = texto.toLowerCase().trim();
        const palavras = textoLimpo.split(' ');
        
        // 1. REJEITAR rótulos óbvios de documentos e campos
        const rotulosProibidos = [
            'rg', 'rg nº', 'rg n°', 'rg numero', 'rg número',
            'cpf', 'cpf nº', 'cpf n°', 'cpf numero', 'cpf número',
            'org exp', 'org expeditor', 'orgão expeditor',
            'cidade', 'uf', 'estado', 'cep', 'telefone', 'email', 'e-mail',
            'endereço', 'endereco', 'bairro', 'nacionalidade'
        ];
        
        if (rotulosProibidos.includes(textoLimpo)) {
            debug.log(`❌ [PARSER] Rejeitando "${texto}" como nome artístico (é rótulo)`);
            return false;
        }
        
        // 2. Rejeitar textos que contêm dois pontos (são rótulos)
        if (texto.includes(':')) {
            debug.log(`❌ [PARSER] Rejeitando "${texto}" como nome artístico (contém ':')`);
            return false;
        }
        
        // 3. Rejeitar se contém @ ou é claramente email
        if (texto.includes('@') || this.isEmail(texto)) {
            debug.log(`❌ [PARSER] Rejeitando "${texto}" como nome artístico (é email)`);
            return false;
        }
        
        // 4. Verificar prefixos tradicionais (DJ, MC, etc.)
        if (this.prefixosArtisticos.some(prefixo => palavras.includes(prefixo))) {
            return true;
        }
        
        // 5. Verificar se é uma abreviação/iniciais (ex: J.S Ribeiro, JS Rib, João SR)
        if (this.isAbreviacaoNome(texto)) {
            return true;
        }
        
        // 6. Verificar se contém acrônimos ou abreviações típicas de nomes artísticos
        if (this.isAcronimoNome(texto)) {
            return true;
        }
        
        return false;
    }

    isAbreviacaoNome(texto) {
        // Padrões para detectar abreviações:
        const padroes = [
            /^[A-Z]\.[A-Z]\.?\s+[A-Za-zÀ-ÿ]+$/i,           // J.S Ribeiro, J.S. Silva
            /^[A-Z]{2,3}\s+[A-Za-zÀ-ÿ]+$/,                  // JS Ribeiro, JSR Silva
            /^[A-Za-zÀ-ÿ]+\s+[A-Z]{2,3}$/,                  // João SR, Maria JS
            /^[A-Z]\s+[A-Za-zÀ-ÿ]+$/,                       // J Ribeiro, M Silva
            /^[A-Za-zÀ-ÿ]+\s+[A-Z]\.[A-Z]\.?$/,             // João J.S, Maria A.B.
            /^[A-Z]{2,4}$/,                                  // JSR, JSMR (só iniciais)
            /^[A-Z]\.[A-Z]\.[A-Z]\.?$/                       // J.S.R, J.S.R.
        ];
        
        return padroes.some(padrao => padrao.test(texto.trim()));
    }

    isAcronimoNome(texto) {
        // Verificar se é um acrônimo baseado em nome completo
        const palavras = texto.split(' ');
        
        // Se tem 2 palavras e a primeira tem 2-4 caracteres em maiúsculo
        if (palavras.length === 2) {
            const primeira = palavras[0];
            const segunda = palavras[1];
            
            // Primeira palavra: 2-4 caracteres, pode conter pontos
            if (primeira.length >= 2 && primeira.length <= 4 && 
                primeira.match(/^[A-Z\.]+$/)) {
                return true;
            }
        }
        
        return false;
    }

    isNomeCompleto(texto) {
        const palavras = texto.split(' ');
        
        // Nome completo: 2-6 palavras, sem números/símbolos especiais
        if (palavras.length < 2 || palavras.length > 6) return false;
        
        // Deve conter apenas letras, espaços e conectores
        if (!texto.match(/^[a-zA-ZÀ-ÿ\s]+$/)) return false;
        
        // Não deve ser nome artístico
        if (this.isNomeArtistico(texto)) return false;
        
        // Verificar se contém conectores válidos
        const palavrasLower = palavras.map(p => p.toLowerCase());
        const temConector = palavrasLower.some(palavra => this.conectoresNomes.includes(palavra));
        
        // Se tem conectores, é mais provável de ser nome completo
        if (temConector) return true;
        
        // Se todas as palavras têm pelo menos 2 caracteres (evitar iniciais soltas)
        const todasPalavrasValidas = palavras.every(palavra => palavra.length >= 2);
        
        return todasPalavrasValidas;
    }

    isNacionalidade(texto) {
        const textoLimpo = texto.toLowerCase().trim();
        return this.nacionalidades.includes(textoLimpo);
    }

    isCidade(texto) {
        const palavras = texto.split(' ');
        const textoLimpo = texto.toLowerCase().trim();
        
        // 1. REJEITAR se contém elementos que NÃO são cidades
        const proibidosLocal = ['logradouro', 'endereço', 'bairro', 'cidade', 'estado', 'complemento', 'número', 'numero'];
        if (texto.includes(':') || texto.includes('@') || this.isEmail(texto) || proibidosLocal.includes(textoLimpo)) {
            debug.log(`❌ [PARSER] Rejeitando "${texto}" como cidade (contém caracteres inválidos ou é palavra-chave)`);
            return false;
        }
        
        // 2. REJEITAR rótulos óbvios
        const rotulosProibidos = [
            'e-mail', 'email', 'telefone', 'cpf', 'rg', 'cep', 'uf', 'estado',
            'endereço', 'endereco', 'logradouro', 'nacionalidade', 'org exp'
        ];
        
        if (rotulosProibidos.includes(textoLimpo)) {
            debug.log(`❌ [PARSER] Rejeitando "${texto}" como cidade (é rótulo de campo)`);
            return false;
        }
        
        // 2.1. REJEITAR se é um órgão expeditor (SSP, DETRAN, etc.)
        if (this.isOrgaoExpeditor(texto)) {
            debug.log(`❌ [PARSER] Rejeitando "${texto}" como cidade (é órgão expeditor)`);
            return false;
        }
        
        // 3. Verificar na lista de cidades conhecidas (prioridade alta)
        if (this.cidadesBrasil.includes(textoLimpo)) {
            debug.log(`🌍 [PARSER] Cidade reconhecida na base local: ${textoLimpo}`);
            return true;
        }

        // 4. Usar base SESAB se disponível (validação síncrona)
        if (window.cidadesSESAB && window.cidadesSESAB.cidadesCarregadas && window.cidadesSESAB.cidades) {
            const ehCidadeValida = window.cidadesSESAB.cidades.includes(textoLimpo);
            if (ehCidadeValida) {
                debug.log(`🌍 [PARSER] Cidade reconhecida via SESAB: ${textoLimpo}`);
                return true;
            } else {
                debug.log(`❌ [PARSER] "${texto}" NÃO encontrada na base SESAB`);
                return false; // Se não está na base SESAB, rejeitar
            }
        }
        
        // 5. Fallback MUITO restritivo apenas para casos extremos (quando SESAB não carregou)
        if (!window.cidadesSESAB || !window.cidadesSESAB.cidadesCarregadas) {
            const ehCidadeHeuristica = palavras.length >= 1 && palavras.length <= 3 &&
                   texto.match(/^[a-zA-ZÀ-ÿ\s\-\']+$/) && // Apenas letras, espaços, hífens, apóstrofes
                   texto.length >= 3 && texto.length <= 30 && // Tamanho razoável
                   !this.isLogradouro(texto) &&
                   !this.isNomeCompleto(texto) &&
                   !this.isNacionalidade(texto) &&
                   !this.isEmail(texto) &&
                   !this.isCEP(texto) &&
                   !this.isCPF(texto) &&
                   !this.isOrgaoExpeditor(texto); // IMPORTANTE: Não é órgão expeditor

            if (ehCidadeHeuristica) {
                debug.log(`⚠️ [PARSER] Possível cidade por heurística (SESAB indisponível): ${textoLimpo}`);
                return true;
            }
        }

        debug.log(`❌ [PARSER] Rejeitando "${texto}" como cidade (não passou em nenhuma validação)`);
        return false;
    }

    isBairro(texto) {
        const palavras = texto.split(' ');
        // Bairro: 1-3 palavras, sem números
        return palavras.length >= 1 && palavras.length <= 3 &&
               texto.match(/^[a-zA-ZÀ-ÿ\s]+$/) &&
               !this.isLogradouro(texto) &&
               !this.isCidade(texto) &&
               !this.isNacionalidade(texto);
    }

    // ==================== FORMATADORES ====================

    formatarNome(texto) {
        return texto.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
    }

    formatarLogradouro(texto) {
        return this.formatarNome(texto);
    }

    formatarData(texto) {
        // Converter para formato YYYY-MM-DD
        // Suporte para formatos: DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, YYYY-MM-DD
        const regexDDMMYYYY = /^(\d{1,2})[\/\.\-](\d{1,2})[\/\.\-](\d{4})$/;
        const regexYYYYMMDD = /^(\d{4})[\/\.\-](\d{1,2})[\/\.\-](\d{1,2})$/;
        
        let match = texto.match(regexDDMMYYYY);
        if (match) {
            const [, dia, mes, ano] = match;
            return `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
        }
        
        match = texto.match(regexYYYYMMDD);
        if (match) {
            const [, ano, mes, dia] = match;
            return `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
        }
        
        return texto;
    }

    // ==================== PÓS-PROCESSAMENTO ====================

    posProcessamento() {
        debug.log('🔧 [PARSER] Iniciando pós-processamento...');
        
        // ✅ NOVO: Análise agressiva dos não identificados
        this.analisarNaoIdentificadosAgressivo();
        
        // Se WhatsApp não foi preenchido, copiar do telefone
        if (this.resultados.telefone && !this.resultados.whatsapp) {
            this.resultados.whatsapp = this.resultados.telefone;
        }

        // Se encontrou rede social sem @, adicionar
        if (this.resultados.redes_sociais && !this.resultados.redes_sociais.startsWith('@')) {
            this.resultados.redes_sociais = '@' + this.resultados.redes_sociais;
        }

        // Formatar CPF
        if (this.resultados.cpf) {
            this.resultados.cpf = this.formatarCPF(this.resultados.cpf);
        }

        // Formatar CEP
        if (this.resultados.cep) {
            this.resultados.cep = this.formatarCEP(this.resultados.cep);
        }

        debug.log('✅ [PARSER] Pós-processamento concluído');
    }

    /**
     * ✅ NOVO: Análise agressiva dos elementos não identificados
     */
    analisarNaoIdentificadosAgressivo() {
        debug.log('🔍 [AGRESSIVO] Analisando elementos não identificados...');
        
        const naoIdentificadosOriginais = [...this.resultados.nao_identificados];
        this.resultados.nao_identificados = [];
        
        naoIdentificadosOriginais.forEach((elemento, index) => {
            debug.log(`🔍 [AGRESSIVO] Elemento ${index + 1}: "${elemento}"`);
            
            let identificado = false;
            
            // ✅ 1. Tentar como nome se for texto limpo e não temos nome ainda
            if (!this.resultados.nome_completo && this.pareceNomePorContexto(elemento)) {
                this.resultados.nome_completo = this.formatarNome(elemento);
                debug.log(`✅ [AGRESSIVO] Nome identificado: ${elemento}`);
                identificado = true;
            }
            
            // ✅ 2. Tentar como cidade se parece com cidade e não temos ainda
            else if (!this.resultados.cidade && this.pareceCidadePorContexto(elemento)) {
                this.resultados.cidade = this.formatarNome(elemento);
                debug.log(`✅ [AGRESSIVO] Cidade identificada: ${elemento}`);
                identificado = true;
            }
            
            // ✅ 3. Tentar como bairro se parece com bairro e não temos ainda
            else if (!this.resultados.bairro && this.pareceBairroPorContexto(elemento)) {
                this.resultados.bairro = this.formatarNome(elemento);
                debug.log(`✅ [AGRESSIVO] Bairro identificado: ${elemento}`);
                identificado = true;
            }
            
            // ✅ 4. Tentar como estado se tem 2 letras e não temos ainda
            else if (!this.resultados.estado && elemento.length === 2 && elemento.match(/^[A-Z]{2}$/)) {
                this.resultados.estado = elemento.toUpperCase();
                debug.log(`✅ [AGRESSIVO] Estado identificado: ${elemento}`);
                identificado = true;
            }
            
            // ✅ 5. Tentar como complemento se contém palavras típicas
            else if (!this.resultados.complemento && this.pareceComplemento(elemento)) {
                this.resultados.complemento = elemento;
                debug.log(`✅ [AGRESSIVO] Complemento identificado: ${elemento}`);
                identificado = true;
            }
            
            // ✅ 6. Tentar como número do endereço se é só números
            else if (!this.resultados.numero && elemento.match(/^\d{1,6}$/)) {
                this.resultados.numero = elemento;
                debug.log(`✅ [AGRESSIVO] Número identificado: ${elemento}`);
                identificado = true;
            }
            
            // ✅ 7. Se não conseguiu identificar, manter na lista
            if (!identificado) {
                this.resultados.nao_identificados.push(elemento);
                debug.log(`❌ [AGRESSIVO] Ainda não identificado: ${elemento}`);
            }
        });
        
        debug.log(`🎯 [AGRESSIVO] Processamento concluído. ${naoIdentificadosOriginais.length - this.resultados.nao_identificados.length} elementos reclassificados`);
    }

    /**
     * ✅ NOVO: Verificar se parece nome por contexto
     */
    pareceNomePorContexto(texto) {
        const palavras = texto.split(' ');
        
        // Condições para ser nome:
        return texto.length >= 5 &&                    // Tamanho mínimo
               palavras.length >= 2 &&                 // Pelo menos 2 palavras
               palavras.length <= 6 &&                 // Máximo 6 palavras
               texto.match(/^[a-zA-ZÀ-ÿ\s]+$/) &&     // Apenas letras
               !texto.includes('@') &&                 // Não é email
               !this.isCPF(texto) &&                   // Não é CPF
               !this.isTelefone(texto) &&              // Não é telefone
               !this.isCEP(texto) &&                   // Não é CEP
               palavras.every(p => p.length >= 2);     // Cada palavra tem pelo menos 2 letras
    }

    /**
     * ✅ NOVO: Verificar se parece cidade por contexto
     */
    pareceCidadePorContexto(texto) {
        const palavras = texto.split(' ');
        
        return texto.length >= 3 &&                    // Tamanho mínimo
               palavras.length >= 1 &&                 // Pelo menos 1 palavra
               palavras.length <= 3 &&                 // Máximo 3 palavras
               texto.match(/^[a-zA-ZÀ-ÿ\s\-\']+$/) && // Letras, espaços, hífens, apóstrofes
               !texto.includes('@') &&                 // Não é email
               !this.isCPF(texto) &&                   // Não é CPF
               !this.isTelefone(texto) &&              // Não é telefone
               !this.isOrgaoExpeditor(texto) &&        // Não é órgão expeditor
               texto.length <= 30;                     // Tamanho razoável
    }

    /**
     * ✅ NOVO: Verificar se parece bairro por contexto
     */
    pareceBairroPorContexto(texto) {
        const palavras = texto.split(' ');
        
        return texto.length >= 3 &&                    // Tamanho mínimo
               palavras.length >= 1 &&                 // Pelo menos 1 palavra
               palavras.length <= 3 &&                 // Máximo 3 palavras
               texto.match(/^[a-zA-ZÀ-ÿ\s]+$/) &&     // Apenas letras e espaços
               !texto.includes('@') &&                 // Não é email
               !this.isCPF(texto) &&                   // Não é CPF
               !this.isOrgaoExpeditor(texto) &&        // Não é órgão
               texto.length <= 30;                     // Tamanho razoável
    }

    /**
     * ✅ NOVO: Verificar se parece complemento
     */
    pareceComplemento(texto) {
        const textoLower = texto.toLowerCase();
        
        // Palavras típicas de complemento
        const palavrasComplemento = [
            'apartamento', 'apto', 'ap', 'bloco', 'bl', 'casa', 'sala', 'loja',
            'andar', 'fundos', 'frente', 'térreo', 'terreo', 'sobrado',
            'conjunto', 'conj', 'torre', 'prédio', 'predio', 'edificio', 'edifício'
        ];
        
        return palavrasComplemento.some(palavra => textoLower.includes(palavra)) ||
               texto.match(/^(casa|apto|ap)\s*\d+/i) ||  // "Casa 5", "Apto 101"
               texto.match(/^\d+[a-z]?$/i);              // "101A", "5B"
    }

    formatarCPF(cpf) {
        const numeros = cpf.replace(/\D/g, '');
        return numeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }

    formatarCPF(cpf) {
        const numeros = cpf.replace(/\D/g, '');
        return numeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }

    formatarCEP(cep) {
        const numeros = cep.replace(/\D/g, '');
        return numeros.replace(/(\d{5})(\d{3})/, '$1-$2');
    }

    // ==================== MÉTODOS PÚBLICOS ====================

    /**
     * Preenche automaticamente os campos do formulário
     * @param {string} contexto - 'cedente' ou 'artista'
     */
    preencherFormulario(contexto = 'cedente') {
        const mapeamento = this.obterMapeamentoCampos(contexto);
        let preenchidos = 0;

        Object.entries(this.resultados).forEach(([campoParser, valor]) => {
            if (valor && mapeamento[campoParser]) {
                const campoFormulario = mapeamento[campoParser];
                const elemento = document.getElementById(campoFormulario);
                
                if (elemento) {
                    if (campoParser === 'estado') {
                        this.preencherEstado(elemento, valor, contexto);
                    } else {
                        elemento.value = valor;
                    }
                    
                    // ✅ DISPARAR EVENTOS PARA ACIONAR MÁSCARAS E VALIDAÇÕES DO SISTEMA (ex: habilitar botão Avançar)
                    elemento.dispatchEvent(new Event('input', { bubbles: true }));
                    elemento.dispatchEvent(new Event('change', { bubbles: true }));
                    
                    if (elemento.value.trim()) {
                        preenchidos++;
                        debug.log(`✅ Campo preenchido: ${campoFormulario} = ${valor}`);
                    } else {
                        debug.log(`❌ Campo não encontrado: ${campoFormulario} (${campoParser})`);
                    }
                } else {
                    debug.log(`⚠️ Campo sem mapeamento: ${campoParser}`);
                }
            }
        });

        debug.log(`🎯 [PARSER] ${preenchidos} campos preenchidos automaticamente no contexto ${contexto}`);
        
        // Filtrar elementos realmente não processados
        const elementosProcessados = [];
        const elementosNaoProcessados = [];
        
        this.resultados.nao_identificados.forEach(elemento => {
            // Verificar se o elemento contém dados que foram realmente processados
            const temDadosImportantes = this.contemDadosImportantes(elemento);
            if (temDadosImportantes) {
                elementosProcessados.push(elemento);
            } else {
                elementosNaoProcessados.push(elemento);
            }
        });
        
        // Relatório melhorado
        if (elementosProcessados.length > 0) {
            debug.log(`✅ Elementos processados com sucesso (${elementosProcessados.length}):`, elementosProcessados);
        }
        
        if (elementosNaoProcessados.length > 0) {
            debug.log(`❓ Elementos realmente não identificados (${elementosNaoProcessados.length}):`, elementosNaoProcessados);
        } else {
            debug.log('🎉 Todos os elementos foram processados com sucesso!');
        }

        // Estatísticas melhoradas
        const totalElementos = elementosProcessados.length + elementosNaoProcessados.length;
        const taxaSucesso = totalElementos > 0 ? ((elementosProcessados.length / totalElementos) * 100).toFixed(1) : 100;
        debug.log(`📊 Taxa de processamento: ${elementosProcessados.length}/${totalElementos} elementos (${taxaSucesso}%)`);

        return preenchidos;
    }

    /**
     * Obtém o mapeamento de campos baseado no contexto
     * @param {string} contexto - 'cedente' ou 'artista'
     */
    obterMapeamentoCampos(contexto) {
        if (contexto === 'artista') {
            return {
                // Dados pessoais do artista
                'nome_completo': 'artista_nome_completo',
                'nome_artistico': 'artista_nome_artistico', 
                'cpf': 'artista_cpf',
                'data_nascimento': 'artista_data_nascimento',
                
                // Endereço do artista
                'cep': 'artista_cep',
                'logradouro': 'artista_logradouro',
                'bairro': 'artista_bairro',
                'cidade': 'artista_cidade',
                'numero': 'artista_numero',
                'complemento': 'artista_complemento',
                'estado': 'artista_estado',
                
                // Contatos do artista
                'email': 'artista_email',
                'telefone': 'artista_telefone'
                // Nota: whatsapp e redes_sociais não existem para artista
            };
        } else {
            // Contexto cedente (padrão)
            return {
                // Dados pessoais do cedente
                'nome_completo': 'nome_completo',
                'nome_artistico': 'nome_artistico',
                'cpf': 'cpf',
                'rg': 'rg',
                'org_expeditor': 'org_expeditor',
                'data_nascimento': 'data_nascimento',
                'nacionalidade': 'nacionalidade',
                
                // Endereço do cedente
                'cep': 'cep',
                'logradouro': 'logradouro',
                'bairro': 'bairro',
                'cidade': 'cidade',
                'numero': 'numero',
                'complemento': 'complemento',
                'estado': 'estado',
                
                // Contatos do cedente
                'email': 'email',
                'telefone': 'telefone',
                'whatsapp': 'whatsapp',
                'redes_sociais': 'redes_sociais'
            };
        }
    }

    /**
     * Preenche campo de estado considerando se é select ou input
     */
    preencherEstado(elemento, valor, contexto) {
        const valorNormalizado = valor.trim().toUpperCase();
        
        if (elemento.tagName === 'SELECT') {
            // Para o cedente (campo select com options)
            const opcoes = elemento.querySelectorAll('option');
            let encontrou = false;
            
            opcoes.forEach(opcao => {
                if (opcao.value === valorNormalizado || opcao.textContent.includes(valorNormalizado)) {
                    elemento.value = opcao.value;
                    encontrou = true;
                }
            });
            
            if (!encontrou) {
                debug.log(`⚠️ Estado "${valorNormalizado}" não encontrado no select`);
            }
        } else {
            // Para o artista (campo input text)
            elemento.value = valorNormalizado;
        }
    }

    /**
     * Gera relatório da análise
     */
    gerarRelatorio() {
        const relatorio = {
            identificados: 0,
            nao_identificados: this.resultados.nao_identificados.length,
            total_elementos: 0,
            campos_preenchidos: Object.values(this.resultados).filter(v => v !== null && v !== 'brasileiro' && !Array.isArray(v)).length,
            detalhes: this.resultados
        };

        relatorio.identificados = relatorio.campos_preenchidos;
        relatorio.total_elementos = relatorio.identificados + relatorio.nao_identificados;

        return relatorio;
    }

    /**
     * ✅ NOVO: Verificar se um valor de rótulo está vazio ou inválido
     */
    isRotuloVazio(valor) {
        if (!valor || valor.trim() === '') {
            return true;
        }
        
        // Verificar se é apenas texto de preenchimento vazio
        const textoLimpo = valor.toLowerCase().trim();
        const valoresVazios = [
            '', ' ', 'vazio', 'n/a', 'na', 'não informado', 'nao informado',
            'sem informação', 'sem informacao', '---', '...',
            'estado civil:', 'profissão:', 'nacionalidade:',
            'natural de:', 'uf:', 'org. exp:', 'cidade:', 'bairro:'
        ];
        
        return valoresVazios.includes(textoLimpo) || 
               textoLimpo.match(/^[:\s\-\.]+$/) ||  // Apenas pontuação
               textoLimpo.length < 2;               // Muito curto
    }

    /**
     * FASE 2: Analisar texto com rótulos (ex: "Nome: João", "RG nº: 123456")
     */

    /**
     * ✅ NOVO: Verificar se um elemento contém dados importantes que foram processados
     */
    contemDadosImportantes(elemento) {
        const texto = elemento.toLowerCase();
        
        // Verificar se contém padrões que indicam processamento bem-sucedido
        const padroes = [
            /nome.*:\s*\w+/,          // Nome: algo
            /cpf.*:\s*\d/,            // CPF: números
            /rg.*:\s*\d/,             // RG: números
            /email.*:\s*\w+@/,        // Email: algo@
            /telefone.*:\s*\(\d+\)/,  // Telefone: (DD)
            /cep.*:\s*\d{5}/,         // CEP: números
            /cidade.*:\s*\w+/,        // Cidade: algo
            /bairro.*:\s*\w+/,        // Bairro: algo
            /estado.*:\s*\w+/,        // Estado: algo
            /pseudônimo.*:\s*\w+/,    // Pseudônimo: algo
            /data.*nascimento.*:\s*\d/, // Data nascimento: números
            /org.*exp.*:\s*\w+/       // Org. Exp: algo
        ];
        
        return padroes.some(padrao => padrao.test(texto));
    }

    /**
     * ✅ MELHORADO: Análise com padrões gerais (sem rótulos)
     */
    analisarComPadroes(texto) {
        debug.log('🔍 [PARSER] Analisando com padrões gerais...');
        
        const padroes = [
            // ✅ CORRIGIDO: Redes sociais - procurar @ específico
            { regex: /@[a-zA-Z0-9_\.]+(?!\.[a-zA-Z]{2,})/g, campo: 'redes_sociais' },
            
            // Email - deve ter domínio completo
            { regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, campo: 'email' },
            
            // CPF
            { regex: /\b\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2}\b/g, campo: 'cpf' },
            
            // Telefone com DDD
            { regex: /\(?(\d{2})\)?\s?(?:9\d{4}|\d{4})[-.\s]?\d{4}/g, campo: 'telefone' },
            
            // CEP
            { regex: /\b\d{5}[-.]?\d{3}\b/g, campo: 'cep' },
            
            // Data
            { regex: /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}\b/g, campo: 'data_nascimento' },
            
            // ✅ CORRIGIDO: Logradouro - pegar endereço com número
            { regex: /(?:Rua|Avenida|Av\.?|Travessa|Alameda)\s+[^,\n]+(?:,\s*\d+)?/gi, campo: 'logradouro' }
        ];
        
        padroes.forEach(padrao => {
            if (this.resultados[padrao.campo]) return; // Já preenchido
            
            const matches = [...texto.matchAll(padrao.regex)];
            
            matches.forEach(match => {
                let valor = match[0].trim();
                
                // ✅ PROCESSAMENTO ESPECÍFICO POR CAMPO
                if (padrao.campo === 'logradouro') {
                    // Separar logradouro e número se estiverem juntos
                    const comNumero = valor.match(/^(.+?),?\s*(\d+)$/);
                    if (comNumero) {
                        this.resultados.logradouro = comNumero[1].trim();
                        if (!this.resultados.numero) {
                            this.resultados.numero = comNumero[2];
                        }
                    } else {
                        this.resultados.logradouro = valor;
                    }
                    debug.log(`✅ ${padrao.campo} (padrão): ${this.resultados.logradouro}`);
                }
                else if (padrao.campo === 'redes_sociais') {
                    // Para redes sociais, garantir que não é email
                    if (!valor.includes('.com') && !valor.includes('.br')) {
                        this.resultados[padrao.campo] = valor;
                        debug.log(`✅ ${padrao.campo} (padrão): ${valor}`);
                    }
                }
                else {
                    const valorProcessado = this.processarPorTipo(padrao.campo, valor);
                    if (valorProcessado) {
                        this.resultados[padrao.campo] = valorProcessado;
                        debug.log(`✅ ${padrao.campo} (padrão): ${valorProcessado}`);
                    }
                }
            });
        });
    }

    /**
     * ✅ NOVA: Obter sigla do estado
     */
    obterSiglaEstado(estado) {
        if (!estado) return null;
        
        const estadoLimpo = estado.toString().trim().toLowerCase();
        
        // Se já é uma sigla (2 letras)
        if (estadoLimpo.length === 2) {
            return estadoLimpo.toUpperCase();
        }
        
        // Mapeamento de nomes para siglas
        const mapeamento = {
            'acre': 'AC',
            'alagoas': 'AL', 
            'amapá': 'AP',
            'amapa': 'AP',
            'amazonas': 'AM',
            'bahia': 'BA',
            'ceará': 'CE',
            'ceara': 'CE',
            'distrito federal': 'DF',
            'espírito santo': 'ES',
            'espirito santo': 'ES',
            'goiás': 'GO',
            'goias': 'GO',
            'maranhão': 'MA',
            'maranhao': 'MA',
            'mato grosso': 'MT',
            'mato grosso do sul': 'MS',
            'minas gerais': 'MG',
            'pará': 'PA',
            'para': 'PA',
            'paraíba': 'PB',
            'paraiba': 'PB',
            'paraná': 'PR',
            'parana': 'PR',
            'pernambuco': 'PE',
            'piauí': 'PI',
            'piaui': 'PI',
            'rio de janeiro': 'RJ',
            'rio grande do norte': 'RN',
            'rio grande do sul': 'RS',
            'rondônia': 'RO',
            'rondonia': 'RO',
            'roraima': 'RR',
            'santa catarina': 'SC',
            'são paulo': 'SP',
            'sao paulo': 'SP',
            'sergipe': 'SE',
            'tocantins': 'TO'
        };
        
        return mapeamento[estadoLimpo] || estadoLimpo.toUpperCase();
    }

    /**
     * ✅ NOVO: Função para limpar caracteres especiais do final dos valores
     * Remove pontuação, símbolos e espaços desnecessários do final dos campos
     */
    limparCaracteresEspeciais(valor) {
        if (!valor || typeof valor !== 'string') {
            return valor;
        }

        // Log do valor original
        const valorOriginal = valor;
        
        // Remover espaços do início e fim
        valor = valor.trim();
        
        // Remover caracteres especiais comuns do final
        // Manter apenas letras, números e alguns caracteres válidos no final
        valor = valor.replace(/[^\w\s@.-]+$/g, '');
        
        // Remover pontos, vírgulas e outros sinais de pontuação do final
        valor = valor.replace(/[.,;:!?'"(){}[\]<>|\\\/]+$/g, '');
        
        // Remover espaços novamente após limpeza
        valor = valor.trim();
        
        // Log apenas se houve mudança
        if (valor !== valorOriginal) {
            debug.log(`🧹 [LIMPEZA] "${valorOriginal}" → "${valor}"`);
        }
        
        return valor;
    }
}

// Instância global
window.parserDados = new ParserDadosInteligente();

// ✅ SISTEMA DE PREVIEW EM TEMPO REAL
let previewTimeout = null;
let ultimoTextoProcessado = '';

window.previewDadosIdentificados = async function(texto) {
    // Debounce para evitar muitas execuções
    clearTimeout(previewTimeout);
    
    previewTimeout = setTimeout(async () => {
        try {
            // Verificar se o texto mudou significativamente
            if (!texto || texto.trim().length < 10 || texto.trim() === ultimoTextoProcessado) {
                document.getElementById('resultadoPreview').classList.add('d-none');
                return;
            }
            
            debug.log('🔍 [PREVIEW] Analisando texto em tempo real...');
            
            // Mostrar loading
            const dadosDiv = document.getElementById('dadosIdentificados');
            const previewDiv = document.getElementById('resultadoPreview');
            
            previewDiv.classList.remove('d-none');
            dadosDiv.innerHTML = `
                <div class="text-center p-3">
                    <div class="spinner-border spinner-border-sm text-primary" role="status"></div>
                    <span class="ms-2 text-muted">Processando dados...</span>
                </div>
            `;
            
            // Processar com Parser Inteligente v3.0
            const resultados = await window.parserDados.analisar(texto.trim());
            ultimoTextoProcessado = texto.trim();
            
            // Gerar preview visual dos dados encontrados
            let previewHtml = '';
            let camposEncontrados = 0;
            let confiabilidade = 0;
            
            // Categorizar campos para melhor apresentação
            const categorias = {
                '👤 Dados Pessoais': ['nome_completo', 'nome_artistico', 'nacionalidade', 'cpf', 'rg', 'org_expeditor', 'data_nascimento'],
                '📧 Contato': ['email', 'telefone', 'whatsapp', 'redes_sociais'],
                '🏠 Endereço': ['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'estado']
            };
            
            Object.entries(categorias).forEach(([categoria, campos]) => {
                let categoriaTem = false;
                let categoriaHtml = `<div class="mb-2"><strong>${categoria}</strong><br>`;
                
                campos.forEach(campo => {
                    const valor = resultados[campo];
                    if (valor && valor.toString().trim()) {
                        const labels = {
                            'nome_completo': 'Nome',
                            'nome_artistico': 'Nome Artístico', 
                            'nacionalidade': 'Nacionalidade',
                            'cpf': 'CPF',
                            'rg': 'RG',
                            'org_expeditor': 'Órgão',
                            'data_nascimento': 'Nascimento',
                            'email': 'E-mail',
                            'telefone': 'Telefone',
                            'whatsapp': 'WhatsApp',
                            'redes_sociais': 'Redes Sociais',
                            'cep': 'CEP',
                            'logradouro': 'Endereço',
                            'numero': 'Número',
                            'complemento': 'Complemento',
                            'bairro': 'Bairro',
                            'cidade': 'Cidade',
                            'estado': 'Estado'
                        };
                        
                        categoriaHtml += `<span class="badge bg-success me-1 mb-1">${labels[campo]}: ${valor.toString().substring(0, 20)}${valor.toString().length > 20 ? '...' : ''}</span> `;
                        camposEncontrados++;
                        categoriaTem = true;
                        confiabilidade += 5.5; // Cada campo vale ~5.5% de confiabilidade
                    }
                });
                
                categoriaHtml += '</div>';
                if (categoriaTem) {
                    previewHtml += categoriaHtml;
                }
            });
            
            // Calcular estatísticas
            const totalCampos = 18;
            const percentualPreenchido = Math.round((camposEncontrados / totalCampos) * 100);
            const confiabilidadeFinal = Math.min(Math.round(confiabilidade), 100);
            
            // Determinar cor do status baseado na performance
            let corStatus = 'danger';
            let statusTexto = 'Baixa';
            if (percentualPreenchido >= 70) {
                corStatus = 'success';
                statusTexto = 'Excelente';
            } else if (percentualPreenchido >= 50) {
                corStatus = 'warning';
                statusTexto = 'Boa';
            } else if (percentualPreenchido >= 30) {
                corStatus = 'info';
                statusTexto = 'Regular';
            }
            
            // Montar HTML final
            const htmlFinal = `
                <div class="row mb-3">
                    <div class="col-4 text-center">
                        <div class="text-${corStatus} fw-bold">${camposEncontrados}/${totalCampos}</div>
                        <small>Campos</small>
                    </div>
                    <div class="col-4 text-center">
                        <div class="text-${corStatus} fw-bold">${percentualPreenchido}%</div>
                        <small>Preenchido</small>
                    </div>
                    <div class="col-4 text-center">
                        <div class="text-${corStatus} fw-bold">${statusTexto}</div>
                        <small>Qualidade</small>
                    </div>
                </div>
                ${previewHtml || '<div class="text-muted text-center p-2">Nenhum dado identificado ainda</div>'}
                <div class="text-center mt-2">
                    <small class="text-muted">Preview em tempo real • Parser Inteligente v3.0</small>
                </div>
            `;
            
            dadosDiv.innerHTML = htmlFinal;
            
            debug.log(`📊 [PREVIEW] Resultado: ${camposEncontrados} campos (${percentualPreenchido}%)`);
            
        } catch (error) {
            debug.error('❌ [PREVIEW] Erro:', error);
            
            const dadosDiv = document.getElementById('dadosIdentificados');
            if (dadosDiv) {
                dadosDiv.innerHTML = `
                    <div class="text-center text-danger p-2">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        Erro ao processar dados
                    </div>
                `;
            }
        }
    }, 800); // Delay de 800ms para debounce
};

// ✅ INTEGRAÇÃO COM O TEXTAREA EXISTENTE
document.addEventListener('DOMContentLoaded', function() {
    const textarea = document.getElementById('textoImportacao');
    if (textarea) {
        // Remover listener anterior se existir
        textarea.removeEventListener('input', window.previewDadosIdentificados);
        
        // Adicionar novo listener
        textarea.addEventListener('input', function(e) {
            window.previewDadosIdentificados(e.target.value);
        });
        
        // Processar conteúdo inicial se existir
        if (textarea.value.trim()) {
            window.previewDadosIdentificados(textarea.value);
        }
        
        debug.log('✅ [PREVIEW] Sistema de preview em tempo real inicializado');
    }
});

// ✅ ATUALIZADO: Função auxiliar assíncrona para facilitar uso
window.analisarTexto = async function(texto, contexto = 'cedente') {
    debug.log('🎯 [ANÁLISE] Função analisarTexto chamada com contexto:', contexto);
    
    // 🔒 PROTEÇÃO EXTRA: Verificar se estamos em contexto de artista/cessionário
    const modalCessionario = document.getElementById('modalImportarTxtCessionario');
    const modalResponsavel = document.getElementById('modalImportarTxtResponsavel');
    
    if ((modalCessionario && modalCessionario.classList.contains('show')) || 
        (modalResponsavel && modalResponsavel.classList.contains('show'))) {
        debug.log('🔒 [SEGURANÇA] Modal de artista/responsável detectado - preenchimento automático desabilitado');
        const resultado = await window.parserDados.analisar(texto);
        return window.parserDados.gerarRelatorio();
    }
    
    // 🔒 PROTEÇÃO: Só preencher se contexto for explicitamente cedente
    const resultado = await window.parserDados.analisar(texto);
    if (contexto === 'cedente') {
        debug.log('✅ [PREENCHIMENTO] Preenchendo formulário do cedente');
        window.parserDados.preencherFormulario(contexto);
    } else {
        debug.log('⏭️ [PREENCHIMENTO] Contexto não é cedente - preenchimento pulado');
    }
    return window.parserDados.gerarRelatorio();
};

// ✅ ATUALIZADO: Função específica para cedente assíncrona
window.analisarTextoCedente = async function(texto) {
    return await window.analisarTexto(texto, 'cedente');
};

// ✅ ATUALIZADO: Função específica para artista assíncrona - DESABILITADA PARA EVITAR CONFLITOS
window.analisarTextoArtista = async function(texto) {
    debug.log('🔒 [SEGURANÇA] Função analisarTextoArtista desabilitada para evitar conflitos com Fase 5');
    debug.log('⚠️ [AVISO] Use as funções específicas da Fase 5 em vez desta');
    
    // Não chamar analisarTexto para evitar preenchimento automático
    const resultado = await window.parserDados.analisar(texto);
    return window.parserDados.gerarRelatorio();
};

// ✅ ATUALIZADO: Função de teste assíncrona
window.testarParser = async function() {
    const exemplos = [
        // Exemplo 1: Formato tradicional com vírgulas
        "João Silva Santos, JS Ribeiro, 123.456.789-01, 12345678, SSP/SP, joao@email.com, (11) 99999-9999, 15/03/1985, 01234-567, Rua das Flores, 145, Centro, São Paulo, SP, @joaosr",
        
        // Exemplo 2: Formato com rótulos (como fornecido pelo usuário)
        `Nome:José André araujo e Souza
Pseudônimo: Zé André
Nacionalidade: Estado Civil: Profissão:
Associação de Direitos Autorais:
Nascimento Nacionalidade: Natural de: UF:
RG nº:6064793 Org. Exp:SSP/GO Cidade UF:
CPF: OMB nº:
Endereço: Nº
Bairro: Cidade: Salvador UF:Bahia CEP:39399999
Telefone: (62)983211205
E-mail: josearaujoandre@hotmail.com`,
        
        // Exemplo 3: Formato misto com rótulos e dados livres
        "Nome: Maria Aparecida Lima, CPF: 987.654.321-00, Email: maria@teste.com, Telefone: (21) 88888-8888, Nascimento: 12/12/1990, CEP: 22345-678, Endereço: Avenida Brasil, Nº: 100, Bairro: Copacabana, Cidade: Rio de Janeiro, UF: RJ"
    ];
    
    debug.log('🤖 TESTANDO PARSER INTELIGENTE MELHORADO (v3.0 + Backend)\n');
    
    for (let index = 0; index < exemplos.length; index++) {
        const exemplo = exemplos[index];
        debug.log(`\n--- EXEMPLO ${index + 1} ---`);
        debug.log(`📝 Texto: ${exemplo.replace(/\n/g, ' | ')}`);
        
        const resultado = await window.parserDados.analisar(exemplo);
        const relatorio = window.parserDados.gerarRelatorio();
        
        debug.log(`✅ Identificados: ${relatorio.identificados}`);
        debug.log(`❓ Não identificados: ${relatorio.nao_identificados}`);
        debug.log(`📊 Taxa de sucesso: ${((relatorio.identificados / relatorio.total_elementos) * 100).toFixed(1)}%`);
        
        // Mostrar campos identificados
        debug.log('📋 Campos identificados:');
        Object.entries(resultado).forEach(([campo, valor]) => {
            if (valor && valor !== 'brasileiro' && !Array.isArray(valor)) {
                debug.log(`  • ${campo}: ${valor}`);
            }
        });
        
        if (relatorio.detalhes.nao_identificados.length > 0) {
            debug.log(`❌ Elementos não identificados:`, relatorio.detalhes.nao_identificados);
        }
        
        debug.log('─'.repeat(50));
    }
    
    debug.log('\n🎯 TESTE CONCLUÍDO!');
    debug.log('💡 Use: await analisarTexto("seu texto aqui") para testar outros exemplos');
    debug.log('🆕 Agora com consulta ao backend para cidades e estados!');
};



// Função para mostrar todos os comandos disponíveis
window.ajudaParser = function() {
    debug.log(`
🤖 PARSER INTELIGENTE DE DADOS - compositor.top
⭐ VERSÃO v3.0 - Consulta ao Backend + Rótulos em Português

📖 COMANDOS DISPONÍVEIS:

• await analisarTexto("texto...")     - Analisa e preenche campos automaticamente
• await testarParser()                - Executa testes com dados de exemplo  
• ajudaParser()                       - Mostra esta ajuda
• await window.parserDados.analisar() - Apenas analisa sem preencher campos
• window.parserDados.gerarRelatorio() - Gera relatório da última análise

📋 TIPOS DE DADOS SUPORTADOS:

🔸 FORMATOS TRADICIONAIS (separados por vírgula):
• CPF (123.456.789-01)
• Email (usuario@dominio.com)
• Telefone ((11) 99999-9999)
• CEP (12345-678)
• Data de nascimento (15/03/1985)
• Nome completo (João Silva Santos)
• Nome artístico (DJ João, MC Carlos, JS Ribeiro)
• RG (12345678)
• Órgão expeditor (SSP/SP)
• Endereço (Rua das Flores, 145)
• Cidade/Estado/Bairro
• Redes sociais (@usuario)

🔸 NOVOS FORMATOS COM RÓTULOS (em português):
• Nome: José André Araujo e Souza
• Pseudônimo: Zé André
• RG nº: 6064793 Org. Exp: SSP/GO
• CPF: 123.456.789-01
• Telefone: (62)983211205
• E-mail: josearaujoandre@hotmail.com
• Endereço: Rua das Flores, 145
• Nº: 145
• Bairro: Centro
• Cidade: Goiânia
• UF: GO
• CEP: 74000-000

🚀 FUNCIONALIDADES AVANÇADAS:
• ✅ Detecta automaticamente o formato do texto
• ✅ Entende rótulos em português
• ✅ Suporta abreviações (RG nº, Org. Exp, etc.)
• ✅ Detecta nomes artísticos por iniciais (JS Ribeiro, M.A Lima)
• ✅ Preenche campos automaticamente
• ✅ NOVO: Consulta ao backend para validação de cidades/estados
• ✅ NOVO: Base de dados com 5570+ cidades brasileiras
• ✅ NOVO: Pré-processamento inteligente de dados
• ✅ Relatórios detalhados de análise

🔧 EXEMPLOS DE USO:

📌 Formato tradicional:
await analisarTexto("João Silva, 123.456.789-01, joao@email.com, (11) 99999-9999");

📌 Formato com rótulos:
await analisarTexto(\`Nome: José André
RG nº: 6064793 Org. Exp: SSP/GO
Telefone: (62)983211205
E-mail: jose@email.com\`);

📌 Formato misto:
await analisarTexto("Nome: Maria Silva, CPF: 123.456.789-01, Email: maria@teste.com");
    `);
};

debug.log('🤖 Parser Inteligente de Dados carregado com sucesso! [v3.0 - Backend + Pré-processamento Inteligente]');
debug.log('📖 Digite ajudaParser() para ver todos os comandos disponíveis');
debug.log('🧪 Digite await testarParser() para executar testes com dados de exemplo');

// ===== COMPATIBILIDADE E INTEGRAÇÃO FORÇADA =====
// Garantir que o sistema seja detectado pela página principal

// Aguardar DOM carregar e forçar integração
document.addEventListener('DOMContentLoaded', function() {
    // Aguardar um pouco para outros scripts carregarem
    setTimeout(() => {
        debug.log('🔧 [INTEGRAÇÃO] Forçando integração do Parser Inteligente...');
        
        // ✅ Verificar se estamos sendo detectados
        if (window.parserDados) {
            debug.log('✅ [INTEGRAÇÃO] Parser Inteligente detectado corretamente');
            
            // ✅ ATUALIZADO: Forçar sobrescrita das funções de compatibilidade (assíncronas)
            window.extrairDadosAvancado = async function(texto, contexto = 'cedente', preencherAutomaticamente = true) {
                debug.log('🚀 [FORÇADO] Usando Parser Inteligente v3.0 com backend...');
                debug.log('🎯 [CONTEXTO] Contexto de extração:', contexto);
                debug.log('🎯 [PREENCHIMENTO] Preenchimento automático:', preencherAutomaticamente);
                
                // ⚠️ SEGURANÇA: Se contexto não for 'cedente', SEMPRE desabilitar preenchimento automático
                if (contexto !== 'cedente') {
                    preencherAutomaticamente = false;
                    debug.log('🔒 [SEGURANÇA] Contexto não é cedente - preenchimento automático forçadamente desabilitado');
                }
                
                const resultado = await window.parserDados.analisar(texto);
                
                // Só preencher automaticamente se solicitado e for contexto cedente
                if (preencherAutomaticamente && contexto === 'cedente') {
                    debug.log('✅ [PREENCHIMENTO] Preenchendo formulário do cedente automaticamente');
                    window.parserDados.preencherFormulario('cedente');
                } else {
                    debug.log('⏭️ [PREENCHIMENTO] Preenchimento automático pulado - contexto:', contexto, 'preencherAutomaticamente:', preencherAutomaticamente);
                }
                
                return false;
            };
            
            // ✅ CORREÇÃO: Amarrar o botão de processamento à função!
            const btnProcessar = document.getElementById('btnProcessarTexto');
            if (btnProcessar) {
                btnProcessar.addEventListener('click', function(e) {
                    e.preventDefault();
                    window.processarTextoImportacao();
                });
                debug.log('✅ [INTEGRAÇÃO] Botão btnProcessarTexto amarrado ao Parser Inteligente v3.0');
            } else {
                debug.warn('⚠️ [INTEGRAÇÃO] Botão btnProcessarTexto não encontrado no DOM!');
            }
            
            // ✅ ATUALIZADO: Forçar sobrescrita da função de processamento (assíncrona)
            window.processarTextoImportacao = async function(contextoForcado = null) {
                // 🔒 DETECÇÃO AUTOMÁTICA: Verificar de onde está sendo chamada
                const elementoTexto = document.getElementById('textoImportacao');
                const modalCessionario = document.getElementById('modalImportarTxtCessionario');
                const modalResponsavel = document.getElementById('modalImportarTxtResponsavel');
                
                let contextoDetectado = 'cedente'; // padrão
                
                // Se algum modal específico estiver visível, detectar o contexto
                if (modalCessionario && modalCessionario.classList.contains('show')) {
                    contextoDetectado = 'artista';
                    debug.log('🔍 [DETECÇÃO] Modal de importação do cessionário (artista) detectado');
                } else if (modalResponsavel && modalResponsavel.classList.contains('show')) {
                    contextoDetectado = 'responsavel';
                    debug.log('🔍 [DETECÇÃO] Modal de importação do responsável detectado');
                } else if (contextoForcado) {
                    contextoDetectado = contextoForcado;
                    debug.log('🔍 [DETECÇÃO] Contexto forçado:', contextoForcado);
                }
                
                debug.log('🎯 [CONTEXTO] Contexto detectado/forçado:', contextoDetectado);
                
                const texto = elementoTexto ? elementoTexto.value.trim() : '';
                
                if (!texto) {
                    Swal.fire({
                        icon: 'warning',
                        title: 'Texto vazio',
                        text: 'Por favor, cole um texto contendo dados pessoais.',
                        confirmButtonColor: '#FF6B47'
                    });
                    return;
                }
                
                debug.log('🤖 [FORÇADO] Processando com Parser Inteligente + Backend...');
                
                // Fechar modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalImportarTxt'));
                if (modal) modal.hide();
                
                // ✅ NOVO: Mostrar loading enquanto processa
                Swal.fire({
                    title: '🤖 Parser Inteligente v3.0',
                    html: `
                        <div class="text-center">
                            <div class="spinner-border text-primary mb-3" role="status">
                                <span class="visually-hidden">Processando...</span>
                            </div>
                            <p>Analisando dados com consulta ao backend...</p>
                            <small class="text-muted">Aguarde alguns segundos</small>
                        </div>
                    `,
                    allowOutsideClick: false,
                    showConfirmButton: false
                });
                
                try {
                    // ✅ ATUALIZADO: Processar com parser inteligente assíncrono COM CONTEXTO DETECTADO
                    let relatorio;
                    if (contextoDetectado !== 'cedente') {
                        debug.log('🔒 [SEGURANÇA] Contexto não é cedente - usando extração sem preenchimento automático');
                        // Para contextos não-cedente, usar apenas extração sem preenchimento
                        const resultado = await window.parserDados.analisar(texto);
                        relatorio = window.parserDados.gerarRelatorio();
                        debug.log('⏭️ [PREENCHIMENTO] Preenchimento automático pulado para contexto:', contextoDetectado);
                    } else {
                        relatorio = await window.analisarTexto(texto, 'cedente');
                    }
                    // Formatar campos preenchidos
                    let dadosTexto = '';
                    const mapeamentoNomes = {
                        'nome_completo': 'Nome Completo',
                        'nome_artistico': 'Nome Artístico',
                        'cpf': 'CPF',
                        'rg': 'RG',
                        'org_expeditor': 'Órgão Expeditor',
                        'email': 'E-mail',
                        'telefone': 'Telefone',
                        'whatsapp': 'WhatsApp',
                        'data_nascimento': 'Data de Nascimento',
                        'cep': 'CEP',
                        'logradouro': 'Logradouro',
                        'numero': 'Número',
                        'complemento': 'Complemento',
                        'bairro': 'Bairro',
                        'cidade': 'Cidade',
                        'estado': 'Estado',
                        'nacionalidade': 'Nacionalidade',
                        'redes_sociais': 'Redes Sociais'
                    };
                    
                    if (relatorio.detalhes) {
                        Object.keys(relatorio.detalhes).forEach(key => {
                            if (key !== 'nao_identificados' && key !== 'texto_original') {
                                const valor = relatorio.detalhes[key];
                                if (valor && valor.toString().trim() && (key !== 'nacionalidade' || valor !== 'brasileiro')) {
                                    const label = mapeamentoNomes[key] || key;
                                    dadosTexto += `• ${label}: ${valor}\n`;
                                }
                            }
                        });
                    }

                    // ✅ EQUIPARADO COM O PADRÃO DA FASE 4 / FASE 5
                    Swal.fire({
                        icon: 'success',
                        title: 'Dados Importados!',
                        html: `
                            <div class="text-start">
                                <p class="mb-3"><strong>${relatorio.identificados} campos</strong> foram preenchidos:</p>
                                <div class="bg-light p-3 rounded">
                                    ${dadosTexto.split('\n').filter(linha => linha.trim()).map(linha =>
                                        `<div class="mb-1 small">${linha}</div>`
                                    ).join('')}
                                </div>
                                <p class="mt-3 text-muted small">Por favor, revise os dados preenchidos nos formulários abaixo.</p>
                            </div>
                        `,
                        confirmButtonText: 'Perfeito!',
                        confirmButtonColor: '#5CBA7D'
                    });

                } catch (error) {
                    debug.error('❌ [FORÇADO] Erro no processamento:', error);
                    
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro no Processamento',
                        text: 'Ocorreu um erro durante a análise. Tente novamente.',
                        confirmButtonColor: '#dc3545'
                    });
                }
            };
            
            // ✅ Marcar sistema como carregado
            window.sistemaAvancadoCarregado = true;
            window.sistemaAvancadoVersao = 'v3.0-parser-inteligente-backend-forcado';
            
            debug.log('✅ [INTEGRAÇÃO] Funções de compatibilidade assíncronas sobrescritas com sucesso!');
            debug.log('🎯 [STATUS] Sistema avançado disponível para uso COM BACKEND');
            
        } else {
            debug.error('❌ [INTEGRAÇÃO] Parser Inteligente NÃO foi detectado!');
        }
    }, 1000);
});

// ===== FUNÇÃO DE DIAGNÓSTICO MELHORADA =====
window.diagnosticarCampos = function() {
    debug.log('🔍 [DIAGNÓSTICO] Iniciando diagnóstico avançado...');
    
    const mapeamento = {
        'nome_completo': { label: 'Nome Completo', id: 'nome_completo' },
        'nome_artistico': { label: 'Nome Artístico', id: 'nome_artistico' },
        'email': { label: 'E-mail', id: 'email' },
        'cpf': { label: 'CPF', id: 'cpf' },
        'rg': { label: 'RG', id: 'rg' },
        'org_expeditor': { label: 'Órgão Expeditor', id: 'org_expeditor' },
        'telefone': { label: 'Telefone', id: 'telefone' },
        'whatsapp': { label: 'WhatsApp', id: 'whatsapp' },
        'cep': { label: 'CEP', id: 'cep' },
        'logradouro': { label: 'Logradouro', id: 'logradouro' },
        'bairro': { label: 'Bairro', id: 'bairro' },
        'cidade': { label: 'Cidade', id: 'cidade' },
        'estado': { label: 'Estado', id: 'estado' },
        'numero': { label: 'Número', id: 'numero' },
        'complemento': { label: 'Complemento', id: 'complemento' },
        'data_nascimento': { label: 'Data de Nascimento', id: 'data_nascimento' },
        'nacionalidade': { label: 'Nacionalidade', id: 'nacionalidade' },
        'redes_sociais': { label: 'Redes Sociais', id: 'redes_sociais' }
    };
    
    const camposEsperados = Object.keys(mapeamento);
    let encontrados = 0;
    let preenchidos = 0;
    let relatorio = '🔍 DIAGNÓSTICO COMPLETO DE CAMPOS\n\n';
    
    // Agrupar por categoria
    const categorias = {
        'Dados Pessoais': ['nome_completo', 'nome_artistico', 'email', 'cpf', 'rg', 'org_expeditor', 'data_nascimento', 'nacionalidade'],
        'Contato': ['telefone', 'whatsapp', 'redes_sociais'],
        'Endereço': ['cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'estado']
    };
    
    Object.entries(categorias).forEach(([categoria, campos]) => {
        relatorio += `\n📋 ${categoria}:\n`;
        campos.forEach(campoId => {
            const campo = mapeamento[campoId];
            const elemento = document.getElementById(campoId);
            
            if (elemento) {
                encontrados++;
                const valor = elemento.value.trim();
                if (valor) {
                    preenchidos++;
                    relatorio += `✅ ${campo.label}: PREENCHIDO ("${valor.substring(0, 15)}...")\n`;
                } else {
                    relatorio += `⚪ ${campo.label}: Vazio\n`;
                }
            } else {
                relatorio += `❌ ${campo.label}: NÃO ENCONTRADO\n`;
            }
        });
    });
    
    relatorio += `\n📊 RESUMO:\n`;
    relatorio += `• Campos encontrados: ${encontrados}/${camposEsperados.length}\n`;
    relatorio += `• Campos preenchidos: ${preenchidos}\n`;
    relatorio += `• Campos vazios: ${encontrados - preenchidos}`;
    
    // Status do sistema
    const sistemaStatus = window.sistemaAvancadoCarregado === true;
    const versaoSistema = window.sistemaAvancadoVersao || 'indefinida';
    
    relatorio += `\n\nTESTE COMPLETO DO SISTEMA\n\n`;
    relatorio += `📊 STATUS ATUAL:\n`;
    relatorio += `• Sistema em uso: ${sistemaStatus ? 'AVANÇADO ✅' : 'BÁSICO ⚠️'}\n`;
    relatorio += `• Versão: ${versaoSistema}\n`;
    relatorio += `• Função extrairDadosAvancado: ${typeof extrairDadosAvancado !== 'undefined' ? 'DISPONÍVEL ✅' : 'NÃO ENCONTRADA ❌'}\n`;
    relatorio += `• Função processarTextoImportacao: ${typeof processarTextoImportacao !== 'undefined' ? 'DISPONÍVEL ✅' : 'NÃO ENCONTRADA ❌'}\n`;
    relatorio += `• Backend de cidades: ${typeof consultarCidadesEstadosBackend !== 'undefined' ? 'DISPONÍVEL ✅' : 'NÃO ENCONTRADA ❌'}\n\n`;
    
    if (sistemaStatus && versaoSistema.includes('parser-inteligente')) {
        relatorio += `✅ SISTEMA FUNCIONANDO CORRETAMENTE!\n`;
        relatorio += `O Parser Inteligente v3.0 está ativo e deve processar ~18 campos.\n\n`;
        relatorio += `💡 Para testar: clique em "IMPORTAR → TEXTO SIMPLES"\n`;
        relatorio += `Cole o texto e veja se processa corretamente todos os campos.`;
    } else {
        relatorio += `⚠️ PROBLEMA DETECTADO!\n`;
        relatorio += `Sistema avançado não está disponível (só ~5 campos).\n\n`;
        relatorio += `🔧 SOLUÇÃO:\n`;
        relatorio += `1. Recarregue a página (F5)\n`;
        relatorio += `2. Verifique o console (F12) para erros\n`;
        relatorio += `3. Se persistir, contate o suporte`;
    }
    
    alert(relatorio);
    debug.log('📋 [DIAGNÓSTICO] Relatório:', relatorio);
    
    return {
        encontrados,
        preenchidos,
        total: camposEsperados.length,
        sistemaAvancado: sistemaStatus,
        versao: versaoSistema
    };
};

debug.log('🔧 [INTEGRAÇÃO] Módulo de integração forçada carregado!'); 
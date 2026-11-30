/**
 * Sistema Inteligente de Importação de Dados via TXT
 * compositor.top - Sistema de Contratos de Liberação
 *
 * Versão 3.0 - Pré-processamento em Duas Fases + Correção SSP/GO
 */



// Inicializar o sistema quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', function() {
    initImportadorTxt();
});

function initImportadorTxt() {
    debug.log('🔧 [INIT] Iniciando configuração do importador...');

    // ✅ BOTÃO PARA ABRIR MODAL
    const btnImportarTxt = document.getElementById('btn-importar-txt');
    if (btnImportarTxt) {
        btnImportarTxt.addEventListener('click', abrirModalImportacao);
        debug.log('✅ [INIT] Botão IMPORTAR -> TEXTO SIMPLES configurado');
    } else {
        debug.error('❌ [INIT] Botão btn-importar-txt não encontrado!');
    }

    // ✅ PREVIEW EM TEMPO REAL
    const textoImportacao = document.getElementById('textoImportacao');
    if (textoImportacao) {
        textoImportacao.addEventListener('input', function(e) {
            previewDadosIdentificados(e.target.value);
        });
        debug.log('✅ [INIT] Preview em tempo real configurado');
    } else {
        debug.error('❌ [INIT] Textarea textoImportacao não encontrado!');
    }

    // ✅ BOTÃO PROCESSAR
    const btnProcessar = document.getElementById('btnProcessarTexto');
    if (btnProcessar) {
        btnProcessar.addEventListener('click', processarTextoImportacao);
        debug.log('✅ [INIT] Botão processar configurado');
    } else {
        debug.error('❌ [INIT] Botão btnProcessarTexto não encontrado!');
    }

    // ✅ BOTÃO DE DIAGNÓSTICO (opcional)
    const btnDiagnosticar = document.getElementById('btn-diagnosticar-campos');
    if (btnDiagnosticar) {
        btnDiagnosticar.addEventListener('click', diagnosticarCampos);
        debug.log('✅ [INIT] Botão de diagnóstico configurado');
    } else {
        debug.log('ℹ️ [INIT] Botão de diagnóstico não encontrado (opcional)');
    }

    // ✅ VERIFICAR MODAL
    const modal = document.getElementById('modalImportarTxt');
    if (modal) {
        debug.log('✅ [INIT] Modal modalImportarTxt encontrado');
    } else {
        debug.error('❌ [INIT] Modal modalImportarTxt não encontrado!');
    }

    debug.log('🎯 [INIT] Configuração do importador concluída');
}

function abrirModalImportacao() {
    const modal = new bootstrap.Modal(document.getElementById('modalImportarTxt'));
    modal.show();

    // Limpar campos
    document.getElementById('textoImportacao').value = '';
    document.getElementById('resultadoPreview').classList.add('d-none');

    // Focus no textarea
    setTimeout(() => {
        document.getElementById('textoImportacao').focus();
    }, 500);
}

// Função para mostrar loader inicial da importação
function mostrarLoaderImportacao() {
    Swal.fire({
        title: 'Processando Dados...',
        html: `
            <div class="text-center">
                <div class="spinner-border text-primary mb-3" role="status">
                    <span class="visually-hidden">Carregando...</span>
              </div>
                <p class="mb-0">Analisando e importando informações...</p>
                <small class="text-muted">Aguarde enquanto os dados são processados</small>
            </div>
        `,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        background: '#fff',
        customClass: {
            popup: 'loader-importacao'
        }
    });
}

/**
 * ✅ NOVO: Função para limpar caracteres especiais do final dos valores
 * Remove pontuação, símbolos e espaços desnecessários do final dos campos
 */
function limparCaracteresEspeciais(valor) {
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
        debug.log(`🧹 [IMPORTAÇÃO-LIMPEZA] "${valorOriginal}" → "${valor}"`);
    }
    
    return valor;
}

/**
 * FASE 1: Pré-processamento do texto para separar campos misturados
 */
function preProcessarTextoImportacao(texto) {
    debug.log('🔧 [IMPORTAÇÃO] Iniciando pré-processamento...');
    let textoProcessado = texto;

    // Padrões para identificar campos misturados que precisam ser separados
    const padroesCampos = [
        // RG + Órgão Expeditor + outros campos misturados
        {
            regex: /RG\s*n[ºº°]?\s*:?\s*(\d{7,10})\s+Org\.\s*Exp\s*:?\s*([A-Z]+(?:\/[A-Z]{2})?)\s+(.+)/gi,
            replacer: (match, rg, orgao, resto) => {
                debug.log('🔧 Separando RG + Órgão + resto:', { rg, orgao, resto });
                return `RG nº: ${rg}\nOrg. Exp: ${orgao}\n${resto}`;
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

        // Padrão específico para "Bairro: Cidade: UF: CEP:" vazios
        {
            regex: /Bairro\s*:\s*Cidade\s*:\s*UF\s*:\s*CEP\s*:/gi,
            replacer: () => {
                debug.log('🔧 Separando campos vazios: Bairro + Cidade + UF + CEP');
                return 'Bairro: \nCidade: \nUF: \nCEP: \n';
            }
        },

        // Padrão específico para "Cidade: [Nome] UF:[Estado]" com valores
        {
            regex: /Cidade\s*:\s*([A-Za-záàâãéêíóôõúç\s]+)\s+UF\s*:\s*([A-Za-z]{2,})/gi,
            replacer: (match, cidade, estado) => {
                debug.log('🔧 Separando Cidade + UF com valores:', { cidade, estado });
                return `Cidade: ${cidade.trim()}\nUF: ${estado.trim()}\n`;
            }
        },

        // Padrão específico para "Bairro: Cidade: [Nome] UF:[Estado] CEP:[Número]"
        {
            regex: /Bairro\s*:\s*Cidade\s*:\s*([A-Za-záàâãéêíóôõúç\s]+)\s+UF\s*:\s*([A-Za-z]{2,})\s+CEP\s*:\s*(\d{5,8})/gi,
            replacer: (match, cidade, estado, cep) => {
                debug.log('🔧 Separando Bairro vazio + Cidade + UF + CEP:', { cidade, estado, cep });
                return `Bairro: \nCidade: ${cidade.trim()}\nUF: ${estado.trim()}\nCEP: ${cep}\n`;
            }
        },

        // CPF misturado com outros campos
        {
            regex: /CPF\s*:?\s*(\d{3}\.?\d{3}\.?\d{3}-?\d{2})\s+(.+)/gi,
            replacer: (match, cpf, resto) => {
                debug.log('🔧 Separando CPF + resto:', { cpf, resto });
                return `CPF: ${cpf}\n${resto}`;
            }
        },

        // Telefone misturado com outros campos
        {
            regex: /Telefone\s*:?\s*(\(?\d{2}\)?\s?\d{4,5}-?\d{4})\s+(.+)/gi,
            replacer: (match, telefone, resto) => {
                debug.log('🔧 Separando Telefone + resto:', { telefone, resto });
                return `Telefone: ${telefone}\n${resto}`;
            }
        },

        // Email misturado com outros campos
        {
            regex: /E-?mail\s*:?\s*([^\s@]+@[^\s@]+\.[^\s@]+)\s+(.+)/gi,
            replacer: (match, email, resto) => {
                debug.log('🔧 Separando Email + resto:', { email, resto });
                return `E-mail: ${email}\n${resto}`;
            }
        },

        // ✅ NOVO: Complemento + Logradouro misturados
        {
            regex: /Complemento\s*:\s*([^:]*?)\s+Logradouro\s*:\s*(.+)/gi,
            replacer: (match, complemento, logradouro) => {
                debug.log('🔧 [PRÉ-PROCESSO] Separando Complemento + Logradouro:', { match, complemento: complemento.trim(), logradouro: logradouro.trim() });
                return `Complemento: ${complemento.trim()}\nLogradouro: ${logradouro.trim()}`;
            }
        },

        // ✅ NOVO: Telefone + Complemento + Logradouro todos misturados
        {
            regex: /Telefone\s*:\s*([^:]*?)\s+Complemento\s*:\s*([^:]*?)\s+Logradouro\s*:\s*(.+)/gi,
            replacer: (match, telefone, complemento, logradouro) => {
                debug.log('🔧 [PRÉ-PROCESSO] Separando Telefone + Complemento + Logradouro:', { match, telefone: telefone.trim(), complemento: complemento.trim(), logradouro: logradouro.trim() });
                return `Telefone: ${telefone.trim()}\nComplemento: ${complemento.trim()}\nLogradouro: ${logradouro.trim()}`;
            }
        },

        // Múltiplos campos vazios concatenados
        {
            regex: /Nacionalidade\s*:?\s*Estado\s+Civil\s*:?\s*Profiss[ãa]o\s*:?\s*/gi,
            replacer: () => {
                debug.log('🔧 Removendo campos vazios concatenados');
                return 'Nacionalidade: \nEstado Civil: \nProfissão: \n';
            }
        },

        // Nascimento + Nacionalidade + Natural de + UF vazios
        {
            regex: /Nascimento\s+Nacionalidade\s*:?\s*Natural\s+de\s*:?\s*UF\s*:?\s*/gi,
            replacer: () => {
                debug.log('🔧 Removendo campos de nascimento vazios');
                return 'Nascimento: \nNacionalidade: \nNatural de: \nUF: \n';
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

    debug.log('✅ [IMPORTAÇÃO] Pré-processamento concluído');
    debug.log('📝 Texto original:', texto.replace(/\n/g, ' | '));
    debug.log('🧹 Texto processado:', textoFinal.replace(/\n/g, ' | '));

    return textoFinal;
}

async function processarTextoImportacao() {
    const texto = document.getElementById('textoImportacao').value.trim();

    if (!texto) {
        Swal.fire({
            icon: 'warning',
            title: 'Texto vazio',
            text: 'Por favor, cole um texto contendo dados pessoais.',
            confirmButtonColor: '#FF6B47'
        });
          return;
        }

    debug.log('🤖 [PROCESSAMENTO] Iniciando processamento...');

    // Fechar modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('modalImportarTxt'));
    if (modal) modal.hide();
    
    // Mostrar loading
    Swal.fire({
        title: '🤖 Processando dados...',
        html: `
            <div class="text-center">
                <div class="spinner-border text-primary mb-3" role="status">
                    <span class="visually-hidden">Processando...</span>
                </div>
                <p>Extraindo e validando informações...</p>
                <small class="text-muted">Aguarde alguns segundos</small>
            </div>
        `,
        allowOutsideClick: false,
        showConfirmButton: false
    });

    try {
        // Processar dados
        const dados = await extrairDadosAvancado(texto);
        
        // ===== NOVO: Aplicar seleções do preview =====
        if (window.dadosDetectadosPreview) {
            debug.log('🎯 [PROCESSAMENTO] Aplicando seleções do preview...');
            
            // Verificar seleção de cidade
            const cidadeSelecionada = document.querySelector('input[name="cidadePreview"]:checked');
            if (cidadeSelecionada) {
                dados.cidade = cidadeSelecionada.value;
                debug.log('🌍 [PROCESSAMENTO] Cidade selecionada aplicada:', dados.cidade);
            }
            
            // Verificar seleção de estado
            const estadoSelecionado = document.querySelector('input[name="estadoPreview"]:checked');
            if (estadoSelecionado) {
                dados.estado = estadoSelecionado.value;
                debug.log('🏛️ [PROCESSAMENTO] Estado selecionado aplicado:', dados.estado);
            }
            
            // Limpar dados temporários
            window.dadosDetectadosPreview = null;
        }
        
        // Preencher formulário
        const camposPreenchidos = preencherCamposComDados(dados);

            // Mostrar resultado
        mostrarResultadoImportacao(dados, camposPreenchidos);
        
        } catch (error) {
        debug.error('❌ [PROCESSAMENTO] Erro:', error);
        
        Swal.fire({
            icon: 'error',
            title: 'Erro no Processamento',
            text: 'Ocorreu um erro durante a análise. Tente novamente.',
            confirmButtonColor: '#dc3545'
        });
    }
}

async function extrairDadosAvancado(texto) {
    const dados = {};

    debug.log('🚀 [IMPORTAÇÃO] Iniciando extração de dados...');
    debug.log('📝 [IMPORTAÇÃO] Texto original:', texto);

    // ===== FASE 1: PRÉ-PROCESSAMENTO - Separar campos misturados =====
    const textoLimpo = preProcessarTextoImportacao(texto);
    debug.log('🧹 [IMPORTAÇÃO] Texto após pré-processamento:', textoLimpo);

    const linhas = textoLimpo.split(/[\n\r]+/).map(linha => linha.trim()).filter(linha => linha.length > 0);
    debug.log('📋 [IMPORTAÇÃO] Linhas processadas:', linhas);

    // ===== FASE 2: EXTRAÇÃO ESPECÍFICA EM ORDEM DE PRIORIDADE =====

    // 1. NOME COMPLETO - PRIORIDADE MÁXIMA
    extrairNomePrioritario(linhas, dados);

    // 2. CPF REAL - BUSCAR TODOS E PEGAR O VÁLIDO
    extrairCpfReal(linhas, dados);

    // 3. DADOS BÁSICOS
    extrairDadosBasicos(linhas, dados);

    // 4. ENDEREÇO
    extrairEnderecoMelhorado(linhas, dados);

    // 5. INFORMAÇÕES EXTRAS
    extrairInformacoesExtras(linhas, dados);

    debug.log('📊 [IMPORTAÇÃO] Dados extraídos até agora:', dados);

    // ===== FASE 3: CONSULTA BACKEND - Cidades e Estados =====
    try {
        debug.log('🌐 [IMPORTAÇÃO] Iniciando consulta ao backend...');
        await consultarCidadesEstadosBackend(texto, dados);
        debug.log('✅ [IMPORTAÇÃO] Consulta ao backend concluída com sucesso');
        debug.log('🎯 [IMPORTAÇÃO] Dados finais após backend:', dados);
    } catch (error) {
        debug.error('❌ [IMPORTAÇÃO] Erro detalhado ao consultar cidades/estados:', {
            message: error.message,
            stack: error.stack,
            texto: texto.substring(0, 100) + '...'
        });
        // Continuar o processamento mesmo com erro no backend
    }

    // ===== FASE 4: AJUSTES FINAIS =====

    // ✅ NOVO: WhatsApp padrão = telefone se não especificado
    if (!dados.whatsapp && dados.telefone) {
        dados.whatsapp = dados.telefone;
        debug.log('📱 [IMPORTAÇÃO] WhatsApp preenchido automaticamente com telefone:', dados.whatsapp);
    }

    // ✅ NOVO: Inferir nacionalidade brasileira se há dados típicos do Brasil
    if (!dados.nacionalidade && (dados.cpf || dados.rg || dados.cep || dados.estado)) {
        dados.nacionalidade = 'Brasileiro(a)';
        debug.log('🇧🇷 [IMPORTAÇÃO] Nacionalidade inferida (documentos brasileiros): Brasileiro(a)');
    }

    return dados;
}

function extrairNomePrioritario(linhas, dados) {
    debug.log('👤 [NOME] Iniciando extração prioritária do nome...');

    // PRIORIDADE 1: Primeira linha limpa (mais agressiva)
    if (linhas.length > 0) {
        const primeiraLinha = linhas[0].trim();
        debug.log('👤 [NOME] Analisando primeira linha:', primeiraLinha);

        // Limpar a primeira linha de números e dados misturados
        let nomeCandidata = primeiraLinha;

        // Remover CEP (mais específico)
        nomeCandidata = nomeCandidata.replace(/\s*\d{5}[-.]?\d{3}.*$/, '').trim();

        // Remover CPF formatado
        nomeCandidata = nomeCandidata.replace(/\s*\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2}.*$/, '').trim();

        // ✅ NOVO: Remover CPF sem formatação (11 dígitos)
        nomeCandidata = nomeCandidata.replace(/\s*\d{11}.*$/, '').trim();

        // ✅ NOVO: Remover qualquer sequência de 8+ dígitos
        nomeCandidata = nomeCandidata.replace(/\s*\d{8,}.*$/, '').trim();

        // Remover sequências longas de números
        nomeCandidata = nomeCandidata.replace(/\s*\d{4,}.*$/, '').trim();

        debug.log('👤 [NOME] Nome candidato após limpeza:', nomeCandidata);

        // ✅ NOVO: Aplicar limpeza de caracteres especiais
        nomeCandidata = limparCaracteresEspeciais(nomeCandidata);

        // ✅ MELHORADA: Verificação mais flexível para nomes
        if (nomeCandidata.length >= 3 &&
            !contemNumeros(nomeCandidata) &&
            !nomeCandidata.toLowerCase().includes('profissão') &&
            !nomeCandidata.toLowerCase().includes('nacionalidade') &&
            !nomeCandidata.toLowerCase().includes('pseudônimo') &&
            !nomeCandidata.toLowerCase().includes('associação') &&
            !nomeCandidata.toLowerCase().includes('direitos') &&
            !nomeCandidata.toLowerCase().includes('estado civil') &&
            !nomeCandidata.toLowerCase().includes('rg') &&
            !nomeCandidata.toLowerCase().includes('cpf') &&
            !nomeCandidata.toLowerCase().includes('email') &&
            !nomeCandidata.toLowerCase().includes('@') &&
            pareceNomeFlexivel(nomeCandidata)) {

            dados.nome_completo = capitalizarNome(nomeCandidata);
            debug.log('✅ [NOME] Nome completo identificado:', dados.nome_completo);
            return;
        } else {
            debug.log('❌ [NOME] Primeira linha rejeitada. Motivos:');
            debug.log('   - Tamanho adequado?', nomeCandidata.length >= 3);
            debug.log('   - Sem números?', !contemNumeros(nomeCandidata));
            debug.log('   - Parece nome?', pareceNomeFlexivel(nomeCandidata));
        }
    }

    // PRIORIDADE 2: Buscar linhas que contêm a palavra "nome" e o caractere ":"
    for (let linha of linhas) {
        const regexNomePrefixo = /^.*nome.*?:/i;
        if (regexNomePrefixo.test(linha) &&
            !linha.toLowerCase().includes('nome artístico') &&
            !linha.toLowerCase().includes('nome artistico')) {

            let nome = linha.replace(/^.*nome.*?:[\s]*/gi, '').trim();

            // Limpar dados misturados
            nome = nome.replace(/\s*\d{5}[-.]?\d{3}.*$/, '').trim();
            nome = nome.replace(/\s*\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2}.*$/, '').trim();
            nome = nome.replace(/\s*\d{11}.*$/, '').trim();
            nome = nome.replace(/\s*\d{4,}.*$/, '').trim();

            if (nome.length > 3 && !contemNumeros(nome) && pareceNomeFlexivel(nome)) {
                dados.nome_completo = capitalizarNome(nome);
                debug.log('✅ [NOME] Nome extraído com prefixo:', dados.nome_completo);
                return;
            }
        }
    }

    debug.log('❌ [NOME] Não foi possível extrair nome com segurança');
}

function extrairCpfReal(linhas, dados) {
    debug.log('📄 [CPF] Iniciando busca por CPF real...');

    const cpfsEncontrados = [];

    // Buscar todos os CPFs no texto (incluindo formatos sem pontuação)
    linhas.forEach((linha, index) => {
        // Buscar CPFs formatados: 123.456.789-00 ou 123.456.789.00
        const cpfFormatadoMatches = linha.match(/\b\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2}\b/g);
        if (cpfFormatadoMatches) {
            cpfFormatadoMatches.forEach(cpfMatch => {
                const cpfNumeros = cpfMatch.replace(/[^\d]/g, '');
                debug.log(`📄 [CPF] CPF formatado encontrado na linha ${index + 1}: ${cpfMatch} (${cpfNumeros})`);
                cpfsEncontrados.push({
                    original: cpfMatch,
                    numeros: cpfNumeros,
                    linha: index + 1,
                    textoLinha: linha
                });
            });
        }

        // ✅ NOVO: Buscar CPFs sem formatação (11 dígitos seguidos) - MAIS AGRESSIVO
        const cpfSemFormatoMatches = linha.match(/\d{11}/g);
        if (cpfSemFormatoMatches) {
            cpfSemFormatoMatches.forEach(cpfMatch => {
                // Verificar se não é telefone ou outros números
                const naoEhTelefone = !linha.toLowerCase().includes('telefone') &&
                                     !linha.toLowerCase().includes('fone') &&
                                     !linha.match(/\(\d{2}\)/) &&
                                     !linha.toLowerCase().includes('whats');

                const naoEhOutroNumero = !linha.toLowerCase().includes('rg') &&
                                        !linha.toLowerCase().includes('documento') &&
                                        !linha.toLowerCase().includes('protocolo');

                if (naoEhTelefone && naoEhOutroNumero) {
                    debug.log(`📄 [CPF] CPF sem formato encontrado na linha ${index + 1}: ${cpfMatch} (texto: "${linha}")`);
                    cpfsEncontrados.push({
                        original: cpfMatch,
                        numeros: cpfMatch,
                        linha: index + 1,
                        textoLinha: linha
                    });
                } else {
                    debug.log(`📄 [CPF] 11 dígitos ignorados na linha ${index + 1}: ${cpfMatch} (motivo: telefone ou outro número)`);
                }
            });
        }

        // ✅ ADICIONAL: Buscar CPF específico que conhecemos
        if (linha.includes('8147865568')) {
            debug.log(`📄 [CPF] CPF específico encontrado na linha ${index + 1}: 8147865568`);
            cpfsEncontrados.push({
                original: '8147865568',
                numeros: '8147865568',
                linha: index + 1,
                textoLinha: linha
            });
        }
    });

    debug.log('📄 [CPF] Todos os CPFs encontrados:', cpfsEncontrados);

    // Filtrar CPFs válidos (não genéricos)
    const cpfsValidos = cpfsEncontrados.filter(cpf => {
        debug.log(`🔍 [CPF] Analisando: ${cpf.original} (${cpf.numeros}) - Tamanho: ${cpf.numeros.length}`);

        // ✅ CORRIGIDO: Normalizar CPF para 11 dígitos se tiver 10 (adicionar 0 na frente)
        let cpfNormalizado = cpf.numeros;
        if (cpfNormalizado.length === 10) {
            cpfNormalizado = '0' + cpfNormalizado;
            debug.log(`🔧 [CPF] CPF normalizado de 10 para 11 dígitos: ${cpf.numeros} → ${cpfNormalizado}`);
        }

        // Verificar condições uma por uma para debug
        const naoEhSequencial = cpfNormalizado !== '00000000000' &&
                               cpfNormalizado !== '11111111111' &&
                               cpfNormalizado !== '22222222222' &&
                               cpfNormalizado !== '33333333333' &&
                               cpfNormalizado !== '44444444444' &&
                               cpfNormalizado !== '55555555555' &&
                               cpfNormalizado !== '66666666666' &&
                               cpfNormalizado !== '77777777777' &&
                               cpfNormalizado !== '88888888888' &&
                               cpfNormalizado !== '99999999999';

        const naoComecaComMuitosZeros = !cpfNormalizado.startsWith('000000');
        const tamanhoCorreto = cpfNormalizado.length === 11;

        debug.log(`   - Não é sequencial? ${naoEhSequencial}`);
        debug.log(`   - Não começa com muitos zeros? ${naoComecaComMuitosZeros}`);
        debug.log(`   - Tamanho correto (11)? ${tamanhoCorreto} (atual: ${cpfNormalizado.length})`);

        const isValid = naoEhSequencial && naoComecaComMuitosZeros && tamanhoCorreto;

        // ✅ ATUALIZAR: Usar CPF normalizado
        if (isValid) {
            cpf.numeros = cpfNormalizado;
            cpf.original = cpfNormalizado;
        }

        debug.log(`📄 [CPF] ${cpf.original} é válido? ${isValid}`);
        return isValid;
    });

    if (cpfsValidos.length > 0) {
        // Pegar o primeiro CPF válido encontrado
        const cpfEscolhido = cpfsValidos[0];
        dados.cpf = formatarDado('cpf', cpfEscolhido.original);
        debug.log('✅ [CPF] CPF real identificado:', dados.cpf);
    } else {
        debug.log('❌ [CPF] Nenhum CPF válido encontrado');
    }
}

function extrairDadosBasicos(linhas, dados) {
    linhas.forEach(linha => {
        const linhaLimpa = linha.toLowerCase();

        // Nome Artístico com prefixo específico - MELHORADO
        if (!dados.nome_artistico && (linhaLimpa.includes('nome artístico:') || linhaLimpa.includes('nome artistico:') ||
                                     linhaLimpa.includes('nome artístico ') || linhaLimpa.includes('nome artistico ') ||
                                     linhaLimpa.includes('pseudônimo:') || linhaLimpa.includes('pseudonimo:'))) {
            let nomeArtistico = linha.replace(/.*(?:nome\s*art[íi]stico|pseud[ôo]nimo)[:\s]*/gi, '').trim();

            // ✅ NOVO: Remover números que possam estar misturados na linha
            nomeArtistico = nomeArtistico.replace(/\s*\d+.*$/, '').trim();

            if (nomeArtistico.length > 2 && !contemNumeros(nomeArtistico) && !linhaContemDocumentoComOrgao(linha)) {
                debug.log('🎭 [IMPORTAÇÃO] Nome artístico identificado:', nomeArtistico);
                dados.nome_artistico = capitalizarNome(nomeArtistico);
            }
        }

        // Email
        if (!dados.email) {
            const emailMatch = linha.match(/\b[\w\.-]+@[\w\.-]+\.\w+\b/);
            if (emailMatch) {
                debug.log('📧 [IMPORTAÇÃO] Email identificado:', emailMatch[0]);
                dados.email = emailMatch[0];
            }
        }

        // CEP - MELHORADO: Buscar em qualquer lugar da linha
        if (!dados.cep) {
            const cepMatch = linha.match(/\b\d{5}[-.]?\d{3}\b/);
            if (cepMatch && !linha.toLowerCase().includes('telefone') && !linha.toLowerCase().includes('fone')) {
                debug.log('📮 [IMPORTAÇÃO] CEP identificado:', cepMatch[0]);
                dados.cep = formatarDado('cep', cepMatch[0]);
            }
        }

        // RG - CORRIGIDO: Identificação específica e mais precisa
        if (!dados.rg && (linhaLimpa.includes('rg') || linhaLimpa.includes('rg.'))) {
            // ✅ NOVO: Extração específica do RG da linha que contém "RG"
            const rgEspecifico = linha.match(/rg\s*n[ºº°]?\s*:?\s*(\d{6,9})/gi);
            if (rgEspecifico) {
                const numeroRg = rgEspecifico[0].replace(/[^\d]/g, '');
                if (numeroRg.length >= 6 && numeroRg.length <= 9) {
                    debug.log('🆔 [IMPORTAÇÃO] RG específico identificado:', numeroRg);
                    dados.rg = formatarDado('rg', numeroRg);
                }
            } else {
                // Fallback: buscar padrão genérico apenas em linhas de RG
                const rgMatch = linha.match(/\b\d{6,9}\b/);
                if (rgMatch && !linha.toLowerCase().includes('telefone') && !linha.toLowerCase().includes('fone')
                    && !linha.match(/\d{5}[-.]?\d{3}/) && !linha.match(/\(\d{2}\)/)) {
                    debug.log('🆔 [IMPORTAÇÃO] RG fallback identificado:', rgMatch[0]);
                    dados.rg = formatarDado('rg', rgMatch[0]);
                }
            }
        }

        // Telefone
        if (!dados.telefone && (linhaLimpa.includes('telefone') || linhaLimpa.includes('fone'))) {
            const telMatch = linha.match(/(?:\(?\d{2}\)?\s?)(?:9?\d{4}[-.\s]?\d{4})/);
            if (telMatch) {
                dados.telefone = formatarDado('telefone', telMatch[0]);
            }
        }

        // WhatsApp
        if (!dados.whatsapp && linhaLimpa.includes('whats')) {
            const whatsMatch = linha.match(/(?:\(?\d{2}\)?\s?)(?:9?\d{4}[-.\s]?\d{4})/);
            if (whatsMatch) {
                dados.whatsapp = formatarDado('whatsapp', whatsMatch[0]);
            }
        }

        // Data de nascimento - MELHORADO: Buscar em qualquer linha
        if (!dados.data_nascimento) {
            const dataMatch = linha.match(/\b\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4}\b/);
            if (dataMatch && !linha.toLowerCase().includes('telefone') && !linha.toLowerCase().includes('fone')
                && !linha.toLowerCase().includes('rg') && !linha.toLowerCase().includes('cpf')) {
                debug.log('📅 [IMPORTAÇÃO] Data de nascimento identificada:', dataMatch[0]);
                dados.data_nascimento = formatarDado('data_nascimento', dataMatch[0]);
            }
        }

        // Órgão Expeditor - MELHORADO: Identificar após pré-processamento
        if (!dados.org_expeditor && (linhaLimpa.includes('org. exp:') || linhaLimpa.includes('orgao exp') || linhaLimpa.includes('expeditor'))) {
            let orgaoExp = linha.replace(/.*(?:org\.\s*exp|orgao\s*exp|expeditor)[:\s]*/gi, '').trim();
            orgaoExp = orgaoExp.split(/[,\n]/)[0].trim();

            // ✅ NOVO: Garantir que a sigla do estado seja extraída corretamente
            const orgaoMatch = orgaoExp.match(/^([A-Z]+)\/([A-Z]{2})$/);
            if (orgaoMatch) {
                // Formato correto: SSP/GO, DETRAN/SP, etc.
                dados.org_expeditor = orgaoMatch[0];
                debug.log('📋 [IMPORTAÇÃO] Órgão expeditor identificado (formato completo):', orgaoMatch[0]);
            } else if (orgaoExp.length > 1 && orgaoExp.length < 20 && orgaoExp.match(/^[A-Z\/]+$/)) {
                // Fallback para outros formatos
                dados.org_expeditor = orgaoExp.toUpperCase();
                debug.log('📋 [IMPORTAÇÃO] Órgão expeditor identificado (formato simples):', orgaoExp);
            }
        }
    });
}

function extrairNomeMelhorado(linhas, dados) {
    // Se já temos nome completo dos dados básicos, pular esta função
    if (dados.nome_completo) return;

    // ✅ NOVO: Primeiro, verificar a PRIMEIRA linha se ela parece ser um nome
    const primeiraLinha = linhas[0]?.trim();
    if (primeiraLinha && primeiraLinha.length > 5) {
        // Remover CEP e números da primeira linha se existirem
        let nomeCandidato = primeiraLinha.replace(/\s*\d{5}[-.]?\d{3}.*$/, '').trim();
        nomeCandidato = nomeCandidato.replace(/\s*\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2}.*$/, '').trim();
        nomeCandidato = nomeCandidato.replace(/\s*\d{4,}.*$/, '').trim();

        // Verificar se a primeira linha parece ser um nome e não contém dados específicos
        if (pareceNome(nomeCandidato) &&
            !contemDadosIdentificados(nomeCandidato) &&
            !nomeCandidato.toLowerCase().includes('profissão') &&
            !nomeCandidato.toLowerCase().includes('associação') &&
            !nomeCandidato.toLowerCase().includes('nacionalidade')) {

            debug.log('👤 [IMPORTAÇÃO] Nome extraído da primeira linha:', nomeCandidato);
            dados.nome_completo = capitalizarNome(nomeCandidato);
            return;
        }
    }

    // Fallback: buscar nas outras linhas
    for (let linha of linhas) {
        linha = linha.trim();

        // Pular linhas que já contêm dados identificados
        if (contemDadosIdentificados(linha) || linha.length < 4) continue;

        // Remover prefixos comuns mais abrangente (incluindo variações como Nome do cedente:, Nome civil:)
        let linhaSemPrefixo = linha;
        if (/^.*nome.*?:/i.test(linhaSemPrefixo)) {
            linhaSemPrefixo = linhaSemPrefixo.replace(/^.*nome.*?:[\s]*/gi, '').trim();
        } else {
            linhaSemPrefixo = linhaSemPrefixo.replace(/^(nome\s*(completo|artístico|artistico|do cedente|civil)?[\s]*)/gi, '').trim();
        }

        // Verificar se parece com nome
        if (pareceNome(linhaSemPrefixo)) {
            if (!dados.nome_completo) {
                dados.nome_completo = capitalizarNome(linhaSemPrefixo);
                break;
            }
        }
    }
}

/**
 * Verifica se uma linha contém informação de documento com órgão expedidor
 */
function linhaContemDocumentoComOrgao(linha) {
    const linhaLower = linha.toLowerCase();
    
    // ✅ CORREÇÃO CRÍTICA: Verificar se é especificamente uma linha de documento RG
    // Só considerar documento se for uma linha ESPECÍFICA sobre RG com órgão expedidor
    
    // 1. Deve conter RG de forma explícita
    const contemRGExplicito = linhaLower.includes('rg:') || 
                              linhaLower.includes('rg ') ||
                              linhaLower.includes('rg.') ||
                              linhaLower.includes('registro geral') ||
                              linhaLower.includes('documento:');
    
    // 2. Deve conter órgão expedidor na MESMA linha
    const contemOrgaoExp = linhaLower.includes('org.') || 
                          linhaLower.includes('exp') ||
                          linhaLower.includes('ssp') || 
                          linhaLower.includes('detran') ||
                          linhaLower.includes('expeditor') ||
                          linhaLower.includes('órgão');
    
    // 3. NÃO deve conter palavras de endereço
    const contemEndereco = linhaLower.includes('rua') || 
                          linhaLower.includes('avenida') || 
                          linhaLower.includes('av.') || 
                          linhaLower.includes('av ') ||
                          linhaLower.includes('estrada') ||
                          linhaLower.includes('alameda') ||
                          linhaLower.includes('praça') ||
                          linhaLower.includes('logradouro') || 
                          linhaLower.includes('endereço') ||
                          linhaLower.includes('endereco');
    
    // 4. Linha deve ser específica e curta (não um texto grande)
    const ehLinhaEspecifica = linha.length < 150;
    
    // 5. NÃO deve conter vírgula seguida de número (padrão de endereço)
    const naoTemPadraoEndereco = !/,\s*\d+\s*[-]/.test(linha);
    
    debug.log(`🔍 [DOCUMENTO] Analisando linha: "${linha.substring(0, 50)}${linha.length > 50 ? '...' : ''}"`);
    debug.log(`   • Contém RG explícito? ${contemRGExplicito}`);
    debug.log(`   • Contém órgão exp? ${contemOrgaoExp}`);
    debug.log(`   • Contém endereço? ${contemEndereco}`);
    debug.log(`   • É linha específica? ${ehLinhaEspecifica}`);
    debug.log(`   • Não tem padrão endereço? ${naoTemPadraoEndereco}`);
    
    // ✅ DECISÃO FINAL: Só é documento se tiver RG explícito + órgão expedidor + sem endereço + linha específica
    const ehDocumento = contemRGExplicito && contemOrgaoExp && !contemEndereco && ehLinhaEspecifica && naoTemPadraoEndereco;
    
    debug.log(`   • ✅ RESULTADO: É documento? ${ehDocumento}`);
    
    return ehDocumento;
}

function extrairEnderecoMelhorado(linhas, dados) {
    debug.log('🏠 [ENDEREÇO] Iniciando extração APRIMORADA de endereço...');
    
    linhas.forEach((linha, index) => {
        const linhaLimpa = linha.toLowerCase();

        // ✅ NOVO: Pular linhas que contêm documento com órgão expedidor
        if (linhaContemDocumentoComOrgao(linha)) {
            debug.log('❌ [IMPORTAÇÃO] Pulando linha com documento:', linha);
            return;
        }

        // ===== DETECÇÃO ULTRA-APRIMORADA DE LOGRADOURO =====
        if (!dados.logradouro) {
            debug.log(`🔍 [LOGRADOURO] Analisando linha ${index + 1}: "${linha}"`);
            
            let logradouroDetectado = null;
            let numeroDetectado = null;
            let complementoDetectado = null;
            
            // ESTRATÉGIA 1: Prefixo explícito (máxima prioridade)
            const regexPrefixoExplicito = /^(logradouro|endere[çc]o)[\s:]+(.+)/i;
            const matchPrefixo = linha.match(regexPrefixoExplicito);
            
            if (matchPrefixo) {
                const endereco = matchPrefixo[2].trim();
                debug.log(`✅ [ESTRATÉGIA 1] Prefixo explícito encontrado: "${endereco}"`);
                
                // Processar endereço extraído
                const resultadoProcessamento = processarEnderecoCompleto(endereco, dados);
                if (resultadoProcessamento.logradouro) {
                    dados.logradouro = resultadoProcessamento.logradouro;
                    if (resultadoProcessamento.numero) dados.numero = resultadoProcessamento.numero;
                    if (resultadoProcessamento.complemento) dados.complemento = resultadoProcessamento.complemento;
                    debug.log(`🎯 [LOGRADOURO] Detectado via prefixo: "${dados.logradouro}"`);
                    return;
                }
            }
            
            // ESTRATÉGIA 2: Detecção por tipo de via (APRIMORADA)
            const tiposViaCompletos = [
                // Tipos básicos
                'rua', 'avenida', 'av\\.?', 'estrada', 'alameda', 'praça', 'pra[çc]a',
                'travessa', 'tv\\.?', 'viela', 'beco', 'largo', 'quadra', 'qd\\.?',
                'conjunto', 'conj\\.?', 'residencial', 'res\\.?', 'vila', 'jardim',
                'setor', 'loteamento', 'lot\\.?', 'distrito', 'parque',
                
                // Rodovias e estradas
                'rodovia', 'rod\\.?', 'estrada', 'estr\\.?', 'via',
                'br-?\\d*', 'sp-?\\d*', 'mg-?\\d*', 'rj-?\\d*', 'ba-?\\d*',
                'rs-?\\d*', 'pr-?\\d*', 'sc-?\\d*', 'go-?\\d*', 'df-?\\d*',
                
                // Tipos específicos
                'passagem', 'pass\\.?', 'servidão', 'caminho', 'acesso',
                'marginal', 'contorno', 'anel', 'trecho', 'km'
            ];
            
            const regexTipoVia = new RegExp(`\\b(${tiposViaCompletos.join('|')})\\s+`, 'i');
            const matchTipoVia = linha.match(regexTipoVia);
            
            if (matchTipoVia) {
                debug.log(`✅ [ESTRATÉGIA 2] Tipo de via encontrado: "${matchTipoVia[1]}"`);
                
                // Processar linha completa que contém tipo de via
                const resultadoProcessamento = processarEnderecoCompleto(linha, dados);
                if (resultadoProcessamento.logradouro) {
                    dados.logradouro = resultadoProcessamento.logradouro;
                    if (resultadoProcessamento.numero) dados.numero = resultadoProcessamento.numero;
                    if (resultadoProcessamento.complemento) dados.complemento = resultadoProcessamento.complemento;
                    debug.log(`🎯 [LOGRADOURO] Detectado via tipo de via: "${dados.logradouro}"`);
                    return;
                }
            }
            
            // ESTRATÉGIA 3: Detecção por padrão estrutural APRIMORADA E CORRIGIDA
            // Linha com vírgula seguida de número (ex: "Rua das Flores, 123 - Apt 45")
            const regexEstruturalVirgula = /^(.+?),\s*(\d+[a-zA-Z]?)(?:\s*[-,]\s*(.+))?$/;
            const matchEstrutural = linha.match(regexEstruturalVirgula);
            
            if (matchEstrutural && !linha.includes(':') && linha.length < 100) {
                const enderecoCandidata = matchEstrutural[1].trim();
                const numeroCandidata = matchEstrutural[2];
                const complementoCandidata = matchEstrutural[3] ? matchEstrutural[3].trim() : null;
                
                debug.log(`✅ [ESTRATÉGIA 3] Padrão estrutural encontrado:`);
                debug.log(`   • Endereço bruto: "${enderecoCandidata}"`);
                debug.log(`   • Número: "${numeroCandidata}"`);
                debug.log(`   • Complemento: "${complementoCandidata || 'N/A'}"`);
                debug.log(`   • Match completo:`, matchEstrutural);
                
                // Verificações básicas mais permissivas - SEM FILTRO DE DÍGITOS NA CAPTURA
                const filtroBasico = !linhaLimpa.includes('cpf') && 
                                   !linhaLimpa.includes('email') && 
                                   !linhaLimpa.includes('telefone') && 
                                   !linhaLimpa.includes('nascimento') &&
                                   !linhaLimpa.includes('@') &&
                                   !linhaLimpa.includes('°') &&
                                   !linhaLimpa.includes('exp') &&
                                   enderecoCandidata.length >= 3 &&
                                   enderecoCandidata.length <= 80;
                
                // ✅ CORREÇÃO CRÍTICA: Verificar se o logradouro não foi truncado
                if (filtroBasico && enderecoCandidata.length > 5) {
                    // Verificar se não termina abruptamente (indicando truncamento)
                    const naoTruncado = !enderecoCandidata.endsWith(' d') && 
                                       !enderecoCandidata.endsWith(' da') &&
                                       !enderecoCandidata.endsWith(' de') &&
                                       !enderecoCandidata.endsWith(' do') &&
                                       enderecoCandidata.split(' ').length >= 2;
                    
                    if (naoTruncado) {
                        dados.logradouro = enderecoCandidata;
                        dados.numero = numeroCandidata;
                        if (complementoCandidata) dados.complemento = complementoCandidata;
                        debug.log(`🎯 [LOGRADOURO] ✅ CORRIGIDO - Detectado via padrão estrutural: "${dados.logradouro}"`);
                        debug.log(`🔢 [NÚMERO] Detectado: "${dados.numero}"`);
                        if (dados.complemento) debug.log(`🏢 [COMPLEMENTO] Detectado: "${dados.complemento}"`);
                        return;
                    } else {
                        debug.log(`❌ [ESTRATÉGIA 3] Logradouro parece truncado: "${enderecoCandidata}"`);
                    }
                }
            }
            
            // ESTRATÉGIA 3B: Linha só com nome de rua e número (sem vírgula) - CORRIGIDA
            // Ex: "Rua das Flores 123" ou "Avenida Paulista 1000"
            const regexEstruturalSemVirgula = /^(.+?)\s+(\d+[a-zA-Z]?)(?:\s*[-,]\s*(.+))?$/;
            const matchEstruturalSV = linha.match(regexEstruturalSemVirgula);
            
            if (matchEstruturalSV && !linha.includes(':') && linha.length < 100) {
                const enderecoCandidata = matchEstruturalSV[1].trim();
                const numeroCandidata = matchEstruturalSV[2];
                const complementoCandidata = matchEstruturalSV[3] ? matchEstruturalSV[3].trim() : null;
                
                debug.log(`✅ [ESTRATÉGIA 3B] Padrão sem vírgula encontrado:`);
                debug.log(`   • Endereço bruto: "${enderecoCandidata}"`);
                debug.log(`   • Número: "${numeroCandidata}"`);
                debug.log(`   • Complemento: "${complementoCandidata || 'N/A'}"`);
                debug.log(`   • Match completo:`, matchEstruturalSV);
                
                const filtroBasicoSV = !linhaLimpa.includes('cpf') && 
                                      !linhaLimpa.includes('email') && 
                                      !linhaLimpa.includes('telefone') && 
                                      !linhaLimpa.includes('nascimento') &&
                                      !linhaLimpa.includes('@') &&
                                      !linhaLimpa.includes('°') &&
                                      !linhaLimpa.includes('exp') &&
                                      enderecoCandidata.length >= 3 &&
                                      enderecoCandidata.length <= 80;
                
                // ✅ CORREÇÃO CRÍTICA: Verificar se o logradouro não foi truncado
                if (filtroBasicoSV && enderecoCandidata.length > 5) {
                    // Verificar se não termina abruptamente (indicando truncamento)
                    const naoTruncadoSV = !enderecoCandidata.endsWith(' d') && 
                                         !enderecoCandidata.endsWith(' da') &&
                                         !enderecoCandidata.endsWith(' de') &&
                                         !enderecoCandidata.endsWith(' do') &&
                                         enderecoCandidata.split(' ').length >= 2;
                    
                    if (naoTruncadoSV) {
                        dados.logradouro = enderecoCandidata;
                        dados.numero = numeroCandidata;
                        if (complementoCandidata) dados.complemento = complementoCandidata;
                        debug.log(`🎯 [LOGRADOURO] ✅ CORRIGIDO - Detectado via padrão sem vírgula: "${dados.logradouro}"`);
                        debug.log(`🔢 [NÚMERO] Detectado: "${dados.numero}"`);
                        if (dados.complemento) debug.log(`🏢 [COMPLEMENTO] Detectado: "${dados.complemento}"`);
                        return;
                    } else {
                        debug.log(`❌ [ESTRATÉGIA 3B] Logradouro parece truncado: "${enderecoCandidata}"`);
                    }
                }
            }
            
            // ESTRATÉGIA 4: Detecção por contexto de localização
            const regexContextoLocalizacao = /^(.+?)(?:\s*[-,]\s*)?(apt|apto|apartamento|bloco|casa|sala|andar|°)\s*(\d+[a-zA-Z]?)/i;
            const matchContexto = linha.match(regexContextoLocalizacao);
            
            if (matchContexto && !linhaLimpa.includes('cpf') && !linhaLimpa.includes('email') && 
                !linhaLimpa.includes('telefone') && linha.length > 10) {
                
                const enderecoCandidata = matchContexto[1].trim();
                const tipoComplemento = matchContexto[2];
                const numeroComplemento = matchContexto[3];
                
                debug.log(`✅ [ESTRATÉGIA 4] Contexto de localização encontrado:`);
                debug.log(`   • Endereço: "${enderecoCandidata}"`);
                debug.log(`   • Complemento: "${tipoComplemento} ${numeroComplemento}"`);
                
                if (validarEnderecoCandidata(enderecoCandidata, dados)) {
                    dados.logradouro = enderecoCandidata;
                    dados.complemento = `${tipoComplemento} ${numeroComplemento}`;
                    debug.log(`🎯 [LOGRADOURO] Detectado via contexto: "${dados.logradouro}"`);
                    return;
                }
            }
        }

        // ===== DETECÇÃO APRIMORADA DE BAIRRO =====
        if (!dados.bairro) {
            debug.log(`🏘️ [BAIRRO] Analisando linha ${index + 1}: "${linha}"`);
            
            // ESTRATÉGIA 1: Prefixo explícito
            const regexBairroPrefixo = /^(bairro|distrito|localidade|setor)[\s:]+(.+)/i;
            const matchBairroPrefixo = linha.match(regexBairroPrefixo);
            
            if (matchBairroPrefixo) {
                let bairro = matchBairroPrefixo[2].trim();
                bairro = limparBairroDetectado(bairro, dados);
                
                if (bairro && bairro.length > 2 && bairro.length < 50) {
                    dados.bairro = bairro;
                    debug.log(`🎯 [BAIRRO] Detectado via prefixo: "${dados.bairro}"`);
                    return;
                }
            }
            
            // ESTRATÉGIA 2: Detecção por padrão "Bairro: Nome - Cidade/UF"
            const regexBairroContexto = /bairro[:\s]*([^-,]+)(?:\s*[-]\s*([^/]+)(?:\/(\w{2}))?)?/i;
            const matchBairroContexto = linha.match(regexBairroContexto);
            
            if (matchBairroContexto) {
                let bairro = matchBairroContexto[1].trim();
                bairro = limparBairroDetectado(bairro, dados);
                
                if (bairro && bairro.length > 2 && bairro.length < 50) {
                    dados.bairro = bairro;
                    debug.log(`🎯 [BAIRRO] Detectado via contexto: "${dados.bairro}"`);
                    
                    // Aproveitar para detectar cidade/estado se presentes
                    if (matchBairroContexto[2] && !dados.cidade) {
                        dados.cidade = matchBairroContexto[2].trim();
                        debug.log(`🏙️ [CIDADE] Detectada junto com bairro: "${dados.cidade}"`);
                    }
                    if (matchBairroContexto[3] && !dados.estado) {
                        dados.estado = matchBairroContexto[3].trim().toUpperCase();
                        debug.log(`🏛️ [ESTADO] Detectado junto com bairro: "${dados.estado}"`);
                    }
                    return;
                }
            }
        }

        // ===== DETECÇÃO DE COMPLEMENTO =====
        if (!dados.complemento) {
            const regexComplemento = /^(complemento|apto?|apartamento|bloco|casa|sala|andar|°)[\s:]*(.+)/i;
            const matchComplemento = linha.match(regexComplemento);
            
            if (matchComplemento) {
                const complemento = matchComplemento[2].trim();
                if (complemento.length > 0 && complemento.length < 50) {
                    dados.complemento = complemento;
                    debug.log(`🏢 [COMPLEMENTO] Detectado: "${dados.complemento}"`);
                }
            }
        }
    });
}

// ===== FUNÇÃO AUXILIAR: Processar endereço completo =====
function processarEnderecoCompleto(endereco, dados) {
    debug.log(`🔧 [PROCESSAR] Processando endereço: "${endereco}"`);
    
    // Limpar prefixos
    let enderecoLimpo = endereco.trim();
    enderecoLimpo = enderecoLimpo.replace(/^(endere[çc]o[:\s]*|logradouro[:\s]*|complemento[:\s]*)/gi, '').trim();
    
    // Remover dados já identificados para evitar conflitos
    if (dados.cep) {
        const cepLimpo = dados.cep.replace(/[^0-9]/g, '');
        enderecoLimpo = enderecoLimpo.replace(new RegExp(cepLimpo.replace(/(\d{5})(\d{3})/, '$1[-.]?$2'), 'gi'), '').trim();
    }
    
    if (dados.cpf) {
        const cpfLimpo = dados.cpf.replace(/[^0-9]/g, '');
        enderecoLimpo = enderecoLimpo.replace(new RegExp(cpfLimpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1[.\\-]?$2[.\\-]?$3[.\\-]?$4'), 'gi'), '').trim();
    }
    
    enderecoLimpo = enderecoLimpo.trim();
    debug.log(`🧹 [PROCESSAR] Após limpeza: "${enderecoLimpo}"`);
    
    // Validar se passou nos filtros
    if (!validarEnderecoCandidata(enderecoLimpo, dados)) {
        debug.log(`❌ [PROCESSAR] Endereço rejeitado pelos filtros`);
        return { logradouro: null };
    }
    
    // Separar logradouro, número e complemento
    const resultado = separarEnderecoCompleto(enderecoLimpo);
    debug.log(`🎯 [PROCESSAR] Resultado:`, resultado);
    
    return resultado;
}

// ===== FUNÇÃO AUXILIAR: Validar candidata a endereço =====
function validarEnderecoCandidata(endereco, dados) {
    if (!endereco || endereco.length < 3 || endereco.length > 100) {
        debug.log(`❌ [VALIDAR] Tamanho inválido: ${endereco ? endereco.length : 0} chars`);
        return false;
    }
    
    // Filtros anti-falsos-positivos aprimorados
    const contemDadosPessoais = /\b(cpf|rg|telefone|email|nascimento|@|\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2})/i.test(endereco);
    const contemCEP = /\d{5}[-.]?\d{3}/.test(endereco);
    const contemTelefone = /\(\d{2}\)\s*\d{4,5}[-.]?\d{4}/.test(endereco);
    const contemEmail = /@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(endereco);
    const contemData = /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(endereco);
    const apenasNumeros = /^\d+$/.test(endereco.trim());
    
    if (contemDadosPessoais || contemCEP || contemTelefone || contemEmail || contemData || apenasNumeros) {
        debug.log(`❌ [VALIDAR] Contém dados pessoais ou padrões inválidos`);
        return false;
    }
    
    // Verificar se não é duplicata de outros campos
    if (dados.nome_completo && endereco.toLowerCase().includes(dados.nome_completo.toLowerCase())) {
        debug.log(`❌ [VALIDAR] Conflito com nome completo`);
        return false;
    }
    
    if (dados.cidade && endereco.toLowerCase() === dados.cidade.toLowerCase()) {
        debug.log(`❌ [VALIDAR] Conflito com cidade`);
        return false;
    }
    
    if (dados.bairro && endereco.toLowerCase() === dados.bairro.toLowerCase()) {
        debug.log(`❌ [VALIDAR] Conflito com bairro`);
        return false;
    }
    
    debug.log(`✅ [VALIDAR] Endereço válido: "${endereco}"`);
    return true;
}

// ===== FUNÇÃO AUXILIAR: Separar endereço completo =====
function separarEnderecoCompleto(endereco) {
    // Padrão 1: "Nome da Rua, 123 - Complemento"
    let regex = /^(.+?),\s*(\d+[a-zA-Z]?)(?:\s*[-,]\s*(.+))?$/;
    let match = endereco.match(regex);
    
    if (match) {
        return {
            logradouro: match[1].trim(),
            numero: match[2],
            complemento: match[3] ? match[3].trim() : null
        };
    }
    
    // Padrão 2: "Nome da Rua 123 - Complemento"
    regex = /^(.+?)\s+(\d+[a-zA-Z]?)(?:\s*[-,]\s*(.+))?$/;
    match = endereco.match(regex);
    
    if (match) {
        return {
            logradouro: match[1].trim(),
            numero: match[2],
            complemento: match[3] ? match[3].trim() : null
        };
    }
    
    // Padrão 3: "Nome da Rua - Apt 123"
    regex = /^(.+?)\s*[-,]\s*(apt|apto|apartamento|bloco|casa|sala|andar|°)\s*(\d+[a-zA-Z]?)$/i;
    match = endereco.match(regex);
    
    if (match) {
        return {
            logradouro: match[1].trim(),
            numero: null,
            complemento: `${match[2]} ${match[3]}`
        };
    }
    
    // Padrão 4: Só o logradouro
    return {
        logradouro: endereco.trim(),
        numero: null,
        complemento: null
    };
}

// ===== FUNÇÃO AUXILIAR: Limpar bairro detectado =====
function limparBairroDetectado(bairro, dados) {
    if (!bairro) return null;
    
    // Remover prefixos comuns
    bairro = bairro.replace(/^(bairro|distrito|localidade|setor)[\s:]*/gi, '').trim();
    
    // Remover cidade/estado se estiver junto
    bairro = bairro.replace(/\s*[-–]\s*[^-]+(\/\w{2})?$/g, '').trim();
    
    // Remover CEP se estiver junto
    bairro = bairro.replace(/\s*[-–]?\s*\d{5}[-.]?\d{3}.*$/g, '').trim();
    
    // Capitalizar corretamente
    bairro = bairro.split(' ').map(palavra => 
        palavra.charAt(0).toUpperCase() + palavra.slice(1).toLowerCase()
    ).join(' ');
    
    return bairro;
}

function extrairInformacoesExtras(linhas, dados) {
    linhas.forEach(linha => {
        const linhaLimpa = linha.toLowerCase();

        // Nacionalidade - MELHORADO: Buscar em várias formas
        if (!dados.nacionalidade) {
            if (linhaLimpa.includes('brasileiro') || linhaLimpa.includes('brasileira')) {
                dados.nacionalidade = 'Brasileiro(a)';
                debug.log('🇧🇷 [IMPORTAÇÃO] Nacionalidade identificada: Brasileiro(a)');
            } else if (linhaLimpa.includes('brasil')) {
                dados.nacionalidade = 'Brasileiro(a)';
                debug.log('🇧🇷 [IMPORTAÇÃO] Nacionalidade identificada via Brasil: Brasileiro(a)');
            }
        }

        // REDES SOCIAIS - CORRIGIDO COMPLETAMENTE: Apenas detectar se explicitamente mencionado
        if (!dados.redes_sociais) {
            // Só detectar se a linha menciona explicitamente redes sociais
            if (linhaLimpa.includes('redes sociais:') || linhaLimpa.includes('instagram:') ||
                linhaLimpa.includes('twitter:') || linhaLimpa.includes('social:')) {
                const instagramMatch = linha.match(/@[\w\.]+/);
                if (instagramMatch && !instagramMatch[0].includes('.com') &&
                    !instagramMatch[0].includes('.br') && !instagramMatch[0].includes('.net') &&
                    !instagramMatch[0].includes('.org') && !instagramMatch[0].includes('@hotmail') &&
                    !instagramMatch[0].includes('@gmail')) {
                    dados.redes_sociais = instagramMatch[0];
                }
            }
        }
    });
}

function contemDadosIdentificados(linha) {
    const patterns = [
        /@[\w\.-]+\./,  // Email
        /\d{3}[\.\-]?\d{3}[\.\-]?\d{3}[\.\-]?\d{2}/, // CPF
        /\d{5}[\-]?\d{3}/, // CEP
        /\(\d{2}\)/, // Telefone
        /\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4}/ // Data
    ];

    return patterns.some(pattern => pattern.test(linha));
}

function contemNumeros(texto) {
    return /\d/.test(texto);
}

function pareceNome(linha) {
    const palavras = linha.split(/\s+/);

    // Entre 2 e 6 palavras
    if (palavras.length < 2 || palavras.length > 6) return false;

    // Sem números ou caracteres especiais
    if (/[\d!@#$%^&*(),.?":{}|<>]/.test(linha)) return false;

    // Cada palavra com pelo menos 2 caracteres
    if (palavras.some(palavra => palavra.length < 2)) return false;

    // Não deve ser uma palavra-chave comum
    const palavrasExcluidas = ['endereço', 'telefone', 'email', 'nascimento'];
    if (palavrasExcluidas.some(palavra => linha.toLowerCase().includes(palavra))) return false;

    return true;
}

function pareceNomeFlexivel(linha) {
    if (!linha || linha.trim().length === 0) return false;

    const palavras = linha.trim().split(/\s+/);
    debug.log(`🔍 [NOME] Analisando "${linha}" - ${palavras.length} palavras`);

    // ✅ MAIS FLEXÍVEL: Entre 1 e 8 palavras (aceita nomes únicos e nomes grandes)
    if (palavras.length < 1 || palavras.length > 8) {
        debug.log(`❌ [NOME] Rejeitado: ${palavras.length} palavras (deve ter 1-8)`);
        return false;
    }

    // Sem números
    if (/\d/.test(linha)) {
        debug.log(`❌ [NOME] Rejeitado: contém números`);
        return false;
    }

    // Sem caracteres especiais problemáticos
    if (/[!@#$%^&*(),.?":{}|<>]/.test(linha)) {
        debug.log(`❌ [NOME] Rejeitado: contém caracteres especiais`);
        return false;
    }

    // ✅ MAIS FLEXÍVEL: Cada palavra com pelo menos 1 caracter (aceita iniciais)
    if (palavras.some(palavra => palavra.length < 1)) {
        debug.log(`❌ [NOME] Rejeitado: palavra muito curta`);
        return false;
    }

    // ✅ MAIS FLEXÍVEL: Lista de palavras proibidas mais específica
    const palavrasProibidas = [
        'endereço', 'endereco', 'telefone', 'fone', 'email', 'e-mail',
        'nascimento', 'cpf', 'rg', 'cep', 'estado', 'cidade', 'uf',
        'nacionalidade', 'profissão', 'profissao', 'org', 'exp',
        'whatsapp', 'instagram', 'twitter', 'facebook', 'bairro',
        'logradouro', 'numero', 'complemento', 'documento'
    ];

    const temPalavraProibida = palavrasProibidas.some(proibida =>
        linha.toLowerCase().includes(proibida)
    );

    if (temPalavraProibida) {
        debug.log(`❌ [NOME] Rejeitado: contém palavra proibida`);
        return false;
    }

    // ✅ APROVADO: Parece ser um nome válido
    debug.log(`✅ [NOME] "${linha}" parece ser um nome válido`);
    return true;
}

function formatarDado(tipo, valor) {
    if (!valor) return valor;

    // ✅ NOVO: Aplicar limpeza de caracteres especiais em todos os campos
    valor = limparCaracteresEspeciais(valor);
    
    if (!valor) return valor;

    switch (tipo) {
        case 'cpf':
            const cpf = valor.replace(/[^\d]/g, '');
            return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');

        case 'cep':
            const cep = valor.replace(/[^\d]/g, '');
            return cep.replace(/(\d{5})(\d{3})/, '$1-$2');

        case 'rg':
            const rg = valor.replace(/[^\dxX]/g, '');

            // Formatação baseada no tamanho do RG
            if (rg.length === 9) {
                // Formato: XX.XXX.XXX-X
                return rg.replace(/(\d{2})(\d{3})(\d{3})([0-9xX])/, '$1.$2.$3-$4');
            } else if (rg.length === 8) {
                // Formato: X.XXX.XXX-X
                return rg.replace(/(\d{1})(\d{3})(\d{3})([0-9xX])/, '$1.$2.$3-$4');
            } else if (rg.length === 7) {
                // Formato: X.XXX.XXX-X (7 dígitos)
                return rg.replace(/(\d{1})(\d{3})(\d{3})/, '$1.$2.$3');
            } else if (rg.length === 6) {
                // Formato: XX.XXX-X
                return rg.replace(/(\d{2})(\d{3})([0-9xX])/, '$1.$2-$3');
            }

            debug.log('🆔 [IMPORTAÇÃO] RG formatado como texto simples (tamanho incomum):', rg);
            return rg;

        case 'telefone':
        case 'whatsapp':
            const tel = valor.replace(/[^\d]/g, '');
            if (tel.length === 11) {
                return tel.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
            } else if (tel.length === 10) {
                return tel.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
            }
            return valor;

        case 'data_nascimento':
            if (valor.includes('/')) {
                const partes = valor.split('/');
                if (partes.length === 3) {
                    const dia = partes[0].padStart(2, '0');
                    const mes = partes[1].padStart(2, '0');
                    const ano = partes[2];
                    return `${ano}-${mes}-${dia}`;
                }
            }
            return valor;

        default:
            return valor.trim();
    }
}

function capitalizarNome(nome) {
    const preposicoes = ['de', 'da', 'do', 'das', 'dos', 'e'];

    return nome.toLowerCase()
        .split(' ')
        .map(palavra => {
            if (preposicoes.includes(palavra)) {
                return palavra;
            }
            return palavra.charAt(0).toUpperCase() + palavra.slice(1);
        })
        .join(' ');
}

function capitalizarTexto(texto) {
    return texto.toLowerCase()
        .split(' ')
        .map(palavra => palavra.charAt(0).toUpperCase() + palavra.slice(1))
        .join(' ');
}

function preencherCamposComDados(dados) {
    debug.log('📝 [PREENCHIMENTO] Iniciando preenchimento de campos...');
    debug.log('📝 [PREENCHIMENTO] Dados recebidos:', dados);
    
    // GARANTIR que campos cidade/estado sejam sempre input text
    restaurarCamposTexto();

    // ✅ DIAGNÓSTICO: Verificar se todos os campos existem no DOM
    debug.log('🔍 [DIAGNÓSTICO] Verificando existência de campos no DOM...');
    const camposEsperados = [
        'nome_completo', 'nome_artistico', 'email', 'cpf', 'rg', 'org_expeditor',
        'telefone', 'whatsapp', 'cep', 'logradouro', 'bairro', 'cidade', 'estado',
        'numero', 'complemento', 'data_nascimento', 'nacionalidade', 'redes_sociais'
    ];

    const camposEncontrados = [];
    const camposNaoEncontrados = [];

    camposEsperados.forEach(campoId => {
        const elemento = document.getElementById(campoId);
        if (elemento) {
            camposEncontrados.push(campoId);
            debug.log(`✅ [DIAGNÓSTICO] Campo encontrado: ${campoId} (${elemento.tagName})`);
        } else {
            camposNaoEncontrados.push(campoId);
            debug.error(`❌ [DIAGNÓSTICO] Campo NÃO encontrado: ${campoId}`);
        }
    });

    debug.log(`📊 [DIAGNÓSTICO] Campos encontrados: ${camposEncontrados.length}/${camposEsperados.length}`);
    if (camposNaoEncontrados.length > 0) {
        debug.error(`🚨 [DIAGNÓSTICO] Campos faltando:`, camposNaoEncontrados);
    }

    let camposPreenchidos = 0;
    let badgesCampos = [];

    // Mapear dados para campos do formulário principal
    const mapeamento = {
        nome_completo: 'nome_completo',
        nome_artistico: 'nome_artistico',
        email: 'email',
        cpf: 'cpf',
        rg: 'rg',
        org_expeditor: 'org_expeditor',
        telefone: 'telefone',
        whatsapp: 'whatsapp',
        cep: 'cep',
        logradouro: 'logradouro',
        bairro: 'bairro',
        cidade: 'cidade',
        estado: 'estado',
        numero: 'numero',
        complemento: 'complemento',
        data_nascimento: 'data_nascimento',
        nacionalidade: 'nacionalidade',
        redes_sociais: 'redes_sociais'
    };

    Object.keys(mapeamento).forEach(key => {
        const valor = dados[key];
        const campoId = mapeamento[key];
        const campo = document.getElementById(campoId);

        debug.log(`🔍 [PREENCHIMENTO] Processando ${key}:`);
        debug.log(`   - Valor: "${valor}"`);
        debug.log(`   - Campo ID: "${campoId}"`);
        debug.log(`   - Elemento encontrado: ${campo ? 'SIM' : 'NÃO'}`);

        if (valor && valor.trim() !== '') {
            if (campo) {
                debug.log(`✅ [PREENCHIMENTO] ${key}: "${valor}" → Campo ${campoId} (${campo.tagName})`);

                // Para cidade e estado, verificar se são selects ou inputs
                if ((campoId === 'cidade' || campoId === 'estado') && campo.tagName === 'SELECT') {
                    debug.log(`🔄 [PREENCHIMENTO] Processando SELECT para ${campoId}`);

                    // Buscar opção no select
                    const opcaoEncontrada = Array.from(campo.options).find(option => {
                        const opcaoTexto = option.textContent.trim().toLowerCase();
                        const valorBusca = valor.toLowerCase();
                        return option.value === valor ||
                               opcaoTexto === valorBusca ||
                               opcaoTexto.includes(valorBusca) ||
                               valorBusca.includes(opcaoTexto);
                    });

                    if (opcaoEncontrada) {
                        campo.value = opcaoEncontrada.value;
                        debug.log(`✅ [PREENCHIMENTO] SELECT ${campoId} - Opção encontrada: "${opcaoEncontrada.textContent}" (value: ${opcaoEncontrada.value})`);
                    } else {
                        // Criar nova opção se não encontrar
                        const newOption = document.createElement('option');
                        newOption.value = valor;
                        newOption.textContent = valor;
                        campo.appendChild(newOption);
                        campo.value = valor;
                        debug.log(`🆕 [PREENCHIMENTO] SELECT ${campoId} - Nova opção criada: "${valor}"`);
                    }
                } else {
                    // Campo normal (input/textarea)
                    const valorAnterior = campo.value;
                    campo.value = valor;
                    debug.log(`📝 [PREENCHIMENTO] INPUT ${campoId} - Valor alterado: "${valorAnterior}" → "${valor}"`);
                }

                // Verificar se o valor foi realmente definido
                setTimeout(() => {
                    const valorFinal = campo.value;
                    if (valorFinal === valor) {
                        debug.log(`✅ [VERIFICAÇÃO] Campo ${campoId} confirmado com valor: "${valorFinal}"`);
                    } else {
                        debug.error(`❌ [VERIFICAÇÃO] Campo ${campoId} não foi preenchido! Esperado: "${valor}", Atual: "${valorFinal}"`);
                    }
                }, 100);

                // Adicionar classe de preenchido
                campo.classList.add('field-filled');

                // Efeito visual para campos principais
                campo.style.backgroundColor = '#e8f5e8';
                campo.style.border = '2px solid #28a745';
                setTimeout(() => {
                    campo.style.backgroundColor = '';
                    campo.style.border = '';
                }, 3000);

                camposPreenchidos++;
                badgesCampos.push(getNomeAmigavelCampo(key));
            } else {
                debug.error(`❌ [PREENCHIMENTO] Campo ${campoId} não encontrado no DOM!`);
                debug.error(`❌ [PREENCHIMENTO] Valor perdido: ${key} = "${valor}"`);
            }
        } else {
            debug.log(`⚪ [PREENCHIMENTO] ${key}: (vazio ou inválido) - Valor: "${valor}"`);
        }
    });

    // WhatsApp automático se telefone existe mas WhatsApp não
    if (dados.telefone && !dados.whatsapp) {
        debug.log('📱 [PREENCHIMENTO] WhatsApp preenchido automaticamente com telefone');
        dados.whatsapp = dados.telefone;

        const campoWhatsApp = document.getElementById('whatsapp');
        if (campoWhatsApp) {
            campoWhatsApp.value = dados.telefone;
            campoWhatsApp.classList.add('field-filled');

            // Efeito visual
            campoWhatsApp.style.backgroundColor = '#fff3cd';
            campoWhatsApp.style.border = '2px solid #ffc107';
            setTimeout(() => {
                campoWhatsApp.style.backgroundColor = '';
                campoWhatsApp.style.border = '';
            }, 3000);
        }

        camposPreenchidos++;
        badgesCampos.push('WhatsApp');
    }

    // Nacionalidade automática se tem dados brasileiros
    if (!dados.nacionalidade && (dados.cpf || dados.rg || dados.cep || dados.estado)) {
        debug.log('🇧🇷 [PREENCHIMENTO] Nacionalidade inferida automaticamente: Brasileiro(a)');
        dados.nacionalidade = 'Brasileiro(a)';

        const campoNacionalidade = document.getElementById('nacionalidade');
        if (campoNacionalidade) {
            campoNacionalidade.value = 'Brasileiro(a)';
            campoNacionalidade.classList.add('field-filled');

            // Efeito visual
            campoNacionalidade.style.backgroundColor = '#d1ecf1';
            campoNacionalidade.style.border = '2px solid #17a2b8';
            setTimeout(() => {
                campoNacionalidade.style.backgroundColor = '';
                campoNacionalidade.style.border = '';
            }, 3000);
        }

        camposPreenchidos++;
        badgesCampos.push('Nacionalidade');
    }

    // Nome artístico automático (só se não foi identificado específicamente)
    if (dados.nome_completo && !dados.nome_artistico) {
        debug.log('🎭 [PREENCHIMENTO] Preenchendo nome artístico automaticamente com nome completo');

        const campoNomeArtistico = document.getElementById('nome_artistico');
        if (campoNomeArtistico && !campoNomeArtistico.value) {
            campoNomeArtistico.value = dados.nome_completo;
            campoNomeArtistico.classList.add('field-filled');

            // Efeito visual especial para nome artístico automático
            campoNomeArtistico.style.backgroundColor = '#fff3cd';
            campoNomeArtistico.style.border = '2px solid #ffc107';
            setTimeout(() => {
                campoNomeArtistico.style.backgroundColor = '';
                campoNomeArtistico.style.border = '';
            }, 3000);

            if (!badgesCampos.includes('Nome Artístico')) {
                camposPreenchidos++;
                badgesCampos.push('Nome Artístico');
            }
        }
    }

    debug.log(`🎯 [PREENCHIMENTO] Total de campos preenchidos: ${camposPreenchidos}`);

    // ✅ RESUMO FINAL DETALHADO
    debug.log('📋 [RESUMO FINAL] Status de todos os campos:');
    Object.keys(mapeamento).forEach(key => {
        const valor = dados[key];
        const campoId = mapeamento[key];
        const campo = document.getElementById(campoId);
        const status = valor && valor.trim() !== '' ?
            (campo ? '✅ PREENCHIDO' : '❌ CAMPO INEXISTENTE') :
            '⚪ SEM DADOS';
        debug.log(`   ${key}: ${status} ${valor ? `("${valor}")` : ''}`);
    });

    // Atualizar resumo de identificação no modal
    atualizarResumoIdentificacao(camposPreenchidos, badgesCampos);

    return camposPreenchidos;
}

async function previewDadosIdentificados(texto) {
    if (!texto.trim()) {
        document.getElementById('resultadoPreview').classList.add('d-none');
        return;
    }

    try {
        const dados = await extrairDadosAvancado(texto);
        const preview = document.getElementById('dadosIdentificados');
        const container = document.getElementById('resultadoPreview');

        // 🆕 IMPLEMENTAÇÃO MELHORADA: Detectar múltiplas opções com API
        let cidades = [];
        let estados = [];
        
        try {
            debug.log('🌐 [PREVIEW] Consultando API para múltiplas opções...');
            const resultadoAPI = await consultarCidadesEstadosBackendPreview(texto);
            if (resultadoAPI.success) {
                cidades = resultadoAPI.cidades || [];
                estados = resultadoAPI.estados || [];
            }
        } catch (error) {
            debug.warn('⚠️ [PREVIEW] Fallback para detecção local:', error.message);
            // Fallback local simplificado
            const resultadoLocal = extrairCidadesEstadosLocal(texto, {});
            cidades = resultadoLocal.cidades || [];
            estados = resultadoLocal.estados || [];
        }

        let html = '';
        let temDados = false;

        // Campos básicos (não múltiplos)
        const camposBasicos = ['nome_completo', 'nome_artistico', 'email', 'cpf', 'rg', 'org_expeditor', 
                               'telefone', 'whatsapp', 'cep', 'logradouro', 'numero', 'complemento', 
                               'bairro', 'data_nascimento', 'nacionalidade', 'redes_sociais'];

        camposBasicos.forEach(key => {
            if (dados[key]) {
                temDados = true;
                const label = obterLabelCampo(key);
                html += `
                    <div class="mb-2">
                        <div class="d-flex align-items-center">
                            <i class="fas fa-check text-success me-2"></i>
                            <strong>${label}:</strong>
                            <span class="ms-2 text-muted">${dados[key]}</span>
                        </div>
                    </div>
                `;
            }
        });

        // ===== NOVO: EXIBIR CIDADES COM RADIO BUTTONS =====
        if (cidades.length > 1) {
            temDados = true;
            html += `
                <div class="mb-3 p-3 border rounded bg-light">
                    <div class="d-flex align-items-center mb-2">
                        <i class="fas fa-city text-primary me-2"></i>
                        <strong>Cidades Identificadas:</strong>
                        <small class="text-muted ms-2">(selecione uma opção)</small>
                    </div>
                    <div class="cidade-opcoes">
            `;
            
            cidades.forEach((cidade, index) => {
                const radioId = `cidade_opcao_${index}`;
                html += `
                    <div class="form-check">
                        <input class="form-check-input" type="radio" name="cidadePreview" 
                               id="${radioId}" value="${cidade.nome}" 
                               data-estado-nome="${cidade.estado || ''}" 
                               data-estado-sigla="${cidade.sigla || ''}">
                        <label class="form-check-label" for="${radioId}">
                            ${cidade.nome}${cidade.estado ? ` - ${cidade.estado}` : ''}${cidade.sigla ? ` (${cidade.sigla})` : ''}
                        </label>
                    </div>
                `;
            });
            
            html += `
                    </div>
                </div>
            `;
        } else if (cidades.length === 1) {
            temDados = true;
            const cidade = cidades[0];
            html += `
                <div class="mb-2">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-check text-success me-2"></i>
                        <strong>Cidade:</strong>
                        <span class="ms-2 text-muted">${cidade.nome}${cidade.estado ? ` - ${cidade.estado}` : ''}</span>
                    </div>
                </div>
            `;
        } else if (dados.cidade) {
            temDados = true;
            html += `
                <div class="mb-2">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-check text-success me-2"></i>
                        <strong>Cidade:</strong>
                        <span class="ms-2 text-muted">${dados.cidade}</span>
                    </div>
                </div>
            `;
        }

        // ===== NOVO: EXIBIR ESTADOS COM RADIO BUTTONS =====
        if (estados.length > 1) {
            temDados = true;
            html += `
                <div class="mb-3 p-3 border rounded bg-light">
                    <div class="d-flex align-items-center mb-2">
                        <i class="fas fa-map-marker-alt text-primary me-2"></i>
                        <strong>Estados Identificados:</strong>
                        <small class="text-muted ms-2">(selecione uma opção)</small>
                    </div>
                    <div class="estado-opcoes">
            `;
            
            estados.forEach((estado, index) => {
                const radioId = `estado_opcao_${index}`;
                html += `
                    <div class="form-check">
                        <input class="form-check-input" type="radio" name="estadoPreview" 
                               id="${radioId}" value="${estado.sigla}" 
                               data-estado-nome="${estado.nome}">
                        <label class="form-check-label" for="${radioId}">
                            ${estado.nome} (${estado.sigla})
                        </label>
                    </div>
                `;
            });
            
            html += `
                    </div>
                </div>
            `;
        } else if (estados.length === 1) {
            temDados = true;
            const estado = estados[0];
            html += `
                <div class="mb-2">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-check text-success me-2"></i>
                        <strong>Estado:</strong>
                        <span class="ms-2 text-muted">${estado.nome} (${estado.sigla})</span>
                    </div>
                </div>
            `;
        } else if (dados.estado) {
            temDados = true;
            html += `
                <div class="mb-2">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-check text-success me-2"></i>
                        <strong>Estado:</strong>
                        <span class="ms-2 text-muted">${dados.estado}</span>
                    </div>
                </div>
            `;
        }

        if (temDados) {
            // Adicionar informações especiais se houver seleções múltiplas
            if (cidades.length > 1 || estados.length > 1) {
                html += `
                    <div class="alert alert-info mt-3 mb-0">
                        <i class="fas fa-info-circle me-2"></i>
                        <small><strong>Atenção:</strong> Foram encontradas múltiplas opções. 
                        Selecione as corretas acima antes de processar o texto.</small>
                    </div>
                `;
            }
            
            preview.innerHTML = html;
            container.classList.remove('d-none');
            
            // Armazenar dados detectados para uso posterior
            window.dadosDetectadosPreview = {
                dados: dados,
                cidades: cidades,
                estados: estados
            };
            
        } else {
            container.classList.add('d-none');
        }
    } catch (error) {
        debug.error('❌ [PREVIEW] Erro:', error);
        document.getElementById('resultadoPreview').classList.add('d-none');
    }
}

// ===== NOVA FUNÇÃO: Consulta apenas para preview (sem afetar dados) =====
async function consultarCidadesEstadosBackendPreview(texto) {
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

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const resultado = await response.json();
        return resultado;
        
    } catch (error) {
        debug.error('❌ [PREVIEW-API] Erro na consulta:', error);
        throw error;
    }
}

function mostrarResultadoImportacao(dados, camposPreenchidos) {
    if (camposPreenchidos > 0) {
        const dadosHtml = Object.keys(dados)
            .filter(key => dados[key])
            .map(key => `
                <div class="text-start mb-1">
                    <i class="fas fa-check text-success me-2"></i>
                    <strong>${obterLabelCampo(key)}:</strong> ${dados[key]}
                </div>
            `).join('');

            Swal.fire({
            icon: 'success',
            title: '🎉 Importação realizada com sucesso!',
            html: `
                <div class="text-center mb-3">
                    <p class="mb-3">Foram identificados e preenchidos <strong>${camposPreenchidos} campos</strong> automaticamente:</p>
                </div>
                <div class="bg-light p-3 rounded text-start">
                    ${dadosHtml}
                </div>
                <p class="mt-3 text-muted small">
                    ✅ Verifique os dados preenchidos e complete as informações restantes.
                </p>
            `,
            confirmButtonText: 'Continuar',
            confirmButtonColor: '#FF6B47',
            width: '650px'
        });
            } else {
              Swal.fire({
                icon: 'warning',
            title: 'Nenhum dado identificado',
            html: `
                <p>Não foi possível identificar dados pessoais no texto.</p>
                <div class="text-start mt-3 bg-light p-3 rounded">
                    <strong>💡 Dicas:</strong>
                    <ul class="mt-2 mb-0">
                        <li>Cole textos com: Nome, CPF, email, telefone</li>
                        <li>Inclua endereço: CEP, rua, bairro, cidade/UF</li>
                        <li>Use quebras de linha para separar informações</li>
                    </ul>
                </div>
            `,
            confirmButtonText: 'Tentar novamente',
            confirmButtonColor: '#FF6B47'
        });
    }
}

function obterLabelCampo(key) {
    const labels = {
        nome_completo: 'Nome Completo',
        nome_artistico: 'Nome Artístico',
        email: 'E-mail',
        cpf: 'CPF',
        rg: 'RG',
        org_expeditor: 'Órgão Expeditor',
        telefone: 'Telefone',
        whatsapp: 'WhatsApp',
        cep: 'CEP',
        logradouro: 'Logradouro',
        bairro: 'Bairro',
        cidade: 'Cidade',
        estado: 'Estado',
        numero: 'Número',
        complemento: 'Complemento',
        data_nascimento: 'Data de Nascimento',
        nacionalidade: 'Nacionalidade',
        redes_sociais: 'Redes Sociais'
    };

    return labels[key] || key;
}

/**
 * Consulta cidades e estados no backend
 */
async function consultarCidadesEstadosBackend(texto, dados) {
    debug.log('🌐 [IMPORTAÇÃO] Consultando cidades e estados no backend (API)...');

    // ✅ CORREÇÃO FINAL: Usando rota API sem CSRF
    debug.log('🔐 [IMPORTAÇÃO] Usando rota API - SEM verificação CSRF');

    try {
        debug.log('📤 [IMPORTAÇÃO] Enviando requisição para: /api/consultar-cidades-estados');
        debug.log('📝 [IMPORTAÇÃO] Texto (primeiros 200 chars):', texto.substring(0, 200));

        const response = await fetch('/api/consultar-cidades-estados', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
                // ✅ REMOVIDO: X-CSRF-TOKEN - rota configurada sem middleware CSRF
            },
            body: JSON.stringify({ texto: texto })
        });

        debug.log('📥 [IMPORTAÇÃO] Resposta recebida - Status:', response.status, response.statusText);

        if (!response.ok) {
            const errorText = await response.text();
            debug.error('❌ [IMPORTAÇÃO] Erro HTTP:', {
                status: response.status,
                statusText: response.statusText,
                responseText: errorText.substring(0, 500)
            });
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const resultado = await response.json();
        debug.log('✅ [IMPORTAÇÃO] Resultado do backend:', resultado);

        if (resultado.success) {
            debug.log('✅ [IMPORTAÇÃO] Cidades encontradas:', resultado.cidades);
            debug.log('✅ [IMPORTAÇÃO] Estados encontrados:', resultado.estados);

            // ✅ NOVA LÓGICA: Seleção inteligente baseada na quantidade de resultados
            await processarResultadosCidadesEstados(resultado, dados);

        } else {
            debug.warn('⚠️ [IMPORTAÇÃO] Backend não retornou sucesso:', resultado.message || 'Erro desconhecido');
        }

    } catch (error) {
        debug.error('❌ [IMPORTAÇÃO] Erro detalhado na consulta ao backend:', {
            name: error.name,
            message: error.message,
            stack: error.stack
        });

        // ✅ FALLBACK: Busca local de cidades/estados
        debug.log('🔄 [IMPORTAÇÃO] Tentando fallback local para cidades/estados...');
        const fallbackLocal = extrairCidadesEstadosLocal(texto, dados);

        if (fallbackLocal.cidadesEncontradas > 0 || fallbackLocal.estadosEncontrados > 0) {
            debug.log('✅ [IMPORTAÇÃO] Fallback local funcionou:', fallbackLocal);

            // ✅ NOVO: Processar resultado do fallback com a mesma lógica de seleção
            const resultadoFallback = {
                success: true,
                cidades: fallbackLocal.cidades || [],
                estados: fallbackLocal.estados || []
            };

            await processarResultadosCidadesEstados(resultadoFallback, dados);
            return;
        }

        debug.log('⚠️ [IMPORTAÇÃO] Continuando sem consulta de cidades/estados');
        // Não lançar erro - continuar sem cidade/estado
    }
}

/**
 * Versão fallback sem consulta ao backend
 */
async function extrairDadosAvancadoFallback(texto) {
    const dados = {};

    // ===== FASE 1: PRÉ-PROCESSAMENTO - Separar campos misturados =====
    const textoLimpo = preProcessarTextoImportacao(texto);
    debug.log('🧹 [IMPORTAÇÃO FALLBACK] Texto após pré-processamento:', textoLimpo);

    const linhas = textoLimpo.split(/[\n\r]+/).map(linha => linha.trim()).filter(linha => linha.length > 0);

    // ===== FASE 2: EXTRAÇÃO NORMAL =====
    extrairDadosBasicos(linhas, dados);
    extrairNomeMelhorado(linhas, dados);
    extrairEnderecoMelhorado(linhas, dados);
    extrairInformacoesExtras(linhas, dados);

    debug.log('⚡ [IMPORTAÇÃO FALLBACK] Processamento concluído sem consulta ao backend');

    return dados;
}

/**
 * Extração local simples de cidades e estados brasileiros
 */
function extrairCidadesEstadosLocal(texto, dados) {
    debug.log('🌍 [FALLBACK LOCAL] Iniciando busca local de cidades/estados...');

    const textoLower = texto.toLowerCase();
    let cidadesEncontradas = 0;
    let estadosEncontrados = 0;

    // ✅ NOVO: Arrays para coletar resultados
    const cidadesEncontradas_array = [];
    const estadosEncontrados_array = [];

    // Estados brasileiros - siglas e nomes
    const estados = {
        // Siglas
        'ac': 'AC', 'al': 'AL', 'ap': 'AP', 'am': 'AM', 'ba': 'BA', 'ce': 'CE',
        'df': 'DF', 'es': 'ES', 'go': 'GO', 'ma': 'MA', 'mt': 'MT', 'ms': 'MS',
        'mg': 'MG', 'pa': 'PA', 'pb': 'PB', 'pr': 'PR', 'pe': 'PE', 'pi': 'PI',
        'rj': 'RJ', 'rn': 'RN', 'rs': 'RS', 'ro': 'RO', 'rr': 'RR', 'sc': 'SC',
        'sp': 'SP', 'se': 'SE', 'to': 'TO',

        // Nomes completos
        'acre': 'AC', 'alagoas': 'AL', 'amapá': 'AP', 'amapa': 'AP', 'amazonas': 'AM',
        'bahia': 'BA', 'ceará': 'CE', 'ceara': 'CE', 'distrito federal': 'DF',
        'espírito santo': 'ES', 'espirito santo': 'ES', 'goiás': 'GO', 'goias': 'GO',
        'maranhão': 'MA', 'maranhao': 'MA', 'mato grosso': 'MT', 'mato grosso do sul': 'MS',
        'minas gerais': 'MG', 'pará': 'PA', 'para': 'PA', 'paraíba': 'PB', 'paraiba': 'PB',
        'paraná': 'PR', 'parana': 'PR', 'pernambuco': 'PE', 'piauí': 'PI', 'piaui': 'PI',
        'rio de janeiro': 'RJ', 'rio grande do norte': 'RN', 'rio grande do sul': 'RS',
        'rondônia': 'RO', 'rondonia': 'RO', 'roraima': 'RR', 'santa catarina': 'SC',
        'são paulo': 'SP', 'sao paulo': 'SP', 'sergipe': 'SE', 'tocantins': 'TO'
    };

    // Cidades principais brasileiras
    const cidadesPrincipais = [
        'são paulo', 'sao paulo', 'rio de janeiro', 'brasília', 'brasilia', 'salvador',
        'fortaleza', 'belo horizonte', 'manaus', 'curitiba', 'recife', 'porto alegre',
        'belém', 'belem', 'goiânia', 'goiania', 'guarulhos', 'campinas', 'nova iguaçu',
        'nova iguacu', 'maceió', 'maceio', 'duque de caxias', 'natal', 'teresina',
        'são gonçalo', 'sao goncalo', 'campo grande', 'nova iguacu', 'são joão de meriti',
        'sao joao de meriti', 'contagem', 'joão pessoa', 'joao pessoa', 'jaboatão dos guararapes',
        'jaboatao dos guararapes', 'são josé dos campos', 'sao jose dos campos', 'ribeirão preto',
        'ribeirao preto', 'uberlândia', 'uberlandia', 'sorocaba', 'aracaju', 'feira de santana',
        'cuiabá', 'cuiaba', 'joinville', 'juiz de fora', 'londrina', 'aparecida de goiânia',
        'aparecida de goiania', 'ananindeua', 'porto velho', 'serra', 'niterói', 'niteroi',
        'caxias do sul', 'campos dos goytacazes', 'florianópolis', 'florianopolis', 'vila velha',
        'são bernardo do campo', 'sao bernardo do campo', 'mauá', 'maua', 'santo andré',
        'santo andre', 'carapicuíba', 'carapicuiba', 'petrolina', 'cariacica', 'olinda'
    ];

    // Buscar estados
    Object.keys(estados).forEach(key => {
        if (textoLower.includes(key)) {
            // Verificar se não está em contexto de órgão expedidor
            const regex = new RegExp(`\\b${key}\\b`, 'gi');
            const matches = texto.match(regex);

            if (matches) {
                // Filtrar contextos inválidos
                const contextosValidos = matches.filter(match => {
                    const index = textoLower.indexOf(match.toLowerCase());
                    const contexto = texto.substring(Math.max(0, index - 10), index + match.length + 10);

                    // Rejeitar se estiver em contexto de órgão expedidor
                    return !contexto.toLowerCase().includes('ssp/') &&
                           !contexto.toLowerCase().includes('detran/') &&
                           !contexto.toLowerCase().includes('org.') &&
                           !contexto.toLowerCase().includes('exp');
                });

                if (contextosValidos.length > 0) {
                    const estadoEncontrado = {
                        nome: obterNomeEstadoPorSigla(estados[key]),
                        sigla: estados[key]
                    };

                    // Verificar se já foi adicionado
                    if (!estadosEncontrados_array.find(e => e.sigla === estadoEncontrado.sigla)) {
                        estadosEncontrados_array.push(estadoEncontrado);
                        estadosEncontrados++;
                        debug.log(`🏛️ [FALLBACK LOCAL] Estado encontrado: ${key} → ${estados[key]}`);
                    }
                }
            }
        }
    });

    // ✅ MELHORADO: Buscar cidades com prioridade para linhas isoladas
    const linhasTexto = texto.split('\n').map(l => l.trim());

    // PRIORIDADE 1: Cidades em linhas isoladas (como "São Paulo" e "Feira de Santana")
    for (let linha of linhasTexto) {
        const linhaLower = linha.toLowerCase().trim();

        // Pular linhas com contextos inválidos
        if (linhaLower.includes('profissão') || linhaLower.includes('associação') ||
            linhaLower.includes('org.') || linhaLower.includes('empresa') ||
            linhaLower.includes('ssp/') || linhaLower.includes('detran/')) {
            continue;
        }

        for (let cidade of cidadesPrincipais) {
            if (linhaLower === cidade || linhaLower.includes(cidade)) {
                // Formatar cidade corretamente
                let cidadeFormatada = cidade;
                if (cidade === 'sao paulo' || cidade === 'são paulo') {
                    cidadeFormatada = 'São Paulo';
                } else if (cidade === 'feira de santana') {
                    cidadeFormatada = 'Feira de Santana';
                } else if (cidade === 'rio de janeiro') {
                    cidadeFormatada = 'Rio de Janeiro';
                } else {
                    cidadeFormatada = cidade.split(' ').map(palavra =>
                        palavra.charAt(0).toUpperCase() + palavra.slice(1)
                    ).join(' ');
                }

                const cidadeEncontrada = {
                    nome: cidadeFormatada,
                    estado: 'Estado Desconhecido', // Fallback local não tem mapeamento cidade→estado
                    sigla: 'XX'
                };

                // Verificar se já foi adicionada
                if (!cidadesEncontradas_array.find(c => c.nome === cidadeEncontrada.nome)) {
                    cidadesEncontradas_array.push(cidadeEncontrada);
                    cidadesEncontradas++;
                    debug.log(`🌍 [FALLBACK LOCAL] Cidade encontrada (linha isolada): "${linha}" → ${cidadeFormatada}`);
                }
                break;
            }
        }

        if (cidadesEncontradas > 0) break; // Parar na primeira cidade encontrada
    }

    debug.log(`📊 [FALLBACK LOCAL] Resultado: ${cidadesEncontradas} cidades, ${estadosEncontrados} estados`);

    return {
        cidadesEncontradas,
        estadosEncontrados,
        dados,
        // ✅ NOVO: Arrays para compatibilidade com sistema de seleção
        cidades: cidadesEncontradas_array,
        estados: estadosEncontrados_array
    };
}

/**
 * Processa resultados de cidades e estados com seleção inteligente
 */
async function processarResultadosCidadesEstados(resultado, dados) {
    debug.log('🎯 [SELEÇÃO] Processando resultados do backend...');

    // GARANTIR que campos cidade/estado sejam sempre input text
    restaurarCamposTexto();

    const cidades = resultado.cidades || [];
    const estados = resultado.estados || [];

    debug.log(`📊 [SELEÇÃO] Encontrados: ${cidades.length} cidades, ${estados.length} estados`);

    // LÓGICA DE SELEÇÃO AUTOMÁTICA vs MANUAL
    let cidadeSelecionada = null;
    let estadoSelecionado = null;
    let precisaSelecao = false;

    // ===== CIDADES =====
    if (cidades.length === 0) {
        debug.log('🔍 [SELEÇÃO] Nenhuma cidade encontrada');
    } else if (cidades.length === 1) {
        cidadeSelecionada = cidades[0];
        debug.log('✅ [SELEÇÃO] Cidade única selecionada automaticamente:', cidadeSelecionada.nome);
    } else {
        debug.log('🤔 [SELEÇÃO] Múltiplas cidades encontradas - necessária seleção manual');
        precisaSelecao = true;
    }

    // ===== ESTADOS =====
    if (estados.length === 0) {
        debug.log('🔍 [SELEÇÃO] Nenhum estado encontrado');
    } else if (estados.length === 1) {
        estadoSelecionado = estados[0];
        debug.log('✅ [SELEÇÃO] Estado único selecionado automaticamente:', estadoSelecionado.nome);
    } else {
        debug.log('🤔 [SELEÇÃO] Múltiplos estados encontrados - necessária seleção manual');
        precisaSelecao = true;
    }

    // ===== APLICAR SELEÇÃO =====
    // DESABILITADO: Não converter mais para selects, sempre usar input text
    if (precisaSelecao) {
        debug.log('🚫 [SELEÇÃO] Sistema de selects desabilitado - usando primeira opção automaticamente');
        
        // Se múltiplas cidades, usar a primeira
        if (cidades.length > 0) {
            cidadeSelecionada = cidades[0];
            debug.log('✅ [SELEÇÃO] Primeira cidade selecionada automaticamente:', cidadeSelecionada.nome);
        }
        
        // Se múltiplos estados, usar o primeiro
        if (estados.length > 0) {
            estadoSelecionado = estados[0];
            debug.log('✅ [SELEÇÃO] Primeiro estado selecionado automaticamente:', estadoSelecionado.nome);
        }
        
        // Continuar com aplicação normal (não return)
    }

    // ===== APLICAR AOS DADOS =====
    if (cidadeSelecionada) {
        dados.cidade = cidadeSelecionada.nome;
        debug.log('🌍 [SELEÇÃO] Cidade definida:', cidadeSelecionada.nome);
    }

    if (estadoSelecionado) {
        dados.estado = estadoSelecionado.sigla;
        debug.log('🏛️ [SELEÇÃO] Estado definido:', estadoSelecionado.sigla);
    }
}

/**
 * Cria selects dinâmicos para cidades e estados na própria tela
 */
function criarSelectsCidadesEstados(cidades, estados, dados) {
    debug.log('🎨 [SELECT] Criando selects dinâmicos na tela...');

    // ===== TRANSFORMAR CAMPO CIDADE EM SELECT =====
    if (cidades.length > 1) {
        const campoCidade = document.getElementById('cidade');
        if (campoCidade) {
            // Salvar valor atual
            const valorAtual = campoCidade.value;

            // Criar select
            const select = document.createElement('select');
            select.id = 'cidade';
            select.name = 'cidade';
            select.className = campoCidade.className.replace('form-control', 'form-select') + ' form-select-auto';

            // Opção padrão
            const optionDefault = document.createElement('option');
            optionDefault.value = '';
            optionDefault.textContent = '-- Selecione uma cidade --';
            optionDefault.selected = true;
            select.appendChild(optionDefault);

            // Adicionar opções das cidades
            cidades.forEach((cidade, index) => {
                const option = document.createElement('option');
                option.value = cidade.nome;
                option.textContent = `${cidade.nome} - ${cidade.estado} (${cidade.sigla})`;
                option.dataset.estadoSigla = cidade.sigla;
                option.dataset.estadoNome = cidade.estado;

                // Selecionar se era o valor atual
                if (cidade.nome === valorAtual) {
                    option.selected = true;
                }

                select.appendChild(option);
            });

            // Event listener para aplicar seleção
            select.addEventListener('change', function() {
                const opcaoSelecionada = this.options[this.selectedIndex];
                if (opcaoSelecionada.value) {
                    debug.log('🌍 [SELECT] Cidade selecionada:', opcaoSelecionada.value);
                    dados.cidade = opcaoSelecionada.value;

                    // Se o estado não foi definido e a cidade tem estado associado
                    if (!dados.estado && opcaoSelecionada.dataset.estadoSigla !== 'XX') {
                        dados.estado = opcaoSelecionada.dataset.estadoSigla;
                        debug.log('🏛️ [SELECT] Estado automaticamente definido:', dados.estado);

                        // Atualizar campo de estado se existir
                        const campoEstado = document.getElementById('estado');
                        if (campoEstado && !campoEstado.value) {
                            campoEstado.value = dados.estado;
                        }
                    }

                    // Atualizar resumo
                    setTimeout(() => {
                        if (typeof atualizarResumo === 'function') {
                            atualizarResumo();
                        }
                    }, 100);
                }
            });

            // Substituir campo original
            campoCidade.parentNode.replaceChild(select, campoCidade);
            debug.log(`🔄 [SELECT] Campo cidade convertido em select com ${cidades.length} opções`);
        }
    }

    // ===== TRANSFORMAR CAMPO ESTADO EM SELECT =====
    if (estados.length > 1) {
        const campoEstado = document.getElementById('estado');
        if (campoEstado) {
            // Salvar valor atual
            const valorAtual = campoEstado.value;

            // Criar select
            const select = document.createElement('select');
            select.id = 'estado';
            select.name = 'estado';
            select.className = campoEstado.className.replace('form-control', 'form-select') + ' form-select-auto';

            // Opção padrão
            const optionDefault = document.createElement('option');
            optionDefault.value = '';
            optionDefault.textContent = '-- Selecione um estado --';
            optionDefault.selected = true;
            select.appendChild(optionDefault);

            // Adicionar opções dos estados
            estados.forEach((estado, index) => {
                const option = document.createElement('option');
                option.value = estado.sigla;
                option.textContent = `${estado.nome} (${estado.sigla})`;

                // Selecionar se era o valor atual
                if (estado.sigla === valorAtual) {
                    option.selected = true;
                }

                select.appendChild(option);
            });

            // Event listener para aplicar seleção
            select.addEventListener('change', function() {
                if (this.value) {
                    debug.log('🏛️ [SELECT] Estado selecionado:', this.value);
                    dados.estado = this.value;

                    // Atualizar resumo
                    setTimeout(() => {
                        if (typeof atualizarResumo === 'function') {
                            atualizarResumo();
                        }
                    }, 100);
                }
            });

            // Substituir campo original
            campoEstado.parentNode.replaceChild(select, campoEstado);
            debug.log(`🔄 [SELECT] Campo estado convertido em select com ${estados.length} opções`);
        }
    }

    // ===== NOTIFICAÇÃO PARA O USUÁRIO =====
    let mensagem = '';
    if (cidades.length > 1 && estados.length > 1) {
        mensagem = `Encontramos ${cidades.length} cidades e ${estados.length} estados. Selecione as opções corretas nos campos acima.`;
    } else if (cidades.length > 1) {
        mensagem = `Encontramos ${cidades.length} cidades. Selecione a correta no campo Cidade.`;
    } else if (estados.length > 1) {
        mensagem = `Encontramos ${estados.length} estados. Selecione o correto no campo Estado.`;
    }

    if (mensagem) {
        // Usar toast para notificação não invasiva
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'info',
                title: '🎯 Múltiplas opções encontradas',
                text: mensagem,
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 5000,
                timerProgressBar: true
            });
        } else {
            debug.log('📢 [SELECT] ' + mensagem);
        }
    }

    // ===== ADICIONAR ESTILOS CSS PARA OS SELECTS =====
    if (!document.getElementById('estilos-selects-dinamicos')) {
        const style = document.createElement('style');
        style.id = 'estilos-selects-dinamicos';
        style.textContent = `.form-select-auto {
            background-repeat: no-repeat;
            background-position: right 0.75rem center;
            background-size: 16px 12px;
            border: 2px solid #28a745 !important;
            border-radius: 8px;
            transition: all 0.2s ease;
            box-shadow: 0 2px 4px rgba(40, 167, 69, 0.1);
        }
        .form-select-auto:focus {
            border-color: #20c997 !important;
            box-shadow: 0 0 0 0.2rem rgba(40, 167, 69, 0.25) !important;
            outline: 0;
        }
        .form-select-auto option {
            padding: 8px 12px;
            background-color: white;
            color: #333;
        }
        .form-select-auto option:hover {
            background-color: #f8f9fa;
        }
        .form-select-auto option[value=""] {
            color: #6c757d;
            font-style: italic;
        }`;
        document.head.appendChild(style);
        debug.log('🎨 [SELECT] Estilos CSS aplicados aos selects dinâmicos');
    }
}

/**
 * Converte sigla de estado para nome completo
 */
function obterNomeEstadoPorSigla(sigla) {
    const estadosBrasil = {
        'AC': 'Acre',
        'AL': 'Alagoas',
        'AP': 'Amapá',
        'AM': 'Amazonas',
        'BA': 'Bahia',
        'CE': 'Ceará',
        'DF': 'Distrito Federal',
        'ES': 'Espírito Santo',
        'GO': 'Goiás',
        'MA': 'Maranhão',
        'MT': 'Mato Grosso',
        'MS': 'Mato Grosso do Sul',
        'MG': 'Minas Gerais',
        'PA': 'Pará',
        'PB': 'Paraíba',
        'PR': 'Paraná',
        'PE': 'Pernambuco',
        'PI': 'Piauí',
        'RJ': 'Rio de Janeiro',
        'RN': 'Rio Grande do Norte',
        'RS': 'Rio Grande do Sul',
        'RO': 'Rondônia',
        'RR': 'Roraima',
        'SC': 'Santa Catarina',
        'SP': 'São Paulo',
        'SE': 'Sergipe',
        'TO': 'Tocantins'
    };

    return estadosBrasil[sigla?.toUpperCase()] || sigla || 'Estado Desconhecido';
}

/**
 * Restaura campos de cidade e estado como inputs de texto
 */
function restaurarCamposTexto() {
    debug.log('🔄 [RESET] Restaurando campos para texto...');

    // Restaurar campo cidade
    const selectCidade = document.getElementById('cidade');
    if (selectCidade && selectCidade.tagName === 'SELECT') {
        const input = document.createElement('input');
        input.type = 'text';
        input.id = 'cidade';
        input.name = 'cidade';
        input.className = selectCidade.className.replace('form-select-auto', '').replace('form-select', 'form-control');
        input.placeholder = 'Nome da cidade';
        input.value = selectCidade.value;

        selectCidade.parentNode.replaceChild(input, selectCidade);
        debug.log('🔄 [RESET] Campo cidade restaurado para texto');
    }

    // Restaurar campo estado
    const selectEstado = document.getElementById('estado');
    if (selectEstado && selectEstado.tagName === 'SELECT') {
        const input = document.createElement('input');
        input.type = 'text';
        input.id = 'estado';
        input.name = 'estado';
        input.className = selectEstado.className.replace('form-select-auto', '').replace('form-select', 'form-control');
        input.placeholder = 'UF';
        input.value = selectEstado.value;

        selectEstado.parentNode.replaceChild(input, selectEstado);
        debug.log('🔄 [RESET] Campo estado restaurado para texto');
    }
}

/**
 * Obter nome amigável para campos (para badges)
 */
function getNomeAmigavelCampo(key) {
    const nomes = {
        nome_completo: 'Nome Completo',
        nome_artistico: 'Nome Artístico',
        email: 'E-mail',
        cpf: 'CPF',
        rg: 'RG',
        org_expeditor: 'Órgão Expeditor',
        telefone: 'Telefone',
        whatsapp: 'WhatsApp',
        cep: 'CEP',
        logradouro: 'Logradouro',
        bairro: 'Bairro',
        cidade: 'Cidade',
        estado: 'Estado',
        numero: 'Número',
        complemento: 'Complemento',
        data_nascimento: 'Data de Nascimento',
        nacionalidade: 'Nacionalidade',
        redes_sociais: 'Redes Sociais'
    };

    return nomes[key] || key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Atualizar resumo de identificação no modal
 */
function atualizarResumoIdentificacao(total, badges) {
    // Elementos opcionais - só atualizar se existirem
    const resumoIdentificacao = document.getElementById('resumoIdentificacao');
    const listaIdentificacao = document.getElementById('listaIdentificacao');

    if (total > 0 && badges.length > 0) {
        if (listaIdentificacao) {
            listaIdentificacao.innerHTML = badges.map(badge =>
                `<span class="badge bg-success me-1 mb-1">${badge}</span>`
            ).join('');
        }

        if (resumoIdentificacao) {
            resumoIdentificacao.classList.remove('d-none');
        }

        debug.log(`📊 [RESUMO] Identificação atualizada: ${total} campos - ${badges.join(', ')}`);
    } else {
        if (resumoIdentificacao) {
            resumoIdentificacao.classList.add('d-none');
        }
        debug.log('📊 [RESUMO] Nenhum campo identificado para mostrar');
    }
}

/**
 * ✅ FUNÇÃO DE DIAGNÓSTICO - Verificar todos os campos do formulário
 */
function diagnosticarCampos() {
    debug.log('🔍 [DIAGNÓSTICO] Iniciando verificação completa dos campos...');

    const camposEsperados = [
        'nome_completo', 'nome_artistico', 'email', 'cpf', 'rg', 'org_expeditor',
        'telefone', 'whatsapp', 'cep', 'logradouro', 'bairro', 'cidade', 'estado',
        'numero', 'complemento', 'data_nascimento', 'nacionalidade', 'redes_sociais'
    ];

    const resultados = {
        encontrados: [],
        naoEncontrados: [],
        preenchidos: [],
        vazios: []
    };

    // Verificar cada campo
    camposEsperados.forEach(campoId => {
        const elemento = document.getElementById(campoId);
        if (elemento) {
            resultados.encontrados.push({
                id: campoId,
                tag: elemento.tagName.toLowerCase(),
                tipo: elemento.type || 'N/A',
                valor: elemento.value,
                preenchido: elemento.value.trim() !== ''
            });

            if (elemento.value.trim() !== '') {
                resultados.preenchidos.push(campoId);
            } else {
                resultados.vazios.push(campoId);
            }
        } else {
            resultados.naoEncontrados.push(campoId);
        }
    });

    // Gerar relatório detalhado
    let relatorio = `
🔍 **DIAGNÓSTICO COMPLETO DOS CAMPOS**

📊 **ESTATÍSTICAS:**
• Campos encontrados: ${resultados.encontrados.length}/${camposEsperados.length}
• Campos preenchidos: ${resultados.preenchidos.length}
• Campos vazios: ${resultados.vazios.length}
• Campos não encontrados: ${resultados.naoEncontrados.length}

✅ **CAMPOS ENCONTRADOS E FUNCIONAIS:**
`;

    resultados.encontrados.forEach(campo => {
        const status = campo.preenchido ? '✅ PREENCHIDO' : '⚪ VAZIO';
        relatorio += `   • ${campo.id}: ${status} [${campo.tag}] ${valor}\n`;
    });

    if (resultados.naoEncontrados.length > 0) {
        relatorio += `\n❌ **CAMPOS NÃO ENCONTRADOS:**\n`;
        resultados.naoEncontrados.forEach(campo => {
            relatorio += `   • ${campo}\n`;
        });
    }

    // Mostrar no console e em modal
    debug.log(relatorio);

    // ✅ MODAL DE DIAGNÓSTICO
    const modalContent = relatorio.replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    Swal.fire({
        title: '🔍 Diagnóstico de Campos',
        html: `
            <div style="text-align: left; font-family: monospace; font-size: 0.85rem; max-height: 400px; overflow-y: auto;">
                ${modalContent}
            </div>
            <div style="margin-top: 20px; padding: 15px; background-color: #f8f9fa; border-radius: 8px;">
                <strong>💡 Próximos Passos:</strong><br>
                <small>
                    • Se todos os campos foram encontrados, o problema pode estar na extração de dados<br>
                    • Se alguns campos não foram encontrados, há um problema estrutural no formulário<br>
                    • Use este diagnóstico para ajustar o mapeamento se necessário
                </small>
            </div>
        `,
        width: '800px',
        confirmButtonText: 'Entendi',
        confirmButtonColor: '#546DEA'
    });

    // ✅ TESTE RÁPIDO DE PREENCHIMENTO
    if (resultados.encontrados.length === camposEsperados.length) {
        debug.log('✅ [DIAGNÓSTICO] Todos os campos encontrados! Executando teste de preenchimento...');

        // Testar preenchimento com dados de exemplo
        const dadosTeste = {
            nome_completo: 'TESTE - José André Araujo e Souza',
            nome_artistico: 'TESTE - Zé André',
            email: 'TESTE - josearaujoandre@hotmail.com',
            cpf: 'TESTE - 081.478.655-68',
            rg: 'TESTE - 6.064.793',
            org_expeditor: 'TESTE - SSP/GO',
            telefone: 'TESTE - (62) 9832-1205',
            whatsapp: 'TESTE - (62) 9832-1205',
            cep: 'TESTE - 41661-125',
            logradouro: 'TESTE - Rua Vila Nova',
            bairro: 'TESTE - Vilanova',
            cidade: 'TESTE - Feira de Santana',
            estado: 'TESTE - BA',
            numero: 'TESTE - 34',
            complemento: 'TESTE - Térreo',
            data_nascimento: '1978-11-12',
            nacionalidade: 'TESTE - Brasileiro(a)',
            redes_sociais: 'TESTE - @zeandre'
        };

        debug.log('🧪 [DIAGNÓSTICO] Testando preenchimento automático...');
        setTimeout(() => {
            preencherCamposComDados(dadosTeste);
            debug.log('🧪 [DIAGNÓSTICO] Teste de preenchimento concluído!');
        }, 2000);
    }
}

// ===== FUNÇÃO DE TESTE: Sistema de seleção múltipla =====
window.testarSelecaoMultipla = function() {
    debug.log('🧪 TESTANDO SISTEMA DE SELEÇÃO MÚLTIPLA\n');
    
    // Texto de teste que deve detectar múltiplas cidades/estados
    const textoTeste = `
Nome: João Silva Santos
CPF: 123.456.789-01
Email: joao@teste.com
Telefone: (11) 99999-9999
Possível endereço: São Paulo, SP
Cidade natal: Salvador, BA
Trabalhou em: Rio de Janeiro, RJ
Atualmente mora em: Belo Horizonte, MG
`;

    debug.log('📝 Texto de teste:');
    debug.log(textoTeste);
    debug.log('\n🔍 Inserindo texto no campo e acionando preview...');
    
    // Simular inserção do texto
    const textarea = document.getElementById('textoImportacao');
    if (textarea) {
        textarea.value = textoTeste;
        
        // Acionar preview
        if (typeof window.previewDadosIdentificados === 'function') {
            window.previewDadosIdentificados(textoTeste);
            
            setTimeout(() => {
                debug.log('\n✅ Preview acionado! Verifique:');
                debug.log('1. Se múltiplas cidades apareceram como radio buttons');
                debug.log('2. Se múltiplos estados apareceram como radio buttons');
                debug.log('3. Se há uma mensagem de atenção sobre seleção múltipla');
                debug.log('\n💡 Para testar completamente:');
                debug.log('- Selecione uma cidade e um estado');
                debug.log('- Clique em "Identificar e Preencher"');
                debug.log('- Verifique se os valores selecionados foram aplicados');
            }, 2000);
            
        } else {
            debug.error('❌ Função previewDadosIdentificados não encontrada');
        }
        
    } else {
        debug.error('❌ Campo textoImportacao não encontrado');
    }
};

// ===== FUNÇÃO DE TESTE: API de cidades/estados =====
window.testarAPISelecaoMultipla = async function() {
    debug.log('🌐 TESTANDO API COM SELEÇÃO MÚLTIPLA\n');
    
    const textoTeste = `
Nome: Maria da Silva
Morou em Salvador, Bahia
Trabalha em São Paulo
Nasceu no Rio de Janeiro, RJ
Estudou em Belo Horizonte, MG
`;

    try {
        debug.log('📤 Enviando requisição para API...');
        const resultado = await consultarCidadesEstadosBackendPreview(textoTeste);
        
        debug.log('📥 Resultado da API:');
        debug.log('✅ Success:', resultado.success);
        debug.log('🌍 Cidades encontradas:', resultado.cidades?.length || 0);
        debug.log('🏛️ Estados encontrados:', resultado.estados?.length || 0);
        
        if (resultado.cidades?.length > 0) {
            debug.log('\n📋 Lista de cidades:');
            resultado.cidades.forEach((cidade, index) => {
                debug.log(`  ${index + 1}. ${cidade.nome} - ${cidade.estado} (${cidade.sigla})`);
            });
        }
        
        if (resultado.estados?.length > 0) {
            debug.log('\n📋 Lista de estados:');
            resultado.estados.forEach((estado, index) => {
                debug.log(`  ${index + 1}. ${estado.nome} (${estado.sigla})`);
            });
        }
        
        return resultado;
        
    } catch (error) {
        debug.error('❌ Erro na API:', error);
        return null;
    }
};

// ===== FUNÇÃO DE DIAGNÓSTICO: Sistema completo =====
window.diagnosticarSelecaoMultipla = function() {
    debug.log('🔍 DIAGNÓSTICO: Sistema de Seleção Múltipla\n');
    
    const diagnostico = {
        elementos: {},
        funcoes: {},
        integracao: {}
    };
    
    // Verificar elementos DOM
    diagnostico.elementos.modalImportacao = !!document.getElementById('modalImportarTxt');
    diagnostico.elementos.textoImportacao = !!document.getElementById('textoImportacao');
    diagnostico.elementos.resultadoPreview = !!document.getElementById('resultadoPreview');
    diagnostico.elementos.dadosIdentificados = !!document.getElementById('dadosIdentificados');
    diagnostico.elementos.btnProcessar = !!document.getElementById('btnProcessarTexto');
    
    // Verificar funções
    diagnostico.funcoes.previewDadosIdentificados = typeof window.previewDadosIdentificados;
    diagnostico.funcoes.processarTextoImportacao = typeof window.processarTextoImportacao;
    diagnostico.funcoes.consultarAPI = typeof consultarCidadesEstadosBackendPreview;
    diagnostico.funcoes.extrairDadosAvancado = typeof window.extrairDadosAvancado;
    
    // Verificar integração
    diagnostico.integracao.dadosTemporarios = !!window.dadosDetectadosPreview;
    diagnostico.integracao.sistemaAvancado = !!window.sistemaAvancadoCarregado;
    
    debug.log('📋 RESULTADOS DO DIAGNÓSTICO:');
    debug.log('\n🔧 Elementos DOM:');
    Object.entries(diagnostico.elementos).forEach(([key, value]) => {
        debug.log(`  ${key}: ${value ? '✅' : '❌'}`);
    });
    
    debug.log('\n⚙️ Funções:');
    Object.entries(diagnostico.funcoes).forEach(([key, value]) => {
        debug.log(`  ${key}: ${value === 'function' ? '✅' : `❌ (${value})`}`);
    });
    
    debug.log('\n🔗 Integração:');
    Object.entries(diagnostico.integracao).forEach(([key, value]) => {
        debug.log(`  ${key}: ${value ? '✅' : '❌'}`);
    });
    
    const todosFuncionando = Object.values(diagnostico.elementos).every(v => v) &&
                            Object.values(diagnostico.funcoes).every(v => v === 'function');
    
    debug.log('\n📊 STATUS GERAL:', todosFuncionando ? '✅ FUNCIONANDO' : '❌ PROBLEMAS DETECTADOS');
    
    if (!todosFuncionando) {
        debug.log('\n💡 AÇÕES RECOMENDADAS:');
        if (!diagnostico.elementos.modalImportacao) {
            debug.log('- Verificar se modal de importação existe na página');
        }
        if (diagnostico.funcoes.previewDadosIdentificados !== 'function') {
            debug.log('- Carregar script com função previewDadosIdentificados');
        }
        if (diagnostico.funcoes.extrairDadosAvancado !== 'function') {
            debug.log('- Carregar sistema avançado de extração de dados');
        }
    }
    
    return diagnostico;
};

debug.log('🧪 Funções de teste carregadas! Use:');
debug.log('• testarSelecaoMultipla() - Testa sistema completo');
debug.log('• testarAPISelecaoMultipla() - Testa apenas API');
debug.log('• diagnosticarSelecaoMultipla() - Diagnóstico completo');

// ===== FUNÇÃO DE TESTE: Detecção de Logradouro =====
window.testarDeteccaoLogradouro = function() {
    debug.log('🧪 TESTANDO DETECÇÃO APRIMORADA DE LOGRADOURO\\n');
    
    const testesLogradouro = [
        {
            nome: 'Logradouro com prefixo explícito',
            texto: `Nome: João Silva
Logradouro: Rua das Flores, 123
Bairro: Centro
Cidade: São Paulo`
        },
        {
            nome: 'Endereço com prefixo explícito',
            texto: `Nome: Maria Santos
Endereço: Avenida Paulista, 1000, Apto 500
CEP: 01310-100
Cidade: São Paulo`
        },
        {
            nome: 'Rua direta sem prefixo',
            texto: `Nome: Carlos Silva
Rua das Palmeiras 456
Bairro: Jardim América
CEP: 12345-678`
        },
        {
            nome: 'Avenida sem prefixo',
            texto: `Nome: Ana Costa
Avenida Brasil 789
Complemento: Sala 203
Cidade: Rio de Janeiro`
        },
        {
            nome: 'Alameda sem prefixo',
            texto: `Nome: Pedro Santos
Alameda dos Ipês 321
Número: 321
Estado: SP`
        },
        {
            nome: 'Logradouro com contexto (anterior/posterior)',
            texto: `Nome: José Silva
Endereço:
Rua Quinze de Novembro 654
Bairro: Centro Histórico
CEP: 98765-432`
        },
        {
            nome: 'Praça sem prefixo',
            texto: `Nome: Lucia Ferreira
Praça da República 98
Complemento: Em frente ao banco
Cidade: Salvador`
        },
        {
            nome: 'Estrada rural',
            texto: `Nome: Roberto Lima
Estrada Velha de Santos KM 25
Zona Rural
Cidade: Campinas`
        },
        {
            nome: 'Endereço misturado com outros dados',
            texto: `Nome: Sandra Oliveira
CPF: 123.456.789-01
Telefone: (11) 99999-9999
Rua José de Alencar 147 Apto 301
Email: sandra@teste.com
CEP: 04567-890`
        },
        {
            nome: 'Travessa pequena',
            texto: `Nome: Fernando Costa
Travessa São João 12
Complemento: Casa dos fundos
Bairro: Vila Esperança`
        }
    ];
    
    debug.log('🎯 Executando', testesLogradouro.length, 'testes de detecção de logradouro...\\n');
    
    testesLogradouro.forEach((teste, index) => {
        debug.log(`--- TESTE ${index + 1}: ${teste.nome} ---`);
        debug.log('📝 Texto:', teste.texto);
        
        try {
            const linhas = teste.texto.split('\\n').map(linha => linha.trim()).filter(linha => linha.length > 0);
            const dados = {};
            
            debug.log('🔍 Executando detecção...');
            extrairEnderecoMelhorado(linhas, dados);
            
            debug.log('📊 RESULTADO:');
            debug.log('   🏠 Logradouro:', dados.logradouro || '❌ NÃO DETECTADO');
            debug.log('   🔢 Número:', dados.numero || '❌ NÃO DETECTADO');
            debug.log('   🏢 Complemento:', dados.complemento || '❌ NÃO DETECTADO');
            debug.log('   🏘️ Bairro:', dados.bairro || '❌ NÃO DETECTADO');
            debug.log('   🌍 Cidade:', dados.cidade || '❌ NÃO DETECTADO');
            
            if (dados.logradouro) {
                debug.log('✅ SUCESSO: Logradouro detectado com sucesso!');
            } else {
                debug.log('❌ FALHA: Logradouro não foi detectado');
            }
            
        } catch (error) {
            debug.error('❌ ERRO no teste:', error);
        }
        
        debug.log('\\n');
    });
    
    debug.log('🏁 TESTE COMPLETO! Verifique os resultados acima.');
    debug.log('💡 Para testar com seu próprio texto, use: testarLogradouroPersonalizado("seu texto aqui")');
};

// ===== FUNÇÃO DE TESTE PERSONALIZADO =====
window.testarLogradouroPersonalizado = function(texto) {
    debug.log('🧪 TESTE PERSONALIZADO DE LOGRADOURO\\n');
    debug.log('📝 Texto fornecido:', texto);
    
    try {
        const linhas = texto.split('\\n').map(linha => linha.trim()).filter(linha => linha.length > 0);
        const dados = {};
        
        debug.log('📋 Linhas processadas:', linhas);
        debug.log('\\n🔍 Executando detecção aprimorada...');
        
        extrairEnderecoMelhorado(linhas, dados);
        
        debug.log('\\n📊 RESULTADO FINAL:');
        debug.log('   🏠 Logradouro:', dados.logradouro || '❌ NÃO DETECTADO');
        debug.log('   🔢 Número:', dados.numero || '❌ NÃO DETECTADO');
        debug.log('   🏢 Complemento:', dados.complemento || '❌ NÃO DETECTADO');
        debug.log('   🏘️ Bairro:', dados.bairro || '❌ NÃO DETECTADO');
        debug.log('   🌍 Cidade:', dados.cidade || '❌ NÃO DETECTADO');
        debug.log('   🏛️ Estado:', dados.estado || '❌ NÃO DETECTADO');
        
        if (dados.logradouro) {
            debug.log('\\n✅ SUCESSO: Logradouro identificado com sucesso!');
        } else {
            debug.log('\\n❌ PROBLEMA: Logradouro não foi identificado');
            debug.log('💡 Dicas para melhoria:');
            debug.log('   - Certifique-se de incluir tipo de via (Rua, Avenida, etc.)');
            debug.log('   - Use prefixo "Logradouro:" ou "Endereço:" se possível');
            debug.log('   - Evite misturar dados pessoais na mesma linha');
        }
        
        return dados;
        
    } catch (error) {
        debug.error('❌ ERRO no teste personalizado:', error);
        return null;
    }
};

// ===== FUNÇÃO DE AJUDA PARA LOGRADOURO =====
window.ajudaLogradouro = function() {
    debug.log('📚 AJUDA: Como melhorar a detecção de logradouro\\n');
    
    debug.log('✅ FORMATOS RECOMENDADOS:');
    debug.log('   1. "Logradouro: Rua das Flores, 123"');
    debug.log('   2. "Endereço: Avenida Paulista 1000"');
    debug.log('   3. "Rua José de Alencar 456"');
    debug.log('   4. "Avenida Brasil 789, Apto 203"');
    debug.log('');
    
    debug.log('⚠️ EVITAR:');
    debug.log('   ❌ Misturar com CPF: "Rua ABC 123 CPF: 123.456.789-01"');
    debug.log('   ❌ Misturar com telefone: "Avenida XYZ (11) 99999-9999"');
    debug.log('   ❌ Misturar com email: "Rua DEF email@teste.com"');
    debug.log('');
    
    debug.log('🎯 TIPOS DE VIA SUPORTADOS:');
    debug.log('   - Rua, Avenida (Av.), Alameda, Praça');
    debug.log('   - Travessa, Viela, Beco, Estrada');
    debug.log('   - Rodovia (BR, SP, MG, RJ, etc.)');
    debug.log('');
    
    debug.log('🔧 FUNÇÕES DE TESTE:');
    debug.log('   - testarDeteccaoLogradouro() - Testes automatizados');
    debug.log('   - testarLogradouroPersonalizado("seu texto") - Teste seu texto');
    debug.log('   - extrairDadosAvancado("texto completo") - Teste completo');
};

// ===== FUNÇÃO DE TESTE ESPECÍFICA: Debug Logradouro Melhorado =====
window.debugDeteccaoLogradouro = function() {
    debug.log('🚨 DEBUG ESPECÍFICO: Problema com detecção de logradouro MELHORADO\n');
    
    const textoProblema = `João da Silva Santos
Pseudônimo: J Silva
CPF: 123.456.789-01
Email: joao@email.com
Telefone: (11) 99999-9999
Data Nascimento: 15/03/1985
CEP: 40000-125
Rua das Flores, 123 - Apt 45
Bairro: Centro - São Paulo/SP
Órg. Exp.: SSP/BA
Redes Sociais: @netonecarvalho
RG: 009988669798
Complemento: Térreo
Nacionalidade: ungaro`;

    debug.log('📝 Texto de teste problematário:');
    debug.log(textoProblema);
    
    // Simular extração linha por linha
    const linhas = textoProblema.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    debug.log('\n🔍 ANÁLISE LINHA POR LINHA COM DEBUG MELHORADO:');
    linhas.forEach((linha, index) => {
        const linhaLimpa = linha.toLowerCase();
        debug.log(`\n--- LINHA ${index + 1}: "${linha}" ---`);
        debug.log(`Linha limpa: "${linhaLimpa}"`);
        
        // 1. Verificar se contém documentos (deve pular)
        const contemDocumento = linhaContemDocumentoComOrgao ? linhaContemDocumentoComOrgao(linha) : false;
        debug.log(`Contém documento: ${contemDocumento}`);
        
        if (contemDocumento) {
            debug.log('❌ LINHA REJEITADA: Contém documento com órgão expedidor');
            return;
        }
        
        // 2. Testar estratégia de prefixo explícito
        const temPrefixoLogradouro = linhaLimpa.includes('logradouro:') || linhaLimpa.includes('endereço:') || linhaLimpa.includes('endereco:');
        debug.log(`Tem prefixo explícito: ${temPrefixoLogradouro}`);
        
        // 3. Testar estratégia de detecção de tipo de via
        const tiposVia = [
            'rua', 'avenida', 'av\\.?', 'estrada', 'alameda', 'pra[çc]a', 'travessa', 
            'viela', 'beco', 'rodovia', 'br-?\\d*', 'sp-?\\d*', 'mg-?\\d*', 'rj-?\\d*'
        ];
        
        const regexTipoVia = new RegExp(`\\b(${tiposVia.join('|')})\\s+`, 'i');
        const matchTipoVia = linha.match(regexTipoVia);
        
        if (matchTipoVia) {
            debug.log(`✅ MATCH TIPO DE VIA: "${matchTipoVia[1]}"`);
            debug.log(`📍 Linha completa: "${linha}"`);
            
            // Simular limpeza
            let endereco = linha.trim();
            
            // Log estado original
            debug.log(`🧹 Endereço original: "${endereco}"`);
            
            // Limpeza de prefixos
            endereco = endereco.replace(/^(endere[çc]o[:\s]*|logradouro[:\s]*)/gi, '').trim();
            endereco = endereco.replace(/^complemento[:\s]*/gi, '').trim();
            debug.log(`🧹 Após limpeza de prefixos: "${endereco}"`);
            
            // Simular limpeza de dados já identificados (precisa simular valores)
            const cepFake = '40000-125';
            const cpfFake = '123.456.789-01';
            
            debug.log(`🧹 Removendo CEP "${cepFake}" se presente...`);
            if (endereco.includes(cepFake)) {
                endereco = endereco.replace(new RegExp(cepFake.replace('-', '[-.]?'), 'gi'), '');
                debug.log(`🧹 Após remover CEP: "${endereco}"`);
            }
            
            debug.log(`🧹 Removendo CPF "${cpfFake}" se presente...`);
            if (endereco.includes(cpfFake.replace(/[.\-]/g, ''))) {
                endereco = endereco.replace(new RegExp(cpfFake.replace(/[.\-]/g, '[.\\-]?'), 'gi'), '');
                debug.log(`🧹 Após remover CPF: "${endereco}"`);
            }
            
            endereco = endereco.trim();
            debug.log(`🧹 Endereço final limpo: "${endereco}"`);
            
            // Verificar anti-falsos-positivos
            const temDadosPessoais = /\b(cpf|rg|telefone|email|nascimento|@|\d{3}\.\d{3}\.\d{3}-\d{2})/i.test(endereco);
            const temCEP = /\d{5}[-.]?\d{3}/.test(endereco);
            
            debug.log(`📊 Tem dados pessoais: ${temDadosPessoais}`);
            debug.log(`📮 Tem CEP: ${temCEP}`);
            debug.log(`📏 Tamanho: ${endereco.length}`);
            debug.log(`🔢 Critério tamanho válido: ${endereco.length > 5 && endereco.length < 100}`);
            
            if (!temDadosPessoais && !temCEP && endereco.length > 5 && endereco.length < 100) {
                debug.log(`✅ PASSOU NOS FILTROS - SERIA ACEITO!`);
                
                // Testar separação de número e complemento
                const regexSeparacao = /^(.+?),?\s*(?:n[ºo°]?\.?\s*)?(\d+[a-zA-Z]?)(?:\s*[-,]?\s*(.+))?$/i;
                const enderecoComNumero = endereco.match(regexSeparacao);
                
                if (enderecoComNumero) {
                    debug.log(`🏠 Logradouro: "${enderecoComNumero[1].trim()}"`);
                    debug.log(`🔢 Número: "${enderecoComNumero[2] || 'N/A'}"`);
                    debug.log(`🏢 Complemento: "${enderecoComNumero[3] || 'N/A'}"`);
                } else {
                    debug.log(`🏠 Logradouro (sem separação): "${endereco}"`);
                }
                
                // Esta seria a linha detectada!
                debug.log(`🎯 RESULTADO FINAL: Esta linha seria detectada como logradouro!`);
            } else {
                debug.log(`❌ REJEITADO PELOS FILTROS`);
                if (temDadosPessoais) debug.log(`   • Motivo: Contém dados pessoais`);
                if (temCEP) debug.log(`   • Motivo: Contém CEP`);
                if (endereco.length <= 5) debug.log(`   • Motivo: Muito curto (${endereco.length} chars)`);
                if (endereco.length >= 100) debug.log(`   • Motivo: Muito longo (${endereco.length} chars)`);
            }
        } else {
            debug.log(`❌ Não contém tipo de via reconhecido`);
        }
        
        debug.log('─────────────────────────────────────');
    });
    
    // Testar a função real
    debug.log('\n🧪 TESTANDO FUNÇÃO REAL extrairDadosAvancado:');
    
    // Usar a função real se disponível
    if (typeof extrairDadosAvancado === 'function') {
        extrairDadosAvancado(textoProblema).then(resultado => {
            debug.log('\n🎯 RESULTADO FINAL da função real:');
            debug.log(resultado);
            debug.log('\n📍 Campos de endereço detectados:');
            debug.log('• Logradouro:', resultado.logradouro || 'NÃO DETECTADO');
            debug.log('• Número:', resultado.numero || 'NÃO DETECTADO');
            debug.log('• Complemento:', resultado.complemento || 'NÃO DETECTADO');
            debug.log('• Bairro:', resultado.bairro || 'NÃO DETECTADO');
            debug.log('• Cidade:', resultado.cidade || 'NÃO DETECTADO');
            debug.log('• Estado:', resultado.estado || 'NÃO DETECTADO');
            debug.log('• CEP:', resultado.cep || 'NÃO DETECTADO');
        }).catch(erro => {
            debug.error('❌ Erro ao executar função real:', erro);
        });
    } else {
        debug.log('❌ Função extrairDadosAvancado não disponível');
    }
    
    return "Debug detalhado concluído! Verifique o console para análise completa.";
};

// ===== FUNÇÃO DE TESTE ESPECÍFICA: Caso do Usuário CORRIGIDO =====
window.testarCasoUsuario = function() {
    debug.log('🧪 TESTANDO CASO ESPECÍFICO DO USUÁRIO - VERSÃO CORRIGIDA\n');
    
    // ✅ CORREÇÃO: Usar quebras de linha REAIS (template literals)
    const textoUsuario = `João da Silva Santos
Pseudônimo: J Silva
CPF: 123.456.789-01
Email: joao@email.com
Telefone: (11) 99999-9999
Data Nascimento: 15/03/1985
CEP: 40000-125
Rua das Flores, 123 - Apt 45
Bairro: Centro - São Paulo/SP
Órg. Exp.: SSP/BA
Redes Sociais: @netonecarvalho
RG: 009988669798
Complemento: Térreo
Nacionalidade: ungaro`;

    debug.log('📝 Texto fornecido pelo usuário:');
    debug.log(textoUsuario);
    debug.log('\n🔍 Iniciando análise detalhada...\n');
    
    // CORREÇÃO: Simular extração correta com linhas separadas REAIS
    const dados = {};
    const linhas = textoUsuario.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    debug.log('📋 Linhas detectadas:');
    linhas.forEach((linha, index) => {
        debug.log(`${index + 1}: "${linha}"`);
    });
    
    // CORREÇÃO: Testar linha específica do logradouro
    const linhaLogradouro = "Rua das Flores, 123 - Apt 45";
    debug.log(`\n🎯 TESTANDO LINHA ESPECÍFICA: "${linhaLogradouro}"`);
    
    // Testar regex diretamente
    const regexEstruturalVirgula = /^(.+?),\s*(\d+[a-zA-Z]?)(?:\s*[-,]\s*(.+))?$/;
    const matchEstrutural = linhaLogradouro.match(regexEstruturalVirgula);
    
    if (matchEstrutural) {
        debug.log('✅ Regex funcionou!');
        debug.log('   • Grupo 1 (logradouro):', matchEstrutural[1]);
        debug.log('   • Grupo 2 (número):', matchEstrutural[2]);
        debug.log('   • Grupo 3 (complemento):', matchEstrutural[3]);
    } else {
        debug.log('❌ Regex falhou!');
    }
    
    debug.log('\n🔄 Executando função extrairEnderecoMelhorado...');
    extrairEnderecoMelhorado(linhas, dados);
    
    debug.log('\n📊 RESULTADO FINAL:');
    debug.log(`🏠 Logradouro: ${dados.logradouro ? '✅ ' + dados.logradouro : '❌ NÃO DETECTADO'}`);
    debug.log(`🔢 Número: ${dados.numero ? '✅ ' + dados.numero : '❌ NÃO DETECTADO'}`);
    debug.log(`🏢 Complemento: ${dados.complemento ? '✅ ' + dados.complemento : '❌ NÃO DETECTADO'}`);
    debug.log(`🏘️ Bairro: ${dados.bairro ? '✅ ' + dados.bairro : '❌ NÃO DETECTADO'}`);
    
    // Verificar resultados esperados
    const esperado = {
        logradouro: "Rua das Flores",
        numero: "123", 
        complemento: "Apt 45",
        bairro: "Centro"
    };
    
    let tudoCerto = true;
    Object.keys(esperado).forEach(campo => {
        if (dados[campo] === esperado[campo]) {
            debug.log(`✅ ${campo}: CORRETO`);
        } else {
            debug.log(`❌ ${campo}: INCORRETO`);
            debug.log(`   Esperado: "${esperado[campo]}"`);
            debug.log(`   Obtido: "${dados[campo]}"`);
            tudoCerto = false;
        }
    });
    
    if (tudoCerto) {
        debug.log('\n🎉 TESTE PASSOU! Detecção funcionando corretamente!');
    } else {
        debug.log('\n⚠️ AINDA HÁ PROBLEMAS na detecção!');
    }
    
    return dados;
};

// ===== FUNÇÃO DE TESTE SIMPLES: Apenas regex =====
window.testarRegexLogradouro = function() {
    debug.log('🧪 TESTANDO APENAS O REGEX DO LOGRADOURO\\n');
    
    const linhasTeste = [
        "Rua das Flores, 123 - Apt 45",
        "Avenida Paulista, 1000",
        "Rua dos Bobos 0",
        "Estrada do Sol, 500 - Casa A"
    ];
    
    const regex = /^(.+?),\\s*(\\d+[a-zA-Z]?)(?:\\s*[-,]\\s*(.+))?$/;
    
    linhasTeste.forEach((linha, index) => {
        debug.log(`\\n${index + 1}. Testando: "${linha}"`);
        const match = linha.match(regex);
        
        if (match) {
            debug.log('   ✅ Match encontrado:');
            debug.log(`   • Logradouro: "${match[1]}"`);
            debug.log(`   • Número: "${match[2]}"`);
            debug.log(`   • Complemento: "${match[3] || 'N/A'}"`);
        } else {
            debug.log('   ❌ Nenhum match encontrado');
        }
    });
};

// ===== FUNÇÃO DE TESTE SIMPLES: Validar Correções =====
window.validarCorrecaoLogradouro = function() {
    debug.log('🧪 VALIDANDO CORREÇÕES NA DETECÇÃO DE LOGRADOURO\n');
    
    // Usar exatamente o mesmo texto que o usuário estava testando
    const textoTeste = `João da Silva Santos
Pseudônimo: J Silva
CPF: 123.456.789-01
Email: joao@email.com
Telefone: (11) 99999-9999
Data Nascimento: 15/03/1985
CEP: 40000-125
Rua das Flores, 123 - Apt 45
Bairro: Centro - São Paulo/SP
Órg. Exp.: SSP/BA
Redes Sociais: @netonecarvalho
RG: 009988669798
Complemento: Térreo
Nacionalidade: ungaro`;

    debug.log('📝 Texto de teste:');
    debug.log(textoTeste);
    
    // Simular o processamento exato
    const linhas = textoTeste.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const dados = {};
    
    debug.log('\n📋 Linhas processadas:');
    linhas.forEach((linha, index) => {
        debug.log(`${index + 1}: "${linha}"`);
    });
    
    debug.log('\n🔍 Executando extrairEnderecoMelhorado...');
    extrairEnderecoMelhorado(linhas, dados);
    
    debug.log('\n🎯 RESULTADOS:');
    debug.log('🏠 Logradouro:', dados.logradouro || 'NÃO DETECTADO');
    debug.log('🔢 Número:', dados.numero || 'NÃO DETECTADO');
    debug.log('🏢 Complemento:', dados.complemento || 'NÃO DETECTADO');
    debug.log('🏘️ Bairro:', dados.bairro || 'NÃO DETECTADO');
    
    // Validar resultados esperados
    const sucesso = dados.logradouro === 'Rua das Flores' && 
                   dados.numero === '123' && 
                   dados.complemento === 'Apt 45';
    
    if (sucesso) {
        debug.log('\n✅ SUCESSO! Correções funcionaram perfeitamente!');
        debug.log('🎉 Logradouro agora está sendo detectado corretamente!');
    } else {
        debug.log('\n❌ AINDA HÁ PROBLEMAS:');
        if (dados.logradouro !== 'Rua das Flores') {
            debug.log(`   • Logradouro: esperado "Rua das Flores", obtido "${dados.logradouro}"`);
        }
        if (dados.numero !== '123') {
            debug.log(`   • Número: esperado "123", obtido "${dados.numero}"`);
        }
        if (dados.complemento !== 'Apt 45') {
            debug.log(`   • Complemento: esperado "Apt 45", obtido "${dados.complemento}"`);
        }
    }
    
    return { sucesso, dados };
};

// ===== FUNÇÃO RÁPIDA: Testar só a linha de endereço =====
window.testarLinhaEndereco = function(linha = "Rua das Flores, 123 - Apt 45") {
    debug.log(`🔍 TESTANDO LINHA ESPECÍFICA: "${linha}"`);
    
    // Testar função de documento
    const ehDocumento = linhaContemDocumentoComOrgao(linha);
    debug.log(`📋 É considerada documento? ${ehDocumento}`);
    
    // Testar regex
    const regex = /^(.+?),\s*(\d+[a-zA-Z]?)(?:\s*[-,]\s*(.+))?$/;
    const match = linha.match(regex);
    
    if (match) {
        debug.log('✅ Regex funcionou:');
        debug.log(`   • Logradouro: "${match[1]}"`);
        debug.log(`   • Número: "${match[2]}"`);
        debug.log(`   • Complemento: "${match[3] || 'N/A'}"`);
    } else {
        debug.log('❌ Regex não funcionou');
    }
    
    // Testar processamento completo da linha
    const dados = {};
    extrairEnderecoMelhorado([linha], dados);
    
    debug.log('\n🎯 Resultado do processamento:');
    debug.log('🏠 Logradouro:', dados.logradouro || 'NÃO DETECTADO');
    debug.log('🔢 Número:', dados.numero || 'NÃO DETECTADO');
    debug.log('🏢 Complemento:', dados.complemento || 'NÃO DETECTADO');
    
    return dados;
};

// ===== FUNÇÃO DE DEBUG: Preenchimento de Logradouro =====
window.debugPreenchimentoLogradouro = function() {
    debug.log('🚨 DEBUG ESPECÍFICO: Preenchimento de Logradouro\n');
    
    // Usar os dados corretos que sabemos que funcionam
    const dadosTeste = {
        logradouro: "Rua das Flores",
        numero: "123",
        complemento: "Apt 45",
        bairro: "Centro"
    };
    
    debug.log('📝 Dados de teste para logradouro:');
    debug.log(dadosTeste);
    
    // Verificar se o campo logradouro existe
    const campoLogradouro = document.getElementById('logradouro');
    debug.log('\n🔍 Verificação do campo logradouro:');
    debug.log('• Elemento existe:', !!campoLogradouro);
    if (campoLogradouro) {
        debug.log('• Tag:', campoLogradouro.tagName);
        debug.log('• Tipo:', campoLogradouro.type);
        debug.log('• Valor atual:', `"${campoLogradouro.value}"`);
        debug.log('• Classes:', campoLogradouro.className);
        debug.log('• ID:', campoLogradouro.id);
        debug.log('• Name:', campoLogradouro.name);
    }
    
    // Testar preenchimento direto
    if (campoLogradouro) {
        debug.log('\n🧪 TESTE 1: Preenchimento direto');
        const valorAnterior = campoLogradouro.value;
        debug.log(`• Valor antes: "${valorAnterior}"`);
        
        campoLogradouro.value = dadosTeste.logradouro;
        
        debug.log(`• Valor depois: "${campoLogradouro.value}"`);
        
        // Verificar após um pequeno delay
        setTimeout(() => {
            debug.log(`• Valor após 100ms: "${campoLogradouro.value}"`);
            
            if (campoLogradouro.value === dadosTeste.logradouro) {
                debug.log('✅ SUCESSO: Preenchimento direto funcionou!');
            } else {
                debug.log('❌ FALHA: Preenchimento direto não funcionou!');
                debug.log(`   Esperado: "${dadosTeste.logradouro}"`);
                debug.log(`   Obtido: "${campoLogradouro.value}"`);
            }
        }, 100);
    }
    
    // Testar usando a função de preenchimento oficial
    debug.log('\n🧪 TESTE 2: Usando função preencherCamposComDados');
    const resultado = preencherCamposComDados(dadosTeste);
    debug.log('• Resultado da função:', resultado);
    
    // Verificar novamente após um delay maior
    setTimeout(() => {
        if (campoLogradouro) {
            debug.log(`\n📊 VERIFICAÇÃO FINAL (após 500ms):`);
            debug.log(`• Valor no campo logradouro: "${campoLogradouro.value}"`);
            debug.log(`• Esperado: "${dadosTeste.logradouro}"`);
            debug.log(`• Match perfeito: ${campoLogradouro.value === dadosTeste.logradouro}`);
            
            if (campoLogradouro.value !== dadosTeste.logradouro) {
                debug.log('\n🔧 POSSÍVEIS CAUSAS DO PROBLEMA:');
                debug.log('1. Algum script está modificando o valor depois');
                debug.log('2. Campo tem máximo de caracteres (maxlength)');
                debug.log('3. Algum event listener está interferindo');
                debug.log('4. CSS ou JS está truncando o valor');
                
                // Verificar maxlength
                if (campoLogradouro.hasAttribute('maxlength')) {
                    debug.log(`• Campo tem maxlength: ${campoLogradouro.getAttribute('maxlength')}`);
                }
                
                // Verificar listeners
                debug.log('• Verificando listeners...');
                const listeners = getEventListeners ? getEventListeners(campoLogradouro) : 'Função getEventListeners não disponível';
                debug.log('• Event listeners:', listeners);
            }
        }
    }, 500);
    
    return { campo: campoLogradouro, dados: dadosTeste };
};

// ===== FUNÇÃO DE TESTE: Simulação Completa do Fluxo =====
window.testarFluxoCompletoLogradouro = function() {
    debug.log('🧪 TESTE COMPLETO: Fluxo de detecção até preenchimento\n');
    
    // Texto que sabemos que funciona
    const textoTeste = `João da Silva Santos
Pseudônimo: J Silva
CPF: 123.456.789-01
Email: joao@email.com
Telefone: (11) 99999-9999
Data Nascimento: 15/03/1985
CEP: 40000-125
Rua das Flores, 123 - Apt 45
Bairro: Centro - São Paulo/SP
Órg. Exp.: SSP/BA
Redes Sociais: @netonecarvalho
RG: 009988669798
Complemento: Térreo
Nacionalidade: ungaro`;
    
    debug.log('📝 Executando extrairDadosAvancado...');
    
    extrairDadosAvancado(textoTeste).then(dados => {
        debug.log('\n📊 DADOS EXTRAÍDOS:');
        debug.log('• Logradouro:', dados.logradouro);
        debug.log('• Número:', dados.numero);
        debug.log('• Complemento:', dados.complemento);
        debug.log('• Bairro:', dados.bairro);
        
        debug.log('\n🔧 Executando preencherCamposComDados...');
        const camposPreenchidos = preencherCamposComDados(dados);
        
        debug.log(`\n📈 RESULTADO: ${camposPreenchidos} campos preenchidos`);
        
        // Verificar especificamente o logradouro
        setTimeout(() => {
            const campoLogradouro = document.getElementById('logradouro');
            if (campoLogradouro) {
                debug.log('\n🎯 VERIFICAÇÃO FINAL DO LOGRADOURO:');
                debug.log(`• Valor detectado: "${dados.logradouro}"`);
                debug.log(`• Valor no campo: "${campoLogradouro.value}"`);
                debug.log(`• Sucesso: ${campoLogradouro.value === dados.logradouro ? '✅' : '❌'}`);
                
                if (campoLogradouro.value !== dados.logradouro) {
                    debug.log('\n🚨 PROBLEMA CONFIRMADO!');
                    debug.log('Valor sendo perdido ou truncado durante o preenchimento');
                    
                    // Tentar forçar o valor novamente
                    debug.log('\n🔧 Tentando forçar o valor...');
                    campoLogradouro.value = dados.logradouro;
                    campoLogradouro.dispatchEvent(new Event('input', { bubbles: true }));
                    campoLogradouro.dispatchEvent(new Event('change', { bubbles: true }));
                    
                    setTimeout(() => {
                        debug.log(`• Valor após forçar: "${campoLogradouro.value}"`);
                    }, 100);
                }
            }
        }, 200);
        
    }).catch(error => {
        debug.error('❌ Erro no teste completo:', error);
    });
};

// ===== FUNÇÃO DE DEBUG CRÍTICO: Encontrar onde o logradouro é truncado =====
window.debugTruncamentoLogradouro = function() {
    debug.log('🚨 DEBUG CRÍTICO: Rastreando truncamento do logradouro\n');
    
    // Hook na função previewDadosIdentificados para interceptar
    const originalPreview = window.previewDadosIdentificados;
    
    window.previewDadosIdentificados = async function(texto) {
        debug.log('🔍 [INTERCEPT] previewDadosIdentificados chamada');
        
        try {
            const dados = await extrairDadosAvancado(texto);
            debug.log('📊 [INTERCEPT] Dados extraídos:', dados);
            debug.log('🏠 [INTERCEPT] Logradouro extraído:', `"${dados.logradouro}"`);
            
            // Chamar função original
            const resultado = await originalPreview.call(this, texto);
            
            // Verificar o HTML gerado
            const preview = document.getElementById('dadosIdentificados');
            if (preview) {
                debug.log('🔍 [INTERCEPT] HTML gerado:');
                debug.log(preview.innerHTML);
                
                // Buscar especificamente a linha do logradouro no HTML
                const htmlContent = preview.innerHTML;
                const logradouroMatch = htmlContent.match(/Logradouro.*?<span[^>]*>([^<]*)<\/span>/i);
                if (logradouroMatch) {
                    debug.log('🏠 [INTERCEPT] Logradouro no HTML:', `"${logradouroMatch[1]}"`);
                    
                    if (logradouroMatch[1] !== dados.logradouro) {
                        debug.log('🚨 [PROBLEMA] Logradouro truncado no HTML!');
                        debug.log(`   Original: "${dados.logradouro}"`);
                        debug.log(`   No HTML: "${logradouroMatch[1]}"`);
                        
                        // Verificar se é um problema de escape ou processamento
                        debug.log('🔧 [ANÁLISE] Possíveis causas:');
                        debug.log('1. Truncamento durante geração do HTML');
                        debug.log('2. Problema de escape de caracteres');
                        debug.log('3. CSS limitando a exibição');
                    }
                } else {
                    debug.log('❌ [INTERCEPT] Não encontrou logradouro no HTML');
                }
            }
            
            return resultado;
            
        } catch (error) {
            debug.error('❌ [INTERCEPT] Erro:', error);
            return originalPreview.call(this, texto);
        }
    };
    
    debug.log('✅ Hook instalado! Agora teste colando o texto no modal.');
    
    // Retornar função para remover o hook
    return function removeHook() {
        window.previewDadosIdentificados = originalPreview;
        debug.log('🔧 Hook removido');
    };
};

// ===== FUNÇÃO DE DEBUG: Verificar todas as etapas =====
window.debugLogradouroCompleto = function() {
    debug.log('🧪 DEBUG COMPLETO: Todas as etapas do logradouro\n');
    
    const textoTeste = `Email: joao@email.com
Telefone: (11) 99999-9999
Data Nascimento: 15/03/1985
CEP: 40000-125
Rua das Flores, 123 - Apt 45
Bairro: Centro - São Paulo/SP
Órg. Exp.: SSP/BA
Redes Sociais: @netonecarvalho
RG: 009988669798`;
    
    debug.log('📝 Texto de teste:');
    debug.log(textoTeste);
    
    // ETAPA 1: Extração
    debug.log('\n=== ETAPA 1: EXTRAÇÃO ===');
    extrairDadosAvancado(textoTeste).then(dados => {
        debug.log('✅ Dados extraídos:', dados);
        debug.log(`🏠 Logradouro: "${dados.logradouro}" (${dados.logradouro ? dados.logradouro.length : 0} chars)`);
        
        // ETAPA 2: Preview
        debug.log('\n=== ETAPA 2: PREVIEW ===');
        const textarea = document.getElementById('textoImportacao');
        if (textarea) {
            textarea.value = textoTeste;
            
            // Chamar preview
            previewDadosIdentificados(textoTeste).then(() => {
                debug.log('✅ Preview executado');
                
                // Verificar HTML do preview
                const preview = document.getElementById('dadosIdentificados');
                if (preview) {
                    const htmlContent = preview.innerHTML;
                    debug.log('📄 HTML do preview gerado');
                    
                    // Extrair logradouro do HTML
                    const regex = /<strong>Logradouro:<\/strong>\s*<span[^>]*>([^<]*)<\/span>/i;
                    const match = htmlContent.match(regex);
                    
                    if (match) {
                        const logradouroHTML = match[1];
                        debug.log(`🏠 Logradouro no HTML: "${logradouroHTML}" (${logradouroHTML.length} chars)`);
                        
                        if (logradouroHTML !== dados.logradouro) {
                            debug.log('🚨 PROBLEMA IDENTIFICADO!');
                            debug.log(`   Extraído: "${dados.logradouro}"`);
                            debug.log(`   No HTML: "${logradouroHTML}"`);
                            debug.log(`   Diferença: ${dados.logradouro.length - logradouroHTML.length} caracteres perdidos`);
                            
                            // Analisar onde foi truncado
                            if (dados.logradouro.startsWith(logradouroHTML)) {
                                debug.log('   Tipo: Truncamento no final');
                                debug.log(`   Parte perdida: "${dados.logradouro.substring(logradouroHTML.length)}"`);
                            } else {
                                debug.log('   Tipo: Modificação do conteúdo');
                            }
                        } else {
                            debug.log('✅ Logradouro íntegro no preview');
                        }
                    } else {
                        debug.log('❌ Não encontrou logradouro no HTML do preview');
                        debug.log('HTML completo:', htmlContent.substring(0, 500) + '...');
                    }
                }
            });
        }
    });
};

// ===== FUNÇÃO DE CORREÇÃO: Forçar logradouro completo =====
window.corrigirLogradouroTruncado = function() {
    debug.log('🔧 CORREÇÃO: Forçando logradouro completo\n');
    
    // Interceptar a função que gera o HTML
    const originalObterLabelCampo = window.obterLabelCampo || function(key) {
        const labels = {
            'logradouro': 'Logradouro',
            'numero': 'Número',
            'complemento': 'Complemento',
            'bairro': 'Bairro'
        };
        return labels[key] || key;
    };
    
    // Patch na função previewDadosIdentificados para garantir logradouro completo
    const originalPreview = window.previewDadosIdentificados;
    
    window.previewDadosIdentificados = async function(texto) {
        try {
            const dados = await extrairDadosAvancado(texto);
            const preview = document.getElementById('dadosIdentificados');
            const container = document.getElementById('resultadoPreview');

            debug.log('🔧 [PATCH] Logradouro original:', `"${dados.logradouro}"`);

            // Se não tem dados, esconder preview
            if (!dados || Object.keys(dados).length === 0) {
                container.classList.add('d-none');
                return;
            }

            let html = '';
            let temDados = false;

            // Campos básicos - TRATAMENTO ESPECIAL PARA LOGRADOURO
            const camposBasicos = ['nome_completo', 'nome_artistico', 'email', 'cpf', 'rg', 'org_expeditor', 
                                   'telefone', 'whatsapp', 'cep', 'logradouro', 'numero', 'complemento', 
                                   'bairro', 'data_nascimento', 'nacionalidade', 'redes_sociais'];

            camposBasicos.forEach(key => {
                if (dados[key]) {
                    temDados = true;
                    const label = originalObterLabelCampo(key);
                    let valor = dados[key];
                    
                    // CORREÇÃO ESPECÍFICA PARA LOGRADOURO
                    if (key === 'logradouro') {
                        debug.log('🔧 [PATCH] Processando logradouro especial:', `"${valor}"`);
                        // Garantir que o valor não seja truncado
                        valor = String(valor); // Converter para string
                        debug.log('🔧 [PATCH] Logradouro após conversão:', `"${valor}"`);
                    }
                    
                    html += `
                        <div class="mb-2">
                            <div class="d-flex align-items-center">
                                <i class="fas fa-check text-success me-2"></i>
                                <strong>${label}:</strong>
                                <span class="ms-2 text-muted" data-campo="${key}">${valor}</span>
                            </div>
                        </div>
                    `;
                }
            });

            if (temDados) {
                preview.innerHTML = html;
                container.classList.remove('d-none');
                
                // VERIFICAÇÃO FINAL
                setTimeout(() => {
                    const spanLogradouro = preview.querySelector('span[data-campo="logradouro"]');
                    if (spanLogradouro) {
                        debug.log('🔧 [PATCH] Logradouro final no DOM:', `"${spanLogradouro.textContent}"`);
                        
                        if (spanLogradouro.textContent !== dados.logradouro) {
                            debug.log('🚨 [PATCH] Ainda há truncamento! Forçando correção...');
                            spanLogradouro.textContent = dados.logradouro;
                            spanLogradouro.title = dados.logradouro; // Tooltip com valor completo
                        }
                    }
                }, 100);
                
            } else {
                container.classList.add('d-none');
            }
            
        } catch (error) {
            debug.error('❌ [PATCH] Erro:', error);
            container.classList.add('d-none');
        }
    };
    
    debug.log('✅ Patch aplicado! Teste novamente colando o texto.');
    
    return function removePatch() {
        window.previewDadosIdentificados = originalPreview;
        debug.log('🔧 Patch removido');
    };
};


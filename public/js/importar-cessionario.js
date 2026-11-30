/**
 * Sistema de Importação de Dados do Artista via TXT
 * compositor.top - Sistema de Contratos de Liberação
 */

document.addEventListener('DOMContentLoaded', function() {
    debug.log('🚀 [CESSIONARIO] DOM carregado, inicializando importador...');
    initImportadorTxtCessionario();
});

function initImportadorTxtCessionario() {
    debug.log('🔧 [CESSIONARIO] Iniciando configuração do importador...');

    // Função para configurar evento de clique
    function configurarEventoClique(botao, identificador) {
        debug.log(`✅ [CESSIONARIO] Configurando event listener para ${identificador}...`);
        botao.addEventListener('click', function() {
            debug.log(`🎯 [CESSIONARIO] Botão ${identificador} clicado! Criando modal...`);
            criarModalCessionario();

            const modal = new bootstrap.Modal(document.getElementById('modalImportarTxtCessionario'));
            debug.log('🎯 [CESSIONARIO] Modal criado, tentando abrir...');
            modal.show();

            setTimeout(() => {
                const textarea = document.getElementById('textoImportacaoCessionario');
                if (textarea) {
                    textarea.focus();
                    debug.log('✅ [CESSIONARIO] Focus aplicado ao textarea');
                } else {
                    debug.error('❌ [CESSIONARIO] Textarea não encontrado para focus');
                }
            }, 500);
        });
        debug.log(`✅ [CESSIONARIO] Event listener configurado para ${identificador}`);
    }

    // Configurar botão mobile
    const btnImportarTxtCessionario = document.getElementById('btn-importar-txt-cessionario');
    debug.log('🔍 [CESSIONARIO] Botão mobile encontrado:', !!btnImportarTxtCessionario);

    if (btnImportarTxtCessionario) {
        configurarEventoClique(btnImportarTxtCessionario, 'mobile');
    }

    // Configurar botão desktop
    const btnImportarTxtCessionarioDesktop = document.getElementById('btn-importar-txt-cessionario-desktop');
    debug.log('🔍 [CESSIONARIO] Botão desktop encontrado:', !!btnImportarTxtCessionarioDesktop);

    if (btnImportarTxtCessionarioDesktop) {
        configurarEventoClique(btnImportarTxtCessionarioDesktop, 'desktop');
    }

    // Se nenhum botão foi encontrado, tentar encontrar em um intervalo
    if (!btnImportarTxtCessionario && !btnImportarTxtCessionarioDesktop) {
        debug.error('❌ [CESSIONARIO] Nenhum botão encontrado!');

        let tentativas = 0;
        const intervalId = setInterval(() => {
            tentativas++;
            const btnMobile = document.getElementById('btn-importar-txt-cessionario');
            const btnDesktop = document.getElementById('btn-importar-txt-cessionario-desktop');

            if (btnMobile || btnDesktop) {
                debug.log(`✅ [CESSIONARIO] Botão(ões) encontrado(s) na tentativa ${tentativas}!`);
                clearInterval(intervalId);

                if (btnMobile) configurarEventoClique(btnMobile, 'mobile (tardio)');
                if (btnDesktop) configurarEventoClique(btnDesktop, 'desktop (tardio)');

            } else if (tentativas >= 10) {
                debug.error('❌ [CESSIONARIO] Botões não encontrados após 10 tentativas');
                clearInterval(intervalId);
            }
        }, 1000);
    }
}

function criarModalCessionario() {
    if (document.getElementById('modalImportarTxtCessionario')) {
        return;
    }

    const modalHTML = `
    <div class="modal fade" id="modalImportarTxtCessionario" tabindex="-1" aria-labelledby="modalImportarTxtCessionarioLabel" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header" style="background: linear-gradient(135deg, #5CBA7D 0%, #28a745 100%); color: white;">
            <h5 class="modal-title" id="modalImportarTxtCessionarioLabel">
              <i class="fas fa-file-text me-2"></i>Importar Dados do Artista via Texto
            </h5>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Fechar"></button>
          </div>
          <div class="modal-body">
            <div class="alert alert-success" role="alert">
              <i class="fas fa-info-circle me-2"></i>
              <strong>Como usar:</strong> Cole qualquer texto contendo os dados do artista/cessionário e o sistema identificará automaticamente as informações para preencher a Fase 5 - Dados do Artista.
            </div>
            <div class="mb-3">
              <label for="textoImportacaoCessionario" class="form-label"><strong>Cole o texto do artista aqui:</strong></label>
              <textarea class="form-control" id="textoImportacaoCessionario" rows="8"
                        placeholder="Exemplo:
Maria Silva Santos
Nome Artístico: Mari Silva
CPF: 987.654.321-00
Email: maria@email.com
Telefone: (11) 88888-8888
Data Nascimento: 22/08/1990
CEP: 01234-567
Rua das Palmeiras, 456 - Casa 2
Bairro Jardins - São Paulo/SP

Cole qualquer texto com dados do artista..."></textarea>
            </div>
            <div id="resultadoPreviewCessionario" class="d-none">
              <h6 class="text-success"><i class="fas fa-check-circle me-2"></i>Dados do Artista</h6>
              <h6 class="text-muted mt-2"><i class="fas fa-list me-2"></i>Campos Identificados:</h6>
              <div id="dadosIdentificadosCessionario" class="small text-muted"></div>
            </div>
          </div>
          <div class="modal-footer justify-content-between">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
              <i class="fas fa-times me-2"></i>Cancelar
            </button>
            <button type="button" class="btn btn-success" id="btnProcessarTextoCessionario">
              <i class="fas fa-magic me-2"></i>Identificar e Preencher
            </button>
          </div>
        </div>
      </div>
    </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    const textoImportacaoCessionario = document.getElementById('textoImportacaoCessionario');
    if (textoImportacaoCessionario) {
        // ✅ MELHORIA: Preview automático com debounce como na fase 1
        let previewTimeout = null;

        textoImportacaoCessionario.addEventListener('input', function(e) {
            clearTimeout(previewTimeout);
            previewTimeout = setTimeout(() => {
            previewDadosIdentificadosCessionario(e.target.value);
            }, 500); // Debounce de 500ms
        });

        debug.log('✅ [FASE 5] Preview automático configurado com debounce');
    }

    const btnProcessarCessionario = document.getElementById('btnProcessarTextoCessionario');
    if (btnProcessarCessionario) {
        btnProcessarCessionario.addEventListener('click', processarTextoImportacaoCessionario);
    }
}

function processarTextoImportacaoCessionario() {
    const texto = document.getElementById('textoImportacaoCessionario').value.trim();

    if (!texto) {
        Swal.fire({
            icon: 'warning',
            title: 'Texto vazio',
            text: 'Por favor, cole um texto contendo dados do artista.',
            confirmButtonColor: '#5CBA7D'
        });
        return;
    }

    Swal.fire({
        title: 'Processando Dados do Artista...',
        html: `
            <div class="text-center">
                <div class="spinner-border text-success mb-3" role="status">
                    <span class="visually-hidden">Carregando...</span>
              </div>
                <p class="mb-0">Analisando e importando informações do artista...</p>
                <small class="text-muted">Aguarde enquanto os dados são processados</small>
            </div>
        `,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false
    });

    const modal = bootstrap.Modal.getInstance(document.getElementById('modalImportarTxtCessionario'));
    if (modal) modal.hide();

    setTimeout(async () => {
        const dadosExtraidos = await extrairDadosAvancadoCessionario(texto);
        const camposPreenchidos = preencherCamposComDadosCessionario(dadosExtraidos);

        mostrarResultadoImportacaoCessionario(dadosExtraidos, camposPreenchidos);
    }, 1000);
}

/**
 * 🎯 SISTEMA INDEPENDENTE FASE 5 - SEM DEPENDÊNCIA DA FASE 1
 * Sistema completamente isolado para extração de dados do artista
 */
async function extrairDadosAvancadoCessionario(texto) {
    debug.log('🎨 [FASE 5 ISOLADA] Iniciando extração INDEPENDENTE...');
    debug.log('📝 [FASE 5 ISOLADA] Texto original:', texto.substring(0, 200) + '...');

    // ✅ SISTEMA COMPLETAMENTE ISOLADO - NÃO USA NADA DA FASE 1
    const dados = {};

    try {
        // 🔍 EXTRAÇÃO DEDICADA EXCLUSIVA PARA ARTISTA
        debug.log('🛡️ [FASE 5 ISOLADA] Usando sistema exclusivo (zero dependência Fase 1)');

        // Pré-processar texto
        const textoLimpo = preprocessarTextoArtista(texto);
        const linhas = textoLimpo.split(/[\n\r]+/).map(linha => linha.trim()).filter(linha => linha.length > 0);

        debug.log('📋 [FASE 5 ISOLADA] Linhas processadas:', linhas.length);

        // 1. NOME COMPLETO E ARTÍSTICO
        extrairNomesArtista(linhas, dados);

        // 2. CPF
        extrairCpfArtista(linhas, dados);

        // 3. CONTATOS
        extrairContatosArtista(linhas, dados);

        // 4. ENDEREÇO
        extrairEnderecoArtista(linhas, dados);

        // 5. DATA NASCIMENTO
        extrairDataNascimentoArtista(linhas, dados);

        debug.log('📊 [FASE 5 ISOLADA] Dados extraídos:', dados);

        // Mapear para formato final com prefixo artista_
        const dadosCessionario = {};

        const mapeamento = {
            'nome_completo': 'artista_nome_completo',
            'nome_artistico': 'artista_nome_artistico',
            'email': 'artista_email',
            'cpf': 'artista_cpf',
            'telefone': 'artista_telefone',
            'data_nascimento': 'artista_data_nascimento',
            'cep': 'artista_cep',
            'logradouro': 'artista_logradouro',
            'numero': 'artista_numero',
            'bairro': 'artista_bairro',
            'cidade': 'artista_cidade',
            'estado': 'artista_estado',
            'complemento': 'artista_complemento'
        };

        // Aplicar mapeamento com limpeza
        Object.keys(mapeamento).forEach(campoOriginal => {
            const campoDestino = mapeamento[campoOriginal];
            if (dados[campoOriginal]) {
                let valorLimpo = dados[campoOriginal];
                if (typeof valorLimpo === 'string') {
                    valorLimpo = limparCaracteresEspeciaisCessionario(valorLimpo);
                }
                dadosCessionario[campoDestino] = valorLimpo;
                debug.log(`✅ [FASE 5 ISOLADA] Mapeado ${campoOriginal} → ${campoDestino}: ${valorLimpo}`);
            }
        });

        // Se não encontrou nome artístico, usar nome completo
        if (dadosCessionario.artista_nome_completo && !dadosCessionario.artista_nome_artistico) {
            dadosCessionario.artista_nome_artistico = dadosCessionario.artista_nome_completo;
            debug.log('✅ [FASE 5 ISOLADA] Nome artístico preenchido com nome completo');
        }

        debug.log('📊 [FASE 5 ISOLADA] Dados finais mapeados:', dadosCessionario);
        return dadosCessionario;

    } catch (error) {
        debug.error('❌ [FASE 5 ISOLADA] Erro no sistema exclusivo:', error);
        debug.log('⚠️ [FASE 5 ISOLADA] Usando detecção básica como fallback');
        return extrairDadosBasicoCessionario(texto);
    }
}

/**
 * 🧹 PREPROCESSAMENTO EXCLUSIVO PARA ARTISTA
 */
function preprocessarTextoArtista(texto) {
    debug.log('🧹 [FASE 5 ISOLADA] Pré-processando texto...');

    // Normalizar quebras de linha e espaços
    let textoLimpo = texto
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .replace(/\t/g, ' ')
        .replace(/ {2,}/g, ' ');

    // Separar campos que estão grudados na mesma linha
    textoLimpo = textoLimpo
        .replace(/([a-záéíóúãõç]+)\s*:\s*([^\n]+)/gi, '$1: $2\n')
        .replace(/(\d{3}\.\d{3}\.\d{3}-\d{2})/g, '\nCPF: $1\n')
        .replace(/(\d{5}-\d{3})/g, '\nCEP: $1\n')
        .replace(/(\(\d{2}\)\s*\d{4,5}-\d{4})/g, '\nTelefone: $1\n')
        .replace(/([^\s]+@[^\s]+\.[^\s]+)/g, '\nEmail: $1\n');

    debug.log('✅ [FASE 5 ISOLADA] Texto pré-processado');
    return textoLimpo;
}

/**
 * 🎭 EXTRAÇÃO DE NOMES EXCLUSIVA PARA ARTISTA
 */
function extrairNomesArtista(linhas, dados) {
    debug.log('🎭 [FASE 5 ISOLADA] Extraindo nomes...');

    for (const linha of linhas) {
        // Nome completo
        const nomeMatch = linha.match(/(?:nome\s*completo|nome)\s*:?\s*(.+)/i);
        if (nomeMatch && !dados.nome_completo) {
            dados.nome_completo = nomeMatch[1].trim().replace(/[.,;:]+$/, '');
            debug.log('✅ [FASE 5 ISOLADA] Nome completo encontrado:', dados.nome_completo);
        }

        // Nome artístico
        const artisticoMatch = linha.match(/(?:nome\s*artístico|artístico|pseudônimo)\s*:?\s*(.+)/i);
        if (artisticoMatch && !dados.nome_artistico) {
            dados.nome_artistico = artisticoMatch[1].trim().replace(/[.,;:]+$/, '');
            debug.log('✅ [FASE 5 ISOLADA] Nome artístico encontrado:', dados.nome_artistico);
        }

        // Se for um nome sem rótulo e não temos nome completo
        if (!dados.nome_completo && /^[A-ZÁÉÍÓÚÃÕÇ][a-záéíóúãõç]+(\s+[A-ZÁÉÍÓÚÃÕÇ][a-záéíóúãõç]+)+$/.test(linha.trim())) {
            dados.nome_completo = linha.trim();
            debug.log('✅ [FASE 5 ISOLADA] Nome completo inferido:', dados.nome_completo);
        }
    }
}

/**
 * 🆔 EXTRAÇÃO DE CPF EXCLUSIVA PARA ARTISTA
 */
function extrairCpfArtista(linhas, dados) {
    debug.log('🆔 [FASE 5 ISOLADA] Extraindo CPF...');

    for (const linha of linhas) {
        const cpfMatch = linha.match(/(?:cpf\s*:?\s*)?(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/i);
        if (cpfMatch) {
            const cpf = cpfMatch[1].replace(/[^\d]/g, '');
            if (cpf.length === 11 && validarCpfArtista(cpf)) {
                dados.cpf = cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
                debug.log('✅ [FASE 5 ISOLADA] CPF válido encontrado:', dados.cpf);
                break;
            }
        }
    }
}

/**
 * 📞 EXTRAÇÃO DE CONTATOS EXCLUSIVA PARA ARTISTA
 */
function extrairContatosArtista(linhas, dados) {
    debug.log('📞 [FASE 5 ISOLADA] Extraindo contatos...');

    for (const linha of linhas) {
        // Email
        const emailMatch = linha.match(/(?:email|e-mail)\s*:?\s*([^\s]+@[^\s]+\.[^\s]+)/i) ||
                          linha.match(/([^\s]+@[^\s]+\.[^\s]+)/);
        if (emailMatch && !dados.email) {
            dados.email = emailMatch[1].trim().toLowerCase();
            debug.log('✅ [FASE 5 ISOLADA] Email encontrado:', dados.email);
        }

        // Telefone
        const telefoneMatch = linha.match(/(?:telefone|tel|fone|celular)\s*:?\s*(\(?\d{2}\)?\s*\d{4,5}-?\d{4})/i) ||
                             linha.match(/(\(?\d{2}\)?\s*\d{4,5}-?\d{4})/);
        if (telefoneMatch && !dados.telefone) {
            let telefone = telefoneMatch[1].replace(/[^\d]/g, '');
            if (telefone.length >= 10) {
                if (telefone.length === 11) {
                    telefone = telefone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
                } else {
                    telefone = telefone.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
                }
                dados.telefone = telefone;
                debug.log('✅ [FASE 5 ISOLADA] Telefone encontrado:', dados.telefone);
            }
        }
    }
}

/**
 * 🏠 EXTRAÇÃO DE ENDEREÇO EXCLUSIVA PARA ARTISTA
 */
function extrairEnderecoArtista(linhas, dados) {
    debug.log('🏠 [FASE 5 ISOLADA] Extraindo endereço...');

    for (const linha of linhas) {
        // CEP
        const cepMatch = linha.match(/(?:cep\s*:?\s*)?\b(\d{5}-?\d{3})\b/i);
        if (cepMatch && !dados.cep) {
            dados.cep = cepMatch[1].replace(/(\d{5})(\d{3})/, '$1-$2');
            debug.log('✅ [FASE 5 ISOLADA] CEP encontrado:', dados.cep);
        }

        // Logradouro
        const logradouroMatch = linha.match(/(?:rua|av|avenida|alameda|travessa|rod|rodovia|estrada)\s+(.+?)(?:\s*,\s*\d+|$)/i);
        if (logradouroMatch && !dados.logradouro) {
            dados.logradouro = logradouroMatch[0].trim().replace(/,.*$/, '');
            debug.log('✅ [FASE 5 ISOLADA] Logradouro encontrado:', dados.logradouro);
        }

        // Número
        const numeroMatch = linha.match(/(?:n[ºª°]?\s*|número\s*:?\s*)(\d+)/i) ||
                           linha.match(/,\s*(\d+)(?:\s*[,-]|$)/);
        if (numeroMatch && !dados.numero) {
            dados.numero = numeroMatch[1];
            debug.log('✅ [FASE 5 ISOLADA] Número encontrado:', dados.numero);
        }

        // Bairro
        const bairroMatch = linha.match(/(?:bairro|distrito)\s*:?\s*([^,\n]+)/i);
        if (bairroMatch && !dados.bairro) {
            dados.bairro = bairroMatch[1].trim();
            debug.log('✅ [FASE 5 ISOLADA] Bairro encontrado:', dados.bairro);
        }

        // Cidade
        const cidadeMatch = linha.match(/(?:cidade|município)\s*:?\s*([^,\n]+)/i);
        if (cidadeMatch && !dados.cidade) {
            dados.cidade = cidadeMatch[1].trim();
            debug.log('✅ [FASE 5 ISOLADA] Cidade encontrada:', dados.cidade);
        }

        // Estado
        const estadoMatch = linha.match(/(?:estado|uf)\s*:?\s*([A-Z]{2})/i) ||
                           linha.match(/\b([A-Z]{2})\b/);
        if (estadoMatch && !dados.estado) {
            dados.estado = estadoMatch[1].toUpperCase();
            debug.log('✅ [FASE 5 ISOLADA] Estado encontrado:', dados.estado);
        }

        // Complemento
        const complementoMatch = linha.match(/(?:complemento|apto|apartamento|bl|bloco|casa)\s*:?\s*([^,\n]+)/i);
        if (complementoMatch && !dados.complemento) {
            dados.complemento = complementoMatch[1].trim();
            debug.log('✅ [FASE 5 ISOLADA] Complemento encontrado:', dados.complemento);
        }
    }
}

/**
 * 📅 EXTRAÇÃO DE DATA NASCIMENTO EXCLUSIVA PARA ARTISTA
 */
function extrairDataNascimentoArtista(linhas, dados) {
    debug.log('📅 [FASE 5 ISOLADA] Extraindo data de nascimento...');

    for (const linha of linhas) {
        const dataMatch = linha.match(/(?:nascimento|nascido|data\s*nascimento)\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4})/i) ||
                         linha.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
        if (dataMatch && !dados.data_nascimento) {
            dados.data_nascimento = dataMatch[1];
            debug.log('✅ [FASE 5 ISOLADA] Data nascimento encontrada:', dados.data_nascimento);
            break;
        }
    }
}

/**
 * ✅ VALIDAÇÃO DE CPF EXCLUSIVA PARA ARTISTA
 */
function validarCpfArtista(cpf) {
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

    let soma = 0;
    for (let i = 0; i < 9; i++) {
        soma += parseInt(cpf.charAt(i)) * (10 - i);
    }
    let resto = 11 - (soma % 11);
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.charAt(9))) return false;

    soma = 0;
    for (let i = 0; i < 10; i++) {
        soma += parseInt(cpf.charAt(i)) * (11 - i);
    }
    resto = 11 - (soma % 11);
    if (resto === 10 || resto === 11) resto = 0;
    return resto === parseInt(cpf.charAt(10));
}

/**
 * ✅ NOVO: Função para limpar caracteres especiais do final dos valores (específica para cessionário)
 */
function limparCaracteresEspeciaisCessionario(valor) {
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
        debug.log(`🧹 [FASE 5-LIMPEZA] "${valorOriginal}" → "${valor}"`);
    }

    return valor;
}

/**
 * ✅ MELHORIA: Função para melhorar detecção de logradouro
 * Remove texto antes do tipo de logradouro (ex: "domiciliado na Rua Marcelo Giorgi" → "Rua Marcelo Giorgi")
 */
function melhorarDeteccaoLogradouro(logradouro, textoCompleto) {
    debug.log('🏠 [LOGRADOURO] Melhorando detecção:', logradouro);

    if (!logradouro || typeof logradouro !== 'string') {
        return logradouro;
    }

    // ✅ LISTA COMPLETA: Todos os tipos de logradouro brasileiros (nomes completos e abreviações como itens individuais)
    const tiposLogradouro = [
        // Tipos básicos - nomes completos
        'avenida', 'rua', 'travessa', 'alameda', 'largo', 'pra[çc]a', 'estrada', 'rodovia',
        'via', 'viela', 'beco', 'passagem', 'servid[ãa]o', 'quadra', 'conjunto', 'parque',
        'jardim', 'setor', 'loteamento', 'vila', 'travess[ãa]o', 'corredor', 'comunidade',
        'est[âa]ncia', 'residencial', 'ch[áa]cara', 's[íi]tio', 'fazenda', '[áa]rea',
        'col[ôo]nia', 'complexo', 'distrito', 'esplanada', 'granja', 'morro', 'n[úu]cleo',
        'ponte', 'porto', 'recanto', 'resid[êe]ncia', 'terminal', 'vale', 'vereda', 'ziguezague',

        // Abreviações - como itens individuais
        'av\\.?', 'r\\.?', 'tv\\.?', 'al\\.?', 'lgo\\.?', 'p[çc]a\\.?', 'est\\.?', 'rod\\.?',
        'psg\\.?', 'cj\\.?', 'pq\\.?', 'jd\\.?', 'st\\.?', 'vl\\.?',

        // Rodovias especiais
        'br-?\\d*', 'sp-?\\d*', 'mg-?\\d*', 'rj-?\\d*', 'ba-?\\d*', 'rs-?\\d*',
        'pr-?\\d*', 'sc-?\\d*', 'go-?\\d*', 'df-?\\d*', 'ce-?\\d*', 'pe-?\\d*',
        'pb-?\\d*', 'rn-?\\d*', 'al-?\\d*', 'se-?\\d*', 'ma-?\\d*', 'pi-?\\d*',
        'to-?\\d*', 'mt-?\\d*', 'ms-?\\d*', 'ro-?\\d*', 'ac-?\\d*', 'am-?\\d*',
        'rr-?\\d*', 'pa-?\\d*', 'ap-?\\d*', 'es-?\\d*'
    ];

    // Criar regex para encontrar tipos de logradouro
    const regexTipoLogradouro = new RegExp(`\\b(${tiposLogradouro.join('|')})\\s+`, 'i');

    // Procurar o tipo de logradouro no texto
    const match = logradouro.match(regexTipoLogradouro);

    if (match) {
        // Encontrou tipo de logradouro - extrair tudo a partir dele
        const posicaoTipo = logradouro.indexOf(match[0]);
        const logradouroLimpo = logradouro.substring(posicaoTipo).trim();

        debug.log('✅ [LOGRADOURO] Texto antes do tipo removido:', logradouroLimpo);
        debug.log('   • Original:', logradouro);
        debug.log('   • Limpo:', logradouroLimpo);

        return logradouroLimpo;
    }

    // Se não encontrou tipo específico, tentar detectar padrões comuns de prefixos a remover
    const prefixosParaRemover = [
        /^.*?(?:domiciliado|residente|localizado|situado|estabelecido|sediado)\s+(?:na|no|em|à|ao)\s+/i,
        /^.*?(?:endereço|endereço|logradouro|localização)\s*:?\s*/i,
        /^.*?(?:mora|reside|vive|habita)\s+(?:na|no|em|à|ao)\s+/i,
        /^.*?(?:com\s+endereço|tendo\s+endereço|cujo\s+endereço)\s+(?:na|no|em|à|ao)\s+/i
    ];

    for (const regex of prefixosParaRemover) {
        const textoLimpo = logradouro.replace(regex, '');
        if (textoLimpo !== logradouro && textoLimpo.length > 5) {
            debug.log('✅ [LOGRADOURO] Prefixo removido:', textoLimpo);
            debug.log('   • Original:', logradouro);
            debug.log('   • Limpo:', textoLimpo);
            return textoLimpo.trim();
        }
    }

    debug.log('ℹ️ [LOGRADOURO] Nenhuma melhoria aplicada');
    return logradouro;
}

// Função de fallback com detecção básica
function extrairDadosBasicoCessionario(texto) {
    debug.log('🔍 [FASE 5] Usando detecção básica de fallback...');

    const dados = {};

    // NOME COMPLETO - Estratégias básicas
    let match = texto.match(/^nome\s*completo\s*:?\s*([^\n]+)/im);
    if (match && match[1].trim().length > 2) {
        dados.artista_nome_completo = capitalizarNome(match[1].trim());
        debug.log('✅ [FASE 5] Nome completo encontrado:', match[1].trim());
    }

    // Se não encontrou, tentar apenas "Nome:"
    if (!dados.artista_nome_completo) {
        match = texto.match(/^nome\s*:?\s*([^\n]+)/im);
        if (match && match[1].trim().length > 2) {
            const valor = match[1].trim();
            if (!valor.toLowerCase().includes('artístico') && !valor.toLowerCase().includes('artistico')) {
                dados.artista_nome_completo = capitalizarNome(valor);
                debug.log('✅ [FASE 5] Nome completo (genérico):', valor);
            }
        }
    }

    // NOME ARTÍSTICO
    const padroesNomeArtistico = [
        /nome\s+art[íi]stico\s*:?\s*([^\n:]+)/i,
        /pseud[ôo]nimo\s*:?\s*([^\n:]+)/i,
        /alcunha\s*:?\s*([^\n:]+)/i
    ];

    for (const padrao of padroesNomeArtistico) {
        match = texto.match(padrao);
        if (match && match[1].trim().length > 1) {
            dados.artista_nome_artistico = capitalizarNome(match[1].trim());
            debug.log('✅ [FASE 5] Nome artístico encontrado:', match[1].trim());
            break;
        }
    }

    // EMAIL
    const emailMatch = texto.match(/\b[\w\.-]+@[\w\.-]+\.\w+\b/);
    if (emailMatch) {
        dados.artista_email = emailMatch[0];
        debug.log('✅ [FASE 5] Email encontrado:', emailMatch[0]);
    }

    // CPF
    const cpfMatch = texto.match(/\b\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2}\b/);
    if (cpfMatch) {
        let cpf = cpfMatch[0].replace(/[^\d]/g, '');
        if (cpf.length === 11) {
            dados.artista_cpf = cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
            debug.log('✅ [FASE 5] CPF encontrado:', dados.artista_cpf);
        }
    }

    // TELEFONE
    const telefoneMatch = texto.match(/\b(?:telefone|fone|tel|celular)\s*:?\s*(\([0-9]{2}\)\s*[0-9]{4,5}[-\s]?[0-9]{4})/gi);
    if (telefoneMatch) {
        dados.artista_telefone = telefoneMatch[0].replace(/.*:?\s*/, '');
        debug.log('✅ [FASE 5] Telefone encontrado:', dados.artista_telefone);
    }

    // DATA DE NASCIMENTO
    const dataMatch = texto.match(/\b(?:data\s+(?:de\s+)?nascimento|nascimento)\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4})/gi);
    if (dataMatch) {
        const data = dataMatch[0].match(/(\d{1,2}\/\d{1,2}\/\d{4})/)[1];
        const partes = data.split('/');
        if (partes.length === 3) {
            const dia = partes[0].padStart(2, '0');
            const mes = partes[1].padStart(2, '0');
            const ano = partes[2];
            dados.artista_data_nascimento = `${ano}-${mes}-${dia}`;
            debug.log('✅ [FASE 5] Data nascimento encontrada:', dados.artista_data_nascimento);
        }
    }

    // CEP
    const cepMatch = texto.match(/\b(?:cep)\s*:?\s*(\d{5}[-.]?\d{3})/gi);
    if (cepMatch) {
        let cep = cepMatch[0].match(/(\d{5}[-.]?\d{3})/)[1];
        cep = cep.replace(/[^\d]/g, '');
        if (cep.length === 8) {
            dados.artista_cep = cep.replace(/(\d{5})(\d{3})/, '$1-$2');
            debug.log('✅ [FASE 5] CEP encontrado:', dados.artista_cep);
        }
    }

    // ✅ ENDEREÇO - Detecção aprimorada com lista completa de tipos (nomes completos e abreviações individuais)
    const tiposLogradouroBasico = [
        // Prefixos de identificação
        'endere[çc]o', 'logradouro',

        // Tipos básicos - nomes completos
        'avenida', 'rua', 'travessa', 'alameda', 'largo', 'pra[çc]a', 'estrada', 'rodovia',
        'via', 'viela', 'beco', 'passagem', 'servid[ãa]o', 'quadra', 'conjunto', 'parque',
        'jardim', 'setor', 'loteamento', 'vila', 'travess[ãa]o', 'corredor', 'comunidade',
        'est[âa]ncia', 'residencial', 'ch[áa]cara', 's[íi]tio', 'fazenda', '[áa]rea',
        'col[ôo]nia', 'complexo', 'distrito', 'esplanada', 'granja', 'morro', 'n[úu]cleo',
        'ponte', 'porto', 'recanto', 'resid[êe]ncia', 'terminal', 'vale', 'vereda', 'ziguezague',

        // Abreviações - como itens individuais
        'av\\.?', 'r\\.?', 'tv\\.?', 'al\\.?', 'lgo\\.?', 'p[çc]a\\.?', 'est\\.?', 'rod\\.?',
        'psg\\.?', 'cj\\.?', 'pq\\.?', 'jd\\.?', 'st\\.?', 'vl\\.?'
    ];

    const regexEnderecoCompleto = new RegExp(`(?:${tiposLogradouroBasico.join('|')})\\s*:?\\s*([^\\n:]+)`, 'i');
    const enderecoMatch = texto.match(regexEnderecoCompleto);
    if (enderecoMatch) {
        let logradouro = enderecoMatch[1].trim();
        // Aplicar melhoria de detecção
        logradouro = melhorarDeteccaoLogradouro(logradouro, texto);
        dados.artista_logradouro = logradouro;
        debug.log('✅ [FASE 5] Logradouro encontrado:', dados.artista_logradouro);
    }

    // BAIRRO
    const bairroMatch = texto.match(/\bbairro\s*:?\s*([^\n:]+)/i);
    if (bairroMatch) {
        dados.artista_bairro = bairroMatch[1].trim();
        debug.log('✅ [FASE 5] Bairro encontrado:', dados.artista_bairro);
    }

    // CIDADE
    const cidadeMatch = texto.match(/\bcidade\s*:?\s*([^\n:]+)/i);
    if (cidadeMatch) {
        dados.artista_cidade = cidadeMatch[1].trim();
        debug.log('✅ [FASE 5] Cidade encontrada:', dados.artista_cidade);
    }

    // ESTADO
    const estadoMatch = texto.match(/\b(?:estado|uf)\s*:?\s*([A-Z]{2}|[^\n:]+)/i);
    if (estadoMatch) {
        let estado = estadoMatch[1].trim();
        const uf = converterNomeParaUF(estado);
        dados.artista_estado = uf || estado.toUpperCase();
        debug.log('✅ [FASE 5] Estado encontrado:', dados.artista_estado);
    }

    // Se não encontrou nome artístico, usar nome completo
    if (dados.artista_nome_completo && !dados.artista_nome_artistico) {
        dados.artista_nome_artistico = dados.artista_nome_completo;
        debug.log('✅ [FASE 5] Nome artístico preenchido com nome completo');
    }

    debug.log('📊 [FASE 5] Dados básicos extraídos:', dados);
    return dados;
}

// Função auxiliar para converter nome de estado para UF
function converterNomeParaUF(nomeEstado) {
    const estados = {
        'acre': 'AC', 'alagoas': 'AL', 'amapá': 'AP', 'amapa': 'AP',
        'amazonas': 'AM', 'bahia': 'BA', 'ceará': 'CE', 'ceara': 'CE',
        'distrito federal': 'DF', 'espírito santo': 'ES', 'espirito santo': 'ES',
        'goiás': 'GO', 'goias': 'GO', 'maranhão': 'MA', 'maranhao': 'MA',
        'mato grosso': 'MT', 'mato grosso do sul': 'MS', 'minas gerais': 'MG',
        'pará': 'PA', 'para': 'PA', 'paraíba': 'PB', 'paraiba': 'PB',
        'paraná': 'PR', 'parana': 'PR', 'pernambuco': 'PE', 'piauí': 'PI',
        'piaui': 'PI', 'rio de janeiro': 'RJ', 'rio grande do norte': 'RN',
        'rio grande do sul': 'RS', 'rondônia': 'RO', 'rondonia': 'RO',
        'roraima': 'RR', 'santa catarina': 'SC', 'são paulo': 'SP',
        'sao paulo': 'SP', 'sergipe': 'SE', 'tocantins': 'TO'
    };

    return estados[nomeEstado.toLowerCase()];
}

function preencherCamposComDadosCessionario(dados) {
    let camposPreenchidos = 0;
    const mapeamento = {
        artista_nome_completo: 'artista_nome_completo',
        artista_nome_artistico: 'artista_nome_artistico',
        artista_email: 'artista_email',
        artista_cpf: 'artista_cpf',
        artista_telefone: 'artista_telefone',
        artista_cep: 'artista_cep',
        artista_logradouro: 'artista_logradouro',
        artista_bairro: 'artista_bairro',
        artista_cidade: 'artista_cidade',
        artista_estado: 'artista_estado',
        artista_data_nascimento: 'artista_data_nascimento',
        artista_numero: 'artista_numero',
        artista_complemento: 'artista_complemento'
    };

    Object.keys(mapeamento).forEach(key => {
        if (dados[key]) {
            const campo = document.getElementById(mapeamento[key]);
            if (campo) {
                // ✅ CORREÇÃO: Converter formato de data se necessário
                let valor = dados[key];
                if (mapeamento[key] === 'artista_data_nascimento' && valor) {
                    // Converter DD/MM/YYYY para YYYY-MM-DD
                    const match = valor.match(/(\d{2})\/(\d{2})\/(\d{4})/);
                    if (match) {
                        valor = `${match[3]}-${match[2]}-${match[1]}`;
                        debug.log(`🔧 [FASE 5 ISOLADA] Data convertida: ${dados[key]} → ${valor}`);
                    }
                }
                
                campo.value = valor;
                camposPreenchidos++;

                // Marcar campo como válido
                campo.classList.remove('is-invalid');
                campo.classList.add('is-valid');

                // Ocultar feedback de erro se existir
                const feedback = campo.nextElementSibling;
                if (feedback && feedback.classList.contains('invalid-feedback')) {
                    feedback.style.display = 'none';
                }

                // Efeito visual temporário
                campo.style.backgroundColor = '#e8f5e8';
                campo.style.border = '2px solid #28a745';
                setTimeout(() => {
                    campo.style.backgroundColor = '';
                    campo.style.border = '';
                }, 2000);

                // Disparar evento de blur para integrar com validação do sistema principal
                setTimeout(() => {
                    campo.dispatchEvent(new Event('blur', { bubbles: true }));
                }, 100);

                // Reaplicar máscaras se necessário
                reaplicarMascarasCampo(campo.id);
            }
        }
    });

    if (dados.artista_nome_completo && !dados.artista_nome_artistico) {
        const campoNomeArtistico = document.getElementById('artista_nome_artistico');
        if (campoNomeArtistico && !campoNomeArtistico.value) {
            // campoNomeArtistico.value = dados.artista_nome_completo;
            camposPreenchidos++;

            // Marcar campo como válido
            campoNomeArtistico.classList.remove('is-invalid');
            campoNomeArtistico.classList.add('is-valid');

            // Ocultar feedback de erro se existir
            const feedback = campoNomeArtistico.nextElementSibling;
            if (feedback && feedback.classList.contains('invalid-feedback')) {
                feedback.style.display = 'none';
            }

            // Efeito visual temporário (amarelo pois foi autopreenchido)
            campoNomeArtistico.style.backgroundColor = '#fff3cd';
            campoNomeArtistico.style.border = '2px solid #ffc107';
            setTimeout(() => {
                campoNomeArtistico.style.backgroundColor = '';
                campoNomeArtistico.style.border = '';
            }, 2000);

             // Disparar evento de blur para integrar com validação do sistema principal
             setTimeout(() => {
                 campoNomeArtistico.dispatchEvent(new Event('blur', { bubbles: true }));
             }, 100);

             // Reaplicar máscaras se necessário
             reaplicarMascarasCampo(campoNomeArtistico.id);
        }
    }

    return camposPreenchidos;
}

async function previewDadosIdentificadosCessionario(texto) {
    debug.log('🔍 [PREVIEW-FASE5] Iniciando preview automático...');

    if (!texto.trim()) {
        const container = document.getElementById('resultadoPreviewCessionario');
        if (container) container.classList.add('d-none');
        return;
    }

    const preview = document.getElementById('dadosIdentificadosCessionario');
    const container = document.getElementById('resultadoPreviewCessionario');

    if (!preview || !container) return;

    // Mostrar loading enquanto processa
    container.classList.remove('d-none');
    preview.innerHTML = `
        <div class="text-center p-2">
            <div class="spinner-border spinner-border-sm text-success" role="status"></div>
            <span class="ms-2 text-muted small">Identificando dados...</span>
        </div>
    `;

    try {
        // ✅ USAR SISTEMA DA FASE 1: Chamar função assíncrona como na fase 1
        const dados = await extrairDadosAvancadoCessionario(texto);
        debug.log('📊 [PREVIEW-FASE5] Dados extraídos:', dados);

    let html = '';
    let temDados = false;

        // Contar campos preenchidos
        let camposPreenchidos = 0;

    Object.keys(dados).forEach(key => {
            if (dados[key] && dados[key].trim() !== '') {
            temDados = true;
                camposPreenchidos++;
            const label = obterLabelCampoCessionario(key);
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

    if (temDados) {
            // Adicionar cabeçalho com contador
            html = `
                <div class="d-flex align-items-center mb-3">
                    <i class="fas fa-magic text-success me-2"></i>
                    <span class="badge bg-success ms-2">${camposPreenchidos}</span>
                </div>
            ` + html;

        preview.innerHTML = html;
        container.classList.remove('d-none');

            debug.log(`✅ [PREVIEW-FASE5] ${camposPreenchidos} campos identificados e exibidos`);
    } else {
        container.classList.add('d-none');
            debug.log('ℹ️ [PREVIEW-FASE5] Nenhum dado identificado');
        }

    } catch (error) {
        debug.error('❌ [PREVIEW-FASE5] Erro no preview:', error);
        preview.innerHTML = `
            <div class="text-center text-muted p-2">
                <i class="fas fa-exclamation-triangle me-2"></i>
                <small>Erro ao processar dados</small>
            </div>
        `;
    }
}

function mostrarResultadoImportacaoCessionario(dados, camposPreenchidos) {
    Swal.close();

    if (camposPreenchidos === 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Nenhum dado identificado',
            text: 'Não foi possível identificar dados do artista no texto fornecido. Tente um texto com informações mais específicas.',
            confirmButtonColor: '#5CBA7D'
        });
        return;
    }

    if (!$('#step5').is(':visible')) {
        for (let i = 1; i <= 4; i++) {
            $(`#step${i}`).hide();
        }
        $('#step5').show();

        $('.step').each(function(index) {
            if (index < 4) {
                $(this).removeClass('active').addClass('completed');
            } else if (index === 4) {
                $(this).removeClass('completed').addClass('active');
            }
        });

        $('.steps-progress-bar').css('width', '50%');
    }

    let dadosTexto = '';
    Object.keys(dados).forEach(key => {
        if (dados[key]) {
            const label = obterLabelCampoCessionario(key);
            dadosTexto += `• ${label}: ${dados[key]}\n`;
        }
    });

    Swal.fire({
        icon: 'success',
        title: 'Dados do Artista Importados!',
        html: `
            <div class="text-start">
                <p class="mb-3"><strong>${camposPreenchidos} campos</strong> foram preenchidos:</p>
                <div class="bg-light p-3 rounded">
                    ${dadosTexto.split('\n').filter(linha => linha.trim()).map(linha =>
                        `<div class="mb-1 small">${linha}</div>`
                    ).join('')}
                </div>
                <p class="mt-3 text-muted small">Revisar dados na Fase 5 - Dados do Artista/Responsável.</p>
            </div>
        `,
        confirmButtonText: 'Perfeito!',
        confirmButtonColor: '#5CBA7D'
    });
}

/**
 * Analisa um endereço completo para extrair logradouro, número e complemento
 * Exemplos:
 * "Rua das Flores, 123" → {logradouro: "Rua das Flores", numero: "123"}
 * "Av. Paulista, 456 - Apto 78" → {logradouro: "Av. Paulista", numero: "456", complemento: "Apto 78"}
 * "Rua Santos, 789 Casa 2" → {logradouro: "Rua Santos", numero: "789", complemento: "Casa 2"}
 */
function analisarEnderecoCompleto(endereco) {
    const resultado = {
        logradouro: '',
        numero: '',
        complemento: ''
    };

    // Limpar e normalizar o endereço
    let enderecoLimpo = endereco.trim();

    // Padrão 1: Logradouro, Número - Complemento
    // Ex: "Rua das Flores, 123 - Apto 45"
    let match = enderecoLimpo.match(/^(.+?),\s*(\d+(?:[A-Za-z])?)\s*[-–]\s*(.+)$/);
    if (match) {
        resultado.logradouro = capitalizarTexto(match[1].trim());
        resultado.numero = match[2].trim();
        resultado.complemento = capitalizarTexto(match[3].trim());
        return resultado;
    }

    // Padrão 2: Logradouro, Número Complemento (sem hífen)
    // Ex: "Rua das Flores, 123 Apto 45", "Av. Brasil, 789 Casa 2"
    match = enderecoLimpo.match(/^(.+?),\s*(\d+(?:[A-Za-z])?)\s+((?:apto?|apartamento|casa|bloco|sala|loja|galpão|sobrado|flat|kitnet|studio)\s*\d*[A-Za-z]*.*)$/i);
    if (match) {
        resultado.logradouro = capitalizarTexto(match[1].trim());
        resultado.numero = match[2].trim();
        resultado.complemento = capitalizarTexto(match[3].trim());
        return resultado;
    }

    // Padrão 3: Logradouro Número - Complemento (sem vírgula)
    // Ex: "Rua das Flores 123 - Apto 45"
    match = enderecoLimpo.match(/^(.+?)\s+(\d+(?:[A-Za-z])?)\s*[-–]\s*(.+)$/);
    if (match) {
        resultado.logradouro = capitalizarTexto(match[1].trim());
        resultado.numero = match[2].trim();
        resultado.complemento = capitalizarTexto(match[3].trim());
        return resultado;
    }

    // Padrão 4: Logradouro Número Complemento (sem vírgula nem hífen)
    // Ex: "Rua das Flores 123 Apto 45"
    match = enderecoLimpo.match(/^(.+?)\s+(\d+(?:[A-Za-z])?)\s+((?:apto?|apartamento|casa|bloco|sala|loja|galpão|sobrado|flat|kitnet|studio)\s*\d*[A-Za-z]*.*)$/i);
    if (match) {
        resultado.logradouro = capitalizarTexto(match[1].trim());
        resultado.numero = match[2].trim();
        resultado.complemento = capitalizarTexto(match[3].trim());
        return resultado;
    }

    // Padrão 5: Logradouro, Número (apenas)
    // Ex: "Rua das Flores, 123"
    match = enderecoLimpo.match(/^(.+?),\s*(\d+(?:[A-Za-z])?)(?:\s*$)/);
    if (match) {
        resultado.logradouro = capitalizarTexto(match[1].trim());
        resultado.numero = match[2].trim();
        return resultado;
    }

    // Padrão 6: Logradouro Número (sem vírgula)
    // Ex: "Rua das Flores 123"
    match = enderecoLimpo.match(/^(.+?)\s+(\d+(?:[A-Za-z])?)(?:\s*$)/);
    if (match) {
        const logradouroParte = match[1].trim();
        // Verificar se é realmente um logradouro (deve ter pelo menos 2 palavras ou iniciar com tipo de logradouro)
        if (logradouroParte.split(' ').length >= 2 ||
            /^(rua|av|avenida|alameda|travessa|praça|estrada|rodovia)/i.test(logradouroParte)) {
            resultado.logradouro = capitalizarTexto(logradouroParte);
            resultado.numero = match[2].trim();
            return resultado;
        }
    }

    // Padrão 7: Apenas logradouro (fallback)
    // Ex: "Rua das Flores"
    const enderecoSemNumero = enderecoLimpo.split(/[,\n]/)[0].trim();
    if (enderecoSemNumero.length > 5 && enderecoSemNumero.length < 100) {
        resultado.logradouro = capitalizarTexto(enderecoSemNumero);
    }

    return resultado;
}

function obterLabelCampoCessionario(key) {
    const labels = {
        artista_nome_completo: 'Nome Completo',
        artista_nome_artistico: 'Nome Artístico',
        artista_email: 'E-mail',
        artista_cpf: 'CPF',
        artista_telefone: 'Telefone',
        artista_cep: 'CEP',
        artista_logradouro: 'Logradouro',
        artista_bairro: 'Bairro',
        artista_cidade: 'Cidade',
        artista_estado: 'Estado',
        artista_data_nascimento: 'Data de Nascimento',
        artista_numero: 'Número',
        artista_complemento: 'Complemento'
    };

    return labels[key] || key;
}

function contemNumeros(texto) {
    return /\d/.test(texto);
}

function contemDadosIdentificados(linha) {
    const patterns = [
        /@[\w\.-]+\./,
        /\d{3}[\.\-]?\d{3}[\.\-]?\d{3}[\.\-]?\d{2}/,
        /\d{5}[\-]?\d{3}/,
        /\(\d{2}\)/,
        /\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4}/
    ];

    return patterns.some(pattern => pattern.test(linha));
}

function pareceNome(linha) {
    const palavras = linha.split(/\s+/);

    if (palavras.length < 2 || palavras.length > 6) return false;
    if (/[\d!@#$%^&*(),.?":{}|<>]/.test(linha)) return false;
    if (palavras.some(palavra => palavra.length < 2)) return false;

    const palavrasExcluidas = ['endereço', 'telefone', 'email', 'nascimento'];
    if (palavrasExcluidas.some(palavra => linha.toLowerCase().includes(palavra))) return false;

    return true;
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

/**
 * Reaplica máscaras aos campos específicos após preenchimento
 */
function reaplicarMascarasCampo(campoId) {
    // Verificar se a biblioteca Inputmask está disponível
    if (typeof Inputmask === 'undefined') {
        debug.warn('Inputmask não disponível. Máscaras não foram aplicadas.');
        return;
    }

    const campo = document.getElementById(campoId);
    if (!campo) return;

    // Aplicar máscaras específicas para cada campo
    switch (campoId) {
        case 'artista_cpf':
            try {
                Inputmask({"mask": "999.999.999-99"}).mask(campo);
            } catch (e) {
                debug.warn('Erro ao aplicar máscara CPF:', e);
            }
            break;

        case 'artista_telefone':
            try {
                Inputmask({"mask": "(99) 99999-9999"}).mask(campo);
            } catch (e) {
                debug.warn('Erro ao aplicar máscara telefone:', e);
            }
            break;

        case 'artista_cep':
            try {
                Inputmask({"mask": "99999-999"}).mask(campo);
            } catch (e) {
                debug.warn('Erro ao aplicar máscara CEP:', e);
            }
            break;

        default:
            // Não precisa de máscara para outros campos
            break;
    }
}

/**
 * ✅ FUNÇÃO DE TESTE: Demonstrar detecção aprimorada de logradouro
 */
window.testarDeteccaoLogradouroFase5 = function() {
    debug.log('🧪 TESTE: Detecção aprimorada de logradouro na Fase 5\n');

    const exemplos = [
        // Exemplos com nomes completos
        'domiciliado na Rua Marcelo Giorgi, 123',
        'residente à Avenida Paulista, 1000',
        'estabelecido no Largo da Batata, 456',
        'com endereço na Travessa das Flores, 789',
        'localizado na Alameda Santos, 321',
        'situado na Praça da República, 654',
        'morando na Estrada Velha, 987',
        'residindo na Rodovia Anhanguera, KM 25',
        'habitando na Vila Madalena, 111',
        'sediado no Conjunto Habitacional, 222',
        'tendo endereço no Parque Ibirapuera, 333',
        'cujo endereço é Jardim Paulista, 444',
        'domiciliado na Chácara Flora, 555',
        'residente no Sítio Boa Vista, 666',
        'localizado na Fazenda Santa Maria, 777',
        'situado na Passagem dos Ventos, 888',
        'estabelecido na Servidão das Águas, 999',
        'morando no Recanto das Aves, 101',
        'residindo na Vereda do Sol, 202',
        'habitando no Complexo Residencial, 303',
        'sediado no Terminal Rodoviário, 404',
        'localizado no Vale dos Sonhos, 505',
        'situado na Ponte das Águas, 606',
        'estabelecido no Porto Seguro, 707',
        'morando no Morro da Esperança, 808',

        // ✅ NOVOS: Exemplos com abreviações (como itens individuais)
        'domiciliado na Av. Paulista, 1500',
        'residente à R. Augusta, 2000',
        'estabelecido na Tv. Independência, 250',
        'com endereço na Al. Lorena, 300',
        'localizado no Lgo. do Arouche, 150',
        'situado na Pça. da Sé, 100',
        'morando na Est. de Itapecerica, 450',
        'residindo na Rod. Castelo Branco, KM 30',
        'habitando na Psg. Subterrânea, 75',
        'sediado no Cj. Residencial, 600',
        'tendo endereço no Pq. da Juventude, 800',
        'cujo endereço é Jd. Europa, 900',
        'domiciliado no St. Bueno, 1200',
        'residente na Vl. Olímpia, 1800'
    ];

    debug.log('📋 Testando detecção em ' + exemplos.length + ' exemplos...\n');

    let melhorias = 0;

    exemplos.forEach((exemplo, index) => {
        debug.log(`--- EXEMPLO ${index + 1} ---`);
        debug.log(`📝 Texto original: "${exemplo}"`);

        // Simular detecção básica (sem melhoria) - incluindo abreviações como itens individuais
        const tiposBasicos = [
            // Nomes completos
            'rua', 'avenida', 'travessa', 'alameda', 'largo', 'praça', 'estrada', 'rodovia', 'vila',
            'conjunto', 'parque', 'jardim', 'chácara', 'sítio', 'fazenda', 'passagem', 'servidão',
            'recanto', 'vereda', 'complexo', 'terminal', 'vale', 'ponte', 'porto', 'morro',
            // Abreviações
            'av\\.?', 'r\\.?', 'tv\\.?', 'al\\.?', 'lgo\\.?', 'pça\\.?', 'est\\.?', 'rod\\.?',
            'psg\\.?', 'cj\\.?', 'pq\\.?', 'jd\\.?', 'st\\.?', 'vl\\.?'
        ];
        const regexBasico = new RegExp(`(${tiposBasicos.join('|')})\\s+[^,]+`, 'i');
        const matchBasico = exemplo.match(regexBasico);
        const logradouroBasico = matchBasico ? matchBasico[0] : 'NÃO DETECTADO';

        // Aplicar melhoria
        const logradouroMelhorado = melhorarDeteccaoLogradouro(logradouroBasico, exemplo);

        debug.log(`🔍 Detecção básica: "${logradouroBasico}"`);
        debug.log(`✅ Após melhoria: "${logradouroMelhorado}"`);

        const houveMelhoria = logradouroBasico !== logradouroMelhorado;
        if (houveMelhoria) melhorias++;

        debug.log(`🎯 Melhoria aplicada: ${houveMelhoria ? 'SIM' : 'NÃO'}`);
        debug.log('');
    });

    debug.log('🎉 TESTE CONCLUÍDO!');
    debug.log(`📊 Estatísticas:`);
    debug.log(`   • Total de exemplos: ${exemplos.length}`);
    debug.log(`   • Melhorias aplicadas: ${melhorias}`);
    debug.log(`   • Taxa de melhoria: ${((melhorias / exemplos.length) * 100).toFixed(1)}%`);
    debug.log('');
    debug.log('💡 A detecção agora remove automaticamente prefixos como:');
    debug.log('   • "domiciliado na", "residente à", "estabelecido no"');
    debug.log('   • "com endereço na", "localizado na", "situado na"');
    debug.log('   • "morando na", "residindo na", "habitando na"');
    debug.log('   • "sediado no", "tendo endereço no", "cujo endereço é"');
    debug.log('');
    debug.log('📚 Suporte completo para todos os tipos de logradouro brasileiros:');
    debug.log('   • Básicos: Rua (R.), Avenida (Av.), Travessa (Tv.), Alameda (Al.), Largo (Lgo.), Praça (Pça.)');
    debug.log('   • Especiais: Estrada (Est.), Rodovia (Rod.), Via, Viela, Beco, Passagem (Psg.)');
    debug.log('   • Residenciais: Vila (Vl.), Conjunto (Cj.), Parque (Pq.), Jardim (Jd.), Setor (St.)');
    debug.log('   • Rurais: Chácara, Sítio, Fazenda, Estância, Granja, Área, Colônia');
    debug.log('   • Urbanos: Complexo, Terminal, Vale, Ponte, Porto, Morro, Núcleo, Distrito');
    debug.log('   • Outros: Servidão, Quadra, Loteamento, Travessão, Corredor, Comunidade');
    debug.log('   • Especiais: Esplanada, Recanto, Residência, Vereda, Ziguezague');
    debug.log('   • ✅ IMPORTANTE: Abreviações são tratadas como itens individuais!');
};

// Adicionar função de teste ao escopo global
debug.log('🔧 Função de teste disponível: testarDeteccaoLogradouroFase5()');

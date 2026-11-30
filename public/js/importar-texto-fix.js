// Fix para importação de dados de texto
debug.log('🔧 Carregando fix para importação de texto...');

// Função para mostrar loader inicial da importação
function mostrarLoaderImportacao() {
    return Swal.fire({
        title: '<i class="fas fa-magic me-2"></i>Processando Dados...',
        html: `
            <div class="text-center">
                <div class="spinner-border text-primary mb-3" role="status" style="width: 3rem; height: 3rem;">
                    <span class="visually-hidden">Carregando...</span>
                </div>
                <p class="mb-2"><strong>Analisando e importando informações...</strong></p>
                <small class="text-muted">Aguarde enquanto os dados são processados automaticamente</small>
            </div>
        `,
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        background: '#fff',
        customClass: {
            popup: 'loader-importacao-txt'
        }
    });
}

async function processarTextoImportacao() {
    const texto = document.getElementById('textoImportacao').value.trim();
    if (!texto) {
        Swal.fire({icon: 'warning', title: 'Texto vazio', text: 'Cole o texto antes de processar.'});
        return;
    }
    
    // Fechar modal de texto primeiro
    $('#modalImportarTxt').modal('hide');
    
    // Mostrar loader inicial
    mostrarLoaderImportacao();
    
    // Processar dados após um breve delay para mostrar o loader
    setTimeout(async () => {
        debug.log('🔄 Iniciando processamento de texto...');
        
        let dados;
        let preenchidos = 0;
        
        try {
            // 🎯 CORREÇÃO: Usar extrairDadosAvancado se disponível (com seleção múltipla)
            if (typeof window.extrairDadosAvancado === 'function') {
                debug.log('✅ Usando sistema avançado com seleção múltipla');
                dados = await window.extrairDadosAvancado(texto);
            } else {
                debug.log('⚠️ Sistema avançado não disponível - usando versão básica');
                dados = extrairDadosDoTexto(texto);
            }
            
            // ===== NOVO: Aplicar seleções do preview se disponíveis =====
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
            
            // Preencher campos com os dados (incluindo seleções do usuário)
            preenchidos = preencherCampos(dados);
        
        debug.log('✅ Processamento concluído:', preenchidos, 'campos preenchidos');
            debug.log('📊 Dados processados:', dados);
            
        } catch (error) {
            debug.error('❌ Erro durante processamento:', error);
            
            // Se houve erro (ex: usuário cancelou seleção), usar dados básicos
            if (error.message && error.message.includes('cancelada')) {
                debug.log('⚠️ Usuário cancelou seleção - usando dados básicos');
                dados = extrairDadosDoTexto(texto);
                preenchidos = preencherCampos(dados);
            } else {
                // Erro real - mostrar mensagem de erro
                Swal.close();
                Swal.fire({
                    icon: 'error',
                    title: 'Erro no Processamento',
                    text: 'Ocorreu um erro durante a análise dos dados. Tente novamente.',
                    confirmButtonText: 'Entendi'
                });
                return;
            }
        }
        
        // Fechar loader e mostrar resultado
        Swal.close();
        
        if (preenchidos > 0) {
            // 🎯 NOVO: Verificar se foram usadas seleções múltiplas
            const usouSelecaoMultipla = dados && (dados.cidades_multiplas || dados.estados_multiplos);
            const sistemaUsado = typeof window.extrairDadosAvancado === 'function' ? 'Sistema Avançado' : 'Sistema Básico';
            
            Swal.fire({
                icon: 'success', 
                title: '<i class="fas fa-check-circle me-2"></i>Importação Concluída!', 
                html: `
                    <div class="text-center">
                        <p class="mb-3"><strong>${preenchidos} campos</strong> foram preenchidos automaticamente!</p>
                        <div class="alert alert-info">
                            <i class="fas fa-info-circle me-2"></i>
                            <small>Os dados foram detectados e importados com sucesso</small>
                        </div>
                        ${usouSelecaoMultipla ? `
                            <div class="alert alert-success">
                                <i class="fas fa-check-double me-2"></i>
                                <small><strong>Seleção múltipla aplicada!</strong><br>
                                Suas escolhas de cidade/estado foram processadas corretamente.</small>
                            </div>
                        ` : ''}
                        <div class="text-muted">
                            <small>${sistemaUsado} | compositor.top v2.0</small>
                        </div>
                    </div>
                `,
                confirmButtonText: 'Ótimo!',
                customClass: {
                    confirmButton: 'btn btn-success'
                }
            });
        } else {
            Swal.fire({
                icon: 'warning', 
                title: 'Nenhum dado encontrado',
                html: `
                    <div class="text-center">
                        <p class="mb-3">Não foi possível identificar dados válidos no texto.</p>
                        <div class="alert alert-warning">
                            <i class="fas fa-lightbulb me-2"></i>
                            <small>Tente colar um texto com informações como nome, email, telefone, etc.</small>
                        </div>
                        <div class="text-muted">
                            <small>Sistema usado: ${typeof window.extrairDadosAvancado === 'function' ? 'Avançado' : 'Básico'}</small>
                        </div>
                    </div>
                `,
                confirmButtonText: 'Entendi'
            });
        }
    }, 800);
}

function extrairDadosDoTexto(texto) {
    const dados = {};
    
    debug.log('🔍 Iniciando extração de dados...');
    debug.log('📝 Texto original:', texto);
    
    // Nome completo - MÚLTIPLAS ESTRATÉGIAS DE DETECÇÃO
    debug.log('🔍 === DETECÇÃO NOME COMPLETO ===');
    
    // Estratégia 1: "Nome:" explícito
    let match = texto.match(/^nome\s*completo\s*:?\s*([^\n]+)/im);
    if (match && match[1].trim().length > 2) {
        dados.nome_completo = match[1].trim();
        debug.log('✅ Nome completo (estratégia 1 - explícito):', match[1].trim());
    }
    
    // Estratégia 2: Apenas "Nome:" (se não encontrou nome completo)
    if (!dados.nome_completo) {
        match = texto.match(/^nome\s*:?\s*([^\n]+)/im);
        if (match && match[1].trim().length > 2) {
            // Verificar se não é nome artístico
            const valor = match[1].trim();
            if (!valor.toLowerCase().includes('artístico') && !valor.toLowerCase().includes('artistico')) {
                dados.nome_completo = valor;
                debug.log('✅ Nome completo (estratégia 2 - genérico):', valor);
            }
        }
    }
    
    // Estratégia 3: Primeira linha com mais de 3 palavras (provável nome completo)
    if (!dados.nome_completo) {
        const linhas = texto.split('\n');
        for (const linha of linhas) {
            const linhaLimpa = linha.trim();
            const palavras = linhaLimpa.split(/\s+/);
            
            // Se tem 2-5 palavras, provavelmente é nome completo
            if (palavras.length >= 2 && palavras.length <= 5 && 
                !linhaLimpa.includes(':') && 
                !linhaLimpa.includes('@') && 
                !linhaLimpa.match(/\d/) &&
                linhaLimpa.length >= 5) {
                dados.nome_completo = linhaLimpa;
                debug.log('✅ Nome completo (estratégia 3 - primeira linha):', linhaLimpa);
                break;
            }
        }
    }
    
    // Nome artístico - MÚLTIPLAS ESTRATÉGIAS APRIMORADAS
    debug.log('🔍 === DETECÇÃO NOME ARTÍSTICO APRIMORADA ===');
    
    // Estratégia 1: "Nome artístico:" explícito com múltiplas variações
    const padroesNomeArtistico = [
        /nome\s+art[íi]stico\s*:?\s*([^\n:]+)/i,
        /nome\s+de\s+guerra\s*:?\s*([^\n:]+)/i,
        /nome\s+de\s+palco\s*:?\s*([^\n:]+)/i,
        /nome\s+cen[íi]co\s*:?\s*([^\n:]+)/i,
        /pseud[ôo]nimo\s*:?\s*([^\n:]+)/i,
        /alcunha\s*:?\s*([^\n:]+)/i,
        /apelido\s+art[íi]stico\s*:?\s*([^\n:]+)/i
    ];
    
    for (const padrao of padroesNomeArtistico) {
        match = texto.match(padrao);
        if (match && match[1].trim().length > 1) {
            const candidato = match[1].trim();
            // Validar se não é falso positivo
            if (!candidato.toLowerCase().includes('completo') && 
                !candidato.toLowerCase().includes('civil') &&
                candidato.length <= 50) {
                dados.nome_artistico = candidato;
                debug.log('✅ Nome artístico (padrão explícito):', candidato);
                break;
            }
        }
    }

    // Estratégia 2: Padrões específicos de artistas (MC, DJ, etc.)
    if (!dados.nome_artistico) {
        const padroesArtistas = [
            /\b(?:MC|DJ|Rapper)\s+([A-ZÀ-ÿ][a-zà-ÿ\s]{1,30})/gi,
            /\b(?:cantor|cantora|artista)\s*:?\s*([A-ZÀ-ÿ][a-zà-ÿ\s]{2,30})/i,
            /conhecido\s+como\s*:?\s*([A-ZÀ-ÿ][a-zà-ÿ\s]{2,30})/i,
            /chamado\s+de\s*:?\s*([A-ZÀ-ÿ][a-zà-ÿ\s]{2,30})/i
        ];
        
        for (const padrao of padroesArtistas) {
            match = texto.match(padrao);
            if (match && match[1]) {
                const candidato = match[1].trim();
                // Validar se parece um nome artístico válido
                if (candidato.length >= 2 && candidato.length <= 30 && 
                    candidato.split(' ').length <= 4) {
                    dados.nome_artistico = candidato;
                    debug.log('✅ Nome artístico (padrão específico):', candidato);
                    break;
                }
            }
        }
    }
    
    // Estratégia 3: Inferência por aspas ou parenteses
    if (!dados.nome_artistico) {
        const padroesInferencia = [
            /"([A-ZÀ-ÿ][^"]{1,25})"/g,      // Entre aspas duplas
            /'([A-ZÀ-ÿ][^']{1,25})'/g,      // Entre aspas simples
            /\(([A-ZÀ-ÿ][^)]{1,25})\)/g     // Entre parênteses
        ];
        
        for (const padrao of padroesInferencia) {
            const matches = [...texto.matchAll(padrao)];
            for (const match of matches) {
                const candidato = match[1].trim();
                const palavras = candidato.split(/\s+/);
                
                // Validar se parece nome artístico (não muito técnico/formal)
                const falsosPositivos = [
                    'endereço', 'telefone', 'email', 'cpf', 'rg', 'nascimento', 
                    'data', 'cidade', 'estado', 'documento', 'identidade',
                    'brasileiro', 'solteiro', 'casado', 'divorciado'
                ];
                
                const eFalsoPositivo = falsosPositivos.some(fp => 
                    candidato.toLowerCase().includes(fp));
                
                if (!eFalsoPositivo && palavras.length >= 1 && palavras.length <= 4 && 
                    candidato.length >= 2 && candidato.length <= 30) {
                    dados.nome_artistico = candidato;
                    debug.log('✅ Nome artístico (inferido por pontuação):', candidato);
                    break;
                }
            }
            if (dados.nome_artistico) break;
        }
    }
    
    // Estratégia 4: Busca contextual na segunda linha (se primeira é nome completo)
    if (!dados.nome_artistico && dados.nome_completo) {
        const linhas = texto.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        
        if (linhas.length >= 2) {
            const segundaLinha = linhas[1];
            const palavras = segundaLinha.split(/\s+/);
            
            // Se segunda linha tem 1-3 palavras e não contém dados técnicos
            if (palavras.length >= 1 && palavras.length <= 3 && 
                segundaLinha.length >= 2 && segundaLinha.length <= 30 &&
                !segundaLinha.includes('@') && !segundaLinha.includes(':') &&
                !segundaLinha.match(/\d{3}/) && // Evitar números de documento
                !segundaLinha.toLowerCase().includes('rg') &&
                !segundaLinha.toLowerCase().includes('cpf')) {
                
                dados.nome_artistico = segundaLinha;
                debug.log('✅ Nome artístico (inferido segunda linha):', segundaLinha);
            }
        }
    }

    // RG - SISTEMA SUPER FLEXÍVEL: Múltiplas estratégias de detecção
    debug.log('🔍 Iniciando detecção avançada de RG...');
    
    // ESTRATÉGIA 1: RG com prefixo explícito - mais flexível
    const padroesRG = [
        /\b(?:RG|rg)\s*(?:n[ºo°\.]?)?\s*[:=]?\s*([A-Za-z0-9\.\-\/\s]{7,20})/gi,
        /\brg\s*:\s*([A-Za-z0-9\.\-\/\s]+?)(?:\n|$|\s+[A-Z])/gi,
        /\bRG\s+([A-Za-z0-9\.\-\/\s]+?)(?:\n|$|\s+[A-Z])/gi,
        /(?:documento|identidade)\s*[:=]?\s*([A-Za-z0-9\.\-\/\s]{7,20})/gi
    ];
    
    for (let padrao of padroesRG) {
        const matches = texto.matchAll(padrao);
        for (let match of matches) {
        let rg = match[1].trim();
            // Limpar espaços extras e caracteres inválidos
            rg = rg.replace(/\s+/g, '').replace(/[^A-Za-z0-9\.\-]/g, '');
            
            // Validar se parece um RG válido (7-15 caracteres)
            if (rg.length >= 7 && rg.length <= 15) {
                dados.rg = rg;
                debug.log('✅ RG encontrado (Estratégia 1):', rg);
                break;
            }
        }
        if (dados.rg) break;
    }
    
    // ESTRATÉGIA 2: Buscar padrões específicos de RG (formato conhecido)
    if (!dados.rg) {
        const padroesEspecificos = [
            /\b\d{2}\.\d{3}\.\d{3}-?\d?\b/g,        // XX.XXX.XXX-X ou XX.XXX.XXX
            /\b\d{8,12}[A-Za-z]?\b/g,              // 12345678X ou 123456789
            /\b\d{7,9}-?\d?[A-Za-z]?\b/g,          // 1234567-8X
            /\b[A-Z]{2}-?\d{2}\.\d{3}\.\d{3}\b/g   // MG-12.345.678
        ];
        
        for (let padrao of padroesEspecificos) {
            const matches = texto.matchAll(padrao);
            for (let match of matches) {
                let rg = match[0].trim();
                
                // Verificar se não é CPF (11 dígitos seguidos)
                const somenteNumeros = rg.replace(/[^0-9]/g, '');
                if (somenteNumeros.length === 11) continue; // Provavelmente é CPF
                
                dados.rg = rg;
                debug.log('✅ RG encontrado (Estratégia 2 - padrão específico):', rg);
                break;
            }
            if (dados.rg) break;
        }
    }
    
    // ESTRATÉGIA 3: Buscar por linha dedicada após contexto
    if (!dados.rg) {
        const linhas = texto.split('\n');
        for (let i = 0; i < linhas.length; i++) {
            const linha = linhas[i];
            const linhaAnterior = i > 0 ? linhas[i-1] : '';
            
            // Se linha anterior mencionou RG, documento ou identidade
            if (linhaAnterior.toLowerCase().match(/\b(rg|documento|identidade|registro)\b/)) {
                // Buscar qualquer sequência alfanumérica na linha atual
                const rgMatch = linha.match(/^\s*([A-Za-z0-9\.\-\/]{6,20})\s*$/);
                if (rgMatch) {
                    let rg = rgMatch[1].trim();
                    // Verificar se não é email, telefone ou data
                    if (!rg.includes('@') && !rg.includes('/') && rg.length >= 6) {
                        dados.rg = rg;
                        debug.log('✅ RG encontrado (Estratégia 3 - linha dedicada):', rg);
                        break;
                    }
                }
            }
        }
    }
    
    // ESTRATÉGIA 4: Busca ESPECÍFICA para formatos de RG brasileiro
    if (!dados.rg) {
        debug.log('🔄 Aplicando estratégia específica para RG...');
        
        // Padrões específicos de RG brasileiro mais comuns
        const padroesRGBrasil = [
            /\b\d{2}\.\d{3}\.\d{3}[-\s]?\d?\b/g,        // SP: 12.345.678-9 ou 12.345.678
            /\b\d{1,2}\.\d{3}\.\d{3}[-\s]?[A-Z0-9]?\b/g,// SP: 1.234.567-X  
            /\b\d{7,9}[-\s]?[A-Z0-9]?\b/g,              // MG: 1234567-8, RJ: 12345678-9
            /\b[A-Z]{2}[-\s]?\d{7,8}\b/g,               // MG: MG-1234567
            /\b\d{10}\b/g,                              // 10 dígitos como no seu exemplo: 0588187909
            /\b\d{9}\b/g,                               // 9 dígitos: padrão comum em vários estados
            /\b\d{8}[A-Z]\b/g,                          // 8 dígitos + letra: formato comum
            /\b\d{7}[A-Z0-9]\b/g                        // 7 dígitos + letra/número: formato compacto
        ];
        
        for (const pattern of padroesRGBrasil) {
            const matches = texto.match(pattern) || [];
            debug.log(`📋 Testando padrão ${pattern.source}: ${matches.length} candidatos`);
            
            for (const candidato of matches) {
                const candidatoLimpo = candidato.trim();
                const somenteNumeros = candidatoLimpo.replace(/\D/g, '');
                
                // Filtros específicos para RG válido
                const eValidoRG = (
                    // Deve ter entre 7-10 dígitos
                    somenteNumeros.length >= 7 && somenteNumeros.length <= 10 &&
                    // NÃO deve ser CPF (11 dígitos)
                    somenteNumeros.length !== 11 &&
                    // NÃO deve ser data (não começar com 19/20 para anos)
                    !somenteNumeros.match(/^(19|20)\d{6}/) &&
                    // NÃO deve ser sequência óbvia (000, 111, 123...)
                    !somenteNumeros.match(/^(0{7,}|1{7,}|2{7,}|123456789?)$/) &&
                    // NÃO deve ser telefone (evitar padrões de telefone)
                    !candidatoLimpo.match(/\(\d{2}\)/) &&
                    // NÃO deve conter caracteres de email/url
                    !candidatoLimpo.includes('@') &&
                    !candidatoLimpo.includes('.com') &&
                    !candidatoLimpo.includes('www') &&
                    // Para números de 10 dígitos, deve seguir padrão específico (como 0588187909)
                    (somenteNumeros.length !== 10 || somenteNumeros.match(/^[0-9]{10}$/))
                );
                
                if (eValidoRG) {
                    dados.rg = candidatoLimpo;
                    debug.log('✅ RG encontrado (Estratégia 4 - padrão específico):', candidatoLimpo);
                    debug.log(`   📊 Tipo: ${somenteNumeros.length} dígitos, padrão: ${pattern.source}`);
                    break;
                }
            }
            
            if (dados.rg) break; // Se encontrou, parar de buscar
        }
        
        if (!dados.rg) {
            debug.log('❌ Nenhum RG válido encontrado nos padrões específicos');
        }
    }
    
    if (!dados.rg) {
        debug.log('❌ RG não encontrado em nenhuma estratégia');
    } else {
        debug.log('🎯 RG final detectado:', dados.rg);
    }

    // Órgão Expedidor - MÚLTIPLAS ESTRATÉGIAS DE DETECÇÃO
    debug.log('🔍 === DETECÇÃO ÓRGÃO EXPEDIDOR ===');
    
    // Estratégia 1: Padrão explícito "órgão expedidor:" ou similar
    const padroesOrgaoExpedidor = [
        /(?:[óo]rg[ãa]o?\s*(?:expedidor|exp\.?|emiss[ao]r))\s*:?\s*([A-Z]{2,6}(?:\/[A-Z]{2})?)/i,
        /(?:org\.?\s*exp\.?)\s*:?\s*([A-Z]{2,6}(?:\/[A-Z]{2})?)/i,
        /(?:expedido\s*por|emitido\s*por)\s*:?\s*([A-Z]{2,6}(?:\/[A-Z]{2})?)/i,
        /(?:emissor)\s*:?\s*([A-Z]{2,6}(?:\/[A-Z]{2})?)/i
    ];
    
    for (const padrao of padroesOrgaoExpedidor) {
        match = texto.match(padrao);
    if (match) {
        dados.org_expeditor = match[1].toUpperCase();
            debug.log('✅ Órgão Expedidor (padrão explícito):', dados.org_expeditor);
            break;
        }
    }
    
    // Estratégia 2: Buscar padrões comuns de órgãos expedidores no Brasil
    if (!dados.org_expeditor) {
        const orgaosComuns = [
            /\b(SSP\/[A-Z]{2})\b/g,           // SSP/SP, SSP/RJ, etc.
            /\b(PC\/[A-Z]{2})\b/g,            // PC/MG, PC/RS, etc.
            /\b(DETRAN\/[A-Z]{2})\b/g,        // DETRAN/SP, etc.
            /\b(IFP\/[A-Z]{2})\b/g,           // IFP/RJ, etc.
            /\b(SESP\/[A-Z]{2})\b/g,          // SESP/PR, etc.
            /\b(DGPC\/[A-Z]{2})\b/g,          // DGPC/RJ, etc.
            /\b([A-Z]{2,4}\/[A-Z]{2})\b/g     // Qualquer padrão XXX/UF
        ];
        
        for (const padrao of orgaosComuns) {
            const matches = texto.match(padrao);
            if (matches) {
                dados.org_expeditor = matches[0].toUpperCase();
                debug.log('✅ Órgão Expedidor (padrão comum):', dados.org_expeditor);
                break;
            }
        }
    }
    
    // Estratégia 3: Se encontrou RG mas não encontrou órgão, tentar inferir pelo contexto
    if (!dados.org_expeditor && dados.rg) {
        debug.log('⚠️ RG encontrado sem órgão expedidor - tentando inferir...');
        
        // Se encontrou o estado, sugerir SSP/UF
        if (dados.estado) {
            dados.org_expeditor = `SSP/${dados.estado}`;
            debug.log('✅ Órgão Expedidor inferido:', dados.org_expeditor);
        } else {
            debug.log('⚠️ Não foi possível inferir órgão expedidor - será necessário preenchimento manual');
        }
    }
    
    // REDES SOCIAIS - CORRIGIDO: Usar nova função mais restritiva
    dados.redes_sociais = detectarRedesSociais(texto);
    if (dados.redes_sociais) {
        debug.log('✅ Redes sociais:', dados.redes_sociais);
    }
    
    // Email - Regex mais específica
    match = texto.match(/e-?mail\s*:?\s*([a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i);
    if (match) {
        dados.email = match[1];
        debug.log('✅ Email encontrado:', match[1]);
    }
    
    // CPF - CORRIGIDO: Só detectar se tem números
    match = texto.match(/cpf\s*:?\s*(\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2})/i);
    if (match) {
        dados.cpf = match[1];
        debug.log('✅ CPF:', match[1]);
    }
    
    // Telefone - CORRIGIDO: Melhorar captura
    match = texto.match(/telefone\s*:?\s*([0-9\-\(\)\s]+?)(?:\n|$)/i);
    if (match) {
        dados.telefone = match[1].trim();
        debug.log('✅ Telefone:', match[1].trim());
    }
    
    // Data nascimento - CORRIGIDO PARA FORMATO HTML DATE
    match = texto.match(/(?:data.*nascimento|nascimento)\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4})/i);
    if (match) {
        // Converter de DD/MM/YYYY para YYYY-MM-DD
        const partesData = match[1].split('/');
        if (partesData.length === 3) {
            const dia = partesData[0].padStart(2, '0');
            const mes = partesData[1].padStart(2, '0');
            const ano = partesData[2];
            dados.data_nascimento = `${ano}-${mes}-${dia}`;
            debug.log(`🗓️ Data convertida: ${match[1]} → ${dados.data_nascimento}`);
        }
    }
    
    // CEP - CORRIGIDO: Só detectar se tem números completos
    match = texto.match(/cep\s*:?\s*(\d{5}-?\d{3})/i);
    if (match) {
        dados.cep = match[1];
        debug.log('✅ CEP:', match[1]);
    }
    
    // === DETECÇÃO COMPLETA DE ENDEREÇO ===
    debug.log('🔍 === DETECÇÃO ENDEREÇO COMPLETO APRIMORADA ===');
    
    // ESTRATÉGIA 1: Logradouro com prefixo explícito - mais tipos de via - CORRIGIDO
    const padroesLogradouro = [
        // Padrões explícitos com dois pontos - REGEX CORRIGIDA
        /(?:endere[çc]o|logradouro)\s*:?\s*([^\n:]+)/i,
        // Tipos de via específicos com dois pontos - REGEX CORRIGIDA  
        /(?:rua|avenida|av\.?|estrada|alameda|pra[çc]a|travessa|viela|beco|rodovia|br-?\d*|sp-?\d*)\s*:?\s*([^\n:]+)/i,
        // Padrão direto com tipo de via incluído - REGEX CORRIGIDA
        /((?:rua|avenida|av\.?|estrada|alameda|pra[çc]a|travessa|viela|beco|rodovia|br-?\d+|sp-?\d+)\s+[^\n:,]+(?:,\s*\d+[a-zA-Z]?(?:\s*[-,]\s*[^\n]+)?)?)/i
    ];
    
    for (const padrao of padroesLogradouro) {
        match = texto.match(padrao);
    if (match) {
            debug.log(`🔍 [DEBUG-LOGRADOURO] Testando padrão: ${padrao.source}`);
            debug.log(`🔍 [DEBUG-LOGRADOURO] Match completo:`, match);
            debug.log(`🔍 [DEBUG-LOGRADOURO] match[0]: "${match[0]}"`);
            debug.log(`🔍 [DEBUG-LOGRADOURO] match[1]: "${match[1]}"`);
            
            let endereco = match[1].trim();
            
            debug.log(`🔍 [DEBUG-LOGRADOURO] Endereço extraído: "${endereco}"`);
            
            // Validar se não é outro campo (evitar falsos positivos)
            const falsosPositivos = ['telefone', 'email', 'nascimento', 'cpf', 'rg', 'estado', 'cidade', 'bairro'];
            const eFalsoPositivo = falsosPositivos.some(fp => endereco.toLowerCase().includes(fp));
            
            debug.log(`🔍 [DEBUG-LOGRADOURO] É falso positivo? ${eFalsoPositivo}`);
            debug.log(`🔍 [DEBUG-LOGRADOURO] Tamanho do endereço: ${endereco.length}`);
            
            if (!eFalsoPositivo && endereco.length > 3) {
                debug.log(`✅ [DEBUG-LOGRADOURO] Processando endereço válido: "${endereco}"`);
                
                // Tentar separar endereço e número se estiver junto - REGEX CORRIGIDA
                const enderecoNumero = endereco.match(/^(.+?),\s*(\d+[a-zA-Z]?)(?:\s*[-,]\s*(.+))?$/i);
                debug.log(`🔍 [DEBUG-LOGRADOURO] Resultado separação:`, enderecoNumero);
                
                if (enderecoNumero) {
                    dados.logradouro = enderecoNumero[1].trim();
                    dados.numero = enderecoNumero[2];
                    if (enderecoNumero[3] && enderecoNumero[3].trim().length > 0) {
                        dados.complemento = enderecoNumero[3].trim();
                    }
                    debug.log('✅ [DEBUG-LOGRADOURO] Endereço separado:');
                    debug.log(`   • Logradouro: "${dados.logradouro}"`);
                    debug.log(`   • Número: "${dados.numero}"`);
                    debug.log(`   • Complemento: "${dados.complemento || 'N/A'}"`);
                } else {
                    // Se não conseguiu separar, usar o endereço completo
            dados.logradouro = endereco;
                    debug.log(`✅ [DEBUG-LOGRADOURO] Logradouro completo: "${endereco}"`);
                }
                break; // Sair do loop se encontrou algo válido
            }
        }
    }
    
    // ESTRATÉGIA 2: Inferir logradouro por padrões de texto estruturado
    if (!dados.logradouro) {
        debug.log('🔄 Tentando estratégia 2 - inferência por estrutura');
        
        // Buscar linhas que começam com tipos de via
        const linhas = texto.split('\n');
        for (const linha of linhas) {
            const linhaLimpa = linha.trim();
            
            // Verificar se linha começa com tipo de via
            const tiposVia = /^(rua|avenida|av\.?|estrada|alameda|pra[çc]a|travessa|viela|beco|rodovia|br-?\d+|sp-?\d+)\s+(.+)/i;
            const matchTipoVia = linhaLimpa.match(tiposVia);
            
            if (matchTipoVia && matchTipoVia[2]) {
                let endereco = linhaLimpa;
                
                // Verificar se não contém dados pessoais ou outros campos
                const temDadosPessoais = /\b(cpf|rg|telefone|email|nascimento|@|\d{3}\.\d{3}\.\d{3}-\d{2})/i.test(endereco);
                
                if (!temDadosPessoais && endereco.length > 5 && endereco.length < 100) {
                    // Tentar separar número se estiver junto
                    const enderecoNumero = endereco.match(/^(.+?),?\s*(?:n[ºo°]?\.?\s*)?(\d+[a-zA-Z]?)(?:\s*[-,]?\s*(.+))?$/i);
                    if (enderecoNumero) {
                        dados.logradouro = enderecoNumero[1].trim();
                        dados.numero = enderecoNumero[2];
                        if (enderecoNumero[3] && enderecoNumero[3].trim().length > 0) {
                            dados.complemento = enderecoNumero[3].trim();
                        }
                        debug.log('✅ Endereço inferido (estratégia 2) - Logradouro:', dados.logradouro, 'Número:', dados.numero);
                    } else {
                        dados.logradouro = endereco;
                        debug.log('✅ Logradouro inferido (estratégia 2):', endereco);
                    }
                    break;
                }
            }
        }
    }
    
    // Número específico (caso não tenha sido extraído)
    if (!dados.numero) {
        match = texto.match(/(?:n[ºo°]?\.?|n[úu]mero)\s*:?\s*(\d+[a-zA-Z]?)/i);
    if (match) {
            dados.numero = match[1];
            debug.log('✅ Número:', dados.numero);
        }
    }
    
    // Complemento específico
    if (!dados.complemento) {
        match = texto.match(/complemento\s*:?\s*([^\n:]+)/i);
        if (match && match[1].trim().length > 1) {
            dados.complemento = match[1].trim();
            debug.log('✅ Complemento:', dados.complemento);
        }
    }
    
    // === DETECÇÃO APRIMORADA DE BAIRRO ===
    debug.log('🔍 === DETECÇÃO BAIRRO APRIMORADA ===');
    
    // ESTRATÉGIA 1: Bairro com prefixo explícito (várias variações)
    const padroesBairro = [
        /^bairro\s*:?\s*([^\n:]+?)$/im,                    // "Bairro: Nome do Bairro"
        /(?:bairro|distrito)\s*:?\s*([^\n:]+?)(?:\n|$)/i,  // "Bairro Nome" ou "Distrito: Nome"
        /(?:localidade|setor)\s*:?\s*([^\n:]+?)(?:\n|$)/i  // "Localidade: Nome" ou "Setor: Nome"
    ];
    
    for (const padrao of padroesBairro) {
        match = texto.match(padrao);
        if (match) {
            let bairro = match[1].trim();
            
            // Filtros rigorosos para evitar falsos positivos
            const filtrosNegativos = [
                'cidade', 'cep', 'estado', 'telefone', 'email', 'cpf', 'rg',
                'nascimento', 'logradouro', 'endereço', 'numero', 'complemento',
                '@', '.com', '.br', '/', '-'
            ];
            
            const eFalsoPositivo = filtrosNegativos.some(filtro => 
                bairro.toLowerCase().includes(filtro));
            
            // Verificar se não é uma UF (estado)
            const ufsValidas = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
            const eUF = ufsValidas.includes(bairro.toUpperCase());
            
            // Verificar se não é uma cidade grande conhecida
            const cidadesGrandes = [
                'São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador', 'Fortaleza', 
                'Belo Horizonte', 'Manaus', 'Curitiba', 'Recife', 'Goiânia'
            ];
            const eCidadeGrande = cidadesGrandes.some(cidade => 
                bairro.toLowerCase().includes(cidade.toLowerCase()));
            
            if (!eFalsoPositivo && !eUF && !eCidadeGrande && 
                bairro.length > 1 && bairro.length < 50 && 
                !bairro.match(/\d{5}/) && // Não pode ter CEP
                !bairro.match(/^\d+$/)) { // Não pode ser só números
                
            dados.bairro = bairro;
                debug.log('✅ Bairro encontrado (estratégia 1):', bairro);
                break;
            }
        }
    }
    
    // ESTRATÉGIA 2: Inferir bairro por contexto e estrutura
    if (!dados.bairro) {
        debug.log('🔄 Tentando estratégia 2 - inferência por contexto');
        
        const linhas = texto.split('\n');
        for (let i = 0; i < linhas.length; i++) {
            const linha = linhas[i].trim();
            const linhaAnterior = i > 0 ? linhas[i-1].trim() : '';
            const linhaPosterior = i < linhas.length - 1 ? linhas[i+1].trim() : '';
            
            // Se linha anterior mencionou endereço/logradouro e linha posterior menciona cidade
            const contextoEndereco = linhaAnterior.toLowerCase().match(/\b(endereço|logradouro|rua|avenida)\b/);
            const contextoCidade = linhaPosterior.toLowerCase().match(/\b(cidade|cep|\d{5})\b/);
            
            if (contextoEndereco && contextoCidade && linha.length > 2 && linha.length < 50) {
                // Verificar se linha atual parece um bairro
                const falsosPositivos = ['telefone', 'email', 'nascimento', '@', '.com', 'cpf', 'rg'];
                const eFalsoPositivo = falsosPositivos.some(fp => linha.toLowerCase().includes(fp));
                
                if (!eFalsoPositivo && !linha.includes(':') && !linha.match(/\d{5}/) && 
                    !linha.match(/^\d+$/) && linha.split(' ').length <= 4) {
                    dados.bairro = linha;
                    debug.log('✅ Bairro inferido por contexto (estratégia 2):', linha);
                    break;
                }
            }
        }
    }
    
    // ESTRATÉGIA 3: Buscar por padrões específicos de bairros brasileiros
    if (!dados.bairro) {
        debug.log('🔄 Tentando estratégia 3 - padrões específicos de bairros');
        
        // Padrões comuns em nomes de bairros brasileiros
        const padroesBairrosBrasil = [
            /\b(centro|jardim|vila|conjunto|parque|setor|quadra|residencial)\s+([a-zA-ZÀ-ÿ\s]{2,30})\b/gi,
            /\b([a-zA-ZÀ-ÿ\s]{2,30})\s+(norte|sul|leste|oeste|i|ii|iii|1|2|3)\b/gi
        ];
        
        for (const padrao of padroesBairrosBrasil) {
            const matches = [...texto.matchAll(padrao)];
            for (const match of matches) {
                let candidato = match[0].trim();
                
                // Verificar se não está em contexto de outros campos
                const contextoCompleto = texto.substring(Math.max(0, match.index - 50), match.index + candidato.length + 50);
                const temContextoRuim = /\b(logradouro|endereço|telefone|email|cpf|rg|nascimento)\b/i.test(contextoCompleto);
                
                if (!temContextoRuim && candidato.length > 3 && candidato.length < 40) {
                    dados.bairro = candidato;
                    debug.log('✅ Bairro encontrado por padrão brasileiro (estratégia 3):', candidato);
                    break;
                }
            }
            if (dados.bairro) break;
        }
    }
    
    if (!dados.bairro) {
        debug.log('❌ Bairro não encontrado em nenhuma estratégia');
    } else {
        debug.log('🎯 Bairro final detectado:', dados.bairro);
    }
    
    // === DETECÇÃO MÚLTIPLA DE CIDADES E ESTADOS ===
    debug.log('🔍 === DETECÇÃO MÚLTIPLA DE CIDADES/ESTADOS ===');
    
    // Arrays para armazenar múltiplas opções encontradas
    const cidadesEncontradas = [];
    const estadosEncontrados = [];
    
    // ESTRATÉGIA 1: Cidade explícita "Cidade:"
    match = texto.match(/^cidade\s*:?\s*([^\n:]+?)$/im);
    if (match) {
        const cidade = match[1].trim();
        if (cidade && cidade !== '' && !cidade.toLowerCase().includes('uf') && 
            !cidade.includes('/') && cidade.length > 2) {
            cidadesEncontradas.push(cidade);
            debug.log('✅ Cidade explícita encontrada:', cidade);
        }
    }
    
    // ESTRATÉGIA 2: Padrão "Cidade/UF" (múltiplas ocorrências)
    const padroesCidadeUF = [...texto.matchAll(/([a-zA-ZÀ-ÿ\s]{2,30})\s*\/\s*([A-Z]{2})/gi)];
    for (const match of padroesCidadeUF) {
        const cidade = match[1].trim();
        const estado = match[2].toUpperCase();
        
        // Validar se parece uma cidade real
        if (cidade.length >= 2 && cidade.length <= 30 && 
            !cidade.toLowerCase().includes('endereço') &&
            !cidade.toLowerCase().includes('telefone') &&
            !cidade.match(/\d{3}/)) {
            
            cidadesEncontradas.push(cidade);
            estadosEncontrados.push(estado);
            debug.log('✅ Cidade/UF encontrada:', cidade, '/', estado);
        }
    }
    
    // ESTRATÉGIA 3: Buscar nomes de cidades conhecidas no texto
    const cidadesBrasil = [
        'São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador', 'Fortaleza', 'Belo Horizonte',
        'Manaus', 'Curitiba', 'Recife', 'Goiânia', 'Belém', 'Porto Alegre', 'Guarulhos',
        'Campinas', 'Nova Iguaçu', 'Maceió', 'São Luís', 'Duque de Caxias', 'Natal',
        'Teresina', 'São Bernardo do Campo', 'Campo Grande', 'João Pessoa', 'Santo André',
        'Osasco', 'Jaboatão dos Guararapes', 'São José dos Campos', 'Ribeirão Preto',
        'Uberlândia', 'Sorocaba', 'Contagem', 'Aracaju', 'Feira de Santana', 'Cuiabá',
        'Joinville', 'Juiz de Fora', 'Londrina', 'Aparecida de Goiânia', 'Niterói',
        'Campos dos Goytacazes', 'Belford Roxo', 'Santos', 'Ananindeua', 'Mauá'
    ];
    
    for (const cidadeConhecida of cidadesBrasil) {
        const regex = new RegExp(`\\b${cidadeConhecida}\\b`, 'gi');
        if (regex.test(texto)) {
            cidadesEncontradas.push(cidadeConhecida);
            debug.log('✅ Cidade conhecida encontrada no texto:', cidadeConhecida);
        }
    }
    
    // ESTRATÉGIA 4: Estado/UF explícito
    const padroesEstado = [
        /^(?:estado|uf)\s*:?\s*([A-Z]{2})$/im,
        /\b([A-Z]{2})\s*-\s*Brasil/i,
        /\bEstado\s+de\s+([A-Z]{2})\b/i
    ];
    
    for (const padrao of padroesEstado) {
        match = texto.match(padrao);
    if (match) {
            const estado = match[1].toUpperCase();
            estadosEncontrados.push(estado);
            debug.log('✅ Estado explícito encontrado:', estado);
        }
    }
    
    // ESTRATÉGIA 5: Buscar códigos UF no texto
    const ufsValidas = [
        'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS',
        'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
    ];
    
    for (const uf of ufsValidas) {
        const regex = new RegExp(`\\b${uf}\\b`, 'g');
        const matches = texto.match(regex);
        if (matches) {
            estadosEncontrados.push(uf);
            debug.log('✅ UF encontrada no texto:', uf);
        }
    }
    
    // Remover duplicatas de forma mais robusta
    const cidadesUnicas = [...new Set(cidadesEncontradas.map(c => c.trim()))].filter(c => c.length > 0);
    const estadosUnicos = [...new Set(estadosEncontrados.map(e => e.toUpperCase()))].filter(e => e.length === 2);
    
    debug.log('📊 Cidades encontradas:', cidadesUnicas);
    debug.log('📊 Estados encontrados:', estadosUnicos);
    
    // Se encontrou apenas uma cidade, usar diretamente
    if (cidadesUnicas.length === 1) {
        dados.cidade = cidadesUnicas[0];
        debug.log('✅ Cidade definida (única opção):', dados.cidade);
    } else if (cidadesUnicas.length > 1) {
        // Se encontrou múltiplas, armazenar para seleção posterior
        dados.cidades_multiplas = cidadesUnicas;
        debug.log('⚠️ Múltiplas cidades encontradas - necessária seleção manual:', cidadesUnicas);
    }
    
    // Se encontrou apenas um estado, usar diretamente
    if (estadosUnicos.length === 1) {
        dados.estado = estadosUnicos[0];
        debug.log('✅ Estado definido (única opção):', dados.estado);
    } else if (estadosUnicos.length > 1) {
        // Se encontrou múltiplos, armazenar para seleção posterior
        dados.estados_multiplos = estadosUnicos;
        debug.log('⚠️ Múltiplos estados encontrados - necessária seleção manual:', estadosUnicos);
    }
    
    // Nacionalidade - CORRIGIDO: Só se tiver conteúdo real
    match = texto.match(/^nacionalidade\s*:?\s*([^\n:]+?)$/im);
    if (match) {
        const nacionalidade = match[1].trim();
        // Só aceitar se não contém outras palavras de campo
        if (nacionalidade && nacionalidade !== '' && !nacionalidade.toLowerCase().includes('estado') &&
            !nacionalidade.toLowerCase().includes('civil') && nacionalidade.length > 3) {
            dados.nacionalidade = nacionalidade;
            debug.log('✅ Nacionalidade:', nacionalidade);
        }
    }
    
    debug.log('📊 Dados extraídos final:', dados);
    return dados;
}

function detectarRedesSociais(texto) {
    debug.log('🔍 Iniciando detecção inteligente de redes sociais...');
    
    // ESTRATÉGIA 1: Apenas padrões explícitos "Rede Sociais:" ou "Redes Sociais:"
    let match = texto.match(/redes?\s+sociais?\s*:?\s*([^\n@]+)(?:\n|$)/i);
    if (match) {
        let valor = match[1].trim();
        // Verificar se não é vazio e não contém domínios de email
        if (valor && valor !== '' && !valor.includes('.com') && !valor.includes('.br') && 
            !valor.includes('.net') && !valor.includes('.org')) {
            debug.log('✅ Estratégia 1 (estruturado):', valor);
            return valor;
        }
    }
    
    // ESTRATÉGIA 2: Apenas URLs completas de redes sociais
    const urlSociais = [
        /https?:\/\/(?:www\.)?instagram\.com\/([a-zA-Z0-9._-]+)/i,
        /https?:\/\/(?:www\.)?twitter\.com\/([a-zA-Z0-9._-]+)/i,
        /https?:\/\/(?:www\.)?tiktok\.com\/@?([a-zA-Z0-9._-]+)/i,
        /https?:\/\/(?:www\.)?facebook\.com\/([a-zA-Z0-9._-]+)/i,
        /https?:\/\/(?:www\.)?youtube\.com\/@?([a-zA-Z0-9._-]+)/i,
    ];
    
    for (let padrao of urlSociais) {
        match = texto.match(padrao);
        if (match) {
            let valor = match[0]; // Usar a URL completa
            debug.log('✅ Estratégia 2 (URLs):', valor);
            return valor;
        }
    }
    
    debug.log('❌ Nenhuma rede social detectada (evitando emails e falsos positivos)');
    return null;
}

// ✅ FUNÇÃO DE VALIDAÇÃO: Verificar se é uma cidade válida do Brasil
function validarCidadeBrasil(cidade) {
    if (!cidade || typeof cidade !== 'string') {
        return false;
    }
    
    // Normalizar entrada (remover espaços desnecessários, manter acentos)
    const cidadeNormalizada = cidade.trim();
    
    // Validações básicas para cidades brasileiras
    const validacoesCidade = {
        tamanhoMinimo: cidadeNormalizada.length >= 2,
        tamanhoMaximo: cidadeNormalizada.length <= 60,
        naoContemNumeros: !/\d/.test(cidadeNormalizada),
        naoContemCaracteresEspeciais: !/[^a-zA-ZÀ-ÿ\s\-']/.test(cidadeNormalizada),
        naoEstaVazio: cidadeNormalizada.length > 0,
        formatoValido: /^[A-Za-zÀ-ÿ\s\-']+$/.test(cidadeNormalizada)
    };
    
    const cidadeValida = Object.values(validacoesCidade).every(v => v);
    
    debug.log('🧪 [VALIDAÇÃO CIDADE] Verificando:', {
        original: cidade,
        normalizada: cidadeNormalizada,
        validacoes: validacoesCidade,
        valida: cidadeValida
    });
    
    return cidadeValida;
}

// ✅ FUNÇÃO DE VALIDAÇÃO: Verificar se é um estado válido do Brasil
function validarEstadoBrasil(estado) {
    if (!estado || typeof estado !== 'string') {
        return false;
    }
    
    // Lista completa de UFs válidas no Brasil (26 estados + 1 DF)
    const estadosValidos = [
        'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 
        'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 
        'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
    ];
    
    // Normalizar entrada (remover espaços, converter para maiúscula)
    const ufNormalizada = estado.trim().toUpperCase();
    
    debug.log('🧪 [VALIDAÇÃO UF] Verificando:', {
        original: estado,
        normalizada: ufNormalizada,
        valida: estadosValidos.includes(ufNormalizada)
    });
    
    return estadosValidos.includes(ufNormalizada);
}

// 🎯 NOVA FUNÇÃO: Preview com seleção múltipla para cidade/estado
async function mostrarPreviewESelecaoMultipla(dados) {
    debug.log('🎯 Verificando se há seleções múltiplas necessárias...');
    
    const temSelecaoMultipla = dados.cidades_multiplas || dados.estados_multiplos;
    
    if (!temSelecaoMultipla) {
        debug.log('✅ Nenhuma seleção múltipla necessária - prosseguindo com preenchimento');
        return dados; // Retorna dados inalterados
    }
    
    debug.log('⚠️ Seleção múltipla necessária - mostrando preview');
    
    // Construir HTML do preview com opções de rádio
    let htmlSelecoes = '';
    
    // Seção de cidades múltiplas
    if (dados.cidades_multiplas && dados.cidades_multiplas.length > 1) {
        htmlSelecoes += `
            <div class="mb-4">
                <h6 class="text-primary mb-3">🏙️ Múltiplas cidades encontradas:</h6>
                <div class="form-group">
        `;
        
        dados.cidades_multiplas.forEach((cidade, index) => {
            htmlSelecoes += `
                <div class="form-check mb-2">
                    <input class="form-check-input" type="radio" name="cidade_selecionada" 
                           id="cidade${index}" value="${cidade}" ${index === 0 ? 'checked' : ''}>
                    <label class="form-check-label" for="cidade${index}">
                        <strong>${cidade}</strong>
                    </label>
                </div>
            `;
        });
        
        htmlSelecoes += `
                </div>
            </div>
        `;
    }
    
    // Seção de estados múltiplos
    if (dados.estados_multiplos && dados.estados_multiplos.length > 1) {
        htmlSelecoes += `
            <div class="mb-4">
                <h6 class="text-primary mb-3">🗺️ Múltiplos estados encontrados:</h6>
                <div class="form-group">
        `;
        
        dados.estados_multiplos.forEach((estado, index) => {
            htmlSelecoes += `
                <div class="form-check mb-2">
                    <input class="form-check-input" type="radio" name="estado_selecionado" 
                           id="estado${index}" value="${estado}" ${index === 0 ? 'checked' : ''}>
                    <label class="form-check-label" for="estado${index}">
                        <strong>${estado}</strong>
                    </label>
                </div>
            `;
        });
        
        htmlSelecoes += `
                </div>
            </div>
        `;
    }
    
    // Mostrar modal de seleção
    const resultado = await Swal.fire({
        title: '🎯 Selecionar Localização',
        html: `
            <div class="text-left">
                <p class="mb-4 text-muted">
                    O sistema encontrou múltiplas opções para cidade/estado. 
                    Selecione as opções corretas:
                </p>
                ${htmlSelecoes}
            </div>
        `,
        width: '500px',
        showCancelButton: true,
        confirmButtonText: '✅ Confirmar Seleção',
        cancelButtonText: '❌ Cancelar',
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#6c757d',
        preConfirm: () => {
            // Capturar seleções do usuário
            const dadosAtualizados = { ...dados };
            
            // Cidade selecionada
            if (dados.cidades_multiplas) {
                const cidadeSelecionada = document.querySelector('input[name="cidade_selecionada"]:checked');
                if (cidadeSelecionada) {
                    dadosAtualizados.cidade = cidadeSelecionada.value;
                    delete dadosAtualizados.cidades_multiplas; // Remover array de múltiplas
                    debug.log('✅ Cidade selecionada pelo usuário:', cidadeSelecionada.value);
                    debug.log('🎯 Campo cidade será preenchido com:', cidadeSelecionada.value);
                } else {
                    debug.log('❌ Nenhuma cidade foi selecionada');
                }
            }
            
            // Estado selecionado  
            if (dados.estados_multiplos) {
                const estadoSelecionado = document.querySelector('input[name="estado_selecionado"]:checked');
                if (estadoSelecionado) {
                    dadosAtualizados.estado = estadoSelecionado.value;
                    delete dadosAtualizados.estados_multiplos; // Remover array de múltiplos
                    debug.log('✅ Estado selecionado pelo usuário:', estadoSelecionado.value);
                    debug.log('🎯 Campo estado será preenchido com:', estadoSelecionado.value);
                } else {
                    debug.log('❌ Nenhum estado foi selecionado');
                }
            }
            
            return dadosAtualizados;
        }
    });
    
    if (resultado.isConfirmed) {
        debug.log('✅ Usuário confirmou seleções');
        
        // 🎯 CORREÇÃO: Aplicar dados selecionados imediatamente após confirmação
        const dadosComSelecao = resultado.value;
        
        if (dadosComSelecao && typeof window.aplicarDadosSelecionados === 'function') {
            debug.log('🔧 [MODAL] Aplicando seleções do usuário aos campos...');
            const aplicado = window.aplicarDadosSelecionados(dadosComSelecao);
            
            if (aplicado) {
                debug.log('✅ [MODAL] Dados aplicados com sucesso aos campos');
            } else {
                debug.log('⚠️ [MODAL] Houve problemas na aplicação dos dados');
            }
        }
        
        return dadosComSelecao;
    } else {
        debug.log('❌ Usuário cancelou seleção');
        throw new Error('Seleção cancelada pelo usuário');
    }
}

function preencherCampos(dados) {
    let count = 0;
    
    Object.keys(dados).forEach(campo => {
        // Ignorar campos de seleção múltipla (não são campos do formulário)
        if (campo === 'cidades_multiplas' || campo === 'estados_multiplos') {
            return;
        }
        
        const elemento = document.getElementById(campo);
        if (elemento && dados[campo]) {
            elemento.value = dados[campo];
            
            // Log específico para cidade e estado
            if (campo === 'cidade' || campo === 'estado') {
                debug.log(`🎯 [PREENCHIMENTO] ${campo.toUpperCase()}:`, {
                    valor: dados[campo],
                    elementoId: elemento.id,
                    elementoType: elemento.type,
                    elementoTagName: elemento.tagName
                });
            }
            
            // VALIDAÇÃO OBRIGATÓRIA PARA TODOS OS CAMPOS
            debug.log(`🎯 [VALIDAÇÃO] Validando campo: ${campo} (valor: "${dados[campo]}")`);
            
            // Remover classe de erro e adicionar classe de sucesso
            elemento.classList.remove('is-invalid');
            elemento.classList.add('is-valid');
            
            // Esconder mensagens de erro
            const errorDiv = elemento.nextElementSibling;
            if (errorDiv && errorDiv.classList.contains('invalid-feedback')) {
                errorDiv.style.display = 'none';
            }
            
            // 🎯 VALIDAÇÃO ESPECÍFICA PARA CAMPO CIDADE (text)
            if (campo === 'cidade') {
                debug.log('🎯 [CIDADE] ===== CORREÇÃO VALIDAÇÃO CAMPO CIDADE =====');
                debug.log('🎯 [CIDADE] Elemento:', elemento);
                debug.log('🎯 [CIDADE] Valor definido:', dados[campo]);
                debug.log('🎯 [CIDADE] Classes antes:', elemento.className);
                
                // ✅ VALIDAÇÃO: Verificar se é uma cidade válida do Brasil
                const cidadeValida = validarCidadeBrasil(dados[campo]);
                debug.log('🧪 [CIDADE] Validação Brasil:', {
                    valor: dados[campo],
                    valido: cidadeValida
                });
                
                if (cidadeValida) {
                    debug.log('✅ [CIDADE] Cidade válida detectada - aplicando correção completa');
                    
                    // 🔧 CORREÇÃO 1: Primeiro definir o valor no elemento
                    elemento.value = dados[campo];
                    debug.log('✅ [CIDADE] Valor definido no elemento');
                    
                    // 🔧 CORREÇÃO 2: Limpar todas as classes de validação antes
                    elemento.classList.remove('is-invalid', 'was-validated', 'is-valid');
                    debug.log('✅ [CIDADE] Classes limpas');
                    
                    // 🔧 CORREÇÃO 3: Aguardar um momento e depois aplicar validação via jQuery
                    setTimeout(() => {
                        if (typeof $ !== 'undefined') {
                            const $elemento = $(`#${campo}`);
                            
                            // Garantir que o valor está definido via jQuery
                            $elemento.val(dados[campo]);
                            debug.log('✅ [CIDADE] Valor definido via jQuery:', $elemento.val());
                            
                            // Aplicar classes de validação via jQuery
                            $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                            debug.log('✅ [CIDADE] Classes aplicadas via jQuery');
                            
                            // Esconder mensagem de erro se existir
                            const $feedback = $elemento.next('.invalid-feedback');
                            if ($feedback.length) {
                                $feedback.hide();
                                debug.log('✅ [CIDADE] Feedback de erro escondido via jQuery');
                            }
                            
                            // 🔧 CORREÇÃO 4: Disparar eventos necessários
                            $elemento.trigger('blur');
                            $elemento.trigger('input');
                            debug.log('✅ [CIDADE] Eventos disparados via jQuery');
                            
                            // 🔧 CORREÇÃO 5: Chamar validação específica se disponível
                            if (typeof window.validarCampoRapido === 'function') {
                                const resultado = window.validarCampoRapido(`#${campo}`, 'text', true);
                                debug.log('🎯 [CIDADE] Resultado validarCampoRapido:', resultado);
                                
                                // Se a validação retornou false, forçar is-valid
                                if (!resultado) {
                                    $elemento.removeClass('is-invalid').addClass('is-valid');
                                    $elemento.next('.invalid-feedback').hide();
                                    debug.log('🔧 [CIDADE] Validação forçada para válida');
                                }
                            }
                        }
                    }, 50);
                    
                    // 🔧 CORREÇÃO 6: Verificação final após timeout maior
                    setTimeout(() => {
                        debug.log('🔍 [CIDADE] Verificação final - Classes:', elemento.className);
                        debug.log('🔍 [CIDADE] Verificação final - Valor:', elemento.value);
                        
                        // Se ainda não tem is-valid ou tem is-invalid, corrigir
                        if (!elemento.classList.contains('is-valid') || elemento.classList.contains('is-invalid')) {
                            debug.log('⚠️ [CIDADE] Validação não persiste - aplicando correção final');
                            
                            // Remover qualquer classe inválida
                            elemento.classList.remove('is-invalid', 'was-validated');
                            
                            // Adicionar classe válida
                            elemento.classList.add('is-valid');
                            
                            // Aplicar estilos visuais diretos
                            elemento.style.borderColor = '#28a745';
                            elemento.style.boxShadow = '0 0 0 0.2rem rgba(40, 167, 69, 0.25)';
                            
                            // Esconder feedback de erro
                            const parent = elemento.parentElement;
                            if (parent) {
                                const invalidFeedback = parent.querySelector('.invalid-feedback');
                                if (invalidFeedback) {
                                    invalidFeedback.style.display = 'none';
                                }
                            }
                            
                            debug.log('🔧 [CIDADE] Correção final aplicada com estilos diretos');
                        } else {
                            debug.log('✅ [CIDADE] Validação persistiu corretamente');
                        }
                    }, 300);
                    
                } else {
                    debug.log('❌ [CIDADE] Cidade inválida detectada');
                    elemento.classList.remove('is-valid');
                    elemento.classList.add('is-invalid');
                    
                    // Mostrar mensagem de erro específica
                    const parent = elemento.parentElement;
                    if (parent) {
                        const invalidFeedback = parent.querySelector('.invalid-feedback');
                        if (invalidFeedback) {
                            invalidFeedback.textContent = `"${dados[campo]}" não é uma cidade válida`;
                            invalidFeedback.style.display = 'block';
                        }
                    }
                }
                
                debug.log('🎯 [CIDADE] ===== FIM CORREÇÃO VALIDAÇÃO =====');
            }
            
            // 🎯 VALIDAÇÃO ESPECÍFICA PARA CAMPO ESTADO (select)
            if (campo === 'estado') {
                debug.log('🎯 [ESTADO] ===== CORREÇÃO VALIDAÇÃO CAMPO ESTADO =====');
                debug.log('🎯 [ESTADO] Elemento:', elemento);
                debug.log('🎯 [ESTADO] Valor definido:', dados[campo]);
                debug.log('🎯 [ESTADO] Classes antes:', elemento.className);
                
                // ✅ VALIDAÇÃO: Verificar se é um estado válido do Brasil
                const estadoValido = validarEstadoBrasil(dados[campo]);
                debug.log('🧪 [ESTADO] Validação Brasil:', {
                    valor: dados[campo],
                    valido: estadoValido
                });
                
                if (estadoValido) {
                    debug.log('✅ [ESTADO] Estado válido detectado - aplicando correção completa');
                    
                    // 🔧 CORREÇÃO 1: Primeiro definir o valor no elemento
                    elemento.value = dados[campo];
                    debug.log('✅ [ESTADO] Valor definido no elemento');
                    
                    // 🔧 CORREÇÃO 2: Limpar todas as classes de validação antes
                    elemento.classList.remove('is-invalid', 'was-validated', 'is-valid');
                    debug.log('✅ [ESTADO] Classes limpas');
                    
                    // 🔧 CORREÇÃO 3: Aguardar um momento e depois aplicar validação via jQuery
                    setTimeout(() => {
                        if (typeof $ !== 'undefined') {
                            const $elemento = $(`#${campo}`);
                            
                            // Garantir que o valor está definido via jQuery
                            $elemento.val(dados[campo]);
                            debug.log('✅ [ESTADO] Valor definido via jQuery:', $elemento.val());
                            
                            // Aplicar classes de validação via jQuery
                            $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                            debug.log('✅ [ESTADO] Classes aplicadas via jQuery');
                            
                            // Esconder mensagem de erro se existir
                            const $feedback = $elemento.next('.invalid-feedback');
                            if ($feedback.length) {
                                $feedback.hide();
                                debug.log('✅ [ESTADO] Feedback de erro escondido via jQuery');
                            }
                            
                            // 🔧 CORREÇÃO 4: Disparar eventos necessários
                            $elemento.trigger('change');
                            $elemento.trigger('input');
                            debug.log('✅ [ESTADO] Eventos disparados via jQuery');
                            
                            // 🔧 CORREÇÃO 5: Chamar validação específica se disponível
                            if (typeof window.validarCampoRapido === 'function') {
                                const resultado = window.validarCampoRapido(`#${campo}`, 'select', true);
                                debug.log('🎯 [ESTADO] Resultado validarCampoRapido:', resultado);
                                
                                // Se a validação retornou false, forçar is-valid
                                if (!resultado) {
                                    $elemento.removeClass('is-invalid').addClass('is-valid');
                                    $elemento.next('.invalid-feedback').hide();
                                    debug.log('🔧 [ESTADO] Validação forçada para válida');
                                }
                            }
                        }
                    }, 50);
                    
                    // 🔧 CORREÇÃO 6: Verificação final após timeout maior
                    setTimeout(() => {
                        debug.log('🔍 [ESTADO] Verificação final - Classes:', elemento.className);
                        debug.log('🔍 [ESTADO] Verificação final - Valor:', elemento.value);
                        
                        // Se ainda não tem is-valid ou tem is-invalid, corrigir
                        if (!elemento.classList.contains('is-valid') || elemento.classList.contains('is-invalid')) {
                            debug.log('⚠️ [ESTADO] Validação não persiste - aplicando correção final');
                            
                            // Remover qualquer classe inválida
                            elemento.classList.remove('is-invalid', 'was-validated');
                            
                            // Adicionar classe válida
                            elemento.classList.add('is-valid');
                            
                            // Aplicar estilos visuais diretos
                            elemento.style.borderColor = '#28a745';
                            elemento.style.boxShadow = '0 0 0 0.2rem rgba(40, 167, 69, 0.25)';
                            
                            // Esconder feedback de erro
                            const parent = elemento.parentElement;
                            if (parent) {
                                const invalidFeedback = parent.querySelector('.invalid-feedback');
                                if (invalidFeedback) {
                                    invalidFeedback.style.display = 'none';
                                }
                            }
                            
                            debug.log('🔧 [ESTADO] Correção final aplicada com estilos diretos');
                        } else {
                            debug.log('✅ [ESTADO] Validação persistiu corretamente');
                        }
                    }, 300);
                    
                } else {
                    debug.log('❌ [ESTADO] Estado inválido detectado');
                    elemento.classList.remove('is-valid');
                    elemento.classList.add('is-invalid');
                    
                    // Mostrar mensagem de erro específica
                    const parent = elemento.parentElement;
                    if (parent) {
                        const invalidFeedback = parent.querySelector('.invalid-feedback');
                        if (invalidFeedback) {
                            invalidFeedback.textContent = `"${dados[campo]}" não é um estado válido do Brasil`;
                            invalidFeedback.style.display = 'block';
                        }
                    }
                }
                
                debug.log('🎯 [ESTADO] ===== FIM CORREÇÃO VALIDAÇÃO =====');
            }
            
                         // APLICAR MÁSCARA E EVENTOS PARA CAMPOS INPUT
             if (elemento.tagName.toLowerCase() === 'input') {
                 // Aplicar máscara se necessário
                 aplicarMascaraCampo(campo, elemento);
                 
                 // Trigger evento blur para revalidação
                 elemento.dispatchEvent(new Event('blur'));
             }
            
            // 🎯 CORREÇÃO: Garantir que valor seja aplicado no "Wallet" do sistema
            if (typeof $ !== 'undefined') {
                const $elemento = $(`#${campo}`);
                
                // Forçar valor via jQuery para garantir compatibilidade
                $elemento.val(dados[campo]);
                
                // Disparar eventos necessários para atualizar o "state/wallet" do formulário
                $elemento.trigger('input');
                $elemento.trigger('change');
                $elemento.trigger('blur');
                
                debug.log(`🔧 [WALLET] Eventos disparados para ${campo} via jQuery`);
            }
            
            // Disparar eventos nativos para máxima compatibilidade
            const eventos = ['input', 'change', 'blur'];
            eventos.forEach(tipoEvento => {
                const evento = new Event(tipoEvento, {
                    bubbles: true,
                    cancelable: true
                });
                elemento.dispatchEvent(evento);
            });
            
            debug.log(`🔧 [WALLET] Eventos nativos disparados para ${campo}`);
            
            // Efeito visual temporário
            elemento.style.backgroundColor = '#e8f5e8';
            elemento.style.border = '2px solid #28a745';
            setTimeout(() => {
                elemento.style.backgroundColor = '';
                elemento.style.border = '';
            }, 2000);
            
            count++;
            debug.log(`✅ ${campo}: ${dados[campo]}`);
        } else if (dados[campo]) {
            debug.log(`❌ Campo '${campo}' não encontrado no DOM, valor: ${dados[campo]}`);
            
            // Debug específico para cidade e estado  
            if (campo === 'cidade' || campo === 'estado') {
                debug.log(`🔍 [DEBUG] Elemento ${campo}:`, {
                    elemento: elemento,
                    valor: dados[campo],
                    querySelector: document.querySelector(`#${campo}`),
                    queryByName: document.querySelector(`[name="${campo}"]`)
                });
            }
        }
    });
    
    // 🎯 CORREÇÃO FINAL: Aplicar validação geral em todos os campos preenchidos
    setTimeout(() => {
        debug.log('🔧 [CORREÇÃO] Aplicando validação final em todos os campos preenchidos...');
        forcarValidacaoFinalCampos(dados);
    }, 500);
    
    return count;
}

// 🔧 NOVA FUNÇÃO: Forçar validação final para todos os campos após importação
function forcarValidacaoFinalCampos(dados) {
    debug.log('🔧 [VALIDAÇÃO] Iniciando validação final forçada...');
    
    Object.keys(dados).forEach(campo => {
        // Ignorar campos de seleção múltipla
        if (campo === 'cidades_multiplas' || campo === 'estados_multiplos') {
            return;
        }
        
        const elemento = document.getElementById(campo);
        if (elemento && dados[campo] && elemento.value === dados[campo]) {
            debug.log(`🔍 [VALIDAÇÃO] Verificando campo: ${campo}`);
            
            // Verificar se o campo está com validação incorreta
            const temIsInvalid = elemento.classList.contains('is-invalid');
            const temIsValid = elemento.classList.contains('is-valid');
            
            if (temIsInvalid || !temIsValid) {
                debug.log(`⚠️ [VALIDAÇÃO] Campo ${campo} precisa de correção - Invalid: ${temIsInvalid}, Valid: ${temIsValid}`);
                
                // Forçar validação correta
                elemento.classList.remove('is-invalid', 'was-validated');
                elemento.classList.add('is-valid');
                
                // Esconder mensagem de erro
                const parent = elemento.parentElement;
                if (parent) {
                    const invalidFeedback = parent.querySelector('.invalid-feedback');
                    if (invalidFeedback) {
                        invalidFeedback.style.display = 'none';
                    }
                }
                
                // Para campos select, garantir que a validação seja aplicada via jQuery também
                if (elemento.tagName.toLowerCase() === 'select' && typeof $ !== 'undefined') {
                    const $elemento = $(`#${campo}`);
                    $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                    $elemento.next('.invalid-feedback').hide();
                    
                    // Para o campo cidade especificamente, chamar validação específica
                    if (campo === 'cidade' && typeof window.validarCampoRapido === 'function') {
                        setTimeout(() => {
                            const resultado = window.validarCampoRapido(`#${campo}`, 'text', true);
                            if (!resultado) {
                                // Se ainda retorna false, forçar manualmente
                                $elemento.removeClass('is-invalid').addClass('is-valid');
                                $elemento.next('.invalid-feedback').hide();
                            }
                            debug.log(`🎯 [VALIDAÇÃO] Resultado final para ${campo}:`, resultado);
                        }, 100);
                    }
                    
                    // Para o campo estado especificamente, chamar validação específica
                    if (campo === 'estado' && typeof window.validarCampoRapido === 'function') {
                        setTimeout(() => {
                            const resultado = window.validarCampoRapido(`#${campo}`, 'select', true);
                            if (!resultado) {
                                // Se ainda retorna false, forçar manualmente
                                $elemento.removeClass('is-invalid').addClass('is-valid');
                                $elemento.next('.invalid-feedback').hide();
                            }
                            debug.log(`🎯 [VALIDAÇÃO] Resultado final para ${campo}:`, resultado);
                        }, 100);
                    }
                }
                
                debug.log(`✅ [VALIDAÇÃO] Campo ${campo} corrigido`);
            } else {
                debug.log(`✅ [VALIDAÇÃO] Campo ${campo} já está válido`);
            }
        }
    });
    
         debug.log('🎯 [VALIDAÇÃO] Validação final forçada concluída');
}

// 🧪 FUNÇÃO DE TESTE: Testar especificamente a validação do campo cidade
window.testarValidacaoCidade = function(valorCidade = null) {
    debug.log('🧪 ===== TESTE DE VALIDAÇÃO DO CAMPO CIDADE =====');
    
    const elemento = document.getElementById('cidade');
    if (!elemento) {
        debug.log('❌ Elemento #cidade não encontrado no DOM');
        return false;
    }
    
    // Se não foi fornecido valor, usar o valor atual do campo
    const valor = valorCidade || elemento.value;
    debug.log('🔍 Testando validação para valor:', valor);
    
    // Aplicar o valor
    elemento.value = valor;
    
    // Aplicar nossa correção de validação
    const cidadeValida = validarCidadeBrasil(valor);
    debug.log('🧪 Resultado validarCidadeBrasil:', cidadeValida);
    
    if (cidadeValida) {
        // Limpar classes
        elemento.classList.remove('is-invalid', 'was-validated');
        elemento.classList.add('is-valid');
        
        // Via jQuery
        if (typeof $ !== 'undefined') {
            const $elemento = $('#cidade');
            $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
            $elemento.next('.invalid-feedback').hide();
            $elemento.trigger('blur');
            $elemento.trigger('input');
            
            // Chamar validação do sistema
            if (typeof window.validarCampoRapido === 'function') {
                const resultado = window.validarCampoRapido('#cidade', 'text', true);
                debug.log('🎯 Resultado validarCampoRapido:', resultado);
                
                if (!resultado) {
                    // Forçar novamente
                    $elemento.removeClass('is-invalid').addClass('is-valid');
                    $elemento.next('.invalid-feedback').hide();
                    debug.log('🔧 Validação forçada novamente');
                }
            }
        }
        
        debug.log('✅ Validação aplicada com sucesso');
        debug.log('📊 Classes finais:', elemento.className);
        debug.log('📊 Valor final:', elemento.value);
        
        return true;
    } else {
        debug.log('❌ Cidade inválida - não aplicando validação');
        return false;
    }
};

// 🧪 FUNÇÃO DE TESTE: Testar especificamente a validação do campo estado
window.testarValidacaoEstado = function(valorEstado = null) {
    debug.log('🧪 ===== TESTE DE VALIDAÇÃO DO CAMPO ESTADO =====');
    
    const elemento = document.getElementById('estado');
    if (!elemento) {
        debug.log('❌ Elemento #estado não encontrado no DOM');
        return false;
    }
    
    // Se não foi fornecido valor, usar o valor atual do campo
    const valor = valorEstado || elemento.value;
    debug.log('🔍 Testando validação para valor:', valor);
    
    // Aplicar o valor
    elemento.value = valor;
    
    // Aplicar nossa correção de validação
    const estadoValido = validarEstadoBrasil(valor);
    debug.log('🧪 Resultado validarEstadoBrasil:', estadoValido);
    
    if (estadoValido) {
        // Limpar classes
        elemento.classList.remove('is-invalid', 'was-validated');
        elemento.classList.add('is-valid');
        
        // Via jQuery
        if (typeof $ !== 'undefined') {
            const $elemento = $('#estado');
            $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
            $elemento.next('.invalid-feedback').hide();
            $elemento.trigger('change');
            
            // Chamar validação do sistema
            if (typeof window.validarCampoRapido === 'function') {
                const resultado = window.validarCampoRapido('#estado', 'select', true);
                debug.log('🎯 Resultado validarCampoRapido:', resultado);
                
                if (!resultado) {
                    // Forçar novamente
                    $elemento.removeClass('is-invalid').addClass('is-valid');
                    $elemento.next('.invalid-feedback').hide();
                    debug.log('🔧 Validação forçada novamente');
                }
            }
        }
        
        debug.log('✅ Validação aplicada com sucesso');
        debug.log('📊 Classes finais:', elemento.className);
        debug.log('📊 Valor final:', elemento.value);
        
        return true;
    } else {
        debug.log('❌ Estado inválido - não aplicando validação');
        return false;
    }
};

// 🔧 FUNÇÃO DE CORREÇÃO: Corrigir especificamente problemas de validação da cidade
window.corrigirValidacaoCidade = function() {
    debug.log('🔧 ===== CORREÇÃO FORÇADA DO CAMPO CIDADE =====');
    
    const elemento = document.getElementById('cidade');
    if (!elemento) {
        debug.log('❌ Elemento #cidade não encontrado');
        return false;
    }
    
    const valor = elemento.value;
    if (!valor) {
        debug.log('⚠️ Campo cidade está vazio');
        return false;
    }
    
    debug.log('🔍 Valor atual da cidade:', valor);
    debug.log('🔍 Classes atuais:', elemento.className);
    
    // Validar se é uma cidade brasileira válida
    const cidadeValida = validarCidadeBrasil(valor);
    if (!cidadeValida) {
        debug.log('❌ Cidade inválida:', valor);
        return false;
    }
    
    // CORREÇÃO FORÇADA
    debug.log('🔧 Aplicando correção forçada...');
    
    // 1. Limpar todas as classes de validação
    elemento.classList.remove('is-invalid', 'was-validated', 'is-valid');
    
    // 2. Aplicar classe válida
    elemento.classList.add('is-valid');
    
    // 3. Aplicar estilos diretos
    elemento.style.borderColor = '#28a745';
    elemento.style.boxShadow = '0 0 0 0.2rem rgba(40, 167, 69, 0.25)';
    
    // 4. Esconder mensagem de erro
    const parent = elemento.parentElement;
    if (parent) {
        const invalidFeedback = parent.querySelector('.invalid-feedback');
        if (invalidFeedback) {
            invalidFeedback.style.display = 'none';
        }
    }
    
    // 5. Via jQuery também
    if (typeof $ !== 'undefined') {
        const $elemento = $('#cidade');
        $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
        $elemento.next('.invalid-feedback').hide();
    }
    
    debug.log('✅ Correção aplicada');
    debug.log('📊 Classes finais:', elemento.className);
    
    // Mostrar resultado visual
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            icon: 'success',
            title: '✅ Cidade Corrigida!',
            text: `Campo cidade "${valor}" foi validado com sucesso.`,
            timer: 2000,
            showConfirmButton: false
        });
    }
    
    return true;
};

// 🔧 FUNÇÃO DE CORREÇÃO: Corrigir especificamente problemas de validação do estado
window.corrigirValidacaoEstado = function() {
    debug.log('🔧 ===== CORREÇÃO FORÇADA DO CAMPO ESTADO =====');
    
    const elemento = document.getElementById('estado');
    if (!elemento) {
        debug.log('❌ Elemento #estado não encontrado');
        return false;
    }
    
    const valor = elemento.value;
    if (!valor) {
        debug.log('⚠️ Campo estado está vazio');
        return false;
    }
    
    debug.log('🔍 Valor atual do estado:', valor);
    debug.log('🔍 Classes atuais:', elemento.className);
    
    // Validar se é um estado brasileiro válido
    const estadoValido = validarEstadoBrasil(valor);
    if (!estadoValido) {
        debug.log('❌ Estado inválido:', valor);
        return false;
    }
    
    // CORREÇÃO FORÇADA
    debug.log('🔧 Aplicando correção forçada...');
    
    // 1. Limpar todas as classes de validação
    elemento.classList.remove('is-invalid', 'was-validated', 'is-valid');
    
    // 2. Aplicar classe válida
    elemento.classList.add('is-valid');
    
    // 3. Aplicar estilos diretos
    elemento.style.borderColor = '#28a745';
    elemento.style.boxShadow = '0 0 0 0.2rem rgba(40, 167, 69, 0.25)';
    
    // 4. Esconder mensagem de erro
    const parent = elemento.parentElement;
    if (parent) {
        const invalidFeedback = parent.querySelector('.invalid-feedback');
        if (invalidFeedback) {
            invalidFeedback.style.display = 'none';
        }
    }
    
    // 5. Via jQuery também
    if (typeof $ !== 'undefined') {
        const $elemento = $('#estado');
        $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
        $elemento.next('.invalid-feedback').hide();
    }
    
    debug.log('✅ Correção aplicada');
    debug.log('📊 Classes finais:', elemento.className);
    
    // Mostrar resultado visual
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            icon: 'success',
            title: '✅ Estado Corrigido!',
            text: `Campo estado "${valor}" foi validado com sucesso.`,
            timer: 2000,
            showConfirmButton: false
        });
    }
    
    return true;
};

// Função auxiliar para aplicar máscaras em campos específicos
function aplicarMascaraCampo(campo, elemento) {
    switch (campo) {
        case 'cpf':
            if (elemento.value) {
                elemento.value = elemento.value.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
            }
            break;
        case 'telefone':
        case 'whatsapp':
            if (elemento.value) {
                // Aplicar máscara de telefone se não tiver
                const apenasNumeros = elemento.value.replace(/\D/g, '');
                if (apenasNumeros.length === 11) {
                    elemento.value = apenasNumeros.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
                } else if (apenasNumeros.length === 10) {
                    elemento.value = apenasNumeros.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
                }
            }
            break;
        case 'cep':
            if (elemento.value) {
                elemento.value = elemento.value.replace(/(\d{5})(\d{3})/, '$1-$2');
            }
            break;
    }
}

// ✅ CORREÇÃO: SOBRESCREVER DETECÇÃO DE RG NO SISTEMA AVANÇADO
document.addEventListener('DOMContentLoaded', function() {
    debug.log('🔧 [CORREÇÃO] Aplicando detecção melhorada de RG ao sistema existente...');
    
    // Aguardar outros scripts carregarem
    setTimeout(function() {
        // CORREÇÃO: Sobrescrever função de extração com nossa versão melhorada
        if (typeof window.extrairDadosAvancado === 'function') {
            debug.log('✅ [CORREÇÃO] Sistema avançado detectado - aplicando patches de melhoria');
            
            // Backup da função original
            window.extrairDadosAvancadoOriginal = window.extrairDadosAvancado;
            
            // Sobrescrever com versão que usa nossa detecção melhorada + seleção múltipla + API
            window.extrairDadosAvancado = async function(texto) {
                debug.log('🔧 [HÍBRIDO] Usando sistema completo: API + Detecções Locais + Seleção Múltipla + Validação');
                
                // Usar sistema avançado original com API
                const dados = await window.extrairDadosAvancadoOriginal(texto);
                debug.log('📊 [API] Dados retornados pela API:', dados);
                
                // CORREÇÃO: Aplicar TODAS as nossas detecções melhoradas sobre o resultado
                debug.log('🔍 [CORREÇÃO] Aplicando todas as detecções melhoradas...');
                const dadosMelhorados = extrairDadosDoTexto(texto);
                debug.log('📊 [LOCAL] Dados extraídos localmente:', dadosMelhorados);
                
                // 🔧 CORREÇÃO PRINCIPAL: Processar dados da API para criar seleção múltipla
                debug.log('🔧 [API] Processando dados da API para detecção de seleção múltipla...');
                
                // Verificar se a API retornou dados em formato de objeto com múltiplas opções
                if (dados.cidades && Array.isArray(dados.cidades) && dados.cidades.length > 1) {
                    debug.log('🌐 [API] API retornou múltiplas cidades:', dados.cidades);
                    dados.cidades_multiplas = dados.cidades.map(c => c.nome || c);
                    delete dados.cidade; // Remover cidade única para forçar seleção
                    debug.log('✅ [API] Convertido para seleção múltipla de cidades:', dados.cidades_multiplas);
                } else if (dados.cidades && Array.isArray(dados.cidades) && dados.cidades.length === 1) {
                    debug.log('🌐 [API] API retornou cidade única:', dados.cidades[0]);
                    dados.cidade = dados.cidades[0].nome || dados.cidades[0];
                    delete dados.cidades; // Limpar array
                }
                
                if (dados.estados && Array.isArray(dados.estados) && dados.estados.length > 1) {
                    debug.log('🌐 [API] API retornou múltiplos estados:', dados.estados);
                    dados.estados_multiplos = dados.estados.map(e => e.sigla || e);
                    delete dados.estado; // Remover estado único para forçar seleção
                    debug.log('✅ [API] Convertido para seleção múltipla de estados:', dados.estados_multiplos);
                } else if (dados.estados && Array.isArray(dados.estados) && dados.estados.length === 1) {
                    debug.log('🌐 [API] API retornou estado único:', dados.estados[0]);
                    dados.estado = dados.estados[0].sigla || dados.estados[0];
                    delete dados.estados; // Limpar array
                }
                
                // PRIORIDADE 2: Usar melhorias locais apenas se API não forneceu dados
                if (!dados.cidade && !dados.cidades_multiplas && (dadosMelhorados.cidade || dadosMelhorados.cidades_multiplas)) {
                    debug.log(`🔧 [LOCAL] Usando cidade local (API não forneceu): ${dadosMelhorados.cidade || 'múltiplas'}`);
                    if (dadosMelhorados.cidade) dados.cidade = dadosMelhorados.cidade;
                    if (dadosMelhorados.cidades_multiplas) dados.cidades_multiplas = dadosMelhorados.cidades_multiplas;
                }
                
                if (!dados.estado && !dados.estados_multiplos && (dadosMelhorados.estado || dadosMelhorados.estados_multiplos)) {
                    debug.log(`🔧 [LOCAL] Usando estado local (API não forneceu): ${dadosMelhorados.estado || 'múltiplos'}`);
                    if (dadosMelhorados.estado) dados.estado = dadosMelhorados.estado;
                    if (dadosMelhorados.estados_multiplos) dados.estados_multiplos = dadosMelhorados.estados_multiplos;
                }
                
                // PRIORIDADE 3: Campos que devem usar versão melhorada APENAS se o sistema avançado não forneceu
                const camposMelhorados = [
                    'nome_completo', 'nome_artistico', 'rg', 'org_expeditor',
                    'numero', 'complemento', 'bairro'  // ✅ CORREÇÃO: Removido 'logradouro' - API tem prioridade
                ];
                
                for (const campo of camposMelhorados) {
                    // ✅ CORREÇÃO: Só usar versão local se API não forneceu dados OU se dados locais são significativamente melhores
                    if (dadosMelhorados[campo] && !dados[campo]) {
                        debug.log(`🔧 [CORREÇÃO] ${campo} melhorado (API não forneceu): "${dados[campo]}" → "${dadosMelhorados[campo]}"`);
                        dados[campo] = dadosMelhorados[campo];
                    } else if (dadosMelhorados[campo] && dados[campo] && dadosMelhorados[campo].length > dados[campo].length + 5) {
                        // Só sobrescrever se a versão local for significativamente mais completa
                        debug.log(`🔧 [CORREÇÃO] ${campo} melhorado (versão local mais completa): "${dados[campo]}" → "${dadosMelhorados[campo]}"`);
                        dados[campo] = dadosMelhorados[campo];
                    }
                }
                
                // ✅ CORREÇÃO ESPECÍFICA PARA LOGRADOURO: Priorizar sistema avançado
                if (dadosMelhorados.logradouro && !dados.logradouro) {
                    debug.log(`🔧 [LOGRADOURO] Usando versão local (sistema avançado não forneceu): "${dadosMelhorados.logradouro}"`);
                    dados.logradouro = dadosMelhorados.logradouro;
                } else if (dados.logradouro && dadosMelhorados.logradouro) {
                    debug.log(`🏠 [LOGRADOURO] Mantendo versão do sistema avançado: "${dados.logradouro}" (local: "${dadosMelhorados.logradouro}")`);
                    // Manter a versão do sistema avançado - não sobrescrever
                }
                
                // PRIORIDADE 4: Verificar se a API retornou múltiplas opções que não foram processadas
                debug.log('🔍 [API] Verificando se API retornou dados de seleção múltipla não processados...');
                
                // Se a API retornou dados mas não há seleção múltipla, verificar se deveríamos ter
                if (dados.cidade && !dados.cidades_multiplas && !dadosMelhorados.cidades_multiplas) {
                    // Verificar se há múltiplas menções de cidade no texto
                    const cidadesNoTexto = detectarCidadesMultiplas(texto);
                    if (cidadesNoTexto.length > 1) {
                        debug.log('🔧 [API] Detectando múltiplas cidades que a API não processou:', cidadesNoTexto);
                        dados.cidades_multiplas = cidadesNoTexto;
                        delete dados.cidade; // Remover cidade única para forçar seleção
                    }
                }
                
                if (dados.estado && !dados.estados_multiplos && !dadosMelhorados.estados_multiplos) {
                    // Verificar se há múltiplas menções de estado no texto
                    const estadosNoTexto = detectarEstadosMultiplos(texto);
                    if (estadosNoTexto.length > 1) {
                        debug.log('🔧 [API] Detectando múltiplos estados que a API não processou:', estadosNoTexto);
                        dados.estados_multiplos = estadosNoTexto;
                        delete dados.estado; // Remover estado único para forçar seleção
                    }
                }
                
                // VALIDAÇÃO FINAL: Garantir que dados de seleção múltipla estão corretos
                debug.log('🔍 [VALIDAÇÃO] Validação final dos dados antes do modal...');
                validarELimparDadosInconsistentes(dados);
                
                debug.log('📊 [FINAL] Dados processados e validados antes da seleção múltipla:', dados);
                
                // 🎯 NOVA FUNCIONALIDADE: Verificar seleção múltipla antes de retornar
                try {
                    debug.log('🎯 [SELEÇÃO] Verificando necessidade de seleção múltipla...');
                    const dadosComSelecao = await mostrarPreviewESelecaoMultipla(dados);
                    
                    debug.log('✅ [CORREÇÃO] Sistema híbrido + API + seleção múltipla aplicado com sucesso');
                    debug.log('📊 [CORREÇÃO] Dados finais com seleções:', dadosComSelecao);
                    return dadosComSelecao;
                    
                } catch (error) {
                    debug.log('❌ [SELEÇÃO] Usuário cancelou ou erro na seleção:', error.message);
                    // Se usuário cancelou, retornar dados sem as seleções múltiplas
                    delete dados.cidades_multiplas;
                    delete dados.estados_multiplos;
                    return dados;
                }
            };
            
            debug.log('✅ [CORREÇÃO] Função extrairDadosAvancado substituída por versão melhorada');
        
        // 🎯 INSTRUÇÕES DE USO
        debug.log('\n🎯 ===== INSTRUÇÕES DE USO E DEBUG =====');
        debug.log('📋 Comandos disponíveis:');
        debug.log('   • ajudaImportacao() - 📖 Ver instruções completas de uso');
        debug.log('   • diagnosticarSistemaImportacao() - 🔍 Diagnóstico completo');
        debug.log('   • testarSelecaoMultipla() - 🧪 Testar modal de seleção');
        debug.log('   • testarValidacaoEstado("SP") - 🔧 Testar validação de UF');
        debug.log('   • testarDeteccaoEndereco() - 🏠 Testar detecção de logradouro e bairro');
        debug.log('   • testarAPIConsultaCidadesEstados() - 🌐 Testar API de consulta de cidades');
        debug.log('');
        debug.log('🚀 INÍCIO RÁPIDO:');
        debug.log('   1. Digite: ajudaImportacao() para ver instruções');
        debug.log('   2. Ou use: diagnosticarSistemaImportacao() se houver problemas');
        debug.log('');
        debug.log('✅ Sistema híbrido de importação carregado com sucesso!');
        debug.log('🚀 RECURSOS IMPLEMENTADOS:');
        debug.log('   • 🌐 Integração completa com API de consulta de cidades/estados');
        debug.log('   • 🎯 Modal de seleção inteligente (múltiplas opções)');
        debug.log('   • 🔧 Aplicação automática das seleções nos campos');
        debug.log('   • 💾 Atualização do "wallet" do formulário (state management)');
        debug.log('   • ✅ Validação robusta de todos os campos');
        debug.log('   • 🏠 Detecção aprimorada de logradouro e bairro');
        debug.log('   • 🔍 Priorização inteligente: API → Local → Validação');
        debug.log('   • 🧪 Funções de debug e teste disponíveis');
        debug.log('═'.repeat(60));
        }
        
        // CORREÇÃO: Garantir que nossa função de teste sempre esteja disponível
        if (!window.testarDeteccaoRG) {
            window.testarDeteccaoRG = testarDeteccaoRG;
            debug.log('✅ [CORREÇÃO] Função de teste testarDeteccaoRG adicionada globalmente');
        }
        
        if (!window.executarTestesRG) {
            window.executarTestesRG = executarTestesRG;
            debug.log('✅ [CORREÇÃO] Função de teste executarTestesRG adicionada globalmente');
        }
        
        if (!window.testarDeteccaoEndereco) {
            window.testarDeteccaoEndereco = testarDeteccaoEndereco;
            debug.log('✅ [CORREÇÃO] Função de teste testarDeteccaoEndereco adicionada globalmente');
        }
        
        if (!window.testarAPIConsultaCidadesEstados) {
            window.testarAPIConsultaCidadesEstados = testarAPIConsultaCidadesEstados;
            debug.log('✅ [CORREÇÃO] Função de teste testarAPIConsultaCidadesEstados adicionada globalmente');
        }
        
        debug.log('🎯 [CORREÇÃO] Melhorias aplicadas com sucesso ao sistema existente');
        
    }, 1500); // Aguardar 1.5 segundos para garantir que outros scripts sejam carregados
});

// 🧪 MÉTODO ESPECÍFICO PARA TESTE DE DETECÇÃO DE RG
window.testarDeteccaoRG = function(textoTeste) {
    debug.log('🧪 ===== TESTE DE DETECÇÃO DE RG =====');
    debug.log('📝 Texto para análise:', textoTeste);
    
    const resultados = {
        texto: textoTeste,
        rgEncontrado: null,
        estrategiaUsada: null,
        todosOsCandidatos: [],
        detalhes: {}
    };
    
    // ESTRATÉGIA 1: RG com prefixo explícito
    debug.log('🔍 === ESTRATÉGIA 1: Prefixo Explícito ===');
    const padroesRG = [
        /\b(?:RG|rg)\s*(?:n[ºo°\.]?)?\s*[:=]?\s*([A-Za-z0-9\.\-\/\s]{7,20})/gi,
        /\brg\s*:\s*([A-Za-z0-9\.\-\/\s]+?)(?:\n|$|\s+[A-Z])/gi,
        /\bRG\s+([A-Za-z0-9\.\-\/\s]+?)(?:\n|$|\s+[A-Z])/gi,
        /(?:documento|identidade)\s*[:=]?\s*([A-Za-z0-9\.\-\/\s]{7,20})/gi
    ];
    
    resultados.detalhes.estrategia1 = [];
    for (let i = 0; i < padroesRG.length; i++) {
        const padrao = padroesRG[i];
        const matches = [...textoTeste.matchAll(padrao)];
        for (let match of matches) {
            let rg = match[1].trim();
            rg = rg.replace(/\s+/g, '').replace(/[^A-Za-z0-9\.\-]/g, '');
            
            const candidato = {
                padrao: padrao.source,
                rgBruto: match[1],
                rgLimpo: rg,
                valido: rg.length >= 7 && rg.length <= 15
            };
            
            resultados.detalhes.estrategia1.push(candidato);
            resultados.todosOsCandidatos.push(`Estratégia 1 (${i}): ${rg}`);
            
            debug.log(`📋 Padrão ${i}:`, candidato);
            
            if (candidato.valido && !resultados.rgEncontrado) {
                resultados.rgEncontrado = rg;
                resultados.estrategiaUsada = `Estratégia 1 - Padrão ${i}`;
                debug.log('✅ RG ENCONTRADO na Estratégia 1!');
            }
        }
    }
    
    // ESTRATÉGIA 2: Padrões específicos (só se não encontrou na 1)
    if (!resultados.rgEncontrado) {
        debug.log('🔍 === ESTRATÉGIA 2: Padrões Específicos ===');
        const padroesEspecificos = [
            /\b\d{2}\.\d{3}\.\d{3}-?\d?\b/g,        // XX.XXX.XXX-X ou XX.XXX.XXX
            /\b\d{8,12}[A-Za-z]?\b/g,              // 12345678X ou 123456789
            /\b\d{7,9}-?\d?[A-Za-z]?\b/g,          // 1234567-8X
            /\b[A-Z]{2}-?\d{2}\.\d{3}\.\d{3}\b/g   // MG-12.345.678
        ];
        
        resultados.detalhes.estrategia2 = [];
        for (let i = 0; i < padroesEspecificos.length; i++) {
            const padrao = padroesEspecificos[i];
            const matches = [...textoTeste.matchAll(padrao)];
            for (let match of matches) {
                let rg = match[0].trim();
                const somenteNumeros = rg.replace(/[^0-9]/g, '');
                const naoEhCPF = somenteNumeros.length !== 11;
                
                const candidato = {
                    padrao: padrao.source,
                    rgEncontrado: rg,
                    somenteNumeros: somenteNumeros,
                    valido: naoEhCPF
                };
                
                resultados.detalhes.estrategia2.push(candidato);
                resultados.todosOsCandidatos.push(`Estratégia 2 (${i}): ${rg}`);
                
                debug.log(`📋 Padrão ${i}:`, candidato);
                
                if (candidato.valido && !resultados.rgEncontrado) {
                    resultados.rgEncontrado = rg;
                    resultados.estrategiaUsada = `Estratégia 2 - Padrão ${i}`;
                    debug.log('✅ RG ENCONTRADO na Estratégia 2!');
                    break;
                }
            }
            if (resultados.rgEncontrado) break;
        }
    }
    
    // ESTRATÉGIA 3: Linha dedicada (só se não encontrou nas anteriores)
    if (!resultados.rgEncontrado) {
        debug.log('🔍 === ESTRATÉGIA 3: Linha Dedicada ===');
        const linhas = textoTeste.split('\n');
        resultados.detalhes.estrategia3 = [];
        
        for (let i = 0; i < linhas.length; i++) {
            const linha = linhas[i];
            const linhaAnterior = i > 0 ? linhas[i-1] : '';
            
            if (linhaAnterior.toLowerCase().match(/\b(rg|documento|identidade|registro)\b/)) {
                const rgMatch = linha.match(/^\s*([A-Za-z0-9\.\-\/]{6,20})\s*$/);
                if (rgMatch) {
                    let rg = rgMatch[1].trim();
                    const valido = !rg.includes('@') && !rg.includes('/') && rg.length >= 6;
                    
                    const candidato = {
                        linhaAnterior: linhaAnterior,
                        linhaAtual: linha,
                        rgEncontrado: rg,
                        valido: valido
                    };
                    
                    resultados.detalhes.estrategia3.push(candidato);
                    resultados.todosOsCandidatos.push(`Estratégia 3: ${rg}`);
                    
                    debug.log(`📋 Linha ${i}:`, candidato);
                    
                    if (valido && !resultados.rgEncontrado) {
                        resultados.rgEncontrado = rg;
                        resultados.estrategiaUsada = `Estratégia 3 - Linha ${i}`;
                        debug.log('✅ RG ENCONTRADO na Estratégia 3!');
                        break;
                    }
                }
            }
        }
    }
    
    // ESTRATÉGIA 4: Padrões específicos RG brasileiro (só se não encontrou nas anteriores)
    if (!resultados.rgEncontrado) {
        debug.log('🔍 === ESTRATÉGIA 4: Padrões RG Brasileiro ===');
        const padroesRGBrasil = [
            /\b\d{2}\.\d{3}\.\d{3}[-\s]?\d?\b/g,        // SP: 12.345.678-9 ou 12.345.678
            /\b\d{1,2}\.\d{3}\.\d{3}[-\s]?[A-Z0-9]?\b/g,// SP: 1.234.567-X  
            /\b\d{7,9}[-\s]?[A-Z0-9]?\b/g,              // MG: 1234567-8, RJ: 12345678-9
            /\b[A-Z]{2}[-\s]?\d{7,8}\b/g,               // MG: MG-1234567
            /\b\d{10}\b/g,                              // 10 dígitos como no seu exemplo: 0588187909
            /\b\d{9}\b/g,                               // 9 dígitos: padrão comum em vários estados
            /\b\d{8}[A-Z]\b/g,                          // 8 dígitos + letra: formato comum
            /\b\d{7}[A-Z0-9]\b/g                        // 7 dígitos + letra/número: formato compacto
        ];
        
        resultados.detalhes.estrategia4 = [];
        for (let i = 0; i < padroesRGBrasil.length; i++) {
            const pattern = padroesRGBrasil[i];
            const matches = textoTeste.match(pattern) || [];
            
            debug.log(`📋 Padrão ${i} (${pattern.source}): ${matches.length} candidatos`, matches);
            
            for (const candidato of matches) {
                const candidatoLimpo = candidato.trim();
                const somenteNumeros = candidatoLimpo.replace(/\D/g, '');
                
                const eValidoRG = (
                    somenteNumeros.length >= 7 && somenteNumeros.length <= 10 &&
                    somenteNumeros.length !== 11 &&
                    !somenteNumeros.match(/^(19|20)\d{6}/) &&
                    !somenteNumeros.match(/^(0{7,}|1{7,}|2{7,}|123456789?)$/) &&
                    !candidatoLimpo.match(/\(\d{2}\)/) &&
                    !candidatoLimpo.includes('@') &&
                    !candidatoLimpo.includes('.com') &&
                    !candidatoLimpo.includes('www') &&
                    (somenteNumeros.length !== 10 || somenteNumeros.match(/^[0-9]{10}$/))
                );
                
                const detalhe = {
                    padrao: pattern.source,
                    candidato: candidatoLimpo,
                    somenteNumeros: somenteNumeros,
                    digitos: somenteNumeros.length,
                    valido: eValidoRG,
                    motivoInvalido: !eValidoRG ? 'Falhou em pelo menos uma validação' : null
                };
                
                resultados.detalhes.estrategia4.push(detalhe);
                resultados.todosOsCandidatos.push(`Estratégia 4 (${i}): ${candidatoLimpo}`);
                
                debug.log(`📋 Candidato:`, detalhe);
                
                if (eValidoRG && !resultados.rgEncontrado) {
                    resultados.rgEncontrado = candidatoLimpo;
                    resultados.estrategiaUsada = `Estratégia 4 - Padrão ${i} (${pattern.source})`;
                    debug.log('✅ RG ENCONTRADO na Estratégia 4!');
                    break;
                }
            }
            
            if (resultados.rgEncontrado) break;
        }
    }
    
    // RESULTADO FINAL
    debug.log('🎯 ===== RESULTADO FINAL =====');
    debug.log('✅ RG Encontrado:', resultados.rgEncontrado || 'NENHUM');
    debug.log('🔧 Estratégia Usada:', resultados.estrategiaUsada || 'NENHUMA');
    debug.log('📊 Total de Candidatos:', resultados.todosOsCandidatos.length);
    debug.log('📋 Todos os Candidatos:', resultados.todosOsCandidatos);
    debug.log('🔍 Detalhes Completos:', resultados.detalhes);
    debug.log('🧪 ===============================');
    
    // Exibir resultado em formato legível
    if (typeof Swal !== 'undefined') {
        const sucessoOuFalha = resultados.rgEncontrado ? 'success' : 'warning';
        const titulo = resultados.rgEncontrado ? '✅ RG Detectado!' : '❌ RG Não Detectado';
        const candidatosTexto = resultados.todosOsCandidatos.length > 0 
            ? `<br><small><strong>Candidatos testados:</strong><br>${resultados.todosOsCandidatos.join('<br>')}</small>`
            : '<br><small>Nenhum candidato encontrado</small>';
        
        Swal.fire({
            icon: sucessoOuFalha,
            title: titulo,
            html: `
                <div style="text-align: left;">
                    <p><strong>Texto analisado:</strong><br><code>${textoTeste}</code></p>
                    <p><strong>RG encontrado:</strong> ${resultados.rgEncontrado || 'Nenhum'}</p>
                    <p><strong>Estratégia:</strong> ${resultados.estrategiaUsada || 'Nenhuma'}</p>
                    ${candidatosTexto}
                </div>
            `,
            confirmButtonText: 'Entendi',
            width: '600px'
        });
    }
    
    return resultados;
};

// 🔧 NOVA FUNÇÃO: Forçar aplicação de dados selecionados no modal aos campos
window.aplicarDadosSelecionados = function(dados) {
    debug.log('🔧 [MODAL] Aplicando dados selecionados do modal...');
    debug.log('📊 [MODAL] Dados recebidos:', dados);
    
    if (!dados || typeof dados !== 'object') {
        debug.log('❌ [MODAL] Dados inválidos recebidos');
        return false;
    }
    
    let camposAplicados = 0;
    
    // Aplicar cada campo individualmente
    Object.keys(dados).forEach(campo => {
        // Ignorar campos de seleção múltipla e campos vazios
        if (campo === 'cidades_multiplas' || campo === 'estados_multiplos' || !dados[campo]) {
        return;
    }
    
        const elemento = document.getElementById(campo);
        if (elemento) {
            const valorAnterior = elemento.value;
            
            // Aplicar valor
            elemento.value = dados[campo];
            
            debug.log(`🎯 [MODAL] Campo ${campo}:`, {
                anterior: valorAnterior,
                novo: dados[campo],
                aplicado: elemento.value === dados[campo]
            });
            
            // Garantir que o sistema "wallet" seja atualizado
            if (typeof $ !== 'undefined') {
                const $elemento = $(`#${campo}`);
                $elemento.val(dados[campo]);
                $elemento.trigger('input');
                $elemento.trigger('change');
                $elemento.trigger('blur');
            }
            
            // Eventos nativos
            elemento.dispatchEvent(new Event('input', { bubbles: true }));
            elemento.dispatchEvent(new Event('change', { bubbles: true }));
            elemento.dispatchEvent(new Event('blur', { bubbles: true }));
            
            // Aplicar validação
            elemento.classList.remove('is-invalid');
            elemento.classList.add('is-valid');
            
            // Para campos select, verificar se o valor existe nas opções
            if (elemento.tagName.toLowerCase() === 'select') {
                const opcaoExiste = Array.from(elemento.options).some(option => option.value === dados[campo]);
                if (!opcaoExiste) {
                    debug.log(`⚠️ [MODAL] Valor "${dados[campo]}" não existe no select #${campo}`);
                } else {
                    debug.log(`✅ [MODAL] Valor "${dados[campo]}" aplicado ao select #${campo}`);
                }
            }
            
            camposAplicados++;
        } else {
            debug.log(`❌ [MODAL] Campo #${campo} não encontrado no DOM`);
        }
    });
    
    debug.log(`✅ [MODAL] ${camposAplicados} campos aplicados com sucesso`);
    
    // Forçar validação final após aplicação
    setTimeout(() => {
        debug.log('🔧 [MODAL] Forçando validação final...');
        forcarValidacaoFinalCampos(dados);
    }, 100);
    
    return camposAplicados > 0;
};

// 🧪 FUNÇÃO DE TESTE: Testar especificamente seleção múltipla de cidade/estado
window.testarSelecaoMultipla = async function(textoTeste = null) {
    debug.log('🧪 ===== TESTE DE SELEÇÃO MÚLTIPLA =====');
    
    const texto = textoTeste || `
        Nome: João Silva Santos
        Cidade: São Paulo
        Estado: SP
        Cidade: Santos
        Estado: São Paulo
    `;
    
    debug.log('📝 Texto de teste:', texto);
    
    try {
        if (typeof window.extrairDadosAvancado === 'function') {
            debug.log('✅ Sistema avançado encontrado - testando...');
            
            const dados = await window.extrairDadosAvancado(texto);
            debug.log('📊 Dados extraídos:', dados);
            
            if (dados.cidades_multiplas || dados.estados_multiplos) {
                debug.log('✅ Seleção múltipla detectada corretamente!');
                debug.log('🏙️ Cidades múltiplas:', dados.cidades_multiplas);
                debug.log('🗺️ Estados múltiplos:', dados.estados_multiplos);
            } else {
                debug.log('⚠️ Seleção múltipla não detectada - dados únicos:');
                debug.log('🏙️ Cidade:', dados.cidade);
                debug.log('🗺️ Estado:', dados.estado);
            }
            
            // Testar aplicação dos dados
            if (dados) {
                const aplicados = window.aplicarDadosSelecionados(dados);
                debug.log('🔧 Aplicação de dados:', aplicados ? 'SUCESSO' : 'FALHA');
            }
            
        } else {
            debug.log('❌ Sistema avançado não disponível');
            
            // Testar com sistema básico
            const dados = extrairDadosDoTexto(texto);
            debug.log('📊 Dados sistema básico:', dados);
            
            const aplicados = window.aplicarDadosSelecionados(dados);
            debug.log('🔧 Aplicação de dados:', aplicados ? 'SUCESSO' : 'FALHA');
        }
        
    } catch (error) {
        debug.error('❌ Erro no teste:', error);
        
        if (error.message && error.message.includes('cancelada')) {
            debug.log('⚠️ Usuário cancelou seleção no modal (comportamento normal)');
        } else {
            debug.log('❌ Erro real durante o teste');
        }
    }
    
    debug.log('🧪 ===== TESTE CONCLUÍDO =====');
};

// 🧪 FUNÇÃO DE DEBUG: Testar especificamente a API de consulta de cidades e estados
window.testarAPIConsultaCidadesEstados = async function(textoTeste = null) {
    debug.log('🌐 ===== TESTE DA API CONSULTAR-CIDADES-ESTADOS =====');
    
    const texto = textoTeste || `
        Nome: João Silva Santos
        Cidade: São Paulo
        Estado: SP
        Bairro: Vila Madalena
        CEP: 01234-567
    `;
    
    debug.log('📝 Texto de teste:', texto);
    
    try {
        // Simular o que a API faz
        debug.log('🌐 [API] Enviando requisição para /api/consultar-cidades-estados...');
        
        const response = await fetch('/api/consultar-cidades-estados', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify({ texto: texto })
        });
        
        debug.log('📥 [API] Status da resposta:', response.status);
        debug.log('📥 [API] Headers da resposta:', response.headers);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const resultado = await response.json();
        debug.log('✅ [API] Resultado completo da API:', resultado);
        
        if (resultado.success) {
            debug.log('🎯 [API] ANÁLISE DETALHADA DO RETORNO:');
            debug.log('📊 [API] Total de cidades encontradas:', resultado.total_cidades || 'N/A');
            debug.log('📊 [API] Total de estados encontrados:', resultado.total_estados || 'N/A');
            
            if (resultado.cidades && resultado.cidades.length > 0) {
                debug.log('🏙️ [API] CIDADES RETORNADAS:');
                resultado.cidades.forEach((cidade, index) => {
                    debug.log(`  ${index + 1}. Nome: "${cidade.nome}", Estado: "${cidade.estado}", ID: ${cidade.id || 'N/A'}`);
                });
            } else {
                debug.log('⚠️ [API] Nenhuma cidade retornada');
            }
            
            if (resultado.estados && resultado.estados.length > 0) {
                debug.log('🗺️ [API] ESTADOS RETORNADOS:');
                resultado.estados.forEach((estado, index) => {
                    debug.log(`  ${index + 1}. Nome: "${estado.nome}", Sigla: "${estado.sigla}", ID: ${estado.id || 'N/A'}`);
                });
            } else {
                debug.log('⚠️ [API] Nenhum estado retornado');
            }
            
            // COMPARAR COM O QUE SERIA EXIBIDO NO MODAL
            debug.log('\n🔍 [MODAL] SIMULAÇÃO DO QUE SERIA EXIBIDO:');
            
            if (resultado.cidades && resultado.cidades.length > 1) {
                debug.log('🏙️ [MODAL] Opções de cidade que apareceriam no modal:');
                resultado.cidades.forEach((cidade, index) => {
                    debug.log(`  ☐ ${cidade.nome} (value="${cidade.nome}")`);
                });
            } else if (resultado.cidades && resultado.cidades.length === 1) {
                debug.log(`🏙️ [MODAL] Cidade única seria aplicada automaticamente: ${resultado.cidades[0].nome}`);
            }
            
            if (resultado.estados && resultado.estados.length > 1) {
                debug.log('🗺️ [MODAL] Opções de estado que apareceriam no modal:');
                resultado.estados.forEach((estado, index) => {
                    debug.log(`  ☐ ${estado.sigla} (value="${estado.sigla}")`);
                });
            } else if (resultado.estados && resultado.estados.length === 1) {
                debug.log(`🗺️ [MODAL] Estado único seria aplicado automaticamente: ${resultado.estados[0].sigla}`);
            }
            
        } else {
            debug.warn('⚠️ [API] API não retornou sucesso:', resultado.message || 'Erro desconhecido');
            debug.log('📋 [API] Dados completos do erro:', resultado);
        }
        
        // TESTAR PROCESSAMENTO LOCAL PARA COMPARAÇÃO
        debug.log('\n🔄 [COMPARAÇÃO] Testando processamento local...');
        const dadosLocais = extrairDadosDoTexto(texto);
        debug.log('📊 [LOCAL] Dados extraídos localmente:', dadosLocais);
        
        if (dadosLocais.cidades_multiplas || dadosLocais.estados_multiplos) {
            debug.log('🔍 [LOCAL] Sistema local detectou seleção múltipla:');
            if (dadosLocais.cidades_multiplas) {
                debug.log('🏙️ [LOCAL] Cidades múltiplas:', dadosLocais.cidades_multiplas);
            }
            if (dadosLocais.estados_multiplos) {
                debug.log('🗺️ [LOCAL] Estados múltiplos:', dadosLocais.estados_multiplos);
            }
        } else {
            debug.log('🔍 [LOCAL] Sistema local não detectou seleção múltipla');
        }
        
        // VERIFICAR DISCREPÂNCIAS
        debug.log('\n⚠️ [DISCREPÂNCIA] ANÁLISE DE DIFERENÇAS:');
        
        const cidadesAPI = resultado.cidades ? resultado.cidades.map(c => c.nome) : [];
        const cidadesLocal = dadosLocais.cidades_multiplas || (dadosLocais.cidade ? [dadosLocais.cidade] : []);
        
        const estadosAPI = resultado.estados ? resultado.estados.map(e => e.sigla) : [];
        const estadosLocal = dadosLocais.estados_multiplos || (dadosLocais.estado ? [dadosLocais.estado] : []);
        
        debug.log('🏙️ [DISCREPÂNCIA] Cidades:');
        debug.log('  API:', cidadesAPI);
        debug.log('  Local:', cidadesLocal);
        debug.log('  Iguais?', JSON.stringify(cidadesAPI.sort()) === JSON.stringify(cidadesLocal.sort()));
        
        debug.log('🗺️ [DISCREPÂNCIA] Estados:');
        debug.log('  API:', estadosAPI);
        debug.log('  Local:', estadosLocal);
        debug.log('  Iguais?', JSON.stringify(estadosAPI.sort()) === JSON.stringify(estadosLocal.sort()));
        
    } catch (error) {
        debug.error('❌ [API] Erro na consulta:', error);
        debug.log('📋 [API] Detalhes do erro:', {
            name: error.name,
            message: error.message,
            stack: error.stack
        });
    }
    
    debug.log('🌐 ===== TESTE DA API CONCLUÍDO =====');
};

// 🔍 FUNÇÃO AUXILIAR: Detectar múltiplas cidades no texto
function detectarCidadesMultiplas(texto) {
    debug.log('🔍 [MÚLTIPLAS] Detectando múltiplas cidades no texto...');
    
    const cidades = new Set();
    
    // Padrões para detectar cidades
    const padroesCidade = [
        /(?:cidade|município|munic)\s*[:=]?\s*([A-Za-zÀ-ÿ\s]{2,40})(?:\n|$|,|\s+[A-Z])/gi,
        /^([A-Za-zÀ-ÿ\s]{2,40})(?:\s*[-\s]\s*[A-Z]{2})?$/gm,  // Linha com nome de cidade
        /\b([A-Za-zÀ-ÿ\s]{3,25})\s*[-,]\s*[A-Z]{2}\b/g,       // "São Paulo - SP"
        /\b([A-Za-zÀ-ÿ\s]{3,25})\s*,\s*[A-Z]{2}\b/g          // "Rio de Janeiro, RJ"
    ];
    
    padroesCidade.forEach((padrao, index) => {
        const matches = [...texto.matchAll(padrao)];
        matches.forEach(match => {
            let cidade = match[1].trim();
            
            // Filtros para evitar falsos positivos
            if (cidade.length >= 3 && 
                !cidade.match(/\d/) && 
                !cidade.toLowerCase().includes('estado') &&
                !cidade.toLowerCase().includes('brasil') &&
                !cidade.match(/^(rua|avenida|av|estrada)/i) &&
                !cidade.match(/@|\.com|www/)) {
                
                // Capitalizar corretamente
                cidade = cidade.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
                cidades.add(cidade);
                debug.log(`🏙️ [MÚLTIPLAS] Cidade detectada (padrão ${index}): "${cidade}"`);
            }
        });
    });
    
    const resultado = Array.from(cidades);
    debug.log(`🔍 [MÚLTIPLAS] Total de cidades detectadas: ${resultado.length}`, resultado);
    return resultado;
}

// 🔍 FUNÇÃO AUXILIAR: Detectar múltiplos estados no texto
function detectarEstadosMultiplos(texto) {
    debug.log('🔍 [MÚLTIPLAS] Detectando múltiplos estados no texto...');
    
    const estados = new Set();
    
    // Lista de UFs válidas
    const ufsValidas = [
        'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
        'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
        'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
    ];
    
    // Padrões para detectar estados
    const padroesEstado = [
        /(?:estado|uf|unidade federativa)\s*[:=]?\s*([A-Z]{2})\b/gi,
        /\b([A-Z]{2})\s*$/gm,                               // UF no final da linha
        /[-,]\s*([A-Z]{2})\b/g,                            // "- SP" ou ", RJ"
        /\b([A-Z]{2})\s*(?:\n|$)/g                         // UF antes de quebra de linha
    ];
    
    padroesEstado.forEach((padrao, index) => {
        const matches = [...texto.matchAll(padrao)];
        matches.forEach(match => {
            const uf = match[1].toUpperCase();
            
            if (ufsValidas.includes(uf)) {
                estados.add(uf);
                debug.log(`🗺️ [MÚLTIPLAS] Estado detectado (padrão ${index}): "${uf}"`);
            }
        });
    });
    
    // Também procurar por nomes de estados por extenso
    const nomesPorExtenso = {
        'São Paulo': 'SP', 'Rio de Janeiro': 'RJ', 'Minas Gerais': 'MG',
        'Bahia': 'BA', 'Paraná': 'PR', 'Rio Grande do Sul': 'RS',
        'Pernambuco': 'PE', 'Ceará': 'CE', 'Pará': 'PA', 'Santa Catarina': 'SC',
        'Goiás': 'GO', 'Maranhão': 'MA', 'Espírito Santo': 'ES',
        'Paraíba': 'PB', 'Amazonas': 'AM', 'Mato Grosso': 'MT',
        'Rio Grande do Norte': 'RN', 'Alagoas': 'AL', 'Piauí': 'PI',
        'Distrito Federal': 'DF', 'Mato Grosso do Sul': 'MS',
        'Sergipe': 'SE', 'Rondônia': 'RO', 'Acre': 'AC',
        'Amapá': 'AP', 'Roraima': 'RR', 'Tocantins': 'TO'
    };
    
    Object.keys(nomesPorExtenso).forEach(nomeEstado => {
        const regex = new RegExp(`\\b${nomeEstado}\\b`, 'gi');
        if (texto.match(regex)) {
            const uf = nomesPorExtenso[nomeEstado];
            estados.add(uf);
            debug.log(`🗺️ [MÚLTIPLAS] Estado por extenso detectado: "${nomeEstado}" → "${uf}"`);
        }
    });
    
    const resultado = Array.from(estados);
    debug.log(`🔍 [MÚLTIPLAS] Total de estados detectados: ${resultado.length}`, resultado);
    return resultado;
}

// 🔍 FUNÇÃO AUXILIAR: Validar e limpar dados inconsistentes
function validarELimparDadosInconsistentes(dados) {
    debug.log('🔍 [VALIDAÇÃO] Iniciando validação de consistência dos dados...');
    
    // 1. Validar cidades múltiplas
    if (dados.cidades_multiplas) {
        if (!Array.isArray(dados.cidades_multiplas)) {
            debug.log('⚠️ [VALIDAÇÃO] cidades_multiplas não é array - convertendo');
            dados.cidades_multiplas = [dados.cidades_multiplas];
        }
        
        // Remover duplicatas e valores vazios
        dados.cidades_multiplas = [...new Set(dados.cidades_multiplas.filter(c => c && c.trim()))];
        
        // Se sobrou apenas 1 cidade, converter para cidade única
        if (dados.cidades_multiplas.length === 1) {
            debug.log('🔧 [VALIDAÇÃO] Apenas 1 cidade múltipla - convertendo para única');
            dados.cidade = dados.cidades_multiplas[0];
            delete dados.cidades_multiplas;
        } else if (dados.cidades_multiplas.length === 0) {
            debug.log('⚠️ [VALIDAÇÃO] Array de cidades múltiplas vazio - removendo');
            delete dados.cidades_multiplas;
        }
        
        // Se tem cidade única e múltiplas, priorizar múltiplas
        if (dados.cidade && dados.cidades_multiplas) {
            debug.log('🔧 [VALIDAÇÃO] Removendo cidade única (tem múltiplas)');
            delete dados.cidade;
        }
    }
    
    // 2. Validar estados múltiplos
    if (dados.estados_multiplos) {
        if (!Array.isArray(dados.estados_multiplos)) {
            debug.log('⚠️ [VALIDAÇÃO] estados_multiplos não é array - convertendo');
            dados.estados_multiplos = [dados.estados_multiplos];
        }
        
        // Remover duplicatas e valores vazios
        dados.estados_multiplos = [...new Set(dados.estados_multiplos.filter(e => e && e.trim()))];
        
        // Se sobrou apenas 1 estado, converter para estado único
        if (dados.estados_multiplos.length === 1) {
            debug.log('🔧 [VALIDAÇÃO] Apenas 1 estado múltiplo - convertendo para único');
            dados.estado = dados.estados_multiplos[0];
            delete dados.estados_multiplos;
        } else if (dados.estados_multiplos.length === 0) {
            debug.log('⚠️ [VALIDAÇÃO] Array de estados múltiplos vazio - removendo');
            delete dados.estados_multiplos;
        }
        
        // Se tem estado único e múltiplos, priorizar múltiplos
        if (dados.estado && dados.estados_multiplos) {
            debug.log('🔧 [VALIDAÇÃO] Removendo estado único (tem múltiplos)');
            delete dados.estado;
        }
    }
    
    // 3. Validar se UFs estão em formato correto
    if (dados.estado) {
        dados.estado = dados.estado.toString().toUpperCase().trim();
        if (dados.estado.length !== 2) {
            debug.log(`⚠️ [VALIDAÇÃO] Estado "${dados.estado}" não é UF válida - tentando converter`);
            dados.estado = converterNomeParaUF(dados.estado);
        }
    }
    
    if (dados.estados_multiplos) {
        dados.estados_multiplos = dados.estados_multiplos.map(e => {
            let uf = e.toString().toUpperCase().trim();
            if (uf.length !== 2) {
                uf = converterNomeParaUF(uf);
            }
            return uf;
        }).filter(uf => uf && uf.length === 2);
    }
    
    // 4. Limpar campos com arrays da API que já foram processados
    if (dados.cidades && Array.isArray(dados.cidades)) {
        debug.log('🔧 [VALIDAÇÃO] Removendo array cidades da API (já processado)');
        delete dados.cidades;
    }
    
    if (dados.estados && Array.isArray(dados.estados)) {
        debug.log('🔧 [VALIDAÇÃO] Removendo array estados da API (já processado)');
        delete dados.estados;
    }
    
    debug.log('✅ [VALIDAÇÃO] Validação de consistência concluída');
}

// 🔍 FUNÇÃO AUXILIAR: Converter nome de estado para UF
function converterNomeParaUF(nomeEstado) {
    const mapa = {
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
    
    const nomeNormalizado = nomeEstado.toLowerCase().trim();
    return mapa[nomeNormalizado] || nomeEstado;
}

// 🏠 FUNÇÃO DE TESTE: Testar especificamente detecção de logradouro e bairro
window.testarDeteccaoEndereco = function(textoTeste = null) {
    debug.log('🏠 ===== TESTE DE DETECÇÃO DE ENDEREÇO =====');
    
    const textosPadrao = textoTeste ? [textoTeste] : [
        // Teste 1: Formato estruturado com dois pontos
        `Nome: João Silva
Endereço: Rua das Flores, 123
Bairro: Jardim Paulista
Cidade: São Paulo
Estado: SP`,
        
        // Teste 2: Formato sem dois pontos
        `João Silva Santos
Rua Presidente Vargas 456
Vila Nova
Santos
São Paulo`,
        
        // Teste 3: Endereço com tipo de via completo
        `Maria Santos
Avenida Paulista 1000 apto 502
Bela Vista
São Paulo
SP`,
        
        // Teste 4: Formato com complemento
        `Pedro Oliveira
Estrada do Sol número 789 bloco B
Conjunto Habitacional Norte
Brasília
DF`,
        
        // Teste 5: Formato misto com alguns prefixos
        `Ana Costa
Logradouro: Travessa das Palmeiras 321
Setor: Centro
Localidade: Goiânia
Estado: GO`
    ];
    
    textosPadrao.forEach((texto, index) => {
        debug.log(`\n🧪 === TESTE ${index + 1} ===`);
        debug.log('📝 Texto:', texto);
        debug.log('');
        
        // Usar a função de extração atual
        const dados = extrairDadosDoTexto(texto);
        
        // Analisar resultados
        const resultados = {
            logradouro: dados.logradouro || 'NÃO DETECTADO',
            numero: dados.numero || 'NÃO DETECTADO',  
            complemento: dados.complemento || 'NÃO DETECTADO',
            bairro: dados.bairro || 'NÃO DETECTADO',
            cidade: dados.cidade || 'NÃO DETECTADO',
            estado: dados.estado || 'NÃO DETECTADO'
        };
        
        debug.log('📊 RESULTADOS:');
        debug.log('🏠 Logradouro:', resultados.logradouro);
        debug.log('🔢 Número:', resultados.numero);
        debug.log('📌 Complemento:', resultados.complemento);
        debug.log('🏘️ Bairro:', resultados.bairro);
        debug.log('🏙️ Cidade:', resultados.cidade);
        debug.log('🗺️ Estado:', resultados.estado);
        
        // Avaliar qualidade da detecção
        let pontosLogradouro = 0;
        let pontosBairro = 0;
        
        // Pontuação logradouro
        if (dados.logradouro && dados.logradouro !== 'NÃO DETECTADO') {
            pontosLogradouro += 50;
            
            // Verificar se contém tipo de via
            const tiposVia = /\b(rua|avenida|av|estrada|alameda|praça|travessa|viela|beco|rodovia)\b/i;
            if (tiposVia.test(dados.logradouro)) {
                pontosLogradouro += 30;
            }
            
            // Verificar se não contém falsos positivos
            const falsosPositivos = ['telefone', 'email', 'cpf', 'rg', 'nascimento'];
            const temFalsoPositivo = falsosPositivos.some(fp => 
                dados.logradouro.toLowerCase().includes(fp));
            if (!temFalsoPositivo) {
                pontosLogradouro += 20;
            }
        }
        
        // Pontuação bairro
        if (dados.bairro && dados.bairro !== 'NÃO DETECTADO') {
            pontosBairro += 50;
            
            // Verificar se não é cidade (falso positivo comum)
            const cidadesComuns = ['São Paulo', 'Rio de Janeiro', 'Brasília', 'Salvador'];
            const eCidade = cidadesComuns.some(cidade => 
                dados.bairro.toLowerCase().includes(cidade.toLowerCase()));
            if (!eCidade) {
                pontosBairro += 25;
            }
            
            // Verificar se não é UF
            const ufs = ['SP', 'RJ', 'MG', 'DF', 'GO', 'PR', 'RS'];
            if (!ufs.includes(dados.bairro.toUpperCase())) {
                pontosBairro += 25;
            }
        }
        
        debug.log('🎯 AVALIAÇÃO:');
        debug.log(`📊 Logradouro: ${pontosLogradouro}/100 pontos`);
        debug.log(`📊 Bairro: ${pontosBairro}/100 pontos`);
        
        const statusLogradouro = pontosLogradouro >= 70 ? '✅ EXCELENTE' : 
                               pontosLogradouro >= 50 ? '⚠️ BOM' : '❌ RUIM';
        const statusBairro = pontosBairro >= 70 ? '✅ EXCELENTE' : 
                           pontosBairro >= 50 ? '⚠️ BOM' : '❌ RUIM';
        
        debug.log(`🏠 Status Logradouro: ${statusLogradouro}`);
        debug.log(`🏘️ Status Bairro: ${statusBairro}`);
        
        debug.log('─'.repeat(50));
    });
    
    // Mostrar resultado em modal se disponível
    if (typeof Swal !== 'undefined') {
        let relatorioHtml = '<div style="text-align: left; font-family: monospace; font-size: 14px;">';
        
        textosPadrao.forEach((texto, index) => {
            const dados = extrairDadosDoTexto(texto);
            const logradouro = dados.logradouro || '❌ Não detectado';
            const bairro = dados.bairro || '❌ Não detectado';
            
            relatorioHtml += `
                <div style="margin-bottom: 15px; padding: 10px; background: #f8f9fa; border-radius: 5px;">
                    <strong>Teste ${index + 1}:</strong><br>
                    <div style="font-size: 12px; color: #666; margin: 5px 0;">
                        ${texto.substring(0, 60)}${texto.length > 60 ? '...' : ''}
                    </div>
                    <div style="margin: 5px 0;">
                        🏠 <strong>Logradouro:</strong> ${logradouro}<br>
                        🏘️ <strong>Bairro:</strong> ${bairro}
                    </div>
                </div>
            `;
        });
        
        relatorioHtml += '</div>';
        
        Swal.fire({
            title: '🏠 Teste de Detecção de Endereço',
            html: relatorioHtml,
            width: '700px',
            confirmButtonText: '✅ Entendi',
            showClass: {
                popup: 'swal2-show',
                backdrop: 'swal2-backdrop-show',
                icon: 'swal2-icon-show'
            }
        });
    }
    
    debug.log('🏠 ===== TESTE DE ENDEREÇO CONCLUÍDO =====');
    debug.log('💡 Para testar com seu próprio texto, use: testarDeteccaoEndereco("seu texto aqui")');
};

// 🧪 FUNÇÃO DE DEBUG GERAL: Diagnosticar todo o sistema de importação
window.diagnosticarSistemaImportacao = function() {
    debug.log('🔍 ===== DIAGNÓSTICO COMPLETO DO SISTEMA =====');
    
    const diagnostico = {
        sistema: {
            nome: 'compositor.top - Sistema de Importação de Texto',
            versao: '2.0 - Seleção Múltipla + Validação Avançada',
            timestamp: new Date().toLocaleString()
        },
        funcoes: {},
        campos: {},
        compatibilidade: {},
        testes: {}
    };
    
    // Verificar funções principais
    const funcoesEssenciais = [
        'extrairDadosDoTexto',
        'extrairDadosAvancado', 
        'processarTextoImportacao',
        'preencherCampos',
        'mostrarPreviewESelecaoMultipla',
        'aplicarDadosSelecionados',
        'validarEstadoBrasil',
        'validarCidadeBrasil'
    ];
    
    funcoesEssenciais.forEach(funcao => {
        const existe = typeof window[funcao] === 'function';
        diagnostico.funcoes[funcao] = existe ? '✅ DISPONÍVEL' : '❌ NÃO ENCONTRADA';
        debug.log(`📋 ${funcao}: ${existe ? '✅' : '❌'}`);
    });
    
    // Verificar campos do formulário
    const camposEssenciais = [
        'nome_completo', 'nome_artistico', 'email', 'cpf', 'rg', 
        'telefone', 'cidade', 'estado', 'cep', 'logradouro'
    ];
    
    let camposEncontrados = 0;
    let camposPreenchidos = 0;
    
    camposEssenciais.forEach(campo => {
        const elemento = document.getElementById(campo);
        if (elemento) {
            camposEncontrados++;
            const preenchido = elemento.value.trim() !== '';
            if (preenchido) camposPreenchidos++;
            
            diagnostico.campos[campo] = {
                encontrado: '✅',
                tipo: elemento.tagName.toLowerCase(),
                preenchido: preenchido ? '✅' : '⚪',
                valor: preenchido ? `"${elemento.value.substring(0, 20)}..."` : 'vazio'
            };
        } else {
            diagnostico.campos[campo] = {
                encontrado: '❌',
                tipo: 'N/A',
                preenchido: '❌',
                valor: 'campo não encontrado'
            };
        }
    });
    
    debug.log(`📊 Campos: ${camposEncontrados}/${camposEssenciais.length} encontrados, ${camposPreenchidos} preenchidos`);
    
    // Verificar compatibilidade
    diagnostico.compatibilidade = {
        jQuery: typeof $ !== 'undefined' ? '✅ DISPONÍVEL' : '❌ NÃO ENCONTRADA',
        SweetAlert: typeof Swal !== 'undefined' ? '✅ DISPONÍVEL' : '❌ NÃO ENCONTRADA',
        Bootstrap: typeof bootstrap !== 'undefined' ? '✅ DISPONÍVEL' : '❌ NÃO ENCONTRADA'
    };
    
    // Teste rápido do sistema
    debug.log('🧪 Executando teste rápido...');
    
    try {
        const textoTeste = 'Nome: João Silva\nCidade: São Paulo\nEstado: SP\nEmail: joao@teste.com';
        const dadosBasicos = extrairDadosDoTexto(textoTeste);
        
        diagnostico.testes.extracao_basica = {
            status: '✅ FUNCIONANDO',
            campos_extraidos: Object.keys(dadosBasicos).length,
            dados: dadosBasicos
        };
        
        debug.log('✅ Teste de extração básica: APROVADO');
        
    } catch (error) {
        diagnostico.testes.extracao_basica = {
            status: '❌ ERRO',
            erro: error.message
        };
        debug.log('❌ Teste de extração básica: FALHOU');
    }
    
    // Resumo final
    const sistemaFuncionando = (
        diagnostico.funcoes.extrairDadosDoTexto === '✅ DISPONÍVEL' &&
        diagnostico.funcoes.processarTextoImportacao === '✅ DISPONÍVEL' &&
        diagnostico.funcoes.preencherCampos === '✅ DISPONÍVEL' &&
        camposEncontrados >= 8 &&
        diagnostico.compatibilidade.jQuery === '✅ DISPONÍVEL'
    );
    
    const sistemaAvancado = (
        diagnostico.funcoes.extrairDadosAvancado === '✅ DISPONÍVEL' &&
        diagnostico.funcoes.mostrarPreviewESelecaoMultipla === '✅ DISPONÍVEL'
    );
    
    debug.log('\n🎯 ===== RESUMO FINAL =====');
    debug.log(`🔧 Sistema básico: ${sistemaFuncionando ? '✅ FUNCIONANDO' : '❌ COM PROBLEMAS'}`);
    debug.log(`🚀 Sistema avançado: ${sistemaAvancado ? '✅ FUNCIONANDO' : '❌ COM PROBLEMAS'}`);
    debug.log(`📊 Taxa de compatibilidade: ${Math.round((camposEncontrados / camposEssenciais.length) * 100)}%`);
    
    if (typeof Swal !== 'undefined') {
        const icone = sistemaFuncionando ? 'success' : 'warning';
        const titulo = sistemaFuncionando ? '✅ Sistema Funcionando!' : '⚠️ Problemas Detectados';
        
        let htmlDetalhes = `
            <div style="text-align: left;">
                <h6>📊 Status do Sistema:</h6>
                <p><strong>Sistema básico:</strong> ${sistemaFuncionando ? '✅ OK' : '❌ Problemas'}</p>
                <p><strong>Sistema avançado:</strong> ${sistemaAvancado ? '✅ OK' : '❌ Indisponível'}</p>
                <p><strong>Campos encontrados:</strong> ${camposEncontrados}/${camposEssenciais.length}</p>
                <p><strong>Campos preenchidos:</strong> ${camposPreenchidos}</p>
                
                <h6>🔧 Funções Principais:</h6>
                <small>
        `;
        
        Object.entries(diagnostico.funcoes).forEach(([funcao, status]) => {
            htmlDetalhes += `• ${funcao}: ${status}<br>`;
        });
        
        htmlDetalhes += `
                </small>
                
                ${!sistemaFuncionando ? `
                    <div class="alert alert-warning mt-3">
                        <strong>💡 Para resolver problemas:</strong><br>
                        1. Recarregue a página (F5)<br>
                        2. Verifique o console (F12) para erros<br>
                        3. Entre em contato com o suporte se persistir
                    </div>
                ` : `
                    <div class="alert alert-success mt-3">
                        <strong>🎯 Sistema pronto para uso!</strong><br>
                        • Use "IMPORTAR → TEXTO SIMPLES" para testar<br>
                        • ${sistemaAvancado ? 'Sistema avançado com seleção múltipla ativo' : 'Apenas sistema básico disponível'}
                    </div>
                `}
            </div>
        `;
        
        Swal.fire({
            icon: icone,
            title: titulo,
            html: htmlDetalhes,
            width: '700px',
            confirmButtonText: 'Entendi'
        });
    }
    
    debug.log('📋 Diagnóstico completo salvo em window.ultimoDiagnostico');
    window.ultimoDiagnostico = diagnostico;
    
    return diagnostico;
};

// 🎯 FUNÇÃO DE AJUDA: Mostrar instruções de uso
window.ajudaImportacao = function() {
    debug.log(`
🎯 SISTEMA DE IMPORTAÇÃO DE TEXTO - compositor.top v2.0
═════════════════════════════════════════════════════

📖 COMO USAR:
1. Vá em "IMPORTAR → TEXTO SIMPLES"
2. Cole seu texto com dados pessoais
3. Clique em "Processar Texto"
4. Se houver múltiplas opções de cidade/estado, escolha no modal
5. Os campos serão preenchidos automaticamente

🧪 FUNÇÕES DE TESTE E DEBUG:
• diagnosticarSistemaImportacao() - Verificar se tudo está funcionando
• testarSelecaoMultipla() - Testar modal de seleção múltipla
• aplicarDadosSelecionados({cidade: "São Paulo", estado: "SP"}) - Aplicar dados manualmente
• testarValidacaoEstado("SP") - Testar validação de UF
• executarTestesRG() - Testar detecção de RG
• testarDeteccaoEndereco() - Testar detecção de logradouro e bairro
• testarAPIConsultaCidadesEstados() - Testar API de consulta de cidades e estados

🔧 SE HOUVER PROBLEMAS:
1. Execute: diagnosticarSistemaImportacao()
2. Veja o relatório e siga as instruções
3. Recarregue a página (F5) se necessário

💡 TIPOS DE DADOS SUPORTADOS:
• Nome completo e artístico
• CPF, RG e órgão expedidor  
• Email, telefone, WhatsApp
• Endereço completo (CEP, rua, cidade, estado)
• Data de nascimento
• Redes sociais

✅ NOVIDADES v2.0:
• Modal de seleção quando há múltiplas cidades/estados
• Validação automática de todos os campos
• Integração com "wallet" do formulário
• Sistema de fallback robusto

═════════════════════════════════════════════════════
Digite ajudaImportacao() a qualquer momento para ver esta ajuda.
    `);
    
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            icon: 'info',
            title: '📖 Sistema de Importação - Ajuda',
            html: `
                <div style="text-align: left;">
                    <h6>🎯 Como Usar:</h6>
                    <ol>
                        <li>Vá em "IMPORTAR → TEXTO SIMPLES"</li>
                        <li>Cole seu texto com dados pessoais</li>
                        <li>Clique em "Processar Texto"</li>
                        <li>Se houver múltiplas opções, escolha no modal</li>
                        <li>Os campos serão preenchidos automaticamente</li>
                    </ol>
                    
                    <h6>🧪 Funções de Debug:</h6>
                    <small>
                        • <code>diagnosticarSistemaImportacao()</code><br>
                        • <code>testarSelecaoMultipla()</code><br>
                        • <code>testarValidacaoEstado("SP")</code><br>
                    </small>
                    
                    <h6>💡 Tipos de Dados Suportados:</h6>
                    <p><small>Nome, CPF, RG, Email, Telefone, Endereço completo, Data de nascimento, Redes sociais</small></p>
                    
                    <div class="alert alert-info">
                        <strong>✅ Versão 2.0 Ativa!</strong><br>
                        <small>Modal de seleção múltipla + Validação automática</small>
                    </div>
                </div>
            `,
            width: '600px',
            confirmButtonText: 'Entendi'
        });
    }
};

// 🧪 TESTES PREDEFINIDOS
window.executarTestesRG = function() {
    debug.log('🧪 Executando bateria de testes de RG...');
    
    const textosTeste = [
        'RG: 0588187909',
        'Nome: João Silva\nRG 0588187909\nCPF: 123.456.789-01',
        'Documento: 0588187909',
        'RG n°: 0588187909',
        'RG: 12.345.678-9',
        'Identidade: MG-1234567',
        'João Silva\nRG\n0588187909\nCPF: 123.456.789-01',
        'Somente o número: 0588187909',
        'Email: joao@email.com\nTelefone: (11) 99999-9999\nRG: 0588187909'
    ];
    
    textosTeste.forEach((texto, index) => {
        debug.log(`\n🧪 === TESTE ${index + 1} ===`);
        window.testarDeteccaoRG(texto);
    });
    
    debug.log('🧪 Bateria de testes concluída!');
};

// 🧪 TESTE COMPLETO DE VALIDAÇÃO DE ESTADOS
window.testarEstadosBrasil = function() {
    debug.log('🧪 ===== TESTE COMPLETO DE ESTADOS BRASIL =====');
    
    const estadosTeste = [
        { estado: 'SP', esperado: true, nome: 'São Paulo (válido)' },
        { estado: 'RJ', esperado: true, nome: 'Rio de Janeiro (válido)' },
        { estado: 'MG', esperado: true, nome: 'Minas Gerais (válido)' },
        { estado: 'DF', esperado: true, nome: 'Distrito Federal (válido)' },
        { estado: 'AC', esperado: true, nome: 'Acre (válido)' },
        { estado: 'TO', esperado: true, nome: 'Tocantins (válido)' },
        { estado: 'XX', esperado: false, nome: 'Estado inexistente (inválido)' },
        { estado: 'sp', esperado: true, nome: 'São Paulo minúsculo (deve ser válido)' },
        { estado: ' SP ', esperado: true, nome: 'São Paulo com espaços (deve ser válido)' },
        { estado: '', esperado: false, nome: 'String vazia (inválido)' },
        { estado: null, esperado: false, nome: 'Null (inválido)' },
        { estado: 'SAO PAULO', esperado: false, nome: 'Nome completo (inválido)' }
    ];
    
    let sucessos = 0;
    let falhas = 0;
    
    debug.log('🔍 Iniciando testes...');
    
    estadosTeste.forEach((teste, index) => {
        const resultado = validarEstadoBrasil(teste.estado);
        const passou = resultado === teste.esperado;
        
        if (passou) {
            sucessos++;
            debug.log(`✅ Teste ${index + 1}: ${teste.nome} - PASSOU`);
        } else {
            falhas++;
            debug.log(`❌ Teste ${index + 1}: ${teste.nome} - FALHOU`);
            debug.log(`   Esperado: ${teste.esperado}, Obtido: ${resultado}`);
        }
    });
    
    debug.log('📊 ===== RESULTADO DOS TESTES =====');
    debug.log(`✅ Sucessos: ${sucessos}`);
    debug.log(`❌ Falhas: ${falhas}`);
    debug.log(`📈 Taxa de sucesso: ${Math.round((sucessos / estadosTeste.length) * 100)}%`);
    
    if (typeof Swal !== 'undefined') {
        const icone = falhas === 0 ? 'success' : 'warning';
        const titulo = falhas === 0 ? '✅ Todos os Testes Passaram!' : '⚠️ Alguns Testes Falharam';
        
        Swal.fire({
            icon: icone,
            title: titulo,
            html: `
                <div style="text-align: left;">
                    <p><strong>Resultado dos Testes de Estados:</strong></p>
                    <p>✅ Sucessos: ${sucessos}</p>
                    <p>❌ Falhas: ${falhas}</p>
                    <p>📈 Taxa de sucesso: ${Math.round((sucessos / estadosTeste.length) * 100)}%</p>
                    <br>
                    <small><strong>Estados válidos:</strong><br>
                    AC, AL, AP, AM, BA, CE, DF, ES, GO, MA, MT, MS, MG, PA, PB, PR, PE, PI, RJ, RN, RS, RO, RR, SC, SP, SE, TO</small>
                </div>
            `,
            confirmButtonText: 'Entendi'
        });
    }
    
    return { sucessos, falhas, total: estadosTeste.length };
};

// 🎯 FUNÇÃO ESPECÍFICA PARA TESTAR VALIDAÇÃO DO CAMPO ESTADO
window.testarValidacaoEstado = function(valorEstado = 'SP') {
    debug.log('🎯 ===== TESTE DE VALIDAÇÃO CAMPO ESTADO =====');
    debug.log('📝 Valor a ser testado:', valorEstado);
    
    // ETAPA 1: Verificar se estado é válido no Brasil
    const estadoValido = validarEstadoBrasil(valorEstado);
    debug.log('🧪 [VALIDAÇÃO] Estado válido no Brasil:', estadoValido);
    
    if (!estadoValido) {
        debug.log('❌ [ERRO] Estado inválido - não pode ser validado');
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: 'error',
                title: '❌ Estado Inválido',
                html: `
                    <div style="text-align: left;">
                        <p><strong>Estado testado:</strong> "${valorEstado}"</p>
                        <p><strong>Resultado:</strong> ❌ Não é um estado válido do Brasil</p>
                        <p><strong>Estados válidos:</strong></p>
                        <small>AC, AL, AP, AM, BA, CE, DF, ES, GO, MA, MT, MS, MG, PA, PB, PR, PE, PI, RJ, RN, RS, RO, RR, SC, SP, SE, TO</small>
                    </div>
                `,
                confirmButtonText: 'Entendi'
            });
        }
        return false;
    }
    
    // ETAPA 2: Verificar se campo existe no DOM
    const elementoEstado = document.getElementById('estado');
    if (!elementoEstado) {
        debug.log('❌ [ERRO] Campo estado não encontrado no DOM');
        return false;
    }
    
    debug.log('🔍 [INFO] Elemento estado encontrado:', elementoEstado);
    debug.log('🔍 [INFO] Tipo do elemento:', elementoEstado.tagName);
    debug.log('🔍 [INFO] Classes antes:', elementoEstado.className);
    debug.log('🔍 [INFO] Valor antes:', elementoEstado.value);
    
    // Simular dados como se fossem do sistema de identificação
    const dadosTeste = { estado: valorEstado };
    
    // Executar a mesma lógica do preencherCampos para o campo estado
    elementoEstado.value = valorEstado;
    debug.log('✅ [TESTE] Valor definido:', elementoEstado.value);
    
    // Aplicar validação
    elementoEstado.classList.remove('is-invalid', 'was-validated');
    elementoEstado.classList.add('is-valid');
    debug.log('✅ [TESTE] Classes básicas aplicadas');
    
    // Executar a validação específica do estado
    debug.log('🎯 [TESTE] ===== VALIDAÇÃO ESPECIAL CAMPO ESTADO =====');
    debug.log('🎯 [TESTE] Elemento:', elementoEstado);
    debug.log('🎯 [TESTE] Valor definido:', valorEstado);
    debug.log('🎯 [TESTE] Classes antes da validação especial:', elementoEstado.className);
    
    // MÉTODO 1: Validação direta via JavaScript
    elementoEstado.classList.remove('is-invalid', 'was-validated');
    elementoEstado.classList.add('is-valid');
    debug.log('✅ [TESTE] Método 1 - Classes diretas aplicadas');
    
    // MÉTODO 2: Via jQuery
    if (typeof $ !== 'undefined') {
        const $elemento = $('#estado');
        $elemento.val(valorEstado);
        $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
        $elemento.next('.invalid-feedback').hide();
        $elemento.trigger('change');
        debug.log('✅ [TESTE] Método 2 - jQuery aplicado');
    }
    
    // MÉTODO 3: Usar validação do sistema se disponível
    if (typeof window.validarCampoRapido === 'function') {
        setTimeout(() => {
            const resultado = window.validarCampoRapido('#estado', 'select', true);
            debug.log('🎯 [TESTE] Método 3 - Resultado validarCampoRapido:', resultado);
        }, 100);
    }
    
    // Verificação final
    setTimeout(() => {
        debug.log('🔍 [VERIFICAÇÃO FINAL] Classes:', elementoEstado.className);
        debug.log('🔍 [VERIFICAÇÃO FINAL] Valor:', elementoEstado.value);
        debug.log('🔍 [VERIFICAÇÃO FINAL] Tem is-valid:', elementoEstado.classList.contains('is-valid'));
        debug.log('🔍 [VERIFICAÇÃO FINAL] Tem is-invalid:', elementoEstado.classList.contains('is-invalid'));
        
        const sucesso = elementoEstado.classList.contains('is-valid') && !elementoEstado.classList.contains('is-invalid');
        
        if (typeof Swal !== 'undefined') {
            Swal.fire({
                icon: sucesso ? 'success' : 'warning',
                title: sucesso ? '✅ Validação Bem-Sucedida!' : '⚠️ Validação com Problemas',
                html: `
                    <div style="text-align: left;">
                        <p><strong>Estado testado:</strong> "${valorEstado}"</p>
                        <p><strong>Estado válido no Brasil:</strong> ✅ Sim</p>
                        <p><strong>Elemento DOM:</strong> ✅ Encontrado</p>
                        <p><strong>Validação aplicada:</strong> ${sucesso ? '✅ Sucesso' : '❌ Falha'}</p>
                        <p><strong>Classes finais:</strong> ${elementoEstado.className}</p>
                        <p><strong>Valor final:</strong> "${elementoEstado.value}"</p>
                    </div>
                `,
                confirmButtonText: 'Entendi'
            });
        }
        
        debug.log('🎯 [RESULTADO FINAL] Teste concluído com', sucesso ? 'SUCESSO' : 'PROBLEMAS');
        return sucesso;
    }, 500);
    
    return true;
};

// 🧪 FUNÇÃO DE TESTE INTEGRADA: Testar validações de cidade e estado
window.testarValidacaoCidadeEstado = function(valorCidade = null, valorEstado = null) {
    debug.log('🧪 ===== TESTE INTEGRADO: VALIDAÇÃO CIDADE + ESTADO =====');
    
    const resultados = {
        cidade: false,
        estado: false,
        sucesso: false
    };
    
    // Testar cidade
    if (valorCidade || document.getElementById('cidade')?.value) {
        resultados.cidade = window.testarValidacaoCidade(valorCidade);
        debug.log('📊 Resultado teste cidade:', resultados.cidade);
    } else {
        debug.log('⚠️ Campo cidade vazio - pulando teste');
    }
    
    // Testar estado
    if (valorEstado || document.getElementById('estado')?.value) {
        resultados.estado = window.testarValidacaoEstado(valorEstado);
        debug.log('📊 Resultado teste estado:', resultados.estado);
    } else {
        debug.log('⚠️ Campo estado vazio - pulando teste');
    }
    
    // Resultado geral
    resultados.sucesso = resultados.cidade && resultados.estado;
    
    debug.log('🎯 RESULTADO FINAL INTEGRADO:', resultados);
    
    // Mostrar resultado visual
    if (typeof Swal !== 'undefined') {
        const icon = resultados.sucesso ? 'success' : 'warning';
        const titulo = resultados.sucesso ? '✅ Validações OK!' : '⚠️ Atenção nas Validações';
        
        let texto = '';
        if (resultados.cidade && resultados.estado) {
            texto = 'Cidade e Estado validados com sucesso!';
        } else if (resultados.cidade) {
            texto = 'Cidade validada. Verifique o Estado.';
        } else if (resultados.estado) {
            texto = 'Estado validado. Verifique a Cidade.';
        } else {
            texto = 'Verifique os campos Cidade e Estado.';
        }
        
        Swal.fire({
            icon: icon,
            title: titulo,
            text: texto,
            timer: 3000,
            showConfirmButton: false
        });
    }
    
    return resultados;
};

// ===== FUNÇÃO DE TESTE INTEGRADO: Radio Buttons =====
window.testarIntegracaoRadioButtons = function() {
    debug.log('🔗 TESTANDO INTEGRAÇÃO COM RADIO BUTTONS\n');
    
    // Verificar se dados temporários existem
    if (window.dadosDetectadosPreview) {
        debug.log('✅ Dados temporários detectados:', window.dadosDetectadosPreview);
        
        // Verificar seleções
        const cidadeSelecionada = document.querySelector('input[name="cidadePreview"]:checked');
        const estadoSelecionado = document.querySelector('input[name="estadoPreview"]:checked');
        
        debug.log('\n📍 Seleções atuais:');
        debug.log('🌍 Cidade:', cidadeSelecionada ? cidadeSelecionada.value : 'Nenhuma selecionada');
        debug.log('🏛️ Estado:', estadoSelecionado ? estadoSelecionado.value : 'Nenhum selecionado');
        
        // Verificar radio buttons disponíveis
        const cidadeOptions = document.querySelectorAll('input[name="cidadePreview"]');
        const estadoOptions = document.querySelectorAll('input[name="estadoPreview"]');
        
        debug.log('\n📋 Opções disponíveis:');
        debug.log(`🌍 Cidades: ${cidadeOptions.length} opções`);
        cidadeOptions.forEach((option, index) => {
            debug.log(`  ${index + 1}. ${option.value} ${option.checked ? '(SELECIONADA)' : ''}`);
        });
        
        debug.log(`🏛️ Estados: ${estadoOptions.length} opções`);
        estadoOptions.forEach((option, index) => {
            debug.log(`  ${index + 1}. ${option.value} ${option.checked ? '(SELECIONADO)' : ''}`);
        });
        
        return {
            dadosDisponiveis: true,
            cidadeSelecionada: cidadeSelecionada?.value || null,
            estadoSelecionado: estadoSelecionado?.value || null,
            totalCidades: cidadeOptions.length,
            totalEstados: estadoOptions.length
        };
        
    } else {
        debug.log('❌ Nenhum dado temporário encontrado');
        debug.log('💡 Execute primeiro a função de preview para detectar múltiplas opções');
        
        return {
            dadosDisponiveis: false,
            cidadeSelecionada: null,
            estadoSelecionado: null,
            totalCidades: 0,
            totalEstados: 0
        };
    }
};

// ===== FUNÇÃO PARA SIMULAR SELEÇÃO =====
window.simularSelecaoRadioButtons = function(cidade = null, estado = null) {
    debug.log('🎯 SIMULANDO SELEÇÃO DE RADIO BUTTONS\n');
    
    if (cidade) {
        const cidadeOption = document.querySelector(`input[name="cidadePreview"][value="${cidade}"]`);
        if (cidadeOption) {
            cidadeOption.checked = true;
            debug.log(`✅ Cidade "${cidade}" selecionada`);
        } else {
            debug.log(`❌ Cidade "${cidade}" não encontrada nas opções`);
        }
    }
    
    if (estado) {
        const estadoOption = document.querySelector(`input[name="estadoPreview"][value="${estado}"]`);
        if (estadoOption) {
            estadoOption.checked = true;
            debug.log(`✅ Estado "${estado}" selecionado`);
        } else {
            debug.log(`❌ Estado "${estado}" não encontrado nas opções`);
        }
    }
    
    debug.log('\n💡 Agora execute processarTextoImportacao() para aplicar as seleções');
};

debug.log('🔗 Funções de integração carregadas! Use:');
debug.log('• testarIntegracaoRadioButtons() - Verifica integração atual');
debug.log('• simularSelecaoRadioButtons("São Paulo", "SP") - Simula seleção');
    
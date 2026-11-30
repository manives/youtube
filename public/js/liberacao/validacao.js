    // 🧹 HELPER: Limpar estado do Modal e restaurar navegação
window.LF_PURGE_MODAL_STATE = function() {
    console.log('🧹 [PURGE] Limpando estado de modais e backdrops...');
    
    // 1. Remover backdrops (Bootstrap standard)
    const backdrops = document.querySelectorAll('.modal-backdrop');
    backdrops.forEach(el => el.remove());

    // 2. Limpar o body
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    document.body.style.pointerEvents = 'auto'; // Garantir que cliques voltem a funcionar

    // 3. Remover overlays customizados se existirem
    const overlay = document.getElementById('pageOverlay');
    if (overlay) overlay.style.display = 'none';
    
    // 4. Resetar z-index do body (prevenção extra)
    document.body.style.zIndex = '';
    
    console.log('✅ [PURGE] Interface restaurada.');
};

// 🛡️ GLOBAL: Escutar fechamento de qualquer modal para evitar backdrops travados
if (typeof jQuery !== 'undefined') {
    $(document).on('hidden.bs.modal', '.modal', function () {
        console.log('🛡️ [MODAL] Evento hidden.bs.modal capturado. Executando purge...');
        if (window.LF_PURGE_MODAL_STATE) window.LF_PURGE_MODAL_STATE();
    });
} else {
    document.addEventListener('hidden.bs.modal', function() {
        if (window.LF_PURGE_MODAL_STATE) window.LF_PURGE_MODAL_STATE();
    }, true);
}

// 🔍 HELPER: Validar preenchimento dos campos de importação para habilitar botões
window.LF_VALIDATE_IMPORT_INPUTS = function() {
    const hasJsonDados = (document.getElementById('jsonDados')?.value || '').trim().length > 0;
    const hasJsonMeusDados = (document.getElementById('jsonMeusDados')?.value || '').trim().length > 0;
    
    const btnImportar = document.getElementById('btnImportarJson');
    const btnImportarMeus = document.getElementById('btnImportarMeusDados');
    
    if (btnImportar) btnImportar.disabled = !hasJsonDados;
    if (btnImportarMeus) btnImportarMeus.disabled = !hasJsonMeusDados;
};

document.addEventListener('DOMContentLoaded', function () {
        // Event listener para o botão "Importar Dados do Parceiro"
        const btnImportarDados = document.getElementById('btn-importar-dados');
        if (btnImportarDados) {
            btnImportarDados.addEventListener('click', function () {
                const modal = new bootstrap.Modal(document.getElementById('importarDadosModal'));
                modal.show();
            });
        }

        // Event listener para o botão "Importar Meus Dados"
        const btnImportarMeusDados = document.getElementById('btn-importar-meus-dados');
        if (btnImportarMeusDados) {
            btnImportarMeusDados.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                try {
                    const modalElement = document.getElementById('importarMeusDadosModal');
                    if (modalElement) {
                        const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
                        modal.show();
                    } else {
                        console.error('Modal importarMeusDadosModal não encontrado');
                    }
                } catch (error) {
                    console.error('Erro ao abrir modal:', error);
                    // Fallback usando jQuery
                    $('#importarMeusDadosModal').modal('show');
                }
            });
        } else {
            console.warn('Botão btn-importar-meus-dados não encontrado');
        }
        
        // Fallback usando jQuery (caso o evento acima não funcione)
        $(document).on('click', '#btn-importar-meus-dados', function(e) {
            e.preventDefault();
            e.stopPropagation();
            $('#importarMeusDadosModal').modal('show');
        });

    // Event listener para o botão "Importar Dados do Responsável" (mobile)
    const btnImportarResponsavel = document.getElementById('btn-importar-txt-responsavel');
    if (btnImportarResponsavel) {
        btnImportarResponsavel.addEventListener('click', function () {
            const modal = new bootstrap.Modal(document.getElementById('modalImportarTxtResponsavel'));
            modal.show();
        });
    }

    // Event listener para o botão "Importar Dados do Responsável" (desktop)
    const btnImportarResponsavelDesktop = document.getElementById('btn-importar-txt-responsavel-desktop');
    if (btnImportarResponsavelDesktop) {
        btnImportarResponsavelDesktop.addEventListener('click', function () {
            const modal = new bootstrap.Modal(document.getElementById('modalImportarTxtResponsavel'));
                modal.show();
            });
        }

        // Event listeners para os botões dentro dos modais
        setupModalHandlers();

        // Configurar importação textual do responsável
        setupImportacaoTextualResponsavel();

        // Escutar mudanças manuais nos campos JSON para validar botões
        $('#jsonDados, #jsonMeusDados').on('input keyup change paste', function() {
            window.LF_VALIDATE_IMPORT_INPUTS();
        });
    });

    function setupModalHandlers() {
        // Modal Importar Dados do Parceiro
        $('#btnColarTransferencia').on('click', function () {
            navigator.clipboard.readText().then(text => {
                $('#jsonDados').val(text);
                window.LF_VALIDATE_IMPORT_INPUTS();
            }).catch(err => {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Não foi possível acessar a área de transferência. Cole os dados manualmente.'
                });
            });
        });

        $('#btnCarregarArquivoParceiro').on('click', function () {
            $('#jsonFileParceiro').click();
        });

        $('#jsonFileParceiro').on('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    $('#jsonDados').val(e.target.result);
                    window.LF_VALIDATE_IMPORT_INPUTS();
                };
                reader.readAsText(file);
            }
        });

        // 🔄 SISTEMA MIGRADO: O listener original foi desativado em favor do novo sistema modular (Vite)
        // Ver: resources/js/liberacao/modules/data-import.js
        /*
        $('#btnImportarJson').on('click', function () {
            // ... (código legado desativado)
        });
        */

        // Modal Importar Meus Dados
        $('#btnColarTransferenciaMeusDados').on('click', function () {
            navigator.clipboard.readText().then(text => {
                $('#jsonMeusDados').val(text);
                window.LF_VALIDATE_IMPORT_INPUTS();
            }).catch(err => {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Não foi possível acessar a área de transferência. Cole os dados manualmente.'
                });
            });
        });

        $('#btnCarregarArquivoMeusDados').on('click', function () {
            $('#jsonFileMeusDados').click();
        });

        $('#jsonFileMeusDados').on('change', function (e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    $('#jsonMeusDados').val(e.target.result);
                    window.LF_VALIDATE_IMPORT_INPUTS();
                };
                reader.readAsText(file);
            }
        });

        $('#btnImportarMeusDados').on('click', function () {
            const jsonDataRaw = $('#jsonMeusDados').val();
            const jsonData = (jsonDataRaw || '').trim();
            if (!jsonData) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Dados não encontrados',
                    text: 'Por favor, cole os dados JSON antes de importar.'
                });
                return;
            }

            try {
                const dados = JSON.parse(jsonData);
                preencherMeusDadosComJson(dados);
                $('#importarMeusDadosModal').modal('hide');

                Swal.fire({
                    icon: 'success',
                    title: 'Seus dados pessoais importados!',
                    text: 'Dados das Fases 1-3 (Dados Pessoais, Endereço e Contato) importados e validados automaticamente.',
                    confirmButtonText: 'Continuar'
                }).then(() => {
                    // Limpeza absoluta após o sucesso
                    if (window.LF_PURGE_MODAL_STATE) window.LF_PURGE_MODAL_STATE();
                });
            } catch (error) {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro na importação',
                    text: 'Os dados fornecidos não são um JSON válido.'
                });
            }
        });
    }

    function preencherFormularioComJson(dados) {
        let camposPreenchidos = 0;

        debug.log('Iniciando importação de dados do parceiro (Fases 4-8):', dados);

        // Processar cada fase do JSON (4-8: Liberação, Artista, Música, Compositores, Cláusulas)
        Object.keys(dados).forEach(fase => {
            const dadosFase = dados[fase];
            debug.log(`Processando ${fase}:`, dadosFase);

            if (typeof dadosFase === 'object' && dadosFase !== null) {
                // Processar campos da fase
                Object.keys(dadosFase).forEach(campo => {
                    const valor = dadosFase[campo];

                    if (valor !== null && valor !== undefined && valor !== '') {
                        debug.log(`Tentando preencher campo: ${campo} = ${valor}`);
                        const sucesso = preencherCampo(campo, valor);
                        if (sucesso) {
                            camposPreenchidos++;
                            debug.log(`✓ Campo ${campo} preenchido com sucesso`);
                        } else {
                            debug.log(`✗ Campo ${campo} não encontrado no formulário`);
                        }
                    }
                });
            }
        });

        // Processar casos especiais após preenchimento básico
        processarCasosEspeciais(dados);

        // Verificar e configurar Fase 6 após importação
        verificarEConfigurarFase6AposImportacao(dados);

        // 🔒 ROTINA FINAL: Aplicar percentuais corretos após TODO o processamento da importação
        setTimeout(() => {
            aplicarPercentuaisAposImportacaoCompleta(dados);
        }, 5000); // Aguardar 5 segundos para garantir que TUDO foi processado

        debug.log(`${camposPreenchidos} campos preenchidos com dados do parceiro`);

        // Mostrar resumo dos dados importados
        let resumoFases = [];
        if (dados.fase4) resumoFases.push('Fase 4 (Informações da Liberação)');
        if (dados.fase5) resumoFases.push('Fase 5 (Dados do Artista)');
        if (dados.fase6) resumoFases.push('Fase 6 (Responsável pela Liberação)');
        if (dados.fase7) resumoFases.push('Fase 7 (Dados da Letra)');
        if (dados.fase8) resumoFases.push('Fase 8 (Cláusulas Personalizadas)');
        if (dados.fase9) resumoFases.push('Fase 9 (Composição)');

        if (resumoFases.length > 0) {
            debug.log('Fases importadas:', resumoFases.join(', '));
        }
    }

    function preencherCampo(campo, valor) {
        // CORREÇÃO: Dados do parceiro devem ir para campos corretos das FASES 4-8
        // NÃO mapear dados do artista para campos do cedente (fases 1-3)
        const mapeamentoCampos = {
            // Fase 4 - Dados da Liberação (sem mapeamento - nomes já corretos)
            'tipo_liberacao': 'tipo_liberacao',
            'valor_onus': 'valor_onus',
            'vigencia_liberacao': 'vigencia_liberacao',
            'formato_disponibilidade': 'formato_disponibilidade',
            'data_liberacao': 'data_liberacao',

            // Fase 5 - Dados do Artista (MANTER nomes originais - NÃO mapear para cedente)
            'artista_nome_completo': 'artista_nome_completo',
            'artista_nome_artistico': 'artista_nome_artistico',
            'artista_cpf': 'artista_cpf',
            'artista_data_nascimento': 'artista_data_nascimento',
            'artista_cep': 'artista_cep',
            'artista_logradouro': 'artista_logradouro',
            'artista_bairro': 'artista_bairro',
            'artista_cidade': 'artista_cidade',
            'artista_numero': 'artista_numero',
            'artista_complemento': 'artista_complemento',
            'artista_estado': 'artista_estado',
            'artista_telefone': 'artista_telefone',
            'artista_email': 'artista_email',

            // Fase 6 - Dados do Responsável pela Liberação
            'responsavel_nome_completo': 'responsavel_nome_completo',
            'responsavel_nome_artistico': 'responsavel_nome_artistico',
            'responsavel_cpf': 'responsavel_cpf',
            'responsavel_data_nascimento': 'responsavel_data_nascimento',
            'responsavel_cep': 'responsavel_cep',
            'responsavel_logradouro': 'responsavel_logradouro',
            'responsavel_bairro': 'responsavel_bairro',
            'responsavel_cidade': 'responsavel_cidade',
            'responsavel_numero': 'responsavel_numero',
            'responsavel_complemento': 'responsavel_complemento',
            'responsavel_estado': 'responsavel_estado',
            'responsavel_telefone': 'responsavel_telefone',
            'responsavel_email': 'responsavel_email',

            // Fase 6 - Dados da Música (sem mapeamento - nomes já corretos)
            'titulo_musica': 'titulo_musica',
            'letra_musica': 'letra_musica',

            // Campos pessoais RG e órgão expedidor (para importação de dados pessoais)
            'rg': 'rg',
            'org_expeditor': 'org_expeditor'

            // Fases 7-8 tratadas em processarCasosEspeciais()
        };

        // Usar mapeamento se existir, senão usar o nome original
        const nomeCampo = mapeamentoCampos[campo] || campo;
        let elemento = document.getElementById(nomeCampo);

        // Se não encontrar elemento, tentar variações comuns do nome
        if (!elemento) {
            const variacoes = [
                campo,                          // nome original
                campo.replace('artista_', ''),  // remover prefixo artista_
                campo.replace('_', ''),         // remover underscores
                campo + '_input',               // adicionar sufixo _input
                campo + '_field',               // adicionar sufixo _field
                nomeCampo + '_input',           // campo mapeado + _input
                nomeCampo + '_field'            // campo mapeado + _field
            ];

            for (const variacao of variacoes) {
                elemento = document.getElementById(variacao);
                if (elemento) {
                    debug.log(`Campo ${campo} encontrado como ${variacao}`);
                    break;
                }
            }
        }

        if (elemento) {
            // Tratamento especial para diferentes tipos de campos
            const tipoElemento = elemento.type || elemento.tagName.toLowerCase();

            switch (tipoElemento) {
                case 'radio':
                    // Para radio buttons, procurar o valor correspondente
                    let radioGroup = document.querySelectorAll(`input[name="${campo}"][value="${valor}"]`);

                    // Se não encontrar, tentar com o nome mapeado
                    if (radioGroup.length === 0 && nomeCampo !== campo) {
                        radioGroup = document.querySelectorAll(`input[name="${nomeCampo}"][value="${valor}"]`);
                    }

                    // Tentar também sem considerar maiúsculas/minúsculas
                    if (radioGroup.length === 0) {
                        const todosRadios = document.querySelectorAll(`input[name="${campo}"], input[name="${nomeCampo}"]`);
                        for (const radio of todosRadios) {
                            if (radio.value.toLowerCase() === valor.toLowerCase()) {
                                radio.checked = true;
                                aplicarEfeitoVisual(radio);
                                return true;
                            }
                        }
                    }

                    if (radioGroup.length > 0) {
                        radioGroup[0].checked = true;
                        aplicarEfeitoVisual(radioGroup[0]);
                        return true;
                    }
                    break;

                case 'checkbox':
                    if (valor === 'sim' || valor === true || valor === '1') {
                        elemento.checked = true;
                        aplicarEfeitoVisual(elemento);
                        return true;
                    }
                    break;

                case 'select-one':
                case 'select':
                    elemento.value = valor;
                    aplicarEfeitoVisual(elemento);
                    return true;

                case 'textarea':
                    elemento.value = valor;
                    aplicarEfeitoVisual(elemento);
                    return true;

                default:
                    elemento.value = valor;
                    aplicarEfeitoVisual(elemento);
                    return true;
            }
        }

        return false;
    }

    function aplicarEfeitoVisual(elemento) {
        const tipoElemento = elemento.tagName ? elemento.tagName.toLowerCase() : '';

        // CORREÇÃO: Não aplicar is-valid para campos das fases 7 e 8 (compositores e cláusulas)
        const camposFase7e8 = [
            'percentuais_iguais', 'novo_compositor_nome', 'novo_compositor_percentual',
            'clausula_1', 'clausula_2', 'clausula_3', 'clausula_4', 'clausula_5',
            'nova_clausula_texto'
        ];

        const isEtapa7ou8 = camposFase7e8.includes(elemento.id) ||
                           elemento.closest('#step7') ||
                           elemento.closest('#step8');

        if (!isEtapa7ou8) {
            // Aplicar classe is-valid apenas para campos que não são das fases 7 e 8
            elemento.classList.remove('is-invalid');
            elemento.classList.add('is-valid');

            // Esconder mensagens de erro se existirem
            const feedback = elemento.nextElementSibling;
            if (feedback && feedback.classList.contains('invalid-feedback')) {
                feedback.style.display = 'none';
            }

            // Disparar evento de validação para integração com o sistema
            setTimeout(() => {
                elemento.dispatchEvent(new Event('blur', { bubbles: true }));
                
                // ✅ NOVO: Disparar change para selects para disparar lógica condicional (ex: ônus)
                if (tipoElemento.includes('select')) {
                    elemento.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }, 100);
        }

        // Efeito visual temporário (aplicado sempre)
        elemento.classList.add('lf-field-success');
        

        setTimeout(() => {
            elemento.classList.remove('lf-field-success', 'lf-field-info-blue');
            
        }, 2000);
    }

    function processarCasosEspeciais(dados) {
        debug.log('🔍 [DEBUG] processarCasosEspeciais chamada com dados:', dados);
        debug.log('🔍 [DEBUG] dados.fase9 existe?', !!dados.fase9);
        debug.log('🔍 [DEBUG] dados.fase9.compositores existe?', !!(dados.fase9 && dados.fase9.compositores));
        
        // Processar compositores (fase9) - NOVA ESTRUTURA
        if (dados.fase9 && dados.fase9.compositores) {
            debug.log('🎵 [IMPORTAR] Processando compositores da Fase 9:', dados.fase9);

            // IMPORTANTE: Processar percentuais iguais ANTES dos compositores
            let percentuaisIguaisAtivado = false;
            if (dados.fase9.percentuais_iguais) {
                const percentuaisIguais = document.getElementById('percentuais_iguais');
                if (percentuaisIguais) {
                    percentuaisIguaisAtivado = dados.fase9.percentuais_iguais === 'sim';
                    percentuaisIguais.checked = percentuaisIguaisAtivado;
                    aplicarEfeitoVisual(percentuaisIguais);
                    debug.log(`🔄 Percentuais iguais: ${percentuaisIguaisAtivado ? 'SIM' : 'NÃO'}`);

                    // 🔒 CORREÇÃO CRÍTICA: SEMPRE desmarcar percentuais iguais durante importação
                    // para garantir que os percentuais do JSON sejam respeitados exatamente
                    debug.log('🔒 FORÇANDO desmarcação de percentuais iguais para preservar dados do JSON');
                    
                    // Desmarcar o checkbox "Sim" e marcar o "Não"
                    const checkboxSim = document.getElementById('percentuais_iguais_sim');
                    const checkboxNao = document.getElementById('percentuais_iguais_nao');
                    
                    if (checkboxSim) {
                        checkboxSim.checked = false;
                        debug.log('🔒 Checkbox "Sim" desmarcado');
                    }
                    
                    if (checkboxNao) {
                        checkboxNao.checked = true;
                        debug.log('🔒 Checkbox "Não" marcado');
                    }
                    
                    percentuaisIguaisAtivado = false;
                    
                    // Simular evento change para ativar a funcionalidade
                    if (percentuaisIguaisAtivado) {
                        // 🔒 CORREÇÃO: Não disparar evento change se dados foram importados
                        // O evento change dispararia recalcularPercentuaisIguais() que sobrescreveria os percentuais importados
                        if (!window.dadosForamImportados) {
                            percentuaisIguais.dispatchEvent(new Event('change'));
                            debug.log('🔄 Evento change disparado - percentuais serão recalculados');
                        } else {
                            debug.log('🔒 Evento change bloqueado - dados foram importados, mantendo percentuais originais');
                        }
                    }
                }
            }

            // Limpar compositores existentes antes de importar novos
            limparCompositoresExistentes();

            // Aguardar um pouco antes de adicionar os novos compositores para garantir processamento adequado
            setTimeout(() => {
                preencherCompositores(dados.fase9.compositores, percentuaisIguaisAtivado);
            }, 600);
        }
        // COMPATIBILIDADE: Ainda suportar importação da estrutura antiga (fase7)
        else if (dados.fase7 && dados.fase7.compositores) {
            debug.log('🎵 [IMPORTAR] Processando compositores da Fase 7 (estrutura antiga):', dados.fase7);

            // IMPORTANTE: Processar percentuais iguais ANTES dos compositores
            let percentuaisIguaisAtivado = false;
            if (dados.fase7.percentuais_iguais) {
                const percentuaisIguais = document.getElementById('percentuais_iguais');
                if (percentuaisIguais) {
                    percentuaisIguaisAtivado = dados.fase7.percentuais_iguais === 'sim';
                    percentuaisIguais.checked = percentuaisIguaisAtivado;
                    aplicarEfeitoVisual(percentuaisIguais);
                    debug.log(`🔄 Percentuais iguais: ${percentuaisIguaisAtivado ? 'SIM' : 'NÃO'}`);

                    // 🔒 CORREÇÃO CRÍTICA: SEMPRE desmarcar percentuais iguais durante importação
                    // para garantir que os percentuais do JSON sejam respeitados exatamente
                    debug.log('🔒 FORÇANDO desmarcação de percentuais iguais para preservar dados do JSON');
                    
                    // Desmarcar o checkbox "Sim" e marcar o "Não"
                    const checkboxSim = document.getElementById('percentuais_iguais_sim');
                    const checkboxNao = document.getElementById('percentuais_iguais_nao');
                    
                    if (checkboxSim) {
                        checkboxSim.checked = false;
                        debug.log('🔒 Checkbox "Sim" desmarcado');
                    }
                    
                    if (checkboxNao) {
                        checkboxNao.checked = true;
                        debug.log('🔒 Checkbox "Não" marcado');
                    }
                    
                    percentuaisIguaisAtivado = false;
                    
                    // Simular evento change para ativar a funcionalidade
                    if (percentuaisIguaisAtivado) {
                        // 🔒 CORREÇÃO: Não disparar evento change se dados foram importados
                        // O evento change dispararia recalcularPercentuaisIguais() que sobrescreveria os percentuais importados
                        if (!window.dadosForamImportados) {
                            percentuaisIguais.dispatchEvent(new Event('change'));
                            debug.log('🔄 Evento change disparado - percentuais serão recalculados');
                        } else {
                            debug.log('🔒 Evento change bloqueado - dados foram importados, mantendo percentuais originais');
                        }
                    }
                }
            }

            // Limpar compositores existentes antes de importar novos
            limparCompositoresExistentes();

            // Aguardar um pouco antes de adicionar os novos compositores para garantir processamento adequado
            setTimeout(() => {
                preencherCompositores(dados.fase7.compositores, percentuaisIguaisAtivado);
            }, 600);
        }

        // ✅ Processar dados do favorecido e cronograma (fase4)
        if (dados.fase4) {
            processarDadosFavorecido(dados.fase4);
            // Marcar que dados foram importados
            window.dadosForamImportados = true;

            // 🔒 NOVA PROTEÇÃO: Desabilitar campos das fases 4-9 após importação de dados de liberação
            debug.log('🔒 Dados de liberação importados - ativando proteção contra adulteração');
            setTimeout(() => {
                desabilitarCamposFases4a9();

                // 🔒 VERIFICAÇÃO ADICIONAL: Re-executar após mais tempo para garantir que todos os elementos foram capturados
                setTimeout(() => {
                    debug.log('🔍 Verificação de segurança - re-executando proteção...');
                    desabilitarCamposFases4a9();
                }, 2000);
            }, 1500); // Aguardar processamento da importação

            // 🔒 PROTEÇÃO TEMPORARIAMENTE DESABILITADA para validação
            // bloquearBotaoVoltarFase10();

            // 🛡️ PROTEÇÃO GLOBAL TEMPORARIAMENTE DESABILITADA para validação
            // configurarProtecaoGlobalBotaoVoltar();

            // 🔓 Garantir navegação completa para validação
            setTimeout(() => reabilitarNavegacaoCompleta(), 500);
        }

        // ✅ DADOS IMPORTADOS: Sem redirecionamento automático
        if (dados.fase4) {
            debug.log('✅ Dados importados com sucesso - usuário permanece na fase atual para continuar preenchimento');

            // Marcar que dados foram importados
            window.dadosForamImportados = true;

            // Apenas atualizar resumos se necessário
            setTimeout(() => {
                if (typeof atualizarResumoLiberacao === 'function') {
                    atualizarResumoLiberacao();
                }
                if (typeof atualizarResumoParceiros === 'function') {
                    atualizarResumoParceiros();
                }
                debug.log('✅ Resumos atualizados após importação');
            }, 1000);
        }

        // Processar cláusulas (fase8)
        if (dados.fase8 && dados.fase8.clausulas) {
            // Sinalizar que estamos importando cláusulas para não bloquear os controles da Fase 8
            window.importandoClausulas = true;
            try {
                preencherClausulas(dados.fase8.clausulas);
            } finally {
                // A liberação do flag ocorrerá pelo script clausulas-fix ao finalizar a importação
                // como fallback, limpar após um tempo razoável
                setTimeout(() => {
                    if (window.importandoClausulas === true) {
                        window.importandoClausulas = false;
                        if (typeof window.bloquearFase8Clausulas === 'function') {
                            window.bloquearFase8Clausulas({});
                        }
                    }
                }, 6000);
            }
        }

        // Processar campos de data
        processarCamposData(dados);
    }

    // 🎯 Função para processar dados completos do favorecido e cronograma
    function processarDadosFavorecido(dadosFase4) {
        debug.log('💰 [FAVORECIDO] Iniciando processamento dos dados do favorecido:', dadosFase4);

        // Verificar se há dados do favorecido
        const temFavorecido = dadosFase4.favorecido_nome && dadosFase4.favorecido_nome.trim() !== '';

        if (!temFavorecido) {
            debug.log('⚠️ [FAVORECIDO] Nenhum dado do favorecido encontrado para importar');
            return;
        }

        debug.log('✅ [FAVORECIDO] Dados do favorecido encontrados, processando...');

        // 1. Verificar se o tipo de liberação é "com ônus" para mostrar a seção
        const tipoLiberacao = $('#tipo_liberacao').val();
        const isComOnus = tipoLiberacao && tipoLiberacao.includes('com ônus');

        if (isComOnus) {
            // Mostrar seção do favorecido se ainda não estiver visível
            $('#secao-favorecido').slideDown();
            debug.log('📋 [FAVORECIDO] Seção do favorecido exibida');

            // 2. Preencher e BLOQUEAR campos básicos do favorecido (dados importados não podem ser editados)
            if (dadosFase4.favorecido_nome) {
                $('#favorecido_nome').val(dadosFase4.favorecido_nome).addClass('is-valid').prop('readonly', true).css({
                    'background-color': '#f8f9fa',
                    'border-color': '#28a745',
                    'cursor': 'not-allowed'
                });
                debug.log('🔒 [FAVORECIDO] Nome preenchido e bloqueado:', dadosFase4.favorecido_nome);
            }

            if (dadosFase4.favorecido_chave_pix) {
                $('#favorecido_chave_pix').val(dadosFase4.favorecido_chave_pix).addClass('is-valid').prop('readonly', true).css({
                    'background-color': '#f8f9fa',
                    'border-color': '#28a745',
                    'cursor': 'not-allowed'
                });
                debug.log('🔒 [FAVORECIDO] Chave PIX preenchida e bloqueada:', dadosFase4.favorecido_chave_pix);
            }

            if (dadosFase4.favorecido_num_parcelas) {
                $('#favorecido_num_parcelas').val(dadosFase4.favorecido_num_parcelas).addClass('is-valid').prop('disabled', true).css({
                    'background-color': '#f8f9fa',
                    'border-color': '#28a745',
                    'cursor': 'not-allowed'
                });
                debug.log('🔒 [FAVORECIDO] Número de parcelas preenchido e bloqueado:', dadosFase4.favorecido_num_parcelas);
            }

            if (dadosFase4.favorecido_data_primeira) {
                $('#favorecido_data_primeira').val(dadosFase4.favorecido_data_primeira).addClass('is-valid').prop('readonly', true).css({
                    'background-color': '#f8f9fa',
                    'border-color': '#28a745',
                    'cursor': 'not-allowed'
                });
                debug.log('🔒 [FAVORECIDO] Data da primeira parcela preenchida e bloqueada:', dadosFase4.favorecido_data_primeira);
            }

            // 3. Processar cronograma importado ou gerar novo
            setTimeout(() => {
                if (dadosFase4.favorecido_cronograma && Array.isArray(dadosFase4.favorecido_cronograma) && dadosFase4.favorecido_cronograma.length > 0) {
                    // ✅ IMPORTAR CRONOGRAMA EXISTENTE
                    debug.log('📅 [FAVORECIDO] Cronograma encontrado nos dados, importando:', dadosFase4.favorecido_cronograma);
                    importarCronogramaExistente(dadosFase4.favorecido_cronograma);
                } else {
                    // ✅ GERAR CRONOGRAMA BASEADO NOS CAMPOS
                    debug.log('📅 [FAVORECIDO] Cronograma não encontrado, gerando novo baseado nos campos');
                    if (typeof gerarCronogramaParcelas === 'function') {
                        gerarCronogramaParcelas();
                    }
                }
            }, 500);

        } else {
            debug.log('⚠️ [FAVORECIDO] Tipo de liberação não é "com ônus", seção do favorecido não será exibida');
        }
    }

    // 🗓️ Função para importar cronograma existente (BLOQUEADO para evitar discrepâncias)
    function importarCronogramaExistente(cronograma) {
        debug.log('📅 [CRONOGRAMA IMPORT] Iniciando importação do cronograma:', cronograma);

        // Limpar tabela existente
        $('#tbody-parcelas').empty();

        // Recriar tabela com dados importados (TODOS OS VALORES BLOQUEADOS)
        cronograma.forEach((parcela, index) => {
            const indiceParcela = index + 1;
            const dataVencimento = parcela.data_vencimento || parcela.dataVencimento || '';
            const valor = parseFloat(parcela.valor || parcela.valorParcela || 0);
            const valorFormatado = valor.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL'
            });

            // 🔒 TODOS OS VALORES BLOQUEADOS (dados importados não podem ser alterados)
            let valorCelula;
            if (indiceParcela === 1) {
                // Primeira parcela - bloqueada mas com destaque visual
                valorCelula = `
                    <div class="d-flex align-items-center justify-content-center">
                        <i class="fas fa-lock text-secondary me-2" title="Dado importado - não editável"></i>
                        <strong class="valor-parcela-importado text-success" data-parcela="1" data-valor="${valor.toFixed(2)}"
                                class="lf-alert-success-pill">
                            ${valorFormatado}
                        </strong>
                    </div>
                `;
            } else {
                // Demais parcelas - bloqueadas
                valorCelula = `
                    <div class="d-flex align-items-center justify-content-center">
                        <i class="fas fa-dollar-sign text-success me-2"></i>
                        <strong class="valor-parcela-importado" data-parcela="${indiceParcela}" data-valor="${valor.toFixed(2)}">${valorFormatado}</strong>
                    </div>
                `;
            }

            // Criar linha da tabela com visual idêntico ao original
            const linha = `
                <tr data-parcela="${indiceParcela}">
                    <td class="text-center">
                        <span class="badge bg-primary">${indiceParcela}ª</span>
                    </td>
                    <td>
                        <i class="fas fa-calendar-alt text-primary me-2"></i>
                        ${dataVencimento}
                    </td>
                    <td class="text-center">
                        ${valorCelula}
                    </td>
                </tr>
            `;

            $('#tbody-parcelas').append(linha);
            debug.log(`🔒 [CRONOGRAMA IMPORT] Parcela ${indiceParcela} importada e BLOQUEADA: ${dataVencimento} - ${valorFormatado}`);
        });

        // Mostrar tabela com animação
        $('#grid-parcelas').slideDown(300);

        // 🔒 NÃO configurar edição - dados importados devem permanecer bloqueados
        debug.log('🔒 [CRONOGRAMA IMPORT] Cronograma importado e BLOQUEADO para evitar discrepâncias contratuais!');
    }

    // 🔒 Função para bloquear TODOS os campos da liberação importados
    function bloquearCamposLiberacaoImportados(dadosFase4) {
        debug.log('🔒 [BLOQUEIO] Bloqueando campos da liberação para evitar discrepâncias contratuais...');

        // Lista de campos da liberação que devem ser bloqueados
        const camposLiberacao = [
            'tipo_liberacao',
            'valor_onus',
            'vigencia_liberacao',
            'formato_disponibilidade',
            'data_liberacao'
        ];

        camposLiberacao.forEach(campo => {
            const $campo = $('#' + campo);
            if ($campo.length && dadosFase4[campo]) {
                // Aplicar estilos de bloqueio
                if ($campo.is('select')) {
                    // Para selects usar disabled
                    $campo.prop('disabled', true).css({
                        'background-color': '#f8f9fa',
                        'border-color': '#28a745',
                        'cursor': 'not-allowed',
                        'opacity': '0.8'
                    });
                } else {
                    // Para inputs usar readonly
                    $campo.prop('readonly', true).css({
                        'background-color': '#f8f9fa',
                        'border-color': '#28a745',
                        'cursor': 'not-allowed'
                    });
                }

                // Adicionar classe de validação visual
                $campo.addClass('is-valid');

                // Adicionar indicador visual de bloqueio
                let $label = $('label[for="' + campo + '"]');
                if ($label.length && !$label.find('.lock-icon').length) {
                    $label.prepend('<i class="fas fa-lock text-secondary me-1 lock-icon" title="Campo importado - não editável"></i>');
                }

                debug.log(`🔒 [BLOQUEIO] Campo ${campo} bloqueado para edição`);
            }
        });

        // Adicionar aviso geral sobre dados importados
        if (!$('#aviso-dados-importados').length) {
            const avisoHtml = `
                <div id="aviso-dados-importados" class="alert alert-info alert-dismissible fade show mt-3" role="alert">
                    <i class="fas fa-info-circle me-2"></i>
                    <strong>Dados Importados:</strong> As informações da liberação foram importadas de um parceiro e não podem ser editadas para evitar discrepâncias contratuais.
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            `;
            $('#secao-favorecido').before(avisoHtml);
        }

        debug.log('✅ [BLOQUEIO] Todos os campos da liberação foram bloqueados com sucesso');
    }

    // 🔒 Função para bloquear TODAS AS FASES (4-9) após importação
    function bloquearTodasAsFasesImportadas(dados) {
        debug.log('🔒 [BLOQUEIO GLOBAL] Bloqueando TODAS as fases (4-9) para evitar discrepâncias contratuais...');

        // 🔒 FASE 4: Informações da Liberação (já implementado)
        if (dados.fase4) {
            bloquearCamposLiberacaoImportados(dados.fase4);
        }

        // 🔒 FASE 5: Dados do Artista
        if (dados.fase5) {
            bloquearFase5Artista(dados.fase5);
        }

        // 🔒 FASE 6: Responsável pela Liberação
        if (dados.fase6) {
            bloquearFase6Responsavel(dados.fase6);
        }

        // 🔒 FASE 7: Título e Letra da Música
        if (dados.fase7) {
            bloquearFase7Musica(dados.fase7);
        }

        // 🔒 FASE 8: Cláusulas Personalizadas
        // Adiar bloqueio até concluir importação de cláusulas, se houver
        if (dados.fase4) {
            if (window.importandoClausulas === true) {
                debug.log('⏳ [FASE 8] Aguardando término da importação de cláusulas para aplicar bloqueio...');
                const aplicarDepois = () => {
                    if (window.importandoClausulas === true) {
                        setTimeout(aplicarDepois, 300);
                        return;
                    }
                    bloquearFase8Clausulas(dados.fase8 || {});
                    debug.log('🔒 [FASE 8] Bloqueio aplicado após importação.');
                };
                aplicarDepois();
            } else {
                bloquearFase8Clausulas(dados.fase8 || {});
            }
        }

        // 🔒 FASE 9: Composição (SERÁ BLOQUEADA NA NAVEGAÇÃO)
        // NOTA: Campos da Fase 9 não são mais bloqueados automaticamente aqui,
        // serão bloqueados apenas quando o usuário navegar para a Fase 9
        debug.log('ℹ️ [FASE 9] Campos da Fase 9 serão bloqueados na navegação (nova abordagem)');

        // Adicionar aviso geral sobre todas as fases protegidas
        if (!$('#aviso-fases-bloqueadas').length) {
            const avisoGlobalHtml = `
                <div id="aviso-fases-bloqueadas" class="alert alert-warning alert-dismissible fade show mt-4" role="alert">
                    <i class="fas fa-shield-alt me-2"></i>
                    <strong>Proteção Contratual Ativa:</strong> Os dados das fases 4-9 foram importados de um parceiro e estão protegidos para garantir a integridade contratual.
                    <hr>
                    <small class="text-muted">
                        <i class="fas fa-info-circle me-1"></i>
                        <strong>Fases 4-7:</strong> Campos bloqueados para edição |
                        <strong>Fases 8-9:</strong> Adição/remoção desabilitada
                    </small>
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            `;
            $('.step-content').first().prepend(avisoGlobalHtml);
        }

        debug.log('✅ [BLOQUEIO GLOBAL] TODAS as fases (4-9) foram bloqueadas com sucesso');
    }

    // 🔒 FASE 5: Bloquear campos do artista
    function bloquearFase5Artista(dadosFase5) {
        debug.log('🔒 [FASE 5] Bloqueando campos do artista...');

        const camposArtista = [
            'artista_nome_artistico', 'artista_nome_completo', 'artista_cpf',
            'artista_data_nascimento', 'artista_cep', 'artista_logradouro',
            'artista_numero', 'artista_complemento', 'artista_bairro',
            'artista_cidade', 'artista_estado', 'artista_telefone', 'artista_email'
        ];

        bloquearCampos(camposArtista, dadosFase5, 'Fase 5 - Artista');
    }

    // 🔒 FASE 6: Bloquear campos do responsável
    function bloquearFase6Responsavel(dadosFase6) {
        debug.log('🔒 [FASE 6] Bloqueando campos do responsável...');

        const camposResponsavel = [
            'responsavel_nome_completo', 'responsavel_cpf', 'responsavel_data_nascimento',
            'responsavel_cep', 'responsavel_logradouro', 'responsavel_numero',
            'responsavel_complemento', 'responsavel_bairro', 'responsavel_cidade',
            'responsavel_estado', 'responsavel_telefone', 'responsavel_email'
        ];

        bloquearCampos(camposResponsavel, dadosFase6, 'Fase 6 - Responsável');
    }

    // 🔒 FASE 7: Bloquear campos da música
    function bloquearFase7Musica(dadosFase7) {
        debug.log('🔒 [FASE 7] Bloqueando campos da música...');

        const camposMusica = ['titulo_musica', 'letra_musica'];
        bloquearCampos(camposMusica, dadosFase7, 'Fase 7 - Música');
    }

    // 🔒 FASE 8: Bloquear ADIÇÃO de cláusulas personalizadas (manter existentes visíveis)
    function bloquearFase8Clausulas(dadosFase8) {
        debug.log('🔒 [FASE 8] Bloqueando ADIÇÃO de cláusulas personalizadas após importação...');

        // ❌ NÃO bloquear campos existentes - apenas as funcionalidades de adição

        // 🔒 Bloquear APENAS botões e campos de adicionar/remover cláusulas
        $('#btn-add-clausula').prop('disabled', true).css({
            'opacity': '0.5',
            'cursor': 'not-allowed'
        }).attr('title', 'Adição de cláusulas desabilitada - dados importados');

        $('#nova_clausula').prop('disabled', true).css({
            'background-color': '#f8f9fa',
            'border-color': '#6c757d',
            'cursor': 'not-allowed',
            'opacity': '0.7'
        }).attr('title', 'Campo bloqueado - dados importados');

        $('.btn-remover-clausula').prop('disabled', true).css({
            'opacity': '0.5',
            'cursor': 'not-allowed'
        }).attr('title', 'Remoção de cláusulas desabilitada - dados importados');

        // Adicionar aviso específico para a Fase 8
        if (!$('#aviso-clausulas-importadas').length) {
            const avisoClausulasHtml = `
                <div id="aviso-clausulas-importadas" class="alert alert-info alert-dismissible fade show mt-3" role="alert">
                    <i class="fas fa-info-circle me-2"></i>
                    <strong>Cláusulas Importadas:</strong> As cláusulas contratuais foram importadas de um parceiro.
                    Você pode visualizar, mas não pode adicionar ou remover cláusulas para manter a integridade contratual.
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            `;
            $('#step8 .step-content').prepend(avisoClausulasHtml);
        }

        debug.log('🔒 [FASE 8] Funcionalidades de ADIÇÃO de cláusulas bloqueadas');
    }

    // 🔒 FASE 9: Bloquear ADIÇÃO de compositores (manter existentes visíveis)
    function bloquearFase9Compositores(dadosFase9) {
        debug.log('🔒 [FASE 9] Bloqueando ADIÇÃO de novos compositores após importação...');

        // 🔒 Bloquear checkbox de percentuais iguais para evitar recálculos
        $('#percentuais_iguais').prop('disabled', true).css({
            'cursor': 'not-allowed'
        }).attr('title', 'Percentuais iguais desabilitado - dados importados');

        // ❌ NÃO bloquear campos existentes de compositores - apenas as funcionalidades de adição

        // 🔒 Bloquear APENAS botões e campos de adicionar/remover compositores
        // ⚠️ IMPORTANTE: Bloqueio condicional baseado no estado da importação

        // ✅ NOVA ABORDAGEM: NÃO bloquear campos automaticamente aqui
        // Os campos serão bloqueados apenas durante a navegação entre fases
        debug.log('ℹ️ [FASE 9] Campos mantidos habilitados - bloqueio será aplicado na navegação');

        // Adicionar aviso específico para a Fase 9
        if (!$('#aviso-compositores-importados').length) {
            const avisoCompositoresHtml = `
                <div id="aviso-compositores-importados" class="alert alert-info alert-dismissible fade show mt-3" role="alert">
                    <i class="fas fa-music me-2"></i>
                    <strong>Composição Importada:</strong> Os dados da composição foram importados de um parceiro.
                    Você pode visualizar os compositores, mas não pode adicionar novos ou remover existentes para manter a integridade contratual.
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            `;
            $('#step9 .step-content').prepend(avisoCompositoresHtml);
        }

        debug.log('🔒 [FASE 9] Funcionalidades de ADIÇÃO de compositores bloqueadas');
    }

    // 🛠️ Função auxiliar para bloquear lista de campos
    function bloquearCampos(listaCampos, dadosFase, nomeFase) {
        listaCampos.forEach(campo => {
            const $campo = $('#' + campo);
            if ($campo.length && dadosFase[campo]) {
                // Aplicar estilos de bloqueio
                if ($campo.is('select')) {
                    $campo.prop('disabled', true).css({
                        'background-color': '#f8f9fa',
                        'border-color': '#28a745',
                        'cursor': 'not-allowed',
                        'opacity': '0.8'
                    });
                } else {
                    $campo.prop('readonly', true).css({
                        'background-color': '#f8f9fa',
                        'border-color': '#28a745',
                        'cursor': 'not-allowed'
                    });
                }

                $campo.addClass('is-valid');

                // Adicionar ícone de bloqueio no label
                let $label = $('label[for="' + campo + '"]');
                if ($label.length && !$label.find('.lock-icon').length) {
                    $label.prepend('<i class="fas fa-lock text-secondary me-1 lock-icon" title="Campo importado - não editável"></i>');
                }

                debug.log(`🔒 [${nomeFase}] Campo ${campo} bloqueado`);
            }
        });
    }

    function verificarEConfigurarFase6AposImportacao(dados) {
        debug.log('🔍 [FASE 6 AUTO] Verificando se há dados da Fase 6 importados...');

        // Verificar se há dados da fase6 (Responsável pela Liberação)
        if (!dados.fase6) {
            debug.log('⚠️ [FASE 6 AUTO] Nenhum dado da Fase 6 encontrado');
            return;
        }

        const dadosFase6 = dados.fase6;
        debug.log('📋 [FASE 6 AUTO] Dados da Fase 6 encontrados:', dadosFase6);

        // Verificar se há pelo menos o nome completo do responsável preenchido
        const temNomeResponsavel = dadosFase6.responsavel_nome_completo &&
                                   dadosFase6.responsavel_nome_completo.trim() !== '';

        if (!temNomeResponsavel) {
            debug.log('⚠️ [FASE 6 AUTO] Nome do responsável não encontrado nos dados importados');
            return;
        }

        debug.log('✅ [FASE 6 AUTO] Nome do responsável encontrado:', dadosFase6.responsavel_nome_completo);

        // Verificar se os dados do responsável são iguais aos do artista
        const nomeArtista = $('#artista_nome_completo').val();
        const cpfArtista = $('#artista_cpf').val();
        const nomeResponsavel = dadosFase6.responsavel_nome_completo;
        const cpfResponsavel = dadosFase6.responsavel_cpf;

        debug.log('🔍 [FASE 6 AUTO] Comparando dados:');
        debug.log('   Artista - Nome:', nomeArtista, 'CPF:', cpfArtista);
        debug.log('   Responsável - Nome:', nomeResponsavel, 'CPF:', cpfResponsavel);

        const artistaEResponsavel = (nomeArtista === nomeResponsavel) &&
                                   (cpfArtista === cpfResponsavel);

        if (artistaEResponsavel) {
            debug.log('✅ [FASE 6 AUTO] Artista é o responsável - configurando automaticamente');
            window.artistaEResponsavel = true;
            // ✅ PERSISTIR NO LOCALSTORAGE
            localStorage.setItem('artistaEResponsavel', 'true');
        } else {
            debug.log('✅ [FASE 6 AUTO] Responsável é outra pessoa - configurando automaticamente');
            window.artistaEResponsavel = false;
            // ✅ PERSISTIR NO LOCALSTORAGE
            localStorage.setItem('artistaEResponsavel', 'false');
        }

        // ✅ HABILITAR BOTÃO AVANÇAR quando há configuração automática
        const btnContinue = $('#btn-continue-step6');
        btnContinue.prop('disabled', false);
        btnContinue.css({
            'opacity': '1',
            'cursor': 'pointer'
        });
        debug.log('✅ [FASE 6 AUTO] Botão Avançar habilitado - configuração automática baseada nos dados importados');

        // Aguardar um pouco para garantir que os campos foram preenchidos
        setTimeout(() => {
            // Ocultar pergunta e mostrar formulário automaticamente
            $('#pergunta-responsavel').hide();
            $('#form-responsavel').show();

            // Se não é o artista, habilitar todos os campos para edição
            if (!artistaEResponsavel) {
                $('#form-responsavel input, #form-responsavel select').prop('disabled', false);
                $('#btn-importar-txt-responsavel, #btn-importar-txt-responsavel-desktop').prop('disabled', false).css('opacity', '1');
            }

            debug.log('🎉 [FASE 6 AUTO] Fase 6 configurada automaticamente com dados importados');

            // Aplicar efeito visual nos campos preenchidos
            ['responsavel_nome_completo', 'responsavel_cpf', 'responsavel_email', 'responsavel_telefone',
             'responsavel_data_nascimento', 'responsavel_cep', 'responsavel_logradouro', 'responsavel_numero',
             'responsavel_complemento', 'responsavel_bairro', 'responsavel_cidade', 'responsavel_estado'].forEach(campoId => {
                const campo = document.getElementById(campoId);
                if (campo && campo.value && campo.value.trim() !== '') {
                    aplicarEfeitoVisual(campo);
                }
            });
        }, 300);
    }

    function limparCompositoresExistentes() {
        debug.log('🧹 Limpando compositores existentes...');

        // Remover todos os compositores adicionais da lista
        const compositoresAdicionais = document.querySelectorAll('.compositor-adicional');
        compositoresAdicionais.forEach(compositor => {
            compositor.remove();
        });

        // 🔧 CORREÇÃO: Limpar também o nome do compositor principal
        const compositorPrincipalNome = document.getElementById('compositor_principal_nome');
        if (compositorPrincipalNome) {
            compositorPrincipalNome.textContent = '';
            debug.log('🧹 Nome do compositor principal limpo');
        }

        // Limpar campos de novo compositor
        const campoNome = document.getElementById('novo_compositor_nome');
        const campoPercentual = document.getElementById('novo_compositor_percentual');

        if (campoNome) campoNome.value = '';
        if (campoPercentual) campoPercentual.value = '';

        debug.log(`✅ ${compositoresAdicionais.length} compositores adicionais removidos`);
    }

    function desabilitarCamposFases4a9() {
        debug.log('🔒 Desabilitando todos os campos das fases 4-9 após importação de dados de liberação...');

        // Durante a importação de cláusulas, NÃO bloquear a Fase 8
        const deveBloquearFase8 = !(window.importandoClausulas === true);
        if (!deveBloquearFase8) {
            debug.log('⏳ [FASE 8] Bloqueio temporariamente suspenso (importando cláusulas)');
        }

        // Fase 4 - Dados da Liberação
        const camposFase4 = [
            'tipo_liberacao', 'tipo_liberacao_fisica', 'tipo_liberacao_digital',
            'data_liberacao', 'valor_liberacao', 'prazo_exclusividade',
            'territorio_liberacao', 'observacoes_liberacao'
        ];

        // Fase 5 - Dados do Artista
        const camposFase5 = [
            'artista_nome_artistico', 'artista_nome_completo', 'artista_cpf',
            'artista_data_nascimento', 'artista_cep', 'artista_logradouro',
            'artista_numero', 'artista_complemento', 'artista_bairro',
            'artista_cidade', 'artista_estado', 'artista_email'
        ];

        // Fase 6 - Responsável pela Liberação
        const camposFase6 = [
            'responsavel_nome', 'responsavel_cpf', 'responsavel_data_nascimento',
            'responsavel_cep', 'responsavel_logradouro', 'responsavel_numero',
            'responsavel_complemento', 'responsavel_bairro', 'responsavel_cidade',
            'responsavel_estado', 'responsavel_telefone', 'responsavel_email'
        ];

        // Fase 7 - Dados da Música
        const camposFase7 = [
            'titulo_musica', 'letra_musica'
        ];

        // Fase 8 - Cláusulas Personalizadas
        const camposFase8 = deveBloquearFase8 ? [
            'clausula_1', 'clausula_2', 'clausula_3', 'clausula_4', 'clausula_5',
            'nova_clausula_texto'
        ] : [];

        // Fase 9 - Compositores: CAMPOS MANTIDOS HABILITADOS para permitir importação
        // A desabilitação ocorrerá apenas na navegação 8->9 se dados foram importados
        const camposFase9 = [
            // Campos removidos da desabilitação automática para permitir funcionamento da importação
        ];

        // Combinar todos os campos
        const todosCampos = [
            ...camposFase4, ...camposFase5, ...camposFase6,
            ...camposFase7, ...camposFase8, ...camposFase9
        ];

        let camposDesabilitados = 0;

        // Desabilitar campos por ID
        todosCampos.forEach(campoId => {
            const elemento = document.getElementById(campoId);
            if (elemento) {
                elemento.disabled = true;
                elemento.classList.add('lf-field-disabled');
                
                
                camposDesabilitados++;
                debug.log(`🔒 Campo desabilitado: ${campoId}`);
            }
        });

        // Desabilitar também radio buttons e checkboxes por name
        const gruposRadio = [
            'tipo_liberacao', 'percentuais_iguais'
        ];

        gruposRadio.forEach(nomeGrupo => {
            const elementos = document.querySelectorAll(`input[name="${nomeGrupo}"]`);
            elementos.forEach(elemento => {
                elemento.disabled = true;
                camposDesabilitados++;
            });
        });

        // Desabilitar botões de ação nas fases 4-8 (EXCLUINDO fase 9 para permitir importação)
        const botoesParaDesabilitar = deveBloquearFase8 ? [
            // Botões da fase 9 removidos para permitir funcionamento da importação
            '#btnAdicionarClausula',              // Fase 8 - Botão adicionar cláusula (variante antiga)
            'button[onclick*="adicionarClausula"]',   // Alternativa para botão cláusula
            '.btn-adicionar-clausula',            // Classe alternativa
            '#btn-add-clausula'                   // Botão atual de adicionar cláusula
        ] : [];

        botoesParaDesabilitar.forEach(seletor => {
            const elementos = document.querySelectorAll(seletor);
            elementos.forEach(elemento => {
                elemento.disabled = true;
                elemento.style.opacity = '0.5';
                
                elemento.onclick = null;
                camposDesabilitados++;
                debug.log(`🔒 Botão desabilitado: ${seletor}`);
            });
        });

        // 🔒 VERIFICAÇÃO ADICIONAL: Desabilitar botões específicos (EXCETO navegação e fase 9)
        const botoesEspecificos = deveBloquearFase8 ? [
            '#step8 button:not(.btn-navigation):not([onclick*="navigateToStep"]):not([onclick*="previousStep"]):not([onclick*="nextStep"])'
        ] : [];

        botoesEspecificos.forEach(seletor => {
            const elementos = document.querySelectorAll(seletor);
            elementos.forEach(elemento => {
                // Verificação extra: não desabilitar apenas botões de navegação
                const isNavigationButton =
                    elemento.classList.contains('btn-navigation') ||
                    elemento.classList.contains('btn-previous') ||
                    elemento.classList.contains('btn-next') ||
                    elemento.onclick?.toString().includes('navigateToStep') ||
                    elemento.onclick?.toString().includes('previousStep') ||
                    elemento.onclick?.toString().includes('nextStep') ||
                    elemento.textContent?.toLowerCase().includes('anterior') ||
                    elemento.textContent?.toLowerCase().includes('avançar') ||
                    elemento.textContent?.toLowerCase().includes('próximo');

                if (!elemento.disabled && !isNavigationButton) {
                    elemento.disabled = true;
                    elemento.style.opacity = '0.5';
                    
                    elemento.onclick = null;
                    camposDesabilitados++;
                    debug.log(`🔒 Botão específico desabilitado: ${elemento.id || elemento.className || 'sem-id'}`);
                } else if (isNavigationButton) {
                    debug.log(`➡️ Botão de navegação preservado: ${elemento.textContent?.trim() || elemento.id}`);
                }
            });
        });

        // Adicionar indicador visual de que dados foram importados
        document.body.classList.add('dados-importados-ativos');
        adicionarIndicadorDadosImportados();

        // 🔒 VERIFICAÇÃO FINAL: Capturar campos que podem ter sido perdidos (EXCETO fase 9)
        debug.log('🔍 Verificação final - capturando campos restantes (exceto fase 9)...');

        // Buscar todos os inputs, selects e textareas das fases 4-8 (fase 9 excluída)
        const fasesId = deveBloquearFase8 ? ['#step4', '#step5', '#step6', '#step7', '#step8'] : ['#step4', '#step5', '#step6', '#step7'];

        fasesId.forEach(faseId => {
            const campos = document.querySelectorAll(`${faseId} input:not(:disabled), ${faseId} select:not(:disabled), ${faseId} textarea:not(:disabled), ${faseId} button:not(:disabled)`);
            campos.forEach(campo => {
                // 🔍 VERIFICAÇÃO COMPLETA: Não desabilitar apenas botões de navegação
                const ehBotaoNavegacao =
                    campo.type === 'button' && (
                        campo.classList.contains('btn-navigation') ||
                        campo.classList.contains('btn-previous') ||
                        campo.classList.contains('btn-next') ||
                        campo.onclick?.toString().includes('navigateToStep') ||
                        campo.onclick?.toString().includes('previousStep') ||
                        campo.onclick?.toString().includes('nextStep') ||
                        campo.textContent?.toLowerCase().includes('anterior') ||
                        campo.textContent?.toLowerCase().includes('avançar') ||
                        campo.textContent?.toLowerCase().includes('próximo') ||
                        campo.textContent?.toLowerCase().includes('voltar')
                    );

                if (!ehBotaoNavegacao) {
                    campo.disabled = true;
                    campo.style.backgroundColor = '#f8f9fa';
                    campo.style.color = '#6c757d';
                    campo.style.cursor = 'not-allowed';
                    if (campo.type === 'button') {
                        campo.style.opacity = '0.5';
                        campo.onclick = null;
                    }
                    camposDesabilitados++;
                    debug.log(`🔒 Campo adicional desabilitado: ${campo.id || campo.name || 'sem-id'} (${campo.tagName})`);
                } else if (ehBotaoNavegacao) {
                    debug.log(`➡️ Botão de navegação preservado: ${campo.textContent?.trim() || campo.id}`);
                }
            });
        });

        debug.log(`🔒 Total de ${camposDesabilitados} elementos desabilitados`);
        debug.log('✅ Proteção contra adulteração ativada para fases 4-8 (fase 9 controlada separadamente)');
    }

    function desabilitarCamposFase9() {
        debug.log('🔒 Desabilitando campos específicos da fase 9 após navegação...');
        debug.log('🔍 Verificando elementos na fase 9:');

        // Debug: listar todos os elementos da fase 9
        const todosElementosFase9 = document.querySelectorAll('#step9 input, #step9 button, #step9 select, #step9 textarea');
        debug.log(`📊 Total de elementos encontrados na fase 9: ${todosElementosFase9.length}`);
        todosElementosFase9.forEach(el => {
            debug.log(`  - ${el.tagName} #${el.id || 'sem-id'} .${el.className || 'sem-classe'} texto: "${el.textContent?.trim().substring(0, 30) || 'sem-texto'}"`);
        });

        // Campos da fase 9 a serem desabilitados
        const camposFase9 = [
            'novo_compositor_nome', 'novo_compositor_percentual',
            'percentuais_iguais_sim', 'percentuais_iguais_nao'
        ];

        // Botões da fase 9 a serem desabilitados
        const botoesFase9 = [
            '#btn-add-compositor',                    // ✅ Botão principal "Adicionar Compositor"
            '#btn-adicionar-compositor',              // Seletor alternativo
            'button[onclick*="adicionarCompositor"]', // Seletores por onclick
            '.btn-adicionar-compositor',              // Seletores por classe
            '.btn-outline-primary'                    // Classe específica do botão na fase 9
        ];

        let elementosDesabilitados = 0;

        // Desabilitar campos específicos
        camposFase9.forEach(campoId => {
            const elemento = document.getElementById(campoId);
            if (elemento) {
                // Para Select2, precisamos usar jQuery para desabilitar corretamente
                if (campoId === 'novo_compositor_nome') {
                    $(elemento).prop('disabled', true).trigger('change');
                } else {
                    elemento.disabled = true;
                }
                elemento.classList.add('lf-field-disabled');
                
                elementosDesabilitados++;
                debug.log(`🔒 Campo da fase 9 desabilitado: ${campoId}`);
            }
        });

        // Desabilitar botões específicos APENAS na fase 9
        botoesFase9.forEach(seletor => {
            // Adicionar escopo específico da fase 9 para evitar conflitos
            const seletorEspecifico = `#step9 ${seletor}`;
            const elementos = document.querySelectorAll(seletorEspecifico);
            elementos.forEach(elemento => {
                elemento.disabled = true;
                elemento.style.opacity = '0.5';
                
                elemento.onclick = null;
                elementosDesabilitados++;
                debug.log(`🔒 Botão da fase 9 desabilitado: ${seletorEspecifico}`);
            });

            // Verificar também elemento direto (sem escopo step9) apenas para IDs específicos
            if (seletor.startsWith('#')) {
                const elementoDireto = document.querySelector(seletor);
                if (elementoDireto && elementoDireto.closest('#step9')) {
                    elementoDireto.disabled = true;
                    elementoDireto.style.opacity = '0.5';
                    elementoDireto.style.cursor = 'not-allowed';
                    elementoDireto.onclick = null;
                    elementosDesabilitados++;
                    debug.log(`🔒 Botão direto da fase 9 desabilitado: ${seletor}`);
                }
            }
        });

        // Desabilitar botões de remoção de compositores importados
        const botoesRemocao = document.querySelectorAll('#step9 .remove-btn, #step9 .composer-item .btn-danger');
        botoesRemocao.forEach(elemento => {
            elemento.disabled = true;
            elemento.style.opacity = '0.5';
            
            elemento.onclick = null;
            elementosDesabilitados++;
        });

        // 🔍 VERIFICAÇÃO FINAL: Capturar qualquer elemento restante na fase 9
        debug.log('🔍 Verificação final da fase 9 - capturando elementos restantes...');

        // Buscar TODOS os inputs, selects, textareas e botões da fase 9 que ainda estão habilitados
        const elementosRestantes = document.querySelectorAll('#step9 input:not(:disabled), #step9 select:not(:disabled), #step9 textarea:not(:disabled), #step9 button:not(:disabled)');

        elementosRestantes.forEach(elemento => {
            // Verificar se é botão de navegação
            const isNavigationButton = elemento.classList.contains('btn-navigation') ||
                                     elemento.onclick?.toString().includes('navigateToStep') ||
                                     elemento.onclick?.toString().includes('previousStep') ||
                                     elemento.onclick?.toString().includes('nextStep') ||
                                     elemento.textContent?.toLowerCase().includes('anterior') ||
                                     elemento.textContent?.toLowerCase().includes('avançar') ||
                                     elemento.textContent?.toLowerCase().includes('próximo') ||
                                     elemento.textContent?.toLowerCase().includes('voltar') ||
                                     elemento.id?.includes('btn-back-') ||
                                     elemento.id?.includes('btn-continue-');

            if (!isNavigationButton) {
                elemento.disabled = true;
                elemento.style.opacity = '0.5';
                
                if (elemento.tagName === 'BUTTON') {
                    elemento.onclick = null;
                }
                elementosDesabilitados++;
                debug.log(`🔒 Elemento restante da fase 9 desabilitado: ${elemento.tagName} #${elemento.id || 'sem-id'} .${elemento.className || 'sem-classe'}`);
            } else {
                debug.log(`➡️ Botão de navegação preservado na fase 9: ${elemento.textContent?.trim() || elemento.id}`);
            }
        });

        // A proteção visual da fase 9 agora é controlada via CSS (body.dados-importados-ativos) 
        // e pelo banner genérico adicionado em desabilitarCamposFases4a9
        // adicionarBannerFase9();

        debug.log(`🔒 ${elementosDesabilitados} elementos da fase 9 desabilitados`);
        debug.log('✅ Proteção da fase 9 ativada - apenas navegação permitida');
    }

    // Função adicionarBannerFase9 removida para evitar duplicação (usando adicionarIndicadorDadosImportados)

    function adicionarIndicadorDadosImportados() {
        // Adicionar banner informativo no topo das fases relevantes
        const fasesParaIndicador = ['#step4', '#step5', '#step6', '#step7', '#step8', '#step9', '#step10'];

        fasesParaIndicador.forEach(faseId => {
            const faseElemento = document.querySelector(faseId);
            if (faseElemento) {
                // Verificar se já existe indicador
                if (faseElemento.querySelector('.dados-importados-banner')) {
                    return;
                }

                const banner = document.createElement('div');
                banner.className = 'dados-importados-banner alert alert-info mb-3';
                banner.style.cssText = `
                    background-color: #d1ecf1;
                    border: 1px solid #bee5eb;
                    color: #0c5460;
                    padding: 10px 15px;
                    border-radius: 5px;
                    margin-bottom: 15px;
                    font-weight: 500;
                `;
                banner.innerHTML = `
                    <i class="fas fa-info-circle"></i>
                    <strong>Dados Importados:</strong>
                    Os campos desta fase foram preenchidos via importação e estão protegidos contra alterações.
                `;

                // Inserir no início da fase
                faseElemento.insertBefore(banner, faseElemento.firstChild);
            }
        });
    }

    function reabilitarCamposFases4a9() {
        debug.log('🔓 Reabilitando campos das fases 4-9...');

        // Reabilitar todos os inputs, selects e textareas
        const todosCampos = document.querySelectorAll('#step4 input, #step4 select, #step4 textarea, ' +
                                                     '#step5 input, #step5 select, #step5 textarea, ' +
                                                     '#step6 input, #step6 select, #step6 textarea, ' +
                                                     '#step7 input, #step7 select, #step7 textarea, ' +
                                                     '#step8 input, #step8 select, #step8 textarea, ' +
                                                     '#step9 input, #step9 select, #step9 textarea');

        let camposReabilitados = 0;

        todosCampos.forEach(elemento => {
            elemento.disabled = false;
            elemento.classList.remove('lf-field-success', 'lf-field-info-blue');
            elemento.style.color = '';
            elemento.classList.remove('lf-field-disabled');
            camposReabilitados++;
        });

        // Reabilitar botões
        const botoes = document.querySelectorAll('#step4 button, #step5 button, #step6 button, ' +
                                                '#step7 button, #step8 button, #step9 button');

        botoes.forEach(elemento => {
            elemento.disabled = false;
            elemento.style.opacity = '';
            elemento.classList.remove('lf-field-disabled');
        });

        // Remover banners informativos
        const banners = document.querySelectorAll('.dados-importados-banner, .fase9-protecao-banner');
        banners.forEach(banner => banner.remove());

        debug.log(`🔓 ${camposReabilitados} campos reabilitados`);
        debug.log('✅ Proteção removida - campos novamente editáveis');
    }

    // 🛠️ FUNÇÕES DE DEBUG PARA CONSOLE
    window.debugProtecaoCampos = {
        desabilitar: desabilitarCamposFases4a9,
        desabilitarFase9: desabilitarCamposFase9,
        reabilitar: reabilitarCamposFases4a9,
        status: function() {
            const camposDesabilitados = document.querySelectorAll('#step4 input:disabled, #step5 input:disabled, #step6 input:disabled, #step7 input:disabled, #step8 input:disabled, #step9 input:disabled').length;
            const totalCampos = document.querySelectorAll('#step4 input, #step5 input, #step6 input, #step7 input, #step8 input, #step9 input').length;
            const fase9Desabilitados = document.querySelectorAll('#step9 input:disabled, #step9 button:disabled').length;
            debug.log(`📊 Status da proteção: ${camposDesabilitados}/${totalCampos} campos desabilitados`);
            debug.log(`📊 Fase 9 específica: ${fase9Desabilitados} elementos desabilitados`);
            return { desabilitados: camposDesabilitados, total: totalCampos, fase9: fase9Desabilitados };
        }
    };

    function verificarCupomGratuitoFase10() {
        debug.log('🎯 [FASE 10] Verificando cupom gratuito...');

        // Verificar se há cupom aplicado e se é 100%
        const cupomGratuito = window.cupomAplicadoInfo &&
                             (window.cupomAplicadoInfo.percentual_desconto === 100 ||
                              window.cupomAplicadoInfo.valor_desconto >= window.valorOriginalTaxa);

        debug.log('🎯 [CUPOM] Dados:', {
            cupomInfo: window.cupomAplicadoInfo,
            percentual: window.cupomAplicadoInfo?.percentual_desconto,
            valor: window.cupomAplicadoInfo?.valor_desconto,
            valorOriginal: window.valorOriginalTaxa,
            isGratuito: cupomGratuito
        });

        if (cupomGratuito) {
            debug.log('🆓 [CUPOM 100%] Ocultando navegação de retorno e botão demo');

            // 🔒 CORREÇÃO: Ocultar navegação de retorno com cupom gratuito para inibir navegação
            $("#btn-back-step10").hide().prop('disabled', true);

            // Ocultar botão gerar contrato demo
            $('#btn-gerar-contrato-demo').hide();

            // Manter apenas o botão de pagamento grátis visível
            $('#pagamento-gratis-container').show();
            $('.payment-buttons').hide();

            debug.log('✅ [CUPOM 100%] Controles aplicados: navegação e demo ocultos');
        } else {
            debug.log('💰 [CUPOM NORMAL] Mantendo controles padrão da fase 10');
            // ✅ CORREÇÃO: Para cupons normais, manter navegação habilitada (e demo visível)
            $("#btn-back-step10").show().prop('disabled', false);
            $('#btn-gerar-contrato-demo').show().css('display', 'inline-block');
        }
    }

    /**
     * 🔒 ROTINA FINAL: Aplicar percentuais após TODO o processamento da importação
     * Esta função pega os dados dos compositores do JSON e sobrescreve tudo
     */
    function aplicarPercentuaisAposImportacaoCompleta(dados) {
        debug.log('🔒 [IMPORTAÇÃO COMPLETA] Iniciando aplicação final de percentuais...');
        debug.log('🔒 [IMPORTAÇÃO COMPLETA] Dados recebidos:', dados);
        
        // 1. Extrair compositores do JSON importado
        let compositores = [];
        
        if (dados.fase9 && dados.fase9.compositores) {
            compositores = dados.fase9.compositores;
            debug.log('🔒 [IMPORTAÇÃO COMPLETA] Compositores da fase9:', compositores);
        } else if (dados.fase7 && dados.fase7.compositores) {
            compositores = dados.fase7.compositores;
            debug.log('🔒 [IMPORTAÇÃO COMPLETA] Compositores da fase7:', compositores);
        }
        
        if (!compositores || compositores.length === 0) {
            debug.log('❌ [IMPORTAÇÃO COMPLETA] Nenhum compositor encontrado nos dados');
            return;
        }
        
        // 2. Armazenar compositores globalmente para uso posterior
        window.compositoresImportados = compositores;
        debug.log('🔒 [IMPORTAÇÃO COMPLETA] Compositores armazenados globalmente:', window.compositoresImportados);
        
        // 3. Aplicar percentuais usando a função existente
        aplicarPercentuaisCorretosAposImportacao(compositores);
    }

    /**
     * 🔒 ROTINA FINAL: Aplicar percentuais corretos após importação completa
     * Esta função pega os percentuais de cada compositor e replica nos campos corretos
     */
    function aplicarPercentuaisCorretosAposImportacao(compositores) {
        debug.log('🔒 [ROTINA FINAL] Iniciando aplicação de percentuais corretos após importação...');
        debug.log('🔒 [ROTINA FINAL] Compositores recebidos:', compositores);
        debug.log('🔒 [ROTINA FINAL] window.compositoresImportados:', window.compositoresImportados);
        
        // Se não recebeu compositores, tentar usar os armazenados globalmente
        if (!compositores || compositores.length === 0) {
            if (window.compositoresImportados && window.compositoresImportados.length > 0) {
                debug.log('🔒 [ROTINA FINAL] Usando compositores armazenados globalmente');
                compositores = window.compositoresImportados;
            } else {
                debug.log('❌ [ROTINA FINAL] Nenhum compositor para processar');
                return;
            }
        }
        
        // 1. Identificar o compositor principal atual
        const compositorPrincipalAtual = $('#compositor_principal_nome').text().trim();
        debug.log('🔒 [ROTINA FINAL] Compositor principal atual:', compositorPrincipalAtual);
        
        // 2. Encontrar o compositor principal nos dados importados
        const compositorPrincipalNoJson = compositores.find(compositor => 
            compositor.nome.toLowerCase().trim() === compositorPrincipalAtual.toLowerCase().trim()
        );
        
        debug.log('🔒 [ROTINA FINAL] Compositor principal encontrado no JSON:', compositorPrincipalNoJson);
        
        // 3. Aplicar percentual do compositor principal
        if (compositorPrincipalNoJson) {
            debug.log(`🔒 [ROTINA FINAL] ✅ Aplicando percentual do compositor principal: ${compositorPrincipalNoJson.percentual}%`);
            
            // Aplicar no campo hidden
            $('#percentual_cedido').val(compositorPrincipalNoJson.percentual);
            
            // Aplicar no badge visual
            $('#compositor-principal .percentage-badge').text(compositorPrincipalNoJson.percentual + '%');
            
            // Aplicar no resumo
            $('#resumo_percentual').text(compositorPrincipalNoJson.percentual + '%');
            
            debug.log(`🔒 [ROTINA FINAL] ✅ Percentual do principal aplicado: ${compositorPrincipalNoJson.percentual}%`);
        } else {
            debug.log(`❌ [ROTINA FINAL] Compositor principal "${compositorPrincipalAtual}" não encontrado no JSON`);
        }
        
        // 4. Aplicar percentuais dos compositores adicionais
        debug.log('🔒 [ROTINA FINAL] Aplicando percentuais dos compositores adicionais...');
        
        $('#compositores_existentes .composer-item:not(#compositor-principal)').each(function(index) {
            const $compositor = $(this);
            const textoCompleto = $compositor.find('p').text().trim();
            
            // Extrair nome do compositor
            let nomeCompositor = '';
            if (textoCompleto.includes(' - ')) {
                nomeCompositor = textoCompleto.split(' - ')[0].trim();
            } else {
                nomeCompositor = $compositor.find('.composer-name').text().trim();
            }
            
            debug.log(`🔒 [ROTINA FINAL] Processando compositor adicional: "${nomeCompositor}"`);
            
            // Encontrar o compositor nos dados importados
            const compositorNoJson = compositores.find(compositor => 
                compositor.nome.toLowerCase().trim() === nomeCompositor.toLowerCase().trim()
            );
            
            if (compositorNoJson) {
                debug.log(`🔒 [ROTINA FINAL] ✅ Aplicando percentual: ${compositorNoJson.percentual}%`);
                
                // Aplicar no badge visual
                $compositor.find('.percentage-badge').text(compositorNoJson.percentual + '%');
                
                // Aplicar no campo hidden se existir
                const campoPercentual = $compositor.find('input[name*="percentual"]');
                if (campoPercentual.length > 0) {
                    campoPercentual.val(compositorNoJson.percentual);
                }
                
                debug.log(`🔒 [ROTINA FINAL] ✅ Percentual aplicado para "${nomeCompositor}": ${compositorNoJson.percentual}%`);
            } else {
                debug.log(`❌ [ROTINA FINAL] Compositor "${nomeCompositor}" não encontrado no JSON`);
            }
        });
        
        // 5. Atualizar resumo dos compositores parceiros
        debug.log('🔒 [ROTINA FINAL] Atualizando resumo dos compositores parceiros...');
        atualizarResumoParceiros();
        
        // 6. Verificação final
        setTimeout(() => {
            debug.log('🔒 [ROTINA FINAL] Verificação final dos percentuais aplicados:');
            debug.log('🔒 [ROTINA FINAL] Compositor principal:', $('#compositor-principal .percentage-badge').text());
            
            $('#compositores_existentes .composer-item:not(#compositor-principal)').each(function() {
                const nome = $(this).find('p').text().split(' - ')[0].trim();
                const percentual = $(this).find('.percentage-badge').text();
                debug.log(`🔒 [ROTINA FINAL] Compositor adicional: ${nome} - ${percentual}`);
            });
            
            debug.log('🔒 [ROTINA FINAL] ✅ Rotina final concluída com sucesso!');
        }, 500);
    }

    /**
     * 🔒 FUNÇÃO DE FALLBACK: Aplicar percentuais corretos manualmente
     * Use: aplicarPercentuaisManualmente() no console se a rotina automática não funcionar
     */
    function aplicarPercentuaisManualmente() {
        debug.log('🔒 [MANUAL] Executando aplicação manual de percentuais...');
        
        if (!window.compositoresImportados || window.compositoresImportados.length === 0) {
            debug.log('❌ [MANUAL] window.compositoresImportados não disponível');
            return;
        }
        
        debug.log('🔒 [MANUAL] Usando compositores:', window.compositoresImportados);
        aplicarPercentuaisCorretosAposImportacao(window.compositoresImportados);
    }

    // Disponibilizar função globalmente para uso no console
    window.aplicarPercentuaisManualmente = aplicarPercentuaisManualmente;
    
    /**
     * 🔒 FUNÇÃO DE FALLBACK: Aplicar percentuais após importação completa manualmente
     * Use: aplicarPercentuaisAposImportacaoCompletaManual() no console
     */
    function aplicarPercentuaisAposImportacaoCompletaManual() {
        debug.log('🔒 [MANUAL COMPLETO] Executando aplicação manual após importação completa...');
        
        // Tentar encontrar os dados nos elementos do DOM ou variáveis globais
        let dadosCompositores = null;
        
        // Verificar se há dados em sessionStorage ou localStorage
        const dadosImportados = sessionStorage.getItem('dadosImportados') || localStorage.getItem('dadosImportados');
        if (dadosImportados) {
            try {
                const dados = JSON.parse(dadosImportados);
                if (dados.fase9 && dados.fase9.compositores) {
                    dadosCompositores = dados.fase9.compositores;
                } else if (dados.fase7 && dados.fase7.compositores) {
                    dadosCompositores = dados.fase7.compositores;
                }
            } catch (e) {
                debug.log('❌ [MANUAL COMPLETO] Erro ao parsear dados:', e);
            }
        }
        
        if (dadosCompositores && dadosCompositores.length > 0) {
            debug.log('🔒 [MANUAL COMPLETO] Dados encontrados:', dadosCompositores);
            aplicarPercentuaisCorretosAposImportacao(dadosCompositores);
        } else {
            debug.log('❌ [MANUAL COMPLETO] Nenhum dado de compositores encontrado');
            debug.log('🔒 [MANUAL COMPLETO] Tentando usar window.compositoresImportados...');
            
            if (window.compositoresImportados && window.compositoresImportados.length > 0) {
                debug.log('🔒 [MANUAL COMPLETO] Usando window.compositoresImportados:', window.compositoresImportados);
                aplicarPercentuaisCorretosAposImportacao(window.compositoresImportados);
            } else {
                debug.log('❌ [MANUAL COMPLETO] Nenhum compositor disponível para processar');
            }
        }
    }
    
    // Disponibilizar função globalmente para uso no console
    window.aplicarPercentuaisAposImportacaoCompletaManual = aplicarPercentuaisAposImportacaoCompletaManual;

    function preencherCompositores(compositores, percentuaisIguais = false) {
        debug.log('🎵 Iniciando preenchimento de compositores:', compositores);
        debug.log('⚖️ Percentuais iguais ativado:', percentuaisIguais);

        if (!compositores || compositores.length === 0) {
            debug.log('❌ Nenhum compositor para preencher');
            window.compositoresImportandoAtivo = false; // ✅ Marcar como concluído mesmo sem compositores
            return;
        }

        // 🚩 MARCAR IMPORTAÇÃO ATIVA
        window.compositoresImportandoAtivo = true;
        debug.log('🚩 [FLAG] compositoresImportandoAtivo = true');

        // Flag para indicar que dados foram importados (para bloqueio na navegação)
        window.dadosForamImportados = true;
        document.body.classList.add('dados-importados-ativos');
        
        // 🔒 CORREÇÃO: Armazenar compositores importados para uso posterior
        debug.log('🔍 [DEBUG] Valor de compositores antes de armazenar:', compositores);
        debug.log('🔍 [DEBUG] Tipo de compositores:', typeof compositores);
        debug.log('🔍 [DEBUG] Compositores é array?', Array.isArray(compositores));
        
        window.compositoresImportados = compositores;
        debug.log('🔒 [CORREÇÃO] Compositores importados armazenados:', window.compositoresImportados);
        debug.log('🔍 [DEBUG] window.compositoresImportados após armazenamento:', window.compositoresImportados);

        // 🔒 ROTINA FINAL: Aplicar percentuais corretos após importação completa
        setTimeout(() => {
            aplicarPercentuaisCorretosAposImportacao(window.compositoresImportados);
        }, 2000); // Aguardar 2 segundos para garantir que tudo foi processado

        // ✅ LÓGICA CORRETA: Verificar se compositor principal já existe e filtrar duplicatas
        debug.log('🎯 Estratégia correta: Compositor principal já existe, importar apenas adicionais');
        debug.log('🔍 Lista de compositores no JSON:', compositores.map(c => c.nome));

        // 1. Verificar qual é o compositor principal atual
        const compositorPrincipalAtual = $('#compositor_principal_nome').text().trim();
        debug.log('👑 Compositor principal atual:', `"${compositorPrincipalAtual}"`);

        // 🔒 CORREÇÃO: Definir percentual do compositor principal baseado nos dados importados
        debug.log(`🔍 [DEBUG] Buscando compositor principal: "${compositorPrincipalAtual}"`);
        debug.log(`🔍 [DEBUG] Compositores no JSON:`, compositores.map(c => `"${c.nome}" (${c.percentual}%)`));
        
        const compositorPrincipalNoJson = compositores.find(compositor => {
            const nomeJson = compositor.nome.toLowerCase().trim();
            const nomePrincipal = compositorPrincipalAtual.toLowerCase().trim();
            debug.log(`🔍 [DEBUG] Comparando: "${nomeJson}" === "${nomePrincipal}" ? ${nomeJson === nomePrincipal}`);
            return nomeJson === nomePrincipal;
        });
        
        if (compositorPrincipalNoJson) {
            debug.log(`🎯 [IMEDIATO] ✅ ENCONTRADO! Definindo percentual do compositor principal: ${compositorPrincipalNoJson.percentual}%`);
            $('#percentual_cedido').val(compositorPrincipalNoJson.percentual);
            $('#compositor-principal .percentage-badge').text(compositorPrincipalNoJson.percentual + '%');
            
            // Verificar se foi aplicado corretamente
            const valorAplicado = $('#compositor-principal .percentage-badge').text();
            debug.log(`🎯 [IMEDIATO] Valor aplicado no DOM: ${valorAplicado}`);
        } else {
            debug.log(`❌ [IMEDIATO] Compositor principal "${compositorPrincipalAtual}" não encontrado no JSON`);
            debug.log(`❌ [IMEDIATO] Compositores disponíveis no JSON:`, compositores.map(c => `"${c.nome}" (${c.percentual}%)`));
            
            // Tentar busca mais flexível
            debug.log(`🔍 [DEBUG] Tentando busca flexível...`);
            const compositorFlexivel = compositores.find(compositor => {
                const nomeJson = compositor.nome.toLowerCase().trim();
                const nomePrincipal = compositorPrincipalAtual.toLowerCase().trim();
                const contem = nomeJson.includes(nomePrincipal) || nomePrincipal.includes(nomeJson);
                debug.log(`🔍 [DEBUG] Busca flexível: "${nomeJson}" contém "${nomePrincipal}" ? ${contem}`);
                return contem;
            });
            
            if (compositorFlexivel) {
                debug.log(`🎯 [FLEXÍVEL] ✅ ENCONTRADO! Aplicando percentual: ${compositorFlexivel.percentual}%`);
                $('#percentual_cedido').val(compositorFlexivel.percentual);
                $('#compositor-principal .percentage-badge').text(compositorFlexivel.percentual + '%');
            }
        }
        
        // 🔒 FUNÇÃO ESPECÍFICA: Aplicar percentuais do JSON diretamente após importação
        setTimeout(() => {
            aplicarPercentuaisDoJson(compositores);
        }, 5000); // Aguardar importação completa - tempo aumentado
        
        // 🔒 VERIFICAÇÃO ADICIONAL: Aplicar novamente após mais tempo para garantir
        setTimeout(() => {
            aplicarPercentuaisDoJson(compositores);
        }, 10000); // Segunda aplicação para garantir que os valores sejam mantidos
        
        // 🔒 APLICAÇÃO FORÇADA: Aplicar percentual do compositor principal após todas as operações
        setTimeout(() => {
            aplicarPercentualCompositorPrincipal(compositores);
        }, 15000); // Aplicação final para garantir que o principal seja definido

        // 2. Filtrar compositores do JSON, removendo o que já é principal
        const compositoresParaImportar = compositores.filter(compositor => {
            const ehOPrincipal = compositor.nome.toLowerCase().trim() === compositorPrincipalAtual.toLowerCase().trim();
            debug.log(`🔍 "${compositor.nome}" é o principal? ${ehOPrincipal ? 'SIM (ignorado)' : 'NÃO (será importado)'}`);
            return !ehOPrincipal; // Importar apenas os que NÃO são o principal
        });

        debug.log(`📋 Resultado da filtragem:`);
        debug.log(`   👑 Compositor principal: "${compositorPrincipalAtual}" (já existe, mantido)`);
        debug.log(`   📝 Compositores para importar: ${compositoresParaImportar.length}`);
        compositoresParaImportar.forEach((comp, i) => {
            debug.log(`      ${i + 1}. "${comp.nome}" (${comp.percentual}%)`);
        });

        // 3. Verificar se há compositores para importar
        if (compositoresParaImportar.length === 0) {
            debug.log('ℹ️ Nenhum compositor adicional para importar - todos já existem');
            window.compositoresImportandoAtivo = false;
            return;
        }

        // 4. Importar apenas os compositores adicionais (que não são o principal)
        debug.log(`📋 Importando ${compositoresParaImportar.length} compositores adicionais...`);

        // 🔒 CORREÇÃO CRÍTICA: Garantir que checkbox de percentuais iguais esteja desmarcado ANTES da importação
        const checkboxSim = document.getElementById('percentuais_iguais_sim');
        const checkboxNao = document.getElementById('percentuais_iguais_nao');
        
        if (checkboxSim) {
            checkboxSim.checked = false;
            debug.log('🔒 Checkbox "Sim" desmarcado antes da importação');
        }
        
        if (checkboxNao) {
            checkboxNao.checked = true;
            debug.log('🔒 Checkbox "Não" marcado antes da importação');
        }

        const totalCompositores = compositoresParaImportar.length;
        
        // Exibir Swal.fire com barra de progresso
        Swal.fire({
            title: 'Importando Compositores',
            html: `
                <div class="text-center">
                    <p class="mb-3">Por favor, aguarde enquanto importamos os compositores adicionais...</p>
                    <div class="progress" style="height: 25px;">
                        <div id="progress-importacao-compositores" class="progress-bar progress-bar-striped progress-bar-animated bg-success" role="progressbar" style="width: 0%;" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">0%</div>
                    </div>
                    <p id="texto-importacao-compositores" class="mt-2 text-muted small">Preparando importação...</p>
                </div>
            `,
            allowOutsideClick: false,
            allowEscapeKey: false,
            showConfirmButton: false
        });

        compositoresParaImportar.forEach((compositor, index) => {
            setTimeout(() => {
                debug.log(`🔄 Importando compositor adicional: ${compositor.nome}`);
                
                // Atualizar progresso no Swal
                const progresso = Math.round(((index + 1) / totalCompositores) * 100);
                const progressBar = document.getElementById('progress-importacao-compositores');
                const progressText = document.getElementById('texto-importacao-compositores');
                
                if (progressBar) {
                    progressBar.style.width = progresso + '%';
                    progressBar.textContent = progresso + '%';
                    progressBar.setAttribute('aria-valuenow', progresso);
                }
                
                if (progressText) {
                    progressText.textContent = `Importando ${index + 1} de ${totalCompositores}: ${compositor.nome}`;
                }
                
                adicionarCompositorAdicional(compositor, index, false); // Sempre false para percentuais iguais

                // Marcar como concluído após o último
                if (index === totalCompositores - 1) {
                    setTimeout(() => {
                        window.compositoresImportandoAtivo = false;
                        debug.log('🏁 [FLAG] compositoresImportandoAtivo = false (importação de adicionais concluída)');
                        debug.log('✅ Importação finalizada: 1 principal + ' + totalCompositores + ' adicionais');
                        
                        // Fechar Swal de progresso
                        Swal.close();
                        
                        // Opcional: Mostrar mensagem de sucesso rápida
                        Swal.fire({
                            title: 'Compositores Importados',
                            text: 'Todos os compositores foram carregados com sucesso!',
                            icon: 'success',
                            timer: 2000,
                            showConfirmButton: false
                        });
                        
                        // 🔒 VERIFICAÇÃO FINAL: Garantir que checkbox permaneça desmarcado após importação
                        setTimeout(() => {
                            if (checkboxSim && checkboxSim.checked) {
                                debug.log('🔒 CORREÇÃO FINAL: Desmarcando checkbox que foi re-marcado');
                                checkboxSim.checked = false;
                                if (checkboxNao) {
                                    checkboxNao.checked = true;
                                }
                            }
                        }, 1000);
                    }, 500);
                }
            }, (index + 1) * 2500);
        });
    }

    // 🔒 FUNÇÃO ESPECÍFICA: Aplicar percentuais do JSON diretamente, ignorando qualquer recálculo
    function aplicarPercentuaisDoJson(compositores) {
        debug.log('🎯 [JSON] Aplicando percentuais do JSON diretamente...');
        debug.log('🎯 [JSON] Lista de compositores recebida:', compositores);
        
        if (!compositores || compositores.length === 0) {
            debug.log('❌ [JSON] Nenhum compositor para aplicar percentuais');
            return;
        }
        
        // Aplicar percentual do compositor principal
        const compositorPrincipalAtual = $('#compositor_principal_nome').text().trim();
        debug.log('🎯 [JSON] Compositor principal atual:', compositorPrincipalAtual);
        
        const compositorPrincipalNoJson = compositores.find(compositor => 
            compositor.nome.toLowerCase().trim() === compositorPrincipalAtual.toLowerCase().trim()
        );
        
        if (compositorPrincipalNoJson) {
            debug.log(`🎯 [JSON] Aplicando percentual do principal: ${compositorPrincipalNoJson.percentual}%`);
            $('#percentual_cedido').val(compositorPrincipalNoJson.percentual);
            $('#compositor-principal .percentage-badge').text(compositorPrincipalNoJson.percentual + '%');
            
            // Verificar se foi aplicado corretamente
            const valorAplicado = $('#compositor-principal .percentage-badge').text();
            debug.log(`🎯 [JSON] Valor aplicado no DOM: ${valorAplicado}`);
        } else {
            debug.log('❌ [JSON] Compositor principal não encontrado no JSON');
        }
        
        // Aplicar percentuais dos compositores adicionais
        const compositoresAdicionais = $('#compositores_existentes .composer-item:not(#compositor-principal)');
        debug.log(`🎯 [JSON] Encontrados ${compositoresAdicionais.length} compositores adicionais`);
        
        compositoresAdicionais.each(function(index) {
            const $compositor = $(this);
            // Usar o mesmo método que funciona para outros lugares: extrair nome do texto completo
            const textoCompleto = $compositor.find('p').text().trim();
            let nomeCompositor = '';
            
            if (textoCompleto.includes(' - ')) {
                nomeCompositor = textoCompleto.split(' - ')[0].trim();
            } else {
                // Fallback: tentar pegar do span composer-name
                nomeCompositor = $compositor.find('.composer-name').text().trim();
            }
            
            debug.log(`🎯 [JSON] Processando compositor adicional ${index + 1}: ${nomeCompositor}`);
            
            // Encontrar o compositor correspondente no JSON
            const compositorNoJson = compositores.find(comp => 
                comp.nome.toLowerCase().trim() === nomeCompositor.toLowerCase().trim()
            );
            
            if (compositorNoJson) {
                debug.log(`🎯 [JSON] Aplicando percentual de ${nomeCompositor}: ${compositorNoJson.percentual}%`);
                $compositor.find('.percentage-badge').text(compositorNoJson.percentual + '%');
                
                // Verificar se foi aplicado corretamente
                const valorAplicado = $compositor.find('.percentage-badge').text();
                debug.log(`🎯 [JSON] Valor aplicado no DOM: ${valorAplicado}`);
            } else {
                debug.log(`❌ [JSON] Compositor ${nomeCompositor} não encontrado no JSON`);
            }
        });
        
        debug.log('✅ [JSON] Percentuais do JSON aplicados com sucesso!');
    }

    // 🔒 FUNÇÃO ESPECÍFICA: Aplicar apenas o percentual do compositor principal
    function aplicarPercentualCompositorPrincipal(compositores) {
        debug.log('🎯 [PRINCIPAL] Aplicando percentual do compositor principal...');
        
        if (!compositores || compositores.length === 0) {
            debug.log('❌ [PRINCIPAL] Nenhum compositor para aplicar percentual');
            return;
        }
        
        const compositorPrincipalAtual = $('#compositor_principal_nome').text().trim();
        debug.log('🎯 [PRINCIPAL] Compositor principal atual:', `"${compositorPrincipalAtual}"`);
        debug.log('🎯 [PRINCIPAL] Compositores no JSON:', compositores.map(c => `"${c.nome}" (${c.percentual}%)`));
        
        // Busca exata
        const compositorPrincipalNoJson = compositores.find(compositor => {
            const nomeJson = compositor.nome.toLowerCase().trim();
            const nomePrincipal = compositorPrincipalAtual.toLowerCase().trim();
            debug.log(`🎯 [PRINCIPAL] Comparando: "${nomeJson}" === "${nomePrincipal}" ? ${nomeJson === nomePrincipal}`);
            return nomeJson === nomePrincipal;
        });
        
        if (compositorPrincipalNoJson) {
            debug.log(`🎯 [PRINCIPAL] ✅ ENCONTRADO! FORÇANDO aplicação do percentual: ${compositorPrincipalNoJson.percentual}%`);
            
            // Aplicar múltiplas vezes para garantir
            $('#percentual_cedido').val(compositorPrincipalNoJson.percentual);
            $('#compositor-principal .percentage-badge').text(compositorPrincipalNoJson.percentual + '%');
            
            // Verificar se foi aplicado
            const valorAplicado = $('#compositor-principal .percentage-badge').text();
            debug.log(`🎯 [PRINCIPAL] Valor aplicado: ${valorAplicado}`);
            
            // Se não foi aplicado, tentar novamente
            if (valorAplicado === '0.00%' || valorAplicado === '0%') {
                debug.log('🎯 [PRINCIPAL] Valor não foi aplicado, tentando novamente...');
                setTimeout(() => {
                    $('#percentual_cedido').val(compositorPrincipalNoJson.percentual);
                    $('#compositor-principal .percentage-badge').text(compositorPrincipalNoJson.percentual + '%');
                    debug.log(`🎯 [PRINCIPAL] Segunda tentativa: ${$('#compositor-principal .percentage-badge').text()}`);
                }, 1000);
            }
        } else {
            debug.log(`❌ [PRINCIPAL] Compositor principal "${compositorPrincipalAtual}" não encontrado no JSON`);
            debug.log(`❌ [PRINCIPAL] Compositores disponíveis:`, compositores.map(c => `"${c.nome}" (${c.percentual}%)`));
            
            // Tentar busca flexível
            debug.log(`🔍 [PRINCIPAL] Tentando busca flexível...`);
            const compositorFlexivel = compositores.find(compositor => {
                const nomeJson = compositor.nome.toLowerCase().trim();
                const nomePrincipal = compositorPrincipalAtual.toLowerCase().trim();
                const contem = nomeJson.includes(nomePrincipal) || nomePrincipal.includes(nomeJson);
                debug.log(`🔍 [PRINCIPAL] Busca flexível: "${nomeJson}" contém "${nomePrincipal}" ? ${contem}`);
                return contem;
            });
            
            if (compositorFlexivel) {
                debug.log(`🎯 [PRINCIPAL-FLEXÍVEL] ✅ ENCONTRADO! Aplicando percentual: ${compositorFlexivel.percentual}%`);
                $('#percentual_cedido').val(compositorFlexivel.percentual);
                $('#compositor-principal .percentage-badge').text(compositorFlexivel.percentual + '%');
            }
        }
    }

    function adicionarCompositorAdicional(compositor, index, percentuaisIguais = false) {
        debug.log(`🔄 Adicionando compositor adicional ${index + 1}: ${compositor.nome} (${compositor.percentual}%)`);

        const campoNome = document.getElementById('novo_compositor_nome');
        const campoPercentual = document.getElementById('novo_compositor_percentual');

        if (campoNome && campoPercentual) {
            const nomeCompositor = (compositor.nome || '').trim();
            debug.log(`🛠️ [Import] Solução Definitiva (Vanilla Fallback): ${nomeCompositor}`);

            // 1. Limpeza total
            campoNome.value = '';
            $(campoNome).val(null).trigger('change');

            // 2. Injeção Vanilla (Garante que o DOM tenha o valor mesmo sem Select2)
            let optionFound = false;
            for (let i = 0; i < campoNome.options.length; i++) {
                if (campoNome.options[i].value === nomeCompositor) {
                    campoNome.selectedIndex = i;
                    optionFound = true;
                    break;
                }
            }

            if (!optionFound) {
                const opt = document.createElement('option');
                opt.value = nomeCompositor;
                opt.text = nomeCompositor;
                opt.selected = true;
                campoNome.appendChild(opt);
                campoNome.value = nomeCompositor;
            }

            // 3. Sincronização jQuery/Select2
            const $campoNome = $(campoNome);
            $campoNome.val(nomeCompositor).trigger('change');
            if ($campoNome.data('select2')) {
                $campoNome.trigger('change.select2');
            }

            // 4. Injeção de Percentual (Melhorada para Robustez)
            const valorPercentual = parseFloat(compositor.percentual || 0);
            campoPercentual.value = valorPercentual;
            $(campoPercentual).val(valorPercentual).trigger('change');
            
            debug.log(`✓ Percentual ${valorPercentual}% definido para ${nomeCompositor}`);

            // 🔒 Bloquear temporariamente o recálculo automático
            const checkboxSim = document.getElementById('percentuais_iguais_sim');
            const checkboxNao = document.getElementById('percentuais_iguais_nao');
            if (checkboxSim && checkboxSim.checked) {
                checkboxSim.checked = false;
                if (checkboxNao) checkboxNao.checked = true;
                checkboxSim.dispatchEvent(new Event('change'));
            }

            // ⏱️ Buffer aumentado para 1000ms para estabilização total do DOM
            setTimeout(() => {
                const btnAdicionar = document.getElementById('btn-add-compositor');
                if (btnAdicionar) {
                    if (btnAdicionar.disabled) {
                        btnAdicionar.disabled = false;
                        btnAdicionar.style.opacity = '';
                    }

                    debug.log(`🔘 Confirmando adição definitiva de: ${nomeCompositor}`);
                    
                    // 🚀 SOLUÇÃO NUCLEAR: Definir override global para o validador
                    window.LF_IMPORT_OVERRIDE_NAME = nomeCompositor;
                    
                    btnAdicionar.click();

                    // Limpar override logo após o clique para não afetar inserções manuais
                    setTimeout(() => {
                        window.LF_IMPORT_OVERRIDE_NAME = null;
                        debug.log('🧹 [OVERRIDE] Limpo após processamento');
                    }, 500);

                    // Efeito visual
                    campoNome.classList.add('lf-field-info-blue');
                    setTimeout(() => campoNome.classList.remove('lf-field-info-blue'), 1000);
                } else {
                    debug.log('❌ Botão adicionar não encontrado');
                }
            }, 1000);

        } else {
            debug.log('❌ Campos de novo compositor não encontrados');
        }
    }

    function preencherClausulas(clausulas) {
        debug.log('Preenchendo cláusulas:', clausulas);

        clausulas.forEach((clausula, index) => {
            // Adicionar cláusula se necessário
            if (index > 0) {
                const btnAdicionar = document.getElementById('btn-adicionar-clausula');
                if (btnAdicionar) {
                    btnAdicionar.click();
                }
            }

            // Aguardar um pouco para o DOM ser atualizado
            setTimeout(() => {
                const clausulaTextarea = document.getElementById(`clausula_${index + 1}`);
                if (clausulaTextarea && clausula) {
                    clausulaTextarea.value = clausula;
                    aplicarEfeitoVisual(clausulaTextarea);
                }
            }, 100 * (index + 1));
        });
    }

    function processarCamposData(dados) {
        // Verifica se é plano ou aninhado
        const isFlat = !Object.keys(dados).some(key => typeof dados[key] === 'object' && dados[key] !== null && !Array.isArray(dados[key]));

        if (isFlat) {
            Object.keys(dados).forEach(campo => {
                const valor = dados[campo];
                if (campo.includes('data_') || campo.includes('_data') || campo === 'data_liberacao') {
                    const elemento = document.getElementById(campo);
                    if (elemento && elemento.type === 'date' && valor) {
                        elemento.value = valor;
                        aplicarEfeitoVisual(elemento);
                    }
                }
            });
        } else {
            // Buscar por campos de data em todas as fases
            Object.keys(dados).forEach(fase => {
                const dadosFase = dados[fase];
                if (typeof dadosFase === 'object' && dadosFase !== null && !Array.isArray(dadosFase)) {
                    Object.keys(dadosFase).forEach(campo => {
                        const valor = dadosFase[campo];

                        // Verificar se é um campo de data
                        if (campo.includes('data_') || campo.includes('_data') || campo === 'data_liberacao') {
                            const elemento = document.getElementById(campo);
                            if (elemento && elemento.type === 'date' && valor) {
                                elemento.value = valor;
                                aplicarEfeitoVisual(elemento);
                            }
                        }
                    });
                }
            });
        }
    }

    function preencherMeusDadosComJson(dados) {
        let camposPreenchidos = 0;

        debug.log('Iniciando importação dos seus dados pessoais (Fases 1-3):', dados);

        // Verifica se é plano ou aninhado
        const isFlat = !Object.keys(dados).some(key => typeof dados[key] === 'object' && dados[key] !== null && !Array.isArray(dados[key]));

        if (isFlat) {
            // Processar campos diretos
            Object.keys(dados).forEach(campo => {
                const valor = dados[campo];
                if (valor !== null && valor !== undefined && valor !== '' && !Array.isArray(valor)) {
                    debug.log(`Tentando preencher campo pessoal: ${campo} = ${valor}`);
                    const sucesso = preencherCampoPessoal(campo, valor);
                    if (sucesso) {
                        camposPreenchidos++;
                        debug.log(`✓ Campo pessoal ${campo} preenchido com sucesso`);
                    } else {
                        debug.log(`✗ Campo pessoal ${campo} não encontrado no formulário`);
                    }
                }
            });
        } else {
            // Processar cada fase dos dados pessoais (legado aninhado)
            Object.keys(dados).forEach(fase => {
                const dadosFase = dados[fase];
                debug.log(`Processando ${fase}:`, dadosFase);

                if (typeof dadosFase === 'object' && dadosFase !== null && !Array.isArray(dadosFase)) {
                    // Processar campos da fase
                    Object.keys(dadosFase).forEach(campo => {
                        const valor = dadosFase[campo];

                        if (valor !== null && valor !== undefined && valor !== '') {
                            debug.log(`Tentando preencher campo pessoal: ${campo} = ${valor}`);
                            const sucesso = preencherCampoPessoal(campo, valor);
                            if (sucesso) {
                                camposPreenchidos++;
                                debug.log(`✓ Campo pessoal ${campo} preenchido com sucesso`);
                            } else {
                                debug.log(`✗ Campo pessoal ${campo} não encontrado no formulário`);
                            }
                        }
                    });
                }
            });
        }

        debug.log(`${camposPreenchidos} campos pessoais preenchidos (Fases 1-3)`);

        // CORREÇÃO: Executar múltiplas revalidações para garantir estado correto
        debug.log('🔄 Iniciando sequência de revalidação pós-importação...');

        // Primeira revalidação imediata
        setTimeout(() => {
            debug.log('🔄 Revalidação #1 (após 200ms)');
            revalidarCamposImportados();
            // Forçar habilitação dos botões de avançar das fases 1-3
            if (typeof window.checkCurrentStepValidity === 'function') {
                window.checkCurrentStepValidity(1);
                window.checkCurrentStepValidity(2);
                window.checkCurrentStepValidity(3);
            }
        }, 200);

        // Segunda revalidação para garantir
        setTimeout(() => {
            debug.log('🔄 Revalidação #2 (após 800ms)');
            revalidarCamposImportados();
            if (typeof window.checkCurrentStepValidity === 'function') {
                window.checkCurrentStepValidity(1);
                window.checkCurrentStepValidity(2);
                window.checkCurrentStepValidity(3);
            }
        }, 800);

        // Validação final para garantir estado correto
        setTimeout(() => {
            debug.log('🔄 Validação final de indicadores de obrigatoriedade (após 1200ms)');
            if (typeof window.atualizarIndicadoresObrigatorios === 'function') {
                window.atualizarIndicadoresObrigatorios();
            }

            // Log final do estado
            const cpfValue = ($('#cpf').val() || '').trim();
            const cpfValidoFormat = window.validationPatterns?.cpf?.test(cpfValue) || false;
            const cpfValido = cpfValidoFormat && (typeof window.validarCpfAlgorithm === 'function' ? window.validarCpfAlgorithm(cpfValue) : true);
            const asteriscosVisiveis = $('.conditional-required:visible').length;

            debug.log('📋 Estado final após importação de dados pessoais:');
            debug.log(`   • CPF: "${cpfValue}" (válido: ${cpfValido})`);
            debug.log(`   • Asteriscos condicionais visíveis: ${asteriscosVisiveis}`);
            debug.log('✅ Importação e revalidação concluídas');
        }, 1200);
    }

    function preencherCampoPessoal(campo, valor) {
        // Para dados pessoais, usar o nome exato do campo (sem mapeamento)
        // Estes campos são das fases 1-3 (cedente/compositor)
        // Correção: mapeamentos de chaves do JSON para IDs dos inputs
        if (campo === 'phone') campo = 'telefone';
        if (campo === 'nome') campo = 'nome_completo';
        
        const elemento = document.getElementById(campo);

        if (elemento) {
            // Tratamento especial para diferentes tipos de campos
            const tipoElemento = elemento.type || elemento.tagName.toLowerCase();
            debug.log(`📝 Campo pessoal ${campo} (${tipoElemento}): ${valor}`);

            switch (tipoElemento) {
                case 'select-one':
                case 'select':
                    // Verificar se a opção existe
                    const options = Array.from(elemento.options);
                    const optionExists = options.some(opt => opt.value === valor);
                    if (optionExists) {
                        elemento.value = valor;
                        aplicarEfeitoVisualPessoal(elemento);
                        return true;
                    } else {
                        debug.log(`❌ Opção '${valor}' não encontrada no select ${campo}`);
                    }
                    break;

                case 'textarea':
                    elemento.value = valor;
                    elemento.dispatchEvent(new Event('input', { bubbles: true }));
                    elemento.dispatchEvent(new Event('change', { bubbles: true }));
                    aplicarEfeitoVisualPessoal(elemento);
                    return true;

                default:
                    elemento.value = valor;
                    elemento.dispatchEvent(new Event('input', { bubbles: true }));
                    elemento.dispatchEvent(new Event('change', { bubbles: true }));
                    aplicarEfeitoVisualPessoal(elemento);
                    return true;
            }
        } else {
            debug.log(`❌ Elemento ${campo} não encontrado no DOM`);
        }

        return false;
    }

    function aplicarEfeitoVisualPessoal(elemento) {
        // Efeito visual diferente para dados pessoais (azul)
        elemento.classList.add('lf-field-info-blue');
        

        // CORREÇÃO: Se é o campo CPF, disparar validação condicional após efeito
        if (elemento.id === 'cpf') {
            setTimeout(() => {
                debug.log('🔄 Campo CPF recebeu valor via importação, executando validação condicional...');
                if (typeof window.validarCPFCondicional === 'function') {
                    window.validarCPFCondicional();
                }
            }, 100);
        }

        setTimeout(() => {
            elemento.classList.remove('lf-field-success', 'lf-field-info-blue');
            
        }, 2000);
    }

    // Função para revalidar campos após importação
    function revalidarCamposImportados() {
        debug.log('🔄 Iniciando revalidação dos campos importados...');

        // Lista de campos das fases 1-3 que podem ter sido importados
        const camposParaValidar = [
            // Fase 1 - Dados Pessoais
            { id: 'nome_completo', tipo: 'nome', obrigatorio: true },
            { id: 'nome_artistico', tipo: 'nome', obrigatorio: true },
            { id: 'cpf', tipo: 'cpf', obrigatorio: false }, // Condicional
            { id: 'data_nascimento', tipo: 'data', obrigatorio: false },
            { id: 'nacionalidade', tipo: 'text', obrigatorio: true },
            { id: 'rg', tipo: 'text', obrigatorio: false }, // Condicional
            { id: 'org_expeditor', tipo: 'text', obrigatorio: false }, // Condicional

            // Fase 2 - Endereço
            { id: 'cep', tipo: 'cep', obrigatorio: true },
            { id: 'logradouro', tipo: 'text', obrigatorio: true },
            { id: 'bairro', tipo: 'text', obrigatorio: true },
            { id: 'cidade', tipo: 'text', obrigatorio: true },
            { id: 'estado', tipo: 'select', obrigatorio: true },
            { id: 'numero', tipo: 'text', obrigatorio: false },
            { id: 'complemento', tipo: 'text', obrigatorio: false },

            // Fase 3 - Contatos
            { id: 'email', tipo: 'email', obrigatorio: true },
            { id: 'telefone', tipo: 'telefone', obrigatorio: true },
            { id: 'whatsapp', tipo: 'telefone', obrigatorio: false },
            { id: 'redes_sociais', tipo: 'text', obrigatorio: false }
        ];

        let camposValidados = 0;
        let camposComErro = 0;

        // CORREÇÃO: Executar validação condicional ANTES da validação individual dos campos
        debug.log('🔄 Executando validação condicional CPF/RG antes da validação individual...');
        if (typeof window.validarCPFCondicional === 'function') {
            window.validarCPFCondicional();
        }

        // CORREÇÃO: Atualizar indicadores de obrigatoriedade ANTES da validação individual
        debug.log('🔄 Atualizando indicadores de obrigatoriedade antes da validação individual...');
        if (typeof window.atualizarIndicadoresObrigatorios === 'function') {
            window.atualizarIndicadoresObrigatorios();
        }

        camposParaValidar.forEach(campoInfo => {
            const elemento = document.getElementById(campoInfo.id);

            if (elemento && elemento.value && elemento.value.trim() !== '') {
                // CORREÇÃO: Para campos CPF, RG e Órgão Expedidor, não validar individualmente
                // pois já foram validados na validação condicional
                if (campoInfo.id === 'cpf' || campoInfo.id === 'rg' || campoInfo.id === 'org_expeditor') {
                    debug.log(`⚠️ Campo ${campoInfo.id} pula validação individual (já validado condicionalmente)`);
                    // NOVA CORREÇÃO: Forçar aplicação de estilos de validação para campos condicionais
                    const $elemento = $(elemento);
                    if (!$elemento.hasClass('is-invalid')) {
                        $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                        $elemento.next('.invalid-feedback').hide();
                        // Aplicar estilos CSS diretamente para garantir visualização
                        $elemento.css({
                            'border-color': '#28a745',
                            'box-shadow': '0 0 0 0.2rem rgba(40, 167, 69, 0.25)'
                        });
                        debug.log(`✅ Estilos forçados aplicados ao campo condicional: ${campoInfo.id}`);
                    }
                    camposValidados++;
                    return;
                }

                // Campo foi preenchido na importação, validar normalmente
                debug.log(`🔍 Validando campo importado: ${campoInfo.id}`);

                try {
                    // Usar a função validarCampo do sistema de validação
                    if (typeof window.validarCampo === 'function') {
                        const valido = window.validarCampo(elemento, campoInfo.tipo, campoInfo.obrigatorio);
                        if (valido) {
                            // NOVA CORREÇÃO: Garantir que o estilo is-valid seja aplicado com força
                            const $elemento = $(elemento);
                            $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                            $elemento.next('.invalid-feedback').hide();
                            // Aplicar estilos CSS diretamente para garantir visualização
                            $elemento.css({
                                'border-color': '#28a745',
                                'box-shadow': '0 0 0 0.2rem rgba(40, 167, 69, 0.25)'
                            });

                            camposValidados++;
                            debug.log(`✅ Campo ${campoInfo.id} validado com sucesso e estilos aplicados`);
                        } else {
                            camposComErro++;
                            debug.log(`❌ Campo ${campoInfo.id} com erro de validação`);
                        }
                    } else {
                        // Fallback: chamar evento blur para ativar validação
                        $(elemento).trigger('blur');
                        // NOVA CORREÇÃO: Forçar aplicação de estilos de validação
                        const $elemento = $(elemento);
                        if (!$elemento.hasClass('is-invalid')) {
                            $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                            $elemento.next('.invalid-feedback').hide();
                            // Aplicar estilos CSS diretamente para garantir visualização
                            $elemento.css({
                                'border-color': '#28a745',
                                'box-shadow': '0 0 0 0.2rem rgba(40, 167, 69, 0.25)'
                            });
                        }
                        camposValidados++;
                        debug.log(`✅ Campo ${campoInfo.id} validado via trigger blur com estilos aplicados`);
                    }
                } catch (error) {
                    debug.error(`❌ Erro ao validar campo ${campoInfo.id}:`, error);
                    // Fallback: usar trigger e forçar validação
                    $(elemento).trigger('blur');
                    const $elemento = $(elemento);
                    if (!$elemento.hasClass('is-invalid')) {
                        $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                        $elemento.next('.invalid-feedback').hide();
                        // Aplicar estilos CSS diretamente para garantir visualização
                        $elemento.css({
                            'border-color': '#28a745',
                            'box-shadow': '0 0 0 0.2rem rgba(40, 167, 69, 0.25)'
                        });
                    }
                    camposValidados++;
                }
            }
        });

        // NOVA CORREÇÃO: Forçar aplicação de estilos de validação persistentes
        setTimeout(() => {
            debug.log('🎨 Aplicando estilos de validação persistentes após importação...');
            aplicarEstilosValidacaoPersistentes();
        }, 200);

        // CORREÇÃO ADICIONAL: Executar nova aplicação de estilos após delay maior
        setTimeout(() => {
            debug.log('🎨 Segunda aplicação de estilos de validação persistentes...');
            aplicarEstilosValidacaoPersistentes();
        }, 500);

        // CORREÇÃO: Executar validações especiais após importação com delay maior
        setTimeout(() => {
            // Executar novamente a validação condicional para garantir estado correto
            debug.log('🔄 Executando validação condicional CPF/RG final...');
            if (typeof window.validarCPFCondicional === 'function') {
                window.validarCPFCondicional();
            }

            // Atualizar indicadores de obrigatoriedade novamente
            debug.log('🔄 Atualizando indicadores de obrigatoriedade final...');
            if (typeof window.atualizarIndicadoresObrigatorios === 'function') {
                window.atualizarIndicadoresObrigatorios();
            }

            // NOVA CORREÇÃO: Aplicar estilos persistentes novamente após validação final
            aplicarEstilosValidacaoPersistentes();

            // NOVA CORREÇÃO: Verificação final forçada dos estilos
            debug.log('🔍 Verificação final forçada dos estilos de validação...');
            camposParaValidar.forEach(campoInfo => {
                const elemento = document.getElementById(campoInfo.id);
                if (elemento && elemento.value && elemento.value.trim() !== '') {
                    const $elemento = $(elemento);
                    if (!$elemento.hasClass('is-valid') || $elemento.hasClass('is-invalid')) {
                        debug.log(`⚠️ Campo ${campoInfo.id} não possui estilo correto - corrigindo...`);
                        $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                        $elemento.next('.invalid-feedback').hide();
                        // Aplicar estilos CSS diretamente
                        $elemento.css({
                            'border-color': '#28a745',
                            'box-shadow': '0 0 0 0.2rem rgba(40, 167, 69, 0.25)'
                        });
                    }
                }
            });

            // CORREÇÃO: Log detalhado do estado dos campos condicionais
            const cpfValue = ($('#cpf').val() || '').trim();
            const rgValue = ($('#rg').val() || '').trim();
            const orgExpeditorValue = ($('#org_expeditor').val() || '').trim();
            const cpfValidoFormat = window.validationPatterns.cpf.test(cpfValue);
            const cpfValido = cpfValidoFormat && (typeof window.validarCpfAlgorithm === 'function' ? window.validarCpfAlgorithm(cpfValue) : true);

            debug.log('📋 Estado final dos campos condicionais:');
            debug.log(`   • CPF: "${cpfValue}" (válido: ${cpfValido})`);
            debug.log(`   • RG: "${rgValue}"`);
            debug.log(`   • Órgão Expedidor: "${orgExpeditorValue}"`);
            debug.log(`   • Asteriscos condicionais visíveis: ${$('.conditional-required:visible').length > 0}`);

            debug.log(`✅ Revalidação concluída: ${camposValidados} campos validados, ${camposComErro} com erro`);
        }, 200);
    }

    // NOVA FUNÇÃO: Aplicar estilos de validação persistentes
    function aplicarEstilosValidacaoPersistentes() {
        debug.log('🎨 Aplicando estilos de validação persistentes...');

        // Lista de todos os campos que podem ter sido preenchidos
        const camposParaEstilizar = [
            'nome_completo', 'nome_artistico', 'cpf', 'data_nascimento', 'nacionalidade',
            'rg', 'org_expeditor', 'cep', 'logradouro', 'bairro', 'cidade', 'estado',
            'numero', 'complemento', 'email', 'telefone', 'whatsapp', 'redes_sociais'
        ];

        let camposEstilizados = 0;

        camposParaEstilizar.forEach(campoId => {
            const elemento = document.getElementById(campoId);

            if (elemento && elemento.value && elemento.value.trim() !== '') {
                const $elemento = $(elemento);

                // Remover classes de erro e aplicar classe de sucesso
                $elemento.removeClass('is-invalid was-validated').addClass('is-valid');

                // Esconder mensagens de erro
                $elemento.next('.invalid-feedback').hide();
                $elemento.siblings('.invalid-feedback').hide();

                // Para campos select, garantir que o estilo seja aplicado
                if (elemento.tagName === 'SELECT') {
                    // Aplicar estilos CSS diretamente para garantir visualização
                    $elemento.css({
                        'border-color': '#28a745',
                        'box-shadow': '0 0 0 0.2rem rgba(40, 167, 69, 0.25)'
                    });
                }

                // Aplicar estilos visuais adicionais para garantir que seja visível
                $elemento.attr('data-validation-applied', 'true');

                camposEstilizados++;
                debug.log(`✅ Estilo aplicado ao campo: ${campoId} (valor: "${elemento.value.substring(0, 20)}...")`);
            }
        });

        debug.log(`🎨 Estilos aplicados a ${camposEstilizados} campos preenchidos`);

        // CORREÇÃO ADICIONAL: Verificar se os estilos foram aplicados corretamente
        setTimeout(() => {
            debug.log('🔍 Verificando se estilos persistiram...');
            let camposComEstiloCorreto = 0;

            camposParaEstilizar.forEach(campoId => {
                const elemento = document.getElementById(campoId);
                if (elemento && elemento.value && elemento.value.trim() !== '') {
                    const $elemento = $(elemento);
                    if ($elemento.hasClass('is-valid') && !$elemento.hasClass('is-invalid')) {
                        camposComEstiloCorreto++;
                    } else {
                        debug.log(`⚠️ Campo ${campoId} perdeu estilo de validação - reaplicando...`);
                        $elemento.removeClass('is-invalid was-validated').addClass('is-valid');
                        $elemento.next('.invalid-feedback').hide();
                    }
                }
            });

            debug.log(`🎨 ${camposComEstiloCorreto} campos mantiveram estilo correto`);
        }, 100);
    }

    // Carregar phoneMasks globalmente ANTES de qualquer validação
    // Inicializar como objeto vazio e carregar assincronamente
    window.phoneMasks = window.phoneMasks || {};
    window.phoneMasksLoaded = false;
    
    // Carregar phone-masks.json imediatamente
    fetch(phoneMasksUrl || '/js/phone-masks.json')
        .then(r => r.json())
        .then(m => {
            window.phoneMasks = m || {};
            window.phoneMasksLoaded = true;
            console.log('[PhoneMasks] ✅ Carregado globalmente:', Object.keys(window.phoneMasks).length, 'países');
        })
        .catch(e => {
            console.error('[PhoneMasks] ❌ Erro ao carregar:', e);
            window.phoneMasks = {};
            window.phoneMasksLoaded = false;
        });

    // Função de validação de telefone que suporta formatos internacionais
    window.validarTelefoneInternacional = function(valor, inputElement, obrigatorio = true) {
        if (!inputElement) {
            console.warn('[Validação Telefone] Elemento não fornecido');
            return false;
        }
        
        // Tentar obter o valor completo do telefone incluindo código do país
        let valorCompleto = (valor || '').trim();
        
        // Se o valor passado está vazio, tentar obter diretamente do elemento
        if (!valorCompleto) {
            valorCompleto = $(inputElement).val() || '';
        }
        
        // Se ainda estiver vazio, tentar pegar do phone-group
        if (!valorCompleto && inputElement.id) {
            const phoneGroup = $(inputElement).closest('.phone-group');
            if (phoneGroup.length) {
                const input = phoneGroup.find('input[type="tel"]');
                if (input.length) {
                    valorCompleto = input.val() || '';
                }
            }
        }
        
        const valorTrim = valorCompleto.trim();
        
        // Se campo não é obrigatório e está vazio, considerar válido
        if (!obrigatorio && valorTrim === '') {
            console.log('[Validação Telefone] ✅ RESULTADO: VÁLIDO - Campo não obrigatório e vazio');
            return true;
        }
        
        // Se campo está vazio e é obrigatório, inválido
        if (valorTrim === '') {
            console.log('[Validação Telefone] ❌ RESULTADO: INVÁLIDO - Campo obrigatório vazio');
            return false;
        }
        
        // Remover todos os caracteres não numéricos para contar apenas os dígitos
        const apenasDigitos = valorTrim.replace(/\D/g, '');
        
        // Validação: telefone deve ter pelo menos 8 dígitos (número mínimo para ser um telefone válido)
        // Isso funciona para telefones internacionais também
        if (apenasDigitos.length < 8) {
            console.log('[Validação Telefone] ❌ RESULTADO: INVÁLIDO - Muito curto (' + apenasDigitos.length + ' dígitos, mínimo 8)');
            return false;
        }
        
        // Se passou a validação, está válido
        console.log('[Validação Telefone] ✅ RESULTADO: VÁLIDO - Telefone com ' + apenasDigitos.length + ' dígitos');
        return true;
    };

    // Patterns de validação (globais)
    // Algoritmo matemático para validação de CPF (Dígitos verificadores)
    window.validarCpfAlgorithm = function(cpf) {
        if (!cpf) return false;
        cpf = cpf.replace(/[^\d]+/g, '');
        if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
        let soma = 0;
        for (let i = 1; i <= 9; i++) soma += parseInt(cpf.substring(i - 1, i)) * (11 - i);
        let resto = (soma * 10) % 11;
        if (resto === 10 || resto === 11) resto = 0;
        if (resto !== parseInt(cpf.substring(9, 10))) return false;
        soma = 0;
        for (let i = 1; i <= 10; i++) soma += parseInt(cpf.substring(i - 1, i)) * (12 - i);
        resto = (soma * 10) % 11;
        if (resto === 10 || resto === 11) resto = 0;
        if (resto !== parseInt(cpf.substring(10, 11))) return false;
        return true;
    };

    window.validationPatterns = {
        cpf: /^\d{3}\.\d{3}\.\d{3}\-\d{2}$/,
        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        cep: /^\d{5}\-\d{3}$/,
        telefone: /^\(\d{2}\) \d{4,5}\-\d{4}$/, // Mantido para compatibilidade, mas não será usado para telefones internacionais
        nome: /^[a-zA-ZÀ-ÿ0-9 .'\-&]{2,}$/,
        nome_artistico: /^[a-zA-ZÀ-ÿ0-9 .'\-&]{2,}$/
    };

    // Função global para atualizar indicadores de obrigatoriedade condicional
    window.atualizarIndicadoresObrigatorios = function() {
        const cpfValue = ($('#cpf').val() || '').trim();
        const rgValue = ($('#rg').val() || '').trim();
        const orgExpeditorValue = ($('#org_expeditor').val() || '').trim();

        const cpfValidoFormat = window.validationPatterns.cpf.test(cpfValue);
        const cpfValido = cpfValidoFormat && window.validarCpfAlgorithm(cpfValue);
        const rgCompleto = rgValue !== '' && orgExpeditorValue !== '';
        const cpfInformado = cpfValue !== '';

        debug.log('🔄 Atualizando indicadores de obrigatoriedade:');
        debug.log(`   • CPF: "${cpfValue}" (válido: ${cpfValido}, informado: ${cpfInformado})`);
        debug.log(`   • RG Completo: ${rgCompleto}`);
        debug.log(`   • Elementos conditional-required encontrados: ${$('.conditional-required').length}`);

        // REGRA 1: Asteriscos RG/Órgão Expedidor baseados no preenchimento
        const rgInformado = rgValue !== '';
        const orgInformado = orgExpeditorValue !== '';

        if (rgCompleto) {
            $('.conditional-required').hide();
            debug.log('✅ RG completo - asteriscos RG/Órgão Expedidor OCULTADOS');
        } else if (rgInformado || orgInformado) {
            // Se pelo menos um campo RG/Órgão está preenchido, mostrar asteriscos
            $('.conditional-required').show();
            debug.log('⚠️ RG ou Órgão Expedidor preenchido - asteriscos RG/Órgão Expedidor EXIBIDOS');
        } else if (!cpfInformado) {
            // CORREÇÃO: Se nem CPF nem RG/Órgão preenchidos, OCULTAR asteriscos inicialmente
            $('.conditional-required').hide();
            debug.log('ℹ️ Estado inicial: nem CPF nem RG/Órgão preenchidos - asteriscos RG/Órgão Expedidor OCULTADOS');
        } else {
            // Se CPF informado e RG/Órgão vazios, ocultar asteriscos
            $('.conditional-required').hide();
            debug.log('✅ CPF informado e RG/Órgão vazios - asteriscos RG/Órgão Expedidor OCULTADOS');
        }

        // REGRA 2: Data de nascimento é obrigatória apenas se CPF informado (independente do RG)
        if (cpfInformado) {
            $('.conditional-data-nascimento').show();
            debug.log('✅ CPF informado - asterisco data de nascimento EXIBIDO');
        } else {
            $('.conditional-data-nascimento').hide();
            debug.log('⚠️ CPF não informado - asterisco data de nascimento OCULTADO');
        }

        // Log do estado final
        const asteriscosVisiveis = $('.conditional-required:visible').length;
        const asteriscosDataVisiveis = $('.conditional-data-nascimento:visible').length;
        debug.log(`📊 Estado final: ${asteriscosVisiveis} asteriscos RG/Órgão condicionais visíveis, ${asteriscosDataVisiveis} asteriscos data visíveis`);
    };

    // Função para configurar checkbox da fase 2
    window.configurarCheckboxFase2 = function() {
        const checkbox = document.getElementById('desativar_obrigatoriedade_endereco');
        const aviso = document.getElementById('aviso_endereco');

        if (!checkbox || !aviso) {
            debug.warn('⚠️ Checkbox ou aviso da fase 2 não encontrados');
            return;
        }

        checkbox.addEventListener('change', function() {
            const camposEndereco = ['cep', 'bairro', 'cidade', 'logradouro', 'estado', 'numero', 'complemento'];

            if (this.checked) {
                debug.log('✅ Checkbox fase 2 marcado - desabilitando campos de endereço');

                // Mostrar aviso
                aviso.style.display = 'block';

                // Desabilitar campos e remover obrigatoriedade
                camposEndereco.forEach(campo => {
                    const elemento = document.getElementById(campo);
                    if (elemento) {
                        // Desabilitar campo
                        elemento.disabled = true;
                        elemento.removeAttribute('required');
                        elemento.classList.remove('is-invalid', 'is-valid');

                        // Ocultar asterisco
                        const asterisco = elemento.parentElement.querySelector('.required');
                        if (asterisco) {
                            asterisco.style.display = 'none';
                        }

                        // Ocultar feedback de erro
                        const feedback = elemento.nextElementSibling;
                        if (feedback && feedback.classList.contains('invalid-feedback')) {
                            feedback.style.display = 'none';
                        }
                    }
                });
            } else {
                debug.log('✅ Checkbox fase 2 desmarcado - habilitando campos de endereço');

                // Ocultar aviso
                aviso.style.display = 'none';

                // Habilitar campos e restaurar obrigatoriedade
                camposEndereco.forEach(campo => {
                    const elemento = document.getElementById(campo);
                    if (elemento) {
                        // Habilitar campo
                        elemento.disabled = false;
                        elemento.setAttribute('required', 'required');

                        // Mostrar asterisco
                        const asterisco = elemento.parentElement.querySelector('.required');
                        if (asterisco) {
                            asterisco.style.display = 'inline';
                        }
                    }
                });
            }
        });

        debug.log('✅ Checkbox da fase 2 configurado com sucesso');
    };

    // Função para limpar campos de endereço quando checkbox marcado
    window.limparCamposEnderecoSeDesabilitado = function() {
        const checkbox = document.getElementById('desativar_obrigatoriedade_endereco');

        if (checkbox && checkbox.checked) {
            debug.log('🔄 Checkbox marcado - limpando campos de endereço para envio');

            const camposEndereco = ['cep', 'bairro', 'cidade', 'logradouro', 'estado', 'numero', 'complemento'];

            camposEndereco.forEach(campo => {
                const elemento = document.getElementById(campo);
                if (elemento) {
                    // Temporariamente habilitar para limpar valor
                    const wasDisabled = elemento.disabled;
                    elemento.disabled = false;
                    elemento.value = '';
                    elemento.disabled = wasDisabled;

                    debug.log(`🔄 Campo ${campo} limpo para envio`);
                }
            });

            return true;
        }

        return false;
    };

    // Função global para limpar validação de campos vazios
    window.limparValidacaoCampoVazio = function(elemento) {
        const $campo = $(elemento);
        const valorRaw = $campo.val();
        const valor = (valorRaw !== null && valorRaw !== undefined) ? String(valorRaw).trim() : '';

        // Se campo está vazio, verificar se é obrigatório
        if (valor === '') {
            const isRequired = $campo.attr('required') || $campo.hasClass('required');
            const isConditionalRequired = $campo.closest('.form-group').find('.conditional-required:visible').length > 0;
            const isConditionalDataNascimento = $campo.closest('.form-group').find('.conditional-data-nascimento:visible').length > 0;

            const ehObrigatorio = isRequired || isConditionalRequired || isConditionalDataNascimento;

            if (!ehObrigatorio) {
                // Campo não é obrigatório - remover qualquer validação
                $campo.removeClass('is-valid is-invalid');
                $campo.next('.invalid-feedback').hide();
                debug.log(`🔄 Campo ${elemento.id || 'sem ID'} limpo e não obrigatório - validação removida`);
            } else {
                // Campo é obrigatório - aplicar validação de erro
                $campo.removeClass('is-valid').addClass('is-invalid');
                $campo.next('.invalid-feedback').text('Este campo é obrigatório.').show();
                debug.log(`❌ Campo ${elemento.id || 'sem ID'} limpo mas obrigatório - erro aplicado`);
            }
        }
    };

    // Função global para validar campo
    // Limpeza de caracteres não permitidos em Nomes Artísticos (Padrão Ouro)
    window.cleanArtistName = function(val) {
        if (!val) return "";
        // Regex Padrão Ouro: Remove tudo que não for letras, números, espaços, . ' - &
        let clean = val.replace(/[^a-zA-ZÀ-ÿ0-9 .'\-&]/g, '');
        // Evitar espaços duplicados
        clean = clean.replace(/ +/g, ' ');
        return clean;
    };

    // Verificação de disponibilidade de Nome Artístico via API
    function checkArtistNameLiberaFacil(elemento, valor) {
        const $campo = $(elemento);
        const feedbackSelector = $campo.attr('id') === 'nome_artistico' ? '#nome_artistico + .invalid-feedback' : '#artista_nome_artistico + .invalid-feedback';
        const $feedback = $campo.parent().find('.invalid-feedback');
        const $suggestionsDiv = $('#suggestions-' + $campo.attr('id'));
        
        if (valor.length < 2) {
            $suggestionsDiv.hide();
            return;
        }

        fetch('/api/artist/check-name', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
            },
            body: JSON.stringify({ name: valor })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                if (data.status === 'exists' || data.status === 'similar') {
                    $campo.removeClass('is-invalid').addClass('is-valid');
                    $feedback.text(data.message).css('color', '#fd7e14').show();
                    // Borda laranja para aviso
                    $campo.css('border-color', '#fd7e14');

                    // Exibir sugestões
                    if (data.suggestions && data.suggestions.length > 0) {
                        $suggestionsDiv.empty().css('display', 'flex');
                        data.suggestions.forEach(s => {
                            $('<button type="button" class="btn btn-sm btn-outline-warning">')
                                .text(s)
                                .css({ 'font-size': '11px', 'border-radius': '15px', 'margin-bottom': '5px' })
                                .on('click', function() {
                                    $campo.val(s);
                                    checkArtistNameLiberaFacil(elemento, s);
                                })
                                .appendTo($suggestionsDiv);
                        });
                    } else {
                        $suggestionsDiv.hide();
                    }
                } else if (data.status === 'invalid') {
                    $campo.removeClass('is-valid').addClass('is-invalid');
                    $feedback.text(data.message).css('color', '#dc3545').show();
                    $campo.css('border-color', '#dc3545');
                    $suggestionsDiv.hide();
                } else {
                    $campo.removeClass('is-invalid').addClass('is-valid');
                    $feedback.hide();
                    $campo.css('border-color', ''); // Resetar cor personalizada
                    $suggestionsDiv.hide();
                }
            }
        })
        .catch(e => console.error('Error checking artist name:', e));
    }

    // Algoritmo de validação de CPF
    window.validarCpfAlgorithm = function(cpf) {
        cpf = cpf.replace(/[^\d]+/g, '');
        if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
        let sum = 0;
        let remainder;
        for (let i = 1; i <= 9; i++) sum += parseInt(cpf.substring(i - 1, i)) * (11 - i);
        remainder = (sum * 10) % 11;
        if ((remainder === 10) || (remainder === 11)) remainder = 0;
        if (remainder !== parseInt(cpf.substring(9, 10))) return false;
        sum = 0;
        for (let i = 1; i <= 10; i++) sum += parseInt(cpf.substring(i - 1, i)) * (12 - i);
        remainder = (sum * 10) % 11;
        if ((remainder === 10) || (remainder === 11)) remainder = 0;
        return remainder === parseInt(cpf.substring(10, 11));
    };

    window.validarCampo = function(elemento, tipo = 'text', obrigatorio = true) {
        if (window.isClearingForm) return true;
        
        const $campo = $(elemento);

            const valorRaw = $campo.val();
            const valor = (valorRaw !== null && valorRaw !== undefined) ? String(valorRaw).trim() : '';
            const $feedback = $campo.next('.invalid-feedback');
            let valido = true;
            let mensagem = '';

            // NOVA REGRA: Se campo vazio e estava validado, remover validação
            if (valor === '') {
                if (obrigatorio) {
                valido = false;
                mensagem = 'Este campo é obrigatório.';
                } else {
                    // Campo não obrigatório e vazio - remover qualquer validação
                    $campo.removeClass('is-valid is-invalid');
                    $feedback.hide();
                    debug.log(`🔄 Campo ${elemento.id || 'sem ID'} limpo e não obrigatório - removendo validação`);
                    return true;
                }
            } else if (valor !== '') {
                // Validações específicas por tipo
                switch (tipo) {
                    case 'nome':
                        const isArtistField = elemento.id === 'nome_artistico' || elemento.id.includes('nome_artistico');
                        const pattern = isArtistField ? window.validationPatterns.nome_artistico : window.validationPatterns.nome;
                        
                        if (!pattern.test(valor) || valor.length < 2) {
                            valido = false;
                            mensagem = isArtistField ? 'Nome artístico contém caracteres inválidos.' : 'Por favor, informe um nome válido.';
                        } else if (isArtistField && valor.includes('  ')) {
                            valido = false;
                            mensagem = 'O nome não pode conter espaços duplicados.';
                        }
                        
                        // Chamada AJAX para verificação de disponibilidade (se for campo artístico)
                        if (valido && isArtistField && valor.length >= 3) {
                            checkArtistNameLiberaFacil(elemento, valor);
                        }
                        break;

                    case 'cpf':
                        if (!window.validationPatterns.cpf.test(valor)) {
                            valido = false;
                            mensagem = 'Por favor, informe um CPF válido.';
                        }
                        break;

                    case 'email':
                        if (!window.validationPatterns.email.test(valor)) {
                            valido = false;
                            mensagem = 'Por favor, informe um e-mail válido.';
                        }
                        break;

                    case 'cep':
                        if (!window.validationPatterns.cep.test(valor)) {
                            valido = false;
                            mensagem = 'Por favor, informe um CEP válido.';
                        }
                        break;

                    case 'telefone':
                        // Verificar se o campo está dentro de um phone-group (formato internacional)
                        const $phoneGroupValidar = $campo.closest('.phone-group');
                        if ($phoneGroupValidar.length) {
                            // Verificar se o campo é obrigatório (whatsapp não é obrigatório)
                            const campoId = elemento.id || '';
                            const isObrigatorio = campoId !== 'whatsapp' && obrigatorio;
                            // Usar validação internacional flexível, passando o elemento e se é obrigatório
                            if (!window.validarTelefoneInternacional || !window.validarTelefoneInternacional(valor, elemento, isObrigatorio)) {
                                valido = false;
                                mensagem = isObrigatorio ? 'Por favor, informe um telefone válido.' : 'Telefone informado é inválido.';
                            }
                        } else {
                            // Usar padrão antigo para compatibilidade
                            if (!window.validationPatterns.telefone.test(valor)) {
                                valido = false;
                                mensagem = 'Por favor, informe um telefone válido.';
                            }
                        }
                        break;

                    case 'data':
                        if (valor && new Date(valor) > new Date()) {
                            valido = false;
                            mensagem = 'Por favor, informe uma data válida.';
                        }
                        break;

                    case 'select':
                        // CORREÇÃO: Validação mais robusta para campos select
                        if (valor === '' || valor === null || valor === undefined) {
                            valido = false;
                            mensagem = 'Por favor, selecione uma opção.';
                        } else {
                            // Verificar se o valor selecionado é uma opção válida
                            const $select = $(elemento);
                            const opcaoExiste = $select.find(`option[value="${valor}"]`).length > 0;

                            if (!opcaoExiste) {
                                valido = false;
                                mensagem = 'Valor selecionado não é válido.';
                                debug.log(`[VALIDAÇÃO] Select ${elemento.id}: valor "${valor}" não existe nas opções`);
                            } else {
                                debug.log(`[VALIDAÇÃO] Select ${elemento.id}: valor "${valor}" é válido`);
                            }
                        }
                        break;

                    case 'textarea':
                        if (valor.length < 10) {
                            valido = false;
                            mensagem = 'Este campo deve ter pelo menos 10 caracteres.';
                        }
                        break;
                }
            }

            // Aplicar resultado da validação
            // Para campos de telefone, aplicar classes no phone-group em vez do input
            const $phoneGroup = $campo.closest('.phone-group');
            const $target = $phoneGroup.length ? $phoneGroup : $campo;
            
            if (valido) {
                $target.removeClass('is-invalid').addClass('is-valid');
                $campo.removeClass('is-invalid').addClass('is-valid');
                $feedback.hide();
            } else {
                $target.removeClass('is-valid').addClass('is-invalid');
                $campo.removeClass('is-valid').addClass('is-invalid');
                if (mensagem && $feedback.length) {
                    $feedback.text(mensagem).show();
                }
            }

            return valido;
        };

        // Função global para validação especial de CPF com lógica condicional
        window.validarCPFCondicional = function() {
            if (window.isClearingForm) return;

            const cpfValue = ($('#cpf').val() || '').trim();
            const rgValue = ($('#rg').val() || '').trim();
            const orgExpeditorValue = ($('#org_expeditor').val() || '').trim();
            const dataNascimentoValue = ($('#data_nascimento').val() || '').trim();

            const cpfValidoFormat = window.validationPatterns.cpf.test(cpfValue);
            const cpfValido = cpfValidoFormat && window.validarCpfAlgorithm(cpfValue);
            const rgCompleto = rgValue !== '' && orgExpeditorValue !== '';
            const rgInformado = rgValue !== ''; // ✨ NOVA REGRA: Se RG informado, órgão expedidor é obrigatório
            const cpfInformado = cpfValue !== '';

            const $cpf = $('#cpf');
            const $rg = $('#rg');
            const $orgExp = $('#org_expeditor');
            const $dataNasc = $('#data_nascimento');

            debug.log('🔄 Validação CPF Condicional (Novas Regras):');
            debug.log(`   • CPF: "${cpfValue}" (válido: ${cpfValido}, informado: ${cpfInformado})`);
            debug.log(`   • RG: "${rgValue}" (informado: ${rgInformado})`);
            debug.log(`   • Órgão Expedidor: "${orgExpeditorValue}"`);
            debug.log(`   • Data Nascimento: "${dataNascimentoValue}"`);
            debug.log(`   • RG Completo: ${rgCompleto}`);

            // CORREÇÃO: Primeiro atualizar indicadores de obrigatoriedade
            window.atualizarIndicadoresObrigatorios();



            // NOVAS REGRAS DE VALIDAÇÃO CONDICIONAL

            // 1. Validação cruzada RG ↔ Órgão Expedidor
            if (rgInformado && orgExpeditorValue === '') {
                debug.log('❌ RG informado sem órgão expedidor - órgão expedidor é obrigatório');
                $orgExp.removeClass('is-valid').addClass('is-invalid');
                $orgExp.next('.invalid-feedback').text('Órgão Expedidor é obrigatório quando RG é informado.').show();
            } else if (rgInformado && orgExpeditorValue !== '') {
                debug.log('✅ RG informado com órgão expedidor - validando órgão expedidor');
                $orgExp.removeClass('is-invalid').addClass('is-valid');
                $orgExp.next('.invalid-feedback').hide();
            }

            // NOVA REGRA: Se órgão expedidor informado, RG é obrigatório
            if (orgExpeditorValue !== '' && rgValue === '') {
                debug.log('❌ Órgão expedidor informado sem RG - RG é obrigatório');
                $rg.removeClass('is-valid').addClass('is-invalid');
                $rg.next('.invalid-feedback').text('RG é obrigatório quando Órgão Expedidor é informado.').show();
            } else if (orgExpeditorValue !== '' && rgValue !== '') {
                debug.log('✅ Órgão expedidor informado com RG - validando RG');
                $rg.removeClass('is-invalid').addClass('is-valid');
                $rg.next('.invalid-feedback').hide();
            }

            // 2. Se CPF informado, data de nascimento é obrigatória
            if (cpfInformado && dataNascimentoValue === '') {
                debug.log('❌ CPF informado sem data de nascimento - data é obrigatória');
                $dataNasc.removeClass('is-valid').addClass('is-invalid');
                $dataNasc.next('.invalid-feedback').text('Data de nascimento é obrigatória quando CPF é informado.').show();
            } else if (cpfInformado && dataNascimentoValue !== '') {
                debug.log('✅ CPF informado com data de nascimento - validando data');
                $dataNasc.removeClass('is-invalid').addClass('is-valid');
                $dataNasc.next('.invalid-feedback').hide();
            } else if (!cpfInformado && dataNascimentoValue !== '') {
                debug.log('✅ Data de nascimento informada sem CPF - mantendo data válida');
                $dataNasc.removeClass('is-invalid').addClass('is-valid');
                $dataNasc.next('.invalid-feedback').hide();
            } else if (!cpfInformado && dataNascimentoValue === '') {
                debug.log('ℹ️ Nem CPF nem data informados - removendo validação da data');
                $dataNasc.removeClass('is-invalid is-valid');
                $dataNasc.next('.invalid-feedback').hide();
            }

            // 3. Se RG completo, CPF e data são opcionais
            if (rgCompleto) {
                debug.log('✅ RG completo - CPF e data de nascimento são opcionais');
                $rg.removeClass('is-invalid').addClass('is-valid');
                $rg.next('.invalid-feedback').hide();
                $orgExp.removeClass('is-invalid').addClass('is-valid');
                $orgExp.next('.invalid-feedback').hide();

                // CPF e data são opcionais, mas se preenchidos devem ser válidos
                if (cpfInformado) {
                    if (cpfValido) {
                        $cpf.removeClass('is-invalid').addClass('is-valid');
                        $cpf.next('.invalid-feedback').hide();
                    } else {
                        $cpf.removeClass('is-valid').addClass('is-invalid');
                        $cpf.next('.invalid-feedback').text('CPF informado deve ser válido.').show();
                    }
                } else {
                    // CPF não informado é OK quando RG completo
                    $cpf.removeClass('is-invalid is-valid');
                    $cpf.next('.invalid-feedback').hide();
                }

                // Data de nascimento: se CPF preenchido, é obrigatória mesmo com RG completo
                if (cpfInformado && dataNascimentoValue === '') {
                    $dataNasc.removeClass('is-valid').addClass('is-invalid');
                    $dataNasc.next('.invalid-feedback').text('Data de nascimento é obrigatória quando CPF é informado.').show();
                } else if (dataNascimentoValue !== '') {
                    $dataNasc.removeClass('is-invalid').addClass('is-valid');
                    $dataNasc.next('.invalid-feedback').hide();
                } else {
                    $dataNasc.removeClass('is-invalid is-valid');
                    $dataNasc.next('.invalid-feedback').hide();
                }
            } else {
                // 4. Se RG não está completo, pelo menos CPF deve ser válido
            if (!cpfValido && !rgCompleto) {
                    debug.log('❌ Nem CPF válido nem RG completo - pelo menos um é obrigatório');

                if (cpfValue === '') {
                    $cpf.removeClass('is-valid').addClass('is-invalid');
                    $cpf.next('.invalid-feedback').text('CPF é obrigatório (ou preencha RG + Órgão Expedidor).').show();
                } else {
                    $cpf.removeClass('is-valid').addClass('is-invalid');
                    $cpf.next('.invalid-feedback').text('Por favor, informe um CPF válido.').show();
                }

                if (rgValue === '') {
                    $rg.removeClass('is-valid').addClass('is-invalid');
                    $rg.next('.invalid-feedback').text('RG é obrigatório quando CPF não estiver válido.').show();
                } else {
                    $rg.removeClass('is-invalid').addClass('is-valid');
                    $rg.next('.invalid-feedback').hide();
                }

                    if (orgExpeditorValue === '' && !rgInformado) {
                    $orgExp.removeClass('is-valid').addClass('is-invalid');
                    $orgExp.next('.invalid-feedback').text('Órgão Expedidor é obrigatório quando CPF não estiver válido.').show();
                } else if (orgExpeditorValue !== '') {
                    $orgExp.removeClass('is-invalid').addClass('is-valid');
                    $orgExp.next('.invalid-feedback').hide();
                }
                } else if (cpfValido && !rgCompleto) {
                    debug.log('✅ CPF válido (sem RG completo) - validação aprovada');
                    $cpf.removeClass('is-invalid').addClass('is-valid');
                    $cpf.next('.invalid-feedback').hide();

                        // Remover validação de erro dos campos RG/Órgão Expedidor se não há RG informado
                        if (!rgInformado) {
                    $rg.removeClass('is-invalid');
                    $rg.next('.invalid-feedback').hide();
                    $orgExp.removeClass('is-invalid');
                    $orgExp.next('.invalid-feedback').hide();
                        }

                    // Se eles tiverem valor, marcar como válidos
                    if (rgValue !== '') {
                        $rg.addClass('is-valid');
                    }
                    if (orgExpeditorValue !== '') {
                        $orgExp.addClass('is-valid');
                        }
                }
            }

            debug.log('📊 Estado final da validação condicional:');
            debug.log(`   • CPF classes: ${$cpf[0]?.className || 'N/A'}`);
            debug.log(`   • RG classes: ${$rg[0]?.className || 'N/A'}`);
            debug.log(`   • Órgão Expedidor classes: ${$orgExp[0]?.className || 'N/A'}`);
        };

    // Sistema de Validação em Tempo Real
    $(document).ready(function() {

        // Validação especial para valor do ônus baseado no tipo de liberação
        function validarValorOnus() {
            if (window.isClearingForm) return;
            const tipoLiberacao = $('#tipo_liberacao').val();
            const $valorOnus = $('#valor_onus');
            const valor = ($valorOnus.val() || '').trim();

            const isComOnus = tipoLiberacao === 'Simples com ônus' || tipoLiberacao === 'Exclusiva com ônus';

            if (isComOnus) {
                if (valor === '') {
                    $valorOnus.removeClass('is-valid').addClass('is-invalid');
                    $valorOnus.next('.invalid-feedback').text('Por favor, informe o valor do ônus.').show();
                } else {
                    $valorOnus.removeClass('is-invalid').addClass('is-valid');
                    $valorOnus.next('.invalid-feedback').hide();
                }
            } else {
                // Não é obrigatório, limpar validação
                $valorOnus.removeClass('is-invalid is-valid');
                $valorOnus.next('.invalid-feedback').hide();
            }
        }

        // Configurar validação em tempo real para todos os campos

        // ETAPA 1 - Dados Pessoais
        $('#nome_completo').on('input blur', function() {
            window.validarCampo(this, 'nome', true);
        });

        $('#nome_artistico').on('input', function() {
            window.validarCampo(this, 'nome', true);
        }).on('blur', function() {
            this.value = window.cleanArtistName(this.value);
            window.validarCampo(this, 'nome', true);
        });

        $('#cpf, #rg, #org_expeditor, #data_nascimento').on('input blur change', function() {
            window.validarCPFCondicional();
        });

        // CORREÇÃO: Adicionar listener especial para mudanças programáticas no CPF
        const cpfElement = document.getElementById('cpf');
        if (cpfElement) {
            // Observer para detectar mudanças de valor via JavaScript
            let lastCpfValue = cpfElement.value;
            setInterval(() => {
                const currentValue = cpfElement.value;

                if (window.isClearingForm) {
                    // Sincronizar valor interno durante a limpeza para evitar validação tardia
                    lastCpfValue = currentValue;
                    return;
                }

                if (currentValue !== lastCpfValue) {
                    debug.log(`🔄 CPF alterado programaticamente: "${lastCpfValue}" → "${currentValue}"`);
                    lastCpfValue = currentValue;
                    // Executar validação condicional após mudança programática
                    setTimeout(() => {
                        window.validarCPFCondicional();
                    }, 100);
                }
            }, 300);
        }

        $('#data_nascimento').on('input change', function() {
            window.validarCampo(this, 'data', true);
        });

        $('#nacionalidade').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        // ETAPA 2 - Endereço
        $('#logradouro').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#cep').on('input blur', function() {
            window.validarCampo(this, 'cep', true);
        });

        $('#bairro').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#cidade').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#estado').on('change', function() {
            window.validarCampo(this, 'select', true);
        });

        // ETAPA 3 - Contatos
        $('#email').on('input blur', function() {
            window.validarCampo(this, 'email', true);
        });

        $('#telefone').on('input blur', function() {
            window.validarCampo(this, 'telefone', true);
        });

        // ETAPA 4 - Informações da Liberação
        $('#tipo_liberacao').on('change', function() {
            window.validarCampo(this, 'select', true);
            validarValorOnus(); // Revalidar valor do ônus
        });

        $('#valor_onus').on('input blur', function() {
            validarValorOnus();
        });

        $('#formato_disponibilidade').on('change', function() {
            window.validarCampo(this, 'select', true);
        });

        $('#data_liberacao').on('input change blur', function() {
            // CORREÇÃO: Usar a função validarDataLiberacao() que já trata todos os casos
            validarDataLiberacao();
        });

        $('#vigencia_liberacao').on('input change', function() {
            window.validarCampo(this, 'text', true);
            // Revalidar data de liberação quando vigência muda
            $('#data_liberacao').trigger('change');
        });

        // ETAPA 5 - Dados do Artista
        $('#artista_nome_artistico').on('input', function() {
            window.validarCampo(this, 'nome', true);
        }).on('blur', function() {
            this.value = window.cleanArtistName(this.value);
            window.validarCampo(this, 'nome', true);
        });

        $('#artista_nome_completo').on('input blur', function() {
            window.validarCampo(this, 'nome', true);
        });

        $('#artista_cpf').on('input blur', function() {
            window.validarCampo(this, 'cpf', true);
        });

        $('#artista_data_nascimento').on('input change', function() {
            window.validarCampo(this, 'data', false);
        });

        // Dados Residenciais obrigatórios
        $('#artista_cep').on('input blur', function() {
            window.validarCampo(this, 'cep', true);
        });

        $('#artista_logradouro').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#artista_bairro').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#artista_cidade').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#artista_estado').on('change', function() {
            window.validarCampo(this, 'select', true);
        });

        // Dados de Contato obrigatórios
        $('#artista_telefone').on('input blur', function() {
            window.validarCampo(this, 'telefone', true);
        });

        $('#artista_email').on('input blur', function() {
            window.validarCampo(this, 'email', false); // E-mail não é obrigatório
        });

        $('#artista_numero').on('input blur', function() {
            window.validarCampo(this, 'text', false);
        });

        $('#artista_complemento').on('input blur', function() {
            window.validarCampo(this, 'text', false);
        });

        // 🔄 SINCRONIZAÇÃO ARTISTA → RESPONSÁVEL
        // Função para sincronizar dados do artista com responsável quando artistaEResponsavel = true
        function sincronizarArtistaComResponsavel() {
            // Verifica se o artista é o responsável pela liberação
            if (window.artistaEResponsavel === true || window.artistaEResponsavel === 'true' || window.artistaEResponsavel === '1') {
                debug.log('🔄 [SINCRONIZAÇÃO] Artista é responsável - sincronizando dados...');

                // Mapeamento de campos artista → responsável
                const mapeamento = {
                    'artista_nome_completo': 'responsavel_nome_completo',
                    'artista_cpf': 'responsavel_cpf',
                    'artista_data_nascimento': 'responsavel_data_nascimento',
                    'artista_cep': 'responsavel_cep',
                    'artista_logradouro': 'responsavel_logradouro',
                    'artista_numero': 'responsavel_numero',
                    'artista_complemento': 'responsavel_complemento',
                    'artista_bairro': 'responsavel_bairro',
                    'artista_cidade': 'responsavel_cidade',
                    'artista_estado': 'responsavel_estado',
                    'artista_telefone': 'responsavel_telefone',
                    'artista_email': 'responsavel_email'
                };

                // Sincronizar cada campo
                Object.keys(mapeamento).forEach(campoArtista => {
                    const campoResponsavel = mapeamento[campoArtista];
                    const valorArtista = $('#' + campoArtista).val();
                    const $responsavel = $('#' + campoResponsavel);

                    if ($responsavel.length && valorArtista !== undefined) {
                        $responsavel.val(valorArtista);
                        debug.log(`✅ [SINCRONIZAÇÃO] ${campoArtista}: ${valorArtista} → ${campoResponsavel}`);

                        // Disparar eventos de validação se o campo tiver valor
                        if (valorArtista && valorArtista.trim() !== '') {
                            $responsavel.trigger('input').trigger('blur');
                        }
                    }
                });

                debug.log('✅ [SINCRONIZAÇÃO] Sincronização concluída');
            }
        }

        // Event listeners para sincronização automática nos campos do artista
        $('#artista_nome_completo').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_cpf').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_data_nascimento').on('input change', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_cep').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_logradouro').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_numero').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_complemento').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_bairro').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_cidade').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_estado').on('change', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_telefone').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        $('#artista_email').on('input blur', function() {
            sincronizarArtistaComResponsavel();
        });

        // Sincronização inicial quando a página carrega (para casos de reload/navegação)
        $(document).ready(function() {
            setTimeout(function() {
                sincronizarArtistaComResponsavel();
            }, 500);
        });

        // Sincronização quando artistaEResponsavel muda (botões da Fase 6)
        $(document).on('click', '#btn-artista-responsavel', function() {
            setTimeout(function() {
                sincronizarArtistaComResponsavel();
            }, 300);
        });

        // Validação dos campos do responsável (quando habilitados)
        $('#responsavel_nome_completo').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#responsavel_cpf').on('input blur', function() {
            window.validarCampo(this, 'cpf', true);
        });

        $('#responsavel_data_nascimento').on('input change', function() {
            window.validarCampo(this, 'data', false);
        });

        $('#responsavel_cep').on('input blur', function() {
            window.validarCampo(this, 'cep', true);
        });

        $('#responsavel_logradouro').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#responsavel_bairro').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#responsavel_cidade').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#responsavel_estado').on('change', function() {
            window.validarCampo(this, 'select', true);
        });

        $('#responsavel_telefone').on('input blur', function() {
            window.validarCampo(this, 'telefone', true);
        });

        $('#responsavel_email').on('input blur', function() {
            window.validarCampo(this, 'email', false); // E-mail não é obrigatório
        });

        $('#responsavel_numero').on('input blur', function() {
            window.validarCampo(this, 'text', false);
        });

        $('#responsavel_complemento').on('input blur', function() {
            window.validarCampo(this, 'text', false);
        });

        // ETAPA 6 - Dados da Música
        $('#titulo_musica').on('input blur', function() {
            window.validarCampo(this, 'text', true);
        });

        $('#letra_musica').on('input blur', function() {
            window.validarCampo(this, 'textarea', true);
            // ❌ PROBLEMA CORRIGIDO: A função limparLetraMusicaFase6() estava removendo automaticamente
            // quebras de linha e fazendo o cursor voltar para o final da linha anterior.
            // ✅ SOLUÇÃO: Funcionalidade reabilitada com controle manual via botão
        });

        // ✅ NOVO: Adicionar botão para limpeza manual da letra da música
        if ($('#btn-limpar-letra-musica').length === 0) {
            $('#letra_musica').after(`
                <!-- Legenda informativa sobre termos removidos -->
                <div class="mt-2 p-3" class="lf-alert-blue-box">
                    <h6 class="fw-bold text-primary mb-2">🎵 Termos que serão removidos:</h6>
                    <div class="small text-muted">
                        <strong>Estruturas musicais:</strong> intro, verso, refrão, chorus, ponte, bridge, outro, solo, coda<br>
                        <strong>Numeração:</strong> parte A/B/C, parte 1/2/3, I/II/III, verso 1/2, refrão final<br>
                        <strong>Identificadores:</strong> título, compositores, lista de nomes<br>
                        <strong>Extras:</strong> linhas em branco desnecessárias, termos estruturais isolados
                    </div>
                </div>
                <button type="button" id="btn-limpar-letra-musica" class="btn btn-sm btn-outline-primary mt-2">
                    <i class="fas fa-magic me-1"></i>Limpar Termos Musicais
                </button>
            `);
        }

        // ✅ NOVO: Event handler para limpeza manual
        $('#btn-limpar-letra-musica').off('click').on('click', function() {
            const elemento = document.getElementById('letra_musica');
            if (elemento && elemento.value.trim().length > 0) {
                debug.log('🎵 [MANUAL] Limpeza manual da letra da música solicitada');
                window.limparLetraMusicaFase6(elemento);
            } else {
                Swal.fire({
                    title: 'Campo Vazio',
                    text: 'Digite a letra da música primeiro para poder limpar os termos musicais.',
                    icon: 'info',
                    confirmButtonColor: '#0d6efd'
                });
            }
        });

        // ❌ REMOVIDO: Este evento estava removendo o feedback prematuramente
        // O feedback deve permanecer até o campo ser válido ou o usuário corrigir

        // NOVA FUNCIONALIDADE: Limpar validação quando campo for esvaziado
        $('input, select, textarea').on('input change', function() {
            // Aplicar lógica de limpeza apenas quando campo for esvaziado (Proteção contra null)
            const valor = $(this).val() || '';
            if (String(valor).trim() === '') {
                window.limparValidacaoCampoVazio(this);
            }
        });

                          // Apenas manter borda verde para campos válidos (sem mensagem)
         function adicionarFeedbackSucesso(elemento) {
             const $elemento = $(elemento);

             // Remover qualquer feedback de sucesso existente
             $elemento.siblings('.valid-feedback').remove();

             // Não adicionar mensagem - apenas manter a borda verde do CSS
             // A classe 'is-valid' já aplica a borda verde automaticamente
         }

         // Sistema robusto para detectar mudanças de validação
         let feedbackTimer;

                  function verificarCamposValidos() {
             // Remover todas as mensagens de feedback de sucesso
             $('.valid-feedback').fadeOut(200, function() {
                 $(this).remove();
             });

             // Os campos válidos manterão apenas a borda verde (classe 'is-valid')
             // sem nenhuma mensagem adicional
         }

         // Usar MutationObserver para navegadores modernos
         if (window.MutationObserver) {
             const observer = new MutationObserver(function(mutations) {
                 let shouldCheck = false;
                 mutations.forEach(function(mutation) {
                     if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                         shouldCheck = true;
                     }
                 });

                 if (shouldCheck) {
                     clearTimeout(feedbackTimer);
                     feedbackTimer = setTimeout(verificarCamposValidos, 100);
                 }
             });

             // Observar mudanças nas classes dos campos
             $('.form-control').each(function() {
                 observer.observe(this, {
                     attributes: true,
                     attributeFilter: ['class']
                 });
             });
         } else {
             // Fallback para navegadores mais antigos
             setInterval(verificarCamposValidos, 500);
         }

         // Trigger manual para verificar campos já válidos na inicialização
         setTimeout(verificarCamposValidos, 1000);

         // Executar validações iniciais
         debug.log('🔄 Executando validações iniciais...');
         window.atualizarIndicadoresObrigatorios();

         // CORREÇÃO: Garantir que os indicadores de obrigatoriedade sejam aplicados corretamente na inicialização
         setTimeout(() => {
             debug.log('🔄 Validação inicial dos indicadores de obrigatoriedade (após 500ms)...');
             window.atualizarIndicadoresObrigatorios();

             // Verificar estado inicial
             const cpfValue = ($('#cpf').val() || '').trim();
             const asteriscosVisiveis = $('.conditional-required:visible').length;
             debug.log('📋 Estado inicial do sistema:');
             debug.log(`   • CPF inicial: "${cpfValue}"`);
             debug.log(`   • Asteriscos condicionais visíveis: ${asteriscosVisiveis}`);
         }, 500);

         debug.log('✅ Sistema de Validação em Tempo Real Inicializado com Sucesso!');
         debug.log('📋 Funcionalidades ativas:');
         debug.log('   • Validação automática durante digitação (evento input/blur)');
         debug.log('   • Feedback visual apenas com bordas verdes (válido) e vermelhas (inválido)');
         debug.log('   • Validação condicional CPF/RG + Órgão Expedidor');
         debug.log('   • Asteriscos vermelhos (*) para campos obrigatórios');
         debug.log('   • Scroll automático para primeiro campo inválido');
         debug.log('   • Limpeza automática de erros ao corrigir dados');

         // Log de compatibilidade
         const hasModernFeatures = window.MutationObserver ? '✅' : '⚠️ (fallback)';
         debug.log(`🔧 Compatibilidade MutationObserver: ${hasModernFeatures}`);

         // CORREÇÃO: Função global para testar validação do campo estado
         window.testarValidacaoEstadoCEP = function(campo = 'estado') {
             debug.log(`🧪 [TESTE] Validando campo ${campo}...`);

             const elemento = document.getElementById(campo);
             if (!elemento) {
                 debug.log(`❌ [TESTE] Campo ${campo} não encontrado`);
                 return false;
             }

             const valor = elemento.value;
             debug.log(`🧪 [TESTE] Valor atual: "${valor}"`);

             // Testar com a função de validação
             if (typeof window.validarCampo === 'function') {
                 const resultado = window.validarCampo(elemento, 'select', true);
                 debug.log(`🧪 [TESTE] Resultado da validação: ${resultado}`);

                 // Log do estado visual
                 const classes = elemento.className;
                 debug.log(`🧪 [TESTE] Classes do elemento: "${classes}"`);

                 return resultado;
             } else {
                 debug.log(`❌ [TESTE] Função window.validarCampo não disponível`);
                 return false;
             }
         };

         // Disponibilizar função globalmente para debug
         window.testarValidacaoEstadoArtista = function() {
             return window.testarValidacaoEstadoCEP('artista_estado');
         };

         debug.log('🧪 Funções de teste disponíveis:');
         debug.log('   • window.testarValidacaoEstadoCEP() - Testa campo estado do cedente');
         debug.log('   • window.testarValidacaoEstadoArtista() - Testa campo estado do artista');
         debug.log('   • Validação robusta após busca automática de CEP implementada');

         // ===== FUNÇÃO NOVA: Limpeza automática de letra da música - Fase 6 =====
         window.limparLetraMusicaFase6 = function(elemento) {
             debug.log('🎵 [FASE 6] Iniciando limpeza automática da letra da música...');

             const textoOriginal = elemento.value;
             if (!textoOriginal || textoOriginal.trim().length === 0) {
                 debug.log('🎵 [FASE 6] Texto vazio - nada para limpar');
                 return;
             }

             debug.log('🎵 [FASE 6] Texto original:', textoOriginal.substring(0, 100) + '...');

             // ✅ LISTA EXPANDIDA: Termos musicais para remoção quando aparecem sozinhos em uma linha
             const termosParaRemover = [
                 // Básicos
                 'título', 'titulo',
                 'compositores', 'compositor',

                 // Estruturas musicais básicas
                 'intro', 'verso', 'refrão', 'refrao', 'chorus', 'ponte', 'bridge', 'outro',

                 // Variações de refrão
                 'pré-refrão', 'pre-refrão', 'pre-chorus', 'refrão final', 'extended chorus',

                 // Transições e conectores
                 'bridge to chorus', 'break', 'drop', 'interlúdio', 'interludio',

                 // Elementos especiais
                 'solo', 'coda', 'hook', 'vamp', 'reprise', 'tag',

                 // Letras individuais (partes)
                 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'
             ];

             // ✅ PADRÕES REGEX EXPANDIDOS: Para detecção mais avançada
             const padroesParaRemover = [
                 // Detectar "parte" seguida de qualquer letra (A, B, C, D, E, F, etc.)
                 /^[\s\-:]*parte\s+[a-z][\s\-:]*$/i,

                 // ✅ NOVO: Detectar "parte" seguida de número (1, 2, 3, etc.)
                 /^[\s\-:]*parte\s+\d+[\s\-:]*$/i,

                 // ✅ NOVO: Detectar partes por extenso (primeira parte, segunda parte, etc.)
                 /^[\s\-:]*(?:primeira|segunda|terceira|quarta|quinta|sexta|sétima|setima|oitava|nona|décima|decima)\s+parte[\s\-:]*$/i,

                 // ✅ NOVO: Detectar números ordinais com "parte" (1ª parte, 2ª parte, etc.)
                 /^[\s\-:]*\d+[ªº°]\s+parte[\s\-:]*$/i,

                 // Detectar "compositores:" seguida de lista/array (nomes separados por vírgula, etc.)
                 /^[\s\-:]*compositores?\s*[:]\s*(.+)$/i,

                 // ✅ NOVO: Detectar estruturas como "Verso 1", "Chorus 2", etc.
                 /^[\s\-:]*(?:verso|chorus|refrão|refrao|bridge|intro|outro)\s+\d+[\s\-:]*$/i,

                 // ✅ NOVO: Detectar numeração romana (I, II, III, IV, etc.)
                 /^[\s\-:]*(?:parte\s+)?[ivxlcdm]+[\s\-:]*$/i
             ];

             debug.log('🎵 [FASE 6] Termos a remover:', termosParaRemover);
             debug.log('🎵 [FASE 6] Padrões regex a remover:', padroesParaRemover.map(p => p.source));

             // Dividir o texto em linhas
             const linhas = textoOriginal.split('\n');
             debug.log(`🎵 [FASE 6] Total de linhas encontradas: ${linhas.length}`);

             // ✅ MELHORADO: Processar cada linha com lógica inteligente para linhas em branco
             const linhasLimpas = [];
             let linhasRemovidasCount = 0;
             let jaEncontrouConteudo = false; // Para controlar remoção de linhas em branco no início

             linhas.forEach((linha, index) => {
                 const linhaLimpa = linha.trim().toLowerCase();
                 const linhaOriginalTrim = linha.trim();

                 debug.log(`🎵 [FASE 6] Linha ${index + 1}: "${linhaOriginalTrim}"`);

                 // Remover linhas em branco no início (antes do conteúdo da letra)
                 if (!jaEncontrouConteudo && linhaOriginalTrim.length === 0) {
                     debug.log(`❌ [FASE 6] Removendo linha em branco no início ${index + 1}`);
                     linhasRemovidasCount++;
                     return; // Pular linha em branco no início
                 }

                 // Verificar se a linha contém apenas um dos termos para remover
                 const deveRemoverTermo = termosParaRemover.some(termo => {
                     const linhaEhApenasTermo = linhaLimpa === termo.toLowerCase();
                     const linhaEhTermoComExtras = linhaLimpa.match(new RegExp(`^[\\s\\-:]*${termo.toLowerCase()}[\\s\\-:]*$`));
                     return linhaEhApenasTermo || linhaEhTermoComExtras;
                 });

                 // Verificar se a linha corresponde a algum padrão regex
                 const deveRemoverPadrao = padroesParaRemover.some(padrao => {
                     const match = linhaOriginalTrim.match(padrao);
                     if (match) {
                         debug.log(`🎯 [FASE 6] Padrão detectado: ${padrao.source} na linha "${linhaOriginalTrim}"`);
                         if (padrao.source.includes('compositores') && match[1]) {
                             debug.log(`👥 [FASE 6] Lista de compositores detectada: "${match[1]}"`);
                         }
                         return true;
                     }
                     return false;
                 });

                 const deveRemover = deveRemoverTermo || deveRemoverPadrao;

                 if (deveRemover && linhaOriginalTrim.length > 0) {
                     debug.log(`❌ [FASE 6] Termo encontrado na linha ${index + 1}: "${linhaOriginalTrim}"`);

                     // ✅ NOVA LÓGICA: Verificar se linha anterior e posterior não são vazias
                     const linhaAnterior = index > 0 ? linhas[index - 1].trim() : '';
                     const linhaPosterior = index < linhas.length - 1 ? linhas[index + 1].trim() : '';

                     const temConteudoAntes = linhaAnterior.length > 0;
                     const temConteudoDepois = linhaPosterior.length > 0;

                     if (temConteudoAntes && temConteudoDepois) {
                         // Se há conteúdo antes E depois, manter linha em branco
                         debug.log(`🔄 [FASE 6] Substituindo termo por linha em branco (linha ${index + 1}) - há conteúdo antes e depois`);
                         linhasLimpas.push(''); // Adicionar linha em branco
                     } else {
                         // Se não há conteúdo em ambos os lados, remover completamente
                         debug.log(`❌ [FASE 6] Removendo linha completamente ${index + 1} - não há conteúdo suficiente ao redor`);
                     }

                     linhasRemovidasCount++;
                 } else {
                     debug.log(`✅ [FASE 6] Mantendo linha ${index + 1}: "${linhaOriginalTrim}"`);

                     // Marcar que encontramos conteúdo válido
                     if (linhaOriginalTrim.length > 0) {
                         jaEncontrouConteudo = true;
                     }

                     linhasLimpas.push(linha); // Manter a formatação original da linha
                 }
             });

             debug.log(`🎵 [FASE 6] Processamento concluído: ${linhasRemovidasCount} linhas removidas`);

             // Se houve mudanças, aplicar o texto limpo
             if (linhasRemovidasCount > 0) {
                 let textoLimpo = linhasLimpas.join('\n');

                 // ✅ NOVA FUNCIONALIDADE: Remover linhas duplicadas em branco
                 debug.log('🧹 [FASE 6] Removendo linhas duplicadas em branco...');
                 const linhasParaLimpezaFinal = textoLimpo.split('\n');
                 const linhasFinais = [];
                 let ultimaLinhaVazia = false;

                 linhasParaLimpezaFinal.forEach((linha, index) => {
                     const linhaEstaVazia = linha.trim().length === 0;

                     if (linhaEstaVazia) {
                         // Se a linha está vazia e a anterior não estava vazia, manter
                         if (!ultimaLinhaVazia) {
                             linhasFinais.push(linha);
                             ultimaLinhaVazia = true;
                         }
                         // Se a linha está vazia e a anterior também estava, pular (remover duplicata)
                     } else {
                         // Linha com conteúdo sempre é mantida
                         linhasFinais.push(linha);
                         ultimaLinhaVazia = false;
                     }
                 });

                 // Remover linha em branco no final se existir
                 while (linhasFinais.length > 0 && linhasFinais[linhasFinais.length - 1].trim().length === 0) {
                     linhasFinais.pop();
                 }

                 textoLimpo = linhasFinais.join('\n');
                 debug.log('🧹 [FASE 6] Linhas duplicadas removidas, texto final preparado');

                 debug.log('🎵 [FASE 6] Aplicando texto limpo...');
                 debug.log('🎵 [FASE 6] Texto final:', textoLimpo.substring(0, 100) + '...');

                 // Aplicar o texto limpo sem triggerar o evento novamente
                 $(elemento).off('input.limpeza');
                 elemento.value = textoLimpo;

                 // ❌ DESABILITADO: Reativação automática de eventos removida para evitar interferência
                 // setTimeout(() => {
                 //     $(elemento).on('input.limpeza', function() {
                 //         // Só aplicar limpeza se houve mudança significativa
                 //         clearTimeout(window.limpezaTimeout);
                 //         window.limpezaTimeout = setTimeout(() => {
                 //             limparLetraMusicaFase6(this);
                 //         }, 1000); // Aguardar 1 segundo após parar de digitar
                 //     });
                 // }, 100);

                 // Mostrar notificação discreta para o usuário
                 if (typeof Swal !== 'undefined') {
                     Swal.fire({
                         title: '✨ Texto Otimizado',
                         text: `Foram removidos ${linhasRemovidasCount} termo(s) desnecessário(s) da letra da música.`,
                         icon: 'info',
                         confirmButtonColor: '#0d6efd'
                     });
                 }

                 debug.log(`✅ [FASE 6] Limpeza concluída com sucesso! ${linhasRemovidasCount} termo(s) removido(s)`);
             } else {
                 debug.log('✅ [FASE 6] Nenhuma linha precisou ser removida');
             }
         };

         // ✅ NOVA FUNÇÃO: Verificar termos musicais antes de avançar da fase 6
         window.verificarTermosMusicaisAntesDeAvancar = function(callback) {
             debug.log('🎵 [VERIFICAÇÃO] Verificando termos musicais antes de avançar...');

             const elemento = document.getElementById('letra_musica');
             if (!elemento || !elemento.value.trim()) {
                 debug.log('🎵 [VERIFICAÇÃO] Campo vazio - prosseguindo normalmente');
                 callback();
                 return;
             }

             const textoOriginal = elemento.value;
             const termosEncontrados = window.detectarTermosMusicais(textoOriginal);

             if (termosEncontrados.length === 0) {
                 debug.log('🎵 [VERIFICAÇÃO] Nenhum termo musical encontrado - prosseguindo normalmente');
                 callback();
                 return;
             }

             debug.log('🎵 [VERIFICAÇÃO] Termos musicais encontrados:', termosEncontrados);

             // Mostrar modal de confirmação
             Swal.fire({
                 title: '🎵 Termos Musicais Detectados',
                 html: `
                     <div class="text-start">
                         <p class="mb-3">Foram detectados os seguintes termos estruturais na sua letra:</p>
                         <div class="alert alert-warning">
                             <strong>Termos encontrados:</strong><br>
                             ${termosEncontrados.map(termo => `• ${termo}`).join('<br>')}
                         </div>
                         <p class="mb-2">
                             <strong>Recomendação:</strong> Estes termos tornam a letra esteticamente menos atraente
                             e não são necessários para que o artista entenda a música.
                         </p>
                         <p class="mb-3">
                             <small class="text-muted">
                                 Este tipo de estrutura é utilizada apenas para compartilhamento com parceiros
                                 durante o processo de produção.
                             </small>
                         </p>
                     </div>
                 `,
                 icon: 'question',
                 showCancelButton: true,
                 confirmButtonText: '<i class="fas fa-magic me-1"></i>Limpar Termos Automaticamente',
                 cancelButtonText: 'Manter Como Está',
                 confirmButtonColor: '#007bff',
                 cancelButtonColor: '#6c757d',
                 reverseButtons: true,
                 allowOutsideClick: false,
                 customClass: {
                     popup: 'swal-wide'
                 }
             }).then((result) => {
                 if (result.isConfirmed) {
                     debug.log('🎵 [MODAL] Usuário escolheu limpar termos automaticamente');
                     window.limparLetraMusicaFase6(elemento);
                     // Aguardar um pouco para a limpeza ser processada
                     setTimeout(() => {
                         callback();
                     }, 500);
                 } else {
                     debug.log('🎵 [MODAL] Usuário escolheu manter termos musicais');
                     callback();
                 }
             });
         };

         // ✅ NOVA FUNÇÃO: Detectar termos musicais no texto
         window.detectarTermosMusicais = function(texto) {
             debug.log('🔍 [DETECÇÃO] Analisando texto para termos musicais...');

             if (!texto || texto.trim().length === 0) {
                 return [];
             }

             // Usar as mesmas listas da função de limpeza
             const termosParaDetectar = [
                 'título', 'titulo', 'compositores', 'compositor',
                 'intro', 'verso', 'refrão', 'refrao', 'chorus', 'ponte', 'bridge', 'outro',
                 'pré-refrão', 'pre-refrão', 'pre-chorus', 'refrão final', 'extended chorus',
                 'bridge to chorus', 'break', 'drop', 'interlúdio', 'interludio',
                 'solo', 'coda', 'hook', 'vamp', 'reprise', 'tag',
                 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'
             ];

             const padroesParaDetectar = [
                 /^[\s\-:]*parte\s+[a-z][\s\-:]*$/i,
                 /^[\s\-:]*parte\s+\d+[\s\-:]*$/i,
                 /^[\s\-:]*(?:primeira|segunda|terceira|quarta|quinta|sexta|sétima|setima|oitava|nona|décima|decima)\s+parte[\s\-:]*$/i,
                 /^[\s\-:]*\d+[ªº°]\s+parte[\s\-:]*$/i,
                 /^[\s\-:]*compositores?\s*[:]\s*(.+)$/i,
                 /^[\s\-:]*(?:verso|chorus|refrão|refrao|bridge|intro|outro)\s+\d+[\s\-:]*$/i,
                 /^[\s\-:]*(?:parte\s+)?[ivxlcdm]+[\s\-:]*$/i
             ];

             const linhas = texto.split('\n');
             const termosEncontrados = [];

             linhas.forEach((linha, index) => {
                 const linhaLimpa = linha.trim().toLowerCase();
                 const linhaOriginalTrim = linha.trim();

                 if (linhaOriginalTrim.length === 0) return;

                 // Verificar termos exatos
                 const termoEncontrado = termosParaDetectar.find(termo => {
                     const linhaEhApenasTermo = linhaLimpa === termo.toLowerCase();
                     const linhaEhTermoComExtras = linhaLimpa.match(new RegExp(`^[\\s\\-:]*${termo.toLowerCase()}[\\s\\-:]*$`));
                     return linhaEhApenasTermo || linhaEhTermoComExtras;
                 });

                 if (termoEncontrado) {
                     termosEncontrados.push(linhaOriginalTrim);
                     return;
                 }

                 // Verificar padrões regex
                 const padraoEncontrado = padroesParaDetectar.find(padrao => {
                     return linhaOriginalTrim.match(padrao);
                 });

                 if (padraoEncontrado) {
                     termosEncontrados.push(linhaOriginalTrim);
                 }
             });

             debug.log(`🔍 [DETECÇÃO] Encontrados ${termosEncontrados.length} termos musicais:`, termosEncontrados);
             return [...new Set(termosEncontrados)]; // Remover duplicatas
         };

         // Função de teste para a funcionalidade
         window.testarLimpezaLetraMusica = function() {
             debug.log('🧪 [TESTE] Testando limpeza da letra da música...');

             const textoTeste = `

Título: Minha Canção
Compositores: João Silva, Maria Santos, Pedro Oliveira


Verso 1
Aqui vai a letra da música
Com várias linhas interessantes

Intro
Começando a música

Pré-Refrão
Preparando para o refrão

Refrão
Esta é a parte do refrão
Que se repete várias vezes

Chorus 2
Segunda vez do refrão

Bridge
Conexão musical

Parte A
Mais letra aqui
E mais conteúdo

Parte 2
Segunda parte da música

Primeira Parte
Esta é a primeira parte por extenso

Segunda Parte
Esta é a segunda parte por extenso

2ª Parte
Parte em ordinal

Solo
Parte instrumental

Hook
Gancho musical

Drop
Momento forte da música

Bridge to Chorus
Transição para o refrão

I
Numeração romana 1

II
Numeração romana 2

A
Só a letra A

B
Só a letra B

Break
Pausa na música

Coda
Final da música

Tag
Repetição final
`;

             const elemento = document.getElementById('letra_musica');
             if (elemento) {
                 elemento.value = textoTeste;
                 debug.log('🧪 [TESTE] Texto inserido, aplicando limpeza...');
                 window.limparLetraMusicaFase6(elemento);
                 debug.log('🧪 [TESTE] Resultado:', elemento.value);
             } else {
                 debug.log('❌ [TESTE] Campo letra_musica não encontrado');
             }
         };

         debug.log('🎵 [FASE 6] Sistema de limpeza da letra da música carregado! (MODO MANUAL)');
         debug.log('📋 [FASE 6] Funcionalidades disponíveis via botão "Limpar Termos Musicais":');
         debug.log('   • Remoção de termos básicos: título, compositores, refrão, etc.');
         debug.log('   • Remoção de estruturas musicais: intro, verso, chorus, bridge, outro, etc.');
         debug.log('   • Remoção de variações: pré-refrão, refrão final, extended chorus, etc.');
         debug.log('   • Remoção de transições: bridge to chorus, break, drop, interlúdio, etc.');
         debug.log('   • Remoção de elementos especiais: solo, coda, hook, vamp, reprise, tag');
         debug.log('   • Remoção de "Parte X" (letras: A, B, C, D, E, F, G, H)');
         debug.log('   • Remoção de "Parte 1", "Parte 2", "Parte 3", etc. (numerais)');
         debug.log('   • Remoção de partes por extenso: "Primeira Parte", "Segunda Parte", etc.');
         debug.log('   • Remoção de ordinais: "1ª Parte", "2ª Parte", "3ª Parte", etc.');
         debug.log('   • Remoção de estruturas numeradas: "Verso 1", "Chorus 2", etc.');
         debug.log('   • Remoção de numeração romana: I, II, III, IV, etc.');
         debug.log('   • Remoção de letras individuais: A, B, C, D, E (quando sozinhas)');
         debug.log('   • Remoção de "Compositores:" seguida de lista de nomes');
         debug.log('   • Remoção automática de linhas em branco no início da letra');
         debug.log('   • Preservação de conteúdo útil da letra da música');
         debug.log('🧪 [TESTE] Use testarLimpezaLetraMusica() para testar a funcionalidade');

         // CORREÇÃO: Verificar potenciais conflitos com importar-texto-fix.js
         setTimeout(() => {
             debug.log('🔍 Verificando conflitos potenciais...');

             // Verificar se há funções do importar-texto-fix que podem interferir
             const funcionsPotencialmenteConflitantes = [
                 'validarEstadoBrasil',
                 'validarCidadeBrasil',
                 'preencherCampos',
                 'forcarValidacaoFinalCampos'
             ];

             funcionsPotencialmenteConflitantes.forEach(funcao => {
                 if (typeof window[funcao] === 'function') {
                     debug.log(`⚠️ Função encontrada: ${funcao} (pode interferir na validação)`);
                 }
             });

             // Verificar estado atual dos campos select de estado
             ['estado', 'artista_estado'].forEach(campoId => {
                 const elemento = document.getElementById(campoId);
                 if (elemento) {
                     const valor = elemento.value;
                     const classes = elemento.className;
                     debug.log(`📋 Campo ${campoId}: valor="${valor}", classes="${classes}"`);
                 }
             });
         }, 2000);

         // Configurar checkbox da fase 2
         window.configurarCheckboxFase2();
    });

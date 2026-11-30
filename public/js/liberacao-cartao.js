    // Botões de navegação para a etapa 10
    $('#btn-back-step10').click(function () {
        // 🔒 VERIFICAR SE NAVEGAÇÃO ESTÁ HABILITADA
        if ($(this).prop('disabled') || $(this).is(':hidden')) {
            debug.log('🚫 [NAVEGAÇÃO] Botão de retorno desabilitado na fase 10');
            return false;
        }
        // Sempre permitir voltar para a etapa 9, independente do estado de pagamento
        navigateToStep(10, 9);
    });

    // Botões de navegação para a etapa 11
    $('#btn-back-step11').click(function () {
        // Voltar para a etapa 10
        navigateToStep(11, 10);
    });

    // Botão para novo contrato
    $('#btn-novo-contrato').click(function () {
        // Recarregar a página para começar um novo contrato
        window.location.reload();
    });

    // Botão para download do contrato
    $('#btn-download-contrato').click(function () {
        // Implementar download do contrato
        debug.log('Download do contrato solicitado');
        // Aqui você pode implementar a lógica de download
    });

    // ===== EVENT LISTENERS REMOVIDOS - AGORA NO FINAL DO ARQUIVO =====
    // Os event listeners da Fase 11 foram movidos para o final do arquivo
    // para evitar conflitos e garantir que sejam executados por último



    // Função específica para preencher campos da Fase 5 (Artista)
    function preencherCamposArtista(dados) {
        debug.log('🔍 [FASE 5] Preenchendo campos do artista:', dados);

        // 🔒 PROTEÇÃO EXTRA: Filtrar apenas dados com prefixo artista_ ou mapeáveis para artista
        const dadosFiltrados = {};
        if (dados && typeof dados === 'object') {
            Object.keys(dados).forEach(key => {
                // Aceitar apenas chaves que começam com 'artista_' ou são campos mapeáveis
                if (key.startsWith('artista_') || ['nome_completo', 'nome_artistico', 'cpf', 'email', 'telefone', 'data_nascimento', 'cep', 'logradouro', 'numero', 'bairro', 'cidade', 'estado', 'complemento'].includes(key)) {
                    dadosFiltrados[key] = dados[key];
                }
            });
        }
        debug.log('🔒 [FASE 5] Dados filtrados para segurança:', dadosFiltrados);

        // Mapeamento específico para campos do artista
        const mapeamentoArtista = {
            'nome_completo': 'artista_nome_completo',
            'nome_artistico': 'artista_nome_artistico',
            'cpf': 'artista_cpf',
            'data_nascimento': 'artista_data_nascimento',
            'cep': 'artista_cep',
            'logradouro': 'artista_logradouro',
            'numero': 'artista_numero',
            'complemento': 'artista_complemento',
            'bairro': 'artista_bairro',
            'cidade': 'artista_cidade',
            'estado': 'artista_estado',
            'telefone': 'artista_telefone',
            'email': 'artista_email'
        };

        Object.keys(dadosFiltrados).forEach(campoExtraido => {
            const valor = dadosFiltrados[campoExtraido];
            const campoId = mapeamentoArtista[campoExtraido];

            if (valor && campoId) {
                const campo = document.getElementById(campoId);
                if (campo) {
                    debug.log(`✅ [FASE 5] Preenchendo ${campoId}: ${valor}`);
                    campo.value = valor;
                    campo.classList.remove('is-invalid');
                    campo.classList.add('is-valid');

                    // Aplicar máscaras específicas
                    if (campoId === 'artista_cpf' && typeof Inputmask !== 'undefined') {
                        Inputmask({"mask": "999.999.999-99"}).mask(campo);
                    }
                    if (campoId === 'artista_telefone' && typeof Inputmask !== 'undefined') {
                        Inputmask({"mask": "(99) 99999-9999"}).mask(campo);
                    }
                    if (campoId === 'artista_cep' && typeof Inputmask !== 'undefined') {
                        Inputmask({"mask": "99999-999"}).mask(campo);
                    }

                    // Trigger de eventos para validação
                    $(campo).trigger('blur');
                }
            }
        });

        // 🔄 Sincronizar com responsável após importação de dados
        setTimeout(function() {
            if (typeof sincronizarArtistaComResponsavel === 'function') {
                sincronizarArtistaComResponsavel();
            }
        }, 300);
    }

    // Sobrescrever a função preencherCampos para usar a específica quando necessário
    const originalPreencherCampos = window.preencherCampos;
    window.preencherCampos = function(dados, contexto = 'cedente') {
        // 🔒 PROTEÇÃO: Detectar automaticamente se os dados são da Fase 5 (artista)
        const camposArtista = ['artista_nome_completo', 'artista_nome_artistico', 'artista_cpf', 'artista_email'];
        const temCamposArtista = dados && Object.keys(dados).some(key => camposArtista.includes(key));

        if (contexto === 'artista' || temCamposArtista) {
            debug.log('🎯 [FASE 5] Usando função específica para artista (contexto:', contexto, ', detectado automaticamente:', temCamposArtista, ')');
            return preencherCamposArtista(dados);
        } else {
            debug.log('🎯 [FASE 1] Usando função original para cedente');
            return originalPreencherCampos ? originalPreencherCampos(dados) : null;
        }
    };
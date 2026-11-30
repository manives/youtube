// Inicialização da variável valorOriginalTaxa (mantida para compatibilidade de outros scripts)
window.valorOriginalTaxa = window.liberacaoAssets?.baseAmount || 4; // Valor em créditos
window.cupomAplicadoInfo = null; // Inicializar variável para informações do cupom

/**
 * ✅ Helper global: retorna o e-mail do Cedente Principal (Fase 3)
 * Prioridade: campo #email no DOM → backup no sessionStorage → string vazia
 * NUNCA usa responsavel_email para não confundir o destinatário do 2FA.
 */
window.getCedenteEmail = function () {
    // 1. Tentar ler diretamente do campo da Fase 3
    const emailDom = document.getElementById('email');
    if (emailDom && emailDom.value && emailDom.value.trim() !== '') {
        return emailDom.value.trim();
    }

    // 2. Fallback: backup salvo no sessionStorage pelo exportarDadosCedente()
    try {
        const backup = sessionStorage.getItem('backup_dados_cedente');
        if (backup) {
            const parsed = JSON.parse(backup);
            const emailBackup = parsed?.data?.email;
            if (emailBackup && emailBackup.trim() !== '') {
                return emailBackup.trim();
            }
        }
    } catch (e) { /* ignore */ }

    // 3. Sem e-mail encontrado
    return '';
};

// Aplicar configurações de pagamento quando a página carregar
document.addEventListener('DOMContentLoaded', function () {
    if (window.debug) debug.log('Aplicando configurações de pagamento...');

    const pixEnabled = window.paymentConfig?.pix_enabled !== false;
    const cardEnabled = window.paymentConfig?.card_enabled !== false;
    const freeEnabled = window.paymentConfig?.free_enabled !== false;
    const autoSelectSingle = window.paymentConfig?.auto_select_single !== false;

    // Debug detalhado
    if (window.debug) debug.log('Valores calculados:', {
        pixEnabled,
        cardEnabled,
        freeEnabled,
        autoSelectSingle,
        paymentConfig: window.paymentConfig
    });

    // Verificar se os botões existem no DOM
    const btnPix = document.getElementById('btn-pagar-pix');
    const btnCard = document.getElementById('btn-pagar-cartao');
    if (window.debug) debug.log('Botões no DOM:', {
        pixButton: btnPix ? 'Existe' : 'Não existe',
        cardButton: btnCard ? 'Existe' : 'Não existe'
    });

    // Contar formas de pagamento habilitadas (incluindo pagamentos gratuitos)
    const enabledPaymentMethods = [pixEnabled, cardEnabled, freeEnabled].filter(Boolean).length;

    if (window.debug) debug.log('Formas de pagamento:', {
        pix: pixEnabled,
        card: cardEnabled,
        free: freeEnabled,
        enabledCount: enabledPaymentMethods,
        autoSelect: autoSelectSingle
    });

    // Se nenhuma forma de pagamento estiver habilitada, mostrar erro
    if (enabledPaymentMethods === 0) {
        if (window.debug) debug.error('Nenhuma forma de pagamento habilitada!');

        // Mostrar aviso na interface
        const paymentButtonsContainer = document.querySelector('.payment-buttons');
        if (paymentButtonsContainer) {
            paymentButtonsContainer.innerHTML = `
          <div class="alert alert-danger text-center">
            <i class="fas fa-exclamation-triangle me-2"></i>
            <strong>Erro de Configuração:</strong><br>
            Nenhuma forma de pagamento está disponível no momento.<br>
            Entre em contato com o suporte técnico.
          </div>
        `;
        }
        return;
    }

    // Caso especial: apenas pagamentos gratuitos habilitados
    if (!pixEnabled && !cardEnabled && freeEnabled) {
        if (window.debug) debug.log('Apenas pagamentos gratuitos habilitados - aguardando cupom');
        // A mensagem já é exibida pelo Blade, apenas aguardar aplicação de cupom
        return;
    }

    // Se apenas uma forma de pagamento estiver habilitada e auto-select estiver ativo
    if (enabledPaymentMethods === 1 && autoSelectSingle) {
        if (window.debug) debug.log('Aplicando seleção automática para forma única de pagamento');

        // Ajustar layout para pagamento único
        const paymentButtonsContainer = document.querySelector('.payment-buttons');
        if (paymentButtonsContainer) {
            paymentButtonsContainer.style.justifyContent = 'center';

            // Encontrar o botão habilitado e centralizar
            const enabledButton = paymentButtonsContainer.querySelector('button:not([style*="display: none"])');
            if (enabledButton) {
                enabledButton.style.maxWidth = '400px';
                enabledButton.style.margin = '0 auto';
            }
        }
    } else if (enabledPaymentMethods > 1) {
        if (window.debug) debug.log('Múltiplas formas de pagamento habilitadas - layout normal');

        // Garantir que ambos os botões estejam visíveis
        const paymentButtonsContainer = document.querySelector('.payment-buttons');
        if (paymentButtonsContainer) {
            paymentButtonsContainer.style.justifyContent = 'space-between';

            // Verificar visibilidade de cada botão
            if (btnPix && pixEnabled) {
                btnPix.style.display = '';
                if (window.debug) debug.log('Botão PIX mantido visível');
            }
            if (btnCard && cardEnabled) {
                btnCard.style.display = '';
                if (window.debug) debug.log('Botão CARTÃO mantido visível');
            }
        }
    }

    // Validação específica para pagamentos gratuitos
    if (!freeEnabled) {
        if (window.debug) debug.log('Pagamentos gratuitos desabilitados');

        // Remover funcionalidade de cupons de 100% se pagamentos gratuitos estiverem desabilitados
        const originalValidarCupom = window.validarCupom;
        if (typeof originalValidarCupom === 'function') {
            window.validarCupom = function (cupomData) {
                if (cupomData.percentual_desconto === 100) {
                    if (window.debug) debug.warn('[AVISO] Cupom de 100% bloqueado - pagamentos gratuitos desabilitados');
                    return {
                        success: false,
                        message: 'Cupons de desconto total não estão disponíveis no momento.'
                    };
                }
                return originalValidarCupom(cupomData);
            };
        }
    }
});

// Chamar na inicialização
// ✅ CORREÇÃO: Definir função atualizarValorOriginalTaxaDisplay antes de usar
function atualizarValorOriginalTaxaDisplay() {
    if (window.debug) debug.log('Atualizando displays com o valor original:', window.valorOriginalTaxa);

    // Calcular valor com desconto se houver cupom aplicado
    let valorFinal = window.valorOriginalTaxa;
    let valorDesconto = 0;

    if (window.cupomAplicadoInfo) {
        if (window.debug) debug.log('Cupom aplicado:', window.cupomAplicadoInfo);

        if (window.cupomAplicadoInfo.percentual_desconto && window.cupomAplicadoInfo.percentual_desconto > 0) {
            valorDesconto = (window.valorOriginalTaxa * window.cupomAplicadoInfo.percentual_desconto) / 100;
            if (window.debug) debug.log('Desconto calculado (percentual):', valorDesconto);
        } else if (window.cupomAplicadoInfo.valor_desconto > 0) {
            valorDesconto = window.cupomAplicadoInfo.valor_desconto;
            if (window.debug) debug.log('Desconto fixo:', valorDesconto);
        }

        valorFinal = Math.max(0, window.valorOriginalTaxa - valorDesconto);
        if (window.debug) debug.log('Valor final após desconto:', valorFinal);

        // Se o cupom for de 100%, mostrar o botão de pagamento grátis
        if (window.cupomAplicadoInfo.percentual_desconto === 100 || valorFinal === 0) {
            $('.payment-buttons').hide();
            $('#pagamento-gratis-container').show();
            // 🆓 CUPOM 100%: Aplicar controle específico da fase 10
            if (typeof verificarCupomGratuitoFase10 === 'function') verificarCupomGratuitoFase10();
        } else {
            $('.payment-buttons').show();
            $('#pagamento-gratis-container').hide();
            // 💰 CUPOM NORMAL: Aplicar controle padrão da fase 10
            if (typeof verificarCupomGratuitoFase10 === 'function') verificarCupomGratuitoFase10();
        }
    }

    // Atualizar taxa de processamento no banner
    $('#taxa-processamento-original').text(`${window.valorOriginalTaxa} crédito(s)`);

    // Disparar atualizarResumoLiberacao para sincronizar o resumo
    if (typeof atualizarResumoLiberacao === 'function') {
        atualizarResumoLiberacao();
    }
}

$(document).ready(function () {
    atualizarValorOriginalTaxaDisplay();

    function getCompositoresDinamicos() {
        if (window.compositoresImportados && window.compositoresImportados.length > 0) {
            return window.compositoresImportados;
        }
        
        const compositores = [];
        $('#compositores_existentes .composer-item').each(function() {
            let nomeItem = '';
            const textoItem = $(this).find('p').text();
            
            if (textoItem && textoItem.includes(' - ')) {
                nomeItem = textoItem.split(' - ')[0].trim();
            } else {
                const spanNome = $(this).find('.composer-name, .composer-name-label, #compositor_principal_nome').text().trim();
                nomeItem = spanNome || (textoItem ? textoItem.trim() : '');
            }
            
            const percentual = $(this).find('.percentage-badge').text().replace('%', '').trim();
            
            if (nomeItem) {
                compositores.push({
                    nome: nomeItem,
                    percentual: percentual
                });
            }
        });
        
        return compositores.length > 0 ? compositores : (window.compositores || []);
    }

    // Função central para coletar todos os dados da liberação
    function getLiberaFacilData() {
        return {
            // Cedente
            nome: $('#nome_completo').val(),
            artistico: $('#nome_artistico').val(),
            cpf: $('#cpf').val(),
            rg: $('#rg').val(),
            org_expeditor: $('#org_expeditor').val(),
            data_nascimento: $('#data_nascimento').val(),
            cep: $('#cep').val(),
            bairro: $('#bairro').val(),
            cidade: $('#cidade').val(),
            uf: $('#estado').val(),
            logradouro: $('#logradouro').val(),
            numero: $('#numero').val(),
            email: $('#email').val(),
            telefone: $('#telefone').val(),
            
            // Artista
            artistaCompleto: $('#artista_nome_completo').val(),
            artistaNome: $('#artista_nome_artistico').val(),
            artistaCpf: $('#artista_cpf').val(),
            artistaNascimento: $('#artista_data_nascimento').val(),
            artistaEndereco: $('#artista_logradouro').val(),
            artistaNumero: $('#artista_numero').val(),
            artistaComplemento: $('#artista_complemento').val(),
            artistaBairro: $('#artista_bairro').val(),
            artistaCidade: $('#artista_cidade').val(),
            artistaUf: $('#artista_estado').val(),
            artistaCep: $('#artista_cep').val(),
            artistaEmail: $('#artista_email').val(),
            artistaTelefone: $('#artista_telefone').val(),
            
            // Obra
            tituloMusica: $('#titulo_musica').val(),
            tipoLiberacao: $('#tipo_liberacao').val(),
            formatoDisponibilidade: $('#formato_disponibilidade').val(),
            vigenciaLiberacao: $('#vigencia_liberacao').val(),
            percentualCedido: $('#percentual_cedido').val() || '100',
            letraMusica: $('#letra_musica').val(),
            
            // Responsável
            artistaEResponsavel: window.artistaEResponsavel !== undefined ? window.artistaEResponsavel : true,
            responsavelNomeCompleto: $('#responsavel_nome_completo').val(),
            responsavelCpf: $('#responsavel_cpf').val(),
            responsavelDataNascimento: $('#responsavel_data_nascimento').val(),
            responsavelEndereco: $('#responsavel_logradouro').val(),
            responsavelNumero: $('#responsavel_numero').val(),
            responsavelComplemento: $('#responsavel_complemento').val(),
            responsavelBairro: $('#responsavel_bairro').val(),
            responsavelCidade: $('#responsavel_cidade').val(),
            responsavelUf: $('#responsavel_estado').val(),
            responsavelCep: $('#responsavel_cep').val(),
            responsavelEmail: $('#responsavel_email').val(),
            responsavelTelefone: $('#responsavel_telefone').val(),
            
            // Favorecido
            favorecido_nome: $('#favorecido_nome').val(),
            favorecido_chave_pix: $('#favorecido_chave_pix').val(),
            favorecido_num_parcelas: $('#favorecido_num_parcelas').val(),
            favorecido_data_primeira: $('#favorecido_data_primeira').val(),
            valor_onus: $('#valor_onus').val(),
            
            // Outros
            assinatura_digital: window.assinaturaDigitalSelecionada === true || $('#assinatura-digital').is(':checked'),
            compositores: JSON.stringify(getCompositoresDinamicos()),
            clausulas: JSON.stringify(window.clausulasExtras || []),
            codigo_cupom: $('#codigo_cupom_hidden').val() || $('#codigo_cupom').val() || (window.cupomAplicadoInfo ? window.cupomAplicadoInfo.codigo : null) || (sessionStorage.getItem('cupomInfo') ? JSON.parse(sessionStorage.getItem('cupomInfo')).codigo : null)
        };
    }

    // Botão para gerar com créditos
    $(document).on('click', '#btn-gerar-com-creditos', function (e) {
        if (window.isProcessingPayment) {
            e.preventDefault();
            return;
        }
        window.isProcessingPayment = true;
        
        const $btn = $(this);
        const originalHtml = $btn.html();

        // 1. Desabilitar TODOS os botões da área de pagamento e mostrar loading
        $('.payment-buttons button, #btn-gerar-com-creditos, #btn-pagar-pix, #btn-pagar-cartao').prop('disabled', true);
        $btn.html('<i class="fas fa-spinner fa-spin me-2"></i>Gerando...');

        // 2. Coletar dados
        const formData = getLiberaFacilData();
        if (window.debug) debug.log('Enviando dados para geração via créditos:', formData);

        // 3. AJAX
        $.ajax({
            url: '/licenciamento/gerar-com-creditos',
            type: 'POST',
            data: {
                _token: $('meta[name="csrf-token"]').attr('content'),
                system: 'liberafacil',
                payment_id: window.currentOrderId || sessionStorage.getItem('currentOrderId'),
                ...formData
            },
            success: function (response) {
                if (response.success) {
                    // 1. Salvar estado de pagamento para habilitar botão de gerar
                    sessionStorage.setItem('pagamentoRealizado', 'true');
                    localStorage.setItem('pagamentoRealizado', 'true');
                    sessionStorage.setItem('currentOrderId', response.order_id);
                    localStorage.setItem('currentOrderId', response.order_id);
                    window.pagamentoRealizado = true;
                    window.currentOrderId = response.order_id;

                    // ✅ ATUALIZAR SALDO DE CRÉDITOS NO MENU
                    if (response.credits_remaining !== undefined) {
                        $('.user-balance-value').text(response.credits_remaining);
                        window.userCredits = response.credits_remaining;
                        if (window.debug) debug.log('💰 [CRÉDITOS] Saldo atualizado no menu:', response.credits_remaining);
                    }

                    // Armazenar URL do contrato para uso após validação da assinatura
                    if (response.file_url) {
                        sessionStorage.setItem('pendingContractUrl', response.file_url);
                        sessionStorage.setItem('pendingContractName', response.file_name);
                        if (response.public_access_url) {
                            sessionStorage.setItem('pendingPublicAccessUrl', response.public_access_url);
                        }
                        if (response.contracts) {
                            sessionStorage.setItem('pendingContractsList', JSON.stringify(response.contracts));
                        }
                    }

                    // Verificar se tem assinatura requerida
                    const temAssinaturaDigital = window.assinaturaDigitalSelecionada === true || $('#assinatura-digital').is(':checked');

                    if (temAssinaturaDigital) {
                        if (window.debug) debug.log('[DEBUG CRÉDITOS] Tem assinatura digital, configurando order_id e email para OTP');
                        // Configurar o modal de assinatura digital
                        $('#order_id_assinatura').val(response.order_id);
                        
                        // ✅ Sempre usar o email do Cedente Principal (Fase 3), nunca o do Responsável
                        const emailCedente = window.getCedenteEmail();
                        $('#email-assinatura').text(emailCedente);
                        
                        // Feedback rápido
                        Swal.fire({
                            icon: 'success',
                            title: 'Pagamento Concluído!',
                            text: 'Sua assinatura digital requer um código de validação.',
                            confirmButtonText: 'Continuar',
                            confirmButtonColor: '#28a745'
                        }).then(() => {
                            const assinaturaModalElement = document.getElementById('modalAssinaturaDigital');
                            if (assinaturaModalElement) {
                                const assinaturaModal = new bootstrap.Modal(assinaturaModalElement);
                                assinaturaModal.show();
                            }
                            window.isProcessingPayment = false;
                        });
                    } else {
                        // Sem assinatura digital - Fluxo normal
                        if (typeof window.lfShowStep11 === 'function') {
                            window.lfShowStep11(response.file_url, response.file_name, response.contracts_count, response.public_access_url, response.contracts);
                        } else {
                            // Fallback se a função não estiver carregada (redundância)
                            $('#step10').hide();
                            $('#step11').addClass('lf-force-block').fadeIn(600);
                            Swal.fire('Contrato Gerado!', 'Seus créditos foram debitados.', 'success');
                        }
                        window.isProcessingPayment = false;
                    }
                } else {
                    const erroMsg = response.message || 'Erro ao processar créditos.';
                    console.error('[CRÉDITOS] Erro do servidor:', response);
                    Swal.fire('Erro', erroMsg, 'error');
                    $('.payment-buttons button, #btn-gerar-com-creditos, #btn-pagar-pix, #btn-pagar-cartao').prop('disabled', false);
                    $btn.html(originalHtml);
                    window.isProcessingPayment = false;
                }
            },
            error: function (xhr) {
                console.error('[CRÉDITOS] Erro HTTP:', xhr.status, xhr.responseText);
                let msg = 'Erro ao processar geração via créditos.';
                if (xhr.status === 402) {
                    msg = 'Saldo de créditos insuficiente.';
                } else if (xhr.status === 422) {
                    msg = xhr.responseJSON?.message || 'Dados inválidos. Verifique os campos obrigatórios.';
                } else if (xhr.responseJSON && xhr.responseJSON.message) {
                    msg = xhr.responseJSON.message;
                } else if (xhr.status === 500) {
                    msg = 'Erro interno no servidor. Por favor, tente novamente.';
                } else {
                    msg = 'Erro desconhecido. Tente novamente.';
                }
                
                Swal.fire('Erro', msg, 'error');
                $('.payment-buttons button, #btn-gerar-com-creditos, #btn-pagar-pix, #btn-pagar-cartao').prop('disabled', false);
                $btn.html(originalHtml);
                window.isProcessingPayment = false;
            }
        });
    });

    /**
     * ✅ FUNÇÃO UNIVERSAL DE SUCESSO (Fase 11)
     * Garante visibilidade e carregamento do contrato em qualquer situação.
     */
    /**
     * ✅ FUNÇÃO UNIVERSAL DE SUCESSO (Fase 11) - FLUXO ORIGINAL RESTAURADO
     * Garante visibilidade, interatividade e carregamento do contrato.
     */
    window.lfShowStep11 = function(pdfUrl, fileName, contractsCount, publicAccessUrl = null, contractsList = null) {
        if (window.debug) debug.log('🎯 [SUCESSO] Chamando window.lfShowStep11 (Fluxo Original):', { pdfUrl, fileName, contractsCount, publicAccessUrl, contractsList });

        // Salvar estado na sessão para restaurar em caso de F5
        if (pdfUrl) sessionStorage.setItem('pendingContractUrl', pdfUrl);
        if (fileName) sessionStorage.setItem('pendingContractName', fileName);
        if (contractsCount) sessionStorage.setItem('pendingContractsCount', contractsCount);
        if (publicAccessUrl) sessionStorage.setItem('pendingPublicAccessUrl', publicAccessUrl);
        if (!contractsList && sessionStorage.getItem('pendingContractsList')) {
            try {
                contractsList = JSON.parse(sessionStorage.getItem('pendingContractsList'));
            } catch (e) {}
        }
        if (contractsList) sessionStorage.setItem('pendingContractsList', JSON.stringify(contractsList));

        // ✅ SALVAMENTO AUTOMÁTICO E TRANSPARENTE
        if (window.debug) debug.log('🤖 [AUTO-SAVE] Iniciando sincronização automática de perfis...');
        try {
            exportarDadosCedente(true);
            exportarDadosLiberacao(true);
            exportarDadosArtista(true);
            exportarDadosResponsavel(true);
        } catch (e) {
            console.error('⚠️ [AUTO-SAVE] Erro no salvamento automático:', e);
        }

        // 1. Limpeza robusta de overlays e backdrops (com proteção contra erros)
        try {
            if (typeof window.limparTodosOverlaysEBackdrops === 'function') {
                window.limparTodosOverlaysEBackdrops();
            } else if (typeof limparTodosOverlaysEBackdrops === 'function') {
                limparTodosOverlaysEBackdrops();
            }
        } catch (e) {
            console.error('⚠️ [SUCESSO] Erro ao limpar overlays:', e);
        }

        // 2. Forçar exibição da Fase 11
        try {
            $('.form-section').hide().removeClass('lf-force-block d-block').attr('style', 'display: none !important');
            const $step11 = $('#step11');
            if ($step11.length) {
                // Forçar display block com prioridade máxima
                $step11.addClass('lf-force-block').attr('style', 'display: block !important');
                $step11.show(); // Fallback jQuery
                if (window.debug) debug.log('🎯 [SUCESSO] Fase 11 forçada para exibição');
            } else {
                debug.error('❌ [SUCESSO] Elemento #step11 não encontrado no DOM!');
            }
        } catch (e) {
            console.error('⚠️ [SUCESSO] Erro ao exibir Fase 11:', e);
        }

        // 3. Configurar botões com a URL do PDF
        if (pdfUrl) {
            try {
                // Botão VISUALIZAR CONTRATO (Nova Aba)
                const $btnVer = $('#btn-gerar-contrato-pos-pagamento');
                if ($btnVer.length) {
                    $btnVer.off('click').on('click', function(e) {
                        e.preventDefault();
                        window.open(pdfUrl, '_blank');
                    }).html('<i class="fas fa-file-pdf me-2"></i>VISUALIZAR CONTRATO');
                }

                // Fallback para outros locais de download
                $('#downloadContratoStep11').attr('href', pdfUrl).attr('download', fileName || 'contrato.pdf');
                $('#downloadContrato').attr('href', pdfUrl).attr('download', fileName || 'contrato.pdf');
            } catch (e) {
                console.error('⚠️ [SUCESSO] Erro ao configurar botões de PDF:', e);
            }
        }

        // ✅ 3.1. Configurar URL de Compartilhamento
        if (contractsList && contractsList.length > 1) {
            $('#single-share-wrapper').hide();
            $('#contracts-multi-container').show();
            let multiHtml = '';
            contractsList.forEach(c => {
                multiHtml += `
                    <div class="d-flex align-items-center justify-content-between p-2.5 rounded-3 bg-dark bg-opacity-50 border border-white-10 mb-2" style="background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.15); border-radius: 12px; padding: 12px;">
                        <div class="text-white text-truncate me-2" style="font-size: 13.5px;">
                            <i class="fas fa-file-signature text-success me-2"></i>
                            <strong>${c.composer_name || 'Compositor'}</strong>
                        </div>
                        <div class="d-flex gap-2">
                            ${c.file_url ? `<a href="${c.file_url}" target="_blank" class="btn btn-sm btn-outline-light rounded-pill px-3 py-1.5" style="font-size: 11px;"><i class="fas fa-eye me-1"></i> Ver</a>` : ''}
                            <button type="button" class="btn btn-sm btn-success rounded-pill px-3 py-1.5 btn-copy-multi-share" data-url="${c.share_url}" style="font-size: 11px;"><i class="fas fa-copy me-1"></i> Copiar Link</button>
                        </div>
                    </div>
                `;
            });
            $('#contracts-multi-list').html(multiHtml);
            $('.btn-copy-multi-share').off('click').on('click', function(e) {
                e.preventDefault();
                const urlToCopy = $(this).data('url');
                const $btnThis = $(this);
                navigator.clipboard.writeText(urlToCopy).then(() => {
                    const origHtml = $btnThis.html();
                    $btnThis.html('<i class="fas fa-check me-1"></i> Copiado!');
                    $('#copy-feedback').fadeIn(200);
                    setTimeout(() => {
                        $btnThis.html(origHtml);
                        $('#copy-feedback').fadeOut(200);
                    }, 2500);
                });
            });
            $('.sharing-section').show();
        } else if (publicAccessUrl) {
            $('#contracts-multi-container').hide();
            $('#single-share-wrapper').show();
            if (window.debug) debug.log('🔗 [SUCESSO] Populando URL de compartilhamento:', publicAccessUrl);
            $('#contract-share-url').val(publicAccessUrl);
            $('.sharing-section').show(); // Garantir que a seção esteja visível
        } else {
            $('.sharing-section').hide();
        }

        // 4. Configurar BOTÕES DE SALVAMENTO DE DADOS (Cedente, Liberação, Artista e Responsável)
        try {
            $('#btn-salvar-dados-liberacao').off('click').on('click', function() {
                exportarDadosLiberacao();
            });
            $('#btn-salvar-dados-cedente').off('click').on('click', function() {
                exportarDadosCedente();
            });
            $('#btn-salvar-dados-artista').off('click').on('click', function() {
                exportarDadosArtista();
            });
            $('#btn-salvar-dados-responsavel').off('click').on('click', function() {
                exportarDadosResponsavel();
            });
        } catch (e) {
            console.error('⚠️ [SUCESSO] Erro ao configurar botões de salvamento:', e);
        }

        // 5. Atualizar contador se fornecido
        if (contractsCount !== undefined) {
             const $count = $('.contracts-count');
             if ($count.length) $count.text(contractsCount);
        }

        // 6. Garantir interatividade (watchdog original)
        setTimeout(() => {
            try {
                if (typeof verificarInteratividadeFase11 === 'function') {
                    verificarInteratividadeFase11();
                }
            } catch (e) { }
        }, 500);

        // 7. Feedback visual
        Swal.fire({
            icon: 'success',
            title: 'Contrato Gerado com Sucesso!',
            text: 'O documento está pronto. Salve seus dados abaixo para segurança.',
            confirmButtonColor: '#10b981',
            confirmButtonText: 'Excelente'
        });

        // 8. Scroll para o topo
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // ✅ 9. CONFIGURAR OUVINTES DE EVENTO PARA FASE 11 (Cópia e Novo Contrato)
        configurarEventosFase11();
    };

    /**
     * ✅ CONFIGURAÇÃO DE EVENTOS DA FASE 11 (Cópia e Reinício)
     */
    function configurarEventosFase11() {
        // Cópia do Link
        $(document).off('click', '#btn-copy-share-url').on('click', '#btn-copy-share-url', function(e) {
            e.preventDefault();
            const $btn = $(this);
            const $input = $('#contract-share-url');
            const url = $input.val() || '';

            if (!url) return;

            const originalHtml = $btn.html();
            
            // Mecânica de Cópia Standard (Seleção Física)
            const inputRaw = document.getElementById('contract-share-url');
            if (inputRaw) {
                inputRaw.focus();
                inputRaw.select();
                inputRaw.setSelectionRange(0, 99999);
            }

            try {
                const successful = document.execCommand('copy');
                if (successful) {
                    mostrarFeedbackCopiaTotal($btn, originalHtml);
                } else {
                    throw new Error();
                }
            } catch (err) {
                if (navigator.clipboard) {
                    navigator.clipboard.writeText(url).then(() => {
                        mostrarFeedbackCopiaTotal($btn, originalHtml);
                    });
                }
            }
        });

        // Novo Contrato (Reset Absoluto)
        $(document).off('click', '#btn-novo-contrato-central').on('click', '#btn-novo-contrato-central', function(e) {
            e.preventDefault();
            if (typeof window.doLfNewContract === 'function') {
                window.doLfNewContract();
            } else {
                localStorage.clear();
                sessionStorage.clear();
                window.location.reload();
            }
        });
    }

    /**
     * ✅ FEEDBACK VISUAL DE CÓPIA (Com Toast Redundante)
     */
    function mostrarFeedbackCopiaTotal($btn, originalHtml) {
        // Alerta Toast (SweetAlert2)
        const Toast = Swal.mixin({
            toast: true,
            position: 'bottom-end',
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true,
            backdrop: false
        });

        Toast.fire({
            icon: 'success',
            title: 'Link copiado com sucesso!'
        });

        // Mudança no Botão
        $btn.html('<i class="fas fa-check me-2"></i> COPIADO!')
            .addClass('btn-light text-success')
            .removeClass('btn-success');
        
        $('#copy-feedback').fadeIn(200);

        setTimeout(() => {
            $btn.html(originalHtml)
                .removeClass('btn-light text-success')
                .addClass('btn-success');
            $('#copy-feedback').fadeOut(200);
        }, 3000);
    }

    /**
     * ✅ FUNÇÃO PARA SALVAR DADOS DO CEDENTE (Fases 1, 2 e 3)
     */
    function exportarDadosCedente(silencioso = false) {
        silencioso = silencioso === true;
        let nome = $('#nome_completo').val();
        let data = null;

        const backup = sessionStorage.getItem('backup_dados_cedente');
        
        if (backup && ($('#step11').is(':visible') || !$('#nome_completo').val())) {
            const parsed = JSON.parse(backup);
            nome = parsed.nome;
            data = parsed.data;
            if (window.debug) debug.log('🔄 Lendo dados do Cedente a partir do backup da sessão...');
        } else if (nome || $('#cpf').val()) {
            if (window.debug) debug.log('💾 Lendo dados do Cedente a partir do formulário...');
            data = {
                "tipo_pessoa": "PF",
                "nome": $('#nome_completo').val(),
                "nome_artistico": $('#nome_artistico').val(),
                "cpf": $('#cpf').val(),
                "rg": $('#rg').val(),
                "org_expeditor": $('#org_expeditor').val(),
                "data_nascimento": $('#data_nascimento').val(),
                "nacionalidade": $('#nacionalidade').val(),
                "cep": $('#cep').val(),
                "logradouro": $('#logradouro').val(),
                "numero": $('#numero').val(),
                "complemento": $('#complemento').val(),
                "bairro": $('#bairro').val(),
                "cidade": $('#cidade').val(),
                "estado": $('#estado').val(),
                "email": $('#email').val(),
                "phone": $('#telefone').val(),
                "whatsapp": $('#whatsapp').val(),
                "redes_sociais": $('#redes_sociais').val(),
                "dataSalvamento": new Date().toISOString()
            };
            sessionStorage.setItem('backup_dados_cedente', JSON.stringify({ nome, data }));
        }

        if (!nome || !data) {
            if (!silencioso) Swal.fire('Aviso', 'Nenhum dado encontrado para salvar.', 'info');
            return;
        }

        salvarPerfilNoBanco(data, 'cedente', nome, null, silencioso);
    }
    window.exportarDadosCedente = exportarDadosCedente;

    /**
     * ✅ FUNÇÃO PARA SALVAR DADOS DA LIBERAÇÃO (Fases 4, 7, 8 e 9)
     */
    function exportarDadosLiberacao(silencioso = false) {
        silencioso = silencioso === true;
        let titulo = $('#titulo_musica').val();
        let data = null;

        const backup = sessionStorage.getItem('backup_dados_liberacao');

        if (backup && ($('#step11').is(':visible') || !titulo)) {
            const parsed = JSON.parse(backup);
            titulo = parsed.titulo;
            data = parsed.data;
            if (window.debug) debug.log('🔄 Lendo dados da Liberação a partir do backup da sessão...');
        } else if (titulo || $('#tipo_liberacao').val()) {
            titulo = titulo || 'Liberação Sem Título';
            if (window.debug) debug.log('💾 Lendo dados da Liberação a partir do formulário...');
            
            let cronograma = [];
            if (typeof window.obterCronogramaAtual === 'function') {
                cronograma = window.obterCronogramaAtual();
            }

            data = {
                "fase4": {
                    "tipo_liberacao": $('#tipo_liberacao').val(),
                    "valor_onus": $('#valor_onus').val(),
                    "vigencia_liberacao": $('#vigencia_liberacao').val(),
                    "formato_disponibilidade": $('#formato_disponibilidade').val(),
                    "data_liberacao": $('#data_liberacao').val(),
                    "favorecido_nome": $('#favorecido_nome').val(),
                    "favorecido_chave_pix": $('#favorecido_chave_pix').val(),
                    "favorecido_num_parcelas": $('#favorecido_num_parcelas').val(),
                    "favorecido_data_primeira": $('#favorecido_data_primeira').val(),
                    "favorecido_cronograma": cronograma
                },
                "fase5": {
                    "artista_nome_artistico": $('#artista_nome_artistico').val() || '',
                    "artista_nome_completo": $('#artista_nome_completo').val() || '',
                    "artista_cpf": $('#artista_cpf').val() || '',
                    "artista_data_nascimento": $('#artista_data_nascimento').val() || '',
                    "artista_cep": $('#artista_cep').val() || '',
                    "artista_logradouro": $('#artista_logradouro').val() || '',
                    "artista_numero": $('#artista_numero').val() || '',
                    "artista_complemento": $('#artista_complemento').val() || '',
                    "artista_bairro": $('#artista_bairro').val() || '',
                    "artista_cidade": $('#artista_cidade').val() || '',
                    "artista_estado": $('#artista_estado').val() || '',
                    "artista_telefone": $('#artista_telefone').val() || '',
                    "artista_email": $('#artista_email').val() || ''
                },
                "fase6": {
                    "responsavel_nome_completo": $('#responsavel_nome_completo').val() || '',
                    "responsavel_cpf": $('#responsavel_cpf').val() || '',
                    "responsavel_data_nascimento": $('#responsavel_data_nascimento').val() || '',
                    "responsavel_cep": $('#responsavel_cep').val() || '',
                    "responsavel_logradouro": $('#responsavel_logradouro').val() || '',
                    "responsavel_numero": $('#responsavel_numero').val() || '',
                    "responsavel_complemento": $('#responsavel_complemento').val() || '',
                    "responsavel_bairro": $('#responsavel_bairro').val() || '',
                    "responsavel_cidade": $('#responsavel_cidade').val() || '',
                    "responsavel_estado": $('#responsavel_estado').val() || '',
                    "responsavel_telefone": $('#responsavel_telefone').val() || '',
                    "responsavel_email": $('#responsavel_email').val() || ''
                },
                "fase7": {
                    "titulo_musica": $('#titulo_musica').val(),
                    "letra_musica": $('#letra_musica').val()
                },
                "fase8": {
                    "clausulas": window.clausulasExtras || []
                },
                "fase9": {
                    "compositores": getCompositoresDinamicos(),
                    "percentuais_iguais": $('#percentuais_iguais_sim').is(':checked') ? "sim" : "nao"
                }
            };
            sessionStorage.setItem('backup_dados_liberacao', JSON.stringify({ titulo, data }));
        }

        if (!data) {
            if (!silencioso) Swal.fire('Aviso', 'Nenhum dado encontrado para salvar.', 'info');
            return;
        }

        const profileId = window.lastSelectedLiberacaoId || null;
        salvarPerfilNoBanco(data, 'liberacao', titulo, profileId, silencioso);
    }
    window.exportarDadosLiberacao = exportarDadosLiberacao;

    /**
     * ✅ FUNÇÃO PARA SALVAR DADOS DO ARTISTA (Fase 5)
     */
    function exportarDadosArtista(silencioso = false) {
        silencioso = silencioso === true;
        let nome = $('#artista_nome_completo').val() || $('#artista_nome_artistico').val();
        let data = null;

        const backup = sessionStorage.getItem('backup_dados_artista');

        if (backup && ($('#step11').is(':visible') || !nome)) {
            const parsed = JSON.parse(backup);
            nome = parsed.nome;
            data = parsed.data;
            if (window.debug) debug.log('🔄 Lendo dados do Artista a partir do backup da sessão...');
        } else if (nome) {
            if (window.debug) debug.log('💾 Lendo dados do Artista a partir do formulário...');
            data = {
                "tipo_pessoa": "PF",
                "nome": $('#artista_nome_completo').val(),
                "nome_artistico": $('#artista_nome_artistico').val(),
                "cpf": $('#artista_cpf').val(),
                "data_nascimento": $('#artista_data_nascimento').val(),
                "cep": $('#artista_cep').val(),
                "logradouro": $('#artista_logradouro').val(),
                "numero": $('#artista_numero').val(),
                "complemento": $('#artista_complemento').val(),
                "bairro": $('#artista_bairro').val(),
                "cidade": $('#artista_cidade').val(),
                "estado": $('#artista_estado').val(),
                "phone": $('#artista_telefone').val(),
                "email": $('#artista_email').val(),
                "dataSalvamento": new Date().toISOString()
            };
            sessionStorage.setItem('backup_dados_artista', JSON.stringify({ nome, data }));
        }

        if (!nome || !data) {
             if (!silencioso) Swal.fire('Erro', 'Preencha o nome do artista antes de salvar.', 'error');
             return;
        }

        const profileId = window.lastSelectedArtistaId || null;
        salvarPerfilNoBanco(data, 'artista', nome, profileId, silencioso);
    }
    window.exportarDadosArtista = exportarDadosArtista;

    /**
     * ✅ FUNÇÃO PARA SALVAR DADOS DO RESPONSÁVEL (Fase 6)
     */
    function exportarDadosResponsavel(silencioso = false) {
        silencioso = silencioso === true;
        let nome = $('#responsavel_nome_completo').val();
        let data = null;

        const backup = sessionStorage.getItem('backup_dados_responsavel');

        if (backup && ($('#step11').is(':visible') || !nome)) {
            const parsed = JSON.parse(backup);
            nome = parsed.nome;
            data = parsed.data;
            if (window.debug) debug.log('🔄 Lendo dados do Responsável a partir do backup da sessão...');
        } else if (nome) {
            if (window.debug) debug.log('💾 Lendo dados do Responsável a partir do formulário...');
            data = {
                "tipo_pessoa": "PF",
                "nome": $('#responsavel_nome_completo').val(),
                "cpf": $('#responsavel_cpf').val(),
                "data_nascimento": $('#responsavel_data_nascimento').val(),
                "cep": $('#responsavel_cep').val(),
                "logradouro": $('#responsavel_logradouro').val(),
                "numero": $('#responsavel_numero').val(),
                "complemento": $('#responsavel_complemento').val(),
                "bairro": $('#responsavel_bairro').val(),
                "cidade": $('#responsavel_cidade').val(),
                "estado": $('#responsavel_estado').val(),
                "phone": $('#responsavel_telefone').val(),
                "email": $('#responsavel_email').val(),
                "dataSalvamento": new Date().toISOString()
            };
            sessionStorage.setItem('backup_dados_responsavel', JSON.stringify({ nome, data }));
        }

        if (!nome || !data) {
            if (!silencioso) Swal.fire('Erro', 'Preencha o nome do responsável antes de salvar.', 'error');
            return;
        }

        const profileId = window.lastSelectedResponsavelId || null;
        salvarPerfilNoBanco(data, 'responsavel', nome, profileId, silencioso);
    }
    window.exportarDadosResponsavel = exportarDadosResponsavel;

    /**
     * ✅ UTILITÁRIO: Salvar perfil no banco de dados via AJAX
     */
    function salvarPerfilNoBanco(data, tipo, nome, id = null, silencioso = false) {
        silencioso = silencioso === true;
        $.ajax({
            url: '/licenciamento/perfil/salvar',
            type: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({
                _token: $('meta[name="csrf-token"]').attr('content'),
                id: id,
                tipo: tipo,
                nome: nome,
                payload: data
            }),
            beforeSend: function() {
                if (!silencioso) Swal.showLoading();
            },
            success: function(response) {
                if (silencioso) {
                   if (window.debug) debug.log(`✅ [AUTO-SAVE] ${tipo} salvo com sucesso.`);
                   return;
                }

                // Se não for silencioso, disparar o download criptografado como backup
                const nomeSeguro = (nome || '').replace(/[^a-z0-9]/gi, '_').toLowerCase();
                baixarArquivoCriptografado(data, `liberafacil_${tipo}_${nomeSeguro}_${Date.now()}.json`);

                Swal.fire({
                    icon: 'success',
                    title: 'Perfil Salvo!',
                    text: 'Os dados foram salvos no seu perfil e o arquivo criptografado foi baixado como backup.',
                    toast: true,
                    position: 'top-end',
                    showConfirmButton: false,
                    timer: 3000,
                    backdrop: false
                });
            },
            error: function(xhr) {
                console.error('Erro ao salvar perfil:', xhr);

                // Se for silencioso, não exibir modal de erro para o usuário
                if (silencioso) {
                    if (window.debug) debug.log(`❌ [AUTO-SAVE] Falha ao salvar ${tipo} silenciosamente.`);
                    return;
                }

                let msg = 'Erro ao processar requisição.';
                if (xhr.responseJSON && xhr.responseJSON.message) msg = xhr.responseJSON.message;
                
                Swal.fire({
                    icon: 'error',
                    title: 'Falha no Salvamento',
                    text: msg
                });
            }
        });
    }

    /**
     * ✅ UTILITÁRIO: Baixar dados criptografados (Backend-side)
     */
    function baixarArquivoCriptografado(payload, filename) {
        $.ajax({
            url: '/licenciamento/perfil/exportar-criptografado',
            type: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({
                _token: $('meta[name="csrf-token"]').attr('content'),
                payload: payload
            }),
            success: function(response) {
                if (response.success && response.content) {
                    const blob = new Blob([response.content], { type: 'text/plain' });
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                }
            }
        });
    }

    /**
     * ✅ FUNÇÃO ORIGINAL DO BACKUP: Limpeza robusta de overlays, backdrops e modais
     */
    window.limparTodosOverlaysEBackdrops = function() {
        if (window.debug) debug.log('🧹 [LIMPEZA] Iniciando limpeza completa de overlays e backdrops...');
        
        // 1. Remover todos os backdrops de modal do Bootstrap
        $('.modal-backdrop').remove();
        
        // 2. Fechar todos os modais ativos
        $('.modal.show').modal('hide');
        
        // 3. Limpar classes do body
        $('body').removeClass('modal-open').css({
            'overflow': '',
            'padding-right': ''
        });

        // 4. Remover overlay customizado
        $('#pageOverlay').fadeOut(300, function() { $(this).remove(); });
    };

    /**
     * ✅ FUNÇÃO ORIGINAL DO BACKUP: Verificar e garantir interatividade da fase 11
     * Remove elementos invisíveis que podem estar bloqueando cliques.
     */
    function verificarInteratividadeFase11() {
        if (window.debug) debug.log('🔍 [INTERATIVIDADE] Verificando fase 11...');

        // 1. Remover backdrops pendentes
        $('.modal-backdrop').remove();

        // 2. Procurar overlays problemáticos (fixos com z-index alto e transparentes)
        $('[style*="position: fixed"]').each(function() {
            const $el = $(this);
            const zIndex = parseInt($el.css('z-index')) || 0;
            const isTransparent = $el.css('background-color') === 'transparent' || $el.css('opacity') < 0.1;
            
            if (zIndex >= 1000 && isTransparent) {
                if (window.debug) debug.log('🧹 [INTERATIVIDADE] Removendo overlay problemático detectado:', this);
                $el.remove();
            }
        });
        
        // Garantir que o body não esteja travado
        $('body').css('overflow', 'auto');
    }

    // Botão para pagar com PIX
    $('#btn-pagar-pix').click(function (e) {
        if (window.isProcessingPayment) {
            e.preventDefault();
            return;
        }
        window.isProcessingPayment = true;

        // Verificar se PIX está habilitado
        if (window.paymentConfig?.pix_enabled === false) {
            if (window.debug) debug.warn('[AVISO] Tentativa de usar PIX desabilitado');
            Swal.fire({
                icon: 'warning',
                title: 'Forma de pagamento indisponível',
                text: 'O pagamento via PIX não está disponível no momento. Tente outra forma de pagamento.',
                confirmButtonColor: '#0d6efd'
            });
            window.isProcessingPayment = false;
            return;
        }

        // Mostrar o modal de processamento de pagamento
        const pagamentoModalElement = document.getElementById('pagamentoModal');
        if (pagamentoModalElement) {
            const pagamentoModal = new bootstrap.Modal(pagamentoModalElement);
            pagamentoModal.show();
        }

        // Configurar a visualização inicial
        $('#pagamento-processando').show();
        $('#pagamento-qrcode, #pagamento-cartao-form, #pagamento-sucesso, #pagamento-erro').hide();
        $('#pagamento-status').text('Conectando ao PagBank...');
        $('#pagamento-progresso').css('width', '25%').attr('aria-valuenow', 25);

        // Desabilitar ambos os botões de pagamento para evitar duplos pagamentos
        $('.payment-buttons button, #btn-gerar-com-creditos, #btn-pagar-pix, #btn-pagar-cartao').prop('disabled', true);
        $(this).html('<i class="fas fa-spinner fa-spin"></i> Processando...');

        // Atualizar o status no modal após um pequeno delay para garantir animação visual
        setTimeout(function () {
            $('#pagamento-status').text('Gerando QR Code PIX...');
            $('#pagamento-progresso').css('width', '50%').attr('aria-valuenow', 50);
        }, 800);

        // Atualizar progresso novamente após outro delay
        setTimeout(function () {
            $('#pagamento-progresso').css('width', '75%').attr('aria-valuenow', 75);
            $('#pagamento-status').text('Processando transação com PagBank...');
        }, 1600);

        // Variável global para armazenar o intervalo de verificação
        window.verificacaoPagamentoPix = null;

        // Função para interromper a verificação de status do PIX
        function interromperVerificacaoPix() {
            if (window.verificacaoPagamentoPix) {
                clearInterval(window.verificacaoPagamentoPix);
                window.verificacaoPagamentoPix = null;
            }

            // Reativar botões de pagamento sem valores
            $('#btn-pagar-pix').prop('disabled', false)
                .html(`<i class="fas fa-qrcode me-2"></i>Pagar com PIX`);
            $('#btn-pagar-cartao').prop('disabled', false);
        }

        // Fazer requisição para o backend
        $.ajax({
            url: '/processar-pagamento-pix',
            type: 'POST',
            data: {
                _token: $('meta[name="csrf-token"]').attr('content'),
                pagamento: {
                    reference_id: 'LIB-PIX-' + Math.floor(Math.random() * 1000000),
                    customer_name: $('#nome_completo').val(),
                    customer_email: $('#email').val(),
                    customer_cpf: $('#cpf').val().replace(/\D/g, ''),
                    customer_phone: $('#telefone').val().replace(/\D/g, ''),
                    amount: parseFloat(sessionStorage.getItem('valorFinalPagamento')) || window.valorOriginalTaxa,
                    coupon_id: $('#coupon_id_aplicado').val() || null,
                    has_digital_signature: $('#assinatura-digital').is(':checked'),
                    fingerprint_paid: window.fingerprintManager && window.fingerprintManager.isReady() ?
                        JSON.stringify(window.fingerprintManager.getFingerprint()) : null
                }
            },
            success: function (response) {
                $('#pagamento-progresso').css('width', '100%').attr('aria-valuenow', 100);

                if (response.success) {
                    // Esconder tela de processamento
                    $('#pagamento-processando').hide();

                    // Verificar se temos um código PIX válido
                    if (response.qr_code) {
                        const qrCodeImage = response.qr_code_image;
                        const qrCodeText = response.qr_code;

                        // Mostrar a seção do QR code
                        $('#pagamento-qrcode').removeClass('d-none').show();

                        // Limpar o container do QR code
                        const qrCodeContainer = document.getElementById('qrcode-container');
                        if (qrCodeContainer) {
                            qrCodeContainer.innerHTML = '';

                            if (qrCodeImage) {
                                // Se temos a imagem, criar uma imagem com ela
                                const img = document.createElement('img');
                                img.src = qrCodeImage;
                                img.alt = 'QR Code PIX';
                                img.className = 'img-fluid';
                                img.style.maxWidth = '200px';
                                qrCodeContainer.appendChild(img);
                            } else {
                                // Se não temos a imagem, criar um container para gerar o QR code localmente
                                const qrDiv = document.createElement('div');
                                qrDiv.id = 'dynamic-qrcode';
                                qrCodeContainer.appendChild(qrDiv);

                                // Adicionar mensagem informativa
                                const msg = document.createElement('p');
                                msg.className = 'text-warning mt-2 small';
                                msg.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i> QR Code gerado localmente. Se houver problemas, use o código PIX abaixo.';
                                qrCodeContainer.appendChild(msg);

                                // Gerar o QR code
                                if (typeof generateQRCode === 'function') generateQRCode(qrCodeText, 'dynamic-qrcode');
                            }
                        }

                        // Preencher o campo de texto do QR code
                        $('#qrcode-text').val(qrCodeText);

                        // Iniciar cronômetro de 15 minutos
                        const tempoExpiracao = 15 * 60; // 15 minutos em segundos
                        let tempoRestante = tempoExpiracao;

                        // Estilo do cronômetro incorporado (copiado do original)
                        const cronometroStyle = `
                            <style>
                              #pagamento-qrcode .alert-info { background: white; border: none; }
                              .countdown-container { display: flex; align-items: center; justify-content: center; gap: 15px; margin: 15px 0; background: #eeeaff; padding: 20px; border-radius: 10px; }
                              .countdown-number-wrapper { position: relative; width: 55px; height: 55px; }
                              .countdown-progress { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border-radius: 50%; transform: rotate(-90deg); }
                              .countdown-progress::before { content: ''; position: absolute; top: 0; left: 0; width: 100%; height: 100%; border-radius: 50%; background: conic-gradient(#AEA7E8 var(--progress, 0%), transparent var(--progress, 0%)); box-sizing: border-box; }
                              .countdown-number { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 45px; height: 45px; border-radius: 50%; background: white; display: flex; align-items: center; justify-content: center; font-family: monospace; font-size: 24px; color: #C65F52; border: 2px solid white; z-index: 1; }
                              .countdown-separator { font-size: 24px; color: #827FCE; font-weight: bold; }
                              .countdown-text { color: #827FCE; text-align: center; margin-top: 15px; font-size: 16px; }
                              .countdown-expired .countdown-number { color: #C65F52; opacity: 0.5; }
                              .qr-code-expired { opacity: 0.2; }
                            </style>
                        `;

                        // Atualizar mensagem de expiração com cronômetro
                        $('#pagamento-qrcode .alert-info').html(`
                            ${cronometroStyle}
                            <div>
                              <div>O QR code expira em:</div>
                              <div class="countdown-container" id="countdown-wrapper">
                                <div class="countdown-number-wrapper">
                                  <div class="countdown-progress" id="minutos-circle"></div>
                                  <div class="countdown-number" id="minutos-pix">15</div>
                                </div>
                                <div class="countdown-separator">:</div>
                                <div class="countdown-number-wrapper">
                                  <div class="countdown-progress" id="segundos-circle"></div>
                                  <div class="countdown-number" id="segundos-pix">00</div>
                                </div>
                                <div class="countdown-separator">:</div>
                                <div class="countdown-number-wrapper">
                                  <div class="countdown-progress" id="milesimos-circle"></div>
                                  <div class="countdown-number" id="milesimos-pix">00</div>
                                </div>
                              </div>
                              <div class="countdown-text">Escaneie o QR code com seu aplicativo bancário para concluir o pagamento.</div>
                            </div>
                        `);

                        // Função para atualizar o progresso do círculo
                        function atualizarProgressoCirculo(elemento, valor) {
                            if (elemento) elemento.style.setProperty('--progress', valor + '%');
                        }

                        // Função para formatar o tempo
                        function formatarTempo(tempoS) {
                            const m = Math.floor(tempoS / 60);
                            const s = Math.floor(tempoS % 60);
                            const ml = Math.floor((tempoS % 1) * 100);
                            return {
                                minutos: m.toString().padStart(2, '0'),
                                segundos: s.toString().padStart(2, '0'),
                                milesimos: ml.toString().padStart(2, '0')
                            };
                        }

                        // Iniciar cronômetro
                        const startTime = Date.now();
                        const duration = tempoExpiracao * 1000;

                        window.cronometroPix = setInterval(() => {
                            const currentTime = Date.now();
                            const elapsedTime = currentTime - startTime;
                            const remainingS = Math.max(0, duration - elapsedTime) / 1000;

                            if (remainingS <= 0) {
                                clearInterval(window.cronometroPix);
                                $('#countdown-wrapper').addClass('countdown-expired');
                                $('#minutos-pix').text('00');
                                $('#segundos-pix').text('00');
                                $('#milesimos-pix').text('00');
                                $('#qrcode-text').prop('disabled', true);
                                $('#btn-copy-qrcode').prop('disabled', true);
                                if (window.verificacaoPagamentoPix) clearInterval(window.verificacaoPagamentoPix);

                                Swal.fire({
                                    title: 'QR Code Expirado',
                                    text: 'O QR Code para pagamento expirou. Se deseja utilizar o PIX, por favor, gere um novo QR Code.',
                                    icon: 'warning',
                                    confirmButtonText: 'Fechar',
                                    confirmButtonColor: '#C65F52',
                                    allowOutsideClick: false
                                }).then((result) => {
                                    if (result.isConfirmed) $('#pagamentoModal').modal('hide');
                                });
                                return;
                            }

                            const t = formatarTempo(remainingS);
                            $('#minutos-pix').text(t.minutos);
                            $('#segundos-pix').text(t.segundos);
                            $('#milesimos-pix').text(t.milesimos);

                            atualizarProgressoCirculo(document.getElementById('minutos-circle'), (parseInt(t.minutos) / 15) * 100);
                            atualizarProgressoCirculo(document.getElementById('segundos-circle'), (parseInt(t.segundos) / 60) * 100);
                            atualizarProgressoCirculo(document.getElementById('milesimos-circle'), (parseInt(t.milesimos) / 99) * 100);

                            if (remainingS <= 60) $('.countdown-item').addClass('tempo-acabando');
                        }, 50);

                        // Configurar botão de copiar
                        $('#btn-copy-qrcode').off('click').on('click', function () {
                            let pixCode = $('#qrcode-text').val();
                            navigator.clipboard.writeText(pixCode);
                            $(this).text('Copiado!');
                            setTimeout(() => $(this).text('Copiar'), 2000);
                        });

                        // Adicionar botão de simulação apenas em ambiente de desenvolvimento
                        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                            const simularUrl = window.liberacaoAssets?.dev?.simularPix;
                            if (simularUrl) {
                                const btnSimular = $('<button>')
                                    .addClass('btn btn-warning mt-2')
                                    .html('<i class="fas fa-bolt me-2"></i>Simular Pagamento (Apenas DEV)')
                                    .css({ 'border-radius': '25px', 'width': '100%' })
                                    .on('click', function () {
                                        $(this).prop('disabled', true).html('<i class="fas fa-spinner fa-spin me-2"></i>Simulando...');
                                        $.get(simularUrl)
                                            .done(function (resp) {
                                                if (resp.success) {
                                                    if (window.debug) debug.log('Último pagamento PIX simulado com sucesso:', resp);
                                                } else {
                                                    if (window.debug) debug.error('Erro ao simular pagamento:', resp);
                                                    Swal.fire({ icon: 'error', title: 'Erro', text: resp.message });
                                                    btnSimular.prop('disabled', false).html('<i class="fas fa-bolt me-2"></i>Simular Pagamento (Apenas DEV)');
                                                }
                                            })
                                            .fail(function (xhr) {
                                                if (window.debug) debug.error('Erro na requisição:', xhr);
                                                Swal.fire({ icon: 'error', title: 'Erro', text: 'Erro ao simular pagamento. Verifique o console.' });
                                                btnSimular.prop('disabled', false).html('<i class="fas fa-bolt me-2"></i>Simular Pagamento (Apenas DEV)');
                                            });
                                    });
                                $('#qrcode-container').append(btnSimular);
                            }
                        }

                        // Configurar botão de cancelar PIX
                        $('#btn-cancelar-pix').off('click').on('click', function () {
                            Swal.fire({
                                title: 'Cancelar pagamento PIX?',
                                text: 'Deseja realmente cancelar o pagamento via PIX?',
                                icon: 'question',
                                showCancelButton: true,
                                confirmButtonText: 'Sim, cancelar',
                                cancelButtonText: 'Não, continuar pagamento',
                                confirmButtonColor: '#dc3545',
                                cancelButtonColor: '#0d6efd',
                                allowOutsideClick: false
                            }).then((result) => {
                                if (result.isConfirmed) {
                                    interromperVerificacaoPix();
                                    if (window.cronometroPix) clearInterval(window.cronometroPix);
                                    $('#pagamentoModal').modal('hide');
                                    Swal.fire({ icon: 'info', title: 'Pagamento PIX cancelado', text: 'Você pode escolher outra forma de pagamento.', timer: 3000, showConfirmButton: false });
                                }
                            });
                        });

                        // Armazenar o ID do pedido para verificação posterior
                        const orderId = response.order_id;

                        // Configurar verificação de status a cada 5 segundos
                        window.verificacaoPagamentoPix = setInterval(function () {
                            $.ajax({
                                url: '/pagbank/status',
                                type: 'GET',
                                data: { order_id: orderId },
                                success: function (statusResponse) {
                                    if (statusResponse.success && (statusResponse.status === 'PAID' || statusResponse.status === 'COMPLETED' || statusResponse.status === 'APPROVED')) {
                                        interromperVerificacaoPix();
                                        if (window.cronometroPix) clearInterval(window.cronometroPix);

                                        window.pagamentoRealizado = true;
                                        sessionStorage.setItem('pagamentoRealizado', 'true');
                                        localStorage.setItem('pagamentoRealizado', 'true');
                                        window.currentOrderId = orderId;
                                        sessionStorage.setItem('currentOrderId', orderId);
                                        localStorage.setItem('currentOrderId', orderId);

                                        if (window.debug) debug.log('[DEBUG PIX] Pagamento confirmado:', { status: statusResponse.status, orderId: orderId });

                                        const temAssinaturaDigital = sessionStorage.getItem('assinaturaDigitalSelecionada') === 'true';

                                        if (temAssinaturaDigital) {
                                            if (window.debug) debug.log('[DEBUG PIX] Assinatura digital detectada, mostrando modal');
                                            setTimeout(() => {
                                                $('#pagamentoModal').modal('hide');
                                                setTimeout(() => {
                                                    // ✅ Email do Cedente Principal (Fase 3)
                                                    const customerEmail = window.getCedenteEmail() || 'email@exemplo.com';
                                                    if (typeof mostrarModalAssinaturaDigital === 'function') mostrarModalAssinaturaDigital(orderId, customerEmail);
                                                }, 500);
                                            }, 2000);
                                        } else {
                                            if (window.debug) debug.log('[DEBUG PIX] Sem assinatura digital, carregando step11 via lfShowStep11...');
                                            setTimeout(() => {
                                                $('#pagamentoModal').modal('hide');
                                                
                                                // ✅ USAR O NOVO HANDLER CENTRALIZADO
                                                if (typeof window.lfShowStep11 === 'function') {
                                                    window.lfShowStep11(statusResponse.file_url, statusResponse.file_name, statusResponse.contracts_count, statusResponse.public_access_url, statusResponse.contracts);
                                                } else if (typeof navegarParaFase11 === 'function') {
                                                    navegarParaFase11();
                                                } else {
                                                    $('#step10').hide();
                                                    $('#step11').addClass('lf-force-block').show();
                                                }
                                            }, 2000);
                                        }

                                        $('#pagamento-qrcode').hide();
                                        $('#pagamento-sucesso').removeClass('d-none').show();
                                        $('#fechar-pagamento-modal').show();

                                        setTimeout(() => {
                                            if (typeof atualizarBotoesAposPagemento === 'function') atualizarBotoesAposPagemento('pix');
                                        }, 1000);
                                    }
                                },
                                error: function (xhr, status, error) {
                                    if (window.debug) debug.error('Erro ao verificar status do pagamento:', error);
                                }
                            });
                        }, 5000);
                    } else {
                        $('#pagamento-processando').hide();
                        $('#pagamento-erro').show();
                        $('#pagamento-erro-mensagem').text('Não foi possível gerar o QR Code PIX. Por favor, tente novamente.');
                        interromperVerificacaoPix();
                    }
                } else {
                    window.isProcessingPayment = false;
                    $('#pagamento-processando').hide();
                    $('#pagamento-erro').show();
                    const errorMessage = response.message || 'Ocorreu um erro ao processar o pagamento. Por favor, tente novamente.';
                    $('#pagamento-erro-mensagem').text(errorMessage);
                    interromperVerificacaoPix();
                }
            },
            error: function (xhr, status, error) {
                window.isProcessingPayment = false;
                $('#pagamento-processando').hide();
                $('#pagamento-erro').show();
                let errorMessage = 'Ocorreu um erro ao comunicar com o servidor. Por favor, tente novamente.';
                try {
                    const response = JSON.parse(xhr.responseText);
                    if (response.message) errorMessage = response.message;
                } catch (e) {
                    if (window.debug) debug.error('Erro ao fazer parse da resposta:', e);
                }
                $('#pagamento-erro-mensagem').text(errorMessage);
                interromperVerificacaoPix();
            }
        });
    });

    // Botão para pagar com cartão
    $('#btn-pagar-cartao').click(async function (e) {
        if (window.isProcessingPayment) {
            e.preventDefault();
            return;
        }
        window.isProcessingPayment = true;

        const checkbox = document.getElementById('assinatura-digital');
        const jqueryResult = $('#assinatura-digital').is(':checked');
        window.assinaturaDigitalSelecionada = jqueryResult;

        if (window.debug) debug.log('[DEBUG CARTAO] Clique no botão cartão', { checked: jqueryResult });

        try {
            if (window.paymentConfig?.card_enabled === false) {
                if (window.debug) debug.warn('[AVISO] Tentativa de usar cartão desabilitado');
                Swal.fire({ icon: 'warning', title: 'Forma de pagamento indisponível', text: 'O pagamento via cartão não está disponível.', confirmButtonColor: '#0d6efd' });
                window.isProcessingPayment = false;
                return;
            }

            if (typeof bootstrap === 'undefined') {
                if (window.debug) debug.log('Bootstrap não disponível, carregando...');
                await new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js';
                    script.onload = resolve; script.onerror = reject; document.head.appendChild(script);
                    setTimeout(() => reject(new Error('Timeout Bootstrap')), 5000);
                });
            }

            if (typeof verificarScriptsCarregados === 'function' && !await verificarScriptsCarregados()) {
                if (window.debug) debug.error('Scripts necessários não carregados');
                Swal.fire({ icon: 'error', title: 'Erro', text: 'Recursos não carregados. Recarregue a página.', confirmButtonText: 'Recarregar' }).then(r => { if (r.isConfirmed) window.location.reload(); });
                return;
            }

            if (!window.pagBankEncryption) {
                if (window.debug) debug.log('PagBank não inicializado, buscando chave...');
                $(this).html('<i class="fas fa-spinner fa-spin"></i> Iniciando...').prop('disabled', true);
                try {
                    const resp = await fetch('/pagbank/public-key');
                    const data = await resp.json();
                    if (!data.success || !data.public_key) throw new Error('Chave não disponível');
                    
                    // Aguardar script do PagBank se necessário
                    if (!window.pagBankEncryption) {
                        await new Promise((resolve, reject) => {
                            let att = 0;
                            const check = setInterval(() => {
                                if (window.pagBankEncryption || ++att > 20) { clearInterval(check); window.pagBankEncryption ? resolve() : reject(new Error('Timeout PagBank')); }
                            }, 200);
                        });
                    }
                    window.pagBankEncryption.setPublicKey(data.public_key);
                } catch (err) {
                    if (window.debug) debug.error('Erro PagBank:', err);
                    Swal.fire({ icon: 'error', title: 'Erro', text: 'Não foi possível inicializar o PagBank.' });
                    $(this).html(`<i class="fas fa-credit-card me-2"></i>Pagar com Cartão`).prop('disabled', false);
                    return;
                }
            }

            const modEl = document.getElementById('pagamentoModal');
            if (modEl) {
                const pagamentoModal = new bootstrap.Modal(modEl);
                $(this).html('<i class="fas fa-spinner fa-spin"></i> Carregando...').prop('disabled', true);
                $('#btn-pagar-pix').prop('disabled', true);
                ['#cartao-numero', '#cartao-validade', '#cartao-cvv', '#cartao-nome'].forEach(f => { $(f).removeClass('is-invalid'); $(f).next('.invalid-feedback').hide(); });
                $('#pagamento-processando').hide(); $('#pagamento-cartao-form').removeClass('d-none').show(); $('#pagamento-qrcode, #pagamento-sucesso, #pagamento-erro').hide();
                pagamentoModal.show();
                setTimeout(() => { $(this).prop('disabled', false); $('#btn-pagar-pix').prop('disabled', false); }, 500);
            }
        } catch (error) {
            if (window.debug) debug.error('Erro ao abrir modal:', error);
            $(this).prop('disabled', false); $('#btn-pagar-pix').prop('disabled', false);
            Swal.fire({ icon: 'error', title: 'Erro', text: 'Não foi possível carregar o formulário.' });
        }
    });

    $('#pagamentoModal').on('hidden.bs.modal', function () {
        ['#cartao-numero', '#cartao-validade', '#cartao-cvv', '#cartao-nome'].forEach(f => { $(f).removeClass('is-invalid').val(''); $(f).next('.invalid-feedback').hide(); });
        if (window.verificacaoPagamentoPix) { clearInterval(window.verificacaoPagamentoPix); window.verificacaoPagamentoPix = null; }
        if (!$('#btn-pagar-pix').hasClass('btn-outline-success')) { $('#btn-pagar-pix, #btn-pagar-cartao').prop('disabled', false); }
        window.isProcessingPayment = false;
    });

    if (!$('#card-form-styles').length) {
        $('<style id="card-form-styles">#form-cartao .invalid-feedback { display: none !important; } #form-cartao .form-control.is-invalid + .invalid-feedback { display: block !important; }</style>').appendTo('head');
    }

    function showCardError(field, show, msg = null) {
        const f = $(field); const fb = f.next('.invalid-feedback');
        if (show) { f.addClass('is-invalid'); if (msg) fb.text(msg); fb.show(); } else { f.removeClass('is-invalid'); fb.hide(); }
    }

    $('#cartao-numero, #cartao-validade, #cartao-cvv, #cartao-nome').on('input', function () { showCardError('#' + this.id, false); });

    $('#cartao-numero').on('input', function () {
        const n = $(this).val().replace(/\D/g, '');
        $('#cartao-numero-display').text(n.replace(/(\d{4})/g, '$1 ').trim() || '•••• •••• •••• ••••');
        $(this).removeClass('visa mastercard amex elo discover diners hipercard');
        let src = '';
        if (n.length >= 4) {
            const icons = window.liberacaoAssets?.brandIcons;
            if (/^4/.test(n)) { $(this).addClass('visa'); src = icons?.visa; }
            else if (/^5[1-5]/.test(n)) { $(this).addClass('mastercard'); src = icons?.mastercard; }
            else if (/^3[47]/.test(n)) { $(this).addClass('amex'); src = icons?.amex; }
            else if (/^3(?:0[0-5]|[68])/.test(n)) { $(this).addClass('diners'); src = icons?.diners; }
            else if (/^(636368|438935|504175|451416|636297|5067|4576|4011|50904|50905|50906)/.test(n)) { $(this).addClass('elo'); src = icons?.elo; }
            else if (/^(6011|65|64[4-9])/.test(n)) { $(this).addClass('discover'); src = icons?.discover; }
            else if (/^(606282|3841)/.test(n)) { $(this).addClass('hipercard'); src = icons?.hipercard; }
        }
        if (src) { $('#card-brand-logo').attr('src', src).show(); $('#card-brand-placeholder').hide(); }
        else { $('#card-brand-logo').hide(); $('#card-brand-placeholder').show(); }
    });

    $('#cartao-nome').on('input', function () { $('#card-name-display').text($(this).val().trim().toUpperCase() || 'NOME DO TITULAR'); });
    $('#cartao-validade').on('input', function () { $('#card-expiry-display').text($(this).val() || 'MM/AA'); });

    // isProcessingPayment removido em favor da variável global window.isProcessingPayment

    async function verificarRotaPagamento() {
        try {
            const resp = await fetch('/processar-pagamento-cartao', { method: 'OPTIONS', headers: { 'X-CSRF-TOKEN': $('meta[name="csrf-token"]').attr('content'), 'Accept': 'application/json' } });
            if (resp.status === 404) { Swal.fire({ icon: 'error', title: 'Erro', text: 'Rota de pagamento não disponível.' }); return false; }
            return true;
        } catch (e) { return false; }
    }

    function enviarPagamentoCartaoXHR(pData) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', '/processar-pagamento-cartao', true);
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.setRequestHeader('X-CSRF-TOKEN', $('meta[name="csrf-token"]').attr('content'));
            xhr.setRequestHeader('Accept', 'application/json');
            xhr.onreadystatechange = function () {
                if (xhr.readyState === 4) {
                    if (xhr.status >= 200 && xhr.status < 300) { try { resolve(JSON.parse(xhr.responseText)); } catch (e) { reject(new Error('Erro resposta')); } }
                    else { let m = 'Erro pagamento'; try { m = JSON.parse(xhr.responseText).message || m; } catch (e) {} reject(new Error(m)); }
                }
            };
            xhr.onerror = () => reject(new Error('Erro conexão'));
            xhr.send(JSON.stringify({ _token: $('meta[name="csrf-token"]').attr('content'), pagamento: { ...pData, coupon_id: window.cupomAplicadoInfo?.id || null } }));
        });
    }

    $('#form-cartao').submit(async function (e) {
        e.preventDefault();
        if (window.isProcessingPayment) return false;

        let valid = true;
        const n = $('#cartao-numero').val().replace(/\D/g, '');
        if (n.length < 13) { showCardError('#cartao-numero', true, 'Cartão inválido'); valid = false; }
        const v = $('#cartao-validade').val();
        if (!/^\d{2}\/\d{2}$/.test(v)) { showCardError('#cartao-validade', true, 'MM/AA'); valid = false; }
        if ($('#cartao-cvv').val().length < 3) { showCardError('#cartao-cvv', true, 'CVV'); valid = false; }
        if ($('#cartao-nome').val().trim().length < 3) { showCardError('#cartao-nome', true, 'Nome obrigatório'); valid = false; }
        if (!valid) return false;

        const $btn = $(this).find('button[type="submit"]');
        const oldH = $btn.html(); $btn.prop('disabled', true).html('<span class="spinner-border spinner-border-sm me-2"></span> Processando...');
        window.isProcessingPayment = true;

        try {
            if (!await verificarRotaPagamento()) throw new Error('Rota indisponível');
            $('#pagamento-cartao-form').hide(); $('#pagamento-processando').show(); $('#pagamento-status').text('Processando...'); $('#pagamento-progresso').css('width', '50%');

            const [m, yS] = v.split('/');
            const enc = await window.pagBankEncryption.encrypt({ publicKey: window.pagBankPublicKey, holder: $('#cartao-nome').val().trim(), number: n, expMonth: m, expYear: '20' + yS, securityCode: $('#cartao-cvv').val() });

            if (enc) {
                const pData = { payment_type: 'credit_card', encrypted_card: enc, customer_name: $('#nome_completo').val() || $('#cartao-nome').val().trim(), customer_email: $('#email').val() || 'cliente@exemplo.com', customer_cpf: $('#cpf').val().replace(/\D/g, '') || '123', customer_phone: $('#telefone').val().replace(/\D/g, '') || '123', card_holder: $('#cartao-nome').val().trim(), coupon_id: $('#coupon_id_aplicado').val() || null, has_digital_signature: window.assinaturaDigitalSelecionada || false };
                $('#pagamento-progresso').css('width', '75%');
                const resp = await enviarPagamentoCartaoXHR(pData);
                $('#pagamento-progresso').css('width', '100%');

                if (resp.success) {
                    $('#pagamento-processando').hide(); $('#pagamento-sucesso').show();
                    window.pagamentoRealizado = true; window.currentOrderId = resp.order_id || '';
                    if (window.assinaturaDigitalSelecionada) {
                        setTimeout(() => {
                            $('#pagamentoModal').modal('hide');
                            // ✅ Email do Cedente Principal (Fase 3)
                            setTimeout(() => { if (typeof mostrarModalAssinaturaDigital === 'function') mostrarModalAssinaturaDigital(resp.order_id, window.getCedenteEmail() || 'email@exemplo.com'); }, 500);
                        }, 2000);
                    }
                    setTimeout(() => { $('#btn-pagar-cartao').html('<i class="fas fa-check-circle me-2"></i>Pagamento Aprovado').removeClass('btn-primary').addClass('btn-outline-success').prop('disabled', true); $('#btn-pagar-pix').prop('disabled', true); }, 1000);
                    // Não reativa window.isProcessingPayment em caso de sucesso para evitar re-submissão acidental
                } else {
                    throw new Error(resp.message || 'Erro pagamento');
                }
            } else { throw new Error('Falha criptografia'); }
        } catch (err) {
            $('#pagamento-processando').hide(); $('#pagamento-erro').show(); $('#erro-mensagem').text(err.message || 'Erro');
            setTimeout(() => { window.isProcessingPayment = false; $btn.html(oldH).prop('disabled', false); }, 3000);
        }
    });
});
